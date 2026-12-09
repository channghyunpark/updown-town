const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const transpile = path => ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
const context = { exports: {}, require: require('node:module').createRequire(process.cwd() + '/src/townGame.ts') };
vm.runInNewContext(transpile('src/townGame.ts'), context);
const { createSession, townReducer: reduce, portfolioValue } = context.exports;
const scenarios = require('../shared/scenarios.json');
const predict = (state, event) => {
  state = reduce(state, { type: 'PREDICT_START' });
  for (const id of Object.keys(event.changes)) state = reduce(state, { type: 'PREDICT', shopId: id, value: event.changes[id] > 0 ? 'up' : 'down' });
  return state;
};

test('three-round flow permits holding cash, uses current prices, pays each dividend once, and wraps up', () => {
  let state = createSession();
  assert.equal(reduce(state, { type: 'HOLD' }), state);
  state = reduce(state, { type: 'START', level: 'beginner' });
  // It is valid to observe round one without investing.
  state = reduce(state, { type: 'HOLD' });
  state = predict(state, scenarios[0]);
  state = reduce(state, { type: 'SETTLE', scenario: scenarios[0] });
  assert.equal(state.cash, 100);
  assert.equal(state.prices.umbrella, 8);
  assert.equal(state.records[0].correct, 6);
  assert.equal(reduce(state, { type: 'SETTLE', scenario: scenarios[0] }), state);
  state = reduce(state, { type: 'RESULT_NEXT' });
  assert.equal(state.stage, 'reflect');
  state = reduce(state, { type: 'FINISH_REFLECTION', answer: '기다려 보았어요', nextPlan: '  다른 가게도 살펴볼래요  ', level: 'beginner', totalRounds: 3 });
  assert.equal(state.records[0].nextPlan, '다른 가게도 살펴볼래요');
  state = reduce(state, { type: 'TRADE', shopId: 'umbrella', action: 'buy' });
  assert.equal(state.cash, 92); // round-two purchase uses eight, not the original ten
  state = reduce(state, { type: 'TRADE', shopId: 'toy', action: 'buy' });
  assert.equal(state.cash, 81);
  state = reduce(state, { type: 'HOLD' });
  state = predict(state, scenarios[1]);
  state = reduce(state, { type: 'SETTLE', scenario: scenarios[1] });
  assert.equal(state.cash, 81); // valuation isn't spendable cash
  assert.equal(state.prices.umbrella, 11);
  state = reduce(state, { type: 'RESULT_NEXT' });
  assert.equal(state.stage, 'dividend');
  assert.equal(state.cash, 81);
  state = reduce(state, { type: 'CLAIM_DIVIDEND' });
  assert.equal(state.cash, 82);
  assert.equal(reduce(state, { type: 'CLAIM_DIVIDEND' }), state);
  state = reduce(state, { type: 'FINISH_REFLECTION', answer: '비가 와서 우산 손님이 늘었어요', level: 'explorer', totalRounds: 3 });
  assert.equal(state.round, 2);
  assert.equal(state.level, 'explorer');
  state = reduce(state, { type: 'TRADE', shopId: 'umbrella', action: 'sell' });
  assert.equal(state.cash, 93); // sale uses the new price
  state = reduce(state, { type: 'HOLD' });
  state = predict(state, scenarios[2]);
  state = reduce(state, { type: 'SETTLE', scenario: scenarios[2] });
  state = reduce(state, { type: 'RESULT_NEXT' });
  state = reduce(state, { type: 'CLAIM_DIVIDEND' });
  state = reduce(state, { type: 'FINISH_REFLECTION', answer: '', level: 'explorer', totalRounds: 3 });
  assert.equal(state.stage, 'wrap');
  assert.equal(state.records.length, 3);
  assert.equal(state.records[0].nextPlan, '다른 가게도 살펴볼래요');
  assert.equal(state.records[1].nextPlan, '');
  assert.equal(state.cash, 94);
  assert.equal(state.cash + portfolioValue(state.holdings, state.prices), 110);
  assert.equal(reduce(state, { type: 'HOLD' }), state);
});

test('guards reject incomplete predictions and disallow out-of-phase trading', () => {
  let state = reduce(createSession(), { type: 'START', level: 'beginner' });
  const emptySale = reduce(state, { type: 'TRADE', shopId: 'toy', action: 'sell' });
  assert.equal(emptySale.cash, 100);
  for (let i = 0; i < 10; i++) state = reduce(state, { type: 'TRADE', shopId: 'toy', action: 'buy' });
  const failed = reduce(state, { type: 'TRADE', shopId: 'toy', action: 'buy' });
  assert.equal(failed.cash, 0);
  assert.equal(failed.holdings.toy, 10);
  state = reduce(state, { type: 'HOLD' });
  assert.equal(reduce(state, { type: 'TRADE', shopId: 'toy', action: 'sell' }), state);
  state = reduce(state, { type: 'PREDICT_START' });
  state = reduce(state, { type: 'PREDICT', shopId: 'toy', value: 'up' });
  assert.equal(reduce(state, { type: 'SETTLE', scenario: scenarios[0] }), state);
});

test('hardware inputs require session, round, valid shop and the matching phase', () => {
  const hardware = { exports: {}, require: name => name === './townGame' ? context.exports : require(name) };
  vm.runInNewContext(transpile('src/hardware.ts'), hardware);
  const { hardwareAction } = hardware.exports;
  const state = reduce(createSession(), { type: 'START', level: 'beginner' });
  const input = { id: 'rfid-1', sessionId: 's1', round: 0, type: 'trade', shopId: 'toy', action: 'buy' };
  assert.equal(hardwareAction(input, 's1', state).type, 'TRADE');
  for (const patch of [{ sessionId: 'old' }, { round: 1 }, { id: '' }, { shopId: 'unknown' }, { action: 'hack' }, { type: 'prediction' }, { type: 'dividend_ack' }]) assert.equal(hardwareAction({ ...input, ...patch }, 's1', state), null);
  assert.equal(hardwareAction(input, 's1', { ...state, stage: 'news' }), null);
});
