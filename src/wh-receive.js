'use strict';

/**
 * «المخزن» stage 2: receiving goods (Management's decision 7, 2 Dec 2026, #202; plan §3.3.1 and §3.8;
 * docs/warehouse/decisions.md W-32 to W-36; how it works: docs/warehouse/how-it-works.md §7).
 *
 *  - A stock item the warehouse runs (its first count done, W-17): the pieces of a purchase bill wait «في الطريق» (on
 *    the way) at a place of their own for that supplier (`w-<partyId>`) until the storekeeper counts them in with a
 *    receipt note «إذن استلام» (IN-…) against that bill. What is counted moves to our shelf, per size × colour (a
 *    transfer: still 1300, at the bill's price). An item the warehouse doesn't run yet: the bill as before (our shelf).
 *  - Goods before their bill (the tick «يستلم قبل ما الفاتورة تتسجل»): each line comes in as a lot of its own at the
 *    supplier's listed price (else the zero-stock price): Dr 1300 / Cr 2120 «بضاعة وصلت ولم تصل فاتورتها» (that
 *    supplier). When Finance's bill is matched to the note (with the bill, or later from the note), the pieces it
 *    covers are put right to the bill's price (the pieces already used from them too, as owed pieces are) and 2120 is
 *    cleared at the receipt price (Dr 2120 / Cr 1300): 1300 then holds the bill's amount, as with no note.
 *  - Differences are never blocked, they are shown: pieces with no bill yet, pieces still at the supplier (fewer than
 *    billed), a bill nobody has received.
 *  - A bill cancelled: what it brought that was counted in stays on the shelf as goods with no bill (at the receipt
 *    price, in 2120 again); what was still on the way leaves with the bill (src/stock.js voidBillLots).
 *
 * Pure functions on the shop's data (`db`), run inside store.mutate. The books' entries: the rule at the end.
 */
const ledger = require('./ledger');
const stock = require('./stock');
const wh = require('./warehouse');
const whHouse = require('./wh-house');
const places = require('./wh-places');

const MAIN = stock.MAIN;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const L = (en, ar) => ({ en, ar });

// ---------- Where a bill's pieces wait ----------
const { WAY, isWay } = wh;
/** The place a supplier's billed pieces wait at until they are counted in: «في الطريق من …». */
const wayOf = (partyId) => `${WAY}${partyId}`;
/** Does the warehouse run this stock item (its first count done)? */
const runs = (db, materialId) => wh.openedIds(db).has(materialId);
/** Where a bill line's pieces go (src/app.js saveBill, wh: wiring): on the way for an item the warehouse runs. */
const billPlace = (db, materialId, partyId) => (runs(db, materialId) ? wayOf(partyId) : MAIN);
/** A received piece's price before its bill: the supplier's listed price for it, else the zero-stock price. */
function receiptPrice(db, m, partyId) {
  const s = ((m && m.suppliers) || []).find((x) => x.partyId === partyId);
  return s ? s.price : stock.zeroStockCost(db, m || {});
}
/** A bill's pieces of one stock item still on the way (oldest first). */
const waitingLots = (db, bill, materialId) => stock.lotsOf(db, materialId, { placeId: wayOf(bill.partyId) }).filter((l) => l.billId === bill.id && l.source === 'bill');
/** A receipt note's pieces with no bill yet (one stock item, or all), in the order they came in. */
const earlyLots = (db, noteId, materialId = null) => (db.stockLots || []).filter((l) => l.receipt && l.receipt.noteId === noteId && !l.matched && !l.void && (!materialId || l.materialId === materialId));
const noteOf = (db, id) => (db.stockNotes || []).find((n) => n.id === id && n.type === 'receipt') || null;

// ---------- A receipt note ----------
/**
 * A receipt note as sent: { partyId, billId?, lines: [{ materialId, variantId, qty }], note? }. `parties`: the
 * suppliers and printers & workshops (finance.partiesOf); `productOf(id)`: the catalogue's product.
 * Returns { party, bill, lines, note } or { error, params? } (a message key).
 */
