'use strict';

/**
 * «الإحصائيات» (Management's approved picture, 30 Nov 2026): the shop's totals for a period against the period before,
 * four ready lists (best sellers, least sold, comes back a lot, sells a lot but earns little), a table of every product,
 * and one product's details. Money comes from the Accounts report (src/accounting.js report: the same sales and costs
 * as «الحسابات»); counts and problems from the orders themselves. Pure: no store, no request.
 */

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

/** Whether an order was placed in a period (Cairo days, as the report counts them). */
const within = (dayOf, o, from, to) => { const d = dayOf(o.createdAt); return (!from || d >= from) && (!to || d <= to); };

/**
 * The totals of one period: { orders, jobs, products, pieces, revenue, profit, avgOrder, problemRate }.
 * `report` is the Accounts report of that period; `orders` its orders (not cancelled).
 */
function totalsOf(report, orders) {
  const t = report.totals || {};
  const pieces = orders.reduce((n, o) => n + o.items.reduce((m, it) => m + piecesOf(it), 0), 0);
  const withProblem = orders.filter((o) => (o.problems || []).length || o.items.some((it) => it.again)).length;
  return {
    orders: orders.length,
    jobs: orders.reduce((n, o) => n + o.items.length, 0),
    products: new Set(orders.flatMap((o) => o.items.map((it) => it.productId))).size,
    pieces,
    revenue: round2(t.revenue || 0),
    profit: round2(t.grossProfit || 0),
    avgOrder: orders.length ? round2((t.revenue || 0) / orders.length) : 0,
    problemRate: orders.length ? round1((withProblem / orders.length) * 100) : 0,
  };
}

/**
 * Every product sold in the period, and the catalogue's live products that sold nothing:
 * [{ productId, productName, orders, pieces, revenue, cost, profit, margin, problems, problemRate, trend }].
 * `trend`: pieces in each of the last 6 months (oldest first), whatever the period.
 */
function productsOf({ report, orders, allOrders, catalog, dayOf, today }) {
  const money = new Map((report.products || []).map((p) => [p.productId, p]));
  const rows = new Map();
  const row = (pid, name) => {
    if (!rows.has(pid)) rows.set(pid, { productId: pid, productName: name, orders: 0, pieces: 0, problems: 0, orderIds: new Set(), problemOrders: new Set() });
    return rows.get(pid);
  };
  for (const o of orders) {
    for (const it of o.items) {
      const r = row(it.productId, it.productName);
      r.pieces += piecesOf(it);
      r.orderIds.add(o.id);
      const hit = (o.problems || []).some((p) => !p.itemId || p.itemId === it.id) || it.again;
      if (hit) r.problemOrders.add(o.id);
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
    return {
      productId: r.productId, productName: r.productName, category: catOf.get(r.productId) || null, orders: n, pieces: r.pieces, revenue, cost, profit,
      margin: revenue ? round1((profit / revenue) * 100) : null,
      problems: r.problemOrders.size, problemRate: n ? round1((r.problemOrders.size / n) * 100) : 0,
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
  const madeAt = new Map();
  for (const { it } of items) for (const s of it.sends || []) if (s.houseId) madeAt.set(s.houseId, (madeAt.get(s.houseId) || 0) + 1);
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
  return {
    productId, orders: n, pieces, trend,
    sizes: [...bySize.values()].sort((a, b) => b.pieces - a.pieces),
    colors: [...byColor.values()].sort((a, b) => b.pieces - a.pieces),
    money: {
      revenue: round2(p.sales || 0), cost: round2(p.cost || 0), profit: round2((p.sales || 0) - (p.cost || 0)),
      margin: p.sales ? round1((((p.sales || 0) - (p.cost || 0)) / p.sales) * 100) : null,
      perPiece: { price: per(p.sales || 0), blank: per(sum((x) => x.costParts && x.costParts.blank)), print: per(sum((x) => x.costParts && (Number(x.costParts.print) || 0) + (Number(x.costParts.embroidery) || 0))), other: per(sum((x) => x.costParts && x.costParts.other)), cost: per(p.cost || 0), profit: per((p.sales || 0) - (p.cost || 0)) },
    },
    problems: {
      orders: new Set(orders.filter((o) => problems.some((x) => (o.problems || []).includes(x)) || o.items.some((it) => it.productId === productId && it.again)).map((o) => o.id)).size,
      remade: problems.filter((x) => x.resolution === 'remade').length,
      refunded: problems.filter((x) => x.resolution === 'refunded').length,
      reason: (most(problems.map((x) => x.kind)) || {}).value || null,
    },
    madeAt: [...madeAt.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ houseId: id, name: houseNames.get(id) || null, share: madeTotal ? Math.round((count / madeTotal) * 100) : 0 })),
  };
}

/** The most common reason customers reported a problem in these orders (a problem kind), or null. */
const topReason = (orders) => (most(orders.flatMap((o) => (o.problems || []).map((x) => x.kind))) || {}).value || null;

/**
 * The product table as a file for Excel (comma separated, UTF-8 with its mark so Excel reads Arabic): one line per
 * product. Money columns only when `amounts` (people who see amounts). `nameOf(productName)` gives the name to show.
 */
function statsCsv(products, { lang = 'en', amounts = false, nameOf = (v) => v } = {}) {
  const ar = lang === 'ar';
  const head = ar
    ? ['المنتج', 'الطلبات', 'القطع', ...(amounts ? ['المبيعات', 'التكلفة', 'المكسب', 'نسبة المكسب ٪'] : []), 'طلبات فيها مشكلة', 'نسبة المشاكل ٪']
    : ['Product', 'Orders', 'Pieces', ...(amounts ? ['Sales', 'Cost', 'Profit', 'Margin %'] : []), 'Orders with a problem', 'Problem %'];
  const q = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    let x = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(x)) x = `'${x}`;
    return /[",;\r\n]/.test(x) || x.startsWith("'") ? `"${x.replace(/"/g, '""')}"` : x;
  };
  const lines = [head.map(q).join(',')];
  for (const p of products) lines.push([nameOf(p.productName) || p.productId, p.orders, p.pieces, ...(amounts ? [p.revenue, p.cost, p.profit, p.margin == null ? '' : p.margin] : []), p.problems, p.problemRate].map(q).join(','));
  return `\ufeff${lines.join('\r\n')}\r\n`;
}

module.exports = { LOW_MARGIN, piecesOf, previous, within, totalsOf, productsOf, listsOf, productDetail, topReason, statsCsv };
