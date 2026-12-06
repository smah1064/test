'use strict';

/**
 * «التسويق» Marketing tab: the sums (docs/marketing/README.md, "Definitions"; Management's decisions 1 Dec 2026, #139).
 * Pure: no store, no request. Visitors come from our own counter (src/analytics-store.js); orders, sales and customers
 * from the orders themselves, exactly, with no pixel:
 *
 *  - a paid order counts on the Cairo day it was paid (prepayment: an order counts when it is paid); cancelled and
 *    expired orders never count;
 *  - its sales are what «الإحصائيات» and «الحسابات» count for it: its total less what was given back;
 *  - a customer is the account, else the order's phone (as the customers' screen counts them); a new customer is one
 *    whose first paid order is in the period;
 *  - an order's channel is its `source` (the link the visitor came in by, kept in `pod-src` and sent with the order);
 *    orders without one count as «تاني».
 */
const { CHANNELS } = require('./channels');
const { normalizeEgyptMobile } = require('./egypt');

const round2 = (n) => Math.round(n * 100) / 100;
const round1 = (n) => Math.round(n * 10) / 10;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const inDays = (day, from, to) => (!from || day >= from) && (!to || day <= to);

/** An order's paid sales: its total less refunds. */
const salesOf = (o) => round2((Number(o.total) || 0) - (o.refunds || []).reduce((n, r) => n + (Number(r.amount) || 0), 0));
/** Whether an order counts as paid (never a cancelled one). */
const isPaid = (o) => Boolean(o && !o.cancelled && o.payment && o.payment.status === 'paid');
const mobile = (v) => normalizeEgyptMobile(v) || String(v || '');
/**
 * Accounts whose mobile is confirmed by a code: mobile → account id. Their guest orders with that mobile are theirs,
 * as the customers' screen counts them (src/app.js ordersOfAccount; review, 1 Dec).
 */
function confirmedPhones(accounts) {
  const out = new Map();
  for (const c of accounts || []) {
    if (c && c.id && c.phone && c.phoneConfirmedAt && c.phoneConfirmedFor && mobile(c.phoneConfirmedFor) === mobile(c.phone)) out.set(mobile(c.phone), c.id);
  }
  return out;
}
/** Who bought: the account, else the account whose confirmed mobile it is, else the mobile. */
const customerOf = (o, phones = new Map()) => {
  if (o.customerId) return `a:${o.customerId}`;
  const p = o.customer && o.customer.phone ? mobile(o.customer.phone) : '';
  if (p && phones.has(p)) return `a:${phones.get(p)}`;
  return p ? `p:${p}` : `o:${o.id}`;
};
/** The order's channel and campaign (from its source; none: «تاني»). */
const channelOf = (o) => (o.source && CHANNELS.includes(o.source.channel) ? o.source.channel : 'other');

/**
 * The orders' part of the tab for a period: { ordered, expired, paidOrders, sales, avgOrder, newCustomers,
 * channels: { ch: { orders, sales, newCustomers } }, campaigns: [{ campaign, channel, orders, sales }] }.
 * `dayOf(iso)`: the Cairo day of a time (as «الحسابات»).
 */