function cleanReceipt(db, body, { parties = [], productOf }) {
  const b = body && typeof body === 'object' ? body : {};
  const party = parties.find((p) => p.id === b.partyId && !p.gone && !p.archived);
  if (!party) return { error: 'whReceiptParty' };
  let bill = null;
  if (b.billId != null && b.billId !== '') {
    bill = (db.bills || []).find((x) => x.id === b.billId && !x.void) || null;
    if (!bill || bill.partyId !== party.id) return { error: 'whReceiptBill' };
  }
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 300) return { error: 'whReceiptEmpty' };
  const opened = wh.openedIds(db);
  const lines = [];
  for (const l of b.lines) {
    if (!l || typeof l !== 'object') return { error: 'whVariant' };
    const m = stock.materialOf(db, String(l.materialId || ''));
    if (!m || m.archived) return { error: 'materialGone' };
    // (W-95: a ready-made piece only comes from a customer's return: never received from a supplier.)
    if (m.kind === 'ready') return { error: 'whReceiveReady', params: { name: m.name } };
    // (Counted in only once the item started from real numbers: its first count, W-17.)
    if (!opened.has(m.id)) return { error: 'whNotOpened', params: { name: m.name } };
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const ids = wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).filter((x) => !x.gone).map((x) => x.id);
    if (!ids.includes(vid) || lines.some((x) => x.materialId === m.id && x.variantId === vid)) return { error: 'whVariant' };
    const q = whHouse.qtyFor(m, l.qty); // (#216: whole pieces for an item counted in pieces)
    if (q.error) return q;
    lines.push({ materialId: m.id, variantId: vid, qty: q.qty });
  }
  return { party, bill, lines, note: text(b.note, 300) };
}
/** Pieces counted in with no bill for them: a lot at the receipt price (Dr 1300 / Cr 2120, the rule below). */
function earlyLot(db, { materialId, variantId, qty, price, partyId, noteId, date, at, id, placeId = MAIN }) {
  const lot = stock.addLot(db, { materialId, qty, unitCost: price, date, source: 'receipt', partyId, at, id, variantId, placeId });
  lot.noteId = noteId;
  lot.receipt = { noteId, partyId, price: lot.unitCost, date, at };
  return lot;
}
/**
 * A receipt note, applied. Against a bill: each line takes that bill's pieces on the way first (a transfer to the size
 * × colour counted); what is counted beyond them comes in with no bill. Without one: every line comes in with no bill.
 * Phase 2 (W-87): everything goes to `placeId`, the place that counts it in; the bill is unchanged.
 * Returns the note (IN-…): its lines with `price` (the receipt price), `fromBill` and `early` (with no bill).
 */
function applyReceipt(db, { party, bill = null, lines, note = '', date, at, by = null, byId = null, newId, placeId = MAIN }) {
  const noteId = newId();
  const rows = [];
  for (const l of lines) {
    const m = stock.materialOf(db, l.materialId);
    const price = round2(receiptPrice(db, m, party.id));
    let fromBill = 0;
    if (bill) {
      const mv = stock.transfer(db, { materialId: l.materialId, qty: l.qty, from: { variantId: '', placeId: wayOf(bill.partyId) }, to: { variantId: l.variantId, placeId }, date, at, id: newId(), by, noteId, billId: bill.id, extra: { receivedIn: noteId } });
      fromBill = mv.qty;
      // (Nothing of it on the way: no move kept.)
      if (!(mv.qty > 0)) db.stockMoves.splice(db.stockMoves.indexOf(mv), 1);
    }
    const early = round3(l.qty - fromBill);
    if (early > 1e-9) earlyLot(db, { materialId: l.materialId, variantId: l.variantId, qty: early, price, partyId: party.id, noteId, date, at, id: newId(), placeId });
    rows.push({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, price, fromBill, early });
  }
  // (#294: `byId`, the person's own id beside their name, so «الغي الإذن» and «اطلب تصحيح» are theirs alone.)
  return wh.addNote(db, { id: noteId, type: 'receipt', partyId: party.id, ...(bill ? { billId: bill.id } : {}), lines: rows, date, at, status: 'done', ...(by ? { by } : {}), ...(byId ? { byId } : {}), ...(note ? { note } : {}), ...(placeId !== MAIN ? { placeId } : {}) });
}

