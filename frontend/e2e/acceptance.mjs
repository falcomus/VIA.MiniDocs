import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const frontend = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(frontend, '..');
if (process.platform !== 'win32') throw new Error('Dieser Starter benötigt lokales Windows Docker Desktop.');
const endpoint = spawnSync('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'], { encoding: 'utf8' });
if (endpoint.status !== 0 || !endpoint.stdout.trim().startsWith('npipe:///') ||
    (process.env.DOCKER_HOST && !process.env.DOCKER_HOST.startsWith('npipe:///')))
  throw new Error('Lokale Docker-Desktop-Engine erforderlich; Remote-Docker ist ausgeschlossen.');
const image = 'postgres:18.7@sha256:c699303802144847d238196173655dbbecf7a96aeca1565f2b02eb671a1f0b6b';
const docker = spawnSync('docker', ['image', 'inspect', image], { stdio: 'ignore' });
if (docker.status !== 0) throw new Error('Das gepinnte PostgreSQL-Testimage muss lokal vorhanden sein.');
for (const [command, args, cwd] of [
  [process.execPath, ['node_modules/vite/bin/vite.js', 'build'], frontend],
  ['dotnet', ['build', 'backend/tests/VIA.MiniDocs.Tests', '--no-restore', '--tl:off', '-p:BrowserRegression=true', '-p:BaseOutputPath=bin/browser-regression/'], root],
]) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const work = await mkdtemp(join(tmpdir(), 'minidocs-acceptance-'));
const ready = join(work, 'ready');
const stop = join(work, 'stop');
const password = `Md!${randomBytes(18).toString('hex')}9`;
const env = { ...process.env, MINIDOCS_E2E_FRONTEND: frontend, MINIDOCS_ACCEPTANCE_PASSWORD: password,
  MINIDOCS_ACCEPTANCE_READY: ready, MINIDOCS_ACCEPTANCE_STOP: stop, MINIDOCS_ACCEPTANCE_PARENT: String(process.pid) };
const child = spawn('dotnet', ['test', 'backend/tests/VIA.MiniDocs.Tests', '--no-build', '--no-restore',
  '--tl:off', '-p:BrowserRegression=true', '-p:BaseOutputPath=bin/browser-regression/', '--filter',
  'FullyQualifiedName=VIA.MiniDocs.Tests.SessionHostTests.InteractiveAcceptance', '--logger', 'console;verbosity=normal'],
  { cwd: root, env, stdio: 'inherit' });
let exitCode;
const exited = new Promise((done) => {
  child.once('error', () => { exitCode = 1; done(); });
  child.once('exit', (code) => { exitCode = code ?? 1; done(); });
});
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  await writeFile(stop, 'stop');
}
process.once('SIGINT', () => void shutdown());
try {
  let origin;
  for (let i = 0; i < 180 && exitCode === undefined; i++) {
    try { origin = await readFile(ready, 'utf8'); break; }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await new Promise((done) => setTimeout(done, 1000));
  }
  if (!origin) throw new Error('Acceptance host did not become ready.');
  console.log(`\nURL: ${origin}\nTestkonten: acceptance-a und acceptance-b\nTemporäres Passwort: ${password}`);
  console.log('Lokales Testdouble; Zertifikatswarnung für diese einmalige Loopback-Adresse bestätigen.');
  const input = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('Zum Beenden Enter drücken. Alle Testdaten dieser Sitzung werden verworfen.');
  await Promise.race([new Promise((done) => { input.once('line', done); input.once('close', done); }), exited]);
  input.close();
  await shutdown();
  await exited;
  if (exitCode !== 0) process.exitCode = exitCode;
} catch (error) {
  console.error(error.message);
  await shutdown();
  await exited;
  process.exitCode = 1;
} finally {
  await rm(ready, { force: true });
  await rm(stop, { force: true });
  await rmdir(work);
}
