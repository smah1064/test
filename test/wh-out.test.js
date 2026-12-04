'use strict';

// «المخزن» stage 2 through the real app (src/warehouse-routes.js stage 2, src/wh-receive.js, src/wh-issue.js and the
// `// wh:` wiring in src/app.js; docs/warehouse/how-it-works.md §7–8): goods received before their bill and Finance's
// bill matched to the note; a bill received against; what paid orders reserve; issuing to packing (#300: plain items
// only; a made job issued before #300 taking nothing more when it is done); «مستني الخامة» on the production list;
// «اتصرف بدون إذن» confirmed; bulk issue; the «to buy» list; who may do what; the books (1300 = the stock's value, 2120
// back to 0).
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
let fin;
let ops;
let keeper;
let opsId;
let sup;
let mat;
let vid;
let store;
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
/** A plain glass sold unprinted (#300: made by nobody, so «صرف» issues it to packing). */
async function glassOrder() {
  const made = await (await post('/api/blanks', { productId: glass.id, qty: 1 })).json();
  const q = await (await post('/api/cart/quote', { designIds: [made.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [made.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const today = () => require('../src/finance').dayOf(new Date().toISOString()); // (Cairo's day, as every money record)
const shelf = () => stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty;
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), b2120: v('2120'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100, owed: (d.stockMoves || []).filter((x) => x.owed > 0 && !x.undone).reduce((s, x) => s + x.owed * x.owedUnit, 0) }; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-out-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], designsAll: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  store = app.locals.store;
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  fin = (await addMember('hoda', ['finance'])).token;
  const o = await addMember('omar', ['operations']);
  [ops, opsId] = [o.token, o.id];
  keeper = (await addMember('mahmoud', ['warehouse'])).token;
  sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  // (#300: the plain glass, sold unprinted: what «صرف» issues to packing.)
  glass = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.blank);
  assert.ok(glass, 'a plain glass product');
  const gi = await call('/api/admin/warehouse/items', 'POST', { name: 'Plain glass', unit: 'piece', kind: 'blank', productId: glass.id, suppliers: [{ partyId: sup, price: 20 }] });
  assert.strictEqual(gi.status, 201, gi.text);
  glassMat = gi.json.item.id;
  assert.strictEqual((await call(`/api/admin/recipes/${glass.id}`, 'PUT', { recipe: [{ materialId: glassMat, qty: 1 }] })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('goods before their bill: counted in by the storekeeper (no prices for them), then Finance\'s bill matched to the note: 2120 cleared', async () => {
  const lines = [{ materialId: mat, variantId: vid, qty: 10 }];
  let r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines }, keeper);
  assert.strictEqual(r.status, 400, 'not before its first count');
  assert.strictEqual(r.json.code, 'whNotOpened');
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: (await call(`/api/admin/warehouse/items/${mat}`)).json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: 0 })) });
  assert.strictEqual(open.status, 200, open.text);
  // Without the tick «يستلم قبل ما الفاتورة تتسجل»: only against a bill.
  const ticks = (await call('/api/admin/warehouse/ticks')).json.ticks;
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((t) => t.on && t.id !== 'wh.receiveEarly').map((t) => t.id) })).status, 200);
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines }, keeper);
  assert.strictEqual(r.status, 403);
  assert.strictEqual(r.json.code, 'whNoEarly');
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: ticks.filter((t) => t.on).map((t) => t.id) })).status, 200);
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, lines, note: 'كرتونة واحدة' }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const note = r.json.note;
  assert.match(note.no, /^IN-0001$/);
  assert.ok(note.waiting);
  assert.ok(!keysOf(r.json).has('price'), 'the storekeeper sees no prices');
  assert.strictEqual(note.lines[0].noBill, 10);
  // A photo of what arrived on the note (its screen, picture wh-3), by whoever receives.
  const photo = async (token) => fetch(`${base}/api/admin/warehouse/notes/${note.id}/photos`, { method: 'POST', headers: { 'Content-Type': 'image/png', Authorization: `Bearer ${token}` }, body: await art(400, 300) });
  const pic = await photo(keeper);
  assert.strictEqual(pic.status, 201, await pic.clone().text());
  assert.deepStrictEqual((await pic.json()).photos.map((p) => p.n), [1]);
  assert.strictEqual((await photo(ops)).status, 403, 'not without «يستلم بضاعة»');
  assert.strictEqual(shelf(), 10);
  let b = books();
  assert.strictEqual(b.b2120, -360, 'Dr 1300 / Cr 2120 at the listed price');
  assert.strictEqual(b.b1300, b.value);
  const list = (await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(list.waitingBill.map((x) => x.no), ['IN-0001']);
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.todo.waitingBill, 1);
  // Finance enters the bill (35 a piece) and matches it to the note.
  assert.strictEqual((await call('/api/admin/bills', 'POST', { partyId: sup, date: today(), lines: [{ materialId: mat, text: '', qty: 10, price: 35 }], receiptId: 'nope' }, fin)).status, 400, 'a note that isn\'t there');
  r = await call('/api/admin/bills', 'POST', { partyId: sup, date: today(), lines: [{ materialId: mat, text: '', qty: 10, price: 35 }], receiptId: note.id }, fin);
  assert.ok([200, 201].includes(r.status), r.text);
  assert.deepStrictEqual(r.json.bill.matched, [{ materialId: mat, qty: 10 }]);
  assert.deepStrictEqual((await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json.waitingBill, []);
  assert.deepStrictEqual((await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json.toReceive, [], 'nothing on the way: the note had it all');
  b = books();
  assert.strictEqual(b.b2120, 0);
  assert.strictEqual(b.b1300, 350);
  assert.strictEqual(b.value, 350);
});

