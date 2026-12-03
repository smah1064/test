'use strict';

/**
 * «المخزن», phase 2, stage 2: transfers between our places «التحويلات» (Management, 3 Dec 2026: W-85; the pictures'
 * proposals approved, W-90 points 8, 9 and 11; docs/warehouse/places-plan.md §1 answer 4).
 *
 *  - Sent «تحويل» (TR-…): from one of our places to another, each line a size × colour. The pieces move from the sending
 *    place to the transfer's own place `t-<id>` («في الطريق»): still ours, in 1300 at their cost, never in the books (a
 *    transfer, W-27). Only what the sending place holds, and not the pieces waste waiting for Management holds (#222).
 *    Pieces reserved for paid orders (at the sending place) go only when the sender says so: asked first, never
 *    blocked (W-90 point 8).
 *  - Received: the receiving place counts every line: good / damaged / missing (missing worked out by the screen; here
 *    the three must add up to what was sent). Good: onto the receiving place's shelf. Damaged and missing: the gap, left
 *    «في الطريق» for Management (status 'waiting'), still counted in 1300.
 *  - Management's decision on a gap: one, our waste (Dr 5400 / Cr 1300, at the pieces' cost, first in first out). There
 *    is no one else to charge (W-90 point 9).
 *  - Cancelled: a transfer sent by mistake, before it is received: its pieces back at the sending place.
 *
 * Statuses: 'sent' (on the way) → 'received' (no gap), or 'waiting' (a gap for Management) → 'received' once decided;
 * 'cancelled'. Pure functions on the shop's data (`db`); the routes (src/warehouse-routes.js) run them in store.mutate.
 */
const stock = require('./stock');
const wh = require('./warehouse');
const places = require('./wh-places');
const whHouse = require('./wh-house');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** What the receiving place counts, per line. */
const COUNT_KINDS = ['good', 'damaged', 'missing'];
/** A transfer's own place while it is on the way: `t-<its id>`. */
const transitOf = (noteId) => `${places.TRANSIT}${noteId}`;
/** The size × colour to move: the line's, for an item kept that way. */
const slotVariant = (m, variantId) => (m && stock.byVariant(m) ? variantId : undefined);
const keyOf = whHouse.keyOf;

// ---------- Reading ----------
const noteOf = (db, id) => (db.stockNotes || []).find((n) => n.id === id && n.type === 'transfer') || null;
const all = (db) => (db.stockNotes || []).filter((n) => n.type === 'transfer');
/** On the way: sent, not counted yet. */
const onTheWay = (db) => all(db).filter((n) => n.status === 'sent');
/** Counted with a gap: waiting for Management's decision. */
const waitingGaps = (db) => all(db).filter((n) => n.status === 'waiting');
/** A transfer touches one of `ids` (sent from it, or going to it). */
const touches = (n, ids) => ids.includes(n.from) || ids.includes(n.to);
/** What a transfer still has on the way (its place `t-…`), per line. */
function leftOnTheWay(db, n) {
  return (n.lines || []).map((l) => {
    const m = stock.materialOf(db, l.materialId);
    const left = round3(stock.lotsOf(db, l.materialId, { variantId: slotVariant(m, l.variantId), placeId: transitOf(n.id) }).reduce((s, x) => s + x.left, 0));
    return { materialId: l.materialId, variantId: l.variantId, left };
  });
}

// ---------- Sending ----------
/**
 * A transfer as sent: { from, to, lines: [{ materialId, variantId, qty }], note?, reservedOk? }. `reserved`: Map(line key
 * → qty) held for paid orders at the sending place (whOut.reservedAt; stage 3: an order is reserved at the production
 * place of the day it was paid, W-90 point 2). `productOf`: to name a line in a refusal.
 * Returns { from, to, lines, note } or { error, status?, params }.
 */
