'use strict';

// «المخزن» stage 3 through the real app (src/warehouse-routes.js stage 3, src/wh-house.js and the `// wh:` wiring in
// src/app.js; docs/warehouse/how-it-works.md §4–6): the hand-over slip's suggested lines, a hand-over by the Operations
// cover, the item no longer reserved nor issued again, the return (good, spoiled, unused), its photo, the item done
// taking nothing more, the gap in Management's «الموافقات» (his alone), the workshop paying (its statement, 2150), a
// hand-over cancelled, what the storekeeper may see, the books (1300 = the stock's value).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { madeOutside, bringBack, answer } = require('./made-outside');
/**
 * Done while its blanks are still out (a job marked back before count first went live, W-103: no flag on its trip,
 * so nothing waits for the storekeeper's count).
 */
async function doneWhileOut(itemId, opts) {
  await bringBack(call, itemId, opts);
  delete store.findItem(itemId).item.house.countFirst;
  return answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}`, 'PATCH', { status: 'printed' }));
}
const { issuedBefore300 } = require('./issued-before-300');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let owner;
let ops;
let opsId;
let keeper;
let houseId;
let store;
let mat;
let vid;
const call = async (url, method = 'GET', body, token = owner) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': raw ? 'image/png' : 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, type: r.headers.get('content-type') };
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
const atHouse = () => stock.stockOf(db(), mat, { variantId: vid, placeId: `h-${houseId}` }).qty;
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), b2150: v('2150'), b5400: v('5400'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-ws-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  store = app.locals.store;
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  const o = await addMember('omar', ['operations']);
  [ops, opsId] = [o.token, o.id];
  keeper = (await addMember('mahmoud', ['warehouse'])).token;
  const h = await call('/api/admin/houses', 'POST', { name: 'Al Nour', whatsapp: '01012345678' });
  assert.strictEqual(h.status, 201, h.text);
  houseId = h.json.id;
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

test('a hand-over from the job\'s panel (the Operations cover), the return with a gap and its photo, charged to the workshop at once; Management makes it ours and back (picture ni-w4a)', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  // The slip's suggested lines: what the item still takes from our shelf.
  let r = await call(`/api/admin/warehouse/handover/plan?itemId=${itemId}`, 'GET', undefined, ops);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.lines.map((l) => [l.materialId, l.variantId, l.qty, l.shelf]), [[mat, vid, 1, 10]]);
  assert.ok(r.json.lines[0].code, 'with its product code');
  assert.strictEqual((await call(`/api/admin/warehouse/handover/plan?itemId=${itemId}&jobId=nope`, 'GET', undefined, ops)).json.code, 'whJob');
  // Operations hands over only as the storekeeper's cover (W-15, W-42).
  const body = { itemId, houseId, due: '2027-01-05', lines: [{ materialId: mat, variantId: vid, qty: 3 }], note: 'one for the sample, one spare' };
  assert.strictEqual((await call('/api/admin/warehouse/handovers', 'POST', body, ops)).status, 403);
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${opsId}`, 'PUT', { issue: true })).status, 200);
  assert.strictEqual((await call('/api/admin/warehouse/handovers', 'POST', { ...body, houseId: 'nope' }, ops)).json.code, 'whHandoverHouse');
  r = await call('/api/admin/warehouse/handovers', 'POST', { ...body, lines: [{ materialId: mat, variantId: vid, qty: 11 }] }, ops);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whNotOnShelf']);
  assert.match(r.json.error, /10/);
  r = await call('/api/admin/warehouse/handovers', 'POST', body, ops);
  assert.strictEqual(r.status, 201, r.text);
  const ho = r.json.note;
  assert.deepStrictEqual([ho.no, ho.status, ho.orderNo, ho.due, ho.by, ho.partyId], ['WS-0001', 'out', order.number, '2027-01-05', 'OMAR', `h-${houseId}`]);
  assert.deepStrictEqual(ho.partyName, { en: 'Al Nour', ar: 'Al Nour' });
  assert.deepStrictEqual([shelf(), atHouse()], [7, 3]);
  // Not reserved, nor issued: the workshop holds it. (#300: a made job is never issued from «صرف» at all.)
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.ok(!out.toIssue.some((x) => x.itemId === itemId));
  assert.ok(!out.toSend.some((x) => x.itemId === itemId), 'nothing left to reserve for its slip');
  assert.strictEqual((await call('/api/admin/warehouse/issue', 'POST', { itemId }, keeper)).json.code, 'whIssueMade');
  // The storekeeper's workshops screen: out, and at the workshop, with no money (W-14).
  let ws = (await call('/api/admin/warehouse/workshops', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(ws.out.map((x) => [x.no, x.lines[0].left]), [['WS-0001', 3]]);
  assert.deepStrictEqual(ws.places.map((p) => [p.partyId, p.pieces, p.lines.length]), [[`h-${houseId}`, 3, 1]]);
  assert.ok(!keysOf(ws).has('value') && !keysOf(ws).has('cost'));
  assert.ok((await call('/api/admin/warehouse/workshops')).json.places[0].value > 0, 'Management sees what it is worth');
  // The slip names the job's product, and the workshop's WhatsApp is known to send it (picture wh-5).
  assert.ok(ws.out[0].productName && ws.out[0].productName.en, 'the job\'s product');
  const homeP = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.parties.find((p) => p.id === `h-${houseId}`);
  assert.strictEqual(homeP.phone, '201012345678', 'as saved: the international form');
  // Back: 1 good (the order's mug), 1 spoiled, 1 unused.
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 4 }] }, keeper)).json.code, 'whBackTooMany');
  const before = books();
  r = await call(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 1, spoiled: 1, unused: 1 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const wr = r.json.note;
  // (No printing in house, picture ni-w4a: the gap is the workshop's as the return is saved, with no decision to wait for.)
  assert.deepStrictEqual([wr.no, wr.status, wr.handoverNo, wr.gap.pieces, r.json.handover.status, wr.decision.byDefault], ['WR-0001', 'done', 'WS-0001', 1, 'back', true]);
  assert.ok(!keysOf(r.json).has('cost') && !keysOf(r.json).has('chargedCost'), 'the storekeeper sees no money');
  assert.deepStrictEqual([shelf(), atHouse()], [8, 0], 'the unused one on our shelf; the spoiled one charged to the workshop');
  let after = books();
  assert.strictEqual(Math.round((after.b2150 - before.b2150) * 100) / 100, 36, 'Dr 2150: off what we owe the workshop, at once');
  assert.strictEqual(after.b1300, after.value);
  // A photo of the spoiled mug, on the return (not on the slip): the default charge is not Management's decision.
  const png = await art(400, 300);
  assert.strictEqual((await call(`/api/admin/warehouse/notes/${ho.id}/photos`, 'POST', png, keeper)).json.code, 'whPhotoNote');
  r = await call(`/api/admin/warehouse/notes/${wr.id}/photos`, 'POST', png, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual(r.json.photos.map((p) => p.n), [1]);
  const img = await call(`/api/admin/warehouse/notes/${wr.id}/photos/1`, 'GET', undefined, owner);
  assert.deepStrictEqual([img.status, img.type], [200, 'image/jpeg']);
  assert.strictEqual((await call(`/api/admin/warehouse/notes/${wr.id}/photos/2`, 'GET', undefined, owner)).status, 404);
  // Done: the order's mug came back good, so nothing more is taken from the shelf.
  assert.strictEqual((await madeOutside(call, itemId, { houseId })).status, 200); // (made at the workshop, back and checked: #240)
  assert.strictEqual(shelf(), 8);
  assert.deepStrictEqual(db().stockMoves.filter((x) => x.itemId === itemId && x.kind === 'use' && !x.undone).map((x) => [x.qty, x.workshop]), [[1, `h-${houseId}`]]);
  // On the workshop's statement in «الموردين والمطابع والورش», at once.
  let party = (await call(`/api/admin/parties/h-${houseId}`)).json;
  assert.deepStrictEqual(party.statement.lines.filter((l) => l.kind === 'gap').map((l) => l.credit), [36]);
  assert.strictEqual(party.summary.balance, -36, 'it owes us for the spoiled mug');
  // The gap: nothing waits; in Management's «الموافقات», his alone to change (W-10).
  const home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.strictEqual(home.todo.gapsWaiting, 0);
  assert.strictEqual((await call('/api/admin/warehouse/gaps', 'GET', undefined, keeper)).status, 403);
  for (const tk of [keeper, ops]) {
    assert.strictEqual((await call(`/api/admin/warehouse/gaps/${wr.id}/change`, 'POST', { pays: 'waste' }, tk)).status, 403);
    assert.strictEqual((await call('/api/admin/warehouse/approvals', 'GET', undefined, tk)).status, 403);
  }
  let gaps = (await call('/api/admin/warehouse/gaps')).json;
  assert.deepStrictEqual(gaps.waiting, []);
  assert.deepStrictEqual(gaps.charged.map((g) => [g.no, g.gap.cost, g.handover.no, g.photos.length, g.decision.chargedCost]), [['WR-0001', 36, 'WS-0001', 1, 36]]);
  let ap = (await call('/api/admin/warehouse/approvals')).json;
  assert.deepStrictEqual([ap.gaps, ap.charged.map((g) => [g.no, g.partyName.en, g.lines.length])], [[], [['WR-0001', 'Al Nour', 1]]]);
  // The decision route is for a gap waiting (one saved before); a change takes the same body, and not what is booked.
  assert.deepStrictEqual([(r = await call(`/api/admin/warehouse/gaps/${wr.id}`, 'POST', { pays: 'waste' })).status, r.json.code], [409, 'whGapDecided']);
  assert.deepStrictEqual([(r = await call(`/api/admin/warehouse/gaps/${wr.id}/change`, 'POST', { pays: 'house' })).status, r.json.code], [409, 'whGapSame']);
  assert.strictEqual((await call(`/api/admin/warehouse/gaps/${wr.id}/change`, 'POST', { lines: [{ materialId: mat, variantId: vid, house: 2 }] })).json.code, 'whGapLines');
  assert.strictEqual((await call('/api/admin/warehouse/gaps/nope/change', 'POST', { pays: 'waste' })).status, 404);
  // «خليها علينا»: our waste (5400), back to what we owe the workshop.
  r = await call(`/api/admin/warehouse/gaps/${wr.id}/change`, 'POST', { pays: 'waste' });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.decision.chargedCost, r.json.note.decision.wastedCost, r.json.note.decision.changes.length], [0, 36, 1]);
  after = books();
  assert.deepStrictEqual([Math.round((after.b2150 - before.b2150) * 100) / 100, Math.round((after.b5400 - before.b5400) * 100) / 100, after.b1300 === after.value], [0, 36, true]);
  party = (await call(`/api/admin/parties/h-${houseId}`)).json;
  assert.deepStrictEqual([party.statement.lines.filter((l) => l.kind === 'gap'), party.summary.balance], [[], 0]);
  // His decision now: off the list, and its photos closed (#227).
  assert.deepStrictEqual((await call('/api/admin/warehouse/approvals')).json.charged, []);
  assert.strictEqual((await call(`/api/admin/warehouse/notes/${wr.id}/photos`, 'POST', png, keeper)).json.code, 'whPhotoDecided');
  // And back to the workshop.
  r = await call(`/api/admin/warehouse/gaps/${wr.id}/change`, 'POST', { pays: 'house' });
  assert.deepStrictEqual([r.status, r.json.note.decision.chargedCost, r.json.note.decision.wastedCost], [200, 36, 0]);
  after = books();
  assert.deepStrictEqual([Math.round((after.b2150 - before.b2150) * 100) / 100, Math.round((after.b5400 - before.b5400) * 100) / 100, after.b1300 === after.value], [36, 0, true]);
  assert.strictEqual((await call(`/api/admin/parties/h-${houseId}`)).json.summary.balance, -36);
  gaps = (await call('/api/admin/warehouse/gaps')).json;
  assert.deepStrictEqual(gaps.decided.map((g) => [g.no, g.decision.byDefault, g.decision.changes.length]), [['WR-0001', true, 2]]);
  ap = (await call('/api/admin/warehouse/approvals')).json;
  assert.deepStrictEqual(ap.charged, []);
  // The activity line says it in words.
  const act = (await call('/api/admin/activity')).json;
  const said = JSON.stringify(act);
  assert.match(said, /WS-0001/);
  assert.match(said, /WR-0001/);
  assert.match(said, /the gap is charged to Al Nour: EGP 36/);
  assert.match(said, /Printer’s or workshop’s gap WR-0001 \(Al Nour, order [^)]*\) changed: our waste EGP 36/);
});

