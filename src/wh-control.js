'use strict';

/**
 * «المخزن» stage 4: control (Management's decisions 12, 14, 16 and 20, 2 Dec 2026, #202; plan §3.3.5 to §3.3.7 and
 * §3.5; docs/warehouse/decisions.md W-48 to W-53; how it works: docs/warehouse/how-it-works.md §5).
 *
 *  - Counts «جرد» (CNT-…), blind: the person counting never sees the number the system expects (only Management does,
 *    to decide; the routes take it out for everyone else). A
 *    full count at each month end (every line of every item the warehouse runs), about 5 lines a week picked by the
 *    system (more often those that move a lot or had a difference), or a count of lines the storekeeper chooses. A line
 *    that matches is done; a difference is applied at once (a shortage Dr 5400, a surplus Cr 5400, as Finance's counts
 *    always were), or waits for Management when «فرق الجرد محتاج موافقة» is ticked: he approves it, has it counted
 *    again, or rejects it.
 *  - Waste «هالك» (WST-…): lines, a reason and a photo (src/warehouse-routes.js photos); taken off the shelf at once
 *    (Dr 5400 / Cr 1300 at first in, first out cost), or, when «الهالك محتاج موافقة» is ticked, once Management approves.
 *  - Customer returns «مرتجع» (RT-…): what an order's item used comes back to stock (plain or unused: Dr 1300 / Cr the
 *    account it was used to, 5100, at the piece's own cost), or is waste or kept as a sample (printed: nothing moves,
 *    its cost stays used).
 *  - Ready-made pieces «قطعة جاهزة» (W-12): a paid item of a ready design, unchanged, whose product, design and size ×
 *    colour a ready stock item holds on the shelf, can take that piece instead of being made: it is issued (an OUT
 *    note marked `ready`), and the item takes nothing more when it is done.
 *
 * Pure functions on the shop's data (`db`); the routes (src/warehouse-routes.js) run the changes inside store.mutate.
 */
const stock = require('./stock');
const ledger = require('./ledger');
const wh = require('./warehouse');
const whHouse = require('./wh-house');
const places = require('./wh-places');

const MAIN = stock.MAIN;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const L = (en, ar) => ({ en, ar });
const COUNT_KINDS = ['month', 'spot', 'free'];
const RETURN_TO = ['stock', 'waste', 'sample'];
/** W-95: a made piece back from a customer waits for Management's decision («احتفظ بيه كمنتج جاهز» or «هالك»). */
const RETURN_DECIDE = 'decide';
/** How many lines the weekly spot check picks (plan §3.3.7: about 5). */
const SPOT_LINES = 5;
const slotVariant = (m, variantId) => (stock.byVariant(m) ? variantId : undefined);
const sameLine = (a, b) => a.materialId === b.materialId && a.variantId === b.variantId;
const noteOf = (db, id, type) => (db.stockNotes || []).find((n) => n.id === id && n.type === type) || null;
/** The place a note happened at (phase 2): `main` for every note before the places, and for one with none. */
const placeOfNote = (n) => (n && n.placeId) || MAIN;
/** `placeId` on a new note: only when it isn't `main` (one place: the notes are as before). */
const atField = (placeId) => (placeId && placeId !== MAIN ? { placeId } : {});

// ---------- Days and weeks ----------
const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** A day's ISO week: «2026-W49» (Monday to Sunday; the week's Thursday names its year). */
function weekOf(day) {
  const d = new Date(`${day}T12:00:00Z`);
  const thu = new Date(d.getTime() + (3 - ((d.getUTCDay() + 6) % 7)) * 864e5);
  const y = thu.getUTCFullYear();
  const w = 1 + Math.floor((thu - Date.UTC(y, 0, 1, 12)) / 864e5 / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
/** The Monday a day's week starts. */
const mondayOf = (day) => addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
/** The month's last day: «2026-12-31». */
const monthEnd = (month) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m, 0, 12)).toISOString().slice(0, 10); };

// ---------- The lines a count covers ----------
/**
 * Every line the warehouse counts: the stock items it runs (first counted, not archived), each size × colour on our shelf
 * (phase 2, W-88: at `placeId`; the same lines at every place, a line the place doesn't keep counted as 0).
 */
