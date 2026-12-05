'use strict';

// «المخزن», phase 2, stage 3 through the real app: every flow at its own place (W-84, W-87, W-88, W-89; W-90 point 2).
// Mahmoud works at Main, Karim at Nasr City. Receiving goes into the place that counts it in; waste, bulk issue and
// workshops' slips happen at the storekeeper's place; each place is counted on its own; orders are reserved and issued
// at the production place of the day they were paid; a short order says where else the piece is; each storekeeper sees
// and changes only his place; the books: 1300 still equals the stock value. With one place, nothing changes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside } = require('./made-outside');
const { issuedBefore300 } = require('./issued-before-300');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let owner;
let mahmoud;
let karim;
let mat;
let vid;
let nasr;
let sup;
let house;
let store;
const ids = {};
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
  const order = await o.json();
  return db().orders.find((x) => x.number === order.number);
}
/** #300: a plain glass sold unprinted (what «صرف» issues, to packing); its blank is made in the test that uses it. */
async function glassOrder(glass) {
  const made = await (await post('/api/blanks', { productId: glass.id, qty: 1 })).json();
  const q = await (await post('/api/cart/quote', { designIds: [made.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [made.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  return db().orders.find((x) => x.number === order.number);
}
const at = (placeId) => stock.stockOf(db(), mat, { variantId: vid, placeId }).qty;
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };
const balanced = () => { const b = books(); assert.strictEqual(b.b1300, b.value, '1300 = the stock value'); };
const line = (qty) => [{ materialId: mat, variantId: vid, qty }];
const note = (id) => db().stockNotes.find((n) => n.id === id);

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-plflow-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], designsAll: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  store = app.locals.store;
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  const m = await addMember('mahmoud', ['warehouse']);
  const k = await addMember('karim', ['warehouse']);
  [mahmoud, karim] = [m.token, k.token];
  Object.assign(ids, { mahmoud: m.id, karim: k.id });
  sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0, unitCost: 36 })) });
  assert.strictEqual(open.status, 200, open.text);
  const h = await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' });
  assert.strictEqual(h.status, 201, h.text);
  house = h.json.id;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('one place (today): a receipt, a waste and a count are at «main» and their notes carry no place', async () => {
  const r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: line(2) }, mahmoud);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(note(r.json.note.id).placeId, undefined);
  assert.strictEqual(at('main'), 12);
  // (The storekeeper's waste waits for Management, as his ticks start.)
  const w = await call('/api/admin/warehouse/waste', 'POST', { lines: line(1), reason: 'مكسور' }, mahmoud);
  assert.strictEqual(w.status, 201, w.text);
  assert.deepStrictEqual([note(w.json.note.id).placeId, note(w.json.note.id).status], [undefined, 'waiting']);
  assert.strictEqual((await call(`/api/admin/warehouse/waste/${w.json.note.id}/decide`, 'POST', { approve: true })).status, 200);
  assert.strictEqual(at('main'), 11);
  assert.doesNotMatch(JSON.stringify((await call('/api/admin/activity')).json), / في المخزن| at Warehouse/, 'the log says no place with one place');
  const c = (await call('/api/admin/warehouse/counts', 'GET', undefined, mahmoud)).json;
  assert.strictEqual(c.countAt, undefined, 'no place on the counts screen');
  balanced();
});

