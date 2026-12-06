'use strict';

// #206 (QA, 2 Dec): «اشتروا: ٢٢٥٪ من الزوار». «اشتروا من الزوار» counts visitors, as «طريق الشراء» does since #170:
// the counted visitors who ordered in the period and paid ÷ the unique visitors. One visitor who paid twice is one;
// orders from visitors the counter never saw stay on the path's line («+ … من زوار ماتعدّوش»); never over 100%.
const test = require('node:test');
const assert = require('node:assert');
const { summarize } = require('../src/analytics-store');
const M = require('../src/marketing');

const t0 = Date.parse('2026-12-02T10:00:00Z');
const MIN = 60e3;
const dayOf = (iso) => String(iso).slice(0, 10);
const paid = { payment: { status: 'paid', paidAt: '2026-12-02T12:00:00Z' } };
const order = (id, designId, channel, extra = {}) => ({ id, createdAt: '2026-12-02T11:00:00Z', customer: { phone: `010000000${id}` }, items: [{ designId, price: 100 }], total: 100, source: { channel }, payment: { status: 'awaiting' }, ...extra });
const hit = (k, i, ref) => [{ k, t: t0 + i, e: 'view', p: '/', ...(ref ? { s: ref } : {}) }, { k, t: t0 + i + MIN, e: 'cart', p: '/design' }];

test('4 visitors; 2 of them paid (one twice); 3 orders from visitors not counted: 50%, the 3 on the path\'s line', () => {
  const t = summarize([...hit('A', 0), ...hit('B', 10), ...hit('C', 20), { k: 'D', t: t0, e: 'view', p: '/' }]);
  assert.strictEqual(t.uniques, 4);
  const designs = { a1: { cartKey: 'A' }, a2: { cartKey: 'A' }, b1: { cartKey: 'B' }, x1: { cartKey: 'X' }, x2: { cartKey: 'Y' }, x3: {} };
  const orders = [
    order('1', 'a1', 'direct', paid), order('2', 'a2', 'direct', paid), // A paid twice: one visitor
    order('3', 'b1', 'direct', paid),
    order('4', 'x1', 'direct', paid), order('5', 'x2', 'direct', paid), order('6', 'x3', 'direct', paid), // not counted
  ];
  const v = M.overview(t, M.ordersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf, seenKeys: t.keys, designs }));
  assert.strictEqual(v.totals.paidOrders, 6, 'the tile\'s number is still every paid order');
  assert.strictEqual(v.totals.bought, 50, '2 visitors who paid ÷ 4 visitors, not 6 orders ÷ 4 (150%)');
  assert.strictEqual(v.funnelMore.unseen, 3, 'the orders the counter didn\'t see are named under the path');
  for (const c of v.channels) assert.ok(c.bought <= 100, `${c.channel}: ${c.bought}% is never over 100%`);
  const direct = v.channels.find((c) => c.channel === 'direct');
  assert.strictEqual(direct.paidOrders, 6);
  assert.strictEqual(direct.bought, 50, 'per channel, visitors too');
});

test('the review\'s case: 9 paid orders, 4 visitors: never 225%', () => {
  const t = summarize([...hit('A', 0), ...hit('B', 10), ...hit('C', 20), ...hit('D', 30)]);
  const designs = { a: { cartKey: 'A' } };
  const orders = Array.from({ length: 9 }, (_, i) => order(String(i + 1), i < 4 ? 'a' : `z${i}`, 'direct', paid));
  const v = M.overview(t, M.ordersSums({ orders, from: '2026-12-01', to: '2026-12-31', dayOf, seenKeys: t.keys, designs }));
  assert.strictEqual(v.totals.bought, 25, 'one visitor (A, four orders) of four');
  assert.ok(v.channels.every((c) => c.bought <= 100));
});
