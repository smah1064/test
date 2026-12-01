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
function ordersSums({ orders, from, to, dayOf, accounts = [] }) {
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
  const out = { ordered: 0, expired: 0, paidOrders: 0, sales: 0, avgOrder: 0, newCustomers: 0, channels: {}, campaigns: [] };
  const ch = (c) => out.channels[c] || (out.channels[c] = { orders: 0, sales: 0, newCustomers: 0 });
  const camps = new Map();
  for (const o of orders) {
    if (inDays(dayOf(o.createdAt), from, to)) {
      out.ordered += 1;
      if (o.cancelled && o.cancelled.auto) out.expired += 1;
    }
    if (!isPaid(o) || !inDays(paidDay(o), from, to)) continue;
    const s = salesOf(o);
    const c = channelOf(o);
    out.paidOrders += 1;
    out.sales += s;
    ch(c).orders += 1;
    ch(c).sales += s;
    const camp = o.source && o.source.campaign;
    if (camp) {
      const key = `${c}|${camp}`;
      const r = camps.get(key) || { campaign: camp, channel: c, orders: 0, sales: 0 };
      r.orders += 1;
      r.sales += s;
      camps.set(key, r);
    }
  }
  for (const { day, order } of first.values()) {
    if (!inDays(day, from, to)) continue;
    out.newCustomers += 1;
    ch(channelOf(order)).newCustomers += 1;
  }
  out.sales = round2(out.sales);
  out.avgOrder = out.paidOrders ? round2(out.sales / out.paidOrders) : 0;
  for (const c of Object.values(out.channels)) c.sales = round2(c.sales);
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
  const devs = t.devices || {};
  const devAll = (devs.mobile || 0) + (devs.desktop || 0) + (devs.tablet || 0);
  // (Countries only where the address said one: an unknown one ('XX') is left out, and with none known the tile says
  // «—». The live site's host sends no country today. Review, 1 Dec.)
  const countries = Object.fromEntries(Object.entries(t.countries || {}).filter(([c]) => c !== 'XX'));
  const cAll = Object.values(countries).reduce((n, v) => n + v, 0);
  const channels = CHANNELS.map((c) => {
    const v = (t.channels || {})[c] || {};
    const s = o.channels[c] || {};
    return { channel: c, visits: v.visits || 0, uniques: v.uniques || 0, paidVisits: v.paid || 0, paidOrders: s.orders || 0, bought: pct(s.orders || 0, v.uniques || 0), sales: s.sales || 0, newCustomers: s.newCustomers || 0 };
  }).filter((r) => r.visits || r.paidOrders);
  // (Campaigns: their visits from the counter, their orders and sales from the orders themselves.)
  const camps = new Map(o.campaigns.map((r) => [`${r.channel}|${r.campaign}`, { ...r, visits: 0 }]));
  for (const [key, visits] of Object.entries(t.campaigns || {})) {
    const [channel, ...rest] = key.split('|');
    const campaign = rest.join('|');
    const r = camps.get(key) || { campaign, channel, orders: 0, sales: 0, visits: 0 };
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
      paidOrders: o.paidOrders, bought: pct(o.paidOrders, t.uniques || 0), sales: o.sales, avgOrder: o.avgOrder,
      newCustomers: o.newCustomers, ordered: o.ordered, expired: o.expired,
    },
    funnel: [
      ['visited', t.uniques || 0], ['product', (t.funnel || {}).product || 0], ['editor', (t.funnel || {}).editor || 0],
      ['cart', (t.funnel || {}).cart || 0], ['checkout', (t.funnel || {}).checkout || 0], ['ordered', o.ordered], ['paid', o.paidOrders],
    ],
    channels,
    campaigns: [...camps.values()].sort((a, b) => b.sales - a.sales || b.visits - a.visits).slice(0, 10),
    pages: top(t.pages, 10).map(([page, views]) => ({ page, views })),
    products: top(t.products, 10).map(([id, views]) => ({ id, views })),
    countries: top(countries, 4).map(([code, n]) => ({ code, share: pct(n, cAll) })),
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

const validDay = (v) => (DAY_RE.test(String(v || '')) ? String(v) : null);

module.exports = { ordersSums, overview, channelsCsv, salesOf, isPaid, customerOf, channelOf, validDay };
