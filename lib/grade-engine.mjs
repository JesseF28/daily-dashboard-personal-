export const numeric = x => typeof x==='number' && Number.isFinite(x);
export const gradeKey = s => String(s||'').toLowerCase().normalize('NFKD').replace(/long[\s-]*term/g,'').replace(/view statistics for[\s\S]*/i,'').replace(/[^a-z0-9]/g,'');
export const mean = values => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null;
export function groupAverage(group, scores){
 let values=group.items.filter(i=>i.status!=='excluded').map(i=>numeric(i.score)&&i.status==='graded'?i.score:scores[i.id]).filter(numeric);
 const keep=Math.max(1,group.items.filter(i=>i.status!=='excluded').length-(group.dropLowest||0));
 if(values.length>keep)values=values.sort((a,b)=>b-a).slice(0,keep);
 return mean(values);
}
export function gradedAverage(course){
 let earned=0,weight=0;
 for(const group of course.groups||[]){
  const values=group.items.filter(i=>i.status==='graded'&&numeric(i.score)).map(i=>i.score);
  const avg=group.currentScore??groupAverage(group,{});
  // A category's current mean excludes unknown work; it is not locked final-course credit.
  if(numeric(avg)&&group.weight>0&&(values.length||numeric(group.currentScore))){earned+=avg*group.weight;weight+=group.weight;}
 }
 return weight?earned/weight:null;
}
export function defaultScenario(course){
 const current=gradedAverage(course)??75;const scores={};
 for(const group of course.groups||[]){
  const history=mean(group.items.filter(i=>i.status==='graded'&&numeric(i.score)).map(i=>i.score));
  const baseline=group.currentScore??history??current;
  for(const item of group.items)if(item.status!=='graded'&&item.status!=='excluded')scores[item.id]=Math.min(100,Math.max(0,baseline));
 }
 return scores;
}
export function projectGrade(course, scenario={}){
 if(course.mode!=='weighted'||Math.abs((course.groups||[]).reduce((a,g)=>a+g.weight,0)-100)>.15)return null;
 const scores={...defaultScenario(course),...scenario};
 let groups=course.groups;
 if(course.rules?.replaceLowestWithFinal){
  const {examGroupId,finalGroupId}=course.rules.replaceLowestWithFinal;
  const finalGroup=groups.find(g=>g.id===finalGroupId), examGroup=groups.find(g=>g.id===examGroupId);
  const final=finalGroup&&groupAverage(finalGroup,scores);
  if(examGroup&&numeric(final)){
   const exams=examGroup.items.filter(i=>i.status!=='excluded');
   const values=exams.map(i=>i.status==='graded'?i.score:scores[i.id]);
   const lowest=Math.min(...values.filter(numeric));
   if(final>lowest){const index=values.indexOf(lowest);groups=groups.map(g=>g.id!==examGroupId?g:{...g,items:exams.map((i,n)=>n===index?{...i,status:'graded',score:final}:i)});}
  }
 }
 let total=0;
 for(const group of groups){const avg=groupAverage(group,scores);if(!numeric(avg))return null;total+=avg*group.weight/100;}
 return total;
}
export function requiredScore(course,itemId,target,scenario={}){
 if(!numeric(target)||!course.groups?.some(g=>g.items.some(i=>i.id===itemId&&i.status!=='graded'&&i.status!=='excluded')))return {status:'unavailable',score:null};
 const at=x=>projectGrade(course,{...scenario,[itemId]:x});
 const low=at(0),high=at(100);
 if(!numeric(low)||!numeric(high))return {status:'unavailable',score:null};
 if(low>=target)return {status:'secured',score:0};
 if(high<target-1e-8)return {status:'unreachable',score:null,max:high};
 let a=0,b=100;
 for(let n=0;n<45;n++){const mid=(a+b)/2;if(at(mid)>=target)b=mid;else a=mid;}
 return {status:'reachable',score:b};
}
export function scenarioRange(course,scenario={}){
 const pending=(course.groups||[]).flatMap(g=>g.items).filter(i=>i.status!=='graded'&&i.status!=='excluded');
 return {min:projectGrade(course,Object.fromEntries(pending.map(i=>[i.id,0]))),max:projectGrade(course,Object.fromEntries(pending.map(i=>[i.id,100])))};
}
export function postedPointsAverage(course){const scored=(course.assessments||[]).filter(a=>a.status==='graded'&&numeric(a.earned)&&a.possible>0);const possible=scored.reduce((n,a)=>n+a.possible,0);return possible?100*scored.reduce((n,a)=>n+a.earned,0)/possible:null;}
export function mergePublishedScores(brightspace=[],gradescope=[]){
 const out=brightspace.map(i=>({...i,sources:[...(i.sources||['Brightspace'])]}));
 for(const item of gradescope){
  const previous=out.find(a=>gradeKey(a.title)===gradeKey(item.title));
  if(!previous){out.push({...item,sources:['Gradescope']});continue;}
  previous.sources=[...new Set([...previous.sources,'Gradescope'])];
  if(item.status==='graded'&&previous.status!=='graded')Object.assign(previous,item,{sources:previous.sources});
  else if(item.status==='graded'&&previous.status==='graded'&&Math.abs(item.score-previous.score)>.05)previous.disagreement={brightspace:previous.score,gradescope:item.score};
  else if(item.status!=='graded'&&previous.rawScore===0){previous.score=null;previous.status='ungraded';previous.evidence='Gradescope reports submitted or ungraded; Brightspace zero is not treated as an earned zero.';}
 }
 return out;
}
