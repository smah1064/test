'use strict';

// QA #322: a gloss choice (or any option) sent as a list, an object or true is refused, whether gloss is on or off.
// (This file held the tests of "let our team place the gloss" until Management removed it on 5 Dec 2026, #339.)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const open = [{ max: 1e6, ms: 1000 }];
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
const SIDE = { editor: { objects: [{ type: 'image', src: 'x' }, { type: 'i-text', text: 'Sara' }] } };
const NOTE = 'الاسم بس يلمع، من غير اللوجو';

async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-glossteam-'));
  const app = createApp({ dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: true, limits: { designs: open, orders: open, reorder: open }, raisedGloss: true, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b, h = {}) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const admin = (u, method = 'GET', b) => fetch(base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: b === undefined ? undefined : JSON.stringify(b) });
  const products = (await (await fetch(`${base}/api/products`)).json()).products;
  const big = await sharp({ create: { width: 1200, height: 752, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const small = await sharp({ create: { width: 60, height: 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
  const maskFor = async (productId, name) => {
    const sd = products.find((p) => p.id === productId).sides.find((x) => x.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
    const bleed = sd.bleedIn || 0;
    const wIn = sd.printWidthIn;
    const w = Math.round((wIn + 2 * bleed) * 600);
    const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
    return sharp({ create: { width: w, height: h, channels: 3, background: '#000000' } }).greyscale().png().toBuffer();
  };
  const make = async (body) => {
    const r = await post('/api/designs', body);
    assert.strictEqual(r.status, 201, await r.clone().text());
    const { id, uploadToken, files } = await r.json();
    for (const name of files) {
      const b = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.startsWith('gloss-') ? await maskFor(body.productId, name) : name.includes('print') ? big : small;
      const u = await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
      assert.strictEqual(u.status, 204, name);
    }
    const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
    assert.strictEqual(done.status, 200, await done.clone().text());
    return done.json();
  };
  const quote = async (ids) => (await post('/api/cart/quote', { designIds: ids })).json();
  const order = async (ids, extraBody = {}) => {
    const approvals = {};
    for (const id of ids) approvals[id] = { proofHash: (await (await fetch(`${base}/api/designs/${id}/proof`)).json()).proofHash };
    const q = await quote(ids);
    const r = await post('/api/orders', { customer: CUSTOMER, designIds: ids, expectedTotal: q.total, approvals, ...extraBody });
    assert.strictEqual(r.status, 201, await r.clone().text());
    return r.json();
  };
  const adminOrder = async (o) => (await (await admin(`/api/admin/orders?ids=${o.id}`)).json()).orders[0];
  const stop = () => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { base, post, admin, make, quote, order, adminOrder, stop, dataDir };
}
const team = (extra) => ({ productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE }, glossTeam: { sides: ['front'], note: NOTE }, ...extra });
const said = async (r, status, re) => {
  const text = await r.text();
  assert.strictEqual(r.status, status, text);
  if (re) assert.match(text, re);
};

test('QA #322: switched off, a gloss choice sent as a list (or any non-text value) is refused', { timeout: 120000 }, async () => {
  const s = await start({ raisedGloss: false });
  try {
    for (const gloss of [['front'], ['both'], true, { id: 'front' }, ['none']]) {
      const r = await s.post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', options: { gloss, lamination: 'matte' }, sides: { front: SIDE } });
      assert.strictEqual(r.status, 400, JSON.stringify(gloss));
    }
    // The same for any option: a list for the lamination.
    assert.strictEqual((await s.post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', options: { lamination: ['matte'] }, sides: { front: SIDE } })).status, 400);
    // Text still works.
    assert.strictEqual((await s.post('/api/designs', { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'none', lamination: 'matte' }, sides: { front: SIDE } })).status, 201);
  } finally {
    s.stop();
  }
});