function ordersSums({ orders, from, to, dayOf, accounts = [], seenKeys = null, designs = null }) {
  const phones = confirmedPhones(accounts);
  const paidDay = (o) => dayOf((o.payment && o.payment.paidAt) || o.createdAt);
  // Each customer's first paid order (over all time): who is new in the period, and where they came from.
  const first = new Map();
  for (const o of orders) {
    if (!isPaid(o)) continue;
    const k = customerOf(o, phones);
    const d = paidDay(o);
    const f = first.get(k);
    if (!f || d < f.day || (d === f.day && String(o.createdAt) < String(f.order.createdAt))) first.set(k, { day: d, order: o });
  }
  const out = { ordered: 0, expired: 0, paidOrders: 0, sales: 0, avgOrder: 0, newCustomers: 0, waOrders: 0, channels: {}, campaigns: [] };
  // (#170: the path to purchase's last steps count visitors, as the steps above them: the visitors the counter saw (a
  // design of the order saved under a key of `seenKeys`) who placed an order in the period; of them, who paid, who is
  // still within the hold, and whose orders were all cancelled for not paying. Orders of visitors the counter didn't
  // see are counted apart (`unseen`, orders). Without `seenKeys`, each order counts as its own visitor.)
  out.path = { ordered: 0, paid: 0, waiting: 0, expired: 0, unseen: 0 };
  const keyOf = (o) => {
    if (!seenKeys) return `o:${o.id}`;
    for (const it of o.items || []) { const d = designs && designs[it.designId]; if (d && d.cartKey && seenKeys[d.cartKey]) return d.cartKey; }
    return null;
  };
  const visitors = new Map(); // key → its best state: paid > waiting > expired > other
  const ch = (c) => out.channels[c] || (out.channels[c] = { orders: 0, sales: 0, newCustomers: 0 });
  const camps = new Map();
  for (const o of orders) {
    if (inDays(dayOf(o.createdAt), from, to)) {
      out.ordered += 1;
      if (o.cancelled && o.cancelled.auto) out.expired += 1;
      const k = keyOf(o);
      if (!k) out.path.unseen += 1;
      else {
        const rank = isPaid(o) ? 3 : !o.cancelled ? 2 : o.cancelled.auto ? 1 : 0;
        visitors.set(k, Math.max(visitors.has(k) ? visitors.get(k) : -1, rank));
        // (#206: who bought, per channel, counts visitors too: one who paid twice is one; never more than 100%.)
        if (rank === 3) { const c = ch(channelOf(o)); (c.paidKeys ||= new Set()).add(k); }
      }
    }
    if (!isPaid(o) || !inDays(paidDay(o), from, to)) continue;
    const s = salesOf(o);
    const c = channelOf(o);
    out.paidOrders += 1;
    out.sales += s;
    // (Pressed the WhatsApp button in the 30 days before ordering: «منهم طلبوا بعدها».)
    if (o.source && o.source.wa) out.waOrders += 1;
    ch(c).orders += 1;
    ch(c).sales += s;
    const camp = o.source && o.source.campaign;
    if (camp) {
      const key = `${c}|${camp}`;
      const r = camps.get(key) || { campaign: camp, channel: c, orders: 0, sales: 0, newCustomers: 0 };
      r.orders += 1;
      r.sales += s;
      camps.set(key, r);
    }
  }
  for (const { day, order } of first.values()) {
    if (!inDays(day, from, to)) continue;
    out.newCustomers += 1;
    ch(channelOf(order)).newCustomers += 1;
    // (Stage 3: a campaign's new customers are those whose first paid order came by it.)
    const camp = order.source && order.source.campaign;
    const r = camp && camps.get(`${channelOf(order)}|${camp}`);
    if (r) r.newCustomers = (r.newCustomers || 0) + 1;
  }
  out.sales = round2(out.sales);
  out.avgOrder = out.paidOrders ? round2(out.sales / out.paidOrders) : 0;
  out.path.ordered = visitors.size;
  for (const r of visitors.values()) {
    if (r === 3) out.path.paid += 1;
    else if (r === 2) out.path.waiting += 1;
    else if (r === 1) out.path.expired += 1;
  }
  for (const c of Object.values(out.channels)) { c.sales = round2(c.sales); c.paidVisitors = c.paidKeys ? c.paidKeys.size : 0; delete c.paidKeys; }
  out.campaigns = [...camps.values()].map((r) => ({ ...r, sales: round2(r.sales) })).sort((a, b) => b.sales - a.sales || b.orders - a.orders).slice(0, 20);
  return out;
}

/** Top entries of a { key: n } map: [[key, n]], biggest first. */
const top = (obj, n) => Object.entries(obj || {}).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);

/**
 * The tab's numbers for a period, from the counter's totals and the orders' sums:
 * { totals: { visits, uniques, views, perVisit, avgDuration (s), mobile, desktop, tablet (%), egypt (%), paidOrders,
 *   bought (%), sales, avgOrder, newCustomers, ordered, expired }, funnel: [[step, n]], channels: [{ channel, visits,
 *   uniques, paidOrders, bought, sales, newCustomers }], campaigns, pages, countries }.
 */
