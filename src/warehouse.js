'use strict';

/**
 * «المخزن» The warehouse (Management's decisions of 2 Dec 2026, #202; the plan: docs/warehouse/README.md; how it works:
 * docs/warehouse/how-it-works.md; the decisions, W-1 to W-22: docs/warehouse/decisions.md).
 *
 * Pure functions on the shop's data (`db`): src/warehouse-routes.js runs them inside store.mutate. The stock itself
 * (lots, first in first out, owed pieces, counts, transfers) stays in src/stock.js; this file adds what the warehouse
 * knows about it:
 *
 *  - A stock item («صنف») is a material (db.materials[]) with a `kind` (blank «خامة سادة» / production supply
 *    «مستلزمات إنتاج» / packaging «تغليف», W-1; src/material-kinds.js; the owner's rule of 3 Dec 2026, W-95: no ready-made
 *    pieces kept in stock, an item saved as one reads as a blank until it is sorted again), a `mode` (we stock it / bought per order / the workshop brings it, W-5), and, for a blank linked to a product
 *    (`productId`), its sizes × colours (`variants`, W-6): the product's colours × sizes, each with its product code
 *    (src/sku.js) and, when Management set them, its own mode and warning level. Old materials read as one line ('')
 *    in our warehouse with the mode 'stock': nothing about them changes until they are linked and counted.
 *  - Places (W-2): our warehouse ('main') and every printer or workshop that holds our goods (its party id, 'h-…').
 *  - Notes (W-7, W-8: every move has a number, a name, a time and a reason): db.stockNotes, numbered per type
 *    (IN-0001, OUT-0001…; the counters in db.stockNoteNos are never reset, so a number is never given twice).
 *  - The first count (W-17): every size × colour starts from what is really there; see opening().
 */
const stock = require('./stock');
const places = require('./wh-places');
const mins = require('./wh-minimums');
const skus = require('./sku');
// (W-95, the owner's rule and correction of 3 Dec 2026: the kinds anyone adds or sorts an item into: blank, production
// supplies, packaging. 'ready' («منتج جاهز (مرتجع)») only comes from a customer's return Management kept (`returned`):
// nobody makes or buys one by hand; an item saved as 'ready' before that reads as a blank until it is sorted again.)
const READY = 'ready';
const KINDS = require('./material-kinds').KINDS.filter((k) => k !== READY);
/** A ready-made piece a customer returned and Management kept (W-95). */
const isReturned = (m) => Boolean(m && m.kind === READY && m.returned);

const MODES = ['stock', 'perOrder', 'house'];
/** Note types and their number prefixes (plan §3.3). */
const NOTE_PREFIX = { receipt: 'IN', issue: 'OUT', bulk: 'BLK', handover: 'WS', back: 'WR', return: 'RT', waste: 'WST', count: 'CNT', transfer: 'TR' };
/** The warehouse's own fields on a material: kept when Finance's older screen saves the material (it doesn't send them). */
const KEEP_FIELDS = ['kind', 'productId', 'designId', 'mode', 'variants', 'code', 'location', 'returned',
  // (Phase 2, stage 4: each place's minimum, and whether the company-wide level was typed by hand: src/wh-minimums.js.)
  'minAt', 'lowHand',
  // (Stage 5: where it sits at each of our places other than `main`, whose shelf stays `location`.)
  'locationAt'];
const MAIN = stock.MAIN;
/** Stage 2: the place a supplier's billed pieces wait at until counted in («في الطريق»): 'w-' + its party id (src/wh-receive.js). */
const WAY = 'w-';
const isWay = (placeId) => typeof placeId === 'string' && placeId.startsWith(WAY);

const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const name2 = (v) => (v && typeof v === 'object' ? { en: String(v.en || v.ar || ''), ar: String(v.ar || v.en || '') } : { en: String(v || ''), ar: String(v || '') });

/** The warehouse fields of a material (to keep them across a save that doesn't send them). */
const keepOf = (m) => Object.fromEntries(KEEP_FIELDS.filter((k) => m && m[k] !== undefined).map((k) => [k, m[k]]));

/**
 * A stock item's kind. W-95 (the owner's rule, 3 Dec 2026, #202: blanks and production supplies are two things, no
 * guessing): every item is saved with its kind. An item saved before that has none: it reads as a blank when a product's
 * recipe uses it, else a production supply, so nothing breaks, but the guess is never saved and the item is flagged
 * (`kindGuessed`) and listed once on the items screen to be sorted by a person («صنّف الأصناف دي», unsorted()).
 */
