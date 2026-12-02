'use strict';

// «الدفاتر» screens' pure helpers and words (public/js/admin-books.js, public/js/i18n-admin-books.js;
// docs/accounting/how-it-works.md §2). Who sees which tab (§7: Finance never setup; Operations none), the phone's four
// most used then «المزيد» (#142), the opening's balance check as the server makes it, the manual entry's sums, the
// months that may be closed; every word in both languages with the same {placeholders}, Egyptian Arabic, the shop's
// wording rules (§12), and every key the screen uses has its words.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const SRC = read('js/admin-books.js');
const ALL_SRC = ['js/admin-books.js', 'js/admin-books-boxes.js', 'js/admin-books-receipts.js', 'js/admin-books-cheques.js', 'js/admin-books-payroll.js', 'js/admin-books-partners.js'].map(read).join('\n');
const window = { POD_AMOUNT: require('../public/js/amount-text.js') };
vm.runInNewContext(SRC, { window, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, encodeURIComponent });
const B = window.AdminBooks;
const H = B.helpers;
const plain = (x) => JSON.parse(JSON.stringify(x));
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  vm.runInNewContext(read('js/i18n-admin-books.js'), { window: w });
  return w.POD_STRINGS;
})();
const ledger = require('../src/ledger');

test('loads without a page: the helpers only', () => {
  assert.strictEqual(typeof H.viewsFor, 'function');
  assert.strictEqual(B.init, undefined, 'the screen part needs a page');
});

test('§7 the tabs each person sees: Management all built ones, Finance no setup, Operations none', () => {
  const ids = (perms) => plain(H.viewsFor((p) => perms.includes(p))).map((v) => v.id);
  const all = ['books.view', 'books.edit', 'boxes.review', 'payroll', 'books.setup'];
  assert.deepStrictEqual(ids(all), ['home', 'boxes', 'receipts', 'cheques', 'payroll', 'partners', 'reports', 'setup'], 'stages 1 to 5, in the picture\'s order');
  assert.deepStrictEqual(ids(['books.view', 'books.edit']), ['home', 'boxes', 'receipts', 'cheques', 'reports'], 'Finance');
  assert.deepStrictEqual(ids(['orders.view', 'production']), [], 'Operations');
  // Every tab of the picture is there, in its order, Management-only where the picture says so.
  assert.deepStrictEqual(plain(H.VIEWS).map((v) => v.id), ['home', 'boxes', 'receipts', 'cheques', 'payroll', 'partners', 'reports', 'setup']);
  assert.deepStrictEqual(plain(H.VIEWS).filter((v) => v.mgmt).map((v) => v.id), ['payroll', 'partners', 'setup']);
});

test('#142 on a phone: the four most used, then «المزيد» with the rest; the chosen one always shows', () => {
  const v = (ids) => ids.map((id) => ({ id }));
  const all = v(['home', 'boxes', 'receipts', 'cheques', 'payroll', 'partners', 'reports', 'setup']);
  assert.deepStrictEqual(plain(H.phoneSplit(all, 'home')), { shown: ['home', 'boxes', 'receipts', 'reports'], more: ['cheques', 'payroll', 'partners', 'setup'] });
  const chosen = plain(H.phoneSplit(all, 'setup'));
  assert.ok(chosen.shown.includes('setup') && chosen.shown.length === 4 && !chosen.more.includes('setup'));
  assert.deepStrictEqual(plain(H.phoneSplit(v(['home', 'reports', 'setup']), 'home')), { shown: ['home', 'reports', 'setup'], more: [] }, 'three fit: no «المزيد»');
});

test('D-18 the opening\'s balance check: the same answer as the server\'s, in any digits', () => {
  const form = { places: { cash: '٢٠٬٠٠٠', bank: '35,000' }, owed: [{ name: 'x', amount: '3000' }], parties: { s1: '12000' }, capital: { ezzat: '23000', sherif: '23000' } };
  const x = plain(H.openingSums(form, {}));
  assert.deepStrictEqual([x.have, x.owe, x.capital, x.diff, x.balanced], [58000, 12000, 46000, 0, true]);
  const withAuto = plain(H.openingSums(form, { 1300: 1500, 2300: -1500 }));
  assert.strictEqual(withAuto.balanced, true, 'the worked-out lines count on their sides');
  const off = plain(H.openingSums({ ...form, capital: { ezzat: '20000' } }, {}));
  assert.deepStrictEqual([off.balanced, off.diff], [false, 26000]);
  assert.strictEqual(plain(H.openingSums({ ...form, places: { cash: 'abc' } }, {})).bad, 'place-cash');
  // As the server checks it.
  const lines = [{ side: 'debit', amount: 20000 }, { side: 'debit', amount: 35000 }, { side: 'debit', amount: 3000 }, { side: 'credit', amount: 12000 }, { side: 'credit', amount: 23000 }, { side: 'credit', amount: 23000 }];
  assert.strictEqual(ledger.openingCheck({}, lines, {}).balanced, true);
});

