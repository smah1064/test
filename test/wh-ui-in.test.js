'use strict';

// «المخزن» → «استلام» (with «مرتجع من عميل») and «قائمة الشراء»: the parts' pure helpers (public/js/admin-warehouse-in.js,
// public/js/admin-warehouse-buy.js; pictures wh-3 and wh-7; docs/warehouse/how-it-works.md §5): the receipt grid per
// colour, quantities typed in any digits, the bill matched to what was counted (short, over, a bill line with nothing
// counted, settled), an order number typed any way, a customer return's lines, and the «to buy» list's chips and the
// quantity it starts with. The words of both parts follow the site's wording rules (test/wh-ui.test.js checks them all).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const window = {};
const ctx = vm.createContext({ window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent });
for (const f of ['admin-warehouse.js', 'admin-warehouse-in.js', 'admin-warehouse-buy.js']) vm.runInContext(read(f), ctx, { filename: f });
const IN = window.AdminWarehouseIn.helpers;
const BUY = window.AdminWarehouseBuy.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-warehouse.js', 'i18n-admin-warehouse-in.js', 'i18n-admin-warehouse-buy.js']) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();

test('loads without a page: only the helpers, nothing registered', () => {
  assert.strictEqual(typeof IN.formLines, 'function');
  assert.strictEqual(typeof BUY.suggest, 'function');
});

test('the receipt grid: a row per colour with its sizes in order; one box for an item with a single line', () => {
  const tee = [
    { id: 'black|S', colorId: 'black', color: { en: 'Black', ar: 'أسود' }, hex: '#111', sizeId: 'S' },
    { id: 'white|S', colorId: 'white', color: { en: 'White', ar: 'أبيض' }, hex: '#fff', sizeId: 'S' },
    { id: 'black|M', colorId: 'black', color: { en: 'Black', ar: 'أسود' }, hex: '#111', sizeId: 'M' },
    { id: 'red|M', colorId: 'red', gone: true },
    { id: '', unsplit: true },
  ];
  const rows = plain(IN.colourRows(tee));
  assert.deepStrictEqual(rows.map((r) => r.colorId), ['black', 'white']);
  assert.deepStrictEqual(rows[0].cells.map((l) => l.id), ['black|S', 'black|M']);
  assert.strictEqual(rows[0].hex, '#111');
  assert.strictEqual(IN.colourRows([{ id: '' }]), null, 'a carton: one box');
  assert.strictEqual(IN.colourRows([]), null);
});

test('the receipt note\'s lines: quantities in any digits, empty and 0 left out, anything else marked', () => {
  const r = plain(IN.formLines({ tee: { 'black|S': '١٠', 'black|M': ' 20 ', 'white|S': '', 'white|M': '0', 'white|L': 'abc' }, carton: { '': '2٫5' } }, ['carton', 'tee']));
  assert.deepStrictEqual(r.lines, [
    { materialId: 'carton', variantId: '', qty: 2.5 },
    { materialId: 'tee', variantId: 'black|S', qty: 10 },
    { materialId: 'tee', variantId: 'black|M', qty: 20 },
  ]);
  assert.deepStrictEqual(r.bad, ['tee|white|L']);
  assert.strictEqual(r.total, 32.5);
  assert.deepStrictEqual(plain(IN.formLines({}, [])), { lines: [], bad: [], total: 0 });
  assert.deepStrictEqual(plain(IN.formLines({ x: { a: '-3' } })).bad, ['x|a'], 'a negative is not a quantity');
});