function overview(t, o) {
  const pct = (a, b) => (b ? round1((a / b) * 100) : 0);
  // (#206: «اشتروا من الزوار» = the counted visitors who placed an order in the period and paid ÷ the unique visitors, as
  // the path to purchase's «دفعوا» (#170), not paid orders ÷ visitors (225% when orders came from visitors the counter
  // never saw, or one visitor ordered twice). Those orders stay on the path's line «+ … من زوار ماتعدّوش».)
  const boughtPct = (a, b) => Math.min(100, pct(a, b));
  const devs = t.devices || {};
  const devAll = (devs.mobile || 0) + (devs.desktop || 0) + (devs.tablet || 0);
  // (Countries only where the address said one: an unknown one ('XX') is left out, and with none known the tile says
  // «—». The live site's host sends no country today. Review, 1 Dec.)
  const countries = Object.fromEntries(Object.entries(t.countries || {}).filter(([c]) => c !== 'XX'));
  const cAll = Object.values(countries).reduce((n, v) => n + v, 0);
  const channels = CHANNELS.map((c) => {
    const v = (t.channels || {})[c] || {};
    const s = o.channels[c] || {};
    return { channel: c, visits: v.visits || 0, uniques: v.uniques || 0, paidVisits: v.paid || 0, paidOrders: s.orders || 0, bought: boughtPct(s.paidVisitors || 0, v.uniques || 0), sales: s.sales || 0, newCustomers: s.newCustomers || 0 };
  }).filter((r) => r.visits || r.paidOrders);
  // (Campaigns: their visits from the counter, their orders and sales from the orders themselves.)
  const camps = new Map(o.campaigns.map((r) => [`${r.channel}|${r.campaign}`, { ...r, visits: 0 }]));
  for (const [key, visits] of Object.entries(t.campaigns || {})) {
    const [channel, ...rest] = key.split('|');
    const campaign = rest.join('|');
    const r = camps.get(key) || { campaign, channel, orders: 0, sales: 0, newCustomers: 0, visits: 0 };
    r.visits += visits;
    camps.set(key, r);
  }
  return {
    totals: {
      visits: t.visits || 0, uniques: t.uniques || 0, views: t.views || 0,
      perVisit: t.visits ? round1(t.views / t.visits) : 0,
      avgDuration: t.visits ? Math.round((t.duration || 0) / t.visits / 1000) : 0,
      mobile: pct(devs.mobile || 0, devAll), desktop: pct(devs.desktop || 0, devAll), tablet: pct(devs.tablet || 0, devAll),
      egypt: cAll ? pct(countries.EG || 0, cAll) : null,
      paidOrders: o.paidOrders, bought: boughtPct(o.path ? o.path.paid : o.paidOrders, t.uniques || 0), sales: o.sales, avgOrder: o.avgOrder,
      newCustomers: o.newCustomers, ordered: o.ordered, expired: o.expired,
      waClicks: t.waUniques || 0, waOrders: o.waOrders || 0,
    },
    funnel: funnelOf(t, o),
    // (#170: under «دفعوا»: the orders still within their hold, and those cancelled for not paying; under the box: the
    // orders from visitors the counter didn't see.)
    funnelMore: { waiting: (o.path || {}).waiting || 0, expired: (o.path || {}).expired || 0, unseen: (o.path || {}).unseen || 0 },
    channels,
    campaigns: [...camps.values()].sort((a, b) => b.sales - a.sales || b.visits - a.visits).slice(0, 30),
    pages: top(t.pages, 10).map(([page, views]) => ({ page, views })),
    products: top(t.products, 10).map(([id, views]) => ({ id, views })),
    countries: top(countries, 4).map(([code, n]) => ({ code, share: pct(n, cAll) })),
  };
}

/**
 * The path to purchase (#170): [[step, n]], each step the visitors who got this far or further, so a bar is never longer
 * than the one above it. The counter's steps are already nested per visitor; days counted before that, and an order
 * whose checkout the counter missed, are evened out here. «عملوا طلب» and «دفعوا» are the orders placed in the period
 * by visitors the counter saw.
 */
