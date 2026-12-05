'use strict';

// #294 and card 22 (Management, 4 Dec 2026): the person who recorded a receipt note cancels it the same day («الغي
// الإذن»: the quantities go back to what they were, the bill's pieces back on the way, the pieces with no bill out of
// the books); after that day they ask Management for a correction («اطلب تصحيح», a team request in «الموافقات»): his
// yes cancels the note and records a new one with the right numbers in their name (same supplier, same bill). Never once
// Finance matched a bill to it, never once a piece of it was used. The pure rules (src/wh-receive.js) first, then the
// routes (src/warehouse-routes.js, src/roles.js) through the real app. Every step: 1300 in the books = the stock's value.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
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
const PARTIES = [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل' }];
let n = 0;
const newId = () => `id${++n}`;

function shop() {
  const db = { orders: [], books: { startDate: START }, accountSettings: {}, parties: PARTIES, materials: [
    { id: 'm-tee', name: 'Tee blank', unit: 'piece', lowAt: null, suppliers: [{ partyId: 's1', price: 100 }], kind: 'blank', mode: 'stock', productId: 'tee' },
    { id: 'm-film', name: 'DTF film', unit: 'meter', lowAt: null, suppliers: [{ partyId: 's1', price: 40 }], kind: 'supply' },
  ] };
  skus.ensure(db, [TEE]);
  const lines = [...wh.linesOf(db, db.materials[0], TEE).map((l) => ({ materialId: 'm-tee', variantId: l.id, counted: 0 })), { materialId: 'm-film', variantId: '', counted: 0 }];
  wh.applyOpening(db, lines, { date: START, at: at(START, 8), newId, productOf });
  return db;
}
function enterBill(db, { id, date, lines }) {
  db.bills ||= [];
  const b = { id, partyId: 's1', no: id, date, createdAt: at(date, 9), lines: lines.map((l) => ({ text: l.materialId, materialId: l.materialId, qty: l.qty, price: l.price, total: l.qty * l.price })) };
  db.bills.push(b);
  for (const l of b.lines) stock.addLot(db, { materialId: l.materialId, qty: l.qty, unitCost: l.price, date, source: 'bill', billId: id, partyId: 's1', at: b.createdAt, id: `lot-${id}-${l.materialId}`, placeId: whIn.billPlace(db, l.materialId, 's1') });
  return b;
}
const receive = (db, { billId = null, lines, day }) => {
  const r = whIn.cleanReceipt(db, { partyId: 's1', billId, lines }, { parties: PARTIES, productOf });
  assert.ok(!r.error, r.error);
  return whIn.applyReceipt(db, { ...r, date: day, at: at(day, 11), by: 'MAHMOUD', byId: 'k1', newId });
};
const bal = (db, code) => { ledger._clearCache(); const t = ledger.totals(ledger.build(db)); return Math.round((((t.get(code) || {}).after) || 0) * 100) / 100; };
const value = (db) => Math.round(db.materials.reduce((s, m) => s + stock.stockOf(db, m.id).value, 0) * 100) / 100;
const same = (db, why) => assert.strictEqual(bal(db, '1300'), value(db), `${why}: 1300 ${bal(db, '1300')} = stock value ${value(db)}`);
const shelf = (db, materialId, variantId) => stock.stockOf(db, materialId, { variantId, placeId: 'main' }).qty;
const onTheWay = (db, billId) => (whIn.toReceive(db).find((b) => b.id === billId) || { onTheWay: 0 }).onTheWay;
const fix = (db, note, lines, { day = '2026-12-04', why = 'counted a carton twice' } = {}) => {
  const r = whIn.cleanFix(db, note, { no: note.no, lines, why });
  assert.ok(!r.error, r.reason);
  return whIn.applyFix(db, note, { ...r, at: at(day, 15), date: day, newDate: note.date, by: 'MAHMOUD', byId: 'k1', approvedBy: 'Ezzat', approvalId: 'ap1', newId });
};

test('#294: cancelled the same day, a note counted against a bill gives everything back: the bill\'s pieces on the way, the extra out of the books', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }] });
  const before = { way: onTheWay(db, 'b1'), b2120: bal(db, '2120'), value: value(db) };
  const note = receive(db, { billId: 'b1', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 8 }, { materialId: 'm-tee', variantId: B_M, qty: 4 }], day: '2026-12-03' });
  assert.deepStrictEqual([shelf(db, 'm-tee', W_M), shelf(db, 'm-tee', B_M), onTheWay(db, 'b1'), bal(db, '2120')], [8, 4, 0, -200], '10 from the bill, 2 with no bill at 100');
  assert.strictEqual(whIn.billGaps(db).length, 1, 'two over the bill: a line in «مستني منك»');
  same(db, 'counted in');
  assert.strictEqual(whIn.cancelBlock(db, note, { today: '2026-12-03' }), null);
  whIn.cancelReceipt(db, note, { at: at('2026-12-03', 12), date: '2026-12-03', by: 'MAHMOUD' });
  assert.deepStrictEqual([shelf(db, 'm-tee', W_M), shelf(db, 'm-tee', B_M), onTheWay(db, 'b1'), bal(db, '2120'), value(db)], [0, 0, before.way, before.b2120, before.value]);
  same(db, 'cancelled');
  const b = whIn.toReceive(db).find((x) => x.id === 'b1');
  assert.deepStrictEqual([b.received, b.notes], [false, []], 'the bill reads as not received');
  assert.deepStrictEqual(whIn.billGaps(db), [], 'nothing counted against the bill any more');
  assert.deepStrictEqual(whIn.waitingNotes(db), []);
  const v = whIn.receiptView(db, note);
  assert.deepStrictEqual([v.status, v.bills, v.noBill, v.waiting, v.cancelled.by, v.cancelled.fixed], ['cancelled', [], 0, false, 'MAHMOUD', false]);
  assert.ok(db.stockMoves.filter((m) => m.noteId === note.id && m.kind === 'transfer').every((m) => m.undone), 'its transfers taken back');
  // The bill's pieces can be counted in again, by a new note.
  receive(db, { billId: 'b1', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 10 }], day: '2026-12-03' });
  assert.deepStrictEqual([shelf(db, 'm-tee', W_M), onTheWay(db, 'b1'), bal(db, '2120')], [10, 0, 0]);
  same(db, 'counted again');
  assert.strictEqual(whIn.cancelBlock(db, note, { today: '2026-12-03' }), 'cancelled', 'once only');
});

