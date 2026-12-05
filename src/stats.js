'use strict';

/**
 * «الإحصائيات» (Management's approved picture, 30 Nov 2026): the shop's totals for a period against the period before,
 * four ready lists (best sellers, least sold, comes back a lot, sells a lot but earns little), a table of every product,
 * and one product's details. Money comes from the Accounts report (src/accounting.js report: the same sales and costs
 * as «الحسابات»); counts and problems from the orders themselves. Pure: no store, no request.
 */

const plans = require('./plans');

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
/** Pieces of an item: its size lines, else its copies. */
const piecesOf = (it) => (Array.isArray(it.quantities) && it.quantities.length ? it.quantities.reduce((n, l) => n + (Number(l.qty) || 0), 0) : Number(it.copies) || 1);
/** Low earners: under this share of profit. */
const LOW_MARGIN = 20;

/** The period before one of the same length: { from, to } (YYYY-MM-DD), or null for "everything". */
function previous(from, to) {
  if (!from || !to) return null;
  const a = Date.parse(`${from}T12:00:00Z`);
  const b = Date.parse(`${to}T12:00:00Z`);
  const days = Math.round((b - a) / 864e5) + 1;
  const day = (t) => new Date(t).toISOString().slice(0, 10);
  return { from: day(a - days * 864e5), to: day(a - 864e5) };
}

/**
 * Whether a line of the Accounts report was costed with no costs filled in for its product (its cost counts as 0): the
 * line Accounts counts in totals.missingCosts («تقريبي»). Not a gift, no admin's correction or full real cost, no copy of
 * the costs taken when it was ordered, and nothing typed for the parts the stock or a printer's charge didn't cover.
 * (`item`: the order's own item, which holds that copy.)
 */
function noCostLine(line, item) {
  if (!line || line.gift || line.costSource === 'actual' || line.costSource === 'real') return false;
  if (item && item.costAtOrder) return false;
  const c = line.costParts || {};
  const typed = (line.costSource === 'stock' ? 0 : Number(c.blank) || 0) + (line.costSource === 'house' ? 0 : Number(c.print) || 0) + (Number(c.embroidery) || 0) + (Number(c.other) || 0);
  return typed === 0;
}
/** Each product's lines in the report and how many of them have no costs: Map(productId → { lines, noCost }). */
function costedOf(report, orders) {
  const items = new Map(orders.flatMap((o) => o.items.map((it) => [it.id, it])));
  const out = new Map();
  for (const r of report.orders || []) {
    for (const x of r.items || []) {
      if (x.gift) continue;
      const c = out.get(x.productId) || { lines: 0, noCost: 0 };
      c.lines += 1;
      if (noCostLine(x, items.get(x.id))) c.noCost += 1;
      out.set(x.productId, c);
    }
  }
  return out;
}

/** Whether an order was placed in a period (Cairo days, as the report counts them). */
const within = (dayOf, o, from, to) => { const d = dayOf(o.createdAt); return (!from || d >= from) && (!to || d <= to); };

/**
 * The totals of one period: { orders, jobs, products, pieces, revenue, profit, avgOrder, problemRate, missingCosts,
 * noCostProducts }. `report` is the Accounts report of that period; `orders` its orders (not cancelled).
 * missingCosts: items sold with no costs filled in (the Accounts report's own count: the profit is approximate, as
 * «الحسابات» says); noCostProducts: how many different products they are.
 */
function totalsOf(report, allOrders) {
  const t = report.totals || {};
  // (The paid orders only, as the sales beside them count (D-74): «١٦ طلب، ١٠٧ قطعة» had 5 unpaid orders in it. #282 F24.)
  const orders = (allOrders || []).filter((o) => !(o.payment && o.payment.method && o.payment.method !== 'cod' && o.payment.status !== 'paid'));
  const pieces = orders.reduce((n, o) => n + o.items.reduce((m, it) => m + piecesOf(it), 0), 0);
  const withProblem = orders.filter((o) => (o.problems || []).length || o.items.some((it) => it.again)).length;
  return {
    orders: orders.length,
    jobs: orders.reduce((n, o) => n + o.items.length, 0),
    products: new Set(orders.flatMap((o) => o.items.map((it) => it.productId))).size,
    pieces,
    revenue: round2(t.revenue || 0),
    profit: round2(t.grossProfit || 0),
    // (#260: sales count paid orders only, so the average is over the paid ones: the report's own count.)
    avgOrder: (t.orders != null ? t.orders : orders.length) ? round2((t.revenue || 0) / (t.orders != null ? t.orders : orders.length)) : 0,
    problemRate: orders.length ? round1((withProblem / orders.length) * 100) : 0,
    missingCosts: t.missingCosts || 0,
    noCostProducts: [...costedOf(report, orders).values()].filter((c) => c.noCost).length,
  };
}