test('two places: receiving goes into the place that counts it in (W-87); each storekeeper only at his own', async () => {
  nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [nasr] })).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.mahmoud}`, 'PUT', { places: ['main'] })).status, 200);
  // Karim, with no place said: his own.
  let r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: line(5) }, karim);
  assert.strictEqual(r.status, 201, r.text);
  ids.inNasr = r.json.note.id;
  assert.deepStrictEqual([note(ids.inNasr).placeId, at(nasr), at('main')], [nasr, 5, 11]);
  // Mahmoud can't receive at Nasr City; an unknown place: 404; Management anywhere.
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: line(1), place: nasr }, mahmoud)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: line(1), place: 'p-nope' }, mahmoud)).status, 404);
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: line(1), place: nasr });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(at(nasr), 6);
  assert.match(JSON.stringify((await call('/api/admin/activity')).json), /في مخزن مدينة نصر/);
  // Each sees his place's notes; Management every place's.
  const nos = async (t, q = '') => (await call(`/api/admin/warehouse/receipts${q}`, 'GET', undefined, t)).json.notes.map((n) => n.no);
  assert.deepStrictEqual(await nos(karim), ['IN-0003', 'IN-0002']);
  assert.deepStrictEqual(await nos(mahmoud), ['IN-0001']);
  assert.deepStrictEqual(await nos(owner), ['IN-0003', 'IN-0002', 'IN-0001']);
  assert.deepStrictEqual(await nos(owner, '?place=main'), ['IN-0001']);
  assert.strictEqual((await call('/api/admin/warehouse/receipts?place=main', 'GET', undefined, karim)).status, 403);
  balanced();
});

test('waste and bulk issue at the storekeeper\'s place (W-89); the home counts that place\'s shelf', async () => {
  let r = await call('/api/admin/warehouse/waste', 'POST', { lines: line(2), reason: 'وقع' }, karim);
  assert.strictEqual(r.status, 201, r.text);
  const wst = r.json.note.id;
  assert.deepStrictEqual([note(wst).placeId, note(wst).status, at(nasr)], [nasr, 'waiting', 6]);
  // Waiting, it holds Nasr City's pieces, not Main's (#222 per place).
  const row = async (q) => (await call(`/api/admin/warehouse/items/${mat}?place=${q}`)).json.item.lines.find((l) => l.id === vid);
  assert.deepStrictEqual([(await row(nasr)).wasteHeld, (await row(nasr)).available], [2, 4]);
  assert.deepStrictEqual([(await row('main')).wasteHeld, (await row('main')).available], [0, 11]);
  assert.strictEqual((await call(`/api/admin/warehouse/waste/${wst}/decide`, 'POST', { approve: true })).status, 200);
  assert.deepStrictEqual([at(nasr), at('main')], [4, 11]);
  // (W-95: a blank is never issued in bulk; packaging is, for our packing, from the storekeeper's place.)
  assert.strictEqual((await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: line(1) }, karim)).json.code, 'whBulkBlank');
  const box = (await call('/api/admin/warehouse/items', 'POST', { name: 'Mug box', unit: 'piece', kind: 'packaging' })).json.item.id;
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: box, variantId: '', counted: 0 }] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [{ materialId: box, variantId: '', qty: 3 }] }, karim)).status, 201);
  const boxes = (placeId) => stock.stockOf(db(), box, { placeId }).qty;
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: [{ materialId: box, variantId: '', qty: 1 }] }, karim);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([note(r.json.note.id).placeId, boxes(nasr), boxes('main')], [nasr, 2, 0]);
  assert.strictEqual((await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: [{ materialId: box, variantId: '', qty: 1 }], place: 'main' }, karim)).status, 403);
  // Karim's waste list: his place's only.
  const w = (await call('/api/admin/warehouse/waste', 'GET', undefined, karim)).json;
  assert.deepStrictEqual(w.notes.map((n) => n.no), ['WST-0002']);
  // His home: Nasr City's shelf.
  const home = (await call('/api/admin/warehouse', 'GET', undefined, karim)).json;
  assert.strictEqual(home.items.find((i) => i.id === mat).lines.find((l) => l.id === vid).shelf, 4);
  balanced();
});

test('each place is counted on its own (W-88): Karim counts Nasr City, Mahmoud can\'t touch it', async () => {
  const c = (await call('/api/admin/warehouse/counts', 'GET', undefined, karim)).json;
  assert.strictEqual(c.countAt, nasr);
  let r = await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: mat, variantId: vid }] }, karim);
  assert.strictEqual(r.status, 201, r.text);
  ids.cnt = r.json.note.id;
  assert.strictEqual(note(ids.cnt).placeId, nasr);
  // The same line at Main is free to count at the same time (another place).
  r = await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: mat, variantId: vid }] }, mahmoud);
  assert.strictEqual(r.status, 201, r.text);
  ids.cntMain = r.json.note.id;
  assert.strictEqual(note(ids.cntMain).placeId, undefined);
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${ids.cnt}/lines`, 'POST', { lines: [{ materialId: mat, variantId: vid, counted: 4 }] }, mahmoud)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${ids.cnt}`, 'GET', undefined, mahmoud)).status, 403);
  // Nasr City holds 4; Karim finds 3: the difference waits for Management, then is put in at Nasr City, Main untouched.
  r = await call(`/api/admin/warehouse/counts/${ids.cnt}/lines`, 'POST', { lines: [{ materialId: mat, variantId: vid, counted: 3 }] }, karim);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(note(ids.cnt).lines[0].status, 'waiting');
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${ids.cnt}/decide`, 'POST', { all: 'approve' })).status, 200);
  assert.deepStrictEqual([at(nasr), at('main')], [3, 11]);
  r = await call(`/api/admin/warehouse/counts/${ids.cntMain}/lines`, 'POST', { lines: [{ materialId: mat, variantId: vid, counted: 11 }] }, mahmoud);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(note(ids.cntMain).lines[0].status, 'ok', 'Main\'s 11 match');
  balanced();
});

