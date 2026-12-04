'use strict';

// «المخزن» → «المطابع والورش» (public/js/admin-warehouse-ws.js; picture wh-5; docs/warehouse/how-it-works.md §5 "Our blanks at
// printers & workshops", W-42 to W-47): the pure helpers. The workshop named from the send panel's printing house,
// when a hand-over is due back, a return as typed (good / spoiled / missing / unused, never more than is still out, the
// gap) and as sent, a slip's lines as sent, about what a gap is worth, the word for a number of pieces, the workshops on
// the list, the slip as a WhatsApp message; and its words.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const window = {};
const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
vm.runInNewContext(read('admin-warehouse.js'), ctx);
vm.runInNewContext(read('admin-warehouse-ws.js'), ctx);
const H = window.AdminWarehouseWs.helpers;
const qtyOf = window.AdminWarehouse.helpers.qtyOf;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-warehouse.js', 'i18n-admin-warehouse-ws.js']) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();
const k = H.keyOf;

test('loads without a page: the helpers, and handover() does nothing there', () => {
  assert.strictEqual(typeof H.cleanBack, 'function');
  assert.strictEqual(typeof window.AdminWarehouseWs.handover, 'function');
  assert.deepStrictEqual(plain(H.KINDS), ['good', 'spoiled', 'missing', 'unused'], 'what a workshop gives back (src/wh-house.js BACK_KINDS)');
});

test('the workshop: its party id «h-…» from the send panel\'s printing house, or the party id itself', () => {
  const parties = [{ id: 'h-abc', kind: 'house' }, { id: 'p-1', kind: 'supplier' }];
  assert.strictEqual(H.partyIdOf('abc', parties), 'h-abc');
  assert.strictEqual(H.partyIdOf('h-abc', parties), 'h-abc');
  assert.strictEqual(H.partyIdOf('new', []), 'h-new', 'a house not on the list yet: its place\'s id');
  assert.strictEqual(H.partyIdOf('', parties), '');
});

test('when a hand-over is due back: overdue, today, later, or no day (the server\'s flags first)', () => {
  assert.strictEqual(H.dueState({ due: '2026-12-01' }, '2026-12-03'), 'over');
  assert.strictEqual(H.dueState({ due: '2026-12-03' }, '2026-12-03'), 'today');
  assert.strictEqual(H.dueState({ due: '2026-12-09' }, '2026-12-03'), 'on');
  assert.strictEqual(H.dueState({}, '2026-12-03'), 'none');
  assert.strictEqual(H.dueState({ due: '2026-12-09', overdue: true }, '2026-12-03'), 'over');
  assert.strictEqual(H.dueState({ due: '2026-12-09', dueToday: true }, '2026-12-03'), 'today');
});

// The picture's hand-over WS-0019: white M 10 + L 10; back WR-0019: M 9 / 1 / 0, L 8 / 1 / 1 → a gap of 3.
const HO = { lines: [{ materialId: 'tee', variantId: 'white|M', qty: 10, left: 10 }, { materialId: 'tee', variantId: 'white|L', qty: 10, left: 10 }] };
const TYPED = { [k('tee', 'white|M')]: { good: '٩', spoiled: '1', missing: '٠' }, [k('tee', 'white|L')]: { good: '8', spoiled: '1', missing: '١' } };

test('a return as typed: the picture\'s numbers (20 sent, 17 good, 2 spoiled, 1 missing: a gap of 3)', () => {
  const t = H.backTotals(HO.lines, TYPED, qtyOf);
  assert.deepStrictEqual([t.sent, t.out, t.good, t.spoiled, t.missing, t.unused, t.gap, t.bad], [20, 20, 17, 2, 1, 0, 3, false]);
  assert.strictEqual(H.backTotals(HO.lines, { [k('tee', 'white|M')]: { good: 'x' } }, qtyOf).bad, true);
  assert.deepStrictEqual(plain(H.backTotals(HO.lines, {}, qtyOf)).gap, 0);
});

