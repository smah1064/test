'use strict';

// «المخزن» stage 3, our blanks at printers & workshops (src/wh-house.js; docs/warehouse/how-it-works.md §5; W-10, W-42
// to W-47): a hand-over moves pieces from our shelf to the workshop's place (ours still, never in the books); what comes
// back is good (used for the item), unused (back on the shelf), spoiled or missing (the gap); the gap: the workshop
// pays (Dr 2150 its account, off what we owe it on its statement) or our waste (5400). No printing in house (3 Dec
// 2026, picture ni-w4a, W-93): the printer or workshop pays by default as the return is saved, and Management changes
// it; a gap saved before then waits for his decision (W-10). An item with a hand-over reserves, is issued and takes
// when done only what is left; a remade item takes again.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const wh = require('../src/warehouse');
const whOut = require('../src/wh-issue');
const whHouse = require('../src/wh-house');
const skus = require('../src/sku');
const { gapAsBefore } = require('./helpers/wh-gap-before');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
const B_L = stock.variantKey('black', 'L');
const NOUR = { id: 'h-nour', kind: 'house', houseId: 'nour', name: 'Al Nour' };
const PARTIES = [{ id: 's1', kind: 'supplier', name: 'Blanks Co' }, NOUR, { id: 'h-old', kind: 'house', houseId: 'old', name: 'Gone', gone: true }];
let n = 0;
const newId = () => `x${++n}`;

