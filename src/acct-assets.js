'use strict';

/**
 * «الماكينات والأجهزة» Machines and equipment, spread over their life (Management's decision 11, #142: straight-line
 * depreciation; plan §4 "Machine bought", "Depreciation", "Asset sold or thrown away", §6 assets; pictures acc-6 and
 * acc-8). Guide: docs/accounting/how-it-works.md, "src/acct-assets.js"; the reasons: decisions.md D-50 to D-53.
 *
 * A machine comes into the books one of three ways (D-50):
 *  - bought from a place (the cash box, the bank…): Dr 1500 / Cr the place, with an out receipt;
 *  - bought on credit from a supplier: Dr 1500 / Cr the supplier (2100; it shows on their statement like a bill);
 *  - already owned on the start day: typed with the opening balances (its cost and what was spread before the start:
 *    Dr 1500 / Cr 1590 inside the opening entry). Those are `opening: true`.
 * Every month from the month it was bought (or the start month for one in the opening), its cost less its scrap value
 * divided by its life in months is spread: Dr 6990 «الإهلاك» / Cr 1590 «مجمع الإهلاك», dated the month's last day,
 * worked out on each read up to the current month (never typed; D-51). In piastres: the last month takes what is left,
 * so the parts add up to exactly the cost less the scrap value.
 * Sold or thrown away (D-52): no spreading in the month it goes; Dr 1590 what was spread, Dr the place the price, Cr
 * 1500 its cost, and the difference: a gain Cr 4500 «إيرادات تانية», a loss Dr 6950 «أخرى». A price paid in gets an in
 * receipt.
 * The 1500 and 1590 lines name the machine (`party: 'a-<id>'`), so «دفتر الأستاذ» opens one machine's lines.
 */
const finance = require('./finance');
const ledger = require('./ledger');
const receipts = require('./acct-receipts');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const pad2 = (n) => String(n).padStart(2, '0');
const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}`; };
const lastDay = (ym) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${pad2(new Date(Date.UTC(y, m, 0)).getUTCDate())}`; };
const MAX_LIFE = 600; // 50 years
const partyOf = (id) => `a-${id}`;
const thisMonth = () => finance.dayOf(new Date().toISOString()).slice(0, 7);

/** The life typed as { years?, months? } or lifeMonths: whole months, 1 to 600. */
function lifeOf(b) {
  if (b.lifeMonths != null && b.lifeMonths !== '') return Number(b.lifeMonths);
  const y = b.years === '' || b.years == null ? 0 : Number(b.years);
  const m = b.months === '' || b.months == null ? 0 : Number(b.months);
  return y * 12 + m;
}
/**
 * A machine as sent by «+ أصل جديد»: { name, cost, scrap?, years? | months? | lifeMonths, date, placeId | partyId }.
 * { asset } | { error }. A bought machine is dated on or after the start day (one owned before goes in the opening).
 */
function cleanAsset(db, body) {
  const b = body && typeof body === 'object' ? body : {};
  const name = text(b.name, 80);
  if (!name) return { error: 'assetName' };
  const cost = finance.amountOf(b.cost);
  if (cost === undefined) return { error: 'badAmount' };
  const scrap = b.scrap === '' || b.scrap == null ? 0 : finance.amountOf(b.scrap, { min: 0 });
  if (scrap === undefined || scrap >= cost) return { error: 'assetScrap' };
  const lifeMonths = lifeOf(b);
  if (!(Number.isInteger(lifeMonths) && lifeMonths >= 1 && lifeMonths <= MAX_LIFE)) return { error: 'assetLife' };
  if (!finance.isDay(b.date)) return { error: 'badDate' };
  const start = (db.books || {}).startDate;
  if (start && b.date < start) return { error: 'assetBeforeStart' };
  let from;
  if (b.placeId) {
    if (!finance.placesOf(db).some((p) => p.id === b.placeId && !p.archived)) return { error: 'badPlace' };
    from = { placeId: b.placeId };
  } else if (b.partyId) {
    if (!finance.partiesOf(db).some((p) => p.id === b.partyId && !p.archived && !p.gone && p.kind !== 'house')) return { error: 'badParty' };
    from = { partyId: b.partyId };
  } else return { error: 'assetFrom' };
  return { asset: { name, cost, scrap, lifeMonths, date: b.date, from } };
}
/**
 * The machines typed with the opening balances: [{ id?, name, cost, scrap?, years? | months? | lifeMonths, spent, date? }].
 * { list, lines } | { error }: the lines go in the opening entry (Dr 1500 the cost / Cr 1590 what was spread before).
 */