test('#294: a note with no bill cancelled: its Dr 1300 / Cr 2120 leave with it; refused from another day, once matched (that reason first), once a piece was used', () => {
  const db = shop();
  const a = receive(db, { lines: [{ materialId: 'm-film', variantId: '', qty: 12 }], day: '2026-12-03' });
  assert.strictEqual(bal(db, '2120'), -480);
  assert.strictEqual(whIn.cancelBlock(db, a, { today: '2026-12-04' }), 'oldDay');
  assert.strictEqual(whIn.cancelBlock(db, a, { today: '2026-12-03' }), null);
  whIn.cancelReceipt(db, a, { at: at('2026-12-03', 12), date: '2026-12-03' });
  assert.deepStrictEqual([shelf(db, 'm-film', ''), bal(db, '2120'), bal(db, '1300')], [0, 0, 0]);
  same(db, 'cancelled');
  // Matched by Finance: refused (today or not), the matched reason first.
  const b = receive(db, { lines: [{ materialId: 'm-film', variantId: '', qty: 5 }], day: '2026-12-03' });
  const bill = enterBill(db, { id: 'b2', date: '2026-12-03', lines: [{ materialId: 'm-film', qty: 5, price: 35 }] });
  whIn.matchNote(db, b, bill, { date: '2026-12-03', at: at('2026-12-03', 13), newId });
  assert.strictEqual(whIn.cancelBlock(db, b, { today: '2026-12-03' }), 'matched');
  assert.strictEqual(whIn.cancelBlock(db, b, { today: '2026-12-09' }), 'matched');
  assert.strictEqual(whIn.fixBlock(db, b, { today: '2026-12-09' }), 'matched');
  // A piece used (issued), or moved to another place: refused; the quantities could not go back.
  const c = receive(db, { lines: [{ materialId: 'm-film', variantId: '', qty: 3 }], day: '2026-12-03' });
  stock.consume(db, { materialId: 'm-film', qty: 6, kind: 'use', date: '2026-12-03', at: at('2026-12-03', 14), id: 'u1' });
  assert.strictEqual(whIn.cancelBlock(db, c, { today: '2026-12-03' }), 'used');
  assert.strictEqual(whIn.fixBlock(db, c, { today: '2026-12-05' }), 'used');
  const d = receive(db, { billId: null, lines: [{ materialId: 'm-tee', variantId: W_M, qty: 4 }], day: '2026-12-03' });
  stock.transfer(db, { materialId: 'm-tee', qty: 1, from: { variantId: W_M }, to: { variantId: W_M, placeId: 'h-1' }, date: '2026-12-03', at: at('2026-12-03', 15), id: 't1' });
  assert.strictEqual(whIn.cancelBlock(db, d, { today: '2026-12-03' }), 'used');
  // Pieces owed before it came in, settled from it at once: used too.
  stock.consume(db, { materialId: 'm-tee', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03', 16), id: 'u2', variantId: B_M });
  const e = receive(db, { lines: [{ materialId: 'm-tee', variantId: B_M, qty: 5 }], day: '2026-12-03' });
  assert.strictEqual(whIn.cancelBlock(db, e, { today: '2026-12-03' }), 'used');
  same(db, 'the end');
});

test('card 22: Management\'s yes with 10 for 12 (no bill): the old note cancelled, a new one of 10 in the storekeeper\'s name; the bill on the way as it was', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-12-02', lines: [{ materialId: 'm-tee', qty: 6, price: 90 }] });
  const old = receive(db, { lines: [{ materialId: 'm-film', variantId: '', qty: 12 }], day: '2026-11-27' });
  assert.strictEqual(whIn.fixBlock(db, old, { today: '2026-11-27' }), 'today', 'today\'s note: «الغي الإذن»');
  assert.strictEqual(whIn.fixBlock(db, old, { today: '2026-12-04' }), null);
  const { made } = fix(db, old, [{ materialId: 'm-film', variantId: '', qty: 10 }]);
  assert.deepStrictEqual([shelf(db, 'm-film', ''), onTheWay(db, 'b1'), bal(db, '2120')], [10, 6, -400]);
  same(db, 'corrected');
  assert.deepStrictEqual([old.status, old.replacedBy, old.cancelled.fix.why, old.cancelled.fix.approvedBy], ['cancelled', made.id, 'counted a carton twice', 'Ezzat']);
  assert.deepStrictEqual([made.type, made.partyId, made.date, made.by, made.byId, made.replaces, made.lines.map((l) => [l.qty, l.early])], ['receipt', 's1', '2026-11-27', 'MAHMOUD', 'k1', old.id, [[10, 10]]]);
  assert.notStrictEqual(made.no, old.no, 'a new number');
  assert.deepStrictEqual(whIn.waitingNotes(db).map((x) => [x.id, x.noBill]), [[made.id, 10]], 'Finance sees the new one waiting for its bill');
});

test('card 22: counted against a bill: the new note takes the same bill; every number 0: cancelled, no new note, the bill\'s pieces back on the way', () => {
  const db = shop();
  enterBill(db, { id: 'b1', date: '2026-11-26', lines: [{ materialId: 'm-tee', qty: 10, price: 90 }] });
  const old = receive(db, { billId: 'b1', lines: [{ materialId: 'm-tee', variantId: W_M, qty: 9 }, { materialId: 'm-tee', variantId: B_M, qty: 3 }], day: '2026-11-27' });
  assert.strictEqual(bal(db, '2120'), -200);
  const { made } = fix(db, old, [{ materialId: 'm-tee', variantId: W_M, qty: 7 }, { materialId: 'm-tee', variantId: B_M, qty: 3 }]);
  assert.deepStrictEqual([shelf(db, 'm-tee', W_M), shelf(db, 'm-tee', B_M), onTheWay(db, 'b1'), bal(db, '2120'), made.billId], [7, 3, 0, 0, 'b1']);
  same(db, 'corrected to the bill');
  assert.deepStrictEqual(whIn.billGaps(db), [], 'exactly the bill now');
  const { made: none } = fix(db, made, [{ materialId: 'm-tee', variantId: W_M, qty: 0 }, { materialId: 'm-tee', variantId: B_M, qty: 0 }]);
  assert.strictEqual(none, null, 'no new note');
  assert.deepStrictEqual([shelf(db, 'm-tee', W_M), shelf(db, 'm-tee', B_M), onTheWay(db, 'b1'), made.status, made.replacedBy], [0, 0, 10, 'cancelled', undefined]);
  same(db, 'all 0');
  assert.strictEqual(whIn.fixBlock(db, made, { today: '2026-12-04' }), 'cancelled');
  // A bill cancelled meanwhile: the new note has no bill.
  const db2 = shop();
  enterBill(db2, { id: 'b9', date: '2026-11-26', lines: [{ materialId: 'm-film', qty: 4, price: 30 }] });
  const o2 = receive(db2, { billId: 'b9', lines: [{ materialId: 'm-film', variantId: '', qty: 4 }], day: '2026-11-27' });
  db2.bills[0].void = { at: at('2026-11-28') };
  whIn.unmatchBill(db2, 'b9', { at: at('2026-11-28') });
  stock.voidBillLots(db2, 'b9', at('2026-11-28'));
  const { made: m2 } = fix(db2, o2, [{ materialId: 'm-film', variantId: '', qty: 3 }]);
  assert.deepStrictEqual([m2.billId, shelf(db2, 'm-film', '')], [undefined, 3]);
  same(db2, 'bill gone');
});

test('card 22: a correction is checked: the note\'s number, every line once, numbers 0 or more (whole pieces), one changed, and what went wrong', () => {
  const db = shop();
  const note = receive(db, { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 12 }, { materialId: 'm-film', variantId: '', qty: 2.5 }], day: '2026-11-27' });
  const ok = [{ materialId: 'm-tee', variantId: W_M, qty: 10 }, { materialId: 'm-film', variantId: '', qty: 2.5 }];
  const reason = (body) => whIn.cleanFix(db, note, body).reason || null;
  assert.strictEqual(reason({ no: note.no, lines: ok, why: 'x' }), null);
  assert.deepStrictEqual(whIn.cleanFix(db, note, { no: note.no, lines: [...ok].reverse(), why: '  two\ncartons  ' }), { lines: [{ materialId: 'm-tee', variantId: W_M, qty: 10, was: 12 }, { materialId: 'm-film', variantId: '', qty: 2.5, was: 2.5 }], why: 'two cartons' }, 'in the note\'s order');
  assert.strictEqual(reason({ no: 'IN-9999', lines: ok, why: 'x' }), 'no');
  assert.strictEqual(reason({ no: note.no, lines: ok.slice(1), why: 'x' }), 'lines');
  assert.strictEqual(reason({ no: note.no, lines: [ok[0], ok[0]], why: 'x' }), 'lines');
  assert.strictEqual(reason({ no: note.no, lines: [ok[0], { materialId: 'm-tee', variantId: B_M, qty: 1 }], why: 'x' }), 'lines', 'no swapping a colour: 0 and a new note');
  assert.strictEqual(reason({ no: note.no, lines: [{ ...ok[0], qty: -1 }, ok[1]], why: 'x' }), 'qty');
  assert.strictEqual(reason({ no: note.no, lines: [{ ...ok[0], qty: '10' }, ok[1]], why: 'x' }), 'qty');
  assert.strictEqual(reason({ no: note.no, lines: [{ ...ok[0], qty: 10.5 }, ok[1]], why: 'x' }), 'qty', 'whole pieces (#216)');
  assert.strictEqual(reason({ no: note.no, lines: [{ ...ok[0], qty: 12 }, { ...ok[1], qty: 1.25 }], why: 'x' }), null, 'a part of a metre is fine');
  assert.strictEqual(reason({ no: note.no, lines: [{ ...ok[0], qty: 12 }, ok[1]], why: 'x' }), 'same');
  assert.strictEqual(reason({ no: note.no, lines: ok, why: '   ' }), 'why');
  assert.strictEqual(reason(null), 'no');
});