/**
 * Every product sold in the period, and the catalogue's live products that sold nothing:
 * [{ productId, productName, orders, pieces, revenue, cost, profit, margin, noCost, problems, problemRate, trend }].
 * `trend`: pieces in each of the last 6 months (oldest first), whatever the period. `noCost`: its items sold with no
 * costs filled in (their cost counts as 0, so its profit is approximate); none of them costed: no margin (null).
 */
function productsOf({ report, orders, allOrders, catalog, dayOf, today, lateIds = new Set() }) {
  const money = new Map((report.products || []).map((p) => [p.productId, p]));
  const costed = costedOf(report, orders);
  const rows = new Map();
  const row = (pid, name) => {
    if (!rows.has(pid)) rows.set(pid, { productId: pid, productName: name, orders: 0, pieces: 0, problems: 0, orderIds: new Set(), problemOrders: new Set(), lateOrders: new Set() });
    return rows.get(pid);
  };
  for (const o of orders) {
    for (const it of o.items) {
      const r = row(it.productId, it.productName);
      r.pieces += piecesOf(it);
      r.orderIds.add(o.id);
      const hit = (o.problems || []).some((p) => !p.itemId || p.itemId === it.id) || it.again;
      if (hit) r.problemOrders.add(o.id);
      if (lateIds.has(o.id)) r.lateOrders.add(o.id);
    }
  }
  for (const p of catalog) if (!rows.has(p.id)) row(p.id, p.name);
  const catOf = new Map(catalog.map((p) => [p.id, p.category || null]));
  // The last 6 months, Cairo months.
  const months = [];
  const [y, m] = today.slice(0, 7).split('-').map(Number);
  for (let i = 5; i >= 0; i--) { const d = new Date(Date.UTC(y, m - 1 - i, 15)); months.push(d.toISOString().slice(0, 7)); }
  const trend = new Map();
  for (const o of allOrders) {
    const mo = dayOf(o.createdAt).slice(0, 7);
    const at = months.indexOf(mo);
    if (at < 0) continue;
    for (const it of o.items) {
      if (!trend.has(it.productId)) trend.set(it.productId, months.map(() => 0));
      trend.get(it.productId)[at] += piecesOf(it);
    }
  }
  return [...rows.values()].map((r) => {
    const mo = money.get(r.productId) || { sales: 0, cost: 0 };
    const revenue = round2(mo.sales || 0);
    const cost = round2(mo.cost || 0);
    const profit = round2(revenue - cost);
    const n = r.orderIds.size;
    const c = costed.get(r.productId) || { lines: 0, noCost: 0 };
    return {
      productId: r.productId, productName: r.productName, category: catOf.get(r.productId) || null, orders: n, pieces: r.pieces, revenue, cost, profit,
      // (No costs at all: a margin would be the whole price, so none is given.)
      margin: revenue && !(c.lines && c.noCost === c.lines) ? round1((profit / revenue) * 100) : null,
      noCost: c.noCost,
      problems: r.problemOrders.size, problemRate: n ? round1((r.problemOrders.size / n) * 100) : 0,
      // (Orders of it that reached the customer after the promised day.)
      late: r.lateOrders.size,
      trend: trend.get(r.productId) || months.map(() => 0),
    };
  }).sort((a, b) => b.pieces - a.pieces || b.revenue - a.revenue);
}

/** The four ready lists (5 each): best sellers, least sold (live products), comes back a lot, sells a lot but earns little. */
function listsOf(products, liveIds) {
  const sold = products.filter((p) => p.pieces > 0);
  const median = sold.length ? sold.map((p) => p.pieces).sort((a, b) => a - b)[Math.floor(sold.length / 2)] : 0;
  return {
    best: sold.slice(0, 5).map((p) => p.productId),
    least: products.filter((p) => liveIds.has(p.productId)).sort((a, b) => a.pieces - b.pieces || a.revenue - b.revenue).slice(0, 5).map((p) => p.productId),
    // (Comes back a lot: problems on at least 2 orders, the highest share first.)
    returns: sold.filter((p) => p.problems >= 2).sort((a, b) => b.problemRate - a.problemRate || b.problems - a.problems).slice(0, 5).map((p) => p.productId),
    // (Sells a lot: as many pieces as the middle product or more; earns little: under 20% profit.)
    lowMargin: sold.filter((p) => p.pieces >= median && p.margin !== null && p.margin < LOW_MARGIN).sort((a, b) => a.margin - b.margin).slice(0, 5).map((p) => p.productId),
  };
}

/** The most common of a list of values: { value, count } or null. */
function most(values) {
  const c = new Map();
  for (const v of values) if (v) c.set(v, (c.get(v) || 0) + 1);
  let best = null;
  for (const [value, count] of c) if (!best || count > best.count) best = { value, count };
  return best;
}