const kindGuessed = (m) => !(m && (KINDS.includes(m.kind) || isReturned(m)));
/** Is a stock item a line of a product's recipe (per piece; a line per printed side is never used, #240)? */
const inRecipe = (db, id) => Object.values(db.recipes || {}).some((r) => Array.isArray(r) && r.some((x) => x && x.materialId === id && x.per !== 'side'));
function kindOf(db, m) {
  if (!kindGuessed(m)) return m.kind;
  // (A ready-made piece saved before, not from a return: a piece, so a blank, until it is sorted again.)
  if (m && m.kind === READY) return 'blank';
  return inRecipe(db, m && m.id) ? 'blank' : 'supply';
}
/** W-95: the products whose recipe takes a stock item (to refuse making it anything but a blank): [productId]. */
const recipesUsing = (db, id) => Object.entries(db.recipes || {}).filter(([, r]) => Array.isArray(r) && r.some((x) => x && x.materialId === id && x.per !== 'side')).map(([pid]) => pid);
/**
 * W-95: what is wrong with a stock item being saved as `kind` (null when nothing): only a blank or a ready-made piece is
 * a product's sizes × colours ('whItemProduct'), and a product's recipe takes blanks only, so an item a recipe takes
 * stays a blank until it is taken out of the recipe ('whKindInRecipe', { products: [productId] }).
 */
function kindProblem(db, m, kind) {
  if (!KINDS.includes(kind) || isReturned(m)) return { error: 'whItemKind' };
  if (m && m.productId && kind !== 'blank') return { error: 'whItemProduct' };
  const used = m && m.id && kind !== 'blank' ? recipesUsing(db, m.id) : [];
  if (used.length) return { error: 'whKindInRecipe', products: used };
  return null;
}
/** W-95: the stock items with no kind saved, to be sorted once: [{ id, name, guess, archived? }], in the list's order. */
const unsorted = (db) => (db.materials || []).filter(kindGuessed).map((m) => ({ id: m.id, name: m.name, guess: kindOf(db, m), ...(m.archived ? { archived: true } : {}) }));
const modeOf = (m) => (m && MODES.includes(m.mode) ? m.mode : 'stock');

// ---------- Sizes × colours ----------
/**
 * A product's sizes × colours: [{ id, colorId, sizeId, code, color: { en, ar }, hex, size: { en, ar } }], colours in
 * the product's order, each colour's sizes in theirs. A product with no colours (or no sizes) has one of that part.
 */
function gridOf(db, product) {
  if (!product) return [];
  const colors = (product.colors || []).filter((c) => c && c.id);
  const sizes = (product.sizes || []).filter((z) => z && z.id);
  const cs = colors.length ? colors : [null];
  const zs = sizes.length ? sizes : [null];
  const out = [];
  for (const c of cs) {
    for (const z of zs) {
      out.push({
        id: stock.variantKey(c && c.id, z && z.id), colorId: (c && c.id) || '', sizeId: (z && z.id) || '',
        code: skus.codeOf(db, product, c && c.id, z && z.id) || '',
        color: c ? name2(c.name) : null, ...(c && c.hex ? { hex: c.hex } : {}), size: z ? name2(z.label || z.name || z.id) : null,
      });
    }
  }
  return out;
}
/**
 * A stock item's lines: one per size × colour of its product (the product's grid, with what Management set on each:
 * its mode and warning level), plus a size × colour no longer on the product while it still holds stock (`gone`).
 * An item with no product: one line, '' (its own mode and warning level).
 */
function linesOf(db, m, product) {
  const saved = new Map((Array.isArray(m.variants) ? m.variants : []).map((v) => [v.id, v]));
  // (Phase 2, stage 4: `lowAt` is the company-wide level, the places' minimums added up unless typed by hand; with
  // several places of ours, `minAt` is each one's minimum and `lowHand` says the level was typed: src/wh-minimums.js.)
  const live = places.liveIds(db);
  const levels = (src) => ({ lowAt: mins.levelOf(src, live), ...(live.length > 1 ? { minAt: mins.minsOf(src, live), ...(src.lowHand && mins.hasMins(src) ? { lowHand: true } : {}) } : {}) });
  if (!m.productId || !product) return [{ id: '', colorId: '', sizeId: '', code: '', mode: modeOf(m), ...levels(m) }];
  const grid = gridOf(db, product);
  const out = grid.map((g) => {
    const v = saved.get(g.id) || {};
    return { ...g, mode: MODES.includes(v.mode) ? v.mode : modeOf(m), ...levels({ lowAt: v.lowAt != null ? v.lowAt : m.lowAt, minAt: v.minAt, lowHand: v.lowHand }), ...(v.mode ? { ownMode: true } : {}) };
  });
  for (const [id, v] of saved) {
    if (out.some((x) => x.id === id)) continue;
    if (Math.abs(stock.stockOf(db, m.id, { variantId: id }).qty) > 1e-9) out.push({ id, colorId: v.colorId || '', sizeId: v.sizeId || '', code: '', mode: MODES.includes(v.mode) ? v.mode : modeOf(m), lowAt: v.lowAt != null ? v.lowAt : null, gone: true });
  }
  return out;
}
/** The variants saved on a stock item: the product's whole grid (so issuing knows every size × colour), with overrides. */
function savedVariants(db, product, overrides) {
  const by = new Map((overrides || []).map((v) => [v.id, v]));
  return gridOf(db, product).map((g) => {
    const o = by.get(g.id) || {};
    return { id: g.id, colorId: g.colorId, sizeId: g.sizeId, ...(o.mode ? { mode: o.mode } : {}), ...(o.lowAt != null ? { lowAt: o.lowAt } : {}),
      // (Stage 4: each place's minimum and a hand-typed level stay.)
      ...(o.minAt ? { minAt: o.minAt } : {}), ...(o.lowHand ? { lowHand: true } : {}) };
  });
}

