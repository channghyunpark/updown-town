const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter, once } = require('node:events');
const { io } = require('socket.io-client');

test('the demo serves its current HTML, browser scripts and voice status without a build', async () => {
  const { createDemoServer } = await import('../server/mega-demo.mjs');
  const { server, relay } = createDemoServer({ board: { async close() {} } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.match(await page.text(), /\/demo-client\.js/);
    const head = await fetch(`${base}/Up-Down-Town_Fidelity-03.html`, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
    for (const [path, content] of [
      ['/demo-client.js', /window\.momoDemo/],
      ['/demo-mic.js', /MediaRecorder/],
      ['/mega-demo/socket.io/socket.io.js', /Socket\.IO/],
    ]) {
      const script = await fetch(base + path);
      assert.equal(script.status, 200, path);
      assert.match(script.headers.get('content-type'), /javascript/, path);
      assert.match(await script.text(), content, path);
    }
    assert.match(await (await fetch(`${base}/mic`)).text(), /Mac microphone/);
    assert.deepEqual(await (await fetch(`${base}/health`)).json(), {
      demo: 'Fidelity 03', available: true, geminiConfigured: false,
    });
    assert.equal((await (await fetch(`${base}/api/ai/status`)).json()).configured, false);
  } finally {
    await relay.close();
  }
});

test('Mega adapter handles split serial lines and writes wake plus validated commands at 115200', async () => {
  const { createMegaSerial } = await import('../server/mega-serial.mjs');
  let opened;
  class MockSerial extends EventEmitter {
    static async list() { return [{ path: '/dev/tty.usbmodem1', vendorId: '2341', productId: '0042' }]; }
    constructor(options) { super(); this.options = options; this.writes = []; opened = this; }
    open(cb) { this.isOpen = true; cb(); this.emit('data', Buffer.from('REA')); this.emit('data', Buffer.from('DY\r\nLOTS,0,2,0,1\r\nJOY,U\nLOTS,6,0,0,0\n')); }
    write(bytes, cb) { this.writes.push(bytes.toString()); cb(); this.emit('write'); }
    drain(cb) { cb(); }
    close(cb) { this.isOpen = false; cb(); this.emit('close'); }
  }
  const lines = [];
  const board = createMegaSerial({ Serial: MockSerial, wakeMs: 1 });
  await board.connect({ onLine: line => lines.push(line), onDisconnect() {} });
  assert.equal(opened.options.path, '/dev/cu.usbmodem1');
  assert.equal(opened.options.baudRate, 115200);
  assert.deepEqual(lines, ['READY', 'LOTS,0,2,0,1', 'JOY,U']);
  assert.equal(board.send('B,0,1,2,1,0,-1'), true);
  assert.equal(board.send('B,4,0,0,0,0,0'), false);
  assert.equal(board.send('M,U\nC'), false);
  while (opened.writes.length < 2) await once(opened, 'write');
  assert.deepEqual(opened.writes, ['~', 'B,0,1,2,1,0,-1\n']);
  await board.close();
  assert.equal(opened.isOpen, false);
});

test('iPad game receives board input and exchanges bounded audio with the Mac companion', async () => {
  const { createDemoServer } = await import('../server/mega-demo.mjs');
  const sent = [];
  let input;
  const board = {
    async connect({ onLine }) { input = onLine; onLine('LOTS,1,0,0,0'); },
    send(line) { sent.push(line); },
    async close() {},
  };
  const { server, relay } = createDemoServer({ board });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const connect = role => io(base, { path: '/mega-demo/socket.io', transports: ['websocket'], auth: { role }, extraHeaders: { Origin: base }, forceNew: true });
  const game = connect('game'), mic = connect('mic'), other = connect('game');
  const emit = (peer, event, ...args) => peer.timeout(1500).emitWithAck(event, ...args);
  try {
    await Promise.all([game, mic, other].map(peer => once(peer, 'connect')));
    assert.match(await (await fetch(base)).text(), /\/demo-client\.js/);
    assert.match(await (await fetch(`${base}/mic`)).text(), /Mac microphone/);
    const initialLots = once(game, 'board:line');
    assert.deepEqual(await emit(game, 'board:connect'), { ok: true });
    assert.deepEqual(await initialLots, ['LOTS,1,0,0,0']);
    assert.equal((await emit(other, 'board:connect')).ok, false);
    for (const line of ['BTN', 'TAG,102030AB', 'JOY,U', 'LOTS,2,0,0,0']) {
      const incoming = once(game, 'board:line');
      input(line);
      assert.deepEqual(await incoming, [line]);
    }
    other.emit('board:write', 'M,D');
    await emit(other, 'board:connect');
    game.emit('board:write', 'B,0,0,2,1,0,1');
    game.emit('board:write', 'garbage');
    await emit(game, 'board:connect');
    assert.deepEqual(sent, ['B,0,0,2,1,0,1']);

    const ready = new Promise(resolve => game.on('demo:status', function listen(status) {
      if (status.micReady) { game.off('demo:status', listen); resolve(); }
    }));
    mic.emit('mic:available', true);
    await ready;
    const started = once(mic, 'mic:control');
    assert.deepEqual(await emit(game, 'voice:capture', { id: 'test-turn', action: 'start' }), { ok: true });
    assert.deepEqual(await started, [{ id: 'test-turn', action: 'start' }]);
    const recording = { mimeType: 'audio/webm', data: 'dGVzdA==' };
    const captured = once(game, 'voice:state');
    mic.emit('mic:state', { id: 'test-turn', state: 'recorded', recording });
    assert.deepEqual(await captured, [{ id: 'test-turn', state: 'recorded', recording }]);
    const wav = Buffer.from('RIFFxxxxWAVE').toString('base64');
    mic.once('mic:play', (data, ack) => { assert.equal(data, wav); ack({ ok: true }); });
    assert.deepEqual(await emit(game, 'voice:play', wav), { ok: true });
    assert.equal((await emit(other, 'voice:play', wav)).ok, false);
  } finally {
    game.disconnect();
    mic.disconnect();
    other.disconnect();
    await relay.close();
  }
});
