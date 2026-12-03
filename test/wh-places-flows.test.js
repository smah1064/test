'use strict';

// «المخزن», phase 2, stage 3: the rules under "every flow at its own place" (src/wh-places.js productionAt and
// orderPlace, src/wh-house.js wasteHeld, src/wh-control.js counts and ready-made pieces, src/wh-receive.js returnPlace).
// One place behaves exactly as before; with two, each place's shelf, waste, counts and ready pieces are its own.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const places = require('../src/wh-places');
const whHouse = require('../src/wh-house');
const whControl = require('../src/wh-control');
const whIn = require('../src/wh-receive');

const AT = '2026-12-17T10:00:00.000Z';
let seq = 0;
const newId = () => `id${++seq}`;
const productOf = () => null;
function fresh() {
  return {
    materials: [{ id: 'carton', name: 'Small carton', unit: 'piece', kind: 'packaging' }],
    stockNotes: [{ id: 'cnt', no: 'CNT-0001', type: 'count', opening: true, status: 'done', at: AT, lines: [{ materialId: 'carton', variantId: '' }] }],
    stockLots: [{ id: 'l1', materialId: 'carton', qty: 30, left: 30, unitCost: 4, date: '2026-12-01', createdAt: AT }],
    stockMoves: [],
    staff: [],
  };
}
const nasrIn = (db, qty) => stock.addLot(db, { materialId: 'carton', qty, unitCost: 5, date: '2026-12-02', source: 'receipt', at: AT, id: newId(), placeId: 'p-nasr' });

test('the production place at a moment: from its log; an order paid before a change stays where it was (W-90 point 2)', () => {
  const db = fresh();
  assert.strictEqual(places.productionAt(db, '2026-12-01T00:00:00Z'), 'main', 'one place, no log: main');
  places.add(db, { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } }, { id: 'nasr', at: AT });
  places.setProduction(db, 'p-nasr', { at: '2026-12-10T12:00:00Z', by: 'OWNER' });
  assert.deepStrictEqual(db.whProductionLog, [{ at: '2026-12-10T12:00:00Z', placeId: 'p-nasr', before: 'main', by: 'OWNER' }]);
  assert.strictEqual(places.productionAt(db, '2026-12-09T23:00:00Z'), 'main');
  assert.strictEqual(places.productionAt(db, '2026-12-10T12:00:00Z'), 'p-nasr');
  assert.strictEqual(places.productionAt(db, null), 'p-nasr', 'no time: today\'s');
  // Paid time first, else when it was placed.
  assert.strictEqual(places.orderPlace(db, { createdAt: '2026-12-09T00:00:00Z', payment: { paidAt: '2026-12-11T00:00:00Z' } }), 'p-nasr');
  assert.strictEqual(places.orderPlace(db, { createdAt: '2026-12-09T00:00:00Z' }), 'main');
  // Back to main, then Nasr City archived: an order of its days goes to today's production place.
  places.setProduction(db, 'main', { at: '2026-12-12T00:00:00Z' });
  places.archive(db, 'p-nasr', { at: '2026-12-12T01:00:00Z' });
  assert.strictEqual(places.orderPlace(db, { createdAt: '2026-12-11T00:00:00Z' }), 'main');
});

