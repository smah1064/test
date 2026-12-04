'use strict';

// «المخزن» → «التحويلات» (public/js/admin-warehouse-tr.js; pictures pl-4a … pl-4d, W-85 and W-90 points 8, 9 and 11)
// and the transfer-gap card of «الموافقات» (public/js/admin-warehouse-decide.js). The pure helpers (the list's groups
// and numbers, what the sending place has free under each box, the count's missing worked out), then the screen as the
// dashboard draws it (the real core's kit in a page-less window): no money without «يشوف الأسعار», the slip with its QR
// and never a price, the decide card with its one decision; and every word in both languages.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PUB = path.join(__dirname, '../public/js');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  // (The units' words are the finance screens': «قطعة», «متر».)
  for (const f of ['i18n-admin-finance.js', ...fs.readdirSync(PUB).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))]) vm.runInNewContext(read(`public/js/${f}`), { window: w });
  return w.POD_STRINGS;
})();
const TR_WORDS = (() => {
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(read('public/js/i18n-admin-warehouse-tr.js'), { window: w });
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
  money: (n) => new Intl.NumberFormat(POD.lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(Number(n) || 0),
};
const window = { POD };
const document = {
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], activeElement: null,
  createElement: () => ({ setAttribute() {}, style: {} }), body: { appendChild() {} },
};
// The screen's «النهارده» / «امبارح» against the fixtures' day (3 Dec 2026, 2 pm in Cairo), whatever day the test runs.
const NOW = Date.parse('2026-12-03T12:00:00Z');
class FixedDate extends Date {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
}
const ctx = { window, document, Intl, Date: FixedDate, Math, JSON, Number, String, Object, Array, Set, Map, Promise, Error, encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout };
vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js'), ctx);
window.qrcode = ctx.qrcode;
vm.runInNewContext(read('public/js/admin-warehouse.js'), ctx);
const W = window.AdminWarehouse;
/** The parts as they register (the core keeps its list to itself). */
const PARTS = {};
const register = W.register;
W.register = (id, p) => { PARTS[id] = p; register(id, p); };
for (const f of ['admin-warehouse-decide.js', 'admin-warehouse-tr.js']) vm.runInNewContext(read(`public/js/${f}`), ctx);
const TR = window.AdminWarehouseTr;
const H = TR.helpers;
const D = window.AdminWarehouseDecide;
const qtyOf = W.helpers.qtyOf;
const plain = (x) => JSON.parse(JSON.stringify(x));
const k = H.keyOf;

// ---------- The picture's story: Main sends Nasr City 6 white S T-shirts and 12 mugs (TR-0007) ----------
const PLACES = [
  { id: 'main', name: { en: 'Main warehouse', ar: 'المخزن الرئيسي' }, address: { en: '12 Factory St', ar: '١٢ شارع المصنع' }, production: true },
  { id: 'nasr', name: { en: 'Nasr City', ar: 'مدينة نصر' }, address: { en: 'Abbas El Akkad', ar: 'عباس العقاد' } },
];
const tee = (size, o) => ({ id: `white|${size}`, colorId: 'white', color: { en: 'White', ar: 'أبيض' }, hex: '#ffffff', size: { en: size, ar: size }, code: `1001-01-0${size === 'S' ? 1 : size === 'M' ? 2 : 3}`, mode: 'stock', lowAt: 10, atPlaces: { main: o.shelf, nasr: 2 }, onTheWay: 0, between: 0, atWorkshops: 0, ...o });
const ITEMS = [
  { id: 'tee', name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', lines: [
    tee('S', { shelf: 18, reserved: 0, wasteHeld: 0, available: 18, value: 2000 }),
    tee('M', { shelf: 5, reserved: 0, wasteHeld: 0, available: 5, value: 700 }),
    tee('L', { shelf: 2, reserved: 2, wasteHeld: 0, available: 0, value: 400 }),
  ] },
  { id: 'mug', name: 'مج سيراميك', unit: 'piece', kind: 'blank', lines: [{ id: '', code: '2001', mode: 'stock', lowAt: 10, shelf: 60, reserved: 0, wasteHeld: 0, available: 60, atPlaces: { main: 60, nasr: 0 }, onTheWay: 0, between: 0, atWorkshops: 0, value: 2160 }] },
];
const nm = (en, ar) => ({ en, ar });
const SENT_AT = new Date(NOW - 60 * 1000).toISOString(); // (a minute before the screen's fixed clock, NOW)
const SENT_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(SENT_AT));
const TR7 = {
  id: 'n7', no: 'TR-0007', type: 'transfer', status: 'sent', from: 'main', to: 'nasr', fromName: PLACES[0].name, toName: PLACES[1].name,
  // (Sent «النهارده» by the screen's clock (FixedDate), whatever day the tests run on. It failed after midnight once.)
  at: SENT_AT, date: SENT_DAY, by: 'محمود حسن', pieces: 18, value: 1002,
  lines: [
    { materialId: 'tee', variantId: 'white|S', qty: 6, value: 570, name: nm('Plain cotton T-shirt · White S', 'تيشيرت قطن سادة · أبيض S'), code: '1001-01-01', unit: 'piece' },
    { materialId: 'mug', variantId: '', qty: 12, value: 432, name: nm('Ceramic mug', 'مج سيراميك'), code: '2001', unit: 'piece' },
  ],
};
const TR6 = {
  id: 'n6', no: 'TR-0006', type: 'transfer', status: 'waiting', from: 'nasr', to: 'main', fromName: PLACES[1].name, toName: PLACES[0].name,
  at: '2026-12-02T09:00:00Z', date: '2026-12-02', by: 'كريم عادل', pieces: 10, value: 360,
  lines: [{ materialId: 'mug', variantId: '', qty: 10, value: 360, name: nm('Ceramic mug', 'مج سيراميك'), code: '2001', unit: 'piece' }],
  received: { at: '2026-12-03T07:15:00Z', date: '2026-12-03', by: 'محمود حسن', lines: [{ materialId: 'mug', variantId: '', sent: 10, good: 9, damaged: 1, missing: 0 }] },
  gap: { lines: [{ materialId: 'mug', variantId: '', damaged: 1, missing: 0, cost: 36 }], pieces: 1, cost: 36 },
  photos: [{ n: 1, at: '2026-12-03T07:16:00Z', by: 'محمود حسن' }],
};
const TR5 = { ...TR7, id: 'n5', no: 'TR-0005', status: 'received', pieces: 10, value: 500, lines: [{ ...TR7.lines[0], qty: 10 }], received: { at: '2026-12-01T10:00:00Z', lines: [{ materialId: 'tee', variantId: 'white|S', sent: 10, good: 10, damaged: 0, missing: 0 }] } };
const LIST = { sent: [TR7], waiting: [TR6], done: [TR5] };
/** Without «يشوف الأسعار» the server leaves out every money key (src/warehouse-routes.js view). */
const noMoney = (x) => JSON.parse(JSON.stringify(x, (key, v) => (['value', 'cost', 'wastedCost'].includes(key) ? undefined : v)));

