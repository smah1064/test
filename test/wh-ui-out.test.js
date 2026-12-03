'use strict';

// «المخزن» → «صرف» (public/js/admin-warehouse-out.js; picture wh-4; docs/warehouse/how-it-works.md §5 "Stock out",
// W-37 to W-41, W-52): its pure helpers without a page: the cards from the server's lists (a ready piece joined to its
// item, the workshop's blanks found on production's list), what each card says, the issue note's rows and totals, the
// next note numbers, the Arabic counting words, the bulk issue against the shelf (never refused), the lines a bulk
// issue offers; and its words: every key it uses has them, both languages, the site's wording rules.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const SRC = read('admin-warehouse-out.js');
const window = {};
vm.runInNewContext(SRC, { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, RegExp, encodeURIComponent, decodeURIComponent });
const O = window.AdminWarehouseOut;
const H = O.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-warehouse.js', 'i18n-admin-warehouse-out.js']) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();
const MINE = (() => {
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(read('i18n-admin-warehouse-out.js'), { window: w });
  return w.POD_STRINGS;
})();

test('loads without a page: the helpers and what the production card uses, and no part registered', () => {
  for (const f of ['data', 'entryFor', 'lineHtml', 'actionsHtml', 'click', 'issue', 'useReady', 'openNote']) assert.strictEqual(typeof O[f], 'function', f);
  assert.strictEqual(typeof H.entriesOf, 'function');
  assert.strictEqual(O.lineHtml(null), '', 'no kit, no entry: nothing');
});

test('a stock line as one value and back (a size × colour with «|», an item with none, a bad value)', () => {
  for (const [m, v] of [['m-1', 'black|L'], ['carton 20:20', ''], ['m-ع', 'أسود|XL']]) assert.deepStrictEqual(plain(H.fromKey(H.keyOf(m, v))), { materialId: m, variantId: v });
  for (const bad of ['', ':x', 'nocolon', null, '%E0%A4%A:x']) assert.strictEqual(H.fromKey(bad), null, String(bad));
});

test('the next note numbers come after the highest listed, of their own kind', () => {
  const notes = [{ no: 'OUT-0187' }, { no: 'BLK-0031' }, { no: 'OUT-0009' }, { no: 'bad' }, {}];
  assert.strictEqual(H.nextNo(notes, 'OUT'), 'OUT-0188');
  assert.strictEqual(H.nextNo(notes, 'OUT', 2), 'OUT-0190', 'the third piece of a note of three');
  assert.strictEqual(H.nextNo(notes, 'BLK'), 'BLK-0032');
  assert.strictEqual(H.nextNo([], 'OUT'), 'OUT-0001');
  assert.strictEqual(H.nextNo(null, 'BLK'), 'BLK-0001');
});

test('the Arabic counting words: one, two, three to ten, eleven and more', () => {
  assert.deepStrictEqual(plain([0, 1, 2, 3, 10, 11, 100].map(H.countForm)), ['many', 'one', 'two', 'few', 'few', 'many', 'many']);
  for (const w of ['orders', 'pcs']) for (const f of ['one', 'two', 'few', 'many']) assert.ok(MINE[`wh.out.${w}.${f}`], `wh.out.${w}.${f}`);
});

const OUT = {
  toIssue: [
    { itemId: 'i1', orderNo: 'POD-1321', status: 'queued', productName: { en: 'Classic T-Shirt', ar: 'تيشيرت كلاسيك' }, lines: [{ materialId: 'tee', variantId: 'black|L', qty: 2 }, { materialId: 'film', variantId: '', qty: 0.2 }] },
    { itemId: 'i2', orderNo: 'POD-1324', status: 'queued', productName: { en: 'Classic T-Shirt', ar: 'تيشيرت كلاسيك' }, lines: [{ materialId: 'tee', variantId: 'black|2XL', qty: 2 }], waiting: [{ materialId: 'tee', variantId: 'black|2XL', short: 2 }] },
    { itemId: 'i3', orderNo: 'POD-1325', status: 'printing', productName: { en: 'Mug', ar: 'مج' }, lines: [{ materialId: 'mug', variantId: 'white|11oz', qty: 1 }] },
  ],
};
const READY = { items: [
  { itemId: 'i3', orderNo: 'POD-1325', materialId: 'dad', lines: [{ materialId: 'dad', variantId: 'white|11oz', qty: 1 }] },
  { itemId: 'i9', orderNo: 'POD-1330', materialId: 'dad', lines: [{ materialId: 'dad', variantId: 'white|11oz', qty: 1 }] },
] };
const KIND = { tee: 'blank', film: 'supply', mug: 'blank', dad: 'ready', carton: 'packaging', hood: 'blank' };

