'use strict';

// The finance panel, part 1 (owner's plan, 29 Nov 2026): suppliers and printing houses as accounts, purchase bills
// (cash, credit or part paid), payments from a place of the cash book, returns and discounts, statements for any
// period (as a file for Excel and as a private link for WhatsApp), the cash book's places and their balances, and the
// limit above which a team member's payment waits for Management.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const finance = require('../src/finance');

let server;
let base;
let dataDir;
let owner;
const call = async (url, method = 'GET', body, token, headers = {}) => {
  const r = await fetch(base + url, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, headers: r.headers };
};
const signIn = async (username, password) => (await call('/api/admin/login', 'POST', { username, password })).json;
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  const done = await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` });
  assert.strictEqual(done.status, 200, done.text);
  return { id: r.json.id, token: (await signIn(username, `${username}-long-password`)).token };
};
const today = finance.dayOf(new Date().toISOString());

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-finance-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

// ---------- The rules (src/finance.js) ----------
test('amounts: digits in Arabic or English, commas, at most 2 decimals, within the limits', () => {
  assert.strictEqual(finance.amountOf('١٬٢٥٠٫٥'), 1250.5);
  assert.strictEqual(finance.amountOf('1,250.50'), 1250.5);
  assert.strictEqual(finance.amountOf(12.345), undefined);
  assert.strictEqual(finance.amountOf('0'), undefined);
  assert.strictEqual(finance.amountOf('0', { min: 0 }), 0);
  assert.strictEqual(finance.amountOf('abc'), undefined);
  assert.strictEqual(finance.amountOf(null), undefined);
  assert.strictEqual(finance.amountOf('1e9'), undefined);
});

test('a bill: each line is quantity × price, the bill their sum (nothing about VAT: owner, 29 Nov); what is refused', () => {
  const { bill } = finance.cleanBill({ no: 'F-1', date: '2026-11-20', lines: [
    { text: 'Mugs 11oz', qty: 100, price: 18, vat: 14 },
    { text: 'Delivery', qty: 1, price: 50 },
  ] });
  assert.strictEqual(bill.lines[0].total, 1800, 'a "vat" sent is ignored');
  assert.strictEqual(bill.total, 1850);
  assert.ok(!('vat' in bill) && !('net' in bill) && !('vat' in bill.lines[0]) && !('tax' in bill.lines[0]));
  const bad = (b) => finance.cleanBill({ date: '2026-11-20', lines: [{ text: 'x', qty: 1, price: 10 }], ...b }).error;
  assert.strictEqual(bad({ date: '2026-02-30' }), 'badDate');
  assert.strictEqual(bad({ dueDate: '2026-11-19' }), 'badDueDate');
  assert.strictEqual(bad({ lines: [] }), 'billLines');
  assert.strictEqual(bad({ lines: [{ text: '', qty: 1, price: 10 }] }), 'billLineText');
  assert.strictEqual(bad({ lines: [{ text: 'x', qty: 0, price: 10 }] }), 'badQty');
  assert.strictEqual(bad({ lines: [{ text: 'x', qty: 1, price: 0 }] }), 'badAmount');
  assert.strictEqual(bad({ lines: [{ materialId: 'nope', qty: 1, price: 1 }] }), 'badMaterial');
  // Quantities to 3 decimals (12.375 m of film), amounts to 2; a material's line is in the material's unit.
  const film = finance.cleanBill({ date: '2026-11-20', lines: [{ materialId: 'film', qty: '12.375', unit: 'carton', price: 120 }] }, { materials: [{ id: 'film', name: 'DTF film', unit: 'meter' }] }).bill;
  assert.deepStrictEqual([film.lines[0].qty, film.lines[0].unit, film.lines[0].total], [12.375, 'meter', 1485]);
  assert.strictEqual(bad({ lines: [{ text: 'x', qty: '1.2345', price: 10 }] }), 'badQty');
  assert.strictEqual(bad({ lines: [{ text: 'x', qty: 1, price: '10.005' }] }), 'badAmount');
});

test('open bills: payments settle the oldest first; overdue after the terms; the statement runs the balance', () => {
  const db = {
    parties: [{ id: 's1', kind: 'supplier', name: 'Paper Co', termsDays: 30 }],
    bills: [
      { id: 'b1', partyId: 's1', date: '2026-09-01', total: 1000 },
      { id: 'b2', partyId: 's1', date: '2026-10-15', total: 600 },
      { id: 'b3', partyId: 's1', date: '2026-11-20', total: 400 },
      { id: 'bx', partyId: 's1', date: '2026-11-21', total: 999, void: { at: 'x' } },
    ],
    supPayments: [{ id: 'p1', partyId: 's1', date: '2026-10-01', amount: 1200, placeId: 'cash' }],
    supReturns: [{ id: 'r1', partyId: 's1', date: '2026-11-01', amount: 100, text: 'Damaged' }],
  };
  const entries = finance.entriesOf(db, 's1');
  assert.deepStrictEqual(entries.map((e) => e.id), ['b1', 'p1', 'b2', 'r1', 'b3'], 'the voided bill is left out');
  assert.strictEqual(finance.balanceOf(entries), 700);
  const open = finance.openItems(entries, '2026-11-29', 30);
  // 1300 paid and returned: b1 (1000) in full, 300 of b2; b2 was due 14 Nov (late), b3 is due 20 Dec.
  assert.deepStrictEqual(open.map((o) => [o.id, o.left, o.overdue]), [['b2', 300, true], ['b3', 400, false]]);
  const sum = finance.partySummary(db, db.parties[0], '2026-11-29');
  assert.strictEqual(sum.balance, 700);
  assert.strictEqual(sum.overdue, 300);
  assert.strictEqual(sum.oldestOverdue, '2026-11-14');
  assert.strictEqual(sum.nextDue, '2026-12-20');
  const st = finance.statement(entries, '2026-10-01', '2026-11-30');
  assert.strictEqual(st.opening, 1000, 'b1 was before the period');
  assert.deepStrictEqual(st.lines.map((l) => l.balance), [-200, 400, 300, 700]);
  assert.strictEqual(st.closing, 700);
  assert.strictEqual(st.debit, 1000);
  assert.strictEqual(st.credit, 1300);
  assert.ok(!('vat' in st));
});

test('#292 24b: a printer\'s or workshop\'s days to pay never set count nothing late or due soon; 0 is cash; suppliers as before', () => {
  const day = '2026-12-04';
  const charges = (partyId) => [
    { id: `${partyId}-j1`, partyId, date: '2026-11-25', amount: 520 },
    { id: `${partyId}-j2`, partyId, date: '2026-12-01', amount: 300 },
  ];
  const db = {
    parties: [{ id: 'h-zero', kind: 'house', houseId: 'zero', termsDays: 0 }, { id: 'h-thirty', kind: 'house', houseId: 'thirty', termsDays: 30 }, { id: 's-none', kind: 'supplier', name: 'Paper' }],
    printHouses: [{ id: 'none', name: 'Laser' }, { id: 'zero', name: 'Zero' }, { id: 'thirty', name: 'Thirty' }],
    jobCharges: [...charges('h-none'), ...charges('h-zero'), ...charges('h-thirty')],
    bills: [{ id: 'sb', partyId: 's-none', date: '2026-11-25', total: 400 }],
  };
  const party = (id) => finance.partyOf(db, id);
  assert.strictEqual(finance.termsUnset(party('h-none')), true, 'never edited');
  assert.strictEqual(finance.termsUnset(party('h-zero')), false, '0 typed');
  assert.strictEqual(finance.termsUnset(party('h-thirty')), false);
  assert.strictEqual(finance.termsUnset(party('s-none')), false, 'a supplier is never "not set"');
  // Not set: every open line without a due day, none late; nothing late or due soon in the summary.
  const none = finance.openItemsFor(finance.entriesOf(db, 'h-none'), day, party('h-none'));
  assert.deepStrictEqual(none.map((o) => [o.id, o.dueDate, o.overdue, o.noDue, o.left]), [['h-none-j1', null, false, true, 520], ['h-none-j2', null, false, true, 300]]);
  const sNone = finance.partySummary(db, party('h-none'), day);
  assert.deepStrictEqual([sNone.balance, sNone.overdue, sNone.oldestOverdue, sNone.dueSoon, sNone.nextDue], [820, 0, null, 0, null]);
  // 0 typed: cash, late from day one (as before).
  const sZero = finance.partySummary(db, party('h-zero'), day);
  assert.deepStrictEqual([sZero.overdue, sZero.oldestOverdue], [820, '2026-11-25']);
  // 30 days: late only after them (25 Nov + 30 = 25 Dec): due later, nothing late.
  const sThirty = finance.partySummary(db, party('h-thirty'), day);
  assert.deepStrictEqual([sThirty.overdue, sThirty.dueSoon, sThirty.nextDue], [0, 0, '2026-12-25']);
  assert.deepStrictEqual(finance.openItemsFor(finance.entriesOf(db, 'h-thirty'), day, party('h-thirty')).map((o) => o.dueDate), ['2026-12-25', '2026-12-31']);
  // A supplier with no days: late from day one, as before.
  const sSup = finance.partySummary(db, party('s-none'), day);
  assert.deepStrictEqual([sSup.overdue, sSup.oldestOverdue], [400, '2026-11-25']);
  assert.ok(!finance.openItemsFor(finance.entriesOf(db, 's-none'), day, party('s-none')).some((o) => o.noDue));
  // Emptying the box again: not set again (the saved account loses termsDays).
  const cleaned = finance.cleanParty({ termsDays: '' }, { house: true }).party;
  assert.ok(!('termsDays' in cleaned));
  assert.strictEqual(finance.termsUnset({ kind: 'house', ...cleaned }), true);
});

test('#292: a printer\'s or workshop\'s jobs with where each is, its agreed day and days late (Cairo\'s day); the products set for it', () => {
  const day = '2026-12-04';
  const db = {
    orders: [
      { id: 'o1', number: 'POD-1007', items: [{ id: 'i1', status: 'printing', house: { state: 'away', houseId: 'H', due: '2026-11-30', step: 'sent' } }] },
      { id: 'o2', number: 'POD-1008', items: [{ id: 'i2', status: 'printing', house: { state: 'away', houseId: 'H', due: '2026-12-06', step: 'sent' } }] },
      { id: 'o3', number: 'POD-1021', items: [{ id: 'i3', status: 'printed', house: { state: 'back', houseId: 'H', due: '2026-12-01' } }] },
      // (Ready at the house: not late; a plan's job by its own trip; a trip now at another house is not this one's.)
      { id: 'o4', number: 'POD-1030', items: [{ id: 'i4', status: 'printing', house: { state: 'away', houseId: 'H', due: '2026-11-20', step: 'ready' } }] },
      { id: 'o5', number: 'POD-1031', items: [{ id: 'i5', status: 'printing', plan: { jobs: [{ id: 'jA', house: { state: 'away', houseId: 'H', due: '2026-12-02', step: 'sent' } }, { id: 'jB', house: { state: 'back', houseId: 'H' } }] } }] },
      { id: 'o6', number: 'POD-1032', items: [{ id: 'i6', status: 'printing', house: { state: 'away', houseId: 'OTHER', due: '2026-11-01' } }] },
    ],
    jobCharges: [
      { id: 'c1', partyId: 'h-H', houseId: 'H', itemId: 'i1', date: '2026-11-28', amount: 520 },
      { id: 'c2', partyId: 'h-H', houseId: 'H', itemId: 'i2', date: '2026-12-02', amount: 160 },
      { id: 'c3', partyId: 'h-H', houseId: 'H', itemId: 'i3', date: '2026-12-02', amount: 140 },
      { id: 'c4', partyId: 'h-H', houseId: 'H', itemId: 'i4', date: '2026-11-18', amount: 50 },
      { id: 'c5', partyId: 'h-H', houseId: 'H', itemId: 'i5', jobId: 'jA', date: '2026-11-29', amount: 30 },
      { id: 'c6', partyId: 'h-H', houseId: 'H', itemId: 'i5', jobId: 'jB', date: '2026-11-28', amount: 20 },
      { id: 'c7', partyId: 'h-H', houseId: 'H', itemId: 'i6', date: '2026-10-28', amount: 90 },
      { id: 'cx', partyId: 'h-H', houseId: 'H', itemId: 'i1', date: '2026-11-28', amount: 1, void: { at: 'x' } },
      { id: 'cy', partyId: 'h-OTHER', houseId: 'OTHER', itemId: 'i6', date: '2026-11-01', amount: 70 },
    ],
    productPrinters: { calligraphy: [{ houseId: 'H', kinds: ['laser'] }], sign: [{ houseId: 'OTHER', kinds: ['uv'] }, { houseId: 'H', kinds: ['uv'] }], mug: [{ houseId: 'OTHER', kinds: ['uv'] }] },
  };
  const jobs = finance.houseJobs(db, { id: 'h-H', kind: 'house', houseId: 'H' }, day);
  assert.deepStrictEqual(jobs.map((j) => [j.id, j.houseState, j.due, j.late]), [
    ['c7', null, null, 0], ['c6', 'back', null, 0], ['c5', 'away', '2026-12-02', 2], ['c4', 'away', '2026-11-20', 0],
    ['c3', 'back', null, 0], ['c2', 'away', '2026-12-06', 0], ['c1', 'away', '2026-11-30', 4],
  ], 'newest last in the list, so first here; the voided one left out');
  assert.strictEqual(jobs.find((j) => j.id === 'c3').itemStatus, 'printed');
  assert.deepStrictEqual(finance.houseMakes(db, 'H').sort(), ['calligraphy', 'sign']);
  assert.deepStrictEqual(finance.houseMakes({}, 'H'), []);
});

test('the statement as a CSV: a BOM for Arabic, numbers as numbers, text that could run a formula made safe', () => {
  const st = finance.statement([{ id: 'r', kind: 'return', date: '2026-11-01', debit: 0, credit: 50, text: '=HYPERLINK("x")' }], '2026-11-01', '2026-11-30');
  const csv = finance.statementCsv(st, { name: '+Evil' }, { lang: 'ar' });
  assert.ok(csv.startsWith('﻿'));
  assert.ok(csv.includes(`"'كشف حساب: +Evil"`) || csv.includes('كشف حساب: +Evil'), csv);
  assert.ok(!/(^|,)=HYPERLINK/m.test(csv), 'no cell starts with =');
  assert.ok(csv.includes(',-50\r\n'), 'the balance is a number');
});

test('the cash book: customers\' payments in, refunds and supplier payments out, transfers between places', () => {
  const db = {
    orders: [{ id: 'o1', number: 1001, payment: { method: 'wallet', received: [{ amount: 500, at: '2026-11-20T10:00:00Z' }, { amount: 100, at: '2026-10-01T10:00:00Z' }] }, refunds: [{ id: 'f1', amount: 50, at: '2026-11-21T10:00:00Z' }] }],
    supPayments: [{ id: 'p1', partyId: 's1', date: '2026-11-22', amount: 200, placeId: 'cash' }],
    expenses: [{ id: 'e1', date: '2026-11-23', amount: 30, placeId: 'cash', category: 'other' }, { id: 'e2', date: '2026-11-23', amount: 99, category: 'other' }],
    cashMoves: [{ id: 'm1', kind: 'transfer', date: '2026-11-24', from: 'vodafone', to: 'cash', amount: 300 }, { id: 'm2', kind: 'deposit', date: '2026-11-25', placeId: 'bank', amount: 1000 }],
  };
  const moves = finance.cashMoves(db, '2026-11-01');
  assert.ok(!moves.some((m) => m.date < '2026-11-01'), 'only from the day the book started');
  const bal = Object.fromEntries(finance.placeBalances(db, moves).map((p) => [p.id, p.balance]));
  assert.deepStrictEqual(bal, { cash: 70, bank: 1000, vodafone: 150, instapay: 0 });
  assert.strictEqual(finance.placeForMethod(db, 'instapay'), 'instapay');
  assert.strictEqual(finance.placeForMethod(db, 'cod'), 'cash');
  assert.strictEqual(finance.placeForMethod(db, 'transfer'), 'vodafone');
  assert.strictEqual(finance.cleanCashMove({ kind: 'transfer', date: today, from: 'cash', to: 'cash', amount: 5 }, { places: finance.DEFAULT_PLACES }).error, 'badPlace');
  assert.strictEqual(finance.cleanCashMove({ kind: 'withdraw', date: today, placeId: 'bank', amount: 5 }, { places: finance.DEFAULT_PLACES }).move.amount, -5);
});

// ---------- The routes ----------
test('a supplier, a bill paid in part, a payment, a return; the list and the account show the same numbers', async () => {
  const add = await call('/api/admin/parties', 'POST', { name: 'Cairo Paper', phone: '010 1234 5678', termsDays: 30 }, owner);
  assert.strictEqual(add.status, 201, add.text);
  const sid = add.json.id;
  assert.strictEqual(add.json.phone, '01012345678');
  assert.strictEqual((await call('/api/admin/parties', 'POST', { name: 'cairo paper' }, owner)).status, 409, 'the same name twice');
  assert.strictEqual((await call('/api/admin/parties', 'POST', { name: '' }, owner)).status, 400);

  const bill = await call('/api/admin/bills', 'POST', { partyId: sid, no: 'INV-7', date: today, lines: [{ text: 'A4 paper', qty: 10, price: 114 }], paidNow: 400, placeId: 'cash' }, owner);
  assert.strictEqual(bill.status, 201, bill.text);
  assert.strictEqual(bill.json.bill.total, 1140);
  assert.strictEqual(bill.json.payment.amount, 400);
  assert.strictEqual(bill.json.bill.dueDate, finance.addDays(today, 30), 'the rest is due after the supplier\'s terms');
  assert.strictEqual(bill.json.party.balance, 740);
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: sid, date: today, lines: [{ text: 'x', qty: 1, price: 10 }], paidNow: 20, placeId: 'cash' }, owner)).status, 400, 'more paid than the bill');
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: sid, date: today, lines: [{ text: 'x', qty: 1, price: 10 }], paidNow: 5 }, owner)).status, 400, 'paid from where?');
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: 'nobody', date: today, lines: [{ text: 'x', qty: 1, price: 10 }] }, owner)).status, 404);

  const pay = await call('/api/admin/supplier-payments', 'POST', { partyId: sid, amount: '٢٠٠', date: today, placeId: 'instapay', ref: 'TX-1' }, owner);
  assert.strictEqual(pay.status, 201, pay.text);
  assert.strictEqual(pay.json.party.balance, 540);
  const ret = await call('/api/admin/supplier-returns', 'POST', { partyId: sid, amount: 40, date: today, text: 'Two packs torn' }, owner);
  assert.strictEqual(ret.status, 201, ret.text);
  assert.strictEqual(ret.json.party.balance, 500);

  const list = (await call('/api/admin/parties', 'GET', undefined, owner)).json;
  const row = list.parties.find((p) => p.id === sid);
  assert.strictEqual(row.balance, 500);
  assert.strictEqual(row.paidMonth, 600);
  assert.strictEqual(list.totals.owed, 500);
  assert.strictEqual(list.payLimit, 5000);
  const acc = (await call(`/api/admin/parties/${sid}`, 'GET', undefined, owner)).json;
  assert.strictEqual(acc.summary.balance, 500);
  assert.strictEqual(acc.statement.closing, 500);
  assert.deepStrictEqual(acc.statement.lines.map((l) => l.kind), ['bill', 'return', 'payment', 'payment']);
  assert.strictEqual(acc.open.length, 1);
  assert.strictEqual(acc.open[0].left, 500);
  assert.strictEqual(acc.bills[0].lines[0].text, 'A4 paper');

  // The cash book: 400 out of the cash box, 200 out of InstaPay.
  const cash = (await call('/api/admin/cash', 'GET', undefined, owner)).json;
  assert.strictEqual(cash.startDate, today);
  const bal = Object.fromEntries(cash.places.map((p) => [p.id, p.balance]));
  assert.strictEqual(bal.cash, -400);
  assert.strictEqual(bal.instapay, -200);

  // A cancelled bill leaves the account; what was paid with it stays (it is money that left).
  assert.strictEqual((await call(`/api/admin/bills/${bill.json.bill.id}`, 'DELETE', undefined, owner)).status, 200);
  const after = (await call(`/api/admin/parties/${sid}`, 'GET', undefined, owner)).json;
  assert.strictEqual(after.summary.balance, -640, 'we paid 600 and returned 40 with nothing owed: in our favour');
  assert.strictEqual((await call(`/api/admin/bills/${bill.json.bill.id}`, 'DELETE', undefined, owner)).status, 404, 'once');
});

test('a printing house is an account of its own, named after the house; its terms can be set', async () => {
  const h = await call('/api/admin/houses', 'POST', { name: 'Nile Print', whatsapp: '01099998888', email: 'nile@example.com' }, owner);
  assert.strictEqual(h.status, 201, h.text);
  const list = (await call('/api/admin/parties', 'GET', undefined, owner)).json;
  const house = list.parties.find((p) => p.kind === 'house' && p.name === 'Nile Print');
  assert.ok(house, JSON.stringify(list.parties.map((p) => p.name)));
  const put = await call(`/api/admin/parties/${house.id}`, 'PUT', { name: 'Renamed', termsDays: 15, note: 'Pays Thursdays' }, owner);
  assert.strictEqual(put.status, 200, put.text);
  assert.strictEqual(put.json.name, 'Nile Print', 'the house keeps its own name');
  assert.strictEqual(put.json.termsDays, 15);
  const pay = await call('/api/admin/supplier-payments', 'POST', { partyId: house.id, amount: 300, date: today, placeId: 'cash' }, owner);
  assert.strictEqual(pay.status, 201, pay.text);
  assert.strictEqual(pay.json.party.balance, -300, 'paid in advance');
});

test('statements: as a file for Excel, and as a private link that shows that statement only', async () => {
  const s = (await call('/api/admin/parties', 'POST', { name: 'Ink House', whatsapp: '01011112222' }, owner)).json;
  await call('/api/admin/bills', 'POST', { partyId: s.id, no: 'K-1', date: today, lines: [{ text: 'Ink', qty: 2, price: 250 }] }, owner);
  const csv = await call(`/api/admin/parties/${s.id}/statement.csv?lang=en`, 'GET', undefined, owner);
  assert.strictEqual(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  assert.ok(csv.text.includes('Bill K-1'), csv.text);
  assert.ok(csv.text.includes('Closing balance'));
  // An Arabic name: the file still comes (Node refuses it in filename="…"; it goes in filename*).
  const ar = (await call('/api/admin/parties', 'POST', { name: 'مطبعة النيل' }, owner)).json;
  const arCsv = await call(`/api/admin/parties/${ar.id}/statement.csv`, 'GET', undefined, owner);
  assert.strictEqual(arCsv.status, 200, arCsv.text);
  assert.match(arCsv.headers.get('content-disposition'), /filename\*=UTF-8''statement-%D9%85/);

  const link = await call(`/api/admin/parties/${s.id}/statement-link`, 'POST', { lang: 'ar' }, owner);
  assert.strictEqual(link.status, 200, link.text);
  assert.ok(link.json.whatsapp.startsWith('https://wa.me/201011112222?text='), link.json.whatsapp);
  assert.ok(link.json.text.includes('كشف حساب'));
  const t = new URL(link.json.url).searchParams.get('t');
  const page = await fetch(`${base}/statement?t=${t}`);
  assert.strictEqual(page.status, 200);
  assert.strictEqual(page.headers.get('x-robots-tag'), 'noindex');
  const view = await call(`/api/statement?t=${encodeURIComponent(t)}`);
  assert.strictEqual(view.status, 200, view.text);
  assert.strictEqual(view.json.party.name, 'Ink House');
  assert.strictEqual(view.json.statement.closing, 500);
  assert.strictEqual(view.json.lang, 'ar');
  assert.ok(!('places' in view.json) && !('phone' in view.json.party), 'nothing else');
  // A link changed by hand is refused.
  const [b, sig] = t.split('.');
  const forged = `${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(b, 'base64url')), p: 'other' })).toString('base64url')}.${sig}`;
  assert.strictEqual((await call(`/api/statement?t=${forged}`)).status, 404);
  assert.strictEqual((await call('/api/statement?t=nonsense')).status, 404);
  // Only with a sign-in for everything else.
  assert.strictEqual((await call(`/api/admin/parties/${s.id}`)).status, 401);
  // A statement link is never a sign-in (security review, 29 Nov: it was signed with the sign-in key and passed as
  // Management): neither the link itself nor "statement." in front of it opens anything.
  for (const bearer of [t, `statement.${t}`]) {
    for (const url of ['/api/admin/session', '/api/admin/parties', '/api/admin/staff']) {
      assert.strictEqual((await call(url, 'GET', undefined, bearer)).status, 401, `${url} with ${bearer.slice(0, 12)}…`);
    }
  }
});

test('Finance: payments up to the limit go through; over it they wait for Management; Operations has no access', async () => {
  const fin = await addMember('mona', ['finance']);
  const ops = await addMember('omar', ['operations']);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Box Maker' }, fin.token)).json;
  assert.ok(s.id, 'Finance adds suppliers');
  assert.strictEqual((await call('/api/admin/parties', 'GET', undefined, ops.token)).status, 403);
  assert.strictEqual((await call('/api/admin/cash', 'GET', undefined, ops.token)).status, 403);

  const small = await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 5000, date: today, placeId: 'cash' }, fin.token);
  assert.strictEqual(small.status, 200, small.text);
  assert.strictEqual(small.json.party.balance, -5000);
  const big = await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 5000.01, date: today, placeId: 'cash' }, fin.token);
  assert.strictEqual(big.status, 202, big.text);
  assert.ok(/Box Maker/.test(big.json.approval.summary.en), big.json.approval.summary.en);
  assert.strictEqual((await call(`/api/admin/parties/${s.id}`, 'GET', undefined, fin.token)).json.summary.balance, -5000, 'nothing counts until approved');
  const ok = await call(`/api/admin/approvals/${big.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  assert.strictEqual((await call(`/api/admin/parties/${s.id}`, 'GET', undefined, fin.token)).json.summary.balance, -10000.01);

  // A bill on credit up to the limit goes through; over it, it waits too (owner, 29 Nov); paid now over the limit, it waits.
  const credit = await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ text: 'Boxes', qty: 100, price: 20 }] }, fin.token);
  assert.strictEqual(credit.status, 200, credit.text);
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ text: 'Boxes', qty: 1000, price: 20 }] }, fin.token)).status, 202, 'a big bill on credit waits');
  // Cancelling a bill is Management's decision: it waits, and the list says which bill.
  const cancel = await call(`/api/admin/bills/${credit.json.bill.id}`, 'DELETE', undefined, fin.token);
  assert.strictEqual(cancel.status, 202, cancel.text);
  assert.match(cancel.json.approval.summary.en, /Cancel bill .*Box Maker.*2,000/);
  const paid = await call('/api/admin/bills', 'POST', { partyId: s.id, date: today, lines: [{ text: 'Boxes', qty: 1000, price: 20 }], paidNow: 'all', placeId: 'bank' }, fin.token);
  assert.strictEqual(paid.status, 202, paid.text);
  // Moving money between our own places goes through; a withdrawal over the limit waits.
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', date: today, from: 'bank', to: 'cash', amount: 9000 }, fin.token)).status, 200);
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'withdraw', date: today, placeId: 'bank', amount: 9000 }, fin.token)).status, 202);
  // The limit and the places are Management's.
  assert.strictEqual((await call('/api/admin/finance/settings', 'PUT', { payLimit: 100 }, fin.token)).status, 403);
  assert.strictEqual((await call('/api/admin/cash/places', 'PUT', { places: [] }, fin.token)).status, 403);
  assert.strictEqual((await call(`/api/admin/supplier-payments/${small.json.payment.id}`, 'DELETE', undefined, fin.token)).status, 403);
  const set = await call('/api/admin/finance/settings', 'PUT', { payLimit: 100 }, owner);
  assert.strictEqual(set.status, 200, set.text);
  assert.strictEqual(set.json.payLimit, 100);
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 150, date: today, placeId: 'cash' }, fin.token)).status, 202);
  await call('/api/admin/finance/settings', 'PUT', { payLimit: 5000 }, owner);
  // Nothing about VAT for now (owner, 29 Nov).
  const settings = (await call('/api/admin/finance/settings', 'GET', undefined, owner)).json;
  assert.ok(!('vatRegistered' in settings) && !('vatRates' in settings), JSON.stringify(settings));
  assert.strictEqual((await call('/api/admin/finance/settings', 'PUT', { vatRegistered: true }, owner)).status, 400);
});