// ---------- The dashboard around the screen: the real core, its kit, a host ----------
let host = null;
const CALLS = [];
/** Opens «المخزن» as someone: `perms`, Management or not, the places they work in (null: every place). */
async function as({ lang = 'ar', perms = ['wh', 'wh.qty', 'wh.issue', 'wh.receive'], owner = false, mine = ['main'], place = 'main', answers = {} } = {}) {
  POD.lang = lang;
  W.reset();
  CALLS.length = 0;
  const items = perms.includes('wh.prices') ? ITEMS : noMoney(ITEMS);
  host = {
    can: (p) => perms.includes(p),
    access: () => ({ owner }),
    async api(url, o = {}) {
      CALLS.push({ url, method: o.method || 'GET', body: o.body });
      for (const [re, v] of Object.entries(answers)) if (new RegExp(re).test(url)) return typeof v === 'function' ? v(url, o) : JSON.parse(JSON.stringify(v));
      if (url.startsWith('/api/admin/warehouse?') || url === '/api/admin/warehouse') return { items, me: { perms }, where: { list: PLACES, production: 'main', several: true, place, at: [place], mine } };
      throw Object.assign(new Error(`no answer for ${url}`), { status: 404 });
    },
    toast() {},
  };
  W.init(host);
  const kit = W.kit();
  await kit.reloadHome();
  return kit;
}
const part = (kit) => {
  // (No page for the core's own render: the part's html() with the core's kit and the part's state.)
  const st = kit.state('tr');
  return { st, html: (d) => PARTS.tr.html(kit, d) };
};
const strip = (html) => html.replace(/<[^>]*>/g, ' ').replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s+/g, ' ');

