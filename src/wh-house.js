'use strict';

/**
 * «المخزن» stage 3: our blanks at printers & workshops (Management's decision 10, 2 Dec 2026, #202; plan §3.3.4 and
 * §3.8; docs/warehouse/decisions.md W-42 to W-47; how it works: docs/warehouse/how-it-works.md §5).
 *
 *  - Hand-over to a printer or workshop «تسليم للمطبعة/الورشة» (WS-…): made with a job's «إرسال للمطبعة/الورشة» panel, for one order item (and the
 *    job of its work plan); or with the send itself (picture ni-w1a): one slip for the blanks of one job or of several
 *    going to the same printer or workshop (`cleanSlip` / `applySlip`; such a slip has `jobs`, each line its job). Each line moves from our shelf to the workshop's place: the pieces stay ours (1300), at
 *    cost, never in the books (a transfer, W-27), shown «عند المطابع والورش» until they come back. Only what our shelf
 *    holds can be handed over: the slip is signed for pieces given (W-43).
 *  - A slip that waits for «سلّم» (stage 2, W-97): made with a send by someone without the tick, or for another place
 *    covering a shortfall (`status: 'pending'`, `waits`): nothing moves until the place's storekeeper hands it over
 *    (`handPending`). It isn't pieces at the printer or workshop (`liveSlip`); its lines stay reserved at its place.
 *  - Free at the printer or workshop (stage 3, W-98): a cancelled order's pieces still there count first for the next job
 *    sent there: set aside on the slip they are on (`asides`, `setAside`), nothing moved; a slip's rows (`rowsOf`) say
 *    whose each piece is now.
 *  - Back from a workshop «استلام من ورشة» (WR-…), against a hand-over, in one go or several: each line good / spoiled /
 *    missing, and unused (spares handed over and not needed, back on our shelf). Good: the order's pieces, made: used
 *    for its item there and then (as an item's materials: through 1320 until the order ships). Spoiled and missing: the
 *    gap, still at the workshop's place, waiting for Management.
 *  - The gap: the printer or workshop pays (Dr 2150 its account / Cr 1300 at the pieces' cost; on its statement it
 *    comes off what we owe it) or it is our waste (Dr 5400 / Cr 1300); for the whole gap at once, or line by line and
 *    piece by piece. No printing in house (Management, 3 Dec 2026; picture ni-w4a, W-93): the printer or workshop pays
 *    by default, booked as the return is saved (`decision.byDefault`), with no decision to wait for. Only Management
 *    changes it («خليها علينا», or piece by piece: `applyChange`), while its month is open. A gap saved before that
 *    waits for his decision as it did (W-10).
 *  - An item with a hand-over: the pieces handed over for it, and the good pieces that came back, count as given to it.
 *    It reserves, is issued, and takes when it is done only what is left of what it takes (`planLeft`); a remade item
 *    (its first pieces spoiled) takes again.
 *
 * Pure functions on the shop's data (`db`); the routes (src/warehouse-routes.js) run the changes inside store.mutate.
 */
const stock = require('./stock');
const wh = require('./warehouse');

const MAIN = stock.MAIN;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
/** What a workshop gives back, per line. */
const BACK_KINDS = ['good', 'spoiled', 'missing', 'unused'];
/** A line's key: its stock item and its size × colour ('' for an item not kept per size × colour). */
const keyOf = (materialId, variantId) => `${materialId}\u0000${typeof variantId === 'string' ? variantId : ''}`;
/** The size × colour to take from: the line's for an item kept that way, any (all it holds) for another. */
const slotVariant = (m, variantId) => (stock.byVariant(m) ? variantId : undefined);
const name2 = (v) => (v && typeof v === 'object' ? { en: String(v.en || v.ar || ''), ar: String(v.ar || v.en || '') } : { en: String(v || ''), ar: String(v || '') });
/**
 * A line in words for a message, both languages: «Tee blank · White M» / «تيشيرت سادة · أبيض M» (#220: «only 17 of the
 * T-shirt» didn't say which size and colour); the item's name as it is for an item with one line, or with no
 * catalogue to read.
 */
function lineLabel(db, m, variantId, productOf) {
  if (!m || !variantId || typeof productOf !== 'function' || !m.productId) return m ? m.name : '';
  const base = name2(m.name);
  const g = wh.gridOf(db, productOf(m.productId)).find((x) => x.id === variantId);
  const part = (l) => (g ? [g.color && g.color[l], g.size && g.size[l]].filter(Boolean).join(' ') : variantId);
  return { en: `${base.en} · ${part('en')}`, ar: `${base.ar} · ${part('ar')}` };
}

// ---------- Whole pieces (#216) ----------
/** #216: an item counted in pieces (or with no unit named) takes whole numbers; metres, litres, rolls…: decimals. */
const wholeOnly = (m) => !m || !m.unit || m.unit === 'piece';
/**
 * #216 (QA, 3 Dec 2026): a quantity typed for a stock item, the one rule for every warehouse quantity (receipts,
 * issues, hand-overs and what comes back, counts, waste, customer returns): stock.qtyOf (Arabic digits, `opts` min and
 * max), and a whole number for an item counted in pieces (2.5 T-shirts were received). Returns { qty } or { error }.
 */
function qtyFor(m, v, opts) {
  const qty = stock.qtyOf(v, opts);
  if (qty === undefined) return { error: 'badQty' };
  if (wholeOnly(m) && !Number.isInteger(qty)) return { error: 'whWhole', params: { name: m ? m.name : '' } };
  return { qty };
}

// ---------- Waste waiting for Management holds its pieces (#222) ----------
/**
 * #222 (QA, Management's fix of 3 Dec 2026): what waste waiting for Management holds on our shelf, as an issue would:
 * Map(line key → { materialId, variantId, qty, nos: ['WST-0004', …] }). Its pieces stay on the shelf until he decides,
 * but they are no one else's: not available for orders («مستني الخامة»), not for another waste, an issue, a hand-over
 * or a bulk issue, and not expected by a count. (Two waiting reports of 19 from 27 mugs, both approved, left −11.)
 */
function wasteHeld(db, placeId = MAIN) {
  // (Phase 2, stage 3: at the place the waste was reported; `placeId` may be a list, for a screen showing several.)
  const at = Array.isArray(placeId) ? placeId : [placeId];
  const out = new Map();
  for (const n of db.stockNotes || []) {
    if (n.type !== 'waste' || n.status !== 'waiting' || !at.includes(n.placeId || MAIN)) continue;
    for (const l of n.lines || []) {
      const k = keyOf(l.materialId, l.variantId);
      const cur = out.get(k) || { materialId: l.materialId, variantId: typeof l.variantId === 'string' ? l.variantId : '', qty: 0, nos: [] };
      cur.qty = round3(cur.qty + (Number(l.qty) || 0));
      if (!cur.nos.includes(n.no)) cur.nos.push(n.no);
      out.set(k, cur);
    }
  }
  return out;
}
/** The same per stock item, as the item's lines take it: Map(materialId → { [variantId]: qty }). */
function wasteByMaterial(held) {
  const out = new Map();
  for (const h of held.values()) {
    if (!out.has(h.materialId)) out.set(h.materialId, {});
    out.get(h.materialId)[h.variantId] = h.qty;
  }
  return out;
}
/**
 * #222: a line on our shelf at a place (phase 2; `main` by default): { shelf, held (by waste waiting), nos, free (shelf −
 * held) }. `held`: wasteHeld(db, placeId).
 */
