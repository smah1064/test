'use strict';

/**
 * «المخزن», no printing in house: a job done with no slip «خلصت» من غير إيصال (picture 2, `docs/warehouse/pictures/
 * ni-w2-noslip-*`, proposal 7; approved by Management on 3 Dec 2026, #202 / #240; docs/warehouse/noinhouse-pictures.md
 * §2, decisions W-93 and W-96; how it works: docs/warehouse/how-it-works.md, "Stock out").
 *
 *  - Every job goes to a printer or workshop. When one is marked done («استلمناها ← سليمة ✓») while its blanks had no
 *    hand-over slip, nothing stops (W-21): they are taken from the sending place's shelf exactly as before
 *    (src/stock.js useForItem: `use` moves with no note). Such an item, one that went to a printer or workshop (a trip:
 *    `houseDone`, `houseTrips`, `house`, or a job of its work plan; src/app.js keepTrip), is flagged «اتسلّم
 *    للمطبعة/الورشة من غير إيصال» (`list`) instead of «اتصرف بدون إذن»: src/wh-issue.js usedWithoutNote keeps only the
 *    items that never went out (a plain blank sold unprinted, a gift).
 *  - «أكّد: اعمل الإيصال بعد كده» (`confirm`): a hand-over slip (WS-…) made after the fact: `afterUse`, `done`, to the
 *    printer or workshop the job came back from, with the use moves on its lines (each move gets the slip's `noteId`,
 *    as «اتصرف بدون إذن»'s confirmation does). Nothing moves again; src/wh-house.js liveSlip leaves such a slip out of
 *    the pieces still at a printer or workshop.
 *  - «مش من رفنا» (`notOurs`): the printer or workshop used its own blanks (the use moves undone: the pieces are back on
 *    the shelf), or the pieces went from another of our places (undone here, taken there, and its slip made after the
 *    fact from there, in the same step). The books follow the moves (src/ledger.js): an undone move makes nothing.
 *
 * Pure functions on the shop's data (`db`); the routes (src/warehouse-routes.js, the block after «issue/confirm») check
 * who may, where, and the month, and run the changes inside store.mutate.
 */
const stock = require('./stock');
const wh = require('./warehouse');
const whOut = require('./wh-issue');

const MAIN = stock.MAIN;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const name2 = (v) => (v && typeof v === 'object' ? { en: String(v.en || v.ar || ''), ar: String(v.ar || v.en || '') } : { en: String(v || ''), ar: String(v || '') });

/** The server's messages for this part, both languages (added to src/i18n.js MESSAGES by the routes). */
const WORDS = {
  whNsGone: { en: 'Nothing was handed to a printer or workshop with no slip for that item (confirmed or put right already?).', ar: 'مفيش حاجة اتسلّمت للمطبعة/الورشة من غير إيصال للقطعة دي (اتأكدت أو اتصلّحت قبل كده؟).' },
  whNsClosed: { en: 'The pieces were taken in {month}, and that month is closed in the books: they can\'t go back now. Confirm them with the slip after the fact, or Management reopens the month in “Books setup”.', ar: 'القطع اتاخدت في {month}، والشهر ده مقفول في الدفاتر: مينفعش ترجع دلوقتي. أكّدها بإيصال بعد كده، أو الإدارة تفتح الشهر من «إعداد الدفاتر».' },
  whNsSamePlace: { en: 'Pick another of our places: the pieces were taken from this one.', ar: 'اختار مكان تاني من أماكننا: القطع اتاخدت من المكان ده.' },
};

// ---------- Which items went to a printer or workshop ----------
/** Every trip of an item to a printer or workshop (its own, kept ones, its work plan's jobs'), each with a `houseId`. */
function tripsOf(item) {
  if (!item) return [];
  const jobs = item.plan && Array.isArray(item.plan.jobs) ? item.plan.jobs : [];
  return [item.houseDone, item.house, ...(item.houseTrips || []), ...jobs.flatMap((j) => [j && j.house, ...((j && j.trips) || [])])].filter((t) => t && t.houseId);
}
/** Went to a printer or workshop (never a plain blank sold unprinted: made by nobody). */
const wentOut = (item) => Boolean(item) && item.kind !== 'blank' && tripsOf(item).length > 0;
/** The ids of the order items that went to a printer or workshop. */
function sentOutIds(db) {
  const out = new Set();
  for (const o of db.orders || []) for (const it of o.items || []) if (wentOut(it)) out.add(it.id);
  return out;
}
/**
 * The trip the job came back from: the one it was done with (`houseDone`), else the newest it has. Returns { houseId,
 * partyId ('h-<houseId>', its place and account), houseName, sentAt, backAt? } or null.
 */
