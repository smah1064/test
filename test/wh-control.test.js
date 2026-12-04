'use strict';

// «المخزن» stage 4, control (src/wh-control.js; docs/warehouse/how-it-works.md §5; W-48 to W-53): blind counts (the
// month's full count, the week's spot check, a count of chosen lines), a difference put in at once or waiting for
// Management (approve, count again, reject); waste, at once or once approved; a customer return back to stock at the
// piece's own cost (Dr 1300 / Cr 5100); a ready-made piece issued for an item, which then takes nothing more.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whControl = require('../src/wh-control');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const round = (n) => Math.round(n * 100) / 100;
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

test('weeks: ISO weeks from Monday, the week\'s Thursday naming its year; the month\'s last day', () => {
  assert.deepStrictEqual(['2026-12-02', '2026-12-06', '2026-12-07', '2026-12-28', '2027-01-01', '2027-01-04'].map(whControl.weekOf), ['2026-W49', '2026-W49', '2026-W50', '2026-W53', '2026-W53', '2027-W01']);
  assert.deepStrictEqual([whControl.mondayOf('2026-12-02'), whControl.mondayOf('2026-12-06'), whControl.monthEnd('2026-12'), whControl.monthEnd('2028-02')], ['2026-11-30', '2026-11-30', '2026-12-31', '2028-02-29']);
});

test('counts: what is counted; the month\'s, the week\'s and chosen lines; one open at a time; the week\'s pick holds all week', () => {
  const db = shop();
  // (Every line of every item first counted; a «الورشة بتوفّره» line holding nothing isn't; nor an item never counted.)
  const all = whControl.countableLines(db, productOf).map(key).sort();
  assert.deepStrictEqual(all, [`m-ready|${B_L}`, `m-ready|${B_M}`, `m-ready|${W_L}`, `m-ready|${W_M}`, `m-tee|${B_M}`, `m-tee|${W_L}`, `m-tee|${W_M}`].sort());
  const err = (b) => whControl.startCount(db, { ...b, ...ctx(), productOf }).error;
  assert.strictEqual(err({ kind: 'yearly' }), 'whCountKind');
  assert.strictEqual(err({ kind: 'free', lines: [] }), 'whCountEmpty');
  assert.strictEqual(err({ kind: 'free', lines: [{ materialId: 'm-new', variantId: '' }] }), 'whCountLine');
  assert.strictEqual(err({ kind: 'free', lines: [{ materialId: 'm-tee', variantId: B_L }] }), 'whCountLine');
  const month = whControl.startCount(db, { kind: 'month', ...ctx(), productOf }).note;
  assert.match(month.no, /^CNT-\d{4}$/);
  assert.deepStrictEqual([month.kind, month.month, month.status, month.lines.length, month.lines.every((l) => l.status === 'open')], ['month', '2026-12', 'open', 7, true]);
  assert.strictEqual(whControl.startCount(db, { kind: 'month', ...ctx(13), productOf }).note.id, month.id, 'the month\'s count already open comes back');
  assert.deepStrictEqual(whControl.monthCount(db, D), { month: '2026-12', due: '2026-12-31', noteId: month.id, status: 'open', done: false });
  // (A line is in one count at a time (review, 2 Dec): the month's holds every line now: no spot check, no chosen line.)
  assert.strictEqual(err({ kind: 'spot' }), 'whCountEmpty');
  const busy = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], ...ctx(), productOf });
  assert.deepStrictEqual([busy.error, busy.params.no], ['whCountBusy', month.no]);
  const shelf = (l) => stock.stockOf(db, l.materialId, { variantId: l.variantId, placeId: stock.MAIN }).qty;
  whControl.saveCount(db, month, { lines: month.lines.map((l) => ({ materialId: l.materialId, variantId: l.variantId, counted: Math.max(0, shelf(l)) })), ...ctx(12) });
  assert.strictEqual(month.status, 'done');
  // (The spot check: up to 5 lines; the same all week, whatever moves during it.)
  const spot = whControl.spotPick(db, D, productOf);
  assert.deepStrictEqual([spot.week, spot.from, spot.lines.length], ['2026-W49', '2026-11-30', 5]);
  assert.ok(spot.lines.every((l) => all.includes(key(l))));
  assert.strictEqual(new Set(spot.lines.map(key)).size, 5);
  stock.consume(db, { materialId: 'm-tee', qty: 1, kind: 'waste', date: '2026-12-03', at: at('2026-12-03'), id: newId(), variantId: W_M });
  assert.deepStrictEqual(whControl.spotPick(db, '2026-12-06', productOf), spot);
  const s = whControl.startCount(db, { kind: 'spot', ...ctx(), productOf }).note;
  assert.deepStrictEqual([s.week, s.lines.map(key)], ['2026-W49', spot.lines.map(key)]);
  const other = whControl.countableLines(db, productOf).find((l) => !spot.lines.map(key).includes(key(l)));
  const free = whControl.startCount(db, { kind: 'free', lines: [other, other].map((l) => ({ materialId: l.materialId, variantId: l.variantId })), ...ctx(), productOf }).note;
  assert.deepStrictEqual(free.lines.map(key), [key(other)], 'a line sent twice is counted once');
});

