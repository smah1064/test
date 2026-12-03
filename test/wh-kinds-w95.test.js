'use strict';

// «المخزن», W-95 (the owner's rule and answers of 3 Dec 2026, #202; picture docs/blanks-supplies/board.html): blanks
// «خامات سادة» and production supplies «مستلزمات إنتاج» are two things; packaging «تغليف» is its own kind; no ready-made
// pieces in stock. Through the real app: every new stock item names its kind (both screens); the items saved before are
// read by a guess, flagged and sorted once («صنّف الأصناف دي»); a recipe takes blanks only; production supplies go to a
// printer or workshop by name (spent that day, on 5110, the house on the move) and what it gives back comes into stock at
// its cost; a hand-over slip is not for supplies; the books: 1300 still equals the stock value.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const ledger = require('../src/ledger');
const stock = require('../src/stock');
const wh = require('../src/warehouse');
const kinds = require('../src/material-kinds');

const OPEN = { max: 1e6, ms: 1000 };
let server;
let base;
let dataDir;
let app;
let owner;
let keeper;
let sup;
let house;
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
  return (await call('/api/admin/login', 'POST', { username, password: `${username}-long-password` }, null)).json.token;
};
const db = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'db.json'), 'utf8'));
const shelf = (id) => stock.stockOf(db(), id, { placeId: 'main' }).qty;
const books = () => { ledger._clearCache(); const d = db(); const t = ledger.totals(ledger.build(d)); const v = (c) => Math.round((((t.get(c) || {}).after) || 0) * 100) / 100; return { b1300: v('1300'), // (D-73: 1300 is the group, its kinds' accounts added up)
    value: Math.round(d.materials.reduce((s, m) => s + stock.stockOf(d, m.id).value, 0) * 100) / 100 }; };