// ---------- Through the real app ----------
const { createApp } = require('../src/app');
const finance = require('../src/finance');

let server;
let base;
let dataDir;
let owner;
let fin;
let keeper;
let keeper2;
let ids;
let sup;
let film;
let tee;
let vids;
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles });
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` }, null)).status, 200);
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token };
};
const dbFile = () => path.join(dataDir, 'db.json');
const readDb = () => JSON.parse(fs.readFileSync(dbFile(), 'utf8'));
/** A change made on the data file between requests (each request starts from the saved data). */
const editDb = (fn) => { const d = readDb(); fn(d); fs.writeFileSync(dbFile(), JSON.stringify(d, null, 2)); };
const todayIs = () => finance.dayOf(new Date().toISOString());
const dayBefore = (d, k = 1) => new Date(Date.parse(`${d}T12:00:00Z`) - k * 864e5).toISOString().slice(0, 10);
const list = async (token = keeper) => {
  const r = await call('/api/admin/warehouse/receipts', 'GET', undefined, token);
  assert.strictEqual(r.status, 200, r.text);
  return r.json;
};
const rowOf = async (id, token = keeper) => (await list(token)).notes.find((x) => x.id === id);
const shelfOf = async (materialId, variantId = '') => {
  const item = (await call(`/api/admin/warehouse/items/${materialId}`, 'GET', undefined, owner)).json.item;
  return (item.lines.find((l) => l.id === variantId) || item).shelf;
};
/** A receipt note recorded by `token`, then (`daysAgo`) moved to an earlier day on the data file. */
const recorded = async (lines, { token = keeper, billId = null, daysAgo = 0 } = {}) => {
  const r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, ...(billId ? { billId } : {}), lines }, token);
  assert.strictEqual(r.status, 201, r.text);
  if (daysAgo) {
    const d = dayBefore(r.json.note.date, daysAgo);
    r.json.note.date = d;
    editDb((x) => {
      const note = x.stockNotes.find((y) => y.id === r.json.note.id);
      note.date = d;
      for (const l of x.stockLots) if ((l.receipt && l.receipt.noteId === note.id) || l.receivedIn === note.id) { l.date = d; if (l.receipt) l.receipt.date = d; }
    });
  }
  return r.json.note;
};
const pendingFixes = async () => ((await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals || []).filter((a) => a.action === 'POST /api/admin/warehouse/receipts/:id/fix');

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-rcancel-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  const f = await addMember('hoda', ['finance']);
  const k = await addMember('mahmoud', ['warehouse']);
  const k2 = await addMember('sara', ['warehouse']);
  [fin, keeper, keeper2] = [f.token, k.token, k2.token];
  ids = { fin: f.id, keeper: k.id, keeper2: k2.id };
  const t = todayIs();
  assert.strictEqual((await call('/api/admin/books/opening', 'PUT', { startDate: `${dayBefore(t, 40).slice(0, 8)}01`, places: { cash: 10000 }, capital: { ezzat: 5000, sherif: 5000 } })).status, 200);
  sup = (await call('/api/admin/parties', 'POST', { name: 'مورد المجات والزجاج' })).json.id;
  let item = await call('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 2, suppliers: [{ partyId: sup, price: 95 }] });
  assert.strictEqual(item.status, 201, item.text);
  tee = item.json.item.id;
  vids = item.json.item.lines.map((l) => l.id);
  item = await call('/api/admin/warehouse/items', 'POST', { name: 'زمزمية مياه سادة', unit: 'piece', kind: 'blank', lowAt: 2, suppliers: [{ partyId: sup, price: 40 }] });
  assert.strictEqual(item.status, 201, item.text);
  film = item.json.item.id;
  const lines = [...vids.map((v) => ({ materialId: tee, variantId: v, counted: 0 })), { materialId: film, variantId: '', counted: 0 }];
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('#294 route: the recorder cancels today\'s note (Management, Finance and another storekeeper can\'t); the bill\'s pieces back on the way; the list says so', async () => {
  let r = await call('/api/admin/bills', 'POST', { partyId: sup, no: 'F-0500', date: todayIs(), lines: [{ materialId: tee, text: 'تيشيرتات', qty: 10, price: 90 }] }, fin);
  assert.ok([200, 201].includes(r.status), r.text);
  const billId = r.json.bill.id;
  const note = await recorded([{ materialId: tee, variantId: vids[0], qty: 10 }], { billId });
  let row = await rowOf(note.id);
  assert.deepStrictEqual([row.own, row.sameDay, row.billMatched, row.used, row.status, row.fix], [true, true, false, false, 'done', undefined]);
  assert.strictEqual((await rowOf(note.id, keeper2)).own, false, 'not hers');
  assert.strictEqual((await rowOf(note.id, owner)).own, false, 'not Management\'s');
  assert.strictEqual((await call(`/api/admin/warehouse/receipts/${note.id}/cancel`, 'POST', {}, keeper2)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/receipts/${note.id}/cancel`, 'POST', {}, owner)).status, 403, 'Management gets no cancel on someone else\'s note');
  assert.strictEqual((await call(`/api/admin/warehouse/receipts/${note.id}/cancel`, 'POST', {}, fin)).status, 403, 'Finance records no receipts');
  assert.strictEqual((await call('/api/admin/warehouse/receipts/nope/cancel', 'POST', {}, keeper)).status, 404);
  assert.strictEqual(await shelfOf(tee, vids[0]), 10);
  r = await call(`/api/admin/warehouse/receipts/${note.id}/cancel`, 'POST', {}, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.cancelled.by], ['cancelled', 'MAHMOUD']);
  assert.strictEqual(await shelfOf(tee, vids[0]), 0);
  const l = await list(fin);
  assert.strictEqual(l.toReceive.find((b) => b.id === billId).onTheWay, 10, 'Finance: the bill to receive again');
  assert.ok(!l.waitingBill.some((x) => x.id === note.id));
  row = l.notes.find((x) => x.id === note.id);
  assert.deepStrictEqual([row.status, row.bills], ['cancelled', []]);
  // Once only; the refusal's words wait for their picture: today's generic line.
  r = await call(`/api/admin/warehouse/receipts/${note.id}/cancel`, 'POST', {}, keeper);
  assert.deepStrictEqual([r.status, r.json.refused, r.json.code], [409, 'cancelled', 'badRequest']);
  assert.match(r.json.error, /.+/);
  const ar = await fetch(`${base}/api/admin/warehouse/receipts/${note.id}/cancel`, { method: 'POST', headers: { Authorization: `Bearer ${keeper}`, 'Content-Type': 'application/json', 'Accept-Language': 'ar' }, body: '{}' }).then((x) => x.json());
  assert.strictEqual(ar.error, 'في حاجة مش مظبوطة في الطلب. حدّث الصفحة وحاول تاني.');
  // The activity line says it.
  const act = (await call('/api/admin/activity?limit=50', 'GET', undefined, owner)).json.entries.find((e) => e.action === 'POST /api/admin/warehouse/receipts/:id/cancel' && e.status === 200);
  assert.match(act.summary.en, new RegExp(`Cancelled receipt note ${note.no} from مورد المجات والزجاج, the quantities went back`));
  assert.match(act.summary.ar, new RegExp(`لغى إذن الاستلام ${note.no} من مورد المجات والزجاج، والكميات رجعت زي ما كانت`));
});

