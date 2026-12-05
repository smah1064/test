'use strict';

// QA #9 (owner's decision, 28 Nov): cancel an order not shipped yet (with a reason), record a refund on a paid order,
// and keep short notes for the team only.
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
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cancel-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, auth) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify(body) });
const admin = (method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const CUSTOMER = { name: 'منى', phone: '01012345678', governorate: 'cairo', city: 'نصر', address: '1 شارع' };

async function placeOrder() {
  const res = await post('/api/designs', { productId: 'bizcards', color: 'gloss', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Mona' }] } } } });
  const c = await res.json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1110, 698) : await png(60, 40);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const adminOrder = async (id) => (await (await admin('GET', '/api/admin/orders')).json()).orders.find((o) => o.id === id);

test('cancel: only before shipping, with a reason; the jobs leave the queue, the customer sees it, Accounts leaves it out', async () => {
  const order = await placeOrder();
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/cancel`, { reason: '' })).status, 400, 'a reason is needed');
  const r = await admin('POST', `/api/admin/orders/${order.id}/cancel`, { reason: 'Customer changed their mind' });
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.strictEqual((await r.json()).status, 'cancelled');
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/cancel`, { reason: 'again' })).status, 409);
  const q = await (await admin('GET', '/api/admin/queue')).json();
  assert.ok(![...q.waiting, ...q.printing, ...q.toShip].some((i) => i.orderId === order.id), 'not in the queue');
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${order.id}/shipment`, { shipped: true })).status, 409, 'not shipped');
  const own = await (await fetch(`${base}/api/orders/${order.id}?k=${order.key}`)).json();
  assert.strictEqual(own.status, 'cancelled');
  assert.ok(own.cancelled && own.cancelled.at && !own.cancelled.reason, 'the customer sees it, not the reason');
  const listed = await adminOrder(order.id);
  assert.strictEqual(listed.cancelled.reason, 'Customer changed their mind');
  const acc = await (await admin('GET', '/api/admin/accounts')).json();
  assert.ok(!acc.orders.some((o) => o.id === order.id), 'no sale');
  assert.ok(acc.totals.cancelled >= 1);
  // Brought back (an owner's): in the queue again.
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/uncancel`, {})).status, 200);
  const q2 = await (await admin('GET', '/api/admin/queue')).json();
  assert.ok(q2.waiting.some((i) => i.orderId === order.id));
  // A shipped order can't be cancelled. (Made at a printer and checked first: it ships once every piece is done, #245.)
  for (const it of order.items) assert.strictEqual((await madeOutside((url, method, body) => admin(method, url, body), it.id)).status, 200);
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${order.id}/shipment`, { shipped: true })).status, 200);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/cancel`, { reason: 'late' })).status, 409);
});

test('refund: only on a paid order, up to what is left; Accounts takes it off; the customer sees it', async () => {
  const order = await placeOrder();
  // (Tests: placed without a way to pay, it arrives paid; back to not paid first.)
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${order.id}/payment`, { status: 'pending' })).status, 200);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 10 })).status, 409, 'not paid yet');
  assert.strictEqual((await admin('PATCH', `/api/admin/orders/${order.id}/payment`, { status: 'paid' })).status, 200);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 0 })).status, 400);
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: order.total + 1 })).status, 400);
  const r = await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: 50, note: 'InstaPay back' });
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.strictEqual((await r.json()).refunded, 50);
  const left = await (await admin('POST', `/api/admin/orders/${order.id}/refunds`, { amount: order.total })).json();
  assert.match(left.error, /up to/);
  const acc = await (await admin('GET', '/api/admin/accounts')).json();
  const row = acc.orders.find((o) => o.id === order.id);
  assert.strictEqual(row.refunded, 50);
  assert.ok(acc.totals.refunds >= 50);
  const own = await (await fetch(`${base}/api/orders/${order.id}?k=${order.key}`)).json();
  assert.strictEqual(own.refunded, 50);
  assert.strictEqual((await adminOrder(order.id)).refunds[0].note, 'InstaPay back');
});

test('team notes: written by the team, listed with who and when, never on the customer\'s page', async () => {
  const order = await placeOrder();
  assert.strictEqual((await admin('POST', `/api/admin/orders/${order.id}/notes`, { text: '  ' })).status, 400);
  const r = await admin('POST', `/api/admin/orders/${order.id}/notes`, { text: 'Customer called: deliver after 6 pm' });
  assert.strictEqual(r.status, 200);
  const listed = await adminOrder(order.id);
  assert.strictEqual(listed.teamNotes[0].text, 'Customer called: deliver after 6 pm');
  assert.ok(listed.teamNotes[0].by && listed.teamNotes[0].at);
  const own = await (await fetch(`${base}/api/orders/${order.id}?k=${order.key}`)).json();
  assert.ok(!('teamNotes' in own) && !JSON.stringify(own).includes('deliver after 6 pm'));
  assert.strictEqual((await post(`/api/admin/orders/${order.id}/notes`, { text: 'x' })).status, 401);
});

test('a team member\'s cancel or refund waits for an owner; bringing an order back is an owner\'s', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'roles.js'), 'utf8');
  assert.match(src, /'POST \/api\/admin\/orders\/:orderId\/cancel': \{ perm: 'orders\.work', approve: true/);
  assert.match(src, /'POST \/api\/admin\/orders\/:orderId\/refunds': \{ perm: 'payments', approve: true/);
  assert.match(src, /'POST \/api\/admin\/orders\/:orderId\/uncancel': \{ perm: 'owner-only'/);
});
