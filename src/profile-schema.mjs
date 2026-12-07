import {z} from 'zod';

const strings=z.array(z.string().trim().min(1).max(100)).max(30)
  .refine(a=>new Set(a).size===a.length,'Values must be unique');
const time=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/,'Use HH:MM');
export const profileSchema=z.object({
  version:z.literal(1),
  id:z.string().regex(/^[a-z0-9-]+$/).max(80),
  displayName:z.string().trim().min(1).max(100),
  roles:strings.refine(a=>a.length>0,'At least one role is required'),
  goals:strings,
  selectedConnectorIds:strings,
  enabledModules:z.array(z.enum(['today','calendar','followups','projects','learning','grades'])).max(6)
    .refine(a=>new Set(a).size===a.length,'Modules must be unique'),
  timezone:z.string().refine(value=>{try{new Intl.DateTimeFormat('en',{timeZone:value});return true;}catch{return false;}},'Use a valid IANA time zone'),
  workingHours:z.object({start:time,end:time}).strict()
    .refine(h=>h.start<h.end,'End must be after start; overnight windows are not supported yet'),
  chatHistoryDefault:z.enum(['temporary','saved']),
  emailMode:z.literal('draft_only'),
  calendarMode:z.enum(['read_only','approval_required']),
}).strict();
