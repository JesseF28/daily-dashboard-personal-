import {z} from 'zod';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {isStandalone} from '@/lib/runtime';
import {database,json,validOrigin} from '@/lib/data';
import {assistantState,rebuildStudyPlans} from '@/lib/assistant-data';
import {askAssistant} from '@/lib/assistant-model';
import {assertFreshAction,prepareProposal,proposalSchema} from '@/lib/assistant-actions.mjs';
import {centralTime,slotsForDay} from '@/lib/study-engine.mjs';
import {requestsPractice} from '@/lib/assistant-conversation.mjs';
import {deleteConversation,MESSAGE_INSERT_SQL} from '@/lib/assistant-history.mjs';
import {dateKey} from '@/lib/domain.mjs';
export const dynamic='force-dynamic';
const id=z.string().min(1).max(1800);
const chatTopic=z.enum(['general','calendar','email','study','grades']);
const schema=z.discriminatedUnion('op',[
 z.object({op:z.literal('chat'),requestId:z.string().uuid(),message:z.string().trim().min(1).max(8000),topic:chatTopic.default('general'),remember:z.boolean().default(false),practiceRequested:z.boolean().default(false),history:z.array(z.object({role:z.enum(['user','assistant']),body:z.string().max(4000)})).max(8).default([])}),
 z.object({op:z.literal('delete_history'),scope:z.enum(['topic','all']),topic:chatTopic.default('general')}),
 z.object({op:z.literal('propose'),requestId:z.string().uuid(),proposal:proposalSchema}),
 z.object({op:z.literal('approve'),id}),z.object({op:z.literal('cancel'),id}),
 z.object({op:z.literal('draft_update'),id,recipient:z.string().max(200),subject:z.string().min(1).max(300),body:z.string().min(1).max(12000)}),z.object({op:z.literal('draft_archive'),id}),
 z.object({op:z.literal('build_plans')}),z.object({op:z.literal('plan_calendar'),id}),
 z.object({op:z.literal('session_update'),id,status:z.enum(['done','skipped','planned']).optional(),start:z.string().datetime({offset:true}).optional()}),
 z.object({op:z.literal('practice'),course:z.string().min(1).max(120),topic:z.string().min(1).max(300),confidence:z.enum(['confident','needs_work'])})
]);
async function saveProposal(proposal:any,state:any,messageId:string|null,actionId:string=crypto.randomUUID(),queue?:any[],requestKey?:string){
 const session=proposal.kind==='calendar_create'?state.sessions?.find((s:any)=>s.status==='planned'&&s.title===proposal.title&&s.start===proposal.start&&s.end===proposal.end):null;
 const p:any=prepareProposal(proposal,{...state,skipStudySessionId:session?.id});const db=database(),at=new Date().toISOString();
 const guard=requestKey?"EXISTS(SELECT 1 FROM preferences WHERE id=? AND json_extract(value,'$.status')='running')":"1";
 const args=requestKey?[requestKey]:[];const statements=[];
 if(p.kind==='draft_email')statements.push(db.prepare(`INSERT OR IGNORE INTO email_drafts(id,source_id,recipient,subject,body,status,created_at,updated_at) SELECT ?,?,?,?,?,'draft',?,? WHERE ${guard}`).bind(actionId,p.sourceId,p.recipient,p.subject,p.body,at,at,...args));
 else statements.push(db.prepare(`INSERT INTO assistant_actions(id,message_id,kind,payload,status,created_at,updated_at) SELECT ?,?,?,?,'proposed',?,? WHERE ${guard} ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,status='proposed',result=NULL,error=NULL,updated_at=excluded.updated_at WHERE assistant_actions.status IN ('cancelled','failed')`).bind(actionId,messageId,p.kind,JSON.stringify(p),at,at,...args));
 if(session&&p.kind!=='draft_email')statements.push(db.prepare('UPDATE study_sessions SET action_id=? WHERE id=? AND EXISTS(SELECT 1 FROM assistant_actions WHERE id=?)').bind(actionId,session.id,actionId));
 if(queue)queue.push(...statements);else await db.batch(statements);
 return actionId;
}
export async function GET(){if(!await getChatGPTUser())return json({error:'Sign in to your private dashboard.'},403);return json(await assistantState());}
export async function POST(request:Request){
 if(!validOrigin(request)||!await getChatGPTUser())return json({error:'Sign in required'},403);
 const raw=await request.text();if(raw.length>60000)return json({error:'Request too large'},413);
 let p;try{p=schema.safeParse(JSON.parse(raw));}catch{return json({error:'Invalid JSON'},400);}if(!p.success)return json({error:'Invalid assistant request'},400);
 const input=p.data,db=database(),at=new Date().toISOString();
 try{
  if(input.op==='delete_history'){
   await deleteConversation(db,input.scope,input.topic);
   return json({ok:true,state:await assistantState()});
  }
  if(input.op==='chat'){
   const replyId='reply:'+input.requestId,requestKey='assistant-request:'+input.requestId;
   const claimed=await db.prepare('INSERT OR IGNORE INTO preferences(id,value) VALUES(?,?)').bind(requestKey,JSON.stringify({topic:input.topic,status:'running',at})).run();
   if(!claimed.meta.changes)return json({error:'This request was already received. Refresh before retrying.'},409);
   // Counts survive chat deletion; temporary mode does not persist any message bodies.
   const quota=await db.prepare("INSERT INTO preferences(id,value) VALUES(?, '1') ON CONFLICT(id) DO UPDATE SET value=CAST(CAST(preferences.value AS INTEGER)+1 AS TEXT) WHERE CAST(preferences.value AS INTEGER)<20").bind('assistant-rate:'+Math.floor(Date.now()/3600000)).run();
   if(!quota.meta.changes){await db.prepare('DELETE FROM preferences WHERE id=?').bind(requestKey).run();return json({error:'You have reached 20 assistant requests this hour. Your saved plans and drafts remain available.'},429);}
   await db.prepare("DELETE FROM preferences WHERE id LIKE 'assistant-request:%' AND json_extract(value,'$.at')<?").bind(new Date(Date.now()-3600000).toISOString()).run();
   const state:any=await assistantState();state.messages=input.history;state.chatTopic=input.topic;
   state.practiceRequested=requestsPractice(input.message);
   let answer:any,modelError=false;
   try{answer=await askAssistant(input.message,state);}catch(e){modelError=true;answer={reply:e instanceof Error?e.message:'The assistant is temporarily unavailable.',references:[],proposals:[],practice:[]};}
   const rejected:string[]=[],writes:any[]=[];
   for(const [n,proposal] of answer.proposals.entries()){
    try{
     if(proposal.kind==='draft_email'&&proposal.recipient){const address=proposal.recipient.toLowerCase();if(![input.message,...state.items.filter((i:any)=>i.kind==='message').map((i:any)=>i.detail||'')].some(s=>s.toLowerCase().includes(address))){proposal.recipient=null;proposal.notes+=' Recipient address needs confirmation.';}}
     await saveProposal(proposal,state,replyId,'proposal:'+input.requestId+':'+n,writes,requestKey);
    }catch(e){rejected.push(e instanceof Error?e.message:'A proposal could not be validated.');}
   }
   const body=answer.reply+(rejected.length?'\n\nSome proposed changes need attention:\n'+rejected.join('\n'):'');
   const refs={ids:answer.references,practice:state.practiceRequested?answer.practice:[],practiceRequested:state.practiceRequested,topic:input.topic};
   const reply={id:replyId,role:'assistant',body,refs,created_at:new Date().toISOString()};
   if(input.remember){
    const insert=MESSAGE_INSERT_SQL;
    writes.push(db.prepare(insert).bind(input.requestId,'user',input.message,JSON.stringify({topic:input.topic}),at,requestKey),db.prepare(insert).bind(replyId,'assistant',body,JSON.stringify(refs),reply.created_at,requestKey));
   }
   writes.push(db.prepare("UPDATE preferences SET value=json_set(value,'$.status','done') WHERE id=?").bind(requestKey));
   await db.batch(writes);
   if(!await db.prepare('SELECT id FROM preferences WHERE id=?').bind(requestKey).first())return json({ok:true,discarded:true,state:await assistantState()});
   return json({ok:!modelError,...(modelError?{error:body}:{}),reply,state:await assistantState()},modelError?503:200);
  }
  if(input.op==='propose')await saveProposal(input.proposal,await assistantState(),null,input.requestId);
  if(input.op==='approve'){
   const action=await db.prepare('SELECT * FROM assistant_actions WHERE id=?').bind(input.id).first<any>();if(!action)throw new Error('Proposal not found.');if(action.status==='proposed'){
    const payload=JSON.parse(action.payload);
    if(isStandalone()&&!payload.localStudy)return json({error:'Google Calendar writeback is not connected in this local app. This proposal has been saved without queuing a provider change.'},409);
    const state=await assistantState();assertFreshAction({payload},state);prepareProposal(payload,{...state,skipStudySessionId:payload.studySessionId});
    if(payload.localStudy){
     if(action.kind==='calendar_remove')await db.prepare("UPDATE study_sessions SET status='skipped',manual=1,updated_at=? WHERE id=? AND action_id IS NULL").bind(at,payload.target.id).run();
     else await db.prepare("UPDATE study_sessions SET start=?,end=?,manual=1,updated_at=? WHERE id=? AND action_id IS NULL").bind(payload.start,payload.end,at,payload.target.id).run();
     await db.prepare("UPDATE assistant_actions SET status='done',result=?,updated_at=? WHERE id=? AND status='proposed'").bind(JSON.stringify({localStudy:true}),at,input.id).run();
    }else await db.prepare("UPDATE assistant_actions SET status='queued',updated_at=? WHERE id=? AND status='proposed'").bind(at,input.id).run();
   }
  }
  if(input.op==='cancel'){
   await db.prepare("UPDATE assistant_actions SET status='cancelled',updated_at=? WHERE id=? AND status IN ('proposed','queued')").bind(at,input.id).run();
   await db.prepare("UPDATE study_sessions SET action_id=NULL WHERE action_id=? AND EXISTS(SELECT 1 FROM assistant_actions WHERE id=? AND status='cancelled')").bind(input.id,input.id).run();
  }
  if(input.op==='draft_update'){
   if(input.recipient&&!z.string().email().safeParse(input.recipient).success)throw new Error('Enter a valid recipient address or leave it blank.');
   await db.prepare("UPDATE email_drafts SET recipient=?,subject=?,body=?,updated_at=? WHERE id=? AND status='draft'").bind(input.recipient,input.subject,input.body,at,input.id).run();
  }
  if(input.op==='draft_archive')await db.prepare("UPDATE email_drafts SET status='archived',updated_at=? WHERE id=?").bind(at,input.id).run();
  if(input.op==='build_plans')await rebuildStudyPlans();
  if(input.op==='session_update'){
   const session=await db.prepare('SELECT * FROM study_sessions WHERE id=?').bind(input.id).first<any>();if(!session)throw new Error('Study session not found.');if(session.action_id&&(input.start||input.status==='skipped'))throw new Error('This session has a calendar update attached. Manage that update before moving or skipping the session.');
   let start=session.start,end=session.end;
   if(input.start){if(Date.parse(input.start)<Date.now())throw new Error('Choose a future study time.');const state=await assistantState();const candidates=slotsForDay(dateKey(input.start),state.items,state.sessions.filter((s:any)=>s.id!==input.id),Date.now());if(!candidates.some(s=>s.start===new Date(input.start!).toISOString()))throw new Error('Choose a free 45-minute slot between 9 AM and 9 PM Central, in 15-minute increments.');const plan=state.plans.find((p:any)=>p.id===session.plan_id);if(plan&&Date.parse(input.start)+45*60000>=Date.parse(plan.assessment.start))throw new Error('Study sessions must finish before the assessment.');start=new Date(input.start).toISOString();end=new Date(Date.parse(start)+45*60000).toISOString();}
   await db.prepare('UPDATE study_sessions SET status=?,start=?,end=?,manual=1,updated_at=? WHERE id=?').bind(input.status||session.status,start,end,at,input.id).run();
   if(input.status==='skipped')await rebuildStudyPlans();
  }
  if(input.op==='plan_calendar'){
   const state=await assistantState();const sessions=state.sessions.filter((s:any)=>s.planId===input.id&&s.status==='planned'&&!s.actionId&&Date.parse(s.start)>Date.now());
   for(const s of sessions){const actionId='study:'+s.id;const proposal={kind:'calendar_create',title:s.title,itemId:null,start:s.start,end:s.end,recipient:null,subject:null,body:null,course:state.plans.find((p:any)=>p.id===input.id)?.assessment.course||null,notes:s.detail+' Study session ID: '+s.id};await saveProposal(proposal,state,null,actionId);await db.prepare('UPDATE study_sessions SET action_id=? WHERE id=?').bind(actionId,s.id).run();}
  }
  if(input.op==='practice'){const feedbackId=input.course+':'+input.topic.toLowerCase();await db.prepare('INSERT INTO practice_feedback(id,course,topic,confidence,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET confidence=excluded.confidence,updated_at=excluded.updated_at').bind(feedbackId,input.course,input.topic,input.confidence,at).run();}
  return json({ok:true,state:await assistantState()});
 }catch(e){return json({error:e instanceof Error?e.message:'The request could not be completed.'},400);}
}
