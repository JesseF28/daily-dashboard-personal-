export const SOURCE_DEFINITIONS = [
 {id:'google',name:'Google Calendar',status:'pending',account:null,detail:'Waiting for the first automatic import.'},
 {id:'outlook',name:'Outlook',status:'pending',account:null,detail:'Waiting for mailbox verification.'},
 {id:'school_email',name:'School email',status:'needs_connection',account:null,detail:'Your School mailbox is not the currently connected Outlook account. One-time account authorization is required.'},
 {id:'brightspace',name:'Brightspace',status:'needs_connection',account:'School',detail:'School calendar feed or institution-approved access is required before automatic assignment sync is possible.'},
 {id:'brightspace_grades',name:'Brightspace grades',status:'pending',account:'School',detail:'Waiting for a published gradebook read from the signed-in school browser.'},
 {id:'gradescope',name:'Gradescope',status:'limited',account:'School',detail:'Direct automatic access is not verified. Grades published into Brightspace can be included once that connection is available.'},
 {id:'kortext',name:'Kortext · Calculus',status:'needs_connection',account:'MATH 2300',detail:'Sign in once to connect your calculus textbook and available chapter resources.'},
 {id:'vhl',name:'VHL Supersite · Spanish',status:'needs_connection',account:'SPAN 2201',detail:'Sign in once to connect Spanish assignments, progress and study resources.'},
 {id:'imessage',name:'iPhone messages',status:'limited',account:'iPhone',detail:'Automatic iMessage access from this Windows setup is not available. Texts are excluded until a supported bridge is verified.'},
 {id:'managed_calendar',name:'Daily Life calendar',status:'needs_connection',account:'Google Calendar',detail:'A dedicated Google calendar is still needed. Existing calendars are displayed without duplicating events.'},
];
export const TZ = 'America/Chicago';
/** @param {Date|string} value */
export function dateKey(value=new Date(), timeZone=TZ) {
 if(typeof value==='string' && /^\d{4}-\d{2}-\d{2}(T00:00:00)?$/.test(value)) return value.slice(0,10);
 return new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
}
export function addDays(day, count) { const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+count);return d.toISOString().slice(0,10); }
export function onDay(item, day) {
 if(!item.start || item.status==='cancelled') return false;
 if(item.allDay) return item.end?item.start.slice(0,10)<=day&&item.end.slice(0,10)>day:item.start.slice(0,10)===day;
 return dateKey(item.start)===day;
}
export function conflicts(items) {
 const events=items.filter(i=>i.start&&i.end&&!i.allDay&&!['message','availability'].includes(i.kind)&&i.status!=='cancelled').sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
 const out=[];
 for(let a=0;a<events.length;a++) for(let b=a+1;b<events.length;b++) {
   if(Date.parse(events[b].start)>=Date.parse(events[a].end)) break;
   out.push({id:[events[a].id,events[b].id].sort().join('|'),a:events[a],b:events[b]});
 }
 return out;
}
export function searchItems(items, query) {
 const q=query.trim().toLowerCase();
 if(!q) return items;
 return items.filter(i=>[i.title,i.course,i.location,i.detail,i.kind].filter(Boolean).join(' ').toLowerCase().includes(q));
}
export function safeUrl(value) { try { const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null; } catch {return null;} }
export function sortItems(items) { return [...items].sort((a,b)=>(a.start||'9999').localeCompare(b.start||'9999')||a.title.localeCompare(b.title)); }
export function dedupeItems(items){
 const groups=new Map();
 for(const item of items){
  const key=[item.title.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim(),item.start,item.end,item.kind].join('|');
  const prior=groups.get(key);
  if(!prior)groups.set(key,{...item,matchingIds:[item.id]});
  else{prior.matchingIds.push(item.id);if(item.source==='brightspace'){const ids=prior.matchingIds;groups.set(key,{...item,matchingIds:ids});}}
 }
 return [...groups.values()];
}
export function possibleDuplicate(a,b){
 if(!a.course||a.course!==b.course||a.kind!=='event'||b.kind!=='event')return false;
 const startDiff=Math.abs(Date.parse(a.start)-Date.parse(b.start));
 const endDiff=Math.abs(Date.parse(a.end)-Date.parse(b.end));
 return startDiff<=120000&&endDiff<=120000;
}