test('the cards: the paid pieces oldest first, a ready piece joined to its item, an item with only a ready piece after them', () => {
  const list = H.entriesOf(OUT, READY);
  assert.deepStrictEqual(plain(list.map((e) => e.itemId)), ['i1', 'i2', 'i3', 'i9']);
  assert.deepStrictEqual(plain(list.map((e) => H.stateOf(e))), ['ok', 'waiting', 'readyPiece', 'readyPiece'], '«جاهز للصرف», «مستني الخامة», the ready piece');
  assert.strictEqual(list[3].lines.length, 0);
  assert.strictEqual(H.stateOf({ house: true }), 'house');
  assert.strictEqual(H.stateOf(null), null);
  assert.deepStrictEqual(plain(H.entriesOf(null, null)), []);
  assert.ok(!OUT.toIssue[0].ready, 'the server\'s rows are not changed');
});

test('a card is about its blank (not its printing supplies); a ready piece\'s card about the piece', () => {
  const kindOf = (id) => KIND[id] || '';
  const [a, , c, d] = H.entriesOf(OUT, READY);
  assert.deepStrictEqual(plain(H.mainLine(a, kindOf)), { materialId: 'tee', variantId: 'black|L', qty: 2 });
  assert.deepStrictEqual(plain(H.mainLine({ lines: [{ materialId: 'film', qty: 1 }, { materialId: 'tee', variantId: 'white|M', qty: 1 }] }, kindOf)).materialId, 'tee');
  assert.strictEqual(H.mainLine(c, kindOf).materialId, 'mug');
  assert.deepStrictEqual(plain(H.mainLine(d, kindOf)), { materialId: 'dad', variantId: 'white|11oz', qty: 1 });
  assert.strictEqual(H.mainLine(null), null);
});

test('the workshop\'s blanks: an item whose blank lines are all «الورشة بتوفّره» is found on production\'s list (paid, not already a card)', () => {
  const items = [
    { id: 'hood', productId: 'hoodie', kind: 'blank', lines: [{ id: 'black|L', colorId: 'black', sizeId: 'L', mode: 'house' }, { id: 'black|M', colorId: 'black', sizeId: 'M', mode: 'stock' }] },
    { id: 'tee', productId: 'tshirt', kind: 'blank', lines: [{ id: 'black|L', colorId: 'black', sizeId: 'L', mode: 'stock' }] },
  ];
  const hoodie = (id, color, size, extra = {}) => ({ id, orderNumber: `POD-${id}`, productId: 'hoodie', productName: { en: 'Hoodie', ar: 'هودي' }, status: 'queued', color: { id: color }, size: { id: size }, ...extra });
  assert.deepStrictEqual(plain(H.houseLineOf(hoodie('a', 'black', 'L'), items)), { materialId: 'hood', variantId: 'black|L' });
  assert.strictEqual(H.houseLineOf(hoodie('b', 'black', 'M'), items), null, 'we stock that one');
  assert.strictEqual(H.houseLineOf({ ...hoodie('c', 'black', 'L'), quantities: [{ color: { id: 'black' }, size: { id: 'L' }, qty: 1 }, { color: { id: 'black' }, size: { id: 'M' }, qty: 2 }] }, items), null, 'one of its sizes is ours');
  assert.strictEqual(H.houseLineOf({ ...hoodie('d', 'black', 'L'), productId: 'tshirt' }, items), null);
  const queue = {
    waiting: [hoodie('1', 'black', 'L', { quantities: [{ color: { id: 'black' }, size: { id: 'L' }, qty: 3 }] }), hoodie('2', 'black', 'L', { unpaid: true }), hoodie('3', 'black', 'L')],
    printing: [hoodie('4', 'black', 'L', { status: 'printing', house: { state: 'away', houseId: 'h1', houseName: 'Al Fan embroidery' } })],
  };
  const got = H.houseEntries(queue, new Set(['3']), items);
  assert.deepStrictEqual(plain(got.map((e) => [e.itemId, e.orderNo, e.house, e.lines[0].qty, e.at])), [['1', 'POD-1', true, 3, ''], ['4', 'POD-4', true, 1, 'Al Fan embroidery']], 'not the unpaid one, not one already a card');
  assert.deepStrictEqual(plain(H.houseEntries(null, new Set(), items)), []);
});

test('the issue note: each chosen piece line by line, oldest order first, its order named once, the orders and the pieces counted', () => {
  const list = H.entriesOf(OUT, READY);
  const unit = (id) => (id === 'film' ? 'sqm' : 'piece');
  const n = H.noteRows(['i2', 'i1', 'i9', 'gone'], list, unit);
  assert.deepStrictEqual(plain(n.rows.map((r) => [r.orderNo, r.materialId, r.qty, r.first, r.waiting])), [
    ['POD-1321', 'tee', 2, true, false],
    ['POD-1321', 'film', 0.2, false, false],
    ['POD-1324', 'tee', 2, true, true],
  ], 'the oldest order first, whatever order they were chosen in; a ready-only item and one no longer listed are not in it');
  assert.strictEqual(n.orders, 2);
  assert.strictEqual(n.pieces, 4, 'pieces only: the film (m²) is not added to them');
  assert.deepStrictEqual(plain(H.noteRows([], list)), { rows: [], orders: 0, pieces: 0 });
  // (Without «يشوف الكميات» the server sends no qty: the rows stay, with nothing counted.)
  const blind = H.entriesOf({ toIssue: OUT.toIssue.map((e) => ({ ...e, lines: e.lines.map(({ qty, ...l }) => l) })) }, null);
  assert.strictEqual(H.noteRows(['i1'], blind).pieces, 0);
});