test('the cash book\'s places: renamed, a new one added; one left out is kept as archived, never lost', async () => {
  const cur = (await call('/api/admin/finance/settings', 'GET', undefined, owner)).json.places;
  const next = cur.filter((p) => p.id !== 'vodafone').map((p) => (p.id === 'bank' ? { ...p, name: { en: 'CIB', ar: 'البنك التجاري الدولي' } } : p));
  next.push({ kind: 'wallet', name: { en: 'Etisalat Cash', ar: 'اتصالات كاش' } });
  const put = await call('/api/admin/cash/places', 'PUT', { places: next }, owner);
  assert.strictEqual(put.status, 200, put.text);
  const got = put.json.places;
  assert.strictEqual(got.find((p) => p.id === 'bank').name.en, 'CIB');
  assert.ok(got.find((p) => p.id === 'vodafone').archived, 'kept, archived');
  assert.ok(got.some((p) => p.name.en === 'Etisalat Cash' && !p.archived));
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: 'h-x', amount: 1, date: today, placeId: 'vodafone' }, owner)).status, 404);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Tape Co' }, owner)).json;
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 1, date: today, placeId: 'vodafone' }, owner)).status, 400, 'an archived place takes no new payments');
  assert.strictEqual((await call('/api/admin/cash/places', 'PUT', { places: [{ kind: 'safe', name: { en: 'x' } }] }, owner)).status, 400);
});

