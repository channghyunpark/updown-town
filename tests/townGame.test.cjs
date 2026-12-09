const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync('src/townGame.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText;
const context = { exports: {}, require: require('node:module').createRequire(process.cwd() + '/src/townGame.ts') };
vm.runInNewContext(source, context);
const { SHOPS, START_COINS, BUY_PRICE, emptyHoldings, trade, getResult } = context.exports;

test('purchases and sales conserve value; unavailable trades leave state unchanged', () => {
  let cash = START_COINS;
  let holdings = emptyHoldings();
  assert.equal(trade(cash, holdings, 'umbrella', 'sell'), null);
  for (let i = 0; i < 10; i++) {
    const next = trade(cash, holdings, SHOPS[i % 3].id, 'buy');
    assert.ok(next);
    cash = next.cash; holdings = next.holdings;
    assert.equal(cash + Object.values(holdings).reduce((a, b) => a + b, 0) * BUY_PRICE, START_COINS);
  }
  assert.equal(cash, 0);
  const snapshot = JSON.stringify(holdings);
  assert.equal(trade(cash, holdings, 'toy', 'buy'), null);
  assert.equal(JSON.stringify(holdings), snapshot);
  for (const shop of SHOPS) {
    while (holdings[shop.id] > 0) {
      const next = trade(cash, holdings, shop.id, 'sell');
      cash = next.cash; holdings = next.holdings;
    }
    assert.equal(trade(cash, holdings, shop.id, 'sell'), null);
  }
  assert.equal(cash, START_COINS);
});

test('results never turn unrealized price changes into cash for any affordable allocation', () => {
  for (let icecream = 0; icecream <= 10; icecream++) {
    for (let umbrella = 0; umbrella <= 10 - icecream; umbrella++) {
      for (let toy = 0; toy <= 10 - icecream - umbrella; toy++) {
        const cash = START_COINS - BUY_PRICE * (icecream + umbrella + toy);
        const holdings = { icecream, umbrella, toy };
        const snapshot = JSON.stringify(holdings);
        const result = getResult(cash, holdings);
        assert.equal(result.cash, cash);
        assert.equal(result.shopValue, icecream * 12 + umbrella * 8 + toy * 11);
        assert.equal(result.total, START_COINS + result.change);
        assert.equal(JSON.stringify(holdings), snapshot);
        assert.equal(JSON.stringify(getResult(cash, holdings)), JSON.stringify(result));
      }
    }
  }
});
