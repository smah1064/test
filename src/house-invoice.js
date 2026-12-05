'use strict';

/**
 * «سجّل فاتورتهم» A printer's or workshop's invoice matched to its open job charges (Management's approval of the N-7
 * pictures, 3 Dec 2026, issue #240: "yes for all", additions 4 to 6; docs/no-inhouse/plan.md §2 "The printer's or
 * workshop's invoice", §3.3 point 4; decision D-72 in docs/accounting/decisions.md).
 *
 * A job sent to a printer or workshop is on its account from the day it was sent (`db.jobCharges`, Dr 1320 or 5200 /
 * Cr 2150). Their monthly invoice is therefore never typed as a new bill (that counted the work twice): it is MATCHED to
 * those charges. Each ticked charge is marked `matched: { invoiceId, no }` and leaves the open list; the invoice itself
 * (`db.houseInvoices`) makes no entry. A difference between their total and our ticked jobs is one of three:
 *  - 'fix'     a job's price was out of date: that charge's amount is set (as PATCH /api/admin/job-charges/:id does), and
 *              optionally the house's price list too; after it the difference must be zero;
 *  - 'extra'   an extra charge on the invoice (delivery, a rush job): Dr 5200 / Cr 2150 on the invoice's day, named
 *              (`extra: { amount, reason }`; posted by src/ledger.js, on their statement by src/finance.js);
 *  - 'dispute' «مش موافقين على الفرق» (addition 5): only our jobs are matched; the difference is kept on the invoice
 *              (`disputed`) and shown on their account until a corrected invoice comes (`corrected`). No entry.
 * What the invoice ADDS to their account (a price raised, an extra charge) is checked against Management's limit by
 * src/house-invoice-routes.js, as payments are (addition 6).
 *
 * Pure functions on the shop's data: the routes run `apply` inside store.mutate.
 */
const finance = require('./finance');

const round2 = finance.round2;
const EPS = 0.004;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const HOWS = ['fix', 'extra', 'dispute'];
const MAX_JOBS = 500;

/** A charge still waiting for their invoice: not cancelled, not matched yet. */
const isOpen = (c) => Boolean(c) && !c.void && !c.matched;
/** A printer's or workshop's open charges, oldest first. */
function openCharges(db, partyId) {
  return (db.jobCharges || []).filter((c) => c.partyId === partyId && isOpen(c))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
}
/** The invoices recorded for a party, newest first. */
const invoicesOf = (db, partyId) => (db.houseInvoices || []).filter((v) => v.partyId === partyId && !v.void).slice().reverse();
/** Invoices with a difference we did not accept, still waiting for their corrected invoice. */
const disputesOf = (db, partyId) => invoicesOf(db, partyId).filter((v) => v.how === 'dispute' && !v.corrected);

/**
 * Where a corrected price goes on the house's price list: the line the job's price came from when it is the job's own
 * (its size and method), else a new line for that size and method. { prices } (the whole list to keep) or { error }.
 * `item`: the job's order item ({ productId, size }), or null (then the product's line for every size).
 */
function priceListWith(db, charge, item, amount, { products = [] } = {}) {
  const houseId = charge.houseId;
  const productId = (item && item.productId) || charge.productId;
  const product = products.find((p) => p.id === productId);
  if (!houseId || !product) return { error: 'hinvNoPriceLine' };
  const sizeId = item && item.size ? String(item.size.id || item.size) : null;
  const process = charge.process || null;
  const pieces = Math.max(1, Number(charge.pieces) || 1);
  const sides = Math.max(1, Number(charge.sides) || 1);
  const list = ((db.housePrices || {})[houseId] || []).map((x) => ({ ...x }));
  const was = finance.housePriceFor(db, houseId, { productId, size: sizeId }, process);
  const extra = was ? Number(was.extra) || 0 : 0;
  const first = round2(amount / pieces - (sides - 1) * extra);
  if (!(first >= 0)) return { error: 'hinvNoPriceLine' };
  const own = list.find((x) => x.productId === productId && (x.sizeId || null) === sizeId && (x.process || null) === process);
  if (own) own.first = first;
  else list.push({ productId, sizeId, ...(process ? { process } : {}), first, extra });
  const clean = finance.cleanHousePrices(list, { products });
  if (clean.error) return { error: 'hinvNoPriceLine' };
  return { prices: clean.prices, line: { productId, sizeId, process, first, extra } };
}

