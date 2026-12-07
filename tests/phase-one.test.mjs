import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {loadProfile,createStartingConfig} from '../src/config-loader.mjs';
import {profileSchema} from '../src/profile-schema.mjs';
import {checkCleanSetup,literalRule} from '../scripts/check-clean-setup.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const names=['student','account-exec','designer-plus-student','unsupported-tool'];
const example=JSON.parse(await readFile(new URL('../fixtures/profiles/student.json',import.meta.url),'utf8'));
const ownerPolicy=JSON.parse(await readFile(new URL('../config/clean-setup-policy.json',import.meta.url),'utf8'));
const planted='FictionalPreviousOwner-42';
const policy={version:1,identifiers:[literalRule('planted-owner',planted)]};
async function temp(fn){const dir=await mkdtemp(path.join(tmpdir(),'daily-life-clean-'));try{await fn(dir);}finally{await rm(dir,{recursive:true,force:true});}}

test('all four profiles validate and produce clean configurations',async()=>{
  for(const name of names){
    const result=await loadProfile(path.join(root,'fixtures/profiles',name+'.json'));
    assert.equal(result.accounts.length,0);assert.equal(result.items.length,0);
    assert.ok(result.sources.every(s=>!s.connected&&s.account===null&&s.lastSync===null));
    assert.deepEqual(result.recommendations,{status:'future_work',items:[]});
    await temp(async dir=>{await writeFile(path.join(dir,'setup.json'),JSON.stringify(result));assert.equal((await checkCleanSetup(dir,ownerPolicy)).ok,true);});
  }
});
test('roles produce different useful starting configurations',()=>{
  const student=createStartingConfig(example);
  const sales=createStartingConfig({...example,roles:['account_exec']});
  const mixed=createStartingConfig({...example,roles:['designer','student']});
  assert.ok(student.modules.includes('learning')&&!student.modules.includes('followups'));
  assert.ok(sales.modules.includes('followups')&&!sales.modules.includes('grades'));
  assert.ok(mixed.modules.includes('projects')&&mixed.modules.includes('learning'));
  assert.equal(new Set(mixed.modules).size,mixed.modules.length);
});
test('unfamiliar roles and unsupported tools are retained honestly',async()=>{
  const result=await loadProfile(path.join(root,'fixtures/profiles/unsupported-tool.json'));
  assert.deepEqual(result.modules,['today','calendar']);
  assert.equal(result.sources[0].availability,'unsupported');assert.equal(result.sources[0].connected,false);
});
test('skipping all connectors works and explicit modules override defaults',()=>{
  const result=createStartingConfig({...example,selectedConnectorIds:[],enabledModules:['today']});
  assert.deepEqual(result.sources,[]);assert.deepEqual(result.modules,['today']);
});
test('invalid settings and identity-bearing extra keys are rejected',()=>{
  for(const change of [{timezone:'Mars/Olympus'},{workingHours:{start:'25:00',end:'26:00'}},
    {workingHours:{start:'18:00',end:'09:00'}},{roles:[]},{selectedConnectorIds:['gmail','gmail']},
    {emailMode:'send_automatically'},{calendarMode:'automatic'},{ownerEmail:'person@example.org'}]){
    assert.equal(profileSchema.safeParse({...example,...change}).success,false,JSON.stringify(change));
  }
});
test('checking the checks: clean passes; a planted leftover fails with a nonzero CLI exit',async()=>temp(async dir=>{
  await mkdir(path.join(dir,'nested'));
  await writeFile(path.join(dir,'nested','setup.json'),JSON.stringify(createStartingConfig(example)));
  const policyFile=path.join(dir,'policy.json');await writeFile(policyFile,JSON.stringify(policy));
  const cli=fileURLToPath(new URL('../scripts/check-clean-setup.mjs',import.meta.url));
  const run=()=>spawnSync(process.execPath,[cli,path.join(dir,'nested'),policyFile],{encoding:'utf8'});
  assert.equal(run().status,0);
  await writeFile(path.join(dir,'nested','leftover.json'),JSON.stringify({oldOwner:planted}));
  const rejected=run();assert.equal(rejected.status,1);
  assert.ok(JSON.parse(rejected.stdout).findings.some(f=>f.rule==='planted-owner'));
  assert.ok(!rejected.stdout.includes(planted),'Raw identifier should not be printed');
}));
test('nested case-insensitive, JSON-escaped and URL-encoded leftovers are detected',async()=>temp(async dir=>{
  const examples=[planted.toUpperCase(),planted.replace('F','\\u0046'),encodeURIComponent(planted).replace('F','%46')];
  for(const value of examples){
    await writeFile(path.join(dir,'setup.json'),' {"owner":"'+value+'"}');
    assert.equal((await checkCleanSetup(dir,policy)).ok,false,value);
  }
}));
test('private feed URLs and credential markers fail even without an owner match',async()=>temp(async dir=>{
  for(const value of ['webcal://calendar.example.org/private','https://calendar.example.org/private.ics?key=fictional','sk-proj-fictional0123456789']){
    await writeFile(path.join(dir,'setup.json'),JSON.stringify({value}));
    assert.equal((await checkCleanSetup(dir,policy)).ok,false);
  }
}));
test('empty directories, missing targets and malformed policies cannot pass',async()=>temp(async dir=>{
  assert.equal((await checkCleanSetup(dir,policy)).ok,false);
  await assert.rejects(checkCleanSetup(path.join(dir,'missing'),policy));
  await assert.rejects(checkCleanSetup(dir,{version:1,identifiers:[]}));
}));
