'use strict';
// One rule for every money box (QA #76): the dashboard's refund, transfer and credit boxes, its finance screens
// (purchase bills, supplier payments, the cash book) and the server all read what was typed the same way:
// "1,5" is 1.50 everywhere (it was 15 on the finance screens), "1,250" is 1,250, and "0x10", "1e3" are refused.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { amountText, commaAsDecimal } = require('../public/js/amount-text.js');
const finance = require('../src/finance');

const read = (f) => fs.readFileSync(path.join(__dirname, '../public/js', f), 'utf8');
const page = (() => {
  const window = { POD_AMOUNT: require('../public/js/amount-text.js') };
  vm.runInNewContext(read('admin-finance.js'), { window, URLSearchParams, Intl, Date, Math, JSON, Number, String, Object, Array, Set, Map, Promise });
  return window.AdminFinance.helpers;
})();
const problems = (() => {
  const sandbox = { window: { POD_AMOUNT: require('../public/js/amount-text.js') } };
  vm.runInNewContext(read('admin-problems.js'), sandbox);
  return sandbox.window.AdminProblems.helpers;
})();

// [typed, EGP] — null: refused.
const TABLE = [
  ['1,5', 1.5], ['1,50', 1.5], ['12,75', 12.75], ['1,250', 1250], ['12,500.50', 12500.5], ['1,250,000', 1250000],
  ['٤٢٣٫٥', 423.5], ['١٬٢٥٠٫٥', 1250.5], ['١٬٢٥٠', 1250], ['١٢ ٥٠٠', 12500], ['35', 35], ['0.5', 0.5],
  ['4 25', null], ['1 2', null], ['0x10', null], ['1e3', null], ['1,5000', null], ['1.2.3', null], ['12a', null], ['-50', null], ['', null],
];

test('the rule: a comma before three digits separates thousands; before one or two at the end it is the decimal mark', () => {
  for (const [typed, egp] of TABLE) {
    const x = amountText(typed);
    assert.strictEqual(x === null ? null : Number(x), egp, typed);
  }
  assert.strictEqual(amountText('-50', { signed: true }), '-50', 'a cash difference may be below zero');
});

test('the server, the finance screens and the refund box agree on every case (one rule: no tenfold difference)', () => {
  for (const [typed, egp] of TABLE) {
    const want = egp === null || egp < 0.01 ? undefined : egp;
    assert.strictEqual(finance.amountOf(typed), want, `server ${typed}`);
    assert.strictEqual(page.amountOf(typed), want, `finance screens ${typed}`);
    const r = problems.exactAmount(typed);
    if (egp === null || egp >= 1e7) assert.ok(Number.isNaN(r), `refund box ${typed}`);
    else assert.strictEqual(r, egp, `refund box ${typed}`);
  }
});

test('commaAsDecimal: only a comma read as the decimal mark, the one the finance screens ask about before saving (the owner\'s check-back)', () => {
  // Asked about: a single comma before one or two digits at the end, in any digits, with spaces or direction marks around.
  for (const typed of ['1,5', '1,50', '12,75', '12,5', '0,5', '7000,5', '١,٥', '۱,۵', ' 1,5 ', '\u200F1,50\u200F']) {
    assert.strictEqual(commaAsDecimal(typed), true, typed);
    assert.notStrictEqual(amountText(typed), null, `${typed} is an amount`);
  }
  // Not asked about: thousands commas, a point or «٫», no comma, and whatever is refused anyway.
  for (const typed of ['1,250', '12,500.50', '1,250,000', '1.5', '١٫٥', '١٬٢٥٠', '12 500', '15', '1,5000', '1,5,0', '1,2.5', ',5', '1,', '١٬٥', '1،5', '-1,5', '0x10', '1e3', 'abc', '']) {
    assert.strictEqual(commaAsDecimal(typed), false, typed);
  }
  for (const v of [1.5, 15, null, undefined, {}, ['1,5']]) assert.strictEqual(commaAsDecimal(v), false, String(v));
  // (A signed box, the cash book's difference: the same rule after the sign.)
  assert.strictEqual(commaAsDecimal('-1,5', { signed: true }), true);
  assert.strictEqual(commaAsDecimal('−1,5', { signed: true }), true);
  assert.strictEqual(commaAsDecimal('-1,250', { signed: true }), false);
  // It never changes what the amount is: true exactly when amountText read the comma as ".".
  for (const [typed] of TABLE) {
    const x = amountText(typed);
    const viaComma = x !== null && /,/.test(typed) && !/[.٫]/.test(typed) && Number(x) !== Number(typed.replace(/,/g, ''));
    assert.strictEqual(commaAsDecimal(typed), viaComma, typed);
  }
});
