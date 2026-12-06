'use strict';

// Products in the dashboard's new layout (the owner's approved redesign, #67 stage 4): the parts of
// public/js/admin-products.js that can be checked without a browser (the browser test is
// test/e2e/admin-products.e2e.js).
// - no browser confirm() / alert() / prompt() on the screen: every question is the page's own;
// - every wording key the screen uses exists in both languages, and the new wording follows the shop's rules;
// - what a product still lacks (no picture of its own, no costs, dimensions to check), and "N changes waiting" in
//   Arabic counts;
// - the six groups hold every section once; the stylesheet shows one group at a time and shades every other row.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const PM = read('js/admin-products.js');
const PP = read('js/admin-photo-product.js');
const CSS = read('css/admin-products.css');
const HTML = read('admin.html');

/** The page's strings: every i18n file admin.html loads, in its order. */
function strings() {
  const window = { POD_STRINGS: {} };
  const files = [...HTML.matchAll(/<script src="\/js\/(i18n[^"]*\.js)"><\/script>/g)].map((m) => m[1]);
  assert.ok(files.includes('i18n-admin-products.js'));
  for (const f of files) vm.runInNewContext(read(`js/${f}`), { window, POD_STRINGS: window.POD_STRINGS });
  return window.POD_STRINGS;
}
/** A piece of the screen's code (functions and consts written at two spaces), to run on its own. */
function grab(re, what) {
  const m = PM.match(re);
  assert.ok(m, `${what} in admin-products.js`);
  return m[0];
}
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('no browser boxes on the Products screen: every question is asked in the page', () => {
  for (const [name, src] of [['admin-products.js', PM], ['admin-photo-product.js', PP]]) {
    assert.doesNotMatch(code(src), /(^|[^.\w])(confirm|alert|prompt)\(/, `${name}: no confirm() / alert() / prompt()`);
  }
  // The four questions the review named, and the two others this screen had.
  for (const key of ['pm.leave.title', 'pm.photoDel.title', 'pm.undoAllAsk.title', 'pm.packWarn.ask', 'pm.staff.delConfirm']) assert.ok(PM.includes(`t('${key}'`), key);
  assert.match(PM, /DW\(\)\.check\(api, S\.P, \{ ask \}\)/, '"dimensions checked" is asked with the page\'s own question');
  assert.match(PP, /async function check\(api, P, \{ ask = null \} = \{\}\)/);
  // admin.js can wait for the question before another screen opens.
  assert.match(PM, /window\.AdminProducts = \{[^}]*\bmayLeave: mayLeaveScreen\b/);
});

test('every wording key the screen uses is there in both languages', () => {
  const S = strings();
  const used = new Set([...PM.matchAll(/\bt\('([a-zA-Z0-9_.]+)'[,)]/g)].map((m) => m[1]));
  assert.ok(used.size > 150, `the screen's keys were found (${used.size})`);
  const missing = [...used].filter((k) => !Array.isArray(S[k]) || !S[k][0] || !S[k][1]);
  assert.deepStrictEqual(missing, []);
  // Keys built from a name: the groups, the needs, the waiting counts.
  for (const k of ['basics', 'prices', 'options', 'avail', 'print', 'more', 'log'].map((g) => `pm.g.${g}`)
    .concat(['photo', 'cost', 'checkChip', 'checkMine', 'checkTheirs', 'title', 'none'].map((n) => `pm.need.${n}`), ['one', 'two', 'few', 'many'].map((n) => `pm.wait.${n}`), ['dw.checkAsk.title', 'dw.checkAsk.text'])) {
    assert.ok(Array.isArray(S[k]) && S[k][0] && S[k][1], k);
  }
});

test('the new wording is the approved one, by the shop\'s rules', () => {
  const S = strings();
  const src = read('js/i18n-admin-products.js');
  const added = src.slice(src.indexOf('redesign stage 4'));
  const keys = [...added.matchAll(/^\s*'([^']+)': \[/gm)].map((m) => m[1]);
  assert.ok(keys.length > 55, `the stage's keys (${keys.length})`);
  for (const k of keys.concat(['pm.s.pricesReadOnly'])) {
    const [en, ar] = S[k];
    assert.doesNotMatch(ar, /محل|صاحب الموقع|المتجر|ضريبة/, `${k}: ${ar}`);
    assert.doesNotMatch(ar, /[0-9٠-٩}]\s*·|·\s*[0-9٠-٩{]/, `${k}: no "·" next to a number in Arabic`);
    assert.doesNotMatch(en, /\bowner\b|\bVAT\b/i, `${k}: ${en}`);
    // (Arabic says "two changes" in one word, «تعديلين»: no number there.)
    if (k !== 'pm.wait.two') assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), `${k}: the same placeholders`);
  }
  const ar = (k) => S[k][1];
  assert.strictEqual(ar('pm.state.any'), 'كل الحالات');
  assert.strictEqual(ar('pm.state.archived'), 'اتوقف بيعه (الأرشيف)');
  assert.strictEqual(ar('pm.need.title'), 'محتاجة نظرة:');
  assert.deepStrictEqual(['photo', 'cost', 'checkChip'].map((k) => ar(`pm.need.${k}`)), ['من غير صورة', 'من غير تكاليف', 'مقاسات محتاجة مراجعة']);
  assert.deepStrictEqual([ar('pm.need.checkMine'), ar('pm.need.checkTheirs')], ['المقاسات محتاجة مراجعتك', 'المقاسات مستنية الإدارة']);
  assert.deepStrictEqual([ar('pm.wait.tagYours'), ar('pm.wait.tagMine')], ['تعديل مستني موافقتك', 'تعديلك مستني الإدارة']);
  assert.strictEqual(ar('pm.showing'), 'ظاهر {a} من {b} منتج');
  assert.deepStrictEqual(['basics', 'prices', 'options', 'avail', 'print', 'more'].map((g) => ar(`pm.g.${g}`)), ['الاسم والصور', 'الأسعار', 'الألوان والمقاسات', 'الإتاحة والمخزون', 'الطباعة', 'السجل ووقف البيع']);
  assert.deepStrictEqual([ar('pm.send'), ar('pm.sendHint'), ar('pm.unsent')], ['ابعت للإدارة', 'بيتنفّذ بعد موافقة الإدارة', 'لسه ما اتبعتش']);
  assert.strictEqual(ar('pm.s.pricesReadOnly'), 'أسعار البيع بتحددها الإدارة بس. تقدر تشوفها هنا، ولو شايف سعر محتاج يتغيّر كلّم الإدارة.');
  assert.deepStrictEqual([ar('pm.leave.title'), ar('pm.leave.cancel'), ar('pm.leave.ok')], ['تخرج من غير حفظ؟', 'كمّل التعديل', 'اخرج من غير حفظ']);
  assert.deepStrictEqual([ar('pm.undo'), ar('pm.undone')], ['تراجع', 'رجع زي ما كان']);
  // The code line: the Arabic comma after the code (a "·" there would read as a zero next to a code ending in a digit).
  assert.match(ar('pm.codeNote'), /^، ثابت ومش بيتغيّر/);
});

