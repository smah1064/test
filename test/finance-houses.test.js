'use strict';

// The finance panel, part 2 (owner's plan, 29 Nov 2026): each printing house's price list; a job sent to a house goes on
// its account at that price (once per trip; sent again after a redo at the same house: no second charge); its cost can
// be put right when it comes back; and Accounts counts what the house charged as the item's printing cost.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fin-houses-'));
  const app = createApp({ dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function admin(url, method = 'GET', body) {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('a house\'s price list; a job sent goes on its account at that price, once; redone at the same house: no second charge', async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  assert.ok(h.id);
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'nope', first: 10 }] })).status, 400);
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'mug', first: 10 }, { productId: 'mug', first: 12 }] })).status, 400, 'one line per product and size');
  const put = await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'mug', sizeId: null, first: '٨٥', extra: 45 }] });
  assert.strictEqual(put.status, 200, put.text);
  assert.deepStrictEqual(put.json.prices, [{ productId: 'mug', sizeId: null, first: 85, extra: 45 }]);
  assert.ok((await admin(`/api/admin/houses/${h.id}/prices`)).json.products.some((p) => p.id === 'mug'));

  const order = await mugOrder();
  const itemId = order.items[0].id;
  const send = () => admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'] });
  assert.strictEqual((await send()).status, 200);
  assert.strictEqual((await send()).status, 200, 'sent again (the same trip)');
  let acc = (await admin(`/api/admin/parties/h-${h.id}`)).json;
  assert.strictEqual(acc.summary.balance, 85, 'one charge at the list price');
  assert.strictEqual(acc.jobs.length, 1);
  assert.strictEqual(acc.jobs[0].orderNo, order.number);
  assert.strictEqual(acc.jobs[0].houseState, 'away');
  assert.deepStrictEqual(acc.prices.map((p) => p.first), [85]);

  // Accounts: what the house charged is the item's printing cost.
  const rows = (await admin('/api/admin/accounts')).json.orders;
  const row = rows.find((o) => o.number === order.number);
  assert.strictEqual(row.items[0].costSource, 'house');
  assert.strictEqual(row.itemCost, 85 + ((row.items[0].costParts && row.items[0].costParts.blank) || 0));

  // Back from the house with a problem, redone at the same house: no second charge.
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-back`, 'POST', {})).status, 200);
  const redo = await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'colours off' });
  assert.strictEqual(redo.status, 200, redo.text);
  assert.strictEqual((await send()).status, 200);
  acc = (await admin(`/api/admin/parties/h-${h.id}`)).json;
  assert.strictEqual(acc.jobs.length, 2);
  assert.strictEqual(acc.jobs[0].amount, 0);
  assert.strictEqual(acc.jobs[0].redo, true);
  assert.strictEqual(acc.summary.balance, 85, 'the redo costs nothing');

  // Put right when it comes back (our mistake after all): the account follows.
  const fix = await admin(`/api/admin/job-charges/${acc.jobs[0].id}`, 'PATCH', { amount: 40, note: 'our file' });
  assert.strictEqual(fix.status, 200, fix.text);
  assert.strictEqual(fix.json.was, 0);
  assert.strictEqual((await admin(`/api/admin/parties/h-${h.id}`)).json.summary.balance, 125);
  assert.strictEqual((await admin('/api/admin/job-charges/nope', 'PATCH', { amount: 1 })).status, 404);
});

test('a house with no price for the product: the job is on its account at 0, marked to be priced, and the typed cost stays in Accounts', async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'Cairo Tees', whatsapp: '01099990000' })).json;
  const order = await mugOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'] })).status, 200);
  const acc = (await admin(`/api/admin/parties/h-${h.id}`)).json;
  assert.strictEqual(acc.jobs[0].amount, 0);
  assert.strictEqual(acc.jobs[0].priced, false);
  const row = (await admin('/api/admin/accounts')).json.orders.find((o) => o.number === order.number);
  assert.notStrictEqual(row.items[0].costSource, 'house');
  // The list says the house has a job without a price; a price for one size is accepted (with its sizes offered).
  assert.strictEqual((await admin('/api/admin/parties')).json.parties.find((p) => p.id === `h-${h.id}`).unpriced, 1);
  const offered = (await admin(`/api/admin/houses/${h.id}/prices`)).json.products.find((p) => p.id === 'mug');
  assert.ok(offered.sizes.length && offered.sizes[0].label, JSON.stringify(offered));
  const one = await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'mug', sizeId: offered.sizes[0].id, first: 70 }] });
  assert.strictEqual(one.status, 200, one.text);
  // Its cost set, with a note; the note sent empty clears it.
  const set = await admin(`/api/admin/job-charges/${acc.jobs[0].id}`, 'PATCH', { amount: 70, note: 'priced later' });
  assert.strictEqual(set.json.note, 'priced later');
  assert.strictEqual((await admin(`/api/admin/job-charges/${acc.jobs[0].id}`, 'PATCH', { amount: 70, note: '' })).json.note, undefined);
  assert.strictEqual((await admin('/api/admin/parties')).json.parties.find((p) => p.id === `h-${h.id}`).unpriced, 0);
});
