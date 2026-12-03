'use strict';

/**
 * «الصناديق الفرعية» Sub cash boxes (Management's decision 5, #142 and its comments of 1 Dec; plan §4 "New records",
 * §6 boxes / boxMoves / boxExpenses, §8; pictures acc-2 and acc-2-phone). Guide: docs/accounting/how-it-works.md,
 * "src/acct-boxes.js"; the reasons: decisions.md D-28 to D-33.
 *
 * Management gives any staff member it chooses a box with an amount. The holder spends without asking, entering each
 * expense with what it was for, its category and a photo of the receipt. Management approves or rejects each one
 * AFTERWARDS: it counts as an expense once approved; a rejected one becomes money the person owes, taken from their
 * salary (stage 4). A single expense over the limit (5,000, `finSettings.payLimit`, Management can change it) needs
 * approval BEFORE it is paid: Management then chooses «ادفع من الخزنة الرئيسية» (paid from a place; the receipt names
 * the box) or «زوّد الصندوق الأول» (the box is refilled by what it lacks, then it pays). Management refills a box with
 * the approved total since the last refill, and closes it (what is left goes back to a place).
 *
 * Posting (ledger.addRule below; D-28): money given or refilled Dr the box / Cr the place; spent and waiting for
 * review Dr 1450 «مصروفات صناديق مستنية المراجعة» / Cr the box (the box holds only what is really in it, and the
 * balance sheet shows what waits, as the picture does); approved Dr the category / Cr 1450 (on the day it was approved:
 * D-29); rejected Dr 1410 (the holder) / Cr 1450; an over-the-limit expense paid from a place Dr the category / Cr that
 * place; the box closed Dr the place / Cr the box.
 */
const finance = require('./finance');
const ledger = require('./ledger');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
/** The account of the box expenses spent and not reviewed yet (D-28). */
const WAITING = '1450';
/** An expense's states: spent and waiting / approved / rejected; over the limit before paying: request / refused. */
const STATUSES = ['waiting', 'approved', 'rejected', 'request', 'refused'];

const boxOf = (db, id) => (db.boxes || []).find((b) => b.id === id) || null;
const holderBox = (db, staffId) => (db.boxes || []).find((b) => b.holderStaffId === staffId && !b.closedAt) || null;

/**
 * A box's numbers: given (opened + refills), back (closed), spent (every expense paid from it, any state), left (what
 * is in it now), waiting (spent, not reviewed: amount and count), approved, rejected, approvedSinceRefill (what a
 * refill would put back), requests (over the limit, waiting before paying), almostOut (under a fifth of what it was
 * given at first).
 */
function boxState(db, box) {
  const moves = (db.boxMoves || []).filter((m) => m.boxId === box.id && !m.void);
  const exps = (db.boxExpenses || []).filter((x) => x.boxId === box.id && !x.void);
  const sum = (l) => round2(l.reduce((n, x) => n + x.amount, 0));
  const given = sum(moves.filter((m) => m.kind === 'fund' || m.kind === 'refill'));
  const back = sum(moves.filter((m) => m.kind === 'close'));
  const fromBox = exps.filter((x) => ['waiting', 'approved', 'rejected'].includes(x.status) && !x.paidFromPlace);
  const spent = sum(fromBox);
  const waiting = fromBox.filter((x) => x.status === 'waiting');
  const lastRefill = moves.filter((m) => m.kind === 'refill' || m.kind === 'fund').reduce((a, m) => (String(m.createdAt) > a ? String(m.createdAt) : a), '');
  const approvedSince = fromBox.filter((x) => x.status === 'approved' && x.review && String(x.review.at) > lastRefill);
  const firstFund = (moves.find((m) => m.kind === 'fund') || {}).amount || given;
  const left = round2(given - back - spent);
  return {
    given, back, spent, left,
    waiting: sum(waiting), waitingN: waiting.length,
    approved: sum(fromBox.filter((x) => x.status === 'approved')), rejected: sum(fromBox.filter((x) => x.status === 'rejected')),
    approvedSinceRefill: sum(approvedSince),
    requests: exps.filter((x) => x.status === 'request').map((x) => ({ id: x.id, amount: x.amount, text: x.text, date: x.date })),
    expensesN: fromBox.length,
    almostOut: !box.closedAt && left < firstFund * 0.2,
  };
}

/** A new box as sent: { holderStaffId, name?, job?, amount, placeId, date? }. { box, fund } | { error }. */
function cleanNewBox(db, body, { staff = [], today }) {
  const b = body && typeof body === 'object' ? body : {};
  const who = staff.find((s) => s.id === b.holderStaffId && !s.disabled);
  if (!who) return { error: 'badHolder' };
  if (holderBox(db, who.id)) return { error: 'boxExists' };
  const amount = finance.amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  if (!finance.placesOf(db).some((p) => p.id === b.placeId && !p.archived)) return { error: 'badPlace' };
  const date = finance.isDay(b.date) ? b.date : today;
  const name = text(b.name, 60) || who.name || who.username || '';
  return { box: { holderStaffId: who.id, name, ...(text(b.job, 60) ? { job: text(b.job, 60) } : {}), placeId: b.placeId }, fund: { kind: 'fund', amount, placeId: b.placeId, date } };
}

