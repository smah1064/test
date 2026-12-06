'use strict';

// #337 card R2 (Management, 5 Dec 2026): names lists and photo sets, the customer's side (approved build note, card R2,
// parts 2 and 3, "Her side" tests 1–8). Her form asks «أنهي أسماء فيها المشكلة؟» / «أنهي صور فيها المشكلة؟» with the shared
// tick list (js/ask-pieces.js `buildTicks`) in place of the counters; her report card names HER ticks («الأسماء: …» /
// «الصور: …», the first 3 then «و٤ كمان»); the item's line, the «القطع الجديدة» card, the "Now:" line and her e-mails name
// Management's, counted in names or photos (passive words, Management 5 Dec). One name, or one photo with one copy, keeps
// today's words; a report from before this build too. The browser test is test/e2e/remake-337-r2-customer.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const notify = require('../src/notify');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
/** The order page's scripts with a stand-in browser (window is the global, as in a page). */
function load(lang) {
  const store = { 'pod-lang': lang };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const document = { readyState: 'complete', documentElement: { lang }, body: null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {} };
  const context = { document, localStorage, sessionStorage: localStorage, setTimeout() {}, clearTimeout() {}, addEventListener() {}, CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } }, console, Intl };
  context.window = context;
  vm.createContext(context);
  for (const f of ['js/i18n.js', 'js/i18n-aftercare.js', 'js/i18n-help.js', 'js/ask-pieces.js', 'js/common.js']) vm.runInContext(read(f), context, { filename: f });
  return context;
}
const AR = load('ar');
const EN = load('en');
const S = JSON.parse(JSON.stringify(EN.POD_STRINGS));
/** Text without the bidi isolates the lines put around each name. */
const plain = (s) => String(s).replace(/[⁦-⁩]/g, '');

// ---------- The data as GET /api/orders/:id gives it (the build note's sample story, POD-1003) ----------
const white = { id: 'white', name: { en: 'White', ar: 'أبيض' } };
const invites = (count = 60, over = {}) => ({ id: 'it-1', designId: '11111111-1111-4111-8111-111111111111', productId: 'invitations', productName: { en: 'Invitations', ar: 'كروت دعوة' }, kind: 'product', copies: count,
  color: white, size: { id: 'a6', label: { en: 'A6', ar: 'A6' } }, merge: { count, columns: ['Name'] }, sides: [], ...over });
const sz = (id, en, ar) => ({ id, label: { en, ar } });
const PH = (n, copies, size = sz('10x15', '10 × 15 cm', '10 × 15 سم')) => ({ n, size, copies, orientation: 'portrait' });
const prints = (list) => ({ id: 'it-2', designId: '22222222-2222-4222-8222-222222222222', productId: 'photoprints', productName: { en: 'Photo prints', ar: 'طباعة الصور' }, kind: 'photoset',
  copies: list.reduce((n, p) => n + p.copies, 0), color: { id: 'gloss', name: { en: 'Gloss', ar: 'لامع' } }, size: { id: 'set', label: { en: 'Set', ar: 'مجموعة' } }, photos: list, sides: [] });
const SET = [PH(7, 1), PH(12, 3, sz('13x18', '13 × 18 cm', '13 × 18 سم')), PH(21, 1), PH(30, 2)];
const SEVEN = ['سلمى فؤاد', 'منى سامي', 'كريم حسن', 'هدى نبيل', 'يوسف عادل', 'رنا شريف', 'عمر خالد'].map((name, k) => ({ i: [5, 2, 9, 20, 17, 33, 50][k], name }));
const making = (over) => ({ state: 'making', at: '2026-12-05T14:37:00Z', shippedAt: null, deliveredAt: null, courier: null, trackingNumber: null, pieces: null, ...over });
const names2 = [{ i: 2, name: 'منى سامي' }, { i: 17, name: 'يوسف عادل' }];

