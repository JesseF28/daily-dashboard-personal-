import {z} from 'zod';
const instant=z.string().datetime({offset:true});
export const proposalSchema=z.object({kind:z.enum(['calendar_create','calendar_move','calendar_remove','draft_email']),title:z.string().min(1).max(300),itemId:z.string().max(1100).nullable(),start:instant.nullable(),end:instant.nullable(),recipient:z.string().max(200).nullable(),subject:z.string().max(300).nullable(),body:z.string().max(12000).nullable(),course:z.string().max(120).nullable(),notes:z.string().max(1500)}).strict();
export function prepareProposal(input,state,now=Date.now()){
 const p=proposalSchema.parse(Object.fromEntries(Object.keys(proposalSchema.shape).map(k=>[k,input[k]])));const target=p.itemId?[...state.items,...(state.studyItems||[])].find(i=>i.id===p.itemId):null;const localStudy=target?.source==='assistant';
 if(p.kind==='draft_email'){
  if(!p.body?.trim()||!p.subject?.trim())throw new Error('A draft needs a subject and body.');
  if(p.recipient&&!z.string().email().safeParse(p.recipient).success)throw new Error('The recipient address needs to be verified.');
  return {...p,sourceId:target?.kind==='message'?target.id:null,recipient:p.recipient||''};
 }
 if(p.kind!=='calendar_create'){
  if(!target)throw new Error('That calendar item is no longer available.');
  if(!localStudy&&(!['google','managed_calendar'].includes(target.source)||!target.externalId?.includes('/')))throw new Error('This source is read-only here. Open the original calendar to change it.');
  if(localStudy&&state.sessions?.find(s=>s.id===target.id)?.actionId)throw new Error('Cancel the attached Google calendar update before moving or removing this study block.');
  if(target.allDay)throw new Error('All-day changes need to be made in the original calendar for now.');
  if(!['event','focus'].includes(target.kind))throw new Error('School deadlines and published assessment dates stay controlled by their source.');
  p.title=target.title;
 }
 if(p.kind!=='calendar_remove'){
  if(!p.start||!p.end||Date.parse(p.end)<=Date.parse(p.start))throw new Error('Choose an exact start and end time.');
  if(Date.parse(p.start)<now-60000||Date.parse(p.start)>now+366*86400000)throw new Error('Choose a future time within the next year.');
  if(Date.parse(p.end)-Date.parse(p.start)>24*3600000)throw new Error('A timed calendar block must be at most 24 hours.');
  if(localStudy){const plan=state.plans?.find(x=>x.id===state.sessions?.find(s=>s.id===target.id)?.planId);if(Date.parse(p.end)-Date.parse(p.start)!==45*60000)throw new Error('Study sessions remain 45 minutes long.');if(plan&&Date.parse(p.end)>=Date.parse(plan.assessment.start))throw new Error('Study sessions must finish before the assessment.');}
  const overlap=[...state.items,...(state.studyItems||[])].find(i=>i.id!==target?.id&&i.id!==state.skipStudySessionId&&i.start&&i.end&&!i.allDay&&!['message','availability','deadline','assignment','grade'].includes(i.kind)&&i.status!=='cancelled'&&Date.parse(p.start)<Date.parse(i.end)&&Date.parse(p.end)>Date.parse(i.start));
  if(overlap)throw new Error(`This time overlaps “${overlap.title}”. Ask for another available time.`);
 }
 return {...p,target:target?{id:target.id,source:target.source,externalId:target.externalId,title:target.title,start:target.start,end:target.end,url:target.url,detail:target.detail,updatedAt:target.updatedAt}:null,localStudy,managedCalendarId:state.managedCalendarId,studySessionId:state.skipStudySessionId||null};
}
export function assertFreshAction(action,state){
 const p=action.payload;
 if(p.target){const current=[...state.items,...(state.studyItems||[])].find(i=>i.id===p.target.id);if(!current||current.updatedAt!==p.target.updatedAt||current.start!==p.target.start||current.end!==p.target.end)throw new Error('This event changed after the proposal. Ask the assistant to prepare it again.');}
 return true;
}
export const outputSchema={type:'object',additionalProperties:false,properties:{reply:{type:'string'},references:{type:'array',items:{type:'string'}},proposals:{type:'array',items:{type:'object',additionalProperties:false,properties:{kind:{type:'string',enum:['calendar_create','calendar_move','calendar_remove','draft_email']},title:{type:'string'},itemId:{type:['string','null']},start:{type:['string','null']},end:{type:['string','null']},recipient:{type:['string','null']},subject:{type:['string','null']},body:{type:['string','null']},course:{type:['string','null']},notes:{type:'string'}},required:['kind','title','itemId','start','end','recipient','subject','body','course','notes']}},practice:{type:'array',items:{type:'object',additionalProperties:false,properties:{course:{type:'string'},topic:{type:'string'},question:{type:'string'},answer:{type:'string'},explanation:{type:'string'}},required:['course','topic','question','answer','explanation']}}},required:['reply','references','proposals','practice']};
