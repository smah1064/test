'use strict';

// «المخزن», phase 2, stage 4 (W-86; W-90 points 6–8; pictures pl-3a, pl-3b, pl-5a, pl-5b): each place's own minimum per
// item (or size × colour), the company-wide level «قائمة الشراء» uses, and the refill suggestions (a place under its
// minimum, another place with spare: a transfer, not a purchase).
//
// The data, next to today's warning level `lowAt` (on a one-line item, or on each saved size × colour):
//   minAt   = { [placeId]: n }  each place's minimum (a place left out: no minimum there, so no refill warning);
//   lowHand = true              the company-wide level was typed by hand (`lowAt`); otherwise it is the places'
//                               minimums added up (W-90 point 6), and `lowAt` keeps that sum as it was saved.
// One place of ours (today): its minimum is `lowAt`, exactly as before. An item no minimum was ever set on per place
// keeps `lowAt` as the minimum of `main` (where all stock was until there were places).
const stock = require('./stock');
const places = require('./wh-places');

const MAIN = stock.MAIN;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const isObj = (o) => Boolean(o) && typeof o === 'object' && !Array.isArray(o);
/** A line's own minimums are set (any place). */
const hasMins = (src) => Boolean(src) && isObj(src.minAt) && Object.keys(src.minAt).length > 0;
const orNull = (n) => (n == null ? null : n);

/** The company-wide level of a line `{ lowAt, minAt?, lowHand? }`, with our open places `live`. */
function levelOf(src, live) {
  if (!src) return null;
  if (!hasMins(src) || src.lowHand) return orNull(src.lowAt);
  let sum = null;
  for (const p of live) if (src.minAt[p] != null) sum = round3((sum || 0) + src.minAt[p]);
  return sum;
}
/** A place's minimum for a line. One place of ours: the company-wide level (today's warning level). */
function minOf(src, placeId, live) {
  if (!src) return null;
  if (live.length <= 1) return live.includes(placeId) ? levelOf(src, live) : null;
  if (hasMins(src)) return orNull(src.minAt[placeId]);
  return placeId === MAIN ? orNull(src.lowAt) : null;
}
/** Every open place's minimum: { [placeId]: n } (places with none left out). */
function minsOf(src, live) {
  const out = {};
  for (const p of live) { const n = minOf(src, p, live); if (n != null) out[p] = n; }
  return out;
}
/** What a scope (the places shown) is held against: every open place, the company-wide level; else their minimums added up. */
function levelAt(src, at, live) {
  if (live.every((p) => at.includes(p))) return levelOf(src, live);
  let sum = null;
  for (const p of at) { const n = minOf(src, p, live); if (n != null) sum = round3((sum || 0) + n); }
  return sum;
}

// ---------- Saving ----------
const qty = (v) => (v === undefined || v === null || v === '' ? null : stock.qtyOf(v, { min: 0 }));
/**
 * The item form's warning level (`lowAt` as sent) on a line whose minimums are set per place, so the form never undoes
 * the minimums sheet: typed by hand, it stays the hand level; with one place of ours, it is that place's minimum (the
 * screens look as today); with several, the places' sum stands (the form shows it, picture pl-3b's sheet changes it).
 * `cur`: the line as saved. Returns the fields to save: { lowAt, minAt?, lowHand? }.
 */
function fromForm(cur, sentLowAt, live) {
  if (!hasMins(cur)) return { lowAt: orNull(sentLowAt) };
  if (cur.lowHand) return { lowAt: orNull(sentLowAt), minAt: cur.minAt, lowHand: true };
  if (live.length === 1) {
    const minAt = { ...cur.minAt };
    if (sentLowAt == null) delete minAt[live[0]];
    else minAt[live[0]] = sentLowAt;
    return Object.keys(minAt).length ? { lowAt: orNull(sentLowAt), minAt } : { lowAt: orNull(sentLowAt) };
  }
  return { lowAt: orNull(cur.lowAt), minAt: cur.minAt };
}
/**
 * The minimums sheet as sent (picture pl-3b): { lines: [{ variantId, minAt: { [placeId]: n | '' }, level?: n | '' }] }.
 * `level` a number: the company-wide level typed by hand; '' or left out: the places' minimums added up («رجوع
 * للتلقائي»). Every place must be one of ours, open; every line one of the item's. `lineIds`: the item's line ids.
 * Returns { lines: Map(variantId → { minAt, lowHand, lowAt }) } or { error }.
 */
function cleanSheet(body, { lineIds, live }) {
  const b = isObj(body) ? body : {};
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 400) return { error: 'whMinLines' };
  const out = new Map();
  for (const l of b.lines) {
    if (!isObj(l)) return { error: 'whMinLines' };
    const vid = String(l.variantId == null ? '' : l.variantId);
    if (!lineIds.includes(vid) || out.has(vid)) return { error: 'whVariant' };
    if (l.minAt !== undefined && !isObj(l.minAt)) return { error: 'whMinLines' };
    const minAt = {};
    for (const [p, v] of Object.entries(l.minAt || {})) {
      if (!live.includes(p)) return { error: 'whPlaceUnknown' };
      const n = qty(v);
      if (n === undefined) return { error: 'badQty' };
      if (n != null) minAt[p] = n;
    }
    const hand = qty(l.level);
    if (hand === undefined) return { error: 'badQty' };
    const auto = levelOf({ minAt, lowAt: null }, live);
    out.set(vid, { minAt, lowHand: hand != null, lowAt: hand != null ? hand : auto });
  }
  return { lines: out };
}
/** A line saved with its sheet: the places' minimums kept on archived places too (a place brought back keeps them). */
function withSheet(src, s, live) {
  const keep = Object.fromEntries(Object.entries(isObj(src.minAt) ? src.minAt : {}).filter(([p]) => !live.includes(p)));
  const minAt = { ...keep, ...s.minAt };
  const { minAt: _a, lowHand: _h, lowAt: _l, ...rest } = src;
  return { ...rest, lowAt: s.lowAt, ...(Object.keys(minAt).length ? { minAt } : {}), ...(s.lowHand ? { lowHand: true } : {}) };
}
/** The item with its minimums sheet applied (a one-line item: on itself; else on each size × colour sent). */
function applySheet(m, sheet, live) {
  if (!Array.isArray(m.variants) || !m.productId) return sheet.has('') ? withSheet(m, sheet.get(''), live) : m;
  return { ...m, variants: m.variants.map((v) => (sheet.has(v.id) ? withSheet(v, sheet.get(v.id), live) : v)) };
}

