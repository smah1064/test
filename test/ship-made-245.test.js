'use strict';

// Shipping only once every piece is done (#245; no printing in house, Management 3 Dec 2026, #240): a made piece goes to
// a printer or workshop, comes back, is checked («سليمة ✓», printed), and only then is packed and shipped. The item's
// «shipped» refuses a piece not done (planNotDone for a plan with a step not back, notMadeYet otherwise), and so does the
// order's shipping box (shipped or delivered): nothing changes. Once every piece is done the box ships, and the blank
// was taken from stock once, when the piece was done (not again when it ships).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { houseFor, sendOut, bringBack, madeOutside } = require('./made-outside');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let owner;
let mat;
let vid;
const call = async (url, method = 'GET', body) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(owner ? { Authorization: `Bearer ${owner}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

async function design(body, print) {
  const r = await (await post('/api/designs', body)).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await art(...print) : await art(60, 52);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  return r.id;
}
const mugDesign = () => design({ productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } }, [2590, 1049]);
async function place(ids) {
  const q = await (await post('/api/cart/quote', { designIds: ids })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const adminOrder = async (id) => (await call('/api/admin/orders')).json.orders.find((o) => o.id === id);
const statuses = async (id) => (await adminOrder(id)).items.map((i) => i.status);
const shelf = () => stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty;
const uses = (itemIds) => (db().stockMoves || []).filter((x) => itemIds.includes(x.itemId) && x.kind === 'use' && !x.undone);
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-ship-made-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  // A blank mug in stock (10 white), one per mug made.
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0 })) });
  assert.strictEqual(open.status, 200, open.text);
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('an item with a two-step plan, step 2 still at the workshop: «shipped» is refused (planNotDone), nothing changes', async () => {
  // A T-shirt: DTF on the back, then embroidery on the chest, one part (2 M + 3 L).
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const order = await place([await design({ productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: side, back: side } }, [3600, 4800])]);
  const itemId = order.items[0].id;
  const url = (p) => `/api/admin/items/${itemId}/${p}`;
  let r = await call(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.plan.jobs.map((j) => j.id), ['s1:A', 's2:A']);
  const house = await houseFor(call);
  const send = (jobId) => call(url('send'), 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId });
  // Step 1 sent, back and checked; step 2 sent and not back.
  assert.strictEqual((await send('s1:A')).status, 200);
  assert.strictEqual((await call(`${url('house-back')}?job=s1:A`, 'POST', {})).status, 200);
  assert.strictEqual((await call(url('jobs/s1:A/check'), 'POST', { ok: true })).status, 200);
  assert.strictEqual((await send('s2:A')).status, 200);
  assert.deepStrictEqual(await statuses(order.id), ['printing']);
  const before = JSON.stringify((await adminOrder(order.id)).items[0].history);
  r = await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'shipped' });
  assert.strictEqual(r.status, 409, r.text);
  assert.strictEqual(r.json.code, 'planNotDone');
  // Back but not checked yet: still not done.
  assert.strictEqual((await call(`${url('house-back')}?job=s2:A`, 'POST', {})).status, 200);
  r = await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'shipped' });
  assert.strictEqual(r.json.code, 'planNotDone');
  const now = await adminOrder(order.id);
  assert.deepStrictEqual(now.items.map((i) => i.status), ['printing']);
  assert.strictEqual(JSON.stringify(now.items[0].history), before, 'no step recorded');
  assert.ok(!(now.shipment && now.shipment.shippedAt));
  // Step 2 checked: the plan is done, the item finished, then shipped.
  assert.strictEqual((await call(url('jobs/s2:A/check'), 'POST', { ok: true })).status, 200);
  assert.strictEqual((await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  r = await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'shipped' });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual((await adminOrder(order.id)).status, 'shipped');
});

test('an item not made yet (waiting, at the printer, back but not checked), no plan: «shipped» is refused (notMadeYet)', async () => {
  const order = await place([await mugDesign()]);
  const itemId = order.items[0].id;
  const ship = () => call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'shipped' });
  const shelf0 = shelf();
  let r = await ship();
  assert.strictEqual(r.status, 409, r.text);
  assert.strictEqual(r.json.code, 'notMadeYet');
  assert.deepStrictEqual(await statuses(order.id), ['queued']);
  await sendOut(call, itemId);
  r = await ship();
  assert.deepStrictEqual([r.status, r.json.code], [409, 'notMadeYet']);
  assert.deepStrictEqual(await statuses(order.id), ['printing']);
  await bringBack(call, itemId);
  r = await ship();
  assert.deepStrictEqual([r.status, r.json.code], [409, 'notMadeYet'], 'back but not checked');
  assert.deepStrictEqual(await statuses(order.id), ['printing']);
  assert.ok(!((await adminOrder(order.id)).shipment || {}).shippedAt);
  assert.deepStrictEqual(uses([itemId]), [], 'nothing taken from stock');
  assert.strictEqual(shelf(), shelf0);
  // In both languages, saying why.
  const ar = await fetch(`${base}/api/admin/items/${itemId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${owner}`, 'x-lang': 'ar' }, body: JSON.stringify({ status: 'shipped' }) });
  assert.match((await ar.json()).error, /المطبعة أو الورشة/);
  // Checked good: done, then it ships.
  assert.strictEqual((await madeOutside(call, itemId)).status, 200);
  assert.strictEqual((await ship()).status, 200);
});

test('the shipping box with a piece not done: shipped and delivered refused (notMadeYet), nothing changes; all done: it ships, the blanks taken once', async () => {
  const order = await place([await mugDesign(), await mugDesign()]);
  const [a, b] = order.items.map((i) => i.id);
  const box = (body) => call(`/api/admin/orders/${order.id}/shipment`, 'PATCH', body);
  const shelf0 = shelf();
  const books0 = books();
  // The first mug made (its blank taken now), the second still at the printer.
  assert.strictEqual((await madeOutside(call, a)).status, 200);
  await sendOut(call, b);
  assert.strictEqual(uses([a]).length, 1);
  assert.strictEqual(shelf(), shelf0 - 1);
  const snap = async () => { const o = await adminOrder(order.id); return JSON.stringify([o.status, o.shipment && o.shipment.shippedAt, o.shipment && o.shipment.deliveredAt, o.items.map((i) => [i.status, i.history.length])]); };
  const before = await snap();
  for (const body of [{ shipped: true }, { delivered: true }, { shipped: true, delivered: true, courier: 'Bosta', trackingNumber: 'B-1' }]) {
    const r = await box(body);
    assert.strictEqual(r.status, 409, `${JSON.stringify(body)}: ${r.text}`);
    assert.strictEqual(r.json.code, 'notMadeYet');
  }
  assert.strictEqual(await snap(), before, 'nothing changed');
  const o = await adminOrder(order.id);
  assert.ok(!(o.shipment && o.shipment.courier), 'not even the courier typed with it');
  assert.deepStrictEqual(o.items.map((i) => i.status), ['printed', 'printing']);
  assert.deepStrictEqual([uses([a]).length, uses([b]).length], [1, 0], 'no stock moved');
  assert.strictEqual(shelf(), shelf0 - 1);
  // Shipping details alone (no shipped/delivered) are still saved.
  assert.strictEqual((await box({ courier: 'Bosta', trackingNumber: 'B-1' })).status, 200);
  // The second back and checked: every piece done, the box ships.
  assert.strictEqual((await madeOutside(call, b)).status, 200);
  assert.strictEqual(shelf(), shelf0 - 2);
  let r = await box({ shipped: true });
  assert.strictEqual(r.status, 200, r.text);
  let now = await adminOrder(order.id);
  assert.strictEqual(now.status, 'shipped');
  assert.ok(now.shipment.shippedAt);
  assert.deepStrictEqual(now.items.map((i) => i.status), ['shipped', 'shipped']);
  r = await box({ delivered: true });
  assert.strictEqual(r.status, 200, r.text);
  now = await adminOrder(order.id);
  assert.strictEqual(now.status, 'delivered');
  // Each blank taken once, when its mug was done: shipping and delivering took nothing more.
  assert.deepStrictEqual([uses([a]).length, uses([b]).length], [1, 1]);
  assert.deepStrictEqual(uses([a, b]).map((x) => [x.materialId, x.variantId, x.qty]), [[mat, vid, 1], [mat, vid, 1]]);
  assert.strictEqual(shelf(), shelf0 - 2);
  const bk = books();
  assert.strictEqual(bk.b1300, bk.value, 'the books say what the shelf is worth');
  assert.strictEqual(Math.round((books0.value - bk.value) * 100) / 100, Math.round(uses([a, b]).reduce((s, x) => s + x.cost, 0) * 100) / 100);
});

test('a piece shipped by the box and then made again: its earlier trip doesn\'t count, it is sent again first', async () => {
  const order = await place([await mugDesign()]);
  const itemId = order.items[0].id;
  assert.strictEqual((await madeOutside(call, itemId)).status, 200);
  assert.strictEqual((await call(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { shipped: true })).status, 200);
  assert.strictEqual((await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'Broken in the box' })).status, 200);
  let r = await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printing' });
  assert.deepStrictEqual([r.status, r.json.code], [409, 'sendFirst']);
  // Straight from shipped to «being made» too.
  const two = await place([await mugDesign()]);
  const other = two.items[0].id;
  assert.strictEqual((await madeOutside(call, other)).status, 200);
  assert.strictEqual((await call(`/api/admin/orders/${two.id}/shipment`, 'PATCH', { shipped: true })).status, 200);
  r = await call(`/api/admin/items/${other}`, 'PATCH', { status: 'printing' });
  assert.deepStrictEqual([r.status, r.json.code], [409, 'sendFirst']);
  // Sent again: being made.
  assert.strictEqual((await sendOut(call, itemId)).item.status, 'printing');
});
