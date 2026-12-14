const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { io } = require('socket.io-client');

async function demo(t, options = {}) {
  const { createDemoServer } = await import('../server/mega-demo.mjs');
  const result = createDemoServer({ board: { async close() {} }, ...options });
  result.server.listen(0, '127.0.0.1'); await once(result.server, 'listening');
  t.after(() => result.relay.close());
  return { ...result, base: `http://127.0.0.1:${result.server.address().port}` };
}

test('registered cards survive a server restart, including an intentional reset', async t => {
  const { createCardStore } = await import('../server/card-store.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'updown-cards-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'cards.json');
  const first = await demo(t, { cardStore: createCardStore(file) });
  assert.deepEqual(await (await fetch(first.base + '/api/board/cards')).json(), { uids: null });
  const cards = ['102030AB', '102030AC', '102030AD', '102030AE'];
  const save = (base, uids, origin = base) => fetch(base + '/api/board/cards', { method: 'PUT', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ uids }) });
  assert.equal((await save(first.base, cards)).status, 200);
  await first.relay.close();
  const second = await demo(t, { cardStore: createCardStore(file) });
  assert.deepEqual(await (await fetch(second.base + '/api/board/cards')).json(), { uids: cards });
  assert.equal((await save(second.base, [null, null, null, null])).status, 200);
  assert.deepEqual(await createCardStore(file).read(), { uids: [null, null, null, null] });
});

test('card saving rejects foreign origins, duplicate IDs and oversized requests without replacing saved cards', async t => {
  const { createCardStore } = await import('../server/card-store.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'updown-cards-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const store = createCardStore(join(directory, 'cards.json'));
  const cards = ['102030AB', null, null, null]; await store.save(cards);
  const { base } = await demo(t, { cardStore: store });
  const put = (body, origin = base) => fetch(base + '/api/board/cards', { method: 'PUT', headers: { Origin: origin, 'Content-Type': 'application/json' }, body });
  assert.equal((await put(JSON.stringify({ uids: cards }), 'https://elsewhere.example')).status, 403);
  assert.equal((await put(JSON.stringify({ uids: ['102030AB', '102030AB', null, null] }))).status, 400);
  assert.equal((await put('x'.repeat(3000))).status, 413);
  assert.deepEqual(await store.read(), { uids: cards });
});

test('unreadable card data is reported instead of silently clearing the registration', async t => {
  const { createCardStore } = await import('../server/card-store.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'updown-cards-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'cards.json'); await writeFile(file, 'broken');
  const { base } = await demo(t, { cardStore: createCardStore(file) });
  assert.equal((await fetch(base + '/api/board/cards')).status, 500);
});

test('only the connected owner can trigger the timed alert and raw commands cannot bypass it', async t => {
  const { ALERT_DURATION_MS } = await import('../server/mega-demo-relay.mjs');
  const sent = [];
  const board = { async connect() {}, supportsAlert: () => true, send(line) { sent.push(line); return true; }, async close() {} };
  const { base } = await demo(t, { board });
  const peer = () => io(base, { path: '/mega-demo/socket.io', transports: ['websocket'], auth: { role: 'game' }, extraHeaders: { Origin: base }, forceNew: true });
  const game = peer(), other = peer();
  t.after(() => { game.disconnect(); other.disconnect(); });
  const emit = (socket, event, ...args) => socket.timeout(1500).emitWithAck(event, ...args);
  await Promise.all([game, other].map(socket => once(socket, 'connect')));
  assert.equal((await emit(game, 'board:alert', 'start')).ok, false);
  await emit(game, 'board:connect');
  assert.equal((await emit(other, 'board:alert', 'start')).ok, false);
  game.emit('board:write', 'A,1'); await emit(game, 'board:connect');
  assert.deepEqual(sent, []);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.equal((await emit(game, 'board:alert', 'start')).ok, true);
    assert.equal((await emit(game, 'board:alert', 'start')).ok, true);
    assert.deepEqual(sent, ['A,1']);
    t.mock.timers.tick(ALERT_DURATION_MS);
    assert.deepEqual(sent, ['A,1', 'A,0']);
  } finally { t.mock.timers.reset(); }
  await emit(game, 'board:alert', 'start'); await emit(game, 'board:alert', 'stop');
  assert.deepEqual(sent, ['A,1', 'A,0', 'A,1', 'A,0']);
});

test('old firmware reports a required sketch update instead of pretending to flash the lights', async t => {
  const sent = [];
  const board = { async connect() {}, supportsAlert: () => false, send(line) { sent.push(line); }, async close() {} };
  const { base } = await demo(t, { board });
  const game = io(base, { path: '/mega-demo/socket.io', transports: ['websocket'], auth: { role: 'game' }, extraHeaders: { Origin: base } });
  t.after(() => game.disconnect()); await once(game, 'connect');
  await game.timeout(1500).emitWithAck('board:connect');
  const result = await game.timeout(1500).emitWithAck('board:alert', 'start');
  assert.equal(result.ok, false); assert.match(result.error, /updated Mega sketch/);
  assert.deepEqual(sent, []);
});