/**
 * One product in the period: pieces month by month (last 6 months), by size and by colour, the money per piece (from
 * the report's lines), problems and their main reason, and where it was made.
 */
function productDetail({ productId, report, orders, allOrders, dayOf, today, houseNames }) {
  const items = orders.flatMap((o) => o.items.filter((it) => it.productId === productId).map((it) => ({ o, it })));
  const bySize = new Map();
  const byColor = new Map();
  for (const { it } of items) {
    const lines = Array.isArray(it.quantities) && it.quantities.length ? it.quantities : [{ size: it.size, color: it.color, qty: piecesOf(it) }];
    for (const l of lines) {
      const sk = l.size && (l.size.id || l.size);
      const ck = l.color && (l.color.id || l.color);
      if (sk) bySize.set(sk, { id: sk, label: (l.size && l.size.label) || null, pieces: ((bySize.get(sk) || {}).pieces || 0) + (Number(l.qty) || 0) });
      if (ck) byColor.set(ck, { id: ck, name: (l.color && l.color.name) || null, hex: (l.color && l.color.hex) || null, pieces: ((byColor.get(ck) || {}).pieces || 0) + (Number(l.qty) || 0) });
    }
  }
  const pieces = items.reduce((n, { it }) => n + piecesOf(it), 0);
  // Money per piece, from the report's lines of this product (sales after coupons are in the product total).
  const lines = (report.orders || []).flatMap((r) => (r.items || []).filter((x) => x.productId === productId && !x.gift));
  const sum = (f) => round2(lines.reduce((n, x) => n + (Number(f(x)) || 0), 0));
  const p = (report.products || []).find((x) => x.productId === productId) || { sales: 0, cost: 0 };
  const per = (v) => (pieces ? round2(v / pieces) : 0);
  const problems = orders.flatMap((o) => (o.problems || []).filter((x) => !x.itemId || o.items.some((it) => it.id === x.itemId && it.productId === productId)));
  // Where it was made: each trip to a printer or workshop (older items without trips: their sends), and how many of
  // those trips were late for the agreed day.
  const madeAt = new Map();
  const lateAt = new Map();
  for (const { it } of items) {
    const trips = tripsOf(it);
    if (trips.length) {
      for (const t of trips) {
        madeAt.set(t.houseId, (madeAt.get(t.houseId) || 0) + 1);
        if (tripTiming(t, dayOf, today).late) lateAt.set(t.houseId, (lateAt.get(t.houseId) || 0) + 1);
      }
    } else for (const s of it.sends || []) if (s.houseId) madeAt.set(s.houseId, (madeAt.get(s.houseId) || 0) + 1);
  }
  const madeTotal = [...madeAt.values()].reduce((n, v) => n + v, 0);
  const trend = (() => {
    const out = [];
    const [y, m] = today.slice(0, 7).split('-').map(Number);
    for (let i = 5; i >= 0; i--) { const d = new Date(Date.UTC(y, m - 1 - i, 15)); out.push({ month: d.toISOString().slice(0, 7), pieces: 0 }); }
    for (const o of allOrders) {
      const mo = dayOf(o.createdAt).slice(0, 7);
      const slot = out.find((x) => x.month === mo);
      if (slot) for (const it of o.items) if (it.productId === productId) slot.pieces += piecesOf(it);
    }
    return out;
  })();
  const n = new Set(items.map(({ o }) => o.id)).size;
  const c = costedOf(report, orders).get(productId) || { lines: 0, noCost: 0 };
  const allNoCost = Boolean(c.lines) && c.noCost === c.lines;
  return {
    productId, orders: n, pieces, trend,
    // (Items sold with no costs filled in, of how many: the profit is approximate; all of them: unknown.)
    costed: { lines: c.lines, noCost: c.noCost },
    sizes: [...bySize.values()].sort((a, b) => b.pieces - a.pieces),
    colors: [...byColor.values()].sort((a, b) => b.pieces - a.pieces),
    money: {
      revenue: round2(p.sales || 0), cost: round2(p.cost || 0), profit: round2((p.sales || 0) - (p.cost || 0)),
      margin: p.sales && !allNoCost ? round1((((p.sales || 0) - (p.cost || 0)) / p.sales) * 100) : null,
      // (D-73: an old item's production supply or packaging taken from stock counts in «تكاليف تانية», so the parts add up.)
      perPiece: { price: per(p.sales || 0), blank: per(sum((x) => x.costParts && x.costParts.blank)), print: per(sum((x) => x.costParts && (Number(x.costParts.print) || 0) + (Number(x.costParts.embroidery) || 0))), other: per(sum((x) => x.costParts && (Number(x.costParts.other) || 0) + (Number(x.costParts.supply) || 0) + (Number(x.costParts.packaging) || 0))), cost: per(p.cost || 0), profit: per((p.sales || 0) - (p.cost || 0)) },
    },
    problems: {
      orders: new Set(orders.filter((o) => problems.some((x) => (o.problems || []).includes(x)) || o.items.some((it) => it.productId === productId && it.again)).map((o) => o.id)).size,
      remade: problems.filter((x) => x.resolution === 'remade').length,
      // (A count, not an amount: not named `refunded`, which the dashboard drops for people who don't see amounts.)
      refundedCount: problems.filter((x) => x.resolution === 'refunded').length,
      reason: (most(problems.map((x) => x.kind)) || {}).value || null,
    },
    madeAt: [...madeAt.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ houseId: id, name: houseNames.get(id) || null, jobs: count, late: lateAt.get(id) || 0, share: madeTotal ? Math.round((count / madeTotal) * 100) : 0 })),
  };
}

