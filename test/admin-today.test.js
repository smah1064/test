'use strict';

// The dashboard's "Today" and its one search box (QA #67): GET /api/admin/today and GET /api/admin/search. Anyone signed
// in may ask; each part of the answer only for the people whose roles open its screen (amounts only with orders.amounts,
// money only with accounts.view, customers only with customers.view, products and designs only for the catalogue). The
// numbers are the screens' own and move with the real work. Paying in advance (the launch's only way: prepayOnly).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { sendOut, bringBack, madeOutside } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let owner;
let finance;
let ops;
let cat;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-today-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  assert.strictEqual((await admin(owner, 'PUT', '/api/admin/pay-settings', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 24 })).status, 200);
  finance = (await staff('Heba', 'heba', ['finance'])).token;
  ops = (await staff('Karim', 'karim', ['operations'])).token;
  cat = (await staff('Sara', 'sara', ['catalogue'])).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const admin = (tok, method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: body === undefined ? undefined : JSON.stringify(body) });
async function staff(name, username, roles) {
  const r = await (await admin(owner, 'POST', '/api/admin/staff', { name, username, roles })).json();
  const token = new URL(r.setupLink, base).searchParams.get('setup');
  const password = `${username}-long-password-1`;
  assert.strictEqual((await post('/api/admin/setup', { token, password })).status, 200);
  const tok = (await (await post('/api/admin/login', { username, password })).json()).token;
  assert.ok(tok, `${username} signed in`);
  return { token: tok };
}
async function today(tok) {
  const r = await admin(tok, 'GET', '/api/admin/today');
  assert.strictEqual(r.status, 200, await r.clone().text());
  return r.json();
}
async function search(tok, q) {
  const r = await admin(tok, 'GET', `/api/admin/search?q=${encodeURIComponent(q)}`);
  assert.strictEqual(r.status, 200, await r.clone().text());
  return r.json();
}
/** An order of `n` tote bags (one design each), paid in advance by transfer: not paid yet. */
async function order({ name = 'Mona Adel', phone = '01098765432', n = 1 } = {}) {
  const ids = [];
  for (let i = 0; i < n; i += 1) {
    const c = await (await post('/api/designs', { productId: 'tote', color: 'natural', size: 'one', sides: { front: { editor: { objects: [{ type: 'i-text', text: `Hi ${i}` }] } } } })).json();
    for (const f of c.files) {
      const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
      await fetch(`${base}/api/designs/${c.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(1200, 1200) : await png(60, 60) });
    }
    await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } });
    ids.push(c.id);
  }
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const r = await post('/api/orders', { customer: { name, phone, governorate: 'cairo', city: 'X', address: '1 Street' }, designIds: ids, expectedTotal: q.total, payWith: 'transfer' });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const o = await r.json();
  assert.strictEqual(o.payment.status, 'awaiting');
  return o;
}
const itemIds = async (o) => (await (await admin(owner, 'GET', `/api/admin/orders?ids=${o.id}`)).json()).orders[0].items.map((i) => i.id);
const setItem = (tok, itemId, status) => admin(tok, 'PATCH', `/api/admin/items/${itemId}`, { status });
const pay = async (tok, o) => {
  const r = await admin(tok, 'POST', `/api/admin/orders/${o.id}/payments`, { amount: o.total });
  assert.strictEqual(r.status, 200, await r.clone().text());
};
/**
 * Today's order numbers are the screens' own: the Orders screen's chips and its payments line (the same filter file),
 * the work queue's lists (not sent yet, at printers & workshops, orders waiting for an item, shelves), the Review badge.
 */
async function sameAsScreens(t) {
  const v = (await (await admin(owner, 'GET', `/api/admin/orders?view=${encodeURIComponent('{}')}`)).json()).view;
  const q = await (await admin(owner, 'GET', '/api/admin/queue')).json();
  // (Review: the designs waiting for the shop's check, as the Review badge counts them.)
  const rv = (await (await admin(owner, 'GET', '/api/admin/review')).json()).items.filter((i) => i.status === 'review').length;
  const c = t.counts;
  assert.deepStrictEqual(
    { late: c.late, fresh: c.fresh, ready: c.ready, waitingCustomer: c.waitingCustomer, review: c.review, transfers: c.transfers, unpaidOrders: c.unpaidOrders, toMake: c.toMake, printing: c.printing, waitingItem: c.waitingItem, shelves: c.shelves },
    { late: v.counts.late, fresh: v.counts.received, ready: v.counts.ready, waitingCustomer: v.counts.customer, review: rv, transfers: v.pay.check, unpaidOrders: v.pay.waiting, toMake: q.waiting.length, printing: q.printing.length, waitingItem: q.gather.filter((g) => !g.complete).length, shelves: { used: q.shelves.used, count: q.shelves.count } },
  );
}
/** Changes an order in the data file, as time passing would (a new file: the app sees it changed and reads it again). */
function editOrder(id, change) {
  const dbFile = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  const o = (db.orders || []).find((x) => x.id === id);
  assert.ok(o, 'the order is in db.json');
  change(o);
  fs.writeFileSync(`${dbFile}.edit`, JSON.stringify(db));
  fs.renameSync(`${dbFile}.edit`, dbFile);
}
const cairoDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const arabic = (s) => String(s).replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));
const sorted = (o) => Object.keys(o).sort();

// The orders' counts (people with orders.view), and the parts each further permission adds.
const ORDER_COUNTS = ['late', 'fresh', 'ready', 'waitingCustomer', 'toMake', 'printing', 'houseBack', 'houseLate', 'houseAfterCustomer', 'sampleArrived', 'waitingItem', 'shippedToday', 'last24', 'shelves', 'problemsNew', 'problemsOpen', 'problemsLate'];
const ROW = ['id', 'number', 'createdAt', 'name', 'phone', 'stage', 'late', 'pay', 'items'];

test('Today: each role gets only what its screens open', async () => {
  const placed = await order();
  const before = cairoDay();
  const [o, f, p, c] = [await today(owner), await today(finance), await today(ops), await today(cat)];
  assert.ok([before, cairoDay()].includes(o.date), `the Cairo day: ${o.date}`);
  for (const x of [f, p, c]) assert.strictEqual(x.date, o.date);

  // Management (the shared emergency sign-in): everything, no name, no "my requests".
  assert.strictEqual(o.name, null);
  // (The finance panel, part 4: overdue suppliers, jobs without a price, low stock; cashNow only once the cash book started.)
  // (#386: «بلاغات الفريق», the team's open reports, Management's only.)
  assert.deepStrictEqual(sorted(o), ['counts', 'date', 'latest', 'money', 'name', 'numbers', 'payables', 'reports']);
  assert.deepStrictEqual(sorted(o.counts), [...ORDER_COUNTS, 'review', 'transfers', 'unpaidOrders', 'approvals', 'noCosts', 'productsLive', 'noPhoto', 'designs', 'pausedDesigns', 'billsOverdue', 'jobsUnpriced', 'lowBlanks', 'lowSupplies', 'lowPackaging', 'returnsWaiting', 'reportsOpen', 'reportsUrgent'].sort()); // (#386: the team's reports)
  assert.deepStrictEqual(sorted(o.money), ['expenses', 'net', 'paid', 'rough', 'unpaid']);
  assert.ok(o.latest.length >= 1 && o.latest.length <= 6);
  assert.deepStrictEqual(sorted(o.latest[0]), [...ROW, 'total'].sort());
  assert.strictEqual(o.latest[0].id, placed.id, 'newest first');
  assert.strictEqual(o.latest[0].total, placed.total);
  assert.deepStrictEqual(sorted(o.counts.shelves), ['count', 'used']);

  // Finance: orders with amounts, payments, money; no Review, no products or designs, no approvals to decide.
  assert.strictEqual(f.name, 'Heba');
  assert.deepStrictEqual(sorted(f), ['counts', 'date', 'latest', 'mine', 'money', 'name', 'numbers', 'payables']);
  assert.deepStrictEqual(sorted(f.counts), [...ORDER_COUNTS, 'transfers', 'unpaidOrders', 'myPending', 'noCosts', 'billsOverdue', 'jobsUnpriced', 'lowBlanks', 'lowSupplies', 'lowPackaging'].sort());
  assert.ok(!('review' in f.counts), 'no Review for Finance');
  assert.deepStrictEqual(sorted(f.latest[0]), [...ROW, 'total'].sort());
  assert.deepStrictEqual(f.money, o.money, 'the same month in the same Accounts');

  // Operations: orders and Review, never an amount, a payment count or money.
  assert.strictEqual(p.name, 'Karim');
  assert.deepStrictEqual(sorted(p), ['counts', 'date', 'latest', 'mine', 'name', 'numbers']);
  assert.deepStrictEqual(sorted(p.counts), [...ORDER_COUNTS, 'review', 'myPending', 'lowBlanks', 'lowSupplies', 'lowPackaging'].sort(), 'Operations: low stock (a count per kind), no money');
  for (const k of ['transfers', 'unpaidOrders', 'noCosts', 'approvals']) assert.ok(!(k in p.counts), `no ${k} for Operations`);
  assert.strictEqual(p.money, undefined);
  assert.ok(p.latest.length >= 1);
  for (const row of p.latest) assert.deepStrictEqual(sorted(row), [...ROW].sort(), 'no total in a row for Operations');
  assert.deepStrictEqual(p.latest.map((x) => x.id), o.latest.map((x) => x.id), 'the same orders as Management');
  for (const k of ORDER_COUNTS) assert.deepStrictEqual(p.counts[k], o.counts[k], `${k}: the same number for everyone`);
  assert.strictEqual(p.counts.review, o.counts.review);
  assert.deepStrictEqual(p.mine, []);

  // Catalogue: products and designs only; no orders at all.
  assert.strictEqual(c.name, 'Sara');
  assert.deepStrictEqual(sorted(c), ['catalogue', 'counts', 'date', 'mine', 'name']);
  assert.deepStrictEqual(sorted(c.counts), ['designs', 'myPending', 'noPhoto', 'pausedDesigns', 'productsLive']);
  // Their «الأرقام» card (Management, 1 Dec): products and ready designs now, and per period; counts only, no amounts.
  assert.deepStrictEqual(sorted(c.catalogue.now), ['designs', 'live', 'noPhoto', 'off']);
  assert.strictEqual(c.catalogue.now.live, o.counts.productsLive);
  assert.strictEqual(c.catalogue.now.noPhoto, o.counts.noPhoto);
  assert.strictEqual(c.catalogue.now.designs, o.counts.designs);
  assert.deepStrictEqual(sorted(c.catalogue.periods), ['month', 'today', 'week', 'year']);
  assert.deepStrictEqual(sorted(c.catalogue.periods.month), ['complaints', 'designs', 'least', 'orders', 'reason', 'top']);
  assert.ok(!/"(total|price|amount|revenue|profit|spent)"/.test(JSON.stringify(c.catalogue)), 'no amounts');
  assert.strictEqual(o.catalogue, undefined, 'Management has the orders card instead');
  assert.strictEqual(c.latest, undefined);
  for (const k of ['productsLive', 'noPhoto', 'designs', 'pausedDesigns']) assert.strictEqual(c.counts[k], o.counts[k], k);

  // Signed out, or a made-up sign-in: nothing.
  assert.strictEqual((await fetch(`${base}/api/admin/today`)).status, 401);
  assert.strictEqual((await admin('nope.nope', 'GET', '/api/admin/today')).status, 401);
});

test('Today: the catalogue numbers are the screens\' own and move when a design is paused', async () => {
  const lib = await (await admin(cat, 'GET', '/api/admin/library')).json();
  const shown = lib.designs.filter((d) => !d.deleted && !d.hidden);
  const paused = lib.designs.filter((d) => !d.deleted && d.hidden);
  let c = await today(cat);
  assert.strictEqual(c.counts.designs, shown.length);
  assert.strictEqual(c.counts.pausedDesigns, paused.length);
  const products = (await (await admin(cat, 'GET', '/api/admin/catalog')).json()).products;
  assert.strictEqual(c.counts.productsLive, products.filter((x) => x.status !== 'removed' && x.status !== 'hidden').length);
  // Management pauses one (an owner's change happens at once).
  assert.strictEqual((await admin(owner, 'PATCH', `/api/admin/library/${shown[0].id}`, { hidden: true })).status, 200);
  c = await today(cat);
  assert.strictEqual(c.counts.designs, shown.length - 1);
  assert.strictEqual(c.counts.pausedDesigns, paused.length + 1);
  assert.strictEqual((await admin(owner, 'PATCH', `/api/admin/library/${shown[0].id}`, { hidden: false })).status, 200);
  assert.strictEqual((await today(cat)).counts.designs, shown.length);
});

test('Today: the counts move with the real work (new, paid, sent to a printer, back, checked, shipped, cancelled)', async () => {
  const b = (await today(owner)).counts;
  const two = await order({ n: 2 });
  const one = await order({ name: 'Nadia Hosny', phone: '01155554444' });
  let t = await today(owner);
  assert.strictEqual(t.counts.last24, b.last24 + 2);
  assert.strictEqual(t.counts.fresh, b.fresh + 2, '"New" orders');
  assert.strictEqual(t.counts.unpaidOrders, b.unpaidOrders + 2);
  assert.strictEqual(t.counts.toMake, b.toMake, 'not paid yet: not to be made');
  assert.deepStrictEqual(t.latest.slice(0, 2).map((x) => x.id), [one.id, two.id], 'newest first');
  assert.deepStrictEqual({ ...t.latest[1], createdAt: undefined }, { id: two.id, number: two.number, createdAt: undefined, name: 'Mona Adel', phone: '01098765432', stage: 'received', late: false, pay: 'awaiting', items: 2, total: two.total });

  const [i1, i2] = await itemIds(two);
  // Back to the queue is allowed while unpaid; being made (sent) is not.
  assert.strictEqual((await setItem(ops, i1, 'queued')).status, 200);
  const early = await setItem(ops, i1, 'printing');
  assert.strictEqual(early.status, 409);
  assert.strictEqual((await early.json()).code, 'notPaidYet');
  assert.strictEqual((await today(owner)).counts.toMake, b.toMake);

  // Paid: both of its items are to be made, and it is no longer waiting for money.
  const m0 = (await today(owner)).money;
  await pay(owner, two);
  t = await today(owner);
  assert.strictEqual(t.counts.toMake, b.toMake + 2);
  assert.strictEqual(t.counts.unpaidOrders, b.unpaidOrders + 1);
  assert.strictEqual(t.latest.find((x) => x.id === two.id).pay, 'paid');
  assert.strictEqual(t.money.paid, Math.round((m0.paid + two.total) * 100) / 100, 'this month\'s paid money');
  assert.strictEqual(t.money.unpaid, Math.round((m0.unpaid - two.total) * 100) / 100);
  await sameAsScreens(t);

  // Its day passes (moved into the past in the data, as time would): late, a mark next to its stage.
  editOrder(two.id, (o) => { o.delivery.by = '2026-01-05'; });
  t = await today(owner);
  assert.strictEqual(t.counts.late, b.late + 1);
  assert.deepStrictEqual((({ stage, late }) => ({ stage, late }))(t.latest.find((x) => x.id === two.id)), { stage: 'received', late: true });

  // Sent to a printer or workshop by Operations (no printing in house, #240: no «ابدأ» of our own; the send itself makes
  // it «being made»).
  const early2 = await setItem(ops, i1, 'printing');
  assert.strictEqual(early2.status, 409);
  assert.strictEqual((await early2.json()).code, 'sendFirst');
  const asOps = (url, method, body) => admin(ops, method, url, body);
  assert.strictEqual((await sendOut(asOps, i1)).item.status, 'printing');
  t = await today(owner);
  assert.strictEqual(t.counts.toMake, b.toMake + 1);
  assert.strictEqual(t.counts.printing, b.printing + 1, 'at printers & workshops');
  assert.strictEqual(t.counts.fresh, b.fresh + 1, 'no longer "New"');
  assert.strictEqual(t.latest.find((x) => x.id === two.id).stage, 'in_production');
  await sameAsScreens(t);
  // Not done until it is back and checked.
  assert.strictEqual((await (await setItem(ops, i1, 'printed')).json()).code, 'backFirst');

  // Back from the printer: «رجعت ومستنية الفحص», out of «عند المطابع والورش».
  await bringBack(asOps, i1);
  t = await today(owner);
  assert.strictEqual(t.counts.printing, b.printing);
  assert.strictEqual(t.counts.houseBack, b.houseBack + 1);
  assert.strictEqual(t.counts.toMake, b.toMake + 1, 'the other one is still to be sent');
  const qb = await (await admin(owner, 'GET', '/api/admin/queue')).json();
  assert.ok(qb.back.some((i) => i.id === i1) && !qb.printing.some((i) => i.id === i1) && !qb.waiting.some((i) => i.id === i1), 'on «الإنتاج»: in the «back» group only');
  await sameAsScreens(t);

  // Checked good («سليمة ✓»). One of two finished: waiting for the other item, on a shelf, not ready yet.
  assert.strictEqual((await setItem(ops, i1, 'printed')).status, 200);
  t = await today(owner);
  assert.strictEqual(t.counts.printing, b.printing);
  assert.strictEqual(t.counts.houseBack, b.houseBack);
  assert.strictEqual(t.counts.waitingItem, b.waitingItem + 1);
  assert.strictEqual(t.counts.ready, b.ready);
  assert.strictEqual(t.counts.shelves.used, b.shelves.used + 1);
  await sameAsScreens(t);

  // Both finished: ready to ship.
  assert.strictEqual((await madeOutside(asOps, i2)).status, 200);
  t = await today(owner);
  assert.strictEqual(t.counts.toMake, b.toMake);
  assert.strictEqual(t.counts.waitingItem, b.waitingItem);
  assert.strictEqual(t.counts.ready, b.ready + 1);
  assert.strictEqual(t.latest.find((x) => x.id === two.id).stage, 'ready');
  // Operations sees the same numbers.
  const p = await today(ops);
  for (const k of ORDER_COUNTS) assert.deepStrictEqual(p.counts[k], t.counts[k], k);

  // Shipped today.
  assert.strictEqual((await setItem(ops, i1, 'shipped')).status, 200);
  assert.strictEqual((await setItem(ops, i2, 'shipped')).status, 200);
  t = await today(owner);
  assert.strictEqual(t.counts.shippedToday, b.shippedToday + 1);
  assert.strictEqual(t.counts.ready, b.ready);
  assert.strictEqual(t.counts.shelves.used, b.shelves.used, 'its shelf is free again');
  assert.strictEqual(t.latest.find((x) => x.id === two.id).stage, 'shipped');
  assert.strictEqual(t.counts.last24, b.last24 + 2, 'a shipped order still counts as placed today');
  assert.strictEqual(t.counts.late, b.late + 1, 'on its way, not delivered: still late');
  await sameAsScreens(t);

  // Cancelled: out of the last 24 hours, "New" and the unpaid ones; still listed, as cancelled.
  const cx = await admin(owner, 'POST', `/api/admin/orders/${one.id}/cancel`, { reason: 'test' });
  assert.strictEqual(cx.status, 200, await cx.clone().text());
  t = await today(owner);
  assert.strictEqual(t.counts.last24, b.last24 + 1);
  assert.strictEqual(t.counts.fresh, b.fresh);
  assert.strictEqual(t.counts.unpaidOrders, b.unpaidOrders);
  assert.strictEqual(t.latest.find((x) => x.id === one.id).stage, 'cancelled');
  await sameAsScreens(t);
});

test('Paid in advance: an unpaid order is under unpaidOrders; the customer\'s transfer screenshot moves it to transfers', async () => {
  const b = (await today(owner)).counts;
  const o = await order({ name: 'Rana Samir', phone: '01233334444' });
  let t = await today(owner);
  assert.strictEqual(t.counts.unpaidOrders, b.unpaidOrders + 1);
  assert.strictEqual(t.counts.transfers, b.transfers);
  assert.strictEqual(t.latest[0].pay, 'awaiting');
  // The customer sends the screenshot of their transfer.
  const shot = await sharp({ create: { width: 400, height: 700, channels: 3, background: '#88aa88' } }).png().toBuffer();
  const up = await fetch(`${base}/api/orders/${o.id}/proof?k=${o.key}`, { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: shot });
  assert.strictEqual(up.status, 200, await up.clone().text());
  assert.strictEqual((await up.json()).payment.status, 'checking');
  t = await today(owner);
  assert.strictEqual(t.counts.transfers, b.transfers + 1, 'a transfer to check');
  assert.strictEqual(t.counts.unpaidOrders, b.unpaidOrders);
  assert.strictEqual(t.latest[0].pay, 'checking');
  await sameAsScreens(t);
  const f = await today(finance);
  assert.strictEqual(f.counts.transfers, t.counts.transfers);
  assert.strictEqual(f.counts.unpaidOrders, t.counts.unpaidOrders);
  const p = await today(ops);
  assert.ok(!('transfers' in p.counts) && !('unpaidOrders' in p.counts), 'Operations: no payment counts');
  assert.strictEqual(p.latest[0].pay, 'checking');
  // Finance confirms the money: nothing left to check.
  await pay(finance, o);
  t = await today(finance);
  assert.strictEqual(t.counts.transfers, b.transfers);
  assert.strictEqual(t.counts.unpaidOrders, b.unpaidOrders);
  assert.strictEqual(t.latest[0].pay, 'paid');
});

test('Approvals: Management\'s count; a team member\'s own requests and where each stands', async () => {
  const b = await today(owner);
  const c0 = await today(cat);
  const r1 = await admin(cat, 'PUT', '/api/admin/catalog/apron', { lowStockAt: 7 });
  assert.strictEqual(r1.status, 202, await r1.clone().text());
  const a1 = (await r1.json()).approval.id;
  const r2 = await admin(cat, 'PUT', '/api/admin/catalog/mug', { lowStockAt: 3 });
  assert.strictEqual(r2.status, 202, await r2.clone().text());
  const a2 = (await r2.json()).approval.id;
  assert.strictEqual((await today(owner)).counts.approvals, b.counts.approvals + 2);
  let c = await today(cat);
  assert.strictEqual(c.counts.myPending, c0.counts.myPending + 2);
  assert.deepStrictEqual(c.mine.slice(0, 2).map((x) => x.id), [a2, a1], 'newest first');
  assert.deepStrictEqual(sorted(c.mine[0]), ['at', 'id', 'status', 'summary']);
  assert.strictEqual(c.mine[0].status, 'pending');
  assert.ok(c.mine.length <= 5);
  // Not anyone else's.
  const f = await today(finance);
  assert.ok(!f.mine.some((x) => x.id === a1 || x.id === a2));
  assert.strictEqual(f.counts.myPending, 0);
  assert.ok(!('approvals' in f.counts));
  // Refused: no longer waiting, shown as refused.
  assert.strictEqual((await admin(owner, 'POST', `/api/admin/approvals/${a1}/reject`, {})).status, 200);
  assert.strictEqual((await today(owner)).counts.approvals, b.counts.approvals + 1);
  c = await today(cat);
  assert.strictEqual(c.counts.myPending, c0.counts.myPending + 1);
  assert.strictEqual(c.mine.find((x) => x.id === a1).status, 'rejected');
  // Only the last five.
  for (let i = 0; i < 4; i += 1) assert.strictEqual((await admin(cat, 'PUT', '/api/admin/catalog/mug', { lowStockAt: 10 + i })).status, 202);
  c = await today(cat);
  assert.strictEqual(c.mine.length, 5);
  assert.ok(!c.mine.some((x) => x.id === a1), 'the oldest dropped');
});

test('Search: orders by number (also in Arabic digits), name, phone and product; customers and products for their screens', async () => {
  // A customer account, and an order of hers.
  const su = await post('/api/account/signup', { name: 'Salma Fathy', phone: '01122223333', password: 'a-long-password-1' });
  assert.strictEqual(su.status, 201, await su.clone().text());
  const o = await order({ name: 'Salma Fathy', phone: '01122223333' });
  const digits = o.number.replace(/\D/g, '');
  // A newer order whose phone holds the same digits: found too, but after the order with that number.
  const other = await order({ name: 'Omar Said', phone: `010${digits}9999` });

  // An order's number, however it is typed: that order first.
  for (const q of [digits, o.number, o.number.toLowerCase(), arabic(digits), `POD-${arabic(digits)}`]) {
    const r = await search(owner, q);
    assert.strictEqual(r.q, q);
    assert.ok(r.orderCount >= 1, q);
    assert.strictEqual(r.orders[0].id, o.id, `${q} finds ${o.number}`);
  }
  const byNo = await search(owner, digits);
  assert.deepStrictEqual(byNo.orders.map((x) => x.id), [o.id, other.id], 'the exact number first, then the phone that holds it');
  assert.strictEqual(byNo.orderCount, 2);
  assert.deepStrictEqual(sorted(byNo.orders[0]), [...ROW, 'total'].sort());
  assert.strictEqual(byNo.orders[0].total, o.total);

  // By the customer's name: her orders, and her account (with its orders).
  const s = await search(owner, 'salma');
  assert.ok(s.orders.length >= 1 && s.orders.every((x) => x.name === 'Salma Fathy'));
  assert.strictEqual(s.orderCount, s.orders.length);
  assert.strictEqual(s.customerCount, 1);
  // (Her order was placed as a guest with the account's mobile, not confirmed by a code: apart, not as hers. #57.)
  assert.deepStrictEqual(sorted(s.customers[0]), ['email', 'id', 'name', 'orders', 'phone', 'samePhone']);
  assert.strictEqual(s.customers[0].name, 'Salma Fathy');
  assert.strictEqual(s.customers[0].phone, '01122223333');
  assert.strictEqual(s.customers[0].orders, 0);
  assert.strictEqual(s.customers[0].samePhone, 1);
  assert.deepStrictEqual(s.products, []);

  // By phone, written the international way: the order and the account.
  for (const q of ['+20 112 222 3333', '01122223333', arabic('01122223333')]) {
    const r = await search(owner, q);
    assert.ok(r.orders.some((x) => x.id === o.id), `order by ${q}`);
    assert.ok(r.customers.some((x) => x.name === 'Salma Fathy'), `account by ${q}`);
  }

  // Operations: orders without amounts, and customers.
  const p = await search(ops, 'salma');
  assert.deepStrictEqual(sorted(p), ['customerCount', 'customers', 'orderCount', 'orders', 'q']);
  assert.ok(p.orders.length >= 1);
  for (const row of p.orders) assert.ok(!('total' in row), 'no total for Operations');
  assert.strictEqual(p.customers[0].name, 'Salma Fathy');
  assert.strictEqual((await search(ops, digits)).orders[0].id, o.id);

  // Finance: orders with amounts and customers (their screen since decision 6, 29 Nov 2026: #67); no products.
  const f = await search(finance, 'salma');
  assert.deepStrictEqual(sorted(f), ['customerCount', 'customers', 'orderCount', 'orders', 'q']);
  assert.strictEqual(f.orders[0].total, o.total);
  assert.deepStrictEqual(sorted(await search(finance, '01122223333')), ['customerCount', 'customers', 'orderCount', 'orders', 'q']);

  // Catalogue: products only, by their Arabic name (with the spelling that varies), or their English one.
  for (const q of ['شنطة', 'شنطه', 'tote bag']) {
    const c = await search(cat, q);
    assert.deepStrictEqual(sorted(c), ['productCount', 'products', 'q'], q);
    assert.ok(c.products.length <= 5);
    const tote = c.products.find((x) => x.id === 'tote');
    assert.match(tote.sku, /^1\d{3}$/, 'its product number (#136)');
    assert.deepStrictEqual({ ...tote, sku: undefined }, { id: 'tote', name: { en: 'Canvas Tote Bag', ar: 'شنطة قماش' }, category: 'accessories', status: 'live', sku: undefined }, q);
  }
  assert.deepStrictEqual(sorted(await search(cat, digits)), ['productCount', 'products', 'q'], 'no orders for the catalogue');
  // An order's products are searched too (the Orders screen's own search).
  const byProduct = await search(ops, 'شنطة');
  assert.ok(byProduct.orders.some((x) => x.id === o.id));
  assert.ok(byProduct.orders.length <= 6 && byProduct.orderCount >= byProduct.orders.length);
  assert.strictEqual(byProduct.products, undefined);

  // Too short: one letter finds nothing (only what was typed); one digit is a start of an order number.
  for (const q of ['a', 'م', '', '   ']) assert.deepStrictEqual(await search(owner, q), { q: q.trim() }, JSON.stringify(q));
  for (const q of ['5', arabic('5')]) assert.ok('orders' in (await search(owner, q)), `one digit: ${q}`);

  // Only punctuation (or "+20", a phone half typed): no orders, not every order.
  for (const q of ['--', '!!', '()', '+20']) assert.deepStrictEqual([(await search(owner, q)).orderCount, (await search(owner, q)).orders], [0, []], q);
  // A customer's words in any order, as for orders.
  assert.ok((await search(owner, 'fathy salma')).customers.some((x) => x.name === 'Salma Fathy'), 'words in any order');

  // Signed out: nothing.
  assert.strictEqual((await fetch(`${base}/api/admin/search?q=salma`)).status, 401);
  assert.strictEqual((await admin('nope.nope', 'GET', '/api/admin/search?q=salma')).status, 401);
});
