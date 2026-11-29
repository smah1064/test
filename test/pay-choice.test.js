'use strict';

// Both, while testing (owner, 29 Nov: "switch it on to test it myself, and keep the cash on delivery as well"): with
// payChoice on, checkout offers cash on delivery or paying in advance by transfer once the shop's transfer details are
// saved. The shop's wording stays as for cash on delivery; an order paid by transfer gets the paying-in-advance wording
// on its own page. Off (the default for tests), nothing changes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { PAY_CHOICE, PREPAY_ONLY } = require('../src/payment-wording');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'منى', phone: '01012345678', governorate: 'cairo', city: 'نصر', address: '1 شارع' };
async function shop(options, { details = true } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-paychoice-'));
  const app = createApp({ dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, ...options });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (url, method = 'GET', body, headers = {}) => {
    const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
    return { status: r.status, json, text };
  };
  if (details) {
    const token = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
    assert.strictEqual((await call('/api/admin/pay-settings', 'PUT', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 48 }, { Authorization: `Bearer ${token}` })).status, 200);
  }
  const order = async (extra) => {
    const d = await call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
    for (const name of d.json.files) {
      const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
      await fetch(`${base}/api/designs/${d.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.json.uploadToken }, body });
    }
    await fetch(`${base}/api/designs/${d.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.json.uploadToken } });
    const q = await call('/api/cart/quote', 'POST', { designIds: [d.json.id] });
    return call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.json.id], expectedTotal: q.json.total, ...extra });
  };
  return { call, order, async close() { server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); } };
}

test('the live server offers both (cash on delivery stays; prepayment-only stays off until launch)', () => {
  assert.strictEqual(PAY_CHOICE, true);
  assert.strictEqual(PREPAY_ONLY, false);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), /payChoice: PAY_CHOICE/);
});

test('both: cash on delivery as before, or paid in advance by transfer for whoever chooses it', async () => {
  const s = await shop({ payChoice: true });
  try {
    assert.deepStrictEqual((await s.call('/api/products')).json.payment, { prepayOnly: false, choice: true, transfer: true, online: false });
    const plain = await s.order({});
    assert.strictEqual(plain.status, 201, plain.text);
    assert.deepStrictEqual(plain.json.payment, { method: 'cod', status: 'pending' }, 'nothing chosen: cash on delivery');
    assert.deepStrictEqual(plain.json.shop.payment, { prepayOnly: false });
    const cod = await s.order({ payWith: 'cod' });
    assert.deepStrictEqual(cod.json.payment, { method: 'cod', status: 'pending' });
    const tr = await s.order({ payWith: 'transfer' });
    assert.strictEqual(tr.status, 201, tr.text);
    assert.deepStrictEqual([tr.json.payment.method, tr.json.payment.status, tr.json.payment.payTo], ['transfer', 'awaiting', '01012345678']);
    assert.deepStrictEqual(tr.json.payment.payToAll, { wallet: '01012345678', instapay: 'shop@instapay' });
    assert.deepStrictEqual(tr.json.shop.payment, { prepayOnly: true }, 'its own page talks about paying in advance');
    const again = await s.call(`/api/orders/${tr.json.id}`, 'GET', undefined, { 'x-order-key': tr.json.key });
    assert.deepStrictEqual(again.json.shop.payment, { prepayOnly: true });
    assert.strictEqual((await s.call('/guarantee', 'GET', undefined, { Accept: 'text/html' })).status, 200, 'the guarantee its page links to is there');
  } finally {
    await s.close();
  }
});

test('both, with no transfer details saved: checkout offers cash on delivery only, and a transfer is refused', async () => {
  const s = await shop({ payChoice: true }, { details: false });
  try {
    assert.deepStrictEqual((await s.call('/api/products')).json.payment, { prepayOnly: false, choice: true, transfer: false, online: false });
    assert.strictEqual((await s.order({ payWith: 'transfer' })).status, 409);
    assert.strictEqual((await s.order({})).status, 201);
  } finally {
    await s.close();
  }
});

test('off (the default for tests): a way to pay sent is ignored, every order is cash on delivery', async () => {
  const s = await shop({});
  try {
    assert.deepStrictEqual((await s.call('/api/products')).json.payment, { prepayOnly: false });
    assert.deepStrictEqual((await s.order({ payWith: 'transfer' })).json.payment, { method: 'cod', status: 'pending' });
  } finally {
    await s.close();
  }
});
