'use strict';

// #306 P1 (approved sheet 2, F3): Management sets the team's gloss fee in Accounts → «إعدادات التوصيل والدفع».
// One amount for every product with raised gloss; a Finance change waits for Management; 0 is allowed (asked twice in
// the browser); empty, negative or text is refused; the shop's products read the new fee at once and keep it after a restart.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const { PRODUCTS } = require('../src/products');

let server;
let base;
let dataDir;
let owner;
let fin;
let ops;
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username, username, roles }, owner);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` });
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token;
};
const glossProducts = () => PRODUCTS.filter((p) => typeof p.glossTeamFeeDefault === 'number');

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-gfee-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  fin = await addMember('hoda', ['finance']);
  ops = await addMember('ahmed', ['operations']);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the form reads the fee; Management saves one amount for every gloss product; bad amounts are refused', async () => {
  assert.ok(glossProducts().length >= 1, 'at least one product offers the team\'s gloss');
  const before = await call('/api/admin/gloss-team-fee', 'GET', undefined, owner);
  assert.strictEqual(before.status, 200, before.text);
  assert.deepStrictEqual(before.json, { fee: 50, saved: false, default: 50 });
  assert.strictEqual((await call('/api/admin/gloss-team-fee')).status, 401);
  assert.strictEqual((await call('/api/admin/gloss-team-fee', 'GET', undefined, ops)).status, 403, 'Operations does not see the money settings');
  for (const bad of [{}, { fee: '' }, { fee: -5 }, { fee: 'abc' }]) {
    const r = await call('/api/admin/gloss-team-fee', 'PUT', bad, owner);
    assert.strictEqual(r.status, 400, JSON.stringify(bad));
  }
  const r = await call('/api/admin/gloss-team-fee', 'PUT', { fee: 65 }, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json, { fee: 65, saved: true, default: 50 });
  for (const p of glossProducts()) assert.strictEqual(p.glossTeamFee, 65, p.id);
  // 0 is allowed (the browser asks twice first).
  assert.strictEqual((await call('/api/admin/gloss-team-fee', 'PUT', { fee: 0 }, owner)).json.fee, 0);
  for (const p of glossProducts()) assert.strictEqual(p.glossTeamFee, 0, p.id);
  assert.strictEqual((await call('/api/admin/gloss-team-fee', 'PUT', { fee: 70 }, owner)).status, 200);
});

test('Finance\'s change waits for Management, with the old and new fee in the summary; Operations is refused', async () => {
  assert.strictEqual((await call('/api/admin/gloss-team-fee', 'PUT', { fee: 80 }, ops)).status, 403);
  const bad = await call('/api/admin/gloss-team-fee', 'PUT', { fee: -1 }, fin);
  assert.strictEqual(bad.status, 400, 'checked before it is kept for Management');
  const w = await call('/api/admin/gloss-team-fee', 'PUT', { fee: 80 }, fin);
  assert.strictEqual(w.status, 202, w.text);
  for (const p of glossProducts()) assert.strictEqual(p.glossTeamFee, 70, 'not yet');
  const list = (await call('/api/admin/approvals', 'GET', undefined, owner)).json.approvals;
  const a = list.find((x) => /gloss/i.test(JSON.stringify(x)));
  assert.ok(a, JSON.stringify(list));
  assert.match(JSON.stringify(a), /70/);
  assert.match(JSON.stringify(a), /80/);
  const ok = await call(`/api/admin/approvals/${a.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(ok.status, 200, ok.text);
  for (const p of glossProducts()) assert.strictEqual(p.glossTeamFee, 80, p.id);
});

test('the fee is kept after a restart and the shop\'s product list carries it only while raised gloss is on', async () => {
  const again = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  assert.ok(again);
  for (const p of glossProducts()) assert.strictEqual(p.glossTeamFee, 80, p.id);
  const shop = await call('/api/products');
  assert.strictEqual(shop.status, 200, shop.text);
  const ids = new Set(glossProducts().map((p) => p.id));
  const listed = shop.json.products.filter((p) => ids.has(p.id));
  assert.ok(listed.length >= 1);
  for (const p of listed) assert.ok(!('glossTeamFee' in p) && !('glossTeamFeeDefault' in p), 'switched off: not sent to the shop');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'roles.js'), 'utf8');
  assert.match(src, /'PUT \/api\/admin\/gloss-team-fee': \{ perm: 'costs\.edit', approve: true/);
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
  for (const id of ['acc-gfee', 'gfee-fee', 'gfee-save']) assert.match(html, new RegExp(`id="${id}"`));
});
