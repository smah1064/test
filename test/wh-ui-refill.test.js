'use strict';

// «المخزن», phase 2, stage 4 (W-86; W-90 points 6 and 10): the refill suggestions on top of «التحويلات» (picture pl-5a,
// public/js/admin-warehouse-tr.js) and «قائمة الشراء» over all our places (picture pl-5b, public/js/admin-warehouse-buy.js),
// drawn by the real core's kit in a page-less window from the server's answers. With one place both look exactly as
// before; with two: one group per route, «حوّل N من …» for whoever may send it (it fills «تحويل جديد»), the information
// line for the receiving place, what no place has spare for and the way to «قائمة الشراء»; the list's «لمين», its
// quantity from what all places still lack, what comes by transfer, the rule with its link and the card of lines a
// transfer covers; every word in both languages.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PUB = path.join(__dirname, '../public/js');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of ['i18n-admin-finance.js', ...fs.readdirSync(PUB).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))]) vm.runInNewContext(read(`public/js/${f}`), { window: w });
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
const ctx = { window, document, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise, Error, encodeURIComponent, decodeURIComponent, setTimeout, clearTimeout };
vm.runInNewContext(read('public/vendor/qrcode-generator-1.4.4.js'), ctx);
window.qrcode = ctx.qrcode;
vm.runInNewContext(read('public/js/admin-warehouse.js'), ctx);
const W = window.AdminWarehouse;
const PARTS = {};
const register = W.register;
W.register = (id, p) => { PARTS[id] = p; register(id, p); };
for (const f of ['admin-warehouse-buy.js', 'admin-warehouse-tr.js']) vm.runInNewContext(read(`public/js/${f}`), ctx);
const TR = window.AdminWarehouseTr.helpers;
const BUY = window.AdminWarehouseBuy.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const strip = (html) => html.replace(/<[^>]*>/g, ' ').replace(/[‎‏⁦-⁩]/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

// ---------- The pictures' story: Main (the production place) and Nasr City ----------
const nm = (en, ar) => ({ en, ar });
const PLACES = [
  { id: 'main', name: nm('Main warehouse', 'المخزن الرئيسي'), production: true },
  { id: 'nasr', name: nm('Nasr City', 'مدينة نصر') },
];
const tee = (color, size, o) => ({ id: `${color}|${size}`, colorId: color, color: color === 'white' ? nm('White', 'أبيض') : nm('Black', 'أسود'), size: nm(size, size), code: `1001-0${color === 'white' ? 1 : 2}-0${size === 'M' ? 2 : 3}`, mode: 'stock', lowAt: 15, onTheWay: 0, between: 0, atWorkshops: 0, wasteHeld: 0, ...o });
const ITEMS = [
  { id: 'tee', name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', lines: [
    tee('black', 'M', { shelf: 43, reserved: 5, available: 38, lowAt: 25, atPlaces: { main: 40, nasr: 3 } }),
    tee('white', 'L', { shelf: 22, reserved: 8, available: 14, atPlaces: { main: 2, nasr: 20 } }),
    tee('black', 'L', { shelf: 13, reserved: 0, available: 13, atPlaces: { main: 4, nasr: 9 } }),
  ] },
  { id: 'film', name: 'فيلم DTF رول 60 سم', unit: 'roll', kind: 'supply', lines: [{ id: '', code: 'S-DTF-60', mode: 'stock', lowAt: 4, shelf: 3, reserved: 0, available: 3, atPlaces: { main: 3, nasr: 0 }, onTheWay: 0, between: 0, atWorkshops: 0 }] },
];
const RF_ITEMS = [
  { id: 'tee', name: 'تيشيرت قطن سادة', unit: 'piece', kind: 'blank', lines: ITEMS[0].lines.map((l) => ({ id: l.id, code: l.code, color: l.color, size: l.size })) },
  { id: 'film', name: 'فيلم DTF رول 60 سم', unit: 'roll', kind: 'supply', code: 'S-DTF-60', lines: [{ id: '', code: 'S-DTF-60', color: null, size: null }] },
];
/** GET /api/admin/warehouse/refills as the server sends it (picture pl-5a's numbers). */
const REFILL = (canMain = true, canNasr = false) => ({
  routes: [
    { from: 'main', to: 'nasr', fromName: PLACES[0].name, toName: PLACES[1].name, senders: ['محمود حسن'], canSend: canMain, pieces: 12, lines: [
      { materialId: 'tee', variantId: 'black|M', qty: 12, need: 12, toAvailable: 3, toMin: 15, fromAvailable: 35, fromShelf: 40, fromReserved: 5, fromMin: 10, spare: 25 },
    ] },
    { from: 'nasr', to: 'main', fromName: PLACES[1].name, toName: PLACES[0].name, senders: ['كريم عادل'], canSend: canNasr, pieces: 19, lines: [
      { materialId: 'tee', variantId: 'white|L', qty: 15, need: 16, toAvailable: -6, toMin: 10, fromAvailable: 20, fromShelf: 20, fromReserved: 0, fromMin: 5, spare: 15 },
      { materialId: 'tee', variantId: 'black|L', qty: 4, need: 6, toAvailable: 4, toMin: 10, fromAvailable: 9, fromShelf: 9, fromReserved: 0, fromMin: 5, spare: 4 },
    ] },
  ],
  short: [
    { materialId: 'tee', variantId: 'white|L', placeId: 'main', placeName: PLACES[0].name, qty: 1, available: -6, min: 10 },
    { materialId: 'tee', variantId: 'black|L', placeId: 'main', placeName: PLACES[0].name, qty: 2, available: 4, min: 10 },
    { materialId: 'film', variantId: '', placeId: 'main', placeName: PLACES[0].name, qty: 1, available: 3, min: 4 },
  ],
  items: RF_ITEMS,
});
/** GET /api/admin/warehouse/tobuy with two places (picture pl-5b) and, `one`, as one place sends it today. */
function TOBUY(one = false) {
  const lines = [
    { materialId: 'tee', variantId: 'white|L', why: 'low', need: 0, available: 14, lowAt: 15, orders: ['POD-1412'], partyId: 'p1', short: 1, forPlace: 'main', byTransfer: [{ from: 'nasr', to: 'main', qty: 15 }] },
    { materialId: 'tee', variantId: 'black|L', why: 'low', need: 0, available: 13, lowAt: 15, orders: [], partyId: 'p1', short: 2, forPlace: 'main', byTransfer: [{ from: 'nasr', to: 'main', qty: 4 }] },
    { materialId: 'film', variantId: '', why: 'low', need: 0, available: 3, lowAt: 4, orders: [], partyId: 'p2', short: 1, forPlace: 'main' },
  ].map((l) => (one ? (({ short, forPlace, byTransfer, ...rest }) => rest)(l) : l));
  return {
    lines,
    bySupplier: [{ partyId: 'p1', partyName: nm('Egyptian Textile Co.', 'شركة النسيج المصري'), lines: lines.slice(0, 2) }, { partyId: 'p2', partyName: nm('Nile Supplies Co.', 'شركة النيل للخامات'), lines: [lines[2]] }],
    covered: one ? [] : [{ materialId: 'tee', variantId: 'black|M', from: 'main', to: 'nasr', qty: 12, toAvailable: 3, toMin: 15, spare: 25, available: 38, level: 25 }],
    several: !one,
    items: RF_ITEMS.map(({ kind, code, ...m }) => m),
  };
}

