const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const scenarios = require('../shared/scenarios.json');
const companies = require('../shared/companies.json');
const modules = new Map();
function load(name) {
  const key = name.replace('./', '');
  if (modules.has(key)) return modules.get(key);
  const context = { exports: {}, require: id => id.endsWith('.json') ? require('../shared/' + id.split('/').pop()) : load(id) };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(`src/${key}.ts`, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText, context);
  modules.set(key, context.exports);
  return context.exports;
}
const { createSession, townReducer: reduce, SHOPS, portfolioValue } = load('townGame');
const { restoreSession } = load('sessionStorage');
const { filterCompanies, marketChange, companyHistory } = load('market');
const save = state => JSON.stringify({ version: 1, state });
const start = () => reduce(createSession(), { type: 'START', level: 'beginner' });
const buy = (state, shopId, extra = {}) => reduce(state, { type: 'TRADE', shopId, action: 'buy', ...extra });

test('all six market companies have complete deterministic scenarios', () => {
  assert.equal(new Set(companies.map(c => c.id)).size, 6);
  for (const scenario of scenarios) {
    assert.deepEqual(Object.keys(scenario.changes).sort(), companies.map(c => c.id).sort());
    for (const company of companies) {
      assert.ok(Number.isInteger(scenario.changes[company.id]));
      assert.ok(Number.isInteger(scenario.dividends[company.id]));
      assert.equal(typeof scenario.reasons[company.id], 'string');
    }
  }
});

test('a four-slot account holds a subset of the six-company market and frees sold slots', () => {
  let state = start();
  for (const id of ['icecream', 'umbrella', 'toy', 'bakery']) state = buy(state, id);
  assert.equal(state.cash, 60);
  assert.equal(state.boardSlots.filter(Boolean).length, 4);
  const rejected = buy(state, 'solar');
  assert.equal(rejected.holdings.solar, 0);
  assert.equal(rejected.cash, 60);
  assert.equal(rejected.transactions.length, 4);
  assert.match(rejected.notice, /네 자리/);
  state = buy(state, 'icecream');
  assert.equal(state.holdings.icecream, 2); // Existing companies need no additional slot.
  assert.equal(state.boardSlots.filter(Boolean).length, 4);
  state = reduce(state, { type: 'TRADE', shopId: 'bakery', action: 'sell' });
  assert.equal(state.boardSlots.includes('bakery'), false);
  state = buy(state, 'solar', { source: 'hardware' });
  assert.equal(state.boardSlots[3], 'solar');
  assert.equal(state.transactions[state.transactions.length - 1].source, 'hardware');
  assert.equal(state.cash + portfolioValue(state.holdings, state.prices), 100);
});

test('stale trade confirmations cannot modify a changed account', () => {
  const state = start();
  const changed = buy(state, 'toy', { source: 'hardware' });
  const rejected = buy(changed, 'solar', { expectedVersion: 0 });
  assert.equal(rejected.cash, changed.cash);
  assert.equal(rejected.holdings.solar, 0);
  assert.equal(rejected.transactions.length, 1);
  assert.match(rejected.notice, /계좌 상태/);
});

test('saved accounts and each stage restore without replaying trades or dividend payments', () => {
  let state = buy(start(), 'umbrella');
  for (let round = 0; round < 3; round++) {
    for (const current of [state, reduce(state, { type: 'HOLD' })]) assert.deepEqual(JSON.parse(save(restoreSession(save(current)))), JSON.parse(save({ ...current, notice: '' })));
    state = reduce(state, { type: 'HOLD' });
    state = reduce(state, { type: 'PREDICT_START' });
    for (const company of SHOPS) state = reduce(state, { type: 'PREDICT', shopId: company.id, value: 'up' });
    const predicted = restoreSession(save(state));
    assert.equal(Object.keys(predicted.predictions).length, 6);
    state = reduce(predicted, { type: 'SETTLE', scenario: scenarios[round] });
    assert.equal(restoreSession(save(state)).records.length, round + 1);
    state = reduce(state, { type: 'RESULT_NEXT' });
    if (state.stage === 'dividend') {
      const before = state.cash;
      state = reduce(restoreSession(save(state)), { type: 'CLAIM_DIVIDEND' });
      assert.equal(state.cash, before + state.records[round].dividends);
      const afterReload = restoreSession(save(state));
      assert.equal(reduce(afterReload, { type: 'CLAIM_DIVIDEND' }).cash, state.cash);
    }
    state = reduce(state, { type: 'FINISH_REFLECTION', answer: '소식과 기업을 함께 생각했어요', nextPlan: '다른 기업도 살펴볼래요', level: 'explorer', totalRounds: 3 });
  }
  const restored = restoreSession(save(state));
  assert.equal(restored.stage, 'wrap');
  assert.equal(restored.records.length, 3);
  assert.equal(restored.transactions.length, 1);
  assert.equal(restored.records[0].nextPlan, '다른 기업도 살펴볼래요');
});

