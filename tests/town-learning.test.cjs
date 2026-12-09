const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const requireLocal = name => {
    if (!name.startsWith('.')) return require(name);
    const target = path.resolve(path.dirname(file), name);
    if (name.endsWith('.json')) return require(target);
    return load(fs.existsSync(target + '.ts') ? target + '.ts' : target + '.tsx');
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX } }).outputText, { exports, require: requireLocal });
  return exports;
}
const { freshV3, reduceV3: reduce, restoreV3, learningTrace, learningShopIds } = load('src/townV3.ts');
const { mapShopState, coachMessage, tutorConcept, shopHistoryRounds } = load('src/townLearning.ts');
const LearningTrace = load('src/components/LearningTrace.tsx').default;
const Compare = load('src/components/ClueCompareV3.tsx').default;
const TownMap = load('src/components/TownMapV3.tsx').default;
const scenarios = require('../shared/scenarios.json');
const restore = s => restoreV3(JSON.stringify({ version: 1, state: s }));
const start = () => reduce(reduce(freshV3(), { type: 'WELCOME', name: '마을 친구' }), { type: 'READ_NEWS' });
const buy = (s, shopId, quantity = 1, action = 'buy', expectedVersion = s.game.transactions.length) => reduce(s, { type: 'TRADE_QUANTITY', shopId, quantity, action, expectedVersion });
const settle = s => reduce(reduce(s, { type: 'HOLD' }), { type: 'SETTLE', scenario: scenarios[s.game.round] });
const reflect = s => {
  s = reduce(s, { type: 'RESULT_NEXT' });
  return s.game.stage === 'dividend' ? reduce(s, { type: 'CLAIM_DIVIDEND' }) : s;
};
const nextDay = s => reduce(reduce(s, { type: 'FINISH_REFLECTION', answer: '', level: 'beginner', totalRounds: 3 }), { type: 'READ_NEWS' });

test('the guided map shares the real town but exposes no actions before entering', () => {
  const journey = freshV3(), before = JSON.stringify(journey);
  const preview = renderToStaticMarkup(React.createElement(TownMap, { journey, selected: null, onSelect() {}, preview: true }));
  const active = renderToStaticMarkup(React.createElement(TownMap, { journey: start(), selected: null, onSelect() {} }));
  assert.ok(preview.includes('v3-map-preview'));
  assert.equal((preview.match(/<button/g) || []).length, 0);
  assert.equal((active.match(/<button/g) || []).length, 6);
  assert.equal(preview.match(/src="([^"]+)"/)[1], active.match(/src="([^"]+)"/)[1]);
  assert.equal(JSON.stringify(journey), before);
});

test('quantity trades are atomic, conserve money, retain one-share transaction format and reject stale confirmations', () => {
  let s = buy(start(), 'icecream', 3);
  assert.equal(s.game.cash, 70); assert.equal(s.game.holdings.icecream, 3);
  assert.equal(s.game.transactions.length, 3); assert.equal(restore(s).game.transactions.length, 3);
  for (const quantity of [0, -1, 1.5, NaN, Infinity, 1001, 8]) {
    const rejected = buy(s, 'icecream', quantity);
    assert.equal(rejected.game.cash, 70); assert.equal(rejected.game.transactions.length, 3);
  }
  const stale = buy(s, 'toy', 1, 'buy', 0);
  assert.equal(stale.game.cash, 70); assert.equal(stale.game.holdings.toy, 0);
  const oversell = buy(s, 'icecream', 4, 'sell');
  assert.equal(oversell.game.cash, 70); assert.equal(oversell.game.transactions.length, 3);
  s = buy(s, 'icecream', 3, 'sell');
  assert.equal(s.game.cash, 100); assert.equal(s.game.holdings.icecream, 0);
  assert.ok(learningShopIds(s, 0).includes('icecream'));
  for (const id of ['icecream', 'umbrella', 'toy', 'bakery']) s = buy(s, id);
  const full = buy(s, 'solar', 2);
  assert.equal(full.game.cash, s.game.cash); assert.equal(full.game.holdings.solar, 0);
  const settled = settle(s);
  assert.equal(buy(settled, 'icecream'), settled); // settled account cannot trade
});