test('waste waiting for Management holds its pieces at the place it was reported; `main` by default (#222 per place)', () => {
  const db = fresh();
  db.stockNotes.push({ id: 'w1', no: 'WST-0001', type: 'waste', status: 'waiting', lines: [{ materialId: 'carton', variantId: '', qty: 2 }] });
  db.stockNotes.push({ id: 'w2', no: 'WST-0002', type: 'waste', status: 'waiting', placeId: 'p-nasr', lines: [{ materialId: 'carton', variantId: '', qty: 3 }] });
  const q = (held) => (held.get(whHouse.keyOf('carton', '')) || {}).qty || 0;
  assert.strictEqual(q(whHouse.wasteHeld(db)), 2);
  assert.strictEqual(q(whHouse.wasteHeld(db, 'p-nasr')), 3);
  assert.strictEqual(q(whHouse.wasteHeld(db, ['main', 'p-nasr'])), 5);
  // Asking for more than Nasr City has free: refused there; Main's shelf is another shelf.
  nasrIn(db, 4);
  assert.strictEqual(whHouse.heldCheck(db, [{ materialId: 'carton', variantId: '', qty: 2 }], productOf, null, 'p-nasr').error, 'whWasteHeld');
  assert.strictEqual(whHouse.heldCheck(db, [{ materialId: 'carton', variantId: '', qty: 20 }], productOf), null);
});

test('counts per place (W-88): the same lines, its own week\'s pick and month; Main\'s pick is as before', () => {
  const db = fresh();
  places.add(db, { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } }, { id: 'nasr', at: AT });
  const day = '2026-12-17';
  const mainPick = whControl.spotPick(db, day, productOf);
  assert.deepStrictEqual(whControl.spotPick(db, day, productOf, 'main'), mainPick, 'main by default');
  // A month's count at Main doesn't count for Nasr City, and the same line may be counted at both at once.
  const a = whControl.startCount(db, { kind: 'month', date: day, at: AT, newId, productOf });
  const b = whControl.startCount(db, { kind: 'month', date: day, at: AT, newId, productOf, placeId: 'p-nasr' });
  assert.ok(a.note && b.note && a.note.id !== b.note.id);
  assert.deepStrictEqual([a.note.placeId, b.note.placeId], [undefined, 'p-nasr']);
  assert.strictEqual(whControl.monthCount(db, day).noteId, a.note.id);
  assert.strictEqual(whControl.monthCount(db, day, 'p-nasr').noteId, b.note.id);
  assert.strictEqual(whControl.startCount(db, { kind: 'month', date: day, at: AT, newId, productOf, placeId: 'p-nasr' }).note.id, b.note.id, 'one at a time per place');
  // Nasr City holds nothing: counted 1 is a surplus there, Main untouched.
  nasrIn(db, 0.001);
  const r = whControl.saveCount(db, b.note, { lines: [{ materialId: 'carton', variantId: '', counted: 1 }], date: day, at: AT, newId });
  assert.ok(!r.error, JSON.stringify(r));
  assert.deepStrictEqual([stock.stockOf(db, 'carton', { placeId: 'p-nasr' }).qty, stock.stockOf(db, 'carton', { placeId: 'main' }).qty], [1, 30]);
});

test('a customer return to a place; a supplier return from the first place that holds enough', () => {
  const db = fresh();
  places.add(db, { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } }, { id: 'nasr', at: AT });
  whControl.applyReturn(db, { order: { number: 'ORD-1' }, item: { id: 'it1' }, lines: [{ materialId: 'carton', variantId: '', qty: 2, to: 'stock', unitCost: 4, account: '5100' }], date: '2026-12-17', at: AT, newId, placeId: 'p-nasr' });
  assert.strictEqual(stock.stockOf(db, 'carton', { placeId: 'p-nasr' }).qty, 2);
  assert.strictEqual(db.stockNotes.slice(-1)[0].placeId, 'p-nasr');
  // Main (the production place) holds 30: it gives first; 31 only Nasr City can't either: the production place.
  assert.strictEqual(whIn.returnPlace(db, 'carton', 'sup', 5), 'main');
  places.setProduction(db, 'p-nasr', { at: AT });
  assert.strictEqual(whIn.returnPlace(db, 'carton', 'sup', 5), 'main', 'Nasr City holds only 2');
  assert.strictEqual(whIn.returnPlace(db, 'carton', 'sup', 2), 'p-nasr');
  assert.strictEqual(whIn.returnPlace(db, 'carton', 'sup', 99), 'p-nasr');
});