function cleanSend(db, body, { reserved = new Map(), productOf = null } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const live = places.liveIds(db);
  const from = typeof b.from === 'string' ? b.from : '';
  const to = typeof b.to === 'string' ? b.to : '';
  if (!live.includes(from) || !live.includes(to)) return { error: 'whPlaceUnknown', status: 404 };
  if (from === to) return { error: 'whTrSamePlace' };
  const r = whHouse.cleanLines(db, b.lines, { productOf: productOf || (() => null) });
  if (r.error) return r.error === 'whHandoverEmpty' ? { error: 'whTrEmpty' } : r;
  const name = (pid) => ({ en: places.nameOf(db, pid, 'en'), ar: places.nameOf(db, pid, 'ar') });
  // (Stage 3: the waste waiting for Management at the sending place.)
  const held = whHouse.wasteHeld(db, from);
  const asked = [];
  for (const l of r.lines) {
    const m = stock.materialOf(db, l.materialId);
    const have = round3(stock.lotsOf(db, m.id, { variantId: slotVariant(m, l.variantId), placeId: from }).reduce((s, x) => s + x.left, 0));
    const label = whHouse.lineLabel(db, m, l.variantId, productOf);
    // (Waste waiting for Management holds its pieces where it was reported.)
    const h = held.get(keyOf(m.id, l.variantId));
    if (h && h.qty > 1e-9 && l.qty > round3(have - h.qty) + 1e-9) return { error: 'whWasteHeld', params: { name: label, free: Math.max(0, round3(have - h.qty)), held: h.qty, nos: h.nos.join(', ') } };
    if (l.qty > have + 1e-9) return { error: 'whTrNotThere', params: { name: label, place: name(from), have: Math.max(0, have) } };
    // (Pieces reserved for paid orders at the sending place: asked first, W-90 point 8.)
    const res = reserved.get(keyOf(m.id, l.variantId)) || 0;
    const free = round3(have - res);
    if (res > 1e-9 && l.qty > free + 1e-9) asked.push({ materialId: m.id, variantId: l.variantId, name: label, qty: l.qty, free: Math.max(0, free), reserved: round3(Math.min(res, l.qty - Math.max(0, free))) });
  }
  if (asked.length && b.reservedOk !== true) {
    const pieces = round3(asked.reduce((s, x) => s + x.reserved, 0));
    return { error: 'whTrReserved', status: 409, params: { name: asked[0].name, n: pieces }, extra: { reserved: asked } };
  }
  return { from, to, lines: r.lines, note: text(b.note, 300), ...(asked.length ? { reservedSent: asked.map(({ materialId, variantId, reserved: q }) => ({ materialId, variantId, qty: q })) } : {}) };
}
/** A transfer, applied: each line from the sending place to the transfer's own place («في الطريق»). Returns the note (TR-…). */
function applySend(db, { from, to, lines, note = '', reservedSent = null, date, at, by = null, newId }) {
  const noteId = newId();
  const way = transitOf(noteId);
  const rows = lines.map((l) => {
    const m = stock.materialOf(db, l.materialId);
    const vid = slotVariant(m, l.variantId);
    const mv = stock.transfer(db, { materialId: l.materialId, qty: l.qty, from: { variantId: vid, placeId: from }, to: { variantId: vid, placeId: way }, date, at, id: newId(), by, noteId });
    return { materialId: l.materialId, variantId: l.variantId, qty: l.qty, value: mv.value, moveId: mv.id };
  });
  return wh.addNote(db, {
    id: noteId, type: 'transfer', from, to, lines: rows, value: round2(rows.reduce((s, x) => s + x.value, 0)),
    pieces: round3(rows.reduce((s, x) => s + x.qty, 0)), date, at, status: 'sent', ...(by ? { by } : {}), ...(note ? { note } : {}),
    // (The sender said yes to sending pieces reserved for paid orders: kept on the note, W-90 point 8.)
    ...(reservedSent && reservedSent.length ? { reservedSent } : {}),
  });
}
/** A transfer sent by mistake, before it is counted: its pieces back at the sending place. Returns the note, or { error }. */
function cancel(db, n, { date, at, by = null, newId }) {
  if (n.status === 'cancelled') return { error: 'whTrCancelled' };
  if (n.status !== 'sent') return { error: 'whTrReceived', params: { no: n.no } };
  const way = transitOf(n.id);
  for (const l of n.lines) {
    const m = stock.materialOf(db, l.materialId);
    const vid = slotVariant(m, l.variantId);
    stock.transfer(db, { materialId: l.materialId, qty: l.qty, from: { variantId: vid, placeId: way }, to: { variantId: vid, placeId: n.from }, date, at, id: newId(), by, noteId: n.id });
  }
  Object.assign(n, { status: 'cancelled', cancelled: { at, date, ...(by ? { by } : {}) } });
  return n;
}

// ---------- Receiving ----------
/**
 * What the receiving place counted: { lines: [{ materialId, variantId, good, damaged, missing? }], note? }: every line of
 * the transfer once; `missing` left out is what is left (sent − good − damaged); the three add up to what was sent.
 * Returns { lines, note } or { error, status?, params }.
 */