test('#294 route: refused from another day (the button forced), once a piece was issued, and for a note before ids were kept the recorder\'s name still counts', async () => {
  const old = await recorded([{ materialId: film, variantId: '', qty: 3 }], { daysAgo: 1 });
  const row = await rowOf(old.id);
  assert.deepStrictEqual([row.own, row.sameDay], [true, false]);
  let r = await call(`/api/admin/warehouse/receipts/${old.id}/cancel`, 'POST', {}, keeper);
  assert.deepStrictEqual([r.status, r.json.refused], [409, 'oldDay']);
  const used = await recorded([{ materialId: tee, variantId: vids[1], qty: 2 }]);
  editDb((x) => { delete x.stockNotes.find((y) => y.id === used.id).byId; });
  editDb((x) => { x.stockLots.find((l) => l.receipt && l.receipt.noteId === used.id).left = 1; });
  r = await call(`/api/admin/warehouse/receipts/${used.id}/cancel`, 'POST', {}, keeper);
  assert.deepStrictEqual([r.status, r.json.refused], [409, 'used'], 'hers by name, but a piece is gone');
  assert.strictEqual((await call(`/api/admin/warehouse/receipts/${used.id}/cancel`, 'POST', {}, keeper2)).status, 403);
});

test('card 22 route: a correction waits for Management (once; the same one again is «already»; another is refused), his card says what changes; his yes records the new note', async () => {
  const old = await recorded([{ materialId: film, variantId: '', qty: 12 }, { materialId: tee, variantId: vids[2], qty: 4 }], { daysAgo: 7 });
  const body = { no: old.no, lines: [{ materialId: film, variantId: '', qty: 10 }, { materialId: tee, variantId: vids[2], qty: 4 }], why: 'عدّيت كرتونة مرتين، ووصل ١٠ بس' };
  // Not today's, not someone else's, not blind.
  assert.strictEqual((await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body, keeper2)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body, fin)).status, 403);
  const today = await recorded([{ materialId: film, variantId: '', qty: 1 }]);
  let r = await call(`/api/admin/warehouse/receipts/${today.id}/fix`, 'POST', { no: today.no, lines: [{ materialId: film, variantId: '', qty: 2 }], why: 'x' }, keeper);
  assert.deepStrictEqual([r.status, r.json.refused], [409, 'today'], '«الغي الإذن» for today\'s');
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', { ...body, why: '' }, keeper);
  assert.deepStrictEqual([r.status, r.json.refused], [409, 'why']);
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', { ...body, lines: body.lines.map((l) => ({ ...l, qty: l.materialId === film ? 12 : 4 })) }, keeper);
  assert.deepStrictEqual([r.status, r.json.refused], [409, 'same']);
  const shelf0 = await shelfOf(film);
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body, keeper);
  assert.strictEqual(r.status, 202, r.text);
  assert.ok(r.json.pending && !r.json.already);
  const id = r.json.approval.id;
  assert.strictEqual(await shelfOf(film), shelf0, 'nothing changes until his yes');
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body, keeper);
  assert.deepStrictEqual([r.status, r.json.already, r.json.approval.id], [202, true, id], 'the same one again: «مستني الإدارة بالفعل»');
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', { ...body, why: 'something else' }, keeper);
  assert.deepStrictEqual([r.status, r.json.refused], [409, 'fixWaiting'], 'one open correction per note');
  const row = await rowOf(old.id);
  assert.deepStrictEqual([row.fix.id, row.status], [id, 'done']);
  assert.strictEqual((await rowOf(old.id, owner)).fix, undefined, 'the open request is shown on the recorder\'s row');
  // Management's card: counted once, in words; «١٢ ← ١٠» on the Arabic page, "12 → 10" in English (apv.fromTo).
  const fixes = await pendingFixes();
  assert.strictEqual(fixes.length, 1);
  const a = fixes[0];
  const day = (l) => new Date(`${old.date}T12:00:00Z`).toLocaleDateString(l === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC', ...(old.date.slice(0, 4) === todayIs().slice(0, 4) ? {} : { year: 'numeric' }) });
  const plain = (s) => s.replace(/[⁦-⁩]/g, '');
  assert.strictEqual(plain(a.summary.en), `Correction of a receipt note: ${old.no}, مورد المجات والزجاج, ${day('en')}`);
  assert.strictEqual(plain(a.summary.ar), `تصحيح إذن استلام: ${old.no}، مورد المجات والزجاج، ${day('ar')}`);
  assert.ok(a.summary.en.includes(old.no), 'the code whole, for search');
  assert.deepStrictEqual(a.changes, [
    { field: { en: 'زمزمية مياه سادة', ar: 'زمزمية مياه سادة' }, from: { en: '12', ar: '١٢' }, value: { en: '10', ar: '١٠' } },
    { field: { en: 'What went wrong', ar: 'الغلط' }, value: { en: body.why, ar: body.why } },
  ], 'only the changed line, then what went wrong');
  assert.deepStrictEqual([a.by.name, a.details.no, a.details.lines.length], ['MAHMOUD', old.no, 2]);
  const t0 = (await call('/api/admin/today', 'GET', undefined, owner)).json;
  assert.strictEqual(t0.counts.approvals, 1, '«موافقات مستنياك»: once');
  // His yes: the old note cancelled, a new one of 10 in the storekeeper's name, on the old day.
  r = await call(`/api/admin/approvals/${id}/approve`, 'POST', {}, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.approval.status, 'approved', JSON.stringify(r.json));
  assert.strictEqual(await shelfOf(film), shelf0 - 2);
  const d = readDb();
  const was = d.stockNotes.find((x) => x.id === old.id);
  const made = d.stockNotes.find((x) => x.id === was.replacedBy);
  assert.deepStrictEqual([was.status, was.cancelled.fix.approvalId, was.cancelled.fix.approvedBy], ['cancelled', id, 'owner']);
  assert.deepStrictEqual([made.replaces, made.by, made.byId, made.date, made.partyId, made.lines.map((l) => [l.materialId, l.qty])], [old.id, 'MAHMOUD', ids.keeper, old.date, sup, [[film, 10], [tee, 4]]]);
  const rows = await list();
  assert.deepStrictEqual([rows.notes.find((x) => x.id === old.id).status, rows.notes.find((x) => x.id === old.id).fix], ['cancelled', undefined]);
  assert.deepStrictEqual([rows.notes.find((x) => x.id === made.id).own, rows.notes.find((x) => x.id === made.id).status], [true, 'done'], 'the new note is the storekeeper\'s own');
  assert.strictEqual((await call('/api/admin/today', 'GET', undefined, owner)).json.counts.approvals, 0);
});

