const test = require('node:test');
const assert = require('node:assert/strict');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
test('brightness test uses the existing frame format and a constant limited-height pattern', async () => {
  const { brightnessTestFrame } = await import('../hardware/momo_town_signal/brightness_test.mjs');
  const on = brightnessTestFrame(), off = brightnessTestFrame(true);
  assert.equal(on.length, 35); assert.deepEqual([...on.subarray(0, 3)], [255, 254, 30]);
  assert.ok([...on.subarray(3)].every(value => value === 2));
  assert.equal(off.length, 35); assert.deepEqual([...off.subarray(0, 3)], [255, 254, 30]);
  assert.ok([...off.subarray(3)].every(value => value === 0));
});
test('stopping the test sends zero heights last and prevents queued test frames from relighting', async () => {
  const { startBrightnessTest } = await import('../hardware/momo_town_signal/brightness_test.mjs');
  const frames = [], port = { isOpen: true, write(frame, done) { frames.push(Buffer.from(frame)); done(); }, drain(done) { done(); } };
  const run = startBrightnessTest(port, { bootMs: 0, periodMs: 2, fadeMs: 0 });
  await wait(15); assert.ok(frames.some(frame => frame[3] === 2));
  await run.stop(); const count = frames.length;
  await wait(10); await run.stop(); assert.equal(frames.length, count);
  assert.ok([...frames.at(-1).subarray(3)].every(value => value === 0));
  const cancelled = startBrightnessTest(port, { bootMs: 30, periodMs: 2, fadeMs: 0 });
  await cancelled.stop(); const after = frames.length;
  await wait(40); assert.equal(frames.length, after);
});
