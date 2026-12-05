'use strict';

// «المخزن» stage 2, receiving (src/wh-receive.js; docs/warehouse/how-it-works.md §7; W-32 to W-36): a bill's pieces wait
// on the way for an item the warehouse runs; a receipt note counts them in per size × colour (no entry in the books);
// goods before their bill come in at the supplier's listed price (Dr 1300 / Cr 2120) and are put right to the bill's
// price when it is matched (2120 cleared); fewer or more than billed is shown, never blocked; a cancelled bill leaves
// what was counted in on the shelf as goods with no bill. Every step: 1300 in the books = the stock's value.
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const ledger = require('../src/ledger');
const wh = require('../src/warehouse');
const whIn = require('../src/wh-receive');
const skus = require('../src/sku');

const START = '2026-12-01';
const at = (day, h = 10, m = 0) => `${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000Z`;
const TEE = { id: 'tee', name: { en: 'Classic T-Shirt', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'M', label: { en: 'M', ar: 'M' } }, { id: 'L', label: { en: 'L', ar: 'L' } }] };
const productOf = (id) => (id === 'tee' ? TEE : null);
const W_M = stock.variantKey('white', 'M');
const B_M = stock.variantKey('black', 'M');
const W_L = stock.variantKey('white', 'L');
const PARTIES = [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل' }, { id: 's2', kind: 'supplier', name: 'Other' }, { id: 'h-1', kind: 'house', name: 'ورشة' }];
let n = 0;
const newId = () => `id${++n}`;

/** A shop with the T-shirt blank (listed at 100 from s1) and DTF film; both already had their first count (0 of each). */
function shop({ open = true } = {}) {
  const db = { orders: [], books: { startDate: START }, accountSettings: {}, parties: PARTIES.filter((p) => p.kind === 'supplier'), materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 100 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-film', name: 'DTF film', unit: 'meter', lowAt: null, suppliers: [{ partyId: 's1', price: 40 }], kind: 'supply' },
  ] };
  skus.ensure(db, [TEE]);
  if (open) {
    const lines = [...wh.linesOf(db, db.materials[0], TEE).map((l) => ({ materialId: 'm-tee', variantId: l.id, counted: 0 })), { materialId: 'm-film', variantId: '', counted: 0 }];
    wh.applyOpening(db, lines, { date: START, at: at(START, 8), newId, productOf });
  }
  return db;
}
/** Finance enters a bill, as src/app.js saveBill does (the wh: wiring): its lots on the way when the item is run. */
function enterBill(db, { id, partyId = 's1', date, lines, receiptId = null }) {
  db.bills ||= [];
  const b = { id, partyId, no: id, date, createdAt: at(date, 12), lines: lines.map((l) => ({ text: l.materialId, materialId: l.materialId, qty: l.qty, price: l.price, total: Math.round(l.qty * l.price * 100) / 100 })) };
  db.bills.push(b);
  for (const l of b.lines) stock.addLot(db, { materialId: l.materialId, qty: l.qty, unitCost: l.price, date, source: 'bill', billId: id, partyId, at: b.createdAt, id: `lot-${id}-${l.materialId}`, placeId: whIn.billPlace(db, l.materialId, partyId) });
  if (receiptId) whIn.matchNote(db, whIn.noteOf(db, receiptId), b, { date: date > whIn.noteOf(db, receiptId).date ? date : whIn.noteOf(db, receiptId).date, at: b.createdAt, newId });
  return b;
}
/** Finance cancels a bill, as the route does (wh: unmatch first). */
function cancelBill(db, id, day) {
  const b = db.bills.find((x) => x.id === id);
  b.void = { at: at(day, 15) };
  whIn.unmatchBill(db, id, { at: b.void.at });
  stock.voidBillLots(db, id, b.void.at);
}
const receive = (db, { partyId = 's1', billId = null, lines, day }) => {
  const r = whIn.cleanReceipt(db, { partyId, billId, lines }, { parties: PARTIES, productOf });
  assert.ok(!r.error, r.error);
  return whIn.applyReceipt(db, { ...r, date: day, at: at(day, 11), by: 'mahmoud', newId });
};
const bal = (db, code) => { ledger._clearCache(); const t = ledger.totals(ledger.build(db)); return Math.round((((t.get(code) || {}).after) || 0) * 100) / 100; };
const value = (db) => Math.round(db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0) * 100) / 100;
/** The books' rule: 1300 = the stock's value (no pieces owed in these tests). */
const same = (db, why) => assert.strictEqual(bal(db, '1300'), value(db), `${why}: 1300 ${bal(db, '1300')} = stock value ${value(db)}`);
const shelf = (db, materialId, variantId) => stock.stockOf(db, materialId, { variantId, placeId: 'main' }).qty;
const use = (db, { materialId, variantId, qty, day, id }) => stock.consume(db, { materialId, qty, kind: 'use', date: day, at: at(day, 13), id, variantId });

