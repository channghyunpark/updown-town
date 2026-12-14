const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

// Exercise the demo's actual input handlers without a browser or USB board.
const html = readFileSync(join(__dirname, '../Up-Down-Town_Fidelity-03.html'), 'utf8');
const start = html.indexOf('function pickPrediction(');
const end = html.indexOf('function onSW()', start);
assert.ok(start >= 0 && end > start, 'the town input handlers are present');
const handlers = html.slice(start, end);

function controls() {
  const context = {
    S: { rptOpen: false, cur: 0, pred: [0, 0, 0, 0], field: 'floors' },
    window: {},
    hwOn: () => true,
    isInv: () => true,
    voiceAvailable: () => false,
    lotOf: () => 0,
    render() {},
  };
  const boardVoice = html.match(/function boardVoiceAvailable\(\)\{[^\n]+\}/)?.[0];
  assert.ok(boardVoice);
  runInNewContext(`${boardVoice}\n${handlers}`, context);
  return context;
}

test('holding the board joystick keeps its prediction selected across repeated input', () => {
  const context = controls();
  // Ask Momo can be visible after a light alert while Up still selects a prediction.
  context.voiceAvailable = () => true;
  const { S, onJoy } = context;
  for (const direction of ['U', 'U', 'U']) {
    onJoy(direction, 'board');
    assert.equal(S.pred[0], 1);
  }
  for (const direction of ['D', 'D', 'D']) {
    onJoy(direction, 'board');
    assert.equal(S.pred[0], 2);
  }
  onJoy('U', 'board');
  assert.equal(S.pred[0], 1);
});

test('tapping a selected prediction clears it so the player can watch without guessing', () => {
  const { S, pickPrediction } = controls();
  pickPrediction(0, 1);
  assert.equal(S.pred[0], 1);
  pickPrediction(0, 1);
  assert.equal(S.pred[0], 0);
  pickPrediction(0, 2);
  assert.equal(S.pred[0], 2);
  pickPrediction(0, 2);
  assert.equal(S.pred[0], 0);
});
