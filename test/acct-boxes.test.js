'use strict';

// «الدفاتر» stage 2: receipts and sub-boxes (src/acct-receipts.js, src/acct-boxes.js and their routes in
// src/acct-routes.js; docs/accounting/how-it-works.md; decisions D-24 to D-33). The receipt numbers (one series in,
// one out, in the order records were made, never reused, a voided record keeps its number, nothing before the start
// date); every posting rule of the boxes (§4 "New records"); the always-balanced shop with boxes and manual receipts;
// through the real app: Management opens a box, the holder spends from «صندوقي» (only their own), Finance may not
// review, approve counts it, reject needs a reason and makes it owed (1410), over the limit waits before paying and is
// decided both ways (the receipt names the box), refill with the approved total, close; photos for Management, Finance
// and the holder only, at most 5; a manual receipt (over the limit, Finance's waits); the receipts list and Excel.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const receipts = require('../src/acct-receipts');
const boxes = require('../src/acct-boxes');
const { generated, at } = require('./acct-fixture');
const { createApp } = require('../src/app');
const { readZip } = require('../src/merge-data');

const START = '2026-12-01';
const linesOf = (b, id) => {
  const e = b.entries.find((x) => x.id === id);
  assert.ok(e, `${id} in ${b.entries.map((x) => x.id).join(', ')}`);
  return e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}${l.party ? `#${l.party}` : ''}`);
};

// ---------- Receipt numbers (D-24, D-25) ----------
test('D-24 receipts: one series in (س) and one out (ص), in the order made; a number is never reused; nothing before the start', () => {
  const db = {
    books: { startDate: START },
    orders: [{ id: 'o1', number: 'POD-1', payment: { received: [{ id: 'r1', amount: 100, at: at('2026-12-02', 9) }, { id: 'r0', amount: 50, at: at('2026-11-20') }] }, refunds: [{ id: 'f1', amount: 20, at: at('2026-12-03') }] }],
    expenses: [{ id: 'e1', date: '2026-12-02', amount: 10, category: 'rent', placeId: 'cash', createdAt: at('2026-12-02', 8) }, { id: 'e2', date: '2026-12-02', amount: 5, category: 'rent', createdAt: at('2026-12-02', 8) }],
    cashMoves: [{ id: 'c1', kind: 'deposit', date: '2026-12-04', placeId: 'cash', amount: 50, reason: 'income', createdAt: at('2026-12-04') }, { id: 'c2', kind: 'count', date: '2026-12-04', placeId: 'cash', amount: -5, createdAt: at('2026-12-04', 11) }],
  };
  assert.strictEqual(receipts.assignMissing(db), 4);
  assert.strictEqual(db.expenses[0].receiptNo, 'ص-00001');
  assert.strictEqual(db.orders[0].payment.received[0].receiptNo, 'س-00001');
  assert.strictEqual(db.orders[0].refunds[0].receiptNo, 'ص-00002');
  assert.strictEqual(db.cashMoves[0].receiptNo, 'س-00002');
  assert.ok(!db.orders[0].payment.received[1].receiptNo, 'before the start date: none');
  assert.ok(!db.cashMoves[1].receiptNo, 'a count is not a movement of money');
  assert.ok(!db.expenses[1].receiptNo, 'typed with no place: none until it is paid');
  // Voided: keeps its number. A new record takes the next number, never the voided one's.
  db.expenses[0].void = { at: 'x' };
  db.expenses[1].paid = { date: '2026-12-05', placeId: 'bank', at: at('2026-12-05') };
  assert.strictEqual(receipts.assignMissing(db), 1);
  assert.strictEqual(db.expenses[1].paid.receiptNo, 'ص-00003');
  assert.strictEqual(db.expenses[0].receiptNo, 'ص-00001');
  assert.strictEqual(receipts.assignMissing(db), 0, 'nothing twice');
  assert.strictEqual(receipts.keyOf('س-00214'), 'in-00214');
  assert.strictEqual(receipts.keyOf('../x'), null);
  assert.strictEqual(receipts.assignMissing({ books: {}, expenses: [{ id: 'z', date: '2026-12-02', amount: 1, placeId: 'cash' }] }), 0, 'no start date: no numbers');
});

// ---------- Sub-boxes: every posting rule (§4 "New records"; D-28, D-29) ----------
const boxShop = () => ({
  books: { startDate: START }, orders: [],
  boxes: [{ id: 'b1', holderStaffId: 'u1', name: 'أحمد فوزي', placeId: 'cash' }],
  boxMoves: [{ id: 'm1', boxId: 'b1', kind: 'fund', amount: 8000, placeId: 'cash', date: '2026-12-01', createdAt: at('2026-12-01') }],
  boxExpenses: [],
});
test('§4 a box: given Dr box / Cr place; spent Dr 1450 / Cr box; approved Dr category / Cr 1450 on the approval day; rejected Dr 1410 (the holder) / Cr 1450', () => {
  const db = boxShop();
  db.boxExpenses.push(
    { id: 'x1', boxId: 'b1', amount: 320, categoryId: 'transport', text: 'بنزين', date: '2026-12-27', status: 'waiting', createdAt: at('2026-12-27') },
    { id: 'x2', boxId: 'b1', amount: 1180, categoryId: 'shipping', text: 'شحن طرد', date: '2026-12-22', status: 'approved', createdAt: at('2026-12-22'), review: { at: at('2026-12-23') } },
    { id: 'x3', boxId: 'b1', amount: 350, categoryId: 'hospitality', text: 'غدا للفريق', date: '2026-12-24', status: 'rejected', createdAt: at('2026-12-24'), review: { at: at('2026-12-25'), why: 'مش مصروف شغل' } },
    { id: 'x4', boxId: 'b1', amount: 900, categoryId: 'equipment', text: 'حبر', date: '2026-12-20', status: 'approved', createdAt: at('2026-12-20'), review: { at: at('2026-12-20', 12) } },
  );
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'bm-m1'), ['1150:8000/0', '1101:0/8000']);
  assert.deepStrictEqual(linesOf(b, 'bx-x1'), ['1450:320/0', '1150:0/320']);
  assert.ok(!b.entries.some((e) => e.id === 'bx-x1-ok'), 'waiting: not an expense yet');
  assert.deepStrictEqual(linesOf(b, 'bx-x4-ok'), ['6500:900/0', '1450:0/900']);
  assert.deepStrictEqual(linesOf(b, 'bx-x2-ok'), ['2500:1180/0', '1450:0/1180'], 'shipping settles the courier\'s cost (D-9)');
  assert.strictEqual(b.entries.find((e) => e.id === 'bx-x2-ok').date, '2026-12-23', 'on the approval day (D-29)');
  assert.deepStrictEqual(linesOf(b, 'bx-x3-no'), ['1410:350/0#u1', '1450:0/350']);
  const st = boxes.boxState(db, db.boxes[0]);
  assert.deepStrictEqual([st.given, st.spent, st.left, st.waiting, st.waitingN, st.rejected], [8000, 2750, 5250, 320, 1, 350]);
  const t = ledger.totals(b);
  assert.strictEqual(t.get('1150').after, 5250, 'the box in the books = what is in it');
  assert.strictEqual(t.get('1450').after, 320, 'what waits for review');
  assert.ok(ledger.trialBalance(b).balanced);
});

test('§4 over the limit paid from the main cash box: Dr category / Cr that place (the box untouched); refill and close', () => {
  const db = boxShop();
  db.boxExpenses.push({ id: 'x1', boxId: 'b1', amount: 5800, categoryId: 'materials', text: 'رول فينيل', date: '2026-12-28', status: 'approved', paidFromPlace: 'bank', createdAt: at('2026-12-28'), review: { at: at('2026-12-28', 12), way: 'main' } });
  db.boxMoves.push({ id: 'm2', boxId: 'b1', kind: 'refill', amount: 2480, placeId: 'cash', date: '2026-12-28', createdAt: at('2026-12-28', 13) }, { id: 'm3', boxId: 'b1', kind: 'close', amount: 10480, placeId: 'cash', date: '2026-12-29', createdAt: at('2026-12-29') });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'bx-x1'), ['5100:5800/0', '1102:0/5800']);
  assert.deepStrictEqual(linesOf(b, 'bm-m2'), ['1150:2480/0', '1101:0/2480']);
  assert.deepStrictEqual(linesOf(b, 'bm-m3'), ['1101:10480/0', '1150:0/10480']);
  assert.strictEqual(ledger.totals(b).get('1150').after, 0, 'closed: nothing left in it');
  assert.strictEqual(boxes.boxState(db, db.boxes[0]).left, 0);
});

test('a request over the limit, before it is decided or once refused, moves nothing', () => {
  const db = boxShop();
  db.boxExpenses.push({ id: 'x1', boxId: 'b1', amount: 5800, categoryId: 'materials', text: 'x', date: '2026-12-28', status: 'request' }, { id: 'x2', boxId: 'b1', amount: 6000, categoryId: 'materials', text: 'y', date: '2026-12-28', status: 'refused' });
  const b = ledger.build(db);
  assert.ok(!b.entries.some((e) => e.id.startsWith('bx-')));
  assert.deepStrictEqual(boxes.boxState(db, db.boxes[0]).requests.map((r) => r.id), ['x1']);
});

test('a box expense as the holder sends it: over the limit it is a request (approved before paying); dates and words checked', () => {
  const db = boxShop();
  const ok = boxes.cleanExpense(db, { amount: '٤٥٠', categoryId: 'transport', text: 'تاكسي' }, { today: '2026-12-28', limit: 5000 });
  assert.deepStrictEqual([ok.expense.amount, ok.expense.status, ok.expense.date], [450, 'waiting', '2026-12-28']);
  assert.strictEqual(boxes.cleanExpense(db, { amount: 5800, categoryId: 'materials', text: 'x' }, { today: '2026-12-28', limit: 5000 }).expense.status, 'request');
  assert.strictEqual(boxes.cleanExpense(db, { amount: 10, categoryId: 'nope', text: 'x' }, { today: '2026-12-28', limit: 5000 }).error, 'badCategory');
  assert.strictEqual(boxes.cleanExpense(db, { amount: 10, categoryId: 'rent', text: '' }, { today: '2026-12-28', limit: 5000 }).error, 'boxExpenseText');
  assert.strictEqual(boxes.cleanExpense(db, { amount: 10, categoryId: 'rent', text: 'x', date: '2027-01-01' }, { today: '2026-12-28', limit: 5000 }).error, 'badDate');
});

test('always balanced with boxes and manual receipts: a generated shop stays balanced and each box = its state', () => {
  const db = generated(31, { orders: 60, days: 40 });
  db.boxes = [{ id: 'b1', holderStaffId: 'u1', name: 'منى', placeId: 'cash' }, { id: 'b2', holderStaffId: 'u2', name: 'كريم', placeId: 'bank' }];
  db.boxMoves = [{ id: 'm1', boxId: 'b1', kind: 'fund', amount: 10000, placeId: 'cash', date: '2026-12-02', createdAt: at('2026-12-02') }, { id: 'm2', boxId: 'b2', kind: 'fund', amount: 3000, placeId: 'bank', date: '2026-12-03', createdAt: at('2026-12-03') }];
  db.boxExpenses = [];
  const st = ['waiting', 'approved', 'rejected'];
  for (let i = 0; i < 30; i++) {
    const day = finance.addDays('2026-12-04', i % 20);
    db.boxExpenses.push({ id: `x${i}`, boxId: i % 3 ? 'b1' : 'b2', amount: 10 + i * 7, categoryId: ['transport', 'packaging', 'hospitality'][i % 3], text: `e${i}`, date: day, createdAt: at(day), status: st[i % 3], ...(i % 3 ? { review: { at: at(finance.addDays(day, 1)) } } : {}) });
  }
  db.boxExpenses.push({ id: 'big', boxId: 'b1', amount: 6000, categoryId: 'materials', text: 'big', date: '2026-12-20', status: 'approved', paidFromPlace: 'bank', createdAt: at('2026-12-20'), review: { at: at('2026-12-20', 12) } });
  db.boxMoves.push({ id: 'm3', boxId: 'b1', kind: 'refill', amount: 500, placeId: 'cash', date: '2026-12-21', createdAt: at('2026-12-21') });
  db.manualReceipts = [{ id: 'mr1', dir: 'in', date: '2026-12-10', placeId: 'cash', account: '4500', amount: 1800, text: 'بيع كرتونة' }, { id: 'mr2', dir: 'out', date: '2026-12-11', placeId: 'bank', account: '1350', amount: 300, text: 'سلفة لشركة' }];
  require('../src/acct-routes'); // (the manual receipts' rule is registered with the routes)
  const b = ledger.build(db);
  assert.ok(ledger.trialBalance(b).balanced);
  assert.ok(ledger.balanceSheet(b).balanced);
  const t = ledger.totals(b);
  for (const box of db.boxes) assert.ok(Math.abs(t.get(ledger.boxCode(db, box.id)).after - boxes.boxState(db, box).left) < 0.01, box.id);
  const waiting = db.boxExpenses.filter((x) => x.status === 'waiting' && !x.paidFromPlace).reduce((n, x) => n + x.amount, 0);
  assert.ok(Math.abs(t.get('1450').after - waiting) < 0.01, '1450 = what waits for review');
  assert.deepStrictEqual(linesOf(b, 'mr-mr1'), ['1101:1800/0', '4500:0/1800']);
  assert.deepStrictEqual(linesOf(b, 'mr-mr2'), ['1350:300/0', '1102:0/300']);
  // The places still equal the cash book (which lists the boxes' money and the receipts by hand).
  const book = finance.placeBalances(db, finance.cashMoves(db, START));
  const extra = {}; // (the cash book lists the boxes' money and the receipts by hand too: equal at once)
  for (const p of book) {
    const want = (p.id === 'cash' ? 50000 : 0) + p.balance + (extra[p.id] || 0);
    assert.ok(Math.abs(t.get(ledger.placeCode(db, p.id)).after - want) < 0.02, `${p.id}: ${t.get(ledger.placeCode(db, p.id)).after} = ${want}`);
  }
});

// ---------- Through the real app ----------
let server;
let base;
let dataDir;
let owner;
let fin;
let ahmed;
let mona;
let ahmedId;
const today = finance.dayOf(new Date().toISOString());
const call = async (url, method = 'GET', body, token, raw) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...(raw ? { 'Content-Type': 'image/jpeg' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: raw || (body === undefined ? undefined : JSON.stringify(body)) });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: buf.toString('utf8'), buf, headers: r.headers };
};
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username === 'ahmed' ? 'أحمد فوزي' : username, username, roles }, owner);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` });
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token };
};
const photo = () => sharp({ create: { width: 2400, height: 1800, channels: 3, background: { r: 240, g: 240, b: 230 } } }).jpeg().toBuffer();

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-boxes-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  fin = (await addMember('hoda', ['finance'])).token;
  const a = await addMember('ahmed', ['operations']);
  ahmed = a.token;
  ahmedId = a.id;
  mona = (await addMember('mona', ['operations'])).token;
  const ok = await call('/api/admin/books/opening', 'PUT', { startDate: `${today.slice(0, 7)}-01`, places: { cash: 20000, bank: 10000 }, capital: { ezzat: 15000, sherif: 15000 } }, owner);
  assert.strictEqual(ok.status, 200, ok.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

let boxId;
test('Management opens a box for Ahmed; Finance may read but not open or review; the holder sees only his own', async () => {
  const list = await call('/api/admin/books/boxes', 'GET', undefined, owner);
  assert.ok(list.json.staff.some((s) => s.id === ahmedId));
  assert.strictEqual((await call('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 8000, placeId: 'cash' }, fin)).status, 403);
  const made = await call('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 8000, placeId: 'cash', job: 'التوصيل والمشتريات' }, owner);
  assert.strictEqual(made.status, 201, made.text);
  boxId = made.json.id;
  assert.strictEqual(made.json.left, 8000);
  assert.match(made.json.moves[0].receiptNo, /^ص-\d{5}$/, 'the money given has its out receipt');
  assert.strictEqual((await call('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 10, placeId: 'cash' }, owner)).json.code, 'boxExists');
  assert.strictEqual((await call('/api/admin/books/boxes', 'GET', undefined, fin)).status, 200, 'Finance reads');
  assert.strictEqual((await call('/api/admin/books/boxes', 'GET', undefined, ahmed)).status, 403, 'a holder has «صندوقي», not the boxes list');
  const mine = await call('/api/admin/books/mybox', 'GET', undefined, ahmed);
  assert.strictEqual(mine.json.box.left, 8000);
  assert.strictEqual((await call('/api/admin/books/mybox', 'GET', undefined, mona)).json.box, null, 'Mona has none');
  assert.strictEqual((await call('/api/admin/books/mybox/expenses', 'POST', { amount: 10, categoryId: 'transport', text: 'x' }, mona)).json.code, 'noBox');
  const home = await call('/api/admin/books/home', 'GET', undefined, owner);
  assert.strictEqual(home.json.money.boxes[0].balance, 8000);
  assert.strictEqual(home.json.money.places.find((p) => p.id === 'cash').balance, 12000);
});

let spent;
test('the holder spends with a photo; Management approves one and rejects one (a reason needed); the rejected is owed', async () => {
  const a = await call('/api/admin/books/mybox/expenses', 'POST', { amount: '٣٢٠', categoryId: 'transport', text: 'بنزين ومواصلات توصيل طلبات' }, ahmed);
  assert.strictEqual(a.status, 201, a.text);
  assert.strictEqual(a.json.status, 'waiting');
  assert.match(a.json.receiptNo, /^ص-/, 'an out receipt at once');
  spent = a.json;
  const p = await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos`, 'POST', undefined, ahmed, await photo());
  assert.strictEqual(p.status, 201, p.text);
  const img = await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos/1`, 'GET', undefined, fin);
  assert.strictEqual(img.status, 200);
  assert.strictEqual(img.headers.get('content-type'), 'image/jpeg');
  assert.ok((await sharp(img.buf).metadata()).width <= 1600, 'kept at most 1600 px');
  assert.strictEqual((await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos/1`, 'GET', undefined, mona)).status, 403, 'another staff member: no');
  assert.strictEqual((await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos/1`, 'GET', undefined, ahmed)).status, 200, 'the holder: his own');
  assert.strictEqual((await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos`, 'POST', undefined, ahmed, Buffer.from('not an image'))).json.code, 'photoBad');
  for (let i = 0; i < 4; i++) await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos`, 'POST', undefined, fin, await photo());
  assert.strictEqual((await call(`/api/admin/books/receipts/${encodeURIComponent(a.json.receiptNo)}/photos`, 'POST', undefined, fin, await photo())).json.code, 'photoMax', 'at most 5');
  const b = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 350, categoryId: 'hospitality', text: 'غدا للفريق' }, ahmed);
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${a.json.id}/approve`, 'POST', {}, fin)).status, 403, 'Finance does not review');
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${a.json.id}/approve`, 'POST', {}, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${b.json.id}/reject`, 'POST', {}, owner)).json.code, 'rejectWhy');
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${b.json.id}/reject`, 'POST', { why: 'مش مصروف شغل' }, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${b.json.id}/approve`, 'POST', {}, owner)).json.code, 'boxExpenseDone');
  const mine = (await call('/api/admin/books/mybox', 'GET', undefined, ahmed)).json.box;
  assert.deepStrictEqual([mine.left, mine.owed, mine.waiting, mine.approvedSinceRefill], [7330, 350, 0, 320]);
  assert.strictEqual(mine.expenses.find((x) => x.id === b.json.id).review.why, 'مش مصروف شغل', 'he sees why');
  const owed = await call('/api/admin/books/lines?account=1410&period=all', 'GET', undefined, owner);
  assert.strictEqual(owed.json.closing, 350);
  // More than the box has (within the limit): refused, Management refills or pays from the main box.
  assert.strictEqual((await call('/api/admin/books/mybox/expenses', 'POST', { amount: 4999, categoryId: 'transport', text: 'x' }, ahmed)).status, 201);
  assert.strictEqual((await call('/api/admin/books/mybox/expenses', 'POST', { amount: 4999, categoryId: 'transport', text: 'y' }, ahmed)).json.code, 'boxNotEnough');
});

test('over the limit: it waits BEFORE paying; Management decides «ادفع من الخزنة الرئيسية» or «زوّد الصندوق الأول»; the receipt names the box', async () => {
  const r1 = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 5800, categoryId: 'materials', text: 'رول فينيل حراري' }, ahmed);
  assert.strictEqual(r1.json.status, 'request');
  assert.ok(!r1.json.receiptNo, 'no receipt until it is paid');
  const home = await call('/api/admin/books/home', 'GET', undefined, owner);
  assert.ok(home.json.waiting.some((w) => w.kind === 'boxRequest' && w.id === r1.json.id));
  assert.ok(!(await call('/api/admin/books/home', 'GET', undefined, fin)).json.waiting.some((w) => w.kind === 'boxRequest'), 'Finance does not decide');
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${r1.json.id}/decide`, 'POST', { way: 'main', placeId: 'bank' }, owner)).status, 200);
  const rec = (await call('/api/admin/books/receipts?period=all', 'GET', undefined, owner)).json.receipts.find((r) => r.source.id === r1.json.id);
  assert.strictEqual(rec.placeId, 'bank');
  assert.strictEqual(rec.fromBox, boxId, 'the receipt names the box it was for');
  const before = (await call('/api/admin/books/mybox', 'GET', undefined, ahmed)).json.box.left;
  const r2 = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 6000, categoryId: 'materials', text: 'خامات' }, ahmed);
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${r2.json.id}/decide`, 'POST', { way: 'refill', placeId: 'cash' }, owner)).status, 200);
  const after = (await call('/api/admin/books/mybox', 'GET', undefined, ahmed)).json.box;
  assert.strictEqual(after.left, 0, `refilled by what it lacked (${6000 - before}), then paid`);
  const tb = await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner);
  assert.ok(tb.json.report.balanced);
});

test('refill with the approved total, then close: what is left goes back', async () => {
  const st = (await call('/api/admin/books/mybox', 'GET', undefined, ahmed)).json.box;
  const r = await call(`/api/admin/books/boxes/${boxId}/refill`, 'POST', {}, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.left, st.left + st.approvedSinceRefill);
  assert.strictEqual(r.json.approvedSinceRefill, 0);
  assert.strictEqual((await call(`/api/admin/books/boxes/${boxId}/refill`, 'POST', {}, owner)).json.code, 'nothingToRefill');
  // (#191: not while a spend of it waits for a decision: the 4,999 spent above waits for review.)
  const waiting = (await call(`/api/admin/books/boxes?id=${boxId}`, 'GET', undefined, owner)).json.box.expenses.filter((x) => x.status === 'waiting');
  assert.strictEqual(waiting.length, 1);
  const refused = await call(`/api/admin/books/boxes/${boxId}/close`, 'POST', { placeId: 'cash' }, owner);
  assert.strictEqual(refused.status, 409);
  assert.strictEqual(refused.json.code, 'boxWaitingOne');
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${waiting[0].id}/approve`, 'POST', {}, owner)).status, 200);
  const c = await call(`/api/admin/books/boxes/${boxId}/close`, 'POST', { placeId: 'cash' }, owner);
  assert.strictEqual(c.status, 200, c.text);
  assert.strictEqual((await call('/api/admin/books/mybox', 'GET', undefined, ahmed)).json.box, null);
  const t = await call('/api/admin/books/report?kind=balance&period=all', 'GET', undefined, owner);
  assert.ok(!t.json.report.assets.some((a) => a.code === '1150'), 'the box holds nothing');
});

