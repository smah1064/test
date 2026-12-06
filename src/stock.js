'use strict';

/**
 * Materials and stock (the finance panel, part 3; owner's plan and decisions of 29 Nov 2026).
 *
 *  - A material (blank mugs, A4 paper, DTF film…) can be bought from several suppliers, each with its listed price.
 *  - Stock comes in with the bills (a bill line naming a material), in lots: each lot keeps what it cost.
 *  - Stock goes out first in, first out: a piece used costs what its lot cost (owner, 29 Nov).
 *  - Nothing ever stops printing: with no stock left, a piece is still used, at the highest listed price (or, with no
 *    list price, the last price paid), and put right to the next bill's price when it comes in (owner, 29 Nov).
 *  - A product's recipe says what one piece uses (its blanks, per piece); when an item is done its materials are taken
 *    from stock and its real material cost is known. (ni: lines saved per printed side before 29 Nov are never used:
 *    every piece is made at a printer or workshop, whose price has its own film and ink. Management, 3 Dec 2026, #240;
 *    docs/no-inhouse/plan.md §3.3 point 2.)
 *  - Counts (Operations and Finance): the stock found; a shortage is taken as waste (oldest first), a surplus comes in
 *    at today's price. Low stock is a warning, never a block.
 *
 *  - wh: «المخزن» (Management's decisions 2, 5 and 6; 2 Dec 2026, #202; docs/warehouse/): a lot, a move and a count may
 *    name a size × colour (`variantId`; none = the item's single line, '') and a place (`placeId`; none = 'main', our
 *    warehouse; a printer or workshop holding our goods: its party id, 'h-…'). Records from before have neither and
 *    read as the single line at our warehouse, so nothing about them changes. A transfer moves pieces between two of
 *    these at the cost they came in at (no entry in the books: they stay in 1300).
 *
 * Pure functions on the shop's data (`db`): the caller runs them inside store.mutate.
 */

const { amountText, commaAsDecimal } = require('../public/js/amount-text.js');
// (W-95: three kinds; 'ready', on items saved before the owner's change of 3 Dec 2026, is none any more.)
const KINDS = require('./material-kinds').KINDS.filter((k) => k !== 'ready');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
/** A quantity: up to 3 decimals (0.25 m of film), Arabic or English digits; undefined when it isn't one. */
function qtyOf(v, { min = 0.001, max = 1e7 } = {}) {
  if (typeof v !== 'number' && typeof v !== 'string') return undefined;
  // (The dashboard's one rule, as money: "1,250" is 1,250; "0x10" or "1e3" nothing. "1,5" was 15 here: every comma
  // was dropped. The screen reads it as 1.5, asks, and sends a plain number; as text it is refused. QA #76.)
  if (commaAsDecimal(v)) return undefined;
  const s = amountText(v);
  if (s === null) return undefined;
  const n = Number(s);
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  if (Math.abs(round3(n) - n) > 1e-9) return undefined;
  return round3(n);
}
/** Money: up to 2 decimals. */
function priceOf(v, { min = 0, max = 1e7 } = {}) {
  const n = qtyOf(v, { min, max });
  if (n === undefined || Math.abs(round2(n) - n) > 1e-9) return undefined;
  return round2(n);
}

// ---------- Materials ----------
/**
 * A material (a stock item) as sent: { name, unit, kind?, lowAt?, suppliers: [{ partyId, price }], note? }.
 * `kind` (W-95, the owner's rule of 3 Dec 2026, #202: blanks «خامات سادة» and production supplies «مستلزمات إنتاج» are two
 * things, no guessing): one of src/material-kinds.js KINDS; `needKind` (a new item, on either screen): it must be sent.
 * Not sent on a change: left out, so the item keeps its own (src/warehouse.js keepOf).
 */
