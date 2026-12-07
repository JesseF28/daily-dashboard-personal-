import { database,json,validOrigin } from '@/lib/data';
import { getChatGPTUser } from '@/app/chatgpt-auth';
import { z } from 'zod';
const schema=z.discriminatedUnion('id',[
 z.object({id:z.literal('homeView'),value:z.enum(['today','drafts'])}),
 z.object({id:z.enum(['quietHours','notifications','dismissed','snoozed','theme','calendarView','gradeScenarios']),value:z.unknown()}),
]);
export async function POST(request:Request){
 if(!validOrigin(request)||!await getChatGPTUser())return json({error:'Sign in required'},403);
 let p;try{p=schema.safeParse(await request.json());}catch{return json({error:'Invalid JSON'},400);}
 if(!p.success||JSON.stringify(p.data.value).length>20000)return json({error:'Invalid preference'},400);
 await database().prepare('INSERT INTO preferences(id,value) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value').bind(p.data.id,JSON.stringify(p.data.value)).run();
 return json({ok:true});
}
