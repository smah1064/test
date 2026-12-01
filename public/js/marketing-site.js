/*
 * «التسويق» Marketing tab, stage 1: the site's side (Management's approved plan and pictures, 1 Dec 2026, issue #139;
 * docs/marketing/README.md). Loaded on every site page after common.js (not the dashboard, the invoice or the pages
 * without common.js).
 *
 *  - One beacon per page after it has loaded (navigator.sendBeacon('/api/m/hit')): the page, the landing page's campaign
 *    words and click ids (nothing else from its address), the referring site's host, the screen's width. No cookie, no
 *    id: the server counts a visitor with a key that changes every day (src/analytics-store.js). Steps: an item into the
 *    cart (pod:cartchange from common.js), the checkout form seen. A device where a team member signed in to the
 *    dashboard (localStorage pod-staff) says so and isn't counted.
 *  - `pod-src` (localStorage): where this visitor came from { ch, camp, partner, paid, at }: the first link in the last
 *    30 days; a new campaign link replaces it. The order form sends it (PODMarketing.source()) so sales per channel are
 *    exact, with no pixel. No personal data.
 *  - The consent message (picture m8): only while Google Analytics is on in «الأدوات»; «موافق» / «لا، شكرًا» /
 *    «التفاصيل»; the choice kept in localStorage `pod-consent`. Nothing from outside loads before «موافق»; then GA4 with
 *    Consent Mode (everything denied first, analytics granted).
 *
 * The channel rules mirror src/channels.js (one table test runs both: test/marketing-site.test.js).
 */