function countableLines(db, productOf, placeId = MAIN) {
  const opened = wh.openedIds(db);
  const out = [];
  for (const m of db.materials || []) {
    if (m.archived || !opened.has(m.id)) continue;
    for (const l of wh.linesOf(db, m, m.productId ? productOf(m.productId) : null)) {
      // (A line the product no longer lists is counted while it holds pieces; a «الورشة بتوفّره» line only then too.)
      if (stock.modeOfVariant(m, l.id) === 'house' && Math.abs(stock.stockOf(db, m.id, { variantId: slotVariant(m, l.id), placeId }).qty) <= 1e-9) continue;
      out.push({ materialId: m.id, variantId: l.id });
    }
  }
  return out;
}
/** A small seeded random number generator (the same week always picks the same lines). */
function seeded(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/**
 * The week's spot check (plan §3.3.7): up to 5 lines, picked at random with more weight to those that moved a lot in
 * the 30 days before the week began or had a count difference in the 90 before it (the first count's aside). Seeded by
 * the week and read from what happened before its Monday, so the list stays the same all week. Returns { week, from,
 * lines }.
 */
function spotPick(db, day, productOf, placeId = MAIN) {
  const week = weekOf(day);
  // (Phase 2, W-88: each place has its own week's lines, from what moved there; `main` as before.)
  const here = (x) => stock.placeOf(x) === placeId;
  const from = mondayOf(day);
  const since30 = addDays(from, -30);
  const since90 = addDays(from, -90);
  const before = (x, since) => { const d = String(x.date || ''); return d >= since && d < from; };
  const lines = countableLines(db, productOf, placeId).map((l) => {
    const mine = (x) => x.materialId === l.materialId && stock.variantOf(x) === l.variantId && here(x);
    const moves = (db.stockMoves || []).filter((x) => mine(x) && !x.undone && before(x, since30)).length;
    const diffs = (db.stockCounts || []).filter((x) => mine(x) && !x.opening && Math.abs(Number(x.diff) || 0) > 1e-9 && before(x, since90)).length;
    return { ...l, weight: 1 + Math.min(moves, 20) + 5 * Math.min(diffs, 3) };
  });
  const rnd = seeded(placeId === MAIN ? week : `${week}:${placeId}`);
  const picked = [];
  while (picked.length < SPOT_LINES && lines.length) {
    const total = lines.reduce((n, l) => n + l.weight, 0);
    let r = rnd() * total;
    let i = 0;
    while (i < lines.length - 1 && r >= lines[i].weight) { r -= lines[i].weight; i += 1; }
    const [l] = lines.splice(i, 1);
    picked.push({ materialId: l.materialId, variantId: l.variantId });
  }
  return { week, from, lines: picked };
}
/** The month's full count (phase 2: of one place): { month, due (its last day), noteId, done }. */
function monthCount(db, day, placeId = MAIN) {
  const month = day.slice(0, 7);
  // (#226: a cancelled one is as if never started.)
  const n = (db.stockNotes || []).filter((x) => x.type === 'count' && x.kind === 'month' && x.month === month && x.status !== 'cancelled' && placeOfNote(x) === placeId).slice(-1)[0] || null;
  return { month, due: monthEnd(month), noteId: n ? n.id : null, status: n ? n.status : null, done: Boolean(n && n.status === 'done') };
}

// ---------- Counts ----------
/** Lines sent for a count of the storekeeper's choosing: lines of the items the warehouse runs. */
function cleanCountLines(db, list, productOf, placeId = MAIN) {
  if (!Array.isArray(list) || !list.length || list.length > 5000) return { error: 'whCountEmpty' };
  const all = countableLines(db, productOf, placeId);
  const out = [];
  for (const l of list) {
    const x = { materialId: String((l && l.materialId) || ''), variantId: l && typeof l.variantId === 'string' ? l.variantId : '' };
    if (!all.some((y) => sameLine(x, y))) return { error: 'whCountLine' };
    if (!out.some((y) => sameLine(x, y))) out.push(x);
  }
  return { lines: out };
}
/**
 * A count started: { kind: 'month'|'spot'|'free', lines? (free) }. The month's or the week's count already open is
 * given back as it is (one at a time). Returns { note } or { error }.
 */
function startCount(db, { kind, lines = null, date, at, by = null, newId, productOf, placeId = MAIN }) {
  if (!COUNT_KINDS.includes(kind)) return { error: 'whCountKind' };
  const month = date.slice(0, 7);
  const week = weekOf(date);
  // (The month's count, or the week's spot check, not finished yet: that one, not a second. Phase 2: of this place.)
  const same = (db.stockNotes || []).find((n) => n.type === 'count' && !n.opening && n.kind === kind && n.status !== 'done' && n.status !== 'cancelled' && placeOfNote(n) === placeId && (kind === 'month' ? n.month === month : kind === 'spot' ? n.week === week : false));
  if (same) return { note: same };
  // (A line is in one count at a time: counted in two, both differences would be put in. Review, 2 Dec.)
  const busy = busyLines(db, placeId);
  let list;
  if (kind === 'month') list = countableLines(db, productOf, placeId).filter((l) => !busy.has(lineKey(l)));
  else if (kind === 'spot') list = spotPick(db, date, productOf, placeId).lines.filter((l) => !busy.has(lineKey(l)));
  else {
    const r = cleanCountLines(db, lines, productOf, placeId);
    if (r.error) return r;
    const taken = r.lines.find((l) => busy.has(lineKey(l)));
    if (taken) {
      const m = stock.materialOf(db, taken.materialId);
      return { error: 'whCountBusy', params: { name: m ? m.name : '', no: busy.get(lineKey(taken)).no } };
    }
    list = r.lines;
  }
  if (!list.length) return { error: 'whCountEmpty' };
  const note = wh.addNote(db, { id: newId(), type: 'count', kind, ...(kind === 'month' ? { month } : {}), ...(kind === 'spot' ? { week } : {}), lines: list.map((l) => ({ ...l, status: 'open' })), date, at, status: 'open', ...(by ? { by } : {}), ...atField(placeId) });
  return { note };
}
const lineKey = (l) => `${l.materialId}\u0000${typeof l.variantId === 'string' ? l.variantId : ''}`;
/** Lines being counted now at a place (to count, to count again, or waiting for Management): Map(line key → its count note). */
function busyLines(db, placeId = MAIN) {
  const out = new Map();
  for (const n of db.stockNotes || []) {
    if (n.type !== 'count' || n.opening || n.status === 'done' || n.status === 'cancelled' || placeOfNote(n) !== placeId) continue;
    for (const l of n.lines || []) if (['open', 'recount', 'waiting'].includes(l.status)) out.set(lineKey(l), n);
  }
  return out;
}
/** Has the line been counted since (another count put a number in for it after `l.countedAt`)? */
function countedSince(db, note, l) {
  const m = stock.materialOf(db, l.materialId);
  const byV = m && stock.byVariant(m);
  return (db.stockCounts || []).some((c) => c.materialId === l.materialId && c.noteId !== note.id && stock.placeOf(c) === placeOfNote(note) && (!byV || c.variantId === l.variantId) && String(c.createdAt || '') > String(l.countedAt || ''));
}
/** A count's state from its lines: open while a line is to count; waiting while one waits for Management; else done. */
function countStatus(note) {
  if (note.lines.some((l) => l.status === 'open' || l.status === 'recount')) return 'open';
  if (note.lines.some((l) => l.status === 'waiting')) return 'waiting';
  return 'done';
}
/**
 * What a count line's difference is worth: a shortage at its first in, first out cost (at the count's place), a surplus
 * at the zero-stock price.
 */
function diffValue(db, l, placeId = MAIN) {
  const m = stock.materialOf(db, l.materialId);
  if (l.diff < 0) return whHouse.costAt(db, l.materialId, { variantId: slotVariant(m, l.variantId), placeId }, -l.diff);
  return round2(l.diff * stock.zeroStockCost(db, m || { id: l.materialId }));
}
/** A line's difference put into the stock (and the books): the shelf moved by `diff` from what it is now. */
function applyDiff(db, note, l, { date, at, by, newId }) {
  const m = stock.materialOf(db, l.materialId);
  const vid = slotVariant(m, l.variantId);
  const placeId = placeOfNote(note);
  const now = stock.stockOf(db, l.materialId, { variantId: vid, placeId }).qty;
  // (Never cut at zero: a shelf gone below zero meanwhile (pieces owed) still loses exactly the pieces found missing.)
  const r = stock.countStock(db, { materialId: l.materialId, counted: round3(now + l.diff), date, at, id: newId(), by, note: note.no, variantId: vid, placeId, extra: { noteId: note.id } });
  return r;
}
/**
 * Counted lines saved: [{ materialId, variantId, counted }], each a line of the count still to count. The system's
 * number is read now (our shelf, less what waste waiting for Management holds: #222, those pieces are set aside and
 * leave once he approves; kept on the line as `wasteHeld` and `wasteNos` so his card says so); a match is done; a
 * difference is applied, or waits for Management (`needsOk`). Returns { note, saved } or { error }.
 */
function saveCount(db, note, { lines, needsOk = false, date, at, by = null, newId }) {
  if (note.status === 'cancelled') return { error: 'whCountCancelled' };
  if (note.status !== 'open') return { error: 'whCountClosed' };
  if (!Array.isArray(lines) || !lines.length || lines.length > 5000) return { error: 'whCountEmpty' };
  const saved = [];
  for (const x of lines) {
    const key = { materialId: String((x && x.materialId) || ''), variantId: x && typeof x.variantId === 'string' ? x.variantId : '' };
    const l = note.lines.find((y) => sameLine(y, key));
    if (!l) return { error: 'whCountLine' };
    if (l.status !== 'open' && l.status !== 'recount') return { error: 'whCountSaved' };
    const q = whHouse.qtyFor(stock.materialOf(db, l.materialId), x.counted, { min: 0 }); // (#216: whole pieces)
    if (q.error) return q;
    const counted = q.qty;
    if (saved.some((y) => sameLine(y.l, l))) return { error: 'whCountLine' };
    saved.push({ l, counted });
  }
  const placeId = placeOfNote(note);
  const held = whHouse.wasteHeld(db, placeId);
  for (const { l, counted } of saved) {
    const m = stock.materialOf(db, l.materialId);
    const f = whHouse.shelfFree(db, m || { id: l.materialId }, l.variantId, held, placeId);
    const system = f.free;
    Object.assign(l, { counted, system, diff: round3(counted - system), countedAt: at, ...(by ? { countedBy: by } : {}), ...(f.held > 1e-9 ? { wasteHeld: f.held, wasteNos: f.nos } : {}) });
    if (Math.abs(l.diff) <= 1e-9) l.status = 'ok';
    else if (needsOk) Object.assign(l, { status: 'waiting', value: diffValue(db, l, placeId) });
    else {
      l.value = diffValue(db, l, placeId);
      applyDiff(db, note, l, { date, at, by, newId });
      l.status = 'applied';
    }
  }
  note.status = countStatus(note);
  return { note, saved: saved.map((x) => x.l) };
}
/**
 * Management's decision on a count's waiting lines: { lines: [{ materialId, variantId, decision }] } or { all: decision },
 * decision 'approve' (the difference put in now), 'again' (to be counted again), 'reject' (no change).
 */
function decideCount(db, note, body, { date, at, by = null, newId }) {
  const b = body && typeof body === 'object' ? body : {};
  const waiting = note.lines.filter((l) => l.status === 'waiting');
  if (!waiting.length) return { error: 'whCountDecided' };
  const ok = (d) => ['approve', 'again', 'reject'].includes(d);
  let plan;
  if (ok(b.all)) plan = waiting.map((l) => [l, b.all]);
  else {
    if (!Array.isArray(b.lines) || !b.lines.length) return { error: 'whCountDecision' };
    plan = [];
    for (const x of b.lines) {
      const key = { materialId: String((x && x.materialId) || ''), variantId: x && typeof x.variantId === 'string' ? x.variantId : '' };
      const l = waiting.find((y) => sameLine(y, key));
      if (!l || !ok(x.decision) || plan.some(([y]) => y === l)) return { error: 'whCountDecision' };
      plan.push([l, x.decision]);
    }
  }
  for (const [l, d0] of plan) {
    // (Approved after the line was counted again elsewhere (a Finance count): its difference is out of date; counted again.)
    const stale = d0 === 'approve' && countedSince(db, note, l);
    const d = stale ? 'again' : d0;
    const decided = { decision: d, at, date, ...(by ? { by } : {}), ...(stale ? { stale: true } : {}) };
    if (d === 'approve') {
      applyDiff(db, note, l, { date, at, by, newId });
      Object.assign(l, { status: 'applied', decided });
    } else if (d === 'reject') Object.assign(l, { status: 'rejected', decided });
    else {
      // (Counted again: this try kept, the line open again.)
      l.tries = [...(l.tries || []), { counted: l.counted, system: l.system, diff: l.diff, countedAt: l.countedAt, countedBy: l.countedBy, ...(l.wasteHeld ? { wasteHeld: l.wasteHeld } : {}), decided }];
      for (const k of ['counted', 'system', 'diff', 'value', 'countedAt', 'countedBy', 'wasteHeld', 'wasteNos']) delete l[k];
      l.status = 'recount';
    }
  }
  note.status = countStatus(note);
  return { note };
}
/**
 * #226 (QA, 3 Dec 2026): a count in progress cancelled (one started by mistake stayed open for ever, holding its
 * lines). Only while nothing of it waits for Management ('whCountWaits': his to decide, as before). Its lines still to
 * count are dropped (`cancelled`, free for other counts); a line already counted stays as it was (matched, or its
 * difference already put in). Returns { note } or { error }.
 */
function cancelCount(db, note, { date, at, by = null }) {
  if (note.status === 'cancelled') return { error: 'whCountCancelled' };
  if (note.lines.some((l) => l.status === 'waiting')) return { error: 'whCountWaits' };
  if (note.status !== 'open') return { error: 'whCountClosed' };
  for (const l of note.lines) if (l.status === 'open' || l.status === 'recount') l.status = 'cancelled';
  Object.assign(note, { status: 'cancelled', cancelled: { at, date, ...(by ? { by } : {}) } });
  return { note };
}
/**
 * A count as the counter sees it: blind (no system number, no difference) for a line not counted yet. `held` (#222:
 * wh-house wasteHeld): a line still to count says which waste waiting for Management holds pieces of it (`wasteNos`,
 * no number), so the pieces set aside for it aren't counted with the shelf.
 */
function countView(note, held = null) {
  const nos = (l) => { const h = held && held.get(whHouse.keyOf(l.materialId, l.variantId)); return h && h.qty > 1e-9 ? { wasteNos: h.nos } : {}; };
  return { ...note, lines: note.lines.map((l) => (l.status === 'open' || l.status === 'recount' ? { materialId: l.materialId, variantId: l.variantId, status: l.status, ...(l.tries ? { tries: l.tries.length } : {}), ...nos(l) } : l)) };
}
/** Counts with lines waiting for Management. */
const waitingCounts = (db) => (db.stockNotes || []).filter((n) => n.type === 'count' && !n.opening && n.lines.some((l) => l.status === 'waiting'));

// ---------- Waste ----------
/**
 * Waste as sent: { lines: [{ materialId, variantId, qty }], reason, note? }. Returns { lines, reason, note } or { error }.
 * #222: never the pieces waste already waiting for Management holds ('whWasteHeld': how many are free, which notes);
 * and when it will wait for him (`needsOk`) only what our shelf holds ('whWasteNotOnShelf'): pieces that aren't there
 * can't be set aside. Taken at once with nothing waiting on the line: as before (owed when the shelf has none).
 */
function cleanWaste(db, body, { productOf, needsOk = false, placeId = MAIN }) {
  const b = body && typeof body === 'object' ? body : {};
  const reason = text(b.reason, 200);
  if (reason.length < 2) return { error: 'whWasteReason' };
  if (!Array.isArray(b.lines) || !b.lines.length) return { error: 'whWasteEmpty' };
  const r = whHouse.cleanLines(db, b.lines, { productOf });
  if (r.error) return r.error === 'whHandoverEmpty' ? { error: 'whWasteEmpty' } : r;
  // (Phase 2, W-89: at the place where it happened.)
  const held = whHouse.wasteHeld(db, placeId);
  const h = whHouse.heldCheck(db, r.lines, productOf, held, placeId);
  if (h) return h;
  if (needsOk) {
    for (const l of r.lines) {
      const m = stock.materialOf(db, l.materialId);
      const f = whHouse.shelfFree(db, m, l.variantId, held, placeId);
      if (l.qty > f.free + 1e-9) return { error: 'whWasteNotOnShelf', params: { name: whHouse.lineLabel(db, m, l.variantId, productOf), have: Math.max(0, f.free) } };
    }
  }
  return { lines: r.lines, reason, note: text(b.note, 300) };
}
/** Each line used as waste from our shelf (the note's place), first in first out (owed when there is none). */
function takeWaste(db, note, { date, at, by, newId }) {
  for (const l of note.lines) {
    const m = stock.materialOf(db, l.materialId);
    const mv = stock.consume(db, { materialId: l.materialId, qty: l.qty, kind: 'waste', date, at, id: newId(), note: `${note.no}: ${note.reason}`.slice(0, 200), by, variantId: slotVariant(m, l.variantId), placeId: placeOfNote(note) });
    mv.noteId = note.id;
    Object.assign(l, { moveId: mv.id, cost: mv.cost, ...(mv.owed > 0 ? { owed: mv.owed } : {}) });
  }
}
/** Waste, applied: taken at once, or waiting for Management (`needsOk`, the pieces stay on the shelf till then). */
function applyWaste(db, { lines, reason, note = '', needsOk = false, date, at, by = null, newId, placeId = MAIN }) {
  const n = wh.addNote(db, { id: newId(), type: 'waste', reason, lines: lines.map((l) => ({ ...l })), date, at, status: needsOk ? 'waiting' : 'done', ...(by ? { by } : {}), ...(note ? { note } : {}), ...atField(placeId) });
  if (needsOk) {
    for (const l of n.lines) {
      const m = stock.materialOf(db, l.materialId);
      l.value = whHouse.costAt(db, l.materialId, { variantId: slotVariant(m, l.variantId), placeId }, l.qty);
    }
  } else takeWaste(db, n, { date, at, by, newId });
  return n;
}
/**
 * Management's decision on waiting waste: approved (taken now), or rejected (nothing moves, the pieces free again).
 * #222: approved only while our shelf still holds its pieces ('whWasteShort', how many are left): never below zero.
 */
function decideWaste(db, note, { approve, why = '', date, at, by = null, newId, productOf = null }) {
  if (note.status !== 'waiting') return { error: 'whWasteDecided' };
  if (approve) {
    for (const l of note.lines) {
      const m = stock.materialOf(db, l.materialId);
      const left = stock.stockOf(db, l.materialId, { variantId: m ? slotVariant(m, l.variantId) : l.variantId, placeId: placeOfNote(note) }).qty;
      if (left + 1e-9 < l.qty) return { error: 'whWasteShort', params: { name: whHouse.lineLabel(db, m, l.variantId, productOf), left: Math.max(0, left), qty: l.qty } };
    }
    takeWaste(db, note, { date, at, by, newId });
    note.status = 'done';
  } else note.status = 'rejected';
  note.decided = { approve: Boolean(approve), at, date, ...(by ? { by } : {}), ...(why ? { why: text(why, 300) } : {}) };
  return { note };
}
const waitingWaste = (db) => (db.stockNotes || []).filter((n) => n.type === 'waste' && n.status === 'waiting');

// ---------- Customer returns ----------
/** An order's item by its id, or null. */
const itemOf = (db, itemId) => { for (const o of db.orders || []) for (const x of o.items || []) if (x.id === itemId) return x; return null; };
/** Is an order's item a gift copy (#263, «أضف هدية»)? Its own stock blank is the gift's cost (5500), as the books say. */
const giftItem = (db, itemId) => Boolean((itemOf(db, itemId) || {}).gift);
/**
 * What an order's item used and can still come back: [{ materialId, variantId, qty, unitCost, account }]. The account
 * is the one the books used for that blank (#268: a gift copy's blank went to 5500, so it comes back off 5500).
 */
function returnable(db, itemId) {
  const out = [];
  let gift = null;
  for (const mv of db.stockMoves || []) {
    if (mv.itemId !== itemId || mv.kind !== 'use' || mv.undone || !(mv.qty > 0)) continue;
    const vid = stock.variantOf(mv);
    let l = out.find((x) => x.materialId === mv.materialId && x.variantId === vid);
    if (gift === null) gift = giftItem(db, itemId);
    if (!l) out.push(l = { materialId: mv.materialId, variantId: vid, used: 0, cost: 0, back: 0, account: mv.account && ledger.FIXED_CODES.has(mv.account) ? mv.account : mv.note === 'gift' || gift ? '5500' : ledger.usedAccountOf(db, mv.materialId) });
    l.used = round3(l.used + mv.qty);
    l.cost = round2(l.cost + mv.cost);
  }
  for (const n of db.stockNotes || []) {
    if (n.type !== 'return' || n.itemId !== itemId) continue;
    for (const x of n.lines) { const l = out.find((y) => sameLine(y, x)); if (l) l.back = round3(l.back + x.qty); }
  }
  return out.map((l) => ({ materialId: l.materialId, variantId: l.variantId, qty: round3(l.used - l.back), unitCost: round2(l.cost / l.used), account: l.account })).filter((l) => l.qty > 1e-9);
}
/**
 * W-95 (the owner's correction of 3 Dec 2026, evening): was an order's item made (printed, or made at a printer or
 * workshop)? A plain blank sold unprinted (its design `kind: 'blank'`) was not: it goes back to its blank as before. A
 * made piece is never put back as a blank: it waits for Management («احتفظ بيه كمنتج جاهز» or «هالك»).
 */
const madeItem = (db, item) => { const d = item && (db.designs || {})[item.designId]; return !(d && d.kind === 'blank'); };
/**
 * A customer return as sent: { lines: [{ materialId, variantId, qty, to: 'stock'|'waste'|'sample' }], reason? }, for
 * what the item used, once its order has shipped or was cancelled (its cost is then out of 1320). A made item (`made`,
 * by default madeItem): each line waits for Management (`to: 'decide'`, whatever was sent). Returns { lines, reason,
 * made } or { error, params }.
 */
function cleanReturn(db, order, itemId, body, { productOf = null, made = null } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  if (!order.cancelled && !(order.shipment && order.shipment.shippedAt)) return { error: 'whReturnNotShipped' };
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 30) return { error: 'whReturnEmpty' };
  const can = returnable(db, itemId);
  if (!can.length) return { error: 'whReturnNothing' };
  const isMade = made === null ? madeItem(db, (order.items || []).find((x) => x.id === itemId)) : Boolean(made);
  const lines = [];
  for (const x of b.lines) {
    const key = { materialId: String((x && x.materialId) || ''), variantId: x && typeof x.variantId === 'string' ? x.variantId : '' };
    const c = can.find((y) => sameLine(y, key));
    if (!c) return { error: 'whReturnLine' };
    if (!isMade && !RETURN_TO.includes(x.to)) return { error: 'whReturnTo' };
    const m = stock.materialOf(db, key.materialId);
    const q = whHouse.qtyFor(m, x.qty); // (#216: whole pieces)
    if (q.error) return q;
    const qty = q.qty;
    const already = lines.filter((y) => sameLine(y, key)).reduce((s, y) => s + y.qty, 0);
    if (qty + already > c.qty + 1e-9) {
      // (#220: the line named: one return can hold several lines of the same shirt.)
      return { error: 'whReturnTooMany', params: { name: whHouse.lineLabel(db, m, key.variantId, productOf), left: c.qty } };
    }
    lines.push({ ...key, qty, to: isMade ? RETURN_DECIDE : x.to, unitCost: c.unitCost, account: c.account });
  }
  return { lines, reason: text(b.reason, 200), made: isMade };
}
/**
 * W-95: what a printer or workshop charged for an item (its job charges), per unit of what the item used (its blanks'
 * use moves), and the account it went to (5200; 5500 for a gift copy). #267 (Management, 4 Dec 2026): a part not priced
 * yet is taken at the estimate the books took when the order shipped (D-75: the print and embroidery cost typed for
 * the product, as «الأرباح والطلبات» counts it), and the answer says so (`estimate: true`); settleHouseCost moves the
 * difference when the charge is priced.
 */
