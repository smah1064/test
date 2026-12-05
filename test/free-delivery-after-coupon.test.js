'use strict';

// Free delivery is decided on what the customer pays for the items AFTER the coupon's discount (owner's decision,
// 29 Nov 2026: #82). With delivery free from EGP 1,000: items of 1,250 with 30% off (875) pay delivery; a free-delivery
// coupon still makes it free; the order placed charges what the cart said. An automatic offer that would only bring
// delivery back (its discount smaller than the delivery) is not applied: it would make the order cost more.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const products = require('../src/products');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'Sara Ahmed', phone: '01012345678', governorate: 'giza', city: 'Dokki', address: '12 Tahrir St' };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-freeship-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner', limits: { designs: [OPEN], orders: [OPEN], couponTry: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await post('/api/admin/login', { password: 'secret-owner' })).json()).token;
  const r = await admin('/api/admin/delivery-prices', 'PUT', { flat: 75, freeOver: 1000, express: 100 });
  assert.strictEqual(r.status, 200, await r.clone().text());
});
test.after(() => {
  server.close();
  products.setDeliveryProvider(null);
  fs.rmSync(dataDir, { recursive: true, force: true });
});
function post(url, body) { return fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': 'en' }, body: JSON.stringify(body) }); }
function admin(url, method, body) { return fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': 'en' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mug() {
  const d = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of d.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${d.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body });
  }
  await fetch(`${base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } });
  return d.id;
}
const mugs = async (n) => { const ids = []; for (let i = 0; i < n; i += 1) ids.push(await mug()); return ids; };
const quote = async (ids, couponCode) => (await post('/api/cart/quote', { designIds: ids, ...(couponCode ? { couponCode } : {}) })).json();
async function coupon(body) {
  const r = await admin('/api/admin/coupons', 'POST', { type: 'percent', ...body });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}

test('a discount that takes the items under the free-delivery amount brings delivery back, in the cart and in the order', async () => {
  const ids = await mugs(5); // 5 × 250 = 1,250
  const plain = await quote(ids);
  assert.deepStrictEqual([plain.subtotal, plain.baseShipping, plain.total], [1250, 0, 1250], 'free from 1,000');
  await coupon({ code: 'THIRTY', value: 30 });
  const q = await quote(ids, 'THIRTY');
  assert.deepStrictEqual([q.discount, q.baseShipping, q.total], [375, 75, 1250 - 375 + 75], '875 for the items: delivery charged');
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: ids, couponCode: 'THIRTY', expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  assert.deepStrictEqual([order.discount, order.shipping, order.total], [375, 75, 950]);
});

test('a discount that keeps the items over the amount: still free; a free-delivery coupon: free whatever the total', async () => {
  const ids = await mugs(5);
  await coupon({ code: 'TEN', value: 10 }); // 1,125 left: still free
  const q = await quote(ids, 'TEN');
  assert.deepStrictEqual([q.discount, q.baseShipping, q.total], [125, 0, 1125]);
  await coupon({ code: 'SHIP', type: 'freeship' });
  const one = await mugs(1);
  const f = await quote(one, 'SHIP');
  assert.deepStrictEqual([f.coupon.freeShipping, f.baseShipping, f.total], [true, 0, 250]);
});

test('an automatic offer that would only bring delivery back is not applied (it would cost the customer more)', async () => {
  for (const c of (await (await admin('/api/admin/coupons', 'GET')).json()).coupons) if (c.active) await admin(`/api/admin/coupons/${c.id}`, 'PUT', { active: false });
  await coupon({ code: 'TINY', value: 2, auto: true }); // 2% of 1,000 = 20: under 1,000, delivery 75 back
  const ids = await mugs(4); // 1,000: free delivery
  const q = await quote(ids);
  assert.strictEqual(q.coupon, null, 'not applied');
  assert.deepStrictEqual([q.discount, q.baseShipping, q.total], [0, 0, 1000]);
  // On a smaller order (no free delivery anyway) it saves something and applies.
  const small = await quote(await mugs(1));
  assert.deepStrictEqual([small.coupon && small.coupon.code, small.discount, small.baseShipping], ['TINY', 5, 75]);
});

// QA #87: a typed coupon never makes the order dearer without a word. 4 mugs = 1,000 with free delivery; 4% off (40)
// takes the items to 960, delivery of 75 comes back: 1,035 instead of 1,000. Refused, with both totals; the cart keeps
// the code and asks again when the cart changes (not a wrong try). The order is refused the same way.
test('a typed coupon that would make the order cost more is refused, saying both totals; with more in the cart it applies', async () => {
  const ids = await mugs(4); // 1,000: free delivery
  await coupon({ code: 'FOUR4', value: 4 });
  const q = await quote(ids, 'FOUR4');
  assert.strictEqual(q.coupon, null, JSON.stringify(q.coupon));
  assert.deepStrictEqual([q.discount, q.baseShipping, q.total], [0, 0, 1000], 'as without the coupon');
  assert.match(q.couponError, /no longer free: you'd pay EGP\s1,035 instead of EGP\s1,000/);
  assert.strictEqual(q.couponRetry, true, 'kept, and tried again when the cart changes');
  const ar = await (await fetch(`${base}/api/cart/quote`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': 'ar' }, body: JSON.stringify({ designIds: ids, couponCode: 'FOUR4' }) })).json();
  assert.match(ar.couponError.replace(/[\u200e\u200f\u061c]/g, ''), /هتدفع ١٬٠٣٥\sج\.م\. بدل ١٬٠٠٠\sج\.م\./);
  // Ordering with it straight through the API: refused too (never charged the dearer total).
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: ids, couponCode: 'FOUR4', expectedTotal: 1035 });
  assert.strictEqual(o.status, 409);
  assert.strictEqual((await o.json()).code, 'couponCostsMore');
  // One more mug (1,250): 4% leaves 1,200, still free: applied.
  const more = [...ids, ...(await mugs(1))];
  const q2 = await quote(more, 'FOUR4');
  assert.deepStrictEqual([q2.coupon && q2.coupon.code, q2.discount, q2.baseShipping, q2.total], ['FOUR4', 50, 0, 1200]);
  // A coupon that takes off more than the delivery it brings back still applies (10% of 1,000: 900 + 75 = 975).
  await coupon({ code: 'TENPC', value: 10 });
  const q3 = await quote(ids, 'TENPC');
  assert.deepStrictEqual([q3.discount, q3.baseShipping, q3.total], [100, 75, 975]);
});
