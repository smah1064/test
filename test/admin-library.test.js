'use strict';

// Ready designs in the dashboard's new layout (owner's approved redesign, QA #67 stage 4): the parts of
// public/js/admin-library.js that need no page (a design's state, the filters with the new product filter, «تراجع»,
// the question as the dialog shows it, the requests waiting for Management), the screen's words in both languages,
// and how the screen is wired into admin.html and admin.js. The screen itself: test/e2e/admin-library.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const LIB_SRC = read('js/admin-library.js');
const UP_SRC = read('js/admin-uploads.js');
const ADMIN = read('js/admin.js');
const HTML = read('admin.html');

const L = (() => {
  const window = {};
  const POD = { esc: (s) => String(s), t: (k) => k, tr: (v) => (v && typeof v === 'object' ? v.en : v), lang: 'en' };
  vm.runInNewContext(LIB_SRC, { window, POD, Intl, Date, Math, Number, String, Object, Array, JSON, Set, Map, Promise });
  return window.AdminLibrary;
})();
const STRINGS = (() => {
  const window = {};
  vm.runInNewContext(read('js/i18n.js'), { window });
  for (const f of ['js/i18n-admin-library.js', 'js/i18n-admin-uploads.js', 'js/i18n-admin-shell.js', 'js/i18n-admin-roles.js']) vm.runInNewContext(read(f), { window });
  return window.POD_STRINGS;
})();

const design = (id, o = {}) => ({ id, name: { en: id, ar: id }, category: 'funny', kind: 'template', items: [], products: ['tshirt', 'mug'], hidden: false, deleted: false, artwork: false, ...o });
const DESIGNS = [
  design('a', { name: { en: 'Coffee first', ar: 'القهوة أولًا' }, products: ['mug'], artwork: true, items: [{ kind: 'text', text: 'But first, coffee' }] }),
  design('b', { name: { en: 'Eid Mubarak', ar: 'عيد مبارك' }, category: 'eid', products: ['tshirt', 'mug', 'tote'] }),
  design('c', { name: { en: 'Class of 2026', ar: 'دفعة ٢٠٢٦' }, category: 'graduation', products: ['tshirt'], hidden: true }),
  design('d', { name: { en: 'Old one', ar: 'قديم' }, products: ['mug'], deleted: true }),
  design('e', { name: { en: 'Nowhere', ar: 'ولا حاجة' }, products: [] }),
  design('f', { name: { en: 'Legacy', ar: 'قديم جدًا' }, products: undefined }),
];
const ids = (list) => Array.from(list, (d) => d.id);
// (what the page's code hands back was made in its own world: compared as plain data)
const plain = (v) => JSON.parse(JSON.stringify(v));

test('a design is on the site, paused, removed, or on no product', () => {
  assert.deepStrictEqual(DESIGNS.map(L.state), ['live', 'live', 'paused', 'deleted', 'none', 'live']);
  // (removed wins over paused: it comes back as it was)
  assert.strictEqual(L.state(design('x', { hidden: true, deleted: true })), 'deleted');
});

test('the product filter keeps the designs offered on that product, over the whole list and with the other filters', () => {
  assert.deepStrictEqual(ids(L.match(DESIGNS, {})), ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'mug' })), ['a', 'b', 'd']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'tshirt' })), ['b', 'c']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'tote' })), ['b']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'hoodie' })), [], 'a product with no design');
  // …together with the theme, the artwork and the search.
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'mug', cat: 'eid' })), ['b']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'mug', art: 'yes' })), ['a']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'mug', art: 'no' })), ['b', 'd']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { prod: 'tshirt', q: 'دفعة 2026' })), ['c'], 'Arabic digits typed as 0-9');
  // The search still finds the code (it is not on the tile any more) and the words printed on the design.
  assert.deepStrictEqual(ids(L.match(DESIGNS, { q: 'a' }).filter((d) => d.id === 'a')), ['a']);
  assert.deepStrictEqual(ids(L.match(DESIGNS, { q: 'but first' })), ['a']);
  // 700 designs: every one is looked at, not only the 50 drawn.
  const many = Array.from({ length: 714 }, (_, i) => design(`m${i}`, { products: i % 7 === 0 ? ['cap'] : ['mug'] }));
  assert.strictEqual(L.match(many, { prod: 'cap' }).length, 102);
});