test.before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-wh-w95-'));
  app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', limits: { designs: [OPEN], orders: [OPEN], mergeParse: [OPEN] }, cleanupEvery: 0, requireApproval: false });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' }, null)).json.token;
  keeper = await addMember('mahmoud', ['warehouse']);
  sup = (await call('/api/admin/parties', 'POST', { name: 'Blanks & film Co' })).json.id;
  const h = await call('/api/admin/houses', 'POST', { name: 'مطبعة القاهرة', whatsapp: '01012345678' });
  assert.strictEqual(h.status, 201, h.text);
  house = h.json.id;
});
test.after(() => {
  server.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('a new stock item names its kind, on the warehouse\'s screen and on the older one; three kinds, no ready-made pieces', async () => {
  let r = await call('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF ٦٠ سم', unit: 'meter' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemKind']);
  assert.match(r.json.error, /production supply/);
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'مج جاهز', unit: 'piece', kind: 'ready' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemKind'], 'no ready-made pieces in stock');
  r = await call('/api/admin/warehouse/items', 'POST', { name: 'فيلم DTF ٦٠ سم', unit: 'meter', kind: 'supply', suppliers: [{ partyId: sup, price: 40 }] });
  assert.strictEqual(r.status, 201, r.text);
  ids.film = r.json.item.id;
  assert.deepStrictEqual([r.json.item.kind, r.json.item.kindGuessed], ['supply', undefined]);
  assert.match((await call('/api/admin/activity')).json.entries.find((e) => e.action === 'POST /api/admin/warehouse/items').summary.ar, /مستلزمات إنتاج/);
  // The older screen («المخزون», POST /api/admin/materials): the kind is kept as sent, and an unknown one refused.
  r = await call('/api/admin/materials', 'POST', { name: 'علبة مج', unit: 'piece', kind: 'packaging', suppliers: [{ partyId: sup, price: 5 }] });
  assert.strictEqual(r.status, 201, r.text);
  ids.box = r.json.id;
  assert.strictEqual(db().materials.find((m) => m.id === ids.box).kind, 'packaging');
  assert.strictEqual((await call('/api/admin/materials', 'POST', { name: 'X', unit: 'piece', kind: 'ready' })).json.code, 'whItemKind');
  // (A change there that sends no kind keeps the item's.)
  assert.strictEqual((await call(`/api/admin/materials/${ids.box}`, 'PUT', { name: 'علبة مج', unit: 'piece', note: 'كرتون' })).status, 200);
  assert.strictEqual(db().materials.find((m) => m.id === ids.box).kind, 'packaging');
  // The rule itself (src/stock.js cleanMaterial, which both screens run): `needKind` for a new item.
  assert.strictEqual(stock.cleanMaterial({ name: 'X', unit: 'piece' }, { needKind: true }).error, 'whItemKind');
  assert.strictEqual(stock.cleanMaterial({ name: 'X', unit: 'piece', kind: 'blank' }, { needKind: true }).material.kind, 'blank');
  assert.ok(!('kind' in stock.cleanMaterial({ name: 'X', unit: 'piece' }).material), 'a change: not sent, not touched');
});

test('«صنّف الأصناف دي»: items saved before the kinds are read by a guess, flagged and listed; sorting one saves only its kind', async () => {
  const tee = require('../src/products').getProduct('tshirt');
  app.locals.store.mutate((d) => {
    d.materials.push({ id: 'm-old-tee', name: 'تيشيرت قديم', unit: 'piece', lowAt: 5, suppliers: [], note: 'قديم', createdAt: '2026-11-20T10:00:00.000Z' });
    d.materials.push({ id: 'm-old-thread', name: 'خيط قديم', unit: 'roll', lowAt: null, suppliers: [], gift: true, createdAt: '2026-11-20T10:00:00.000Z' });
    d.materials.push({ id: 'm-old-ready', name: 'تيشيرت جاهز قديم', unit: 'piece', lowAt: null, suppliers: [], kind: 'ready', mode: 'stock', productId: 'tshirt', designId: 'mesh-fady', variants: wh.savedVariants(d, tee, []) });
    d.recipes = { ...(d.recipes || {}), hoodie: [{ materialId: 'm-old-tee', qty: 1, per: 'piece' }] };
  });
  const home = (await call('/api/admin/warehouse', 'GET', undefined, keeper)).json;
  const row = (id) => home.items.find((m) => m.id === id);
  assert.deepStrictEqual(['m-old-tee', 'm-old-thread', 'm-old-ready'].map((id) => [row(id).kind, row(id).kindGuessed]), [['blank', true], ['supply', true], ['blank', true]],
    'a recipe\'s item reads as a blank, another as a production supply, a ready-made piece as a blank');
  assert.ok(!row(ids.film).kindGuessed);
  assert.deepStrictEqual(wh.unsorted(db()).map((x) => [x.id, x.guess]), [['m-old-tee', 'blank'], ['m-old-thread', 'supply'], ['m-old-ready', 'blank']]);
  assert.strictEqual(db().materials.find((m) => m.id === 'm-old-tee').kind, undefined, 'the guess is never saved');
  // Sorting: for whom «يضيف ويعدّل الأصناف» is ticked (Management here); a recipe takes blanks only.
  let r = await call('/api/admin/warehouse/items/m-old-tee/kind', 'PUT', { kind: 'supply' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whKindInRecipe']);
  r = await call('/api/admin/warehouse/items/m-old-tee/kind', 'PUT', { kind: 'ready' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemKind']);
  r = await call('/api/admin/warehouse/items/m-old-ready/kind', 'PUT', { kind: 'packaging' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemProduct'], 'linked to a product: a blank only');
  r = await call('/api/admin/warehouse/items/m-old-tee/kind', 'PUT', { kind: 'blank' });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(r.json.item.kindGuessed, undefined);
  r = await call('/api/admin/warehouse/items/m-old-thread/kind', 'PUT', { kind: 'supply' });
  assert.strictEqual(r.status, 200, r.text);
  const t = db().materials.find((m) => m.id === 'm-old-thread');
  assert.deepStrictEqual([t.kind, t.gift, t.name, t.unit], ['supply', true, 'خيط قديم', 'roll'], 'nothing else changes');
  assert.match((await call('/api/admin/activity')).json.entries.find((e) => e.action === 'PUT /api/admin/warehouse/items/:id/kind').summary.ar, /نوع خيط قديم: مستلزمات إنتاج/);
  assert.deepStrictEqual(wh.unsorted(db()).map((x) => x.id), ['m-old-ready']);
  r = await call('/api/admin/warehouse/items/m-old-ready/kind', 'PUT', { kind: 'blank' });
  assert.strictEqual(r.status, 200, r.text);
  assert.deepStrictEqual(wh.unsorted(db()), [], 'all sorted: the list is gone');
  assert.ok((await call('/api/admin/warehouse')).json.items.every((m) => !m.kindGuessed));
  // An unsorted item opened on the form and saved without a kind stays unsorted (no guess saved).
  app.locals.store.mutate((d) => { d.materials.push({ id: 'm-old-bag', name: 'كيس قديم', unit: 'piece', lowAt: null, suppliers: [] }); });
  r = await call('/api/admin/warehouse/items/m-old-bag', 'PUT', { name: 'كيس قديم', unit: 'piece', note: 'x' });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(db().materials.find((m) => m.id === 'm-old-bag').kind, undefined);
  r = await call('/api/admin/warehouse/items/m-old-bag', 'PUT', { name: 'كيس قديم', unit: 'piece', kind: 'packaging' });
  assert.strictEqual(db().materials.find((m) => m.id === 'm-old-bag').kind, 'packaging');
});

test('a product\'s recipe takes blanks only: a production supply or packaging is refused', async () => {
  let r = await call('/api/admin/warehouse/items', 'POST', { name: 'مج سادة أبيض', unit: 'piece', kind: 'blank', productId: 'mug' });
  assert.strictEqual(r.status, 201, r.text);
  ids.mug = r.json.item.id;
  for (const id of [ids.film, ids.box]) {
    r = await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: ids.mug, qty: 1 }, { materialId: id, qty: 1 }] });
    assert.deepStrictEqual([r.status, r.json.code], [400, 'recipeBlanksOnly'], id);
  }
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: ids.mug, qty: 1 }] })).status, 200);
  // (The rule: a saved kind other than blank; an item not sorted yet only where a recipe already takes it.)
  const mats = [{ id: 'b', kind: 'blank' }, { id: 's', kind: 'supply' }, { id: 'p', kind: 'packaging' }, { id: 'r', kind: 'ready' }, { id: 'u' }, { id: 'v' }];
  const one = (id) => stock.cleanRecipe([{ materialId: id, qty: 1 }], { materials: mats, recipes: { tee: [{ materialId: 'u', qty: 1, per: 'piece' }] } });
  assert.deepStrictEqual(['b', 's', 'p', 'r', 'u', 'v'].map((id) => one(id).error || 'ok'), ['ok', 'recipeBlanksOnly', 'recipeBlanksOnly', 'recipeBlanksOnly', 'ok', 'recipeBlanksOnly']);
});

