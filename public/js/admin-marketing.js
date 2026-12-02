/*
 * Admin → «التسويق» / "Marketing" (#tab-marketing), stage 1 (Management's approved plan and pictures, 1 Dec 2026,
 * issue #139; docs/marketing/README.md and pictures/m1, m2, m7).
 *
 *  - «نظرة عامة»: the period chips and Excel (as «الإحصائيات»), the tiles against the period before (visits, unique
 *    visitors, paid orders and the share who bought, paid sales, the average order, new customers), the path to purchase
 *    (unique visitors → opened a product → started designing → cart → checkout → ordered → paid), where visitors come
 *    from, and the campaigns that brought sales.
 *  - «الزوار والمصادر»: visits, pages, phone or computer, countries, the visit's length; every source with its visits,
 *    paid orders, sales and new customers; the most visited pages; how a source is known.
 *  - «الأدوات»: Google Analytics (Management types its ID; the role sees it), the consent message as visitors see it,
 *    and what the «التسويق» role sees.
 *  Later stages add carts and customers, messages, campaigns and influencers, occasions, and the other tools.
 *
 * admin.js calls init({ api, toast, can }) once, show({ auto }) when the tab opens (and every 15 s while open: nothing
 * is fetched unless a minute has passed), onLang(isOpen) on a language switch and reset() on signing out. Until admin.js
 * is wired (the [MERGE] issue's list), the tab looks after itself: it opens when the menu's «التسويق» is chosen (#dash's
 * data-screen) and asks the server with the signed-in token. Server: src/marketing-routes.js.
 */
