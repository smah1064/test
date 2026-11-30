'use strict';

// «الإحصائيات» (Management's approved picture, 30 Nov 2026): the totals of a period against the one before, the four
// lists, every product with its 6-month trend, one product's details; counts for everyone who sees orders, amounts only
// for those who see them.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const stats = require('../src/stats');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
const tokens = {};
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-stats-'));
  const app = createApp({ dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  if (server.closeAllConnections) server.closeAllConnections();
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function call(who, url, method = 'GET', body) {
  if (!tokens.owner) tokens.owner = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[who]}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const admin = (...a) => call('owner', ...a);
async function staff(role) {
  const made = (await admin('/api/admin/staff', 'POST', { name: role, username: role, roles: [role] })).json;
  await post('/api/admin/setup', { token: new URL(made.setupLink, base).searchParams.get('setup'), password: `${role}-long-password-1` });
  tokens[role] = (await (await post('/api/admin/login', { username: role, password: `${role}-long-password-1` })).json()).token;
}
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
  }
  await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test('the period before has the same length', () => {
  assert.deepStrictEqual(stats.previous('2026-11-01', '2026-11-30'), { from: '2026-10-02', to: '2026-10-31' });
  assert.deepStrictEqual(stats.previous('2026-11-30', '2026-11-30'), { from: '2026-11-29', to: '2026-11-29' });
  assert.strictEqual(stats.previous(null, '2026-11-30'), null);
});

test('the four lists: best, least (live products), comes back a lot (2+ problem orders), sells a lot but earns little', () => {
  const p = (productId, pieces, margin, problems = 0, orders = 4) => ({ productId, pieces, revenue: pieces * 10, margin, problems, problemRate: orders ? (problems / orders) * 100 : 0 });
  const rows = [p('a', 50, 40), p('b', 30, 12, 2), p('c', 20, 35, 1), p('d', 5, 10), p('e', 0, null, 0, 0)];
  const l = stats.listsOf(rows, new Set(['a', 'b', 'c', 'd', 'e']));
  assert.deepStrictEqual(l.best, ['a', 'b', 'c', 'd']);
  assert.deepStrictEqual(l.least.slice(0, 2), ['e', 'd']);
  assert.deepStrictEqual(l.returns, ['b']);
  // (d earns little too, but sells less than the middle product.)
  assert.deepStrictEqual(l.lowMargin, ['b']);
});

test('the screen\'s numbers: totals, the product table, one product; amounts hidden from people who don\'t see them', async () => {
  const a = await mugOrder();
  await mugOrder();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const r = await admin(`/api/admin/stats?from=${today}&to=${today}`);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.totals.orders, 2);
  assert.strictEqual(r.json.totals.jobs, 2);
  assert.strictEqual(r.json.totals.products, 1);
  assert.strictEqual(r.json.totals.pieces, 2);
  assert.ok(r.json.totals.revenue > 0);
  assert.ok(r.json.previous && r.json.previous.totals.orders === 0);
  const mug = r.json.products.find((x) => x.productId === 'mug');
  assert.strictEqual(mug.pieces, 2);
  assert.strictEqual(mug.trend.length, 6);
  assert.strictEqual(mug.trend[5], 2);
  assert.deepStrictEqual(r.json.lists.best, ['mug']);
  // Products that sold nothing are in the table too (the least sold list).
  assert.ok(r.json.products.some((x) => x.pieces === 0));

  const d = await admin(`/api/admin/stats/products/mug?from=${today}&to=${today}`);
  assert.strictEqual(d.status, 200, d.text);
  assert.strictEqual(d.json.pieces, 2);
  assert.strictEqual(d.json.orders, 2);
  assert.ok(d.json.money.perPiece.price > 0);
  assert.strictEqual(d.json.trend.at(-1).pieces, 2);
  assert.strictEqual(a.items.length, 1);

  // Operations sees orders, not amounts: counts yes, money no.
  await staff('operations');
  const s = await call('operations', `/api/admin/stats?from=${today}&to=${today}`);
  assert.strictEqual(s.status, 200, s.text);
  assert.strictEqual(s.json.totals.orders, 2);
  for (const k of ['revenue', 'profit', 'avgOrder']) assert.ok(!(k in s.json.totals), k);
  assert.ok(!('revenue' in s.json.products[0]) && !('margin' in s.json.products[0]));
  const sd = await call('operations', `/api/admin/stats/products/mug?from=${today}&to=${today}`);
  assert.strictEqual(sd.json.pieces, 2);
  assert.ok(!('money' in sd.json) || !('perPiece' in sd.json.money));

  // The file for Excel: Arabic headings, money columns only for people who see amounts.
  const csv = async (who) => (await fetch(`${base}/api/admin/stats.csv?from=${today}&to=${today}`, { headers: { Authorization: `Bearer ${tokens[who]}`, 'x-lang': 'ar' } })).text();
  const full = await csv('owner');
  assert.match(full.split('\r\n')[0], /^\ufeff?المنتج,الطلبات,القطع,المبيعات,التكلفة,المكسب/);
  assert.match(full, /\r\n[^\r\n]*,2,2,\d/);
  const plain = await csv('operations');
  assert.ok(!/المبيعات|المكسب/.test(plain));
  assert.match(plain.split('\r\n')[0], /^\ufeff?المنتج,الطلبات,القطع,طلبات فيها مشكلة/);
});
