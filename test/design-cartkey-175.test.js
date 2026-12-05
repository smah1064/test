'use strict';

// #175 (security review, 2 Dec 2026): a saved design keeps the visitor's anonymous daily key for «التسويق» (cartKey),
// but it never leaves the server: not in GET /api/designs/:id (which needs only the design id, found in public picture
// links), not in the answer to saving it, and a copy (order again) doesn't carry the first visitor's key.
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
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cartkey-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('#175: a design\'s cartKey stays on the server', { timeout: 60000 }, async () => {
  const H = { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 7)' };
  const r = await (await fetch(`${base}/api/designs`, { method: 'POST', headers: H, body: JSON.stringify({ productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } }) })).json();
  assert.ok(r.id, JSON.stringify(r));
  assert.strictEqual(r.cartKey, undefined);
  const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const done = await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  assert.strictEqual(done.status, 200);
  const completed = await done.json();
  assert.strictEqual(completed.cartKey, undefined, 'not in the answer to completing it');
  // The server did keep it (else this test proves nothing).
  const db = JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
  const stored = Array.isArray(db.designs) ? db.designs.find((d) => d.id === r.id) : (db.designs || {})[r.id];
  assert.match(String(stored && stored.cartKey), /^[a-f0-9]{16,}$/, 'the server keeps the visitor key');
  // Anyone with the design id: no key.
  const got = await fetch(`${base}/api/designs/${r.id}`);
  assert.strictEqual(got.status, 200);
  const text = await got.text();
  assert.doesNotMatch(text, /cartKey/, text.slice(0, 300));
  assert.ok(!text.includes(stored.cartKey));
});
