'use strict';

/**
 * «المخزن» stage 2: stock out (Management's decisions 8, 9, 11, 13 and 21, 2 Dec 2026, #202; plan §3.3.2, §3.3.3 and
 * §3.4; docs/warehouse/decisions.md W-37 to W-41; how it works: docs/warehouse/how-it-works.md §8).
 *
 *  - Reserved: a paid order's item not cancelled, not done and not yet issued holds what its product's recipe takes
 *    (src/stock.js planForItem: per size × colour, never a line the workshop brings). Worked out from the orders each
 *    time, never stored, so it can't drift. Available = on our shelf − reserved.
 *  - «مستني الخامة» (waiting for stock): the shelf is given to the oldest orders first; an item whose share isn't on
 *    the shelf waits. Never a block (decision 21): it is shown, and the item can still be made.
 *  - Issue to packing «إذن صرف» (OUT-…, #300, no printing in house): the storekeeper (or the Operations cover) gives a
 *    plain item (a blank sold as it is) its pieces for our packing table, in their name. A made job (anything with a
 *    design: it is made at a printer or workshop) is never issued: its blanks leave on the hand-over slip with «إرسال
 *    للمطبعة/الورشة» (src/wh-house.js); the route refuses it ('whIssueMade'). When an item is done nothing more is
 *    taken. An item done with nothing issued is still taken (work never stops) and shows as «اتصرف بدون إذن» until
 *    the storekeeper confirms it (an OUT note after the fact).
 *  - Bulk issue (BLK-…), W-95 (the owner's rule and answers of 3 Dec 2026, #202; there is no printing in house, so no
 *    printing room): «صرف مستلزمات إنتاج», production supplies (thread, paper rolls, film, ink…) handed to a printer or
 *    workshop by name, count as spent that day on that house's work, at their first in, first out cost, on the used
 *    account of their kind (src/material-kinds.js USED_ACCOUNT.supply, 5110), the move naming the house (`partyId`,
 *    `houseId`); «صرف تغليف», packaging for our own packing, on 5150 (W-77). Blanks are never issued in bulk: they go
 *    with an order (an OUT note, or a hand-over slip to a workshop). What a house gives back
 *    («رجوع مستلزمات», a BLK note marked `back`) goes back into stock at the cost it went out at: Dr stock / Cr the
 *    used account, on the day it came back.
 *  - «قائمة الشراء» (to buy): every size × colour bought per order that paid orders need, and every stocked one at or
 *    under its warning level or short for paid orders; with the orders and the usual supplier. Ordering happens
 *    outside the system (decision 13).
 *
 * Pure functions on the shop's data (`db`); the routes (src/warehouse-routes.js) run the changes inside store.mutate.
 * `open`: the order items to be made, from src/app.js (wh: wiring): [{ order, item, args: { pieces, sides, atHouse } }].
 */
const stock = require('./stock');
const wh = require('./warehouse');
const whHouse = require('./wh-house');
const places = require('./wh-places');
const ledger = require('./ledger');
const kinds = require('./material-kinds');

const MAIN = stock.MAIN;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const L = (en, ar) => ({ en, ar });
/**
 * W-95: where a bulk issue goes: production supplies to a printer or workshop named (`house`), packaging to our packing
 * table (`packing`). Notes before 3 Dec 2026 may say `printing` (the printing room there no longer is): read only.
 */
const BULK_TO = ['house', 'packing'];
/** The kind each bulk destination takes. */
const BULK_KIND = { house: 'supply', packing: 'packaging' };
/** Where an issue note's pieces went, when said (W-67): the packing table (no printing room, W-95). */
const ISSUE_TO = ['packing'];
/**
 * W-77, W-95: where a bulk issue's cost goes, per kind of stock item: the one table, src/material-kinds.js USED_ACCOUNT
 * (production supplies 5110, packaging 5150).
 */
const BULK_ACCOUNT = { supply: kinds.usedAccount('supply'), packaging: kinds.usedAccount('packaging') }; // (for reading only: the books pick it by kind)

/**
 * #300 (no printing in house): is an order item a made job (made at a printer or workshop, so its blanks leave on the
 * hand-over slip, never from «صرف»)? Everything but a plain item: a blank sold as it is (`kind`/`process` 'blank', or a
 * design of kind 'blank', src/app.js /api/blanks).
 */