test('an expense paid from a place comes off that place in the cash book', async () => {
  const before = (await call('/api/admin/cash', 'GET', undefined, owner)).json.places.find((p) => p.id === 'cash').balance;
  const e = await call('/api/admin/expenses', 'POST', { date: today, category: 'other', amount: 75, description: 'Tea', placeId: 'cash' }, owner);
  assert.strictEqual(e.status, 201, e.text);
  const after = (await call('/api/admin/cash', 'GET', undefined, owner)).json;
  assert.strictEqual(after.places.find((p) => p.id === 'cash').balance, finance.round2(before - 75));
  assert.ok(after.moves.some((m) => m.kind === 'expense' && m.amount === -75));
  assert.strictEqual((await call('/api/admin/expenses', 'POST', { date: today, category: 'other', amount: 5, placeId: 'nowhere' }, owner)).status, 400);
});

test('counts: the first count of a place is its starting amount; later ones record a shortage or a surplus', async () => {
  const s = (await call('/api/admin/parties', 'POST', { name: 'Count Co' }, owner)).json;
  const bal = async (id) => (await call('/api/admin/cash', 'GET', undefined, owner)).json.places.find((p) => p.id === id).balance;
  // (A place never counted: the first count sets it to the money found, whatever the book said.)
  const first = await call('/api/admin/cash/moves', 'POST', { kind: 'count', placeId: 'instapay', date: today, counted: 12000 }, owner);
  assert.strictEqual(first.status, 201, first.text);
  assert.strictEqual(first.json.start, true);
  assert.strictEqual(await bal('instapay'), 12000);
  await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 500, date: today, placeId: 'instapay' }, owner);
  const later = await call('/api/admin/cash/moves', 'POST', { kind: 'count', placeId: 'instapay', date: today, counted: 11480 }, owner);
  assert.strictEqual(later.status, 201, later.text);
  assert.strictEqual(later.json.start, undefined);
  assert.strictEqual(later.json.amount, -20, 'short by 20');
  assert.strictEqual(await bal('instapay'), 11480);
  const moves = (await call('/api/admin/cash?place=instapay', 'GET', undefined, owner)).json.moves;
  assert.ok(moves.some((m) => m.kind === 'count' && m.start && m.counted === 12000));
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'count', placeId: 'instapay', date: today, counted: -1 }, owner)).status, 400);
});

