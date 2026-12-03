'use strict';

// «المخزن» stage 1 through the real app (src/warehouse-routes.js and the `// wh:` wiring in src/app.js;
// docs/warehouse/how-it-works.md §4): the storekeeper's role and Management's ticks (W-14), the Operations cover (W-15),
// quantities without prices, stock items and their supply mode, Finance's older screen keeping the warehouse's fields,
// and the first count (W-17), waiting for Management when the storekeeper's tick says so.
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
let ops;
let keeper;
let ids;
const call = async (url, method = 'GET', body, token) => {
  const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const addMember = async (username, roles) => {
  const r = await call('/api/admin/staff', 'POST', { name: username.toUpperCase(), username, roles }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const token = new URL(r.json.setupLink).searchParams.get('setup');
  assert.strictEqual((await call('/api/admin/setup', 'POST', { token, password: `${username}-long-password` })).status, 200);
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` })).json.token };
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
/** Every key anywhere in a value. */
const keysOf = (v, out = new Set()) => { if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (!Array.isArray(v)) out.add(k); keysOf(x, out); } return out; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [], parties: [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل' }] }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  const f = await addMember('hoda', ['finance']);
  const o = await addMember('omar', ['operations']);
  const k = await addMember('mahmoud', ['warehouse']);
  [fin, ops, keeper] = [f.token, o.token, k.token];
  ids = { fin: f.id, ops: o.id, keeper: k.id };
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('the storekeeper signs in with the starting ticks: «المخزن» with quantities, no prices, no stock items or supply mode, no Finance screens', async () => {
  const s = (await call('/api/admin/session', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(s.roles, ['warehouse']);
  for (const p of ['wh', 'wh.qty', 'wh.receive', 'wh.issue', 'wh.count', 'wh.countNeedsOk']) assert.ok(s.perms.includes(p), p);
  for (const p of ['wh.prices', 'wh.items', 'wh.mode', 'stock', 'payables', 'orders.amounts']) assert.ok(!s.perms.includes(p), p);
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, keeper)).status, 200);
  assert.strictEqual((await call('/api/admin/materials', 'GET', undefined, keeper)).status, 403, 'Finance\'s old screen is not theirs');
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'GET', undefined, keeper)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/items', 'POST', { name: 'X', unit: 'piece', kind: 'supply' }, keeper)).status, 403);
  // Catalogue and Marketing: no warehouse at all.
  const cat = await addMember('cata', ['catalogue']);
  assert.strictEqual((await call('/api/admin/warehouse', 'GET', undefined, cat.token)).status, 403);
});

test('Management adds a blank linked to the T-shirt: its sizes × colours with their product codes; Finance sees prices, the storekeeper and Operations quantities only', async () => {
  let r = await call('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', productId: 'tshirt', lowAt: 3, suppliers: [{ partyId: 's1', price: 95 }] }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const item = r.json.item;
  assert.ok(item.byVariant && item.lines.length >= 20, `${item.lines.length} lines`);
  assert.ok(item.lines.every((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.code)), 'every line has its product code');
  assert.strictEqual(item.lines.find((l) => l.id === 'black|M').code.slice(0, 4), String(item.productCode));
  const saved = db().materials.find((m) => m.id === item.id);
  assert.strictEqual(saved.variants.length, item.lines.length, 'the whole grid saved on the item');
  ids.tee = item.id;
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'DTF film', unit: 'meter', kind: 'supply', suppliers: [{ partyId: 's1', price: 40 }] }, owner);
  ids.film = r.json.item.id;
  const money = ['suppliers', 'value', 'stockValue', 'unitCost'];
  const asFin = (await call('/api/admin/warehouse', 'GET', undefined, fin)).json;
  assert.ok(keysOf(asFin.items).has('suppliers') && keysOf(asFin.items).has('stockValue'), 'Finance keeps the prices and the stock value (W-19)');
  for (const t of [keeper, ops]) {
    const w = (await call('/api/admin/warehouse', 'GET', undefined, t)).json;
    const k = keysOf(w);
    for (const m of money) assert.ok(!k.has(m), `${m} left out`);
    assert.ok(k.has('shelf') && k.has('available'), 'the quantities are there');
    const one = (await call(`/api/admin/warehouse/items/${ids.tee}`, 'GET', undefined, t)).json;
    for (const m of money) assert.ok(!keysOf(one).has(m), `item: ${m} left out`);
  }
});

test('Management\'s ticks: saved as data, the storekeeper\'s next request follows them; the staff list shows them; the activity log names them', async () => {
  let r = await call('/api/admin/warehouse/ticks', 'GET', undefined, owner);
  assert.strictEqual(r.json.saved, false);
  assert.deepStrictEqual(r.json.storekeepers.map((x) => x.id), [ids.keeper]);
  assert.deepStrictEqual(r.json.cover.map((x) => [x.id, x.issue]), [[ids.ops, false]]);
  const on = r.json.ticks.filter((t) => t.on).map((t) => t.id);
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: [...on, 'nope'] }, owner)).status, 400);
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on: 'wh.qty' }, owner)).status, 400);
  r = await call('/api/admin/warehouse/ticks', 'PUT', { on: [...on, 'wh.prices', 'wh.items'] }, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.saved && r.json.ticks.find((t) => t.id === 'wh.prices').on);
  assert.deepStrictEqual(db().rolePerms.warehouse.includes('wh.prices'), true);
  const s = (await call('/api/admin/session', 'GET', undefined, keeper)).json;
  assert.ok(s.perms.includes('wh.prices') && s.perms.includes('wh.items'), 'no new sign-in needed');
  const w = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.ok(keysOf(w.items).has('suppliers'), 'prices now shown');
  const staff = (await call('/api/admin/staff', 'GET', undefined, owner)).json;
  assert.ok(staff.roles.find((x) => x.id === 'warehouse').perms.includes('wh.prices'), 'the staff list shows the saved ticks');
  const act = (await call('/api/admin/activity', 'GET', undefined, owner)).json;
  const line = (act.entries || act.items || act.activity || []).find((x) => x.action === 'PUT /api/admin/warehouse/ticks');
  assert.ok(line && /ticked See prices and the stock value, Add and edit stock items/.test(line.summary.en), JSON.stringify(line && line.summary));
  assert.match(line.summary.ar, /علّم على يشوف الأسعار وقيمة المخزون، يضيف ويعدّل الأصناف/);
  // Untick «يشوف الكميات»: the numbers leave their answers.
  r = await call('/api/admin/warehouse/ticks', 'PUT', { on: on.filter((x) => x !== 'wh.qty') }, owner);
  const blind = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  for (const k of ['shelf', 'available', 'reserved', 'atWorkshops', 'suppliers']) assert.ok(!keysOf(blind).has(k), k);
  assert.ok(blind.items.length >= 2, 'the items are still listed');
  // Back to the starting ticks.
  await call('/api/admin/warehouse/ticks', 'PUT', { on }, owner);
  assert.strictEqual((await call('/api/admin/warehouse/ticks', 'PUT', { on }, keeper)).status, 403, 'Management\'s alone');
});

test('the supply mode is Management\'s or whom it ticks: a storekeeper with «stock items» but not «supply mode» keeps the mode as it is', async () => {
  const on = (await call('/api/admin/warehouse/ticks', 'GET', undefined, owner)).json.ticks.filter((t) => t.on).map((t) => t.id);
  await call('/api/admin/warehouse/ticks', 'PUT', { on: [...on, 'wh.items'] }, owner);
  let r = await call('/api/admin/warehouse/items', 'POST', { name: 'كرتونة', unit: 'piece', kind: 'packaging', mode: 'perOrder' }, keeper);
  assert.strictEqual(r.status, 403, 'a new item starts as «بنخزّنه» without the mode tick');
  assert.match(r.json.error, /supply mode is for Management/);
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'كرتونة', unit: 'piece', kind: 'packaging', suppliers: [{ partyId: 's1', price: 3 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const box = db().materials.find((m) => m.id === r.json.item.id);
  assert.deepStrictEqual([box.mode, box.suppliers], ['stock', []], 'no prices from someone who can\'t see them');
  assert.strictEqual((await call(`/api/admin/warehouse/items/${box.id}/modes`, 'PUT', { mode: 'house' }, keeper)).status, 403);
  // Finance has the mode; one size × colour differs from the item.
  r = await call(`/api/admin/warehouse/items/${ids.tee}/modes`, 'PUT', { mode: 'stock', variants: [{ id: 'white|S', mode: 'perOrder' }] }, fin);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.item.lines.find((l) => l.id === 'white|S').mode, 'perOrder');
  assert.strictEqual(r.json.item.lines.find((l) => l.id === 'white|M').mode, 'stock');
  const tee = db().materials.find((m) => m.id === ids.tee);
  assert.deepStrictEqual([tee.suppliers, tee.lowAt], [[{ partyId: 's1', price: 95 }], 3], 'the rest of the item unchanged');
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ids.tee}/modes`, 'PUT', { variants: [{ id: 'red|XXL', mode: 'house' }] }, fin)).status, 400);
  // The storekeeper edits the name: the per-size mode and the prices stay.
  r = await call(`/api/admin/warehouse/items/${ids.tee}`, 'PUT', { name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', lowAt: 3 }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  const after = db().materials.find((m) => m.id === ids.tee);
  assert.deepStrictEqual([after.name, after.suppliers, after.variants.find((v) => v.id === 'white|S').mode], ['تيشيرت قطن سادة ١٨٠ جرام', [{ partyId: 's1', price: 95 }], 'perOrder']);
  await call('/api/admin/warehouse/ticks', 'PUT', { on }, owner);
});