function madeJob(db, item) {
  if (!item) return false;
  if (item.kind === 'blank' || item.process === 'blank') return false;
  const d = item.designId ? (db.designs || {})[item.designId] : null;
  return !(d && d.kind === 'blank');
}
/** Has an item taken its materials (issued, or done)? (Not the good pieces a workshop gave back: src/stock.js tookFor.) */
const taken = stock.tookFor;
/** The line a plan's piece is kept under: its size × colour, or '' (an item not kept per size × colour). */
const keyOf = (x) => (typeof x.variantId === 'string' ? x.variantId : '');

/**
 * What paid items hold: { byMaterial: Map(materialId → { [variantId]: qty }), byPlace: Map(placeId → the same),
 * items: [{ order, item, lines, place }] } (items oldest order first, each with its plan). Items already issued or done
 * hold nothing (their pieces left the shelf). Phase 2 (W-84, W-90 point 2): each item is reserved at the production
 * place of the day its order was paid (src/wh-places.js orderPlace); `byMaterial` adds every place up.
 */
function reservations(db, open) {
  const byMaterial = new Map();
  const byPlace = new Map();
  const items = [];
  // (No printing in house, stage 2 (pictures 1a / 1b): a slip waiting for «سلّم» holds its pieces for its jobs at its own
  // place, e.g. Nasr City's slip for the 6 its storekeeper hands over; the rest of the item at the place it is reserved at.)
  const waiting = new Map();
  for (const ho of whHouse.pendingSlips(db)) {
    for (const l of ho.lines || []) {
      const id = whHouse.ownerOf(ho, l).itemId;
      if (!waiting.has(id)) waiting.set(id, []);
      waiting.get(id).push({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, place: whHouse.fromOf(ho) });
    }
  }
  for (const x of [...open].sort((a, b) => String(a.order.createdAt).localeCompare(String(b.order.createdAt)) || (a.order.items || []).indexOf(a.item) - (b.order.items || []).indexOf(b.item))) {
    if (taken(db, x.item.id)) continue;
    // (Stage 3: less what was handed over to a workshop for it, W-44.)
    const plan = whHouse.planLeft(db, x.item, x.args);
    if (!plan.length) continue;
    const place = places.orderPlace(db, x.order);
    const lines = splitAt(plan, waiting.get(x.item.id) || [], place);
    for (const l of lines) {
      const p = l.place || place;
      if (!byPlace.has(p)) byPlace.set(p, new Map());
      for (const map of [byMaterial, byPlace.get(p)]) {
        if (!map.has(l.materialId)) map.set(l.materialId, {});
        const r = map.get(l.materialId);
        r[keyOf(l)] = round3((r[keyOf(l)] || 0) + l.qty);
      }
    }
    items.push({ order: x.order, item: x.item, lines, place });
  }
  return { byMaterial, byPlace, items };
}
/**
 * An item's plan with the part its waiting slips hold at another place: those lines say their `place`; the rest keep
 * the item's own (no `place`). A waiting slip never holds more than the item still takes.
 */
function splitAt(plan, waiting, place) {
  if (!waiting.length) return plan;
  const out = [];
  for (const l of plan) {
    let left = l.qty;
    for (const w of waiting) {
      if (w.materialId !== l.materialId || keyOf(w) !== keyOf(l) || !(w.qty > 1e-9) || !(left > 1e-9)) continue;
      const q = round3(Math.min(w.qty, left));
      w.qty = round3(w.qty - q);
      left = round3(left - q);
      if (w.place === place) out.push({ ...l, qty: q });
      else out.push({ ...l, qty: q, place: w.place });
    }
    if (left > 1e-9) out.push({ ...l, qty: left });
  }
  // (One line per piece and place, as before.)
  const merged = [];
  for (const l of out) {
    const same = merged.find((x) => x.materialId === l.materialId && keyOf(x) === keyOf(l) && (x.place || '') === (l.place || ''));
    if (same) same.qty = round3(same.qty + l.qty);
    else merged.push(l);
  }
  return merged;
}
/** What paid items hold at some of our places (a screen showing them): Map(materialId → { [variantId]: qty }). */
function reservedAt(res, at) {
  const out = new Map();
  for (const p of at) {
    for (const [mid, r] of res.byPlace.get(p) || []) {
      if (!out.has(mid)) out.set(mid, {});
      const o = out.get(mid);
      for (const [vid, q] of Object.entries(r)) o[vid] = round3((o[vid] || 0) + q);
    }
  }
  return out;
}
/**
 * «مستني الخامة»: Map(itemId → [{ materialId, variantId, short, elsewhere? }]): the items whose share of the shelf isn't
 * there, the shelf going to the oldest orders first. A stock item not kept per size × colour: its whole shelf.
 * Phase 2 (W-89): the shelf of the place the item is reserved at. When another of our places has the line free (its
 * shelf less its waiting waste and what its own orders hold), `elsewhere: [{ placeId, free }]` says so: a transfer to
 * suggest, never a block (W-84).
 */
