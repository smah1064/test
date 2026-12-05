'use strict';

// No printing in house: the blanks go with the send, on one slip (picture ni-w1a / ni-w1b, proposals 1 and 3;
// src/warehouse-routes.js GET …/send-slip, handOverForSend and POST …/handovers { jobs }; src/wh-house.js cleanSlip /
// applySlip; the `// wh:` wiring in the send route of src/app.js). The send panel's block: what each job takes, what
// the sending place's shelf has, what goes on the slip by default, who hands over; the send with its slip (one note,
// the pieces at the printer, nothing reserved again); a refusal stops the send before anything goes out; who may hand
// over; one slip for two orders from «المخزن», its return per job and the items done.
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
let ops;
let keeper;
let houseId;
let mat;
let vid;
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
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token;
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
  return o.json();
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const shelf = () => stock.stockOf(db(), mat, { variantId: vid, placeId: 'main' }).qty;
const atHouse = () => stock.stockOf(db(), mat, { variantId: vid, placeId: `h-${houseId}` }).qty;
const send = (itemId, body = {}, token = owner) => call(`/api/admin/items/${itemId}/send`, 'POST', { houseId, channel: 'whatsapp', due: today(), formats: ['pdf'], ...body }, token);
const findItem = (itemId) => db().orders.flatMap((o) => o.items).find((i) => i.id === itemId);

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-send-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  ops = await addMember('omar', ['operations']);
  keeper = await addMember('mahmoud', ['warehouse']);
  const h = await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' });
  assert.strictEqual(h.status, 201, h.text);
  houseId = h.json.id;
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 6 : 0 })) });
  assert.strictEqual(open.status, 200, open.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the send panel\'s block: each job\'s blanks, the sending place\'s shelf, what goes on the slip by default, who hands over', async () => {
  const [a, b] = [await mugOrder(), await mugOrder()];
  const [i1, i2] = [a.items[0].id, b.items[0].id];
  const r = await call(`/api/admin/warehouse/send-slip?jobs=${i1},${i2}`, 'GET', undefined, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.canHand, r.json.hander, r.json.place, r.json.places], [true, 'MAHMOUD', 'main', undefined], 'one place: none to choose');
  assert.deepStrictEqual(r.json.jobs.map((j) => [j.itemId, j.orderNo, j.jobId, j.issued]), [[i1, a.number, null, undefined], [i2, b.number, null, undefined]]);
  assert.deepStrictEqual(r.json.jobs.map((j) => j.lines.map((l) => [l.materialId, l.variantId, l.need, l.shelf, l.reserved, l.onSlip, l.short])), [[[mat, vid, 1, 6, 1, 1, undefined]], [[mat, vid, 1, 6, 1, 1, undefined]]]);
  assert.ok(r.json.jobs[0].lines[0].code && r.json.jobs[0].lines[0].name.en, 'named, with its code');
  assert.ok(r.json.jobs[0].productName.en);
  // Operations sends without the tick: it sees the block, and the slip goes to the place's storekeeper (stage 2,
  // proposal 15; test/wh-send-slip-wait.test.js).
  const o2 = await call(`/api/admin/warehouse/send-slip?jobs=${i1}`, 'GET', undefined, ops);
  assert.strictEqual(o2.status, 200, o2.text);
  assert.deepStrictEqual([o2.json.canHand, o2.json.keepers], [false, [r.json.hander]]);
  assert.strictEqual((await call('/api/admin/warehouse/send-slip?jobs=nope', 'GET', undefined, keeper)).json.code, 'whItemGone');
  assert.strictEqual((await call(`/api/admin/warehouse/send-slip?jobs=${i1},${i1}`, 'GET', undefined, keeper)).json.code, 'whSlipJob');
  assert.strictEqual((await call(`/api/admin/warehouse/send-slip?jobs=${i1}~nope`, 'GET', undefined, keeper)).json.code, 'whJob');
});

