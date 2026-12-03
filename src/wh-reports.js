'use strict';

/**
 * «المخزن» stage 6: reports (plan §6 stage 6; docs/warehouse/decisions.md W-56 to W-60; how it works:
 * docs/warehouse/how-it-works.md §5). Pure functions on the shop's data (`db`), read only:
 *
 *  - The stock's value (`stockValue`): every stock item and line, on our shelf, at printers & workshops and on the way,
 *    by kind, and the whole (what account 1300 holds).
 *  - Moves per item (`movesOf`): every piece in and out of one stock item over a period, with its note, order and who,
 *    and what we held before, after each move and at the end.
 *  - Losses per workshop (`houseLosses`): what each printer & workshop was handed, gave back good, unused, spoiled or
 *    missing over a period, and what Management decided (the workshop paid, our waste, waiting).
 *  - Slow-moving lines (`slowLines`): on our shelf and not used for a while.
 *  - The month-end count sheet (`countSheet`): every line to count, blind (no system number), to print.
 */
const stock = require('./stock');
const wh = require('./warehouse');
const whControl = require('./wh-control');

const MAIN = stock.MAIN;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`));
const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const dayOfRec = (x) => String(x.date || String(x.createdAt || '').slice(0, 10));
const noteNo = (db) => { const m = new Map((db.stockNotes || []).map((n) => [n.id, n.no])); return (id) => (id ? m.get(id) || null : null); };
const inPeriod = (d, from, to) => (!from || d >= from) && (!to || d <= to);
/** A period as asked: { from?, to? } days (`badDate` otherwise; `to` before `from` is swapped back). */
function periodOf(q) {
  const from = q && q.from ? String(q.from) : null;
  const to = q && q.to ? String(q.to) : null;
  if ((from && !isDay(from)) || (to && !isDay(to))) return { error: 'badDate' };
  return from && to && to < from ? { from: to, to: from } : { from, to };
}
const placeKind = (p) => (p === MAIN ? 'main' : p.startsWith('h-') ? 'houses' : wh.isWay(p) ? 'way' : 'other');

// ---------- The stock's value ----------
/**
 * Every stock item (archived ones too while they hold something) and its lines: on our shelf (`main`), at printers &
 * workshops (`houses`), on the way (`way`), and all of it (`all`); each { qty, value }. Pieces owed (used before any came
 * in) count against their place. Returns { items, byKind, total } (total.all.value = what account 1300 holds).
 */
function stockValue(db, productOf) {
  const items = [];
  const zero = () => ({ qty: 0, value: 0 });
  const add = (a, q, v) => { a.qty = round3(a.qty + q); a.value = round2(a.value + v); };
  const total = { main: zero(), houses: zero(), way: zero(), all: zero() };
  const byKind = {};
  for (const m of db.materials || []) {
    const lines = new Map();
    const lineOf = (vid) => {
      if (!lines.has(vid)) lines.set(vid, { variantId: vid, main: zero(), houses: zero(), way: zero(), all: zero() });
      return lines.get(vid);
    };
    const put = (x, q, v) => {
      const k = placeKind(stock.placeOf(x));
      const l = lineOf(stock.variantOf(x));
      if (k !== 'other') add(l[k], q, v);
      add(l.all, q, v);
    };
    for (const l of db.stockLots || []) if (l.materialId === m.id && !l.void && !l.voided && l.left > 1e-9) put(l, l.left, l.left * l.unitCost);
    for (const x of db.stockMoves || []) if (x.materialId === m.id && x.owed > 1e-9 && !x.undone) put(x, -x.owed, -x.owed * (x.owedUnit || 0));
    const rows = [...lines.values()].filter((l) => Math.abs(l.all.qty) > 1e-9 || Math.abs(l.all.value) > 0.004);
    if (!rows.length) continue;
    const kind = wh.kindOf(db, m);
    const sum = { main: zero(), houses: zero(), way: zero(), all: zero() };
    for (const r of rows) for (const k of Object.keys(sum)) add(sum[k], r[k].qty, r[k].value);
    for (const k of Object.keys(total)) add(total[k], sum[k].qty, sum[k].value);
    byKind[kind] ||= zero();
    add(byKind[kind], sum.all.qty, sum.all.value);
    const grid = m.productId ? wh.linesOf(db, m, productOf(m.productId)) : [];
    items.push({ materialId: m.id, name: m.name, unit: m.unit, kind, ...(m.archived ? { archived: true } : {}), ...sum,
      lines: rows.map((r) => { const g = grid.find((x) => x.id === r.variantId); return { ...r, code: (g && g.code) || '' }; }) });
  }
  items.sort((a, b) => b.all.value - a.all.value || String(a.name).localeCompare(String(b.name)));
  return { items, byKind, total };
}

// ---------- Moves per item ----------
/**
 * One stock item's moves over a period: pieces in (a bill, a receipt, a count's surplus, a customer return…), out
 * (used, waste, a count's shortage, a supplier return, a workshop's gap it pays) and moved (between places or sizes ×
 * colours: ours still). `qty` is signed (+ in, − out, 0 moved). `heldBefore` is what we held (every place) before the
 * period, `held` after each move, `heldAfter` at its end; `totalIn` and `totalOut` the period's pieces in and out. A cancelled bill's lot and a move taken back are listed,
 * marked, and count for nothing.
 */
function movesOf(db, materialId, { from = null, to = null } = {}) {
  const no = noteNo(db);
  // (A count's surplus lot and shortage move carry its id (`<count>-in`, `<count>-out`); the count record its note.)
  const counts = new Map((db.stockCounts || []).filter((c) => c.materialId === materialId).map((c) => [c.id, c]));
  const countOf = (id, end) => (String(id).endsWith(end) ? counts.get(String(id).slice(0, -end.length)) || null : null);
  // #213: who, on every line. A lot keeps no name: its note (or count) does, and a bill on the way says who entered it.
  const notes = new Map((db.stockNotes || []).map((x) => [x.id, x]));
  const bills = new Map((db.bills || []).map((b) => [b.id, b]));
  const whoOf = (noteId, count, billId) => (notes.get(noteId) || {}).by || (count && count.by) || (bills.get(billId) || {}).byName || null;
  const rows = [];
  for (const l of db.stockLots || []) {
    if (l.materialId !== materialId || l.source === 'transfer') continue;
    const gone = Boolean(l.void || l.voided);
    const count = l.source === 'count' ? countOf(l.id, '-in') : null;
    const noteId = l.noteId || (l.receipt && l.receipt.noteId) || (count && count.noteId) || null;
    rows.push({ id: l.id, type: 'in', kind: l.source, date: dayOfRec(l), at: l.createdAt || '', qty: gone ? 0 : l.qty, pieces: l.qty, unitCost: l.unitCost, value: round2(l.qty * l.unitCost),
      variantId: stock.variantOf(l), placeId: stock.placeOf(l), ...(l.billId ? { billId: l.billId } : {}), ...(l.partyId ? { partyId: l.partyId } : {}),
      noteNo: no(noteId), by: whoOf(noteId, count, l.billId || l.wasBill), ...(l.orderNo ? { orderNo: l.orderNo } : {}), ...(gone ? { void: true } : {}) });
  }
  for (const x of db.stockMoves || []) {
    if (x.materialId !== materialId) continue;
    const count = x.kind === 'count' ? countOf(x.id, '-out') : null;
    const noteId = x.noteId || (count && count.noteId) || null;
    const base = { id: x.id, kind: x.kind, date: dayOfRec(x), at: x.createdAt || '', variantId: stock.variantOf(x), placeId: stock.placeOf(x), noteNo: no(noteId), by: x.by || whoOf(noteId, count, null),
      ...(x.orderNo ? { orderNo: x.orderNo } : {}), ...(x.note ? { note: x.note } : {}), ...(x.partyId ? { partyId: x.partyId } : {}), ...(x.undone ? { undone: true } : {}) };
    if (x.kind === 'transfer') rows.push({ ...base, type: 'moved', qty: 0, pieces: x.qty, value: x.value || 0, from: x.from, to: x.to });
    else rows.push({ ...base, type: 'out', qty: x.undone ? 0 : -x.qty, pieces: x.qty, cost: x.cost, ...(x.owed > 1e-9 ? { owed: x.owed } : {}) });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date) || String(a.at).localeCompare(String(b.at)) || a.id.localeCompare(b.id));
  let bal = 0;
  let before = 0;
  const out = [];
  for (const r of rows) {
    if (from && r.date < from) { before = round3(before + r.qty); bal = before; continue; }
    if (to && r.date > to) continue;
    bal = round3(bal + r.qty);
    out.push({ ...r, held: bal });
  }
  const sum = (t) => round3(out.filter((r) => r.type === t).reduce((s, r) => s + r.qty, 0));
  return { from, to, heldBefore: before, totalIn: sum('in'), totalOut: round3(-sum('out')), heldAfter: bal, moves: out };
}

// ---------- Losses per workshop ----------
/**
 * Per printer & workshop over a period (by the hand-over's and the return's day): pieces handed over (not cancelled),
 * back good, unused, spoiled, missing, still out now (`stillOut`); the gaps decided (the workshop paid, our waste:
 * pieces and cost) and waiting for Management (`gapWaiting`). `lossRate`: (spoiled + missing) ÷ what came back, in %.
 */
function houseLosses(db, { from = null, to = null } = {}) {
  const by = new Map();
  const row = (partyId) => {
    if (!by.has(partyId)) by.set(partyId, { partyId, handovers: 0, handed: 0, good: 0, unused: 0, spoiled: 0, missing: 0, stillOut: 0, charged: 0, wasted: 0, chargedCost: 0, wastedCost: 0, gapWaiting: 0, gapWaitingCost: 0 });
    return by.get(partyId);
  };
  const notes = db.stockNotes || [];
  for (const n of notes) {
    if (n.type !== 'handover' || n.status === 'cancelled') continue;
    const r = row(n.partyId);
    if (inPeriod(n.date, from, to)) {
      r.handovers += 1;
      r.handed = round3(r.handed + n.lines.reduce((s, l) => s + l.qty, 0));
    }
    if (n.status === 'out') {
      const back = notes.filter((b) => b.type === 'back' && b.handoverId === n.id);
      const came = back.reduce((s, b) => s + b.lines.reduce((t, l) => t + (l.good || 0) + (l.spoiled || 0) + (l.missing || 0) + (l.unused || 0), 0), 0);
      r.stillOut = round3(r.stillOut + n.lines.reduce((s, l) => s + l.qty, 0) - came);
    }
  }
  for (const b of notes) {
    if (b.type !== 'back' || !inPeriod(b.date, from, to)) continue;
    const r = row(b.partyId);
    for (const k of ['good', 'unused', 'spoiled', 'missing']) r[k] = round3(r[k] + b.lines.reduce((s, l) => s + (l[k] || 0), 0));
    if (b.decision) {
      for (const l of b.decision.lines) { r.charged = round3(r.charged + (l.charged || 0)); r.wasted = round3(r.wasted + (l.wasted || 0)); }
      r.chargedCost = round2(r.chargedCost + (b.decision.chargedCost || 0));
      r.wastedCost = round2(r.wastedCost + (b.decision.wastedCost || 0));
    } else if (b.gap && b.status === 'waiting') {
      r.gapWaiting = round3(r.gapWaiting + b.gap.pieces);
      r.gapWaitingCost = round2(r.gapWaitingCost + b.gap.cost);
    }
  }
  return [...by.values()].map((r) => {
    const back = r.good + r.unused + r.spoiled + r.missing;
    return { ...r, lossRate: back > 0 ? Math.round(((r.spoiled + r.missing) / back) * 1000) / 10 : null };
  }).sort((a, b) => (b.spoiled + b.missing) - (a.spoiled + a.missing) || b.handed - a.handed);
}

// ---------- Slow-moving lines ----------
/**
 * Lines on our shelf not used for `days` days (default 60) by `today`: no use, bulk issue or hand-over since, and in
 * stock since before then. With the day last used (null: never), what is on the shelf and its value; the most value
 * first.
 */
function slowLines(db, productOf, { days = 60, today }) {
  const since = addDays(today, -days);
  const out = [];
  const opened = wh.openedIds(db);
  for (const m of db.materials || []) {
    if (m.archived) continue;
    const grid = m.productId ? wh.linesOf(db, m, productOf(m.productId)) : null;
    const vids = new Set((db.stockLots || []).filter((l) => l.materialId === m.id && !l.void && !l.voided && l.left > 1e-9 && stock.placeOf(l) === MAIN).map((l) => stock.variantOf(l)));
    for (const vid of vids) {
      const slot = { variantId: stock.byVariant(m) ? vid : undefined, placeId: MAIN };
      const on = stock.stockOf(db, m.id, slot);
      if (!(on.qty > 1e-9)) continue;
      const mine = (x) => x.materialId === m.id && stock.variantOf(x) === vid;
      const used = (db.stockMoves || []).filter((x) => mine(x) && !x.undone && (x.kind === 'use' || (x.kind === 'transfer' && x.from && x.from.placeId === MAIN && String(x.to && x.to.placeId).startsWith('h-'))));
      const last = used.reduce((d, x) => (dayOfRec(x) > d ? dayOfRec(x) : d), '');
      const firstIn = (db.stockLots || []).filter((l) => mine(l) && !l.void && !l.voided).reduce((d, l) => (!d || dayOfRec(l) < d ? dayOfRec(l) : d), '');
      if ((last && last >= since) || (!last && firstIn && firstIn >= since)) continue;
      const g = grid ? grid.find((x) => x.id === vid) : null;
      out.push({ materialId: m.id, name: m.name, variantId: vid, code: (g && g.code) || '', kind: wh.kindOf(db, m), qty: on.qty, value: on.value, lastUsed: last || null, since: last || firstIn || null, opened: opened.has(m.id) });
    }
  }
  return out.sort((a, b) => b.value - a.value || String(a.since).localeCompare(String(b.since)));
}

// ---------- The month-end count sheet ----------
/** Every line the month's count covers, to print and fill in: name, code, unit, and nothing the system expects (blind). */
function countSheet(db, productOf, { today }) {
  const month = whControl.monthCount(db, today);
  const lines = whControl.countableLines(db, productOf).map((l) => {
    const m = stock.materialOf(db, l.materialId);
    const g = m.productId ? wh.linesOf(db, m, productOf(m.productId)).find((x) => x.id === l.variantId) : null;
    return { ...l, kind: wh.kindOf(db, m), name: m.name, unit: m.unit || 'piece', code: (g && g.code) || '' };
  });
  const order = { blank: 0, ready: 1, supply: 2, packaging: 3 };
  lines.sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9) || String(a.name).localeCompare(String(b.name)) || String(a.code).localeCompare(String(b.code)));
  return { month: month.month, due: month.due, noteId: month.noteId, lines };
}

module.exports = { periodOf, stockValue, movesOf, houseLosses, slowLines, countSheet };
