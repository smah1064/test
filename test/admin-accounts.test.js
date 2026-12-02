'use strict';

// Accounts, stage 3 of the dashboard redesign (#67; public/js/admin-accounts.js): the pure helpers the screen uses
// (periods in Cairo days, a custom period the wrong way round, prices typed in any digits, the profit of one piece as
// typed, the prices list's chips and search, a team member's requests that still wait) and its words
// (public/js/i18n-admin-accounts.js): both languages, the same {placeholders}, Egyptian Arabic, «الإدارة» /
// "Management", never «محل», no "·" by a digit, nothing about VAT or cash on delivery. Every question in the page.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const SRC = read('js/admin-accounts.js');
const H = (() => {
  const window = {};
  vm.runInNewContext(SRC, { window, Intl, Date, Math, Number, String, Object, Array, JSON, Set, Map });
  return window.AdminAccounts.helpers;
})();
const plain = (x) => JSON.parse(JSON.stringify(x));
const S = (() => {
  const window = {};
  window.window = window;
  const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem: () => null } };
  const files = fs.readdirSync(path.join(__dirname, '../public/js')).filter((f) => /^i18n-.*\.js$/.test(f));
  for (const f of ['i18n.js', ...files]) vm.runInNewContext(read(`js/${f}`), ctx);
  return window.POD_STRINGS;
})();
const OWN = (() => {
  const window = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-accounts.js'), { window });
  return window.POD_STRINGS;
})();

test('periods: Cairo days, last month across the new year, chosen dates; a start after its end is said', () => {
  assert.deepStrictEqual(plain(H.periodRange('month', {}, '2026-11-29')), ['2026-11-01', '2026-11-29']);
  assert.deepStrictEqual(plain(H.periodRange('lastMonth', {}, '2026-11-29')), ['2026-10-01', '2026-10-31']);
  assert.deepStrictEqual(plain(H.periodRange('lastMonth', {}, '2027-01-05')), ['2026-12-01', '2026-12-31']);
  assert.deepStrictEqual(plain(H.periodRange('lastMonth', {}, '2028-03-10')), ['2028-02-01', '2028-02-29'], 'a leap year');
  assert.deepStrictEqual(plain(H.periodRange('year', {}, '2026-11-29')), ['2026-01-01', '2026-11-29']);
  assert.deepStrictEqual(plain(H.periodRange('all', {}, '2026-11-29')), ['', '']);
  assert.deepStrictEqual(plain(H.periodRange('custom', { from: '2026-11-03', to: '2026-11-09' })), ['2026-11-03', '2026-11-09']);
  assert.match(H.ymd(new Date('2026-11-29T23:30:00Z')), /^2026-11-30$/, 'half past one in Cairo is the next day');
  assert.strictEqual(H.rangeBackwards({ period: 'custom', from: '2026-11-20', to: '2026-11-01' }), true);
  assert.strictEqual(H.rangeBackwards({ period: 'custom', from: '2026-11-01', to: '2026-11-20' }), false);
  assert.strictEqual(H.rangeBackwards({ period: 'month', from: '2026-11-20', to: '2026-11-01' }), false);
});

test('prices typed in any digits; an empty box is not 0; the profit of one piece as typed', () => {
  assert.strictEqual(H.priceNum('٤٥٠'), 450);
  assert.strictEqual(H.priceNum('۱۲٫۵'), 12.5);
  assert.strictEqual(H.priceNum('−٢٠'), -20);
  assert.strictEqual(H.priceNum(''), '');
  assert.ok(Number.isNaN(H.priceNum('١٥ج')));
  assert.strictEqual(H.priceMin('basePrice'), 1);
  assert.strictEqual(H.priceMin('blank'), 0);
  assert.strictEqual(H.priceMin('size:XL'), -100000, 'a size may take an amount off');
  const tee = { basePrice: 450, refSize: 'M', sizes: [{ id: 'S', surcharge: -20, costExtra: 0 }, { id: 'M', surcharge: 0, costExtra: 0 }], costs: { blank: 160, printFirst: 45, other: 12 } };
  assert.deepStrictEqual(plain(H.unitProfit(tee)), { known: true, price: 450, cost: 217, profit: 233, margin: 51.8 });
  assert.strictEqual(H.unitProfit(tee, { basePrice: '٥٠٠' }).profit, 283);
  assert.strictEqual(H.unitProfit(tee, { 'size:M': '٥٠', 'sizecost:M': '١٠' }).profit, 273, 'the reference size counts');
  assert.strictEqual(H.unitProfit(tee, { other: '' }).known, false);
  assert.strictEqual(H.unitProfit(tee, { other: 'abc' }).known, false);
});

