'use strict';

// #337 (Management, 5 Dec 2026, from QA #330): «اعملها تاني» by piece, the customer's side (approved build note, part 1:
// parts 1, 2, 3 and the shared field of part 5 on her sheet). Her form asks how many pieces have the problem (an item of
// several pieces only, never a names list or a photo set); her report card names HER pick; the item's line, the
// «القطعة/القطع الجديدة» card, the "Now:" line and her e-mails name the pieces Management chose (passive words, Management
// 5 Dec). One piece, and a report from before this build, keep today's words. The browser test is
// test/e2e/remake-337-customer.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const notify = require('../src/notify');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');

/** The order page's scripts with a stand-in browser (window is the global, as in a page): POD, PODAftercare, PODHelp, AskPieces. */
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

// ---------- The data as GET /api/orders/:id gives it ----------
const black = { id: 'black', name: { en: 'Black', ar: 'أسود' }, hex: '#111111' };
const navy = { id: 'navy', name: { en: 'Navy', ar: 'كحلي' }, hex: '#1f2a44' };
const size = (id) => ({ id, label: { en: id, ar: id } });
/** A T-shirt: black M ×2, L ×3 (the e2e's shirt), and navy M ×2 when `navyToo`. */
const shirt = (over = {}) => ({
  id: 'it-1', productName: { en: 'Classic T-shirt', ar: 'تيشيرت كلاسيك' }, kind: 'product', copies: 1, color: black, size: size('M'),
  quantities: [{ color: black, size: size('M'), qty: 2 }, { color: black, size: size('L'), qty: 3 }, ...(over.navyToo ? [{ color: navy, size: size('M'), qty: 2 }] : [])],
  sides: [{ name: { en: 'Front', ar: 'أمام' }, previewUrl: '/x.png' }], ...over,
});
const mugs = (n) => ({ id: 'it-2', productName: { en: 'Mug', ar: 'مج' }, kind: 'product', copies: n, color: { id: 'white', name: { en: 'White', ar: 'أبيض' } }, size: { id: '325', label: { en: '325 ml', ar: '325 مل' } }, sides: [] });
const cards = (packs) => ({ id: 'it-3', productName: { en: 'Business cards', ar: 'كروت شخصية' }, kind: 'product', copies: 1, color: { id: 'matte', name: { en: 'Matte white', ar: 'أبيض مطفي' } }, size: { id: '100', label: { en: '100 cards', ar: '100 كارت' }, pack: true },
  quantities: [{ color: { id: 'matte', name: { en: 'Matte white', ar: 'أبيض مطفي' } }, size: { id: '100', label: { en: '100 cards', ar: '100 كارت' }, pack: true }, qty: packs }], sides: [] });
/** A pick with its words, as the server's `remakePieces.view` sends it. */
const view = (item, pick) => pick.map(([key, qty]) => {
  const l = item.quantities ? item.quantities[key] : { color: item.color, size: item.size, qty: item.copies };
  return { key, qty, of: l.qty, color: l.color || null, size: l.size ? { id: l.size.id, label: l.size.label } : null, pack: l.size && l.size.pack ? 100 : null };
});
const again = (item, pick, state = 'making', extra = {}) => ({ state, at: '2026-12-05T10:00:00Z', shippedAt: state === 'shipped' || state === 'delivered' ? '2026-12-06T10:00:00Z' : null, deliveredAt: state === 'delivered' ? '2026-12-07T10:00:00Z' : null,
  pieces: pick ? view(item, pick) : null, count: pick ? pick.reduce((n, [, q]) => n + q, 0) : 1, ...extra });

