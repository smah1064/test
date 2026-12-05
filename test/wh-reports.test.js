'use strict';

// «المخزن» stage 5, QR labels and scanning (src/wh-labels.js; W-54, W-55), and stage 6, reports (src/wh-reports.js;
// W-56 to W-60): what a label holds and a scan finds; the stock's value (= account 1300), one item's moves with what we
// held before, after each and at the end (= the stock), each workshop's losses, slow-moving lines, the count sheet.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whHouse = require('../src/wh-house');
const { gapAsBefore } = require('./helpers/wh-gap-before');
const whControl = require('../src/wh-control');
const whLabels = require('../src/wh-labels');
const whReports = require('../src/wh-reports');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
const B_M = stock.variantKey('black', 'M');
const B_L = stock.variantKey('black', 'L');
const NOUR = { id: 'h-nour', kind: 'house', houseId: 'nour', name: 'Al Nour' };
let n = 0;
const newId = () => `x${++n}`;

/** Tee blanks (white M 20, white L 12; black L the workshop brings), a ready-made tee (white M 3), tape and bags. */
function shop() {
  const db = { orders: [], printHouses: [{ id: 'nour', name: 'Al Nour' }], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] }, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-ready', name: 'Ready tee lib-1', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 150 }], kind: 'ready', mode: 'stock', productId: 'tee', designId: 'lib-1' },
    { id: 'm-tape', name: 'شريط لاصق', unit: 'roll', lowAt: null, suppliers: [{ partyId: 's1', price: 20 }], kind: 'packaging', mode: 'stock' },
    { id: 'm-bags', name: 'أكياس هدايا', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 2 }], kind: 'packaging', mode: 'stock', archived: true },
  ] };
  skus.ensure(db, [TEE]);
  const [tee, ready, tape] = db.materials;
  tee.variants = wh.savedVariants(db, TEE, [{ id: B_L, mode: 'house' }]);
  ready.variants = wh.savedVariants(db, TEE, []);
  const counts = { 'm-tee': { [W_M]: 20, [W_L]: 12 }, 'm-ready': { [W_M]: 3 }, 'm-tape': { '': 10 } };
  for (const m of [tee, ready, tape]) wh.applyOpening(db, wh.linesOf(db, m, m.productId ? TEE : null).map((l) => ({ materialId: m.id, variantId: l.id, counted: counts[m.id][l.id] || 0 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const b1300 = (db) => { ledger._clearCache(); const t = ledger.totals(ledger.build(db)); return Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100; };

test('QR labels: what a label holds, read back; labels for stock items or a receipt note; a scan, a code or a name looked up', () => {
  const db = shop();
  const code = (vid) => wh.linesOf(db, db.materials[0], TEE).find((l) => l.id === vid).code;
  assert.strictEqual(whLabels.qrText('m-tee', W_M), 'WH1:m-tee:white%7CM');
  assert.deepStrictEqual(whLabels.readQr(' WH1:m-tee:white%7CM '), { materialId: 'm-tee', variantId: W_M });
  assert.deepStrictEqual(whLabels.readQr('WH1:m-tape:'), { materialId: 'm-tape', variantId: '' });
  assert.deepStrictEqual([whLabels.readQr('WH1:a:b:c'), whLabels.readQr('1001-02-03'), whLabels.readQr('WH1::x')], [null, null, null]);
  // (Every line of the item but a «الورشة بتوفّره» one holding nothing; copies; only some lines.)
  let r = whLabels.labelsFor(db, productOf, { materialIds: ['m-tee'] });
  assert.deepStrictEqual(r.labels.map((l) => l.variantId).sort(), [W_M, W_L, B_M].sort());
  const wm = r.labels.find((l) => l.variantId === W_M);
  assert.deepStrictEqual([wm.name, wm.line, wm.code, wm.unit, wm.kind, wm.qr], ['Tee blank', 'أبيض M', code(W_M), 'piece', 'blank', 'WH1:m-tee:white%7CM']);
  assert.ok(wm.code, 'the product code on the label');
  assert.strictEqual(whLabels.labelsFor(db, productOf, { materialIds: ['m-tee'], lang: 'en' }).labels.find((l) => l.variantId === W_M).line, 'White M');
  assert.strictEqual(whLabels.labelsFor(db, productOf, { materialIds: ['m-tee', 'm-tape'], copies: 2 }).labels.length, 8);
  assert.deepStrictEqual(whLabels.labelsFor(db, productOf, { materialIds: ['m-tee'], variantIds: [W_L] }).labels.map((l) => l.variantId), [W_L]);
  assert.deepStrictEqual(whLabels.labelsFor(db, productOf, { materialIds: ['m-tape'] }).labels.map((l) => [l.variantId, l.line, l.code, l.qr]), [['', '', '', 'WH1:m-tape:']]);
  assert.strictEqual(whLabels.labelsFor(db, productOf, {}).error, 'whLabelsEmpty');
  assert.strictEqual(whLabels.labelsFor(db, productOf, { materialIds: ['nope'] }).error, 'materialGone');
  // (A receipt note: a label per piece that arrived.)
  const rc = wh.addNote(db, { id: newId(), type: 'receipt', partyId: 's1', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 3 }, { materialId: 'm-tape', variantId: '', qty: 1 }], date: '2026-12-02', at: at('2026-12-02'), status: 'done' });
  assert.deepStrictEqual(whLabels.labelsFor(db, productOf, { noteId: rc.id }).labels.map((l) => l.materialId), ['m-tee', 'm-tee', 'm-tee', 'm-tape']);
  assert.strictEqual(whLabels.labelsFor(db, productOf, { noteId: 'nope' }).error, 'whNoteGone');
  // (Looked up: a label's QR; a product code (a blank and a ready-made piece share it); a name in part, Arabic folded.)
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'WH1:m-tee:white%7CL').map((x) => [x.materialId, x.variantId, x.how]), [['m-tee', W_L, 'qr']]);
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'WH1:gone:x'), []);
  assert.deepStrictEqual(whLabels.lookup(db, productOf, code(W_M)).map((x) => [x.materialId, x.how]), [['m-tee', 'code'], ['m-ready', 'code']]);
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'BLANK').map((x) => x.materialId), ['m-tee', 'm-tee', 'm-tee']);
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'شريط').map((x) => [x.materialId, x.how]), [['m-tape', 'name']]);
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'اكياس'), [], 'archived: left out');
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'ش'), [], 'two letters at least');
  db.materials[3].archived = false;
  assert.deepStrictEqual(whLabels.lookup(db, productOf, 'اكياس').map((x) => x.materialId), ['m-bags'], 'أ read as ا');
});

