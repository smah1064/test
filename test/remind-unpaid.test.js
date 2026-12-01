'use strict';

// #61 (the owner's choice C, point 4): one reminder email a few hours before an unpaid order's hold ends: 6 hours with
// the 24-hour hold; once per order; not before that, not once part has arrived, not for a customer without an email.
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
let app;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-remind-'));
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false, prepayOnly: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const token = (await (await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  const r = await fetch(`${base}/api/admin/pay-settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ wallet: '01012345678', instapay: 'ebda3@instapay', holdHours: 24 }) });
  assert.ok(r.ok, await r.text());
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function transferOrder(email) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52) });
  await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'منى', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9', ...(email ? { email } : {}) }, designIds: [r.id], expectedTotal: q.total, payWith: 'instapay' });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const setDue = (id, hours) => app.locals.store.mutate(() => { app.locals.store.getOrder(id).payment.dueAt = new Date(Date.now() + hours * 3600e3).toISOString(); });

test('one reminder, 6 hours before the end; not earlier, not twice, not without an email, not once part has arrived', async () => {
  const a = await transferOrder('mona@example.test');
  const noMail = await transferOrder(null);
  const part = await transferOrder('sara@example.test');
  // 20 hours left: too early.
  setDue(a.id, 20);
  assert.deepStrictEqual(app.locals.remindUnpaid(), []);
  // 5 hours left: reminded once.
  for (const o of [a, noMail, part]) setDue(o.id, 5);
  app.locals.store.mutate(() => { const o = app.locals.store.getOrder(part.id); o.payment.received = [{ amount: 50, at: new Date().toISOString() }]; o.payment.status = 'partial'; });
  assert.deepStrictEqual(app.locals.remindUnpaid(), [a.number]);
  assert.ok(app.locals.store.getOrder(a.id).payment.remindedAt);
  assert.deepStrictEqual(app.locals.remindUnpaid(), [], 'once per order');
  assert.ok(!app.locals.store.getOrder(noMail.id).payment.remindedAt);
  assert.ok(!app.locals.store.getOrder(part.id).payment.remindedAt);
});
