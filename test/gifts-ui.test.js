'use strict';

// Gifts from ebda3 on the customer's side (owner's design, 29 Nov: canvas screens "3a. The customer: a surprise after
// delivery" and "3b. The invoice line"): the order page's «هدية من إبداع» card near the top (Management's messages in
// quotes, each once; each gift with «مجانًا»), the «هدية» tag and «مجانًا» in the items list, and the invoice's lines
// «هدية من إبداع: …» with «مجانًا». The totals never change. Static checks on the files and words, and the shared
// helpers (js/i18n-gifts.js) and the invoice run with the site's own POD in both languages.
// The browser test is test/e2e/gifts-customer.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const GIFTS_JS = read('js/i18n-gifts.js');
const ORDER = read('order.html');
const INVOICE = read('invoice.html');
const INVOICE_JS = read('js/invoice.js');
const ACCOUNT_JS = read('js/account.js');
const CSS = read('css/gifts.css');

/** The order page's scripts with a stand-in for the browser: the real POD, PODAftercare, PODGifts. */
function load(lang) {
  const store = { 'pod-lang': lang };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const document = { readyState: 'complete', documentElement: {}, body: null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {} };
  const window = { addEventListener() {} };
  const context = { window, document, localStorage, sessionStorage: localStorage, setTimeout() {}, clearTimeout() {}, CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } }, console };
  for (const f of ['js/i18n.js', 'js/i18n-aftercare.js', 'js/i18n-help.js', 'js/i18n-invoice.js', 'js/i18n-gifts.js', 'js/common.js']) vm.runInNewContext(read(f), context, { filename: f });
  return window;
}
const AR = load('ar');
const EN = load('en');
const S = EN.POD_STRINGS;
// (The words this file adds; the dashboard's own gift words live in js/i18n.js. 'gift.tag' is in both, the same.)
const GIFT_KEYS = [...GIFTS_JS.matchAll(/^ {4}'(gift\.[\w.]+)':/gm)].map((m) => m[1]);
const plain = (x) => JSON.parse(JSON.stringify(x));

// ---------- An order as GET /api/orders/:id gives it (the fields the gift parts read) ----------
const item = (id, extra = {}) => ({
  id, productName: { en: 'Mug', ar: 'مج' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: '11 oz', ar: '١١ أونصة' } },
  sides: [{ name: { en: 'Front', ar: 'أمام' }, previewUrl: `/files/designs/${id}/front-preview.png` }], copies: 1, kind: 'product', price: 250, unitPrice: 250, gift: null, ...extra,
});
const EVIL = '<img src=x onerror=alert(1)>';
function order(over = {}) {
  return {
    id: '7f1c2a54-0000-4000-8000-000000000001', key: 'Key_key-1234567890123', number: 'POD-1016', status: 'delivered', cancelled: null, createdAt: '2026-11-25T10:00:00.000Z',
    customer: { name: 'Mona Ali', city: 'Nasr City', governorate: { en: 'Cairo', ar: 'القاهرة' } },
    items: [item('it-1'), item('it-2', { productName: { en: 'Coaster', ar: 'قاعدة كوباية' }, price: 0, unitPrice: 0, gift: { message: 'Thank you for your 5th order!' } })],
    extras: [{ id: 'ex-1', name: 'Sticker pack', unit: 'piece', qty: 2, message: 'Thank you for your 5th order!' }],
    gifts: { count: 2, messages: ['Thank you for your 5th order!'] },
    subtotal: 250, discount: 0, coupon: null, shipping: 75, delivery: { speed: 'standard', fee: 0 }, total: 325,
    payment: { method: 'instapay', status: 'paid', amount: 325 }, shipment: { courier: 'Aramex', deliveredAt: '2026-11-28T10:00:00.000Z' }, ...over,
  };
}

// ---------- Words ----------
test('every new word is in English and Egyptian Arabic, with the same placeholders', () => {
  assert.ok(GIFT_KEYS.length >= 38, `${GIFT_KEYS.length} words`);
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of GIFT_KEYS) {
    const [en, ar] = S[k];
    assert.ok(en && ar, k);
    assert.doesNotMatch(en, /[؀-ۿ]/, `${k}: English has no Arabic`);
    if (k !== 'gift.quote') assert.match(ar, /[؀-ۿ]/, `${k}: Arabic`);
    assert.strictEqual(holes(en), holes(ar), `${k}: the same placeholders`);
  }
});

