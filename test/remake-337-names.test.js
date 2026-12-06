'use strict';

// #337 R2 (Management, 5 Dec 2026): her names list for «أنهي أسماء فيها المشكلة؟» (with her order's key) and for the
// dashboard's remake step: every row, in order, with its name; also once the item is shipped (the plan grid's names stop
// then). Nobody without the order's key reads them.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'شركة النيل', phone: '01055556677', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const ROWS = [['Ahmed Samir'], ['منى علي'], ['Sara Hassan'], ['كريم عادل'], ['Laila Mahmoud']];
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-names-337-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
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
  try { json = JSON.parse(text); } catch (e) { /* a file */ }
  return { status: r.status, json, text };
}
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const solid = (w, h, rgba) => sharp({ create: { width: w, height: h, channels: 4, background: rgba } }).png().toBuffer();

test('her names list: every row with her key, none without; the dashboard reads them all, also once shipped', { timeout: 120000 }, async () => {
  const W = 1098;
  const H = 648;
  const BOX = { x: 100, y: 200, w: 700, h: 150 };
  const res = await post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows: ROWS, sides: { front: { box: BOX } } } });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const { id, uploadToken, files } = await res.json();
  const print = await solid(W, H, { r: 250, g: 240, b: 220, alpha: 1 });
  const pics = await Promise.all(ROWS.map((_, i) => solid(BOX.w, BOX.h, { r: 40 * i, g: 20, b: 120, alpha: 1 })));
  for (const name of files) {
    let body = await solid(60, 36, { r: 255, g: 255, b: 255, alpha: 1 });
    if (name === 'front-print.png' || name === 'front-merge-base.png') body = print;
    if (name === 'front-merge.bin') body = Buffer.concat(pics);
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    assert.strictEqual((await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body })).status, 204, name);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  const itemId = order.items[0].id;
  const url = `/api/orders/${order.id}/items/${itemId}/names`;
  // Without her key: refused; with it: every row, in order, with its index and name.
  assert.notStrictEqual((await fetch(base + url)).status, 200);
  let r = await fetch(base + url, { headers: { 'x-order-key': order.key } });
  assert.strictEqual(r.status, 200, await r.clone().text());
  const mine = await r.json();
  assert.strictEqual(mine.count, 5);
  assert.deepStrictEqual(mine.rows.map((x) => [x.i, x.name]), ROWS.map((x, i) => [i, x[0]]));
  assert.deepStrictEqual(mine.rows[1].cells, ['منى علي']);
  // Another item of hers that has no list: not found.
  assert.strictEqual((await fetch(`${base}/api/orders/${order.id}/items/nope/names`, { headers: { 'x-order-key': order.key } })).status, 404);

  // The dashboard: all the names, also once shipped (the plan grid's `mergeNames` stops then).
  const house = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور ٣٣٧', whatsapp: '01112229944' })).json;
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['merge-pdf'], due: day(3) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-back`, 'POST', {})).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  assert.strictEqual((await admin(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T9', shipped: true })).status, 200);
  const it = (await admin('/api/admin/orders')).json.orders.find((x) => x.id === order.id).items[0];
  assert.strictEqual(it.mergeNames, undefined, "the grid's names stop once shipped");
  r = await admin(`/api/admin/items/${itemId}/names`);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.rows.map((x) => x.name), ROWS.map((x) => x[0]));
  assert.strictEqual((await admin('/api/admin/items/nope/names')).status, 404);
});