function cleanMaterial(body, { parties = [], needKind = false } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const name = text(b.name, 80);
  if (!name) return { error: 'materialName' };
  if (!UNITS.includes(b.unit)) return { error: 'materialUnit' };
  if ((b.kind !== undefined || needKind) && !KINDS.includes(b.kind)) return { error: 'whItemKind' };
  const lowAt = b.lowAt === undefined || b.lowAt === null || b.lowAt === '' ? null : qtyOf(b.lowAt, { min: 0 });
  if (lowAt === undefined) return { error: 'badQty' };
  const list = Array.isArray(b.suppliers) ? b.suppliers : [];
  if (list.length > 20) return { error: 'materialSuppliers' };
  const suppliers = [];
  for (const x of list) {
    if (!x || !parties.some((p) => p.id === x.partyId)) return { error: 'materialSuppliers' };
    if (suppliers.some((y) => y.partyId === x.partyId)) return { error: 'materialSuppliers' };
    const price = priceOf(x.price, { min: 0 });
    if (price === undefined) return { error: 'badAmount' };
    suppliers.push({ partyId: x.partyId, price });
  }
  // (Ticked "can be a gift": offered in an order's «أضف هدية». Owner, 29 Nov.)
  return { material: { name, unit: b.unit, ...(b.kind !== undefined ? { kind: b.kind } : {}), lowAt, suppliers, ...(text(b.note, 200) ? { note: text(b.note, 200) } : {}), ...(b.archived === true ? { archived: true } : {}), ...(b.gift === true ? { gift: true } : {}) } };
}
const materialOf = (db, id) => (db.materials || []).find((m) => m.id === id) || null;
/** The highest price on the suppliers' lists, or null. */
const listedHigh = (m) => (m && m.suppliers && m.suppliers.length ? Math.max(...m.suppliers.map((s) => s.price)) : null);
/** What the newest lot from a bill cost, or null. */
function lastPaid(db, materialId) {
  // (A cancelled bill's lots never count: `void`, or `voided` on bills cancelled before 29 Nov.)
  const lots = (db.stockLots || []).filter((l) => l.materialId === materialId && l.source === 'bill' && !l.void && !l.voided);
  return lots.length ? lots[lots.length - 1].unitCost : null;
}
/** The price of a piece with nothing in stock: the highest listed price, else the last price paid, else 0. */
function zeroStockCost(db, m) {
  const high = listedHigh(m);
  if (high != null) return high;
  const last = lastPaid(db, m.id);
  return last != null ? last : 0;
}

// ---------- wh: where stock is (a size × colour at a place) ----------
const MAIN = 'main';
/** A record's size × colour ('' = none named) and place ('main' when none). */
const variantOf = (x) => (x && typeof x.variantId === 'string' ? x.variantId : '');
const placeOf = (x) => (x && x.placeId) || MAIN;
/**
 * Is a record in a slot? `slot`: null = anywhere; else { variantId (undefined = any size × colour), placeId
 * (undefined = any place) }. A move that named no size × colour counts as the single line ('').
 */
const inSlot = (x, slot) => !slot || ((slot.variantId === undefined || variantOf(x) === slot.variantId) && (slot.placeId === undefined || placeOf(x) === slot.placeId));
/** The slot a move takes from: the size × colour it named (any, when it named none) at its place. */
const slotOfMove = (mv) => ({ variantId: typeof mv.variantId === 'string' ? mv.variantId : undefined, placeId: placeOf(mv) });
/** Fields kept on a record for a slot: nothing for the single line at our warehouse (as records were before). */
const slotFields = (variantId, placeId) => ({ ...(variantId ? { variantId } : {}), ...(placeId && placeId !== MAIN ? { placeId } : {}) });

// ---------- Lots, use, counts ----------
/** A material's lots with pieces left, oldest first; `slot` (optional): only those in it (see inSlot). */
const lotsOf = (db, materialId, slot = null) => (db.stockLots || []).filter((l) => l.materialId === materialId && !l.void && !l.voided && l.left > 1e-9 && inSlot(l, slot))
  .sort((a, b) => a.date.localeCompare(b.date) || String(a.createdAt).localeCompare(String(b.createdAt)));
/**
 * Stock in: a lot of `qty` at `unitCost`. Pieces used while there was none (owed) are taken from it first, oldest
 * first, and their cost put right to this lot's price. Returns the lot.
 */
function addLot(db, { materialId, qty, unitCost, date, source, billId = null, partyId = null, at, id, variantId = '', placeId = MAIN }) {
  db.stockLots ||= [];
  const lot = { id, materialId, qty: round3(qty), left: round3(qty), unitCost: round2(unitCost), date, source, ...(billId ? { billId } : {}), ...(partyId ? { partyId } : {}), ...slotFields(variantId, placeId), createdAt: at };
  db.stockLots.push(lot);
  settleOwed(db, materialId);
  return lot;
}
/** Pieces used while there was none (owed), taken from the stock there is now, oldest first, at its price. */
function settleOwed(db, materialId) {
  for (const mv of (db.stockMoves || []).filter((x) => x.materialId === materialId && x.owed > 1e-9 && !x.undone).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))) {
    // (wh: from its own size × colour and place only: a white M owed is never settled by a black L.)
    for (const lot of lotsOf(db, materialId, slotOfMove(mv))) {
      if (mv.owed <= 1e-9) break;
      const take = round3(Math.min(lot.left, mv.owed));
      mv.cost = round2(mv.cost + take * (lot.unitCost - mv.owedUnit));
      mv.owed = round3(mv.owed - take);
      mv.lots = [...(mv.lots || []), { lotId: lot.id, qty: take, unitCost: lot.unitCost, later: true }];
      lot.left = round3(lot.left - take);
    }
  }
}
/**
 * A bill cancelled: its lots leave stock, and what was already taken from them goes back to being owed (at the
 * zero-stock price), then is taken from the stock there is, oldest first. So a typo price (3 for 30) never stays on
 * pieces used, and pieces a cancelled bill had settled are owed again (review, 29 Nov).
 */
