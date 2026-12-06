'use strict';

// QA #16 (owner's decision, 28 Nov): the owner sets what customers pay for delivery in the dashboard (Accounts):
// the flat fee, the order value from which it is free and the express fee. A team member's change waits for an
// owner; the shop uses the new prices at once.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const products = require('../src/products');
const roles = require('../src/roles');

let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-dlvp-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  products.setDeliveryProvider(null);
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const call = async (method, url, body, token) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });

test('the owner changes the delivery prices; the shop and the prices sent to the pages follow at once', async () => {
  const { token } = await (await call('POST', '/api/admin/login', { password: 'secret' })).json();
  const before = await (await call('GET', '/api/admin/delivery-prices', undefined, token)).json();
  assert.deepStrictEqual(before.prices, { flat: products.SHIPPING_FLAT, freeOver: products.FREE_SHIPPING_OVER, express: products.expressFee() });
  assert.strictEqual((await call('GET', '/api/admin/delivery-prices')).status, 401);
  // Refused: a negative fee, text, too large.
  for (const bad of [{ flat: -1, freeOver: 1500, express: 100 }, { flat: 'x', freeOver: 1500, express: 100 }, { flat: 75, freeOver: 1500, express: 5000 }]) {
    assert.strictEqual((await call('PUT', '/api/admin/delivery-prices', bad, token)).status, 400, JSON.stringify(bad));
  }
  const r = await call('PUT', '/api/admin/delivery-prices', { flat: 60, freeOver: 1000, express: 120 }, token);
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.deepStrictEqual((await r.json()).prices, { flat: 60, freeOver: 1000, express: 120 });
  assert.strictEqual(products.shippingFor(999), 60);
  assert.strictEqual(products.shippingFor(1000), 0);
  assert.strictEqual(products.deliveryFor('express').fee, 120);
  const shop = await (await call('GET', '/api/products')).json();
  assert.deepStrictEqual([shop.pricing.shipping, shop.pricing.freeShippingOver, shop.delivery.expressFee], [60, 1000, 120]);
  // Saved: a restarted app (the same data folder) keeps them.
  const again = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false });
  assert.ok(again);
  assert.strictEqual(products.shippingFor(10), 60);
});

test('a team member\'s change waits for an owner (roles), and it is in the activity log', () => {
  const route = roles.ROUTES ? roles.ROUTES['PUT /api/admin/delivery-prices'] : null;
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'roles.js'), 'utf8');
  assert.match(src, /'PUT \/api\/admin\/delivery-prices': \{ perm: 'costs\.edit', approve: true, label: L\('Delivery prices for customers', 'أسعار التوصيل للعملاء'\) \}/);
  if (route) assert.strictEqual(route.approve, true);
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  assert.match(app, /'PUT \/api\/admin\/delivery-prices': \(req\) => \{/, 'checked before it is kept for an owner');
  assert.match(app, /res\.locals\.summary = enAr\(`Delivery prices: /);
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
  for (const id of ['dlvp-flat', 'dlvp-free', 'dlvp-express', 'dlvp-save']) assert.match(html, new RegExp(`id="${id}"`));
});
