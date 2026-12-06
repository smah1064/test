'use strict';

// «الدفاتر» stage 5: machines and their depreciation, the partners page and the year close (src/acct-assets.js, the
// year close in src/ledger.js, their routes; docs/accounting/how-it-works.md; decisions D-50 to D-53). The monthly
// parts in piastres adding up exactly; a machine bought from a place, on credit from a supplier, in the opening; sold
// at a gain, thrown away at a loss; the cash book and the supplier's statement following them; the year close moving
// the profit to 3300 (the income statement still reads the year, the balance sheet still balances); through the real
// app: Management only, the partners' two balances adding up to the partners' equity, the rules of the year close.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const assets = require('../src/acct-assets');
const { createApp } = require('../src/app');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const today = finance.dayOf(new Date().toISOString());
const month = today.slice(0, 7);

test('D-51 the monthly part: (cost − scrap) ÷ life, cut to the piastre, the last month takes the rest; never in the month it goes', () => {
  const dtf = { cost: 60000, scrap: 0, lifeMonths: 60, date: '2026-11-05' };
  assert.strictEqual(assets.monthlyOf(dtf), 1000);
  const s = assets.schedule({ cost: 1000, scrap: 0, lifeMonths: 3, date: '2026-01-10' }, { until: '2030-01' });
  assert.deepStrictEqual(s, [{ month: '2026-01', amount: 333.33 }, { month: '2026-02', amount: 333.33 }, { month: '2026-03', amount: 333.34 }]);
  const scrap = assets.schedule({ cost: 18000, scrap: 3000, lifeMonths: 36, date: '2026-01-01' }, { until: '2040-01' });
  assert.strictEqual(scrap.length, 36);
  assert.strictEqual(Math.round(scrap.reduce((n, x) => n + x.amount, 0) * 100) / 100, 15000);
  // In the opening: from the start month, what was spread before counts.
  const op = assets.schedule({ cost: 60000, lifeMonths: 60, opening: true, spent: 59500 }, { startDate: '2026-12-01', until: '2030-01' });
  assert.deepStrictEqual(op, [{ month: '2026-12', amount: 500 }]);
  // Sold in March: January and February only.
  const sold = assets.schedule({ cost: 1200, lifeMonths: 12, date: '2026-01-01', disposed: { date: '2026-03-15' } }, { until: '2030-01' });
  assert.deepStrictEqual(sold.map((x) => x.month), ['2026-01', '2026-02']);
});

const shop = () => ({
  books: { startDate: '2026-11-01', opening: { lines: [{ account: '1101', amount: 100000, side: 'debit' }, { account: '3100', amount: 50000, side: 'credit' }, { account: '3200', amount: 50000, side: 'credit' }] } },
  orders: [],
  parties: [{ id: 's1', name: 'مصنع الأمل', kind: 'supplier' }],
  assets: [
    { id: 'a1', name: 'ماكينة طباعة DTF', cost: 60000, scrap: 0, lifeMonths: 60, date: '2026-11-05', from: { placeId: 'cash' }, createdAt: at('2026-11-05') },
    { id: 'a2', name: 'مكبس حراري', cost: 18000, scrap: 0, lifeMonths: 36, date: '2026-11-10', from: { partyId: 's1' }, createdAt: at('2026-11-10') },
    { id: 'a3', name: 'لابتوب قديم', cost: 1200, scrap: 0, lifeMonths: 12, date: '2026-11-02', from: { placeId: 'cash' }, createdAt: at('2026-11-02'), disposed: { date: '2026-12-01', price: 1500, placeId: 'cash', at: at('2026-12-01') } },
  ],
});

