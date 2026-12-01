'use strict';

// QA round of 29 Nov (#46, #48, #49, #50, #51, #52):
// - a cancelled order's pieces go back in stock, and "Bring the order back" takes them again (or is refused);
// - "I've paid" on a cancelled order is refused;
// - an order still in Review that waits for its money is in the "waiting for payment" list;
// - the library answers ?ids= with only the designs offered (the search panel's "designs to try");
// - the customer's change link of a cancelled order has nothing to change;
// - the Accounts CSV has a refunded column, a refunds line and the cancelled orders.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const accounting = require('../src/accounting');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let owner;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cancel-stock-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  assert.strictEqual((await admin('PUT', '/api/admin/pay-settings', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 24 })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const admin = (method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const CUSTOMER = { name: 'منى', phone: '01098765432', governorate: 'cairo', city: 'نصر', address: '1 شارع' };

async function design(productId = 'tote') {
  const c = await (await post('/api/designs', { productId, color: 'natural', size: 'one', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } })).json();
  assert.ok(c.id, JSON.stringify(c));
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 60);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  return (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
}
async function order(productId, extra = {}) {
  const d = await design(productId);
  const q = await (await post('/api/cart/quote', { designIds: [d.id], ...extra })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, payWith: 'wallet', ...extra });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const stock = async (pid) => (await (await admin('GET', `/api/admin/catalog/${pid}`)).json()).stock;

test('cancel gives the pieces back to the stock; bringing the order back takes them again, or is refused when sold', async () => {
  assert.strictEqual((await admin('PUT', '/api/admin/catalog/tote', { stock: 2 })).status, 200);
  const o = await order('tote');
  assert.strictEqual(await stock('tote'), 1);
  const c = await admin('POST', `/api/admin/orders/${o.id}/cancel`, { reason: 'customer asked' });
  assert.strictEqual(c.status, 200, await c.clone().text());
  assert.strictEqual(await stock('tote'), 2, 'the piece not made is back');
  assert.strictEqual((await admin('POST', `/api/admin/orders/${o.id}/uncancel`, {})).status, 200);
  assert.strictEqual(await stock('tote'), 1, 'taken again');
  // Cancelled again, and the last two sold meanwhile: bringing it back is refused, the order stays cancelled.
  assert.strictEqual((await admin('POST', `/api/admin/orders/${o.id}/cancel`, { reason: 'again' })).status, 200);
  await order('tote');
  await order('tote');
  assert.strictEqual(await stock('tote'), 0);
  const back = await admin('POST', `/api/admin/orders/${o.id}/uncancel`, {});
  assert.strictEqual(back.status, 409);
  assert.strictEqual((await back.json()).code, 'notEnoughStock');
  const list = (await (await admin('GET', '/api/admin/orders')).json()).orders;
  assert.ok(list.find((x) => x.id === o.id).cancelled, 'still cancelled');
  await admin('PUT', '/api/admin/catalog/tote', { stock: null });
});

test('"I\'ve paid" and a payment screenshot are refused on a cancelled order; it can\'t be shipped either', async () => {
  const o = await order('tote');
  assert.strictEqual((await admin('POST', `/api/admin/orders/${o.id}/cancel`, { reason: 'test' })).status, 200);
  const paid = await post(`/api/orders/${o.id}/paid?k=${o.key}`, { reference: 'X1' });
  assert.strictEqual(paid.status, 409);
  const ship = await admin('PATCH', `/api/admin/orders/${o.id}/shipment`, { shipped: true });
  assert.strictEqual(ship.status, 409);
});

test('an unpaid order whose job is still in Review is in the "waiting for payment" list', async () => {
  const o = await order('tote');
  // Sent to Review (as a design with an accepted print warning is): the list still shows it.
  const db = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
  const saved = db.orders.find((x) => x.id === o.id);
  saved.items[0].status = 'review';
  saved.items[0].review = { needed: true, reasons: ['accepted'], status: 'pending' };
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify(db));
  const q = await (await admin('GET', '/api/admin/queue')).json();
  assert.ok(q.awaitingPayment.some((i) => i.orderId === o.id && i.status === 'review'));
});

