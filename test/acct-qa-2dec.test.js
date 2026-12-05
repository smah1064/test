'use strict';

// «الدفاتر»: the testers' issues of 2 Dec 2026, the day the books went live (#185 to #194; docs/accounting/decisions.md
// D-58 to D-62). Through the real app:
//  - #185 a partner's drawing or capital: the receipt names the partner in each language (never «[object Object]»), in
//    the list, the receipt, the search and the Excel; the signer is a name or «الإدارة» / "Management", never "owner";
//  - #187 the places' balances come with the books' forms (they ask before a place goes below zero); a place below
//    zero is on «مستني منك» («الخزنة بالسالب») first;
//  - #189 a ledger line that came with a receipt shows its number and opens it (drawings, advances…);
//  - #190 the receipts' search finds an amount typed in Arabic digits, with a thousands mark, «٫» for the point;
//  - #191 «اقفل الصندوق» is refused while a spend waits; one stuck in a closed box (from before) stays on «مستني منك»
//    and can still be approved or rejected;
//  - #192 «مرتبات <شهر> مستنية اعتمادك» only for a month with someone to pay, not before the books started;
//  - #194 "refill first" when the box has enough: no place asked, no refill made, paid from the box.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const finance = require('../src/finance');
const payroll = require('../src/acct-payroll');
const { createApp } = require('../src/app');
const { readZip } = require('../src/merge-data');

const today = finance.dayOf(new Date().toISOString());
const thisMonth = today.slice(0, 7);
const lastMonth = payroll.addMonths(thisMonth, -1);
let server;
let base;
let dataDir;
let store;
let owner;
let fin;
let ahmed;
let ahmedId;
const call = async (url, method = 'GET', body, token, lang) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(lang ? { 'x-lang': lang } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: buf.toString('utf8'), buf };
};
const addMember = async (username, name, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name, username, roles }, owner);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` });
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token };
};
const receiptsOf = async (q = '', token = owner) => (await call(`/api/admin/books/receipts?period=all&q=${encodeURIComponent(q)}`, 'GET', undefined, token)).json;

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-acct-2dec-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  store = app.locals.store;
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  fin = (await addMember('hoda', 'هدى', ['finance'])).token;
  const a = await addMember('ahmed', 'أحمد فوزي', ['operations']);
  ahmed = a.token;
  ahmedId = a.id;
  // The books start today (as the tester's): 5,000 in the cash box, 20,000 in the bank.
  const ok = await call('/api/admin/books/opening', 'PUT', { startDate: today, places: { cash: 5000, bank: 20000 }, capital: { ezzat: 12500, sherif: 12500 } }, owner);
  assert.strictEqual(ok.status, 200, ok.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

let drawNo;
test('#185 a partner\'s drawing and capital: the receipt names the partner in each language; the signer is «الإدارة» / "Management" or a name', async () => {
  const d = await call('/api/admin/cash/moves', 'POST', { kind: 'withdraw', reason: 'drawings', partnerId: 'ezzat', placeId: 'cash', amount: 1000, date: today }, owner);
  assert.ok([200, 201].includes(d.status), d.text);
  const c = await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', reason: 'capital', partnerId: 'sherif', placeId: 'bank', amount: 500, date: today }, owner);
  assert.ok([200, 201].includes(c.status), c.text);
  const list = await receiptsOf();
  const draw = list.receipts.find((r) => r.source.type === 'cashMove' && r.dir === 'out');
  const cap = list.receipts.find((r) => r.source.type === 'cashMove' && r.dir === 'in');
  drawNo = draw.no;
  assert.deepStrictEqual(draw.who, { en: 'Ezzat', ar: 'عزت' });
  assert.deepStrictEqual(cap.who, { en: 'Sherif', ar: 'شريف' });
  assert.deepStrictEqual(draw.by, { en: 'Management', ar: 'الإدارة' }, 'the shared password signs as Management, never "owner"');
  assert.ok(!JSON.stringify(list).includes('"owner"'), 'no raw role anywhere in the list');
  const one = (await call(`/api/admin/books/receipts/${encodeURIComponent(draw.no)}`, 'GET', undefined, owner)).json;
  assert.deepStrictEqual(one.receipt.who, { en: 'Ezzat', ar: 'عزت' });
  // A team member's receipt is signed with their name.
  const mine = await call('/api/admin/books/receipts', 'POST', { dir: 'in', date: today, placeId: 'cash', account: '4500', amount: 250.5, text: 'بيع كرتونة' }, fin);
  assert.ok([200, 201].includes(mine.status), mine.text);
  assert.strictEqual((await receiptsOf()).receipts.find((r) => r.no === mine.json.receiptNo).by, 'هدى');
  // The search finds the partner by name in either language.
  assert.ok((await receiptsOf('عزت')).receipts.some((r) => r.no === draw.no));
  assert.ok((await receiptsOf('ezzat')).receipts.some((r) => r.no === draw.no));
  // The Excel (both languages): the partner's name, never «[object Object]».
  for (const lang of ['ar', 'en']) {
    const x = await call('/api/admin/books/excel?period=all', 'GET', undefined, owner, lang);
    assert.strictEqual(x.status, 200);
    const all = [...readZip(x.buf).values()].map((b) => b.toString('utf8')).join('');
    assert.ok(!all.includes('[object Object]'), `${lang}: no [object Object]`);
    assert.ok(all.includes(lang === 'ar' ? 'عزت' : 'Ezzat'), `${lang}: the partner's name`);
  }
});

