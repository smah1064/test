'use strict';

// «الدفاتر» A generated shop for the books' tests and screenshots (docs/accounting/how-it-works.md, "Tests"): seeded
// random orders, payments (recorded, marked, over, part), wallets, refunds, cancels and expiries, bills (some voided),
// payments and returns to suppliers and printers & workshops, job charges, stock in and out through the real FIFO rules
// (src/stock.js), cash moves and expenses, from a start date with an opening. The same seed gives the same shop.
// `everything(db, seed, { boxes, months })` adds the books' own records on top (stages 2 to 5): sub-boxes with
// expenses in every state, manual receipts, cheques through their statuses, employees with advances and approved,
// paid payroll months, machines bought, on credit, in the opening, sold; for the whole check and the biggest case.
const finance = require('../src/finance');
const stock = require('../src/stock');
const accounting = require('../src/accounting');

const START = '2026-12-01';
const at = (day, h = 10) => `${day}T${String(h).padStart(2, '0')}:00:00.000Z`;
const shop = (extra = {}) => ({ orders: [], books: { startDate: START }, accountSettings: { shippingCost: 40 }, ...extra });
const SUP = { id: 's1', kind: 'supplier', name: 'مصنع الأمل' };
const HOUSE = { id: 'h1', name: 'مطبعة النور' };
const mats = [{ id: 'm1', name: 'Mug 11oz', unit: 'piece', suppliers: [{ partyId: 's1', price: 20 }] }];

