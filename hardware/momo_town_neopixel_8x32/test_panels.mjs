#!/usr/bin/env node
// Explicit, low-brightness hardware test. Does not upload firmware.
import { SerialPort } from 'serialport';
import { createServerSerial, sameSerialPath } from '../../server/serial-signal.mjs';
import { neoPixelAcks } from '../../server/neopixel-serial.mjs';

const args = process.argv.slice(2);
const value = name => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const ports = await SerialPort.list();
if (args.includes('--list')) {
  for (const port of ports) console.log(`${port.path} ${port.vendorId || ''}:${port.productId || ''} ${port.serialNumber || ''}`);
  process.exit(0);
}
const neoPath = value('--neo-port'), rgbPath = value('--rgb-port');
const seconds = Number(value('--seconds') ?? 12);
if (!neoPath || !Number.isFinite(seconds) || seconds <= 0) throw new Error('Use --neo-port /dev/cu... [--rgb-port /dev/cu...] [--seconds 12]');
if (!ports.some(port => sameSerialPath(port.path, neoPath))) throw new Error('NeoPixel USB port not found');
let adapter, ack, writer, stopping = false;
process.on('SIGINT', () => { stopping = true; });
process.on('SIGTERM', () => { stopping = true; });
try {
  if (rgbPath) {
    adapter = await createServerSerial({ primaryPath: rgbPath, neoPixelPath: neoPath }).requestPort();
    await adapter.open({ baudRate: 115200 });
    writer = adapter.writable.getWriter();
    await new Promise(resolve => setTimeout(resolve, 1800));
  } else {
    adapter = new SerialPort({ path: neoPath, baudRate: 115200, autoOpen: false, lock: true });
    ack = neoPixelAcks(adapter);
    await new Promise((resolve, reject) => adapter.open(error => error ? reject(error) : resolve()));
    await ack.waitReady();
    writer = { write: packet => ack.write(packet, bytes => new Promise((resolve, reject) => {
      adapter.write(Buffer.from(bytes), error => error ? reject(error) : adapter.drain(error => error ? reject(error) : resolve()));
    })) };
  }
  console.log(rgbPath ? 'Both panels: fixed two-row signal; move hand 10 / 35 / 70cm from the TOF sensor.' : 'NeoPixel: cycles four 8x8 zones, red / green / blue / yellow. Ctrl+C stops.');
  const start = Date.now();
  while (!stopping && Date.now() - start < seconds * 1000) {
    const phase = Math.floor((Date.now() - start) / 2000) % 4;
    const packet = new Uint8Array(35); packet.set([255, 254, [0, 85, 171, 43][phase]]);
    for (let x = 0; x < 32; ++x) packet[x + 3] = rgbPath ? 2 : Math.floor(x / 8) === phase ? 16 : 0;
    await writer.write(packet);
    await new Promise(resolve => setTimeout(resolve, 80));
  }
} finally {
  if (writer) {
    const off = new Uint8Array(35); off.set([255, 254, 0]);
    try { await writer.write(off); } catch (error) { console.error('Could not confirm off:', error.message); }
    writer.releaseLock?.();
  }
  ack?.dispose();
  if (rgbPath) await adapter?.close();
  else if (adapter?.isOpen) await new Promise(resolve => adapter.close(resolve));
}