function shelfFree(db, m, variantId, held, placeId = MAIN) {
  const shelf = stock.stockOf(db, m.id, { variantId: slotVariant(m, variantId), placeId }).qty;
  const h = held.get(keyOf(m.id, variantId)) || { qty: 0, nos: [] };
  return { shelf, held: h.qty, nos: h.nos, free: round3(shelf - h.qty) };
}
/** #222: asking for more than is free because waste waits on the line: the refusal, naming the line and the notes. */
const heldError = (db, m, variantId, f, productOf) => ({ error: 'whWasteHeld', params: { name: lineLabel(db, m, variantId, productOf), free: Math.max(0, f.free), held: f.held, nos: f.nos.join(', ') } });
/**
 * #222: lines that would take pieces from our shelf ([{ materialId, variantId, qty }], the same line summed): the first
 * that would use pieces held by waiting waste, as its refusal; else null. Nothing held on a line: as before (an issue or
 * a bulk issue never waits for stock, W-21).
 */
function heldCheck(db, lines, productOf, held = null, placeId = MAIN) {
  // (Phase 2, stage 3: the shelf of the place the pieces are taken from.)
  if (!held) held = wasteHeld(db, placeId);
  if (!held.size) return null;
  const want = new Map();
  for (const l of lines) {
    const k = keyOf(l.materialId, l.variantId);
    want.set(k, { ...l, qty: round3(((want.get(k) || {}).qty || 0) + l.qty) });
  }
  for (const l of want.values()) {
    const m = stock.materialOf(db, l.materialId);
    if (!m) continue;
    const f = shelfFree(db, m, l.variantId, held, placeId);
    if (f.held > 1e-9 && l.qty > f.free + 1e-9) return heldError(db, m, l.variantId, f, productOf);
  }
  return null;
}

// ---------- Reading ----------
const noteOf = (db, id, type) => (db.stockNotes || []).find((n) => n.id === id && n.type === type) || null;
/**
 * No printing in house (picture ni-w1a, proposal 3): one slip can carry the blanks of several jobs going to one printer
 * or workshop. Such a slip has `jobs` ([{ itemId, orderNo, jobId? }]) and each of its lines says its own `itemId`,
 * `orderNo` (and `jobId`); a slip for one job keeps them on the slip, as before. Who a line is for:
 */
const ownerOf = (ho, l) => (l && l.itemId ? { itemId: l.itemId, orderNo: l.orderNo || '', jobId: l.jobId || null } : { itemId: ho.itemId, orderNo: ho.orderNo, jobId: ho.jobId || null });
/** Whether a slip carries pieces for an item (stage 3, proposal 13: also pieces set aside on it for the item). */
const slipFor = (ho, itemId) => ho.itemId === itemId || (ho.lines || []).some((l) => l.itemId === itemId) || (ho.asides || []).some((a) => a.itemId === itemId);
/** The same line of a slip: the same piece (stock item and size × colour) for the same job. */
const sameRow = (a, b) => a.materialId === b.materialId && (a.variantId || '') === (b.variantId || '') && (a.itemId || '') === (b.itemId || '');
/**
 * A slip whose pieces went to the printer or workshop (some may still be there): not cancelled; not one still waiting
 * for the place's storekeeper to hand it over (stage 2, proposals 4 and 15: `status: 'pending'`, nothing moved yet);
 * not one made after the fact for a job done with no slip (stage 3, proposal 7: `afterUse`, its pieces were used when
 * the job was done).
 */
const liveSlip = (n) => Boolean(n && n.type === 'handover' && n.status !== 'cancelled' && n.status !== 'pending' && !n.afterUse);
/** An item's hand-overs (live slips), oldest first. */
const handoversOf = (db, itemId) => (db.stockNotes || []).filter((n) => liveSlip(n) && slipFor(n, itemId));
/** What came back against a hand-over (WR-…), oldest first. */
const backsOf = (db, handoverId) => (db.stockNotes || []).filter((n) => n.type === 'back' && n.handoverId === handoverId);
/**
 * A slip's rows now, each for one job: its lines, less the pieces set aside from them for another job going to the same
 * printer or workshop (stage 3, proposal 13: `asideOut`), and a row per job they were set aside for (`asideIn`, `asideAt`;
 * added to that job's own line when the slip already has one). Nothing moved: the pieces stay where they are.
 */
function rowsOf(ho) {
  const same = (r, a, itemId) => r.materialId === a.materialId && (r.variantId || '') === (a.variantId || '') && ownerOf(ho, r).itemId === itemId;
  const rows = (ho.lines || []).map((l) => ({ ...(l.itemId ? { itemId: l.itemId, orderNo: l.orderNo || '', ...(l.jobId ? { jobId: l.jobId } : {}) } : {}), materialId: l.materialId, variantId: l.variantId, qty: l.qty }));
  for (const a of ho.asides || []) {
    const src = rows.find((r) => same(r, a, a.fromItemId));
    if (src) Object.assign(src, { qty: round3(src.qty - a.qty), asideOut: round3((src.asideOut || 0) + a.qty) });
    const to = rows.find((r) => same(r, a, a.itemId));
    if (to) Object.assign(to, { qty: round3(to.qty + a.qty), asideIn: round3((to.asideIn || 0) + a.qty), asideAt: a.at });
    else rows.push({ itemId: a.itemId, orderNo: a.orderNo || '', ...(a.jobId ? { jobId: a.jobId } : {}), materialId: a.materialId, variantId: a.variantId, qty: a.qty, asideIn: a.qty, asideAt: a.at });
  }
  return rows;
}
/**
 * A hand-over's lines with what came back of each and what is still at the workshop (`left`); a slip for several jobs:
 * each line with its job (`itemId`, `orderNo`, `jobId`), and only one item's lines when `itemId` is given. Stage 3: the
 * pieces set aside on it for another job are that job's row (`rowsOf`).
 */