test('the send with its slip: one slip, the pieces at the printer and not reserved again; a refusal stops the send before anything goes out', async () => {
  const o = await mugOrder();
  const itemId = o.items[0].id;
  const slip = (qty) => ({ slip: { lines: [{ materialId: mat, variantId: vid, qty }] } });
  const before = [shelf(), atHouse()];
  // More than the shelf: refused, and nothing sent (no send recorded, still waiting to be sent).
  let r = await send(itemId, slip(before[0] + 1));
  assert.deepStrictEqual([r.status, r.json.code], [409, 'whNotOnShelf'], r.text);
  assert.ok(!(findItem(itemId).sends || []).length && findItem(itemId).status === 'queued', 'nothing went out');
  // (Operations sending without the tick: the slip waits for the storekeeper's «سلّم», test/wh-send-slip-wait.test.js.)
  // With the slip: sent, and the slip made with it (due back the day agreed).
  r = await send(itemId, { ...slip(2), note: 'one spare' });
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.whatsappUrl);
  assert.deepStrictEqual([r.json.slip.status, r.json.slip.orderNo, r.json.slip.due, r.json.slip.partyId, r.json.slipError], ['out', o.number, today(), `h-${houseId}`, undefined]);
  assert.match(r.json.slip.no, /^WS-\d{4}$/);
  assert.deepStrictEqual([shelf(), atHouse()], [before[0] - 2, before[1] + 2]);
  assert.strictEqual(findItem(itemId).status, 'printing', '«عند المطابع والورش»');
  // Not reserved, and nothing left for a second slip.
  assert.deepStrictEqual((await call(`/api/admin/warehouse/send-slip?jobs=${itemId}`, 'GET', undefined, keeper)).json.jobs[0].lines, []);
  // Sent again (a corrected file) with nothing on the slip: no second slip.
  r = await send(itemId, slip(0));
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.slip, undefined);
  assert.strictEqual(db().stockNotes.filter((n) => n.type === 'handover' && n.itemId === itemId).length, 1);
});

test('one slip for two orders from «المخزن» (picture ni-w1b): each line its order, the return per order, each item done taking nothing more', async () => {
  const [a, b] = [await mugOrder(), await mugOrder()];
  const [i1, i2] = [a.items[0].id, b.items[0].id];
  const lines = [{ itemId: i1, materialId: mat, variantId: vid, qty: 1 }, { itemId: i2, materialId: mat, variantId: vid, qty: 1 }];
  let r = await call('/api/admin/warehouse/handovers', 'POST', { jobs: [{ itemId: i1 }, { itemId: i2 }], houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper);
  assert.strictEqual(r.json.code, 'whSlipJob', 'each line says whose');
  r = await call('/api/admin/warehouse/handovers', 'POST', { jobs: [{ itemId: i1 }, { itemId: i2 }], houseId, due: today(), lines }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const ho = r.json.note;
  assert.deepStrictEqual([ho.orderNo, ho.jobs.map((j) => j.orderNo)], [`${a.number}, ${b.number}`, [a.number, b.number]]);
  assert.ok(ho.jobs.every((j) => j.productName && j.productName.en), 'each job with its product');
  assert.deepStrictEqual(ho.lines.map((l) => [l.itemId, l.orderNo, l.qty, l.left]), [[i1, a.number, 1, 1], [i2, b.number, 1, 1]]);
  const ws = (await call('/api/admin/warehouse/workshops', 'GET', undefined, keeper)).json;
  assert.ok(ws.out.some((x) => x.id === ho.id && x.jobs.length === 2));
  // Back: one good for the first order, the second's missing (charged to the printer).
  r = await call(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ itemId: i1, materialId: mat, variantId: vid, good: 1 }, { itemId: i2, materialId: mat, variantId: vid, missing: 1 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual(r.json.handover.lines.map((l) => [l.itemId, l.good, l.missing, l.left]), [[i1, 1, 0, 0], [i2, 0, 1, 0]]);
  assert.deepStrictEqual(db().stockMoves.filter((x) => x.kind === 'use' && x.workshop && x.noteId === r.json.note.id).map((x) => [x.itemId, x.orderNo]), [[i1, a.number]]);
});

test('a storekeeper who doesn\'t see quantities (W-14): the slip starts at what the job needs, never telling the shelf', async () => {
  const o = await mugOrder();
  const itemId = o.items[0].id;
  const ticks = (await call('/api/admin/warehouse/ticks')).json;
  const on = ticks.ticks.filter((t) => t.on).map((t) => t.id);
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: on.filter((x) => x !== 'wh.qty') })).status, 200);
  try {
    const r = await call(`/api/admin/warehouse/send-slip?jobs=${itemId}`, 'GET', undefined, keeper);
    assert.strictEqual(r.status, 200, r.text);
    const l = r.json.jobs[0].lines[0];
    assert.deepStrictEqual([l.onSlip, l.need, l.shelf, l.reserved, l.short, l.elsewhere], [1, undefined, undefined, undefined, undefined, undefined]);
  } finally {
    assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on })).status, 200);
  }
});

