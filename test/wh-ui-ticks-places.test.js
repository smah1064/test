'use strict';

// The places ticked per person in «الفريق والصلاحيات» (public/js/admin-staff.js; picture pl-7, W-83 and W-90 points 4–5),
// drawn by the page's own files in a sandbox (no server, no browser): with one place of ours nothing new is drawn; with
// two, «مين عنده الدور ده، وفين» replaces «مين عنده الدور ده», each storekeeper's boxes ticked from his `places`, the
// production place ticked for one with none (and a line saying so), no boxes for a protected Management account, the
// role's rule line, the cover's own places once his switch is on, «بيشوفوا كل الأماكن»; a tick sends that person's
// places at once, and the server's refusal of a storekeeper's last place is said under him with his box still ticked.
// Every new word in both languages, by the site's rules.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROLES = require('../src/roles');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const STAFF = read('js/admin-staff.js');
const MINE = (() => { const w = { POD_STRINGS: {} }; vm.runInNewContext(read('js/i18n-admin-warehouse-items.js'), { window: w }); return w.POD_STRINGS; })();
const FSI = '⁨';
const PDI = '⁩';

/** A tiny document: the team screen's box (#tab-staff, its innerHTML and its listeners) and the toasts. */
function fakeDocument() {
  const byId = {};
  const make = (tag) => ({
    tagName: tag.toUpperCase(), children: [], attrs: {}, className: '', textContent: '', id: '', dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} },
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, contains: () => false, focus() {},
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { this.children.push(c); c.parent = this; if (c.id) byId[c.id] = c; return c; },
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); },
  });
  const tab = { ...make('section'), id: 'tab-staff', innerHTML: '', on: {}, addEventListener(type, fn) { this.on[type] = fn; } };
  byId['tab-staff'] = tab;
  const body = make('body');
  return {
    tab,
    body,
    readyState: 'complete',
    title: '',
    activeElement: null,
    documentElement: { style: {}, dataset: {} },
    createElement: make,
    getElementById: (id) => byId[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    dispatchEvent() {},
  };
}

/** The team screen in a sandbox, signed in as Management, the server's answers from `answer(url, opts)`. */
function screen(lang, answer) {
  const document = fakeDocument();
  // (The page's own globals: `window` is the sandbox itself, as in a browser.)
  const ctx = {
    document, console, Intl, Date, URL, URLSearchParams, addEventListener() {}, scrollTo() {}, scrollY: 0,
    localStorage: { getItem: (k) => (k === 'pod-lang' ? lang : null), setItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { origin: 'https://ebda3.example', pathname: '/admin', search: '', href: '' },
    navigator: {},
    matchMedia: () => ({ matches: false }),
    setTimeout: () => 0,
    clearTimeout() {},
    CSS: { escape: (s) => String(s) },
    CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } },
  };
  ctx.window = ctx;
  const window = ctx;
  vm.createContext(ctx);
  for (const f of ['js/i18n.js', 'js/i18n-admin-shipping.js', 'js/i18n-admin-roles.js', 'js/i18n-admin-warehouse.js', 'js/i18n-admin-warehouse-items.js', 'js/common.js', 'js/admin-roles.js', 'js/admin-staff.js']) vm.runInContext(read(f), ctx, { filename: f });
  const access = window.AdminRoles.access({ ok: true, roles: ['owner'], perms: [], id: 'boss', name: 'boss' });
  const calls = [];
  window.AdminStaff.init({
    access: () => access,
    api: async (url, opts = {}) => {
      calls.push({ url, method: opts.method || 'GET', body: opts.body ? JSON.parse(opts.body) : null });
      return answer(url, opts);
    },
  });
  /** A click on an element with these data attributes (as the screen's markup has them). */
  const click = async (attrs) => {
    const dataset = Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k.replace(/^data-/, '').replace(/-([a-z])/g, (m, c) => c.toUpperCase()), v]));
    const target = { dataset, closest: (sel) => { const m = /^\[([a-z-]+)\]$/.exec(sel); return m && m[1] in attrs ? target : null; } };
    document.tab.on.click({ target, preventDefault() {} });
    for (let i = 0; i < 5; i += 1) await new Promise((r) => setImmediate(r));
  };
  return { S: window.AdminStaff, html: () => document.tab.innerHTML, calls, click };
}