test('a return as sent: lines typed only, never more than is still out, numbers in any digits', () => {
  assert.deepStrictEqual(plain(H.cleanBack(HO.lines, TYPED, qtyOf)), { lines: [
    { materialId: 'tee', variantId: 'white|M', good: 9, spoiled: 1, missing: 0, unused: 0 },
    { materialId: 'tee', variantId: 'white|L', good: 8, spoiled: 1, missing: 1, unused: 0 },
  ] });
  // One line only: the other stays at the workshop.
  assert.deepStrictEqual(plain(H.cleanBack(HO.lines, { [k('tee', 'white|L')]: { unused: '2' } }, qtyOf)).lines.map((l) => [l.variantId, l.unused]), [['white|L', 2]]);
  assert.strictEqual(H.cleanBack(HO.lines, {}, qtyOf).error, 'needLine');
  assert.strictEqual(H.cleanBack(HO.lines, { [k('tee', 'white|M')]: { good: '0', spoiled: '' } }, qtyOf).error, 'needLine');
  assert.strictEqual(H.cleanBack(HO.lines, { [k('tee', 'white|M')]: { good: '-1' } }, qtyOf).error, 'badQty');
  const many = H.cleanBack([{ materialId: 'tee', variantId: 'white|M', qty: 10, left: 4 }], { [k('tee', 'white|M')]: { good: '3', missing: '2' } }, qtyOf);
  assert.deepStrictEqual([many.error, many.left], ['tooMany', 4]);
  // Without «يشوف الكميات» the quantities aren't there: the server checks.
  assert.ok(H.cleanBack([{ materialId: 'tee', variantId: 'white|M' }], { [k('tee', 'white|M')]: { good: '30' } }, qtyOf).lines);
  assert.deepStrictEqual(plain(H.linesOut({ lines: [{ left: 0 }, { left: 2 }, {}] })), [{ left: 2 }, {}], 'what is still out (all of it when hidden)');
});

test('a slip\'s lines as sent: the suggested numbers unless changed, 0 or empty left out', () => {
  const lines = [{ materialId: 'mug', variantId: 'white', qty: 1 }, { materialId: 'box', variantId: '', qty: 2 }, { materialId: 'bag', variantId: '' }];
  assert.deepStrictEqual(plain(H.cleanSlip(lines, {}, qtyOf)), { lines: [{ materialId: 'mug', variantId: 'white', qty: 1 }, { materialId: 'box', variantId: '', qty: 2 }] });
  assert.deepStrictEqual(plain(H.cleanSlip(lines, { [k('mug', 'white')]: '٣', [k('box', '')]: '0', [k('bag', '')]: '1' }, qtyOf)).lines.map((l) => [l.materialId, l.qty]), [['mug', 3], ['bag', 1]]);
  assert.strictEqual(H.cleanSlip(lines, { [k('mug', 'white')]: '', [k('box', '')]: '' }, qtyOf).error, 'needLine');
  assert.strictEqual(H.cleanSlip(lines, { [k('mug', 'white')]: 'two' }, qtyOf).error, 'badQty');
  assert.strictEqual(H.cleanSlip([], {}, qtyOf).error, 'needLine');
});

test('about what a gap is worth: each piece at what the workshop\'s pieces of that line are worth; unknown without prices', () => {
  const place = [{ materialId: 'tee', variantId: 'white|M', qty: 10, value: 950 }, { materialId: 'tee', variantId: 'white|L', qty: 10, value: 950 }];
  const typed = [{ materialId: 'tee', variantId: 'white|M', good: 9, spoiled: 1, missing: 0 }, { materialId: 'tee', variantId: 'white|L', good: 8, spoiled: 1, missing: 1 }];
  assert.strictEqual(H.gapValue(typed, place), 285, 'the picture: 3 × EGP 95');
  assert.strictEqual(H.gapValue(typed, place.map(({ value, ...x }) => x)), null, 'no prices: nothing said');
  assert.strictEqual(H.gapValue([{ materialId: 'tee', variantId: 'white|M', good: 9 }], place), null, 'no gap');
  assert.strictEqual(H.gapValue(typed, [place[0]]), null, 'a line not at the workshop: unknown');
});

