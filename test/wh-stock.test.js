'use strict';

// «المخزن» stage 1, the stock rules (src/stock.js `wh:` parts and src/warehouse.js; docs/warehouse/how-it-works.md §2–3).
// Records from before the warehouse (no size × colour, no place) behave exactly as before; stock kept per size × colour
// and per place (our warehouse, a printer or workshop); a transfer keeps the cost and makes no entry in the books; a
// cancelled bill or a count taken back takes its moved pieces with it; an item done takes each of its sizes × colours
// from its own line, and nothing when the workshop brings it; the first count: every size × colour from real numbers,
// the books see only the difference.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const skus = require('../src/sku');
const reset = require('../src/acct-reset');

const START = '2026-12-01';
const at = (day, h = 10, m = 0) => `${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Classic T-Shirt', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const MUG = { id: 'mug', name: { en: 'Mug', ar: 'مج' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: '11oz', label: { en: '11 oz', ar: '١١ أونصة' } }] };
const shop = (extra = {}) => {
  const db = { orders: [], books: { startDate: START }, accountSettings: { shippingCost: 40 }, materials: [], ...extra };
  skus.ensure(db, [TEE, MUG]);
  return db;
};
const tee = (over = {}) => ({ id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 100 }], kind: 'blank', mode: 'stock', productId: 'tee', variants: wh.savedVariants(shop(), TEE, []), ...over });
const film = { id: 'm-film', name: 'DTF film', unit: 'meter', lowAt: 5, suppliers: [{ partyId: 's1', price: 40 }] };
const W_M = stock.variantKey('white', 'M');
const B_L = stock.variantKey('black', 'L');
const W_L = stock.variantKey('white', 'L');
const B_M = stock.variantKey('black', 'M');
const bal = (db, code = '1300') => { ledger._clearCache(); const t = ledger.totals(ledger.build(db)); return Math.round((((t.get(code) || {}).after) || 0) * 100) / 100; };
const entriesOf = (db) => { ledger._clearCache(); return ledger.build(db).entries.map((e) => `${e.id}|${e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`).join(',')}`); };
let n = 0;
const newId = () => `id${++n}`;
/** A supplier's bill for a material, as Finance enters it (its lot posted with it: Dr 1300 / Cr 2100). */
const bill = (db, { id, materialId, qty, unitCost, date }) => {
  db.bills ||= [];
  db.bills.push({ id, partyId: 's1', no: id, date, createdAt: at(date), lines: [{ text: materialId, materialId, qty, price: unitCost, total: Math.round(qty * unitCost * 100) / 100 }] });
  return stock.addLot(db, { materialId, qty, unitCost, date, source: 'bill', billId: id, partyId: 's1', at: at(date), id: `lot-${id}` });
};

