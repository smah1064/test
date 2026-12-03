'use strict';

// «المخزن» → «الأصناف» (public/js/admin-warehouse-items.js; picture wh-2) and the storekeeper's ticks in «الفريق
// والصلاحيات» (public/js/admin-staff.js; picture wh-8): the pure helpers without a page. The search (Arabic folded, codes),
// the chips (archived items only in their own), the numbers (available over the lines we stock; «to buy» for lines bought
// per order), the grid and the lines said in words as the picture says them, a note's pieces (a count blind unless the
// server sent its difference), the requests the forms send (checked against the server's own cleanItem), the supply
// modes changed per size × colour; every word in both languages; the styles stay inside «المخزن».
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const SRC = read('js/admin-warehouse-items.js');
const STAFF = read('js/admin-staff.js');
const window = {};
vm.runInNewContext(SRC, { window, Intl, Math, JSON, Number, String, Object, Array, Set, Map });
const H = window.AdminWarehouseItems.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of fs.readdirSync(path.join(PUB, 'js')).filter((x) => /^i18n-admin-(warehouse(-[a-z0-9-]+)?|roles)\.js$/.test(x))) vm.runInNewContext(read(`js/${f}`), { window: w });
  return w.POD_STRINGS;
})();
const MINE = (() => { const w = { POD_STRINGS: {} }; vm.runInNewContext(read('js/i18n-admin-warehouse-items.js'), { window: w }); return w.POD_STRINGS; })();
const tFor = (lang) => (k, p = {}) => { const v = WORDS[k]; assert.ok(v, `${k} has words`); return v[lang === 'ar' ? 1 : 0].replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? p[x] : m)); };
const wordsFor = (lang) => ({ t: tFor(lang), tr: (v) => (v && typeof v === 'object' ? v[lang] || v.en : v || ''), num: String, list: (a) => new Intl.ListFormat(lang === 'ar' ? 'ar-EG' : 'en', { type: 'conjunction' }).format(a), sep: lang === 'ar' ? '؛ ' : ' · ' });
const { qtyOf } = (() => { const w = {}; vm.runInNewContext(read('js/admin-warehouse.js'), { window: w, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent }); return w.AdminWarehouse.helpers; })();

// The picture's T-shirt (docs/warehouse/mockup/pages.js TEE): [shelf, reserved] per size; null = bought per order.
const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
const COLORS = { white: ['أبيض', '#ffffff'], black: ['أسود', '#20232b'], navy: ['كحلي', '#1f2f5c'], red: ['أحمر', '#c8282d'] };
const TEE = {
  white: [[12, 0], [30, 4], [28, 6], [15, 2], [6, 0], null],
  black: [[10, 1], [26, 5], [4, 3], [12, 0], [0, 2], null],
  navy: [[8, 0], [14, 2], [12, 0], [9, 1], [3, 0], null],
  red: [null, null, null, null, null, null],
};
function tee() {
  const lines = [];
  for (const [c, vals] of Object.entries(TEE)) {
    vals.forEach((v, i) => {
      const z = SIZES[i];
      const shelf = v ? v[0] : 0;
      const reserved = v ? v[1] : (c === 'red' && z === 'M' ? 1 : 0);
      const mode = v ? 'stock' : 'perOrder';
      lines.push({ id: `${c}|${z}`, colorId: c, sizeId: z, code: `1001-0${Object.keys(TEE).indexOf(c) + 1}-0${i + 1}`, color: { en: c[0].toUpperCase() + c.slice(1), ar: COLORS[c][0] }, hex: COLORS[c][1], size: { en: z, ar: z }, mode, ...(v ? {} : { ownMode: true }), lowAt: 5, shelf, reserved, available: shelf - reserved, atWorkshops: c === 'white' && (z === 'M' || z === 'L') ? 10 : 0, onTheWay: 0, low: mode === 'stock' && shelf - reserved <= 5 });
    });
  }
  return { id: 'm-tee', name: 'تيشيرت قطن سادة (كلاسيك)', unit: 'piece', kind: 'blank', mode: 'stock', lowAt: 5, productId: 'tshirt', productName: { en: 'Classic T-Shirt', ar: 'تيشيرت كلاسيك' }, productCode: 1001, byVariant: true, lines, opened: true };
}
const one = (o) => ({ id: o.id, name: o.name, unit: o.unit || 'piece', kind: o.kind, mode: o.mode || 'stock', byVariant: false, low: Boolean(o.low), archived: o.archived, ...(o.kindGuessed ? { kindGuessed: true } : {}), lines: [{ id: '', colorId: '', sizeId: '', code: '', mode: o.mode || 'stock', lowAt: o.lowAt == null ? null : o.lowAt, shelf: o.shelf || 0, reserved: o.reserved || 0, available: (o.shelf || 0) - (o.reserved || 0), atWorkshops: 0, onTheWay: 0, low: Boolean(o.low) }] });

