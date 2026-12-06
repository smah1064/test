'use strict';

// #340 F2 (Management's approved pictures, 6 Dec 2026): the finishes under an item on the shop's pages (one list, folded
// past three in the cart and the order page only), and the second tick «موافق على مكان كل تشطيب ولونه» that the server
// asks for at checkout and on the proof link for a design with finishes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const FL = require('../public/js/finish-list');

const L = (pass, ar, price) => ({ pass, name: { en: pass, ar }, price });

test('the list: one line per finish, prices only when asked, folded past three only when asked', () => {
  const five = [L('spotuv', 'لمعة مسطّحة', 600), L('raisedgloss', 'لمعة بارزة 3D', 900), L('raisedfoil-gold', 'فويل بارز ذهبي', 1100), L('hotfoil-gold', 'بصمة فويل ذهبي', 800), L('hotfoil-white', 'بصمة فويل أبيض', 800)];
  assert.strictEqual(FL.html([]), '');
  const one = FL.html(five.slice(0, 1), { lang: 'ar', price: true, fold: true });
  assert.strictEqual((one.match(/class="fin-line"/g) || []).length, 1);
  assert.doesNotMatch(one, /data-fin-more/, 'no button for one');
  assert.match(one, /fin-price/);
  const three = FL.html(five.slice(0, 3), { lang: 'ar', fold: true });
  assert.doesNotMatch(three, /data-fin-more/, 'no button for three');
  assert.doesNotMatch(three, /fin-price/, 'names only');
  const folded = FL.html(five, { lang: 'ar', fold: true, key: 'x1' });
  assert.strictEqual((folded.match(/data-fin-extra hidden/g) || []).length, 2, 'two hidden');
  assert.match(folded, /aria-expanded="false" aria-controls="fin-x1"/);
  assert.match(folded, /<ul class="fin-lines" id="fin-x1">/);
  const open = FL.html(five, { lang: 'ar', fold: false });
  assert.doesNotMatch(open, /data-fin-extra|data-fin-more/, 'the proof and the invoice never fold');
  assert.match(open, /بصمة فويل أبيض/);
  assert.match(FL.html(five, { lang: 'en' }), /hotfoil-white/);
  // (A name is escaped.)
  assert.match(FL.html([L('spotuv', '<b>x</b>', 1)], { lang: 'ar' }), /&lt;b&gt;x&lt;\/b&gt;/);
});

const open = [{ max: 1e6, ms: 1000 }];
const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };

test('the second tick: checkout and the proof link refuse a design with finishes approved without it', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fin-pages-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: true, limits: { designs: open, orders: open }, finishes: true });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  try {
    const products = (await (await fetch(`${base}/api/products`)).json()).products;
    const make = async (body) => {
      const r = await post('/api/designs', body);
      assert.strictEqual(r.status, 201, await r.clone().text());
      const { id, uploadToken, files } = await r.json();
      for (const name of files) {
        const fin = /^fin-.+-([a-z0-9]+)-print\.png$/.exec(name);
        let b;
        if (fin) {
          const sd = products.find((p) => p.id === body.productId).sides.find((x) => x.id === fin[1]);
          const bleed = sd.bleedIn || 0;
          const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
          b = await sharp({ create: { width: Math.round((wIn + 2 * bleed) * 100), height: Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100), channels: 3, background: '#000000' } }).greyscale().png().toBuffer();
        } else if (name.endsWith('.svg')) b = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
        else b = await sharp({ create: { width: name.includes('print') ? 1200 : 60, height: name.includes('print') ? 800 : 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
        assert.ok((await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b })).ok, name);
      }
      assert.strictEqual((await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } })).status, 200);
      return id;
    };
    const order = async (id, approval) => {
      const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
      const proof = (await (await fetch(`${base}/api/designs/${id}/proof`)).json()).proofHash;
      return post('/api/orders', { customer: CUSTOMER, designIds: [id], expectedTotal: q.total, approvals: { [id]: { proofHash: proof, ...approval } } });
    };
    const fin = await make({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: SIDE, 'fin-spotuv-front': { parts: 1 }, 'fin-hotfoil-gold-front': { parts: 1 } } });
    let r = await order(fin, {});
    assert.strictEqual(r.status, 400);
    assert.strictEqual((await r.json()).code, 'finishApprove');
    r = await order(fin, { finishes: true });
    assert.strictEqual(r.status, 201, await r.clone().text());
    const placed = await r.json();
    assert.deepStrictEqual(placed.items[0].finishes.map((f) => f.pass), ['spotuv', 'hotfoil-gold']);
    // A design without finishes: one tick, as today.
    const plain = await make({ productId: 'letterhead', color: 'white', size: '100', sides: { front: SIDE } });
    assert.strictEqual((await order(plain, {})).status, 201);
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