test('a storekeeper with «stock items» but not «sees quantities» keeps the warning levels (never shown, so never sent)', async () => {
  const on = (await call('/api/admin/warehouse/ticks', 'GET', undefined, owner)).json.ticks.filter((t) => t.on).map((t) => t.id);
  let r = await call(`/api/admin/warehouse/items/${ids.tee}`, 'PUT', { name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', lowAt: 4, variants: [{ id: 'white|S', mode: 'perOrder', lowAt: 2 }] }, owner);
  assert.strictEqual(r.status, 200, r.text);
  await call('/api/admin/warehouse/ticks', 'PUT', { on: [...on.filter((x) => x !== 'wh.qty'), 'wh.items'] }, owner);
  r = await call(`/api/admin/warehouse/items/${ids.tee}`, 'PUT', { name: 'تيشيرت قطن سادة', unit: 'piece', variants: [{ id: 'white|S', mode: 'perOrder' }] }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  const tee = db().materials.find((m) => m.id === ids.tee);
  assert.deepStrictEqual([tee.name, tee.lowAt, tee.variants.find((v) => v.id === 'white|S').lowAt], ['تيشيرت قطن سادة', 4, 2]);
  // (With the tick, a level cleared is cleared.)
  await call('/api/admin/warehouse/ticks', 'PUT', { on: [...on, 'wh.items'] }, owner);
  r = await call(`/api/admin/warehouse/items/${ids.tee}`, 'PUT', { name: 'تيشيرت قطن سادة', unit: 'piece', lowAt: '', variants: [{ id: 'white|S', mode: 'perOrder' }] }, keeper);
  assert.strictEqual(r.status, 200, r.text);
  const now = db().materials.find((m) => m.id === ids.tee);
  assert.deepStrictEqual([now.lowAt, now.variants.find((v) => v.id === 'white|S').lowAt], [null, undefined]);
  await call(`/api/admin/warehouse/items/${ids.tee}`, 'PUT', { name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', lowAt: 3, variants: [{ id: 'white|S', mode: 'perOrder' }] }, owner);
  await call('/api/admin/warehouse/ticks', 'PUT', { on }, owner);
});

test('Finance\'s older materials screen keeps the warehouse\'s fields when it saves a material', async () => {
  const r = await call(`/api/admin/materials/${ids.tee}`, 'PUT', { name: 'تيشيرت قطن سادة ١٨٠ جرام', unit: 'piece', lowAt: 4, suppliers: [{ partyId: 's1', price: 97 }] }, fin);
  assert.strictEqual(r.status, 200, r.text);
  const m = db().materials.find((x) => x.id === ids.tee);
  assert.deepStrictEqual([m.kind, m.productId, m.mode, m.variants.length > 20, m.lowAt, m.suppliers[0].price], ['blank', 'tshirt', 'stock', true, 4, 97]);
});

test('the Operations cover (W-15): Management ticks an Operations person to issue; only Operations; never a protected account', async () => {
  assert.ok(!(await call('/api/admin/session', 'GET', undefined, ops)).json.perms.includes('wh.issue'));
  let r = await call(`/api/admin/warehouse/cover/${ids.ops}`, 'PUT', { issue: true }, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(r.json.cover.find((x) => x.id === ids.ops).issue);
  assert.ok((await call('/api/admin/session', 'GET', undefined, ops)).json.perms.includes('wh.issue'), 'signed in in their own name, issuing');
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${ids.fin}`, 'PUT', { issue: true }, owner)).json.error !== undefined, true);
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${ids.fin}`, 'PUT', { issue: true }, owner)).status, 400);
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${ids.ops}`, 'PUT', { issue: 'yes' }, owner)).status, 400);
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${ids.ops}`, 'PUT', { issue: true }, ops)).status, 403);
  const ez = await call('/api/admin/staff', 'POST', { name: 'Ezzat', username: 'ezzat', roles: ['operations'] }, owner);
  assert.strictEqual(ez.status, 201, ez.text);
  assert.strictEqual((await call(`/api/admin/warehouse/cover/${ez.json.id}`, 'PUT', { issue: true }, owner)).status, 403, 'a protected Management account is never changed');
  r = await call(`/api/admin/warehouse/cover/${ids.ops}`, 'PUT', { issue: false }, owner);
  assert.ok(!r.json.cover.find((x) => x.id === ids.ops).issue);
  assert.ok(!('extraPerms' in db().staff.find((u) => u.id === ids.ops)));
  assert.ok(!(await call('/api/admin/session', 'GET', undefined, ops)).json.perms.includes('wh.issue'));
});

