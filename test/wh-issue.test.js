'use strict';

// «المخزن» stage 2, stock out (src/wh-issue.js; docs/warehouse/how-it-works.md §8; W-37 to W-41): what paid items
// reserve (per size × colour, never a line the workshop brings), the shelf given to the oldest orders first («مستني
// الخامة»), the «to buy» list (bought per order, short, low), issuing an item and the item taking nothing more when done,
// «اتصرف بدون إذن» and its confirmation, bulk issue in the books (Dr 5100 / Cr 1300).
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whOut = require('../src/wh-issue');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const B_M = stock.variantKey('black', 'M');
const W_L = stock.variantKey('white', 'L');
const B_L = stock.variantKey('black', 'L');
let n = 0;
const newId = () => `x${++n}`;
const ARGS = { pieces: 1, sides: 1, atHouse: false };

function shop() {
  const db = { orders: [], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] }, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 100 }, { partyId: 's2', price: 90 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-box', name: 'Box', unit: 'piece', lowAt: 5, suppliers: [{ partyId: 's2', price: 4 }], kind: 'packaging' },
  ] };
  skus.ensure(db, [TEE]);
  const m = db.materials[0];
  // White L is bought per order; black L is brought by the workshop.
  m.variants = wh.savedVariants(db, TEE, [{ id: W_L, mode: 'perOrder' }, { id: B_L, mode: 'house' }]);
  wh.applyOpening(db, [...wh.linesOf(db, m, TEE).map((l) => ({ materialId: 'm-tee', variantId: l.id, counted: l.id === W_M ? 1 : 0 })), { materialId: 'm-box', variantId: '', counted: 10 }], { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const order = (db, no, day, items) => {
  const o = { id: `o${no}`, number: String(no), createdAt: at(day), items: items.map(([color, size], i) => ({ id: `o${no}-i${i}`, productId: 'tee', color: { id: color }, size: { id: size }, status: 'queued' })) };
  db.orders.push(o);
  return o;
};
const openOf = (db) => db.orders.flatMap((o) => o.items.filter((it) => it.status === 'queued').map((it) => ({ order: o, item: it, args: ARGS })));
const rows = (db, res) => db.materials.map((m) => wh.itemRow(db, m, m.productId ? TEE : null, { reserved: res.byMaterial.get(m.id) || {} }));

test('reserved per size × colour, oldest order first; the workshop\'s line holds nothing; the newer order waits for its white M', () => {
  const db = shop();
  order(db, 1002, '2026-12-03', [['white', 'M']]);
  order(db, 1001, '2026-12-02', [['white', 'M'], ['white', 'L'], ['black', 'L']]);
  const res = whOut.reservations(db, openOf(db));
  assert.deepStrictEqual(res.byMaterial.get('m-tee'), { [W_M]: 2, [W_L]: 1 }, 'black L: the workshop brings it');
  assert.deepStrictEqual(res.items.map((x) => x.order.number), ['1001', '1001', '1002'], 'oldest order first');
  const waiting = whOut.waitingItems(db, res);
  assert.deepStrictEqual([...waiting.keys()], ['o1001-i1', 'o1002-i0'], 'white L (bought per order, none yet) and the newer white M wait');
  assert.deepStrictEqual(waiting.get('o1002-i0'), [{ materialId: 'm-tee', variantId: W_M, short: 1 }]);
  const row = rows(db, res)[0];
  const wm = row.lines.find((l) => l.id === W_M);
  assert.deepStrictEqual([wm.shelf, wm.reserved, wm.available], [1, 2, -1]);
  // To buy: white M short for an order; white L bought per order; the box at its warning level (10 ≤ 5? no) is not on it.
  const buy = whOut.toBuy(db, rows(db, res), res);
  assert.deepStrictEqual(buy.map((l) => [l.variantId, l.why, l.need, l.orders.join(','), l.partyId]), [[W_M, 'short', 1, '1001,1002', 's2'], [W_L, 'perOrder', 1, '1001', 's2']], 'the usual supplier: the cheapest listed (no bill yet)');
});

test('issued: off the shelf at once, reserved no more, nothing taken again when done; set back by mistake it stays issued, remade it is waste', () => {
  const db = shop();
  const o = order(db, 1001, '2026-12-02', [['white', 'M']]);
  const it = o.items[0];
  const r = whOut.issueItem(db, { order: o, item: it, args: ARGS, date: '2026-12-02', at: at('2026-12-02', 11), by: 'mahmoud', newId });
  assert.match(r.note.no, /^OUT-\d{4}$/);
  assert.deepStrictEqual(r.note.lines, [{ materialId: 'm-tee', variantId: W_M, qty: 1 }]);
  assert.strictEqual(whOut.issueItem(db, { order: o, item: it, args: ARGS, date: '2026-12-02', at: at('2026-12-02', 12), newId }).error, 'whIssued');
  assert.strictEqual(whOut.reservations(db, openOf(db)).items.length, 0);
  assert.deepStrictEqual(stock.useForItem(db, it, { ...ARGS, date: '2026-12-02', at: at('2026-12-02', 13), newId, orderNo: '1001' }), [], 'done: nothing more');
  assert.strictEqual(stock.itemBack(db, it.id, { remade: false, at: at('2026-12-02', 14) }), 0, 'set back by mistake: stays issued');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: W_M, placeId: 'main' }).qty, 0);
  assert.strictEqual(stock.itemBack(db, it.id, { remade: true, at: at('2026-12-02', 15), note: 'smudged' }), 1, 'remade: the first one is waste');
  assert.strictEqual(db.stockMoves.find((x) => x.id === r.moves[0].id).kind, 'waste');
  assert.strictEqual(whOut.issueItem(db, { order: { ...o, items: [] }, item: { ...it, productId: 'nothing' }, args: ARGS, date: '2026-12-02', at: at('2026-12-02', 16), newId }).error, 'whNothingToIssue');
});