test('loads with and without a page: the helpers, and «التحويلات» registered', () => {
  for (const f of ['groupsOf', 'totals', 'formLines', 'availOf', 'lineCheck', 'unitCost', 'countOf', 'cleanCount', 'qrSvg']) assert.strictEqual(typeof H[f], 'function', f);
  const bare = {};
  vm.runInNewContext(read('public/js/admin-warehouse-tr.js'), { window: bare });
  assert.ok(bare.AdminWarehouseTr.helpers.countOf, 'no page: the helpers only');
  assert.ok(PARTS.tr && PARTS.tr.html && PARTS.tr.load, 'registered as «tr»');
});

test('the list\'s groups: on the way, waiting for Management, done, in the picture\'s order; a filter shows its own', () => {
  assert.deepStrictEqual(plain(H.groupsOf(LIST)).map((g) => [g.id, g.list.map((n) => n.no)]), [['sent', ['TR-0007']], ['waiting', ['TR-0006']], ['done', ['TR-0005']]]);
  assert.deepStrictEqual(plain(H.groupsOf(LIST, 'waiting')).map((g) => g.id), ['waiting']);
  assert.deepStrictEqual(plain(H.groupsOf(null)).map((g) => g.list.length), [0, 0, 0]);
});

test('the list\'s numbers: the pieces on the way, those waiting, and the value on the way (each gap still on the way counts)', () => {
  assert.deepStrictEqual(plain(H.totals(LIST)), { pieces: 18, onWay: 1, waiting: 1, value: 1038 }, 'the picture: 18 pieces; 1002 + the broken mug\'s 36');
  const blind = H.totals(noMoney({ sent: [{ ...TR7, pieces: undefined }], waiting: [TR6] }));
  assert.strictEqual(blind.pieces, null, 'no quantities: no pieces');
  assert.strictEqual(blind.value, null, 'no prices: no value');
});

test('send: what the sending place has free under each box, and what sending does there (W-90 point 8)', () => {
  const [S, , L] = ITEMS[0].lines;
  assert.deepStrictEqual(plain(H.availOf(S)), { shelf: 18, reserved: 0, held: 0, available: 18, lowAt: 10 });
  assert.deepStrictEqual(plain(H.availOf(L)), { shelf: 2, reserved: 2, held: 0, available: 0, lowAt: 10 });
  assert.strictEqual(H.availOf({ id: 'x' }), null, 'no quantities: nothing shown');
  assert.strictEqual(H.availOf({ ...S, mode: 'perOrder' }).lowAt, null, 'a minimum only for stock lines');
  const a = H.availOf(S);
  assert.deepStrictEqual(plain(H.lineCheck(6, a)), { state: 'ok', after: 12 }, 'the picture: 18 → 12, above its 10');
  assert.deepStrictEqual(plain(H.lineCheck(10, a)), { state: 'low', after: 8 }, 'under the minimum: a warning only');
  assert.strictEqual(H.lineCheck(19, a).state, 'over', 'more than the shelf: refused');
  assert.strictEqual(H.lineCheck(2, H.availOf(L)).state, 'reserved', 'held for paid orders: asked first');
  assert.strictEqual(H.lineCheck(5, H.availOf({ shelf: 5, reserved: 0, wasteHeld: 2, available: 3 })).state, 'held', 'waste waiting for Management holds them (#222)');
  assert.strictEqual(H.lineCheck(3, null).state, 'ok', 'without quantities the server checks');
  // (The form as sent: typed lines in any digits, empty and 0 left out, a bad number named.)
  const f = H.formLines({ tee: { 'white|S': '٦', 'white|M': '', 'white|L': '0' }, mug: { '': '12' } }, ['tee', 'mug'], qtyOf);
  assert.deepStrictEqual(plain(f), { lines: [{ materialId: 'tee', variantId: 'white|S', qty: 6 }, { materialId: 'mug', variantId: '', qty: 12 }], bad: [], total: 18 });
  assert.deepStrictEqual(plain(H.formLines({ tee: { 'white|S': 'x' } }, ['tee'], qtyOf)).bad, [k('tee', 'white|S')]);
  // (About what a piece is worth: the line's value over all its pieces, ours and on the way.)
  assert.strictEqual(H.unitCost({ value: 2000, atPlaces: { main: 18, nasr: 2 }, onTheWay: 0 }), 100);
  assert.strictEqual(H.unitCost({ atPlaces: { main: 1 } }), null);
});