test('card 22 route: a withdraw and a no change nothing; a yes with every number 0 cancels with no new note; a yes on a note used meanwhile fails, nothing changed', async () => {
  const old = await recorded([{ materialId: film, variantId: '', qty: 5 }], { daysAgo: 2 });
  const body = (qty, why = 'wrong') => ({ no: old.no, lines: [{ materialId: film, variantId: '', qty }], why });
  const shelf0 = await shelfOf(film);
  let r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body(4), keeper);
  assert.strictEqual(r.status, 202, r.text);
  assert.strictEqual((await call(`/api/admin/approvals/${r.json.approval.id}`, 'DELETE', undefined, keeper)).status, 200);
  assert.strictEqual((await rowOf(old.id)).fix, undefined, 'back to «اطلب تصحيح»');
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body(3), keeper);
  assert.strictEqual(r.status, 202, r.text);
  assert.strictEqual((await call(`/api/admin/approvals/${r.json.approval.id}/reject`, 'POST', { note: 'عدّه تاني' }, owner)).status, 200);
  assert.deepStrictEqual([(await rowOf(old.id)).status, (await rowOf(old.id)).fix, await shelfOf(film)], ['done', undefined, shelf0]);
  // Every number 0.
  r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', body(0, 'not ours'), keeper);
  assert.strictEqual(r.status, 202, r.text);
  r = await call(`/api/admin/approvals/${r.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(r.json.approval.status, 'approved', r.text);
  const d = readDb();
  const was = d.stockNotes.find((x) => x.id === old.id);
  assert.deepStrictEqual([was.status, was.replacedBy, d.stockNotes.filter((x) => x.replaces === old.id).length, await shelfOf(film)], ['cancelled', undefined, 0, shelf0 - 5]);
  // Used after the request was sent: his yes fails («اتوافق عليه وما اتنفذش»), the note as it was.
  const other = await recorded([{ materialId: tee, variantId: vids[3], qty: 6 }], { daysAgo: 3 });
  r = await call(`/api/admin/warehouse/receipts/${other.id}/fix`, 'POST', { no: other.no, lines: [{ materialId: tee, variantId: vids[3], qty: 5 }], why: 'x' }, keeper);
  assert.strictEqual(r.status, 202, r.text);
  editDb((x) => { x.stockLots.find((l) => l.receipt && l.receipt.noteId === other.id).left = 5; });
  r = await call(`/api/admin/approvals/${r.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(r.json.approval.status, 'failed', r.text);
  assert.strictEqual(readDb().stockNotes.find((x) => x.id === other.id).status, 'done');
});

