'use strict';

// «المخزن» → «جرد» (public/js/admin-warehouse-count.js; picture wh-6) and the warehouse's cards in «الموافقات»
// (public/js/admin-warehouse-decide.js; wh-6 and the gap card of wh-5); docs/warehouse/how-it-works.md §5 "Control"
// and "The first count", W-17, W-48 to W-53, W-61 to W-66. The pure helpers: which count the card shows, how far it
// is, what is saved (any digits), what waits for Management, the lines busy in another count, the first count of an
// item (every size and colour), waste as typed; a workshop gap in numbers and shared piece by piece, a counted line's
// last move and last count. And the words, the styles, and the Approvals tab's hook.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const window = {};
const ctx = { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
vm.runInNewContext(read('js/admin-warehouse.js'), ctx);
vm.runInNewContext(read('js/admin-warehouse-count.js'), ctx);
vm.runInNewContext(read('js/admin-warehouse-decide.js'), ctx);
const C = window.AdminWarehouseCount.helpers;
const D = window.AdminWarehouseDecide.helpers;
const qtyOf = window.AdminWarehouse.helpers.qtyOf;
const plain = (x) => JSON.parse(JSON.stringify(x));
const k = C.keyOf;
const COUNT_SRC = read('js/admin-warehouse-count.js');
const DECIDE_SRC = read('js/admin-warehouse-decide.js');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-warehouse-count.js'), { window: w });
  return w.POD_STRINGS;
})();

test('loads without a page: the helpers only (nothing registered, no part drawn)', () => {
  assert.strictEqual(typeof C.currentCount, 'function');
  assert.strictEqual(typeof D.gapNums, 'function');
  assert.strictEqual(window.AdminWarehouseDecide.draw, undefined, 'no page: no drawing');
  assert.strictEqual(C.keyOf('m', undefined), C.keyOf('m', ''));
  assert.strictEqual(C.keyOf('m', 'white|L'), D.keyOf('m', 'white|L'), 'the two files name a line the same way');
  // (A key goes into an HTML attribute: a NUL there would come back as U+FFFD, and the line would not be found.)
  assert.doesNotMatch(C.keyOf('m', 'white|L'), /[\u0000-\u001f]/);
  assert.notStrictEqual(C.keyOf('a|b', ''), C.keyOf('a', 'b|'));
});

// Three counts open: chosen lines, the month's, the week's spot check (one line left), and one done.
const L = (m, v, status, extra = {}) => ({ materialId: m, variantId: v, status, ...extra });
const DATA = {
  open: [
    { id: 'c-free', no: 'CNT-0003', kind: 'free', status: 'open', lines: [L('mug', '', 'open')] },
    { id: 'c-month', no: 'CNT-0002', kind: 'month', status: 'open', lines: [L('tee', 'white|M', 'open'), L('tee', 'white|L', 'waiting', { counted: 4 })] },
    { id: 'c-spot', no: 'CNT-0004', kind: 'spot', status: 'open', lines: [L('tee', 'black|M', 'ok', { counted: 7 }), L('carton', '', 'recount', { tries: 1 })] },
    { id: 'c-wait', no: 'CNT-0005', kind: 'free', status: 'waiting', lines: [L('ink', '', 'waiting', { counted: 1 }), L('tape', '', 'ok', { counted: 3 })] },
  ],
  done: [{ id: 'c-old', no: 'CNT-0001', kind: 'month', status: 'done', lines: [L('tee', 'white|M', 'applied', { counted: 9 })] }],
};

test('the count the card shows: the one asked for, else the week\'s, the month\'s, then chosen lines with lines left', () => {
  assert.strictEqual(C.currentCount(DATA, 'c-old').id, 'c-old', 'asked for by its id, even done');
  assert.strictEqual(C.currentCount(DATA, 'gone').id, 'c-spot', 'an id no longer there: the first with lines left');
  assert.strictEqual(C.currentCount(DATA).id, 'c-spot', 'the spot check first (a line to count again)');
  assert.strictEqual(C.currentCount({ open: DATA.open.slice(0, 2) }).id, 'c-month');
  assert.strictEqual(C.currentCount({ open: [DATA.open[3]] }), null, 'only waiting for Management: nothing to count');
  assert.strictEqual(C.currentCount({ open: [], done: [], one: { id: 'x', lines: [] } }, 'x').id, 'x', 'one fetched by its id');
  assert.strictEqual(C.currentCount(null), null);
});