// ---------- #294 and card 22 (Management, 4 Dec 2026): a receipt note cancelled, or corrected with his yes ----------
// The storekeeper cancels their own receipt note the same day («الغي الإذن»); after that day they ask Management for a
// correction («اطلب تصحيح», a team request in «الموافقات»): his yes cancels the note and records a new one with the
// right numbers, in their name (same supplier, same bill). Never once Finance matched a bill to the note's pieces with
// no bill, and never once any of its pieces was used (issued, moved, handed over, counted short, or taken for pieces
// owed): the quantities could not go back to what they were. A cancel undoes exactly what applyReceipt did: the pieces
// counted in from a bill go back on the way for it (the transfer taken back), the pieces with no bill leave (their
// Dr 1300 / Cr 2120 with them: a cancelled lot makes nothing in the books). The note itself stays, marked cancelled.
/**
 * Every receipt note's lots, read once (a list of 200 notes asks for each): `lotsOf(note)` its live lots (its pieces
 * with no bill, split ones too, and those counted in from a bill's pieces on the way); `kids` the lots something was
 * moved on from; `taken` the lots a stock move took pieces from.
 */
function noteIndex(db) {
  const byNote = new Map();
  const kids = new Set();
  const put = (id, l) => { if (!byNote.has(id)) byNote.set(id, []); if (!byNote.get(id).includes(l)) byNote.get(id).push(l); };
  for (const l of db.stockLots || []) {
    if (l.void || l.voided) continue;
    if (l.fromLot) kids.add(l.fromLot);
    if (l.receipt && l.receipt.noteId) put(l.receipt.noteId, l);
    if (l.receivedIn) put(l.receivedIn, l);
  }
  const taken = new Set();
  for (const mv of db.stockMoves || []) if (!mv.undone) for (const u of mv.lots || []) taken.add(u.lotId);
  return { lotsOf: (n) => byNote.get(n.id) || [], kids, taken };
}
/**
 * What a receipt note is now: { cancelled, billMatched (Finance matched a bill to its pieces with no bill), used (a
 * piece of it issued, moved, handed over, counted short or taken for pieces owed), books (pieces with no bill: entries
 * in the books on its day) }.
 */
function noteFacts(db, n, ix = noteIndex(db)) {
  const lots = ix.lotsOf(n);
  return {
    cancelled: n.status === 'cancelled',
    billMatched: lots.some((l) => l.matched),
    used: lots.some((l) => l.left < l.qty - 1e-9 || ix.kids.has(l.id) || ix.taken.has(l.id)),
    books: lots.some((l) => l.receipt),
  };
}
/** Why the note can't be cancelled today ('cancelled' | 'matched' | 'oldDay' | 'used'), or null. `today`: Cairo's day. */
function cancelBlock(db, n, { today }) {
  const f = noteFacts(db, n);
  if (f.cancelled) return 'cancelled';
  if (f.billMatched) return 'matched';
  if (n.date !== today) return 'oldDay';
  if (f.used) return 'used';
  return null;
}
/** Why the note can't be corrected ('cancelled' | 'today' | 'matched' | 'used'), or null (card 22). */
function fixBlock(db, n, { today }) {
  const f = noteFacts(db, n);
  if (f.cancelled) return 'cancelled';
  if (n.date === today) return 'today';
  if (f.billMatched) return 'matched';
  if (f.used) return 'used';
  return null;
}
/**
 * The note cancelled (unused, checked first): its pieces counted in from a bill back on the way for that bill, its
 * pieces with no bill gone, the transfers it made taken back. `extra`: kept with `cancelled` (a correction's yes).
 * Returns the note.
 */
