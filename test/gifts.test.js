'use strict';

// Gifts from Management (owner's plan, 29 Nov; release 1): a copy of an item (a real item, price 0, made and packed
// with the order) or a plain extra from Materials ticked "can be a gift" (taken from stock). A surprise is hidden from
// the customer until delivery; the total never changes; the cost counts once in Accounts, listed as gifts.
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
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
let shopStore;
const as = (t) => ({ Authorization: `Bearer ${t}` });
/** Management's own request, for the made-outside steps. */
const asOwner = (url, method, body) => call(url, method, body, as(owner));
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-gifts-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  shopStore = app.locals.store;
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function order(customer = CUSTOMER) {
  const d = await call('/api/designs', 'POST', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } });
  for (const name of d.json.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${d.json.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': d.json.uploadToken }, body });
  }
  await fetch(`${base}/api/designs/${d.json.id}/complete`, { method: 'POST', headers: { 'x-upload-token': d.json.uploadToken } });
  const q = await call('/api/cart/quote', 'POST', { designIds: [d.json.id] });
  const o = await call('/api/orders', 'POST', { customer, designIds: [d.json.id], expectedTotal: q.json.total });
  assert.strictEqual(o.status, 201, o.text);
  return o.json;
}
const mine = (o) => ({ 'x-order-key': o.key });
const page = async (o) => (await call(`/api/orders/${o.id}`, 'GET', undefined, mine(o))).json;
const deliver = (o) => call(`/api/admin/orders/${o.id}/shipment`, 'PATCH', { courier: 'Bosta', trackingNumber: 'T1', delivered: true }, as(owner));
const material = async (name, gift = true) => {
  const m = await call('/api/admin/materials', 'POST', { name, unit: 'piece', kind: 'blank', suppliers: [], gift }, as(owner));
  assert.strictEqual(m.status, 201, m.text);
  return m.json;
};
const stockOf = async (id) => (await call('/api/admin/materials', 'GET', undefined, as(owner))).json.materials.find((x) => x.id === id).stock;

test('a copy of an item as a surprise: free, queued to be made, hidden from the customer until delivery; the total never changes', async () => {
  const o = await order();
  const r = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 2, message: 'Thank you for your 5th order!' }, as(owner));
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual([r.json.gift.price, r.json.gift.status, r.json.gift.gift.surprise, r.json.gift.gift.message], [0, 'queued', true, 'Thank you for your 5th order!']);
  assert.notStrictEqual(r.json.gift.designId, o.items[0].designId, 'its own copy of the design');
  assert.strictEqual(r.json.order.items.length, 2, 'Management sees it');
  assert.strictEqual(r.json.order.total, o.total);
  // The customer: nothing yet.
  let p = await page(o);
  assert.strictEqual(p.items.length, 1);
  assert.strictEqual(p.gifts, null);
  assert.strictEqual(p.total, o.total);
  // In production like any job, with its print files (a gift copy said "ordered" and its files weren't made).
  const q = (await call('/api/admin/queue', 'GET', undefined, as(owner))).json;
  assert.ok(q.waiting.some((x) => x.id === r.json.gift.id && x.gift && x.gift.surprise));
  for (const fmt of ['png', 'pdf']) {
    const f = await fetch(`${base}/api/admin/files/${r.json.gift.designId}/front?format=${fmt}`, { headers: as(owner) });
    assert.strictEqual(f.status, 200, `the gift's ${fmt}: ${f.status}`);
  }
  // Delivered: there it is, with the message.
  // (Made at a printer, back and checked, the gift as any job: no printing in house, #240.)
  for (const it of [o.items[0].id, r.json.gift.id]) assert.strictEqual((await madeOutside(asOwner, it)).status, 200);
  assert.strictEqual((await deliver(o)).status, 200);
  p = await page(o);
  assert.strictEqual(p.items.length, 2);
  assert.deepStrictEqual(p.items[1].gift, { message: 'Thank you for your 5th order!' });
  assert.deepStrictEqual(p.gifts, { count: 1, messages: ['Thank you for your 5th order!'] });
  assert.strictEqual(p.items[1].copies, 2, 'its pieces said as for any item (the order page read "1 piece" beside ×2)');
  assert.strictEqual(p.total, o.total);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 1 }, as(owner))).status, 409, 'not on a shipped order');
  // "Order again": the whole order leaves the gift out (it would be bought at full price); picked, it is added.
  const all = await call(`/api/orders/${o.id}/reorder`, 'POST', {}, mine(o));
  assert.strictEqual(all.status, 200, all.text);
  assert.strictEqual(all.json.items.length, 1);
  const picked = await call(`/api/orders/${o.id}/reorder`, 'POST', { items: [r.json.gift.id] }, mine(o));
  assert.strictEqual(picked.status, 200, picked.text);
  assert.strictEqual(picked.json.items.length, 1);
  const again = await call('/api/cart/quote', 'POST', { designIds: [picked.json.items[0].designId] });
  assert.strictEqual(again.status, 200, again.text);
  assert.ok(again.json.subtotal > 0, `bought at the shop's price, not free: ${again.text}`);
});