test('the stock\'s value: on our shelf, at workshops, on the way, by kind; the whole = account 1300', () => {
  const db = shop();
  const ho = whHouse.applyHandover(db, { party: NOUR, order: { number: 'POD-1' }, item: { id: 'it1' }, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 5 }], date: '2026-12-02', at: at('2026-12-02'), by: 'k', newId });
  assert.strictEqual(ho.no, 'WS-0001');
  stock.consume(db, { materialId: 'm-tape', qty: 12, kind: 'use', date: '2026-12-02', at: at('2026-12-02', 11), id: newId(), note: 'bulk:packing' });
  const v = whReports.stockValue(db, productOf);
  const tee = v.items.find((i) => i.materialId === 'm-tee');
  assert.deepStrictEqual([tee.main.qty, tee.houses.qty, tee.way.qty, tee.all.qty, tee.all.value], [27, 5, 0, 32, 3040]);
  assert.deepStrictEqual(tee.lines.find((l) => l.variantId === W_M).houses, { qty: 5, value: 475 });
  assert.ok(tee.lines.every((l) => l.code), 'each line with its code');
  const tape = v.items.find((i) => i.materialId === 'm-tape');
  assert.deepStrictEqual([tape.all.qty, tape.all.value], [-2, -40], 'two rolls used before any came in: owed');
  // (#218: a kind's quantity per unit, never one number across units.)
  // (W-95, the owner's change of 3 Dec 2026: no ready-made pieces in stock; one saved as such reads as a blank until sorted.)
  assert.deepStrictEqual(v.byKind, { blank: { value: 3490, units: [{ unit: 'piece', qty: 35 }] }, packaging: { value: -40, units: [{ unit: 'roll', qty: -2 }] } });
  assert.deepStrictEqual([v.total.all.value, v.total.houses.value], [3450, 475]);
  assert.strictEqual(v.total.all.value, b1300(db));
  assert.strictEqual(v.items[0].materialId, 'm-tee', 'the most value first');
});

