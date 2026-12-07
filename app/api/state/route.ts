import { json,readState } from '@/lib/data';
export const dynamic='force-dynamic';
// Shared personal dataset protected by the owner-private Sites dispatch gate.
// Service readers use dispatch-validated OAI-Sites-Authorization. Never publish this Site publicly.
export async function GET(){try{return json(await readState());}catch{return json({error:'The dashboard database is temporarily unavailable. Your source accounts have not been changed.'},503);}}
