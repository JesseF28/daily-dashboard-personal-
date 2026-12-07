import { database,json,validOrigin } from '@/lib/data';
import { syncSchema } from '@/lib/validation';
import { SOURCE_DEFINITIONS } from '@/lib/domain.mjs';
import {rebuildStudyPlans} from '@/lib/assistant-data';
export const dynamic='force-dynamic';
// Owner-private service writer. Sites validates its service bearer BEFORE this Worker.
export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Origin denied'},403);
 if(Number(request.headers.get('content-length')||0)>2000000)return json({error:'Payload too large'},413);
 const raw=await request.text();if(raw.length>2000000)return json({error:'Payload too large'},413);
 let value;try{value=JSON.parse(raw);}catch{return json({error:'Invalid JSON'},400);}
 const parsed=syncSchema.safeParse(value);if(!parsed.success)return json({error:'Invalid sync payload',issues:parsed.error.flatten()},400);
 const {runId,sources}=parsed.data;
 const generatedAt=new Date(parsed.data.generatedAt).toISOString();
 if(Date.parse(generatedAt)>Date.now()+300000)return json({error:'Sync timestamp is in the future'},400);
 const db=database();const statements=[];let imported=0;
 for(const source of sources){
  // Browser-managed sessions are independent of the cloud calendar connector.
  // A cloud job without that browser access must not overwrite their health.
  if(['school_email','gradescope','brightspace_grades','kortext','vhl'].includes(source.id)&&parsed.data.transport!=='browser')continue;
  const previous=await db.prepare('SELECT last_attempt FROM sources WHERE id=?').bind(source.id).first<any>();
  if(previous?.last_attempt && previous.last_attempt>=generatedAt)continue;
  const definition=SOURCE_DEFINITIONS.find(s=>s.id===source.id)!;
  const healthy=source.status==='connected';
  if(source.items&&!healthy)return json({error:'Only successful sources may import records.'},400);
  const existing=await db.prepare('SELECT id,fingerprint,status FROM items WHERE source=?').bind(source.id).all<any>();
  const hashes=new Map(existing.results.map(i=>[i.id,i]));
  for(const item of source.items||[]){
   const id=source.id+':'+item.externalId;
   const fingerprint=JSON.stringify(item);
   if(hashes.get(id)?.fingerprint===fingerprint&&hashes.get(id)?.status===item.status)continue;
   statements.push(db.prepare(`INSERT INTO items(id,source,external_id,title,kind,start,end,all_day,course,location,url,detail,status,updated_at,fingerprint)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,kind=excluded.kind,start=excluded.start,end=excluded.end,all_day=excluded.all_day,course=excluded.course,location=excluded.location,url=excluded.url,detail=excluded.detail,status=excluded.status,updated_at=excluded.updated_at,fingerprint=excluded.fingerprint WHERE excluded.updated_at>=items.updated_at`)
    .bind(id,source.id,item.externalId,item.title,item.kind,item.start||null,item.end||null,item.allDay?1:0,item.course||null,item.location||null,item.url||null,item.detail||null,item.status,generatedAt,fingerprint));
   statements.push(db.prepare('INSERT OR IGNORE INTO activity(id,at,source,title,detail) VALUES(?,?,?,?,?)').bind(runId+':'+id,generatedAt,source.id,hashes.has(id)?'Updated '+item.title:'Imported '+item.title,'Automatically synced from '+definition.name));
   imported++;
  }
  // A completed window may remove missing records. Failed or partial reads never do.
  if(healthy&&source.window&&source.items){
   const ids=new Set(source.items.map(i=>source.id+':'+i.externalId));
   const candidates=await db.prepare('SELECT id FROM items WHERE source=? AND start>=? AND start<?').bind(source.id,source.window.start,source.window.end).all<any>();
   for(const i of candidates.results)if(!ids.has(i.id))statements.push(db.prepare("UPDATE items SET status='cancelled',updated_at=? WHERE id=? AND updated_at<=?").bind(generatedAt,i.id,generatedAt));
  }
  statements.push(db.prepare(`INSERT INTO sources(id,name,status,account,detail,last_sync,last_attempt) VALUES(?,?,?,?,?,?,?)
   ON CONFLICT(id) DO UPDATE SET status=excluded.status,account=excluded.account,detail=excluded.detail,last_attempt=excluded.last_attempt,last_sync=COALESCE(excluded.last_sync,sources.last_sync) WHERE excluded.last_attempt>=sources.last_attempt`)
   .bind(source.id,definition.name,source.status,source.account||null,source.detail,healthy?generatedAt:null,generatedAt));
 }
 for(let n=0;n<statements.length;n+=40)await db.batch(statements.slice(n,n+40));
 await db.prepare("UPDATE sync_requests SET status='complete' WHERE at<=?").bind(generatedAt).run();
 let studyPlansUpdated=false;try{await rebuildStudyPlans();studyPlansUpdated=true;}catch{/* Source ingestion remains valid if planning needs a later retry. */}
 return json({ok:true,runId,changed:imported,studyPlansUpdated});
}
