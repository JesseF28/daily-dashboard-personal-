import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable,Writable} from 'node:stream';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runStudy,fieldDiagram} from '../scripts/study-session.mjs';

const bankPaths=['a','b'].map(letter=>fileURLToPath(new URL(`../study/multivariable-exam-3-remix-${letter}.json`,import.meta.url)));
async function run(bankPath,commands,progressPath){
  let text='';
  const output=new Writable({write(chunk,encoding,done){text+=chunk;done();}});
  await runStudy({bankPath,progressPath,input:Readable.from(commands.map(s=>s+'\n')),output});
  return text;
}

test('both complete exams preserve original point distributions and hide answers',async()=>{
  const expected=[[16,6,15,15,10,16,12,10],[16,9,8,10,12,18,15,12]];
  for(let i=0;i<bankPaths.length;i++){
    const bank=JSON.parse(await readFile(bankPaths[i],'utf8'));
    assert.deepEqual(bank.questions.map(q=>q.points),expected[i]);
    assert.equal(new Set(bank.questions.map(q=>q.id)).size,8);
    for(const q of bank.questions){
      assert.ok(q.hint&&q.solution.length&&q.source);
      assert.ok(q.tags.every(tag=>bank.topics[tag]));
      assert.ok(!q.blocks.some(b=>typeof b==='string'&&b.startsWith('Self-score:')));
      for(const block of q.blocks)if(typeof block!=='string')assert.match(fieldDiagram(block.graph),/Exact component pairs/);
    }
  }
});

test('each remix resumes its own answer with dynamic counts and opt-in solutions',async()=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'daily-life-remixes-'));
  try{
    const progressA=path.join(dir,'a.json'),progressB=path.join(dir,'b.json');
    const a=await run(bankPaths[0],['3','My A explanation','/quit'],progressA);
    assert.match(a,/8 questions · 100-point mock exam/);
    assert.ok(!a.includes('WORKED SOLUTION'));
    assert.ok(!a.includes('21 questions'));
    const b=await run(bankPaths[1],['3','My B explanation','/hint','/quit'],progressB);
    assert.ok(!b.includes('My A explanation'));
    assert.match(b,/HINT:/);
    const resumed=await run(bankPaths[0],['4','/solution','/score 12','/menu','6','q'],progressA);
    assert.match(resumed,/YOUR SAVED ANSWER\nMy A explanation/);
    assert.match(resumed,/WORKED SOLUTION/);
    assert.match(resumed,/Answered 1\/8/);
    assert.match(resumed,/12\/16 across 1\/8/);
    const savedB=JSON.parse(await readFile(progressB,'utf8'));
    assert.equal(savedB.questions[1].answer,'My B explanation');
    assert.equal(savedB.questions[1].revealed,undefined);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('every exam question is navigable, including exact-component field diagrams',async()=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'daily-life-remixes-flow-'));
  try{
    for(let i=0;i<bankPaths.length;i++){
      const text=await run(bankPaths[i],['3',...Array(8).fill('/next'),'q'],path.join(dir,`${i}.json`));
      for(let n=1;n<=8;n++)assert.ok(text.includes(`Question ${n} ·`));
      assert.match(text,/Set complete/);
      assert.match(text,/Exact component pairs/);
      assert.ok(!text.includes('WORKED SOLUTION'));
      assert.doesNotMatch(text,/^undefined$|undefined ·|· undefined/m);
    }
  }finally{await rm(dir,{recursive:true,force:true});}
});
