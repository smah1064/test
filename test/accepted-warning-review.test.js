'use strict';

// QA #39 (owner's decision, 28 Nov): a job whose customer went on past a print-check warning goes to Review first.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-accepted-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0 });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const CUSTOMER = { name: 'Mona Ali', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' };

async function placed(extra) {
  const c = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi', left: 200, top: 300 }] } } }, ...extra })).json();
  for (const name of c.files) {
    const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: '#c0392b' } }).png().toBuffer();
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${base}/api/designs/${c.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': c.uploadToken }, body: data });
  }
  const d = await (await fetch(`${base}/api/designs/${c.id}/complete`, { method: 'POST', headers: { 'x-upload-token': c.uploadToken } })).json();
  const proof = await (await fetch(`${base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  return (await post('/api/orders', { customer: CUSTOMER, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } })).json();
}

test('"Add to cart anyway" after a warning: the job waits in Review, with the reason', async () => {
  const o = await placed({ checksAccepted: true, clientChecks: [{ id: 'contrast', level: 'warn', params: {} }] });
  assert.strictEqual(o.items[0].status, 'review');
  assert.ok(o.items[0].review.reasons.includes('accepted'), JSON.stringify(o.items[0].review));
});

test('no warning gone past: the job goes to the queue as before', async () => {
  const o = await placed({});
  assert.notStrictEqual(o.items[0].status, 'review');
});

test('only a true is taken (no other value marks it)', async () => {
  const o = await placed({ checksAccepted: 'yes' });
  assert.notStrictEqual(o.items[0].status, 'review');
});