function shop() {
  const db = { orders: [], printHouses: [{ id: 'nour', name: 'Al Nour' }], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] }, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-new', name: 'Not counted yet', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank' },
  ] };
  skus.ensure(db, [TEE]);
  const m = db.materials[0];
  m.variants = wh.savedVariants(db, TEE, [{ id: B_L, mode: 'house' }]);
  wh.applyOpening(db, wh.linesOf(db, m, TEE).map((l) => ({ materialId: 'm-tee', variantId: l.id, counted: l.id === W_M ? 20 : l.id === W_L ? 12 : 0 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
/** A paid order of 20 white tees: 10 M and 10 L. */
function order20(db) {
  const o = { id: 'o1316', number: 'POD-1316', createdAt: at('2026-12-02'), items: [{ id: 'it1', productId: 'tee', color: { id: 'white' }, quantities: [{ qty: 10, size: { id: 'M' }, color: { id: 'white' } }, { qty: 10, size: { id: 'L' }, color: { id: 'white' } }], status: 'queued' }] };
  db.orders.push(o);
  return o;
}
const ARGS = { pieces: 20, sides: 1, atHouse: true };
const open = (db) => db.orders.flatMap((o) => o.items.filter((it) => ['queued', 'printing'].includes(it.status)).map((it) => ({ order: o, item: it, args: ARGS })));
const qty = (db, variantId, placeId) => stock.stockOf(db, 'm-tee', { variantId, placeId }).qty;
const LINES = [{ materialId: 'm-tee', variantId: W_M, qty: 10 }, { materialId: 'm-tee', variantId: W_L, qty: 10 }];
function handOver(db, o, lines = LINES) {
  const r = whHouse.cleanHandover(db, { houseId: 'nour', lines, due: '2026-12-16' }, { parties: PARTIES, productOf });
  assert.ok(!r.error, r.error);
  return whHouse.applyHandover(db, { ...r, order: o, item: o.items[0], date: '2026-12-14', at: at('2026-12-14', 13), by: 'karim', newId });
}
const books = (db) => {
  ledger._clearCache();
  const t = ledger.totals(ledger.build(db));
  const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100;
  return { b1300: v('1300'), b2150: v('2150'), b5400: v('5400'), value: Math.round(db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0) * 100) / 100 };
};

test('hand-over: checked (the workshop, its lines, our shelf); the pieces move to the workshop\'s place, ours still and never in the books', () => {
  const db = shop();
  const o = order20(db);
  const err = (b) => { const r = whHouse.cleanHandover(db, b, { parties: PARTIES, productOf }); return [r.error, r.params]; };
  assert.deepStrictEqual(err({ houseId: 'nobody', lines: LINES })[0], 'whHandoverHouse');
  assert.deepStrictEqual(err({ houseId: 'old', lines: LINES })[0], 'whHandoverHouse', 'a workshop deleted since');
  assert.deepStrictEqual(err({ houseId: 'nour', lines: [] })[0], 'whHandoverEmpty');
  assert.deepStrictEqual(err({ houseId: 'nour', lines: LINES, due: '16/12' })[0], 'badDate');
  assert.deepStrictEqual(err({ houseId: 'nour', lines: [{ materialId: 'm-tee', variantId: B_L, qty: 1 }] }), ['whHouseBrings', { name: 'Tee blank' }]);
  assert.deepStrictEqual(err({ houseId: 'nour', lines: [{ materialId: 'm-new', variantId: '', qty: 1 }] }), ['whNotOpened', { name: 'Not counted yet' }]);
  assert.deepStrictEqual(err({ houseId: 'nour', lines: [{ materialId: 'm-tee', variantId: W_L, qty: 13 }] }), ['whNotOnShelf', { name: { en: 'Tee blank · White L', ar: 'Tee blank · أبيض L' }, have: 12 }], 'only what our shelf holds (W-43), the line named (#220)');
  assert.deepStrictEqual(err({ houseId: 'nour', lines: [...LINES, LINES[0]] })[0], 'whVariant', 'a line twice');
  const before = books(db);
  const ho = handOver(db, o);
  assert.strictEqual(ho.no, 'WS-0001');
  assert.deepStrictEqual([ho.status, ho.partyId, ho.houseId, ho.itemId, ho.orderNo, ho.due, ho.by], ['out', 'h-nour', 'nour', 'it1', 'POD-1316', '2026-12-16', 'karim']);
  assert.deepStrictEqual([qty(db, W_M, 'main'), qty(db, W_M, 'h-nour'), qty(db, W_L, 'main'), qty(db, W_L, 'h-nour')], [10, 10, 2, 10]);
  const after = books(db);
  assert.deepStrictEqual([after.b1300, after.value], [before.b1300, before.value], 'a transfer at cost: the books don\'t move (W-27)');
  const row = wh.itemRow(db, db.materials[0], TEE, {});
  assert.strictEqual(row.atWorkshops, 20, '«عند المطابع والورش»');
  assert.deepStrictEqual(row.lines.find((l) => l.id === W_M).byPlace, { 'h-nour': 10 }, 'shown at its place');
  assert.deepStrictEqual(whHouse.openHandovers(db).map((x) => x.no), ['WS-0001']);
});

test('an item with a hand-over reserves and is issued only what is left; done, it takes only that', () => {
  const db = shop();
  const o = order20(db);
  assert.deepStrictEqual(whOut.reservations(db, open(db)).byMaterial.get('m-tee'), { [W_M]: 10, [W_L]: 10 });
  handOver(db, o, [{ materialId: 'm-tee', variantId: W_M, qty: 10 }, { materialId: 'm-tee', variantId: W_L, qty: 6 }]);
  assert.deepStrictEqual(whOut.reservations(db, open(db)).byMaterial.get('m-tee'), { [W_L]: 4 }, 'what the workshop holds for it is not reserved again (W-44)');
  assert.deepStrictEqual(whHouse.planLeft(db, o.items[0], ARGS), [{ materialId: 'm-tee', variantId: W_L, qty: 4 }]);
  const r = whOut.issueItem(db, { order: o, item: o.items[0], args: ARGS, date: '2026-12-14', at: at('2026-12-14', 14), by: 'mahmoud', newId });
  assert.deepStrictEqual(r.note.lines, [{ materialId: 'm-tee', variantId: W_L, qty: 4 }], 'issued: the rest only');
  assert.strictEqual(whOut.issueItem(db, { order: o, item: o.items[0], args: ARGS, date: '2026-12-14', at: at('2026-12-14', 15), newId }).error, 'whIssued');
  // Another order handed over in full: nothing left to issue.
  const o2 = { id: 'o2', number: 'POD-1317', createdAt: at('2026-12-03'), items: [{ id: 'it2', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, status: 'queued' }] };
  db.orders.push(o2);
  handOver(db, o2, [{ materialId: 'm-tee', variantId: W_M, qty: 1 }]);
  assert.strictEqual(whOut.issueItem(db, { order: o2, item: o2.items[0], args: { pieces: 1, sides: 0 }, date: '2026-12-14', at: at('2026-12-14', 16), newId }).error, 'whHandedOver');
  // Done before anything came back: takes nothing from our shelf (its pieces are at the workshop).
  const shelfBefore = qty(db, W_M, 'main');
  assert.deepStrictEqual(stock.useForItem(db, o2.items[0], { pieces: 1, sides: 0, date: '2026-12-15', at: at('2026-12-15'), newId, orderNo: 'POD-1317', plan: whHouse.planLeft(db, o2.items[0], { pieces: 1, sides: 0 }) }), []);
  assert.strictEqual(qty(db, W_M, 'main'), shelfBefore);
});

test('back from the workshop: checked; good used for the item, unused back on the shelf, spoiled and missing charged to the workshop at once (picture ni-w4a)', () => {
  const db = shop();
  const o = order20(db);
  const ho = handOver(db, o);
  const err = (b) => { const r = whHouse.cleanBack(db, ho, b); return [r.error, r.params]; };
  assert.deepStrictEqual(err({ lines: [] })[0], 'whBackEmpty');
  assert.deepStrictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M }] })[0], 'whBackEmpty', 'nothing counted');
  assert.deepStrictEqual(err({ lines: [{ materialId: 'm-tee', variantId: B_L, good: 1 }] })[0], 'whVariant', 'not on the slip');
  assert.deepStrictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, good: 9, spoiled: 2 }] }), ['whBackTooMany', { name: 'Tee blank', left: 10 }]);
  assert.deepStrictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, good: -1 }] })[0], 'badQty');
  // Some back today (W-45: in one go or several).
  let r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 9, spoiled: 1 }] });
  const wr1 = whHouse.applyBack(db, ho, { ...r, date: '2026-12-16', at: at('2026-12-16', 12), by: 'mahmoud', newId });
  assert.strictEqual(wr1.no, 'WR-0001');
  assert.deepStrictEqual([wr1.status, wr1.handoverNo, wr1.gap.pieces, wr1.gap.cost], ['done', 'WS-0001', 1, 95], 'the gap at the pieces\' cost (the count price, 95)');
  assert.deepStrictEqual([wr1.decision.byDefault, wr1.decision.by, wr1.decision.chargedCost, wr1.decision.wastedCost, wr1.decision.date], [true, undefined, 95, 0, '2026-12-16'], 'the workshop pays, by default, with no decision to wait for');
  assert.ok(whHouse.chargedByDefault(wr1) && !whHouse.decidedByMg(wr1), 'not Management\'s decision: he may change it');
  assert.strictEqual(ho.status, 'out', 'the L are still out');
  r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_L, good: 7, spoiled: 1, missing: 1, unused: 1 }], note: 'one never used' });
  const wr2 = whHouse.applyBack(db, ho, { ...r, date: '2026-12-16', at: at('2026-12-16', 13), by: 'mahmoud', newId });
  assert.deepStrictEqual([wr2.gap.pieces, wr2.gap.cost, ho.status], [2, 190, 'back']);
  assert.deepStrictEqual(whHouse.linesLeft(db, ho).map((l) => [l.variantId, l.good, l.spoiled, l.missing, l.unused, l.left]), [[W_M, 9, 1, 0, 0, 0], [W_L, 7, 1, 1, 1, 0]]);
  // Good: used for the item, at the workshop's place; unused: on our shelf again; the gap: charged to the workshop.
  const goods = db.stockMoves.filter((x) => x.itemId === 'it1' && x.kind === 'use' && x.workshop);
  assert.deepStrictEqual(goods.map((x) => [x.qty, x.placeId, x.noteId]), [[9, 'h-nour', wr1.id], [7, 'h-nour', wr2.id]]);
  assert.deepStrictEqual(db.stockMoves.filter((x) => x.kind === 'charge').map((x) => [x.qty, x.placeId, x.partyId, x.noteId, x.date]), [[1, 'h-nour', 'h-nour', wr1.id, '2026-12-16'], [2, 'h-nour', 'h-nour', wr2.id, '2026-12-16']]);
  assert.deepStrictEqual([qty(db, W_M, 'h-nour'), qty(db, W_L, 'h-nour'), qty(db, W_L, 'main')], [0, 0, 3], 'nothing of ours left at the workshop');
  assert.ok(!stock.tookFor(db, 'it1'), 'the pieces made are not its taking');
  assert.deepStrictEqual(whHouse.waitingGaps(db), [], 'nothing waits for Management');
  assert.strictEqual(finance.balanceOf(finance.entriesOf(db, 'h-nour')), -285, 'off what we owe it at once: it owes us 3 × 95');
  // The item still takes the 4 pieces that didn't come back good (1 M, 3 L): reserved, or taken when done.
  assert.deepStrictEqual(whHouse.planLeft(db, o.items[0], ARGS), [{ materialId: 'm-tee', variantId: W_M, qty: 1 }, { materialId: 'm-tee', variantId: W_L, qty: 3 }]);
  // Remade (the made pieces spoiled): they become waste, and the item takes all 20 again.
  stock.itemBack(db, 'it1', { remade: true, at: at('2026-12-17'), note: 'crooked' });
  assert.deepStrictEqual(whHouse.planLeft(db, o.items[0], ARGS).map((l) => l.qty), [10, 10]);
  const b = books(db);
  assert.strictEqual(b.b1300, b.value, '1300 = the stock\'s value, every place');
});