test('prices list: category chips, «من غير تكاليف», a search by either name or the id; a product typed in stays', () => {
  const d = {
    categories: [{ id: 'apparel' }, { id: 'home' }],
    products: [
      { id: 'mug', category: 'home', name: { en: 'Ceramic mug', ar: 'مج سيراميك' }, costsSet: true },
      { id: 'tshirt', category: 'apparel', name: { en: 'Classic T-shirt', ar: 'تيشيرت كلاسيك' }, costsSet: false },
      { id: 'hoodie', category: 'apparel', name: { en: 'Hoodie', ar: 'هودي' }, costsSet: false },
    ],
  };
  const ids = (o) => H.filterPrices(d, o).map((p) => p.id);
  assert.deepStrictEqual(ids({}), ['tshirt', 'hoodie', 'mug'], 'in the categories\' order');
  assert.deepStrictEqual(ids({ cat: 'nocost' }), ['tshirt', 'hoodie']);
  assert.deepStrictEqual(ids({ cat: 'home' }), ['mug']);
  assert.deepStrictEqual(ids({ q: 'مج' }), ['mug']);
  assert.deepStrictEqual(ids({ q: 'HOOD' }), ['hoodie']);
  assert.deepStrictEqual(ids({ q: 'tshirt' }), ['tshirt']);
  assert.deepStrictEqual(ids({ q: 'zzz' }), []);
  assert.deepStrictEqual(ids({ q: 'zzz', edited: (id) => id === 'mug' }), ['mug'], 'typed in and not saved: still in sight');
});

test("a team member's requests that wait: expenses, deletes, prices, delivery prices, the courier's cost", () => {
  const w = H.waitingOf([
    { id: 'a1', status: 'pending', method: 'POST', path: '/api/admin/expenses', details: { amount: 1200 } },
    { id: 'a2', status: 'pending', method: 'DELETE', path: '/api/admin/expenses/e-9' },
    { id: 'a3', status: 'applying', method: 'PUT', path: '/api/admin/pricing/mug' },
    { id: 'a4', status: 'pending', method: 'PUT', path: '/api/admin/delivery-prices' },
    { id: 'a5', status: 'pending', method: 'PUT', path: '/api/admin/accounts/settings' },
    { id: 'a6', status: 'rejected', method: 'POST', path: '/api/admin/expenses' },
    { id: 'a7', status: 'pending', method: 'POST', path: '/api/admin/coupons' },
  ]);
  assert.deepStrictEqual(plain(w.expenses.map((a) => a.id)), ['a1']);
  assert.strictEqual(w.deletes['e-9'].id, 'a2');
  assert.strictEqual(w.prices.mug.id, 'a3');
  assert.strictEqual(w.delivery.id, 'a4');
  assert.strictEqual(w.ship.id, 'a5');
});

