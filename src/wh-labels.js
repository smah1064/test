'use strict';

/**
 * «المخزن» stage 5: QR labels and scanning (Management's decision 18, 2 Dec 2026, #202; plan §3.7;
 * docs/warehouse/decisions.md W-54, W-55; how it works: docs/warehouse/how-it-works.md §5).
 *
 *  - A label (on a shelf or a box): the stock item's name, the size × colour, its code, and a QR holding
 *    `WH1:<stock item>:<size × colour>` (each part URI-encoded): short, so it scans from a small sticker, and read only by
 *    the warehouse's own screens (their camera), which know the item and the line from it.
 *  - A scan (or a code or a name typed in the search box) is looked up: a label's QR gives its line; a product code
 *    (`1001-02-03`) gives every stock item's line with that code (a blank and a ready-made piece may share one); else
 *    the name or the stock item's code, in part.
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

/** A stock item's line as a label shows it: { materialId, variantId, name, line (colour and size), code, unit, kind, qr }. */
function labelOf(db, m, g, lang = 'ar') {
  const part = [g.color && (g.color[lang] || g.color.en), g.size && (g.size[lang] || g.size.en)].filter(Boolean).join(' ');
  // (The product's code for a size × colour, else the item's own; where it sits, when said: W-68.)
  return { materialId: m.id, variantId: g.id, name: m.name, line: part, code: g.code || m.code || '', ...(m.location ? { location: m.location } : {}), unit: m.unit || 'piece', kind: wh.kindOf(db, m), qr: qrText(m.id, g.id) };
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
function labelsFor(db, productOf, { materialIds = [], variantIds = null, noteId = null, copies = 1, lang = 'ar' } = {}) {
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
    const l = labelOf(db, m, g, lang);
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
/**
 * A scan or a search: [{ materialId, variantId, name, line, code, how: 'qr'|'code'|'name' }] (up to 20). Archived stock
 * items are left out unless the label names one.
 */
function lookup(db, productOf, text, lang = 'ar') {
  const q = readQr(text);
  if (q) {
    const m = stock.materialOf(db, q.materialId);
    if (!m) return [];
    const g = wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).find((x) => x.id === q.variantId);
    return g ? [{ ...labelOf(db, m, g, lang), how: 'qr' }] : [];
  }
  const s = fold(text);
  if (s.length < 2) return [];
  const byCode = [];
  const byName = [];
  for (const m of db.materials || []) {
    if (m.archived) continue;
    const lines = linesFor(db, m, productOf);
    for (const g of lines) if (g.code && fold(g.code) === s) byCode.push({ ...labelOf(db, m, g, lang), how: 'code' });
    if (fold(m.name).includes(s) || (m.code && fold(m.code).includes(s))) {
      for (const g of lines) byName.push({ ...labelOf(db, m, g, lang), how: 'name' });
    }
  }
  return (byCode.length ? byCode : byName).slice(0, 20);
}

module.exports = { PREFIX, qrText, readQr, fold, labelsFor, lookup };
