'use strict';

// No printing in house: a job done with no slip, through the real app (src/wh-noslip.js and its routes in
// src/warehouse-routes.js; picture 2 «خلصت» من غير إيصال, ni-w2, proposal 7; W-96). A mug sent to a printer with no
// hand-over slip, back and marked «سليمة ✓», takes its blank from the shelf (nothing stops) and is flagged on the home,
// on «صرف» and on the stock item; «اتصرف بدون إذن» keeps a plain glass sold unprinted. «أكّد» makes the slip after the
// fact (who may: wh.workshop at that place); «مش من رفنا» puts the piece back (the printer used its own) or takes it
// from another of our places (who works in both); a closed month refuses putting it back.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside, houseFor } = require('./made-outside');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let app;
let server;
let base;
let dataDir;
let owner;
let ops;
let keeper;
let keeperId;
let karim;
let karimId;
let mat;
let vid;
let glassMat;
let glass;
let house;
let supId;
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
// (Operations sends to the printer and marks it «سليمة ✓»: the move is in their name.)
const asOps = (url, method, body) => call(url, method, body, ops);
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
/** A plain glass sold unprinted (made by nobody: it never goes to a printer or workshop). */
async function glassOrder() {
  const made = await (await post('/api/blanks', { productId: glass.id, qty: 1 })).json();
  const q = await (await post('/api/cart/quote', { designIds: [made.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [made.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const shelf = (placeId = 'main') => stock.stockOf(db(), mat, { variantId: vid, placeId }).qty;
const usesOf = (itemId) => db().stockMoves.filter((x) => x.itemId === itemId && x.kind === 'use');
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); return { b1300: Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100, value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };
const balanced = () => { const b = books(); assert.strictEqual(b.b1300, b.value, '1300 = the stock value'); };
const log = async () => (await call('/api/admin/activity?limit=50')).json.entries;

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-noslip-'));
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], designsAll: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  ops = (await addMember('omar', ['operations'])).token;
  const k = await addMember('mahmoud', ['warehouse']);
  [keeper, keeperId] = [k.token, k.id];
  const k2 = await addMember('karim', ['warehouse']);
  [karim, karimId] = [k2.token, k2.id];
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  supId = sup;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  // (The plain glass: its own blank, counted too.)
  glass = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.blank);
  assert.ok(glass, 'a plain glass product');
  const gi = await call('/api/admin/warehouse/items', 'POST', { name: 'Plain glass', unit: 'piece', kind: 'blank', productId: glass.id, suppliers: [{ partyId: sup, price: 20 }] });
  assert.strictEqual(gi.status, 201, gi.text);
  glassMat = gi.json.item.id;
  assert.strictEqual((await call(`/api/admin/recipes/${glass.id}`, 'PUT', { recipe: [{ materialId: glassMat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: [
    ...item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0, unitCost: 36 })),
    ...gi.json.item.lines.map((l) => ({ materialId: glassMat, variantId: l.id, counted: 5, unitCost: 20 })),
  ] });
  assert.strictEqual(open.status, 200, open.text);
  house = await houseFor(asOps);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('done with no slip: flagged on the home, «صرف» and the stock item, not «اتصرف بدون إذن»; «أكّد» makes the slip after the fact', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await madeOutside(asOps, itemId)).status, 200);
  assert.strictEqual(shelf(), 9, 'nothing stops: its blank taken from Main\'s shelf');
  let home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([home.todo.noSlip, home.todo.noSlipPieces, home.todo.usedWithoutNote], [1, 1, 0]);
  const [row] = home.noSlip;
  assert.deepStrictEqual([row.itemId, row.orderNo, row.count, row.by, row.placeId], [itemId, order.number, 1, 'OMAR', undefined]);
  assert.deepStrictEqual([row.house.houseId, row.house.partyId, row.house.partyName.ar], [house.id, `h-${house.id}`, 'مطبعة التجربة']);
  assert.ok(row.house.sentAt && row.house.backAt);
  const mv = usesOf(itemId)[0];
  assert.deepStrictEqual(row.lines, [{ materialId: mat, variantId: vid, qty: 1, moveId: mv.id, shelf: 9 }], 'the shelf now (before: 10)');
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([out.usedWithoutNote, out.noSlip.map((x) => x.itemId)], [[], [itemId]]);
  let page = (await call(`/api/admin/warehouse/items/${mat}`, 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(page.noSlip.map((n) => [n.noSlip, n.type, n.orderNo, n.by, n.houseName.ar, n.lines]), [[true, 'noslip', order.number, 'OMAR', 'مطبعة التجربة', [{ materialId: mat, variantId: vid, qty: 1 }]]]);
  // Without «يشوف الكميات» (wh.qty): the job, with no numbers.
  const ticks = (await call('/api/admin/warehouse/ticks')).json.ticks;
  assert.ok(ticks.some((t) => t.id === 'wh.qty' && t.on));
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((t) => t.on && t.id !== 'wh.qty').map((t) => t.id) })).status, 200);
  home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.strictEqual(home.noSlip[0].orderNo, order.number);
  assert.ok(!keysOf(home.noSlip).has('qty') && !keysOf(home.noSlip).has('shelf'), 'no numbers');
  assert.strictEqual(home.noSlip[0].count, 1, 'the order\'s own count stays');
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((t) => t.on).map((t) => t.id) })).status, 200);
  // Operations sees it, but doesn't hand over to printers & workshops (wh.workshop): 403.
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, ops)).json.todo.noSlip, 1);
  // And on the order (picture ni-w2, «وعلى الطلب»): the item in «كل الطلبات» carries the flag, for Operations too.
  const flagOn = async () => (await call(`/api/admin/orders?ids=${order.id}`, 'GET', undefined, ops)).json.orders[0].items[0].noSlip;
  const f = await flagOn();
  assert.deepStrictEqual([f.houseId, f.houseName.ar, f.at], [house.id, 'مطبعة التجربة', row.at]);
  assert.strictEqual((await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId }, ops)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId }, ops)).status, 403);
  // Not «اتصرف بدون إذن»: its confirmation doesn't take it.
  assert.strictEqual((await call('/api/admin/warehouse/issue/confirm', 'POST', { itemId }, keeper)).status, 404);
  // «أكّد»: a hand-over slip after the fact in the storekeeper's name, to the printer; nothing moves again.
  const r = await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  const n = r.json.note;
  assert.match(n.no, /^WS-\d{4}$/);
  assert.deepStrictEqual([n.type, n.afterUse, n.status, n.partyId, n.houseId, n.itemId, n.orderNo, n.by, n.usedBy, n.partyName.ar], ['handover', true, 'done', `h-${house.id}`, house.id, itemId, order.number, 'MAHMOUD', 'OMAR', 'مطبعة التجربة']);
  assert.deepStrictEqual(n.lines, [{ materialId: mat, variantId: vid, qty: 1, moveId: mv.id }]);
  assert.strictEqual(shelf(), 9, 'nothing moved again');
  assert.deepStrictEqual(usesOf(itemId).map((x) => [x.id, x.noteId, Boolean(x.undone)]), [[mv.id, n.id, false]]);
  const saved = db().stockNotes.find((x) => x.id === n.id);
  assert.ok(saved.sentAt && saved.usedAt && !saved.placeId);
  const said = (await log()).find((e) => e.summary && /Slip after the fact/.test(e.summary.en));
  assert.match(said.summary.en, new RegExp(`^Slip after the fact ${n.no} to مطبعة التجربة for order ${order.number} \\(done with no slip\\): Blank mug`));
  assert.match(said.summary.ar, new RegExp(`^إيصال بعد التسليم ${n.no} لـمطبعة التجربة لطلب ${order.number}`));
  home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([home.todo.noSlip, home.noSlip], [0, []]);
  assert.strictEqual(await flagOn(), undefined, 'the order\'s card: no flag once confirmed');
  page = (await call(`/api/admin/warehouse/items/${mat}`, 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(page.noSlip, []);
  assert.ok(page.notes.some((x) => x.id === n.id && x.afterUse && x.type === 'handover'), 'the slip on its moves');
  // Not pieces at the printer: none still out.
  const line = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.items.find((i) => i.id === mat).lines.find((l) => l.id === vid);
  assert.ok(Object.values(line.byPlace || {}).every((q) => q <= 1e-9), 'none at a printer or workshop');
  const again = await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId }, keeper);
  assert.deepStrictEqual([again.status, again.json.code], [404, 'whNsGone']);
  balanced();
});

