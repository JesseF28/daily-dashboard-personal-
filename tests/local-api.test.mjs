import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Opt in with a launcher on an alternate, disposable data directory. Never run
// these mutations against the personal dashboard or a hosted application.
const target=process.env.DAILY_LIFE_TEST_ORIGIN;
test('standalone routes work without ChatGPT and preserve review boundaries',{skip:!target},async t=>{
  const url=new URL(target);
  assert.equal(url.protocol,'http:');assert.equal(url.hostname,'127.0.0.1');
  const health=await (await fetch(url.origin+'/__daily_life/health')).json();
  assert.equal(health.mode,'standalone');assert.equal(health.storageMode,'alternate','Use an isolated --data-dir');
  async function post(path,body,headers={}){
    const response=await fetch(url.origin+path,{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
    return {status:response.status,data:await response.json()};
  }
  await t.test('the dashboard and assistant load without cookies or sign-in redirects',async()=>{
    const page=await fetch(url.origin+'/',{redirect:'manual'});assert.equal(page.status,200);assert.equal(page.headers.get('location'),null);
    const state=await (await fetch(url.origin+'/api/assistant')).json();assert.equal(state.runtime.mode,'standalone');assert.ok(Array.isArray(state.drafts));
  });
  await t.test('cross-origin writes are blocked at the local gateway',async()=>{
    for(const path of ['/api/preferences','/api/sync','/api/assistant']){
      const r=await fetch(url.origin+path,{method:'POST',headers:{Origin:'https://untrusted.invalid','Content-Type':'application/json'},body:'{}'});assert.equal(r.status,403);
    }
  });
  await t.test('preferences persist through the ordinary app API',async()=>{
    assert.equal((await post('/api/preferences',{id:'quietHours',value:false})).status,200);
    assert.equal((await post('/api/preferences',{id:'homeView',value:'drafts'})).status,200);
    assert.equal((await post('/api/preferences',{id:'homeView',value:'unavailable'})).status,400);
    const state=await (await fetch(url.origin+'/api/state')).json();
    assert.equal(state.preferences.quietHours,false);
    assert.equal(state.preferences.homeView,'drafts');
  });
  await t.test('draft creation stays editable and exposes no send operation',async()=>{
    const id=randomUUID();const proposal={kind:'draft_email',title:'Standalone test draft',itemId:null,start:null,end:null,recipient:null,subject:'Local verification',body:'A draft in an isolated database.',course:null,notes:'Local runtime test'};
    assert.equal((await post('/api/assistant',{op:'propose',requestId:id,proposal})).status,200);
    assert.equal((await post('/api/assistant',{op:'draft_update',id,recipient:'',subject:'Saved local draft',body:'Still unsent.'})).status,200);
    const state=await (await fetch(url.origin+'/api/assistant')).json();assert.equal(state.drafts.find(d=>d.id===id).subject,'Saved local draft');
    assert.equal((await post('/api/assistant',{op:'send_email',recipient:'example@example.com',body:'Do not send'})).status,400);
  });
  await t.test('Google proposals cannot be queued without an independent connection',async()=>{
    const id=randomUUID(),start=new Date(Date.now()+10*86400000).toISOString(),end=new Date(Date.parse(start)+3600000).toISOString();
    const proposal={kind:'calendar_create',title:'Isolated calendar proposal',itemId:null,start,end,recipient:null,subject:null,body:null,course:null,notes:'Never sent to Google'};
    assert.equal((await post('/api/assistant',{op:'propose',requestId:id,proposal})).status,200);
    assert.equal((await post('/api/assistant',{op:'approve',id})).status,409);
    const state=await (await fetch(url.origin+'/api/assistant')).json();assert.equal(state.actions.find(a=>a.id===id).status,'proposed');
    assert.equal((await post('/api/refresh',{})).status,409);
  });
});
