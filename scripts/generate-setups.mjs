import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {loadProfile} from '../src/config-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const names=['student','account-exec','designer-plus-student','unsupported-tool'];
const output=path.join(root,'generated');
await mkdir(output,{recursive:true});
const configs=[];
for(const name of names){
  const config=await loadProfile(path.join(root,'fixtures/profiles',name+'.json'));
  configs.push(config);
  await writeFile(path.join(output,name+'.json'),JSON.stringify(config,null,2)+'\n');
  console.log(`${name}: ${config.modules.join(', ')}; ${config.sources.length} selected sources; 0 connected accounts`);
}
const data=JSON.stringify(configs).replaceAll('<','\\u003c');
await writeFile(path.join(output,'demo.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daily Life - fictional setup preview</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;color:#23292d;background:#f6f7f8;margin:0}
main{max-width:1080px;margin:auto;padding:32px}h1{font-size:28px;font-weight:600;margin:24px 0 8px}
h2{font-size:18px;font-weight:600}p{max-width:760px}select{font:inherit;padding:8px;border:1px solid #707b84;border-radius:8px;background:white}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin:24px 0}
article{background:white;border:1px solid #dce1e5;border-radius:12px;padding:20px}article p{color:#52606b;font-size:14px}
li{margin:8px 0}footer{border-top:1px solid #dce1e5;padding-top:16px;color:#52606b}select:focus-visible{outline:3px solid #176554}
</style><main><p>Daily Life / Phase 1 evidence</p><label for="profile">Choose a fictional profile </label><select id="profile"></select>
<h1 id="name"></h1><p id="roles"></p><p>This preview shows a generated starting configuration. No provider is connected and no real events, email, or grades are loaded.</p>
<section class="grid" id="modules" aria-label="Starting modules"></section><h2>Selected sources</h2><ul id="sources"></ul>
<footer>Temporary chat by default · Email stays draft-only · Calendar changes require review · Connector recommendations: future work</footer></main>
<script type="application/json" id="data">${data}</script><script>
const configs=JSON.parse(document.querySelector('#data').textContent),picker=document.querySelector('#profile');
const labels={today:'Today',calendar:'Calendar',learning:'Learning',grades:'Grades',projects:'Projects',followups:'Follow-ups'};
for(const c of configs){const o=document.createElement('option');o.value=c.profile.id;o.textContent=c.profile.displayName+' / '+c.profile.roles.join(' + ');picker.append(o);}
function render(){const c=configs.find(c=>c.profile.id===picker.value);document.querySelector('#name').textContent=c.profile.displayName;document.querySelector('#roles').textContent=c.profile.roles.join(' + ')+' · '+c.profile.timezone;const cards=document.querySelector('#modules');cards.replaceChildren();for(const id of c.modules){const card=document.createElement('article'),h=document.createElement('h2'),p=document.createElement('p');h.textContent=labels[id]||id;p.textContent='No imported records. This module is enabled in the starting configuration.';card.append(h,p);cards.append(card);}const sources=document.querySelector('#sources');sources.replaceChildren();for(const s of c.sources){const li=document.createElement('li');li.textContent=s.label+' — '+s.availability.replaceAll('_',' ')+' — not connected';sources.append(li);}}
picker.addEventListener('change',render);render();
</script></html>`);
console.log('Fictional preview: generated/demo.html');