test('one item\'s moves: in, out and moved, with what we held before the period, after each move and at its end', () => {
  const db = shop();
  const D = '2026-12-05';
  whControl.applyWaste(db, { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 2 }], reason: 'torn', date: '2026-12-03', at: at('2026-12-03'), by: 'k', newId });
  const ho = whHouse.applyHandover(db, { party: NOUR, order: { number: 'POD-1' }, item: { id: 'it1' }, lines: [{ materialId: 'm-tee', variantId: W_L, qty: 4 }], date: D, at: at(D), by: 'k', newId });
  const cnt = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], date: D, at: at(D, 12), newId, productOf }).note;
  whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 19 }], date: D, at: at(D, 12), by: 'k', newId });
  const all = whReports.movesOf(db, 'm-tee');
  assert.deepStrictEqual([all.heldBefore, all.totalIn, all.totalOut, all.heldAfter], [0, 33, 2, 31], 'the first count\'s 32 and the count\'s 1 in, 2 wasted');
  assert.strictEqual(all.heldAfter, stock.stockOf(db, 'm-tee').qty, 'the end = the stock (every place)');
  assert.deepStrictEqual(all.moves.filter((m) => m.date > '2026-12-01').map((m) => [m.type, m.kind, m.qty, m.noteNo, m.held]),
    [['out', 'waste', -2, 'WST-0001', 30], ['moved', 'transfer', 0, ho.no, 30], ['in', 'count', 1, cnt.no, 31]]);
  const moved = all.moves.find((m) => m.type === 'moved');
  assert.deepStrictEqual([moved.pieces, moved.from.placeId, moved.to.placeId], [4, 'main', 'h-nour']);
  const part = whReports.movesOf(db, 'm-tee', { from: '2026-12-04', to: '2026-12-31' });
  assert.deepStrictEqual([part.heldBefore, part.totalIn, part.totalOut, part.heldAfter, part.moves.length], [30, 1, 0, 31, 2]);
  assert.deepStrictEqual(whReports.periodOf({ from: '2026-12-31', to: '2026-12-01' }), { from: '2026-12-01', to: '2026-12-31' });
  assert.strictEqual(whReports.periodOf({ from: '1/12' }).error, 'badDate');
});

