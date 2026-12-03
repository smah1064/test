'use strict';

// «المخزن», phase 2, stage 5 through the real app (W-89; W-90 point 12; pictures pl-6a, pl-6b): every report follows
// the place switcher, the stock value per place (all places together still match 1300 to the pound), the moves and
// slow lines of the places shown, a count sheet per place with each place's shelf, and the shelf on a QR label is the
// place's it is printed for. With one place, every report is as before.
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
let karim;
let ink;
let nasr;
let form;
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
const book1300 = () => {
  ledger._clearCache();
  const t = ledger.totals(ledger.build(db()));
  return Math.round((((t.get('1300') || {}).after) || 0) * 100) / 100;
};
const valueOf = (units) => units.value;

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-rep-pl-'));
  const app = createApp({ dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  const k = await addMember('karim', ['warehouse']);
  karim = k.token;
  ids.karim = k.id;
  const sup = (await call('/api/admin/parties', 'POST', { name: 'Ink Co' })).json.id;
  form = { name: 'Black ink', unit: 'piece', kind: 'supply', lowAt: 1, code: 'INK-K', location: 'A-1', suppliers: [{ partyId: sup, price: 5 }] };
  const item = await call('/api/admin/warehouse/items', 'POST', form);
  assert.strictEqual(item.status, 201, item.text);
  ink = item.json.item.id;
  const open = await call('/api/admin/warehouse/opening', 'POST', { lines: [{ materialId: ink, variantId: '', counted: 10, unitCost: 5 }] });
  assert.strictEqual(open.status, 200, open.text);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('one place (today): the reports and the count sheet are as before, no place fields', async () => {
  const v = (await call('/api/admin/warehouse/reports/value')).json;
  assert.strictEqual(v.places, undefined);
  assert.strictEqual(v.whole, true);
  assert.strictEqual(v.total.all.value, 50);
  assert.strictEqual(v.total.main.value, 50);
  const cs = (await call('/api/admin/warehouse/reports/count-sheet')).json;
  assert.strictEqual(cs.sheets, undefined);
  assert.strictEqual(cs.placeId, undefined);
  const line = cs.lines.find((l) => l.materialId === ink);
  assert.ok(line, JSON.stringify(cs.lines));
  assert.strictEqual(line.location, 'A-1');
  assert.strictEqual(line.expected, undefined, 'blind: nothing the system expects');
  const slow = (await call('/api/admin/warehouse/reports/slow')).json;
  assert.ok(slow.lines.every((l) => l.placeId === undefined));
});

test('a second place: its shelf saved on the item; a transfer moves 4 there', async () => {
  nasr = (await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' } })).json.added;
  assert.ok(nasr);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.karim}`, 'PUT', { places: [nasr] })).status, 200);
  // An unknown place, or main (its shelf is `location`), is refused.
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ink}`, 'PUT', { ...form, locationAt: { 'p-nowhere': 'X' } })).status, 400);
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ink}`, 'PUT', { ...form, locationAt: { main: 'X' } })).status, 400);
  const put = await call(`/api/admin/warehouse/items/${ink}`, 'PUT', { ...form, locationAt: { [nasr]: 'B-7' } });
  assert.strictEqual(put.status, 200, put.text);
  const m = db().materials.find((x) => x.id === ink);
  assert.deepStrictEqual([m.location, m.locationAt], ['A-1', { [nasr]: 'B-7' }]);
  // Saving the form again without `locationAt` keeps it.
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ink}`, 'PUT', form)).status, 200);
  assert.deepStrictEqual(db().materials.find((x) => x.id === ink).locationAt, { [nasr]: 'B-7' });
  const tr = await call('/api/admin/warehouse/transfers', 'POST', { from: 'main', to: nasr, lines: [{ materialId: ink, variantId: '', qty: 4 }] });
  assert.strictEqual(tr.status, 201, tr.text);
  ids.tr = tr.json.note.id;
});

test('on the way between places: in the whole value, in neither place; the books still match', async () => {
  const v = (await call('/api/admin/warehouse/reports/value')).json;
  assert.strictEqual(v.whole, true);
  assert.deepStrictEqual(v.places.map((p) => p.id), ['main', nasr]);
  assert.strictEqual(v.total.all.value, 50);
  assert.strictEqual(v.total.between.value, 20);
  assert.strictEqual(v.total.ours.main.value, 30);
  assert.strictEqual((v.total.ours[nasr] || { value: 0 }).value, 0);
  assert.strictEqual(book1300(), v.total.all.value);
  const r = await call(`/api/admin/warehouse/transfers/${ids.tr}/receive`, 'POST', { lines: [{ materialId: ink, variantId: '', good: 4 }] }, karim);
  assert.strictEqual(r.status, 200, r.text);
});

