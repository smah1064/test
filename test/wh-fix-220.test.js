'use strict';

// «المخزن» #220 (QA, low): «الرف عندنا عليه ١٧ بس من «تيشيرت…»» didn't say which size × colour the 17 are (1,900
// T-shirts on the shelf); a customer return's «أكتر من اللي القطعة استخدمته من …» neither. Now the hand-over's
// refusal names the line («تيشيرت … · أبيض L»), the blind version too, and so do what comes back from a workshop
// (naming the workshop: the place isn't our warehouse) and a customer return; in both languages.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const wh = require('../src/warehouse');
const whHouse = require('../src/wh-house');
const whControl = require('../src/wh-control');
const skus = require('../src/sku');
const i18n = require('../src/i18n');
require('../src/warehouse-routes'); // (its WORDS, in the server's messages)

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
let n = 0;
const newId = () => `x${++n}`;
const HOUSE = { id: 'h-1', houseId: '1', kind: 'house', name: 'Al Nour' };
const NOUR = { en: 'Al Nour', ar: 'مطبعة النور' };
function shop() {
  const db = { orders: [], books: { startDate: '2026-12-01' }, accountSettings: {}, materials: [
    { id: 'm-tee', name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
  ] };
  skus.ensure(db, [TEE]);
  db.materials[0].variants = wh.savedVariants(db, TEE, []);
  wh.applyOpening(db, [{ materialId: 'm-tee', variantId: W_M, counted: 1900 }, { materialId: 'm-tee', variantId: W_L, counted: 17 }], { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const D = '2026-12-03';
const ctx = (h = 12) => ({ date: D, at: at(D, h), by: 'mahmoud', newId });
const LINE_L = { en: 'تيشيرت قطن سادة ١٨٠ جرام · White L', ar: 'تيشيرت قطن سادة ١٨٠ جرام · أبيض L' };
const LINE_M = { en: 'تيشيرت قطن سادة ١٨٠ جرام · White M', ar: 'تيشيرت قطن سادة ١٨٠ جرام · أبيض M' };
const said = (r, lang) => i18n.format(r.error, r.params, lang);

test('the hand-over\'s refusal names the size × colour short, in both languages and blind', () => {
  const db = shop();
  const r = whHouse.cleanHandover(db, { houseId: '1', lines: [{ materialId: 'm-tee', variantId: W_L, qty: 9999 }] }, { parties: [HOUSE], productOf });
  assert.deepStrictEqual(r, { error: 'whNotOnShelf', params: { name: LINE_L, have: 17 } });
  assert.match(said(r, 'ar'), /^الرف عندنا عليه ١٧ بس من «تيشيرت قطن سادة ١٨٠ جرام · أبيض L»/);
  assert.match(said(r, 'en'), /^Our shelf shows only 17 of «تيشيرت قطن سادة ١٨٠ جرام · White L»/);
  assert.match(i18n.format('whNotOnShelfBlind', { name: LINE_L }, 'ar'), /مفيهوش العدد ده من «تيشيرت قطن سادة ١٨٠ جرام · أبيض L»/);
});

test('what comes back from a workshop names the line and the workshop; a customer return names the line', () => {
  const db = shop();
  const item = { id: 'it-1', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: 2, size: { id: 'M' }, color: { id: 'white' } }], status: 'queued' };
  const order = { id: 'o-1', number: 'POD-1003', createdAt: at(D), items: [item] };
  db.orders.push(order);
  const h = whHouse.cleanHandover(db, { houseId: '1', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 2 }] }, { parties: [HOUSE], productOf });
  const ho = whHouse.applyHandover(db, { ...h, order, item, ...ctx() });
  let r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 3 }] }, { productOf, place: NOUR });
  assert.deepStrictEqual(r, { error: 'whBackTooMany', params: { name: LINE_M, left: 2 } });
  // (The workshop lost one meanwhile: it holds 1.)
  stock.consume(db, { materialId: 'm-tee', qty: 1, kind: 'waste', date: D, at: at(D, 13), id: newId(), variantId: W_M, placeId: HOUSE.id });
  r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 2 }] }, { productOf, place: NOUR });
  assert.deepStrictEqual(r, { error: 'whNotAtHouse', params: { name: LINE_M, place: NOUR, have: 1 } });
  assert.match(said(r, 'ar'), /^مطبعة النور معاها ١ بس من «تيشيرت قطن سادة ١٨٠ جرام · أبيض M» بتوعنا دلوقتي/);
  assert.match(said(r, 'en'), /^Al Nour holds only 1 of «تيشيرت قطن سادة ١٨٠ جرام · White M» from us now/);
  r = whHouse.cancelHandover(db, ho, { ...ctx(14), productOf, place: NOUR });
  assert.deepStrictEqual(r, { error: 'whNotAtHouse', params: { name: LINE_M, place: NOUR, have: 1 } });
  // (No printer or workshop named: «المطبعة/الورشة».)
  assert.match(said(whHouse.cancelHandover(db, ho, ctx(14)), 'ar'), /^المطبعة\/الورشة معاها ١ بس من/);
  // (A customer return of 3 where the item used 2 white M.)
  order.shipment = { shippedAt: at(D, 16) };
  stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'use', date: D, at: at(D, 16), id: newId(), variantId: W_M, itemId: 'it-9', orderNo: 'POD-9' });
  r = whControl.cleanReturn(db, order, 'it-9', { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 3, to: 'stock' }] }, { productOf });
  assert.deepStrictEqual(r, { error: 'whReturnTooMany', params: { name: LINE_M, left: 2 } });
  assert.match(said(r, 'ar'), /من «تيشيرت قطن سادة ١٨٠ جرام · أبيض M»: ٢ بالكتير/);
});
