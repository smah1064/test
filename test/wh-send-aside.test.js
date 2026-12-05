'use strict';

// No printing in house, stage 3 of pictures 1a / 1b, proposal 13 (picture ni-w6b; docs/warehouse/decisions.md W-98): our
// pieces free at a printer or workshop (left there for an order that was cancelled) count first for the next job sent
// there. The send sets them aside for it (`asides` on the slip they are on): nothing moves, no slip for them; the job
// reserves and takes from our shelf only the rest; they come back against the same slip, as the new job's. A slip
// holding pieces set aside is not cancelled; another order's pieces (not cancelled) are never free.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let owner;
let houseId;
let sup;
let mat;
let vid;
const who = {};
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles });
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` }, null)).status, 200);
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token };
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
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
  return (await o.json()).items[0].id;
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const at = (placeId) => stock.stockOf(db(), mat, { variantId: vid, placeId }).qty;
const atHouse = () => at(`h-${houseId}`);
const send = (itemId, slip, token = owner) => call(`/api/admin/items/${itemId}/send`, 'POST', { houseId, channel: 'whatsapp', due: today(), formats: ['pdf'], slip }, token);
const line = (qty, extra = {}) => ({ materialId: mat, variantId: vid, qty, ...extra });
const note = (id) => db().stockNotes.find((n) => n.id === id);
const hand = (id, token = owner) => call(`/api/admin/warehouse/handovers/${id}/hand`, 'POST', {}, token);
const home = async (token) => (await call('/api/admin/warehouse', 'GET', undefined, token)).json.todo;
/** What the orders hold at a place now (the send panel's «محجوز ليه» of that place). */
const reservedAt = async (itemId, placeId) => ((await call(`/api/admin/warehouse/send-slip?jobs=${itemId}&place=${placeId}`)).json.jobs[0].lines[0] || {}).reserved;

const freeOf = async (itemId, token = owner) => (await call(`/api/admin/warehouse/send-slip?jobs=${itemId}&house=${houseId}`, 'GET', undefined, token)).json;

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-send-aside-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  who.ops = await addMember('omar', ['operations']);
  houseId = (await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' })).json.id;
  sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 2 : 0, unitCost: 36 })) })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

let first;
let firstNo;
let second;
let slipId;
test('free at the printer: an order cancelled after its mug went to Al Nour; the next job there counts it first', async () => {
  first = await mugOrder();
  const r = await send(first, { place: 'main', lines: [line(1)] });
  assert.strictEqual(r.status, 200, r.text);
  slipId = r.json.slip.id;
  assert.deepStrictEqual([at('main'), atHouse()], [1, 1]);
  second = await mugOrder();
  // Not free while its order stands.
  let d = await freeOf(second);
  assert.strictEqual(d.house, undefined);
  assert.deepStrictEqual(d.jobs[0].lines.map((l) => [l.need, l.onSlip, l.fromHouse]), [[1, 1, undefined]]);
  firstNo = db().orders.find((o) => o.items.some((i) => i.id === first)).number;
  assert.strictEqual((await call(`/api/admin/orders/${db().orders.find((o) => o.number === firstNo).id}/cancel`, 'POST', { reason: 'customer changed mind' })).status, 200);
  assert.deepStrictEqual([at('main'), atHouse()], [1, 1], 'the cancel leaves the mug at Al Nour');
  // Free now: counted first; nothing goes on the slip.
  d = await freeOf(second);
  assert.deepStrictEqual(d.house, { id: houseId, name: { en: 'Al Nour', ar: 'Al Nour' }, houseFree: 1 });
  const l = d.jobs[0].lines[0];
  assert.deepStrictEqual([l.need, l.houseFree, l.fromHouse, l.takesHouse, l.onSlip], [1, 1, 1, true, 0]);
  assert.deepStrictEqual(l.fromOrders.map((x) => [x.orderNo, x.hoNo]), [[firstNo, 'WS-0001']]);
  assert.ok(l.fromOrders[0].cancelledAt);
  // Another printer or workshop: nothing there.
  const other = (await call('/api/admin/houses', 'POST', { name: 'Al Fan', whatsapp: '01012345679' })).json.id;
  const d2 = (await call(`/api/admin/warehouse/send-slip?jobs=${second}&house=${other}`)).json;
  assert.deepStrictEqual([d2.house, d2.jobs[0].lines[0].onSlip], [undefined, 1]);
  // Whoever sees no quantities: told it is set aside, without the numbers.
  const blind = (await call(`/api/admin/warehouse/send-slip?jobs=${second}&house=${houseId}`, 'GET', undefined, who.ops.token)).json;
  assert.strictEqual(blind.jobs[0].lines[0].takesHouse, true);
});

test('sent with `fromHouse`: set aside on WS-0001 for the new order, nothing moved, no slip; it reserves nothing at Main', async () => {
  const r = await send(second, { place: 'main', lines: [], fromHouse: true });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.slip, undefined, 'no slip');
  const secondNo = db().orders.find((o) => o.items.some((i) => i.id === second)).number;
  assert.deepStrictEqual(r.json.slipAside.map((a) => [a.orderNo, a.fromOrderNo, a.hoNo, a.qty, a.partyId]), [[secondNo, firstNo, 'WS-0001', 1, `h-${houseId}`]]);
  assert.deepStrictEqual([at('main'), atHouse()], [1, 1], 'nothing moved');
  assert.strictEqual(note(slipId).asides.length, 1);
  // The new job takes nothing more from our shelf, and reserves nothing there.
  assert.deepStrictEqual((await call(`/api/admin/warehouse/send-slip?jobs=${second}`)).json.jobs[0].lines, []);
  // The slip's rows: the cancelled order's none left, the new one's 1.
  const ws = (await call('/api/admin/warehouse/workshops')).json;
  const ho = ws.out.find((n) => n.id === slipId);
  assert.deepStrictEqual(ho.lines.map((x) => [x.orderNo || firstNo, x.qty, x.left, x.asideOut || 0, x.asideIn || 0]), [[firstNo, 0, 0, 1, 0], [secondNo, 1, 1, 0, 1]]);
  // Free no more.
  const third = await mugOrder();
  assert.strictEqual((await freeOf(third)).house, undefined);
  // In the item's moves: «اتخصص», at Al Nour, nothing moved.
  const mv = (await call(`/api/admin/warehouse/reports/moves?materialId=${mat}`)).json;
  const aside = (mv.moves || []).find((m) => m.kind === 'aside');
  assert.deepStrictEqual(aside && [aside.type, aside.qty, aside.pieces, aside.orderNo, aside.fromOrderNo, aside.noteNo], ['moved', 0, 1, secondNo, firstNo, 'WS-0001']);
});

test('the slip holding it isn\'t cancelled; it comes back as the new order\'s, against the same slip', async () => {
  const c = await call(`/api/admin/warehouse/handovers/${slipId}/cancel`, 'POST', {});
  assert.deepStrictEqual([c.status, c.json.code], [409, 'whHandoverAside']);
  const b = await call(`/api/admin/warehouse/handovers/${slipId}/back`, 'POST', { lines: [{ itemId: second, materialId: mat, variantId: vid, good: 1 }] });
  assert.strictEqual(b.status, 201, b.text);
  assert.strictEqual(note(slipId).status, 'back');
  assert.strictEqual(atHouse(), 0);
  const used = db().stockMoves.filter((m) => m.kind === 'use' && m.itemId === second && !m.undone);
  assert.deepStrictEqual(used.map((m) => [m.qty, m.workshop]), [[1, `h-${houseId}`]]);
});
