'use strict';

// #282 F2: the books' «المخزون» screen counts the whole material (what it shows: every place). Counting it against the
// main warehouse only added the pieces kept at another place a second time, with their money: «٨٢ قطعة», counted 82
// («مظبوط»), became 125 pieces and 1,204 EGP more.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');

function shop() {
  const db = { materials: [{ id: 'mug', name: 'مج سيراميك سادة', unit: 'piece', kind: 'blank' }], stockLots: [], stockMoves: [] };
  stock.addLot(db, { materialId: 'mug', qty: 39, unitCost: 28, date: '2026-12-01', source: 'bill', at: '2026-12-01T10:00:00Z', id: 'l1' });
  stock.addLot(db, { materialId: 'mug', qty: 43, unitCost: 28, date: '2026-12-01', source: 'bill', at: '2026-12-01T10:00:00Z', id: 'l2', placeId: 'shop2' });
  return db;
}
const args = (counted) => ({ materialId: 'mug', counted, date: '2026-12-04', at: '2026-12-04T10:00:00Z', id: 'c1', whole: true });

test('counted as shown (82, every place): nothing changes', () => {
  const db = shop();
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 82);
  assert.strictEqual(stock.countStock(db, args(82)).diff, 0);
  assert.deepStrictEqual(stock.stockOf(db, 'mug'), { qty: 82, value: 2296 });
});

test('a surplus comes in once; a shortage is taken from our warehouse first, then the other places', () => {
  let db = shop();
  assert.strictEqual(stock.countStock(db, args(85)).diff, 3);
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 85);
  db = shop();
  const r = stock.countStock(db, args(30));
  assert.strictEqual(r.diff, -52);
  assert.strictEqual(stock.stockOf(db, 'mug').qty, 30);
  assert.strictEqual(stock.stockOf(db, 'mug', { placeId: 'main' }).qty, 0, 'our warehouse first');
  assert.strictEqual(stock.stockOf(db, 'mug', { placeId: 'shop2' }).qty, 30);
  assert.ok(r.moves.every((m) => !(m.owed > 0)), 'nothing owed');
});

test('the warehouse\'s own counts still count one place', () => {
  const db = shop();
  assert.strictEqual(stock.countStock(db, { materialId: 'mug', counted: 39, date: '2026-12-04', at: '2026-12-04T10:00:00Z', id: 'c2' }).diff, 0);
});

// #282 F3 (W-79): the warehouse's first count is what was there before the books, not a month's waste or profit.
// The books put it on 3300; «الحسابات» and «اليوم» (accounting.report) counted it in «أصناف مخزون هالكة أو ناقصة».
test('the first count (opening) is left out of the report\'s stock losses; a later count is in', () => {
  const accounting = require('../src/accounting');
  const rep = (moves, lots) => accounting.report({ orders: [], costs: {}, expenses: [], settings: {}, jobCharges: [], stockMoves: moves, stockLots: lots, materials: [], recipes: {}, cashMoves: [], from: '2026-12-01', to: '2026-12-31' }).totals.stockLosses;
  const day = '2026-12-03';
  assert.strictEqual(rep([{ kind: 'count', opening: true, cost: 107194, date: day }], [{ source: 'count', opening: true, qty: 10, unitCost: 300, date: day }]), 0);
  assert.strictEqual(rep([{ kind: 'count', cost: 50, date: day }], [{ source: 'count', qty: 1, unitCost: 20, date: day }]), 30);
});
