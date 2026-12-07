import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable,Writable} from 'node:stream';
import {mkdtemp,readFile,stat,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runStudy,fieldDiagram,progressSummary} from '../scripts/study-session.mjs';

const bankPath=fileURLToPath(new URL('../study/multivariable-exam-3.json',import.meta.url));
const bank=JSON.parse(await readFile(bankPath,'utf8'));
async function run(commands,progressPath){
  let text='';const output=new Writable({write(chunk,encoding,done){text+=chunk;done();}});
  await runStudy({bankPath,progressPath,input:Readable.from(commands.map(s=>s+'\n')),output});
  return text;
}
test('all verified questions, points, hints and solutions are present',()=>{
  assert.equal(bank.questions.length,21);assert.equal(new Set(bank.questions.map(q=>q.id)).size,21);
  assert.equal(bank.questions.slice(0,8).reduce((sum,q)=>sum+q.points,0),100);
  for(const q of bank.questions){assert.ok(q.hint);assert.ok(q.blocks.length);assert.ok(q.solution.length);assert.ok(q.tags.every(tag=>bank.topics[tag]));}
  assert.ok(bank.questions.find(q=>q.id===7).solution.some(s=>s.includes('152')));
  assert.ok(!JSON.stringify(bank).includes('\\frac'));
  assert.ok(!JSON.stringify(bank).includes('cdot'));
});
test('graph questions have terminal diagrams without needing images',()=>{
  assert.match(fieldDiagram('mock'),/C: x=1/);assert.match(fieldDiagram('mock'),/· = zero/);
  for(const label of ['A','B','C','D'])assert.ok(fieldDiagram('matching').includes('Plot '+label));
});
test('answers remain hidden until requested and survive a restart',async()=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'daily-life-study-'));
  const progressPath=path.join(dir,'progress.json');
  try{
    const first=await run(['3','My justification for question one.','/hint','/quit'],progressPath);
    assert.ok(!first.includes('WORKED SOLUTION'));assert.ok(first.includes('HINT:'));
    let state=JSON.parse(await readFile(progressPath,'utf8'));assert.equal(state.session.index,0);assert.equal(state.session.mode,'mock');
    assert.match(state.questions[1].answer,/My justification/);
    assert.equal(state.questions[1].revealed,undefined);
    await assert.rejects(stat(progressPath+'.lock'),{code:'ENOENT'});
    const second=await run(['4','/solution','/score 99','/score 12','/next','/quit'],progressPath);
    assert.ok(second.includes('YOUR SAVED ANSWER'));assert.ok(second.includes('WORKED SOLUTION'));
    assert.ok(second.includes('number from 0 to 16'));assert.ok(second.includes('12/16'));
    state=JSON.parse(await readFile(progressPath,'utf8'));assert.equal(state.questions[1].score,12);assert.equal(state.questions[1].needsReview,true);assert.equal(state.session.index,1);
    assert.deepEqual(progressSummary(bank,state),{answered:1,reviewed:1,flagged:1,mockScored:1,mockEarned:12,mockPossible:16});
    const third=await run(['5','/menu','6','q'],progressPath);
    assert.ok(third.includes('Question 1'));assert.ok(third.includes('12/16 across 1/8'));
  }finally{await rm(dir,{recursive:true,force:true});}
});
test('drills, reference, and review work with no API or running dashboard',async()=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'daily-life-study-'));
  const progressPath=path.join(dir,'progress.json');
  try{
    const text=await run(['1','2','7','2','q12','/solution','/score 1','/mark','/quit'],progressPath);
    assert.ok(text.includes('A reliable integral setup'));assert.ok(text.includes('FORMULA REFERENCE'));
    assert.ok(text.includes('Question 12'));assert.ok(text.includes('This drill is unscored'));
    const state=JSON.parse(await readFile(progressPath,'utf8'));assert.equal(state.questions[12].needsReview,true);
  }finally{await rm(dir,{recursive:true,force:true});}
});