test('a gap saved before no printing in house waits for Management: the workshop pays (2150, off what we owe it on its statement) or our waste (5400), at once or piece by piece', () => {
  const db = shop();
  const o = order20(db);
  const ho = handOver(db, o);
  const r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 9, spoiled: 1 }, { materialId: 'm-tee', variantId: W_L, good: 8, spoiled: 1, missing: 1 }] });
  const wr = gapAsBefore(db, whHouse.applyBack(db, ho, { ...r, date: '2026-12-16', at: at('2026-12-16', 12), newId }));
  assert.deepStrictEqual([wr.gap.pieces, wr.gap.cost], [3, 285], '3 × EGP 95 = 285, as in the picture');
  assert.deepStrictEqual(whHouse.waitingGaps(db).map((x) => x.no), [wr.no]);
  assert.deepStrictEqual(whHouse.cleanChange(wr, { pays: 'waste' }, db), { error: 'whGapNotDecided' }, 'nothing to change before it is decided');
  const err = (b) => whHouse.cleanDecision(wr, b).error;
  assert.strictEqual(err({}), 'whGapLines');
  assert.strictEqual(err({ pays: 'someone' }), 'whGapLines');
  assert.strictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, house: 1 }] }), 'whGapLines', 'every line');
  assert.strictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, house: 1 }, { materialId: 'm-tee', variantId: W_L, house: 1 }] }), 'whGapLines', 'every piece');
  // Piece by piece: the white M and one white L the workshop pays; the missing L our waste.
  const d = whHouse.cleanDecision(wr, { lines: [{ materialId: 'm-tee', variantId: W_M, house: 1 }, { materialId: 'm-tee', variantId: W_L, house: 1, waste: 1 }] });
  const before = books(db);
  whHouse.applyDecision(db, wr, { ...d, date: '2026-12-16', at: at('2026-12-16', 18), by: 'Management', newId });
  assert.deepStrictEqual([wr.status, wr.decision.chargedCost, wr.decision.wastedCost], ['done', 190, 95]);
  assert.strictEqual(err({ pays: 'house' }), 'whGapDecided');
  assert.deepStrictEqual(whHouse.waitingGaps(db), []);
  assert.deepStrictEqual([qty(db, W_M, 'h-nour'), qty(db, W_L, 'h-nour')], [0, 0], 'nothing of ours left there');
  const after = books(db);
  assert.strictEqual(Math.round((after.b2150 - before.b2150) * 100) / 100, 190, 'Dr 2150 (what we owe it, a credit balance, goes down by 190)');
  assert.strictEqual(Math.round((after.b5400 - before.b5400) * 100) / 100, 95, 'our waste');
  assert.strictEqual(after.b1300, after.value);
  ledger._clearCache();
  const e = ledger.build(db).entries.find((x) => x.source.type === 'stockMove' && x.source.kind === 'charge');
  assert.deepStrictEqual(e.lines.map((l) => [l.account, l.debit, l.credit, l.party || null]), [['2150', 95, 0, 'h-nour'], ['1310', 0, 95, null]], 'off the blanks\' stock account (D-73)');
  // On the workshop's statement: off what we owe it.
  const lines = finance.entriesOf(db, 'h-nour').filter((x) => x.kind === 'gap');
  assert.deepStrictEqual(lines.map((x) => [x.credit, x.orderNo]), [[95, 'POD-1316'], [95, 'POD-1316']]);
  assert.strictEqual(finance.balanceOf(finance.entriesOf(db, 'h-nour')), -190, 'nothing billed yet: it owes us 190');
  // The whole gap at once, on another shop.
  const db2 = shop();
  const o2 = order20(db2);
  const ho2 = handOver(db2, o2);
  const wr2 = gapAsBefore(db2, whHouse.applyBack(db2, ho2, { ...whHouse.cleanBack(db2, ho2, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 8, missing: 2 }] }), date: '2026-12-16', at: at('2026-12-16', 12), newId }));
  whHouse.applyDecision(db2, wr2, { ...whHouse.cleanDecision(wr2, { pays: 'waste' }), date: '2026-12-16', at: at('2026-12-16', 18), newId });
  assert.deepStrictEqual([wr2.decision.chargedCost, wr2.decision.wastedCost], [0, 190]);
  assert.deepStrictEqual(finance.entriesOf(db2, 'h-nour').filter((x) => x.kind === 'gap'), [], 'our waste: nothing on its statement');
});

