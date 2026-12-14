const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, writeFile, readFile, stat, chmod, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { createServer } = require('node:http');
const { once } = require('node:events');

async function project(t, example = 'GEMINI_API_KEY=\n') {
  const directory = await mkdtemp(join(tmpdir(), 'updown-setup-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(join(directory, '.env.example'), example);
  return { directory, root: pathToFileURL(directory + '/') };
}

test('first setup creates a private environment file, and repeated setup preserves local credentials', async t => {
  const { prepareEnvironment } = await import('../scripts/setup.mjs');
  const { directory, root } = await project(t);
  const file = join(directory, '.env.local');
  assert.equal(await prepareEnvironment(root), 'created');
  assert.equal(await readFile(file, 'utf8'), 'GEMINI_API_KEY=\n');
  if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o777, 0o600);
  const personal = 'GEMINI_API_KEY=local-test-secret\nMOMO_MEGA_PORT=/dev/cu.usbserial-personal\n';
  await writeFile(file, personal);
  if (process.platform !== 'win32') await chmod(file, 0o400);
  assert.equal(await prepareEnvironment(root), 'preserved');
  assert.equal(await readFile(file, 'utf8'), personal);
});

test('concurrent setup never overwrites an environment file', async t => {
  const { prepareEnvironment } = await import('../scripts/setup.mjs');
  const { directory, root } = await project(t, 'MOMO_DEMO_PORT=5198\n');
  const result = await Promise.all([prepareEnvironment(root), prepareEnvironment(root)]);
  assert.deepEqual(result.sort(), ['created', 'preserved']);
  assert.equal(await readFile(join(directory, '.env.local'), 'utf8'), 'MOMO_DEMO_PORT=5198\n');
});

async function diagnostic(t, { ports = [], env = {}, failure } = {}) {
  const { runDoctor } = await import('../scripts/doctor.mjs');
  const { selectMegaPort } = await import('../server/mega-serial.mjs');
  const { root } = await project(t);
  const output = [];
  const calls = { connected: 0, closed: 0 };
  const hardware = async () => [{ SerialPort: { async list() { return ports; } } }, {
    selectMegaPort,
    createMegaSerial() {
      return {
        async connect({ onLine }) { calls.connected++; if (failure) throw new Error(failure); onLine('LOTS,1,0,0,0'); },
        async close() { calls.closed++; },
      };
    },
  }];
  return { calls, output, run: options => runDoctor({ root, env, hardware, log: line => output.push(line), ...options }) };
}

test('default diagnostics identify the board without opening it or displaying credentials', async t => {
  const f = await diagnostic(t, { ports: [{ path: '/dev/tty.usbserial-team', vendorId: '1a86', productId: '7523' }], env: { GEMINI_API_KEY: 'never-print-this-test-key' } });
  assert.equal(await f.run(), 0);
  assert.deepEqual(f.calls, { connected: 0, closed: 0 });
  assert.ok(f.output.join('\n').includes('/dev/cu.usbserial-team'));
  assert.ok(!f.output.join('\n').includes('never-print-this-test-key'));
});

test('boardless simulation passes diagnostics, while an explicit board check fails with useful help', async t => {
  const f = await diagnostic(t);
  assert.equal(await f.run(), 0);
  assert.equal(await f.run({ checkBoard: true }), 1);
  assert.deepEqual(f.calls, { connected: 0, closed: 0 });
  assert.match(f.output.join('\n'), /MOMO_MEGA_PORT/);
});

test('the requested board diagnostic confirms readiness and releases the port', async t => {
  const f = await diagnostic(t, { ports: [{ path: '/dev/tty.usbserial-team' }] });
  assert.equal(await f.run({ checkBoard: true }), 0);
  assert.deepEqual(f.calls, { connected: 1, closed: 1 });
  assert.match(f.output.join('\n'), /LOTS,1,0,0,0/);
});

test('failed board diagnostics release the port and explain how to retry', async t => {
  const f = await diagnostic(t, { ports: [{ path: '/dev/tty.usbserial-team' }], failure: 'USB port is locked' });
  assert.equal(await f.run({ checkBoard: true }), 1);
  assert.deepEqual(f.calls, { connected: 1, closed: 1 });
  assert.match(f.output.join('\n'), /다른 앱의 USB 연결/);
});

test('missing dependencies and invalid demo ports fail before opening hardware', async t => {
  const f = await diagnostic(t);
  assert.equal(await f.run({ hardware: async () => { throw new Error('missing'); } }), 1);
  assert.match(f.output.join('\n'), /npm ci/);
  assert.equal(await f.run({ env: { MOMO_DEMO_PORT: 'not-a-port' } }), 1);
  assert.deepEqual(f.calls, { connected: 0, closed: 0 });
});

test('local configuration loads without replacing an explicit terminal override', async t => {
  const { directory } = await project(t);
  const file = join(directory, '.env.local');
  await writeFile(file, 'MOMO_DEMO_PORT=5188\n');
  const module = pathToFileURL(join(__dirname, '../server/environment.mjs')).href;
  const source = `import { loadDemoEnv, demoPort } from ${JSON.stringify(module)}; loadDemoEnv(${JSON.stringify(file)}); console.log(demoPort());`;
  const result = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', source], { env: { ...process.env, MOMO_DEMO_PORT: '5199' } });
  assert.equal(result.stdout.trim(), '5199');
});

test('starting on an occupied port explains the conflict and exits without hanging', async t => {
  const holder = createServer();
  holder.listen(0, '0.0.0.0');
  await once(holder, 'listening');
  t.after(() => new Promise(resolve => holder.close(resolve)));
  const port = holder.address().port;
  await assert.rejects(promisify(execFile)(process.execPath, [join(__dirname, '../server/mega-demo.mjs')], {
    env: { ...process.env, MOMO_DEMO_PORT: String(port), GEMINI_API_KEY: '' }, timeout: 5000,
  }), error => error.code === 1 && error.stderr.includes(`Port ${port} is already in use`));
});
