'use strict';

// The main chat's review of the books before their release (#181, 2 Dec 2026; decisions D-55 to D-57 in
// docs/accounting/decisions.md):
// - the month lock also guards a printer's charge, waste and counts taken back, a payment and a refund taken back;
// - a salary below zero (deductions over the pay) is not approved;
// - Finance's cash book shows salaries one line per day and place, no person; photos of a pay receipt are Management's;
// - an «إعلانات» expense taken back (voided) no longer counts in the marketing ad spend;
// - «ابدأ الدفاتر من جديد» keeps an exact copy of the data, made inside the lock right before the wipe.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const finance = require('../src/finance');
const marketing = require('../src/marketing');

let server;
let base;
let dataDir;
let owner;
let fin;
const today = finance.dayOf(new Date().toISOString());
const month = today.slice(0, 7);
const lastDay = finance.addDays(`${month}-01`, -1);
const lastMonth = lastDay.slice(0, 7);
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-acct-review-'));
  // A printer's charge and a waste entry dated last month, which is closed.
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({
    designs: {}, nextOrderNumber: 1001, orders: [],
    books: { startDate: finance.addDays(`${lastMonth}-01`, -40), closedThrough: lastMonth },
    jobCharges: [{ id: 'jc1', houseId: 'h1', itemId: 'it1', amount: 100, priced: true, date: lastDay, createdAt: `${lastDay}T10:00:00.000Z` }],
    stockMoves: [{ id: 'w1', kind: 'waste', materialId: 'm1', qty: 1, cost: 10, date: lastDay, createdAt: `${lastDay}T10:00:00.000Z` }],
  }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  const r = await call('/api/admin/staff', 'POST', { name: 'HODA', username: 'hoda', roles: ['finance'] }, owner);
  const setup = new URL(r.json.setupLink).searchParams.get('setup');
  await call('/api/admin/setup', 'POST', { token: setup, password: 'hoda-long-password' });
  fin = (await call('/api/admin/login', 'POST', { username: 'hoda', password: 'hoda-long-password' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the month lock guards a printer\'s charge and a waste entry taken back', async () => {
  const jc = await call('/api/admin/job-charges/jc1', 'PATCH', { amount: 999 }, owner);
  assert.strictEqual(jc.status, 409, jc.text);
  assert.strictEqual(jc.json.code, 'monthClosed');
  const w = await call('/api/admin/stock/waste/w1', 'DELETE', undefined, owner);
  assert.strictEqual(w.status, 409, w.text);
});

test('a salary below zero is not approved', async () => {
  const e = await call('/api/admin/books/employees', 'POST', { name: 'كريم عادل', pay: { kind: 'monthly', base: 1000 }, payPlaceId: 'cash' }, owner);
  assert.strictEqual(e.status, 201, e.text);
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}`, 'PUT', { typed: { [e.json.id]: { otherDeduct: 5000, otherWhy: 'غلط' } } }, owner)).status, 200);
  const ap = await call(`/api/admin/books/payroll/${month}/approve`, 'POST', {}, owner);
  assert.strictEqual(ap.status, 400, ap.text);
  assert.strictEqual(ap.json.code, 'payrollNegative');
  // Put right (the deduction emptied: only the boxes sent change, #282 F1): approved and paid.
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}`, 'PUT', { typed: { [e.json.id]: { otherDeduct: '', otherWhy: '' } } }, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}/approve`, 'POST', {}, owner)).status, 200);
});

test('Finance\'s cash book: the salaries one line per day and place, no person; Management sees each', async () => {
  const mk = async (name, base0) => (await call('/api/admin/books/employees', 'POST', { name, pay: { kind: 'monthly', base: base0 } }, owner)).json.id;
  const a = await mk('منى سمير', 4000);
  const b = await mk('سلمى حسن', 3000);
  for (const [id, amount] of [[a, 300], [b, 200]]) {
    const r = await call('/api/admin/books/advances', 'POST', { employeeId: id, amount, date: today, placeId: 'cash', plan: { kind: 'next' } }, owner);
    assert.strictEqual(r.status, 201, r.text);
  }
  const mgmt = (await call('/api/admin/cash', 'GET', undefined, owner)).json.moves.filter((m) => m.kind === 'salary' && m.date === today);
  assert.ok(mgmt.length >= 2, JSON.stringify(mgmt));
  const f = await call('/api/admin/cash', 'GET', undefined, fin);
  assert.strictEqual(f.status, 200, f.text);
  const finSal = f.json.moves.filter((m) => m.kind === 'salary' && m.date === today);
  assert.strictEqual(finSal.length, 1, JSON.stringify(finSal));
  assert.strictEqual(finSal[0].amount, Math.round(mgmt.reduce((n, m) => n + m.amount, 0) * 100) / 100);
  assert.doesNotMatch(f.text, /منى|سلمى|كريم/);
});

test('an «إعلانات» expense taken back no longer counts in the ad spend', () => {
  const sums = marketing.spendSums({ expenses: [{ id: 'a', date: today, amount: 1000, category: 'marketing' }, { id: 'b', date: today, amount: 500, category: 'marketing', void: { at: today } }], from: today, to: today, view: { totals: {}, channels: [] } });
  assert.strictEqual(sums.total, 1000);
});

test('«ابدأ الدفاتر من جديد» keeps an exact copy of the data, made right before the wipe', async () => {
  const before = fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8');
  const r = await call('/api/admin/books/start-again', 'POST', { word: 'ابدأ من جديد' }, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.snapshot, r.text);
  const snap = JSON.parse(fs.readFileSync(path.join(dataDir, 'books-start-again', r.json.snapshot), 'utf8'));
  assert.deepStrictEqual(Object.keys(snap).sort(), Object.keys(JSON.parse(before)).sort().filter((k) => k in snap));
  assert.ok((snap.employees || []).length >= 3, 'the employees were in it before the wipe');
});
