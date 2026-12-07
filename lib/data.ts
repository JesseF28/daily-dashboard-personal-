import { env } from 'cloudflare:workers';
import { SOURCE_DEFINITIONS } from './domain.mjs';
import { runtimeInfo } from './runtime';
export function database(){if(!env.DB)throw new Error('Database is not configured.');return env.DB;}
export async function readState(){
 const db=database();
 const [items,sources,activity,prefs,request,tombstones,academics,study]=await Promise.all([
  db.prepare('SELECT * FROM items WHERE status != ? ORDER BY start LIMIT 1500').bind('cancelled').all(),
  db.prepare('SELECT * FROM sources').all(),
  db.prepare('SELECT * FROM activity ORDER BY at DESC LIMIT 80').all(),
  db.prepare('SELECT * FROM preferences').all(),
  db.prepare('SELECT * FROM sync_requests ORDER BY at DESC LIMIT 1').first(),
  db.prepare("SELECT id,external_id,title,detail,updated_at FROM items WHERE source='managed_calendar' AND status='cancelled' ORDER BY updated_at DESC LIMIT 300").all(),
  db.prepare('SELECT snapshot FROM course_snapshots ORDER BY id').all(),
  db.prepare("SELECT s.*,p.plan,a.status AS action_status FROM study_sessions s JOIN study_plans p ON p.id=s.plan_id LEFT JOIN assistant_actions a ON a.id=s.action_id WHERE s.status='planned' AND p.status='active' AND (a.status IS NULL OR a.status!='done') ORDER BY s.start LIMIT 200").all(),
 ]);
 return {runtime:runtimeInfo(),items:items.results.map((i:any)=>({...i,externalId:i.external_id,allDay:!!i.all_day,updatedAt:i.updated_at})),
 sources:SOURCE_DEFINITIONS.map(d=>({...d,...sources.results.find((s:any)=>s.id===d.id)})),
 activity:activity.results,preferences:Object.fromEntries(prefs.results.map((p:any)=>[p.id,JSON.parse(p.value)])),
 request,tombstones:tombstones.results,academics:academics.results.map((c:any)=>JSON.parse(c.snapshot)),studyItems:study.results.map((s:any)=>{const p=JSON.parse(s.plan);return {id:s.id,externalId:s.id,source:'assistant',title:s.title,kind:'focus',start:s.start,end:s.end,allDay:false,course:p.assessment.course,url:p.assessment.url,detail:s.detail,status:'active',updatedAt:s.updated_at};}),now:new Date().toISOString(),timezone:'America/Chicago'};
}
export function json(data:unknown,status=200){return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
export function validOrigin(request:Request){const origin=request.headers.get('origin');return !origin||origin===new URL(request.url).origin;}
