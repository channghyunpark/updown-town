const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function setup() {
  const data = new Map(), cache = new Map();
  const context = {
    window: { location: { pathname: '/ver2' } },
    localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) },
  };
  function load(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file);
    const exports = {}; cache.set(file, exports);
    const requireLocal = name => {
      if (!name.startsWith('.')) return require(name);
      const resolved = path.resolve(path.dirname(file), name);
      return /\.(json|mjs)$/.test(name) ? require(resolved) : load(resolved + '.ts');
    };
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText, { ...context, exports, require: requireLocal });
    return exports;
  }
  return { data, context, load, ...load('src/restartVersion.ts') };
}

test('each version restarts its own account without deleting other versions or saved story notes', () => {
  for (const version of ['ver1', 'ver2', 'ver3']) {
    const { data, context, load, restartVersion } = setup();
    for (const prefix of ['ver1', 'ver2', 'ver3']) {
      for (const key of ['momo-market-session-v1', 'momo-story-journey-v1', 'momo-story-album-v1', 'town-journey-v1']) data.set(`${prefix}:${key}`, `${prefix} saved ${key}`);
    }
    data.set('unrelated', 'keep this');
    const before = new Map(data);
    assert.equal(restartVersion(version), true);
    context.window.location.pathname = `/${version}`;
    const state = version === 'ver3' ? load('src/townV3.ts').loadV3().game : load('src/sessionStorage.ts').loadSession();
    assert.equal(state.stage, 'onboard'); assert.equal(state.round, 0); assert.equal(state.cash, 100);
    assert.equal(state.transactions.length + state.records.length, 0);
    assert.ok(Object.values(state.holdings).every(value => value === 0));
    if (version === 'ver3') {
      const guide = load('src/townV3.ts').loadV3();
      assert.equal(guide.onboardingStep, 0); assert.equal(guide.name, '');
    } else assert.equal(JSON.parse(data.get(`${version}:momo-story-journey-v1`)).chapter, 0);
    for (const [key, value] of before) {
      const changed = version === 'ver3' ? key === 'ver3:town-journey-v1' : [`${version}:momo-market-session-v1`, `${version}:momo-story-journey-v1`].includes(key);
      if (!changed) assert.equal(data.get(key), value, key);
    }
  }
});
test('restarting writes a fresh save so legacy progress cannot reappear on reload', () => {
  const { data, context, load, restartVersion } = setup();
  const legacy = JSON.stringify({ version: 1, state: { ...load('src/townGame.ts').createSession(), stage: 'choose', cash: 73 } });
  data.set('momo-market-session-v1', legacy);
  data.set('momo-story-journey-v1', JSON.stringify({ version: 'lost-season-v1', chapter: 2, visited: ['2:toy'] }));
  for (const version of ['ver1', 'ver2']) {
    context.window.location.pathname = `/${version}`;
    assert.equal(restartVersion(version), true);
    assert.equal(load('src/sessionStorage.ts').loadSession().stage, 'onboard');
    assert.equal(load('src/sessionStorage.ts').loadSession().cash, 100);
    const story = load('src/appVersion.ts').readVersionedSave('momo-story-journey-v1');
    assert.equal(JSON.parse(story).chapter, 0);
  }
  assert.equal(data.get('momo-market-session-v1'), legacy);
});
test('unavailable storage reports a failed restart instead of claiming saved progress was cleared', () => {
  const { context, restartVersion } = setup();
  context.localStorage.setItem = () => { throw new Error('Storage blocked'); };
  assert.equal(restartVersion('ver3'), false);
  assert.equal(restartVersion('ver2'), false);
});