test('no printing in house (picture ni-w4a): the gap is the printer\'s or workshop\'s at once; Management makes it ours, whole or piece by piece, and back', () => {
  const db = shop();
  const o = order20(db);
  const ho = handOver(db, o);
  const before = books(db);
  const r = whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 9, spoiled: 1 }, { materialId: 'm-tee', variantId: W_L, good: 8, spoiled: 1, missing: 1 }] });
  const wr = whHouse.applyBack(db, ho, { ...r, date: '2026-12-16', at: at('2026-12-16', 12), by: 'mahmoud', newId });
  // Booked as it is saved: 3 × 95 = 285 off what we owe Al Nour (the picture's numbers).
  assert.deepStrictEqual([wr.status, wr.decision.byDefault, wr.decision.chargedCost, wr.decision.wastedCost], ['done', true, 285, 0]);
  let b = books(db);
  assert.deepStrictEqual([Math.round((b.b2150 - before.b2150) * 100) / 100, Math.round((b.b5400 - before.b5400) * 100) / 100, b.b1300 === b.value], [285, 0, true]);
  assert.deepStrictEqual(finance.entriesOf(db, 'h-nour').filter((x) => x.kind === 'gap').map((x) => x.credit), [95, 190]);
  assert.strictEqual(whHouse.cleanDecision(wr, { pays: 'waste' }).error, 'whGapDecided', 'not waiting: the decision route says so');
  // What a change takes: the same as a decision, and not what is booked already.
  const err = (body) => whHouse.cleanChange(wr, body, db).error;
  assert.strictEqual(err({}), 'whGapLines');
  assert.strictEqual(err({ pays: 'house' }), 'whGapSame');
  assert.strictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, house: 1 }, { materialId: 'm-tee', variantId: W_L, house: 2 }] }), 'whGapSame');
  assert.strictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, house: 0.5, waste: 0.5 }, { materialId: 'm-tee', variantId: W_L, house: 2 }] }), 'whWhole', 'pieces are whole');
  // Piece by piece: one white L was our mistake (the file), the rest stays the printer's.
  let c = whHouse.cleanChange(wr, { lines: [{ materialId: 'm-tee', variantId: W_M, house: 1 }, { materialId: 'm-tee', variantId: W_L, house: 1, waste: 1 }] }, db);
  whHouse.applyChange(db, wr, { ...c, date: '2026-12-17', at: at('2026-12-17', 9), by: 'Management' });
  assert.deepStrictEqual(wr.decision.lines.map((l) => [l.variantId, l.charged, l.wasted, l.chargedCost, l.wastedCost]), [[W_M, 1, 0, 95, 0], [W_L, 1, 1, 95, 95]]);
  assert.deepStrictEqual([wr.decision.chargedCost, wr.decision.wastedCost, wr.decision.byDefault], [190, 95, true]);
  assert.deepStrictEqual(wr.decision.changes.map((x) => [x.date, x.by, x.was.map((w) => [w.charged, w.wasted])]), [['2026-12-17', 'Management', [[1, 0], [2, 0]]]]);
  assert.ok(!whHouse.chargedByDefault(wr) && whHouse.decidedByMg(wr), 'his now: off the «الموافقات» list, its photos closed');
  // The white L's move carved in two: one stays a charge, one is our waste, each on the return's day and at its cost.
  const mine = db.stockMoves.filter((x) => x.noteId === wr.id && (x.kind === 'charge' || x.kind === 'waste'));
  assert.deepStrictEqual(mine.map((x) => [x.variantId, x.kind, x.qty, x.cost, x.date, x.partyId || null]).sort(), [[W_L, 'charge', 1, 95, '2026-12-16', 'h-nour'], [W_L, 'waste', 1, 95, '2026-12-16', null], [W_M, 'charge', 1, 95, '2026-12-16', 'h-nour']].sort());
  assert.deepStrictEqual(mine.find((x) => x.kind === 'waste').changes.map((x) => [x.from, x.by]), [['charge', 'Management']]);
  b = books(db);
  assert.deepStrictEqual([Math.round((b.b2150 - before.b2150) * 100) / 100, Math.round((b.b5400 - before.b5400) * 100) / 100, b.b1300 === b.value], [190, 95, true]);
  assert.deepStrictEqual(finance.entriesOf(db, 'h-nour').filter((x) => x.kind === 'gap').map((x) => x.credit).sort(), [95, 95], 'one L back off its statement');
  // «خليها علينا»: the whole gap ours.
  c = whHouse.cleanChange(wr, { pays: 'waste' }, db);
  whHouse.applyChange(db, wr, { ...c, date: '2026-12-17', at: at('2026-12-17', 10), by: 'Management' });
  assert.deepStrictEqual([wr.decision.chargedCost, wr.decision.wastedCost, wr.decision.changes.length], [0, 285, 2]);
  assert.deepStrictEqual(finance.entriesOf(db, 'h-nour').filter((x) => x.kind === 'gap'), [], 'nothing on its statement');
  b = books(db);
  assert.deepStrictEqual([Math.round((b.b2150 - before.b2150) * 100) / 100, Math.round((b.b5400 - before.b5400) * 100) / 100, b.b1300 === b.value], [0, 285, true]);
  // And back to the printer, whole: every piece's cost as it was.
  c = whHouse.cleanChange(wr, { pays: 'house' }, db);
  whHouse.applyChange(db, wr, { ...c, date: '2026-12-17', at: at('2026-12-17', 11), by: 'Management' });
  assert.deepStrictEqual([wr.decision.chargedCost, wr.decision.wastedCost], [285, 0]);
  assert.strictEqual(finance.balanceOf(finance.entriesOf(db, 'h-nour')), -285);
  b = books(db);
  assert.deepStrictEqual([Math.round((b.b2150 - before.b2150) * 100) / 100, Math.round((b.b5400 - before.b5400) * 100) / 100, b.b1300 === b.value], [285, 0, true]);
  // A remade item's good pieces (its use moves turned waste) are never taken for the gap's.
  stock.itemBack(db, 'it1', { remade: true, at: at('2026-12-18'), note: 'crooked' });
  c = whHouse.cleanChange(wr, { pays: 'waste' }, db);
  whHouse.applyChange(db, wr, { ...c, date: '2026-12-18', at: at('2026-12-18', 11), by: 'Management' });
  assert.deepStrictEqual([wr.decision.chargedCost, wr.decision.wastedCost], [0, 285], 'the 17 remade pieces are not counted in');
  b = books(db);
  assert.strictEqual(b.b1300, b.value);
});

