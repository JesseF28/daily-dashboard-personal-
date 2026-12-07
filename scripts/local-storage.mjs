import { readdir, readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

export async function backupLocalDatabase(root, persistence = path.join(root, '.wrangler/state')) {
  const directory = path.join(persistence, 'v3/d1/miniflare-D1DatabaseObject');
  let files;
  try { files = (await readdir(directory)).filter(f => f.endsWith('.sqlite') && !f.startsWith('metadata')); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  if (!files.length) return null;
  const { DatabaseSync, backup } = await import('node:sqlite');
  const target = path.join(root, '.sites-runtime/backups', new Date().toISOString().replace(/[:.]/g, '-'));
  await mkdir(target, { recursive: true });
  for (const file of files) {
    const source = new DatabaseSync(path.join(directory, file), { readOnly: true });
    try { await backup(source, path.join(target, file)); } finally { source.close(); }
  }
  return target;
}

export async function migrateLocalDatabase(db, root) {
  await db.prepare('CREATE TABLE IF NOT EXISTS _daily_life_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)').run();
  const files = (await readdir(path.join(root, 'drizzle'))).filter(f => /^\d+.*\.sql$/.test(f)).sort();
  for (const name of files) {
    const sql = await readFile(path.join(root, 'drizzle', name), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const existing = await db.prepare('SELECT checksum FROM _daily_life_migrations WHERE name=?').bind(name).first();
    if (existing) {
      if (existing.checksum !== checksum) throw new Error(`Migration ${name} changed after it was applied. Restore the original migration.`);
      continue;
    }
    // These three original migrations predate the launcher and already exist in
    // this computer's database. Adopt them without replacing any existing rows.
    const legacy = ['0000_next_butterfly.sql', '0001_crazy_masked_marvel.sql', '0002_simple_doctor_octopus.sql'].includes(name);
    const statements = sql.split(/;\s*(?:--> statement-breakpoint)?/).map(s => s.replace(/--> statement-breakpoint/g, '').trim()).filter(Boolean);
    await db.batch([
      ...statements.map(s => db.prepare(legacy ? s.replace(/CREATE TABLE\s+/i, 'CREATE TABLE IF NOT EXISTS ') : s)),
      db.prepare('INSERT INTO _daily_life_migrations(name,checksum,applied_at) VALUES(?,?,?)').bind(name, checksum, new Date().toISOString()),
    ]);
  }
}
