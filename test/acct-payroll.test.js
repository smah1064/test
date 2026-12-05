'use strict';

// «الدفاتر» stage 4: payroll (src/acct-payroll.js, src/acct-payslip.js and their routes; docs/accounting/how-it-works.md;
// decisions D-42 to D-48). An advance taken back all next month or over N months (exactly, in piastres); a month's lines
// (monthly, by the day, by the piece; extra and deductions; advances due; a rejected box expense owed); the posting
// rules (advance, approval, payment) balanced; through the real app: Management only (Finance and Operations refused),
// approve then pay with out receipts, reopen only before paying; the payslip PDF, the signed WhatsApp link (tampered or
// old refused), «مرتبي» shows a person only their own; and THE FINANCE PRIVACY SCAN: no employee's name in any answer
// Finance can get (home, the four reports, every account's lines, receipts, one receipt, the Excel, the cash book).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const payroll = require('../src/acct-payroll');
const { createApp } = require('../src/app');
const { readZip } = require('../src/merge-data');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;

test('D-42 an advance: all from the next salary, or over N months in piastres (the last part takes the rest)', () => {
  assert.deepStrictEqual(payroll.advanceSchedule({ date: '2026-12-08', amount: 500, plan: { kind: 'next' } }), [{ month: '2027-01', amount: 500 }]);
  const s = payroll.advanceSchedule({ date: '2026-12-10', amount: 1000, plan: { kind: 'months', months: 3 } });
  assert.deepStrictEqual(s, [{ month: '2027-01', amount: 333.33 }, { month: '2027-02', amount: 333.33 }, { month: '2027-03', amount: 333.34 }]);
  assert.strictEqual(payroll.cleanAdvance({ employees: [{ id: 'e1' }] }, { employeeId: 'e1', amount: 10, date: '2026-12-01', placeId: 'cash', plan: { kind: 'months', months: 30 } }).error, 'badMonths');
});

const shop = () => ({
  books: { startDate: '2026-12-01' }, orders: [],
  employees: [
    { id: 'e1', name: 'كريم عادل', job: 'التشغيل', pay: { kind: 'monthly', base: 6000 }, active: true },
    { id: 'e2', name: 'محمود رجب', job: 'التشطيب', pay: { kind: 'daily', rate: 250 }, active: true },
    { id: 'e3', name: 'يوسف طارق', job: 'التطريز', pay: { kind: 'piece', rate: 300 }, active: true },
    { id: 'e4', name: 'أحمد فوزي', job: 'التوصيل', pay: { kind: 'monthly', base: 5000 }, staffId: 'u4', active: true },
  ],
  advances: [{ id: 'a1', employeeId: 'e1', amount: 3000, date: '2026-11-15', placeId: 'cash', plan: { kind: 'months', months: 3 }, createdAt: at('2026-11-15') }, { id: 'a2', employeeId: 'e4', amount: 500, date: '2026-11-08', placeId: 'cash', plan: { kind: 'next' }, createdAt: at('2026-11-08') }],
  boxes: [{ id: 'b1', holderStaffId: 'u4', name: 'أحمد فوزي', placeId: 'cash' }],
  boxMoves: [{ id: 'm1', boxId: 'b1', kind: 'fund', amount: 2000, placeId: 'cash', date: '2026-12-01', createdAt: at('2026-12-01') }],
  boxExpenses: [{ id: 'x1', boxId: 'b1', amount: 350, categoryId: 'hospitality', text: 'غدا للفريق', date: '2026-12-24', status: 'rejected', createdAt: at('2026-12-24'), review: { at: at('2026-12-25'), why: 'مش مصروف شغل' } }],
  payrolls: {},
});

test('a month\'s draft: monthly base, days × rate, pieces × rate; extra and deductions; advances due; the rejected box expense owed', () => {
  const db = shop();
  const lines = payroll.draftLines(db, '2026-12', { e2: { units: 24 }, e3: { units: 12 }, e1: { extra: 500, extraWhy: 'ساعات زيادة' }, e2x: {} });
  const by = Object.fromEntries(lines.map((l) => [l.employeeId, l]));
  assert.deepStrictEqual([by.e1.base, by.e1.extra, by.e1.advanceBack, by.e1.net], [6000, 500, 1000, 5500], 'a third of the 3,000 advance');
  assert.deepStrictEqual([by.e2.base, by.e2.units, by.e2.net], [6000, 24, 6000]);
  assert.deepStrictEqual([by.e3.base, by.e3.net], [3600, 3600]);
  assert.deepStrictEqual([by.e4.advanceBack, by.e4.owedBack, by.e4.net], [500, 350, 4150], 'the picture\'s payslip: 5,000 − 500 − 350');
  assert.deepStrictEqual(payroll.monthTotals({ lines }).net, 5500 + 6000 + 3600 + 4150);
});