function houseCostOf(db, item) {
  const charges = (db.jobCharges || []).filter((j) => j.itemId === item.id && !j.void);
  const charged = charges.reduce((n, j) => n + (Number(j.amount) || 0), 0);
  const used = (db.stockMoves || []).filter((mv) => mv.itemId === item.id && mv.kind === 'use' && !mv.undone).reduce((n, mv) => n + (Number(mv.qty) || 0), 0);
  const account = item.gift ? '5500' : '5200';
  if (!(used > 0)) return { perUnit: 0, account };
  // (As D-75 in src/ledger.js: a priced whole job or print job ends the print estimate; a priced whole or embroidery job, the embroidery one.)
  const kind = (j) => (!j.jobId ? 'whole' : j.process === 'embroidery' ? 'emb' : 'print');
  // (QA #330: a remake at our cost comes on top of the first making: it ends no estimate.)
  const priced = new Set(charges.filter((j) => Number(j.amount) > 0 && !require('./accounting').remakeCharge(item, j)).map(kind));
  const c = require('./accounting').itemCost(db.costs || {}, { ...item, actualCost: undefined });
  const est = round2((priced.has('whole') || priced.has('print') ? 0 : Number(c.print) || 0) + (priced.has('whole') || priced.has('emb') ? 0 : Number(c.embroidery) || 0));
  return { perUnit: round2((charged + Math.max(0, est)) / used), account, ...(est > 0 ? { estimate: true } : {}) };
}
/** A made piece's return line with the printer's or workshop's part per piece as it stands (#267). */
const withHouse = (l, h) => {
  const { houseEstimate, ...rest } = l;
  return { ...rest, houseCost: h.perUnit, houseAccount: h.account, ...(h.estimate ? { houseEstimate: true } : {}) };
};
/**
 * A customer return, applied (RT-…). A plain item, back to stock: a lot on our shelf (phase 2: at `placeId`, the place
 * it came back to, W-89) at the piece's own cost (`source: 'custReturn'`, Dr 1300 / Cr the account it was used to);
 * waste or a sample: recorded only. A made item (W-95): the note waits for Management (`status: 'waiting'`, `made`),
 * with each line's blank cost and the printer's or workshop's part, and what a kept piece will be (its product, its
 * design, `readyFrom` the library design a new order matches it by).
 */