function cancelReceipt(db, n, { at, date, by = null, extra = null }) {
  const lots = noteIndex(db).lotsOf(n);
  for (const l of lots) {
    // (Counted in from the bill's pieces on the way: they go back where they were taken from.)
    if (l.receivedIn === n.id && !l.receipt && l.fromLot) {
      const from = (db.stockLots || []).find((x) => x.id === l.fromLot);
      if (from && !from.void && !from.voided) from.left = round3(from.left + l.left);
    }
  }
  stock.voidLots(db, lots, at);
  for (const mv of db.stockMoves || []) if (mv.kind === 'transfer' && mv.noteId === n.id && !mv.undone) mv.undone = { at };
  Object.assign(n, { status: 'cancelled', cancelled: { at, date, ...(by ? { by } : {}), ...(extra || {}) } });
  return n;
}
/**
 * A correction as sent: { no, lines: [{ materialId, variantId, qty }], why } — every line of the note once (none added,
 * none swapped: that is 0 and a new note), each the right number, 0 or more (whole pieces for an item counted in
 * pieces, #216), at least one different, and what went wrong. `no`: the note's number (the card names it).
 * Returns { lines: [{ materialId, variantId, qty, was }] (the note's order), why } or { error: 'badRequest', reason }.
 */
function cleanFix(db, n, body) {
  const b = body && typeof body === 'object' ? body : {};
  const bad = (reason) => ({ error: 'badRequest', reason });
  if (b.no !== n.no) return bad('no');
  const rows = n.lines || [];
  if (!Array.isArray(b.lines) || b.lines.length !== rows.length) return bad('lines');
  const got = new Map();
  for (const l of b.lines) {
    if (!l || typeof l !== 'object' || typeof l.materialId !== 'string') return bad('lines');
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const key = `${l.materialId}|${vid}`;
    const row = rows.find((r) => r.materialId === l.materialId && (r.variantId || '') === vid);
    if (!row || got.has(key)) return bad('lines');
    if (typeof l.qty !== 'number') return bad('qty');
    const q = whHouse.qtyFor(stock.materialOf(db, row.materialId), l.qty, { min: 0 });
    if (q.error) return bad('qty');
    got.set(key, q.qty);
  }
  const lines = rows.map((r) => ({ materialId: r.materialId, variantId: r.variantId || '', qty: got.get(`${r.materialId}|${r.variantId || ''}`), was: Number(r.qty) || 0 }));
  if (lines.every((l) => Math.abs(l.qty - l.was) < 1e-9)) return bad('same');
  const why = text(b.why, 300);
  if (!why) return bad('why');
  return { lines, why };
}
/**
 * Management's yes to a correction: the note cancelled, then (any number above 0) a new note with the right numbers in
 * the storekeeper's name: the same supplier, the same bill (when it still stands), the same place, `date` (the old
 * note's day unless that month is closed: the route's choice). Every number 0: the note cancelled, no new one.
 * Returns { old, made } (made: the new note, or null).
 */
function applyFix(db, n, { lines, why, at, date, newDate, by = null, byId = null, approvedBy = null, approvalId = null, newId }) {
  const bill = n.billId ? (db.bills || []).find((b) => b.id === n.billId && !b.void) || null : null;
  cancelReceipt(db, n, { at, date, by, extra: { fix: { why, ...(approvedBy ? { approvedBy } : {}), ...(approvalId ? { approvalId } : {}) } } });
  const keep = lines.filter((l) => l.qty > 1e-9).map(({ materialId, variantId, qty }) => ({ materialId, variantId, qty }));
  let made = null;
  if (keep.length) {
    made = applyReceipt(db, { party: { id: n.partyId }, bill, lines: keep, note: n.note || '', date: newDate, at, by, byId, newId, placeId: n.placeId || MAIN });
    made.replaces = n.id;
    n.replacedBy = made.id;
  }
  return { old: n, made };
}