function voidBillLots(db, billId, at) {
  return voidLots(db, (db.stockLots || []).filter((l) => l.billId === billId && !l.void), at);
}
/** Lots taken out of stock (a cancelled bill, a count taken back): see voidBillLots. Returns how many. */
function voidLots(db, lots, at) {
  const mats = new Set();
  // (wh: pieces moved on from a lot (a transfer: another size × colour or place) leave with it.)
  lots = [...lots];
  for (let i = 0; i < lots.length; i += 1) for (const c of db.stockLots || []) if (c.fromLot === lots[i].id && !c.void && !lots.includes(c)) lots.push(c);
  for (const lot of lots) {
    lot.void = { at, left: lot.left };
    lot.left = 0;
    mats.add(lot.materialId);
    for (const mv of (db.stockMoves || []).filter((x) => x.materialId === lot.materialId && !x.undone && (x.lots || []).some((u) => u.lotId === lot.id))) {
      const m = materialOf(db, mv.materialId);
      const unit = zeroStockCost(db, m || { id: mv.materialId });
      // (Pieces it already owed are priced the same way, so every owed piece is put right from one price.)
      if (mv.owed > 1e-9 && mv.owedUnit !== unit) mv.cost = round2(mv.cost + mv.owed * (unit - (mv.owedUnit || 0)));
      for (const u of mv.lots.filter((y) => y.lotId === lot.id)) {
        mv.cost = round2(mv.cost - u.qty * u.unitCost + u.qty * unit);
        mv.owed = round3((mv.owed || 0) + u.qty);
        mv.owedUnit = unit;
      }
      mv.lots = mv.lots.filter((y) => y.lotId !== lot.id);
    }
  }
  for (const id of mats) settleOwed(db, id);
  return lots.length;
}
/**
 * Stock out, first in first out: { materialId, qty, kind: 'use'|'waste'|'return', … }. What there is comes from the
 * oldest lots at their price; the rest is still taken (owed), at the zero-stock price. Returns the move saved.
 */
function consume(db, { materialId, qty, kind, date, at, id, itemId = null, orderNo = null, note = '', by = null, variantId, placeId = MAIN }) {
  const m = materialOf(db, materialId);
  let need = round3(qty);
  let cost = 0;
  const used = [];
  // (wh: from the size × colour named, or any when none is; always at one place, our warehouse unless named.)
  for (const lot of lotsOf(db, materialId, { variantId, placeId })) {
    if (need <= 1e-9) break;
    const take = round3(Math.min(lot.left, need));
    lot.left = round3(lot.left - take);
    need = round3(need - take);
    cost += take * lot.unitCost;
    used.push({ lotId: lot.id, qty: take, unitCost: lot.unitCost });
  }
  const owedUnit = need > 1e-9 ? zeroStockCost(db, m || { id: materialId }) : 0;
  cost += need * owedUnit;
  db.stockMoves ||= [];
  const mv = { id, materialId, kind, qty: round3(qty), cost: round2(cost), lots: used, ...(need > 1e-9 ? { owed: need, owedUnit } : {}), date, createdAt: at, ...(itemId ? { itemId } : {}), ...(orderNo ? { orderNo } : {}), ...(note ? { note } : {}), ...(by ? { by } : {}),
    ...(typeof variantId === 'string' ? { variantId } : {}), ...(placeId && placeId !== MAIN ? { placeId } : {}) };
  db.stockMoves.push(mv);
  return mv;
}
/**
 * What is in stock (negative: pieces used that no bill has brought yet), and what it is worth. `slot` (optional, wh:):
 * only one size × colour and/or place (see inSlot); without it, everything (every place: still ours, in 1300).
 */
function stockOf(db, materialId, slot = null) {
  const lots = (db.stockLots || []).filter((l) => l.materialId === materialId && !l.void && inSlot(l, slot));
  const left = lots.reduce((n, l) => n + l.left, 0);
  const owed = (db.stockMoves || []).filter((x) => x.materialId === materialId && x.owed > 1e-9 && !x.undone && inSlot(x, slot)).reduce((n, x) => n + x.owed, 0);
  return { qty: round3(left - owed), value: round2(lots.reduce((n, l) => n + l.left * l.unitCost, 0)) };
}
/**
 * A count: the stock found. A shortage is waste (oldest first); a surplus comes in at the zero-stock price.
 * Returns { diff, move?, lot? }.
 */
