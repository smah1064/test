'use strict';

// A booklet's many pages are counted («٣٢ صفحة» / "32 pages"), not listed one by one, wherever an item's sides are
// named (Management, 1 Dec 2026: the queue row listed «الغلاف الأمامي + صفحة ٢ + … + صفحة ٣١ + الغلاف الخلفي»).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const notify = require('../src/notify');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');

test('the pages use one helper, POD.sidesText: up to 4 sides by name, more as a count', () => {
  const common = read('js/common.js');
  assert.match(common, /if \(list\.length > 4\) return plural\('sides\.pages', list\.length\);/);
  // (#251: the job row no longer names its sides (they are in «التفاصيل والملفات»); the dashboard's other lists do.)
  assert.match(read('js/admin.js'), /POD\.sidesText\(it\.sides\)/);
  assert.match(read('js/invoice.js'), /POD\.sidesText\(item\.sides\)/);
  assert.match(read('cart.html'), /\{ sides: POD\.sidesText\(printedSides\(item\)\) \}/); // (#340: without the finish layers)
  assert.match(read('order.html'), /esc\(POD\.sidesText\(item\.sides\)\)/);
  const window = {};
  require('vm').runInNewContext(read('js/i18n.js'), { window });
  const S = window.POD_STRINGS;
  assert.deepStrictEqual(Array.from(S['sides.pages.many']), ['{n} pages', '{n} صفحة']);
  assert.deepStrictEqual(Array.from(S['sides.pages.few']), ['{n} pages', '{n} صفحات']);
});

test('the emails: a 32-page booklet is «٣٢ صفحة» / "32 pages"; a T-shirt keeps "Front + Back"', () => {
  const pages = Array.from({ length: 32 }, (_, k) => ({ id: k ? `p${k + 1}` : 'front', name: { en: k ? `Page ${k + 1}` : 'Front cover', ar: k ? `صفحة ${k + 1}` : 'الغلاف الأمامي' } }));
  const item = { productName: { en: 'Booklets', ar: 'كتيبات' }, color: { name: { en: 'Matte', ar: 'مطفي' } }, size: { label: { en: '32 pages', ar: '٣٢ صفحة' } }, sides: pages, price: 900, copies: 1 };
  const shirt = { ...item, productName: { en: 'T-shirt', ar: 'تيشيرت' }, sides: [{ name: { en: 'Front', ar: 'الأمام' } }, { name: { en: 'Back', ar: 'الضهر' } }] };
  const ar = notify.itemLine ? notify.itemLine(item, 'ar') : null;
  if (ar === null) {
    // (The line is inside the messages: built through an order's text.)
    const src = fs.readFileSync(path.join(__dirname, '../src/notify.js'), 'utf8');
    assert.match(src, /\(it\.sides \|\| \[\]\)\.length > 4 \? t\.pages\(it\.sides\.length\)/);
    assert.match(src, /pages: \(n\) => arCount\(n, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة'\)/);
    return;
  }
  assert.match(ar, /٣٢ صفحة/);
  assert.doesNotMatch(ar, /صفحة ٢/);
  assert.match(notify.itemLine(shirt, 'en'), /Front \+ Back/);
});
