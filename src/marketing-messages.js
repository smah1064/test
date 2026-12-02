'use strict';

/**
 * «التسويق» stage 4: messages (docs/marketing/README.md §9; pictures m4, m9, m3's «الرسائل» column, m7's licence card;
 * Management's decision 5 on issue #139: the owner holds the direct-marketing licence, "Do it.").
 *
 *  - Consent: an unticked «ابعتولي عروض وأخبار على واتساب والإيميل» box at checkout (m9) and at sign-up; the account
 *    page turns it on or off. Every choice is kept (db.mkConsent): on or off, when, where, the exact words shown and
 *    their language. Nothing is ever sent to a customer who didn't tick it, and the last choice wins.
 *  - Stopping: every message ends with «إبداع · لو مش عايز رسايل تانية ابعت «وقف» أو اضغط هنا.»; «اضغط هنا» is a
 *    signed link (/stop?t=…) honoured at once; a WhatsApp «وقف» reply is marked by the team.
 *  - Cart reminder: one email, 24 hours after a signed-in customer who agreed left their cart; one per cart, and not
 *    more than one in 7 days. The team also gets a «واتساب» button with the text ready (sent from the shop's phone).
 *  - Offers: who (all who agreed, bought before, no order in 90 days, a governorate) and how (email, sent here one at
 *    a time at a gentle pace and at most EMAILS_PER_DAY a day; WhatsApp, a list the team sends one by one). "Send to
 *    myself" first.
 *  - Without the licence number (typed by Management in «الأدوات») nothing is sent.
 *
 * Kept: the consent record in the shop's data (db.mkConsent; a legal record, backed up); what was sent in
 * analytics/messages-YYYY-MM.jsonl ({ id, at, kind: offer|cart|test, via: email|wa, key, offer?, cart? }, and
 * { open: id, at } when an email was opened). A person is the account, else the account whose confirmed mobile it is,
 * else the mobile (as src/marketing.js customerOf, so orders and messages meet).
 */
const crypto = require('crypto');
const express = require('express');
const fs = require('fs');
const path = require('path');
const notify = require('./notify');
const marketing = require('./marketing');
const { normalizeEgyptMobile, GOVERNORATES } = require('./egypt');
const { cairoDay } = require('./analytics-store');

const DAY_MS = 864e5;
/** Emails a day from «التسويق» (offers and cart reminders together): Brevo's free plan sends 300 a day, and the
 * order emails need the rest. What is left goes the next day. */
const EMAILS_PER_DAY = 250;
/** One offer email every PACE_MS (a gentle rate). */
const PACE_MS = 3000;
/** A cart is reminded 24 hours after it was left, and not once it is 3 days old (a cart from before reminders began). */
const CART_AFTER = DAY_MS;
const CART_UNTIL = 3 * DAY_MS;
const CART_GAP = 7 * DAY_MS;
/** An order "after a message": paid within 7 days after a message to the same person. */
const AFTER_MS = 7 * DAY_MS;
const TEXT_MAX = 1000;
const WHERE = new Set(['checkout', 'signup', 'account', 'link', 'wa', 'deleted']);
const AUDIENCES = new Set(['all', 'bought', 'idle90', 'gov']);

/** The box's words, exactly as the customer saw them (kept with each choice). */
const CONSENT_TEXT = {
  ar: 'ابعتولي عروض وأخبار على واتساب والإيميل. اختياري. تقدر توقفها في أي وقت بكلمة «وقف».',
  en: 'Send me offers and news on WhatsApp and email. Optional. You can stop them any time by sending “STOP”.',
};
/** The line under every message («اضغط هنا» is the stop link). */
const STOP = {
  ar: { lead: 'إبداع · لو مش عايز رسايل تانية ابعت «وقف» أو ', link: 'اضغط هنا', end: '.' },
  en: { lead: 'Ebda3 · Don’t want more messages? Reply “STOP” or ', link: 'click here', end: '.' },
};
const CART = {
  ar: { subject: 'تصميمك لسه في السلة', hi: (n) => `أهلًا${n ? ` ${n}` : ''} 👋`, body: (items, url) => `لسه في سلتك: ${items}. تصميمك محفوظ، تقدر تكمّل من هنا: ${url}`, sep: '، ' },
  en: { subject: 'Your design is still in your cart', hi: (n) => `Hi${n ? ` ${n}` : ''} 👋`, body: (items, url) => `Still in your cart: ${items}. Your design is saved; finish here: ${url}`, sep: ', ' },
};
const STOPPED = {
  ar: { title: 'وقفنا الرسايل', text: 'تمام، مش هنبعتلك عروض ولا أخبار تاني. رسايل طلباتك (الدفع والشحن) هتوصلك عادي.', home: 'الرجوع للموقع', badTitle: 'الرابط ده مش شغال', bad: 'الرابط ده مش شغال. لو عايز توقف الرسايل ابعتلنا «وقف» على واتساب.' },
  en: { title: 'Messages stopped', text: 'Done: we won’t send you offers or news again. Messages about your orders (payment and delivery) still reach you.', home: 'Back to the site', badTitle: 'This link doesn’t work', bad: 'This link doesn’t work. To stop messages, send us “STOP” on WhatsApp.' },
};
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