function applyReturn(db, { order, item, lines, reason = '', made = false, readyFrom = null, date, at, by = null, newId, placeId = MAIN }) {
  const noteId = newId();
  const house = made ? houseCostOf(db, item) : null;
  const rows = lines.map((l) => {
    const row = { materialId: l.materialId, variantId: l.variantId, qty: l.qty, to: l.to };
    if (l.to === RETURN_DECIDE) Object.assign(row, withHouse({ unitCost: l.unitCost, account: l.account }, house));
    if (l.to === 'stock') {
      const m = stock.materialOf(db, l.materialId);
      const lot = stock.addLot(db, { materialId: l.materialId, qty: l.qty, unitCost: l.unitCost, date, source: 'custReturn', at, id: newId(), variantId: stock.byVariant(m) ? l.variantId : '', placeId });
      Object.assign(lot, { noteId, itemId: item.id, orderNo: order.number, account: l.account });
      Object.assign(row, { lotId: lot.id, unitCost: l.unitCost });
    }
    return row;
  });
  const waits = rows.some((r) => r.to === RETURN_DECIDE);
  return wh.addNote(db, { id: noteId, type: 'return', itemId: item.id, orderNo: order.number, lines: rows, date, at, status: waits ? 'waiting' : 'done', ...(waits ? { made: true, productId: item.productId, designId: item.designId, ...(readyFrom ? { readyFrom } : {}) } : {}), ...(by ? { by } : {}), ...(reason ? { reason } : {}), ...atField(placeId) });
}
/** W-95: made pieces back from customers, waiting for Management's decision. */
const waitingReturns = (db) => (db.stockNotes || []).filter((n) => n.type === 'return' && n.status === 'waiting');
/** A made piece's line: its cost by the account it was booked to (its blank's, the printer's or workshop's), for the books. */
const costLinesOf = (l) => {
  const by = new Map();
  const add = (acc, v) => { if (v > 0) by.set(acc, round2((by.get(acc) || 0) + v)); };
  add(l.account || '5100', round2((Number(l.unitCost) || 0) * l.qty));
  add(l.houseAccount || '5200', round2((Number(l.houseCost) || 0) * l.qty));
  return [...by].map(([account, amount]) => ({ account, amount }));
};
/** A made piece's return lines with their full cost per piece (the blank's and the printer's or workshop's) and in all. */
function returnCost(note) {
  const lines = (note.lines || []).filter((l) => l.to === RETURN_DECIDE || l.to === 'kept' || (l.to === 'waste' && l.made));
  const each = lines.map((l) => ({ ...l, fullCost: round2((Number(l.unitCost) || 0) + (Number(l.houseCost) || 0)) }));
  return { lines: each, total: round2(each.reduce((n, l) => n + l.fullCost * l.qty, 0)) };
}
/**
 * W-95: Management's decision on a made piece back from a customer (`keep`): «احتفظ بيه كمنتج جاهز» puts it in stock as a
 * ready-made piece (a new stock item of kind 'ready' for this returned piece: its product, its sizes × colours, its
 * design, the order it came from; offered as a gift and to fill a matching paid order, W-52), at its full cost: the
 * blank's and the printer's or workshop's charge (`source: 'readyReturn'` lots with `costLines`; the books, src/ledger.js: Dr the ready-made pieces'
 * stock / Cr the accounts the cost was in). «هالك»: our waste (the books: Dr 5400 / Cr the same accounts). Returns
 * { note, item? } or { error }.
 */