test('«مش من رفنا»: the printer used its own blank (back on the shelf); a plain glass stays «اتصرف بدون إذن»', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await madeOutside(asOps, itemId)).status, 200);
  assert.strictEqual(shelf(), 8);
  // With one place there is no other place to name.
  let r = await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId, place: 'main' }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whNsSamePlace']);
  r = await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId, place: 'p-nope' }, keeper);
  assert.strictEqual(r.status, 404);
  r = await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.itemId, r.json.orderNo, r.json.note], [itemId, order.number, undefined]);
  assert.deepStrictEqual(r.json.back, [{ materialId: mat, variantId: vid, qty: 1, placeId: 'main' }]);
  assert.strictEqual(shelf(), 9, 'back on the shelf');
  const [mv] = usesOf(itemId);
  assert.ok(mv.undone);
  assert.deepStrictEqual([mv.notOurs.house, mv.notOurs.by], [true, 'MAHMOUD']);
  const said = (await log()).find((e) => e.summary && /^Not from our shelf/.test(e.summary.en));
  assert.match(said.summary.en, new RegExp(`^Not from our shelf, order ${order.number}: مطبعة التجربة used its own blanks; back on the shelf: Blank mug`));
  assert.match(said.summary.ar, /استعملت خامتها السادة، والقطع رجعت الرف/);
  assert.deepStrictEqual((await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.noSlip, []);
  assert.strictEqual((await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId }, keeper)).status, 404, 'once');
  balanced();
  // A plain glass sold unprinted, marked done: made by nobody, never out. «اتصرف بدون إذن», as before.
  const g = await glassOrder();
  const gItem = g.items[0].id;
  assert.strictEqual((await call(`/api/admin/items/${gItem}`, 'PATCH', { status: 'printed' }, ops)).status, 200);
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([out.usedWithoutNote.map((x) => x.itemId), out.noSlip], [[gItem], []]);
  assert.strictEqual((await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId: gItem }, keeper)).status, 404);
  r = await call('/api/admin/warehouse/issue/confirm', 'POST', { itemId: gItem }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.type, r.json.note.afterUse], ['issue', true]);
  balanced();
});