/** A box expense as the holder sends it: { amount, categoryId, text, date? }. { expense } | { error }. */
function cleanExpense(db, body, { today, limit }) {
  const b = body && typeof body === 'object' ? body : {};
  const amount = finance.amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  const cats = ledger.categoriesOf(db).filter((c) => !c.archived);
  // (D-73: an old screen's 'materials' is «خامات سادة», 'blanks'.)
  const categoryId = ledger.OLD_CATEGORY[b.categoryId] || b.categoryId;
  if (!cats.some((c) => c.id === categoryId)) return { error: 'badCategory' };
  const what = text(b.text, 200);
  if (!what) return { error: 'boxExpenseText' };
  const date = finance.isDay(b.date) ? b.date : today;
  // (Not in the future, and at most 45 days back, as a team member's money dates elsewhere.)
  if (date > today || date < finance.addDays(today, -45)) return { error: 'badDate' };
  // Over the limit: it waits for Management BEFORE it is paid (decision 5b).
  const status = amount > Number(limit || 0) ? 'request' : 'waiting';
  return { expense: { amount, categoryId, text: what, date, status } };
}

// ---------- Posting (plan §4 "New records"; D-28, D-29) ----------
ledger.addRule((db, out) => {
  const { entry, dr, cr, placeCode, boxCode, L } = { ...ledger, L: (en, ar) => ({ en, ar }) };
  const names = new Map((db.boxes || []).map((b) => [b.id, b.name || '']));
  for (const m of db.boxMoves || []) {
    if (m.void) continue;
    const bc = boxCode(db, m.boxId);
    const pc = placeCode(db, m.placeId) || '1101';
    if (!bc) continue;
    const who = names.get(m.boxId);
    // §4 money given to a box (open or refill): Dr the box / Cr the place. Closed: what is left back, Dr place / Cr box.
    const lines = m.kind === 'close' ? [dr(pc, m.amount), cr(bc, m.amount)] : [dr(bc, m.amount), cr(pc, m.amount)];
    const memo = m.kind === 'fund' ? L(`Box opened: ${who}`, `صندوق جديد: ${who}`) : m.kind === 'refill' ? L(`Box refilled: ${who}`, `تزويد صندوق ${who}`) : L(`Box closed: ${who}`, `قفل صندوق ${who}`);
    out.push(entry(`bm-${m.id}`, m.date, m.createdAt, { type: 'boxMove', id: m.id, boxId: m.boxId, kind: m.kind, receiptNo: m.receiptNo }, memo, lines));
  }
  for (const x of db.boxExpenses || []) {
    if (x.void || x.status === 'request' || x.status === 'refused') continue;
    const bc = boxCode(db, x.boxId);
    if (!bc) continue;
    const who = names.get(x.boxId);
    const box = boxOf(db, x.boxId) || {};
    const acc = ledger.expenseAccount(db, x.categoryId);
    const src = { type: 'boxExpense', id: x.id, boxId: x.boxId, receiptNo: x.receiptNo };
    const memo = L(`${who}'s box: ${x.text}`, `صندوق ${who}: ${x.text}`);
    // §4 over the limit, paid from the main cash box: Dr the category / Cr that place; the receipt names the box.
    if (x.paidFromPlace) {
      out.push(entry(`bx-${x.id}`, x.review ? finance.dayOf(x.review.at) : x.date, x.review ? x.review.at : x.createdAt, src, memo, [dr(acc, x.amount), cr(placeCode(db, x.paidFromPlace) || '1101', x.amount)]));
      continue;
    }
    // Spent from the box: out of the box into «waiting for review» (D-28) on the day it was spent.
    out.push(entry(`bx-${x.id}`, x.date, x.createdAt, src, memo, [dr(WAITING, x.amount), cr(bc, x.amount)]));
    if (x.status === 'approved' && x.review) {
      // §4 approved: it counts as an expense now (Management's answer 2, #142), on the day of the approval (D-29).
      out.push(entry(`bx-${x.id}-ok`, finance.dayOf(x.review.at), x.review.at, { ...src, review: 'approved' }, L(`Approved: ${x.text}`, `اتعتمد: ${x.text}`), [dr(acc, x.amount), cr(WAITING, x.amount)]));
    } else if (x.status === 'rejected' && x.review) {
      // §4 rejected: money the holder owes, taken from their salary (decision 5c): Dr 1410 (the person) / Cr 1450.
      out.push(entry(`bx-${x.id}-no`, finance.dayOf(x.review.at), x.review.at, { ...src, review: 'rejected' }, L(`Rejected: ${x.text}`, `اترفض: ${x.text}`), [dr('1410', x.amount, { party: box.holderStaffId, name: who }), cr(WAITING, x.amount)]));
    }
  }
});

module.exports = { WAITING, STATUSES, boxOf, holderBox, boxState, cleanNewBox, cleanExpense };