test("the words follow the site's rules: never «محل», no «·» next to digits, nothing about VAT or cash on delivery", () => {
  const NUM = /[0-9٠-٩]\s*·|·\s*[0-9٠-٩]|\{\w+\}\s*·|·\s*\{\w+\}/;
  const FORMAL = /هل تريد|سيتم|تعذّر|تعذر|يمكنك|لم يتم|لا يوجد|لا توجد|جارٍ|جاري |الآن|حاليًا|يتجاوز|سيظهر/;
  for (const k of GIFT_KEYS) {
    const [en, ar] = S[k];
    assert.doesNotMatch(ar, /محل(?!ي)|صاحب الموقع/, k);
    assert.doesNotMatch(ar, NUM, `${k}: no «·» next to a number in Arabic`);
    assert.doesNotMatch(ar, /·/, `${k}: no «·» at all in the Arabic gift words`);
    assert.doesNotMatch(ar, FORMAL, `${k}: Egyptian Arabic, not formal`);
    assert.doesNotMatch(`${en} ${ar}`, /\bVAT\b|tax|ضريبة|القيمة المضافة/i, k);
    assert.doesNotMatch(`${en} ${ar}`, /cash|on delivery|كاش|عند الاستلام|الدفع عند/i, `${k}: nothing that depends on cash on delivery`);
  }
});

test('the approved words (canvas screens 3a and 3b), and a word for every unit the dashboard has, in all four counts', () => {
  const want = {
    'gift.title': ['A gift from ebda3', 'هدية من إبداع'],
    'gift.tag': ['Gift', 'هدية'],
    'gift.free': ['Free', 'مجانًا'],
    'gift.invoiceLine': ['Gift from ebda3: {name}', 'هدية من إبداع: {name}'],
    'gift.invoiceExtra': ['Gift from ebda3: {name} × {qty}', 'هدية من إبداع: {name} × {qty}'],
  };
  for (const [k, v] of Object.entries(want)) assert.deepStrictEqual(Array.from(S[k]), v, k);
  // Loaded after js/i18n.js: the dashboard's «هدية» is the same word.
  const shell = {};
  vm.runInNewContext(read('js/i18n.js'), { window: shell });
  if (shell.POD_STRINGS['gift.tag']) assert.deepStrictEqual(Array.from(shell.POD_STRINGS['gift.tag']), want['gift.tag']);
  const FIN = read('js/i18n-admin-finance.js');
  const dashboard = [...FIN.matchAll(/'fin\.unit\.(\w+)':/g)].map((m) => m[1]);
  assert.ok(dashboard.length >= 8, dashboard.join());
  assert.deepStrictEqual(plain(EN.PODGifts.UNITS).sort(), dashboard.slice().sort(), 'the same units as Finance → Materials');
  for (const u of dashboard) for (const f of ['one', 'two', 'few', 'many']) assert.ok(S[`gift.unit.${u}.${f}`], `gift.unit.${u}.${f}`);
});

// ---------- The pages load them ----------
test('the order page and the invoice load the words before common.js (after their own words), and the styles', () => {
  for (const [name, html, after] of [['order.html', ORDER, 'i18n-help.js'], ['invoice.html', INVOICE, 'i18n-invoice.js']]) {
    const at = (f) => html.indexOf(`<script src="/js/${f}"></script>`);
    assert.ok(at('i18n-gifts.js') > at(after) && at(after) > 0, `${name}: after ${after}`);
    assert.ok(at('i18n-gifts.js') < at('common.js'), `${name}: before common.js`);
    assert.match(html, /<link rel="stylesheet" href="\/css\/gifts\.css">/, name);
  }
  // The file only registers words and helpers when it loads (nothing about the page yet), and needs no POD then.
  assert.doesNotMatch(GIFTS_JS, /document\.|addEventListener/);
  assert.doesNotThrow(() => vm.runInNewContext(GIFTS_JS, { window: {} }));
  // No emoji: inline stroke icons.
  assert.doesNotMatch(GIFTS_JS, /\p{Extended_Pictographic}/u);
  assert.match(GIFTS_JS, /fill="none" stroke="currentColor"/);
});

