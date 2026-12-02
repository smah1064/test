'use strict';

/**
 * Materials and stock (the finance panel, part 3; owner's plan and decisions of 29 Nov 2026).
 *
 *  - A material (blank mugs, A4 paper, DTF film…) can be bought from several suppliers, each with its listed price.
 *  - Stock comes in with the bills (a bill line naming a material), in lots: each lot keeps what it cost.
 *  - Stock goes out first in, first out: a piece used costs what its lot cost (owner, 29 Nov).
 *  - Nothing ever stops printing: with no stock left, a piece is still used, at the highest listed price (or, with no
 *    list price, the last price paid), and put right to the next bill's price when it comes in (owner, 29 Nov).
 *  - A product's recipe says what one piece uses (per piece, or per printed side); when an item is done its materials
 *    are taken from stock and its real material cost is known.
 *  - Counts (Operations and Finance): the stock found; a shortage is taken as waste (oldest first), a surplus comes in
 *    at today's price. Low stock is a warning, never a block.
 *
 * Pure functions on the shop's data (`db`): the caller runs them inside store.mutate.
 */

const { amountText, commaAsDecimal } = require('../public/js/amount-text.js');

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
/** A material as sent: { name, unit, lowAt?, suppliers: [{ partyId, price }], note? }. */
function cleanMaterial(body, { parties = [] } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const name = text(b.name, 80);
  if (!name) return { error: 'materialName' };
  if (!UNITS.includes(b.unit)) return { error: 'materialUnit' };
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
  return { material: { name, unit: b.unit, lowAt, suppliers, ...(text(b.note, 200) ? { note: text(b.note, 200) } : {}), ...(b.archived === true ? { archived: true } : {}), ...(b.gift === true ? { gift: true } : {}) } };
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

// ---------- Lots, use, counts ----------
const lotsOf = (db, materialId) => (db.stockLots || []).filter((l) => l.materialId === materialId && !l.void && !l.voided && l.left > 1e-9)
  .sort((a, b) => a.date.localeCompare(b.date) || String(a.createdAt).localeCompare(String(b.createdAt)));
/**
 * Stock in: a lot of `qty` at `unitCost`. Pieces used while there was none (owed) are taken from it first, oldest
 * first, and their cost put right to this lot's price. Returns the lot.
 */
function addLot(db, { materialId, qty, unitCost, date, source, billId = null, partyId = null, at, id }) {
  db.stockLots ||= [];
  const lot = { id, materialId, qty: round3(qty), left: round3(qty), unitCost: round2(unitCost), date, source, ...(billId ? { billId } : {}), ...(partyId ? { partyId } : {}), createdAt: at };
  db.stockLots.push(lot);
  settleOwed(db, materialId);
  return lot;
}
/** Pieces used while there was none (owed), taken from the stock there is now, oldest first, at its price. */
function settleOwed(db, materialId) {
  for (const mv of (db.stockMoves || []).filter((x) => x.materialId === materialId && x.owed > 1e-9 && !x.undone).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))) {
    for (const lot of lotsOf(db, materialId)) {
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
function consume(db, { materialId, qty, kind, date, at, id, itemId = null, orderNo = null, note = '', by = null }) {
  const m = materialOf(db, materialId);
  let need = round3(qty);
  let cost = 0;
  const used = [];
  for (const lot of lotsOf(db, materialId)) {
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
  const mv = { id, materialId, kind, qty: round3(qty), cost: round2(cost), lots: used, ...(need > 1e-9 ? { owed: need, owedUnit } : {}), date, createdAt: at, ...(itemId ? { itemId } : {}), ...(orderNo ? { orderNo } : {}), ...(note ? { note } : {}), ...(by ? { by } : {}) };
  db.stockMoves.push(mv);
  return mv;
}
/** What is in stock (negative: pieces used that no bill has brought yet), and what it is worth. */
function stockOf(db, materialId) {
  const lots = (db.stockLots || []).filter((l) => l.materialId === materialId && !l.void);
  const left = lots.reduce((n, l) => n + l.left, 0);
  const owed = (db.stockMoves || []).filter((x) => x.materialId === materialId && x.owed > 1e-9 && !x.undone).reduce((n, x) => n + x.owed, 0);
  return { qty: round3(left - owed), value: round2(lots.reduce((n, l) => n + l.left * l.unitCost, 0)) };
}
/**
 * A count: the stock found. A shortage is waste (oldest first); a surplus comes in at the zero-stock price.
 * Returns { diff, move?, lot? }.
 */
function countStock(db, { materialId, counted, date, at, id, by = null, note = '' }) {
  const m = materialOf(db, materialId);
  const diff = round3(counted - stockOf(db, materialId).qty);
  db.stockCounts ||= [];
  db.stockCounts.push({ id, materialId, counted: round3(counted), diff, date, createdAt: at, ...(by ? { by } : {}), ...(note ? { note } : {}) });
  if (diff < -1e-9) return { diff, move: consume(db, { materialId, qty: -diff, kind: 'count', date, at, id: `${id}-out`, note, by }) };
  if (diff > 1e-9) {
    // (First settles pieces owed, as any stock coming in does; what is left is the surplus.)
    return { diff, lot: addLot(db, { materialId, qty: diff, unitCost: zeroStockCost(db, m || { id: materialId }), date, source: 'count', at, id: `${id}-in` }) };
  }
  return { diff: 0 };
}

// ---------- Recipes ----------
/** A product's recipe as sent: [{ materialId, qty, per: 'piece'|'side' }] (what one piece uses). */
function cleanRecipe(list, { materials = [] } = {}) {
  if (!Array.isArray(list) || list.length > 30) return { error: 'badRecipe' };
  const out = [];
  for (const x of list) {
    if (!x || !materials.some((m) => m.id === x.materialId && !m.archived)) return { error: 'badRecipe' };
    if (out.some((y) => y.materialId === x.materialId)) return { error: 'badRecipe' };
    const qty = qtyOf(x.qty, { min: 0.001, max: 1e5 });
    if (qty === undefined) return { error: 'badQty' };
    // (Blanks only: the mug, the T-shirt, per piece. Printing supplies are in the printing cost. Owner, 29 Nov.)
    if (x.per === 'side') return { error: 'recipeBlanksOnly' };
    out.push({ materialId: x.materialId, qty, per: 'piece' });
  }
  return { recipe: out };
}
/**
 * An item done: its product's recipe taken from stock (once; a redo after it was done takes again, as waste of the
 * first). Returns the moves made (none without a recipe, or when already taken).
 */
function useForItem(db, item, { pieces, sides, date, at, newId, orderNo, by = null, atHouse = false }) {
  const recipe = (db.recipes || {})[item.productId] || [];
  if (!recipe.length) return [];
  if ((db.stockMoves || []).some((x) => x.itemId === item.id && x.kind === 'use' && !x.undone)) return [];
  // Per printed side: nothing when nothing is printed (a plain or stitched-only item), and nothing when a printing
  // house printed it (it used its own film and ink; we pay it in its job charge). Review, 29 Nov.
  return recipe.filter((r) => r.per !== 'side' || (sides > 0 && !atHouse))
    .map((r) => consume(db, { materialId: r.materialId, qty: r.qty * Math.max(1, pieces) * (r.per === 'side' ? sides : 1), kind: 'use', date, at, id: newId(), itemId: item.id, orderNo, by }));
}
/**
 * An item that was done goes back to be made. Remade (a reason was given: the first try was spoiled): what it used
 * becomes waste, and the next time it is done it takes its materials again. Set back by mistake (no reason): what it
 * used goes back into the lots it came from (pieces owed are simply no longer owed). Returns how many moves changed.
 */
function itemBack(db, itemId, { remade, at, note = '' }) {
  let n = 0;
  for (const mv of (db.stockMoves || []).filter((x) => x.itemId === itemId && x.kind === 'use' && !x.undone)) {
    n += 1;
    if (remade) {
      Object.assign(mv, { kind: 'waste', wasUse: true, ...(note ? { note } : {}), changedAt: at });
      continue;
    }
    undoMove(db, mv, at);
  }
  return n;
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
  const mv = (db.stockMoves || []).find((x) => x.id === moveId && x.kind === 'waste' && !x.undone);
  return mv ? undoMove(db, mv, at) : null;
}
function undoCount(db, countId, at) {
  const i = (db.stockCounts || []).findIndex((c) => c.id === countId);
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
function recipeCost(db, productId, { sides = 1 } = {}) {
  const recipe = (db.recipes || {})[productId] || [];
  let total = 0;
  const parts = recipe.map((r) => {
    const m = materialOf(db, r.materialId);
    const lot = lotsOf(db, r.materialId)[0];
    const unit = lot && stockOf(db, r.materialId).qty > 1e-9 ? lot.unitCost : zeroStockCost(db, m || { id: r.materialId });
    const qty = r.qty * (r.per === 'side' ? Math.max(1, sides) : 1);
    total += qty * unit;
    return { materialId: r.materialId, qty: round3(qty), unitCost: unit, cost: round2(qty * unit), fromStock: Boolean(lot && stockOf(db, r.materialId).qty > 1e-9) };
  });
  return { total: round2(total), parts };
}
/** Materials at or under their warning level (never a block). */
const lowStock = (db) => (db.materials || []).filter((m) => !m.archived && m.lowAt != null).map((m) => ({ ...m, stock: stockOf(db, m.id).qty })).filter((m) => m.stock <= m.lowAt);

module.exports = {
  UNITS, qtyOf, priceOf, cleanMaterial, materialOf, listedHigh, lastPaid, zeroStockCost, addLot, consume, stockOf, countStock,
  cleanRecipe, useForItem, itemBack, itemMaterialCost, recipeCost, lowStock, voidBillLots, lotsOf, undoMove, undoWaste, undoCount,
};
