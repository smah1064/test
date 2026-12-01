'use strict';

/**
 * «التسويق» stage 3 (Management's approved picture m5, 1 Dec 2026, issue #139 decision 6; docs/marketing/README.md §8):
 * campaign links, their QR codes, and influencers.
 *
 *  - A campaign link: where it opens (the home page, a product, a category of ready designs), where it will be posted
 *    (an Instagram post or ad, TikTok, a Facebook ad, an influencer, a WhatsApp status, a printed flyer) and the
 *    campaign's name. It is `ebda3.me/go/<code>`: a redirect to the page with the campaign words (utm_*), so the
 *    counter (src/analytics-store.js) and the order's source (`pod-src`) count its visits, orders, sales and new
 *    customers exactly, with no pixel. A QR code of it for print.
 *  - An influencer: name, handle, their own link (`/go/<their code>`) and their own coupon (one from «الكوبونات»).
 *    Their visits come from their link; their orders, sales and new customers from orders that came by their link or
 *    used their coupon. No commission (decision 6).
 *
 * Records are small and kept in db.json: db.marketing.links, db.marketing.partners. Mounted by src/marketing-routes.js
 * (nothing more in src/app.js). Pure helpers at the top; test/marketing-links.test.js.
 */
const express = require('express');
const crypto = require('crypto');
const { cleanWord } = require('./channels');
const qr = require('./qr');

/** Where a link is posted: its campaign words (and the channel the counter files it under). */
const PLACES = {
  'ig-post': { source: 'instagram', medium: 'social', channel: 'instagram' },
  'ig-ad': { source: 'instagram', medium: 'cpc', channel: 'instagram' },
  tiktok: { source: 'tiktok', medium: 'social', channel: 'tiktok' },
  'fb-ad': { source: 'facebook', medium: 'cpc', channel: 'facebook' },
  influencer: { source: null, medium: 'influencer', channel: 'influencer' },
  'wa-status': { source: 'whatsapp', medium: 'status', channel: 'direct' },
  flyer: { source: 'flyer', medium: 'qr', channel: 'print' },
};
const CODE_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

/** A link's code as typed: lower case, letters, digits and dashes; '' when it can't be one. */
function cleanCode(v) {
  const s = String(v == null ? '' : v).trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return CODE_RE.test(s) ? s : '';
}
/** A new code for a campaign: its name in Latin letters when it has some, else a short random one; never taken. */
function newCode(campaign, taken) {
  const base = cleanCode(campaign);
  if (base && !taken.has(base)) return base;
  for (let i = 2; base && i < 100; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
  for (;;) {
    const c = crypto.randomBytes(4).toString('base64').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 6);
    if (CODE_RE.test(c) && !taken.has(c)) return c;
  }
}
/** Where a link opens: { kind: 'home' } | { kind: 'product', id } | { kind: 'designs', cat }, checked; or null. */
function cleanTarget(t, { products = new Set(), categories = new Set() } = {}) {
  if (!t || typeof t !== 'object') return null;
  if (t.kind === 'home') return { kind: 'home' };
  if (t.kind === 'product' && ID_RE.test(t.id || '') && products.has(t.id)) return { kind: 'product', id: t.id };
  if (t.kind === 'designs' && (t.cat == null || t.cat === '' || (ID_RE.test(t.cat) && categories.has(t.cat)))) return { kind: 'designs', ...(t.cat ? { cat: t.cat } : {}) };
  return null;
}
/** The page a link opens, with its campaign words: a path and query on this site (never another site). */
function landing(link, partners = []) {
  const place = PLACES[link.place] || PLACES['ig-post'];
  const t = link.target || { kind: 'home' };
  const q = new URLSearchParams();
  if (t.kind === 'product') q.set('id', t.id);
  if (t.kind === 'designs' && t.cat) q.set('cat', t.cat);
  const partner = link.partner && partners.find((p) => p.id === link.partner);
  q.set('utm_source', place.source || (partner && partner.code) || link.code);
  q.set('utm_medium', place.medium);
  q.set('utm_campaign', link.campaign || link.code);
  q.set('utm_content', link.code);
  const path = t.kind === 'product' ? '/product' : t.kind === 'designs' ? '/designs' : '/';
  return `${path}?${q.toString()}`;
}

