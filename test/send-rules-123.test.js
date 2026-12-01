'use strict';

// #123 (approved by the owner): a job still to be made goes to a printer or workshop with an agreed day, today or later
// (2.2, 2.4); a names list isn't split into parts until each part has its own names (#119); Today counts the jobs whose
// agreed day is after the customer's and the samples waiting for our check (1.1, 1.2).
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
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-send-123-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function admin(url, method = 'GET', body) {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': 'ar' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52) });
  await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'ليلى', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('a job still to be made needs its agreed day, today or later', async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  const order = await mugOrder();
  const url = `/api/admin/items/${order.items[0].id}/send`;
  const send = (extra) => admin(url, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], ...extra });
  let r = await send({});
  assert.strictEqual(r.status, 400);
  assert.match(r.json.error, /اختار اليوم اللي المطبعة أو الورشة اتفقت/);
  r = await send({ due: day(-1) });
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.json.error, 'المعاد لازم يكون النهارده أو بعده.');
  r = await send({ due: day(0) });
  assert.strictEqual(r.status, 200, r.text);
  // (Moving the agreed day later on is a correction, and stays possible: the job is then late.)
  assert.strictEqual((await admin(`/api/admin/items/${order.items[0].id}/house-plan`, 'POST', { due: day(-2) })).status, 200);
});

test('Today: jobs out for a day after the customer\'s, and samples waiting for our check', async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355' })).json;
  const before = (await admin('/api/admin/today')).json.counts;
  const order = await mugOrder();
  const by = order.delivery.by.slice(0, 10);
  const after = new Date(Date.parse(`${by}T12:00:00Z`) + 2 * 864e5).toISOString().slice(0, 10);
  assert.strictEqual((await admin(`/api/admin/items/${order.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: after, needsSample: true })).status, 200);
  let c = (await admin('/api/admin/today')).json.counts;
  assert.strictEqual(c.houseAfterCustomer, before.houseAfterCustomer + 1);
  assert.strictEqual(c.sampleArrived, before.sampleArrived);
  // A photo of the first piece comes: waiting for our check.
  const photo = await sharp({ create: { width: 400, height: 300, channels: 3, background: { r: 10, g: 120, b: 200 } } }).jpeg().toBuffer();
  const up = await fetch(`${base}/api/admin/items/${order.items[0].id}/house-sample`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${token}` }, body: photo });
  assert.ok(up.ok, await up.clone().text());
  c = (await admin('/api/admin/today')).json.counts;
  assert.strictEqual(c.sampleArrived, before.sampleArrived + 1);
  // Checked fine: not waiting any more.
  assert.strictEqual((await admin(`/api/admin/items/${order.items[0].id}/house-sample-check`, 'POST', { ok: true })).status, 200);
  assert.strictEqual((await admin('/api/admin/today')).json.counts.sampleArrived, before.sampleArrived);
});

test('a names list split into parts: each part has its own rows, in order (#119, Management 1 Dec)', () => {
  const plans = require('../src/plans');
  const item = { merge: { count: 5 }, sides: [{ id: 'front' }], process: 'paper' };
  const plan = plans.cleanPlan(item, { parts: [{ lines: [{ key: 0, qty: 3 }] }, { lines: [{ key: 0, qty: 2 }] }], steps: [{ process: 'paper', sides: ['front'] }, { process: 'uv', sides: ['front'] }] }, 5);
  assert.strictEqual(plan.jobs.length, 4);
  assert.deepStrictEqual(plans.partRows(plan, 'A'), { from: 0, to: 3 });
  assert.deepStrictEqual(plans.partRows(plan, 'B'), { from: 3, to: 5 });
  // Not split: the whole list (no rows).
  const whole = plans.cleanPlan(item, { parts: [{ lines: [{ key: 0, qty: 5 }] }], steps: [{ process: 'paper', sides: ['front'] }] }, 5);
  assert.strictEqual(plans.partRows(whole, 'A'), null);
});