function waitingItems(db, res) {
  const left = new Map();
  // (#222: less what waste waiting for Management holds: those pieces are no order's.)
  const held = new Map();
  const heldAt = (p) => { if (!held.has(p)) held.set(p, whHouse.wasteHeld(db, p)); return held.get(p); };
  const shelf = (placeId, materialId, variantId) => {
    const k = `${placeId}\u0000${materialId}\u0000${variantId === undefined ? '*' : variantId}`;
    if (!left.has(k)) left.set(k, round3(stock.stockOf(db, materialId, { variantId, placeId }).qty - ((heldAt(placeId).get(whHouse.keyOf(materialId, variantId)) || {}).qty || 0)));
    return k;
  };
  const out = new Map();
  const asked = [];
  for (const it of res.items) {
    const short = [];
    for (const l of it.lines) {
      // (Stage 2: a line a waiting slip holds at another of our places waits on that place's shelf.)
      const place = l.place || it.place || MAIN;
      const k = shelf(place, l.materialId, l.variantId);
      const has = Math.max(0, left.get(k));
      if (has + 1e-9 < l.qty) {
        const row = { materialId: l.materialId, variantId: keyOf(l), short: round3(l.qty - has) };
        short.push(row);
        asked.push({ row, place, variantId: l.variantId });
      }
      left.set(k, round3(left.get(k) - l.qty));
    }
    if (short.length) out.set(it.item.id, short);
  }
  // (Every item has taken its share by now: what is left at another place is free there.)
  const live = places.liveIds(db);
  if (live.length > 1) {
    for (const { row, place, variantId } of asked) {
      const there = live.filter((p) => p !== place).map((p) => ({ placeId: p, free: round3(left.get(shelf(p, row.materialId, variantId))) })).filter((x) => x.free > 1e-9);
      if (there.length) row.elsewhere = there;
    }
  }
  return out;
}

// ---------- Issue to packing (OUT, #300) ----------
/**
 * An item's materials issued (inside store.mutate): the same as when it is done (src/stock.js useForItem), now, with a
 * note in the person's name. Returns { note, moves } or { error } ('whIssued': already taken; 'whNothingToIssue';
 * 'whHandedOver': all it takes is with a workshop, or came back made).
 */
function issueItem(db, { order, item, args, date, at, by = null, newId, to = '', takenBy = null, productOf = null }) {
  return issueItems(db, { entries: [{ order, item, args }], date, at, by, newId, to, takenBy, productOf });
}
/**
 * Several items on one note «إذن صرف» (the picture's OUT note for three orders; W-67): every item checked before
 * anything changes (store.mutate keeps no copy to undo), then each takes its share, all under one note. Returns
 * { note, moves } or { error, itemId, orderNo } for the first item that can't be issued. `to`: our packing table (W-95:
 * no printing room); `takenBy`: who took the pieces (their name, as `by`; notes before #300 only: the route no longer
 * asks). `productOf`: the catalogue's product (to name a size × colour in a refusal). The route refuses made jobs
 * before this (#300, madeJob); this stays as it was, so notes from before #300 read and test the same.
 */
