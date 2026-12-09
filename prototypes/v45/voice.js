(() => {
  const dialog = document.getElementById('town-voice');
  const recordButton = document.getElementById('voice-record');
  const status = document.getElementById('voice-status');
  const turn = document.getElementById('voice-turn');
  const questionText = document.getElementById('voice-question');
  const answerText = document.getElementById('voice-answer');
  const player = document.getElementById('voice-audio');
  const replay = document.getElementById('voice-replay');
  const keySettings = document.getElementById('voice-key-settings');
  const keyLabel = document.getElementById('voice-key-label');
  const keyField = document.getElementById('voice-key');
  const useKey = document.getElementById('voice-use-key');
  const forgetKey = document.getElementById('voice-forget-key');
  const input = document.getElementById('voice-input');
  const submitButton = document.getElementById('voice-submit');
  let session, recorder, stream, timer, audioUrl, previous, recognition;
  let startedAt = 0;
  let managedGemini = false;
  let apiKey = '';
  let lastAnswer = '';

  if (/^https?:$/.test(location.protocol)) {
    fetch('/api/ai/status', { signal: AbortSignal.timeout(2000) })
      .then(response => response.ok && response.json())
      .then(info => {
        managedGemini = info?.configured === true;
        keySettings.hidden = managedGemini && !apiKey;
      }).catch(() => {});
  }

  function setState(state, message = '') {
    dialog.dataset.state = state;
    const waiting = state === 'waiting' || state === 'loading';
    recordButton.disabled = waiting;
    submitButton.disabled = state !== 'idle';
    input.disabled = state !== 'idle';
    keyField.disabled = state !== 'idle';
    useKey.disabled = state !== 'idle';
    forgetKey.disabled = state !== 'idle';
    recordButton.textContent = state === 'recording' ? '● Recording · Tap to send' : '🎙 Start recording';
    status.textContent = message;
  }

  function stopPlayback() {
    if (lastAnswer) window.speechSynthesis?.cancel();
    player.pause();
    player.removeAttribute('src');
    player.load();
    player.hidden = true;
    replay.hidden = true;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = null;
  }

  function stopRecording() {
    clearTimeout(timer);
    recognition?.stop();
    if (recorder?.state === 'recording') recorder.stop();
    stream?.getTracks().forEach(track => track.stop());
    recorder = stream = null;
  }

  function close() {
    session?.abort();
    recognition?.abort();
    recognition = null;
    stopRecording();
    stopPlayback();
    dialog.close();
  }

  function open() {
    if (dialog.open) return;
    session = new AbortController();
    previous = undefined;
    input.value = '';
    turn.hidden = true;
    setState('idle');
    dialog.showModal();
    recordButton.focus();
  }

  async function ask(question, recording, current = session) {
    if (current.signal.aborted) return;
    setState('loading', 'Momo is checking your investments…');
    stopPlayback();
    try {
      const payload = { question, recording, previous, portfolio: voicePortfolio() };
      const reply = await requestAnswer(payload, current.signal);
      if (current.signal.aborted) return;
      if (!['unclear', 'unsupported'].includes(reply.topic)) previous = { topic: reply.topic, shop: reply.shop };
      questionText.textContent = reply.transcript ? `You · ${reply.transcript}` : '';
      answerText.textContent = `Momo · ${reply.answer}`;
      turn.hidden = false;
      if (!reply.audio) {
        if (reply.recognition === 'unavailable') {
          setState('idle', 'Gemini couldn’t hear your question. Check your API key and connection, or type your question.');
          return;
        }
        lastAnswer = reply.answer;
        const canSpeak = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
        replay.hidden = !canSpeak;
        const usedGemini = Boolean(apiKey || managedGemini);
        setState('idle', canSpeak
          ? (usedGemini ? 'Gemini audio is unavailable. Using your browser’s voice.' : 'Using your browser’s voice.')
          : 'You can read the answer above.');
        if (canSpeak) readWithBrowser();
        return;
      }
      const wav = Uint8Array.from(atob(reply.audio), char => char.charCodeAt(0));
      audioUrl = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
      player.src = audioUrl;
      player.hidden = false;
      setState('idle');
      const playingUrl = audioUrl;
      player.play().catch(() => {
        if (!current.signal.aborted && audioUrl === playingUrl) status.textContent = 'Press play to hear Momo’s answer.';
      });
    } catch {
      if (!current.signal.aborted) setState('idle', 'The connection dropped. Try sending your question again.');
    }
  }

  async function requestAnswer(payload, signal) {
    if (managedGemini && !apiKey) {
      try {
        const response = await fetch('/api/ai/portfolio-voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.any([signal, AbortSignal.timeout(36_000)]),
        });
        if (!response.ok) throw new Error('Voice request failed');
        return await response.json();
      } catch (error) {
        if (!payload.question || signal.aborted) throw error;
      }
    }
    return answerPortfolioVoice(payload, { apiKey, signal });
  }

  function readWithBrowser() {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(lastAnswer);
    utterance.lang = 'en-US';
    utterance.rate = 0.92;
    const voices = speechSynthesis.getVoices();
    const englishVoice = voices.find(voice => voice.lang === 'en-US') || voices.find(voice => /^en\b/i.test(voice.lang));
    if (englishVoice) utterance.voice = englishVoice;
    utterance.onerror = event => {
      if (['canceled', 'interrupted'].includes(event.error)) return;
      if (dialog.open) status.textContent = 'Your browser couldn’t read this aloud. The answer is shown above.';
    };
    speechSynthesis.speak(utterance);
  }

  function encodeRecording(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function microphoneError(error) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return window.self !== window.top
        ? 'Open this page in its own Chrome or Edge tab and try again.'
        : 'Allow microphone access in your browser’s site settings. On a Mac, also check System Settings → Privacy & Security → Microphone.';
    }
    if (error.name === 'NotFoundError') return 'No microphone was found. Select a microphone in your computer’s sound input settings.';
    if (error.name === 'NotReadableError' || error.name === 'AbortError') return 'The microphone couldn’t start. Check whether another app is using it, then try again.';
    return 'Recording couldn’t start. Try Chrome or Edge, or type your question.';
  }

  function listenWithBrowser(current) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setState('idle', 'This browser can’t recognize speech. Type a question or connect a Gemini API key.');
      return;
    }

    const capture = new Recognition();
    capture.lang = 'en-US';
    capture.continuous = false;
    capture.interimResults = false;
    let transcript = '';
    recognition = capture;
    capture.onresult = event => {
      transcript = Array.from(event.results, result => result[0].transcript).join(' ').trim().slice(0, 180);
    };
    capture.onstart = () => {
      if (current.signal.aborted || recognition !== capture) return;
      startedAt = performance.now();
      setState('recording', 'Listening. Stop speaking or press the button to send.');
      timer = setTimeout(stopRecording, 8_000);
    };
    capture.onerror = event => {
      if (current.signal.aborted || recognition !== capture) return;
      clearTimeout(timer);
      recognition = null;
      const message = event.error === 'not-allowed'
        ? 'Check your microphone permission. You can also open the file directly in Chrome or type your question.'
        : 'Your browser couldn’t hear you. Try again, type your question, or connect a Gemini API key.';
      setState('idle', message);
    };
    capture.onend = () => {
      if (current.signal.aborted || recognition !== capture) return;
      clearTimeout(timer);
      recognition = null;
      if (transcript) void ask(transcript, undefined, current);
      else setState('idle', 'I missed that. Try speaking again or type your question.');
    };
    try {
      setState('waiting', 'If your browser asks for microphone access, choose Allow.');
      capture.start();
    } catch {
      recognition = null;
      setState('idle', 'Speech recognition couldn’t start. Type a question or connect a Gemini API key.');
    }
  }

  async function record() {
    if (!voiceAvailable()) return;
    open();
    if (dialog.dataset.state === 'recording') {
      if (performance.now() - startedAt < 350) return;
      setState('loading', 'Sending your question…');
      stopRecording();
      return;
    }
    if (dialog.dataset.state !== 'idle') return;
    stopPlayback();
    if (!window.isSecureContext) {
      setState('idle', 'To use your microphone, open the downloaded HTML file directly in Chrome or Edge.');
      return;
    }
    const current = session;
    if (!managedGemini && !apiKey) { listenWithBrowser(current); return; }
    const format = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']
      .find(type => window.MediaRecorder?.isTypeSupported?.(type));
    if (!navigator.mediaDevices?.getUserMedia || !format) {
      setState('idle', 'Open the file in Chrome or Edge, or type your question here.');
      return;
    }
    setState('waiting', 'If your browser asks for microphone access, choose Allow.');
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
      if (current.signal.aborted) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream = media;
      const capture = new MediaRecorder(media, { mimeType: format, audioBitsPerSecond: 48_000 });
      recorder = capture;
      const chunks = [];
      capture.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      capture.onerror = () => {
        capture.onstop = null;
        if (current.signal.aborted) return;
        stopRecording();
        setState('idle', 'Recording stopped unexpectedly. Try speaking again or type your question.');
      };
      capture.onstop = async () => {
        if (current.signal.aborted) return;
        if (recorder === capture) stopRecording();
        const mimeType = format === 'audio/mp4' ? 'audio/m4a' : format.split(';')[0];
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size || blob.size > 160_000) {
          setState('idle', 'Try asking a shorter question.');
          return;
        }
        try {
          const data = await encodeRecording(blob);
          await ask(undefined, { mimeType, data }, current);
        } catch {
          if (!current.signal.aborted) setState('idle', 'Your recording couldn’t be sent. Try speaking again.');
        }
      };
      capture.start();
      startedAt = performance.now();
      setState('recording', 'Listening. Press the button or move the joystick up to send. It sends automatically after 8 seconds.');
      timer = setTimeout(() => {
        setState('loading', 'Sending your question…');
        stopRecording();
      }, 8_000);
    } catch (error) {
      if (current.signal.aborted) return;
      stopRecording();
      setState('idle', microphoneError(error));
    }
  }

  recordButton.addEventListener('click', record);
  replay.addEventListener('click', readWithBrowser);
  document.getElementById('voice-key-form').addEventListener('submit', event => {
    event.preventDefault();
    const value = keyField.value.trim();
    if (!value) return;
    apiKey = value;
    keyField.value = '';
    forgetKey.hidden = false;
    keyLabel.textContent = 'Gemini API key connected';
    keySettings.open = false;
    setState('idle', 'This tab will use Gemini. Press Start recording to ask Momo.');
    recordButton.focus();
  });
  forgetKey.addEventListener('click', () => {
    apiKey = '';
    keyField.value = '';
    forgetKey.hidden = true;
    keyLabel.textContent = 'Connect a Gemini API key';
    keyField.focus();
    setState('idle', 'You can type a question or use your browser’s voice features.');
  });
  document.getElementById('voice-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  document.getElementById('voice-form').addEventListener('submit', event => {
    event.preventDefault();
    const question = input.value.trim();
    if (question && dialog.dataset.state === 'idle') {
      input.value = '';
      void ask(question);
    }
  });
  window.townVoice = { open, record, close, isOpen: () => dialog.open };
  if (new URLSearchParams(location.search).get('voice') === '1') startVoiceFromScreen(true);
})();