test('a hand-over made by mistake is cancelled before anything came back: its pieces back on our shelf', () => {
  const db = shop();
  const o = order20(db);
  const ho = handOver(db, o);
  const r = whHouse.cancelHandover(db, ho, { date: '2026-12-14', at: at('2026-12-14', 14), by: 'karim', newId });
  assert.strictEqual(r.status, 'cancelled');
  assert.deepStrictEqual([qty(db, W_M, 'main'), qty(db, W_L, 'main'), qty(db, W_M, 'h-nour')], [20, 12, 0]);
  assert.strictEqual(whHouse.cancelHandover(db, ho, { date: '2026-12-14', at: at('2026-12-14', 15), newId }).error, 'whHandoverCancelled');
  assert.deepStrictEqual(whHouse.planLeft(db, o.items[0], ARGS).map((l) => l.qty), [10, 10], 'reserved in full again');
  assert.strictEqual(whHouse.cleanBack(db, ho, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 1 }] }).error, 'whHandoverCancelled');
  const ho2 = handOver(db, o);
  whHouse.applyBack(db, ho2, { ...whHouse.cleanBack(db, ho2, { lines: [{ materialId: 'm-tee', variantId: W_M, good: 1 }] }), date: '2026-12-15', at: at('2026-12-15'), newId });
  assert.strictEqual(whHouse.cancelHandover(db, ho2, { date: '2026-12-15', at: at('2026-12-15', 11), newId }).error, 'whHandoverBack');
});

