import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {checkCleanSetup} from '../scripts/check-clean-setup.mjs';

test('new users at the same school are not rejected by the packaging guard',async()=>{
  const policy=JSON.parse(await readFile(new URL('../config/clean-setup-policy.json',import.meta.url),'utf8'));
  const dir=await mkdtemp(path.join(tmpdir(),'daily-life-friend-'));
  try{
    await writeFile(path.join(dir,'profile.json'),JSON.stringify({email:'fictional-friend@vanderbilt.edu'}));
    assert.equal((await checkCleanSetup(dir,policy)).ok,true);
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('public template has no connected calendar, owner accounts, deployment or course policy',async()=>{
  const config=JSON.parse(await readFile(new URL('../.openai/sync-config.json',import.meta.url),'utf8'));
  const hosting=JSON.parse(await readFile(new URL('../.openai/hosting.json',import.meta.url),'utf8'));
  const policies=JSON.parse(await readFile(new URL('../.openai/grade-policies.json',import.meta.url),'utf8'));
  assert.deepEqual(config.sourceAccounts,{});assert.equal(config.managedCalendarId,'');
  assert.equal(config.brightspaceCalendarId,'');assert.equal(hosting.project_id,undefined);
  assert.deepEqual(policies.courses,[]);
});
