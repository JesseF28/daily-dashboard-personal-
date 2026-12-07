import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { allowedRequest, trustedHeaders } from '../scripts/local-gateway.mjs';
import { migrateLocalDatabase } from '../scripts/local-storage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
function request({host='127.0.0.1:5173',remote='127.0.0.1',url='/',...headers}={}) {
  return {headers:{host,...headers},socket:{remoteAddress:remote},url};
}
test('local identity is available only to same-origin loopback traffic', () => {
  assert.equal(allowedRequest(request(),5173),true);
  assert.equal(allowedRequest(request({origin:'http://127.0.0.1:5173'}),5173),true);
  assert.equal(allowedRequest(request({host:'localhost:5173'}),5173),true);
  for (const input of [{host:'evil.example:5173'},{remote:'192.168.1.2'},{origin:'https://evil.example'},{'sec-fetch-site':'cross-site'},{url:'//evil.example/api/state'},{url:'http://evil.example/'}]) {
    assert.equal(allowedRequest(request(input),5173),false,JSON.stringify(input));
  }
});
test('the gateway replaces spoofed identity and forwarding headers', () => {
  const token=randomUUID();
  const headers=trustedHeaders({'oai-authenticated-user-id':'attacker','oai-sites-authorization':'secret','x-daily-life-local-token':'forged','x-forwarded-host':'evil.example',forwarded:'evil','content-type':'application/json'},token);
  assert.equal(headers.get('oai-authenticated-user-id'),'daily-life-local-owner');
  assert.equal(headers.get('oai-sites-authorization'),null);
  assert.equal(headers.get('x-forwarded-host'),null);
  assert.equal(headers.get('forwarded'),null);
  assert.equal(headers.get('x-daily-life-local-token'),token);
  assert.equal(headers.get('content-type'),'application/json');
});

// Adapt SQLite's synchronous statements to the D1 interface to exercise the
// actual migrations without touching the user's database or external accounts.
function d1(sqlite) {
  function prepare(sql,params=[]) {
    return {sql,params,bind(...args){return prepare(sql,args);},async run(){return sqlite.prepare(sql).run(...params);},async first(){return sqlite.prepare(sql).get(...params)||null;}};
  }
  return {prepare,async batch(statements){sqlite.exec('BEGIN');try{for(const s of statements)sqlite.prepare(s.sql).run(...s.params);sqlite.exec('COMMIT');}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
}
test('fresh local storage initializes all features and restarts without losing records',async()=>{
  const sqlite=new DatabaseSync(':memory:');
  try{
    const db=d1(sqlite);await migrateLocalDatabase(db,root);
    sqlite.prepare('INSERT INTO preferences(id,value) VALUES(?,?)').run('quietHours','false');
    await migrateLocalDatabase(db,root);
    assert.equal(sqlite.prepare('SELECT value FROM preferences WHERE id=?').get('quietHours').value,'false');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM _daily_life_migrations').get().n,3);
    for(const name of ['items','course_snapshots','assistant_messages','email_drafts','study_sessions']) assert.ok(sqlite.prepare('SELECT name FROM sqlite_master WHERE name=?').get(name));
  }finally{sqlite.close();}
});
test('adopting the existing local database preserves saved data',async()=>{
  const sqlite=new DatabaseSync(':memory:');
  try{
    sqlite.exec('CREATE TABLE preferences(id TEXT PRIMARY KEY,value TEXT NOT NULL)');
    sqlite.prepare('INSERT INTO preferences VALUES(?,?)').run('gradeScenarios','{"saved":true}');
    await migrateLocalDatabase(d1(sqlite),root);
    assert.equal(sqlite.prepare('SELECT value FROM preferences WHERE id=?').get('gradeScenarios').value,'{"saved":true}');
  }finally{sqlite.close();}
});
