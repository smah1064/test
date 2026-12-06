'use strict';

// #214: a blank linked to a product holds its paid orders' pieces. What an order reserves, issues and waits for comes
// from the product's recipe (db.recipes, src/stock.js planForItem), so saving a blank linked to a product (src/warehouse.js
// recipeState, src/warehouse-routes.js saveItem): (a) a recipe with no blank line gets this blank, 1 per piece, and the
// activity line says so; (b) a recipe that takes another blank is left as it is, and the item says its product's orders
// take from that one; (c) a recipe that takes this blank: nothing. Never two blanks per piece. Through the real app.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const wh = require('../src/warehouse');

const OPEN = { max: 1e6, ms: 1000 };
let app;
let server;
let base;
let dataDir;
let owner;
const ids = {};
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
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
  const o = await post('/api/orders', { customer: { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const lastActivity = async (action) => {
  const act = (await call('/api/admin/activity')).json;
  return (act.entries || act.items || act.activity || []).filter((x) => x.action === action)[0];
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-214-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [] }));
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('#214 (a) a blank linked to a product whose recipe has no blank: the recipe takes it, 1 per piece (the activity line says so), and a paid order holds it', async () => {
  assert.deepStrictEqual(db().recipes || {}, {}, 'no recipe yet');
  const r = await call('/api/admin/warehouse/items', 'POST', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', productId: 'mug' });
  assert.strictEqual(r.status, 201, r.text);
  ids.mug = r.json.item.id;
  assert.deepStrictEqual(db().recipes.mug, [{ materialId: ids.mug, qty: 1, per: 'piece' }]);
  const line = await lastActivity('POST /api/admin/warehouse/items');
  assert.match(line.summary.en, /added to the recipe of Ceramic Mug: 1 per piece/, JSON.stringify(line.summary));
  assert.match(line.summary.ar, /اتضاف لوصفة .+: ١ لكل قطعة/);
  // (c) The recipe takes this blank: nothing more (never two lines of it), no warning.
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ids.mug}`, 'PUT', { name: 'مج سيراميك أبيض', unit: 'piece', kind: 'blank', note: 'x' })).status, 200);
  assert.deepStrictEqual(db().recipes.mug, [{ materialId: ids.mug, qty: 1, per: 'piece' }]);
  assert.doesNotMatch((await lastActivity('PUT /api/admin/warehouse/items/:id')).summary.en, /recipe/);
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ids.mug}`)).json.item.recipeUse.state, 'this');
  // A paid order of the product holds it now: reserved on its line, for its hand-over slip (#300: a made job, so not on
  // «صرف»).
  const o = await mugOrder();
  const out = (await call('/api/admin/warehouse/out')).json;
  const card = out.toSend.find((x) => x.orderNo === o.number);
  assert.ok(card, 'the order holds its blank');
  assert.ok(!out.toIssue.some((x) => x.orderNo === o.number), 'never issued from «صرف»');
  assert.deepStrictEqual(card.lines.map((l) => [l.materialId, l.qty]), [[ids.mug, 1]]);
  const item = (await call('/api/admin/warehouse')).json.items.find((m) => m.id === ids.mug);
  assert.strictEqual(item.reserved, 1);
});

test('#214 (b) a recipe that takes another blank (an older material) is left as it is; the item and the list say its orders take from that one', async () => {
  let r = await call('/api/admin/materials', 'POST', { name: 'هودي قديم', unit: 'piece', kind: 'blank' });
  assert.strictEqual(r.status, 201, r.text);
  ids.old = r.json.id;
  assert.strictEqual((await call('/api/admin/recipes/hoodie', 'PUT', { recipe: [{ materialId: ids.old, qty: 1 }] })).status, 200);
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'هودي قطن سادة', unit: 'piece', kind: 'blank', productId: 'hoodie' });
  assert.strictEqual(r.status, 201, r.text);
  ids.hood = r.json.item.id;
  assert.deepStrictEqual(db().recipes.hoodie.map((x) => x.materialId), [ids.old], 'never two blanks per piece');
  assert.doesNotMatch((await lastActivity('POST /api/admin/warehouse/items')).summary.en, /recipe/);
  const want = { state: 'other', from: [{ id: ids.old, name: 'هودي قديم' }] };
  assert.deepStrictEqual(r.json.item.recipeUse, want);
  assert.deepStrictEqual((await call(`/api/admin/warehouse/items/${ids.hood}`)).json.item.recipeUse, want, 'the item\'s page');
  assert.deepStrictEqual((await call('/api/admin/warehouse')).json.items.find((m) => m.id === ids.hood).recipeUse, want, 'the Items list');
  // Saved again: still nothing changed.
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ids.hood}`, 'PUT', { name: 'هودي قطن سادة', unit: 'piece', kind: 'blank', note: 'x' })).status, 200);
  assert.deepStrictEqual(db().recipes.hoodie.map((x) => x.materialId), [ids.old]);
  // Not a blank, not linked, archived: nothing said and nothing added. (W-95, the owner's change of 3 Dec 2026: no
  // ready-made pieces in stock any more: that kind is refused.)
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'كاب جاهز', unit: 'piece', kind: 'ready', productId: 'cap', designId: 'mesh-fady' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemKind']);
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF', unit: 'meter', kind: 'supply' });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(r.json.item.recipeUse, undefined);
  assert.strictEqual((db().recipes || {}).cap, undefined);
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'شنطة قماش سادة', unit: 'piece', kind: 'blank', productId: 'tote', archived: true });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual((db().recipes || {}).tote, undefined, 'an archived blank is not put in a recipe');
});

test('#214 a blank linked before the fix (its product\'s recipe has none): the item says so; saved again, the recipe takes it', async () => {
  app.locals.store.mutate((d) => { d.materials.push({ id: 'm-cap', name: 'كاب سادة', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank', mode: 'stock', productId: 'cap', variants: wh.savedVariants(d, require('../src/products').getProduct('cap'), []) }); });
  let item = (await call('/api/admin/warehouse/items/m-cap')).json.item;
  assert.deepStrictEqual(item.recipeUse, { state: 'add', from: [] });
  const r = await call('/api/admin/warehouse/items/m-cap', 'PUT', { name: 'كاب سادة', unit: 'piece', kind: 'blank' });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(db().recipes.cap, [{ materialId: 'm-cap', qty: 1, per: 'piece' }]);
  assert.match((await lastActivity('PUT /api/admin/warehouse/items/:id')).summary.en, /added to the recipe of Baseball Cap: 1 per piece/);
  item = (await call('/api/admin/warehouse/items/m-cap')).json.item;
  assert.strictEqual(item.recipeUse.state, 'this');
  // (Pure: a recipe's line of a supply per printed side, or of a stock item no longer there, is not a blank.)
  const d = { materials: [{ id: 'b', kind: 'blank', productId: 'p' }, { id: 'film', kind: 'supply' }], recipes: { p: [{ materialId: 'film', qty: 0.1, per: 'side' }, { materialId: 'gone', qty: 1, per: 'piece' }] } };
  assert.deepStrictEqual(wh.recipeState(d, d.materials[0]), { state: 'add', from: [] });
  assert.strictEqual(wh.recipeState(d, d.materials[1]), null);
});