test('how far a count is: lines saved, or typed now, of all of them', () => {
  assert.deepStrictEqual(plain(C.progress(DATA.open[1])), { done: 1, total: 2 });
  assert.deepStrictEqual(plain(C.progress(DATA.open[1], { [k('tee', 'white|M')]: '١٢' })), { done: 2, total: 2 });
  assert.deepStrictEqual(plain(C.progress(DATA.open[1], { [k('tee', 'white|M')]: '  ' })), { done: 1, total: 2 }, 'spaces are not a count');
  assert.deepStrictEqual(plain(C.progress(DATA.open[2])), { done: 1, total: 2 }, 'a line to count again is not done');
  assert.deepStrictEqual(plain(C.progress(null)), { done: 0, total: 0 });
});

test('what is saved: the open lines typed, in any digits, 0 allowed; a word or a minus is refused, a saved line never sent again', () => {
  const n = { lines: [L('tee', 'white|M', 'open'), L('tee', 'white|L', 'recount'), L('mug', '', 'open'), L('cap', '', 'ok')] };
  const r = C.toSave(n, { [k('tee', 'white|M')]: '١٢', [k('tee', 'white|L')]: '0', [k('mug', '')]: '', [k('cap', '')]: '5' }, qtyOf);
  assert.deepStrictEqual(plain(r), { lines: [{ materialId: 'tee', variantId: 'white|M', counted: 12 }, { materialId: 'tee', variantId: 'white|L', counted: 0 }], bad: [] });
  const bad = C.toSave(n, { [k('tee', 'white|M')]: 'twelve', [k('mug', '')]: '-1', [k('tee', 'white|L')]: '2٫5' }, qtyOf);
  assert.deepStrictEqual(plain(bad.bad), [k('tee', 'white|M'), k('mug', '')]);
  assert.deepStrictEqual(plain(bad.lines), [{ materialId: 'tee', variantId: 'white|L', counted: 2.5 }]);
  assert.deepStrictEqual(plain(C.toSave(n, {}, qtyOf)), { lines: [], bad: [] });
});

test('after saving: what matched, the differences (waiting, put in, rejected) and the lines to count again', () => {
  const o = C.outcome({ lines: [L('a', '', 'ok'), L('b', '', 'ok'), L('c', '', 'waiting'), L('d', '', 'applied'), L('e', '', 'rejected'), L('f', '', 'recount'), L('g', '', 'open')] });
  assert.strictEqual(o.ok, 2);
  assert.deepStrictEqual(plain(o.off).map((l) => l.materialId), ['c', 'd', 'e']);
  assert.strictEqual(o.recount, 1);
});

test('the differences waiting for Management, with their counts\' numbers; the lines busy in a count (W-61)', () => {
  assert.deepStrictEqual(plain(C.waitingOf(DATA)), { lines: 2, nos: ['CNT-0002', 'CNT-0005'] });
  assert.deepStrictEqual(plain(C.waitingOf({})), { lines: 0, nos: [] });
  const busy = C.busyOf(DATA);
  assert.strictEqual(busy.get(k('tee', 'white|L')), 'CNT-0002', 'waiting for Management: still in its count');
  assert.strictEqual(busy.get(k('carton', '')), 'CNT-0004', 'to count again');
  assert.strictEqual(busy.has(k('tee', 'black|M')), false, 'counted and matching: free again');
  assert.strictEqual(busy.has(k('tape', '')), false);
});

test('W-17 the first count of an item: every size and colour it has now, 0 where there is none, nothing left empty', () => {
  const item = { id: 'tee', lines: [{ id: 'white|M' }, { id: 'white|L' }, { id: 'red|M', gone: true }, { id: '', unsplit: true }] };
  assert.deepStrictEqual(plain(C.openingLines(item)).map((l) => l.id), ['white|M', 'white|L'], 'no line gone, no stock kept unsplit');
  assert.deepStrictEqual(plain(C.openingBody(item, { 'white|M': '٣', 'white|L': '0' }, qtyOf)), {
    lines: [{ materialId: 'tee', variantId: 'white|M', counted: 3 }, { materialId: 'tee', variantId: 'white|L', counted: 0 }], missing: [], bad: [],
  });
  const half = C.openingBody(item, { 'white|M': '3' }, qtyOf);
  assert.deepStrictEqual(plain(half.missing), ['white|L']);
  assert.deepStrictEqual(plain(C.openingBody(item, { 'white|M': 'x', 'white|L': '1' }, qtyOf).bad), ['white|M']);
  const one = { id: 'carton', lines: [{ id: '' }] };
  assert.deepStrictEqual(plain(C.openingBody(one, { '': '35' }, qtyOf).lines), [{ materialId: 'carton', variantId: '', counted: 35 }]);
});

