'use strict';

// #127 (Management's decision, 1 Dec 2026): a customer keeps up to 50 saved designs; a new one with the list full is
// never made by deleting an old one silently: the save is refused with the list, so the page asks which to delete.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-drafts-full-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { draftSave: [OPEN], signup: [OPEN], login: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('50 saved designs: a 51st is refused with the list (nothing deleted); one deleted, it is kept; saving an old one again works', async () => {
  const su = await fetch(`${base}/api/account/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Mona Family', phone: '01055001122', password: 'a-long-password-1' }) });
  assert.strictEqual(su.status, 201, await su.clone().text());
  const cookie = su.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const body = JSON.stringify({ designs: { front: [{ type: 'i-text', text: 'hi' }] }, colorId: 'white', sizeId: '11oz' });
  const put = (key) => fetch(`${base}/api/account/drafts/${key}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', cookie, 'x-lang': 'ar' }, body });
  const keys = ['mug', ...Array.from({ length: 49 }, (_, i) => `mug~slot${String(i + 2).padStart(4, '0')}`)];
  for (const k of keys) assert.strictEqual((await put(k)).status, 200, k);
  const list = async () => (await (await fetch(`${base}/api/account/drafts`, { headers: { cookie } })).json()).drafts.map((d) => d.key);
  assert.strictEqual((await list()).length, 50, 'all 50 kept (the cap was 20)');

  // The 51st: refused, with the 50 to choose from; the 1st is still there.
  const r = await put('mug~slot0051');
  assert.strictEqual(r.status, 409);
  const why = await r.json();
  assert.strictEqual(why.code, 'draftsFull');
  assert.strictEqual(why.max, 50);
  assert.strictEqual(why.drafts.length, 50);
  assert.ok(why.drafts.every((d) => d.key && d.productId === 'mug' && d.productName && d.savedAt));
  assert.match(why.error, /وصلت لأقصى عدد \(٥٠\) من التصميمات المحفوظة: امسح واحد عشان تحفظ ده/);
  let now = await list();
  assert.strictEqual(now.length, 50);
  assert.ok(now.includes('mug'), 'the oldest is not deleted');
  assert.ok(!now.includes('mug~slot0051'));

  // An existing one saved again: fine at the cap.
  assert.strictEqual((await put('mug~slot0002')).status, 200);
  // One deleted by the customer: the new one is kept.
  assert.ok((await fetch(`${base}/api/account/drafts/mug~slot0003`, { method: 'DELETE', headers: { cookie } })).ok);
  assert.strictEqual((await put('mug~slot0051')).status, 200);
  now = await list();
  assert.strictEqual(now.length, 50);
  assert.ok(now.includes('mug') && now.includes('mug~slot0051') && !now.includes('mug~slot0003'));
});