test('§4 payroll posting: advance Dr 1400 / Cr place; approved Dr 6300 / Cr 2400 and what is taken back; paid Dr 2400 / Cr place; balanced', () => {
  const db = shop();
  const lines = payroll.draftLines(db, '2026-12', { e2: { units: 24 }, e3: { units: 12 } });
  lines.find((l) => l.employeeId === 'e4').paid = [{ id: 'p1', amount: 4150, placeId: 'cash', date: '2026-12-28', at: at('2026-12-28') }];
  db.payrolls['2026-12'] = { status: 'approved', lines, approvedAt: at('2026-12-27') };
  db.advances.push({ id: 'a3', employeeId: 'e2', amount: 600, date: '2026-12-10', placeId: 'cash', plan: { kind: 'next' }, createdAt: at('2026-12-10') });
  const b = ledger.build(db);
  const L = (id) => b.entries.find((e) => e.id === id).lines.map((l) => `${l.account}:${l.debit}/${l.credit}`);
  assert.deepStrictEqual(L('adv-a3'), ['1400:600/0', '1101:0/600']);
  assert.deepStrictEqual(L('pr-2026-12-e4'), ['6300:5000/0', '2400:0/5000', '2400:500/0', '1400:0/500', '2400:350/0', '1410:0/350']);
  assert.strictEqual(b.entries.find((e) => e.id === 'pr-2026-12-e4').date, '2026-12-27', 'D-49: approved on the 27th, before the month ended');
  assert.strictEqual(payroll.postDay('2026-12', at('2027-01-02')), '2026-12-31', 'approved after the month: its last day');
  assert.strictEqual(payroll.postDay('2026-12', at('2026-11-30')), '2026-12-01', 'never before the month');
  assert.deepStrictEqual(L('sal-p1'), ['2400:4150/0', '1101:0/4150']);
  assert.ok(ledger.trialBalance(b).balanced);
  const t = ledger.totals(b);
  assert.strictEqual(t.get('1410').after, 0, 'the rejected expense was taken from the salary');
  // Without payroll: one line a month, no name.
  const red = ledger.redactBooks(b);
  const txt = JSON.stringify(red.entries);
  for (const n of ['كريم', 'محمود', 'يوسف']) assert.ok(!txt.includes(n), n);
  // (أحمد also holds a box: the box's own entries carry its name, as for anyone; his pay does not.)
  assert.ok(!JSON.stringify(red.entries.filter((e) => !/^b[mx]-/.test(e.id))).includes('أحمد'), 'no name on the folded salaries');
  assert.ok(ledger.trialBalance(red).balanced, 'still balanced when folded');
  // The cash book shows the salary and the advance with no name.
  const cash = JSON.stringify(finance.cashMoves(db, '2026-12-01').filter((m) => m.kind === 'salary'));
  assert.ok(!/كريم|محمود|يوسف|أحمد/.test(cash));
});

