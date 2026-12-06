'use strict';

// «المخزن», phase 2, stage 4 through the real app (W-86; W-90 points 6–8, 10; pictures pl-3a, pl-3b, pl-5a, pl-5b):
// an item's minimums per place and its company-wide level, the refill suggestions (who sends, who sees them as
// information), the home's refill to-dos, and «قائمة الشراء» over all places (what transfers cover is not bought; its
// quantity starts at what is still short). With one place, nothing changes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const ledger = require('../src/ledger');
const stock = require('../src/stock');

let server;
let base;
let dataDir;
let owner;
let mahmoud;
let karim;
let mat;
let white;
let nasr;
let sup;
const ids = {};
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
  return { id: r.json.id, token: (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token };
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const balanced = () => {
  ledger._clearCache();
  const d = db();
  const t = ledger.totals(ledger.build(d));
  const b1300 = Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100;
  assert.strictEqual(b1300, Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100, '1300 = the stock value');
};
const whiteOf = (item) => item.lines.find((l) => l.id === white);
const sheet = (lines) => call(`/api/admin/warehouse/items/${mat}/minimums`, 'PUT', { lines });

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-min-'));
  const app = createApp({ dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  const m = await addMember('mahmoud', ['warehouse']);
  const k = await addMember('karim', ['warehouse']);
  [mahmoud, karim] = [m.token, k.token];
  Object.assign(ids, { mahmoud: m.id, karim: k.id });
  sup = (await call('/api/admin/parties', 'POST', { name: 'Mugs Co' })).json.id;
  const item = await call('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }] });
  assert.strictEqual(item.status, 201, item.text);
  mat = item.json.item.id;
  white = item.json.item.lines.find((l) => l.colorId === 'white').id;
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: item.json.item.lines.map((l) => ({ materialId: mat, variantId: l.id, counted: l.id === white ? 10 : 0, unitCost: 36 })) });
  assert.strictEqual(open.status, 200, open.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('one place (today): no refills, «to buy» as before, the item says no minimum per place', async () => {
  const r = await call('/api/admin/warehouse/refills');
  assert.deepStrictEqual([r.status, r.json.routes, r.json.short], [200, [], []]);
  const buy = (await call('/api/admin/warehouse/tobuy')).json;
  assert.ok(buy.lines.length >= 1, 'the other colours (0 on the shelf, level 2) are to buy');
  assert.ok(buy.lines.every((l) => l.short === undefined && l.forPlace === undefined), JSON.stringify(buy.lines[0]));
  assert.deepStrictEqual([buy.covered, buy.several], [[], false]);
  const it = (await call(`/api/admin/warehouse/items/${mat}`)).json.item;
  assert.deepStrictEqual([whiteOf(it).lowAt, whiteOf(it).minAt, whiteOf(it).perPlace, whiteOf(it).low], [2, undefined, undefined, false]);
  const home = (await call('/api/admin/warehouse')).json;
  assert.strictEqual(home.todo.refillLow, undefined);
});

test('two places: the minimums sheet (picture pl-3b), its level automatic, and each place\'s numbers on the item (pl-3a)', async () => {
  nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [nasr] })).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.mahmoud}`, 'PUT', { places: ['main'] })).status, 200);
  // Only Management (or the «add and edit stock items» tick); a place of ours, a line of the item.
  assert.strictEqual((await call(`/api/admin/warehouse/items/${mat}/minimums`, 'PUT', { lines: [{ variantId: white, minAt: { main: 5 } }] }, karim)).status, 403);
  assert.strictEqual((await sheet([{ variantId: white, minAt: { 'p-nope': 5 } }])).status, 400);
  assert.strictEqual((await sheet([{ variantId: 'nope', minAt: { main: 5 } }])).status, 400);
  const r = await sheet([{ variantId: white, minAt: { main: 5, [nasr]: 3 } }]);
  assert.strictEqual(r.status, 200, r.text);
  const w = whiteOf(r.json.item);
  assert.deepStrictEqual([w.lowAt, w.minAt, w.lowHand], [8, { main: 5, [nasr]: 3 }, undefined]);
  assert.deepStrictEqual(w.perPlace[nasr], { shelf: 0, reserved: 0, wasteHeld: 0, available: 0, min: 3, low: true });
  assert.deepStrictEqual([w.perPlace.main.available, w.perPlace.main.low, w.low], [10, false, true]);
  assert.match(JSON.stringify((await call('/api/admin/activity')).json), /الحد الأدنى لكل مكان: Blank mug/);
  // Karim's own view: his place, its minimum.
  const k = whiteOf((await call(`/api/admin/warehouse/items/${mat}`, 'GET', undefined, karim)).json.item);
  assert.deepStrictEqual([k.minShown, k.low, Object.keys(k.perPlace)], [3, true, [nasr]]);
});

test('refills: Main has spare, Nasr City is under its minimum: Main\'s storekeeper sends, Karim sees it (W-90 point 10)', async () => {
  const route = (j) => j.routes.find((x) => x.lines.some((l) => l.variantId === white));
  let r = (await call('/api/admin/warehouse/refills')).json;
  const x = route(r);
  assert.deepStrictEqual([x.from, x.to, x.senders, x.canSend, x.fromName.ar, x.toName.en], ['main', nasr, ['MAHMOUD'], true, 'المخزن', 'Nasr City store']);
  assert.deepStrictEqual((({ qty, need, toAvailable, toMin, fromAvailable, fromMin, spare }) => ({ qty, need, toAvailable, toMin, fromAvailable, fromMin, spare }))(x.lines.find((l) => l.variantId === white)),
    { qty: 3, need: 3, toAvailable: 0, toMin: 3, fromAvailable: 10, fromMin: 5, spare: 5 });
  assert.ok(r.items.some((i) => i.id === mat && i.lines.some((l) => l.id === white)));
  r = (await call('/api/admin/warehouse/refills', 'GET', undefined, karim)).json;
  assert.strictEqual(route(r).canSend, false, 'the receiving place sees it as information');
  r = (await call('/api/admin/warehouse/refills', 'GET', undefined, mahmoud)).json;
  assert.strictEqual(route(r).canSend, true);
  // The home's to-dos: Karim's place is under (1 line can come), Mahmoud's place sends.
  const kt = (await call('/api/admin/warehouse', 'GET', undefined, karim)).json.todo;
  assert.deepStrictEqual([kt.refillLow, kt.refillCan, kt.refillPieces, kt.refillSend], [1, 1, 3, 0]);
  const mt = (await call('/api/admin/warehouse', 'GET', undefined, mahmoud)).json.todo;
  assert.strictEqual(mt.refillSend, 1);
  const home = (await call('/api/admin/warehouse', 'GET', undefined, karim)).json;
  assert.deepStrictEqual(home.low.find((l) => l.variantId === white).at, [nasr]);
});

test('«to buy» over all places (W-90 point 6): what a transfer covers is not bought; the rest says how many and for where', async () => {
  let buy = (await call('/api/admin/warehouse/tobuy')).json;
  assert.ok(!buy.lines.some((l) => l.variantId === white), 'all places have 10 of 8');
  assert.deepStrictEqual(buy.covered.filter((c) => c.variantId === white).map((c) => [c.from, c.to, c.qty, c.available, c.level]), [['main', nasr, 3, 10, 8]]);
  const black = buy.lines.find((l) => l.variantId !== white);
  assert.deepStrictEqual([black.why, black.short, black.forPlace], ['low', 2, 'main']);
  // Sent: the 3 on the way count at Nasr City; nothing more to suggest, still nothing to buy.
  const tr = await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [{ materialId: mat, variantId: white, qty: 3 }] }, mahmoud);
  assert.strictEqual(tr.status, 201, tr.text);
  assert.ok(!(await call('/api/admin/warehouse/refills')).json.routes.some((x) => x.lines.some((l) => l.variantId === white)));
  // Typed by hand: 20 for the whole company; 7 + 3 on the way = 10 → 10 to buy, for the production place.
  const r = await sheet([{ variantId: white, minAt: { main: 5, [nasr]: 3 }, level: 20 }]);
  assert.deepStrictEqual([whiteOf(r.json.item).lowAt, whiteOf(r.json.item).lowHand], [20, true]);
  buy = (await call('/api/admin/warehouse/tobuy')).json;
  const wl = buy.lines.find((l) => l.variantId === white);
  assert.deepStrictEqual([wl.why, wl.available, wl.short, wl.forPlace, wl.byTransfer], ['low', 10, 10, 'main', undefined]);
  balanced();
});

test('the item form never undoes the minimums: by hand it changes the hand level; automatic, the sum stands', async () => {
  const form = (lowAt) => call(`/api/admin/warehouse/items/${mat}`, 'PUT', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 2, suppliers: [{ partyId: sup, price: 36 }], variants: [{ id: white, lowAt }] });
  let r = await form(25);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([whiteOf(r.json.item).lowAt, whiteOf(r.json.item).minAt], [25, { main: 5, [nasr]: 3 }]);
  // Back to automatic («رجوع للتلقائي»), then the form's number doesn't stick: the places' sum does.
  r = await sheet([{ variantId: white, minAt: { main: 5, [nasr]: 3 }, level: '' }]);
  assert.deepStrictEqual([whiteOf(r.json.item).lowAt, whiteOf(r.json.item).lowHand], [8, undefined]);
  r = await form(99);
  assert.deepStrictEqual([whiteOf(r.json.item).lowAt, whiteOf(r.json.item).minAt], [8, { main: 5, [nasr]: 3 }]);
  const saved = db().materials.find((m) => m.id === mat).variants.find((v) => v.id === white);
  assert.deepStrictEqual([saved.minAt, saved.lowHand], [{ main: 5, [nasr]: 3 }, undefined]);
});
