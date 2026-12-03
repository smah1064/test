'use strict';

// The send panel's «الخامة اللي رايحة معاها» (public/js/admin-warehouse-send.js; picture ni-w1a, proposal 1) and the
// slip for several orders in «المخزن» → «الورش» (public/js/admin-warehouse-ws.js; picture ni-w1b): the pure helpers.
// What goes on the slip (typed, else what the shelf has; lines with none left out; a number that can't be read), the
// totals, the lines short at the place; a return's row per order; and the block's words.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const window = {};
const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
vm.runInNewContext(read('admin-warehouse.js'), ctx);
vm.runInNewContext(read('admin-warehouse-ws.js'), ctx);
vm.runInNewContext(read('admin-warehouse-send.js'), ctx);
const S = window.AdminWarehouseSend.helpers;
const W = window.AdminWarehouseWs.helpers;
const qtyOf = window.AdminWarehouse.helpers.qtyOf;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-warehouse.js', 'i18n-admin-warehouse-ws.js', 'i18n-admin-warehouse-send.js']) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();

// The picture's two jobs: POD-1409 (black M × 5, all on the shelf) and POD-1412 (white L × 8, only 2 at Main).
const DATA = {
  canHand: true, place: 'main', jobs: [
    { itemId: 'i1', orderNo: 'POD-1409', lines: [{ materialId: 'tee', variantId: 'black|M', need: 5, shelf: 40, reserved: 5, onSlip: 5 }] },
    { itemId: 'i2', orderNo: 'POD-1412', lines: [{ materialId: 'tee', variantId: 'white|L', need: 8, shelf: 2, reserved: 2, onSlip: 2, short: 6, elsewhere: [{ placeId: 'nasr', free: 20 }] }] },
  ],
};

test('loads without a page: the helpers only', () => {
  assert.deepStrictEqual(Object.keys(window.AdminWarehouseSend), ['helpers']);
});

test('the slip\'s lines: by default what the shelf has, as typed after; none left out; each with its order', () => {
  assert.deepStrictEqual(plain(S.slipLines(DATA, {}, qtyOf)), { lines: [{ itemId: 'i1', materialId: 'tee', variantId: 'black|M', qty: 5 }, { itemId: 'i2', materialId: 'tee', variantId: 'white|L', qty: 2 }] });
  assert.deepStrictEqual(plain(S.totals(DATA, {}, qtyOf)), { need: 13, on: 7, lines: 2 }, 'the picture: 13 needed, 7 on the slip');
  const line2 = S.allLines(DATA)[1];
  assert.strictEqual(line2.orderNo, 'POD-1412');
  // Typed in Arabic digits, and a line set to none.
  const typed = { [S.keyOf(S.allLines(DATA)[0])]: '٤', [S.keyOf(line2)]: '0' };
  assert.deepStrictEqual(plain(S.slipLines(DATA, typed, qtyOf)), { lines: [{ itemId: 'i1', materialId: 'tee', variantId: 'black|M', qty: 4 }] });
  assert.deepStrictEqual(plain(S.totals(DATA, typed, qtyOf)), { need: 13, on: 4, lines: 2 });
  // Emptied: nothing for that line.
  assert.deepStrictEqual(plain(S.slipLines(DATA, { [S.keyOf(line2)]: ' ' }, qtyOf)).lines.map((l) => l.itemId), ['i1']);
  // A number that can't be read: said, with its line.
  const bad = S.slipLines(DATA, { [S.keyOf(line2)]: 'x' }, qtyOf);
  assert.strictEqual(bad.error, 'badQty');
  assert.strictEqual(bad.line.orderNo, 'POD-1412');
  // Nothing to hand over.
  assert.deepStrictEqual(plain(S.slipLines({ jobs: [] }, {}, qtyOf)), { lines: [] });
});

test('short at the place: the lines typed under what they need, with where else it is free', () => {
  const short = S.shortLines(DATA, {}, qtyOf);
  assert.deepStrictEqual(short.map((l) => [l.orderNo, l.missing, l.elsewhere.map((e) => e.placeId)]), [['POD-1412', 6, ['nasr']]]);
  assert.deepStrictEqual(S.shortLines(DATA, { [S.keyOf(S.allLines(DATA)[1])]: '8' }, qtyOf), [], 'all on the slip');
});

test('a return on a slip for several orders: a row per order, each sent with its order', () => {
  const lines = [{ itemId: 'i1', orderNo: 'POD-1409', materialId: 'tee', variantId: 'white|M', qty: 5, left: 5 }, { itemId: 'i2', orderNo: 'POD-1412', materialId: 'tee', variantId: 'white|M', qty: 3, left: 3 }];
  assert.notStrictEqual(W.rowKey(lines[0]), W.rowKey(lines[1]), 'the same piece for two orders: two rows');
  assert.strictEqual(W.rowKey({ materialId: 'tee', variantId: 'white|M' }), W.keyOf('tee', 'white|M'), 'a slip for one job: as before');
  const typed = { [W.rowKey(lines[0])]: { good: '5' }, [W.rowKey(lines[1])]: { good: '2', missing: '1' } };
  assert.deepStrictEqual(plain(W.cleanBack(lines, typed, qtyOf)).lines.map((l) => [l.itemId, l.good, l.missing]), [['i1', 5, 0], ['i2', 2, 1]]);
  assert.deepStrictEqual(plain(W.backTotals(lines, typed, qtyOf)), { sent: 8, out: 8, good: 7, spoiled: 0, missing: 1, unused: 0, gap: 1, bad: false });
  assert.strictEqual(W.cleanBack(lines, { [W.rowKey(lines[1])]: { good: '4' } }, qtyOf).error, 'tooMany', 'never more than is out for that order');
});

test('the block\'s words: both languages, the same {names}, the picture\'s words, and printers & workshops named right', () => {
  const keys = Object.keys(WORDS).filter((x) => x.startsWith('wh.sd.') || x === 'wh.ws.orders');
  assert.ok(keys.length >= 25, keys.length);
  for (const key of keys) {
    const [en, ar] = WORDS[key];
    assert.ok(en && ar, key);
    const names = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    assert.strictEqual(names(en), names(ar), key);
    assert.ok(!/مورد/.test(ar) && !/supplier/i.test(en), `${key}: a printer or workshop is never a supplier`);
    assert.ok(!/"/.test(en), `${key}: English quotes with “…”`);
  }
  assert.deepStrictEqual(plain(WORDS['wh.sd.title']), ['The blanks going with it', 'الخامة اللي رايحة معاها']);
  assert.deepStrictEqual(plain(WORDS['wh.sd.tick']), ['Hand the blanks over with the send, on one slip', 'سلّم الخامة مع الإرسال، على إيصال واحد']);
  assert.deepStrictEqual(plain(WORDS['wh.sd.col.on']), ['On the slip', 'على الإيصال']);
});
