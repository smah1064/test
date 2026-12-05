'use strict';

// No printing in house, stage 2 of pictures 1a / 1b (proposals 4 and 15; docs/warehouse/decisions.md W-97): a slip made
// with the send that waits for a place's storekeeper to hand it over («سلّم»).
//  - Whoever sends without «يسلّم للمطابع والورش ويستلم منها» (Operations): the slip waits for the sending place's
//    storekeeper; nothing leaves the shelf until he hands it over; its pieces stay reserved there for the order.
//  - The sending place short: another place hands its pieces over itself, on its own slip, waiting for its storekeeper
//    ('there'); or they come by a transfer first and the sending place hands them over then ('stock').
//  - «سلّم»: only that place's people with the tick (Management too), only what the shelf holds, once; a slip waiting
//    is cancelled with nothing moved; an item with one isn't issued.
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
let nasr;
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

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-send-wait-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  who.ops = await addMember('omar', ['operations']);
  who.mahmoud = await addMember('mahmoud', ['warehouse']);
  who.karim = await addMember('karim', ['warehouse']);
  // (Ahmed, from Operations, covers Main: he sends and hands over there, as in picture 1a.)
  who.ahmed = await addMember('ahmed', ['operations']);
  houseId = (await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' })).json.id;
  sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 1 : 0, unitCost: 36 })) })).status, 200);
  // Two places: Main (Mahmoud) and Nasr City (Karim), 5 mugs at Nasr City.
  nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${who.karim.id}`, 'PUT', { places: [nasr] })).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${who.mahmoud.id}`, 'PUT', { places: ['main'] })).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${who.ahmed.id}`, 'PUT', { issue: true })).status, 200);
  const r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [line(5)], place: nasr });
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([at('main'), at(nasr)], [1, 5]);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('proposal 15: Operations sends without the tick; the slip waits for Main\'s storekeeper, who hands it over («سلّم»)', async () => {
  const itemId = await mugOrder();
  // The block: Operations sees who hands over at Main.
  const panel = await call(`/api/admin/warehouse/send-slip?jobs=${itemId}`, 'GET', undefined, who.ops.token);
  assert.deepStrictEqual([panel.json.canHand, panel.json.place, panel.json.keepers], [false, 'main', ['MAHMOUD', 'AHMED']]);
  const r = await send(itemId, { place: 'main', lines: [line(1)] }, who.ops.token);
  assert.strictEqual(r.status, 200, r.text);
  const s = r.json.slip;
  assert.deepStrictEqual([s.status, s.waits, s.by, s.keepers, s.placeId, r.json.slipsMore, r.json.slipError], ['pending', 'keeper', 'OMAR', ['MAHMOUD', 'AHMED'], undefined, undefined, undefined]);
  assert.match(s.no, /^WS-\d{4}$/);
  // Nothing left the shelf; the mug stays reserved at Main for the order; it isn't one to issue (#300: a made job never
  // is: its blanks leave on this slip).
  assert.deepStrictEqual([at('main'), atHouse()], [1, 0]);
  assert.strictEqual(await reservedAt(itemId, 'main'), 1);
  assert.deepStrictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId })).json.code, 'whIssueMade');
  // «مطلوب النهارده»: Mahmoud's, not Karim's.
  assert.deepStrictEqual([(await home(who.mahmoud.token)).toHand, (await home(who.karim.token)).toHand], [1, 0]);
  const list = (await call('/api/admin/warehouse/workshops', 'GET', undefined, who.mahmoud.token)).json;
  assert.deepStrictEqual(list.pending.map((n) => [n.no, n.canHand]), [[s.no, true]]);
  assert.deepStrictEqual((await call('/api/admin/warehouse/workshops', 'GET', undefined, who.karim.token)).json.pending, []);
  // Only Main's people with the tick hand it over.
  assert.strictEqual((await hand(s.id, who.ops.token)).status, 403);
  assert.strictEqual((await hand(s.id, who.karim.token)).status, 403);
  const h = await hand(s.id, who.mahmoud.token);
  assert.strictEqual(h.status, 200, h.text);
  assert.deepStrictEqual([h.json.note.status, h.json.note.by, h.json.note.asked.by, h.json.note.asked.waits, h.json.note.waits, h.json.note.date], ['out', 'MAHMOUD', 'OMAR', 'keeper', undefined, today()]);
  assert.deepStrictEqual([at('main'), atHouse()], [0, 1]);
  assert.strictEqual((await hand(s.id, who.mahmoud.token)).json.code, 'whNotPending', 'once');
  assert.strictEqual((await home(who.mahmoud.token)).toHand, 0);
  assert.match(JSON.stringify((await call('/api/admin/activity')).json), /سلّم WS-\d{4}/);
});

test('proposal 4: Main is short; Nasr City hands its piece over itself on its own slip, waiting for Karim', async () => {
  const itemId = await mugOrder();
  // Main has none: the panel names Nasr City and who hands over there.
  const panel = (await call(`/api/admin/warehouse/send-slip?jobs=${itemId}&place=main`, 'GET', undefined, who.ahmed.token)).json;
  const l = panel.jobs[0].lines[0];
  assert.deepStrictEqual([l.onSlip, l.short, l.elsewhere.map((x) => [x.placeId, x.free, x.keepers])], [0, 1, [[nasr, 5, ['KARIM']]]]);
  // Not to the sending place itself, and not to a place that isn't ours.
  for (const place of ['main', 'p-nope']) assert.strictEqual((await send(itemId, { place: 'main', lines: [], cover: { how: 'there', lines: [line(1, { place })] } }, who.ahmed.token)).json.code, 'whSlipPlace');
  const r = await send(itemId, { place: 'main', lines: [line(0)], cover: { how: 'there', lines: [line(1, { place: nasr })] } }, who.ahmed.token);
  assert.strictEqual(r.status, 200, r.text);
  const s = r.json.slip;
  assert.deepStrictEqual([s.status, s.waits, s.placeId, s.keepers], ['pending', 'there', nasr, ['KARIM']]);
  // Held at Nasr City for the order now, not at Main: nothing waits for a blank there.
  assert.deepStrictEqual([await reservedAt(itemId, nasr), await reservedAt(itemId, 'main')], [1, 0]);
  assert.strictEqual(at(nasr), 5);
  assert.deepStrictEqual([(await home(who.karim.token)).toHand, (await home(who.mahmoud.token)).toHand], [1, 0]);
  assert.strictEqual((await hand(s.id, who.mahmoud.token)).status, 403, 'Main\'s storekeeper can\'t hand over Nasr City\'s pieces');
  const h = await hand(s.id, who.karim.token);
  assert.strictEqual(h.status, 200, h.text);
  assert.deepStrictEqual([at(nasr), atHouse()], [4, 2]);
  assert.strictEqual(h.json.note.placeId, nasr);
});

test('proposal 4, the other way: a transfer to Main first, then Main hands them over; never more than the shelf', async () => {
  const itemId = await mugOrder();
  const r = await send(itemId, { place: 'main', lines: [], cover: { how: 'stock', lines: [line(1)] } }, who.ahmed.token);
  assert.strictEqual(r.status, 200, r.text);
  const s = r.json.slip;
  assert.deepStrictEqual([s.status, s.waits, s.placeId], ['pending', 'stock', undefined]);
  // Main has none yet: «سلّم» waits for the pieces.
  const h = await hand(s.id, who.mahmoud.token);
  assert.deepStrictEqual([h.status, h.json.code], [409, 'whNotOnShelf']);
  assert.deepStrictEqual([at('main'), atHouse()], [0, 2]);
  // They arrive (here received at Main), then it goes.
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [line(1)], place: 'main' })).status, 201);
  assert.strictEqual((await hand(s.id, who.mahmoud.token)).status, 200);
  assert.deepStrictEqual([at('main'), atHouse()], [0, 3]);
});

test('a slip waiting is cancelled with nothing moved; a slip with no pieces at all makes nothing', async () => {
  const itemId = await mugOrder();
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [line(1)], place: 'main' })).status, 201);
  const r = await send(itemId, { place: 'main', lines: [line(1)] }, who.ops.token);
  const s = r.json.slip;
  assert.strictEqual(s.status, 'pending');
  // Nothing of it is at the printer: nothing to count back.
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${s.id}/back`, 'POST', { lines: [{ ...line(0), good: 1 }] })).json.code, 'whHandoverNotOut');
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${s.id}/cancel`, 'POST', {}, who.ops.token)).status, 403);
  const c = await call(`/api/admin/warehouse/handovers/${s.id}/cancel`, 'POST', {}, who.mahmoud.token);
  assert.strictEqual(c.status, 200, c.text);
  assert.deepStrictEqual([c.json.note.status, c.json.note.waited, note(s.id).lines.every((l) => !l.moveId)], ['cancelled', 'keeper', true]);
  assert.deepStrictEqual([at('main'), atHouse()], [1, 3]);
  assert.match(JSON.stringify((await call('/api/admin/activity')).json), /كان مستني يتسلّم/);
  assert.strictEqual((await hand(s.id, who.mahmoud.token)).json.code, 'whHandoverCancelled');
  // Sent again with «٠» everywhere: no slip.
  const again = await send(itemId, { place: 'main', lines: [line(0)], cover: { how: 'there', lines: [line(0, { place: nasr })] } }, who.ops.token);
  assert.strictEqual(again.status, 200, again.text);
  assert.strictEqual(again.json.slip, undefined);
});
