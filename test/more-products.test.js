'use strict';

// One design on more products (#73 stages B and C): the words (both languages, the site's wording rules), the pages'
// wiring (the editor's button under Add to cart, the cart's «على منتج تاني» and help line), the owner's Suggested list
// and the products left out. No server, no browser (test/e2e/more-products.e2e.js drives the journey).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const strings = () => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-more-products.js'), { window });
  return window.POD_STRINGS;
};

test('every word in English and Arabic, in the issue\'s words', () => {
  const S = strings();
  for (const [k, v] of Object.entries(S)) {
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    if (k !== 'mp.labelled') assert.match(v[1], /[؀-ۿ]/, `${k}: Arabic`);
  }
  assert.strictEqual(S['mp.entry'][1], 'نفس التصميم على منتجات تانية');
  assert.strictEqual(S['mp.sub'][1], 'اختار المنتجات، وإحنا هنحط التصميم على كل واحد بالمقاس المناسب.');
  assert.strictEqual(S['mp.next'][1], 'التالي: راجعهم');
  assert.strictEqual(S['mp.groupSub'][1], 'كل واحد تقدر تعدّله لوحده');
  assert.strictEqual(S['mp.suggest'][1], 'حطّ تصميمك كمان على');
  assert.strictEqual(S['mp.cartMenu'][1], 'على منتج تاني');
  assert.strictEqual(S['mp.current'][1], 'اللي بتصممه دلوقتي');
  assert.strictEqual(S['mp.adding'][1], 'بنجهّز {i} من {n}…');
});

test('the site\'s wording rules: no «محل», «الإدارة» not «صاحب الموقع», no "·" next to a number in Arabic, nothing about paying', () => {
  for (const [k, [en, ar]] of Object.entries(strings())) {
    assert.doesNotMatch(ar, /محل|صاحب الموقع|·/, k);
    assert.doesNotMatch(`${en} ${ar}`, /cash|delivery fee|VAT|ضريبة|الدفع عند الاستلام|كاش/i, k);
  }
});

test('the editor: the button under Add to cart, its words and scripts', () => {
  const html = read('editor.html');
  const foot = html.slice(html.indexOf('<div class="panel-foot"'), html.indexOf('<div class="panel-foot"') + 4000);
  assert.ok(foot.indexOf('id="mp-entry"') > foot.indexOf('id="add-to-cart"'), 'under Add to cart, in the panel foot');
  assert.match(foot, /<button class="btn btn-block mp-entry" id="mp-entry" type="button" data-toast-clear data-i18n-aria="mp\.entry" hidden>/);
  // (Its full name on a computer; on phones a floating «منتجات تانية» over the design, the icon alone under 400 px.)
  assert.match(foot, /<span class="mp-long" data-i18n="mp\.entry"><\/span><span class="mp-short" data-i18n="mp\.entryShort"><\/span><\/button>/);
  const css = fs.readFileSync(path.join(__dirname, '../public/css/more-products.css'), 'utf8');
  assert.match(css, /@media \(max-width: 820px\) \{[^]*?\.panel-foot \.mp-entry \{ position: absolute;/);
  assert.match(html, /<script src="\/js\/i18n\.js"><\/script>\s*<script src="\/js\/i18n-more-products\.js"><\/script>/);
  assert.match(html, /<script src="\/js\/editor\.js"><\/script>\s*<script src="\/js\/more-products\.js"><\/script>/);
  assert.match(html, /href="\/css\/more-products\.css"/);
});

test('the cart: «على منتج تاني» in "⋯" (was «نسخة أخرى»), the help line, no drawing scripts loaded up front', () => {
  const html = read('cart.html');
  assert.doesNotMatch(html, /t\('cart\.duplicate'\)/);
  assert.match(html, /data-mp-on="\$\{esc\(item\.designId\)\}"/);
  assert.match(html, /\$\{esc\(t\('mp\.cartMenu'\)\)\}/);
  assert.match(html, /id="cart-note" data-i18n-html="mp\.cartNote"/);
  assert.match(strings()['mp.cartNote'][1], /على منتج تاني/);
  assert.doesNotMatch(strings()['mp.cartNote'][1], /نسخة أخرى/);
  assert.match(html, /window\.POD_MORE\.decorate\(cart\)/);
  assert.doesNotMatch(html, /fabric-5\.3\.0|design-render\.js|photo-mockups\.js/, 'loaded only when the sheet or the suggestions show');
  // (more-products.js before the cart's own script: it reads ?added=1 before the cart tidies the address.)
  assert.ok(html.indexOf('/js/more-products.js') < html.indexOf('const came = new URLSearchParams(location.search);'));
});

test('the owner\'s Suggested list, the products left out, ten at a time, no browser dialogs', () => {
  const js = read('js/more-products.js');
  assert.match(js, /const SUGGESTED = \['mug', 'cushion', 'tote', 'poster', 'tshirt', 'notebook', 'bottle', 'keychain'\];/);
  assert.match(js, /const LEFT_OUT = new Set\(\['familyfanous', 'arabesquelantern', 'mashrabiyalantern', 'mihrablantern'\]\);/);
  assert.match(js, /const MAX = 10;/);
  assert.match(js, /p\.kind \|\| p\.paged \|\| p\.pattern \|\| p\.blank \|\| p\.nameplate/);
  assert.match(js, /p\.laser && Array\.isArray\(p\.laser\.layers\)/);
  assert.doesNotMatch(js, /\b(alert|confirm|prompt)\(/);
  const { SUGGESTED } = { SUGGESTED: ['mug', 'cushion', 'tote', 'poster', 'tshirt', 'notebook', 'bottle', 'keychain'] };
  const { PRODUCTS } = require('../src/products');
  for (const id of SUGGESTED) assert.ok(PRODUCTS.some((p) => p.id === id), id);
});