// ---------- What the customer may see ----------
test('the visible gifts: items with `gift`, the extras; the messages each once, trimmed, empty ones left out', () => {
  const G = EN.PODGifts;
  const o = order();
  assert.strictEqual(G.isGift(o.items[0]), false);
  assert.strictEqual(G.isGift(o.items[1]), true);
  assert.strictEqual(G.isGift(item('x', { gift: { message: '' } })), true, 'a gift with no message');
  assert.deepStrictEqual(plain(G.visible(o)).items.map((x) => x.id), ['it-2']);
  assert.deepStrictEqual(plain(G.visible(o)).extras.map((x) => x.id), ['ex-1']);
  assert.strictEqual(G.has(o), true);
  assert.strictEqual(G.has(order({ items: [item('a')], extras: [], gifts: null })), false);
  assert.strictEqual(G.has({ items: [item('a')] }), false, 'an older order without the fields');
  assert.deepStrictEqual(plain(G.messages(o)), ['Thank you for your 5th order!']);
  assert.deepStrictEqual(plain(G.messages(order({ gifts: { count: 2, messages: [' Hi '] }, extras: [{ id: 'e', name: 'Card', unit: 'piece', qty: 1, message: '' }], items: [item('g', { gift: { message: 'Hi' } })] }))), ['Hi']);
  // A copy of 2 carries one quantity line × 2 and no copies.
  assert.strictEqual(G.pieces(item('g', { copies: 1, quantities: [{ color: {}, size: {}, qty: 2 }] })), 2);
  assert.strictEqual(G.pieces(item('g', { copies: 3 })), 3);
});

test('an extra\'s quantity in its unit, counted 1, 2, 3–10 and 11+ in Arabic; pieces as a plain count on the invoice', () => {
  const x = (unit, qty) => ({ name: 'X', unit, qty });
  assert.strictEqual(AR.PODGifts.qtyText(x('piece', 1)), 'قطعة واحدة');
  assert.strictEqual(AR.PODGifts.qtyText(x('piece', 2)), 'قطعتين');
  assert.strictEqual(AR.PODGifts.qtyText(x('piece', 3)), '٣ قطع');
  assert.strictEqual(AR.PODGifts.qtyText(x('piece', 12)), '١٢ قطعة');
  assert.strictEqual(AR.PODGifts.qtyText(x('meter', 2)), 'مترين');
  assert.strictEqual(AR.PODGifts.qtyText(x('meter', 1.5)), '١٫٥ متر');
  assert.strictEqual(EN.PODGifts.qtyText(x('piece', 1)), '1 piece');
  assert.strictEqual(EN.PODGifts.qtyText(x('sheet', 4)), '4 sheets');
  assert.strictEqual(EN.PODGifts.qtyText(x('bogus', 4)), '4', 'an unknown unit: the number alone');
  assert.strictEqual(AR.PODGifts.invoiceQty(x('piece', 2)), '٢');
  assert.strictEqual(AR.PODGifts.invoiceQty(x('meter', 2)), 'مترين');
  assert.strictEqual(EN.PODGifts.invoiceQty(x('kg', 3)), '3 kilos');
});

// ---------- The order page's card (both languages; every server text escaped) ----------
test('the card: the gift icon and «هدية من إبداع», the message in quotes once, each gift with its picture or icon and «مجانًا»', () => {
  for (const W of [AR, EN]) {
    const { t, esc } = W.POD;
    const ar = W.POD.lang === 'ar';
    const html = W.PODGifts.cardHtml(order());
    assert.match(html, /<section class="card gift-card" aria-labelledby="gift-h" data-gift-card>/);
    // (Two gifts: the heading in the plural. QA #328.)
    assert.ok(html.includes(`<h2 id="gift-h"><span class="gift-ico"><svg `) && html.includes(`<span>${esc(t('gift.titleMany'))}</span></h2>`));
    assert.strictEqual((html.match(/class="gift-msg"/g) || []).length, 1, 'the same message once');
    assert.ok(html.includes(ar ? '«<bdi>Thank you for your 5th order!</bdi>»' : '“<bdi>Thank you for your 5th order!</bdi>”'));
    assert.strictEqual((html.match(/<li class="gift-row">/g) || []).length, 2);
    assert.strictEqual((html.match(/class="gift-free"/g) || []).length, 2, '«مجانًا» on each gift');
    assert.ok(html.includes(`<span class="gift-free">${esc(t('gift.free'))}</span>`));
    // The item: its side's picture, name, colour and size (the page's separator); the extra: an icon and its count.
    assert.match(html, /<img class="gift-pic" src="\/files\/designs\/it-2\/front-preview\.png" alt="" loading="lazy">/);
    assert.ok(html.includes(ar ? '<strong>قاعدة كوباية</strong><span class="gift-row-more">أبيض، ١١ أونصة</span>' : '<strong>Coaster</strong><span class="gift-row-more">White · 11 oz</span>'), html);
    assert.match(html, /<span class="gift-pic gift-pic-ico"><svg [^>]*aria-hidden="true">/);
    assert.ok(html.includes(ar ? '<strong>Sticker pack</strong><span class="gift-row-more">قطعتين</span>' : '<strong>Sticker pack</strong><span class="gift-row-more">2 pieces</span>'), html);
    if (ar) assert.doesNotMatch(html.replace(/<[^>]+>/g, ''), /·/, 'no «·» in the Arabic card');
    // No amount on it: the totals are the order's.
    assert.doesNotMatch(html, /EGP|ج\.م|٠/);
  }
});

