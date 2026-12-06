'use strict';

// #203 (SEC, 2 Dec): a kids book's page images (the child's face, name, birthday, parents, city) opened for anyone
// with the design's id. They now need what the book's data needs: its edit token, the order's key, a sign-in, or a
// signed link the server gave one of those (good for a day or two, tied to the book's version).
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
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-sec203-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: OPEN, orders: OPEN, books: OPEN, bookSaves: OPEN }, cleanupEvery: 0, requireApproval: false, captcha: null });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const status = async (url, headers = {}) => (await fetch(base + url, { headers })).status;

test('a book\'s page images: 404 for an id alone, before and after the order; open with the token, the key, a sign-in or the signed link', async () => {
  const face = 'data:image/jpeg;base64,' + (await sharp({ create: { width: 400, height: 500, channels: 3, background: '#c99' } }).jpeg().toBuffer()).toString('base64');
  const answers = { name: 'Sara', gender: 'girl', birthday: '2019-05-12', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar' };
  const res = await post('/api/books/space-hero/designs', { answers, face });
  assert.strictEqual(res.status, 201, await res.clone().text());
  const d = await res.json();
  const page = `/api/books/designs/${d.id}/pages/1.jpg?v=${d.version}`;
  // Before the order.
  assert.strictEqual(await status(page), 404, 'the id alone');
  assert.strictEqual(await status(page, { 'x-edit-token': 'wrong' }), 404);
  assert.strictEqual(await status(page, { 'x-edit-token': d.editToken }), 200, 'the edit token');
  assert.match(d.pagesKey, /^e=\d+&s=[\w-]{22}$/, 'the book page gets a signed key for its <img>');
  assert.strictEqual(await status(`${page}&${d.pagesKey}`), 200, 'the signed link');
  const flipped = d.pagesKey.slice(0, -1) + (d.pagesKey.endsWith('A') ? 'B' : 'A');
  assert.strictEqual(await status(`${page}&${flipped}`), 404, 'a changed signature');
  const day = Number(/e=(\d+)/.exec(d.pagesKey)[1]);
  assert.strictEqual(await status(`${page}&${d.pagesKey.replace(`e=${day}`, `e=${day - 3}`)}`), 404, 'an old day');
  // The proof: pages only with the token; then signed links that open.
  const open = await (await fetch(`${base}/api/designs/${d.id}/proof`)).json();
  assert.deepStrictEqual(open.pages || [], [], 'no pages for the id alone');
  const mine = await (await fetch(`${base}/api/designs/${d.id}/proof`, { headers: { 'x-edit-token': d.editToken } })).json();
  assert.ok(mine.pages && mine.pages.length > 1, 'the cart (with the token) sees the pages');
  assert.strictEqual(await status(mine.pages[1]), 200, 'its links open in an <img>');
  // After the order.
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'مدينة نصر', address: '3 شارع 9' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: mine.proofHash } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  assert.strictEqual(await status(page), 404, 'ordered: the id alone');
  assert.strictEqual(await status(page, { 'x-order-key': order.key }), 200, 'the order\'s key');
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  assert.strictEqual(await status(page, { Authorization: `Bearer ${token}` }), 200, 'a dashboard sign-in');
  // The samples stay public: they show no child.
  assert.strictEqual(await status('/api/books/space-hero/sample/1.jpg?lang=en'), 200);
});