/**
 * Their invoice as sent: { partyId, no, date, from?, to?, total, chargeIds: [], how?: 'fix'|'extra'|'dispute',
 * fix?: { chargeId, amount, priceList?: true }, extra?: { reason } }, checked against the shop's data now.
 * Returns { plan } or { error, field? }. plan: { inv (what is kept), charges (the charges matched), ours (their amounts
 * now), diff, how ('exact' with no difference), fix?: { charge, amount, was, prices? }, extra?, disputed?, added (what
 * it adds to their account: a price raised, an extra charge) }.
 * `findItem(id)`: { order, item } of an order item, or null. `waiting`: charge ids in another invoice still waiting for
 * Management's approval.
 */
function cleanInvoice(db, body, { party, findItem = () => null, products = [], waiting = new Set() } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  if (!party || party.kind !== 'house') return { error: 'hinvHouseOnly' };
  const no = text(b.no, 40);
  if (!no) return { error: 'hinvNo', field: 'no' };
  if (!finance.isDay(b.date)) return { error: 'badDate', field: 'date' };
  const from = b.from == null || b.from === '' ? null : b.from;
  const to = b.to == null || b.to === '' ? null : b.to;
  if ((from && !finance.isDay(from)) || (to && !finance.isDay(to)) || (from && to && from > to)) return { error: 'hinvPeriod', field: 'from' };
  const total = finance.amountOf(b.total, { min: 0, max: 1e8 });
  if (total === undefined) return { error: 'badAmount', field: 'total' };
  if (!Array.isArray(b.chargeIds) || !b.chargeIds.length) return { error: 'hinvNoJobs' };
  if (b.chargeIds.length > MAX_JOBS) return { error: 'hinvNoJobs' };
  const ids = [...new Set(b.chargeIds.map(String))];
  const all = db.jobCharges || [];
  const charges = [];
  for (const id of ids) {
    const c = all.find((x) => x.id === id && x.partyId === party.id && !x.void);
    if (!c) return { error: 'hinvJobGone' };
    if (c.matched) return { error: 'hinvJobMatched', params: { no: c.matched.no } };
    if (waiting.has(c.id)) return { error: 'hinvJobWaiting' };
    charges.push(c);
  }
  // (The same number twice for one printer or workshop is one invoice recorded twice.)
  if ((db.houseInvoices || []).some((v) => v.partyId === party.id && !v.void && v.no.toLowerCase() === no.toLowerCase())) return { error: 'hinvDuplicate', field: 'no' };
  const ours = round2(charges.reduce((n, c) => n + (Number(c.amount) || 0), 0));
  let diff = round2(total - ours);
  const plan = { charges, ours, diff, how: 'exact', added: 0 };
  if (Math.abs(diff) > EPS) {
    const how = HOWS.includes(b.how) ? b.how : null;
    if (!how) return { error: 'hinvWhy' };
    plan.how = how;
    if (how === 'fix') {
      const f = b.fix && typeof b.fix === 'object' ? b.fix : {};
      const c = charges.find((x) => x.id === String(f.chargeId || ''));
      if (!c) return { error: 'hinvFixJob', field: 'fixJob' };
      const amount = finance.amountOf(f.amount, { min: 0, max: 1e7 });
      if (amount === undefined) return { error: 'badAmount', field: 'fixAmount' };
      // (After the fix the difference is zero: two jobs priced differently are put right one by one from the job
      // itself first, «شغل اتبعتلها».)
      if (Math.abs(round2(diff - (amount - (Number(c.amount) || 0)))) > EPS) return { error: 'hinvFixNotZero', field: 'fixAmount' };
      plan.fix = { charge: c, amount, was: Number(c.amount) || 0 };
      if (f.priceList === true) {
        const found = c.itemId ? findItem(c.itemId) : null;
        const pl = priceListWith(db, c, found ? found.item : null, amount, { products });
        if (pl.error) return { error: pl.error };
        plan.fix.prices = pl.prices;
        plan.fix.line = pl.line;
      }
      plan.added = round2(Math.max(0, amount - plan.fix.was));
      diff = 0;
    } else if (how === 'extra') {
      if (diff < 0) return { error: 'hinvExtraLess' };
      const reason = text(b.extra && b.extra.reason, 120);
      if (!reason) return { error: 'hinvExtraReason', field: 'extraReason' };
      plan.extra = { amount: diff, reason };
      plan.added = diff;
    } else {
      plan.disputed = diff;
    }
  }
  plan.inv = {
    partyId: party.id, houseId: party.houseId, no, date: b.date, ...(from ? { from } : {}), ...(to ? { to } : {}), total, ours: plan.fix ? round2(ours - plan.fix.was + plan.fix.amount) : ours,
    chargeIds: charges.map((c) => c.id), how: plan.how,
    ...(plan.fix ? { fix: { chargeId: plan.fix.charge.id, orderNo: plan.fix.charge.orderNo || '', was: plan.fix.was, amount: plan.fix.amount, ...(plan.fix.prices ? { priceList: true } : {}) } } : {}),
    ...(plan.extra ? { extra: plan.extra } : {}),
    ...(plan.disputed !== undefined ? { disputed: plan.disputed } : {}),
    added: plan.added,
  };
  return { plan };
}