test('the heading follows the count: one gift «هدية من إبداع», two or more «هدايا من إبداع» (QA #328)', () => {
  assert.deepStrictEqual(Array.from(S['gift.titleMany']), ['Gifts from ebda3', 'هدايا من إبداع']);
  for (const W of [AR, EN]) {
    const ar = W.POD.lang === 'ar';
    const head = (html) => (html.match(/<h2 id="gift-h">.*?<span>([^<]*)<\/span><\/h2>/) || [])[1];
    const one = ar ? 'هدية من إبداع' : 'A gift from ebda3';
    const many = ar ? 'هدايا من إبداع' : 'Gifts from ebda3';
    assert.strictEqual(head(W.PODGifts.cardHtml(order({ extras: [] }))), one, 'one gift item');
    assert.strictEqual(head(W.PODGifts.cardHtml(order({ items: [item('it-1')] }))), one, 'one extra (of 2 pieces): still one gift');
    assert.strictEqual(head(W.PODGifts.cardHtml(order())), many, 'an item and an extra');
    assert.strictEqual(head(W.PODGifts.cardHtml(order({ extras: [], items: [item('a', { gift: { message: '' } }), item('b', { gift: { message: '' } })] }))), many, 'two items');
  }
});

test('the card escapes Management\'s messages and names; nothing to show, or a cancelled order: no card', () => {
  for (const W of [AR, EN]) {
    const G = W.PODGifts;
    const html = G.cardHtml(order({
      gifts: { count: 2, messages: [EVIL, 'line 1\nline 2'] },
      items: [item('a'), item('b', { productName: EVIL, sides: [{ previewUrl: '"><script>' }], gift: { message: EVIL } })],
      extras: [{ id: 'e', name: { en: EVIL, ar: EVIL }, unit: 'meter', qty: 2, message: '' }],
    }));
    assert.doesNotMatch(html, /<img src=x|<script>/, 'escaped');
    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
    assert.strictEqual((html.match(/class="gift-msg"/g) || []).length, 2, 'each message once');
    assert.strictEqual(G.cardHtml(order({ items: [item('a')], extras: [], gifts: null })), '');
    assert.strictEqual(G.cardHtml(order({ cancelled: { at: '2026-11-26T10:00:00Z' } })), '');
    assert.strictEqual(G.cardHtml(null), '');
    // An item without a picture: the icon.
    assert.match(G.cardHtml(order({ extras: [], items: [item('c', { sides: [], gift: { message: '' } })] })), /<span class="gift-pic gift-pic-ico">/);
  }
  // No raw server text in the shared HTML: each `${…}` of an item, extra or message goes through esc (a unit only
  // names one of the words, after UNITS.includes).
  const raw = GIFTS_JS.match(/\$\{(?:it|x|item|o|m|url|name|more)(?:\.[\w.]+)?\}/g) || [];
  assert.deepStrictEqual(raw, ['${x.unit}']);
  assert.match(GIFTS_JS, /UNITS\.includes\(x\.unit\) \? P\.plural\(`gift\.unit\.\$\{x\.unit\}`, n\)/);
  // The Arabic quotes are «…», the English ones “…”.
  assert.deepStrictEqual(Array.from(S['gift.quote']), ['“{text}”', '«{text}»']);
});

