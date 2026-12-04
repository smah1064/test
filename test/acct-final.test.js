'use strict';

// «الدفاتر» THE WHOLE CHECK across the five stages (plan §11; the brief: "After stage 5, run the whole check again"):
// a generated shop with every kind of record (orders, payments, wallets, refunds, bills, stock, cash moves, expenses,
// sub-boxes, manual receipts, cheques, payroll, machines) balances in every entry and in total, the balance sheet
// balances on any day, and the books equal every screen: each place = the cash book, each supplier and printer /
// workshop = its statement, each box = its state, 2310 = the wallets, salaries owed = what is left to pay, each
// machine's lines = its numbers. Then the biggest case (#145): a year with 5,000 orders, 2,000 expenses, 300 bills, 50
// boxes and 12 payroll months reports in under a second, balanced. (The Finance privacy scan is in
// test/acct-payroll.test.js; start again in test/acct-reset.test.js.)
const test = require('node:test');
const assert = require('node:assert');
const ledger = require('../src/ledger');
const finance = require('../src/finance');
const boxes = require('../src/acct-boxes');
const assets = require('../src/acct-assets');
const payroll = require('../src/acct-payroll');
require('../src/acct-cheques');
require('../src/acct-routes'); // (the manual receipts' rule is registered with the routes)
const { generated, everything, START } = require('./acct-fixture');

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.02, `${msg}: ${a} = ${b}`);

test('always balanced, every record kind: every entry, the total, the balance sheet on any day, and every screen\'s numbers', () => {
  for (const seed of [7, 42, 2026]) {
    ledger._clearCache();
    const db = everything(generated(seed), seed, { boxes: 6, months: 2 });
    const b = ledger.build(db);
    for (const e of b.entries) {
      const d = e.lines.reduce((n, l) => n + l.debit, 0);
      const c = e.lines.reduce((n, l) => n + l.credit, 0);
      near(d, c, `seed ${seed}: ${e.id} balanced`);
    }
    assert.ok(ledger.trialBalance(b).balanced, `seed ${seed}: trial balance`);
    for (const day of [START, finance.addDays(START, 20), finance.addDays(START, 45), '2027-12-31']) assert.ok(ledger.balanceSheet(b, { to: day }).balanced, `seed ${seed}: balance sheet on ${day}`);
    const t = ledger.totals(b);
    const bal = (code) => ((t.get(code) || {}).after || 0);
    // Each place = its opening + the cash book (which lists the books' own money records too: D-41).
    for (const p of finance.placeBalances(db, finance.cashMoves(db, START))) near(bal(ledger.placeCode(db, p.id)), (p.id === 'cash' ? 50000 : 0) + p.balance, `seed ${seed}: place ${p.id}`);
    // Each supplier and printer / workshop = its statement (bills, payments, returns, cheques, a machine on credit).
    for (const p of finance.partiesOf(db)) {
      const inBooks = -b.entries.reduce((n, e) => n + e.lines.filter((l) => l.party === p.id).reduce((m, l) => m + l.debit - l.credit, 0), 0);
      near(inBooks, finance.balanceOf(finance.entriesOf(db, p.id)), `seed ${seed}: party ${p.id}`);
    }
    // Each box = its state.
    for (const box of db.boxes) near(bal(ledger.boxCode(db, box.id)), boxes.boxState(db, box).left, `seed ${seed}: box ${box.id}`);
    // 2310 = the wallets; 2400 = salaries approved and not paid yet.
    near(-bal('2310'), Object.values(db.wallets).reduce((n, w) => n + w.balance, 0), `seed ${seed}: wallets`);
    const left = Object.values(db.payrolls).reduce((n, p) => n + payroll.monthTotals(p).left, 0);
    near(-bal('2400'), left, `seed ${seed}: salaries owed`);
    // Each machine: 1500 = its cost while kept; 1590 = what was spread; all back to zero once sold.
    for (const a of db.assets) {
      const mine = (code) => b.entries.reduce((n, e) => n + e.lines.filter((l) => l.account === code && l.party === `a-${a.id}`).reduce((m, l) => m + l.debit - l.credit, 0), 0);
      if (a.disposed) { near(mine('1500'), 0, `seed ${seed}: ${a.id} cost out`); near(mine('1590'), 0, `seed ${seed}: ${a.id} spread out`); } else {
        near(mine('1500'), a.cost, `seed ${seed}: ${a.id} cost`);
        const spread = (a.opening ? a.spent : 0) + assets.schedule(a, { startDate: START, until: finance.dayOf(new Date().toISOString()).slice(0, 7) }).reduce((n, s) => n + s.amount, 0);
        near(-mine('1590'), spread, `seed ${seed}: ${a.id} spread`);
      }
    }
    // Without `payroll`: the same totals, one salaries line a month, no name.
    const red = ledger.redactBooks(b);
    assert.ok(ledger.trialBalance(red).balanced);
    assert.ok(!/Karim|Mahmoud|Youssef/.test(JSON.stringify(red.entries.filter((e) => !/^b[mx]-/.test(e.id)))), `seed ${seed}: no name for Finance`);
  }
});

test('the biggest case (#145): a year with 5,000 orders, 2,000 expenses, 300 bills, 50 boxes and 12 payroll months reports in under a second', () => {
  ledger._clearCache();
  const db = everything(generated(99, { orders: 5000, days: 360 }), 99, { boxes: 50, months: 12 });
  for (let k = 0; k < 2000; k++) db.expenses.push({ id: `bx${k}`, date: finance.addDays(START, k % 360), amount: 10 + (k % 90), category: 'other', placeId: 'cash' });
  while (db.bills.length < 300) { const d = finance.addDays(START, db.bills.length % 360); db.bills.push({ id: `bb${db.bills.length}`, partyId: 's2', date: d, createdAt: `${d}T10:00:00.000Z`, total: 100, lines: [{ text: 'x', qty: 1, price: 100, total: 100 }] }); }
  assert.ok(db.orders.length >= 5000 && db.bills.length >= 300 && db.boxes.length === 50 && Object.keys(db.payrolls).length === 12);
  // (The best of three tries: the full test run shares the machine with other test files at the same time.)
  let ms = Infinity;
  let b;
  for (let i = 0; i < 3 && ms >= 1000; i++) {
    ledger._clearCache();
    const t0 = Date.now();
    b = ledger.build(db);
    ledger.incomeStatement(b, { from: '2027-01-01', to: '2027-12-31' });
    ledger.balanceSheet(b, {});
    ledger.trialBalance(b, {});
    ledger.accountLedger(b, '4100', {});
    ledger.accountLedger(ledger.redactBooks(b), '6300', { redact: true });
    ms = Math.min(ms, Date.now() - t0);
  }
  assert.ok(ms < 1000, `${ms} ms`);
  assert.ok(ledger.trialBalance(b).balanced);
});
