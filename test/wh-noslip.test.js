'use strict';

// No printing in house: a job done with no slip (src/wh-noslip.js; picture 2 «خلصت» من غير إيصال, ni-w2, proposal 7;
// W-96). A job back good from Al Nour with no hand-over slip took its blanks from the shelf when it was marked done:
// it is flagged «اتسلّم للمطبعة/الورشة من غير إيصال», not «اتصرف بدون إذن» (which keeps a plain blank sold unprinted).
// «أكّد»: a hand-over slip after the fact (WS-…, `afterUse`), nothing moves, no piece counted at the printer. «مش من
// رفنا»: the printer used its own blanks (the moves undone, the pieces back, the books make nothing), or the pieces went
// from another of our places (back here, taken there, its slip from there). The days whose month the routes check.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whOut = require('../src/wh-issue');
const whHouse = require('../src/wh-house');
const ns = require('../src/wh-noslip');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'black', name: { en: 'Black', ar: 'أسود' } }, { id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [{ id: 'S', label: { en: 'S', ar: 'S' } }, { id: 'M', label: { en: 'M', ar: 'M' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const B_S = stock.variantKey('black', 'S');
let n = 0;
const newId = () => `x${++n}`;
const NOUR = { houseId: 'nour', houseName: 'مطبعة النور', at: at('2026-12-15', 9), due: '2026-12-17', state: 'back', backAt: at('2026-12-17', 8) };

/** The picture's day: black S 14 on Main's shelf; POD-1401 (black S × 2) back good from Al Nour, no slip. */
function shop() {
  const db = { orders: [], staff: [], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] }, materials: [
    { id: 'm-tee', name: 'Plain cotton T-shirt', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 100 }], kind: 'blank', mode: 'stock', productId: 'tee' },
  ] };
  skus.ensure(db, [TEE]);
  wh.applyOpening(db, wh.linesOf(db, db.materials[0], TEE).map((l) => ({ materialId: 'm-tee', variantId: l.id, counted: l.id === B_S ? 14 : 5 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
/** An order item marked done («سليمة ✓»): its blanks taken from the shelf as src/app.js does (`use`, no note). */
function done(db, no, more = {}, { by = 'أحمد فوزي', day = '2026-12-17', placeId = null } = {}) {
  const it = { id: `i${no}`, productId: 'tee', productName: { en: 'Classic T-shirt', ar: 'تيشيرت كلاسيك' }, color: { id: 'black' }, size: { id: 'S' }, copies: 2, status: 'printed', ...more };
  const o = { id: `o${no}`, number: `POD-${no}`, createdAt: at('2026-12-14'), items: [it] };
  db.orders.push(o);
  const moves = stock.useForItem(db, it, { pieces: it.copies, date: day, at: at(day, 10), newId, orderNo: o.number, by, ...(placeId ? { placeId } : {}) });
  return { o, it, moves };
}
const shelf = (db, placeId = 'main') => stock.stockOf(db, 'm-tee', { variantId: B_S, placeId }).qty;

test('the flag: a job back from a printer with no slip; a plain blank stays «اتصرف بدون إذن»; an issued job is neither', () => {
  const db = shop();
  const a = done(db, 1401, { houseDone: NOUR, houseTrips: [{ ...NOUR, state: 'done' }] });
  // (A plain blank sold unprinted: made by nobody, it never went out.)
  done(db, 1410, { kind: 'blank', copies: 1 });
  // (Issued before it went out: its note says so; nothing to flag.)
  const it3 = { id: 'i1411', productId: 'tee', color: { id: 'black' }, size: { id: 'S' }, copies: 1, status: 'queued' };
  const o3 = { id: 'o1411', number: 'POD-1411', createdAt: at('2026-12-14'), items: [it3] };
  db.orders.push(o3);
  whOut.issueItem(db, { order: o3, item: it3, args: { pieces: 1 }, date: '2026-12-16', at: at('2026-12-16'), newId });
  Object.assign(it3, { status: 'printed', houseDone: NOUR });
  assert.strictEqual(shelf(db), 14 - 2 - 1 - 1, 'nothing stops: every one took its blanks');
  const list = ns.list(db);
  assert.deepStrictEqual(list.map((r) => [r.itemId, r.orderNo, r.count, r.by, r.house.houseId, r.house.partyId, r.house.houseName, r.house.sentAt, r.house.backAt]),
    [['i1401', 'POD-1401', 2, 'أحمد فوزي', 'nour', 'h-nour', 'مطبعة النور', NOUR.at, NOUR.backAt]]);
  assert.deepStrictEqual(list[0].productName, { en: 'Classic T-shirt', ar: 'تيشيرت كلاسيك' });
  assert.deepStrictEqual(list[0].lines, [{ materialId: 'm-tee', variantId: B_S, qty: 2, moveId: a.moves[0].id }]);
  assert.strictEqual(list[0].placeId, undefined, 'Main: no place said');
  assert.deepStrictEqual(whOut.usedWithoutNote(db).map((x) => x.orderNo), ['POD-1410'], 'only the plain blank');
  assert.strictEqual(ns.piecesOf(list), 2);
  assert.deepStrictEqual(ns.datesOf(db, list[0]), ['2026-12-17']);
  assert.deepStrictEqual(ns.flagOf(db, 'i1401'), { houseId: 'nour', houseName: 'مطبعة النور', at: at('2026-12-17', 10) });
  assert.strictEqual(ns.flagOf(db, 'i1410'), null);
  // Who went out: its trip now, one kept, or a job of its work plan; never a plain blank.
  assert.ok(ns.wentOut({ houseTrips: [{ houseId: 'h' }] }));
  assert.ok(ns.wentOut({ plan: { jobs: [{ trips: [{ houseId: 'h' }] }] } }));
  assert.ok(!ns.wentOut({ kind: 'blank', houseTrips: [{ houseId: 'h' }] }));
  assert.ok(!ns.wentOut({ houseTrips: [] }));
  // The newest trip when it isn't the one it was done with.
  assert.strictEqual(ns.houseOf({ houseTrips: [{ houseId: 'a', at: at('2026-12-01') }, { houseId: 'b', at: at('2026-12-05') }] }).houseId, 'b');
  assert.strictEqual(ns.countOf({ quantities: [{ qty: 3 }, { qty: 2 }] }), 5);
});

test('before the warehouse ran the item, nothing is flagged (as «اتصرف بدون إذن»)', () => {
  const db = shop();
  done(db, 1401, { houseDone: NOUR }, { day: '2026-11-30' });
  db.stockMoves.at(-1).createdAt = at('2026-11-30');
  assert.deepStrictEqual(ns.list(db), []);
});

test('«أكّد»: a hand-over slip after the fact (WS-…), in the person\'s name; nothing moves; no piece counted at the printer', () => {
  const db = shop();
  const { it, moves } = done(db, 1401, { houseDone: NOUR });
  const lotsBefore = JSON.stringify(db.stockLots);
  const note = ns.confirm(db, 'i1401', { date: '2026-12-17', at: at('2026-12-17', 12), by: 'محمود حسن', newId });
  assert.match(note.no, /^WS-\d{4}$/);
  assert.deepStrictEqual([note.type, note.afterUse, note.status, note.partyId, note.houseId, note.itemId, note.orderNo, note.by, note.usedAt, note.usedBy, note.sentAt, note.placeId],
    ['handover', true, 'done', 'h-nour', 'nour', 'i1401', 'POD-1401', 'محمود حسن', at('2026-12-17', 10), 'أحمد فوزي', NOUR.at, undefined]);
  assert.deepStrictEqual(note.lines, [{ materialId: 'm-tee', variantId: B_S, qty: 2, moveId: moves[0].id }]);
  assert.strictEqual(db.stockMoves.find((x) => x.id === moves[0].id).noteId, note.id, 'the move is on the slip');
  assert.strictEqual(JSON.stringify(db.stockLots), lotsBefore, 'nothing moved again');
  assert.strictEqual(shelf(db), 12);
  assert.deepStrictEqual(ns.list(db), [], 'the flag is gone');
  assert.deepStrictEqual(whOut.usedWithoutNote(db), []);
  // Not a slip whose pieces are at the printer: nothing held for the item, none out, nothing left to take.
  assert.deepStrictEqual(whHouse.handoversOf(db, 'i1401'), []);
  assert.deepStrictEqual(whHouse.openHandovers(db), []);
  assert.strictEqual(whHouse.heldFor(db, 'i1401').size, 0);
  assert.ok(stock.tookFor(db, 'i1401'), 'it took its blanks');
  assert.deepStrictEqual(whHouse.planLeft(db, it, { pieces: 2 }), []);
  assert.strictEqual(ns.confirm(db, 'i1401', { date: '2026-12-17', at: at('2026-12-17', 13), newId }), null, 'once');
});

test('«مش من رفنا»: the printer used its own blanks: the pieces back on the shelf, the books make nothing', () => {
  const db = shop();
  const { moves } = done(db, 1401, { houseDone: NOUR });
  ledger._clearCache();
  assert.ok(ledger.build(db).entries.some((e) => e.source.type === 'stockMove' && e.source.id === moves[0].id), 'taken: in the books');
  const r = ns.notOurs(db, 'i1401', { date: '2026-12-17', at: at('2026-12-17', 12), by: 'محمود حسن', newId });
  assert.strictEqual(r.note, null);
  assert.deepStrictEqual(r.moves, []);
  assert.strictEqual(shelf(db), 14, 'back on Main\'s shelf');
  const mv = db.stockMoves.find((x) => x.id === moves[0].id);
  assert.ok(mv.undone);
  assert.deepStrictEqual(mv.notOurs, { at: at('2026-12-17', 12), by: 'محمود حسن', house: true });
  assert.deepStrictEqual(ns.list(db), []);
  assert.deepStrictEqual(whOut.usedWithoutNote(db), [], 'and not «اتصرف بدون إذن» either');
  assert.ok(!stock.tookFor(db, 'i1401'));
  ledger._clearCache();
  assert.ok(!ledger.build(db).entries.some((e) => e.source.type === 'stockMove' && e.source.id === moves[0].id), 'undone: nothing in the books');
  assert.strictEqual(ns.notOurs(db, 'i1401', { date: '2026-12-17', at: at('2026-12-17', 13), newId }), null, 'once');
});

test('«مش من رفنا»: the pieces went from another of our places: back here, taken there, its slip after the fact from there', () => {
  const db = shop();
  db.whPlaces = [{ id: 'p-nasr', name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, createdAt: at('2026-12-01') }];
  stock.transfer(db, { materialId: 'm-tee', qty: 6, from: { variantId: B_S, placeId: 'main' }, to: { variantId: B_S, placeId: 'p-nasr' }, date: '2026-12-02', at: at('2026-12-02'), id: newId() });
  assert.deepStrictEqual([shelf(db), shelf(db, 'p-nasr')], [8, 6]);
  const { moves } = done(db, 1401, { houseDone: NOUR });
  assert.deepStrictEqual([shelf(db), shelf(db, 'p-nasr')], [6, 6]);
  const r = ns.notOurs(db, 'i1401', { placeId: 'p-nasr', date: '2026-12-17', at: at('2026-12-17', 12), by: 'كريم عادل', newId });
  assert.deepStrictEqual([shelf(db), shelf(db, 'p-nasr')], [8, 4], 'back at Main, taken at Nasr City');
  assert.deepStrictEqual(db.stockMoves.find((x) => x.id === moves[0].id).notOurs, { at: at('2026-12-17', 12), by: 'كريم عادل', placeId: 'p-nasr' });
  assert.strictEqual(r.moves.length, 1);
  assert.deepStrictEqual([r.moves[0].kind, r.moves[0].itemId, r.moves[0].orderNo, r.moves[0].placeId, r.moves[0].variantId, r.moves[0].qty, r.moves[0].noteId], ['use', 'i1401', 'POD-1401', 'p-nasr', B_S, 2, r.note.id]);
  assert.deepStrictEqual([r.note.type, r.note.afterUse, r.note.status, r.note.placeId, r.note.partyId, r.note.usedBy, r.note.by], ['handover', true, 'done', 'p-nasr', 'h-nour', 'أحمد فوزي', 'كريم عادل']);
  assert.deepStrictEqual(r.note.lines, [{ materialId: 'm-tee', variantId: B_S, qty: 2, moveId: r.moves[0].id }]);
  assert.deepStrictEqual(ns.list(db), [], 'its slip says it now');
  assert.ok(stock.tookFor(db, 'i1401'), 'it still took its blanks, from Nasr City');
});

test('a flag taken at another place says so; its days are the months the routes check', () => {
  const db = shop();
  db.whPlaces = [{ id: 'p-nasr', name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, createdAt: at('2026-12-01') }];
  stock.transfer(db, { materialId: 'm-tee', qty: 6, from: { variantId: B_S, placeId: 'main' }, to: { variantId: B_S, placeId: 'p-nasr' }, date: '2026-12-02', at: at('2026-12-02'), id: newId() });
  done(db, 1404, { houseDone: NOUR, copies: 1 }, { placeId: 'p-nasr', day: '2026-11-30' });
  db.stockMoves.at(-1).createdAt = at('2026-12-16');
  const [row] = ns.list(db);
  assert.strictEqual(row.placeId, 'p-nasr');
  assert.deepStrictEqual(ns.placesOf(row), ['p-nasr']);
  assert.deepStrictEqual(ns.datesOf(db, row), ['2026-11-30'], 'the day the move was booked');
  // (The books' lock is the routes': a closed month refuses «مش من رفنا», test/wh-noslip-routes.test.js.)
  assert.ok(ledger.locked({ books: { closedThrough: '2026-11' } }, ns.datesOf(db, row)[0]));
});

test('the card\'s «١٤ ← ١٢»: the shelf right after each job took its pieces, whatever moved since', () => {
  const db = shop();
  db.whPlaces = [{ id: 'p-nasr', name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, createdAt: at('2026-12-01') }];
  const a = done(db, 1401, { houseDone: NOUR, copies: 2 }, { day: '2026-12-16' });
  const b = done(db, 1402, { houseDone: NOUR, copies: 1 });
  assert.deepStrictEqual([ns.shelfAfter(db, a.moves[0].id), ns.shelfAfter(db, b.moves[0].id)], [12, 11], '14 → 12, then 12 → 11');
  // Since: an issue, pieces in, a transfer out, a move taken back, another size: the same numbers.
  const it = { id: 'i1500', productId: 'tee', color: { id: 'black' }, size: { id: 'S' }, copies: 1, status: 'queued' };
  const o = { id: 'o1500', number: 'POD-1500', createdAt: at('2026-12-17'), items: [it] };
  db.orders.push(o);
  whOut.issueItem(db, { order: o, item: it, args: { pieces: 1 }, date: '2026-12-17', at: at('2026-12-17', 11), newId });
  stock.addLot(db, { materialId: 'm-tee', qty: 5, unitCost: 100, date: '2026-12-17', source: 'receipt', at: at('2026-12-17', 12), id: newId(), variantId: B_S });
  stock.transfer(db, { materialId: 'm-tee', qty: 3, from: { variantId: B_S, placeId: 'main' }, to: { variantId: B_S, placeId: 'p-nasr' }, date: '2026-12-17', at: at('2026-12-17', 13), id: newId() });
  stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'use', date: '2026-12-17', at: at('2026-12-17', 14), id: newId(), variantId: stock.variantKey('white', 'M') });
  assert.strictEqual(shelf(db), 11 - 1 + 5 - 3);
  assert.deepStrictEqual([ns.shelfAfter(db, a.moves[0].id), ns.shelfAfter(db, b.moves[0].id)], [12, 11]);
  ns.notOurs(db, 'i1402', { date: '2026-12-17', at: at('2026-12-17', 15), newId });
  assert.strictEqual(ns.shelfAfter(db, a.moves[0].id), 12, 'a later one taken back');
  assert.strictEqual(ns.shelfAfter(db, 'nope'), null);
});

test('the server\'s words: both languages, the same {names}, a printer or workshop never a supplier, “…” quotes', () => {
  for (const [k, w] of Object.entries(ns.WORDS)) {
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.ok(w.en && w.ar, k);
    assert.strictEqual(ph(w.en), ph(w.ar), k);
    assert.ok(!/supplier/i.test(w.en) && !/مورد/.test(w.ar), `${k}: no supplier`);
    assert.ok(!/[«»]/.test(w.en) && !/"/.test(w.en), `${k}: English quotes “…”`);
  }
  assert.match(ns.WORDS.whNsGone.ar, /(ال|لل)مطبعة\/الورشة/);
});
