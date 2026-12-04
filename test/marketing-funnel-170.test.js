'use strict';

// #170 (UI/UX review, 2 Dec; approved by the owner): «طريق الشراء» as a path. Each step counts the visitors who got
// this far or further; «عملوا طلب» and «دفعوا» are the orders of visitors the counter saw, with the others in a line
// under the box; orders still within their hold are «مستنيين الدفع», not «وقفوا هنا».
const test = require('node:test');
const assert = require('node:assert');
const { summarize } = require('../src/analytics-store');
const M = require('../src/marketing');

global.window = {};
const { helpers: H } = require('../public/js/admin-marketing.js');

const t0 = Date.parse('2026-12-02T10:00:00Z');
const MIN = 60e3;
const dayOf = (iso) => String(iso).slice(0, 10);

test('a visitor who goes home → a ready design → cart → checkout, with no product page, is on every step', () => {
  const T = summarize([
    { k: 'A', t: t0, e: 'view', p: '/' },
    { k: 'A', t: t0 + MIN, e: 'view', p: '/design' },
    { k: 'A', t: t0 + 2 * MIN, e: 'cart', p: '/design' },
    { k: 'A', t: t0 + 3 * MIN, e: 'view', p: '/cart' },
    { k: 'A', t: t0 + 4 * MIN, e: 'checkout', p: '/cart' },
    // B opened the designer straight away and left; C only looked at the home page.
    { k: 'B', t: t0, e: 'view', p: '/editor' },
    { k: 'C', t: t0, e: 'view', p: '/' },
  ]);
  assert.deepStrictEqual(T.funnel, { product: 2, editor: 2, cart: 1, checkout: 1 });
  assert.deepStrictEqual(T.keys, { A: 1, B: 1 }, 'the keys of those who took a step, not C');
});

const order = (id, designId, extra = {}) => ({ id, createdAt: '2026-12-02T11:00:00Z', customer: { phone: `010000000${id}` }, items: [{ designId, price: 100 }], total: 100, payment: { status: 'awaiting' }, ...extra });
const paid = { payment: { status: 'paid', paidAt: '2026-12-02T12:00:00Z' } };

test('orders: the visitors the counter saw who ordered make the last steps; other orders apart; waiting is not stopped', () => {
  const designs = { a1: { cartKey: 'A' }, a2: { cartKey: 'A' }, b1: { cartKey: 'B' }, c1: { cartKey: 'C' }, z1: { cartKey: 'Z' }, n1: {} };
  const orders = [
    order('1', 'a1'), // A: waiting for the money within its hold…
    order('2', 'a2', paid), // …and A's second order, paid: A paid
    order('3', 'b1'), // B: waiting
    order('4', 'c1', { cancelled: { auto: true, at: '2026-12-04T11:00:00Z' } }), // C: cancelled for not paying
    order('5', 'z1'), // a visitor the counter didn't see (another device)
    order('6', 'n1'), // a design saved before the counter: not seen
  ];
  const hit = (k, i) => [{ k, t: t0 + i, e: 'view', p: '/' }, { k, t: t0 + i + MIN, e: 'cart', p: '/design' }, { k, t: t0 + i + 2 * MIN, e: 'checkout', p: '/cart' }];
  const t = summarize([...hit('A', 0), ...hit('B', 10), ...hit('C', 20), { k: 'D', t: t0, e: 'view', p: '/' }]);
  const o = M.ordersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf, seenKeys: t.keys, designs });
  assert.deepStrictEqual(o.path, { ordered: 3, paid: 1, waiting: 1, expired: 1, unseen: 2 });
  const v = M.overview(t, o);
  assert.deepStrictEqual(v.funnel, [['visited', 4], ['product', 3], ['editor', 3], ['cart', 3], ['checkout', 3], ['ordered', 3], ['paid', 1]]);
  assert.deepStrictEqual(v.funnelMore, { waiting: 1, expired: 1, unseen: 2 });
  assert.strictEqual(v.totals.ordered, 6, 'the overview\'s own count of orders is every order');
  // More orders than visitors (the review's case): the bars still never grow going down.
  const one = summarize(hit('A', 0));
  const w = M.overview(one, M.ordersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf, seenKeys: one.keys, designs }));
  assert.deepStrictEqual(w.funnel.map(([, n]) => n), [1, 1, 1, 1, 1, 1, 1]);
  assert.strictEqual(w.funnelMore.unseen, 4);
  // Without the counter's keys (an older caller): each order counts.
  assert.deepStrictEqual(M.ordersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf }).path, { ordered: 6, paid: 1, waiting: 4, expired: 1, unseen: 0 });
});

test('the box\'s rows: «دفعوا» drops only for orders cancelled for not paying, never for those within their hold', () => {
  const rows = (paidN, more) => H.funnelRows([['visited', 4], ['product', 4], ['editor', 3], ['cart', 2], ['checkout', 2], ['ordered', 2], ['paid', paidN]], more);
  assert.deepStrictEqual(rows(0, { waiting: 2, expired: 0, unseen: 0 }).pop(), ['paid', 0, 0, null], 'two waiting: no «وقفوا هنا»');
  assert.deepStrictEqual(rows(0, { waiting: 1, expired: 1, unseen: 0 }).pop(), ['paid', 0, 0, 50], 'one cancelled of two: 50%');
  assert.deepStrictEqual(rows(1, { waiting: 1, expired: 0, unseen: 0 })[1], ['product', 4, 100, null], 'no drop where nobody stopped');
  assert.deepStrictEqual(rows(1, null).pop(), ['paid', 1, 25, 50], 'without the details (an older answer): as before');
});
