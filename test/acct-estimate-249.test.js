'use strict';

// #249 / D-75 (Management, 4 Dec 2026: "Books take the estimate"): on the day an order ships, the books take the typed
// cost of what has no real cost yet (a blank with no stock item, a job not priced yet, «أخرى»), Dr the cost / Cr 2160;
// when the real cost arrives, that part's estimate comes back off. So the books and «الأرباح والطلبات» agree. The
// issue's POD-1001, added up by hand: typed costs 560, the books 560 (and not 120).
const test = require('node:test');
const assert = require('node:assert');
const ledger = require('../src/ledger');
const accounting = require('../src/accounting');

const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const costs = {
  glass: { blank: 45, printFirst: 0, printExtra: 0, other: 3 },
  wrap: { blank: 15, printFirst: 25, printExtra: 0, other: 2 },
  tote: { blank: 50, printFirst: 40, printExtra: 0, other: 5 },
  mug: { blank: 40, printFirst: 30, printExtra: 0, other: 5 },
  calendar: { blank: 30, printFirst: 15, printExtra: 0, other: 2 },
  cards: { blank: 20, printFirst: 30, printExtra: 0, other: 1 },
};
const it = (id, productId, price, extra = {}) => ({ id, productId, price, status: 'shipped', sides: [{}], ...extra });
const pod1001 = () => ({
  id: 'o1', number: 'POD-1001', createdAt: at('2026-12-02'), customer: { name: 'Mona' },
  items: [
    it('glass', 'glass', 200, { kind: 'blank', sides: [] }),
    it('wrap', 'wrap', 150),
    it('tote', 'tote', 300),
    it('mug', 'mug', 250),
    it('cal', 'calendar', 340, { copies: 2 }),
    it('cards', 'cards', 200),
    it('gift', 'mug', 0, { gift: true }),
  ],
  subtotal: 1440, discount: 0, shipping: 75, total: 1515,
  payment: { method: 'wallet', status: 'paid', amount: 1515, paidAt: at('2026-12-02', 11), received: [{ id: 'r1', amount: 1515, at: at('2026-12-02', 11) }] },
  shipment: { shippedAt: at('2026-12-04') },
});
const db = (jobCharges) => ({ orders: [pod1001()], costs, jobCharges, books: { startDate: '2026-12-01' }, accountSettings: { shippingCost: 0 } });
const COST = ['5100', '5150', '5200', '5500'];
const booksCost = (b, to) => { const t = ledger.totals(b, { from: '2026-12-01', to }); return Math.round(COST.reduce((n, c) => n + (t.get(c) ? t.get(c).debit - t.get(c).credit : 0), 0) * 100) / 100; };

test('POD-1001: the books take the typed costs on the day it ships, as «الأرباح والطلبات» does: 560 (not 120)', () => {
  const charges = [{ id: 'j1', itemId: 'tote', partyId: 'h-cairo', amount: 120, priced: true, date: '2026-12-02', createdAt: at('2026-12-02') }];
  const d = db(charges);
  const r = accounting.report({ orders: d.orders, costs, expenses: [], settings: { shippingCost: 0 }, jobCharges: charges });
  assert.strictEqual(r.totals.itemCost, 560, '«الأرباح والطلبات»: 48 + 42 + 175 + 75 + 94 + 51 + 75');
  const b = ledger.build(d);
  assert.strictEqual(booksCost(b, '2026-12-04'), 560, 'the books the same');
  assert.strictEqual(booksCost(b, '2026-12-03'), 0, 'nothing before it ships');
  const t = ledger.totals(b, { from: '2026-12-01', to: '2026-12-04' });
  assert.strictEqual(t.get('2160').credit - t.get('2160').debit, 440, 'the estimate: 270 blanks + 145 print + 25 «أخرى»');
  assert.strictEqual(t.get('5500').debit, 75, 'the gift mug at 5500');
  assert.ok(ledger.trialBalance(b).balanced);
  const est = b.entries.find((e) => e.id === 'est-tote');
  assert.deepStrictEqual(est.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['5100:50/0', '5150:5/0', '2160:0/55'], 'the tote: its typed blank and «أخرى»; its print is the printer\'s 120');
});

