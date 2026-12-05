'use strict';

// The send panel's «الخامة السادة اللي رايحة معاها» (public/js/admin-warehouse-send.js; picture ni-w1a, proposal 1) and the
// slip for several orders in «المخزن» → «المطابع والورش» (public/js/admin-warehouse-ws.js; picture ni-w1b): the pure helpers.
// What goes on the slip (typed, else what the shelf has; lines with none left out; a number that can't be read), the
// totals, the lines short at the place; a return's row per order; and the block's words.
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
vm.runInNewContext(read('admin-warehouse-send.js'), ctx);
const S = window.AdminWarehouseSend.helpers;
const W = window.AdminWarehouseWs.helpers;
const qtyOf = window.AdminWarehouse.helpers.qtyOf;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-warehouse.js', 'i18n-admin-warehouse-ws.js', 'i18n-admin-warehouse-send.js']) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();

// The picture's two jobs: POD-1409 (black M × 5, all on the shelf) and POD-1412 (white L × 8, only 2 at Main).
const DATA = {
  canHand: true, place: 'main', jobs: [
    { itemId: 'i1', orderNo: 'POD-1409', lines: [{ materialId: 'tee', variantId: 'black|M', need: 5, shelf: 40, reserved: 5, onSlip: 5 }] },
    { itemId: 'i2', orderNo: 'POD-1412', lines: [{ materialId: 'tee', variantId: 'white|L', need: 8, shelf: 2, reserved: 2, onSlip: 2, short: 6, elsewhere: [{ placeId: 'nasr', free: 20 }] }] },
  ],
};

test('loads without a page: the helpers only', () => {
  assert.deepStrictEqual(Object.keys(window.AdminWarehouseSend), ['helpers']);
});

test('the slip\'s lines: by default what the shelf has, as typed after; none left out; each with its order', () => {
  assert.deepStrictEqual(plain(S.slipLines(DATA, {}, qtyOf)), { lines: [{ itemId: 'i1', materialId: 'tee', variantId: 'black|M', qty: 5 }, { itemId: 'i2', materialId: 'tee', variantId: 'white|L', qty: 2 }] });
  assert.deepStrictEqual(plain(S.totals(DATA, {}, qtyOf)), { need: 13, on: 7, lines: 2, house: 0 }, 'the picture: 13 needed, 7 on the slip');
  const line2 = S.allLines(DATA)[1];
  assert.strictEqual(line2.orderNo, 'POD-1412');
  // Typed in Arabic digits, and a line set to none.
  const typed = { [S.keyOf(S.allLines(DATA)[0])]: '٤', [S.keyOf(line2)]: '0' };
  assert.deepStrictEqual(plain(S.slipLines(DATA, typed, qtyOf)), { lines: [{ itemId: 'i1', materialId: 'tee', variantId: 'black|M', qty: 4 }] });
  assert.deepStrictEqual(plain(S.totals(DATA, typed, qtyOf)), { need: 13, on: 4, lines: 2, house: 0 });
  // Emptied: nothing for that line.
  assert.deepStrictEqual(plain(S.slipLines(DATA, { [S.keyOf(line2)]: ' ' }, qtyOf)).lines.map((l) => l.itemId), ['i1']);
  // A number that can't be read: said, with its line.
  const bad = S.slipLines(DATA, { [S.keyOf(line2)]: 'x' }, qtyOf);
  assert.strictEqual(bad.error, 'badQty');
  assert.strictEqual(bad.line.orderNo, 'POD-1412');
  // Nothing to hand over.
  assert.deepStrictEqual(plain(S.slipLines({ jobs: [] }, {}, qtyOf)), { lines: [] });
});

test('short at the place: the lines typed under what they need, with where else it is free', () => {
  const short = S.shortLines(DATA, {}, qtyOf);
  assert.deepStrictEqual(short.map((l) => [l.orderNo, l.missing, l.elsewhere.map((e) => e.placeId)]), [['POD-1412', 6, ['nasr']]]);
  assert.deepStrictEqual(S.shortLines(DATA, { [S.keyOf(S.allLines(DATA)[1])]: '8' }, qtyOf), [], 'all on the slip');
});