test('orders: reserved and issued at the production place of the day they were paid (W-84, W-90 point 2)', async () => {
  // (#300: «صرف» issues plain items only, to packing: a plain glass at each place; the mugs are made jobs, reserved for
  // their slips.)
  const glass = (await (await fetch(`${base}/api/products`)).json()).products.find((x) => x.blank);
  const gi = await call('/api/admin/warehouse/items', 'POST', { name: 'Plain glass', unit: 'piece', kind: 'blank', productId: glass.id, suppliers: [{ partyId: sup, price: 20 }] });
  assert.strictEqual(gi.status, 201, gi.text);
  assert.strictEqual((await call(`/api/admin/recipes/${glass.id}`, 'PUT', { recipe: [{ materialId: gi.json.item.id, qty: 1 }] })).status, 200);
  const first = await mugOrder();
  const g1 = await glassOrder(glass);
  // The production place moves to Nasr City: the first orders stay at Main, the next go to Nasr City.
  assert.strictEqual((await call(`/api/admin/warehouse/places/${nasr}/production`, 'POST')).status, 200);
  const second = await mugOrder();
  const g2 = await glassOrder(glass);
  const list = async (t, k) => (await call('/api/admin/warehouse/out', 'GET', undefined, t)).json[k].map((x) => [x.orderNo, x.placeId]);
  assert.deepStrictEqual(await list(mahmoud, 'toSend'), [[first.number, 'main']]);
  assert.deepStrictEqual(await list(karim, 'toSend'), [[second.number, nasr]]);
  assert.deepStrictEqual((await list(owner, 'toSend')).map((x) => x[0]), [first.number, second.number]);
  assert.deepStrictEqual(await list(mahmoud, 'toIssue'), [[g1.number, 'main']]);
  assert.deepStrictEqual(await list(karim, 'toIssue'), [[g2.number, nasr]]);
  assert.deepStrictEqual((await list(owner, 'toIssue')).map((x) => x[0]), [g1.number, g2.number]);
  // (A glass on each place's shelf, counted in there, so nothing is owed.)
  const gl = (await call('/api/admin/warehouse/out')).json.toIssue[0].lines[0];
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: gi.json.item.lines.map((l) => ({ materialId: gl.materialId, variantId: l.id, counted: 0 })) })).status, 200);
  for (const t of [mahmoud, karim]) assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines: [{ ...gl, qty: 1 }] }, t)).status, 201);
  // Reserved where they are: Main's available 10 (11 − 1), Nasr City's 2 (3 − 1).
  const avail = async (place) => (await call(`/api/admin/warehouse/items/${mat}?place=${place}`)).json.item.lines.find((l) => l.id === vid);
  assert.deepStrictEqual([(await avail('main')).reserved, (await avail('main')).available], [1, 10]);
  assert.deepStrictEqual([(await avail(nasr)).reserved, (await avail(nasr)).available], [1, 2]);
  // Karim can't issue Main's order; one note is one place's; Mahmoud issues it from Main, Karim Nasr City's.
  const itemOf = (o) => o.items[0].id;
  assert.strictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId: itemOf(g1) }, karim)).status, 403);
  let r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [itemOf(g1), itemOf(g2)] });
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whIssueTwoPlaces'], 'one note, one place');
  r = await call('/api/admin/warehouse/issue', 'POST', { itemId: itemOf(g1) }, mahmoud);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([note(r.json.note.id).placeId, note(r.json.note.id).to], [undefined, 'packing']);
  r = await call('/api/admin/warehouse/issue', 'POST', { itemId: itemOf(g2) }, karim);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([note(r.json.note.id).placeId, note(r.json.note.id).to], [nasr, 'packing']);
  // (#300: the mugs never: their blanks leave on their slips. Issued before #300, the first took its mug from Main.)
  assert.strictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId: itemOf(first) }, mahmoud)).json.code, 'whIssueMade');
  r = issuedBefore300(store, itemOf(first));
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  assert.deepStrictEqual([at('main'), at(nasr)], [10, 3]);
  // The second, done with nothing issued, takes its mug from Nasr City.
  assert.strictEqual((await madeOutside(call, itemOf(second))).status, 200); // (made at a printer, back and checked: #240)
  assert.deepStrictEqual([at('main'), at(nasr)], [10, 2]);
  // (It went to a printer with no hand-over slip: «اتسلّم للمطبعة/الورشة من غير إيصال», picture ni-w2, W-96; confirmed
  // by someone who works where it was taken.)
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, karim)).json;
  assert.deepStrictEqual(out.usedWithoutNote, []);
  assert.deepStrictEqual(out.noSlip.map((x) => [x.orderNo, x.placeId]), [[second.number, nasr]]);
  assert.deepStrictEqual((await call('/api/admin/warehouse/out', 'GET', undefined, mahmoud)).json.noSlip, [], 'Main\'s storekeeper: not his place');
  assert.strictEqual((await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId: itemOf(second) }, mahmoud)).status, 403);
  r = await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId: itemOf(second) }, karim);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(note(r.json.note.id).placeId, nasr);
  assert.deepStrictEqual([at('main'), at(nasr)], [10, 2], 'nothing moved again');
  balanced();
});

