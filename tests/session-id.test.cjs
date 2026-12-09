const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const code = ts.transpileModule(fs.readFileSync('src/utils/sessionId.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function setup(crypto) {
  const context = { exports: {}, crypto, Date: { now: () => 12345 }, Math: { random: () => 0.5 } };
  vm.runInNewContext(code, context);
  return context.exports.createSessionId;
}
test('session IDs use randomUUID when available', () => {
  assert.equal(setup({ randomUUID: () => 'secure-uuid' })(), 'secure-uuid');
});
test('LAN HTTP without randomUUID uses getRandomValues', () => {
  let calls = 0;
  const make = setup({ getRandomValues: values => { calls++; values.fill(123); return values; } });
  const first = make(), second = make();
  assert.equal(calls, 2); assert.notEqual(first, second); assert.match(first, /^town-/);
  assert.ok(first.length < 100);
});
test('missing crypto still allows startup and distinct reset IDs', () => {
  for (const crypto of [undefined, {}]) {
    const make = setup(crypto), first = make(), second = make();
    assert.notEqual(first, second); assert.match(first, /^town-/);
    assert.ok(first.length < 100);
  }
});