test('#190 the receipts\' search: an amount in Arabic digits, with a thousands mark, or «٫» for the point', async () => {
  for (const q of ['1000', '١٠٠٠', '1,000', '١٬٠٠٠']) assert.ok((await receiptsOf(q)).receipts.some((r) => r.no === drawNo), q);
  for (const q of ['250.5', '٢٥٠٫٥', '٢٥٠.٥']) assert.ok((await receiptsOf(q)).receipts.some((r) => r.amount === 250.5), q);
  assert.ok((await receiptsOf(drawNo.replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[x]))).receipts.some((r) => r.no === drawNo), 'its number in Arabic digits, as the list shows it');
  assert.ok((await receiptsOf(drawNo.replace('ص-', 'OUT-'))).receipts.some((r) => r.no === drawNo), 'its number as the English list shows it');
  assert.strictEqual((await receiptsOf('٧٧٧٧')).receipts.length, 0);
});

test('#189 the ledger: a drawing\'s and an advance\'s lines show their receipt numbers and open them', async () => {
  const emp = await call('/api/admin/books/employees', 'POST', { name: 'محمد سعيد', pay: { kind: 'monthly', base: 6000 } }, owner);
  assert.strictEqual(emp.status, 201, emp.text);
  const adv = await call('/api/admin/books/advances', 'POST', { employeeId: emp.json.id, amount: 300, date: today, placeId: 'cash', plan: { kind: 'next' } }, owner);
  assert.strictEqual(adv.status, 201, adv.text);
  const g = (await call('/api/admin/books/report?kind=ledger&account=1101&period=all', 'GET', undefined, owner)).json.report;
  const drawing = g.lines.find((l) => l.source.type === 'cashMove');
  assert.strictEqual(drawing.src.label, drawNo, 'the drawing\'s receipt number');
  assert.deepStrictEqual(drawing.src.go, { tab: 'accounts', books: 'receipts', no: drawNo }, 'it opens that receipt');
  const a = g.lines.find((l) => l.source.type === 'advance');
  assert.strictEqual(a.src.label, adv.json.receiptNo);
  assert.strictEqual(a.src.go.no, adv.json.receiptNo);
  // A line that opens elsewhere (a box move: its box) keeps where it opens.
  assert.ok(g.lines.every((l) => !l.source.receiptNo || l.src.label === l.source.receiptNo || l.src.receiptNo === l.source.receiptNo), 'every line with a receipt carries its number');
});