test('loads without a page: the helpers, and no register without «المخزن»', () => {
  assert.strictEqual(typeof H.itemBody, 'function');
  // (W-95, the owner's change of 3 Dec 2026: three kinds, no ready-made pieces in stock.)
  assert.deepStrictEqual(plain(H.KINDS), ['blank', 'supply', 'packaging']);
  assert.match(SRC, /window\.AdminWarehouse\.register\('items'/);
});

test('the search: the name with Arabic letters folded, the product\'s name, its code or a line\'s code, in any digits', () => {
  const m = tee();
  for (const q of ['تيشيرت', 'تي شيرت كلاسيك'.replace(' ', ''), 'قطن سادة', 'Classic', '1001', '1001-02-03', '١٠٠١', '  كلاسيك  ']) assert.ok(H.matches(m, q), q);
  assert.ok(H.matches({ name: 'كرتونة صغيرة', lines: [] }, 'كرتونه'), 'ة and ه');
  assert.ok(H.matches({ name: 'أكريليك سادة', lines: [] }, 'اكريليك'), 'أ and ا');
  assert.ok(!H.matches(m, 'مج'), 'not every word');
  assert.ok(H.matches(m, ''), 'nothing typed: all');
  assert.strictEqual(H.fold(' مُجّ  أبيض '), 'مج ابيض');
  // The item's own code and where it sits (W-68).
  const film = { name: 'فيلم DTF رول ٦٠ سم', code: 'S-DTF-60', location: 'B2', lines: [] };
  assert.ok(H.matches(film, 's-dtf') && H.matches(film, 'B2') && !H.matches(film, 'A1'));
});

test('the chips: each kind, running low, bought per order; archived items only behind their own chip; the picture\'s order of kinds', () => {
  const items = [
    one({ id: 'film', name: 'فيلم DTF', kind: 'supply', unit: 'roll', shelf: 3, lowAt: 4, low: true }),
    tee(),
    one({ id: 'bag', name: 'كيس هدايا', kind: 'packaging', shelf: 180 }),
    one({ id: 'hood', name: 'هودي سادة', kind: 'blank', mode: 'perOrder' }),
    one({ id: 'old', name: 'خامة قديمة', kind: 'supply', archived: true }),
    // (Saved as a ready-made piece before W-95: the server reads it as a blank not sorted yet.)
    one({ id: 'mug', name: 'مج مطبوع', kind: 'blank', kindGuessed: true, shelf: 4 }),
  ];
  items[1].low = true;
  assert.deepStrictEqual(plain(H.chipCounts(items)), { all: 5, blank: 3, supply: 1, packaging: 1, ready: 0, low: 2, perOrder: 2, archived: 1 });
  // (W-95: a made piece a customer returned and Management kept: «منتجات جاهزة (مرتجعة)», after the three kinds.)
  const kept = one({ id: 'rt', name: 'تيشيرت (مرتجع POD-1)', kind: 'ready', shelf: 1 });
  assert.deepStrictEqual(H.listOf([kept, ...items]).map((i) => i.id), ['m-tee', 'hood', 'mug', 'film', 'bag', 'rt']);
  assert.deepStrictEqual(H.listOf([kept, ...items], { chip: 'ready' }).map((i) => i.id), ['rt']);
  assert.deepStrictEqual(H.listOf(items).map((i) => i.id), ['m-tee', 'hood', 'mug', 'film', 'bag'], 'blanks, production supplies, packaging; archived left out');
  // (W-95: «صنّف الأصناف دي»: the items with no kind saved, archived ones too.)
  assert.deepStrictEqual(H.unsortedOf([...items, one({ id: 'x', kind: 'supply', kindGuessed: true, archived: true })]).map((i) => i.id), ['mug', 'x']);
  assert.deepStrictEqual(H.unsortedOf(items.filter((i) => !i.kindGuessed)), [], 'all sorted: the list is gone');
  assert.deepStrictEqual(H.listOf(items, { chip: 'archived' }).map((i) => i.id), ['old']);
  assert.deepStrictEqual(H.listOf(items, { chip: 'low' }).map((i) => i.id), ['m-tee', 'film']);
  assert.deepStrictEqual(H.listOf(items, { q: 'سادة' }).map((i) => i.id), ['m-tee', 'hood']);
});

test('the numbers: available over the lines we stock (the picture: 189 shelf, 26 reserved, 163 available, 20 at workshops); «to buy» for lines bought per order', () => {
  const tt = H.totals(tee());
  assert.deepStrictEqual([tt.shelf, tt.reserved, tt.available, tt.atWorkshops, tt.need, tt.lowLines, tt.stocked, tt.qty], [189, 26, 163, 20, 1, 3, true, true]);
  const hood = one({ id: 'hood', kind: 'blank', mode: 'perOrder', reserved: 2 });
  assert.deepStrictEqual([H.totals(hood).stocked, H.totals(hood).need], [false, 2]);
  // Without «يشوف الكميات» the server leaves the numbers out.
  const blind = tee();
  for (const l of blind.lines) for (const k of ['shelf', 'reserved', 'available', 'atWorkshops', 'onTheWay', 'low', 'lowAt']) delete l[k];
  assert.strictEqual(H.totals(blind).qty, false);
  assert.ok(H.allIn(hood, 'perOrder') && !H.allIn(tee(), 'perOrder'));
});

test('the grid: colours as rows and sizes as columns in the product\'s order; a missing size is empty; old stock not split yet is not a cell', () => {
  const m = tee();
  m.lines.push({ id: '', unsplit: true, mode: 'stock', shelf: 4 });
  m.lines.splice(m.lines.findIndex((l) => l.id === 'navy|3XL'), 1);
  const g = H.gridOf(m.lines);
  assert.deepStrictEqual(plain(g.colors.map((c) => c.id)), ['white', 'black', 'navy', 'red']);
  assert.deepStrictEqual(plain(g.sizes.map((z) => z.id)), SIZES);
  assert.strictEqual(g.cell('black', 'L').available, 1);
  assert.strictEqual(g.cell('navy', '3XL'), null);
});

test('the lines said as the picture says them: «أبيض وأسود وكحلي، من S لـ 2XL» and «الأحمر كل المقاسات؛ 3XL كل الألوان»', () => {
  const m = tee();
  const ids = (mode) => m.lines.filter((l) => l.mode === mode).map((l) => l.id);
  const stock = H.groupLines(ids('stock'), m.lines);
  assert.deepStrictEqual(plain(stock), { all: false, colors: [], sizes: [], run: false, block: { colors: ['white', 'black', 'navy'], sizes: ['S', 'M', 'L', 'XL', '2XL'], range: true }, rest: [] });
  const per = H.groupLines(ids('perOrder'), m.lines);
  assert.deepStrictEqual(plain(per), { all: false, colors: ['red'], sizes: ['3XL'], run: false, block: null, rest: [] });
  assert.strictEqual(H.sayGroups(stock, m.lines, wordsFor('ar')), 'أبيض وأسود وكحلي، من S لـ 2XL');
  assert.strictEqual(H.sayGroups(per, m.lines, wordsFor('ar')), 'أحمر كل المقاسات؛ 3XL كل الألوان');
  assert.strictEqual(H.sayGroups(stock, m.lines, wordsFor('en')), 'White, Black, and Navy, S to 2XL');
  assert.strictEqual(H.sayGroups(per, m.lines, wordsFor('en')), 'Red in every size · 3XL in every colour');
  assert.strictEqual(H.sayGroups(H.groupLines(m.lines.map((l) => l.id), m.lines), m.lines, wordsFor('ar')), 'كل المقاسات والألوان');
  // Two sizes not next to each other: named, not a range; a few odd lines: each named.
  assert.strictEqual(H.sayGroups(H.groupLines(['white|S', 'white|L', 'black|S', 'black|L'], m.lines), m.lines, wordsFor('en')), 'White and Black, S and L');
  assert.strictEqual(H.sayGroups(H.groupLines(['white|S', 'black|L'], m.lines), m.lines, wordsFor('ar')), 'أبيض S وأسود L');
  // Whole sizes next to each other: a range; apart: named.
  const run = H.groupLines(m.lines.filter((l) => l.sizeId !== '3XL').map((l) => l.id), m.lines);
  assert.strictEqual(H.sayGroups(run, m.lines, wordsFor('ar')), 'من S لـ 2XL كل الألوان');
  assert.strictEqual(H.sayGroups(run, m.lines, wordsFor('en')), 'S to 2XL in every colour');
  assert.strictEqual(H.sayGroups(H.groupLines(m.lines.filter((l) => ['S', 'L'].includes(l.sizeId)).map((l) => l.id), m.lines), m.lines, wordsFor('en')), 'S and L in every colour');
  assert.deepStrictEqual(['1', '2', 'few', 'few', 'many'], [1, 2, 3, 10, 11].map(H.countForm));
});

test('a note\'s pieces of this item: out in red, in green, to and from a workshop in blue; a count blind unless the server sent its difference', () => {
  const lines = [{ materialId: 'm-tee', variantId: 'black|M', qty: 2 }, { materialId: 'other', variantId: '', qty: 9 }];
  assert.deepStrictEqual(plain(H.noteMove({ type: 'issue', lines }, 'm-tee')), { sign: '−', qty: 2, cls: 'red' });
  assert.deepStrictEqual(plain(H.noteMove({ type: 'receipt', lines: [{ materialId: 'm-tee', qty: 120 }] }, 'm-tee')), { sign: '+', qty: 120, cls: 'green' });
  assert.deepStrictEqual(plain(H.noteMove({ type: 'handover', lines: [{ materialId: 'm-tee', qty: 10 }, { materialId: 'm-tee', qty: 10 }] }, 'm-tee')), { sign: '−', qty: 20, cls: 'blue' });
  assert.deepStrictEqual(plain(H.noteMove({ type: 'back', lines: [{ materialId: 'm-tee', good: 17, spoiled: 2, missing: 1, unused: 0 }] }, 'm-tee')), { sign: '+', qty: 20, cls: 'blue' });
  // Blind: the storekeeper's answer has no difference; Management's has it.
  assert.deepStrictEqual(plain(H.noteMove({ type: 'count', lines: [{ materialId: 'm-tee', variantId: 'black|L', counted: 2 }] }, 'm-tee')), { sign: '±', qty: null, cls: '' });
  assert.deepStrictEqual(plain(H.noteMove({ type: 'count', lines: [{ materialId: 'm-tee', diff: -2 }, { materialId: 'm-tee', diff: 0 }] }, 'm-tee')), { sign: '−', qty: 2, cls: '' });
  assert.deepStrictEqual(plain(H.noteMove({ type: 'count', opening: true, lines: [{ materialId: 'm-tee', diff: 0 }] }, 'm-tee')), { sign: '±', qty: 0, cls: '' });
  // Without «يشوف الكميات»: no number.
  assert.strictEqual(H.noteMove({ type: 'issue', lines: [{ materialId: 'm-tee', variantId: 'black|M' }] }, 'm-tee').qty, null);
});

test('the item\'s request: every field the server takes, as the person may send it; checked against src/warehouse.js cleanItem', () => {
  const wh = require('../src/warehouse');
  const product = { id: 'tshirt', status: 'active', colors: [{ id: 'white', name: { en: 'White', ar: 'أبيض' } }, { id: 'black', name: { en: 'Black', ar: 'أسود' } }], sizes: [{ id: 'S', label: 'S' }, { id: 'M', label: 'M' }] };
  const parties = [{ id: 's1', kind: 'supplier' }, { id: 's2', kind: 'supplier' }];
  const ok = (body, cur = null) => { const r = wh.cleanItem({ materials: [], recipes: {} }, body, { parties, products: [product], cur }); assert.ok(!r.error, `${r.error}: ${JSON.stringify(body)}`); return r.item; };
  const all = { mode: true, prices: true, qty: true };
  const v = { name: '  تيشيرت   قطن ', kind: 'blank', unit: 'piece', lowAt: '٥', productId: 'tshirt', designId: 'x', mode: 'stock', code: ' tee-01 ', location: ' A1  ', note: ' بيتصرف بالقطعة ', gift: true, archived: true, suppliers: [{ partyId: 's1', price: '٩٥٫٥' }, { partyId: '', price: '' }] };
  let r = H.itemBody(v, { can: all, qtyOf });
  assert.deepStrictEqual(plain(r.body), { name: 'تيشيرت قطن', kind: 'blank', unit: 'piece', lowAt: 5, productId: 'tshirt', mode: 'stock', code: 'TEE-01', location: 'A1', note: 'بيتصرف بالقطعة', gift: true, archived: false, suppliers: [{ partyId: 's1', price: 95.5 }] }, 'a new item is never archived; a design only for a ready-made piece');
  let item = ok(r.body);
  assert.deepStrictEqual([item.lowAt, item.variants.length, item.suppliers[0].price, item.gift, item.code, item.location], [5, 4, 95.5, true, 'TEE-01', 'A1']);
  // The item's own code (W-68): the server's rule, before anything is sent; '' clears it and the place; not on the form: kept.
  assert.strictEqual(H.itemBody({ ...v, code: 'S DTF' }, { can: all, qtyOf }).error, 'wh.items.err.code');
  assert.strictEqual(H.itemBody({ ...v, code: '-X' }, { can: all, qtyOf }).error, 'wh.items.err.code');
  assert.strictEqual(H.itemBody({ ...v, code: 'A'.repeat(25) }, { can: all, qtyOf }).error, 'wh.items.err.code');
  for (const bad of ['S DTF', '-X']) assert.strictEqual(wh.cleanItem({ materials: [], recipes: {} }, { ...r.body, code: bad }, { parties, products: [product] }).error, 'whItemCode', 'the same rule as the server');
  const cleared = H.itemBody({ ...v, code: '', location: '' }, { can: all, qtyOf }).body;
  assert.deepStrictEqual([cleared.code, cleared.location], ['', '']);
  assert.ok(!('code' in ok(cleared, { ...item, id: 'm0' })), 'cleared on the server');
  const kept = H.itemBody({ ...v, code: undefined, location: undefined }, { can: all, qtyOf }).body;
  assert.ok(!('code' in kept) && !('location' in kept));
  assert.deepStrictEqual([ok(kept, { ...item, id: 'm0' }).code, ok(kept, { ...item, id: 'm0' }).location], ['TEE-01', 'A1']);
  // A printing supply is never linked to a product; no warning level: none.
  r = H.itemBody({ ...v, kind: 'supply', unit: 'roll', lowAt: '' }, { can: all, qtyOf });
  assert.deepStrictEqual([r.body.productId, r.body.lowAt, 'designId' in r.body], ['', null, false]);
  ok(r.body);
  // (W-95: no ready-made pieces in stock: that kind is refused here as on the server.)
  assert.strictEqual(H.itemBody({ ...v, kind: 'ready' }, { can: all, qtyOf }).error, 'wh.items.err.kind');
  assert.strictEqual(wh.cleanItem({ materials: [], recipes: {} }, { ...r.body, kind: 'ready' }, { parties, products: [product] }).error, 'whItemKind');
  // Without the mode's tick the mode isn't sent (the server keeps it, or «بنخزّنه» for a new item); without the prices'
  // tick no prices; without the quantities' tick no warning level.
  r = H.itemBody(v, { can: { mode: false, prices: false, qty: false }, qtyOf });
  for (const k of ['mode', 'suppliers', 'lowAt']) assert.ok(!(k in r.body), k);
  // The errors, before anything is sent.
  assert.strictEqual(H.itemBody({ ...v, name: '  ' }, { can: all, qtyOf }).error, 'wh.items.err.name');
  assert.strictEqual(H.itemBody({ ...v, kind: '' }, { can: all, qtyOf }).error, 'wh.items.err.kind');
  assert.strictEqual(H.itemBody({ ...v, unit: 'box' }, { can: all, qtyOf }).error, 'wh.items.err.unit');
  assert.strictEqual(H.itemBody({ ...v, lowAt: '-1' }, { can: all, qtyOf }).error, 'wh.items.err.qty');
  assert.strictEqual(H.itemBody({ ...v, mode: 'x' }, { can: all, qtyOf }).error, 'wh.items.err.mode');
  assert.strictEqual(H.itemBody({ ...v, suppliers: [{ partyId: 's1', price: '9' }, { partyId: 's1', price: '8' }] }, { can: all, qtyOf }).error, 'wh.items.err.price');
  assert.strictEqual(H.itemBody({ ...v, suppliers: [{ partyId: 's1', price: 'abc' }] }, { can: all, qtyOf }).error, 'wh.items.err.price');
  assert.strictEqual(H.itemBody({ ...v, suppliers: [{ partyId: '', price: '9' }] }, { can: all, qtyOf }).error, 'wh.items.err.price');
  // A change: archived goes as ticked; each size × colour's own warning level, with its own mode kept as it is.
  const cur = { ...item, id: 'm1', variants: item.variants.map((x) => (x.id === 'black|M' ? { ...x, mode: 'perOrder' } : x)) };
  const lines = [{ id: 'white|S', mode: 'stock' }, { id: 'white|M', mode: 'stock' }, { id: 'black|S', mode: 'stock' }, { id: 'black|M', mode: 'perOrder', ownMode: true }, { id: '', unsplit: true }];
  r = H.itemBody({ ...v, lineLow: { 'white|S': '٢', 'black|M': '' } }, { cur, lines, can: { mode: false, prices: false, qty: true }, qtyOf });
  assert.strictEqual(r.body.archived, true);
  assert.deepStrictEqual(plain(r.body.variants), [{ id: 'white|S', lowAt: 2 }, { id: 'white|M' }, { id: 'black|S' }, { id: 'black|M', mode: 'perOrder' }]);
  item = ok(r.body, cur);
  assert.strictEqual(wh.modesOf(cur), wh.modesOf(item), 'the supply modes unchanged: no «whNoMode»');
  assert.deepStrictEqual(item.variants.find((x) => x.id === 'white|S'), { id: 'white|S', colorId: 'white', sizeId: 'S', lowAt: 2 });
  assert.strictEqual(H.itemBody({ ...v, lineLow: { 'white|S': 'x' } }, { cur, lines, can: all, qtyOf }).error, 'wh.items.err.qty');
  // Linked to another product now: the old grid's warning levels are not sent.
  assert.ok(!('variants' in H.itemBody({ ...v, productId: 'mug', lineLow: { 'white|S': '2' } }, { cur, lines, can: all, qtyOf }).body));
});

test('the supply mode per size × colour: a cell painted with the item\'s mode follows it; the item\'s mode changed; only the differences are sent', () => {
  const m = tee();
  const ed = { mode: 'stock', own: { 'red|S': 'perOrder' } };
  H.paint(ed, 'white|3XL', 'perOrder');
  H.paint(ed, 'red|S', 'stock');
  H.paint(ed, 'navy|M', 'house');
  assert.deepStrictEqual(plain(ed.own), { 'white|3XL': 'perOrder', 'navy|M': 'house' });
  assert.deepStrictEqual(plain(H.modesBody(ed, m.lines)), { mode: 'stock', variants: [{ id: 'white|3XL', mode: 'perOrder' }, { id: 'navy|M', mode: 'house' }] });
  H.setItemMode(ed, 'perOrder');
  assert.deepStrictEqual(plain(ed.own), { 'navy|M': 'house' }, 'what had the new mode of its own now follows it');
  assert.deepStrictEqual(plain(H.modesBody(ed, m.lines)), { mode: 'perOrder', variants: [{ id: 'navy|M', mode: 'house' }] });
  assert.deepStrictEqual(plain(H.modesBody({ mode: 'house', own: { nope: 'stock' } }, [{ id: '', mode: 'stock' }])), { mode: 'house' }, 'one line: the item\'s mode alone');
});

test('a row\'s icon from its kind, product and unit', () => {
  assert.deepStrictEqual([
    H.emoji({ kind: 'blank', productId: 'tshirt' }), H.emoji({ kind: 'blank', productId: 'mug11' }), H.emoji({ kind: 'blank', name: 'هودي سادة' }), H.emoji({ kind: 'blank', productId: 'cap' }),
    H.emoji({ kind: 'supply', unit: 'roll' }), H.emoji({ kind: 'supply', unit: 'liter' }), H.emoji({ kind: 'packaging', name: 'كرتونة' }), H.emoji({ kind: 'packaging', name: 'كيس هدايا كرافت' }), H.emoji({ kind: 'ready' }),
  ], ['👕', '☕', '🧥', '🧢', '🎞️', '🧴', '📦', '🛍️', '🎁']);
});

test('every word the part and the ticks use is there, in both languages, by the site\'s rules', () => {
  const used = new Set([...SRC.matchAll(/'(wh\.[a-zA-Z0-9.]+)'/g), ...STAFF.matchAll(/'(wh\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !/^wh\.(items|mode|qty|prices|labels|count|receive|issue)$/.test(k)));
  for (const c of plain(H.CHIPS)) used.add(`wh.items.chip.${c}`);
  for (const f of ['1', '2', 'few', 'many']) { used.add(`wh.items.colors.${f}`); used.add(`wh.items.sizes.${f}`); }
  for (const u of plain(H.UNITS).filter((x) => x !== 'piece')) used.add(`wh.items.u.${u}`);
  for (const m of ['perOrder', 'house', 'stock']) used.add(`wh.items.lines.${m}`);
  for (const k of ['blank', 'supply', 'packaging']) used.add(`wh.kind.${k}`);
  for (const k of ['stock', 'perOrder', 'house']) used.add(`wh.mode.${k}`);
  // Each of the storekeeper's ticks has its words (src/roles.js WH_TICKS, in the picture's words).
  for (const x of require('../src/roles').WH_TICKS) used.add(`wh.tick.${x.id.replace(/^wh\./, '')}`);
  for (const k of used) assert.ok(WORDS[k], `${k} has words`);
  for (const [k, [en, ar]] of Object.entries(MINE)) {
    assert.ok(en && ar, `${k} in both`);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes with “…”`);
    assert.ok(!/· ?[0-9٠-٩{]|[0-9٠-٩}] ?·/.test(ar.replace(/\{(lines|name|role|line|colors|sizes|from|to|unit|code|mark|day)\}/g, 'X')), `${k}: no «·» by a number in Arabic`);
  }
  // The picture's words for the ticks, not the server's shorter ones.
  assert.deepStrictEqual(plain(MINE['wh.tick.issue']), ['Issue to production', 'يصرف للإنتاج']);
  // (W-95: production supplies go to a printer or workshop by name; no printing room.)
  assert.deepStrictEqual(plain(MINE['wh.tick.bulk']), ['Production supplies and packaging out', 'يصرف مستلزمات إنتاج وتغليف']);
  assert.deepStrictEqual(plain(MINE['wh.items.sortTitle']), ['Sort these items', 'صنّف الأصناف دي']);
  for (const [k, [en, ar]] of Object.entries(MINE)) assert.ok(!/مستلزمات طباعة|غرفة الطباعة/.test(ar) && !/printing (supply|supplies|room)/i.test(en), `${k}: W-95`);
});

test('the styles stay inside «المخزن» (.whm), and every value put on the page goes through esc()', () => {
  const css = read('css/admin-warehouse-items.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [];
  const walk = (s) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) break;
      const head = s.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < s.length && depth) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
      if (head.startsWith('@media')) walk(s.slice(open + 1, j - 1));
      else sels.push(...head.split(',').map((x) => x.trim()).filter(Boolean));
      i = j;
    }
  };
  walk(css);
  assert.ok(sels.length > 20);
  for (const s of sels) assert.ok(/^\.whm[ .]/.test(s), `«${s}» is inside «المخزن»`);
  // Names and words never go into the page as they are.
  assert.doesNotMatch(SRC, /\$\{(m|l|n|c|p|d|s|z|k|u)\.(name|note|id|code|reason)\}/);
  assert.doesNotMatch(STAFF, /\$\{(c|k|u|x)\.(name|username|id)\}/);
});

test('the ticks in «الفريق والصلاحيات»: Management\'s only, the protected Management accounts with no switch, the gap always Management\'s', () => {
  assert.match(STAFF, /const whMine = \(\) => Boolean\(me\(\)\.owner\);/);
  assert.match(STAFF, /if \(!whMine\(\)\) return '';/);
  assert.match(STAFF, /\$\{locked \? '' : whSwitch\(`data-st-wh-cover=/, 'a protected account: no switch');
  assert.match(STAFF, /'\/api\/admin\/warehouse\/ticks', \{ method: 'PUT'/);
  assert.match(STAFF, /`\/api\/admin\/warehouse\/cover\/\$\{encodeURIComponent\(id\)\}`/);
  assert.match(STAFF, /<span class="sw2 on lock" aria-hidden="true"><\/span>/, 'the workshop gap: shown ticked, locked');
});