function linesLeft(db, ho, itemId = null) {
  const backs = backsOf(db, ho.id);
  return rowsOf(ho).filter((l) => !itemId || ownerOf(ho, l).itemId === itemId).map((l) => {
    const sum = Object.fromEntries(BACK_KINDS.map((k) => [k, 0]));
    for (const b of backs) for (const x of b.lines || []) if (sameRow(x, l)) for (const k of BACK_KINDS) sum[k] = round3(sum[k] + (Number(x[k]) || 0));
    const back = BACK_KINDS.reduce((n, k) => n + sum[k], 0);
    return { ...l, ...sum, left: round3(l.qty - back) };
  });
}
/**
 * Our pieces free at a printer or workshop (stage 3, proposal 13; picture ni-w6b): what is still there on our live slips
 * for a job that no longer needs it (`isFree(itemId)` says why: { cancelledAt } for an order cancelled, else null), the
 * oldest slip first: [{ hoId, hoNo, itemId, orderNo, materialId, variantId, left, ...why }].
 */
function freeAtHouse(db, partyId, isFree) {
  const out = [];
  for (const ho of db.stockNotes || []) {
    if (!liveSlip(ho) || ho.partyId !== partyId) continue;
    for (const l of linesLeft(db, ho)) {
      if (!(l.left > 1e-9)) continue;
      const own = ownerOf(ho, l);
      const why = isFree(own.itemId);
      if (why) out.push({ hoId: ho.id, hoNo: ho.no, itemId: own.itemId, orderNo: own.orderNo, materialId: l.materialId, variantId: l.variantId || '', left: l.left, ...why });
    }
  }
  return out;
}
/**
 * The pieces a job takes from our free ones at its printer or workshop first (stage 3, proposal 13): `need` [{ materialId,
 * variantId, qty }] against `free` (freeAtHouse; what is taken comes off it): [{ ...free row, take }], nothing moved.
 */
function takeFree(free, need) {
  const out = [];
  for (const l of need) {
    let want = round3(l.qty);
    for (const f of free) {
      if (!(want > 1e-9)) break;
      if (f.materialId !== l.materialId || f.variantId !== (l.variantId || '') || !(f.left > 1e-9)) continue;
      const take = round3(Math.min(want, f.left));
      f.left = round3(f.left - take);
      want = round3(want - take);
      out.push({ ...f, left: round3(f.left + take), take });
    }
  }
  return out;
}
/**
 * The free pieces set aside for a job (stage 3, proposal 13): on each slip that holds them, a row `asides` [{ id, itemId,
 * orderNo, jobId?, fromItemId, fromOrderNo, materialId, variantId, qty, date, at, by }]. No piece moves: they are that
 * job's now, at the same printer or workshop, and come back against the same slip. Returns the asides made, each with
 * its slip's number.
 */
function setAside(db, takes, { item, order, jobId = null, date, at, by = null, newId }) {
  const made = [];
  for (const t of takes) {
    const ho = noteOf(db, t.hoId, 'handover');
    if (!ho || !(t.take > 1e-9)) continue;
    const a = { id: newId(), itemId: item.id, orderNo: order.number, ...(jobId ? { jobId } : {}), fromItemId: t.itemId, fromOrderNo: t.orderNo, materialId: t.materialId, variantId: t.variantId, qty: t.take, date, at, ...(by ? { by } : {}) };
    (ho.asides ||= []).push(a);
    made.push({ ...a, hoId: ho.id, hoNo: ho.no, partyId: ho.partyId });
  }
  return made;
}
/** Hand-overs still out (something not back yet), oldest first. */
const openHandovers = (db) => (db.stockNotes || []).filter((n) => n.type === 'handover' && n.status === 'out');
/** Workshops' gaps waiting for Management's decision (WR-… notes), oldest first. */
const waitingGaps = (db) => (db.stockNotes || []).filter((n) => n.type === 'back' && n.status === 'waiting');

/**
 * What counts as given to an item already: Map(line key → qty): what is still at a workshop from its hand-overs, and
 * the good pieces a workshop gave back for it (used for it; a remade item's became waste and no longer count).
 */
function heldFor(db, itemId) {
  const out = new Map();
  const add = (k, q) => out.set(k, round3((out.get(k) || 0) + q));
  for (const ho of handoversOf(db, itemId)) for (const l of linesLeft(db, ho, itemId)) if (l.left > 1e-9) add(keyOf(l.materialId, l.variantId), l.left);
  for (const mv of db.stockMoves || []) if (mv.itemId === itemId && mv.kind === 'use' && mv.workshop && !mv.undone) add(keyOf(mv.materialId, stock.variantOf(mv)), mv.qty);
  return out;
}
/**
 * What an item still takes from our shelf (src/stock.js planForItem, less what was given to it through workshops, and
 * less what it took already: issued, or taken when it was done): [{ materialId, variantId, qty }]. The same list it
 * reserves, is issued and takes when it is done.
 */
function planLeft(db, item, args) {
  const plan = stock.planForItem(db, item, args);
  const held = heldFor(db, item.id);
  // (Review, 2 Dec: what it took counts too, so pieces handed over after it was issued are not counted twice.)
  for (const mv of db.stockMoves || []) if (mv.itemId === item.id && mv.kind === 'use' && !mv.undone && !mv.workshop && !mv.custBack) held.set(keyOf(mv.materialId, stock.variantOf(mv)), round3((held.get(keyOf(mv.materialId, stock.variantOf(mv))) || 0) + mv.qty));
  if (!held.size) return plan;
  return plan.map((l) => {
    const k = keyOf(l.materialId, l.variantId);
    const take = Math.min(held.get(k) || 0, l.qty);
    if (take > 0) held.set(k, round3(held.get(k) - take));
    return { ...l, qty: round3(l.qty - take) };
  }).filter((l) => l.qty > 1e-9);
}
/** What the lots at a place would cost for `qty` pieces, oldest first (the rest at the zero-stock price), without taking them. */
function costAt(db, materialId, { variantId, placeId }, qty) {
  let need = round3(qty);
  let cost = 0;
  for (const lot of stock.lotsOf(db, materialId, { variantId, placeId })) {
    if (need <= 1e-9) break;
    const take = Math.min(lot.left, need);
    cost += take * lot.unitCost;
    need = round3(need - take);
  }
  if (need > 1e-9) cost += need * stock.zeroStockCost(db, stock.materialOf(db, materialId) || { id: materialId });
  return round2(cost);
}

// ---------- Hand-over (WS) ----------
/**
 * Lines as sent ([{ materialId, variantId, qty }]): stock items the warehouse runs, sizes × colours of theirs, never one
 * the workshop brings. Returns { lines } or { error, params }.
 */