function issueItems(db, { entries, date, at, by = null, newId, to = '', takenBy = null, productOf = null }) {
  const plans = [];
  // (Phase 2, W-84: from the place the orders are reserved at; one note is one place's.)
  const placeId = entries.length ? places.orderPlace(db, entries[0].order) : MAIN;
  const held = whHouse.wasteHeld(db, placeId);
  for (const { order, item, args } of entries) {
    const fail = (error) => ({ error, itemId: item.id, orderNo: order.number });
    if (places.orderPlace(db, order) !== placeId) return fail('whIssueTwoPlaces');
    if (taken(db, item.id)) return fail('whIssued');
    // (No printing in house, stage 2: its blanks are on a slip waiting for «سلّم»: they go to the printer or workshop.)
    if (whHouse.pendingFor(db, item.id).length) return fail('whSlipWaiting');
    // (Stage 3: what a workshop holds for it, or gave back made, is not issued again: 'whHandedOver', W-44.)
    const plan = whHouse.planLeft(db, item, args);
    if (!plan.length) return fail(stock.planForItem(db, item, args).length ? 'whHandedOver' : 'whNothingToIssue');
    plans.push(plan);
    // (#222: not the pieces waste waiting for Management holds; the first item that would use them is named.)
    const h = whHouse.heldCheck(db, plans.flat(), productOf, held, placeId);
    if (h) return { ...h, itemId: item.id, orderNo: order.number };
  }
  const noteId = newId();
  const moves = [];
  const lines = [];
  entries.forEach(({ order, item, args }, i) => {
    const mine = stock.useForItem(db, item, { ...args, date, at, newId, orderNo: order.number, by, noteId, plan: plans[i], placeId });
    moves.push(...mine);
    for (const mv of mine) lines.push({ materialId: mv.materialId, variantId: stock.variantOf(mv), qty: mv.qty, ...(mv.owed > 0 ? { owed: mv.owed } : {}), ...(entries.length > 1 ? { itemId: item.id, orderNo: order.number } : {}) });
  });
  const one = entries.length === 1 ? { itemId: entries[0].item.id, orderNo: entries[0].order.number } : { items: entries.map((x) => ({ itemId: x.item.id, orderNo: x.order.number })) };
  const note = wh.addNote(db, { id: noteId, type: 'issue', ...one, lines, moveIds: moves.map((mv) => mv.id), date, at, status: 'done', ...(by ? { by } : {}), ...(ISSUE_TO.includes(to) ? { to } : {}), ...(takenBy ? { takenBy } : {}), ...(placeId !== MAIN ? { placeId } : {}) });
  return { note, moves };
}
/**
 * The paid items whose blank the workshop brings (a line in mode 'house', Management's decision 5): nothing to issue
 * for those lines, said on the production card (picture wh-4). `open`: [{ order, item, args }] as for reservations.
 * [{ itemId, orderNo, status, at, lines: [{ materialId, variantId, qty }] }], oldest order first.
 */
function houseBrings(db, open) {
  const out = [];
  for (const x of [...open].sort((a, b) => String(a.order.createdAt).localeCompare(String(b.order.createdAt)))) {
    if (taken(db, x.item.id)) continue;
    const recipe = (db.recipes || {})[x.item.productId] || [];
    const lines = [];
    for (const r of recipe) {
      if (r.per === 'side') continue;
      const m = stock.materialOf(db, r.materialId);
      if (!m) continue;
      const qty = r.qty * Math.max(1, x.args.pieces || 1);
      for (const l of stock.itemLines(m, x.item, qty)) if (stock.modeOfVariant(m, l.variantId) === 'house') lines.push({ materialId: r.materialId, variantId: typeof l.variantId === 'string' ? l.variantId : '', qty: round3(l.qty) });
    }
    if (lines.length) out.push({ itemId: x.item.id, orderNo: x.order.number, status: x.item.status, at: x.order.createdAt, lines });
  }
  return out;
}
/** When the warehouse started running each stock item (its first count): Map(materialId → at). */
function openedAt(db) {
  const out = new Map();
  for (const n of db.stockNotes || []) {
    if (n.type !== 'count' || !n.opening || n.status === 'cancelled') continue;
    for (const l of n.lines || []) if (!out.has(l.materialId) || n.at < out.get(l.materialId)) out.set(l.materialId, n.at);
  }
  return out;
}
/**
 * «اتصرف بدون إذن»: items done with nothing issued (their materials taken when they were done), for the stock items the
 * warehouse runs, since it started running them: [{ itemId, orderNo, at, lines: [{ materialId, variantId, qty, moveId }] }].
 * No printing in house (picture ni-w2, proposal 7, W-96): an item that went to a printer or workshop is flagged «اتسلّم
 * للمطبعة/الورشة من غير إيصال» instead (src/wh-noslip.js); here stay the ones that never went out (a plain blank, a gift).
 */