/**
 * Phase 2, stage 5: where an item sits at one of our places («رف 2-B»): `main`'s is `location` (as before), each other
 * place's in `locationAt` (the QR label is the same everywhere; the shelf is per place). '' when not said.
 */
const locationOf = (m, placeId = MAIN) => String((placeId === MAIN ? m && m.location : m && m.locationAt && m.locationAt[placeId]) || '');

// ---------- Places ----------
/** Our warehouse, then every printer & workshop (W-2): [{ id, kind: 'main'|'house', name: { en, ar } }]. */
function placesOf(db, parties) {
  const out = [{ id: MAIN, kind: 'main', name: { en: 'Our warehouse', ar: 'مخزننا' } }];
  for (const p of parties || []) if (p.kind === 'house' && !p.gone) out.push({ id: p.id, kind: 'house', name: name2(p.name) });
  return out;
}
/** What a stock item holds per place: { [placeId]: qty } (places holding nothing left out), for one line or all. */
function byPlace(db, materialId, variantId) {
  const out = {};
  const add = (placeId, q) => { out[placeId] = round3((out[placeId] || 0) + q); };
  for (const l of db.stockLots || []) if (l.materialId === materialId && !l.void && !l.voided && l.left > 1e-9 && (variantId === undefined || stock.variantOf(l) === variantId)) add(stock.placeOf(l), l.left);
  for (const x of db.stockMoves || []) if (x.materialId === materialId && x.owed > 1e-9 && !x.undone && (variantId === undefined || stock.variantOf(x) === variantId)) add(stock.placeOf(x), -x.owed);
  for (const k of Object.keys(out)) if (Math.abs(out[k]) < 1e-9) delete out[k];
  return out;
}

// ---------- A stock item as the screens show it ----------
/**
 * Where a line's pieces are, split by kind of place (phase 2): { ours: { [placeId]: qty } (our places, src/wh-places.js),
 * houses: { [placeId]: qty } (printers & workshops), way (on the way from a supplier), between (on the way between two of
 * our places, stage 2's `t-…`) }.
 */
function whereOf(db, materialId, variantId) {
  const all = byPlace(db, materialId, variantId);
  const out = { ours: {}, houses: {}, way: 0, between: 0 };
  for (const [k, q] of Object.entries(all)) {
    if (places.isOurs(k)) out.ours[k] = q;
    else if (isWay(k)) out.way = round3(out.way + q);
    else if (places.isTransit(k)) out.between = round3(out.between + q);
    else out.houses[k] = q;
  }
  return out;
}
/**
 * One stock item: its details, its lines (each: on the shelf, at printers & workshops, available, low), and its totals.
 * `reserved` (stage 2): { [variantId]: qty } held for paid orders. `wasteHeld` (#222): { [variantId]: qty } held by waste
 * waiting for Management (wh-house wasteByMaterial): on the shelf, not available. Quantities and money are all here: the
 * routes take out what a person may not see.
 * Phase 2: `at` = the places whose shelves count (src/wh-places.js resolve; today's `main` when not said); the caller
 * passes `reserved` and `wasteHeld` for those places only. Each line also says what each of our places holds
 * (`atPlaces`) and what is on the way between them (`between`).
 */
