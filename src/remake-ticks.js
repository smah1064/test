'use strict';

/**
 * #337 card R2 (Management, 5 Dec 2026): «اعملها تاني» for a names list or a photo set. The customer ticks which names or
 * photos have the problem, Management ticks which to make again, and only those are sent, charged and checked.
 *
 *  - A names list: `rows`, the row indexes in the list's order (from 0; the screens show i + 1).
 *  - A photo set: `photos`, [{ n, copies }]: the photo's number and how many of its copies.
 *
 * Pure functions: the routes in src/app.js read the list and keep the data. The first note's `pieces` (a count per size and
 * colour line) are worked out from the ticks by the caller (rowsToPieces needs the product's size and colour words), so the
 * slip, the stock and the charge read one shape.
 */

/** Which ticks an item takes: 'names' (a names list of more than one row), 'photos' (a set of more than one print), or null. */
function kindOf(item, rowCount) {
  if (!item) return null;
  if (item.merge) return (Number(rowCount != null ? rowCount : item.merge.count) || 0) > 1 ? 'names' : null;
  if (item.kind === 'photoset' && Array.isArray(item.photos)) return item.photos.reduce((n, p) => n + (Number(p.copies) || 1), 0) > 1 ? 'photos' : null;
  return null;
}

/**
 * Ticked rows checked against the list: { rows } (each once, in the list's order) or { error }.
 * `within` (rows): the rows must come from it (a remake checked again). Refused: not a list, a row that is not a whole
 * number from 0 to count − 1, a row given twice, none.
 */
function cleanRows(raw, count, { within = null } = {}) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 1000) return { error: 'rows' };
  const seen = new Set();
  const only = within ? new Set(within.map(Number)) : null;
  for (const v of raw) {
    const i = Number(v);
    if (!Number.isInteger(i) || i < 0 || i >= count || seen.has(i) || (only && !only.has(i))) return { error: 'rows' };
    seen.add(i);
  }
  return { rows: [...seen].sort((a, b) => a - b) };
}

/**
 * Ticked photos checked against the set: { photos } ([{ n, copies }], in the set's order) or { error }.
 * `within` ([{ n, copies }]): from those photos, at most their copies. Refused: not a list, a photo not in the set or given
 * twice, copies not a whole number from 1 to the photo's copies, none.
 */
function cleanPhotos(item, raw, { within = null } = {}) {
  const set = Array.isArray(item && item.photos) ? item.photos : [];
  if (!Array.isArray(raw) || !raw.length || raw.length > set.length) return { error: 'photos' };
  const limit = new Map((within || set).map((p) => [Number(p.n), Number(p.copies) || 1]));
  const got = new Map();
  for (const p of raw) {
    const n = Number(p && p.n);
    const copies = p && p.copies == null ? 1 : Number(p && p.copies);
    if (!Number.isInteger(n) || !set.some((x) => Number(x.n) === n) || !limit.has(n) || got.has(n)) return { error: 'photos' };
    if (!Number.isInteger(copies) || copies < 1 || copies > limit.get(n)) return { error: 'photos' };
    got.set(n, copies);
  }
  return { photos: set.filter((x) => got.has(Number(x.n))).map((x) => ({ n: Number(x.n), copies: got.get(Number(x.n)) })) };
}

/** Are rows `a` all inside rows `b`? */
const rowsInside = (a, b) => { const s = new Set((b || []).map(Number)); return (a || []).every((i) => s.has(Number(i))); };
/** Are photos `a` all inside photos `b`, each with no more copies? */
function photosInside(a, b) {
  const lim = new Map((b || []).map((p) => [Number(p.n), Number(p.copies) || 1]));
  return (a || []).every((p) => lim.has(Number(p.n)) && (Number(p.copies) || 1) <= lim.get(Number(p.n)));
}
/** Every row of the list ticked? */
const allRows = (rows, count) => (rows || []).length === count;
/** Every photo ticked with all its copies? */
function allPhotos(item, photos) {
  const got = new Map((photos || []).map((p) => [Number(p.n), Number(p.copies) || 1]));
  return (item.photos || []).every((p) => got.get(Number(p.n)) === (Number(p.copies) || 1));
}
/** Copies in a photo pick. */
const photoCopies = (photos) => (photos || []).reduce((n, p) => n + (Number(p.copies) || 1), 0);
/** The set cut to the ticked photos, each with its ticked copies (for the send, the charge and the ZIP). */
function cutPhotos(item, photos) {
  const got = new Map((photos || []).map((p) => [Number(p.n), Number(p.copies) || 1]));
  return (item.photos || []).filter((p) => got.has(Number(p.n))).map((p) => ({ ...p, copies: got.get(Number(p.n)) }));
}
/** Rows with the name each had when ticked: [{ i, name }] (the list's names are kept as they read that day). */
const rowsWithNames = (rows, listRows) => (rows || []).map((i) => ({ i, name: ((listRows || [])[i] || {}).name || '' }));

module.exports = { kindOf, cleanRows, cleanPhotos, rowsInside, photosInside, allRows, allPhotos, photoCopies, cutPhotos, rowsWithNames };
