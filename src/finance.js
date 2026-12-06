'use strict';
const { amountText, commaAsDecimal } = require('../public/js/amount-text.js');
const kinds = require('./material-kinds');

/**
 * The finance panel's money rules (owner's plan, 29 Nov 2026: suppliers, printing houses and the cash book).
 *
 *  - Accounts we pay (`parties`): suppliers of raw materials and printing houses. A printing house the dashboard
 *    sends jobs to (db.printHouses) is the same account: its id is `h-<houseId>`, and its name and numbers come from
 *    the house; the money side (credit days, tax number, notes) is kept in db.parties under that id.
 *  - What we owe: purchase bills (paid all at once, on credit to a due day, or part now; no VAT for now: owner, 29 Nov),
 *    and later the printing houses' job charges. What lowers it: payments (from a cash place) and returns/discounts.
 *  - A payment settles the oldest bills first. A party's statement for any period: the balance before it, each line
 *    with the running balance, the balance after it.
 *  - The cash book: each place money is kept (cash box, bank, Vodafone Cash, InstaPay), its balance from the day the
 *    panel started (no opening amounts: owner's choice), with customers' payments in, refunds, supplier payments and
 *    expenses out, transfers between places, Management's own deposits / withdrawals and the daily count.
 *
 * Amounts are EGP with 2 decimals. Days are the shop's (Cairo) days, YYYY-MM-DD. Nothing here touches the store:
 * the routes in src/app.js read db, call these, and write under store.mutate.
 */
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const DAY_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.SHOP_TIMEZONE || 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** The shop's day of a time (or a day as it is). */
const dayOf = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : DAY_FMT.format(new Date(v)));
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const PLACE_KINDS = ['cash', 'bank', 'wallet', 'instapay'];
const MAX = 1e8;

/** A text field: trimmed, at most n characters, '' when missing. */
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
/**
 * An amount: a number (or a number written as text) within the limits; undefined when it isn't one. Text is read by
 * the dashboard's one rule (public/js/amount-text.js: "1,250" is 1,250, "0x10" or "1e3" nothing; "1,5" is refused as text, see below. QA #76).
 */
function amountOf(v, { min = 0.01, max = MAX, places = 2 } = {}) {
  if (typeof v !== 'number' && typeof v !== 'string') return undefined;
  // (A comma read as the decimal mark is never saved without the screen's «قصدك ١٫٥٠ ج.م.؟»: the page sends what was
  // answered yes as a plain number, so "1,5" as text here is one nobody was asked about. The owner's decision on #76.)
  if (commaAsDecimal(v, { signed: min < 0 })) return undefined;
  const s = amountText(v, { signed: min < 0 });
  if (s === null) return undefined;
  const n = Number(s);
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  // (No more than 2 decimals: 12.345 is a typo, not an amount. Quantities take 3: 12.375 m of film.)
  const f = 10 ** places;
  if (Math.abs(Math.round(n * f) / f - n) > 1e-9) return undefined;
  return Math.round(n * f) / f;
}

// ---------- Accounts ----------
const PARTY_FIELDS = ['name', 'phone', 'whatsapp', 'email', 'termsDays', 'note', 'archived'];
/** A supplier's details as sent by the dashboard (a printing house keeps its name from the house). */
function cleanParty(body, { house = false } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const out = {};
  if (!house) {
    const name = text(b.name, 80);
    if (!name) return { error: 'partyName' };
    out.name = name;
    for (const k of ['phone', 'whatsapp']) { const v = text(b[k], 30).replace(/[^\d+]/g, ''); if (v) out[k] = v; }
    const email = text(b.email, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'badEmail' };
    if (email) out.email = email;
  }
  if (b.termsDays !== undefined && b.termsDays !== null && b.termsDays !== '') {
    if (typeof b.termsDays !== 'number' && !(typeof b.termsDays === 'string' && /^\s*\d+\s*$/.test(b.termsDays))) return { error: 'badTerms' };
    const d = Number(b.termsDays);
    if (!Number.isInteger(d) || d < 0 || d > 365) return { error: 'badTerms' };
    out.termsDays = d;
  }
  const note = text(b.note, 300);
  if (note) out.note = note;
  if (b.archived === true) out.archived = true;
  return { party: out };
}
/** Every account: the suppliers saved, and one per printing house (its money details laid over the house). */
function partiesOf(db) {
  const saved = db.parties || [];
  const byId = new Map(saved.map((p) => [p.id, p]));
  const out = saved.filter((p) => p.kind === 'supplier');
  for (const h of db.printHouses || []) {
    const id = `h-${h.id}`;
    const extra = byId.get(id) || {};
    out.push({ ...extra, id, kind: 'house', houseId: h.id, name: h.name, phone: h.whatsapp || '', whatsapp: h.whatsapp || '', email: h.email || '' });
  }
  // A house deleted since: its account stays (its money history does), marked so.
  for (const p of saved) if (p.kind === 'house' && !out.some((x) => x.id === p.id)) out.push({ ...p, gone: true });
  return out;
}
const partyOf = (db, id) => partiesOf(db).find((p) => p.id === id) || null;