/**
 * Influencers' results for a period, from the counter's partner visits and the paid orders that came by their link or
 * used their coupon: [{ id, visits, orders, sales, newCustomers }]. `customerOf`, `isPaid`, `salesOf`: src/marketing.js.
 */
function partnerStats({ partners, couponCodes, partnerVisits = {}, orders, from, to, dayOf, isPaid, salesOf, customerOf }) {
  const inDays = (d) => (!from || d >= from) && (!to || d <= to);
  const paidDay = (o) => dayOf((o.payment && o.payment.paidAt) || o.createdAt);
  const firsts = new Map();
  for (const o of orders) {
    if (!isPaid(o)) continue;
    const k = customerOf(o);
    const f = firsts.get(k);
    if (!f || paidDay(o) < paidDay(f)) firsts.set(k, o);
  }
  const firstIds = new Set([...firsts.values()].map((o) => o.id));
  return partners.map((p) => {
    const coupon = couponCodes.get(p.coupon) || '';
    const mine = (o) => (o.source && o.source.partner && o.source.partner.toLowerCase() === p.code) || (coupon && o.coupon && String(o.coupon.code || '').toUpperCase() === coupon.toUpperCase());
    const list = orders.filter((o) => isPaid(o) && inDays(paidDay(o)) && mine(o));
    return {
      id: p.id,
      visits: Object.entries(partnerVisits).filter(([k]) => k.toLowerCase() === p.code).reduce((n, [, v]) => n + v, 0),
      orders: list.length,
      sales: Math.round(list.reduce((n, o) => n + salesOf(o), 0) * 100) / 100,
      newCustomers: list.filter((o) => firstIds.has(o.id)).length,
    };
  });
}

/**
 * deps: { store, guard, HttpError, products() → [{ id, name }], categories() → [{ id, name }], marketing (src/marketing.js),
 * totals(from, to), dayOf, siteBase(req) → 'https://ebda3.me' }.
 */