function funnelOf(t, o) {
  const f = t.funnel || {};
  const p = o.path || { ordered: o.ordered, paid: o.paidOrders };
  const rows = [['visited', t.uniques || 0], ['product', f.product || 0], ['editor', f.editor || 0], ['cart', f.cart || 0], ['checkout', f.checkout || 0], ['ordered', p.ordered || 0], ['paid', p.paid || 0]];
  for (let i = rows.length - 2; i >= 0; i--) rows[i][1] = Math.max(rows[i][1], rows[i + 1][1]);
  return rows;
}

// ==================== Stage 2: carts, customers, views against sales, searches ====================
const DAY_MS = 864e5;
/** Products opened at least this often in the period are judged by how often they sell. */
const VIEWS_MIN = 20;
/** Under this share of openings bought: «قليلة أوي». */
const LOW_RATE = 2;

/**
 * Carts (docs/marketing/README.md §5): the designs saved for the cart, grouped by the visitor-day key they were saved
 * with (`cartKey`; anonymous once the day's salt is gone). A cart is open while something in it changed in the last
 * 24 hours and nothing of it was ordered; abandoned after 24 hours with no change and no order. `snapshots`: per-day
 * totals kept before the 30-day clean-up removes old unordered designs ({ day: { abandoned, abandonedValue, started,
 * startedValue } }); used for days older than a week. `accountCarts`: signed-in customers' carts ([{ customer, items:
 * [{ designId, addedAt, later }] }]) for the follow-up list. Values are the cart's prices (what the customer would pay).
 */
function cartsSums({ designs = {}, accountCarts = [], snapshots = {}, now = Date.now(), from, to, dayOf, live = 7 }) {
  const groups = new Map();
  for (const d of Object.values(designs)) {
    if (!d || typeof d.cartKey !== 'string' || !d.cartKey) continue;
    const t = Date.parse(d.createdAt) || 0;
    const g = groups.get(d.cartKey) || { first: t, last: t, value: 0, items: [], ordered: false, ids: [] };
    g.first = Math.min(g.first, t);
    g.last = Math.max(g.last, t);
    g.value += Number(d.price) || 0;
    g.items.push(d.productName || d.productId);
    g.ids.push(d.id);
    if (d.orderId) g.ordered = true;
    groups.set(d.cartKey, g);
  }
  const liveFrom = dayOf(new Date(now - live * DAY_MS).toISOString());
  const out = { open: 0, openValue: 0, abandoned: 0, abandonedValue: 0, started: 0, startedValue: 0, avgCart: 0, list: [] };
  for (const g of groups.values()) {
    const lastDay = dayOf(new Date(g.last).toISOString());
    const firstDay = dayOf(new Date(g.first).toISOString());
    if (!g.ordered && now - g.last < DAY_MS) { out.open += 1; out.openValue += g.value; }
    // (Days older than a week come from the kept totals, when there are some: their designs may be gone.)
    const fromSnap = (day) => day < liveFrom && snapshots[day];
    if (!g.ordered && now - g.last >= DAY_MS && inDays(lastDay, from, to) && !fromSnap(lastDay)) { out.abandoned += 1; out.abandonedValue += g.value; }
    if (inDays(firstDay, from, to) && !fromSnap(firstDay)) { out.started += 1; out.startedValue += g.value; }
  }
  for (const [day, s] of Object.entries(snapshots)) {
    if (day >= liveFrom || !inDays(day, from, to)) continue;
    out.abandoned += s.abandoned || 0;
    out.abandonedValue += s.abandonedValue || 0;
    out.started += s.started || 0;
    out.startedValue += s.startedValue || 0;
  }
  out.avgCart = out.started ? round2(out.startedValue / out.started) : 0;
  for (const k of ['openValue', 'abandonedValue', 'startedValue']) out[k] = round2(out[k]);
  // The follow-up list: signed-in customers' carts left 24 hours or more (their name; their mobile for those who may
  // see it), then carts of visitors with no account (numbers only).
  const inAccount = new Set();
  for (const ac of accountCarts) {
    // (Only what is still in the cart: a design gone, ordered or saved for later says nothing about when it was left.)
    const live = (ac.items || []).filter((it) => !it.later && designs[it.designId] && !designs[it.designId].orderId);
    const items = live.map((it) => designs[it.designId]);
    for (const d of items) inAccount.add(d.id);
    if (!items.length) continue;
    const last = Math.max(...live.map((it) => Date.parse(it.addedAt) || 0));
    if (now - last < DAY_MS || !inDays(dayOf(new Date(last).toISOString()), from, to)) continue;
    out.list.push({ who: 'account', id: (ac.customer && ac.customer.id) || '', name: (ac.customer && ac.customer.name) || '', phone: (ac.customer && ac.customer.phone) || '', items: items.map((d) => d.productName || d.productId), value: round2(items.reduce((n, d) => n + (Number(d.price) || 0), 0)), last: new Date(last).toISOString() });
  }
  for (const g of groups.values()) {
    if (g.ordered || now - g.last < DAY_MS || g.ids.some((id) => inAccount.has(id)) || !inDays(dayOf(new Date(g.last).toISOString()), from, to)) continue;
    out.list.push({ who: 'guest', items: g.items, value: round2(g.value), last: new Date(g.last).toISOString() });
  }
  out.list.sort((a, b) => (a.who === b.who ? 0 : a.who === 'account' ? -1 : 1) || b.last.localeCompare(a.last));
  out.list = out.list.slice(0, 30);
  return out;
}