window.AdminMarketing = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const SUBS = ['overview', 'visitors', 'carts', 'messages', 'campaigns', 'occasions', 'tools'];
  /** Where a campaign link is posted (src/marketing-links.js PLACES), in the picture's order. */
  const PLACES = ['ig-post', 'ig-ad', 'tiktok', 'fb-ad', 'influencer', 'wa-status', 'flyer'];
  const CHANNELS = ['instagram', 'facebook', 'tiktok', 'google', 'direct', 'influencer', 'print', 'other'];
  /**
   * The path to purchase's rows: [step, n, width %, drop % or null]. The drop from the step before, when fewer reached
   * it. «دفعوا» (#170): orders still within their hold haven't stopped, so its drop is only the orders cancelled for not
   * paying (`more.expired`) of those placed.
   */
  function funnelRows(funnel, more) {
    const top = Math.max(1, ...(funnel || []).map(([, n]) => n));
    return (funnel || []).map(([step, n], i) => {
      const prev = i ? funnel[i - 1][1] : null;
      let drop = prev && n < prev ? Math.round(100 - (n / prev) * 100) : null;
      if (step === 'paid' && more) drop = prev && more.expired ? Math.round((Math.min(more.expired, prev) / prev) * 100) : null;
      return [step, n, Math.max(n ? 3 : 0, Math.round((n / top) * 100)), drop];
    });
  }
  /** Seconds as «٢ د ٤٠ ث» / "2 m 40 s" (numbers through `num`). */
  function duration(s, num, ar) {
    const m = Math.floor((Number(s) || 0) / 60);
    const r = (Number(s) || 0) % 60;
    return ar ? `${m ? `${num(m)} د ` : ''}${num(r)} ث` : `${m ? `${m} m ` : ''}${r} s`;
  }
  /** A counted page's words: [key, params] for t() (a product's name, a category's id). */
  function pageWords(page, productName) {
    const [p, id] = String(page).split(':');
    if (p === '/product' && id) return ['mkt.page.productOf', { name: productName(id) || id }];
    if (p === '/designs' && id) return ['mkt.page.designsOf', { cat: id }];
    return [`mkt.page.${p === '/' ? 'home' : p.replace(/^\//, '')}`, {}];
  }
  /** How long ago, in the words of «آخر تعديل»: [key, { n }] (hours under a day, then yesterday, then days). */
  function agoOf(iso, now = Date.now()) {
    const h = Math.max(0, Math.floor((now - Date.parse(iso)) / 3600e3));
    if (h < 1) return ['mkt.ago.now', {}];
    if (h < 24) return ['mkt.ago.hours', { n: h }];
    const d = Math.floor(h / 24);
    return d === 1 ? ['mkt.ago.yesterday', {}] : ['mkt.ago.days', { n: d }];
  }
  const helpers = { funnelRows, duration, pageWords, agoOf, SUBS, CHANNELS, PLACES };
  if (typeof document === 'undefined') return { helpers };

  // ==================== The screen ====================
  let H = null; // the host: api, toast, can
  let wired = false; // admin.js called init
  const st = { sub: 'overview', period: 'month', from: '', to: '', data: null, key: '', loadedAt: 0, failed: false, settings: null, products: null, saving: false, cust: null, custKey: '', custAt: 0, links: null, linksKey: '', linksAt: 0, made: null, form: { target: 'home', place: 'ig-post', campaign: '', partner: '' }, partnerForm: null, busy: false, msgs: null, msgsAt: 0, mq: '', offer: { aud: 'all', gov: '', email: true, wa: true, text: '' }, openOffer: null, offerList: null, occ: null, occAt: 0, designCounts: null, occEdit: null };
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const ar = () => P().lang === 'ar';
  const num = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : P().num(n));
  const money = (n) => P().money(Number(n) || 0);
  const pct = (n) => { const v = num(n); return v === '—' ? v : ar() ? `${v}٪` : `${v}%`; };
  const S = () => window.AdminStats && window.AdminStats.helpers;
  const section = () => $('tab-marketing');
  const isOwner = () => Boolean(H && H.can && H.can('approvals'));
  const PHONE = '(max-width: 600px)';
  const phone = () => typeof window.matchMedia === 'function' && window.matchMedia(PHONE).matches;
  const line = (v) => `<bdi dir="auto">${esc(v)}</bdi>`;
  // (Between numbers: English keeps « · »; Arabic says «، », the site's wording rule: no «·» next to a number.)
  const SEP = () => (ar() ? '، ' : ' · ');

  // ---------- Data ----------
  const range = () => S().rangeOf(st.period, { from: st.from, to: st.to });
  function query(r, prev) {
    const q = new URLSearchParams();
    if (r.from) q.set('from', r.from);
    if (r.to) q.set('to', r.to);
    if (prev) { q.set('pfrom', prev.from); q.set('pto', prev.to); }
    return q.toString();
  }
  async function load(force) {
    const r = range();
    const key = query(r, S().previousOf(st.period, r));
    if (!force && st.data && st.key === key && Date.now() - st.loadedAt < 60000) return;
    try {
      st.data = await H.api(`/api/admin/marketing?${key}`);
      st.key = key;
      st.loadedAt = Date.now();
      st.failed = false;
    } catch (e) {
      st.failed = true;
    }
    if (!st.products) {
      // (The products' names for the most visited pages: the site's own list.)
      try { st.products = new Map(((await P().api('/api/products')).products || []).map((p) => [p.id, p.name])); } catch (e) { st.products = new Map(); }
    }
  }
  /** «السلات والعملاء»'s numbers for the period (stage 2). */
  async function loadCustomers(force) {
    const key = query(range());
    if (!force && st.cust && st.custKey === key && Date.now() - st.custAt < 60000) return;
    try {
      st.cust = await H.api(`/api/admin/marketing/customers?${key}`);
      st.custKey = key;
      st.custAt = Date.now();
      st.failed = false;
    } catch (e) {
      st.failed = true;
    }
  }
  /** «الحملات والمؤثرين»'s links, influencers and campaigns for the period (stage 3). */
  async function loadLinks(force) {
    const key = query(range());
    if (!force && st.links && st.linksKey === key && Date.now() - st.linksAt < 60000) return;
    try {
      st.links = await H.api(`/api/admin/marketing/links?${key}`);
      st.linksKey = key;
      st.linksAt = Date.now();
      st.failed = false;
    } catch (e) {
      st.failed = true;
    }
    if (!st.products) {
      try { st.products = new Map(((await P().api('/api/products')).products || []).map((p) => [p.id, p.name])); } catch (e) { st.products = new Map(); }
    }
  }
  /** «الرسائل»'s numbers, offers and consent record (stage 4). */
  async function loadMessages(force) {
    if (!force && st.msgs && Date.now() - st.msgsAt < 60000) return;
    try {
      st.msgs = await H.api(`/api/admin/marketing/messages${st.mq ? `?q=${encodeURIComponent(st.mq)}` : ''}`);
      st.msgsAt = Date.now();
      st.failed = false;
    } catch (e) {
      st.failed = true;
    }
    if (!st.settings) await loadSettings();
  }
  /** «المواسم»: the occasions, and how many ready designs each category has (stage 5). */
  async function loadOccasions(force) {
    if (!force && st.occ && Date.now() - st.occAt < 60000) return;
    try {
      st.occ = await H.api('/api/admin/marketing/occasions');
      st.occAt = Date.now();
      st.failed = false;
    } catch (e) {
      st.failed = true;
    }
    if (!st.designCounts) {
      try {
        const lib = await P().api('/api/library');
        st.designCounts = new Map();
        for (const d of lib.designs || []) st.designCounts.set(d.category, (st.designCounts.get(d.category) || 0) + 1);
        st.designCats = lib.categories || [];
      } catch (e) { st.designCounts = new Map(); st.designCats = []; }
    }
    if (!st.products) {
      try { st.products = new Map(((await P().api('/api/products')).products || []).map((p) => [p.id, p.name])); } catch (e) { st.products = new Map(); }
    }
  }
  /** The open inner tab's numbers, again. */
  const reloadSub = (force) => (st.sub === 'carts' ? loadCustomers(force) : st.sub === 'campaigns' ? loadLinks(force) : st.sub === 'messages' ? loadMessages(force) : st.sub === 'occasions' ? loadOccasions(force) : load(force));
  async function loadSettings() {
    try { st.settings = await H.api('/api/admin/marketing/settings'); } catch (e) { st.settings = st.settings || null; }
  }
  const productName = (id) => { const n = st.products && st.products.get(id); return n ? P().tr(n) : ''; };

  // ---------- Parts ----------
  function tabs() {
    // (#183: on a phone the strip scrolls; a soft edge with «‹» / «›» shows on a side that has more. The arrows are
    // for the finger only: the tabs themselves are the keyboard's way.)
    return `<div class="mk-tabs-wrap mk-strip-wrap"><div class="mk-tabs" data-mk-strip="tabs" role="tablist" aria-label="${esc(t('sh.marketing'))}">${SUBS.map((s) => `<button type="button" role="tab" class="${st.sub === s ? 'on' : ''}" aria-selected="${st.sub === s}" data-mk-sub="${s}">${esc(t('mkt.tab.' + s))}</button>`).join('')}</div>${stripArrow('left')}${stripArrow('right')}</div>`;
  }
  // (#208: dir="ltr": «‹» / «›» are mirrored characters, so on an Arabic page «‹» was drawn as «›», pointing away from the
  // hidden tabs, and flex-start put it on the faded side, over a tab's letters. Left to right, each points to its own side.)
  const stripArrow = (side) => `<button type="button" class="mk-tabs-arr" data-mk-arr="${side}" dir="ltr" tabindex="-1" aria-hidden="true" hidden>${side === 'left' ? '‹' : '›'}</button>`;
  // ---------- Strips that scroll on a phone: the inner tabs and the period chips (#183) ----------
  // Drawn again with the tab: each starts where it was, then its chosen one slides into view if it isn't.
  const TAB_EDGE = 48; // (room left for the arrow's soft edge, 44 px)
  const stripLeft = {};
  const items = (strip) => [...strip.querySelectorAll('button')];
  function stripArrows(strip) {
    const wrap = strip.parentElement;
    const s = strip.getBoundingClientRect();
    const rs = items(strip).map((b) => b.getBoundingClientRect());
    const more = { left: rs.some((r) => r.left < s.left - 1), right: rs.some((r) => r.right > s.right + 1) };
    for (const side of ['left', 'right']) { const a = wrap.querySelector(`[data-mk-arr="${side}"]`); if (a) a.hidden = !more[side]; }
  }
  /** Moves the strip so that `btn` is wholly in view, clear of the soft edges. */
  function stripShow(strip, btn, smooth) {
    const s = strip.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    let d = 0;
    if (r.left < s.left + TAB_EDGE) d = r.left - s.left - TAB_EDGE;
    else if (r.right > s.right - TAB_EDGE) d = r.right - s.right + TAB_EDGE;
    if (d) strip.scrollBy({ left: d, behavior: smooth ? 'smooth' : 'auto' });
  }
  function fitTabs() {
    if (!section()) return;
    for (const strip of section().querySelectorAll('[data-mk-strip]')) {
      const k = strip.dataset.mkStrip;
      strip.scrollLeft = stripLeft[k] || 0;
      const on = strip.querySelector('.on');
      if (on) stripShow(strip, on, typeof strip.scrollBy === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      stripArrows(strip);
      strip.addEventListener('scroll', () => { stripLeft[k] = strip.scrollLeft; stripArrows(strip); }, { passive: true });
    }
  }
  /** «‹» / «›»: one item more towards that side, in the strip the arrow belongs to. */
  function stripStep(arrow) {
    const side = arrow.dataset.mkArr;
    const strip = arrow.parentElement.querySelector('[data-mk-strip]');
    const s = strip.getBoundingClientRect();
    const btns = items(strip);
    const cut = side === 'left'
      ? btns.filter((b) => b.getBoundingClientRect().left < s.left + TAB_EDGE - 1).sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left)[0]
      : btns.filter((b) => b.getBoundingClientRect().right > s.right - TAB_EDGE + 1).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)[0];
    if (cut) stripShow(strip, cut, true);
  }
  function periodBar() {
    const chips = ['today', 'week', 'month', 'quarter', 'year', 'custom'].map((p) => `<button type="button" class="na-chip${st.period === p ? ' on' : ''}" aria-pressed="${st.period === p}" data-mk-period="${p}">${esc(t('st.period.' + p))}</button>`).join('');
    const custom = st.period === 'custom'
      ? `<span class="st-custom"><label>${esc(t('st.from'))} <input type="date" data-mk-day="from" value="${esc(st.from)}"></label><label>${esc(t('st.to'))} <input type="date" data-mk-day="to" value="${esc(st.to)}"></label></span>`
      : '';
    return `<div class="st-bar"><div class="mk-strip-wrap mk-periods-wrap"><div class="na-chips st-periods" data-mk-strip="periods" role="group" aria-label="${esc(t('st.periodAria'))}">${chips}</div>${stripArrow('left')}${stripArrow('right')}</div>${custom}<button type="button" class="btn btn-sm st-excel" data-mk-excel>⬇ ${esc(t('st.excel'))}</button></div>`;
  }
  /** "↑ 18% vs last month" under a tile (as «الإحصائيات»); `points` for a share (↑ 0.4 points). */
  function moveText(key, first) {
    const d = st.data;
    const cur = d.totals[key];
    const before = d.previous && d.previous.totals ? d.previous.totals[key] : null;
    if (before == null || cur == null) return '';
    // (Visitors before the counter started: nothing to compare with, not "0 before".)
    if (VISITOR_KEYS.includes(key) && (!d.since || d.previous.to < d.since)) return '';
    const dir = cur > before ? 'up' : cur < before ? 'down' : 'same';
    if (dir === 'same') return first ? `<i class="st-same">${esc(t('st.same.' + st.period))}</i>` : '';
    const arrow = dir === 'up' ? '↑' : '↓';
    // (A new customer costing less is good news.)
    const cls = (dir === 'up') !== (key === 'cac') ? 'st-good' : 'st-bad';
    const vs = first ? ` ${t('st.vs.' + st.period)}` : '';
    if (key === 'bought') return `<i class="${cls}">${esc(`${arrow} ${t('mkt.points', { n: num(Math.round(Math.abs(cur - before) * 10) / 10) })}${vs}`)}</i>`;
    if (!before) return `<i class="${cls}">${esc(`${arrow} ${t('st.before', { n: key === 'sales' || key === 'avgOrder' ? money(before) : num(before) })}`)}</i>`;
    return `<i class="${cls}">${esc(`${arrow} ${pct(Math.round(Math.abs((cur - before) / before) * 100))}${vs}`)}</i>`;
  }
  const VISITOR_KEYS = ['visits', 'uniques', 'bought'];
  const tile = (key, big, label, extra = '', cls = '') => `<div class="st-tile${cls ? ` ${cls}` : ''}" data-mk-tile="${key}"><b>${big}</b><span>${esc(label)}</span>${extra}</div>`;
  const note = (text) => `<i class="st-same">${esc(text)}</i>`;
  function overviewTiles() {
    const T = st.data.totals;
    return `<div class="st-tiles">
      ${tile('visits', esc(num(T.visits)), t('mkt.tile.visits'), moveText('visits', true))}
      ${tile('uniques', esc(num(T.uniques)), t('mkt.tile.uniques'), moveText('uniques', true))}
      ${tile('paidOrders', `${esc(num(T.paidOrders))} <small class="mk-small">${esc(t('mkt.tile.paidOrdersSmall'))}</small>`, t('mkt.tile.bought', { p: pct(T.bought) }), moveText('bought', false))}
      ${tile('sales', esc(money(T.sales)), t('mkt.tile.sales'), moveText('sales', false), 'money')}
      ${tile('avgOrder', esc(money(T.avgOrder)), t('mkt.tile.avgOrder'), moveText('avgOrder', false), 'money')}
      ${tile('newCustomers', esc(num(T.newCustomers)), t('mkt.tile.newCustomers'), moveText('newCustomers', false))}
      ${'spend' in T ? spendTiles(T) : ''}
    </div>`;
  }
  /** The cost of a new customer and the return on ads (stage 3; Management only: the server sends them to it alone). */
  function spendTiles(T) {
    const cac = T.cac == null ? '—' : money(T.cac);
    const roas = T.roas == null ? '—' : t('mkt.s.times', { n: num(T.roas) });
    return `${tile('cac', esc(cac), t('mkt.s.cac'), T.cac == null ? note(t('mkt.s.noSpend')) : `${moveText('cac', false)}${note(t('mkt.s.cacNote', { s: money(T.spend), n: num(T.newCustomers) }))}`, 'money')}
      ${tile('roas', esc(roas), t('mkt.s.roas'), T.roas == null ? '' : note(t('mkt.s.roasNote', { n: num(T.roas) })), 'money')}`;
  }
  const box = (key, title, sub, body) => `<div class="st-box" data-mk-box="${key}"><h3>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</h3>${body}</div>`;
  const li = (a, b, cls = '') => `<div class="st-li"><span>${a}</span><b class="${cls}">${b}</b></div>`;
  const none = (k) => `<p class="muted small st-none">${esc(t(k))}</p>`;
  function funnel() {
    const more = st.data.funnelMore || null;
    // (#170: beside «دفعوا», the orders still within their hold: waiting for the money, not stopped.)
    const waiting = (step) => (step === 'paid' && more && more.waiting ? `<span class="st-amber" data-mk-waiting>${esc(t('mkt.fun.waiting', { n: num(more.waiting) }))}</span>` : '');
    const rows = funnelRows(st.data.funnel, more).map(([step, n, w, drop]) => `<div class="mk-fun-r" data-mk-step="${step}"><span class="mk-fun-l">${esc(t('mkt.fun.' + step))}</span><span class="mk-fun-track"><i style="width:${w}%"></i></span><b>${esc(num(n))}</b><small>${drop == null ? '' : `<span class="${drop >= 50 ? 'st-red' : 'st-amber'}">${esc(t('mkt.fun.drop', { p: pct(drop) }))}</span>`}${drop != null && waiting(step) ? SEP() : ''}${waiting(step)}</small></div>`).join('');
    const T = st.data.totals;
    const unseen = more && more.unseen ? `<p class="small mk-fun-unseen" data-mk-unseen>${esc(P().plural('mkt.fun.unseen', more.unseen))}</p>` : '';
    const foot = `${t('mkt.fun.note')}${T.expired ? ` ${P().plural('mkt.fun.expired', T.expired)}` : ''}`;
    return box('funnel', t('mkt.fun.title'), t('mkt.fun.sub', { when: t('mkt.when.' + st.period) }), `<div class="mk-fun">${rows}</div>${unseen}<p class="small muted mk-fun-foot">${esc(foot)}</p>`);
  }
  const chName = (c) => t('mkt.ch.' + c);
  const chSub = (r) => t(r.channel === 'google' && r.paidVisits ? 'mkt.chs.googlePaid' : 'mkt.chs.' + r.channel);
  function sources() {
    const rows = st.data.channels.map((r) => li(`${esc(chName(r.channel))} <small class="muted">${esc(chSub(r))}</small>`, `<bdi>${esc(P().plural('mkt.nVisits', r.visits))}</bdi>${SEP()}<bdi>${esc(money(r.sales))}</bdi>`)).join('');
    return box('sources', t('mkt.src.title'), t('mkt.src.sub'), rows || none('mkt.none.visits'));
  }
  function campaigns() {
    const list = st.data.campaigns.filter((c) => c.sales > 0);
    const rows = list.map((c) => li(`${line(c.campaign)} <small class="muted">(${esc(chName(c.channel))})</small>`, esc(money(c.sales)))).join('');
    return box('campaigns', t('mkt.camp.title'), t('mkt.camp.sub'), rows || none('mkt.none.campaigns'));
  }
  /** «دوّروا عليها ومش لاقيينها» (stage 2): searches in the site that found nothing, most asked first. */
  function noResults() {
    const rows = (st.data.noResults || []).slice(0, 5).map((r) => li(line(r.words), esc(P().plural('mkt.times', r.times)))).join('');
    return box('noResults', t('mkt.nores.title'), t('mkt.nores.sub'), rows || none('mkt.none.noResults'));
  }
  function overview() {
    return `${overviewTiles()}<div class="st-two">${funnel()}${sources()}</div><div class="st-two mk-even">${campaigns()}${noResults()}</div>`;
  }
  function countriesNote() {
    const T = st.data.totals;
    let names = null;
    try { names = new Intl.DisplayNames([ar() ? 'ar' : 'en'], { type: 'region' }); } catch (e) { names = null; }
    if (T.egypt == null) return '';
    const others = (st.data.countries || []).filter((c) => c.code !== 'EG' && c.code !== 'XX').slice(0, 2);
    const rest = Math.max(0, Math.round((100 - T.egypt - others.reduce((n, c) => n + c.share, 0)) * 10) / 10);
    const parts = others.map((c) => `${names ? names.of(c.code) : c.code} ${pct(c.share)}`);
    if (rest > 0) parts.push(`${t('mkt.others')} ${pct(rest)}`);
    return parts.length ? note(parts.join(SEP())) : '';
  }
  function visitorTiles() {
    const T = st.data.totals;
    return `<div class="st-tiles">
      ${tile('visits', esc(num(T.visits)), t('mkt.tile.visits'))}
      ${tile('uniques', esc(num(T.uniques)), t('mkt.tile.uniques'))}
      ${tile('views', esc(num(T.views)), t('mkt.tile.views'))}
      ${tile('perVisit', esc(num(T.perVisit)), t('mkt.tile.perVisit'))}
      ${tile('mobile', esc(pct(T.mobile)), t('mkt.tile.mobile'), T.visits ? note(t('mkt.tile.mobileNote', { d: pct(T.desktop), t: pct(T.tablet) })) : '')}
      ${tile('egypt', esc(pct(T.egypt)), t('mkt.tile.egypt'), countriesNote())}
      ${tile('wa', esc(num(T.waClicks)), t('mkt.tile.wa'), T.waOrders ? note(t('mkt.tile.waOrders', { n: num(T.waOrders) })) : '')}
      ${tile('duration', esc(duration(T.avgDuration, num, ar())), t('mkt.tile.duration'))}
    </div>`;
  }
  function sourcesTable() {
    const d = st.data;
    const T = d.totals;
    const cols = ['source', 'visits', 'uniques', 'paidOrders', 'bought', 'sales', 'newCustomers'];
    if (!d.channels.length) return `<h3 class="st-h">${esc(t('mkt.table.title'))}</h3><div class="st-box">${none('mkt.none.visits')}</div>`;
    const cells = (r) => [num(r.visits), num(r.uniques), num(r.paidOrders), pct(r.bought), money(r.sales), num(r.newCustomers)];
    if (phone()) {
      const pair = (k, v) => `<span class="st-pair"><small>${esc(t('mkt.col.' + k))}</small><b>${esc(v)}</b></span>`;
      const cards = d.channels.map((r) => `<div class="st-card" data-mk-ch="${r.channel}"><span class="st-card-h"><b>${esc(chName(r.channel))}</b><small class="muted">${esc(chSub(r))}</small></span><span class="st-card-g">${cells(r).map((v, i) => pair(cols[i + 1], v)).join('')}</span></div>`).join('');
      return `<h3 class="st-h">${esc(t('mkt.table.title'))}</h3><div class="st-cards" data-mk-part="sources">${cards}<div class="st-card mk-total"><span class="st-card-h"><b>${esc(t('mkt.total'))}</b></span><span class="st-card-g">${[num(T.visits), num(T.uniques), num(T.paidOrders), pct(T.bought), money(T.sales), num(T.newCustomers)].map((v, i) => pair(cols[i + 1], v)).join('')}</span></div></div>`;
    }
    const head = cols.map((c) => `<th>${esc(t('mkt.col.' + c))}</th>`).join('');
    const body = d.channels.map((r) => `<tr data-mk-ch="${r.channel}"><td><b>${esc(chName(r.channel))}</b><br><small class="muted">${esc(chSub(r))}</small></td>${cells(r).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('');
    const foot = `<tr><td><b>${esc(t('mkt.total'))}</b></td>${[num(T.visits), num(T.uniques), num(T.paidOrders), pct(T.bought), money(T.sales), num(T.newCustomers)].map((v) => `<td><b>${esc(v)}</b></td>`).join('')}</tr>`;
    return `<h3 class="st-h">${esc(t('mkt.table.title'))}</h3><div class="st-tablewrap" data-mk-part="sources"><table class="st-table mk-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table></div>`;
  }
  function topPages() {
    const rows = (st.data.pages || []).slice(0, 5).map((p) => { const [k, prm] = pageWords(p.page, productName); return li(line(t(k, prm)), esc(num(p.views))); }).join('');
    return box('pages', t('mkt.pages.title'), '', rows || none('mkt.none.visits'));
  }
  /** «منتجات بتتفتح كتير وبتتباع قليل» (stage 2): openings against paid orders, the lowest share first. */
  function viewsBox() {
    const list = st.data.views || [];
    const tag = (r) => `<em class="st-tag ${r.low ? 't-red' : 't-green'}">${esc(t(r.low ? 'mkt.vs.low' : 'mkt.vs.ok'))}</em>`;
    let body;
    if (!list.length) body = none('mkt.none.views');
    else if (phone()) body = list.map((r) => `<div class="st-li mk-vs" data-mk-vs="${esc(r.id)}"><span>${line(productName(r.id) || r.id)}<small class="muted"> ${esc(t('mkt.vs.line', { v: num(r.views), b: num(r.bought) }))}</small></span><b>${esc(pct(r.rate))} ${tag(r)}</b></div>`).join('');
    else body = `<div class="st-tablewrap flat"><table class="st-table mk-table"><thead><tr><th>${esc(t('mkt.vs.product'))}</th><th>${esc(t('mkt.vs.views'))}</th><th>${esc(t('mkt.vs.bought'))}</th><th>${esc(t('mkt.vs.rate'))}</th><th></th></tr></thead><tbody>${list.map((r) => `<tr data-mk-vs="${esc(r.id)}"><td>${line(productName(r.id) || r.id)}</td><td>${esc(num(r.views))}</td><td>${esc(num(r.bought))}</td><td>${esc(pct(r.rate))}</td><td>${tag(r)}</td></tr>`).join('')}</tbody></table></div>`;
    return box('views', t('mkt.vs.title'), t('mkt.vs.sub'), body);
  }
  function visitors() {
    return `${visitorTiles()}${sourcesTable()}<div class="st-two mk-gap">${viewsBox()}${topPages()}</div><div class="mk-note" data-mk-note>${t('mkt.how')}</div>`;
  }
  // ---------- «السلات والعملاء» (stage 2, picture m3) ----------
  function carts() {
    const d = st.cust;
    if (!d) return `<p class="na-loading">${esc(t('st.loading'))}</p>`;
    const C = d.carts;
    const U = d.customers;
    const cartTiles = `<div class="st-tiles${C.afterReminder ? '' : ' mk-three'}">
      ${tile('open', esc(num(C.open)), t('mkt.c.open'), C.open ? note(t('mkt.c.in', { v: money(C.openValue) })) : '')}
      ${tile('abandoned', esc(num(C.abandoned)), t('mkt.c.abandoned', { when: t('mkt.when.' + st.period) }), C.abandoned ? note(t('mkt.c.in', { v: money(C.abandonedValue) })) : '')}
      ${C.afterReminder ? tile('afterReminder', esc(num(C.afterReminder.orders)), t('mkt.c.afterReminder'), note(t('mkt.c.afterSales', { v: money(C.afterReminder.sales) })), 'money') : ''}
      ${tile('avgCart', esc(money(C.avgCart)), t('mkt.c.avg'), '', 'money')}
    </div>`;
    const ago = (iso) => { const [k, p] = agoOf(iso); return p.n != null ? P().plural(k, p.n) : t(k); };
    const whoCell = (r) => (r.who === 'account'
      ? `<b>${line(r.name || t('mkt.c.someone'))}</b><br><small class="muted">${esc(t('mkt.c.signed'))}${r.phone ? `${SEP()}<bdi dir="ltr">${esc(r.phone)}</bdi>` : ''}</small>`
      : `<b>${esc(t('mkt.c.guest'))}</b>`);
    const items = (r) => line(r.items.slice(0, 4).map((x) => P().tr(x) || x).join(ar() ? '، ' : ', ') + (r.items.length > 4 ? ' …' : ''));
    // (Stage 4, the «الرسائل» column: agreed or not, the reminder, and the team's WhatsApp button with the text ready.)
    const msgTag = (r) => (r.who !== 'account' ? '—' : r.consent === 'on' ? `<em class="st-tag t-green">${esc(t('mkt.m.agreed'))}</em>` : `<em class="st-tag t-grey">${esc(t('mkt.m.notAgreed'))}</em>`);
    const msgState = (r) => {
      if (r.who !== 'account') return `<span class="muted small">${esc(t('mkt.c.guestNote'))}</span>`;
      if (r.consent !== 'on') return `<span class="muted small">${esc(t('mkt.c.cantSend'))}</span>`;
      const said = r.reminder === 'sent' ? `<span class="st-good small">✓ ${esc(t('mkt.c.rem.sent'))}</span>` : r.reminder ? `<span class="muted small">${esc(t('mkt.c.rem.' + r.reminder))}</span>` : '';
      const wa = r.wa ? ` <a class="btn btn-sm mk-wa-btn${r.waDone ? ' done' : ''}" href="${esc(r.wa)}" target="_blank" rel="noopener" data-mk-cartwa="${esc(r.key)}">${r.waDone ? '✓ ' : ''}${esc(t('mkt.m.wa'))}</a>` : '';
      return `${said}${wa}`;
    };
    let list;
    if (!C.list.length) list = none('mkt.none.carts');
    else if (phone()) list = `<div class="st-cards flat">${C.list.map((r) => `<div class="st-card" data-mk-cart="${r.who}"><span class="st-card-h"><span>${whoCell(r)}</span><b>${esc(money(r.value))}</b></span><span class="st-card-sub">${items(r)}${SEP()}${esc(ago(r.last))}</span><span class="st-card-sub mk-cart-msg">${r.who === 'account' ? `${msgTag(r)} ` : ''}${msgState(r)}</span></div>`).join('')}</div>`;
    else list = `<div class="st-tablewrap flat"><table class="st-table mk-table"><thead><tr><th>${esc(t('mkt.c.who'))}</th><th>${esc(t('mkt.c.items'))}</th><th>${esc(t('mkt.c.value'))}</th><th>${esc(t('mkt.c.last'))}</th><th>${esc(t('mkt.c.msgs'))}</th><th></th></tr></thead><tbody>${C.list.map((r) => `<tr data-mk-cart="${r.who}"><td>${whoCell(r)}</td><td>${items(r)}</td><td>${esc(money(r.value))}</td><td>${esc(ago(r.last))}</td><td>${msgTag(r)}</td><td class="mk-cart-msg">${msgState(r)}</td></tr>`).join('')}</tbody></table></div>`;
    const rough = U.rough ? ` <em class="st-tag t-grey">${esc(t('mkt.u.rough'))}</em>` : '';
    const custTiles = `<div class="st-tiles">
      ${tile('avgOrder', esc(money(U.avgOrder)), t('mkt.tile.avgOrder'), '', 'money')}
      ${tile('perCustomer', esc(num(U.perCustomer)), t('mkt.u.per'), note(t('mkt.u.since')))}
      ${tile('repeat', esc(pct(U.repeat)), t('mkt.u.repeat'), note(t('mkt.u.repeatNote')))}
      ${tile('newReturning', `${esc(num(U.newOrders))} / ${esc(num(U.returningOrders))}`, t('mkt.u.newReturning'))}
      ${tile('ltvSales', `${esc(money(U.ltvSales))}${rough}`, t('mkt.u.ltvSales'), note(t('mkt.u.ltvSalesNote')), 'money')}
      ${'ltvProfit' in U ? tile('ltvProfit', `${esc(money(U.ltvProfit))} <em class="st-tag t-grey">${esc(t('mkt.u.mgmt'))}</em>${rough}`, t('mkt.u.ltvProfit'), note(t('mkt.u.ltvProfitNote')), 'money') : ''}
      ${tile('customers', esc(num(U.customers)), t('mkt.u.total'))}
    </div>`;
    const top = U.top.map((c) => li(line(c.name || t('mkt.c.someone')), esc(`${P().plural('mkt.u.orders', c.orders)}${SEP()}${money(c.sales)}`))).join('');
    const govName = (g) => (g.id === 'rest' ? t('mkt.u.govRest') : g.id === 'other' || !g.name ? t('mkt.u.govNone') : P().tr(g.name));
    const govs = U.governorates.map((g) => li(esc(govName(g)), esc(pct(g.share)))).join('');
    return `<h3 class="st-h">${esc(t('mkt.c.title'))}</h3>${cartTiles}
      ${box('abandoned', t('mkt.c.listTitle'), t('mkt.c.listSub'), list)}
      <h3 class="st-h mk-gap2">${esc(t('mkt.u.title'))}</h3>${custTiles}
      <div class="st-two">${box('top', t('mkt.u.top'), t('mkt.u.topSub'), top || none('mkt.none.customers'))}${box('governorates', t('mkt.u.gov'), t('mkt.u.govSub', { when: t('mkt.when.' + st.period) }), govs || none('mkt.none.customers'))}</div>
      <div class="mk-note" data-mk-note>${t('mkt.u.note')}</div>`;
  }

  // ---------- «الرسائل» (stage 4, picture m4) ----------
  const when = (iso) => {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '—';
    const loc = ar() ? 'ar-EG' : 'en-GB';
    return `${d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' })}${ar() ? '، ' : ', '}${d.toLocaleTimeString(loc, { hourCycle: 'h12', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' })}`;
  };
  const govLabel = (g) => (g && g.name ? P().tr(g.name) : t('mkt.u.govNone'));
  /** How many an offer would go to now, with the chips chosen. */
  function audienceN() {
    const A = st.msgs.audience;
    if (st.offer.aud === 'gov') { const g = A.govs.find((x) => x.id === st.offer.gov); return g ? g.n : 0; }
    return A[st.offer.aud] || 0;
  }
  function offerBox() {
    const M = st.msgs;
    const A = M.audience;
    const O = st.offer;
    const chip = (attr, val, on, label, disabled) => `<button type="button" class="mk-chip${on ? ' on' : ''}" aria-pressed="${on}" ${attr}="${val}"${disabled ? ' disabled' : ''}>${esc(label)}</button>`;
    const auds = [
      chip('data-mk-aud', 'all', O.aud === 'all', t('mkt.m.aud.all', { n: num(A.all) })),
      chip('data-mk-aud', 'bought', O.aud === 'bought', t('mkt.m.aud.bought', { n: num(A.bought) })),
      chip('data-mk-aud', 'idle90', O.aud === 'idle90', t('mkt.m.aud.idle90', { n: num(A.idle90) })),
      chip('data-mk-aud', 'gov', O.aud === 'gov', O.aud === 'gov' && O.gov ? `${govLabel(A.govs.find((g) => g.id === O.gov))} (${num(audienceN())})` : t('mkt.m.aud.gov')),
    ].join('');
    const govPick = O.aud === 'gov'
      ? `<select data-mk-gov aria-label="${esc(t('mkt.m.aud.gov'))}"><option value="">${esc(t('mkt.m.govPick'))}</option>${A.govs.map((g) => `<option value="${esc(g.id)}"${g.id === O.gov ? ' selected' : ''}>${esc(`${govLabel(g)} (${num(g.n)})`)}</option>`).join('')}</select>`
      : '';
    const ways = [
      chip('data-mk-way', 'email', O.email && M.emailReady, t('mkt.m.byEmail'), !M.emailReady),
      chip('data-mk-way', 'wa', O.wa, t('mkt.m.byWa')),
    ].join('');
    const n = audienceN();
    const ready = M.licence && O.text.trim().length >= 2 && n > 0 && ((O.email && M.emailReady) || O.wa) && !st.busy;
    return box('offer', t('mkt.m.offer'), '', `<form class="mk-form" data-mk-oform novalidate>
      <label>${esc(t('mkt.m.who'))}</label><div class="mk-chips" role="group">${auds}</div>${govPick}
      <label>${esc(t('mkt.m.how'))}</label><div class="mk-chips" role="group">${ways}</div>${M.emailReady ? '' : `<p class="small muted">${esc(t('mkt.m.noEmail'))}</p>`}
      <label for="mk-o-text">${esc(t('mkt.m.text'))}</label><textarea id="mk-o-text" data-mk-otext rows="4" maxlength="1000" dir="auto" placeholder="${esc(t('mkt.m.textPh'))}">${esc(O.text)}</textarea>
      <div class="mk-stopline">${esc(t('mkt.m.stopAdded'))}</div>
      <div class="mk-form-btns"><button type="submit" class="btn btn-primary"${ready ? '' : ' disabled'}>${esc(P().plural('mkt.m.sendTo', n))}</button> <button type="button" class="btn" data-mk-otest${M.licence && O.text.trim().length >= 2 && !st.busy ? '' : ' disabled'}>${esc(t('mkt.m.test'))}</button></div>
      <p class="small st-red" data-mk-oerr hidden></p>
    </form>${M.offers.length ? `<h4 class="mk-sub-h">${esc(t('mkt.m.sent'))}</h4>${M.offers.map(offerRow).join('')}` : ''}`);
  }
  function offerRow(o) {
    const first = o.text.split('\n')[0];
    const parts = [];
    if (o.email) parts.push(t('mkt.m.emailProgress', { done: num(o.sent), total: num(o.total) }) + (o.next < o.total ? ` ${t('mkt.m.going')}` : ''));
    if (o.wa) parts.push(t('mkt.m.waProgress', { done: num(o.waDone), total: num(o.total) }));
    const open = st.openOffer === o.id;
    let list = '';
    if (open && st.offerList && st.offerList.id === o.id) {
      list = st.offerList.list.length ? `<div class="mk-walist">${st.offerList.list.map((r) => `<div class="mk-waline" data-mk-waline="${esc(r.key)}"><span><b>${line(r.name || t('mkt.c.someone'))}</b> <bdi dir="ltr" class="muted small">${esc(r.phone)}</bdi></span><span>${r.on ? `<a class="btn btn-sm mk-wa-btn${r.done ? ' done' : ''}" href="${esc(r.wa)}" target="_blank" rel="noopener" data-mk-owa="${esc(r.key)}">${r.done ? '✓ ' : ''}${esc(t('mkt.m.wa'))}</a> <button type="button" class="btn btn-sm" data-mk-stop="${esc(r.key)}">${esc(t('mkt.m.markStop'))}</button>` : `<em class="st-tag t-red">${esc(t('mkt.m.stopped'))}</em>`}</span></div>`).join('')}</div>` : none('mkt.m.noWaList');
    }
    return `<div class="mk-offer" data-mk-offer="${esc(o.id)}"><div class="mk-offer-h"><span><b>${line(first.length > 60 ? `${first.slice(0, 58)}…` : first)}</b><br><small class="muted">${esc(when(o.at))}${SEP()}${esc(parts.join(SEP()))}</small></span>${o.wa ? `<button type="button" class="btn btn-sm" data-mk-olist="${esc(o.id)}" aria-expanded="${open}">${esc(t(open ? 'mkt.m.hideList' : 'mkt.m.waList'))}</button>` : ''}</div>${list}</div>`;
  }
  function reminderBox() {
    const M = st.msgs;
    const owner = isOwner();
    const sw = (key, on, label) => `<label class="mk-switch-row"><input type="checkbox" data-mk-set="${key}"${on ? ' checked' : ''}${owner && !st.saving ? '' : ' disabled'}> <span>${esc(label)}</span></label>`;
    const sample = `${t('mkt.m.cartSample')}<br><span class="muted">${esc(t('mkt.m.stopShort'))}</span>`;
    return box('reminder', t('mkt.m.cart'), t('mkt.m.cartSub'), `${sw('cartEmail', M.cartEmail, t('mkt.m.cartEmail'))}${sw('cartWa', M.cartWa, t('mkt.m.cartWa'))}${owner ? '' : `<p class="small muted">${esc(t('mkt.mgmtOnly'))}</p>`}<div class="mk-text small">${sample}</div>`);
  }
  function consentLog() {
    const L = st.msgs.log;
    const tag = (r) => `<em class="st-tag ${r.on ? 't-green' : 't-red'}">${esc(t(r.on ? 'mkt.m.agreed' : 'mkt.m.stopped'))}</em>`;
    const who = (r) => (r.name ? line(r.name) : `<span class="muted">${esc(t(r.where === 'deleted' ? 'mkt.m.gone' : 'mkt.c.someone'))}</span>`);
    const act = (r) => (r.on ? `<button type="button" class="btn btn-sm" data-mk-stop="${esc(r.key)}">${esc(t('mkt.m.markStop'))}</button>` : '');
    let body;
    if (!L.length) body = none(st.mq ? 'mkt.m.noMatch' : 'mkt.m.noConsent');
    else if (phone()) body = `<div class="st-cards flat">${L.map((r) => `<div class="st-card" data-mk-consent="${esc(r.key)}"><span class="st-card-h"><span>${who(r)}</span>${tag(r)}</span><span class="st-card-sub">${esc(when(r.at))}${SEP()}${esc(t('mkt.m.where.' + r.where))}</span>${r.on ? `<span class="st-card-sub">${act(r)}</span>` : ''}</div>`).join('')}</div>`;
    else body = `<div class="st-tablewrap flat"><table class="st-table mk-table"><thead><tr><th>${esc(t('mkt.c.who'))}</th><th>${esc(t('mkt.m.state'))}</th><th>${esc(t('mkt.m.when'))}</th><th>${esc(t('mkt.m.whereH'))}</th><th></th></tr></thead><tbody>${L.map((r) => `<tr data-mk-consent="${esc(r.key)}"><td>${who(r)}</td><td>${tag(r)}</td><td>${esc(when(r.at))}</td><td>${esc(t('mkt.m.where.' + r.where))}</td><td>${act(r)}</td></tr>`).join('')}</tbody></table></div>`;
    const search = `<form class="mk-search" data-mk-msearch role="search"><input type="search" name="q" value="${esc(st.mq)}" placeholder="${esc(t('mkt.m.searchPh'))}" aria-label="${esc(t('mkt.m.searchPh'))}" dir="auto" maxlength="60"><button type="submit" class="btn btn-sm">${esc(t('mkt.m.search'))}</button></form>`;
    return box('consentLog', t('mkt.m.log'), t('mkt.m.logSub'), `${search}${body}`);
  }
  function messagesTab() {
    const M = st.msgs;
    if (!M) return `<p class="na-loading">${esc(st.failed ? t('mkt.failed') : t('st.loading'))}</p>`;
    const T = M.tiles;
    const tiles = `<div class="st-tiles">
      ${tile('agreed', esc(num(T.agreed)), t('mkt.m.tAgreed'), note(t('mkt.m.ofAll', { n: num(T.people) })))}
      ${tile('sent', esc(num(T.email + T.wa)), t('mkt.m.tSent'), note(`${t('mkt.m.email', { n: num(T.email) })}${SEP()}${t('mkt.m.waN', { n: num(T.wa) })}`))}
      ${tile('opened', esc(T.opened == null ? '—' : pct(T.opened)), t('mkt.m.tOpened'))}
      ${tile('after', `${esc(num(T.after.orders))} <small class="mk-small">${esc(t('mkt.m.orderWord'))}</small>`, t('mkt.m.tAfter'), note(money(T.after.sales)), 'money')}
    </div>`;
    const warn = M.licence ? '' : `<div class="mk-note mk-warn" data-mk-nolicence>${t('mkt.m.noLicence')}</div>`;
    return `${warn}${tiles}<div class="st-two">${offerBox()}${reminderBox()}</div>${consentLog()}<div class="mk-note">${t('mkt.m.note')}</div>`;
  }
  async function sendOffer(test) {
    const O = st.offer;
    const err = section().querySelector('[data-mk-oerr]');
    if (!test) {
      const n = audienceN();
      if (!window.confirm(P().plural('mkt.m.sure', n))) return;
    }
    st.busy = true;
    render();
    try {
      if (test) {
        const r = await H.api('/api/admin/marketing/offers/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: O.text, email: O.email && st.msgs.emailReady, lang: P().lang }) });
        if (H.toast) H.toast(r.emailed ? t('mkt.m.testSent', { to: r.emailed }) : t('mkt.m.testWa'));
        if (O.wa && r.waText) window.open(`https://wa.me/?text=${encodeURIComponent(r.waText)}`, '_blank', 'noopener');
      } else {
        const r = await H.api('/api/admin/marketing/offers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: O.text, email: O.email && st.msgs.emailReady, wa: O.wa, aud: O.aud, gov: O.gov }) });
        st.offer.text = '';
        if (H.toast) H.toast(P().plural('mkt.m.sentToast', r.total));
        if (r.wa) { st.openOffer = r.id; await loadOfferList(r.id); }
      }
      await loadMessages(true);
    } catch (e) {
      if (err) { err.textContent = e.message || t('mkt.failed'); err.hidden = false; }
      if (H.toast) H.toast(e.message || t('mkt.failed'), 'error');
    } finally {
      st.busy = false;
      render();
    }
  }
  async function loadOfferList(id) {
    try { st.offerList = await H.api(`/api/admin/marketing/offers/${encodeURIComponent(id)}`); } catch (e) { st.offerList = null; }
  }
  async function markStop(key) {
    if (!window.confirm(t('mkt.m.stopSure'))) return;
    try {
      await H.api('/api/admin/marketing/consent/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
      if (H.toast) H.toast(t('mkt.m.stopDone'));
      if (st.openOffer) await loadOfferList(st.openOffer);
      await loadMessages(true);
    } catch (e) {
      if (H.toast) H.toast(e.message || t('mkt.failed'), 'error');
    }
    render();
  }

  // ---------- «المواسم» (stage 5, picture m6) ----------
  const dayText = (day, year) => {
    const d = new Date(`${day}T12:00:00Z`);
    return d.toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  };
  const occName = (o) => (ar() ? o.name.ar : o.name.en) || o.name.ar || o.name.en;
  /** A link to the occasion's page on the site: its ready designs, else its first product, else the home page. */
  const occTarget = (o) => (o.cat ? `designs:${o.cat}` : o.products && o.products[0] ? `product:${o.products[0]}` : 'home');
  const occPath = (o) => (o.cat ? `/designs?cat=${encodeURIComponent(o.cat)}` : o.products && o.products[0] ? `/product?id=${encodeURIComponent(o.products[0])}` : '/');
  function occCard(o) {
    const left = o.passed
      ? `<em class="st-tag t-grey">${esc(t('mkt.o.passed'))}</em>`
      : `<em class="st-tag ${o.startIn <= 30 ? 't-red' : 't-amber'}">${esc(P().plural(o.approx ? 'mkt.o.inAbout' : 'mkt.o.in', o.days))}</em>`;
    // (#183: «حوالي … (حسب الرؤية)» for one that moves with the moon; «حوالي …» for one only about then.)
    const when = o.moon ? t('mkt.o.approx', { day: dayText(o.date, true) }) : o.approx ? t('mkt.o.about', { day: dayText(o.date, true) }) : dayText(o.date, true);
    const names = (o.products || []).map((id) => productName(id)).filter(Boolean);
    const count = o.cat ? (st.designCounts && st.designCounts.get(o.cat)) || 0 : null;
    const catName = o.cat ? ((st.designCats || []).find((c) => c.id === o.cat) || {}).name : null;
    const rows = [
      li(esc(t('mkt.o.start')), esc(o.passed ? t('mkt.o.newDate') : t(o.startIn < 0 ? 'mkt.o.started' : 'mkt.o.startOn', { day: dayText(o.start) }))),
      li(esc(t('mkt.o.products')), names.length ? line(names.join(ar() ? '، ' : ', ')) : '—'),
      li(esc(t('mkt.o.designs')), count == null ? '—' : `${esc(P().plural('mkt.o.designN', count))}${catName ? ` <small class="muted">(${esc(P().tr(catName))})</small>` : ''}`),
      o.lastYear ? li(esc(t('mkt.o.lastYear')), esc(`${money(o.lastYear.sales)}${SEP()}${P().plural('mkt.u.orders', o.lastYear.orders)}`)) : '',
    ].join('');
    const edit = isOwner() ? ` <button type="button" class="link-btn small mk-occ-edit" data-mk-occedit="${esc(o.id)}">${esc(t('mkt.o.edit'))}</button>` : '';
    return `<div class="st-box mk-occ-card" data-mk-occ="${esc(o.id)}"><h3><span class="mk-occ-name">${line(occName(o))} ${left}</span>${edit}<small>${esc(when)}</small></h3>${rows}<div class="mk-occ-btns"><button type="button" class="btn btn-sm" data-mk-occlink="${esc(o.id)}">${esc(t('mkt.o.makeLink'))}</button> <button type="button" class="btn btn-sm" data-mk-occmsg="${esc(o.id)}">${esc(t('mkt.o.makeMsg'))}</button></div></div>`;
  }
  function occForm(o) {
    const F = st.occEdit;
    const prods = [...(st.products || new Map()).entries()];
    const chosen = F.products.map((id) => `<span class="mk-chip on mk-occ-prod">${line(productName(id) || id)} <button type="button" class="link-btn" data-mk-occunpick="${esc(id)}" aria-label="${esc(t('mkt.o.remove', { name: productName(id) || id }))}">×</button></span>`).join('');
    return `<form class="st-box mk-form mk-occ-form" data-mk-occform="${esc(o ? o.id : '')}" novalidate>
      <h3>${esc(t(o ? 'mkt.o.editTitle' : 'mkt.o.new'))}</h3>
      <label for="mk-o-ar">${esc(t('mkt.o.nameAr'))}</label><input id="mk-o-ar" data-mk-of="ar" dir="rtl" maxlength="60" value="${esc(F.ar)}">
      <label for="mk-o-en">${esc(t('mkt.o.nameEn'))}</label><input id="mk-o-en" data-mk-of="en" dir="ltr" maxlength="60" value="${esc(F.en)}">
      <label for="mk-o-date">${esc(t('mkt.o.date'))}</label><input id="mk-o-date" type="date" data-mk-of="date" value="${esc(F.date)}">
      <label class="mk-switch-row"><input type="checkbox" data-mk-of="moon"${F.moon ? ' checked' : ''}> <span>${esc(t('mkt.o.approxBox'))}</span></label>
      <label class="mk-switch-row"><input type="checkbox" data-mk-of="approx"${F.approx || F.moon ? ' checked' : ''}${F.moon ? ' disabled' : ''}> <span>${esc(t('mkt.o.aboutBox'))}</span></label>
      <label class="mk-switch-row"><input type="checkbox" data-mk-of="yearly"${F.yearly && !F.moon ? ' checked' : ''}${F.moon ? ' disabled' : ''}> <span>${esc(t('mkt.o.yearly'))}</span></label>
      <label for="mk-o-lead">${esc(t('mkt.o.lead'))}</label><input id="mk-o-lead" type="number" inputmode="numeric" min="0" max="120" data-mk-of="lead" value="${esc(F.lead)}">
      <label for="mk-o-prod">${esc(t('mkt.o.products'))}</label><div class="mk-chips">${chosen}</div><select id="mk-o-prod" data-mk-occpick><option value="">${esc(t('mkt.o.addProduct'))}</option>${prods.filter(([id]) => !F.products.includes(id)).map(([id, n]) => `<option value="${esc(id)}">${esc(P().tr(n))}</option>`).join('')}</select>
      <label for="mk-o-cat">${esc(t('mkt.o.designs'))}</label><select id="mk-o-cat" data-mk-of="cat"><option value="">${esc(t('mkt.o.noCat'))}</option>${(st.designCats || []).map((c) => `<option value="${esc(c.id)}"${c.id === F.cat ? ' selected' : ''}>${esc(P().tr(c.name))}</option>`).join('')}</select>
      <p class="small st-red" data-mk-occerr hidden></p>
      <div class="mk-form-btns"><button type="submit" class="btn btn-primary"${st.saving ? ' disabled' : ''}>${esc(t('mkt.save'))}</button> <button type="button" class="btn" data-mk-occcancel>${esc(t('houses.cancel'))}</button>${o ? ` <button type="button" class="btn btn-danger" data-mk-occdel="${esc(o.id)}">${esc(t('mkt.o.delete'))}</button>` : ''}</div>
    </form>`;
  }
  function occasionsTab() {
    const D = st.occ;
    if (!D) return `<p class="na-loading">${esc(st.failed ? t('mkt.failed') : t('st.loading'))}</p>`;
    const E = st.occEdit;
    const cards = D.occasions.map((o) => (E && E.id === o.id ? occForm(o) : occCard(o))).join('');
    const add = isOwner() ? (E && !E.id ? occForm(null) : `<button type="button" class="st-box mk-add mk-occ-add" data-mk-occnew><b>＋ ${esc(t('mkt.o.new'))}</b><span class="small muted">${esc(t('mkt.o.newSub'))}</span></button>`) : '';
    return `<div class="mk-occ">${cards}${add}</div><div class="mk-note">${t('mkt.o.note')}</div>`;
  }
  function editOccasion(id) {
    const o = id ? st.occ.occasions.find((x) => x.id === id) : null;
    st.occEdit = o
      ? { id: o.id, ar: o.name.ar, en: o.name.en, date: o.date, approx: Boolean(o.approx), moon: Boolean(o.moon), yearly: o.yearly !== false, lead: o.lead, products: [...(o.products || [])], cat: o.cat || '' }
      : { id: '', ar: '', en: '', date: '', approx: false, moon: false, yearly: true, lead: 14, products: [], cat: '' };
    render();
    const f = $('mk-o-ar');
    if (f) f.focus();
  }
  async function saveOccasion(form) {
    const F = st.occEdit;
    const err = form.querySelector('[data-mk-occerr]');
    st.saving = true;
    try {
      const body = JSON.stringify({ name: { ar: F.ar, en: F.en }, date: F.date, approx: F.approx || F.moon, moon: F.moon, yearly: F.yearly && !F.moon, lead: Number(F.lead), products: F.products, cat: F.cat });
      await H.api(F.id ? `/api/admin/marketing/occasions/${encodeURIComponent(F.id)}` : '/api/admin/marketing/occasions', { method: F.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body });
      st.occEdit = null;
      if (H.toast) H.toast(t('mkt.o.saved'));
      await loadOccasions(true);
    } catch (e) {
      st.saving = false;
      if (err) { err.textContent = e.message || t('mkt.failed'); err.hidden = false; }
      return;
    }
    st.saving = false;
    render();
  }
  /** «اعمل رابط حملة»: the link maker, ready for this occasion. «اعمل رسالة عروض»: a new offer, its first words written. */
  async function occLink(id) {
    const o = st.occ.occasions.find((x) => x.id === id);
    const year = o.date.slice(0, 4);
    st.form = { target: occTarget(o), place: 'ig-post', campaign: `${(o.name.en || o.id).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${year}`, partner: '' };
    st.sub = 'campaigns';
    render();
    await loadLinks(true);
    render();
    const f = $('mk-l-campaign');
    if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
  }
  async function occMessage(id) {
    const o = st.occ.occasions.find((x) => x.id === id);
    st.offer.text = t('mkt.o.offerText', { name: occName(o), link: `${location.host}${occPath(o)}` });
    st.sub = 'messages';
    render();
    await loadMessages(true);
    render();
    const f = section().querySelector('[data-mk-otext]');
    if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
  }

  // ---------- «الحملات والمؤثرين» (stage 3, picture m5) ----------
  const placeName = (p) => t('mkt.place.' + p);
  function partnersBox() {
    const L = st.links;
    const list = (L.partners || []).filter((p) => p.active !== false);
    const money2 = (v) => (v == null ? '—' : money(v));
    const paidCols = Boolean(L.spend);
    const cols = ['name', 'link', 'visits', 'orders', 'sales', 'newCustomers', ...(paidCols ? ['paid', 'cac'] : [])];
    const linkCell = (p) => `<code dir="ltr">${esc(p.url.replace(/^https?:\/\//, ''))}</code>${p.couponCode ? `<br><code dir="ltr">${esc(p.couponCode)}</code>` : ''}`;
    const nameCell = (p) => `<b>${line(p.name)}</b>${p.handle ? `<br><small class="muted" dir="ltr">@${esc(p.handle)}</small>` : ''}`;
    let body;
    if (!list.length) body = none('mkt.none.partners');
    else if (phone()) body = `<div class="st-cards flat">${list.map((p) => `<div class="st-card" data-mk-partner="${esc(p.code)}"><span class="st-card-h"><span>${nameCell(p)}</span><span>${linkCell(p)}</span></span><span class="st-card-g">${['visits', 'orders', 'sales', 'newCustomers', ...(paidCols ? ['paid', 'cac'] : [])].map((k) => `<span class="st-pair"><small>${esc(t('mkt.p.' + k))}</small><b>${esc(k === 'sales' ? money(p[k]) : k === 'paid' || k === 'cac' ? money2(p[k]) : num(p[k]))}</b></span>`).join('')}</span></div>`).join('')}</div>`;
    else body = `<div class="st-tablewrap flat"><table class="st-table mk-table"><thead><tr>${cols.map((c) => `<th>${esc(t('mkt.p.' + c))}</th>`).join('')}</tr></thead><tbody>${list.map((p) => `<tr data-mk-partner="${esc(p.code)}"><td>${nameCell(p)}</td><td>${linkCell(p)}</td><td>${esc(num(p.visits))}</td><td>${esc(num(p.orders))}</td><td>${esc(money(p.sales))}</td><td>${esc(num(p.newCustomers))}</td>${paidCols ? `<td>${esc(money2(p.paid))}</td><td>${esc(money2(p.cac))}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
    const f = st.partnerForm;
    const form = f ? `<form class="mk-form mk-pform" data-mk-pform>
        <label for="mk-p-name">${esc(t('mkt.p.formName'))}</label><input id="mk-p-name" name="name" maxlength="60" required value="${esc(f.name || '')}">
        <label for="mk-p-handle">${esc(t('mkt.p.formHandle'))}</label><input id="mk-p-handle" name="handle" dir="ltr" maxlength="40" placeholder="@" value="${esc(f.handle || '')}">
        <label for="mk-p-coupon">${esc(t('mkt.p.formCoupon'))}</label><select id="mk-p-coupon" name="coupon"><option value="">${esc(t('mkt.p.noCoupon'))}</option>${(L.coupons || []).map((c) => `<option value="${esc(c.id)}"${f.coupon === c.id ? ' selected' : ''}>${esc(c.code)}</option>`).join('')}</select>
        <span class="mk-form-btns"><button type="submit" class="btn btn-sm btn-primary"${st.busy ? ' disabled' : ''}>${esc(t('mkt.save'))}</button> <button type="button" class="btn btn-sm" data-mk-pcancel>${esc(t('mkt.cancel'))}</button></span>
      </form>` : `<button type="button" class="btn btn-sm mk-add" data-mk-pnew>＋ ${esc(t('mkt.p.new'))}</button>`;
    return box('partners', t('mkt.p.title'), t('mkt.p.sub'), body + form);
  }
  function makerBox() {
    const L = st.links;
    const F = st.form;
    const products = [...(st.products || new Map()).entries()];
    const opt = (v, label) => `<option value="${esc(v)}"${F.target === v ? ' selected' : ''}>${esc(label)}</option>`;
    const target = `<select id="mk-l-target" name="target" data-mk-lf="target">${opt('home', t('mkt.l.home'))}${opt('designs', t('mkt.l.designs'))}<optgroup label="${esc(t('mkt.l.products'))}">${products.map(([id, n]) => opt(`product:${id}`, t('mkt.l.product', { name: P().tr(n) }))).join('')}</optgroup><optgroup label="${esc(t('mkt.l.categories'))}">${(L.categories || []).map((c) => opt(`designs:${c.id}`, t('mkt.l.category', { name: P().tr(c.name) }))).join('')}</optgroup></select>`;
    const chips = `<div class="mk-chips" role="group" aria-label="${esc(t('mkt.l.where'))}">${PLACES.map((p) => `<button type="button" class="mk-chip${F.place === p ? ' on' : ''}" aria-pressed="${F.place === p}" data-mk-place="${p}">${esc(placeName(p))}</button>`).join('')}</div>`;
    const partners = (L.partners || []).filter((p) => p.active !== false);
    const who = F.place === 'influencer' ? `<label for="mk-l-partner">${esc(t('mkt.l.partner'))}</label>${partners.length ? `<select id="mk-l-partner" name="partner" data-mk-lf="partner"><option value="">—</option>${partners.map((p) => `<option value="${esc(p.id)}"${F.partner === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : `<p class="small muted">${esc(t('mkt.l.noPartners'))}</p>`}` : '';
    const m = st.made;
    const made = m ? `<div class="mk-out" data-mk-made="${esc(m.code)}"><img class="mk-qr" alt="${esc(t('mkt.l.qrAlt', { url: m.url }))}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(m.qr)}"><div><code dir="ltr">${esc(m.url.replace(/^https?:\/\//, ''))}</code><br><button type="button" class="btn btn-sm" data-mk-copy="${esc(m.url)}">${esc(t('mkt.l.copy'))}</button> <button type="button" class="btn btn-sm" data-download="/api/admin/marketing/links/${esc(m.code)}/qr.png">${esc(t('mkt.l.qr'))}</button></div></div>` : '';
    return box('maker', t('mkt.l.title'), t('mkt.l.sub'), `<form class="mk-form" data-mk-lform>
      <label for="mk-l-target">${esc(t('mkt.l.opens'))}</label>${target}
      <label>${esc(t('mkt.l.where'))}</label>${chips}${who}
      <label for="mk-l-campaign">${esc(t('mkt.l.campaign'))}</label><input id="mk-l-campaign" name="campaign" maxlength="60" required data-mk-lf="campaign" value="${esc(F.campaign)}" placeholder="${esc(t('mkt.l.campaignHint'))}">
      <span class="mk-form-btns"><button type="submit" class="btn btn-sm btn-primary"${st.busy ? ' disabled' : ''}>${esc(t('mkt.l.make'))}</button></span>
      <span class="small st-red" data-mk-lerr hidden></span>
    </form>${made}`);
  }
  function campaignsTable() {
    const list = st.links.campaigns || [];
    const cols = ['campaign', 'place', 'visits', 'orders', 'sales', 'newCustomers'];
    const where = (c) => (c.place ? placeName(c.place) : chName(c.channel));
    if (!list.length) return `<h3 class="st-h">${esc(t('mkt.cp.title'))}</h3><div class="st-box">${none('mkt.none.campaignsAll')}</div>`;
    if (phone()) return `<h3 class="st-h">${esc(t('mkt.cp.title'))}</h3><div class="st-cards" data-mk-part="campaigns">${list.map((c) => `<div class="st-card"><span class="st-card-h"><b>${line(c.campaign)}</b><small class="muted">${esc(where(c))}</small></span><span class="st-card-g">${['visits', 'orders', 'sales', 'newCustomers'].map((k) => `<span class="st-pair"><small>${esc(t('mkt.cp.' + k))}</small><b>${esc(k === 'sales' ? money(c[k]) : num(c[k] || 0))}</b></span>`).join('')}</span></div>`).join('')}</div>`;
    return `<h3 class="st-h">${esc(t('mkt.cp.title'))}</h3><div class="st-tablewrap" data-mk-part="campaigns"><table class="st-table mk-table"><thead><tr>${cols.map((c) => `<th>${esc(t('mkt.cp.' + c))}</th>`).join('')}</tr></thead><tbody>${list.map((c) => `<tr><td>${line(c.campaign)}</td><td>${esc(where(c))}</td><td>${esc(num(c.visits))}</td><td>${esc(num(c.orders))}</td><td>${esc(money(c.sales))}</td><td>${esc(num(c.newCustomers || 0))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  /** Spend, the cost of a new customer, the return; each channel we spent on (Management only: picture m5). */
  function spendPart() {
    const s = st.links.spend;
    if (!s) return '';
    const tiles = `<div class="st-tiles">
      ${tile('spend', esc(money(s.total)), t('mkt.s.spend'), note(t('mkt.s.fromExpenses')), 'money')}
      ${tile('cac', esc(s.cac == null ? '—' : money(s.cac)), t('mkt.s.cac'), '', 'money')}
      ${tile('roas', esc(s.roas == null ? '—' : t('mkt.s.times', { n: num(s.roas) })), t('mkt.s.roas'), note(t('mkt.s.roasAll')), 'money')}
      ${tile('paidSales', esc(money(s.paidSales)), t('mkt.s.paidSales'), '', 'money')}
    </div>${s.unassigned ? `<p class="na-note small" data-mk-unassigned>${esc(t('mkt.s.unassigned', { v: money(s.unassigned) }))}</p>` : ''}`;
    const cols = ['channel', 'spend', 'newCustomers', 'cac', 'sales', 'roas'];
    const weak = (c) => (c.roas != null && c.roas < 2 ? ` <em class="st-tag t-amber">${esc(t('mkt.s.weak'))}</em>` : '');
    const cell = (c, k) => (k === 'channel' ? `<b>${esc(t('mkt.exp.ch.' + c.channel))}</b>` : k === 'newCustomers' ? esc(num(c[k])) : k === 'roas' ? `${esc(c.roas == null ? '—' : t('mkt.s.times', { n: num(c.roas) }))}${weak(c)}` : esc(c[k] == null ? '—' : money(c[k])));
    let table;
    if (!s.channels.length) table = `<div class="st-box">${none('mkt.none.spend')}</div>`;
    else if (phone()) table = `<div class="st-cards" data-mk-part="spend">${s.channels.map((c) => `<div class="st-card"><span class="st-card-h">${cell(c, 'channel')}<span>${cell(c, 'roas')}</span></span><span class="st-card-g">${['spend', 'newCustomers', 'cac', 'sales'].map((k) => `<span class="st-pair"><small>${esc(t('mkt.s.col.' + k))}</small><b>${cell(c, k)}</b></span>`).join('')}</span></div>`).join('')}</div>`;
    else table = `<div class="st-tablewrap" data-mk-part="spend"><table class="st-table mk-table"><thead><tr>${cols.map((c) => `<th>${esc(t('mkt.s.col.' + c))}</th>`).join('')}</tr></thead><tbody>${s.channels.map((c) => `<tr data-mk-spend="${c.channel}">${cols.map((k) => `<td>${cell(c, k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `${tiles}<h3 class="st-h">${esc(t('mkt.s.perChannel'))}</h3>${table}`;
  }
  /** Where the spend is typed: Finance's expense form, «إعلانات» with its two fields (picture m5). */
  function expenseBox() {
    if (!st.links.spend) return '';
    // (Label above its words: the channels' list is long and wraps on a phone.)
    const row = (a, b) => `<div class="mk-xrow"><small>${esc(a)}</small><span>${esc(b)}</span></div>`;
    return box('expense', t('mkt.s.boxTitle'), t('mkt.s.boxSub'), `${row(t('mkt.s.boxType'), t('acc.cat.marketing'))}${row(t('mkt.exp.channel'), AD_CHANNELS.map((c) => t('mkt.exp.ch.' + c)).join(SEP()))}${row(t('mkt.exp.campaign'), t('mkt.s.boxCampaign'))}<p class="small muted">${esc(t('mkt.s.boxNote'))}</p>${H && H.go ? `<button type="button" class="btn btn-sm" data-mk-goexp>${esc(t('mkt.s.boxGo'))}</button>` : ''}`);
  }
  function campaignsTab() {
    if (!st.links) return `<p class="na-loading">${esc(t('st.loading'))}</p>`;
    return `${spendPart()}${partnersBox()}<div class="st-two mk-even mk-gap">${makerBox()}${expenseBox()}</div>${campaignsTable()}`;
  }
  async function makeLink(form) {
    const F = st.form;
    const err = form.querySelector('[data-mk-lerr]');
    const [kind, id] = F.target.split(':');
    const target = kind === 'product' ? { kind, id } : kind === 'designs' ? { kind, ...(id ? { cat: id } : {}) } : { kind: 'home' };
    if (!F.campaign.trim()) { err.textContent = t('mkt.l.needCampaign'); err.hidden = false; return; }
    if (F.place === 'influencer' && !F.partner) { err.textContent = t('mkt.l.needPartner'); err.hidden = false; return; }
    st.busy = true;
    try {
      st.made = await H.api('/api/admin/marketing/links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target, place: F.place, campaign: F.campaign, ...(F.place === 'influencer' ? { partner: F.partner } : {}) }) });
      if (H.toast) H.toast(t('mkt.l.made'));
      await loadLinks(true);
    } catch (e) {
      if (H.toast) H.toast(e.message || t('mkt.failed'), 'error');
    } finally {
      st.busy = false;
      render();
    }
  }
  async function savePartner(form) {
    const fd = new FormData(form);
    st.partnerForm = { name: fd.get('name'), handle: fd.get('handle'), coupon: fd.get('coupon') };
    st.busy = true;
    try {
      await H.api('/api/admin/marketing/partners', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(st.partnerForm) });
      st.partnerForm = null;
      if (H.toast) H.toast(t('mkt.p.saved'));
      await loadLinks(true);
    } catch (e) {
      if (H.toast) H.toast(e.message || t('mkt.failed'), 'error');
    } finally {
      st.busy = false;
      render();
    }
  }

  // ---------- «الأدوات» ----------
  const stateTag = (on) => `<em class="st-tag ${on ? 't-green' : 't-grey'}">${esc(t(on ? 'mkt.on' : 'mkt.off'))}</em>`;
  function tools() {
    const s = st.settings || { ga4: '', ga4On: false };
    const owner = isOwner();
    const field = owner
      ? `<form class="mk-ga" data-mk-ga><label for="mk-ga-id">${esc(t('mkt.ga.id'))}</label><span class="mk-ga-row"><input id="mk-ga-id" name="ga4" dir="ltr" autocomplete="off" spellcheck="false" maxlength="20" placeholder="G-XXXXXXXXXX" value="${esc(s.ga4 || '')}"><button type="submit" class="btn btn-sm btn-primary"${st.saving ? ' disabled' : ''}>${esc(t('mkt.save'))}</button></span><span class="small st-red" data-mk-ga-err hidden></span></form>`
      : `<div class="mk-input${s.ga4 ? '' : ' off'}">${esc(t('mkt.ga.id'))}: <bdi dir="ltr">${esc(s.ga4 || '—')}</bdi></div>`;
    const ga = `<div class="st-box mk-tool" data-mk-tool="ga4"><h3>${esc(t('mkt.ga.title'))} ${stateTag(s.ga4On)}</h3>${field}<p class="small muted">${esc(t('mkt.ga.help'))}</p>${owner ? '' : `<p class="small muted">${esc(t('mkt.mgmtOnly'))}</p>`}</div>`;
    const consent = box('consent', t('mkt.consent.title'), t('mkt.consent.sub'), `<div class="mk-text" data-mk-consent-preview><p>${esc(t('mk.consent.text'))}</p><span class="mk-chip on">${esc(t('mk.consent.yes'))}</span> <span class="mk-chip">${esc(t('mk.consent.no'))}</span> <span class="small mk-u">${esc(t('mk.consent.details'))}</span></div><p class="small muted">${esc(t('mkt.consent.when'))}</p>`);
    const yes = (k) => `<span class="st-good">✓ ${esc(t(k))}</span>`;
    const role = box('role', t('mkt.role.title'), t('mkt.role.sub'), [
      li(esc(t('mkt.role.visitors')), yes('mkt.role.sees')),
      li(esc(t('mkt.role.sales')), yes('mkt.role.sees')),
      li(esc(t('mkt.role.work')), yes('mkt.role.works')),
      li(esc(t('mkt.role.money')), `<span class="st-red">✗ ${esc(t('mkt.role.no'))}</span>`),
      li(esc(t('mkt.role.phones')), `<span class="st-amber">${esc(t('mkt.role.agreed'))}</span>`),
    ].join(''));
    // («كلّمنا واتساب», stage 2: on or off; the number is the site's own, SHOP_WHATSAPP in Hostinger.)
    const waOn = s.wa !== false && s.waNumber;
    const waBody = owner
      ? `<label class="mk-switch-row"><input type="checkbox" data-mk-wa${s.wa !== false ? ' checked' : ''}${st.saving ? ' disabled' : ''}> <span>${esc(t('mkt.wa.show'))}</span></label>`
      : '';
    const waCard = `<div class="st-box mk-tool" data-mk-tool="wa"><h3>${esc(t('mkt.wa.title'))} ${stateTag(waOn)}</h3><div class="mk-input${s.waNumber ? '' : ' off'}">${esc(t(s.waNumber ? 'mkt.wa.number' : 'mkt.wa.noNumber'))}</div>${waBody}<p class="small muted">${esc(t('mkt.wa.help'))}</p>${owner ? '' : `<p class="small muted">${esc(t('mkt.mgmtOnly'))}</p>`}</div>`;
    // (Stage 4: the direct-marketing licence number; without it no message is sent.)
    const lic = owner
      ? `<form class="mk-ga" data-mk-lic><label for="mk-lic">${esc(t('mkt.lic.number'))}</label><span class="mk-ga-row"><input id="mk-lic" name="licence" dir="auto" autocomplete="off" spellcheck="false" maxlength="60" value="${esc(s.licence || '')}"><button type="submit" class="btn btn-sm btn-primary"${st.saving ? ' disabled' : ''}>${esc(t('mkt.save'))}</button></span></form>`
      : `<div class="mk-input${s.licence ? '' : ' off'}">${esc(t('mkt.lic.number'))}: <bdi dir="auto">${esc(s.licence || '—')}</bdi></div>`;
    const licCard = `<div class="st-box mk-tool" data-mk-tool="licence"><h3>${esc(t('mkt.lic.title'))} ${stateTag(Boolean(s.licence))}</h3>${lic}<p class="small muted">${esc(t('mkt.lic.help'))}</p>${owner ? '' : `<p class="small muted">${esc(t('mkt.mgmtOnly'))}</p>`}</div>`;
    return `<div class="mk-tools">${ga}${waCard}${licCard}</div><div class="st-two mk-tools-two">${consent}${role}</div>`;
  }

  function render() {
    const el = section();
    if (!el || !H) return;
    const lead = st.sub === 'campaigns' && st.links && st.links.spend ? t('mkt.lead.campaignsSpend') : st.sub === 'visitors' ? `${t('mkt.lead.visitors')}${st.data && st.data.tools && st.data.tools.ga4 ? ` ${t('mkt.lead.visitorsGa')}` : ''}` : t('mkt.lead.' + st.sub);
    let body;
    if (st.sub === 'tools') body = st.settings ? tools() : `<p class="na-loading">${esc(t('st.loading'))}</p>`;
    else if (st.sub === 'campaigns') body = `${periodBar()}${st.failed ? `<p class="st-red small">${esc(t('mkt.failed'))}</p>` : ''}${campaignsTab()}`;
    else if (st.sub === 'messages') body = messagesTab();
    else if (st.sub === 'occasions') body = occasionsTab();
    else if (st.sub !== 'carts' && !st.data) body = `<p class="na-loading">${esc(st.failed ? t('mkt.failed') : t('st.loading'))}</p>`;
    else if (st.sub === 'carts') body = `${periodBar()}${st.failed ? `<p class="st-red small">${esc(t('mkt.failed'))}</p>` : ''}${carts()}`;
    else body = `${periodBar()}${st.failed ? `<p class="st-red small">${esc(t('mkt.failed'))}</p>` : ''}${st.sub === 'visitors' ? visitors() : overview()}`;
    // (A box being typed in keeps its words and the cursor when the tab draws again.)
    const focused = document.activeElement && document.activeElement.id && el.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) ? document.activeElement : null;
    const keep = focused ? { id: focused.id, v: focused.value, a: focused.selectionStart, b: focused.selectionEnd } : null;
    el.innerHTML = `<p class="muted st-lead">${esc(lead)}</p>${tabs()}${body}`;
    if (keep) { const f = document.getElementById(keep.id); if (f) { f.value = keep.v; f.focus(); try { f.setSelectionRange(keep.a, keep.b); } catch (e) { /* not text */ } } }
    fitTabs();
  }

  async function show({ auto } = {}) {
    if (!H) return;
    if (!st.data && !st.settings) render();
    if (st.sub === 'tools') { if (!auto || !st.settings) await loadSettings(); }
    else await reloadSub(!auto);
    if (auto && document.activeElement && document.activeElement.closest && document.activeElement.closest('#tab-marketing input, #tab-marketing textarea, #tab-marketing select')) return;
    render();
  }
  function download() {
    const b = document.createElement('button');
    b.dataset.download = `/api/admin/marketing.csv?${query(range())}&lang=${P().lang}${st.sub === 'carts' ? '&part=customers' : st.sub === 'campaigns' ? '&part=campaigns' : ''}`;
    b.hidden = true;
    document.body.appendChild(b);
    b.click();
    b.remove();
    if (H.toast) H.toast(t('st.excelToast'));
  }
  async function saveGa(form) {
    const input = form.querySelector('[name="ga4"]');
    const err = form.querySelector('[data-mk-ga-err]');
    const id = String(input.value || '').trim().toUpperCase();
    if (id && !/^G-[A-Z0-9]{4,16}$/.test(id)) { err.textContent = t('mkt.ga.bad'); err.hidden = false; input.focus(); return; }
    st.saving = true;
    try {
      st.settings = await H.api('/api/admin/marketing/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ga4: id }) });
      if (H.toast) H.toast(t(id ? 'mkt.ga.saved' : 'mkt.ga.offDone'));
    } catch (e) {
      if (H.toast) H.toast(e.message || t('mkt.failed'), 'error');
    } finally {
      st.saving = false;
      render();
    }
  }

  /** One of «الأدوات»'s settings (Management): saved, then the open tab drawn again. */
  async function saveSetting(body, done) {
    st.saving = true;
    render();
    try {
      st.settings = await H.api('/api/admin/marketing/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (H.toast) H.toast(t(done));
      if (st.sub === 'messages') await loadMessages(true);
    } catch (e) {
      if (H.toast) H.toast(e.message || t('mkt.failed'), 'error');
    } finally {
      st.saving = false;
      render();
    }
  }

  function init(host) {
    // (Called by admin.js, or by this file itself until admin.js is wired: the first one wins.)
    if (host && host.fromAdmin !== false) wired = true;
    H = host;
    const el = section();
    if (!el || el.dataset.mkReady) return;
    el.dataset.mkReady = '1';
    el.addEventListener('click', async (e) => {
      const arr = e.target.closest('[data-mk-arr]');
      if (arr) { stripStep(arr); return; }
      const sub = e.target.closest('[data-mk-sub]');
      if (sub) { st.sub = sub.dataset.mkSub; render(); await show({}); return; }
      const per = e.target.closest('[data-mk-period]');
      if (per) {
        st.period = per.dataset.mkPeriod;
        if (st.period === 'custom' && !st.from) { const r = S().rangeOf('month'); st.from = r.from; st.to = r.to; }
        render();
        await reloadSub(true);
        render();
        return;
      }
      if (e.target.closest('[data-mk-excel]')) download();
      // («المواسم», stage 5.)
      const occE = e.target.closest('[data-mk-occedit]');
      if (occE) { editOccasion(occE.dataset.mkOccedit); return; }
      if (e.target.closest('[data-mk-occnew]')) { editOccasion(''); return; }
      if (e.target.closest('[data-mk-occcancel]')) { st.occEdit = null; render(); return; }
      const unpick = e.target.closest('[data-mk-occunpick]');
      if (unpick) { st.occEdit.products = st.occEdit.products.filter((x) => x !== unpick.dataset.mkOccunpick); render(); return; }
      const occDel = e.target.closest('[data-mk-occdel]');
      if (occDel) {
        if (!window.confirm(t('mkt.o.deleteSure'))) return;
        try {
          await H.api(`/api/admin/marketing/occasions/${encodeURIComponent(occDel.dataset.mkOccdel)}`, { method: 'DELETE' });
          st.occEdit = null;
          await loadOccasions(true);
        } catch (er) { if (H.toast) H.toast(er.message || t('mkt.failed'), 'error'); }
        render();
        return;
      }
      const occL = e.target.closest('[data-mk-occlink]');
      if (occL) { await occLink(occL.dataset.mkOcclink); return; }
      const occM = e.target.closest('[data-mk-occmsg]');
      if (occM) { await occMessage(occM.dataset.mkOccmsg); return; }
      // («الرسائل», stage 4.)
      const aud = e.target.closest('[data-mk-aud]');
      if (aud) { st.offer.aud = aud.dataset.mkAud; if (st.offer.aud !== 'gov') st.offer.gov = ''; render(); return; }
      const way = e.target.closest('[data-mk-way]');
      if (way) { const k = way.dataset.mkWay; st.offer[k] = !st.offer[k]; render(); return; }
      if (e.target.closest('[data-mk-otest]')) { sendOffer(true); return; }
      const olist = e.target.closest('[data-mk-olist]');
      if (olist) {
        const id = olist.dataset.mkOlist;
        st.openOffer = st.openOffer === id ? null : id;
        if (st.openOffer) await loadOfferList(id);
        render();
        return;
      }
      const stop = e.target.closest('[data-mk-stop]');
      if (stop) { markStop(stop.dataset.mkStop); return; }
      const owa = e.target.closest('[data-mk-owa]');
      if (owa && st.openOffer) {
        // (The link opens WhatsApp with the text; this counts it as sent.)
        H.api(`/api/admin/marketing/offers/${encodeURIComponent(st.openOffer)}/wa`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: owa.dataset.mkOwa }) })
          .then(() => { const r = st.offerList && st.offerList.list.find((x) => x.key === owa.dataset.mkOwa); if (r) r.done = true; st.msgsAt = 0; return loadMessages(true); }).then(render).catch(() => {});
        return;
      }
      const cwa = e.target.closest('[data-mk-cartwa]');
      if (cwa) {
        H.api('/api/admin/marketing/carts/wa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: cwa.dataset.mkCartwa }) })
          .then(() => { st.custAt = 0; return loadCustomers(true); }).then(render).catch(() => {});
        return;
      }
      const place = e.target.closest('[data-mk-place]');
      if (place) { st.form.place = place.dataset.mkPlace; render(); return; }
      if (e.target.closest('[data-mk-goexp]') && H.go) { await H.go({ tab: 'accounts' }); return; }
      if (e.target.closest('[data-mk-pnew]')) { st.partnerForm = {}; render(); const f = $('mk-p-name'); if (f) f.focus(); return; }
      if (e.target.closest('[data-mk-pcancel]')) { st.partnerForm = null; render(); return; }
      const copy = e.target.closest('[data-mk-copy]');
      if (copy) {
        try { await navigator.clipboard.writeText(copy.dataset.mkCopy); if (H.toast) H.toast(t('mkt.l.copied')); } catch (er) { if (H.toast) H.toast(copy.dataset.mkCopy); }
      }
    });
    el.addEventListener('input', (e) => {
      const f = e.target.closest('[data-mk-lf]');
      if (f) st.form[f.dataset.mkLf] = f.value;
      const of = e.target.closest('[data-mk-of]');
      if (of && st.occEdit) st.occEdit[of.dataset.mkOf] = of.type === 'checkbox' ? of.checked : of.value;
      const ot = e.target.closest('[data-mk-otext]');
      if (ot) {
        const was = st.offer.text.trim().length >= 2;
        st.offer.text = ot.value;
        if (was !== st.offer.text.trim().length >= 2) render();
      }
    });
    el.addEventListener('submit', (e) => {
      const lform = e.target.closest('[data-mk-lform]');
      if (lform) { e.preventDefault(); makeLink(lform); return; }
      const pform = e.target.closest('[data-mk-pform]');
      if (pform) { e.preventDefault(); savePartner(pform); return; }
      if (e.target.closest('[data-mk-oform]')) { e.preventDefault(); sendOffer(false); return; }
      const occF = e.target.closest('[data-mk-occform]');
      if (occF) { e.preventDefault(); saveOccasion(occF); return; }
      const ms = e.target.closest('[data-mk-msearch]');
      if (ms) { e.preventDefault(); st.mq = String(ms.querySelector('input').value || '').trim(); loadMessages(true).then(render); return; }
      const lic = e.target.closest('[data-mk-lic]');
      if (lic) { e.preventDefault(); saveSetting({ licence: lic.querySelector('input').value }, 'mkt.lic.saved'); return; }
      const form = e.target.closest('[data-mk-ga]');
      if (!form) return;
      e.preventDefault();
      saveGa(form);
    });
    el.addEventListener('change', async (e) => {
      const lf = e.target.closest('select[data-mk-lf]');
      if (lf) { st.form[lf.dataset.mkLf] = lf.value; return; }
      const pick = e.target.closest('[data-mk-occpick]');
      if (pick && pick.value && st.occEdit) { st.occEdit.products.push(pick.value); render(); return; }
      const ofc = e.target.closest('[data-mk-of]');
      if (ofc && st.occEdit) { st.occEdit[ofc.dataset.mkOf] = ofc.type === 'checkbox' ? ofc.checked : ofc.value; if (ofc.dataset.mkOf === 'moon') render(); return; }
      const gov = e.target.closest('[data-mk-gov]');
      if (gov) { st.offer.gov = gov.value; render(); return; }
      const set = e.target.closest('[data-mk-set]');
      if (set) { await saveSetting({ [set.dataset.mkSet]: set.checked }, set.checked ? 'mkt.m.onDone' : 'mkt.m.offDone'); return; }
      const waBox = e.target.closest('[data-mk-wa]');
      if (waBox) {
        st.saving = true;
        try {
          st.settings = await H.api('/api/admin/marketing/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ wa: waBox.checked }) });
          if (H.toast) H.toast(t(waBox.checked ? 'mkt.wa.onDone' : 'mkt.wa.offDone'));
        } catch (er) {
          if (H.toast) H.toast(er.message || t('mkt.failed'), 'error');
        } finally {
          st.saving = false;
          render();
        }
        return;
      }
      const day = e.target.closest('[data-mk-day]');
      if (!day) return;
      st[day.dataset.mkDay] = /^\d{4}-\d{2}-\d{2}$/.test(day.value) ? day.value : '';
      await reloadSub(true);
      render();
    });
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia(PHONE);
      const redraw = () => { if (st.data && !el.hidden) render(); };
      // (A phone turned, or a window narrowed: the arrows follow.)
      window.addEventListener('resize', () => { for (const strip of el.querySelectorAll('[data-mk-strip]')) stripArrows(strip); }, { passive: true });
      if (mq.addEventListener) mq.addEventListener('change', redraw); else if (mq.addListener) mq.addListener(redraw);
    }
  }
  function onLang(isOpen) { if (isOpen) render(); }
  function reset() {
    Object.assign(st, { sub: 'overview', period: 'month', from: '', to: '', data: null, key: '', loadedAt: 0, failed: false, settings: null, saving: false, cust: null, custKey: '', custAt: 0, links: null, linksKey: '', linksAt: 0, made: null, form: { target: 'home', place: 'ig-post', campaign: '', partner: '' }, partnerForm: null, busy: false, msgs: null, msgsAt: 0, mq: '', offer: { aud: 'all', gov: '', email: true, wa: true, text: '' }, openOffer: null, offerList: null, occ: null, occAt: 0, designCounts: null, occEdit: null });
    const el = section();
    if (el) el.innerHTML = '';
  }

  // ---------- Coupon results on «الكوبونات»'s rows (stage 3, §8) ----------
  // admin.js: loadCoupons() awaits loadCouponResults(adminApi); each coupon row adds couponLine(coupon).
  let couponResults = {};
  async function loadCouponResults(api) {
    try { couponResults = ((await api('/api/admin/marketing/coupons')) || {}).results || {}; } catch (e) { couponResults = {}; }
  }
  /** «اتستخدم ٥ مرات في طلبات مدفوعة، مبيعاتها ١٬٤٦٠ ج.م.، خصم ١٤٦ ج.م.» (or nothing yet). */
  function couponLine(c) {
    const r = c && couponResults[String(c.code || '').toUpperCase()];
    if (!r || !r.uses || !window.POD) return '';
    return `<small class="mk-cp-line" data-mk-cp="${esc(c.code)}">${esc(`${P().plural('mkt.cp.uses', r.uses)}${SEP()}${t('mkt.cp.salesOf', { v: money(r.sales) })}${SEP()}${t('mkt.cp.discount', { v: money(r.discount) })}`)}</small>`;
  }

  // ---------- Finance's expense form: an advertising expense's channel and campaign (stage 3, picture m5) ----------
  // Shown under «النوع» only for «إعلانات»; sent with the expense (admin-accounts.js asks expenseFields()). «الحملات
  // والمؤثرين» reads them back (decision 3: typed once).
  const AD_CHANNELS = ['instagram', 'facebook', 'tiktok', 'google', 'influencer', 'print', 'other'];
  let adNames = false;
  function drawExpenseFields() {
    const box = $('exp-ad-ch');
    if (!box || !window.POD) return;
    const was = (box.querySelector('input:checked') || {}).value || '';
    box.innerHTML = AD_CHANNELS.map((c) => `<label class="mk-exp-chip"><input type="radio" name="exp-ad-ch" value="${c}"${was === c ? ' checked' : ''}><span>${esc(t('mkt.exp.ch.' + c))}</span></label>`).join('');
    const legend = document.querySelector('#exp-ad legend');
    if (legend) legend.textContent = t('mkt.exp.channel');
    const lab = document.querySelector('label[for="exp-ad-camp"] span');
    if (lab) lab.textContent = t('mkt.exp.campaign');
  }
  function followCategory() {
    const cat = $('exp-cat');
    const wrap = $('exp-ad');
    if (!cat || !wrap) return;
    wrap.hidden = cat.value !== 'marketing';
    // (Suggestions: the campaigns and influencers made in «الحملات والمؤثرين», for those who may see them.)
    if (!wrap.hidden && !adNames && H && H.can && H.can('marketing.view')) {
      adNames = true;
      H.api('/api/admin/marketing/links').then((r) => {
        const list = $('exp-ad-names');
        if (list) list.innerHTML = (r.campaignNames || []).map((n) => `<option value="${esc(n)}"></option>`).join('');
      }).catch(() => { adNames = false; });
    }
  }
  /** What admin-accounts.js sends with an expense: { channel, campaign } for «إعلانات», else nothing. */
  function expenseFields() {
    const cat = $('exp-cat');
    if (!cat || cat.value !== 'marketing') return {};
    const ch = document.querySelector('#exp-ad-ch input:checked');
    const camp = ($('exp-ad-camp') || {}).value || '';
    return { ...(ch ? { channel: ch.value } : {}), ...(camp.trim() ? { campaign: camp.trim() } : {}) };
  }
  function setupExpense() {
    const cat = $('exp-cat');
    const form = $('acc-exp-form');
    if (!cat || !form || form.dataset.mkReady) return;
    form.dataset.mkReady = '1';
    drawExpenseFields();
    cat.addEventListener('change', followCategory);
    // (A fresh form after saving keeps the type: shown again for «إعلانات».)
    form.addEventListener('reset', () => setTimeout(followCategory, 0));
    new MutationObserver(followCategory).observe(cat, { childList: true });
    document.addEventListener('pod:langchange', drawExpenseFields);
    followCategory();
  }

  // ---------- Until admin.js is wired: the tab looks after itself ----------
  // (The menu's «التسويق» button sets #dash's data-screen through admin.js's showTab; this section is shown and drawn
  // then. admin.js's own hooks, once wired, do the same; both together do no harm.)
  function selfHost() {
    const token = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
    const perms = () => { try { const s = JSON.parse(sessionStorage.getItem('pod-mk-perms') || 'null'); return new Set(s || []); } catch (e) { return new Set(); } };
    return {
      fromAdmin: false,
      api: (url, o = {}) => P().api(url, { ...o, headers: { ...(o.headers || {}), Authorization: `Bearer ${token()}` } }),
      toast: (m, kind) => (P().toast ? P().toast(m, kind) : undefined),
      can: (p) => perms().has(p),
    };
  }
  function selfWire() {
    const dash = $('dash');
    const el = section();
    if (!dash || !el) return;
    // A device where a team member signed in to the dashboard is never counted on the site (docs/marketing §1).
    const markStaff = () => { if (!dash.hidden) { try { localStorage.setItem('pod-staff', '1'); } catch (e) { /* private mode */ } } };
    let timer = null;
    const follow = async () => {
      markStaff();
      const on = dash.dataset.screen === 'marketing' && !dash.hidden;
      if (wired) return;
      el.hidden = !on;
      if (on) {
        // (Who is signed in, for what the tools card offers: the session's permissions.)
        if (!H) {
          init(selfHost());
          try { const s = await selfHost().api('/api/admin/session'); sessionStorage.setItem('pod-mk-perms', JSON.stringify(s.perms || [])); } catch (e) { /* signed out */ }
        }
        await show({});
        if (!timer) timer = setInterval(() => { if (!el.hidden && !wired) show({ auto: true }); }, 15000);
      }
    };
    new MutationObserver(follow).observe(dash, { attributes: true, attributeFilter: ['data-screen', 'hidden'] });
    follow();
    document.addEventListener('pod:langchange', () => { if (!wired && !el.hidden) render(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { selfWire(); setupExpense(); });
  else { selfWire(); setupExpense(); }

  return { init, show, onLang, reset, helpers, expenseFields, loadCouponResults, couponLine };
})();
if (typeof module !== 'undefined') module.exports = window.AdminMarketing;