test('a paid order reserves its mug for its slip (#300: never issued from «صرف»); issued before #300, done it takes nothing more; set back by mistake, it stays issued', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  let out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  // (#300: a made job holds its blank for its hand-over slip, never on «صرف»'s list.)
  assert.ok(!out.toIssue.some((x) => x.itemId === itemId), 'not to issue: made at a printer or workshop');
  const row = out.toSend.find((x) => x.itemId === itemId);
  assert.ok(row && !row.waiting, 'reserved for its slip, and on the shelf');
  assert.deepStrictEqual(row.lines, [{ materialId: mat, variantId: vid, qty: 1 }]);
  const home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  const line = home.items.find((i) => i.id === mat).lines.find((l) => l.id === vid);
  assert.deepStrictEqual([line.shelf, line.reserved, line.available], [10, 1, 9]);
  assert.strictEqual(home.todo.toIssue, 0, '#300: no made job is counted as waiting for «صرف»');
  assert.strictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId }, ops)).status, 403, 'Operations only with Management\'s tick');
  let r = await call('/api/admin/warehouse/issue', 'POST', { itemId }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whIssueMade']);
  assert.match(r.json.error, /hand-over slip/, 'its blanks go on the slip');
  assert.strictEqual(shelf(), 10, 'nothing moved');
  // (A shop's data from before #300: the mug issued the old way.)
  r = issuedBefore300(store, itemId);
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  assert.strictEqual(r.json.note.no, 'OUT-0001');
  assert.strictEqual(r.json.note.orderNo, order.number);
  assert.strictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId }, keeper)).json.code, 'whIssueMade');
  assert.strictEqual(issuedBefore300(store, itemId).json.code, 'whIssued');
  assert.strictEqual(shelf(), 9);
  out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.ok(!out.toSend.some((x) => x.itemId === itemId), 'no longer reserved');
  assert.strictEqual((await madeOutside(call, itemId)).status, 200); // (made at a printer, back and checked: #240)
  const uses = () => db().stockMoves.filter((x) => x.itemId === itemId && x.kind === 'use' && !x.undone);
  assert.strictEqual(uses().length, 1, 'done: nothing more taken');
  assert.ok(uses()[0].noteId);
  assert.strictEqual((await call(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued' })).status, 200);
  assert.strictEqual(uses().length, 1, 'set back by mistake: its mug is with production, still issued');
  assert.strictEqual(shelf(), 9);
  assert.deepStrictEqual((await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json.usedWithoutNote, []);
});

test('bulk issue; «مستني الخامة» on the production list; to buy; done with nothing issued: «اتصرف بدون إذن», confirmed', async () => {
  let r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'nowhere', lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper);
  assert.strictEqual(r.json.code, 'whBulkTo');
  // (W-95, the owner's rule of 3 Dec 2026: a blank is never issued in bulk, to our packing or to a printer or workshop:
  // it goes with an order. The shelf is emptied as waste instead.)
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: [{ materialId: mat, variantId: vid, qty: 9 }], note: 'samples' }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whBulkBlank']);
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'house', houseId: 'nope', lines: [{ materialId: mat, variantId: vid, qty: 9 }] }, keeper);
  assert.strictEqual(r.json.code, 'whBulkHouse');
  r = await call('/api/admin/warehouse/waste', 'POST', { reason: 'samples', lines: [{ materialId: mat, variantId: vid, qty: 9 }] });
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(shelf(), 0);
  const mv = db().stockMoves.find((x) => x.noteId === r.json.note.id);
  assert.strictEqual(mv.cost, 315, 'at its first in, first out cost');
  const order = await mugOrder();
  const itemId = order.items[0].id;
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(out.toSend.find((x) => x.itemId === itemId).waiting, [{ materialId: mat, variantId: vid, short: 1 }]);
  const q = (await call('/api/admin/queue')).json;
  const card = q.waiting.find((x) => x.id === itemId);
  assert.deepStrictEqual(card.waitingStock, [{ materialId: mat, variantId: vid, short: 1 }], 'the production card says «مستني الخامة»');
  const buy = (await call('/api/admin/warehouse/tobuy', 'GET', undefined, keeper)).json;
  const l = buy.lines.find((x) => x.materialId === mat && x.variantId === vid);
  assert.deepStrictEqual([l.why, l.need, l.orders, l.partyId], ['short', 1, [order.number], sup]);
  assert.deepStrictEqual(buy.bySupplier.map((g) => g.partyId), [sup]);
  // The supplier's number goes with its list and with the receipts' suppliers: the storekeeper messages it (wh-3, wh-7).
  assert.strictEqual(buy.bySupplier[0].phone, undefined, 'none saved yet');
  const saved = (await call(`/api/admin/parties/${sup}`, 'GET', undefined, fin)).json.party;
  assert.strictEqual((await call(`/api/admin/parties/${sup}`, 'PUT', { ...saved, whatsapp: '01012345678' }, fin)).status, 200);
  const phone = (await call('/api/admin/warehouse/tobuy', 'GET', undefined, keeper)).json.bySupplier[0].phone;
  assert.match(phone, /1012345678$/);
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json.parties.find((p) => p.id === sup).phone, phone);
  // (#300: the home's «مستني الخامة» is the part of «صرف»'s count not on the shelf: plain items only. A made job's is said
  // on its production card and its send.)
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.todo.waitingStock, 0);
  // Never a block: made anyway, with nothing issued. Its mug is owed. It went to a printer with no hand-over slip, so
  // it shows as «اتسلّم للمطبعة/الورشة من غير إيصال» (no printing in house, picture ni-w2, W-96), not as used without a
  // note (which keeps what never went out: test/wh-noslip-routes.test.js), and is confirmed with the slip after the fact.
  assert.strictEqual((await madeOutside(call, itemId)).status, 200); // (made at a printer, back and checked: #240)
  let out2 = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(out2.usedWithoutNote, []);
  assert.deepStrictEqual(out2.noSlip.map((x) => [x.itemId, x.orderNo, x.lines.length]), [[itemId, order.number, 1]]);
  const todo = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.todo;
  assert.deepStrictEqual([todo.usedWithoutNote, todo.noSlip, todo.noSlipPieces], [0, 1, 1]);
  assert.strictEqual((await call('/api/admin/warehouse/issue/confirm', 'POST', { itemId }, keeper)).status, 404, 'not «اتصرف بدون إذن»');
  r = await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.note.afterUse);
  assert.deepStrictEqual([r.json.note.type, r.json.note.status, r.json.note.orderNo], ['handover', 'done', order.number]);
  out2 = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([out2.usedWithoutNote, out2.noSlip], [[], []]);
  assert.strictEqual((await call('/api/admin/warehouse/noslip/confirm', 'POST', { itemId }, keeper)).status, 404);
});