// ---------- Words ----------
test('her words: the R2 keys in English and Egyptian Arabic, the same placeholders, passive, never « · » by a number', () => {
  const keys = ['help.namesGone', 'ticks.whichNames', 'ticks.whichPhotos', 'ticks.copiesBad', 'ticks.searchNames', 'ticks.searchPhotos', 'ticks.noNameMatch', 'ticks.noPhotoMatch', 'ticks.showMore',
    'ticks.ticked', 'ticks.tickedAll', 'ticks.tickAll', 'ticks.untickAll', 'ticks.rowNo', 'ticks.photoNo', 'ticks.pickNames', 'ticks.pickPhotos', 'ticks.namesLabel', 'ticks.photosLabel', 'ticks.andMore', 'ticks.photosList',
    ...['one', 'two', 'few', 'many'].flatMap((f) => [`ticks.names.${f}`, `ticks.photos.${f}`, `ticks.copies.${f}`])];
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of keys) {
    assert.ok(Array.isArray(S[k]), k);
    const [en, ar] = S[k];
    assert.strictEqual(holes(en), holes(ar), k);
    assert.doesNotMatch(ar, /عملنا|عملنالك|بنعمل|هنعمل/, `${k}: passive`);
    assert.doesNotMatch(en, /\bWe make|\bWe made|\bwe are making/i, `${k}: passive`);
    assert.doesNotMatch(ar, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]|\{\w+\}\s*·|·\s*\{\w+\}/, k);
  }
  // The build note's words, exactly.
  assert.deepStrictEqual(S['help.namesGone'], ["We couldn't open the names list. Try again.", 'معرفناش نفتح قائمة الأسماء. حاول تاني.']);
  assert.deepStrictEqual(S['ticks.whichNames'], ['Which names have the problem?', 'أنهي أسماء فيها المشكلة؟']);
  assert.deepStrictEqual(S['ticks.whichPhotos'], ['Which photos have the problem?', 'أنهي صور فيها المشكلة؟']);
  assert.deepStrictEqual(S['ticks.pickNames'], ['Choose at least one name.', 'اختار اسم واحد على الأقل.']);
  assert.deepStrictEqual(S['ticks.pickPhotos'], ['Choose at least one photo.', 'اختار صورة واحدة على الأقل.']);
  assert.deepStrictEqual(S['ticks.namesLabel'], ['Names: {list}', 'الأسماء: {list}']);
  assert.deepStrictEqual(S['ticks.photosLabel'], ['Photos: {list}', 'الصور: {list}']);
  // (The plural is «أسماء» everywhere, never «أسامي».)
  assert.doesNotMatch(read('js/i18n-help.js'), /أسامي/);
});

// ---------- Part 2: which items take the tick list, and its rows ----------
test('her form: a names list of more than one row, a photo set of more than one print: the tick list, never the counters', () => {
  const H = AR.PODHelp;
  assert.strictEqual(H.ticksKind(invites(60)), 'names');
  assert.strictEqual(H.ticksKind(invites(1)), null, 'one name: no field');
  assert.strictEqual(H.ticksKind(prints(SET)), 'photos');
  assert.strictEqual(H.ticksKind(prints([PH(1, 1)])), null, 'one photo with one copy: no field');
  assert.strictEqual(H.ticksKind(prints([PH(1, 3)])), 'photos', 'one photo with three copies');
  assert.strictEqual(H.ticksKind({ id: 'x', kind: 'product', copies: 5 }), null);
  for (const it of [invites(60), prints(SET)]) assert.strictEqual(H.takesPieces(it), false, 'no counters');
  // The slot under the chosen item (new reports only).
  const o = { id: 'o1', number: 'POD-1003', status: 'delivered', items: [invites(60), prints(SET), invites(1, { id: 'it-3' })], help: { open: true }, problems: [] };
  assert.match(H.formHtml(o, { mode: 'new', itemId: 'it-1', photos: [] }), /<\/label><div class="help-pieces" id="help-pieces-slot"><\/div>/);
  assert.match(H.formHtml(o, { mode: 'new', itemId: 'it-2', photos: [] }), /help-pieces-slot/);
  assert.doesNotMatch(H.formHtml(o, { mode: 'new', itemId: 'it-3', photos: [] }), /help-pieces-slot/);
  // The check: nothing ticked → «اختار اسم واحد على الأقل.» / «اختار صورة واحدة على الأقل.», before «حصل إيه؟».
  const base = { itemCount: 2, itemId: 'it-1', kind: 'print', note: '' };
  assert.strictEqual(H.check({ ...base, item: invites(60), ticked: 0 }), 'ticks.pickNames');
  assert.strictEqual(H.check({ ...base, item: invites(60), kind: null }), 'ticks.pickNames');
  assert.strictEqual(H.check({ ...base, item: prints(SET), ticked: null }), 'ticks.pickPhotos');
  assert.strictEqual(H.check({ ...base, item: invites(60), ticked: 2 }), null);
  assert.strictEqual(H.check({ ...base, item: prints(SET), ticked: 1, kind: null }), 'help.pickKind');
  assert.strictEqual(H.check({ ...base, item: invites(1) }), null, 'one name: as before');
});

