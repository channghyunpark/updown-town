const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/townEntry.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: exportsObject });
const { townEntryCamera } = exportsObject;
const coordinates = transform => transform.match(/-?\d+(?:\.\d+)?/g).map(Number);

test('town camera starts at the visible map, covers portrait and landscape screens, and moves further into the town', () => {
  for (const viewport of [{ width: 320, height: 740 }, { width: 390, height: 844 }, { width: 1440, height: 1100 }, { width: 1920, height: 1080 }]) {
    for (const origin of [{ left: 14, top: 190, width: 362, height: 295 }, { left: 40, top: 220, width: 927, height: 560 }, { left: 14, top: -80, width: 292, height: 265 }]) {
      const camera = townEntryCamera(origin, viewport);
      assert.ok(camera);
      assert.equal(coordinates(camera.start).join(','), [origin.left, origin.top, 1].join(','));
      for (const frame of [camera.approach, camera.inside]) {
        const [left, top, scale] = coordinates(frame);
        assert.ok(left <= 0 && top <= 0);
        assert.ok(left + origin.width * scale >= viewport.width);
        assert.ok(top + origin.height * scale >= viewport.height);
        assert.ok(Math.abs(left + origin.width * scale / 2 - viewport.width / 2) < .0001);
        assert.ok(Math.abs(top + origin.height * scale / 2 - viewport.height / 2) < .0001);
      }
      assert.ok(coordinates(camera.inside)[2] > coordinates(camera.approach)[2]);
    }
  }
});
test('unmeasurable map geometry requests an immediate transition instead of an invalid camera', () => {
  const origin = { left: 10, top: 20, width: 800, height: 500 }, viewport = { width: 1440, height: 1100 };
  for (const value of [0, -1, NaN, Infinity]) {
    assert.equal(townEntryCamera({ ...origin, width: value }, viewport), null);
    assert.equal(townEntryCamera(origin, { ...viewport, height: value }), null);
  }
  assert.equal(townEntryCamera({ ...origin, top: NaN }, viewport), null);
});
