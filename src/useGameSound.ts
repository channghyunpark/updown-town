import { useCallback, useEffect, useRef, useState } from 'react';

export function useGameSound() {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => { void context.current?.close(); }, []);
  const play = useCallback((kind: 'trade' | 'step' | 'dividend' = 'step') => {
    if (!enabled) return;
    try {
      const audio = context.current || (context.current = new AudioContext());
      void audio.resume();
      const notes = kind === 'dividend' ? [523.25, 659.25, 783.99] : kind === 'trade' ? [659.25, 880] : [523.25, 659.25];
      notes.forEach((frequency, i) => {
        const oscillator = audio.createOscillator(), gain = audio.createGain();
        const start = audio.currentTime + i * .085;
        oscillator.type = 'sine'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(.045, start + .015); gain.gain.exponentialRampToValueAtTime(.001, start + .22);
        oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(start); oscillator.stop(start + .23);
      });
    } catch { /* Sound is optional; interaction continues if audio is unavailable. */ }
  }, [enabled]);
  return { enabled, toggle: () => setEnabled(value => !value), play };
}