test('what a product still lacks: no picture of its own, no costs (only when the server says), dimensions to check', () => {
  const run = new Function('pics', `${grab(/ {2}const hasOwnPic = [^\n]+/, 'hasOwnPic')}\n${grab(/ {2}function needsOf\(p\) \{[\s\S]*?\n {2}\}/, 'needsOf')}\nreturn needsOf;`);
  const needsOf = run({ designed: { mug: { file: '/img/designed/mug.webp' } }, lifestyle: { tshirt: { file: '/img/lifestyle/tshirt.webp' }, cap: { file: '/img/lifestyle/cap.webp' } } });
  const P = (o) => ({ id: 'x', status: 'live', photos: [], mainPhoto: null, ...o });
  assert.deepStrictEqual(needsOf(P({ id: 'tshirt', costsSet: true })), []);
  assert.deepStrictEqual(needsOf(P({ id: 'mug', costsSet: false })), ['cost']);
  // Catalogue's answer has no costsSet at all: never "no costs".
  assert.deepStrictEqual(needsOf(P({ id: 'mug' })), []);
  // A new product still showing the picture of the one it was made from has no picture of its own.
  assert.deepStrictEqual(needsOf(P({ id: 'kids-cap', base: 'cap', builtIn: false, costsSet: false })), ['photo', 'cost']);
  assert.deepStrictEqual(needsOf(P({ id: 'kids-cap', base: 'cap', photos: [{ id: 'a', url: '/u/a.webp' }], costsSet: true })), []);
  assert.deepStrictEqual(needsOf(P({ id: 'kids-cap', base: 'cap', mainPhoto: '/u/a.webp' })), []);
  // Measured drinkware: its dimensions wait for Management's check; one made from photos has its own pictures.
  assert.deepStrictEqual(needsOf(P({ id: 'cup', drinkware: { checkedAt: null } })), ['photo', 'check']);
  assert.deepStrictEqual(needsOf(P({ id: 'cup', drinkware: { checkedAt: '2026-11-30T10:00:00Z', shootId: 's1' } })), []);
  // A product no longer sold needs nothing.
  assert.deepStrictEqual(needsOf(P({ id: 'old', status: 'removed', costsSet: false })), []);
  assert.deepStrictEqual(needsOf(null), []);
});