test('a bill for an item the warehouse runs waits on the way: in 1300, not on the shelf; an item not run yet goes to the shelf as before', () => {
  const db = shop();
  db.materials.push({ id: 'm-mug', name: 'Mug blank', unit: 'piece', lowAt: null, suppliers: [] });
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }, { materialId: 'm-mug', qty: 5, price: 30 }] });
  assert.strictEqual(stock.lotsOf(db, 'm-tee')[0].placeId, 'w-s1');
  assert.strictEqual(shelf(db, 'm-tee'), 0, 'nothing on our shelf until it is counted in');
  assert.strictEqual(stock.stockOf(db, 'm-tee').qty, 10, 'ours all the same');
  assert.strictEqual(shelf(db, 'm-mug'), 5, 'a stock item not run by the warehouse: as before');
  const row = wh.itemRow(db, db.materials[0], TEE);
  assert.strictEqual(row.onTheWay, 10);
  assert.strictEqual(row.atWorkshops, 0, 'on the way is not at a workshop');
  assert.strictEqual(row.shelf, 0);
  const due = whIn.toReceive(db);
  assert.deepStrictEqual(due.map((b) => [b.id, b.onTheWay, b.received]), [['b1', 10, false]], 'to receive: only what the warehouse runs');
  same(db, 'billed, on the way');
  // Nothing on the way is ever used for an order: the shelf is empty, so it is owed at our warehouse.
  const mv = use(db, { materialId: 'm-tee', variantId: W_M, qty: 1, day: '2026-12-02', id: 'u0' });
  assert.strictEqual(mv.owed, 1);
});

test('received against the bill: counted per size × colour, at the bill\'s price, no entry in the books; fewer than billed stays on the way', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }, { materialId: 'm-film', qty: 20, price: 35 }] });
  const before = bal(db, '1300');
  const note = receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 4 }, { materialId: 'm-tee', variantId: B_M, qty: 4 }, { materialId: 'm-film', variantId: '', qty: 20 }] });
  assert.match(note.no, /^IN-\d{4}$/);
  assert.deepStrictEqual(note.lines.map((l) => [l.variantId, l.fromBill, l.early, l.price]), [[W_M, 4, 0, 100], [B_M, 4, 0, 100], ['', 20, 0, 40]], 'the receipt price kept on each line (the listed one)');
  assert.strictEqual(shelf(db, 'm-tee', W_M), 4);
  assert.strictEqual(shelf(db, 'm-tee', B_M), 4);
  assert.strictEqual(shelf(db, 'm-film'), 20);
  assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: W_M }).value, 360, 'at the bill\'s price');
  assert.strictEqual(bal(db, '1300'), before, 'counting in makes no entry');
  assert.strictEqual(bal(db, '2120'), 0);
  const v = whIn.billView(db, db.bills[0]);
  assert.deepStrictEqual(v.lines.map((l) => [l.materialId, l.billed, l.onTheWay]), [['m-tee', 10, 2], ['m-film', 20, 0]], 'two T-shirts billed and not counted');
  assert.deepStrictEqual(v.notes.map((x) => x.no), [note.no]);
  assert.ok(v.received);
  assert.deepStrictEqual(whIn.toReceive(db).map((b) => b.onTheWay), [2], 'still on the list: fewer counted than billed');
  // The supplier brings the last two: a second note against the same bill.
  receive(db, { billId: 'b1', day: '2026-12-05', lines: [{ materialId: 'm-tee', variantId: W_L, qty: 2 }] });
  assert.deepStrictEqual(whIn.toReceive(db), []);
  same(db, 'all counted in');
});