test('§4 machines: bought from a place, on credit, depreciation dated the month\'s end, sold at a gain; balanced; cash book and statement follow', () => {
  const db = shop();
  const b = ledger.build(db);
  const L = (id) => (b.entries.find((e) => e.id === id) || { lines: [] }).lines.map((l) => `${l.account}:${l.debit}/${l.credit}`);
  assert.deepStrictEqual(L('as-a1'), ['1500:60000/0', '1101:0/60000']);
  assert.deepStrictEqual(L('as-a2'), ['1500:18000/0', '2100:0/18000']);
  assert.deepStrictEqual(L('dep-a1-2026-11'), ['6990:1000/0', '1590:0/1000']);
  assert.strictEqual(b.entries.find((e) => e.id === 'dep-a1-2026-11').date, '2026-11-30');
  assert.deepStrictEqual(L('dep-a2-2026-11'), ['6990:500/0', '1590:0/500']);
  // The laptop: November spread (100), sold on 1 December for 1,500: a gain of 400 (1,500 + 100 − 1,200).
  assert.deepStrictEqual(L('asx-a3'), ['1590:100/0', '1101:1500/0', '1500:0/1200', '4500:0/400']);
  assert.ok(!b.entries.some((e) => e.id === 'dep-a3-2026-12'), 'nothing spread in the month it was sold');
  assert.ok(ledger.trialBalance(b).balanced);
  const bs = ledger.balanceSheet(b, { to: '2026-11-30' });
  assert.ok(bs.balanced);
  // The cross-checks: the cash box in the books equals the cash book; the supplier's account equals their statement.
  const t = ledger.totals(b, { to: '2026-12-01' });
  const cashBook = finance.cashMoves(db, '2026-11-01').filter((m) => m.placeId === 'cash' && m.date <= '2026-12-01').reduce((n, m) => n + m.amount, 0);
  assert.strictEqual(t.get('1101').after, 100000 + cashBook);
  assert.strictEqual(finance.balanceOf(finance.entriesOf(db, 's1')), 18000);
  // A loss: thrown away with nothing for it.
  db.assets[2].disposed = { date: '2026-12-01', price: 0, at: at('2026-12-01') };
  ledger._clearCache();
  assert.deepStrictEqual(ledger.build(db).entries.find((e) => e.id === 'asx-a3').lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['1590:100/0', '1500:0/1200', '6950:1100/0']);
});

test('D-53 the year close: income, costs and expenses of the year to 3300; the statement still reads the year; balanced', () => {
  const db = shop();
  db.books.startDate = '2025-11-01';
  db.assets = [{ id: 'a1', name: 'DTF', cost: 12000, lifeMonths: 12, date: '2025-11-05', from: { placeId: 'cash' }, createdAt: at('2025-11-05') }];
  db.cashMoves = [{ id: 'm1', kind: 'deposit', reason: 'income', date: '2025-12-10', placeId: 'cash', amount: 5000, createdAt: at('2025-12-10') }];
  const before = ledger.build(db);
  const year = ledger.incomeStatement(before, { from: '2025-01-01', to: '2025-12-31' });
  assert.strictEqual(year.net, 5000 - 2000);
  db.books.yearClosed = ['2025'];
  const b = ledger.build(db);
  const yc = b.entries.find((e) => e.id === 'yc-2025');
  assert.deepStrictEqual(yc.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['4500:5000/0', '6990:0/2000', '3300:0/3000']);
  assert.strictEqual(yc.date, '2025-12-31');
  assert.strictEqual(ledger.incomeStatement(b, { from: '2025-01-01', to: '2025-12-31' }).net, 3000, 'a closed year reads as before its close');
  const bs = ledger.balanceSheet(b, { to: '2026-01-31' });
  assert.ok(bs.balanced);
  assert.ok(bs.equity.some((r) => r.code === '3300' && r.amount === 3000));
  assert.ok(ledger.trialBalance(b).balanced);
});