test('wait is an explicit optional choice and never manufactures evidence or a prediction', () => {
  let s = reduce(start(), { type: 'WAIT', shopId: 'umbrella' });
  assert.equal(s.game.cash, 100); assert.equal(s.game.transactions.length, 0);
  assert.equal(s.discoveries.length, 0); assert.equal(Object.keys(s.game.predictions).length, 0);
  assert.equal(s.waits.join(','), '0:umbrella');
  assert.equal(reduce(s, { type: 'WAIT', shopId: 'umbrella' }), s);
  s = settle(s);
  const trace = learningTrace(restore(s), 0, 'umbrella');
  assert.equal(trace.choice, '이번에는 기다리기로 했어.'); assert.equal(trace.holding, 0);
  assert.equal(trace.observation, ''); assert.equal(trace.reason, '');
  assert.equal(trace.prediction, undefined); assert.equal(trace.reflection, undefined);
});

test('all six shop reflections support same, changed and unsure with text optional and no inferred round-wide reflection', () => {
  let s = reflect(settle(start()));
  const ids = ['icecream', 'umbrella', 'toy', 'bakery', 'bicycle', 'solar'];
  assert.equal(reduce(s, { type: 'SAVE_SHOP_REFLECTION', shopId: 'icecream', stance: null, answer: '  ' }), s);
  for (let i = 0; i < ids.length; i++) s = reduce(s, { type: 'SAVE_SHOP_REFLECTION', shopId: ids[i], stance: ['same', 'changed', 'unsure'][i % 3], answer: i % 2 ? '새 단서를 다시 보고 싶어' : '' });
  assert.equal(s.reflections.length, 6); assert.equal(restore(s).reflections.length, 6);
  assert.equal(learningTrace(s, 0, 'toy').reflection.stance, 'unsure');
  s = reduce(s, { type: 'SAVE_SHOP_REFLECTION', shopId: 'toy', stance: null, answer: '생각만 글로 남길게' });
  assert.equal(s.reflections.length, 6);
  const old = JSON.stringify(learningTrace(s, 0, 'toy'));
  s = nextDay(s); s = buy(s, 'toy', 2);
  assert.equal(JSON.stringify(learningTrace(restore(s), 0, 'toy')), old);
  assert.equal(learningTrace(s, 1, 'toy').reflection, undefined);
  const legacy = reflect(settle(start())); legacy.game.records[0].answer = '예전의 하루 전체 회고';
  assert.equal(learningTrace(restore(legacy), 0, 'icecream').reflection, undefined);
  const skipped = nextDay(reflect(settle(start())));
  assert.equal(skipped.reflections.length, 0); assert.equal(skipped.game.records[0].answer, '');
});

test('old v1 saves restore without the optional extensions and damaged optional memory does not reset an account', () => {
  const s = buy(start(), 'icecream', 2);
  const old = { game: s.game, discoveries: s.discoveries, visited: s.visited, name: s.name };
  const loaded = restore(old);
  assert.equal(loaded.game.cash, 80); assert.equal(loaded.game.holdings.icecream, 2);
  assert.equal(loaded.reflections.length, 0); assert.equal(loaded.waits.length, 0); assert.equal(loaded.historyViewed.length, 0);
  const damaged = restore({ ...s, reflections: [{ round: 2, shopId: 'fake', stance: 'changed', answer: 'bad' }], waits: ['9:toy'], historyViewed: 'bad' });
  assert.equal(damaged.game.cash, 80); assert.equal(damaged.game.stage, 'choose');
  assert.equal(damaged.reflections.length + damaged.waits.length + damaged.historyViewed.length, 0);
});

test('map states prioritize current learning task and never expose the next outcome while exploring', () => {
  let s = start();
  assert.equal(mapShopState(s, 'umbrella').kind, 'clue');
  assert.equal(mapShopState(s, 'umbrella').change, undefined);
  s = reduce(s, { type: 'VISIT', shopId: 'umbrella' });
  assert.equal(mapShopState(s, 'umbrella').kind, 'visited');
  s = reduce(s, { type: 'DISCOVERY', shopId: 'umbrella', observation: '지나가는 손님', reason: '' });
  assert.equal(mapShopState(s, 'umbrella').kind, 'saved');
  s = buy(s, 'icecream'); assert.equal(mapShopState(s, 'icecream').kind, 'traded');
  s = settle(s); assert.equal(mapShopState(s, 'umbrella').kind, 'down');
  assert.equal(mapShopState(s, 'umbrella').change, -2);
  s = reflect(s); assert.equal(mapShopState(s, 'umbrella').kind, 'reflect-ready');
  assert.equal(mapShopState(s, 'solar').kind, 'reflect');
  s = reduce(s, { type: 'SAVE_SHOP_REFLECTION', shopId: 'umbrella', stance: 'unsure', answer: '' });
  assert.equal(mapShopState(s, 'umbrella').kind, 'reflected');
  s = nextDay(s); assert.equal(mapShopState(s, 'umbrella').history, true);
  assert.equal(mapShopState(s, 'umbrella').change, undefined);
  const html = renderToStaticMarkup(React.createElement(TownMap, { journey: s, selected: 'umbrella', onSelect() {} }));
  assert.equal((html.match(/aria-pressed=/g) || []).length, 6);
  assert.match(html, /이전 날 기록 있음/); assert.ok(!html.includes('↑ +3코인'));
});