test('a return on a slip for several orders: a row per order, each sent with its order', () => {
  const lines = [{ itemId: 'i1', orderNo: 'POD-1409', materialId: 'tee', variantId: 'white|M', qty: 5, left: 5 }, { itemId: 'i2', orderNo: 'POD-1412', materialId: 'tee', variantId: 'white|M', qty: 3, left: 3 }];
  assert.notStrictEqual(W.rowKey(lines[0]), W.rowKey(lines[1]), 'the same piece for two orders: two rows');
  assert.strictEqual(W.rowKey({ materialId: 'tee', variantId: 'white|M' }), W.keyOf('tee', 'white|M'), 'a slip for one job: as before');
  const typed = { [W.rowKey(lines[0])]: { good: '5' }, [W.rowKey(lines[1])]: { good: '2', missing: '1' } };
  assert.deepStrictEqual(plain(W.cleanBack(lines, typed, qtyOf)).lines.map((l) => [l.itemId, l.good, l.missing]), [['i1', 5, 0], ['i2', 2, 1]]);
  assert.deepStrictEqual(plain(W.backTotals(lines, typed, qtyOf)), { sent: 8, out: 8, good: 7, spoiled: 0, missing: 1, unused: 0, gap: 1, bad: false });
  assert.strictEqual(W.cleanBack(lines, { [W.rowKey(lines[1])]: { good: '4' } }, qtyOf).error, 'tooMany', 'never more than is out for that order');
});

