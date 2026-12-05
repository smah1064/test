'use strict';

// QA 28 Nov: a coupon refused only because the cart is under its minimum stayed refused after the cart reached the
// minimum (the cart dropped the code and kept the old message). The shop now says such a refusal can change with the
// cart (couponRetry), the cart keeps the code and asks again, and it is not counted as a wrong try.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-coupon-retry-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, captcha: null, limits: { couponTry: [{ max: 3, ms: 60000 }] } });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const call = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'x-lang': 'en', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });

test('a coupon under its minimum: refused with couponRetry, applied once the cart reaches it, never a wrong try', async () => {
  const login = await (await call('POST', '/api/admin/login', { password: 'secret' })).json();
  const auth = { Authorization: 'Bearer ' + login.token };
  assert.strictEqual((await call('POST', '/api/admin/coupons', { code: 'MIN300', type: 'fixed', value: 50, minOrder: 300 }, auth)).status, 201);
  const glass = await (await call('POST', '/api/blanks', { productId: 'glasstaper', qty: 1 })).json();
  const key = { 'x-design-key': glass.designKey };
  // Under the minimum, asked more often than the limit on wrong tries allows: still answered, with the reason.
  for (let i = 0; i < 5; i++) {
    const q = await call('POST', '/api/cart/quote', { designIds: [glass.id], couponCode: 'min300' });
    assert.strictEqual(q.status, 200, `try ${i + 1}`);
    const body = await q.json();
    assert.match(body.couponError, /at least/);
    assert.strictEqual(body.couponRetry, true);
    assert.strictEqual(body.discount, 0);
  }
  // Three glasses: over the minimum, the same code is taken.
  assert.strictEqual((await call('POST', `/api/designs/${glass.id}/quantity`, { qty: 3 }, key)).status, 200);
  const ok = await (await call('POST', '/api/cart/quote', { designIds: [glass.id], couponCode: 'min300' })).json();
  assert.strictEqual(ok.couponError, null);
  assert.strictEqual(ok.discount, 50);
  assert.strictEqual(ok.couponRetry, undefined);
  // A code that does not exist is a wrong try, with no couponRetry.
  const bad = await (await call('POST', '/api/cart/quote', { designIds: [glass.id], couponCode: 'NOPE99' })).json();
  assert.ok(bad.couponError);
  assert.strictEqual(bad.couponRetry, undefined);
});

test('the cart keeps a code the shop says can work later', () => {
  const cart = fs.readFileSync(path.join(__dirname, '../public/cart.html'), 'utf8');
  assert.match(cart, /quote\.couponError && !quote\.couponBeaten && !quote\.couponRetry\) \{\s*couponNote = /);
});