test('the word for a number of items (صنف واحد، صنفين، ٣ أصناف، ١١ صنف)', () => {
  assert.deepStrictEqual([1, 2, 3, 10, 11, 0].map(C.countWord), ['one', 'two', 'few', 'few', 'many', 'many']);
});

test('waste as typed: lines with more than 0, a reason of 2 letters or more; else which word to show', () => {
  const ok = C.wasteBody({ lines: [{ materialId: 'mug', variantId: '', qty: '٢' }], reason: '  اتكسر وهو بيتشال  ' }, qtyOf);
  assert.deepStrictEqual(plain(ok), { body: { lines: [{ materialId: 'mug', variantId: '', qty: 2 }], reason: 'اتكسر وهو بيتشال' } });
  assert.deepStrictEqual(plain(C.wasteBody({ lines: [], reason: 'broken' }, qtyOf)), { error: 'wh.cnt.w.empty' });
  assert.deepStrictEqual(plain(C.wasteBody({ lines: [{ materialId: 'mug', qty: '0' }], reason: 'broken' }, qtyOf)), { error: 'wh.cnt.w.badQty' });
  assert.deepStrictEqual(plain(C.wasteBody({ lines: [{ materialId: 'mug', qty: '' }], reason: 'broken' }, qtyOf)), { error: 'wh.cnt.w.badQty' });
  assert.deepStrictEqual(plain(C.wasteBody({ lines: [{ materialId: 'mug', qty: '1' }], reason: 'x' }, qtyOf)), { error: 'wh.cnt.w.needReason' });
  for (const key of ['wh.cnt.w.empty', 'wh.cnt.w.badQty', 'wh.cnt.w.needReason']) assert.ok(WORDS[key], key);
});

// ---------- The decisions ----------
// The picture's gap (wh-5): WS-0019 sent 20 (white M 10 + L 10), back 17 good, 2 spoiled, 1 missing; 3 pieces × 95.
const GAP = {
  id: 'n-back', no: 'WR-0019',
  lines: [{ materialId: 'tee', variantId: 'white|M', good: 9, spoiled: 1, missing: 0 }, { materialId: 'tee', variantId: 'white|L', good: 8, spoiled: 1, missing: 1 }],
  gap: { lines: [{ materialId: 'tee', variantId: 'white|M', spoiled: 1, missing: 0, cost: 95 }, { materialId: 'tee', variantId: 'white|L', spoiled: 1, missing: 1, cost: 190 }], pieces: 3, cost: 285 },
};
const HANDOVER = { lines: [{ materialId: 'tee', variantId: 'white|M', qty: 10 }, { materialId: 'tee', variantId: 'white|L', qty: 10 }] };

test('a workshop gap in numbers: the picture\'s 20 sent, 17 good, 2 spoiled, 1 missing; 3 pieces × 95 = 285', () => {
  assert.deepStrictEqual(plain(D.gapNums(GAP, HANDOVER)), { sent: 20, good: 17, spoiled: 2, missing: 1, unused: 0, pieces: 3, cost: 285, unit: 95 });
  assert.strictEqual(D.gapNums(GAP, null).sent, null, 'the hand-over not known: what was sent is not said');
  const mixed = { ...GAP, gap: { lines: [{ ...GAP.gap.lines[0], cost: 80 }, GAP.gap.lines[1]], pieces: 3, cost: 270 } };
  assert.strictEqual(D.gapNums(mixed, HANDOVER).unit, null, 'prices that differ: the total alone');
  assert.deepStrictEqual(plain(D.gapNums({ lines: [], gap: { lines: [] } }, null)), { sent: null, good: 0, spoiled: 0, missing: 0, unused: 0, pieces: 0, cost: 0, unit: null });
});

test('the gap shared piece by piece: what the workshop pays for on each line, the rest our waste; never more than was lost', () => {
  const kM = D.keyOf('tee', 'white|M');
  const kL = D.keyOf('tee', 'white|L');
  assert.deepStrictEqual(plain(D.splitLines(GAP.gap, { [kL]: '٢' }, qtyOf)), [
    { materialId: 'tee', variantId: 'white|M', house: 0, waste: 1 },
    { materialId: 'tee', variantId: 'white|L', house: 2, waste: 0 },
  ]);
  assert.deepStrictEqual(plain(D.splitLines(GAP.gap, { [kM]: '1', [kL]: '1' }, qtyOf)).map((l) => [l.house, l.waste]), [[1, 0], [1, 1]]);
  assert.strictEqual(D.splitLines(GAP.gap, { [kM]: '2' }, qtyOf), null, 'more than the line lost');
  assert.strictEqual(D.splitLines(GAP.gap, { [kL]: 'x' }, qtyOf), null);
  assert.strictEqual(D.splitLines({ lines: [] }, {}, qtyOf), null);
});