/**
 * The invoice saved (inside store.mutate): the charges marked «اتطابقت مع فاتورة رقم …», the fixed job's price and the
 * price list put right. Re-checks that each charge is still open (two people saving at once). Returns the invoice.
 * meta: { id, at, by, byName, photo? }.
 */
function apply(db, plan, meta) {
  const all = (db.jobCharges ||= []);
  const mine = plan.inv.chargeIds.map((id) => all.find((c) => c.id === id && !c.void));
  if (mine.some((c) => !isOpen(c))) return { error: 'hinvJobMatched', params: { no: (mine.find((c) => c && c.matched) || { matched: { no: '' } }).matched.no } };
  const inv = { id: meta.id, ...plan.inv, createdAt: meta.at, ...(meta.by ? { by: meta.by } : {}), ...(meta.byName ? { byName: meta.byName } : {}), ...(meta.approvedBy ? { approvedBy: meta.approvedBy } : {}), ...(meta.photo ? { photo: meta.photo } : {}) };
  if (plan.fix) {
    const c = all.find((x) => x.id === plan.fix.charge.id);
    c.was = c.was == null ? c.amount : c.was;
    Object.assign(c, { amount: plan.fix.amount, priced: true, editedAt: meta.at, editedBy: meta.byName || null });
    require('./wh-control').settleHouseCost(db, c.itemId); // wh: #267, a made piece back from a customer that took the estimate takes the real charge
    if (plan.fix.prices) db.housePrices = { ...(db.housePrices || {}), [c.houseId]: plan.fix.prices };
  }
  for (const c of mine) c.matched = { invoiceId: inv.id, no: inv.no, at: meta.at };
  (db.houseInvoices ||= []).push(inv);
  return { inv };
}

/** A disputed difference closed: their corrected invoice came (its number), and it says only our jobs. */
function correct(db, id, { no, at, byName }) {
  const v = (db.houseInvoices || []).find((x) => x.id === id && !x.void);
  if (!v) return { error: 'hinvGone' };
  if (v.how !== 'dispute' || v.corrected) return { error: 'hinvNotDisputed' };
  v.corrected = { at, ...(text(no, 40) ? { no: text(no, 40) } : {}), ...(byName ? { byName } : {}) };
  return { inv: v };
}

/** What a party's invoices added to its account on one Cairo day as entered (the limit counts the day, as payments do). */
const addedOn = (db, partyId, day) => round2((db.houseInvoices || []).filter((v) => v.partyId === partyId && !v.void && finance.dayOf(v.createdAt) === day).reduce((n, v) => n + (Number(v.added) || 0), 0));

module.exports = { HOWS, isOpen, openCharges, invoicesOf, disputesOf, priceListWith, cleanInvoice, apply, correct, addedOn };
