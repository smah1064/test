'use strict';

// QA #24 / #30 (owner's decision, 28 Nov: at launch customers pay in advance, online or by transfer; transfer is built
// first). With prepayment on: the customer chooses Vodafone Cash or InstaPay, the order waits for the money (never
// printed or shipped before it is marked paid), the customer can say they paid, and Accounts counts it once paid.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-prepay-orders-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const admin = (method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const CUSTOMER = { name: 'منى', phone: '01012345678', governorate: 'cairo', city: 'نصر', address: '1 شارع' };

async function design() {
  const c = await (await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  return (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
}
async function order(extra) {
  const d = await design();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  return post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, ...extra });
}

test('the owner sets where transfers go; a team member cannot (an owner\'s only)', async () => {
  for (const bad of [{ wallet: '123', instapay: '', holdHours: 48 }, { wallet: '', instapay: 'not an address', holdHours: 48 }, { wallet: '', instapay: '', holdHours: 0 }]) {
    assert.strictEqual((await admin('PUT', '/api/admin/pay-settings', bad)).status, 400, JSON.stringify(bad));
  }
  // Before any: no way to pay is open.
  assert.strictEqual((await order({ payWith: 'instapay' })).status, 409);
  const r = await admin('PUT', '/api/admin/pay-settings', { wallet: '010 1234 5678', instapay: 'ebda3@instapay', holdHours: 48 });
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.deepStrictEqual(await r.json(), { wallet: '01012345678', instapay: 'ebda3@instapay', holdHours: 48 });
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'roles.js'), 'utf8');
  assert.match(src, /'PUT \/api\/admin\/pay-settings': \{ perm: 'owner-only'/);
});

test('an order paid in advance waits for the money: not printed or shipped until marked paid', async () => {
  assert.strictEqual((await order({})).status, 400, 'a way to pay is chosen');
  const res = await order({ payWith: 'wallet' });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const o = await res.json();
  assert.strictEqual(o.payment.method, 'wallet');
  assert.strictEqual(o.payment.status, 'awaiting');
  assert.strictEqual(o.payment.payTo, '01012345678');
  assert.ok(Date.parse(o.payment.dueAt) > Date.now() + 47 * 3600e3);
  let q = await (await admin('GET', '/api/admin/queue')).json();
  assert.ok(!q.waiting.some((i) => i.orderId === o.id), 'not waiting to print');
  assert.ok(q.awaitingPayment.some((i) => i.orderId === o.id), 'waiting for payment');
  const item = q.awaitingPayment.find((i) => i.orderId === o.id);
  assert.strictEqual((await admin('PATCH', `/api/admin/items/${item.id}`, { status: 'printing' })).status, 409);
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${o.id}/shipment`, { shipped: true })).status, 409);
  // The customer says they paid (with the reference): being checked.
  const claim = await post(`/api/orders/${o.id}/paid`, { reference: 'VF-778899' }, { 'x-order-key': o.key });
  assert.strictEqual(claim.status, 200, await claim.clone().text());
  assert.strictEqual((await claim.json()).payment.status, 'checking');
  assert.strictEqual((await post(`/api/orders/${o.id}/paid`, { reference: 'x' })).status, 403, 'only with the order\'s key');
  q = await (await admin('GET', '/api/admin/queue')).json();
  assert.strictEqual(q.awaitingPayment.find((i) => i.orderId === o.id).payment.claim.reference, 'VF-778899');
  // Marked paid: to the print queue, counted as money in.
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${o.id}/payment`, { status: 'paid' })).status, 200);
  q = await (await admin('GET', '/api/admin/queue')).json();
  assert.ok(q.waiting.some((i) => i.orderId === o.id));
  assert.ok(!q.awaitingPayment.some((i) => i.orderId === o.id));
  const acc = await (await admin('GET', '/api/admin/accounts')).json();
  assert.ok(acc.totals.collected >= o.total, 'paid in advance: money in once paid, before shipping');
  // "Not paid" again: waiting for the money again.
  assert.strictEqual((await (await admin('PATCH', `/api/admin/orders/${o.id}/payment`, { status: 'pending' })).json()).payment.status, 'awaiting');
});

test('the order email tells a customer paying in advance how, where and by when; cash on delivery says nothing new', () => {
  const { payNowText } = require('../src/notify');
  const o = { number: 1004, total: 325, payment: { method: 'wallet', status: 'awaiting', amount: 325, payTo: '01012345678', dueAt: '2026-12-01T10:00:00Z' } };
  assert.match(payNowText(o, 'ar'), /حوّل .*٣٢٥.* على فودافون كاش 01012345678، واكتب رقم الطلب .* مع التحويل/);
  assert.match(payNowText(o, 'en'), /Send EGP\s?325 by Vodafone Cash to 01012345678, and write your order number/);
  assert.strictEqual(payNowText({ ...o, payment: { ...o.payment, status: 'paid' } }, 'en'), '');
  assert.strictEqual(payNowText({ ...o, payment: { method: 'cod', status: 'pending' } }, 'en'), '');
});
