'use strict';

// #230 (Management's decision, 3 Dec 2026: "A, one blank per product"): a shop product is linked to one «خامة سادة»
// (blank) stock item. Through the real app: a second blank linked to the same product is refused (409) on create and on
// edit, naming the first; an archived blank doesn't block; ready-made pieces may share the product, each told apart by
// its design (on its label and in a scan, and a code that matches several shows each with its design); links made before
// the rule are flagged (src/warehouse.js blankClashes) and counted on the home's to-dos.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const wh = require('../src/warehouse');

let app;
let server;
let base;
let dataDir;
let owner;
const ids = {};
const call = async (url, method = 'GET', body, { token = owner, lang = 'ar' } = {}) => {
  const r = await fetch(base + url, { method, headers: { 'x-lang': lang, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
  return { status: r.status, json, text };
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const FIRST = 'تيشيرت قطن سادة ١٨٠ جرام';
const blank = (name, more = {}) => ({ name, unit: 'piece', kind: 'blank', productId: 'tshirt', ...more });

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-230-'));
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({ designs: {}, nextOrderNumber: 1001, orders: [] }));
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, { token: null })).json.token;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('#230 a second blank for the same product is refused (409) on create and on edit, naming the first; an archived blank doesn\'t block', async () => {
  let r = await call('/api/admin/warehouse/items', 'POST', blank(FIRST));
  assert.strictEqual(r.status, 201, r.text);
  ids.first = r.json.item.id;
  // A new blank for the same product: refused, in both languages, the product and the first item named.
  r = await call('/api/admin/warehouse/items', 'POST', blank('QA second tee blank'));
  assert.strictEqual(r.status, 409, r.text);
  assert.strictEqual(r.json.code, 'whBlankLinked');
  assert.strictEqual(r.json.error, `المنتج «تيشيرت كلاسيك» مربوط بالفعل بصنف «${FIRST}».`);
  r = await call('/api/admin/warehouse/items', 'POST', blank('QA second tee blank'), { lang: 'en' });
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.json.error, `Classic T-Shirt is already linked to “${FIRST}”.`);
  assert.strictEqual(db().materials.filter((m) => m.productId === 'tshirt').length, 1, 'nothing saved');
  // On edit: a blank not linked yet, linked to it: refused, and it stays as it was.
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'Plain blank', unit: 'piece', kind: 'blank' });
  assert.strictEqual(r.status, 201, r.text);
  ids.plain = r.json.item.id;
  r = await call(`/api/admin/warehouse/items/${ids.plain}`, 'PUT', { name: 'Plain blank', unit: 'piece', kind: 'blank', productId: 'tshirt' });
  assert.strictEqual(r.status, 409, r.text);
  assert.strictEqual(r.json.code, 'whBlankLinked');
  assert.ok(!db().materials.find((m) => m.id === ids.plain).productId, 'not linked');
  // Ready-made pieces saved before the owner's change of 3 Dec 2026 (W-95: no ready-made pieces in stock; that kind is
  // refused now) may share the product (two, of two designs)…
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'تيشيرت جاهز', unit: 'piece', kind: 'ready', productId: 'tshirt', designId: 'mesh-fady' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemKind']);
  const tee = require('../src/products').getProduct('tshirt');
  app.locals.store.mutate((d) => {
    for (const [id, name, designId] of [['m-ready', 'تيشيرت جاهز', 'mesh-fady'], ['m-ready2', 'تيشيرت جاهز ٢', 'coffee-first']]) d.materials.push({ id, name, unit: 'piece', lowAt: null, suppliers: [], kind: 'ready', mode: 'stock', productId: 'tshirt', designId, variants: wh.savedVariants(d, tee, []) });
  });
  [ids.ready, ids.ready2] = ['m-ready', 'm-ready2'];
  assert.strictEqual(wh.blankClashes(db()).length, 0, 'not a second blank of the product');
  // …but not be turned into a second blank.
  r = await call(`/api/admin/warehouse/items/${ids.ready}`, 'PUT', { name: 'تيشيرت جاهز', unit: 'piece', kind: 'blank' });
  assert.strictEqual(r.status, 409, r.text);
  // The blank itself saved again (its link unchanged): fine.
  r = await call(`/api/admin/warehouse/items/${ids.first}`, 'PUT', { name: FIRST, unit: 'piece', kind: 'blank', note: 'من مصنع الأمل' });
  assert.strictEqual(r.status, 200, r.text);
  // Archived, it no longer blocks; back from the archive while another blank has the product, it is refused.
  r = await call(`/api/admin/warehouse/items/${ids.first}`, 'PUT', { name: FIRST, unit: 'piece', kind: 'blank', archived: true });
  assert.strictEqual(r.status, 200, r.text);
  r = await call('/api/admin/warehouse/items', 'POST', blank('تيشيرت قطن سادة ٢٠٠ جرام'));
  assert.strictEqual(r.status, 201, r.text);
  ids.second = r.json.item.id;
  r = await call(`/api/admin/warehouse/items/${ids.first}`, 'PUT', { name: FIRST, unit: 'piece', kind: 'blank' });
  assert.strictEqual(r.status, 409, r.text);
  assert.match(r.json.error, /تيشيرت قطن سادة ٢٠٠ جرام/);
  assert.ok(db().materials.find((m) => m.id === ids.first).archived, 'still archived');
  // The supply-mode route saves the item too: it never makes a second link either.
  r = await call(`/api/admin/warehouse/items/${ids.first}/modes`, 'PUT', { mode: 'perOrder' });
  assert.strictEqual(r.status, 200, r.text);
  assert.ok(db().materials.find((m) => m.id === ids.first).archived, 'kept archived');
  // The older materials screen («الخامات والمخزون», src/app.js saveMaterial, wiring) can't bring it back either.
  r = await call(`/api/admin/materials/${ids.first}`, 'PUT', { name: FIRST, unit: 'piece' });
  assert.strictEqual(r.status, 409, r.text);
  assert.strictEqual(r.json.code, 'whBlankLinked');
  assert.strictEqual(r.json.itemId, ids.second);
  assert.ok(db().materials.find((m) => m.id === ids.first).archived, 'still archived (the older screen)');
  // There, the live blank saved as it is, and the archived one kept archived: fine.
  r = await call(`/api/admin/materials/${ids.second}`, 'PUT', { name: 'تيشيرت قطن سادة ٢٠٠ جرام', unit: 'piece', note: 'وزن ٢٠٠' });
  assert.strictEqual(r.status, 200, r.text);
  r = await call(`/api/admin/materials/${ids.first}`, 'PUT', { name: FIRST, unit: 'piece', archived: true });
  assert.strictEqual(r.status, 200, r.text);
});

