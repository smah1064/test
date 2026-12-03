'use strict';

// «المخزن» stage 4 through the real app (src/warehouse-routes.js stage 4, src/wh-control.js and the `// wh:` wiring in
// src/app.js; docs/warehouse/how-it-works.md §4–6): a blind count by the storekeeper whose difference waits for
// Management (his alone to decide; still blind once saved), Management's own count put in at once, waste with its photo waiting for his yes, a
// customer return once the order is shipped or cancelled, a ready-made piece only for a ready design, the home's to-dos,
// what the storekeeper may see, the books (1300 = the stock's value).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside } = require('./made-outside');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let owner;
let keeper;
let mat;
let vid;
const call = async (url, method = 'GET', body, token = owner) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': raw ? 'image/png' : 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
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
const shelf = () => stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty;
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), b5400: v('5400'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-ctl-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  keeper = (await addMember('mahmoud', ['warehouse'])).token;
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0 })) });
  assert.strictEqual(open.status, 200, open.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('a blind count by the storekeeper: the difference waits for Management, his alone; his own count goes in at once', async () => {
  let r = await call('/api/admin/warehouse/counts', 'GET', undefined, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.spot.lines.length >= 1 && r.json.spot.lines.length <= 5);
  assert.ok(r.json.lines.some((l) => l.materialId === mat && l.variantId === vid && l.name.en.startsWith('Blank mug') && l.code), 'named, with its code');
  assert.strictEqual(r.json.month.due.slice(0, 7), r.json.month.month);
  assert.strictEqual((await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: 'nope', variantId: '' }] }, keeper)).json.code, 'whCountLine');
  r = await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: mat, variantId: vid }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const cnt = r.json.note;
  assert.match(cnt.no, /^CNT-/);
  assert.ok(!keysOf(r.json).has('system') && !keysOf(r.json).has('diff'), 'blind (W-48)');
  assert.ok(!keysOf((await call(`/api/admin/warehouse/counts/${cnt.id}`, 'GET', undefined, keeper)).json).has('system'));
  // (9 found, 10 in the system: the storekeeper's «فرق الجرد محتاج موافقة» is ticked from the start.)
  r = await call(`/api/admin/warehouse/counts/${cnt.id}/lines`, 'POST', { lines: [{ materialId: mat, variantId: vid, counted: 9 }] }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.lines[0].status, r.json.note.lines[0].counted], ['waiting', 'waiting', 9]);
  assert.ok(!keysOf(r.json).has('system') && !keysOf(r.json).has('diff') && !keysOf(r.json).has('value'), 'still blind once saved: the system\'s number is Management\'s (W-48)');
  assert.strictEqual(shelf(), 10, 'nothing moves before Management decides');
  // (Blind on the stock item's page too: review, 2 Dec.)
  const page = (await call(`/api/admin/warehouse/items/${mat}`, 'GET', undefined, keeper)).json;
  assert.ok(page.notes.some((x) => x.id === cnt.id));
  assert.ok(!keysOf(page.notes).has('system') && !keysOf(page.notes).has('diff') && !keysOf(page.notes).has('tries'));
  assert.ok(keysOf((await call(`/api/admin/warehouse/items/${mat}`)).json.notes).has('system'), 'Management sees it');
  // (A line is in one count at a time.)
  r = await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: mat, variantId: vid }] });
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whCountBusy']);
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${cnt.id}/lines`, 'POST', { lines: [{ materialId: mat, variantId: vid, counted: 8 }] }, keeper)).json.code, 'whCountClosed');
  let home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.strictEqual(home.todo.countsWaiting, 1);
  assert.strictEqual((await call('/api/admin/warehouse/approvals', 'GET', undefined, keeper)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${cnt.id}/decide`, 'POST', { all: 'approve' }, keeper)).status, 403);
  const ap = (await call('/api/admin/warehouse/approvals')).json;
  assert.deepStrictEqual(ap.counts.map((c) => [c.no, c.lines[0].diff, c.lines[0].value]), [[cnt.no, -1, 36]]);
  // On «الموافقات»'s badge too (Management's alone): one more waiting.
  const waitingNow = async (token) => (await call('/api/admin/session', 'GET', undefined, token)).json.pendingApprovals;
  const badge = await waitingNow(owner);
  assert.strictEqual(await waitingNow(keeper), 0);
  const before = books();
  r = await call(`/api/admin/warehouse/counts/${cnt.id}/decide`, 'POST', { all: 'approve' });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.lines[0].status, shelf()], ['done', 'applied', 9]);
  assert.strictEqual(await waitingNow(owner), badge - 1, 'decided: off the badge');
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${cnt.id}/decide`, 'POST', { all: 'approve' })).status, 409);
  let after = books();
  assert.deepStrictEqual([Math.round((after.b5400 - before.b5400) * 100) / 100, after.b1300], [36, after.value]);
  home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.strictEqual(home.todo.countsWaiting, 0);
  // (Management's own count: no flag, put in at once.)
  const mine = (await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: mat, variantId: vid }] })).json.note;
  r = await call(`/api/admin/warehouse/counts/${mine.id}/lines`, 'POST', { lines: [{ materialId: mat, variantId: vid, counted: 10 }] });
  assert.deepStrictEqual([r.json.note.status, r.json.note.lines[0].status, r.json.note.lines[0].value, shelf()], ['done', 'applied', 36, 10]);
  after = books();
  assert.strictEqual(after.b1300, after.value);
});

test('waste with its photo waits for Management\'s yes; a customer return once the order is cancelled; a ready-made piece only for a ready design', async () => {
  assert.strictEqual((await call('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: mat, variantId: vid, qty: 1 }], reason: '' }, keeper)).json.code, 'whWasteReason');
  let r = await call('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: mat, variantId: vid, qty: 1 }], reason: 'cracked in the oven' }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const wst = r.json.note;
  assert.deepStrictEqual([wst.no, wst.status, wst.reason], ['WST-0001', 'waiting', 'cracked in the oven']);
  assert.strictEqual(shelf(), 10);
  r = await call(`/api/admin/warehouse/notes/${wst.id}/photos`, 'POST', await art(400, 300), keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.todo.wasteWaiting, 1);
  const ap = (await call('/api/admin/warehouse/approvals')).json;
  assert.deepStrictEqual(ap.waste.map((w) => [w.no, w.lines[0].value, w.photos.length]), [['WST-0001', 36, 1]]);
  assert.strictEqual((await call(`/api/admin/warehouse/waste/${wst.id}/decide`, 'POST', { approve: true }, keeper)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/waste/${wst.id}/decide`, 'POST', {})).status, 400);
  r = await call(`/api/admin/warehouse/waste/${wst.id}/decide`, 'POST', { approve: true });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.decided.approve, shelf()], ['done', true, 9]);
  assert.strictEqual((await call(`/api/admin/warehouse/waste/${wst.id}/decide`, 'POST', { approve: false })).json.code, 'whWasteDecided');
  // (A customer return: the mug made for the order comes back once the order is cancelled.)
  const order = await mugOrder();
  const itemId = order.items[0].id;
  // (Not a ready design: no ready-made piece for it.)
  assert.deepStrictEqual((await call('/api/admin/warehouse/ready', 'GET', undefined, keeper)).json.items, []);
  assert.strictEqual((await call('/api/admin/warehouse/ready', 'POST', { itemId }, keeper)).json.code, 'whNoReady');
  assert.strictEqual((await madeOutside(call, itemId)).status, 200); // (made at a printer, back and checked: #240)
  assert.strictEqual(shelf(), 8);
  r = await call(`/api/admin/warehouse/returns?itemId=${itemId}`, 'GET', undefined, keeper);
  assert.deepStrictEqual([r.json.shipped, r.json.lines.map((l) => [l.variantId, l.qty])], [false, [[vid, 1]]]);
  const body = { itemId, lines: [{ materialId: mat, variantId: vid, qty: 1, to: 'stock' }], reason: 'the customer refused it' };
  assert.strictEqual((await call('/api/admin/warehouse/returns', 'POST', body, keeper)).json.code, 'whReturnNotShipped');
  assert.strictEqual((await call(`/api/admin/orders/${order.id}/cancel`, 'POST', { reason: 'the customer refused it' })).status, 200);
  // (W-95, the owner's correction of 3 Dec 2026: a made (printed) mug never goes back as a blank: it waits for
  // Management, «احتفظ بيها كمنتج جاهز» or «هالك».)
  assert.strictEqual((await call(`/api/admin/warehouse/returns?itemId=${itemId}`, 'GET', undefined, keeper)).json.made, true);
  r = await call('/api/admin/warehouse/returns', 'POST', body, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([r.json.note.no, r.json.note.orderNo, r.json.note.lines[0].to, r.json.note.status, shelf()], ['RT-0001', order.number, 'decide', 'waiting', 8]);
  assert.ok(!keysOf(r.json).has('unitCost'), 'no money for the storekeeper');
  assert.strictEqual((await call('/api/admin/warehouse/returns', 'POST', body, keeper)).json.code, 'whReturnNothing');
  const waiting = (await call('/api/admin/warehouse/approvals')).json.returns;
  assert.deepStrictEqual(waiting.map((x) => [x.no, x.orderNo, x.lines[0].blankCost]), [['RT-0001', order.number, 36]]);
  assert.ok(waiting[0].cost >= 36, 'its full cost: the blank and the printer\'s or workshop\'s part');
  assert.strictEqual(require('../src/wh-control').returnsWaiting(db()), 1);
  assert.strictEqual((await call(`/api/admin/warehouse/returns/${r.json.note.id}/decide`, 'POST', { keep: true }, keeper)).status, 403, 'Management only');
  const kept = await call(`/api/admin/warehouse/returns/${r.json.note.id}/decide`, 'POST', { keep: true });
  assert.strictEqual(kept.status, 200, kept.text);
  assert.deepStrictEqual([kept.json.note.lines[0].to, kept.json.item.kind, kept.json.item.returned.orderNo, shelf()], ['kept', 'ready', order.number, 8], 'a ready-made piece, not a blank');
  assert.strictEqual(stock.stockOf(db(), kept.json.item.id).value, waiting[0].cost, 'at its full cost');
  assert.strictEqual((await call(`/api/admin/warehouse/returns/${r.json.note.id}/decide`, 'POST', { keep: false })).json.code, 'whReturnDecided');
  const b = books();
  assert.strictEqual(b.b1300, b.value);
  const said = JSON.stringify((await call('/api/admin/activity')).json);
  for (const no of ['CNT-', 'WST-0001', 'RT-0001']) assert.ok(said.includes(no), no);
});