test('deposits and withdrawals say why; a transfer can lose a fee on the way', async () => {
  const bal = async () => Object.fromEntries((await call('/api/admin/cash', 'GET', undefined, owner)).json.places.map((p) => [p.id, p.balance]));
  const before = await bal();
  const put = await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', placeId: 'cash', date: today, amount: 1000, reason: 'capital', partnerId: 'sherif', note: 'From Management' }, owner);
  assert.strictEqual(put.status, 201, put.text);
  assert.strictEqual(put.json.reason, 'capital');
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', placeId: 'cash', date: today, amount: 10, reason: 'drawings' }, owner)).status, 400, 'money in is never "taken out"');
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'withdraw', placeId: 'cash', date: today, amount: 10, reason: 'nonsense' }, owner)).status, 400);
  const move = await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', date: today, from: 'cash', to: 'bank', amount: 500, fee: 5 }, owner);
  assert.strictEqual(move.status, 201, move.text);
  const after = await bal();
  assert.strictEqual(finance.round2(after.cash - before.cash), 500, '+1000 in, 500 moved out');
  assert.strictEqual(finance.round2(after.bank - before.bank), 495, 'the fee stayed on the way');
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', date: today, from: 'cash', to: 'bank', amount: 5, fee: 5 }, owner)).status, 400);
});

