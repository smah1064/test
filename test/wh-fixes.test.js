'use strict';

// «المخزن» stages 3–6: the independent review of 2 Dec 2026 (docs/warehouse/decisions.md W-61 to W-66): a count's
// difference never cut at zero; a line in one count at a time, a waiting difference counted again when the shelf was
// counted since; what an item took counts in what it still takes; a ready-made piece not for an item at a workshop;
// pieces back on our shelf for a done item taken by it; a set back after a customer return; the old undo paths and the
// workshop's place checked; labels worked out once.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whControl = require('../src/wh-control');
const whHouse = require('../src/wh-house');
const whLabels = require('../src/wh-labels');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
const B_M = stock.variantKey('black', 'M');
const B_L = stock.variantKey('black', 'L');
let n = 0;
const newId = () => `x${++n}`;

/** Tee blanks (white M 20, white L 12; black L the workshop brings), a ready-made tee of library design lib-1 (white M 3). */
function shop() {
  const db = { orders: [], printHouses: [], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] }, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-ready', name: 'Ready tee lib-1', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 150 }], kind: 'ready', mode: 'stock', productId: 'tee', designId: 'lib-1', returned: { noteId: 'rt-0', orderNo: 'POD-1000', itemId: 'it-0' } }, // (W-95: a returned piece Management kept)
    { id: 'm-new', name: 'Not counted yet', unit: 'piece', lowAt: null, suppliers: [], kind: 'supply' },
  ] };
  skus.ensure(db, [TEE]);
  const [tee, ready] = db.materials;
  tee.variants = wh.savedVariants(db, TEE, [{ id: B_L, mode: 'house' }]);
  ready.variants = wh.savedVariants(db, TEE, []);
  const counts = { 'm-tee': { [W_M]: 20, [W_L]: 12 }, 'm-ready': { [W_M]: 3 } };
  for (const m of [tee, ready]) wh.applyOpening(db, wh.linesOf(db, m, TEE).map((l) => ({ materialId: m.id, variantId: l.id, counted: counts[m.id][l.id] || 0 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const qty = (db, variantId, materialId = 'm-tee') => stock.stockOf(db, materialId, { variantId, placeId: 'main' }).qty;
const books = (db) => {
  ledger._clearCache();
  const t = ledger.totals(ledger.build(db));
  const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100;
  return { b1300: v('1300'), b1320: v('1320'), b5100: v('5100'), b5400: v('5400'), value: Math.round(db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0) * 100) / 100 };
};
const key = (l) => `${l.materialId}|${l.variantId}`;
const D = '2026-12-02';
const ctx = (h = 12) => ({ date: D, at: at(D, h), by: 'mahmoud', newId });


const HOUSE = { id: 'h-1', houseId: '1', kind: 'house', name: 'Al Nour' };
const order = (db, id, pieces = 2, status = 'queued') => {
  const o = { id: `o-${id}`, number: `POD-${id}`, createdAt: at(D), items: [{ id: `it-${id}`, productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: pieces, size: { id: 'M' }, color: { id: 'white' } }], status }] };
  db.orders.push(o);
  return o;
};
const args = (pieces = 2) => ({ pieces, sides: 1 });
const atHouse = (db, v = W_M) => stock.stockOf(db, 'm-tee', { variantId: v, placeId: HOUSE.id }).qty;
const handover = (db, o, q) => whHouse.applyHandover(db, { party: HOUSE, order: o, item: o.items[0], lines: [{ materialId: 'm-tee', variantId: W_M, qty: q }], ...ctx() });
/** 1300 = what the lots hold, less the pieces owed (taken with none on the shelf, at the zero-stock price). */
const balanced = (db) => {
  const b = books(db);
  const owed = (db.stockMoves || []).filter((m) => !m.undone && m.owed > 0).reduce((n, m) => n + m.owed * (m.owedUnit || 0), 0);
  assert.strictEqual(b.b1300, Math.round((b.value - owed) * 100) / 100, '1300 = the stock\'s value');
};

test('finding 1: a waiting shortage approved after the shelf went below zero loses exactly the pieces found missing', () => {
  const db = shop();
  const note = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], ...ctx(), productOf }).note;
  whControl.saveCount(db, note, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 19 }], needsOk: true, ...ctx(12) });
  assert.strictEqual(note.lines[0].diff, -1);
  stock.consume(db, { materialId: 'm-tee', qty: 22, kind: 'use', date: D, at: at(D, 13), id: newId(), variantId: W_M });
  assert.strictEqual(qty(db, W_M), -2);
  const lots = db.stockLots.length;
  whControl.decideCount(db, note, { all: 'approve' }, ctx(14));
  assert.strictEqual(qty(db, W_M), -3, 'one more short, never a surplus to zero');
  assert.deepStrictEqual(db.stockMoves.filter((m) => m.kind === 'count' && m.materialId === 'm-tee').map((m) => m.qty), [1]);
  assert.strictEqual(db.stockLots.length, lots, 'no surplus lot');
  balanced(db);
});

