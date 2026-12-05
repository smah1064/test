'use strict';

// #306, second sheet (owner's yes, 5 Dec 2026), E2, the server's part: a face that is ONLY the black background («خلفية سودا») of the
// black card is printed (its print file is required and stored) but is not charged as a second side ("an empty back is printed but not
// charged: our reading of 'the price covers both faces'"); a design whose every face is only the black background is an empty design.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { PRODUCTS, printWidthFor } = require('../src/products');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
const req = (method, url, body, token) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
const post = (url, body) => req('POST', url, body);
const biz = () => PRODUCTS.find((p) => p.id === 'bizcards');

const BLACK = { type: 'rect', name: 'BlackCard', blackCard: true, fill: '#1d1d1d', left: 0, top: 0, width: 400, height: 260, selectable: false, evented: false };
const TEXT = { type: 'i-text', text: 'Hi' };

/** Creates a design with the given objects per side and uploads its files; returns { status, body } or { status, id, stored }. */
async function design(color, sides, size = '100') {
  const p = biz();
  const payload = Object.fromEntries(Object.entries(sides).map(([id, objects]) => [id, { editor: { objects } }]));
  const res = await post('/api/designs', { productId: 'bizcards', color, size, sides: payload });
  const created = await res.json();
  if (res.status !== 201) return { status: res.status, body: created };
  for (const name of created.files) {
    let body;
    const side = p.sides.find((s) => name.startsWith(s.id)) || p.sides[0];
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>');
    else if (name.includes('print')) {
      const wIn = printWidthFor(p, side, size) + 2 * (side.bleedIn || 0);
      const hIn = (printWidthFor(p, side, size) * side.printArea.h) / side.printArea.w + 2 * (side.bleedIn || 0);
      body = await sharp({ create: { width: Math.round(wIn * 100), height: Math.round(hIn * 100), channels: 4, background: '#1d1d1d' } }).png().toBuffer();
    } else body = await sharp({ create: { width: 60, height: 72, channels: 4, background: '#ffffff' } }).png().toBuffer();
    assert.strictEqual((await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body })).status, 204);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  const stored = await (await fetch(`${base}/api/designs/${created.id}`)).json();
  return { status: 201, id: created.id, files: created.files, stored };
}
const quote = async (id) => (await (await post('/api/cart/quote', { designIds: [id] })).json());

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-black-back-306-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const owner = (await (await post('/api/admin/login', { password: 'secret-owner-pass' })).json()).token;
  // Management turns the black paper on, as in «المنتجات».
  assert.strictEqual((await req('PUT', '/api/admin/catalog/bizcards', { colors: {} }, owner)).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('front designed, back only the black background: ONE side charged (150 + 40 = 190), the back is stored as a printed side with blackOnly', async () => {
  const d = await design('black', { front: [BLACK, TEXT], back: [BLACK] });
  assert.strictEqual(d.status, 201, JSON.stringify(d.body));
  assert.ok(d.files.some((f) => f.startsWith('back') && f.includes('print')), 'the back print file is required');
  const sides = d.stored.sides || [];
  const back = sides.find((s) => s.id === 'back');
  assert.ok(back, 'the back is a stored side');
  assert.strictEqual(back.blackOnly, true);
  assert.ok(!sides.find((s) => s.id === 'front').blackOnly);
  assert.strictEqual((await quote(d.id)).items[0].price, 190);
});

test('front and back both designed: 200 + 40 = 240, neither is blackOnly', async () => {
  const d = await design('black', { front: [BLACK, TEXT], back: [BLACK, TEXT] });
  assert.strictEqual(d.status, 201, JSON.stringify(d.body));
  assert.ok(!(d.stored.sides || []).some((s) => s.blackOnly));
  assert.strictEqual((await quote(d.id)).items[0].price, 240);
});

test('the same black-layer-only back on matte white paper is NOT blackOnly (and is charged: the server reads the paper, not a flag)', async () => {
  const d = await design('matte', { front: [TEXT], back: [BLACK] });
  assert.strictEqual(d.status, 201, JSON.stringify(d.body));
  assert.ok(!(d.stored.sides || []).some((s) => s.blackOnly));
  assert.strictEqual((await quote(d.id)).items[0].price, 200);
});

test('a design whose every side is only the black background is refused as empty (sideEmpty)', async () => {
  const d = await design('black', { front: [BLACK], back: [BLACK] });
  assert.strictEqual(d.status, 400);
  assert.strictEqual(d.body.code, 'sideEmpty');
  const one = await design('black', { front: [BLACK] });
  assert.strictEqual(one.status, 400);
  assert.strictEqual(one.body.code, 'sideEmpty');
});

test('a side with the black background AND a text is a normal charged side; a client flag cannot make a side black-only', async () => {
  const d = await design('black', { front: [BLACK, TEXT], back: [BLACK, TEXT] });
  assert.strictEqual(d.status, 201);
  assert.ok(!(d.stored.sides || []).some((s) => s.blackOnly));
  // A flag sent by the client on a side that has more than the layer is ignored (computed from the JSON).
  const f = await design('black', { front: [BLACK, TEXT], back: [{ ...BLACK, blackOnly: true }, { ...TEXT, blackCard: true }] });
  assert.strictEqual(f.status, 201, JSON.stringify(f.body));
  assert.ok(!(f.stored.sides || []).some((s) => s.blackOnly), 'a text flagged blackCard is not a rect: the back is charged');
});

// The main chat's check on #319 (5 Dec 2026): "a black front-only card costs the same as a white one plus black's paper price".
// Read against the white card's own price and the served paper price, not against fixed numbers, at two pack sizes.
test('a black card with only its front designed costs a white front-only card plus the black paper\'s price (100 and 500 cards)', async () => {
  const { paperPrice } = require('../src/products');
  for (const size of ['100', '500']) {
    const white = await design('matte', { front: [TEXT] }, size);
    const black = await design('black', { front: [BLACK, TEXT], back: [BLACK] }, size);
    assert.strictEqual(white.status, 201, JSON.stringify(white.body));
    assert.strictEqual(black.status, 201, JSON.stringify(black.body));
    const w = (await quote(white.id)).items[0].price;
    const b = (await quote(black.id)).items[0].price;
    const paper = paperPrice(biz(), 'black', size);
    assert.ok(paper > 0, `the black paper has a price for ${size} cards`);
    assert.strictEqual(b, w + paper, `${size} cards: black front-only ${b} = white front-only ${w} + paper ${paper}`);
  }
});