function countStock(db, { materialId, counted, date, at, id, by = null, note = '', variantId, placeId = MAIN, extra = null, whole = false }) {
  const m = materialOf(db, materialId);
  // The whole material, wherever it is (the books' screen «المخزون» counts what it shows: every place). Counting it
  // against the main warehouse only added the pieces kept elsewhere a second time, and their money (#282 F2).
  if (whole) {
    const diff = round3(counted - stockOf(db, materialId).qty);
    db.stockCounts ||= [];
    db.stockCounts.push({ id, materialId, counted: round3(counted), diff, date, createdAt: at, whole: true, ...(by ? { by } : {}), ...(note ? { note } : {}), ...(extra || {}) });
    if (diff > 1e-9) return { diff, lot: addLot(db, { materialId, qty: diff, unitCost: zeroStockCost(db, m || { id: materialId }), date, source: 'count', at, id: `${id}-in` }) };
    if (diff < -1e-9) {
      // (A shortage taken from our warehouse first, then from the other places that hold some.)
      let need = -diff;
      const moves = [];
      const places = [MAIN, ...new Set((db.stockLots || []).filter((l) => l.materialId === materialId && !l.void && l.left > 1e-9).map(placeOf))].filter((p, i, a) => a.indexOf(p) === i);
      for (const p of places) {
        if (need <= 1e-9) break;
        const take = round3(Math.min(need, Math.max(0, stockOf(db, materialId, { placeId: p }).qty)));
        if (take <= 1e-9) continue;
        moves.push(consume(db, { materialId, qty: take, kind: 'count', date, at, id: `${id}-out${moves.length ? `-${moves.length}` : ''}`, note, by, placeId: p }));
        need = round3(need - take);
      }
      if (need > 1e-9) moves.push(consume(db, { materialId, qty: need, kind: 'count', date, at, id: `${id}-out-${moves.length}`, note, by }));
      return { diff, move: moves[0], moves };
    }
    return { diff: 0 };
  }
  // (wh: one size × colour at one place when named; without a size × colour, the whole material at that place.)
  const diff = round3(counted - stockOf(db, materialId, { variantId, placeId }).qty);
  db.stockCounts ||= [];
  db.stockCounts.push({ id, materialId, ...(typeof variantId === 'string' ? { variantId } : {}), ...(placeId !== MAIN ? { placeId } : {}), counted: round3(counted), diff, date, createdAt: at, ...(by ? { by } : {}), ...(note ? { note } : {}), ...(extra || {}) });
  if (diff < -1e-9) return { diff, move: consume(db, { materialId, qty: -diff, kind: 'count', date, at, id: `${id}-out`, note, by, variantId, placeId }) };
  if (diff > 1e-9) {
    // (First settles pieces owed, as any stock coming in does; what is left is the surplus.)
    return { diff, lot: addLot(db, { materialId, qty: diff, unitCost: zeroStockCost(db, m || { id: materialId }), date, source: 'count', at, id: `${id}-in`, variantId: variantId || '', placeId }) };
  }
  return { diff: 0 };
}

/**
 * wh: pieces moved from one size × colour or place to another, at the cost they came in at: { materialId, qty, from:
 * { variantId, placeId }, to: { … } }. Each lot taken from is split: the pieces moved become a lot of their own in the
 * new slot, with the same price, day and bill (so first in, first out and a cancelled bill still follow them). No
 * entry in the books (still 1300). Only what is there moves (never more): returns the move saved, its `qty` what moved.
 */
function transfer(db, { materialId, qty, from = {}, to = {}, date, at, id, by = null, noteId = null, billId = null, extra = null }) {
  const src = { variantId: variantOf(from), placeId: placeOf(from) };
  const dst = { variantId: variantOf(to), placeId: placeOf(to) };
  db.stockLots ||= [];
  let need = round3(qty);
  let value = 0;
  const parts = [];
  // (`billId`: only the pieces that bill brought, wherever they were moved: a receipt note against a bill.)
  for (const lot of lotsOf(db, materialId, src).filter((l) => !billId || l.billId === billId)) {
    if (need <= 1e-9) break;
    const take = round3(Math.min(lot.left, need));
    lot.left = round3(lot.left - take);
    need = round3(need - take);
    value += take * lot.unitCost;
    const child = { id: `${id}-${parts.length + 1}`, materialId, qty: take, left: take, unitCost: lot.unitCost, date: lot.date, source: 'transfer', fromLot: lot.id,
      ...(lot.billId ? { billId: lot.billId } : {}), ...(lot.partyId ? { partyId: lot.partyId } : {}), ...slotFields(dst.variantId, dst.placeId), createdAt: lot.createdAt, movedAt: at, ...(noteId ? { noteId } : {}), ...(extra || {}) };
    db.stockLots.push(child);
    parts.push({ fromLot: lot.id, lotId: child.id, qty: take, unitCost: lot.unitCost });
  }
  const moved = round3(qty - need);
  db.stockMoves ||= [];
  // (`value`, never `cost`: a transfer is not a cost, and the books only post moves with a cost.)
  const mv = { id, materialId, kind: 'transfer', qty: moved, value: round2(value), from: src, to: dst, parts, date, createdAt: at, ...(by ? { by } : {}), ...(noteId ? { noteId } : {}) };
  db.stockMoves.push(mv);
  settleOwed(db, materialId);
  return mv;
}