window.PODMarketing = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const PAID_MEDIUM = /^(cpc|ppc|paid|ads?|paid[_-]?social|paidsocial|cpm|display|sponsored)$/;
  const SOURCE_WORDS = [
    [/^(ig|insta|instagram)$/, 'instagram'], [/^(fb|facebook|meta|messenger)$/, 'facebook'], [/^(tt|tiktok|tik-tok|tik_tok)$/, 'tiktok'],
    [/^(google|gads|adwords|youtube|yt)$/, 'google'], [/^(wa|whatsapp|whats-app|direct|sms)$/, 'direct'], [/^(qr|print|flyer|poster|sticker|card|printed)$/, 'print'],
  ];
  const MEDIUM_WORDS = [[/^(influencer|influencers|partner|creator|affiliate)$/, 'influencer'], [/^(qr|print|flyer|offline|poster|printed)$/, 'print']];
  const UA_APPS = [[/Instagram/, 'instagram'], [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/, 'facebook'], [/musical_ly|Bytedance|TikTok|trill_/i, 'tiktok'], [/Snapchat/, 'other']];
  const REF_HOSTS = [
    [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'facebook'], [/(^|\.)tiktok\.com$/, 'tiktok'],
    [/(^|\.)google\.[a-z.]{2,7}$|(^|\.)googleadservices\.com$|(^|\.)googlesyndication\.com$/, 'google'], [/(^|\.)(wa\.me|whatsapp\.com|whatsapp\.net)$/, 'direct'],
    [/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z]+|t\.co|twitter\.com|x\.com|youtube\.com|youtu\.be|linkedin\.com|lnkd\.in|pinterest\.[a-z.]+|snapchat\.com|reddit\.com|telegram\.org|t\.me)$/, 'other'],
  ];
  const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid'];
  const cleanWord = (v, max = 60) => (typeof v !== 'string' ? '' : v.normalize('NFKC').replace(/[^\p{L}\p{N}\-_. ]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max));
  function cleanHost(v) {
    if (typeof v !== 'string') return '';
    let h = v.trim().toLowerCase();
    try { if (/^[a-z][a-z0-9+.-]*:\/\//.test(h)) h = new URL(h).hostname; } catch (e) { return ''; }
    h = h.replace(/:\d+$/, '').replace(/^www\./, '');
    return /^[a-z0-9.-]{1,253}$/.test(h) && h.includes('.') ? h : '';
  }
  const word = (v) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 60) : '');
  /** The same rules as src/channels.js classify(). */
  function classify({ params = {}, referrer = '', ua = '', ownHost = '' } = {}) {
    const q = params && typeof params === 'object' ? params : {};
    const src = word(q.utm_source);
    const med = word(q.utm_medium);
    const campaign = cleanWord(q.utm_campaign);
    const googleClick = Boolean(q.gclid || q.gbraid || q.wbraid);
    const tiktokClick = Boolean(q.ttclid);
    const paid = PAID_MEDIUM.test(med) || googleClick || tiktokClick;
    if (src || med) {
      let channel = null;
      for (const [re, ch] of MEDIUM_WORDS) if (re.test(med)) channel = ch;
      if (!channel) for (const [re, ch] of SOURCE_WORDS) if (re.test(src)) channel = ch;
      if (!channel && googleClick) channel = 'google';
      if (!channel && tiktokClick) channel = 'tiktok';
      const partner = channel === 'influencer' ? cleanWord(q.utm_source) || cleanWord(q.utm_content) : '';
      return { channel: channel || 'other', paid, campaign, partner };
    }
    if (googleClick) return { channel: 'google', paid: true, campaign, partner: '' };
    if (tiktokClick) return { channel: 'tiktok', paid: true, campaign, partner: '' };
    if (q.fbclid) {
      const ig = /Instagram/.test(String(ua || '')) || /(^|\.)instagram\.com$/.test(cleanHost(referrer));
      return { channel: ig ? 'instagram' : 'facebook', paid: false, campaign, partner: '' };
    }
    for (const [re, ch] of UA_APPS) if (re.test(String(ua || ''))) return { channel: ch, paid: false, campaign: '', partner: '' };
    const ref = cleanHost(referrer);
    const own = cleanHost(ownHost);
    if (ref && ref !== own && !(own && ref.endsWith(`.${own}`))) {
      for (const [re, ch] of REF_HOSTS) if (re.test(ref)) return { channel: ch, paid: false, campaign: '', partner: '' };
      return { channel: 'other', paid: false, campaign: '', partner: '' };
    }
    return null;
  }
  /** The landing page's campaign words and click ids (nothing else from its address). */
  function paramsOf(search) {
    const out = {};
    let u;
    try { u = new URLSearchParams(search || ''); } catch (e) { return out; }
    for (const k of PARAMS) { const v = u.get(k); if (v) out[k] = v.slice(0, 120); }
    return out;
  }
  const SRC_DAYS = 30;
  /**
   * The visitor's source after this page: the stored one, replaced by a campaign link, or by any link when the stored
   * one is over 30 days old; a first visit with nothing to go on is «واتساب ومباشر». `landing`: whether this is the
   * first page of the visit.
   */
  function nextSource(stored, found, now, landing) {
    const fresh = stored && stored.ch && now - (Number(stored.at) || 0) < SRC_DAYS * 864e5 ? stored : null;
    const mk = (c) => ({ ch: c.channel, ...(c.campaign ? { camp: c.campaign } : {}), ...(c.partner ? { partner: c.partner } : {}), ...(c.paid ? { paid: true } : {}), at: now });
    if (found && (found.campaign || found.partner || !fresh)) return mk(found);
    if (!fresh && landing) return { ch: 'direct', at: now };
    return fresh;
  }
  /**
   * Pages whose address can carry a private key (an order's, a proof's, a shared design's, a password link) or a
   * customer's own design or photos (the editor, the kids book, photo prints): Google Analytics never runs there and
   * the consent message waits for another page. Our own counter counts them (path only). (Review, 1 Dec: a key in an address
   * sent to Google would open the order for anyone who can read the reports.)
   */
  const PRIVATE_PAGES = new Set(['/order', '/proof', '/share', '/view', '/account', '/invoice', '/statement', '/editor', '/book', '/photos']);
  /**
   * The page as Google may see it: the path, and from the address only the campaign words and a product's, design's
   * or category's id (never anything else). `ref`: the referring site's address, kept to its origin.
   */
  function gaPage(loc, ref) {
    const u = new URL(loc);
    const keep = new URLSearchParams();
    const p = u.pathname.toLowerCase().replace(/\.html$/, '').replace(/\/+$/, '') || '/';
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) if (u.searchParams.get(k)) keep.set(k, u.searchParams.get(k).slice(0, 120));
    const id = p === '/product' || p === '/design' ? u.searchParams.get('id') : p === '/designs' ? u.searchParams.get('cat') : '';
    if (id && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id)) keep.set(p === '/designs' ? 'cat' : 'id', id);
    const q = keep.toString();
    let referrer = '';
    try { const r = ref ? new URL(ref) : null; if (r && r.origin !== u.origin) referrer = `${r.origin}/`; } catch (e) { referrer = ''; }
    return { private: PRIVATE_PAGES.has(p), location: `${u.origin}${u.pathname}${q ? `?${q}` : ''}`, referrer };
  }
  /** Consent: a choice counts only for the tools it was asked about ('ga' now; asked again when pixels are added). */
  const CONSENT_FOR = 'ga';
  const decided = (c) => Boolean(c && c.v === CONSENT_FOR && (c.a === 'yes' || c.a === 'no'));

  const helpers = { classify, paramsOf, nextSource, cleanHost, decided, gaPage, CONSENT_FOR };
  if (typeof document === 'undefined' || typeof window === 'undefined' || !window.POD) return { helpers };

  // ==================== The page ====================
  const P = window.POD;
  const t = (k, p) => P.t(k, p);
  const esc = (s) => P.esc(s);
  const read = (store, key) => { try { return JSON.parse(store.getItem(key) || 'null'); } catch (e) { return null; } };
  const write = (store, key, v) => { try { if (v == null) store.removeItem(key); else store.setItem(key, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const staff = () => { try { return localStorage.getItem('pod-staff') === '1'; } catch (e) { return false; } };
  const path = () => location.pathname.toLowerCase().replace(/\.html$/, '').replace(/\/+$/, '') || '/';

  function send(data) {
    const body = JSON.stringify({ ...data, ...(staff() ? { staff: 1 } : {}) });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/m/hit', new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return;
    } catch (e) { /* fall back */ }
    try { fetch('/api/m/hit', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' } }).catch(() => {}); } catch (e) { /* never in the way */ }
  }
  /** The product, ready design or category the page is about (the ids the site's own addresses carry). */
  function idOf() {
    const q = new URLSearchParams(location.search);
    const p = path();
    const v = p === '/product' ? q.get('id') : p === '/design' ? q.get('id') : p === '/designs' ? q.get('cat') : '';
    return v && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(v) ? v : '';
  }
  function view() {
    const q = paramsOf(location.search);
    const ref = cleanHost(document.referrer || '');
    const r = ref && ref !== cleanHost(location.host) ? ref : '';
    const id = idOf();
    send({ ev: 'view', p: path(), ...(id ? { i: id } : {}), ...(Object.keys(q).length ? { q } : {}), ...(r ? { r } : {}), w: Math.round((window.screen && window.screen.width) || window.innerWidth || 0) });
    // The visitor's source, for the order (`pod-src`).
    let landing = false;
    try { landing = !sessionStorage.getItem('pod-landed'); sessionStorage.setItem('pod-landed', '1'); } catch (e) { landing = true; }
    const found = classify({ params: q, referrer: r, ua: navigator.userAgent, ownHost: location.host });
    const next = nextSource(read(localStorage, 'pod-src'), found, Date.now(), landing);
    if (next) write(localStorage, 'pod-src', next);
  }
  /** The order's source, as the order form sends it, or null. */
  function source() {
    const s = read(localStorage, 'pod-src');
    if (!s || !s.ch || Date.now() - (Number(s.at) || 0) > SRC_DAYS * 864e5) return null;
    return { ch: s.ch, ...(s.camp ? { camp: s.camp } : {}), ...(s.partner ? { partner: s.partner } : {}), ...(s.paid ? { paid: true } : {}) };
  }

  // ---------- Searches (stage 2) ----------
  // The home page says what was searched for and how many products it found (pod:search, on every key): sent once the
  // visitor stops typing for 2 seconds, or leaves the page, and the same words only once per page.
  let searchTimer = null;
  let searchNow = null;
  const searchSent = new Set();
  function sendSearch() {
    if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
    const s = searchNow;
    searchNow = null;
    if (!s || searchSent.has(s.q)) return;
    searchSent.add(s.q);
    send({ ev: 'search', p: path(), s: s.q, n: s.n });
  }
  document.addEventListener('pod:search', (e) => {
    const d = e.detail || {};
    const q = typeof d.q === 'string' ? d.q.trim().slice(0, 60) : '';
    if (q.length < 2) return;
    searchNow = { q, n: Math.max(0, Number(d.n) || 0) };
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(sendSearch, 2000);
  });
  window.addEventListener('pagehide', sendSearch);

  // ---------- Steps on the path to purchase ----------
  document.addEventListener('pod:cartchange', (e) => { if (e.detail && e.detail.added > 0) send({ ev: 'cart', p: path() }); });
  function watchCheckout() {
    const form = document.getElementById('checkout');
    if (!form || path() !== '/cart' || typeof IntersectionObserver !== 'function') return;
    let sent = false;
    const io = new IntersectionObserver((entries) => {
      if (sent || !entries.some((x) => x.isIntersecting && !form.closest('[hidden]'))) return;
      sent = true;
      io.disconnect();
      send({ ev: 'checkout', p: '/cart' });
    }, { threshold: 0.2 });
    io.observe(form);
  }

  // ---------- The consent message and Google Analytics 4 ----------
  let config = null;
  async function loadConfig() {
    const cached = read(sessionStorage, 'pod-mk-config');
    if (cached && Date.now() - cached.at < 10 * 60e3) return cached.c;
    try {
      const r = await fetch('/api/m/config', { headers: { Accept: 'application/json' } });
      const c = r.ok ? await r.json() : { ga4: null };
      write(sessionStorage, 'pod-mk-config', { at: Date.now(), c });
      return c;
    } catch (e) { return { ga4: null }; }
  }
  const GA_ID = /^G-[A-Z0-9]{4,16}$/;
  function startGa(id) {
    if (!GA_ID.test(id || '') || document.getElementById('pod-ga')) return;
    const pg = gaPage(location.href, document.referrer);
    if (pg.private) return;
    window.dataLayer = window.dataLayer || [];
    // (gtag as Google writes it: arguments objects, not arrays.)
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    // (Only the page's path and campaign words, and the referring site's origin: never the rest of an address.)
    window.gtag('config', id, { page_location: pg.location, page_referrer: pg.referrer });
    const s = document.createElement('script');
    s.id = 'pod-ga';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(s);
  }
  function stopGa() {
    const s = document.getElementById('pod-ga');
    if (s) s.remove();
    if (window.gtag) { try { window.gtag('consent', 'update', { analytics_storage: 'denied' }); } catch (e) { /* gone */ } }
  }
  let bar = null;
  function drawBar() {
    if (!bar) return;
    bar.innerHTML = `<p class="mk-consent-text" id="mk-consent-text">${esc(t('mk.consent.text'))}</p>
      <div class="mk-consent-btns"><button type="button" class="mk-consent-yes" data-mk-consent="yes">${esc(t('mk.consent.yes'))}</button><button type="button" class="mk-consent-no" data-mk-consent="no">${esc(t('mk.consent.no'))}</button><a class="mk-consent-more" href="/privacy#cookies">${esc(t('mk.consent.details'))}</a></div>`;
  }
  function showBar() {
    if (bar || !document.body) return;
    bar = document.createElement('div');
    bar.className = 'mk-consent';
    bar.id = 'mk-consent';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-live', 'polite');
    bar.setAttribute('aria-labelledby', 'mk-consent-text');
    drawBar();
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mk-consent]');
      if (!b) return;
      const yes = b.dataset.mkConsent === 'yes';
      write(localStorage, 'pod-consent', { v: CONSENT_FOR, a: yes ? 'yes' : 'no', at: Date.now() });
      bar.remove();
      bar = null;
      if (yes) startGa(config && config.ga4); else stopGa();
    });
    document.body.appendChild(bar);
  }
  async function consent() {
    config = await loadConfig();
    if (!config || !config.ga4) return; // (GA4 off: no message, nothing loads.)
    if (gaPage(location.href, '').private) return; // (A page with a private key: no message, nothing loads.)
    const c = read(localStorage, 'pod-consent');
    if (!decided(c)) return showBar();
    if (c.a === 'yes') startGa(config.ga4);
    return undefined;
  }
  document.addEventListener('pod:langchange', drawBar);

  function start() {
    // (The stylesheet with the same version stamp as this script.)
    const me = document.querySelector('script[src*="/js/marketing-site.js"]');
    if (!document.querySelector('link[href*="/css/marketing-site.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `/css/marketing-site.css${me && me.src.includes('?') ? me.src.slice(me.src.indexOf('?')) : ''}`;
      document.head.appendChild(link);
    }
    view();
    watchCheckout();
    consent();
  }
  // (After the page has loaded: the beacon never delays it.)
  if (document.readyState === 'complete') setTimeout(start, 0);
  else window.addEventListener('load', () => setTimeout(start, 0), { once: true });

  return { helpers, source, send };
})();
if (typeof module !== 'undefined') module.exports = window.PODMarketing;