// ---------- The dashboard around the screens: the real core, its kit, a host ----------
let host = null;
const CALLS = [];
const TOASTS = [];
/** Opens «المخزن» as someone: `perms`, Management or not, the places they work in (null: every place), the places shown. */
async function as({ lang = 'ar', perms = ['wh', 'wh.qty', 'wh.issue', 'wh.receive'], owner = false, mine = ['main'], place = 'main', one = false, answers = {} } = {}) {
  POD.lang = lang;
  W.reset();
  CALLS.length = 0;
  TOASTS.length = 0;
  const at = place === 'all' ? PLACES.map((p) => p.id) : [place];
  const where = one ? { list: [PLACES[0]], production: 'main', several: false, place: 'main', at: ['main'], mine } : { list: PLACES, production: 'main', several: true, place, at, mine };
  host = {
    can: (p) => perms.includes(p),
    access: () => ({ owner }),
    async api(url, o = {}) {
      CALLS.push({ url, method: o.method || 'GET', body: o.body });
      for (const [re, v] of Object.entries(answers)) if (new RegExp(re).test(url)) return typeof v === 'function' ? v(url, o) : plain(v);
      if (url.startsWith('/api/admin/warehouse?') || url === '/api/admin/warehouse') return { items: plain(ITEMS), me: { perms }, where, todo: { toBuy: 3 } };
      throw Object.assign(new Error(`no answer for ${url}`), { status: 404 });
    },
    toast(m, k) { TOASTS.push([m, k]); },
  };
  W.init(host);
  const kit = W.kit();
  await kit.reloadHome();
  return kit;
}
const LIST = { sent: [], waiting: [], done: [] };
/** A click on what `sel` finds (the part's own handler, as the core hands it on). */
const clickOn = (dataset, sel) => ({ target: { closest: (s) => (s === sel ? { dataset } : null) } });