// ---------- Fixes of 3 Dec 2026 (QA) ----------
/** A stock item of its own for a fix's test, first counted: { id, line } (an item with no product: one line, ''). */
async function ownItem(name, counted, unit = 'piece') {
  const r = await call('/api/admin/warehouse/items', 'POST', { name, unit, kind: 'packaging', lowAt: null, suppliers: [] });
  assert.strictEqual(r.status, 201, r.text);
  const id = r.json.item.id;
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: id, variantId: '', counted }] });
  assert.strictEqual(open.status, 200, open.text);
  return { id, line: [{ materialId: id, variantId: '' }] };
}
const onShelf = (id) => stock.stockOf(db(), id, { placeId: 'main' }).qty;

test('#222: waiting waste holds its pieces through the app: a second report and a bulk issue are refused saying what is free; not available', async () => {
  const box = await ownItem('Gift box', 10);
  const lines = (qty) => box.line.map((l) => ({ ...l, qty }));
  let r = await call('/api/admin/warehouse/waste', 'POST', { lines: lines(6), reason: 'crushed' }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const wst = r.json.note;
  assert.strictEqual(wst.status, 'waiting');
  // (The second report of 6: only 4 are free.)
  r = await call('/api/admin/warehouse/waste', 'POST', { lines: lines(6), reason: 'crushed' }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whWasteHeld'], r.text);
  assert.match(r.json.error, new RegExp(`6 of «Gift box» are held by waste waiting for Management \\(${wst.no}\\): only 4 are free`));
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: lines(5) }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whWasteHeld'], r.text);
  const page = (await call(`/api/admin/warehouse/items/${box.id}`)).json.item;
  assert.deepStrictEqual([page.shelf, page.wasteHeld, page.available], [10, 6, 4]);
  assert.strictEqual((await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: lines(4) }, keeper)).status, 201);
  // (Approved: the 6 leave the shelf once, never below zero.)
  r = await call(`/api/admin/warehouse/waste/${wst.id}/decide`, 'POST', { approve: true });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(onShelf(box.id), 0);
  const b = books();
  assert.strictEqual(b.b1300, b.value);
});

