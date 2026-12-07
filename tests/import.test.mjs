import test from 'node:test';
import assert from 'node:assert/strict';
// Integration tests deliberately target only the disposable loopback database.
const endpoint='http://127.0.0.1:5173';
const stamp=n=>new Date(Date.now()-600000+n*1000).toISOString();
const record={externalId:'__local_import_test__',title:'Local import validation',kind:'event',start:'2020-01-01T10:00:00Z',end:'2020-01-01T11:00:00Z'};
async function sync(n,source){const r=await fetch(endpoint+'/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'local-test-'+n,generatedAt:stamp(n),sources:[{id:'imessage',account:'local validation',status:'connected',detail:'Local integration verification only',...source}]})});return {status:r.status,body:await r.json()};}
async function read(){const r=await fetch(endpoint+'/api/state');return r.json();}
test('imports are idempotent; stale data and failures cannot overwrite successful records',async()=>{
 let r=await sync(1,{items:[record]});assert.equal(r.status,200);assert.equal(r.body.changed,1);
 r=await sync(2,{items:[record]});assert.equal(r.body.changed,0);
 r=await sync(3,{items:[{...record,title:'Updated title'}]});assert.equal(r.body.changed,1);
 await sync(0,{items:[record]});
 let state=await read();assert.equal(state.items.filter(i=>i.externalId===record.externalId).length,1);assert.equal(state.items.find(i=>i.externalId===record.externalId).title,'Updated title');
 await sync(4,{status:'error',detail:'Deliberate local read failure'});
 state=await read();assert.equal(state.items.find(i=>i.externalId===record.externalId).title,'Updated title');
 r=await sync(5,{items:[],window:{start:'2020-01-01',end:'2020-01-02',complete:true}});assert.equal(r.status,200);
 state=await read();assert.equal(state.items.some(i=>i.externalId===record.externalId),false);
 await sync(6,{items:[{...record,title:'Updated title'}]});
 state=await read();assert.equal(state.items.find(i=>i.externalId===record.externalId)?.status,'active');
 await sync(7,{items:[],window:{start:'2020-01-01',end:'2020-01-02',complete:true}});
 await sync(8,{status:'limited',account:'iPhone',detail:'Automatic iMessage access has not been established.'});
});
test('cross-origin writes and malformed records are rejected',async()=>{
 const r=await fetch(endpoint+'/api/sync',{method:'POST',headers:{Origin:'https://untrusted.invalid','Content-Type':'application/json'},body:'{}'});assert.equal(r.status,403);
 const invalid=await sync(9,{items:[{...record,url:'javascript:alert(1)'}]});assert.equal(invalid.status,400);
});
