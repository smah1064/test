'use strict';

// #306, second sheet (owner's yes, 5 Dec 2026), the main chat's parts M7 and M9: business cards' «أسود مطفي» (black
// printed on the white card) and the team's gloss fee as data and settings.
// - The black paper is built switched off: not in the shop, refused at design time, until Management turns it on in
//   «المنتجات» → Business cards → colours; turned off again the same way.
// - Its price per pack (a SAMPLE, +EGP 40 per 100 cards) reaches every total: the design's price and the cart's quote.
// - The team's fee: EGP 50 by default on business cards and folded cards (Management, 5 Dec: "only for 50 egp not 100"),
//   Management's stored amount wins; none on other products.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { PRODUCTS, printWidthFor, paperPrice, glossTeamFee } = require('../src/products');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let owner;
const req = (method, url, body, token) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
const post = (url, body, token) => req('POST', url, body, token);
const put = (url, body, token = owner) => req('PUT', url, body, token);
const shop = async () => (await (await fetch(`${base}/api/products`)).json()).products;
const biz = () => PRODUCTS.find((p) => p.id === 'bizcards');

async function design(color, size = '100') {
  const p = biz();
  const side = p.sides[0];
  const res = await post('/api/designs', { productId: 'bizcards', color, size, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } });
  const created = await res.json();
  if (res.status !== 201) return { status: res.status, body: created };
  for (const name of created.files) {
    let body;
    if (name.endsWith('.svg')) body = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>');
    else if (name.includes('print')) {
      const wIn = printWidthFor(p, side, size) + 2 * (side.bleedIn || 0);
      const hIn = (printWidthFor(p, side, size) * side.printArea.h) / side.printArea.w + 2 * (side.bleedIn || 0);
      body = await sharp({ create: { width: Math.round(wIn * 100), height: Math.round(hIn * 100), channels: 4, background: '#2050c0' } }).png().toBuffer();
    } else body = await sharp({ create: { width: 60, height: 72, channels: 4, background: '#ffffff' } }).png().toBuffer();
    assert.strictEqual((await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body })).status, 204);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return { status: 201, id: created.id };
}
const quote = async (id) => (await (await post('/api/cart/quote', { designIds: [id] })).json());

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-black-306-'));
  // Management's own team fee for folded cards, stored (its dashboard field comes with its picture).
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ glossTeamFees: { foldedcards: 70 } }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await (await post('/api/admin/login', { password: 'secret-owner-pass' })).json()).token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the data: black is business cards\' own paper, off, priced per pack, its blank the white card\'s; other papers cost nothing more', () => {
  const black = biz().colors.find((c) => c.id === 'black');
  assert.ok(black, 'black is a business-card paper');
  assert.deepStrictEqual([black.name.ar, black.off, black.startsOff, black.blankOf], ['أسود مطفي', true, true, 'matte']);
  assert.strictEqual(paperPrice(biz(), 'black', '100'), 40);
  assert.strictEqual(paperPrice(biz(), 'black', '1000'), 260);
  assert.strictEqual(paperPrice(biz(), 'matte', '100'), 0);
  assert.strictEqual(paperPrice(biz(), undefined, '100'), 0);
  // (Only business cards get black: the shared paper list is unchanged.)
  for (const p of PRODUCTS.filter((x) => x.id !== 'bizcards')) assert.ok(!p.colors.some((c) => c.id === 'black' && c.startsOff), p.id);
});

test('the team fee: EGP 50 by default, Management\'s stored amount wins, none on other products', () => {
  assert.strictEqual(glossTeamFee(biz()), 50);
  assert.strictEqual(glossTeamFee(PRODUCTS.find((p) => p.id === 'foldedcards')), 70, 'the stored amount');
  assert.strictEqual(glossTeamFee(PRODUCTS.find((p) => p.id === 'mug')), 0);
});

test('switched off: not in the shop, refused; Management turns it on in «المنتجات», and off again', async () => {
  assert.ok(!(await shop()).find((p) => p.id === 'bizcards').colors.some((c) => c.id === 'black'), 'not offered');
  const refused = await design('black');
  assert.strictEqual(refused.status, 409, 'as any colour switched off');
  assert.strictEqual(refused.body.code, 'colorUnavailable');
  // The dashboard sends only the colours that are off or sold out: black left out = turned on.
  let r = await put('/api/admin/catalog/bizcards', { colors: {} });
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.ok((await shop()).find((p) => p.id === 'bizcards').colors.some((c) => c.id === 'black'), 'on');
  // Another change to the product (no colours sent) keeps it on.
  r = await put('/api/admin/catalog/bizcards', { lowStockAt: 5 });
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.ok((await shop()).find((p) => p.id === 'bizcards').colors.some((c) => c.id === 'black'), 'still on');
  // The price: black's pack price on top of the same card on matte white, in the design and the cart.
  const white = await design('matte');
  const dark = await design('black');
  assert.strictEqual(dark.status, 201, JSON.stringify(dark.body));
  const [qw, qd] = [await quote(white.id), await quote(dark.id)];
  assert.strictEqual(qd.items[0].price - qw.items[0].price, 40, 'black adds its pack price');
  assert.strictEqual(qd.subtotal - qw.subtotal, 40);
  // Off again.
  r = await put('/api/admin/catalog/bizcards', { colors: { black: { off: true } } });
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.ok(!(await shop()).find((p) => p.id === 'bizcards').colors.some((c) => c.id === 'black'), 'off again');
  assert.strictEqual((await design('black')).body.code, 'colorUnavailable');
});