test('finding 2: a line is in one count at a time; a waiting difference approved after the shelf was counted again elsewhere is counted again', () => {
  const db = shop();
  const a = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_L }], ...ctx(), productOf }).note;
  whControl.saveCount(db, a, { lines: [{ materialId: 'm-tee', variantId: W_L, counted: 10 }], needsOk: true, ...ctx(12) });
  assert.deepStrictEqual([a.status, a.lines[0].diff], ['waiting', -2]);
  const busy = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }, { materialId: 'm-tee', variantId: W_L }], ...ctx(), productOf });
  assert.deepStrictEqual([busy.error, busy.params], ['whCountBusy', { name: 'Tee blank', no: a.no }]);
  assert.ok(!whControl.startCount(db, { kind: 'month', ...ctx(), productOf }).note.lines.some((l) => l.materialId === 'm-tee' && l.variantId === W_L), 'the month\'s count leaves it to the count it is in');
  // (Finance counts the same line meanwhile, the old way: 10 put in.)
  stock.countStock(db, { materialId: 'm-tee', counted: 10, date: D, at: at(D, 15), id: newId(), variantId: W_L });
  assert.strictEqual(qty(db, W_L), 10);
  whControl.decideCount(db, a, { all: 'approve' }, ctx(16));
  assert.deepStrictEqual([a.status, a.lines[0].status, a.lines[0].tries[0].decided.stale, qty(db, W_L)], ['open', 'recount', true, 10], 'not 8');
  balanced(db);
});

test('finding 3: what an item took counts in what it still takes: issued, nothing is left to hand over or take', () => {
  const db = shop();
  const o = order(db, 1);
  const it = o.items[0];
  assert.deepStrictEqual(whHouse.planLeft(db, it, args()).map((l) => l.qty), [2]);
  stock.useForItem(db, it, { ...args(), date: D, at: at(D), newId, orderNo: o.number, noteId: 'out-1' });
  assert.deepStrictEqual(whHouse.planLeft(db, it, args()), []);
  // (One handed over before, one issued: nothing left either.)
  const o2 = order(db, 2);
  handover(db, o2, 1);
  stock.useForItem(db, o2.items[0], { ...args(), plan: whHouse.planLeft(db, o2.items[0], args()), date: D, at: at(D), newId, orderNo: o2.number, noteId: 'out-2' });
  assert.deepStrictEqual([whHouse.planLeft(db, o2.items[0], args()), qty(db, W_M)], [[], 20 - 2 - 1 - 1]);
});

test('finding 4: no ready-made piece for an item with pieces at a workshop', () => {
  const db = shop();
  const o = order(db, 3);
  assert.ok(whControl.readyFor(db, o.items[0], 'lib-1', args()));
  handover(db, o, 2);
  assert.strictEqual(whControl.readyFor(db, o.items[0], 'lib-1', args()), null);
  assert.strictEqual(whControl.useReady(db, { order: o, item: o.items[0], readyFrom: 'lib-1', args: args(), ...ctx() }).error, 'whReadyHanded');
  assert.strictEqual(qty(db, W_M, 'm-ready'), 3);
});

test('finding 5: pieces back on our shelf for an item done meanwhile are taken by it (unused spares, a cancelled hand-over)', () => {
  const db = shop();
  // (Three handed over for two; done while out: it takes nothing then. One good, two unused: it takes one now.)
  const o = order(db, 4);
  const it = o.items[0];
  const ho = handover(db, o, 3);
  it.status = 'printed';
  assert.deepStrictEqual(stock.useForItem(db, it, { ...args(), plan: whHouse.planLeft(db, it, args()), date: D, at: at(D), newId, orderNo: o.number }), []);
  const r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 1, unused: 2 }] });
  whHouse.applyBack(db, ho, { ...r, ...ctx(13) });
  const took = whHouse.takeBack(db, { order: o, item: it, args: args(), lines: [{ materialId: 'm-tee', variantId: W_M, qty: 2 }], ...ctx(13) });
  assert.deepStrictEqual([took.map((m) => m.qty), qty(db, W_M), atHouse(db)], [[1], 18, 0], 'two used: one made at the workshop, one from our shelf');
  // (Cancelled after it was done: it takes the one back.)
  const o2 = order(db, 5, 1);
  const ho2 = handover(db, o2, 1);
  o2.items[0].status = 'printed';
  stock.useForItem(db, o2.items[0], { ...args(1), plan: whHouse.planLeft(db, o2.items[0], args(1)), date: D, at: at(D), newId, orderNo: o2.number });
  whHouse.cancelHandover(db, ho2, ctx(14));
  assert.deepStrictEqual(whHouse.takeBack(db, { order: o2, item: o2.items[0], args: args(1), lines: ho2.lines, ...ctx(14) }).map((m) => m.qty), [1]);
  assert.strictEqual(qty(db, W_M), 17);
  // (Not done: nothing is taken; it takes its pieces when it is done.)
  const o3 = order(db, 6, 1);
  const ho3 = handover(db, o3, 1);
  whHouse.cancelHandover(db, ho3, ctx(15));
  assert.deepStrictEqual(whHouse.takeBack(db, { order: o3, item: o3.items[0], args: args(1), lines: ho3.lines, ...ctx(15) }), []);
  assert.strictEqual(qty(db, W_M), 17);
  balanced(db);
});