function houseOf(item) {
  const all = tripsOf(item);
  if (!all.length) return null;
  const t = item.houseDone && item.houseDone.houseId ? item.houseDone : [...all].sort((a, b) => String(b.backAt || b.at || '').localeCompare(String(a.backAt || a.at || '')))[0];
  return { houseId: t.houseId, partyId: `h-${t.houseId}`, houseName: t.houseName || '', sentAt: t.at || null, ...(t.backAt ? { backAt: t.backAt } : {}) };
}
/** How many the order has of the item: its copies, else its size lines' pieces, else one. */
function countOf(item) {
  const c = Number(item && item.copies);
  if (Number.isFinite(c) && c > 0) return c;
  const q = ((item && item.quantities) || []).reduce((n, l) => n + (Number(l && l.qty) || 0), 0);
  return q > 0 ? q : 1;
}

// ---------- The flag ----------
/**
 * «اتسلّم للمطبعة/الورشة من غير إيصال»: the items that went to a printer or workshop and took blanks from our shelf with
 * no note when they were done (for the stock items the warehouse runs, since it started running them, as «اتصرف بدون
 * إذن»): [{ itemId, orderNo, productName, count, status, at, by?, placeId?, house, lines: [{ materialId, variantId, qty,
 * moveId, placeId? }] }], oldest first. `at` / `by`: when it was marked done, and by whom; `placeId`: where its blanks
 * were taken, when not `main`.
 */