// #282 point 6 (the UI/UX account, 4 Dec): the job's row in «الإنتاج» said «على الرف ٣٠» and the block «على الرف ٢٩» for
// the same blank: the block took off a piece held by the storekeeper's waste waiting for Management (#222), the row (the
// item's line in «المخزن») didn't. Now both say the shelf; the block says what waste holds of it, and only the rest goes on
// the slip, by default and when sent.
test('#282 point 6: the block\'s shelf is the item line\'s, as the job\'s row says it; waste waiting is said apart and never goes on the slip', async () => {
  const o = await mugOrder();
  const itemId = o.items[0].id;
  const before = shelf();
  assert.ok(before >= 2, `${before} on the shelf`);
  const w = await call('/api/admin/warehouse/waste', 'POST', { lines: [{ materialId: mat, variantId: vid, qty: before }], reason: 'cracked in the box' }, keeper);
  assert.strictEqual(w.status, 201, w.text);
  assert.strictEqual(w.json.note.status, 'waiting', 'the storekeeper\'s waste waits for Management');
  try {
    const line = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.items.find((m) => m.id === mat).lines.find((l) => l.id === vid);
    const r = await call(`/api/admin/warehouse/send-slip?jobs=${itemId}`, 'GET', undefined, keeper);
    assert.strictEqual(r.status, 200, r.text);
    const l = r.json.jobs[0].lines[0];
    assert.deepStrictEqual([l.shelf, l.wasteHeld], [line.shelf, line.wasteHeld], 'the same shelf as the job\'s row (the item\'s line)');
    assert.deepStrictEqual([l.shelf, l.wasteHeld, l.onSlip, l.short], [before, before, 0, 1], 'all held: nothing on the slip by default, short by what it needs');
    // Sent with a piece the waste holds: refused, as before (#222).
    const s = await send(itemId, { slip: { lines: [{ materialId: mat, variantId: vid, qty: 1 }] } });
    assert.deepStrictEqual([s.status, s.json.code], [409, 'whWasteHeld'], s.text);
    // A storekeeper who doesn't see quantities: neither number (W-14).
    const on = (await call('/api/admin/warehouse/ticks')).json.ticks.filter((t) => t.on).map((t) => t.id);
    assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: on.filter((x) => x !== 'wh.qty') })).status, 200);
    try {
      const b = (await call(`/api/admin/warehouse/send-slip?jobs=${itemId}`, 'GET', undefined, keeper)).json.jobs[0].lines[0];
      assert.deepStrictEqual([b.shelf, b.wasteHeld], [undefined, undefined]);
    } finally {
      assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on })).status, 200);
    }
  } finally {
    assert.strictEqual((await call(`/api/admin/warehouse/waste/${w.json.note.id}/decide`, 'POST', { approve: false, why: 'test' })).status, 200);
  }
  const l2 = (await call(`/api/admin/warehouse/send-slip?jobs=${itemId}`, 'GET', undefined, keeper)).json.jobs[0].lines[0];
  assert.deepStrictEqual([l2.shelf, l2.wasteHeld, l2.onSlip], [before, undefined, 1], 'nothing held: no word about it');
});