test('receipts: a manual one (Finance\'s over the limit waits), the list with its chips and search, one receipt with its entry, the Excel sheet', async () => {
  const small = await call('/api/admin/books/receipts', 'POST', { dir: 'in', date: today, placeId: 'cash', account: '4500', amount: 1800, text: 'ورشة الفن: بيع كرتونة تيشرتات' }, fin);
  assert.ok([200, 201].includes(small.status), small.text);
  assert.match(small.json.receiptNo, /^س-/);
  assert.strictEqual((await call('/api/admin/books/receipts', 'POST', { dir: 'out', date: today, placeId: 'cash', account: '1350', amount: 7000, text: 'سلفة لشركة' }, fin)).status, 202, 'over the limit: waits');
  assert.strictEqual((await call('/api/admin/books/receipts', 'POST', { dir: 'out', date: today, placeId: 'cash', account: '1101', amount: 10, text: 'x' }, owner)).json.code, 'badAccount', 'not a place against a place');
  const all = await call('/api/admin/books/receipts?period=all', 'GET', undefined, fin);
  assert.ok(all.json.counts.manual >= 1 && all.json.counts.in >= 1 && all.json.counts.out >= 3, JSON.stringify(all.json.counts));
  const found = await call(`/api/admin/books/receipts?period=all&q=${encodeURIComponent('كرتونة')}`, 'GET', undefined, fin);
  assert.deepStrictEqual(found.json.receipts.map((r) => r.no), [small.json.receiptNo]);
  const one = await call(`/api/admin/books/receipts/${encodeURIComponent(small.json.receiptNo)}`, 'GET', undefined, fin);
  assert.deepStrictEqual(one.json.entry.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['1101:1800/0', '4500:0/1800']);
  assert.strictEqual((await call(`/api/admin/books/receipts/${encodeURIComponent(small.json.receiptNo)}`, 'DELETE', undefined, fin)).status, 403, 'cancelled by Management only');
  assert.strictEqual((await call(`/api/admin/books/receipts/${encodeURIComponent(small.json.receiptNo)}`, 'DELETE', undefined, owner)).status, 200);
  const again = await call('/api/admin/books/receipts?period=all&chip=manual', 'GET', undefined, fin);
  assert.ok(again.json.receipts.find((r) => r.no === small.json.receiptNo).void, 'kept, shown «ملغي»');
  const x = await call('/api/admin/books/excel?period=all', 'GET', undefined, fin);
  const files = readZip(x.buf);
  assert.ok(/name="(الإيصالات|Receipts)"/.test(files.get('xl/workbook.xml').toString()));
  assert.ok(files.get('xl/worksheets/sheet6.xml').toString().includes(small.json.receiptNo));
});
