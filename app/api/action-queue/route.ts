import {z} from 'zod';
import {database,json,readState,validOrigin} from '@/lib/data';
import {assertFreshAction,prepareProposal} from '@/lib/assistant-actions.mjs';
export const dynamic='force-dynamic';
// This service endpoint relies on the verified owner-private Sites dispatch gate.
// It never sends email and accepts results only for an already-approved action.
export async function GET(){const r=await database().prepare("SELECT * FROM assistant_actions WHERE status IN ('queued','running') ORDER BY created_at LIMIT 20").all<any>();return json({actions:r.results.map(a=>({...a,payload:JSON.parse(a.payload)})),instructions:'Read .openai/calendar-actions.md through /api/sync-guide. Only queued actions were explicitly approved. Running actions need provider-state reconciliation, never a blind replay.'});}
const id=z.string().min(1).max(1800);
const schema=z.discriminatedUnion('op',[
 z.object({op:z.literal('claim'),id}),
 z.object({op:z.literal('finish'),id,status:z.enum(['done','failed']),error:z.string().max(1500).optional(),provider:z.object({calendarId:z.string().min(1).max(1100),eventId:z.string().min(1).max(1100),url:z.string().url().max(3000).optional(),title:z.string().max(300).optional(),start:z.string().datetime({offset:true}).optional(),end:z.string().datetime({offset:true}).optional(),verified:z.literal(true)}).optional()})
]);
export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Origin denied'},403);const raw=await request.text();if(raw.length>10000)return json({error:'Request too large'},413);let p;try{p=schema.safeParse(JSON.parse(raw));}catch{return json({error:'Invalid JSON'},400);}if(!p.success)return json({error:'Invalid action result'},400);
 const db=database(),input=p.data,at=new Date().toISOString();const action=await db.prepare('SELECT * FROM assistant_actions WHERE id=?').bind(input.id).first<any>();if(!action)return json({error:'Unknown action'},404);
 const payload=JSON.parse(action.payload);
 if(payload.localStudy)return json({error:'Daily Life study blocks are managed locally, not by the provider worker.'},400);
 if(input.op==='claim'){
  if(action.status!=='queued')return json({claimed:false,status:action.status},409);
  try{const state=await readState();assertFreshAction({payload},state);prepareProposal(payload,{...state,managedCalendarId:payload.managedCalendarId,skipStudySessionId:payload.studySessionId});}catch(e){await db.prepare("UPDATE assistant_actions SET status='failed',error=?,updated_at=? WHERE id=? AND status='queued'").bind(String(e),at,input.id).run();return json({error:'The source event or available time changed; prepare a new proposal.'},409);}
  const r=await db.prepare("UPDATE assistant_actions SET status='running',updated_at=? WHERE id=? AND status='queued'").bind(at,input.id).run();return json({claimed:!!r.meta.changes});
 }
 if(action.status==='done'||action.status==='failed')return json({ok:true,status:action.status});
 if(action.status!=='running')return json({error:'Only claimed, approved actions may be completed.'},409);
 if(input.status==='done'&&!input.provider)return json({error:'Verified provider readback is required.'},400);
 const provider=input.provider;
 if(provider){
  const target=payload.target?.externalId;const expectedCalendar=target?target.slice(0,target.lastIndexOf('/')):payload.managedCalendarId;
  if(provider.calendarId!==expectedCalendar)return json({error:'Provider calendar does not match the approved target.'},400);
  if(target&&provider.eventId!==target.slice(target.lastIndexOf('/')+1))return json({error:'Provider event does not match the approved target.'},400);
  if(action.kind!=='calendar_remove'&&(Date.parse(provider.start||'')!==Date.parse(payload.start)||Date.parse(provider.end||'')!==Date.parse(payload.end)||provider.title!==payload.title))return json({error:'Provider readback differs from the approved change.'},400);
 }
 await db.prepare("UPDATE assistant_actions SET status=?,result=?,error=?,updated_at=? WHERE id=? AND status='running'").bind(input.status,provider?JSON.stringify(provider):null,input.error||null,at,input.id).run();
 if(input.status==='done'&&provider){
  const externalId=provider.calendarId+'/'+provider.eventId;const itemId=payload.target?.id||'managed_calendar:'+externalId;
  if(action.kind==='calendar_remove')await db.prepare("UPDATE items SET status='cancelled',updated_at=? WHERE id=?").bind(at,itemId).run();
  else if(payload.target)await db.prepare('UPDATE items SET title=?,start=?,end=?,updated_at=? WHERE id=?').bind(payload.title,payload.start,payload.end,at,itemId).run();
  else await db.prepare("INSERT INTO items(id,source,external_id,title,kind,start,end,all_day,course,location,url,detail,status,updated_at,fingerprint) VALUES(?,'managed_calendar',?,?,'focus',?,?,0,?,NULL,?,?,'active',?,?) ON CONFLICT(id) DO NOTHING").bind(itemId,externalId,payload.title,payload.start,payload.end,payload.course||null,provider.url||null,payload.notes,at,'assistant:'+action.id).run();
  await db.prepare('INSERT OR IGNORE INTO activity(id,at,source,title,detail) VALUES(?,?,?,?,?)').bind('calendar-action:'+action.id,at,'managed_calendar',action.kind==='calendar_remove'?'Removed '+payload.title:action.kind==='calendar_move'?'Moved '+payload.title:'Added '+payload.title,'Verified in Google Calendar after your approval.').run();
  if(payload.target){const ids=await db.prepare("SELECT id FROM assistant_actions WHERE kind='calendar_create' AND json_extract(result,'$.calendarId')=? AND json_extract(result,'$.eventId')=?").bind(provider.calendarId,provider.eventId).all<any>();for(const original of ids.results){if(action.kind==='calendar_remove')await db.prepare("UPDATE study_sessions SET status='skipped',manual=1,updated_at=? WHERE action_id=?").bind(at,original.id).run();else await db.prepare('UPDATE study_sessions SET start=?,end=?,manual=1,updated_at=? WHERE action_id=?').bind(payload.start,payload.end,at,original.id).run();}}
 }
 return json({ok:true,status:input.status});
}
