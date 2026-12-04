'use strict';

// «المخزن» W-76 (Management, 3 Dec 2026, answer «ب» to W-73): a bill whose counted pieces differ from it shows as a
// line in the books' «مستني منك» (GET /api/admin/books/home, kind 'billGap') for whoever keeps the bills, from the
// day it is counted until it is decided; «المورد هيبعت الباقي» (POST /api/admin/warehouse/bills/:id/wait) takes it
// off; no money for the storekeeper. The rules themselves: test/wh-receive.test.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

let server;
let base;
let dataDir;
let owner;
let fin;
let keeper;
let sup;
let mat;
let vids;
const call = async (url, method = 'GET', body, token = owner) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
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
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token;
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const today = () => require('../src/finance').dayOf(new Date().toISOString());
const gaps = async (token = owner) => {
  const r = await call('/api/admin/books/home', 'GET', undefined, token);
  assert.strictEqual(r.status, 200, r.text);
  return (r.json.waiting || []).filter((w) => w.kind === 'billGap');
};

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-gaps-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  fin = await addMember('hoda', ['finance']);
  keeper = await addMember('mahmoud', ['warehouse']);
  const t = today();
  assert.strictEqual((await call('/api/admin/books/opening', 'PUT', { startDate: `${t.slice(0, 8)}01`, places: { cash: 10000 }, capital: { ezzat: 5000, sherif: 5000 } })).status, 200);
  sup = (await call('/api/admin/parties', 'POST', { name: 'أمل للملابس' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 2, suppliers: [{ partyId: sup, price: 95 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  vids = item.json.item.lines.map((l) => l.id);
  const lines = vids.map((v) => ({ materialId: mat, variantId: v, counted: 0, unitCost: 95 }));
  assert.strictEqual((await call('/api/admin/warehouse/opening', 'POST', { lines })).status, 200);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('W-76: a short bill shows in «مستني منك» for Finance and Management, not the storekeeper; «المورد هيبعت الباقي» takes it off; who and when on the match', async () => {
  let r = await call('/api/admin/bills', 'POST', { partyId: sup, no: 'F-0214', date: today(), lines: [{ materialId: mat, text: 'تيشيرتات', qty: 10, price: 90 }] }, fin);
  assert.ok([200, 201].includes(r.status), r.text);
  const billId = r.json.bill.id;
  assert.deepStrictEqual(await gaps(), [], 'nothing counted yet');
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, billId, lines: [{ materialId: mat, variantId: vids[0], qty: 7 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const [g] = await gaps(fin);
  assert.deepStrictEqual([g.billId, g.no, g.partyId, g.partyName.ar, g.short, g.over, g.value], [billId, 'F-0214', sup, 'أمل للملابس', 3, 0, 270]);
  assert.deepStrictEqual(g.items.map((x) => [x.materialId, x.name.ar, x.billed, x.counted, x.short]), [[mat, 'تيشيرت قطن سادة', 10, 7, 3]]);
  assert.strictEqual(g.notes.length, 1);
  assert.strictEqual((await gaps()).length, 1, 'Management sees it too');
  assert.strictEqual((await call('/api/admin/books/home', 'GET', undefined, keeper)).status, 403, 'the storekeeper keeps no books: no line, no money');
  // Only whoever keeps the bills decides.
  assert.strictEqual((await call(`/api/admin/warehouse/bills/${billId}/wait`, 'POST', { materialId: mat }, keeper)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/bills/nope/wait', 'POST', { materialId: mat }, fin)).status, 404);
  r = await call(`/api/admin/warehouse/bills/${billId}/wait`, 'POST', { materialId: 'nope' }, fin);
  assert.strictEqual(r.status, 409);
  assert.match(r.json.error, /.+/);
  r = await call(`/api/admin/warehouse/bills/${billId}/wait`, 'POST', { materialId: mat }, fin);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(await gaps(fin), [], 'decided: off «مستني منك»');
  const list = (await call('/api/admin/warehouse/receipts', 'GET', undefined, fin)).json;
  const bill = list.toReceive.find((x) => x.id === billId);
  assert.strictEqual(bill.onTheWay, 3, 'still to receive');
  assert.strictEqual(bill.lines[0].waited.by, 'HODA', 'the match says who decided');
  assert.deepStrictEqual(db().whBillWaits.map((w) => [w.billId, w.materialId, w.onTheWay]), [[billId, mat, 3]]);
  // The rest arrives: nothing left to decide; the reset of the books' records wipes the decisions too (src/acct-reset.js).
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, billId, lines: [{ materialId: mat, variantId: vids[1], qty: 3 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  assert.deepStrictEqual(await gaps(), []);
  assert.strictEqual((await call(`/api/admin/warehouse/bills/${billId}/wait`, 'POST', { materialId: mat }, fin)).status, 409, 'nothing short any more');
});

test('W-76: more counted than billed shows at the receipt price; a bill for the extra ends it', async () => {
  let r = await call('/api/admin/bills', 'POST', { partyId: sup, no: 'F-0300', date: today(), lines: [{ materialId: mat, text: 'تيشيرتات', qty: 4, price: 90 }] }, fin);
  const billId = r.json.bill.id;
  r = await call('/api/admin/warehouse/receipts', 'POST', { partyId: sup, billId, lines: [{ materialId: mat, variantId: vids[0], qty: 6 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const noteId = r.json.note.id;
  const [g] = await gaps(fin);
  assert.deepStrictEqual([g.no, g.short, g.over, g.value], ['F-0300', 0, 2, 190], 'two over at the listed 95');
  r = await call('/api/admin/bills', 'POST', { partyId: sup, no: 'F-0301', date: today(), receiptId: noteId, lines: [{ materialId: mat, text: 'تيشيرتات', qty: 2, price: 95 }] }, fin);
  assert.ok([200, 201].includes(r.status), r.text);
  assert.deepStrictEqual(await gaps(fin), [], 'the extra has its bill');
});
