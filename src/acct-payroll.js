'use strict';

/**
 * «المرتبات» Payroll (Management's decision 8 and answers 5, 7 and C, #142; plan §4 "Advance given", "Payroll month",
 * "A salary paid", §6 employees / advances / payrolls, §8; pictures acc-5 and acc-5-payslip-phone). Guide:
 * docs/accounting/how-it-works.md, "src/acct-payroll.js"; the reasons: decisions.md D-42 to D-49.
 *
 * About 10 people now, more later; paid monthly, by the day or by the piece; advances and deductions, no social
 * insurance; paid by cash, bank or wallet. Prepared and paid by Management only (salaries are private): Finance sees one
 * salaries total per month in the reports and the Excel, never a name or a payslip (src/ledger.js redactBooks).
 *
 *  - An advance («سلفة») is taken back, as Management chooses per advance, all from the next salary or spread over N
 *    months (decision 7). `advanceSchedule` says what each month takes back.
 *  - A rejected sub-box expense is money the person owes (1410): taken from their salary (decision 5c).
 *  - A month: Management fills the days or pieces, any extra and other deductions, approves it, then pays each person
 *    (from a place, with an out receipt). Approved months are fixed; a month nobody was paid in can be reopened.
 *  - Payslips: a person with a dashboard login sees theirs in «مرتبي» (read only); one without gets a PDF by WhatsApp
 *    through a signed link valid 30 days (decision answer 5).
 *
 * Posting (ledger.addRule below):
 *   advance given          Dr 1400 (the person) / Cr the place
 *   month approved         Dr 6300 the gross / Cr 2400; Dr 2400 / Cr 1400 advances taken back; Dr 2400 / Cr 1410 owed
 *                          taken back (dated the month's last day, or the day it was approved if earlier: D-49)
 *   a salary paid          Dr 2400 / Cr the place
 */
const finance = require('./finance');
const ledger = require('./ledger');
const receipts = require('./acct-receipts');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const KINDS = ['monthly', 'daily', 'piece'];
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const pad2 = (n) => String(n).padStart(2, '0');
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`; };
const lastDay = (ym) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${pad2(new Date(Date.UTC(y, m, 0)).getUTCDate())}`; };
/**
 * The day a month's salaries go in the books (D-49): its last day, or the day it was approved when that is earlier (a
 * month approved on the 27th and paid on the 28th must not show the salaries owed «upside down» until the 31st), never
 * before the month's first day.
 */
function postDay(ym, approvedAt) {
  const end = lastDay(ym);
  const day = String(approvedAt || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= end) return end;
  return day < `${ym}-01` ? `${ym}-01` : day;
}