test('more counted than billed: the extra comes in with no bill, at the listed price (Dr 1300 / Cr 2120)', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 5, price: 90 }] });
  const note = receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 7 }] });
  assert.deepStrictEqual(note.lines.map((l) => [l.fromBill, l.early]), [[5, 2]]);
  assert.strictEqual(shelf(db, 'm-tee', W_M), 7);
  assert.strictEqual(bal(db, '2120'), -200, '2 × 100 owed to the supplier, bill not entered');
  const view = whIn.receiptView(db, note);
  assert.strictEqual(view.noBill, 2);
  assert.ok(view.waiting);
  assert.deepStrictEqual(view.bills, ['b1']);
  assert.deepStrictEqual(whIn.waitingNotes(db).map((x) => x.no), [note.no]);
  const e = ledger.build(db).entries.filter((x) => x.source.type === 'stockNote');
  assert.deepStrictEqual(e.map((x) => [x.date, x.lines.map((l) => `${l.account}:${l.debit}/${l.credit}${l.party ? `@${l.party}` : ''}`).join(' ')]), [['2026-12-03', '1310:200/0 2120:0/200@s1']]);
  same(db, 'with the extra');
});

test('goods before their bill: in at the listed price; pieces used meanwhile; the bill matched later puts them right to its price and clears 2120', () => {
  const db = shop();
  const note = receive(db, { day: '2026-12-02', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 6 }, { materialId: 'm-tee', variantId: B_M, qty: 4 }] });
  assert.deepStrictEqual(note.lines.map((l) => [l.early, l.price]), [[6, 100], [4, 100]]);
  assert.strictEqual(bal(db, '2120'), -1000);
  same(db, 'received, no bill');
  const mv = use(db, { materialId: 'm-tee', variantId: W_M, qty: 2, day: '2026-12-03', id: 'u1' });
  assert.strictEqual(mv.cost, 200, 'used at the receipt price meanwhile');
  same(db, 'two used');
  // Finance enters the bill at 90 a piece and matches it to the note.
  const b = enterBill(db, { id: 'b1', date: '2026-12-04', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }], receiptId: note.id });
  assert.strictEqual(mv.cost, 180, 'the pieces already used put right to the bill\'s price');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { variantId: W_M }).value, 360);
  assert.strictEqual(bal(db, '2120'), 0, '2120 cleared');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { placeId: 'w-s1' }).qty, 0, 'nothing left on the way: the note had them all');
  assert.deepStrictEqual(whIn.toReceive(db), []);
  assert.ok(!whIn.receiptView(db, note).waiting);
  assert.deepStrictEqual(whIn.receiptView(db, note).bills, ['b1']);
  assert.ok(whIn.billView(db, b).received);
  same(db, 'matched');
  const m = ledger.build(db).entries.filter((x) => x.id.startsWith('whm-'));
  assert.deepStrictEqual(m.map((x) => x.date), ['2026-12-04', '2026-12-04'], 'cleared on the later of the bill\'s day and the note\'s');
});

test('a bill covering only part of a note: the lot is cut, the rest keeps waiting for a bill (pieces used and moved to a workshop included)', () => {
  const db = shop();
  const note = receive(db, { day: '2026-12-02', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 10 }] });
  use(db, { materialId: 'm-tee', variantId: W_M, qty: 3, day: '2026-12-03', id: 'u1' });
  stock.transfer(db, { materialId: 'm-tee', qty: 5, from: { variantId: W_M }, to: { variantId: W_M, placeId: 'h-1' }, date: '2026-12-03', at: at('2026-12-03', 14), id: 't1' });
  assert.strictEqual(shelf(db, 'm-tee', W_M), 2);
  same(db, 'before the bill');
  // The bill covers 9 of the 10 (at 80): 9 come right to 80, one stays at 100 with no bill.
  enterBill(db, { id: 'b1', date: '2026-12-04', lines: [{ materialId: 'm-tee', qty: 9, price: 80 }], receiptId: note.id });
  assert.strictEqual(bal(db, '2120'), -100, 'one piece still with no bill');
  assert.strictEqual(whIn.receiptView(db, note).noBill, 1);
  assert.strictEqual(stock.stockOf(db, 'm-tee').qty, 7, 'nothing lost: 2 on the shelf, 5 at the workshop');
  same(db, 'part matched');
  // A second bill for the last one, at 85.
  enterBill(db, { id: 'b2', date: '2026-12-05', lines: [{ materialId: 'm-tee', qty: 1, price: 85 }], receiptId: note.id });
  assert.strictEqual(bal(db, '2120'), 0);
  assert.ok(!whIn.receiptView(db, note).waiting);
  same(db, 'all matched');
  // The whole cost of what was used and what is left = the two bills.
  const used = db.stockMoves.filter((x) => x.kind === 'use').reduce((s, x) => s + x.cost, 0);
  assert.strictEqual(Math.round((used + value(db)) * 100) / 100, 9 * 80 + 85);
});

