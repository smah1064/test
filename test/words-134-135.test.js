'use strict';

// The words of issues #134 and #135 (1 Dec 2026). #135: English texts quote names with “…”, as the shop's other English
// texts do; Arabic keeps «…» (every English string in public/js/i18n*.js, and the expense-delete confirm in
// admin-accounts.js). #134: the statistics' "no change" note names the period, like the st.vs.* notes; the product
// page's two choices with a saved design say what each one opens. Browser tests: test/e2e/p134-product-stats.e2e.js and
// test/e2e/admin-today-numbers-fold.e2e.js.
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

test('#135: no English text uses «…»; the ones the issue listed say “…” and keep «…» in Arabic', () => {
  const bad = Object.entries(ALL).filter(([, v]) => Array.isArray(v) && /[«»]/.test(v[0])).map(([k]) => k);
  assert.deepStrictEqual(bad, []);
  const listed = {
    'ord.cancelAway': ['“At printers & workshops”', '«عند المطابع والورش»'],
    'houses.goHouses': ['“Printers & workshops”', '«المطابع والورش»'],
    'fin.hp.methodHint': ['“Any method”', '«أي طريقة»'],
    'giftDlg.noMats': ['“Can be given as a gift”', '«ينفع هدية»'],
    'st.list.complaints.sub': ['“Customer problems”', '«مشاكل العملاء»'],
    'st.h.lateNote': ['“Late”', '«اتأخر»'],
  };
  for (const [k, [en, ar]] of Object.entries(listed)) {
    assert.ok(ALL[k][0].includes(en), `${k}: ${ALL[k][0]}`);
    assert.ok(ALL[k][1].includes(ar), `${k}: ${ALL[k][1]}`);
  }
  // Every “ has its ”.
  for (const [k, v] of Object.entries(ALL)) if (Array.isArray(v)) assert.strictEqual((v[0].match(/“/g) || []).length, (v[0].match(/”/g) || []).length, k);
});

test('#135: the expense-delete confirm quotes the expense with “…” in English and «…» in Arabic', () => {
  const src = read('js/admin-accounts.js');
  const fn = src.slice(src.indexOf('async function deleteExpense'), src.indexOf('H.ask', src.indexOf('async function deleteExpense')));
  assert.match(fn, /const \[qa, qb\] = ar\(\) \? \['«', '»'\] : \['“', '”'\];/);
  // (The category's name from the categories' data since the books, #142 §3: catName.)
  assert.match(fn, /const what = `\$\{qa\}\$\{e\.description \|\| catName\(e\.category\)\}\$\{qb\}/);
  assert.doesNotMatch(fn, /`«\$\{/);
});

test('#134: "no change" names the period, like the st.vs.* notes', () => {
  const want = {
    today: ['same as yesterday', 'زي امبارح'],
    week: ['same as last week', 'زي الأسبوع اللي فات'],
    month: ['same as last month', 'زي الشهر اللي فات'],
    quarter: ['same as the 3 months before', 'زي الـ٣ شهور اللي قبلها'],
    year: ['same as last year', 'زي السنة اللي فاتت'],
    custom: ['same as the period before', 'زي المدة اللي قبلها'],
  };
  for (const [p, v] of Object.entries(want)) {
    assert.deepStrictEqual([...ALL[`st.same.${p}`]], v, p);
    assert.ok(ALL[`st.vs.${p}`], `st.vs.${p} is there too`);
  }
  assert.strictEqual(ALL['st.same'], undefined, 'the old «زي اللي قبلها» is gone');
  assert.match(read('js/admin-stats.js'), /t\('st\.same\.' \+ st\.period\)/);
});

test('#134: the product page\'s choices with a saved design say what each opens; with none, «صمّم من الصفر» as it was', () => {
  assert.deepStrictEqual([...ALL['pp.continueText']], ['Open your saved design and carry on where you left off.', 'افتح تصميمك المحفوظ وكمّل من مكان ما وقفت.']);
  assert.deepStrictEqual([...ALL['pp.newOneText']], ['A blank product: add your text, photos and shapes. Your saved design stays as it is.', 'منتج فاضي: ضيف كلامك وصورك وأشكالك. تصميمك المحفوظ هيفضل زي ما هو.']);
  assert.deepStrictEqual([...ALL['pp.scratchText']], ['Open the designer with a blank product: add your text, photos and shapes.', 'افتح المصمم على منتج فاضي: ضيف كلامك وصورك وأشكالك.']);
  assert.match(read('js/product.js'), /\$\('pp-scratch-text'\)\.textContent = t\(hasDraft \? 'pp\.continueText' : 'pp\.scratchText'\);/);
  assert.match(read('product.html'), /<span class="muted small" id="pp-scratch-text"><\/span>/);
});
