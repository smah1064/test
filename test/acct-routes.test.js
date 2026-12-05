'use strict';

// «الدفاتر» The books' routes through the real app (src/acct-routes.js and the `// acct:` wiring in src/app.js;
// docs/accounting/how-it-works.md §4 and §8). Who may see and do what (§7): Management everything, Finance the books
// but never setup and never a person's pay, Operations nothing; the opening must balance; the month lock refuses
// money records dated in a closed month; void, never delete; a capital deposit names its partner; the refund limit is
// the money received; the monthly expenses; «اتدفع»; the Excel; the one-time payment-id migration.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const finance = require('../src/finance');
const { readZip } = require('../src/merge-data');

let server;
let base;
let dataDir;
let owner;
let fin;
let ops;
const today = finance.dayOf(new Date().toISOString());
const month = today.slice(0, 7);
const call = async (url, method = 'GET', body, token, headers = {}) => {
  const r = await fetch(base + url, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: buf.toString('utf8'), buf, headers: r.headers };
};
const signIn = async (username, password) => (await call('/api/admin/login', 'POST', { username, password })).json;
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` })).status, 200);
  return (await signIn(username, `${username}-long-password`)).token;
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-acct-'));
  // An order from before the books, with a transfer recorded the old way (no id): the mount gives it one.
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [{ id: 'old-1', number: 'POD-0999', createdAt: '2026-11-20T10:00:00Z', items: [], subtotal: 100, shipping: 0, total: 100, customer: { name: 'Old', phone: '01000000000' }, payment: { method: 'wallet', status: 'paid', amount: 100, received: [{ amount: 100, at: '2026-11-20T11:00:00Z' }] } }] }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  fin = await addMember('hoda', ['finance']);
  ops = await addMember('omar', ['operations']);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));

test('§5.1 the one-time migration: a transfer recorded before gets its own id, and keeps it', () => {
  const r = db().orders[0].payment.received[0];
  assert.match(String(r.id || ''), /^[0-9a-f-]{36}$/);
});

test('§7 before a start date: the books say so; Operations may open none of them', async () => {
  const h = await call('/api/admin/books/home', 'GET', undefined, owner);
  assert.strictEqual(h.status, 200);
  assert.strictEqual(h.json.started, false);
  for (const url of ['/api/admin/books/home', '/api/admin/books/report?kind=income', '/api/admin/books/lines?account=1101', '/api/admin/books/excel', '/api/admin/books/setup']) {
    assert.strictEqual((await call(url, 'GET', undefined, ops)).status, 403, `operations: ${url}`);
  }
  assert.strictEqual((await call('/api/admin/books/setup', 'GET', undefined, fin)).status, 403, 'setup is Management\'s');
  assert.strictEqual((await call('/api/admin/books/home', 'GET', undefined, fin)).status, 200, 'Finance reads the books');
});

test('D-18 the opening must balance to be saved; then the books start', async () => {
  const start = `${month}-01`;
  const setup = await call(`/api/admin/books/setup?start=${start}`, 'GET', undefined, owner);
  assert.strictEqual(setup.status, 200, setup.text);
  assert.ok(setup.json.places.some((p) => p.code === '1101'));
  // (D-8: the old order's 100, paid before the start and not shipped, is held for the customer: worked out, 2300.)
  assert.deepStrictEqual(setup.json.auto, { 2300: -100 });
  const bad = await call('/api/admin/books/opening', 'PUT', { startDate: start, places: { cash: 10000 }, capital: { ezzat: 4000 } }, owner);
  assert.strictEqual(bad.status, 409);
  assert.strictEqual(bad.json.code, 'openingUnbalanced');
  assert.match(bad.json.error, /5900/);
  assert.strictEqual((await call('/api/admin/books/opening', 'PUT', { startDate: start, places: { cash: 10000 }, capital: { ezzat: 4950, sherif: 4950 } }, fin)).status, 403, 'Finance may not');
  const ok = await call('/api/admin/books/opening', 'PUT', { startDate: start, places: { cash: 10000 }, capital: { ezzat: 4950, sherif: 4950 } }, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  assert.strictEqual(db().books.startDate, start);
  const h = await call('/api/admin/books/home', 'GET', undefined, owner);
  assert.strictEqual(h.json.started, true);
  assert.strictEqual(h.json.money.places.find((p) => p.id === 'cash').balance, 10000);
  assert.strictEqual(h.json.balanced, true);
});

test('§5.4 capital names its partner (refused without one); the books post it to that partner', async () => {
  const no = await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', placeId: 'bank', date: today, amount: 2000, reason: 'capital' }, owner);
  assert.strictEqual(no.status, 400);
  assert.strictEqual(no.json.code, 'badPartner');
  const yes = await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', placeId: 'bank', date: today, amount: 2000, reason: 'capital', partnerId: 'sherif' }, owner);
  assert.strictEqual(yes.status, 201, yes.text);
  const gl = await call(`/api/admin/books/lines?account=3200&period=all`, 'GET', undefined, owner);
  assert.strictEqual(gl.json.closing, 6950);
  assert.ok(gl.json.lines.some((l) => l.src && l.src.kind === 'cashMove'), 'each line names its source');
});

test('§5.2 + §5.3 an expense records who; deleting it voids it (kept, counted nowhere); «اتدفع» for one with no place', async () => {
  const e = await call('/api/admin/expenses', 'POST', { date: today, amount: 300, category: 'rent', description: 'Rent part', placeId: 'cash' }, owner);
  assert.strictEqual(e.status, 201, e.text);
  assert.strictEqual(e.json.byName, 'owner');
  const del = await call(`/api/admin/expenses/${e.json.id}`, 'DELETE', undefined, owner);
  assert.strictEqual(del.status, 200);
  const kept = db().expenses.find((x) => x.id === e.json.id);
  assert.ok(kept && kept.void && kept.void.byName, 'kept, marked void, with who');
  const acc = await call(`/api/admin/accounts?from=${month}-01&to=${today}`, 'GET', undefined, owner);
  assert.ok(!acc.json.expenses.some((x) => x.id === e.json.id), 'hidden from the expenses list');
  assert.strictEqual((await call(`/api/admin/expenses/${e.json.id}`, 'DELETE', undefined, owner)).status, 404, 'a second delete finds nothing');
  // Typed with no place: owed (2500) until «اتدفع».
  const u = await call('/api/admin/expenses', 'POST', { date: today, amount: 450, category: 'utilities', description: 'Electricity' }, owner);
  assert.strictEqual(u.status, 201, u.text);
  assert.strictEqual(u.json.category, 'utilities', 'a category from the data list');
  const paid = await call(`/api/admin/expenses/${u.json.id}/paid`, 'POST', { placeId: 'cash', date: today }, owner);
  assert.strictEqual(paid.status, 200, paid.text);
  assert.strictEqual((await call(`/api/admin/expenses/${u.json.id}/paid`, 'POST', { placeId: 'cash' }, owner)).status, 409, 'paid once');
  const cash = await call('/api/admin/cash', 'GET', undefined, owner);
  assert.ok(cash.json.moves.some((m) => m.id === `exp-${u.json.id}-paid` && m.amount === -450), 'the cash book shows it leaving the place');
  const l2500 = await call('/api/admin/books/lines?account=2500&period=all', 'GET', undefined, owner);
  assert.strictEqual(l2500.json.closing, 0, 'owed, then paid');
});

test('§5.2 a supplier payment and a cash move taken back are voided, not deleted', async () => {
  const p = await call('/api/admin/parties', 'POST', { name: 'Mugs Co' }, owner);
  const pay = await call('/api/admin/supplier-payments', 'POST', { partyId: p.json.id || p.json.party.id, amount: 100, date: today, placeId: 'cash' }, owner);
  assert.strictEqual(pay.status, 201, pay.text);
  const pid = pay.json.payment.id;
  assert.strictEqual((await call(`/api/admin/supplier-payments/${pid}`, 'DELETE', undefined, owner)).status, 200);
  assert.ok(db().supPayments.find((x) => x.id === pid).void);
  const mv = await call('/api/admin/cash/moves', 'POST', { kind: 'transfer', from: 'cash', to: 'bank', date: today, amount: 50 }, owner);
  assert.strictEqual((await call(`/api/admin/cash/moves/${mv.json.id}-out`, 'DELETE', undefined, owner)).status, 200);
  assert.ok(db().cashMoves.find((x) => x.id === mv.json.id).void);
  const cash = await call('/api/admin/cash', 'GET', undefined, owner);
  assert.ok(!cash.json.moves.some((m) => String(m.id).startsWith(mv.json.id)), 'gone from the cash book');
});

test('D-3 the month lock: a closed month refuses money records dated in it; Management reopens it', async () => {
  // Close last month (it has ended); a record dated then is refused, one dated today is fine.
  const last = finance.addDays(`${month}-01`, -1);
  assert.strictEqual((await call('/api/admin/books/lock', 'PUT', { closedThrough: month }, owner)).status, 400, 'not a month that is still running');
  assert.strictEqual((await call('/api/admin/books/lock', 'PUT', { closedThrough: last.slice(0, 7) }, fin)).status, 403);
  assert.strictEqual((await call('/api/admin/books/lock', 'PUT', { closedThrough: last.slice(0, 7) }, owner)).status, 200);
  const refused = await call('/api/admin/expenses', 'POST', { date: last, amount: 10, category: 'other' }, owner);
  assert.strictEqual(refused.status, 409);
  assert.strictEqual(refused.json.code, 'monthClosed');
  assert.strictEqual((await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', placeId: 'cash', date: last, amount: 5, reason: 'income' }, owner)).status, 409);
  assert.strictEqual((await call('/api/admin/expenses', 'POST', { date: today, amount: 10, category: 'other', placeId: 'cash' }, owner)).status, 201);
  assert.strictEqual((await call('/api/admin/books/lock', 'PUT', { closedThrough: null }, owner)).status, 200);
  assert.strictEqual((await call('/api/admin/expenses', 'POST', { date: last, amount: 10, category: 'other' }, owner)).status, 201, 'open again');
});

test('a manual entry (Management): balanced, voided when taken back', async () => {
  const bad = await call('/api/admin/books/manual', 'POST', { date: today, memo: 'Fix', lines: [{ account: '6950', debit: 100 }, { account: '1101', credit: 90 }] }, owner);
  assert.strictEqual(bad.status, 400);
  assert.strictEqual(bad.json.code, 'manualUnbalanced');
  assert.strictEqual((await call('/api/admin/books/manual', 'POST', { date: today, memo: 'Fix', lines: [{ account: '6950', debit: 100 }, { account: '1101', credit: 100 }] }, fin)).status, 403);
  const ok = await call('/api/admin/books/manual', 'POST', { date: today, memo: 'Fix', lines: [{ account: '6950', debit: 100 }, { account: '1101', credit: 100 }] }, owner);
  assert.strictEqual(ok.status, 201, ok.text);
  assert.ok((await call('/api/admin/books/lines?account=6950&period=all', 'GET', undefined, owner)).json.lines.some((l) => l.entryId === `man-${ok.json.id}`));
  assert.strictEqual((await call(`/api/admin/books/manual/${ok.json.id}`, 'DELETE', undefined, owner)).status, 200);
  assert.ok(!(await call('/api/admin/books/lines?account=6950&period=all', 'GET', undefined, owner)).json.lines.some((l) => l.entryId === `man-${ok.json.id}`));
});

test('D-15 + D-16 categories as data, a monthly one proposed and confirmed once (over the limit, Finance\'s waits)', async () => {
  const cur = (await call('/api/admin/books/setup', 'GET', undefined, owner)).json.categories;
  const list = cur.map((c) => (c.id === 'rent' ? { ...c, monthly: { amount: 12000, day: 1, placeId: 'cash' } } : c)).concat([{ name: { ar: 'تصوير', en: 'Photography' } }]);
  const put = await call('/api/admin/books/categories', 'PUT', { categories: list }, owner);
  assert.strictEqual(put.status, 200, put.text);
  assert.ok(put.json.categories.some((c) => c.code === '6901' && c.name.en === 'Photography'));
  const acc = await call('/api/admin/accounts', 'GET', undefined, fin);
  assert.ok(acc.json.categories.includes('c6901') && acc.json.categoryList.some((c) => c.id === 'c6901'), 'the expense form gets the new one');
  const home = await call('/api/admin/books/home', 'GET', undefined, owner);
  const due = home.json.waiting.find((w) => w.kind === 'monthly' && w.categoryId === 'rent' && w.month === month);
  assert.ok(due, 'rent of this month waits');
  // Finance confirming 12,000 (over 5,000) waits for Management.
  const held = await call(`/api/admin/books/monthly/rent:${month}/confirm`, 'POST', { amount: 12000, placeId: 'cash' }, fin);
  assert.strictEqual(held.status, 202, held.text);
  const done = await call(`/api/admin/books/monthly/rent:${month}/confirm`, 'POST', { amount: 12000 }, owner);
  assert.strictEqual(done.status, 201, done.text);
  assert.strictEqual(done.json.monthly, month);
  assert.strictEqual((await call(`/api/admin/books/monthly/rent:${month}/confirm`, 'POST', {}, owner)).status, 409, 'once');
  const after = await call('/api/admin/books/home', 'GET', undefined, owner);
  assert.ok(!after.json.waiting.some((w) => w.categoryId === 'rent' && w.month === month));
});

test('§5.7 the refund limit is the money received, not the order total', async () => {
  // An order paid partly with wallet credit: only the money that arrived can be refunded.
  const o = { id: '11111111-1111-4111-8111-111111111111', number: 'POD-5000', createdAt: new Date().toISOString(), items: [], subtotal: 500, shipping: 0, total: 500, creditUsed: 200, customer: { name: 'X', phone: '01011111111' }, payment: { method: 'wallet', status: 'paid', amount: 300, paidAt: new Date().toISOString(), received: [{ id: 'rr', amount: 300, at: new Date().toISOString() }] } };
  const d = db();
  d.orders.push(o);
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify(d));
  const over = await call(`/api/admin/orders/${o.id}/refunds`, 'POST', { amount: 350 }, owner);
  assert.strictEqual(over.status, 400);
  assert.strictEqual(over.json.code, 'refundAmount');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/refunds`, 'POST', { amount: 300 }, owner)).status, 200);
});

