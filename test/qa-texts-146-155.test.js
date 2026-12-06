'use strict';

// QA 1 Dec 2026: a booklet's pages counted, not listed (#146); English emails group big counts, "10,000 copies"
// (#149); products left out of a "for all" printer save said in the same message as "Saved" (#153); Today's queue
// tile counts jobs, «شغلانات», not pieces (#155).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const notify = require('../src/notify');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const strings = (...files) => {
  const window = { POD_STRINGS: {} };
  for (const f of files) vm.runInNewContext(read(f), { window });
  return window.POD_STRINGS;
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

test('#146: a 32-page booklet\'s email line counts its pages in both languages; a T-shirt still names its sides', () => {
  const pages = Array.from({ length: 32 }, (_, k) => ({ id: `p${k + 1}`, name: { en: k ? (k === 31 ? 'Back cover' : `Page ${k + 1}`) : 'Front cover', ar: k ? (k === 31 ? 'الغلاف الخلفي' : `صفحة ${k + 1}`) : 'الغلاف الأمامي' } }));
  const item = { productName: { en: 'Booklets (A5 stapled)', ar: 'كتيبات وكتالوجات (A5 دبوس)' }, color: { name: { en: 'Matte cover', ar: 'غلاف مطفي' } }, size: { label: { en: '32 pages', ar: '٣٢ صفحة' } }, sides: pages, price: 900, copies: 100 };
  const en = notify.itemLine(item, 'en');
  const ar = notify.itemLine(item, 'ar');
  assert.strictEqual(en, 'Booklets (A5 stapled) · Matte cover · 32 pages · 32 pages · 100 copies');
  assert.strictEqual(ar, 'كتيبات وكتالوجات (A5 دبوس)، غلاف مطفي، ٣٢ صفحة، ٣٢ صفحة، ١٠٠ نسخة');
  assert.doesNotMatch(en, /Page 2|Front cover|\+/);
  assert.doesNotMatch(ar, /صفحة ٢|الغلاف|\+/);
  assert.ok(en.length < 100 && ar.length < 100, 'short, not 400 characters');
  const shirt = { productName: { en: 'T-shirt', ar: 'تيشيرت' }, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: 'L', ar: 'L' } }, sides: [{ name: { en: 'Front', ar: 'الأمام' } }, { name: { en: 'Back', ar: 'الضهر' } }], copies: 1 };
  assert.strictEqual(notify.itemLine(shirt, 'en'), 'T-shirt · White · L · Front + Back');
  assert.strictEqual(notify.itemLine(shirt, 'ar'), 'تيشيرت، أبيض، L، الأمام + الضهر');
  // The customer's pages (cart, order page, invoice) all go through POD.sidesText, with no list of their own.
  for (const f of ['cart.html', 'order.html', 'js/invoice.js']) {
    assert.match(read(f), /POD\.sidesText\((item\.sides|printedSides\(item\))\)/, f); // (#340: the cart leaves out the finish layers)
    assert.doesNotMatch(read(f), /sides\.map\([^)]*name[^)]*\)\.join\(' \+ '\)/, f);
  }
});

test('#149: English emails write big counts with a thousands separator, "10,000 copies"; Arabic as before', () => {
  const cards = {
    productName: { en: 'Business Cards', ar: 'كروت شخصية' },
    sides: [{ name: { en: 'Front', ar: 'الأمام' } }],
    quantities: [{ qty: 100, color: { name: { en: 'Matte white', ar: 'أبيض مطفي' } }, size: { label: { en: '100 cards', ar: '١٠٠ كارت' }, pack: true, copies: 100 } }],
    merge: { count: 100 },
    price: 25500,
  };
  assert.strictEqual(notify.itemLine(cards, 'en'), 'Business Cards · Matte white · 10,000 copies (100 cards ×100) · Front · Name list: 100 names');
  assert.strictEqual(notify.itemLine(cards, 'ar'), 'كروت شخصية، أبيض مطفي، ١٠٬٠٠٠ نسخة (١٠٠ كارت ×١٠٠)، الأمام، قائمة أسماء: ١٠٠ اسم');
  // Pieces, names and the breakdown's own counts too; small numbers stay as they are.
  const mugs = { productName: { en: 'Mug', ar: 'مج' }, sides: [{ name: { en: 'Wrap', ar: 'لفة' } }], quantities: [{ qty: 1500, color: { name: { en: 'White', ar: 'أبيض' } }, size: { label: { en: '11 oz', ar: '١١ أونصة' } } }], merge: { count: 1200 } };
  assert.strictEqual(notify.itemLine(mugs, 'en'), 'Mug · White · 1,500 pieces (11 oz ×1,500) · Wrap · Name list: 1,200 names');
  assert.strictEqual(notify.itemLine({ productName: { en: 'Flyers', ar: 'فلايرز' }, sides: [], copies: 2, color: null, size: null }, 'en'), 'Flyers · 2 copies');
});

test('#153: a "for all" save that left products out says it in the same message as "Saved"', () => {
  const src = read('js/admin-printers.js');
  // One toast after the save, never "Left out" and then "Saved" (the second hid the first).
  assert.doesNotMatch(src, /POD\.toast\(t\('pr\.skipped'/);
  assert.match(src, /POD\.toast\(skipped\.length \? `\$\{t\('pr\.saved'\)\}\. \$\{t\('pr\.skipped', \{ list: skipped\.join\(POD\.lang === 'ar' \? '، ' : ', '\) \}\)\}` : t\('pr\.saved'\)\);/);
  const S = strings('js/i18n-admin-tools.js');
  const say = (lang, list) => `${S['pr.saved'][lang]}. ${fill(S['pr.skipped'][lang], { list })}`;
  assert.strictEqual(say(1, 'فلايرز'), 'اتحفظ. اتسابوا (مش بيتعملوا بالشغل ده): فلايرز');
  assert.strictEqual(say(0, 'Flyers'), 'Saved. Left out (not made with that work): Flyers');
});

test('#155: Today\'s queue tile counts jobs, not pieces; no printing in house (#240): «مستني يتبعت», jobs to send to a printer or workshop', () => {
  const S = strings('js/i18n-admin-shell.js');
  assert.deepStrictEqual(Array.from(S['sh.n.toMake']), ['Waiting to be sent', 'مستني يتبعت']);
  assert.deepStrictEqual(Array.from(S['sh.n.toMakeHint']), ['Send each to a printer or workshop', 'ابعتها لمطبعة أو ورشة']);
  assert.doesNotMatch(read('js/i18n-admin-shell.js'), /قطع مستنية التنفيذ|شغلانات مستنية التنفيذ/);
});
