'use strict';

// Gifts from Management, the small QA findings of 30 Nov:
// - #91: in the customer's «اطلبه تاني» picker and Get help's «أنهي قطعة؟» list a gift line has the «هدية» tag, its
//   size reads as on the gift card («A5 × ١٠٠، ٢ قطعة», never «A5 × ١٠٠×٢»), and in "Order again" a ticked gift says
//   «الهدية هتتحسب بسعرها».
// - #94: the Accounts file's "Gifts given" section has a gift copy's Quantity.
// - #99, G-6: a gift copy with nothing recorded for its cost reads «التكلفة لسه مش متسجلة», never «٠ ج.م.».
// - #99, G-8: the invoice's line for a plain extra says its quantity once, and «× 1» never breaks in two.
// Static checks on the files and words, and the shared helpers run with the site's own POD in both languages.
// The browser test is test/e2e/gifts-lists.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const accounting = require('../src/accounting');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const ORDER = read('order.html');
const GIFTS_CSS = read('css/gifts.css');
const AFTERCARE_CSS = read('css/aftercare.css');
const HELP_CSS = read('css/help.css');
const INVOICE = read('invoice.html');
const INVOICE_JS = read('js/invoice.js');
const ACCOUNTS_JS = read('js/admin-accounts.js');

/** The order page's scripts with a stand-in for the browser: the real POD, PODAftercare, PODHelp, PODGifts. */
function load(lang, files = ['js/i18n.js', 'js/i18n-aftercare.js', 'js/i18n-help.js', 'js/i18n-invoice.js', 'js/i18n-gifts.js', 'js/common.js']) {
  const store = { 'pod-lang': lang };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const document = { readyState: 'complete', documentElement: {}, body: null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {} };
  const window = { addEventListener() {} };
  const context = { window, document, localStorage, sessionStorage: localStorage, setTimeout() {}, clearTimeout() {}, CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } }, console };
  for (const f of files) vm.runInNewContext(read(f), context, { filename: f });
  return window;
}
const AR = load('ar');
const EN = load('en');

// ---------- The order of issue #91: flyers (A5 × 100), and a gift copy of them, 2 pieces ----------
const FLYERS = { en: 'Flyers', ar: 'فلايرز' };
const SATIN = { id: 'satin', name: { en: 'Satin white', ar: 'أبيض ساتان' } };
const A5 = { id: 'a5-100', label: { en: 'A5 × 100', ar: 'A5 × ١٠٠' } };
const FRONT = [{ name: { en: 'Front', ar: 'أمام' }, previewUrl: '/files/designs/d/front-preview.png' }];
const bought = { id: 'it-1', productName: FLYERS, color: SATIN, size: A5, sides: FRONT, kind: 'product', price: 300, gift: null };
// (As src/app.js giftShape saves a copy of 2: one quantity line × 2, and its pieces in copies too.)
const gift2 = { id: 'it-2', productName: FLYERS, color: SATIN, size: A5, sides: FRONT, kind: 'product', price: 0, gift: { message: '' }, quantities: [{ color: SATIN, size: A5, qty: 2, unitPrice: 0 }], copies: 2 };
const gift1 = { id: 'it-3', productName: { en: 'Polo Shirt', ar: 'قميص بولو' }, color: { name: { en: 'Navy', ar: 'كحلي' } }, size: { label: { en: 'L', ar: 'L' } }, sides: FRONT, kind: 'product', price: 0, gift: { message: 'Thanks' } };
const order = (items = [bought, gift2]) => ({ id: '7f1c2a54-0000-4000-8000-000000000001', key: 'Key_key-1234567890123', number: 'POD-1003', status: 'delivered', cancelled: null, items, shipment: { deliveredAt: new Date().toISOString() }, problems: [] });

