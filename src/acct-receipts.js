'use strict';

/**
 * «الإيصالات» Receipts (Management's decision 4 and 7, #142; plan §6 "Receipt numbers", §8 «الإيصالات», picture acc-3).
 * Guide: docs/accounting/how-it-works.md, "src/acct-receipts.js"; the reasons: decisions.md D-24 to D-27.
 *
 * Every money movement from the books' start date gets a numbered receipt by itself: «س-٠٠٠٠١» money in («إيصال
 * استلام نقدية»), «ص-٠٠٠٠١» money out («إيصال صرف نقدية»), one series each. A receipt can also be written by hand
 * (`db.manualReceipts`). A number is never reused; a voided record keeps its number and shows «ملغي».
 *
 * How the numbers are taken (D-24): `assignMissing(db)` gives the next number to every money record that has none, in
 * the order the records were made, and it runs inside every `store.mutate` (src/acct-routes.js wraps it), so a number is
 * taken under the store's lock in the very write that saves the record, with no line added to each money route of
 * src/app.js. The counters are `books.receiptSeq { in, out }`.
 *
 * What gets a receipt (D-25): customers' transfers recorded (in), the marked-paid has none (no money was counted),
 * refunds (out), expenses paid from a place (out, at the time it was paid), payments to suppliers and printers &
 * workshops (out), deposits (in), withdrawals and transfers between places (out), the sub-boxes' money given and given
 * back (out / in) and their expenses (out), manual receipts (in / out); later stages add cheques cleared, salaries
 * paid and advances. A count of a place is not a movement of money: no receipt.
 *
 * Photos (decision 7): up to 5 per receipt (≤ 5 MB each), kept in DATA_DIR/receipts/<key>/<n>.jpg, for Management and
 * Finance only (served by an authenticated route, never a public URL).
 */
const finance = require('./finance');

const PREFIX = { in: 'س', out: 'ص' };
const pad5 = (n) => String(n).padStart(5, '0');
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
/** A receipt number as stored: 'س-00214' (Arabic letter, Latin digits; the screens show the page's digits). */
const numberOf = (dir, n) => `${PREFIX[dir]}-${pad5(n)}`;
const RECEIPT_RE = /^[سص]-\d{5,}$/;
/** The file-safe key of a number, for its photos' folder: 'in-00214' / 'out-00132'. */
const keyOf = (no) => (RECEIPT_RE.test(String(no)) ? `${String(no)[0] === 'س' ? 'in' : 'out'}-${String(no).slice(2)}` : null);
const dirOfNo = (no) => (String(no)[0] === 'س' ? 'in' : 'out');

/**
 * Every money record that takes a receipt, as [{ holder (the object that keeps receiptNo), field, dir, at, date }].
 * `holder[field]` is where the number lives. Only records dated on or after `since` (the books' start date).
 */
function moneyRecords(db, since) {
  const out = [];
  const ok = (d) => Boolean(d) && (!since || d >= since);
  for (const o of db.orders || []) {
    for (const r of ((o.payment && o.payment.received) || [])) if (Number(r.amount) > 0 && ok(finance.dayOf(r.at))) out.push({ holder: r, dir: 'in', at: r.at });
    for (const r of o.refunds || []) if (Number(r.amount) > 0 && ok(finance.dayOf(r.at))) out.push({ holder: r, dir: 'out', at: r.at });
  }
  for (const e of db.expenses || []) {
    if (e.placeId && ok(e.date)) out.push({ holder: e, dir: 'out', at: e.createdAt || e.date });
    else if (!e.placeId && e.paid && e.paid.placeId && ok(e.paid.date)) out.push({ holder: e.paid, dir: 'out', at: e.paid.at || e.paid.date });
  }
  for (const s of db.supPayments || []) if (ok(s.date)) out.push({ holder: s, dir: 'out', at: s.createdAt || s.date });
  for (const m of db.cashMoves || []) {
    if (!ok(m.date) || m.kind === 'count') continue;
    out.push({ holder: m, dir: m.kind === 'deposit' ? 'in' : 'out', at: m.createdAt || m.date });
  }
  for (const m of db.boxMoves || []) if (ok(m.date)) out.push({ holder: m, dir: m.kind === 'close' ? 'in' : 'out', at: m.createdAt || m.date });
  for (const x of db.boxExpenses || []) if (ok(x.date) && x.status !== 'request') out.push({ holder: x, dir: 'out', at: x.createdAt || x.date });
  for (const r of db.manualReceipts || []) if (ok(r.date)) out.push({ holder: r, dir: r.dir === 'in' ? 'in' : 'out', at: r.createdAt || r.date });
  for (const fn of EXTRA_SOURCES) out.push(...fn(db).filter((x) => ok(x.date || finance.dayOf(x.at))));
  return out;
}
/** Sources later stages add: (db) => [{ holder, dir, at, date }]. */
const EXTRA_SOURCES = [];
const addSource = (fn) => { EXTRA_SOURCES.push(fn); };

