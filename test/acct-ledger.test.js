'use strict';

// «الدفاتر» The ledger (src/ledger.js; docs/accounting/how-it-works.md §5–6, plan §4 and §11). Every posting rule of
// §4 tables 1–3 on a small shop with exactly that record; the start date and the worked-out opening (D-8); manual
// entries and the opening's balance check; the month lock; the reports; the salaries' redaction; the always-balanced
// generated shop with its cross-checks against the screens (places = the cash book, stock = the materials' value,
// 2310 = the wallets, each party = its statement); the two profit views; the biggest case under a second; the Excel
// read back.
const test = require('node:test');
const assert = require('node:assert');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const stock = require('../src/stock');
const accounting = require('../src/accounting');
const excel = require('../src/acct-excel');
const { readZip } = require('../src/merge-data');

const START = '2026-12-01';
const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
/** A small shop: the books started on 1 Dec, the default places (1101 cash, 1102 bank, 1103 Vodafone, 1104 InstaPay). */
const shop = (extra = {}) => ({ orders: [], books: { startDate: START }, accountSettings: { shippingCost: 40 }, ...extra });
/** The lines of one entry as 'account:debit/credit' (party after #), in order. */
const linesOf = (books, id) => {
  const e = books.entries.find((x) => x.id === id);
  assert.ok(e, `entry ${id} exists: ${books.entries.map((x) => x.id).join(', ')}`);
  return e.lines.map((l) => `${l.account}:${l.debit}/${l.credit}${l.party ? `#${l.party}` : ''}`);
};
const order = (o = {}) => ({
  id: 'o1', number: 'POD-1001', createdAt: at('2026-12-02'), customer: { name: 'Mona', phone: '01001234567' },
  items: [{ id: 'i1', productId: 'mug', price: 300, status: 'printed' }], subtotal: 300, discount: 0, shipping: 50, total: 350,
  payment: { method: 'wallet', status: 'paid', amount: 350, paidAt: at('2026-12-02', 11), received: [{ id: 'r1', amount: 350, at: at('2026-12-02', 11) }] },
  ...o,
});
const balancedEverywhere = (b) => {
  for (const e of b.entries) {
    const d = e.lines.reduce((n, l) => n + l.debit, 0);
    const c = e.lines.reduce((n, l) => n + l.credit, 0);
    assert.ok(Math.abs(d - c) < 0.005, `${e.id} balanced: ${d} / ${c}`);
  }
  assert.ok(ledger.trialBalance(b).balanced, 'the trial balance balances');
  assert.ok(ledger.balanceSheet(b).balanced, 'what we have = what we owe + the partners\' share');
};

// ---------- Customers and orders (§4 table 1) ----------
test('§4 a transfer recorded: Dr its place / Cr 2300, dated by its Cairo day, linked to its order and payment id', () => {
  const b = ledger.build(shop({ orders: [order({ items: [{ id: 'i1', price: 300 }] })] }));
  assert.deepStrictEqual(linesOf(b, 'pay-o1-r1'), ['1103:350/0', '2300:0/350']);
  const e = b.entries.find((x) => x.id === 'pay-o1-r1');
  assert.strictEqual(e.date, '2026-12-02');
  assert.deepStrictEqual([e.source.type, e.source.id, e.source.paymentId], ['payment', 'o1', 'r1']);
  // A place chosen when it was confirmed wins over the method's.
  const b2 = ledger.build(shop({ orders: [order({ payment: { method: 'wallet', status: 'paid', amount: 350, paidAt: at('2026-12-02'), received: [{ id: 'r1', amount: 350, at: at('2026-12-02'), placeId: 'bank' }] } })] }));
  assert.deepStrictEqual(linesOf(b2, 'pay-o1-r1'), ['1102:350/0', '2300:0/350']);
});

test('§4 marked paid with no amount: the amount due from the method\'s place, flagged «من غير مبلغ متسجل»', () => {
  const b = ledger.build(shop({ orders: [order({ payment: { method: 'instapay', status: 'paid', amount: 350, paidAt: at('2026-12-03'), received: [] } })] }));
  assert.deepStrictEqual(linesOf(b, 'pay-o1-marked'), ['1104:350/0', '2300:0/350']);
  assert.strictEqual(b.entries.find((x) => x.id === 'pay-o1-marked').flag, 'noAmount');
});

test('§4 shipped: Dr 2300 the total, Dr 4300 the discount / Cr 4100 the items, Cr 4200 delivery; then the courier Dr 5300 / Cr 2500 (D-9)', () => {
  const o = order({ subtotal: 300, discount: 20, shipping: 50, total: 330, payment: { method: 'wallet', status: 'paid', amount: 330, paidAt: at('2026-12-02'), received: [{ id: 'r1', amount: 330, at: at('2026-12-02') }] }, shipment: { shippedAt: at('2026-12-04') } });
  const b = ledger.build(shop({ orders: [o] }));
  assert.deepStrictEqual(linesOf(b, 'ship-o1'), ['2300:330/0', '4300:20/0', '4100:0/300', '4200:0/50']);
  assert.deepStrictEqual(linesOf(b, 'courier-o1'), ['5300:40/0', '2500:0/40'], 'the usual courier cost');
  const b2 = ledger.build(shop({ orders: [{ ...o, actualShipping: 55 }] }));
  assert.deepStrictEqual(linesOf(b2, 'courier-o1'), ['5300:55/0', '2500:0/55'], 'the actual one when typed');
  assert.strictEqual(b.entries.find((x) => x.id === 'ship-o1').date, '2026-12-04');
  balancedEverywhere(b);
});

test('§4 wallet: credit used at order Dr 2310 / Cr 2300; an extra kept as credit Dr 2300 / Cr 2310; Management\'s credit by hand ± 6950', () => {
  const o = order({ total: 350, creditUsed: 100, payment: { method: 'wallet', status: 'paid', amount: 250, paidAt: at('2026-12-02', 12), received: [{ id: 'r1', amount: 270, at: at('2026-12-02', 12) }] } });
  const wallets = { '01001234567': { balance: 0, entries: [
    { id: 'w1', amount: -100, at: at('2026-12-02', 10), why: 'spent', orderNo: 'POD-1001' },
    { id: 'w2', amount: 20, at: at('2026-12-02', 12), why: 'overpaid', orderNo: 'POD-1001' },
    { id: 'w3', amount: 50, at: at('2026-12-05'), why: 'manual', note: 'sorry' },
    { id: 'w4', amount: -10, at: at('2026-12-06'), why: 'manual' },
  ] } };
  const b = ledger.build(shop({ orders: [o], wallets }));
  assert.deepStrictEqual(linesOf(b, 'w-w1'), ['2310:100/0', '2300:0/100']);
  assert.deepStrictEqual(linesOf(b, 'w-w2'), ['2300:20/0', '2310:0/20']);
  assert.deepStrictEqual(linesOf(b, 'w-w3'), ['6950:50/0', '2310:0/50']);
  assert.deepStrictEqual(linesOf(b, 'w-w4'), ['2310:10/0', '6950:0/10']);
  balancedEverywhere(b);
});

test('§4 expired with a part paid: the part moves to credit (Dr 2300 / Cr 2310), nothing left to refund (D-13)', () => {
  const o = order({ payment: { method: 'wallet', status: 'expired', amount: 350, received: [{ id: 'r1', amount: 100, at: at('2026-12-02') }], toCredit: 100 }, cancelled: { at: at('2026-12-03'), by: 'system', reason: 'notPaid', auto: true } });
  const wallets = { '01001234567': { balance: 100, entries: [{ id: 'w1', amount: 100, at: '2026-12-03T10:00:00.005Z', why: 'partNotCompleted', orderNo: 'POD-1001' }] } };
  const b = ledger.build(shop({ orders: [o], wallets }));
  assert.deepStrictEqual(linesOf(b, 'w-w1'), ['2300:100/0', '2310:0/100']);
  assert.ok(!b.entries.some((e) => e.id === 'cancel-o1'), 'nothing moved to 2320: the credit went back first');
});

test('§4 cancelled after payment: what it holds moves to 2320; a refund then takes from 2320 (D-13)', () => {
  const o = order({ cancelled: { at: at('2026-12-03'), reason: 'customer asked' }, refunds: [{ id: 'f1', amount: 350, at: at('2026-12-04'), placeId: 'vodafone' }] });
  const b = ledger.build(shop({ orders: [o] }));
  assert.deepStrictEqual(linesOf(b, 'cancel-o1'), ['2300:350/0', '2320:0/350']);
  assert.deepStrictEqual(linesOf(b, 'ref-f1'), ['2320:350/0', '1103:0/350']);
  const t = ledger.totals(b);
  assert.strictEqual(t.get('2320').after, 0, 'nothing left to give back');
  assert.strictEqual(t.get('2300').after, 0);
});

test('§4 refunds: before shipping Dr 2300; after shipping Dr 4400; the shipment then takes what the order holds (D-12)', () => {
  const before = order({ refunds: [{ id: 'f1', amount: 50, at: at('2026-12-03') }], shipment: { shippedAt: at('2026-12-04') } });
  const b = ledger.build(shop({ orders: [before] }));
  assert.deepStrictEqual(linesOf(b, 'ref-f1'), ['2300:50/0', '1103:0/50']);
  assert.deepStrictEqual(linesOf(b, 'ship-o1'), ['2300:300/0', '4400:50/0', '4100:0/300', '4200:0/50']);
  const after = order({ refunds: [{ id: 'f2', amount: 70, at: at('2026-12-06') }], shipment: { shippedAt: at('2026-12-04') } });
  const b2 = ledger.build(shop({ orders: [after] }));
  assert.deepStrictEqual(linesOf(b2, 'ref-f2'), ['4400:70/0', '1103:0/70']);
  balancedEverywhere(b);
  balancedEverywhere(b2);
});

test('§4 shipped with money missing: the rest is owed to us (1350, named with the order) (D-12)', () => {
  const o = order({ payment: { method: 'wallet', status: 'partial', amount: 350, received: [{ id: 'r1', amount: 300, at: at('2026-12-02') }] }, shipment: { shippedAt: at('2026-12-04') } });
  const b = ledger.build(shop({ orders: [o] }));
  const e = b.entries.find((x) => x.id === 'ship-o1');
  assert.deepStrictEqual(linesOf(b, 'ship-o1'), ['2300:300/0', '1350:50/0', '4100:0/300', '4200:0/50']);
  assert.match(e.lines.find((l) => l.account === '1350').name, /POD-1001/);
});

// ---------- Suppliers, printers & workshops, stock (§4 table 2) ----------
const SUP = { id: 's1', kind: 'supplier', name: 'مصنع الأمل' };
const HOUSE = { id: 'h1', name: 'مطبعة النور' };
// (D-73: every stock item has its kind; the mug is a blank, so its stock is 1310 and its use 5100.)
const mats = [{ id: 'm1', name: 'Mug 11oz', unit: 'piece', kind: 'blank', suppliers: [{ partyId: 's1', price: 20 }] }];

test('§4 a purchase bill: Dr the stock item\'s kind\'s account (1310 a blank) for the material lines, the line\'s account for the others, none named: 5110 flagged «من غير نوع» (D-73) / Cr the party (2100 supplier, 2150 house)', () => {
  const db = shop({ parties: [SUP], printHouses: [HOUSE], materials: mats, bills: [
    { id: 'b1', partyId: 's1', no: 'F-12', date: '2026-12-02', createdAt: at('2026-12-02'), total: 1950, lines: [{ materialId: 'm1', text: 'Mugs', qty: 100, price: 18, total: 1800 }, { text: 'Delivery', qty: 1, price: 50, total: 50 }, { text: 'Repair', qty: 1, price: 100, total: 100, account: '6500' }] },
    { id: 'b2', partyId: 'h-h1', date: '2026-12-02', createdAt: at('2026-12-02'), total: 300, lines: [{ text: 'Banners', qty: 1, price: 300, total: 300 }] },
    { id: 'b3', partyId: 's1', date: '2026-12-02', createdAt: at('2026-12-02'), total: 999, lines: [{ text: 'x', qty: 1, price: 999, total: 999 }], void: { at: at('2026-12-03') } },
  ] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'bill-b1'), ['1310:1800/0', '5110:50/0', '6500:100/0', '2100:0/1950#s1']);
  assert.deepStrictEqual(b.entries.find((e) => e.id === 'bill-b1').lines.map((l) => l.flag || ''), ['', 'noKind', '', ''], 'no stock item, no kind: said so, never "blanks" by default');
  assert.deepStrictEqual(linesOf(b, 'bill-b2'), ['5110:300/0', '2150:0/300#h-h1']);
  assert.ok(!b.entries.some((e) => e.id === 'bill-b3'), 'a voided bill makes nothing');
});

test('§4 a payment to a party: Dr the party / Cr the place; a voided one makes nothing (D-2)', () => {
  const db = shop({ parties: [SUP], supPayments: [{ id: 'p1', partyId: 's1', amount: 1000, date: '2026-12-03', placeId: 'bank' }, { id: 'p2', partyId: 's1', amount: 5, date: '2026-12-03', placeId: 'bank', void: { at: at('2026-12-04') } }] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sp-p1'), ['2100:1000/0#s1', '1102:0/1000']);
  assert.ok(!b.entries.some((e) => e.id === 'sp-p2'));
});

test('§4 a return with goods: Dr the party / Cr their stock account (1310 a blank) at what they cost, the difference to their cost account (5100); a discount with no goods: Dr the party / Cr 5110 flagged (D-73)', () => {
  const db = shop({ parties: [SUP], materials: mats });
  stock.addLot(db, { materialId: 'm1', qty: 10, unitCost: 18, date: '2026-12-02', source: 'bill', billId: 'bx', at: at('2026-12-02'), id: 'lot1' });
  const mv = stock.consume(db, { materialId: 'm1', qty: 2, kind: 'return', date: '2026-12-03', at: at('2026-12-03'), id: 'mv1' });
  db.supReturns = [{ id: 'r1', partyId: 's1', amount: 40, date: '2026-12-03', moveId: mv.id, materialId: 'm1', qty: 2 }, { id: 'r2', partyId: 's1', amount: 15, date: '2026-12-03', text: 'discount' }];
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sr-r1'), ['2100:40/0#s1', '1310:0/36', '5100:0/4']);
  assert.deepStrictEqual(linesOf(b, 'sr-r2'), ['2100:15/0#s1', '5110:0/15']);
  assert.strictEqual(b.entries.find((e) => e.id === 'sr-r2').lines[1].flag, 'noKind');
  assert.ok(!b.entries.some((e) => e.id === 'sm-mv1'), 'the return\'s stock move is posted with the return');
});

test('§4 + #184 a job charge waits in 1320 until its order ships, then Dr 5200 (5500 a gift copy) on the shipping day; a cancelled order\'s on the cancel day, flagged (§5.6)', () => {
  // Shipped on the 6th: the charge sent on the 3rd waits in «شغل تحت التنفيذ» until then (Management, #184).
  const o = order({ items: [{ id: 'i1', price: 300 }, { id: 'i2', price: 0, gift: true }], shipment: { shippedAt: at('2026-12-06') } });
  const c = order({ id: 'o2', number: 'POD-1002', cancelled: { at: at('2026-12-05'), reason: 'x' }, items: [{ id: 'i3', price: 100 }], payment: { method: 'wallet', status: 'awaiting', amount: 100, received: [] } });
  // Not shipped yet: stays in 1320.
  const w = order({ id: 'o3', number: 'POD-1003', items: [{ id: 'i5', price: 200 }] });
  const db = shop({ orders: [o, c, w], printHouses: [HOUSE], jobCharges: [
    { id: 'j1', partyId: 'h-h1', itemId: 'i1', amount: 80, priced: true, date: '2026-12-03' },
    { id: 'j2', partyId: 'h-h1', itemId: 'i2', amount: 60, priced: true, date: '2026-12-03' },
    { id: 'j3', partyId: 'h-h1', itemId: 'i3', amount: 30, priced: true, date: '2026-12-04' },
    { id: 'j4', partyId: 'h-h1', itemId: 'i1', amount: 0, priced: false, date: '2026-12-04' },
    // Typed after the order shipped: a cost that day, straight away.
    { id: 'j5', partyId: 'h-h1', itemId: 'i1', amount: 10, priced: true, date: '2026-12-08' },
    { id: 'j6', partyId: 'h-h1', itemId: 'i5', amount: 50, priced: true, date: '2026-12-04' },
  ] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'job-j1'), ['1320:80/0', '2150:0/80#h-h1']);
  assert.deepStrictEqual(linesOf(b, 'job-j1-done'), ['5200:80/0', '1320:0/80']);
  assert.strictEqual(b.entries.find((e) => e.id === 'job-j1-done').date, '2026-12-06');
  assert.deepStrictEqual(linesOf(b, 'job-j2-done'), ['5500:60/0', '1320:0/60']);
  assert.strictEqual(b.entries.find((e) => e.id === 'job-j3-done').date, '2026-12-05');
  assert.strictEqual(b.entries.find((e) => e.id === 'job-j3-done').flag, 'cancelledOrder');
  assert.ok(!b.entries.some((e) => e.id === 'job-j4'), 'no price yet: nothing until priced');
  assert.deepStrictEqual(linesOf(b, 'job-j5'), ['5200:10/0', '2150:0/10#h-h1']);
  assert.ok(!b.entries.some((e) => e.id === 'job-j5-done'));
  assert.deepStrictEqual(linesOf(b, 'job-j6'), ['1320:50/0', '2150:0/50#h-h1']);
  assert.ok(!b.entries.some((e) => e.id === 'job-j6-done'), 'not shipped: still in progress');
  // #184's example: on the 4th (sent, nothing shipped) the month shows no cost of these jobs, only work in progress.
  const mid = ledger.incomeStatement(b, { from: '2026-12-01', to: '2026-12-04' });
  assert.strictEqual(mid.costTotal || 0, 0, JSON.stringify(mid));
  const bs = ledger.balanceSheet(b, { to: '2026-12-04' });
  assert.match(JSON.stringify(bs), /"1320"/);
  // A month boundary: sent on 30 Dec, shipped on 2 Jan: the cost is January's, with its sale.
  const nyo = order({ id: 'o4', number: 'POD-1004', createdAt: at('2026-12-29'), items: [{ id: 'i6', price: 400 }], shipment: { shippedAt: at('2027-01-02') } });
  const b2 = ledger.build(shop({ orders: [nyo], printHouses: [HOUSE], jobCharges: [{ id: 'j7', partyId: 'h-h1', itemId: 'i6', amount: 120, priced: true, date: '2026-12-30' }] }));
  const printing = (from, to) => { const x = ledger.accountLedger(b2, '5200', { from, to }); return Math.round((x.closing - x.opening) * 100) / 100; };
  assert.strictEqual(printing('2026-12-01', '2026-12-31'), 0, 'nothing in December');
  assert.strictEqual(printing('2027-01-01', '2027-01-31'), 120, 'January, with its sale');
  assert.ok(ledger.trialBalance(b2, {}).balanced !== false);
});

test('§4 stock: a blank\'s use Dr 5100 (a gift extra 5500), waste and a count shortage Dr 5400 / Cr 1310 at FIFO cost; a count surplus Dr 1310 / Cr 5400 (D-73)', () => {
  const db = shop({ materials: mats });
  stock.addLot(db, { materialId: 'm1', qty: 10, unitCost: 18, date: '2026-12-02', source: 'bill', billId: 'bx', at: at('2026-12-02'), id: 'lot1' });
  stock.consume(db, { materialId: 'm1', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u1', itemId: 'i1', orderNo: 'POD-1001' });
  stock.consume(db, { materialId: 'm1', qty: 1, kind: 'use', date: '2026-12-03', at: at('2026-12-03', 11), id: 'u2', itemId: 'x1', note: 'gift' });
  stock.consume(db, { materialId: 'm1', qty: 1, kind: 'waste', date: '2026-12-03', at: at('2026-12-03', 12), id: 'w1' });
  stock.countStock(db, { materialId: 'm1', counted: 5, date: '2026-12-04', at: at('2026-12-04'), id: 'c1' });
  stock.countStock(db, { materialId: 'm1', counted: 7, date: '2026-12-05', at: at('2026-12-05'), id: 'c2' });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sm-u1'), ['5100:36/0', '1310:0/36']);
  assert.deepStrictEqual(linesOf(b, 'sm-u2'), ['5500:18/0', '1310:0/18']);
  assert.deepStrictEqual(linesOf(b, 'sm-w1'), ['5400:18/0', '1310:0/18']);
  assert.deepStrictEqual(linesOf(b, 'sm-c1-out'), ['5400:18/0', '1310:0/18']);
  assert.deepStrictEqual(linesOf(b, 'sl-c2-in'), ['1310:40/0', '5400:0/40'], 'two found, at the listed price 20');
});

// ---------- The cash book and expenses (§4 table 3) ----------
test('§4 cash book: a transfer with a fee, capital and drawings by partner, income, fees, other, a count short and over', () => {
  const db = shop({ cashMoves: [
    { id: 't1', kind: 'transfer', date: '2026-12-02', from: 'cash', to: 'bank', amount: 1000, fee: 15 },
    { id: 'd1', kind: 'deposit', date: '2026-12-02', placeId: 'bank', amount: 5000, reason: 'capital', partnerId: 'sherif' },
    { id: 'd2', kind: 'withdraw', date: '2026-12-02', placeId: 'cash', amount: -700, reason: 'drawings', partnerId: 'ezzat' },
    { id: 'd3', kind: 'deposit', date: '2026-12-02', placeId: 'cash', amount: 120, reason: 'income' },
    { id: 'd4', kind: 'withdraw', date: '2026-12-02', placeId: 'bank', amount: -10, reason: 'fees' },
    { id: 'd5', kind: 'deposit', date: '2026-12-02', placeId: 'cash', amount: 30, reason: 'other' },
    { id: 'k1', kind: 'count', date: '2026-12-03', placeId: 'cash', counted: 900, amount: -40 },
    { id: 'k2', kind: 'count', date: '2026-12-04', placeId: 'cash', counted: 960, amount: 60 },
    { id: 'k3', kind: 'count', date: '2026-12-04', placeId: 'cash', counted: 960, amount: 0 },
    { id: 'x1', kind: 'deposit', date: '2026-12-04', placeId: 'cash', amount: 99, reason: 'income', void: { at: at('2026-12-05') } },
  ] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'cm-t1'), ['1102:985/0', '6600:15/0', '1101:0/1000']);
  assert.deepStrictEqual(linesOf(b, 'cm-d1'), ['1102:5000/0', '3200:0/5000']);
  assert.deepStrictEqual(linesOf(b, 'cm-d2'), ['3110:700/0', '1101:0/700']);
  assert.deepStrictEqual(linesOf(b, 'cm-d3'), ['1101:120/0', '4500:0/120']);
  assert.deepStrictEqual(linesOf(b, 'cm-d4'), ['6600:10/0', '1102:0/10']);
  assert.deepStrictEqual(linesOf(b, 'cm-d5'), ['1101:30/0', '6950:0/30']);
  assert.deepStrictEqual(linesOf(b, 'cm-k1'), ['6995:40/0', '1101:0/40']);
  assert.deepStrictEqual(linesOf(b, 'cm-k2'), ['1101:60/0', '4500:0/60']);
  assert.ok(!b.entries.some((e) => e.id === 'cm-k3' || e.id === 'cm-x1'), 'a count that matches, and a voided move, make nothing');
});

test('D-10: capital with no partner (recorded before partnerId) is shared 50 / 50, exactly, flagged', () => {
  const b = ledger.build(shop({ cashMoves: [{ id: 'd1', kind: 'deposit', date: '2026-12-02', placeId: 'cash', amount: 1000.01, reason: 'capital' }] }));
  assert.deepStrictEqual(linesOf(b, 'cm-d1'), ['1101:1000.01/0', '3100:0/500', '3200:0/500.01']);
  assert.ok(b.entries.find((e) => e.id === 'cm-d1').lines.slice(1).every((l) => l.flag === 'noPartner'));
});

test('§4 expenses: with a place Dr its category / Cr the place; with none Cr 2500 and «اتدفع» later Dr 2500 / Cr the place; «شحن» settles 2500 (D-9)', () => {
  const db = shop({ expenses: [
    { id: 'e1', date: '2026-12-02', amount: 12000, category: 'rent', placeId: 'cash' },
    { id: 'e2', date: '2026-12-02', amount: 3500, category: 'utilities', paid: { date: '2026-12-10', placeId: 'bank', at: at('2026-12-10') } },
    { id: 'e3', date: '2026-12-02', amount: 800, category: 'shipping', placeId: 'cash' },
    { id: 'e4', date: '2026-12-02', amount: 50, category: 'unknown-id', placeId: 'cash' },
    { id: 'e5', date: '2026-12-02', amount: 99, category: 'rent', placeId: 'cash', void: { at: at('2026-12-03') } },
  ] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'exp-e1'), ['6100:12000/0', '1101:0/12000']);
  assert.deepStrictEqual(linesOf(b, 'exp-e2'), ['6200:3500/0', '2500:0/3500']);
  assert.deepStrictEqual(linesOf(b, 'exp-e2-paid'), ['2500:3500/0', '1102:0/3500']);
  assert.strictEqual(b.entries.find((e) => e.id === 'exp-e2-paid').date, '2026-12-10');
  assert.deepStrictEqual(linesOf(b, 'exp-e3'), ['2500:800/0', '1101:0/800']);
  assert.deepStrictEqual(linesOf(b, 'exp-e4'), ['6950:50/0', '1101:0/50'], 'an unknown category is «أخرى»');
  assert.ok(!b.entries.some((e) => e.id === 'exp-e5'));
});

test('a category Management added has its own 69xx account and name; archived ones keep their account', () => {
  const { list } = ledger.cleanCategories(shop(), [...ledger.DEFAULT_CATEGORIES, { name: { ar: 'تصوير', en: '' } }]);
  const added = list.find((c) => c.name.ar === 'تصوير');
  assert.strictEqual(added.code, '6901');
  assert.strictEqual(added.id, 'c6901');
  assert.strictEqual(added.name.en, 'تصوير', 'one language typed: used for both');
  const { list: l2 } = ledger.cleanCategories({ expenseCategories: list }, list.filter((c) => c.id !== 'rent'));
  assert.ok(l2.find((c) => c.id === 'rent').archived, 'never dropped: archived');
  const db = shop({ expenseCategories: l2, expenses: [{ id: 'e1', date: '2026-12-02', amount: 10, category: 'c6901', placeId: 'cash' }] });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'exp-e1'), ['6901:10/0', '1101:0/10']);
  assert.ok(ledger.chart(db).some((a) => a.code === '6901' && a.name.ar === 'تصوير'));
  assert.strictEqual(ledger.cleanCategories(shop(), [{ name: { en: '', ar: '' } }]).error, 'categoryName');
  assert.strictEqual(ledger.cleanCategories(shop(), [{ name: { ar: 'x' }, monthly: { amount: 10, day: 31 } }]).error, 'badMonthlyDay');
});

// ---------- Start date, opening, manual entries, the lock ----------
test('D-8: records before the start date make no entries; the stock, customers\' money and wallets they leave become the worked-out opening', () => {
  const db = shop({ materials: mats, books: { startDate: '2026-12-10' } });
  stock.addLot(db, { materialId: 'm1', qty: 10, unitCost: 18, date: '2026-12-02', source: 'bill', billId: 'b1', at: at('2026-12-02'), id: 'lot1' });
  db.bills = [{ id: 'b1', partyId: 's1', date: '2026-12-02', total: 180, lines: [{ materialId: 'm1', qty: 10, price: 18, total: 180 }] }];
  db.parties = [SUP];
  db.orders = [order({ createdAt: at('2026-12-05'), payment: { method: 'wallet', status: 'paid', amount: 350, paidAt: at('2026-12-05'), received: [{ id: 'r1', amount: 350, at: at('2026-12-05') }] }, shipment: { shippedAt: at('2026-12-12') } })];
  db.expenses = [{ id: 'e0', date: '2026-12-03', amount: 100, category: 'rent', placeId: 'cash' }];
  const b = ledger.build(db);
  assert.ok(!b.entries.some((e) => ['bill-b1', 'pay-o1-r1', 'exp-e0'].includes(e.id)), 'nothing dated before the start');
  assert.deepStrictEqual(b.auto, { 1310: 180, 2300: -350 }, 'stock held (the blanks\' account, D-73) and the order\'s money held, worked out');
  assert.ok(b.entries.some((e) => e.id === 'ship-o1'), 'shipped after the start: a sale of the period');
  assert.strictEqual(b.opening.date, '2026-12-10');
  assert.deepStrictEqual(b.opening.lines.map((l) => `${l.account}:${l.debit}/${l.credit}`), ['1310:180/0', '2300:0/350']);
  assert.ok(b.opening.lines.every((l) => l.auto));
  assert.strictEqual(ledger.totals(b).get('2300').after, 0, 'the shipment takes the money the order held before the start');
});

test('the opening: cash per place, owed to us, owed to parties, the partners\' capital; it must balance (D-18)', () => {
  const db = shop({ parties: [SUP], printHouses: [HOUSE] });
  const { lines } = ledger.cleanOpening(db, { places: { cash: '20,000', bank: 35000, vodafone: '٤٠٠٠', instapay: 3000 }, owedToUs: [{ name: 'شركة الندى للهدايا', amount: 3000 }], parties: { 'h-h1': 7000, s1: 5000 }, capital: { ezzat: 26500, sherif: 26500 } });
  assert.deepStrictEqual(lines.map((l) => `${l.account}:${l.side}:${l.amount}`), ['1101:debit:20000', '1102:debit:35000', '1103:debit:4000', '1104:debit:3000', '1350:debit:3000', '2150:credit:7000', '2100:credit:5000', '3100:credit:26500', '3200:credit:26500']);
  assert.ok(ledger.openingCheck(db, lines, {}).balanced);
  const off = ledger.openingCheck(db, lines.slice(0, -1), {});
  assert.deepStrictEqual([off.balanced, off.diff], [false, 26500]);
  assert.strictEqual(ledger.cleanOpening(db, { parties: { nobody: 5 } }).error, 'badParty');
  assert.strictEqual(ledger.cleanOpening(db, { places: { cash: '-5' } }).error, 'badAmount');
  db.books.opening = { lines };
  const b = ledger.build(db);
  assert.strictEqual(b.entries[0].id, 'opening', 'the first entry, on the start date');
  balancedEverywhere(b);
  assert.strictEqual(ledger.balanceSheet(b).totalAssets, 65000);
});

test('a manual entry: balanced, two lines or more, each a debit or a credit; a voided one makes nothing', () => {
  const db = shop();
  const ok = ledger.cleanManual(db, { date: '2026-12-05', memo: 'Correction', lines: [{ account: '6950', debit: '100' }, { account: '1101', credit: 100 }] });
  assert.ok(ok.manual);
  assert.strictEqual(ledger.cleanManual(db, { date: '2026-12-05', memo: 'x', lines: [{ account: '6950', debit: 100 }, { account: '1101', credit: 90 }] }).error, 'manualUnbalanced');
  assert.strictEqual(ledger.cleanManual(db, { date: '2026-12-05', memo: 'x', lines: [{ account: '6950', debit: 100, credit: 100 }, { account: '1101', credit: 0 }] }).error, 'manualLine');
  assert.strictEqual(ledger.cleanManual(db, { date: '2026-12-05', memo: 'x', lines: [{ account: '9999', debit: 1 }, { account: '1101', credit: 1 }] }).error, 'badAccount');
  assert.strictEqual(ledger.cleanManual(db, { date: '2026-12-05', memo: '', lines: [] }).error, 'manualMemo');
  db.books.manual = [{ id: 'm1', ...ok.manual }, { id: 'm2', ...ok.manual, void: { at: 'x' } }];
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'man-m1'), ['6950:100/0', '1101:0/100']);
  assert.ok(!b.entries.some((e) => e.id === 'man-m2'));
});

test('D-3: the month lock covers every day up to the end of the month closed, and nothing after', () => {
  const db = { books: { closedThrough: '2026-11' } };
  assert.ok(ledger.locked(db, '2026-11-30'));
  assert.ok(ledger.locked(db, '2025-01-01'));
  assert.ok(!ledger.locked(db, '2026-12-01'));
  assert.ok(!ledger.locked({ books: {} }, '2026-11-30'));
});

test('no start date: no entries reach the reports (the screens ask Management to set one)', () => {
  const b = ledger.build({ orders: [order()], books: {} });
  assert.strictEqual(b.startDate, null);
  assert.strictEqual(b.opening, null);
});

// ---------- Reports ----------
test('the income statement, the balance sheet and the general ledger of a small month', () => {
  const db = shop({ cashMoves: [{ id: 'd1', kind: 'deposit', date: '2026-12-01', placeId: 'cash', amount: 20000, reason: 'capital', partnerId: 'ezzat' }],
    orders: [order({ shipment: { shippedAt: at('2026-12-04') } })], expenses: [{ id: 'e1', date: '2026-12-02', amount: 1000, category: 'rent', placeId: 'cash' }] });
  const b = ledger.build(db);
  const inc = ledger.incomeStatement(b, { from: '2026-12-01', to: '2026-12-31' });
  assert.deepStrictEqual([inc.revenue, inc.costTotal, inc.gross, inc.expenses, inc.net], [350, 40, 310, 1000, -690]);
  assert.deepStrictEqual(inc.partners.map((p) => p.amount), [-345, -345]);
  const bs = ledger.balanceSheet(b, { to: '2026-12-31' });
  assert.ok(bs.balanced);
  assert.strictEqual(bs.profit, -690);
  assert.strictEqual(bs.totalAssets, 19000 + 350);
  const gl = ledger.accountLedger(b, '1101', { from: '2026-12-02', to: '2026-12-31' });
  assert.strictEqual(gl.opening, 20000);
  assert.deepStrictEqual(gl.lines.map((l) => [l.entryId, l.balance]), [['exp-e1', 19000]]);
  assert.strictEqual(gl.closing, 19000);
  const tb = ledger.trialBalance(b, { from: '2026-12-01', to: '2026-12-31' });
  assert.ok(tb.balanced);
  assert.strictEqual(tb.debit, tb.credit);
});

test('D-19, D-55: without payroll, the salaries\' lines are one line per day with no name, each on its own date', () => {
  const db = shop({ expenses: [
    { id: 'e1', date: '2026-12-02', amount: 4000, category: 'salaries', placeId: 'cash', description: 'مرتب أحمد' },
    { id: 'e2', date: '2026-12-02', amount: 3000, category: 'salaries', placeId: 'cash', description: 'مرتب منى' },
    { id: 'e3', date: '2026-12-05', amount: 500, category: 'salaries', placeId: 'cash', description: 'سلفة كريم' },
  ] });
  const b = ledger.build(db);
  const full = ledger.accountLedger(b, '6300', {});
  assert.strictEqual(full.lines.length, 3);
  const red = ledger.accountLedger(b, '6300', { redact: true });
  assert.deepStrictEqual(red.lines.map((l) => [l.date, l.debit]), [['2026-12-02', 7000], ['2026-12-05', 500]]);
  assert.ok(!/أحمد|منى|كريم/.test(JSON.stringify(red)));
  // (D-55: folded onto the month's last date, Finance's balance sheet on 3 December left out the 7,000 paid on the 2nd.)
  const mid = (books) => ledger.balanceSheet(books, { to: '2026-12-03' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(mid(ledger.redactBooks(b)).totals || mid(ledger.redactBooks(b)))), JSON.parse(JSON.stringify(mid(b).totals || mid(b))));
  assert.ok(!/أحمد|منى|كريم/.test(JSON.stringify(ledger.redactBooks(b))));
});

test('D-4: the two profit views differ only by timing, and by how much (a fixed example)', () => {
  // Ordered and paid in December, shipped in January: «الأرباح والطلبات» counts it in December (order date), the books
  // in January (shipping day). The courier counts in each the same 40.
  const o = order({ createdAt: at('2026-12-28'), shipment: { shippedAt: at('2027-01-03') }, items: [{ id: 'i1', productId: 'mug', price: 300, status: 'shipped' }] });
  const db = shop({ orders: [o] });
  const b = ledger.build(db);
  const quick = accounting.report({ orders: [o], costs: {}, expenses: [], settings: { shippingCost: 40 }, from: '2026-12-01', to: '2026-12-31' }).totals;
  const decBooks = ledger.incomeStatement(b, { from: '2026-12-01', to: '2026-12-31' });
  const janBooks = ledger.incomeStatement(b, { from: '2027-01-01', to: '2027-01-31' });
  assert.strictEqual(quick.revenue, 350, 'quick view: December');
  assert.strictEqual(decBooks.revenue, 0, 'books: nothing in December');
  assert.strictEqual(janBooks.revenue, 350, 'books: January, when it shipped');
  assert.strictEqual(quick.grossProfit, janBooks.gross, 'the same profit, a month apart');
});

test('the quick view\'s cost of an order = the books\' cost (5100 + 5200), for a T-shirt printed at a DTF printer and embroidered at a workshop (owner, 3 Dec: the embroidery was counted twice)', () => {
  // Typed costs: print 40, embroidery 60. The two jobs' real charges: 35 at the DTF printer, 70 at the workshop.
  const o = order({ createdAt: at('2026-12-03'), shipment: { shippedAt: at('2026-12-06') },
    items: [{ id: 'i1', productId: 'tshirt', price: 300, status: 'shipped', sides: [{ id: 'front', process: 'embroidery' }, { id: 'back', process: 'dtf' }] }] });
  const jobCharges = [
    { id: 'j1', partyId: 'h-h1', itemId: 'i1', jobId: 'A1', process: 'dtf', amount: 35, priced: true, date: '2026-12-03' },
    { id: 'j2', partyId: 'h-h1', itemId: 'i1', jobId: 'B1', process: 'embroidery', amount: 70, priced: true, date: '2026-12-04' },
  ];
  const costs = { tshirt: { printFirst: 40, printExtra: 20, embroidery: 60 } };
  const b = ledger.build(shop({ orders: [o], printHouses: [HOUSE], jobCharges, costs }));
  const range = { from: '2026-12-01', to: '2026-12-31' };
  const quick = accounting.report({ orders: [o], costs, expenses: [], settings: { shippingCost: 40 }, jobCharges, ...range });
  const t = ledger.totals(b, range);
  const books = ['5100', '5200'].reduce((n, c) => n + (((t.get(c) || {}).debit || 0) - ((t.get(c) || {}).credit || 0)), 0);
  assert.strictEqual(books, 105, 'the books: the two charges once each');
  assert.strictEqual(quick.orders[0].itemCost, books, '«الأرباح والطلبات»: the same cost');
  assert.strictEqual(quick.totals.grossProfit, ledger.incomeStatement(b, range).gross, 'and the same profit');
});

// ---------- Always balanced: a generated shop, cross-checked with the screens ----------
const { generated } = require('./acct-fixture');

test('always balanced: a generated shop balances in every entry and in total, and matches the screens (places, stock, wallets, parties)', () => {
  for (const seed of [7, 42, 2026]) {
    const db = generated(seed);
    const b = ledger.build(db);
    balancedEverywhere(b);
    const t = ledger.totals(b);
    const bal = (code) => ((t.get(code) || {}).after || 0);
    // Each place = its opening + the cash book from the start (finance.placeBalances).
    const book = finance.placeBalances(db, finance.cashMoves(db, START));
    for (const p of book) {
      const code = ledger.placeCode(db, p.id);
      const opening = p.id === 'cash' ? 50000 : 0;
      assert.ok(Math.abs(bal(code) - (opening + p.balance)) < 0.02, `seed ${seed}: ${p.id} ${bal(code)} = ${opening + p.balance}`);
    }
    // Stock = the lots' value less what owed pieces cost (they left stock before a lot came: stock.settleOwed).
    const owed = (db.stockMoves || []).filter((m) => m.owed > 1e-9 && !m.undone).reduce((n, m) => n + m.owed * m.owedUnit, 0);
    const value = (db.materials || []).reduce((n, m) => n + stock.stockOf(db, m.id).value, 0);
    assert.ok(Math.abs(bal('1300') - (value - owed)) < 0.05 * Math.max(1, (db.stockLots || []).length) / 10 + 0.05, `seed ${seed}: stock ${bal('1300')} = ${value - owed}`);
    // 2310 = the wallets' total (on its credit side).
    const wallets = Object.values(db.wallets).reduce((n, w) => n + w.balance, 0);
    assert.ok(Math.abs(-bal('2310') - wallets) < 0.02, `seed ${seed}: wallets ${-bal('2310')} = ${wallets}`);
    // Each supplier and printer / workshop = its statement (finance.balanceOf).
    for (const p of finance.partiesOf(db)) {
      const own = finance.balanceOf(finance.entriesOf(db, p.id));
      const inBooks = -b.entries.reduce((n, e) => n + e.lines.filter((l) => l.party === p.id).reduce((m, l) => m + l.debit - l.credit, 0), 0);
      assert.ok(Math.abs(inBooks - own) < 0.02, `seed ${seed}: ${p.id} ${inBooks} = ${own}`);
    }
    // The customers' accounts never run below zero per order: 2300 and 2320 hold real money.
    for (const [oid, v] of b.orderBal) {
      assert.ok(v.bal > -0.02, `seed ${seed}: order ${oid} 2300 ${v.bal}`);
      assert.ok(v.due > -0.02, `seed ${seed}: order ${oid} 2320 ${v.due}`);
    }
  }
});

test('edits and voids change the books on the next read (nothing stored to go out of step)', () => {
  const db = shop({ expenses: [{ id: 'e1', date: '2026-12-02', amount: 100, category: 'rent', placeId: 'cash' }] });
  assert.ok(ledger.build(db).entries.some((e) => e.id === 'exp-e1'));
  db.expenses[0].amount = 150;
  assert.deepStrictEqual(linesOf(ledger.build(db), 'exp-e1'), ['6100:150/0', '1101:0/150']);
  const r = ledger.voidRecord(db, 'expense', 'e1', { by: 'u1', byName: 'Hoda' }, 'typo');
  assert.deepStrictEqual([r.void.byName, r.void.why], ['Hoda', 'typo']);
  assert.ok(db.expenses.length === 1, 'kept, never deleted');
  assert.ok(!ledger.build(db).entries.some((e) => e.id === 'exp-e1'));
  assert.strictEqual(ledger.voidRecord(db, 'expense', 'e1', {}), null, 'a second void finds nothing');
});

test('the cache: the same stamp gives the same answer; a new stamp works it out again', () => {
  ledger._clearCache();
  const db = shop({ expenses: [{ id: 'e1', date: '2026-12-02', amount: 100, category: 'rent', placeId: 'cash' }] });
  const a = ledger.build(db, { stamp: 's1' });
  db.expenses[0].amount = 999;
  assert.strictEqual(ledger.build(db, { stamp: 's1' }), a);
  assert.notStrictEqual(ledger.build(db, { stamp: 's2' }), a);
  ledger._clearCache();
});

test('the biggest case (#145): a year with 5,000 orders and 2,000 expenses reports in under a second', () => {
  const db = generated(99, { orders: 5000, days: 360 });
  for (let k = 0; k < 2000; k++) db.expenses.push({ id: `bx${k}`, date: finance.addDays(START, k % 360), amount: 10 + (k % 90), category: 'other', placeId: 'cash' });
  const t0 = Date.now();
  const b = ledger.build(db);
  ledger.incomeStatement(b, { from: '2027-01-01', to: '2027-12-31' });
  ledger.balanceSheet(b, {});
  ledger.trialBalance(b, {});
  ledger.accountLedger(b, '4100', {});
  const ms = Date.now() - t0;
  assert.ok(ms < 1000, `${ms} ms`);
  assert.ok(ledger.trialBalance(b).balanced);
});

// ---------- The Excel for the accountant ----------
test('the Excel opens: a real .xlsx whose sheets read back, totals equal to the reports, right to left in Arabic', () => {
  const db = generated(5, { orders: 40, days: 30 });
  const b = ledger.build(db);
  const buf = excel.workbook(b, { lang: 'ar', from: START, to: '2026-12-31' });
  const files = new Map([...readZip(buf)].map(([n, d]) => [n, d.toString('utf8')]));
  for (const f of ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet5.xml']) assert.ok(files.has(f), f);
  const wb = files.get('xl/workbook.xml');
  for (const name of ['القيود', 'ميزان المراجعة', 'قائمة الدخل', 'الميزانية', 'دفتر الأستاذ']) assert.ok(wb.includes(`name="${name}"`), name);
  assert.match(files.get('xl/worksheets/sheet2.xml'), /rightToLeft="1"/);
  const tb = ledger.trialBalance(b, { from: START, to: '2026-12-31' });
  // The trial balance's total row carries the same debit and credit as the report.
  const last = files.get('xl/worksheets/sheet2.xml').match(/<row r="\d+">(?:(?!<row).)*<\/row><\/sheetData>/)[0];
  const nums = [...last.matchAll(/<v>([-\d.]+)<\/v>/g)].map((m) => Number(m[1]));
  assert.deepStrictEqual(nums.slice(0, 2), [tb.debit, tb.credit]);
  const en = excel.workbook(b, { lang: 'en' });
  const enFiles = new Map([...readZip(en)].map(([n, d]) => [n, d.toString('utf8')]));
  assert.ok(enFiles.get('xl/workbook.xml').includes('name="Trial balance"'));
  assert.ok(!/rightToLeft/.test(enFiles.get('xl/worksheets/sheet1.xml')));
});

test('#184 materials used for an order\'s item follow its sale too: through 1320 until the order ships', () => {
  const o = order({ items: [{ id: 'i1', price: 300 }], shipment: { shippedAt: at('2026-12-07') } });
  const db = shop({ orders: [o], materials: mats });
  stock.addLot(db, { materialId: 'm1', qty: 10, unitCost: 18, date: '2026-12-02', source: 'bill', billId: 'bx', at: at('2026-12-02'), id: 'lot1' });
  stock.consume(db, { materialId: 'm1', qty: 2, kind: 'use', date: '2026-12-03', at: at('2026-12-03'), id: 'u1', itemId: 'i1', orderNo: 'POD-1001' });
  const b = ledger.build(db);
  assert.deepStrictEqual(linesOf(b, 'sm-u1'), ['1320:36/0', '1310:0/36']);
  assert.deepStrictEqual(linesOf(b, 'sm-u1-done'), ['5100:36/0', '1320:0/36']);
  assert.strictEqual(b.entries.find((e) => e.id === 'sm-u1-done').date, '2026-12-07');
});
