import {readFile} from 'node:fs/promises';
import {profileSchema} from './profile-schema.mjs';

const modules={student:['today','calendar','learning','grades'],
  account_exec:['today','calendar','followups'],designer:['today','calendar','projects']};
const sourceCatalog={
  'google-calendar':{label:'Google Calendar',availability:'requires_authorization'},
  'outlook-calendar':{label:'Outlook Calendar',availability:'requires_authorization'},
  gmail:{label:'Gmail',availability:'requires_authorization'},
  'outlook-email':{label:'Outlook email',availability:'requires_authorization'},
  brightspace:{label:'Brightspace',availability:'browser_assisted'},
  gradescope:{label:'Gradescope',availability:'browser_assisted'},
  notion:{label:'Notion',availability:'planned'},
};

export function createStartingConfig(input){
  const profile=profileSchema.parse(input);
  const defaults=[...new Set(profile.roles.flatMap(role=>modules[role]||['today','calendar']))];
  return {
    version:1,profile,
    // Explicit module choices win; empty means choose role defaults.
    modules:profile.enabledModules.length?[...profile.enabledModules]:defaults,
    sources:profile.selectedConnectorIds.map(id=>({id,...(sourceCatalog[id]||{label:id,availability:'unsupported'}),
      connected:false,account:null,lastSync:null})),
    accounts:[],items:[],drafts:[],calendarActions:[],
    recommendations:{status:'future_work',items:[]},
  };
}

export async function loadProfile(file){
  return createStartingConfig(JSON.parse(await readFile(file,'utf8')));
}