function cleanLines(db, list, { productOf, max = 60 }) {
  if (!Array.isArray(list) || !list.length || list.length > max) return { error: 'whHandoverEmpty' };
  const opened = wh.openedIds(db);
  const lines = [];
  for (const l of list) {
    if (!l || typeof l !== 'object') return { error: 'whVariant' };
    const m = stock.materialOf(db, String(l.materialId || ''));
    if (!m || m.archived) return { error: 'materialGone' };
    if (!opened.has(m.id)) return { error: 'whNotOpened', params: { name: m.name } };
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const ids = wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).filter((x) => !x.gone).map((x) => x.id);
    if (!ids.includes(vid) || lines.some((x) => x.materialId === m.id && x.variantId === vid)) return { error: 'whVariant' };
    if (stock.modeOfVariant(m, vid) === 'house') return { error: 'whHouseBrings', params: { name: m.name } };
    const q = qtyFor(m, l.qty);
    if (q.error) return q;
    lines.push({ materialId: m.id, variantId: vid, qty: q.qty });
  }
  return { lines };
}
/**
 * A hand-over as sent: { houseId, itemId, jobId?, due?, lines, note? }. `parties`: finance.partiesOf; `item` (found by
 * the route: a paid order's, not cancelled). Returns { party, lines, due, note } or { error, params }.
 */
function cleanHandover(db, body, { parties = [], productOf, placeId = MAIN }) {
  const b = body && typeof body === 'object' ? body : {};
  const party = parties.find((p) => p.kind === 'house' && !p.gone && (p.houseId === b.houseId || p.id === b.houseId));
  if (!party) return { error: 'whHandoverHouse' };
  if (b.due != null && b.due !== '' && !isDay(b.due)) return { error: 'badDate' };
  const r = cleanLines(db, b.lines, { productOf });
  if (r.error) return r;
  const supply = supplyIn(db, r.lines);
  if (supply) return supply;
  const short = shelfCheck(db, r.lines, { productOf, placeId });
  if (short) return short;
  return { party, lines: r.lines, due: b.due || null, note: text(b.note, 300) };
}
/**
 * W-95, the owner's rule of 3 Dec 2026: a slip is for the blanks that go with a job; production supplies go to a printer
 * or workshop through «صرف مستلزمات إنتاج», spent that day on its work. Null, or the refusal naming the first one.
 */
function supplyIn(db, lines) {
  const supply = lines.map((l) => stock.materialOf(db, l.materialId)).find((m) => m && m.kind === 'supply');
  return supply ? { error: 'whHandoverSupply', params: { name: supply.name } } : null;
}
/**
 * Only what our shelf holds: the workshop signs for pieces given, W-43; and not the pieces waste waiting holds, #222.
 * Phase 2, stage 3: the shelf of the place it goes out from, W-89. A slip for several jobs can list the same piece for
 * two of them: what they take together is checked. Returns null, or { error, params }.
 */
function shelfCheck(db, lines, { productOf, placeId = MAIN }) {
  const want = new Map();
  for (const l of lines) {
    const k = keyOf(l.materialId, l.variantId);
    want.set(k, { materialId: l.materialId, variantId: l.variantId, qty: round3(((want.get(k) || {}).qty || 0) + l.qty) });
  }
  const held = wasteHeld(db, placeId);
  for (const l of want.values()) {
    const m = stock.materialOf(db, l.materialId);
    const have = round3(stock.lotsOf(db, m.id, { variantId: slotVariant(m, l.variantId), placeId }).reduce((n, x) => n + x.left, 0));
    const h = held.get(keyOf(m.id, l.variantId));
    if (h && h.qty > 1e-9 && round3(have - h.qty) + 1e-9 < l.qty) return heldError(db, m, l.variantId, { free: round3(have - h.qty), held: h.qty, nos: h.nos }, productOf);
    // (#220: the line named: «only 17 of the T-shirt» read wrong with 1,900 T-shirts on the shelf.)
    if (have + 1e-9 < l.qty) return { error: 'whNotOnShelf', params: { name: lineLabel(db, m, l.variantId, productOf), have: Math.max(0, have) } };
  }
  return null;
}
/**
 * The send panel's slip (picture ni-w1a, proposals 1 and 3): the blanks going with one send to a printer or workshop, for
 * one job or several. `jobs`: [{ itemId, jobId? }] the route found (each a paid order's, not cancelled, not issued);
 * `body`: { houseId, due?, note?, lines: [{ itemId?, materialId, variantId, qty }] } (a line's `itemId` may be left out
 * with one job). Lines with no pieces are dropped (the panel's «٠» on a line). Returns { party, lines (each with its
 * `itemId`), due, note } or { error, params }; { lines: [] } when nothing is left to hand over.
 */
function cleanSlip(db, body, { jobs = [], parties = [], productOf, placeId = MAIN, noShelf = false }) {
  const b = body && typeof body === 'object' ? body : {};
  const party = parties.find((p) => p.kind === 'house' && !p.gone && (p.houseId === b.houseId || p.id === b.houseId));
  if (!party) return { error: 'whHandoverHouse' };
  if (b.due != null && b.due !== '' && !isDay(b.due)) return { error: 'badDate' };
  if (!Array.isArray(b.lines) || b.lines.length > 120 || !jobs.length) return { error: 'whHandoverEmpty' };
  const ids = jobs.map((j) => j.itemId);
  const byItem = new Map();
  for (const l of b.lines) {
    if (!l || typeof l !== 'object') return { error: 'whVariant' };
    const itemId = l.itemId == null || l.itemId === '' ? (ids.length === 1 ? ids[0] : null) : String(l.itemId);
    if (!itemId || !ids.includes(itemId)) return { error: 'whSlipJob' };
    if (Number(l.qty) === 0) continue;
    byItem.set(itemId, [...(byItem.get(itemId) || []), l]);
  }
  const lines = [];
  for (const [itemId, list] of byItem) {
    const r = cleanLines(db, list, { productOf });
    if (r.error) return r;
    for (const l of r.lines) lines.push({ itemId, ...l });
  }
  if (!lines.length) return { party, lines: [], due: b.due || null, note: text(b.note, 300) };
  const supply = supplyIn(db, lines);
  if (supply) return supply;
  // (Stage 2: `noShelf`, a slip that waits for «سلّم» and isn't checked now: the storekeeper's «سلّم» is.)
  if (noShelf) return { party, lines, due: b.due || null, note: text(b.note, 300) };
  const short = shelfCheck(db, lines, { productOf, placeId });
  if (short) return short;
  return { party, lines, due: b.due || null, note: text(b.note, 300) };
}
/**
 * A hand-over, applied: each line moved from our shelf (at `placeId`, phase 2: any of our places, W-89) to the workshop's
 * place. Returns the note (WS-…), which says the place it went out from when that isn't `main`.
 */
