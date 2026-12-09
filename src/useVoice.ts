import { useEffect, useRef, useState } from 'react';
interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: { length: number; [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
export function useVoice(stage: string) {
  const [speaking, setSpeaking] = useState(false), [listening, setListening] = useState(false), [error, setError] = useState('');
  const recognition = useRef<Recognition | null>(null);
  const canSpeak = 'speechSynthesis' in window;
  const SpeechRecognition = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition;
  useEffect(() => {
    setSpeaking(false); setListening(false); setError('');
    return () => { if (canSpeak) window.speechSynthesis.cancel(); if (recognition.current) { recognition.current.onresult = null; recognition.current.onerror = null; recognition.current.onend = null; recognition.current.abort(); recognition.current = null; } };
  }, [stage, canSpeak]);
  function read(text: string) {
    if (!canSpeak) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    recognition.current?.abort();
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'ko-KR'; voice.rate = 0.85;
    voice.onend = voice.onerror = () => setSpeaking(false);
    setSpeaking(true); window.speechSynthesis.speak(voice);
  }
  function listen(onText: (text: string) => void) {
    if (listening) { recognition.current?.stop(); return; }
    if (!SpeechRecognition) return;
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false); setError('');
    const instance = new SpeechRecognition();
    instance.lang = 'ko-KR'; instance.continuous = false; instance.interimResults = false;
    instance.onresult = event => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      onText(transcript.slice(0, 300));
    };
    instance.onerror = event => { setListening(false); setError(event.error === 'not-allowed' ? '마이크 권한을 확인하거나 글로 답해 주세요.' : '음성을 듣지 못했어요. 다시 말하거나 글로 적어 주세요.'); };
    instance.onend = () => setListening(false);
    recognition.current = instance;
    try { instance.start(); setListening(true); } catch { setError('음성 입력을 시작하지 못했어요. 글로 답해 주세요.'); }
  }
  return { speaking, listening, error, canSpeak, canListen: Boolean(SpeechRecognition), read, listen };
}
