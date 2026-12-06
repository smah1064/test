'use strict';

// «المخزن» → «الأماكن» (public/js/admin-warehouse-places.js; picture pl-2, approved with the places pictures on 3 Dec 2026,
// W-90): the page drawn from the server's answers (GET /api/admin/warehouse/places) without a browser, through the real
// kit of public/js/admin-warehouse.js. One place; two places with the production place moved and an archived one; why
// «أرشف» is off (stock, transfers on the way, the production place, the only place); the add form at the limit; the
// value only with the prices tick; who works where (no places ticked = the production place); every word in both
// languages, Arabic counted by the number.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const SRC = read('admin-warehouse-places.js');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of fs.readdirSync(PUB).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();
const MINE = (() => { const w = { POD_STRINGS: {} }; vm.runInNewContext(read('i18n-admin-warehouse-places.js'), { window: w }); return w.POD_STRINGS; })();

// ---- A page without a browser: the core's kit, the words, and a host that says what this person may do ----
let lang = 'ar';
let perms = new Set(['wh', 'wh.qty', 'wh.prices']);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POD = {
  get lang() { return lang; },
  t: (k, p = {}) => { const v = WORDS[k]; assert.ok(v, `${k} has words`); return v[lang === 'ar' ? 1 : 0].replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? p[x] : m)); },
  esc,
  money: (n) => (lang === 'ar' ? `${new Intl.NumberFormat('ar-EG', { minimumFractionDigits: 2 }).format(n)} ج.م.` : `EGP ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(n)}`),
};
const window = { POD };
const document = { getElementById: () => null };
const ctx = { window, document, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent, decodeURIComponent, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
vm.runInNewContext(read('admin-warehouse.js'), ctx);
const W = window.AdminWarehouse;
const PARTS = {};
const register = W.register;
W.register = (id, part) => { PARTS[id] = part; register(id, part); };
vm.runInNewContext(SRC, ctx);
W.init({ can: (p) => perms.has(p), access: () => ({ owner: true }), api: async () => ({}), toast() {}, ask: async () => null, go() {} });
const kit = W.kit();
const H = window.AdminWarehousePlaces.helpers;
const page = (answer, l = 'ar') => { lang = l; return PARTS.places.html(kit, answer); };
const plain = (x) => JSON.parse(JSON.stringify(x));
/** The page's text, as read (tags out, entities back). */
const text = (html) => html.replace(/<\/?(b|bdi)\b[^>]*>/g, '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
/** One place's card. */
const cardOf = (html, id) => {
  const at = html.indexOf(`data-pc-place="${id}"`);
  assert.ok(at > 0, `the card of ${id}`);
  const next = html.indexOf('data-pc-place="', at + 10);
  const rules = html.indexOf('class="pl-pc-rules"', at);
  return html.slice(at, next > 0 && next < rules ? next : rules);
};
const count = (s, re) => (s.match(re) || []).length;

// ---- The answers (the picture's story) ----
const place = (o) => ({ production: false, named: true, holds: { items: 0, qty: 0, value: 0 }, onTheWay: [], ...o });
const MAIN_ONLY = {
  list: [place({ id: 'main', name: { en: 'Warehouse', ar: 'المخزن' }, production: true, named: false, holds: { items: 4, qty: 215, value: 18490.5 } })],
  production: 'main',
  workers: [{ id: 'u-mahmoud', name: 'محمود حسن', storekeeper: true, cover: false, places: [], locked: false }],
  max: 20,
};
function two() {
  return {
    list: [
      place({ id: 'main', name: { en: 'Main warehouse', ar: 'المخزن الرئيسي' }, address: 'المعادي، شارع ٩', holds: { items: 4, qty: 215, value: 18490.5 } }),
      place({ id: 'p-nasr', name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, address: 'مدينة نصر، مكرم عبيد', production: true, createdAt: '2026-12-01T09:00:00.000Z' }),
      place({ id: 'p-old', name: { en: 'Old room', ar: 'الأوضة القديمة' }, archived: true }),
    ],
    production: 'p-nasr',
    workers: [
      { id: 'u-mahmoud', name: 'محمود حسن', storekeeper: true, cover: false, places: ['main'], locked: false },
      { id: 'u-karim', name: 'كريم عادل', storekeeper: true, cover: false, places: ['p-nasr', 'p-old'], locked: false },
      { id: 'u-ahmed', name: 'أحمد فوزي', storekeeper: false, cover: true, places: [], locked: false },
      { id: 'u-ops', name: 'سامي', storekeeper: false, cover: false, places: [], locked: false },
    ],
    max: 20,
  };
}

test('loads without a page: the helpers; with «المخزن» on the page it registers «الأماكن»', () => {
  assert.strictEqual(typeof H.blockers, 'function');
  assert.match(SRC, /window\.AdminWarehouse\.register\('places'/);
  assert.ok(PARTS.places && typeof PARTS.places.html === 'function' && typeof PARTS.places.load === 'function');
  const bare = {};
  vm.runInNewContext(SRC, { window: bare, Intl, Math, JSON, Number, String, Object, Array, Set, Map });
  assert.strictEqual(typeof bare.AdminWarehousePlaces.helpers.formOf, 'function', 'no page: helpers only');
});

test('one place: its card (the production place, nothing to archive), its storekeeper, the add form, no rename line', () => {
  const html = page(MAIN_ONLY);
  assert.strictEqual(count(html, /data-pc-place="/g), 1);
  const c = cardOf(html, 'main');
  const said = text(c);
  assert.match(said, /📍 المخزن ⭐/);
  assert.match(said, /بالإنجليزي: Warehouse/);
  assert.match(said, /⭐ مكان التسليم/);
  // Nobody has places ticked yet: the storekeeper works in the production place (src/wh-places.js scopeOf).
  assert.match(said, /أمين المخزن: محمود حسن بيستلم ويصرف ويجرد هنا، وبيشوف المكان ده بس/);
  assert.match(said, /بيغطي لما يغيب: محدش تقدر تعلّم حد من التشغيل في «الفريق والصلاحيات»/);
  assert.match(said, /٤ أصناف الكمية كلها: ٢١٥/);
  assert.match(said, /مفيش حاجة في الطريق منه أو ليه\./);
  assert.match(c, /data-pc-is-prod>⭐ ده مكان التسليم/);
  assert.doesNotMatch(c, /data-pc-prod=/);
  assert.match(c, /data-pc-archive="main" disabled aria-describedby="pl-pc-why-main"/);
  assert.match(said, /🔒 مينفعش يتأرشف: فيه بضاعة، وهو المكان الوحيد المفتوح عندنا\./, 'the only place: said once, not as the production place too');
  assert.doesNotMatch(html, /pl-pc-renamed/, '«المخزن» not renamed yet: no line');
  assert.match(html, /<form class="pl-pc-form" data-pc-add/);
  assert.doesNotMatch(html, /pl-pc-arch/, 'nothing archived: no folded line');
  // The rules: ⭐ and 🔀 (approved, W-90 point 2: a plain rule, no «اقتراح» and no example orders).
  assert.match(text(html), /مكان التسليم: الطلبات بتتحجز منه، وخاماتنا السادة بتروح منه للمطابع والورش/);
  assert.match(html, /<b>بيفضل محجوز في مكانه<\/b>/);
  assert.doesNotMatch(html, /اقتراح|POD-/);
  // Who works where: Mahmoud in «المخزن», Finance and Management everywhere, the link to the team screen.
  const who = text(html.slice(html.indexOf('pl-pc-whocard')));
  assert.match(who, /محمود حسن أمين المخزن 📍 المخزن/);
  assert.match(who, /الحسابات بتشوف كل الأماكن، ومبتحرّكش حاجة 🌐 كل الأماكن/);
  assert.match(who, /الإدارة بتشوف كل الأماكن، وهي بس اللي بتضيف الأماكن وتعلّم مين بيشتغل فين 🌐 كل الأماكن/);
  assert.match(html, /data-pc-team>علّم الأماكن من «الفريق والصلاحيات» ←/);
});

test('two places, the production place moved, one archived: the cards, the rename line, who works where, the folded archive', () => {
  const html = page(two());
  assert.strictEqual(count(html, /data-pc-place="/g), 2, 'open places only');
  // «المخزن» renamed: the line, with the new name kept in its own direction.
  assert.match(html, /class="rule ok pl-pc-renamed"/);
  assert.match(text(html), /«المخزن» القديم بقى اسمه «المخزن الرئيسي»: الاسم بس اللي اتغيّر، ولا رقم اتغيّر/);
  assert.match(html, /<b>«<bdi>المخزن الرئيسي<\/bdi>»<\/b>/);
  const main = cardOf(html, 'main');
  const nasr = cardOf(html, 'p-nasr');
  assert.match(text(main), /بالإنجليزي: Main warehouse · المعادي، شارع ٩/, 'as the picture');
  assert.match(main, /<bdi dir="ltr">Main warehouse<\/bdi>/);
  assert.match(main, /data-pc-prod="main">⭐ خليه مكان التسليم/);
  assert.doesNotMatch(main, /pl-star/);
  assert.match(nasr, /data-pc-is-prod/);
  assert.match(text(nasr), /📍 مخزن مدينة نصر ⭐/);
  // Who works here: Mahmoud at main; Karim at Nasr City (his archived place left out); Ahmed (no places) where orders are made.
  assert.match(text(main), /أمين المخزن: محمود حسن/);
  assert.match(text(main), /بيغطي لما يغيب: محدش/);
  assert.match(text(nasr), /أمين المخزن: كريم عادل بيستلم ويصرف ويجرد هنا، وبيشوف المكان ده بس/);
  assert.match(text(nasr), /بيغطي لما يغيب: أحمد فوزي من التشغيل: بيصرف بس، والإذن بيتسجل باسمه/);
  assert.doesNotMatch(html, /سامي/, 'Operations without the cover tick: not in the warehouse');
  assert.match(text(nasr), /فاضي المخزون بيوصله بتحويل/);
  // Archive: main holds stock; Nasr City is the production place.
  assert.match(text(main), /🔒 مينفعش يتأرشف: فيه بضاعة\./);
  assert.match(text(nasr), /🔒 مينفعش يتأرشف: هو مكان التسليم \(خلّي مكان تاني مكان التسليم الأول\)\./);
  // Who works where.
  const who = html.slice(html.indexOf('pl-pc-whocard'));
  assert.match(text(who), /كريم عادل أمين المخزن 📍 مخزن مدينة نصر/);
  assert.match(text(who), /أحمد فوزي التشغيل: بيغطي لما أمين المخزن يغيب 📍 مخزن مدينة نصر/);
  // The archived place, folded at the bottom.
  assert.match(html, /<details class="pl-pc-arch"><summary>🗄️ أماكن متأرشفة \(١\)<\/summary>/);
  assert.match(html, /data-pc-gone="p-old"/);
  assert.doesNotMatch(html, /[٠-٩] ·|· [٠-٩]/, 'no «·» by an Arabic number');
  // English: the other name in Arabic, right to left.
  const en = page(two(), 'en');
  assert.match(text(cardOf(en, 'main')), /In Arabic: المخزن الرئيسي · Maadi|In Arabic: المخزن الرئيسي/);
  assert.match(cardOf(en, 'main'), /<bdi dir="rtl">المخزن الرئيسي<\/bdi>/);
  assert.match(text(en), /The old “Warehouse” is now named “Main warehouse”/);
  assert.match(text(en), /Archived places \(1\)/);
  assert.doesNotMatch(text(en), /[«»]/);
});

test('why «أرشف» is off: stock, transfers on the way, the production place, the only place, as one sentence (the picture\'s)', () => {
  const a = two();
  const [main, nasr] = a.list;
  main.production = true;
  nasr.production = false;
  a.production = 'main';
  main.onTheWay = [{ id: 'n1', no: 'TR-0007', from: 'main', to: 'p-nasr' }, { id: 'n2', no: 'TR-0006', from: 'p-nasr', to: 'main' }];
  nasr.holds = { items: 3, qty: 227, value: 8935 };
  nasr.onTheWay = [main.onTheWay[0], main.onTheWay[1]];
  assert.deepStrictEqual(plain(H.blockers(a, main)), ['holds', 'way', 'prod']);
  assert.deepStrictEqual(plain(H.blockers(a, nasr)), ['holds', 'way']);
  const html = page(a);
  assert.match(text(cardOf(html, 'main')), /🔒 مينفعش يتأرشف: فيه بضاعة، وفيه تحويلين في الطريق منه وليه، وهو مكان التسليم \(خلّي مكان تاني مكان التسليم الأول\)\./);
  assert.match(text(cardOf(html, 'p-nasr')), /🔒 مينفعش يتأرشف: فيه بضاعة، وفيه تحويلين في الطريق منه وليه\./);
  // The transfers listed: going to / coming from, each with its number left to right.
  assert.match(text(cardOf(html, 'main')), /رايح لـ«مخزن مدينة نصر» TR-0007 في الطريق/);
  assert.match(text(cardOf(html, 'main')), /جاي من «مخزن مدينة نصر» TR-0006/);
  assert.match(cardOf(html, 'main'), /<span class="note-no">TR-0007<\/span>/);
  const en = page(a, 'en');
  assert.match(text(cardOf(en, 'main')), /Can’t be archived: it holds stock, two transfers are on the way to and from it, and it is the sending place \(make another place the sending place first\)\./);
  assert.match(text(cardOf(en, 'p-nasr')), /Can’t be archived: it holds stock, and two transfers are on the way to and from it\./);
  // One transfer, three, eleven: counted by the number.
  for (const [n, ar] of [[1, 'فيه تحويل في الطريق منه أو ليه'], [3, 'فيه ٣ تحويلات في الطريق منه وليه'], [11, 'فيه ١١ تحويل في الطريق منه وليه']]) {
    nasr.onTheWay = Array.from({ length: n }, (_, i) => ({ id: `t${i}`, no: `TR-${i}`, from: 'p-nasr', to: 'main' }));
    nasr.holds = { items: 0, qty: 0, value: 0 };
    assert.match(text(cardOf(page(a), 'p-nasr')), new RegExp(`مينفعش يتأرشف: ${ar}\\.`), String(n));
  }
  // Empty, nothing on the way, not the production place, another place open: «أرشف» on, no reason.
  nasr.onTheWay = [];
  assert.deepStrictEqual(plain(H.blockers(a, nasr)), []);
  const free = cardOf(page(a), 'p-nasr');
  assert.match(free, /data-pc-archive="p-nasr"\s*>/);
  assert.doesNotMatch(free, /data-pc-why/);
  assert.deepStrictEqual(plain(H.blockers(a, { ...nasr, archived: true })), [], 'an archived place: nothing to say');
});

test('the add form, or the limit once every place the server allows was added (archived ones count, today\'s warehouse not)', () => {
  const a = two();
  const fill = (n) => { a.list = [a.list[0], ...Array.from({ length: n }, (_, i) => place({ id: `p-${i}`, name: { en: `Place ${i}`, ar: `مكان ${i}` }, archived: i % 3 === 0, production: i === 1 }))]; a.production = 'p-1'; };
  fill(19);
  assert.strictEqual(H.atMax(a), false);
  let html = page(a);
  assert.match(html, /data-pc-add/);
  for (const x of ['ar', 'en', 'address']) assert.match(html, new RegExp(`id="pl-pc-add-${x}"[^>]*data-pc-field="add\\.${x}"`), x);
  assert.match(html, /id="pl-pc-add-ar"[^>]*dir="rtl"/);
  assert.match(html, /id="pl-pc-add-en"[^>]*dir="ltr"/);
  assert.match(text(html), /المكان الجديد بيبدأ فاضي: المخزون بيوصله بتحويل من مكان تاني أو باستلام بضاعة/);
  assert.match(html, /<b>جرد أول<\/b>/);
  assert.match(html, /data-pc-clear>إلغاء<\/button><button type="submit" class="btn btn-sm btn-primary">أضف المكان/);
  fill(20);
  assert.strictEqual(H.atMax(a), true);
  html = page(a);
  assert.doesNotMatch(html, /data-pc-add/);
  assert.match(text(html), /وصلنا لأقصى عدد أماكن ينفع نضيفه \(٢٠ مكان، والمتأرشفة محسوبة منهم\): مينفعش نضيف مكان تاني\./);
  assert.match(text(page(a, 'en')), /We have added the most places there can be \(20 places, archived ones included\)/);
  assert.strictEqual(H.atMax({ list: [], max: 0 }), false);
  // What the forms send: both names (one is enough: the server uses it for both), the address; no name, nothing sent.
  assert.deepStrictEqual(plain(H.bodyOf({ ar: '  مخزن   مدينة نصر ', en: 'Nasr City store', address: ' مدينة نصر ' })), { name: { ar: 'مخزن مدينة نصر', en: 'Nasr City store' }, address: 'مدينة نصر' });
  assert.deepStrictEqual(plain(H.bodyOf({ ar: '', en: 'Store 2' })), { name: { ar: '', en: 'Store 2' }, address: '' });
  assert.strictEqual(H.bodyOf({ ar: ' ', en: '' }), null);
  assert.strictEqual(H.bodyOf(null), null);
});

test('the rename form in the card: the names and address as they are, save and cancel', () => {
  const a = two();
  kit.state('places').edit = { id: 'main', ar: 'المخزن الرئيسي', en: 'Main warehouse', address: 'المعادي، شارع ٩' };
  try {
    const c = cardOf(page(a), 'main');
    assert.match(c, /<form class="pl-pc-form pl-pc-edit" data-pc-edit="main"/);
    assert.match(c, /id="pl-pc-ed-ar"[^>]*value="المخزن الرئيسي"/);
    assert.match(c, /id="pl-pc-ed-en"[^>]*value="Main warehouse"/);
    assert.match(c, /data-pc-cancel-edit>إلغاء<\/button><button type="submit" class="btn btn-sm btn-primary">احفظ/);
    assert.doesNotMatch(c, /data-pc-rename=/, 'the buttons make way for the form');
    assert.match(text(c), /الاسم بس اللي بيتغيّر: كل الأذونات والأرصدة بتفضل زي ما هي\./);
    assert.ok(PARTS.places.busy(kit), 'not redrawn by the refresh while renaming');
    assert.doesNotMatch(cardOf(page(a), 'p-nasr'), /data-pc-edit/);
  } finally { kit.state('places').edit = null; }
  assert.strictEqual(PARTS.places.busy(kit), false);
  kit.state('places').add = { ar: 'م', en: '', address: '' };
  assert.ok(PARTS.places.busy(kit), 'nor while a new place is typed');
  kit.state('places').add = { ar: '', en: '', address: '' };
});

test('the value only with the prices tick (Management & Finance only); a typed name is never HTML', () => {
  const a = two();
  perms = new Set(['wh', 'wh.qty', 'wh.prices']);
  let c = cardOf(page(a), 'main');
  assert.match(text(c), /١٨٬٤٩٠٫٥٠ ج\.م\. الإدارة والحسابات بس/);
  assert.match(c, /<span class="mg">/);
  perms = new Set(['wh', 'wh.qty']);
  try {
    c = cardOf(page(a), 'main');
    assert.doesNotMatch(c, /ج\.م|class="mg"/);
    assert.match(text(c), /٤ أصناف الكمية كلها: ٢١٥/, 'the quantities stay');
  } finally { perms = new Set(['wh', 'wh.qty', 'wh.prices']); }
  // An empty place has no value to show.
  assert.doesNotMatch(cardOf(page(a), 'p-nasr'), /ج\.م/);
  // A name typed with markup is shown as text.
  const b = two();
  b.list[1].name = { ar: '<img src=x onerror=alert(1)>', en: 'A & B' };
  const html = page(b);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
});

test('who works where: the ticked open places, or the production place when none is; a person in two places', () => {
  const a = two();
  assert.deepStrictEqual(plain(H.placesOf({ places: [] }, a)), ['p-nasr']);
  assert.deepStrictEqual(plain(H.placesOf({ places: ['p-old'] }, a)), ['p-nasr'], 'only an archived place: the production place');
  assert.deepStrictEqual(plain(H.placesOf({ places: ['p-nasr', 'main'] }, a)), ['p-nasr', 'main']);
  assert.deepStrictEqual(plain(H.peopleAt(a, 'p-nasr')).keepers.map((w) => w.id), ['u-karim']);
  assert.deepStrictEqual(plain(H.peopleAt(a, 'p-nasr')).covers.map((w) => w.id), ['u-ahmed']);
  a.workers[0].places = ['main', 'p-nasr'];
  const html = page(a);
  assert.match(text(cardOf(html, 'main')), /أمين المخزن: محمود حسن بيستلم ويصرف ويجرد هنا، وفي ⁨مخزن مدينة نصر⁩ كمان/);
  assert.match(text(cardOf(html, 'p-nasr')), /أمين المخزن: محمود حسن/);
  assert.match(text(cardOf(html, 'p-nasr')), /أمين المخزن: كريم عادل/);
  const who = html.slice(html.indexOf('pl-pc-whocard'));
  assert.match(text(who), /محمود حسن أمين المخزن 📍 المخزن الرئيسي 📍 مخزن مدينة نصر/);
  // Nobody in the warehouse yet: said so; Finance and Management still listed.
  const none = page({ ...two(), workers: [] });
  assert.match(text(none.slice(none.indexOf('pl-pc-whocard'))), /لسه مفيش أمين مخزن ولا حد من التشغيل بيغطي في الفريق\. 👤 الحسابات/);
  assert.match(text(cardOf(none, 'main')), /أمين المخزن: محدش علّم أمين مخزن للمكان ده في «الفريق والصلاحيات»/);
});

test('every word in both languages, the same {placeholders}; Arabic counts by the number; every key the page uses exists', () => {
  const keys = Object.keys(MINE);
  assert.ok(keys.length > 60, `${keys.length} words`);
  for (const k of keys) {
    assert.ok(k.startsWith('wh.pc.'), k);
    const [en, ar] = MINE[k];
    assert.ok(en && ar, `${k} in both`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${k}: the same placeholders`);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes with “…”`);
    assert.ok(!/·/.test(ar), `${k}: no «·» in the Arabic`);
    assert.ok(!/مورد|supplier/i.test(`${en} ${ar}`), `${k}: no supplier here`);
    assert.strictEqual(count(en, /\*\*/g) % 2, 0, `${k}: bold closed (en)`);
    assert.strictEqual(count(ar, /\*\*/g) % 2, 0, `${k}: bold closed (ar)`);
  }
  // The keys the page names, and the ones it builds (counted forms, the reasons).
  const used = new Set([...SRC.matchAll(/'(wh\.pc\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]));
  for (const f of ['one', 'two', 'few', 'many']) for (const w of ['wh.pc.items', 'wh.pc.places', 'wh.pc.why.way']) used.add(`${w}.${f}`);
  for (const r of ['holds', 'prod', 'last']) used.add(`wh.pc.why.${r}`);
  for (const k of used) assert.ok(MINE[k], `${k} has words`);
  for (const k of keys) assert.ok(used.has(k), `${k} is used`);
  assert.ok(WORDS['wh.lead.places'] && WORDS['wh.tab.places'], 'the lead and the button: the core\'s words');
  // «صنف واحد / صنفين / ٣ أصناف / ١١ صنف».
  const a = two();
  const said = [1, 2, 3, 11].map((n) => { a.list[0].holds = { items: n, qty: n, value: 1 }; return text(cardOf(page(a), 'main')).match(/(صنف واحد|صنفين|[٠-٩]+ أصناف|[٠-٩]+ صنف) الكمية/)[1]; });
  assert.deepStrictEqual(said, ['صنف واحد', 'صنفين', '٣ أصناف', '١١ صنف']);
  assert.deepStrictEqual([1, 2, 3, 10, 11, 20, 0, 1.5].map(H.formOf), ['one', 'two', 'few', 'few', 'many', 'many', 'many', 'many']);
  assert.deepStrictEqual([['a'], ['a', 'b'], ['a', 'b', 'c']].map((x) => H.joinWhy(x, false)), ['a', 'a, and b', 'a, b, and c']);
  assert.strictEqual(H.joinWhy(['فيه بضاعة', 'هو مكان التسليم'], true), 'فيه بضاعة، وهو مكان التسليم');
});

test('the styles stay inside «المخزن» and keep the picture\'s phone rules', () => {
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-warehouse-places.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [];
  const walk = (s) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) break;
      const headTxt = s.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < s.length && depth) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
      if (headTxt.startsWith('@media')) walk(s.slice(open + 1, j - 1));
      else sels.push(...headTxt.split(',').map((x) => x.trim()).filter(Boolean));
      i = j;
    }
  };
  walk(css);
  assert.ok(sels.length > 20);
  for (const s of sels) assert.ok(/^\.whm \.(pl-pc|wrows>\.pl-pc)/.test(s), `«${s}» is the page's own, inside «المخزن»`);
  assert.match(css, /@media \(max-width:700px\)/);
});
