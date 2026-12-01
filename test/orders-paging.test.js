'use strict';

// All orders a page at a time (QA #34): the dashboard sends its filters and gets one page, with the chips' counts, the
// number found and the lists' choices, worked out on the server by the dashboard's own filter file; ?ids= gives only
// the orders asked for; with neither, every order as before.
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
let owner;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-paging-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const get = async (url) => { const r = await fetch(base + url, { headers: { Authorization: `Bearer ${owner}` } }); assert.strictEqual(r.status, 200, await r.clone().text()); return r.json(); };

async function order(name, gov) {
  const c = await (await post('/api/designs', { productId: 'tote', color: 'natural', size: 'one', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const f of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    await fetch(`${base}/api/designs/${c.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(1200, 1200) : await png(60, 60) });
  }
  await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [c.id] })).json();
  const r = await post('/api/orders', { customer: { name, phone: '01098765432', governorate: gov, city: 'X', address: '1 Street' }, designIds: [c.id], expectedTotal: q.total });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const view = (f) => `/api/admin/orders?view=${encodeURIComponent(JSON.stringify(f))}`;

test('one page for the filters, with the numbers the controls show', async () => {
  const made = [];
  for (let i = 0; i < 55; i += 1) made.push(await order(i % 2 ? 'Mona Adel' : 'Karim Sami', i % 3 ? 'cairo' : 'giza'));
  await fetch(`${base}/api/admin/orders/${made[0].id}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner}` }, body: JSON.stringify({ reason: 'test' }) });
  const all = await get('/api/admin/orders');
  assert.strictEqual(all.orders.length, 55, 'no filters asked: every order, as before');
  const p1 = await get(view({}));
  assert.strictEqual(p1.orders.length, 50, 'the first 50');
  assert.strictEqual(p1.view.allOrders, 55);
  assert.strictEqual(p1.view.matching, 55);
  assert.strictEqual(p1.view.counts.cancelled, 1);
  assert.strictEqual(p1.orders[0].number, made[54].number, 'newest first');
  const p2 = await get(view({ limit: 100 }));
  assert.strictEqual(p2.orders.length, 55, '"Show more"');
  // The search and the chips, on the server.
  const mona = await get(view({ q: 'mona' }));
  assert.strictEqual(mona.view.matching, 27);
  assert.ok(mona.orders.every((o) => o.customer.name === 'Mona Adel'));
  const byNo = await get(view({ q: made[3].number }));
  assert.strictEqual(byNo.orders[0].id, made[3].id, 'the order with that number first');
  const giza = await get(view({ gov: 'giza' }));
  assert.strictEqual(giza.view.matching, 19);
  const cancelled = await get(view({ chip: 'cancelled' }));
  assert.deepStrictEqual(cancelled.orders.map((o) => o.id), [made[0].id]);
  // The lists' choices in both languages.
  assert.ok(p1.view.choices.en.gov.some((x) => x.value === 'giza' && x.label === 'Giza'));
  assert.ok(p1.view.choices.ar.gov.some((x) => x.value === 'giza' && x.label === 'الجيزة'));
  assert.ok(p1.view.choices.en.product.some((x) => x.value === 'tote'));
  // A broken view: the defaults.
  assert.strictEqual((await get('/api/admin/orders?view=%7Bnope')).orders.length, 50);
  // Only some orders.
  const some = await get(`/api/admin/orders?ids=${made[1].id},${made[2].id}`);
  assert.deepStrictEqual(some.orders.map((o) => o.id).sort(), [made[1].id, made[2].id].sort());
});