function list(db) {
  const since = whOut.openedAt(db);
  const items = new Map();
  for (const o of db.orders || []) for (const it of o.items || []) if (wentOut(it)) items.set(it.id, { order: o, item: it });
  const out = new Map();
  for (const mv of db.stockMoves || []) {
    if (mv.kind !== 'use' || mv.undone || !mv.itemId || mv.noteId || mv.workshop || mv.custBack || !items.has(mv.itemId)) continue;
    if (!since.has(mv.materialId) || String(mv.createdAt) < since.get(mv.materialId)) continue;
    const { order, item } = items.get(mv.itemId);
    const place = stock.placeOf(mv);
    if (!out.has(mv.itemId)) {
      out.set(mv.itemId, {
        itemId: mv.itemId, orderNo: mv.orderNo || order.number, productName: name2(item.productName || item.productId), count: countOf(item), status: item.status || '',
        at: mv.createdAt, ...(mv.by ? { by: mv.by } : {}), ...(place !== MAIN ? { placeId: place } : {}), house: houseOf(item), lines: [],
      });
    }
    out.get(mv.itemId).lines.push({ materialId: mv.materialId, variantId: stock.variantOf(mv), qty: mv.qty, moveId: mv.id, ...(place !== MAIN ? { placeId: place } : {}) });
  }
  return [...out.values()].sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
/** One item's flag, or null. */
const rowOf = (db, itemId) => list(db).find((x) => x.itemId === itemId) || null;
/** The places a flag's blanks were taken from (one, nearly always). */
const placesOf = (row) => [...new Set(row.lines.map((l) => l.placeId || MAIN))];
/** The days its blanks were taken (the routes check each one's month is open before they go back). */
const datesOf = (db, row) => {
  const ids = new Set(row.lines.map((l) => l.moveId));
  return [...new Set((db.stockMoves || []).filter((mv) => ids.has(mv.id)).map((mv) => mv.date).filter(Boolean))];
};
/** How many pieces the flags are: the orders' own count of each item («٣ قطع», picture 2). */
const piecesOf = (rows) => round3(rows.reduce((n, r) => n + (Number(r.count) || 0), 0));
/**
 * The shelf right after a move took its pieces, in its slot (its size × colour at its place): the shelf now, with what
 * changed it since put back (the moves after it, the pieces that came in since, transfers in and out since, and moves
 * taken back since). The card's «أسود S ١٤ ← ١٢»: this, and this plus the move's pieces. (A bill cancelled since is not
 * followed: rare, and it only shifts the numbers shown.) Null when the move isn't there.
 */
function shelfAfter(db, moveId) {
  const moves = db.stockMoves || [];
  const i = moves.findIndex((x) => x.id === moveId);
  if (i < 0) return null;
  const mv = moves[i];
  const m = stock.materialOf(db, mv.materialId);
  const slot = { variantId: m && stock.byVariant(m) ? stock.variantOf(mv) : undefined, placeId: stock.placeOf(mv) };
  const T = String(mv.createdAt || '');
  const same = (s) => Boolean(s) && (slot.variantId === undefined || stock.variantOf(s) === slot.variantId) && stock.placeOf(s) === slot.placeId;
  let q = stock.stockOf(db, mv.materialId, slot).qty;
  moves.forEach((x, j) => {
    if (x.materialId !== mv.materialId) return;
    if (x.kind === 'transfer') {
      if (j > i && !x.undone) q += (same(x.from) ? x.qty : 0) - (same(x.to) ? x.qty : 0);
      return;
    }
    if (!stock.inSlot(x, slot)) return;
    if (j > i) q += x.undone ? 0 : x.qty;
    else if (x.undone && String(x.undone.at || '') > T) q -= x.qty;
  });
  // (Pieces that came in since; a transfer's lots are the transfer's, a cut lot keeps its first day.)
  for (const l of db.stockLots || []) if (l.materialId === mv.materialId && l.source !== 'transfer' && !l.void && String(l.createdAt || '') > T && stock.inSlot(l, slot)) q -= l.qty;
  return round3(q);
}
/** For the order screen: { houseId, houseName, at } of an item flagged, or null. */
function flagOf(db, itemId) {
  const r = rowOf(db, itemId);
  return r ? { ...(r.house ? { houseId: r.house.houseId, houseName: r.house.houseName } : {}), at: r.at } : null;
}

// ---------- The two buttons ----------
/** The slip made after the fact for a flag's `lines` (the use moves it carries), at `placeId`. Returns the note. */
function afterSlip(db, row, lines, { date, at, by = null, newId, placeId = MAIN }) {
  const noteId = newId();
  const ids = new Set(lines.map((l) => l.moveId));
  for (const mv of db.stockMoves || []) if (ids.has(mv.id)) mv.noteId = noteId;
  const h = row.house || {};
  return wh.addNote(db, {
    id: noteId, type: 'handover', afterUse: true, status: 'done', partyId: h.partyId || null, houseId: h.houseId || null, itemId: row.itemId, orderNo: row.orderNo,
    lines: lines.map((l) => ({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, moveId: l.moveId })),
    usedAt: row.at, ...(row.by ? { usedBy: row.by } : {}), ...(h.sentAt ? { sentAt: h.sentAt } : {}),
    date, at, ...(by ? { by } : {}), ...(placeId !== MAIN ? { placeId } : {}),
  });
}
/**
 * «أكّد: اعمل الإيصال بعد كده»: the item's flag becomes a hand-over slip after the fact, in the person's name (`by`).
 * Nothing moves. Returns the note (WS-…), or null when the item isn't flagged.
 */
function confirm(db, itemId, { date, at, by = null, newId }) {
  const row = rowOf(db, itemId);
  if (!row) return null;
  return afterSlip(db, row, row.lines, { date, at, by, newId, placeId: row.placeId || MAIN });
}
/**
 * «مش من رفنا»: with no `placeId`, the printer or workshop used its own blanks: the use moves are undone (the pieces back
 * on the shelf they came from). With `placeId` (another of our places, checked by the caller): undone here, taken again
 * from there (`use`, the same item and order, the person's name) and its slip made after the fact from there. Each
 * undone move keeps `notOurs` (when, who, and the place named). Returns { row, undone, moves (taken there), note (the
 * slip, with a place) } or null when the item isn't flagged.
 */
function notOurs(db, itemId, { placeId = null, date, at, by = null, newId }) {
  const row = rowOf(db, itemId);
  if (!row) return null;
  const ids = new Set(row.lines.map((l) => l.moveId));
  const undone = (db.stockMoves || []).filter((mv) => ids.has(mv.id));
  for (const mv of undone) {
    stock.undoMove(db, mv, at);
    mv.notOurs = { at, ...(by ? { by } : {}), ...(placeId ? { placeId } : { house: true }) };
  }
  if (!placeId) return { row, undone, moves: [], note: null };
  const moves = undone.map((mv) => stock.consume(db, { materialId: mv.materialId, qty: mv.qty, kind: 'use', date, at, id: newId(), itemId: row.itemId, orderNo: row.orderNo, by, ...(typeof mv.variantId === 'string' ? { variantId: mv.variantId } : {}), placeId }));
  const note = afterSlip(db, row, moves.map((mv) => ({ materialId: mv.materialId, variantId: stock.variantOf(mv), qty: mv.qty, moveId: mv.id })), { date, at, by, newId, placeId });
  return { row, undone, moves, note };
}

module.exports = { WORDS, tripsOf, wentOut, sentOutIds, houseOf, countOf, list, rowOf, placesOf, datesOf, piecesOf, shelfAfter, flagOf, confirm, notOurs };