test('the reports answer for Finance; Finance never receives a person\'s pay (salaries one line a month), in any answer or the Excel', async () => {
  for (const [desc, amount] of [['مرتب أحمد سامي', 4000], ['مرتب منى عادل', 3500]]) {
    assert.strictEqual((await call('/api/admin/expenses', 'POST', { date: today, amount, category: 'salaries', description: desc, placeId: 'cash' }, owner)).status, 201);
  }
  const names = /أحمد سامي|منى عادل/;
  for (const kind of ['income', 'balance', 'trial', 'ledger']) {
    const r = await call(`/api/admin/books/report?kind=${kind}&period=all`, 'GET', undefined, fin);
    assert.strictEqual(r.status, 200, `${kind}: ${r.text}`);
    assert.ok(r.json.report, kind);
  }
  const fl = await call('/api/admin/books/lines?account=6300&period=all', 'GET', undefined, fin);
  assert.ok(!names.test(fl.text), 'no name in the salaries\' lines for Finance');
  assert.strictEqual(fl.json.lines.length, 1);
  assert.strictEqual(fl.json.closing, 7500);
  const ml = await call('/api/admin/books/lines?account=6300&period=all', 'GET', undefined, owner);
  assert.ok(names.test(ml.text), 'Management sees them');
  const x = await call('/api/admin/books/excel?period=all', 'GET', undefined, fin, { 'x-lang': 'ar' });
  assert.strictEqual(x.status, 200);
  assert.match(x.headers.get('content-type'), /spreadsheetml/);
  const sheets = [...readZip(x.buf).values()].map((b) => b.toString('utf8')).join('');
  assert.ok(!names.test(sheets), 'not in Finance\'s Excel either');
  assert.ok(sheets.includes('rightToLeft="1"'));
  const home = await call('/api/admin/books/home', 'GET', undefined, fin);
  assert.ok(!names.test(home.text));
  assert.strictEqual(home.json.month.salaries, 7500, 'one total');
});

test('every answer a books route gives balances: the trial balance and the balance sheet', async () => {
  const tb = await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner);
  assert.strictEqual(tb.json.report.balanced, true);
  const bs = await call('/api/admin/books/report?kind=balance&period=all', 'GET', undefined, owner);
  assert.strictEqual(bs.json.report.balanced, true);
});

// #282 F15: an expense's type is named from the books' list (the form's fourteen), not «أخرى» for the newer ones: on
// Management's approval card, in the sender's message and in «سجل النشاط».
test('#282 F15: a team member\'s expense of a newer type is named by its type, not «أخرى»', async () => {
  const r = await call('/api/admin/expenses', 'POST', { date: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), amount: 999999, category: 'utilities', description: 'Electricity' }, fin);
  const waiting = (await call('/api/admin/approvals?status=pending', 'GET', undefined, owner)).json.approvals.filter((a) => /expenses/.test(a.path));
  const said = JSON.stringify(waiting.map((a) => a.summary || a.what || a));
  assert.ok(waiting.length, `waits for Management: ${r.status} ${r.text}`);
  assert.match(said, /كهربا ومية ونت|Electricity, water & internet/, said);
  assert.doesNotMatch(said, /— أخرى|— Other/);
});