function cleanOpeningMachines(db, list, newId) {
  const out = [];
  const lines = [];
  for (const x of Array.isArray(list) ? list.slice(0, 100) : []) {
    if (!x || (!text(x.name, 80) && (x.cost === '' || x.cost == null))) continue;
    const name = text(x.name, 80);
    if (!name) return { error: 'assetName' };
    const cost = finance.amountOf(x.cost);
    if (cost === undefined) return { error: 'badAmount' };
    const scrap = x.scrap === '' || x.scrap == null ? 0 : finance.amountOf(x.scrap, { min: 0 });
    const spent = x.spent === '' || x.spent == null ? 0 : finance.amountOf(x.spent, { min: 0 });
    if (scrap === undefined || spent === undefined || scrap >= cost || spent > cost - scrap) return { error: 'assetSpent' };
    const lifeMonths = lifeOf(x);
    if (!(Number.isInteger(lifeMonths) && lifeMonths >= 1 && lifeMonths <= MAX_LIFE)) return { error: 'assetLife' };
    const known = x.id && (db.assets || []).find((a) => a.id === x.id && a.opening);
    const id = known ? known.id : newId();
    const a = { id, name, cost, scrap, lifeMonths, spent, opening: true, ...(finance.isDay(x.date) ? { date: x.date } : {}) };
    out.push(a);
    lines.push({ account: '1500', amount: cost, side: 'debit', party: partyOf(id), name });
    if (spent > 0) lines.push({ account: '1590', amount: spent, side: 'credit', party: partyOf(id), name });
  }
  return { list: out, lines };
}

/** What a machine spreads each month: (cost − scrap) ÷ life, cut to the piastre. */
const monthlyOf = (a) => Math.floor(((a.cost - (a.scrap || 0)) * 100) / a.lifeMonths) / 100;
/** The first month it is spread: the start month for one in the opening, else the month it was bought. */
function firstMonth(a, startDate) {
  if (a.opening) return (startDate || a.date || '').slice(0, 7);
  const m = (a.date || '').slice(0, 7);
  return startDate && m < startDate.slice(0, 7) ? startDate.slice(0, 7) : m;
}
/**
 * The months a machine is spread, up to `until` ('YYYY-MM', included) and never in or after the month it was sold:
 * [{ month, amount }]. The total never passes cost − scrap − what was spread before the start (D-51).
 */
function schedule(a, { startDate = null, until } = {}) {
  const first = firstMonth(a, startDate);
  if (!/^\d{4}-\d{2}$/.test(first || '')) return [];
  let left = round2(a.cost - (a.scrap || 0) - (a.opening ? a.spent || 0 : 0));
  const each = monthlyOf(a);
  const stop = a.disposed ? addMonths(a.disposed.date.slice(0, 7), -1) : null;
  const last = stop && stop < until ? stop : until;
  const out = [];
  for (let m = first; m <= last && left > 0.004; m = addMonths(m, 1)) {
    const v = round2(Math.min(each, left));
    // (The last part takes the rest, so the parts add up exactly: e.g. 1,000 over 3 months: 333.33, 333.33, 333.34.)
    const amount = round2(left - v) < each - 0.004 ? left : v;
    out.push({ month: m, amount });
    left = round2(left - amount);
  }
  return out;
}
/** A machine on a day: spread so far (before the start, and each month that ended by then), value now. */
function stateOn(a, day, startDate) {
  const months = schedule(a, { startDate, until: day.slice(0, 7) }).filter((s) => lastDay(s.month) <= day);
  const spent = round2((a.opening ? a.spent || 0 : 0) + months.reduce((n, s) => n + s.amount, 0));
  const gone = Boolean(a.disposed && a.disposed.date <= day);
  return { monthly: monthlyOf(a), spent, value: gone ? 0 : round2(a.cost - spent), gone, months: months.length, done: round2(a.cost - (a.scrap || 0) - spent) <= 0.004 };
}
/** What a sale or a throw-away moves: the spread up to it, the price, and the gain (+) or loss (−). */
function disposalOf(a, startDate, until = thisMonth()) {
  const d = a.disposed;
  // (The months spread are those the posting rule made: up to the current month and before the month it went.)
  const spent = round2((a.opening ? a.spent || 0 : 0) + schedule(a, { startDate, until }).reduce((n, s) => n + s.amount, 0));
  const price = round2(d.price || 0);
  return { spent, price, result: round2(price + spent - a.cost) };
}
/** A sale or a throw-away as sent: { date, price?, placeId? }. */
function cleanDispose(db, a, body) {
  const b = body && typeof body === 'object' ? body : {};
  if (a.disposed) return { error: 'assetGone' };
  if (!finance.isDay(b.date)) return { error: 'badDate' };
  if (b.date < (a.date || '0000') || ((db.books || {}).startDate && b.date < db.books.startDate)) return { error: 'badDate' };
  const price = b.price === '' || b.price == null ? 0 : finance.amountOf(b.price, { min: 0 });
  if (price === undefined) return { error: 'badAmount' };
  if (price > 0 && !finance.placesOf(db).some((p) => p.id === b.placeId && !p.archived)) return { error: 'badPlace' };
  return { disposed: { date: b.date, price, ...(price > 0 ? { placeId: b.placeId } : {}) } };
}

