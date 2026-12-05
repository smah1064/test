'use strict';

// #282's texts that broke one of Management's written rules (W1–W3, W5, W6): a printer or workshop is never «مورد» and a
// workshop doesn't "print"; never plain «خامة»; nothing promises or mentions cash on delivery; a printer's or workshop's
// mistake is charged to them. And the storekeeper's phone bar lists only what that role opens.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const S = (() => { const window = {}; const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem() { return null; } } }; for (const f of ['i18n.js', 'i18n-admin-books.js', 'i18n-admin-tools.js', 'i18n-admin-finance.js']) vm.runInNewContext(read(`public/js/${f}`), ctx); return window.POD_STRINGS; })();

test('W1: a payment to a printer or workshop is tagged «مطبعة/ورشة» in «الخزنة والبنوك», never «مورد»', () => {
  assert.deepStrictEqual([...S['fin.tag.house']], ['Printer / workshop', 'مطبعة/ورشة']);
  assert.match(read('public/js/admin-finance.js'), /tag: t\(\/\^h-\/\.test\(String\(m\.partyId \|\| ''\)\) \? 'fin\.tag\.house' : 'fin\.tag\.supplier'\)/);
});

test('W2: workshops are named with printers, and nobody "prints" a product', () => {
  assert.deepStrictEqual([...S['tl.h.prints']], ['Makes {n}', 'بيعمل {n}']);
  assert.deepStrictEqual([...S['houses.mapTitle']], ['Who makes each product', 'مين بيعمل كل منتج']);
  assert.deepStrictEqual([...S['pr.bulkRemove']], ['Remove a printer or workshop from all', 'شيل مطبعة أو ورشة من كلهم']);
  assert.deepStrictEqual([...S['bk.src.supPayment']], ['Payment to a supplier, printer or workshop', 'دفعة لمورد أو مطبعة/ورشة']);
  assert.match(read('src/finance.js'), /'خامات سادة على المطبعة\/الورشة'/);
});

test('W3, W5, W6: no plain «خامة», no cash on delivery, a printer\'s mistake is theirs', () => {
  const app = read('src/app.js');
  assert.match(app, /materialId: enAr\('stock item', 'الصنف'\)/);
  assert.match(app, /`شال جرد صنف: /);
  assert.doesNotMatch(JSON.stringify(S), /تحصيل عند الاستلام|collect on delivery/);
  assert.match(S['fin.mt.remakeHint'][1], /لو الغلط من المطبعة أو الورشة، بيتحسب عليهم/);
});

test('the storekeeper\'s phone bar: only what that role opens (no «الإنتاج»)', () => {
  assert.match(read('public/js/admin.js'), /warehouse: \['today', 'warehouse'\] \}/);
});

test('F19–F21: the cards open the right place; the approvals count has the waiting transfers', () => {
  const today = read('public/js/admin-today.js');
  assert.match(today, /houseLate: \{[^}]*go: \{ tab: 'housejobs', chip: 'late' \}/);
  assert.match(today, /sampleArrived: \{[^}]*go: \{ tab: 'housejobs', chip: 'sampleIn' \}/);
  assert.match(today, /house: \{ icon: 'building', label: 'sh\.q\.house', go: \{ tab: 'queue' \} \}/);
  assert.match(read('public/js/admin.js'), /if \(g\.tab === 'housejobs' && window\.AdminHouseJobs && AdminHouseJobs\.chip\) AdminHouseJobs\.chip\(g\.chip \|\| 'all'\);/);
  assert.match(read('src/warehouse-routes.js'), /whControl\.returnsWaiting\(db\) \+ trans\.waitingGaps\(db\)\.length;/);
});

test('#283: the «رجعت ومستنية الفحص» card opens «الإنتاج» with its filter pressed, in view', () => {
  const today = read('public/js/admin-today.js');
  assert.match(today, /houseBack: \{[^}]*go: \{ tab: 'queue', qf: 'back' \}/);
  assert.match(today, /\$\{go\.qf \? ` data-go-qf="\$\{esc\(go\.qf\)\}"` : ''\}/);
  const admin = read('public/js/admin.js');
  assert.match(admin, /qf: b\.dataset\.goQf, wh: b\.dataset\.goWh, whOpts \}\);/);
  assert.match(admin, /if \(g\.tab === 'queue' && g\.qf && Q_PARTS\[g\.qf\] !== undefined\) qFilter = g\.qf;/);
  assert.match(admin, /on\.scrollIntoView\(\{ block: 'nearest', inline: 'center' \}\)/);
});

test('#291: one name for the customer\'s day, «معاد العميل»; the courier\'s day keeps «الاستلام المتوقع»', () => {
  const W = (() => { const window = {}; const ctx = { window, document: { addEventListener() {} }, localStorage: { getItem() { return null; } } }; for (const f of ['i18n.js', 'i18n-admin-shipping.js', 'i18n-admin-shell.js']) vm.runInNewContext(read(`public/js/${f}`), ctx); return window.POD_STRINGS; })();
  assert.deepStrictEqual([...W['of.sort.due']], ['Customer\'s day, soonest first', 'معاد العميل، الأقرب الأول']);
  assert.deepStrictEqual([...W['ord.custDay']], ['Customer\'s day: {date}', 'معاد العميل: {date}']);
  assert.deepStrictEqual([...W['sh.n.lateHint']], ['Past the customer\'s day', 'فات معاد العميل']);
  assert.deepStrictEqual([...W['delivery.by']], ['Expected by {date}', 'الاستلام المتوقع: {date}'], 'the cart\'s words and the courier\'s day: unchanged');
  assert.match(read('public/js/admin.js'), /t\(dueIsCourier\(o\) \? 'delivery\.by' : 'ord\.custDay', \{ date: POD\.day\(dueDay\(o\)\) \}\)/);
});
