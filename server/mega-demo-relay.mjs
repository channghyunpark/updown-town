import { Server } from 'socket.io';
import { createMegaSerial, megaOutputKey } from './mega-serial.mjs';

export const DEMO_SOCKET_PATH = '/mega-demo/socket.io';
export const localAddress = ip => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
const ok = { ok: true };
export const ALERT_DURATION_MS = 6000;
const failure = error => ({ ok: false, error });
const base64 = (value, limit) => typeof value === 'string' && value.length > 0 && value.length <= limit &&
  value.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(value);

export function createMegaDemoRelay(server, { board = createMegaSerial() } = {}) {
  const io = new Server(server, {
    path: DEMO_SOCKET_PATH, transports: ['websocket'], maxHttpBufferSize: 5_100_000,
    allowRequest(request, accept) {
      try { accept(null, new URL(request.headers.origin).host === request.headers.host); }
      catch { accept(null, false); }
    },
  });
  let owner, mic, capture;
  let micReady = false;
  let phase = 'disconnected';
  let alertTimer, alertActive = false;
  let message = 'USB board is disconnected. You can still play with on-screen controls.';

  io.use((socket, next) => {
    const role = socket.handshake.auth?.role;
    if (role === 'game' || (role === 'mic' && localAddress(socket.handshake.address))) return next();
    return next(new Error('Open the microphone page directly on the Mac.'));
  });

  function broadcast() {
    for (const socket of io.of('/').sockets.values()) {
      socket.emit('demo:status', { phase, message, active: socket === owner, inUse: Boolean(owner && socket !== owner), micReady,
        alertSupported: Boolean(board.supportsAlert?.()), alertActive: socket === owner && alertActive });
    }
  }

  function claim(socket) {
    if (owner && owner !== socket) return false;
    owner = socket;
    broadcast();
    return true;
  }

  function clearCapture() {
    if (!capture) return;
    clearTimeout(capture.timer);
    capture = undefined;
  }

  function cancelCapture() {
    if (!capture) return;
    mic?.emit('mic:control', { id: capture.id, action: 'cancel' });
    clearCapture();
  }

  async function disconnectBoard() {
    clearTimeout(alertTimer);
    if (alertActive) board.send?.('A,0');
    alertActive = false;
    phase = 'disconnected';
    message = 'USB board is disconnected.';
    broadcast();
    await board.close();
  }

  io.on('connection', socket => {
    if (socket.handshake.auth.role === 'mic') {
      if (mic) {
        socket.emit('mic:occupied');
        return;
      }
      mic = socket;
      socket.on('mic:available', value => {
        micReady = value === true;
        if (!micReady && capture) {
          owner?.emit('voice:state', { id: capture.id, state: 'error', error: 'The Mac microphone was disabled.' });
          cancelCapture();
        }
        broadcast();
      });
      socket.on('mic:state', raw => {
        if (!capture || raw?.id !== capture.id || !['recording', 'recorded', 'error'].includes(raw.state)) return;
        let packet = { id: capture.id, state: raw.state };
        if (raw.state === 'recorded') {
          if (!['audio/webm', 'audio/ogg', 'audio/m4a', 'audio/wav'].includes(raw.recording?.mimeType) ||
            !base64(raw.recording?.data, 213_336) || Buffer.byteLength(raw.recording.data, 'base64') > 160_000) {
            packet = { ...packet, state: 'error', error: 'The Mac did not send a short audio recording.' };
          } else packet.recording = raw.recording;
        }
        if (raw.state === 'error') packet.error = typeof raw.error === 'string' ? raw.error.slice(0, 160) : 'The Mac microphone could not record.';
        owner?.emit('voice:state', packet);
        if (raw.state !== 'recording') clearCapture();
      });
      socket.on('disconnect', () => {
        if (capture) owner?.emit('voice:state', { id: capture.id, state: 'error', error: 'The Mac microphone page disconnected.' });
        clearCapture();
        mic = undefined;
        micReady = false;
        broadcast();
      });
      broadcast();
      return;
    }

    socket.on('board:connect', async (reply = () => {}) => {
      if (typeof reply !== 'function') return;
      if (!claim(socket)) return reply(failure('Another game tab is using the demo. Close that tab first.'));
      if (phase === 'connected') return reply(ok);
      if (phase === 'connecting') return reply(failure('The Mac is already trying to connect.'));
      phase = 'connecting';
      message = 'Looking for the Mega 2560 on the Mac…';
      broadcast();
      let latestLots;
      try {
        await board.connect({
          onLine(line) {
            if (line.startsWith('LOTS,')) latestLots = line;
            if (line === 'CAPS,ALERT' && phase === 'connected') broadcast();
            if (owner === socket && phase === 'connected') socket.emit('board:line', line);
          },
          onDisconnect() { if (owner === socket) void disconnectBoard(); },
        });
        if (owner !== socket) return;
        phase = 'connected';
        message = 'Mega 2560 connected to the Mac.';
        broadcast();
        if (latestLots) socket.emit('board:line', latestLots);
        reply(ok);
      } catch (error) {
        if (owner !== socket) return;
        phase = 'disconnected';
        message = typeof error?.message === 'string' && !error.message.includes('/dev/') ? error.message :
          'Could not open the Mega USB port. Close Arduino Serial Monitor and retry.';
        broadcast();
        reply(failure(message));
      }
    });
    socket.on('board:disconnect', () => { if (owner === socket) void disconnectBoard(); });
    socket.on('board:alert', (action, reply = () => {}) => {
      if (typeof reply !== 'function') return;
      if (!['start', 'stop'].includes(action)) return reply(failure('Choose start or stop.'));
      if (owner !== socket || phase !== 'connected') return reply(failure('Connect Mega from this game screen first.'));
      if (!board.supportsAlert?.()) return reply(failure('Upload the updated Mega sketch to enable Light alert.'));
      if (action === 'stop') {
        clearTimeout(alertTimer); alertActive = false; board.send('A,0'); broadcast(); return reply(ok);
      }
      if (alertActive) return reply(ok);
      if (board.send('A,1') === false) return reply(failure('The board could not start its light alert.'));
      alertActive = true;
      alertTimer = setTimeout(() => { alertActive = false; board.send('A,0'); broadcast(); }, ALERT_DURATION_MS);
      broadcast(); reply(ok);
    });
    let recent = 0, windowStart = 0;
    socket.on('board:write', line => {
      if (owner !== socket || phase !== 'connected' || megaOutputKey(line) === null || line.startsWith('A,')) return;
      if (Date.now() - windowStart > 1000) { recent = 0; windowStart = Date.now(); }
      if (++recent <= 100) board.send(line);
    });
    socket.on('voice:capture', (raw, reply = () => {}) => {
      if (typeof reply !== 'function' || typeof raw?.id !== 'string' || !/^[A-Za-z0-9-]{1,48}$/.test(raw.id)) return;
      if (raw.action === 'start') {
        if (!micReady) return reply(failure('On the Mac, open /mic and click Enable microphone & speaker.'));
        if (!claim(socket)) return reply(failure('Another game tab is using the demo.'));
        if (capture) return reply(failure('The Mac microphone is already recording.'));
        const timer = setTimeout(() => {
          socket.emit('voice:state', { id: raw.id, state: 'error', error: 'The Mac microphone timed out. Try recording again.' });
          cancelCapture();
        }, 16000);
        capture = { id: raw.id, timer };
      } else if (!['stop', 'cancel'].includes(raw.action) || owner !== socket || capture?.id !== raw.id) return reply(failure('No matching recording.'));
      mic?.emit('mic:control', { id: raw.id, action: raw.action });
      if (raw.action === 'cancel') clearCapture();
      reply(ok);
    });
    socket.on('voice:play', (data, reply = () => {}) => {
      if (typeof reply !== 'function') return;
      if (!micReady || !base64(data, 5_000_000) || !data.startsWith('UklGR') || !claim(socket)) return reply(failure('The Mac speaker is unavailable.'));
      mic.timeout(4000).emit('mic:play', data, (error, result) => reply(error || !result?.ok ? failure('The Mac speaker is unavailable.') : ok));
    });
    socket.on('voice:quiet', () => { if (owner === socket) mic?.emit('mic:quiet'); });
    socket.on('disconnect', () => {
      if (owner !== socket) return;
      cancelCapture();
      mic?.emit('mic:quiet');
      owner = undefined;
      void disconnectBoard();
    });
    broadcast();
  });
  return { io, async close() { clearTimeout(alertTimer); cancelCapture(); await board.close(); await io.close(); } };
}
