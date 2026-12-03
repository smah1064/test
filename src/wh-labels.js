'use strict';

/**
 * «المخزن» stage 5: QR labels and scanning (Management's decision 18, 2 Dec 2026, #202; plan §3.7;
 * docs/warehouse/decisions.md W-54, W-55; how it works: docs/warehouse/how-it-works.md §5).
 *
 *  - A label (on a shelf or a box): the stock item's name, the size × colour, its code, and a QR holding
 *    `WH1:<stock item>:<size × colour>` (each part URI-encoded): short, so it scans from a small sticker, and read only by
 *    the warehouse's own screens (their camera), which know the item and the line from it.
 *  - A scan (or a code or a name typed in the search box) is looked up: a label's QR gives its line; a product code
 *    (`1001-02-03`) gives every stock item's line with that code (a blank and a ready-made piece may share one, each
 *    told apart by its design: #230); else every word typed matches the name or the stock item's code (in part), the
 *    line's colour or size (in either language), or the start of its product code («1001-05»: the red T-shirt): #231.
 */
const stock = require('./stock');
const wh = require('./warehouse');

const PREFIX = 'WH1:';
/** What a label's QR holds for a stock item's line. */
const qrText = (materialId, variantId) => `${PREFIX}${encodeURIComponent(materialId)}:${encodeURIComponent(variantId || '')}`;
/** A label's QR read back: { materialId, variantId } or null. */
function readQr(text) {
  const s = String(text || '').trim();
  if (!s.startsWith(PREFIX)) return null;
  const [a, b = '', more] = s.slice(PREFIX.length).split(':');
  if (more !== undefined || !a) return null;
  try { return { materialId: decodeURIComponent(a), variantId: decodeURIComponent(b) }; } catch (e) { return null; }
}
/** Arabic and English as one searches: no diacritics or tatweel, one alif, ya and ta marbuta, Arabic digits as English. */
const fold = (s) => String(s || '').toLowerCase()
  .replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\s+/g, ' ').trim();

/** #230: a ready-made piece's design in words ({ en, ar } from `designOf (id)`), or null. */
const designName = (db, m, designOf) => (designOf && m.designId && wh.kindOf(db, m) === 'ready' ? designOf(m.designId) || null : null);
/**
 * A stock item's line as a label shows it: { materialId, variantId, name, design? (a ready-made piece's: #230), line
 * (colour and size), code, unit, kind, qr }.
 */
function labelOf(db, m, g, lang = 'ar', designOf = null, placeId = stock.MAIN) {
  const part = [g.color && (g.color[lang] || g.color.en), g.size && (g.size[lang] || g.size.en)].filter(Boolean).join(' ');
  const d = designName(db, m, designOf);
  // (The product's code for a size × colour, else the item's own; where it sits, when said: W-68. Phase 2, stage 5: the
  // shelf of the place it is printed for; the rest of the label is the same in every place.)
  const location = wh.locationOf(m, placeId);
  return { materialId: m.id, variantId: g.id, name: m.name, ...(d ? { design: d[lang] || d.en || d.ar } : {}), line: part, code: g.code || m.code || '', ...(location ? { location } : {}), unit: m.unit || 'piece', kind: wh.kindOf(db, m), qr: qrText(m.id, g.id) };
}
/** The lines of a stock item (not gone from its product, not «الورشة بتوفّره» unless it holds something). */
function linesFor(db, m, productOf) {
  return wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).filter((g) => !g.gone && !(stock.modeOfVariant(m, g.id) === 'house' && Math.abs(stock.stockOf(db, m.id, { variantId: stock.byVariant(m) ? g.id : undefined, placeId: stock.MAIN }).qty) <= 1e-9));
}
/**
 * Labels to print: { materialIds?: [...], variantIds?: [...] (only those lines), noteId? (a receipt or count note's
 * lines), copies? (each label that many times, 1 to 50; a receipt note's lines: as many as pieces arrived, up to 50) }.
 * Returns { labels } or { error }.
 */