/** One day's carts as kept before their designs can be cleaned up: { abandoned, abandonedValue, started, startedValue }. */
function cartsOfDay(designs, day, dayOf, now = Date.now()) {
  const s = cartsSums({ designs, from: day, to: day, dayOf, now, live: 0 });
  return { abandoned: s.abandoned, abandonedValue: s.abandonedValue, started: s.started, startedValue: s.startedValue };
}

/**
 * Customers (§6), from paid orders only (prepayment): the average order, orders per customer, who came back within 90
 * days of their first order, new and returning customers' orders in the period, a customer's value in sales (and in
 * profit, from the Accounts report's rows: `profitOf(orderId)`, for Management only), the customers to date, the best
 * customers, and the governorates' share of the period's sales. «تقريبي» while the first paid order is under 6 months old.
 */
function customersSums({ orders, accounts = [], from, to, dayOf, today, profitOf = null }) {
  const phones = confirmedPhones(accounts);
  const paidDay = (o) => dayOf((o.payment && o.payment.paidAt) || o.createdAt);
  const end = to || today;
  const by = new Map();
  for (const o of orders) {
    if (!isPaid(o) || paidDay(o) > end) continue;
    const k = customerOf(o, phones);
    const c = by.get(k) || { orders: [], sales: 0, profit: 0, name: '', phone: '' };
    c.orders.push(o);
    c.sales += salesOf(o);
    if (profitOf) c.profit += Number(profitOf(o.id)) || 0;
    by.set(k, c);
  }
  let first = null;
  let repeat = 0;
  let paidAll = 0;
  let salesAll = 0;
  let profitAll = 0;
  let newOrders = 0;
  let returningOrders = 0;
  let periodSales = 0;
  let periodOrders = 0;
  const gov = new Map();
  for (const c of by.values()) {
    c.orders.sort((a, b) => paidDay(a).localeCompare(paidDay(b)) || String(a.createdAt).localeCompare(String(b.createdAt)));
    const last = c.orders[c.orders.length - 1];
    c.name = (last.customer && last.customer.name) || '';
    c.phone = (last.customer && last.customer.phone) || '';
    const d0 = paidDay(c.orders[0]);
    if (!first || d0 < first) first = d0;
    if (c.orders.length > 1 && Date.parse(`${paidDay(c.orders[1])}T12:00:00Z`) - Date.parse(`${d0}T12:00:00Z`) <= 90 * DAY_MS) repeat += 1;
    paidAll += c.orders.length;
    salesAll += c.sales;
    profitAll += c.profit;
    for (const o of c.orders) {
      if (!inDays(paidDay(o), from, to)) continue;
      periodOrders += 1;
      periodSales += salesOf(o);
      if (inDays(d0, from, to)) newOrders += 1; else returningOrders += 1;
      const g = (o.customer && o.customer.governorate) || 'other';
      gov.set(g, (gov.get(g) || 0) + salesOf(o));
    }
  }
  const n = by.size;
  const rough = !first || Date.parse(`${end}T12:00:00Z`) - Date.parse(`${first}T12:00:00Z`) < 183 * DAY_MS;
  const govs = [...gov.entries()].sort((a, b) => b[1] - a[1]);
  const share = (v) => (periodSales ? round1((v / periodSales) * 100) : 0);
  return {
    customers: n,
    avgOrder: periodOrders ? round2(periodSales / periodOrders) : 0,
    perCustomer: n ? round1(paidAll / n) : 0,
    repeat: n ? round1((repeat / n) * 100) : 0,
    newOrders,
    returningOrders,
    ltvSales: n ? round2(salesAll / n) : 0,
    ...(profitOf ? { ltvProfit: n ? round2(profitAll / n) : 0 } : {}),
    rough,
    since: first,
    top: [...by.values()].sort((a, b) => b.sales - a.sales || b.orders.length - a.orders.length).slice(0, 5)
      .map((c) => ({ name: c.name, phone: c.phone, orders: c.orders.length, sales: round2(c.sales) })),
    governorates: [...govs.slice(0, 4).map(([id, v]) => ({ id, share: share(v) })), ...(govs.length > 4 ? [{ id: 'rest', share: share(govs.slice(4).reduce((x, [, v]) => x + v, 0)) }] : [])],
  };
}

