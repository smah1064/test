'use strict';

// Product codes (#136, Management's decision of 1 Dec 2026): plain numbers, product-colour-size (1001-02-02), given
// automatically in catalogue order and fixed (a new product, colour or size gets the next free number; none is reused);
// colours and sizes numbered per product; always three parts, even with one colour or one size (#137, Management 1 Dec),
// and each order item keeps the code it was given.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const skus = require('../src/sku');
const { createApp } = require('../src/app');
const { PRODUCTS } = require('../src/products');

test('numbers: in catalogue order, fixed, the next free one for something new; codes and what is typed in a search', () => {
  const db = {};
  const tee = { id: 'tee', colors: [{ id: 'white' }, { id: 'black' }], sizes: [{ id: 'S' }, { id: 'M' }] };
  const mug = { id: 'mug', colors: [{ id: 'white' }], sizes: [{ id: '11oz' }] };
  assert.strictEqual(skus.needs(db, [tee, mug]), true);
  assert.strictEqual(skus.ensure(db, [tee, mug]), true);
  assert.strictEqual(skus.needs(db, [tee, mug]), false);
  assert.strictEqual(skus.ensure(db, [tee, mug]), false, 'nothing new: nothing written');
  assert.strictEqual(skus.codeOf(db, tee, 'black', 'M'), '1001-02-02');
  assert.strictEqual(skus.codeOf(db, mug, 'white', '11oz'), '1002-01-01', 'one colour and one size: still three parts (#137)');
  // A colour added later (first in the list) and a new product: the next free numbers; nothing moves.
  const tee2 = { ...tee, colors: [{ id: 'red' }, ...tee.colors] };
  const cap = { id: 'cap', colors: [{ id: 'navy' }, { id: 'black' }], sizes: [{ id: 'one' }] };
  skus.ensure(db, [tee2, cap, mug]);
  assert.strictEqual(skus.codeOf(db, tee2, 'black', 'M'), '1001-02-02', 'black is still 02');
  assert.strictEqual(skus.codeOf(db, tee2, 'red', 'S'), '1001-03-01', 'red gets 03');
  assert.strictEqual(skus.codeOf(db, cap, 'black', 'one'), '1003-02-01');
  // #137: a one-colour product given a second colour later: its codes keep their shape and meaning.
  const mug2 = { ...mug, colors: [...mug.colors, { id: 'black' }] };
  skus.ensure(db, [tee2, cap, mug2]);
  assert.strictEqual(skus.codeOf(db, mug2, 'white', '11oz'), '1002-01-01', 'the white mug keeps its code');
  assert.strictEqual(skus.codeOf(db, mug2, 'black', '11oz'), '1002-02-01');
  assert.strictEqual(skus.codeOf(db, { id: 'hat', colors: [], sizes: [] }, null, null), null, 'not numbered yet');
  assert.strictEqual(skus.codeOf(db, tee2, 'purple', 'M'), null, 'a colour the product doesn\'t have');
  assert.deepStrictEqual(skus.numbersOf(db, tee2), { n: 1001, colors: { white: '01', black: '02', red: '03' }, sizes: { S: '01', M: '02' } });
  // A product taken off the catalogue keeps its number; a new one doesn't take it.
  skus.ensure(db, [tee2, mug, { id: 'hat', colors: [], sizes: [] }]);
  assert.strictEqual(skus.numbersOf(db, { id: 'hat' }).n, 1004);
  assert.strictEqual(skus.numbersOf(db, cap).n, 1003);
  // Typed in a search.
  for (const [q, want] of [['1001', '1001'], ['1001-02-02', '1001-02-02'], ['١٠٠١-٠٢', '1001-02'], ['1001 02 02', '1001-02-02'], ['10010202', '1001-02-02'], ['POD-1001', null], ['mug', null]]) assert.strictEqual(skus.readCode(q), want, q);
});

let server;
let base;
let dataDir;
let token;
let app;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-sku-'));
  const OPEN = { max: 1e6, ms: 1000 };
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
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
  return { status: r.status, json: await r.json().catch(() => null) };
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();

