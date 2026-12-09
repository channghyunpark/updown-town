(() => {
  const remoteAudio = !['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  const socket = io({ path: '/mega-demo/socket.io', transports: ['websocket'], auth: { role: 'game' } });
  let status, capture;
  const emit = (event, ...data) => new Promise(resolve => {
    if (!socket.connected) { resolve({ ok: false, error: 'Not connected to the Mac demo server.' }); return; }
    socket.timeout(8000).emit(event, ...data, (error, response) => resolve(error ? { ok: false, error: 'The Mac did not respond.' } : response));
  });

  const banner = document.createElement('aside');
  banner.id = 'mega-demo-status';
  banner.setAttribute('aria-label', 'Board connections');
  const bannerText = document.createElement('span');
  bannerText.setAttribute('role', 'status');
  const boardButton = document.createElement('button');
  boardButton.id = 'mega-demo-usb';
  boardButton.type = 'button';
  boardButton.onclick = () => window.momoDemo.connectBoard();
  banner.append(bannerText, boardButton, document.getElementById('f-tools'));
  document.body.append(banner);
  document.body.classList.add('demo-hosted');

  function sizeDock() {
    const top = banner.getBoundingClientRect().top;
    document.documentElement.style.setProperty('--demo-dock-height', `${Math.max(0, Math.ceil(innerHeight - top))}px`);
  }
  new ResizeObserver(sizeDock).observe(banner);
  addEventListener('resize', sizeDock);

  function showStatus() {
    const link = socket.connected ? 'Mac linked' : 'Reconnecting to Mac…';
    const board = status?.active && status.phase === 'connected' ? 'Mega online' :
      status?.phase === 'connecting' ? 'Looking for Mega…' : 'Board simulation';
    const audio = remoteAudio ? (status?.micReady ? 'Mac audio ready' : 'Enable audio on Mac') : 'Local audio';
    bannerText.textContent = `${link} · ${board} · ${audio}`;
    boardButton.textContent = connected ? 'Disconnect Mega' : 'Connect Mega';
    boardButton.disabled = !socket.connected || status?.phase === 'connecting';
  }

  socket.on('connect', showStatus);
  socket.on('disconnect', () => {
    status = undefined;
    if (connected) { connected = false; render(); }
    if (capture) capture.receive({ state: 'error', error: 'The connection to the Mac was lost.' });
    capture = undefined;
    showStatus();
  });
  socket.on('demo:status', next => {
    status = next;
    const ready = next.active && next.phase === 'connected';
    if (connected !== ready) {
      connected = ready;
      S.board = [0, 0, 0, 0];
      lastLed = [null, null, null, null];
      lastGlow = null;
      render();
    }
    showStatus();
  });
  socket.on('board:line', fromArduino);
  socket.on('voice:state', packet => {
    if (!capture || packet.id !== capture.id) return;
    const { receive } = capture;
    if (packet.state !== 'recording') capture = undefined;
    receive(packet);
  });

  function receiveCapture(receive) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => byte.toString(16).padStart(2, '0')).join('');
    capture = { id, receive };
    void emit('voice:capture', { id, action: 'start' }).then(result => {
      if (!result.ok && capture?.id === id) {
        capture = undefined;
        receive({ state: 'error', error: result.error });
      }
    });
    return action => {
      if (capture?.id !== id) return;
      if (action === 'cancel') capture = undefined;
      void emit('voice:capture', { id, action });
    };
  }

  window.momoDemo = {
    remoteAudio,
    async connectBoard() {
      if (connected) { socket.emit('board:disconnect'); return; }
      toast('Connecting to the Mega on the Mac…');
      const result = await emit('board:connect');
      toast(result.ok ? 'Mega 2560 connected' : result.error);
    },
    sendLine(line) {
      if (socket.connected && status?.active && status.phase === 'connected') socket.emit('board:write', line);
    },
    receiveCapture,
    async playOnMac(data) { return (await emit('voice:play', data)).ok; },
    quietMac() { if (socket.connected && status?.active) socket.emit('voice:quiet'); },
  };
  showStatus();
})();
