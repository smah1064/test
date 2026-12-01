'use strict';

// Several printers / workshops per product (#143, Management 1 Dec 2026): each product has its own list, each place
// with the kinds of work it does for it; the group choices made before become the lists once; at sending, the places
// that do the job's kind of work are compared (price from their list, jobs now, on time, last time) and none is picked.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const printers = require('../src/printers');
const { createApp } = require('../src/app');
const { getProduct } = require('../src/products');

test('kinds, cleaning a list, the one-time copy of the group choices, the places for a kind', () => {
  const tee = getProduct('tshirt');
  const mug = getProduct('mug');
  assert.ok(printers.kindsOf(tee).includes('dtf'));
  assert.deepStrictEqual(printers.kindsOf(mug), [mug.process]);
  const ids = new Set(['a', 'b']);
  assert.deepStrictEqual(printers.clean([{ houseId: 'a', kinds: ['DTF'] }, { houseId: 'b', kinds: ['dtg', 'dtf'] }], tee, ids).list, [{ houseId: 'a', kinds: ['dtf'] }, { houseId: 'b', kinds: ['dtg', 'dtf'] }]);
  assert.deepStrictEqual(printers.clean([{ houseId: 'a' }], mug, ids).list, [{ houseId: 'a', kinds: [mug.process] }], 'one way only: that way');
  assert.strictEqual(printers.clean([{ houseId: 'a', kinds: ['dtf'] }, { houseId: 'a', kinds: ['dtg'] }], tee, ids).error, 'badPrinters', 'each place once');
  assert.strictEqual(printers.clean([{ houseId: 'z', kinds: ['dtf'] }], tee, ids).error, 'badPrinters', 'a place that doesn\'t exist');
  assert.strictEqual(printers.clean([{ houseId: 'a', kinds: ['sublimation'] }], tee, ids).error, 'badKinds', 'a kind the product isn\'t made with');
  // The group choices made before: each product of the group gets that place, with all its kinds; an exception wins;
  // "none" leaves the product without.
  const db = { printHouses: [{ id: 'a' }, { id: 'b' }], groupHouses: { [tee.category]: 'a' }, productHouses: { hoodie: 'b', sweatshirt: 'none' } };
  assert.strictEqual(printers.migrate(db, [tee, getProduct('hoodie'), getProduct('sweatshirt'), mug]), true);
  assert.deepStrictEqual(db.productPrinters.tshirt, [{ houseId: 'a', kinds: printers.kindsOf(tee) }]);
  assert.strictEqual(db.productPrinters.hoodie[0].houseId, 'b');
  assert.strictEqual(db.productPrinters.sweatshirt, undefined);
  assert.strictEqual(printers.migrate(db, [tee]), false, 'once');
  db.productPrinters.tshirt.push({ houseId: 'b', kinds: ['embroidery'] });
  assert.deepStrictEqual(printers.forKinds(db, 'tshirt', ['dtf']).map((x) => x.houseId), ['a']);
  assert.deepStrictEqual(printers.forKinds(db, 'tshirt', []).map((x) => x.houseId), ['a', 'b']);
  printers.dropHouse(db, 'a');
  assert.deepStrictEqual(db.productPrinters.tshirt.map((x) => x.houseId), ['b']);
});

let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-printers-'));
  const OPEN = { max: 1e6, ms: 1000 };
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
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
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();