const DAY = '2026-12-01T09:00:00.000Z';
const STAFF_LIST = [
  { id: 'boss', name: 'Boss', username: 'boss', roles: ['owner'], active: true, createdAt: DAY },
  { id: 'sherif', name: 'شريف', username: 'sherif', roles: ['owner', 'warehouse'], active: true, locked: true, createdAt: DAY },
  { id: 'karim', name: 'كريم عادل', username: 'karim', roles: ['warehouse'], active: true, createdAt: DAY },
  { id: 'mahmoud', name: 'محمود حسن', username: 'mahmoud', roles: ['warehouse'], active: true, createdAt: DAY },
  { id: 'ahmed', name: 'أحمد فوزي', username: 'ahmed', roles: ['operations'], active: true, createdAt: DAY },
  { id: 'mona', name: 'منى سمير', username: 'mona', roles: ['finance'], active: true, createdAt: DAY },
];
const MAIN = { id: 'main', name: { en: 'Main warehouse', ar: 'المخزن الرئيسي' }, address: 'المعادي، شارع ٩', production: true, named: true };
const NASR = { id: 'p-nasr', name: { en: 'Nasr City store', ar: 'مخزن مدينة نصر' }, address: 'مدينة نصر، مكرم عبيد', production: false, named: true };
/** GET /api/admin/warehouse/ticks as the server answers it (src/warehouse-routes.js ticksAnswer). */
function ticksOf({ places = [MAIN, NASR], keepers = {}, cover = {} } = {}) {
  return {
    ticks: ROLES.WH_TICKS.map((x) => ({ id: x.id, name: x.name, start: x.start, on: x.start })),
    saved: false,
    storekeepers: ['sherif', 'karim', 'mahmoud'].map((id) => ({ id, name: STAFF_LIST.find((u) => u.id === id).name, places: keepers[id] || [] })),
    cover: [{ id: 'ahmed', name: 'أحمد فوزي', issue: Boolean(cover.issue), places: cover.places || [] }],
    places,
    production: 'main',
  };
}
/** The server: the staff list, the ticks, and PUT places-of (a storekeeper's last place refused, as src/wh-places.js). */
function server(state) {
  return async (url, opts = {}) => {
    if (url === '/api/admin/staff') return { staff: STAFF_LIST.map((u) => ({ ...u })) };
    if (url === '/api/admin/warehouse/ticks') return JSON.parse(JSON.stringify(state.ticks));
    const m = /^\/api\/admin\/warehouse\/places-of\/(.+)$/.exec(url);
    if (m && opts.method === 'PUT') {
      const id = decodeURIComponent(m[1]);
      const { places } = JSON.parse(opts.body);
      const keeper = state.ticks.storekeepers.find((k) => k.id === id);
      if (!places.length && keeper) throw Object.assign(new Error(state.lang === 'ar' ? 'أمين المخزن لازم يبقى له مكان واحد على الأقل.' : 'A storekeeper works in one place at least.'), { status: 400 });
      for (const x of [...state.ticks.storekeepers, ...state.ticks.cover]) if (x.id === id) x.places = places.slice();
      const workers = [...state.ticks.storekeepers, ...state.ticks.cover].map((x) => ({ id: x.id, name: x.name, places: x.places }));
      return { list: state.ticks.places, production: 'main', workers, max: 20 };
    }
    throw Object.assign(new Error(`unexpected ${url}`), { status: 500 });
  };
}
/** One person's part of the «مين عنده الدور ده، وفين» card. */
const keeperPart = (html, id) => {
  const at = html.indexOf(`data-st-wh-keeper="${id}"`);
  assert.ok(at > 0, `${id} is listed`);
  const next = html.indexOf('data-st-wh-keeper="', at + 10);
  const end = html.indexOf('data-st-wh-ticks', at);
  return html.slice(at, Math.min(...[next, end].filter((x) => x > 0)));
};
const boxChecked = (part, place) => {
  const m = new RegExp(`<input type="checkbox" data-st-wh-pl="${place}" data-st-wh-pl-who="[^"]+"( checked)?`).exec(part);
  assert.ok(m, `a box for ${place}`);
  return Boolean(m[1]);
};
const chipChecked = (part, place) => {
  const m = new RegExp(`aria-checked="(true|false)" data-st-wh-pl="${place}"`).exec(part);
  assert.ok(m, `a chip for ${place}`);
  return m[1] === 'true';
};