test('a blind count: no system number until saved; a match done, a difference put in at once (5400), or waiting for Management: approve, count again, reject', () => {
  const db = shop();
  const before = books(db);
  const note = whControl.startCount(db, { kind: 'free', lines: [W_M, W_L, B_M].map((v) => ({ materialId: 'm-tee', variantId: v })), ...ctx(), productOf }).note;
  const blind = whControl.countView(note);
  assert.ok(blind.lines.every((l) => !('system' in l) && !('diff' in l) && !('counted' in l)), 'blind (W-48)');
  const save = (lines, needsOk = false, h = 12) => whControl.saveCount(db, note, { lines, needsOk, ...ctx(h) });
  assert.strictEqual(save([]).error, 'whCountEmpty');
  assert.strictEqual(save([{ materialId: 'm-tee', variantId: B_L, counted: 1 }]).error, 'whCountLine');
  assert.strictEqual(save([{ materialId: 'm-tee', variantId: W_M, counted: -1 }]).error, 'badQty');
  // (White M matches; white L is 2 short, put in at once: its first in, first out cost, Dr 5400.)
  const r = save([{ materialId: 'm-tee', variantId: W_M, counted: 20 }, { materialId: 'm-tee', variantId: W_L, counted: 10 }]);
  assert.deepStrictEqual(r.saved.map((l) => [l.status, l.system, l.counted, l.diff]), [['ok', 20, 20, 0], ['applied', 12, 10, -2]]);
  assert.strictEqual(r.saved[1].value, 190);
  assert.deepStrictEqual([qty(db, W_M), qty(db, W_L)], [20, 10]);
  assert.strictEqual(db.stockCounts.slice(-1)[0].noteId, note.id);
  assert.strictEqual(save([{ materialId: 'm-tee', variantId: W_M, counted: 21 }]).error, 'whCountSaved');
  let b = books(db);
  assert.deepStrictEqual([b.b5400 - before.b5400, b.b1300, b.value], [190, b.value, b.value]);
  // (Black M: 1 found where the system has none. The person's «فرق الجرد محتاج موافقة» is ticked: it waits.)
  save([{ materialId: 'm-tee', variantId: B_M, counted: 1 }], true);
  const bm = note.lines.find((l) => l.variantId === B_M);
  assert.deepStrictEqual([bm.status, bm.system, bm.diff, bm.value, note.status, qty(db, B_M)], ['waiting', 0, 1, 95, 'waiting', 0]);
  assert.deepStrictEqual(whControl.waitingCounts(db).map((x) => x.id), [note.id]);
  // (Management: count it again. The line is blind again, its first try kept.)
  const d = (body, h) => whControl.decideCount(db, note, body, { ...ctx(h), by: 'ezzat' });
  assert.strictEqual(d({ lines: [{ materialId: 'm-tee', variantId: W_M, decision: 'approve' }] }, 13).error, 'whCountDecision', 'a line not waiting');
  assert.strictEqual(d({ all: 'maybe' }, 13).error, 'whCountDecision');
  d({ lines: [{ materialId: 'm-tee', variantId: B_M, decision: 'again' }] }, 13);
  assert.deepStrictEqual([bm.status, bm.tries.length, bm.tries[0].counted, bm.tries[0].decided.by, 'system' in bm, note.status], ['recount', 1, 1, 'ezzat', false, 'open']);
  assert.deepStrictEqual(whControl.countView(note).lines.find((l) => l.variantId === B_M), { materialId: 'm-tee', variantId: B_M, status: 'recount', tries: 1 });
  // (Counted again: still 1. Approved: a surplus at the zero-stock price, Cr 5400.)
  save([{ materialId: 'm-tee', variantId: B_M, counted: 1 }], true, 14);
  assert.strictEqual(bm.status, 'waiting');
  d({ all: 'approve' }, 15);
  assert.deepStrictEqual([bm.status, bm.decided.decision, note.status, qty(db, B_M)], ['applied', 'approve', 'done', 1]);
  assert.strictEqual(d({ all: 'approve' }, 16).error, 'whCountDecided');
  assert.strictEqual(save([{ materialId: 'm-tee', variantId: W_M, counted: 1 }]).error, 'whCountClosed');
  b = books(db);
  assert.deepStrictEqual([b.b5400 - before.b5400, b.b1300, b.value], [95, b.value, b.value]);
  // (Another count, rejected: nothing moves.)
  const again = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], ...ctx(), productOf }).note;
  whControl.saveCount(db, again, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 15 }], needsOk: true, ...ctx(17) });
  whControl.decideCount(db, again, { all: 'reject' }, { ...ctx(18), by: 'ezzat' });
  assert.deepStrictEqual([again.lines[0].status, again.status, qty(db, W_M)], ['rejected', 'done', 20]);
  assert.deepStrictEqual(books(db).b5400, b.b5400);
});