test('the word for a number of pieces (Egyptian Arabic: قطعة واحدة، قطعتين، ٣ قطع، ١١ قطعة)', () => {
  assert.deepStrictEqual([1, 2, 3, 10, 11, 0, 2.5].map(H.piecesKey), ['one', 'two', 'few', 'few', 'many', 'many', 'many']);
  for (const x of ['one', 'two', 'few', 'many']) assert.ok(WORDS[`wh.ws.pc.${x}`], x);
});

test('the workshops on the list: those with a hand-over out first (due first), then the others holding ours, with their gaps', () => {
  const out = [{ id: 'a', partyId: 'h-2', partyName: { en: 'Fan', ar: 'الفن' }, due: '2026-12-01' }, { id: 'b', partyId: 'h-1', due: '2026-12-05' }, { id: 'c', partyId: 'h-2', due: '2026-12-09' }];
  const places = [{ partyId: 'h-1', partyName: { en: 'Nour', ar: 'النور' }, pieces: 20, value: 1900, lines: [{}] }, { partyId: 'h-3', pieces: 14, lines: [{}] }];
  const gaps = [{ id: 'g', partyId: 'h-1' }];
  const g = plain(H.groups(out, places, gaps));
  assert.deepStrictEqual(g.map((x) => [x.partyId, x.out.map((o) => o.id), x.gaps.length, x.pieces]), [['h-2', ['a', 'c'], 0, null], ['h-1', ['b'], 1, 20], ['h-3', [], 0, 14]]);
  assert.deepStrictEqual(g[1].partyName, { en: 'Nour', ar: 'النور' });
  assert.deepStrictEqual(plain(H.groups([], [], [])), []);
});

test('the slip as a WhatsApp message: each line with its code and number, nothing empty', () => {
  const text = H.slipText({ head: '*Materials hand-over slip* WS-0019', stamp: 'Monday, 14 Dec 2026 · 15:30', to: 'To: Al Nour', job: '', lines: [{ name: 'White M', code: '1001-01-02', qty: '10' }, { name: 'Film', code: '', qty: '' }], total: 'Total: 10', due: 'Due back: Wednesday 16 Dec.', by: 'Handed over by: Karim' });
  assert.strictEqual(text, '*Materials hand-over slip* WS-0019\nMonday, 14 Dec 2026 · 15:30\nTo: Al Nour\n- White M (1001-01-02): 10\n- Film\nTotal: 10\nDue back: Wednesday 16 Dec.\nHanded over by: Karim');
});

test('its words: both languages, the same {placeholders}, “…” in English and «…» in Arabic, no «·» by a number in Arabic', () => {
  const own = {};
  vm.runInNewContext(read('i18n-admin-warehouse-ws.js'), { window: { POD_STRINGS: own } });
  const keys = Object.keys(own);
  assert.ok(keys.length > 60, `${keys.length} words`);
  for (const key of keys) {
    assert.ok(key === 'wh.lead.ws' || key.startsWith('wh.ws.'), `${key}: in this part's own words`);
    const [en, ar] = own[key];
    assert.ok(en && ar, key);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${key}: the same placeholders`);
    assert.ok(!/[«»]/.test(en), `${key}: English quotes with “…”`);
    assert.ok(!/·/.test(ar), `${key}: no «·» in Arabic`);
    assert.ok(!/supplier|مورد/i.test(en + ar), `${key}: printers & workshops are never suppliers`);
  }
  // The picture's words.
  assert.deepStrictEqual(plain(own['wh.ws.slip']), ['Hand-over slip to the printer or workshop', 'إيصال تسليم للمطبعة/الورشة']);
  assert.strictEqual(own['wh.ws.signature'][1], 'توقيع المستلم من المطبعة/الورشة');
  assert.deepStrictEqual(plain(own['wh.ws.save']), ['Save the return', 'سجّل الاستلام']);
  assert.strictEqual(own['wh.ws.give'][1], 'سلّم');
  assert.strictEqual(own['wh.ws.gapTitle'][1], 'في «الموافقات»: فرق عند المطبعة/الورشة');
});

test('the part\'s styles stay inside «المخزن»', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-warehouse-ws.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '');
  const sels = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1].split(',').map((s) => s.trim())).filter(Boolean);
  assert.ok(sels.length > 20);
  for (const s of sels) assert.ok(/^\.whm /.test(s), `«${s}» is under .whm`);
});