test('one place of ours: nothing new is drawn (as before the places)', async () => {
  for (const lang of ['ar', 'en']) {
    const state = { lang, ticks: ticksOf({ places: [{ ...MAIN, named: false, name: { en: 'Warehouse', ar: 'المخزن' }, address: undefined }] }) };
    const s = screen(lang, server(state));
    await s.S.show();
    const html = s.html();
    assert.match(html, /data-st-wh-ticks/);
    assert.match(html, /data-st-wh-who/, '«مين عنده الدور ده» as today');
    for (const x of ['data-st-wh-where', 'data-st-wh-all', 'data-st-wh-pl', 'data-st-wh-open', 'pl-tk']) assert.ok(!html.includes(x), `${lang}: no ${x}`);
    assert.ok(!html.includes(lang === 'ar' ? 'في أماكنه بس' : 'only in his own places'));
  }
  // An older server (no `places` in the answer): the same.
  const old = ticksOf();
  delete old.places;
  const s = screen('ar', server({ lang: 'ar', ticks: old }));
  await s.S.show();
  assert.ok(!s.html().includes('data-st-wh-where') && s.html().includes('data-st-wh-who'));
});

test('two places: the card, the boxes ticked from `places`, the production place for none, no boxes for a protected account', async () => {
  const state = { lang: 'ar', ticks: ticksOf({ keepers: { mahmoud: ['main'] } }) };
  const s = screen('ar', server(state));
  await s.S.show();
  const html = s.html();
  assert.ok(!html.includes('data-st-wh-who'), '«مين عنده الدور ده» replaced');
  assert.match(html, /data-st-wh-where[\s\S]*مين عنده الدور ده، وفين[\s\S]*الإدارة بتعلّم لكل أمين مخزن على المكان أو الأماكن اللي بيشتغل فيها\./);
  // The new card first, then the role's ticks with the rule line; the cover, every place and Finance beside them.
  const order = ['data-st-wh-where', 'data-st-wh-ticks', 'data-st-wh-cover-card', 'data-st-wh-all'].map((x) => html.indexOf(x));
  assert.deepStrictEqual(order.slice().sort((a, b) => a - b), order);
  assert.match(html, /<div class="rule pl-tk-rule"><span aria-hidden="true">📍<\/span><span>الصلاحيات دي للدور كله زي النهارده، وكل أمين مخزن بيستعملها <b>في أماكنه بس<\/b>\.<\/span><\/div>/);
  assert.match(html, /ودلوقتي كمان: كل أمين مخزن بيتعلّم له المكان اللي بيشتغل فيه\./);
  // Karim (none ticked): his card open, the production place ticked by default, with the line; what he then sees.
  const karim = keeperPart(html, 'karim');
  assert.match(karim, /data-st-wh-open="karim" aria-expanded="true"/);
  assert.deepStrictEqual([boxChecked(karim, 'main'), boxChecked(karim, 'p-nasr')], [true, false]);
  assert.ok(karim.includes(`لسه مفيش مكان متعلّم له، فبيشتغل في مكان التسليم (${FSI}المخزن الرئيسي${PDI}) لحد ما تعلّم له مكان.`));
  assert.match(karim, /المخزن الرئيسي<\/bdi> <span class="pl-star"[^>]*>⭐<\/span><\/b><small><bdi>المعادي، شارع ٩<\/bdi>، مكان التسليم<\/small>/, 'the star, the address small');
  assert.match(karim, /بيشوف ويحرّك المخزون في اللي متعلّم بس · العلامة بتتحفظ على طول/);
  assert.match(karim, /data-st-wh-sees[\s\S]*دلوقتي: مكان واحد[\s\S]*<p class="pl-one">📍 مكانك: <b><bdi>المخزن الرئيسي<\/bdi><\/b><\/p>/);
  assert.match(karim, /لازم مكان واحد على الأقل لأمين المخزن\./);
  // Mahmoud (Main): closed, his places as chips.
  const mahmoud = keeperPart(html, 'mahmoud');
  assert.match(mahmoud, /data-st-wh-open="mahmoud" aria-expanded="false"/);
  assert.deepStrictEqual([chipChecked(mahmoud, 'main'), chipChecked(mahmoud, 'p-nasr')], [true, false]);
  assert.ok(!mahmoud.includes('pl-tk-dflt') && !mahmoud.includes('data-st-wh-sees'));
  // The protected Management account: no boxes, no chips, «كل الأماكن».
  const sherif = keeperPart(html, 'sherif');
  assert.ok(!/data-st-wh-pl|data-st-wh-open|type="checkbox"/.test(sherif));
  assert.match(sherif, /حساب محمي للإدارة: مبيتغيرش من هنا[\s\S]*🌐 كل الأماكن/);
  // «بيشوفوا كل الأماكن»: Finance by name, and Management.
  assert.match(html, /data-st-wh-all[\s\S]*بيشوفوا كل الأماكن[\s\S]*منى سمير[\s\S]*الحسابات: بتشوف كل الأماكن، ومبتحرّكش حاجة[\s\S]*الإدارة[\s\S]*كل الأماكن، وهي بس اللي بتضيف الأماكن وتعلّم مين بيشتغل فين/);
  // The picture's «جديد» marks were only for the picture.
  assert.ok(!html.includes('pl-newtag') && !/(^|[^؀-ۿ])جديد/.test(html.replace(/<[^>]*>/g, ' ')));
  // Two places ticked: the place switcher as «المخزن» draws it.
  const two = screen('ar', server({ lang: 'ar', ticks: ticksOf({ keepers: { karim: ['main', 'p-nasr'] } }) }));
  await two.S.show();
  const k2 = keeperPart(two.html(), 'karim');
  assert.deepStrictEqual([boxChecked(k2, 'main'), boxChecked(k2, 'p-nasr')], [true, true]);
  assert.ok(!k2.includes('pl-tk-dflt'));
  assert.match(k2, /دلوقتي: أكتر من مكان[\s\S]*<div class="pl-bar"><span class="pl-lbl">📍 المكان<\/span><div class="pl-chips"><span class="pl-chip on"><bdi>المخزن الرئيسي<\/bdi>[\s\S]*<span class="pl-chip"><bdi>مخزن مدينة نصر<\/bdi><\/span>/);
});