function decideReturn(db, note, { keep, date, at, by = null, newId, productOf = () => null }) {
  if (!note || note.type !== 'return') return { error: 'whReturnGone' };
  if (note.status !== 'waiting') return { error: 'whReturnDecided' };
  // (#267: the printer's or workshop's part as it stands now: priced since the return came, or still the estimate.)
  const ofItem = itemOf(db, note.itemId);
  if (ofItem) { const h = houseCostOf(db, ofItem); note.lines = note.lines.map((l) => (l.to === RETURN_DECIDE ? withHouse(l, h) : l)); }
  const cost = returnCost(note);
  let item = null;
  if (keep) {
    const product = note.productId ? productOf(note.productId) : null;
    const pname = product && product.name ? (typeof product.name === 'object' ? product.name.ar || product.name.en : product.name) : note.productId || '';
    item = {
      id: newId(), name: `${pname} (مرتجع ${note.orderNo})`.slice(0, 80), unit: 'piece', kind: 'ready', mode: 'stock', lowAt: null, suppliers: [], gift: true,
      ...(product ? { productId: note.productId, variants: wh.savedVariants(db, product, []) } : {}),
      ...(note.readyFrom ? { designId: note.readyFrom } : {}),
      returned: { noteId: note.id, noteNo: note.no, orderNo: note.orderNo, itemId: note.itemId, designId: note.designId || null },
      createdAt: at,
    };
    db.materials ||= [];
    db.materials.push(item);
    for (const l of cost.lines) {
      const lot = stock.addLot(db, { materialId: item.id, qty: l.qty, unitCost: l.fullCost, date, source: 'readyReturn', at, id: newId(), variantId: product ? l.variantId : '', placeId: note.placeId || MAIN });
      Object.assign(lot, { noteId: note.id, itemId: note.itemId, orderNo: note.orderNo, costLines: costLinesOf(l) });
      l.lotId = lot.id;
    }
  }
  // (Waste: the line `{ to: 'waste', made: true, costLines }` is what the books post, Dr 5400 / Cr those accounts.)
  note.lines = note.lines.map((l) => {
    if (l.to !== RETURN_DECIDE) return l;
    const c = cost.lines.find((x) => sameLine(x, l));
    return keep ? { ...l, to: 'kept', ...(c && c.lotId ? { lotId: c.lotId } : {}) } : { ...l, to: 'waste', made: true, itemId: note.itemId, costLines: costLinesOf(c || l) };
  });
  note.status = 'done';
  note.decided = { keep: Boolean(keep), at, date, cost: cost.total, ...(item ? { materialId: item.id } : {}), ...(by ? { by } : {}) };
  return { note, item };
}
/**
 * #267 (Management, 4 Dec 2026): a printer's or workshop's charge for an item priced (typed, or put right by its
 * invoice): a made piece of that item back from a customer that took the estimate takes the real part now. Waiting: its
 * lines. Kept: its ready-made lots and the pieces already used from them (as a bill matched to a receipt does,
 * stock.repriceLot) with their cost lines, so the books move the difference (1345 ↔ 5200). Made waste: its cost lines
 * (5400 ↔ 5200). Called inside the store's mutate wherever a job charge is priced. Returns how many lines changed.
 */