test('a hand-over made by mistake is cancelled (its pieces back on the shelf); due back today is on the home screen', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  const today = require('../src/finance').dayOf(new Date().toISOString()); // (Cairo's day, as the warehouse's)
  let r = await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId, due: today, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const ho = r.json.note;
  assert.ok((await call('/api/admin/warehouse', 'GET', undefined, keeper)).json.todo.workshopsDue >= 1);
  const ws = (await call('/api/admin/warehouse/workshops', 'GET', undefined, keeper)).json;
  assert.ok(ws.out.find((x) => x.id === ho.id).dueToday);
  const s = shelf();
  r = await call(`/api/admin/warehouse/handovers/${ho.id}/cancel`, 'POST', undefined, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.note.status, 'cancelled');
  assert.strictEqual(shelf(), s + 1);
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${ho.id}/cancel`, 'POST', undefined, keeper)).json.code, 'whHandoverCancelled');
  assert.strictEqual((await call('/api/admin/warehouse/handovers/nope/back', 'POST', { lines: [] }, keeper)).status, 404);
  // Reserved again in full, for its next slip (#300: never on «صرف»).
  const out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(out.toSend.find((x) => x.itemId === itemId).lines.map((l) => l.qty), [1]);
  assert.ok(!out.toIssue.some((x) => x.itemId === itemId));
});

test('review, 2 Dec: an issued item is not handed over again; a done item takes what comes back unused, or from a cancelled hand-over', async () => {
  // (Issued before #300: its mug is with production; a hand-over would count it twice. «صرف» no longer issues a made
  // job, so the note is written as the route did then.)
  let order = await mugOrder();
  let itemId = order.items[0].id;
  let s = shelf();
  let r = issuedBefore300(store, itemId);
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  assert.strictEqual(shelf(), s - 1);
  r = await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper);
  assert.deepStrictEqual([r.status, r.json.code, shelf()], [409, 'whIssued', s - 1]);
  assert.deepStrictEqual((await call(`/api/admin/warehouse/handover/plan?itemId=${itemId}`, 'GET', undefined, keeper)).json.lines, [], 'nothing left to hand over');
  // (Two handed over for one mug, done while they are out: it takes nothing then; both back unused: it takes one now.)
  order = await mugOrder();
  itemId = order.items[0].id;
  s = shelf();
  const ho = (await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId, lines: [{ materialId: mat, variantId: vid, qty: 2 }] }, keeper)).json.note;
  assert.strictEqual((await doneWhileOut(itemId, { houseId })).status, 200); // (made at the workshop, back and checked: #240)
  assert.strictEqual(shelf(), s - 2);
  r = await call(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, unused: 2 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(shelf(), s - 1, 'the done mug took its blank once the spares came back');
  assert.deepStrictEqual(db().stockMoves.filter((x) => x.itemId === itemId && x.kind === 'use' && !x.undone).map((x) => [x.qty, Boolean(x.noteId), Boolean(x.workshop)]), [[1, false, false]]);
  // (Cancelled after the item was done: the same.)
  order = await mugOrder();
  itemId = order.items[0].id;
  s = shelf();
  const ho2 = (await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper)).json.note;
  assert.strictEqual((await doneWhileOut(itemId, { houseId })).status, 200); // (made at the workshop, back and checked: #240)
  assert.strictEqual((await call(`/api/admin/warehouse/handovers/${ho2.id}/cancel`, 'POST', undefined, keeper)).status, 200);
  assert.strictEqual(shelf(), s - 1);
  assert.strictEqual((await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper)).json.code, 'whIssued', 'done: not handed over');
  const b = books();
  assert.strictEqual(b.b1300, b.value);
});

test('QA, 3 Dec: an error that says a quantity says it without the number to a storekeeper who doesn\'t see quantities (W-74)', async () => {
  const order = await mugOrder();
  const itemId = order.items[0].id;
  const over = shelf() + 7;
  const tooMany = { itemId, houseId, lines: [{ materialId: mat, variantId: vid, qty: over }] };
  // Seeing quantities: the shelf's number is in the message.
  let r = await call('/api/admin/warehouse/handovers', 'POST', tooMany, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whNotOnShelf']);
  assert.ok(r.json.error.includes(String(shelf())), r.json.error);
  // The «يشوف الكميات» tick off: the same refusal, no number.
  const ticks = (await call('/api/admin/warehouse/ticks')).json.ticks;
  const on = ticks.filter((t) => t.on).map((t) => t.id);
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: on.filter((id) => id !== 'wh.qty') })).status, 200);
  try {
    r = await call('/api/admin/warehouse/handovers', 'POST', tooMany, keeper);
    assert.deepStrictEqual([r.status, r.json.code], [400, 'whNotOnShelfBlind']);
    assert.doesNotMatch(r.json.error.replace(/«[^»]*»/g, ''), /\d/, r.json.error); // (#220: the line's own name, «… 11 oz», may hold digits)
    assert.match(r.json.error, /Blank mug/);
    // Back from a workshop: more than is still out.
    const ho = (await call('/api/admin/warehouse/handovers', 'POST', { itemId, houseId, lines: [{ materialId: mat, variantId: vid, qty: 1 }] }, keeper)).json.note;
    r = await call(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 3 }] }, keeper);
    assert.deepStrictEqual([r.status, r.json.code], [400, 'whBackTooManyBlind']);
    assert.doesNotMatch(r.json.error.replace(/«[^»]*»/g, ''), /\d/, r.json.error); // (#220: the line's own name, «… 11 oz», may hold digits)
    // Management sees the number.
    r = await call(`/api/admin/warehouse/handovers/${ho.id}/back`, 'POST', { lines: [{ materialId: mat, variantId: vid, good: 3 }] });
    assert.deepStrictEqual([r.status, r.json.code], [400, 'whBackTooMany']);
    assert.match(r.json.error, /1/);
  } finally {
    assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on })).status, 200);
  }
});