test('the rows: a name with its number, size and colour «M، أسود»; a pack size in words; a photo with its size, copies and thumbnail', () => {
  const H = AR.PODHelp;
  const list = { count: 3, rows: [{ i: 0, name: 'منى سامي', cells: ['منى سامي', 'M', 'أسود'], size: 'M', color: 'أسود' }, { i: 1, name: 'أحمد علي', cells: ['أحمد علي'] }, { i: 2, name: '', cells: [] }] };
  const rows = JSON.parse(JSON.stringify(H.tickRows(invites(3), list)));
  assert.deepStrictEqual(rows.map((r) => [r.key, r.no, r.name, r.details, r.pack]), [[0, 1, 'منى سامي', 'M، أسود', null], [1, 2, 'أحمد علي', '', null], [2, 3, '#٣', '', null]]);
  assert.deepStrictEqual(rows[0].cells, ['منى سامي', 'M', 'أسود'], 'the search reads every cell');
  // English: «M, Black».
  assert.strictEqual(EN.PODHelp.tickRows(invites(3), { rows: [{ i: 0, name: 'Mona', size: 'M', color: 'Black' }] })[0].details, 'M, Black');
  // Business cards with a names list: a ticked name is its whole pack («باكو ١٠٠ كارت»).
  const cards = invites(2, { size: { id: '100', label: { en: '100 cards', ar: '100 كارت' }, pack: true } });
  assert.strictEqual(H.tickRows(cards, { rows: [{ i: 0, name: 'Ali' }] })[0].pack, '١٠٠ كارت');
  // A list with a Size column on pack lines: the row's own line.
  const sized = invites(2, { size: { id: '100', label: { en: '100 cards', ar: '100 كارت' }, pack: true }, quantities: [{ color: white, size: { id: '100', label: { en: '100 cards', ar: '100 كارت' }, pack: true }, qty: 1 }, { color: white, size: { id: '250', label: { en: '250 cards', ar: '250 كارت' }, pack: true }, qty: 1 }] });
  assert.deepStrictEqual(H.tickRows(sized, { rows: [{ i: 0, name: 'Ali', size: '250 cards' }] }).map((r) => [r.pack, r.details]), [['٢٥٠ كارت', '']]);
  // Photos: no list to ask for; the thumbnail route; size in Arabic digits; copies.
  const ph = JSON.parse(JSON.stringify(H.tickRows(prints(SET))));
  assert.deepStrictEqual(ph.map((r) => [r.key, r.n, r.size, r.copies]), [[7, 7, '١٠ × ١٥ سم', 1], [12, 12, '١٣ × ١٨ سم', 3], [21, 21, '١٠ × ١٥ سم', 1], [30, 30, '١٠ × ١٥ سم', 2]]);
  assert.strictEqual(ph[1].thumb, '/files/designs/22222222-2222-4222-8222-222222222222/photos/12.jpg');
});

