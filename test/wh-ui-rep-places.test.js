'use strict';

// «المخزن» → «التقارير» with several places of ours (phase 2, stage 5; pictures pl-6a and pl-6b, approved 3 Dec 2026;
// W-89, W-90 point 12): public/js/admin-warehouse-rep.js drawn from the server's answers without a browser, through the
// real core's kit. Every report asks for the place shown in the switcher; «قيمة المخزون» for every place shows each
// place, on the way between them, at printers & workshops and the whole tied to 1300, by kind per place and by item with
// a column per place; filtered to one place only that place's shelf; «ورقة الجرد» is a sheet per place with its name,
// address and shelves, printed one per page; «الراكد» names each line's place; a transfer in «حركة صنف» is out of one
// place and into the other. One place: as before. Both languages.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PUB = path.join(__dirname, '../public/js');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  // (The units' words are the finance screens': «قطعة», «رول».)
  for (const f of ['i18n-admin-finance.js', ...fs.readdirSync(PUB).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))]) vm.runInNewContext(read(`public/js/${f}`), { window: w });
  return w.POD_STRINGS;
})();
const REP_WORDS = (() => {
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(read('public/js/i18n-admin-warehouse-rep.js'), { window: w });
  return w.POD_STRINGS;
})();

// ---------- A window with no page (the dashboard's POD, enough of a document) ----------
const AR = '٠١٢٣٤٥٦٧٨٩';
const arDigits = (s) => String(s).replace(/[0-9]/g, (d) => AR[d]);
const POD = {
  lang: 'ar',
  t(key, p) {
    const pair = WORDS[key];
    if (!pair) throw new Error(`no words: ${key}`);
    const s = POD.lang === 'ar' ? arDigits(pair[1]) : pair[0];
    return p ? s.replace(/\{(\w+)\}/g, (_, k) => (p[k] == null ? '' : p[k])) : s;
  },
  esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  money: (n) => (POD.lang === 'ar' ? `${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(n)} ج.م.` : `EGP ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n)}`),
};
const window = { POD };
const document = {
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], activeElement: null,
  createElement: () => ({ setAttribute() {}, style: {} }), body: { appendChild() {} },
};
const ctx = { window, document, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise, Error, encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout };
vm.runInNewContext(read('public/js/admin-warehouse.js'), ctx);
const W = window.AdminWarehouse;
const PARTS = {};
const register = W.register;
W.register = (id, p) => { PARTS[id] = p; register(id, p); };
vm.runInNewContext(read('public/js/admin-warehouse-rep.js'), ctx);
const H = window.AdminWarehouseRep.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));