// ---------- Matching a bill to a note ----------
/**
 * Finance's bill matched to a receipt note's pieces with no bill (the same supplier): for each stock item on the bill,
 * its pieces on the way cover the note's pieces, oldest first; a lot covered in part is cut (src/stock.js splitLot).
 * Each piece covered is put right to the bill's price (with every piece already used or moved on from it), and leaves
 * the bill's pieces on the way. `date`: the day 2120 is cleared. Returns [{ materialId, qty }] matched.
 */
function matchNote(db, note, bill, { date, at, newId }) {
  const out = [];
  const mats = [...new Set((bill.lines || []).filter((l) => l.materialId).map((l) => l.materialId))];
  for (const materialId of mats) {
    let got = 0;
    for (const w of waitingLots(db, bill, materialId)) {
      for (const e of earlyLots(db, note.id, materialId)) {
        if (w.left <= 1e-9) break;
        if (e.qty > w.left + 1e-9) stock.splitLot(db, e, round3(e.qty - w.left), newId);
        e.matched = { billId: bill.id, lotId: w.id, date, at };
        for (const x of stock.familyOf(db, e)) stock.repriceLot(db, x, w.unitCost);
        w.left = round3(w.left - e.qty);
        w.matchedOut = round3((w.matchedOut || 0) + e.qty);
        got = round3(got + e.qty);
      }
    }
    if (got > 0) out.push({ materialId, qty: got });
  }
  return out;
}
/**
 * A bill about to be cancelled (src/app.js, before voidBillLots): the note pieces matched to it go back to having no
 * bill (at their receipt price); the pieces counted in against it (from the bill's pieces on the way) become pieces
 * with no bill of their own, at the note's receipt price, so they stay on the shelf. Returns how many lots changed.
 */
function unmatchBill(db, billId, { at }) {
  let n = 0;
  for (const l of [...(db.stockLots || [])]) {
    if (l.void) continue;
    if (l.matched && l.matched.billId === billId) {
      for (const x of stock.familyOf(db, l)) stock.repriceLot(db, x, l.receipt.price);
      l.unmatched = [...(l.unmatched || []), { ...l.matched, at }].slice(-10);
      delete l.matched;
      n += 1;
    } else if (l.receivedIn && l.billId === billId && !l.receipt) {
      const note = noteOf(db, l.receivedIn);
      const row = note && (note.lines || []).find((r) => r.materialId === l.materialId && r.variantId === stock.variantOf(l));
      const price = round2(row ? row.price : receiptPrice(db, stock.materialOf(db, l.materialId), l.partyId));
      for (const x of stock.familyOf(db, l)) {
        stock.repriceLot(db, x, price);
        if (x.billId === billId) {
          x.wasBill = billId;
          delete x.billId;
        }
      }
      // (No longer one of the bill's lots: it stays when the bill's lots leave.)
      l.wasFromLot = l.fromLot;
      delete l.fromLot;
      l.receipt = { noteId: l.receivedIn, partyId: l.partyId || (note && note.partyId) || '', price, date: note ? note.date : l.date, at: note ? note.at : l.movedAt || l.createdAt, afterBill: billId };
      n += 1;
    }
  }
  return n;
}