function itemRow(db, m, product, { reserved = {}, wasteHeld = {}, at = [MAIN], perPlace = null } = {}) {
  const inScope = (ours) => round3(at.reduce((n, id) => n + (ours[id] || 0), 0));
  // (Stage 4, W-86: with several places of ours, a line is held against the minimums of the places shown: each place's
  // own, or with every place shown, the company-wide level; `perPlace` ({ [placeId]: { reserved, waste } }, each
  // { [variantId]: qty }) adds each place's shelf, available and minimum to every line, and then a line shown over
  // several places is low when one of them is under its own minimum, picture pl-3a.)
  const live = places.liveIds(db);
  const several = live.length > 1;
  const allShown = live.every((p) => at.includes(p));
  const minShown = (v) => {
    if (!several || allShown) return v.lowAt;
    let sum = null;
    for (const p of at) if (v.minAt && v.minAt[p] != null) sum = round3((sum || 0) + v.minAt[p]);
    return sum;
  };
  const placesOfLine = (v, w) => {
    if (!several || !perPlace) return null;
    const out = {};
    for (const p of Object.keys(perPlace)) {
      const shelf = round3(w.ours[p] || 0);
      const res = round3((perPlace[p].reserved || {})[v.id] || 0);
      const waste = round3((perPlace[p].waste || {})[v.id] || 0);
      const available = round3(shelf - res - waste);
      const min = v.minAt && v.minAt[p] != null ? v.minAt[p] : null;
      out[p] = { shelf, reserved: res, wasteHeld: waste, available, min, low: v.mode === 'stock' && min != null && available <= min };
    }
    return out;
  };
  const allOurs = (ours) => round3(Object.values(ours).reduce((n, q) => n + q, 0));
  const lines = linesOf(db, m, product).map((v) => {
    const all = stock.stockOf(db, m.id, { variantId: v.id });
    const w = whereOf(db, m.id, v.id);
    const shelf = inScope(w.ours);
    // (Stage 2: a bill's pieces not counted in yet wait «في الطريق» at their supplier's place: ours, not on the shelf.)
    const onTheWay = w.way;
    const atWorkshops = round3(all.qty - allOurs(w.ours) - onTheWay - w.between);
    const held = round3(reserved[v.id] || 0);
    // (#222: the pieces waiting waste holds stay on the shelf till Management decides, but are no one's to use.)
    const waste = round3(wasteHeld[v.id] || 0);
    const available = round3(shelf - held - waste);
    const pp = placesOfLine(v, w);
    const min = minShown(v);
    const low = v.mode === 'stock' && (pp && at.length > 1 ? at.some((p) => pp[p] && pp[p].low) : min != null && available <= min);
    return { ...v, shelf, reserved: held, wasteHeld: waste, available, atWorkshops, onTheWay, between: w.between, atPlaces: w.ours, byPlace: w.houses, value: all.value, low,
      ...(several ? { minShown: min } : {}), ...(pp ? { perPlace: pp } : {}) };
  });
  // (Linked to a product but counted before it was: what is still unnamed shows as its own line until the first count.)
  if (m.productId && product) {
    const rest = stock.stockOf(db, m.id, { variantId: '' });
    if (Math.abs(rest.qty) > 1e-9 || rest.value > 0) {
      const w = whereOf(db, m.id, '');
      const shelf = inScope(w.ours);
      const held = round3(reserved[''] || 0);
      const waste = round3(wasteHeld[''] || 0);
      lines.push({ id: '', colorId: '', sizeId: '', code: '', unsplit: true, mode: modeOf(m), lowAt: null, shelf, reserved: held, wasteHeld: waste, available: round3(shelf - held - waste), atWorkshops: round3(rest.qty - allOurs(w.ours) - w.way - w.between), onTheWay: w.way, between: w.between, atPlaces: w.ours, byPlace: {}, value: rest.value, low: false });
    }
  }
  const sum = (k) => round3(lines.reduce((n, l) => n + (Number(l[k]) || 0), 0));
  return {
    id: m.id, name: m.name, unit: m.unit, kind: kindOf(db, m), ...(kindGuessed(m) ? { kindGuessed: true } : {}), mode: modeOf(m), lowAt: m.lowAt == null ? null : m.lowAt,
    ...(m.productId ? { productId: m.productId } : {}), ...(m.designId ? { designId: m.designId } : {}),
    ...(product ? { productName: name2(product.name), productCode: (skus.numbersOf(db, product) || {}).n || null } : {}),
    ...(m.code ? { code: m.code } : {}), ...(m.location ? { location: m.location } : {}),
    ...(isReturned(m) ? { returned: m.returned } : {}),
    ...(several && m.locationAt && Object.keys(m.locationAt).length ? { locationAt: Object.fromEntries(Object.entries(m.locationAt).filter(([p]) => live.includes(p))) } : {}),
    suppliers: m.suppliers || [], ...(m.note ? { note: m.note } : {}), ...(m.archived ? { archived: true } : {}), ...(m.gift ? { gift: true } : {}),
    byVariant: Boolean(m.productId && product), lines,
    shelf: sum('shelf'), reserved: sum('reserved'), wasteHeld: sum('wasteHeld'), available: sum('available'), atWorkshops: sum('atWorkshops'), onTheWay: sum('onTheWay'), between: sum('between'),
    stockValue: round2(lines.reduce((n, l) => n + (Number(l.value) || 0), 0)),
    low: lines.some((l) => l.low), lowLines: lines.filter((l) => l.low).length,
    opened: openedIds(db).has(m.id),
    createdAt: m.createdAt || null, updatedAt: m.updatedAt || null,
  };
}

