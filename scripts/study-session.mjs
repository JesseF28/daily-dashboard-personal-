import {createInterface} from 'node:readline';
import {readFile,writeFile,mkdir,rename,open,unlink} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';

export function fieldDiagram(kind) {
  const remix={
    'remix-a-div':[{label:'FIELD: A=(1,0), B=(-1,0)',f:(x,y)=>[x*x,y]}],
    'remix-a-match':[
      {label:'Plot A',f:(x,y)=>[-x,-2*y]},
      {label:'Plot B',f:(x,y)=>[y+1,-x]},
      {label:'Plot C',f:(x,y)=>[y,x]},
      {label:'Plot D',f:(x,y)=>[2*x,-y]},
    ],
    'remix-b-field':[{label:'FIELD (path C: x=-1, 1≤y≤3, upward)',f:(x,y)=>[-2*x*y,y]}],
  };
  const grids=remix[kind] || (kind==='mock' ? [{label:'FIELD (path C: x=1, 0≤y≤2, upward)',f:(x,y)=>[-x*y,2*y]}] : [
    {label:'Plot A',f:(x,y)=>[y,-x]}, {label:'Plot B',f:(x,y)=>[-x,-y]},
    {label:'Plot C',f:(x,y)=>[x,y+1]}, {label:'Plot D',f:(x,y)=>[2*x,y]},
  ]);
  const arrow=(u,v)=>{
    if(Math.hypot(u,v)<1e-9)return '·';
    return ['→','↗','↑','↖','←','↙','↓','↘'][(Math.round(Math.atan2(v,u)/(Math.PI/4))+8)%8];
  };
  return grids.map(({label,f})=>{
    const rows=[label,' y'];
    if(remix[kind]){
      rows.push('Each cell: direction [horizontal component, vertical component].',
        '           x=-2           x=-1            x=0            x=1            x=2');
      for(let y=3;y>=-2;y--)rows.push(`${String(y).padStart(4)}  ${Array.from({length:5},(_,i)=>{
        const [u,v]=f(i-2,y);return `${arrow(u,v)}[${u},${v}]`.padStart(14);
      }).join(' ')}`);
      rows.push('Exact component pairs preserve magnitude information; arrows are rounded directions.');
      return rows.join('\n');
    }
    for(let y=2;y>=-2;y-=.5)rows.push(`${String(y).padStart(4)}  ${Array.from({length:9},(_,i)=>arrow(...f(-2+i*.5,y))).join('  ')}`);
    rows.push('      -2          0           2   x','Arrows show direction; · = zero. Grid step = 0.5.');
    if(kind==='mock')rows.push('C: x=1, from y=0 to y=2; travel ↑.');
    return rows.join('\n');
  }).join('\n\n');
}

export function progressSummary(bank,state) {
  const entries=bank.questions.map(q=>({q,p:state.questions[q.id]}));
  const scored=entries.filter(({q,p})=>q.points&&Number.isFinite(p?.score));
  return {answered:entries.filter(({p})=>p?.answer?.trim()).length,
    reviewed:entries.filter(({p})=>p?.revealed).length,
    flagged:entries.filter(({p})=>p?.needsReview).length,
    mockScored:scored.length,mockEarned:scored.reduce((sum,{p})=>sum+p.score,0),
    mockPossible:scored.reduce((sum,{q})=>sum+q.points,0)};
}

