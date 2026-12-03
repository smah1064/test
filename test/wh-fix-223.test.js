'use strict';

// «المخزن» QA #223: a count of pieces takes the forms the count of lines does (wh.lines.*): "1 piece", «قطعة واحدة»,
// «قطعتين», «٣ قطع», «١١ قطعة», never "1 pieces" or «٢ قطعة» (public/js/i18n-admin-warehouse-in.js wh.in.pieces.*, used by
// «استلام», «مرتجع من عميل», «قائمة الشراء» and «التقارير»). The same for the reports' count of hand-overs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PUB = path.join(__dirname, '../public/js');
const read = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const WORDS = (() => {
  const w = { POD_STRINGS: {} };
  for (const f of fs.readdirSync(PUB).filter((x) => /^i18n-admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))) vm.runInNewContext(read(f), { window: w });
  return w.POD_STRINGS;
})();
const pure = (file) => { const window = {}; vm.runInNewContext(read(file), { window, Intl, Number, String, Object, Array, Math }); return Object.values(window)[0].helpers; };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const said = (base, form, n, lang) => (WORDS[`${base}.${form}`] || ['?', '?'])[lang === 'ar' ? 1 : 0].replace('{n}', lang === 'ar' ? AR(n) : String(n));

test('#223 pieces counted take one / two / few / many forms, in both languages', () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(['one', 'two', 'few', 'many'].map((f) => WORDS[`wh.in.pieces.${f}`]))), [
    ['1 piece', 'قطعة واحدة'], ['2 pieces', 'قطعتين'], ['{n} pieces', '{n} قطع'], ['{n} pieces', '{n} قطعة'],
  ]);
  for (const file of ['admin-warehouse-buy.js', 'admin-warehouse-rep.js']) {
    const { formOf } = pure(file);
    assert.deepStrictEqual([1, 2, 3, 10, 11, 100, 0, 1.5, 2.25].map(formOf), ['one', 'two', 'few', 'few', 'many', 'many', 'many', 'many', 'many'], file);
    const p = (n, lang) => said('wh.in.pieces', formOf(n), n, lang);
    assert.deepStrictEqual([1, 2, 3, 11].map((n) => p(n, 'en')), ['1 piece', '2 pieces', '3 pieces', '11 pieces'], file);
    assert.deepStrictEqual([1, 2, 3, 11].map((n) => p(n, 'ar')), ['قطعة واحدة', 'قطعتين', '٣ قطع', '١١ قطعة'], file);
  }
  // The reports' hand-overs too ("1 hand-overs" before).
  const { formOf } = pure('admin-warehouse-rep.js');
  assert.deepStrictEqual([1, 2, 3, 12].map((n) => said('wh.rep.handovers', formOf(n), n, 'en')), ['1 hand-over', '2 hand-overs', '3 hand-overs', '12 hand-overs']);
  assert.deepStrictEqual([1, 2, 3, 12].map((n) => said('wh.rep.handovers', formOf(n), n, 'ar')), ['تسليم واحد', 'تسليمين', '٣ تسليمات', '١٢ تسليم']);
});

test('#223 no warehouse screen says a count of pieces with the one form left (wh.in.pieces, wh.rep.handovers)', () => {
  for (const f of fs.readdirSync(PUB).filter((x) => /^admin-warehouse(-[a-z0-9-]+)?\.js$/.test(x))) {
    const src = read(f);
    assert.ok(!/'wh\.in\.pieces'/.test(src), `${f}: wh.in.pieces has its forms now`);
    assert.ok(!/'wh\.rep\.handovers'/.test(src), `${f}: wh.rep.handovers has its forms now`);
  }
  assert.strictEqual(WORDS['wh.in.pieces'], undefined, 'the one-form word is gone');
});