test('the product filter\'s list: each product with how many designs are offered on it, most first, removed ones left out', () => {
  assert.deepStrictEqual(plain(L.productCounts(DESIGNS)), [['mug', 2], ['tshirt', 2], ['tote', 1]]);
  assert.deepStrictEqual(plain(L.productCounts([])), []);
});

test('«تراجع» is the same request with the opposite value, on the designs the action changed', () => {
  assert.deepStrictEqual(plain(L.BODY), { pause: { hidden: true }, show: { hidden: false }, delete: { deleted: true }, back: { deleted: false } });
  assert.deepStrictEqual(plain(L.undoBody('pause')), { hidden: false });
  assert.deepStrictEqual(plain(L.undoBody('show')), { hidden: true });
  assert.deepStrictEqual(plain(L.undoBody('delete')), { deleted: false });
  assert.deepStrictEqual(plain(L.undoBody('back')), { deleted: true });
  // Only the designs an action changes are sent (so the way back puts exactly those back).
  assert.deepStrictEqual(ids(L.actsOn('pause', DESIGNS)), ['a', 'b', 'e', 'f']);
  assert.deepStrictEqual(ids(L.actsOn('show', DESIGNS)), ['c']);
  assert.deepStrictEqual(ids(L.actsOn('delete', DESIGNS)), ['a', 'b', 'c', 'e', 'f']);
  assert.deepStrictEqual(ids(L.actsOn('back', DESIGNS)), ['d']);
});

test('a question is shown as its title and what happens, in today\'s words', () => {
  const S = STRINGS;
  for (const lang of [0, 1]) {
    for (const k of ['rd.confirmDelete', 'rd.confirm.pause.one', 'rd.confirm.pause.other', 'rd.confirm.delete.other', 'rd.confirm.back.other', 'rd.confirm.show.other', 'up.confirmDiscard', 'up.confirmPickAll']) {
      const [title, note] = L.question(S[k][lang]);
      assert.match(title, /[?؟]$/, `${k}: the title is the question`);
      assert.strictEqual([title, note].filter(Boolean).join(' '), S[k][lang], `${k}: nothing lost`);
    }
  }
  assert.deepStrictEqual(plain(L.question('توقّف ٣ تصميمات مؤقتًا؟ هيختفوا من الموقع لحد ما تظهرهم تاني.')), ['توقّف ٣ تصميمات مؤقتًا؟', 'هيختفوا من الموقع لحد ما تظهرهم تاني.']);
  assert.deepStrictEqual(plain(L.question('Show 3 designs in the shop?')), ['Show 3 designs in the shop?', '']);
  // (a "?" inside a design's name is not the end of the question)
  assert.deepStrictEqual(plain(L.question('Delete “Why?not”? It leaves the shop.')), ['Delete “Why?not”?', 'It leaves the shop.']);
  assert.deepStrictEqual(plain(L.question('No question here')), ['No question here', '']);
});

test('requests waiting for Management: counted for this screen, and the designs they name', () => {
  const w = L.waiting([
    { status: 'pending', method: 'PATCH', path: '/api/admin/library/cnc-cal-bismillah', details: { hidden: true } },
    { status: 'pending', method: 'DELETE', path: '/api/admin/library/eid%20one' },
    { status: 'pending', method: 'PATCH', path: '/api/admin/library', details: { ids: ['x1', 'x2', '… 3 more'], hidden: true } },
    { status: 'pending', method: 'POST', path: '/api/admin/library', details: { share: 'https://x/s/abc' } },
    { status: 'pending', method: 'POST', path: '/api/admin/library/uploads/b1/publish' },
    { status: 'pending', method: 'PUT', path: '/api/admin/catalog/mug' }, // another screen's
    { status: 'approved', method: 'PATCH', path: '/api/admin/library/done-one' }, // decided
    { status: 'failed', method: 'PATCH', path: '/api/admin/library/failed-one' },
  ]);
  assert.strictEqual(w.n, 5);
  assert.deepStrictEqual([...w.ids].sort(), ['cnc-cal-bismillah', 'eid one', 'x1', 'x2']);
  // (the full list of a request for several, when the server sends one, wins over the short copy's first 30)
  assert.deepStrictEqual([...L.waiting([{ status: 'pending', path: '/api/admin/library', ids: ['a', 'b', 'c'], details: { ids: ['a', '… 2 more'] } }]).ids].sort(), ['a', 'b', 'c']);
  assert.deepStrictEqual(L.waiting(null).n, 0);
});

