'use strict';

// #300 (no printing in house, picture ni-w3; #282 F4) through the real app: «صرف» is for packing only. A made job (made at
// a printer or workshop) is never on «صرف», never counted as waiting for it, and never issued there: its blank waits for
// its hand-over slip (GET …/out `toSend`, for its production card), also after a spoiled blank came back (POD-1016).
// A plain glass sold unprinted and a returned ready-made piece matching an order still are, and an issue note goes to
// our packing table, with no «استلم». Notes issued the old way (before #300) take nothing more when the job is done.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside } = require('./made-outside');
const { issuedBefore300 } = require('./issued-before-300');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let store;
let owner;
let keeper;
let houseId;
let mat;
let vid;
let glass;
let glassMat;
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
async function placeOrder(designId) {
  const q = await (await post('/api/cart/quote', { designIds: [designId] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [designId], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
/** A printed mug: a made job, made at a printer or workshop. */
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data })).status, 204);
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  return placeOrder(r.id);
}
/** A plain glass sold unprinted: made by nobody, packed as it is. */
async function glassOrder() {
  const made = await (await post('/api/blanks', { productId: glass.id, qty: 1 })).json();
  return placeOrder(made.id);
}
const out = async () => (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
const todo = async () => (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.todo;
const ids = (list) => list.map((x) => x.itemId);
const shelf = () => stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty;

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-pack-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], designsAll: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  store = app.locals.store;
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  keeper = (await addMember('mahmoud', ['warehouse'])).token;
  const h = await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' });
  assert.strictEqual(h.status, 201, h.text);
  houseId = h.json.id;
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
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
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('a made job is never on «صرف»: not listed, not counted, refused; a plain glass is, and its note goes to our packing table', async () => {
  const m = await mugOrder();
  const g = await glassOrder();
  const [mi, gi] = [m.items[0].id, g.items[0].id];
  let o = await out();
  assert.deepStrictEqual(ids(o.toIssue), [gi], 'only the plain glass');
  assert.deepStrictEqual(ids(o.toSend), [mi], 'the mug holds its blank for its slip');
  assert.strictEqual(o.takers, undefined, 'no «استلم» from production people');
  // The home's count and the «صرف» tab's badge (toIssue + usedWithoutNote): the glass alone.
  let t = await todo();
  assert.deepStrictEqual([t.toIssue, t.waitingStock, t.usedWithoutNote], [1, 0, 0]);
  // The mug: refused, alone or on a note with others (naming its order), nothing moved.
  const count = () => { const d = db(); return [(d.stockNotes || []).length, (d.stockMoves || []).length]; };
  const before = count();
  let r = await call('/api/admin/warehouse/issue', 'POST', { itemId: mi }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whIssueMade']);
  r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [gi, mi] }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whIssueMadeOrder']);
  assert.ok(r.json.error.includes(m.number), r.json.error);
  assert.deepStrictEqual(count(), before, 'nothing changed');
  // The glass: to our packing table, whatever else is sent.
  r = await call('/api/admin/warehouse/issue', 'POST', { itemId: gi, to: 'printing', takenBy: 'someone' }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const n = db().stockNotes.find((x) => x.id === r.json.note.id);
  assert.deepStrictEqual([n.type, n.to, n.takenBy, n.orderNo, n.lines.map((l) => [l.materialId, l.qty])], ['issue', 'packing', undefined, g.number, [[glassMat, 1]]]);
  o = await out();
  assert.deepStrictEqual([ids(o.toIssue), ids(o.toSend)], [[], [mi]]);
  t = await todo();
  assert.strictEqual(t.toIssue, 0);
  // The mug goes out on its slip, made, back and checked: it takes its blank once, with no note from «صرف».
  assert.strictEqual((await madeOutside(call, mi, { houseId })).status, 200);
  assert.deepStrictEqual(db().stockMoves.filter((x) => x.itemId === mi && x.kind === 'use' && !x.undone).map((x) => x.qty), [1]);
});

test('a returned ready-made piece matching a paid order is still on «صرف» and counted; it is used with its own button', async () => {
  // (W-95: a ready-made piece only comes from a customer's return Management kept: written here as that decision leaves it.)
  store.mutate((d) => {
    const at = new Date().toISOString();
    d.materials.push({ id: 'm-dad', name: 'مج مطبوع «أحسن أب في الدنيا»', unit: 'piece', lowAt: null, suppliers: [], kind: 'ready', mode: 'stock', productId: 'mug', designId: 'lib-dad', gift: true, returned: { noteId: 'rt-0', orderNo: 'POD-0999', itemId: 'it-0' }, variants: require('../src/warehouse').savedVariants(d, require('../src/products').getProduct('mug'), []), createdAt: at });
    stock.addLot(d, { materialId: 'm-dad', qty: 2, unitCost: 10, date: at.slice(0, 10), source: 'readyReturn', at, id: 'm-dad-lot', variantId: 'white|11oz' });
  });
  const m = await mugOrder();
  const mi = m.items[0].id;
  store.mutate((d) => { d.designs[m.items[0].designId].readyFrom = 'lib-dad'; }); // (a ready design, added unchanged)
  const ready = (await call('/api/admin/warehouse/ready', 'GET', undefined, keeper)).json.items;
  assert.deepStrictEqual(ready.map((x) => [x.itemId, x.materialId]), [[mi, 'm-dad']]);
  const o = await out();
  assert.ok(!ids(o.toIssue).includes(mi), 'the order\'s own blank is not issued here');
  assert.strictEqual((await todo()).toIssue, 1, 'the ready piece counts as waiting for «صرف»');
  const r = await call('/api/admin/warehouse/ready', 'POST', { itemId: mi }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.ok(r.json.note.ready);
  assert.deepStrictEqual([(await todo()).toIssue, ids((await out()).toSend).includes(mi)], [0, false], 'used: nothing left to issue or to send');
});

test('F4 (POD-1016): a spoiled blank back from the printer: the job still out never offers «اصرف»; its blank waits for the next slip', async () => {
  const m = await mugOrder();
  const mi = m.items[0].id;
  let r = await call('/api/admin/warehouse/handovers', 'POST', { itemId: mi, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const s = shelf();
  r = await call(`/api/admin/warehouse/handovers/${r.json.note.id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, spoiled: 1 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(shelf(), s, 'the spoiled one stays the printer\'s, charged to it');
  // Reserved again, for the job's next slip; not on «صرف», not counted, and refused there.
  const o = await out();
  assert.ok(!ids(o.toIssue).includes(mi));
  assert.deepStrictEqual(o.toSend.find((x) => x.itemId === mi).lines, [{ materialId: mat, variantId: vid, qty: 1 }]);
  assert.strictEqual((await todo()).toIssue, 0);
  r = await call('/api/admin/warehouse/issue', 'POST', { itemId: mi }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whIssueMade']);
  assert.strictEqual(shelf(), s, 'nothing issued');
  // The next blank leaves on a slip again.
  r = await call('/api/admin/warehouse/handovers', 'POST', { itemId: mi, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(shelf(), s - 1);
  assert.ok(!ids((await out()).toSend).includes(mi), 'the printer holds it now');
});

test('#300 check 1: a made job issued before #300 and not sent yet leaves with no slip lines, and is never counted twice', async () => {
  const m = await mugOrder();
  const mi = m.items[0].id;
  const s = shelf();
  const r = issuedBefore300(store, mi);
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  assert.strictEqual(shelf(), s - 1);
  // Not reserved, not on «صرف»; the send panel puts nothing on a slip for it, and a hand-over is refused.
  const o = await out();
  assert.ok(!ids(o.toIssue).includes(mi) && !ids(o.toSend).includes(mi));
  const panel = (await call(`/api/admin/warehouse/send-slip?jobs=${mi}`, 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(panel.jobs.map((j) => [j.itemId, j.issued, (j.lines || []).length]), [[mi, true, 0]]);
  assert.strictEqual((await call('/api/admin/warehouse/handovers', 'POST', { itemId: mi, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper)).json.code, 'whIssued');
  // Sent, back and checked: it takes nothing more, and is not flagged as handed over with no slip.
  assert.strictEqual((await madeOutside(call, mi, { houseId })).status, 200);
  assert.strictEqual(shelf(), s - 1);
  assert.deepStrictEqual(db().stockMoves.filter((x) => x.itemId === mi && x.kind === 'use' && !x.undone).map((x) => [x.qty, Boolean(x.noteId)]), [[1, true]]);
  const o2 = await out();
  assert.ok(!o2.noSlip.some((x) => x.itemId === mi) && !o2.usedWithoutNote.some((x) => x.itemId === mi));
});