test('Finance: the limit counts the day\'s total, and a place\'s first count waits for Management', async () => {
  const fin = await addMember('nadia', ['finance']);
  const s = (await call('/api/admin/parties', 'POST', { name: 'Split Co' }, owner)).json;
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 3000, date: today, placeId: 'cash' }, fin.token)).status, 200);
  const second = await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 3000, date: today, placeId: 'cash' }, fin.token);
  assert.strictEqual(second.status, 202, 'two payments of 3,000 the same day are 6,000: over the limit');
  // (Back-dated, it still counts in today's total: what counts is the day it is entered. Security review, 29 Nov.)
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s.id, amount: 3000, date: finance.addDays(today, -1), placeId: 'cash' }, fin.token)).status, 202, 'back-dated: still today\'s total');
  // Dates: not in the future, not more than 45 days back, for a team member (those wait for Management).
  const s2 = (await call('/api/admin/parties', 'POST', { name: 'Dates Co' }, owner)).json;
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s2.id, amount: 10, date: finance.addDays(today, 1), placeId: 'cash' }, fin.token)).status, 202, 'a future date waits');
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s2.id, amount: 10, date: finance.addDays(today, -60), placeId: 'cash' }, fin.token)).status, 202, 'two months back waits');
  assert.strictEqual((await call('/api/admin/supplier-payments', 'POST', { partyId: s2.id, amount: 10, date: finance.addDays(today, -60), placeId: 'cash' }, owner)).status, 201, 'Management may');
  // A transfer's fee is money taken out: over the limit it waits.
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', date: today, from: 'bank', to: 'cash', amount: 99999, fee: 9000 }, fin.token)).status, 202, 'a big fee waits');
  // Amounts are plain digits.
  assert.strictEqual(finance.amountOf('0x10'), undefined);
  assert.strictEqual(finance.amountOf('1e3'), undefined);
  const count = await call('/api/admin/cash/moves', 'POST', { kind: 'count', placeId: 'bank', date: today, counted: 50 }, fin.token);
  assert.strictEqual(count.status, 202, count.text);
  assert.match(count.json.approval.summary.en, /First count of/);
});