// ---------- What the screens show ----------
/** A receipt note with what still has no bill: { …note, bills, lines: [{ …, noBill }], noBill, waiting }. */
function receiptView(db, n) {
  const mine = (db.stockLots || []).filter((l) => l.receipt && l.receipt.noteId === n.id && !l.void);
  const lines = (n.lines || []).map((r) => {
    const noBill = round3(mine.filter((l) => !l.matched && l.materialId === r.materialId && stock.variantOf(l) === r.variantId).reduce((s, l) => s + l.qty, 0));
    return { ...r, noBill };
  });
  const noBill = round3(lines.reduce((s, r) => s + r.noBill, 0));
  // (#294: a cancelled note took nothing from a bill and brought nothing: no bill, nothing waiting.)
  const cancelled = n.status === 'cancelled';
  const bills = cancelled ? [] : [...new Set([n.billId, ...mine.filter((l) => l.matched).map((l) => l.matched.billId)].filter(Boolean))];
  return { id: n.id, no: n.no, type: n.type, partyId: n.partyId, bills, lines, noBill, waiting: noBill > 1e-9, date: n.date, at: n.at, by: n.by || null, ...(n.note ? { note: n.note } : {}),
    status: cancelled ? 'cancelled' : 'done', ...(cancelled ? { cancelled: { at: n.cancelled.at, date: n.cancelled.date, by: n.cancelled.by || null, fixed: Boolean(n.cancelled.fix) } } : {}),
    ...(n.replaces ? { replaces: n.replaces } : {}), ...(n.replacedBy ? { replacedBy: n.replacedBy } : {}) };
}
/**
 * A bill as the warehouse sees it (quantities only): each stock item the warehouse runs, billed and still on the way;
 * the receipt notes that took from it. Null when it has nothing for the warehouse.
 */
function billView(db, bill) {
  const lines = [];
  for (const l of bill.lines || []) {
    if (!l.materialId) continue;
    const lots = (db.stockLots || []).filter((x) => x.billId === bill.id && x.source === 'bill' && x.materialId === l.materialId && isWay(x.placeId));
    if (!lots.length) continue;
    const row = lines.find((x) => x.materialId === l.materialId);
    if (row) row.billed = round3(row.billed + l.qty);
    else lines.push({ materialId: l.materialId, billed: l.qty, onTheWay: round3(lots.filter((x) => !x.void).reduce((s, x) => s + x.left, 0)) });
  }
  if (!lines.length) return null;
  const notes = new Set();
  for (const x of db.stockLots || []) {
    if (x.void) continue;
    if (x.billId === bill.id && x.receivedIn) notes.add(x.receivedIn);
    if (x.matched && x.matched.billId === bill.id) notes.add(x.receipt.noteId);
  }
  const nos = (db.stockNotes || []).filter((n) => notes.has(n.id)).map((n) => ({ id: n.id, no: n.no }));
  // (W-76: «المورد هيبعت الباقي» recorded for what is still on the way: it leaves the books' «مستني منك».)
  for (const x of lines) {
    const w = waitOf(db, bill.id, x.materialId, x.onTheWay);
    if (w) x.waited = { at: w.at, by: w.by || null };
  }
  const onTheWay = round3(lines.reduce((s, x) => s + x.onTheWay, 0));
  return { id: bill.id, no: bill.no || '', partyId: bill.partyId, date: bill.date, lines, notes: nos, onTheWay, received: nos.length > 0 };
}
// ---------- W-76: a bill whose counted pieces differ from it, in the books' «مستني منك» ----------
/** The «المورد هيبعت الباقي» recorded for a bill's item, while what is on the way is no more than it was then. */
const waitOf = (db, billId, materialId, left) => (db.whBillWaits || []).find((w) => w.billId === billId && w.materialId === materialId && left <= w.onTheWay + 1e-9) || null;
/** A bill's price for a stock item (its lines' average), or null. */
function priceOn(bill, materialId) {
  let q = 0;
  let v = 0;
  for (const l of bill.lines || []) {
    if (l.materialId !== materialId || l.price == null) continue;
    q += Number(l.qty) || 0;
    v += (Number(l.qty) || 0) * Number(l.price);
  }
  return q > 0 ? round2(v / q) : null;
}
/**
 * What was counted against a bill, per stock item: a note counted against it counts whole (the extra too), a note
 * matched to it later counts what was matched (as the warehouse's match card does).
 */
