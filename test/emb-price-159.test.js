'use strict';

// Embroidery is its own price, separate from printing (Management, 1 Dec 2026, QA #159): a side that is only
// embroidered is not a printed side. A T-shirt with its front embroidered and its back printed costs one printed side
// + the embroidery surcharge set in the dashboard, not two printed sides + embroidery.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { getProduct } = require('../src/products');

test('front embroidered + back printed: one printed side + embroidery; both printed + embroidery: two sides + embroidery', { timeout: 120000 }, async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-emb159-'));
  const open = [{ max: 1e6, ms: 1000 }];
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: open, orders: open } });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const big = await sharp({ create: { width: 3600, height: 4200, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const small = await sharp({ create: { width: 60, height: 72, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
  const priceOf = async (sides) => {
    const r = await post('/api/designs', { productId: 'tshirt', color: 'white', size: 'L', method: 'embroidery', sides });
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    for (const name of files) {
      const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.includes('print') ? big : small;
      await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body });
    }
    const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 200, `${files} ${await done.clone().text()}`);
    const q = await (await post('/api/cart/quote', { designIds: [id] })).json();
    return q.subtotal;
  };
  try {
    const p = getProduct('tshirt');
    const size = p.sizes.find((z) => z.id === 'L');
    const one = p.basePrice + (size.surcharge || 0);
    const side = p.extraSidePrice != null ? p.extraSidePrice : 100;
    const embFee = p.embroidery.surcharge;
    assert.strictEqual(await priceOf({ emb: SIDE, back: SIDE }), one + embFee, 'front embroidery + back print');
    assert.strictEqual(await priceOf({ emb: SIDE }), one + embFee, 'embroidery only');
    assert.strictEqual(await priceOf({ emb: SIDE, front: SIDE, back: SIDE }), one + side + embFee, 'front print + embroidery + back print');
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
