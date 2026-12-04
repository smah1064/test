'use strict';

// Get help after delivery (owner's option B, 29 Nov): once an order has shipped or been delivered, its customer reports a
// problem with an item (what happened, up to 4 photos, a note) within 7 days of delivery; after that only "Talk to us".
// Management sees the reports (with the design and the photos), marks them looking, replies, and solves them; Today
// counts the new ones.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { sendOut, madeOutside } = require('./made-outside');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas St' };
let server;
let base;
let dataDir;
let owner;
const call = async (url, method = 'GET', body, headers = {}) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, headers: r.headers };
};
const as = (token) => ({ Authorization: `Bearer ${token}` });
async function start() {
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], problems: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  // (problems: open here. The per-visitor counts now really survive a restart (#96), and this file restarts the app and
  // sends more than the 15 reports one visitor may send in ten minutes. The photos limit is tested below as it is.)
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
}
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-help-'));
  await start();
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function order() {
  const d = await call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
  for (const name of d.json.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${d.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.json.uploadToken }, body });
  }
  await fetch(`${base}/api/designs/${d.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.json.uploadToken } });
  const q = await call('/api/cart/quote', 'POST', { designIds: [d.json.id] });
  const o = await call('/api/orders', 'POST', { customer: CUSTOMER, designIds: [d.json.id], expectedTotal: q.json.total });
  assert.strictEqual(o.status, 201, o.text);
  // Made at a printer, back and checked («سليمة ✓»): ready to ship (an order ships once every piece is done, #245).
  for (const it of o.json.items) assert.strictEqual((await madeOutside((url, method, body) => call(url, method, body, as(owner)), it.id)).status, 200);
  return o.json;
}
const delivered = async (o) => {
  const r = await call(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', delivered: true }, as(owner));
  assert.strictEqual(r.status, 200, r.text);
};
const mine = (o) => ({ 'x-order-key': o.key });

test('before it ships: no help to report; after delivery: a report with photos and a note, seen on the order page', async () => {
  const o = await order();
  let page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.deepStrictEqual(page.help, { open: false, until: null });
  assert.deepStrictEqual(page.problems, []);
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'print' }, mine(o))).status, 409, 'not shipped yet');
  await delivered(o);
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.help.open, true);
  assert.ok(Date.parse(page.help.until) > Date.now() + 6.9 * 864e5);
  // Only the order's own customer.
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'print' })).status, 403);
  // What is refused.
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'nope' }, mine(o))).status, 400);
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'other' }, mine(o))).status, 400, 'something else needs a few words');
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: 'nope', kind: 'print' }, mine(o))).status, 400);
  const r = await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'print', note: 'Darker than on the screen' }, mine(o));
  assert.strictEqual(r.status, 201, r.text);
  const pid = r.json.problemId;
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'damaged' }, mine(o))).status, 409, 'one open report per item');
  // Photos: made JPEG, four at most, shown to the customer with the order's key.
  for (let i = 0; i < 4; i += 1) assert.strictEqual((await call(`/api/orders/${o.id}/problems/${pid}/photos`, 'POST', await png(800, 600), { ...mine(o), 'Content-Type': 'image/png' })).status, 200);
  assert.strictEqual((await call(`/api/orders/${o.id}/problems/${pid}/photos`, 'POST', await png(80, 60), { ...mine(o), 'Content-Type': 'image/png' })).status, 429);
  assert.strictEqual((await call(`/api/orders/${o.id}/problems/${pid}/photos`, 'POST', Buffer.from('x'.repeat(200)), { ...mine(o), 'Content-Type': 'image/png' })).status, 429, '(the limit is checked first)');
  assert.strictEqual((await call(`/api/orders/${o.id}/problems/${pid}/notes`, 'POST', { text: 'The handle is fine' }, mine(o))).status, 200);
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  const p = page.problems[0];
  assert.deepStrictEqual([p.kind, p.status, p.itemId, p.note, p.photos.length, p.notes.length], ['print', 'new', o.items[0].id, 'Darker than on the screen', 4, 1]);
  const img = await fetch(base + p.photos[0].url);
  assert.strictEqual(img.status, 200);
  assert.strictEqual(img.headers.get('content-type'), 'image/jpeg');
  assert.strictEqual((await fetch(base + p.photos[0].url.replace(/\?k=.*/, ''))).status, 403, 'not without the key');
});

test('Management: the list with the design and the photos, looking, a reply the customer sees, solved; Today counts the new ones', async () => {
  const o = await order();
  await delivered(o);
  const pid = (await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'damaged' }, mine(o))).json.problemId;
  await call(`/api/orders/${o.id}/problems/${pid}/photos`, 'POST', await png(300, 200), { ...mine(o), 'Content-Type': 'image/png' });
  const today = (await call('/api/admin/today', 'GET', undefined, as(owner))).json;
  assert.ok(today.counts.problemsNew >= 1);
  assert.ok(today.counts.problemsOpen >= today.counts.problemsNew, 'every open report (issue #90)');
  const list = (await call('/api/admin/problems', 'GET', undefined, as(owner))).json;
  const row = list.problems.find((x) => x.id === pid);
  assert.strictEqual(row.orderNo, o.number);
  assert.deepStrictEqual(row.customer, { name: 'Mona Ali', phone: '01012345678' });
  assert.strictEqual(row.withinDays, true);
  assert.ok(row.item && row.item.sides[0].previewUrl, 'the design they approved');
  assert.strictEqual((await fetch(base + row.photos[0].url, { headers: as(owner) })).status, 200);
  assert.strictEqual((await fetch(base + row.photos[0].url)).status, 401);
  const url = `/api/admin/orders/${o.id}/problems/${pid}`;
  assert.strictEqual((await call(url, 'PATCH', { status: 'gone' }, as(owner))).status, 400);
  assert.strictEqual((await call(url, 'PATCH', {}, as(owner))).status, 400);
  let r = await call(url, 'PATCH', { status: 'looking' }, as(owner));
  assert.strictEqual(r.json.status, 'looking');
  r = await call(url, 'PATCH', { reply: 'Sorry! We are making it again.' }, as(owner));
  assert.strictEqual(r.json.notes[0].by, 'shop');
  // ("Made again" is accepted once the item went back to Production, as «اعملها تاني» sends it: QA #89.)
  assert.strictEqual((await call(url, 'PATCH', { status: 'solved', resolution: 'remade' }, as(owner))).status, 409);
  assert.strictEqual((await call(`/api/admin/items/${o.items[0].id}`, 'PATCH', { status: 'queued', redoReason: 'Arrived damaged' }, as(owner))).status, 200);
  r = await call(url, 'PATCH', { status: 'solved', resolution: 'remade' }, as(owner));
  assert.deepStrictEqual([r.json.status, r.json.resolution], ['solved', 'remade']);
  const page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  const p = page.problems.find((x) => x.id === pid);
  assert.deepStrictEqual(p.history.map((h) => h.status), ['new', 'looking', 'solved']);
  assert.strictEqual(p.notes[0].text, 'Sorry! We are making it again.');
  assert.ok(!('byName' in p.notes[0]) && !('by' in p.history[1]), 'the customer sees no staff names');
  // Solved: the customer adds nothing more to it, and may report the item again.
  assert.strictEqual((await call(`/api/orders/${o.id}/problems/${pid}/notes`, 'POST', { text: 'x' }, mine(o))).status, 409);
  assert.strictEqual((await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'print' }, mine(o))).status, 201);
  // The activity log says it.
  const act = (await call('/api/admin/activity', 'GET', undefined, as(owner))).json;
  assert.ok(JSON.stringify(act).includes('Customer problem'));
});

test('after 7 days from delivery: no new report (only "Talk to us"); a report already open can still be answered', async () => {
  const o = await order();
  await delivered(o);
  const pid = (await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: o.items[0].id, kind: 'wrong' }, mine(o))).json.problemId;
  // Delivered eight days ago.
  server.close();
  const file = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  db.orders.find((x) => x.id === o.id).shipment.deliveredAt = new Date(Date.now() - 8 * 864e5).toISOString();
  fs.writeFileSync(file, JSON.stringify(db));
  await start();
  const page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.help.open, false);
  const late = await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: null, kind: 'missing' }, mine(o));
  assert.strictEqual(late.status, 409);
  assert.match(late.json.error, /7 days/);
  assert.strictEqual((await call(`/api/orders/${o.id}/problems/${pid}/notes`, 'POST', { text: 'Any news?' }, mine(o))).status, 200, 'the open one goes on');
  const row = (await call('/api/admin/problems', 'GET', undefined, as(owner))).json.problems.find((x) => x.id === pid);
  assert.strictEqual(row.withinDays, false);
});

test('"Make it again" after delivery: the new piece is followed (being made, shipped with a message, delivered) and opens 7 more days for that item (QA #80)', async () => {
  const o = await order();
  await delivered(o);
  const it = o.items[0].id;
  const pid = (await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: it, kind: 'print', note: 'Faded' }, mine(o))).json.problemId;
  // Management makes it again (as «اعملها تاني» does: back to Production, then the report solved as remade).
  assert.strictEqual((await call(`/api/admin/items/${it}`, 'PATCH', { status: 'queued', redoReason: 'Faded print' }, as(owner))).status, 200);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/problems/${pid}`, 'PATCH', { status: 'solved', resolution: 'remade' }, as(owner))).status, 200);
  let page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.items[0].again.state, 'making');
  assert.strictEqual(page.problems[0].again.state, 'making', 'the report says it is being made again, not just "solved"');
  // Not finished yet: it can't be shipped.
  const early = await call(`/api/admin/items/${it}/again`, 'PATCH', { shipped: true }, as(owner));
  assert.strictEqual(early.status, 409);
  assert.strictEqual((await call(`/api/admin/items/${it}/again`, 'PATCH', { delivered: true }, as(owner))).status, 409, 'not before it is shipped');
  // Made again at a printer (no printing in house, #240): sent again first (its earlier trip doesn't count), back, checked.
  const asOwner = (url, method, body) => call(url, method, body, as(owner));
  assert.strictEqual((await call(`/api/admin/items/${it}`, 'PATCH', { status: 'printing' }, as(owner))).json.code, 'sendFirst');
  assert.strictEqual((await sendOut(asOwner, it)).item.status, 'printing');
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.items[0].again.state, 'making', 'at the printer: still being made');
  assert.strictEqual((await madeOutside(asOwner, it)).status, 200);
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.items[0].again.state, 'ready');
  assert.strictEqual(page.status, 'delivered', 'the order itself stays delivered');
  // Shipped on its own, with its courier and tracking number; then delivered.
  const out = await call(`/api/admin/items/${it}/again`, 'PATCH', { shipped: true, courier: 'Bosta', trackingNumber: 'B-77' }, as(owner));
  assert.strictEqual(out.status, 200, out.text);
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.deepStrictEqual([page.items[0].status, page.items[0].again.state, page.items[0].again.courier, page.items[0].again.trackingNumber], ['shipped', 'shipped', 'Bosta', 'B-77']);
  assert.ok(page.items[0].again.shippedAt);
  assert.strictEqual((await call(`/api/admin/items/${it}/again`, 'PATCH', { delivered: true }, as(owner))).status, 200);
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.items[0].again.state, 'delivered');
  assert.strictEqual(page.problems[0].again.state, 'delivered');
  // The first delivery was 8 days ago, the new piece's today: a new report on that item is open (the page says the
  // latest of the two).
  server.close();
  const file = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  db.orders.find((x) => x.id === o.id).shipment.deliveredAt = new Date(Date.now() - 8 * 864e5).toISOString();
  fs.writeFileSync(file, JSON.stringify(db));
  await start();
  page = (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
  assert.strictEqual(page.help.open, true);
  assert.ok(Date.parse(page.help.until) > Date.now() + 6.9 * 864e5);
  const again = await call(`/api/orders/${o.id}/problems`, 'POST', { itemId: it, kind: 'damaged' }, mine(o));
  assert.strictEqual(again.status, 201, again.text);
});