function usedWithoutNote(db) {
  const since = openedAt(db);
  const sentOut = require('./wh-noslip').sentOutIds(db);
  const out = new Map();
  for (const mv of db.stockMoves || []) {
    if (mv.kind !== 'use' || mv.undone || !mv.itemId || mv.noteId || !since.has(mv.materialId) || String(mv.createdAt) < since.get(mv.materialId)) continue;
    if (sentOut.has(mv.itemId)) continue;
    // (`by`: who marked it done, when known: «علّمها …» in picture wh-4.)
    // (Phase 2: `placeId` where it was taken, when not `main`.)
    if (!out.has(mv.itemId)) out.set(mv.itemId, { itemId: mv.itemId, orderNo: mv.orderNo || '', at: mv.createdAt, ...(mv.by ? { by: mv.by } : {}), ...(mv.note === 'gift' ? { gift: true } : {}), ...(mv.placeId && mv.placeId !== MAIN ? { placeId: mv.placeId } : {}), lines: [] });
    out.get(mv.itemId).lines.push({ materialId: mv.materialId, variantId: stock.variantOf(mv), qty: mv.qty, moveId: mv.id });
  }
  return [...out.values()].sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
/** The storekeeper confirms what an item took without a note: an OUT note after the fact. Returns the note, or null. */
function confirmUsed(db, itemId, { date, at, by = null, newId }) {
  const row = usedWithoutNote(db).find((x) => x.itemId === itemId);
  if (!row) return null;
  const noteId = newId();
  const ids = new Set(row.lines.map((l) => l.moveId));
  for (const mv of db.stockMoves) if (ids.has(mv.id)) mv.noteId = noteId;
  return wh.addNote(db, { id: noteId, type: 'issue', afterUse: true, itemId, orderNo: row.orderNo, lines: row.lines.map(({ moveId, ...l }) => l), moveIds: [...ids], usedAt: row.at, ...(row.by ? { usedBy: row.by } : {}), date, at, status: 'done', ...(by ? { by } : {}), ...(row.placeId ? { placeId: row.placeId } : {}) });
}

// ---------- Bulk issue (BLK) ----------
/** A printer or workshop as the hand-over slips pick it: by its party id ('h-…') or its printing house's id. */
const houseParty = (parties, id) => (id ? (parties || []).find((p) => p.kind === 'house' && !p.gone && (p.id === id || (p.houseId && p.houseId === id))) || null : null);
/**
 * Lines as sent ([{ materialId, variantId, qty }]), each of the kind `want` (W-95). Returns { lines } or { error, params }:
 * 'whBulkBlank' (a blank: it goes with an order), 'whBulkSupplyOnly' / 'whBulkPackOnly' (the
 * other kind: its own form).
 */
function bulkLines(db, list, { productOf, want }) {
  if (!Array.isArray(list) || !list.length || list.length > 100) return { error: 'whBulkEmpty' };
  const lines = [];
  for (const l of list) {
    if (!l || typeof l !== 'object') return { error: 'whVariant' };
    const m = stock.materialOf(db, String(l.materialId || ''));
    if (!m || m.archived) return { error: 'materialGone' };
    const kind = wh.kindOf(db, m);
    if (kind === 'blank' || kind === 'ready') return { error: 'whBulkBlank', params: { name: m.name } };
    if (kind !== want) return { error: want === 'supply' ? 'whBulkSupplyOnly' : 'whBulkPackOnly', params: { name: m.name } };
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const ids = wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).filter((x) => !x.gone).map((x) => x.id);
    if (!ids.includes(vid) || lines.some((x) => x.materialId === m.id && x.variantId === vid)) return { error: 'whVariant' };
    const q = whHouse.qtyFor(m, l.qty); // (#216: whole pieces)
    if (q.error) return q;
    lines.push({ materialId: m.id, variantId: vid, qty: q.qty });
  }
  return { lines };
}
/**
 * A bulk issue as sent (W-95): { to: 'house', houseId, lines, note? } (production supplies to that printer or
 * workshop) or { to: 'packing', lines, note? } (packaging, for us); lines: [{ materialId, variantId, qty }].
 * `productOf(id)`: the catalogue's product; `parties`: finance.partiesOf. Returns { to, party, lines, note } or { error }.
 */