test('«اتصرف بدون إذن»: an item done with nothing issued, since the warehouse runs the item; confirmed with an OUT note after the fact', () => {
  const db = shop();
  // Before the first count: not listed (the warehouse didn't run it yet).
  stock.consume(db, { materialId: 'm-tee', qty: 1, kind: 'use', date: '2026-11-30', at: at('2026-11-30'), id: 'old-use', itemId: 'old', orderNo: '900', variantId: W_M });
  const o = order(db, 1001, '2026-12-02', [['white', 'M']]);
  stock.useForItem(db, o.items[0], { ...ARGS, date: '2026-12-02', at: at('2026-12-02', 11), newId, orderNo: '1001' });
  assert.deepStrictEqual(whOut.usedWithoutNote(db).map((x) => [x.itemId, x.orderNo]), [['o1001-i0', '1001']]);
  const note = whOut.confirmUsed(db, 'o1001-i0', { date: '2026-12-02', at: at('2026-12-02', 12), by: 'mahmoud', newId });
  assert.ok(note.afterUse);
  assert.deepStrictEqual(whOut.usedWithoutNote(db), []);
  assert.strictEqual(whOut.confirmUsed(db, 'o1001-i0', { date: '2026-12-02', at: at('2026-12-02', 13), newId }), null);
});

test('bulk issue: used from the shelf at first in, first out cost, at once (packaging Dr 5150, W-22); checked', () => {
  const db = shop();
  const err = (b) => whOut.cleanBulk(db, b, { productOf }).error;
  assert.strictEqual(err({ to: 'office', lines: [{ materialId: 'm-box', variantId: '', qty: 1 }] }), 'whBulkTo');
  assert.strictEqual(err({ to: 'packing', lines: [] }), 'whBulkEmpty');
  assert.strictEqual(err({ to: 'packing', lines: [{ materialId: 'm-box', variantId: 'x', qty: 1 }] }), 'whVariant');
  assert.strictEqual(err({ to: 'packing', lines: [{ materialId: 'm-box', variantId: '', qty: -1 }] }), 'badQty');
  const r = whOut.cleanBulk(db, { to: 'packing', lines: [{ materialId: 'm-box', variantId: '', qty: 6 }], note: 'week 49' }, { productOf });
  const note = whOut.applyBulk(db, { ...r, date: '2026-12-02', at: at('2026-12-02', 11), by: 'mahmoud', newId });
  assert.match(note.no, /^BLK-\d{4}$/);
  assert.strictEqual(note.to, 'packing');
  assert.strictEqual(stock.stockOf(db, 'm-box').qty, 4);
  ledger._clearCache();
  const e = ledger.build(db).entries.find((x) => x.source.type === 'stockMove' && x.source.id === note.lines[0].moveId);
  assert.deepStrictEqual(e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['5150:24/0', '1340:0/24'], '6 boxes at the count price (the listed 4), to packaging used (W-22), off packaging\'s stock (D-73)');
  db.materials.push({ id: 'm-film', name: 'Film', unit: 'meter', lowAt: null, suppliers: [], kind: 'supply' });
  stock.addLot(db, { materialId: 'm-film', qty: 5, unitCost: 10, date: '2026-12-01', source: 'count', at: at('2026-12-01', 9), id: 'film-lot' });
  const f = whOut.applyBulk(db, { to: 'printing', lines: [{ materialId: 'm-film', variantId: '', qty: 2 }], date: '2026-12-02', at: at('2026-12-02', 12), newId });
  ledger._clearCache();
  const fe = ledger.build(db).entries.find((x) => x.source.type === 'stockMove' && x.source.id === f.lines[0].moveId);
  assert.deepStrictEqual(fe.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['5110:20/0', '1330:0/20'], 'a production supply: 5110 «مستلزمات إنتاج مستخدمة» off 1330 (D-73)');
  // Now at its warning level: on the «to buy» list as low.
  const res = whOut.reservations(db, openOf(db));
  assert.deepStrictEqual(whOut.toBuy(db, rows(db, res), res).filter((l) => l.materialId === 'm-box').map((l) => [l.why, l.need, l.partyId]), [['low', 0, 's2']]);
});