test('card 22 route: whoever doesn\'t see quantities gets no correction (blind stays blind); the cancel needs no quantities', async () => {
  // Management takes «يشوف الكميات» away from the storekeepers (his ticks are the role's).
  const on = (await call('/api/admin/warehouse/ticks', 'GET', undefined, owner)).json.ticks.filter((t) => t.on).map((t) => t.id);
  let r = await call('/api/admin/warehouse/ticks', 'PUT', { on: on.filter((x) => x !== 'wh.qty') }, owner);
  assert.strictEqual(r.status, 200, r.text);
  try {
    const s = (await call('/api/admin/session', 'GET', undefined, keeper2)).json;
    assert.ok(!s.perms.includes('wh.qty') && s.perms.includes('wh.receive'), JSON.stringify(s.perms));
    const old = await recorded([{ materialId: film, variantId: '', qty: 2 }], { token: keeper2, daysAgo: 1 });
    r = await call(`/api/admin/warehouse/receipts/${old.id}/fix`, 'POST', { no: old.no, lines: [{ materialId: film, variantId: '', qty: 1 }], why: 'x' }, keeper2);
    assert.strictEqual(r.status, 403);
    const row = await rowOf(old.id, keeper2);
    assert.deepStrictEqual([row.own, row.billMatched, 'qty' in row.lines[0]], [true, false, false], 'the row\'s facts, still no quantities');
    const now = await recorded([{ materialId: film, variantId: '', qty: 2 }], { token: keeper2 });
    r = await call(`/api/admin/warehouse/receipts/${now.id}/cancel`, 'POST', {}, keeper2);
    assert.strictEqual(r.status, 200, r.text);
    assert.ok(!('qty' in r.json.note.lines[0]), 'still no quantities in the answer');
  } finally {
    assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on }, owner)).status, 200);
  }
});