test('the words: English and Egyptian Arabic, the same {placeholders}, «الإدارة», never «محل», no "·" by a digit', () => {
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(OWN)) {
    assert.ok(Array.isArray(v) && v.length === 2 && v[0] && v[1], k);
    assert.strictEqual(holes(v[0]), holes(v[1]), k);
    assert.match(v[1], /[؀-ۿ]/, `${k} is Arabic`);
    assert.doesNotMatch(v[0], /[؀-ۿ]/, `${k} is English`);
    assert.doesNotMatch(v[1], /محل|صاحب الموقع|ضريبة|عند الاستلام/, k);
    assert.doesNotMatch(v[0], /\bowner\b|\bVAT\b|cash on delivery/i, k);
    assert.doesNotMatch(v[1], /·/, `${k}: the Arabic comma, never "·"`);
  }
  // The approved wording (money/README.md, "Wording").
  assert.deepStrictEqual(Array.from(OWN['acc.excel']), ['Download for Excel', 'نزّل ملف إكسل']);
  assert.deepStrictEqual(Array.from(OWN['acc.making']), ['Product and making costs', 'تكلفة المنتجات والتنفيذ']);
  assert.deepStrictEqual(Array.from(OWN['acc.courier']), ['Usual courier cost per order', 'تكلفة المندوب المعتادة للطلب']);
  assert.deepStrictEqual(Array.from(OWN['acc.dlv.freeHint']), ['Type 0 and delivery is free on every order.', 'لو كتبت صفر: التوصيل يبقى مجاني لكل الطلبات.']);
  assert.deepStrictEqual(Array.from(OWN['acc.tag.wait']), ['Waiting for Management', 'مستني موافقة الإدارة']);
  assert.strictEqual(OWN['acc.nUnsaved.two'][1], 'منتجين لسه ما اتحفظوش');
  assert.strictEqual(S['acc.marginShort'][1], '{v}٪');
});

test('every word the screen asks for exists, in both languages', () => {
  const keys = new Set([...SRC.matchAll(/'((?:acc|dlvp|paySet|houses|admin|cu|me)\.[\w.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')));
  // (Counted words: their four forms.)
  const counted = new Set([...SRC.matchAll(/plural\('([\w.]+)'/g)].map((m) => m[1]));
  for (const k of keys) {
    if (counted.has(k)) for (const f of ['one', 'two', 'few', 'many']) assert.ok(S[`${k}.${f}`], `${k}.${f}`);
    else assert.ok(S[k] && S[k][0] && S[k][1], k);
  }
  for (const p of ['month', 'lastMonth', 'year', 'all', 'custom']) { assert.ok(S[`acc.period.${p}`], p); assert.ok(S[`acc.paidIn.${p}`], p); }
  for (const c of ['materials', 'printing', 'shipping', 'marketing', 'rent', 'salaries', 'equipment', 'other']) assert.ok(S[`acc.cat.${c}`], c);
  assert.ok(keys.size > 80, String(keys.size));
});

test('every question on this screen is the page\'s own (no confirm, prompt or alert), and the frame is in admin.html', () => {
  assert.doesNotMatch(SRC, /\b(confirm|prompt|alert)\(/);
  const ADMIN = read('js/admin.js');
  assert.doesNotMatch(ADMIN, /confirm\(t\('(acc|dlvp)\./, 'nothing of Accounts left in admin.js');
  assert.match(ADMIN, /if \(tab === 'accounts' && next !== 'accounts' && window\.AdminAccounts && !\(await AdminAccounts\.mayLeave\(\)\)\) \{/);
  const html = read('admin.html');
  const tab = html.slice(html.indexOf('<section id="tab-accounts"'), html.indexOf('<section id="tab-preview"'));
  for (const v of ['overview', 'prices', 'expenses', 'settings']) assert.match(tab, new RegExp(`data-acc-view="${v}"`), v);
  for (const id of ['acc-ship-cost', 'exp-amount', 'dlvp-flat', 'dlvp-free', 'dlvp-express', 'payset-hold']) assert.match(tab, new RegExp(`<input type="text" inputmode="(decimal|numeric)"[^>]*id="${id}"[^>]*data-num`), id);
  assert.doesNotMatch(tab, /type="number"/);
  assert.match(html, /<link rel="stylesheet" href="\/css\/admin-accounts\.css">/);
  assert.match(html, /<script src="\/js\/i18n-admin-accounts\.js"><\/script>/);
  assert.ok(html.indexOf('/js/admin-accounts.js') < html.indexOf('/js/admin.js"'), 'before admin.js');
  // Phones: the parts in one row with short names, the Save bar above the bottom bar, 44 px to tap.
  const css = read('css/admin-accounts.css');
  assert.match(css, /\.acc-part \.short \{ display: inline; \}/);
  assert.match(css, /bottom: var\(--acc-under, calc\(60px \+ env\(safe-area-inset-bottom, 0px\)\)\)/);
});
