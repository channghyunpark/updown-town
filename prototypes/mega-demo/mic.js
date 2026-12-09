(() => {
  const enable = document.getElementById('enable');
  const status = document.getElementById('status');
  const socket = io({ path: '/mega-demo/socket.io', transports: ['websocket'], auth: { role: 'mic' } });
  let audio, active, playing;
  let enabled = false;

  const chooseFormat = () => ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(type => window.MediaRecorder?.isTypeSupported(type));
  const release = media => media?.getTracks().forEach(track => track.stop());

  function stopCapture(cancel = false) {
    const job = active;
    if (!job) return;
    clearTimeout(job.timer);
    if (cancel) { active = undefined; job.cancelled = true; }
    if (job.recorder?.state === 'recording') job.recorder.stop();
    release(job.media);
  }

  function stopSpeaker() {
    if (!playing) return;
    playing.stop();
    playing = undefined;
  }

  socket.on('connect', () => socket.emit('mic:available', enabled));
  socket.on('disconnect', () => {
    stopCapture(true);
    stopSpeaker();
    status.textContent = 'Disconnected. Reconnecting to the demo server…';
  });
  socket.on('mic:occupied', () => {
    enable.disabled = true;
    status.textContent = 'Another Mac audio tab is already open. Close it and reload this tab.';
  });

  enable.addEventListener('click', async () => {
    enable.disabled = true;
    if (enabled) {
      enabled = false;
      stopCapture(true);
      stopSpeaker();
      socket.emit('mic:available', false);
      enable.textContent = 'Enable microphone & speaker';
      status.textContent = 'Mac audio is off.';
      enable.disabled = false;
      return;
    }
    try {
      if (!chooseFormat()) throw new Error('No recorder');
      audio ??= new AudioContext();
      await audio.resume();
      release(await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } }));
      enabled = true;
      socket.emit('mic:available', true);
      enable.textContent = 'Disable microphone & speaker';
      status.textContent = 'Ready. Leave this tab open and ask Momo from the iPad.';
    } catch {
      status.textContent = 'Allow Chrome to use the Mac microphone in the address bar and macOS System Settings.';
    } finally { enable.disabled = false; }
  });

  function finish(job, state, data = {}) {
    if (job.cancelled || active !== job) return;
    active = undefined;
    clearTimeout(job.timer);
    release(job.media);
    socket.emit('mic:state', { id: job.id, state, ...data });
    status.textContent = state === 'error' ? data.error : 'Question sent. Waiting for Momo’s answer…';
  }

  socket.on('mic:control', async ({ id, action }) => {
    if (action !== 'start') {
      if (active?.id === id) stopCapture(action === 'cancel');
      if (action === 'cancel' && enabled) status.textContent = 'Ready for the next question.';
      return;
    }
    if (!enabled || active) {
      socket.emit('mic:state', { id, state: 'error', error: 'Enable Mac audio on the microphone page.' });
      return;
    }
    stopSpeaker();
    const job = { id };
    active = job;
    try {
      const format = chooseFormat();
      job.media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
      if (active !== job) { release(job.media); return; }
      const recorder = new MediaRecorder(job.media, { mimeType: format, audioBitsPerSecond: 48_000 });
      const chunks = [];
      job.recorder = recorder;
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => finish(job, 'error', { error: 'The Mac recording stopped unexpectedly.' });
      recorder.onstop = () => {
        if (job.cancelled) return;
        const mimeType = format === 'audio/mp4' ? 'audio/m4a' : format.split(';')[0];
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size || blob.size > 160_000) { finish(job, 'error', { error: 'Try asking a shorter question.' }); return; }
        const reader = new FileReader();
        reader.onload = () => finish(job, 'recorded', { recording: { mimeType, data: String(reader.result).split(',')[1] } });
        reader.onerror = () => finish(job, 'error', { error: 'Could not read the Mac recording.' });
        reader.readAsDataURL(blob);
      };
      recorder.start();
      job.timer = setTimeout(stopCapture, 8000);
      socket.emit('mic:state', { id, state: 'recording' });
      status.textContent = '● Recording a question from the iPad…';
    } catch { finish(job, 'error', { error: 'The Mac could not start recording. Check microphone permissions.' }); }
  });

  socket.on('mic:play', async (data, reply) => {
    try {
      if (!enabled || !audio) throw new Error('Audio is disabled');
      await audio.resume();
      const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
      const buffer = await audio.decodeAudioData(bytes.buffer);
      if (!enabled) throw new Error('Audio was disabled');
      stopSpeaker();
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.onended = () => {
        if (playing !== source) return;
        playing = undefined;
        status.textContent = 'Ready for the next question.';
      };
      playing = source;
      source.start();
      status.textContent = 'Playing Momo’s answer…';
      reply({ ok: true });
    } catch { reply({ ok: false }); }
  });
  socket.on('mic:quiet', stopSpeaker);
})();
