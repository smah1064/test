'use strict';
// Get help's own limits (QA #78): a report with its 4 photos, then a note or two, never uses up the "place an order"
// limit (5 in 10 minutes), so the customer is not told "Too many tries" and can still order again. A fifth photo says
// "Up to 4 photos for a report." with the number (QA #79: the key was shadowed by the product photos' «{max}»).
// The server runs with the shop's real limits here (no test override for orders or problems).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' };
let server;
let base;
let dataDir;
let owner;
const call = async (url, method = 'GET', body, headers = {}) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-help-limits-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function order() {
  const d = await call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
  for (const name of d.json.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${d.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.json.uploadToken }, body });
  }
  await fetch(`${base}/api/designs/${d.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.json.uploadToken } });
  const q = await call('/api/cart/quote', 'POST', { designIds: [d.json.id] });
  return call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.json.id], expectedTotal: q.json.total });
}

test('a report with 4 photos, a fifth refused with its number, then notes, then a new order: nothing says "too many tries"', async () => {
  const placed = await order();
  assert.strictEqual(placed.status, 201, placed.text);
  const o = placed.json;
  const mine = { 'x-order-key': o.key };
  // Made at a printer, back and checked: an order ships once every piece is done (#245).
  for (const it of o.items) assert.strictEqual((await madeOutside((url, method, body) => call(url, method, body, { Authorization: `Bearer ${owner}` }), it.id)).status, 200);
  const d = await call(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', delivered: true }, { Authorization: `Bearer ${owner}` });
  assert.strictEqual(d.status, 200, d.text);
  const r = await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'print', note: 'Darker than on the screen' }, mine);
  assert.strictEqual(r.status, 201, r.text);
  const pid = r.json.problemId;
  for (let i = 0; i < 4; i += 1) {
    const ph = await call(`/api/orders/${o.id}/problems/${pid}/photos`, 'POST', await png(400, 300), { ...mine, 'Content-Type': 'image/png' });
    assert.strictEqual(ph.status, 200, ph.text);
  }
  for (const lang of ['en', 'ar']) {
    const fifth = await call(`/api/orders/${o.id}/problems/${pid}/photos`, 'POST', await png(80, 60), { ...mine, 'Content-Type': 'image/png', 'x-lang': lang });
    assert.strictEqual(fifth.status, 429);
    assert.strictEqual(fifth.json.error, lang === 'en' ? 'Up to 4 photos for a report.' : 'لحد ٤ صور للبلاغ.');
  }
  for (const text of ['Also the colour is off', 'And the handle has a scratch']) {
    const n = await call(`/api/orders/${o.id}/problems/${pid}/notes`, 'POST', { text }, mine);
    assert.strictEqual(n.status, 200, n.text);
  }
  // Ordering again is not blocked by the report.
  const again = await order();
  assert.strictEqual(again.status, 201, again.text);
});