test('waste: a reason and lines; taken at once (5400), or waiting with its value until Management approves or rejects', () => {
  const db = shop();
  const before = books(db);
  const clean = (b) => whControl.cleanWaste(db, b, { productOf });
  assert.strictEqual(clean({ lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1 }], reason: ' ' }).error, 'whWasteReason');
  assert.strictEqual(clean({ lines: [], reason: 'torn' }).error, 'whWasteEmpty');
  assert.deepStrictEqual(clean({ lines: [{ materialId: 'm-new', variantId: '', qty: 1 }], reason: 'torn' }), { error: 'whNotOpened', params: { name: 'Not counted yet' } });
  const now = whControl.applyWaste(db, { ...clean({ lines: [{ materialId: 'm-tee', variantId: W_M, qty: 2 }], reason: 'torn on the press', note: 'two in the bin' }), ...ctx() });
  assert.deepStrictEqual([now.no, now.status, now.reason, now.note, now.lines[0].cost, qty(db, W_M)], ['WST-0001', 'done', 'torn on the press', 'two in the bin', 190, 18]);
  assert.strictEqual(db.stockMoves.find((m) => m.id === now.lines[0].moveId).noteId, now.id);
  assert.strictEqual(books(db).b5400 - before.b5400, 190);
  // (Waiting: the pieces stay on the shelf until Management decides.)
  const w1 = whControl.applyWaste(db, { ...clean({ lines: [{ materialId: 'm-tee', variantId: W_L, qty: 1 }], reason: 'stained' }), needsOk: true, ...ctx(13) });
  const w2 = whControl.applyWaste(db, { ...clean({ lines: [{ materialId: 'm-tee', variantId: W_L, qty: 3 }], reason: 'stained' }), needsOk: true, ...ctx(14) });
  assert.deepStrictEqual([w1.status, w1.lines[0].value, qty(db, W_L), whControl.waitingWaste(db).length], ['waiting', 95, 12, 2]);
  whControl.decideWaste(db, w1, { approve: false, why: 'it washes out', ...ctx(15), by: 'ezzat' });
  whControl.decideWaste(db, w2, { approve: true, ...ctx(16), by: 'ezzat' });
  assert.deepStrictEqual([w1.status, w1.decided.why, w2.status, w2.lines[0].cost, qty(db, W_L)], ['rejected', 'it washes out', 'done', 285, 9]);
  assert.strictEqual(whControl.decideWaste(db, w2, { approve: true, ...ctx(17) }).error, 'whWasteDecided');
  const b = books(db);
  assert.deepStrictEqual([b.b5400 - before.b5400, b.b1300], [475, b.value]);
});