// ---------- Words ----------
test('her words: every new key in English and Egyptian Arabic with the same placeholders; passive, never «عملنا» or "We made"', () => {
  const keys = ['help.howManyBad', 'help.howManyPacksBad', 'help.howManyHint', 'help.piecesNeeded', 'help.piecesLabel', 'help.again.titleMany', 'help.again.lineMaking',
    ...['one', 'two', 'few', 'many'].flatMap((f) => [`help.again.lineReady.${f}`, `help.again.lineShipped.${f}`, `remake.ofPacks.${f}`, `remake.pieces.${f}`, `remake.packs.${f}`]),
    'help.again.row', 'help.again.makingMany', 'help.again.readyMany', 'help.again.shippedMany', 'help.again.deliveredMany', 'qty.piecesTwo', 'help.res.remadeMany', 'help.res.remadeDoneMany',
    'track.now.againMakingMany', 'track.now.againReadyMany', 'track.now.againShippedMany', 'remake.ofN', 'remake.less', 'remake.more', 'remake.packLine', 'remake.nOf', 'remake.piecesWord'];
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of keys) {
    assert.ok(Array.isArray(S[k]), k);
    const [en, ar] = S[k];
    assert.strictEqual(holes(en), holes(ar), k);
    assert.doesNotMatch(ar, /عملنا|عملنالك|بنعمل|هنعمل/, `${k}: passive`);
    assert.doesNotMatch(en, /\bWe make|\bWe made|\bwe are making/i, `${k}: passive`);
    assert.doesNotMatch(ar, /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]|\{\w+\}\s*·|·\s*\{\w+\}/, `${k}: «، » beside a number, not « · »`);
  }
  // The build note's words, exactly.
  assert.deepStrictEqual(S['help.howManyBad'], ['How many have the problem?', 'كام واحدة فيها المشكلة؟']);
  assert.deepStrictEqual(S['help.piecesNeeded'], ['Choose at least one piece.', 'اختار قطعة واحدة على الأقل.']);
  assert.deepStrictEqual(S['help.again.makingMany'], ['They are being made again', 'بيتعملوا تاني دلوقتي']);
  assert.deepStrictEqual(S['track.now.againMakingMany'], ['Your new pieces are being made ({pieces})', 'القطع الجديدة بتتعمل ({pieces})']);
  assert.deepStrictEqual(S['remake.ofPacks.two'], ['of 2 packs', 'من باكوين']);
  // The stepper's words live in i18n.js (the dashboard does not load i18n-help.js), in their own block.
  assert.match(read('js/i18n.js'), /\/\/ #337 shared stepper words \(customer side\)[\s\S]*'remake\.ofN'[\s\S]*'remake\.piecesWord'/);
});

// ---------- Part 1/2: which items take the field ----------
test('her form takes a pick for several pieces or packs only: never one piece, one pack, a names list, a photo set, a book', () => {
  const H = AR.PODHelp;
  assert.strictEqual(H.takesPieces(shirt()), true);
  assert.strictEqual(H.takesPieces(mugs(5)), true, '5 mugs: one row');
  assert.strictEqual(H.takesPieces(mugs(1)), false, 'one mug: no field');
  assert.strictEqual(H.takesPieces(cards(1)), false, 'one pack: no field');
  assert.strictEqual(H.takesPieces(cards(2)), true, '2 packs of 100 cards: pack rows');
  assert.strictEqual(H.takesPieces({ ...mugs(60), merge: { count: 60 } }), false, 'a names list');
  assert.strictEqual(H.takesPieces({ ...mugs(36), kind: 'photoset' }), false, 'a photo set');
  assert.strictEqual(H.takesPieces({ ...mugs(2), kind: 'book' }), false, 'a book');
  // The stepper's lines: keys are the item's line places; one line reads «أبيض، ٣٢٥ مل» with no colour line; packs no colour.
  assert.deepStrictEqual(JSON.parse(JSON.stringify(H.pieceLines(shirt()).map((l) => [l.key, l.qty, l.color && l.color.name, l.size.label]))), [[0, 2, 'أسود', 'M'], [1, 3, 'أسود', 'L']]);
  const one = H.pieceLines(mugs(5));
  assert.deepStrictEqual([one.length, one[0].key, one[0].qty, one[0].color, one[0].size.label], [1, 0, 5, null, 'أبيض، ٣٢٥ مل']);
  const packs = H.pieceLines(cards(2));
  assert.deepStrictEqual([packs.length, packs[0].qty, packs[0].color, packs[0].pack, packs[0].size.label], [1, 2, null, 1, '١٠٠ كارت']);
  assert.strictEqual(H.piecesLegend(packs), 'help.howManyPacksBad');
  assert.strictEqual(H.piecesLegend(H.pieceLines(shirt())), 'help.howManyBad');
  assert.deepStrictEqual([...H.piecesHints(H.pieceLines(shirt()))], ['help.howManyHint'], 'the hint with several colour and size lines');
  assert.deepStrictEqual([...H.piecesHints(one)], [], 'no hint for one line');
  // The check: nothing chosen → «اختار قطعة واحدة على الأقل.»; one piece needs nothing.
  const base = { itemCount: 2, itemId: 'it-1', kind: 'damaged', note: '' };
  assert.strictEqual(H.check({ ...base, item: shirt(), pieces: [] }), 'help.piecesNeeded');
  assert.strictEqual(H.check({ ...base, item: shirt(), pieces: null }), 'help.piecesNeeded');
  assert.strictEqual(H.check({ ...base, item: shirt(), kind: null, pieces: [] }), 'help.piecesNeeded', 'the field comes before «حصل إيه؟»');
  assert.strictEqual(H.check({ ...base, item: shirt(), pieces: [{ key: 0, qty: 1 }] }), null);
  assert.strictEqual(H.check({ ...base, item: mugs(1) }), null);
  // (#337 R2, the build note's test 21: a names list now asks which names: test/remake-337-r2-customer.test.js.)
  assert.strictEqual(H.check({ ...base, item: { ...mugs(60), merge: { count: 60 } } }), 'ticks.pickNames');
  assert.strictEqual(H.check({ ...base, item: { ...mugs(60), merge: { count: 60 } }, ticked: 2 }), null);
  assert.strictEqual(H.check(base), null, 'called as before (no item): as before');
});