// ---------- Saving a stock item ----------
/**
 * A stock item as sent: the material's own fields (src/stock.js cleanMaterial: name, unit, warning level, suppliers'
 * prices, note) and the warehouse's: { kind, productId?, designId?, mode, variants?: [{ id, mode?, lowAt? }] }.
 * `products`: the catalogue (to link a blank); `cur`: the item as it is (when changing one).
 * Returns { item } or { error } (a message key).
 */
function cleanItem(db, body, { parties = [], products = [], cur = null } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  // (W-95: a new item names its kind; a change that doesn't send one keeps the item's, and an item never sorted stays
  // unsorted: its guess is only read, never saved.)
  const base = stock.cleanMaterial(b, { parties, needKind: !cur });
  if (base.error) return base;
  const keep = b.kind === undefined && cur;
  // (An item saved as a ready-made piece before the kinds' change keeps that until it is sorted again.)
  const saveKind = keep ? (!kindGuessed(cur) || cur.kind === 'ready' ? cur.kind : null) : b.kind;
  const kind = keep ? kindOf(db, cur) : b.kind;
  // (A returned ready-made piece keeps its kind; nobody makes one by hand.)
  if (!KINDS.includes(kind) && !(keep && isReturned(cur))) return { error: 'whItemKind' };
  const mode = b.mode === undefined ? modeOf(cur) : b.mode;
  if (!MODES.includes(mode)) return { error: 'whItemMode' };
  const productId = b.productId === undefined ? (cur && cur.productId) || '' : String(b.productId || '');
  const product = productId ? products.find((p) => p && p.id === productId && p.status !== 'removed') : null;
  if (productId && !product) return { error: 'whItemProduct' };
  // (Only a blank is a product's sizes × colours; a roll of film or a carton is one line.)
  if (product && kind !== 'blank' && kind !== READY) return { error: 'whItemProduct' };
  // (W-95: a product's recipe takes blanks only: an item a recipe takes is not made anything else.)
  if (KINDS.includes(saveKind) && cur && saveKind !== 'blank' && recipesUsing(db, cur.id).length) return { error: 'whKindInRecipe', products: recipesUsing(db, cur.id) };
  // (A ready-made piece's design (the library's, a new order is matched by) is its own: kept as it is.)
  const designId = saveKind === READY ? text(cur.designId, 80) : '';
  let variants = null;
  if (product) {
    const grid = new Set(gridOf(db, product).map((g) => g.id));
    const sent = b.variants === undefined ? (cur && cur.productId === productId ? cur.variants || [] : []) : b.variants;
    if (!Array.isArray(sent) || sent.length > 400) return { error: 'whVariant' };
    const over = [];
    for (const v of sent) {
      if (!v || typeof v !== 'object' || !grid.has(v.id) || over.some((x) => x.id === v.id)) return { error: 'whVariant' };
      if (v.mode !== undefined && v.mode !== null && v.mode !== '' && !MODES.includes(v.mode)) return { error: 'whItemMode' };
      const lowAt = v.lowAt === undefined || v.lowAt === null || v.lowAt === '' ? null : stock.qtyOf(v.lowAt, { min: 0 });
      if (lowAt === undefined) return { error: 'badQty' };
      // (A size × colour's own mode only when it differs from the item's: the item's change then reaches every other.)
      over.push({ id: v.id, ...(v.mode && v.mode !== mode ? { mode: v.mode } : {}), ...(lowAt != null ? { lowAt } : {}) });
    }
    variants = savedVariants(db, product, over);
    // (Stage 4: the item form never undoes the minimums sheet: src/wh-minimums.js fromForm.)
    const was = new Map(((cur && cur.productId === productId && cur.variants) || []).map((v) => [v.id, v]));
    variants = variants.map((v) => {
      const c = was.get(v.id);
      if (!c || !mins.hasMins(c)) return v;
      const f = mins.fromForm(c, v.lowAt == null ? null : v.lowAt, places.liveIds(db));
      const { lowAt: _l, minAt: _m, lowHand: _h, ...rest } = v;
      return { ...rest, ...(f.lowAt != null ? { lowAt: f.lowAt } : {}), ...(f.minAt ? { minAt: f.minAt } : {}), ...(f.lowHand ? { lowHand: true } : {}) };
    });
  }
  // (W-68: the item's own code, for a roll of film or a carton that has no product code, e.g. «S-DTF-60»; and where it
  // sits, «رف A1»: both on its label, picture wh-9. Optional; a code is the item's alone.)
  const code = b.code === undefined ? (cur && cur.code) || '' : String(b.code || '').trim().toUpperCase();
  if (code && !/^[A-Z0-9][A-Z0-9._-]{0,23}$/.test(code)) return { error: 'whItemCode' };
  if (code && (db.materials || []).some((m) => m.id !== (cur && cur.id) && !m.archived && String(m.code || '').toUpperCase() === code)) return { error: 'whItemCodeUsed' };
  const location = b.location === undefined ? (cur && cur.location) || '' : text(b.location, 24);
  // (Stage 5: each other place's shelf, { [placeId]: text }; a place of ours, open, other than `main`.)
  let locationAt = cur && cur.locationAt && typeof cur.locationAt === 'object' ? { ...cur.locationAt } : {};
  if (b.locationAt !== undefined) {
    if (!b.locationAt || typeof b.locationAt !== 'object' || Array.isArray(b.locationAt)) return { error: 'whPlaceUnknown' };
    const live = places.liveIds(db);
    for (const [pid, v] of Object.entries(b.locationAt)) {
      if (pid === MAIN || !live.includes(pid)) return { error: 'whPlaceUnknown' };
      const t = text(v, 24);
      if (t) locationAt[pid] = t;
      else delete locationAt[pid];
    }
  }
  if (!Object.keys(locationAt).length) locationAt = null;
  // (Stage 4: a one-line item keeps its places' minimums the same way.)
  const own = cur && !product && mins.hasMins(cur) ? mins.fromForm(cur, base.material.lowAt == null ? null : base.material.lowAt, places.liveIds(db)) : null;
  const { kind: _k, ...mat } = base.material;
  const item = { ...mat, ...(own || {}), ...(saveKind ? { kind: saveKind } : {}), mode, ...(product ? { productId, variants } : {}), ...(designId ? { designId } : {}), ...(code ? { code } : {}), ...(location ? { location } : {}), ...(locationAt ? { locationAt } : {}),
    // (W-95: a returned ready-made piece keeps where it came from.)
    ...(saveKind === READY && cur && cur.returned ? { returned: cur.returned } : {}) };
  return { item };
}
/** The supply modes of an item (its own and its sizes × colours'), to compare who changed them. */
const modesOf = (m) => JSON.stringify([modeOf(m), (Array.isArray(m && m.variants) ? m.variants : []).filter((v) => v.mode).map((v) => [v.id, v.mode]).sort()]);
/**
 * Relinking an item to another product (or none) while it holds stock per size × colour would leave that stock on lines
 * the item no longer has: refused (count it to nothing first, or make a new item).
 */