test('#230 ready-made pieces told apart by their design: on the label and in a scan; a code shared by several shows each with its design', async () => {
  const items = (await call('/api/admin/warehouse')).json.items;
  const code = items.find((m) => m.id === ids.second).lines.find((l) => l.id === 'white|S').code;
  assert.match(code, /^\d{4}-\d{2}-\d{2}$/);
  let r = await call(`/api/admin/warehouse/scan?q=${encodeURIComponent(code)}`);
  assert.strictEqual(r.status, 200, r.text);
  const by = Object.fromEntries(r.json.matches.map((x) => [x.materialId, x]));
  assert.deepStrictEqual(Object.keys(by).sort(), [ids.second, ids.ready, ids.ready2].sort(), 'the blank and both ready-made pieces');
  assert.strictEqual(by[ids.ready].design, 'مش فاضي');
  assert.strictEqual(by[ids.ready2].design, 'مفيش كلام قبل القهوة');
  assert.ok(!by[ids.second].design, 'a blank has no design');
  r = await call(`/api/admin/warehouse/scan?q=${encodeURIComponent(code)}&lang=en`);
  assert.strictEqual(r.json.matches.find((x) => x.materialId === ids.ready).design, 'Busy right now');
  r = await call(`/api/admin/warehouse/scan?q=${encodeURIComponent(`WH1:${ids.ready2}:white%7CS`)}`);
  assert.strictEqual(r.json.matches[0].design, 'مفيش كلام قبل القهوة', 'a label\'s QR too');
  r = await call(`/api/admin/warehouse/labels?materialId=${ids.ready}&variantId=${encodeURIComponent('white|S')}`);
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.labels[0].design, 'مش فاضي');
  r = await call(`/api/admin/warehouse/labels?materialId=${ids.ready}&variantId=${encodeURIComponent('white|S')}&lang=en`);
  assert.strictEqual(r.json.labels[0].design, 'Busy right now');
});

