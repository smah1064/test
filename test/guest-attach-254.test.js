'use strict';

// #254 B (owner, 4 Dec 2026): a guest who then signs up or signs in sees their guest orders in «طلباتي». Only the
// orders placed from THIS browser (its signed mark) and with the account's own mobile: never by mobile alone (#57).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');

const OPEN = { max: 1e6, ms: 1000 };
const LIMITS = { designs: [OPEN], orders: [OPEN], reorder: [OPEN], accountSignup: [OPEN], accountLogin: [OPEN], accountLoginId: [OPEN] };
const CUSTOMER = { name: 'Mona Ali', phone: '01033334444', governorate: 'giza', city: 'Dokki', address: '5 Nile St', email: 'mona@example.com' };
let server;
let base;
let dataDir;

async function start() {
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: LIMITS, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
}
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-attach254-'));
  await start();
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function call(url, method = 'GET', body, token, headers = {}) {
  const r = await fetch(base + url, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text, headers: r.headers };
}
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
async function makeDesign(headers = {}) {
  const res = await call('/api/designs', 'POST', { productId: 'tshirt', color: 'black', size: 'M', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } }, null, headers);
  assert.strictEqual(res.status, 201, res.text);
  const { id, uploadToken, files } = res.json;
  for (const name of files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(3600, 4800) : await png(60, 72);
    const up = await fetch(`${base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body });
    assert.strictEqual(up.status, 204);
  }
  const done = await fetch(`${base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
  assert.strictEqual(done.status, 200);
  return id;
}
async function placeOrder(headers = {}, customer = CUSTOMER) {
  const ids = [await makeDesign(headers), await makeDesign(headers)];
  const q = (await call('/api/cart/quote', 'POST', { designIds: ids })).json;
  const o = await call('/api/orders', 'POST', { customer, designIds: ids, expectedTotal: q.total, orderKey: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }, null, headers);
  assert.strictEqual(o.status, 201, o.text);
  // (The browser the order was placed from: its pod_orders cookie.)
  const here = (o.headers.getSetCookie() || []).map((c) => c.split(';')[0]).find((c) => c.startsWith('pod_orders='));
  return { ...o.json, here };
}
const cookieFrom = (r) => (r.headers.getSetCookie() || []).map((c) => c.split(';')[0]).find((c) => /^pod_c(ust)?[a-z_]*=/.test(c) && !c.endsWith('='));
async function signUp(phone, name = 'Mona Ali') {
  const r = await call('/api/account/signup', 'POST', { name, phone, password: 'a-long-password-1' });
  assert.strictEqual(r.status, 201, r.text);
  return cookieFrom(r);
}
const mine = async (session) => (await call('/api/account/orders', 'GET', undefined, null, { Cookie: session })).json.orders.map((o) => o.id);
const attach = (cookies) => call('/api/orders/here/attach', 'POST', undefined, null, { Cookie: cookies.filter(Boolean).join('; ') });

test('own browser, own mobile: the guest orders join the account on sign-up', async () => {
  const c = { ...CUSTOMER, phone: '01011112222' };
  const a = await placeOrder({}, c);
  const b = await placeOrder({ Cookie: a.here }, c);
  const session = await signUp(c.phone);
  assert.deepStrictEqual(await mine(session), [], 'nothing before the account page asks');
  const r = await attach([session, b.here]);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.attached, 2);
  assert.deepStrictEqual((await mine(session)).sort(), [a.id, b.id].sort());
  assert.strictEqual((await attach([session, b.here])).json.attached, 0, 'once');
});

test('a stranger who signs up with the same mobile on another phone gets nothing (#57)', async () => {
  const c = { ...CUSTOMER, phone: '01022223333' };
  const order = await placeOrder({}, c);
  const stranger = await signUp(c.phone, 'Stranger');
  assert.strictEqual((await attach([stranger])).json.attached, 0, 'no cookie');
  // The order's shared link (id and key, without this browser's signed mark) isn't enough either.
  const link = `pod_orders=${order.id}~${order.key}`;
  assert.strictEqual((await attach([stranger, link])).json.attached, 0, 'the link alone');
  const forged = `pod_orders=${order.id}~${order.key}~${'A'.repeat(22)}`;
  assert.strictEqual((await attach([stranger, forged])).json.attached, 0, 'a made-up mark');
  assert.deepStrictEqual(await mine(stranger), []);
});

test('same browser, another mobile: not attached; signed out: refused', async () => {
  const c = { ...CUSTOMER, phone: '01033335555' };
  const order = await placeOrder({}, c);
  const other = await signUp('01044446666', 'Someone Else');
  assert.strictEqual((await attach([other, order.here])).json.attached, 0);
  assert.deepStrictEqual(await mine(other), []);
  assert.strictEqual((await attach([order.here])).status, 401);
  // Signing in later with the right mobile on the same browser attaches it.
  const own = await signUp(c.phone);
  assert.strictEqual((await attach([own, order.here])).json.attached, 1);
  assert.deepStrictEqual(await mine(own), [order.id]);
});
