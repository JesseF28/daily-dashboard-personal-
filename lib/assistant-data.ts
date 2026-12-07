import {env} from 'cloudflare:workers';
import {database,readState} from './data';
import {buildStudyPlans,dailyPriorities,upcomingAssessments} from './study-engine.mjs';
import {TOPIC_SQL} from './assistant-conversation.mjs';
import config from '../.openai/sync-config.json';
const parse=(r:any)=>({...r,...(r.payload?{payload:JSON.parse(r.payload)}:{}),...(r.result?{result:JSON.parse(r.result)}:{})});
export function assistantKey(){return (env as any).OPENAI_API_KEY||process.env.OPENAI_API_KEY;}
export async function assistantState(){
 const db=database();const state=await readState();
 const [messages,actions,drafts,plans,sessions,materials,feedback]=await Promise.all([
  db.prepare(`SELECT * FROM (SELECT *,ROW_NUMBER() OVER(PARTITION BY ${TOPIC_SQL} ORDER BY created_at DESC,id DESC) AS topic_rank FROM assistant_messages) WHERE topic_rank<=40 ORDER BY created_at DESC,id DESC`).all(),db.prepare('SELECT * FROM assistant_actions ORDER BY created_at DESC LIMIT 60').all(),db.prepare("SELECT * FROM email_drafts WHERE status='draft' ORDER BY updated_at DESC LIMIT 50").all(),db.prepare("SELECT * FROM study_plans WHERE status='active' ORDER BY updated_at DESC LIMIT 40").all(),db.prepare("SELECT s.* FROM study_sessions s JOIN study_plans p ON p.id=s.plan_id WHERE s.status!='archived' AND p.status='active' ORDER BY s.start LIMIT 300").all(),db.prepare('SELECT * FROM study_materials ORDER BY course,title LIMIT 80').all(),db.prepare('SELECT * FROM practice_feedback ORDER BY updated_at DESC LIMIT 100').all()]);
 return {...state,managedCalendarId:config.managedCalendarId,messages:messages.results.reverse().map((m:any)=>({...m,refs:JSON.parse(m.refs)})),actions:actions.results.map(parse),drafts:drafts.results,plans:plans.results.map((p:any)=>JSON.parse(p.plan)),sessions:sessions.results.map((s:any)=>({...s,planId:s.plan_id,actionId:s.action_id})),materials:materials.results,feedback:feedback.results,assessments:upcomingAssessments(state.items,state.academics),priorities:dailyPriorities(state.items,state.academics),modelReady:!!assistantKey(),model:'gpt-5-mini'};
}
export async function rebuildStudyPlans(){
 const db=database();const at=new Date().toISOString();const lock=JSON.stringify({token:crypto.randomUUID(),until:Date.now()+120000});const acquired=await db.prepare("INSERT INTO preferences(id,value) VALUES('study_build_lock',?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE json_extract(preferences.value,'$.until')<?").bind(lock,Date.now()).run();if(!acquired.meta.changes)return {plans:[],sessions:[]};try{const state=await assistantState();
 const resources=state.items.filter((i:any)=>i.course&&i.url&&i.detail&&Date.parse(i.start||'')>Date.now()-7*86400000&&/exam|quiz|review|practice|reading|section|syllabus|prueba|examen/i.test(i.title+' '+i.detail)).slice(0,40).map((i:any)=>({id:'calendar-note:'+i.id,course:i.course,title:'Course calendar note · '+i.title,url:i.url,excerpt:i.detail,updated_at:i.updatedAt||at}));
 if(resources.length)await db.batch(resources.map(m=>db.prepare('INSERT INTO study_materials(id,course,title,url,excerpt,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,excerpt=excluded.excerpt,updated_at=excluded.updated_at WHERE excluded.updated_at>=study_materials.updated_at').bind(m.id,m.course,m.title,m.url,m.excerpt,m.updated_at)));
 for(const m of resources)if(!state.materials.some((s:any)=>s.id===m.id))state.materials.push(m);
 const next=buildStudyPlans(state.items,state.academics,state.materials,state.sessions,state.feedback);
 const statements=[db.prepare("UPDATE study_plans SET status='archived' WHERE status='active'"),db.prepare("UPDATE study_sessions SET status='archived' WHERE status='planned' AND manual=0 AND action_id IS NULL")];
 for(const p of next.plans)statements.push(db.prepare("INSERT INTO study_plans(id,assessment_id,plan,status,updated_at) VALUES(?,?,?,'active',?) ON CONFLICT(id) DO UPDATE SET plan=excluded.plan,status='active',updated_at=excluded.updated_at").bind(p.id,p.assessmentId,JSON.stringify(p),at));
 for(const s of next.sessions)statements.push(db.prepare('INSERT INTO study_sessions(id,plan_id,title,start,end,detail,status,manual,action_id,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=CASE WHEN study_sessions.manual=0 AND study_sessions.action_id IS NULL THEN excluded.status ELSE study_sessions.status END,updated_at=excluded.updated_at').bind(s.id,s.planId||s.plan_id,s.title,s.start,s.end,s.detail,s.status,s.manual||0,s.actionId||s.action_id||null,at));
 for(let n=0;n<statements.length;n+=40)await db.batch(statements.slice(n,n+40));
 return next;
 }finally{await db.prepare("DELETE FROM preferences WHERE id='study_build_lock' AND value=?").bind(lock).run();}
}