function cleanBulk(db, body, { productOf, placeId = MAIN, parties = [] }) {
  const b = body && typeof body === 'object' ? body : {};
  if (!BULK_TO.includes(b.to)) return { error: 'whBulkTo' };
  const party = b.to === 'house' ? houseParty(parties, String(b.houseId || '')) : null;
  if (b.to === 'house' && !party) return { error: 'whBulkHouse' };
  const r = bulkLines(db, b.lines, { productOf, want: BULK_KIND[b.to] });
  if (r.error) return r;
  // (#222: not the pieces waste waiting for Management holds; phase 2: at the place it is given from, W-89.)
  const h = whHouse.heldCheck(db, r.lines, productOf, null, placeId);
  if (h) return h;
  return { to: b.to, party, lines: r.lines, note: text(b.note, 300) };
}
/** The fields that name a printer or workshop on a move and a note. */
const houseFields = (party) => (party ? { partyId: party.id, ...(party.houseId ? { houseId: party.houseId } : {}) } : {});
/**
 * A bulk issue, applied: each line used from our shelf (phase 2: at `placeId`), first in first out (never blocked: what
 * isn't there is owed), on the used account of its kind (W-95: supplies 5110, packaging 5150), naming the house.
 */
function applyBulk(db, { to, party = null, lines, note = '', date, at, by = null, newId, placeId = MAIN }) {
  const noteId = newId();
  const rows = lines.map((l) => {
    const m = stock.materialOf(db, l.materialId);
    // (An item kept per size × colour gives from the line named; any other from all it holds.)
    const mv = stock.consume(db, { materialId: l.materialId, qty: l.qty, kind: 'use', date, at, id: newId(), note: `bulk:${to}`, by, ...(stock.byVariant(m) ? { variantId: l.variantId } : {}), placeId });
    // (The books post it on its kind's accounts, src/ledger.js D-73: supplies to a house Dr 5110 / Cr 1330, named after it.)
    Object.assign(mv, { noteId, bulk: to, ...houseFields(party) });
    return { materialId: l.materialId, variantId: l.variantId, qty: l.qty, moveId: mv.id, ...(mv.owed > 0 ? { owed: mv.owed } : {}) };
  });
  return wh.addNote(db, { id: noteId, type: 'bulk', to, ...houseFields(party), lines: rows, date, at, status: 'done', ...(by ? { by } : {}), ...(note ? { note } : {}), ...(placeId !== MAIN ? { placeId } : {}) });
}

// ---------- What a printer or workshop gives back (W-95) ----------
/**
 * The production supplies given to a printer or workshop (`partyId`) and not given back yet, per move, newest first:
 * [{ move, left }], for one stock item (`materialId`; `variantId` undefined: any of its lines) or every one (null).
 */
function givenTo(db, partyId, materialId = null, variantId = undefined) {
  const back = new Map();
  for (const l of db.stockLots || []) if (l.source === 'houseBack' && !l.void && l.fromMove) back.set(l.fromMove, round3((back.get(l.fromMove) || 0) + l.qty));
  return (db.stockMoves || [])
    .filter((mv) => mv.kind === 'use' && !mv.undone && mv.bulk === 'house' && mv.partyId === partyId && (!materialId || mv.materialId === materialId) && (variantId === undefined || stock.variantOf(mv) === variantId))
    .map((move) => ({ move, left: round3(move.qty - (back.get(move.id) || 0)) }))
    .filter((x) => x.left > 1e-9)
    .sort((a, b) => String(b.move.createdAt).localeCompare(String(a.move.createdAt)));
}
/** What each printer or workshop holds of our production supplies (given, not back): [{ partyId, materialId, variantId, qty }]. */
function suppliesOut(db) {
  const by = new Map();
  const ids = new Set((db.stockMoves || []).filter((mv) => mv.bulk === 'house' && mv.partyId && !mv.undone).map((mv) => mv.partyId));
  for (const pid of ids) {
    for (const { move, left } of givenTo(db, pid)) {
      const vid = stock.variantOf(move);
      const k = [pid, move.materialId, vid].join('\u0000');
      const cur = by.get(k) || { partyId: pid, materialId: move.materialId, variantId: vid, qty: 0 };
      cur.qty = round3(cur.qty + left);
      by.set(k, cur);
    }
  }
  return [...by.values()];
}
/**
 * Production supplies given back by a printer or workshop, as sent: { houseId, lines: [{ materialId, variantId, qty }],
 * note? }: production supplies only, never more than the house holds from us of a line ('whBulkBackTooMany').
 * Returns { party, lines, note } or { error, params }.
 */
