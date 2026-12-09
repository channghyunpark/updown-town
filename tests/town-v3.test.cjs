const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const requireLocal = name => name.endsWith('.json') ? require(path.resolve(path.dirname(file), name)) : load(path.resolve(path.dirname(file), name + '.ts'));
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText, { exports, require: requireLocal });
  return exports;
}
const { freshV3, reduceV3: reduce, restoreV3, learningTrace, learningShopIds } = load('src/townV3.ts');
const scenarios = require('../shared/scenarios.json');
const restore = state => restoreV3(JSON.stringify({ version: 1, state }));
const start = () => reduce(freshV3(), { type: 'WELCOME', name: '  모모 친구  ' });
const trade = (s, shopId, action = 'buy', expectedVersion = s.game.transactions.length) => reduce(s, { type: 'TRADE', shopId, action, expectedVersion });
test('guided onboarding keeps all choices optional and enters an untouched account after the first news', () => {
  let s = freshV3();
  const account = JSON.stringify(s.game);
  assert.equal(reduce(s, { type: 'COMPLETE_ONBOARDING' }), s);
  for (const step of [1, 2, 3]) {
    assert.equal(trade(s, 'icecream'), s);
    s = reduce(s, { type: 'UPDATE_ONBOARDING', name: '', color: 'pink', step });
    assert.equal(JSON.stringify(s.game), account);
  }
  s = reduce(s, { type: 'COMPLETE_ONBOARDING' });
  assert.equal(s.game.stage, 'choose'); assert.equal(s.game.cash, 100);
  assert.ok(Object.values(s.game.holdings).every(value => value === 0));
  assert.equal(s.game.transactions.length + s.game.records.length + s.discoveries.length + s.visited.length + s.reflections.length, 0);
  assert.equal(Object.keys(s.game.predictions).length, 0);
  assert.equal(s.name, ''); // a nickname and a trade are never required
  assert.equal(reduce(s, { type: 'COMPLETE_ONBOARDING' }), s);
  assert.equal(restore(s).game.stage, 'choose');
});
test('nickname, color and guide position survive refresh and going back without creating learning records', () => {
  let s = reduce(freshV3(), { type: 'UPDATE_ONBOARDING', name: '  햇살  ', color: 'green', step: 1 });
  s = reduce(s, { type: 'UPDATE_ONBOARDING', name: s.name, color: s.profileColor, step: 2 });
  s = restore(s);
  assert.equal(s.onboardingStep, 2); assert.equal(s.name, '  햇살  '); assert.equal(s.profileColor, 'green');
  s = reduce(s, { type: 'UPDATE_ONBOARDING', name: s.name, color: s.profileColor, step: 1 });
  assert.equal(restore(s).onboardingStep, 1);
  for (const step of [2, 3]) s = reduce(s, { type: 'UPDATE_ONBOARDING', name: s.name, color: s.profileColor, step });
  s = reduce(s, { type: 'COMPLETE_ONBOARDING' });
  assert.equal(s.name, '햇살'); assert.equal(restore(s).profileColor, 'green');
  const reset = reduce(s, { type: 'RESET' });
  assert.equal(reset.onboardingStep, 0); assert.equal(reset.profileColor, 'pink'); assert.equal(reset.name, '');
});
test('onboarding rejects invalid navigation and profile updates and cannot reopen a started account', () => {
  let s = freshV3();
  for (const step of [-1, 2, 4, 0.5, '1', null]) assert.equal(reduce(s, { type: 'UPDATE_ONBOARDING', step, name: '친구', color: 'blue' }), s);
  assert.equal(reduce(s, { type: 'UPDATE_ONBOARDING', step: 0, name: 12, color: 'blue' }), s);
  assert.equal(reduce(s, { type: 'UPDATE_ONBOARDING', step: 0, name: '친구', color: '#000' }), s);
  s = reduce(s, { type: 'UPDATE_ONBOARDING', step: 1, name: '가'.repeat(30), color: 'purple' });
  assert.equal(s.name.length, 16);
  s = reduce(s, { type: 'WELCOME', name: s.name });
  assert.equal(reduce(s, { type: 'UPDATE_ONBOARDING', step: 0, name: '', color: 'pink' }), s);
});
test('older v1 accounts skip the guide and optional profile damage never resets an account', () => {
  const s = trade(reduce(start(), { type: 'READ_NEWS' }), 'toy');
  delete s.profileColor; delete s.onboardingStep;
  const old = restore(s);
  assert.equal(old.game.stage, 'choose'); assert.equal(old.game.cash, 90); assert.equal(old.game.holdings.toy, 1);
  assert.equal(old.profileColor, 'pink'); assert.equal(old.onboardingStep, 0);
  const damaged = restore({ ...s, profileColor: 'unknown', onboardingStep: 9 });
  assert.equal(damaged.game.cash, 90); assert.equal(damaged.profileColor, 'pink');
});
test('only a pristine starting account can restore unfinished onboarding progress', () => {
  const base = freshV3();
  for (const mutate of [s => { s.game.cash = 999; }, s => { s.game.stage = 'broken'; }, s => { s.game.holdings.toy = 1; }, s => { s.game.prices.toy = 11; }, s => { s.game.boardSlots = []; }, s => { s.game.predictions.toy = 'up'; }, s => { s.visited = ['0:toy']; }]) {
    const s = JSON.parse(JSON.stringify(base)); s.name = '친구'; s.onboardingStep = 3; s.profileColor = 'blue'; mutate(s);
    const restored = restore(s);
    assert.equal(restored.game.stage, 'onboard'); assert.equal(restored.game.cash, 100);
    assert.equal(restored.onboardingStep, 0); assert.equal(restored.name, ''); assert.equal(restored.profileColor, 'pink');
  }
});
test('v3 starts with news, blocks early trading, and never invents a prediction or discovery', () => {
  let s = start();
  assert.equal(s.name, '모모 친구');
  assert.equal(s.game.stage, 'news');
  assert.equal(trade(s, 'icecream'), s);
  assert.equal(s.discoveries.length, 0);
  s = reduce(s, { type: 'READ_NEWS' });
  s = trade(s, 'icecream');
  assert.equal(s.game.cash, 90);
  s = reduce(s, { type: 'HOLD' });
  assert.equal(s.game.stage, 'predict');
  s = reduce(s, { type: 'PREDICT', shopId: 'icecream', value: 'up' });
  s = reduce(s, { type: 'SETTLE', scenario: scenarios[2] });
  assert.equal(s.game.stage, 'result');
  assert.equal(s.game.prices.icecream, 12); // uses the active round, not a caller's future event
  assert.equal(Object.keys(s.game.records[0].predictions).join(','), 'icecream');
  assert.equal(s.discoveries.length, 0);
  assert.equal(reduce(s, { type: 'SETTLE', scenario: scenarios[0] }), s);
  assert.equal(trade(s, 'toy'), s);
  assert.equal(restore(s).game.stage, 'result');
});
test('three-round news-first flow restores every stage, pays dividends once, and links prior thoughts', () => {
  let s = start();
  for (let round = 0; round < 3; round++) {
    assert.equal(s.game.round, round); assert.equal(s.game.stage, 'news');
    assert.equal(restore(s).game.stage, 'news');
    s = reduce(s, { type: 'READ_NEWS' });
    s = reduce(s, { type: 'VISIT', shopId: 'umbrella' });
    s = reduce(s, { type: 'DISCOVERY', shopId: 'umbrella', observation: `장면 ${round}`, reason: `내 생각 ${round}` });
    s = trade(s, 'umbrella');
    if (round === 1) assert.equal(s.game.transactions.at(-1).price, 8);
    assert.equal(restore(s).game.stage, 'choose');
    s = reduce(s, { type: 'HOLD' });
    assert.equal(restore(s).game.stage, 'predict');
    s = reduce(s, { type: 'SETTLE', scenario: scenarios[round] });
    assert.equal(Object.keys(s.game.predictions).length, 0);
    assert.equal(restore(s).game.stage, 'result');
    s = reduce(s, { type: 'RESULT_NEXT' });
    if (s.game.stage === 'dividend') {
      assert.equal(restore(s).game.stage, 'dividend');
      const before = s.game.cash, amount = s.game.records.at(-1).dividends;
      s = reduce(s, { type: 'CLAIM_DIVIDEND' });
      assert.equal(s.game.cash, before + amount);
      assert.equal(reduce(s, { type: 'CLAIM_DIVIDEND' }), s);
    }
    assert.equal(s.game.stage, 'reflect'); assert.equal(restore(s).game.stage, 'reflect');
    s = reduce(s, { type: 'FINISH_REFLECTION', answer: `달라진 생각 ${round}`, nextPlan: '다른 가게 살펴보기', level: 'beginner', totalRounds: 999 });
  }
  assert.equal(s.game.stage, 'wrap');
  assert.equal(s.game.round, 3); assert.equal(s.game.records.length, 3);
  assert.equal(s.discoveries.length, 3); assert.equal(s.visited.length, 3);
  assert.equal(restore(s).game.stage, 'wrap');
  assert.equal(s.discoveries[0].reason, '내 생각 0');
  assert.equal(s.game.records[2].answer, '달라진 생각 2');
  assert.equal(reduce(s, { type: 'FINISH_REFLECTION', answer: '', level: 'beginner', totalRounds: 3 }), s);
});
test('board capacity, stale confirmations, sold slot reuse, and reset preserve account rules', () => {
  let s = reduce(start(), { type: 'READ_NEWS' });
  for (const id of ['icecream', 'umbrella', 'toy', 'bakery']) s = trade(s, id);
  const cash = s.game.cash;
  s = trade(s, 'solar'); assert.equal(s.game.cash, cash);
  const version = s.game.transactions.length;
  s = trade(s, 'icecream');
  const stale = trade(s, 'toy', 'buy', version);
  assert.equal(stale.game.cash, s.game.cash);
  s = trade(s, 'icecream', 'sell'); s = trade(s, 'icecream', 'sell');
  s = trade(s, 'solar'); assert.equal(s.game.holdings.solar, 1);
  assert.equal(s.game.boardSlots.filter(Boolean).length, 4);
  const reset = reduce(s, { type: 'RESET' });
  assert.equal(reset.game.cash, 100); assert.equal(reset.game.stage, 'onboard');
  assert.equal(reset.discoveries.length, 0);
});
test('v3 rejects damaged accounts and malformed memories and never imports older version saves', () => {
  assert.equal(restoreV3('{broken').game.stage, 'onboard');
  let s = start();
  assert.equal(restore({ ...s, game: { ...s.game, cash: -1 } }).game.stage, 'onboard');
  assert.equal(restore({ ...s, visited: ['9:icecream'] }).game.stage, 'onboard');
  assert.equal(restore({ ...s, discoveries: [{ round: 0, shopId: 'fake', observation: '', reason: '' }] }).game.stage, 'onboard');
  const d = { round: 0, shopId: 'toy', observation: '본 것', reason: '내 생각' };
  assert.equal(restore({ ...s, discoveries: [d, d] }).game.stage, 'onboard');
  assert.equal(restore({ ...s, discoveries: [{ ...d, round: 2 }] }).game.stage, 'onboard');
  const data = new Map([['account', 'legacy'], ['ver1:account', 'one'], ['ver2:account', 'two']]);
  const context = { exports: {}, window: { location: { pathname: '/ver3' } }, localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/appVersion.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
  assert.equal(context.exports.getAppVersion('/ver3/scene'), 'ver3');
  assert.equal(context.exports.getAppVersion('/ver30'), 'ver2');
  assert.equal(context.exports.readVersionedSave('account'), null);
  assert.equal(data.get('ver1:account'), 'one'); assert.equal(data.get('ver2:account'), 'two');
});

test('learning trace connects real clues, thoughts and trades to the settled day after later trading and reload', () => {
  let s = reduce(start(), { type: 'READ_NEWS' });
  s = reduce(s, { type: 'DISCOVERY', shopId: 'icecream', observation: '부채를 든 손님', reason: '더워서 손님이 늘 것 같아' });
  s = trade(s, 'icecream'); s = trade(s, 'icecream'); s = trade(s, 'icecream', 'sell');
  s = reduce(s, { type: 'HOLD' });
  s = reduce(s, { type: 'PREDICT', shopId: 'icecream', value: 'up' });
  assert.equal(learningTrace(s, 0, 'icecream').after, undefined);
  s = reduce(s, { type: 'SETTLE', scenario: scenarios[0] });
  const trace = learningTrace(s, 0, 'icecream');
  assert.equal(trace.observation, '부채를 든 손님');
  assert.equal(trace.reason, '더워서 손님이 늘 것 같아');
  assert.equal(trace.choice, '2주 구매 · 1주 판매');
  assert.equal(trace.holding, 1); assert.equal(trace.before, 10); assert.equal(trace.after, 12);
  assert.equal(trace.prediction, 'up');
  s = reduce(s, { type: 'RESULT_NEXT' });
  s = reduce(s, { type: 'FINISH_REFLECTION', answer: '단서와 결과를 비교했어', level: 'beginner', totalRounds: 3 });
  s = reduce(s, { type: 'READ_NEWS' }); s = trade(s, 'icecream', 'sell');
  assert.equal(s.game.holdings.icecream, 0);
  assert.deepEqual(learningTrace(restore(s), 0, 'icecream'), trace);
  assert.ok(learningShopIds(s, 0).includes('icecream'));
  assert.ok(learningShopIds(s, 1).includes('icecream')); // sold-out shops still have a choice to review
});

test('observing without investment never invents clues, reasons or predictions', () => {
  let s = reduce(start(), { type: 'READ_NEWS' });
  const before = JSON.stringify(s);
  let trace = learningTrace(s, 0, 'umbrella');
  assert.equal(trace.observation, ''); assert.equal(trace.reason, '');
  assert.equal(trace.prediction, undefined); assert.equal(trace.after, undefined);
  assert.equal(trace.holding, 0); assert.equal(learningShopIds(s, 0).length, 0);
  assert.equal(JSON.stringify(s), before);
  s = reduce(s, { type: 'HOLD' }); s = reduce(s, { type: 'SETTLE', scenario: scenarios[0] });
  trace = learningTrace(restore(s), 0, 'umbrella');
  assert.equal(trace.choice, '오늘 이 가게의 주식은 사지 않았어.');
  assert.equal(trace.before, 10); assert.equal(trace.after, 8);
  assert.equal(trace.reason, ''); assert.equal(trace.prediction, undefined);
});

test('carried holdings are distinct from purchases and blank notes do not create album entries', () => {
  let s = reduce(start(), { type: 'READ_NEWS' }); s = trade(s, 'toy');
  s = reduce(s, { type: 'HOLD' }); s = reduce(s, { type: 'SETTLE', scenario: scenarios[0] });
  s = reduce(s, { type: 'RESULT_NEXT' });
  s = reduce(s, { type: 'FINISH_REFLECTION', answer: '', level: 'beginner', totalRounds: 3 });
  s = reduce(s, { type: 'READ_NEWS' });
  s = reduce(s, { type: 'DISCOVERY', shopId: 'umbrella', observation: '', reason: '' });
  assert.equal(learningShopIds(s, 1).join(','), 'toy');
  assert.equal(learningTrace(s, 1, 'toy').choice, '오늘 거래 없이 가지고 있던 주식을 유지했어.');
  assert.equal(learningTrace(s, 1, 'toy').holding, 1);
});