test('a two-item order: only the remade item gets 7 more days; the other one is closed with the first delivery', async () => {
  const a = await order();
  await delivered(a);
  // (A second item on the same order: the first one's copy, added straight in the data.)
  server.close();
  const file = path.join(dataDir, 'db.json');
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  const o = db.orders.find((x) => x.id === a.id);
  const second = { ...JSON.parse(JSON.stringify(o.items[0])), id: 'second-item' };
  o.items.push(second);
  o.items[0].again = { at: new Date().toISOString(), shippedAt: new Date().toISOString(), deliveredAt: new Date().toISOString() };
  o.shipment.deliveredAt = new Date(Date.now() - 8 * 864e5).toISOString();
  fs.writeFileSync(file, JSON.stringify(db));
  await start();
  assert.strictEqual((await call(`/api/orders/${a.id}/problems`, 'POST', { itemId: 'second-item', kind: 'damaged' }, mine(a))).status, 409);
  assert.strictEqual((await call(`/api/orders/${a.id}/problems`, 'POST', { itemId: a.items[0].id, kind: 'damaged' }, mine(a))).status, 201);
});

// QA #93 and Management's answer (30 Nov): every order is marked delivered in the end, even late, so a shipped order
// keeps its reports open until it is, and the 7 days run from that day. (The 14 days after shipping are gone.)
test('shipped but not marked delivered yet: reports stay open, even 90 days later; marked delivered, 7 days from then', async () => {
  const a = await order();
  const sh = await call(`/api/admin/orders/${a.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T93', shipped: true }, as(owner));
  assert.strictEqual(sh.status, 200, sh.text);
  let p = (await call(`/api/orders/${a.id}`, 'GET', undefined, mine(a))).json;
  assert.deepStrictEqual([p.help.open, p.help.until], [true, null]);
  const edit = (fn) => {
    server.close();
    const file = path.join(dataDir, 'db.json');
    const db = JSON.parse(fs.readFileSync(file, 'utf8'));
    fn(db.orders.find((x) => x.id === a.id));
    fs.writeFileSync(file, JSON.stringify(db));
    return start();
  };
  // 90 days later, with an expected day long gone: still open (the shop marks it delivered first).
  await edit((o) => { o.shipment.shippedAt = new Date(Date.now() - 90 * 864e5).toISOString(); o.shipment.eta = new Date(Date.now() - 80 * 864e5).toISOString().slice(0, 10); for (const it of o.items) for (const h of it.history || []) if (h.status === 'shipped') h.at = o.shipment.shippedAt; });
  p = (await call(`/api/orders/${a.id}`, 'GET', undefined, mine(a))).json;
  assert.deepStrictEqual([p.help.open, p.help.until], [true, null]);
  // ...and it is on the dashboard's «طلبات متأخرة», so it isn't forgotten.
  const today = (await call('/api/admin/today', 'GET', undefined, as(owner))).json;
  assert.ok(today.counts.late >= 1, JSON.stringify(today.counts));
  // Marked delivered: 7 days from the delivery.
  await delivered(a);
  p = (await call(`/api/orders/${a.id}`, 'GET', undefined, mine(a))).json;
  assert.ok(Date.parse(p.help.until) > Date.now() + 6.9 * 864e5 && Date.parse(p.help.until) < Date.now() + 7.1 * 864e5);
  // Eight days after the delivery: closed, and a report is refused.
  await edit((o) => { o.shipment.deliveredAt = new Date(Date.now() - 8 * 864e5).toISOString(); });
  p = (await call(`/api/orders/${a.id}`, 'GET', undefined, mine(a))).json;
  assert.strictEqual(p.help.open, false);
  assert.strictEqual((await call(`/api/orders/${a.id}/problems`, 'POST', { itemId: a.items[0].id, kind: 'damaged' }, mine(a))).status, 409);
});
