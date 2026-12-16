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
    homePanelOpen: () => false,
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

test('board keeps the peak per lot until cleared and rearmed by an empty reading', () => {
  const S = {started:true, round:1, invRound:1, board:[0,0,0,0], waitForEmpty:new Set(),
    tgt:[0,0,0,0], hold:[1,0,0,0], pred:[2,0,0,0], cur:0};
  const ctx = {S, MAX_FLOORS:5, hwOn:()=>true, isInv:()=>true,
    lotOf:i=>i, lotOwner:k=>k, avail:()=>true, cashLeft:()=>500, render(){}};
  const start = html.indexOf('function clearShopFloors(');
  runInNewContext(html.slice(start, html.indexOf('function shopGuide(',start)),ctx);
  const read = n => ctx.onLots([n,2,0,0]);
  [1,3,1,0,2,6].forEach(read);
  assert.deepEqual(S.tgt,[3,2,0,0]);
  read(4);
  assert.equal(S.tgt[0],4);
  ctx.clearShopFloors(0);
  [4,2,3].forEach(read);
  assert.deepEqual(S.tgt,[0,2,0,0]);
  assert.equal(S.hold[0],1);
  assert.equal(S.pred[0],2);
  read(0);
  read(1);
  assert.equal(S.tgt[0],1);
});

test('joystick leaves the prediction alone while settings are open', () => {
  const context = controls();
  context.homePanelOpen = () => true;
  context.onJoy('U', 'board');
  assert.equal(context.S.pred[0], 0);
});