test('Accounts profit: expenses for costs the orders already count (materials, printing, shipping) are not taken off twice', () => {
  const accounting = require('../src/accounting');
  const at = '2026-11-15T10:00:00Z';
  // 100 mug orders at EGP 150, each costing 50 (blank 35 + printing 15) and 60 to ship.
  const orders = Array.from({ length: 100 }, (_, i) => ({
    id: `o${i}`, number: 1000 + i, createdAt: at, customer: { name: 'Mona', phone: '01000000000' }, subtotal: 150, discount: 0, shipping: 0, total: 150, actualShipping: 60,
    payment: { method: 'wallet', status: 'paid', amount: 150, received: [{ amount: 150, at }] },
    items: [{ id: `i${i}`, productId: 'mug', productName: 'Mug', size: { id: '11oz' }, sides: [{ id: 'front' }], price: 150, status: 'shipped' }],
  }));
  const costs = { mug: { blank: 35, printFirst: 15 } };
  const expenses = [
    { id: 'e1', date: '2026-11-20', category: 'materials', amount: 3500, description: '100 blank mugs' },
    { id: 'e2', date: '2026-11-20', category: 'printing', amount: 1500, description: 'Printing house' },
    { id: 'e3', date: '2026-11-30', category: 'shipping', amount: 6000, description: 'Courier invoice' },
    { id: 'e4', date: '2026-11-01', category: 'rent', amount: 2000, description: 'Rent' },
  ];
  const r = accounting.report({ orders, costs, expenses, settings: {}, from: '2026-11-01', to: '2026-11-30' });
  assert.strictEqual(r.totals.revenue, 15000);
  assert.strictEqual(r.totals.itemCost, 5000);
  assert.strictEqual(r.totals.shippingCost, 6000);
  assert.strictEqual(r.totals.grossProfit, 4000);
  assert.strictEqual(r.totals.expenses, 2000, 'only the rent comes off');
  assert.strictEqual(r.totals.expensesInOrders, 11000, 'shown, not taken off again');
  assert.strictEqual(r.totals.netProfit, 2000, 'not 15,000 − 11,000 − 11,000 − 2,000 = −9,000');
  assert.deepStrictEqual(r.expenses.filter((e) => e.inOrders).map((e) => e.id).sort(), ['e1', 'e2', 'e3']);
  const csv = accounting.reportCsv(r, (v) => v, { lang: 'en' });
  assert.match(csv, /Paid for costs already in the orders \(not taken off again\),11000/);
  assert.match(csv, /Shipping \(already in the orders' costs\)/);
});

test('Accounts (QA #70): "money received" is what arrived; part payments count what came in; store credit is said apart', () => {
  const accounting = require('../src/accounting');
  const at = '2026-11-29T10:00:00Z';
  const order = (n, total, received, extra = {}) => ({
    id: `o${n}`, number: n, createdAt: at, customer: { name: 'QA' }, subtotal: total, discount: 0, shipping: 0, total,
    payment: { method: 'wallet', status: received >= total - (extra.creditUsed || 0) ? 'paid' : 'awaiting', amount: total - (extra.creditUsed || 0), received: received ? [{ amount: received, at }] : [], ...(extra.creditUsed ? { credit: extra.creditUsed } : {}) },
    items: [{ id: `i${n}`, productId: 'mug', productName: 'Mug', size: { id: '11oz' }, sides: [{ id: 'front' }], price: total, status: 'new' }],
    ...extra,
  });
  const orders = [order(1003, 325, 0, { creditUsed: 325 }), order(1002, 425, 423.5), order(1001, 425, 1.5)];
  const r = accounting.report({ orders, costs: {}, expenses: [], settings: {}, from: '2026-11-01', to: '2026-11-30' });
  assert.strictEqual(r.totals.collected, 425, 'the money that actually arrived');
  assert.strictEqual(r.totals.pending, 425, '1.50 + 423.50 still due');
  assert.strictEqual(r.totals.creditUsed, 325, 'paid with store credit: not income, not due');
  // Cash on delivery (the preview) as before: collected once shipped.
  const cod = { ...order(1004, 200, 0), payment: { method: 'cod', status: 'pending' } };
  cod.items[0].status = 'shipped';
  assert.strictEqual(accounting.report({ orders: [cod], costs: {}, expenses: [], settings: {}, from: '2026-11-01', to: '2026-11-30' }).totals.collected, 200);
});

test('an order paid in advance marked paid without an amount typed: its amount due counts as received, and in the cash book', () => {
  const accounting = require('../src/accounting');
  const at = '2026-11-29T10:00:00Z';
  const o = { id: 'm1', number: 2001, createdAt: at, customer: { name: 'QA' }, subtotal: 300, discount: 0, shipping: 0, total: 300,
    payment: { method: 'instapay', status: 'paid', amount: 300, paidAt: at, received: [] },
    items: [{ id: 'mi', productId: 'mug', productName: 'Mug', size: { id: '11oz' }, sides: [{ id: 'front' }], price: 300, status: 'new' }] };
  const r = accounting.report({ orders: [o], costs: {}, expenses: [], settings: {}, from: '2026-11-01', to: '2026-11-30' });
  assert.strictEqual(r.totals.collected, 300);
  assert.strictEqual(r.totals.pending, 0);
  const moves = finance.cashMoves({ orders: [o] }, '2026-11-01');
  assert.deepStrictEqual(moves.map((m) => [m.kind, m.placeId, m.amount]), [['customer', 'instapay', 300]]);
  // Marked "not paid" again: nothing.
  assert.strictEqual(finance.cashMoves({ orders: [{ ...o, payment: { ...o.payment, status: 'awaiting' } }] }, '2026-11-01').length, 0);
});
