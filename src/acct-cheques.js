'use strict';

/**
 * «الشيكات» Cheques received and paid (Management's decisions 5 and 6, #142 and its answer of 1 Dec "C (mixed)": Finance
 * records them and moves them through their statuses; plan §4 "Cheque…", §6 cheques, §8; picture acc-4). Guide:
 * docs/accounting/how-it-works.md, "src/acct-cheques.js"; the reasons: decisions.md D-34 to D-39.
 *
 * Received (dir 'in'): held («في إيدنا») → deposited («اتودع», a bank named) → cleared («اتصرف») or bounced («مرتجع»).
 * Paid (dir 'out'): issued («اتصدر») → cashed («اتصرف») or bounced / cancelled. Post-dated cheques too (a due date
 * later than today). A reminder 3 days before the due date: on «مستني منك» and in the morning message to Management.
 *
 * Posting (ledger.addRule below; plan §4):
 *   received          Dr 1200 «شيكات تحت التحصيل» / Cr the account chosen (a party paying, owed to us 1350, 4500…)
 *   deposited         nothing (a status; its bank is noted)
 *   cleared           Dr the bank / Cr 1200
 *   bounced (in)      Dr the account again / Cr 1200 (it is owed again: «رجع على حسابهم»)
 *   issued            Dr the account (a supplier, a printer or workshop, an expense…) / Cr 2200 «شيكات تحت الدفع»
 *   cashed            Dr 2200 / Cr the bank
 *   bounced / cancelled (out)  Dr 2200 / Cr the account again
 * Each status move is dated by the day typed for it (history[].date).
 *
 * A cheque gets its receipt when it is recorded (D-35): in «س-» into «شيكات تحت التحصيل», out «ص-» from «شيكات تحت
 * الدفع», as the receipts picture shows. Its photos (front and back, up to 5) are kept under 'c-<id>'.
 */
const finance = require('./finance');
const ledger = require('./ledger');
const receipts = require('./acct-receipts');

const STATUSES = { in: ['held', 'deposited', 'cleared', 'bounced'], out: ['issued', 'cashed', 'bounced', 'cancelled'] };
/** Which status may follow which (D-36). A cleared or cashed cheque is final; a bounced one too. */
const NEXT = {
  in: { held: ['deposited', 'cleared', 'bounced'], deposited: ['cleared', 'bounced', 'held'], cleared: [], bounced: [] },
  out: { issued: ['cashed', 'bounced', 'cancelled'], cashed: [], bounced: [], cancelled: [] },
};
const REMIND_DAYS = 3;
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
/** Accounts a cheque may be against: not a place, a box or the cheques' own accounts. */
const allowedAccounts = (db) => ledger.chart(db).filter((a) => !a.place && !a.box && !['1200', '2200', '1450'].includes(a.code) && !a.archived && !a.group).map((a) => a.code);

/**
 * A cheque as sent: { dir, no, bank, name, partyId?, account?, amount, date, dueDate, note? }. With a party (a supplier
 * or a printer / workshop) the account is theirs. { cheque } | { error }.
 */
function cleanCheque(db, body) {
  const b = body && typeof body === 'object' ? body : {};
  if (b.dir !== 'in' && b.dir !== 'out') return { error: 'badDir' };
  const no = text(b.no, 30);
  if (!no) return { error: 'chequeNo' };
  const bank = text(b.bank, 60);
  if (!bank) return { error: 'chequeBank' };
  const amount = finance.amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  if (!finance.isDay(b.date) || !finance.isDay(b.dueDate)) return { error: 'badDate' };
  let account;
  let partyId = null;
  let name = text(b.name, 80);
  if (b.partyId) {
    const p = finance.partyOf(db, String(b.partyId));
    if (!p) return { error: 'badParty' };
    partyId = p.id;
    account = ledger.partyCode(p.id);
    name ||= p.name;
  } else {
    account = String(b.account || (b.dir === 'in' ? '1350' : '2500'));
    if (!allowedAccounts(db).includes(account) || account === '2100' || account === '2150') return { error: 'badAccount' };
  }
  if (!name) return { error: 'chequeName' };
  const note = text(b.note, 200);
  return { cheque: { dir: b.dir, no, bank, name, ...(partyId ? { partyId } : {}), account, amount, date: b.date, dueDate: b.dueDate, ...(note ? { note } : {}), status: b.dir === 'in' ? 'held' : 'issued' } };
}

