'use strict';

// #337 R2 (Management, 5 Dec 2026): a names list and a photo set made again by name or by photo. Her report says which
// names or photos (required, checked); Management's step ticks which are made again (required from «مشاكل العملاء»,
// checked, a second press and others while it is out refused); the maker's message, the ZIP and the charge cover those only.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'شركة النيل', phone: '01055556677', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const ROWS = [['Ahmed Samir'], ['منى علي'], ['Sara Hassan'], ['كريم عادل'], ['Laila Mahmoud']];
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-r2-337-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function admin(url, method = 'GET', body) {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'x-lang': 'ar' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* a file */ }
  return { status: r.status, json, text };
}
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const solid = (w, h, rgba) => sharp({ create: { width: w, height: h, channels: 4, background: rgba } }).png().toBuffer();

const jpeg = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#3a7bd5' } }).jpeg({ quality: 70 }).toBuffer();
const px = (cm) => Math.round((cm / 2.54) * 300);
const housePrices = async (name, prices) => {
  const h = (await admin('/api/admin/houses', 'POST', { name, whatsapp: `0111444${String(Math.floor(Math.random() * 9000) + 1000)}` })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices })).status, 200);
  return h;
};
const shipDelivered = async (order, itemId, house, formats) => {
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats, due: day(3) })).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/house-back`, 'POST', {})).status, 200);
  assert.strictEqual((await admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'printed' })).status, 200);
  assert.strictEqual((await admin(`/api/admin/orders/${order.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T7', shipped: true, delivered: true })).status, 200);
};
const report = (order, body) => fetch(`${base}/api/orders/${order.id}/problems`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-order-key': order.key }, body: JSON.stringify({ kind: 'damaged', note: 'باهتة', ...body }) });
const remake = (itemId, extra) => admin(`/api/admin/items/${itemId}`, 'PATCH', { status: 'queued', redoReason: 'وصلت مكسورة أو فيها عيب', redoKind: 'damaged', redoNote: 'باهتة', redoPays: 'house', ...extra });
const textOf = (r) => decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));

test('a names list: her ticked names, Management\'s, refusals; the message names only those', { timeout: 120000 }, async () => {
  const BOX = { x: 100, y: 200, w: 700, h: 150 };
  const res = await post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', sides: { front: { editor: { objects: [{ type: 'i-text', text: '{Name}' }] } } }, merge: { columns: ['Name'], rows: ROWS, sides: { front: { box: BOX } } } });
  const { id, uploadToken, files } = await res.json();
  const pics = await Promise.all(ROWS.map((_, i) => solid(BOX.w, BOX.h, { r: 40 * i, g: 20, b: 120, alpha: 1 })));
  for (const name of files) {
    let body = await solid(60, 36, { r: 255, g: 255, b: 255, alpha: 1 });
    if (name === 'front-print.png' || name === 'front-merge-base.png') body = await solid(1098, 648, { r: 250, g: 240, b: 220, alpha: 1 });
    if (name === 'front-merge.bin') body = Buffer.concat(pics);
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>');
    await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body });
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
  const order = await (await post('/api/orders', { customer: CUSTOMER, designIds: [id], expectedTotal: q.total })).json();
  const itemId = order.items[0].id;
  const house = await housePrices('مطبعة الكروت ٣٣٧', [{ productId: 'bizcards', sizeId: null, first: 100 }]);
  await shipDelivered(order, itemId, house, ['merge-pdf']);

  // Her report: which names (required, inside the list, once each).
  for (const rows of [undefined, [], [5], [1, 1]]) assert.strictEqual((await report(order, { itemId, rows })).status, 400, JSON.stringify(rows));
  let r = await report(order, { itemId, rows: [3, 1] });
  assert.strictEqual(r.status, 201, await r.clone().text());
  const mine = (await r.json()).order.problems[0];
  assert.deepStrictEqual(mine.rows, [{ i: 1, name: 'منى علي' }, { i: 3, name: 'كريم عادل' }]);
  const probs = (await admin('/api/admin/problems')).json;
  assert.deepStrictEqual((probs.list || probs.problems).find((x) => x.itemId === itemId).rows, mine.rows);

  // Management: the ticks are required from «مشاكل العملاء»; checked; kept with each name; worked into a pick.
  assert.strictEqual((await remake(itemId)).json.code, 'badRequest');
  assert.strictEqual((await remake(itemId, { redoRows: [9] })).json.code, 'remakePieces');
  r = await remake(itemId, { redoRows: [1] });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.redo.rows, r.json.redo.pieces, r.json.ticksKind], [[{ i: 1, name: 'منى علي' }], [{ key: 0, qty: 1 }], 'names']);
  // A second press with the same name, and another name while it is out: refused, nothing changes.
  assert.strictEqual((await remake(itemId, { redoRows: [1] })).json.code, 'remakePieces');
  assert.strictEqual((await remake(itemId, { redoRows: [3] })).json.code, 'remakeStillOut');
  const theirs = await (await fetch(`${base}/api/orders/${order.id}`, { headers: { 'x-order-key': order.key } })).json();
  assert.deepStrictEqual(theirs.items[0].again.rows, [{ i: 1, name: 'منى علي' }]);
  assert.strictEqual(theirs.items[0].again.count, 1);

  // The send: only that name, said as a remake; «الكمية» one pack.
  r = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['merge-pdf', 'merge-csv'], due: day(3) });
  assert.strictEqual(r.status, 200, r.text);
  const text = textOf(r);
  // The names files hold that name only, with its own number in the list (#371); labelled as a remake.
  assert.match(text, /الأسماء اللي تتعاد \(قائمة CSV\)/);
  assert.match(text, /الأسماء اللي تتعاد \(PDF، صفحة لكل نسخة\)/);
  const links = text.match(/https?:\/\/\S+\/dl\/[A-Za-z0-9_.-]+/g) || [];
  const bodies = await Promise.all(links.map(async (l) => Buffer.from(await (await fetch(`${base}${new URL(l).pathname}`)).arrayBuffer())));
  const csvText = bodies.map((b) => b.toString('utf8')).find((x) => x.includes('#,Name'));
  assert.ok(csvText, 'the CSV link downloads');
  assert.deepStrictEqual(csvText.replace(/^\uFEFF/, '').trim().split(/\r?\n/), ['#,Name', '2,منى علي']);
  const pdfBody = bodies.find((b) => b.slice(0, 4).toString() === '%PDF');
  assert.strictEqual((pdfBody.toString('latin1').match(/\/Type \/Page\b/g) || []).length, 1, 'one page: the one name');
  assert.match(text, /📋 الأسماء اللي تتعاد بس \(١ من ٥\): منى علي\./);
  assert.doesNotMatch(text, /كريم عادل|Ahmed Samir/);
  assert.match(text, /🔁 إعادة لشغلانة اتعملت قبل كده، مش طلب جديد\./);
});

