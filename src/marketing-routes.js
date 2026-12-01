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
const path = require('path');
const channels = require('./channels');
const marketing = require('./marketing');
const security = require('./security');
const { AnalyticsStore, cairoDay } = require('./analytics-store');

/** The site's pages that are counted (the path as the visitor sees it, without .html). */
const PAGES = new Set(['/', '/product', '/design', '/designs', '/editor', '/cart', '/account', '/order', '/photos', '/book', '/guarantee', '/privacy', '/rights', '/share', '/view', '/proof', '/404']);
const EVENTS = new Set(['view', 'cart', 'checkout']);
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
function mount(app, { store, dataDir, guard, HttpError, analytics = null, ownHost = '' }) {
  const A = analytics || new AnalyticsStore({ dir: path.join(dataDir, 'analytics') });
  const settings = () => {
    const m = (store.db && store.db.marketing) || {};
    return { ga4: GA4_RE.test(m.ga4 || '') ? m.ga4 : null, countPreview: m.countPreview === true };
  };
  const previewOn = () => Boolean(store.db && store.db.preview && store.db.preview.on);
  const dayOf = (iso) => cairoDay(Date.parse(iso) || 0);
  const underLimit = ipLimiter();
  const closer = setInterval(() => { try { A.closeDays(); } catch (e) { console.warn('[analytics] closing days', e.message); } }, 10 * 60e3);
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
    res.json({ ga4: s.ga4 });
  });

  // ---------- The dashboard ----------
  const periodOf = (req) => {
    const from = marketing.validDay(req.query.from);
    const to = marketing.validDay(req.query.to);
    return from && to && from > to ? { from: to, to: from } : { from, to };
  };
  const viewOf = (from, to) => marketing.overview(A.totals(from, to), marketing.ordersSums({ orders: store.listOrders(), accounts: store.db.customers || [], from, to, dayOf }));
  app.get('/api/admin/marketing', guard, (req, res) => {
    const { from, to } = periodOf(req);
    const pfrom = marketing.validDay(req.query.pfrom);
    const pto = marketing.validDay(req.query.pto);
    const view = viewOf(from, to);
    const prev = pfrom && pto ? { from: pfrom, to: pto, totals: viewOf(pfrom, pto).totals } : null;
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
    res.type('text/csv; charset=utf-8').send(marketing.channelsCsv(viewOf(from, to), lang));
  });
  app.get('/api/admin/marketing/settings', guard, (req, res) => {
    store.sync();
    const s = settings();
    const m = (store.db && store.db.marketing) || {};
    res.json({ ga4: m.ga4 || '', ga4On: Boolean(s.ga4), countPreview: s.countPreview });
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
    store.mutate((db) => { db.marketing = { ...(db.marketing || {}), ...next }; });
    res.locals.summary = { en: `Marketing tools: Google Analytics ${next.ga4 ? 'on' : next.ga4 === '' ? 'off' : 'unchanged'}`, ar: `أدوات التسويق: جوجل أناليتكس ${next.ga4 ? 'شغّال' : next.ga4 === '' ? 'مقفول' : 'زي ما هو'}` };
    const s = settings();
    res.json({ ga4: (store.db.marketing || {}).ga4 || '', ga4On: Boolean(s.ga4), countPreview: s.countPreview });
  });

  return {
    analytics: A,
    /** A new order's source, from what the order form sent (body.source), or null. */
    cleanSource: channels.cleanSource,
    /** Today's anonymous key of the visitor making this request (a design saved for the cart carries it: stage 2). */
    visitorKey: (req) => A.keyOf(req.ip, String(req.get('user-agent') || '')),
    /** A page's Content-Security-Policy with the outside tools that are on (none while they're all off). */
    csp: (policy) => security.withTools(policy, { ga4: Boolean(settings().ga4) }),
    close: () => { clearInterval(closer); A.close(); },
  };
}

module.exports = { mount, pageOf, paramsOf, ipLimiter, PAGES, PER_IP_MINUTE, PER_IP_DAY };