test('the mug\'s job priced after it shipped: the real 70 is booked, its estimate (30) comes back off that day; books = the profit view', () => {
  const before = [{ id: 'j1', itemId: 'tote', partyId: 'h-cairo', amount: 120, priced: true, date: '2026-12-02', createdAt: at('2026-12-02') }];
  // (A charge typed on the 6th for a job sent on the 6th, after the order shipped on the 4th.)
  const charges = [...before, { id: 'j2', itemId: 'mug', jobId: 'jb2', process: 'print', partyId: 'h-nour', amount: 70, priced: true, date: '2026-12-06', createdAt: at('2026-12-06') }];
  const b = ledger.build(db(charges));
  const back = b.entries.find((e) => e.id === 'est-mug-2026-12-06');
  assert.ok(back, 'the estimate taken back on the 6th');
  assert.deepStrictEqual(back.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['2160:30/0', '5200:0/30']);
  assert.strictEqual(booksCost(b, '2026-12-04'), 560);
  assert.strictEqual(booksCost(b, '2026-12-06'), 600, '560 − 30 estimate + 70 real');
  const r = accounting.report({ orders: db(charges).orders, costs, expenses: [], settings: { shippingCost: 0 }, jobCharges: charges });
  assert.strictEqual(r.totals.itemCost, 600, 'the profit view the same');
  assert.ok(ledger.trialBalance(b).balanced);
});

test('a cancelled order: no estimate; an order not shipped yet: none', () => {
  const o = pod1001();
  const cancelled = { ...o, shipment: null, cancelled: { at: at('2026-12-03'), reason: 'x' } };
  const b1 = ledger.build({ ...db([]), orders: [cancelled] });
  assert.ok(!b1.entries.some((e) => e.id.startsWith('est-')));
  const b2 = ledger.build({ ...db([]), orders: [{ ...o, shipment: null }] });
  assert.ok(!b2.entries.some((e) => e.id.startsWith('est-')));
});

test('#263: a dashboard gift\'s blank taken from stock is the gift\'s cost (5500), as its print is; 5100 has no gift blank', () => {
  const moves = [
    { id: 'sm-g', kind: 'use', itemId: 'gift', materialId: 'mug-blank', cost: 40, date: '2026-12-03', createdAt: at('2026-12-03') },
    { id: 'sm-m', kind: 'use', itemId: 'mug', materialId: 'mug-blank', cost: 40, date: '2026-12-03', createdAt: at('2026-12-03') },
  ];
  const d = { ...db([]), stockMoves: moves, materials: [{ id: 'mug-blank', name: 'Mug blank', unit: 'piece', kind: 'blank' }] };
  const b = ledger.build(d);
  const t = ledger.totals(b, { from: '2026-12-01', to: '2026-12-04' });
  const net = (c) => (t.get(c) ? Math.round((t.get(c).debit - t.get(c).credit) * 100) / 100 : 0);
  assert.strictEqual(net('5500'), 75, 'the gift mug: its blank 40 + print 30 + «أخرى» 5, as the gifts card says');
  const r = accounting.report({ orders: d.orders, costs, expenses: [], settings: { shippingCost: 0 }, stockMoves: moves });
  assert.strictEqual(booksCost(b, '2026-12-04'), r.totals.itemCost, 'the total cost is unchanged and agrees');
  assert.strictEqual(ledger.itemCostLines(d, 'gift').lines.find((l) => l.account === '5100'), undefined);
});