test('a bill received against: Finance\'s bill waits on the way; the storekeeper counts in fewer; a return of the rest comes from what is on the way', async () => {
  let r = await call('/api/admin/bills', 'POST', { partyId: sup, date: today(), lines: [{ materialId: mat, text: '', qty: 5, price: 34 }] }, fin);
  assert.ok([200, 201].includes(r.status), r.text);
  const billId = r.json.bill.id;
  let list = (await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(list.toReceive.map((x) => [x.id, x.onTheWay, x.received]), [[billId, 5, false]]);
  assert.ok(!keysOf(list.toReceive).has('total') && !keysOf(list.toReceive).has('price'), 'no money on the list for the storekeeper');
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, billId, lines: [{ materialId: mat, variantId: vid, qty: 4 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.ok(!r.json.note.waiting, 'all from the bill');
  // (The owed mug from the order made with nothing on the shelf is settled by these, at the bill's price.)
  assert.strictEqual(shelf(), 3);
  list = (await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(list.toReceive.map((x) => [x.onTheWay, x.received]), [[1, true]], 'one billed, not delivered');
  const home = (await call('/api/admin/warehouse')).json;
  assert.strictEqual(home.items.find((i) => i.id === mat).onTheWay, 1);
  r = await call('/api/admin/supplier-returns', 'POST', { partyId: sup, date: today(), amount: 34, materialId: mat, qty: 1, text: 'never delivered' }, fin);
  assert.ok([200, 201].includes(r.status), r.text);
  assert.deepStrictEqual((await call('/api/admin/warehouse/receipts', 'GET', undefined, keeper)).json.toReceive, []);
  assert.strictEqual(shelf(), 3, 'our shelf untouched');
  const b = books();
  assert.strictEqual(b.owed, 0);
  assert.strictEqual(b.b1300, b.value, '1300 = the stock\'s value');
  assert.strictEqual(b.b2120, 0);
});

test('the Operations cover may issue; catalogue may not see receipts; a cancelled order or a missing item can\'t be issued', async () => {
  const order = await glassOrder();
  const itemId = order.items[0].id;
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${opsId}`, 'PUT', { issue: true })).status, 200);
  const r = await call('/api/admin/warehouse/issue', 'POST', { itemId }, ops);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(r.json.note.by, 'OMAR', 'in their own name');
  assert.strictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId: 'nope' }, keeper)).json.code, 'whItemGone');
  const cat = await addMember('cata', ['catalogue']);
  assert.strictEqual((await call('/api/admin/warehouse/receipts', 'GET', undefined, cat.token)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: [] }, fin)).status, 403, 'Finance doesn\'t hand out stock');
});

test('W-67 several orders on one issue note: checked first, the error names the order; to packing (#300: no takers, no made job); the workshop brings the blank', async () => {
  // (Zero stock never stops an issue: the shelf may go below zero. #300: plain glasses, to our packing table.)
  const a = await glassOrder();
  const b = await glassOrder();
  const [ia, ib] = [a.items[0].id, b.items[0].id];
  const notesBefore = db().stockNotes.length;
  const movesBefore = db().stockMoves.length;
  // One already issued: nothing at all changes, and the error says which order.
  let r = await call('/api/admin/warehouse/issue', 'POST', { itemId: ia }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const afterOne = [db().stockNotes.length, db().stockMoves.length];
  r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [ib, ia] }, keeper);
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.json.code, 'whIssuedOrder');
  assert.ok(r.json.error.includes(a.number), r.json.error);
  assert.deepStrictEqual([db().stockNotes.length, db().stockMoves.length], afterOne, 'checked before anything changed');
  assert.ok(afterOne[0] === notesBefore + 1 && afterOne[1] > movesBefore);
  r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [ib, 'nope'] }, keeper);
  assert.strictEqual(r.json.code, 'whItemGoneOrder');
  r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [] }, keeper);
  assert.strictEqual(r.json.code, 'whIssueMany');
  // (#300: no takers: no «استلم» from production people.)
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.strictEqual(out.takers, undefined);
  assert.ok(Array.isArray(out.house));
  // (#300: a made job on the note stops it, naming its order; nothing changes.)
  const m = await mugOrder();
  const before = [db().stockNotes.length, db().stockMoves.length];
  r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [ib, m.items[0].id] }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whIssueMadeOrder']);
  assert.ok(r.json.error.includes(m.number), r.json.error);
  assert.deepStrictEqual([db().stockNotes.length, db().stockMoves.length], before);
  // Two orders on one note, to our packing table, whatever else is sent. (W-95: no printing room; #300: no «استلم».)
  const c = await glassOrder();
  r = await call('/api/admin/warehouse/issue', 'POST', { itemIds: [ib, c.items[0].id], takenBy: opsId, to: 'printing' }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const n = r.json.note;
  assert.deepStrictEqual(n.items.map((x) => x.orderNo), [b.number, c.number]);
  assert.strictEqual(n.itemId, undefined);
  assert.deepStrictEqual([n.takenBy, n.to, n.lines.length], [undefined, 'packing', 2]);
  assert.deepStrictEqual(n.lines.map((l) => l.orderNo), [b.number, c.number]);
  const moves = db().stockMoves.filter((x) => x.noteId === n.id);
  assert.deepStrictEqual(moves.map((x) => x.itemId).sort(), [ib, c.items[0].id].sort(), 'each order\'s own move, one note');
  // The workshop brings the mug: nothing to issue for it, listed under «house».
  assert.strictEqual((await call(`/api/admin/warehouse/items/${mat}/modes`, 'PUT', { variants: [{ id: vid, mode: 'house' }] })).status, 200);
  const d = await mugOrder();
  const o2 = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.ok(!o2.toIssue.some((x) => x.itemId === d.items[0].id));
  assert.ok(!o2.toSend.some((x) => x.itemId === d.items[0].id));
  const h = o2.house.find((x) => x.itemId === d.items[0].id);
  assert.ok(h, 'the workshop brings it');
  assert.strictEqual(h.made, true, '#300: a made job\'s, said on its production card, not on «صرف»');
  assert.deepStrictEqual(h.lines, [{ materialId: mat, variantId: vid, qty: 1 }]);
  assert.strictEqual(h.orderNo, d.number);
  assert.ok(h.productName && h.productName.en !== undefined);
  assert.strictEqual((await call(`/api/admin/warehouse/items/${mat}/modes`, 'PUT', { variants: [] })).status, 200);
});