test('receive: «ناقص» works itself out (sent − good − damaged), can be typed, and the sum must hold', () => {
  const lines = TR7.lines;
  // The picture: everything good, nothing typed.
  let c = H.countOf(lines, {}, qtyOf);
  assert.deepStrictEqual([c.sent, c.good, c.damaged, c.missing, c.gap, c.err], [18, 18, 0, 0, 0, '']);
  assert.deepStrictEqual(plain(c.rows.map((r) => r.auto)), ['good', 'good'], 'good is what was sent until it is typed');
  // One mug broken: good typed 11, damaged 1 → missing 0 by itself.
  c = H.countOf(lines, { [k('mug', '')]: { good: '11', damaged: '1' } }, qtyOf);
  assert.deepStrictEqual(plain(c.rows[1]), { materialId: 'mug', variantId: '', sent: 12, good: 11, damaged: 1, missing: 0, auto: 'missing', err: '' });
  assert.strictEqual(c.gap, 1);
  // Good 10, damaged 1 → one missing.
  c = H.countOf(lines, { [k('mug', '')]: { good: '١٠', damaged: '١' } }, qtyOf);
  assert.deepStrictEqual([c.rows[1].missing, c.gap], [1, 2]);
  // Damaged and missing typed, good left: good works itself out.
  c = H.countOf(lines, { [k('mug', '')]: { damaged: '1', missing: '2' } }, qtyOf);
  assert.deepStrictEqual([c.rows[1].good, c.rows[1].auto], [9, 'good']);
  // All three typed and not adding up; more than was sent; not a number.
  assert.strictEqual(H.countOf(lines, { [k('mug', '')]: { good: '10', damaged: '1', missing: '0' } }, qtyOf).err, 'sum');
  assert.strictEqual(H.countOf(lines, { [k('mug', '')]: { good: '13' } }, qtyOf).err, 'sum');
  assert.strictEqual(H.countOf(lines, { [k('mug', '')]: { damaged: 'x' } }, qtyOf).err, 'badQty');
  // As sent: every line, missing worked out; an error names its line.
  assert.deepStrictEqual(plain(H.cleanCount(lines, { [k('mug', '')]: { good: '11', damaged: '1' } }, qtyOf)), { lines: [
    { materialId: 'tee', variantId: 'white|S', good: 6, damaged: 0, missing: 0 }, { materialId: 'mug', variantId: '', good: 11, damaged: 1, missing: 0 },
  ] });
  const bad = H.cleanCount(lines, { [k('mug', '')]: { good: '20' } }, qtyOf);
  assert.deepStrictEqual([bad.error, bad.line.materialId], ['sum', 'mug']);
  // Without the quantities (a blind count): what was typed, missing left to the server.
  const blind = H.cleanCount([{ materialId: 'mug', variantId: '' }], { [k('mug', '')]: { good: '9', damaged: '1' } }, qtyOf);
  assert.deepStrictEqual(plain(blind), { lines: [{ materialId: 'mug', variantId: '', good: 9, damaged: 1 }] });
  assert.deepStrictEqual(plain(H.receivedSum(TR6)), { sent: 10, good: 9, damaged: 1, missing: 0 });
});