function countedFor(db, bill) {
  const by = new Map();
  const add = (mid, q) => by.set(mid, round3((by.get(mid) || 0) + q));
  const against = new Set();
  for (const n of db.stockNotes || []) {
    if (n.type !== 'receipt' || n.billId !== bill.id || n.status === 'cancelled') continue;
    against.add(n.id);
    for (const l of n.lines || []) add(l.materialId, Number(l.qty) || 0);
  }
  for (const x of db.stockLots || []) if (!x.void && x.matched && x.matched.billId === bill.id && x.receipt && !against.has(x.receipt.noteId)) add(x.materialId, x.qty);
  return by;
}
/**
 * W-76 (Management, 3 Dec 2026, «ب»): each bill whose counted pieces differ from it, from the day a receipt note
 * counted against it, until it is decided. Short: an item of the bill with pieces still on the way once something of
 * the bill was counted (the rest arriving, the bill cut by a supplier return, or «المورد هيبعت الباقي» ends it), at the
 * bill's price. Over: pieces counted against the bill beyond it, still with no bill (matched to a bill, it ends), at
 * the receipt price. [{ billId, no, partyId, date, items: [{ materialId, billed, counted, short, over, value }], short,
 * over, value, notes: [no] }], oldest bill first.
 */
function billGaps(db) {
  const out = [];
  for (const bill of db.bills || []) {
    if (bill.void) continue;
    const v = billView(db, bill);
    const counted = countedFor(db, bill);
    const items = [];
    const row = (materialId) => {
      let r = items.find((x) => x.materialId === materialId);
      if (!r) {
        const billed = round3((bill.lines || []).filter((l) => l.materialId === materialId).reduce((s, l) => s + (Number(l.qty) || 0), 0));
        r = { materialId, billed, counted: counted.get(materialId) || 0, short: 0, over: 0, value: 0 };
        items.push(r);
      }
      return r;
    };
    if (v && v.received) {
      for (const l of v.lines) {
        if (!(l.onTheWay > 1e-9) || l.waited) continue;
        const r = row(l.materialId);
        r.short = l.onTheWay;
        r.value = round2(r.value + l.onTheWay * (priceOn(bill, l.materialId) || 0));
      }
    }
    for (const n of db.stockNotes || []) {
      if (n.type !== 'receipt' || n.billId !== bill.id || n.status === 'cancelled') continue;
      for (const e of earlyLots(db, n.id)) {
        const r = row(e.materialId);
        r.over = round3(r.over + e.qty);
        r.value = round2(r.value + e.qty * (e.receipt ? e.receipt.price : e.unitCost));
      }
    }
    if (!items.length) continue;
    const nos = v ? v.notes.map((x) => x.no) : (db.stockNotes || []).filter((n) => n.type === 'receipt' && n.billId === bill.id && n.status !== 'cancelled').map((n) => n.no);
    out.push({ billId: bill.id, no: bill.no || '', partyId: bill.partyId, date: bill.date, items, short: round3(items.reduce((s, x) => s + x.short, 0)), over: round3(items.reduce((s, x) => s + x.over, 0)), value: round2(items.reduce((s, x) => s + x.value, 0)), notes: nos });
  }
  return out.sort((a, b) => String(a.date).localeCompare(String(b.date)));
}
/** «المورد هيبعت الباقي» for a bill's item, as sent ({ materialId }): { bill, materialId, onTheWay } | { error }. */
function cleanWait(db, billId, body) {
  const b = body && typeof body === 'object' ? body : {};
  const bill = (db.bills || []).find((x) => x.id === billId && !x.void);
  if (!bill) return { error: 'whBillGone' };
  const v = billView(db, bill);
  const line = v && v.received ? v.lines.find((l) => l.materialId === String(b.materialId || '')) : null;
  if (!line || !(line.onTheWay > 1e-9)) return { error: 'whNothingShort' };
  return { bill, materialId: line.materialId, onTheWay: line.onTheWay };
}
/** Recorded: the line leaves «مستني منك»; the bill stays on «فواتير بضاعتها لسه ماوصلتش كلها» until the rest is counted. */
function applyWait(db, { bill, materialId, onTheWay, at, by = null, newId }) {
  db.whBillWaits = (db.whBillWaits || []).filter((w) => !(w.billId === bill.id && w.materialId === materialId));
  const w = { id: newId(), billId: bill.id, materialId, onTheWay, at, ...(by ? { by } : {}) };
  db.whBillWaits.push(w);
  return w;
}
/** Bills with pieces still on the way (to receive, or fewer counted than billed), oldest first. */
const toReceive = (db) => (db.bills || []).filter((b) => !b.void).map((b) => billView(db, b)).filter((b) => b && b.onTheWay > 1e-9).sort((a, b) => a.date.localeCompare(b.date));
/** Receipt notes with pieces that have no bill yet, oldest first. */
const waitingNotes = (db) => (db.stockNotes || []).filter((n) => n.type === 'receipt').map((n) => receiptView(db, n)).filter((n) => n.waiting);
/**
 * A supplier return (src/app.js saveReturn, wh: wiring): taken from that supplier's pieces still on the way when they
 * hold enough (goods billed and never delivered, sent back or taken off the bill), else from our shelf as before.
 * Phase 2: the first of our places that holds enough, the production place first; else the production place ('main'
 * with one place, as before).
 */