function applyHandover(db, { party, order, item, jobId = null, due = null, lines, note = '', date, at, by = null, newId, placeId = MAIN, waits = null }) {
  const noteId = newId();
  const rows = lines.map((l) => ({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, ...(waits ? {} : { moveId: moveOut(db, l, { party, placeId, date, at, by, newId, noteId }) }) }));
  return wh.addNote(db, {
    id: noteId, type: 'handover', partyId: party.id, houseId: party.houseId || null, itemId: item.id, orderNo: order.number, ...(jobId ? { jobId } : {}),
    ...(due ? { due } : {}), lines: rows, date, at, ...(waits ? { status: 'pending', waits } : { status: 'out' }), ...(by ? { by } : {}), ...(note ? { note } : {}), ...(placeId !== MAIN ? { placeId } : {}),
  });
}
/** A slip's line moved from our shelf (at `placeId`) to the printer's or workshop's place: the move's id. */
function moveOut(db, l, { party, placeId, date, at, by, newId, noteId }) {
  const m = stock.materialOf(db, l.materialId);
  const vid = slotVariant(m, l.variantId);
  return stock.transfer(db, { materialId: l.materialId, qty: l.qty, from: { variantId: vid, placeId }, to: { variantId: vid, placeId: party.id }, date, at, id: newId(), by, noteId }).id;
}
/**
 * The send panel's slip, applied (cleanSlip's lines): one job, a slip as before (applyHandover); several, one slip for
 * all of them, with `jobs` and each line's job. `jobs`: [{ order, item, jobId? }] in the order sent.
 */
function applySlip(db, { party, jobs, due = null, lines, note = '', date, at, by = null, newId, placeId = MAIN, waits = null }) {
  const used = jobs.filter((j) => lines.some((l) => l.itemId === j.item.id));
  if (used.length === 1) {
    const j = used[0];
    return applyHandover(db, { party, order: j.order, item: j.item, jobId: j.jobId || null, due, lines: lines.map(({ itemId, ...l }) => l), note, date, at, by, newId, placeId, waits });
  }
  const noteId = newId();
  const ownOf = new Map(used.map((j) => [j.item.id, { itemId: j.item.id, orderNo: j.order.number, ...(j.jobId ? { jobId: j.jobId } : {}) }]));
  const rows = lines.map((l) => ({ ...ownOf.get(l.itemId), materialId: l.materialId, variantId: l.variantId, qty: l.qty, ...(waits ? {} : { moveId: moveOut(db, l, { party, placeId, date, at, by, newId, noteId }) }) }));
  const own = [...ownOf.values()];
  return wh.addNote(db, {
    id: noteId, type: 'handover', partyId: party.id, houseId: party.houseId || null, itemId: own[0].itemId, orderNo: [...new Set(own.map((j) => j.orderNo))].join(', '), jobs: own,
    ...(due ? { due } : {}), lines: rows, date, at, ...(waits ? { status: 'pending', waits } : { status: 'out' }), ...(by ? { by } : {}), ...(note ? { note } : {}), ...(placeId !== MAIN ? { placeId } : {}),
  });
}
/**
 * Stage 2 (pictures 1a / 1b, proposals 4 and 15): a slip made with the send that waits for the place's storekeeper to
 * hand it over («سلّم»): `status: 'pending'`, nothing moved, and `waits` says why:
 *  - 'keeper': whoever sent has no «يسلّم للمطابع والورش ويستلم منها» there, so the slip goes to that place's storekeeper;
 *  - 'there': the sending place was short, and another of our places hands its pieces over itself, on its own slip;
 *  - 'stock': the sending place was short, and the pieces come to it by a transfer first; then it hands them over.
 * Its pieces are reserved for its jobs at its place (src/wh-issue.js reservations) until it is handed over or cancelled.
 */
const pendingSlips = (db) => (db.stockNotes || []).filter((n) => n.type === 'handover' && n.status === 'pending');
/** An item's slips waiting for «سلّم». */
const pendingFor = (db, itemId) => pendingSlips(db).filter((n) => slipFor(n, itemId));
/**
 * «سلّم»: a waiting slip handed over now, by `by`: only what its place's shelf holds (as any slip, W-43); each line moved
 * to the printer's or workshop's place. Who asked for it, and when, stay on it (`asked`); the slip's day is the day it
 * was handed over. The route checks its jobs are still open. Returns the note, or { error, params }.
 */
function handPending(db, ho, { date, at, by = null, newId, productOf = null }) {
  if (!ho || ho.status !== 'pending') return { error: ho && ho.status === 'cancelled' ? 'whHandoverCancelled' : 'whNotPending' };
  const placeId = fromOf(ho);
  const short = shelfCheck(db, ho.lines.map((l) => ({ materialId: l.materialId, variantId: l.variantId, qty: l.qty })), { productOf, placeId });
  if (short) return short;
  const party = { id: ho.partyId };
  for (const l of ho.lines) l.moveId = moveOut(db, l, { party, placeId, date, at, by, newId, noteId: ho.id });
  ho.asked = { at: ho.at, date: ho.date, ...(ho.by ? { by: ho.by } : {}), waits: ho.waits };
  Object.assign(ho, { status: 'out', at, date });
  if (by) ho.by = by;
  else delete ho.by;
  delete ho.waits;
  return ho;
}
/** The jobs a slip carries: [{ itemId, orderNo, jobId? }] (one for a slip made for one job). */
const jobsOf = (ho) => (ho.jobs && ho.jobs.length ? ho.jobs : [{ itemId: ho.itemId, orderNo: ho.orderNo, ...(ho.jobId ? { jobId: ho.jobId } : {}) }]);
/** The place a hand-over went out from (phase 2): `main` for every slip before the places. */
const fromOf = (ho) => (ho && ho.placeId) || MAIN;
/** What a workshop holds from us of a line now (its place). */
const atHouse = (db, placeId, materialId, variantId) => {
  const m = stock.materialOf(db, materialId);
  return round3(stock.lotsOf(db, materialId, { variantId: m ? slotVariant(m, variantId) : undefined, placeId }).reduce((n, x) => n + x.left, 0));
};
/** #220: «{place} holds only …»: the workshop's name when the route gives it ({ en, ar }), else «الورشة». */
const placeOr = (place) => (place ? name2(place) : { en: 'The printer or workshop', ar: 'المطبعة/الورشة' });
/**
 * A hand-over made by mistake, before anything came back: its pieces back on our shelf (phase 2: `to`, the place it went
 * out from unless the route says otherwise). Returns the note, or { error }.
 * `productOf` and `place` (the workshop's name): to name the line and the workshop in a refusal (#220).
 */
