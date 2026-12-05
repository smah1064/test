'use strict';

// #215: «صرف» showed a piece of several sizes × colours as its first line only (public/js/admin-warehouse-out.js
// mainLine). The card's helpers now give all the lines of the stock item it is about (mainLines) and their pieces
// (piecesOf); the browser test is test/e2e/wh-fix-out-lines.e2e.js. WH_OUT_SRC=<file> runs this against another copy.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const window = {};
vm.runInNewContext(fs.readFileSync(process.env.WH_OUT_SRC || path.join(__dirname, '../public/js/admin-warehouse-out.js'), 'utf8'), { window, Intl, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent, parseInt, RegExp });
const H = window.AdminWarehouseOut.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const KIND = { tee: 'blank', film: 'supply', dad: 'ready' };
const kindOf = (id) => KIND[id] || '';

test('#215 a card\'s lines: every size × colour of its blank (not its printing supplies), and their pieces', () => {
  const team = { lines: [
    { materialId: 'film', variantId: '', qty: 0.4 },
    { materialId: 'tee', variantId: 'white|S', qty: 4 }, { materialId: 'tee', variantId: 'white|M', qty: 3 }, { materialId: 'tee', variantId: 'red|XL', qty: 5 },
  ] };
  assert.deepStrictEqual(plain(H.mainLines(team, kindOf)).map((l) => l.variantId), ['white|S', 'white|M', 'red|XL']);
  assert.strictEqual(H.piecesOf(H.mainLines(team, kindOf)), 12);
  assert.strictEqual(H.mainLines({ lines: [{ materialId: 'tee', variantId: 'black|L', qty: 2 }] }, kindOf).length, 1, 'one line: as before');
  // A ready piece's card: the piece's lines.
  assert.deepStrictEqual(plain(H.mainLines({ lines: [], ready: { materialId: 'dad', lines: [{ variantId: 'white|11oz', qty: 1 }, { variantId: 'white|15oz', qty: 2 }] } }, kindOf)).map((l) => [l.materialId, l.variantId]), [['dad', 'white|11oz'], ['dad', 'white|15oz']]);
  // Without quantities (whoever doesn't see them): no number.
  assert.strictEqual(H.piecesOf([{ materialId: 'tee', variantId: 'white|S' }, { materialId: 'tee', variantId: 'white|M' }]), null);
  assert.deepStrictEqual([H.mainLines(null), H.mainLines({ lines: [] })].map((x) => x.length), [0, 0]);
});