function settleHouseCost(db, itemId) {
  const item = itemOf(db, itemId);
  if (!item) return 0;
  const h = houseCostOf(db, item);
  let n = 0;
  for (const note of db.stockNotes || []) {
    if (note.type !== 'return' || note.itemId !== itemId || note.void || note.status === 'cancelled') continue;
    let changed = false;
    note.lines = (note.lines || []).map((l) => {
      if (!l || !l.houseEstimate || !(l.to === RETURN_DECIDE || l.to === 'kept' || (l.to === 'waste' && l.made))) return l;
      if (round2(Number(l.houseCost) || 0) === h.perUnit && Boolean(h.estimate)) return l;
      const next = withHouse(l, h);
      if (l.to === 'kept') {
        const lot = (db.stockLots || []).find((x) => x.id === l.lotId);
        if (lot) {
          lot.costLines = costLinesOf(next);
          for (const x of stock.familyOf(db, lot)) stock.repriceLot(db, x, round2((Number(next.unitCost) || 0) + next.houseCost));
        }
      }
      if (l.to === 'waste') next.costLines = costLinesOf(next);
      changed = true;
      n += 1;
      return next;
    });
    if (changed && note.decided) note.decided.cost = returnCost(note).total;
  }
  return n;
}
/** W-95: how many made pieces back from customers wait for Management (the «اليوم» card «مرتجعات مستنية قرارك»). */
const returnsWaiting = (db) => waitingReturns(db).length;
/**
 * W-95 (the owner, 3 Dec 2026): a kept returned ready-made piece made waste later, at any time, by Management: all of it
 * still in stock, at its cost (a waste note, WST, done at once: the books, Dr 5400 / Cr its stock). Returns { note } or
 * { error } ('whNotReturned', 'whNothingLeft').
 */