// ---------- The pictures' story (docs/warehouse/mockup-places/base.js): Main ⭐ and Nasr City ----------
const NASR = 'p-nasr';
const PLACES = [
  { id: 'main', name: { en: 'Main warehouse', ar: 'المخزن الرئيسي' }, address: 'المعادي، شارع ٩', production: true },
  { id: NASR, name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, address: 'مدينة نصر، مكرم عبيد' },
];
const STOCK = [
  { materialId: 'tee', name: 'تيشيرت قطن سادة (كلاسيك)', unit: 'piece', kind: 'blank', price: 95, at: { main: 129, [NASR]: 77 }, between: 6, houses: 20 },
  { materialId: 'mug', name: 'مج سيراميك أبيض 11oz', unit: 'piece', kind: 'blank', price: 36, at: { main: 48, [NASR]: 30 }, between: 13, houses: 0 },
  { materialId: 'film', name: 'فيلم DTF رول ٦٠ سم', unit: 'roll', kind: 'supply', price: 1450, at: { main: 3 }, between: 0, houses: 0 },
  { materialId: 'carton', name: 'كرتونة صغيرة ٢٠×٢٠', unit: 'piece', kind: 'packaging', price: 4.5, at: { main: 35, [NASR]: 120 }, between: 0, houses: 0 },
];
const r2 = (n) => Math.round(n * 100) / 100;
const qv = (q, price) => ({ qty: q, value: r2(q * price) });
/** { value, units } of the items, `qty(it)` each (as the server's total, byKind…). */
function sumU(items, qty) {
  const by = new Map();
  let value = 0;
  for (const it of items) { const q = qty(it) || 0; value += q * it.price; if (q) by.set(it.unit, (by.get(it.unit) || 0) + q); }
  return { value: r2(value), units: [...by.entries()].sort(([a]) => (a === 'piece' ? -1 : 1)).map(([unit, q]) => ({ unit, qty: q })) };
}
/** GET …/reports/value as src/wh-reports.js stockValue answers it, shown `at` (both places: whole). */
function valueAnswer(at = ['main', NASR], { way = 0 } = {}) {
  const whole = at.length === PLACES.length;
  const shownQ = (it) => at.reduce((s, p) => s + (it.at[p] || 0), 0);
  const allQ = (it) => Object.values(it.at).reduce((s, q) => s + q, 0) + it.between + it.houses + (it.materialId === 'film' ? way : 0);
  const items = STOCK.filter((it) => (whole ? allQ(it) : shownQ(it)) > 0).map((it) => {
    const ours = Object.fromEntries(at.filter((p) => it.at[p]).map((p) => [p, qv(it.at[p], it.price)]));
    const base = { materialId: it.materialId, name: it.name, unit: it.unit, kind: it.kind, shown: qv(shownQ(it), it.price), ours };
    const lines = it.materialId === 'tee' ? [{ variantId: 'white|S', code: '1001-01-01', shown: qv(at.includes('main') ? 12 : 0, 95), ours: { main: qv(12, 95), [NASR]: qv(6, 95) }, ...(whole ? { main: qv(12, 95), between: qv(6, 95), houses: qv(0, 95), way: qv(0, 95), all: qv(24, 95) } : {}) }] : [];
    return whole
      ? { ...base, main: qv(it.at.main || 0, it.price), between: qv(it.between, it.price), houses: qv(it.houses, it.price), way: qv(it.materialId === 'film' ? way : 0, it.price), all: qv(allQ(it), it.price), lines }
      : { ...base, ...(at.includes('main') ? { main: qv(it.at.main || 0, it.price) } : {}), lines };
  }).sort((a, b) => (whole ? b.all.value - a.all.value : b.shown.value - a.shown.value));
  const kinds = [...new Set(STOCK.map((it) => it.kind))];
  const kindAt = (its) => ({
    ours: Object.fromEntries(at.map((p) => [p, sumU(its, (it) => it.at[p])])),
    shown: sumU(its, shownQ),
    ...(whole ? { between: sumU(its, (it) => it.between), houses: sumU(its, (it) => it.houses), way: sumU(its, (it) => (it.materialId === 'film' ? way : 0)), all: sumU(its, allQ) } : {}),
  });
  const total = whole
    ? { main: sumU(STOCK, (it) => it.at.main), houses: sumU(STOCK, (it) => it.houses), way: sumU(STOCK, (it) => (it.materialId === 'film' ? way : 0)), between: sumU(STOCK, (it) => it.between), all: sumU(STOCK, allQ), shown: sumU(STOCK, shownQ) }
    : { shown: sumU(STOCK, shownQ), ...(at.includes('main') ? { main: sumU(STOCK, (it) => it.at.main) } : {}) };
  total.ours = Object.fromEntries(at.map((p) => [p, sumU(STOCK, (it) => it.at[p])]));
  return {
    at: '2026-12-17T10:00:00.000Z', items, whole,
    byKind: Object.fromEntries(kinds.map((k) => [k, sumU(STOCK.filter((it) => it.kind === k), whole ? allQ : shownQ)])),
    byKindAt: Object.fromEntries(kinds.map((k) => [k, kindAt(STOCK.filter((it) => it.kind === k))])),
    total, places: at.map((id) => ({ id, name: PLACES.find((p) => p.id === id).name })),
  };
}
/** The one-place answer (no `places`): as before. */
const VALUE_ONE = (() => { const v = valueAnswer(); delete v.places; return v; })();

const sheetLines = (shelf) => [
  { materialId: 'tee', variantId: 'white|S', name: 'تيشيرت قطن سادة (كلاسيك)', code: '1001-01-01', unit: 'piece', kind: 'blank', ...(shelf.tee ? { location: shelf.tee } : {}) },
  { materialId: 'mug', variantId: '', name: 'مج سيراميك أبيض 11oz', code: '1006-01-01', unit: 'piece', kind: 'blank', ...(shelf.mug ? { location: shelf.mug } : {}) },
  { materialId: 'film', variantId: '', name: 'فيلم DTF رول ٦٠ سم', code: '', unit: 'roll', kind: 'supply' },
];
const SHEET_MAIN = { placeId: 'main', name: PLACES[0].name, address: PLACES[0].address, month: '2026-12', due: '2026-12-31', noteId: null, lines: sheetLines({ tee: 'رف ١-أ', mug: 'رف ٤' }) };
const SHEET_NASR = { placeId: NASR, name: PLACES[1].name, address: PLACES[1].address, month: '2026-12', due: '2026-12-31', noteId: null, lines: sheetLines({ tee: 'رف ٢-ب', mug: 'رف ٣-أ' }) };
/** GET …/reports/count-sheet: the first sheet's fields on top, every sheet in `sheets`. */
const sheetAnswer = (sheets) => ({ ...sheets[0], sheets });