test('#270: a gift extra from stock waits in 1320 until its order ships, then 5500 (#184\'s rule); cancelled: the cancel day', () => {
  const o = { ...pod1001(), id: 'o2', number: 'POD-1012', shipment: null, extras: [{ id: 'ex1', materialId: 'ready-mug', name: 'Mug (returned)', unit: 'piece', qty: 1, gift: {} }] };
  o.items = o.items.slice(0, 1);
  const move = { id: 'sm-ex', kind: 'use', itemId: 'ex1', materialId: 'ready-mug', cost: 40, note: 'gift', date: '2026-12-03', createdAt: at('2026-12-03') };
  const base = { ...db([]), orders: [o], stockMoves: [move], materials: [{ id: 'ready-mug', name: 'Mug (returned)', unit: 'piece', kind: 'ready' }] };
  const net = (b, c, to) => { const t = ledger.totals(b, { from: '2026-12-01', to }); return t.get(c) ? Math.round((t.get(c).debit - t.get(c).credit) * 100) / 100 : 0; };
  const open = ledger.build(base);
  assert.strictEqual(net(open, '5500', '2026-12-31'), 0, 'not a cost before the sale');
  assert.strictEqual(net(open, '1320', '2026-12-31'), 40, 'waits in «شغل تحت التنفيذ»');
  const shipped = ledger.build({ ...base, orders: [{ ...o, shipment: { shippedAt: at('2026-12-06') } }] });
  assert.strictEqual(net(shipped, '5500', '2026-12-05'), 0);
  assert.strictEqual(net(shipped, '5500', '2026-12-06'), 40, 'the gift\'s cost on the ship day');
  assert.strictEqual(net(shipped, '1320', '2026-12-06'), 0);
  assert.ok(ledger.trialBalance(shipped).balanced);
});

test('#266 / D-76: a cost typed by hand after shipping is booked that day; books = «الأرباح والطلبات»; a later real charge keeps them equal', () => {
  const o = pod1001();
  o.items = o.items.map((x) => (x.id === 'tote' ? { ...x, actualCost: 150, actualCostAt: '2026-12-05' } : x));
  const d = { ...db([]), orders: [o] };
  const b = ledger.build(d);
  // On the ship day the tote is still its typed estimate (50 + 40 + 5 = 95), as before it was typed.
  const at4 = booksCost(b, '2026-12-04');
  assert.strictEqual(at4, 560 - 175 + 95, 'the tote at its estimate on the ship day (no printer charge here)');
  // The 5th: the typed 150 replaces the 95.
  assert.strictEqual(booksCost(b, '2026-12-05'), at4 - 95 + 150);
  const r = accounting.report({ orders: d.orders, costs, expenses: [], settings: { shippingCost: 0 } });
  assert.strictEqual(booksCost(b, '2026-12-31'), r.totals.itemCost, 'the books and the profit view agree');
  assert.ok(ledger.trialBalance(b).balanced);
  // Typing a higher cost never lowers the books' cost for the item.
  assert.ok(booksCost(b, '2026-12-05') > at4);
  // A printer's charge arriving later (120 on the 7th): the books still follow the typed 150, as the report does.
  const charges = [{ id: 'j9', itemId: 'tote', partyId: 'h-cairo', amount: 120, priced: true, date: '2026-12-07', createdAt: at('2026-12-07') }];
  const b2 = ledger.build({ ...d, jobCharges: charges });
  const r2 = accounting.report({ orders: d.orders, costs, expenses: [], settings: { shippingCost: 0 }, jobCharges: charges });
  assert.strictEqual(booksCost(b2, '2026-12-31'), r2.totals.itemCost);
  assert.ok(ledger.trialBalance(b2).balanced);
  // Typed before shipping: the ship day takes it at once.
  const early = { ...d, orders: [{ ...o, items: o.items.map((x) => (x.id === 'tote' ? { ...x, actualCostAt: '2026-12-03' } : x)) }] };
  assert.strictEqual(booksCost(ledger.build(early), '2026-12-04'), 560 - 175 + 150);
});