// ---------- Recipes ----------
/**
 * A product's recipe as sent: [{ materialId, qty, per: 'piece'|'side' }] (what one piece uses). W-95 (the owner's rule,
 * 3 Dec 2026, #202): blanks only («خامة سادة»: the mug, the T-shirt), per piece; a production supply, packaging or a
 * ready-made piece is refused ('recipeBlanksOnly'). An item saved before the kinds (none saved) is taken only when a
 * recipe already takes it (`recipes`: db.recipes; it reads as a blank there), until it is sorted.
 */
function cleanRecipe(list, { materials = [], recipes = null } = {}) {
  if (!Array.isArray(list) || list.length > 30) return { error: 'badRecipe' };
  const out = [];
  const used = recipes ? new Set(Object.values(recipes).flatMap((r) => (Array.isArray(r) ? r.filter((y) => y && y.per !== 'side').map((y) => y.materialId) : []))) : null;
  for (const x of list) {
    const m = x ? materials.find((y) => y.id === x.materialId && !y.archived) : null;
    if (!m) return { error: 'badRecipe' };
    if (out.some((y) => y.materialId === x.materialId)) return { error: 'badRecipe' };
    const qty = qtyOf(x.qty, { min: 0.001, max: 1e5 });
    if (qty === undefined) return { error: 'badQty' };
    // (Blanks only, per piece. Owner, 29 Nov; and W-95, 3 Dec: production supplies go to a printer or workshop by name.)
    if (x.per === 'side') return { error: 'recipeBlanksOnly' };
    // (A returned ready-made piece (W-95) is never in a recipe; an item saved as 'ready' before reads as unsorted.)
    if (m.kind === 'ready' && m.returned) return { error: 'recipeBlanksOnly' };
    if (KINDS.includes(m.kind) ? m.kind !== 'blank' : used && !used.has(m.id)) return { error: 'recipeBlanksOnly' };
    out.push({ materialId: x.materialId, qty, per: 'piece' });
  }
  return { recipe: out };
}
/**
 * Has an item taken its materials (issued, or done)? (wh: the good pieces a workshop gave back for it, stage 3, are its
 * pieces made, not its taking: they don't count here.)
 */
const tookFor = (db, itemId) => (db.stockMoves || []).some((x) => x.itemId === itemId && x.kind === 'use' && !x.undone && !x.workshop && !x.custBack);
/**
 * An item done: its product's recipe taken from stock (once; a redo after it was done takes again, as waste of the
 * first). Returns the moves made (none without a recipe, or when already taken).
 */
function useForItem(db, item, { pieces, date, at, newId, orderNo, by = null, noteId = null, plan = null, placeId = null, again = false }) {
  // (#337: `again`, pieces made again by piece: the rest of the item's blanks are still used, so only the remade pieces'
  // recipe is taken, for `item` cut to their lines.)
  if (!again && tookFor(db, item.id)) return [];
  // (wh: `noteId`: issued by the warehouse, «إذن صرف» OUT-…; without it, taken when the item is done. `plan` (stage 3):
  // what is left for it to take once the pieces handed over to a workshop for it are counted, src/wh-house.js planLeft.
  // `placeId` (phase 2, W-84): the place it is taken from; by default the production place of the day its order was
  // paid, src/wh-places.js orderPlace: 'main' with one place. No per-side materials any more: #240, recipes are blanks.)
  const place = placeId || require('./wh-places').orderPlace(db, (db.orders || []).find((o) => o.number === orderNo)); // wh:
  return (plan || planForItem(db, item, { pieces }))
    .map((x) => Object.assign(consume(db, { materialId: x.materialId, qty: x.qty, kind: 'use', date, at, id: newId(), itemId: item.id, orderNo, by, ...(x.variantId !== undefined ? { variantId: x.variantId } : {}), placeId: place }), noteId ? { noteId } : {}));
}
/**
 * What an item takes from stock (nothing taken yet): [{ materialId, variantId (undefined: any of the item's), qty }].
 * wh: the same list is what a paid item reserves until it is issued (src/wh-issue.js).
 */
function planForItem(db, item, { pieces }) {
  // (ni: per piece only. A line saved per printed side before 29 Nov is left out: no printing in house, the printer's or
  // workshop's price has its film and ink. Management, 3 Dec 2026, #240; §3.3 point 2.)
  const recipe = ((db.recipes || {})[item.productId] || []).filter((r) => r.per !== 'side');
  return recipe.flatMap((r) => {
    const qty = r.qty * Math.max(1, pieces);
    const m = materialOf(db, r.materialId);
    // wh: a stock item kept per size × colour gives each of the item's sizes and colours from its own line; a line
    // the workshop brings (mode 'house', Management's decision 5) is not taken from our stock at all.
    return itemLines(m, item, qty).filter((x) => modeOfVariant(m, x.variantId) !== 'house').map((x) => ({ materialId: r.materialId, variantId: x.variantId, qty: x.qty }));
  });
}
/**
 * wh: a lot's price changed (a receipt note's lot when Finance's bill is matched to it, or back when that bill is
 * cancelled): the pieces already used from it are put right to the new price, as pieces owed are. Returns the lot.
 */