function relinkBlocked(db, cur, item) {
  if (!cur || (cur.productId || '') === (item.productId || '')) return false;
  return (db.stockLots || []).some((l) => l.materialId === cur.id && !l.void && l.left > 1e-9 && stock.variantOf(l));
}

// ---------- One blank per product, and the product's recipe (#230, #214) ----------
/** A blank linked to a product, not archived: the one its product's orders should hold. */
// (A ready-made piece saved before the kinds' change reads as a blank, but is not its product's blank: it shared the
// product with its blank.)
const liveBlank = (db, m) => Boolean(m && m.productId && !m.archived && m.kind !== 'ready' && kindOf(db, m) === 'blank');
/**
 * #230 (Management, 3 Dec 2026: "A, one blank per product"): the other blank, not archived, already linked to the
 * product `item` (cleaned, about to be saved) is linked to, or null. A blank that was already linked to that product
 * keeps saving as it is (two linked before the rule are flagged by blankClashes, not locked); ready-made pieces may share
 * a product (their design tells them apart).
 */
function blankTaken(db, item, cur = null) {
  // (W-95: an item never sorted, saved without a kind sent, is what it reads as.)
  if (item && item.kind === 'ready') return null;
  const kind = item && KINDS.includes(item.kind) ? item.kind : cur ? kindOf(db, cur) : null;
  if (!item || kind !== 'blank' || !item.productId || item.archived) return null;
  if (liveBlank(db, cur) && cur.productId === item.productId) return null;
  return (db.materials || []).find((m) => m.id !== (cur && cur.id) && liveBlank(db, m) && m.productId === item.productId) || null;
}
/** #230: products linked to two or more blanks not archived (made before the rule): [{ productId, ids }], in the list's order. */
function blankClashes(db) {
  const by = new Map();
  for (const m of db.materials || []) if (liveBlank(db, m)) by.set(m.productId, [...(by.get(m.productId) || []), m.id]);
  return [...by].filter(([, ids]) => ids.length > 1).map(([productId, ids]) => ({ productId, ids }));
}
/**
 * #214: a blank linked to a product and its product's recipe (db.recipes, what paid orders reserve, issue and wait for:
 * src/stock.js planForItem): null when not a blank linked to a product (or archived); else { state, from } where state
 * is 'this' (the recipe takes it), 'other' (the recipe takes another blank: `from`, [{ id, name }]) or 'add' (no blank in
 * the recipe: saved, it is added at 1 per piece). A recipe's line per printed side, or of a stock item no longer there,
 * is not a blank.
 */
