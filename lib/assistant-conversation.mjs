export const CHAT_TOPICS=[
 {id:'general',label:'General',hint:'Your day and priorities',starters:['What should I focus on today?','Summarize my upcoming deadlines.']},
 {id:'calendar',label:'Calendar',hint:'Scheduling and calendar requests',starters:['Help me change a calendar event.','Find free time this week.']},
 {id:'email',label:'Email',hint:'Messages and drafts',starters:['Help me draft a follow-up email.','Which imported messages need attention?']},
 {id:'study',label:'Studying',hint:'Course explanations and preparation',starters:['Help me prepare for my next test.','Explain a topic from my Spanish course.']},
 {id:'grades',label:'Grades',hint:'Scores and grade scenarios',starters:['Explain where I stand in my classes.','What do I need on my calculus final?']},
];
export const messageTopic=m=>CHAT_TOPICS.some(t=>t.id===m?.refs?.topic)?m.refs.topic:'general';
export function inferChatTopic(text){
 if(/draft|email|e-mail|follow.up|mailbox/i.test(text))return 'email';
 if(/grade|score|standing/i.test(text))return 'grades';
 if(/calendar|schedule|move.*event|remove.*event/i.test(text))return 'calendar';
 if(/study|studying|prepare|practice|quiz|explain.*(?:math|spanish|calculus)/i.test(text))return 'study';
 return 'general';
}
export function requestsPractice(text){
 if(/\b(?:no|not|without|don['’]?t|do not|stop|avoid)\b[^.!?\n]{0,70}\b(?:practice|quiz|questions?|flashcards?)\b/i.test(text))return false;
 return /\b(?:quiz|test) me\b|\b(?:create|generate|make|give|write|show|build|ask)\b[^.!?\n]{0,70}\b(?:practice (?:questions?|problems?|quiz)|flashcards?|a quiz|a practice test)\b|^\s*practice (?:questions?|problems?|quiz)\b/i.test(text);
}
export function scopedPractice(practice,message,allowed){
 if(!allowed)return [];
 const wanted=[];
 if(/\b(?:span(?:ish)?|span\s*2201|vhl|supersite|español|espanol)\b/i.test(message))wanted.push('SPAN2201');
 if(/\b(?:calculus|multivariable|kortext|math\s*2300)\b/i.test(message))wanted.push('MATH2300');
 for(const match of message.matchAll(/\b([a-z]{2,5})\s*(\d{4})\b/gi))wanted.push((match[1]+match[2]).toUpperCase());
 return practice.filter(p=>!wanted.length||wanted.includes(String(p.course).replace(/\s/g,'').toUpperCase())).slice(0,5);
}
export const TOPIC_SQL="COALESCE(json_extract(refs,'$.topic'),'general')";
