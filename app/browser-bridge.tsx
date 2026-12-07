'use client';
import {useEffect,useRef} from 'react';
export default function BrowserBridge({onUpdate}:{onUpdate:()=>Promise<void>}){
 const update=useRef(onUpdate);update.current=onUpdate;
 useEffect(()=>{
  const registry=(document as any).modelContext;if(typeof registry?.registerTool!=='function')return;
  const lifecycle=new AbortController();
  const register=async()=>{
   await registry.registerTool({name:'read_school_sync_status',description:'Read source freshness and grade import status from Your private Daily Life dashboard.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},async execute(){const r=await fetch('/api/assistant',{cache:'no-store'});if(!r.ok)throw new Error('Could not read the dashboard');const d=await r.json() as any;return {learning:['kortext','vhl'].map(id=>({id,materials:(d.materials||[]).filter((m:any)=>m.id.startsWith('learning:'+id+':')).map((m:any)=>({id:m.id,title:m.title,updatedAt:m.updated_at})),assignments:d.items.filter((i:any)=>i.source===id).map((i:any)=>({id:i.id,status:i.status,start:i.start}))})),sources:d.sources,courses:d.academics?.map((c:any)=>({id:c.id,code:c.code,mode:c.mode,observedAt:c.observedAt,assessments:c.assessments.length})),now:d.now};}},{signal:lifecycle.signal});
   await registry.registerTool({name:'import_signed_in_school_data',description:'Import the user-authorized Brightspace gradebook, Gradescope assignment tables, School Outlook previews, Kortext textbook resources, VHL Spanish assignments, and course study resources read from signed-in school pages into this private dashboard. No authentication bypass, credentials, email sending or grade changes. Only use for Your own school data and requested dashboard synchronization.',inputSchema:{type:'object',properties:{observedAt:{type:'string',format:'date-time'},books:{type:'array',items:{type:'object'}},gradescope:{type:'array',items:{type:'object'}},aiMidterm:{type:'object'},mail:{type:'object'},materials:{type:'array',items:{type:'object'}},learning:{type:'array',items:{type:'object'}}},required:['observedAt','books','gradescope'],additionalProperties:false},async execute(input:unknown){const r=await fetch('/api/browser-sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const result=await r.json() as any;if(!r.ok)throw new Error(result.error||'School import failed');await update.current();return result;}},{signal:lifecycle.signal});
  };register().catch(()=>{/* Browser support is optional; the dashboard remains usable. */});
  return()=>lifecycle.abort();
 },[]);
 return null;
}