/** A seeded random shop with every kind of record, made through the real stock rules. */
function generated(seed, { orders: nOrders = 120, days = 60, start = START } = {}) {
  let x = seed;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const amount = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
  const dayN = (n) => finance.addDays(start, n);
  const places = ['cash', 'bank', 'vodafone', 'instapay'];
  const db = shop({ books: { startDate: start }, parties: [SUP, { id: 's2', kind: 'supplier', name: 'Paper Co' }], printHouses: [HOUSE], materials: [...mats, { id: 'm2', name: 'A4', unit: 'sheet', suppliers: [] }], wallets: {}, bills: [], supPayments: [], supReturns: [], jobCharges: [], cashMoves: [], expenses: [] });
  db.books.opening = { lines: [{ account: '1101', amount: 50000, side: 'debit' }, { account: '3100', amount: 25000, side: 'credit' }, { account: '3200', amount: 25000, side: 'credit' }] };
  let id = 0;
  const nid = (p) => `${p}${++id}`;
  const wallet = (phone, amt, why, orderNo, when) => {
    const w = db.wallets[phone] || (db.wallets[phone] = { balance: 0, entries: [] });
    w.balance = Math.round((w.balance + amt) * 100) / 100;
    w.entries.push({ id: nid('w'), amount: amt, at: when, why, ...(orderNo ? { orderNo } : {}) });
  };
  for (let n = 0; n < days; n += 3) {
    const d = dayN(n);
    const party = pick(['s1', 's2', 'h-h1']);
    const lines = party === 'h-h1' ? [{ text: 'Banner', qty: 1, price: amount(50, 400) }] : [{ materialId: pick(['m1', 'm2']), text: 'x', qty: Math.ceil(rnd() * 40), price: amount(1, 30) }, { text: 'delivery', qty: 1, price: amount(10, 60) }];
    lines.forEach((l) => { l.total = Math.round(l.qty * l.price * 100) / 100; });
    const bill = { id: nid('b'), partyId: party, date: d, createdAt: at(d), total: Math.round(lines.reduce((s, l) => s + l.total, 0) * 100) / 100, lines, ...(rnd() < 0.1 ? { void: { at: at(d, 12) } } : {}) };
    db.bills.push(bill);
    if (!bill.void) for (const l of lines) if (l.materialId) stock.addLot(db, { materialId: l.materialId, qty: l.qty, unitCost: l.price, date: d, source: 'bill', billId: bill.id, partyId: party, at: at(d), id: nid('lot') });
    if (bill.void) stock.voidBillLots(db, bill.id, at(d, 12));
    if (rnd() < 0.7) db.supPayments.push({ id: nid('sp'), partyId: party, amount: amount(10, 300), date: d, placeId: pick(places), createdAt: at(d, 13), ...(rnd() < 0.1 ? { void: { at: at(d, 14) } } : {}) });
    if (rnd() < 0.3) {
      const mv = stock.consume(db, { materialId: 'm1', qty: 1, kind: 'return', date: d, at: at(d, 15), id: nid('mv') });
      db.supReturns.push({ id: nid('sr'), partyId: 's1', amount: amount(5, 30), date: d, moveId: mv.id, materialId: 'm1', qty: 1, createdAt: at(d, 15) });
    }
    if (rnd() < 0.3) db.supReturns.push({ id: nid('sr'), partyId: party, amount: amount(5, 30), date: d, text: 'discount', createdAt: at(d, 15) });
    if (rnd() < 0.4) stock.consume(db, { materialId: pick(['m1', 'm2']), qty: Math.ceil(rnd() * 3), kind: 'waste', date: d, at: at(d, 16), id: nid('mv') });
    if (rnd() < 0.3) stock.countStock(db, { materialId: pick(['m1', 'm2']), counted: Math.floor(rnd() * 30), date: d, at: at(d, 17), id: nid('cnt') });
    db.expenses.push({ id: nid('e'), date: d, amount: amount(20, 900), category: pick(['rent', 'utilities', 'marketing', 'shipping', 'other', 'materials', 'salaries']), ...(rnd() < 0.8 ? { placeId: pick(places) } : rnd() < 0.5 ? { paid: { date: dayN(n + 2), placeId: pick(places), at: at(dayN(n + 2)) } } : {}), ...(rnd() < 0.05 ? { void: { at: at(d) } } : {}) });
    const kind = pick(['transfer', 'deposit', 'withdraw', 'count']);
    if (kind === 'transfer') { const [a, b2] = [pick(places), pick(places)]; if (a !== b2) db.cashMoves.push({ id: nid('cm'), kind, date: d, from: a, to: b2, amount: amount(100, 900), ...(rnd() < 0.5 ? { fee: amount(1, 20) } : {}) }); }
    if (kind === 'deposit') { const reason = pick(['capital', 'income', 'other']); db.cashMoves.push({ id: nid('cm'), kind, date: d, placeId: pick(places), amount: amount(10, 2000), reason, ...(reason === 'capital' && rnd() < 0.8 ? { partnerId: pick(['ezzat', 'sherif']) } : {}) }); }
    if (kind === 'withdraw') { const reason = pick(['drawings', 'fees', 'other']); db.cashMoves.push({ id: nid('cm'), kind, date: d, placeId: pick(places), amount: -amount(10, 500), reason, ...(reason === 'drawings' ? { partnerId: pick(['ezzat', 'sherif']) } : {}) }); }
    if (kind === 'count') db.cashMoves.push({ id: nid('cm'), kind, date: d, placeId: pick(places), counted: 0, amount: amount(-50, 50) });
  }
  for (let k = 0; k < nOrders; k++) {
    const d = dayN(Math.floor(rnd() * (days - 6)));
    const phone = `0100000${String(Math.floor(rnd() * 30)).padStart(4, '0')}`;
    const items = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => ({ id: nid('i'), productId: 'mug', price: amount(80, 600) }));
    if (rnd() < 0.1) items.push({ id: nid('i'), productId: 'mug', price: 0, gift: true });
    const subtotal = Math.round(items.reduce((s, i) => s + i.price, 0) * 100) / 100;
    const discount = rnd() < 0.3 ? amount(5, Math.min(50, subtotal)) : 0;
    const shipping = pick([0, 50, 75]);
    const total = Math.round((subtotal - discount + shipping) * 100) / 100;
    const number = `POD-${2000 + k}`;
    const o = { id: nid('o'), number, createdAt: at(d), customer: { name: `C${k}`, phone }, items, subtotal, discount, shipping, total, payment: { method: pick(['wallet', 'instapay', 'transfer']), status: 'awaiting', amount: total, received: [] } };
    const w = db.wallets[phone];
    if (w && w.balance > 0 && rnd() < 0.5) {
      const credit = Math.min(w.balance, total);
      o.creditUsed = credit;
      o.payment.amount = Math.round((total - credit) * 100) / 100;
      wallet(phone, -credit, 'spent', number, at(d, 9));
    }
    const fate = rnd();
    const payDay = d;
    if (o.payment.amount > 0 && fate < 0.85) {
      if (rnd() < 0.15) { o.payment.status = 'paid'; o.payment.paidAt = at(payDay, 11); } else {
        const over = rnd() < 0.15 ? amount(1, 20) : 0;
        o.payment.received.push({ id: nid('r'), amount: Math.round((o.payment.amount + over) * 100) / 100, at: at(payDay, 11), placeId: pick(places) });
        o.payment.status = 'paid';
        o.payment.paidAt = at(payDay, 11);
        if (over) wallet(phone, over, 'overpaid', number, at(payDay, 11).replace('.000Z', '.010Z'));
      }
    } else if (o.payment.amount > 0 && fate < 0.92) {
      o.payment.received.push({ id: nid('r'), amount: Math.round(o.payment.amount / 2 * 100) / 100, at: at(payDay, 11), placeId: pick(places) });
      o.payment.status = 'expired';
      o.cancelled = { at: at(dayN(Math.min(days, Math.floor((Date.parse(d) - Date.parse(start)) / 864e5) + 2)), 12), by: 'system', reason: 'notPaid', auto: true };
      const part = o.payment.received[0].amount;
      o.payment.toCredit = part;
      wallet(phone, part, 'partNotCompleted', number, o.cancelled.at.replace('.000Z', '.005Z'));
      if (o.creditUsed) wallet(phone, o.creditUsed, 'creditBack', number, o.cancelled.at.replace('.000Z', '.006Z'));
    } else if (o.payment.amount === 0) { o.payment.status = 'paid'; o.payment.paidAt = at(d, 9); }
    const paid = o.payment.status === 'paid';
    const later = (n2, h) => at(finance.addDays(d, n2), h);
    if (paid) {
      const r = rnd();
      if (r < 0.15) {
        o.cancelled = { at: later(1, 12), reason: 'asked' };
        if (o.creditUsed) wallet(phone, o.creditUsed, 'cancelBack', number, later(1, 12).replace('.000Z', '.004Z'));
        if (rnd() < 0.7) o.refunds = [{ id: nid('f'), amount: Math.round(accounting.cashPaid(o) * (rnd() < 0.5 ? 1 : 0.5) * 100) / 100, at: later(2, 12), placeId: pick(places) }].filter((f) => f.amount > 0);
      } else {
        if (rnd() < 0.1) o.refunds = [{ id: nid('f'), amount: Math.min(20, accounting.cashPaid(o)), at: later(1, 9) }].filter((f) => f.amount > 0);
        if (r < 0.85) {
          o.shipment = { shippedAt: later(2, 15) };
          if (rnd() < 0.3) o.actualShipping = amount(20, 70);
          if (rnd() < 0.2) o.refunds = [...(o.refunds || []), { id: nid('f'), amount: 30, at: later(4, 10) }];
        }
        for (const it of items) {
          if (rnd() < 0.5) db.jobCharges.push({ id: nid('j'), partyId: 'h-h1', itemId: it.id, orderNo: number, amount: amount(10, 90), priced: true, date: finance.addDays(d, 1), createdAt: later(1, 10) });
          if (rnd() < 0.6) stock.consume(db, { materialId: pick(['m1', 'm2']), qty: 1, kind: 'use', date: finance.addDays(d, 1), at: later(1, 11), id: nid('mv'), itemId: it.id, orderNo: number, ...(rnd() < 0.1 ? { note: 'gift' } : {}) });
        }
      }
    }
    db.orders.push(o);
  }
  // Management's credit by hand.
  wallet('01000000001', 75, 'manual', null, at(dayN(5)));
  return db;
}