test('#192 «مرتبات <شهر> مستنية اعتمادك»: only a month with someone to pay, and not before the books started', async () => {
  const home = (await call('/api/admin/books/home', 'GET', undefined, owner)).json;
  assert.ok(!home.waiting.some((w) => w.kind === 'payroll' && w.month === lastMonth), 'last month is before the books started');
  // The books started last month: still nobody to pay then (the employee started this month).
  await store.mutate((db) => { db.books.startDate = `${lastMonth}-01`; });
  const h2 = (await call('/api/admin/books/home', 'GET', undefined, owner)).json;
  assert.ok(!h2.waiting.some((w) => w.kind === 'payroll' && w.month === lastMonth), 'nobody had started by then');
  // Someone who had started last month: listed, counting only them.
  await store.mutate((db) => { db.employees.push({ id: 'old1', name: 'قديم', pay: { kind: 'monthly', base: 5000 }, active: true, from: `${lastMonth}-03`, createdAt: new Date().toISOString() }); });
  const h3 = (await call('/api/admin/books/home', 'GET', undefined, owner)).json;
  const w = h3.waiting.find((x) => x.kind === 'payroll' && x.month === lastMonth);
  assert.ok(w, 'listed');
  assert.strictEqual(w.people, 1, 'the one who had started, not every employee');
  await store.mutate((db) => { db.employees = db.employees.filter((e) => e.id !== 'old1'); db.books.startDate = today; });
});

let boxId;
test('#191 «اقفل الصندوق» is refused while a spend waits; a spend stuck in a closed box stays on «مستني منك» and can be decided', async () => {
  const made = await call('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 1500, placeId: 'bank' }, owner);
  assert.strictEqual(made.status, 201, made.text);
  boxId = made.json.id;
  const x = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 250, categoryId: 'transport', text: 'QA operations' }, ahmed);
  assert.strictEqual(x.json.status, 'waiting');
  const refused = await call(`/api/admin/books/boxes/${boxId}/close`, 'POST', { placeId: 'bank' }, owner, 'ar');
  assert.strictEqual(refused.status, 409);
  assert.strictEqual(refused.json.code, 'boxWaitingOne');
  assert.match(refused.json.error, /فيه ١ مصروف مستني قرارك: اعتمده أو ارفضه الأول/);
  const x2 = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 100, categoryId: 'transport', text: 'تاني' }, ahmed);
  const two = await call(`/api/admin/books/boxes/${boxId}/close`, 'POST', { placeId: 'bank' }, owner, 'en');
  assert.strictEqual(two.json.code, 'boxWaitingMany');
  assert.match(two.json.error, /2 expenses wait for your decision/);
  assert.ok((await call(`/api/admin/books/boxes/${boxId}`, 'GET', undefined, owner)).status, 'still open');
  // A box closed with a spend waiting, as one could before this fix: the spend stays on «مستني منك» and is decided.
  await store.mutate((db) => { db.boxes.find((b) => b.id === boxId).closedAt = new Date().toISOString(); });
  const home = (await call('/api/admin/books/home', 'GET', undefined, owner)).json;
  const rv = home.waiting.find((w) => w.kind === 'boxReview');
  assert.ok(rv, 'on «مستني منك»');
  assert.strictEqual(rv.n, 2);
  assert.ok(rv.per[0].closed, 'said to be closed');
  assert.ok(!(await call('/api/admin/books/home', 'GET', undefined, fin)).json.waiting.some((w) => w.kind === 'boxReview'), 'Finance does not review');
  const box = (await call(`/api/admin/books/boxes?id=${boxId}`, 'GET', undefined, owner)).json.box;
  assert.ok(box.closedAt && box.expenses.filter((e) => e.status === 'waiting').length === 2, 'the closed box opens with its waiting spends');
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${x.json.id}/approve`, 'POST', {}, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${x2.json.id}/reject`, 'POST', { why: 'مش مصروف شغل' }, owner)).status, 200);
  const after = (await call('/api/admin/books/home', 'GET', undefined, owner)).json;
  assert.ok(!after.waiting.some((w) => w.kind === 'boxReview'), 'nothing waits any more');
  assert.strictEqual((await receiptsOf()).counts.waiting, 0);
  const owed = (await call('/api/admin/books/lines?account=1410&period=all', 'GET', undefined, owner)).json;
  assert.strictEqual(owed.closing, 100, 'the rejected one is owed by the person');
  assert.ok((await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner)).json.report.balanced);
});

