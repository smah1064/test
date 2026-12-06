'use strict';

// «سجّل فاتورتهم» (Management's approval of the N-7 pictures, 3 Dec 2026, #240 additions 4 to 6; D-72): a printer's or
// workshop's invoice is matched to its open job charges, never typed as a new bill. Exact; with each of the three
// choices for a difference (fix a job's price, an extra charge, «مش موافقين على الفرق»); what it adds over Management's
// limit waits for Management as payments do; nothing is counted twice in the books (2150 = each party's statement); the
// month lock. Also §3.3: «طباعة» closed as an expense type, and «اتعمل ومفيش حساب للمطبعة/الورشة».
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const finance = require('../src/finance');
const ledger = require('../src/ledger');
const accounting = require('../src/accounting');
const hinv = require('../src/house-invoice');

let server;
let base;
let dataDir;
let owner;
let fin;
const today = finance.dayOf(new Date().toISOString());
const month = today.slice(0, 7);
const lastDay = finance.addDays(`${month}-01`, -1);
const lastMonth = lastDay.slice(0, 7);
// (This month's days for the jobs: the 1st, never after today.)
const day1 = `${month}-01`;
const P = 'h-h1';
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString('utf8')); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: buf.toString('utf8'), buf, headers: r.headers };
};
const job = (id, amount, extra = {}) => ({ id, partyId: P, houseId: 'h1', itemId: null, orderNo: `POD-${id}`, date: day1, amount, priced: true, text: `Mug ${id}`, productId: 'mug', sides: 1, pieces: 1, createdAt: `${day1}T09:00:00.000Z`, ...extra });
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-hinv-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({
    designs: {}, nextOrderNumber: 1001, orders: [],
    books: { startDate: finance.addDays(`${lastMonth}-01`, -40), closedThrough: lastMonth },
    printHouses: [{ id: 'h1', name: 'مطبعة النور', whatsapp: '01112223344' }, { id: 'h2', name: 'ورشة الليزر', whatsapp: '01112223355' }],
    housePrices: { h1: [{ productId: 'mug', sizeId: null, first: 450, extra: 0 }] },
    jobCharges: [
      // Exact: a and b (300 + 200).
      job('a', 300), job('b', 200),
      // A fix: c (450 on our list, 600 on theirs) and d.
      job('c', 450), job('d', 100),
      // An extra charge: e. A difference not accepted: f. The limit: g, h, i (a team member).
      job('e', 500), job('f', 400), job('g', 1000), job('h', 1000), job('i', 100), job('m', 100),
      // Last month, closed: k (sent then, still open).
      job('k', 250, { date: lastDay, createdAt: `${lastDay}T09:00:00.000Z` }),
      // Another printer's job: never on this one's invoice.
      { ...job('z', 70), partyId: 'h-h2', houseId: 'h2' },
    ],
    expenses: [{ id: 'old-print', date: day1, category: 'printing', amount: 250, description: 'Shop banner', createdAt: `${day1}T10:00:00.000Z` }],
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
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const charge = (id) => db().jobCharges.find((c) => c.id === id);
/** The books as they are now, and what they say we owe the printer: its 2150 lines. */
function books() {
  ledger._clearCache();
  return ledger.build(db());
}
const owed2150 = (b, party = P) => finance.round2(b.entries.flatMap((e) => e.lines).filter((l) => l.account === '2150' && l.party === party).reduce((n, l) => n + l.credit - l.debit, 0));
const statementBalance = (party = P) => finance.balanceOf(finance.entriesOf(db(), party));
/** The books balance and 2150 is, party by party, what each statement says. */
function booksAgree() {
  const b = books();
  assert.ok(ledger.trialBalance(b).balanced, 'the books balance');
  for (const party of [P, 'h-h2']) assert.strictEqual(owed2150(b, party), statementBalance(party), `2150 = the statement of ${party}`);
  return b;
}
const invoice = (body, token = owner) => call('/api/admin/house-invoices', 'POST', { partyId: P, date: today, ...body }, token);

test('the open jobs: this printer\'s, not matched yet, oldest first; another printer\'s never; a supplier\'s account refused', async () => {
  const r = await call(`/api/admin/house-invoices?partyId=${P}`, 'GET', undefined, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.open.map((j) => j.id), ['k', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'm']);
  assert.strictEqual(r.json.payLimit, 5000);
  assert.strictEqual(r.json.open.find((j) => j.id === 'c').canList, true, 'its product is in the shop: the price list can follow');
  const sup = await call('/api/admin/parties', 'POST', { name: 'مورد التيشيرتات' }, owner);
  assert.strictEqual((await call(`/api/admin/house-invoices?partyId=${sup.json.id}`, 'GET', undefined, owner)).status, 400);
  assert.strictEqual((await invoice({ partyId: sup.json.id, no: '1', total: 10, chargeIds: ['a'] })).status, 400);
  assert.strictEqual((await invoice({ no: '1', total: 70, chargeIds: ['z'] })).status, 409, 'another printer\'s job');
});

test('addition 4: a printer\'s or workshop\'s invoice is never a new bill (suppliers keep «فاتورة جديدة»)', async () => {
  const r = await call('/api/admin/bills', 'POST', { partyId: P, date: today, lines: [{ text: 'November', qty: 1, price: 500 }] }, owner);
  assert.strictEqual(r.status, 400, r.text);
  assert.strictEqual(r.json.code, 'billHouse');
  assert.strictEqual(finance.cleanBill({ partyId: P, date: today, lines: [{ text: 'x', qty: 1, price: 1 }] }).error, 'billHouse');
  assert.strictEqual(finance.cleanBill({ partyId: 'sup-1', date: today, lines: [{ text: 'x', qty: 1, price: 1 }] }).error, undefined);
});

test('exact: the jobs marked «اتطابقت مع فاتورة رقم …», no new bill, the books and their balance unchanged', async () => {
  const before = booksAgree();
  const n = before.entries.length;
  const bal = statementBalance();
  const r = await invoice({ no: '2741', from: day1, to: today, total: 500, chargeIds: ['a', 'b'] });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(r.json.invoice.how, 'exact');
  assert.strictEqual(r.json.invoice.added, 0);
  for (const id of ['a', 'b']) assert.deepStrictEqual([charge(id).matched.no, charge(id).matched.invoiceId], ['2741', r.json.invoice.id]);
  const after = booksAgree();
  assert.strictEqual(after.entries.length, n, 'no entry of its own: nothing counted twice');
  assert.strictEqual(after.entries.filter((e) => e.source && e.source.type === 'houseInvoice').length, 0);
  assert.strictEqual(statementBalance(), bal);
  // Gone from the open list; shown on the job; again, or the same number again: refused.
  const open = (await call(`/api/admin/house-invoices?partyId=${P}`, 'GET', undefined, owner)).json;
  assert.ok(!open.open.some((j) => j.id === 'a' || j.id === 'b'));
  assert.strictEqual(open.invoices[0].no, '2741');
  const acc = (await call(`/api/admin/parties/${P}`, 'GET', undefined, owner)).json;
  assert.strictEqual(acc.jobs.find((j) => j.id === 'a').matched.no, '2741');
  const again = await invoice({ no: '2742', total: 300, chargeIds: ['a'] });
  assert.strictEqual(again.status, 409);
  assert.strictEqual(again.json.code, 'hinvJobMatched');
  assert.strictEqual((await invoice({ no: '2741', total: 100, chargeIds: ['d'] })).json.code, 'hinvDuplicate');
  // Checked: a number, the jobs, a reason for a difference.
  assert.strictEqual((await invoice({ no: '', total: 100, chargeIds: ['d'] })).json.code, 'hinvNo');
  assert.strictEqual((await invoice({ no: 'x1', total: 100, chargeIds: [] })).json.code, 'hinvNoJobs');
  assert.strictEqual((await invoice({ no: 'x1', total: 150, chargeIds: ['d'] })).json.code, 'hinvWhy');
  assert.strictEqual((await invoice({ no: 'x1', from: today, to: day1 > today ? today : finance.addDays(day1, -1), total: 100, chargeIds: ['d'] })).json.code, 'hinvPeriod');
});

test('«صلّح سعر شغلانة»: the job\'s price set (and the price list too), the difference zero, their balance up by it only', async () => {
  const bal = statementBalance();
  // Not zero after the fix: refused, nothing changes.
  const off = await invoice({ no: '2800', total: 700, chargeIds: ['c', 'd'], how: 'fix', fix: { chargeId: 'c', amount: 550 } });
  assert.strictEqual(off.status, 400);
  assert.strictEqual(off.json.code, 'hinvFixNotZero');
  assert.strictEqual(charge('c').amount, 450);
  const r = await invoice({ no: '2800', total: 700, chargeIds: ['c', 'd'], how: 'fix', fix: { chargeId: 'c', amount: 600, priceList: true } });
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([r.json.invoice.how, r.json.invoice.ours, r.json.invoice.added, r.json.invoice.fix.was, r.json.invoice.fix.amount], ['fix', 700, 150, 450, 600]);
  assert.deepStrictEqual([charge('c').amount, charge('c').was, charge('c').matched.no], [600, 450, '2800']);
  assert.deepStrictEqual(db().housePrices.h1, [{ productId: 'mug', sizeId: null, first: 600, extra: 0 }], 'their price list follows');
  assert.strictEqual(statementBalance(), finance.round2(bal + 150));
  booksAgree();
});

test('«مصاريف زيادة على الفاتورة»: Dr 5200 / Cr 2150 on the invoice\'s day, named, on their statement', async () => {
  const bal = statementBalance();
  assert.strictEqual((await invoice({ no: '2900', total: 560, chargeIds: ['e'], how: 'extra', extra: { reason: '' } })).json.code, 'hinvExtraReason');
  const r = await invoice({ no: '2900', total: 560, chargeIds: ['e'], how: 'extra', extra: { reason: 'توصيل' } });
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual(r.json.invoice.extra, { amount: 60, reason: 'توصيل' });
  const b = booksAgree();
  const e = b.entries.find((x) => x.source && x.source.type === 'houseInvoice');
  assert.deepStrictEqual(e.lines.map((l) => [l.account, l.debit, l.credit]), [['5200', 60, 0], ['2150', 0, 60]]);
  assert.strictEqual(e.date, today);
  assert.match(e.memo.ar, /توصيل/);
  assert.strictEqual(statementBalance(), finance.round2(bal + 60));
  const st = finance.entriesOf(db(), P).find((x) => x.kind === 'extra');
  assert.deepStrictEqual([st.debit, st.no, st.text], [60, '2900', 'توصيل']);
  // Their invoice less than our jobs: an extra charge makes no sense.
  assert.strictEqual((await invoice({ no: '2901', total: 300, chargeIds: ['f'], how: 'extra', extra: { reason: 'x' } })).json.code, 'hinvExtraLess');
});

test('«مش موافقين على الفرق» (addition 5): only our amount; the difference kept, shown until a corrected invoice', async () => {
  const bal = statementBalance();
  const n = books().entries.length;
  const r = await invoice({ no: '3000', total: 520, chargeIds: ['f'], how: 'dispute' });
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([r.json.invoice.how, r.json.invoice.disputed, r.json.invoice.added], ['dispute', 120, 0]);
  assert.strictEqual(charge('f').matched.no, '3000');
  assert.strictEqual(statementBalance(), bal, 'their balance doesn\'t move');
  assert.strictEqual(books().entries.length, n, 'nothing in the books');
  booksAgree();
  let v = (await call(`/api/admin/house-invoices?partyId=${P}`, 'GET', undefined, owner)).json;
  assert.deepStrictEqual(v.disputes.map((x) => [x.no, x.disputed]), [['3000', 120]]);
  const c = await call(`/api/admin/house-invoices/${r.json.invoice.id}/corrected`, 'POST', { no: '3000-A' }, fin);
  assert.strictEqual(c.status, 200, c.text);
  assert.strictEqual(c.json.invoice.corrected.no, '3000-A');
  v = (await call(`/api/admin/house-invoices?partyId=${P}`, 'GET', undefined, owner)).json;
  assert.deepStrictEqual(v.disputes, []);
  assert.strictEqual((await call(`/api/admin/house-invoices/${r.json.invoice.id}/corrected`, 'POST', {}, fin)).status, 409, 'once');
});

test('addition 6: what a team member\'s invoice adds over the limit waits for Management, as payments do', async () => {
  // Under the limit: saved at once.
  const small = await invoice({ no: '3100', total: 150, chargeIds: ['i'], how: 'extra', extra: { reason: 'شغل مستعجل' } }, fin);
  // (Answered by the approval check, as a team member's payment under the limit is: 200, saved.)
  assert.strictEqual(small.status, 200, small.text);
  assert.ok(small.json.invoice && !small.json.pending);
  // 2,000 of jobs, 8,000 on their invoice: 6,000 added, over 5,000.
  const bal = statementBalance();
  const big = await invoice({ no: '3200', total: 8000, chargeIds: ['g', 'h'], how: 'extra', extra: { reason: 'ماكينة جديدة عندهم' } }, fin);
  assert.strictEqual(big.status, 202, big.text);
  assert.strictEqual(big.json.pending, true);
  assert.match(big.json.approval.summary.ar, /3200/);
  assert.strictEqual(charge('g').matched, undefined, 'nothing counts until Management\'s OK');
  assert.strictEqual(statementBalance(), bal);
  const v = (await call(`/api/admin/house-invoices?partyId=${P}`, 'GET', undefined, fin)).json;
  assert.deepStrictEqual(v.waiting.map((w) => w.no), ['3200']);
  assert.ok(v.open.find((j) => j.id === 'g').waiting);
  // Its jobs can't go in another invoice meanwhile.
  const twice = await invoice({ no: '3201', total: 1000, chargeIds: ['g'] }, owner);
  assert.strictEqual(twice.status, 409);
  assert.strictEqual(twice.json.code, 'hinvJobWaiting');
  // A fix that raises a price over the limit waits too (the price raised is what it adds).
  const raise = await invoice({ no: '3202', total: 5200, chargeIds: ['m'], how: 'fix', fix: { chargeId: 'm', amount: 5200 } }, fin);
  assert.strictEqual(raise.status, 202, raise.text);
  assert.strictEqual(charge('m').amount, 100, 'its price waits too');
  // Management approves: saved as sent.
  const ok = await call(`/api/admin/approvals/${big.json.approval.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  assert.strictEqual(ok.json.approval.status, 'approved', JSON.stringify(ok.json));
  assert.strictEqual(charge('g').matched.no, '3200');
  assert.strictEqual(statementBalance(), finance.round2(bal + 6000));
  booksAgree();
});

test('the month lock (D-56): an extra charge or a fix in a closed month is refused; matching alone changes no books', async () => {
  const extra = await invoice({ no: '3300', date: lastDay, total: 300, chargeIds: ['k'], how: 'extra', extra: { reason: 'x' } });
  assert.strictEqual(extra.status, 409, extra.text);
  assert.strictEqual(extra.json.code, 'monthClosed');
  const fix = await invoice({ no: '3300', date: today, total: 300, chargeIds: ['k'], how: 'fix', fix: { chargeId: 'k', amount: 300 } });
  assert.strictEqual(fix.status, 409, 'the job was sent in the closed month');
  assert.strictEqual(fix.json.code, 'monthClosed');
  assert.strictEqual(charge('k').amount, 250);
  const exact = await invoice({ no: '3300', date: lastDay, total: 250, chargeIds: ['k'] });
  assert.strictEqual(exact.status, 201, exact.text);
  booksAgree();
});

test('pure rules: the plan of an invoice, a fix\'s price list line, what was added on a day', () => {
  const d = { jobCharges: [job('p', 100), job('q', 50, { process: 'dtf' })], housePrices: { h1: [{ productId: 'mug', sizeId: null, first: 100, extra: 20 }] } };
  const party = { id: P, kind: 'house', houseId: 'h1' };
  assert.strictEqual(hinv.cleanInvoice(d, { no: '1', date: today, total: 150, chargeIds: ['p', 'q'] }, { party }).plan.how, 'exact');
  assert.strictEqual(hinv.cleanInvoice(d, { no: '1', date: today, total: 160, chargeIds: ['p', 'q'], how: 'nope' }, { party }).error, 'hinvWhy');
  assert.strictEqual(hinv.cleanInvoice(d, { no: '1', date: today, total: 150, chargeIds: ['p'] }, { party, waiting: new Set(['p']) }).error, 'hinvJobWaiting');
  assert.strictEqual(hinv.cleanInvoice(d, { no: '1', date: today, total: 150, chargeIds: ['p'] }, { party: { ...party, kind: 'supplier' } }).error, 'hinvHouseOnly');
  // A lower price on their invoice: the fix adds nothing, so it never waits.
  const lower = hinv.cleanInvoice(d, { no: '1', date: today, total: 120, chargeIds: ['p', 'q'], how: 'fix', fix: { chargeId: 'q', amount: 20 } }, { party }).plan;
  assert.deepStrictEqual([lower.diff, lower.added, lower.inv.ours], [-30, 0, 120]);
  // A job's own line for its method is added (the list's line for any method stays).
  const pl = hinv.priceListWith(d, d.jobCharges[1], null, 70, { products: [{ id: 'mug', sizes: [] }] });
  assert.deepStrictEqual(pl.prices, [{ productId: 'mug', sizeId: null, first: 100, extra: 20 }, { productId: 'mug', sizeId: null, process: 'dtf', first: 70, extra: 20 }]);
  assert.strictEqual(hinv.priceListWith(d, d.jobCharges[0], null, 70, { products: [] }).error, 'hinvNoPriceLine');
  const at = `${today}T10:00:00.000Z`;
  assert.strictEqual(hinv.addedOn({ houseInvoices: [{ partyId: P, added: 30, createdAt: at }, { partyId: P, added: 20, createdAt: at, void: true }, { partyId: 'h-x', added: 5, createdAt: at }] }, P, today), 30);
});

test('«طباعة» is closed for new expenses (old ones keep it, tagged); the old «خامات» is «خامات سادة», with «مستلزمات إنتاج» beside it (D-73)', async () => {
  assert.strictEqual(accounting.cleanExpense({ date: today, amount: 10, category: 'printing' }).error, 'expensePrintingClosed');
  assert.strictEqual(accounting.cleanExpense({ date: today, amount: 10, category: 'materials' }, { categories: ['blanks', 'supplies'] }).expense.category, 'blanks');
  // Whatever «إعداد الدفاتر» saved, it stays closed.
  const cats = ledger.categoriesOf({ expenseCategories: [{ id: 'printing', code: '5200', name: { en: 'Printing', ar: 'طباعة' } }, { id: 'materials', code: '5100', name: { en: 'Materials', ar: 'خامات' } }] });
  assert.deepStrictEqual(cats.map((c) => [c.id, c.code, Boolean(c.archived), Boolean(c.closed)]), [['printing', '5200', true, true], ['blanks', '5100', false, false], ['supplies', '5110', false, false]]);
  const r = await call('/api/admin/expenses', 'POST', { date: today, category: 'printing', amount: 100, description: 'x' }, owner);
  assert.strictEqual(r.status, 400, r.text);
  assert.strictEqual(r.json.code, 'expensePrintingClosed');
  assert.strictEqual((await call('/api/admin/expenses', 'POST', { date: today, category: 'materials', amount: 100, description: 'خيط' }, owner)).status, 201);
  const acc = (await call(`/api/admin/accounts?from=${day1}&to=${today}`, 'GET', undefined, owner)).json;
  assert.ok(!acc.categories.includes('printing'), 'not offered');
  assert.ok(acc.categories.includes('blanks') && acc.categories.includes('supplies') && !acc.categories.includes('materials'), 'two types now (D-73): «خامات سادة» and «مستلزمات إنتاج»');
  assert.strictEqual(acc.expenses.find((e) => e.description === 'خيط').category, 'blanks', 'an old screen\'s «خامات» is «خامات سادة»');
  assert.ok(acc.categoryList.find((c) => c.id === 'printing').closed, 'named, for the old ones');
  assert.strictEqual(acc.expenses.find((e) => e.id === 'old-print').category, 'printing', 'the old one keeps it');
  // A sub-box can't spend under it either.
  assert.ok(!ledger.categoriesOf(db()).filter((c) => !c.archived).some((c) => c.id === 'printing'));
});

test('§3.3 point 3: an item done or shipped with no priced job at a printer or workshop is flagged; plain and ready-made are not', () => {
  const at = `${today}T10:00:00.000Z`;
  const item = (id, extra = {}) => ({ id, productId: 'mug', productName: { en: 'Mug', ar: 'مج' }, price: 100, status: 'printed', sides: [{}], ...extra });
  const orders = [{
    id: 'o1', number: 'POD-1', createdAt: at, customer: { name: 'A' }, subtotal: 600, shipping: 0, total: 600, payment: { method: 'wallet', status: 'paid', amount: 600, received: [{ amount: 600 }] },
    items: [item('done'), item('shipped', { status: 'shipped' }), item('charged'), item('unpriced'), item('plain', { kind: 'blank' }), item('ready'), item('queued', { status: 'queued' }), item('noted')],
  }];
  const jobCharges = [{ id: 'j1', itemId: 'charged', amount: 40, priced: true }, { id: 'j2', itemId: 'unpriced', amount: 0, priced: false }];
  const stockMoves = [{ id: 'm1', kind: 'use', itemId: 'ready', cost: 30, ready: true }];
  const stockNotes = [{ id: 'n1', type: 'issue', ready: true, itemId: 'noted', status: 'done' }];
  const r = accounting.report({ orders, costs: {}, expenses: [], settings: {}, jobCharges, stockMoves, stockNotes });
  const flagged = r.orders[0].items.filter((i) => i.noHouseCharge).map((i) => i.id);
  assert.deepStrictEqual(flagged, ['done', 'shipped', 'unpriced']);
  assert.strictEqual(r.totals.noHouseCharge, 3);
  assert.strictEqual(r.orders[0].noHouseCharge, 3);
  // (Without the warehouse's notes, a ready-made piece is still known by its move.)
  assert.strictEqual(accounting.report({ orders, costs: {}, expenses: [], settings: {}, jobCharges, stockMoves }).totals.noHouseCharge, 4);
});

test('a photo of their invoice is kept, made small, and only for people who see the accounts', async () => {
  const png = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#ffffff' } }).png().toBuffer();
  const r = await call('/api/admin/house-invoices', 'POST', { partyId: 'h-h2', no: 'L-1', date: today, total: 70, chargeIds: ['z'], photo: `data:image/png;base64,${png.toString('base64')}` }, owner);
  assert.strictEqual(r.status, 201, r.text);
  assert.ok(r.json.invoice.photo);
  const pic = await call(`/api/admin/house-invoices/${r.json.invoice.id}/photo`, 'GET', undefined, fin);
  assert.strictEqual(pic.status, 200);
  assert.strictEqual(pic.headers.get('content-type'), 'image/webp');
  assert.strictEqual((await sharp(pic.buf).metadata()).width, 1800);
  assert.strictEqual((await call(`/api/admin/house-invoices/${r.json.invoice.id}/photo`, 'GET')).status, 401);
  const bad = await call('/api/admin/house-invoices', 'POST', { partyId: 'h-h2', no: 'L-2', date: today, total: 0, chargeIds: [], photo: 'data:image/png;base64,AAAA' }, owner);
  assert.strictEqual(bad.status, 400);
  booksAgree();
});
