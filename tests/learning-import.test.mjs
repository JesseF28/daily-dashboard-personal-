import test from 'node:test';
import assert from 'node:assert/strict';
import {learningSourceSchema,normalizeLearningSources} from '../lib/learning-import.ts';

const source={id:'vhl',account:'Test student',status:'connected',detail:'Verified course read',resources:[],assignments:[{id:'activity-1',title:'Grammar practice',url:'https://m3a.vhlcentral.com/sections/1/activities/2',due:'2026-12-07',completed:false,detail:'No exact cutoff time published.'}]};
test('date-only VHL due dates stay all-day and completed activities retain stable identities',()=>{
 const first=normalizeLearningSources([source]);const after=normalizeLearningSources([{...source,assignments:[{...source.assignments[0],completed:true}]}]);
 assert.equal(first.sources[0].items[0].allDay,true);assert.equal(first.sources[0].items[0].start,'2026-12-07');assert.equal(after.sources[0].items[0].externalId,first.sources[0].items[0].externalId);assert.equal(after.sources[0].items[0].status,'submitted');assert.ok(!('score' in after.sources[0].items[0]));
});
test('learning URLs reject lookalike domains and strip session credentials while keeping chapter links',()=>{
 const resource={id:'home',title:'Book',url:'https://read.na1.kortext.com/reader/epub/123?ticket=private&hash=private&chapter=15',excerpt:'Book metadata only.'};
 const raw={id:'kortext',account:'Test student',status:'limited',detail:'Reader unavailable',resources:[resource]};
 assert.equal(normalizeLearningSources([raw]).materials[0].url,'https://read.na1.kortext.com/reader/epub/123?chapter=15');
 assert.equal(learningSourceSchema.safeParse({...raw,resources:[{...resource,url:'https://kortext.com.attacker.invalid/'}]}).success,false);
});
test('failed or limited VHL reads cannot overwrite assignments and timed deadlines require an offset',()=>{
 assert.equal(learningSourceSchema.safeParse({...source,status:'limited'}).success,false);
 assert.equal(learningSourceSchema.safeParse({...source,status:'error'}).success,false);
 assert.equal(learningSourceSchema.safeParse({...source,assignments:[{...source.assignments[0],due:'2026-12-07T23:59:00'}]}).success,false);
 assert.equal(normalizeLearningSources([{...source,assignments:[{...source.assignments[0],due:'2026-12-07T23:59:00-06:00'}]}]).sources[0].items[0].allDay,false);
});
