import {z} from 'zod';

// Source URLs must come from visible pages. Never persist SSO tickets or signed reader URLs.
function providerUrl(source:string,value:string){
 const u=new URL(value);const root=source==='kortext'?'kortext.com':'vhlcentral.com';
 if(u.protocol!=='https:'||!(u.hostname===root||u.hostname.endsWith('.'+root))||u.username||u.password)throw new Error('Use a verified learning-provider HTTPS link.');
 for(const key of [...u.searchParams.keys()])if(/ticket|token|auth|session|signature|secret|code|hash/i.test(key))u.searchParams.delete(key);
 u.hash='';return u.href;
}
const link=z.string().url().max(3000);
const resource=z.object({id:z.string().min(1).max(300),title:z.string().min(1).max(300),url:link,excerpt:z.string().max(6000)});
const due=z.string().max(40).refine(v=>(/^\d{4}-\d{2}-\d{2}$/.test(v)||/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v))&&Number.isFinite(Date.parse(v)));
export const learningSourceSchema=z.object({
 id:z.enum(['kortext','vhl']),account:z.string().min(1).max(200),status:z.enum(['connected','limited','error']),detail:z.string().min(1).max(1200),
 resources:z.array(resource).max(40).default([]),
 assignments:z.array(z.object({id:z.string().min(1).max(300),title:z.string().min(1).max(300),url:link,due,completed:z.boolean(),detail:z.string().max(1500)})).max(100).default([]),
}).superRefine((s,c)=>{
 if(s.assignments.length&&(s.id!=='vhl'||s.status!=='connected'))c.addIssue({code:'custom',message:'Assignments require a verified VHL course read.'});
 if(s.status==='error'&&(s.resources.length||s.assignments.length))c.addIssue({code:'custom',message:'Failed reads must preserve existing records.'});
 for(const row of [...s.resources,...s.assignments])try{providerUrl(s.id,row.url);}catch{c.addIssue({code:'custom',message:'Invalid learning-provider URL.'});}
});
export function normalizeLearningSources(raw:z.infer<typeof learningSourceSchema>[]){
 const parsed=z.array(learningSourceSchema).max(2).parse(raw);
 if(new Set(parsed.map(s=>s.id)).size!==parsed.length)throw new Error('Read each learning source once per import.');
 const materials=parsed.flatMap(s=>s.resources.map(r=>({id:'learning:'+s.id+':'+r.id,course:s.id==='kortext'?'MATH 2300':'SPAN 2201',title:r.title,url:providerUrl(s.id,r.url),excerpt:r.excerpt})));
 const sources=parsed.map(s=>({id:s.id,status:s.status,account:s.account,detail:s.detail,...(s.id==='vhl'&&s.status==='connected'?{items:s.assignments.map(a=>({externalId:a.id,title:a.title,kind:'assignment' as const,course:'SPAN 2201',start:a.due,end:null,allDay:/^\d{4}-\d{2}-\d{2}$/.test(a.due),url:providerUrl(s.id,a.url),status:a.completed?'submitted' as const:'active' as const,detail:a.detail}))}:{})}));
 return {materials,sources};
}
