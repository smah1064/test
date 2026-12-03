'use strict';

// «المخزن» stage 1, stock items (src/warehouse.js; docs/warehouse/how-it-works.md §3): the kind, the supply mode (on the
// item, and per size × colour when Management sets one), a blank's sizes × colours from its product with their product
// codes, the warning level per line, what an item shows (on the shelf, at workshops, available, low), the old
// materials read as one line «بنخزّنه», and the roles' ticks (src/roles.js WH_TICKS, Operations cover).
const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const wh = require('../src/warehouse');
const skus = require('../src/sku');
const roles = require('../src/roles');

const TEE = { id: 'tee', name: { en: 'Classic T-Shirt', ar: 'تيشيرت' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' }, hex: '#fff' }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'S', label: { en: 'S', ar: 'S' } }, { id: 'M', label: { en: 'M', ar: 'M' } }] };
const MUG = { id: 'mug', name: { en: 'Mug', ar: 'مج' }, colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }], sizes: [] };
const OFF = { id: 'off', status: 'removed', name: { en: 'Old', ar: 'قديم' }, colors: [], sizes: [] };
const products = [TEE, MUG, OFF];
const parties = [{ id: 's1', kind: 'supplier', name: 'مصنع الأمل' }, { id: 'h-nour', kind: 'house', name: 'مطبعة النور' }, { id: 'h-old', kind: 'house', name: 'قديمة', gone: true }];
const shop = (extra = {}) => { const db = { materials: [], ...extra }; skus.ensure(db, products); return db; };
const at = (d) => `${d}T10:00:00.000Z`;

test('a blank\'s sizes × colours are its product\'s colours × sizes, each with its product code; a product with no sizes has one size part', () => {
  const db = shop();
  const g = wh.gridOf(db, TEE);
  assert.deepStrictEqual(g.map((x) => [x.id, x.code]), [['white|S', '1001-01-01'], ['white|M', '1001-01-02'], ['black|S', '1001-02-01'], ['black|M', '1001-02-02']]);
  assert.deepStrictEqual([g[0].color, g[0].hex, g[0].size], [{ en: 'White', ar: 'أبيض' }, '#fff', { en: 'S', ar: 'S' }]);
  assert.deepStrictEqual(wh.gridOf(db, MUG).map((x) => [x.id, x.code]), [['white|-', '1002-01-01']]);
});

test('an old material reads as one line «بنخزّنه» with its own warning level; its kind is a blank when a recipe uses it', () => {
  const db = shop({ materials: [{ id: 'm1', name: 'Mug blank', unit: 'piece', lowAt: 4, suppliers: [] }, { id: 'm2', name: 'Film', unit: 'meter', lowAt: null, suppliers: [] }], recipes: { mug: [{ materialId: 'm1', qty: 1, per: 'piece' }] } });
  stock.addLot(db, { materialId: 'm1', qty: 3, unitCost: 50, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'l1' });
  const r = wh.itemRow(db, db.materials[0], null);
  assert.deepStrictEqual([r.kind, r.mode, r.byVariant, r.lines.length, r.lines[0].id, r.lines[0].mode, r.lines[0].lowAt], ['blank', 'stock', false, 1, '', 'stock', 4]);
  assert.deepStrictEqual([r.shelf, r.available, r.atWorkshops, r.stockValue, r.low, r.lowLines], [3, 3, 0, 150, true, 1]);
  assert.strictEqual(wh.kindOf(db, db.materials[1]), 'supply');
});

test('a stock item as the screen shows it: per size × colour on the shelf, at workshops, available, low; what is not split yet shows as its own line', () => {
  const db = shop();
  const { item } = wh.cleanItem(db, { name: 'Tee blank', unit: 'piece', lowAt: 2, kind: 'blank', productId: 'tee', suppliers: [{ partyId: 's1', price: 100 }], variants: [{ id: 'black|M', lowAt: 5 }] }, { parties, products });
  db.materials.push({ id: 'm-tee', ...item });
  stock.addLot(db, { materialId: 'm-tee', qty: 4, unitCost: 90, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'a' });
  stock.addLot(db, { materialId: 'm-tee', qty: 6, unitCost: 90, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'b', variantId: 'black|M' });
  stock.transfer(db, { materialId: 'm-tee', qty: 2, from: { variantId: 'black|M' }, to: { variantId: 'black|M', placeId: 'h-nour' }, date: '2026-12-03', at: at('2026-12-03'), id: 't' });
  const r = wh.itemRow(db, db.materials[0], TEE, { reserved: { 'black|M': 1 } });
  const bm = r.lines.find((l) => l.id === 'black|M');
  assert.deepStrictEqual([bm.code, bm.shelf, bm.atWorkshops, bm.byPlace, bm.reserved, bm.available, bm.lowAt, bm.low], ['1001-02-02', 4, 2, { 'h-nour': 2 }, 1, 3, 5, true]);
  const ws = r.lines.find((l) => l.id === 'white|S');
  assert.deepStrictEqual([ws.shelf, ws.lowAt, ws.low], [0, 2, true], 'the item\'s warning level where the line has none');
  const rest = r.lines.find((l) => l.unsplit);
  assert.deepStrictEqual([rest.id, rest.shelf], ['', 4], 'the 4 counted before the item had sizes × colours');
  assert.deepStrictEqual([r.shelf, r.atWorkshops, r.reserved, r.available, r.stockValue], [8, 2, 1, 7, 900]);
  assert.strictEqual(r.productCode, 1001);
  // «بيتشترى مع الطلب» and «الورشة بتوفّره» are never «قرب يخلص»: they are not kept on the shelf.
  db.materials[0].variants = db.materials[0].variants.map((v) => (v.id === 'white|S' ? { ...v, mode: 'perOrder' } : v));
  assert.strictEqual(wh.itemRow(db, db.materials[0], TEE).lines.find((l) => l.id === 'white|S').low, false);
});

