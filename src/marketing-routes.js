'use strict';

/**
 * «التسويق» Marketing tab, stage 1 (Management's approved plan and pictures, 1 Dec 2026, issue #139;
 * docs/marketing/README.md). Mounted by src/app.js, before its static files and pages:
 *
 *   const marketing = require('./marketing-routes').mount(app, { store, dataDir, guard: requireAdmin, HttpError });
 *
 * The site (public/js/marketing-site.js):
 *   POST /api/m/hit                 one page view or step (sendBeacon) → 204 at once, never an error
 *   GET  /api/m/config              { ga4 } the Google Analytics ID while it is on (the consent message asks first)
 * The dashboard (src/roles.js: 'marketing.view'; the settings Management's alone):
 *   GET  /api/admin/marketing       ?from&to[&pfrom&pto]: visitors, sources, the path to purchase, sales per channel
 *   GET  /api/admin/marketing.csv   the sources table for Excel
 *   GET  /api/admin/marketing/settings, PUT (Management): { ga4, countPreview }
 *
 * What the mount gives src/app.js: cleanSource(body.source) for a new order's `source`; visitorKey(req) for a design
 * saved for the cart (stage 2); csp(policy) for a page's Content-Security-Policy (Google's hosts only while GA4 is on);
 * close() on shutdown.
 *
 * Counting (no cookies, nothing about a person kept): src/analytics-store.js. Not counted: crawlers and link previews,
 * a device where a team member signed in to the dashboard (the page says staff), and, while the private preview is on,
 * everyone (unless Management turns `countPreview` on).
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const accounting = require('./accounting');
const { GOVERNORATES } = require('./egypt');
const channels = require('./channels');
const marketing = require('./marketing');
const security = require('./security');
const { AnalyticsStore, cairoDay } = require('./analytics-store');

/** The site's pages that are counted (the path as the visitor sees it, without .html). */
const PAGES = new Set(['/', '/product', '/design', '/designs', '/editor', '/cart', '/account', '/order', '/photos', '/book', '/guarantee', '/privacy', '/rights', '/share', '/view', '/proof', '/404']);
const EVENTS = new Set(['view', 'cart', 'checkout', 'search', 'wa']);
/** The campaign words and click ids read from a landing page (anything else in its address is never sent or kept). */
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid'];
const GA4_RE = /^G-[A-Z0-9]{4,16}$/;
/** Beacons kept from one address: a minute and a Cairo day (a flood from one address never crowds out the others). */
const PER_IP_MINUTE = 120;
const PER_IP_DAY = 3000;

/** Counts beacons per address, in memory (each copy of the app its own): true while the address is under its limits. */
function ipLimiter(now = () => Date.now()) {
  let day = '';
  const seen = new Map(); // ip → { day, min, minAt }
  return (ip) => {
    const t = now();
    const d = cairoDay(t);
    if (d !== day || seen.size > 100000) { seen.clear(); day = d; }
    const k = String(ip || '');
    const r = seen.get(k) || { day: 0, min: 0, minAt: t };
    if (t - r.minAt >= 60e3) { r.min = 0; r.minAt = t; }
    seen.set(k, r);
    // (Only beacons taken count: a refused one uses up nothing.)
    if (r.day >= PER_IP_DAY || r.min >= PER_IP_MINUTE) return false;
    r.day += 1;
    r.min += 1;
    return true;
  };
}

/** A page's path as counted: '/product', '/' … or null when it isn't one of the site's pages. */
function pageOf(p) {
  if (typeof p !== 'string') return null;
  let s = p.split(/[?#]/)[0].toLowerCase().replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  if (s === '/index') s = '/';
  return PAGES.has(s) ? s : null;
}
/**
 * What a visitor searched for, as it is kept: lower case, letters and digits only, 40 characters at most. Never kept
 * when it looks like a person's details (an @, or five digits or more: a phone, an order number). (Stage 2.)
 */
function searchWords(v) {
  if (typeof v !== 'string') return '';
  const s = v.normalize('NFKC').toLowerCase().replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
  if (/@/.test(s) || /\d{5,}/.test(s.replace(/[\s+-]/g, ''))) return '';
  return s.replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
}
/** A product's, design's or category's id as the site's addresses carry it. */
const idOf = (v) => (typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(v) ? v : '');

/** The landing page's campaign words: only the known ones, short. */
function paramsOf(q) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) return {};
  const out = {};
  for (const k of PARAMS) if (typeof q[k] === 'string' && q[k]) out[k] = q[k].slice(0, 120);
  return out;
}