test('the list, as the storekeeper at Main sees it: the groups, the numbers, «+ تحويل جديد», and no money anywhere', async () => {
  const kit = await as({ perms: ['wh', 'wh.qty', 'wh.issue', 'wh.receive'] });
  const { st, html } = part(kit);
  st.filter = 'all';
  const out = html(noMoney(LIST));
  const text = strip(out);
  // (The groups in the picture's order, each transfer once.)
  const heads = [...out.matchAll(/class="tr-ghead">([^<]*)</g)].map((m) => m[1].trim());
  assert.deepStrictEqual(heads, ['🚚 في الطريق', '✋ مستني الإدارة', '✓ خلص']);
  for (const no of ['TR-0007', 'TR-0006', 'TR-0005']) assert.strictEqual(out.split(`<span class="note-no">${no}</span>`).length, 2, no);
  assert.match(text, /١٨ قطعة في الطريق/, 'the pieces on the way');
  assert.match(out, /data-tr-new/, '«+ تحويل جديد» for whoever sends (wh.issue)');
  assert.match(text, /المخزن الرئيسي ← 📍 مدينة نصر/, 'from ← to, as the picture');
  assert.match(text, /اتبعت النهارده/, 'who sent it and when');
  assert.match(text, /التحويل مش قيد في الدفاتر/, 'the rule: a transfer is never in the books');
  assert.ok(!/ج\.م|EGP|tr-mgv|wnum lock|التحويل والدفاتر/.test(out), 'no money, no value box, no books card without «يشوف الأسعار»');
  // (A filter shows its group only.)
  st.filter = 'waiting';
  assert.deepStrictEqual([...html(noMoney(LIST)).matchAll(/class="tr-ghead">([^<]*)</g)].map((m) => m[1].trim()), ['✋ مستني الإدارة']);
  // (No «يصرف للإنتاج»: no new transfer.)
  const kit2 = await as({ perms: ['wh', 'wh.qty', 'wh.receive'] });
  assert.ok(!/data-tr-new/.test(part(kit2).html(noMoney(LIST))));
});

test('the list for Management: the value on the way, each transfer\'s value and the books card; the gap goes to «الموافقات»', async () => {
  const kit = await as({ perms: ['wh', 'wh.qty', 'wh.prices', 'wh.issue', 'wh.receive', 'approvals'], owner: true, mine: null, place: 'all' });
  const out = part(kit).html(LIST);
  const text = strip(out);
  assert.match(out, /class="wnum lock"/);
  assert.match(text, /قيمة اللي في الطريق/);
  assert.match(text, /١٬٠٣٨/, 'the value on the way: 1002 + 36');
  assert.match(text, /التحويل والدفاتر/);
  assert.match(text, /بيتسجل هالك \(٥٤٠٠\)/);
  assert.match(out, /data-wh-approvals/, 'the transfer waiting: «الموافقات»');
});

test('send (picture 4a): the places, what Main has free under each box, the rule as typed, the value for prices only', async () => {
  const kit = await as({ perms: ['wh', 'wh.qty', 'wh.issue', 'wh.receive'] });
  const { st, html } = part(kit);
  Object.assign(st, { open: null, filter: 'all', send: { from: 'main', to: 'nasr', order: ['tee', 'mug'], values: { tee: { 'white|S': '6' }, mug: { '': '12' } }, shown: {}, found: [], findQ: '', err: '', bad: [] }, at: { place: 'main', items: noMoney(ITEMS), time: NOW } });
  let out = html(noMoney(LIST));
  let text = strip(out);
  assert.match(out, /<select id="tr-from"[^>]*>[^]*?value="main" selected/, 'from: the place picked');
  assert.match(out, /<select id="tr-to"[^>]*><option value="nasr" selected/, 'to: another of ours (never the same place)');
  assert.ok(!/<select id="tr-to"[^>]*>[^]*?value="main"[^]*?<\/select>/.test(out.split('data-tr-to>')[1].split('</select>')[0].replace(/^/, '<select id="tr-to">')), 'the sending place is not a choice of «إلى»');
  const avail = [...out.matchAll(/<small class="tr-av ([a-z]*)">([^<]*)<\/small>/g)].map((m) => [m[2], m[1]]);
  assert.deepStrictEqual(avail, [['متاح ١٨', ''], ['متاح ٥', ''], ['متاح ٠', 'out']], 'under each box: what is free at Main (L: both held for a paid order)');
  assert.match(text, /متاح ٦٠ في المخزن الرئيسي/, 'an item with one line: said beside its box');
  assert.match(text, /١٨ قطعة ?، سطرين/, 'the foot: pieces and lines');
  assert.match(text, /بعد التحويل/);
  assert.match(text, /١٨ ← ١٢/, 'Main now and after');
  assert.match(text, /المخزن الرئيسي هيفضل فوق حده في كل السطور/);
  assert.ok(!/قيمة التحويل|ج\.م/.test(text), 'no value without «يشوف الأسعار»');
  // (Under the minimum: a warning only; reserved: asked; more than the shelf: refused.)
  st.send.values = { tee: { 'white|S': '10' } };
  assert.match(strip(html(noMoney(LIST))), /هيتبعت برضه/);
  st.send.values = { tee: { 'white|L': '2' } };
  assert.match(strip(html(noMoney(LIST))), /والباقي محجوز لطلبات مدفوعة. هيسألك قبل ما يبعت/);
  st.send.values = { tee: { 'white|S': '30' } };
  out = html(noMoney(LIST));
  assert.match(strip(out), /المخزن الرئيسي فيه ١٨ بس من/);
  assert.match(out, /class="in-q tr-q bad"/, 'the box marked');
  // Management: the value (pieces × about what one is worth).
  const kitM = await as({ perms: ['wh', 'wh.qty', 'wh.prices', 'wh.issue', 'wh.receive', 'approvals'], owner: true, mine: null });
  const pm = part(kitM);
  Object.assign(pm.st, { send: { from: 'main', to: 'nasr', order: ['tee'], values: { tee: { 'white|S': '6' } }, shown: {}, found: [], findQ: '', err: '', bad: [] }, at: { place: 'main', items: ITEMS, time: NOW } });
  text = strip(pm.html(LIST));
  assert.match(text, /قيمة التحويل/);
  assert.match(text, /٦ × ١٠٠(٫٠٠)? ج\.م\. = ٦٠٠(٫٠٠)? ج\.م\./, '6 × 100 = 600');
});

