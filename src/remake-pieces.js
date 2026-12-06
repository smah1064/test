'use strict';

/**
 * #337 (Management, 5 Dec 2026, from QA #330): «اعملها تاني» by piece. The customer says how many pieces have the problem,
 * Management says which to make again, and only those are sent, charged and checked.
 *
 * A pick is a list of the item's lines and how many of each: [{ key, qty }]. `key` is the line's place in the item's
 * quantities (`plans.linesOf`: 0 for an item without lines); `qty` counts the line's own unit (pieces, or whole packs for a
 * pack line). Names lists and photo sets take no pick (the whole item, as before, until card R2's note); neither does an
 * item of one piece or one pack.
 *
 * Pure functions: the routes in src/app.js keep the data.
 */
const { linesOf } = require('./plans');

/** The item's lines: { key, qty, color, size, pack } (pack: copies in one pack, for a pack line; else null). */
function lines(item) {
  const copies = item && (Number(item.copies) || 1);
  return linesOf(item || {}, copies).map((l) => ({ key: l.key, qty: l.qty, color: l.color || null, size: l.size || null, pack: l.size && l.size.pack && Number(l.size.copies) > 0 ? Number(l.size.copies) : null }));
}
/** How many units (pieces, or packs) the item holds. */
const units = (item) => lines(item).reduce((n, l) => n + l.qty, 0);
/** Does this item take a pick? More than one piece or pack, and not a names list, a photo set or a book. */
function takesPieces(item) {
  if (!item || item.merge || item.kind === 'photoset' || item.kind === 'book' || item.kind === 'gangsheet') return false;
  return units(item) > 1;
}

/**
 * A pick checked against the item: { pieces } (each line once, in the item's order, qty > 0) or { error }.
 * `within` (a pick): the limits when the pieces must come from it (a remake checked again), else each line's own count.
 * Refused: not a list, a key that is no line, a qty that is not a whole number from 1 to the limit, nothing chosen.
 */
function clean(item, raw, { within = null } = {}) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 200) return { error: 'pieces' };
  const all = lines(item);
  const limit = new Map((within || all).map((l) => [Number(l.key), Number(l.qty)]));
  const got = new Map();
  for (const p of raw) {
    const key = p && Number(p.key);
    const qty = p && Number(p.qty);
    if (!Number.isInteger(key) || !all.some((l) => l.key === key) || !limit.has(key)) return { error: 'pieces' };
    if (!Number.isInteger(qty) || qty < 0) return { error: 'pieces' };
    if (!qty) continue;
    const sum = (got.get(key) || 0) + qty;
    if (sum > limit.get(key)) return { error: 'pieces' };
    got.set(key, sum);
  }
  if (!got.size) return { error: 'pieces' };
  return { pieces: all.filter((l) => got.has(l.key)).map((l) => ({ key: l.key, qty: got.get(l.key) })) };
}

/** Units in a pick. */
const count = (pieces) => (pieces || []).reduce((n, p) => n + (Number(p.qty) || 0), 0);
/** Is pick `a` all inside pick `b` (each line at most b's count)? */
function inside(a, b) {
  const lim = new Map((b || []).map((p) => [Number(p.key), Number(p.qty)]));
  return (a || []).every((p) => lim.has(Number(p.key)) && Number(p.qty) <= lim.get(Number(p.key)));
}
/** Does the pick cover the whole item (every line at its full count)? */
function whole(item, pieces) {
  const got = new Map((pieces || []).map((p) => [Number(p.key), Number(p.qty)]));
  return lines(item).every((l) => got.get(l.key) === l.qty);
}

/**
 * A pick with each line's words, for every screen (no screen looks a line up again): [{ key, qty, of, color, size, pack }]
 * (`of`: the line's ordered count; `color` { id, name, hex } or null; `size` { id, label } or null; `pack` copies or null).
 */
function view(item, pieces) {
  if (!Array.isArray(pieces) || !pieces.length) return null;
  const all = new Map(lines(item).map((l) => [l.key, l]));
  return pieces.filter((p) => all.has(Number(p.key))).map((p) => {
    const l = all.get(Number(p.key));
    return {
      key: l.key, qty: Number(p.qty), of: l.qty,
      color: l.color ? { id: l.color.id, name: l.color.name, ...(l.color.hex ? { hex: l.color.hex } : {}) } : null,
      size: l.size ? { id: l.size.id, label: l.size.label } : null,
      pack: l.pack,
    };
  });
}

/** The item's quantity lines cut to a pick (for the send, the charge and the warehouse), as a plan's part is. */
function cutLines(item, pieces) {
  if (!Array.isArray(item && item.quantities) || !item.quantities.length) return null;
  const got = new Map((pieces || []).map((p) => [Number(p.key), Number(p.qty)]));
  return item.quantities.map((l, key) => (got.has(key) ? { ...l, qty: got.get(key) } : null)).filter(Boolean);
}

/** The item cut to a pick: its lines cut (an item with lines), or its copies (one line of several: 5 mugs → 2). */
function cutItem(item, pieces) {
  if (!item || !Array.isArray(pieces) || !pieces.length) return item;
  const lines = cutLines(item, pieces);
  if (lines) return { ...item, quantities: lines };
  return { ...item, copies: count(pieces) };
}

module.exports = { lines, units, takesPieces, clean, count, inside, whole, view, cutLines, cutItem };
