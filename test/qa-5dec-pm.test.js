'use strict';

// QA of 5 Dec afternoon, the main chat's server parts:
// #327 a piece made in steps, every step back and checked, waits with the pieces back to check (not "not sent yet");
// #334 a remake from «مشاكل العملاء» keeps the problem's kind as a key: each reader sees it in their language;
// #332 the remade piece of a delivered order, finished, has its own «جاهزة للشحن» card and is counted on «اليوم»;
// #331 «الأرقام» counts a piece made again after the order shipped; #326 the packing list carries the size lines;
// #335 the activity log's job words are «الإنتاج»'s, not «اتطبع».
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
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-qa5pm-'));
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

test('#327: every step back and checked: with the pieces back to check, not «مستني يتبعت»; «اليوم» and «الأرقام» agree', async () => {
  const p = (await admin('/api/admin/houses', 'POST', { name: 'Print 327', whatsapp: '01112225501' })).json;
  const e = (await admin('/api/admin/houses', 'POST', { name: 'Stitch 327', whatsapp: '01112225502' })).json;
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (x, job) => `/api/admin/items/${itemId}/${x}${job ? `?job=${encodeURIComponent(job)}` : ''}`;
  assert.strictEqual((await admin(url('plan'), 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] })).status, 200);
  const before = (await admin('/api/admin/today')).json;
  for (const [job, house] of [['s1:A', p.id], ['s2:A', e.id]]) {
    assert.strictEqual((await admin(url('send'), 'POST', { houseId: house, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId: job })).status, 200);
    assert.strictEqual((await admin(url('house-back', job), 'POST', {})).status, 200);
    assert.strictEqual((await admin(`/api/admin/items/${itemId}/jobs/${job}/check`, 'POST', { ok: true })).status, 200);
  }
  const q = (await admin('/api/admin/queue')).json;
  assert.ok(q.back.some((i) => i.id === itemId), 'with those back to check');
  assert.ok(!q.waiting.some((i) => i.id === itemId), 'not among those not sent yet');
  const t = (await admin('/api/admin/today')).json;
  assert.strictEqual(t.counts.toMake, before.counts.toMake - 1, 'no longer to send');
  assert.strictEqual(t.counts.houseBack, before.counts.houseBack + 1);
  assert.strictEqual(t.numbers.now.back, t.counts.houseBack, 'the numbers line agrees');
  assert.strictEqual(t.numbers.now.toSend, t.counts.toMake);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
});

test('#326, #332, #331, #334, #335: a delivered order\'s piece made again, from send to its own shipping card', async () => {
  const house = (await admin('/api/admin/houses', 'POST', { name: 'Cairo 332', whatsapp: '01112225503' })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${house.id}/prices`, 'PUT', { prices: [{ productId: 'tshirt', sizeId: null, first: 40 }] })).status, 200);
  const order = await shirtOrder();
  const itemId = order.items[0].id;
  const url = (x) => `/api/admin/items/${itemId}/${x}`;
  const sendIt = async () => {
    assert.strictEqual((await admin(url('send'), 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(3) })).status, 200);
    assert.strictEqual((await admin(url('house-back'), 'POST', {})).status, 200);
  };
  await sendIt();
  // #326 (comment): the printer's statement names no single size for a piece of several sizes.
  const acc = (await admin(`/api/admin/parties/h-${house.id}`)).json;
  const line = acc.jobs.find((j) => j.orderNo === order.number);
  assert.ok(line, JSON.stringify(acc.jobs));
  assert.doesNotMatch(line.text, / (M|L)$/);
  // #335: the activity log says «خلص» / "finished", never «اتطبع».
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  // #326: the packing list (gather card) carries the size lines.
  const g = (await admin('/api/admin/queue')).json.gather.find((x) => x.orderId === order.id);
  assert.deepStrictEqual(g.items[0].quantities.map((l) => [l.size.id, l.qty]), [['M', 2], ['L', 3]]);
  const act = (await admin('/api/admin/activity?limit=50')).json;
  const words = JSON.stringify(act.entries.map((x) => x.summary));
  assert.doesNotMatch(words, /اتطبع|: printed/);
  assert.match(words, /: finished/);
  assert.match(words, /: خلص/);
  // Delivered, then «اعملها تاني» from a customer's report, pressed in Arabic.
  assert.strictEqual((await admin(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', delivered: true })).status, 200);
  // (#337: an item of several pieces says which are made again; here all 5, the whole item as before.)
  const r = await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'وصلت مكسورة أو فيها عيب: قميص أسود M فيه خرم', redoKind: 'damaged', redoNote: 'قميص أسود M فيه خرم', redoPays: 'house', redoPieces: [{ key: 0, qty: 2 }, { key: 1, qty: 3 }] });
  assert.strictEqual(r.status, 200, r.text);
  let it = (await admin('/api/admin/orders')).json.orders.find((o) => o.id === order.id).items[0];
  assert.deepStrictEqual([it.redo.kind, it.redo.note], ['damaged', 'قميص أسود M فيه خرم']);
  // #334: the English activity line says the kind in English.
  const en = JSON.stringify((await admin('/api/admin/activity?limit=10', 'GET', undefined, 'en')).json);
  assert.match(en, /Arrived broken or damaged: قميص أسود M فيه خرم/);
  // #331: in the works again: «الأرقام» counts it, as «اليوم»'s card does.
  let t = (await admin('/api/admin/today')).json;
  assert.ok(t.numbers.now.toSend >= 1);
  assert.strictEqual(t.numbers.now.toSend, t.counts.toMake);
  await sendIt();
  t = (await admin('/api/admin/today')).json;
  assert.strictEqual(t.numbers.now.back, t.counts.houseBack, 'back to check, the same on both');
  // #332: checked fine: its own card in «طلبات جاهزة للشحن», and «اليوم» counts it ready.
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  const q = (await admin('/api/admin/queue')).json;
  const card = q.gather.find((x) => x.orderId === order.id);
  assert.ok(card && card.again && card.complete, JSON.stringify(q.gather));
  assert.strictEqual(card.items[0].id, itemId);
  t = (await admin('/api/admin/today')).json;
  assert.ok(t.counts.ready >= 1);
  // Shipped on its own: the card goes.
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/again`, 'PATCH', { shipped: true, courier: 'Bosta', trackingNumber: 'T2' })).status, 200);
  assert.ok(!(await admin('/api/admin/queue')).json.gather.some((x) => x.orderId === order.id));
  it = (await admin('/api/admin/orders')).json.orders.find((o) => o.id === order.id).items[0];
  assert.ok(it.again.shippedAt);
});
