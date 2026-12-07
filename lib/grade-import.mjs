import {gradeKey,mean,mergePublishedScores,numeric} from './grade-engine.mjs';
const ratio=s=>{const m=String(s||'').match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);return m&&+m[2]>0?{earned:+m[1],possible:+m[2],score:100*(+m[1])/(+m[2])}:null;};
function cleanName(s){return String(s||'').split('\n')[0].replace(/View statistics for.*/i,'').trim();}
export function readBrightspaceRows(book){
 const weighted=book.rows?.[0]?.cells?.some(c=>/Weight Achieved/i.test(c));let category='';const items=[];
 for(const [n,row] of (book.rows||[]).entries()){
  if(n===0)continue;
  const cells=[...row.cells];while(cells.length&&!cells[0].trim())cells.shift();
  const title=cleanName(cells[0]);if(!title)continue;
  if(row.category){category=title;continue;}
  // Top-level items after a category are siblings, not children of that category.
  if(row.cells[0]?.trim())category='';
  const points=ratio(cells[1]),grade=cells[weighted?3:2]||'',percent=grade.match(/(\d+(?:\.\d+)?)\s*%/);
  const score=points?.score??(percent?+percent[1]:null);
  items.push({id:book.courseId+':'+gradeKey(title),title,category,score,rawScore:score,earned:points?.earned??null,possible:points?.possible??null,
   status:numeric(score)?'graded':grade&&!/^[-–\s%]+$/.test(grade)?'qualitative':'ungraded',rating:numeric(score)?null:grade.replace(/^[-–]+$/,'').trim()||null,
   kind:/\b(exam|examen|midterm|prueba)\b/i.test(title)&&!/repaso|review/i.test(title)?'exam':'coursework',observedDropped:!!row.dropped,sources:['Brightspace'],url:book.url});
 }
 return items;
}
export function schoolDate(value){const text=String(value||'').replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2})(\d{2})$/,'$1T$2$3:$4');return /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(text)&&Number.isFinite(Date.parse(text))?new Date(text).toISOString():null;}
export function readGradescopeRows(book){return (book.rows||[]).filter(r=>r.name&&!/does not count|sample assignment/i.test(r.name)).map(r=>{
 const points=ratio(r.status);const title=r.name.trim();return {id:book.courseId+':'+gradeKey(title),title,category:'',score:points?.score??null,rawScore:points?.score??null,earned:points?.earned??null,possible:points?.possible??null,status:points?'graded':'ungraded',rating:null,kind:/^(exam|midterm|final)/i.test(title)?'exam':'coursework',sources:['Gradescope'],url:r.url||book.url,submission:r.status,
 due:schoolDate(r.times?.find(t=>/^Due at/i.test(t.label||''))?.date)};});}
function isFuture(item,calendar,code,now){
 const key=gradeKey(item.title);if(key.length<4)return false;
 const token=key.match(/(?:exam|examen|midterm|pruebaoral|problemset)\d+|finalexam/)?.[0]||key;
 return calendar.some(e=>e.start&&Date.parse(e.start)>now&&(!e.course||gradeKey(e.course)===gradeKey(code))&&gradeKey(e.title).includes(token));
}
export function normalizeBrowserGrades(raw,policies,calendar=[],now=Date.now()){
 if(!raw.books?.length&&!raw.gradescope?.length&&!raw.aiMidterm)return [];
 const snapshots=[];
 for(const policy of policies.courses){
  const book=(raw.books||[]).find(b=>b.courseId===policy.id);
  const remote=(raw.gradescope||[]).find(b=>gradeKey(b.code)===gradeKey(policy.code));
  if(!book&&!remote&&!(policy.code==='AI 1010'&&raw.aiMidterm)&&policy.mode!=='unavailable')continue;
  let scores=mergePublishedScores(book?readBrightspaceRows(book):[],remote?readGradescopeRows(remote):[]);
  for(const item of scores){
   if(item.rawScore===0&&isFuture(item,calendar,policy.code,now)){item.score=null;item.status='ungraded';item.evidence='Future assessment date is in your connected calendar. The posted zero is treated as a placeholder.';}
  }
  if(policy.code==='AI 1010'&&raw.aiMidterm)scores.push({id:policy.id+':midterm',title:'AI 1010 Midterm',score:raw.aiMidterm.percent,earned:null,possible:null,status:'graded',kind:'exam',sources:['Brightspace'],url:raw.aiMidterm.url});
  const groups=(policy.groups||[]).map(g=>{
   let items;
   if(g.quizAggregate){
    const quizScores=scores.filter(a=>/^quiz\s*\d+/i.test(a.title)&&a.status==='graded').map(a=>a.score).sort((a,b)=>b-a);
    const current=mean(quizScores.slice(0,Math.max(1,quizScores.length-1)));
    items=[{id:policy.id+':'+g.id+':forecast',title:g.name,status:'ungraded',score:null,kind:'category',sources:['Syllabus'],evidence:'Forecast for the entire final quiz category, including future quizzes and software exercises.'}];
    return {...g,items,currentScore:current};
   }
   if(g.aggregate){items=[{id:policy.id+':'+g.id+':forecast',title:g.name,status:'ungraded',score:null,kind:'category',sources:['Brightspace'],evidence:'Whole-category forecast; individual allocations are not published.'}];}
   else if(g.titles){items=g.titles.map(title=>scores.find(a=>gradeKey(a.title)===gradeKey(title))||{id:policy.id+':'+gradeKey(title),title,status:'ungraded',score:null,kind:/exam|midterm/i.test(title)?'exam':'coursework',sources:['Syllabus'],evidence:'Listed in the published grading policy; score not yet released.'});}
   else if(g.direct){items=scores.filter(a=>gradeKey(a.title).startsWith(gradeKey(g.direct)));}
   else items=scores.filter(a=>gradeKey(a.category)===gradeKey(g.match));
   return {...g,items};
  });
  const total=groups.reduce((n,g)=>n+g.weight,0);
  const missing=policy.mode==='weighted'&&(Math.abs(total-100)>.15||groups.some(g=>!g.items.length));
  const notes=[...(policy.notes||[])];if(missing)notes.push('Some required category data is missing. Final-grade forecasting stays disabled until a complete model is available.');
  snapshots.push({id:policy.id,code:policy.code,name:policy.name,mode:missing?'unknown':policy.mode,groups,assessments:scores,notes,rules:policy.rules||{},url:policy.url,policyUrl:policy.policyUrl||policy.url,observedAt:raw.observedAt||new Date(now).toISOString(),sources:[...(book?['Brightspace']:[]),...(remote?['Gradescope']:[])]});
 }
 return snapshots;
}
