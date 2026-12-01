'use strict';

// «الأرقام» on «اليوم» for Catalogue (Management's approved picture and refinements, 1 Dec 2026), drawn by
// public/js/admin-today.js from GET /api/admin/today's `catalogue`: the tiles (the designs tile only when it came, the
// no-photo number in the warning colour when there are some, each opening its list), the period's three boxes or one
// quiet line when it had no orders, the ready designs line in the chosen period's words, «نظرة سريعة» without the
// products and designs again, and every word in English and Egyptian Arabic. The browser test is
// test/e2e/admin-today-catalogue.e2e.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const ALL = (() => {
  const window = {};
  window.window = window;
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } };
  vm.runInNewContext(read('js/i18n.js'), ctx);
  for (const f of fs.readdirSync(path.join(__dirname, '../public/js')).filter((x) => /^i18n-.*\.js$/.test(x))) vm.runInNewContext(read(`js/${f}`), ctx);
  return window.POD_STRINGS;
})();

/** A stand-in for POD (common.js) in one language: the real words, Arabic digits, the same plural forms. */
function fakePod(lang) {
  const ar = (s) => String(s).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)));
  const num = (n) => (lang === 'ar' ? ar(n) : String(n));
  const t = (k, p) => {
    const pair = ALL[k];
    if (!pair) return k;
    const s = lang === 'ar' ? pair[1] : pair[0];
    return p ? s.replace(/\{(\w+)\}/g, (_, n) => (p[n] ?? '')) : s;
  };
  const form = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  return {
    lang, t, num,
    esc: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    tr: (v) => (v && typeof v === 'object' ? v[lang] || v.en || '' : String(v || '')),
    plural: (base, n, params) => t(`${base}.${form(n)}`, { ...params, n: num(n) }),
    money: (n) => `${n} EGP`,
    sep: () => (lang === 'ar' ? '، ' : ' · '),
  };
}
function today(data, { roles = ['catalogue'], lang = 'ar', can = () => true } = {}) {
  const window = { POD: fakePod(lang) };
  vm.runInNewContext(read('js/admin-today.js'), { window, Intl, Date });
  const box = { innerHTML: '' };
  window.AdminToday.render(box, data, { roles, can });
  return box.innerHTML;
}
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const name = (en, ar) => ({ en, ar });
const quiet = { orders: 0, top: [], least: [{ id: 'pillow', name: name('Pillow', 'مخدة'), pieces: 0 }], complaints: [], reason: null, designs: [] };
const busy = {
  orders: 12,
  top: [{ id: 'tshirt', name: name('Classic T-shirt', 'تيشيرت كلاسيك'), pieces: 640 }, { id: 'mug', name: name('Mug', 'مج سيراميك'), pieces: 410 }],
  least: [{ id: 'pillow', name: name('Pillow', 'مخدة مربعة'), pieces: 0 }, { id: 'bag', name: name('Bag', 'شنطة قماش'), pieces: 2 }],
  complaints: [{ id: 'kids', name: name('Kids T-shirt', 'تيشيرت أطفال'), n: 3 }, { id: 'magic', name: name('Magic mug', 'مج سحري'), n: 2 }],
  reason: 'print',
  designs: [{ id: 'bd', name: name('Happy birthday Sara', 'عيد ميلاد سعيد يا سارة'), n: 34 }, { id: 'tree', name: name('Christmas tree', 'شجرة الكريسماس'), n: 21 }],
};
const data = (now, month = busy) => ({
  counts: { productsLive: now.live, designs: now.designs, noPhoto: now.noPhoto, pausedDesigns: 0, myPending: 0 },
  catalogue: { now, periods: { today: quiet, week: busy, month, year: busy } },
  mine: [],
});
const card = (html) => (html.match(/<div class="na-card tn-card tc-card[^"]*" data-today-catalogue>[\s\S]*$/) || [''])[0];
// (The card without the line it folds into on a phone, and that line.)
const FOLD_H = /<h2 class="na-h2 tn-fold-h">[\s\S]*?<\/h2>/;
const body = (html) => card(html).replace(FOLD_H, '');
const line = (html) => text((html.match(FOLD_H) || [''])[0].replace(/<span class="tn-fold-sep">([^<]*)<\/span>/g, '$1'));

test('the tiles: the four numbers, the no-photo one in the warning colour, each opening its list; no designs tile without designs', () => {
  const html = today(data({ live: 121, off: 4, noPhoto: 7, designs: 718 }));
  assert.match(html, /<button type="button" class="tn-n tc-n" data-tc="live" data-go="products" data-tc-pick="filter:live"><b>١٢١<\/b><span>منتج شغال على الموقع<\/span><\/button>/);
  assert.match(html, /data-tc="off" data-go="products" data-tc-pick="filter:paused"><b>٤<\/b><span>منتج متوقف<\/span>/);
  assert.match(html, /class="tn-n tc-n warn" data-tc="noPhoto" data-go="products" data-tc-pick="need:photo"><b>٧<\/b><span>منتج من غير صورة<\/span>/);
  assert.match(html, /data-tc="designs" data-go="library"><b>٧١٨<\/b><span>تصميم جاهز شغال<\/span>/);
  assert.match(text(html), /الأرقام المنتجات والتصميمات دلوقتي/);
  // Nothing without a photo: the plain colour.
  assert.match(today(data({ live: 1, off: 0, noPhoto: 0, designs: 2 })), /class="tn-n tc-n" data-tc="noPhoto"/);
  // No ready designs for this person (no library.view): three tiles.
  const three = today(data({ live: 1, off: 0, noPhoto: 0 }));
  assert.doesNotMatch(three, /data-tc="designs"|data-tc-designs/);
  assert.match(three, /tc-three-tiles/);
  // Someone who can't open Products: the numbers, not buttons.
  assert.match(today(data({ live: 1, off: 0, noPhoto: 0, designs: 2 }), { can: (tab) => tab !== 'products' }), /<div class="tn-n tc-n" data-tc="live">/);
});

test('a period: the three boxes as drawn, its designs line in its own words; one with no orders: one quiet line', () => {
  const html = card(today(data({ live: 121, off: 4, noPhoto: 7, designs: 718 })));
  const month = text((html.match(/<div class="tc-period" data-tn-row="month">[\s\S]*?(?=<div class="tc-period"|$)/) || [''])[0]);
  assert.match(month, /^الأكتر مبيعًا بعدد القطع ١\. تيشيرت كلاسيك ٦٤٠ قطعة ٢\. مج سيراميك ٤١٠ الأقل مبيعًا منتجات شغالة على الموقع من أكتر من ٣٠ يوم مخدة مربعة ٠ شنطة قماش ٢ العملاء بيشتكوا منها أكتر من «مشاكل العملاء» تيشيرت أطفال ٣ شكاوي مج سحري ٢ أكتر سبب الطباعة مش زي التصميم والتصميمات الجاهزة الأكتر استخدامًا في الطلبات الشهر ده: «عيد ميلاد سعيد يا سارة» \(٣٤\)، «شجرة الكريسماس» \(٢١\)$/);
  // The first complaint and a 0 in red; a product's name opens it.
  assert.match(html, /<b class="red">٣ شكاوي<\/b>/);
  assert.match(html, /<b class="red">٠<\/b>/);
  assert.match(html, /<button type="button" class="tc-li" data-tc-product="tshirt" data-go="products" data-tc-pick="product:tshirt">/);
  // The month shown first; the others there, hidden; the year's line says «السنة دي».
  assert.match(html, /data-tn-period="month">الشهر ده<\/button>/);
  assert.match(html, /class="na-chip on" aria-pressed="true" data-tn-period="month"/);
  assert.match(html, /<div class="tc-period" data-tn-row="year" hidden>[\s\S]*في الطلبات السنة دي:/);
  // Today had no orders: one quiet line instead of the boxes and the designs line.
  assert.match(html, /<div class="tc-period" data-tn-row="today" hidden><p class="tc-quiet" data-tc-quiet>مفيش طلبات في الفترة دي<\/p><\/div>/);
  // No money anywhere.
  assert.doesNotMatch(card(html), /EGP|ج\.م/);
});

test('«نظرة سريعة» leaves out the products and designs for whoever has the card, and keeps them otherwise', () => {
  const withCard = today(data({ live: 121, off: 4, noPhoto: 7, designs: 718 }));
  assert.doesNotMatch(withCard, /data-num="productsLive"|data-num="designs"|نظرة سريعة/);
  const d = data({ live: 121, off: 4, noPhoto: 7, designs: 718 });
  delete d.catalogue;
  const without = today(d);
  assert.match(without, /data-num="productsLive"/);
  assert.match(without, /data-num="designs"/);
  assert.doesNotMatch(without, /data-today-catalogue/);
});

test('English: the same card in English words and digits', () => {
  const html = card(today(data({ live: 121, off: 4, noPhoto: 7, designs: 718 }), { lang: 'en' }));
  const all = text(body(html));
  assert.match(all, /^The numbers Products and designs now 121 products live on the site 4 products paused 7 products without a photo 718 ready designs live Today This week This month This year/);
  assert.match(all, /Best sellers by pieces 1\. Classic T-shirt 640 pieces 2\. Mug 410/);
  assert.match(all, /Customers complain about these most from “Customer problems” Kids T-shirt 3 complaints Magic mug 2 Most common reason The print doesn't match the design/);
  assert.match(all, /And the ready designs used most in orders this month: “Happy birthday Sara” \(34\), “Christmas tree” \(21\)/);
  assert.match(all, /No orders in this period/);
  assert.doesNotMatch(all, /[؀-ۿ]/);
});

test('the words: every tc.* text in English and Egyptian Arabic, with the same {placeholders}', () => {
  const used = new Set((read('js/admin-today.js').match(/'(?:tc|st|prb|tn)\.[A-Za-z0-9.]+'/g) || []).map((s) => s.slice(1, -1)));
  for (const k of ['tc.complaints.one', 'tc.complaints.two', 'tc.complaints.few', 'tc.complaints.many', 'tc.when.today', 'tc.when.week', 'tc.when.month', 'tc.when.year', 'st.pieces.one', 'st.pieces.many']) used.add(k);
  for (const k of used) {
    if (k.endsWith('.') || (!ALL[k] && ALL[`${k}.one`])) continue;
    const v = ALL[k];
    assert.ok(Array.isArray(v) && v[0] && v[1], k);
    const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    assert.strictEqual(holes(v[0]), holes(v[1]), k);
    assert.doesNotMatch(v[0], /[؀-ۿ]/, `${k}: English`);
    assert.match(v[1], /[؀-ۿ]/, `${k}: Arabic`);
    assert.doesNotMatch(v[1], /·/, `${k}: no "·" in Arabic`);
  }
});

test('on a phone the card folds into one line (issue #134): the live products, the ones with no photo, the ready designs', () => {
  const ar = card(today(data({ live: 121, off: 4, noPhoto: 0, designs: 674 })));
  assert.match(ar, /^<div class="na-card tn-card tc-card tn-foldable tn-shut" data-today-catalogue><h2 class="na-h2 tn-fold-h"><button type="button" class="tn-fold" data-tn-fold aria-expanded="false" aria-controls="tc-body" aria-labelledby="tc-fold-t" aria-describedby="tc-fold-n">/);
  assert.strictEqual(line(ar), 'الأرقام ١٢١ منتج على الموقع، ٠ من غير صورة، ٦٧٤ تصميم جاهز');
  // Each number with its words and the separator after it, one piece: the line breaks only between them.
  assert.match(ar, /<span class="tn-fold-i"><b>١٢١<\/b> منتج على الموقع<span class="tn-fold-sep">،<\/span><\/span> <span class="tn-fold-i"><b>٠<\/b> من غير صورة<span class="tn-fold-sep">،<\/span><\/span> <span class="tn-fold-i"><b>٦٧٤<\/b> تصميم جاهز<\/span><\/span>/);
  // The card itself under it, its body opened by the line; on a phone the title is said once, on the line.
  assert.match(ar, /<div class="tn-body" id="tc-body"><h2 class="na-h2 tn-h tn-h-bare"><span>الأرقام<\/span><\/h2>/);
  const en = card(today(data({ live: 121, off: 4, noPhoto: 7, designs: 674 }), { lang: 'en' }));
  assert.strictEqual(line(en), 'The numbers 121 products live · 7 without a photo · 674 ready designs');
  assert.match(en, /<span class="tn-fold-i"><b>121<\/b> products live<span class="tn-fold-sep"> ·<\/span><\/span> <span class="tn-fold-i">/);
  // No ready designs for this person: two numbers.
  assert.strictEqual(line(card(today(data({ live: 1, off: 0, noPhoto: 0 })))), 'الأرقام ١ منتج على الموقع، ٠ من غير صورة');
});
