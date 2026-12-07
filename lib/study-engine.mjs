import {addDays,dateKey,TZ} from './domain.mjs';
import {gradeKey} from './grade-engine.mjs';
export function centralTime(day,hour,minute=0){
 // Resolve the offset on the intended day, including daylight-saving changes.
 let instant=Date.parse(day+`T${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}:00Z`);
 for(let n=0;n<3;n++){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(instant)).map(x=>[x.type,x.value]));const actual=Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);const desired=Date.parse(day+`T${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}:00Z`);instant+=desired-actual;}
 return new Date(instant).toISOString();
}
const excluded=/\b(review|repaso|practice|sample|guide|slides|lecture|solutions?|corrections?|resource|availability|available|opens?|closes?|previous semester)\b/i;
export function courseForItem(item,academics=[]){
 if(item.course)return item.course;
 const title=gradeKey(item.title);const coded=academics.filter(c=>title.includes(gradeKey(c.code)));if(coded.length===1)return coded[0].code;
 const aliases=[[/calculus|multivariablecalc/i,/calculus/i],[/spanish|examen|pruebaoral/i,/spanish/i],[/economicstatistics/i,/economicstatistics/i],[/beinghuman/i,/beinghuman/i]];
 for(const [pattern,name]of aliases)if(pattern.test(title)){const matches=academics.filter(c=>name.test(gradeKey(c.name)));if(matches.length===1)return matches[0].code;}
 return null;
}
export function upcomingAssessments(items,academics=[],now=Date.now(),days=35){
 const seen=new Map();
 for(const source of items){const i={...source,course:courseForItem(source,academics)};
  if(!i.course||!i.start||i.status!=='active'||i.kind==='availability'||excluded.test(i.title))continue;
  if(i.allDay&&i.end&&Date.parse(i.end)-Date.parse(i.start)>86400000)continue;
  if(i.kind!=='exam'&&!/\b(exam|examen|prueba(?:\s+oral)?|midterm|final|quiz|test)\s*(?:\d|[IVX]+\b|$|[:–—-])/i.test(i.title))continue;
  if(Date.parse(i.start)<now||Date.parse(i.start)>now+days*86400000)continue;
  const course=academics.find(c=>gradeKey(c.code)===gradeKey(i.course));
  const key=gradeKey(i.title);const match=course?.groups?.flatMap(g=>g.items.map(a=>({...a,weight:g.weight/g.items.length}))).find(a=>gradeKey(a.title)===key||key.includes(gradeKey(a.title)));
  const type=/quiz|test/i.test(i.title)&&!/exam|midterm|final/i.test(i.title)?'quiz':'exam';
  const nameKey=key.replace(gradeKey(i.course),'');const token=nameKey.match(/(?:pruebaoral|examen|exam|midterm|quiz|test)\d+/)?.[0]||(/final.*exam|exam.*final/.test(nameKey)?'finalexam':nameKey.replace(/due|assignment/g,''));
  const signature=[gradeKey(i.course),token,dateKey(i.start)].join(':');const preference=(i.allDay?0:10)+(i.source==='brightspace'?5:0);const prior=seen.get(signature);
  if(prior&&prior.preference>=preference)continue;
  seen.set(signature,{id:i.id,title:i.title,course:i.course,start:i.start,allDay:i.allDay,url:i.url,type,weight:match?.weight??null,preference,daysAway:Math.ceil((Date.parse(i.start)-now)/86400000)});
 }
 return [...seen.values()].sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
}
export function slotsForDay(day,items,existing=[],now=Date.now()){
 const busy=[...items.filter(i=>i.status!=='cancelled'&&i.start&&!['availability','message','deadline','assignment','grade'].includes(i.kind)&&!(i.allDay&&i.course&&i.end&&Date.parse(i.end)-Date.parse(i.start)>86400000&&/exam|examen|prueba|quiz|test/i.test(i.title))).map(i=>({start:i.allDay?centralTime(dateKey(i.start),0):i.start,end:i.allDay?centralTime(i.end?.slice(0,10)||addDays(dateKey(i.start),1),0):i.end||new Date(Date.parse(i.start)+3600000).toISOString()})),...existing.filter(s=>s.status!=='archived').map(s=>({start:s.start,end:s.end}))];
 const out=[];
 for(let minute=9*60;minute+45<=21*60;minute+=15){const start=centralTime(day,Math.floor(minute/60),minute%60),end=new Date(Date.parse(start)+45*60000).toISOString();if(Date.parse(start)<now+30*60000)continue;if(busy.some(b=>Date.parse(start)<Date.parse(b.end)+15*60000&&Date.parse(end)>Date.parse(b.start)-15*60000))continue;out.push({start,end});}
 return out;
}
export function buildStudyPlans(items,academics,materials=[],previousSessions=[],feedback=[],now=Date.now()){
 items=items.map(i=>({...i,course:courseForItem(i,academics)}));
 const assessments=upcomingAssessments(items,academics,now);const today=dateKey(new Date(now));const sessions=previousSessions.filter(s=>s.manual||s.status==='done'||s.actionId||s.action_id);const plans=[];
 for(const a of assessments){
  const id='plan:'+a.id;const kept=sessions.filter(s=>(s.planId||s.plan_id)===id&&s.status!=='skipped');const total=a.type==='quiz'?4:Math.min(12,Math.max(6,Math.ceil((a.weight||20)/3)));
  const courseMaterials=materials.filter(m=>gradeKey(m.course)===gradeKey(a.course));const token=gradeKey(a.title).match(/(?:examen|exam|midterm|pruebaoral|quiz|test)\d+/)?.[0]||(/final/i.test(a.title)?'finalexam':'');const dedicated=token?courseMaterials.filter(m=>gradeKey(m.title).startsWith(token)&&!/exclusions|sample/i.test(m.title)):[];const related=token?courseMaterials.filter(m=>gradeKey(m.title).includes(token)):[];
  const topics=(dedicated.length?dedicated:related.length?related:courseMaterials).map(m=>({title:m.title,url:m.url}));
  const weak=feedback.filter(f=>gradeKey(f.course)===gradeKey(a.course)&&f.confidence==='needs_work').map(f=>f.topic);
  const allocated=[...kept];let remaining=Math.max(0,total-kept.length);
  const deadline=Date.parse(a.allDay?centralTime(dateKey(a.start),0):a.start);const days=Math.min(21,Math.max(1,a.daysAway));const startOffset=Math.max(0,a.daysAway-21);
  for(let n=0;n<remaining;n++){
   const ideal=startOffset+Math.max(0,Math.floor(n*Math.max(0,days-1)/Math.max(1,remaining-1)));const candidateDays=Array.from({length:days+1},(_,d)=>d+startOffset).sort((x,y)=>Math.abs(x-ideal)-Math.abs(y-ideal)||x-y);let slot;
   for(const offset of candidateDays){const day=addDays(today,offset);const load=sessions.filter(s=>dateKey(s.start)===day&&s.status!=='skipped').length;if(load>=3)continue;const available=slotsForDay(day,items,sessions,now).filter(s=>Date.parse(s.end)<deadline-2*3600000);if(available.length){slot=available.find(s=>new Date(s.start).getUTCHours()>=17)||available[0];break;}}
   if(!slot)break;
   const phase=n===0&&!kept.some(s=>/Diagnose/.test(s.title))?'Diagnose & map topics':n>=remaining-2?(n===remaining-1?'Recall & final review':'Timed practice'):'Practice & correct mistakes';
   const chunk=Math.max(1,Math.ceil(topics.length/Math.max(1,remaining-3)));const selectedTopics=phase==='Practice & correct mistakes'?topics.slice(Math.max(0,n-1)*chunk,Math.max(1,n)*chunk):topics;
   const topic=(n%3===1?weak[n%Math.max(1,weak.length)]:null)||selectedTopics.map(t=>t.title).join('; ')||topics[n%Math.max(1,topics.length)]?.title;
   const detail=[phase==='Diagnose & map topics'?'Try a short closed-book diagnostic. List the topics you cannot yet explain.':phase==='Timed practice'?'Work timed problems without notes. Check your reasoning and keep an error log.':phase==='Recall & final review'?'Recall key ideas from memory. Rework your error log and stop early enough to rest.':'Solve problems from available course materials. Explain each method aloud and revisit mistakes.',topic?`Focus: ${topic}.`:'No topic coverage has been verified yet. Use the instructor’s posted assessment scope.',topics.length?'Linked course material is a preparation resource; its inclusion does not prove it is on this assessment.':'Course material is still needed for an assessment-specific topic plan.'].join(' ');
   const session={id:id+':'+n+':'+slot.start,planId:id,title:`${a.course} · ${phase}`,detail,status:'planned',manual:0,...slot};sessions.push(session);allocated.push(session);
  }
  const unallocated=Math.max(0,total-allocated.length);plans.push({id,assessmentId:a.id,assessment:a,sessionCount:allocated.length,targetSessions:total,unscheduledMinutes:unallocated*45,topics,weakTopics:weak,generatedAt:new Date(now).toISOString(),note:unallocated?'There is not enough free time under the current limits. The remaining workload is shown instead of creating conflicts.':'Sessions are spaced around known commitments, with a 15-minute buffer and a maximum of three study sessions per day.'});
 }
 return {plans,sessions:sessions.filter(s=>plans.some(p=>p.id===(s.planId||s.plan_id)))};
}
export function dailyPriorities(items,academics,now=Date.now()){
 return items.filter(i=>i.start&&i.status==='active'&&!['message','availability'].includes(i.kind)&&!excluded.test(i.title)&&!(i.allDay&&i.end&&Date.parse(i.end)-Date.parse(i.start)>86400000)&&Date.parse(i.start)>=now&&Date.parse(i.start)<now+7*86400000).map(i=>({id:i.id,title:i.title,course:courseForItem(i,academics),start:i.start,score:(i.kind==='exam'?100:0)+(/deadline|assignment/.test(i.kind)?40:0)+Math.max(0,7-(Date.parse(i.start)-now)/86400000)*10})).sort((a,b)=>b.score-a.score).slice(0,5);
}
