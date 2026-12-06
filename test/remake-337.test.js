'use strict';

// #337 (Management, 5 Dec 2026, from QA #330): «اعملها تاني» by piece, the server's part. The customer says how many pieces
// have the problem; Management says which to make again; only those are sent, charged and taken again from stock.
// Guards: her pick is required and checked; Management's pick is required from «مشاكل العملاء» (a tab from before the release
// would remake the whole item: #330); a second press and other pieces while a remake is out are refused; the charge, the
// preview of it and the printer's message cover the remade pieces only; a remake while the parcel is on its way keeps the
// order on its way.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'شركة النيل', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-remake337-'));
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
async function admin(url, method = 'GET', body, lang = 'ar') {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': lang }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

/** A black T-shirt printed on the front and the back: 2 M and 3 L. */
async function shirtOrder() {
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const r = await (await post('/api/designs', { productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: side, back: side } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await art(3600, 4800) : await art(60, 72);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}


const houseWith = async (name, first) => {
  const h = (await admin('/api/admin/houses', 'POST', { name, whatsapp: `0111222${String(Math.floor(Math.random() * 9000) + 1000)}` })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first }] })).status, 200);
  return h;
};
async function madeAndShipped(house, { delivered = true } = {}) {
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-back`, 'POST', {})).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  assert.strictEqual((await admin(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', shipped: true, ...(delivered ? { delivered: true } : {}) })).status, 200);
  return { order, itemId };
}
const remakeBody = (extra) => ({ status: 'queued', redoReason: 'وصلت مكسورة أو فيها عيب: قميص M فيه خرم', redoKind: 'damaged', redoNote: 'قميص M فيه خرم', redoPays: 'house', ...extra });

test('her report: an item of several pieces says how many have the problem (checked), sent back with its words', async () => {
  const house = await houseWith('Cairo 337a', 40);
  const { order, itemId } = await madeAndShipped(house);
  const key = order.linkKey || order.key;
  const send = (body) => fetch(`${base}/api/orders/${order.id}/problems`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { 'x-order-key': key } : {}) }, body: JSON.stringify(body) });
  for (const bad of [undefined, [], [{ key: 0, qty: 3 }], [{ key: 9, qty: 1 }], [{ key: 0, qty: 1.5 }], [{ key: 0, qty: 0 }]]) {
    const r = await send({ itemId, kind: 'damaged', note: 'خرم', ...(bad === undefined ? {} : { pieces: bad }) });
    assert.strictEqual(r.status, 400, JSON.stringify(bad));
    assert.strictEqual((await r.json()).code, 'problemPieces');
  }
  const ok = await send({ itemId, kind: 'damaged', note: 'خرم', pieces: [{ key: 0, qty: 1 }] });
  assert.strictEqual(ok.status, 201, await ok.clone().text());
  const p = (await admin('/api/admin/problems')).json.problems.find((x) => x.itemId === itemId);
  assert.deepStrictEqual(p.pieces.map((l) => [l.key, l.qty, l.of, l.size.id, l.color.id]), [[0, 1, 2, 'M', 'black']]);
});

test('Management\'s pick: required, checked, stored; a second press and other pieces while it is out are refused', async () => {
  const house = await houseWith('Cairo 337b', 40);
  const { order, itemId } = await madeAndShipped(house);
  const patch = (body, lang = 'ar') => admin(`/api/admin/items/${itemId}`, 'PATCH', body, lang);
  let r = await patch(remakeBody());
  assert.strictEqual(r.status, 400, 'no pieces from «مشاكل العملاء»: refused, never the whole item (#330)');
  assert.strictEqual(r.json.code, 'badRequest');
  r = await patch(remakeBody({ redoPieces: [{ key: 0, qty: 3 }] }));
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.json.code, 'remakePieces');
  assert.match(r.json.error, /«اعملها تاني»/);
  // The charge before pressing (R4): Management only, the remade pieces only.
  const cost = await admin(`/api/admin/items/${itemId}/remake-cost`, 'POST', { pieces: [{ key: 0, qty: 1 }] });
  assert.deepStrictEqual([cost.status, cost.json.count, cost.json.amount, cost.json.price, cost.json.noPrice], [200, 1, 40, 40, false]);
  r = await patch(remakeBody({ redoPieces: [{ key: 0, qty: 1 }] }));
  assert.strictEqual(r.status, 200, r.text);
  const it = (await admin('/api/admin/orders')).json.orders.find((o) => o.id === order.id).items[0];
  assert.deepStrictEqual(it.redo.pieces, [{ key: 0, qty: 1 }]);
  assert.strictEqual(it.redo.src, 'customer');
  assert.deepStrictEqual(it.redo.piecesView.map((l) => [l.size.id, l.qty, l.of]), [['M', 1, 2]]);
  assert.deepStrictEqual(it.again.pieces.map((l) => [l.size.id, l.qty]), [['M', 1]]);
  assert.strictEqual(it.again.count, 1);
  // Pressed again (the same pieces): refused, nothing changed. Other pieces while it is out: their own answer.
  r = await patch(remakeBody({ redoPieces: [{ key: 0, qty: 1 }] }));
  assert.deepStrictEqual([r.status, r.json.code], [409, 'remakePieces']);
  r = await patch(remakeBody({ redoPieces: [{ key: 1, qty: 2 }] }), 'en');
  assert.deepStrictEqual([r.status, r.json.code], [409, 'remakeStillOut']);
  assert.match(r.json.error, /still being made again.*“Make it again”/);
});

test('the send: the printer\'s message lists only the remade pieces and says it is a remake; charged for those only', async () => {
  const house = await houseWith('Cairo 337c', 40);
  const { order, itemId } = await madeAndShipped(house);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', remakeBody({ redoPieces: [{ key: 1, qty: 1 }], redoPays: 'us' }))).status, 200);
  const s = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) });
  assert.strictEqual(s.status, 200, s.text);
  const msg = new URL(s.json.whatsappUrl || (s.json.result && s.json.result.whatsappUrl)).searchParams.get('text');
  assert.match(msg, /إعادة لشغلانة اتعملت قبل كده، مش طلب جديد\. القطع دي بس:/);
  assert.match(msg, /المشكلة: وصلت مكسورة أو فيها عيب/);
  assert.doesNotMatch(msg, /فيه خرم/, 'her note never goes to the printer');
  assert.doesNotMatch(msg, /على حسابكم/, 'at our cost: no "free" line');
  const jobs = (await admin(`/api/admin/parties/h-${house.id}`)).json.jobs.filter((j) => j.orderNo === order.number);
  assert.deepStrictEqual(jobs.map((j) => j.amount).sort((a, b) => a - b), [40, 200], 'the first making (5 × 40), then 1 × 40 for the remake');
});

test('a remake while the first parcel is on its way: the order stays on its way; the new pieces go on their own', async () => {
  const house = await houseWith('Cairo 337d', 40);
  const { order, itemId } = await madeAndShipped(house, { delivered: false });
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', remakeBody({ redoPieces: [{ key: 0, qty: 2 }] }))).status, 200);
  const o = (await admin('/api/admin/orders')).json.orders.find((x) => x.id === order.id);
  assert.ok(o.shipment.shippedAt, 'still on its way');
  assert.strictEqual(o.status, 'shipped');
  assert.ok(o.items[0].again && !o.items[0].again.shippedAt, 'a new piece of its own');
  // The first parcel can be marked delivered while the new pieces are made.
  const d = await admin(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { delivered: true });
  assert.strictEqual(d.status, 200, d.text);
});
