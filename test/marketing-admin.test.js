'use strict';

// «التسويق» stage 1: the tab's pure helpers (public/js/admin-marketing.js) and its words (i18n-admin-marketing.js).
const test = require('node:test');
const assert = require('node:assert');

global.window = {};
const { helpers: H } = require('../public/js/admin-marketing.js');

test('the path to purchase: widths against the first step, the drop only where fewer went on', () => {
  assert.deepStrictEqual(H.funnelRows([['visited', 200], ['product', 100], ['editor', 25], ['cart', 0], ['checkout', 0], ['ordered', 3], ['paid', 2]]),
    [['visited', 200, 100, null], ['product', 100, 50, 50], ['editor', 25, 13, 75], ['cart', 0, 0, 100], ['checkout', 0, 0, null], ['ordered', 3, 3, null], ['paid', 2, 3, 33]]);
  assert.deepStrictEqual(H.funnelRows([]), []);
});

test('a visit\'s length and a page\'s words', () => {
  const num = (n) => String(n);
  assert.strictEqual(H.duration(160, num, true), '2 د 40 ث');
  assert.strictEqual(H.duration(160, num, false), '2 m 40 s');
  assert.strictEqual(H.duration(5, num, false), '5 s');
  const name = (id) => (id === 'mug' ? 'Mug' : '');
  assert.deepStrictEqual(H.pageWords('/', name), ['mkt.page.home', {}]);
  assert.deepStrictEqual(H.pageWords('/product:mug', name), ['mkt.page.productOf', { name: 'Mug' }]);
  assert.deepStrictEqual(H.pageWords('/product:gone', name), ['mkt.page.productOf', { name: 'gone' }]);
  assert.deepStrictEqual(H.pageWords('/designs:ramadan', name), ['mkt.page.designsOf', { cat: 'ramadan' }]);
  assert.deepStrictEqual(H.pageWords('/cart', name), ['mkt.page.cart', {}]);
});

test('the words: both languages, the same placeholders, Egyptian Arabic; every page, channel and step has its words', () => {
  window.POD_STRINGS = {};
  require('../public/js/i18n-admin-marketing.js');
  const S = window.POD_STRINGS;
  for (const [k, v] of Object.entries(S)) {
    const [en, ar] = v;
    assert.ok(en && ar, k);
    // (Arabic's one and two say the number in the word: «مرتين», «طلبين», «من ساعة».)
    if (!/\.(one|two)$/.test(k)) assert.deepStrictEqual((en.match(/\{\w+\}/g) || []).sort(), (ar.match(/\{\w+\}/g) || []).sort(), `${k}: same placeholders`);
    assert.doesNotMatch(ar, /محل|المتجر|الزبون|سيتم|يمكنك|لا يوجد|حاليًا|تعذر/, k);
  }
  const { PAGES } = require('../src/marketing-routes');
  for (const p of PAGES) assert.ok(S[`mkt.page.${p === '/' ? 'home' : p.slice(1)}`], p);
  for (const c of H.CHANNELS) assert.ok(S[`mkt.ch.${c}`] && S[`mkt.chs.${c}`], c);
  for (const s of ['visited', 'product', 'editor', 'cart', 'checkout', 'ordered', 'paid']) assert.ok(S[`mkt.fun.${s}`], s);
  for (const s of H.SUBS) assert.ok(S[`mkt.tab.${s}`] && S[`mkt.lead.${s}`], s);
  for (const p of ['today', 'week', 'month', 'quarter', 'year', 'custom']) assert.ok(S[`mkt.when.${p}`], p);
  assert.deepStrictEqual(S['sh.marketing'], ['Marketing', 'التسويق']);
  assert.deepStrictEqual(S['sh.group.marketing'], ['Marketing', 'التسويق']);
});