/**
 * Products opened a lot but rarely bought (§8 extras): each product opened at least VIEWS_MIN times in the period, with
 * how many paid orders in the period had it; the lowest share first. `views`: { productId: openings } from the counter.
 */
function viewsVsSales({ views = {}, orders, from, to, dayOf }) {
  const bought = new Map();
  for (const o of orders) {
    if (!isPaid(o) || !inDays(dayOf((o.payment && o.payment.paidAt) || o.createdAt), from, to)) continue;
    for (const id of new Set((o.items || []).filter((it) => !it.gift).map((it) => it.productId))) bought.set(id, (bought.get(id) || 0) + 1);
  }
  return Object.entries(views).filter(([, v]) => v >= VIEWS_MIN)
    .map(([id, v]) => { const b = bought.get(id) || 0; const rate = round1((b / v) * 100); return { id, views: v, bought: b, rate, low: rate < LOW_RATE }; })
    .sort((a, b) => a.rate - b.rate || b.views - a.views).slice(0, 8);
}

/** Searches in the site that found nothing, most asked first: [{ words, times }] (§8 extras). */
function noResults(searches = {}) {
  return Object.entries(searches).filter(([, r]) => r && r.none > 0).map(([words, r]) => ({ words, times: r.none }))
    .sort((a, b) => b.times - a.times || a.words.localeCompare(b.words)).slice(0, 8);
}

// ==================== Stage 3: ad spend from Finance's «إعلانات» expenses (§7; decision 3) ====================
/** The channels an advertising expense is filed under (Finance's form, picture m5). */
const AD_CHANNELS = ['instagram', 'facebook', 'tiktok', 'google', 'influencer', 'print', 'other'];
/**
 * The two fields an expense of type «إعلانات» keeps (src/app.js POST /api/admin/expenses adds them): { channel,
 * campaign } checked, or {} for another type or nothing chosen.
 */
function adFields(body, category) {
  if (category !== 'marketing' || !body || typeof body !== 'object') return {};
  const channel = AD_CHANNELS.includes(body.channel) ? body.channel : null;
  const campaign = typeof body.campaign === 'string' ? body.campaign.normalize('NFKC').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return { ...(channel ? { channel } : {}), ...(campaign ? { campaign } : {}) };
}
/**
 * Ad spend for a period, read from Finance's expenses of type «إعلانات» (nothing typed twice): the total, per channel
 * (old expenses with no channel: «unassigned»), per campaign or influencer, and with the period's channels (from
 * overview()) the cost of a new customer and the return per channel. Management's only (a cost: decision 4).
 */
