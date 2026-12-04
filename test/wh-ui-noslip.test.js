'use strict';

// A job done with no slip on «المخزن»'s screens (public/js/admin-warehouse-noslip.js; picture 2 «خلصت» من غير إيصال,
// ni-w2, proposal 7; W-96): the pure helpers (the to-do's words by the count and the places, who may press the two
// buttons, the other places «مش من رفنا» offers, the shelf before and after, the moves merged), what the home's to-do,
// the card and a move draw (with a stand-in kit), the words (both languages, the picture's own, the site's wording)
// and the styles (inside «المخزن»).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const SRC = read('js/admin-warehouse-noslip.js');
const plain = (x) => JSON.parse(JSON.stringify(x));
const base = { Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent };
const window = {};
vm.runInNewContext(read('js/admin-warehouse.js'), { ...base, window });
const AW = window.AdminWarehouse;
vm.runInNewContext(SRC, { ...base, window });
const H = window.AdminWarehouseNoSlip.helpers;
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-warehouse.js', 'i18n-admin-warehouse-noslip.js']) vm.runInNewContext(read(`js/${f}`), { window: w });
  return w.POD_STRINGS;
})();
const OWN = (() => { const w = { POD_STRINGS: {} }; vm.runInNewContext(read('js/i18n-admin-warehouse-noslip.js'), { window: w }); return w.POD_STRINGS; })();