test('a customer return: only once shipped, only what the item used; to stock at the piece\'s own cost (Dr 1300 / Cr 5100); waste or a sample stays used', () => {
  const db = shop();
  const o = { id: 'o1', number: 'POD-1400', createdAt: at(D), items: [{ id: 'it1', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: 2, size: { id: 'M' }, color: { id: 'white' } }], status: 'done' }] };
  db.orders.push(o);
  stock.useForItem(db, o.items[0], { pieces: 2, sides: 1, date: D, at: at(D), newId, orderNo: o.number });
  assert.strictEqual(qty(db, W_M), 18);
  // (A plain blank sold unprinted (its design `kind: 'blank'`): back to its blank. W-95: a made piece waits for Management.)
  db.designs = { d1: { id: 'd1', kind: 'blank' } };
  o.items[0].designId = 'd1';
  const clean = (b) => whControl.cleanReturn(db, o, 'it1', b);
  const back = (lines) => ({ lines, reason: 'wrong size' });
  assert.strictEqual(clean(back([{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'stock' }])).error, 'whReturnNotShipped');
  o.shipment = { shippedAt: at('2026-12-05') };
  assert.strictEqual(clean(back([])).error, 'whReturnEmpty');
  assert.strictEqual(clean(back([{ materialId: 'm-tee', variantId: W_L, qty: 1, to: 'stock' }])).error, 'whReturnLine');
  assert.strictEqual(clean(back([{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'bin' }])).error, 'whReturnTo');
  assert.deepStrictEqual(clean(back([{ materialId: 'm-tee', variantId: W_M, qty: 2, to: 'stock' }, { materialId: 'm-tee', variantId: W_M, qty: 1, to: 'waste' }])), { error: 'whReturnTooMany', params: { name: 'Tee blank', left: 2 } });
  const before = books(db);
  assert.deepStrictEqual([before.b5100, before.b1320], [190, 0], 'shipped: its cost is out of 1320, in 5100');
  const r = clean(back([{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'stock' }]));
  const n1 = whControl.applyReturn(db, { order: o, item: o.items[0], ...r, date: '2026-12-08', at: at('2026-12-08'), by: 'mahmoud', newId });
  assert.deepStrictEqual([n1.no, n1.orderNo, n1.reason, n1.lines[0].to, n1.lines[0].unitCost, qty(db, W_M)], ['RT-0001', 'POD-1400', 'wrong size', 'stock', 95, 19]);
  const lot = db.stockLots.find((l) => l.id === n1.lines[0].lotId);
  assert.deepStrictEqual([lot.source, lot.unitCost, lot.noteId, lot.orderNo], ['custReturn', 95, n1.id, 'POD-1400']);
  let b = books(db);
  assert.deepStrictEqual([b.b5100, b.b1300, b.value], [95, b.value, b.value]);
  // (The other one is a sample: recorded, nothing moves. Then nothing is left to come back.)
  const n2 = whControl.applyReturn(db, { order: o, item: o.items[0], ...clean(back([{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'sample' }])), date: '2026-12-08', at: at('2026-12-08', 11), newId });
  assert.deepStrictEqual([n2.lines[0].to, n2.lines[0].lotId, qty(db, W_M)], ['sample', undefined, 19]);
  assert.deepStrictEqual(books(db).b5100, 95);
  assert.deepStrictEqual(whControl.returnable(db, 'it1'), []);
  assert.strictEqual(clean(back([{ materialId: 'm-tee', variantId: W_M, qty: 1, to: 'stock' }])).error, 'whReturnNothing');
});

