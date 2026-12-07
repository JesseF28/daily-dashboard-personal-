import { readFileSync } from 'node:fs';
const payload=JSON.parse(readFileSync('.sites-runtime/initial-import.json','utf8'));
const r=await fetch('http://127.0.0.1:5173/api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
console.log(JSON.stringify({status:r.status,result:await r.json()}));
if(!r.ok)process.exitCode=1;