const lang2 = (l) => (l === 'en' ? 'en' : 'ar');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = (v, lang) => (v && typeof v === 'object' ? v[lang] || v.ar || v.en || '' : String(v || ''));
/** A message the team typed: no invisible direction marks or control characters, 1,000 characters at most. */
function cleanText(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f​‎‏‪-‮⁠-⁩﻿]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, TEXT_MAX);
}
/** An Egyptian mobile as WhatsApp wants it: 2010… (or '' when it isn't one). */
function waPhone(phone) {
  const p = normalizeEgyptMobile(String(phone || ''));
  return p ? `20${p.slice(1)}` : '';
}
/** The stop line as text (WhatsApp, plain email): «… أو اضغط هنا: https://…». */
function stopText(lang, url) {
  const s = STOP[lang2(lang)];
  return url ? `${s.lead}${s.link}: ${url}` : `${s.lead.replace(/ (أو|or) $/, '')}${s.end}`;
}
/** Web addresses in the team's text become links in the email (with https:// when typed without it). */
function linkify(escaped) {
  return escaped.replace(/(^|[\s(])((?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\/[^\s<]*)/gi, (m, pre, u) => `${pre}<a href="${/^https?:/i.test(u) ? u : `https://${u}`}" style="color:#ca3d1a">${u}</a>`);
}
/** One message as an email: { subject, html, text }. */
function emailOf({ lang, subject, body, stopUrl, openUrl }) {
  const l = lang2(lang);
  const s = STOP[l];
  const dir = l === 'ar' ? 'rtl' : 'ltr';
  const paras = body.split(/\n{2,}/).map((p) => `<p style="margin:0 0 12px;line-height:1.7">${linkify(esc(p)).replace(/\n/g, '<br>')}</p>`).join('');
  const html = `<!doctype html><html lang="${l}" dir="${dir}"><body style="margin:0;background:#f4f5f7;font-family:Tahoma,Arial,sans-serif;color:#16181d">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <div style="font-weight:800;font-size:18px;margin-bottom:16px">${l === 'ar' ? 'إبداع' : 'ebda3'}</div>
    <div style="background:#fff;border-radius:14px;padding:20px;direction:${dir};text-align:${l === 'ar' ? 'right' : 'left'}">${paras}</div>
    <p style="font-size:12px;color:#667085;margin:14px 4px;direction:${dir};text-align:${l === 'ar' ? 'right' : 'left'}">${esc(s.lead)}<a href="${esc(stopUrl)}" style="color:#667085">${esc(s.link)}</a>${esc(s.end)}</p>
    ${openUrl ? `<img src="${esc(openUrl)}" width="1" height="1" alt="" style="display:block;border:0">` : ''}
  </div></body></html>`;
  return { subject, html, text: `${body}\n\n${stopText(l, stopUrl)}` };
}

/** The «تذكير السلة» text for a customer ({ name, items: [names] }), in their language, without the stop line. */
function cartText(lang, name, items, url) {
  const c = CART[lang2(lang)];
  const counts = new Map();
  for (const it of items) counts.set(it, (counts.get(it) || 0) + 1);
  const list = [...counts.entries()].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(c.sep);
  return `${c.hi(String(name || '').split(' ')[0])} ${c.body(list, url)}`;
}

/**
 * Everyone who ever chose, with their last choice: Map key → { key, on, at, where, lang, name, phone, email,
 * customerId }. An account's own details (name, mobile, email as they are now) win over what was typed with the choice.
 */
function peopleOf(rows, accounts) {
  const phones = marketing.confirmedPhones(accounts);
  const byId = new Map((accounts || []).filter((a) => a && a.id).map((a) => [a.id, a]));
  const keyOf = (r) => marketing.customerOf({ id: r.id, customerId: r.customerId, customer: { phone: r.phone || '' } }, phones);
  const out = new Map();
  const sorted = (rows || []).slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));
  for (const r of sorted) {
    const k = keyOf(r);
    if (k.startsWith('o:')) continue;
    const p = out.get(k) || { key: k, name: '', phone: '', email: '', lang: 'ar' };
    Object.assign(p, { on: r.on === true, at: r.at, where: r.where });
    if (r.lang) p.lang = lang2(r.lang);
    if (r.name) p.name = r.name;
    if (r.phone) p.phone = r.phone;
    if (r.email) p.email = r.email;
    out.set(k, p);
  }
  for (const p of out.values()) {
    if (!p.key.startsWith('a:')) continue;
    const a = byId.get(p.key.slice(2));
    if (!a) continue;
    p.customerId = a.id;
    p.name = a.name || p.name;
    p.phone = a.phone || '';
    p.email = a.email || '';
  }
  return { people: out, keyOf, phones };
}

/**
 * Who an offer goes to (people who agreed, and can be reached by phone or email): all; bought before (a paid order);
 * no paid order in the last 90 days (never ordered included); a governorate (the account's address, else the last
 * order's). `orders`: all orders. Returns { all, bought, idle90, govs: Map gov → n, pick(kind, gov) → [keys] }.
 */
function audienceOf(people, orders, accounts, now = Date.now()) {
  const phones = marketing.confirmedPhones(accounts);
  const byId = new Map((accounts || []).filter((a) => a && a.id).map((a) => [a.id, a]));
  const buys = new Map();
  for (const o of orders || []) {
    const k = marketing.customerOf(o, phones);
    const b = buys.get(k) || { paid: 0, last: 0, gov: '', govAt: '' };
    if (marketing.isPaid(o)) {
      b.paid += 1;
      b.last = Math.max(b.last, Date.parse((o.payment && o.payment.paidAt) || o.createdAt) || 0);
    }
    if (o.customer && o.customer.governorate && String(o.createdAt) >= b.govAt) { b.gov = o.customer.governorate; b.govAt = String(o.createdAt); }
    buys.set(k, b);
  }
  const list = [...people.values()].filter((p) => p.on && (p.email || waPhone(p.phone)));
  const govOf = (p) => {
    const a = p.customerId && byId.get(p.customerId);
    return (a && a.address && a.address.governorate) || (buys.get(p.key) || {}).gov || '';
  };
  const test = {
    all: () => true,
    bought: (p) => (buys.get(p.key) || {}).paid > 0,
    idle90: (p) => now - ((buys.get(p.key) || {}).last || 0) > 90 * DAY_MS,
  };
  const govs = new Map();
  for (const p of list) { const g = govOf(p); if (g) govs.set(g, (govs.get(g) || 0) + 1); }
  const pick = (kind, gov) => list.filter((p) => (kind === 'gov' ? Boolean(gov) && govOf(p) === gov : (test[kind] || test.all)(p))).map((p) => p.key);
  return { all: list.length, bought: list.filter(test.bought).length, idle90: list.filter(test.idle90).length, govs, pick };
}

/** The message log, a file a month (Cairo time), read again only when it grew. */
class MessageLog {
  constructor(dir) {
    this.dir = dir;
    this.cache = new Map(); // file → { size, rows }
  }
  file(ym) { return path.join(this.dir, `messages-${ym}.jsonl`); }
  append(rec) {
    fs.mkdirSync(this.dir, { recursive: true });
    fs.appendFileSync(this.file(cairoDay(Date.parse(rec.at) || Date.now()).slice(0, 7)), `${JSON.stringify(rec)}\n`);
  }
  month(ym) {
    const f = this.file(ym);
    let size = -1;
    try { size = fs.statSync(f).size; } catch (e) { return []; }
    const c = this.cache.get(f);
    if (c && c.size === size) return c.rows;
    const rows = [];
    for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { rows.push(JSON.parse(l)); } catch (e) { /* a torn line */ } }
    this.cache.set(f, { size, rows });
    return rows;
  }
  /** The months from `fromDay`'s to `toDay`'s (YYYY-MM-DD), oldest first. */
  between(fromDay, toDay) {
    const out = [];
    let [y, m] = fromDay.slice(0, 7).split('-').map(Number);
    const end = toDay.slice(0, 7);
    for (let i = 0; i < 240; i++) {
      const ym = `${y}-${String(m).padStart(2, '0')}`;
      out.push(...this.month(ym));
      if (ym >= end) break;
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
    return out;
  }
  /** Messages sent (not opens) since `ms` ago, with their opens marked. */
  recent(now, ms) {
    const rows = this.between(cairoDay(now - ms), cairoDay(now));
    const opened = new Set(rows.filter((r) => r.open).map((r) => r.open));
    return rows.filter((r) => r.id && !r.open).map((r) => (opened.has(r.id) ? { ...r, opened: true } : r));
  }
}

/** Paid orders after a message to the same person (within 7 days): { orders, sales }. `msgs`: the messages to count. */
function ordersAfter(orders, msgs, phones, inPeriod) {
  const by = new Map();
  for (const m of msgs) { const l = by.get(m.key) || []; l.push(Date.parse(m.at) || 0); by.set(m.key, l); }
  let n = 0;
  let sales = 0;
  for (const o of orders || []) {
    if (!marketing.isPaid(o)) continue;
    const paidAt = Date.parse((o.payment && o.payment.paidAt) || o.createdAt) || 0;
    if (!inPeriod(paidAt)) continue;
    const times = by.get(marketing.customerOf(o, phones));
    if (!times || !times.some((t) => t <= paidAt && paidAt - t <= AFTER_MS)) continue;
    n += 1;
    sales += marketing.salesOf(o);
  }
  return { orders: n, sales: Math.round(sales * 100) / 100 };
}

/**
 * deps: { store, dataDir, guard, HttpError, settings() (db.marketing), customer(req) (the signed-in customer or null),
 * siteBase(req) }. Returns what marketing-routes hands src/app.js: consentAtOrder, consentAtSignup, forgetCustomer,
 * useCustomer, and for the carts tab: decorateCarts, reminderResults, agreed(key); and pump / remindCarts / close.
 */
function mount(app, { store, dataDir, guard, HttpError, customer = null, siteBase = null }) {
  const log = new MessageLog(path.join(dataDir, 'analytics'));
  let currentCustomer = typeof customer === 'function' ? customer : () => null;
  const db = () => store.db || {};
  const mk = () => db().marketing || {};
  const licence = () => String(mk().licence || '').trim();
  const cartEmailOn = () => mk().cartEmail !== false;
  const cartWaOn = () => mk().cartWa !== false;
  const site = (req) => String(process.env.SITE_URL || '').replace(/\/+$/, '') || (req && siteBase ? siteBase(req) : '') || 'https://ebda3.me';
  const accounts = () => db().customers || [];
  const people = () => peopleOf(db().mkConsent || [], accounts());

  // ---------- Signed links (the stop link and an email's "opened") ----------
  let key = null;
  const secret = () => {
    if (key) return key;
    let base = null;
    try { const hex = fs.readFileSync(path.join(dataDir, '.session-secret'), 'utf8').trim(); if (/^[0-9a-f]{64}$/.test(hex)) base = Buffer.from(hex, 'hex'); } catch (e) { /* not made yet */ }
    if (!base) return crypto.createHmac('sha256', 'pod-marketing-fallback').update(String(dataDir)).digest();
    key = crypto.createHmac('sha256', base).update('marketing-messages').digest();
    return key;
  };
  const sign = (kind, v) => {
    const body = Buffer.from(`${kind}|${v}`).toString('base64url');
    return `${body}.${crypto.createHmac('sha256', secret()).update(body).digest('base64url').slice(0, 22)}`;
  };
  const unsign = (kind, t) => {
    const [body, mac] = String(t || '').split('.');
    if (!body || !mac || body.length > 300) return null;
    const want = crypto.createHmac('sha256', secret()).update(body).digest('base64url').slice(0, 22);
    if (mac.length !== want.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
    const s = Buffer.from(body, 'base64url').toString('utf8');
    return s.startsWith(`${kind}|`) ? s.slice(kind.length + 1) : null;
  };
  const stopUrl = (base, k) => `${base}/stop?t=${sign('s', k)}`;

  // ---------- The consent record ----------
  /** Keeps one choice. `who`: { customerId?, name?, phone?, email? }. */
  function record(on, where, who, lang) {
    if (!WHERE.has(where)) return null;
    const phone = who.phone ? normalizeEgyptMobile(String(who.phone)) || '' : '';
    if (!who.customerId && !phone) return null;
    const l = lang2(lang);
    const row = {
      id: crypto.randomBytes(8).toString('hex'), at: new Date().toISOString(), on: on === true, where, lang: l,
      ...(on === true ? { text: CONSENT_TEXT[l] } : {}),
      ...(who.customerId ? { customerId: String(who.customerId) } : {}),
      ...(who.name ? { name: String(who.name).slice(0, 120) } : {}),
      ...(phone ? { phone } : {}),
      ...(who.email ? { email: String(who.email).slice(0, 200) } : {}),
      ...(who.orderId ? { orderId: String(who.orderId) } : {}),
    };
    store.mutate((d) => { d.mkConsent ||= []; d.mkConsent.push(row); });
    return row;
  }
  const stateOf = (k) => { const p = people().people.get(k); return p ? p.on : null; };

  /** src/app.js, POST /api/orders, once the order is made: the box at checkout (picture m9), when ticked. */
  function consentAtOrder(req, order) {
    try {
      if (!req || !req.body || req.body.offers !== true || !order) return;
      const c = order.customer || {};
      if ((db().mkConsent || []).some((r) => r.orderId === order.id)) return;
      record(true, 'checkout', { customerId: order.customerId, name: c.name, phone: c.phone, email: c.email, orderId: order.id }, req.body.offersLang === 'ar' || req.body.offersLang === 'en' ? req.body.offersLang : order.lang);
    } catch (e) { console.warn('[marketing] consent at checkout', e.message); }
  }
  /** src/app.js, POST /api/account/signup, once the account is made: the same box on the sign-up form, when ticked. */
  function consentAtSignup(req, cust) {
    try {
      if (!req || !req.body || req.body.offers !== true || !cust) return;
      if ((db().mkConsent || []).some((r) => r.customerId === cust.id && r.where === 'signup')) return;
      record(true, 'signup', { customerId: cust.id, name: cust.name, phone: cust.phone, email: cust.email }, req.body.offersLang || req.body.lang);
    } catch (e) { console.warn('[marketing] consent at sign-up', e.message); }
  }
  /**
   * src/app.js, POST /api/account/delete, once the account is gone: no more messages, and the name, mobile and email
   * kept with its earlier choices are removed (the choices' dates stay: when they agreed and that it ended).
   */
  function forgetCustomer(cust) {
    try {
      if (!cust || !cust.id) return;
      const phone = cust.phone ? normalizeEgyptMobile(String(cust.phone)) || '' : '';
      store.mutate((d) => {
        d.mkConsent ||= [];
        for (const r of d.mkConsent) {
          if (r.customerId === cust.id || (phone && r.phone === phone)) { delete r.name; delete r.email; delete r.phone; if (!r.customerId) r.customerId = cust.id; }
        }
        const mine = d.mkConsent.filter((r) => r.customerId === cust.id);
        if (mine.length && mine[mine.length - 1].where !== 'deleted') d.mkConsent.push({ id: crypto.randomBytes(8).toString('hex'), at: new Date().toISOString(), on: false, where: 'deleted', lang: 'ar', customerId: cust.id });
      });
    } catch (e) { console.warn('[marketing] forgetting a customer', e.message); }
  }

  // ---------- The site: the account page's switch, the stop link, "opened" ----------
  const me = (req) => { try { return currentCustomer(req); } catch (e) { return null; } };
  app.get('/api/m/consent', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    store.sync();
    const c = me(req);
    if (!c) return res.status(401).json({ error: 'acctSignIn' });
    res.json({ on: stateOf(`a:${c.id}`) === true });
  });
  app.put('/api/m/consent', express.json({ limit: '1kb' }), (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (req.get('sec-fetch-site') === 'cross-site') return res.status(403).json({ error: 'notFound' });
    store.sync();
    const c = me(req);
    if (!c) return res.status(401).json({ error: 'acctSignIn' });
    const on = Boolean(req.body && req.body.on === true);
    if ((stateOf(`a:${c.id}`) === true) !== on) record(on, 'account', { customerId: c.id, name: c.name, phone: c.phone, email: c.email }, req.body && req.body.lang);
    res.json({ on });
  });
  const stopPage = (res, lang, ok) => {
    const s = STOPPED[lang2(lang)];
    const l = lang2(lang);
    // (A link that doesn't work never says «وقفنا الرسايل»: QA #179.)
    const title = ok ? s.title : s.badTitle;
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
    res.status(ok ? 200 : 400).type('html').send(`<!doctype html><html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="stylesheet" href="/css/marketing-site.css"></head><body class="mk-stop-page"><main class="mk-stop-card"><img src="/img/logo-${l}-header.svg" alt="${l === 'ar' ? 'إبداع' : 'ebda3'}" height="40"><h1>${ok ? `✓ ${esc(title)}` : esc(title)}</h1><p>${esc(ok ? s.text : s.bad.replace(/^[^.]*\.\s*/, ''))}</p><a href="/">${esc(s.home)}</a></main></body></html>`);
  };
  app.get('/stop', (req, res) => {
    store.sync();
    const k = unsign('s', req.query.t);
    if (!k) return stopPage(res, req.query.l, false);
    if (k === 'test') return stopPage(res, 'ar', true);
    const { people: P } = people();
    const p = P.get(k);
    // (Honoured at once; an account's choice or a mobile's, whichever the link was for.)
    if (p && p.on) record(false, 'link', k.startsWith('a:') ? { customerId: k.slice(2), name: p.name, phone: p.phone, email: p.email } : { phone: k.slice(2), name: p.name, email: p.email }, p.lang);
    stopPage(res, p ? p.lang : 'ar', true);
  });
  app.get('/api/m/o/:t', (req, res) => {
    res.set({ 'Cache-Control': 'no-store', 'Content-Type': 'image/gif' });
    res.end(GIF);
    const id = unsign('o', String(req.params.t || '').replace(/\.gif$/, ''));
    if (!id) return;
    try {
      const at = new Date().toISOString();
      const seen = log.recent(Date.now(), 45 * DAY_MS).find((r) => r.id === id);
      if (seen && !seen.opened) log.append({ open: id, at });
    } catch (e) { /* an open is only a count */ }
  });

  // ---------- Sending ----------
  const sentToday = (now) => { const d = cairoDay(now); return log.month(d.slice(0, 7)).filter((r) => r.via === 'email' && !r.open && cairoDay(Date.parse(r.at) || 0) === d).length; };
  const canEmail = () => notify.emailReady() && Boolean(licence());
  async function sendEmail(p, { kind, subject, body, base, extra = {} }) {
    const id = crypto.randomBytes(9).toString('base64url');
    const mail = emailOf({ lang: p.lang, subject, body, stopUrl: stopUrl(base, p.key), openUrl: `${base}/api/m/o/${sign('o', id)}.gif` });
    await notify.emailTo(p.email, mail.subject, mail.html, mail.text);
    log.append({ id, at: new Date().toISOString(), kind, via: 'email', key: p.key, ...extra });
  }

  /** Sends the next offer email, if one is waiting (one per call). true when one was handled. */
  let pumping = false;
  async function pump(now = Date.now()) {
    if (pumping || !canEmail()) return false;
    pumping = true;
    try {
      store.sync();
      const offer = (db().mkOffers || []).find((o) => o.email && o.next < o.keys.length);
      if (!offer) return false;
      if (sentToday(now) >= EMAILS_PER_DAY) return false;
      const k = offer.keys[offer.next];
      const p = people().people.get(k);
      let outcome = 'skipped';
      if (p && p.on && p.email) {
        try {
          await sendEmail(p, { kind: 'offer', subject: subjectOf(offer.text, p.lang), body: offer.text, base: offer.base || site(), extra: { offer: offer.id } });
          outcome = 'sent';
        } catch (e) {
          outcome = 'failed';
          console.warn('[marketing] an offer email', e.message);
        }
      }
      store.mutate((d) => {
        const o = (d.mkOffers || []).find((x) => x.id === offer.id);
        if (!o || o.keys[o.next] !== k) return;
        o.next += 1;
        o[outcome] = (o[outcome] || 0) + 1;
      });
      return true;
    } finally {
      pumping = false;
    }
  }
  const subjectOf = (text, lang) => {
    const first = text.split('\n').find((l) => l.trim()) || '';
    const s = first.length > 70 ? `${first.slice(0, 68).trim()}…` : first;
    return `${lang2(lang) === 'ar' ? 'إبداع' : 'ebda3'}: ${s}`;
  };

  /** A signed-in customer's cart now: { items: [designs], last (ms), sig } or null. */
  function cartOf(c) {
    let cart = null;
    try { cart = JSON.parse(fs.readFileSync(path.join(dataDir, 'accounts', String(c.id).replace(/[^A-Za-z0-9_-]/g, ''), 'cart.json'), 'utf8')); } catch (e) { return null; }
    const designs = db().designs || {};
    const live = ((cart && cart.items) || []).filter((it) => it && !it.later && designs[it.designId] && !designs[it.designId].orderId);
    if (!live.length) return null;
    const last = Math.max(...live.map((it) => Date.parse(it.addedAt) || 0));
    return { items: live.map((it) => designs[it.designId]), last, sig: `${c.id}@${new Date(last).toISOString()}` };
  }
  /** The cart reminders due now (24 hours after a cart was left): sends them. Returns how many were sent. */
  let reminding = false;
  async function remindCarts(now = Date.now()) {
    if (reminding || !cartEmailOn() || !canEmail()) return 0;
    reminding = true;
    let n = 0;
    try {
      store.sync();
      const { people: P } = people();
      const msgs = log.recent(now, 10 * DAY_MS).filter((r) => r.kind === 'cart');
      for (const c of accounts()) {
        if (!c || !c.id || !c.email) continue;
        const p = P.get(`a:${c.id}`);
        if (!p || !p.on) continue;
        const cart = cartOf(c);
        if (!cart || now - cart.last < CART_AFTER || now - cart.last > CART_UNTIL) continue;
        if (msgs.some((m) => m.key === p.key && (m.cart === cart.sig || now - (Date.parse(m.at) || 0) < CART_GAP))) continue;
        if (sentToday(now) >= EMAILS_PER_DAY) break;
        const base = site();
        const names = cart.items.map((d) => nameOf(d.productName, p.lang) || d.productId);
        try {
          await sendEmail(p, { kind: 'cart', subject: CART[lang2(p.lang)].subject, body: cartText(p.lang, p.name, names, `${base}/cart`), base, extra: { cart: cart.sig } });
          n += 1;
        } catch (e) {
          console.warn('[marketing] a cart reminder', e.message);
        }
      }
    } finally {
      reminding = false;
    }
    return n;
  }
  const pace = setInterval(() => { pump().catch(() => {}); }, PACE_MS);
  const hourly = setInterval(() => { remindCarts().catch(() => {}); }, 10 * 60e3);
  if (pace.unref) pace.unref();
  if (hourly.unref) hourly.unref();

  // ---------- The dashboard ----------
  const seesAllPhones = (req) => Boolean(req.adminWho && req.adminWho.role === 'owner');
  const WHO_ROWS = 40;
  function view(req) {
    store.sync();
    const now = Date.now();
    const { people: P, phones } = people();
    const orders = store.listOrders();
    const aud = audienceOf(P, orders, accounts(), now);
    const month = cairoDay(now).slice(0, 7);
    const sent = log.recent(now, 40 * DAY_MS);
    const thisMonth = sent.filter((m) => m.kind !== 'test' && cairoDay(Date.parse(m.at) || 0).slice(0, 7) === month);
    const emails = thisMonth.filter((m) => m.via === 'email');
    const after = ordersAfter(orders, sent.filter((m) => m.kind !== 'test'), phones, (t) => cairoDay(t).slice(0, 7) === month);
    // (Everyone known: accounts and everyone who bought, as «عميل لحد النهارده».)
    const everyone = new Set(accounts().filter((a) => a && a.id).map((a) => `a:${a.id}`));
    for (const o of orders) if (marketing.isPaid(o)) everyone.add(marketing.customerOf(o, phones));
    for (const k of P.keys()) everyone.add(k);
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 60);
    const qPhone = normalizeEgyptMobile(q) || '';
    const rows = [...P.values()].filter((p) => !q || (p.name && p.name.toLowerCase().includes(q)) || (qPhone && p.phone === qPhone))
      .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, WHO_ROWS)
      .map((p) => ({ key: p.key, name: p.name || '', on: p.on, at: p.at, where: p.where, ...(p.on || seesAllPhones(req) ? { phone: p.phone || '' } : {}) }));
    const offers = (db().mkOffers || []).slice(-8).reverse().map((o) => offerOut(o));
    return {
      licence: Boolean(licence()), emailReady: notify.emailReady(), cartEmail: cartEmailOn(), cartWa: cartWaOn(),
      perDay: EMAILS_PER_DAY,
      tiles: { agreed: [...P.values()].filter((p) => p.on).length, people: everyone.size, email: emails.length, wa: thisMonth.length - emails.length, opened: emails.length ? Math.round((emails.filter((m) => m.opened).length / emails.length) * 100) : null, after },
      audience: { all: aud.all, bought: aud.bought, idle90: aud.idle90, govs: [...aud.govs.entries()].map(([id, n]) => ({ id, n, name: (GOVERNORATES.find((g) => g.id === id) || {}).name || null })).sort((a, b) => b.n - a.n) },
      offers,
      log: rows,
    };
  }
  function offerOut(o) {
    const waDone = new Set(log.recent(Date.now(), 60 * DAY_MS).filter((m) => m.offer === o.id && m.via === 'wa').map((m) => m.key));
    return { id: o.id, at: o.at, text: o.text, aud: o.aud, gov: o.gov || '', email: o.email, wa: o.wa, total: o.keys.length, next: o.next, sent: o.sent || 0, failed: o.failed || 0, skipped: o.skipped || 0, waDone: waDone.size };
  }
  app.get('/api/admin/marketing/messages', guard, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    res.json(view(req));
  });
  const needLicence = () => { if (!licence()) throw new HttpError(409, 'mkNoLicence'); };
  app.post('/api/admin/marketing/offers', guard, express.json({ limit: '8kb' }), (req, res) => {
    needLicence();
    store.sync();
    const b = req.body || {};
    const text = cleanText(b.text);
    if (text.length < 2) throw new HttpError(400, 'mkNoText');
    const email = b.email === true;
    const wa = b.wa === true;
    if (!email && !wa) throw new HttpError(400, 'mkNoWay');
    if (email && !notify.emailReady()) throw new HttpError(409, 'mkNoEmail');
    const aud = AUDIENCES.has(b.aud) ? b.aud : 'all';
    const gov = aud === 'gov' ? String(b.gov || '').slice(0, 40) : '';
    const { people: P } = people();
    const keys = audienceOf(P, store.listOrders(), accounts()).pick(aud, gov);
    if (!keys.length) throw new HttpError(400, 'mkNobody');
    const offer = { id: crypto.randomBytes(6).toString('hex'), at: new Date().toISOString(), by: (req.adminWho && req.adminWho.id) || '', text, aud, ...(gov ? { gov } : {}), email, wa, keys, next: email ? 0 : keys.length, base: site(req) };
    store.mutate((d) => { d.mkOffers ||= []; d.mkOffers.push(offer); if (d.mkOffers.length > 200) d.mkOffers.splice(0, d.mkOffers.length - 200); });
    res.locals.summary = { en: `Offer message to ${keys.length} customers`, ar: `رسالة عروض لـ ${keys.length} عميل` };
    if (email) setImmediate(() => pump().catch(() => {}));
    res.status(201).json(offerOut(offer));
  });
  app.post('/api/admin/marketing/offers/test', guard, express.json({ limit: '8kb' }), asyncRoute(async (req, res) => {
    needLicence();
    const b = req.body || {};
    const text = cleanText(b.text);
    if (text.length < 2) throw new HttpError(400, 'mkNoText');
    const lang = lang2(b.lang);
    const base = site(req);
    const self = String(process.env.ADMIN_EMAIL || '').trim();
    let emailed = '';
    if (b.email === true) {
      if (!notify.emailReady() || !self) throw new HttpError(409, 'mkNoSelfEmail');
      const mail = emailOf({ lang, subject: subjectOf(text, lang), body: text, stopUrl: `${base}/stop?t=${sign('s', 'test')}` });
      await notify.emailTo(self, mail.subject, mail.html, mail.text);
      log.append({ id: crypto.randomBytes(9).toString('base64url'), at: new Date().toISOString(), kind: 'test', via: 'email', key: 'test' });
      emailed = self.replace(/^(.).*(@.*)$/, '$1…$2');
    }
    res.json({ emailed, waText: `${text}\n\n${stopText(lang, `${base}/stop?t=${sign('s', 'test')}`)}` });
  }));
  /** The WhatsApp list of an offer: who, their mobile (they agreed), the text with their own stop link, done or not. */
  app.get('/api/admin/marketing/offers/:id', guard, (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    store.sync();
    const o = (db().mkOffers || []).find((x) => x.id === req.params.id);
    if (!o) throw new HttpError(404, 'notFound');
    const { people: P } = people();
    const done = new Set(log.recent(Date.now(), 60 * DAY_MS).filter((m) => m.offer === o.id && m.via === 'wa').map((m) => m.key));
    const base = o.base || site(req);
    const list = o.wa ? o.keys.map((k) => P.get(k)).filter((p) => p && waPhone(p.phone)).map((p) => ({
      key: p.key, name: p.name || '', phone: p.phone, on: p.on, done: done.has(p.key),
      ...(p.on ? { wa: `https://wa.me/${waPhone(p.phone)}?text=${encodeURIComponent(`${o.text}\n\n${stopText(p.lang, stopUrl(base, p.key))}`)}` } : {}),
    })) : [];
    res.json({ ...offerOut(o), list });
  });
  /** The team pressed «واتساب» for one person of an offer's list (counted once). */
  app.post('/api/admin/marketing/offers/:id/wa', guard, express.json({ limit: '1kb' }), (req, res) => {
    needLicence();
    store.sync();
    const o = (db().mkOffers || []).find((x) => x.id === req.params.id);
    const k = String((req.body || {}).key || '');
    if (!o || !o.keys.includes(k)) throw new HttpError(404, 'notFound');
    if (stateOf(k) !== true) throw new HttpError(409, 'mkStopped');
    const done = log.recent(Date.now(), 60 * DAY_MS).some((m) => m.offer === o.id && m.via === 'wa' && m.key === k);
    if (!done) log.append({ id: crypto.randomBytes(9).toString('base64url'), at: new Date().toISOString(), kind: 'offer', via: 'wa', key: k, offer: o.id });
    res.json({ ok: true });
  });
  /** A customer answered «وقف» on WhatsApp: the team marks it (from the list, the consent record or the carts). */
  app.post('/api/admin/marketing/consent/stop', guard, express.json({ limit: '1kb' }), (req, res) => {
    store.sync();
    const k = String((req.body || {}).key || '');
    const p = people().people.get(k);
    if (!p) throw new HttpError(404, 'notFound');
    if (p.on) record(false, 'wa', k.startsWith('a:') ? { customerId: k.slice(2), name: p.name, phone: p.phone, email: p.email } : { phone: k.slice(2), name: p.name, email: p.email }, p.lang);
    res.locals.summary = { en: 'Messages stopped for a customer (WhatsApp «STOP»)', ar: 'وقف الرسائل لعميل (ردّ «وقف» على واتساب)' };
    res.json({ ok: true });
  });
  /** The team pressed a cart's «واتساب» (counted once per cart). */
  app.post('/api/admin/marketing/carts/wa', guard, express.json({ limit: '1kb' }), (req, res) => {
    needLicence();
    store.sync();
    const k = String((req.body || {}).key || '');
    const c = k.startsWith('a:') && accounts().find((a) => a.id === k.slice(2));
    if (!c) throw new HttpError(404, 'notFound');
    if (stateOf(k) !== true) throw new HttpError(409, 'mkStopped');
    const cart = cartOf(c);
    if (!cart) throw new HttpError(404, 'notFound');
    if (!log.recent(Date.now(), 10 * DAY_MS).some((m) => m.kind === 'cart' && m.via === 'wa' && m.cart === cart.sig)) log.append({ id: crypto.randomBytes(9).toString('base64url'), at: new Date().toISOString(), kind: 'cart', via: 'wa', key: k, cart: cart.sig });
    res.json({ ok: true });
  });

  /**
   * «السلات والعملاء»'s left carts (stage 2's list; rows of signed-in customers carry `id`): each gets its «الرسائل»
   * column: consent (on | off | none), the reminder (sent | soon | noEmail | off | old), and the team's WhatsApp text.
   */
  function decorateCarts(list, req) {
    const { people: P } = people();
    const now = Date.now();
    const msgs = log.recent(now, 10 * DAY_MS).filter((m) => m.kind === 'cart');
    const base = site(req);
    const owner = seesAllPhones(req);
    for (const r of list) {
      if (r.who !== 'account' || !r.id) continue;
      const k = `a:${r.id}`;
      const p = P.get(k);
      const c = accounts().find((a) => a.id === r.id) || {};
      r.key = k;
      r.consent = p ? (p.on ? 'on' : 'off') : 'none';
      if (!owner && r.consent !== 'on') delete r.phone;
      if (r.consent !== 'on') continue;
      const cart = cartOf(c);
      const sentEmail = cart && msgs.find((m) => m.via === 'email' && m.cart === cart.sig);
      const sentWa = cart && msgs.some((m) => m.via === 'wa' && m.cart === cart.sig);
      r.reminder = sentEmail ? 'sent' : !licence() || !cartEmailOn() || !notify.emailReady() ? 'off' : !c.email ? 'noEmail' : cart && now - cart.last > CART_UNTIL ? 'old' : 'soon';
      if (sentEmail) r.reminderAt = sentEmail.at;
      if (sentWa) r.waDone = true;
      if (licence() && cartWaOn() && waPhone(c.phone) && cart) {
        const names = cart.items.map((d) => nameOf(d.productName, p.lang) || d.productId);
        r.wa = `https://wa.me/${waPhone(c.phone)}?text=${encodeURIComponent(`${cartText(p.lang, p.name, names, `${base}/cart`)}\n\n${stopText(p.lang, stopUrl(base, k))}`)}`;
      }
    }
    for (const r of list) delete r.id;
    return list;
  }
  /** «رجعوا واشتروا بعد التذكير»: paid orders in the period within 7 days after a cart reminder. */
  function reminderResults(from, to) {
    const { phones } = people();
    const dayOf = (t) => cairoDay(t);
    const start = from ? Date.parse(`${from}T00:00:00Z`) - 3 * DAY_MS - AFTER_MS : Date.now() - 400 * DAY_MS;
    const msgs = log.between(cairoDay(start), cairoDay(Date.now())).filter((m) => m.kind === 'cart' && m.id && !m.open);
    return ordersAfter(store.listOrders(), msgs, phones, (t) => (!from || dayOf(t) >= from) && (!to || dayOf(t) <= to));
  }
  /** True when this person (`a:<id>` / `p:<mobile>`) agreed to messages now. */
  const agreed = (k) => stateOf(k) === true;
  const agreedPhones = () => new Set([...people().people.values()].filter((p) => p.on && p.phone).map((p) => p.phone));

  function asyncRoute(fn) { return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next); }

  return {
    consentAtOrder, consentAtSignup, forgetCustomer,
    useCustomer: (fn) => { if (typeof fn === 'function') currentCustomer = fn; },
    decorateCarts, reminderResults, agreed, agreedPhones,
    settingsOut: () => ({ licence: licence(), cartEmail: cartEmailOn(), cartWa: cartWaOn() }),
    pump, remindCarts, log,
    close: () => { clearInterval(pace); clearInterval(hourly); },
  };
}

module.exports = { mount, peopleOf, audienceOf, ordersAfter, emailOf, cartText, stopText, cleanText, waPhone, linkify, MessageLog, CONSENT_TEXT, STOP, EMAILS_PER_DAY, PACE_MS, CART_AFTER, CART_UNTIL, AFTER_MS };