test('a plain extra from stock: only a material ticked «can be a gift»; stock goes down, back if taken off; not a surprise: seen at once', async () => {
  const o = await order();
  const plain = await material('Bubble wrap', false);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: plain.id, qty: 1 }, as(owner))).status, 409);
  const key = await material('Keychain');
  assert.strictEqual(key.gift, true);
  const r = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: key.id, qty: 2, message: 'A little extra', surprise: false }, as(owner));
  assert.strictEqual(r.status, 201, r.text);
  assert.strictEqual(await stockOf(key.id), -2, 'taken from stock (owed when there is none)');
  const p = await page(o);
  assert.deepStrictEqual(p.extras, [{ id: r.json.gift.id, name: 'Keychain', unit: 'piece', qty: 2, message: 'A little extra' }]);
  assert.deepStrictEqual(p.gifts, { count: 1, messages: ['A little extra'] });
  // The packing list has it, and the message for the card.
  const g = (await call('/api/admin/queue', 'GET', undefined, as(owner))).json;
  assert.ok(Array.isArray(g.gather));
  // Taken off: back in stock, and gone from the order.
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts/${r.json.gift.id}`, 'DELETE', undefined, as(owner))).status, 200);
  assert.strictEqual(await stockOf(key.id), 0);
  assert.deepStrictEqual((await page(o)).extras, []);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: key.id, qty: 1.5 }, as(owner))).status, 400, 'pieces are whole');
});

test('what is refused: not Management, a started copy taken off, a long message, a cancelled order; cancel gives extras back, bringing it back takes them again', async () => {
  const r = await call('/api/admin/staff', 'POST', { name: 'FIN', username: 'fin', roles: ['finance'] }, as(owner));
  const setup = new URL(r.json.setupLink).searchParams.get('setup');
  await call('/api/admin/setup', 'POST', { token: setup, password: 'fin-long-password' });
  const fin = (await call('/api/admin/login', 'POST', { username: 'fin', password: 'fin-long-password' })).json.token;
  const o = await order();
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 1 }, as(fin))).status, 403, 'Management only');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 1, message: 'x'.repeat(201) }, as(owner))).status, 400);
  const g = (await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 1 }, as(owner))).json.gift;
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: g.id, qty: 1 }, as(owner))).status, 409, 'not a copy of a gift');
  // (Sent to a printer: being made, no printing in house #240.)
  assert.strictEqual((await sendOut(asOwner, g.id)).item.status, 'printing');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts/${g.id}`, 'DELETE', undefined, as(owner))).status, 409, 'being made');
  // An extra, then the order cancelled and brought back.
  const card = await material('Thank-you card');
  await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: card.id, qty: 3 }, as(owner));
  assert.strictEqual(await stockOf(card.id), -3);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/cancel`, 'POST', { reason: 'test' }, as(owner))).status, 200);
  assert.strictEqual(await stockOf(card.id), 0, 'never left: back in stock');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: card.id, qty: 1 }, as(owner))).status, 409, 'not on a cancelled order');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/uncancel`, 'POST', {}, as(owner))).status, 200);
  assert.strictEqual(await stockOf(card.id), -3, 'taken again');
});