function wasteReady(db, m, { date, at, by = null, newId, why = '' }) {
  if (!wh.isReturned(m)) return { error: 'whNotReturned' };
  const slots = new Map();
  for (const l of stock.lotsOf(db, m.id)) {
    const k = `${stock.variantOf(l)}\u0000${stock.placeOf(l)}`;
    const cur = slots.get(k) || { variantId: stock.variantOf(l), placeId: stock.placeOf(l), qty: 0 };
    cur.qty = round3(cur.qty + l.left);
    slots.set(k, cur);
  }
  const list = [...slots.values()].filter((x) => x.qty > 1e-9);
  if (!list.length) return { error: 'whNothingLeft' };
  const noteId = newId();
  const lines = list.map((x) => {
    const mv = stock.consume(db, { materialId: m.id, qty: x.qty, kind: 'waste', date, at, id: newId(), by, note: 'returnedReady', variantId: x.variantId, placeId: x.placeId });
    mv.noteId = noteId;
    return { materialId: m.id, variantId: x.variantId, qty: x.qty, moveId: mv.id, cost: mv.cost, ...(x.placeId !== MAIN ? { placeId: x.placeId } : {}) };
  });
  const reason = text(why, 200) || 'منتج جاهز مرتجع: قرار الإدارة';
  return { note: wh.addNote(db, { id: noteId, type: 'waste', reason, returnedReady: true, lines, date, at, status: 'done', decided: { approve: true, at, date, ...(by ? { by } : {}) }, ...(by ? { by } : {}) }) };
}
// The books (W-95): a kept made piece (a `readyReturn` lot) and one decided as waste (a return line `{ to: 'waste', made:
// true }`) are posted by src/ledger.js postReturnedMade (D-73); a kept one made waste later is a 'waste' move (Dr 5400 /
// Cr its stock account, 1345).
// The books: a piece back to stock from a customer: Dr 1300 / Cr the account it was used to (5100), at its own cost.
ledger.addRule((db, out, ctx) => {
  const notes = new Map((db.stockNotes || []).filter((n) => n.type === 'return').map((n) => [n.id, n]));
  for (const l of db.stockLots || []) {
    if (l.source !== 'custReturn' || l.void || l.voided) continue;
    const v = round2(l.qty * l.unitCost);
    if (!(v > 0)) continue;
    const n = notes.get(l.noteId);
    const no = n ? n.no : '';
    const acc = l.account && ledger.FIXED_CODES.has(l.account) ? l.account : ledger.usedAccountOf(db, l.materialId);
    out.push(ledger.entry(`wht-${l.id}`, l.date, l.createdAt, { type: 'stockNote', id: l.noteId, no, materialId: l.materialId, orderNo: l.orderNo || '' }, L(`Customer return ${no} ${l.orderNo || ''} to stock: ${ctx.materialName(l.materialId)}`, `مرتجع ${no} ${l.orderNo || ''} للمخزن: ${ctx.materialName(l.materialId)}`),
      [ledger.dr(ledger.stockAccountOf(db, l.materialId), v), ledger.cr(acc, v)]));
  }
});