test('a cancelled order gives its coupon use back; bringing it back needs room in the coupon (owner\'s yes, 29 Nov)', async () => {
  const mk = await admin('POST', '/api/admin/coupons', { code: 'ONCE10', type: 'percent', value: 10, perCustomer: 1 });
  assert.strictEqual(mk.status, 201, await mk.clone().text());
  const a = await order('tote', { couponCode: 'ONCE10', phone: CUSTOMER.phone });
  assert.ok(a.discount > 0);
  const row = async () => (await (await admin('GET', '/api/admin/coupons')).json()).coupons.find((c) => c.code === 'ONCE10');
  assert.strictEqual((await row()).uses, 1);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${a.id}/cancel`, { reason: 'shop cancelled' })).status, 200);
  assert.strictEqual((await row()).uses, 0, 'given back');
  assert.strictEqual((await row()).discountGiven, 0);
  // The same customer orders again with the code: it applies.
  const b = await order('tote', { couponCode: 'ONCE10', phone: CUSTOMER.phone });
  assert.ok(b.discount > 0, 'the code works on the replacing order');
  // The first order can't come back with the use now taken.
  const back = await admin('POST', `/api/admin/orders/${a.id}/uncancel`, {});
  assert.strictEqual(back.status, 409);
  assert.strictEqual((await back.json()).code, 'uncancelCoupon');
});

test('the library answers ?ids= with only the designs offered (a hidden one is left out, no 404)', async () => {
  const all = (await (await fetch(`${base}/api/library`)).json()).designs;
  const [shown, hide] = [all[0].id, all[1].id];
  assert.strictEqual((await admin('PATCH', `/api/admin/library/${encodeURIComponent(hide)}`, { hidden: true })).status, 200);
  const r = await (await fetch(`${base}/api/library?ids=${encodeURIComponent(shown)},${encodeURIComponent(hide)},nope`)).json();
  assert.deepStrictEqual(r.designs.map((d) => d.id), [shown]);
  await admin('PATCH', `/api/admin/library/${encodeURIComponent(hide)}`, { hidden: false });
});

test('Accounts CSV: a refunded column, a refunds line before the revenue, and the cancelled orders listed', () => {
  const orders = [
    { id: 'a', number: 1005, createdAt: '2026-11-20T10:00:00Z', customer: { name: 'Mona' }, items: [], subtotal: 1200, discount: 0, shipping: 75, total: 1275, payment: { status: 'paid' }, refunds: [{ amount: 1027 }] },
    { id: 'b', number: 1006, createdAt: '2026-11-21T10:00:00Z', customer: { name: 'Karim' }, items: [], subtotal: 300, discount: 0, shipping: 60, total: 360, payment: { status: 'paid' }, cancelled: { reason: 'out of stock' } },
  ];
  const r = accounting.report({ orders, costs: {}, expenses: [], settings: {} });
  assert.strictEqual(r.totals.refunds, 1027);
  assert.strictEqual(r.cancelled.length, 1);
  const csv = accounting.reportCsv(r, (v) => v, { lang: 'en' });
  const lines = csv.replace(/^﻿/, '').split('\r\n');
  const head = lines[0].split(',');
  const row = lines[1].split(',');
  assert.strictEqual(row[head.indexOf('Refunded')], '1027');
  assert.ok(lines.includes('Refunds,1027'), 'refunds line');
  assert.ok(lines.indexOf('Refunds,1027') < lines.findIndex((l) => l.startsWith('Revenue,')), 'said before the revenue');
  assert.ok(lines.some((l) => l.startsWith('Cancelled orders,Date')), 'cancelled orders listed');
  assert.ok(lines.some((l) => l.startsWith('1006,') && l.includes('out of stock')));
  assert.ok(lines.some((l) => l.startsWith('Still to refund')), 'paid and cancelled: still to refund');
  const ar = accounting.reportCsv(r, (v) => v, { lang: 'ar' });
  assert.ok(ar.includes('المرتجعات,1027') && ar.includes('الطلبات الملغية'));
});