test('a bill cancelled after it was matched: the pieces stay on the shelf with no bill (2120 again); re-entered and matched again', () => {
  const db = shop();
  const note = receive(db, { day: '2026-12-02', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 4 }] });
  enterBill(db, { id: 'b1', date: '2026-12-03', lines: [{ materialId: 'm-tee', qty: 4, price: 30 }], receiptId: note.id });
  use(db, { materialId: 'm-tee', variantId: W_M, qty: 1, day: '2026-12-03', id: 'u1' });
  assert.strictEqual(db.stockMoves.find((x) => x.id === 'u1').cost, 30);
  cancelBill(db, 'b1', '2026-12-04'); // a typo: 30 for 90
  assert.strictEqual(shelf(db, 'm-tee', W_M), 3, 'still on the shelf');
  assert.strictEqual(db.stockMoves.find((x) => x.id === 'u1').cost, 100, 'back to the receipt price');
  assert.strictEqual(bal(db, '2120'), -400);
  assert.ok(whIn.receiptView(db, note).waiting);
  same(db, 'cancelled');
  enterBill(db, { id: 'b2', date: '2026-12-04', lines: [{ materialId: 'm-tee', qty: 4, price: 90 }], receiptId: note.id });
  assert.strictEqual(bal(db, '2120'), 0);
  assert.strictEqual(db.stockMoves.find((x) => x.id === 'u1').cost, 90);
  same(db, 're-entered');
});

test('a bill cancelled after it was counted in against it: what was counted stays as goods with no bill, at the receipt price; what was on the way leaves', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }] });
  const note = receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 6 }] });
  stock.transfer(db, { materialId: 'm-tee', qty: 2, from: { variantId: W_M }, to: { variantId: W_M, placeId: 'h-1' }, date: '2026-12-03', at: at('2026-12-03', 14), id: 't1' });
  use(db, { materialId: 'm-tee', variantId: W_M, qty: 1, day: '2026-12-03', id: 'u1' });
  same(db, 'counted in, some moved and used');
  cancelBill(db, 'b1', '2026-12-04');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { placeId: 'w-s1' }).qty, 0, 'the 4 never counted in leave with the bill');
  assert.strictEqual(shelf(db, 'm-tee', W_M), 3, 'what was counted in stays on the shelf');
  assert.strictEqual(stock.stockOf(db, 'm-tee', { placeId: 'h-1' }).qty, 2, 'and at the workshop');
  assert.strictEqual(db.stockMoves.find((x) => x.id === 'u1').cost, 100, 'at the receipt price now');
  assert.strictEqual(bal(db, '2120'), -600, '6 counted in, no bill');
  const v = whIn.receiptView(db, note);
  assert.strictEqual(v.noBill, 6);
  same(db, 'bill cancelled');
  // Finance enters the right bill and matches it to the note.
  enterBill(db, { id: 'b2', date: '2026-12-05', lines: [{ materialId: 'm-tee', qty: 6, price: 95 }], receiptId: note.id });
  assert.strictEqual(bal(db, '2120'), 0);
  assert.strictEqual(stock.stockOf(db, 'm-tee', { placeId: 'h-1' }).value, 190, 'the workshop\'s pieces at the bill\'s price too');
  same(db, 'right bill matched');
});