test('two places: a tick sends that person\'s places at once; his last place is refused, said under him, and stays ticked', async () => {
  const state = { lang: 'ar', ticks: ticksOf({ keepers: { mahmoud: ['main'] } }) };
  const s = screen('ar', server(state));
  await s.S.show();
  // Karim (the production place by default): Nasr City ticked → Main and Nasr City, as the boxes show.
  await s.click({ 'data-st-wh-pl': 'p-nasr', 'data-st-wh-pl-who': 'karim' });
  let put = s.calls.filter((c) => c.method === 'PUT').pop();
  assert.deepStrictEqual([put.url, put.body], ['/api/admin/warehouse/places-of/karim', { places: ['main', 'p-nasr'] }]);
  let karim = keeperPart(s.html(), 'karim');
  assert.deepStrictEqual([boxChecked(karim, 'main'), boxChecked(karim, 'p-nasr')], [true, true]);
  // Main unticked, then Nasr City (his last): refused, the server's words under him, the box still ticked.
  await s.click({ 'data-st-wh-pl': 'main', 'data-st-wh-pl-who': 'karim' });
  assert.deepStrictEqual(s.calls.filter((c) => c.method === 'PUT').pop().body, { places: ['p-nasr'] });
  await s.click({ 'data-st-wh-pl': 'p-nasr', 'data-st-wh-pl-who': 'karim' });
  put = s.calls.filter((c) => c.method === 'PUT').pop();
  assert.deepStrictEqual(put.body, { places: [] });
  karim = keeperPart(s.html(), 'karim');
  assert.match(karim, /<p class="na-note bad wh-tk-msg pl-tk-msg" role="alert">أمين المخزن لازم يبقى له مكان واحد على الأقل\.<\/p>/);
  assert.deepStrictEqual([boxChecked(karim, 'main'), boxChecked(karim, 'p-nasr')], [false, true]);
  assert.deepStrictEqual(state.ticks.storekeepers.find((k) => k.id === 'karim').places, ['p-nasr']);
  // Mahmoud's chip; his card opened (Karim's closes); the protected account is never sent.
  await s.click({ 'data-st-wh-pl': 'p-nasr', 'data-st-wh-pl-who': 'mahmoud' });
  assert.deepStrictEqual(s.calls.filter((c) => c.method === 'PUT').pop(), { url: '/api/admin/warehouse/places-of/mahmoud', method: 'PUT', body: { places: ['main', 'p-nasr'] } });
  await s.click({ 'data-st-wh-open': 'mahmoud' });
  assert.match(keeperPart(s.html(), 'mahmoud'), /aria-expanded="true"/);
  assert.match(keeperPart(s.html(), 'karim'), /aria-expanded="false"/);
  const sent = s.calls.length;
  await s.click({ 'data-st-wh-pl': 'main', 'data-st-wh-pl-who': 'sherif' });
  assert.strictEqual(s.calls.length, sent, 'nothing sent for a protected account');
});