test('receive (picture 4c): what was sent, good prefilled, missing worked out, the photos, «سجّل الاستلام»', async () => {
  const kit = await as({ perms: ['wh', 'wh.qty', 'wh.receive'], mine: ['nasr'], place: 'nasr' });
  const { st, html } = part(kit);
  Object.assign(st, { send: null, open: 'n7', count: {} });
  let out = html(noMoney(LIST));
  let text = strip(out);
  assert.match(text, /استلام تحويل TR-0007/);
  assert.match(text, /من المخزن الرئيسي: اتبعت النهارده/);
  assert.match(out, /data-tr-c="0:good"[^>]*value="٦"/, 'good: what was sent, until it is counted');
  assert.match(out, /data-tr-c="1:missing"/);
  assert.match(text, /مفيش فرق: كله وصل سليم \(١٨ قطعة\)، وبيدخل رف مدينة نصر./, 'the green line when all are good');
  assert.match(out, /class="rule ok"/);
  assert.match(out, /data-tr-file/, 'photos of the damaged pieces');
  assert.match(out, /data-tr-save/);
  assert.match(out, /data-wh-qr|tr-qrsvg/, 'the slip beside the count, with its QR');
  // One damaged: missing works itself out (0), the gap goes to Management.
  st.count.n7 = { [k('mug', '')]: { good: '11', damaged: '1' } };
  out = html(noMoney(LIST));
  assert.match(out, /class="ws-in ws-q tr-c tr-auto"[^>]*data-tr-c="1:missing"[^>]*value="٠"/, 'missing filled by itself');
  assert.match(strip(out), /فيه فرق قطعة واحدة: ١ بايظ و٠ ناقص/);
  // The sending place's storekeeper (not this place): no count, the slip and «الغي التحويل ده».
  const kitM = await as({ perms: ['wh', 'wh.qty', 'wh.issue', 'wh.receive'], mine: ['main'] });
  const pm = part(kitM);
  Object.assign(pm.st, { send: null, open: 'n7', count: {} });
  out = pm.html(noMoney(LIST));
  assert.ok(!/data-tr-save/.test(out), 'counted at Nasr City only');
  assert.match(out, /data-tr-cancel/, 'cancel: the sending place, while it is on the way');
});