/**
 * The books' own records on a generated shop (stages 2 to 5). The opening grows to hold the machines owned on the start
 * day (balanced with more capital). Months of payroll are approved and paid from the start month on.
 */
function everything(db, seed, { boxes: nBoxes = 6, months = 2, start = (db.books || {}).startDate || START } = {}) {
  const payroll = require('../src/acct-payroll');
  let x = seed * 7 + 3;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const amount = (lo, hi) => Math.round((lo + rnd() * (hi - lo)) * 100) / 100;
  const dayN = (n) => finance.addDays(start, n);
  const places = ['cash', 'bank', 'vodafone', 'instapay'];
  let id = 0;
  const nid = (p) => `${p}x${++id}`;
  const span = Math.max(28, months * 30);
  // Sub-boxes: each held by a staff login, funded, refilled, expenses waiting, approved, rejected, paid from a place.
  db.staff = db.staff || [];
  db.boxes = [];
  db.boxMoves = [];
  db.boxExpenses = [];
  for (let i = 0; i < nBoxes; i++) {
    const staffId = `st${i}`;
    db.staff.push({ id: staffId, name: `Staff ${i}`, username: `staff${i}`, roles: ['operations'] });
    const box = { id: nid('box'), holderStaffId: staffId, name: `Staff ${i}`, placeId: 'cash', createdAt: at(dayN(0)) };
    db.boxes.push(box);
    db.boxMoves.push({ id: nid('bm'), boxId: box.id, kind: 'fund', amount: 5000, placeId: 'cash', date: dayN(0), createdAt: at(dayN(0)) });
    for (let k = 0; k < 8; k++) {
      const d = dayN(1 + Math.floor(rnd() * (span - 2)));
      const status = pick(['waiting', 'approved', 'approved', 'rejected']);
      const ex = { id: nid('bx'), boxId: box.id, amount: amount(20, 400), categoryId: pick(['transport', 'packaging', 'hospitality', 'other']), text: 'x', date: d, createdAt: at(d), status };
      if (status !== 'waiting') ex.review = { at: at(finance.addDays(d, 1), 12), byName: 'owner', ...(status === 'rejected' ? { why: 'no' } : {}) };
      db.boxExpenses.push(ex);
    }
    if (rnd() < 0.5) { const d = dayN(Math.floor(span / 2)); db.boxMoves.push({ id: nid('bm'), boxId: box.id, kind: 'refill', amount: 800, placeId: 'cash', date: d, createdAt: at(d, 15) }); }
    if (i === 0) { const d = dayN(5); db.boxExpenses.push({ id: nid('bx'), boxId: box.id, amount: 6200, categoryId: 'materials', text: 'big', date: d, createdAt: at(d), status: 'approved', paidFromPlace: 'bank', review: { at: at(d, 14), byName: 'owner', way: 'main' } }); }
  }
  // Manual receipts.
  db.manualReceipts = [];
  for (let k = 0; k < 6; k++) { const d = dayN(Math.floor(rnd() * span)); db.manualReceipts.push({ id: nid('mr'), dir: k % 2 ? 'out' : 'in', date: d, placeId: pick(places), account: k % 2 ? '6950' : '4500', amount: amount(50, 900), text: 'x', createdAt: at(d) }); }
  // Cheques through their statuses.
  db.cheques = [];
  for (let k = 0; k < 10; k++) {
    const d = dayN(Math.floor(rnd() * (span - 10)));
    const dir = k % 3 === 0 ? 'out' : 'in';
    const c = { id: nid('cq'), dir, no: String(1000 + k), bank: 'NBE', name: 'x', amount: amount(500, 9000), date: d, dueDate: finance.addDays(d, 5), createdAt: at(d), history: [] };
    if (dir === 'out') { c.partyId = pick(['s1', 's2']); c.account = '2100'; c.status = 'issued'; c.history.push({ status: 'issued', date: d }); if (rnd() < 0.6) { c.status = 'cashed'; c.placeId = 'bank'; c.history.push({ status: 'cashed', date: finance.addDays(d, 5), placeId: 'bank' }); } }
    else { c.account = pick(['4500', '1350']); c.status = 'held'; c.history.push({ status: 'held', date: d }); const r = rnd(); if (r < 0.7) { c.status = 'deposited'; c.placeId = 'bank'; c.history.push({ status: 'deposited', date: finance.addDays(d, 1), placeId: 'bank' }); } if (r < 0.5) { c.status = 'cleared'; c.history.push({ status: 'cleared', date: finance.addDays(d, 5), placeId: 'bank' }); } else if (r < 0.6) { c.status = 'bounced'; c.history.push({ status: 'bounced', date: finance.addDays(d, 5) }); } }
    db.cheques.push(c);
  }
  // Employees (one linked to the first box's holder), advances, approved and paid months.
  db.employees = [
    { id: 'e1', name: 'Karim', pay: { kind: 'monthly', base: 6000 }, active: true },
    { id: 'e2', name: 'Mahmoud', pay: { kind: 'daily', rate: 250 }, active: true },
    { id: 'e3', name: 'Youssef', pay: { kind: 'piece', rate: 300 }, active: true },
    { id: 'e4', name: 'Ahmed', pay: { kind: 'monthly', base: 5000 }, staffId: nBoxes ? 'st0' : undefined, active: true },
  ];
  db.advances = [{ id: nid('adv'), employeeId: 'e1', amount: 3000, date: dayN(2), placeId: 'cash', plan: { kind: 'months', months: 3 }, createdAt: at(dayN(2)) }, { id: nid('adv'), employeeId: 'e4', amount: 500, date: dayN(3), placeId: 'cash', plan: { kind: 'next' }, createdAt: at(dayN(3)) }];
  db.payrolls = {};
  for (let m = 0, ym = start.slice(0, 7); m < months; m++, ym = payroll.addMonths(ym, 1)) {
    const lines = payroll.draftLines(db, ym, { e2: { units: 20 + m % 5 }, e3: { units: 10 + m % 4 }, e1: { extra: m % 2 ? 300 : 0 } });
    const last = payroll.lastDay(ym);
    const approvedAt = at(finance.addDays(last, 1), 9);
    for (const l of lines) if (l.net > 0) l.paid = [{ id: nid('pay'), amount: l.net, placeId: pick(['cash', 'bank']), date: finance.addDays(last, 2), at: at(finance.addDays(last, 2)) }];
    db.payrolls[ym] = { status: 'approved', lines, approvedAt };
  }
  // Machines: two in the opening, one paid from the bank, one on credit from a supplier, one sold.
  db.assets = [
    { id: 'as1', name: 'DTF', cost: 60000, scrap: 0, lifeMonths: 60, spent: 1000, opening: true, createdAt: at(start) },
    { id: 'as2', name: 'Press', cost: 18000, scrap: 0, lifeMonths: 36, spent: 500, opening: true, createdAt: at(start) },
    { id: 'as3', name: 'Laptop', cost: 24000, scrap: 2400, lifeMonths: 48, date: dayN(3), from: { placeId: 'bank' }, createdAt: at(dayN(3)) },
    { id: 'as4', name: 'Cutter', cost: 9000, scrap: 0, lifeMonths: 24, date: dayN(6), from: { partyId: 's2' }, createdAt: at(dayN(6)) },
    { id: 'as5', name: 'Old printer', cost: 3000, scrap: 0, lifeMonths: 12, date: dayN(1), from: { placeId: 'cash' }, createdAt: at(dayN(1)), disposed: { date: dayN(Math.min(70, span - 1)), price: 2100, placeId: 'cash', at: at(dayN(Math.min(70, span - 1)), 16) } },
  ];
  const o = db.books.opening.lines;
  o.push({ account: '1500', amount: 60000, side: 'debit', party: 'a-as1' }, { account: '1590', amount: 1000, side: 'credit', party: 'a-as1' }, { account: '1500', amount: 18000, side: 'debit', party: 'a-as2' }, { account: '1590', amount: 500, side: 'credit', party: 'a-as2' }, { account: '3100', amount: 38250, side: 'credit' }, { account: '3200', amount: 38250, side: 'credit' });
  return db;
}

module.exports = { generated, everything, START, at, shop, SUP, HOUSE, mats };
