'use strict';

// «المخزن» → «صرف» (public/js/admin-warehouse-out.js; picture wh-4; docs/warehouse/how-it-works.md §5 "Stock out",
// W-37 to W-41, W-52): its pure helpers without a page: the cards from the server's lists (a ready piece joined to its
// item, the workshop's blanks from the server's «house» list), what each card says, the issue note's rows and totals, the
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

test('the workshop\'s blanks: the server\'s «house» list, not already a card; the note in turns of 50; a note\'s orders', () => {
  const list = H.entriesOf(OUT, READY);
  const house = [
    { itemId: 'h1', orderNo: 'POD-1330', productName: { en: 'Hoodie', ar: 'هودي' }, status: 'queued', at: '2026-12-02T09:00:00Z', lines: [{ materialId: 'hood', variantId: 'black|L', qty: 3 }] },
    { itemId: 'i1', orderNo: 'POD-1321', productName: { en: 'Classic tee', ar: 'تيشيرت' }, status: 'queued', at: '2026-12-01T09:00:00Z', lines: [{ materialId: 'hood', variantId: 'black|L', qty: 1 }] },
  ];
  const got = H.houseOf({ house }, list);
  assert.deepStrictEqual(plain(got.map((e) => [e.itemId, e.house, H.stateOf(e)])), [['h1', true, 'house']], 'an item that also takes something we stock keeps its own card');
  assert.deepStrictEqual(plain(H.houseOf({}, list)), [], 'an older server: none');
  assert.deepStrictEqual(plain(H.houseOf(null, null)), []);
  assert.deepStrictEqual(plain(H.noteRows(['h1'], [...list, ...got]).rows), [], 'nothing to issue for the workshop\'s blank');
  const ids = Array.from({ length: 103 }, (_, i) => `x${i}`);
  assert.deepStrictEqual(plain(H.chunks(ids).map((c) => c.length)), [50, 50, 3]);
  assert.strictEqual(H.MAX_NOTE, 50);
  assert.deepStrictEqual(plain(H.chunks([])), []);
  assert.deepStrictEqual(plain(H.ordersOf({ items: [{ itemId: 'a', orderNo: 'POD-1' }, { itemId: 'b', orderNo: 'POD-2' }] })), ['POD-1', 'POD-2']);
  assert.deepStrictEqual(plain(H.ordersOf({ itemId: 'a', orderNo: 'POD-1' })), ['POD-1']);
  assert.deepStrictEqual(plain(H.ordersOf({ type: 'bulk' })), []);
});

// (A kit just big enough to draw a card's line and buttons: words as their keys.)
const KIT = { t: (key) => key, esc: (x) => String(x), has: () => true, tag: (x) => `[${x}]`, btn: (x, a) => `<button ${a}>${x}</button>`, seesQty: () => false, itemOf: () => null, lineOf: () => null, num: String, dots: (a) => a.join(' · '), code: String, tr: (x) => (x && x.en) || x, linePart: () => '', lineName: () => '', ourName: () => '', ar: () => false };