test('the slip TR-…: a QR of its number, from and to with their addresses, codes and quantities, two signatures, never a price', async () => {
  for (const lang of ['ar', 'en']) {
    const kit = await as({ lang, perms: ['wh', 'wh.qty', 'wh.prices', 'wh.issue', 'wh.receive', 'approvals'], owner: true, mine: null });
    const out = TR.paperHtml(kit, TR7);
    const text = strip(out);
    // (The QR holds the transfer's number: the same modules qrcode-generator draws for it.)
    const q = ctx.qrcode(0, 'M');
    q.addData('TR-0007');
    q.make();
    const want = q.createSvgTag({ cellSize: 1, margin: 2, scalable: true }).replace(/^<svg [^>]*>/, '');
    assert.ok(out.includes(want), `${lang}: the QR is the number's`);
    assert.match(out, /class="tr-qrsvg"/);
    assert.match(text, lang === 'ar' ? /إذن تحويل بين أماكننا/ : /Transfer between our places/);
    assert.match(text, lang === 'ar' ? /من المخزن الرئيسي ١٢ شارع المصنع → إلى مدينة نصر عباس العقاد|من المخزن الرئيسي ١٢ شارع المصنع ← إلى مدينة نصر عباس العقاد/ : /From Main warehouse 12 Factory St → To Nasr City Abbas El Akkad/);
    for (const c of ['1001-01-01', '2001']) assert.ok(out.includes(`<bdi class="l">${c}</bdi>`), `${lang}: code ${c}`);
    assert.match(text, lang === 'ar' ? /المجموع ١٨/ : /Total 18/);
    assert.strictEqual((out.match(/<div class="sig"><div[^>]*>[^<]*<\/div><div>[^<]*<\/div><\/div>/g) || []).length, 1, 'two signature lines');
    assert.ok(!/ج\.م|EGP|1,002|١٬٠٠٢|570|٥٧٠|432|٤٣٢/.test(out), `${lang}: never a price on the slip (W-90 point 11), even for Management`);
  }
});

test('the decide card (picture 4d): the places, the lines as counted, the photos, the value, one decision «هالك علينا»', async () => {
  const kit = await as({ perms: ['wh', 'wh.qty', 'wh.prices', 'approvals'], owner: true, mine: null });
  void kit;
  const listeners = {};
  const box = { innerHTML: '', hidden: false, isConnected: true, contains: () => false, querySelectorAll: () => [], addEventListener: (type, fn) => { listeners[type] = fn; } };
  const answers = {
    '/approvals$': { counts: [], gaps: [], waste: [], transfers: [TR6] },
    '/gaps$': { waiting: [] },
    '/transfers/n6/decide$': (url, o) => ({ note: { ...TR6, status: 'received', decision: { wastedCost: 36 }, method: o.method } }),
  };
  host.api = async (url, o = {}) => { CALLS.push({ url, method: o.method || 'GET' }); for (const [re, v] of Object.entries(answers)) if (new RegExp(re).test(url)) return typeof v === 'function' ? v(url, o) : JSON.parse(JSON.stringify(v)); throw new Error(url); };
  D.reset();
  await D.draw(box, { api: host.api }, { where: 'approvals' });
  const out = box.innerHTML;
  const text = strip(out);
  assert.match(out, /data-whd-tr="n6"/);
  assert.match(text, /فرق تحويل/);
  assert.match(text, /📍 مدينة نصر ← 📍 المخزن الرئيسي/, 'from ← to');
  assert.match(text, /اتعدّ في المخزن الرئيسي/);
  assert.match(text, /اتبعت ١٠، ووصل ٩ سليم، ١ بايظ \(بالصور\)، ٠ ناقص/);
  assert.match(out, /data-l="بايظ">١</, 'the lines: sent / good / damaged / missing');
  assert.match(out, /data-whd-photo="n6\|1"/, 'its photos');
  assert.match(text, /٣٦/, 'the value');
  assert.match(text, /مفيش «المطبعة\/الورشة تتحمّل» هنا/);
  assert.deepStrictEqual((out.match(/<button[^>]*data-whd-[^>]*>/g) || []).filter((x) => !/whd-zoom/.test(x)).map((x) => (x.match(/data-whd-[a-z-]+/) || [])[0]), ['data-whd-tr-ok'], 'one decision only');
  assert.match(out, /data-whd-tr-ok[^>]*>اعتمد: هالك علينا</);
  assert.ok(!/data-whd-gap-ch|الورشة تتحمّل<\/b>/.test(out), 'no «المطبعة/الورشة تتحمّل» choice');
  assert.strictEqual(D.waiting(), 1, '«الموافقات»\'s number counts it');
  // (Only the one transfer, under it on «التحويلات».)
  const box2 = { ...box, innerHTML: '' };
  await D.draw(box2, { api: host.api }, { where: 'tr', kinds: ['transfers'], ids: ['other'] });
  assert.strictEqual(box2.innerHTML, '');
  // «اعتمد: هالك علينا» → POST /transfers/:id/decide.
  const btn = { dataset: { whdId: 'n6', whdTrOk: '' }, disabled: false };
  listeners.click({ target: { closest: (sel) => (sel === 'button[data-whd-id]' ? btn : null) } });
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(CALLS.some((c) => c.url === '/api/admin/warehouse/transfers/n6/decide' && c.method === 'POST'), 'decided on the server');
});

