'use strict';

// #280: every kind of line the books make has a «جاية من» name in both languages, so no line shows its code
// («bk.src.estimate», «bk.src.houseInvoice»). Every `{ type: '…' }` a ledger file makes is looked up.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const W = (() => { const window = { POD_STRINGS: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'public/js/i18n-admin-books.js'), 'utf8'), { window }); return window.POD_STRINGS; })();

test('every source type the books make has its name in both languages', () => {
  const files = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => /^(ledger|acct|wh).*\.js$/.test(f));
  const types = new Set();
  for (const f of files) for (const m of fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').matchAll(/\{ type: '([a-zA-Z]+)'/g)) types.add(m[1]);
  assert.ok(types.has('estimate') && types.has('houseInvoice'), [...types].join(' '));
  for (const k of types) {
    const v = W[`bk.src.${k}`];
    assert.ok(Array.isArray(v) && v[0] && v[1], `bk.src.${k} is missing`);
  }
  assert.deepStrictEqual([...W['bk.src.estimate']], ['Estimate / typed cost', 'تقدير / تكلفة مكتوبة']);
  assert.deepStrictEqual([...W['bk.src.houseInvoice']], ['Printer / workshop invoice', 'فاتورة مطبعة/ورشة']);
});