test('no printing in house (picture ni-w1a, proposal 3): one slip for two jobs to the same printer, each line its job; back, cancelled and reserved per job', () => {
  const db = shop();
  const o = order20(db);
  const o2 = { id: 'o2', number: 'POD-1317', createdAt: at('2026-12-03'), items: [{ id: 'it2', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: 4, size: { id: 'M' }, color: { id: 'white' } }], status: 'queued' }] };
  db.orders.push(o2);
  const JOBS = [{ itemId: 'it1' }, { itemId: 'it2' }];
  const err = (b) => { const r = whHouse.cleanSlip(db, { houseId: 'nour', ...b }, { jobs: JOBS, parties: PARTIES, productOf }); return [r.error, r.params]; };
  assert.deepStrictEqual(err({ lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1 }] })[0], 'whSlipJob', 'with two jobs, each line says whose');
  assert.deepStrictEqual(err({ lines: [{ itemId: 'nope', materialId: 'm-tee', variantId: W_M, qty: 1 }] })[0], 'whSlipJob');
  assert.deepStrictEqual(err({ lines: [{ itemId: 'it1', materialId: 'm-tee', variantId: W_M, qty: 1 }, { itemId: 'it1', materialId: 'm-tee', variantId: W_M, qty: 1 }] })[0], 'whVariant', 'a line twice for one job');
  // (The same piece for both jobs: what they take together is checked: 20 white M on the shelf.)
  assert.deepStrictEqual(err({ lines: [{ itemId: 'it1', materialId: 'm-tee', variantId: W_M, qty: 17 }, { itemId: 'it2', materialId: 'm-tee', variantId: W_M, qty: 4 }] }), ['whNotOnShelf', { name: { en: 'Tee blank · White M', ar: 'Tee blank · أبيض M' }, have: 20 }]);
  // (A line with none on it is dropped: the panel's «٠».)
  const none = whHouse.cleanSlip(db, { houseId: 'nour', lines: [{ itemId: 'it2', materialId: 'm-tee', variantId: W_M, qty: 0 }] }, { jobs: JOBS, parties: PARTIES, productOf });
  assert.deepStrictEqual(none.lines, []);
  const lines = [{ itemId: 'it1', materialId: 'm-tee', variantId: W_M, qty: 10 }, { itemId: 'it1', materialId: 'm-tee', variantId: W_L, qty: 10 }, { itemId: 'it2', materialId: 'm-tee', variantId: W_M, qty: 4 }];
  const r = whHouse.cleanSlip(db, { houseId: 'nour', due: '2026-12-16', lines }, { jobs: JOBS, parties: PARTIES, productOf });
  assert.ok(!r.error, r.error);
  const ho = whHouse.applySlip(db, { ...r, jobs: [{ order: o, item: o.items[0] }, { order: o2, item: o2.items[0], jobId: 'j2' }], date: '2026-12-14', at: at('2026-12-14', 11), by: 'ahmed', newId });
  assert.deepStrictEqual([ho.no, ho.itemId, ho.orderNo, ho.due], ['WS-0001', 'it1', 'POD-1316, POD-1317', '2026-12-16']);
  assert.deepStrictEqual(ho.jobs, [{ itemId: 'it1', orderNo: 'POD-1316' }, { itemId: 'it2', orderNo: 'POD-1317', jobId: 'j2' }]);
  assert.deepStrictEqual(ho.lines.map((l) => [l.itemId, l.orderNo, l.variantId, l.qty]), [['it1', 'POD-1316', W_M, 10], ['it1', 'POD-1316', W_L, 10], ['it2', 'POD-1317', W_M, 4]]);
  assert.deepStrictEqual(whHouse.jobsOf(ho).map((j) => j.itemId), ['it1', 'it2']);
  assert.deepStrictEqual([qty(db, W_M, 'main'), qty(db, W_M, 'h-nour'), qty(db, W_L, 'h-nour')], [6, 14, 10]);
  // Each job holds its own: neither is reserved again, each item's lines apart.
  assert.deepStrictEqual(whHouse.handoversOf(db, 'it2').map((x) => x.no), ['WS-0001']);
  assert.deepStrictEqual([...whHouse.heldFor(db, 'it2')], [[whHouse.keyOf('m-tee', W_M), 4]]);
  const both = [{ order: o, item: o.items[0], args: ARGS }, { order: o2, item: o2.items[0], args: { ...ARGS, pieces: 4 } }];
  assert.deepStrictEqual(whOut.reservations(db, both).byMaterial.get('m-tee'), undefined, 'nothing reserved: the printer holds both');
  assert.deepStrictEqual(whHouse.linesLeft(db, ho, 'it2').map((l) => [l.itemId, l.left]), [['it2', 4]]);
  // Back: the same piece for both jobs, each on its own line; good used for its own job; the gap per piece.
  const bad = whHouse.cleanBack(db, ho, { lines: [{ itemId: 'it2', materialId: 'm-tee', variantId: W_M, good: 5 }] });
  assert.deepStrictEqual(bad.error, 'whBackTooMany');
  const b = whHouse.cleanBack(db, ho, { lines: [{ itemId: 'it1', materialId: 'm-tee', variantId: W_M, good: 9, spoiled: 1 }, { itemId: 'it2', materialId: 'm-tee', variantId: W_M, good: 3, missing: 1 }] });
  assert.ok(!b.error, b.error);
  const wr = whHouse.applyBack(db, ho, { ...b, date: '2026-12-16', at: at('2026-12-16', 12), by: 'mahmoud', newId });
  assert.deepStrictEqual(wr.jobs, ho.jobs);
  assert.deepStrictEqual(db.stockMoves.filter((x) => x.kind === 'use' && x.workshop).map((x) => [x.itemId, x.orderNo, x.qty]), [['it1', 'POD-1316', 9], ['it2', 'POD-1317', 3]]);
  assert.deepStrictEqual(wr.gap.lines.map((g) => [g.variantId, g.spoiled, g.missing, g.cost]), [[W_M, 1, 1, 190]], 'one line per piece, whichever job');
  assert.deepStrictEqual(whHouse.linesLeft(db, ho).map((l) => [l.itemId, l.variantId, l.left]), [['it1', W_M, 0], ['it1', W_L, 10], ['it2', W_M, 0]]);
  assert.strictEqual(ho.status, 'out', 'the L are still out');
  // A second slip for both, cancelled: the same piece for both jobs comes back together.
  const r2 = whHouse.cleanSlip(db, { houseId: 'nour', lines: [{ itemId: 'it1', materialId: 'm-tee', variantId: W_L, qty: 1 }, { itemId: 'it2', materialId: 'm-tee', variantId: W_L, qty: 1 }] }, { jobs: JOBS, parties: PARTIES, productOf });
  const ho2 = whHouse.applySlip(db, { ...r2, jobs: [{ order: o, item: o.items[0] }, { order: o2, item: o2.items[0] }], date: '2026-12-15', at: at('2026-12-15'), newId });
  assert.deepStrictEqual([qty(db, W_L, 'main'), qty(db, W_L, 'h-nour')], [0, 12]);
  const c = whHouse.cancelHandover(db, ho2, { date: '2026-12-15', at: at('2026-12-15', 11), newId });
  assert.ok(!c.error, c.error);
  assert.deepStrictEqual([qty(db, W_L, 'main'), qty(db, W_L, 'h-nour'), ho2.status], [2, 10, 'cancelled']);
  // One job's lines only: a slip as before, with no `jobs`.
  const one = whHouse.cleanSlip(db, { houseId: 'nour', lines: [{ itemId: 'it2', materialId: 'm-tee', variantId: W_M, qty: 1 }, { itemId: 'it1', materialId: 'm-tee', variantId: W_M, qty: 0 }] }, { jobs: JOBS, parties: PARTIES, productOf });
  const ho3 = whHouse.applySlip(db, { ...one, jobs: [{ order: o, item: o.items[0] }, { order: o2, item: o2.items[0], jobId: 'j2' }], date: '2026-12-15', at: at('2026-12-15', 12), newId });
  assert.deepStrictEqual([ho3.itemId, ho3.orderNo, ho3.jobId, ho3.jobs, ho3.lines[0].itemId], ['it2', 'POD-1317', 'j2', undefined, undefined]);
});