test('finding 6: set back after a customer return: the returned pieces are neither put back again nor made waste', () => {
  for (const remade of [false, true]) {
    const db = shop();
    const o = order(db, 7, 2, 'printed');
    const it = o.items[0];
    stock.useForItem(db, it, { ...args(), date: D, at: at(D), newId, orderNo: o.number });
    o.shipment = { shippedAt: at('2026-12-05') };
    // (A plain blank sold unprinted: back to its blank. W-95: a made piece waits for Management instead.)
    const r = whControl.cleanReturn(db, o, it.id, { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'stock' }] }, { made: false });
    whControl.applyReturn(db, { order: o, item: it, ...r, date: '2026-12-06', at: at('2026-12-06'), newId });
    assert.strictEqual(qty(db, W_M), 19);
    stock.itemBack(db, it.id, { remade, at: at('2026-12-07'), note: remade ? 'spoiled' : '' });
    const moves = db.stockMoves.filter((m) => m.itemId === it.id);
    assert.deepStrictEqual(moves.filter((m) => m.custBack).map((m) => [m.qty, m.kind, Boolean(m.undone)]), [[1, 'use', false]], 'the returned one stays used, settled by its return');
    assert.strictEqual(qty(db, W_M), remade ? 19 : 20, remade ? 'the other one is waste' : 'the other one back on the shelf, not both');
    assert.strictEqual(stock.tookFor(db, it.id), false, 'it takes again when done again');
    assert.deepStrictEqual(whControl.returnable(db, it.id), []);
    // (Set back twice: the return is not matched again.)
    stock.itemBack(db, it.id, { remade, at: at('2026-12-07', 11) });
    assert.strictEqual(qty(db, W_M), remade ? 19 : 20);
    balanced(db);
  }
});

test('finding 7: the old undo paths leave warehouse notes alone; nothing comes back from a workshop that does not hold it', () => {
  const db = shop();
  const w = whControl.cleanWaste(db, { reason: 'torn', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1 }] }, { productOf });
  assert.ok(!w.error, JSON.stringify(w));
  const note = whControl.applyWaste(db, { ...w, needsOk: false, ...ctx() });
  const mv = db.stockMoves.find((m) => m.kind === 'waste' && m.noteId);
  assert.ok(mv, 'a waste note\'s move');
  assert.strictEqual(stock.undoWaste(db, mv.id, at(D, 13)), null);
  const cnt = db.stockCounts.find((c) => c.noteId);
  assert.strictEqual(stock.undoCount(db, cnt.id, at(D, 13)), null, 'the first count is a note too');
  // (A workshop holding less than its slip says: nothing moves.)
  const o = order(db, 8);
  const ho = handover(db, o, 2);
  stock.consume(db, { materialId: 'm-tee', qty: 1, kind: 'waste', date: D, at: at(D, 14), id: newId(), variantId: W_M, placeId: HOUSE.id });
  const s = qty(db, W_M);
  assert.deepStrictEqual(whHouse.cancelHandover(db, ho, ctx(15)), { error: 'whNotAtHouse', params: { name: 'Tee blank', place: { en: 'The printer or workshop', ar: 'المطبعة/الورشة' }, have: 1 } });
  assert.deepStrictEqual([ho.status, qty(db, W_M), atHouse(db)], ['out', s, 1]);
  assert.strictEqual(whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 2 }] }).error, 'whNotAtHouse');
  assert.ok(!whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 1 }] }).error);
  assert.ok(note);
});

test('finding 9: labels: each item\'s lines worked out once, the sheet cut at 500', () => {
  const db = shop();
  for (let i = 0; i < 30; i += 1) db.materials.push({ id: `m-s${i}`, name: `Supply ${i}`, unit: 'piece', lowAt: null, suppliers: [], kind: 'supply' });
  wh.applyOpening(db, db.materials.filter((m) => m.id.startsWith('m-s')).map((m) => ({ materialId: m.id, variantId: '', counted: 1 })), { date: D, at: at(D, 8), newId, productOf });
  const r = whLabels.labelsFor(db, productOf, { materialIds: db.materials.map((m) => m.id), copies: 50 });
  assert.strictEqual(r.labels.length, 500);
  assert.strictEqual(r.labels[0].materialId, 'm-tee');
});