// ---------- The dashboard around the screen: the real core, its kit, a host ----------
const CALLS = [];
const HOME_ITEMS = STOCK.map((it) => ({ id: it.materialId, name: it.name, unit: it.unit, kind: it.kind, lines: [] }));
/**
 * Opens «المخزن» as someone: `perms`, the places they work in (`mine`; null: every place), the place shown, one place
 * or several (`several`).
 */
async function as({ lang = 'ar', perms = ['wh', 'wh.qty', 'wh.prices', 'wh.count'], mine = null, place = 'all', several = true } = {}) {
  POD.lang = lang;
  W.reset();
  CALLS.length = 0;
  const host = {
    can: (p) => perms.includes(p),
    access: () => ({ owner: mine === null }),
    async api(url) {
      CALLS.push(url);
      if (url.startsWith('/api/admin/warehouse?') || url === '/api/admin/warehouse') {
        const where = several ? { list: PLACES, production: 'main', several: true, place, at: place === 'all' ? PLACES.map((p) => p.id) : [place], mine } : { list: [PLACES[0]], production: 'main', several: false, place: 'main', at: ['main'], mine: null };
        return { items: HOME_ITEMS, me: { perms }, where };
      }
      return {};
    },
    toast() {},
  };
  W.init(host);
  const kit = W.kit();
  await kit.reloadHome();
  return kit;
}
/** The report `r` drawn from the answer `d`. */
const draw = (kit, r, d) => { kit.state('rep').r = r; return PARTS.rep.html(kit, { r, d, lang: POD.lang }); };
const strip = (html) => html.replace(/<\/?(b|bdi)\b[^>]*>/g, '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
const count = (s, re) => (s.match(re) || []).length;
/** A section of the report: the table after `data-wh-rep-sec="…"`. */
const section = (html, id) => { const at = html.indexOf(`data-wh-rep-sec="${id}"`); assert.ok(at > 0, `the ${id} section`); return html.slice(at, html.indexOf('</table>', at)); };
const headOf = (table) => [...table.matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
/** Prints the report open (the kit's print caught): { html, css }. */
async function printed(kit, data) {
  let out = null;
  const k = { ...kit, print: (html, o) => { out = { html, css: o.css }; } };
  await PARTS.rep.click({ target: { closest: (sel) => (sel === '[data-wh-rep-print]' ? {} : null) } }, k, data);
  assert.ok(out, 'printed');
  return out;
}
const ar = (n) => new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(n);

// ---------- The pure helpers ----------
test('the helpers: the value report\'s columns, a row\'s part in each, the whole, the sheets, a place\'s kind', () => {
  assert.deepStrictEqual(plain(H.valueCols(VALUE_ONE)), [], 'one place: the report as before');
  assert.deepStrictEqual(plain(H.valueCols(valueAnswer())), [{ key: 'ours', id: 'main' }, { key: 'ours', id: NASR }, { key: 'between' }, { key: 'houses' }]);
  assert.deepStrictEqual(plain(H.valueCols(valueAnswer(undefined, { way: 2 }))).map((c) => c.key), ['ours', 'ours', 'between', 'way', 'houses'], 'on the way from a supplier only when something is');
  assert.deepStrictEqual(plain(H.valueCols(valueAnswer([NASR]))), [{ key: 'ours', id: NASR }], 'one place shown: only its shelf');
  const tee = valueAnswer().items.find((i) => i.materialId === 'tee');
  assert.deepStrictEqual(plain(H.atCol(tee, { key: 'ours', id: NASR })), { qty: 77, value: 7315 });
  assert.deepStrictEqual(plain(H.atCol(tee, { key: 'between' })), { qty: 6, value: 570 });
  assert.strictEqual(H.atCol(tee, { key: 'ours', id: 'p-none' }), null);
  assert.strictEqual(H.sumOf(valueAnswer(), tee).value, 22040, 'every place: the whole (12,255 + 7,315 + 570 + 1,900)');
  assert.strictEqual(H.sumOf(valueAnswer([NASR]), valueAnswer([NASR]).items[0]).value, 7315, 'one place: what it holds');
  assert.strictEqual(valueAnswer().total.all.value, 30363.5, 'the pictures\' 1300');
  assert.deepStrictEqual(H.sheetsOf(sheetAnswer([SHEET_MAIN, SHEET_NASR])).map((s) => s.placeId), ['main', NASR]);
  assert.strictEqual(H.sheetsOf({ lines: [] }).length, 1, 'one place: the one sheet');
  assert.strictEqual(H.anyShelf(SHEET_MAIN.lines), true);
  assert.strictEqual(H.anyShelf(sheetLines({})), false);
  assert.deepStrictEqual(['main', 'p-nasr', 't-tr7', 'h-1', 'w-s1', 'x'].map(H.placeKind), ['main', 'ours', 'between', 'house', 'way', 'other']);
  assert.strictEqual(H.holds({ value: 0, units: [] }), false);
  assert.strictEqual(H.holds({ value: 0, units: [{ unit: 'piece', qty: 2 }] }), true);
});

test('a transfer with one place shown is «in» or «out» of it, still a move (the filter «نقل» and its words)', () => {
  assert.deepStrictEqual([H.moveGroup({ type: 'in', kind: 'transfer' }), H.moveGroup({ type: 'out', kind: 'transfer' }), H.moveGroup({ type: 'moved', kind: 'transfer' })], ['moved', 'moved', 'moved']);
  assert.deepStrictEqual([H.moveKey({ type: 'in', kind: 'transfer' }), H.moveKey({ type: 'out', kind: 'transfer' })], ['transfer', 'transfer']);
  assert.strictEqual(H.moveGroup({ type: 'in', kind: 'receipt' }), 'receipt', 'others as before');
});

// ---------- Every report asks for the place shown ----------
test('every report asks the server for the place picked in the switcher (and reloads with it)', async () => {
  const kit = await as();
  const s = kit.state('rep');
  for (const r of ['value', 'moves', 'ws', 'slow', 'sheet']) {
    s.r = r;
    s.mid = 'tee';
    CALLS.length = 0;
    await PARTS.rep.load(kit);
    assert.ok(CALLS.some((u) => u.includes('/reports/') && !u.includes('place=')), `${r}: nothing picked yet, the server's default (${CALLS})`);
  }
  await kit.pickPlace(NASR);
  for (const r of ['value', 'moves', 'ws', 'slow', 'sheet']) {
    s.r = r;
    CALLS.length = 0;
    await PARTS.rep.load(kit);
    const u = CALLS.find((x) => x.includes('/reports/'));
    assert.ok(u && /[?&]place=p-nasr(&|$)/.test(u), `${r}: ${u}`);
    if (r === 'moves') assert.match(u, /\?materialId=tee&from=\d{4}-\d{2}-01&to=\d{4}-\d{2}-\d{2}&place=p-nasr$/);
  }
});

// ---------- «قيمة المخزون» (picture pl-6a) ----------
test('pl-6a, every place (Management): a box per place, between them, at printers & workshops, the whole = 1300', async () => {
  const kit = await as();
  const html = draw(kit, 'value', valueAnswer());
  const boxes = [...html.matchAll(/<div class="wnum[^"]*"><b>([^<]*)<\/b><span>([^<]*)<\/span>/g)].map((m) => [m[2], m[1]]);
  assert.deepStrictEqual(boxes, [
    ['المخزون كله', `${ar(30363.5)} ج.م.`], ['المخزن الرئيسي ⭐', `${ar(18490.5)} ج.م.`], ['مخزن مدينة نصر', `${ar(8935)} ج.م.`],
    ['في الطريق بين أماكننا', `${ar(1038)} ج.م.`], ['عند المطابع والورش', `${ar(1900)} ج.م.`],
  ]);
  assert.match(html, /<div class="wnums wh-rep-places">/, 'five boxes in a row, as the picture');
  const text = strip(html);
  assert.ok(text.includes(`مطابق للدفاتر: رصيد حساب ١٣٠٠ «المخزون» (خامات سادة ومستلزمات إنتاج وتغليف) النهارده ${ar(30363.5)} ج.م.، نفس إجمالي التقرير.`), text);
  assert.match(text, /في الطريق بين أماكننا: ١٩ قطعة \(١٬٠٣٨ ج\.م\.\)\. التحويل مش بيتسجل في الدفاتر/);
  assert.match(text, /الكمية ٤٧٨ قطعة، ٣ رولات/, 'the whole\'s quantity per unit, never added');
  assert.match(html, /<span class="wh-rep-scope">📍 <bdi>كل الأماكن<\/bdi><\/span>/, 'the place(s) covered beside «اطبع»');
  assert.match(text, /في كل مكان من أماكننا، وفي الطريق بينهم، وعند المطابع والورش/);
  // By kind, in each place.
  const kind = section(html, 'kind');
  assert.deepStrictEqual(headOf(kind), ['النوع', 'المخزن الرئيسي', 'مخزن مدينة نصر', 'في الطريق', 'عند المطابع والورش', 'الإجمالي']);
  assert.match(strip(html), /حسب النوع، في كل مكان/);
  assert.strictEqual(count(kind, /class="wh-rep-kind"/g), 3, 'blank, supply, packaging');
  const blank = kind.slice(kind.indexOf('class="wh-rep-kind"'), kind.indexOf('</tr>', kind.indexOf('class="wh-rep-kind"')));
  assert.ok(strip(blank).includes(`${ar(13983)} ج.م.`) && strip(blank).includes(`${ar(8395)} ج.م.`) && strip(blank).includes(`${ar(25316)} ج.م.`), strip(blank));
  // By item: a column per place, on the way, at printers & workshops, then the whole.
  const item = section(html, 'item');
  assert.deepStrictEqual(headOf(item), ['الصنف', 'المخزن الرئيسي', 'مخزن مدينة نصر', 'في الطريق', 'عند المطابع والورش', 'الكمية', 'القيمة']);
  assert.strictEqual(count(item, /data-wh-rep-item=/g), 4);
  const film = item.slice(item.indexOf('data-wh-rep-item="film"'), item.indexOf('</tr>', item.indexOf('data-wh-rep-item="film"')));
  assert.strictEqual(count(film, /<span class="muted">—<\/span>/g), 3, 'the film: none at Nasr City, on the way or at workshops');
  const foot = html.slice(html.lastIndexOf('<tfoot>'));
  assert.ok(strip(foot).includes(`${ar(30363.5)} ج.م.`) && strip(foot).includes('٤٧٨ قطعة، ٣ رولات'), strip(foot));
});

test('pl-6a: the T-shirt\'s sizes × colours open with the same columns; printed with every line, the books rule on it', async () => {
  const kit = await as();
  const d = valueAnswer();
  kit.state('rep').open = { tee: true };
  const html = draw(kit, 'value', d);
  const sub = html.slice(html.indexOf('class="wh-rep-sub"'), html.indexOf('</tr>', html.indexOf('class="wh-rep-sub"')));
  assert.strictEqual(count(sub, /<td /g), 7, 'the line has every column');
  assert.ok(strip(sub).includes('١٢') && strip(sub).includes('٦'), strip(sub));
  const p = await printed(kit, { r: 'value', d });
  assert.match(p.html, /📍 كل الأماكن/);
  assert.match(p.html, /مطابق للدفاتر/);
  assert.ok(!/class="wt stack/.test(p.html), 'the print\'s tables never stack');
  assert.ok(p.html.includes('class="wh-rep-sub"'), 'every item\'s lines printed');
});

test('pl-6a, filtered to Nasr City: only its shelf (no other place, nothing on the way or at workshops, no 1300 claim)', async () => {
  const kit = await as({ place: NASR });
  const html = draw(kit, 'value', valueAnswer([NASR]));
  const boxes = [...html.matchAll(/<div class="wnum[^"]*"><b>([^<]*)<\/b><span>([^<]*)<\/span>/g)].map((m) => [m[2], m[1]]);
  assert.deepStrictEqual(boxes, [['مخزن مدينة نصر', `${ar(8935)} ج.م.`]]);
  const text = strip(html);
  assert.doesNotMatch(text, /مطابق للدفاتر|المخزن الرئيسي|عند المطابع والورش ١|في الطريق بين أماكننا:/);
  assert.match(text, /ده اللي على رف مخزن مدينة نصر بس/);
  assert.match(html, /📍 <bdi>مخزن مدينة نصر<\/bdi>/);
  assert.deepStrictEqual(headOf(section(html, 'kind')), ['النوع', 'مخزن مدينة نصر'], 'one place: no total column');
  assert.match(text, /حسب النوع /);
  assert.deepStrictEqual(headOf(section(html, 'item')), ['الصنف', 'مخزن مدينة نصر', 'الكمية', 'القيمة']);
  assert.strictEqual(count(section(html, 'item'), /data-wh-rep-item=/g), 3, 'the film isn\'t kept there');
  assert.match(text, /على رف المكان اللي ظاهر/);
});

test('pl-6a in English: the same boxes and columns, the books in words', async () => {
  const kit = await as({ lang: 'en' });
  const html = draw(kit, 'value', valueAnswer());
  const text = strip(html);
  assert.ok(text.includes('Matches the books: account 1300 “Stock” (blanks, production supplies and packaging) holds EGP 30,363.5 today, the same as this report’s total.'), text);
  assert.deepStrictEqual(headOf(section(html, 'item')), ['Item', 'Main warehouse', 'Nasr City store', 'On the way', 'At printers & workshops', 'Quantity', 'Value']);
  assert.match(text, /EGP 1,038 On the way between our places Quantity 19 pieces/);
  assert.match(text, /On the way between our places: 19 pieces \(EGP 1,038\)\. A transfer is never in the books/);
  assert.match(text, /By kind, in each place/);
  assert.match(html, /📍 <bdi>All places<\/bdi>/);
  // Something on the way from a supplier too: its own box and column, «between our places» said so.
  const way = draw(kit, 'value', valueAnswer(undefined, { way: 2 }));
  assert.deepStrictEqual(headOf(section(way, 'item')), ['Item', 'Main warehouse', 'Nasr City store', 'Between our places', 'On the way from a supplier', 'At printers & workshops', 'Quantity', 'Value']);
  assert.match(strip(way), /EGP 2,900 On the way from a supplier/);
});

test('one place (no `places` in the answer): «قيمة المخزون» exactly as before', async () => {
  const kit = await as({ several: false });
  const html = draw(kit, 'value', VALUE_ONE);
  assert.match(html, /<div class="wnums four">/);
  assert.deepStrictEqual([...html.matchAll(/<div class="wnum[^"]*"><b>[^<]*<\/b><span>([^<]*)<\/span>/g)].map((m) => m[1]), ['المخزون كله', 'على الرف عندنا', 'عند المطابع والورش', 'في الطريق']);
  for (const x of ['wh-rep-scope', 'wh-rep-h3', 'wh-rep-books', 'data-wh-rep-sec', 'wh-rep-places']) assert.ok(!html.includes(x), x);
  assert.match(html, /class="wchips wh-rep-kinds"/, 'by kind as chips, as before');
});

// ---------- «ورقة الجرد» (picture pl-6b) ----------
test('pl-6b, every place: a blind sheet per place with its name, address and shelves; printed one per page', async () => {
  const kit = await as();
  const d = sheetAnswer([SHEET_MAIN, SHEET_NASR]);
  const html = draw(kit, 'sheet', d);
  assert.strictEqual(count(html, /data-wh-rep-sheet="/g), 2);
  const nasr = html.slice(html.indexOf('>', html.indexOf(`data-wh-rep-sheet="${NASR}"`)) + 1);
  assert.match(strip(nasr), /^📍 مخزن مدينة نصر مدينة نصر، مكرم عبيد/);
  assert.deepStrictEqual(headOf(nasr), ['م', 'الصنف', 'المقاس واللون', 'الكود', 'الرف', 'الوحدة', 'العدد', 'ملاحظات']);
  assert.ok(nasr.includes('<bdi class="wh-rep-shelf">رف ٢-ب</bdi>') && nasr.includes('رف ٣-أ'), 'Nasr City\'s shelves');
  assert.ok(!nasr.includes('رف ١-أ'), 'not Main\'s');
  assert.strictEqual(count(nasr.slice(0, nasr.indexOf('</table>')), /wh-rep-blank/g), 6, 'blind: two empty columns per line');
  const text = strip(html);
  assert.match(text, /جرد أعمى: اكتب اللي على الرف/);
  assert.match(text, /ورقة لكل مكان: كل مكان ليه ورقته بالرف بتاعه، وكل ورقة بتتطبع في صفحة لوحدها/);
  assert.ok(!/expected|متوقع ?[٠-٩]/.test(text));
  const p = await printed(kit, { r: 'sheet', d });
  assert.strictEqual(count(p.html, /class="wh-rep-page"/g), 2, 'a page per place');
  assert.match(p.css, /\.wh-rep-page\+\.wh-rep-page\{break-before:page/, 'each place\'s sheet starts a printed page');
  const pages = p.html.split('class="wh-rep-page"').slice(1);
  assert.match(strip(pages[0]), /ورقة جرد آخر الشهر 📍 المخزن الرئيسي، المعادي، شارع ٩ جرد ديسمبر ٢٠٢٦، آخر ميعاد ٣١ ديسمبر/);
  assert.match(strip(pages[1]), /📍 مخزن مدينة نصر، مدينة نصر، مكرم عبيد/);
  for (const pg of pages) {
    assert.match(pg, /class="wh-rep-sig"/, 'who counted and who checked, on each page');
    assert.ok(!/class="wt stack/.test(pg));
  }
  assert.ok(pages[1].includes('رف ٢-ب') && !pages[1].includes('رف ١-أ'));
});

test('pl-6b, filtered to Nasr City: its sheet, named under the title; «كل الأماكن» gives one each (said)', async () => {
  const kit = await as({ place: NASR });
  const html = draw(kit, 'sheet', sheetAnswer([SHEET_NASR]));
  assert.match(html, /<small class="wh-rep-for">📍 <b>مخزن مدينة نصر، مدينة نصر، مكرم عبيد<\/b><\/small>/);
  assert.strictEqual(count(html, /data-wh-rep-sheet="/g), 1);
  assert.ok(!/<h3/.test(html), 'one sheet: no heading per place');
  const text = strip(html);
  assert.match(text, /ورقة لكل مكان: دي ورقة مخزن مدينة نصر بس، بالرف بتاعه\. فيها كل سطر بنخزّنه، حتى اللي مفيش منه هنا \(اكتب ٠\)/);
  assert.match(text, /مع «كل الأماكن»: ورقة لكل مكان، كل واحدة في صفحة لوحدها باسم مكانها\./);
});

test('a storekeeper of one place (Karim, Nasr City): only his sheet, no money anywhere, no «all places» note; English', async () => {
  const kit = await as({ lang: 'en', perms: ['wh', 'wh.qty', 'wh.count'], mine: [NASR], place: NASR });
  assert.deepStrictEqual(plain(H.reportsFor((p) => kit.has(p))), ['moves', 'ws', 'slow', 'sheet'], 'no stock value (W-56)');
  const html = draw(kit, 'sheet', sheetAnswer([SHEET_NASR]));
  assert.strictEqual(count(html, /data-wh-rep-sheet="/g), 1);
  assert.match(html, /📍 <b>Nasr City store, مدينة نصر، مكرم عبيد<\/b>/);
  const text = strip(html);
  assert.match(text, /A sheet per place: this one is for Nasr City store only, with its shelves\./);
  assert.doesNotMatch(text, /With “All places”/);
  assert.doesNotMatch(text, /EGP|ج\.م/);
  assert.deepStrictEqual(headOf(html.slice(html.indexOf('data-wh-rep-sheet'))), ['#', 'Item', 'Size & colour', 'Code', 'Shelf', 'Unit', 'Counted', 'Notes']);
});

test('one place: the count sheet as before; a shelf column only once a line has a shelf', async () => {
  const kit = await as({ several: false });
  const bare = draw(kit, 'sheet', { month: '2026-12', due: '2026-12-31', noteId: null, lines: sheetLines({}) });
  assert.deepStrictEqual(headOf(bare), ['م', 'الصنف', 'المقاس واللون', 'الكود', 'الوحدة', 'العدد', 'ملاحظات'], 'as before');
  for (const x of ['wh-rep-scope', 'data-wh-rep-sheet', 'wh-rep-for', 'ورقة لكل مكان']) assert.ok(!bare.includes(x), x);
  const shelved = draw(kit, 'sheet', { month: '2026-12', due: '2026-12-31', noteId: null, lines: sheetLines({ tee: 'A-1' }) });
  assert.deepStrictEqual(headOf(shelved), ['م', 'الصنف', 'المقاس واللون', 'الكود', 'الرف', 'الوحدة', 'العدد', 'ملاحظات']);
  assert.ok(shelved.includes('<bdi class="wh-rep-shelf">A-1</bdi>'));
  const p = await printed(kit, { r: 'sheet', d: { month: '2026-12', due: '2026-12-31', noteId: null, lines: sheetLines({}) } });
  assert.strictEqual(count(p.html, /class="wh-rep-page"/g), 0, 'one sheet, one print as before');
  assert.doesNotMatch(p.html, /📍/);
});

// ---------- «الراكد» and «حركة صنف» ----------
test('slow lines: each says its place as a pill; one place: no pill', async () => {
  const kit = await as();
  const lines = [
    { materialId: 'film', variantId: '', name: 'فيلم DTF رول ٦٠ سم', code: '', kind: 'supply', qty: 3, value: 4350, lastUsed: null, since: '2026-08-01', placeId: 'main', placeName: PLACES[0].name },
    { materialId: 'carton', variantId: '', name: 'كرتونة صغيرة ٢٠×٢٠', code: '', kind: 'packaging', qty: 120, value: 540, lastUsed: null, since: '2026-09-01', placeId: NASR, placeName: PLACES[1].name },
  ];
  const html = draw(kit, 'slow', { days: 60, lines });
  assert.deepStrictEqual([...html.matchAll(/<span class="pl-tag">📍 <bdi>([^<]*)<\/bdi><\/span>/g)].map((m) => m[1]), ['المخزن الرئيسي', 'مخزن مدينة نصر']);
  const one = draw(await as({ several: false }), 'slow', { days: 60, lines: lines.map(({ placeId, placeName, ...l }) => l) });
  assert.ok(!one.includes('pl-tag') && !one.includes('wh-rep-scope'));
});

test('moves at Nasr City: the transfer is +4 in (from on the way between our places); all places: moved, its pieces', async () => {
  let kit = await as({ place: NASR });
  const tr = { id: 'm1', kind: 'transfer', date: '2026-12-17', at: '2026-12-17T09:15:00Z', variantId: '', placeId: 't-tr7', noteNo: 'TR-0007', by: 'كريم عادل', type: 'in', qty: 4, pieces: 4, value: 20, from: { placeId: 't-tr7', variantId: '' }, to: { placeId: NASR, variantId: '' } };
  const d = { materialId: 'mug', name: 'مج سيراميك أبيض 11oz', unit: 'piece', heldBefore: 0, totalIn: 4, totalOut: 0, heldAfter: 4, moves: [{ ...tr, held: 4 }] };
  kit.state('rep').mid = 'mug';
  let html = draw(kit, 'moves', d);
  const row = strip(html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>')));
  assert.match(row, /اتنقل، في الطريق بين أماكننا ← مخزن مدينة نصر/);
  assert.match(html, /<b class="wh-rep-in"><bdi class="l">\+٤<\/bdi><\/b>/, 'a signed +4, green');
  assert.ok(strip(row).includes(`${ar(20)} ج.م.`), 'its value');
  assert.match(strip(html), /في المكان اللي ظاهر/);
  // «نوع الإذن»: «تسليم واستلام من الورش ونقل» keeps it.
  kit.state('rep').kind = 'moved';
  const kept = draw(kit, 'moves', d);
  assert.ok(kept.includes('TR-0007'), 'the filter keeps it');
  assert.doesNotMatch(strip(kept), /مفيش حركة|ظاهر ٠/);
  kit.state('rep').kind = 'receipt';
  assert.ok(!draw(kit, 'moves', d).includes('TR-0007'), 'another kind of note leaves it out');
  kit.state('rep').kind = '';
  // Out of Main: −4, red.
  const out = { ...tr, type: 'out', qty: -4, placeId: 'main', from: { placeId: 'main', variantId: '' }, to: { placeId: 't-tr7', variantId: '' } };
  kit = await as({ place: 'main' });
  kit.state('rep').mid = 'mug';
  html = draw(kit, 'moves', { ...d, totalIn: 0, totalOut: 4, moves: [{ ...out, held: 44 }] });
  assert.match(html, /<b class="wh-rep-out"><bdi class="l">−٤<\/bdi><\/b>/);
  assert.match(strip(html), /المخزن الرئيسي ← في الطريق بين أماكننا/);
  // All places: both moves 'moved', qty 0: the pieces, unsigned.
  kit = await as();
  kit.state('rep').mid = 'mug';
  html = draw(kit, 'moves', { ...d, totalIn: 0, moves: [{ ...out, type: 'moved', qty: 0, held: 48 }, { ...tr, type: 'moved', qty: 0, held: 48 }] });
  assert.strictEqual(count(html, /<b class="">٤<\/b>/g), 2, 'the pieces moved, unsigned');
  assert.ok(!/wh-rep-(in|out)">/.test(html), 'neither in nor out: together it moved nothing');
  assert.match(strip(html), /\(في كل الأماكن\)/);
});

// ---------- Every word ----------
test('the new words: both languages, the site\'s wording (printers & workshops; a supplier only for blanks)', () => {
  const NEW = Object.keys(REP_WORDS).filter((k) => /places|Pl$|At$|books|between|Between|wayFromSupplier|shownAll|onlyHere|noValueHere|byKind|byItem|col\.kind|col\.shelf|sheetPlace|sheetAllNote/.test(k));
  assert.ok(NEW.length >= 18, NEW.join());
  for (const k of NEW) {
    const [en, arw] = REP_WORDS[k];
    assert.ok(en && arw, k);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes “…”`);
    assert.ok(!/مورد/.test(arw) || !/ورش|مطبع/.test(arw), `${k}: a supplier is never a printer or workshop`);
  }
  assert.deepStrictEqual(plain(REP_WORDS['wh.rep.houses']), ['At printers & workshops', 'عند المطابع والورش']);
  assert.deepStrictEqual(plain(REP_WORDS['wh.rep.wayFromSupplier']), ['On the way from a supplier', 'في الطريق من المورد']);
});
