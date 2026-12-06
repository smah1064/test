'use strict';

// QA #276: a pack whose label ends in a year or a binding («نتيجة واحدة · 2027», «… من اليمين (عربي)») had its count
// glued on («٢٠٢٧×٢», "(Arabic)×2") on the order page, in «اطلبه تاني» and in Get help's picker, which then counted the
// pieces again. Now, as on the cart: the label, then its count in words, once.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
function load(lang) {
  const store = { 'pod-lang': lang };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const document = { readyState: 'complete', documentElement: {}, body: null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {} };
  const window = { addEventListener() {} };
  const context = { window, document, localStorage, sessionStorage: localStorage, setTimeout() {}, clearTimeout() {}, CustomEvent: class { constructor(type, init) { Object.assign(this, { type }, init); } }, console };
  for (const f of ['js/i18n.js', 'js/i18n-aftercare.js', 'js/i18n-help.js', 'js/common.js']) vm.runInNewContext(read(f), context, { filename: f });
  return window;
}
const AR = load('ar');
const EN = load('en');

const CAL = { label: { en: '1 calendar · 2027', ar: 'نتيجة واحدة · 2027' }, pack: true, copies: 1 };
const BOOK = { label: { en: '32 pages × 1 copy · On the right (Arabic)', ar: '32 صفحة × نسخة واحدة · من اليمين (عربي)' }, pack: true, copies: 1 };
const calendar = { productName: { en: 'Wall calendar', ar: 'نتيجة حائط' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: CAL, quantities: [{ size: CAL, qty: 2 }], copies: 2 };
const booklet = { productName: { en: 'Booklet', ar: 'كتيب' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: BOOK, quantities: [{ size: BOOK, qty: 2 }], copies: 2 };
const shirt = { productName: { en: 'T-shirt', ar: 'تيشيرت' }, color: { name: { en: 'Black', ar: 'أسود' } }, size: { label: { en: 'M', ar: 'M' } },
  quantities: [{ color: { id: 'black', name: { en: 'Black', ar: 'أسود' } }, size: { label: { en: 'S', ar: 'S' } }, qty: 2 }, { color: { id: 'black', name: { en: 'Black', ar: 'أسود' } }, size: { label: { en: 'M', ar: 'M' } }, qty: 5 }] };

test('a pack: its label, then its count in words; never glued on as "2027×2" or "(Arabic)×2"', () => {
  assert.strictEqual(AR.PODAftercare.qtyText(calendar), 'نتيجة واحدة · ٢٠٢٧، نسختين');
  assert.strictEqual(EN.PODAftercare.qtyText(calendar), '1 calendar · 2027 · 2 copies');
  assert.strictEqual(AR.PODAftercare.qtyText(booklet), '٣٢ صفحة × نسخة واحدة · من اليمين (عربي)، نسختين');
  assert.strictEqual(EN.PODAftercare.qtyText(booklet), '32 pages × 1 copy · On the right (Arabic) · 2 copies');
  for (const W of [AR, EN]) {
    for (const it of [calendar, booklet]) {
      assert.doesNotMatch(W.PODAftercare.qtyText(it), /[0-9٠-٩)]×[0-9٠-٩]/, W.PODAftercare.qtyText(it));
      assert.doesNotMatch(W.PODAftercare.pickText(it), /[0-9٠-٩)]×[0-9٠-٩]/, W.PODAftercare.pickText(it));
      assert.doesNotMatch(W.PODAftercare.qtyHtml(it), /qty-x">×/, 'no "×2" in the order page\'s breakdown');
      assert.strictEqual(W.PODAftercare.countsSaid(it), true);
    }
  }
  // «اطلبه تاني»: the count said once.
  assert.strictEqual(AR.PODAftercare.pickText(calendar), 'نتيجة حائط، نتيجة واحدة · ٢٠٢٧، نسختين');
  // The order page's breakdown: one pack line says its count; no second total under it.
  assert.doesNotMatch(AR.PODAftercare.qtyHtml(calendar), /qty-total/);
});

test('clothes keep "S×2, M×5" and their pieces total', () => {
  assert.strictEqual(EN.PODAftercare.qtyText(shirt), 'Black: S×2, M×5');
  assert.strictEqual(EN.PODAftercare.countsSaid(shirt), false);
  assert.match(EN.PODAftercare.qtyHtml(shirt), /qty-total/);
});

test('Get help\'s picker and the WhatsApp message don\'t count a pack\'s pieces again', () => {
  assert.match(read('js/i18n-help.js'), /if \(pieces > 1 && !\(A\.showBreakdown\(item\) && A\.countsSaid && A\.countsSaid\(item\)\)\) parts\.push\(A\.piecesText\(pieces\)\);/);
  assert.match(read('order.html'), /else if \(A\.pieces\(it\) > 1 && !\(A\.showBreakdown\(it\) && A\.countsSaid\(it\)\)\) parts\.push/);
});
