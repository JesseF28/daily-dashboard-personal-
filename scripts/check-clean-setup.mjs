import {readFile,readdir,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';

export const normalize=value=>value.normalize('NFKC').toLowerCase();
export const fingerprint=value=>createHash('sha256').update(normalize(value)).digest('hex');
export function literalRule(id,value){return {id,length:normalize(value).length,sha256:fingerprint(value)};}

function representations(text){
  const result=new Set([normalize(text)]);
  try{const parsed=JSON.parse(text);result.add(normalize(JSON.stringify(parsed)));}catch{}
  for(const value of [...result]){try{result.add(normalize(decodeURIComponent(value)));}catch{}}
  return result;
}

export async function checkCleanSetup(directory,policy){
  if(policy?.version!==1||!Array.isArray(policy.identifiers)||!policy.identifiers.length)throw new Error('A nonempty version-1 identifier policy is required');
  for(const rule of policy.identifiers)if(!/^[a-f0-9]{64}$/.test(rule.sha256)||!Number.isInteger(rule.length)||rule.length<3||!rule.id)throw new Error('Malformed identifier rule');
  const root=path.resolve(directory),findings=[];let files=0;
  const groups=new Map();
  for(const rule of policy.identifiers){if(!groups.has(rule.length))groups.set(rule.length,new Map());groups.get(rule.length).set(rule.sha256,rule.id);}
  const scan=(text,file)=>{
    const hits=new Set();
    for(const value of representations(text)){
      for(const [length,rules] of groups)for(let i=0;i<=value.length-length;i++){
        const id=rules.get(fingerprint(value.slice(i,i+length)));if(id)hits.add(id);
      }
      if(/webcal:\/\/|https?:\/\/[^\s"<>]*(?:\.ics(?:[?\s"<]|$)|\/calendar\/ical\/|d2l\/le\/calendar\/[^\s"<>]*feed)/i.test(value))hits.add('private-calendar-feed');
      if(/-----begin (?:rsa |ec |openssh )?private key-----|\bsk-proj-[a-z0-9_-]{12,}/i.test(value))hits.add('credential-material');
    }
    for(const rule of hits)findings.push({file,rule});
  };
  async function walk(full){
    const info=await lstat(full),relative=path.relative(root,full)||'.';
    scan(relative,relative);
    if(info.isSymbolicLink()){findings.push({file:relative,rule:'unscanned-symlink'});return;}
    if(info.isDirectory()){for(const name of (await readdir(full)).sort())await walk(path.join(full,name));return;}
    if(!info.isFile()){findings.push({file:relative,rule:'unsupported-file-type'});return;}
    if(info.size>2*1024*1024){findings.push({file:relative,rule:'unscanned-large-file'});return;}
    files++;scan(await readFile(full,'utf8'),relative);
  }
  const rootInfo=await lstat(root);if(!rootInfo.isDirectory()||rootInfo.isSymbolicLink())throw new Error('Setup target must be a real directory');
  await walk(root);
  if(!files)findings.push({file:'.',rule:'empty-setup'});
  return {ok:findings.length===0,files,findings};
}

async function main(){
  const target=process.argv[2];if(!target)throw new Error('Usage: node scripts/check-clean-setup.mjs <fresh-setup-directory> [policy.json]');
  const policyFile=process.argv[3]||fileURLToPath(new URL('../config/clean-setup-policy.json',import.meta.url));
  const result=await checkCleanSetup(target,JSON.parse(await readFile(policyFile,'utf8')));
  console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  main().catch(()=>{console.error('Clean setup check could not complete. Check the target and policy files.');process.exitCode=2;});
}