/**
 * Give every money record without a number the next one of its series, oldest first (D-24). Call it inside
 * store.mutate. Returns how many were numbered. While the books have no start date, nothing is numbered.
 */
function assignMissing(db) {
  const since = (db.books || {}).startDate;
  if (!since) return 0;
  const todo = moneyRecords(db, since).filter((x) => !x.holder.receiptNo);
  if (!todo.length) return 0;
  todo.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
  db.books = { ...db.books, receiptSeq: { in: 0, out: 0, ...((db.books || {}).receiptSeq || {}) } };
  for (const x of todo) {
    db.books.receiptSeq[x.dir] += 1;
    x.holder.receiptNo = numberOf(x.dir, db.books.receiptSeq[x.dir]);
  }
  return todo.length;
}

/** A receipt written by hand: { dir, date, placeId, account, party?, amount, text }. { receipt } | { error }. */
function cleanManual(db, body, { accounts = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  if (b.dir !== 'in' && b.dir !== 'out') return { error: 'badDir' };
  if (!finance.isDay(b.date)) return { error: 'badDate' };
  if (!finance.placesOf(db).some((p) => p.id === b.placeId && !p.archived)) return { error: 'badPlace' };
  const amount = finance.amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  const account = String(b.account || '');
  const allowed = accounts.filter((a) => !a.place && !a.box && !a.group).map((a) => a.code); // (D-73: never a group)
  if (!allowed.includes(account)) return { error: 'badAccount' };
  const text = String(b.text == null ? '' : b.text).replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!text) return { error: 'receiptText' };
  const party = b.party ? String(b.party).trim().slice(0, 80) : '';
  if ((account === '2100' || account === '2150') && !finance.partiesOf(db).some((p) => p.id === party)) return { error: 'badParty' };
  return { receipt: { dir: b.dir, date: b.date, placeId: b.placeId, account, ...(party ? { party } : {}), amount, text } };
}

// ---------- Posting (plan §4 "Manual receipt in / out") ----------
// A receipt written by hand: money in Dr the place / Cr the account chosen (a party paying us back, owed to us 1350,
// other income 4500, a partner's capital…); money out the reverse. A voided one makes nothing.
const ledger = require('./ledger');
ledger.addRule((db, out) => {
  for (const r of db.manualReceipts || []) {
    if (r.void) continue;
    const pc = ledger.placeCode(db, r.placeId) || '1101';
    const other = { ...(r.party ? { party: r.party } : {}) };
    const lines = r.dir === 'in' ? [ledger.dr(pc, r.amount), ledger.cr(r.account, r.amount, other)] : [ledger.dr(r.account, r.amount, other), ledger.cr(pc, r.amount)];
    out.push(ledger.entry(`mr-${r.id}`, r.date, r.createdAt, { type: 'manualReceipt', id: r.id, receiptNo: r.receiptNo }, { en: `Receipt by hand: ${r.text}`, ar: `إيصال بالإيد: ${r.text}` }, lines));
  }
});

module.exports = { PREFIX, MAX_PHOTOS, MAX_PHOTO_BYTES, RECEIPT_RE, numberOf, keyOf, dirOfNo, moneyRecords, assignMissing, addSource, cleanManual };
