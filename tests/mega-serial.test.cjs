const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

async function fixture(t, ports, { chunks = ['READY\n'], ...options } = {}) {
  const { createMegaSerial } = await import('../server/mega-serial.mjs');
  const opened = [];
  const lines = [];
  class MockSerial extends EventEmitter {
    static async list() { return ports; }
    constructor(config) {
      super();
      this.options = config;
      this.writes = [];
      this.closeCalls = 0;
      opened.push(this);
    }
    open(callback) {
      this.isOpen = true;
      callback();
      for (const chunk of chunks) this.emit('data', Buffer.from(chunk));
    }
    write(bytes, callback) {
      const line = bytes.toString();
      this.writes.push(line);
      callback();
      this.emit('write', line);
    }
    drain(callback) { callback(); }
    close(callback) {
      this.isOpen = false;
      this.closeCalls++;
      callback();
      this.emit('close');
    }
  }
  const board = createMegaSerial({ Serial: MockSerial, path: null, wakeMs: 0, readyMs: 60, ...options });
  t.after(() => board.close());
  return {
    board, opened, lines,
    connect: () => board.connect({ onLine: line => lines.push(line), onDisconnect() {} }),
  };
}

test('a compatible USB bridge connects at the normalized Mac callout port', async t => {
  const f = await fixture(t, [{ path: '/dev/tty.usbserial-2140', vendorId: '1A86', productId: '7523' }]);
  await f.connect();
  assert.equal(f.opened.length, 1);
  assert.equal(f.opened[0].options.path, '/dev/cu.usbserial-2140');
  assert.equal(f.opened[0].options.baudRate, 115200);
  assert.equal(f.opened[0].options.lock, true);
  assert.deepEqual(f.lines, ['READY']);
  assert.deepEqual(f.opened[0].writes, []);
});

test('alert capability is reported by the sketch and only bounded alert commands are accepted', async t => {
  const { megaOutputKey, isMegaInput } = await import('../server/mega-serial.mjs');
  const f = await fixture(t, [{ path: '/dev/tty.usbserial-2140' }], { chunks: ['CAPS,ALERT\nREADY\n'] });
  assert.equal(f.board.supportsAlert(), false);
  await f.connect(); assert.equal(f.board.supportsAlert(), true);
  assert.equal(isMegaInput('CAPS,ALERT'), true);
  assert.equal(megaOutputKey('A,1'), 'alert');
  assert.equal(megaOutputKey('A,0'), 'alert');
  assert.equal(megaOutputKey('A,9'), null);
});

test('a USB serial port without USB metadata is selected over unrelated Mac ports', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.debug-console' },
    { path: '/dev/tty.Bluetooth-Incoming-Port' },
    { path: '/dev/tty.MIAudio' },
    { path: '/dev/tty.usbserial-2140' },
  ]);
  await f.connect();
  assert.deepEqual(f.opened.map(port => port.options.path), ['/dev/cu.usbserial-2140']);
});

test('non-USB ports cannot be opened as an automatic fallback', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.debug-console' },
    { path: '/dev/tty.Bluetooth-Incoming-Port' },
    { path: '/dev/tty.MIAudio' },
  ]);
  await assert.rejects(f.connect());
  assert.equal(f.opened.length, 0);
});

test('an unrecognized nonempty or incomplete USB identity requires an explicit override', async t => {
  for (const identity of [
    { vendorId: '9999', productId: '0001' },
    { vendorId: '1a86' },
  ]) {
    const f = await fixture(t, [{ path: '/dev/tty.usbserial-other', ...identity }]);
    await assert.rejects(f.connect());
    assert.equal(f.opened.length, 0);
  }
});

