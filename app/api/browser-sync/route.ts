import {z} from 'zod';
import {database,json,readState,validOrigin} from '@/lib/data';
import {normalizeBrowserGrades,readGradescopeRows} from '@/lib/grade-import.mjs';
import {learningSourceSchema,normalizeLearningSources} from '@/lib/learning-import';
import policies from '../../../.openai/grade-policies.json';
import {POST as syncSources} from '../sync/route';
export const dynamic='force-dynamic';
const https=z.string().url().max(3000).refine(v=>v.startsWith('https://'));
const book=z.object({courseId:z.string().max(50),code:z.string().max(50).optional(),url:https,rows:z.array(z.object({category:z.boolean().optional(),cells:z.array(z.string().max(5000)).max(8),dropped:z.boolean().optional()})).max(400)});
const schema=z.object({learning:z.array(learningSourceSchema).max(2).optional(),observedAt:z.string().datetime({offset:true}),books:z.array(book).max(10),
 gradescope:z.array(z.object({courseId:z.string().max(50),code:z.string().max(50),url:https,rows:z.array(z.object({name:z.string().max(300),status:z.string().max(200),url:https.nullable().optional(),times:z.array(z.object({text:z.string().max(120),date:z.string().max(80).nullable(),label:z.string().max(180).nullable()})).max(5).optional()})).max(100)})).max(10),
 aiMidterm:z.object({title:z.string().max(100),percent:z.number().min(0).max(200),url:https}).optional(),
 materials:z.array(z.object({id:z.string().max(500),course:z.string().max(120),title:z.string().max(300),url:https,excerpt:z.string().max(18000)})).max(60).optional(),
 mail:z.object({account:z.string().email().max(200),rows:z.array(z.object({id:z.string().max(1000),title:z.string().max(300),sender:z.string().max(200),preview:z.string().max(1200),dateText:z.string().max(100).optional(),url:https.optional()})).max(40)}).optional(),
});
export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Origin denied'},403);
 const text=await request.text();if(text.length>1800000)return json({error:'Payload too large'},413);
 let value;try{value=JSON.parse(text);}catch{return json({error:'Invalid JSON'},400);}
 const p=schema.safeParse(value);if(!p.success)return json({error:'Invalid browser data',issues:p.error.flatten()},400);
 const raw=p.data;const now=Date.now();if(Date.parse(raw.observedAt)>now+300000)return json({error:'Future observation timestamp'},400);
 const learning=normalizeLearningSources(raw.learning||[]);
 const state=await readState();const courses=normalizeBrowserGrades(raw,policies,state.items,now);const db=database();
 const statements=courses.map(c=>db.prepare('INSERT INTO course_snapshots(id,snapshot,observed_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET snapshot=excluded.snapshot,observed_at=excluded.observed_at WHERE excluded.observed_at>=course_snapshots.observed_at').bind(c.id,JSON.stringify(c),raw.observedAt));
 for(const m of [...(raw.materials||[]),...learning.materials])statements.push(db.prepare('INSERT INTO study_materials(id,course,title,url,excerpt,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,url=excluded.url,excerpt=excluded.excerpt,updated_at=excluded.updated_at WHERE excluded.updated_at>=study_materials.updated_at').bind(m.id,m.course,m.title,m.url,m.excerpt,raw.observedAt));
 for(const course of courses){
  const previous=state.academics.find((c:any)=>c.id===course.id);
  if(previous&&previous.observedAt>=raw.observedAt)continue;
  for(const grade of course.assessments.filter((a:any)=>a.status==='graded')){
   const old=previous?.assessments.find((a:any)=>a.id===grade.id);
   if(old?.status==='graded'&&old.score===grade.score)continue;
   statements.push(db.prepare('INSERT OR IGNORE INTO activity(id,at,source,title,detail) VALUES(?,?,?,?,?)').bind('grade:'+grade.id+':'+raw.observedAt,raw.observedAt,'brightspace_grades',`${course.code}: ${grade.title}`,`${old?.status==='graded'?'Score updated':'Published score imported'}: ${Number(grade.score).toFixed(1)}%. ${grade.sources.join(' + ')}.`));
  }
 }
 for(let n=0;n<statements.length;n+=40)await db.batch(statements.slice(n,n+40));
 const sources:any[]=[...learning.sources];
 if(raw.books.length)sources.push({id:'brightspace_grades',status:'connected',account:'School · signed-in browser',detail:'Published gradebook scores imported through your authorized browser session. Browser refresh runs on this computer; sessions may require sign-in again.'});
 if(raw.gradescope.length)sources.push({id:'gradescope',status:'connected',account:'School · signed-in browser',detail:'Real scores, assignment deadlines and submission status from Gradescope, matched to Brightspace without double counting. Browser sync requires this computer online.',items:raw.gradescope.flatMap(b=>readGradescopeRows(b).filter((a:any)=>a.due).map((a:any)=>({externalId:a.id,title:a.title,kind:'deadline',course:b.code,start:a.due,end:null,allDay:false,url:a.url,status:a.status==='graded'||/^submitted/i.test(a.submission)?'submitted':'active',detail:a.status==='graded'?`Published score: ${a.earned} / ${a.possible}. Submitted work is kept as a record.`:`Gradescope: ${a.submission}. Published due time, not the late-submission cutoff.`})))});
 if(raw.mail)sources.push({id:'school_email',status:'connected',account:raw.mail.account,detail:'School Outlook read through your signed-in browser. Recent message previews are imported; your personal Outlook account stays separate.',items:raw.mail.rows.map(m=>({externalId:m.id,title:m.title,kind:'message',allDay:false,start:null,end:null,url:m.url||'https://outlook.cloud.microsoft/mail/',detail:[m.sender,m.dateText,m.preview].filter(Boolean).join(' · ').slice(0,1500),status:'active'}))});
 const response=await syncSources(new Request(new URL('/api/sync',request.url),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transport:'browser',runId:'browser-'+raw.observedAt,generatedAt:raw.observedAt,sources})}));
 if(!response.ok)return response;
 return json({ok:true,courses:courses.length,publishedScores:courses.reduce((n,c)=>n+c.assessments.filter(a=>a.status==='graded').length,0),mail:raw.mail?.rows.length||0,learningSources:learning.sources.map(s=>({id:s.id,status:s.status})),learningMaterials:learning.materials.length,learningAssignments:learning.sources.reduce((n,s)=>n+(s.items?.length||0),0)});
}