test('the block\'s words: both languages, the same {names}, the picture\'s words, and printers & workshops named right', () => {
  const keys = Object.keys(WORDS).filter((x) => x.startsWith('wh.sd.') || x === 'wh.ws.orders');
  assert.ok(keys.length >= 25, keys.length);
  for (const key of keys) {
    const [en, ar] = WORDS[key];
    assert.ok(en && ar, key);
    const names = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    assert.strictEqual(names(en), names(ar), key);
    assert.ok(!/مورد/.test(ar) && !/supplier/i.test(en), `${key}: a printer or workshop is never a supplier`);
    assert.ok(!/"/.test(en), `${key}: English quotes with “…”`);
  }
  assert.deepStrictEqual(plain(WORDS['wh.sd.title']), ['The blanks going with it', 'الخامة السادة اللي رايحة معاها']);
  assert.deepStrictEqual(plain(WORDS['wh.sd.tick']), ['Hand the blanks over with the send, on one slip', 'سلّم الخامة السادة مع الإرسال، على إيصال واحد']);
  assert.deepStrictEqual(plain(WORDS['wh.sd.col.on']), ['On the slip', 'على الإيصال']);
});

// Stage 2 (proposals 4 and 15, pictures 1a/1b): what another place covers, and the slips the send made.
test('the cover: what another place has free of the lines short here, from the place with the most, never more', () => {
  const data = {
    canHand: true, place: 'main', jobs: [
      { itemId: 'i2', orderNo: 'POD-1412', lines: [{ materialId: 'tee', variantId: 'white|L', name: 'White L', need: 8, shelf: 2, reserved: 2, onSlip: 2, short: 6, elsewhere: [{ placeId: 'zayed', name: 'Zayed', free: 3 }, { placeId: 'nasr', name: 'Nasr City', free: 4, keepers: ['Karim Adel'] }] }] },
      { itemId: 'i3', orderNo: 'POD-1413', lines: [{ materialId: 'mug', variantId: '', name: 'Mug', need: 2, shelf: 0, reserved: 0, onSlip: 0, short: 2, elsewhere: [] }] },
    ],
  };
  const plan = plain(S.coverPlan(data, {}, qtyOf));
  assert.deepStrictEqual(plan, [{ itemId: 'i2', orderNo: 'POD-1412', materialId: 'tee', variantId: 'white|L', name: 'White L', qty: 4, place: 'nasr', placeName: 'Nasr City', keepers: ['Karim Adel'] }], 'Nasr City has the most; 4 of the 6; the mug has nowhere');
  // Typed all it needs here: nothing to cover.
  assert.deepStrictEqual(plain(S.coverPlan(data, { [S.keyOf(S.allLines(data)[0])]: '8', [S.keyOf(S.allLines(data)[1])]: '2' }, qtyOf)), []);
  // The send carries it: 'there' with each line's place, 'stock' without; nothing when nothing is short.
  assert.deepStrictEqual(plain(S.coverBody(plan, 'there')), { how: 'there', lines: [{ itemId: 'i2', materialId: 'tee', variantId: 'white|L', qty: 4, place: 'nasr' }] });
  assert.deepStrictEqual(plain(S.coverBody(plan, 'stock')), { how: 'stock', lines: [{ itemId: 'i2', materialId: 'tee', variantId: 'white|L', qty: 4 }] });
  assert.strictEqual(S.coverBody([], 'there'), null);
  assert.strictEqual(S.coverBody(plan, 'x'), null);
});

test('the slips the send made: the sending place\'s first, then the others; none when it made none', () => {
  assert.deepStrictEqual(plain(S.madeOf({ slip: { no: 'WS-0025' }, slipsMore: [{ no: 'WS-0026', status: 'pending' }] })).map((n) => n.no), ['WS-0025', 'WS-0026']);
  assert.deepStrictEqual(plain(S.madeOf({ slip: { no: 'WS-0025' } })).map((n) => n.no), ['WS-0025']);
  assert.deepStrictEqual(plain(S.madeOf({ slipFailed: 'x' })), []);
  assert.deepStrictEqual(plain(S.madeOf(null)), []);
});

test('stage 2\'s words: both languages, the same {names}, printers & workshops named right, the picture\'s words', () => {
  const keys = Object.keys(WORDS).filter((x) => /^wh\.ws\.(st\.pending|pendingH|pendingSub|keeperOf|waitsFor|waitsStock|stale|hand|handed|askedBy)$/.test(x) || x.startsWith('wh.todo.toHand'));
  assert.strictEqual(keys.length, 16, keys.join(' '));
  for (const key of [...keys, ...Object.keys(WORDS).filter((x) => x.startsWith('wh.sd.'))]) {
    const [en, ar] = WORDS[key];
    const names = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
    assert.strictEqual(names(en), names(ar), key);
    assert.ok(!/مورد/.test(ar) && !/supplier/i.test(en), key);
    assert.ok(!/مطبعة(?!\/)|المطبعة(?!\/)/.test(ar) || /المطبعة\/الورشة|المطابع والورش/.test(ar), `${key}: printers and workshops both`);
    assert.ok(!/"|«|»/.test(en), `${key}: English quotes with “…”`);
  }
  assert.strictEqual(WORDS['wh.sd.notYourPlace'], undefined, 'stage 2: whoever doesn’t work at the place sends, and the slip waits there');
  assert.deepStrictEqual(plain(WORDS['wh.sd.coverStock']), ['Transfer them to {here} first', 'تحويل لـ {here} الأول']);
  assert.deepStrictEqual(plain(WORDS['wh.sd.coverThere']), ['{place} hands them to the printer or workshop', '{place} تسلّمهم للمطبعة/الورشة']);
  assert.deepStrictEqual(plain(WORDS['wh.ws.hand']), ['Hand over', 'سلّم']);
});

// Stage 3 (proposal 13, picture ni-w6b): ours free at the printer or workshop count first.
test('free at the printer: what is set aside there comes off what the line still takes; nothing short; the send says so', () => {
  const data = {
    canHand: true, place: 'main', house: { id: 'fan', houseFree: 6 }, jobs: [
      { itemId: 'i7', orderNo: 'POD-1417', lines: [{ materialId: 'tee', variantId: 'white|L', need: 4, shelf: 0, reserved: 0, onSlip: 0, houseFree: 6, fromHouse: 4, takesHouse: true, fromOrders: [{ orderNo: 'POD-1398', hoNo: 'WS-0021' }] }] },
    ],
  };
  assert.strictEqual(S.restOf(S.allLines(data)[0]), 0);
  assert.deepStrictEqual(plain(S.shortLines(data, {}, qtyOf)), [], 'not short: the 4 are at Al Fan');
  assert.deepStrictEqual(plain(S.totals(data, {}, qtyOf)), { need: 4, on: 0, lines: 1, house: 4 });
  assert.strictEqual(S.takesHouse(data), true);
  assert.strictEqual(S.takesHouse(DATA), false);
  // Half there: the rest from the shelf, short only by what neither has.
  const half = { ...data, jobs: [{ ...data.jobs[0], lines: [{ ...data.jobs[0].lines[0], need: 8, shelf: 1, onSlip: 1, fromHouse: 6, houseFree: 6 }] }] };
  assert.deepStrictEqual(plain(S.shortLines(half, {}, qtyOf)).map((l) => l.missing), [1]);
  for (const key of ['wh.sd.col.house', 'wh.sd.houseFree', 'wh.sd.fromOrder', 'wh.sd.takes', 'wh.sd.fromHouse', 'wh.sd.asideNote', 'wh.sd.noSlipHouse', 'wh.sd.asideMade', 'wh.ws.tagAside', 'wh.ws.tagFree']) assert.ok(WORDS[key], key);
  assert.deepStrictEqual(plain(WORDS['wh.sd.noSlipHouse']), ['No slip: the pieces are already there.', 'مفيش إيصال: القطع عندهم أصلًا.']);
});

// #282 (the UI/UX account's faults, 4 Dec, points 1 to 8) and #265: the slip block's words and numbers.
test('#282 point 1: «لـ» never glued to a name, an order or a count (a no-break space keeps it beside what follows)', () => {
  const keys = Object.keys(WORDS).filter((x) => x.startsWith('wh.sd.'));
  for (const key of keys) assert.ok(!/لـ[^ «]/.test(WORDS[key][1]), `${key}: ${WORDS[key][1]}`);
  for (const key of ['wh.sd.oneSlip', 'wh.sd.oneSlipNoQty', 'wh.sd.made', 'wh.sd.madeNoQty', 'wh.sd.madeWait', 'wh.sd.madeWaitNoQty']) assert.ok(WORDS[key][1].includes('لـ {house}'), key);
  assert.strictEqual(WORDS['wh.sd.oneSlip'][1], 'إيصال تسليم واحد لـ {house}: {pieces}، من غير أسعار.');
  assert.strictEqual(WORDS['wh.sd.asideMade'][1], 'اتخصص {pieces} لـ {order} عند {house}، على {no}: مفيش حاجة اتحركت.');
});

test('#282 point 4: reserved for it (and held by waste) counted by the number: «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة»', () => {
  assert.strictEqual(WORDS['wh.sd.reserved'], undefined, 'the one-form word is gone');
  assert.deepStrictEqual([1, 2, 3, 10, 11, 0, 1.5].map(S.formOf), ['one', 'two', 'few', 'few', 'many', 'many', 'many']);
  const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const said = (base, n, lang) => WORDS[`${base}.${S.formOf(n)}`][lang === 'ar' ? 1 : 0].replace('{n}', lang === 'ar' ? AR(n) : String(n));
  assert.deepStrictEqual([1, 2, 3, 11].map((n) => said('wh.sd.reserved', n, 'ar')), ['قطعة واحدة منهم محجوزة ليه', 'قطعتين منهم محجوزين ليه', '٣ قطع منهم محجوزين ليه', '١١ قطعة منهم محجوزين ليه']);
  assert.deepStrictEqual([1, 2, 3, 11].map((n) => said('wh.sd.reserved', n, 'en')), ['1 of them reserved for it', '2 of them reserved for it', '3 of them reserved for it', '11 of them reserved for it']);
  assert.deepStrictEqual([1, 2, 5].map((n) => said('wh.sd.held', n, 'ar')), ['قطعة واحدة منهم هالك مستني الإدارة', 'قطعتين منهم هالك مستني الإدارة', '٥ قطع منهم هالك مستني الإدارة']);
  assert.ok(!/'wh\.sd\.reserved'/.test(read('admin-warehouse-send.js')), 'never the one form');
});

test('#282 point 5: the box starts with the page\'s digits (Arabic-Indic in Arabic), which the kit reads back', () => {
  assert.deepStrictEqual([1, 12, 100, 1000, 2.5, 0].map((n) => S.digitsOf(n, true)), ['١', '١٢', '١٠٠', '١٠٠٠', '٢٫٥', '٠']);
  assert.deepStrictEqual([1, 1000, 2.5].map((n) => S.digitsOf(n, false)), ['1', '1000', '2.5']);
  assert.deepStrictEqual([S.digitsOf(null, true), S.digitsOf('', true)], ['', '']);
  for (const n of [1, 100, 1000, 2.5]) assert.strictEqual(qtyOf(S.digitsOf(n, true), { min: 0 }), n, 'read back as the same number (never grouped)');
});

test('#282 point 6: the shelf as «المخزن» shows it; what waste waiting holds never goes on the slip', () => {
  assert.strictEqual(S.freeOf({ shelf: 30, wasteHeld: 1 }), 29);
  assert.strictEqual(S.freeOf({ shelf: 30 }), 30);
  assert.strictEqual(S.freeOf({}), null, 'not seen: nothing to check against');
  assert.strictEqual(WORDS['wh.sd.overHeld'][1], 'أكتر من المتاح');
});

test('#282 point 8: in English the place\'s storekeeper is “the storekeeper at {place}”, never “Warehouse’s storekeeper”', () => {
  assert.deepStrictEqual(plain(WORDS['wh.sd.keeperOf']), ['the storekeeper at {place}', 'أمين {place}']);
  assert.strictEqual(WORDS['wh.sd.tickKeeper'][0], 'Send the blanks’ slip with it, for the storekeeper at {place} to hand over');
  for (const key of Object.keys(WORDS).filter((x) => x.startsWith('wh.sd.'))) assert.ok(!/\{place\}[’']s/.test(WORDS[key][0]), key);
});

test('#282 points 2, 3 and 7, #265: the block\'s styles: codes and order numbers whole, a box for 4 digits, «اطبع» on its own row', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-warehouse-ws.css'), 'utf8');
  assert.match(css, /\.whm \.whs-block bdi\.l\{white-space:nowrap\}/);
  assert.match(css, /\.whm table\.wt\.whs-t td\.whs-o\{white-space:nowrap\}/);
  const box = css.match(/\.whm input\.whs-q\{([^}]*)\}/)[1];
  assert.match(box, /min-width:64px/);
  assert.match(box, /(^|;)width:72px/, 'its own width, never the squeezed cell\'s');
  assert.match(css, /\.whm \.whs-print\{display:flex/);
  const src = read('admin-warehouse-send.js');
  assert.ok(src.includes('<div class="whs-print">${k.btn(`🖨️'), 'the print button after the sentence, not inside it');
  assert.ok(src.includes("[t('wh.col.order'), 'whs-o']"));
});