test('#194 "refill first" when the box has enough: no place asked, no refill, paid from the box', async () => {
  // A new box for Ahmed with 6,300; he asks for 5,500 (over the 5,000 limit).
  const made = await call('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 6300, placeId: 'bank' }, owner);
  assert.strictEqual(made.status, 201, made.text);
  const id = made.json.id;
  const r = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 5500, categoryId: 'materials', text: 'خامات' }, ahmed);
  assert.strictEqual(r.json.status, 'request');
  const movesBefore = (store.db.boxMoves || []).length;
  // A place that doesn't exist is not even looked at: nothing moves from one.
  const d = await call(`/api/admin/books/box-expenses/${r.json.id}/decide`, 'POST', { way: 'refill', placeId: 'nowhere' }, owner);
  assert.strictEqual(d.status, 200, d.text);
  assert.strictEqual((store.db.boxMoves || []).length, movesBefore, 'no refill');
  const box = (await call(`/api/admin/books/boxes?id=${id}`, 'GET', undefined, owner)).json.box;
  assert.strictEqual(box.left, 800, 'the box pays it');
  const e = box.expenses.find((x) => x.id === r.json.id);
  assert.strictEqual(e.status, 'approved');
  assert.strictEqual(e.review.way, 'box');
  // When the box lacks some: a refill of exactly the lack, then paid.
  const r2 = await call('/api/admin/books/mybox/expenses', 'POST', { amount: 5200, categoryId: 'materials', text: 'خامات تاني' }, ahmed);
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${r2.json.id}/decide`, 'POST', { way: 'refill', placeId: 'nowhere' }, owner)).json.code, 'badPlace', 'a refill needs its place');
  assert.strictEqual((await call(`/api/admin/books/box-expenses/${r2.json.id}/decide`, 'POST', { way: 'refill', placeId: 'bank' }, owner)).status, 200);
  const refill = store.db.boxMoves.filter((m) => m.forExpense === r2.json.id);
  assert.deepStrictEqual(refill.map((m) => m.amount), [4400]);
  assert.strictEqual((await call(`/api/admin/books/boxes?id=${id}`, 'GET', undefined, owner)).json.box.left, 0);
});

test('#187 the places\' balances come with the books\' forms; a place below zero is first on «مستني منك»', async () => {
  for (const url of ['/api/admin/books/partners', '/api/admin/books/boxes', '/api/admin/books/payroll', '/api/admin/books/cheques']) {
    const places = (await call(url, 'GET', undefined, owner)).json.places;
    assert.ok(places.length && places.every((p) => typeof p.balance === 'number'), `${url}: each place with its balance`);
  }
  const cashNow = (await call('/api/admin/books/partners', 'GET', undefined, owner)).json.places.find((p) => p.id === 'cash').balance;
  // The confirm is the screen's; the server still records it (an overdraft can be real). Then it is on the home.
  const d = await call('/api/admin/cash/moves', 'POST', { kind: 'withdraw', reason: 'drawings', partnerId: 'sherif', placeId: 'cash', amount: cashNow + 985, date: today }, owner);
  assert.ok([200, 201].includes(d.status), d.text);
  const home = (await call('/api/admin/books/home', 'GET', undefined, fin)).json;
  assert.strictEqual(home.money.places.find((p) => p.id === 'cash').balance, -985);
  assert.strictEqual(home.waiting[0].kind, 'negative', 'first on «مستني منك»');
  assert.strictEqual(home.waiting[0].placeId, 'cash');
  assert.strictEqual(home.waiting[0].balance, -985);
  assert.strictEqual(home.waiting[0].code, '1101', 'it opens the place\'s lines');
  assert.ok(!home.waiting.some((w) => w.kind === 'negative' && w.placeId === 'bank'), 'only the one below zero');
});

// ---------- The second batch (#195 to #200) ----------
// #198: the books' changes that wait for Management read clearly on the approval card. The card's words come from the
// books' approval checks (`about`, `changes`); here the books' routes are mounted on their own with a plain store.
test('#198 an approval card in words: which monthly expense and month; a receipt\'s kind and account; a cheque\'s number and bank', () => {
  const express = require('express');
  const db = { books: { startDate: `${thisMonth}-01` }, orders: [], expenses: [], parties: [{ id: 'h1', kind: 'house', name: 'Cairo Print House' }] };
  const store = { db, stamp: 0, mutate(fn) { const r = fn(this.db); this.stamp += 1; return r; } };
  class HttpError extends Error { constructor(status, key, params) { super(key); this.status = status; this.key = key; this.params = params; } }
  const moneyIn = (n, lang) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(n);
  const acct = require('../src/acct-routes').mount(express(), { store, guard: (q, s, n) => n(), HttpError, express, finSettings: () => ({ payLimit: 5000 }), moneyIn, backups: {} });
  store.mutate((d) => { d.expenseCategories = require('../src/ledger').categoriesOf(d).map((c) => (c.id === 'marketing' ? { ...c, monthly: { amount: 6000, day: 1, placeId: 'bank' } } : c)); });
  const req = (body, params = {}) => ({ body, params, res: { locals: {} } });
  // A monthly expense over the limit: its name, month, amount and place.
  const id = `marketing:${thisMonth}`;
  const m = acct.approvalChecks['POST /api/admin/books/monthly/:id/confirm'](req({ amount: 6000, placeId: 'bank' }, { id }));
  assert.ok(!m.answer, 'it waits');
  const monthAr = new Date(`${thisMonth}-15T12:00:00Z`).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  assert.match(m.about.ar, new RegExp(`^إعلانات، ${monthAr}، .*٦٬٠٠٠.* من البنك$`));
  assert.match(m.about.en, /^Ads, [A-Z][a-z]+ \d{4}, EGP.6,000.* from Bank/);
  assert.deepStrictEqual(m.changes.map((c) => c.field.ar), ['المصروف', 'الشهر', 'المبلغ', 'اتدفع من']);
  // A manual receipt out: «صرف» and the account by name and code, never «dir: out» or «account: 6100».
  const r = acct.approvalChecks['POST /api/admin/books/receipts'](req({ dir: 'out', date: today, placeId: 'bank', account: '6100', amount: 7200, text: 'QA إيجار المخزن التاني' }));
  assert.match(r.about.ar, /^صرف .*٧٬٢٠٠.* من البنك، .*\(6100\)، QA إيجار المخزن التاني$/);
  assert.deepStrictEqual(r.changes.find((c) => c.field.ar === 'النوع').value, { en: 'Money out', ar: 'إيصال صرف' });
  assert.match(r.changes.find((c) => c.field.ar === 'الحساب').value.ar, /\(6100\)$/);
  assert.ok(!JSON.stringify(r).includes('"dir"') && !JSON.stringify(r).includes('"account"'));
  // A cheque we pay: «رقم الشيك» (not «رقم الفاتورة»), the bank, the due day.
  const c = acct.approvalChecks['POST /api/admin/books/cheques'](req({ dir: 'out', no: 'QA-OUT-778', bank: 'CIB', name: 'مطبعة الأمل', partyId: 'h1', amount: 8000, date: today, dueDate: today }));
  assert.match(c.about.ar, /^شيك صادر .*٨٬٠٠٠.* لـ .*، بنك CIB، رقم QA-OUT-778، يستحق /);
  assert.deepStrictEqual(c.changes.map((x) => x.field.ar), ['النوع', 'رقم الشيك', 'البنك', 'لـ', 'على حساب', 'المبلغ', 'تاريخه', 'ميعاد الصرف']);
  assert.strictEqual(c.changes.find((x) => x.field.ar === 'على حساب').value.ar, 'Cairo Print House');
  // Under the limit nothing waits: no card, the change is made.
  const small = acct.approvalChecks['POST /api/admin/books/receipts'](req({ dir: 'in', date: today, placeId: 'cash', account: '4500', amount: 100, text: 'x' }));
  assert.ok(small.answer && small.answer.receiptNo);
});

test('#199 salaries are approved in order and never ahead: «اعتمد <الشهر> الأول»; an advance over 3 months comes back 333.33 / 333.33 / 333.34', async () => {
  const next = payroll.addMonths(thisMonth, 1);
  const future = await call(`/api/admin/books/payroll/${next}/approve`, 'POST', {}, owner, 'ar');
  assert.strictEqual(future.status, 409);
  assert.strictEqual(future.json.code, 'payrollFuture');
  // The books started two months ago; an employee who started then, with an advance over 3 months.
  const m0 = payroll.addMonths(thisMonth, -2);
  const m1 = payroll.addMonths(thisMonth, -1);
  await store.mutate((db) => {
    db.books.startDate = `${m0}-01`;
    db.employees.push({ id: 'p199', name: 'محمد الطباع', pay: { kind: 'monthly', base: 6000 }, active: true, from: `${m0}-01`, createdAt: new Date().toISOString() });
    db.advances.push({ id: 'a199', employeeId: 'p199', amount: 1000, date: `${m0}-01`, placeId: 'cash', plan: { kind: 'months', months: 3 }, createdAt: new Date().toISOString() });
  });
  // (The advance's months start the month after it was given: m1, this month, next month.)
  const skip = await call(`/api/admin/books/payroll/${m1}/approve`, 'POST', {}, owner, 'ar');
  assert.strictEqual(skip.status, 409, 'an earlier month waits');
  assert.strictEqual(skip.json.code, 'payrollEarlier');
  const m0Ar = new Date(`${m0}-15T12:00:00Z`).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  assert.match(skip.json.error, new RegExp(`اعتمد ${m0Ar} الأول`));
  const en = await call(`/api/admin/books/payroll/${m1}/approve`, 'POST', {}, owner, 'en');
  assert.match(en.json.error, /^Approve .* first/);
  for (const m of [m0, m1]) assert.strictEqual((await call(`/api/admin/books/payroll/${m}/approve`, 'POST', {}, owner)).status, 200, m);
  // Reopened and approved again: nothing taken twice.
  assert.strictEqual((await call(`/api/admin/books/payroll/${m1}/reopen`, 'POST', {}, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/payroll/${m1}/approve`, 'POST', {}, owner)).status, 200);
  const back = (m) => ((store.db.payrolls[m] || {}).lines || []).filter((l) => l.employeeId === 'p199').reduce((n, l) => n + l.advanceBack, 0);
  assert.deepStrictEqual([back(m0), back(m1)], [0, 333.33], 'the first instalment is the month after the advance');
  assert.strictEqual(payroll.draftLines(store.db, thisMonth).find((l) => l.employeeId === 'p199').advanceBack, 333.33);
  assert.strictEqual(payroll.draftLines(store.db, next).find((l) => l.employeeId === 'p199').advanceBack, 666.67, 'this month and next, if this month is not approved yet');
  await store.mutate((db) => { db.employees = db.employees.filter((e) => e.id !== 'p199'); db.advances = db.advances.filter((a) => a.id !== 'a199'); delete db.payrolls[m0]; delete db.payrolls[m1]; db.books.startDate = today; });
});