function cleanBulkBack(db, body, { productOf, parties = [] }) {
  const b = body && typeof body === 'object' ? body : {};
  const party = houseParty(parties, String(b.houseId || ''));
  if (!party) return { error: 'whBulkHouse' };
  const r = bulkLines(db, b.lines, { productOf, want: 'supply' });
  if (r.error) return r;
  for (const l of r.lines) {
    const m = stock.materialOf(db, l.materialId);
    const left = round3(givenTo(db, party.id, l.materialId, stock.byVariant(m) ? l.variantId : undefined).reduce((n, x) => n + x.left, 0));
    if (l.qty > left + 1e-9) return { error: 'whBulkBackTooMany', params: { name: whHouse.lineLabel(db, m, l.variantId, productOf), left } };
  }
  return { party, lines: r.lines, note: text(b.note, 300) };
}
/**
 * Given back, applied (inside store.mutate): each line back on our shelf (at `placeId`) at the cost it went out at, the
 * newest hand-out first: a lot per move it came from (`source: 'houseBack'`, `fromMove`), on its day. Returns the note
 * (BLK-…, marked `back`).
 */
function applyBulkBack(db, { party, lines, note = '', date, at, by = null, newId, placeId = MAIN }) {
  const noteId = newId();
  const rows = lines.map((l) => {
    const m = stock.materialOf(db, l.materialId);
    const vid = stock.byVariant(m) ? l.variantId : '';
    let need = l.qty;
    const lotIds = [];
    for (const { move, left } of givenTo(db, party.id, l.materialId, stock.byVariant(m) ? l.variantId : undefined)) {
      if (need <= 1e-9) break;
      const take = round3(Math.min(left, need));
      const unitCost = move.qty > 0 ? round2((Number(move.cost) || 0) / move.qty) : 0;
      const lot = stock.addLot(db, { materialId: l.materialId, qty: take, unitCost, date, source: 'houseBack', at, id: newId(), variantId: vid, placeId });
      Object.assign(lot, { noteId, fromMove: move.id, account: move.account || kinds.usedAccount('supply'), ...houseFields(party) });
      lotIds.push(lot.id);
      need = round3(need - take);
    }
    return { materialId: l.materialId, variantId: l.variantId, qty: l.qty, lotIds };
  });
  return wh.addNote(db, { id: noteId, type: 'bulk', to: 'house', back: true, ...houseFields(party), lines: rows, date, at, status: 'done', ...(by ? { by } : {}), ...(note ? { note } : {}), ...(placeId !== MAIN ? { placeId } : {}) });
}
// The books (W-95): supplies a printer or workshop gave back: Dr stock / Cr the used account they went out on, at their
// cost, on the day they came back (the stock account of their kind once the books have it, else 1300; likewise 5110).
ledger.addRule((db, out, ctx) => {
  const has = (code) => ledger.FIXED_CODES.has(code);
  const notes = new Map((db.stockNotes || []).filter((n) => n.type === 'bulk' && n.back).map((n) => [n.id, n]));
  for (const l of db.stockLots || []) {
    if (l.source !== 'houseBack' || l.void || l.voided) continue;
    const v = round2(l.qty * l.unitCost);
    if (!(v > 0)) continue;
    const n = notes.get(l.noteId);
    const no = n ? n.no : '';
    const acc = l.account && has(l.account) ? l.account : ledger.usedAccountOf(db, l.materialId);
    const stockAcc = ledger.stockAccountOf(db, l.materialId);
    const who = l.partyId ? ctx.partyName(l.partyId) : '';
    out.push(ledger.entry(`whb-${l.id}`, l.date, l.createdAt, { type: 'stockNote', id: l.noteId, no, materialId: l.materialId, ...(l.partyId ? { partyId: l.partyId } : {}) },
      L(`Production supplies back ${no} from ${who}: ${ctx.materialName(l.materialId)}`, `مستلزمات إنتاج رجعت ${no} من ${who}: ${ctx.materialName(l.materialId)}`),
      [ledger.dr(stockAcc, v), ledger.cr(acc, v)]));
  }
});