test('before the warehouse: a record with no size × colour and no place reads as before (stock, use, count, value)', () => {
  const db = shop({ materials: [film] });
  bill(db, { id: 'b1', materialId: 'm-film', qty: 10, unitCost: 30, date: '2026-12-02' });
  const lot = db.stockLots[0];
  assert.ok(!('variantId' in lot) && !('placeId' in lot), 'nothing new written on an ordinary lot');
  const mv = stock.consume(db, { materialId: 'm-film', qty: 3, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u1' });
  assert.ok(!('variantId' in mv) && !('placeId' in mv), 'nor on an ordinary move');
  assert.deepStrictEqual(stock.stockOf(db, 'm-film'), { qty: 7, value: 210 });
  assert.deepStrictEqual(stock.stockOf(db, 'm-film', { placeId: 'main' }), { qty: 7, value: 210 }, 'all of it in our warehouse');
  assert.deepStrictEqual(stock.stockOf(db, 'm-film', { variantId: '' }), { qty: 7, value: 210 }, 'all of it the single line');
  const c = stock.countStock(db, { materialId: 'm-film', counted: 6, date: '2026-12-04', at: at('2026-12-04'), id: 'c1' });
  assert.strictEqual(c.diff, -1);
  assert.ok(!('variantId' in db.stockCounts[0]) && !('placeId' in db.stockCounts[0]));
  assert.strictEqual(bal(db), 180, '1300 = 6 × 30');
});

test('stock per size × colour: use takes only from its own line; pieces owed are settled only by that line', () => {
  const db = shop({ materials: [tee()] });
  stock.addLot(db, { materialId: 'm-tee', qty: 5, unitCost: 90, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'lw', variantId: W_M });
  stock.addLot(db, { materialId: 'm-tee', qty: 4, unitCost: 95, date: '2026-12-02', source: 'count', at: at('2026-12-02', 11), id: 'lb', variantId: B_L });
  const mv = stock.consume(db, { materialId: 'm-tee', qty: 6, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u1', variantId: W_M });
  assert.deepStrictEqual([mv.qty, mv.owed, mv.cost, mv.variantId], [6, 1, 550, W_M], '5 × 90 from white M, 1 owed at the listed 100');
  assert.deepStrictEqual(stock.stockOf(db, 'm-tee', { variantId: B_L }), { qty: 4, value: 380 }, 'black L untouched');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: W_M }).qty, -1);
  // A black L lot never settles the white M owed; a white M lot does, at its price.
  stock.addLot(db, { materialId: 'm-tee', qty: 2, unitCost: 80, date: '2026-12-04', source: 'count', at: at('2026-12-04'), id: 'lb2', variantId: B_L });
  assert.strictEqual(mv.owed, 1);
  stock.addLot(db, { materialId: 'm-tee', qty: 3, unitCost: 85, date: '2026-12-05', source: 'count', at: at('2026-12-05'), id: 'lw2', variantId: W_M });
  assert.deepStrictEqual([mv.owed, mv.cost], [0, 535], 'put right to 85');
  assert.deepStrictEqual(stock.stockOf(db, 'm-tee', { variantId: W_M }), { qty: 2, value: 170 });
  // With no size × colour named (an older caller), first in first out over all of it, at our warehouse.
  const any = stock.consume(db, { materialId: 'm-tee', qty: 1, kind: 'waste', date: '2026-12-06', at: at('2026-12-06'), id: 'w1' });
  assert.strictEqual(any.lots[0].lotId, 'lb', 'the oldest lot of any line');
});

test('places: our goods at a workshop are ours (in the total and in 1300) but not on our shelf; low stock looks at our shelf', () => {
  const db = shop({ materials: [{ ...film, lowAt: 5 }] });
  stock.addLot(db, { materialId: 'm-film', qty: 8, unitCost: 30, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'l1' });
  const t = stock.transfer(db, { materialId: 'm-film', qty: 5, from: {}, to: { placeId: 'h-nour' }, date: '2026-12-03', at: at('2026-12-03'), id: 't1' });
  assert.deepStrictEqual([t.kind, t.qty, t.value, t.to.placeId], ['transfer', 5, 150, 'h-nour']);
  assert.deepStrictEqual(stock.stockOf(db, 'm-film'), { qty: 8, value: 240 }, 'still all ours');
  assert.deepStrictEqual(stock.stockOf(db, 'm-film', { placeId: 'main' }), { qty: 3, value: 90 });
  assert.deepStrictEqual(stock.stockOf(db, 'm-film', { placeId: 'h-nour' }), { qty: 5, value: 150 });
  assert.deepStrictEqual(stock.lowStock(db).map((m) => [m.id, m.stock]), [['m-film', 3]], 'low: 3 on our shelf, under 5');
  assert.deepStrictEqual(wh.byPlace(db, 'm-film'), { main: 3, 'h-nour': 5 });
  // An ordinary use never takes from a workshop's pieces.
  const u = stock.consume(db, { materialId: 'm-film', qty: 4, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u1' });
  assert.deepStrictEqual([u.owed, stock.stockOf(db, 'm-film', { placeId: 'h-nour' }).qty], [1, 5]);
});

test('a transfer keeps each lot\'s cost and day (first in, first out follows it), never moves more than is there, and makes no entry in the books', () => {
  const db = shop({ materials: [tee()] });
  stock.addLot(db, { materialId: 'm-tee', qty: 3, unitCost: 90, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'a' });
  stock.addLot(db, { materialId: 'm-tee', qty: 4, unitCost: 100, date: '2026-12-03', source: 'count', at: at('2026-12-03'), id: 'b' });
  const before = entriesOf(db);
  const value = bal(db);
  const t = stock.transfer(db, { materialId: 'm-tee', qty: 9, from: { variantId: '' }, to: { variantId: W_M }, date: '2026-12-04', at: at('2026-12-04'), id: 't1' });
  assert.deepStrictEqual([t.qty, t.value], [7, 670], 'only the 7 there');
  assert.deepStrictEqual(t.parts.map((p) => [p.fromLot, p.qty, p.unitCost]), [['a', 3, 90], ['b', 4, 100]]);
  const kids = db.stockLots.filter((l) => l.source === 'transfer');
  assert.deepStrictEqual(kids.map((l) => [l.fromLot, l.date, l.variantId, l.left]), [['a', '2026-12-02', W_M, 3], ['b', '2026-12-03', W_M, 4]]);
  assert.deepStrictEqual(entriesOf(db), before, 'the books: not one entry more or different');
  assert.strictEqual(bal(db), value);
  assert.ok(!('cost' in t), 'a transfer has a value, never a cost');
  const u = stock.consume(db, { materialId: 'm-tee', qty: 4, kind: 'use', date: '2026-12-05', at: at('2026-12-05'), id: 'u1', variantId: W_M });
  assert.strictEqual(u.cost, 370, '3 × 90 then 1 × 100: the oldest first, as before the move');
});

test('a cancelled bill takes its pieces with it wherever they were moved; a count taken back takes its surplus\'s moved pieces too', () => {
  const db = shop({ materials: [tee()] });
  stock.addLot(db, { materialId: 'm-tee', qty: 6, unitCost: 90, date: '2026-12-02', source: 'bill', billId: 'b1', partyId: 's1', at: at('2026-12-02'), id: 'l1' });
  stock.transfer(db, { materialId: 'm-tee', qty: 4, to: { variantId: B_L }, date: '2026-12-03', at: at('2026-12-03'), id: 't1' });
  const u = stock.consume(db, { materialId: 'm-tee', qty: 1, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u1', variantId: B_L });
  assert.strictEqual(db.stockLots.find((l) => l.id === 't1-1').billId, 'b1', 'the moved lot still names its bill');
  stock.voidBillLots(db, 'b1', at('2026-12-05'));
  assert.deepStrictEqual(stock.stockOf(db, 'm-tee'), { qty: -1, value: 0 }, 'all 6 gone; the piece used is owed again');
  assert.deepStrictEqual([u.owed, u.owedUnit], [1, 100]);
  // A count's surplus moved, then the count taken back.
  const db2 = shop({ materials: [tee()] });
  stock.countStock(db2, { materialId: 'm-tee', counted: 5, date: '2026-12-02', at: at('2026-12-02'), id: 'c1' });
  stock.transfer(db2, { materialId: 'm-tee', qty: 5, to: { variantId: W_M }, date: '2026-12-03', at: at('2026-12-03'), id: 't2' });
  stock.undoCount(db2, 'c1', at('2026-12-04'));
  assert.deepStrictEqual(stock.stockOf(db2, 'm-tee'), { qty: 0, value: 0 });
  assert.strictEqual(bal(db2), 0, 'no surplus in the books any more');
});

test('an item done takes each size × colour from its own line; several sizes share the pieces; an unknown one takes the single line; «the workshop brings it» takes nothing', () => {
  const db = shop({ materials: [tee()], recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] } });
  for (const v of [W_M, W_L, B_L]) stock.addLot(db, { materialId: 'm-tee', qty: 10, unitCost: 90, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: `l-${v}`, variantId: v });
  const one = { id: 'i1', productId: 'tee', color: { id: 'white' }, size: { id: 'M' } };
  let moves = stock.useForItem(db, one, { pieces: 2, sides: 1, date: '2026-12-03', at: at('2026-12-03'), newId, orderNo: 'POD-1' });
  assert.deepStrictEqual(moves.map((m) => [m.variantId, m.qty]), [[W_M, 2]]);
  const many = { id: 'i2', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: 2, size: { id: 'M' } }, { qty: 3, size: { id: 'L' } }, { qty: 1, size: { id: 'L' }, color: { id: 'black' } }] };
  moves = stock.useForItem(db, many, { pieces: 6, sides: 1, date: '2026-12-03', at: at('2026-12-03', 11), newId, orderNo: 'POD-2' });
  assert.deepStrictEqual(moves.map((m) => [m.variantId, m.qty]), [[W_M, 2], [W_L, 3], [B_L, 1]]);
  const odd = { id: 'i3', productId: 'tee', color: { id: 'red' }, size: { id: 'M' } };
  moves = stock.useForItem(db, odd, { pieces: 1, sides: 1, date: '2026-12-03', at: at('2026-12-03', 12), newId, orderNo: 'POD-3' });
  assert.deepStrictEqual(moves.map((m) => [m.variantId, m.qty, m.owed]), [['', 1, 1]], 'red is not on the item: its single line (owed)');
  // Black M brought by the workshop (its own mode); the item otherwise stocked.
  db.materials[0].variants = db.materials[0].variants.map((v) => (v.id === B_M ? { ...v, mode: 'house' } : v));
  moves = stock.useForItem(db, { id: 'i4', productId: 'tee', color: { id: 'black' }, size: { id: 'M' } }, { pieces: 3, sides: 1, date: '2026-12-03', at: at('2026-12-03', 13), newId, orderNo: 'POD-4' });
  assert.deepStrictEqual(moves, [], 'nothing taken from our stock');
  // The whole item brought by the workshop.
  db.materials[0].mode = 'house';
  moves = stock.useForItem(db, { id: 'i5', productId: 'tee', color: { id: 'white' }, size: { id: 'L' } }, { pieces: 1, sides: 1, date: '2026-12-03', at: at('2026-12-03', 14), newId, orderNo: 'POD-5' });
  assert.deepStrictEqual(moves, []);
  // An item not kept per size × colour: as before, one move.
  const db2 = shop({ materials: [film], recipes: { mug: [{ materialId: 'm-film', qty: 0.25, per: 'piece' }] } });
  moves = stock.useForItem(db2, { id: 'x', productId: 'mug' }, { pieces: 4, sides: 1, date: '2026-12-03', at: at('2026-12-03'), newId, orderNo: 'POD-6' });
  assert.deepStrictEqual(moves.map((m) => [m.qty, 'variantId' in m]), [[1, false]]);
});

test('the first count (W-17): today\'s stock moves to the sizes × colours counted at its cost; the books see only the difference', () => {
  const db = shop({ materials: [tee({ variants: undefined, productId: undefined, kind: undefined, mode: undefined })] });
  // Before the warehouse: 10 tees from a bill at 90, 4 more at 100; 3 used.
  bill(db, { id: 'b1', materialId: 'm-tee', qty: 10, unitCost: 90, date: '2026-12-02' });
  bill(db, { id: 'b2', materialId: 'm-tee', qty: 4, unitCost: 100, date: '2026-12-03' });
  stock.consume(db, { materialId: 'm-tee', qty: 3, kind: 'use', date: '2026-12-04', at: at('2026-12-04'), id: 'u0' });
  assert.deepStrictEqual(stock.stockOf(db, 'm-tee'), { qty: 11, value: 1030 });
  // Linked to the product (stage 1), then counted: white M 4, black L 5, white L 0, black M 1 = 10 (one short).
  Object.assign(db.materials[0], { kind: 'blank', mode: 'stock', productId: 'tee' });
  const plan = wh.cleanOpening(db, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 4 }, { materialId: 'm-tee', variantId: B_L, counted: 5 }, { materialId: 'm-tee', variantId: W_L, counted: 0 }, { materialId: 'm-tee', variantId: B_M, counted: '١' }] }, { productOf: (id) => (id === 'tee' ? TEE : null) });
  assert.ok(!plan.error, plan.error);
  const book = bal(db);
  const note = wh.applyOpening(db, plan.lines, { date: '2026-12-05', at: at('2026-12-05'), by: 'Mahmoud', newId, productOf: () => TEE });
  assert.strictEqual(note.no, 'CNT-0001');
  assert.deepStrictEqual(note.lines.map((l) => [l.variantId, l.counted, l.diff]), [[W_M, 4, 0], [B_L, 5, 0], [W_L, 0, 0], [B_M, 1, 0], ['', 0, -1]], 'one piece short, on what was left unnamed');
  for (const [v, q] of [[W_M, 4], [B_L, 5], [W_L, 0], [B_M, 1]]) assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: v }).qty, q, v);
  assert.deepStrictEqual(stock.stockOf(db, 'm-tee', { variantId: '' }), { qty: 0, value: 0 });
  assert.strictEqual(stock.stockOf(db, 'm-tee').qty, 10);
  // In the books: the transfers nothing; the one piece short leaves at its first-in-first-out cost (the 100 lot: the
  // 90s were moved first), on 3300 «أرباح محتجزة» (W-78: what the books had before the first count, not this month's).
  ledger._clearCache();
  const b = ledger.build(db);
  const short = b.entries.filter((e) => e.source.type === 'stockMove' && e.source.kind === 'count');
  assert.deepStrictEqual(short.map((e) => e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`)), [['3300:100/0', '1310:0/100']]);
  assert.match(short[0].memo.ar, /^عجز أول جرد: /);
  assert.strictEqual(bal(db, '5400'), 0, 'not in this month\'s «هالك وفروق جرد»');
  assert.strictEqual(bal(db), Math.round((book - 100) * 100) / 100, '1300 before − the one piece short');
  assert.strictEqual(bal(db), stock.stockOf(db, 'm-tee').value, 'the stock account = the stock value');
  // Every size × colour saved on the item; it is in a first count now (once).
  assert.strictEqual(db.materials[0].variants.length, 4);
  assert.deepStrictEqual([...wh.openedIds(db)], ['m-tee']);
  assert.strictEqual(wh.cleanOpening(db, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 1 }] }, { productOf: () => TEE }).error, 'whOpened');
});

test('the first count finds more than the system had: the extra comes in at the zero-stock price (Dr 1300 / Cr 3300, W-78); pieces owed are put right first', () => {
  const db = shop({ materials: [tee({ variants: undefined })] });
  // 2 used with none in stock (owed at the listed 100).
  stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'use', date: '2026-12-02', at: at('2026-12-02'), id: 'u0' });
  assert.strictEqual(stock.stockOf(db, 'm-tee').qty, -2);
  const plan = wh.cleanOpening(db, { lines: [W_M, W_L, B_M, B_L].map((v, i) => ({ materialId: 'm-tee', variantId: v, counted: i })) }, { productOf: () => TEE });
  wh.applyOpening(db, plan.lines, { date: '2026-12-05', at: at('2026-12-05'), newId, productOf: () => TEE });
  for (const [v, q] of [[W_M, 0], [W_L, 1], [B_M, 2], [B_L, 3]]) assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: v }).qty, q, v);
  assert.strictEqual(stock.stockOf(db, 'm-tee').qty, 6);
  assert.strictEqual(db.stockMoves.find((m) => m.id === 'u0').owed, 0, 'the 2 owed are settled');
  assert.strictEqual(bal(db), stock.stockOf(db, 'm-tee').value, 'the stock account = the stock value');
  // W-78: the 8 found (2 settle what was owed) were there before the books: 3300, never this month's profit.
  ledger._clearCache();
  const found = ledger.build(db).entries.filter((e) => e.source.type === 'stockLot');
  assert.ok(found.length && found.every((e) => e.memo.ar === 'زيادة أول جرد: Tee blank' && e.lines.map((l) => l.account).join() === '1310,3300'), 'each size × colour found: Dr 1310 (a blank, D-73) / Cr 3300');
  assert.strictEqual(found.reduce((n, e) => n + e.lines[1].credit, 0), 800, '8 pieces at 100');
  assert.strictEqual(bal(db, '5400'), 0);
  assert.strictEqual(bal(db, '3300'), -800, '«أرباح محتجزة» +800 (a credit)');
  // A later count (not the first) stays on «هالك وفروق جرد».
  stock.countStock(db, { materialId: 'm-tee', counted: 5, date: '2026-12-06', at: at('2026-12-06'), id: 'c2', variantId: B_L });
  stock.countStock(db, { materialId: 'm-tee', counted: 0, date: '2026-12-06', at: at('2026-12-06'), id: 'c3', variantId: W_L });
  assert.strictEqual(bal(db, '5400'), -100, 'black L 3 → 5 (two found, −200), white L 1 → 0 (one short, +100)');
  assert.strictEqual(bal(db, '3300'), -800, 'the first count\'s 3300 untouched');
  assert.strictEqual(bal(db), stock.stockOf(db, 'm-tee').value);
  // A first count must list every size × colour (a full count).
  const db2 = shop({ materials: [tee()] });
  const r = wh.cleanOpening(db2, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 1 }] }, { productOf: () => TEE });
  assert.deepStrictEqual([r.error, r.params], ['whCountAll', { name: 'Tee blank' }]);
  assert.strictEqual(wh.cleanOpening(db2, { lines: [{ materialId: 'm-tee', variantId: 'red|M', counted: 1 }] }, { productOf: () => TEE }).error, 'whVariant');
  assert.strictEqual(wh.cleanOpening(db2, { lines: [{ materialId: 'nope', variantId: '', counted: 1 }] }, { productOf: () => TEE }).error, 'materialGone');
  assert.strictEqual(wh.cleanOpening(db2, { lines: [] }, { productOf: () => TEE }).error, 'whOpeningEmpty');
  assert.strictEqual(wh.cleanOpening(db2, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: -1 }] }, { productOf: () => TEE }).error, 'badQty');
  // An item with one line: one count, as before.
  const db3 = shop({ materials: [film] });
  stock.addLot(db3, { materialId: 'm-film', qty: 10, unitCost: 30, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'f1' });
  const p3 = wh.cleanOpening(db3, { lines: [{ materialId: 'm-film', variantId: '', counted: 12 }] }, { productOf: () => null });
  const n3 = wh.applyOpening(db3, p3.lines, { date: '2026-12-05', at: at('2026-12-05'), newId, productOf: () => null });
  assert.deepStrictEqual(n3.lines.map((l) => [l.variantId, l.diff]), [['', 2]]);
  assert.ok(!db3.stockLots.some((l) => l.source === 'transfer'), 'nothing to move');
});

test('the books stay balanced and = the stock value through a busy month with sizes × colours, places, transfers and a first count', () => {
  const db = shop({ materials: [tee({ variants: undefined }), film] });
  let k = 0;
  const day = (d) => `2026-12-${String(d).padStart(2, '0')}`;
  for (let d = 2; d < 20; d += 1) {
    bill(db, { id: `b${d}`, materialId: 'm-tee', qty: 5 + (d % 4), unitCost: 80 + d, date: day(d) });
    bill(db, { id: `f${d}`, materialId: 'm-film', qty: 3, unitCost: 30 + (d % 3), date: day(d) });
    stock.consume(db, { materialId: 'm-tee', qty: 3, kind: 'use', date: day(d), at: at(day(d), 12), id: `u${k += 1}` });
    stock.consume(db, { materialId: 'm-film', qty: 2.5, kind: 'use', date: day(d), at: at(day(d), 13), id: `u${k += 1}` });
    if (d === 8) wh.applyOpening(db, wh.cleanOpening(db, { lines: [W_M, W_L, B_M, B_L].map((v, i) => ({ materialId: 'm-tee', variantId: v, counted: 3 + i })) }, { productOf: () => TEE }).lines, { date: day(d), at: at(day(d), 15), newId, productOf: () => TEE });
    if (d > 8) stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'use', date: day(d), at: at(day(d), 16), id: `u${k += 1}`, variantId: [W_M, B_L][d % 2] });
    if (d === 10) stock.transfer(db, { materialId: 'm-tee', qty: 4, from: { variantId: B_L }, to: { variantId: B_L, placeId: 'h-nour' }, date: day(d), at: at(day(d), 17), id: 'tw' });
    if (d === 12) { stock.voidBillLots(db, 'b9', at(day(d), 18)); db.bills.find((x) => x.id === 'b9').void = { at: at(day(d), 18) }; }
    if (d === 14) stock.countStock(db, { materialId: 'm-tee', counted: 7, date: day(d), at: at(day(d), 19), id: 'cw', variantId: W_M });
  }
  ledger._clearCache();
  const b = ledger.build(db);
  assert.ok(ledger.trialBalance(b).balanced);
  const owed = (db.stockMoves || []).filter((m) => m.owed > 1e-9 && !m.undone).reduce((s, m) => s + m.owed * m.owedUnit, 0);
  const value = db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0);
  assert.ok(Math.abs(bal(db) - (value - owed)) < 0.05, `1300 ${bal(db)} = ${value - owed}`);
  assert.ok(!b.entries.some((e) => e.source.type === 'stockMove' && e.source.kind === 'transfer'), 'no transfer in the books');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { placeId: 'h-nour' }).qty, 4);
});

test('notes are numbered per type and a number is never given twice, even after the books start again', () => {
  const db = shop();
  assert.strictEqual(wh.addNote(db, { id: 'a', type: 'count' }).no, 'CNT-0001');
  assert.strictEqual(wh.addNote(db, { id: 'b', type: 'receipt' }).no, 'IN-0001');
  assert.strictEqual(wh.addNote(db, { id: 'c', type: 'count' }).no, 'CNT-0002');
  reset.wipe(db, { startDate: START });
  assert.strictEqual(db.stockNotes, undefined, 'the notes go with the stock records');
  assert.strictEqual(wh.addNote(db, { id: 'd', type: 'count' }).no, 'CNT-0003', 'the counters are kept');
  assert.ok(reset.WIPE_B.includes('stockNotes') && reset.KEEP.stockNoteNos && reset.KEEP.rolePerms);
});
