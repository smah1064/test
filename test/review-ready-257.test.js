'use strict';

// #257 (owner, 4 Dec 2026): Review lists paid orders first and each card says paid or waiting for payment; a ready
// design ordered as it is reads «✓ تصميم جاهز» on the order page, never «وافقت عليها».
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const LIMITS = { designs: [OPEN], orders: [OPEN], reorder: [OPEN], accountSignup: [OPEN], accountLogin: [OPEN], accountLoginId: [OPEN] };
const CUSTOMER = { name: 'Mona Ali', phone: '01033334444', governorate: 'giza', city: 'Dokki', address: '5 Nile St', email: 'mona@example.com' };
let server;
let base;
let dataDir;

async function start() {
  const app = createApp({ ordersArrivePaid: true, prepayOnly: true, dataDir, adminPassword: 'secret-owner-pass', limits: LIMITS, cleanupEvery: 0, requireApproval: true });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  const tok = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  assert.strictEqual((await call('/api/admin/pay-settings', 'PUT', { wallet: '01012345678', instapay: 'shop@instapay', holdHours: 24 }, tok)).status, 200);
}
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-rv257-'));
  await start();
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function call(url, method = 'GET', body, token, headers = {}) {
  const r = await fetch(base + url, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, headers: r.headers };
}
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
async function makeDesign(headers = {}) {
  // (Past a print-check warning: the shop checks it in Review.)
  const res = await call('/api/designs', 'POST', { checksAccepted: true, productId: 'tshirt', color: 'black', size: 'M', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } }, null, headers);
  assert.strictEqual(res.status, 201, res.text);
  const { id, uploadToken, files } = res.json;
  for (const name of files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(3600, 4800) : await png(60, 72);
    const up = await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body });
    assert.strictEqual(up.status, 204);
  }
  const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
  assert.strictEqual(done.status, 200);
  return id;
}
async function placeOrder(headers = {}, customer = CUSTOMER) {
  const ids = [await makeDesign(headers), await makeDesign(headers)];
  const q = (await call('/api/cart/quote', 'POST', { designIds: ids })).json;
  const approvals = {};
  for (const id of ids) approvals[id] = { proofHash: (await call(`/api/designs/${id}/proof`)).json.proofHash };
  const o = await call('/api/orders', 'POST', { customer, approvals, designIds: ids, expectedTotal: q.total, orderKey: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, payWith: 'transfer' }, null, headers);
  assert.strictEqual(o.status, 201, o.text);
  return o.json;
}
const admin = async () => (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;

test('a ready design ordered as it is: its approval says "ready", not a proof the customer approved', async () => {
  const lib = (await call('/api/library?for=editor')).json;
  const pick = lib.designs.find((d) => d && d.id && !d.licensed && (!d.productId || d.productId === 'tshirt'));
  assert.ok(pick, 'a ready design');
  const made = await call('/api/designs', 'POST', { productId: 'tshirt', color: 'black', size: 'M', sides: { front: { editor: { library: pick.id, objects: [{ type: 'i-text', text: 'hi' }] } } } });
  assert.strictEqual(made.status, 201, made.text);
  for (const name of made.json.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(3600, 4800) : await png(60, 72);
    await fetch(`${base}/api/designs/${made.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': made.json.uploadToken }, body });
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${made.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': made.json.uploadToken } })).status, 200);
  const q = (await call('/api/cart/quote', 'POST', { designIds: [made.json.id] })).json;
  const o = await call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [made.json.id], expectedTotal: q.total, orderKey: `cart-${Date.now()}`, payWith: 'transfer' });
  assert.strictEqual(o.status, 201, o.text);
  const seen = await call(`/api/orders/${o.json.id}?k=${o.json.key}`);
  assert.strictEqual(seen.status, 200, seen.text);
  assert.strictEqual(seen.json.items[0].approval.via, 'ready');
  // Its own design (the customer's): approved at checkout as before.
  const own = await placeOrder();
  const ownSeen = await call(`/api/orders/${own.id}?k=${own.key}`);
  assert.notStrictEqual(ownSeen.json.items[0].approval && ownSeen.json.items[0].approval.via, 'ready');
  // The order page's words.
  const html = fs.readFileSync(path.join(__dirname, '..', 'public/order.html'), 'utf8');
  assert.match(html, /a\.via === 'ready' \? t\('item\.readyDesign'\)/);
});

test('Review: each card says paid or waiting; paid first in the client, oldest first inside', async () => {
  const token = await admin();
  const r = await call('/api/admin/review', 'GET', undefined, token);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.items.length > 0);
  for (const it of r.json.items) assert.strictEqual(typeof it.paid, 'boolean', it.orderNumber);
  const js = fs.readFileSync(path.join(__dirname, '..', 'public/js/admin.js'), 'utf8');
  assert.match(js, /\.sort\(\(a, b\) => \(b\.paid === false \? 0 : 1\) - \(a\.paid === false \? 0 : 1\)\)/);
  assert.match(js, /dpay\.pill\.paid' : 'dpay\.pill\.waiting'/);
});