test('production supplies to a printer or workshop by name: spent that day on its work (5110, the house on the move); never a blank; given back into stock at its cost', async () => {
  // First counts: 10 m of film at 40, 20 boxes, 6 mugs.
  const lines = (id, counted) => (db().materials.find((m) => m.id === id).productId
    ? wh.linesOf(db(), db().materials.find((m) => m.id === id), require('../src/products').getProduct('mug')).map((l) => ({ materialId: id, variantId: l.id, counted: l.colorId === 'white' ? counted : 0 }))
    : [{ materialId: id, variantId: '', counted }]);
  let r = await call('/api/admin/warehouse/opening', 'POST', { lines: [...lines(ids.film, 10), ...lines(ids.box, 20), ...lines(ids.mug, 6)] });
  assert.strictEqual(r.status, 200, r.text);
  assert.strictEqual(shelf(ids.film), 10);
  // Where it goes: a printer or workshop named, or our packing; each kind its own; a blank never in bulk.
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'printing', lines: [{ materialId: ids.film, variantId: '', qty: 1 }] }, keeper);
  assert.strictEqual(r.json.code, 'whBulkTo', 'no printing room');
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'house', lines: [{ materialId: ids.film, variantId: '', qty: 1 }] }, keeper);
  assert.strictEqual(r.json.code, 'whBulkHouse');
  const vid = wh.linesOf(db(), db().materials.find((m) => m.id === ids.mug), require('../src/products').getProduct('mug')).find((l) => l.colorId === 'white').id;
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'house', houseId: house, lines: [{ materialId: ids.mug, variantId: vid, qty: 1 }] }, keeper);
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whBulkBlank']);
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'house', houseId: house, lines: [{ materialId: ids.box, variantId: '', qty: 1 }] }, keeper);
  assert.strictEqual(r.json.code, 'whBulkSupplyOnly');
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: [{ materialId: ids.film, variantId: '', qty: 1 }] }, keeper);
  assert.strictEqual(r.json.code, 'whBulkPackOnly');
  // 4 m of film to مطبعة القاهرة.
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'house', houseId: house, lines: [{ materialId: ids.film, variantId: '', qty: 4 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const note = r.json.note;
  const party = (await call('/api/admin/parties')).json.parties.find((p) => p.kind === 'house');
  assert.deepStrictEqual([note.no, note.to, note.partyId], ['BLK-0001', 'house', party.id]);
  const mv = db().stockMoves.find((x) => x.noteId === note.id);
  assert.deepStrictEqual([mv.kind, mv.qty, mv.cost, mv.partyId, mv.houseId, mv.bulk], ['use', 4, 160, party.id, house, 'house']);
  // (The books post it on its kind's accounts: Dr 5110 «مستلزمات إنتاج مستخدمة» / Cr 1330, named after the house.)
  ledger._clearCache();
  const out1 = ledger.build(db()).entries.find((e) => e.id === `sm-${mv.id}`);
  assert.deepStrictEqual(out1.lines.map((l) => [l.account, l.debit || 0, l.credit || 0]), [[kinds.USED_ACCOUNT.supply, 160, 0], [kinds.STOCK_ACCOUNT.supply, 0, 160]]);
  assert.match(out1.memo.ar, /مطبعة القاهرة/);
  assert.strictEqual(shelf(ids.film), 6, 'spent that day: it left our stock');
  assert.match((await call('/api/admin/activity')).json.entries.find((e) => e.action === 'POST /api/admin/warehouse/bulk').summary.ar, /صرف مستلزمات إنتاج BLK-0001 لـمطبعة القاهرة/);
  // The page: the houses, and what each holds of our supplies.
  let out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(out.bulkTo, ['house', 'packing']);
  assert.ok(out.houses.some((x) => x.id === party.id));
  assert.deepStrictEqual(out.suppliesOut, [{ partyId: party.id, materialId: ids.film, variantId: '', qty: 4 }]);
  // Packaging for our packing: its own account (5150).
  r = await call('/api/admin/warehouse/bulk', 'POST', { to: 'packing', lines: [{ materialId: ids.box, variantId: '', qty: 3 }] }, keeper);
  assert.strictEqual(r.status, 201, r.text);
  const pmv = db().stockMoves.find((x) => x.noteId === r.json.note.id);
  // (The books pick it by its kind, src/ledger.js D-73: the move names no account of its own.)
  assert.deepStrictEqual([pmv.kind, pmv.qty, pmv.bulk, pmv.account], ['use', 3, 'packing', undefined]);
  assert.deepStrictEqual([ledger.usedAccountOf(db(), ids.box), ledger.stockAccountOf(db(), ids.box)], [kinds.USED_ACCOUNT.packaging, kinds.STOCK_ACCOUNT.packaging]);
  assert.strictEqual(kinds.USED_ACCOUNT.packaging, '5150');
  // Given back: only production supplies, never more than the house holds from us; back at the cost it went out at.
  r = await call('/api/admin/warehouse/bulk/back', 'POST', { houseId: house, lines: [{ materialId: ids.film, variantId: '', qty: 5 }] });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whBulkBackTooMany']);
  r = await call('/api/admin/warehouse/bulk/back', 'POST', { houseId: house, lines: [{ materialId: ids.box, variantId: '', qty: 1 }] });
  assert.strictEqual(r.json.code, 'whBulkSupplyOnly');
  r = await call('/api/admin/warehouse/bulk/back', 'POST', { houseId: house, lines: [{ materialId: ids.film, variantId: '', qty: 1.5 }] });
  assert.strictEqual(r.status, 201, r.text);
  const back = r.json.note;
  assert.deepStrictEqual([back.no, back.back, back.partyId], ['BLK-0003', true, party.id]);
  const lot = db().stockLots.find((l) => l.noteId === back.id);
  assert.deepStrictEqual([lot.source, lot.qty, lot.unitCost, lot.fromMove, lot.partyId], ['houseBack', 1.5, 40, mv.id, party.id]);
  assert.strictEqual(shelf(ids.film), 7.5);
  out = (await call('/api/admin/warehouse/out', 'GET', undefined, keeper)).json;
  assert.deepStrictEqual(out.suppliesOut.map((x) => x.qty), [2.5], 'what they still hold');
  assert.ok(out.notes.some((n) => n.id === back.id && n.back));
  // The books: the hand-out on its used account, the return back off it; 1300 still equals the stock's value.
  ledger._clearCache();
  const entries = ledger.build(db()).entries;
  const ret = entries.find((e) => e.id === `whb-${lot.id}`);
  const used = ledger.FIXED_CODES.has('5110') ? '5110' : '5100';
  assert.deepStrictEqual(ret.lines.map((l) => [l.account, l.debit || 0, l.credit || 0]).sort(), [[ledger.FIXED_CODES.has('1330') ? '1330' : '1300', 60, 0], [used, 0, 60]].sort());
  const b = books();
  assert.strictEqual(b.b1300, b.value);
});