test('#230 links made before the rule: a product with two blanks not archived is flagged, and counted on the home\'s to-dos', async () => {
  let home = (await call('/api/admin/warehouse')).json;
  assert.strictEqual(home.todo.blankClash, 0, 'one blank per product: nothing to flag');
  // (As live may already have: a second blank linked to the T-shirt before the rule.)
  app.locals.store.mutate((d) => { d.materials.push({ id: 'm-old-dup', name: 'QA second tee blank', unit: 'piece', lowAt: null, suppliers: [], kind: 'blank', mode: 'stock', productId: 'tshirt' }); });
  assert.deepStrictEqual(wh.blankClashes(db()), [{ productId: 'tshirt', ids: [ids.second, 'm-old-dup'] }]);
  home = (await call('/api/admin/warehouse')).json;
  assert.strictEqual(home.todo.blankClash, 1);
  // Either one can still be saved as it is (its link was there before), archived or relinked: then the flag goes.
  let r = await call('/api/admin/warehouse/items/m-old-dup', 'PUT', { name: 'QA second tee blank', unit: 'piece', kind: 'blank', note: 'to merge' });
  assert.strictEqual(r.status, 200, r.text);
  r = await call('/api/admin/warehouse/items/m-old-dup', 'PUT', { name: 'QA second tee blank', unit: 'piece', kind: 'blank', archived: true });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(wh.blankClashes(db()), []);
  assert.strictEqual((await call('/api/admin/warehouse')).json.todo.blankClash, 0);
  // (Pure: archived blanks and ready-made pieces never count.)
  assert.deepStrictEqual(wh.blankClashes({ materials: [
    { id: 'a', kind: 'blank', productId: 'mug' }, { id: 'b', kind: 'ready', productId: 'mug' }, { id: 'c', kind: 'blank', productId: 'mug', archived: true }, // (b: saved before W-95)
    { id: 'd', kind: 'blank', productId: 'cap' }, { id: 'e', kind: 'blank', productId: 'cap' },
  ] }), [{ productId: 'cap', ids: ['d', 'e'] }]);
});

test('#230 the items screen says it as the server does (public/js/admin-warehouse-items.js blankTakenIn, clashOf)', () => {
  const vm = require('vm');
  const w = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/admin-warehouse-items.js'), 'utf8'), { window: w, Intl, Math, JSON, Number, String, Object, Array, Set, Map });
  const { blankTakenIn, clashOf } = w.AdminWarehouseItems.helpers;
  const items = [
    // (r: saved as a ready-made piece before W-95, 3 Dec 2026: the server reads it as a blank not sorted yet.)
    { id: 'a', kind: 'blank', productId: 'tshirt' }, { id: 'r', kind: 'blank', kindGuessed: true, productId: 'tshirt' }, { id: 'x', kind: 'blank', productId: 'tshirt', archived: true },
    { id: 'd', kind: 'blank', productId: 'tshirt' }, { id: 'm', kind: 'blank', productId: 'mug' }, { id: 's', kind: 'supply' },
  ];
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: 'tshirt' }).id, 'a', 'a new blank: the first one named');
  assert.strictEqual(blankTakenIn(items, { kind: 'supply', productId: 'tshirt' }), null, 'only a blank is checked');
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: 'tshirt', archived: true }), null, 'saved archived');
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: 'cap' }), null);
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: '' }), null);
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: 'tshirt' }, items[0]), null, 'the blank itself saved again');
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: 'tshirt' }, items[2]).id, 'a', 'back from the archive');
  assert.strictEqual(blankTakenIn(items, { kind: 'blank', productId: 'tshirt' }, items[5]).id, 'a', 'another item linked to it');
  assert.deepStrictEqual(clashOf(items, items[0]).map((x) => x.id), ['d']);
  assert.deepStrictEqual(clashOf(items, items[3]).map((x) => x.id), ['a']);
  assert.deepStrictEqual([clashOf(items, items[1]), clashOf(items, items[2]), clashOf(items, items[4])].map((x) => x.length), [0, 0, 0]);
});