// ---------- #91: "Order again" ----------
test('#91: the picker\'s words for a gift copy read as on its gift card: «A5 × ١٠٠، ٢ قطعة», never «A5 × ١٠٠×٢»', () => {
  assert.strictEqual(AR.PODAftercare.pickText(gift2), 'فلايرز، أبيض ساتان، A5 × ١٠٠، ٢ قطعة');
  assert.strictEqual(EN.PODAftercare.pickText(gift2), 'Flyers · Satin white · A5 × 100 · 2 pieces');
  // The same words as the gift card's line under the name.
  for (const W of [AR, EN]) {
    assert.ok(W.PODAftercare.pickText(gift2).endsWith(W.PODGifts.itemMore(gift2)), W.PODAftercare.pickText(gift2));
    assert.doesNotMatch(W.PODAftercare.pickText(gift2), /[0-9٠-٩]×[0-9٠-٩]/, 'no «١٠٠×٢»');
  }
  // An older copy of 2 (its quantity line × 2 beside copies: 1) counts its line, as the gift card does.
  assert.strictEqual(AR.PODAftercare.pickText({ ...gift2, copies: 1 }), 'فلايرز، أبيض ساتان، A5 × ١٠٠، ٢ قطعة');
  assert.strictEqual(EN.PODGifts.itemMore({ ...gift2, copies: 1 }), 'Satin white · A5 × 100 · 2 pieces');
  // One piece: no count. The bought item reads as before.
  assert.strictEqual(AR.PODAftercare.pickText(gift1), 'قميص بولو، كحلي، L');
  assert.strictEqual(EN.PODAftercare.pickText(gift1), 'Polo Shirt · Navy · L');
  assert.strictEqual(AR.PODAftercare.pickText(bought), 'فلايرز، أبيض ساتان، A5 × ١٠٠');
  // A plain item given as a gift keeps its pieces in copies.
  assert.strictEqual(EN.PODAftercare.pickText({ ...gift1, kind: 'blank', sides: [], copies: 3 }), 'Polo Shirt · Navy · L · 3 pieces');
  // An item ordered in several sizes (no gift) keeps its breakdown.
  const mixed = { ...bought, quantities: [{ color: SATIN, size: { label: 'S' }, qty: 2 }, { color: SATIN, size: { label: 'M' }, qty: 5 }], copies: 7 };
  assert.strictEqual(EN.PODAftercare.pickText(mixed), 'Flyers · Satin white: S×2, M×5');
  // What makes an item a gift: the server's `gift: { message }` (null on every other item).
  assert.strictEqual(EN.PODAftercare.isGift(gift2), true);
  assert.strictEqual(EN.PODAftercare.isGift(bought), false);
  assert.strictEqual(EN.PODAftercare.isGift({ ...bought, gift: undefined }), false);
  assert.strictEqual(EN.PODAftercare.isGift(null), false);
});

test('#91: the picker tags a gift «هدية», and a ticked gift says «الهدية هتتحسب بسعرها» under its line', () => {
  assert.deepStrictEqual(Array.from(EN.POD_STRINGS['gift.reorderNote']), ['The gift is charged at its price', 'الهدية هتتحسب بسعرها']);
  const pick = ORDER.slice(ORDER.indexOf('function pickHtml(o)'), ORDER.indexOf('async function reorder(itemIds)'));
  assert.ok(pick.length > 300);
  assert.match(pick, /const gift = PODGifts\.isGift\(item\);/);
  // The tag after the item's words, inside the label (tapping it ticks the box).
  assert.match(pick, /<bdi>\$\{esc\(PODAftercare\.pickText\(item\)\)\}<\/bdi>\$\{gift \? ` \$\{PODGifts\.tagHtml\(\)\}` : ''\}<\/span><\/label>/);
  // The note: only under a gift, said while it is ticked, read with its tick box and as it arrives.
  assert.match(pick, /\$\{gift \? ` aria-describedby="reo-gift-note-\$\{i\}"` : ''\}/);
  assert.match(pick, /<p class="reo-gift-note" id="reo-gift-note-\$\{i\}" data-gift-note="\$\{esc\(item\.id\)\}" aria-live="polite">\$\{picking\.has\(item\.id\) \? esc\(t\('gift\.reorderNote'\)\) : ''\}<\/p>/);
  // Ticking or unticking changes the note at once (the list is not drawn again under the finger).
  assert.match(ORDER, /const note = box\.closest\('li'\)\.querySelector\('\[data-gift-note\]'\);\n\s*if \(note\) note\.textContent = box\.checked \? t\('gift\.reorderNote'\) : '';/);
  // A gift still starts unticked, and ticking it sends its id (it is never added by "everything").
  assert.match(ORDER, /picking = new Set\(order\.items\.filter\(\(it\) => !it\.gift\)\.map\(\(it\) => it\.id\)\);/);
  // The styles: the note in line with the words, no room while empty; each line at least 44 px to tap.
  assert.match(GIFTS_CSS, /\.reo-gift-note \{[^}]*padding-inline-start: 32px;[^}]*font-size: 13px;/);
  assert.match(GIFTS_CSS, /\.reo-gift-note:empty \{ margin: 0; \}/);
  assert.match(AFTERCARE_CSS, /\.reo-pick label \{[^}]*min-height: 44px;/);
  assert.match(AFTERCARE_CSS, /\.reo-pick \.row \.btn \{ min-height: 44px; \}/);
  // Nothing in the note depends on how the order is paid.
  assert.doesNotMatch(EN.POD_STRINGS['gift.reorderNote'].join(' '), /cash|delivery|الاستلام|المندوب|كاش/i);
});

