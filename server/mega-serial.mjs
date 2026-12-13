import { SerialPort } from 'serialport';

const MEGA_IDS = new Set(['2341:0010', '2341:0042', '2a03:0010', '2a03:0042', '2341:0210', '2341:0242']);
const devicePath = value => value?.replace(/^\/dev\/tty\./, '/dev/cu.');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export function megaOutputKey(line) {
  if (typeof line !== 'string') return null;
  if (line === 'C') return 'reset';
  if (/^M,[UDNI]$/.test(line)) return 'glow';
  return /^B,([0-3]),(?:-1|[0-3]),[0-5],[0-2],[0-2],(?:-1|[01])$/.exec(line)?.[1] ?? null;
}

export function isMegaInput(line) {
  return /^(?:READY|BTN|SW|JOY,[LRUD]|TAG,[0-9A-F]{8}|LOTS(?:,[0-5]){4})$/.test(line);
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
      const ports = await Serial.list();
      if (attempt !== connectionAttempt) throw new Error('USB connection closed.');
      const matches = ports.filter(port => path ? devicePath(port.path) === devicePath(path) :
        MEGA_IDS.has(`${port.vendorId?.toLowerCase()}:${port.productId?.toLowerCase()}`));
      if (matches.length !== 1) throw new Error(matches.length ? 'Multiple Mega boards found. Set MOMO_MEGA_PORT on the Mac.' :
        'No Arduino Mega 2560 found. Plug it into the Mac by USB.');
      const port = new Serial({ path: devicePath(matches[0].path), baudRate: 115200, autoOpen: false, lock: true });
      let acceptReady, rejectReady;
      const confirmed = new Promise((resolve, reject) => { acceptReady = resolve; rejectReady = reject; });
      const state = { port, onDisconnect, rejectReady, queue: new Map(), writing: false, ready: false };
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
    close,
  };
}