// ---------- The order page ----------
test('the order page: the card above the items (before the tracking), «هدية» next to a gift\'s name, «مجانًا» as its price', () => {
  const script = ORDER.match(/<script>\n {4}\(async \(\) => \{[\s\S]*?\n {4}\}\)\(\);\n {2}<\/script>/);
  assert.ok(script, 'the page script');
  assert.doesNotThrow(() => new vm.Script(script[0].replace(/^<script>|<\/script>$/g, ''), { filename: 'order.html' }), 'it parses');
  assert.match(ORDER, /<\/div>\n {10}\$\{PODGifts\.cardHtml\(o\)\}\n {10}(?:\$\{PODHelp\.againHtml\(o\)\}\n {10})?\$\{timelineHtml\(o\)\}/);
  assert.ok(ORDER.indexOf('${PODGifts.cardHtml(o)}') < ORDER.indexOf('<div class="card order-items"'), 'above the items');
  assert.match(ORDER, /const gift = PODGifts\.isGift\(item\);/);
  assert.match(ORDER, /<h3>\$\{POD\.num\(i \+ 1\)\}\. \$\{esc\(tr\(item\.productName\)\)\}\$\{gift \? ` \$\{PODGifts\.tagHtml\(\)\}` : ''\}<\/h3>/);
  assert.match(ORDER, /<div class="price">\$\{money\$ && gift \? PODGifts\.freeHtml\(\) : money\$ \? /);
  // The totals are the server's, as before (nothing about gifts in the summary).
  const summary = ORDER.slice(ORDER.indexOf('<div class="card summary"'), ORDER.indexOf('${!team && !o.cancelled ? guaranteeHtml(o)'));
  assert.ok(summary.length > 200);
  assert.doesNotMatch(summary, /gift/i);
  assert.match(summary, /money\(o\.subtotal\)[\s\S]*money\(o\.total\)/);
  assert.strictEqual(EN.PODGifts.tagHtml(), '<span class="gift-tag">Gift</span>');
  assert.strictEqual(AR.PODGifts.freeHtml(), '<span class="gift-free">مجانًا</span>');
});

// ---------- The invoice ----------
/** invoice.js run for an order with the site's own POD (in `W`'s language); the invoice's HTML. */
async function invoiceHtml(W, ord, { gifts = true } = {}) {
  const POD = Object.create(W.POD);
  POD.api = async () => ord;
  const el = () => ({ innerHTML: '', hidden: false, href: '', addEventListener() {} });
  const els = { content: el(), 'inv-actions': el(), 'inv-back': el(), 'inv-print': el() };
  const document = { title: '', getElementById: (id) => els[id], querySelector: () => ({}), createElement: () => ({}), head: { appendChild() {} }, addEventListener() {} };
  const window = gifts ? W : { print() {} };
  vm.runInNewContext(INVOICE_JS, { POD, document, location: { search: `?id=${ord.id}&k=${ord.key}` }, URLSearchParams, window }, { filename: 'invoice.js' });
  await new Promise((r) => setImmediate(r));
  return els.content.innerHTML;
}
const totals = (html) => html.slice(html.indexOf('<div class="inv-totals">'), html.indexOf('<p class="inv-thanks">'));

test('the invoice: «هدية من إبداع: <name>» for a gift item and «… × <qty>» for an extra, «مجانًا» as their amount; the totals unchanged', async () => {
  for (const W of [AR, EN]) {
    const { t, esc, money } = W.POD;
    const ar = W.POD.lang === 'ar';
    const html = await invoiceHtml(W, order({ extras: [{ id: 'ex-1', name: 'Sticker pack', unit: 'piece', qty: 2, message: '' }, { id: 'ex-2', name: { en: 'Ribbon', ar: 'شريطة' }, unit: 'meter', qty: 2, message: '' }] }));
    const rows = html.split('<tr').slice(1);
    const gifts = rows.filter((r) => /inv-gift/.test(r));
    assert.strictEqual(gifts.length, 3, 'the gift item and the two extras');
    assert.ok(gifts[0].includes(ar ? 'هدية من إبداع: <bdi>قاعدة كوباية</bdi>' : 'Gift from ebda3: <bdi>Coaster</bdi>'), gifts[0]);
    // («× <qty>» is a piece of its own: shown where a phone hides the quantity column. test/gifts-lists.test.js.)
    assert.ok(gifts[1].includes(ar ? 'هدية من إبداع: <bdi>Sticker pack</bdi> <span class="inv-gift-x">× ٢</span>' : 'Gift from ebda3: <bdi>Sticker pack</bdi> <span class="inv-gift-x">× 2</span>'), gifts[1]);
    assert.ok(gifts[2].includes(ar ? 'هدية من إبداع: <bdi>شريطة</bdi> <span class="inv-gift-x">× مترين</span>' : 'Gift from ebda3: <bdi>Ribbon</bdi> <span class="inv-gift-x">× 2 metres</span>'), gifts[2]);
    for (const r of gifts) {
      assert.ok(r.includes(`<td class="num"><span class="gift-free">${esc(t('gift.free'))}</span></td>`), r);
      assert.ok(!r.includes(esc(money(0))), `no zero amount: ${r}`);
    }
    // Numbered on from the items: 1, 2 (the gift item), 3, 4 (the extras).
    assert.deepStrictEqual(rows.map((r) => (r.match(/<td class="n">([^<]*)<\/td>/) || [])[1]).filter(Boolean), ['1', '2', '3', '4'].map((n) => W.POD.num(Number(n))));
    // The paid item keeps its price; the totals are the same as without any gift.
    assert.ok(rows[1].includes(esc(money(250))));
    const none = await invoiceHtml(W, order({ items: [order().items[0]], extras: [], gifts: null }));
    assert.strictEqual(totals(html), totals(none));
    assert.ok(totals(html).includes(esc(money(325))));
    if (ar) assert.doesNotMatch(gifts.join('').replace(/<[^>]+>/g, ''), /·/);
  }
});

test('the invoice: a gift with several pieces counts them (no price each); names escaped; without js/i18n-gifts.js it still shows', async () => {
  const ord = order({
    items: [item('it-1'), item('g', { productName: { en: EVIL, ar: EVIL }, copies: 1, quantities: [{ color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: '11 oz' }, qty: 2, unitPrice: 0 }], price: 0, unitPrice: 0, gift: { message: '' } })],
    extras: [{ id: 'e', name: EVIL, unit: 'piece', qty: 1, message: '' }],
  });
  for (const W of [AR, EN]) {
    const html = await invoiceHtml(W, ord);
    assert.doesNotMatch(html, /<img src=x/);
    const g = html.split('<tr').slice(1).find((r) => /data-inv-gift>/.test(r));
    assert.ok(g.includes(W.POD.lang === 'ar' ? 'قطعتين' : '2 pieces'), g);
    assert.doesNotMatch(g, /each|سعر القطعة/);
  }
  // (Other tests run invoice.js without the gift words: it shows the order as before.)
  const bare = await invoiceHtml(EN, order({ extras: [] }), { gifts: false });
  assert.match(bare, /<table class="inv-table">/);
  assert.doesNotMatch(bare, /inv-gift/);
});