// The picture's day: POD-1401 (black S × 2, Al Nour, sent 15 Dec with no slip, marked by Ahmed Fawzy; Main's shelf 12
// now, 14 before) and POD-1404 (one mug).
const ROWS = [
  { itemId: 'i1', orderNo: 'POD-1401', productName: { en: 'Classic T-shirt', ar: 'تيشيرت كلاسيك' }, count: 2, at: '2026-12-17T08:10:00.000Z', by: 'أحمد فوزي', house: { houseId: 'nour', partyId: 'h-nour', houseName: 'مطبعة النور', partyName: { en: 'Al Nour print shop', ar: 'مطبعة النور' }, sentAt: '2026-12-15T09:00:00.000Z' }, lines: [{ materialId: 'tee', variantId: 'black|S', qty: 2, moveId: 'm1', shelf: 12 }] },
  { itemId: 'i2', orderNo: 'POD-1404', productName: { en: 'White ceramic mug', ar: 'مج سيراميك أبيض' }, count: 1, at: '2026-12-16T15:40:00.000Z', by: 'أحمد فوزي', house: { houseId: 'nour', partyId: 'h-nour', houseName: 'مطبعة النور', partyName: { en: 'Al Nour print shop', ar: 'مطبعة النور' }, sentAt: '2026-12-14T09:00:00.000Z' }, lines: [{ materialId: 'mug', variantId: '', qty: 1, moveId: 'm2', shelf: 30 }] },
];
const ONE = { several: false, list: [{ id: 'main', name: { en: 'Warehouse', ar: 'المخزن' }, production: true }], production: 'main', mine: null, at: ['main'] };
const TWO = { several: true, list: [{ id: 'main', name: { en: 'Main', ar: 'الرئيسي' }, production: true }, { id: 'p-nasr', name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' } }, { id: 'p-old', name: { en: 'Old', ar: 'القديم' }, archived: true }], production: 'main', mine: null, at: ['main', 'p-nasr'] };

test('loads without a page: the helpers only', () => {
  assert.deepStrictEqual(Object.keys(window.AdminWarehouseNoSlip), ['helpers']);
});

test('the to-do\'s words: by the pieces (the orders\' own count) and the shelf they were all taken from', () => {
  assert.deepStrictEqual(['one', 'two', 'few', 'few', 'many', 'many'], [1, 2, 3, 10, 11, 2.5].map(H.formOf));
  assert.strictEqual(H.piecesOf(ROWS), 3);
  assert.deepStrictEqual(plain(H.todoKeys(ROWS)), { title: 'wh.ns.todo.few', sub: 'wh.ns.todoSub', go: 'wh.ns.review', place: 'main' });
  assert.deepStrictEqual(plain(H.todoKeys([ROWS[1]])), { title: 'wh.ns.todo.one', sub: 'wh.ns.todoSubOne', go: 'wh.ns.reviewOne', place: 'main' });
  const nasr = { ...ROWS[0], placeId: 'p-nasr', lines: [{ ...ROWS[0].lines[0], placeId: 'p-nasr' }] };
  assert.deepStrictEqual(plain(H.allPlaces([ROWS[0], nasr])), ['main', 'p-nasr']);
  assert.deepStrictEqual(plain(H.todoKeys([ROWS[0], nasr])), { title: 'wh.ns.todo.few', sub: 'wh.ns.todoSubOurs', go: 'wh.ns.review', place: null });
  assert.strictEqual(H.todoKeys(ROWS, 2).title, 'wh.ns.todo.two', 'the server\'s count when it says one');
});

test('who may press the two buttons: Management; else «يسلّم للمطابع والورش ويستلم منهم» where its blanks were taken', () => {
  const nasr = { ...ROWS[0], placeId: 'p-nasr', lines: [{ ...ROWS[0].lines[0], placeId: 'p-nasr' }] };
  const has = (...p) => (x) => p.includes(x);
  assert.ok(H.canAct(ROWS[0], { owner: true }));
  assert.ok(H.canAct(ROWS[0], { has: has('wh', 'wh.workshop') }), 'one place: every place is his');
  assert.ok(!H.canAct(ROWS[0], { has: has('wh', 'wh.qty') }), 'Operations: sees it, no buttons');
  assert.ok(H.canAct(nasr, { has: has('wh.workshop'), mine: ['p-nasr'] }));
  assert.ok(!H.canAct(nasr, { has: has('wh.workshop'), mine: ['main'] }));
});

test('«مش من رفنا»: another of our places only with several, open, not its own, where the person works; what it sends', () => {
  assert.deepStrictEqual(plain(H.otherPlaces(ROWS[0], ONE)), []);
  assert.deepStrictEqual(plain(H.otherPlaces(ROWS[0], TWO)).map((p) => p.id), ['p-nasr']);
  assert.deepStrictEqual(plain(H.otherPlaces(ROWS[0], { ...TWO, mine: ['main'] })), [], 'he doesn\'t work at Nasr City');
  assert.deepStrictEqual(plain(H.notOursBody('i1', 'house', 'p-nasr')), { itemId: 'i1' });
  assert.deepStrictEqual(plain(H.notOursBody('i1', 'other', 'p-nasr')), { itemId: 'i1', place: 'p-nasr' });
  assert.deepStrictEqual(plain(H.notOursBody('i1', 'other', '')), { error: 'wh.ns.pickFirst' });
});

test('the shelf before and after (the numbers: only when the server sent them); the moves merged, newest first', () => {
  assert.deepStrictEqual(plain(H.beforeAfter(ROWS[0].lines[0])), { before: 14, after: 12 }, 'the picture: 14 → 12');
  assert.strictEqual(H.beforeAfter({ materialId: 'tee' }), null, 'without «يشوف الكميات»');
  const notes = [{ id: 'a', at: '2026-12-17T09:30:00.000Z' }, { id: 'b', at: '2026-12-10T09:00:00.000Z' }];
  const ns = [{ id: 'ns-i1', noSlip: true, at: '2026-12-17T08:10:00.000Z' }];
  assert.deepStrictEqual(plain(H.merge(notes, ns).map((n) => n.id)), ['a', 'ns-i1', 'b']);
  assert.deepStrictEqual(plain(H.merge(null, null)), []);
  assert.ok(H.isAfter({ type: 'handover', afterUse: true }));
  assert.ok(!H.isAfter({ type: 'issue', afterUse: true }), '«اتصرف بدون إذن»\'s own, as before');
});

// ---------- What it draws, with a stand-in kit ----------
function draw({ lang = 'ar', qty = true, perms = ['wh', 'wh.workshop'], owner = false, where = ONE, rows = ROWS } = {}) {
  const L = lang === 'ar' ? 1 : 0;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const items = [{ id: 'tee', name: 'تيشيرت قطن سادة', lines: [{ id: 'black|S', color: { en: 'Black', ar: 'أسود' }, size: 'S' }] }, { id: 'mug', name: 'مج أبيض سادة', lines: [{ id: '' }] }];
  const tr = (v) => (v && typeof v === 'object' ? v[lang] || v.en || '' : v == null ? '' : String(v));
  const kit = {
    t: (k, p = {}) => String((WORDS[k] || [k, k])[L]).replace(/\{(\w+)\}/g, (m, x) => (p[x] != null ? p[x] : m)),
    esc, tr, ar: () => L === 1, num: (n) => new Intl.NumberFormat(L ? 'ar-EG' : 'en-US').format(n),
    day: (d) => `D${d}`, todayOf: (d) => d.toISOString().slice(0, 10), when: () => 'WHEN', who: (n) => n || 'Mgmt',
    has: (p) => perms.includes(p), owner: () => owner, seesQty: () => qty,
    code: (c) => `<bdi class="l">${esc(c)}</bdi>`, tag: (x, cls = '') => `<span class="tg ${cls}">${esc(x)}</span>`, ico: (e) => e,
    btn: (label, attrs = '', cls = '') => `<button type="button" class="btn ${cls}" ${attrs}>${esc(label)}</button>`,
    row: (icon, title, sub = '', side = '', attrs = '') => `<div class="wrow" ${attrs}>${icon}<b>${title}</b><small>${sub}</small>${side}</div>`,
    rule: (i, html, cls = '') => `<div class="rule ${cls}">${html}</div>`,
    dots: (parts) => AW.helpers.joinDots(parts, L === 1),
    itemOf: (id) => items.find((m) => m.id === id) || null,
    lineOf: (m, vid) => (m ? m.lines.find((l) => l.id === (vid || '')) || null : null),
    linePart: (l) => (l ? [tr(l.color), tr(l.size)].filter(Boolean).join(' ') : ''),
    ourName: (id) => tr(((where.list || []).find((p) => p.id === id) || {}).name), placeName: () => '', partyName: () => '',
    where: () => where, home: () => ({ todo: { noSlip: rows.length, noSlipPieces: H.piecesOf(rows) }, noSlip: rows }), ltr: (x) => x,
  };
  const win = { AdminWarehouse: { kit: () => kit } };
  vm.runInNewContext(SRC, { ...base, window: win, document: { addEventListener() {}, querySelector() { return null; } } });
  return { kit, NS: win.AdminWarehouseNoSlip };
}

test('the home\'s to-do and the card, as the picture (Arabic, with the numbers)', () => {
  const { kit, NS } = draw();
  const todo = NS.todoRow(kit);
  assert.match(todo, /data-wh-ns-todo/);
  assert.match(todo, /٣ قطع اتسلّموا للمطبعة\/الورشة من غير إيصال/);
  assert.match(todo, /اتاخدوا من رف المخزن لما اتعلّموا «سليمة ✓»\. أكّدهم أو صحّحهم\./);
  assert.match(todo, /data-wh-ns-review>راجعهم</);
  const card = NS.card(kit);
  assert.match(card, /id="wh-ns-card"/);
  assert.match(card, /<b><bdi class="l">POD-1401<\/bdi>، تيشيرت كلاسيك أسود S × ٢<\/b><span class="tg amber">اتسلّم للمطبعة\/الورشة من غير إيصال<\/span>/);
  assert.match(card, /عند مطبعة النور: اتبعت D2026-12-15 من غير إيصال<br>رجعت سليمة WHEN · علّمها أحمد فوزي/);
  assert.match(card, /📦 اتاخدوا من رف المخزن: أسود S ١٤ ← <b>١٢<\/b>/);
  assert.match(card, /📦 اتاخد من رف المخزن: مج أبيض سادة ٣١ ← <b>٣٠<\/b>/, 'one piece; a stock item with one line by its name');
  assert.match(card, /POD-1404<\/bdi>، مج سيراميك أبيض × ١/);
  assert.strictEqual((card.match(/data-wh-ns-confirm=/g) || []).length, 2);
  assert.match(card, /data-wh-ns-confirm="i1">أكّد: اعمل الإيصال بعد كده</);
  assert.match(card, /data-wh-ns-no="i1">مش من رفنا</);
  assert.match(card, /<b>مفيش حاجة بتقف:<\/b>/);
  assert.match(card, /<b>«مش من رفنا»<\/b> بيرجّع القطع للرف: مثلًا المطبعة\/الورشة استعملت خامتها السادة\./, 'one place: no «مكان تاني»');
  assert.ok(!/⭐/.test(card), 'one place: no star');
});

test('the card in English, with several places; without the numbers; without «يسلّم للمطابع والورش» no buttons', () => {
  let { kit, NS } = draw({ lang: 'en', where: TWO });
  let card = NS.card(kit);
  assert.match(card, /POD-1401<\/bdi> · Classic T-shirt Black S × 2/);
  assert.match(card, /At Al Nour print shop: sent D2026-12-15 with no slip<br>Back good WHEN · marked by أحمد فوزي/);
  assert.match(card, /📦 Taken from Main’s shelf <span class="pl-star" aria-hidden="true">⭐<\/span>: Black S 14 → <b>12<\/b>/);
  assert.match(card, /or they went from another place \(you pick it\)/);
  assert.match(NS.todoRow(kit), /3 pieces handed to a printer or workshop with no slip.*Taken from Main’s shelf when they were marked “Good ✓”/);
  ({ kit, NS } = draw({ qty: false, rows: ROWS.map((r) => ({ ...r, lines: r.lines.map(({ qty, shelf, ...l }) => l) })) }));
  card = NS.card(kit);
  assert.match(card, /📦 اتاخدوا من رف المخزن<\/p>/);
  assert.ok(!/←/.test(card), 'no numbers');
  ({ kit, NS } = draw({ perms: ['wh', 'wh.qty'] }));
  card = NS.card(kit);
  assert.ok(!/data-wh-ns-confirm|data-wh-ns-no/.test(card), 'Operations: no buttons');
  assert.match(card, /اللي بيسلّم للمطابع والورش هنا هيأكّدها/);
  assert.match(draw({ owner: true, perms: [] }).NS.card(draw({ owner: true, perms: [] }).kit), /data-wh-ns-confirm/, 'Management always');
  assert.strictEqual(draw({ rows: [] }).NS.card(draw({ rows: [] }).kit), '', 'nothing flagged: no card');
});

test('a stock item\'s moves: «من غير إيصال», the order, at the printer; a slip after the fact says «بعد التسليم»', () => {
  const { kit, NS } = draw();
  const n = { noSlip: true, id: 'ns-i1', type: 'noslip', at: ROWS[0].at, by: 'أحمد فوزي', orderNo: 'POD-1401', partyId: 'h-nour', houseName: { en: 'Al Nour print shop', ar: 'مطبعة النور' }, lines: [{ materialId: 'tee', variantId: 'black|S', qty: 2 }] };
  const r = NS.tableRow(kit, n, { lines: 'أسود S', place: '<span class="itp-tag">📍 المخزن</span>', qty: true });
  assert.strictEqual(r.cls, 'ns-flag');
  assert.match(r.cells[0], /—<\/span> <span class="tg amber">من غير إيصال<\/span>/);
  assert.match(r.cells[1], /أسود S × ٢ لـ <bdi class="l">POD-1401<\/bdi><small>عند مطبعة النور · اتسلّم للمطبعة\/الورشة من غير إيصال<\/small>/);
  assert.deepStrictEqual(plain(r.cells.slice(3)), ['أحمد فوزي', 'WHEN', '<bdi class="l">−٢</bdi>']);
  assert.strictEqual(NS.tableRow(kit, n, { lines: 'أسود S', qty: false }).cells.length, 5);
  const c = NS.cardRow(kit, n, { lines: 'أسود S' });
  assert.match(c, /<span class="tg red" dir="ltr">−٢<\/span>/);
  assert.match(c, /من غير إيصال<\/span>، <bdi>POD-1401<\/bdi>/);
  assert.match(c, /أسود S، عند مطبعة النور، أحمد فوزي، WHEN/);
  assert.strictEqual(NS.afterTag(kit), '<span class="tg amber">بعد التسليم</span>');
});

test('the words: both languages, the same {names}, the picture\'s own, a printer or workshop (never a supplier), “…” quotes', () => {
  const keys = Object.keys(OWN);
  assert.ok(keys.length >= 40, `${keys.length} words`);
  for (const k of keys) {
    assert.ok(k.startsWith('wh.ns.'), k);
    const [en, ar] = OWN[k];
    assert.ok(en && ar, `${k} in both`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${k}: the same {names}`);
    assert.ok(!/supplier/i.test(en) && !/مورد/.test(ar), `${k}: no supplier`);
    assert.ok(!/[«»"]/.test(en), `${k}: English quotes “…”`);
    assert.ok(!/مطبع/.test(ar) || /المطبعة\/الورشة|للمطبعة\/الورشة|المطابع والورش|للمطابع والورش|مطبعة النور/.test(ar), `${k}: «المطبعة/الورشة», not a printer alone`);
    assert.ok(!/printer/i.test(en) || /printers? (or|&|and) workshops?/i.test(en), `${k}: "printer or workshop"`);
    assert.ok(!/· ?[0-9٠-٩{]|[0-9٠-٩}] ?·/.test(ar), `${k}: no «·» by a number`);
    assert.ok(!/(^|[^ل])خامات/.test(ar), `${k}: «الخامة» for the blanks`);
  }
  // Every key the screen uses (and the counted forms).
  const used = new Set([...SRC.matchAll(/'(wh\.ns\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')));
  for (const f of ['one', 'two', 'few', 'many']) used.add(`wh.ns.todo.${f}`);
  for (const k of used) assert.ok(OWN[k], `${k} has words`);
  // The picture's words.
  const W = (k) => plain(OWN[k]);
  assert.deepStrictEqual(W('wh.ns.flag'), ['Handed to the printer or workshop with no slip', 'اتسلّم للمطبعة/الورشة من غير إيصال']);
  assert.deepStrictEqual(W('wh.ns.todo.few'), ['{n} pieces handed to a printer or workshop with no slip', '{n} قطع اتسلّموا للمطبعة/الورشة من غير إيصال']);
  assert.deepStrictEqual(W('wh.ns.todoSub'), ['Taken from {place}’s shelf when they were marked “Good ✓”. Confirm them or put them right.', 'اتاخدوا من رف {place} لما اتعلّموا «سليمة ✓». أكّدهم أو صحّحهم.']);
  assert.deepStrictEqual(W('wh.ns.review'), ['Review them', 'راجعهم']);
  assert.deepStrictEqual(W('wh.ns.confirm'), ['Confirm: make the slip after the fact', 'أكّد: اعمل الإيصال بعد كده']);
  assert.deepStrictEqual(W('wh.ns.no'), ['Not from our shelf', 'مش من رفنا']);
  assert.deepStrictEqual(W('wh.ns.whyHouse')[1], 'المطبعة/الورشة استعملت خامتها السادة');
  assert.deepStrictEqual(W('wh.ns.tag'), ['No slip', 'من غير إيصال']);
  assert.deepStrictEqual(W('wh.ns.after'), ['After the hand-over', 'بعد التسليم']);
});

test('the styles stay inside «المخزن»; the page loads the words, the styles and the screen after «المخزن»\'s', () => {
  const css = read('css/admin-warehouse-noslip.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = css.replace(/@media[^{]+\{/g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean).flatMap((s) => s.split(',').map((x) => x.trim()));
  assert.ok(sels.length > 10);
  // (But the order card's line in «كل الطلبات», picture ni-w2's «وعلى الطلب»: under .ord-items .ord-noslip only.)
  for (const s of sels) assert.ok(s.startsWith('.whm ') || s.startsWith('.ord-items .ord-noslip'), `«${s}» is inside «المخزن»`);
  const html = read('admin.html');
  for (const f of ['/css/admin-warehouse-noslip.css', '/js/i18n-admin-warehouse-noslip.js', '/js/admin-warehouse-noslip.js']) assert.ok(html.includes(f), f);
  assert.ok(html.indexOf('/js/admin-warehouse.js') < html.indexOf('/js/admin-warehouse-noslip.js'), 'after «المخزن»\'s kit');
  assert.ok(html.indexOf('/js/i18n-admin-warehouse-noslip.js') < html.indexOf('/js/admin-warehouse-noslip.js'), 'the words first');
});
