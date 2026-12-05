'use strict';

// «أضف هدية» / "Add a gift" (public/js/admin-gifts.js; Gifts release 1, owner's design of 29 Nov 2026, screen "1b"):
// the pure helpers the dialog uses (which items a copy can be made of and which orders are too late, as the server
// decides; the giftable materials; quantities typed in any digits, whole pieces 1 to 20 or up to 3 decimals; the message
// as the server keeps it; the form checked into the body the server takes; the cost line's question), the dialog's
// HTML (everything a customer or a team member typed is escaped; release 2 greyed; the order number as the dashboard
// writes it), the materials form's «ينفع هدية», and the words (public/js/i18n-admin-gifts.js): both languages, the same
// {placeholders}, Egyptian Arabic, «الإدارة» / "Management", never «محل», no "·" in Arabic.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const SRC = read('js/admin-gifts.js');
const sandbox = { window: {}, URLSearchParams, Intl };
vm.runInNewContext(SRC, sandbox);
const M = sandbox.window.AdminGifts;
// (Objects made inside the vm have its own prototypes: compared as plain JSON.)
const plain = (x) => JSON.parse(JSON.stringify(x));
const H = Object.fromEntries(Object.entries(M.helpers).map(([k, fn]) => [k, typeof fn !== 'function' ? plain(fn) : (...a) => { const r = fn(...a); return r && typeof r === 'object' ? plain(r) : r; }]));

const WORDS = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-gifts.js'), { window });
  return plain(window.POD_STRINGS);
})();
/** Every text the admin page loads (i18n.js and the i18n-*.js files), as the page has them. */
const ALL = (() => {
  const window = {};
  window.window = window;
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } };
  vm.runInNewContext(read('js/i18n.js'), ctx);
  for (const f of fs.readdirSync(path.join(__dirname, '../public/js')).filter((x) => /^i18n-.*\.js$/.test(x))) vm.runInNewContext(read(`js/${f}`), ctx);
  return window.POD_STRINGS;
})();
/** A stand-in for POD (common.js) in one language: the real words, the same filling, escaping and digits. */
function fakePod(lang) {
  const ar = (s) => String(s).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)));
  const num = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 1 }).format(n);
  const t = (k, p) => {
    const pair = ALL[k];
    if (!pair) return k;
    const s = lang === 'ar' ? pair[1] : pair[0];
    return p ? s.replace(/\{(\w+)\}/g, (_, n) => (p[n] ?? '')) : s;
  };
  return {
    lang,
    t,
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    tr: (v) => (v && typeof v === 'object' ? (lang === 'ar' && v.ar ? v.ar : v[lang] || v.en || '') : v == null ? '' : String(v)),
    num,
    pluralForm: (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'),
    orderNo: (n) => { const x = String(n == null ? '' : n).replace(/^POD-/i, ''); return lang === 'ar' ? ar(x) : x; },
    money: (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n),
  };
}

// ---------- An order as the order panel has it ----------
const item = (id, x = {}) => ({ id, productName: { en: 'Mug', ar: 'مج' }, color: { id: 'white', name: { en: 'White', ar: 'أبيض' } }, size: { id: '11oz', label: '11oz' }, kind: 'product', status: 'queued', sides: [{ previewUrl: `/files/${id}.png` }], ...x });
const ORDER = {
  id: '6f1c1f9e-1111-4222-8333-944445555666', number: 'POD-1016', customer: { name: 'Mona' }, extras: [],
  items: [
    item('a'),
    item('b', { merge: { rows: 3 } }),
    item('c', { kind: 'photoset' }),
    item('d', { kind: 'book' }),
    item('e', { kind: 'gangsheet' }),
    item('f', { gift: { at: '2026-11-29T10:00:00Z', by: 'Nour', message: '', surprise: true } }),
    item('g', { kind: 'blank', productName: { en: 'Glass', ar: 'كوباية' } }),
    item('h', { kind: undefined }),
  ],
};
const MATS = [
  { id: 'm1', name: 'Sticker pack', unit: 'piece', stock: 199, gift: true },
  { id: 'm2', name: 'Ribbon', unit: 'meter', stock: 12.5, gift: true },
  { id: 'm3', name: 'Old cards', unit: 'piece', stock: 40, gift: true, archived: true },
  { id: 'm4', name: 'Blank mugs', unit: 'piece', stock: 30 },
  { id: 'm5', name: 'Keychain', unit: 'piece', stock: -3, gift: true },
];

test('loads without a page: init, open, reset, canGift, the helpers and the views', () => {
  for (const k of ['init', 'open', 'reset', 'canGift']) assert.strictEqual(typeof M[k], 'function', k);
  assert.strictEqual(typeof M.views.formHtml, 'function');
  assert.strictEqual(M.open({ id: 'x', items: [] }), false, 'before init: nothing opens');
});

