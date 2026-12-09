// This AVR firmware disables UART interrupts during show(). One frame at a time
// is essential: writing the next frame waits for the board's post-show ACK.
export function neoPixelAcks(port, { timeoutMs = 2000, readyTimeoutMs = 6000 } = {}) {
  let buffer = '', ready = false, readyWaiter, ackWaiter, failure;
  function settle(waiter, error) {
    if (!waiter) return;
    clearTimeout(waiter.timer);
    error ? waiter.reject(error) : waiter.resolve();
  }
  function fail(error) {
    failure = error;
    settle(readyWaiter, error); readyWaiter = undefined;
    settle(ackWaiter, error); ackWaiter = undefined;
  }
  function data(chunk) {
    buffer += chunk.toString('utf8');
    const lines = buffer.split('\n'); buffer = lines.pop().slice(-128);
    for (const raw of lines) {
      const line = raw.trim();
      if (line === 'NEO8X32 READY') {
        ready = true; settle(readyWaiter); readyWaiter = undefined;
      } else if (line === 'NEO8X32 ACK') {
        settle(ackWaiter); ackWaiter = undefined;
      } else if (line.startsWith('NEO8X32 ERROR')) fail(new Error(line));
    }
  }
  const closed = () => fail(new Error('neopixel-port-closed'));
  port.on('data', data); port.on('error', fail); port.on('close', closed);
  function wait(kind) {
    if (failure) return Promise.reject(failure);
    if (kind === 'ready' && ready) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const waiter = { resolve, reject, timer: setTimeout(() => {
        fail(new Error(`neopixel-${kind}-timeout`));
        port.destroy();
      }, kind === 'ready' ? readyTimeoutMs : timeoutMs) };
      if (kind === 'ready') readyWaiter = waiter;
      else ackWaiter = waiter;
    });
  }
  return {
    waitReady: () => wait('ready'),
    async write(packet, writeAndDrain) {
      if (ackWaiter) throw new Error('neopixel-write-already-pending');
      const acknowledged = wait('ack');
      try { await Promise.all([acknowledged, writeAndDrain(packet)]); }
      catch (error) { fail(error); throw error; }
    },
    dispose() {
      fail(new Error('neopixel-transport-closed'));
      port.off('data', data); port.off('error', fail); port.off('close', closed);
    },
  };
}

export function tofHueTracker({ now = Date.now } = {}) {
  let buffer = '', hue, sampledAt = -Infinity;
  return {
    data(chunk) {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n'); buffer = lines.pop().slice(-256);
      for (const line of lines) {
        const match = line.startsWith('TOF ') && line.match(/(?:^|\s)hue=(\d+)(?:\s|$)/);
        if (match && Number(match[1]) < 1536) {
          hue = Math.round(Number(match[1]) / 6) & 255; sampledAt = now();
        }
      }
    },
    frame(packet) {
      const copy = Uint8Array.from(packet);
      if (hue !== undefined && now() - sampledAt < 700) copy[2] = hue;
      return copy;
    },
  };
}