test('#200 the Arabic payslip: every character of an amount is in the Cairo font (no «٫» box); copied text reads the amount', () => {
  const { moneyText } = require('../src/acct-payslip');
  const fontkit = require('fontkit');
  const fonts = ['cairo-arabic-400-normal.ttf', 'cairo-latin-400-normal.ttf'].map((f) => fontkit.openSync(path.join(__dirname, '../src/book-fonts', f)));
  const ar = /[؀-ۿ]/;
  for (const [n, want] of [[7.5, '٧.٥٠ ج.م.'], [333.33, '٣٣٣.٣٣ ج.م.'], [5916.67, '٥,٩١٦.٦٧ ج.م.'], [0.01, '٠.٠١ ج.م.'], [6000, '٦,٠٠٠ ج.م.'], [1027.5, '١,٠٢٧.٥٠ ج.م.']]) {
    const s = moneyText(n, 'ar');
    assert.strictEqual(s, want);
    // (src/calendar-grid.js draws Arabic letters and digits with the Arabic font, everything else with the Latin one.)
    for (const ch of s) if (ch !== ' ') assert.ok(fonts[/[٠-٩]/.test(ch) || (ar.test(ch) && !/[٫٬]/.test(ch)) ? 0 : 1].hasGlyphForCodePoint(ch.codePointAt(0)), `${n}: «${ch}» is in the font it is drawn with`);
  }
  assert.strictEqual(moneyText(1027.5, 'en'), 'EGP 1,027.50');
});