function repriceLot(db, lot, unitCost) {
  const next = round2(unitCost);
  for (const mv of db.stockMoves || []) {
    if (mv.undone || mv.materialId !== lot.materialId) continue;
    for (const u of mv.lots || []) {
      if (u.lotId !== lot.id) continue;
      mv.cost = round2(mv.cost + u.qty * (next - u.unitCost));
      u.unitCost = next;
    }
  }
  lot.unitCost = next;
  return lot;
}
/** wh: a lot and every lot moved on from it (its transfers, and theirs), the lot first. Cancelled ones left out. */
function familyOf(db, lot) {
  const out = [lot];
  for (let i = 0; i < out.length; i += 1) for (const c of db.stockLots || []) if (c.fromLot === out[i].id && !c.void && !out.includes(c)) out.push(c);
  return out;
}
/**
 * wh: a lot cut in two (a receipt's pieces when a bill covers only some of them): its last `qty` pieces become a lot
 * of their own, with the same price, day, bill and receipt (`splitFrom` names the first). Those pieces are taken from
 * what is still in the lot first, then from its newest uses (a use's share moves to the new lot), then from what was
 * moved on from it (a transfer's lot, itself cut when needed). Nothing changes in value: one price. Returns the new lot.
 */
function splitLot(db, lot, qty, newId) {
  const q = round3(Math.min(qty, lot.qty));
  const fresh = { ...lot, id: newId(), qty: q, left: 0, splitFrom: lot.id, ...(lot.receipt ? { receipt: { ...lot.receipt } } : {}) };
  lot.qty = round3(lot.qty - q);
  let need = q;
  const fromLeft = round3(Math.min(lot.left, need));
  lot.left = round3(lot.left - fromLeft);
  fresh.left = fromLeft;
  need = round3(need - fromLeft);
  if (need > 1e-9) {
    const uses = (db.stockMoves || []).filter((mv) => !mv.undone && mv.materialId === lot.materialId && (mv.lots || []).some((u) => u.lotId === lot.id))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    for (const mv of uses) {
      for (let i = mv.lots.length - 1; i >= 0 && need > 1e-9; i -= 1) {
        const u = mv.lots[i];
        if (u.lotId !== lot.id) continue;
        const t = round3(Math.min(u.qty, need));
        if (t >= u.qty - 1e-9) u.lotId = fresh.id;
        else {
          u.qty = round3(u.qty - t);
          mv.lots.splice(i + 1, 0, { ...u, lotId: fresh.id, qty: t });
        }
        need = round3(need - t);
      }
      if (need <= 1e-9) break;
    }
  }
  if (need > 1e-9) {
    const kids = (db.stockLots || []).filter((c) => c.fromLot === lot.id && !c.void).sort((a, b) => String(b.movedAt || b.createdAt).localeCompare(String(a.movedAt || a.createdAt)));
    for (const c of kids) {
      if (need <= 1e-9) break;
      const part = c.qty <= need + 1e-9 ? c : splitLot(db, c, need, newId);
      part.fromLot = fresh.id;
      need = round3(need - part.qty);
    }
  }
  db.stockLots.push(fresh);
  return fresh;
}
/** wh: a size × colour's id: «white|M» («-» for a product with no colours or no sizes). */
const variantKey = (colorId, sizeId) => `${colorId || '-'}|${sizeId || '-'}`;
const idOf = (x) => (x && typeof x === 'object' ? x.id : x) || '';
/** Is a stock item kept per size × colour (a list of them saved on it)? */
const byVariant = (m) => Boolean(m && Array.isArray(m.variants) && m.variants.length);
/** wh: a size × colour's supply mode: its own, else the item's, else 'stock'. */
const modeOfVariant = (m, variantId) => {
  const v = byVariant(m) && variantId ? m.variants.find((x) => x.id === variantId) : null;
  return (v && v.mode) || (m && m.mode) || 'stock';
};
/**
 * wh: what an item takes, per size × colour: [{ variantId, qty }]. A stock item not kept per size × colour: one line
 * with no size × colour named (taken first in, first out from all of it, as before). An item of several sizes (its
 * quantities) shares `qty` between them as its pieces are shared. A size × colour the stock item doesn't list: its
 * single line ('').
 */