test('a photo set: her ticked photos with copies; Management\'s; the ZIP and the charge hold only those', { timeout: 120000 }, async () => {
  const PHOTOS = [{ size: '10x15', copies: 1, orientation: 'portrait', dpi: 300 }, { size: '13x18', copies: 3, orientation: 'portrait', dpi: 300 }, { size: '10x15', copies: 2, orientation: 'portrait', dpi: 300 }];
  const cm = { '10x15': [10, 15], '13x18': [13, 18] };
  const res = await post('/api/photosets', { color: 'gloss', options: { border: 'white' }, photos: PHOTOS });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const c = await res.json();
  for (const name of c.files) {
    const i = Number(name.match(/(\d{3})/)[1]) - 1;
    const data = name.startsWith('photo-') ? await jpeg(...cm[PHOTOS[i].size].map(px)) : await jpeg(200, 300);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const order = await (await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total })).json();
  const itemId = order.items[0].id;
  const house = await housePrices('معمل الصور ٣٣٧', [{ productId: 'photoprints', sizeId: '10x15', first: 5 }, { productId: 'photoprints', sizeId: '13x18', first: 9 }]);
  await shipDelivered(order, itemId, house, ['photos-zip']);
  const bal = async () => (await admin(`/api/admin/parties/h-${house.id}`)).json.summary.balance;
  const before = await bal();
  assert.strictEqual(before, 5 + 27 + 10);

  // Her report: photos in the set, copies from 1 to the photo's.
  for (const prints of [undefined, [], [{ n: 9 }], [{ n: 2, copies: 4 }], [{ n: 1 }, { n: 1 }]]) assert.strictEqual((await report(order, { itemId, prints })).status, 400, JSON.stringify(prints));
  let r = await report(order, { itemId, prints: [{ n: 2, copies: 1 }] });
  assert.strictEqual(r.status, 201, await r.clone().text());
  assert.deepStrictEqual((await r.json()).order.problems[0].prints.map(({ n, copies, of }) => ({ n, copies, of })), [{ n: 2, copies: 1, of: 3 }]);

  // Management: photo 2, one copy, at our cost.
  assert.strictEqual((await remake(itemId)).json.code, 'badRequest');
  r = await remake(itemId, { redoPrints: [{ n: 2, copies: 1 }], redoPays: 'us' });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.redo.prints, [{ n: 2, copies: 1 }]);
  assert.strictEqual(r.json.ticksKind, 'photos');
  r = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['photos-zip'], due: day(3) });
  assert.strictEqual(r.status, 200, r.text);
  const text = textOf(r);
  assert.match(text, /📷 الصور اللي تتعاد بس: ٢ \(١٣ × ١٨ سم\)\./);
  assert.match(text, /الصور اللي تتعاد \(ZIP، فولدر لكل مقاس\)/);
  assert.strictEqual(await bal(), before + 9, 'one 13 × 18 print at our cost');
  // The ZIP behind the link: the one photo, one copy.
  const link = (text.match(/https?:\/\/\S+\/dl\/[A-Za-z0-9_.-]+/) || [])[0];
  assert.ok(link, text);
  const zip = Buffer.from(await (await fetch(`${base}${new URL(link).pathname}`)).arrayBuffer());
  const names = zip.toString('latin1').match(/13x18\/\d{3}_13x18_x\d+\.jpg/g) || [];
  assert.deepStrictEqual([...new Set(names)], ['13x18/002_13x18_x1.jpg']);
  assert.doesNotMatch(zip.toString('latin1'), /10x15\/\d{3}_10x15/);
});