test('two places: the cover\'s own places once his switch is on (none: the production place), and where no one covers', async () => {
  const off = screen('ar', server({ lang: 'ar', ticks: ticksOf() }));
  await off.S.show();
  assert.match(off.html(), /data-st-wh-person="ahmed"[^>]*>[\s\S]*?data-st-wh-cover="ahmed"/);
  assert.ok(!/data-st-wh-pl-who="ahmed"/.test(off.html()), 'switch off: no places');
  const state = { lang: 'ar', ticks: ticksOf({ cover: { issue: true } }) };
  const s = screen('ar', server(state));
  await s.S.show();
  let html = s.html();
  assert.match(html, /<div class="tick pl-tk-cov" data-st-wh-person="ahmed">/);
  assert.deepStrictEqual([chipChecked(html.slice(html.indexOf('data-st-wh-person="ahmed"')), 'main'), chipChecked(html.slice(html.indexOf('data-st-wh-person="ahmed"')), 'p-nasr')], [false, false]);
  assert.ok(html.includes(`من غير علامة: بيغطي في مكان التسليم (${FSI}المخزن الرئيسي${PDI}).`));
  assert.ok(html.includes(`كل واحد بيغطي في الأماكن المتعلّمة له بس. محدش بيغطي في ${FSI}مخزن مدينة نصر${PDI}.`));
  // The cover may have none: unticking his last place is sent as it is.
  await s.click({ 'data-st-wh-pl': 'p-nasr', 'data-st-wh-pl-who': 'ahmed' });
  assert.deepStrictEqual(s.calls.filter((c) => c.method === 'PUT').pop().body, { places: ['p-nasr'] });
  html = s.html();
  assert.ok(html.includes(`محدش بيغطي في ${FSI}المخزن الرئيسي${PDI}.`));
  await s.click({ 'data-st-wh-pl': 'p-nasr', 'data-st-wh-pl-who': 'ahmed' });
  assert.deepStrictEqual(s.calls.filter((c) => c.method === 'PUT').pop().body, { places: [] });
  assert.ok(!s.html().includes('wh-tk-msg'), 'not refused');
});

test('two places in English: the picture\'s words, English quotes', async () => {
  const s = screen('en', server({ lang: 'en', ticks: ticksOf({ cover: { issue: true, places: ['main'] } }) }));
  await s.S.show();
  const text = s.html().replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  for (const w of ['Who has this role, and where', 'These stay the role’s, as today, and each storekeeper uses them only in his own places .', 'What ⁨كريم عادل⁩ sees in “Warehouse”', 'Now: one place', 'A storekeeper needs at least one place.', 'See every place', 'Finance: sees every place, moves nothing', 'Every place; the only one who adds places and ticks who works where', 'Each one covers only in the places ticked for him. No one covers at ⁨Nasr City store⁩.']) assert.ok(text.includes(w), w);
  assert.ok(!/[«»]/.test(text));
});

test('every new word in both languages, by the site\'s rules; each one used', () => {
  const keys = Object.keys(MINE).filter((k) => k.startsWith('wh.ticks.pl'));
  assert.ok(keys.length >= 20);
  for (const k of keys) {
    const [en, ar] = MINE[k];
    assert.ok(en && ar, `${k} in both`);
    assert.ok(!/[«»]/.test(en), `${k}: English quotes with “…”`);
    assert.ok(!/جديد/.test(ar) && !/\bNew\b/.test(en), `${k}: no «جديد» mark`);
    assert.ok(/[؀-ۿ]/.test(ar), `${k}: Arabic`);
    assert.ok(STAFF.includes(`'${k}'`), `${k} is used`);
    // (The same placeholders in both.)
    assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), `${k}: placeholders`);
  }
  // Every 'wh.*' word the team screen uses exists (the place switcher's from i18n-admin-warehouse.js).
  const all = (() => { const w = { POD_STRINGS: {} }; for (const f of fs.readdirSync(path.join(__dirname, '../public/js')).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))) vm.runInNewContext(read(`js/${f}`), { window: w }); return w.POD_STRINGS; })();
  for (const m of STAFF.matchAll(/'(wh\.(ticks|pl)\.[a-zA-Z0-9.]+)'/g)) assert.ok(all[m[1]], `${m[1]} has words`);
  // The new blocks in admin-staff.js are marked `wh:` and every name goes through esc().
  assert.match(STAFF, /\/\/ wh: phase 2/);
  assert.doesNotMatch(STAFF, /\$\{(c|k|u|x|p)\.(name|username|id|address)\}/);
});