test('a supplier return of pieces billed but never delivered comes from what is on the way', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }] });
  receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 8 }] });
  assert.strictEqual(whIn.returnPlace(db, 'm-tee', 's1', 2), 'w-s1');
  assert.strictEqual(whIn.returnPlace(db, 'm-tee', 's1', 3), 'main', 'more than on the way: from our shelf, as before');
  const mv = stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'return', date: '2026-12-04', at: at('2026-12-04'), id: 'r1', placeId: whIn.returnPlace(db, 'm-tee', 's1', 2) });
  db.supReturns = [{ id: 'sr1', partyId: 's1', amount: 180, date: '2026-12-04', createdAt: at('2026-12-04'), moveId: mv.id, materialId: 'm-tee', qty: 2 }];
  assert.strictEqual(mv.cost, 180);
  assert.deepStrictEqual(whIn.toReceive(db), [], 'nothing left to receive');
  assert.strictEqual(shelf(db, 'm-tee', W_M), 8, 'our shelf untouched');
  same(db, 'returned');
});

test('a receipt note is checked: the supplier, the bill (theirs, not cancelled), the item run by the warehouse, its size × colour, the quantity', () => {
  const db = shop();
  db.materials.push({ id: 'm-new', name: 'New thing', unit: 'piece', lowAt: null, suppliers: [] });
  enterBill(db, { id: 'b2', partyId: 's2', date: '2026-12-02', lines: [{ materialId: 'm-film', qty: 1, price: 1 }] });
  const ok = { partyId: 's1', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1 }] };
  const err = (body) => whIn.cleanReceipt(db, body, { parties: PARTIES, productOf }).error;
  assert.strictEqual(err(ok), undefined);
  assert.strictEqual(err({ ...ok, partyId: 'nobody' }), 'whReceiptParty');
  assert.strictEqual(err({ ...ok, billId: 'b2' }), 'whReceiptBill', 'another supplier\'s bill');
  assert.strictEqual(err({ ...ok, lines: [] }), 'whReceiptEmpty');
  assert.strictEqual(err({ ...ok, lines: [{ materialId: 'm-new', variantId: '', qty: 1 }] }), 'whNotOpened');
  assert.strictEqual(err({ ...ok, lines: [{ materialId: 'm-tee', variantId: 'pink|M', qty: 1 }] }), 'whVariant');
  assert.strictEqual(err({ ...ok, lines: [{ materialId: 'm-tee', variantId: '', qty: 1 }] }), 'whVariant', 'a blank kept per size × colour names one');
  assert.strictEqual(err({ ...ok, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 1 }, { materialId: 'm-tee', variantId: W_M, qty: 2 }] }), 'whVariant', 'once per line');
  assert.strictEqual(err({ ...ok, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 0 }] }), 'badQty');
  assert.strictEqual(err({ ...ok, lines: [{ materialId: 'gone', variantId: '', qty: 1 }] }), 'materialGone');
  db.bills[0].void = { at: at('2026-12-03') };
  assert.strictEqual(err({ ...ok, partyId: 's2', lines: [{ materialId: 'm-film', variantId: '', qty: 1 }], billId: 'b2' }), 'whReceiptBill', 'a cancelled bill');
});