function cancelHandover(db, ho, { date, at, by = null, newId, productOf = null, place = null, to = fromOf(ho) }) {
  if (ho.status === 'cancelled') return { error: 'whHandoverCancelled' };
  // (Stage 2: a slip still waiting for «سلّم» moved nothing: it is only cancelled.)
  if (ho.status === 'pending') {
    Object.assign(ho, { status: 'cancelled', cancelled: { at, date, ...(by ? { by } : {}) }, waited: ho.waits });
    delete ho.waits;
    return ho;
  }
  if (backsOf(db, ho.id).length) return { error: 'whHandoverBack' };
  // (Stage 3, proposal 13: some of its pieces are another job's now; they come back against it, never by a cancel.)
  if ((ho.asides || []).length) return { error: 'whHandoverAside' };
  // (Checked before anything moves: only what the workshop's place holds can come back; a piece on the slip for two jobs,
  // both together.)
  const both = new Map();
  for (const l of ho.lines) both.set(keyOf(l.materialId, l.variantId), { ...l, qty: round3(((both.get(keyOf(l.materialId, l.variantId)) || {}).qty || 0) + l.qty) });
  for (const l of both.values()) {
    const have = atHouse(db, ho.partyId, l.materialId, l.variantId);
    if (have + 1e-9 < l.qty) {
      const m = stock.materialOf(db, l.materialId);
      return { error: 'whNotAtHouse', params: { name: lineLabel(db, m, l.variantId, productOf), place: placeOr(place), have: Math.max(0, have) } };
    }
  }
  for (const l of ho.lines) {
    const m = stock.materialOf(db, l.materialId);
    const vid = slotVariant(m, l.variantId);
    stock.transfer(db, { materialId: l.materialId, qty: l.qty, from: { variantId: vid, placeId: ho.partyId }, to: { variantId: vid, placeId: to }, date, at, id: newId(), by, noteId: ho.id });
  }
  Object.assign(ho, { status: 'cancelled', cancelled: { at, date, ...(by ? { by } : {}) } });
  return ho;
}

/**
 * Pieces back on our shelf for an item done meanwhile (its hand-over cancelled, or pieces back unused): when it was done
 * it took less from our shelf, as they were at the workshop for it. What it still takes of them is taken now, as when it
 * was done (`use`, no note: «اتصرف بدون إذن»). `lines`: [{ materialId, variantId, qty }] back. Returns the moves made.
 */
function takeBack(db, { order, item, args, lines, date, at, by = null, newId, placeId = MAIN }) {
  if (item.status !== 'printed' && item.status !== 'shipped') return [];
  const left = new Map(planLeft(db, item, args).map((l) => [keyOf(l.materialId, l.variantId), l]));
  const out = [];
  for (const l of lines) {
    const p = left.get(keyOf(l.materialId, l.variantId));
    const qty = round3(Math.min(p ? p.qty : 0, l.qty));
    if (!(qty > 1e-9)) continue;
    p.qty = round3(p.qty - qty);
    const m = stock.materialOf(db, l.materialId);
    out.push(stock.consume(db, { materialId: l.materialId, qty, kind: 'use', date, at, id: newId(), itemId: item.id, orderNo: order.number, by, variantId: slotVariant(m, l.variantId), placeId }));
  }
  return out;
}

// ---------- Back from a workshop (WR) ----------
/**
 * What came back as sent: { lines: [{ materialId, variantId, good, spoiled, missing, unused }], note? }: lines of the
 * hand-over, none counted more than is still out. Returns { lines, note } or { error, params }.
 */
function cleanBack(db, ho, body, { productOf = null, place = null } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  if (ho.status === 'cancelled') return { error: 'whHandoverCancelled' };
  if (ho.status === 'pending' || ho.afterUse) return { error: 'whHandoverNotOut' };
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 60) return { error: 'whBackEmpty' };
  const left = linesLeft(db, ho);
  const lines = [];
  // (A slip for several jobs: the same piece can be on it for two of them; what the workshop holds is checked for both.)
  const counted = new Map();
  for (const l of b.lines) {
    if (!l || typeof l !== 'object') return { error: 'whVariant' };
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const want = { materialId: l.materialId, variantId: vid, itemId: typeof l.itemId === 'string' ? l.itemId : '' };
    const out = left.find((x) => sameRow(x, want));
    if (!out || lines.some((x) => sameRow(x, want))) return { error: 'whVariant' };
    const row = { ...(out.itemId ? { itemId: out.itemId, orderNo: out.orderNo, ...(out.jobId ? { jobId: out.jobId } : {}) } : {}), materialId: out.materialId, variantId: vid };
    const m = stock.materialOf(db, out.materialId);
    for (const k of BACK_KINDS) {
      if (l[k] == null || l[k] === '') { row[k] = 0; continue; }
      const q = qtyFor(m, l[k], { min: 0 });
      if (q.error) return q;
      row[k] = q.qty;
    }
    const n = round3(BACK_KINDS.reduce((x, k) => x + row[k], 0));
    // (#220: the line named, and the workshop.)
    if (n > out.left + 1e-9) return { error: 'whBackTooMany', params: { name: lineLabel(db, m, vid, productOf), left: out.left } };
    const k = keyOf(out.materialId, vid);
    const have = round3(atHouse(db, ho.partyId, out.materialId, vid) - (counted.get(k) || 0));
    if (n > have + 1e-9) return { error: 'whNotAtHouse', params: { name: lineLabel(db, m, vid, productOf), place: placeOr(place), have: Math.max(0, have) } };
    counted.set(k, round3((counted.get(k) || 0) + n));
    if (n > 1e-9) lines.push(row);
  }
  if (!lines.length) return { error: 'whBackEmpty' };
  return { lines, note: text(b.note, 300) };
}
/**
 * What came back, applied. Good: used for the hand-over's item, from the workshop's place. Unused: back on our shelf
 * (phase 2: at `to`, any of our places; by default the one it went out from, W-89). Spoiled and missing: the gap (with its value),
 * charged to the printer or workshop at once (no printing in house, picture ni-w4a; Management can change it). Returns the note (WR-…), which says the
 * place it came back to when that isn't `main`; the hand-over is closed when nothing of it is out any more.
 */