test('#226: a count in progress is cancelled from its screen by whoever may count, said in the activity; not once a difference waits', async () => {
  const bag = await ownItem('Paper bag', 12);
  let r = await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: bag.line }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const cnt = r.json.note;
  const maker = (await addMember('nour', ['catalogue'])).token;
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${cnt.id}/cancel`, 'POST', {}, maker)).status, 403, 'only whoever may count');
  r = await call(`/api/admin/warehouse/counts/${cnt.id}/cancel`, 'POST', {}, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.status, r.json.note.cancelled.by, r.json.note.lines[0].status], ['cancelled', 'MAHMOUD', 'cancelled']);
  const list = (await call('/api/admin/warehouse/counts', 'GET', undefined, keeper)).json;
  assert.ok(!list.open.some((x) => x.id === cnt.id) && list.done.some((x) => x.id === cnt.id && x.status === 'cancelled'));
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${cnt.id}/cancel`, 'POST', {}, keeper)).json.code, 'whCountCancelled');
  const said = JSON.stringify((await call('/api/admin/activity')).json);
  assert.ok(said.includes(`لغى الجرد ${cnt.no}`) && said.includes(`Cancelled count ${cnt.no}`), 'in the activity');
  // (The line is free: counted again, 11 found; the difference waits for Management, so it can't be cancelled.)
  const again = (await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: bag.line }, keeper)).json.note;
  assert.strictEqual((await call(`/api/admin/warehouse/counts/${again.id}/lines`, 'POST', { lines: [{ ...bag.line[0], counted: 11 }] }, keeper)).status, 200);
  r = await call(`/api/admin/warehouse/counts/${again.id}/cancel`, 'POST', {});
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whCountWaits']);
});