test('a counted line\'s last move and last count, from its item\'s page (newest first), never the count itself', () => {
  const line = { materialId: 'tee', variantId: 'white|M' };
  const page = { notes: [
    { id: 'c-now', type: 'count', no: 'CNT-0007', date: '2026-12-03', lines: [{ ...line, status: 'waiting' }] },
    { id: 'n-2', type: 'issue', no: 'ISS-0031', at: '2026-12-02T10:00:00Z', lines: [{ ...line, qty: 2 }] },
    { id: 'n-1', type: 'receipt', no: 'RCV-0009', at: '2026-11-30T10:00:00Z', lines: [{ ...line, qty: 20 }] },
    { id: 'c-1', type: 'count', no: 'CNT-0004', date: '2026-11-26', lines: [{ ...line, status: 'ok' }] },
    { id: 'c-0', type: 'count', opening: true, no: 'CNT-0001', date: '2026-11-20', lines: [{ ...line }] },
  ] };
  assert.deepStrictEqual(plain(D.lineHistory(page, 'c-now', line)), { move: { no: 'ISS-0031', at: '2026-12-02T10:00:00Z' }, count: { res: 'ok', date: '2026-11-26' } });
  assert.deepStrictEqual(plain(D.lineHistory({ notes: page.notes.slice(4) }, 'c-now', line)), { move: null, count: { res: 'opening', date: '2026-11-20' } });
  assert.deepStrictEqual(plain(D.lineHistory({ notes: [page.notes[1]] }, 'c-now', { materialId: 'tee', variantId: 'white|L' })), { move: null, count: null }, 'another line');
  assert.deepStrictEqual(plain(D.lineHistory(null, 'x', line)), { move: null, count: null });
});

test('the count lines waiting; what a decision did (an approve turned into "again" when the line was counted meanwhile)', () => {
  assert.deepStrictEqual(plain(D.waitingLines(DATA.open[1])).map((l) => l.variantId), ['white|L']);
  const line = { materialId: 'ink', variantId: '' };
  assert.strictEqual(D.countDone({ lines: [{ ...line, status: 'applied', decided: { decision: 'approve' } }] }, line, 'approve'), 'approve');
  assert.strictEqual(D.countDone({ lines: [{ ...line, status: 'recount', decided: { decision: 'again', stale: true } }] }, line, 'approve'), 'stale');
  assert.strictEqual(D.countDone({ lines: [{ ...line, decided: { stale: true } }] }, null, 'approve'), 'stale', 'all at once');
  assert.strictEqual(D.countDone({ lines: [] }, null, 'reject'), 'reject');
});