// ---------- Ready-made pieces ----------
/**
 * A ready-made piece for a paid item (W-12): a ready stock item of the item's product and ready design (`readyFrom`,
 * the library design it was added from, unchanged), holding on our shelf every size × colour the item takes. Returns
 * { materialId, lines: [{ variantId, qty }], placeId? (not `main`) } or null. Phase 2 (W-89): looked for at `placeId` (the place the
 * item is issued from) first, then at our other places: one found elsewhere is offered with a transfer.
 */
function readyFor(db, item, readyFrom, args, placeId = MAIN) {
  // (Not for an item with pieces handed over to a workshop for it, or made there: it is being made. Review, 2 Dec.)
  if (!readyFrom || stock.tookFor(db, item.id) || whHouse.heldFor(db, item.id).size) return null;
  const opened = wh.openedIds(db);
  const live = places.liveIds(db);
  for (const p of [placeId, ...live.filter((x) => x !== placeId)]) {
    const held = whHouse.wasteHeld(db, p);
    for (const m of db.materials || []) {
      // (W-95, the owner's correction of 3 Dec 2026: only made pieces customers returned and Management kept (`returned`),
      // of the same design, product and size × colour; they start from the return itself, no first count needed.)
      if (m.archived || m.kind !== 'ready' || !m.returned || m.productId !== item.productId || m.designId !== readyFrom) continue;
      const lines = stock.itemLines(m, item, Math.max(1, Number(args && args.pieces) || 1)).map((l) => ({ variantId: typeof l.variantId === 'string' ? l.variantId : '', qty: l.qty }));
      // (#222: not a piece waste waiting for Management holds.)
      if (lines.every((l) => whHouse.shelfFree(db, m, l.variantId, held, p).free + 1e-9 >= l.qty)) return { materialId: m.id, lines, ...atField(p) };
    }
  }
  return null;
}
/**
 * The ready piece issued for the item (an OUT note marked `ready`) from the place it is issued from (`placeId`): it
 * takes nothing more when done. One at another place only: 'whReadyElsewhere' (a transfer first, W-89).
 */
function useReady(db, { order, item, readyFrom, args, date, at, by = null, newId, placeId = MAIN }) {
  if (stock.tookFor(db, item.id)) return { error: 'whIssued' };
  if (whHouse.heldFor(db, item.id).size) return { error: 'whReadyHanded' };
  const r = readyFor(db, item, readyFrom, args, placeId);
  if (!r) return { error: 'whNoReady' };
  if (placeOfNote(r) !== placeId) return { error: 'whReadyElsewhere', placeId: placeOfNote(r) };
  const m = stock.materialOf(db, r.materialId);
  const noteId = newId();
  // (ni: marked `ready`: a ready-made piece is made by no printer or workshop now, so «الأرباح والطلبات» doesn't flag it as
  // made with no charge from one. §3.3 point 3.)
  const moves = r.lines.map((l) => Object.assign(stock.consume(db, { materialId: m.id, qty: l.qty, kind: 'use', date, at, id: newId(), itemId: item.id, orderNo: order.number, by, variantId: slotVariant(m, l.variantId), placeId }), { noteId, ready: true }));
  const note = wh.addNote(db, { id: noteId, type: 'issue', ready: true, itemId: item.id, orderNo: order.number, lines: moves.map((mv) => ({ materialId: mv.materialId, variantId: stock.variantOf(mv), qty: mv.qty })), moveIds: moves.map((mv) => mv.id), date, at, status: 'done', ...(by ? { by } : {}), ...atField(placeId) });
  return { note, moves };
}

module.exports = {
  COUNT_KINDS, RETURN_TO, SPOT_LINES, weekOf, mondayOf, monthEnd, countableLines, spotPick, monthCount,
  cleanCountLines, startCount, saveCount, decideCount, cancelCount, countView, countStatus, waitingCounts,
  cleanWaste, applyWaste, decideWaste, waitingWaste,
  returnable, cleanReturn, applyReturn, RETURN_DECIDE, madeItem, houseCostOf, settleHouseCost, waitingReturns, returnsWaiting, returnCost, decideReturn, wasteReady,
  readyFor, useReady, placeOfNote,
};