/** A status move as sent: { status, date, placeId? } (a bank for deposited, cleared, cashed). { move } | { error }. */
function cleanMove(db, cheque, body) {
  const b = body && typeof body === 'object' ? body : {};
  if (!(NEXT[cheque.dir][cheque.status] || []).includes(b.status)) return { error: 'chequeStatus' };
  if (!finance.isDay(b.date) || b.date < cheque.date) return { error: 'badDate' };
  const needsBank = ['deposited', 'cleared', 'cashed'].includes(b.status);
  const placeId = b.placeId || cheque.placeId || null;
  if (needsBank && !finance.placesOf(db).some((p) => p.id === placeId && !p.archived)) return { error: 'badPlace' };
  return { move: { status: b.status, date: b.date, ...(needsBank ? { placeId } : {}) } };
}

/** Days from `today` to the due date (negative: past). */
const daysTo = (due, today) => Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 864e5);
/** Still open: a received cheque not cleared or bounced; a paid one not cashed, bounced or cancelled. */
const isOpen = (c) => (c.dir === 'in' ? ['held', 'deposited'] : ['issued']).includes(c.status);
/** The open cheques due within 3 days (or late), soonest first: the reminders (decision 5). */
const dueSoon = (db, today) => (db.cheques || []).filter((c) => !c.void && isOpen(c) && daysTo(c.dueDate, today) <= REMIND_DAYS).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
/** The totals per status for one direction: { status: { n, amount } }. */
function totals(db, dir) {
  const out = {};
  for (const s of STATUSES[dir]) out[s] = { n: 0, amount: 0 };
  for (const c of db.cheques || []) if (c.dir === dir && !c.void) { out[c.status].n += 1; out[c.status].amount = ledger.round2(out[c.status].amount + c.amount); }
  return out;
}

// ---------- Posting (plan §4 cheques) ----------
ledger.addRule((db, out) => {
  const L = (en, ar) => ({ en, ar });
  for (const c of db.cheques || []) {
    if (c.void) continue;
    const party = c.partyId ? { party: c.partyId } : {};
    const src = (h) => ({ type: 'cheque', id: c.id, dir: c.dir, no: c.no, ...(h ? { status: h.status } : { receiptNo: c.receiptNo }) });
    // Recorded: in Dr 1200 / Cr the account; out Dr the account / Cr 2200.
    out.push(ledger.entry(`chq-${c.id}`, c.date, c.createdAt, src(null), c.dir === 'in' ? L(`Cheque ${c.no} received from ${c.name}`, `شيك ${c.no} من ${c.name}`) : L(`Cheque ${c.no} paid to ${c.name}`, `شيك ${c.no} لـ ${c.name}`),
      c.dir === 'in' ? [ledger.dr('1200', c.amount), ledger.cr(c.account, c.amount, party)] : [ledger.dr(c.account, c.amount, party), ledger.cr('2200', c.amount)]));
    for (const [i, h] of (c.history || []).entries()) {
      const id = `chq-${c.id}-${i}`;
      const bank = ledger.placeCode(db, h.placeId || c.placeId) || '1102';
      let lines = null;
      if (c.dir === 'in' && h.status === 'cleared') lines = [ledger.dr(bank, c.amount), ledger.cr('1200', c.amount)];
      else if (c.dir === 'in' && h.status === 'bounced') lines = [ledger.dr(c.account, c.amount, party), ledger.cr('1200', c.amount)];
      else if (c.dir === 'out' && h.status === 'cashed') lines = [ledger.dr('2200', c.amount), ledger.cr(bank, c.amount)];
      else if (c.dir === 'out' && (h.status === 'bounced' || h.status === 'cancelled')) lines = [ledger.dr('2200', c.amount), ledger.cr(c.account, c.amount, party)];
      if (lines) out.push(ledger.entry(id, h.date, h.at, src(h), L(`Cheque ${c.no}: ${h.status}`, `شيك ${c.no}: ${{ cleared: 'اتصرف', bounced: 'مرتجع', cashed: 'اتصرف', cancelled: 'اتلغى' }[h.status]}`), lines));
    }
  }
});
// The receipt of a cheque, made when it is recorded (D-35).
receipts.addSource((db) => (db.cheques || []).filter((c) => !c.void).map((c) => ({ holder: c, dir: c.dir, at: c.createdAt, date: c.date })));

module.exports = { STATUSES, NEXT, REMIND_DAYS, cleanCheque, cleanMove, dueSoon, daysTo, isOpen, totals, allowedAccounts };