test('a recognized Mega takes priority over compatible and metadata-free USB ports', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbserial-2140', vendorId: '1a86', productId: '7523' },
    { path: '/dev/tty.usbserial-other' },
    { path: '/dev/tty.usbmodem-mega', vendorId: '2341', productId: '0042' },
  ]);
  await f.connect();
  assert.deepEqual(f.opened.map(port => port.options.path), ['/dev/cu.usbmodem-mega']);
});

test('multiple compatible USB devices require a port override without probing them', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbserial-one', vendorId: '1a86', productId: '7523' },
    { path: '/dev/tty.usbserial-two' },
  ]);
  await assert.rejects(f.connect(), /MOMO_MEGA_PORT/);
  assert.equal(f.opened.length, 0);
});

test('multiple recognized Megas still require a port override', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbmodem-one', vendorId: '2341', productId: '0042' },
    { path: '/dev/tty.usbmodem-two', vendorId: '2a03', productId: '0042' },
  ]);
  await assert.rejects(f.connect(), /MOMO_MEGA_PORT/);
  assert.equal(f.opened.length, 0);
});

test('tty and cu aliases of one USB device do not count as two boards', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbserial-2140' },
    { path: '/dev/cu.usbserial-2140' },
  ]);
  await f.connect();
  assert.deepEqual(f.opened.map(port => port.options.path), ['/dev/cu.usbserial-2140']);
});

test('a metadata-free cu alias does not erase the recognized Mega identity of its tty alias', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbmodem-mega', vendorId: '2341', productId: '0042' },
    { path: '/dev/cu.usbmodem-mega' },
    { path: '/dev/tty.usbserial-2140', vendorId: '1a86', productId: '7523' },
  ]);
  await f.connect();
  assert.deepEqual(f.opened.map(port => port.options.path), ['/dev/cu.usbmodem-mega']);
});

test('an explicit tty path selects its cu alias ahead of automatic candidates', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbmodem-mega', vendorId: '2341', productId: '0042' },
    { path: '/dev/cu.usbserial-target', vendorId: '9999', productId: '0001' },
  ], { path: '/dev/tty.usbserial-target' });
  await f.connect();
  assert.deepEqual(f.opened.map(port => port.options.path), ['/dev/cu.usbserial-target']);
});

test('a missing explicit port never falls back to another attached board', async t => {
  const f = await fixture(t, [
    { path: '/dev/tty.usbmodem-mega', vendorId: '2341', productId: '0042' },
  ], { path: '/dev/cu.usbserial-missing' });
  await assert.rejects(f.connect());
  assert.equal(f.opened.length, 0);
});

test('no wake or command bytes are sent until the candidate confirms the sketch', async t => {
  const f = await fixture(t, [{ path: '/dev/tty.usbserial-2140' }], { chunks: [] });
  const connecting = f.connect();
  assert.equal(f.board.send('M,U'), false);
  await new Promise(resolve => setImmediate(resolve));
  const port = f.opened[0];
  assert.ok(port?.isOpen);
  port.emit('data', Buffer.from('BTN\nJOY,U\n'));
  assert.equal(f.board.send('M,U'), false);
  assert.deepEqual(port.writes, []);
  port.emit('data', Buffer.from('READY\n'));
  await connecting;
  const sent = new Promise(resolve => port.on('write', line => { if (line === 'M,U\n') resolve(); }));
  assert.equal(f.board.send('M,U'), true);
  await sent;
  assert.deepEqual(port.writes, ['~', 'M,U\n']);
});

test('a USB candidate that never sends READY or valid LOTS times out and closes', async t => {
  const f = await fixture(t, [{ path: '/dev/tty.usbserial-2140' }], {
    chunks: ['unrelated device\nLOTS,6,0,0,0\nBTN\n'], readyMs: 15,
  });
  await assert.rejects(f.connect(), /READY|LOTS/);
  assert.equal(f.opened[0].isOpen, false);
  assert.equal(f.opened[0].closeCalls, 1);
  assert.deepEqual(f.opened[0].writes, []);
  assert.equal(f.board.send('C'), false);
});