// ---------- To buy ----------
/** A stock item's usual supplier: the newest bill's, else the cheapest listed, else none. */
function usualSupplier(db, m) {
  const lots = (db.stockLots || []).filter((l) => l.materialId === m.id && l.source === 'bill' && !l.void && !l.voided && l.partyId);
  if (lots.length) return lots[lots.length - 1].partyId;
  const list = [...(m.suppliers || [])].sort((a, b) => a.price - b.price);
  return list.length ? list[0].partyId : null;
}
/**
 * «قائمة الشراء»: [{ materialId, variantId, why: 'perOrder'|'short'|'low', need, available, lowAt, orders, partyId }].
 * `rows`: the stock items as the screens show them (wh.itemRow, with what is reserved); `res`: reservations().
 * `need`: what paid orders need beyond the shelf (0 for a line that is only low).
 * Phase 2, stage 4 (W-90 point 6), with several places (`more`: { incoming(materialId, variantId), line(materialId,
 * variantId) → the refill's { transfers, left } or null, production }): what is on the way between our places counts
 * as available, a stocked line is low against the company-wide level, and each line adds `short` (where its quantity
 * starts: what is still short after the transfers), `forPlace` (the place that needs it) and `byTransfer`.
 */
function toBuy(db, rows, res, more = null) {
  const orders = new Map();
  for (const it of res.items) {
    for (const l of it.lines) {
      const k = `${l.materialId}\u0000${keyOf(l)}`;
      if (!orders.has(k)) orders.set(k, []);
      if (!orders.get(k).includes(it.order.number)) orders.get(k).push(it.order.number);
    }
  }
  const out = [];
  for (const r of rows) {
    if (r.archived) continue;
    const m = stock.materialOf(db, r.id);
    for (const l of r.lines) {
      if (l.mode === 'house' || l.gone) continue;
      const available = more ? round3(l.available + more.incoming(r.id, l.id)) : l.available;
      const need = round3(Math.max(0, -available));
      const low = more ? l.mode === 'stock' && l.lowAt != null && available <= l.lowAt : l.low;
      const why = l.mode === 'perOrder' ? (need > 0 ? 'perOrder' : null) : need > 0 ? 'short' : low ? 'low' : null;
      if (!why) continue;
      let extra = {};
      if (more) {
        const x = more.line(r.id, l.id);
        const left = x && x.left.length ? x.left : null;
        extra = {
          short: round3(Math.max(need, l.mode === 'stock' && l.lowAt != null ? l.lowAt - available : 0)),
          forPlace: left ? left.slice().sort((a, b) => b.qty - a.qty)[0].placeId : more.production,
          ...(x && x.transfers.length ? { byTransfer: x.transfers } : {}),
        };
      }
      out.push({ materialId: r.id, variantId: l.id, why, need, available, lowAt: l.lowAt == null ? null : l.lowAt, orders: orders.get(`${r.id}\u0000${l.id}`) || [], partyId: usualSupplier(db, m), ...extra });
    }
  }
  return out;
}

module.exports = { BULK_TO, BULK_KIND, ISSUE_TO, BULK_ACCOUNT, houseParty, givenTo, suppliesOut, cleanBulkBack, applyBulkBack, taken, madeJob, reservations, reservedAt, waitingItems, issueItem, issueItems, houseBrings, openedAt, usedWithoutNote, confirmUsed, cleanBulk, applyBulk, usualSupplier, toBuy };
