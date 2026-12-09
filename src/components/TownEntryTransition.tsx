import { useLayoutEffect, useRef } from 'react';
import { TOWN_ART } from '../townMapScene';
import { townEntryCamera, TownEntryOrigin, TOWN_ENTRY_ARRIVAL, TOWN_ENTRY_DURATION } from '../townEntry';
import './town-entry.css';

export default function TownEntryTransition({ origin, onArrive, onFinish }: {
  origin: TownEntryOrigin; onArrive: () => void; onFinish: () => void;
}) {
  const world = useRef<HTMLDivElement>(null), atmosphere = useRef<HTMLDivElement>(null), light = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onArrive, onFinish }); callbacks.current = { onArrive, onFinish };
  const arrived = useRef(false), finished = useRef(false);
  useLayoutEffect(() => {
    let disposed = false;
    const animations: Animation[] = [], timers: ReturnType<typeof setTimeout>[] = [];
    const arrive = () => { if (!disposed && !arrived.current) { arrived.current = true; callbacks.current.onArrive(); } };
    const finish = () => { if (!disposed && !finished.current) { arrive(); finished.current = true; callbacks.current.onFinish(); } };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const camera = townEntryCamera(origin, { width: window.innerWidth, height: window.innerHeight });
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.classList.add('v3-entry-running');
    function skip() { animations.forEach(animation => animation.cancel()); finish(); }
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') skip(); };
    const motionChanged = () => { if (reduced.matches) skip(); };
    const resize = () => skip();
    window.addEventListener('keydown', keydown);
    window.addEventListener('resize', resize);
    reduced.addEventListener('change', motionChanged);
    try {
      if (reduced.matches || !camera || !world.current?.animate) {
        arrive();
        timers.push(setTimeout(finish, 0));
      } else {
        animations.push(world.current.animate([
          { transform: camera.start, opacity: 0, filter: 'blur(10px)', offset: 0, easing: 'cubic-bezier(.35,.02,.7,.4)' },
          { transform: camera.approach, opacity: 1, filter: 'blur(0px)', offset: .44, easing: 'cubic-bezier(.2,.65,.2,1)' },
          { transform: camera.inside, opacity: 1, filter: 'blur(1px)', offset: .72 },
          { transform: camera.inside, opacity: 0, filter: 'blur(2px)', offset: 1 },
        ], { duration: TOWN_ENTRY_DURATION, fill: 'both' }));
        if (atmosphere.current) animations.push(atmosphere.current.animate([
          { opacity: 0, offset: 0 }, { opacity: 1, offset: .42 }, { opacity: 1, offset: .72 }, { opacity: 0, offset: 1 },
        ], { duration: TOWN_ENTRY_DURATION, fill: 'both' }));
        if (light.current) animations.push(light.current.animate([
          { opacity: 0, transform: 'scale(.85)', offset: 0 },
          { opacity: .7, transform: 'scale(1)', offset: .52 },
          { opacity: 0, transform: 'scale(1.2)', offset: 1 },
        ], { duration: TOWN_ENTRY_DURATION, fill: 'both' }));
        timers.push(setTimeout(arrive, TOWN_ENTRY_ARRIVAL));
        // The timer also completes when an inactive tab throttles animation promises.
        timers.push(setTimeout(finish, TOWN_ENTRY_DURATION + 60));
        void animations[0].finished.then(finish).catch(() => { /* Reset and navigation cancel the camera. */ });
      }
    } catch { arrive(); timers.push(setTimeout(finish, 0)); }
    return () => {
      disposed = true;
      timers.forEach(clearTimeout); animations.forEach(animation => animation.cancel());
      window.removeEventListener('keydown', keydown); window.removeEventListener('resize', resize);
      reduced.removeEventListener('change', motionChanged);
      document.documentElement.style.overflow = previousOverflow;
      document.body.classList.remove('v3-entry-running');
    };
  }, [origin]);

  return <div className="v3-town-entry" role="status" aria-live="polite">
    <div ref={atmosphere} className="v3-entry-atmosphere" />
    <div ref={world} className="v3-entry-world" style={{ width: origin.width, height: origin.height }} aria-hidden="true"><div className="v3-entry-ambient" style={{ backgroundImage: `url(${TOWN_ART})` }} /><img src={TOWN_ART} alt="" /></div>
    <div ref={light} className="v3-entry-light" aria-hidden="true" />
    <span className="v3-sr-only">모모와 마을로 들어가는 중</span>
  </div>;
}
