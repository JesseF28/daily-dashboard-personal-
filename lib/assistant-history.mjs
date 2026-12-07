import {TOPIC_SQL} from './assistant-conversation.mjs';
export const MESSAGE_INSERT_SQL="INSERT OR IGNORE INTO assistant_messages(id,role,body,refs,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM preferences WHERE id=? AND json_extract(value,'$.status')='running')";
export async function deleteConversation(db,scope,topic){
 const statements=scope==='all'?[
  db.prepare('DELETE FROM assistant_messages'),
  db.prepare("DELETE FROM preferences WHERE id LIKE 'assistant-request:%'")
 ]:[
  db.prepare(`DELETE FROM assistant_messages WHERE ${TOPIC_SQL}=?`).bind(topic),
  db.prepare("DELETE FROM preferences WHERE id LIKE 'assistant-request:%' AND json_extract(value,'$.topic')=?").bind(topic)
 ];
 await db.batch(statements);
}