function applyBack(db, ho, { lines, note = '', date, at, by = null, newId, to = fromOf(ho) }) {
  const noteId = newId();
  const place = ho.partyId;
  const rows = [];
  const gap = [];
  for (const l of lines) {
    const m = stock.materialOf(db, l.materialId);
    const vid = slotVariant(m, l.variantId);
    const row = { ...l };
    if (l.good > 0) {
      // (Used for the line's job: a slip for several jobs says whose each line is.)
      const own = ownerOf(ho, l);
      const mv = stock.consume(db, { materialId: l.materialId, qty: l.good, kind: 'use', date, at, id: newId(), itemId: own.itemId, orderNo: own.orderNo, by, variantId: vid, placeId: place });
      Object.assign(mv, { noteId, workshop: place });
      row.goodMoveId = mv.id;
    }
    if (l.unused > 0) row.unusedMoveId = stock.transfer(db, { materialId: l.materialId, qty: l.unused, from: { variantId: vid, placeId: place }, to: { variantId: vid, placeId: to }, date, at, id: newId(), by, noteId }).id;
    // (The gap is the printer's or workshop's pieces, whichever job they were for: one line per piece.)
    const was = gap.find((g) => g.materialId === l.materialId && (g.variantId || '') === (l.variantId || ''));
    if (round3(l.spoiled + l.missing) > 0) {
      if (was) Object.assign(was, { spoiled: round3(was.spoiled + l.spoiled), missing: round3(was.missing + l.missing) });
      else gap.push({ materialId: l.materialId, variantId: l.variantId, spoiled: l.spoiled, missing: l.missing });
    }
    rows.push(row);
  }
  // (What the gap is worth now: the pieces' cost at the workshop, first in first out.)
  for (const g of gap) g.cost = costAt(db, g.materialId, { variantId: slotVariant(stock.materialOf(db, g.materialId), g.variantId), placeId: place }, round3(g.spoiled + g.missing));
  const n = wh.addNote(db, {
    id: noteId, type: 'back', handoverId: ho.id, handoverNo: ho.no, partyId: place, houseId: ho.houseId || null, ...(ho.jobs ? { jobs: ho.jobs } : { itemId: ho.itemId }), orderNo: ho.orderNo,
    lines: rows, date, at, status: gap.length ? 'waiting' : 'done', ...(gap.length ? { gap: { lines: gap, pieces: round3(gap.reduce((x, g) => x + g.spoiled + g.missing, 0)), cost: round2(gap.reduce((x, g) => x + g.cost, 0)) } } : {}),
    ...(by ? { by } : {}), ...(note ? { note } : {}), ...(to !== MAIN ? { placeId: to } : {}),
  });
  if (linesLeft(db, ho).every((x) => x.left <= 1e-9)) ho.status = 'back';
  // (No printing in house, picture ni-w4a: the gap is the printer's or workshop's at once, Management can change it.)
  if (gap.length) applyDecision(db, n, { lines: gap.map((g) => ({ materialId: g.materialId, variantId: g.variantId, house: round3(g.spoiled + g.missing), waste: 0 })), date, at, newId, byDefault: true });
  return n;
}
/** A gap the printer or workshop pays by default (picture ni-w4a) that Management hasn't changed. */
const chargedByDefault = (n) => Boolean(n && n.type === 'back' && n.decision && n.decision.byDefault && !(n.decision.changes || []).length);
/** Management decided this gap himself, or changed the default: its photos are closed (#227). */
const decidedByMg = (n) => Boolean(n && n.type === 'back' && n.decision && !chargedByDefault(n));

// ---------- Management's decision on a gap ----------
/**
 * Management's decision as sent: { pays: 'house'|'waste' } for the whole gap, or { lines: [{ materialId, variantId,
 * house, waste }] } line by line (each line's house + waste = its spoiled + missing). Returns { lines } or { error }.
 */
function cleanDecision(note, body, db = null) {
  const b = body && typeof body === 'object' ? body : {};
  if (!note.gap || note.status !== 'waiting') return { error: 'whGapDecided' };
  const lost = (g) => round3(g.spoiled + g.missing);
  if (b.pays === 'house' || b.pays === 'waste') return { lines: note.gap.lines.map((g) => ({ materialId: g.materialId, variantId: g.variantId, house: b.pays === 'house' ? lost(g) : 0, waste: b.pays === 'waste' ? lost(g) : 0 })) };
  if (!Array.isArray(b.lines) || b.lines.length !== note.gap.lines.length) return { error: 'whGapLines' };
  const lines = [];
  for (const g of note.gap.lines) {
    const x = b.lines.find((y) => y && y.materialId === g.materialId && (typeof y.variantId === 'string' ? y.variantId : '') === g.variantId);
    if (!x) return { error: 'whGapLines' };
    // (#216: with the shop's data, an item counted in pieces is split in whole pieces.)
    const m = db ? stock.materialOf(db, g.materialId) : null;
    const one = (v) => { if (v == null || v === '') return 0; if (m) { const q = qtyFor(m, v, { min: 0 }); return q.error === 'whWhole' ? q : q.qty; } return stock.qtyOf(v, { min: 0 }); };
    const house = one(x.house);
    const waste = one(x.waste);
    for (const q of [house, waste]) if (q && q.error) return q;
    if (house === undefined || waste === undefined || Math.abs(house + waste - lost(g)) > 1e-9) return { error: 'whGapLines' };
    lines.push({ materialId: g.materialId, variantId: g.variantId, house, waste });
  }
  return { lines };
}
/**
 * The decision, applied: the workshop pays (a 'charge' move from its place: Dr 2150 its account / Cr 1300) and our waste
 * (a 'waste' move: Dr 5400 / Cr 1300), each at the pieces' cost (first in, first out at the workshop's place). Returns
 * the note, decided.
 */
function applyDecision(db, note, { lines, date, at, by = null, newId, byDefault = false }) {
  const place = note.partyId;
  // (Stored as `charged` (the workshop pays) and `wasted` (ours), pieces, with `chargedCost` and `wastedCost`, money.)
  const rows = lines.map((l) => {
    const m = stock.materialOf(db, l.materialId);
    const vid = slotVariant(m, l.variantId);
    const row = { materialId: l.materialId, variantId: l.variantId, charged: l.house, wasted: l.waste, chargedCost: 0, wastedCost: 0 };
    const said = `${note.no}${note.orderNo ? ` ${note.orderNo}` : ''}`;
    if (l.house > 0) {
      const mv = stock.consume(db, { materialId: l.materialId, qty: l.house, kind: 'charge', date, at, id: newId(), orderNo: note.orderNo, note: said, by, variantId: vid, placeId: place });
      Object.assign(mv, { noteId: note.id, partyId: place });
      Object.assign(row, { chargedMoveId: mv.id, chargedCost: mv.cost });
    }
    if (l.waste > 0) {
      const mv = stock.consume(db, { materialId: l.materialId, qty: l.waste, kind: 'waste', date, at, id: newId(), orderNo: note.orderNo, note: said, by, variantId: vid, placeId: place });
      mv.noteId = note.id;
      Object.assign(row, { wastedMoveId: mv.id, wastedCost: mv.cost });
    }
    return row;
  });
  note.status = 'done';
  note.decision = { date, at, ...(by ? { by } : {}), ...(byDefault ? { byDefault: true } : {}), lines: rows, chargedCost: round2(rows.reduce((n, r) => n + r.chargedCost, 0)), wastedCost: round2(rows.reduce((n, r) => n + r.wastedCost, 0)) };
  return note;
}

// ---------- Management changes a decided gap (no printing in house, picture ni-w4a) ----------
const sameLine = (a, b) => a.materialId === b.materialId && (a.variantId || '') === (b.variantId || '');
/** The stock moves of a gap's decision, of one line: the printer's or workshop's ('charge') and our waste ('waste'). */
const gapMoves = (db, note, line) => (db.stockMoves || []).filter((mv) => mv.noteId === note.id && !mv.undone && !mv.wasUse
  && (mv.kind === 'charge' || mv.kind === 'waste') && sameLine(mv, line));
