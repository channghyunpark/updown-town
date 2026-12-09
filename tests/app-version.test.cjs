const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function setup() {
  const data = new Map([['account', 'legacy save']]);
  const context = { exports: {}, window: { location: { pathname: '/ver1' } }, localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/appVersion.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, context);
  return { context, data, ...context.exports };
}
test('version routes have exact boundaries and root defaults to current UI', () => {
  const { getAppVersion } = setup();
  for (const route of ['/ver1', '/ver1/', '/ver1/scene']) assert.equal(getAppVersion(route), 'ver1');
  for (const route of ['/', '/ver2', '/ver2/', '/ver10', '/unrelated']) assert.equal(getAppVersion(route), 'ver2');
});
test('legacy saves copy once into each version and writes remain isolated', () => {
  const { context, data, readVersionedSave, versionedKey } = setup();
  assert.equal(readVersionedSave('account'), 'legacy save');
  data.set(versionedKey('account'), 'ver1 progress');
  context.window.location.pathname = '/ver2';
  assert.equal(readVersionedSave('account'), 'legacy save');
  data.set(versionedKey('account'), 'ver2 progress');
  context.window.location.pathname = '/ver1';
  assert.equal(readVersionedSave('account'), 'ver1 progress');
  assert.equal(data.get('ver2:account'), 'ver2 progress');
  assert.equal(data.get('account'), 'legacy save');
});
test('HTML sets the default UI while explicit version URLs take precedence', () => {
  const { context, getAppVersion } = setup();
  context.document = { documentElement: { dataset: { appVersion: 'ver1' } } };
  assert.equal(getAppVersion('/'), 'ver1');
  assert.equal(getAppVersion('/ver2'), 'ver2');
  context.document.documentElement.dataset.appVersion = 'ver2';
  assert.equal(getAppVersion('/'), 'ver2');
  assert.equal(getAppVersion('/ver1'), 'ver1');
  context.document.documentElement.dataset.appVersion = 'invalid';
  assert.equal(getAppVersion('/'), 'ver2');
});