// ==================== Pure helpers ====================
test('the refill answer as the card draws it: each route\'s lines with what is still to buy, the lines no route touches, the rest', () => {
  const plan = TR.refillPlan(REFILL());
  assert.deepStrictEqual(plan.routes.map((r) => [r.from, r.to, r.lines.map((l) => [l.variantId, l.qty, l.buy])]), [
    ['main', 'nasr', [['black|M', 12, 0]]],
    ['nasr', 'main', [['white|L', 15, 1], ['black|L', 4, 2]]],
  ], 'white L: 15 by transfer + buy 1; black L: 4 + buy 2');
  assert.deepStrictEqual(plain(plan.alone).map((s) => s.materialId), ['film'], 'no place has spare: the film only');
  assert.deepStrictEqual(plain(plan.rest).map((s) => [s.variantId, s.qty]), [['white|L', 1], ['black|L', 2]], 'what transfers can\'t cover');
  assert.deepStrictEqual(plain(TR.refillPlan(null)), { routes: [], alone: [], rest: [] });
  // (A line two places send to the same place: «+ شراء» said once.)
  const two = { routes: [{ from: 'a', to: 'main', lines: [{ materialId: 'm', variantId: '', qty: 2 }] }, { from: 'b', to: 'main', lines: [{ materialId: 'm', variantId: '', qty: 1 }] }], short: [{ materialId: 'm', variantId: '', placeId: 'main', qty: 3 }] };
  assert.deepStrictEqual(TR.refillPlan(two).routes.map((r) => r.lines[0].buy), [3, 0]);
});

test('«حوّل N من …»: a route fills «تحويل جديد» (from, to, its items in order, each line\'s quantity)', () => {
  const r = REFILL().routes[1];
  assert.deepStrictEqual(plain(TR.routeForm(r)), { from: 'nasr', to: 'main', order: ['tee'], values: { tee: { 'white|L': 15, 'black|L': 4 } } });
  assert.strictEqual(TR.findRoute(REFILL(), 'nasr', 'main').pieces, 19);
  assert.strictEqual(TR.findRoute(REFILL(), 'nasr', 'zamalek'), null);
  assert.strictEqual(TR.findRoute(null, 'main', 'nasr'), null);
});

test('«قائمة الشراء»: with several places the quantity starts at what all places still lack after the transfers', () => {
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 14, lowAt: 15, short: 1 }), 1, 'white L: 14 of 15 after 15 come by transfer: 1 (not 1.5 × the level)');
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 13, lowAt: 15, short: 2 }), 2);
  assert.strictEqual(BUY.suggest({ why: 'short', need: 5, available: -5, lowAt: 10, short: 5 }), 5, 'max(short, need)');
  assert.strictEqual(BUY.suggest({ why: 'perOrder', need: 2, available: -2, lowAt: null, short: 0 }), 2, 'what the orders need');
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 4, lowAt: 4, short: 0 }), 1, 'at least one');
  assert.strictEqual(BUY.suggest({ why: 'low', short: 2 }), null, 'no quantities shown: nothing typed in advance');
  // (One place: exactly as before.)
  assert.strictEqual(BUY.suggest({ why: 'low', need: 0, available: 14, lowAt: 15 }), 9);
  // What comes by transfer, one per sending place.
  assert.deepStrictEqual(plain(BUY.byFrom([{ from: 'nasr', to: 'main', qty: 3 }, { from: 'zam', to: 'main', qty: 5 }, { from: 'nasr', to: 'x', qty: 2 }])), [{ from: 'nasr', qty: 5 }, { from: 'zam', qty: 5 }]);
  assert.deepStrictEqual(plain(BUY.byFrom(undefined)), []);
  assert.deepStrictEqual(['all', 'paid', 'low'].map(BUY.coveredShown), [true, false, true]);
});

// ==================== 5a: the refill suggestions on «التحويلات» ====================
test('one place: «التحويلات» has no refill card (nothing asked of the server\'s empty answer), exactly as before', async () => {
  const kit = await as({ one: true, answers: { '/transfers': LIST, '/refills': { routes: [], short: [], items: [] } } });
  const d = await PARTS.tr.load(kit);
  const out = PARTS.tr.html(kit, d);
  assert.ok(!/data-tr-rf|tr-rf/.test(out), 'no card');
  assert.ok(CALLS.some((c) => c.url === '/api/admin/warehouse/refills'), 'asked without ?place= until one is picked');
  // (No answer at all, or without «يشوف الكميات»: no card, and the list still opens.)
  const kit2 = await as({ answers: { '/transfers': LIST } });
  const d2 = await PARTS.tr.load(kit2);
  assert.strictEqual(d2.refill, null);
  assert.ok(!/tr-rf/.test(PARTS.tr.html(kit2, d2)));
  const kit3 = await as({ perms: ['wh', 'wh.issue'], answers: { '/transfers': LIST } });
  await PARTS.tr.load(kit3);
  assert.ok(!CALLS.some((c) => /refills/.test(c.url)), 'without quantities: not asked');
});