function itemLines(m, item, qty) {
  if (!byVariant(m)) return [{ variantId: undefined, qty: round3(qty) }];
  const known = new Set(m.variants.map((v) => v.id));
  const vid = (c, z) => { const k = variantKey(idOf(c), idOf(z)); return known.has(k) ? k : ''; };
  const lines = Array.isArray(item.quantities) && item.quantities.length
    ? item.quantities.map((l) => ({ variantId: vid(idOf(l.color) || idOf(item.color), idOf(l.size) || idOf(item.size)), n: Math.max(0, Number(l.qty) || 0) }))
    : [{ variantId: vid(item.color, item.size), n: 1 }];
  const total = lines.reduce((n, l) => n + l.n, 0) || 1;
  const out = [];
  let given = 0;
  lines.forEach((l, i) => {
    const q = i === lines.length - 1 ? round3(qty - given) : round3((qty * l.n) / total);
    given = round3(given + q);
    const same = out.find((x) => x.variantId === l.variantId);
    if (same) same.qty = round3(same.qty + q);
    else if (q > 1e-9) out.push({ variantId: l.variantId, qty: q });
  });
  return out.length ? out : [{ variantId: lines[0].variantId, qty: round3(qty) }];
}
/**
 * An item that was done goes back to be made. Remade (a reason was given: the first try was spoiled): what it used
 * becomes waste, and the next time it is done it takes its materials again. Set back by mistake (no reason): what it
 * used goes back into the lots it came from (pieces owed are simply no longer owed). Returns how many moves changed.
 */
function itemBack(db, itemId, { remade, at, note = '', share = 1 }) {
  let n = 0;
  // (wh: stage 4: pieces a customer sent back (a return note, RT) are settled by it already: on the shelf again through
  // their own lot, or thrown away or kept as a sample. Neither put back again nor made waste: their moves stay used,
  // marked `custBack`, and count as taken no more, so the item takes its materials again when it is done again.)
  const back = new Map();
  const key = (m, v) => `${m} ${v}`;
  for (const r of db.stockNotes || []) if (r.type === 'return' && r.itemId === itemId) for (const l of r.lines || []) back.set(key(l.materialId, l.variantId), round3((back.get(key(l.materialId, l.variantId)) || 0) + l.qty));
  // (those an earlier set back marked already)
  for (const mv of db.stockMoves || []) if (mv.itemId === itemId && mv.custBack && !mv.undone && back.has(key(mv.materialId, variantOf(mv)))) back.set(key(mv.materialId, variantOf(mv)), round3(back.get(key(mv.materialId, variantOf(mv))) - mv.qty));
  for (const mv of (db.stockMoves || []).filter((x) => x.itemId === itemId && x.kind === 'use' && !x.undone && !x.custBack)) {
    const k = key(mv.materialId, variantOf(mv));
    const r = Math.min(back.get(k) || 0, mv.qty);
    if (r > 1e-9) {
      back.set(k, round3(back.get(k) - r));
      if (r < mv.qty - 1e-9) splitMove(db, mv, r).custBack = true;
      else {
        mv.custBack = true;
        continue;
      }
    }
    // (wh: pieces the storekeeper issued for it (a note) are with production, not on the shelf: set back by mistake,
    // they stay issued, and the item takes nothing more when it is done again.)
    if (!remade && mv.noteId) continue;
    n += 1;
    if (remade) {
      // (#337, Management, 5 Dec 2026: «اعملها تاني» by piece: only the remade pieces' share of the blanks is waste; the
      // rest stays used by the pieces that were fine. `share`: remade pieces ÷ the item's pieces.)
      const part = share < 1 - 1e-9 ? round3(mv.qty * share) : mv.qty;
      if (part <= 1e-9) continue;
      const target = part < mv.qty - 1e-9 ? splitMove(db, mv, part) : mv;
      Object.assign(target, { kind: 'waste', wasUse: true, ...(note ? { note } : {}), changedAt: at });
      continue;
    }
    undoMove(db, mv, at);
  }
  return n;
}
/**
 * wh: stage 4: `qty` pieces of a move carved off into a move of their own (`<id>-r<n>`, the same fields): its owed
 * pieces first, then its last lots. The two cost what the one did. Returns the new move.
 */
