'use strict';

// «المخزن» #216 (QA): 2.5 T-shirts were received, 1.5 handed over, 0.5 counted… An item counted in pieces now takes
// whole numbers in every warehouse quantity: receipts, bulk issues, hand-overs and what comes back (and Management's
// split of a gap), counts, waste and customer returns; one rule (wh-house qtyFor). Metres, litres, rolls keep their
// decimals. Arabic digits as before.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const wh = require('../src/warehouse');
const whIn = require('../src/wh-receive');
const whOut = require('../src/wh-issue');
const whHouse = require('../src/wh-house');
const { gapAsBefore } = require('./helpers/wh-gap-before');
const whControl = require('../src/wh-control');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
let n = 0;
const newId = () => `x${++n}`;
const SUP = { id: 's1', kind: 'supplier', name: 'Blanks Co' };
const HOUSE = { id: 'h-1', houseId: '1', kind: 'house', name: 'Al Nour' };
function shop() {
  const db = { orders: [], bills: [], books: { startDate: '2026-12-01' }, accountSettings: {}, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-film', name: 'DTF film', unit: 'meter', lowAt: null, suppliers: [{ partyId: 's1', price: 40 }], kind: 'supply', mode: 'stock' },
    { id: 'm-box', name: 'Box', lowAt: null, suppliers: [], kind: 'packaging', mode: 'stock' },
  ] };
  skus.ensure(db, [TEE]);
  db.materials[0].variants = wh.savedVariants(db, TEE, []);
  wh.applyOpening(db, [{ materialId: 'm-tee', variantId: W_M, counted: 20 }, { materialId: 'm-film', variantId: '', counted: 10 }, { materialId: 'm-box', variantId: '', counted: 30 }], { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const D = '2026-12-03';
const ctx = (h = 12) => ({ date: D, at: at(D, h), by: 'mahmoud', newId });
const TEE_L = (qty) => [{ materialId: 'm-tee', variantId: W_M, qty }];
const FILM_L = (qty) => [{ materialId: 'm-film', variantId: '', qty }];
const whole = (name) => ({ error: 'whWhole', params: { name } });

test('pieces take whole numbers in receipts, bulk issues, hand-overs and waste; metres keep their decimals', () => {
  const db = shop();
  const rec = (lines) => whIn.cleanReceipt(db, { partyId: 's1', lines }, { parties: [SUP], productOf });
  assert.deepStrictEqual(rec(TEE_L(2.5)), whole('Tee blank'));
  assert.deepStrictEqual(rec(TEE_L('٢٫٥')), whole('Tee blank'), 'Arabic digits too');
  assert.deepStrictEqual(rec([{ materialId: 'm-box', variantId: '', qty: 0.5 }]), whole('Box'), 'no unit named: pieces');
  assert.strictEqual(rec(TEE_L('٣')).lines[0].qty, 3);
  assert.strictEqual(rec(FILM_L(2.5)).lines[0].qty, 2.5);
  assert.deepStrictEqual(whOut.cleanBulk(db, { to: 'packing', lines: [{ materialId: 'm-box', variantId: '', qty: 1.5 }] }, { productOf }), whole('Box'));
  assert.strictEqual(whOut.cleanBulk(db, { to: 'house', houseId: '1', lines: FILM_L(1.25) }, { productOf, parties: [HOUSE] }).lines[0].qty, 1.25);
  assert.deepStrictEqual(whHouse.cleanHandover(db, { houseId: '1', lines: TEE_L(1.5) }, { parties: [HOUSE], productOf }), whole('Tee blank'));
  assert.deepStrictEqual(whControl.cleanWaste(db, { lines: TEE_L(0.5), reason: 'torn' }, { productOf }), whole('Tee blank'));
  assert.strictEqual(whControl.cleanWaste(db, { lines: FILM_L(0.4), reason: 'creased' }, { productOf }).lines[0].qty, 0.4);
});

test('pieces take whole numbers in what comes back from a workshop, Management\'s split of a gap, counts and customer returns', () => {
  const db = shop();
  const item = { id: 'it-1', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: 3, size: { id: 'M' }, color: { id: 'white' } }], status: 'queued' };
  const order = { id: 'o-1', number: 'POD-1', createdAt: at(D), items: [item] };
  db.orders.push(order);
  const h = whHouse.cleanHandover(db, { houseId: '1', lines: TEE_L(4) }, { parties: [HOUSE], productOf });
  const ho = whHouse.applyHandover(db, { ...h, order, item, ...ctx() });
  assert.deepStrictEqual(whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 2.5, spoiled: 0.5 }] }), whole('Tee blank'));
  const back = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 2, spoiled: 2 }] });
  // (A gap saved before no printing in house waits for Management's split; one saved since is the workshop's, and
  // Management's change of it takes whole pieces too: test/wh-house.test.js.)
  const wr = gapAsBefore(db, whHouse.applyBack(db, ho, { ...back, ...ctx(13) }));
  assert.strictEqual(wr.status, 'waiting');
  const split = (house, waste) => whHouse.cleanDecision(wr, { lines: [{ materialId: 'm-tee', variantId: W_M, house, waste }] }, db);
  assert.deepStrictEqual(split(1.5, 0.5), whole('Tee blank'));
  assert.ok(split(1, 1).lines);
  // (A count.)
  const cnt = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }, { materialId: 'm-film', variantId: '' }], ...ctx(14), productOf }).note;
  assert.deepStrictEqual(whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 15.5 }], ...ctx(15) }), whole('Tee blank'));
  assert.strictEqual(cnt.lines[0].status, 'open', 'nothing saved');
  assert.ok(whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-film', variantId: '', counted: '٩٫٥' }], ...ctx(15) }).note);
  // (A customer return: the order shipped, its item used 2 tees there.)
  order.shipment = { shippedAt: at(D, 16) };
  stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'use', date: D, at: at(D, 16), id: newId(), variantId: W_M, itemId: 'it-9', orderNo: 'POD-9' });
  assert.deepStrictEqual(whControl.cleanReturn(db, order, 'it-9', { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1.5, to: 'stock' }] }), whole('Tee blank'));
  assert.strictEqual(whControl.cleanReturn(db, order, 'it-9', { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'stock' }] }).lines[0].qty, 1);
});

test('the one rule: whole for pieces or no unit, decimals for the other units', () => {
  assert.deepStrictEqual(stock.UNITS.filter((u) => whHouse.wholeOnly({ unit: u })), ['piece']);
  assert.ok(whHouse.wholeOnly({}));
  assert.deepStrictEqual(whHouse.qtyFor({ name: 'Mug', unit: 'piece' }, '١٢'), { qty: 12 });
  assert.deepStrictEqual(whHouse.qtyFor({ name: 'Ink', unit: 'liter' }, '0.75'), { qty: 0.75 });
  assert.deepStrictEqual(whHouse.qtyFor({ name: 'Mug', unit: 'piece' }, 'x'), { error: 'badQty' });
});