test('the bill match (W-34, W-35): short with the rest on the way, a line with nothing counted, the extra, settled', () => {
  const bill = { id: 'b1', partyId: 'p1', lines: [{ materialId: 'tee', text: 'T-shirts', qty: 125, price: 95 }, { materialId: 'cap', text: 'Caps', qty: 10, price: 30 }, { materialId: 'bag', text: 'Bags', qty: 4, price: 20 }] };
  const view = { id: 'b1', lines: [{ materialId: 'tee', billed: 125, onTheWay: 25 }, { materialId: 'cap', billed: 10, onTheWay: 10 }, { materialId: 'bag', billed: 4, onTheWay: 0 }] };
  const notes = [
    { no: 'IN-0001', bills: ['b1'], lines: [{ materialId: 'tee', variantId: 'black|M', qty: 60, fromBill: 60, noBill: 0 }, { materialId: 'tee', variantId: 'white|M', qty: 40, fromBill: 40, noBill: 0 }, { materialId: 'mug', variantId: '', qty: 3, fromBill: 0, noBill: 3 }] },
    { no: 'IN-0002', bills: ['b2'], lines: [{ materialId: 'tee', variantId: 'black|M', qty: 5, fromBill: 5 }] },
  ];
  const m = plain(IN.matchRows('b1', { bill, view, notes }));
  assert.deepStrictEqual(m.nos, ['IN-0001']);
  const by = Object.fromEntries(m.rows.map((r) => [r.materialId, r]));
  assert.strictEqual(by.tee.status, 'short');
  assert.strictEqual(by.tee.counted, 100);
  assert.strictEqual(by.tee.diff, -25);
  assert.strictEqual(by.tee.price, 95);
  assert.strictEqual(by.tee.gap, 2375, '25 × 95');
  assert.deepStrictEqual(by.tee.sizes, [{ variantId: 'black|M', qty: 60 }, { variantId: 'white|M', qty: 40 }]);
  assert.strictEqual(by.cap.status, 'none');
  assert.strictEqual(by.cap.gap, 300);
  assert.strictEqual(by.bag.status, 'settled', 'nothing counted and nothing on the way: returned or taken off the bill');
  assert.strictEqual(by.bag.gap, 0);
  assert.strictEqual(by.mug.status, 'extra', 'counted against the bill but not on it');
  assert.strictEqual(m.totals.billed, 139);
  assert.strictEqual(m.totals.counted, 103);
  assert.strictEqual(m.totals.short, 35);
  assert.strictEqual(m.totals.gap, 2675);
});

test('the bill match: more counted than billed; a note matched to the bill later counts what was matched; no money without the bill', () => {
  const view = { id: 'b9', lines: [{ materialId: 'carton', billed: 100, onTheWay: 0 }] };
  const notes = [
    { no: 'IN-0003', bills: ['b9'], lines: [{ materialId: 'carton', variantId: '', qty: 80, fromBill: 80 }] },
    // (Received early, then matched to b9: 30 of its 40 matched, 10 still waiting for a bill.)
    { no: 'IN-0004', bills: ['b7', 'b9'], lines: [{ materialId: 'carton', variantId: '', qty: 40, fromBill: 0, noBill: 10 }] },
  ];
  const m = plain(IN.matchRows('b9', { view, notes }));
  assert.deepStrictEqual(m.nos, ['IN-0003', 'IN-0004']);
  assert.strictEqual(m.rows[0].counted, 110);
  assert.strictEqual(m.rows[0].status, 'over');
  assert.strictEqual(m.rows[0].gapQty, 10);
  assert.strictEqual(m.rows[0].price, null, 'the warehouse\'s view has no prices');
  assert.strictEqual(m.totals.gap, null);
  const ok = plain(IN.matchRows('b9', { view, notes: [{ no: 'IN-0005', bills: ['b9'], lines: [{ materialId: 'carton', qty: 100, fromBill: 100 }] }] }));
  assert.strictEqual(ok.rows[0].status, 'ok');
  assert.strictEqual(ok.totals.short, 0);
});

test('an order number typed any way: «pod-١٣٢٤», «1324», with spaces', () => {
  assert.strictEqual(IN.orderKey(' pod-١٣٢٤ '), 'POD-1324');
  assert.ok(IN.sameOrder('POD-1324', 'pod-1324'));
  assert.ok(IN.sameOrder('POD-1324', '١٣٢٤'));
  assert.ok(IN.sameOrder('POD-1324', ' 1324'));
  assert.ok(!IN.sameOrder('POD-1324', '132'));
  assert.ok(!IN.sameOrder('POD-1324', ''));
  assert.ok(!IN.sameOrder('', '1324'));
  assert.ok(!IN.sameOrder('POD-1324', 'POD-13245'));
});