// ---------- #91: Get help's «أنهي قطعة؟» ----------
test('#91: Get help\'s item list tags a gift «هدية» and says its size and pieces once', () => {
  for (const W of [AR, EN]) {
    const ar = W.POD.lang === 'ar';
    const html = W.PODHelp.formHtml(order(), { mode: 'new', itemId: null, kind: null, note: '', photos: [] });
    const rows = html.match(/<span class="help-pick-text">[\s\S]*?<\/label>/g);
    assert.strictEqual(rows.length, 2);
    assert.doesNotMatch(rows[0], /gift-tag/, 'the bought item has no tag');
    assert.ok(rows[0].includes(ar ? '<strong>١. فلايرز</strong><span>أبيض ساتان، A5 × ١٠٠</span>' : '<strong>1. Flyers</strong><span>Satin white · A5 × 100</span>'), rows[0]);
    assert.ok(rows[1].includes(ar
      ? '<strong>٢. فلايرز <span class="gift-tag">هدية</span></strong><span>أبيض ساتان، A5 × ١٠٠، ٢ قطعة</span>'
      : '<strong>2. Flyers <span class="gift-tag">Gift</span></strong><span>Satin white · A5 × 100 · 2 pieces</span>'), rows[1]);
    assert.doesNotMatch(rows[1], /[0-9٠-٩]×[0-9٠-٩]/, 'no «١٠٠×٢»');
    assert.strictEqual((rows[1].match(ar ? /قطعة/g : /pieces/g) || []).length, 1, 'the pieces once');
    // A gift of one piece: the tag, its colour and size.
    const one = W.PODHelp.formHtml(order([bought, gift1]), { mode: 'new', itemId: null, kind: null, note: '', photos: [] }).match(/<span class="help-pick-text">[\s\S]*?<\/label>/g)[1];
    assert.ok(one.includes('<span class="gift-tag">') && one.includes(ar ? '<span>كحلي، L</span>' : '<span>Navy · L</span>'), one);
  }
  // My orders loads the help words without the gift ones: the list still shows (no tag there).
  const bare = load('en', ['js/i18n.js', 'js/i18n-aftercare.js', 'js/i18n-help.js', 'js/common.js']);
  const html = bare.PODHelp.formHtml(order(), { mode: 'new', itemId: null, kind: null, note: '', photos: [] });
  assert.match(html, /<strong>2\. Flyers<\/strong><span>Satin white · A5 × 100 · 2 pieces<\/span>/);
  // The help list greys every span under a name: the tag keeps its own colour there.
  assert.match(HELP_CSS, /\.help-pick-text span \{[^}]*color: var\(--ink-3\);/);
  assert.match(GIFTS_CSS, /\.help-pick-text \.gift-tag \{[^}]*color: #9f2f12;/);
});

// ---------- #94 and G-6: Accounts ----------
const acct = (over = {}) => {
  const it = (id, x) => ({ id, productId: 'flyers', productName: FLYERS, color: SATIN, size: A5, sides: [{}], price: 300, status: 'queued', ...x });
  const said = { at: '2026-11-29T22:00:00.000Z', by: 'Sherif', message: '', surprise: true };
  const o = (number, name, items, extras = []) => ({ id: number, number, createdAt: '2026-11-29T22:10:00.000Z', customer: { name }, subtotal: 300, discount: 0, shipping: 75, total: 375, payment: { method: 'instapay', status: 'paid', amount: 375 }, items, extras });
  return accounting.report({
    orders: [
      // A copy of 2 (one quantity line × 2, copies 2), no costs typed for flyers.
      o('POD-1003', 'Layla Hassan & Co.', [it('a'), it('g1', { price: 0, gift: said, quantities: [{ color: SATIN, size: A5, qty: 2, unitPrice: 0 }], copies: 2 })]),
      // A copy of 1 of a polo shirt with its costs kept at order time, and a keychain from stock.
      o('POD-1002', "Omar O'Neil", [it('b', { productId: 'polo', productName: { en: 'Polo Shirt', ar: 'قميص بولو' } }), it('g2', { productId: 'polo', productName: { en: 'Polo Shirt', ar: 'قميص بولو' }, price: 0, gift: said, costAtOrder: { blank: 200, print: 80, embroidery: 0, other: 0, total: 280, set: true } })], [{ id: 'ex1', name: 'Keychain', unit: 'piece', qty: 2, gift: said }]),
      // An older copy saved with a quantity line and no copies; a plain item's copy (its pieces in copies).
      o('POD-1001', 'Dina Samir', [it('c'), it('g3', { price: 0, gift: said, quantities: [{ color: SATIN, size: A5, qty: 3, unitPrice: 0 }] }), it('g4', { kind: 'blank', sides: [], price: 0, gift: said, copies: 4 })]),
    ],
    costs: { polo: { blank: 200, printFirst: 80 } }, expenses: [], settings: {}, stockMoves: [{ kind: 'use', itemId: 'ex1', cost: 12 }], ...over,
  });
};

test('#94: "Gifts given" has a gift copy\'s pieces (copies, or the sum of its quantity lines); a gift from stock keeps its own', () => {
  const r = acct();
  const by = (number, en) => r.gifts.find((g) => g.number === number && g.what.en === en);
  assert.strictEqual(r.gifts.length, 5);
  assert.strictEqual(by('POD-1003', 'Flyers').qty, 2);
  assert.strictEqual(by('POD-1002', 'Polo Shirt').qty, 1);
  assert.strictEqual(by('POD-1002', 'Keychain').qty, 2);
  assert.deepStrictEqual(r.gifts.filter((g) => g.number === 'POD-1001').map((g) => g.qty).sort(), [3, 4]);
  const csv = accounting.reportCsv(r, null, { lang: 'en' }).split('\r\n');
  const at = csv.findIndex((l) => l.startsWith('Gifts given (order),'));
  const rows = csv.slice(at + 1, csv.indexOf('', at));
  assert.ok(rows.includes('POD-1003,2026-11-30,Layla Hassan & Co.,Flyers,2,0,Cost not recorded yet'), rows.join('\n'));
  assert.ok(rows.includes("POD-1002,2026-11-30,Omar O'Neil,Polo Shirt,1,280,"), rows.join('\n'));
  assert.ok(rows.includes("POD-1002,2026-11-30,Omar O'Neil,Keychain,2,12,"), rows.join('\n'));
  for (const l of rows) assert.match(l.split(',')[4], /^[1-9]\d*$/, `a quantity on every row: ${l}`);
  // The totals and the orders' rows are as before (a gift is no item sold).
  assert.strictEqual(r.totals.giftCount, 5);
  assert.strictEqual(r.totals.gifts, 292);
  assert.strictEqual(r.totals.items, 3);
});

test('G-6: a gift copy with nothing recorded for its cost is flagged; a recorded cost (typed, kept, from stock, a printing house, corrected) is not', () => {
  const r = acct();
  const flag = (number, en) => r.gifts.filter((g) => g.number === number && g.what.en === en).map((g) => Boolean(g.noCost));
  assert.deepStrictEqual(flag('POD-1003', 'Flyers'), [true]);
  assert.deepStrictEqual(flag('POD-1002', 'Polo Shirt'), [false], 'its costs kept at order time');
  assert.deepStrictEqual(flag('POD-1002', 'Keychain'), [false], 'a gift from stock: what its stock cost');
  assert.strictEqual(r.gifts.find((g) => g.number === 'POD-1003').cost, 0, 'the number in the books stays 0');
  assert.ok(!('noCost' in r.gifts.find((g) => g.what.en === 'Polo Shirt')), 'no field when the cost is recorded');
  // Costs typed for the product, its materials taken from stock, a printing house's charge, or a corrected cost: recorded.
  assert.deepStrictEqual(acct({ costs: { flyers: { blank: 10, printFirst: 5 } } }).gifts.filter((g) => g.noCost), []);
  const some = (over) => acct(over).gifts.find((g) => g.number === 'POD-1003');
  assert.deepStrictEqual([some({ stockMoves: [{ kind: 'use', itemId: 'g1', cost: 30 }] }).cost, Boolean(some({ stockMoves: [{ kind: 'use', itemId: 'g1', cost: 30 }] }).noCost)], [30, false]);
  assert.deepStrictEqual([some({ jobCharges: [{ itemId: 'g1', amount: 45, priced: true }] }).cost, Boolean(some({ jobCharges: [{ itemId: 'g1', amount: 45, priced: true }] }).noCost)], [45, false]);
  // The file: the Cost cell stays the number (the column adds up to "Gifts given" below); a Note cell says it.
  for (const [lang, head, note] of [['en', 'Gifts given (order),Date,Customer,Gift,Quantity,Cost,Note', 'Cost not recorded yet'], ['ar', 'الهدايا اللي اتبعتت (الطلب),التاريخ,العميل,الهدية,الكمية,التكلفة,ملاحظة', 'التكلفة لسه مش متسجلة']]) {
    const csv = accounting.reportCsv(r, null, { lang }).split('\r\n');
    const at = csv.indexOf(head);
    assert.ok(at > 0, `${lang}: ${csv.join('\n')}`);
    const rows = csv.slice(at + 1, csv.indexOf('', at)).map((l) => l.split(','));
    assert.strictEqual(rows.length, 5);
    for (const c of rows) assert.strictEqual(c.length, 7, 'every row as wide as the titles');
    assert.deepStrictEqual(rows.filter((c) => c[6]).map((c) => [c[0], c[5], c[6]]).sort(), [['POD-1001', '0', note], ['POD-1001', '0', note], ['POD-1003', '0', note]]);
    assert.strictEqual(rows.reduce((n, c) => n + Number(c[5]), 0), r.totals.gifts, 'the Cost column adds up to the total');
    assert.doesNotMatch(note, /محل|صاحب الموقع|owner|VAT|ضريبة/i);
  }
  // No gift without a cost: the section is as it was (no Note column).
  const all = acct({ costs: { polo: { blank: 200, printFirst: 80 }, flyers: { blank: 10, printFirst: 5 } } });
  const csv = accounting.reportCsv(all, null, { lang: 'en' }).split('\r\n');
  assert.ok(csv.includes('Gifts given (order),Date,Customer,Gift,Quantity,Cost'), csv.join('\n'));
  assert.ok(!csv.some((l) => /Cost not recorded yet|,Note$/.test(l)));
});

test('G-6: Accounts\' «الهدايا اللي اتبعتت» says «التكلفة لسه مش متسجلة» instead of «٠ ج.م.», on a phone and a computer', () => {
  const W = load('en', ['js/i18n.js', 'js/i18n-admin-accounts.js']);
  assert.deepStrictEqual(Array.from(W.POD_STRINGS['acc.giftNoCost']), ['Cost not recorded yet', 'التكلفة لسه مش متسجلة']);
  assert.match(ACCOUNTS_JS, /const giftCost = \(g, tag\) => \(g\.noCost \? `<span class="muted small" data-gift-nocost>\$\{esc\(t\('acc\.giftNoCost'\)\)\}<\/span>` : /);
  const box = ACCOUNTS_JS.slice(ACCOUNTS_JS.indexOf('const giftsBox = '), ACCOUNTS_JS.indexOf('return `<div class="acc-kwrap">'));
  assert.strictEqual((box.match(/giftCost\(g/g) || []).length, 2, 'the phone rows and the table');
  assert.doesNotMatch(box, /money\(g\.cost\)/, 'never the bare amount');
});

// ---------- G-8: the invoice ----------
/** invoice.js run for an order with the site's own POD (in `W`'s language); the invoice's HTML. */
async function invoiceHtml(W, ord) {
  const POD = Object.create(W.POD);
  POD.api = async () => ord;
  const el = () => ({ innerHTML: '', hidden: false, href: '', addEventListener() {} });
  const els = { content: el(), 'inv-actions': el(), 'inv-back': el(), 'inv-print': el() };
  const document = { title: '', getElementById: (id) => els[id], querySelector: () => ({}), createElement: () => ({}), head: { appendChild() {} }, addEventListener() {} };
  vm.runInNewContext(INVOICE_JS, { POD, document, location: { search: `?id=${ord.id}&k=${ord.key}` }, URLSearchParams, window: W }, { filename: 'invoice.js' });
  await new Promise((r) => setImmediate(r));
  return els.content.innerHTML;
}

test('G-8: the invoice says a plain extra\'s quantity once: in the quantity column, or after its name where a phone hides that column; «× 1» is one piece', async () => {
  const ord = {
    ...order([{ ...bought, copies: 1, unitPrice: 300 }]), createdAt: '2026-11-25T10:00:00.000Z', customer: { name: 'Laila Mostafa', city: 'Maadi', governorate: { en: 'Cairo', ar: 'القاهرة' } },
    extras: [{ id: 'ex-1', name: 'سلسلة مفاتيح خشب', unit: 'piece', qty: 1, message: '' }, { id: 'ex-2', name: { en: 'Ribbon', ar: 'شريطة' }, unit: 'meter', qty: 2, message: '' }],
    gifts: { count: 2, messages: [] }, subtotal: 300, discount: 0, coupon: null, shipping: 75, delivery: { speed: 'standard', fee: 0 }, total: 375, payment: { method: 'instapay', status: 'paid', amount: 375 },
  };
  for (const W of [AR, EN]) {
    const ar = W.POD.lang === 'ar';
    const rows = (await invoiceHtml(W, ord)).split('<tr').slice(1).filter((r) => /data-inv-gift-extra/.test(r));
    assert.strictEqual(rows.length, 2);
    // The name, then «× 1» as one piece of its own (a space before it, so it moves to the next row whole).
    assert.ok(rows[0].includes(`<div class="prod">${ar ? 'هدية من إبداع' : 'Gift from ebda3'}: <bdi>سلسلة مفاتيح خشب</bdi> <span class="inv-gift-x">× ${ar ? '١' : '1'}</span></div>`), rows[0]);
    assert.ok(rows[1].includes(`<bdi>${ar ? 'شريطة' : 'Ribbon'}</bdi> <span class="inv-gift-x">× ${ar ? 'مترين' : '2 metres'}</span></div>`), rows[1]);
    // The quantity column (hidden on a phone) carries the same quantity.
    assert.ok(rows[0].includes(`<td class="num opt">${ar ? '١' : '1'}</td>`), rows[0]);
    assert.ok(rows[1].includes(`<td class="num opt">${ar ? 'مترين' : '2 metres'}</td>`), rows[1]);
    assert.strictEqual((rows[0].match(/×/g) || []).length, 1);
  }
  // «× 1» shows only where the quantity column is hidden (the invoice's own phone rule), and never breaks in two.
  assert.match(GIFTS_CSS, /\.inv-gift-x \{ display: none; white-space: nowrap; \}\n@media screen and \(max-width: 560px\) \{\n {2}\.inv-gift-x \{ display: inline; \}\n\}/);
  assert.match(INVOICE, /@media screen and \(max-width: 560px\) \{\n\s*\.inv-table \.opt \{ display: none; \}/, 'the same width as the column\'s own rule');
  // Names typed by Management are escaped.
  const evil = EN.PODGifts.invoiceExtraName({ name: '<img src=x onerror=alert(1)>', unit: 'piece', qty: 2 });
  assert.doesNotMatch(evil, /<img/);
  assert.ok(evil.includes('<bdi>&lt;img src=x onerror=alert(1)&gt;</bdi> <span class="inv-gift-x">× 2</span>'), evil);
});