test('W-95: a made piece back from a customer waits for Management: kept as a ready-made piece at its full cost (Dr ready stock / Cr 5100, 5200), or waste (5400); a kept one can be made waste later', () => {
  for (const keep of [true, false]) {
    const db = shop();
    db.designs = { d9: { id: 'd9', readyFrom: 'lib-9' } };
    const o = { id: 'o9', number: 'POD-1409', createdAt: at(D), items: [{ id: 'it9', productId: 'tee', designId: 'd9', color: { id: 'white' }, size: { id: 'L' }, quantities: [{ qty: 2, size: { id: 'L' }, color: { id: 'white' } }], status: 'done' }] };
    db.orders.push(o);
    stock.useForItem(db, o.items[0], { pieces: 2, sides: 1, date: D, at: at(D), newId, orderNo: o.number });
    db.jobCharges = [{ id: 'j9', itemId: 'it9', partyId: 'h-1', amount: 60, date: D, createdAt: at(D) }];
    o.shipment = { shippedAt: at('2026-12-05') };
    assert.strictEqual(whControl.madeItem(db, o.items[0]), true);
    const r = whControl.cleanReturn(db, o, 'it9', { lines: [{ materialId: 'm-tee', variantId: W_L, qty: 1, to: 'stock' }], reason: 'wrong size' });
    assert.deepStrictEqual([r.made, r.lines[0].to], [true, 'decide'], 'never back as a blank');
    const n = whControl.applyReturn(db, { order: o, item: o.items[0], ...r, readyFrom: 'lib-9', date: '2026-12-08', at: at('2026-12-08'), newId });
    assert.deepStrictEqual([n.status, n.made, n.lines[0].unitCost, n.lines[0].houseCost, qty(db, W_L)], ['waiting', true, 95, 30, 10], 'the blank 95, the printer\'s 60 / 2');
    assert.strictEqual(whControl.returnsWaiting(db), 1);
    assert.strictEqual(whControl.returnCost(n).total, 125);
    const before = books(db);
    const d = whControl.decideReturn(db, n, { keep, date: '2026-12-09', at: at('2026-12-09'), by: 'ezzat', newId, productOf });
    assert.deepStrictEqual([d.note.status, d.note.decided.keep, d.note.decided.cost, whControl.returnsWaiting(db)], ['done', keep, 125, 0]);
    assert.strictEqual(whControl.decideReturn(db, n, { keep, date: '2026-12-09', at: at('2026-12-09'), newId, productOf }).error, 'whReturnDecided');
    const b = books(db);
    assert.strictEqual(b.b1300, b.value, 'the stock account = the stock\'s value');
    if (!keep) {
      assert.deepStrictEqual([d.item, round(b.b5400 - before.b5400), round(before.b5100 - b.b5100)], [null, 125, 95], 'waste: 5400, off 5100 and 5200');
      continue;
    }
    const m = d.item;
    assert.deepStrictEqual([m.kind, m.productId, m.designId, m.returned.orderNo, m.gift, wh.kindGuessed(m), wh.kindOf(db, m)], ['ready', 'tee', 'lib-9', 'POD-1409', true, false, 'ready']);
    assert.deepStrictEqual([qty(db, W_L, m.id), stock.stockOf(db, m.id).value, round(before.b5100 - b.b5100)], [1, 125, 95]);
    assert.ok(wh.openedIds(db).has(m.id), 'no first count needed');
    // (It fills a matching paid order: the same library design, product and size × colour; never another.)
    const o2 = { id: 'o10', number: 'POD-1410', createdAt: at(D), items: [{ id: 'it10', productId: 'tee', color: { id: 'white' }, size: { id: 'L' }, quantities: [{ qty: 1, size: { id: 'L' }, color: { id: 'white' } }], status: 'queued' }] };
    db.orders.push(o2);
    assert.deepStrictEqual(whControl.readyFor(db, o2.items[0], 'lib-9', { pieces: 1 }), { materialId: m.id, lines: [{ variantId: W_L, qty: 1 }] });
    assert.strictEqual(whControl.readyFor(db, o2.items[0], 'lib-8', { pieces: 1 }), null);
    // (Never in a recipe, a bulk issue, a bill or a receipt; nobody makes one by hand.)
    assert.strictEqual(stock.cleanRecipe([{ materialId: m.id, qty: 1 }], { materials: db.materials }).error, 'recipeBlanksOnly');
    assert.strictEqual(require('../src/finance').cleanBill({ partyId: 's1', date: D, lines: [{ materialId: m.id, qty: 1, price: 1 }] }, { materials: db.materials }).error, 'billReadyItem');
    assert.strictEqual(wh.cleanItem(db, { name: 'X', unit: 'piece', kind: 'ready' }).error, 'whItemKind');
    assert.strictEqual(wh.cleanItem(db, { name: m.name, unit: 'piece', note: 'x' }, { products: [TEE], cur: m }).item.returned.orderNo, 'POD-1409', 'saved again: still a returned piece');
    // (Made waste later by Management: all of it left, at its cost, 5400.)
    const w = whControl.wasteReady(db, m, { date: '2026-12-10', at: at('2026-12-10'), by: 'ezzat', newId });
    assert.deepStrictEqual([w.note.type, w.note.status, w.note.returnedReady, qty(db, W_L, m.id)], ['waste', 'done', true, 0]);
    assert.strictEqual(round(books(db).b5400 - b.b5400), 125);
    assert.strictEqual(whControl.wasteReady(db, m, { date: '2026-12-10', at: at('2026-12-10'), newId }).error, 'whNothingLeft');
    assert.strictEqual(whControl.wasteReady(db, db.materials[0], { date: '2026-12-10', at: at('2026-12-10'), newId }).error, 'whNotReturned');
    const e = books(db);
    assert.strictEqual(e.b1300, e.value);
  }
});