test('the shop: every product numbered from 1001 in catalogue order; codes on the order, the printer\'s message and search', { timeout: 120000 }, async () => {
  const cat = (await admin('/api/admin/catalog')).json;
  const live = PRODUCTS.filter((p) => p.status !== 'removed');
  assert.strictEqual(cat.products.find((p) => p.id === PRODUCTS[0].id).sku.n, 1001);
  const tee = cat.products.find((p) => p.id === 'tshirt');
  assert.strictEqual(tee.sku.n, 1001 + PRODUCTS.findIndex((p) => p.id === 'tshirt'));
  assert.strictEqual(new Set(cat.products.map((p) => p.sku.n)).size, cat.products.length, 'no two products share a number');
  assert.ok(live.length > 50);

  // An order: a black T-shirt, 2 M and 1 L.
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const d = await (await post('/api/designs', { productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 1 }], sides: { front: side } })).json();
  for (const name of d.files) await fetch(`${base}/api/designs/${d.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.uploadToken }, body: name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await art(3600, 4800) : await art(60, 72) });
  assert.strictEqual((await fetch(`${base}/api/designs/${d.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const o = await (await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [d.id], expectedTotal: q.total })).json();
  const n = tee.sku.n;
  const black = tee.sku.colors.black;
  const want = [`${n}-${black}-${tee.sku.sizes.M}`, `${n}-${black}-${tee.sku.sizes.L}`];
  const item = (await admin('/api/admin/orders')).json.orders.find((x) => x.id === o.id).items[0];
  assert.deepStrictEqual(item.skuLines.map((l) => l.sku), want, 'each line its code');
  // #137: the codes are kept on the order itself when it is placed.
  assert.deepStrictEqual(app.locals.store.getOrder(o.id).items[0].quantities.map((l) => l.sku), want, 'saved on the order');

  // The printer's message names the codes.
  const house = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  const due = new Date(Date.now() + 3 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const r = await admin(`/api/admin/items/${item.id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due });
  assert.strictEqual(r.status, 200, JSON.stringify(r.json));
  const text = decodeURIComponent(new URL(r.json.whatsappUrl).searchParams.get('text'));
  // (#150: each code starts with a left-to-right mark, so «1001-02-02» doesn't read «02-02-1001» after Arabic words.)
  assert.ok(text.includes(`*الكود:* ${want.map((c) => `\u200e${c}`).join('، ')}`), text);
  assert.ok(!/[^\u200e]1001-/.test(text.replace(/https?:\/\/\S+/g, '')), 'no code without its mark');
  // «عند المطابع والورش» too.
  const job = (await admin('/api/admin/house-jobs')).json.jobs.find((j) => j.itemId === item.id);
  assert.deepStrictEqual(job.skuLines.map((l) => l.sku), want);

  // Search: the code finds the product and the order; a bare number is still an order's number first.
  const s = (await admin(`/api/admin/search?q=${encodeURIComponent(want[0])}`)).json;
  assert.strictEqual(s.products[0].id, 'tshirt');
  assert.ok(s.orders.some((x) => x.id === o.id));
  const byProduct = (await admin(`/api/admin/search?q=${n}`)).json;
  assert.strictEqual(byProduct.products[0].id, 'tshirt');
  // The accountant's file: each item with its codes.
  const csv = await (await fetch(`${base}/api/admin/accounts.csv?from=2020-01-01&to=2099-12-31`, { headers: { Authorization: `Bearer ${token}` } })).text();
  assert.ok(csv.includes(`[${want.join(' ')}]`), csv.slice(0, 600));
  // (#150: in the Arabic file the codes start with a left-to-right mark, so they read as stored after Arabic words.)
  const csvAr = await (await fetch(`${base}/api/admin/accounts.csv?from=2020-01-01&to=2099-12-31`, { headers: { Authorization: `Bearer ${token}`, 'x-lang': 'ar' } })).text();
  assert.ok(csvAr.includes(`[\u200e${want.join(' ')}]`), csvAr.slice(0, 600));
  // The numbers are kept: the same after a restart from the saved data.
  const saved = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8')).skus;
  assert.strictEqual(saved.products.tshirt.n, n);
});