// ---------- What is on the way to a place ----------
/** Pieces sent between our places and not counted in yet, by the place they go to: Map(`to|materialId|variantId` → qty). */
function incoming(db) {
  const to = new Map();
  for (const n of db.stockNotes || []) if (n.type === 'transfer' && n.status === 'sent') to.set(`${places.TRANSIT}${n.id}`, n.to);
  const out = new Map();
  for (const l of db.stockLots || []) {
    if (l.void || l.voided || !(l.left > 1e-9)) continue;
    const dest = to.get(stock.placeOf(l));
    if (!dest) continue;
    const k = `${dest}\u0000${l.materialId}\u0000${stock.variantOf(l)}`;
    out.set(k, round3((out.get(k) || 0) + l.left));
  }
  return out;
}
const comingTo = (inc, placeId, materialId, variantId) => inc.get(`${placeId}\u0000${materialId}\u0000${variantId || ''}`) || 0;

// ---------- Refill suggestions (picture pl-5a) ----------
/**
 * Refill suggestions: each place under its minimum (what it has available plus what is already on the way to it), and
 * the places with spare (available − their own minimum, from what is on their shelf). Spare is transferred first, the
 * production place's need first, then the biggest; what no place can cover is to buy.
 * `rows`: the stock items (wh.itemRow with `perPlace` for every open place). Returns:
 *   { routes: [{ from, to, lines: [{ materialId, variantId, qty, need, toAvailable, toMin, fromAvailable, fromShelf,
 *     fromReserved, fromMin, spare }], pieces }],
 *     short: [{ materialId, variantId, placeId, qty, available, min }]  (no place has spare),
 *     byLine: Map(`materialId|variantId` → { transfers: [{ from, to, qty }], left: [{ placeId, qty }] }) }.
 * One place of ours: nothing.
 */
function refills(db, rows, { live = places.liveIds(db), production = places.production(db), inc = incoming(db) } = {}) {
  const routes = new Map();
  const short = [];
  const byLine = new Map();
  if (live.length < 2) return { routes: [], short, byLine };
  for (const r of rows) {
    if (r.archived) continue;
    for (const l of r.lines || []) {
      if (l.mode !== 'stock' || l.gone || l.unsplit || !l.perPlace) continue;
      const at = live.map((p) => {
        const x = l.perPlace[p] || { available: 0, shelf: 0, reserved: 0, min: null };
        const coming = comingTo(inc, p, r.id, l.id);
        return { p, x, avail: round3(x.available + coming), min: x.min };
      });
      const needs = at.filter((s) => s.min != null && s.avail < s.min).map((s) => ({ ...s, need: round3(s.min - s.avail) }))
        .sort((a, b) => (b.p === production) - (a.p === production) || b.need - a.need);
      if (!needs.length) continue;
      const spares = at.map((s) => ({ ...s, spare: round3(Math.min(s.x.available, s.avail - (s.min || 0))) })).filter((s) => s.spare > 1e-9)
        .sort((a, b) => b.spare - a.spare);
      const key = `${r.id}|${l.id}`;
      const mine = { transfers: [], left: [] };
      for (const n of needs) {
        let left = n.need;
        for (const s of spares) {
          if (left <= 1e-9) break;
          const q = round3(Math.min(left, s.spare));
          if (q <= 1e-9) continue;
          s.spare = round3(s.spare - q);
          left = round3(left - q);
          const rk = `${s.p}\u0000${n.p}`;
          if (!routes.has(rk)) routes.set(rk, { from: s.p, to: n.p, lines: [] });
          routes.get(rk).lines.push({ materialId: r.id, variantId: l.id, qty: q, need: n.need, toAvailable: n.x.available, toMin: n.min, fromAvailable: s.x.available, fromShelf: s.x.shelf, fromReserved: s.x.reserved, fromMin: s.min, spare: round3(s.avail - (s.min || 0)) });
          mine.transfers.push({ from: s.p, to: n.p, qty: q });
        }
        if (left > 1e-9) {
          short.push({ materialId: r.id, variantId: l.id, placeId: n.p, qty: left, available: n.x.available, min: n.min });
          mine.left.push({ placeId: n.p, qty: left });
        }
      }
      byLine.set(key, mine);
    }
  }
  const list = [...routes.values()].map((x) => ({ ...x, pieces: round3(x.lines.reduce((s, l) => s + l.qty, 0)) }));
  // (The production place's routes first, then the biggest.)
  list.sort((a, b) => (b.to === production) - (a.to === production) || b.pieces - a.pieces);
  return { routes: list, short, byLine };
}

module.exports = { hasMins, levelOf, minOf, minsOf, levelAt, fromForm, cleanSheet, applySheet, incoming, comingTo, refills };
