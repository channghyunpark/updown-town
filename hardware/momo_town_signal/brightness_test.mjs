// Constant two-row geometry. Legacy firmware uses amber; distance-color firmware overrides hue.
export function brightnessTestFrame(off = false) {
  const frame = Buffer.alloc(35, off ? 0 : 2);
  frame.set([255, 254, 30]);
  return frame;
}
export function startBrightnessTest(port, { bootMs = 1800, periodMs = 200, fadeMs = 500, onError = () => {} } = {}) {
  let stopped = false, busy = false, interval, stopPromise;
  const send = () => {
    if (stopped || busy || !port.isOpen) return;
    busy = true;
    port.write(brightnessTestFrame(), error => {
      busy = false;
      if (error && !stopped) onError(error);
    });
  };
  const boot = setTimeout(() => { if (stopped) return; send(); interval = setInterval(send, periodMs); }, bootMs);
  return {
    stop() {
      if (stopPromise) return stopPromise;
      stopped = true; clearTimeout(boot); clearInterval(interval);
      stopPromise = new Promise(resolve => {
        if (!port.isOpen) return resolve();
        // Bound shutdown even if USB is unplugged while writing.
        const deadline = setTimeout(resolve, 1200 + fadeMs);
        port.write(brightnessTestFrame(true), error => {
          if (error) { clearTimeout(deadline); return resolve(); }
          port.drain(() => setTimeout(() => { clearTimeout(deadline); resolve(); }, fadeMs));
        });
      });
      return stopPromise;
    },
  };
}