test('#227: no photo on a waste once Management decided it (approved or rejected); waste taken at once still gets its photo', async () => {
  const cup = await ownItem('Paper cup', 20);
  const lines = (qty) => cup.line.map((l) => ({ ...l, qty }));
  const photoOn = async (id, tk = keeper) => call(`/api/admin/warehouse/notes/${id}/photos`, 'POST', await art(400, 300), tk);
  for (const approve of [false, true]) {
    const w = (await call('/api/admin/warehouse/waste', 'POST', { lines: lines(2), reason: 'torn' }, keeper)).json.note;
    assert.strictEqual((await photoOn(w.id)).status, 201, 'waiting: its photo');
    assert.strictEqual((await call(`/api/admin/warehouse/waste/${w.id}/decide`, 'POST', { approve, why: 'seen' })).status, 200);
    const r = await photoOn(w.id);
    assert.deepStrictEqual([r.status, r.json.code], [409, 'whPhotoDecided'], r.text);
    assert.match(r.json.error, new RegExp(`${w.no}`));
    assert.strictEqual((await photoOn(w.id, owner)).status, 409, 'Management too');
    assert.strictEqual(db().stockNotes.find((x) => x.id === w.id).photos.length, 1, 'nothing added');
  }
  // (Taken at once: no decision to wait for; its photo comes right after it is saved.)
  const now = (await call('/api/admin/warehouse/waste', 'POST', { lines: lines(1), reason: 'torn' })).json.note;
  assert.strictEqual(now.status, 'done');
  assert.strictEqual((await photoOn(now.id, owner)).status, 201);
});

test('#225: Management\'s reason for rejecting waste reaches the storekeeper with it, and the activity says it', async () => {
  const cap = await ownItem('Bottle cap', 8);
  const w = (await call('/api/admin/warehouse/waste', 'POST', { lines: cap.line.map((l) => ({ ...l, qty: 3 })), reason: 'bent' }, keeper)).json.note;
  assert.strictEqual((await call(`/api/admin/warehouse/waste/${w.id}/decide`, 'POST', { approve: false, why: 'they are fine, use them' })).status, 200);
  const mine = (await call('/api/admin/warehouse/waste', 'GET', undefined, keeper)).json.notes.find((x) => x.id === w.id);
  assert.deepStrictEqual([mine.status, mine.decided.why], ['rejected', 'they are fine, use them']);
  const said = JSON.stringify((await call('/api/admin/activity')).json);
  assert.ok(said.includes(`Waste ${w.no} rejected: they are fine, use them`) && said.includes(`هالك ${w.no} اترفض: they are fine, use them`), 'the reason in the activity');
});

test('#216: an item counted in pieces refuses fractions through the app, saying so: the first count, a count, waste', async () => {
  const r0 = await call('/api/admin/warehouse/items', 'POST', { name: 'Gift card', unit: 'piece', kind: 'packaging', lowAt: null, suppliers: [] });
  const id = r0.json.item.id;
  let r = await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: id, variantId: '', counted: '٢٫٥' }] });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whWhole'], r.text);
  assert.match(r.json.error, /«Gift card» is counted in pieces: write a whole number/);
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: id, variantId: '', counted: 6 }] })).status, 200);
  const cnt = (await call('/api/admin/warehouse/counts', 'POST', { kind: 'free', lines: [{ materialId: id, variantId: '' }] }, keeper)).json.note;
  r = await call(`/api/admin/warehouse/counts/${cnt.id}/lines`, 'POST', { lines: [{ materialId: id, variantId: '', counted: 5.5 }] }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whWhole'], r.text);
  r = await call('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: id, variantId: '', qty: 0.5 }], reason: 'bent' }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whWhole'], r.text);
});