// ---------- Posting (plan §4; D-50 to D-52) ----------
ledger.addRule((db, out) => {
  const L = (en, ar) => ({ en, ar });
  const startDate = (db.books || {}).startDate || null;
  // (Worked out up to the current month: the month's part is dated its last day, so a report up to today leaves it
  // out until the month ends. The books' cache knows the month too: src/ledger.js build.)
  const until = thisMonth();
  for (const a of db.assets || []) {
    if (a.void) continue;
    const who = { party: partyOf(a.id), name: a.name };
    // (D-50: one bought with a bill is posted by the bill itself, Dr 1500 / Cr the supplier: no entry of its own.)
    if (!a.opening && a.from && !a.from.billId) {
      const credit = a.from.placeId ? ledger.cr(ledger.placeCode(db, a.from.placeId) || '1101', a.cost) : ledger.cr(ledger.partyCode(a.from.partyId), a.cost, { party: a.from.partyId });
      out.push(ledger.entry(`as-${a.id}`, a.date, a.createdAt, { type: 'asset', id: a.id, receiptNo: a.receiptNo }, L(`Machine bought: ${a.name}`, `أصل اتشرى: ${a.name}`), [ledger.dr('1500', a.cost, who), credit]));
    }
    for (const s of schedule(a, { startDate, until })) {
      const day = lastDay(s.month);
      out.push(ledger.entry(`dep-${a.id}-${s.month}`, day, `${day}T21:00:00.000Z`, { type: 'depreciation', id: a.id, month: s.month }, L(`Depreciation ${s.month}: ${a.name}`, `إهلاك ${s.month}: ${a.name}`), [ledger.dr('6990', s.amount), ledger.cr('1590', s.amount, who)]));
    }
    if (a.disposed) {
      const x = disposalOf(a, startDate, until);
      const lines = [];
      if (x.spent > 0) lines.push(ledger.dr('1590', x.spent, who));
      if (x.price > 0) lines.push(ledger.dr(ledger.placeCode(db, a.disposed.placeId) || '1101', x.price));
      lines.push(ledger.cr('1500', a.cost, who));
      if (x.result > 0.004) lines.push(ledger.cr('4500', x.result));
      if (x.result < -0.004) lines.push(ledger.dr('6950', -x.result));
      out.push(ledger.entry(`asx-${a.id}`, a.disposed.date, a.disposed.at, { type: 'assetGone', id: a.id, receiptNo: a.disposed.receiptNo }, L(x.price ? `Machine sold: ${a.name}` : `Machine thrown away: ${a.name}`, x.price ? `أصل اتباع: ${a.name}` : `أصل اترمى: ${a.name}`), lines));
    }
  }
});
// Receipts: a machine paid from a place is money out; a price received for one is money in (plan §6).
receipts.addSource((db) => [
  ...(db.assets || []).filter((a) => !a.void && !a.opening && a.from && a.from.placeId).map((a) => ({ holder: a, dir: 'out', at: a.createdAt, date: a.date })),
  ...(db.assets || []).filter((a) => !a.void && a.disposed && a.disposed.price > 0).map((a) => ({ holder: a.disposed, dir: 'in', at: a.disposed.at, date: a.disposed.date })),
]);

module.exports = { cleanAsset, cleanOpeningMachines, cleanDispose, schedule, stateOn, disposalOf, monthlyOf, firstMonth, lifeOf, partyOf, lastDay, addMonths };
