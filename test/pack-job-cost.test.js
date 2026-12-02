'use strict';

// What we owe a printer for a job sent whole (QA #154, 1 Dec 2026): a booklet «٣٢ صفحة × ١٠٠ نسخة» at 25 per booklet
// is 2,500 (100 copies, not "1 piece"); a paged product counts its size's pages (32), not the designed ones; a line for
// the item's own method («paper») is used; and the statement names the size, not its id «32-100».
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sharp = require('sharp');
const { createApp } = require('../src/app');
const { getProduct } = require('../src/products');

const OPEN = { max: 1e6, ms: 1000 };
const CUSTOMER = { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' };
let server;
let base;
let dataDir;
let token;
test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-pack-cost-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});
const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function admin(url, method = 'GET', body) {
  if (!token) token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
}
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 40, g: 90, b: 160, alpha: 1 } } }).png().toBuffer();

async function bookletOrder(size, designed) {
  const p = getProduct('booklets');
  const sides = Object.fromEntries(p.sides.slice(0, designed).map((s) => [s.id, { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } }]));
  const r = await (await post('/api/designs', { productId: 'booklets', color: p.colors[0].id, size, sides })).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>') : name.includes('print') ? await png(1520, 2140) : await png(120, 170);
    await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  assert.strictEqual((await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: CUSTOMER, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test('a 100-copy booklet sent whole is charged for 100 copies × 32 pages at the «paper» line, named by its size', { timeout: 120000 }, async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' })).json;
  // 25 per booklet, plus 0.5 per page after the first, on a line for the paper method only.
  const put = await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'booklets', process: 'paper', first: 25, extra: 0.5 }] });
  assert.strictEqual(put.status, 200, put.text);
  const order = await bookletOrder('32-100', 6);
  const itemId = order.items[0].id;
  const sent = await admin(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: today(), formats: ['booklet-pdf'] });
  assert.strictEqual(sent.status, 200, sent.text);
  // The printer's message counts the pages once, not 32 names each with its size (QA #146).
  const msg = decodeURIComponent(new URL(sent.json.whatsappUrl).searchParams.get('text'));
  assert.match(msg, /٣٢ صفحة، كل صفحة/, msg);
  assert.doesNotMatch(msg, /صفحة ٣١|الغلاف الخلفي/, msg);
  const acc = (await admin(`/api/admin/parties/h-${h.id}`)).json;
  // (25 + 31 × 0.5) × 100 = 4,050
  assert.strictEqual(acc.summary.balance, 4050, JSON.stringify(acc.jobs));
  const csv = (await admin(`/api/admin/parties/h-${h.id}/statement.csv`)).text;
  assert.match(csv, /٣٢ صفحة × ١٠٠ نسخة|32 صفحة × 100 نسخة/, csv);
  assert.doesNotMatch(csv, /32-100/, csv);
});

test('a single-copy booklet stays one copy; a line with no method still prices it', { timeout: 120000 }, async () => {
  const h = (await admin('/api/admin/houses', 'POST', { name: 'مطبعة الأمل', whatsapp: '01112223355' })).json;
  assert.strictEqual((await admin(`/api/admin/houses/${h.id}/prices`, 'PUT', { prices: [{ productId: 'booklets', first: 40, extra: 0 }] })).status, 200);
  const order = await bookletOrder('8-1', 2);
  const sent = await admin(`/api/admin/items/${order.items[0].id}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', due: today(), formats: ['booklet-pdf'] });
  assert.strictEqual(sent.status, 200, sent.text);
  assert.strictEqual((await admin(`/api/admin/parties/h-${h.id}`)).json.summary.balance, 40);
});
