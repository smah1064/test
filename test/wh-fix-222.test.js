'use strict';

// «المخزن» #222 (QA, medium): waste waiting for Management's approval holds its pieces, as an issue does. Two waiting
// reports of 19 from 27 mugs both approved left the shelf at −11; a count while waste waits took the same pieces off
// a second time. Now: (a) a new waste, an issue, a hand-over or a bulk issue can't use the pieces held by waiting
// waste on that line; (b) they are not available (shelf − reserved) and «مستني الخامة» leaves them out; (c) a count's
// expected number leaves them out and says so; (d) an approval the shelf no longer covers is refused (never below
// zero); a rejection frees them. 1300 = the stock's value throughout.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whControl = require('../src/wh-control');
const whHouse = require('../src/wh-house');
const whOut = require('../src/wh-issue');
const skus = require('../src/sku');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Tee', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const W_L = stock.variantKey('white', 'L');
let n = 0;
const newId = () => `x${++n}`;
const HOUSE = { id: 'h-1', houseId: '1', kind: 'house', name: 'Al Nour' };

/** Tee blanks (white M 27, white L 12) and a roll of film (10 m), both counted first. */
function shop() {
  const db = { orders: [], printHouses: [], books: { startDate: '2026-12-01' }, accountSettings: {}, recipes: { tee: [{ materialId: 'm-tee', qty: 1, per: 'piece' }] }, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 95 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-film', name: 'DTF film', unit: 'meter', lowAt: null, suppliers: [{ partyId: 's1', price: 40 }], kind: 'supply', mode: 'stock' },
  ] };
  skus.ensure(db, [TEE]);
  const [tee, film] = db.materials;
  tee.variants = wh.savedVariants(db, TEE, []);
  wh.applyOpening(db, wh.linesOf(db, tee, TEE).map((l) => ({ materialId: tee.id, variantId: l.id, counted: { [W_M]: 27, [W_L]: 12 }[l.id] || 0 })), { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  wh.applyOpening(db, [{ materialId: film.id, variantId: '', counted: 10 }], { date: '2026-12-01', at: at('2026-12-01', 8), newId, productOf });
  return db;
}
const qty = (db, variantId, materialId = 'm-tee') => stock.stockOf(db, materialId, { variantId, placeId: 'main' }).qty;
const balanced = (db) => {
  ledger._clearCache();
  const t = ledger.totals(ledger.build(db));
  const b1300 = Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100;
  const value = Math.round(db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0) * 100) / 100;
  const owed = (db.stockMoves || []).filter((m) => !m.undone && m.owed > 0).reduce((s, m) => s + m.owed * (m.owedUnit || 0), 0);
  assert.strictEqual(b1300, Math.round((value - owed) * 100) / 100, '1300 = the stock\'s value');
};
const D = '2026-12-03';
const ctx = (h = 12) => ({ date: D, at: at(D, h), by: 'mahmoud', newId });
const waste = (db, lines, needsOk = true, h = 12) => {
  const r = whControl.cleanWaste(db, { lines, reason: 'cracked' }, { productOf, needsOk });
  return r.error ? r : whControl.applyWaste(db, { ...r, needsOk, ...ctx(h) });
};
const order = (db, id, pieces) => {
  const o = { id: `o-${id}`, number: `POD-${id}`, createdAt: at(D), items: [{ id: `it-${id}`, productId: 'tee', color: { id: 'white' }, size: { id: 'M' }, quantities: [{ qty: pieces, size: { id: 'M' }, color: { id: 'white' } }], status: 'queued' }] };
  db.orders.push(o);
  return o;
};
const openOf = (db) => db.orders.map((o) => ({ order: o, item: o.items[0], args: { pieces: o.items[0].quantities[0].qty, sides: 1 } }));
const WM = (q) => [{ materialId: 'm-tee', variantId: W_M, qty: q }];