test('a manual entry\'s sums: each line a debit or a credit, balanced and above zero', () => {
  assert.deepStrictEqual(plain(H.manualSums([{ account: '6950', debit: '100', credit: '' }, { account: '1101', debit: '', credit: '١٠٠' }])), { debit: 100, credit: 100, diff: 0, balanced: true, bad: false });
  assert.strictEqual(plain(H.manualSums([{ account: '6950', debit: '100', credit: '100' }, { account: '1101', debit: '', credit: '' }])).balanced, false, 'both on one line');
  assert.strictEqual(plain(H.manualSums([{ account: '', debit: '100', credit: '' }, { account: '1101', debit: '', credit: '100' }])).balanced, false, 'no account');
  assert.strictEqual(plain(H.manualSums([{ account: '6950', debit: '', credit: '' }])).balanced, false, 'nothing');
});

test('D-3 the months that may be closed: the last 18 that ended, newest first, across the year', () => {
  const m = plain(H.closableMonths('2027-01-10'));
  assert.strictEqual(m.length, 18);
  assert.deepStrictEqual(m.slice(0, 3), ['2026-12', '2026-11', '2026-10']);
  assert.ok(!m.includes('2027-01'), 'not the month still running');
});

test('periods ask the server the same way as the reports\' chips', () => {
  assert.strictEqual(H.periodQuery('month'), 'period=month');
  assert.strictEqual(H.periodQuery('custom', '2026-12-01', '2026-12-15'), 'period=custom&from=2026-12-01&to=2026-12-15');
  assert.deepStrictEqual(plain(H.PERIODS), ['month', 'lastMonth', 'year', 'custom']);
  assert.deepStrictEqual(plain(H.REPORTS), ['income', 'balance', 'ledger', 'trial']);
});

test('§12 the words: both languages, the same {placeholders}, Egyptian Arabic and the shop\'s wording', () => {
  const keys = Object.keys(WORDS).filter((k) => k.startsWith('bk.'));
  assert.ok(keys.length > 150);
  for (const k of keys) {
    const [en, ar] = WORDS[k];
    assert.ok(en && ar, `${k} in both`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(',');
    assert.strictEqual(ph(en), ph(ar), `${k}: the same placeholders`);
    assert.ok(!/محل|المتجر|الزبون/.test(ar), `${k}: «الموقع», «العميل»`);
    assert.ok(!/\bshop\b|\bstore\b/i.test(en) || /shop'?s|site/i.test(en), `${k}: "the site"`);
    assert.ok(!/· ?[0-9٠-٩]|[0-9٠-٩] ?·/.test(ar), `${k}: no «·» by a digit in Arabic`);
  }
  // Suppliers only sell blanks and materials; printers & workshops make the work (CLAUDE.md, 30 Nov).
  for (const k of keys) assert.ok(!/مورد/.test(WORDS[k][1]) || /مورد.*(مطبعة|المطابع)|الموردين والمطابع|^مورد$|بند|المورد أو المطبعة/.test(WORDS[k][1]) || k === 'bk.op.supplier', `${k}: a supplier is never a printer`);
});

test('every word key the screen uses has its words', () => {
  const used = new Set([...ALL_SRC.matchAll(/'(bk\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]));
  for (const c of ['all', 'waiting', 'approved', 'rejected']) used.add(`bk.box.chip.${c}`);
  for (const c of ['waiting', 'approved', 'rejected']) used.add(`bk.box.st.${c}`);
  for (const c of ['waiting', 'approved', 'rejected', 'request', 'refused']) used.add(`bk.my.st.${c}`);
  for (const c of ['all', 'in', 'out', 'manual', 'waiting']) used.add(`bk.rc.chip.${c}`);
  for (const v of plain(H.VIEWS)) used.add(`bk.tab.${v.id}`);
  for (const v of ['home', 'reports', 'setup', 'boxes', 'receipts', 'cheques', 'payroll', 'partners']) used.add(`bk.lead.${v}`);
  for (const d of ['in', 'out']) for (const st of d === 'in' ? ['held', 'deposited', 'cleared', 'bounced'] : ['issued', 'cashed', 'bounced', 'cancelled']) used.add(`bk.cq.st.${d}.${st}`);
  for (const st of ['deposited', 'cleared', 'bounced', 'cashed', 'cancelled']) { used.add(`bk.cq.do.${st}`); used.add(`bk.cq.ask.${st}`); used.add(`bk.cq.askNote.${st}`); used.add(`bk.cq.done.${st}`); }
  for (const d of ['in', 'out']) used.add(`bk.cq.tab.${d}`);
  for (const p of plain(H.PERIODS)) used.add(`bk.per.${p}`);
  for (const r of plain(H.REPORTS)) used.add(`bk.rep.${r}`);
  for (const s of ['order', 'payment', 'refund', 'wallet', 'bill', 'supPayment', 'supReturn', 'jobCharge', 'stockMove', 'stockLot', 'cashMove', 'expense', 'manual', 'opening', 'salaries', 'boxMove', 'boxExpense', 'manualReceipt', 'cheque']) used.add(`bk.src.${s}`);
  for (const f of ['noAmount', 'cancelledOrder', 'noPartner']) used.add(`bk.flag.${f}`);
  for (const k of used) assert.ok(WORDS[k], `${k} has words`);
});