test('two places: «مش من رفنا» from another of ours: back at Main, taken at Nasr City, its slip from there; only who works in both', async () => {
  const nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${keeperId}`, 'PUT', { places: ['main'] })).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${karimId}`, 'PUT', { places: [nasr] })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'POST', { partyId: supId, lines: [{ materialId: mat, variantId: vid, qty: 4 }], place: nasr })).status, 201);
  const order = await mugOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await madeOutside(asOps, itemId)).status, 200);
  assert.deepStrictEqual([shelf(), shelf(nasr)], [8, 4]);
  // Each sees the flags of his own place.
  assert.deepStrictEqual((await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.noSlip.map((x) => x.itemId), [itemId]);
  assert.deepStrictEqual((await call('/api/admin/warehouse', 'GET', undefined, karim)).json.noSlip, []);
  assert.strictEqual((await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId, place: nasr }, karim)).status, 403, 'not Karim\'s place: Main');
  assert.strictEqual((await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId, place: nasr }, keeper)).status, 403, 'not Mahmoud\'s: Nasr City');
  assert.deepStrictEqual([shelf(), shelf(nasr)], [8, 4], 'nothing changed');
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${keeperId}`, 'PUT', { places: ['main', nasr] })).status, 200);
  const r = await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId, place: nasr }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([shelf(), shelf(nasr)], [9, 3], 'back at Main, taken at Nasr City');
  const n = r.json.note;
  assert.match(n.no, /^WS-\d{4}$/);
  assert.deepStrictEqual([n.type, n.afterUse, n.placeId, n.partyId, n.by, n.usedBy], ['handover', true, nasr, `h-${house.id}`, 'MAHMOUD', 'OMAR']);
  const uses = usesOf(itemId);
  assert.deepStrictEqual(uses.map((x) => [Boolean(x.undone), x.placeId || 'main', x.noteId || null]), [[true, 'main', null], [false, nasr, n.id]]);
  assert.deepStrictEqual(uses[0].notOurs.placeId, nasr);
  const said = (await log()).find((e) => e.summary && /went from Nasr City store/.test(e.summary.en));
  assert.match(said.summary.en, new RegExp(`^Not from our shelf, order ${order.number}: the pieces went from Nasr City store, back on .+’s shelf; slip after the fact ${n.no} to مطبعة التجربة`));
  assert.match(said.summary.ar, /القطع راحت من مخزن مدينة نصر/);
  assert.deepStrictEqual((await call('/api/admin/warehouse')).json.noSlip, [], 'its slip says it now');
  balanced();
});

test('a closed month: «مش من رفنا» is refused (the pieces were taken then); «أكّد» still makes the slip', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await madeOutside(asOps, itemId)).status, 200);
  // (Taken last month, and last month closed in the books.)
  const now = new Date();
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)).toISOString().slice(0, 7);
  app.locals.store.mutate((d) => {
    const mv = d.stockMoves.find((x) => x.itemId === itemId && x.kind === 'use' && !x.undone);
    mv.date = `${last}-28`;
    d.books = { ...(d.books || {}), closedThrough: last };
  });
  const before = [shelf(), shelf(db().whPlaces[0].id)];
  let r = await call('/api/admin/warehouse/noslip/not-ours', 'POST', { itemId }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whNsClosed']);
  assert.match(r.json.error, new RegExp(last));
  assert.deepStrictEqual([shelf(), shelf(db().whPlaces[0].id)], before, 'nothing moved');
  r = await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.note.afterUse);
  app.locals.store.mutate((d) => { d.books.closedThrough = null; });
});