test('the API: lists per product (one, or several at once), the comparison for a job, a deleted place leaves every list', { timeout: 120000 }, async () => {
  const salam = (await admin('/api/admin/houses', 'POST', { name: 'Salam Press', whatsapp: '01112223344' })).json;
  const nour = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223355' })).json;
  const amal = (await admin('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223366' })).json;
  // Before: the T-shirts' group went to Salam (the way it was set until now).
  const cat = getProduct('tshirt').category;
  assert.strictEqual((await admin('/api/admin/group-houses', 'PUT', { category: cat, houseId: salam.id })).status, 200);
  let h = (await admin('/api/admin/houses')).json;
  assert.deepStrictEqual(h.printers.tshirt.map((x) => x.houseId), [salam.id], 'copied from the group once');
  const tee = h.products.find((p) => p.id === 'tshirt');
  assert.ok(tee.kinds.includes('dtf') && tee.photo && tee.sku, JSON.stringify(tee));
  // One product's list.
  const mug = getProduct('mug');
  let r = await admin('/api/admin/product-printers/mug', 'PUT', { printers: [{ houseId: salam.id, kinds: [mug.process] }, { houseId: nour.id, kinds: [mug.process] }] });
  assert.strictEqual(r.status, 200, JSON.stringify(r.json));
  assert.strictEqual(r.json.printers.mug.length, 2);
  assert.strictEqual((await admin('/api/admin/product-printers/mug', 'PUT', { printers: [{ houseId: salam.id, kinds: ['embroidery'] }] })).status, 400, 'a kind the mug isn\'t made with');
  // Several at once: embroidery for the T-shirt and the hoodie (the mug has no embroidery: left out, named).
  const tKinds = printers.kindsOf(getProduct('tshirt'));
  const emb = tKinds.includes('embroidery') ? 'embroidery' : tKinds[0];
  r = await admin('/api/admin/product-printers', 'POST', { productIds: ['tshirt', 'hoodie', 'mug'], add: { houseId: amal.id, kinds: [emb] } });
  assert.strictEqual(r.status, 200, JSON.stringify(r.json));
  assert.ok(r.json.printers.tshirt.some((x) => x.houseId === amal.id && x.kinds.join() === emb));
  if (emb === 'embroidery') assert.deepStrictEqual(r.json.skipped, ['mug']);
  // Removed from several at once.
  r = await admin('/api/admin/product-printers', 'POST', { productIds: ['hoodie'], remove: amal.id });
  assert.ok(!(r.json.printers.hoodie || []).some((x) => x.houseId === amal.id));

  // A mug order: the comparison offers Salam and Nour (both do its kind), priced from their lists, none picked.
  await admin(`/api/admin/houses/${nour.id}/prices`, 'PUT', { prices: [{ productId: 'mug', sizeId: null, first: 18, extra: 0 }] });
  await admin(`/api/admin/houses/${salam.id}/prices`, 'PUT', { prices: [{ productId: 'mug', sizeId: null, first: 20, extra: 0 }] });
  const d = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', quantities: [{ color: 'white', size: '11oz', qty: 6 }], sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of d.files) await fetch(`${base}/api/designs/${d.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await art(2590, 1049) : await art(60, 52) });
  await fetch(`${base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const o = await (await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [d.id], expectedTotal: q.total })).json();
  const itemId = o.items[0].id;
  r = await admin(`/api/admin/items/${itemId}/printers`);
  assert.strictEqual(r.status, 200, JSON.stringify(r.json));
  const by = Object.fromEntries(r.json.choices.map((c) => [c.name, c]));
  assert.deepStrictEqual(Object.keys(by).sort(), ['Salam Press', 'مطبعة النور'].sort());
  assert.strictEqual(by['مطبعة النور'].price, 108, '6 × 18');
  assert.strictEqual(by['Salam Press'].price, 120);
  assert.strictEqual(by['مطبعة النور'].out, 0);
  // Sent to Nour: it now has one job with us, and it was last used just now.
  const due = new Date(Date.now() + 3 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  assert.strictEqual((await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: nour.id, channel: 'whatsapp', formats: ['pdf'], due })).status, 200);
  r = await admin(`/api/admin/items/${itemId}/printers`);
  const nourNow = r.json.choices.find((c) => c.id === nour.id);
  assert.strictEqual(nourNow.out, 1);
  assert.ok(nourNow.lastAt);
  // A deleted place leaves every list.
  assert.strictEqual((await admin(`/api/admin/houses/${amal.id}`, 'DELETE')).status, 200);
  h = (await admin('/api/admin/houses')).json;
  assert.ok(!Object.values(h.printers).some((l) => l.some((x) => x.houseId === amal.id)));
});