// ---------- Styles, and My orders ----------
test('the styles follow the design: a soft accent card (#fff7f4, #f5b8a6 border, 16 px corners), «مجانًا» in green', () => {
  assert.match(CSS, /\.gift-card \{[^}]*background: #fff7f4;[^}]*border: 1\.5px solid #f5b8a6;[^}]*border-radius: 16px;/);
  assert.match(CSS, /\.gift-free \{[^}]*color: #1e6b3a;/);
  assert.match(CSS, /\.gift-tag \{[^}]*border-radius: 999px;/);
  assert.match(CSS, /\.inv-table tr\.inv-gift td \{ background: #fff7f4; \}/);
});

test('My orders: a gift item is just another item on the card (its picture and name); «اطلب تاني» starts with it unticked', () => {
  assert.match(ACCOUNT_JS, /const pics = o\.items\.map\(\(i\) => i\.sides && i\.sides\[0\] && i\.sides\[0\]\.previewUrl\)\.filter\(Boolean\);/);
  // (Only "Order again" knows gifts: ordering one again means buying it, so it is picked by hand.)
  // (Its list tags the gift and says it is charged once ticked, as the order page's list does: QA #91. Nowhere else.)
  const lines = ACCOUNT_JS.split('\n');
  const from = lines.findIndex((l) => /function pickHtml\(o\)/.test(l));
  const to = lines.findIndex((l, i) => i > from && /function reorderNotice\(id\)/.test(l));
  const outside = lines.filter((l, i) => /gift/i.test(l) && !/^\s*\/\//.test(l) && !(i > from && i < to));
  assert.strictEqual(outside.length, 4, outside.join('\n'));
  assert.match(ACCOUNT_JS, /\$\{gift \? ` \$\{PODGifts\.tagHtml\(\)\}` : ''\}/);
  assert.match(ACCOUNT_JS, /if \(note\) note\.textContent = box\.checked \? t\('gift\.reorderNote'\) : '';/);
  assert.match(ACCOUNT_JS, /pick: new Set\(o\.items\.filter\(\(it\) => !it\.gift\)/);
});
