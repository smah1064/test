'use strict';

// «المخزن» stages 5 and 6 through the real app (src/warehouse-routes.js, src/wh-labels.js, src/wh-reports.js;
// docs/warehouse/how-it-works.md §4–5): labels and a scan for the storekeeper; the stock's value for whom sees prices
// only (= account 1300); one item's moves, the workshops' losses, slow-moving lines and the count sheet, with prices
// taken out for the storekeeper.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let owner;
let keeper;
let mat;
let vid;
const call = async (url, method = 'GET', body, token = owner) => {
  const raw = Buffer.isBuffer(body);
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': raw ? 'image/png' : 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles });
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` }, null)).status, 200);
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token };
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const keysOf = (v, out = new Set()) => { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (!Array.isArray(v)) out.add(k); keysOf(x, out); } return out; };
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), b5400: v('5400'), value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-rep-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  keeper = (await addMember('mahmoud', ['warehouse'])).token;
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vid = item.json.item.lines.find((l) => l.colorId === 'white').id;
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: mat, qty: 1 }] })).status, 200);
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === vid ? 10 : 0 })) });
  assert.strictEqual(open.status, 200, open.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('labels and a scan for the storekeeper; the reports, the stock\'s value only for whom sees prices', async () => {
  let r = await call(`/api/admin/warehouse/labels?materialId=${mat}&variantId=${encodeURIComponent(vid)}&copies=3`, 'GET', undefined, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.labels.map((l) => [l.materialId, l.variantId, l.name]), Array(3).fill([mat, vid, 'Blank mug']));
  const label = r.json.labels[0];
  assert.ok(label.code && label.qr.startsWith('WH1:'));
  assert.strictEqual((await call('/api/admin/warehouse/labels', 'GET', undefined, keeper)).json.code, 'whLabelsEmpty');
  assert.strictEqual((await call('/api/admin/warehouse/labels?noteId=nope', 'GET', undefined, keeper)).status, 404);
  for (const q of [label.qr, label.code, 'blank mu']) {
    r = await call(`/api/admin/warehouse/scan?q=${encodeURIComponent(q)}`, 'GET', undefined, keeper);
    assert.ok(r.json.matches.some((x) => x.materialId === mat && x.variantId === vid), q);
  }
  assert.deepStrictEqual((await call('/api/admin/warehouse/scan?q=zzzz', 'GET', undefined, keeper)).json.matches, []);
  // (The stock's value: Finance and Management, or a storekeeper with the prices tick.)
  assert.strictEqual((await call('/api/admin/warehouse/reports/value', 'GET', undefined, keeper)).status, 403);
  r = await call('/api/admin/warehouse/reports/value');
  assert.strictEqual(r.status, 200, r.text);
  const b = books();
  assert.deepStrictEqual([r.json.total.all.value, r.json.total.all.units], [b.b1300, [{ unit: 'piece', qty: 10 }]], 'the quantity per unit (#218)');
  assert.strictEqual(b.b1300, b.value);
  // (One item's moves: quantities for the storekeeper, the money for Management.)
  r = await call(`/api/admin/warehouse/reports/moves?materialId=${mat}`, 'GET', undefined, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.heldBefore, r.json.totalIn, r.json.heldAfter], [0, 10, 10]);
  assert.ok(r.json.moves.length && r.json.moves.every((m) => 'held' in m));
  assert.ok(!['value', 'cost', 'unitCost'].some((k) => keysOf(r.json).has(k)), 'no money for the storekeeper (W-14)');
  assert.ok(keysOf((await call(`/api/admin/warehouse/reports/moves?materialId=${mat}`)).json).has('unitCost'));
  assert.strictEqual((await call(`/api/admin/warehouse/reports/moves?materialId=${mat}&from=1-12`, 'GET', undefined, keeper)).json.code, 'badDate');
  assert.strictEqual((await call('/api/admin/warehouse/reports/moves?materialId=nope', 'GET', undefined, keeper)).status, 404);
  assert.deepStrictEqual((await call('/api/admin/warehouse/reports/workshops?from=2026-01-01', 'GET', undefined, keeper)).json.houses, []);
  r = await call('/api/admin/warehouse/reports/slow?days=7', 'GET', undefined, keeper);
  assert.deepStrictEqual([r.json.days, r.json.lines], [7, []], 'in stock since today');
  r = await call('/api/admin/warehouse/reports/count-sheet', 'GET', undefined, keeper);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.lines.some((l) => l.materialId === mat && l.variantId === vid && l.code));
  assert.ok(!keysOf(r.json).has('qty') && !keysOf(r.json).has('system'), 'blind');
});
