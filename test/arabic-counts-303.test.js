'use strict';

// #303: Arabic counts take their own forms. The order page's line under the payment box said «خلال ٢ أيام عمل» where
// the cart and the email say «يومين عمل»; the cart's «٢ منتجات مش متاحة» and the editor's «باقي ١٤ طلبات» likewise.
// And the ⚡ goes before the line («⚡ توصيل سريع»), not between its words («توصيل ⚡ سريع»).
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
  for (const f of ['js/i18n.js', 'js/common.js']) vm.runInNewContext(read(f), context, { filename: f });
  return window.POD;
}
const AR = load('ar');
const EN = load('en');
const line = (P, n, speed = 'express') => P.t('delivery.afterPayment', { speed: P.t(`delivery.speed.${speed}`), days: P.plural('delivery.days', n) });

test('the delivery line after payment: «يومين عمل», «٥ أيام عمل», «١٢ يوم عمل»; the speed word alone', () => {
  assert.strictEqual(line(AR, 2), 'توصيل سريع: خلال يومين عمل من تأكيد الدفع');
  assert.strictEqual(line(AR, 5, 'standard'), 'توصيل عادي: خلال ٥ أيام عمل من تأكيد الدفع');
  assert.strictEqual(line(AR, 12, 'standard'), 'توصيل عادي: خلال ١٢ يوم عمل من تأكيد الدفع');
  assert.strictEqual(line(AR, 1), 'توصيل سريع: خلال يوم عمل واحد من تأكيد الدفع');
  assert.strictEqual(line(EN, 2), 'Express delivery: within 2 business days of confirmed payment');
  const page = read('order.html');
  assert.match(page, /const icon = fast \? '⚡' : '🚚';/);
  assert.match(page, /days: POD\.plural\('delivery\.days', Number\(o\.delivery\.days\) \|\| 5\)/);
  assert.doesNotMatch(page, /t\('delivery\.express'\)|'delivery\.express' :/, 'the order page uses the plain speed word');
});

test('the cart\'s items that can\'t be ordered, and the editor\'s AI requests left', () => {
  assert.strictEqual(AR.plural('checkout.blocked', 2), 'فيه منتجين مش متاحين للطلب دلوقتي. شيلهم أو احفظهم لبعدين.');
  assert.match(AR.plural('checkout.blocked', 4), /^٤ منتجات مش متاحة/);
  assert.match(AR.plural('checkout.blocked', 11), /^١١ منتج مش متاح/);
  assert.match(read('cart.html'), /POD\.plural\('checkout\.blocked', stuck\.length\)/);
  assert.deepStrictEqual([1, 2, 5, 14].map((n) => AR.plural('ai.left', n)), ['باقي طلب واحد النهارده', 'باقي طلبين النهارده', 'باقي ٥ طلبات النهارده', 'باقي ١٤ طلب النهارده']);
  assert.strictEqual(EN.plural('ai.left', 1), '1 AI request left today');
  assert.match(read('js/editor.js'), /POD\.plural \? POD\.plural\('ai\.left', n\)/);
});
