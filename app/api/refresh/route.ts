import { database,json,validOrigin } from '@/lib/data';
import { getChatGPTUser } from '@/app/chatgpt-auth';
import { isStandalone } from '@/lib/runtime';
export async function POST(request:Request){
 if(!validOrigin(request)||!await getChatGPTUser())return json({error:'Sign in required'},403);
 if(isStandalone())return json({error:'This local app has no independent account sync worker yet. Refresh view reloads saved data; ChatGPT background jobs do not update this database.'},409);
 const pending=await database().prepare("SELECT id FROM sync_requests WHERE status='pending' LIMIT 1").first();
 if(!pending)await database().prepare('INSERT INTO sync_requests(id,at,status) VALUES(?,?,?)').bind(crypto.randomUUID(),new Date().toISOString(),'pending').run();
 return json({ok:true,message:'Refresh requested. The background sync will pick it up on its next run.'});
}
