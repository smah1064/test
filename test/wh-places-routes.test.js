'use strict';

// «المخزن», phase 2, stage 1 through the real app (src/warehouse-routes.js, src/wh-places.js and the `// wh:` wiring in
// src/roles.js; docs/warehouse/places-plan.md; W-82 … W-90): «الأماكن» is Management's; a new place starts empty; the
// home and item pages show one place, or every place for Management; a storekeeper works only in his ticked places;
// a protected Management account is never changed; archiving waits until a place is empty and not the production place.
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
const film = (home) => home.items.find((x) => x.id === ids.film);

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-places-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [], parties: [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل' }] }));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json.token;
  const f = await addMember('mona', ['finance']);
  const o = await addMember('ahmed', ['operations']);
  const k = await addMember('karim', ['warehouse']);
  [fin, ops, keeper] = [f.token, o.token, k.token];
  ids = { fin: f.id, ops: o.id, keeper: k.id };
  // 10 metres of DTF film on today's shelf (`main`).
  const r = await call('/api/admin/warehouse/items', 'POST', { name: 'DTF film', unit: 'meter', kind: 'supply', suppliers: [{ partyId: 's1', price: 40 }] }, owner);
  assert.strictEqual(r.status, 201, r.text);
  ids.film = r.json.item.id;
  assert.strictEqual((await call('/api/admin/stock/count', 'POST', { materialId: ids.film, counted: 10 }, fin)).status, 201);
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('one place (today): every screen as before, the one place named «المخزن», no switcher', async () => {
  for (const [t, mine] of [[owner, null], [fin, null], [keeper, ['main']], [ops, ['main']]]) {
    const r = await call('/api/admin/warehouse', 'GET', undefined, t);
    assert.strictEqual(r.status, 200, r.text);
    const w = r.json.where;
    assert.deepStrictEqual([w.list.map((p) => [p.id, p.name.ar]), w.production, w.several, w.place, w.at, w.mine], [[['main', 'المخزن']], 'main', false, 'main', ['main'], mine]);
    assert.strictEqual(film(r.json).shelf, 10);
  }
  // «الأماكن» and who works where are Management's alone.
  for (const t of [fin, keeper, ops]) {
    assert.strictEqual((await call('/api/admin/warehouse/places', 'GET', undefined, t)).status, 403);
    assert.strictEqual((await call('/api/admin/warehouse/places', 'POST', { name: 'X' }, t)).status, 403);
    assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.keeper}`, 'PUT', { places: ['main'] }, t)).status, 403);
  }
  const p = (await call('/api/admin/warehouse/places', 'GET', undefined, owner)).json;
  assert.deepStrictEqual(p.list.map((x) => [x.id, x.holds.items, x.holds.qty, x.holds.value]), [['main', 1, 10, 400]]);
  assert.deepStrictEqual(p.workers.map((x) => [x.id, x.storekeeper, x.places]).sort(), [[ids.ops, false, []], [ids.keeper, true, []]].sort());
});

test('Management adds «مخزن مدينة نصر»: it starts empty; a name is used once; the activity says it', async () => {
  let r = await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر، مكرم عبيد' }, owner);
  assert.strictEqual(r.status, 201, r.text);
  ids.nasr = r.json.added;
  assert.match(ids.nasr, /^p-[0-9a-f-]{36}$/);
  assert.deepStrictEqual(r.json.list.map((x) => [x.id, x.production, x.holds.qty]), [['main', true, 10], [ids.nasr, false, 0]]);
  assert.strictEqual(db().whPlaces.length, 1, 'only the new place has a record (today\'s `main` keeps none until renamed)');
  r = await call('/api/admin/warehouse/places', 'POST', { name: { ar: 'مخزن مدينة نصر', en: 'Other' } }, owner);
  assert.deepStrictEqual([r.status, r.json.error], [400, 'There is already a place named “Nasr City store”.']);
  r = await call('/api/admin/warehouse/places', 'POST', { name: '' }, owner);
  assert.strictEqual(r.status, 400);
  const said = JSON.stringify((await call('/api/admin/activity', 'GET', undefined, owner)).json);
  assert.ok(said.includes('مكان جديد: مخزن مدينة نصر') && said.includes('New place: Nasr City store'), 'said in the activity log');
});

test('Management sees «كل الأماكن» first, or one place; an unknown place is refused', async () => {
  let w = (await call('/api/admin/warehouse', 'GET', undefined, owner)).json;
  assert.deepStrictEqual([w.where.several, w.where.place, w.where.at], [true, 'all', ['main', ids.nasr]]);
  assert.strictEqual(film(w).shelf, 10);
  w = (await call(`/api/admin/warehouse?place=${ids.nasr}`, 'GET', undefined, owner)).json;
  assert.deepStrictEqual([w.where.place, film(w).shelf], [ids.nasr, 0], 'the new place is empty');
  w = (await call('/api/admin/warehouse?place=main', 'GET', undefined, owner)).json;
  assert.strictEqual(film(w).shelf, 10);
  const one = (await call(`/api/admin/warehouse/items/${ids.film}?place=${ids.nasr}`, 'GET', undefined, owner)).json;
  assert.deepStrictEqual([one.where.place, one.item.shelf], [ids.nasr, 0]);
  const r = await call('/api/admin/warehouse?place=p-zzz', 'GET', undefined, owner);
  assert.deepStrictEqual([r.status, r.json.error], [404, 'That place isn\'t one of ours, or it was archived.']);
});

test('who works where: Karim ticked to Nasr City sees only it; Finance has nothing to tick; a protected account is never changed', async () => {
  // No ticks yet: the production place.
  let w = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([w.where.mine, w.where.place, film(w).shelf], [['main'], 'main', 10]);
  let r = await call(`/api/admin/warehouse/places-of/${ids.keeper}`, 'PUT', { places: [ids.nasr] }, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.workers.find((x) => x.id === ids.keeper).places, [ids.nasr]);
  assert.deepStrictEqual(db().staff.find((u) => u.id === ids.keeper).whPlaces, [ids.nasr]);
  w = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([w.where.mine, w.where.place, w.where.at, film(w).shelf], [[ids.nasr], ids.nasr, [ids.nasr], 0]);
  assert.strictEqual((await call('/api/admin/warehouse?place=all', 'GET', undefined, keeper)).json.where.place, ids.nasr, '«كل الأماكن» is his one place');
  r = await call('/api/admin/warehouse?place=main', 'GET', undefined, keeper);
  assert.strictEqual(r.status, 403);
  assert.match(r.json.error, /You don't work in that place/);
  assert.strictEqual((await call(`/api/admin/warehouse/items/${ids.film}?place=main`, 'GET', undefined, keeper)).status, 403);
  // Management's ticks screen lists each person's places.
  const ticks = (await call('/api/admin/warehouse/ticks', 'GET', undefined, owner)).json;
  assert.deepStrictEqual(ticks.storekeepers.find((x) => x.id === ids.keeper).places, [ids.nasr]);
  assert.deepStrictEqual(ticks.places.map((p) => p.id), ['main', ids.nasr]);
  // A storekeeper needs one place; the Operations cover may have none; Finance sees every place.
  r = await call(`/api/admin/warehouse/places-of/${ids.keeper}`, 'PUT', { places: [] }, owner);
  assert.deepStrictEqual([r.status, r.json.error], [400, 'A storekeeper works in one place at least.']);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.ops}`, 'PUT', { places: ['main'] }, owner)).status, 200);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.ops}`, 'PUT', { places: [] }, owner)).status, 200);
  assert.ok(!('whPlaces' in db().staff.find((u) => u.id === ids.ops)));
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.fin}`, 'PUT', { places: ['main'] }, owner)).status, 400);
  assert.strictEqual((await call('/api/admin/warehouse/places-of/nobody', 'PUT', { places: ['main'] }, owner)).status, 404);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ids.keeper}`, 'PUT', { places: 'main' }, owner)).status, 400);
  const ez = await call('/api/admin/staff', 'POST', { name: 'Ezzat', username: 'ezzat', roles: ['warehouse'] }, owner);
  assert.strictEqual(ez.status, 201, ez.text);
  assert.strictEqual((await call(`/api/admin/warehouse/places-of/${ez.json.id}`, 'PUT', { places: ['main'] }, owner)).status, 403, 'a protected Management account is never changed');
  assert.ok(!('whPlaces' in db().staff.find((u) => u.id === ez.json.id)));
});

test('renaming, the production place and archiving: only an empty place that isn\'t the production place', async () => {
  let r = await call('/api/admin/warehouse/places/main', 'PUT', { name: { ar: 'المخزن الرئيسي', en: 'Main warehouse' }, address: 'المعادي' }, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual([r.json.list[0].name.ar, r.json.list[0].named, r.json.list[0].address], ['المخزن الرئيسي', true, 'المعادي']);
  assert.strictEqual(film((await call('/api/admin/warehouse?place=main', 'GET', undefined, owner)).json).shelf, 10, 'no number changed');
  assert.strictEqual((await call(`/api/admin/warehouse/places/${ids.nasr}`, 'PUT', { name: { en: 'Main warehouse' } }, owner)).status, 400);
  assert.strictEqual((await call('/api/admin/warehouse/places/p-zzz', 'PUT', { name: 'X' }, owner)).status, 404);
  // The production place can't be archived; a place holding stock can't either.
  r = await call(`/api/admin/warehouse/places/${ids.nasr}/production`, 'POST', undefined, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.production, ids.nasr);
  r = await call(`/api/admin/warehouse/places/${ids.nasr}/archive`, 'POST', undefined, owner);
  assert.deepStrictEqual([r.status, r.json.error], [400, 'This is the production place: make another place the production place first.']);
  r = await call('/api/admin/warehouse/places/main/archive', 'POST', undefined, owner);
  assert.deepStrictEqual([r.status, r.json.error], [400, '“Main warehouse” still holds stock: move it by a transfer, or count it out, before archiving.']);
  // Back to Main as the production place; Nasr City (empty) is archived, and Karim's tick comes off with it.
  assert.strictEqual((await call('/api/admin/warehouse/places/main/production', 'POST', undefined, owner)).status, 200);
  r = await call(`/api/admin/warehouse/places/${ids.nasr}/archive`, 'POST', undefined, owner);
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(r.json.list.map((p) => [p.id, Boolean(p.archived)]), [['main', false], [ids.nasr, true]]);
  assert.ok(!('whPlaces' in db().staff.find((u) => u.id === ids.keeper)));
  const w = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual([w.where.several, w.where.place, film(w).shelf], [false, 'main', 10], 'back to one place: as today');
  assert.strictEqual((await call(`/api/admin/warehouse?place=${ids.nasr}`, 'GET', undefined, owner)).status, 404, 'an archived place is not shown');
  assert.strictEqual((await call(`/api/admin/warehouse/places/${ids.nasr}/archive`, 'POST', undefined, owner)).status, 404);
  // Management only.
  assert.strictEqual((await call('/api/admin/warehouse/places/main', 'PUT', { name: 'X' }, keeper)).status, 403);
  assert.strictEqual((await call('/api/admin/warehouse/places/main/production', 'POST', undefined, fin)).status, 403);
});