/**
 * deps: { store, dataDir, guard (the dashboard's gate: sets req.adminWho), HttpError, analytics? (an AnalyticsStore;
 * made here in DATA_DIR/analytics), ownHost? }.
 */
function mount(app, { store, dataDir, guard, HttpError, analytics = null, ownHost = '', customer = null }) {
  const A = analytics || new AnalyticsStore({ dir: path.join(dataDir, 'analytics') });
  const settings = () => {
    const m = (store.db && store.db.marketing) || {};
    // (The «كلّمنا واتساب» button: on unless Management turned it off, and only with the site's number, SHOP_WHATSAPP.)
    return { ga4: GA4_RE.test(m.ga4 || '') ? m.ga4 : null, countPreview: m.countPreview === true, wa: m.wa !== false };
  };
  /** The site's WhatsApp number (Hostinger's SHOP_WHATSAPP), digits only, or ''. */
  const waNumber = () => String(process.env.SHOP_WHATSAPP || '').replace(/[^\d]/g, '');
  const previewOn = () => Boolean(store.db && store.db.preview && store.db.preview.on);
  const dayOf = (iso) => cairoDay(Date.parse(iso) || 0);
  const underLimit = ipLimiter();
  const closer = setInterval(() => {
    try { A.closeDays(); } catch (e) { console.warn('[analytics] closing days', e.message); }
    try { store.sync(); keepCartDays(); } catch (e) { console.warn('[analytics] keeping carts', e.message); }
  }, 10 * 60e3);
  if (closer.unref) closer.unref();

  // ---------- The site's beacon ----------
  const readBody = express.text({ type: () => true, limit: '2kb' });
  app.post('/api/m/hit', (req, res, next) => readBody(req, res, (err) => {
    // (Always 204 and at once: the beacon never slows a page or shows an error.)
    res.status(204).end();
    if (err) return;
    try {
      store.sync();
      const ua = String(req.get('user-agent') || '');
      if (channels.isBot(ua)) return;
      if (!underLimit(req.ip)) return;
      if (previewOn() && !settings().countPreview) return;
      let b = req.body;
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { return; } }
      if (!b || typeof b !== 'object' || b.staff) return;
      const ev = EVENTS.has(b.ev) ? b.ev : 'view';
      const p = pageOf(b.p);
      if (!p) return;
      const hit = { k: A.keyOf(req.ip, ua), e: ev, p };
      if (ev === 'search') {
        const s = searchWords(b.s);
        if (!s) return;
        hit.s = s;
        hit.n = Math.max(0, Math.min(9999, Math.floor(Number(b.n) || 0)));
      }
      if (ev === 'view') {
        const id = idOf(b.i);
        if (id && (p === '/product' || p === '/designs' || p === '/design')) hit.i = id;
        const c = channels.classify({ params: paramsOf(b.q), referrer: typeof b.r === 'string' ? b.r : '', ua, ownHost: ownHost || req.hostname });
        if (c) {
          hit.c = c.channel;
          if (c.campaign) hit.m = c.campaign;
          if (c.partner) hit.r = c.partner;
          if (c.paid) hit.$ = 1;
        }
        hit.d = channels.deviceOf(ua, b.w);
        const cc = String(req.get('cf-ipcountry') || '').toUpperCase();
        hit.g = /^[A-Z]{2}$/.test(cc) && cc !== 'XX' && cc !== 'T1' ? cc : 'XX';
      }
      A.record(hit);
    } catch (e) {
      console.warn('[analytics] hit', e.message);
    }
  }));
  app.get('/api/m/config', (req, res) => {
    store.sync();
    res.set('Cache-Control', 'no-cache');
    const s = settings();
    res.json({ ga4: s.ga4, wa: s.wa && waNumber() ? waNumber() : null });
  });

  // ---------- The dashboard ----------
  const periodOf = (req) => {
    const from = marketing.validDay(req.query.from);
    const to = marketing.validDay(req.query.to);
    return from && to && from > to ? { from: to, to: from } : { from, to };
  };
  const seesCosts = (req) => Boolean(req.adminWho && req.adminWho.perms && req.adminWho.perms.has && req.adminWho.perms.has('accounts.view'));
  const viewOf = (from, to, more = false) => {
    const t = A.totals(from, to);
    const orders = store.listOrders();
    const v = marketing.overview(t, marketing.ordersSums({ orders, accounts: store.db.customers || [], from, to, dayOf, seenKeys: t.keys || {}, designs: store.db.designs || {} }));
    // (Stage 2: products opened a lot but rarely bought; searches that found nothing.)
    return more ? { ...v, views: marketing.viewsVsSales({ views: t.products, orders, from, to, dayOf }), noResults: marketing.noResults(t.searches) } : v;
  };

  // ---------- Stage 2: carts and customers ----------
  const snapDir = A.dir;
  /** Per-day cart totals kept before the 30-day clean-up removes old unordered designs: { day: totals }. */
  function cartSnapshots() {
    const out = {};
    let names = [];
    try { names = fs.readdirSync(snapDir); } catch (e) { return out; }
    for (const f of names) {
      const m = /^carts-(\d{4}-\d{2}-\d{2})\.json$/.exec(f);
      if (!m) continue;
      try { out[m[1]] = JSON.parse(fs.readFileSync(path.join(snapDir, f), 'utf8')); } catch (e) { /* half written: next time */ }
    }
    return out;
  }
  /** Days 8 to 29 days ago without kept totals: kept now (their carts are settled; their designs still there). */
  function keepCartDays() {
    const have = cartSnapshots();
    for (let i = 8; i <= 29; i++) {
      const day = cairoDay(Date.now() - i * 864e5);
      if (have[day]) continue;
      const file = path.join(snapDir, `carts-${day}.json`);
      const tmp = `${file}.${process.pid}.tmp`;
      try { fs.writeFileSync(tmp, JSON.stringify(marketing.cartsOfDay(store.db.designs || {}, day, dayOf))); fs.renameSync(tmp, file); } catch (e) { /* next time */ }
    }
  }
  /** Signed-in customers' carts (accounts/<id>/cart.json), with who they are. */
  function accountCarts() {
    const out = [];
    for (const c of store.db.customers || []) {
      if (!c || !c.id) continue;
      let cart = null;
      try { cart = JSON.parse(fs.readFileSync(path.join(dataDir, 'accounts', c.id, 'cart.json'), 'utf8')); } catch (e) { continue; }
      if (cart && Array.isArray(cart.items) && cart.items.length) out.push({ customer: { id: c.id, name: c.name || '', phone: c.phone || '' }, items: cart.items });
    }
    return out;
  }
  /** The Accounts report's profit per order (Management only): orderId → profit. */
  function profits() {
    const db = store.db;
    const r = accounting.report({ orders: store.listOrders(), costs: db.costs, expenses: db.expenses, settings: db.accountSettings, jobCharges: db.jobCharges, stockMoves: db.stockMoves, stockLots: db.stockLots, materials: db.materials, recipes: db.recipes, cashMoves: db.cashMoves, from: null, to: null });
    const m = new Map((r.orders || []).map((o) => [o.id, o.profit]));
    return (id) => m.get(id) || 0;
  }
  function customersView(req) {
    store.sync();
    const { from, to } = periodOf(req);
    const who = req.adminWho || { perms: new Set() };
    // (Mobiles: Management's. The «التسويق» role sees a customer's mobile only once they agreed to messages: stage 4.)
    const seesPhones = who.role === 'owner';
    // (A customer's value in profit: for those who see the books, never the «التسويق» role. Decision 4.)
    const seesProfit = who.perms && who.perms.has && who.perms.has('accounts.view');
    const orders = store.listOrders();
    const carts = marketing.cartsSums({ designs: store.db.designs || {}, accountCarts: accountCarts(), snapshots: cartSnapshots(), from, to, dayOf });
    const customers = marketing.customersSums({ orders, accounts: store.db.customers || [], from, to, dayOf, today: A.today(), profitOf: seesProfit ? profits() : null });
    const govs = new Map(GOVERNORATES.map((g) => [g.id, g.name]));
    for (const g of customers.governorates) if (govs.has(g.id)) g.name = govs.get(g.id);
    // (Stage 4: each signed-in cart's «الرسائل» column, and «رجعوا واشتروا بعد التذكير». The «التسويق» role sees the
    // mobiles of customers who agreed to messages only.)
    msgs.decorateCarts(carts.list, req);
    carts.afterReminder = msgs.reminderResults(from, to);
    if (!seesPhones) {
      const agreed = msgs.agreedPhones();
      for (const r of carts.list) if (r.consent !== 'on') delete r.phone;
      for (const r of customers.top) if (!r.phone || !agreed.has(r.phone)) delete r.phone;
    }
    return { from, to, today: A.today(), carts, customers };
  }
  app.get('/api/admin/marketing/customers', guard, (req, res) => {
    res.json(customersView(req));
  });
  app.get('/api/admin/marketing', guard, (req, res) => {
    const { from, to } = periodOf(req);
    const pfrom = marketing.validDay(req.query.pfrom);
    const pto = marketing.validDay(req.query.pto);
    const view = viewOf(from, to, true);
    const prevView = pfrom && pto ? viewOf(pfrom, pto) : null;
    const prev = prevView ? { from: pfrom, to: pto, totals: prevView.totals } : null;
    // (Stage 3: ad spend, the cost of a new customer and the return on ads, from Finance's «إعلانات» expenses: a cost,
    // so for those who see the books only, never the «التسويق» role. Decision 4.)
    if (seesCosts(req)) {
      const sp = marketing.spendSums({ expenses: store.db.expenses || [], from, to, view });
      Object.assign(view.totals, { spend: sp.total, cac: sp.cac, roas: sp.roas });
      if (prev) { const pp = marketing.spendSums({ expenses: store.db.expenses || [], from: pfrom, to: pto, view: prevView }); Object.assign(prev.totals, { spend: pp.total, cac: pp.cac, roas: pp.roas }); }
    }
    const s = settings();
    res.json({
      from, to, today: A.today(), since: A.firstDay(), ...view,
      ...(prev ? { previous: prev } : {}),
      tools: { ga4: Boolean(s.ga4) },
      preview: previewOn() && !s.countPreview,
    });
  });
  app.get('/api/admin/marketing.csv', guard, (req, res) => {
    const { from, to } = periodOf(req);
    const lang = req.query.lang === 'en' ? 'en' : 'ar';
    res.set('Content-Disposition', `attachment; filename="marketing-${from || 'start'}-to-${to || 'today'}.csv"`);
    if (req.query.part === 'customers') {
      const v = customersView(req);
      res.set('Content-Disposition', `attachment; filename="customers-${from || 'start'}-to-${to || 'today'}.csv"`);
      const govs = new Map(GOVERNORATES.map((g) => [g.id, g.name]));
      return res.type('text/csv; charset=utf-8').send(marketing.customersCsv(v, lang, (id, l) => (govs.get(id) || {})[l] || id));
    }
    if (req.query.part === 'campaigns') {
      res.set('Content-Disposition', `attachment; filename="campaigns-${from || 'start'}-to-${to || 'today'}.csv"`);
      return res.type('text/csv; charset=utf-8').send(marketing.campaignsCsv(viewOf(from, to), lang));
    }
    return res.type('text/csv; charset=utf-8').send(marketing.channelsCsv(viewOf(from, to), lang));
  });
  const settingsOut = () => {
    const s = settings();
    const m = (store.db && store.db.marketing) || {};
    return { ga4: m.ga4 || '', ga4On: Boolean(s.ga4), countPreview: s.countPreview, wa: s.wa, waNumber: Boolean(waNumber()), ...msgs.settingsOut() };
  };
  app.get('/api/admin/marketing/settings', guard, (req, res) => {
    store.sync();
    res.json(settingsOut());
  });
  app.put('/api/admin/marketing/settings', guard, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    const next = {};
    if ('ga4' in b) {
      const id = String(b.ga4 == null ? '' : b.ga4).trim().toUpperCase();
      if (id && !GA4_RE.test(id)) throw new HttpError(400, 'badGa4');
      next.ga4 = id;
    }
    if ('countPreview' in b) next.countPreview = b.countPreview === true;
    if ('wa' in b) next.wa = b.wa === true;
    // (Stage 4: the direct-marketing licence number from the Personal Data Protection Center (no messages without it),
    // and the cart reminder's two switches.)
    if ('licence' in b) {
      const l = String(b.licence == null ? '' : b.licence).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '').trim();
      if (l.length > 60) throw new HttpError(400, 'mkBadLicence');
      next.licence = l;
    }
    if ('cartEmail' in b) next.cartEmail = b.cartEmail === true;
    if ('cartWa' in b) next.cartWa = b.cartWa === true;
    store.mutate((db) => { db.marketing = { ...(db.marketing || {}), ...next }; });
    const said = [];
    if ('ga4' in next) said.push(next.ga4 ? ['Google Analytics on', 'جوجل أناليتكس شغّال'] : ['Google Analytics off', 'جوجل أناليتكس مقفول']);
    if ('wa' in next) said.push(next.wa ? ['WhatsApp button on', 'زرار الواتساب شغّال'] : ['WhatsApp button off', 'زرار الواتساب مقفول']);
    if ('licence' in next) said.push(next.licence ? ['marketing licence number saved', 'رقم ترخيص التسويق اتسجّل'] : ['marketing licence number removed', 'رقم ترخيص التسويق اتشال']);
    if ('cartEmail' in next) said.push(next.cartEmail ? ['cart reminder email on', 'إيميل تذكير السلة شغّال'] : ['cart reminder email off', 'إيميل تذكير السلة مقفول']);
    if ('cartWa' in next) said.push(next.cartWa ? ['cart WhatsApp button on', 'زرار واتساب السلة شغّال'] : ['cart WhatsApp button off', 'زرار واتساب السلة مقفول']);
    if ('countPreview' in next) said.push(next.countPreview ? ['preview visits counted', 'زيارات المعاينة بتتعد'] : ['preview visits not counted', 'زيارات المعاينة مش بتتعد']);
    res.locals.summary = { en: `Marketing tools: ${said.map((x) => x[0]).join(', ') || 'no change'}`, ar: `أدوات التسويق: ${said.map((x) => x[1]).join('، ') || 'من غير تغيير'}` };
    res.json(settingsOut());
  });

  // ---------- Stage 4: messages (src/marketing-messages.js) ----------
  const siteBase = (req) => String(process.env.SITE_URL || '').replace(/\/+$/, '') || `${req.protocol}://${req.get('host')}`;
  const msgs = require('./marketing-messages').mount(app, { store, dataDir, guard, HttpError, customer, siteBase });

  // ---------- Stage 5: occasions (src/marketing-occasions.js) ----------
  const visibleProducts = () => { const P = require('./products').PRODUCTS; const cat = require('./catalog'); return P.filter((p) => cat.visible(p)).map((p) => ({ id: p.id, name: p.name })); };
  require('./marketing-occasions').mount(app, { store, guard, HttpError, products: visibleProducts, categories: () => require('./library').CATEGORIES });

  // ---------- Stage 3: campaign links (/go/<code>), their QR codes, influencers (src/marketing-links.js) ----------
  require('./marketing-links').mount(app, {
    store, guard, HttpError, marketing, dayOf, seesCosts,
    totals: (f, t) => A.totals(f, t),
    products: () => { const P = require('./products').PRODUCTS; const cat = require('./catalog'); return P.filter((p) => cat.visible(p)).map((p) => ({ id: p.id, name: p.name })); },
    categories: () => require('./library').CATEGORIES.map((c) => ({ id: c.id, name: c.name })),
    // (The site's own address: SITE_URL when Hostinger sets it, else the address the dashboard was opened on.)
    siteBase: (req) => String(process.env.SITE_URL || '').replace(/\/+$/, '') || `${req.protocol}://${req.get('host')}`,
  });

  return {
    analytics: A,
    /** A new order's source, from what the order form sent (body.source), or null. */
    cleanSource: channels.cleanSource,
    /** Stage 3: an expense's two fields for type «إعلانات» ({ channel, campaign } or {}), for POST /api/admin/expenses. */
    adFields: marketing.adFields,
    /** Today's anonymous key of the visitor making this request (a design saved for the cart carries it: stage 2). */
    visitorKey: (req) => A.keyOf(req.ip, String(req.get('user-agent') || '')),
    /** Tests: keep the carts of days 8–29 days ago now. */
    keepCartDays: () => keepCartDays(),
    /** A page's Content-Security-Policy with the outside tools that are on (none while they're all off). */
    csp: (policy) => security.withTools(policy, { ga4: Boolean(settings().ga4) }),
    /** Stage 4, POST /api/orders once the order is made: the «ابعتولي عروض وأخبار» box at checkout, when ticked. */
    consentAtOrder: msgs.consentAtOrder,
    /** Stage 4, POST /api/account/signup once the account is made: the same box on the sign-up form. */
    consentAtSignup: msgs.consentAtSignup,
    /** Stage 4, POST /api/account/delete once the account is gone: no more messages; its contact details dropped. */
    forgetCustomer: msgs.forgetCustomer,
    /** Stage 4: who is signed in on the site (src/app.js currentCustomer), for the account page's switch. */
    useCustomer: msgs.useCustomer,
    /** Tests: send the next offer email / the cart reminders due now. */
    messages: msgs,
    close: () => { clearInterval(closer); msgs.close(); A.close(); },
  };
}

module.exports = { mount, pageOf, paramsOf, searchWords, ipLimiter, PAGES, PER_IP_MINUTE, PER_IP_DAY };
