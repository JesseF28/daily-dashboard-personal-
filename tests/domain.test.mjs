import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey,addDays,onDay,conflicts,safeUrl,searchItems,dedupeItems,possibleDuplicate } from '../lib/domain.mjs';
import { itemSchema,syncSchema } from '../lib/validation.ts';
test('Central time and daylight saving preserve the correct day',()=>{
 assert.equal(dateKey('2026-11-16T02:30:00Z'),'2026-11-15');
 assert.equal(dateKey('2026-07-16T04:30:00Z'),'2026-07-15');
 assert.equal(addDays('2026-12-31',1),'2027-01-01');
});
test('all-day end is exclusive, even across timezone boundaries',()=>{
 const i={start:'2026-11-16',end:'2026-11-19',allDay:true};
 assert.equal(onDay(i,'2026-11-18'),true);
 assert.equal(onDay(i,'2026-11-19'),false);
 assert.equal(dateKey('2026-11-16'),'2026-11-16');
 assert.equal(onDay({start:'2026-11-16',allDay:true},'2026-11-17'),false);
});
test('overlaps handle nested events; touching boundaries and cancelled items are excluded',()=>{
 const a={id:'a',start:'2026-11-16T10:00:00-06:00',end:'2026-11-16T12:00:00-06:00'},b={id:'b',start:'2026-11-16T11:00:00-06:00',end:'2026-11-16T11:30:00-06:00'},c={id:'c',start:'2026-11-16T12:00:00-06:00',end:'2026-11-16T13:00:00-06:00'};
 assert.equal(conflicts([a,b,c]).length,1);
 assert.equal(conflicts([a,{...b,status:'cancelled'}]).length,0);
});
test('provider links reject executable schemes and search includes course names',()=>{
 assert.equal(safeUrl('javascript:alert(1)'),null);
 assert.equal(searchItems([{title:'Exam',course:'SPAN 2201'}],'span').length,1);
});
test('identical source entries collapse visually; likely duplicate class blocks are distinguished',()=>{
 const a={id:'a',title:'Economic stats',course:'ECON 1500',kind:'event',start:'2026-11-16T10:00:00Z',end:'2026-11-16T11:00:00Z'};
 assert.equal(dedupeItems([a,{...a,id:'b'}]).length,1);
 assert.equal(dedupeItems([a,{...a,id:'b'}])[0].matchingIds.length,2);
 assert.equal(possibleDuplicate(a,{...a,id:'c',title:'ECON lecture'}),true);
 assert.equal(possibleDuplicate(a,{...a,course:'SPAN 2201'}),false);
});
test('import validation rejects unscheduled assignments, naive times and negative duration',()=>{
 const base={externalId:'a',title:'Assignment',kind:'assignment'};
 assert.equal(itemSchema.safeParse(base).success,false);
 assert.equal(itemSchema.safeParse({...base,start:'2026-11-16T17:00:00'}).success,false);
 assert.equal(itemSchema.safeParse({...base,start:'2026-11-16T17:00:00Z',end:'2026-11-16T16:00:00Z'}).success,false);
 assert.equal(itemSchema.safeParse({...base,start:'2026-11-16',allDay:true}).success,true);
 assert.equal(syncSchema.safeParse({runId:'test',generatedAt:'2026-11-16T17:00:00Z',sources:[{id:'invented',status:'connected',detail:''}]}).success,false);
});