function mount(app, { store, guard, HttpError, products, categories, marketing, totals, dayOf, siteBase, seesCosts = () => false }) {
  const db = () => store.db.marketing || {};
  const links = () => (Array.isArray(db().links) ? db().links : []);
  const partners = () => (Array.isArray(db().partners) ? db().partners : []);
  const couponCodes = () => new Map((store.db.coupons || []).map((c) => [c.id, c.code]));
  const whoName = (req) => (req.adminWho && (req.adminWho.shown || req.adminWho.name)) || '';

  // ---------- The short link ----------
  app.get('/go/:code', (req, res) => {
    store.sync();
    res.set('Cache-Control', 'no-store');
    res.set('X-Robots-Tag', 'noindex');
    const code = cleanCode(req.params.code);
    const link = code && links().find((l) => l.code === code && !l.off);
    // (An unknown or stopped link opens the home page: a printed flyer never leads to an error.)
    res.redirect(302, link ? landing(link, partners()) : '/');
  });

  // ---------- The dashboard ----------
  const out = (l, req) => ({ ...l, url: `${siteBase(req)}/go/${l.code}`, qr: qr.svg(`${siteBase(req)}/go/${l.code}`, { scale: 4 }) });
  app.get('/api/admin/marketing/links', guard, (req, res) => {
    store.sync();
    const from = marketing.validDay(req.query.from);
    const to = marketing.validDay(req.query.to);
    const t = totals(from, to);
    const orders = store.listOrders();
    const sums = marketing.ordersSums({ orders, accounts: store.db.customers || [], from, to, dayOf });
    const view = marketing.overview(t, sums);
    // (Each campaign with where it was posted, from its links; campaigns without a link keep their channel.)
    const placeOf = new Map(links().map((l) => [`${(PLACES[l.place] || {}).channel}|${l.campaign}`, l.place]));
    const campaigns = view.campaigns.map((c) => ({ ...c, place: placeOf.get(`${c.channel}|${c.campaign}`) || null }));
    const stats = partnerStats({ partners: partners(), couponCodes: couponCodes(), partnerVisits: t.partners, orders, from, to, dayOf, isPaid: marketing.isPaid, salesOf: marketing.salesOf, customerOf: (o) => marketing.customerOf(o) });
    const codes = couponCodes();
    // (Ad spend and what each influencer was paid, from Finance's «إعلانات» expenses: Management's only, decision 4.)
    const spend = seesCosts(req) ? marketing.spendSums({ expenses: store.db.expenses || [], from, to, view }) : null;
    const paidTo = (p) => (spend ? (spend.byCampaign[p.code] || 0) + (p.name && p.name.toLowerCase() !== p.code ? spend.byCampaign[p.name.toLowerCase()] || 0 : 0) : undefined);
    res.json({
      ...(spend ? { spend: { total: spend.total, unassigned: spend.unassigned, cac: spend.cac, roas: spend.roas, paidSales: spend.paidSales, channels: spend.channels } } : {}),
      links: links().filter((l) => !l.off).slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 50).map((l) => out(l, req)),
      partners: partners().map((p) => {
        const s = stats.find((x) => x.id === p.id) || {};
        const paid = paidTo(p);
        return { ...p, couponCode: codes.get(p.coupon) || '', url: `${siteBase(req)}/go/${p.code}`, ...s, ...(spend ? { paid, cac: paid && s.newCustomers ? Math.round((paid / s.newCustomers) * 100) / 100 : null } : {}) };
      }),
      campaignNames: [...new Set([...links().map((l) => l.campaign), ...partners().map((p) => p.code)])].slice(0, 100),
      campaigns,
      coupons: (store.db.coupons || []).filter((c) => c.active !== false).map((c) => ({ id: c.id, code: c.code })),
      places: Object.keys(PLACES),
      categories: categories(),
    });
  });
  const targetSets = () => ({ products: new Set(products().map((p) => p.id)), categories: new Set(categories().map((c) => c.id)) });
  app.post('/api/admin/marketing/links', guard, express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    const target = cleanTarget(b.target, targetSets());
    if (!target) throw new HttpError(400, 'badTarget');
    if (!PLACES[b.place]) throw new HttpError(400, 'badPlace');
    const campaign = cleanWord(b.campaign);
    if (!campaign) throw new HttpError(400, 'campaignNeeded');
    const partner = b.place === 'influencer' ? partners().find((p) => p.id === b.partner) : null;
    if (b.place === 'influencer' && !partner) throw new HttpError(400, 'partnerNeeded');
    const link = store.mutate((d) => {
      const m = d.marketing || (d.marketing = {});
      m.links = Array.isArray(m.links) ? m.links : [];
      const taken = new Set([...m.links.map((l) => l.code), ...(m.partners || []).map((p) => p.code)]);
      const l = { code: newCode(campaign, taken), target, place: b.place, campaign, ...(partner ? { partner: partner.id } : {}), createdAt: new Date().toISOString(), by: whoName(req) };
      m.links.push(l);
      return l;
    });
    res.locals.summary = { en: `Campaign link /go/${link.code} (${campaign})`, ar: `رابط حملة /go/${link.code} (${campaign})` };
    res.status(201).json(out(link, req));
  });
  app.delete('/api/admin/marketing/links/:code', guard, (req, res) => {
    const code = cleanCode(req.params.code);
    const found = store.mutate((d) => {
      const l = ((d.marketing || {}).links || []).find((x) => x.code === code && !x.off);
      if (l) { l.off = true; l.offAt = new Date().toISOString(); }
      return Boolean(l);
    });
    if (!found) throw new HttpError(404, 'linkNotFound');
    res.locals.summary = { en: `Stopped the campaign link /go/${code}`, ar: `وقّف رابط الحملة /go/${code}` };
    res.json({ ok: true });
  });
  app.get('/api/admin/marketing/links/:code/qr.png', guard, async (req, res) => {
    store.sync();
    const code = cleanCode(req.params.code);
    if (!code || (!links().some((l) => l.code === code) && !partners().some((p) => p.code === code))) throw new HttpError(404, 'linkNotFound');
    const sharp = require('sharp');
    const png = await sharp(Buffer.from(qr.svg(`${siteBase(req)}/go/${code}`, { scale: 24 }))).png().toBuffer();
    res.set('Content-Disposition', `attachment; filename="qr-${code}.png"`);
    res.type('image/png').send(png);
  });
  // Coupon results (stage 3, §8: "added to «الكوبونات» rows"): since the start, from paid orders only: how often each
  // coupon was used, the sales of those orders, the discount given. For everyone who sees «الكوبونات».
  app.get('/api/admin/marketing/coupons', guard, (req, res) => {
    store.sync();
    const results = {};
    for (const o of store.listOrders()) {
      if (!marketing.isPaid(o) || !o.coupon || !o.coupon.code) continue;
      const k = String(o.coupon.code).toUpperCase();
      const r = results[k] || (results[k] = { uses: 0, sales: 0, discount: 0 });
      r.uses += 1;
      r.sales = Math.round((r.sales + marketing.salesOf(o)) * 100) / 100;
      r.discount = Math.round((r.discount + (Number(o.discount) || 0)) * 100) / 100;
    }
    res.json({ results });
  });
  // Influencers: name, handle, their link's code and their coupon.
  app.post('/api/admin/marketing/partners', guard, express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    const name = cleanWord(b.name, 60);
    if (!name) throw new HttpError(400, 'nameNeeded');
    const handle = String(b.handle || '').trim().replace(/^@+/, '').replace(/[^\w.]/g, '').slice(0, 40);
    const coupon = b.coupon ? (store.db.coupons || []).find((c) => c.id === b.coupon) : null;
    if (b.coupon && !coupon) throw new HttpError(400, 'badCoupon');
    const p = store.mutate((d) => {
      const m = d.marketing || (d.marketing = {});
      m.partners = Array.isArray(m.partners) ? m.partners : [];
      const taken = new Set([...(m.links || []).map((l) => l.code), ...m.partners.map((x) => x.code)]);
      const wanted = cleanCode(b.code) || cleanCode(handle) || cleanCode(name);
      if (b.code && (!cleanCode(b.code) || taken.has(cleanCode(b.code)))) throw new HttpError(409, 'codeTaken');
      const rec = { id: crypto.randomBytes(6).toString('hex'), name, ...(handle ? { handle } : {}), code: newCode(wanted || 'p', taken), ...(coupon ? { coupon: coupon.id } : {}), active: true, createdAt: new Date().toISOString(), by: whoName(req) };
      m.partners.push(rec);
      // (Their own link: the home page, under their name as the campaign.)
      m.links = Array.isArray(m.links) ? m.links : [];
      m.links.push({ code: rec.code, target: { kind: 'home' }, place: 'influencer', campaign: rec.code, partner: rec.id, createdAt: rec.createdAt, by: rec.by, own: true });
      return rec;
    });
    res.locals.summary = { en: `New influencer ${name} (/go/${p.code})`, ar: `مؤثر جديد ${name} (/go/${p.code})` };
    res.status(201).json(p);
  });
  app.patch('/api/admin/marketing/partners/:id', guard, express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    const p = store.mutate((d) => {
      const rec = ((d.marketing || {}).partners || []).find((x) => x.id === req.params.id);
      if (!rec) return null;
      if ('active' in b) rec.active = b.active === true;
      if ('coupon' in b) {
        const c = b.coupon ? (d.coupons || []).find((x) => x.id === b.coupon) : null;
        if (b.coupon && !c) throw new HttpError(400, 'badCoupon');
        if (c) rec.coupon = c.id; else delete rec.coupon;
      }
      const own = (d.marketing.links || []).find((l) => l.own && l.partner === rec.id);
      if (own) own.off = rec.active === false;
      return rec;
    });
    if (!p) throw new HttpError(404, 'partnerNotFound');
    res.locals.summary = { en: `Influencer ${p.name} changed`, ar: `مؤثر ${p.name} اتعدّل` };
    res.json(p);
  });
}

module.exports = { mount, PLACES, cleanCode, newCode, cleanTarget, landing, partnerStats };