test('losses per workshop: handed over, back good / unused / spoiled / missing, still out, the gaps decided and waiting', () => {
  const db = shop();
  const hand = (lines, d) => whHouse.applyHandover(db, { party: NOUR, order: { number: 'POD-1' }, item: { id: 'it1' }, lines, date: d, at: at(d), by: 'k', newId });
  const back = (ho, lines, d) => {
    const r = whHouse.cleanBack(db, ho, { lines });
    assert.ok(!r.error, r.error);
    return whHouse.applyBack(db, ho, { ...r, date: d, at: at(d, 15), by: 'k', newId });
  };
  const h1 = hand([{ materialId: 'm-tee', variantId: W_M, qty: 6 }], '2026-12-02');
  const b1 = back(h1, [{ materialId: 'm-tee', variantId: W_M, good: 3, spoiled: 1, missing: 1, unused: 1 }], '2026-12-04');
  // (Two gaps saved before no printing in house: one Management decided, one waiting; then one charged by default.)
  gapAsBefore(db, b1);
  whHouse.applyDecision(db, b1, { lines: [{ materialId: 'm-tee', variantId: W_M, house: 1, waste: 1 }], date: '2026-12-05', at: at('2026-12-05'), by: 'ezzat', newId });
  const h2 = hand([{ materialId: 'm-tee', variantId: W_L, qty: 4 }], '2026-12-06');
  gapAsBefore(db, back(h2, [{ materialId: 'm-tee', variantId: W_L, good: 1, spoiled: 1 }], '2026-12-07'));
  const [r] = whReports.houseLosses(db);
  assert.deepStrictEqual([r.partyId, r.handovers, r.handed, r.good, r.unused, r.spoiled, r.missing, r.stillOut], ['h-nour', 2, 10, 4, 1, 2, 1, 2]);
  assert.deepStrictEqual([r.charged, r.wasted, r.chargedCost, r.wastedCost, r.gapWaiting, r.gapWaitingCost], [1, 1, 95, 95, 1, 95]);
  assert.strictEqual(r.lossRate, 37.5, '(2 spoiled + 1 missing) ÷ 8 back');
  const [early] = whReports.houseLosses(db, { from: '2026-12-01', to: '2026-12-05' });
  assert.deepStrictEqual([early.handovers, early.handed, early.good, early.gapWaiting], [1, 6, 3, 0]);
  // Saved since (picture ni-w4a): charged to the workshop at once.
  const h3 = hand([{ materialId: 'm-tee', variantId: W_L, qty: 2 }], '2026-12-08');
  back(h3, [{ materialId: 'm-tee', variantId: W_L, good: 1, missing: 1 }], '2026-12-09');
  const [r3] = whReports.houseLosses(db);
  assert.deepStrictEqual([r3.charged, r3.chargedCost, r3.wasted, r3.gapWaiting], [2, 190, 1, 1]);
});

test('slow-moving lines: on our shelf, not used for the days asked; the count sheet: every line, blind, blanks first', () => {
  const db = shop();
  stock.useForItem(db, { id: 'it9', productId: 'tee', color: { id: 'white' }, size: { id: 'M' } }, { pieces: 1, sides: 1, date: '2027-01-20', at: at('2027-01-20'), newId, orderNo: 'POD-9' });
  const slow = whReports.slowLines(db, productOf, { days: 60, today: '2027-02-15' });
  assert.deepStrictEqual(slow.map((l) => [l.materialId, l.variantId, l.qty, l.lastUsed]), [['m-tee', W_L, 12, null], ['m-ready', W_M, 3, null], ['m-tape', '', 10, null]]);
  assert.deepStrictEqual(whReports.slowLines(db, productOf, { days: 60, today: '2027-01-15' }), [], 'in stock for less than 60 days');
  const sheet = whReports.countSheet(db, productOf, { today: '2026-12-29' });
  assert.deepStrictEqual([sheet.month, sheet.due, sheet.noteId], ['2026-12', '2026-12-31', null]);
  assert.deepStrictEqual(sheet.lines.map((l) => l.kind).slice(0, 3), ['blank', 'blank', 'blank']);
  assert.ok(sheet.lines.some((l) => l.materialId === 'm-tee'));
  assert.deepStrictEqual(sheet.lines.map((l) => l.materialId).slice(-1), ['m-tape']);
  assert.strictEqual(sheet.lines.length, 8);
  assert.ok(sheet.lines.every((l) => !('qty' in l) && !('system' in l) && !('counted' in l)), 'blind');
});