test('a ready-made piece: of the item\'s product and ready design, every size on the shelf; issued, the item takes nothing more', () => {
  const db = shop();
  const o = { id: 'o2', number: 'POD-1401', createdAt: at(D), items: [{ id: 'it2', productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: 2, size: { id: 'M' }, color: { id: 'white' } }], status: 'queued' }] };
  db.orders.push(o);
  const it = o.items[0];
  assert.strictEqual(whControl.readyFor(db, it, 'lib-2', { pieces: 2 }), null, 'another design');
  assert.strictEqual(whControl.readyFor(db, it, null, { pieces: 2 }), null, 'not a ready design');
  assert.strictEqual(whControl.readyFor(db, it, 'lib-1', { pieces: 4 }), null, 'only 3 on the shelf');
  assert.deepStrictEqual(whControl.readyFor(db, it, 'lib-1', { pieces: 2 }), { materialId: 'm-ready', lines: [{ variantId: W_M, qty: 2 }] });
  assert.strictEqual(whControl.useReady(db, { order: o, item: it, readyFrom: 'lib-2', args: { pieces: 2 }, ...ctx() }).error, 'whNoReady');
  const r = whControl.useReady(db, { order: o, item: it, readyFrom: 'lib-1', args: { pieces: 2 }, ...ctx() });
  assert.deepStrictEqual([r.note.type, r.note.ready, r.note.no, r.note.orderNo, r.note.lines, qty(db, W_M, 'm-ready')], ['issue', true, 'OUT-0001', 'POD-1401', [{ materialId: 'm-ready', variantId: W_M, qty: 2 }], 1]);
  assert.ok(r.moves.every((m) => m.kind === 'use' && m.itemId === 'it2' && m.noteId === r.note.id));
  assert.strictEqual(stock.tookFor(db, 'it2'), true);
  assert.deepStrictEqual(stock.useForItem(db, it, { pieces: 2, sides: 1, date: D, at: at(D, 15), newId, orderNo: o.number }), [], 'done: no blank taken');
  assert.strictEqual(qty(db, W_M), 20);
  assert.strictEqual(whControl.useReady(db, { order: o, item: it, readyFrom: 'lib-1', args: { pieces: 2 }, ...ctx(16) }).error, 'whIssued');
  const b = books(db);
  assert.deepStrictEqual([b.b1320, b.b1300], [300, b.value], 'its cost waits in 1320 until the order ships (#184)');
});