// ---------- Bills, payments, returns ----------
/**
 * A purchase bill as sent: { partyId, no, date, dueDate?, lines: [{ materialId?, text, qty, unit?, price }], note? }.
 * The price is per unit; a line's total is quantity × price. (Nothing about VAT for now: owner, 29 Nov.) Returns { bill }
 * or { error }.
 */
function cleanBill(body, { materials = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  // (ni: a printer's or workshop's invoice is never a new bill: it is matched to the jobs already on its account,
  // «سجّل فاتورتهم» (Management, 3 Dec 2026, #240 addition 4; D-72). A bill counted that work twice.)
  if (String(b.partyId || '').startsWith('h-')) return { error: 'billHouse' };
  if (!isDay(b.date)) return { error: 'badDate' };
  if (b.dueDate != null && b.dueDate !== '' && (!isDay(b.dueDate) || b.dueDate < b.date)) return { error: 'badDueDate' };
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 60) return { error: 'billLines' };
  const lines = [];
  for (const l of b.lines) {
    if (!l || typeof l !== 'object') return { error: 'billLines' };
    const mat = l.materialId ? materials.find((m) => m.id === l.materialId) : null;
    if (l.materialId && !mat) return { error: 'badMaterial' };
    // (wh: W-95, the owner's rule of 3 Dec 2026: a ready-made piece only comes from a customer's return, never bought.)
    if (mat && mat.kind === 'ready') return { error: 'billReadyItem', params: { name: mat.name } };
    const what = text(l.text, 120) || (mat ? mat.name : '');
    if (!what) return { error: 'billLineText' };
    const qty = amountOf(l.qty, { min: 0.001, max: 1e6, places: 3 });
    const price = amountOf(l.price, { min: 0, max: 1e7 });
    if (qty === undefined) return { error: 'badQty' };
    if (price === undefined) return { error: 'badAmount' };
    // (A line for a material is in the material's own unit: it comes into stock as typed, so "2 cartons" of a material
    // counted in pieces would be 2 pieces. Review, 29 Nov.)
    // (acct: a line with no material may name the account it goes to in the books, e.g. 6500 for a repair, or its kind
    // (D-73, Management 3 Dec 2026, #202: 'blank' → 5100, 'supply' → 5110, 'packaging' → 5150, src/material-kinds.js).
    // With neither, the books put it on 5110 flagged «من غير نوع» (src/ledger.js NO_KIND_ACCOUNT), never "blanks" by
    // default. Accounting plan §5.5.)
    let account = !mat && l.account != null && l.account !== '' ? String(l.account) : null;
    if (account && !/^(1500|5100|5110|5150|5[2-5]00|6\d{3})$/.test(account)) return { error: 'badAccount' };
    if (!mat && !account && l.kind != null && l.kind !== '') {
      if (!kinds.isKind(l.kind)) return { error: 'badAccount' };
      account = kinds.usedAccount(l.kind);
    }
    // («ده أصل (ماكينة)», D-50, Management 2 Dec 2026: a machine bought with this bill, spread over its years. Not a
    // material line. It goes to 1500, and saving the bill makes the machine in «الشركاء والأصول».)
    let asset = null;
    if (!mat && l.asset && typeof l.asset === 'object') {
      const years = Number(String(l.asset.years == null ? '' : l.asset.years).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
      const lifeMonths = Math.round(years * 12);
      if (!(Number.isFinite(years) && lifeMonths >= 1 && lifeMonths <= 600)) return { error: 'assetLife' };
      if (!(qty * price > 0)) return { error: 'badAmount' };
      asset = { lifeMonths };
      account = '1500';
    }
    lines.push({ ...(mat ? { materialId: mat.id } : {}), text: what, qty, unit: mat ? mat.unit : text(l.unit, 20), price, total: round2(qty * price), ...(account ? { account } : {}), ...(asset ? { asset } : {}) });
  }
  const total = round2(lines.reduce((n, l) => n + l.total, 0));
  if (!(total > 0)) return { error: 'badAmount' };
  return { bill: { no: text(b.no, 40), date: b.date, ...(b.dueDate ? { dueDate: b.dueDate } : {}), lines, total, ...(text(b.note, 300) ? { note: text(b.note, 300) } : {}) } };
}
/** A payment to an account: { amount, date, placeId, ref?, note? }. */
function cleanPayment(body, { places = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const amount = amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  if (!isDay(b.date)) return { error: 'badDate' };
  if (!places.some((p) => p.id === b.placeId && !p.archived)) return { error: 'badPlace' };
  return { payment: { amount, date: b.date, placeId: b.placeId, ...(text(b.ref, 60) ? { ref: text(b.ref, 60) } : {}), ...(text(b.note, 300) ? { note: text(b.note, 300) } : {}) } };
}
/** A return or a discount from an account: { amount, date, text }. */
function cleanReturn(body, { materials = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const amount = amountOf(b.amount);
  if (amount === undefined) return { error: 'badAmount' };
  if (!isDay(b.date)) return { error: 'badDate' };
  // Goods sent back (optional): a material and how much of it, in its own unit; it leaves stock (review, 29 Nov).
  const mat = b.materialId ? materials.find((m) => m.id === b.materialId) : null;
  if (b.materialId && !mat) return { error: 'badMaterial' };
  const qty = mat ? amountOf(b.qty, { min: 0.001, max: 1e6, places: 3 }) : undefined;
  if (mat && qty === undefined) return { error: 'badQty' };
  const what = text(b.text, 160) || (mat ? mat.name : '');
  if (!what) return { error: 'returnText' };
  return { ret: { amount, date: b.date, text: what, ...(mat ? { materialId: mat.id, qty } : {}) } };
}

/**
 * One account's lines, oldest first: bills (+, what we owe), job charges (+), payments (−), returns (−).
 * Each { id, kind, date, at, debit, credit, text, ref, … }. Voided bills are left out.
 */
function entriesOf(db, partyId) {
  const out = [];
  for (const b of db.bills || []) if (b.partyId === partyId && !b.void) out.push({ id: b.id, kind: 'bill', date: b.date, at: b.createdAt, debit: b.total, credit: 0, no: b.no || '', lines: b.lines, dueDate: b.dueDate || null });
  for (const j of db.jobCharges || []) if (j.partyId === partyId && !j.void) out.push({ id: j.id, kind: 'job', date: j.date, at: j.createdAt, debit: j.amount, credit: 0, orderNo: j.orderNo || '', text: j.text || '' });
  // (ni: an extra charge on a printer's or workshop's invoice, «مصاريف زيادة على الفاتورة», D-72. The invoice itself is
  // matched to the jobs above, never a line of its own.)
  for (const v of db.houseInvoices || []) if (v.partyId === partyId && !v.void && v.extra && Number(v.extra.amount) > 0) out.push({ id: v.id, kind: 'extra', date: v.date, at: v.createdAt, debit: v.extra.amount, credit: 0, no: v.no, text: v.extra.reason });
  // (acct: a voided payment or return is kept, never deleted, and counts nowhere: §5.2 of the accounting plan.)
  for (const p of db.supPayments || []) if (p.partyId === partyId && !p.void) out.push({ id: p.id, kind: 'payment', date: p.date, at: p.createdAt, debit: 0, credit: p.amount, placeId: p.placeId, ref: p.ref || '', note: p.note || '' });
  for (const r of db.supReturns || []) if (r.partyId === partyId && !r.void) out.push({ id: r.id, kind: 'return', date: r.date, at: r.createdAt, debit: 0, credit: r.amount, text: r.text });
  // (wh: our pieces a workshop spoiled or lost and Management charged to it: off what we owe it, «المخزن» stage 3, W-46.)
  for (const m of db.stockMoves || []) {
    if (m.kind !== 'charge' || m.partyId !== partyId || m.undone || !(Number(m.cost) > 0)) continue;
    const mat = (db.materials || []).find((x) => x.id === m.materialId);
    out.push({ id: m.id, kind: 'gap', date: m.date, at: m.createdAt, debit: 0, credit: m.cost, text: `${m.note || ''} ${mat ? mat.name : ''} × ${m.qty}`.trim(), orderNo: m.orderNo || '' });
  }
  // (acct: a cheque paid to them settles like a payment, one they gave us (a refund) is the reverse; a bounced or
  // cancelled cheque counts for nothing. Accounting plan §4 cheques, stage 3.)
  for (const c of db.cheques || []) {
    if (c.partyId !== partyId || c.void || c.status === 'bounced' || c.status === 'cancelled') continue;
    out.push({ id: c.id, kind: 'cheque', date: c.date, at: c.createdAt, debit: c.dir === 'in' ? c.amount : 0, credit: c.dir === 'out' ? c.amount : 0, no: c.no, ref: c.no, dueDate: c.dueDate });
  }
  // (acct: a machine bought on credit from them is owed like a bill. Accounting stage 5, D-50.)
  // (One bought with a bill is on the statement as that bill already: D-50.)
  for (const a of db.assets || []) if (!a.void && !a.opening && a.from && !a.from.billId && a.from.partyId === partyId) out.push({ id: a.id, kind: 'asset', date: a.date, at: a.createdAt, debit: a.cost, credit: 0, text: a.name });
  // (The same day: what we owe before what we paid, so the running balance never shows paying before buying.)
  const order = { bill: 0, asset: 0, job: 1, extra: 1, return: 2, gap: 2, cheque: 3, payment: 3 };
  return out.sort((a, b) => a.date.localeCompare(b.date) || order[a.kind] - order[b.kind] || String(a.at || '').localeCompare(String(b.at || '')));
}
/** The balance of lines: what we owe now (negative: they owe us, e.g. a payment in advance). */
const balanceOf = (entries) => round2(entries.reduce((n, e) => n + e.debit - e.credit, 0));

/**
 * What each bill still waits for: payments and returns settle the oldest bills (and job charges) first.
 * Returns [{ id, kind, date, dueDate, total, paid, left, overdue }], oldest first.
 */
function openItems(entries, today, termsDays = 0) {
  const owed = entries.filter((e) => e.debit > 0).map((e) => ({ id: e.id, kind: e.kind, no: e.no || e.orderNo || '', date: e.date, dueDate: e.dueDate || (termsDays ? addDays(e.date, termsDays) : e.date), total: e.debit, paid: 0 }));
  let pool = round2(entries.reduce((n, e) => n + e.credit, 0));
  for (const o of owed) {
    const take = Math.min(pool, o.total);
    o.paid = round2(take);
    pool = round2(pool - take);
  }
  return owed.map((o) => ({ ...o, left: round2(o.total - o.paid), overdue: o.total - o.paid > 0.004 && o.dueDate < today })).filter((o) => o.left > 0.004);
}

/**
 * A printer's or workshop's days to pay never set (the box «أيام الآجل» left empty, or the account never edited): none
 * of its bills or charges counts as late or due soon, anywhere (#292, card 24b, Management 4 Dec 2026). 0 typed on
 * purpose still means cash, late from day one. Suppliers are not touched: `termsDays || 0`, as before.
 */
const termsUnset = (party) => Boolean(party && party.kind === 'house' && (party.termsDays === undefined || party.termsDays === null || party.termsDays === ''));
/** An account's open lines (`openItems`) by its own rule: with its days to pay, or with no due day at all (`noDue`). */
function openItemsFor(entries, today, party) {
  const open = openItems(entries, today, (party && party.termsDays) || 0);
  return termsUnset(party) ? open.map((o) => ({ ...o, dueDate: null, overdue: false, noDue: true })) : open;
}

/** One account for the list: what we owe, overdue, due in the next 7 days, paid this month, the last movement. */
function partySummary(db, party, today) {
  const entries = entriesOf(db, party.id);
  // (A printer's or workshop's days not set: no line has a due day, so nothing late, nothing due soon. #292 24b.)
  const open = openItemsFor(entries, today, party);
  const month = today.slice(0, 8);
  const year = today.slice(0, 5);
  const last = entries[entries.length - 1] || null;
  return {
    balance: balanceOf(entries),
    overdue: round2(open.filter((o) => o.overdue).reduce((n, o) => n + o.left, 0)),
    oldestOverdue: (open.find((o) => o.overdue) || {}).dueDate || null,
    dueSoon: round2(open.filter((o) => !o.overdue && o.dueDate && o.dueDate <= addDays(today, 7)).reduce((n, o) => n + o.left, 0)),
    nextDue: (open.find((o) => !o.overdue && o.dueDate) || {}).dueDate || null,
    paidMonth: round2(entries.filter((e) => e.kind === 'payment' && e.date.startsWith(month)).reduce((n, e) => n + e.credit, 0)),
    boughtYear: round2(entries.filter((e) => e.debit > 0 && e.date.startsWith(year)).reduce((n, e) => n + e.debit, 0)),
    paidYear: round2(entries.filter((e) => e.kind === 'payment' && e.date.startsWith(year)).reduce((n, e) => n + e.credit, 0)),
    last: last ? { kind: last.kind, date: last.date } : null,
  };
}

// ---------- A printer's or workshop's page (#292, card 10, Management 4 Dec 2026) ----------
/** Whole days from one calendar day to another (YYYY-MM-DD), as «عند المطابع والورش» counts them. */
const daysFromTo = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
/**
 * The jobs charged to a printer's or workshop's account, newest first (the last 300), each with where it is now: the
 * item's state, its trip's state at this house (`houseState`), and, while it is there, the day agreed with the house
 * (`due`) and how many days it is past it (`late`, 0 when not late), counted as the board «عند المطابع والورش» counts
 * them (past the agreed day, Cairo's `today`, and not ready yet). A plan's job is found by its own trip; a trip now at
 * another house is not this house's (no state).
 */
function houseJobs(db, party, today) {
  const items = new Map();
  for (const order of db.orders || []) for (const item of order.items || []) items.set(item.id, item);
  return (db.jobCharges || []).filter((c) => c.partyId === party.id && !c.void).slice(-300).reverse().map((c) => {
    const item = items.get(c.itemId) || null;
    const job = item && c.jobId && item.plan ? (item.plan.jobs || []).find((j) => j.id === c.jobId) || null : null;
    const raw = item ? (c.jobId ? job && job.house : item.house) : null;
    const trip = raw && (!raw.houseId || !c.houseId || raw.houseId === c.houseId) ? raw : null;
    const away = Boolean(trip && trip.state === 'away');
    const due = away && trip.due ? trip.due : null;
    const late = due && trip.step !== 'ready' && due < today ? daysFromTo(due, today) : 0;
    return { ...c, itemStatus: item ? item.status : null, houseState: trip ? trip.state || null : null, due, late };
  });
}
/** The products set for a printer or workshop in «المطابع والورش» («مين يطبع كل منتج», #143): their ids. */
function houseMakes(db, houseId) {
  const lists = (db && db.productPrinters) || {};
  return Object.keys(lists).filter((id) => (lists[id] || []).some((x) => x && x.houseId === houseId));
}

/** A statement for a period: the balance before it, each line with the running balance, the balance after it. */
function statement(entries, from, to) {
  const before = entries.filter((e) => from && e.date < from);
  const inside = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  let bal = balanceOf(before);
  const opening = bal;
  const lines = inside.map((e) => {
    bal = round2(bal + e.debit - e.credit);
    return { ...e, balance: bal };
  });
  return {
    from: from || null, to: to || null, opening, lines, closing: bal,
    debit: round2(inside.reduce((n, e) => n + e.debit, 0)),
    credit: round2(inside.reduce((n, e) => n + e.credit, 0)),
  };
}

// ---------- The cash book ----------
const DEFAULT_PLACES = [
  { id: 'cash', kind: 'cash', name: { en: 'Cash box', ar: 'الخزنة (كاش)' } },
  { id: 'bank', kind: 'bank', name: { en: 'Bank', ar: 'البنك' } },
  { id: 'vodafone', kind: 'wallet', name: { en: 'Vodafone Cash', ar: 'فودافون كاش' } },
  { id: 'instapay', kind: 'instapay', name: { en: 'InstaPay', ar: 'إنستاباي' } },
];
const placesOf = (db) => (db.cashPlaces && db.cashPlaces.length ? db.cashPlaces : DEFAULT_PLACES);
/**
 * Where a customer's payment arrives, by how they paid: the wallet (Vodafone Cash; also "transfer", which is sent to
 * the wallet first, as the checkout says), InstaPay, a card to the bank, else the cash box (orders from before 1 Dec 2026 paid on delivery).
 */
function placeForMethod(db, method) {
  const kind = method === 'wallet' || method === 'transfer' ? 'wallet' : method === 'instapay' ? 'instapay' : method === 'card' || method === 'online' ? 'bank' : 'cash';
  const list = placesOf(db).filter((p) => !p.archived);
  return (list.find((p) => p.kind === kind) || list[0] || {}).id || null;
}
/**
 * Every movement of money from the day the panel started: customers' payments in (each one recorded on an order),
 * refunds to customers out, supplier payments out, expenses paid from a place out, and what was entered in the cash
 * book itself (transfers, deposits / withdrawals, a count's difference). Each { id, kind, date, at, placeId, amount
 * (+ in / − out), text, ref… }, newest first.
 */
function cashMoves(db, startDay) {
  const out = [];
  const after = (d) => !startDay || d >= startDay;
  for (const o of db.orders || []) {
    const p = o.payment || {};
    // Paid in advance and marked paid by Management without an amount typed: the amount due, the day it was marked.
    if (p.method && p.method !== 'cod' && p.status === 'paid' && !(p.received || []).length && Number(p.amount) > 0 && p.paidAt && after(dayOf(p.paidAt))) {
      out.push({ id: `pay-${o.id}-marked`, kind: 'customer', date: dayOf(p.paidAt), at: p.paidAt, placeId: placeForMethod(db, p.method), amount: round2(p.amount), orderNo: o.number, orderId: o.id });
    }
    for (const [i, r] of (p.received || []).entries()) {
      const d = dayOf(r.at);
      if (!after(d) || !(Number(r.amount) > 0)) continue;
      // (acct: by the payment's own id, so a row never shifts when another is taken back: §5.1.)
      out.push({ id: `pay-${o.id}-${r.id || i}`, kind: 'customer', date: d, at: r.at, placeId: r.placeId || placeForMethod(db, p.method), amount: round2(r.amount), orderNo: o.number, orderId: o.id });
    }
    for (const r of o.refunds || []) {
      const d = dayOf(r.at);
      if (!after(d) || !(Number(r.amount) > 0)) continue;
      out.push({ id: `ref-${r.id || r.at}`, kind: 'refund', date: d, at: r.at, placeId: r.placeId || placeForMethod(db, p.method), amount: -round2(r.amount), orderNo: o.number, orderId: o.id });
    }
  }
  const names = new Map(partiesOf(db).map((x) => [x.id, x.name]));
  for (const s of db.supPayments || []) if (after(s.date) && !s.void) out.push({ id: s.id, kind: 'supplier', date: s.date, at: s.createdAt, placeId: s.placeId, amount: -s.amount, partyId: s.partyId, party: names.get(s.partyId) || '', ref: s.ref || '' });
  for (const e of db.expenses || []) {
    if (e.void) continue;
    if (e.placeId && after(e.date)) out.push({ id: `exp-${e.id}`, kind: 'expense', date: e.date, at: e.createdAt, placeId: e.placeId, amount: -e.amount, category: e.category, text: e.description || '' });
    // (acct: typed with no place and paid later with «اتدفع»: out of the place on the day it was paid. §5.3.)
    else if (!e.placeId && e.paid && e.paid.placeId && after(e.paid.date)) out.push({ id: `exp-${e.id}-paid`, kind: 'expense', date: e.paid.date, at: e.paid.at, placeId: e.paid.placeId, amount: -e.amount, category: e.category, text: e.description || '' });
  }
  // (acct: the books' own money records, so every place's balance here equals the books' (accounting plan §11, the
  // cross-check): money given to a sub-box and back from it, a box expense paid from a place over the limit, receipts
  // written by hand, advances and salaries paid. A salary or an advance names no one here: Finance sees the cash book
  // and never a person's pay (decision D-19).)
  const boxName = new Map((db.boxes || []).map((b) => [b.id, b.name || '']));
  for (const m of db.boxMoves || []) if (!m.void && after(m.date)) out.push({ id: `bm-${m.id}`, kind: 'box', date: m.date, at: m.createdAt, placeId: m.placeId, amount: m.kind === 'close' ? m.amount : -m.amount, text: boxName.get(m.boxId) || '', boxKind: m.kind });
  for (const x of db.boxExpenses || []) if (!x.void && x.paidFromPlace && x.status === 'approved' && after(dayOf(x.review.at))) out.push({ id: `bx-${x.id}`, kind: 'box', date: dayOf(x.review.at), at: x.review.at, placeId: x.paidFromPlace, amount: -x.amount, text: `${boxName.get(x.boxId) || ''}: ${x.text}`, boxKind: 'expense' });
  for (const r of db.manualReceipts || []) if (!r.void && after(r.date)) out.push({ id: `mr-${r.id}`, kind: 'receipt', date: r.date, at: r.createdAt, placeId: r.placeId, amount: r.dir === 'in' ? r.amount : -r.amount, text: r.text });
  for (const a of db.advances || []) if (!a.void && after(a.date)) out.push({ id: `adv-${a.id}`, kind: 'salary', date: a.date, at: a.createdAt, placeId: a.placeId, amount: -a.amount, text: '' });
  for (const [month, p] of Object.entries(db.payrolls || {})) for (const l of p.lines || []) for (const x of l.paid || []) if (after(x.date)) out.push({ id: `sal-${x.id}`, kind: 'salary', date: x.date, at: x.at, placeId: x.placeId, amount: -x.amount, text: month });
  // (acct: a machine paid from a place, and the price of one sold. Stage 5.)
  for (const a of db.assets || []) {
    if (a.void || a.opening) continue;
    if (a.from && a.from.placeId && after(a.date)) out.push({ id: `as-${a.id}`, kind: 'asset', date: a.date, at: a.createdAt, placeId: a.from.placeId, amount: -a.cost, text: a.name });
    if (a.disposed && a.disposed.price > 0 && after(a.disposed.date)) out.push({ id: `asx-${a.id}`, kind: 'asset', date: a.disposed.date, at: a.disposed.at, placeId: a.disposed.placeId, amount: a.disposed.price, text: a.name });
  }
  // (acct: a cheque received is in the bank once cleared; one we paid leaves the bank once cashed. Stage 3.)
  for (const c of db.cheques || []) {
    if (c.void) continue;
    for (const h of c.history || []) {
      if (!after(h.date) || !((c.dir === 'in' && h.status === 'cleared') || (c.dir === 'out' && h.status === 'cashed'))) continue;
      out.push({ id: `chq-${c.id}-${h.status}`, kind: 'cheque', date: h.date, at: h.at, placeId: h.placeId || c.placeId, amount: c.dir === 'in' ? c.amount : -c.amount, text: `${c.no} ${c.name}`, chequeId: c.id });
    }
  }
  for (const m of db.cashMoves || []) {
    if (!after(m.date) || m.void) continue;
    if (m.kind === 'transfer') {
      // (A fee taken on the way: what arrives is the amount less the fee; the fee is a cost of its own.)
      out.push({ id: `${m.id}-out`, kind: 'transfer', date: m.date, at: m.createdAt, placeId: m.from, amount: -m.amount, to: m.to, text: m.note || '', ...(m.fee ? { fee: m.fee } : {}) });
      out.push({ id: `${m.id}-in`, kind: 'transfer', date: m.date, at: m.createdAt, placeId: m.to, amount: round2(m.amount - (m.fee || 0)), from: m.from, text: m.note || '', ...(m.fee ? { fee: m.fee } : {}) });
    } else out.push({ id: m.id, kind: m.kind, date: m.date, at: m.createdAt, placeId: m.placeId, amount: m.amount, text: m.note || '', ...(m.reason ? { reason: m.reason } : {}), ...(m.partnerId ? { partnerId: m.partnerId } : {}) /* acct: */, ...(m.kind === 'count' ? { counted: m.counted, start: Boolean(m.start) } : {}) });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || String(b.at || '').localeCompare(String(a.at || '')));
}
/** Each place with its balance. */
function placeBalances(db, moves) {
  return placesOf(db).map((p) => ({ ...p, balance: round2(moves.filter((m) => m.placeId === p.id).reduce((n, m) => n + m.amount, 0)) }));
}
/**
 * Why money went into or out of a place without a sale or a bill: Management putting money in or taking it out (not
 * income, not an expense), other income, bank or wallet fees (a cost), or something else.
 */
const MOVE_REASONS = ['capital', 'drawings', 'income', 'fees', 'other'];
/** acct: the partners whose capital and drawings are kept apart (Management's decision 9, #142: Ezzat and Sherif). */
const PARTNER_IDS = ['ezzat', 'sherif'];
/**
 * A movement typed in the cash book: a transfer { from, to, amount, fee? }, a deposit / withdrawal { placeId, amount,
 * reason }, or a count { placeId, counted } (the real money found in a place; the difference with the book is saved
 * by the caller, who knows the balance). Returns { move } or { error }.
 */
function cleanCashMove(body, { places = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const live = (id) => places.some((p) => p.id === id && !p.archived);
  if (!isDay(b.date)) return { error: 'badDate' };
  const note = text(b.note, 200);
  if (b.kind === 'transfer') {
    const amount = amountOf(b.amount);
    if (amount === undefined) return { error: 'badAmount' };
    if (!live(b.from) || !live(b.to) || b.from === b.to) return { error: 'badPlace' };
    const fee = b.fee === undefined || b.fee === null || b.fee === '' ? 0 : amountOf(b.fee, { min: 0 });
    if (fee === undefined || fee >= amount) return { error: 'badFee' };
    return { move: { kind: 'transfer', date: b.date, from: b.from, to: b.to, amount, ...(fee ? { fee } : {}), ...(note ? { note } : {}) } };
  }
  if (b.kind === 'deposit' || b.kind === 'withdraw') {
    const amount = amountOf(b.amount);
    if (amount === undefined) return { error: 'badAmount' };
    if (!live(b.placeId)) return { error: 'badPlace' };
    const reason = b.reason === undefined || b.reason === '' ? 'other' : b.reason;
    if (!MOVE_REASONS.includes(reason) || (b.kind === 'deposit' && (reason === 'drawings' || reason === 'fees')) || (b.kind === 'withdraw' && (reason === 'capital' || reason === 'income'))) return { error: 'badReason' };
    // (acct: capital and drawings name the partner, Ezzat or Sherif: their accounts are apart in the books. §5.4.)
    const partner = reason === 'capital' || reason === 'drawings' ? PARTNER_IDS.find((x) => x === b.partnerId) : null;
    if ((reason === 'capital' || reason === 'drawings') && !partner) return { error: 'badPartner' };
    return { move: { kind: b.kind, date: b.date, placeId: b.placeId, amount: b.kind === 'deposit' ? amount : -amount, reason, ...(partner ? { partnerId: partner } : {}), ...(note ? { note } : {}) } };
  }
  if (b.kind === 'count') {
    const counted = amountOf(b.counted, { min: 0 });
    if (counted === undefined) return { error: 'badAmount' };
    if (!live(b.placeId)) return { error: 'badPlace' };
    return { move: { kind: 'count', date: b.date, placeId: b.placeId, counted, ...(note ? { note } : {}) } };
  }
  return { error: 'badCashMove' };
}

// ---------- Printing houses' price lists and job charges (part 2, owner's plan 29 Nov) ----------
/**
 * The making methods a price line can be for (Management's decision, 30 Nov 2026: "prices per step: yes"): the keys of
 * METHOD_NAMES in src/dispatch.js (a test keeps the two the same). A line without one is for any method.
 */
const HOUSE_PROCESSES = ['dtg', 'dtf', 'sublimation', 'paper', 'uv', 'canvas', 'textile', 'embroidery', 'engrave', 'lasercut', 'cnc', 'photo', 'book', 'press'];
/**
 * A house's price list as sent: [{ productId, sizeId (null: every size), process? (absent: any method), first, extra }]:
 * what the house charges for one piece with one printed side, and for each extra side. At most one line per product,
 * size and method. Returns { prices } or { error }.
 */
function cleanHousePrices(list, { products = [] } = {}) {
  if (!Array.isArray(list) || list.length > 500) return { error: 'badPrices' };
  const seen = new Set();
  const prices = [];
  for (const x of list) {
    const p = x && products.find((y) => y.id === x.productId);
    if (!p) return { error: 'badPrices' };
    const sizeId = x.sizeId == null || x.sizeId === '' ? null : String(x.sizeId);
    if (sizeId && !(p.sizes || []).some((z) => z.id === sizeId)) return { error: 'badPrices' };
    const process = x.process == null || x.process === '' ? null : x.process;
    if (process !== null && !HOUSE_PROCESSES.includes(process)) return { error: 'badPrices' };
    const first = amountOf(x.first, { min: 0, max: 1e6 });
    const extra = x.extra == null || x.extra === '' ? 0 : amountOf(x.extra, { min: 0, max: 1e6 });
    if (first === undefined || extra === undefined) return { error: 'badAmount' };
    const key = `${p.id}|${sizeId || '*'}|${process || '*'}`;
    if (seen.has(key)) return { error: 'badPrices' };
    seen.add(key);
    prices.push({ productId: p.id, sizeId, ...(process ? { process } : {}), first, extra });
  }
  return { prices };
}
/**
 * The house's price for this item, or null when none. With a making method (`process`, e.g. the step's 'embroidery'):
 * its size's line for that method, else the product's line for every size for that method; then (as with no method)
 * its size's line for any method, else the product's line for every size and any method. Lines for one method are
 * used only when that method is asked for.
 */
function housePriceFor(db, houseId, item, process) {
  const list = ((db.housePrices || {})[houseId]) || [];
  const size = item.size && (item.size.id || item.size);
  const how = process ? String(process).toLowerCase() : null;
  const mine = list.filter((x) => x.productId === item.productId);
  const pick = (lines) => lines.find((x) => x.sizeId && x.sizeId === size) || lines.find((x) => !x.sizeId) || null;
  return (how && pick(mine.filter((x) => x.process === how))) || pick(mine.filter((x) => !x.process));
}
/**
 * #340 F3 (the dashboard's build file, part d; Management's answer 33): a maker's price per finish, typed by Finance from its quote.
 * One line per product, pack (its size id), finish (kind) and foil colour (null: any colour), for the whole pack, with the extra
 * working days only when the quote adds some. A line for one colour wins over the "any colour" line; each pass is priced on its
 * own (gold and silver raised foil take two prices, even from one "any colour" line).
 * `finishKinds`: the four kinds; `foils(kind)`: the colours a kind takes.
 */
function cleanFinishPrices(list, { products = [], finishKinds = [], foils = () => [] } = {}) {
  if (!Array.isArray(list) || list.length > 500) return { error: 'badPrices' };
  const seen = new Set();
  const prices = [];
  for (const x of list) {
    const p = x && products.find((y) => y.id === x.productId);
    if (!p) return { error: 'badPrices' };
    const sizeId = x.sizeId == null ? '' : String(x.sizeId);
    if (!(p.sizes || []).some((z) => z.id === sizeId)) return { error: 'badPrices' };
    const kind = String(x.kind || '');
    if (!finishKinds.includes(kind)) return { error: 'badPrices' };
    const colour = x.colour == null || x.colour === '' ? null : String(x.colour);
    if (colour !== null && !foils(kind).includes(colour)) return { error: 'badPrices' };
    const amount = amountOf(x.amount, { min: 0, max: 1e7 });
    if (amount === undefined) return { error: 'badAmount' };
    const days = x.days == null || x.days === '' ? null : Number(x.days);
    if (days !== null && !(Number.isInteger(days) && days >= 0 && days <= 60)) return { error: 'badPrices' };
    const key = `${p.id}|${sizeId}|${kind}|${colour || '*'}`;
    if (seen.has(key)) return { error: 'badPrices' };
    seen.add(key);
    prices.push({ productId: p.id, sizeId, kind, colour, amount, ...(days ? { days } : {}) });
  }
  return { prices };
}
/** A maker's price for one pass of an item (`pass` 'raisedfoil-gold'): { amount, days } or null when it has none. */
function finishPriceFor(db, houseId, { productId, sizeId }, pass) {
  const [kind, colour = null] = String(pass || '').split('-');
  const mine = (((db.houseFinishPrices || {})[houseId]) || []).filter((x) => x.productId === productId && x.sizeId === String(sizeId || '') && x.kind === kind);
  const line = (colour && mine.find((x) => x.colour === colour)) || mine.find((x) => !x.colour) || null;
  return line ? { amount: line.amount, days: line.days || 0 } : null;
}
/** What a job costs from a price line: the first side and each extra side, for every piece. */
const jobAmount = (price, sides, pieces) => round2((price.first + Math.max(0, sides - 1) * (price.extra || 0)) * Math.max(1, pieces));

/** A statement as a CSV file (Excel), with a BOM so Arabic opens right. */
function statementCsv(st, party, { lang = 'en', placeName = (id) => id } = {}) {
  const ar = lang === 'ar';
  // (As the accounts file does: numbers stay numbers; text that could start a formula gets a ' in front.)
  const q = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",;\r\n]/.test(s) || s.startsWith("'") ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const what = (e) => {
    if (e.kind === 'bill') return `${ar ? 'فاتورة' : 'Bill'}${e.no ? ` ${e.no}` : ''}`;
    if (e.kind === 'job') return `${ar ? 'شغل' : 'Job'} ${e.orderNo}${e.text ? ` ${e.text}` : ''}`;
    if (e.kind === 'payment') return `${ar ? 'دفعة' : 'Payment'} (${placeName(e.placeId)})${e.ref ? ` ${e.ref}` : ''}`;
    if (e.kind === 'cheque') return `${ar ? 'شيك' : 'Cheque'} ${e.no || ''}`; // (acct: stage 3)
    if (e.kind === 'asset') return `${ar ? 'أصل' : 'Machine'}: ${e.text || ''}`; // (acct: stage 5)
    if (e.kind === 'gap') return `${ar ? 'خامات سادة على المطبعة/الورشة' : 'Our blanks charged to the printer or workshop'}: ${e.text || ''}`; // (wh: stage 3)
    if (e.kind === 'extra') return `${ar ? 'مصاريف زيادة على فاتورة' : 'Extra charge on invoice'} ${e.no || ''}: ${e.text || ''}`; // (ni: D-72)
    return `${ar ? 'مرتجع / خصم' : 'Return / discount'}: ${e.text}`;
  };
  // (Owner's decision, #75: «علينا» / «دفعنا» alone; «مدين/دائن» read the other way round in the shop's own books.)
  const head = ar ? ['التاريخ', 'البيان', 'علينا', 'دفعنا', 'الرصيد'] : ['Date', 'Details', 'We owe', 'We paid', 'Balance'];
  const lines = [[`${ar ? 'كشف حساب' : 'Statement'}: ${party.name}`], [`${st.from || ''} → ${st.to || ''}`], head,
    [st.from || '', ar ? 'رصيد أول الفترة' : 'Opening balance', '', '', st.opening],
    ...st.lines.map((e) => [e.date, what(e), e.debit || '', e.credit || '', e.balance]),
    ['', ar ? 'رصيد آخر الفترة' : 'Closing balance', st.debit, st.credit, st.closing]];
  return `﻿${lines.map((l) => l.map(q).join(',')).join('\r\n')}\r\n`;
}

module.exports = {
  cleanFinishPrices, finishPriceFor,
  round2, dayOf, isDay, addDays, amountOf, PLACE_KINDS, DEFAULT_PLACES, PARTY_FIELDS, MOVE_REASONS, PARTNER_IDS,
  cleanParty, partiesOf, partyOf, cleanBill, cleanPayment, cleanReturn, entriesOf, balanceOf, openItems, partySummary,
  termsUnset, openItemsFor, houseJobs, houseMakes,
  statement, placesOf, placeForMethod, cashMoves, placeBalances, cleanCashMove, statementCsv,
  HOUSE_PROCESSES, cleanHousePrices, housePriceFor, jobAmount,
};
