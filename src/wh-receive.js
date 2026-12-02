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
    // (Counted in only once the item started from real numbers: its first count, W-17.)
    if (!opened.has(m.id)) return { error: 'whNotOpened', params: { name: m.name } };
    const vid = typeof l.variantId === 'string' ? l.variantId : '';
    const ids = wh.linesOf(db, m, m.productId ? productOf(m.productId) : null).filter((x) => !x.gone).map((x) => x.id);
    if (!ids.includes(vid) || lines.some((x) => x.materialId === m.id && x.variantId === vid)) return { error: 'whVariant' };
    const qty = stock.qtyOf(l.qty);
    if (qty === undefined) return { error: 'badQty' };
    lines.push({ materialId: m.id, variantId: vid, qty });
  }
  return { party, bill, lines, note: text(b.note, 300) };
}
/** Pieces counted in with no bill for them: a lot at the receipt price (Dr 1300 / Cr 2120, the rule below). */
function earlyLot(db, { materialId, variantId, qty, price, partyId, noteId, date, at, id }) {
  const lot = stock.addLot(db, { materialId, qty, unitCost: price, date, source: 'receipt', partyId, at, id, variantId, placeId: MAIN });
  lot.noteId = noteId;
  lot.receipt = { noteId, partyId, price: lot.unitCost, date, at };
  return lot;
}
/**
 * A receipt note, applied. Against a bill: each line takes that bill's pieces on the way first (a transfer to the size
 * × colour counted); what is counted beyond them comes in with no bill. Without one: every line comes in with no bill.
 * Returns the note (IN-…): its lines with `price` (the receipt price), `fromBill` and `early` (with no bill).
 */
function applyReceipt(db, { party, bill = null, lines, note = '', date, at, by = null, newId }) {
  const noteId = newId();
  const rows = [];
  for (const l of lines) {
    const m = stock.materialOf(db, l.materialId);
    const price = round2(receiptPrice(db, m, party.id));
    let fromBill = 0;
    if (bill) {
      const mv = stock.transfer(db, { materialId: l.materialId, qty: l.qty, from: { variantId: '', placeId: wayOf(bill.partyId) }, to: { variantId: l.variantId, placeId: MAIN }, date, at, id: newId(), by, noteId, billId: bill.id, extra: { receivedIn: noteId } });
      fromBill = mv.qty;
      // (Nothing of it on the way: no move kept.)
      if (!(mv.qty > 0)) db.stockMoves.splice(db.stockMoves.indexOf(mv), 1);
    }
    const early = round3(l.qty - fromBill);
    if (early > 1e-9) earlyLot(db, { materialId: l.materialId, variantId: l.variantId, qty: early, price, partyId: party.id, noteId, date, at, id: newId() });
    rows.push({ materialId: l.materialId, variantId: l.variantId, qty: l.qty, price, fromBill, early });
  }
  return wh.addNote(db, { id: noteId, type: 'receipt', partyId: party.id, ...(bill ? { billId: bill.id } : {}), lines: rows, date, at, status: 'done', ...(by ? { by } : {}), ...(note ? { note } : {}) });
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
  const bills = [...new Set([n.billId, ...mine.filter((l) => l.matched).map((l) => l.matched.billId)].filter(Boolean))];
  return { id: n.id, no: n.no, type: n.type, partyId: n.partyId, bills, lines, noBill, waiting: noBill > 1e-9, date: n.date, at: n.at, by: n.by || null, ...(n.note ? { note: n.note } : {}) };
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
  const onTheWay = round3(lines.reduce((s, x) => s + x.onTheWay, 0));
  return { id: bill.id, no: bill.no || '', partyId: bill.partyId, date: bill.date, lines, notes: nos, onTheWay, received: nos.length > 0 };
}
/** Bills with pieces still on the way (to receive, or fewer counted than billed), oldest first. */
const toReceive = (db) => (db.bills || []).filter((b) => !b.void).map((b) => billView(db, b)).filter((b) => b && b.onTheWay > 1e-9).sort((a, b) => a.date.localeCompare(b.date));
/** Receipt notes with pieces that have no bill yet, oldest first. */
const waitingNotes = (db) => (db.stockNotes || []).filter((n) => n.type === 'receipt').map((n) => receiptView(db, n)).filter((n) => n.waiting);
/**
 * A supplier return (src/app.js saveReturn, wh: wiring): taken from that supplier's pieces still on the way when they
 * hold enough (goods billed and never delivered, sent back or taken off the bill), else from our shelf as before.
 */
const returnPlace = (db, materialId, partyId, qty) => (stock.stockOf(db, materialId, { placeId: wayOf(partyId) }).qty >= qty - 1e-9 ? wayOf(partyId) : MAIN);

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
      [ledger.dr('1300', v), ledger.cr('2120', v, { party })]));
    if (l.matched) {
      out.push(ledger.entry(`whm-${l.id}`, l.matched.date, l.matched.at, { ...src, billId: l.matched.billId }, L(`Bill matched to ${no}: ${name}`, `الفاتورة اتطابقت مع ${no}: ${name}`),
        [ledger.dr('2120', v, { party }), ledger.cr('1300', v)]));
    }
  }
});

module.exports = {
  WAY, wayOf, isWay, runs, billPlace, receiptPrice, waitingLots, earlyLots, noteOf,
  cleanReceipt, applyReceipt, matchNote, unmatchBill, receiptView, billView, toReceive, waitingNotes, returnPlace,
};