function recipeState(db, m) {
  if (!liveBlank(db, m)) return null;
  const blanks = ((db.recipes || {})[m.productId] || []).filter((r) => r && r.per !== 'side').map((r) => (db.materials || []).find((x) => x.id === r.materialId)).filter((x) => x && kindOf(db, x) === 'blank');
  const from = blanks.filter((x) => x.id !== m.id).map((x) => ({ id: x.id, name: x.name }));
  if (blanks.some((x) => x.id === m.id)) return { state: 'this', from };
  return from.length ? { state: 'other', from } : { state: 'add', from: [] };
}

// ---------- Notes ----------
/** The next number of a note type: «CNT-0001». The counters are never reset (a number is never given twice). */
function nextNo(db, type) {
  const prefix = NOTE_PREFIX[type];
  db.stockNoteNos ||= {};
  db.stockNoteNos[prefix] = (Number(db.stockNoteNos[prefix]) || 0) + 1;
  return `${prefix}-${String(db.stockNoteNos[prefix]).padStart(4, '0')}`;
}
function addNote(db, note) {
  db.stockNotes ||= [];
  const n = { ...note, no: nextNo(db, note.type) };
  db.stockNotes.push(n);
  return n;
}
/** The stock items already in a first count (W-17: each starts from real numbers once). */
// (W-95: a returned ready-made piece starts from the return itself: it needs no first count.)
const openedIds = (db) => new Set([...(db.stockNotes || []).filter((n) => n.type === 'count' && n.opening && n.status !== 'cancelled').flatMap((n) => (n.lines || []).map((l) => l.materialId)),
  ...(db.materials || []).filter(isReturned).map((m) => m.id)]);

// ---------- The first count (W-17) ----------
/**
 * The first count as sent: { lines: [{ materialId, variantId, counted }] }. Every line of each stock item counted must
 * be there (a full count: a size × colour with nothing on the shelf is 0, said so), each item once in a first count.
 * `productOf(id)`: the catalogue's product. Returns { lines: [{ materialId, variantId, counted }], items } or { error }.
 */
function cleanOpening(db, body, { productOf }) {
  const b = body && typeof body === 'object' ? body : {};
  if (!Array.isArray(b.lines) || !b.lines.length) return { error: 'whOpeningEmpty' };
  if (b.lines.length > 5000) return { error: 'whOpeningEmpty' };
  const opened = openedIds(db);
  const out = [];
  const items = new Map();
  for (const l of b.lines) {
    if (!l || typeof l !== 'object') return { error: 'whVariant' };
    const m = stock.materialOf(db, String(l.materialId || ''));
    if (!m || m.archived) return { error: 'materialGone' };
    if (opened.has(m.id)) return { error: 'whOpened' };
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const counted = stock.qtyOf(l.counted, { min: 0 });
    if (counted === undefined) return { error: 'badQty' };
    if (!items.has(m.id)) items.set(m.id, { m, ids: new Set(linesOf(db, m, m.productId ? productOf(m.productId) : null).filter((x) => !x.gone).map((x) => x.id)) });
    const it = items.get(m.id);
    if (!it.ids.has(vid) || out.some((x) => x.materialId === m.id && x.variantId === vid)) return { error: 'whVariant' };
    out.push({ materialId: m.id, variantId: vid, counted });
  }
  for (const { m, ids } of items.values()) for (const id of ids) if (!out.some((x) => x.materialId === m.id && x.variantId === id)) return { error: 'whCountAll', params: { name: m.name } };
  return { lines: out, items: [...items.values()].map((x) => x.m) };
}
/**
 * The first count, applied (inside store.mutate). For each stock item: the stock it holds with no size × colour named
 * (all of it, before the warehouse) moves to the sizes × colours counted, oldest first and at its own cost (a transfer:
 * no entry in the books); then each size × colour is counted as any count is (a shortage leaves at its cost, a surplus
 * comes in at the zero-stock price); then what is still unnamed is counted as 0. So the books see the item's one
 * difference, on 3300 «أرباح محتجزة» (W-78), and every size × colour starts from what is really on the shelf. Returns the note (CNT-…), its lines with each difference.
 */