test('the order page mounts the tick list in the counters\' place: her ticks kept, the list asked with her order\'s key, sent as rows / prints', () => {
  const order = read('order.html');
  assert.match(order, /if \(item && H\.ticksKind\(item\)\) \{ mountHelpTicks\(item, q\); return; \}/);
  assert.match(order, /AskPieces\.buildTicks\(\{\n\s*kind, rows: H\.tickRows\(item, names && names\.list\), ticks: hs\.ticks \|\| \{\}, note: 'chosen', noteClass: 'help-about', hints: \[\], legend,/);
  assert.match(order, /\/api\/orders\/\$\{encodeURIComponent\(orderId\)\}\/items\/\$\{encodeURIComponent\(item\.id\)\}\/names`, \{ headers: POD\.orderHeaders\(key\) \}/);
  assert.match(order, /hs\.ticks = \{\};\n\s*hs\.counts = \{\};\n\s*mountHelpPieces\(\);/, 'another item: the ticks clear');
  assert.match(order, /\[tk === 'photos' \? 'prints' : 'rows'\]: helpPieces\.picks\(\)/);
  assert.match(order, /t\('help\.namesGone'\)/);
  // Her sheet: a tick list's rows box scrolls by itself, at most 50vh (the counters keep theirs unscrolled).
  const css = read('css/help.css');
  assert.match(css, /\.help-sheet \.help-ticks \.ask-pieces \.ap-rows \{ max-height: 50vh; overflow-y: auto;/);
  assert.match(css, /\.help-sheet \.help-pieces \.ask-pieces \.ap-rows \{ max-height: none; overflow: visible; \}/);
});

// ---------- Part 3: her report card ----------
const reportOf = (item, p) => ({ id: 'o1', number: 'POD-1003', status: 'delivered', items: [item], help: { open: true }, problems: [p] });
const rep = (item, over) => ({ id: 'p1', at: '2026-12-05T14:37:00Z', itemId: item.id, kind: 'print', note: '', status: 'new', resolution: null, photos: [], notes: [], history: [], pieces: null, ...over });
const herLine = (H, item, p) => (H.reportHtml(reportOf(item, p), p).match(/<p class="help-report-kind help-report-pieces"[^>]*>([\s\S]*?)<\/p>/) || [])[1] || '';
const text = (html) => html.replace(/<[^>]+>/g, '');

test('her report card: «الأسماء: منى سامي، يوسف عادل»; seven names: the first 3 then «و٤ كمان»; «الصور: ٧، ١٢ (نسختين)»', () => {
  const H = AR.PODHelp;
  const it = invites(60);
  assert.strictEqual(text(herLine(H, it, rep(it, { rows: names2 }))), 'الأسماء: منى سامي، يوسف عادل');
  assert.match(herLine(H, it, rep(it, { rows: names2 })), /^<span class="muted">الأسماء:<\/span> <strong><bdi>منى سامي<\/bdi>، <bdi>يوسف عادل<\/bdi><\/strong>$/);
  assert.strictEqual(text(herLine(H, it, rep(it, { rows: SEVEN }))), 'الأسماء: سلمى فؤاد، منى سامي، كريم حسن و٤ كمان');
  assert.strictEqual(text(herLine(EN.PODHelp, it, rep(it, { rows: names2 }))), 'Names: منى سامي، يوسف عادل', 'Arabic names keep «، » in English');
  assert.strictEqual(text(herLine(EN.PODHelp, it, rep(it, { rows: [{ i: 0, name: 'Mona Samy' }, { i: 1, name: 'Youssef Adel' }] }))), 'Names: Mona Samy, Youssef Adel');
  // The same name twice: each carries its number.
  assert.strictEqual(plain(text(herLine(H, it, rep(it, { rows: [{ i: 11, name: 'أحمد علي' }, { i: 39, name: 'أحمد علي' }] })))), 'الأسماء: أحمد علي #١٢، أحمد علي #٤٠');
  // Photos: bare after the label, a bracket only for copies above 1.
  const ph = prints(SET);
  const pp = rep(ph, { prints: [{ n: 7, copies: 1, of: 1 }, { n: 12, copies: 2, of: 3 }] });
  assert.strictEqual(text(herLine(H, ph, pp)), 'الصور: ٧، ١٢ (نسختين)');
  assert.strictEqual(text(herLine(EN.PODHelp, ph, pp)), 'Photos: 7, 12 (2 copies)');
  assert.strictEqual(text(herLine(H, ph, rep(ph, { prints: [{ n: 7, copies: 1 }, { n: 12, copies: 1 }] }))), 'الصور: ٧، ١٢');
  assert.doesNotMatch(herLine(H, ph, pp), /·/);
  // A report from before this build: no line, today's card.
  assert.strictEqual(herLine(H, it, rep(it)), '');
  // Escaped: a name is the customer's own text.
  assert.match(herLine(H, it, rep(it, { rows: [{ i: 0, name: '<b>x</b>' }, { i: 1, name: 'y' }] })), /&lt;b&gt;x&lt;\/b&gt;/);
});

test('her report card\'s step: several names or photos «بيتعملوا تاني دلوقتي»; one name, or one photo with one copy, today\'s words', () => {
  const H = AR.PODHelp;
  const it = invites(60);
  const solved = (again) => rep(it, { rows: names2, status: 'solved', resolution: 'remade', again });
  const html = (p) => H.reportHtml(reportOf(it, p), p);
  assert.match(html(solved(making({ rows: names2, count: 2 }))), /بيتعملوا تاني دلوقتي/);
  assert.match(html(solved(making({ rows: [names2[0]], count: 1 }))), /بتتعمل تاني دلوقتي/);
  assert.match(html(solved(making({ rows: names2, count: 2, state: 'delivered', shippedAt: '2026-12-08T10:00:00Z', deliveredAt: '2026-12-09T10:00:00Z' }))), /اتعملوا تاني ووصلولك/);
  // Her line keeps HER names, also when Management made only one again.
  assert.match(html(solved(making({ rows: [names2[0]], count: 1 }))), /<bdi>منى سامي<\/bdi>، <bdi>يوسف عادل<\/bdi>/);
  const ph = prints(SET);
  const sp = (again) => rep(ph, { prints: [{ n: 12, copies: 2, of: 3 }], status: 'solved', resolution: 'remade', again });
  const two = sp(making({ prints: [{ n: 12, copies: 2, of: 3 }], count: 2 }));
  assert.match(H.reportHtml(reportOf(ph, two), two), /بيتعملوا تاني دلوقتي/, 'one photo, two copies: many');
  const one = sp(making({ prints: [{ n: 7, copies: 1, of: 1 }], count: 1 }));
  assert.match(H.reportHtml(reportOf(ph, one), one), /بتتعمل تاني دلوقتي/);
});

// ---------- Part 3: the item's line, the card and the "Now:" line ----------
test('the item\'s line names Management\'s names or photos (passive): «بتتعمل تاني: سلمى فؤاد، منى سامي، كريم حسن و٤ كمان», «… الصور ٧، ١٢»', () => {
  const H = AR.PODHelp;
  const it = invites(60);
  assert.strictEqual(plain(H.againLine(making({ rows: SEVEN, count: 7 }), it)), 'بتتعمل تاني: سلمى فؤاد، منى سامي، كريم حسن و٤ كمان');
  assert.strictEqual(plain(H.againLine(making({ rows: names2, count: 2, state: 'ready' }), it)), 'القطع الجديدة جاهزة وهتتشحن قريب: منى سامي، يوسف عادل');
  assert.strictEqual(plain(H.againLine(making({ rows: [names2[0]], count: 1, state: 'ready' }), it)), 'القطعة الجديدة جاهزة وهتتشحن قريب: منى سامي');
  assert.match(plain(H.againLine(making({ rows: names2, count: 2, state: 'shipped', shippedAt: '2026-12-08T10:00:00Z' }), it)), /^القطع الجديدة اتشحنت يوم .+: منى سامي، يوسف عادل$/);
  assert.strictEqual(plain(EN.PODHelp.againLine(making({ rows: [{ i: 0, name: 'Mona Samy' }, { i: 1, name: 'Youssef Adel' }], count: 2 }), it)), 'Being made again: Mona Samy, Youssef Adel');
  // The names are isolated in the text, so a Latin name keeps its place in an Arabic line.
  assert.match(H.againLine(making({ rows: names2, count: 2 }), it), /⁨منى سامي⁩، ⁨يوسف عادل⁩/);
  // Even when the remake also carries the first note's pieces (a names list with sizes), the names lead.
  assert.strictEqual(plain(H.againLine(making({ rows: names2, count: 2, pieces: [{ key: 0, qty: 2, of: 60 }] }), it)), 'بتتعمل تاني: منى سامي، يوسف عادل');
  const ph = prints(SET);
  assert.strictEqual(H.againLine(making({ prints: [{ n: 7, copies: 1 }, { n: 12, copies: 1 }], count: 2 }), ph), 'بتتعمل تاني: الصور ٧، ١٢');
  assert.strictEqual(H.againLine(making({ prints: [{ n: 7, copies: 1 }, { n: 12, copies: 2 }], count: 3 }), ph), 'بتتعمل تاني: الصور ٧، ١٢ (نسختين)');
  assert.strictEqual(H.againLine(making({ prints: [{ n: 12, copies: 2 }], count: 2 }), ph), 'بتتعمل تاني: الصورة ١٢ (نسختين)');
  assert.strictEqual(EN.PODHelp.againLine(making({ prints: [{ n: 7, copies: 1 }, { n: 12, copies: 2 }], count: 3 }), ph), 'Being made again: photos 7, 12 (2 copies)');
  assert.strictEqual(H.againLine(making({}), it), 'بتتعمل تاني دلوقتي', 'a remake from before this build: today');
  for (const l of [H.againLine(making({ rows: SEVEN, count: 7 }), it), H.againLine(making({ prints: [{ n: 7, copies: 1 }, { n: 12, copies: 2 }], count: 3 }), ph)]) assert.doesNotMatch(l, /بنعمل|·/);
});

test('the "Now:" line and the «القطع الجديدة» card, counted in names or photos: (اسمين), (٣ أسماء), (١١ اسم), (صورتين), (صورة واحدة (نسختين))', () => {
  const H = AR.PODHelp;
  const n = (k) => Array.from({ length: k }, (_, i) => ({ i, name: `اسم ${i}` }));
  assert.strictEqual(H.againNow(making({ rows: n(2), count: 2 })), 'القطع الجديدة بتتعمل (اسمين)');
  assert.strictEqual(H.againNow(making({ rows: n(3), count: 3 })), 'القطع الجديدة بتتعمل (٣ أسماء)');
  assert.strictEqual(H.againNow(making({ rows: n(11), count: 11 })), 'القطع الجديدة بتتعمل (١١ اسم)');
  assert.strictEqual(H.againNow(making({ rows: n(1), count: 1 })), 'القطعة الجديدة بتتعمل', 'one name: today');
  assert.strictEqual(EN.PODHelp.againNow(making({ rows: n(2), count: 2 })), 'Your new pieces are being made (2 names)');
  const p = (list) => making({ prints: list, count: list.reduce((s, x) => s + x.copies, 0) });
  assert.strictEqual(H.againNow(p([{ n: 7, copies: 1 }, { n: 12, copies: 1 }])), 'القطع الجديدة بتتعمل (صورتين)');
  assert.strictEqual(H.againNow(p([{ n: 1, copies: 1 }, { n: 2, copies: 2 }, { n: 3, copies: 1 }])), 'القطع الجديدة بتتعمل (٣ صور)', 'several photos: the photo count only');
  assert.strictEqual(H.againNow(p([{ n: 12, copies: 2 }])), 'القطع الجديدة بتتعمل (صورة واحدة (نسختين))', 'one photo, several copies: the many keys');
  assert.strictEqual(H.againNow(p([{ n: 7, copies: 1 }])), 'القطعة الجديدة بتتعمل', 'one photo, one copy: today');
  assert.strictEqual(EN.PODHelp.againNow(p([{ n: 12, copies: 2 }])), 'Your new pieces are being made (1 photo (2 copies))');
  // The card: «القطع الجديدة», the names or photos in brackets after the item, each in its own <bdi>.
  const it = invites(60);
  const card = H.againHtml({ items: [{ ...it, again: making({ rows: SEVEN, count: 7 }) }] });
  assert.match(card, /<h2 id="help-again-h">القطع الجديدة<\/h2>/);
  assert.match(card, /<strong>كروت دعوة<\/strong> \(<bdi>سلمى فؤاد<\/bdi>، <bdi>منى سامي<\/bdi>، <bdi>كريم حسن<\/bdi> <bdi>و٤ كمان<\/bdi>\)؜: بيتعملوا تاني دلوقتي/);
  const ph = prints(SET);
  assert.match(H.againHtml({ items: [{ ...ph, again: p([{ n: 7, copies: 1 }, { n: 12, copies: 1 }]) }] }), /<strong>طباعة الصور<\/strong> \(الصور <bdi>٧<\/bdi>، <bdi>١٢<\/bdi>\)؜: بيتعملوا تاني دلوقتي/);
  assert.match(H.againHtml({ items: [{ ...it, again: making({ rows: [names2[0]], count: 1 }) }] }), /<h2 id="help-again-h">القطعة الجديدة<\/h2>[\s\S]*\(<bdi>منى سامي<\/bdi>\)؜: بتتعمل تاني دلوقتي/);
  assert.match(EN.PODHelp.againHtml({ items: [{ ...it, again: making({ rows: names2, count: 2 }) }] }), /Your new pieces<\/h2>[\s\S]*<strong>Invitations<\/strong> \(<bdi>منى سامي<\/bdi>، <bdi>يوسف عادل<\/bdi>\): They are being made again/);
  assert.match(H.againHtml({ items: [{ ...it, again: making({ rows: [{ i: 0, name: '<i>x</i>' }, names2[1]], count: 2 }) }] }), /&lt;i&gt;x&lt;\/i&gt;/, 'escaped');
});

// ---------- Her e-mails ----------
const realFetch = global.fetch;
let sent = [];
const ENV = { BREVO_API_KEY: 'test-key', MAIL_FROM: 'shop@example.test', BREVO_API_URL: 'http://brevo.invalid/v3/smtp/email', SITE_URL: '' };
const saved = {};
test.beforeEach(() => {
  sent = [];
  for (const [k, v] of Object.entries(ENV)) { if (!(k in saved)) saved[k] = process.env[k]; process.env[k] = v; }
  global.fetch = (url, init) => { sent.push(JSON.parse(init.body)); return Promise.resolve({ ok: true, status: 201, text: async () => '{"messageId":"x"}' }); };
});
test.afterEach(() => {
  global.fetch = realFetch;
  for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});
/** Items as the store keeps them: `again.rows` [{ i, name }] (with the first note's pieces too), `again.prints` [{ n, copies }]. */
const storedNames = (rows, extra = {}) => ({ ...invites(60), price: 600, status: 'printed', again: { at: '2026-12-05T14:37:00Z', n: 1, rows, pieces: [{ key: 0, qty: rows.length }], listVersion: 1, ...extra } });
const storedPhotos = (list, extra = {}) => ({ ...prints(SET), price: 300, status: 'printed', again: { at: '2026-12-05T14:37:00Z', n: 1, prints: list, ...extra } });
const mail = (lang) => ({ id: '3f1d2c4b-0000-4000-8000-000000000003', number: 'POD-1003', createdAt: '2026-12-05T10:00:00Z', lang,
  customer: { name: 'Mona', phone: '01012345678', email: 'mona@example.test', governorate: 'cairo', city: 'Nasr City', address: '1 St' },
  items: [], subtotal: 900, shipping: 60, total: 960, payment: { method: 'instapay', status: 'paid', amount: 960 }, shipment: { shippedAt: '2026-12-02T09:00:00Z', deliveredAt: '2026-12-04T09:00:00Z' } });
const ACTIVE = /عملنالك|عملنا|بنعمل|We made|we made/;

test('her e-mails\' words for names and photos: counted in names or photos, the first 3 names then «و٤ كمان», bare photo numbers', () => {
  assert.deepStrictEqual(notify.againPieces(storedNames(names2), 'ar'), { count: 2, packs: false, list: 'منى سامي، يوسف عادل', words: 'اسمين' });
  assert.deepStrictEqual(notify.againPieces(storedNames(names2), 'en'), { count: 2, packs: false, list: 'منى سامي، يوسف عادل', words: '2 names' });
  assert.deepStrictEqual(notify.againPieces(storedNames(SEVEN), 'ar'), { count: 7, packs: false, list: 'سلمى فؤاد، منى سامي، كريم حسن و٤ كمان', words: '٧ أسماء' });
  assert.strictEqual(notify.againPieces(storedNames(Array.from({ length: 11 }, (_, i) => ({ i, name: `N${i}` }))), 'ar').words, '١١ اسم');
  assert.strictEqual(notify.againPieces(storedNames(Array.from({ length: 11 }, (_, i) => ({ i, name: `N${i}` }))), 'en').list, 'N0, N1, N2, and 8 more');
  assert.strictEqual(notify.againPieces(storedNames([{ i: 11, name: 'أحمد علي' }, { i: 39, name: 'أحمد علي' }]), 'ar').list, 'أحمد علي #١٢، أحمد علي #٤٠');
  assert.strictEqual(notify.againPieces(storedNames([names2[0]]), 'ar').count, 1, 'one name: today\'s words');
  assert.deepStrictEqual(notify.againPieces(storedPhotos([{ n: 7, copies: 1 }, { n: 12, copies: 1 }]), 'ar'), { count: 2, packs: false, list: '٧، ١٢', words: 'صورتين' });
  assert.deepStrictEqual(notify.againPieces(storedPhotos([{ n: 7, copies: 1 }, { n: 12, copies: 2 }]), 'en'), { count: 3, packs: false, list: '7, 12 (2 copies)', words: '2 photos' });
  assert.deepStrictEqual(notify.againPieces(storedPhotos([{ n: 12, copies: 2 }]), 'ar'), { count: 2, packs: false, list: '١٢', words: 'صورة واحدة (نسختين)' });
  assert.strictEqual(notify.againPieces(storedPhotos([{ n: 7, copies: 1 }]), 'ar').count, 1);
});

test('the answer e-mail: «اسمين من كروت دعوة بيتعملوا من جديد مخصوص ليك (منى سامي، يوسف عادل).»; photos «(٧، ١٢)»; one name today\'s words', async () => {
  for (const lang of ['ar', 'en']) {
    sent = [];
    for (const item of [storedNames(names2), storedPhotos([{ n: 7, copies: 1 }, { n: 12, copies: 1 }]), storedNames([names2[0]]), storedPhotos([{ n: 7, copies: 1 }])]) {
      await notify.problemAnswered(mail(lang), { reply: '', status: 'solved', resolution: 'remade', item }, { origin: 'https://shop.example.test' });
    }
    assert.strictEqual(sent.length, 4);
    const [names, photos, oneName, onePhoto] = sent.map((b) => b.textContent);
    if (lang === 'ar') {
      assert.match(names, /اسمين من كروت دعوة بيتعملوا من جديد مخصوص ليك \(منى سامي، يوسف عادل\)\. تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا\./);
      assert.match(photos, /صورتين من طباعة الصور بيتعملوا من جديد مخصوص ليك \(٧، ١٢\)\./);
      assert.match(oneName, /القطعة \(كروت دعوة\) بتتعمل من جديد مخصوص ليك\./);
      assert.match(onePhoto, /القطعة \(طباعة الصور\) بتتعمل من جديد مخصوص ليك\./);
    } else {
      assert.match(names, /2 names of your Invitations are being made again just for you \(منى سامي، يوسف عادل\)\. You can follow them on your order page, and we will write to you when they ship\./);
      assert.match(photos, /2 photos of your Photo prints are being made again just for you \(7, 12\)\./);
      assert.match(oneName, /The piece \(Invitations\) is being made again just for you\./);
    }
    for (const b of sent) for (const part of [b.textContent, b.htmlContent]) assert.doesNotMatch(part, ACTIVE);
  }
});

test('the shipped e-mail: «اسمين من كروت دعوة اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك.»', async () => {
  const extra = { shippedAt: '2026-12-08T10:00:00Z', courier: 'Bosta', trackingNumber: 'B-77' };
  for (const lang of ['ar', 'en']) {
    sent = [];
    await notify.againShipped(mail(lang), storedNames(names2, extra), { origin: 'https://shop.example.test' });
    await notify.againShipped(mail(lang), storedPhotos([{ n: 12, copies: 2 }], extra), { origin: 'https://shop.example.test' });
    await notify.againShipped(mail(lang), storedNames([names2[0]], extra), { origin: 'https://shop.example.test' });
    const [names, photo, one] = sent;
    if (lang === 'ar') {
      assert.strictEqual(names.subject, 'طلبك رقم ١٠٠٣: القطع الجديدة في الطريق');
      assert.match(names.textContent, /اسمين من كروت دعوة اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك\./);
      assert.match(photo.textContent, /صورة واحدة \(نسختين\) من طباعة الصور اتعملوا من جديد مخصوص ليك، واتشحنوا/);
      assert.strictEqual(one.subject, 'طلبك رقم ١٠٠٣: القطعة الجديدة في الطريق');
    } else {
      assert.match(names.textContent, /2 names of your Invitations were made again just for you, and they have shipped: they are on their way to you\./);
      assert.match(photo.textContent, /1 photo \(2 copies\) of your Photo prints were made again just for you/);
    }
    for (const b of sent) {
      assert.match(b.textContent, /B-77/);
      for (const part of [b.textContent, b.htmlContent]) assert.doesNotMatch(part, ACTIVE);
    }
  }
});
