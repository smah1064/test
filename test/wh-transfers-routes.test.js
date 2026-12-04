'use strict';

// «المخزن», phase 2, stage 2 through the real app: transfers between our places (src/wh-transfers.js and its routes in
// src/warehouse-routes.js; W-85, W-90 points 8, 9 and 11). Mahmoud (Main) sends, Karim (Nasr City) counts; each only in
// his place; pieces reserved for a paid order are asked first; the gap goes to Management's approvals and is decided as
// our waste; the books: a transfer is never posted, 1300 equals the stock value while goods are on the way, the gap's
// decision is 5400; whoever doesn't see prices never gets a transfer's value.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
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
let fin;
let mat;
let vid;
let nasr;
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
const keysOf = (v, out = new Set()) => { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (!Array.isArray(v)) out.add(k); keysOf(x, out); } return out; };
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
const at = (placeId) => stock.stockOf(db(), mat, { variantId: vid, placeId }).qty;
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), b5400: v('5400'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };
const line = (qty) => [{ materialId: mat, variantId: vid, qty }];

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-tr-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  const m = await addMember('mahmoud', ['warehouse']);
  const k = await addMember('karim', ['warehouse']);
  const f = await addMember('mona', ['finance']);
  [mahmoud, karim, fin] = [m.token, k.token, f.token];
  Object.assign(ids, { mahmoud: m.id, karim: k.id });
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0, unitCost: 36 })) });
  assert.strictEqual(open.status, 200, open.text);
  nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [nasr] })).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.mahmoud}`, 'PUT', { places: ['main'] })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('Mahmoud sends TR-0001 from Main to Nasr City: on the way, still ours; each storekeeper only from his own place', async () => {
  const before = books();
  // Karim can't send from Main, Mahmoud can't from Nasr City; the same place twice, nothing, too many: refused.
  assert.strictEqual((await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: line(2) }, karim)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/transfers', 'POST', { from: nasr, to: 'main', lines: line(2) }, mahmoud)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: 'main', lines: line(2) }, mahmoud)).status, 400);
  assert.strictEqual((await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [] }, mahmoud)).status, 400);
  let r = await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: line(11) }, mahmoud);
  assert.deepStrictEqual([r.status, r.json.error], [400, 'Warehouse holds only 10 of «Blank mug · White 11 oz (325 ml)».']);
  // Finance sees but doesn't send.
  assert.strictEqual((await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: line(2) }, fin)).status, 403);
  r = await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: line(6), note: 'للفرع' }, mahmoud);
  assert.strictEqual(r.status, 201, r.text);
  ids.tr1 = r.json.note.id;
  assert.deepStrictEqual([r.json.note.no, r.json.note.status, r.json.note.fromName.ar, r.json.note.toName.en, r.json.note.lines[0].qty], ['TR-0001', 'sent', 'المخزن', 'Nasr City store', 6]);
  assert.ok(!keysOf(r.json).has('value'), 'no prices for the storekeeper (W-90 point 11)');
  assert.deepStrictEqual([at('main'), at(nasr), at(`t-${ids.tr1}`)], [4, 0, 6]);
  const after = books();
  assert.deepStrictEqual([after.b1300, after.value], [before.b1300, before.value], 'never in the books; 1300 = the stock value with goods on the way');
  assert.strictEqual(after.b1300, after.value);
  // The activity says it.
  assert.match(JSON.stringify((await call('/api/admin/activity')).json), /تحويل TR-0001 المخزن → مخزن مدينة نصر/);
});

test('who sees it: Karim\'s home has it to receive; the list of each place; Management and Finance see its value', async () => {
  const home = (await call('/api/admin/warehouse', 'GET', undefined, karim)).json;
  assert.strictEqual(home.todo.trToReceive, 1);
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, mahmoud)).json.todo.trToReceive, 0, 'Main sends, Nasr City receives');
  // The item at Main and between our places.
  const item = (await call(`/api/admin/warehouse/items/${mat}?place=main`)).json.item;
  assert.deepStrictEqual([item.lines.find((l) => l.id === vid).shelf, item.lines.find((l) => l.id === vid).between], [4, 6]);
  for (const t of [karim, mahmoud]) {
    const l = (await call('/api/admin/warehouse/transfers', 'GET', undefined, t)).json;
    assert.deepStrictEqual(l.sent.map((n) => n.no), ['TR-0001']);
    assert.ok(!keysOf(l).has('value'));
  }
  const asFin = (await call('/api/admin/warehouse/transfers', 'GET', undefined, fin)).json;
  assert.strictEqual(asFin.sent[0].value, 216, '6 × EGP 36');
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr1}`, 'GET', undefined, karim)).json.note.no, 'TR-0001');
  // A place that can't be archived while something is on the way.
  assert.strictEqual((await call(`/api/admin/warehouse/places/${nasr}/archive`, 'POST')).status, 400);
});