test('saving a stock item: kind, mode, a product only for blanks, each size × colour\'s own mode and warning level', () => {
  const db = shop();
  const ok = (b, o = {}) => wh.cleanItem(db, { name: 'X', unit: 'piece', ...b }, { parties, products, ...o });
  assert.strictEqual(ok({ kind: 'nope' }).error, 'whItemKind');
  assert.strictEqual(ok({ kind: 'blank', mode: 'later' }).error, 'whItemMode');
  assert.strictEqual(ok({ kind: 'blank', productId: 'nope' }).error, 'whItemProduct');
  assert.strictEqual(ok({ kind: 'blank', productId: 'off' }).error, 'whItemProduct', 'a product taken off sale');
  assert.strictEqual(ok({ kind: 'packaging', productId: 'tee' }).error, 'whItemProduct', 'a carton is not sized');
  assert.strictEqual(ok({ kind: 'blank', productId: 'tee', variants: [{ id: 'red|S' }] }).error, 'whVariant');
  assert.strictEqual(ok({ kind: 'blank', productId: 'tee', variants: [{ id: 'white|S' }, { id: 'white|S' }] }).error, 'whVariant');
  assert.strictEqual(ok({ kind: 'blank', productId: 'tee', variants: [{ id: 'white|S', mode: 'x' }] }).error, 'whItemMode');
  assert.strictEqual(ok({ kind: 'blank', productId: 'tee', variants: [{ id: 'white|S', lowAt: -1 }] }).error, 'badQty');
  assert.strictEqual(ok({ kind: 'supply', name: '' }).error, 'materialName', 'the material\'s own checks first');
  const { item } = ok({ kind: 'blank', mode: 'stock', productId: 'tee', variants: [{ id: 'white|S', mode: 'house' }, { id: 'black|M', mode: 'stock', lowAt: '٣' }] });
  assert.deepStrictEqual(item.variants, [
    { id: 'white|S', colorId: 'white', sizeId: 'S', mode: 'house' }, { id: 'white|M', colorId: 'white', sizeId: 'M' },
    { id: 'black|S', colorId: 'black', sizeId: 'S' }, { id: 'black|M', colorId: 'black', sizeId: 'M', lowAt: 3 },
  ], 'the whole grid saved; a mode kept only where it differs from the item\'s');
  assert.ok(!('designId' in item));
  // (W-95, the owner's change of 3 Dec 2026: three kinds; no ready-made pieces in stock, and a kind is always named.)
  assert.strictEqual(ok({ kind: 'ready', productId: 'tee', designId: 'd-42' }).error, 'whItemKind');
  assert.strictEqual(ok({}).error, 'whItemKind', 'a new item names its kind');
  const roll = ok({ kind: 'supply', unit: 'roll' }).item;
  assert.deepStrictEqual([roll.kind, roll.mode, 'variants' in roll, 'productId' in roll], ['supply', 'stock', false, false]);
  // Changing an item: what isn't sent stays (its kind, mode, product and sizes × colours).
  const cur = { id: 'm', ...item };
  const again = wh.cleanItem(db, { name: 'X2', unit: 'piece', suppliers: [] }, { parties, products, cur }).item;
  assert.deepStrictEqual([again.kind, again.mode, again.productId, again.variants], [item.kind, item.mode, 'tee', item.variants]);
  assert.notStrictEqual(wh.modesOf(cur), wh.modesOf({ ...cur, mode: 'perOrder' }));
  assert.strictEqual(wh.modesOf(cur), wh.modesOf({ ...cur, variants: cur.variants.map((v) => ({ ...v, lowAt: 9 })) }), 'a warning level is not a mode');
});