test('the first count (W-17): a storekeeper\'s waits for Management (count differences need approval), then every size × colour starts from it', async () => {
  // Before the warehouse: 10 metres of film and 12 T-shirts in Finance's stock (counts, as the old screen made them).
  assert.strictEqual((await call('/api/admin/stock/count', 'POST', { materialId: ids.film, counted: 10 }, fin)).status, 201);
  assert.strictEqual((await call('/api/admin/stock/count', 'POST', { materialId: ids.tee, counted: 12 }, fin)).status, 201);
  const item = (await call(`/api/admin/warehouse/items/${ids.tee}`, 'GET', undefined, owner)).json.item;
  assert.strictEqual(item.lines.find((l) => l.unsplit).shelf, 12, 'shown as not split yet');
  const lines = item.lines.filter((l) => !l.unsplit).map((l) => ({ materialId: ids.tee, variantId: l.id, counted: l.id === 'black|M' ? 7 : l.id === 'white|L' ? 4 : 0 }));
  // Not a full count: refused, naming the item.
  let r = await call('/api/admin/warehouse/opening', 'POST', { lines: lines.slice(1) }, keeper);
  assert.deepStrictEqual([r.status, /every size and colour/.test(r.json.error)], [400, true], r.text);
  r = await call('/api/admin/warehouse/opening', 'POST', { lines: [...lines, { materialId: ids.film, variantId: '', counted: 9.5 }] }, keeper);
  assert.strictEqual(r.status, 202, r.text);
  assert.ok(r.json.pending);
  assert.strictEqual(db().stockNotes, undefined, 'nothing counted yet');
  const ap = (await call('/api/admin/approvals', 'GET', undefined, owner)).json;
  const a = (ap.approvals || ap.items || []).find((x) => x.action === 'POST /api/admin/warehouse/opening');
  assert.ok(a, JSON.stringify(ap).slice(0, 300));
  assert.match(a.summary.en, /The first count \(opening stock\): 2 stock items/);
  r = await call(`/api/admin/approvals/${a.id}/approve`, 'POST', {}, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.approval.status, 'approved', JSON.stringify(r.json));
  const d = db();
  const note = d.stockNotes[0];
  assert.deepStrictEqual([note.no, note.type, note.opening, note.by, note.approvedBy], ['CNT-0001', 'count', true, 'MAHMOUD', 'owner']);
  const t = (await call(`/api/admin/warehouse/items/${ids.tee}`, 'GET', undefined, owner)).json.item;
  assert.deepStrictEqual([t.lines.find((l) => l.id === 'black|M').shelf, t.lines.find((l) => l.id === 'white|L').shelf, t.lines.find((l) => l.id === 'white|M').shelf, t.shelf, t.opened], [7, 4, 0, 11, true]);
  assert.ok(!t.lines.some((l) => l.unsplit), 'nothing left unsplit');
  const f = (await call(`/api/admin/warehouse/items/${ids.film}`, 'GET', undefined, owner)).json;
  assert.deepStrictEqual([f.item.shelf, f.notes[0].no], [9.5, 'CNT-0001']);
  // Once per item.
  r = await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: ids.film, variantId: '', counted: 9 }] }, ops);
  assert.strictEqual(r.status, 400);
  // Operations (no approval tick) counts a new item at once.
  const roll = (await call('/api/admin/warehouse/items', 'POST', { name: 'Tape', unit: 'roll', kind: 'packaging' }, owner)).json.item;
  r = await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: roll.id, variantId: '', counted: 3 }] }, ops);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.note.no, r.json.note.lines[0].diff], ['CNT-0002', 3]);
  assert.ok(!keysOf(r.json).has('valueAfter'), 'no money for Operations');
  const home = (await call('/api/admin/warehouse', 'GET', undefined, owner)).json;
  assert.ok(home.opening.opened.includes(ids.tee) && home.opening.opened.includes(roll.id));
  assert.deepStrictEqual(home.opening.notes.map((n) => n.no), ['CNT-0001', 'CNT-0002']);
});