test('the form: a slot for the field under the chosen item only (new reports, items of several pieces); the page mounts js/ask-pieces.js there', () => {
  const H = AR.PODHelp;
  const o = { id: 'o1', number: 'POD-1', status: 'delivered', items: [shirt(), mugs(1)], help: { open: true }, problems: [] };
  assert.match(H.formHtml(o, { mode: 'new', itemId: 'it-1', photos: [] }), /<\/label><div class="help-pieces" id="help-pieces-slot"><\/div>/);
  assert.doesNotMatch(H.formHtml(o, { mode: 'new', itemId: 'it-2', photos: [] }), /help-pieces-slot/);
  assert.doesNotMatch(H.formHtml(o, { mode: 'new', itemId: null, photos: [] }), /help-pieces-slot/);
  const order = read('order.html');
  assert.match(order, /<link rel="stylesheet" href="\/css\/ask-pieces\.css">\n\s*<link rel="stylesheet" href="\/css\/help\.css">/);
  assert.match(order, /<script src="\/js\/i18n-help\.js"><\/script>\n\s*<script src="\/js\/ask-pieces\.js"><\/script>/);
  assert.match(order, /AskPieces\.build\(\{\n\s*lines, counts: hs\.counts \|\| \{\}, legend: t\(H\.piecesLegend\(lines\)\), hints: H\.piecesHints\(lines\)\.map\(\(k\) => t\(k\)\), head: false, total: false,/);
  assert.match(order, /hs\.counts = \{\};\n\s*mountHelpPieces\(\);/, 'another item: the counts clear');
  assert.match(order, /helpJson\(\{ itemId: st\.itemId, kind: st\.kind, note: st\.note\.trim\(\), pieces \}\)/);
  assert.match(order, /err\.code === 'problemPieces' && helpPiecesErr\(\)/, 'the server refusing her pieces: the same sentence in the field');
  // Her sheet: the rows never scroll on their own; the error border red; «من ٤» beside the words on a computer, rows ≤ 380 px.
  const css = read('css/help.css');
  assert.match(css, /\.help-sheet \.help-pieces \.ask-pieces \.ap-rows \{ max-height: none; overflow: visible; \}/);
  assert.match(css, /\.has-error \.ap-rows \{ border-color: var\(--bad\); \}/);
  assert.match(css, /max-width: 380px/);
});

// ---------- The {list} recipe ----------
test('the {list} recipe on her page: colour once, «، » within a colour, «؛ » before a new one; one line «٢ من ٥»; packs', () => {
  const t3 = shirt({ navyToo: true });
  const pick = [[0, 1], [1, 2], [2, 1]];
  assert.strictEqual(AR.PODHelp.piecesList(t3, view(t3, pick)), 'أسود M ×١، L ×٢؛ كحلي M ×١');
  assert.strictEqual(EN.PODHelp.piecesList(t3, view(t3, pick)), 'Black M ×1, L ×2; Navy M ×1');
  assert.strictEqual(AR.PODHelp.piecesList(shirt(), view(shirt(), [[0, 1]])), 'أسود M ×١');
  assert.strictEqual(AR.PODHelp.piecesList(mugs(5), view(mugs(5), [[0, 2]])), '٢ من ٥');
  assert.strictEqual(EN.PODHelp.piecesList(mugs(5), view(mugs(5), [[0, 2]])), '2 of 5');
  assert.strictEqual(AR.PODHelp.piecesList(cards(2), view(cards(2), [[0, 1]])), 'باكو واحد (١٠٠ كارت)');
  assert.strictEqual(EN.PODHelp.piecesList(cards(2), view(cards(2), [[0, 2]])), '2 packs (100 cards)');
  assert.strictEqual(AR.PODHelp.piecesList(shirt(), null), '');
  // No « · » next to an Arabic digit anywhere in it.
  assert.doesNotMatch(AR.PODHelp.piecesList(t3, view(t3, pick)), /·/);
});

// ---------- Part 3: her page ----------
test('her report card: «القطع: …» is HER pick (also after Management changed it); a report from before this build: no line', () => {
  const H = AR.PODHelp;
  const it = shirt();
  const o = (p, item = it) => ({ id: 'o1', number: 'POD-1', status: 'delivered', items: [item], help: { open: true }, problems: [p] });
  const p = { id: 'p1', at: '2026-12-04T10:00:00Z', itemId: 'it-1', kind: 'damaged', note: '', status: 'new', resolution: null, photos: [], notes: [], history: [], pieces: view(it, [[0, 1], [1, 2]]) };
  const html = H.reportHtml(o(p), p);
  assert.match(html, /data-help-pieces><span class="muted">القطع:<\/span> <strong>أسود M ×١، L ×٢<\/strong>/);
  // Management made only one again: her card still shows her two lines; the step says «بتتعمل تاني» and the one-piece words.
  const solved = { ...p, status: 'solved', resolution: 'remade', again: again({ ...it }, [[0, 1]]) };
  const html2 = H.reportHtml(o(solved), solved);
  assert.match(html2, /القطع:<\/span> <strong>أسود M ×١، L ×٢<\/strong>/);
  assert.match(html2, /بتتعمل تاني دلوقتي/);
  // Several being made again: «بيتعملوا تاني دلوقتي»; delivered: «اتعملوا تاني ووصلولك».
  const many = { ...solved, again: again(it, [[0, 1], [1, 2]]) };
  assert.match(H.reportHtml(o(many), many), /بيتعملوا تاني دلوقتي/);
  const done = { ...solved, again: again(it, [[0, 1], [1, 2]], 'delivered') };
  assert.match(H.reportHtml(o(done), done), /اتعملوا تاني ووصلولك/);
  const doneOne = { ...solved, again: again(it, [[0, 1]], 'delivered') };
  assert.match(H.reportHtml(o(doneOne), doneOne), /اتعملت تاني ووصلتلك/);
  // From before: no pieces, today's card.
  const old = { ...p, pieces: null, status: 'solved', resolution: 'remade', again: again(mugs(1), null) };
  const html3 = H.reportHtml(o(old, mugs(1)), old);
  assert.doesNotMatch(html3, /القطع:/);
  assert.match(html3, /بتتعمل تاني دلوقتي/);
  // English.
  assert.match(EN.PODHelp.reportHtml(o(p), p), /Pieces:<\/span> <strong>Black M ×1, L ×2<\/strong>/);
});

test('the item\'s line, the new-pieces card and the "Now:" line: making, ready, shipped, delivered, for one piece and several; two read «قطعتين»', () => {
  const H = AR.PODHelp;
  const it = shirt();
  const two = again(it, [[0, 1], [1, 1]]);
  const three = again(it, [[0, 1], [1, 2]]);
  const one = again(it, [[1, 1]]);
  // The item's line names the pieces, never the whole item.
  assert.strictEqual(H.againLine(three, it), 'بتتعمل تاني: أسود M ×١، L ×٢');
  assert.strictEqual(H.againLine(again(it, [[0, 1], [1, 2]], 'ready'), it), 'القطع الجديدة جاهزة وهتتشحن قريب: أسود M ×١، L ×٢');
  assert.strictEqual(H.againLine(again(it, [[1, 1]], 'ready'), it), 'القطعة الجديدة جاهزة وهتتشحن قريب: أسود L ×١');
  assert.match(H.againLine(again(it, [[0, 1], [1, 2]], 'shipped'), it), /^القطع الجديدة اتشحنت يوم .+: أسود M ×١، L ×٢$/);
  assert.match(H.againLine(again(it, [[1, 1]], 'shipped'), it), /^القطعة الجديدة اتشحنت يوم .+: أسود L ×١$/);
  assert.strictEqual(EN.PODHelp.againLine(three, it), 'Being made again: Black M ×1, L ×2');
  assert.strictEqual(H.againLine(again(mugs(1), null), mugs(1)), 'بتتعمل تاني دلوقتي', 'no pick (one piece, before): today');
  // The card's state words.
  assert.strictEqual(H.againText(three), 'بيتعملوا تاني دلوقتي');
  assert.strictEqual(H.againText(again(it, [[0, 1], [1, 2]], 'ready')), 'اتعملوا تاني وهيتشحنوا قريب');
  assert.match(H.againText(again(it, [[0, 1], [1, 2]], 'shipped')), /^القطع الجديدة اتشحنت يوم /);
  assert.match(H.againText(again(it, [[0, 1], [1, 2]], 'delivered')), /^القطع الجديدة وصلت يوم /);
  assert.strictEqual(H.againText(one), 'بتتعمل تاني دلوقتي');
  assert.match(H.againText(again(it, [[1, 1]], 'delivered')), /^القطعة الجديدة وصلت يوم /);
  // The "Now:" line: (٣ قطع), (قطعتين), one piece today's.
  assert.strictEqual(H.againNow(three), 'القطع الجديدة بتتعمل (٣ قطع)');
  assert.strictEqual(H.againNow(two), 'القطع الجديدة بتتعمل (قطعتين)');
  assert.strictEqual(EN.PODHelp.againNow(two), 'Your new pieces are being made (2 pieces)');
  assert.strictEqual(H.againNow(again(it, [[0, 1], [1, 2]], 'ready')), 'القطع الجديدة اتعملت وهتتشحن قريب');
  assert.strictEqual(H.againNow(again(it, [[0, 1], [1, 2]], 'shipped')), 'القطع الجديدة اتشحنت');
  assert.strictEqual(H.againNow(one), 'القطعة الجديدة بتتعمل');
  assert.strictEqual(H.againNow(again(mugs(1), null, 'shipped')), 'القطعة الجديدة اتشحنت');
  // The card: «القطع الجديدة», each row «الاسم (القائمة): الحالة»; one piece keeps «القطعة الجديدة».
  const o = (a) => ({ items: [{ ...it, again: a }] });
  const card = H.againHtml(o(three));
  assert.match(card, /<h2 id="help-again-h">القطع الجديدة<\/h2>/);
  assert.match(card, /<p class="help-again-row"><strong>تيشيرت كلاسيك<\/strong> \(أسود M ×١، L ×٢\)؜: بيتعملوا تاني دلوقتي/);
  assert.match(H.againHtml(o(one)), /<h2 id="help-again-h">القطعة الجديدة<\/h2>[\s\S]*<strong>تيشيرت كلاسيك<\/strong> \(أسود L ×١\)؜: بتتعمل تاني دلوقتي/);
  assert.match(EN.PODHelp.againHtml(o(three)), /Your new pieces<\/h2>[\s\S]*<strong>Classic T-shirt<\/strong> \(Black M ×1, L ×2\): They are being made again/);
  assert.match(H.againHtml({ items: [{ ...mugs(1), again: again(mugs(1), null) }] }), /<h2 id="help-again-h">القطعة الجديدة<\/h2>[\s\S]*<strong>مج<\/strong>: بتتعمل تاني دلوقتي/, 'before: today');
  assert.strictEqual(H.againHtml(o(again(it, [[0, 1], [1, 2]], 'delivered'))), '', 'delivered: the card goes, as today');
  // Packs: «القطع الجديدة بتتعمل (باكوين)».
  assert.strictEqual(H.againNow(again(cards(3), [[0, 2]])), 'القطع الجديدة بتتعمل (باكوين)');
});

test('the order page\'s "Now:" line: while the first parcel is on its way it stays the order\'s own; from its delivery the new pieces\'', () => {
  const order = read('order.html');
  assert.match(order, /const home = Boolean\(\(o\.shipment && o\.shipment\.deliveredAt\) \|\| o\.status === 'delivered'\);\n\s*const again = home && \(o\.items \|\| \[\]\)\.map\(\(i\) => i\.again\)\.find\(\(a\) => a && a\.state !== 'delivered'\);\n\s*if \(again\) return PODHelp\.againNow\(again\);/);
  assert.match(order, /PODHelp\.againLine\(again, item\)/);
  // The dual for her page's new lines only: «٢ قطعة» elsewhere stays as it is.
  assert.strictEqual(AR.PODAftercare.piecesText(2, true), 'قطعتين');
  assert.strictEqual(AR.PODAftercare.piecesText(2), '٢ قطعة');
  assert.strictEqual(AR.PODAftercare.piecesText(3, true), '٣ قطع');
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
/** An item as the store keeps it: `again.pieces` raw ([{ key, qty }]), its words from the item's own lines. */
const stored = (pick, extra = {}) => ({ ...shirt({ navyToo: true }), productId: 'tshirt', price: 900, status: 'printed', again: { at: '2026-12-05T10:00:00Z', pieces: pick, ...extra } });
const mail = (lang) => ({ id: '3f1d2c4b-0000-4000-8000-000000000001', number: 'POD-1001', createdAt: '2026-11-20T10:00:00Z', lang,
  customer: { name: 'Mona', phone: '01012345678', email: 'mona@example.test', governorate: 'cairo', city: 'Nasr City', address: '1 St' },
  items: [], subtotal: 900, shipping: 60, total: 960, payment: { method: 'instapay', status: 'paid', amount: 960 }, shipment: { shippedAt: '2026-11-23T09:00:00Z', deliveredAt: '2026-11-25T09:00:00Z' } });
const ACTIVE = /عملنالك|عملنا|بنعمل|We made|we made/;

test('her e-mails\' words for the pieces: the recipe from the item\'s own lines in the e-mail\'s language', () => {
  assert.deepStrictEqual(notify.againPieces(stored([{ key: 0, qty: 1 }, { key: 1, qty: 2 }, { key: 2, qty: 1 }]), 'ar'), { count: 4, packs: false, list: 'أسود M ×١، L ×٢؛ كحلي M ×١', words: '٤ قطع' });
  assert.deepStrictEqual(notify.againPieces(stored([{ key: 0, qty: 1 }, { key: 1, qty: 1 }]), 'en'), { count: 2, packs: false, list: 'Black M ×1, L ×1', words: '2 pieces' });
  assert.strictEqual(notify.againPieces(stored([{ key: 1, qty: 2 }]), 'ar').words, 'قطعتين');
  assert.strictEqual(notify.againPieces({ ...mugs(5), productId: 'mug', again: { pieces: [{ key: 0, qty: 2 }] } }, 'ar').list, '٢ من ٥');
  assert.strictEqual(notify.againPieces({ ...cards(3), productId: 'business-cards', again: { pieces: [{ key: 0, qty: 1 }] } }, 'ar').list, 'باكو واحد (١٠٠ كارت)');
  assert.strictEqual(notify.againPieces(stored(null), 'ar'), null, 'no pick: the whole item, as before');
});

test('the answer e-mail «اتحلت: هتتعمل تاني»: one piece keeps today\'s words; several name how many and which (passive)', async () => {
  for (const lang of ['ar', 'en']) {
    sent = [];
    await notify.problemAnswered(mail(lang), { reply: '', status: 'solved', resolution: 'remade', item: stored([{ key: 0, qty: 1 }, { key: 1, qty: 2 }, { key: 2, qty: 1 }]) }, { origin: 'https://shop.example.test' });
    await notify.problemAnswered(mail(lang), { reply: '', status: 'solved', resolution: 'remade', item: stored([{ key: 1, qty: 1 }]) }, { origin: 'https://shop.example.test' });
    await notify.problemAnswered(mail(lang), { reply: '', status: 'solved', resolution: 'remade', item: stored(null) }, { origin: 'https://shop.example.test' });
    assert.strictEqual(sent.length, 3);
    const [many, one, before] = sent.map((b) => b.textContent);
    if (lang === 'ar') {
      assert.match(many, /٤ قطع من تيشيرت كلاسيك بيتعملوا من جديد مخصوص ليك \(أسود M ×١، L ×٢؛ كحلي M ×١\)\. تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا\./);
      assert.match(one, /القطعة \(تيشيرت كلاسيك\) بتتعمل من جديد مخصوص ليك\./);
      assert.match(before, /القطعة \(تيشيرت كلاسيك\) بتتعمل من جديد مخصوص ليك\./);
    } else {
      assert.match(many, /4 pieces of your Classic T-shirt are being made again just for you \(Black M ×1, L ×2; Navy M ×1\)\. You can follow them on your order page, and we will write to you when they ship\./);
      assert.match(one, /The piece \(Classic T-shirt\) is being made again just for you\./);
      assert.match(before, /The piece \(Classic T-shirt\) is being made again just for you\./);
    }
    for (const b of sent) for (const part of [b.textContent, b.htmlContent]) assert.doesNotMatch(part, ACTIVE);
  }
});

test('the shipped e-mail for the new pieces: one piece keeps today\'s words; several «القطع الجديدة في الطريق» (passive)', async () => {
  for (const lang of ['ar', 'en']) {
    sent = [];
    const extra = { shippedAt: '2026-12-06T10:00:00Z', courier: 'Bosta', trackingNumber: 'B-77' };
    await notify.againShipped(mail(lang), stored([{ key: 0, qty: 1 }, { key: 1, qty: 1 }], extra), { origin: 'https://shop.example.test' });
    await notify.againShipped(mail(lang), stored([{ key: 1, qty: 1 }], extra), { origin: 'https://shop.example.test' });
    const [many, one] = sent;
    if (lang === 'ar') {
      assert.strictEqual(many.subject, 'طلبك رقم ١٠٠١: القطع الجديدة في الطريق');
      assert.match(many.textContent, /قطعتين من تيشيرت كلاسيك اتعملوا من جديد مخصوص ليك، واتشحنوا ودلوقتي في الطريق ليك\./);
      assert.strictEqual(one.subject, 'طلبك رقم ١٠٠١: القطعة الجديدة في الطريق');
      assert.match(one.textContent, /القطعة الجديدة من تيشيرت كلاسيك اتعملت مخصوص ليك، واتشحنت ودلوقتي في الطريق ليك\./);
    } else {
      assert.strictEqual(many.subject, 'Order no. 1001: your new pieces are on their way · ebda3');
      assert.match(many.textContent, /2 pieces of your Classic T-shirt were made again just for you, and they have shipped: they are on their way to you\./);
      assert.strictEqual(one.subject, 'Order no. 1001: your new piece is on its way · ebda3');
      assert.match(one.textContent, /Your Classic T-shirt was made again just for you, and it has shipped: it is on its way to you\./);
    }
    for (const b of sent) {
      assert.match(b.textContent, /B-77/);
      for (const part of [b.textContent, b.htmlContent]) assert.doesNotMatch(part, ACTIVE);
    }
  }
});