// ---------- Through the real app ----------
let server;
let base;
let dataDir;
let owner;
let fin;
let ops;
let ahmed;
let ahmedId;
const today = finance.dayOf(new Date().toISOString());
const month = today.slice(0, 7);
const call = async (url, method = 'GET', body, token, headers = {}) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: buf.toString('utf8'), buf, headers: r.headers };
};
const member = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username === 'ahmed' ? 'أحمد فوزي' : username, username, roles }, owner);
  await call('/api/admin/setup', 'POST', { token: new URL(r.json.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token };
};
const NAMES = /كريم عادل|محمود رجب|يوسف طارق|سلمى حسن/;

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-payroll-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  fin = (await member('hoda', ['finance'])).token;
  ops = (await member('omar', ['operations'])).token;
  const a = await member('ahmed', ['operations']);
  ahmed = a.token;
  ahmedId = a.id;
  await call('/api/admin/books/opening', 'PUT', { startDate: `${month}-01`, places: { cash: 60000 }, capital: { ezzat: 30000, sherif: 30000 } }, owner);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

let ids = {};
test('Management only: employees, an advance, the month typed, approved and paid (with out receipts); Finance and Operations refused', async () => {
  for (const tk of [fin, ops]) assert.strictEqual((await call('/api/admin/books/payroll', 'GET', undefined, tk)).status, 403);
  assert.strictEqual((await call('/api/admin/books/employees', 'POST', { name: 'x', pay: { kind: 'monthly', base: 1 } }, fin)).status, 403);
  const mk = async (b) => { const r = await call('/api/admin/books/employees', 'POST', b, owner); assert.strictEqual(r.status, 201, r.text); return r.json.id; };
  ids.karim = await mk({ name: 'كريم عادل', job: 'التشغيل', pay: { kind: 'monthly', base: 6000 }, payPlaceId: 'cash' });
  ids.mahmoud = await mk({ name: 'محمود رجب', job: 'التشطيب', phone: '01012345678', pay: { kind: 'daily', rate: 250 } });
  ids.salma = await mk({ name: 'سلمى حسن', job: 'خدمة العملاء', pay: { kind: 'monthly', base: 5500 } });
  ids.ahmed = await mk({ name: 'أحمد فوزي', job: 'التوصيل', staffId: ahmedId, pay: { kind: 'monthly', base: 5000 } });
  assert.strictEqual((await call('/api/admin/books/employees', 'POST', { name: 'y', staffId: ahmedId, pay: { kind: 'monthly', base: 1 } }, owner)).json.code, 'staffLinked');
  const adv = await call('/api/admin/books/advances', 'POST', { employeeId: ids.salma, amount: 1000, date: today, placeId: 'cash', plan: { kind: 'months', months: 3 } }, owner);
  assert.strictEqual(adv.status, 201, adv.text);
  assert.match(adv.json.receiptNo, /^ص-/);
  assert.strictEqual(adv.json.schedule.length, 3);
  const put = await call(`/api/admin/books/payroll/${month}`, 'PUT', { typed: { [ids.mahmoud]: { units: '٢٤' }, [ids.karim]: { extra: 500 } } }, owner);
  assert.strictEqual(put.status, 200, put.text);
  const m = put.json.lines.find((l) => l.employeeId === ids.mahmoud);
  assert.deepStrictEqual([m.units, m.base], [24, 6000]);
  // #282 F1: a later save with one box only (the page came back to the month) keeps the others' saved boxes; an
  // emptied box clears that box only.
  const again = await call(`/api/admin/books/payroll/${month}`, 'PUT', { typed: { [ids.salma]: { otherDeduct: '50' } } }, owner);
  assert.strictEqual(again.status, 200, again.text);
  const line = (r, id) => r.json.lines.find((l) => l.employeeId === id);
  assert.strictEqual(line(again, ids.mahmoud).units, 24, 'the days typed before are kept');
  assert.strictEqual(line(again, ids.karim).extra, 500, 'the extra typed before is kept');
  assert.strictEqual(line(again, ids.salma).otherDeduct, 50);
  const cleared = await call(`/api/admin/books/payroll/${month}`, 'PUT', { typed: { [ids.salma]: { otherDeduct: '' } } }, owner);
  assert.ok(!line(cleared, ids.salma).otherDeduct, 'emptied: cleared');
  assert.strictEqual(line(cleared, ids.mahmoud).units, 24);
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}/pay`, 'POST', { all: true }, owner)).json.code, 'payrollNotApproved');
  const ap = await call(`/api/admin/books/payroll/${month}/approve`, 'POST', {}, owner);
  assert.strictEqual(ap.status, 200, ap.text);
  assert.strictEqual(ap.json.status, 'approved');
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}`, 'PUT', { typed: {} }, owner)).json.code, 'payrollApproved');
  const one = await call(`/api/admin/books/payroll/${month}/pay`, 'POST', { employeeId: ids.ahmed, placeId: 'cash', date: today }, owner);
  assert.strictEqual(one.status, 200, one.text);
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}/reopen`, 'POST', {}, owner)).json.code, 'payrollPaid');
  const all = await call(`/api/admin/books/payroll/${month}/pay`, 'POST', { all: true, placeId: 'cash', date: today }, owner);
  assert.strictEqual(all.json.totals.left, 0);
  assert.ok(all.json.lines.every((l) => l.paid.every((x) => /^ص-/.test(x.receiptNo))), 'each payment has its out receipt');
  const tb = await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner);
  assert.ok(tb.json.report.balanced);
});

test('the payslip: a PDF for Management, a signed link for WhatsApp (tampered or old refused), «مرتبي» the person\'s own only', async () => {
  const pdf = await call(`/api/admin/books/payroll/${month}/slip/${ids.mahmoud}.pdf`, 'GET', undefined, owner);
  assert.strictEqual(pdf.status, 200);
  assert.strictEqual(pdf.buf.subarray(0, 5).toString(), '%PDF-');
  assert.strictEqual((await call(`/api/admin/books/payroll/${month}/slip/${ids.mahmoud}.pdf`, 'GET', undefined, fin)).status, 403);
  const link = await call(`/api/admin/books/payroll/${month}/slip/${ids.mahmoud}/link`, 'POST', { lang: 'ar' }, owner);
  assert.match(link.json.whatsapp, /^https:\/\/wa\.me\/201012345678\?text=/);
  const url = new URL(link.json.url);
  const opened = await call(`${url.pathname}${url.search}`);
  assert.strictEqual(opened.status, 200);
  assert.strictEqual(opened.headers.get('content-type'), 'application/pdf');
  const t = url.searchParams.get('t');
  const bad = `${t.slice(0, -2)}${t.slice(-2) === 'AA' ? 'BB' : 'AA'}`;
  assert.strictEqual((await call(`/api/admin/payslip?t=${bad}`)).status, 404, 'a changed link is refused');
  const realNow = Date.now;
  Date.now = () => realNow() + 31 * 864e5;
  try { assert.strictEqual((await call(`${url.pathname}${url.search}`)).status, 410, 'a link older than 30 days is refused'); } finally { Date.now = realNow; }
  const mine = await call('/api/admin/books/myslips', 'GET', undefined, ahmed);
  assert.strictEqual(mine.json.employee.name, 'أحمد فوزي');
  assert.strictEqual(mine.json.slips.length, 1);
  assert.ok(!NAMES.test(mine.text), 'nobody else\'s pay');
  assert.strictEqual((await call(`/api/admin/books/myslips/${month}.pdf`, 'GET', undefined, ahmed)).status, 200);
  assert.strictEqual((await call('/api/admin/books/myslips', 'GET', undefined, ops)).json.employee, null, 'no employee linked: nothing');
});

test('THE FINANCE PRIVACY SCAN: no employee\'s name in any answer Finance can get (and Management does see them)', async () => {
  const urls = ['/api/admin/books/home', '/api/admin/books/accounts', '/api/admin/books/receipts?period=all', '/api/admin/books/cheques', '/api/admin/books/boxes', '/api/admin/cash', '/api/admin/accounts?from=2000-01-01'];
  for (const k of ['income', 'balance', 'trial', 'ledger']) urls.push(`/api/admin/books/report?kind=${k}&period=all`);
  const chart = (await call('/api/admin/books/accounts', 'GET', undefined, fin)).json.accounts;
  for (const a of chart) urls.push(`/api/admin/books/lines?account=${a.code}&period=all`);
  for (const r of (await call('/api/admin/books/receipts?period=all', 'GET', undefined, fin)).json.receipts) urls.push(`/api/admin/books/receipts/${encodeURIComponent(r.no)}`);
  for (const u of urls) {
    const r = await call(u, 'GET', undefined, fin);
    assert.ok(r.status === 200, `${u}: ${r.status}`);
    assert.ok(!NAMES.test(r.text), `Finance saw a name in ${u}`);
  }
  for (const lang of ['ar', 'en']) {
    const x = await call('/api/admin/books/excel?period=all', 'GET', undefined, fin, { 'x-lang': lang });
    const all = [...readZip(x.buf).values()].map((b) => b.toString('utf8')).join('');
    assert.ok(!NAMES.test(all), `a name in Finance's Excel (${lang})`);
  }
  // The salaries total is there for Finance.
  const inc = await call('/api/admin/books/report?kind=income&period=all', 'GET', undefined, fin);
  assert.ok(inc.json.report.expense.some((r) => r.code === '6300' && r.amount > 20000));
  // Management sees them.
  assert.ok(NAMES.test((await call('/api/admin/books/lines?account=2400&period=all', 'GET', undefined, owner)).text));
});
