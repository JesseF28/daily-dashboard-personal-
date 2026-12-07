import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {requestsPractice,scopedPractice,messageTopic,TOPIC_SQL} from '../lib/assistant-conversation.mjs';
import {deleteConversation,MESSAGE_INSERT_SQL} from '../lib/assistant-history.mjs';

test('normal help and explicit refusals never authorize unsolicited practice',()=>{
 for(const text of ['Draft a follow-up email.','Remove all Vines events.','Help me prepare for Spanish.','Explain my calculus grade.','No practice questions, just explain the topic.',"Don't quiz me.",'How many practice questions are available?'])assert.equal(requestsPractice(text),false,text);
 for(const text of ['Quiz me on Spanish.','Give me two practice questions for MATH 2300.','Create a practice quiz about relative pronouns.'])assert.equal(requestsPractice(text),true,text);
});
test('practice output is discarded without permission and stays in the requested subject',()=>{
 const questions=[{course:'MATH 2300',question:'Math'},{course:'SPAN 2201',question:'Spanish'}];
 assert.deepEqual(scopedPractice(questions,'Draft an email',false),[]);
 assert.deepEqual(scopedPractice(questions,'Quiz me on Spanish',true),[questions[1]]);
 assert.deepEqual(scopedPractice(questions,'Give me calculus practice questions',true),[questions[0]]);
});
function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE assistant_messages(id TEXT PRIMARY KEY,role TEXT,body TEXT,refs TEXT,created_at TEXT); CREATE TABLE preferences(id TEXT PRIMARY KEY,value TEXT); CREATE TABLE email_drafts(id TEXT); CREATE TABLE assistant_actions(id TEXT);');
 for(const [id,topic] of [['legacy',null],['general','general'],['spanish','study'],['mail','email']])sql.prepare('INSERT INTO assistant_messages VALUES(?,?,?,?,?)').run(id,'user',id,topic?JSON.stringify({topic}):'[]','2026-11-16');
 for(const topic of ['study','email'])sql.prepare('INSERT INTO preferences VALUES(?,?)').run('assistant-request:'+topic,JSON.stringify({topic,status:'running'}));
 sql.prepare('INSERT INTO preferences VALUES(?,?)').run('assistant-rate:1','20');sql.exec("INSERT INTO email_drafts VALUES('saved-draft'); INSERT INTO assistant_actions VALUES('approved-request')");
 function statement(query,args=[]){return {bind(...values){return statement(query,values);},run(){return sql.prepare(query).run(...args);}};}
 return {sql,db:{prepare:statement,async batch(statements){sql.exec('BEGIN');try{const r=statements.map(s=>s.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}}};
}
test('deleting one topic removes its saved content and invalidates an in-flight reply only there',async()=>{
 const {sql,db}=fixture();await deleteConversation(db,'topic','study');
 assert.deepEqual(sql.prepare('SELECT id FROM assistant_messages ORDER BY id').all().map(r=>r.id),['general','legacy','mail']);
 sql.prepare(MESSAGE_INSERT_SQL).run('late-reply','assistant','Must not return',JSON.stringify({topic:'study'}),'2026-11-16','assistant-request:study');
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM assistant_messages WHERE id='late-reply'").get().n,0);
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM preferences WHERE id='assistant-request:email'").get().n,1);
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM email_drafts').get().n,1);assert.equal(sql.prepare('SELECT COUNT(*) n FROM assistant_actions').get().n,1);sql.close();
});
test('delete all includes legacy history, preserves outputs and cannot reset the usage cap',async()=>{
 const {sql,db}=fixture();await deleteConversation(db,'all','general');
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM assistant_messages').get().n,0);
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM preferences WHERE id LIKE 'assistant-request:%'").get().n,0);
 assert.equal(sql.prepare("SELECT value FROM preferences WHERE id='assistant-rate:1'").get().value,'20');
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM email_drafts').get().n,1);sql.close();
});
test('legacy messages belong to General and topic histories remain distinct',()=>{
 const {sql}=fixture();assert.equal(messageTopic({refs:[]}), 'general');assert.equal(messageTopic({refs:{topic:'email'}}),'email');
 assert.deepEqual(sql.prepare(`SELECT id FROM assistant_messages WHERE ${TOPIC_SQL}=? ORDER BY id`).all('general').map(r=>r.id),['general','legacy']);sql.close();
});