test('(a) the pieces of waiting waste are no one else\'s: not another waste, an issue, a bulk issue or a hand-over', () => {
  const db = shop();
  const first = waste(db, WM(19));
  assert.deepStrictEqual([first.no, first.status, qty(db, W_M)], ['WST-0001', 'waiting', 27], 'the pieces stay on the shelf');
  // (The QA's second report of 19: only 8 are free.)
  const second = waste(db, WM(19));
  assert.strictEqual(second.error, 'whWasteHeld');
  assert.deepStrictEqual([second.params.free, second.params.held, second.params.nos], [8, 19, 'WST-0001']);
  assert.deepStrictEqual(second.params.name, { en: 'Tee blank · White M', ar: 'Tee blank · أبيض M' }, 'the line named (#220)');
  // (At once, by someone without the flag: the held pieces aren't free for it either.)
  assert.strictEqual(waste(db, WM(9), false).error, 'whWasteHeld');
  const fits = waste(db, WM(8));
  assert.strictEqual(fits.status, 'waiting');
  // (A waiting waste is only what the shelf holds: 13 of white L's 12 would never be approved.)
  assert.deepStrictEqual(waste(db, [{ materialId: 'm-tee', variantId: W_L, qty: 13 }]), { error: 'whWasteNotOnShelf', params: { name: { en: 'Tee blank · White L', ar: 'Tee blank · أبيض L' }, have: 12 } });
  // (Waste at once with nothing waiting on the line: as before, never blocked (owed when the shelf has none).)
  assert.strictEqual(waste(db, [{ materialId: 'm-tee', variantId: W_L, qty: 13 }], false).status, 'done');
  assert.strictEqual(qty(db, W_L), -1);
  // (27 held: an issue, a bulk issue or a hand-over of white M is refused, saying how many are free.)
  const o = order(db, 1, 2);
  const iss = whOut.issueItem(db, { order: o, item: o.items[0], args: { pieces: 2, sides: 1 }, ...ctx(), productOf });
  assert.deepStrictEqual([iss.error, iss.params.free, iss.params.held, iss.params.nos], ['whWasteHeld', 0, 27, 'WST-0001, WST-0002']);
  // (W-95: a blank is never issued in bulk at all: it goes with an order.)
  assert.strictEqual(whOut.cleanBulk(db, { to: 'house', houseId: '1', lines: WM(1) }, { productOf, parties: [HOUSE] }).error, 'whBulkBlank');
  assert.strictEqual(whHouse.cleanHandover(db, { houseId: '1', lines: WM(1) }, { parties: [HOUSE], productOf }).error, 'whWasteHeld');
  assert.strictEqual(qty(db, W_M), 27, 'nothing moved');
  // (Another line, or another stock item, is not held: the film is issued to a printer as before.)
  const film = (q) => whOut.cleanBulk(db, { to: 'house', houseId: '1', lines: [{ materialId: 'm-film', variantId: '', qty: q }] }, { productOf, parties: [HOUSE] });
  assert.ok(!film(2.5).error);
  // (Film held by its own waiting waste: a bulk issue of more than is free is refused.)
  assert.strictEqual(waste(db, [{ materialId: 'm-film', variantId: '', qty: 9 }]).status, 'waiting');
  assert.strictEqual(film(2).error, 'whWasteHeld');
  assert.ok(!film(1).error);
  // (Rejected: the pieces are free again.)
  whControl.decideWaste(db, first, { approve: false, why: 'they are fine', ...ctx(14), by: 'ezzat', productOf });
  const ok = whOut.issueItem(db, { order: o, item: o.items[0], args: { pieces: 2, sides: 1 }, ...ctx(15), productOf });
  assert.ok(ok.note, JSON.stringify(ok));
  assert.strictEqual(qty(db, W_M), 25);
  balanced(db);
});

test('(b) not available: the item\'s lines and «مستني الخامة» leave out what waiting waste holds', () => {
  const db = shop();
  waste(db, WM(20));
  order(db, 1, 5);
  order(db, 2, 4);
  const res = whOut.reservations(db, openOf(db));
  const held = whHouse.wasteHeld(db);
  const row = wh.itemRow(db, db.materials[0], TEE, { reserved: res.byMaterial.get('m-tee') || {}, wasteHeld: whHouse.wasteByMaterial(held).get('m-tee') || {} });
  const line = row.lines.find((l) => l.id === W_M);
  assert.deepStrictEqual([line.shelf, line.reserved, line.wasteHeld, line.available], [27, 9, 20, -2]);
  assert.deepStrictEqual([row.wasteHeld, row.available], [20, -2 + 12]);
  // (7 free: the oldest order's 5, then 2 of the next one's 4: it waits for 2.)
  const waiting = whOut.waitingItems(db, res);
  assert.deepStrictEqual([waiting.has('it-1'), waiting.get('it-2')], [false, [{ materialId: 'm-tee', variantId: W_M, short: 2 }]]);
  // (The «to buy» list sees it short.)
  assert.ok(whOut.toBuy(db, [row], res).some((l) => l.variantId === W_M && l.why === 'short' && l.need === 2));
});