function spendSums({ expenses = [], from, to, view }) {
  // (A voided expense counts nowhere: the books void instead of deleting, #181 review.)
  const list = expenses.filter((e) => e && !e.void && e.category === 'marketing' && inDays(String(e.date || ''), from, to));
  const byChannel = {};
  const byCampaign = {};
  let total = 0;
  for (const e of list) {
    const a = Number(e.amount) || 0;
    total += a;
    const ch = e.channel || 'unassigned';
    byChannel[ch] = round2((byChannel[ch] || 0) + a);
    if (e.campaign) { const k = e.campaign.toLowerCase(); byCampaign[k] = round2((byCampaign[k] || 0) + a); }
  }
  total = round2(total);
  const T = view.totals;
  const chRow = (c) => view.channels.find((r) => r.channel === c) || { sales: 0, newCustomers: 0 };
  const channels = Object.entries(byChannel).filter(([c]) => c !== 'unassigned').map(([c, spend]) => {
    const r = chRow(c);
    return { channel: c, spend, newCustomers: r.newCustomers, cac: r.newCustomers ? round2(spend / r.newCustomers) : null, sales: r.sales, roas: spend ? round1(r.sales / spend) : null };
  }).sort((a, b) => b.spend - a.spend);
  return {
    total,
    unassigned: byChannel.unassigned || 0,
    cac: T.newCustomers && total ? round2(total / T.newCustomers) : null,
    roas: total ? round1(T.sales / total) : null,
    paidSales: round2(channels.reduce((n, c) => n + c.sales, 0)),
    channels,
    byCampaign,
  };
}