test('the words: every key the screen uses, in both languages; Arabic arrows and counts; no codes outside isolates', () => {
  const src = read('public/js/admin-warehouse-tr.js') + read('public/js/admin-warehouse-decide.js');
  const used = new Set([...src.matchAll(/'(wh\.tr\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]));
  for (const f of ['one', 'two', 'few', 'many']) for (const w of ['wh.tr.pc', 'wh.tr.pcw', 'wh.tr.n']) used.add(`${w}.${f}`);
  for (const g of ['all', 'sent', 'waiting', 'done']) used.add(`wh.tr.f.${g}`);
  for (const g of ['sent', 'waiting', 'done']) used.add(`wh.tr.g.${g}`);
  for (const x of ['sent', 'good', 'damaged', 'missing']) used.add(`wh.tr.k.${x}`);
  for (const key of used) assert.ok(WORDS[key], `${key} has words`);
  const keys = Object.keys(TR_WORDS);
  assert.ok(keys.length > 120, `${keys.length} words`);
  const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
  for (const key of keys) {
    const [en, ar] = TR_WORDS[key];
    assert.ok(key.startsWith('wh.tr.') && en && ar, key);
    assert.strictEqual(ph(en), ph(ar), `${key}: the same placeholders`);
    assert.ok(!/مورد|supplier/i.test(`${en} ${ar}`), `${key}: our places, not suppliers`);
    assert.ok(!/cash on delivery|الدفع عند الاستلام/i.test(`${en} ${ar}`), key);
    assert.ok(!/[←→]/.test(ar) || !/→/.test(ar), `${key}: «←» in Arabic`);
  }
  // (The counts by number, as the site says them.)
  assert.deepStrictEqual(['one', 'two', 'few', 'many'].map((f) => TR_WORDS[`wh.tr.pc.${f}`][1]), ['قطعة واحدة', 'قطعتين', '{n} قطع', '{n} قطعة']);
  assert.strictEqual(H.formOf(1), 'one');
  assert.strictEqual(H.formOf(2), 'two');
  assert.strictEqual(H.formOf(3), 'few');
  assert.strictEqual(H.formOf(10), 'few');
  assert.strictEqual(H.formOf(11), 'many');
  assert.strictEqual(H.formOf(2.5), 'many');
  // (The picture's words.)
  assert.strictEqual(TR_WORDS['wh.tr.res.yes'][1], 'ابعتهم برضه');
  assert.strictEqual(TR_WORDS['wh.tr.res.no'][1], 'لأ، سيبهم');
  assert.strictEqual(TR_WORDS['wh.tr.c.save'][1], 'سجّل الاستلام');
  assert.strictEqual(TR_WORDS['wh.tr.send'][1], 'ابعت التحويل');
});

test('the styles stay inside «المخزن» and never meet the places\' own «pl-»', () => {
  const css = read('public/css/admin-warehouse-tr.css').replace(/\/\*[\s\S]*?\*\//g, '');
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
  assert.ok(sels.length > 40);
  for (const s of sels) {
    assert.ok(s.startsWith('.whm '), `«${s}» is under .whm`);
    assert.ok(!/\.pl-/.test(s), `«${s}»: tr-, not pl-`);
  }
});