function applyOpening(db, lines, { date, at, by = null, newId, productOf, approvedBy = null }) {
  const noteId = newId();
  // (W-78, Management 3 Dec 2026: the first count's differences are what was there before the books, not this
  // month's: a surplus lot and a shortage move say so (`opening`: the note's id), and the books post them to 3300
  // «أرباح محتجزة» instead of 5400 «هالك وفروق جرد».)
  const firstCount = (args) => {
    const r = stock.countStock(db, args);
    if (r.lot) r.lot.opening = noteId;
    if (r.move) r.move.opening = noteId;
    return r;
  };
  const rows = [];
  const byItem = new Map();
  for (const l of lines) {
    if (!byItem.has(l.materialId)) byItem.set(l.materialId, []);
    byItem.get(l.materialId).push(l);
  }
  for (const [materialId, ls] of byItem) {
    const m = stock.materialOf(db, materialId);
    const product = m.productId ? productOf(m.productId) : null;
    // (The item's sizes × colours saved in full, so every one of them is known from now on.)
    if (product) m.variants = savedVariants(db, product, m.variants || []);
    const before = stock.stockOf(db, materialId, { placeId: MAIN });
    if (product) {
      // (Pieces used before any came in (owed) are put right first, from what was found: otherwise the first size ×
      // colour counted would settle them and lose its pieces. In the books it is the same surplus as one whole count.)
      if (stock.stockOf(db, materialId, { variantId: '', placeId: MAIN }).qty < -1e-9) {
        const r = firstCount({ materialId, counted: 0, date, at, id: newId(), by, note: 'opening', variantId: '', placeId: MAIN, extra: { noteId, opening: true } });
        rows.push({ materialId, variantId: '', counted: 0, diff: r.diff, unsplit: true });
      }
      for (const l of ls) {
        const room = stock.stockOf(db, materialId, { variantId: '', placeId: MAIN }).qty;
        const take = round3(Math.min(l.counted, Math.max(0, room)));
        if (take > 1e-9) stock.transfer(db, { materialId, qty: take, from: { variantId: '' }, to: { variantId: l.variantId }, date, at, id: newId(), by, noteId });
      }
    }
    for (const l of ls) {
      const r = firstCount({ materialId, counted: l.counted, date, at, id: newId(), by, note: 'opening', variantId: l.variantId, placeId: MAIN, extra: { noteId, opening: true } });
      rows.push({ materialId, variantId: l.variantId, counted: l.counted, diff: r.diff });
    }
    if (product) {
      const rest = stock.stockOf(db, materialId, { variantId: '', placeId: MAIN }).qty;
      if (Math.abs(rest) > 1e-9) {
        const r = firstCount({ materialId, counted: 0, date, at, id: newId(), by, note: 'opening', variantId: '', placeId: MAIN, extra: { noteId, opening: true } });
        rows.push({ materialId, variantId: '', counted: 0, diff: r.diff, unsplit: true });
      }
    }
    const after = stock.stockOf(db, materialId, { placeId: MAIN });
    rows.filter((r) => r.materialId === materialId).forEach((r, i) => { if (i === 0) Object.assign(r, { systemBefore: before.qty, valueBefore: before.value, valueAfter: after.value }); });
  }
  return addNote(db, { id: noteId, type: 'count', opening: true, lines: rows, date, at, status: 'done', ...(by ? { by } : {}), ...(approvedBy ? { approvedBy } : {}) });
}

module.exports = {
  KINDS, READY, isReturned, MODES, NOTE_PREFIX, KEEP_FIELDS, MAIN, WAY, isWay, whereOf,
  keepOf, locationOf, kindOf, kindGuessed, kindProblem, recipesUsing, unsorted, modeOf, gridOf, linesOf, savedVariants, placesOf, byPlace, itemRow, cleanItem, modesOf, relinkBlocked,
  blankTaken, blankClashes, recipeState,
  nextNo, addNote, openedIds, cleanOpening, applyOpening,
};
