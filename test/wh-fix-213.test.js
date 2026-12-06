'use strict';

// «المخزن» QA #213: «حركة صنف» / Moves of an item says who on every line, incoming ones too (src/wh-reports.js
// movesOf; W-57 "with its note's number, order and who"). A lot keeps no name, its note does: the first count, a
// receipt, a count that finds more, a customer return each show the person on their note (or count); a bill on the way
// shows who entered it; the outgoing lines keep theirs.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const wh = require('../src/warehouse');
const whReceive = require('../src/wh-receive');
const whControl = require('../src/wh-control');
const whReports = require('../src/wh-reports');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
let n = 0;
const newId = () => `x${++n}`;

test('#213 an item\'s moves: who on every line, incoming ones too (first count, receipt, a count\'s surplus, a customer return, a bill)', () => {
  const db = { orders: [], printHouses: [], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: {}, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
  ] };
  skus.ensure(db, [TEE]);
  const tee = db.materials[0];
  tee.variants = wh.savedVariants(db, TEE, []);
  // The first count, by Management ('owner').
  wh.applyOpening(db, [{ materialId: 'm-tee', variantId: W_M, counted: 10 }, { materialId: 'm-tee', variantId: W_L, counted: 4 }], { date: '2026-12-01', at: at('2026-12-01', 8), by: 'owner', newId, productOf });
  // A receipt with no bill, by the storekeeper.
  whReceive.applyReceipt(db, { party: { id: 's1' }, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 24 }], date: '2026-12-02', at: at('2026-12-02'), by: 'محمود حسن', newId });
  // A count that finds one more, by another person.
  const cnt = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_L }], date: '2026-12-03', at: at('2026-12-03'), newId, productOf }).note;
  whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_L, counted: 5 }], date: '2026-12-03', at: at('2026-12-03', 12), by: 'سارة', newId });
  // A waste (outgoing: it had its person already).
  whControl.applyWaste(db, { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1 }], reason: 'torn', date: '2026-12-04', at: at('2026-12-04'), by: 'محمود حسن', newId });
  // A customer return to the shelf.
  whControl.applyReturn(db, { order: { number: 'POD-1001' }, item: { id: 'it-1' }, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'stock', unitCost: 95, account: '5100' }], date: '2026-12-05', at: at('2026-12-05'), by: 'هبة', newId });
  // Finance's bill, its pieces on the way (as src/app.js saves a bill: who entered it in byName).
  db.bills = [{ id: 'b1', partyId: 's1', no: 'F-0214', date: '2026-12-06', lines: [{ materialId: 'm-tee', qty: 12, price: 95 }], by: 'st-7', byName: 'منى (الحسابات)' }];
  stock.addLot(db, { materialId: 'm-tee', qty: 12, unitCost: 95, date: '2026-12-06', source: 'bill', billId: 'b1', partyId: 's1', at: at('2026-12-06'), id: newId(), placeId: whReceive.billPlace(db, 'm-tee', 's1') });

  const r = whReports.movesOf(db, 'm-tee');
  const said = r.moves.map((m) => [m.type, m.kind, m.by || null]);
  assert.deepStrictEqual(said, [
    ['in', 'count', 'owner'], ['in', 'count', 'owner'],
    ['in', 'receipt', 'محمود حسن'],
    ['in', 'count', 'سارة'],
    ['out', 'waste', 'محمود حسن'],
    ['in', 'custReturn', 'هبة'],
    ['in', 'bill', 'منى (الحسابات)'],
  ]);
  assert.ok(r.moves.every((m) => m.by), 'who on every line');
  assert.strictEqual(r.heldAfter, stock.stockOf(db, 'm-tee').qty, 'the report itself is unchanged: its end = the stock');
});

test('#213 a line whose note and count keep no name stays without one (never a made-up person)', () => {
  const db = { orders: [], books: { startDate: '2026-12-01' }, materials: [{ id: 'm-ink', name: 'Ink', unit: 'liter', lowAt: null, suppliers: [], kind: 'supply', mode: 'stock' }] };
  stock.addLot(db, { materialId: 'm-ink', qty: 2, unitCost: 300, date: '2026-12-01', source: 'purchase', at: at('2026-12-01'), id: 'old-lot' });
  const [m] = whReports.movesOf(db, 'm-ink').moves;
  assert.deepStrictEqual([m.type, m.by || null], ['in', null]);
});