/** The most common reason customers reported a problem in these orders (a problem kind), or null. */
const topReason = (orders) => (most(orders.flatMap((o) => (o.problems || []).map((x) => x.kind))) || {}).value || null;

/**
 * The product table as a file for Excel (comma separated, UTF-8 with its mark so Excel reads Arabic): one line per
 * product. Money columns only when `amounts` (people who see amounts). `nameOf(productName)` gives the name to show.
 */
function statsCsv(products, { lang = 'en', amounts = false, nameOf = (v) => v, houses = [] } = {}) {
  const ar = lang === 'ar';
  const head = ar
    ? ['المنتج', 'الطلبات', 'القطع', ...(amounts ? ['المبيعات', 'التكلفة', 'المكسب', 'نسبة المكسب ٪'] : []), 'طلبات فيها مشكلة', 'نسبة المشاكل ٪', 'طلبات اتأخرت']
    : ['Product', 'Orders', 'Pieces', ...(amounts ? ['Sales', 'Cost', 'Profit', 'Margin %'] : []), 'Orders with a problem', 'Problem %', 'Late orders'];
  const q = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    let x = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(x)) x = `'${x}`;
    return /[",;\r\n]/.test(x) || x.startsWith("'") ? `"${x.replace(/"/g, '""')}"` : x;
  };
  const lines = [head.map(q).join(',')];
  for (const p of products) lines.push([nameOf(p.productName) || p.productId, p.orders, p.pieces, ...(amounts ? [p.revenue, p.cost, p.profit, p.margin == null ? '' : p.margin] : []), p.problems, p.problemRate, p.late || 0].map(q).join(','));
  // The printers and workshops, under the products.
  if (houses.length) {
    lines.push('');
    lines.push((ar
      ? ['المطبعة / الورشة', 'شغلانات', 'قطع', 'اتأخر', 'نسبة التأخير ٪', 'متوسط التأخير (أيام)', 'متوسط المدة (أيام)', 'لسه برة ومتأخر', 'من غير معاد', 'اتعمل تاني', 'شكاوي العملاء', ...(amounts ? ['تكلفة شغلها'] : [])]
      : ['Printer / workshop', 'Jobs', 'Pieces', 'Late', 'Late %', 'Average days late', 'Average days', 'Still out and late', 'No agreed day', 'Made again', 'Customer complaints', ...(amounts ? ['Cost of its work'] : [])]).map(q).join(','));
    for (const h of houses) lines.push([h.name || h.houseId, h.jobs, h.pieces, h.late, h.lateRate == null ? '' : h.lateRate, h.lateDays == null ? '' : h.lateDays, h.avgDays == null ? '' : h.avgDays, h.open, h.noDue, h.remade, h.complaints, ...(amounts ? [h.cost] : [])].map(q).join(','));
  }
  return `\ufeff${lines.join('\r\n')}\r\n`;
}


// ==================== Delays, complaints, printers and workshops (Management, 30 Nov: the second picture) ====================
const DAY = 864e5;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);
const inPeriod = (day, from, to) => Boolean(day) && (!from || day >= from) && (!to || day <= to);

/**
 * Every trip of an item to a printer or workshop: a plan's jobs (each part of each step, every trip), else the item's
 * own (kept trips, the one out now, the one just finished), each once: [{ ...trip, jobId?, part? }].
 */