test('the screen\'s words: both languages, the same placeholders, the redesign\'s wording', () => {
  const S = STRINGS;
  const want = {
    'rd.search': ['Search by name or the words on the design', 'دوّر بالاسم أو بالكلام اللي على التصميم'],
    'rd.zipBtn': ['Upload designs (zip)', 'ارفع تصميمات (ملف مضغوط)'],
    'rd.zipBtnShort': ['Upload a zip', 'ارفع ملف مضغوط'],
    'rd.newBtn': ['Ready design', 'تصميم جاهز'],
    'lib.addTitle': ['New ready design: from a share link', 'تصميم جاهز جديد: من رابط مشاركة'],
    'rd.allProducts': ['All products', 'كل المنتجات'],
    'rd.showing': ['Showing {a} of {what}', 'ظاهر {a} من {what}'],
    'rd.pickAll': ['Tick all ({n})', 'علّم على الكل ({n})'],
    'rd.showShort': ['Show', 'اظهره'],
    'rd.biggerShort': ['Bigger picture', 'صورة أكبر'],
    'rd.setting': ['Display setting', 'إعداد العرض'],
    'rd.undo': ['Undo', 'تراجع'],
    'rd.undone': ['Back as it was', 'رجع زي ما كان'],
    'rd.openApprovals': ['Open approvals', 'افتح الموافقات'],
    'rd.myRequests': ['My requests', 'شوف طلباتي'],
    'rd.teamLine': ['Changes here go to Management and are applied once approved.', 'أي تعديل هنا بيتبعت للإدارة، وبيتنفّذ بعد ما توافق عليه.'],
    'rd.askTeam': ['This goes to Management and is applied once approved.', 'الطلب هيتبعت للإدارة، وبيتنفّذ بعد ما توافق.'],
    'rd.waitMine.one': ['1 change is waiting for your approval.', 'تعديل واحد مستني موافقتك.'],
    'rd.waitMine.two': ['2 changes are waiting for your approval.', 'تعديلين مستنيين موافقتك.'],
    'rd.waitTeam.few': ['{n} changes are waiting for Management.', '{n} تعديلات مستنية موافقة الإدارة.'],
    'rd.waitTeam.many': ['{n} changes are waiting for Management.', '{n} تعديل مستني موافقة الإدارة.'],
  };
  for (const [k, pair] of Object.entries(want)) assert.deepStrictEqual(plain(S[k]), pair, k);
  // «للمتجر» → «للموقع», «اضغط» → «دوس» in the add form and its answer.
  assert.strictEqual(S['lib.addHelp'][1], 'اعمل التصميم في المحرر، ودوس «مشاركة» وانسخ الرابط، وبعدين الصقه هنا. هيتضاف للموقع ويتظبط على كل المنتجات.');
  assert.strictEqual(S['lib.added'][1], '«{name}» اتضاف للموقع.');
  // The switch is behind «إعداد العرض»: the four lines that said "the switch at the top" name it.
  for (const k of ['rd.noneLimited', 'rd.pausedLimited', 'rd.shownNone', 'rd.done.showSomeNone']) {
    for (const s of S[k]) {
      assert.match(s, /\{setting\}/, k);
      assert.doesNotMatch(s, /at the top|اللي فوق/, k);
    }
  }
  assert.strictEqual(S['rd.settingName'][1], '«إعداد العرض»');
  assert.match(S['rd.settingNameTeam'][1], /الإدارة/);
  // Every key of the screen: both languages, the same placeholders, the house rules for Arabic.
  for (const [k, pair] of Object.entries(S)) {
    if (!/^(rd\.|lib\.add)/.test(k)) continue;
    const [en, ar] = pair;
    assert.ok(en && ar, k);
    assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), `${k}: same placeholders`);
    assert.doesNotMatch(ar, /محل|المتجر|للمتجر|صاحب الموقع|owner/i, `${k}: the site is «الموقع», Management is «الإدارة»`);
    assert.doesNotMatch(ar, /[٠-٩0-9}] · | · [٠-٩0-9{]/, `${k}: no "·" next to digits in Arabic`);
    assert.doesNotMatch(en, /\bowner\b/i, `${k}: Management, never "owner"`);
  }
  // All four plural forms of the two "waiting" lines.
  for (const base of ['rd.waitMine', 'rd.waitTeam']) for (const f of ['one', 'two', 'few', 'many']) assert.ok(S[`${base}.${f}`], `${base}.${f}`);
  // Every key the screen's code and markup name exists.
  const tab = HTML.slice(HTML.indexOf('<section id="tab-library"'), HTML.indexOf('<section id="tab-houses"'));
  const named = new Set([...(LIB_SRC + tab).matchAll(/['"]((?:rd|lib|up|sh|notify)\.[A-Za-z0-9.]+[A-Za-z0-9])['"]/g)].map((m) => m[1]));
  for (const k of named) assert.ok(S[k] || S[`${k}.one`], `missing words: ${k}`);
  assert.ok(named.size > 60);
});

test('no browser confirm(), alert() or prompt() on this screen: every question is the dashboard\'s own dialog', () => {
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  for (const [name, src] of [['admin-library.js', LIB_SRC], ['admin-uploads.js', UP_SRC]]) {
    assert.doesNotMatch(code(src), /(^|[^.\w])(confirm|alert|prompt)\(/, name);
  }
  assert.match(LIB_SRC, /await H\.ask\(\{ title, note:/);
  assert.match(UP_SRC, /await cfg\.ask\(\{ title, note, fields: \[\], ok, danger \}\)/);
  // Both get the dashboard's dialog from admin.js.
  assert.match(ADMIN, /AdminLibrary\.init\(\{\s*api: adminApi, ask: askForm, toast, can,/);
  assert.match(ADMIN, /AdminUploads\.init\(\{\s*api: adminApi,\s*ask: askForm,/);
});

test('the screen is wired in: its file before admin.js, thin calls in admin.js, the markup of the new layout', () => {
  const at = (s) => { const i = HTML.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('src="/js/admin-library.js"') > at('src="/js/admin-uploads.js"') && at('src="/js/admin-library.js"') < at('src="/js/admin.js"'));
  assert.ok(at('src="/js/i18n-admin-library.js"') < at('src="/js/common.js"'));
  // admin.js keeps only the wiring.
  for (const re of [/AdminLibrary\.show\(\{ auto \}\)/, /AdminLibrary\.onLang\(\)/, /AdminLibrary\.onRole\(\)/, /AdminLibrary\.open\(at\)/, /AdminLibrary\.goToDesign\(id, o\)/, /renderer: AdminLibrary\.renderer/]) assert.match(ADMIN, re);
  assert.doesNotMatch(ADMIN, /libRowHtml|renderLibrary|libScoped|lastLibrary/);
  // The markup: one toolbar, three forms under it, the chips, the filters with the product one, the gallery, the bar.
  const tab = HTML.slice(at('<section id="tab-library"'), at('<section id="tab-houses"'));
  const order = ['id="lib-mine"', 'id="lib-q"', 'id="lib-zip-btn"', 'id="lib-new-btn"', 'id="lib-zip"', 'id="lib-up"', 'id="lib-new"', 'id="lib-add"', 'id="lib-set"', 'id="lib-limit"', 'id="lib-chips"', 'id="lib-fcat"', 'id="lib-fprod"', 'id="lib-fart"', 'id="lib-sort"', 'id="lib-set-btn"', 'id="lib-count"', 'id="lib-all"', 'id="lib-list"', 'id="lib-bar"'];
  let last = -1;
  for (const id of order) { const i = tab.indexOf(id); assert.ok(i > last, `${id} in its place`); last = i; }
  // Nothing of the old layout is left: the one fold holding both forms, the list's own card.
  assert.doesNotMatch(tab, /lib-adds|rd-top|rd-tools|<details/);
  // The forms start closed; the two add buttons and Management's setting start hidden until the page knows who is signed in.
  for (const id of ['lib-zip', 'lib-new', 'lib-set']) assert.match(tab, new RegExp(`<section class="rd-fold" id="${id}"[^>]* hidden>`));
  for (const id of ['lib-zip-btn', 'lib-new-btn', 'lib-set-btn']) assert.match(tab, new RegExp(`id="${id}"[^>]* hidden>`));
});