function returnPlace(db, materialId, partyId, qty) {
  if (stock.stockOf(db, materialId, { placeId: wayOf(partyId) }).qty >= qty - 1e-9) return wayOf(partyId);
  const prod = places.production(db);
  return [prod, ...places.liveIds(db).filter((p) => p !== prod)].find((p) => stock.stockOf(db, materialId, { placeId: p }).qty >= qty - 1e-9) || prod;
}

// ---------- The books (plan §3.8, W-32) ----------
// Pieces counted in with no bill: Dr 1300 / Cr 2120 (the supplier) at the receipt price, on the note's day. Matched to
// a bill: Dr 2120 / Cr 1300, the same amount, on the matching day (the bill itself posts Dr 1300 / Cr 2100 at its own
// price, src/ledger.js). A cancelled lot makes nothing.
ledger.addRule((db, out, ctx) => {
  const notes = new Map((db.stockNotes || []).filter((n) => n.type === 'receipt').map((n) => [n.id, n]));
  for (const l of db.stockLots || []) {
    if (!l.receipt || l.void || l.voided) continue;
    const v = round2(l.qty * l.receipt.price);
    if (!(v > 0)) continue;
    const n = notes.get(l.receipt.noteId);
    const no = n ? n.no : '';
    const party = l.receipt.partyId;
    const name = ctx.materialName(l.materialId);
    const src = { type: 'stockNote', id: l.receipt.noteId, no, materialId: l.materialId, partyId: party };
    out.push(ledger.entry(`whr-${l.id}`, l.receipt.date, l.receipt.at, src, L(`Goods received ${no} from ${ctx.partyName(party)}, bill not entered: ${name}`, `بضاعة وصلت ${no} من ${ctx.partyName(party)} من غير فاتورة: ${name}`),
      [ledger.dr(ledger.stockAccountOf(db, l.materialId), v), ledger.cr('2120', v, { party })]));
    if (l.matched) {
      out.push(ledger.entry(`whm-${l.id}`, l.matched.date, l.matched.at, { ...src, billId: l.matched.billId }, L(`Bill matched to ${no}: ${name}`, `الفاتورة اتطابقت مع ${no}: ${name}`),
        [ledger.dr('2120', v, { party }), ledger.cr(ledger.stockAccountOf(db, l.materialId), v)]));
    }
  }
});

module.exports = {
  WAY, wayOf, isWay, runs, billPlace, receiptPrice, waitingLots, earlyLots, noteOf,
  cleanReceipt, applyReceipt, matchNote, unmatchBill, receiptView, billView, toReceive, waitingNotes, returnPlace,
  billGaps, cleanWait, applyWait,
  noteIndex, noteFacts, cancelBlock, fixBlock, cancelReceipt, cleanFix, applyFix,
};
