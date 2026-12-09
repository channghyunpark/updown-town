import { Server } from 'socket.io';
import { networkInterfaces } from 'node:os';
import { VillageSignalConnection, signalForEvent } from '../shared/villageSignal.mjs';
import { createServerSerial } from './serial-signal.mjs';

export function relayOriginAllowed(request) {
  try { return new URL(request.headers.origin).host === request.headers.host; } catch { return false; }
}
export function shareUrls(port) {
  return [...new Set(Object.values(networkInterfaces()).flat().filter(address => address?.family === 'IPv4' && !address.internal).map(address => `http://${address.address}:${port}`))];
}
export function createVillageRelay(httpServer, { serial = createServerSerial(), deviceOptions, port } = {}) {
  const io = new Server(httpServer, {
    path: '/town-socket.io', serveClient: false, maxHttpBufferSize: 4096,
    allowRequest: (request, done) => done(null, relayOriginAllowed(request)),
    destroyUpgrade: false,
  });
  let state = { phase: 'disconnected', message: '컴퓨터의 USB 보드를 연결하면 같은 Wi-Fi의 기기에서도 불빛을 보낼 수 있어요.' };
  const snapshot = () => ({ ...state, clients: io.of('/').sockets.size, urls: shareUrls(port || httpServer.address()?.port || 5173) });
  const device = new VillageSignalConnection(serial, next => {
    state = next.phase === 'connecting' ? { ...next, message: '컴퓨터에 연결된 UNO를 준비하고 있어요…' } : next;
    io.emit('signal:status', snapshot());
  }, deviceOptions);
  io.on('connection', socket => {
    io.emit('signal:status', snapshot());
    let windowStart = Date.now(), count = 0;
    const allowed = () => {
      if (Date.now() - windowStart > 10000) { windowStart = Date.now(); count = 0; }
      return ++count <= 30;
    };
    socket.on('signal:event', (raw, reply) => {
      const respond = typeof reply === 'function' ? reply : () => {};
      if (!allowed()) return respond({ok:false,error:'잠시 뒤 다시 눌러 주세요.'});
      const event = signalForEvent(raw);
      if (!event) return respond({ok:false,error:'지원하는 마을 신호가 아니에요.'});
      const accepted = device.handleEvent({type:'village-alert',...event});
      respond({ok:accepted,error:accepted?undefined:'컴퓨터의 USB 연결 상태를 확인해 주세요.'});
    });
    socket.on('signal:command', async (raw, reply) => {
      const respond = typeof reply === 'function' ? reply : () => {};
      if (!allowed()) return respond({ok:false,error:'잠시 뒤 다시 눌러 주세요.'});
      if (!raw || !['connect','disconnect','test','off'].includes(raw.command)) return respond({ok:false,error:'지원하지 않는 동작이에요.'});
      try {
        if (raw.command === 'connect') {
          await device.connect();
          if (!['connected','playing'].includes(device.state.phase)) return respond({ok:false,error:device.state.message});
        } else if (raw.command === 'disconnect') await device.disconnect();
        else {
          if (!['connected','playing'].includes(device.state.phase)) return respond({ok:false,error:'먼저 컴퓨터의 USB 보드를 연결해 주세요.'});
          void device.play(raw.command);
        }
        respond({ok:true});
      } catch { respond({ok:false,error:'컴퓨터의 USB 연결을 확인해 주세요.'}); }
    });
    socket.on('disconnect', () => io.emit('signal:status', snapshot()));
  });
  let closing = false;
  const dispose = async () => {
    if (closing) return; closing = true;
    await device.dispose();
    await new Promise(resolve => io.close(resolve));
  };
  return { io, device, snapshot, dispose };
}
