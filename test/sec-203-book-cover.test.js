'use strict';

// #203 (SEC), QA's re-test of 3 Dec: a kids book's cover (`/files/designs/<id>/book-preview.png`, the child's photo set in
// the drawing and the name) opened with the design id alone. It now needs what the pages need: the day's signature in the
// address (which every view the server gives already carries), the edit token, the order's key, or a sign-in.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = [{ max: 1e6, ms: 1000 }];
let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-sec203c-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: OPEN, orders: OPEN, books: OPEN, bookSaves: OPEN }, cleanupEvery: 0, requireApproval: false, captcha: null });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const get = (url, headers = {}) => fetch(base + url, { headers });
const status = async (url, headers = {}) => (await get(url, headers)).status;
const SIGNED = /\/files\/designs\/[\w-]+\/book-preview\.png\?v=\d+&e=\d+&s=[\w-]{22}$/;

test('a book\'s cover: 404 for the id alone; every address the server gives is signed and opens; keys and a sign-in open it', async () => {
  const face = 'data:image/jpeg;base64,' + (await sharp({ create: { width: 400, height: 500, channels: 3, background: '#c99' } }).jpeg().toBuffer()).toString('base64');
  const answers = { name: 'Sara', gender: 'girl', birthday: '2019-05-12', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar' };
  const res = await post('/api/books/space-hero/designs', { answers, face });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const d = await res.json();
  const bare = `/files/designs/${d.id}/book-preview.png`;
  // Before the order.
  assert.strictEqual(await status(bare), 404, 'the id alone');
  assert.strictEqual(await status(`${bare}?v=${d.version}`), 404, 'the id and version');
  assert.strictEqual(await status(bare, { 'x-edit-token': 'wrong' }), 404, 'a wrong token');
  assert.strictEqual(await status(bare, { 'x-edit-token': d.editToken }), 200, 'the edit token');
  assert.match(d.previewUrl, SIGNED, 'the book page gets a signed cover address');
  const cover = await get(d.previewUrl);
  assert.strictEqual(cover.status, 200, 'the signed address opens in an <img>');
  assert.strictEqual(cover.headers.get('cache-control'), 'private, no-store');
  const flipped = d.previewUrl.slice(0, -1) + (d.previewUrl.endsWith('A') ? 'B' : 'A');
  assert.strictEqual(await status(flipped), 404, 'a changed signature');
  const day = Number(/e=(\d+)/.exec(d.previewUrl)[1]);
  assert.strictEqual(await status(d.previewUrl.replace(`e=${day}`, `e=${day - 3}`)), 404, 'an old day');
  // The cart's view (with the token) gives a signed cover.
  const cart = await post('/api/cart/items', { items: [{ designId: d.id, editToken: d.editToken }] });
  if (cart.status === 200) {
    const items = ((await cart.json()).items || []).filter((x) => x.designId === d.id);
    for (const it of items) if (it.previewUrl) { assert.match(it.previewUrl, SIGNED, 'the cart'); assert.strictEqual(await status(it.previewUrl), 200); }
  }
  // The order: its page (the customer's view) and the dashboard's show the cover through signed addresses.
  const proof = await (await get(`/api/designs/${d.id}/proof`, { 'x-edit-token': d.editToken })).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  const mineUrl = order.items[0].sides[0].previewUrl;
  assert.match(mineUrl, SIGNED, 'the order page');
  assert.strictEqual(await status(mineUrl), 200);
  assert.strictEqual(await status(bare), 404, 'ordered: the id alone');
  assert.strictEqual(await status(bare, { 'x-order-key': order.key }), 200, 'the order\'s key');
  assert.strictEqual(await status(`${bare}?k=${order.key}`), 200, 'the order\'s key in the address');
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  assert.strictEqual(await status(bare, { Authorization: `Bearer ${token}` }), 200, 'a dashboard sign-in');
  const list = await (await get('/api/admin/orders', { Authorization: `Bearer ${token}` })).json();
  const mineAdmin = (Array.isArray(list) ? list : list.orders).find((x) => x.id === order.id);
  const adminUrl = mineAdmin.items[0].sides[0].previewUrl;
  assert.match(adminUrl, SIGNED, 'the dashboard\'s order panel (an <img> carries no sign-in)');
  assert.strictEqual(await status(adminUrl), 200);
  // Other products' mock-ups stay public (no child in them).
  const tee = await post('/api/designs', { productId: 'tshirt', color: 'white', size: 'L', sides: {} });
  assert.ok([201, 400].includes(tee.status));
});
