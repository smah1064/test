'use strict';

// Keeping an order's items together (owner's design, 28 Nov: QA #42): an order of several items takes the lowest free
// shelf with its first finished item and keeps it until it ships; a single-item order never takes one; a cancelled
// order keeps its shelf until it is emptied; the number of shelves is a setting; when all are taken the order waits
// and gets the next one freed. A job at a printing house is "away", then "back" and checked before it is finished.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let owner;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-shelves-'));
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
const admin = (method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const CUSTOMER = { name: 'منى', phone: '01098765432', governorate: 'cairo', city: 'نصر', address: '1 شارع' };

async function design() {
  const c = await (await post('/api/designs', { productId: 'tote', color: 'natural', size: 'one', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 60);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  return (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
}
async function order(n) {
  const ds = [];
  for (let i = 0; i < n; i += 1) ds.push((await design()).id);
  const q = await (await post('/api/cart/quote', { designIds: ds })).json();
  const r = await post('/api/orders', { customer: CUSTOMER, designIds: ds, expectedTotal: q.total });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const move = async (itemId, status) => {
  const r = await admin('PATCH', `/api/admin/items/${itemId}`, { status });
  assert.strictEqual(r.status, 200, await r.clone().text());
  return r.json();
};
/** Made at a printer, back and checked «سليمة ✓» (no printing in house, #240): the PATCH's answer. */
const done = async (itemId) => {
  const r = await madeOutside(admin2, itemId);
  assert.strictEqual(r.status, 200, r.text);
  return r.json;
};
const admin2 = (url, method, body) => admin(method, url, body);
const queue = async () => (await admin('GET', '/api/admin/queue')).json();
const gatherOf = (q, o) => q.gather.find((g) => g.orderId === o.id);

test('several items: the lowest free shelf with the first finished item, the same for the rest, freed on shipping', async () => {
  const a = await order(3);
  const b = await order(2);
  const one = await order(1);
  const fa = await done(a.items[0].id);
  assert.deepStrictEqual(fa.finished, { shelf: 1, done: 1, of: 3, complete: false, shelvesFull: false });
  const fb = await done(b.items[0].id);
  assert.strictEqual(fb.finished.shelf, 2, 'the next free number');
  assert.strictEqual((await done(a.items[1].id)).finished.shelf, 1, 'same shelf for the order');
  const f1 = await done(one.items[0].id);
  assert.strictEqual(f1.finished.shelf, null, 'a single item never takes a shelf');
  assert.strictEqual(f1.finished.complete, true);
  let q = await queue();
  const ga = gatherOf(q, a);
  assert.strictEqual(ga.complete, false);
  assert.strictEqual(ga.done, 2);
  assert.strictEqual(ga.shelf, 1);
  assert.strictEqual(ga.customer.phone, CUSTOMER.phone);
  assert.ok(gatherOf(q, one).complete, 'a single finished item is ready at once');
  assert.ok(q.waiting.find((i) => i.id === a.items[2].id).shelf === 1, 'every row says its order\'s shelf');
  assert.strictEqual(q.waiting.find((i) => i.id === a.items[2].id).done, 2);
  // The last item: complete; shipped: the shelf is free again and the next order takes it.
  assert.strictEqual((await done(a.items[2].id)).finished.complete, true);
  q = await queue();
  assert.strictEqual(q.gather[0].orderId === a.id || q.gather[0].orderId === one.id, true, 'complete orders first');
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${a.id}/shipment`, { shipped: true, courier: 'Bosta', trackingNumber: '123' })).status, 200);
  q = await queue();
  assert.ok(!gatherOf(q, a), 'shipped: gone from the list');
  const c = await order(2);
  assert.strictEqual((await done(c.items[0].id)).finished.shelf, 1, 'shelf 1 is free again');
  // A finished item undone, nothing else of the order finished: its shelf is free.
  await move(b.items[0].id, 'queued');
  const d = await order(2);
  assert.strictEqual((await done(d.items[0].id)).finished.shelf, 2);
});

test('a cancelled order keeps its shelf until someone empties it', async () => {
  const o = await order(2);
  const f = await done(o.items[0].id);
  const shelf = f.finished.shelf;
  assert.ok(shelf);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${o.id}/cancel`, { reason: 'customer asked' })).status, 200);
  let q = await queue();
  assert.deepStrictEqual(q.emptyShelves.find((x) => x.orderId === o.id), { orderId: o.id, orderNumber: o.number, shelf });
  assert.ok(!gatherOf(q, o));
  assert.strictEqual((await admin('POST', `/api/admin/orders/${o.id}/shelf-emptied`)).status, 200);
  q = await queue();
  assert.ok(!q.emptyShelves.some((x) => x.orderId === o.id));
});

test('the number of shelves is a setting; when all are taken the order waits and gets the next one freed', async () => {
  const q0 = await queue();
  const used = q0.shelves.used;
  assert.strictEqual(q0.shelves.count, 20);
  assert.strictEqual((await admin('PUT', '/api/admin/shelves', { count: 0 })).status, 400);
  const low = await admin('PUT', '/api/admin/shelves', { count: used + 1 });
  assert.strictEqual(low.status, 200, await low.clone().text());
  const x = await order(2);
  const y = await order(2);
  assert.ok((await done(x.items[0].id)).finished.shelf);
  const fy = await done(y.items[0].id);
  assert.strictEqual(fy.finished.shelf, null);
  assert.strictEqual(fy.finished.shelvesFull, true, 'said at once');
  let q = await queue();
  assert.strictEqual(q.shelves.full, true);
  assert.strictEqual(q.shelves.wanting, 1);
  // x ships: y takes its shelf.
  await done(x.items[1].id);
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${x.id}/shipment`, { shipped: true })).status, 200);
  q = await queue();
  assert.ok(gatherOf(q, y).shelf, 'given the freed shelf');
  assert.strictEqual(q.shelves.wanting, 0);
  assert.strictEqual((await admin('PUT', '/api/admin/shelves', { count: 1 })).status, used + 1 > 1 ? 409 : 200);
  assert.strictEqual((await admin('PUT', '/api/admin/shelves', { count: 20 })).status, 200);
});

test('a printing house: away when sent, "back" to be checked, finished or made again', async () => {
  const h = await (await admin('POST', '/api/admin/houses', { name: 'Al-Nour', whatsapp: '01011112222' })).json();
  const o = await order(2);
  const it = o.items[0];
  const sent = await admin('POST', `/api/admin/items/${it.id}/send`, { houseId: h.id, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['png'] });
  assert.strictEqual(sent.status, 200, await sent.clone().text());
  // (Sent = being made: «عند المطابع والورش», not «مستني يتبعت».)
  let q = await queue();
  let row = q.printing.find((i) => i.id === it.id);
  assert.ok(!q.waiting.some((i) => i.id === it.id));
  assert.strictEqual(row.status, 'printing');
  assert.strictEqual(row.house.state, 'away');
  assert.strictEqual(row.house.houseName, 'Al-Nour');
  assert.strictEqual((await (await admin('PATCH', `/api/admin/items/${it.id}`, { status: 'printed' })).json()).code, 'backFirst', 'not done before it is back');
  const back = await admin('POST', `/api/admin/items/${it.id}/house-back`);
  assert.strictEqual(back.status, 200);
  assert.strictEqual((await back.json()).house.state, 'back');
  q = await queue();
  assert.ok(q.back.some((i) => i.id === it.id) && !q.printing.some((i) => i.id === it.id), '«رجعت ومستنية الفحص»');
  assert.strictEqual((await admin('POST', `/api/admin/items/${it.id}/house-back`)).status, 409, 'once');
  // "Problem: redo it": a reason is needed; then back to the queue, no longer at the house, the reason and house kept (QA #66).
  const none = await admin('PATCH', `/api/admin/items/${it.id}`, { status: 'queued' });
  assert.strictEqual(none.status, 400);
  assert.strictEqual((await none.json()).code, 'redoReason');
  const redo = await admin('PATCH', `/api/admin/items/${it.id}`, { status: 'queued', redoReason: 'faded on the left side' });
  assert.strictEqual(redo.status, 200, await redo.clone().text());
  row = (await queue()).waiting.find((i) => i.id === it.id);
  assert.strictEqual(row.house, null);
  assert.deepStrictEqual({ house: row.redo.houseName, reason: row.redo.reason, pays: row.redo.pays }, { house: 'Al-Nour', reason: 'faded on the left side', pays: 'house' });
  // To be sent again (its first trip doesn't count): not started nor done before.
  assert.strictEqual((await (await admin('PATCH', `/api/admin/items/${it.id}`, { status: 'printing' })).json()).code, 'sendFirst');
  assert.strictEqual((await (await admin('PATCH', `/api/admin/items/${it.id}`, { status: 'printed' })).json()).code, 'backFirst');
  const log = await (await admin('GET', '/api/admin/activity')).json();
  assert.ok(JSON.stringify(log).includes('faded on the left side'), 'in the activity log');
  // Finished later: the redo mark goes.
  await done(it.id);
  assert.strictEqual((await queue()).gather.find((g) => g.orderId === o.id).items.find((x) => x.id === it.id).status, 'printed');
});
