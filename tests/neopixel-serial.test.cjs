const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const serialModule = import('../server/serial-signal.mjs');
const neoModule = import('../server/neopixel-serial.mjs');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const frame = () => Uint8Array.from([255, 254, 30, ...Array(32).fill(2)]);

function fakeSerial({ ready = true, ack = true, failOpen = false } = {}) {
  return class Fake extends EventEmitter {
    static instances = [];
    static async list() { return [
      { path: '/rgb', vendorId: '2341', productId: '0043' },
      { path: '/neo', vendorId: '1a86', productId: '7523' },
    ]; }
    constructor(options) { super(); this.path = options.path; this.isOpen = false; this.packets = []; Fake.instances.push(this); }
    open(done) {
      if (this.path === '/neo' && failOpen) return done(new Error('open-failed'));
      this.isOpen = true; done();
      if (this.path === '/neo' && ready) queueMicrotask(() => this.emit('data', Buffer.from('NEO8X32 READY\r\n')));
    }
    write(bytes, done) {
      this.packets.push([...bytes]); done();
      if (this.path === '/neo' && ack) queueMicrotask(() => {
        this.emit('data', Buffer.from('NEO8X32 A')); this.emit('data', Buffer.from('CK\r\n'));
      });
    }
    drain(done) { done(); }
    close(done) { this.isOpen = false; this.emit('close'); done(); }
    destroy() { this.isOpen = false; this.emit('close'); }
  };
}

test('dual outputs fan out frames, preserve primary hue, and mirror fresh TOF color only on NeoPixel', async t => {
  const { createServerSerial } = await serialModule;
  const Fake = fakeSerial();
  const api = createServerSerial({ Serial: Fake, primaryPath: '/rgb', neoPixelPath: '/neo' });
  const port = await api.requestPort(); await port.open({ baudRate: 115200 });
  t.after(() => port.close());
  const writer = port.writable.getWriter();
  const [rgb, neo] = Fake.instances;
  rgb.emit('data', Buffer.from('TOF mm=350 valid=1 sensor=1 brightness=128 hu'));
  rgb.emit('data', Buffer.from('e=512\n'));
  const packet = frame(); await writer.write(packet);
  assert.equal(packet[2], 30); assert.equal(rgb.packets[0][2], 30); assert.equal(neo.packets[0][2], 85);
  assert.deepEqual(rgb.packets[0].slice(3), neo.packets[0].slice(3));
  const off = frame(); off.fill(0, 3); await writer.write(off);
  assert.ok(neo.packets.at(-1).slice(3).every(value => value === 0));
  writer.releaseLock();
});

test('next packet waits for post-show ACK rather than only OS drain', async t => {
  const { createServerSerial } = await serialModule;
  const Fake = fakeSerial({ ack: false });
  const port = await createServerSerial({ Serial: Fake, primaryPath: '/rgb', neoPixelPath: '/neo' }).requestPort();
  await port.open({ baudRate: 115200 }); t.after(() => port.close());
  const writer = port.writable.getWriter(), neo = Fake.instances[1];
  const first = writer.write(frame()), second = writer.write(frame());
  await pause(5); assert.equal(neo.packets.length, 1);
  neo.emit('data', Buffer.from('NEO8X32 ACK\n')); await first;
  await pause(5); assert.equal(neo.packets.length, 2);
  neo.emit('data', Buffer.from('NEO8X32 ACK\n')); await second;
  writer.releaseLock();
});

test('missing or duplicate paths fail before opening any device', async () => {
  const { createServerSerial } = await serialModule;
  const Fake = fakeSerial();
  await assert.rejects(createServerSerial({ Serial: Fake, primaryPath: '/rgb', neoPixelPath: '/rgb' }).requestPort(), /서로 다른/);
  await assert.rejects(createServerSerial({ Serial: Fake, primaryPath: '/rgb', neoPixelPath: '/missing' }).requestPort(), /찾지 못/);
  assert.equal(Fake.instances.length, 0);
});

test('wrong firmware and secondary-open errors roll back the primary port', async () => {
  const { createServerSerial } = await serialModule;
  for (const options of [{ ready: false }, { failOpen: true }]) {
    const Fake = fakeSerial(options);
    const port = await createServerSerial({ Serial: Fake, primaryPath: '/rgb', neoPixelPath: '/neo', ackTimeoutMs: 20, readyTimeoutMs: 20 }).requestPort();
    await assert.rejects(port.open({ baudRate: 115200 }), /ready-timeout|open-failed/);
    assert.ok(Fake.instances.every(device => !device.isOpen));
  }
});

test('ACK timeout is bounded and explicit close releases both outputs', async () => {
  const { createServerSerial } = await serialModule;
  const Fake = fakeSerial({ ack: false });
  const port = await createServerSerial({ Serial: Fake, primaryPath: '/rgb', neoPixelPath: '/neo', ackTimeoutMs: 20 }).requestPort();
  await port.open({ baudRate: 115200 });
  const writer = port.writable.getWriter();
  await assert.rejects(writer.write(frame()), /ack-timeout/);
  writer.releaseLock(); await port.close();
  assert.ok(Fake.instances.every(device => !device.isOpen));
});

test('TOF tracker rejects noise, expires stale hues and never mutates the source frame', async () => {
  const { tofHueTracker } = await neoModule; let time = 0;
  const tracker = tofHueTracker({ now: () => time }), source = frame();
  tracker.data(Buffer.from('noise hue=512\nTOF hue=99999\n'));
  assert.equal(tracker.frame(source)[2], 30);
  tracker.data(Buffer.from('TOF mm=700 hue=1024\n')); assert.equal(tracker.frame(source)[2], 171);
  tracker.data(Buffer.from('TOF mm=0 hue=256\n')); assert.equal(tracker.frame(source)[2], 43);
  time = 700; assert.equal(tracker.frame(source)[2], 30); assert.equal(source[2], 30);
});

test('macOS cu and tty aliases match and cannot select the same physical board twice', async () => {
  const { createServerSerial, sameSerialPath } = await serialModule;
  assert.ok(sameSerialPath('/dev/cu.usbmodem1', '/dev/tty.usbmodem1'));
  assert.ok(!sameSerialPath('/dev/cu.usbmodem1', '/dev/tty.usbmodem2'));
  assert.ok(!sameSerialPath(undefined, undefined));
  const Fake = fakeSerial();
  await assert.rejects(createServerSerial({ Serial: Fake, primaryPath: '/dev/cu.usbmodem1', neoPixelPath: '/dev/tty.usbmodem1' }).requestPort(), /서로 다른/);
});