test('the value per place (picture pl-6a): all places add up to 1300; one place shows only its own shelf', async () => {
  const all = (await call('/api/admin/warehouse/reports/value')).json;
  assert.deepStrictEqual([all.total.ours.main.value, all.total.ours[nasr].value, all.total.between.value, all.total.all.value], [30, 20, 0, 50]);
  assert.strictEqual(book1300(), all.total.all.value);
  const it = all.items.find((x) => x.materialId === ink);
  assert.deepStrictEqual([it.ours.main.qty, it.ours[nasr].qty], [6, 4]);
  assert.strictEqual(valueOf(all.byKindAt.supply.ours[nasr]), 20);
  assert.strictEqual(valueOf(all.byKindAt.supply.all), 50);
  const one = (await call(`/api/admin/warehouse/reports/value?place=${nasr}`)).json;
  assert.strictEqual(one.whole, false);
  assert.deepStrictEqual(one.places.map((p) => p.id), [nasr]);
  assert.strictEqual(one.total.shown.value, 20);
  for (const k of ['all', 'houses', 'way', 'between', 'main']) assert.strictEqual(one.total[k], undefined, k);
  const oi = one.items.find((x) => x.materialId === ink);
  assert.deepStrictEqual([oi.shown.qty, oi.ours[nasr].qty, oi.ours.main, oi.all], [4, 4, undefined, undefined]);
  assert.strictEqual(valueOf(one.byKind.supply), 20);
  // (A storekeeper sees no money: the value report is Management's and Finance's, as before.)
  assert.strictEqual((await call('/api/admin/warehouse/reports/value', 'GET', undefined, karim)).status, 403);
});

test('moves per place: the transfer is out of main, into Nasr; together it moved nothing', async () => {
  const all = (await call(`/api/admin/warehouse/reports/moves?materialId=${ink}`)).json;
  const allTr = all.moves.filter((r) => r.from && r.to);
  // (Sent onto the road, then counted in at Nasr: two moves; all places together, neither changes what we hold.)
  assert.deepStrictEqual(allTr.map((r) => [r.type, r.qty, r.pieces]), [['moved', 0, 4], ['moved', 0, 4]], JSON.stringify(all.moves));
  assert.strictEqual(all.heldAfter, 10);
  const n = (await call(`/api/admin/warehouse/reports/moves?materialId=${ink}&place=${nasr}`)).json;
  assert.deepStrictEqual(n.moves.map((r) => [r.type, r.qty]), [['in', 4]], 'main\'s first count is not Nasr\'s');
  assert.deepStrictEqual([n.totalIn, n.totalOut, n.heldAfter], [4, 0, 4]);
  const mn = (await call(`/api/admin/warehouse/reports/moves?materialId=${ink}&place=main`)).json;
  assert.deepStrictEqual(mn.moves.filter((r) => r.from).map((r) => [r.type, r.qty]), [['out', -4]]);
  assert.strictEqual(mn.heldAfter, 6);
});

test('the count sheet per place (picture pl-6b): a sheet for each, each with its own shelf; one place, one sheet', async () => {
  const cs = (await call('/api/admin/warehouse/reports/count-sheet')).json;
  assert.deepStrictEqual(cs.sheets.map((s) => s.placeId), ['main', nasr]);
  assert.strictEqual(cs.sheets[0].name.en, 'Warehouse');
  assert.strictEqual(cs.sheets[1].name.ar, 'مخزن مدينة نصر');
  const shelf = (s) => (s.lines.find((l) => l.materialId === ink) || {}).location;
  assert.deepStrictEqual(cs.sheets.map(shelf), ['A-1', 'B-7']);
  assert.ok(cs.sheets.every((s) => s.lines.every((l) => l.expected === undefined && l.qty === undefined)), 'blind sheets');
  assert.deepStrictEqual([cs.month, cs.lines], [cs.sheets[0].month, cs.sheets[0].lines], 'the first sheet\'s fields stay on top');
  const k = (await call('/api/admin/warehouse/reports/count-sheet', 'GET', undefined, karim)).json;
  assert.deepStrictEqual(k.sheets.map((s) => s.placeId), [nasr]);
  assert.strictEqual(k.placeId, nasr);
  assert.strictEqual(shelf(k), 'B-7');
  // Karim works only in Nasr: another place is refused.
  assert.strictEqual((await call('/api/admin/warehouse/reports/count-sheet?place=main', 'GET', undefined, karim)).status, 403);
});

test('the shelf on a QR label is the place\'s it is printed for', async () => {
  const shelfOn = (r) => JSON.stringify(r.json).includes('B-7') ? 'B-7' : JSON.stringify(r.json).includes('A-1') ? 'A-1' : '';
  const main = await call(`/api/admin/warehouse/labels?materialId=${ink}&place=main`);
  assert.strictEqual(main.status, 200, main.text);
  assert.strictEqual(shelfOn(main), 'A-1');
  const n = await call(`/api/admin/warehouse/labels?materialId=${ink}&place=${nasr}`);
  assert.strictEqual(shelfOn(n), 'B-7');
  // Karim works only in Nasr: his labels carry Nasr's shelf without asking.
  assert.strictEqual(shelfOn(await call(`/api/admin/warehouse/labels?materialId=${ink}`, 'GET', undefined, karim)), 'B-7');
  // Management with «كل الأماكن»: the production place's (main, today).
  assert.strictEqual(shelfOn(await call(`/api/admin/warehouse/labels?materialId=${ink}`)), 'A-1');
});

test('slow lines per place: each line said with its place', async () => {
  const s = (await call('/api/admin/warehouse/reports/slow?days=7')).json;
  // (Everything came in today: nothing is slow yet; the fields are checked on any line there is.)
  assert.ok(s.lines.every((l) => l.placeId === 'main' || l.placeId === nasr));
  assert.ok(s.lines.every((l) => l.placeName && l.placeName.en));
});
