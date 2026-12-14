import { SerialPort } from 'serialport';

const MEGA_IDS = new Set(['2341:0010', '2341:0042', '2a03:0010', '2a03:0042', '2341:0210', '2341:0242']);
// This USB bridge is used by the compatible board; READY/LOTS still confirms the sketch.
const MEGA_BRIDGE_IDS = new Set(['1a86:7523']);
const devicePath = value => value?.replace(/^\/dev\/tty\./, '/dev/cu.');
const usbId = port => `${port.vendorId?.toLowerCase()}:${port.productId?.toLowerCase()}`;
const isUsbSerial = port => /^\/dev\/cu\.(?:usbserial|wchusbserial|usbmodem)[A-Za-z0-9._-]+$/.test(devicePath(port.path));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export function selectMegaPort(listed, path = process.env.MOMO_MEGA_PORT) {
  const byPath = new Map();
  for (const port of listed) {
    const key = devicePath(port.path), previous = byPath.get(key);
    if (!previous || MEGA_IDS.has(usbId(port)) || (!previous.vendorId && !previous.productId)) byPath.set(key, port);
  }
  const ports = [...byPath.values()];
  const megas = ports.filter(port => MEGA_IDS.has(usbId(port)));
  const matches = path ? ports.filter(port => devicePath(port.path) === devicePath(path)) : megas.length ? megas :
    ports.filter(port => isUsbSerial(port) && ((!port.vendorId && !port.productId) || MEGA_BRIDGE_IDS.has(usbId(port))));
  if (matches.length !== 1) throw new Error(matches.length ? 'Multiple USB boards found. Set MOMO_MEGA_PORT on the Mac to choose one.' :
    path ? 'The configured USB port was not found. Check MOMO_MEGA_PORT and reconnect the board.' :
    'No supported Mega USB port found. Reconnect the board or set MOMO_MEGA_PORT on the Mac.');
  return { ...matches[0], path: devicePath(matches[0].path) };
}

export function megaOutputKey(line) {
  if (typeof line !== 'string') return null;
  if (line === 'C') return 'reset';
  if (/^M,[UDNI]$/.test(line)) return 'glow';
  if (/^A,[01]$/.test(line)) return 'alert';
  return /^B,([0-3]),(?:-1|[0-3]),[0-5],[0-2],[0-2],(?:-1|[01])$/.exec(line)?.[1] ?? null;
}

export function isMegaInput(line) {
  return /^(?:READY|CAPS,ALERT|BTN|JOY,[LRUD]|TAG,[0-9A-F]{8}|LOTS(?:,[0-5]){4})$/.test(line);
}

export function createMegaSerial({ Serial = SerialPort, path = process.env.MOMO_MEGA_PORT, wakeMs = 15, readyMs = 5500 } = {}) {
  let active;
  let connectionAttempt = 0;
  const call = (port, method, ...args) => new Promise((resolve, reject) => {
    port[method](...args, error => error ? reject(error) : resolve());
  });

  async function close(state = active) {
    if (state === active) { active = undefined; connectionAttempt++; }
    if (!state) return;
    state.queue.clear();
    state.rejectReady(new Error('USB connection closed.'));
    if (state.port.isOpen) await call(state.port, 'close').catch(() => {});
  }

  async function pump(state) {
    if (state.writing) return;
    state.writing = true;
    try {
      while (active === state && state.queue.size) {
        const [key, line] = state.queue.entries().next().value;
        state.queue.delete(key);
        await call(state.port, 'write', Buffer.from('~'));
        await call(state.port, 'drain');
        await delay(wakeMs);
        if (active !== state) return;
        await call(state.port, 'write', Buffer.from(`${line}\n`));
        await call(state.port, 'drain');
      }
    } catch {
      if (active === state) {
        await close(state);
        state.onDisconnect();
      }
    } finally {
      state.writing = false;
    }
  }

  return {
    async connect({ onLine, onDisconnect }) {
      if (active) throw new Error('The Mega USB port is already open.');
      const attempt = ++connectionAttempt;
      const listed = await Serial.list();
      if (attempt !== connectionAttempt) throw new Error('USB connection closed.');
      const selected = selectMegaPort(listed, path);
      const port = new Serial({ path: selected.path, baudRate: 115200, autoOpen: false, lock: true });
      let acceptReady, rejectReady;
      const confirmed = new Promise((resolve, reject) => { acceptReady = resolve; rejectReady = reject; });
      const state = { port, onDisconnect, rejectReady, queue: new Map(), writing: false, ready: false, alertSupported: false };
      active = state;
      let buffer = '';
      let discard = false;
      port.on('data', bytes => {
        if (active !== state) return;
        for (const char of bytes.toString('ascii')) {
          if (char === '\r') continue;
          if (char !== '\n') {
            if (buffer.length >= 64) discard = true;
            if (!discard) buffer += char;
            continue;
          }
          const line = discard ? '' : buffer;
          buffer = '';
          discard = false;
          if (!isMegaInput(line)) continue;
          if (line === 'CAPS,ALERT') state.alertSupported = true;
          if (line === 'READY' || line.startsWith('LOTS,')) acceptReady();
          onLine(line);
        }
      });
      const lost = () => {
        if (active !== state) return;
        void close(state);
        if (state.ready) onDisconnect();
      };
      port.on('error', lost);
      port.on('close', lost);
      const timeout = setTimeout(() => rejectReady(new Error('The USB device did not send READY or LOTS. Check the uploaded sketch.')), readyMs);
      const opening = call(port, 'open').then(async () => {
        if (active !== state && port.isOpen) await call(port, 'close');
      });
      try {
        await Promise.all([opening, confirmed]);
        if (active !== state) throw new Error('USB connection closed.');
        state.ready = true;
      } catch (error) {
        await close(state);
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    },
    send(line) {
      const key = megaOutputKey(line);
      const state = active;
      if (!state?.ready || key === null) return false;
      if (key === 'reset') state.queue.clear();
      state.queue.set(key, line);
      void pump(state);
      return true;
    },
    supportsAlert: () => Boolean(active?.ready && active.alertSupported),
    close,
  };
}
