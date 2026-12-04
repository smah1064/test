'use strict';

// «ابدأ الدفاتر من جديد» (src/acct-reset.js and POST /api/admin/books/start-again; plan §9; decision D-54): THE EVERY-KEY
// TEST (each collection the code writes is either wiped or kept on purpose, so a new one must be placed); then through
// the real app with a shop full of test entries: refused without the typed word and for Finance; a full backup made
// first (it holds the old data); exactly lists A and B empty; the kept list intact (the team, suppliers, employees,
// categories, places; the boxes closed); the receipts' photo files gone; the receipt numbers go on (never given twice).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const reset = require('../src/acct-reset');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const { createApp } = require('../src/app');

const ROOT = path.join(__dirname, '..');

test('§9 every key: each collection the code writes is wiped (A or B) or kept on purpose, and none is both', () => {
  const wiped = new Set([...reset.WIPE_A, ...reset.WIPE_B]);
  const kept = new Set(Object.keys(reset.KEEP));
  for (const k of wiped) assert.ok(!kept.has(k), `${k} is both wiped and kept`);
  const keys = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'src')).filter((x) => x.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
    for (const m of src.matchAll(/\b(?:store\.db|db)\.([a-zA-Z_]+)\s*(?:\|\|=|\?\?=|=(?![=>])|\.push\(|\.unshift\(|\.splice\()/g)) keys.add(m[1]);
  }
  // (And what a new shop's data file starts with, and every books collection.)
  for (const k of ['orders', 'designs', 'skus', 'nextOrderNumber', ...ledger.COLLECTIONS]) keys.add(k);
  const missing = [...keys].filter((k) => !wiped.has(k) && !kept.has(k));
  assert.deepStrictEqual(missing, [], 'place each new collection in WIPE_A, WIPE_B or KEEP (src/acct-reset.js)');
  // The plan's lists, exactly.
  // (wh: and the warehouse's notes, which go with the stock records they made: docs/warehouse/README.md §3.8; and the
  // decisions on a bill's shortage, which go with the bills: docs/warehouse/decisions.md W-76; ni: and the printers' and
  // workshops' invoices matched to their jobs, which go with the jobs: D-72.)
  assert.deepStrictEqual([...reset.WIPE_B].sort(), ['billReads', 'bills', 'cashMoves', 'expenses', 'houseInvoices', 'jobCharges', 'stockCounts', 'stockLots', 'stockMoves', 'stockNotes', 'supPayments', 'supReturns', 'whBillWaits']);
  for (const k of ['orders', 'customers', 'wallets', 'designs', 'coupons', 'staff', 'materials', 'recipes', 'parties', 'printHouses', 'cashPlaces', 'employees', 'expenseCategories', 'boxes']) assert.ok(kept.has(k), `${k} is kept`);
  assert.ok(reset.wordOk(' ابدأ  من جديد ') && reset.wordOk('Start again') && !reset.wordOk('ابدأ') && !reset.wordOk(''));
});

// ---------- Through the real app ----------
let server;
let base;
let dataDir;
let owner;
let fin;
const today = finance.dayOf(new Date().toISOString());
const call = async (url, method = 'GET', body, token, headers = {}) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const txt = await r.text();
  let json = null;
  try { json = JSON.parse(txt); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text: txt };
};
const ok = (r) => { assert.ok(r.status < 300, `${r.status} ${r.text}`); return r.json; };
const readDb = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-reset-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  const staff = async (username, roles) => {
    const r = await call('/api/admin/staff', 'POST', { name: username, username, roles }, owner);
    await call('/api/admin/setup', 'POST', { token: new URL(r.json.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
    return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token };
  };
  fin = (await staff('hoda', ['finance'])).token;
  const ahmed = await staff('ahmed', ['operations']);
  // A shop full of test entries.
  ok(await call('/api/admin/books/opening', 'PUT', { startDate: `${today.slice(0, 7)}-01`, places: { cash: 50000 }, capital: { ezzat: 25000, sherif: 25000 } }, owner));
  ok(await call('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' }, owner));
  ok(await call('/api/admin/expenses', 'POST', { date: today, category: 'rent', description: 'إيجار تجربة', amount: 1000, placeId: 'cash' }, owner));
  ok(await call('/api/admin/cash/moves', 'POST', { kind: 'deposit', reason: 'income', placeId: 'cash', amount: 700, date: today }, owner));
  const mr = ok(await call('/api/admin/books/receipts', 'POST', { dir: 'in', date: today, placeId: 'cash', account: '4500', amount: 300, text: 'تجربة الإيصال' }, owner));
  const jpg = await sharp({ create: { width: 200, height: 120, channels: 3, background: { r: 200, g: 220, b: 240 } } }).jpeg().toBuffer();
  ok(await call(`/api/admin/books/receipts/${encodeURIComponent(mr.receiptNo)}/photos`, 'POST', jpg, owner, { 'Content-Type': 'image/jpeg' }));
  ok(await call('/api/admin/books/boxes', 'POST', { holderStaffId: ahmed.id, amount: 2000, placeId: 'cash' }, owner));
  ok(await call('/api/admin/books/cheques', 'POST', { dir: 'in', no: '00045127', bank: 'البنك الأهلي', name: 'شركة الندى للهدايا', account: '4500', amount: 15000, date: today, dueDate: today }, owner));
  const e = ok(await call('/api/admin/books/employees', 'POST', { name: 'كريم عادل', pay: { kind: 'monthly', base: 6000 } }, owner));
  ok(await call('/api/admin/books/advances', 'POST', { employeeId: e.id, amount: 500, date: today, placeId: 'cash', plan: { kind: 'next' } }, owner));
  ok(await call('/api/admin/books/assets', 'POST', { name: 'ماكينة تجربة', cost: 6000, years: 1, date: today, placeId: 'cash' }, owner));
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('start again: the word and Management only; a backup first; exactly A and B wiped, the rest kept; photos gone; numbers go on', async () => {
  const before = readDb();
  for (const k of ['expenses', 'cashMoves', 'manualReceipts', 'receiptPhotos', 'boxMoves', 'cheques', 'advances', 'assets', 'parties', 'employees', 'boxes', 'staff']) assert.ok(before[k] && Object.keys(before[k]).length, `the test shop has ${k}`);
  assert.ok(fs.existsSync(path.join(dataDir, 'receipts')), 'a photo file is there');
  const seq = before.books.receiptSeq;
  assert.ok(seq.in > 0 && seq.out > 0);
  assert.strictEqual((await call('/api/admin/books/start-again', 'POST', { word: 'ابدأ من جديد' }, fin)).status, 403);
  assert.strictEqual((await call('/api/admin/books/start-again', 'POST', { word: 'ابدأ' }, owner)).json.code, 'startWord');
  assert.strictEqual(readDb().expenses.length, 1, 'nothing wiped yet');
  const r = await call('/api/admin/books/start-again', 'POST', { word: 'ابدأ من جديد', startDate: '2027-01-01' }, owner);
  assert.strictEqual(r.status, 200, r.text);
  // The backup was made first and holds the old data.
  const file = path.join(dataDir, 'backups', r.json.backup);
  assert.ok(fs.existsSync(file));
  assert.ok(zlib.gunzipSync(fs.readFileSync(file)).includes(Buffer.from('شركة الندى للهدايا')), 'the backup has the cheque');
  const after = readDb();
  for (const k of [...reset.WIPE_A, ...reset.WIPE_B].filter((x) => x !== 'books')) assert.ok(!after[k] || !Object.keys(after[k]).length, `${k} wiped`);
  assert.deepStrictEqual({ startDate: after.books.startDate, opening: after.books.opening, closedThrough: after.books.closedThrough, yearClosed: after.books.yearClosed }, { startDate: '2027-01-01', opening: null, closedThrough: null, yearClosed: [] });
  assert.deepStrictEqual(after.books.receiptSeq, seq, 'the receipt numbers go on from where they were');
  for (const k of ['parties', 'employees', 'staff', 'boxes']) assert.deepStrictEqual(after[k].map((x) => x.id), before[k].map((x) => x.id), `${k} kept`);
  assert.ok(after.boxes.every((b) => b.closedAt), 'the boxes are closed');
  assert.ok(!fs.existsSync(path.join(dataDir, 'receipts')), 'the photo files are gone');
  // The books are empty and balanced; the activity log has one line.
  const tb = ok(await call('/api/admin/books/report?kind=trial&period=all', 'GET', undefined, owner));
  assert.ok(tb.report.balanced);
  const log = ok(await call('/api/admin/activity', 'GET', undefined, owner));
  assert.ok(JSON.stringify(log).includes('ابدأ الدفاتر من جديد') || JSON.stringify(log).includes('بدأ الدفاتر من جديد'));
});