/**
 * Management's change of a decided gap, as sent: { pays: 'house'|'waste' } or { lines: [{ materialId, variantId, house,
 * waste }] }, as cleanDecision. Returns { lines } or { error } ('whGapNotDecided': not decided yet; 'whGapSame': it is
 * booked so already).
 */
function cleanChange(note, body, db = null) {
  if (!note || note.type !== 'back' || !note.gap || !note.decision) return { error: 'whGapNotDecided' };
  const r = cleanDecision({ ...note, status: 'waiting' }, body, db);
  if (r.error) return r;
  const now = (l) => (note.decision.lines || []).find((x) => sameLine(x, l)) || { charged: 0 };
  if (r.lines.every((l) => Math.abs((Number(now(l).charged) || 0) - l.house) < 1e-9)) return { error: 'whGapSame' };
  return r;
}
/**
 * The change, applied: pieces move between the printer's or workshop's charge and our waste by changing their moves'
 * kind (a move carved in two when only some of its pieces change, `stock.splitMove`), so each keeps its pieces, its cost
 * and its day (the route checks that day's month is open). Each line's charged and wasted pieces and money, and the
 * totals, follow; `decision.changes` keeps who changed what, when. Returns the note.
 */
function applyChange(db, note, { lines, date, at, by = null }) {
  const was = (note.decision.lines || []).map((r) => ({ materialId: r.materialId, variantId: r.variantId, charged: r.charged || 0, wasted: r.wasted || 0 }));
  const rows = [];
  for (const l of lines) {
    const moves = gapMoves(db, note, l);
    const charged = round3(moves.filter((m) => m.kind === 'charge').reduce((n, m) => n + m.qty, 0));
    const flip = (from, to, qty) => {
      let need = round3(qty);
      for (const mv of moves.filter((m) => m.kind === from).reverse()) {
        if (need <= 1e-9) break;
        const part = mv.qty > need + 1e-9 ? stock.splitMove(db, mv, need) : mv;
        need = round3(need - part.qty);
        part.kind = to;
        if (to === 'charge') part.partyId = note.partyId;
        else delete part.partyId;
        part.changes = [...(part.changes || []), { at, from, ...(by ? { by } : {}) }];
      }
    };
    if (l.house < charged - 1e-9) flip('charge', 'waste', charged - l.house);
    if (l.house > charged + 1e-9) flip('waste', 'charge', l.house - charged);
    const now = gapMoves(db, note, l);
    const sum = (k, f) => now.filter((m) => m.kind === k).reduce((n, m) => n + m[f], 0);
    const row = { materialId: l.materialId, variantId: l.variantId, charged: round3(sum('charge', 'qty')), wasted: round3(sum('waste', 'qty')), chargedCost: round2(sum('charge', 'cost')), wastedCost: round2(sum('waste', 'cost')) };
    const first = (k) => (now.find((m) => m.kind === k) || {}).id;
    if (first('charge')) row.chargedMoveId = first('charge');
    if (first('waste')) row.wastedMoveId = first('waste');
    rows.push(row);
  }
  note.decision.lines = rows;
  note.decision.chargedCost = round2(rows.reduce((n, r) => n + r.chargedCost, 0));
  note.decision.wastedCost = round2(rows.reduce((n, r) => n + r.wastedCost, 0));
  note.decision.changes = [...(note.decision.changes || []), { date, at, ...(by ? { by } : {}), was }];
  return note;
}

// ---------- Count first (card 25, #288: a parcel with our blanks is counted by the storekeeper first) ----------
/** The same job: an item's own trip (no `jobId`), or one job of its work plan (a row names its own `jobId`). */
const sameJob = (own, itemId, jobId) => own.itemId === itemId && (own.jobId || null) === (jobId || null);
/** The jobs a slip's rows are for, each once: [{ itemId, orderNo, jobId }] (a slip for one job: that job). */
function slipOwners(ho) {
  const out = [];
  for (const r of rowsOf(ho)) {
    const own = ownerOf(ho, r);
    if (!out.some((x) => sameJob(x, own.itemId, own.jobId))) out.push(own);
  }
  return out;
}
/**
 * A job's blanks still out on slips handed over (`status: 'out'`; never one still waiting for «سلّم», nor one made
 * after the fact), at one printer or workshop when `partyId` is given ('h-…'), less the slip `except`: [{ ho, left }],
 * `left` the pieces of the job still there on it.
 */
function jobOut(db, { itemId, jobId = null, partyId = null, except = null }) {
  const out = [];
  for (const ho of openHandovers(db)) {
    if (!liveSlip(ho) || (partyId && ho.partyId !== partyId) || (except && ho.id === except)) continue;
    const left = round3(linesLeft(db, ho).filter((r) => sameJob(ownerOf(ho, r), itemId, jobId)).reduce((n, r) => n + Math.max(0, r.left), 0));
    if (left > 1e-9) out.push({ ho, left });
  }
  return out;
}
/**
 * Whether a job came back from the printer or workshop a slip went to, after the slip was handed over: its trip there
 * is back with us («استلمناها», or the storekeeper's count), or that trip is over (checked fine, or sent to be made
 * again). `trips`: { now (the trip at a printer or workshop now, or null), past ([] of trips kept) }.
 */
function cameBack(ho, { now = null, past = [] } = {}) {
  const there = (t) => t && `h-${t.houseId}` === ho.partyId;
  if (there(now)) return now.state === 'back';
  return (past || []).some((t) => there(t) && (t.state === 'done' || t.state === 'redo') && String(t.backAt || t.checkedAt || '') >= String(ho.at || ''));
}

/** A hand-over as the screens show it: its lines with what came back and what is left, and its returns. */
function handoverView(db, ho) {
  return { ...ho, lines: linesLeft(db, ho), backs: backsOf(db, ho.id).map((b) => ({ id: b.id, no: b.no, date: b.date, at: b.at, by: b.by || null, status: b.status })) };
}

module.exports = {
  BACK_KINDS, keyOf, ownerOf, slipFor, sameRow, jobsOf, wholeOnly, qtyFor, lineLabel, wasteHeld, wasteByMaterial, shelfFree, heldCheck,
  noteOf, liveSlip, handoversOf, backsOf, rowsOf, linesLeft, freeAtHouse, takeFree, setAside, openHandovers, waitingGaps, heldFor, planLeft, costAt, fromOf,
  cleanLines, supplyIn, shelfCheck, cleanHandover, applyHandover, cleanSlip, applySlip, pendingSlips, pendingFor, handPending, cancelHandover, takeBack, cleanBack, applyBack, cleanDecision, applyDecision, handoverView,
  chargedByDefault, decidedByMg, cleanChange, applyChange, sameJob, slipOwners, jobOut, cameBack,
};
