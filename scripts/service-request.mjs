import { readFileSync } from 'node:fs';
// Credentials enter only through hidden stdin and never touch source, argv or disk.
if(process.stdin.isTTY)process.stdin.setRawMode(true);
process.stdout.write('Ready for private Site request JSON on stdin (input is hidden).\n');
let raw='';
process.stdin.setEncoding('utf8');
for await(const chunk of process.stdin){raw+=chunk;if(raw.includes('\u0003'))process.exit(130);if(/[\r\n]/.test(raw))break;}
try{
 const job=JSON.parse(raw.trim());raw='';
 if(job.useInitialPayload)job.body=JSON.parse(readFileSync('.sites-runtime/initial-import.json','utf8'));
 if(job.useBrowserPayload)job.body=JSON.parse(readFileSync('.sites-runtime/browser-data.json','utf8'));
 const config=JSON.parse(readFileSync('.openai/hosting.json','utf8'));
 const expected=job.local===true?'http://127.0.0.1:5173':JSON.parse(readFileSync('.openai/sync-config.json','utf8')).origin;
 const url=new URL(job.path||'/api/state',expected);
 if(url.origin!==expected||!['/api/state','/api/sync','/api/sync-guide','/api/browser-sync','/api/action-queue'].includes(url.pathname))throw new Error('Invalid request target.');
 const headers=job.local===true?{}:{'OAI-Sites-Authorization':'Bearer '+job.token};
 if(job.body)headers['Content-Type']='application/json';
 const r=await fetch(url,{method:job.body?'POST':'GET',headers,body:job.body?JSON.stringify(job.body):undefined,redirect:'manual',signal:AbortSignal.timeout(30000)});
 const result=await r.json();
 if(!r.ok)throw new Error('Site request failed with HTTP '+r.status+': '+JSON.stringify(result));
 if(job.inspectAssessments)console.log(JSON.stringify(result.items?.filter(i=>/exam|prueba|quiz/i.test(i.title)).map(i=>({title:i.title,source:i.source,course:i.course,kind:i.kind,start:i.start})).slice(0,50)));
 else if(job.path==='/api/state')console.log(JSON.stringify({status:r.status,itemCount:result.items?.length,courses:result.academics?.map(c=>({code:c.code,mode:c.mode,scored:c.assessments.filter(a=>a.status==='graded').length})),sources:result.sources?.map(s=>({id:s.id,status:s.status,lastSync:s.last_sync})),activityCount:result.activity?.length}));
 else console.log(JSON.stringify({status:r.status,...result}));
 job.token=null;
}catch(e){console.error(e.message);process.exitCode=1;}finally{process.stdin.pause();}