/** A CSV cell. */
const cell = (v) => {
  const s = String(v == null ? '' : v);
  return /[",\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` : s;
};
const CSV_WORDS = {
  en: { channel: 'Source', visits: 'Visits', uniques: 'Unique visitors', paidOrders: 'Paid orders', bought: 'Bought (% of visitors)', sales: 'Sales (EGP)', newCustomers: 'New customers', total: 'Total',
    ch: { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', google: 'Google', direct: 'WhatsApp & direct', influencer: 'Influencers', print: 'Print (QR)', other: 'Other' } },
  ar: { channel: 'المصدر', visits: 'زيارات', uniques: 'زائر مختلف', paidOrders: 'طلبات مدفوعة', bought: 'اشتروا من الزوار ٪', sales: 'المبيعات (ج.م.)', newCustomers: 'عملاء جداد', total: 'الإجمالي',
    ch: { instagram: 'إنستجرام', facebook: 'فيسبوك', tiktok: 'تيك توك', google: 'جوجل', direct: 'واتساب ومباشر', influencer: 'مؤثرين', print: 'مطبوعات (QR)', other: 'تاني' } },
};
/** The campaigns table as a file for Excel (stage 3). */
function campaignsCsv(view, lang = 'ar') {
  const w = CSV_WORDS[lang] || CSV_WORDS.ar;
  const head = lang === 'en' ? ['Campaign', 'Channel', 'Visits', 'Orders', 'Sales (EGP)', 'New customers'] : ['الحملة', 'القناة', 'زيارات', 'طلبات', 'المبيعات (ج.م.)', 'عملاء جداد'];
  const rows = [head, ...view.campaigns.map((c) => [c.campaign, w.ch[c.channel] || c.channel, c.visits, c.orders, c.sales, c.newCustomers || 0])];
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
/** The sources table as a file for Excel (with a BOM, so Excel reads the Arabic). */
function channelsCsv(view, lang = 'ar') {
  const w = CSV_WORDS[lang] || CSV_WORDS.ar;
  const cols = ['channel', 'visits', 'uniques', 'paidOrders', 'bought', 'sales', 'newCustomers'];
  const rows = [cols.map((c) => w[c])];
  for (const r of view.channels) rows.push([w.ch[r.channel] || r.channel, r.visits, r.uniques, r.paidOrders, r.bought, r.sales, r.newCustomers]);
  const T = view.totals;
  rows.push([w.total, T.visits, T.uniques, T.paidOrders, T.bought, T.sales, T.newCustomers]);
  return `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}

const CUST_WORDS = {
  en: { carts: 'Carts', open: 'Open now', openValue: 'In them (EGP)', abandoned: 'Abandoned in the period', abandonedValue: 'In them (EGP)', avgCart: 'Average cart (EGP)',
    customers: 'Customers', avgOrder: 'Average order (EGP)', perCustomer: 'Orders per customer', repeat: 'Bought again within 90 days (%)', newOrders: 'Orders from new customers', returningOrders: 'Orders from returning customers',
    ltvSales: 'Customer value, sales (EGP)', ltvProfit: 'Customer value, profit (EGP)', total: 'Customers to date', top: 'Best customers', name: 'Customer', orders: 'Orders', sales: 'Sales (EGP)', gov: 'Governorate', share: 'Share of sales (%)', rest: 'Other governorates', other: 'Not given' },
  ar: { carts: 'السلات', open: 'مفتوحة دلوقتي', openValue: 'فيها (ج.م.)', abandoned: 'اتسابت في الفترة', abandonedValue: 'فيها (ج.م.)', avgCart: 'متوسط السلة (ج.م.)',
    customers: 'العملاء', avgOrder: 'متوسط الطلب (ج.م.)', perCustomer: 'طلب لكل عميل', repeat: 'رجعوا اشتروا تاني خلال ٩٠ يوم ٪', newOrders: 'طلبات عملاء جداد', returningOrders: 'طلبات عملاء راجعين',
    ltvSales: 'قيمة العميل (مبيعات، ج.م.)', ltvProfit: 'قيمة العميل (مكسب، ج.م.)', total: 'عميل لحد النهارده', top: 'أحسن العملاء', name: 'العميل', orders: 'طلبات', sales: 'المبيعات (ج.م.)', gov: 'المحافظة', share: 'من المبيعات ٪', rest: 'باقي المحافظات', other: 'مش متسجلة' },
};
/** «السلات والعملاء» as a file for Excel: the numbers, the best customers, the governorates (no mobiles). */
function customersCsv(view, lang = 'ar', govName = (id) => id) {
  const w = CUST_WORDS[lang] || CUST_WORDS.ar;
  const C = view.carts;
  const U = view.customers;
  const rows = [[w.carts, ''], [w.open, C.open], [w.openValue, C.openValue], [w.abandoned, C.abandoned], [w.abandonedValue, C.abandonedValue], [w.avgCart, C.avgCart], [],
    [w.customers, ''], [w.avgOrder, U.avgOrder], [w.perCustomer, U.perCustomer], [w.repeat, U.repeat], [w.newOrders, U.newOrders], [w.returningOrders, U.returningOrders], [w.ltvSales, U.ltvSales],
    ...('ltvProfit' in U ? [[w.ltvProfit, U.ltvProfit]] : []), [w.total, U.customers], [],
    [w.top, ''], [w.name, w.orders, w.sales], ...U.top.map((c) => [c.name, c.orders, c.sales]), [],
    [w.gov, w.share], ...U.governorates.map((g) => [g.id === 'rest' ? w.rest : g.id === 'other' ? w.other : govName(g.id, lang), g.share])];
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}

/** A real calendar day «YYYY-MM-DD», else null (#272: month 13 or 2 Feb 31 is treated as no day, never a 500). */
const validDay = (v) => {
  const s = String(v || '');
  if (!DAY_RE.test(s)) return null;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? s : null;
};

module.exports = { confirmedPhones, AD_CHANNELS, adFields, spendSums, ordersSums, overview, channelsCsv, campaignsCsv, salesOf, isPaid, customerOf, channelOf, validDay, cartsSums, cartsOfDay, customersSums, customersCsv, viewsVsSales, noResults, VIEWS_MIN, LOW_RATE };
