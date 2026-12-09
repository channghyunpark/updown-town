import { SerialPort } from 'serialport';
import { neoPixelAcks, tofHueTracker } from './neopixel-serial.mjs';

// macOS exposes the same device as tty.* and cu.*; list() may return either.
export const sameSerialPath = (a, b) => typeof a === 'string' && typeof b === 'string' &&
  a.replace(/^\/dev\/cu\./, '/dev/tty.') === b.replace(/^\/dev\/cu\./, '/dev/tty.');

// Existing UNO transport, with an optional explicitly configured second board.
export function createServerSerial({ Serial = SerialPort,
  primaryPath = process.env.TOWN_RGB_PORT,
  neoPixelPath = process.env.TOWN_NEOPIXEL_PORT,
  ackTimeoutMs = 2000,
  readyTimeoutMs = 6000,
} = {}) {
  const events = new EventTarget();
  events.requestPort = async () => {
    const ports = await Serial.list();
    if (sameSerialPath(primaryPath, neoPixelPath)) throw new Error('두 보드에는 서로 다른 USB 포트를 지정해 주세요.');
    if (neoPixelPath && !ports.some(port => sameSerialPath(port.path, neoPixelPath))) throw new Error('8×32 보드의 USB 포트를 찾지 못했어요.');
    const matches = ports.filter(port => primaryPath ? sameSerialPath(port.path, primaryPath) :
      !sameSerialPath(port.path, neoPixelPath) && ['2341', '2a03'].includes(port.vendorId?.toLowerCase()) && port.productId?.toLowerCase() === '0043');
    if (matches.length !== 1) {
      const error = new Error(matches.length ? '여러 UNO가 연결돼 있어요. 사용할 보드 하나만 연결해 주세요.' : '이 컴퓨터에서 Arduino UNO를 찾지 못했어요.');
      error.code = 'UNO_NOT_UNIQUE'; throw error;
    }
    let endpoints = [], active = false, acknowledgements;
    const hue = tofHueTracker();
    const closeEndpoints = async () => {
      active = false;
      acknowledgements?.dispose(); acknowledgements = undefined;
      await Promise.all(endpoints.map(port => !port.isOpen ? undefined : new Promise(resolve => port.close(() => resolve()))));
      endpoints = [];
    };
    const write = (port, packet) => new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { port.destroy(); reject(new Error('serial-write-timeout')); }, 2000);
      const finish = error => { clearTimeout(timeout); error ? reject(error) : resolve(); };
      port.write(Buffer.from(packet), error => error ? finish(error) : port.drain(finish));
    });
    const adapter = {
      writable: null,
      async open({ baudRate }) {
        const paths = [matches[0].path, ...(neoPixelPath ? [neoPixelPath] : [])];
        endpoints = paths.map(path => new Serial({ path, baudRate, autoOpen: false, lock: true }));
        const lost = () => { if (!active) return; active = false; const event = new Event('disconnect'); event.port = adapter; events.dispatchEvent(event); };
        for (const port of endpoints) { port.on('error', lost); port.on('close', lost); }
        if (neoPixelPath) {
          endpoints[0].on('data', chunk => hue.data(chunk));
          acknowledgements = neoPixelAcks(endpoints[1], { timeoutMs: ackTimeoutMs, readyTimeoutMs });
        }
        try {
          // Open sequentially so rollback cannot leave an in-flight open behind.
          for (const port of endpoints) await new Promise((resolve, reject) => port.open(error => error ? reject(error) : resolve()));
          if (acknowledgements) await acknowledgements.waitReady();
          active = true;
        } catch (error) { await closeEndpoints(); throw error; }
        adapter.writable = new WritableStream({
          async write(packet) {
            if (!active) throw new Error('serial-not-connected');
            if (packet.length !== 35 || packet[0] !== 255 || packet[1] !== 254 || packet.slice(3).some(n => n > 16)) throw new Error('invalid-led-frame');
            await Promise.all([
              write(endpoints[0], packet),
              acknowledgements?.write(hue.frame(packet), bytes => write(endpoints[1], bytes)),
            ]);
          },
        });
      },
      async close() {
        await closeEndpoints();
      },
    };
    return adapter;
  };
  return events;
}