// ---------- Blind (W-48) ----------
test('W-48 blind: «جرد» never works out the number the system expects; it shows one only when the server sent it', () => {
  const code = COUNT_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const uses = code.split('\n').filter((l) => /\.(system|diff)\b/.test(l));
  assert.strictEqual(uses.length, 1, uses.join('\n'));
  assert.match(uses[0], /if \(l\.system != null && l\.counted != null && l\.diff != null\) head = t\('wh\.cnt\.offMg'/);
  assert.doesNotMatch(code, /shelf|available|reserved/, 'no stock numbers read on the count screen');
  assert.match(WORDS['wh.cnt.blindYou'][1], /الإدارة/);
});

// ---------- Words, styles, the Approvals hook ----------
test('the words: both languages, the same {placeholders}, every key built from a state there, none left over', () => {
  const built = [
    ...['one', 'two', 'few', 'many'].map((x) => `wh.cnt.n.${x}`),
    ...['ok', 'waiting', 'applied', 'rejected', 'recount', 'cancelled'].map((x) => `wh.cnt.st.${x}`), // (#226: cancelled)
    ...['waiting', 'applied', 'rejected'].map((x) => `wh.cnt.tail.${x}`),
    ...['ok', 'applied', 'rejected', 'waiting', 'opening'].map((x) => `wh.dec.res.${x}`),
    ...['approve', 'again', 'reject', 'stale'].map((x) => `wh.dec.done.${x}`),
    'wh.lead.count',
  ];
  const direct = [...`${COUNT_SRC}\n${DECIDE_SRC}`.matchAll(/'(wh\.(?:cnt|dec)\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((x) => !x.endsWith('.'));
  for (const key of new Set([...built, ...direct])) assert.ok(Array.isArray(WORDS[key]) && WORDS[key][0] && WORDS[key][1], key);
  const used = new Set([...built, ...direct]);
  assert.deepStrictEqual(Object.keys(WORDS).filter((x) => !used.has(x)), [], 'nothing left over');
  for (const [key, [en, ar]] of Object.entries(WORDS)) {
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), key);
    assert.doesNotMatch(en, /[«»]/, `${key}: English quotes with “…”`);
    assert.doesNotMatch(ar, /محل|المتجر|الزبون/, key);
    assert.doesNotMatch(`${en} ${ar}`, /cash on delivery|\bCOD\b|الدفع عند الاستلام/i, key);
    // («الموافقات» has no raised dot on the Arabic page.)
    if (key.startsWith('wh.dec.')) assert.doesNotMatch(ar, /·/, `${key}: no «·» in «الموافقات»`);
  }
  // The blind rule and the waste's waiting, as Management said them.
  assert.match(WORDS['wh.cnt.ruleOk'][1], /للإدارة/);
  assert.match(WORDS['wh.cnt.w.waits'][1], /للإدارة/);
  assert.match(WORDS['wh.dec.cnt.inAp'][1], /في «الموافقات»: فرق جرد/, 'the picture\'s card title');
});

test('the styles stay inside «المخزن»', () => {
  const css = read('css/admin-warehouse-count.css').replace(/\/\*[\s\S]*?\*\//g, '');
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
  assert.ok(sels.length > 40, String(sels.length));
  for (const s of sels) assert.match(s, /^\.whm[ .]/, s);
  // (Every box typed in and every button is finger-size.)
  assert.match(css, /\.whm \.whd-in\{[^}]*min-height:44px/);
  assert.match(css, /\.whm \.wcnt-find\{[^}]*min-height:44px/);
});

test('«الموافقات» shows the warehouse\'s cards (Management only), drawn by the warehouse\'s own file', () => {
  const ap = read('js/admin-approvals.js');
  assert.match(ap, /const whOn = \(\) => owner\(\) && Boolean\(window\.AdminWarehouseDecide\);/);
  // (#284: three boxes, one under the other inside #apv-wh, under the team's requests: the returned pieces, the
  // warehouse block, and the gaps booked to their printer or workshop in the «للعلم بس» fold.)
  assert.match(ap, /const wh = whOn\(\) \? `<div id="apv-wh" class="apv-stack">/);
  for (const id of ['apv-wh-r', 'apv-wh-s', 'apv-wh-c']) assert.ok(ap.includes(`<div id="${id}" hidden></div>`), id);
  assert.match(ap, /const host = \{ api: cfg\.api, onChange: whAfter \};/);
  assert.match(ap, /window\.AdminWarehouseDecide\.draw\(b, host, \{ where: 'approvals', \.\.\.opts \}\)/);
  // (Its cards count on the tab's badge; «مفيش حاجة مستنية موافقتك» shows only when nothing waits there either.)
  assert.match(ap, /const waitingCount = \(\) => all\(\)\.filter\(open\)\.length \+ whWaiting\(\);/);
  assert.match(ap, /set\('\[data-ap-empty="pending"\]', g === 'all' && S\.list && known && !team && !returns && !stock\);/);
  assert.match(ap, /if \(auto && JSON\.stringify\(S\.list\) === S\.sig\) \{ whDraw\(\); return; \}/);
  assert.match(ap, /if \(window\.AdminWarehouseDecide\) window\.AdminWarehouseDecide\.reset\(\);/);
  // (The decisions go to the warehouse's routes, not to the held requests.)
  for (const url of ['/api/admin/warehouse/approvals', '/api/admin/warehouse/gaps', '/decide`', '/api/admin/warehouse/gaps/${encodeURIComponent(id)}`', '/api/admin/warehouse/waste/${encodeURIComponent(id)}/decide`']) assert.ok(DECIDE_SRC.includes(url), url);
  const html = read('admin.html');
  for (const f of ['/css/admin-warehouse-count.css', '/js/i18n-admin-warehouse-count.js', '/js/admin-warehouse-count.js', '/js/admin-warehouse-decide.js']) assert.ok(html.includes(f), f);
  assert.ok(html.indexOf('/js/i18n-admin-warehouse-count.js') < html.indexOf('/js/admin-warehouse-count.js'), 'the words first');
});
