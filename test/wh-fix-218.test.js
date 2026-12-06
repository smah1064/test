'use strict';

// «المخزن» QA #218: the reports never add pieces, litres and metres into one number (src/wh-reports.js). The stock's
// value gives its quantities per unit (the whole, each place and each kind: «٢٬١٦١ قطعة، ٤ لتر، ٢٧ متر»), the money as
// before (= account 1300); the printers & workshops' losses give a row per workshop and unit. Whoever doesn't see
// quantities (no «يشوف الكميات») gets none of them through the new fields either.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whHouse = require('../src/wh-house');
const { gapAsBefore } = require('./helpers/wh-gap-before');
const whReports = require('../src/wh-reports');
const { strip, QTY_KEYS } = require('../src/warehouse-routes');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
const NOUR = { id: 'h-nour', kind: 'house', houseId: 'nour', name: 'Al Nour' };
let n = 0;
const newId = () => `x${++n}`;

/** As QA's shop: T-shirt blanks (pieces), a mug (pieces), DTG ink (litres), vinyl (metres); 6 vinyl metres at Al Nour. */
function shop() {
  const db = { orders: [], printHouses: [{ id: 'nour', name: 'Al Nour' }], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: {}, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-mug', name: 'Mug blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 36 }], kind: 'blank', mode: 'stock' },
    { id: 'm-ink', name: 'DTG ink', unit: 'liter', lowAt: null, suppliers: [{ partyId: 's1', price: 300 }], kind: 'supply', mode: 'stock' },
    { id: 'm-vinyl', name: 'Vinyl', unit: 'meter', lowAt: null, suppliers: [{ partyId: 's1', price: 40 }], kind: 'supply', mode: 'stock' },
  ] };
  skus.ensure(db, [TEE]);
  db.materials[0].variants = wh.savedVariants(db, TEE, []);
  const counts = { 'm-tee': { [W_M]: 1500, [W_L]: 610.5 }, 'm-mug': { '': 50 }, 'm-ink': { '': 6.401 }, 'm-vinyl': { '': 27 } };
  for (const m of db.materials) wh.applyOpening(db, wh.linesOf(db, m, m.productId ? TEE : null).map((l) => ({ materialId: m.id, variantId: l.id, counted: counts[m.id][l.id] || 0 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const b1300 = (db) => { ledger._clearCache(); const t = ledger.totals(ledger.build(db)); return Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100; };
const qtys = (x) => JSON.parse(JSON.stringify(x, (k, v) => (QTY_KEYS.has(k) ? undefined : v)));

test('#218 the stock\'s value: quantities per unit (the whole, each place, each kind), never one number across units', () => {
  const db = shop();
  whHouse.applyHandover(db, { party: NOUR, order: { number: 'POD-1' }, item: { id: 'it1' }, lines: [{ materialId: 'm-vinyl', variantId: '', qty: 6 }, { materialId: 'm-tee', variantId: W_M, qty: 10 }], date: '2026-12-02', at: at('2026-12-02'), by: 'k', newId });
  const v = whReports.stockValue(db, productOf);
  assert.deepStrictEqual(v.total.all.units, [{ unit: 'piece', qty: 2160.5 }, { unit: 'meter', qty: 27 }, { unit: 'liter', qty: 6.401 }], 'pieces first, then the units in their order');
  assert.deepStrictEqual(v.total.main.units, [{ unit: 'piece', qty: 2150.5 }, { unit: 'meter', qty: 21 }, { unit: 'liter', qty: 6.401 }]);
  assert.deepStrictEqual(v.total.houses.units, [{ unit: 'piece', qty: 10 }, { unit: 'meter', qty: 6 }]);
  assert.deepStrictEqual(v.total.way.units, [], 'nothing on the way');
  assert.deepStrictEqual(v.byKind.blank.units, [{ unit: 'piece', qty: 2160.5 }]);
  assert.deepStrictEqual(v.byKind.supply.units, [{ unit: 'meter', qty: 27 }, { unit: 'liter', qty: 6.401 }], 'ink and vinyl: each in its own unit');
  for (const x of [...Object.values(v.total), ...Object.values(v.byKind)]) assert.ok(!('qty' in x), 'no sum across units');
  // (The money is as before: the whole is account 1300; each item keeps its own quantity, in its one unit.)
  assert.strictEqual(v.total.all.value, b1300(db));
  assert.deepStrictEqual(v.items.find((i) => i.materialId === 'm-ink').all, { qty: 6.401, value: 1920.3 });
});

test('#218 whoever doesn\'t see quantities gets no per-unit quantity either (the route takes out every «qty»)', () => {
  const v = strip(whReports.stockValue(shop(), productOf), QTY_KEYS);
  assert.deepStrictEqual(v.total.all.units, [{ unit: 'piece' }, { unit: 'meter' }, { unit: 'liter' }]);
  assert.deepStrictEqual(qtys(v), v, 'no quantity left anywhere');
  assert.ok(v.total.all.value > 0, 'the money stays (the prices tick)');
});

test('#218 the printers & workshops\' losses: a row per workshop and unit, never pieces and metres added', () => {
  const db = shop();
  const ho = whHouse.applyHandover(db, { party: NOUR, order: { number: 'POD-1' }, item: { id: 'it1' }, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 6 }, { materialId: 'm-vinyl', variantId: '', qty: 4 }], date: '2026-12-02', at: at('2026-12-02'), by: 'k', newId });
  const r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 4, spoiled: 1, missing: 1 }, { materialId: 'm-vinyl', variantId: '', good: 2.5, spoiled: 0.5 }] });
  assert.ok(!r.error, r.error);
  const wr = whHouse.applyBack(db, ho, { ...r, date: '2026-12-04', at: at('2026-12-04', 15), by: 'k', newId });
  // Since no printing in house (picture ni-w4a): charged to the workshop at once, by unit.
  const now = whReports.houseLosses(db);
  assert.deepStrictEqual(now.map((x) => [x.unit, x.charged, x.gapWaiting]), [['piece', 2, 0], ['meter', 0.5, 0]]);
  assert.strictEqual(Math.round((now[0].chargedCost + now[1].chargedCost) * 100) / 100, wr.gap.cost, 'the charge split by unit, nothing lost');
  // A gap saved before then, waiting for Management:
  gapAsBefore(db, wr);
  const rows = whReports.houseLosses(db);
  const pick = (x) => [x.partyId, x.unit, x.handovers, x.handed, x.good, x.spoiled, x.missing, x.stillOut, x.gapWaiting, x.lossRate];
  assert.deepStrictEqual(rows.map(pick), [
    ['h-nour', 'piece', 1, 6, 4, 1, 1, 0, 2, 33.3],
    ['h-nour', 'meter', 1, 4, 2.5, 0.5, 0, 1, 0.5, 16.7],
  ]);
  assert.strictEqual(Math.round((rows[0].gapWaitingCost + rows[1].gapWaitingCost) * 100) / 100, db.stockNotes.find((x) => x.type === 'back').gap.cost, 'the gap\'s money split by unit, nothing lost');
});