test('W-68 an item\'s own code and where it sits: on its label, found by its code, kept by the older materials screen', async () => {
  let r = await call('/api/admin/warehouse/items', 'POST', { name: 'DTF film roll 60', unit: 'meter', kind: 'supply', code: 's-dtf-60', location: 'A1' }, owner);
  assert.strictEqual(r.status, 201, r.text);
  const id = r.json.item.id;
  assert.deepStrictEqual([r.json.item.code, r.json.item.location], ['S-DTF-60', 'A1']);
  assert.strictEqual((await call('/api/admin/warehouse/items', 'POST', { name: 'Another film', unit: 'meter', kind: 'supply', code: 'S-DTF-60' }, owner)).json.code, 'whItemCodeUsed');
  assert.strictEqual((await call('/api/admin/warehouse/items', 'POST', { name: 'Bad code', unit: 'meter', kind: 'supply', code: 'رف ١' }, owner)).json.code, 'whItemCode');
  r = await call(`/api/admin/warehouse/labels?materialId=${id}`, 'GET', undefined, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.labels[0].code, r.json.labels[0].location], ['S-DTF-60', 'A1']);
  r = await call('/api/admin/warehouse/scan?q=s-dtf', 'GET', undefined, owner);
  assert.ok(r.json.matches.some((x) => x.materialId === id), 'found by its code');
  // Changing other details keeps them; the older materials screen keeps them too.
  r = await call(`/api/admin/warehouse/items/${id}`, 'PUT', { name: 'DTF film roll 60 cm', unit: 'meter', kind: 'supply' }, owner);
  assert.deepStrictEqual([r.json.item.code, r.json.item.location], ['S-DTF-60', 'A1']);
  assert.strictEqual((await call(`/api/admin/materials/${id}`, 'PUT', { name: 'DTF film roll 60 cm', unit: 'meter', lowAt: 2 }, owner)).status, 200);
  r = await call(`/api/admin/warehouse/items/${id}`, 'GET', undefined, owner);
  assert.deepStrictEqual([r.json.item.code, r.json.item.location], ['S-DTF-60', 'A1']);
  // Cleared when sent empty.
  r = await call(`/api/admin/warehouse/items/${id}`, 'PUT', { name: 'DTF film roll 60 cm', unit: 'meter', kind: 'supply', code: '', location: '' }, owner);
  assert.deepStrictEqual([r.json.item.code, r.json.item.location], [undefined, undefined]);
});