test('a copy can be made of a product or a plain item, never a name list, photo set, book, gang sheet or gift (as the server)', () => {
  const ok = ORDER.items.filter(H.copyable).map((x) => x.id);
  assert.deepStrictEqual(ok, ['a', 'g', 'h'], 'an item with no kind is a product');
  // The server's own rule (src/app.js giftCopyable), read from its source: the same kinds.
  const app = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
  const kinds = app.match(/const GIFT_ITEM_KINDS = new Set\((\[[^\]]*\])\)/);
  assert.ok(kinds, 'the server lists the kinds a gift copy may be');
  assert.deepStrictEqual(JSON.parse(kinds[1].replace(/'/g, '"')).sort(), ['blank', 'product']);
  assert.match(app, /const giftCopyable = \(it\) => !it\.gift && !it\.merge && GIFT_ITEM_KINDS\.has\(it\.kind \|\| 'product'\)/);
  assert.strictEqual(H.copyable(null), false);
});

test('too late for a gift: cancelled, shipped (or an item shipped), delivered; otherwise a gift may be added', () => {
  assert.strictEqual(H.canGift(ORDER), true);
  assert.strictEqual(M.canGift(ORDER), true);
  assert.strictEqual(H.tooLate({ ...ORDER, cancelled: { at: 'x' } }), true);
  assert.strictEqual(H.tooLate({ ...ORDER, shipment: { courier: 'Bosta', shippedAt: '2026-11-29T10:00:00Z' } }), true);
  assert.strictEqual(H.tooLate({ ...ORDER, shipment: { deliveredAt: '2026-11-29T10:00:00Z' } }), true);
  assert.strictEqual(H.tooLate({ ...ORDER, items: [item('a', { status: 'shipped' })] }), true);
  assert.strictEqual(H.tooLate({ ...ORDER, status: 'delivered' }), true);
  assert.strictEqual(H.tooLate({ ...ORDER, shipment: { courier: 'Bosta', eta: '2026-12-01' } }), false, 'a courier chosen is not shipped');
  assert.strictEqual(H.tooLate(null), true);
});

test('the giftable materials: ticked «ينفع هدية» and still used, by name', () => {
  assert.deepStrictEqual(H.giftable(MATS).map((m) => m.id), ['m5', 'm2', 'm1']);
  assert.deepStrictEqual(H.giftable(null), []);
  assert.deepStrictEqual(H.giftable([{ id: 'x', gift: 'yes' }]), [], 'only a real tick');
  // (W-95, the owner's rule of 3 Dec 2026: a gift from stock is a blank, never production supplies or packaging; an item
  // not sorted into a kind yet stays offered until it is.)
  const kinds = [{ id: 'b', name: 'b', gift: true, kind: 'blank' }, { id: 's', name: 's', gift: true, kind: 'supply' }, { id: 'p', name: 'p', gift: true, kind: 'packaging' }, { id: 'u', name: 'u', gift: true }];
  assert.deepStrictEqual(H.giftable(kinds).map((m) => m.id), ['b', 'u']);
});

test('quantities: whole pieces from 1 to 20; other units up to 3 decimals; any digits (as the server counts them)', () => {
  assert.strictEqual(H.qtyOf('٣'), 3);
  assert.strictEqual(H.qtyOf('۲'), 2, 'Persian digits too');
  assert.strictEqual(H.qtyOf(' 20 '), 20);
  for (const v of ['0', '21', '1.5', '-1', '', 'abc', null, '1e1x']) assert.strictEqual(H.qtyOf(v), undefined, String(v));
  assert.strictEqual(H.qtyOf('٢٫٥', { piece: false }), 2.5);
  assert.strictEqual(H.qtyOf('0.125', { piece: false }), 0.125);
  assert.strictEqual(H.qtyOf('0.1255', { piece: false }), undefined, 'at most 3 decimals');
  assert.strictEqual(H.qtyOf('25', { piece: false }), 25, 'metres are not capped at 20');
  assert.strictEqual(H.qtyOf('10001', { piece: false }), undefined);
  assert.strictEqual(H.qtyOf('0', { piece: false }), undefined);
  // The server's reading of other units (src/stock.js qtyOf, min 0.001, max 10,000) agrees.
  const stock = require('../src/stock');
  for (const v of ['2.5', '0.001', '0.0005', '10000', '10000.5', '1.2345']) assert.strictEqual(H.qtyOf(v, { piece: false }), stock.qtyOf(v, { min: 0.001, max: 1e4 }), v);
});

test('the stepper: one more or one less, never past 1 to 20 for pieces, never to zero', () => {
  assert.strictEqual(H.stepQty('1', 1), '2');
  assert.strictEqual(H.stepQty('٣', -1), '2');
  assert.strictEqual(H.stepQty('1', -1), '1');
  assert.strictEqual(H.stepQty('20', 1), '20');
  assert.strictEqual(H.stepQty('junk', 1), '1');
  assert.strictEqual(H.stepQty('0.5', 1, { piece: false }), '1.5');
  assert.strictEqual(H.stepQty('0.5', -1, { piece: false }), '0.5', 'not to zero or below');
  assert.strictEqual(H.stepQty('2.25', -1, { piece: false }), '1.25');
});

test('the message as the server keeps it: control characters as spaces, trimmed; up to 200 characters', () => {
  assert.strictEqual(H.cleanMessage('  شكرًا\nليكي  '), 'شكرًا ليكي');
  assert.strictEqual(H.cleanMessage(null), '');
  assert.strictEqual(H.MSG_MAX, 200);
});

test('the form checked: the body the server takes, or the first problem with its box', () => {
  const ctx = { items: ORDER.items, materials: MATS };
  const base = { kind: 'copy', itemId: 'a', materialId: '', qtyCopy: '٢', qtyExtra: '1', message: '  Thank you!\n', surprise: true };
  assert.deepStrictEqual(H.checkGift(base, ctx), { body: { kind: 'copy', itemId: 'a', qty: 2, message: 'Thank you!', surprise: true } });
  assert.deepStrictEqual(H.checkGift({ ...base, surprise: false }, ctx).body.surprise, false);
  assert.deepStrictEqual(H.checkGift({ ...base, kind: 'extra', materialId: 'm1', qtyExtra: '3' }, ctx), { body: { kind: 'extra', materialId: 'm1', qty: 3, message: 'Thank you!', surprise: true } });
  assert.deepStrictEqual(H.checkGift({ ...base, kind: 'extra', materialId: 'm2', qtyExtra: '٠٫٧٥' }, ctx).body, { kind: 'extra', materialId: 'm2', qty: 0.75, message: 'Thank you!', surprise: true });
  const bad = (x) => { const r = H.checkGift({ ...base, ...x }, ctx); return [r.error, r.field]; };
  assert.deepStrictEqual(bad({ kind: '' }), ['giftDlg.e.kind', 'kind']);
  assert.deepStrictEqual(bad({ kind: 'design' }), ['giftDlg.e.kind', 'kind'], 'release 2 is not a choice');
  assert.deepStrictEqual(bad({ itemId: '' }), ['giftDlg.e.item', 'itemId']);
  for (const id of ['b', 'c', 'd', 'e', 'f', 'nope']) assert.deepStrictEqual(bad({ itemId: id }), ['giftDlg.e.item', 'itemId'], id);
  // (More than 20 says the most a gift takes, as the server's giftQtyMost; anything else is "a whole number". QA #99, G-10.)
  assert.deepStrictEqual(bad({ qtyCopy: '21' }), ['giftDlg.e.most', 'qtyCopy']);
  assert.deepStrictEqual(bad({ qtyCopy: '٢٥' }), ['giftDlg.e.most', 'qtyCopy'], 'in any digits');
  assert.deepStrictEqual(bad({ qtyCopy: '1.5' }), ['giftDlg.e.pieces', 'qtyCopy']);
  for (const v of ['0', '-3', '', 'abc', '21.5']) assert.deepStrictEqual(bad({ qtyCopy: v }), ['giftDlg.e.pieces', 'qtyCopy'], `${v}: not "20 at most"`);
  assert.deepStrictEqual(bad({ message: 'x'.repeat(201) }), ['giftDlg.e.message', 'message']);
  assert.strictEqual(H.checkGift({ ...base, message: `  ${'x'.repeat(200)}  ` }, ctx).body.message.length, 200, 'spaces round it don\'t count');
  assert.deepStrictEqual(bad({ kind: 'extra', materialId: '' }), ['giftDlg.e.material', 'materialId']);
  for (const id of ['m3', 'm4', 'nope']) assert.deepStrictEqual(bad({ kind: 'extra', materialId: id }), ['giftDlg.e.material', 'materialId'], `${id}: not giftable`);
  assert.deepStrictEqual(bad({ kind: 'extra', materialId: 'm1', qtyExtra: '2.5' }), ['giftDlg.e.pieces', 'qtyExtra'], 'pieces are whole');
  assert.deepStrictEqual(bad({ kind: 'extra', materialId: 'm1', qtyExtra: '21' }), ['giftDlg.e.most', 'qtyExtra'], 'pieces: 20 at most, as the server');
  assert.strictEqual(H.checkGift({ ...base, kind: 'extra', materialId: 'm2', qtyExtra: '21' }, ctx).body.qty, 21, 'metres are not pieces: no cap at 20');
  assert.deepStrictEqual(bad({ kind: 'extra', materialId: 'm2', qtyExtra: '0.0001' }), ['giftDlg.e.qty', 'qtyExtra']);
});

test('the cost line asks the server about the choice: a copy with its order and item, an extra with its material; nothing while unchosen', () => {
  const ctx = { items: ORDER.items, materials: MATS };
  const d = { kind: 'copy', itemId: 'a', materialId: 'm2', qtyCopy: '2', qtyExtra: '1.5', message: 'x'.repeat(500) };
  const url = new URL(H.estimateUrl(ORDER.id, d, ctx), 'http://x');
  assert.strictEqual(url.pathname, '/api/admin/gifts/estimate');
  assert.deepStrictEqual(Object.fromEntries(url.searchParams), { orderId: ORDER.id, kind: 'copy', itemId: 'a', qty: '2' }, 'the message (even too long) changes nothing');
  const ex = new URL(H.estimateUrl(ORDER.id, { ...d, kind: 'extra' }, ctx), 'http://x');
  assert.deepStrictEqual(Object.fromEntries(ex.searchParams), { orderId: ORDER.id, kind: 'extra', materialId: 'm2', qty: '1.5' });
  assert.strictEqual(H.estimateUrl(ORDER.id, { ...d, itemId: '' }, ctx), '');
  assert.strictEqual(H.estimateUrl(ORDER.id, { ...d, qtyCopy: '0' }, ctx), '');
  assert.strictEqual(H.estimateUrl(ORDER.id, { ...d, kind: 'extra', materialId: 'm4' }, ctx), '');
});

test('a server error puts the cursor in its box; the first choices', () => {
  assert.strictEqual(H.fieldOf('badQty', 'copy'), 'qtyCopy');
  assert.strictEqual(H.fieldOf('badQty', 'extra'), 'qtyExtra');
  assert.strictEqual(H.fieldOf('giftNotCopyable'), 'itemId');
  assert.strictEqual(H.fieldOf('notGiftable'), 'materialId');
  assert.strictEqual(H.fieldOf('materialNotFound'), 'materialId');
  assert.strictEqual(H.fieldOf('giftMessage'), 'message');
  assert.strictEqual(H.fieldOf('giftTooLate'), '');
  // (The server's "20 at most" is about the quantity box of the kind sent. QA #99, G-10.)
  assert.strictEqual(H.fieldOf('giftQtyMost', 'copy'), 'qtyCopy');
  assert.strictEqual(H.fieldOf('giftQtyMost', 'extra'), 'qtyExtra');
  assert.strictEqual(H.fieldOf('giftQtyMost'), 'qtyCopy');
  // (Several items: the first one is chosen, as with one item; before, nothing was. QA #99, G-10.)
  assert.deepStrictEqual(H.firstChoice(ORDER), { kind: 'copy', itemId: 'a' }, 'several items: the first that can be copied');
  assert.deepStrictEqual(H.firstChoice({ items: [item('c', { kind: 'book' }), item('g', { kind: 'blank' }), item('a')] }), { kind: 'copy', itemId: 'g' }, 'never one that can\'t be copied');
  assert.deepStrictEqual(H.firstChoice({ items: [item('a'), item('c', { kind: 'book' })] }), { kind: 'copy', itemId: 'a' }, 'the only one: chosen');
  assert.deepStrictEqual(H.firstChoice({ items: [item('c', { kind: 'book' })] }), { kind: 'extra', itemId: '' }, 'nothing to copy: an extra');
});

// ---------- The dialog's HTML ----------
function view(lang, order = ORDER, more = {}, { go = true } = {}) {
  sandbox.window.POD = fakePod(lang);
  M.init({ api: async () => ({}), access: () => ({ owner: true }), ...(go ? { go() {} } : {}) });
  return M.views.formHtml(order, more);
}
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('the dialog (Arabic): the title with the order number, the kinds (release 2 greyed, not a choice), the items it allows, the message, the surprise ticked, the cost unknown', () => {
  const html = view('ar');
  const text = textOf(html);
  assert.ok(text.includes('أضف هدية للطلب ⁦#١٠١٦⁩'), 'the order number as the dashboard writes it, in its own direction');
  for (const s of ['مجانًا للعميل، بتتعمل وتتغلف مع طلبه', 'نوع الهدية', 'نسخة تانية من قطعة', 'حاجة زيادة من المخزون', 'تصميم جاهز', 'قريبًا', 'أنهي قطعة؟', 'كام قطعة', 'رسالة للعميل (اختياري)', 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب بعد الاستلام', 'مفاجأة: العميل يشوفها بعد الاستلام بس', 'التكلفة لسه مش معروفة', 'أضف الهدية', 'إلغاء']) assert.ok(text.includes(s), s);
  // Release 2: shown, disabled.
  for (const k of ['design', 'ready']) assert.match(html, new RegExp(`<input type="radio" name="kind" value="${k}" disabled>`), k);
  assert.match(html, /<input type="radio" name="kind" value="copy" checked>/);
  // Only the items a copy can be made of.
  const items = [...html.matchAll(/data-gift-item="([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(items, ['a', 'g', 'h']);
  assert.ok(text.includes('قايمة الأسامي ومجموعة الصور والكتب'), 'why the others are not there');
  assert.match(html, /<input type="checkbox" id="[^"]+" name="surprise" checked>/);
  assert.match(html, /maxlength="200"/);
  assert.doesNotMatch(text, /·|محل(?!ي)|صاحب الموقع|ضريب|VAT/);
  // 44 px: every choice is a card with its own label, the steppers are buttons.
  assert.strictEqual((html.match(/data-step="/g) || []).length, 2, '− and + for the copy');
});

test('the dialog (English): the same, in English, with the number as the dashboard writes it', () => {
  const text = textOf(view('en'));
  for (const s of ['Add a gift to order 1016', 'Free for the customer, made and packed with the order', 'What kind of gift?', 'Another copy of an item', 'A plain extra', 'The customer\'s design on another product', 'A ready design', 'Coming soon', 'A message for the customer (optional)', 'Surprise: the customer sees it only after delivery', 'The cost isn\'t known yet', 'Add the gift', 'Cancel']) assert.ok(text.includes(s), s);
  assert.doesNotMatch(text, /[؀-ۿ]/, 'no Arabic in the English dialog');
  assert.doesNotMatch(text, /\b(the|an|shop) owners?\b/i);
});

test('the extras: each giftable material with what is left («فاضل ١٩٩ قطعة»), below zero said; none: the way to Materials', () => {
  const html = view('ar', ORDER, { kind: 'extra', mats: MATS, materialId: 'm2' });
  const mats = [...html.matchAll(/data-gift-mat="([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(mats, ['m5', 'm2', 'm1'], 'ticked and still used only');
  const text = textOf(html);
  assert.ok(text.includes('فاضل ١٩٩ قطعة'), text);
  assert.ok(text.includes('فاضل ١٢٫٥ متر'), 'metres with their decimals');
  assert.ok(text.includes('بالسالب: −٣ قطع'), 'below zero: never a block, said');
  assert.match(html, /<input type="radio" name="materialId" value="m2" checked>/);
  assert.match(html, /name="qtyExtra"[^>]*inputmode="decimal"/, 'metres take decimals');
  assert.ok(text.includes('رقم زي ١ أو ٠٫٥'));
  assert.match(html, /data-gift-unit>متر</);
  assert.match(html, /data-gift-part="copy" hidden/, 'the copy\'s part hidden');
  const en = textOf(view('en', ORDER, { kind: 'extra', mats: MATS, materialId: 'm1' }));
  assert.ok(en.includes('199 pieces left') && en.includes('From 1 to 20'), en);
  // None ticked: a note pointing to «المخزون» (W-95: the blanks given), a button when the dashboard can go there.
  const none = view('ar', ORDER, { kind: 'extra', mats: MATS.filter((m) => !m.gift) });
  assert.ok(textOf(none).includes('«المخزون» علّم على «ينفع هدية» في الخامات السادة'), textOf(none));
  assert.match(none, /data-gift-gomats/);
  assert.doesNotMatch(view('ar', ORDER, { kind: 'extra', mats: [] }, { go: false }), /data-gift-gomats/, 'no button without a way to go');
  assert.match(view('ar', ORDER, { kind: 'extra', mats: null }), /data-gift-matsloading/);
  assert.match(view('ar', ORDER, { kind: 'extra', mats: null, matsErr: 'Network' }), /data-gift-retry/);
});

test('everything typed by a customer or a team member is escaped (product, colour, material, message)', () => {
  const evil = '<img src=x onerror=alert(1)>';
  const order = { ...ORDER, number: '<b>1</b>', items: [item('a', { productName: { en: evil, ar: evil }, color: { name: evil }, size: { label: evil }, sides: [{ previewUrl: '"><script>x</script>' }] })] };
  const html = view('ar', order, { kind: 'extra', mats: [{ id: '"x', name: evil, unit: 'piece', stock: 1, gift: true }], message: '</textarea><script>bad()</script>' });
  assert.doesNotMatch(html, /<img src=x|<script|<b>1<\/b>/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;\/textarea&gt;&lt;script&gt;bad\(\)&lt;\/script&gt;<\/textarea>/);
});

test('an order with nothing to copy: the copy card says so and cannot be chosen; a shipped order: said, nothing to save', () => {
  const only = { ...ORDER, items: [item('c', { kind: 'photoset' })] };
  const html = view('ar', only, { mats: MATS });
  assert.match(html, /<input type="radio" name="kind" value="copy" disabled>/);
  assert.match(html, /<input type="radio" name="kind" value="extra" checked>/);
  assert.ok(textOf(html).includes('مفيش قطعة في الطلب ده ينفع يتعمل منها نسخة هدية'));
  const late = view('ar', { ...ORDER, shipment: { shippedAt: '2026-11-29T10:00:00Z' } });
  assert.match(late, /data-gift-late/);
  assert.match(late, /data-ok disabled/);
});

test('an item counted in several colours and sizes: the copy is its first colour and size, and the card says so', () => {
  const order = { ...ORDER, items: [item('a', { quantities: [{ color: { name: { en: 'Black', ar: 'أسود' } }, size: { label: 'M' }, qty: 2 }, { color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: 'L' }, qty: 3 }] })] };
  const text = textOf(view('ar', order));
  assert.ok(text.includes('أسود، M'), text);
  assert.ok(text.includes('بأول لون ومقاس فيها'));
});

// ---------- QA #99, G-10 ----------
test('G-10: more than 20 pieces is said as the server says it (giftQtyMost), with the number in the page\'s digits', () => {
  assert.strictEqual(H.overMost('21'), true);
  assert.strictEqual(H.overMost('٢١'), true);
  for (const v of ['20', '1', '0', '21.5', '', 'abc', null]) assert.strictEqual(H.overMost(v), false, String(v));
  // The same words as the server's (src/i18n.js giftQtyMost), so 21 reads the same checked here or there.
  const own = WORDS['giftDlg.e.most'];
  assert.deepStrictEqual(own, ['A gift takes {n} pieces at most. For more, add it again.', 'الهدية الواحدة أقصاها {n} قطعة. لو عايز أكتر، ضيفها مرة تانية.']);
  const src = fs.readFileSync(path.join(__dirname, '../src/i18n.js'), 'utf8');
  assert.ok(src.includes(`giftQtyMost: { en: '${own[0]}', ar: '${own[1]}' }`), 'the server\'s giftQtyMost reads the same');
  assert.doesNotMatch(own[0] + own[1], /above 0|أكبر من صفر/);
  // The dialog fills {n} with 20 in the page's digits.
  assert.match(SRC, /showErr\(st, t\(c\.error, \{ n: P\(\)\.num\(c\.n \|\| MAX_PIECES\) \}\), c\.field\)/);
  assert.strictEqual(fakePod('ar').t('giftDlg.e.most', { n: fakePod('ar').num(H.MAX_PIECES) }), 'الهدية الواحدة أقصاها ٢٠ قطعة. لو عايز أكتر، ضيفها مرة تانية.');
  assert.strictEqual(fakePod('en').t('giftDlg.e.most', { n: fakePod('en').num(H.MAX_PIECES) }), 'A gift takes 20 pieces at most. For more, add it again.');
});

test('G-10, point 1: every text that says when the customer sees the gift follows «مفاجأة» (both kinds, both languages)', () => {
  const WHEN = { ar: /بعد الاستلام|بعد ما يستلم/, en: /after delivery/i };
  const NOW = { ar: 'على طول', en: 'straight away' };
  const hintOf = (html) => textOf(html.match(/<span class="hint" data-gift-msghint>([^<]*)<\/span>/)[1]).trim();
  const whenOf = (html) => textOf(html.match(/<p class="[^"]*gift-when[^"]*" data-gift-when aria-live="polite">([^<]*)<\/p>/)[1]).trim();
  /** The dialog's texts without the tick's own label (it says what ticking does, whatever its state). */
  const rest = (html, lang) => textOf(html).replace(WORDS['giftDlg.surprise'][lang === 'ar' ? 1 : 0], '');
  for (const lang of ['ar', 'en']) {
    const i = lang === 'ar' ? 1 : 0;
    for (const kind of ['copy', 'extra']) {
      const more = { kind, mats: MATS, materialId: 'm1', itemId: 'a' };
      // Ticked (as it opens): after delivery, and nothing under the tick (its label says it).
      const on = view(lang, ORDER, { ...more, surprise: true });
      assert.match(on, /name="surprise" checked>/);
      assert.strictEqual(hintOf(on), WORDS['giftDlg.messageHint'][i], `${lang} ${kind}`);
      assert.match(hintOf(on), WHEN[lang]);
      assert.strictEqual(whenOf(on), '', `${lang} ${kind}: nothing under the tick while it is ticked`);
      // Unticked: on the order page straight away; "after delivery" nowhere but in the tick's own label.
      const off = view(lang, ORDER, { ...more, surprise: false });
      assert.doesNotMatch(off, /name="surprise" checked/);
      assert.strictEqual(hintOf(off), WORDS['giftDlg.messageHintNow'][i], `${lang} ${kind}`);
      assert.strictEqual(whenOf(off), WORDS['giftDlg.notSurprise'][i], `${lang} ${kind}`);
      assert.ok(hintOf(off).includes(NOW[lang]) && whenOf(off).includes(NOW[lang]), `${lang} ${kind}: straight away`);
      assert.doesNotMatch(rest(off, lang), WHEN[lang], `${lang} ${kind}: unticked, nothing else says "after delivery"`);
      assert.match(textOf(off), WHEN[lang], 'the tick\'s label still says what ticking does');
    }
  }
  // Every text of the dialog that speaks of delivery: the three that follow the tick, and no other (the cost line too).
  const about = pairs.filter(([, [en, ar]]) => WHEN.en.test(en) || WHEN.ar.test(ar)).map(([k]) => k).sort();
  assert.deepStrictEqual(about, ['giftDlg.messageHint', 'giftDlg.surprise']);
  for (const k of ['giftDlg.cost', 'giftDlg.costUnknown', 'giftDlg.lead']) assert.doesNotMatch(WORDS[k].join(' '), /deliver|استلام|يستلم/, k);
  // The tick changed in the open dialog: the texts are drawn again.
  assert.match(SRC, /if \(name === 'surprise'\) \{ drawWhen\(st\); return; \}/);
  assert.match(SRC, /function drawWhen\(st\) \{[\s\S]{0,300}hint\.textContent = msgHint\(st\);[\s\S]{0,200}when\.textContent = whenText\(st\);/);
});

test('G-10, point 2: two cards that read the same say their number in the order; cards that differ stay quiet; the first item is chosen', () => {
  const numbers = (html) => [...html.matchAll(/data-gift-item="([^"]+)"[\s\S]*?<\/label>/g)].map((m) => [m[1], (m[0].match(/data-gift-itemno>([^<]*)</) || [])[1] || '']);
  // Two mugs (the same product, colour and size) after a T-shirt: «القطعة ٢ في الطلب» and «القطعة ٣ في الطلب».
  const two = { ...ORDER, items: [item('t', { productName: { en: 'T-shirt', ar: 'تيشيرت' } }), item('m1'), item('m2')] };
  assert.deepStrictEqual(numbers(view('ar', two)), [['t', ''], ['m1', 'القطعة ٢ في الطلب'], ['m2', 'القطعة ٣ في الطلب']]);
  assert.deepStrictEqual(numbers(view('en', two)), [['t', ''], ['m1', 'Item 2 in the order'], ['m2', 'Item 3 in the order']]);
  // The number is the item's place in the whole order, counting the ones that can't be copied.
  const mixed = { ...ORDER, items: [item('m1'), item('b', { kind: 'book' }), item('m2')] };
  assert.deepStrictEqual(numbers(view('en', mixed)), [['m1', 'Item 1 in the order'], ['m2', 'Item 3 in the order']]);
  // Told apart already (another colour, another size, another product): no number.
  const apart = { ...ORDER, items: [item('m1'), item('m2', { color: { id: 'black', name: { en: 'Black', ar: 'أسود' } } }), item('m3', { size: { id: '15oz', label: '15oz' } }), item('g', { productName: { en: 'Glass', ar: 'كوباية' } })] };
  assert.deepStrictEqual(numbers(view('ar', apart)).map((x) => x[1]), ['', '', '', '']);
  // (The order above: its two mugs are the 1st and the 8th of its items; the glass between them reads differently.)
  assert.deepStrictEqual(numbers(view('ar', ORDER)), [['a', 'القطعة ١ في الطلب'], ['g', ''], ['h', 'القطعة ٨ في الطلب']]);
  assert.doesNotMatch(view('ar', { ...ORDER, items: [item('a')] }), /data-gift-itemno/, 'one item: quiet');
  // The same in several colours and sizes (the first line reads the same): numbered too.
  const q = [{ color: { name: { en: 'Black', ar: 'أسود' } }, size: { label: 'M' }, qty: 2 }, { color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: 'L' }, qty: 1 }];
  assert.deepStrictEqual(numbers(view('ar', { ...ORDER, items: [item('s1', { quantities: q }), item('s2', { quantities: q })] })).map((x) => x[1]), ['القطعة ١ في الطلب', 'القطعة ٢ في الطلب']);
  assert.doesNotMatch(WORDS['giftDlg.itemNo'][1], /·/);
  // The first item is chosen on every screen (the state has no screen in it): two mugs open with the first ticked.
  const html = view('ar', two);
  assert.match(html, /<input type="radio" name="itemId" value="t" checked>/);
  assert.strictEqual((html.match(/name="itemId" value="[^"]+" checked/g) || []).length, 1, 'one item ticked');
  const mugs = view('ar', { ...ORDER, items: [item('m1'), item('m2')] });
  assert.match(mugs, /<input type="radio" name="itemId" value="m1" checked>/);
  assert.doesNotMatch(SRC, /matchMedia|innerWidth|can\.length === 1/, 'the first choice never depends on the screen or on how many items');
});

test('G-10, point 3: a copy for an order whose pieces are all made says the order goes back to waiting; an extra never does', () => {
  const made = (x = {}) => ({ ...ORDER, items: [item('a', { status: 'printed' }), item('g', { kind: 'blank', status: 'printed' })], ...x });
  assert.strictEqual(H.allMade(made()), true);
  assert.strictEqual(H.allMade(ORDER), false, 'pieces still queued');
  assert.strictEqual(H.allMade({ items: [item('a', { status: 'printed' }), item('b', { status: 'printing' })] }), false);
  for (const s of ['queued', 'printing', 'review', 'awaiting_approval', 'changes_requested']) assert.strictEqual(H.allMade({ items: [item('a', { status: 'printed' }), item('b', { status: s })] }), false, s);
  assert.strictEqual(H.allMade({ items: [item('a', { status: 'printed' }), item('b', { status: 'queued', cancelled: { at: 'x' } })] }), true, 'a cancelled piece doesn\'t count');
  assert.strictEqual(H.allMade({ items: [item('a', { status: 'printed' }), item('f', { status: 'queued', gift: { surprise: true } })] }), false, 'an earlier gift still to make: the order is waiting already');
  assert.strictEqual(H.allMade({ items: [] }), false);
  assert.strictEqual(H.allMade(null), false);
  // The note: in the copy's own part (hidden with it when the kind is an extra), role="note", an icon and words.
  const ar = view('ar', made(), { mats: MATS });
  const note = ar.match(/<p class="na-note gift-remake" role="note" data-gift-remake><svg[^>]*aria-hidden="true">[\s\S]*?<\/svg><span>([^<]*)<\/span><\/p>/);
  assert.ok(note, 'a note with role="note" and an icon');
  assert.strictEqual(note[1], 'الطلب ده كل قطعه جاهزة. الهدية هتتعمل الأول، فالطلب هيرجع «مستني» لحد ما تخلص.');
  const part = (html, k) => html.slice(html.indexOf(`data-gift-part="${k}"`), k === 'copy' ? html.indexOf('data-gift-part="extra"') : html.indexOf('name="message"'));
  assert.ok(part(ar, 'copy').includes('data-gift-remake'), 'inside the copy\'s part');
  assert.ok(!part(ar, 'extra').includes('data-gift-remake'), 'not in the extra\'s part');
  assert.ok(part(ar, 'copy').indexOf('data-gift-remake') < part(ar, 'copy').indexOf('data-gift-items'), 'before the items, so it is read before saving');
  assert.ok(textOf(view('en', made(), { mats: MATS })).includes('Every piece of this order is ready. The gift has to be made first, so the order goes back to waiting until it is.'));
  // An extra from stock (nothing to make): the copy's part, and the note in it, is hidden.
  const extra = view('ar', made(), { kind: 'extra', mats: MATS });
  assert.match(extra, /data-gift-part="copy" hidden>/);
  assert.strictEqual((extra.match(/data-gift-remake/g) || []).length, 1, 'only inside the hidden part');
  // Pieces still to make: no note. Shipped (too late): the too-late words only.
  assert.doesNotMatch(view('ar', ORDER), /data-gift-remake/);
  assert.doesNotMatch(view('ar', made({ shipment: { shippedAt: '2026-11-29T10:00:00Z' } })), /data-gift-remake/);
  assert.doesNotMatch(view('ar', { ...ORDER, items: [item('a', { status: 'shipped' })] }), /data-gift-remake/);
  // Nothing to copy at all (a book, made): no copy, so no note.
  assert.doesNotMatch(view('ar', { ...ORDER, items: [item('d', { kind: 'book', status: 'printed' })] }, { mats: MATS }), /data-gift-remake/);
  // A note, not another question: no extra step before saving.
  assert.doesNotMatch(SRC, /\b(confirm|prompt|alert)\(/);
  assert.doesNotMatch(SRC, /o\.ask\(/);
  // The styles: the hidden part hides it; the note is not colour alone (icon + words).
  const css = read('css/admin-gifts.css');
  assert.match(css, /\.gift-dlg \.gift-part\[hidden\] \{ display: none; \}/);
  assert.match(css, /\.gift-dlg \.gift-remake \{[^}]*display: flex/);
  assert.match(css, /\.gift-dlg \.gift-when:empty \{ display: none; \}/);
});

// ---------- The materials form's «ينفع هدية» ----------
test('Materials: the form has «ينفع هدية» with its help line, the list tags a giftable material «هدية», the body sends gift: true when ticked', () => {
  const fin = read('js/admin-finance.js');
  assert.match(fin, /fieldHtml\(\{ key: 'gift', label: t\('fin\.md\.gift'\), type: 'check', value: Boolean\(m && m\.gift\) \}\)/);
  assert.match(fin, /t\('fin\.md\.giftHint'\)/);
  assert.match(fin, /gift: v\.gift === true/);
  assert.match(fin, /m\.gift === true\) out\.push\(`<span class="na-tag blue" data-fin-gift>\$\{esc\(t\('fin\.mt\.gift'\)\)\}<\/span>`\)/);
  const FW = (() => { const window = { POD_STRINGS: {} }; vm.runInNewContext(read('js/i18n-admin-finance.js'), { window }); return plain(window.POD_STRINGS); })();
  assert.deepStrictEqual(FW['fin.md.gift'], ['Can be given as a gift', 'ينفع هدية']);
  assert.deepStrictEqual(FW['fin.md.giftHint'], ['Shown in “Add a gift” on orders (blanks; returned ready-made pieces always are)', 'يظهر في «أضف هدية» على الطلبات (الخامات السادة؛ والمنتجات الجاهزة المرتجعة بتظهر دايمًا)']);
  assert.deepStrictEqual(FW['fin.mt.gift'], ['Gift', 'هدية']);
});

// ---------- The words ----------
const pairs = Object.entries(WORDS);
test('the words: every text in English and Egyptian Arabic, with the same {placeholders}', () => {
  assert.ok(pairs.length > 30, `${pairs.length} texts`);
  for (const [k, v] of pairs) {
    assert.ok(k.startsWith('giftDlg.'), k);
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(holes(v[0]), holes(v[1]), k);
    assert.doesNotMatch(v[0], /[؀-ۿ]/, `${k}: English`);
    assert.match(v[1], /[؀-ۿ]/, `${k}: Arabic`);
  }
  // The approved design's own words.
  assert.deepStrictEqual(WORDS['giftDlg.lead'], ['Free for the customer, made and packed with the order', 'مجانًا للعميل، بتتعمل وتتغلف مع طلبه']);
  assert.deepStrictEqual(WORDS['giftDlg.k.copy'], ['Another copy of an item', 'نسخة تانية من قطعة']);
  assert.deepStrictEqual(WORDS['giftDlg.k.extra'], ['A plain extra', 'حاجة زيادة من المخزون']);
  assert.strictEqual(WORDS['giftDlg.cost'][1], 'هتكلفك حوالي {cost}، والعميل: مجانًا');
  assert.strictEqual(WORDS['giftDlg.costUnknown'][1], 'التكلفة لسه مش معروفة');
  assert.strictEqual(WORDS['giftDlg.surprise'][1], 'مفاجأة: العميل يشوفها بعد الاستلام بس');
  assert.strictEqual(WORDS['giftDlg.messageHint'][1], 'بتظهر على كارت الهدية في العلبة وفي صفحة الطلب بعد الاستلام');
  assert.strictEqual(WORDS['giftDlg.qtyCopy'][1], 'كام قطعة');
  assert.strictEqual(WORDS['giftDlg.soon'][1], 'قريبًا');
});

test('the words: «الإدارة» / "Management", never the owner; never «محل»; no "·" in Arabic; plain Egyptian Arabic; nothing about tax', () => {
  const FORMAL = /هل تريد|سيتم|تعذّر|تعذر|يمكنك|لم يتم|لا يوجد|لا توجد|جارٍ|جاري |الآن|حاليًا|يتجاوز|سيظهر|على أي حال/;
  for (const [k, [en, ar]] of pairs) {
    assert.doesNotMatch(ar, /صاحب الموقع|أصحاب الموقع|محل(?!ي)/, k);
    assert.doesNotMatch(en, /\b(the|an|shop) owners?\b|^Owner\b/i, k);
    assert.doesNotMatch(ar, /·/, `${k}: the Arabic list mark is «، »`);
    assert.doesNotMatch(ar, FORMAL, k);
    assert.doesNotMatch(`${en} ${ar}`, /VAT|tax|ضريب/i, k);
    assert.doesNotMatch(en, /\w\(s\)/, `${k}: counted words, not (s)`);
  }
});

test('every words key the dialog asks for is there (its own, the materials screen\'s units, the shared Cancel)', () => {
  const used = new Set((SRC.match(/'giftDlg\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1)));
  for (const k of ['copy', 'extra', 'design', 'ready']) used.add(`giftDlg.k.${k}`); // (t(`giftDlg.k.${k}`))
  const missing = [...used].filter((k) => !WORDS[k] && !k.endsWith('.'));
  assert.deepStrictEqual(missing, []);
  const units = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  for (const u of units) {
    assert.ok(ALL[`fin.unit.${u}`], `fin.unit.${u}`);
    for (const f of ['one', 'two', 'few', 'many']) assert.ok(ALL[`fin.u.${u}.${f}`], `fin.u.${u}.${f}`);
  }
  assert.ok(ALL['me.cancel']);
  // Nothing in the words file the dialog never asks for.
  const unused = Object.keys(WORDS).filter((k) => !used.has(k));
  assert.deepStrictEqual(unused, []);
});

test('the page: no confirm / prompt / alert, an in-page <dialog>, a double click sends once, the files in admin.html in order', () => {
  assert.doesNotMatch(SRC, /\b(confirm|prompt|alert)\(/);
  assert.match(SRC, /document\.createElement\('dialog'\)/);
  assert.match(SRC, /if \(st\.busy \|\| st\.saved \|\| st\.closed\) return;\s*\n[\s\S]{0,400}st\.busy = true;/, 'busy before anything is sent');
  assert.match(SRC, /'x-lang': P\(\)\.lang/);
  const html = read('admin.html');
  const at = (s) => html.indexOf(s);
  assert.ok(at('/css/admin-gifts.css') > at('/css/admin-shell.css'), 'admin-gifts.css after the shell\'s');
  assert.ok(at('/js/i18n-admin-gifts.js') > at('/js/i18n-admin-finance.js') && at('/js/i18n-admin-gifts.js') < at('/js/common.js'), 'its words after the finance words, before common.js');
  assert.ok(at('/js/admin-gifts.js') > at('/js/admin-roles.js') && at('/js/admin-gifts.js') < at('/js/admin.js'), 'the module before admin.js');
});

test('the styles: every rule under the dialog (nothing restyles another screen); 44 px buttons; one column on a phone', () => {
  const css = read('css/admin-gifts.css');
  const sels = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '').match(/[^{}]+(?=\{)/g).map((s) => s.trim()).filter(Boolean);
  for (const s of sels) for (const one of s.split(',')) assert.match(one.trim(), /^(dialog\.gift-dlg|\.gift-dlg)\b/, one.trim());
  assert.match(css, /\.gift-stepbtn \{[^}]*min-height: 44px/);
  assert.match(css, /\.acts \.btn \{ min-height: 44px; \}/);
  assert.match(css, /@media \(max-width: 599px\) \{[\s\S]*\.gift-cards \{ grid-template-columns: 1fr; \}/);
});

// #274 (Management, 4 Dec 2026: "stop the count at what is left"): a kept customer return is one real piece.
test('#274: a returned piece with none left isn\'t offered; its count stops at what is left; a blank is never a block', () => {
  const mug = (stock) => ({ id: 'r1', name: 'مج سيراميك (مرتجع POD-1001)', unit: 'piece', gift: true, kind: 'ready', returned: true, stock });
  const blank = { id: 'b1', name: 'تيشيرت أبيض سادة M', unit: 'piece', gift: true, kind: 'blank', stock: 0 };
  assert.deepStrictEqual(H.giftable([mug(0), blank]).map((m) => m.id), ['b1'], 'used up: not offered; a blank with 0: still offered');
  assert.deepStrictEqual(H.giftable([mug(1), blank]).map((m) => m.id).sort(), ['b1', 'r1']);
  assert.strictEqual(H.mostOf(mug(1)), 1);
  assert.strictEqual(H.mostOf(mug(3)), 3);
  assert.strictEqual(H.mostOf(mug(50)), 20);
  assert.strictEqual(H.mostOf(blank), 20);
  // «+» stops at what is left; a typed 2 is refused before sending, naming what is left.
  assert.strictEqual(H.stepQty('1', 1, { piece: true, most: 1 }), '1');
  assert.strictEqual(H.stepQty('2', -1, { piece: true, most: 1 }), '1');
  const d = { kind: 'extra', materialId: 'r1', qtyExtra: '2', message: '', surprise: true };
  assert.deepStrictEqual(H.checkGift(d, { materials: [mug(1)] }), { error: 'giftDlg.e.readyLeft', field: 'qtyExtra', n: 1 });
  assert.strictEqual(H.checkGift({ ...d, qtyExtra: '1' }, { materials: [mug(1)] }).body.qty, 1);
  assert.strictEqual(H.checkGift({ ...d, materialId: 'b1', qtyExtra: '20' }, { materials: [blank] }).body.qty, 20, 'a blank: up to 20');
  // The words: «من ١ لـ {n}» and the refusal, in both languages.
  assert.deepStrictEqual(WORDS['giftDlg.qtyHintLeft'], ['From 1 to {n}', 'من ١ لـ {n}']);
  assert.match(WORDS['giftDlg.e.readyLeft'][1], /^فاضل \{n\} بس من القطعة المرتجعة دي\.$/);
  // A refusal is scrolled to where it can be read.
  assert.match(SRC, /if \(msg && box\.scrollIntoView\) box\.scrollIntoView\(\{ block: 'center' \}\);/);
});