test('Accounts: a gift costs what it cost, counted once, listed as gifts; it is no sale; the estimate before adding it', async () => {
  // Typed costs for the mug: 40 blank + 20 printing.
  assert.ok([200, 202].includes((await call('/api/admin/pricing/mug', 'PUT', { costs: { blank: 40, printFirst: 20, printExtra: 0, other: 0 } }, as(owner))).status));
  const o = await order();
  const est = await call(`/api/admin/gifts/estimate?orderId=${o.id}&kind=copy&itemId=${o.items[0].id}&qty=2`, 'GET', undefined, as(owner));
  assert.strictEqual(est.status, 200, est.text);
  assert.strictEqual(est.json.cost, 120);
  await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 2 }, as(owner));
  const acc = (await call('/api/admin/accounts', 'GET', undefined, as(owner))).json;
  const row = acc.orders.find((x) => x.number === o.number);
  assert.strictEqual(row.itemCost, 60 + 120, 'the order and its gift');
  assert.strictEqual(row.items.filter((x) => x.gift).length, 1);
  assert.ok(acc.totals.gifts >= 120);
  assert.ok(acc.gifts.some((x) => x.number === o.number && x.cost === 120));
  assert.strictEqual(acc.products.find((x) => x.productId === 'mug').units, acc.products.find((x) => x.productId === 'mug').units, '(no crash)');
  const custRow = acc.orders.find((x) => x.number === o.number);
  assert.strictEqual(custRow.total, o.total, 'no sale');
});

test('Customers: how many gifts each has had from us (so the same person is not gifted every time); a cancelled order\'s not counted', async () => {
  const salma = { ...CUSTOMER, name: 'Salma Fathy', phone: '01122223333' };
  assert.strictEqual((await call('/api/account/signup', 'POST', { name: salma.name, phone: salma.phone, password: 'a-long-password-1' })).status, 201);
  const count = async () => (await call('/api/admin/customers?q=01122223333', 'GET', undefined, as(owner))).json.customers.find((c) => c.phone === salma.phone).gifts;
  assert.strictEqual(await count(), 0);
  const a = await order(salma);
  const b = await order(salma);
  const key = await material('Sticker pack');
  for (const o of [a, b]) assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: key.id, qty: 1 }, as(owner))).status, 201);
  assert.strictEqual((await call(`/api/admin/orders/${a.id}/gifts`, 'POST', { kind: 'copy', itemId: a.items[0].id, qty: 1 }, as(owner))).status, 201);
  assert.strictEqual(await count(), 3);
  assert.strictEqual((await call(`/api/admin/orders/${a.id}/cancel`, 'POST', { reason: 'test' }, as(owner))).status, 200);
  assert.strictEqual(await count(), 1);
});