test('previous-day consultation is recorded only for actual prior experience without suggesting a conclusion', () => {
  let s = reduce(start(), { type: 'VISIT', shopId: 'umbrella' });
  assert.equal(reduce(s, { type: 'VIEW_HISTORY', shopId: 'umbrella' }), s);
  s = nextDay(reflect(settle(s)));
  assert.equal(shopHistoryRounds(s, 'umbrella', 1).join(','), '0');
  assert.equal(shopHistoryRounds(s, 'solar', 1).length, 0);
  assert.equal(s.historyViewed.length, 0);
  s = reduce(s, { type: 'VIEW_HISTORY', shopId: 'umbrella' });
  assert.equal(s.historyViewed.join(','), '1:umbrella');
  assert.equal(restore(s).historyViewed.join(','), '1:umbrella');
  assert.equal(s.discoveries.length, 0); assert.equal(s.reflections.length, 0);
});

test('coach uses only the selected actual prediction and tutor concepts follow an experienced reflection', () => {
  let s = start(); assert.equal(coachMessage(s, 'icecream'), null);
  s = buy(s, 'icecream', 7); assert.equal(coachMessage(s, 'icecream').moment, 'concentrated');
  s = reduce(s, { type: 'OPTIONAL_PREDICTION', shopId: 'icecream', value: 'up' });
  s = reduce(s, { type: 'OPTIONAL_PREDICTION', shopId: 'umbrella', value: 'up' });
  s = settle(s);
  assert.equal(coachMessage(s, 'icecream').moment, 'expected');
  assert.equal(coachMessage(s, 'umbrella').moment, 'unexpected');
  assert.equal(coachMessage(s, 'toy').moment, 'outcome');
  assert.equal(tutorConcept(s, 0), null);
  s = reflect(s); s = reduce(s, { type: 'SAVE_SHOP_REFLECTION', shopId: 'icecream', stance: 'same', answer: '' });
  assert.ok(tutorConcept(s, 0));
  let spread = reflect(settle(buy(buy(start(), 'icecream'), 'toy')));
  spread = reduce(spread, { type: 'SAVE_SHOP_REFLECTION', shopId: 'toy', stance: 'unsure', answer: '' });
  assert.match(tutorConcept(spread, 0).text, /분산 투자/);
});

test('comparison renders prepared scenes separately from saved evidence and no future result or invented reflection', () => {
  let s = start(); s = reduce(s, { type: 'DISCOVERY', shopId: 'icecream', observation: '내가 고른 단서', reason: '나의 실제 생각' });
  let html = renderToStaticMarkup(React.createElement(Compare, { journey: s, ids: ['icecream', 'umbrella'], onToggle() {}, onSelect() {} }));
  assert.match(html, /준비된 이야기/); assert.match(html, /내가 고른 단서/);
  assert.match(html, /아직 저장한 단서가 없어/); assert.match(html, /아직 남긴 생각이 없어/);
  assert.ok(!html.includes('10 → 12')); assert.equal(s.discoveries.length, 1);
  s = reflect(settle(s));
  html = renderToStaticMarkup(React.createElement(LearningTrace, { journey: s, round: 0, shopId: 'umbrella' }));
  for (const text of ['단서를 남기지 않았어', '생각을 남기지 않았어', '예상은 남기지 않았어', '주식은 사지 않았어', '10 → 8', '마을 규칙에 따른 이유', '아직 이 가게의 돌아보기를 남기지 않았어']) assert.ok(html.includes(text), text);
  s = reduce(s, { type: 'SAVE_SHOP_REFLECTION', shopId: 'umbrella', stance: 'unsure', answer: '' });
  html = renderToStaticMarkup(React.createElement(LearningTrace, { journey: s, round: 0, shopId: 'umbrella' }));
  assert.match(html, /아직 잘 모르겠어/); assert.match(html, /글은 남기지 않았어/);
});