function splitMove(db, mv, qty) {
  let need = round3(qty);
  const part = { ...mv, id: `${mv.id}-r${(db.stockMoves || []).filter((x) => x.splitFrom === mv.id).length + 1}`, qty: need, cost: 0, lots: [], splitFrom: mv.id };
  delete part.owed;
  delete part.owedUnit;
  if (mv.owed > 1e-9) {
    const t = round3(Math.min(mv.owed, need));
    Object.assign(part, { owed: t, owedUnit: mv.owedUnit || 0 });
    part.cost += t * (mv.owedUnit || 0);
    mv.owed = round3(mv.owed - t);
    need = round3(need - t);
  }
  for (let i = (mv.lots || []).length - 1; i >= 0 && need > 1e-9; i -= 1) {
    const u = mv.lots[i];
    const t = round3(Math.min(u.qty, need));
    part.lots.unshift({ ...u, qty: t });
    part.cost += t * u.unitCost;
    u.qty = round3(u.qty - t);
    need = round3(need - t);
    if (u.qty <= 1e-9) mv.lots.splice(i, 1);
  }
  part.cost = round2(part.cost);
  mv.cost = round2(mv.cost - part.cost);
  mv.qty = round3(mv.qty - qty);
  if (!(mv.owed > 1e-9)) { delete mv.owed; delete mv.owedUnit; }
  db.stockMoves.push(part);
  return part;
}
/** A stock move taken back: what it took goes back into the lots it came from; pieces it owed are no longer owed. */
function undoMove(db, mv, at) {
  for (const u of mv.lots || []) {
    const lot = (db.stockLots || []).find((l) => l.id === u.lotId);
    if (lot && !lot.void) lot.left = round3(lot.left + u.qty);
  }
  Object.assign(mv, { undone: { at }, owed: 0 });
  return mv;
}
/**
 * Management takes back a waste entry or a count (owner's decision, 29 Nov). Waste: its pieces go back to stock. A
 * count: a shortage's pieces go back; a surplus's lot leaves (pieces already used from it are owed again). The count
 * itself leaves the list. Returns what was taken back, or null.
 */
function undoWaste(db, moveId, at) {
  // (wh: waste from a warehouse note (WST, a workshop's gap, a remade item's workshop pieces) is not taken back here:
  // its note would still say it happened, and pieces at a workshop would be left with no note to move them.)
  const mv = (db.stockMoves || []).find((x) => x.id === moveId && x.kind === 'waste' && !x.undone && !x.noteId);
  return mv ? undoMove(db, mv, at) : null;
}
function undoCount(db, countId, at) {
  // (wh: a count from a warehouse note (the first count, a CNT) is not taken back here, as waste above.)
  const i = (db.stockCounts || []).findIndex((c) => c.id === countId && !c.noteId);
  if (i < 0) return null;
  const c = db.stockCounts[i];
  const out = (db.stockMoves || []).find((x) => x.id === `${countId}-out` && !x.undone);
  if (out) undoMove(db, out, at);
  const lot = (db.stockLots || []).find((l) => l.id === `${countId}-in` && !l.void);
  if (lot) voidLots(db, [lot], at);
  db.stockCounts.splice(i, 1);
  return c;
}
/** What an item's materials cost (its 'use' moves), or null when none were taken. */
function itemMaterialCost(db, itemId) {
  const moves = (db.stockMoves || []).filter((x) => x.itemId === itemId && x.kind === 'use' && !x.undone);
  return moves.length ? round2(moves.reduce((n, x) => n + x.cost, 0)) : null;
}
/** A product's material cost for one piece today (for the product cost view): the price the next pieces would cost. */
// (ni: its blanks per piece; an old per-side line counts for nothing, as planForItem. §3.3 point 2.)
function recipeCost(db, productId) {
  const recipe = ((db.recipes || {})[productId] || []).filter((r) => r.per !== 'side');
  let total = 0;
  const parts = recipe.map((r) => {
    const m = materialOf(db, r.materialId);
    const lot = lotsOf(db, r.materialId)[0];
    const unit = lot && stockOf(db, r.materialId).qty > 1e-9 ? lot.unitCost : zeroStockCost(db, m || { id: r.materialId });
    const qty = r.qty;
    total += qty * unit;
    return { materialId: r.materialId, qty: round3(qty), unitCost: unit, cost: round2(qty * unit), fromStock: Boolean(lot && stockOf(db, r.materialId).qty > 1e-9) };
  });
  return { total: round2(total), parts };
}
/** Materials at or under their warning level (never a block). */
// (wh: what is at our warehouse: our pieces at a workshop can't be used for another order.)
// wh: phase 2, stage 4: what all our open places hold together, against the company-wide level (one place: `main`, as before).
const ourQty = (db, id) => require('./wh-places').liveIds(db).reduce((n, p) => n + stockOf(db, id, { placeId: p }).qty, 0); // wh:
const lowStock = (db) => (db.materials || []).filter((m) => !m.archived && m.lowAt != null).map((m) => ({ ...m, stock: Math.round(ourQty(db, m.id) * 1000) / 1000 })).filter((m) => m.stock <= m.lowAt); // wh:

module.exports = {
  UNITS, qtyOf, priceOf, cleanMaterial, materialOf, listedHigh, lastPaid, zeroStockCost, addLot, consume, stockOf, countStock,
  cleanRecipe, useForItem, itemBack, itemMaterialCost, recipeCost, lowStock, voidBillLots, lotsOf, undoMove, undoWaste, undoCount,
  // wh: «المخزن»
  MAIN, variantOf, placeOf, inSlot, transfer, variantKey, byVariant, modeOfVariant, itemLines, voidLots, repriceLot, familyOf, splitLot, planForItem,
  tookFor, splitMove,
};