test('Karim counts TR-0001: 4 good, 1 broken, 1 missing; the gap waits for Management, then is our waste (5400)', async () => {
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr1}/receive`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 6 }] }, mahmoud)).status, 403, 'counted by the receiving place');
  let r = await call(`/api/admin/warehouse/transfers/${ids.tr1}/receive`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 4, damaged: 1, missing: 3 }] }, karim);
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.json.error, '«Blank mug · White 11 oz (325 ml)»: good, damaged and missing add up to what was sent (6).');
  r = await call(`/api/admin/warehouse/transfers/${ids.tr1}/receive`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 4, damaged: 1 }] }, karim);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.received.lines[0].missing, r.json.note.gap.pieces], ['waiting', 1, 2]);
  assert.deepStrictEqual([at(nasr), at(`t-${ids.tr1}`)], [4, 2]);
  let b = books();
  assert.strictEqual(b.b1300, b.value, 'the gap still ours until decided');
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr1}/receive`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 6 }] }, karim)).status, 409);
  // Management's approvals list it; the home counts it.
  const ap = (await call('/api/admin/warehouse/approvals')).json;
  assert.deepStrictEqual(ap.transfers.map((n) => [n.no, n.gap.cost]), [['TR-0001', 72]]);
  assert.strictEqual((await call('/api/admin/warehouse')).json.todo.trGaps, 1);
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr1}/decide`, 'POST', {}, karim)).status, 403);
  const before = books();
  r = await call(`/api/admin/warehouse/transfers/${ids.tr1}/decide`, 'POST', {});
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.decision.wastedCost], ['received', 72]);
  b = books();
  assert.deepStrictEqual([Math.round((b.b5400 - before.b5400) * 100) / 100, b.b1300], [72, b.value]);
  assert.strictEqual(at(`t-${ids.tr1}`), 0);
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr1}/decide`, 'POST', {})).status, 409);
});

test('pieces reserved for a paid order: asked first, sent when the sender says yes; a transfer sent by mistake is cancelled', async () => {
  await mugOrder();
  // Main holds 4 white mugs, 1 reserved for the order: sending 4 asks first.
  let r = await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: line(4) }, mahmoud);
  assert.strictEqual(r.status, 409, r.text);
  assert.strictEqual(r.json.error, '1 of these pieces are reserved for paid orders («Blank mug · White 11 oz (325 ml)»…). Send them anyway?');
  assert.deepStrictEqual(r.json.reserved.map((x) => [x.qty, x.free, x.reserved]), [[4, 3, 1]]);
  assert.strictEqual(at('main'), 4, 'nothing sent');
  r = await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: line(4), reservedOk: true }, mahmoud);
  assert.strictEqual(r.status, 201, r.text);
  ids.tr2 = r.json.note.id;
  assert.deepStrictEqual(db().stockNotes.find((n) => n.id === ids.tr2).reservedSent.map((x) => x.qty), [1]);
  // Karim can't cancel it (Main sent it); Mahmoud can, before it is counted.
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr2}/cancel`, 'POST', undefined, karim)).status, 403);
  r = await call(`/api/admin/warehouse/transfers/${ids.tr2}/cancel`, 'POST', undefined, mahmoud);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, at('main')], ['cancelled', 4]);
  assert.strictEqual((await call(`/api/admin/warehouse/transfers/${ids.tr2}/cancel`, 'POST', undefined, mahmoud)).status, 409);
  const l = (await call('/api/admin/warehouse/transfers', 'GET', undefined, karim)).json;
  assert.deepStrictEqual([l.sent.length, l.done.map((n) => [n.no, n.status])], [0, [['TR-0002', 'cancelled'], ['TR-0001', 'received']]]);
  const b = books();
  assert.strictEqual(b.b1300, b.value);
});