test('splitLot: the last pieces of a lot, from what is left, then the newest uses, then what was moved on; the same value', () => {
  const db = { materials: [{ id: 'm', name: 'M', unit: 'piece', suppliers: [] }], stockLots: [], stockMoves: [] };
  const lot = stock.addLot(db, { materialId: 'm', qty: 10, unitCost: 5, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'L' });
  stock.consume(db, { materialId: 'm', qty: 3, kind: 'use', date: '2026-12-02', at: at('2026-12-02', 11), id: 'u1' });
  stock.consume(db, { materialId: 'm', qty: 2, kind: 'use', date: '2026-12-02', at: at('2026-12-02', 12), id: 'u2' });
  stock.transfer(db, { materialId: 'm', qty: 4, from: {}, to: { placeId: 'h-1' }, date: '2026-12-02', at: at('2026-12-02', 13), id: 't' });
  assert.strictEqual(lot.left, 1);
  const fresh = stock.splitLot(db, lot, 4, () => 'N');
  assert.deepStrictEqual([lot.qty, lot.left, fresh.qty, fresh.left], [6, 0, 4, 1]);
  const u2 = db.stockMoves.find((x) => x.id === 'u2');
  const u1 = db.stockMoves.find((x) => x.id === 'u1');
  assert.deepStrictEqual(u2.lots.map((u) => [u.lotId, u.qty]), [['N', 2]], 'the newest use moves first');
  assert.deepStrictEqual(u1.lots.map((u) => [u.lotId, u.qty]), [['L', 2], ['N', 1]], 'then part of the one before');
  assert.deepStrictEqual(stock.familyOf(db, fresh).map((x) => x.id), ['N']);
  assert.strictEqual(stock.stockOf(db, 'm').value, 25, 'the same value');
  const g = stock.splitLot(db, lot, 5, () => 'G');
  assert.strictEqual(g.qty, 5);
  // (5 more: none left, 2 from the last use, 3 of the 4 moved to the workshop: that lot cut too.)
  assert.deepStrictEqual(u1.lots.map((u) => [u.lotId, u.qty]), [['G', 2], ['N', 1]]);
  assert.deepStrictEqual(db.stockLots.filter((x) => x.fromLot === 'G').map((x) => x.qty), [3], 'the moved pieces follow the new lot');
  assert.deepStrictEqual(db.stockLots.filter((x) => x.fromLot === 'L').map((x) => x.qty), [1]);
  assert.strictEqual(stock.stockOf(db, 'm').value, 25, 'still the same value');
});

// ---------- W-76: a bill's difference in the books' «مستني منك» (Management, 3 Dec 2026, «ب») ----------
const gapsOf = (db) => whIn.billGaps(db).map((g) => [g.billId, g.items.map((x) => [x.materialId, x.billed, x.counted, x.short, x.over, x.value]), g.value]);

test('W-76: no line before anything is counted; fewer counted than billed: a line from the receipt note\'s day, at the bill\'s price; the rest arriving ends it', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }, { materialId: 'm-film', qty: 20, price: 35 }] });
  assert.deepStrictEqual(whIn.billGaps(db), [], 'billed, nothing counted yet: «to receive», not a difference');
  receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 7 }, { materialId: 'm-film', variantId: '', qty: 20 }] });
  assert.deepStrictEqual(gapsOf(db), [['b1', [['m-tee', 10, 7, 3, 0, 270]], 270]], 'three T-shirts short at 90; the film is all there');
  const g = whIn.billGaps(db)[0];
  assert.deepStrictEqual([g.short, g.over, g.notes.length], [3, 0, 1]);
  receive(db, { billId: 'b1', day: '2026-12-05', lines: [{ materialId: 'm-tee', variantId: W_L, qty: 3 }] });
  assert.deepStrictEqual(whIn.billGaps(db), [], 'the rest arrived');
  same(db, 'all in');
});

