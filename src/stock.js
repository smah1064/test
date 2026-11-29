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

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const UNITS = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
/** A quantity: up to 3 decimals (0.25 m of film), Arabic or English digits; undefined when it isn't one. */
function qtyOf(v, { min = 0.001, max = 1e7 } = {}) {
  if (typeof v !== 'number' && typeof v !== 'string') return undefined;
  const s = typeof v === 'string' ? v.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[,٬\s]/g, '') : v;
  if (s === '') return undefined;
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
  return { material: { name, unit: b.unit, lowAt, suppliers, ...(text(b.note, 200) ? { note: text(b.note, 200) } : {}), ...(b.archived === true ? { archived: true } : {}) } };
}
const materialOf = (db, id) => (db.materials || []).find((m) => m.id === id) || null;
/** The highest price on the suppliers' lists, or null. */
const listedHigh = (m) => (m && m.suppliers && m.suppliers.length ? Math.max(...m.suppliers.map((s) => s.price)) : null);
/** What the newest lot from a bill cost, or null. */
function lastPaid(db, materialId) {
  const lots = (db.stockLots || []).filter((l) => l.materialId === materialId && l.source === 'bill' && !l.void);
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
const lotsOf = (db, materialId) => (db.stockLots || []).filter((l) => l.materialId === materialId && !l.void && l.left > 1e-9)
  .sort((a, b) => a.date.localeCompare(b.date) || String(a.createdAt).localeCompare(String(b.createdAt)));
/**
 * Stock in: a lot of `qty` at `unitCost`. Pieces used while there was none (owed) are taken from it first, oldest
 * first, and their cost put right to this lot's price. Returns the lot.
 */
function addLot(db, { materialId, qty, unitCost, date, source, billId = null, partyId = null, at, id }) {
  db.stockLots ||= [];
  const lot = { id, materialId, qty: round3(qty), left: round3(qty), unitCost: round2(unitCost), date, source, ...(billId ? { billId } : {}), ...(partyId ? { partyId } : {}), createdAt: at };
  db.stockLots.push(lot);
  for (const mv of (db.stockMoves || []).filter((x) => x.materialId === materialId && x.owed > 1e-9 && !x.undone).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))) {
    if (lot.left <= 1e-9) break;
    const take = round3(Math.min(lot.left, mv.owed));
    mv.cost = round2(mv.cost + take * (lot.unitCost - mv.owedUnit));
    mv.owed = round3(mv.owed - take);
    mv.lots = [...(mv.lots || []), { lotId: lot.id, qty: take, unitCost: lot.unitCost, later: true }];
    lot.left = round3(lot.left - take);
  }
  return lot;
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
    out.push({ materialId: x.materialId, qty, per: x.per === 'side' ? 'side' : 'piece' });
  }
  return { recipe: out };
}
/**
 * An item done: its product's recipe taken from stock (once; a redo after it was done takes again, as waste of the
 * first). Returns the moves made (none without a recipe, or when already taken).
 */
function useForItem(db, item, { pieces, sides, date, at, newId, orderNo, by = null }) {
  const recipe = (db.recipes || {})[item.productId] || [];
  if (!recipe.length) return [];
  if ((db.stockMoves || []).some((x) => x.itemId === item.id && x.kind === 'use' && !x.undone)) return [];
  return recipe.map((r) => consume(db, { materialId: r.materialId, qty: r.qty * Math.max(1, pieces) * (r.per === 'side' ? Math.max(1, sides) : 1), kind: 'use', date, at, id: newId(), itemId: item.id, orderNo, by }));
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
  cleanRecipe, useForItem, itemMaterialCost, recipeCost, lowStock,
};