// ---------- Through the real app ----------
let server;
let base;
let dataDir;
let owner;
let fin;
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const txt = await r.text();
  let json = null;
  try { json = JSON.parse(txt); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: txt };
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-assets-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  const r = await call('/api/admin/staff', 'POST', { name: 'hoda', username: 'hoda', roles: ['finance'] }, owner);
  await call('/api/admin/setup', 'POST', { token: new URL(r.json.setupLink).searchParams.get('setup'), password: 'hoda-long-password' });
  fin = (await call('/api/admin/login', 'POST', { username: 'hoda', password: 'hoda-long-password' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the opening with machines (balanced with them), a machine bought from the cash box with its out receipt, the partners page', async () => {
  const machines = [{ name: 'ماكينة طباعة DTF', cost: 60000, years: 5, spent: 1000 }, { name: 'مكبس حراري', cost: '١٨٬٠٠٠', years: 3, spent: 500 }];
  const unbalanced = await call('/api/admin/books/opening', 'PUT', { startDate: `${month}-01`, places: { cash: 20000 }, capital: { ezzat: 10000, sherif: 10000 }, machines }, owner);
  assert.strictEqual(unbalanced.json.code, 'openingUnbalanced');
  const ok = await call('/api/admin/books/opening', 'PUT', { startDate: `${month}-01`, places: { cash: 20000 }, capital: { ezzat: 48250, sherif: 48250 }, machines }, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  const setup = await call('/api/admin/books/setup', 'GET', undefined, owner);
  assert.strictEqual(setup.json.machines.length, 2);
  assert.strictEqual(setup.json.machines[1].lifeMonths, 36);
  assert.strictEqual((await call('/api/admin/books/assets', 'POST', { name: 'x', cost: 10, years: 1, date: today, placeId: 'cash' }, fin)).status, 403);
  assert.strictEqual((await call('/api/admin/books/assets', 'POST', { name: 'لابتوب', cost: 24000, years: 4, date: '2020-01-01', placeId: 'cash' }, owner)).json.code, 'assetBeforeStart');
  const bought = await call('/api/admin/books/assets', 'POST', { name: 'لابتوب وطابعة المكتب', cost: 24000, years: 4, date: today, placeId: 'cash' }, owner);
  assert.strictEqual(bought.status, 201, bought.text);
  assert.match(bought.json.receiptNo, /^ص-/);
  assert.strictEqual(bought.json.monthly, 500);
  const p = await call('/api/admin/books/partners', 'GET', undefined, owner);
  assert.strictEqual(p.status, 200, p.text);
  assert.strictEqual(p.json.assets.length, 3);
  assert.deepStrictEqual(p.json.assets.map((a) => a.monthly), [1000, 500, 500]);
  const sum = p.json.partners.reduce((n, x) => n + x.balance, 0);
  assert.ok(Math.abs(sum - p.json.equity) < 0.01, `the two balances (${sum}) = the partners' equity (${p.json.equity})`);
  assert.strictEqual(p.json.partners[0].startCapital, 48250);
  assert.strictEqual((await call('/api/admin/books/partners', 'GET', undefined, fin)).status, 403, 'Management only');
  // A drawing from «+ سحب» (today's cash move with the partner) shows on Ezzat's card and lowers his balance.
  const before = p.json.partners[0].balance;
  const w = await call('/api/admin/cash/moves', 'POST', { kind: 'withdraw', reason: 'drawings', partnerId: 'ezzat', placeId: 'cash', amount: 3000, date: today }, owner);
  assert.ok(w.status < 300, w.text);
  const p2 = (await call('/api/admin/books/partners', 'GET', undefined, owner)).json;
  assert.strictEqual(p2.partners[0].moves.find((m) => m.kind === 'drawings').amount, 3000);
  assert.strictEqual(Math.round((before - p2.partners[0].balance) * 100) / 100, 3000);
  // Taken back the same month (nothing spread yet), sold, the trial balance balanced.
  const del = await call(`/api/admin/books/assets/${bought.json.id}`, 'DELETE', undefined, owner);
  assert.strictEqual(del.status, 200, del.text);
  const m = p2.assets.find((a) => a.name === 'مكبس حراري');
  const sold = await call(`/api/admin/books/assets/${m.id}/dispose`, 'POST', { date: today, price: 17000, placeId: 'cash' }, owner);
  assert.strictEqual(sold.status, 200, sold.text);
  assert.match(sold.json.disposed.receiptNo, /^س-/);
  assert.ok((await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner)).json.report.balanced);
});

test('the year close: refused until its months are closed and for a year not over; reopen only the last', async () => {
  const y = String(Number(today.slice(0, 4)) - 1);
  assert.strictEqual((await call('/api/admin/books/year-close', 'PUT', { year: today.slice(0, 4) }, owner)).json.code, 'yearBad');
  assert.strictEqual((await call('/api/admin/books/year-close', 'PUT', { year: y }, owner)).json.code, 'yearBad', 'before the books started');
  assert.strictEqual((await call('/api/admin/books/year-close', 'PUT', { year: y }, fin)).status, 403);
  assert.strictEqual((await call(`/api/admin/books/year-close/${y}`, 'DELETE', undefined, owner)).json.code, 'yearNotLast');
});