test('phase 2, stage 5: slow lines, workshop losses, labels and the count sheet, per place', () => {
  const db = shop();
  db.whPlaces = [{ id: 'p-nasr', name: { en: 'Nasr', ar: 'نصر' }, createdAt: at('2026-12-01') }];
  db.materials.find((m) => m.id === 'm-tape').location = 'A-1';
  db.materials.find((m) => m.id === 'm-tape').locationAt = { 'p-nasr': 'B-7' };
  // (4 rolls of tape and 6 white M tees to Nasr on 2 Dec; main uses a roll in January; Nasr hands 2 tees to Al Nour.)
  stock.transfer(db, { materialId: 'm-tape', qty: 4, from: { placeId: 'main' }, to: { placeId: 'p-nasr' }, date: '2026-12-02', at: at('2026-12-02'), id: newId() });
  stock.transfer(db, { materialId: 'm-tee', qty: 6, from: { variantId: W_M, placeId: 'main' }, to: { variantId: W_M, placeId: 'p-nasr' }, date: '2026-12-02', at: at('2026-12-02'), id: newId() });
  stock.transfer(db, { materialId: 'm-tape', qty: 1, from: { placeId: 'main' }, to: { placeId: 'h-nour' }, date: '2027-01-10', at: at('2027-01-10'), id: newId() });
  whHouse.applyHandover(db, { party: NOUR, order: { number: 'POD-2' }, item: { id: 'it2' }, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 2 }], date: '2026-12-20', at: at('2026-12-20'), by: 'k', newId, placeId: 'p-nasr' });
  const slow = whReports.slowLines(db, productOf, { days: 60, today: '2027-02-15', at: ['main', 'p-nasr'] });
  const said = slow.map((l) => [l.placeId, l.materialId, l.variantId, l.qty]);
  // (Main's tape went to a workshop on 10 Jan: not slow there. Nasr's tape never moved: slow there. Nasr's tees were
  // handed over on 20 Dec, more than 60 days before: slow.)
  assert.ok(!said.some((x) => x[0] === 'main' && x[1] === 'm-tape'), JSON.stringify(said));
  assert.ok(said.some((x) => x[0] === 'p-nasr' && x[1] === 'm-tape' && x[3] === 4), JSON.stringify(said));
  assert.ok(said.some((x) => x[0] === 'p-nasr' && x[1] === 'm-tee' && x[2] === W_M && x[3] === 4), JSON.stringify(said));
  assert.deepStrictEqual(whReports.slowLines(db, productOf, { days: 60, today: '2027-02-15', at: ['p-nasr'] }).map((l) => l.placeId).filter((p) => p !== 'p-nasr'), []);
  // Workshop losses: the slip from Nasr is Nasr's, not main's.
  assert.deepStrictEqual(whReports.houseLosses(db, { at: ['p-nasr'] }).map((r) => [r.partyId, r.handed]), [['h-nour', 2]]);
  assert.deepStrictEqual(whReports.houseLosses(db, { at: ['main'] }), []);
  assert.deepStrictEqual(whReports.houseLosses(db).map((r) => r.handed), [2], 'every place: as before');
  // The value: the places add up to the whole, and to 1300.
  const v = whReports.stockValue(db, productOf);
  assert.strictEqual(v.whole, true);
  assert.strictEqual(Math.round((v.total.ours.main.value + v.total.ours['p-nasr'].value + v.total.houses.value) * 100) / 100, v.total.all.value);
  assert.strictEqual(v.total.all.value, b1300(db));
  const vn = whReports.stockValue(db, productOf, { at: ['p-nasr'] });
  assert.deepStrictEqual([vn.whole, vn.total.shown.value, vn.total.all], [false, v.total.ours['p-nasr'].value, undefined]);
  assert.ok(vn.items.every((it) => it.shown && it.all === undefined && it.main === undefined));
  // The shelf on the label and on the count sheet: the place's.
  const lab = (p) => whLabels.labelsFor(db, productOf, { materialIds: ['m-tape'], placeId: p }).labels[0].location;
  assert.deepStrictEqual([lab('main'), lab('p-nasr')], ['A-1', 'B-7']);
  const tapeOn = (p) => whReports.countSheet(db, productOf, { today: '2026-12-29', placeId: p }).lines.find((l) => l.materialId === 'm-tape');
  assert.deepStrictEqual([tapeOn('main').location, tapeOn('p-nasr').location], ['A-1', 'B-7']);
  assert.strictEqual(whReports.countSheet(db, productOf, { today: '2026-12-29', placeId: 'p-nasr' }).placeId, 'p-nasr');
});