test('"N changes waiting" in Arabic counts, and which product a waiting change is for', () => {
  const S = strings();
  for (const [lang, want] of [[1, { 1: 'تعديل واحد مستني', 2: 'تعديلين مستنيين', 3: '٣ تعديلات مستنية', 10: '١٠ تعديلات مستنية', 11: '١١ تعديل مستني', 102: '١٠٢ تعديل مستني', 103: '١٠٣ تعديلات مستنية' }],
    [0, { 1: '1 change is waiting for', 2: '2 changes are waiting for', 11: '11 changes are waiting for' }]]) {
    const num = (n) => (lang ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
    const t = (k, p = {}) => S[k][lang].replace(/\{(\w+)\}/g, (m, x) => p[x]);
    const waitingText = new Function('t', 'POD', `${grab(/ {2}const waitingText = [^\n]+/, 'waitingText')}\nreturn waitingText;`)(t, { num });
    for (const [n, text] of Object.entries(want)) assert.strictEqual(waitingText(Number(n)), text);
  }
  const fns = new Function(`const S = { waiting: [] };\n${grab(/ {2}const isCatalogPath = [^\n]+/, 'isCatalogPath')}\n${grab(/ {2}const waitingId = [^\n]+/, 'waitingId')}\nreturn { isCatalogPath, waitingId };`)();
  assert.strictEqual(fns.isCatalogPath({ path: '/api/admin/catalog/kids-cap' }), true);
  assert.strictEqual(fns.isCatalogPath({ path: '/api/admin/catalog' }), true, 'a new product');
  assert.strictEqual(fns.isCatalogPath({ path: '/api/admin/catalog/kids-cap/photos' }), true);
  assert.strictEqual(fns.isCatalogPath({ path: '/api/admin/coupons' }), false);
  assert.strictEqual(fns.isCatalogPath({ path: '/api/admin/library/abc' }), false);
  assert.strictEqual(fns.isCatalogPath({}), false);
  assert.strictEqual(fns.waitingId({ path: '/api/admin/catalog/kids-cap' }), 'kids-cap');
  assert.strictEqual(fns.waitingId({ path: '/api/admin/catalog/kids-cap/photos/p1' }), 'kids-cap');
  assert.strictEqual(fns.waitingId({ path: '/api/admin/catalog' }), '');
});

test('six groups hold every section once; the stylesheet shows one group at a time', () => {
  const GROUPS = new Function(`${grab(/ {2}const GROUPS = \[[\s\S]*?\n {2}\];/, 'GROUPS')}\nreturn GROUPS;`)();
  assert.deepStrictEqual(GROUPS.map((g) => g.id), ['basics', 'prices', 'options', 'avail', 'print', 'more']);
  const SECTIONS = new Function(`${grab(/ {2}const SECTIONS = \[[^\]]+\];/, 'SECTIONS')}\nreturn SECTIONS;`)();
  const inGroups = GROUPS.flatMap((g) => g.secs);
  assert.deepStrictEqual([...inGroups].sort(), [...SECTIONS, 'log'].sort(), 'every section (and the history) is in one group');
  assert.strictEqual(new Set(inGroups).size, inGroups.length);
  // Photos right under the name; colours beside sizes; measurements with the printing.
  assert.deepStrictEqual(GROUPS[0].secs, ['basics', 'photos']);
  assert.deepStrictEqual(GROUPS[2].secs, ['colors', 'sizes']);
  assert.ok(GROUPS[4].secs.includes('measure') && GROUPS[4].secs.includes('print') && GROUPS[4].secs.includes('tech'));
  for (const g of GROUPS) assert.ok(CSS.includes(`.pm-edit[data-grp="${g.id}"] > .pm-sec:not([data-in="${g.id}"])`), `only ${g.id}'s sections show`);
  // A section says which group it is in, and its Save bar sticks while it is on.
  assert.match(PM, /data-sec="\$\{name\}" data-in="\$\{groupOf\(name\)\}"/);
  assert.match(CSS, /\.pm-sec-foot\.is-on \{ position: sticky; bottom: var\(--pm-under, 0px\);/);
  // Every other row shaded (the owner's rule for the dashboard's lists).
  assert.match(CSS, /#pm-rows > \.pm-row:nth-child\(even of \.pm-row\) \{ background-color: #f5f6f8; \}/);
  // 50 rows at a time.
  assert.match(PM, /const PAGE = 50;/);
});

// #295 (the owner's yes of 4 Dec 2026, card 13): in «المنتجات» the row opens the product; «إيقاف مؤقت» goes behind «⋯»
// above «وقف البيع»; no green «على الموقع» on rows; «⋯» list items a finger high. (The browser test of the same is in
// test/e2e/admin-products.e2e.js.)
test('#295: a row has no button but «⋯», opens the product, and «⋯» holds Pause above Stop selling', () => {
  const S = strings();
  const t = (k, p = {}) => S[k][1].replace(/\{(\w+)\}/g, (m, x) => p[x]);
  const src = [
    grab(/ {2}const TAG_COLOUR = [^\n]+/, 'TAG_COLOUR'),
    grab(/ {2}const pill = [^\n]+/, 'pill'),
    grab(/ {2}const canEdit = [^\n]+/, 'canEdit'),
    grab(/ {2}const isPaused = [^\n]+/, 'isPaused'),
    grab(/ {2}const isArchived = [^\n]+/, 'isArchived'),
    grab(/ {2}const pausedText = [^\n]+/, 'pausedText'),
    grab(/ {2}function statusPill\([\s\S]*?\n {2}\}/, 'statusPill'),
    grab(/ {2}function quickItem\([\s\S]*?\n {2}\}/, 'quickItem'),
    grab(/ {2}function rowHtml\([\s\S]*?\n {2}\}/, 'rowHtml'),
  ].join('\n');
  const make = (mayEdit) => new Function('t', 'mayEdit', `
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const enc = encodeURIComponent; const tr = (x) => x; const SEP = () => '، ';
    const products = () => []; const catName = (c) => c; const picOf = () => '/x.webp'; const skuChip = (n) => '<bdi class="na-sku">' + n + '</bdi>';
    const priceFrom = () => '٤٥٠ ج.م.'; const stockPill = () => ''; const needPills = (p) => (p.noCost ? pill('pm-pill-need', 'من غير تكاليف') : '');
    const owner = () => true; const dayText = (d) => d; const whyHidden = () => 'مش ظاهر'; const isNew = () => false;
    const editing = () => mayEdit;
    ${src}
    return { rowHtml, statusPill };`)(t, mayEdit);
  const P = (o) => ({ id: 'tshirt', name: 'تيشيرت كلاسيك', builtIn: true, status: 'live', visible: true, category: 'apparel', sku: { n: 1001 }, colors: [], sizes: [], ...o });
  const items = (html) => [...html.matchAll(/class="pm-menu-item([^"]*)"[^>]*>([^<]*)/g)].map((m) => `${m[2].trim()}${m[1].includes('pm-menu-danger') ? ' (red)' : ''}`);
  const pills = (html) => html.match(/<div class="pm-pills">([\s\S]*?)<\/div>/)[1];
  const btns = (html) => [...html.matchAll(/<button[^>]*class="([^"]*)"/g)].map((m) => m[1]);

  const M = make(true);
  // In the shop, Management: the row is a tap target; its picture is its one real control, named «تعديل: …».
  let h = M.rowHtml(P({ noCost: true }), false);
  assert.match(h, /class="na-row pm-row is-tap" data-id="tshirt"/);
  assert.match(h, /<button type="button" class="pm-thumb" data-pm-act="edit" data-id="tshirt" aria-label="تعديل: تيشيرت كلاسيك">/);
  assert.deepStrictEqual(btns(h).filter((c) => /\bbtn\b/.test(c)), ['btn btn-sm pm-dots'], 'no .btn on the row but «⋯»');
  assert.doesNotMatch(pills(h), /على الموقع/, 'no green «على الموقع» on rows');
  assert.match(pills(h), /من غير تكاليف/, 'what is not normal keeps its tag');
  assert.deepStrictEqual(items(h), ['شوفه على الموقع', 'منتج جديد من ده', 'إيقاف مؤقت', 'وقف البيع (red)']);
  assert.match(h, /data-pm-act="pause" data-id="tshirt">إيقاف مؤقت</);
  // Paused: «اظهره على الموقع» in Pause's place; the tag keeps today's words («موقوف مؤقتًا، المخزون خلص»), amber.
  h = M.rowHtml(P({ visible: false, status: 'hidden', hiddenReason: 'stock' }), false);
  assert.deepStrictEqual(items(h), ['منتج جديد من ده', 'اظهره على الموقع', 'وقف البيع (red)']);
  assert.match(pills(h), /pm-pill-hidden na-tag amber">موقوف مؤقتًا، المخزون خلص</);
  assert.match(h, /class="na-row pm-row is-off is-tap"/);
  // Stopped (the archive): «رجّعه للبيع» in the same place, and no «وقف البيع».
  h = M.rowHtml(P({ visible: false, status: 'removed' }), false);
  assert.deepStrictEqual(items(h), ['منتج جديد من ده', 'رجّعه للبيع']);
  assert.match(pills(h), /اتوقف بيعه/);
  // A change waiting: the blue request tag, as today.
  assert.match(pills(M.rowHtml(P(), true)), /pm-pill-wait na-tag blue">تعديل مستني موافقتك</);
  // A product kept on its own page: not a tap target; its note stays.
  h = M.rowHtml(P({ kind: 'book' }), false);
  assert.match(h, /class="na-row pm-row is-own"/);
  assert.match(h, /<button type="button" class="pm-thumb" disabled/);
  assert.match(h, /ليه صفحته الخاصة/);
  // The product's own page still says «على الموقع» (only the rows drop it).
  assert.match(M.statusPill(P()), /على الموقع/);
  assert.strictEqual(M.statusPill(P(), { row: true }), '');

  // May only look: the row opens it read-only («افتح: …»); «⋯» holds only «شوفه على الموقع ↗».
  h = make(false).rowHtml(P(), false);
  assert.match(h, /aria-label="افتح: تيشيرت كلاسيك"/);
  assert.deepStrictEqual(items(h), ['شوفه على الموقع']);
  assert.deepStrictEqual(btns(h).filter((c) => /\bbtn\b/.test(c)), ['btn btn-sm pm-dots']);

  // The rest of the row forwards a tap to its picture; «⋯» and its list never open the product; after an action from
  // «⋯» the keyboard goes back to that row's «⋯».
  const click = code(grab(/ {2}function onClick\(e\) \{[\s\S]*?\n {2}\}\n/, 'onClick'));
  assert.ok(click.indexOf("closest('[data-pm-menu]')") < click.indexOf("closest('#pm-rows .pm-row')"), '«⋯» is handled before the row');
  assert.match(click, /const inMenu = e\.target\.closest\('\.pm-menu'\);/);
  assert.match(click, /pmRow\.querySelector\('\.pm-thumb\[data-pm-act="edit"\]:not\(\[disabled\]\)'\)/);
  assert.match(click, /focusRow\(menuRow\.dataset\.id\)/);
  assert.match(code(grab(/ {2}function afterStatus\(P\) \{[\s\S]*?\n {2}\}/, 'afterStatus')), /focusRow\(P\.id\);/);
  assert.match(PM, /const rowKey = \(row\) => row\.querySelector\('\.pm-dots'\) \|\| /);

  // A finger high: «⋯» 44 × 44, its list's items at least 44 px; the phone row is picture / name and price / «⋯».
  assert.match(CSS, /\.pm-menu-item \{[^}]*min-height: 44px;/);
  assert.doesNotMatch(CSS, /\.pm-menu-item \{[^}]*min-height: 40px;/);
  assert.match(CSS, /#pm-rows \.pm-dots \{ width: 44px; min-width: 44px; height: 44px; min-height: 44px;/);
  assert.match(CSS, /#pm-rows \.pm-row \{ grid-template-columns: 52px minmax\(0, 1fr\) 44px; grid-template-areas: "pic main acts" "pic price acts" "pic tags acts";/);
  assert.match(CSS, /#pm-rows \.pm-row\.is-tap \{ cursor: pointer; \}/);
});