test('a customer return\'s lines: back to stock, waste or a sample; not a number, nowhere chosen, more than used', () => {
  const can = [{ materialId: 'mug', variantId: '', qty: 1 }, { materialId: 'box', variantId: '', qty: 2 }, { materialId: 'tee', variantId: 'black|M', qty: 1 }, { materialId: 'film', variantId: '' }];
  const r = plain(IN.returnLines(can, { 'mug|': '١', 'box|': '3', 'tee|black|M': '1', 'film|': 'x' }, { 'mug|': 'stock', 'box|': 'waste' }));
  assert.deepStrictEqual(r.lines, [{ materialId: 'mug', variantId: '', qty: 1, to: 'stock' }]);
  assert.deepStrictEqual(r.over, ['box|']);
  assert.deepStrictEqual(r.noTo, ['tee|black|M']);
  assert.deepStrictEqual(r.bad, ['film|']);
  assert.strictEqual(r.total, 1);
  const s = plain(IN.returnLines(can, { 'box|': '2', 'mug|': '0' }, { 'box|': 'sample', 'mug|': 'stock' }));
  assert.deepStrictEqual(s.lines, [{ materialId: 'box', variantId: '', qty: 2, to: 'sample' }], '0 is left out');
  assert.deepStrictEqual(plain(IN.returnLines(can, {}, {})).lines, []);
  // (W-95: a made (printed) piece never goes back to the blanks: whatever was chosen, it waits for Management.)
  const m = plain(IN.returnLines(can, { 'mug|': '1', 'tee|black|M': '1' }, { 'mug|': 'stock' }, true));
  assert.deepStrictEqual([m.lines.map((l) => l.to), m.noTo], [['decide', 'decide'], []]);
  assert.match(read('admin-warehouse-in.js'), /data-in-ret-decide/);
});

test('«قائمة الشراء»: the chips (bought for paid orders / running low, short lines too) and empty groups left out', () => {
  assert.strictEqual(BUY.chipOf('perOrder'), 'paid');
  assert.strictEqual(BUY.chipOf('short'), 'low');
  assert.strictEqual(BUY.chipOf('low'), 'low');
  const lines = [{ materialId: 'a', variantId: 'x', why: 'perOrder' }, { materialId: 'b', variantId: '', why: 'low' }, { materialId: 'c', variantId: 'y', why: 'short' }];
  assert.deepStrictEqual(plain(BUY.counts(lines)), { all: 3, paid: 1, low: 2 });
  assert.deepStrictEqual(plain(BUY.counts(null)), { all: 0, paid: 0, low: 0 });
  const groups = [{ partyId: 'p1', lines: [lines[0], lines[2]] }, { partyId: null, lines: [lines[1]] }];
  assert.deepStrictEqual(plain(BUY.filterGroups(groups, 'paid')).map((g) => [g.partyId, g.lines.length]), [['p1', 1]]);
  assert.deepStrictEqual(plain(BUY.filterGroups(groups, 'low')).map((g) => [g.partyId, g.lines.length]), [['p1', 1], [null, 1]]);
  assert.strictEqual(plain(BUY.filterGroups(groups, 'all')).length, 2);
  assert.strictEqual(BUY.keyOf({ materialId: 'm', variantId: '' }), 'm|');
});

test('«قائمة الشراء»: the quantity starts as what the orders need + enough to pass the warning level', () => {
  assert.strictEqual(BUY.suggest({ why: 'perOrder', need: 2, available: -2, lowAt: null }), 2, 'bought per order: what the orders need');
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 3, lowAt: 5 }), 5, '3 free, warn at 5: up to 8');
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 35, lowAt: 50 }), 40);
  assert.strictEqual(BUY.suggest({ why: 'short', need: 2, available: -2, lowAt: 5 }), 10, '2 short + 8');
  assert.strictEqual(BUY.suggest({ why: 'short', need: 1.5, available: -1.5, lowAt: null }), 1.5);
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 0, lowAt: 0 }), 1, 'at least one');
  assert.strictEqual(BUY.suggest({ why: 'low' }), null, 'no quantities shown: nothing typed in advance');
});

test('the parts\' words: «مورد» only for sellers of blanks and materials, “…” in English, no «·» by a number in Arabic', () => {
  const keys = Object.keys(WORDS).filter((k) => /^wh\.(in|buy|lead\.(in|buy))/.test(k));
  assert.ok(keys.length > 150, `${keys.length} words`);
  for (const k of keys) {
    const [en, ar] = WORDS[k];
    assert.ok(!/·/.test(ar), `${k}: Arabic uses «، » rather than «·»`);
    assert.ok(!/workshop|printer/i.test(en) || !/supplier/i.test(en), `${k}`);
    assert.ok(!/\bowner\b/i.test(en), `${k}: “Management”, never “the owner”`);
  }
  assert.match(WORDS['wh.buy.usual'][1], /المورد المعتاد/);
  assert.match(WORDS['wh.lead.buy'][1], /المورد/);
});

test('the styles of both parts stay inside «المخزن»', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-warehouse-in.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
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
      else if (!head.startsWith('@')) sels.push(...head.split(',').map((x) => x.trim()).filter(Boolean));
      i = j;
    }
  };
  walk(css);
  assert.ok(sels.length > 20);
  for (const s of sels) assert.ok(/^(\.whm|#wh-root)/.test(s), `«${s}»`);
});
