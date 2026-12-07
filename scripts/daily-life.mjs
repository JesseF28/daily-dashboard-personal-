#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, readdir, stat, open, unlink } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, parseEnv } from 'node:util';
import { createLocalGateway } from './local-gateway.mjs';
import { backupLocalDatabase, migrateLocalDatabase } from './local-storage.mjs';
import { configureToolEnvironment } from './tool-environment.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
configureToolEnvironment(root);
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  port: { type: 'string', default: '5173' }, 'no-open': { type: 'boolean', default: false },
  rebuild: { type: 'boolean', default: false }, help: { type: 'boolean', short: 'h' },
  'data-dir': { type: 'string', default: '.wrangler/state' },
  set: { type: 'string', default: 'original' },
} });
const command = values.help && positionals[0] !== 'study' ? 'help' : positionals[0] || 'start';
const port = Number(values.port);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose a port between 1024 and 65535.');
const origin = `http://127.0.0.1:${port}`;
const persistence = path.resolve(root, values['data-dir']);
const runtime = path.join(root, '.sites-runtime/standalone');
const lockPath = path.join(runtime, createHash('sha256').update(persistence).digest('hex').slice(0,16)+'.lock');
let engine, server, lock, buildProcess;
let closing = false;

async function environment() {
  const local = {};
  for (const name of ['.env', '.env.local']) {
    try { Object.assign(local, parseEnv(await readFile(path.join(root, name), 'utf8'))); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return { key: process.env.OPENAI_API_KEY || local.OPENAI_API_KEY || '' };
}
async function fingerprint() {
  const hash = createHash('sha256');
  async function walk(relative) {
    const full = path.join(root, relative), info = await stat(full);
    if (info.isDirectory()) for (const name of (await readdir(full)).sort()) await walk(path.join(relative, name));
    else { hash.update(relative); hash.update(await readFile(full)); }
  }
  for (const name of ['app', 'lib', 'worker', 'public', 'scripts/vite', 'vite.config.ts', 'package.json', 'pnpm-lock.yaml', '.openai/hosting.json', '.openai/grade-policies.json', '.openai/sync-config.json']) await walk(name);
  return hash.digest('hex');
}
function build() {
  console.log('Building your local dashboard…');
  return new Promise((resolve, reject) => {
    buildProcess = spawn(process.execPath, ['scripts/run-framework.mjs', 'build'], { cwd: root, stdio: 'inherit', windowsHide: true });
    buildProcess.once('error', reject);
    buildProcess.once('exit', code => { buildProcess = null; code === 0 ? resolve() : reject(new Error('The dashboard build failed. See the error above.')); });
  });
}
async function browser(target = origin) {
  const [exe, args] = process.platform === 'win32'
    ? ['rundll32.exe', ['url.dll,FileProtocolHandler', target]]
    : process.platform === 'darwin' ? ['open', [target]] : ['xdg-open', [target]];
  const child = spawn(exe, args, { detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => console.log(`Open ${target} in your browser.`));
  child.unref();
}
async function stop(code = 0) {
  if (closing) return; closing = true;
  buildProcess?.kill();
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  try { if (engine) await engine.dispose(); }
  finally { if (lock) { await lock.close(); await unlink(lockPath).catch(() => {}); } }
  process.exitCode = code;
}
async function acquireLock() {
  await mkdir(runtime, { recursive: true });
  try { lock = await open(lockPath, 'wx'); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    let previous;
    try { previous = JSON.parse(await readFile(lockPath, 'utf8')); }
    catch { throw new Error(`The launcher lock is unreadable. Check for another Daily Life process before removing ${path.relative(root,lockPath)}.`); }
    if (!Number.isInteger(previous.pid) || previous.pid <= 0) throw new Error('The launcher lock contains an invalid process ID.');
    let alive = true;
    try { process.kill(previous.pid, 0); } catch (e) { if (e.code === 'ESRCH') alive = false; else throw e; }
    if (alive) {
      const error = new Error(`Daily Life is already running (process ${previous.pid}). Open ${previous.origin} or stop that terminal first.`);
      if (/^http:\/\/127\.0\.0\.1:\d+$/.test(previous.origin)) error.appOrigin = previous.origin;
      throw error;
    }
    await unlink(lockPath); lock = await open(lockPath, 'wx');
  }
  await lock.writeFile(JSON.stringify({ pid: process.pid, origin }));
}
async function main() {
  if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('The standalone launcher needs Node.js 24 LTS or newer.');
  if (command === 'study') {
    const {runStudy}=await import('./study-session.mjs');
    const sets={original:['multivariable-exam-3','math2300-exam3'],
      'remix-a':['multivariable-exam-3-remix-a','math2300-exam3-remix-a'],
      'remix-b':['multivariable-exam-3-remix-b','math2300-exam3-remix-b']};
    const selected=sets[values.set];
    if(!selected)throw new Error('Choose --set original, --set remix-a, or --set remix-b.');
    await runStudy({bankPath:path.join(root,`study/${selected[0]}.json`),progressPath:path.join(root,`.sites-runtime/study/${selected[1]}.json`),help:values.help});
    return;
  }
  if (command === 'help') {
    console.log(`Daily Life — your independent local dashboard\n\nnode scripts/daily-life.mjs [start|study|status|agenda|doctor|backup]\n\n  start       Launch the app and open your browser (default)\n  study       Study Exam 3 directly in the terminal\n  status      Check the running app\n  agenda      Print the next 12 imported commitments\n  doctor      Check local prerequisites without revealing keys\n  backup      Back up the local database without changing it\n\nOptions: --port 5173   --no-open   --rebuild\nStop the app with Ctrl+C. No ChatGPT sign-in or Cloudflare account is required.`);
    return;
  }
  if (command === 'doctor') {
    const { key } = await environment();
    const exists = async p => { try { await stat(path.join(root, p)); return true; } catch { return false; } };
    console.log(JSON.stringify({ node: process.version, dependenciesInstalled: await exists('node_modules/wrangler'), built: await exists('dist/server/index.js'), assistantKeyConfigured: !!key, localDatabasePresent: await exists('.wrangler/state/v3/d1'), address: origin, sync: 'Independent provider authorization and sync worker still needed' }, null, 2));
    return;
  }
  if (command === 'status' || command === 'agenda') {
    let response;
    try { response = await fetch(origin + (command === 'status' ? '/__daily_life/health' : '/api/state'), { signal: AbortSignal.timeout(5000) }); }
    catch { throw new Error('Daily Life is not running. Start it with node scripts/daily-life.mjs'); }
    if (!response.ok) throw new Error(`The local app returned HTTP ${response.status}.`);
    const state = await response.json();
    if (command === 'status') console.log(JSON.stringify(state, null, 2));
    else {
      const upcoming = [...state.items, ...(state.studyItems || [])].filter(i => i.start && i.kind !== 'message' && i.status !== 'cancelled' && Date.parse(i.end || i.start) >= Date.now()).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 12);
      console.log('Upcoming commitments · imported local data');
      for (const item of upcoming) console.log(`${item.start}  ${item.title}`);
      if (!upcoming.length) console.log('No upcoming commitments in the local snapshot.');
    }
    return;
  }
  if (command !== 'start' && command !== 'backup') throw new Error('Unknown command. Use --help.');
  try { await acquireLock(); }
  catch (error) {
    if (command === 'start' && error.appOrigin) {
      const response = await fetch(error.appOrigin+'/__daily_life/health', {signal:AbortSignal.timeout(2000)}).catch(()=>null);
      const health = await response?.json().catch(()=>null);
      if (health?.app === 'Daily Life' && health.mode === 'standalone') {
        console.log(`Daily Life is already running at ${error.appOrigin}`);
        if (!values['no-open']) await browser(error.appOrigin);
        return;
      }
    }
    throw error;
  }
  const backup = await backupLocalDatabase(root, persistence);
  if (backup) console.log(`Database backup: ${path.relative(root, backup)}`);
  if (command === 'backup') { if (!backup) console.log('No existing local database to back up.'); return; }
  const hash = await fingerprint();
  let saved = ''; try { saved = await readFile(path.join(runtime, 'build.sha256'), 'utf8'); } catch {}
  let hasBuild = false; try { await stat(path.join(root, 'dist/server/index.js')); hasBuild = true; } catch {}
  if (values.rebuild || saved !== hash || !hasBuild) {
    await build();
    await writeFile(path.join(runtime, 'build.sha256'), hash);
  }
  const { key } = await environment();
  const config = JSON.parse(await readFile(path.join(root, 'dist/server/wrangler.json'), 'utf8'));
  const token = randomUUID();
  // The existing Wrangler dependency supplies its matching local runtime. No
  // remote dispatch, account login, connector preview or Codex process is used.
  const require = createRequire(import.meta.url);
  const wranglerRequire = createRequire(require.resolve('wrangler'));
  const { Miniflare } = await import(pathToFileURL(wranglerRequire.resolve('miniflare')).href);
  const entry = path.join(runtime, `worker-${port}.mjs`);
  await writeFile(entry, `import worker from '../../dist/server/index.js';\nexport default { fetch(request, env, ctx) {\nif (request.headers.get('x-daily-life-local-token') !== env.DAILY_LIFE_LOCAL_TOKEN) return new Response('Local gateway required', {status:403});\nreturn worker.fetch(request,env,ctx);\n} };\n`);
  // Vinext loads route chunks dynamically. Enumerate the built module graph
  // instead of asking Miniflare's static import scanner to infer those paths.
  const modules = [{ type: 'ESModule', path: entry }];
  async function collect(directory) {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, item.name);
      if (item.isDirectory()) await collect(filename);
      else if (/\.m?js$/.test(item.name)) modules.push({ type: 'ESModule', path: filename });
    }
  }
  await collect(path.join(root, 'dist/server'));
  engine = new Miniflare({
    host: '127.0.0.1', port: 0, cf: false, name: config.name,
    modules, modulesRoot: root,
    compatibilityDate: config.compatibility_date, compatibilityFlags: config.compatibility_flags,
    d1Databases: Object.fromEntries(config.d1_databases.map(d => [d.binding, d.database_id])),
    d1Persist: path.join(persistence, 'v3/d1'),
    assets: { directory: path.join(root, 'dist/client'), binding: 'ASSETS', routerConfig: { has_user_worker: true } },
    bindings: { DAILY_LIFE_RUNTIME: 'standalone', DAILY_LIFE_LOCAL_TOKEN: token, ...(key ? { OPENAI_API_KEY: key } : {}) },
  });
  await engine.ready;
  const db = await engine.getD1Database('DB');
  await migrateLocalDatabase(db, root);
  const counts = await db.prepare('SELECT COUNT(*) AS items FROM items').first();
  server = createLocalGateway({ token, port, dispatch: (url, init) => engine.dispatchFetch(url, init),
    health: () => ({ app: 'Daily Life', mode: 'standalone', storageMode: persistence === path.join(root, '.wrangler/state') ? 'personal' : 'alternate', address: origin, startedAt, assistantConfigured: !!key, syncAvailable: false, calendarWritebackAvailable: false }),
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  console.log(`\nDaily Life is running independently.\n\n  ${origin}\n  ${counts.items} saved items · Assistant ${key ? 'configured' : 'needs an API key'}\n  Local database: ${path.relative(root, persistence)}\n\nKeep this terminal open. Press Ctrl+C to stop.\nProvider sync and Google writes need independent account connections; existing ChatGPT jobs do not run here.\n`);
  if (!values['no-open']) await browser();
}
const startedAt = new Date().toISOString();
process.on('SIGINT', () => { console.log('\nStopping Daily Life…'); void stop(); });
process.on('SIGTERM', () => { void stop(); });
try { await main(); if (command !== 'start') await stop(); }
catch (error) { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Choose --port 5174 or stop the other app.` : error.message); await stop(1); }