test('#300, F4: a made job (the server\'s «toSend») is on the production card only: no «اصرف», «مستني الخامة السادة» only when its blank isn\'t on the shelf, never on the note', () => {
  const list = H.entriesOf({ toIssue: [OUT.toIssue[0]] }, READY);
  const out = { toSend: [
    { itemId: 's1', orderNo: 'POD-1400', lines: [{ materialId: 'tee', variantId: 'white|M', qty: 1 }] },
    { itemId: 's2', orderNo: 'POD-1401', lines: [{ materialId: 'tee', variantId: 'white|M', qty: 1 }], waiting: [{ materialId: 'tee', variantId: 'white|M', short: 1 }] },
    { itemId: 'i9', orderNo: 'POD-1330', lines: [{ materialId: 'mug', variantId: 'white|11oz', qty: 1 }] },
  ] };
  const send = H.sendOf(out, list);
  assert.deepStrictEqual(plain(send.map((e) => [e.itemId, e.send, H.stateOf(e)])), [['s1', true, null], ['s2', true, 'sendWaiting']], 'one with a ready piece keeps its ready card');
  assert.deepStrictEqual(plain(H.sendOf({}, list)), [], 'an older server: none');
  assert.deepStrictEqual(plain(H.sendOf(null, null)), []);
  assert.deepStrictEqual(plain(H.noteRows(['s1', 's2'], [...list, ...send]).rows), [], 'never on the issue note');
  // (Drawn: nothing for a made job on the shelf; the waiting tag alone for one that isn't; no button for either.)
  assert.strictEqual(O.lineHtml(send[0], KIT), '');
  assert.match(O.lineHtml(send[1], KIT), /wh\.out\.waiting/);
  for (const e of send) assert.strictEqual(O.actionsHtml(e, KIT), '', `${e.itemId}: no «اصرف»`);
  // (A plain piece keeps its «اصرف»; a ready piece its «استخدم القطعة الجاهزة».)
  assert.match(O.actionsHtml(list[0], KIT), /data-wh-out-issue="i1"/);
  assert.match(O.actionsHtml(list.find((e) => e.itemId === 'i9'), KIT), /data-wh-out-ready="i9"/);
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

test('the lines a bulk issue offers (W-95): production supplies and packaging only, never blanks; not archived, gone or the workshop\'s', () => {
  const items = [
    { id: 'tee', kind: 'blank', lines: [{ id: 'black|L', mode: 'stock' }, { id: 'black|XL', mode: 'house' }, { id: 'red|M', mode: 'stock', gone: true }] },
    { id: 'carton', kind: 'packaging', lines: [{ id: '', mode: 'stock' }] },
    { id: 'film', kind: 'supply', lines: [{ id: '', mode: 'stock' }] },
    { id: 'thread', kind: 'supply', lines: [{ id: 'red', mode: 'stock' }, { id: 'blue', mode: 'house' }] },
    { id: 'old', kind: 'supply', archived: true, lines: [{ id: '' }] },
  ];
  const said = (g) => plain(g.map((x) => [x.kind, x.lines.map((l) => l.materialId + (l.variantId ? `/${l.variantId}` : ''))]));
  const g = H.bulkChoices(items);
  assert.deepStrictEqual(said(g), [['supply', ['film', 'thread/red']], ['packaging', ['carton']]]);
  assert.deepStrictEqual(said(H.bulkChoices(items, 'supply')), [['supply', ['film', 'thread/red']]], 'to a printer or workshop');
  assert.deepStrictEqual(said(H.bulkChoices(items, 'packaging')), [['packaging', ['carton']]], 'for our packing');
  assert.deepStrictEqual(plain(H.fromKey(g[0].lines[1].key)), { materialId: 'thread', variantId: 'red' });
  // What each printer or workshop holds from us, for «رجوع مستلزمات» (the server's `suppliesOut`).
  const out = { suppliesOut: [{ partyId: 'h-1', materialId: 'film', variantId: '', qty: 2.5 }, { partyId: 'h-2', materialId: 'film', variantId: '', qty: 0 }, { partyId: 'h-1', materialId: 'thread', variantId: 'red', qty: 3 }] };
  assert.deepStrictEqual(plain(H.housesHolding(out)), ['h-1']);
  assert.deepStrictEqual(plain(H.heldBy(out, 'h-1').map((x) => [x.materialId, x.variantId, x.qty])), [['film', '', 2.5], ['thread', 'red', 3]]);
  assert.deepStrictEqual(plain(H.heldBy(out, 'h-2')), []);
  // The form as a request: the house named (not for packaging), the item, how many.
  const key = H.keyOf('film', '');
  assert.deepStrictEqual(plain(H.bulkRequest({ mode: 'house', houseId: 'h-1', key, qty: 2 })), { url: '/api/admin/warehouse/bulk', body: { to: 'house', houseId: 'h-1', lines: [{ materialId: 'film', variantId: '', qty: 2 }] } });
  assert.deepStrictEqual(plain(H.bulkRequest({ mode: 'packing', houseId: 'h-1', key: H.keyOf('carton', ''), qty: 5 })), { url: '/api/admin/warehouse/bulk', body: { to: 'packing', lines: [{ materialId: 'carton', variantId: '', qty: 5 }] } });
  assert.deepStrictEqual(plain(H.bulkRequest({ mode: 'back', houseId: 'h-1', key, qty: 1 })), { url: '/api/admin/warehouse/bulk/back', body: { houseId: 'h-1', lines: [{ materialId: 'film', variantId: '', qty: 1 }] } });
  assert.strictEqual(H.bulkRequest({ mode: 'house', houseId: '', key, qty: 2 }).error, 'wh.out.bulkNoHouse');
  assert.strictEqual(H.bulkRequest({ mode: 'back', houseId: '', key, qty: 2 }).error, 'wh.out.bulkNoHouse');
  assert.strictEqual(H.bulkRequest({ mode: 'house', houseId: 'h-1', key: '', qty: 2 }).error, 'wh.out.bulkNoItem');
  assert.strictEqual(H.bulkRequest({ mode: 'packing', key, qty: undefined }).error, 'wh.out.bulkNoQty');
});

test('the card\'s picture: light or dark behind the icon, and the icon from the product', () => {
  assert.strictEqual(H.isLight('#ffffff'), true);
  assert.strictEqual(H.isLight('#1f2023'), false);
  assert.strictEqual(H.isLight(''), true, 'no colour: light');
  assert.deepStrictEqual(plain(['tshirt', 'hoodie', 'mug', 'cap', 'tote', 'cushion', 'glasscan16', 'glasstumbler20'].map((p) => H.iconOf(p))), ['👕', '👕', '☕', '🧢', '👜', '📦', '🥛', '🥛']);
  assert.strictEqual(H.iconOf('', 'packaging'), '📦');
});

test('the words: every key the part uses has them, in both languages with the same {placeholders}, and the site\'s rules', () => {
  const used = new Set([...SRC.matchAll(/'(wh\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !/^wh\.(issue|bulk|qty|prices)$/.test(k)));
  for (const k of ['wh.lead.out', 'wh.out.to.packing', 'wh.to.printing', 'wh.to.packing', 'wh.to.house', 'wh.to.backFrom', 'wh.kind.supply', 'wh.kind.packaging', 'wh.kind.blank']) used.add(k);
  // (W-95: the bulk card's three choices, each with its title, line under it and foot, and what is said once saved.)
  for (const m of plain(H.BULK_MODES)) for (const w of ['mode', 'bulk', 'bulkSub', 'bulkFoot', 'bulkDone']) used.add(`wh.out.${w}.${m}`);
  for (const w of ['orders', 'pcs']) for (const f of ['one', 'two', 'few', 'many']) used.add(`wh.out.${w}.${f}`);
  for (const k of used) assert.ok(WORDS[k], `${k} has words`);
  // (W-95, the owner's rule of 3 Dec 2026: no printing in house, so no printing room; «مستلزمات إنتاج», never «مستلزمات طباعة».)
  for (const [k, [en, ar]] of Object.entries(WORDS).filter(([x]) => x.startsWith('wh.'))) assert.ok(!/غرفة الطباعة|مستلزمات طباعة/.test(ar) && !/printing room|printing suppl/i.test(en), `${k}: W-95`);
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
    // (#282 W4: nothing is printed at our place: no print queue's words on «صرف».)
    assert.ok(!/مستني الطباعة|بيتطبع/.test(ar) && !/waiting to print|printing now/i.test(en), `${k}: no printing at our place`);
  }
  // (#282 W2: any printer or workshop, not only a printer.)
  assert.deepStrictEqual(plain(MINE['wh.out.readySame']), ['Use it instead of sending it to a printer or workshop: {pcs}', 'استخدمها بدل ما تتبعت لمطبعة أو ورشة: {pcs}']);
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