function cleanReceive(db, n, body, { productOf = null } = {}) {
  if (n.status === 'cancelled') return { error: 'whTrCancelled', status: 409 };
  if (n.status !== 'sent') return { error: 'whTrReceived', status: 409, params: { no: n.no } };
  const b = body && typeof body === 'object' ? body : {};
  if (!Array.isArray(b.lines) || b.lines.length !== n.lines.length) return { error: 'whTrCountAll' };
  const lines = [];
  for (const l of n.lines) {
    const x = b.lines.find((y) => y && y.materialId === l.materialId && (typeof y.variantId === 'string' ? y.variantId : '') === l.variantId);
    if (!x) return { error: 'whTrCountAll' };
    const m = stock.materialOf(db, l.materialId);
    const row = { materialId: l.materialId, variantId: l.variantId, sent: l.qty };
    for (const k of ['good', 'damaged']) {
      if (x[k] == null || x[k] === '') { row[k] = 0; continue; }
      const q = whHouse.qtyFor(m, x[k], { min: 0 });
      if (q.error) return q;
      row[k] = q.qty;
    }
    if (x.missing == null || x.missing === '') row.missing = round3(l.qty - row.good - row.damaged);
    else {
      const q = whHouse.qtyFor(m, x.missing, { min: 0 });
      if (q.error) return q;
      row.missing = q.qty;
    }
    if (row.missing < -1e-9 || Math.abs(row.good + row.damaged + row.missing - l.qty) > 1e-9) return { error: 'whTrCountSum', params: { name: whHouse.lineLabel(db, m, l.variantId, productOf), sent: l.qty } };
    lines.push(row);
  }
  return { lines, note: text(b.note, 300) };
}
/**
 * The count, applied. Good: onto the receiving place's shelf. Damaged and missing: left «في الطريق» with what they are
 * worth now, for Management (status 'waiting'). Returns the note.
 */
function applyReceive(db, n, { lines, note = '', date, at, by = null, newId }) {
  const way = transitOf(n.id);
  const gap = [];
  for (const l of lines) {
    const m = stock.materialOf(db, l.materialId);
    const vid = slotVariant(m, l.variantId);
    if (l.good > 1e-9) l.moveId = stock.transfer(db, { materialId: l.materialId, qty: l.good, from: { variantId: vid, placeId: way }, to: { variantId: vid, placeId: n.to }, date, at, id: newId(), by, noteId: n.id }).id;
    const lost = round3(l.damaged + l.missing);
    if (lost > 1e-9) gap.push({ materialId: l.materialId, variantId: l.variantId, damaged: l.damaged, missing: l.missing, cost: whHouse.costAt(db, l.materialId, { variantId: vid, placeId: way }, lost) });
  }
  n.received = { date, at, ...(by ? { by } : {}), lines, ...(note ? { note } : {}) };
  if (gap.length) {
    n.status = 'waiting';
    n.gap = { lines: gap, pieces: round3(gap.reduce((s, g) => s + g.damaged + g.missing, 0)), cost: round2(gap.reduce((s, g) => s + g.cost, 0)) };
  } else n.status = 'received';
  return n;
}

// ---------- Management's decision on a gap ----------
/** The gap, our waste (a 'waste' move from the transfer's place: Dr 5400 / Cr 1300 at the pieces' cost). Returns the note. */
function decide(db, n, { date, at, by = null, newId }) {
  if (n.status !== 'waiting' || !n.gap) return { error: 'whGapDecided' };
  const way = transitOf(n.id);
  const rows = n.gap.lines.map((g) => {
    const m = stock.materialOf(db, g.materialId);
    const lost = round3(g.damaged + g.missing);
    const mv = stock.consume(db, { materialId: g.materialId, qty: lost, kind: 'waste', date, at, id: newId(), note: n.no, by, variantId: slotVariant(m, g.variantId), placeId: way });
    mv.noteId = n.id;
    return { materialId: g.materialId, variantId: g.variantId, wasted: lost, wastedCost: mv.cost, wastedMoveId: mv.id };
  });
  n.status = 'received';
  n.decision = { date, at, ...(by ? { by } : {}), lines: rows, wastedCost: round2(rows.reduce((s, r) => s + r.wastedCost, 0)) };
  return n;
}

module.exports = { COUNT_KINDS, transitOf, noteOf, all, onTheWay, waitingGaps, touches, leftOnTheWay, cleanSend, applySend, cancel, cleanReceive, applyReceive, decide };