test('W-76: «المورد هيبعت الباقي» takes the line off (the bill stays to receive, more of it arriving keeps it decided); a supplier return or a cancelled bill ends it', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }] });
  assert.deepStrictEqual(whIn.cleanWait(db, 'b1', { materialId: 'm-tee' }), { error: 'whNothingShort' }, 'nothing counted yet: nothing to decide');
  receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 6 }] });
  assert.deepStrictEqual(whIn.cleanWait(db, 'nope', { materialId: 'm-tee' }), { error: 'whBillGone' });
  assert.deepStrictEqual(whIn.cleanWait(db, 'b1', { materialId: 'm-film' }), { error: 'whNothingShort' }, 'not on the bill');
  assert.deepStrictEqual(whIn.cleanWait(db, 'b1', null), { error: 'whNothingShort' });
  const r = whIn.cleanWait(db, 'b1', { materialId: 'm-tee' });
  assert.deepStrictEqual([r.bill.id, r.materialId, r.onTheWay], ['b1', 'm-tee', 4]);
  const w = whIn.applyWait(db, { ...r, at: at('2026-12-03', 12), by: 'Sara', newId });
  assert.deepStrictEqual(whIn.billGaps(db), [], 'decided: off «مستني منك»');
  assert.deepStrictEqual(whIn.billView(db, db.bills[0]).lines[0].waited, { at: w.at, by: 'Sara' }, 'the match card says it was decided');
  assert.deepStrictEqual(whIn.toReceive(db).map((b) => b.onTheWay), [4], 'still to receive');
  // Two of the four arrive: still decided.
  receive(db, { billId: 'b1', day: '2026-12-04', lines: [{ materialId: 'm-tee', variantId: B_M, qty: 2 }] });
  assert.deepStrictEqual(whIn.billGaps(db), []);
  // Recorded again for the same item: one record, the newest.
  whIn.applyWait(db, { ...whIn.cleanWait(db, 'b1', { materialId: 'm-tee' }), at: at('2026-12-04', 12), newId });
  assert.deepStrictEqual(db.whBillWaits.map((x) => [x.billId, x.onTheWay, x.by || null]), [['b1', 2, null]]);
  // The supplier takes the last two off the bill (a supplier return from what is on the way): nothing left.
  const mv = stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'return', date: '2026-12-05', at: at('2026-12-05'), id: 'r1', placeId: whIn.returnPlace(db, 'm-tee', 's1', 2) });
  db.supReturns = [{ id: 'sr1', partyId: 's1', amount: 180, date: '2026-12-05', createdAt: at('2026-12-05'), moveId: mv.id, materialId: 'm-tee', qty: 2 }];
  assert.deepStrictEqual(whIn.toReceive(db), []);
  assert.deepStrictEqual(whIn.billGaps(db), []);
  // Another bill short, then cancelled: the line goes with it.
  enterBill(db, { id: 'b2', date: '2026-12-06', lines: [{ materialId: 'm-tee', qty: 5, price: 90 }] });
  receive(db, { billId: 'b2', day: '2026-12-06', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 4 }] });
  assert.deepStrictEqual(gapsOf(db), [['b2', [['m-tee', 5, 4, 1, 0, 90]], 90]]);
  cancelBill(db, 'b2', '2026-12-07');
  assert.deepStrictEqual(whIn.billGaps(db), []);
  assert.deepStrictEqual(whIn.cleanWait(db, 'b2', { materialId: 'm-tee' }), { error: 'whBillGone' });
  same(db, 'returned and cancelled');
});

test('W-76: more counted than billed: a line at the receipt price until a bill takes the extra; shorts and extras of one bill in one line', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 5, price: 90 }, { materialId: 'm-film', qty: 10, price: 35 }] });
  const note = receive(db, { billId: 'b1', day: '2026-12-03', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 7 }, { materialId: 'm-film', variantId: '', qty: 8 }] });
  assert.deepStrictEqual(gapsOf(db), [['b1', [['m-film', 10, 8, 2, 0, 70], ['m-tee', 5, 7, 0, 2, 200]], 270]], 'two metres short at 35, two T-shirts over at the listed 100');
  const g = whIn.billGaps(db)[0];
  assert.deepStrictEqual([g.short, g.over, g.notes], [2, 2, [note.no]]);
  // Finance enters a second bill for the two extra T-shirts and matches it: the extra leaves the line.
  enterBill(db, { id: 'b2', date: '2026-12-04', lines: [{ materialId: 'm-tee', qty: 2, price: 95 }], receiptId: note.id });
  assert.deepStrictEqual(gapsOf(db), [['b1', [['m-film', 10, 8, 2, 0, 70]], 70]], 'only the film short left');
  assert.strictEqual(bal(db, '2120'), 0);
  same(db, 'extra billed');
});

test('W-76: goods counted before their bill, then a bill for more than came: a line from the match; oldest bill first', () => {
  const db = shop();
  const note = receive(db, { day: '2026-12-02', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 6 }] });
  assert.deepStrictEqual(whIn.billGaps(db), [], 'no bill yet: «في المخزن من غير فاتورة», not a bill difference');
  enterBill(db, { id: 'b9', date: '2026-12-05', lines: [{ materialId: 'm-tee', qty: 4, price: 90 }] });
  receive(db, { billId: 'b9', day: '2026-12-05', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 3 }] });
  enterBill(db, { id: 'b1', date: '2026-12-04', lines: [{ materialId: 'm-tee', qty: 8, price: 90 }], receiptId: note.id });
  assert.deepStrictEqual(gapsOf(db), [['b1', [['m-tee', 8, 6, 2, 0, 180]], 180], ['b9', [['m-tee', 4, 3, 1, 0, 90]], 90]], 'the matched note counts for its bill');
  assert.strictEqual(whIn.billGaps(db)[0].notes[0], note.no);
});