function tripsOf(item) {
  if (item.plan && Array.isArray(item.plan.jobs)) {
    return item.plan.jobs.flatMap((j) => [...(j.trips || []), ...(j.house ? [j.house] : [])].map((t) => ({ ...t, jobId: j.id, part: j.part })));
  }
  const seen = new Set();
  return [...(item.houseTrips || []), item.house, item.houseDone].filter((t) => {
    if (!t || !t.houseId || !t.at) return false;
    const k = `${t.houseId}|${t.at}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
/** A trip's pieces: its part of a plan, else the whole item. */
const tripPieces = (item, trip) => (trip.part && item.plan ? plans.partPieces(item, item.plan, trip.part, piecesOf(item)) : piecesOf(item));
/**
 * How a trip went against the day agreed with the printer or workshop: { done, doneDay, days (sent → ready or back),
 * judged (it has a day, and is done or the day has passed), late, lateDays, open (still out and late) }.
 */
function tripTiming(trip, dayOf, today) {
  const doneAt = trip.readyAt || trip.backAt || null;
  const doneDay = doneAt ? dayOf(doneAt) : null;
  const out = !doneAt && (!trip.state || trip.state === 'away');
  const due = trip.due || null;
  const judged = Boolean(due) && (Boolean(doneDay) || (out && today > due));
  const lateDays = !due ? 0 : doneDay ? Math.max(0, daysBetween(due, doneDay)) : out && today > due ? daysBetween(due, today) : 0;
  return { done: Boolean(doneAt), doneDay, days: doneAt ? (Date.parse(doneAt) - Date.parse(trip.at)) / DAY : null, judged, late: lateDays > 0, lateDays, open: out && lateDays > 0 };
}
/** Redo events of an item at a day: the item's own, its plan jobs', a new piece after delivery. */
const redosOf = (item) => [...(item.redos || []), ...(item.plan && item.plan.jobs ? item.plan.jobs.flatMap((j) => j.redos || []) : []), ...(item.again && item.again.at ? [{ at: item.again.at, again: true }] : [])];

/** A customer's problems on an item that were solved by making it again («اتعملت تاني»): made by the shop or a printer or
 * workshop, delivered or not (the redo records above miss a shop-made item sent back before delivery: issue #130). */
const remadeFor = (o, item) => (o.problems || []).filter((p) => p.resolution === 'remade' && (p.itemId ? p.itemId === item.id : o.items.length === 1));

/**
 * An order against the day we promised the customer (delivery.by, an arrival day): { judged, late, lateDays, open,
 * reason } where reason is 'house' (a printer or workshop was late on it), 'redo' (something was made again) or 'ours'
 * (packing or shipping). Arrived = delivered, else shipped (the courier's day isn't always recorded).
 */
function orderTiming(o, dayOf, today) {
  const by = o.delivery && o.delivery.by;
  if (!by) return { judged: false, late: false };
  const s = o.shipment || {};
  const arrived = s.deliveredAt || s.shippedAt || null;
  const day = arrived ? dayOf(arrived) : null;
  const judged = Boolean(day) || today > by;
  const lateDays = day ? Math.max(0, daysBetween(by, day)) : today > by ? daysBetween(by, today) : 0;
  if (!lateDays) return { judged, late: false };
  const houseLate = o.items.some((it) => tripsOf(it).some((t) => tripTiming(t, dayOf, today).late));
  const redo = o.items.some((it) => redosOf(it).length) || (o.problems || []).some((p) => p.resolution === 'remade');
  return { judged, late: true, lateDays, open: !day, express: (o.delivery.speed === 'express'), reason: houseLate ? 'house' : redo ? 'redo' : 'ours' };
}

/**
 * The service side of a period: { lateOrders, lateJobs, complaints, remade } for the tiles, and the lists behind them.
 *  - Late orders: orders placed in the period, judged against the promised day (not yet due and not arrived: not counted).
 *  - Late jobs: trips sent to a printer or workshop in the period, judged against the agreed day.
 *  - Complaints: customers' reports («مشاكل العملاء») made in the period, by reason and how they ended.
 *  - Remade: items made again in the period: a redo record (a printer's or workshop's job, a new piece after delivery)
 *    or a customer's problem on it solved «اتعملت تاني», dated as the complaints card dates it (when it was reported), so
 *    the tile and the card agree (issue #130). Each item once, however many records its remake left.
 */
function serviceOf({ orders, allOrders, from, to, dayOf, today }) {
  const lateList = [];
  let judgedOrders = 0;
  for (const o of orders) {
    const t = orderTiming(o, dayOf, today);
    if (t.judged) judgedOrders += 1;
    if (t.late) lateList.push({ o, t });
  }
  let judgedJobs = 0;
  let lateJobs = 0;
  let noDue = 0;
  const complaints = [];
  let remade = 0;
  for (const o of allOrders) {
    for (const it of o.items) {
      for (const tr of tripsOf(it)) {
        if (!inPeriod(dayOf(tr.at), from, to)) continue;
        const tm = tripTiming(tr, dayOf, today);
        if (!tr.due) noDue += 1;
        if (tm.judged) judgedJobs += 1;
        if (tm.late) lateJobs += 1;
      }
      if (redosOf(it).some((r) => inPeriod(dayOf(r.at), from, to)) || remadeFor(o, it).some((p) => inPeriod(dayOf(p.at), from, to))) remade += 1;
    }
    for (const p of o.problems || []) if (inPeriod(dayOf(p.at), from, to)) complaints.push({ p, o });
  }
  const rate = (n, of) => (of ? round1((n / of) * 100) : 0);
  const byKind = new Map();
  for (const { p } of complaints) byKind.set(p.kind, (byKind.get(p.kind) || 0) + 1);
  const prodLate = new Map();
  for (const { o } of lateList) for (const it of o.items) { const k = it.productId; prodLate.set(k, { productId: k, productName: it.productName, orders: ((prodLate.get(k) || {}).orders || 0) + 1 }); }
  const reasons = { house: 0, redo: 0, ours: 0 };
  for (const { t } of lateList) reasons[t.reason] += 1;
  return {
    totals: {
      lateOrders: lateList.length, judgedOrders, lateOrderRate: rate(lateList.length, judgedOrders),
      lateJobs, judgedJobs, lateJobRate: rate(lateJobs, judgedJobs),
      complaints: complaints.length, complaintOrders: new Set(complaints.map((x) => x.o.id)).size,
      remade,
    },
    late: {
      reasons,
      open: lateList.filter((x) => x.t.open).length,
      express: lateList.filter((x) => x.t.express).length,
      avgDays: lateList.length ? round1(lateList.reduce((n, x) => n + x.t.lateDays, 0) / lateList.length) : 0,
      topProduct: [...prodLate.values()].sort((a, b) => b.orders - a.orders)[0] || null,
      orderIds: lateList.map((x) => x.o.id),
    },
    complaints: {
      kinds: [...byKind.entries()].sort((a, b) => b[1] - a[1]).map(([kind, n]) => ({ kind, n })),
      remade: complaints.filter((x) => x.p.resolution === 'remade').length,
      refundedCount: complaints.filter((x) => x.p.resolution === 'refunded').length,
      open: complaints.filter((x) => x.p.status !== 'solved').length,
    },
    noDue,
  };
}

/**
 * Every printer and workshop that had work sent in the period: [{ houseId, name, jobs, pieces, judged, late, lateRate,
 * lateDays (average, the late ones), avgDays (sent → ready or back), open (still out and late), noDue, remade,
 * complaints, cost }] (cost: the job charges on its account, dated in the period; an amount).
 */
function housesOf({ allOrders, houses, charges, from, to, dayOf, today }) {
  const rows = new Map();
  const row = (id, name) => {
    if (!rows.has(id)) rows.set(id, { houseId: id, name: name || null, jobs: 0, pieces: 0, judged: 0, late: 0, lateDaySum: 0, daySum: 0, dayN: 0, open: 0, noDue: 0, remade: 0, complaintIds: new Set(), cost: 0 });
    return rows.get(id);
  };
  for (const o of allOrders) {
    for (const it of o.items) {
      const trips = tripsOf(it);
      for (const tr of trips) {
        if (!inPeriod(dayOf(tr.at), from, to)) continue;
        const r = row(tr.houseId, tr.houseName);
        const tm = tripTiming(tr, dayOf, today);
        r.jobs += 1;
        r.pieces += tripPieces(it, tr);
        if (!tr.due) r.noDue += 1;
        if (tm.judged) r.judged += 1;
        if (tm.late) { r.late += 1; r.lateDaySum += tm.lateDays; }
        if (tm.open) r.open += 1;
        if (tm.days != null) { r.daySum += tm.days; r.dayN += 1; }
      }
      for (const rd of redosOf(it)) if (rd.houseId && inPeriod(dayOf(rd.at), from, to)) row(rd.houseId, rd.houseName).remade += 1;
      // A customer's report on an item: counted for each printer or workshop that made it.
      const madeBy = new Set(trips.map((t) => t.houseId));
      for (const p of o.problems || []) {
        if (!inPeriod(dayOf(p.at), from, to) || (p.itemId && p.itemId !== it.id)) continue;
        for (const id of madeBy) row(id, (trips.find((t) => t.houseId === id) || {}).houseName).complaintIds.add(p.id || `${o.id}:${p.at}`);
      }
    }
  }
  for (const c of charges || []) if (!c.void && c.houseId && inPeriod(c.date, from, to) && rows.has(c.houseId)) rows.get(c.houseId).cost += Number(c.amount) || 0;
  const names = new Map((houses || []).map((h) => [h.id, h.name]));
  return [...rows.values()].map((r) => ({
    houseId: r.houseId, name: names.get(r.houseId) || r.name, jobs: r.jobs, pieces: r.pieces, judged: r.judged, late: r.late,
    lateRate: r.judged ? round1((r.late / r.judged) * 100) : null, lateDays: r.late ? round1(r.lateDaySum / r.late) : null,
    avgDays: r.dayN ? round1(r.daySum / r.dayN) : null, open: r.open, noDue: r.noDue, remade: r.remade, complaints: r.complaintIds.size, cost: round2(r.cost),
  })).sort((a, b) => (b.lateRate ?? -1) - (a.lateRate ?? -1) || b.late - a.late || b.jobs - a.jobs);
}

/** One printer or workshop in the period: its jobs (late ones first) and the products it made. */
function houseDetail({ houseId, allOrders, from, to, dayOf, today }) {
  const jobs = [];
  const prods = new Map();
  for (const o of allOrders) {
    for (const it of o.items) {
      for (const tr of tripsOf(it)) {
        if (tr.houseId !== houseId || !inPeriod(dayOf(tr.at), from, to)) continue;
        const tm = tripTiming(tr, dayOf, today);
        const pieces = tripPieces(it, tr);
        jobs.push({ orderId: o.id, orderNumber: o.number, itemId: it.id, jobId: tr.jobId || null, productId: it.productId, productName: it.productName, pieces, sent: dayOf(tr.at), due: tr.due || null, doneDay: tm.doneDay, late: tm.late, lateDays: tm.lateDays, open: tm.open, redo: tr.state === 'redo' });
        const p = prods.get(it.productId) || { productId: it.productId, productName: it.productName, jobs: 0, pieces: 0, late: 0 };
        p.jobs += 1;
        p.pieces += pieces;
        if (tm.late) p.late += 1;
        prods.set(it.productId, p);
      }
    }
  }
  jobs.sort((a, b) => Number(b.open) - Number(a.open) || b.lateDays - a.lateDays || String(b.sent).localeCompare(String(a.sent)));
  return { houseId, jobs, products: [...prods.values()].sort((a, b) => b.pieces - a.pieces) };
}

/**
 * «الأرقام» on «اليوم» (Management's approved picture, 30 Nov): what is in the works now, and the counts of today, this
 * week (from Saturday), this month and this year. `live`: the orders not cancelled.
 *  - now: open orders (not shipped yet), work orders not finished (an item not made yet), their pieces, and the jobs
 *    out at printers and workshops.
 *  - periods: { today, week, month, year } → { orders, jobs, products, pieces } of the orders placed in it.
 */
function numbersOf({ live, dayOf, today }) {
  // (QA #331: a piece made again after the order shipped («اعملها تاني») is in the works too, as «الإنتاج» counts it.)
  const remaking = (it) => Boolean(it.again && !it.again.shippedAt && !['printed', 'shipped'].includes(it.status));
  const shipped = (o) => Boolean(o.shipment && (o.shipment.shippedAt || o.shipment.deliveredAt));
  const open = live.filter((o) => !shipped(o) || o.items.some(remaking));
  const working = open.flatMap((o) => o.items.filter((it) => (shipped(o) ? remaking(it) : !['printed', 'shipped'].includes(it.status))));
  const out = live.flatMap((o) => o.items.flatMap((it) => tripsOf(it).filter((t) => t.state === 'away')));
  const sat = (() => { const d = new Date(`${today}T12:00:00Z`); return new Date(d.getTime() - ((d.getUTCDay() + 1) % 7) * DAY).toISOString().slice(0, 10); })();
  const starts = { today, week: sat, month: `${today.slice(0, 7)}-01`, year: `${today.slice(0, 4)}-01-01` };
  const periods = {};
  for (const [k, from] of Object.entries(starts)) {
    const os = live.filter((o) => inPeriod(dayOf(o.createdAt), from, today));
    periods[k] = {
      orders: os.length,
      jobs: os.reduce((n, o) => n + o.items.length, 0),
      products: new Set(os.flatMap((o) => o.items.map((it) => it.productId))).size,
      pieces: os.reduce((n, o) => n + o.items.reduce((m, it) => m + piecesOf(it), 0), 0),
    };
  }
  // (No printing in house, #240: what is in the works is either not sent yet, at a printer or workshop, or back and
  // waiting to be checked: «مستني يتبعت · عند المطابع والورش · رجعت ومستنية الفحص», as «الإنتاج» groups it.)
  const current = (it) => (it.plan && Array.isArray(it.plan.jobs) ? it.plan.jobs.map((j) => j.house).filter(Boolean) : it.house ? [it.house] : []);
  // (#282 re-check: a job back and still waiting for the storekeeper's count of our blanks (`countFirst`, card 25) isn't
  // to check yet: left out here, as on the card «رجعت ومستنية الفحص» and the board's chip.)
  // (QA #327: a piece made in steps, every step back and checked, waits for «خلصت»: counted with those back to check.)
  const planDone = (it) => Boolean(it.plan && Array.isArray(it.plan.jobs) && it.plan.jobs.length && it.plan.jobs.every((j) => j.done));
  const back = working.filter((it) => planDone(it) || current(it).some((h) => h.state === 'back' && !h.countFirst)).length;
  const atHouses = working.filter((it) => current(it).length && !current(it).some((h) => h.state === 'back')).length;
  // (Only paid orders' pieces wait to be sent: prepayment only, nothing is made before the money. #282 F12: the line
  // counted the unpaid ones too, ١٤ beside the card's ٩.)
  const unpaid = (o) => Boolean(o.payment && o.payment.method && o.payment.method !== 'cod' && o.payment.status !== 'paid');
  const toSend = open.filter((o) => !unpaid(o)).flatMap((o) => o.items.filter((it) => (shipped(o) ? remaking(it) : !['printed', 'shipped'].includes(it.status))))
    .filter((it) => !current(it).length && !planDone(it) && !['review', 'awaiting_approval', 'changes_requested'].includes(it.status)).length;
  return { now: { orders: open.length, jobs: working.length, pieces: working.reduce((n, it) => n + piecesOf(it), 0), atHouses, toSend, back, atHouseJobs: out.length }, periods };
}

/**
 * «الأرقام» for Catalogue (Management's approved picture and answers, 1 Dec): the products and ready designs now, and per
 * period (today, this week, this month, this year) the best sellers by pieces, the weakest live products (none added in
 * the last 30 days: a new product with no sales isn't a weak one yet), the products customers complain about most and
 * the main reason, and the ready designs used most in orders. Counts only, never amounts.
 *  products: [{ id, name, live, addedOn }] (live: on the site; addedOn: YYYY-MM-DD or null), libraryOf(item) → the
 *  ready design's id or null, designName(id) → { en, ar } or null.
 */
function catalogueOf({ live, products, now, dayOf, today, libraryOf, designName }) {
  const sat = (() => { const d = new Date(`${today}T12:00:00Z`); return new Date(d.getTime() - ((d.getUTCDay() + 1) % 7) * DAY).toISOString().slice(0, 10); })();
  const starts = { today, week: sat, month: `${today.slice(0, 7)}-01`, year: `${today.slice(0, 4)}-01-01` };
  const monthAgo = new Date(Date.parse(`${today}T12:00:00Z`) - 30 * DAY).toISOString().slice(0, 10);
  const byId = new Map(products.map((p) => [p.id, p]));
  const nameOf = (id) => (byId.get(id) || {}).name || { en: id, ar: id };
  const periods = {};
  for (const [k, from] of Object.entries(starts)) {
    const os = live.filter((o) => inPeriod(dayOf(o.createdAt), from, today));
    const pieces = new Map();
    const designs = new Map();
    for (const o of os) {
      for (const it of o.items) {
        pieces.set(it.productId, (pieces.get(it.productId) || 0) + piecesOf(it));
        const lib = libraryOf(it);
        if (lib) designs.set(lib, (designs.get(lib) || 0) + 1);
      }
    }
    // Complaints reported in the period, each on its item's product (a report on the whole order of one item: that one).
    const complaints = new Map();
    const kinds = [];
    for (const o of live) {
      for (const p of o.problems || []) {
        if (!inPeriod(dayOf(p.at), from, today)) continue;
        const it = p.itemId ? o.items.find((x) => x.id === p.itemId) : o.items.length === 1 ? o.items[0] : null;
        if (!it) continue;
        complaints.set(it.productId, (complaints.get(it.productId) || 0) + 1);
        kinds.push(p.kind);
      }
    }
    const old = products.filter((p) => p.live && !(p.addedOn && p.addedOn > monthAgo));
    periods[k] = {
      orders: os.length,
      top: [...pieces.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ id, name: nameOf(id), pieces: n })),
      least: old.map((p) => ({ id: p.id, name: p.name, pieces: pieces.get(p.id) || 0 })).sort((a, b) => a.pieces - b.pieces || String(a.id).localeCompare(String(b.id))).slice(0, 5),
      complaints: [...complaints.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ id, name: nameOf(id), n })),
      reason: (most(kinds) || {}).value || null,
      designs: [...designs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => ({ id, name: designName(id) || { en: id, ar: id }, n })),
    };
  }
  return { now, periods };
}

module.exports = { noCostLine, numbersOf, catalogueOf, tripsOf, tripTiming, orderTiming, serviceOf, housesOf, houseDetail, LOW_MARGIN, piecesOf, previous, within, totalsOf, productsOf, listsOf, productDetail, topReason, statsCsv };