// ---------- Employees ----------
/** An employee as sent: { name, job?, phone?, staffId?, pay: { kind, base?, rate? }, payPlaceId?, active? }. */
function cleanEmployee(db, body, { staff = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const name = text(b.name, 80);
  if (!name) return { error: 'employeeName' };
  const pay = b.pay && typeof b.pay === 'object' ? b.pay : {};
  if (!KINDS.includes(pay.kind)) return { error: 'payKind' };
  const amount = pay.kind === 'monthly' ? finance.amountOf(pay.base) : finance.amountOf(pay.rate);
  if (amount === undefined) return { error: 'badAmount' };
  const phone = text(b.phone, 20).replace(/[^\d+]/g, '');
  if (b.staffId && !staff.some((s) => s.id === b.staffId)) return { error: 'badHolder' };
  if (b.staffId && (db.employees || []).some((e) => e.staffId === b.staffId && e.id !== b.id && e.active !== false)) return { error: 'staffLinked' };
  if (b.payPlaceId && !finance.placesOf(db).some((p) => p.id === b.payPlaceId && !p.archived)) return { error: 'badPlace' };
  return {
    employee: {
      name, ...(text(b.job, 60) ? { job: text(b.job, 60) } : {}), ...(phone ? { phone } : {}), ...(b.staffId ? { staffId: b.staffId } : {}),
      pay: pay.kind === 'monthly' ? { kind: 'monthly', base: amount } : { kind: pay.kind, rate: amount },
      ...(b.payPlaceId ? { payPlaceId: b.payPlaceId } : {}), active: b.active !== false,
    },
  };
}

// ---------- Advances ----------
/** An advance as sent: { employeeId, amount, date, placeId, plan: { kind: 'next' } | { kind: 'months', months } }. */
function cleanAdvance(db, body) {
  const b = body && typeof body === 'object' ? body : {};
  if (!(db.employees || []).some((e) => e.id === b.employeeId && e.active !== false)) return { error: 'badEmployee' };
  const amount = finance.amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  if (!finance.isDay(b.date)) return { error: 'badDate' };
  if (!finance.placesOf(db).some((p) => p.id === b.placeId && !p.archived)) return { error: 'badPlace' };
  const plan = b.plan && b.plan.kind === 'months' ? { kind: 'months', months: Number(b.plan.months) } : { kind: 'next' };
  if (plan.kind === 'months' && !(Number.isInteger(plan.months) && plan.months >= 2 && plan.months <= 24)) return { error: 'badMonths' };
  return { advance: { employeeId: b.employeeId, amount, date: b.date, placeId: b.placeId, plan } };
}
/**
 * What an advance takes back each month (D-42): all from the next month's salary, or the amount in N equal parts (in
 * piastres, the last part takes the rest) starting the month after it was given. [{ month, amount }].
 */
function advanceSchedule(a) {
  const first = addMonths(a.date.slice(0, 7), 1);
  if (!a.plan || a.plan.kind !== 'months') return [{ month: first, amount: round2(a.amount) }];
  const n = a.plan.months;
  const part = Math.floor((a.amount * 100) / n) / 100;
  return Array.from({ length: n }, (_, i) => ({ month: addMonths(first, i), amount: i === n - 1 ? round2(a.amount - part * (n - 1)) : part }));
}
/** What is still owed on an employee's advances, before a month (taken back in approved months before it). */
function advancesLeft(db, employeeId, beforeMonth = '9999-12') {
  const taken = takenBack(db, employeeId, 'advanceBack', beforeMonth);
  const given = round2((db.advances || []).filter((a) => a.employeeId === employeeId && !a.void && a.date.slice(0, 7) < beforeMonth).reduce((n, a) => n + a.amount, 0));
  return round2(given - taken);
}
/** What approved months before `beforeMonth` took back of one kind ('advanceBack' | 'owedBack'). */
function takenBack(db, employeeId, field, beforeMonth) {
  let n = 0;
  for (const [m, p] of Object.entries(db.payrolls || {})) if (m < beforeMonth && p.status === 'approved') for (const l of p.lines || []) if (l.employeeId === employeeId) n += Number(l[field]) || 0;
  return round2(n);
}
/** What an employee owes from rejected sub-box expenses (1410), before a month. Their staff login holds the box. */
function owedBy(db, emp, beforeMonth = '9999-12') {
  if (!emp.staffId) return 0;
  const boxIds = new Set((db.boxes || []).filter((b) => b.holderStaffId === emp.staffId).map((b) => b.id));
  const owed = (db.boxExpenses || []).filter((x) => boxIds.has(x.boxId) && x.status === 'rejected' && !x.void && x.review && finance.dayOf(x.review.at).slice(0, 7) < beforeMonth).reduce((n, x) => n + x.amount, 0);
  return round2(owed - takenBack(db, emp.id, 'owedBack', beforeMonth));
}

// ---------- A payroll month ----------
/**
 * A month's lines as proposed (a draft): each active employee with their base (monthly), or rate × units typed (daily,
 * piece), the advances due back that month (by their schedules, never more than what is still owed), and what they owe
 * from rejected box expenses (all of it, D-44). `typed` keeps what Management typed: { employeeId: { units, extra,
 * extraWhy, otherDeduct, otherWhy, advanceBack, owedBack } }.
 */
function draftLines(db, month, typed = {}) {
  const out = [];
  for (const e of db.employees || []) {
    if (e.active === false || (e.from && e.from.slice(0, 7) > month)) continue;
    const t = typed[e.id] || {};
    const units = e.pay.kind === 'monthly' ? null : Number(t.units) || 0;
    const base = round2(e.pay.kind === 'monthly' ? e.pay.base : (e.pay.rate || 0) * units);
    const left = advancesLeft(db, e.id, month);
    const due = round2((db.advances || []).filter((a) => a.employeeId === e.id && !a.void).flatMap(advanceSchedule).filter((s) => s.month <= month).reduce((n, s) => n + s.amount, 0) - takenBack(db, e.id, 'advanceBack', month));
    const advanceBack = t.advanceBack != null && t.advanceBack !== '' ? round2(Math.min(Number(t.advanceBack) || 0, left)) : round2(Math.max(0, Math.min(due, left)));
    const owedLeft = owedBy(db, e, addMonths(month, 1));
    const owedBack = t.owedBack != null && t.owedBack !== '' ? round2(Math.min(Number(t.owedBack) || 0, owedLeft)) : owedLeft;
    const extra = round2(Number(t.extra) || 0);
    const otherDeduct = round2(Number(t.otherDeduct) || 0);
    const gross = round2(base + extra - otherDeduct);
    out.push({ employeeId: e.id, ...(units != null ? { units } : {}), base, extra, ...(t.extraWhy ? { extraWhy: text(t.extraWhy, 120) } : {}), otherDeduct, ...(t.otherWhy ? { otherWhy: text(t.otherWhy, 120) } : {}), advanceBack, owedBack, gross, net: round2(gross - advanceBack - owedBack), paid: [] });
  }
  return out;
}
/** A month's numbers: gross, taken back, net, paid, left, how many paid in full. */
function monthTotals(p) {
  const lines = (p && p.lines) || [];
  const sum = (f) => round2(lines.reduce((n, l) => n + (typeof f === 'function' ? f(l) : Number(l[f]) || 0), 0));
  const paidOf = (l) => round2((l.paid || []).reduce((n, x) => n + x.amount, 0));
  return { people: lines.length, gross: sum('gross'), base: sum('base'), extra: sum('extra'), advanceBack: sum('advanceBack'), owedBack: sum('owedBack'), otherDeduct: sum('otherDeduct'), net: sum('net'), paid: sum(paidOf), left: round2(sum('net') - sum(paidOf)), paidFull: lines.filter((l) => paidOf(l) >= l.net - 0.004).length };
}
const paidOf = (l) => round2((l.paid || []).reduce((n, x) => n + x.amount, 0));

// ---------- Posting (plan §4 payroll; D-43) ----------
ledger.addRule((db, out) => {
  const L = (en, ar) => ({ en, ar });
  const emp = new Map((db.employees || []).map((e) => [e.id, e]));
  const nameOf = (id) => (emp.get(id) || {}).name || '';
  for (const a of db.advances || []) {
    if (a.void) continue;
    out.push(ledger.entry(`adv-${a.id}`, a.date, a.createdAt, { type: 'advance', id: a.id, employeeId: a.employeeId, receiptNo: a.receiptNo }, L(`Advance: ${nameOf(a.employeeId)}`, `سلفة: ${nameOf(a.employeeId)}`),
      [ledger.dr('1400', a.amount, { party: a.employeeId, name: nameOf(a.employeeId) }), ledger.cr(ledger.placeCode(db, a.placeId) || '1101', a.amount)]));
  }
  for (const [month, p] of Object.entries(db.payrolls || {})) {
    if (p.status !== 'approved') continue;
    const day = postDay(month, p.approvedAt);
    const at = p.approvedAt || `${day}T12:00:00Z`;
    for (const l of p.lines || []) {
      const who = { party: l.employeeId, name: nameOf(l.employeeId) };
      const lines = [ledger.dr('6300', l.gross), ledger.cr('2400', l.gross, who)];
      if (l.advanceBack > 0) lines.push(ledger.dr('2400', l.advanceBack, who), ledger.cr('1400', l.advanceBack, who));
      if (l.owedBack > 0) lines.push(ledger.dr('2400', l.owedBack, who), ledger.cr('1410', l.owedBack, { party: (emp.get(l.employeeId) || {}).staffId || l.employeeId, name: nameOf(l.employeeId) }));
      out.push(ledger.entry(`pr-${month}-${l.employeeId}`, day, at, { type: 'payroll', id: month, employeeId: l.employeeId }, L(`Salary ${month}: ${nameOf(l.employeeId)}`, `مرتب ${month}: ${nameOf(l.employeeId)}`), lines));
      for (const x of l.paid || []) {
        out.push(ledger.entry(`sal-${x.id}`, x.date, x.at, { type: 'salaryPaid', id: x.id, month, employeeId: l.employeeId, receiptNo: x.receiptNo }, L(`Salary paid ${month}: ${nameOf(l.employeeId)}`, `اتدفع مرتب ${month}: ${nameOf(l.employeeId)}`),
          [ledger.dr('2400', x.amount, who), ledger.cr(ledger.placeCode(db, x.placeId) || '1101', x.amount)]));
      }
    }
  }
});
// Receipts: an advance given and a salary paid are money out (plan §6).
receipts.addSource((db) => [
  ...(db.advances || []).filter((a) => !a.void).map((a) => ({ holder: a, dir: 'out', at: a.createdAt, date: a.date })),
  ...Object.values(db.payrolls || {}).flatMap((p) => (p.lines || []).flatMap((l) => (l.paid || []).map((x) => ({ holder: x, dir: 'out', at: x.at, date: x.date })))),
]);

module.exports = { KINDS, MONTH_RE, addMonths, lastDay, postDay, cleanEmployee, cleanAdvance, advanceSchedule, advancesLeft, owedBy, draftLines, monthTotals, paidOf };