test('relinking an item to another product is refused only while it holds stock per size × colour', () => {
  const db = shop();
  const { item } = wh.cleanItem(db, { name: 'Tee', unit: 'piece', kind: 'blank', productId: 'tee' }, { parties, products });
  const cur = { id: 'm', ...item };
  db.materials.push(cur);
  const mug = { ...item, productId: 'mug' };
  stock.addLot(db, { materialId: 'm', qty: 2, unitCost: 1, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'a' });
  assert.strictEqual(wh.relinkBlocked(db, cur, mug), false, 'unsplit stock moves with it');
  stock.addLot(db, { materialId: 'm', qty: 2, unitCost: 1, date: '2026-12-02', source: 'count', at: at('2026-12-02'), id: 'b', variantId: 'white|S' });
  assert.strictEqual(wh.relinkBlocked(db, cur, mug), true);
  assert.strictEqual(wh.relinkBlocked(db, cur, { ...item }), false, 'same product');
});

test('places: our warehouse and every printer & workshop (not one deleted since)', () => {
  assert.deepStrictEqual(wh.placesOf({}, parties).map((p) => [p.id, p.kind, p.name.ar]), [['main', 'main', 'مخزننا'], ['h-nour', 'house', 'مطبعة النور']]);
});

test('the storekeeper\'s ticks (W-14): where they start, Management\'s saved ticks replace them, flags are not permissions; Operations cover (W-15)', () => {
  const start = roles.permsOf(['warehouse']);
  for (const p of ['wh', 'wh.count', 'wh.waste', 'wh.qty', 'wh.receive', 'wh.receiveEarly', 'wh.issue', 'wh.bulk', 'wh.workshop', 'wh.returns', 'wh.labels', 'wh.countNeedsOk', 'wh.wasteNeedsOk']) assert.ok(start.has(p), p);
  for (const p of ['wh.prices', 'wh.items', 'wh.mode', 'orders.amounts', 'stock', 'payables']) assert.ok(!start.has(p), p);
  assert.deepStrictEqual(roles.WH_TICKS.map((t) => [t.id, t.start]), [['wh.qty', true], ['wh.prices', false], ['wh.receive', true], ['wh.receiveEarly', true], ['wh.issue', true], ['wh.bulk', true], ['wh.workshop', true], ['wh.returns', true], ['wh.items', false], ['wh.mode', false], ['wh.labels', true], ['wh.countNeedsOk', true], ['wh.wasteNeedsOk', true]], 'plan §3.6, in its order');
  const ticked = roles.permsOf(['warehouse'], { rolePerms: { warehouse: ['wh.prices', 'wh.items', 'nonsense'] } });
  assert.deepStrictEqual([...ticked].sort(), ['wh', 'wh.count', 'wh.items', 'wh.prices', 'wh.waste'], 'only known ticks, and the base');
  assert.deepStrictEqual([...roles.permsOf(['warehouse'], { rolePerms: { warehouse: [] } })].sort(), ['wh', 'wh.count', 'wh.waste'], 'everything unticked');
  // Flags are never permissions anyone else holds (Management's own changes never wait).
  assert.ok(!roles.PERMS.includes('wh.countNeedsOk') && !roles.permsOf(['owner']).has('wh.countNeedsOk'));
  // Operations: issuing only when Management ticks the person; nothing else can be added that way, nor to another role.
  assert.ok(!roles.permsOf(['operations']).has('wh.issue'));
  assert.ok(roles.permsOf(['operations'], { extraPerms: ['wh.issue'] }).has('wh.issue'));
  assert.ok(!roles.permsOf(['operations'], { extraPerms: ['wh.prices', 'approvals'] }).has('wh.prices'));
  assert.ok(!roles.permsOf(['finance'], { extraPerms: ['wh.issue'] }).has('wh.issue'));
  assert.deepStrictEqual(roles.rolePermsOf('warehouse', { warehouse: ['wh.qty'] }), ['wh', 'wh.count', 'wh.waste', 'wh.qty']);
  assert.deepStrictEqual(roles.permCtx({ rolePerms: { warehouse: [] } }, { extraPerms: ['wh.issue'] }), { rolePerms: { warehouse: [] }, extraPerms: ['wh.issue'] });
  // Finance keeps the prices and the stock value (W-19); Operations sees quantities, never prices.
  const fin = roles.permsOf(['finance']);
  const ops = roles.permsOf(['operations']);
  assert.ok(['wh', 'wh.qty', 'wh.prices', 'wh.items', 'wh.mode', 'wh.count', 'wh.waste'].every((p) => fin.has(p)));
  assert.ok(['wh', 'wh.qty', 'wh.count', 'wh.waste'].every((p) => ops.has(p)) && !ops.has('wh.prices'));
  assert.deepStrictEqual(roles.ROLE_NAMES.warehouse, { en: 'Warehouse', ar: 'المخزن' });
  assert.deepStrictEqual(roles.cleanRoles(['warehouse', 'operations']), ['operations', 'warehouse']);
});