test('invalid and incompatible saves safely fall back to a new session', () => {
  for (const raw of [null, '{', JSON.stringify({ version: 2, state: start() }), save({ ...start(), cash: -1 }), save({ ...start(), prices: { icecream: 10 } }), save({ ...start(), round: 8 }), save({ ...start(), boardSlots: ['solar', null, null, null] }), save({ ...start(), predictions: { bogus: 'up' } }), save({ ...start(), records: [{ round: 99 }] })]) assert.equal(restoreSession(raw).stage, 'onboard');
});

test('market search and sector filters combine, and price history exposes only settled rounds', () => {
  assert.equal(filterCompanies('', 'all').length, 6);
  assert.equal(filterCompanies('', 'food').length, 2);
  assert.equal(filterCompanies('햇빛', 'energy')[0].id, 'solar');
  assert.equal(filterCompanies('빵', 'energy').length, 0);
  assert.equal(filterCompanies('   ', 'all').length, 6);
  assert.equal(marketChange(start(), 'solar'), null);
  assert.equal(JSON.stringify(companyHistory(start(), 'solar')), '[10]');
});

test('observation advances a published story without inventing predictions and restores safely', () => {
  const state = buy(start(), 'umbrella');
  assert.equal(reduce(state, { type: 'OBSERVE_MARKET', scenario: scenarios[0] }).stage, 'choose');
  let observed = reduce(reduce(state, { type: 'HOLD' }), { type: 'OBSERVE_MARKET', scenario: scenarios[0] });
  assert.equal(observed.stage, 'result');
  assert.equal(observed.records[0].mode, 'observe');
  assert.equal(Object.keys(observed.records[0].predictions).length, 0);
  assert.equal(observed.records[0].correct, 0);
  assert.equal(observed.cash, state.cash);
  assert.equal(restoreSession(save(observed)).stage, 'result');
  assert.equal(reduce(observed, { type: 'OBSERVE_MARKET', scenario: scenarios[0] }).records.length, 1);
  observed = reduce(observed, { type: 'RESULT_NEXT' });
  assert.equal(restoreSession(save(observed)).stage, 'reflect');
  observed = reduce(observed, { type: 'FINISH_REFLECTION', answer: '', level: 'beginner', totalRounds: 3 });
  assert.equal(restoreSession(save(observed)).stage, 'choose');
  const corrupted = { ...observed, records: [{ ...observed.records[0], mode: 'unknown' }] };
  assert.equal(restoreSession(save(corrupted)).stage, 'onboard');
  const fakeLegacy = { ...observed, records: [{ ...observed.records[0], mode: undefined }] };
  assert.equal(restoreSession(save(fakeLegacy)).stage, 'onboard');
});

test('shop activities have explicit local outcomes for every shop and weather, independent of account money', () => {
  const { SHOP_PLAY, playOutcome } = load('shopPlay');
  for (const shop of SHOPS) {
    const account = start(), before = JSON.stringify(account);
    for (const action of ['serve', 'make']) for (const weather of ['sun', 'rain']) {
      const outcome = playOutcome(shop.id, action, weather);
      assert.ok(Number.isSafeInteger(outcome.coins) && outcome.coins >= 0);
      assert.ok(Number.isSafeInteger(outcome.visitors) && outcome.visitors >= 0);
      assert.ok(outcome.line.length > 0 && outcome.discovery.length > 0);
      assert.equal(JSON.stringify(account), before);
    }
    assert.ok(SHOP_PLAY[shop.id].sourceHint && SHOP_PLAY[shop.id].workHint);
  }
  assert.ok(playOutcome('bicycle', 'serve', 'sun').visitors > playOutcome('bicycle', 'serve', 'rain').visitors);
  assert.ok(playOutcome('bicycle', 'make', 'rain').coins > playOutcome('bicycle', 'make', 'sun').coins);
  assert.ok(playOutcome('umbrella', 'serve', 'rain').visitors > playOutcome('umbrella', 'serve', 'sun').visitors);
  assert.equal(playOutcome('bakery', 'make', 'sun').coins, 0);
});
