import fs from 'node:fs';import path from 'node:path';
// Never print secret values. This check fails if a local key was embedded in a build.
const env=fs.existsSync('.env.local')?fs.readFileSync('.env.local','utf8'):'';
const key=env.match(/^OPENAI_API_KEY=(.+)$/m)?.[1]?.trim().replace(/^['"]|['"]$/g,'');
let count=0;const found=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile()){count++;if(key&&fs.readFileSync(p).includes(Buffer.from(key)))found.push(p);}}}
walk('dist');if(found.length){console.error('Secret detected in build output. Publication is blocked.');process.exit(1);}console.log(JSON.stringify({checkedFiles:count,secretEmbedded:false}));