test('a bulk issue never stops at the shelf: what is left, and whether it goes below zero', () => {
  assert.deepStrictEqual(plain(H.bulkAfter(35, 50)), { after: -15, short: true }, 'the picture: 35 on the shelf, a bundle of 50');
  assert.deepStrictEqual(plain(H.bulkAfter(35, 35)), { after: 0, short: false });
  assert.deepStrictEqual(plain(H.bulkAfter(2.5, 0.75)), { after: 1.75, short: false });
  assert.deepStrictEqual(plain(H.bulkAfter(-2, 0)), { after: -2, short: false }, 'nothing typed yet');
});

test('the lines a bulk issue offers: supplies and packaging first, then blanks and ready pieces; not archived, gone or the workshop\'s', () => {
  const items = [
    { id: 'tee', kind: 'blank', lines: [{ id: 'black|L', mode: 'stock' }, { id: 'black|XL', mode: 'house' }, { id: 'red|M', mode: 'stock', gone: true }] },
    { id: 'carton', kind: 'packaging', lines: [{ id: '', mode: 'stock' }] },
    { id: 'film', kind: 'supply', lines: [{ id: '', mode: 'stock' }] },
    { id: 'old', kind: 'supply', archived: true, lines: [{ id: '' }] },
  ];
  const g = H.bulkChoices(items);
  assert.deepStrictEqual(plain(g.map((x) => [x.kind, x.lines.map((l) => l.materialId + (l.variantId ? `/${l.variantId}` : ''))])), [['supply', ['film']], ['packaging', ['carton']], ['blank', ['tee/black|L']]]);
  assert.deepStrictEqual(plain(H.fromKey(g[2].lines[0].key)), { materialId: 'tee', variantId: 'black|L' });
});

test('the card\'s picture: light or dark behind the icon, and the icon from the product', () => {
  assert.strictEqual(H.isLight('#ffffff'), true);
  assert.strictEqual(H.isLight('#1f2023'), false);
  assert.strictEqual(H.isLight(''), true, 'no colour: light');
  assert.deepStrictEqual(plain(['tshirt', 'hoodie', 'mug', 'cap', 'tote', 'cushion'].map((p) => H.iconOf(p))), ['👕', '👕', '☕', '🧢', '👜', '📦']);
  assert.strictEqual(H.iconOf('', 'packaging'), '📦');
});

test('the words: every key the part uses has them, in both languages with the same {placeholders}, and the site\'s rules', () => {
  const used = new Set([...SRC.matchAll(/'(wh\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !/^wh\.(issue|bulk|qty|prices)$/.test(k)));
  for (const k of ['wh.lead.out', 'wh.out.to.printing', 'wh.out.to.packing', 'wh.to.printing', 'wh.to.packing', 'wh.kind.supply', 'wh.kind.packaging', 'wh.kind.blank', 'wh.kind.ready']) used.add(k);
  for (const w of ['orders', 'pcs']) for (const f of ['one', 'two', 'few', 'many']) used.add(`wh.out.${w}.${f}`);
  for (const k of used) assert.ok(WORDS[k], `${k} has words`);
  for (const [k, [en, ar]] of Object.entries(MINE)) {
    assert.ok(k.startsWith('wh.out.') || k === 'wh.lead.out', `${k}: the part's own keys`);
    assert.ok(en && ar, `${k} in both`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${k}: the same placeholders`);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes with “…”`);
    assert.ok(!/· ?([0-9٠-٩]|\{(n|shelf|after|pcs|when)\})|([0-9٠-٩]|\{(n|shelf|after|pcs|when)\}) ?·/.test(ar), `${k}: no «·» by a number in Arabic`);
    assert.ok(!/محل|المتجر|الزبون/.test(ar), `${k}: «العميل», «الموقع»`);
    assert.ok(!/مورد/.test(ar) && !/supplier/i.test(en), `${k}: nobody here is a supplier`);
    assert.ok(!/cash on delivery|\bCOD\b/i.test(en) && !/الدفع عند الاستلام/.test(ar), `${k}: prepayment only`);
  }
  assert.ok(!Object.keys(MINE).some((k) => k in (() => { const w = { POD_STRINGS: {} }; vm.runInNewContext(read('i18n-admin-warehouse.js'), { window: w }); return w.POD_STRINGS; })()), 'no shared word written twice');
});

test('the styles stay inside «المخزن»', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-warehouse-out.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const heads = [];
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
      else heads.push(...head.split(',').map((x) => x.trim()).filter(Boolean));
      i = j;
    }
  };
  walk(css);
  assert.ok(heads.length > 10);
  for (const h of heads) assert.ok(/^\.whm[ .]/.test(h), `«${h}» under .whm`);
});
