import { json } from '@/lib/data';
import config from '../../../.openai/sync-config.json';
export const dynamic='force-dynamic';
export async function GET(){return json(config);}