test('the card (Arabic): one group per route, both places\' numbers, «حوّل ١٢ من …» for the sender, the information line for the receiver', async () => {
  const kit = await as({ mine: ['main'], place: 'main', answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  const d = await PARTS.tr.load(kit);
  const out = PARTS.tr.html(kit, d);
  const text = strip(out);
  assert.ok(out.indexOf('data-tr-rf') < out.indexOf('tr-list'), 'on top of the list');
  assert.match(text, /اقتراحات التحويل الزيادة = المتاح في المكان − حده. بنحوّل الزيادة الأول، ونشتري الباقي بس./);
  assert.match(out, /data-tr-rf-fold aria-expanded="true"[^>]*>اقفل <span aria-hidden="true">▴/);
  // Route 1: Main → Nasr City, his to send.
  const r1 = out.split('data-tr-rf-route="main|nasr"')[1].split('data-tr-rf-route=')[0];
  assert.match(strip(r1), /🔁 📍 المخزن الرئيسي ← 📍 مدينة نصر بيبعت: محمود حسن \(المخزن الرئيسي\)/);
  assert.match(strip(r1), /تيشيرت قطن سادة أسود M مدينة نصر: متاح ٣ والحد ١٥، يعني محتاج ١٢ المخزن الرئيسي: متاح ٣٥ \(على الرف ٤٠، محجوز ٥\) والحد ١٠، يعني زيادة ٢٥ ١٢ تحويل/);
  assert.match(strip(r1), /على قايمة محمود حسن في المخزن الرئيسي؛ واللي في مدينة نصر بيشوفوه معلومة بس./);
  assert.match(r1, /<button type="button" class="btn btn-sm btn-dark tr-rf-go" data-tr-rf-go data-f="main" data-t="nasr">حوّل ١٢ من ⁨المخزن الرئيسي⁩<\/button>/);
  // Route 2: Nasr City → Main: information only for him.
  const r2 = out.split('data-tr-rf-route="nasr|main"')[1].split('tr-rf-short')[0];
  assert.ok(!/data-tr-rf-go/.test(r2), 'no button for whoever can\'t send it');
  assert.match(strip(r2), /الاقتراح عند مدينة نصر: هو اللي بيبعت/);
  assert.match(strip(r2), /المخزن الرئيسي: متاح −٦ والحد ١٠، يعني محتاج ١٦ مدينة نصر: متاح ٢٠ والحد ٥، يعني زيادة ١٥ ١٥ تحويل \+ شراء ١/);
  assert.match(strip(r2), /تيشيرت قطن سادة أسود L .* ٤ تحويل \+ شراء ٢/);
  // What no place has spare for, and the way to «قائمة الشراء».
  const sh = out.slice(out.indexOf('tr-rf-short'));
  assert.match(strip(sh), /🛒 مفيش زيادة في أي مكان: للشراء/);
  assert.match(strip(sh), /🎞️ فيلم DTF رول 60 سم 📍 المخزن الرئيسي المخزن الرئيسي: متاح ٣ والحد ٤، يعني محتاج ١ مفيش زيادة منه في أي مكان تاني ١ رول، شراء/);
  assert.match(strip(sh), /الباقي بعد التحويل كمان في قائمة الشراء: تيشيرت قطن سادة أبيض L ١، تيشيرت قطن سادة أسود L ٢./);
  assert.match(sh, /<button type="button" class="btn btn-sm tr-rf-buybtn" data-wh-view="buy">قائمة الشراء \(٣ سطور\) ←<\/button>/);
  assert.ok(!/ج\.م|EGP/.test(out), 'no money');
  assert.ok(CALLS.some((c) => c.url === '/api/admin/warehouse/refills'), 'the refills of the places shown');
});

test('the receiving storekeeper sees his route as information; Management may send every route; what is on the way is said', async () => {
  const kit = await as({ mine: ['nasr'], place: 'nasr', answers: { '/transfers': LIST, '/refills': REFILL(false, true) } });
  const out = PARTS.tr.html(kit, await PARTS.tr.load(kit));
  const r1 = out.split('data-tr-rf-route="main|nasr"')[1].split('data-tr-rf-route=')[0];
  assert.ok(!/data-tr-rf-go/.test(r1));
  assert.match(strip(r1), /الاقتراح عند المخزن الرئيسي: هو اللي بيبعت/);
  assert.match(out, /data-tr-rf-go data-f="nasr" data-t="main">حوّل ١٩ من ⁨مدينة نصر⁩</);
  // Management, in English: both buttons; pieces already on the way to the place that needs them.
  const rf = REFILL(true, true);
  rf.routes[0].lines[0] = { ...rf.routes[0].lines[0], need: 10, qty: 10 };
  rf.routes[0].pieces = 10;
  rf.routes[0].senders = [];
  const kitM = await as({ lang: 'en', owner: true, mine: null, place: 'all', perms: ['wh', 'wh.qty', 'wh.prices', 'wh.issue', 'wh.receive'], answers: { '/transfers': LIST, '/refills': rf } });
  const en = PARTS.tr.html(kitM, await PARTS.tr.load(kitM));
  const t = strip(en);
  assert.strictEqual((en.match(/data-tr-rf-go /g) || []).length, 2);
  assert.match(t, /Refill suggestions Spare = what a place has available − its own minimum. We transfer what is spare first, and buy only the rest. Fold ▴/);
  assert.match(t, /📍 Main warehouse → 📍 Nasr City Sent by: Main warehouse/, 'no storekeeper there: the place');
  assert.match(t, /Nasr City: 3 available and 2 on the way, minimum 15 → needs 10/);
  assert.match(t, /Main warehouse: 35 available \(40 on the shelf, 5 reserved\), minimum 10 → 25 spare 10 transfer/);
  assert.match(t, /On Main warehouse’s list; Nasr City sees it as information only. Transfer 10 from Main warehouse/);
  assert.match(t, /Main warehouse: −6 available, minimum 10 → needs 16 Nasr City: 20 available, minimum 5 → 15 spare 15 transfer \+ buy 1/);
  assert.match(t, /On كريم عادل’s list at Nasr City; Main warehouse sees it as information only. Transfer 19 from Nasr City/);
  assert.match(t, /No place has spare: to buy 🎞️ فيلم DTF رول 60 سم 📍 Main warehouse Main warehouse: 3 available, minimum 4 → needs 1 No other place has spare 1 roll to buy/);
  assert.match(t, /What transfers can’t cover is on the “to buy” list too: .*White L 1, .*Black L 2\. To buy \(3 lines\) →/);
  assert.ok(!/[←]/.test(t.split('Refill suggestions')[1].split('To buy (3 lines)')[0]), 'English arrows point right');
});

test('fold: the card keeps its head, how many suggestions and pieces; «اعرض ▾» opens it again', async () => {
  const kit = await as({ answers: { '/transfers': LIST, '/refills': REFILL() } });
  const d = await PARTS.tr.load(kit);
  assert.strictEqual(await PARTS.tr.click(clickOn({}, '[data-tr-rf-fold]'), kit, d), true);
  let out = PARTS.tr.html(kit, d);
  assert.ok(!/data-tr-rf-route|tr-rf-rows/.test(out), 'folded: no rows');
  assert.match(strip(out), /اقتراحات التحويل اقتراحين، ٣١ قطعة للتحويل اعرض ▾/);
  assert.match(out, /aria-expanded="false"/);
  await PARTS.tr.click(clickOn({}, '[data-tr-rf-fold]'), kit, d);
  out = PARTS.tr.html(kit, d);
  assert.match(out, /data-tr-rf-route="main\|nasr"/);
});

test('«حوّل ١٢ من المخزن الرئيسي» opens «تحويل جديد» filled: from, to, the lines and quantities, changeable, then as always', async () => {
  const kit = await as({ answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  const st = kit.state('tr');
  const d = await PARTS.tr.load(kit);
  CALLS.length = 0;
  assert.strictEqual(await PARTS.tr.click(clickOn({ f: 'main', t: 'nasr' }, '[data-tr-rf-go]'), kit, d), true);
  assert.deepStrictEqual(plain({ from: st.send.from, to: st.send.to, order: st.send.order, values: st.send.values, refill: st.send.refill }), { from: 'main', to: 'nasr', order: ['tee'], values: { tee: { 'black|M': '١٢' } }, refill: true });
  assert.ok(CALLS.some((c) => c.url === '/api/admin/warehouse?place=main'), 'the sending place\'s own numbers under the boxes');
  const out = PARTS.tr.html(kit, d);
  assert.match(out, /<select id="tr-from"[^>]*>[^]*?value="main" selected/);
  assert.match(out, /<select id="tr-to"[^>]*><option value="nasr" selected/);
  assert.match(out, /data-tr-q="tee" data-v="black\|M"[^>]*value="١٢"/, 'the quantity typed in, in the page\'s digits');
  assert.match(strip(out), /متعبّي من اقتراح التحويل: الأرقام تقدر تغيّرها قبل ما تبعت./);
  assert.match(out, /data-tr-send/, '«ابعت التحويل», then exactly as today');
  // (The form reads it back as the server takes it; changed before sending.)
  assert.deepStrictEqual(plain(TR.formLines(st.send.values, st.send.order, kit.qtyOf).lines), [{ materialId: 'tee', variantId: 'black|M', qty: 12 }]);
  PARTS.tr.input({ target: { dataset: { trQ: 'tee', v: 'black|M' }, value: '10', hasAttribute: () => false } }, kit, d);
  assert.strictEqual(TR.formLines(st.send.values, st.send.order, kit.qtyOf).total, 10);
  // In English the numbers are typed in English digits.
  const kitE = await as({ lang: 'en', answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  const dE = await PARTS.tr.load(kitE);
  await PARTS.tr.click(clickOn({ f: 'main', t: 'nasr' }, '[data-tr-rf-go]'), kitE, dE);
  assert.strictEqual(kitE.state('tr').send.values.tee['black|M'], '12');
  assert.match(strip(PARTS.tr.html(kitE, dE)), /Filled from the refill suggestion: the numbers can be changed before sending./);
  // A route gone meanwhile (or not his): said, and the card drawn again.
  const kit2 = await as({ answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  const d2 = await PARTS.tr.load(kit2);
  await PARTS.tr.click(clickOn({ f: 'nasr', t: 'main' }, '[data-tr-rf-go]'), kit2, d2);
  assert.strictEqual(kit2.state('tr').send, undefined);
  assert.match(TOASTS[0][0], /الاقتراح ده اتغيّر/);
  // A plain «+ تحويل جديد» is never marked as filled from a suggestion.
  const kit3 = await as({ answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  const d3 = await PARTS.tr.load(kit3);
  await PARTS.tr.click(clickOn({}, '[data-tr-new]'), kit3, d3);
  assert.ok(!kit3.state('tr').send.refill);
  assert.ok(!/tr-rf-filled/.test(PARTS.tr.html(kit3, d3)));
});

test('another screen opens a route\'s form: kit.open(\'tr\', { refillGo: { from, to } })', async () => {
  const kit = await as({ answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  const st = kit.state('tr');
  st.refillGo = { from: 'main', to: 'nasr' };
  const d = await PARTS.tr.load(kit);
  assert.strictEqual(st.refillGo, null, 'used once');
  assert.deepStrictEqual(plain(st.send.values), { tee: { 'black|M': '١٢' } });
  assert.match(PARTS.tr.html(kit, d), /id="tr-send"/);
  // Not his, or gone: the list, and why.
  const kit2 = await as({ answers: { '/transfers': LIST, '/refills': REFILL(true, false) } });
  kit2.state('tr').refillGo = { from: 'nasr', to: 'main' };
  await PARTS.tr.load(kit2);
  assert.strictEqual(kit2.state('tr').send, undefined);
  assert.strictEqual(TOASTS.length, 1);
});

test('only lines no place has spare for: the card says so, a long list stops at six, and the way to «قائمة الشراء»', async () => {
  const many = { routes: [], short: Array.from({ length: 9 }, (_, i) => ({ materialId: 'tee', variantId: i % 2 ? 'white|L' : 'black|L', placeId: 'main', placeName: PLACES[0].name, qty: i + 1, available: 0, min: i + 1 })), items: RF_ITEMS };
  const kit = await as({ answers: { '/transfers': LIST, '/refills': many } });
  const out = PARTS.tr.html(kit, await PARTS.tr.load(kit));
  assert.strictEqual((out.match(/data-tr-rf-short=/g) || []).length, 6);
  assert.match(strip(out), /و٣ كمان في قائمة الشراء./);
  assert.match(strip(out), /اللي مفيش منه زيادة في أي مكان موجود في قائمة الشراء./);
  assert.match(out, /data-wh-view="buy"/);
  assert.ok(!/data-tr-rf-go/.test(out));
});

// ==================== 5b: «قائمة الشراء» over all places ====================
test('one place: «قائمة الشراء» exactly as before (the orders\' column, no «لمين», no rule on top, no covered card)', async () => {
  const kit = await as({ one: true, owner: true, mine: null, perms: ['wh', 'wh.qty', 'wh.prices'] });
  const out = PARTS.buy.html(kit, TOBUY(true));
  assert.match(out, /<th class="">الطلب<\/th>/);
  assert.ok(!/لمين|buy-all|buy-cov|buy-pl|buy-why|data-wh-view="tr"/.test(out));
  assert.match(out, /data-buy-q="tee\|white\|L"[^>]*value="٩"/, 'the quantity as before: up to 1.5 × the level');
  assert.match(strip(out), /الكمية بتتكتب أول مرة = اللي ناقص للطلبات/);
  assert.match(out, /<bdi class="l">POD-1412<\/bdi><\/td>/, 'the orders in their column');
});

test('two places (Arabic): «لمين», the quantity from what all places lack, all places\' numbers, what comes by transfer, the rule and its link', async () => {
  const kit = await as({ owner: true, mine: null, place: 'all', perms: ['wh', 'wh.qty', 'wh.prices'] });
  const out = PARTS.buy.html(kit, TOBUY());
  const text = strip(out);
  // The rule on top, with the way to the refill suggestions.
  assert.match(out, /<div class="rule buy-all"><span aria-hidden="true">🔁<\/span><span><b>كل الأماكن مع بعض:<\/b> عمرنا ما بنشتري حاجة فيه منها زيادة في مكان تاني/);
  assert.match(out, /<button type="button" class="link-btn buy-trlink" data-wh-view="tr">اقتراحات التحويل ←<\/button>/);
  assert.ok(out.indexOf('buy-all') < out.indexOf('buy-group'), 'above the suppliers');
  // The columns: «لمين» in place of the orders.
  assert.match(out, /<th class="">الصنف<\/th><th class="">ليه<\/th><th class="n">الكمية<\/th><th class="buy-for">لمين<\/th>/);
  assert.ok(!/<th class="">الطلب<\/th>/.test(out));
  // White L: 1 (what all places still lack), for Main; the numbers and the transfer; its order under «ليه».
  const wL = out.split('<tr').find((r) => r.includes('data-buy-q="tee|white|L"'));
  assert.match(wL, /value="١"/);
  assert.match(strip(wL), /قرب يخلص كل الأماكن: متاح ١٤ \(على الرف ٢٢، محجوز ٨\)، والحدود ١٥ 🔁 ١٥ جايين بتحويل من مدينة نصر للطلبات: POD-1412/);
  assert.match(wL, /<td class="buy-for" data-l="لمين"><span class="buy-pl">📍 <bdi>المخزن الرئيسي<\/bdi><\/span><\/td>/);
  const bL = out.split('<tr').find((r) => r.includes('data-buy-q="tee|black|L"'));
  assert.match(bL, /value="٢"/);
  assert.match(strip(bL), /كل الأماكن: متاح ١٣، والحدود ١٥ 🔁 ٤ جايين بتحويل من مدينة نصر/, 'nothing reserved: no shelf and reserved');
  const film = out.split('<tr').find((r) => r.includes('data-buy-q="film|"'));
  assert.match(film, /value="١"/);
  assert.match(strip(film), /كل الأماكن: متاح ٣ رول، والحدود ٤ رول مفيش زيادة في أي مكان/);
  assert.match(film, /<small class="buy-tr">مفيش زيادة في أي مكان<\/small>/);
  // Not on the list: another place has spare.
  const cov = out.slice(out.indexOf('buy-cov'));
  assert.match(strip(cov), /مش في القايمة: فيه زيادة في مكان تاني 👕 تيشيرت قطن سادة أسود M 📍 مدينة نصر مدينة نصر تحت حده \(٣ من ١٥\)، بس المخزن الرئيسي فيه ٢٥ زيادة: بيتحوّل ١٢، مش بيتشترى. كل الأماكن: متاح ٣٨، والحدود ٢٥. تحويل/);
  assert.match(cov, /<span class="tg violet">تحويل<\/span>/);
  // The rule under it.
  assert.match(text, /الكمية بتبدأ باللي كل الأماكن مع بعض ناقصاه بعد التحويلات، وتقدر تغيّرها قبل ما تبعت. «لمين»: المكان اللي محتاجها، وهناك تتستلم وتتعِد في «استلام»؛ ساعتها السطر بيختفي لوحده./);
  assert.ok(!/الكمية بتتكتب أول مرة/.test(text));
  // «لطلبات مدفوعة»: nothing for paid orders, and no covered card.
  kit.state('buy').chip = 'paid';
  assert.ok(!/buy-cov/.test(PARTS.buy.html(kit, TOBUY())));
  kit.state('buy').chip = 'low';
  assert.match(PARTS.buy.html(kit, TOBUY()), /buy-cov/);
});

test('two places in English; one place shown: no shelf and reserved for all places; without quantities: no numbers', async () => {
  const kit = await as({ lang: 'en', owner: true, mine: null, place: 'all', perms: ['wh', 'wh.qty', 'wh.prices'] });
  const out = PARTS.buy.html(kit, TOBUY());
  const text = strip(out);
  assert.match(text, /All places together: we never buy what another place holds spare\. The spare is transferred first; what is here is only the rest\. It is one list for the whole company, whichever place is chosen at the top\. Refill suggestions →/);
  assert.match(text, /Item Why Qty For/);
  assert.match(text, /Low All places: 14 available \(22 on the shelf, 8 reserved\), minimums 15 🔁 15 come by transfer from Nasr City For orders: POD-1412/);
  assert.match(text, /All places: 3 roll available, minimums 4 roll No place has spare/);
  assert.match(text, /Not on the list: another place has spare .*Black M 📍 Nasr City Nasr City is under its minimum \(3 of 15\), but Main warehouse has 25 spare: 12 are transferred, not bought\. All places: 38 available, minimums 25\. Transfer/);
  assert.match(text, /The quantity starts as what all places together still lack after the transfers/);
  // One place shown at the top (a storekeeper's): the list is the same, all places' numbers without the shelf (it is his).
  const kitS = await as({ mine: ['nasr'], place: 'nasr', perms: ['wh', 'wh.qty'] });
  const s = strip(PARTS.buy.html(kitS, TOBUY()));
  assert.match(s, /كل الأماكن: متاح ١٤، والحدود ١٥ 🔁 ١٥ جايين بتحويل من مدينة نصر/);
  // Without «يشوف الكميات» the server leaves the numbers out: the tags and the places only.
  const blind = JSON.parse(JSON.stringify(TOBUY(), (k, v) => (['short', 'need', 'available', 'lowAt', 'qty', 'toAvailable', 'toMin', 'spare', 'level', 'byTransfer'].includes(k) ? undefined : v)));
  const kitB = await as({ mine: ['main'], place: 'main', perms: ['wh'] });
  const b = PARTS.buy.html(kitB, blind);
  assert.ok(!/كل الأماكن: متاح|جايين بتحويل|مفيش زيادة في أي مكان/.test(strip(b)));
  assert.match(strip(b), /مدينة نصر تحت حده، بس المخزن الرئيسي فيه زيادة: بيتحوّل، مش بيتشترى./);
  assert.match(b, /data-buy-q="tee\|white\|L"[^>]*value=""/);
});

test('print with several places: «لمين» beside the orders', async () => {
  const kit = await as({ owner: true, mine: null, place: 'all', perms: ['wh', 'wh.qty', 'wh.prices'] });
  let printed = '';
  kit.print = (html) => { printed = html; };
  await PARTS.buy.click(clickOn({}, '[data-buy-print]'), kit, TOBUY());
  assert.match(printed, /<th class="n">الكمية<\/th><th>لمين<\/th><th>الطلب<\/th>/);
  assert.match(strip(printed), /تيشيرت قطن سادة أبيض L 1001-01-03 قطعة واحدة المخزن الرئيسي POD-1412/);
  const kit1 = await as({ one: true, owner: true, mine: null, perms: ['wh', 'wh.qty', 'wh.prices'] });
  kit1.print = (html) => { printed = html; };
  await PARTS.buy.click(clickOn({}, '[data-buy-print]'), kit1, TOBUY(true));
  assert.ok(!/لمين/.test(printed), 'one place: as before');
});

// ==================== The words ====================
test('the words: every refill and «to buy» key in both languages, the same placeholders, the site\'s wording', () => {
  const src = read('public/js/admin-warehouse-tr.js') + read('public/js/admin-warehouse-buy.js');
  const used = new Set([...src.matchAll(/'(wh\.(?:tr\.rf|buy\.pl)\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]));
  for (const f of ['one', 'two', 'few', 'many']) used.add(`wh.tr.rf.n.${f}`);
  for (const f of ['one', 'many']) used.add(`wh.buy.pl.byTr.${f}`);
  for (const k of ['', 'Res', 'NoMin', 'ResNoMin']) used.add(`wh.tr.rf.spare${k}`);
  assert.ok(used.size > 40, `${used.size} keys`);
  for (const key of used) assert.ok(WORDS[key], `${key} has words`);
  const keys = Object.keys(WORDS).filter((k) => /^wh\.(tr\.rf|buy\.pl)\.|^wh\.lead\.buy\.several$/.test(k));
  for (const key of keys) {
    const [en, ar] = WORDS[key];
    assert.ok(en && ar, key);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${key}: the same placeholders`);
    assert.ok(!/→/.test(ar), `${key}: no “→” in Arabic`);
    assert.ok(!/·/.test(ar), `${key}: «، » in Arabic`);
    assert.ok(!/[«»]/.test(en), `${key}: “…” in English`);
    assert.ok(!/workshop|printer|ورش|مطبع/i.test(`${en} ${ar}`) || !/supplier|مورد/i.test(`${en} ${ar}`), `${key}: a supplier is never a printer or a workshop`);
    assert.ok(!/cash on delivery|الدفع عند الاستلام/i.test(`${en} ${ar}`), key);
    if (key.startsWith('wh.tr.')) assert.ok(!/مورد|supplier/i.test(`${en} ${ar}`), `${key}: our places, not suppliers`);
  }
  // (The pictures' words.)
  assert.strictEqual(WORDS['wh.tr.rf.info'][1], 'الاقتراح عند {from}: هو اللي بيبعت');
  assert.strictEqual(WORDS['wh.tr.rf.go'][1], 'حوّل {n} من {from}');
  assert.strictEqual(WORDS['wh.tr.rf.fold'][1], 'اقفل');
  assert.strictEqual(WORDS['wh.buy.pl.for'][1], 'لمين');
  assert.strictEqual(WORDS['wh.buy.pl.covTitle'][1], 'مش في القايمة: فيه زيادة في مكان تاني');
  assert.strictEqual(WORDS['wh.buy.pl.noSpare'][1], 'مفيش زيادة في أي مكان');
});

test('the new styles stay inside «المخزن»; a phone\'s buttons are finger-size', () => {
  const tr = read('public/css/admin-warehouse-tr.css');
  const inn = read('public/css/admin-warehouse-in.css');
  for (const sel of ['.tr-rf-foot', '.tr-rf-by', '.tr-rf-q']) assert.ok(tr.includes(`.whm ${sel}`), sel);
  for (const sel of ['.buy-pl', '.buy-why', '.buy-trlink', '.rule.buy-all']) assert.ok(inn.includes(`.whm ${sel}`), sel);
  const phone = inn.slice(inn.indexOf('@media (max-width:700px)'));
  assert.match(phone, /\.whm \.buy-trlink\{display:inline-flex;align-items:center;min-height:44px\}/, 'the link on a phone: 44 px');
  assert.match(tr.slice(tr.indexOf('@media (max-width:700px)')), /\.whm \.tr-rf-foot \.btn\{flex:1 1 100%\}/, 'the route\'s button: the row\'s width on a phone');
});