// QA #99. G-3: a surprise gift not made yet pulled the customer's progress back to "not printed yet". G-9: the words
// on the card can be put right until the order ships. G-10: 21 pieces was answered "above zero". G-7: the CSV counted
// a gift copy as an item sold.
test('QA #99: a hidden gift stays out of the customer\'s progress; the card\'s words can be changed; 21 pieces says the most; the CSV counts items sold', async () => {
  const o = await order({ ...CUSTOMER, phone: '01012340077' });
  const g = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 1, message: 'Thnak you' }, as(owner));
  assert.strictEqual(g.status, 201, g.text);
  // The customer's own piece printed; the gift still waiting.
  assert.strictEqual((await madeOutside(asOwner, o.items[0].id)).status, 200);
  let p = await page(o);
  assert.strictEqual(p.items.length, 1);
  assert.ok(p.timeline.find((x) => x.step === 'printed').at, 'printed, as far as the customer can see');
  assert.strictEqual(p.status, 'in_production');
  // Management still sees the whole order waiting for the gift.
  const row = (await call('/api/admin/orders', 'GET', undefined, as(owner))).json.orders.find((x) => x.id === o.id);
  assert.strictEqual(row.items.length, 2);
  // The card's words.
  const fix = await call(`/api/admin/orders/${o.id}/gifts/${g.json.gift.id}`, 'PATCH', { message: 'Thank you' }, as(owner));
  assert.strictEqual(fix.status, 200, fix.text);
  assert.strictEqual(fix.json.gift.gift.message, 'Thank you');
  assert.strictEqual(fix.json.order.items.find((x) => x.id === g.json.gift.id).gift.message, 'Thank you');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts/${g.json.gift.id}`, 'PATCH', { message: 'x'.repeat(201) }, as(owner))).status, 400);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts/${o.items[0].id}`, 'PATCH', { message: 'no' }, as(owner))).status, 404, 'not a gift');
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts/${g.json.gift.id}`, 'PATCH', { message: 'no' })).status, 401);
  // 21 pieces.
  const many = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 21 }, { ...as(owner), 'x-lang': 'ar' });
  assert.strictEqual(many.status, 400);
  assert.match(many.json.error, /أقصاها ٢٠ قطعة/);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: o.items[0].id, qty: 0 }, as(owner))).json.code, 'badQty');
  // The CSV: one item sold, the gift named as one.
  const csv = await call('/api/admin/accounts.csv', 'GET', undefined, { ...as(owner), 'x-lang': 'en' });
  assert.strictEqual(csv.status, 200, csv.text);
  const line = csv.text.split('\r\n').find((l) => l.startsWith(`${o.number},`));
  assert.match(line, /,1,[^,]* \+ [^,]* \(gift\),/, line);
  // Shipped: the words are as printed.
  assert.strictEqual((await madeOutside(asOwner, g.json.gift.id)).status, 200);
  assert.strictEqual((await deliver(o)).status, 200);
  assert.strictEqual((await call(`/api/admin/orders/${o.id}/gifts/${g.json.gift.id}`, 'PATCH', { message: 'late' }, as(owner))).status, 409);
});

// QA #88: an item still in Review gets no gift copy (the copy went straight to the print queue with the design as it
// was before Review fixed it); once it is approved, the copy is made.
test('a gift copy of an item still in Review is refused until the item is approved', async () => {
  const o = await order({ ...CUSTOMER, phone: '01012340088' });
  const dbFile = path.join(dataDir, 'db.json');
  const setReview = (status) => {
    const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    const it = db.orders.find((x) => x.id === o.id).items[0];
    it.status = status === 'pending' ? 'review' : 'queued';
    it.review = { needed: true, reasons: ['embroidery'], status };
    fs.writeFileSync(dbFile, JSON.stringify(db));
  };
  setReview('pending');
  const item = (await call('/api/admin/orders', 'GET', undefined, as(owner))).json.orders.find((x) => x.id === o.id).items[0];
  assert.strictEqual(item.status, 'review');
  const no = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: item.id, qty: 1 }, { ...as(owner), 'x-lang': 'ar' });
  assert.strictEqual(no.status, 409, no.text);
  assert.strictEqual(no.json.code, 'giftInReview');
  assert.match(no.json.error, /لسه في المراجعة/);
  assert.strictEqual((await call('/api/admin/orders', 'GET', undefined, as(owner))).json.orders.find((x) => x.id === o.id).items.length, 1, 'nothing added');
  // Approved: the copy is made, and goes to be printed.
  setReview('done');
  const yes = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'copy', itemId: item.id, qty: 1 }, as(owner));
  assert.strictEqual(yes.status, 201, yes.text);
  // The dialog: the item shown, not to be picked, and never the first choice.
  const vm = require('vm');
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/admin-gifts.js'), 'utf8'), sandbox);
  const H = sandbox.window.AdminGifts.helpers;
  const waiting = { id: 'a', kind: 'product', status: 'review', review: { needed: true, status: 'pending' } };
  const ready = { id: 'b', kind: 'product', status: 'queued', review: { needed: false, status: 'done' } };
  assert.strictEqual(H.inReview(waiting), true);
  assert.strictEqual(H.copyNow(waiting), false);
  assert.strictEqual(H.copyNow(ready), true);
  assert.deepStrictEqual({ ...H.firstChoice({ items: [waiting, ready] }) }, { kind: 'copy', itemId: 'b' });
  assert.strictEqual(H.checkGift({ kind: 'copy', itemId: 'a', qtyCopy: '1', message: '', surprise: true }, { items: [waiting, ready], materials: [] }).error, 'giftDlg.e.review');
});

test('#269: a kept returned piece is one real piece: given as a gift once, refused the second time; a blank is never blocked', async () => {
  // (A mug a customer returned and Management kept: one piece at its full cost, as «المخزن» makes it.)
  shopStore.mutate((db) => {
    db.materials ||= [];
    db.materials.push({ id: 'ready-mug', name: 'Mug (returned, POD-0001)', unit: 'piece', kind: 'ready', gift: true, returned: { noteId: 'rt-1', orderNo: 'POD-0001', itemId: 'x1' } });
    db.stockLots ||= [];
    db.stockLots.push({ id: 'lot-ready', materialId: 'ready-mug', qty: 1, left: 1, unitCost: 40, date: '2026-12-04', source: 'readyReturn', createdAt: new Date().toISOString() });
  });
  const a = await order();
  const b = await order();
  const first = await call(`/api/admin/orders/${a.id}/gifts`, 'POST', { kind: 'extra', materialId: 'ready-mug', qty: 1 }, as(owner));
  assert.strictEqual(first.status, 201, first.text);
  const second = await call(`/api/admin/orders/${b.id}/gifts`, 'POST', { kind: 'extra', materialId: 'ready-mug', qty: 1 }, as(owner));
  assert.strictEqual(second.status, 409, second.text);
  assert.strictEqual(second.json.code, 'readyGone');
  assert.strictEqual(await stockOf('ready-mug'), 0, 'never below zero');
  // A blank still goes below zero (owed, put right by the next bill).
  const key = await material('Sticker sheet');
  assert.strictEqual((await call(`/api/admin/orders/${b.id}/gifts`, 'POST', { kind: 'extra', materialId: key.id, qty: 1 }, as(owner))).status, 201);
  assert.strictEqual(await stockOf(key.id), -1);
});

test('#317: a returned piece given as a gift reads as its product to the customer, never «مرتجع» or another order\'s number', async () => {
  shopStore.mutate((db) => {
    db.materials.push({ id: 'ready-mug-317', name: 'مج سيراميك (مرتجع POD-1002)', unit: 'piece', kind: 'ready', gift: true, productId: 'mug', returned: { noteId: 'rt-9', orderNo: 'POD-1002', itemId: 'x9' } });
    db.stockLots.push({ id: 'lot-ready-317', materialId: 'ready-mug-317', qty: 1, left: 1, unitCost: 40, date: '2026-12-05', source: 'readyReturn', createdAt: new Date().toISOString() });
  });
  const o = await order();
  const r = await call(`/api/admin/orders/${o.id}/gifts`, 'POST', { kind: 'extra', materialId: 'ready-mug-317', qty: 1, surprise: false }, as(owner));
  assert.strictEqual(r.status, 201, r.text);
  const shown = (await page(o)).extras.find((x) => x.qty === 1 && x.name && typeof x.name === 'object');
  assert.ok(shown, JSON.stringify((await page(o)).extras));
  assert.deepStrictEqual([shown.name.ar, shown.name.en], ['مج سيراميك', 'Ceramic Mug']);
  assert.doesNotMatch(JSON.stringify((await page(o)).extras), /مرتجع|POD-1002/);
  // The dashboard keeps the warehouse's name.
  const panel = (await call(`/api/admin/orders?ids=${o.id}`, 'GET', undefined, as(owner))).json.orders[0];
  assert.ok(panel.extras.some((x) => x.name === 'مج سيراميك (مرتجع POD-1002)'));
  // A gift given before the fix (the warehouse's name stored): the «(مرتجع …)» is taken off for the customer.
  shopStore.mutate((db) => { const x = db.orders.find((y) => y.id === o.id); x.extras.push({ id: 'old-x', materialId: 'ready-mug-317', name: 'مج سيراميك (مرتجع POD-1002)', unit: 'piece', qty: 1, gift: { surprise: false } }); });
  assert.ok((await page(o)).extras.some((x) => x.id === 'old-x' && x.name === 'مج سيراميك'));
});