export async function runStudy({bankPath,progressPath,input=process.stdin,output=process.stdout,help=false}) {
  const bank=JSON.parse(await readFile(bankPath,'utf8'));
  const scoredQuestions=bank.questions.filter(q=>q.points);
  const possible=scoredQuestions.reduce((sum,q)=>sum+q.points,0);
  const drillCount=bank.questions.length-scoredQuestions.length;
  const write=text=>output.write(String(text)+'\n');
  if(help){write('MATH 2300 Exam 3 terminal study\n\nChoose a bank: study --set original | --set remix-a | --set remix-b\nEach bank saves its own progress.\n\nMenu: review, practice, mock, resume, mistakes, progress, formulas, quit\n\nDuring a question: type your answer; /hint /solution /score N\n/mark /next /back /menu /quit\nScores are self-assessed. No API key, browser or internet is needed.');return;}
  await mkdir(path.dirname(progressPath),{recursive:true});
  const lockPath=progressPath+'.lock';let lock,rl;
  try {
    try{lock=await open(lockPath,'wx');}
    catch(error){
      if(error.code!=='EEXIST')throw error;
      const previous=JSON.parse(await readFile(lockPath,'utf8'));
      if(!Number.isInteger(previous.pid)||previous.pid<=0)throw new Error('Study lock has an invalid process ID.');
      let alive=true;try{process.kill(previous.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else if(e.code!=='EPERM')throw e;}
      if(alive)throw new Error('The study terminal is already open. Use that terminal, or close it before starting another.');
      await unlink(lockPath);lock=await open(lockPath,'wx');
    }
    await lock.writeFile(JSON.stringify({pid:process.pid,startedAt:new Date().toISOString()}));
    let state;
    try{state=JSON.parse(await readFile(progressPath,'utf8'));if(state.version!==1||!state.questions||typeof state.questions!=='object')throw new Error('Unsupported progress format.');}
    catch(error){if(error.code!=='ENOENT')throw new Error('Saved study progress could not be read. It was preserved; check the file before restarting.');state={version:1,questions:{},session:null};}
    async function save(){const temp=progressPath+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify(state,null,2)+'\n',{mode:0o600});await rename(temp,progressPath);}
    rl=createInterface({input,output,terminal:!!input.isTTY&&!!output.isTTY});
    const iterator=rl[Symbol.asyncIterator]();
    async function ask(prompt){output.write('\n'+prompt+' > ');const row=await iterator.next();return row.done?null:row.value.trim();}
    function blocks(values){for(const block of values)write(typeof block==='string'?wrap(block,Math.min(100,output.columns||88)):fieldDiagram(block.graph));}
    function banner(name){write('\n'+'═'.repeat(60)+'\n'+name+'\n'+'═'.repeat(60));}
    function stats(){const s=progressSummary(bank,state);write(`Answered ${s.answered}/${bank.questions.length} · Solutions seen ${s.reviewed}/${bank.questions.length} · Review flags ${s.flagged}`);write(`Mock self-score: ${s.mockEarned}/${s.mockPossible} across ${s.mockScored}/${scoredQuestions.length} scored questions${s.mockScored===scoredQuestions.length?' (complete)':' (partial; not a final score)'}.`);}
    async function session(ids,index=0,mode='practice'){
      if(!ids.length){write('No questions match yet. Flag a question with /mark or score a mock question below full credit.');return;}
      for(let i=index;i<ids.length&&i>=0;){
        const q=bank.questions.find(q=>q.id===ids[i]);if(!q){i++;continue;}
        state.session={ids,index:i,mode};await save();
        const entry=state.questions[q.id]??={};
        banner(`Question ${q.id} · ${q.title}${q.points?` · ${q.points} points`:''}  [${i+1}/${ids.length}]`);
        write(q.tags.map(tag=>bank.topics[tag]).join(' · '));blocks(q.blocks);
        if(entry.answer)write('\nYOUR SAVED ANSWER\n'+entry.answer);
        if(entry.revealed)write('\nYou have previously viewed this solution; use /solution to reopen it.');
        write('\nType an answer, or use /hint /solution /score N /mark /next /back /menu /quit');
        let moved=false;
        while(!moved){
          const answer=await ask('Answer or command');
          if(answer===null||answer==='/quit'||answer==='/q')return 'quit';
          if(answer==='/menu')return;
          if(answer==='/hint'){write('\nHINT: '+q.hint);entry.hints=(entry.hints||0)+1;await save();continue;}
          if(answer==='/solution'||answer==='/answer'){write('\nWORKED SOLUTION');blocks(q.solution);entry.revealed=true;await save();write('Compare your setup and reasoning. Use /score N for mock questions, or /mark to revisit.');continue;}
          if(answer==='/next'||answer==='/skip'){i++;moved=true;continue;}
          if(answer==='/back'){if(i>0){i--;moved=true;}else write('This is the first question.');continue;}
          if(answer==='/mark'){entry.needsReview=!entry.needsReview;await save();write(entry.needsReview?'Flagged for review.':'Review flag removed.');continue;}
          if(answer==='/clear'){entry.answer='';await save();write('Your answer for this question is now blank.');continue;}
          if(answer.startsWith('/score')){
            if(!q.points){write('This drill is unscored. Use /mark to revisit it.');continue;}
            const raw=answer.slice(6).trim(),score=Number(raw);
            if(!raw||!Number.isFinite(score)||score<0||score>q.points){write(`Enter /score followed by a number from 0 to ${q.points}.`);continue;}
            entry.score=score;entry.needsReview=score<q.points;await save();write(`Self-score saved: ${score}/${q.points}.`);continue;
          }
          if(answer.startsWith('/')){write('Commands: /hint /solution /score N /mark /clear /next /back /menu /quit');continue;}
          if(answer){entry.answer=[entry.answer,answer].filter(Boolean).join('\n').slice(-16000);entry.updatedAt=new Date().toISOString();await save();write('Answer saved locally. Add another line, or use /solution when ready.');}
        }
      }
      state.session=null;await save();write('\nSet complete.');stats();
    }
    banner(bank.title+' · STUDY TERMINAL');
    write(`${bank.questions.length} questions · ${possible}-point mock exam${drillCount?` · ${drillCount} focused drills`:''}\nInline math: ^ is a power; ∫_a^b means integrate from a to b.\nWork is saved on this computer. Scores are your own assessment.`);
    if(bank.instructions)blocks(bank.instructions);
    await save();
    let quit=false;
    while(!quit){
      write(`\n1 Review topics\n2 Practice by topic\n3 Mock exam (${scoredQuestions.length} questions)\n4 Resume last session\n5 Revisit mistakes / flagged questions\n6 Progress\n7 Formula reference\nq Quit`);
      const command=(await ask('Choose'))?.toLowerCase();
      if(command===undefined||command==='q'||command==='quit')break;
      if(command==='1'||command==='review'){
        bank.review.forEach((r,i)=>write(`${i+1} ${r.title}`));
        const choice=await ask(`Review section (1–${bank.review.length}, all, or menu)`);if(choice===null)break;
        const selections=choice==='all'?bank.review:[bank.review[Number(choice)-1]].filter(Boolean);
        for(const r of selections){banner(r.title);blocks(r.blocks);}
      }else if(command==='2'||command==='practice'){
        const topics=Object.entries(bank.topics);topics.forEach(([id,label],i)=>write(`${i+1} ${label} (${bank.questions.filter(q=>q.tags.includes(id)).length})`));
        write(`all All ${bank.questions.length} questions · Or enter q followed by a question number, e.g. q1`);
        const choice=await ask('Topic');if(choice===null)break;
        let ids;
        if(/^q\d+$/i.test(choice))ids=bank.questions.filter(q=>q.id===Number(choice.slice(1))).map(q=>q.id);
        else if(choice==='all')ids=bank.questions.map(q=>q.id);
        else{const topic=topics[Number(choice)-1]?.[0];ids=bank.questions.filter(q=>q.tags.includes(topic)).map(q=>q.id);}
        if(ids.length)quit=await session(ids)==='quit';else write('No matching topic/question.');
      }else if(command==='3'||command==='mock'){quit=await session(bank.questions.filter(q=>q.points).map(q=>q.id),0,'mock')==='quit';}
      else if(command==='4'||command==='resume'){if(state.session)quit=await session(state.session.ids,state.session.index,state.session.mode)==='quit';else write('There is no unfinished session.');}
      else if(command==='5'||command==='mistakes'){quit=await session(bank.questions.filter(q=>state.questions[q.id]?.needsReview).map(q=>q.id))==='quit';}
      else if(command==='6'||command==='progress')stats();
      else if(command==='7'||command==='formulas'){banner('FORMULA REFERENCE');blocks(bank.formulas);}
      else write('Choose 1–7 or q.');
    }
    write('\nProgress saved. Reopen the same study launcher to resume.');
  }finally{
    rl?.close();
    if(lock){await lock.close();await unlink(lockPath).catch(()=>{});}
  }
}

function wrap(text,width){
  return text.split('\n').map(line=>{
    let result='',current='';
    for(const word of line.split(/\s+/)){if(current&&current.length+word.length+1>width){result+=current+'\n';current=word;}else current+=(current?' ':'')+word;}
    return result+current;
  }).join('\n');
}
