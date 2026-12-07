import { z } from 'zod';
const sourceId=z.enum(['google','outlook','school_email','brightspace','brightspace_grades','gradescope','kortext','vhl','imessage','managed_calendar']);
const moment=z.string().max(40).refine(v=>(/^\d{4}-\d{2}-\d{2}$/.test(v)||/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v))&&Number.isFinite(Date.parse(v)));
export const itemSchema=z.object({
 externalId:z.string().min(1).max(1024),title:z.string().min(1).max(300),
 kind:z.enum(['event','deadline','assignment','exam','availability','message','grade','focus']),
 start:moment.nullable().optional(),end:moment.nullable().optional(),allDay:z.boolean().default(false),
 course:z.string().max(120).nullable().optional(),location:z.string().max(400).nullable().optional(),
 url:z.string().url().max(3000).refine(v=>v.startsWith('https://')).nullable().optional(),
 detail:z.string().max(1600).nullable().optional(),status:z.enum(['active','cancelled','submitted']).default('active'),
}).superRefine((i,c)=>{
 if(i.kind!=='message'&&i.kind!=='grade'&&!i.start)c.addIssue({code:'custom',message:'Scheduled items need a start date.'});
 if(i.start&&i.end&&Date.parse(i.end)<=Date.parse(i.start))c.addIssue({code:'custom',message:'End must be after start.'});
 if(i.allDay&&i.start&&!/^\d{4}-\d{2}-\d{2}$/.test(i.start))c.addIssue({code:'custom',message:'All-day dates must use YYYY-MM-DD.'});
});
export const syncSchema=z.object({
 transport:z.enum(['cloud','browser']).default('cloud'),
 runId:z.string().min(1).max(100),generatedAt:z.string().datetime({offset:true}),
 sources:z.array(z.object({id:sourceId,status:z.enum(['connected','needs_connection','limited','error','pending']),
 account:z.string().max(200).nullable().optional(),detail:z.string().max(1200),
 items:z.array(itemSchema).max(600).optional(),
 window:z.object({start:moment,end:moment,complete:z.literal(true)}).optional(),
 })).max(10),
});