test('a hand-over slip is for blanks going with a job: a production supply is refused, pointing to «صرف مستلزمات إنتاج»', () => {
  const whHouse = require('../src/wh-house');
  const d = db();
  const r = whHouse.cleanHandover(d, { houseId: house, lines: [{ materialId: ids.film, variantId: '', qty: 1 }] }, { parties: [{ id: 'h-x', houseId: house, kind: 'house', name: 'x' }], productOf: () => null });
  assert.deepStrictEqual(r, { error: 'whHandoverSupply', params: { name: 'فيلم DTF ٦٠ سم' } });
  assert.match(require('../src/i18n').MESSAGES.whHandoverSupply.ar, /صرف مستلزمات إنتاج/);
});

test('the older stock screen too: a new item with no kind is refused; a kind a recipe can\'t take is refused on a change; the activity says «صنف»', async () => {
  let r = await call('/api/admin/materials', 'POST', { name: 'خيط تطريز أحمر', unit: 'piece' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whItemKind']);
  r = await call('/api/admin/materials', 'POST', { name: 'خيط تطريز أحمر', unit: 'piece', kind: 'supply' });
  assert.strictEqual(r.status, 201, r.text);
  const entry = (await call('/api/admin/activity')).json.entries.find((e) => e.action === 'POST /api/admin/materials');
  assert.deepStrictEqual([entry.summary.ar, entry.summary.en], ['صنف جديد: خيط تطريز أحمر', 'New stock item: خيط تطريز أحمر']);
  // A blank a product's recipe takes can't be made a production supply here either.
  const blank = await call('/api/admin/materials', 'POST', { name: 'مج سادة ١١ أونص', unit: 'piece', kind: 'blank' });
  assert.strictEqual(blank.status, 201, blank.text);
  assert.strictEqual((await call('/api/admin/recipes/mug', 'PUT', { recipe: [{ materialId: blank.json.id, qty: 1 }] })).status, 200);
  r = await call(`/api/admin/materials/${blank.json.id}`, 'PUT', { name: 'مج سادة ١١ أونص', unit: 'piece', kind: 'supply' });
  assert.deepStrictEqual([r.status, r.json.code], [400, 'whKindInRecipe']);
  assert.strictEqual(db().materials.find((m) => m.id === blank.json.id).kind, 'blank');
});