test('(c) a count expects the shelf less the waste waiting on the line, and says so: the same pieces are not taken off twice', () => {
  const db = shop();
  const w = waste(db, WM(10));
  // (The QA's case: 10 cracked set aside and reported; the 17 good ones counted.)
  const cnt = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], ...ctx(), productOf }).note;
  whControl.saveCount(db, cnt, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 17 }], needsOk: true, ...ctx(13) });
  const l = cnt.lines[0];
  assert.deepStrictEqual([l.status, l.system, l.diff, l.wasteHeld, l.wasteNos, cnt.status], ['ok', 17, 0, 10, [w.no], 'done']);
  whControl.decideWaste(db, w, { approve: true, ...ctx(14), by: 'ezzat', productOf });
  assert.strictEqual(qty(db, W_M), 17, 'taken off once');
  // (Counted short of what is free: only that difference, waiting, then put in.)
  const w2 = waste(db, WM(2), true, 15);
  const c2 = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], ...ctx(15), productOf }).note;
  whControl.saveCount(db, c2, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 14 }], needsOk: true, ...ctx(16) });
  assert.deepStrictEqual([c2.lines[0].system, c2.lines[0].diff, c2.lines[0].status], [15, -1, 'waiting']);
  whControl.decideCount(db, c2, { all: 'approve' }, { ...ctx(17), by: 'ezzat' });
  whControl.decideWaste(db, w2, { approve: true, ...ctx(18), by: 'ezzat', productOf });
  assert.strictEqual(qty(db, W_M), 14);
  // (Counted again: the waste's numbers go with the try.)
  const c3 = whControl.startCount(db, { kind: 'free', lines: [{ materialId: 'm-tee', variantId: W_M }], ...ctx(18), productOf }).note;
  waste(db, WM(4), true, 18);
  whControl.saveCount(db, c3, { lines: [{ materialId: 'm-tee', variantId: W_M, counted: 9 }], needsOk: true, ...ctx(19) });
  assert.deepStrictEqual([c3.lines[0].system, c3.lines[0].wasteHeld], [10, 4]);
  whControl.decideCount(db, c3, { all: 'again' }, { ...ctx(20), by: 'ezzat' });
  assert.ok(!('wasteHeld' in c3.lines[0]) && !('wasteNos' in c3.lines[0]), 'blind again');
  balanced(db);
});

test('(d) an approval the shelf no longer covers is refused, saying how many are left: never below zero', () => {
  const db = shop();
  const w = waste(db, WM(19));
  // (Pieces taken meanwhile by a way that doesn't ask the warehouse: an item marked done with nothing issued.)
  stock.consume(db, { materialId: 'm-tee', qty: 15, kind: 'use', date: D, at: at(D, 13), id: newId(), variantId: W_M, itemId: 'it-x' });
  const r = whControl.decideWaste(db, w, { approve: true, ...ctx(14), by: 'ezzat', productOf });
  assert.deepStrictEqual(r, { error: 'whWasteShort', params: { name: { en: 'Tee blank · White M', ar: 'Tee blank · أبيض M' }, left: 12, qty: 19 } });
  assert.deepStrictEqual([w.status, qty(db, W_M)], ['waiting', 12], 'nothing moved');
  // (Rejected instead: nothing moves, the pieces are free.)
  whControl.decideWaste(db, w, { approve: false, ...ctx(15), by: 'ezzat', productOf });
  assert.deepStrictEqual([w.status, whHouse.wasteHeld(db).size], ['rejected', 0]);
  const again = waste(db, WM(12));
  assert.ok(whControl.decideWaste(db, again, { approve: true, ...ctx(16), by: 'ezzat', productOf }).note);
  assert.strictEqual(qty(db, W_M), 0);
  assert.ok(!again.lines[0].owed, 'nothing owed');
  balanced(db);
});