test('«مستني الخامة» at the production place names another place that has the piece (W-89); a transfer, never a block', async () => {
  // Nasr City holds 2; three orders want 3: the third waits, and Main has 10 free.
  const orders = [await mugOrder(), await mugOrder(), await mugOrder()];
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, karim)).json.toSend;
  const last = out.find((x) => x.orderNo === orders[2].number);
  assert.deepStrictEqual(last.waiting.map((w) => [w.short, w.elsewhere]), [[1, [{ placeId: 'main', free: 10 }]]]);
  // (#300: the home's «مستني الخامة» is the part of «صرف»'s count not on the shelf: made jobs are never in it.)
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, karim)).json.todo.waitingStock, 0);
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, mahmoud)).json.todo.waitingStock, 0);
  ids.waiting = orders;
});

test('a workshop\'s slip goes out from the storekeeper\'s place and its unused pieces come back there (W-89)', async () => {
  const o = ids.waiting[0];
  const it = o.items[0].id;
  let r = await call('/api/admin/warehouse/handovers', 'POST', { itemId: it, houseId: house, lines: line(1) }, karim);
  assert.strictEqual(r.status, 201, r.text);
  ids.ho = r.json.note.id;
  assert.deepStrictEqual([note(ids.ho).placeId, at(nasr)], [nasr, 1]);
  // Mahmoud doesn't see it in his list; it comes back to Nasr City by default.
  assert.deepStrictEqual((await call('/api/admin/warehouse/workshops', 'GET', undefined, mahmoud)).json.out.length, 0);
  assert.deepStrictEqual((await call('/api/admin/warehouse/workshops', 'GET', undefined, karim)).json.out.map((n) => n.no), [note(ids.ho).no]);
  r = await call(`/api/admin/warehouse/handovers/${ids.ho}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, unused: 1 }] }, karim);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([note(r.json.note.id).placeId, at(nasr)], [nasr, 2]);
  // Sent again and cancelled: back where it went out from.
  r = await call('/api/admin/warehouse/handovers', 'POST', { itemId: it, houseId: house, lines: line(1), place: 'main' });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(at('main'), 9);
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${r.json.note.id}/cancel`, 'POST', undefined, karim)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${r.json.note.id}/cancel`, 'POST', undefined, mahmoud)).status, 200);
  assert.strictEqual(at('main'), 10);
  balanced();
});
