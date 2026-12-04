'use strict';

// D-50 (Management, 2 Dec 2026): «ده أصل (ماكينة)» on a supplier's bill line. The bill's line goes to 1500 naming the
// machine; the machine is made in «الشركاء والأصول» (from the bill, spread over the years typed) with no purchase entry of
// its own, so its cost is counted once; cancelling the bill takes the machine with it; the machine alone can't be
// taken back; a bad life is refused.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const finance = require('../src/finance');
const ledger = require('../src/ledger');

let server;
let base;
let dataDir;
let owner;
const today = finance.dayOf(new Date().toISOString());
const call = async (url, method = 'GET', body) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(owner ? { Authorization: `Bearer ${owner}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-bill-asset-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [], books: { startDate: finance.addDays(today, -40) } }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('D-50: a bill line ticked «ده أصل (ماكينة)» makes the machine, counted once, and goes with the bill', async () => {
  const sup = await call('/api/admin/parties', 'POST', { name: 'شركة المكن', kind: 'supplier' });
  assert.strictEqual(sup.status, 201, sup.text);
  const partyId = (sup.json.party || sup.json).id;
  // A bad life is refused.
  const bad = await call('/api/admin/bills', 'POST', { partyId, date: today, lines: [{ text: 'مكبس حراري', qty: 1, price: 24000, asset: { years: 0 } }], paidNow: 0 });
  assert.strictEqual(bad.status, 400, bad.text);
  assert.strictEqual(bad.json.code || bad.json.error, 'assetLife', bad.text);
  // A machine and a plain line on one bill, on credit.
  const r = await call('/api/admin/bills', 'POST', { partyId, date: today, lines: [{ text: 'مكبس حراري', qty: 1, price: 24000, asset: { years: 4 } }, { text: 'شحن', qty: 1, price: 300 }], paidNow: 0 });
  assert.strictEqual(r.status, 201, r.text);
  const billId = r.json.bill.id;
  const d = db();
  const a = (d.assets || []).find((x) => x.from && x.from.billId === billId);
  assert.ok(a, 'the machine is made');
  assert.deepStrictEqual([a.name, a.cost, a.lifeMonths, a.date, a.from.partyId], ['مكبس حراري', 24000, 48, today, partyId]);
  const line = d.bills.find((b) => b.id === billId).lines[0];
  assert.deepStrictEqual([line.account, line.assetId], ['1500', a.id]);
  // The books: 1500 has the machine's cost once (from the bill), naming the machine; the supplier owes the whole bill.
  const b = ledger.build(d);
  const m = ledger.accountLedger(b, '1500', {});
  assert.strictEqual(m.closing, 24000, JSON.stringify(m.lines));
  assert.ok(m.lines.every((l) => l.party === `a-${a.id}`));
  assert.ok(!b.entries.some((e) => e.id === `as-${a.id}`), 'no purchase entry of its own');
  assert.ok(ledger.trialBalance(b, {}).balanced !== false);
  // The supplier's statement: the bill once (24,300), not the machine again.
  const st = await call(`/api/admin/parties/${partyId}`);
  assert.strictEqual(st.status, 200, st.text);
  assert.strictEqual(st.json.statement.lines.reduce((n, l) => n + (l.debit || 0), 0), 24300, JSON.stringify(st.json.statement.lines));
  assert.ok(!st.json.statement.lines.some((l) => l.kind === 'asset'));
  // It shows on the partners page.
  const partners = await call('/api/admin/books/partners');
  assert.strictEqual(partners.status, 200, partners.text);
  assert.match(partners.text, /مكبس حراري/);
  // The machine alone can't be taken back; cancelling the bill takes it.
  const alone = await call(`/api/admin/books/assets/${a.id}`, 'DELETE');
  assert.strictEqual(alone.status, 409, alone.text);
  assert.strictEqual(alone.json.code || alone.json.error, 'assetFromBill');
  assert.strictEqual((await call(`/api/admin/bills/${billId}`, 'DELETE')).status, 200);
  const after = db();
  assert.ok(after.assets.find((x) => x.id === a.id).void, 'voided with the bill');
  assert.strictEqual(ledger.accountLedger(ledger.build(after), '1500', {}).closing, 0);
});