function labelsFor(db, productOf, { materialIds = [], variantIds = null, noteId = null, copies = 1, lang = 'ar', designOf = null, placeId = stock.MAIN } = {}) {
  const n = Math.min(50, Math.max(1, Math.floor(Number(copies) || 1)));
  const MAX = 500;
  const out = [];
  // (Each stock item's lines worked out once; nothing more once the sheet is full. Review, 2 Dec.)
  const known = new Map();
  const linesOf = (m) => {
    if (!known.has(m.id)) known.set(m.id, linesFor(db, m, productOf));
    return known.get(m.id);
  };
  const push = (m, vid, times) => {
    const g = linesOf(m).find((x) => x.id === vid);
    if (!g) return;
    const l = labelOf(db, m, g, lang, designOf, placeId);
    for (let i = 0; i < times && out.length < MAX; i += 1) out.push(l);
  };
  if (noteId) {
    const note = (db.stockNotes || []).find((x) => x.id === noteId);
    if (!note) return { error: 'whNoteGone' };
    for (const l of note.lines || []) {
      if (out.length >= MAX) break;
      const m = stock.materialOf(db, l.materialId);
      if (m) push(m, typeof l.variantId === 'string' ? l.variantId : '', note.type === 'receipt' ? Math.min(50, Math.max(1, Math.ceil(Number(l.qty) || 1))) : n);
    }
    return { labels: out };
  }
  if (!Array.isArray(materialIds) || !materialIds.length) return { error: 'whLabelsEmpty' };
  const items = [];
  for (const id of materialIds.slice(0, 200)) {
    const m = stock.materialOf(db, String(id));
    if (!m) return { error: 'materialGone' };
    items.push(m);
  }
  for (const m of items) {
    if (out.length >= MAX) break;
    for (const g of linesOf(m)) if (!variantIds || variantIds.includes(g.id)) push(m, g.id, n);
  }
  return { labels: out };
}
/** The rows a search shows at most (the answer says how many there were: #231). */
const MAX_FOUND = 20;
/**
 * #231: does one word typed match a stock item's line? The item's name or own code (in part; a word of one letter, a
 * whole word of the name), the start of the line's product code («1001-05»), its colour (the start of a word of it, in
 * either language: «أحمر», "red", "green") or its size (the whole size: "xl" is not 2XL), or a ready-made piece's design.
 * Returns 'code' (by the product code), 'name' (anything else), or ''.
 */
function wordIn(w, it, g) {
  if (w.length < 2) {
    if (it.words.includes(w) || it.code === w) return 'name';
  } else {
    if (it.name.includes(w) || (it.code && it.code.includes(w)) || it.design.includes(w)) return 'name';
    if (g.code && fold(g.code).startsWith(w)) return 'code';
    const colour = g.color ? [g.color.en, g.color.ar, g.colorId].flatMap((x) => fold(x).split(' ')).filter(Boolean) : [];
    if (colour.some((x) => x.startsWith(w))) return 'name';
  }
  const size = g.size ? [g.size.en, g.size.ar, g.sizeId].map(fold).filter(Boolean) : [];
  return size.includes(w) ? 'name' : '';
}
/**
 * A scan or a search: { matches: [{ materialId, variantId, name, design?, line, code, how: 'qr'|'code'|'name' }] (up to
 * 20), total (how many matched: more than 20 when the list was cut, #231) }. Archived stock items are left out unless
 * the label names one. `designOf (id)`: a ready-made piece's design in words ({ en, ar }), shown with it (#230).
 */
function search(db, productOf, text, lang = 'ar', { designOf = null, placeId = stock.MAIN } = {}) {
  const q = readQr(text);
  if (q) {
    const m = stock.materialOf(db, q.materialId);
    const g = m ? wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).find((x) => x.id === q.variantId) : null;
    return g ? { matches: [{ ...labelOf(db, m, g, lang, designOf, placeId), how: 'qr' }], total: 1 } : { matches: [], total: 0 };
  }
  const s = fold(text);
  if (s.length < 2) return { matches: [], total: 0 };
  const words = s.split(' ');
  const byCode = [];
  const byWords = [];
  for (const m of db.materials || []) {
    if (m.archived) continue;
    const lines = linesFor(db, m, productOf);
    const d = designName(db, m, designOf);
    const name = fold(m.name);
    const it = { name, words: name.split(' '), code: fold(m.code), design: d ? fold(`${d.en} ${d.ar}`) : '' };
    // (The whole text in the name or the item's code, as before: every line of it.)
    const whole = name.includes(s) || Boolean(it.code && it.code.includes(s));
    for (const g of lines) {
      // (A whole product code: that line of every stock item, a blank and its ready-made pieces alike.)
      if (g.code && fold(g.code) === s) byCode.push({ m, g, how: 'code' });
      if (whole) { byWords.push({ m, g, how: 'name' }); continue; }
      const hows = words.map((w) => wordIn(w, it, g));
      if (hows.every(Boolean)) byWords.push({ m, g, how: hows.includes('code') ? 'code' : 'name' });
    }
  }
  const found = byCode.length ? byCode : byWords;
  return { matches: found.slice(0, MAX_FOUND).map((x) => ({ ...labelOf(db, x.m, x.g, lang, designOf, placeId), how: x.how })), total: found.length };
}
/** A scan or a search, its rows alone (up to 20): search (…).matches. */
function lookup(db, productOf, text, lang = 'ar', opts = {}) {
  return search(db, productOf, text, lang, opts).matches;
}

module.exports = { PREFIX, MAX_FOUND, qrText, readQr, fold, labelsFor, search, lookup };
