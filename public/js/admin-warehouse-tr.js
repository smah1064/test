/*
 * Admin → «المخزن» → «التحويلات»: transfers between our places (phase 2, stage 2; Management's answer 4 of 3 Dec 2026,
 * W-85; the pictures pl-4a … pl-4d and their proposals approved the same day, W-90 points 8, 9 and 11; drawn by
 * docs/warehouse/mockup-places/s4-transfer.js).
 *
 *  - The list (picture 4b): the pieces on the way, the transfers waiting for Management and, for Management & Finance,
 *    the value on the way; the transfers of the place picked in the switcher (both the ones it sends and the ones it
 *    receives) in three groups: «في الطريق», «مستني الإدارة», «خلصت»; «+ تحويل جديد»; a transfer and the books.
 *  - On top of the list, stage 4 (picture pl-5a; W-86, W-90 point 10): the refill suggestions of the places shown
 *    (GET /api/admin/warehouse/refills, following the switcher), one group per route with «حوّل N من …» for the sending
 *    place's storekeeper and Management, which opens «تحويل جديد» filled; the receiving place sees it as information;
 *    then what no place has spare for, and the way to «قائمة الشراء». Nothing with one place or without quantities.
 *    Another screen opens a route's form with kit.open('tr', { refillGo: { from, to } }).
 *  - «تحويل جديد» (picture 4a): from (the place picked, or the person's only place) and to; each stock item picked by
 *    name, code or its label's QR (kit.scan), counted per size × colour with what the sending place has free under each
 *    box; «بعد التحويل» (each place now and after); the value for Management & Finance; under the sender's minimum a
 *    warning only, pieces held for paid orders asked first (W-90 point 8); «ابعت التحويل» → TR-…, its slip printed.
 *  - A transfer open: its slip «إذن تحويل بين أماكننا» (a QR of its number, from and to, the lines with their codes,
 *    the pieces, two signatures, never a price: W-90 point 11; printed again with «اطبع»; «الغي التحويل ده» while it is
 *    on the way, by the sending place) beside the count (picture 4c): what was sent, and per line good / damaged /
 *    missing (missing works itself out, and can be typed), photos of the damaged pieces, «سجّل الاستلام»; once counted,
 *    what was counted; a gap waits for Management, whose decision card (js/admin-warehouse-decide.js, picture 4d) is
 *    drawn under it for him.
 *
 * Who: anyone with «المخزن» reads it (the place switcher decides which places); sending and cancelling need «يصرف
 * للإنتاج» (wh.issue) and working in the sending place, counting needs «يستلم بضاعة» (wh.receive) and working in the
 * receiving place; the gap is Management's. The server checks each again (src/warehouse-routes.js, src/wh-transfers.js).
 * Quantities need wh.qty, money wh.prices (the server leaves them out).
 * Registers into js/admin-warehouse.js; its words: js/i18n-admin-warehouse-tr.js; styles: css/admin-warehouse-tr.css.
 * The pure helpers at the top need no page (test/wh-ui-tr.test.js).
 */
window.AdminWarehouseTr = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** A line's key: its stock item and its size × colour. */
  const keyOf = (materialId, variantId) => `${materialId || ''}\u0000${variantId || ''}`;
  const blank = (v) => v == null || String(v).trim() === '';
  /** Which form a counted word takes in Arabic: 1, 2, 3–10, else («قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة»). */
  const formOf = (n) => { const v = Number(n); return v === 1 ? 'one' : v === 2 ? 'two' : Number.isInteger(v) && v >= 3 && v <= 10 ? 'few' : 'many'; };
  /** The list's three groups, in the picture's order. */
  const GROUPS = ['sent', 'waiting', 'done'];
  /** The groups the filter shows: [{ id, list }]. */
  function groupsOf(d, filter = 'all') {
    const g = { sent: (d && d.sent) || [], waiting: (d && d.waiting) || [], done: (d && d.done) || [] };
    return GROUPS.filter((k) => filter === 'all' || filter === k).map((k) => ({ id: k, list: g[k] }));
  }
  /**
   * The list's numbers: the pieces on the way (sent and not counted yet; null when the quantities are hidden), the
   * transfers on the way and those waiting for Management, and the value on the way (what was sent and not counted, and
   * each gap still on the way; null without prices).
   */
  function totals(d) {
    const sent = (d && d.sent) || [];
    const waiting = (d && d.waiting) || [];
    const qty = sent.every((n) => n.pieces != null);
    const priced = sent.every((n) => n.value != null) && waiting.every((n) => n.gap && n.gap.cost != null);
    return {
      pieces: qty ? round3(sent.reduce((s, n) => s + (Number(n.pieces) || 0), 0)) : null,
      onWay: sent.length,
      waiting: waiting.length,
      value: priced ? round2(sent.reduce((s, n) => s + (Number(n.value) || 0), 0) + waiting.reduce((s, n) => s + (Number(n.gap.cost) || 0), 0)) : null,
    };
  }
  /** A transfer by its id in the list (or one asked for on its own: `extra`). */
  const findTr = (d, id) => (id ? [...((d && d.sent) || []), ...((d && d.waiting) || []), ...((d && d.done) || []), ...((d && d.extra) || [])].find((n) => n.id === id) || null : null);
  /**
   * A stock item's lines as the grid shows them: one row per colour, each with its sizes; null for an item with a single
   * line (no sizes or colours). Lines no longer on the product and stock not split yet are left out (as «استلام»).
   */
  function colourRows(lines) {
    const list = (lines || []).filter((l) => l && !l.gone && !l.unsplit);
    if (!list.length || (list.length === 1 && !list[0].id)) return null;
    const rows = [];
    for (const l of list) {
      let r = rows.find((x) => x.colorId === (l.colorId || ''));
      if (!r) rows.push(r = { colorId: l.colorId || '', color: l.color || null, hex: l.hex || '', cells: [] });
      r.cells.push(l);
    }
    return rows;
  }
  /**
   * What the send form holds, as the server takes it: `values` { materialId: { variantId: typed } }, `order` the items in
   * the order they were added. Returns { lines: [{ materialId, variantId, qty }], bad: [key], total }; empty and 0 left out.
   */
  function formLines(values, order, qtyOf) {
    const lines = [];
    const bad = [];
    for (const mid of [...new Set([...(order || []), ...Object.keys(values || {})])]) {
      for (const [vid, typed] of Object.entries((values || {})[mid] || {})) {
        if (blank(typed)) continue;
        const q = qtyOf(typed, { min: 0 });
        if (q === undefined) { bad.push(keyOf(mid, vid)); continue; }
        if (q > 0) lines.push({ materialId: mid, variantId: vid, qty: q });
      }
    }
    return { lines, bad, total: round3(lines.reduce((s, l) => s + l.qty, 0)) };
  }
  /**
   * A line at the sending place, as GET /api/admin/warehouse?place=<from> sends it: on its shelf there, held for paid
   * orders, held by waste waiting for Management (#222), free to send, its minimum. null when the quantities are hidden.
   */
  function availOf(line) {
    if (!line || line.shelf == null) return null;
    const shelf = Number(line.shelf) || 0;
    const reserved = Number(line.reserved) || 0;
    const held = Number(line.wasteHeld) || 0;
    const available = line.available != null ? Number(line.available) : round3(shelf - reserved - held);
    return { shelf, reserved, held, available, lowAt: line.lowAt == null || (line.mode && line.mode !== 'stock') ? null : Number(line.lowAt) };
  }
  /**
   * What sending `qty` of a line does at the sending place (`a`: availOf): 'over' (more than its shelf: refused), 'held'
   * (into pieces waste waiting for Management holds: refused), 'reserved' (into pieces held for paid orders: asked
   * first), 'low' (it goes under the minimum: a warning only), else 'ok'. `after`: what stays on the shelf.
   */
  function lineCheck(qty, a) {
    if (!a) return { state: 'ok', after: null };
    const after = round3(a.shelf - qty);
    if (qty > a.shelf + 1e-9) return { state: 'over', after };
    if (qty > a.shelf - a.held + 1e-9) return { state: 'held', after };
    if (qty > a.available + 1e-9) return { state: 'reserved', after };
    if (a.lowAt != null && a.available - qty <= a.lowAt + 1e-9) return { state: 'low', after };
    return { state: 'ok', after };
  }
  /**
   * About what a line is worth per piece (W-90 point 11: Management & Finance only): the line's value over all its
   * pieces (each place's, on the way, at printers & workshops). null without prices.
   */
  function unitCost(line) {
    if (!line || line.value == null) return null;
    const ours = Object.values(line.atPlaces || {}).reduce((s, q) => s + (Number(q) || 0), 0);
    const all = ours + (Number(line.onTheWay) || 0) + (Number(line.between) || 0) + (Number(line.atWorkshops) || 0);
    return all > 1e-9 ? round2(Number(line.value) / all) : null;
  }
  /**
   * What the receiving place counted (picture 4c), from what was typed: `typed` { [key]: { good, damaged, missing } }.
   * A box left empty works itself out: «سليم» is what was sent less the damaged and missing until it is typed, then
   * «ناقص» is what was sent less the good and damaged until it is typed. Returns { rows: [{ materialId, variantId, sent,
   * good, damaged, missing, auto: 'good' | 'missing' | '', err: '' | 'badQty' | 'sum' }], sent, good, damaged, missing,
   * gap, err }. Without the quantities (`sent` unknown) nothing works itself out: the server does it.
   */
  function countOf(lines, typed, qtyOf) {
    const out = { rows: [], sent: 0, good: 0, damaged: 0, missing: 0, gap: 0, err: '' };
    for (const l of lines || []) {
      const t = (typed || {})[keyOf(l.materialId, l.variantId)] || {};
      const read = (k) => (blank(t[k]) ? null : qtyOf(t[k], { min: 0 }));
      const sent = l.qty == null ? null : Number(l.qty);
      let good = read('good');
      let damaged = read('damaged');
      let missing = read('missing');
      let err = [good, damaged, missing].some((x) => x === undefined) ? 'badQty' : '';
      let auto = '';
      if (!err) {
        if (damaged == null) damaged = 0;
        if (sent == null) {
          if (good == null) good = 0;
        } else if (good == null) {
          if (missing == null) missing = 0;
          good = round3(sent - damaged - missing);
          auto = 'good';
        } else if (missing == null) {
          missing = round3(sent - good - damaged);
          auto = 'missing';
        }
        if (sent != null && (good < -1e-9 || missing < -1e-9 || Math.abs(good + damaged + missing - sent) > 1e-9)) err = 'sum';
      }
      out.rows.push({ materialId: l.materialId, variantId: l.variantId || '', sent, good, damaged, missing, auto, err });
      if (err && !out.err) out.err = err;
      if (!err) {
        out.sent = round3(out.sent + (sent || 0));
        out.good = round3(out.good + good);
        out.damaged = round3(out.damaged + damaged);
        out.missing = round3(out.missing + (missing || 0));
      }
    }
    out.gap = round3(out.damaged + out.missing);
    return out;
  }
  /** The count as it is sent: { lines: [{ materialId, variantId, good, damaged, missing? }] }, or { error, line }. */
  function cleanCount(lines, typed, qtyOf) {
    const c = countOf(lines, typed, qtyOf);
    const bad = c.rows.find((r) => r.err);
    if (bad) return { error: bad.err, line: (lines || []).find((l) => l.materialId === bad.materialId && (l.variantId || '') === bad.variantId) };
    if (!c.rows.length) return { error: 'needLine' };
    return { lines: c.rows.map((r) => ({ materialId: r.materialId, variantId: r.variantId, good: r.good, damaged: r.damaged, ...(r.missing != null ? { missing: r.missing } : {}) })) };
  }
  /** What a transfer's received lines add up to: { sent, good, damaged, missing } (null where hidden). */
  function receivedSum(n) {
    const lines = (n && n.received && n.received.lines) || [];
    const sum = (k) => (lines.every((l) => l[k] != null) ? round3(lines.reduce((s, l) => s + (Number(l[k]) || 0), 0)) : null);
    return { sent: sum('sent'), good: sum('good'), damaged: sum('damaged'), missing: sum('missing') };
  }
  /** The QR library (vendor/qrcode-generator-1.4.4.js, global `qrcode`), as «ملصقات QR» uses it. */
  const lib = () => (typeof window !== 'undefined' && window.qrcode) || (typeof qrcode !== 'undefined' ? qrcode : null); // eslint-disable-line no-undef
  /** The slip's QR: the transfer's number (error correction M; scalable, a quiet zone of 2 modules). '' without the library. */
  function qrSvg(text) {
    const Q = lib();
    if (!Q || !text) return '';
    const q = Q(0, 'M');
    q.addData(String(text));
    q.make();
    return q.createSvgTag({ cellSize: 1, margin: 2, scalable: true }).replace('<svg ', '<svg class="tr-qrsvg" aria-hidden="true" focusable="false" ');
  }
  // ---------- Refill suggestions (picture pl-5a; W-86, W-90 point 10) ----------
  const lineAtKey = (materialId, variantId, placeId) => `${materialId || ''}\u0000${variantId || ''}\u0000${placeId || ''}`;
  /**
   * GET /api/admin/warehouse/refills laid out as the card draws it: each route's lines with what is still to buy at the
   * place they go to (`buy`, «+ شراء ٢»: on the route's first line of it only), the short lines no route touches
   * (`alone`: «مفيش زيادة في أي مكان: للشراء»), and the short lines a route covers in part (`rest`: «الباقي بعد التحويل
   * كمان في قائمة الشراء»).
   */
  function refillPlan(r) {
    const routes = (r && r.routes) || [];
    const short = (r && r.short) || [];
    const routed = new Set();
    for (const x of routes) for (const l of x.lines || []) routed.add(lineAtKey(l.materialId, l.variantId, x.to));
    const left = new Map();
    for (const s of short) { const k = lineAtKey(s.materialId, s.variantId, s.placeId); left.set(k, round3((left.get(k) || 0) + (Number(s.qty) || 0))); }
    const told = new Set();
    const withBuy = (x, l) => {
      const k = lineAtKey(l.materialId, l.variantId, x.to);
      const buy = told.has(k) ? 0 : left.get(k) || 0;
      told.add(k);
      return { ...l, buy };
    };
    return {
      routes: routes.map((x) => ({ ...x, lines: (x.lines || []).map((l) => withBuy(x, l)) })),
      alone: short.filter((s) => !routed.has(lineAtKey(s.materialId, s.variantId, s.placeId))),
      rest: short.filter((s) => routed.has(lineAtKey(s.materialId, s.variantId, s.placeId))),
    };
  }
  /** «حوّل …»: what a route fills «تحويل جديد» with: from, to, its items in order and each line's quantity. */
  function routeForm(route) {
    const order = [];
    const values = {};
    for (const l of (route && route.lines) || []) {
      if (!order.includes(l.materialId)) order.push(l.materialId);
      const v = (values[l.materialId] ||= {});
      const vid = l.variantId || '';
      v[vid] = round3((v[vid] || 0) + (Number(l.qty) || 0));
    }
    return { from: (route && route.from) || '', to: (route && route.to) || '', order, values };
  }
  /** A route by its places (the answer may have moved on since the card was drawn). */
  const findRoute = (r, from, to) => ((r && r.routes) || []).find((x) => x.from === from && x.to === to) || null;
  const helpers = { GROUPS, keyOf, formOf, groupsOf, totals, findTr, colourRows, formLines, availOf, lineCheck, unitCost, countOf, cleanCount, receivedSum, qrSvg, refillPlan, routeForm, findRoute };

  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers };

  // ==================== The page ====================
  const DRAFT = 'pod-wh-tr-draft';
  const MAX_PHOTOS = 6;
  /** Photos picked and not sent yet: their object URLs, let go of later. */
  const URLS = new Set();
  let findTimer = null;
  let findSeq = 0;
  const S = (kit) => {
    const st = kit.state('tr');
    st.filter ||= 'all';
    st.count ||= {};
    st.files ||= [];
    return st;
  };

  // ---------- Small pieces ----------
  const sepOf = (kit) => (kit.ar() ? '، ' : ' · ');
  /** A name kept in its own direction inside a sentence of the other language. */
  const iso = (v) => (v ? `\u2068${v}\u2069` : '');
  const arrow = (kit) => (kit.ar() ? '←' : '→');
  const pcs = (kit, n) => kit.t(`wh.tr.pc.${formOf(n)}`, { n: kit.num(n) });
  const trs = (kit, n) => kit.t(`wh.tr.n.${formOf(n)}`, { n: kit.num(n) });
  /** One of our places by id: its name ({ en, ar } from the server or the switcher's list). */
  const placeOf = (kit, id, name) => kit.tr(name) || kit.tr((kit.ourPlace(id) || {}).name) || id || '';
  const fromName = (kit, n) => placeOf(kit, n.from, n.fromName);
  const toName = (kit, n) => placeOf(kit, n.to, n.toName);
  /** «📍 الرئيسي ← 📍 مدينة نصر» (each name a pill). */
  const way = (kit, n) => `<span class="tr-way"><span class="tr-tag from">📍 <bdi>${kit.esc(fromName(kit, n))}</bdi></span><span class="tr-arrow" aria-hidden="true">${arrow(kit)}</span><span class="tr-tag to">📍 <bdi>${kit.esc(toName(kit, n))}</bdi></span></span>`;
  /** A line's name: the warehouse's own (from the home's items), else the server's. */
  const nameOf = (kit, l) => kit.lineName(l.materialId, l.variantId) || kit.tr(l.name) || '—';
  const codeOf = (kit, l) => l.code || (kit.lineOf(kit.itemOf(l.materialId), l.variantId) || {}).code || '';
  /** A transfer's lines in a few words: «تيشيرت أبيض S ×٦، مج سيراميك ×١٢». */
  function linesText(kit, lines, max = 2) {
    const list = (lines || []).map((l) => `${iso(nameOf(kit, l))}${kit.seesQty() && l.qty != null ? ` ×${kit.num(l.qty)}` : ''}`);
    const sep = kit.ar() ? '، ' : ', ';
    return list.length > max ? `${list.slice(0, max).join(sep)}${sep}${kit.t('wh.andMore', { n: kit.num(list.length - max) })}` : list.join(sep);
  }
  /** «الخميس، ١٧ ديسمبر ٢٠٢٦، ١٠:٤٠ ص» / "Thursday, 17 Dec 2026 · 10:40" (Cairo's). */
  function stamp(kit, at) {
    const d = new Date(at || Date.now());
    if (Number.isNaN(d.getTime())) return '';
    const loc = kit.ar() ? 'ar-EG' : 'en-GB';
    const day = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: kit.ar() ? 'long' : 'short', year: 'numeric', timeZone: 'Africa/Cairo' });
    const time = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
    return `${day}${sepOf(kit)}${time}`;
  }
  /** Who is sending: the name on the dashboard's corner (the server writes the same name on the note). */
  const myName = (kit) => { const el = document.getElementById('na-name'); return (el && el.textContent.trim()) || kit.who(null); };
  /** The places this person works in (every place for Management and Finance). */
  function myPlaces(kit) {
    const w = kit.where();
    if (!w) return [];
    return Array.isArray(w.mine) ? w.list.filter((p) => w.mine.includes(p.id)) : w.list;
  }
  const worksIn = (kit, id) => { const w = kit.where(); return Boolean(w) && (w.mine == null || (Array.isArray(w.mine) && w.mine.includes(id))); };
  const canSend = (kit) => kit.has('wh.issue') && myPlaces(kit).length > 0 && ((kit.where() || {}).list || []).length > 1;
  const canReceive = (kit, n) => n.status === 'sent' && kit.has('wh.receive') && worksIn(kit, n.to);
  const canCancel = (kit, n) => n.status === 'sent' && kit.has('wh.issue') && worksIn(kit, n.from);
  const errRule = (kit, msg) => (msg ? `<div class="rule bad tr-err" role="alert"><span aria-hidden="true">⚠</span><span>${kit.esc(msg)}</span></div>` : '');
  /** A sentence with a few words in bold: `{b}` in its words is `bKey`'s (both escaped). */
  const withB = (kit, key, bKey) => kit.t(key, { b: '\u0001' }).split('\u0001').map((x) => kit.esc(x)).join(`<b>${kit.esc(kit.t(bKey))}</b>`);
  const toTop = () => { try { window.scrollTo({ top: 0 }); } catch (e) { /* none */ } };
  const backTop = (kit, extra = '') => `<div class="wacts ws-top tr-top"><button type="button" class="btn btn-sm" data-tr-list>${kit.ar() ? '→' : '←'} ${kit.esc(kit.t('wh.tr.all'))}</button>${extra}</div>`;
  function statusTag(kit, n) {
    if (n.status === 'cancelled') return kit.tag(kit.t('wh.tr.st.cancelled'), 'red');
    if (n.status === 'waiting') return kit.tag(kit.t('wh.tr.st.waiting'), 'amber');
    if (n.status === 'received') return kit.tag(kit.t(n.decision ? 'wh.tr.st.decided' : 'wh.tr.st.received'), 'green');
    return kit.tag(kit.t('wh.tr.st.sent'), 'violet');
  }

  // ---------- Loading ----------
  /** The stock items as the sending place has them (each line's shelf, reserved and free there). */
  async function loadFrom(kit, st) {
    const s = st.send;
    if (!s || !s.from) return;
    if (st.at && st.at.place === s.from && Date.now() - st.at.time < 15000) return;
    try {
      const r = await kit.api(`/api/admin/warehouse?place=${encodeURIComponent(s.from)}`);
      st.at = { place: s.from, items: (r && r.items) || [], time: Date.now() };
    } catch (e) {
      st.at = { place: s.from, items: null, time: Date.now() };
    }
  }
  async function load(kit) {
    const st = S(kit);
    const q = kit.placeQuery();
    // (Stage 4: the refill suggestions of the places shown, beside the list; none with one place or without quantities.
    // The list still opens if they can't be read.)
    const [d, refill] = await Promise.all([
      kit.api(`/api/admin/warehouse/transfers${q ? `?${q}` : ''}`),
      kit.seesQty() ? Promise.resolve().then(() => kit.api(kit.withPlace('/api/admin/warehouse/refills'))).catch(() => null) : null,
    ]);
    d.refill = refill;
    // (Opened from a suggestion elsewhere, e.g. the home's «حوّل ١٢ من الرئيسي»: kit.open('tr', { refillGo: { from, to } }).)
    if (st.refillGo) {
      const go = st.refillGo;
      st.refillGo = null;
      const route = findRoute(refill, go.from, go.to);
      if (route && route.canSend) fillFromRoute(kit, st, route);
      else kit.toast(kit.t('wh.tr.rf.gone'), 'error');
    }
    if (st.send) await loadFrom(kit, st);
    if (st.open && !findTr(d, st.open)) {
      try { d.extra = [(await kit.api(`/api/admin/warehouse/transfers/${encodeURIComponent(st.open)}`)).note]; } catch (e) { d.extra = []; }
    }
    return d;
  }

  // ==================== The list (picture 4b) ====================
  // ---------- Stage 4: the refill suggestions on top of the list (picture pl-5a; W-86, W-90 point 10) ----------
  // Spare = what a place has available − its own minimum: transferred first, only the rest bought. One card, one group
  // per route (from → to): its lines with both places' numbers, who sends it, and «حوّل N من …» for whoever may (the
  // sending place's storekeeper, Management), which opens «تحويل جديد» filled; the receiving place sees it as
  // information («الاقتراح عند …: هو اللي بيبعت»). Then the lines no place has spare for, and the way to «قائمة الشراء».
  const SHORT_MAX = 6;
  const REST_MAX = 4;
  /** A line as the answer names it: «تيشيرت قطن سادة أسود M», its item's icon and unit. */
  function rfNamed(kit, d, materialId, variantId) {
    const m = (((d && d.refill && d.refill.items) || []).find((x) => x.id === materialId)) || null;
    const line = m ? (m.lines || []).find((x) => x.id === (variantId || '')) || null : null;
    const part = line ? [kit.tr(line.color), kit.tr(line.size)].filter(Boolean).join(' ') : '';
    const kind = (m && m.kind) || (kit.itemOf(materialId) || {}).kind;
    return { name: m ? `${m.name}${part ? ` ${part}` : ''}` : kit.lineName(materialId, variantId) || '—', unit: (m && m.unit) || 'piece', icon: kit.KIND_ICO[kind] || '📦' };
  }
  /** Names in a sentence: «محمود حسن»، «محمود حسن وعلي»، "Mahmoud and Ali". */
  function namesOf(kit, names) {
    const list = names.map(iso);
    if (list.length < 2) return list.join('');
    return `${list.slice(0, -1).join(kit.ar() ? '، ' : ', ')}${kit.ar() ? ' و' : ' and '}${list[list.length - 1]}`;
  }
  /** «📍 مدينة نصر», a place's pill. */
  const placePill = (kit, id, name) => `<span class="tr-tag">📍 <bdi>${kit.esc(placeOf(kit, id, name))}</bdi></span>`;
  /** The place that needs it: «مدينة نصر: متاح ٣ والحد ١٥، يعني محتاج ١٢» (with what is already on the way to it). */
  function needSaid(kit, place, available, min, need) {
    const way = round3((Number(min) || 0) - (Number(available) || 0) - (Number(need) || 0));
    return kit.t(way > 1e-9 ? 'wh.tr.rf.needsWay' : 'wh.tr.rf.needs', { place: iso(place), a: kit.num(available), way: kit.num(way), min: kit.num(min), need: kit.num(need) });
  }
  /** What the side says under a number to buy: «شراء», «رول، شراء». */
  const toBuyWord = (kit, unit) => (!unit || unit === 'piece' ? kit.t('wh.tr.rf.toBuy') : kit.t('wh.tr.rf.toBuyUnit', { unit: kit.ar() ? kit.unit(unit) : kit.unit(unit).toLowerCase() }));
  function rfLine(kit, d, route, l) {
    const { t, esc } = kit;
    const n = rfNamed(kit, d, l.materialId, l.variantId);
    const from = fromName(kit, route);
    const spareKey = `wh.tr.rf.spare${Number(l.fromReserved) > 1e-9 ? 'Res' : ''}${l.fromMin == null ? 'NoMin' : ''}`;
    const spare = t(spareKey, { place: iso(from), a: kit.num(l.fromAvailable), shelf: kit.num(l.fromShelf), res: kit.num(l.fromReserved), min: kit.num(l.fromMin), spare: kit.num(l.spare) });
    const side = `<div class="q tr-rf-q"><b>${kit.num(l.qty)}</b><small>${esc(t('wh.tr.rf.transfer'))}</small>${l.buy > 1e-9 ? `<small class="tr-rf-buy">${esc(t('wh.tr.rf.buyMore', { n: kit.num(l.buy) }))}</small>` : ''}</div>`;
    return kit.row(kit.ico(n.icon), esc(n.name), `${esc(needSaid(kit, toName(kit, route), l.toAvailable, l.toMin, l.need))}<br>${esc(spare)}`, side, `data-tr-rf-line="${esc(l.materialId)}|${esc(l.variantId || '')}"`);
  }
  function rfRoute(kit, d, route) {
    const { t, esc } = kit;
    const from = fromName(kit, route);
    const to = toName(kit, route);
    const names = (route.senders || []).filter(Boolean);
    const who = names.length ? namesOf(kit, names) : '';
    const by = t('wh.tr.rf.sentBy', { who: who ? `${who} (${iso(from)})` : iso(from) });
    const said = route.canSend ? t(who ? 'wh.tr.rf.onList' : 'wh.tr.rf.onListPlace', { who, from: iso(from), to: iso(to) }) : t('wh.tr.rf.info', { from: iso(from) });
    const go = route.canSend ? `<button type="button" class="btn btn-sm btn-dark tr-rf-go" data-tr-rf-go data-f="${esc(route.from)}" data-t="${esc(route.to)}">${esc(t('wh.tr.rf.go', { n: kit.num(route.pieces), from: iso(from) }))}</button>` : '';
    return `<div class="tr-rf-route" data-tr-rf-route="${esc(route.from)}|${esc(route.to)}">
      <div class="tr-ghead tr-rf-head"><span aria-hidden="true">🔁</span>${way(kit, route)}<span class="tr-rf-by">${esc(by)}</span></div>
      ${route.lines.map((l) => rfLine(kit, d, route, l)).join('')}
      <div class="tr-rf-foot${route.canSend ? '' : ' info'}"><span class="muted small">${esc(said)}</span>${go}</div>
    </div>`;
  }
  /** «مفيش زيادة في أي مكان: للشراء»: the lines no place has spare for, and the way to «قائمة الشراء». */
  function rfShort(kit, d, plan) {
    const { t, esc } = kit;
    if (!plan.alone.length && !plan.rest.length) return '';
    const rows = plan.alone.slice(0, SHORT_MAX).map((s) => {
      const n = rfNamed(kit, d, s.materialId, s.variantId);
      const place = placeOf(kit, s.placeId, s.placeName);
      const side = `<div class="q tr-rf-q"><b>${kit.num(s.qty)}</b><small>${esc(toBuyWord(kit, n.unit))}</small></div>`;
      return kit.row(kit.ico(n.icon), `${esc(n.name)} ${placePill(kit, s.placeId, s.placeName)}`, `${esc(needSaid(kit, place, s.available, s.min, s.qty))}<br>${esc(t('wh.tr.rf.noSpare'))}`, side, `data-tr-rf-short="${esc(s.materialId)}|${esc(s.variantId || '')}"`);
    }).join('');
    const more = plan.alone.length > SHORT_MAX ? `<p class="muted small tr-rf-more">${esc(t('wh.tr.rf.shortMore', { n: kit.num(plan.alone.length - SHORT_MAX) }))}</p>` : '';
    const group = plan.alone.length ? `<div class="tr-rf-route tr-rf-short"><div class="tr-ghead"><span aria-hidden="true">🛒</span>${esc(t('wh.tr.rf.short'))}</div>${rows}${more}</div>` : '';
    const sep = kit.ar() ? '، ' : ', ';
    const rest = plan.rest.map((s) => `${iso(rfNamed(kit, d, s.materialId, s.variantId).name)} ${kit.num(s.qty)}`);
    const restSaid = rest.length > REST_MAX ? `${rest.slice(0, REST_MAX).join(sep)}${sep}${t('wh.andMore', { n: kit.num(rest.length - REST_MAX) })}` : rest.join(sep);
    const said = rest.length ? t('wh.tr.rf.rest', { lines: restSaid }) : t('wh.tr.rf.restNone');
    const n = Number(((kit.home() || {}).todo || {}).toBuy) || 0;
    const go = `<button type="button" class="btn btn-sm tr-rf-buybtn" data-wh-view="buy">${esc(n ? t('wh.tr.rf.toBuyGo', { lines: kit.lines(n) }) : t('wh.tab.buy'))} ${arrow(kit)}</button>`;
    return `${group}<div class="tr-rf-foot tr-rf-end"><span class="muted small">${esc(said)}</span>${go}</div>`;
  }
  function refillHtml(kit, d) {
    const { t, esc } = kit;
    const r = d && d.refill;
    if (!r || (!(r.routes || []).length && !(r.short || []).length)) return '';
    const st = S(kit);
    const plan = refillPlan(r);
    const fold = Boolean(st.rfFold);
    const pieces = round3(plan.routes.reduce((s, x) => s + (Number(x.pieces) || 0), 0));
    const sub = !fold ? t('wh.tr.rf.sub') : plan.routes.length ? t('wh.tr.rf.foldedSub', { routes: t(`wh.tr.rf.n.${formOf(plan.routes.length)}`, { n: kit.num(plan.routes.length) }), pieces: pcs(kit, pieces) }) : t('wh.tr.rf.short');
    const btn = `<button type="button" class="btn btn-sm tr-rf-fold" data-tr-rf-fold aria-expanded="${!fold}" aria-controls="tr-rf-body">${esc(t(fold ? 'wh.tr.rf.unfold' : 'wh.tr.rf.fold'))} <span aria-hidden="true">${fold ? '▾' : '▴'}</span></button>`;
    const body = fold ? '' : `<div class="wrows tr-rf-rows" id="tr-rf-body">${plan.routes.map((x) => rfRoute(kit, d, x)).join('')}${rfShort(kit, d, plan)}</div>`;
    return `<div class="wcard tr-rf${fold ? ' folded' : ''}" data-tr-rf><div class="whead"><h2>${esc(t('wh.tr.rf.title'))}<small>${esc(sub)}</small></h2>${btn}</div>${body}</div>`;
  }
  /** «حوّل N من …»: «تحويل جديد» filled from the route (the numbers can be changed before sending; then as always). */
  function fillFromRoute(kit, st, route) {
    const f = routeForm(route);
    const typed = (n) => (kit.ar() ? String(n).replace(/[0-9]/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]).replace('.', '٫') : String(n));
    const values = {};
    for (const [mid, v] of Object.entries(f.values)) values[mid] = Object.fromEntries(Object.entries(v).map(([vid, q]) => [vid, typed(q)]));
    const s = { from: f.from, to: f.to, order: f.order, values, shown: {}, found: [], findQ: '', err: '', bad: [], refill: true };
    fixTo(kit, s);
    dropFiles(st);
    Object.assign(st, { open: null, send: s, err: '', errAt: '', at: null });
  }
  function numsHtml(kit, d) {
    const { esc, t } = kit;
    const x = totals(d);
    const sent = d.sent || [];
    const waiting = d.waiting || [];
    const one = sent.length === 1 ? sent[0] : null;
    const waySub = one ? t('wh.tr.box.wayOne', { no: kit.ltr(one.no), from: iso(fromName(kit, one)), to: iso(toName(kit, one)) }) : sent.length ? trs(kit, sent.length) : t('wh.tr.box.wayNone');
    const w1 = waiting.length === 1 ? waiting[0] : null;
    const waitSub = w1 ? (w1.gap && w1.gap.pieces != null ? t('wh.tr.box.gapOne', { no: kit.ltr(w1.no), pieces: pcs(kit, w1.gap.pieces) }) : t('wh.tr.box.gapOneNoQty', { no: kit.ltr(w1.no) })) : waiting.length ? waiting.map((n) => kit.ltr(n.no)).join(kit.ar() ? '، ' : ', ') : t('wh.tr.box.gapNone');
    const prices = kit.seesPrices() && x.value != null;
    return `<div class="wnums tr-nums${prices ? '' : ' two'}">
      ${kit.numBox(x.pieces != null ? esc(pcs(kit, x.pieces)) : esc(trs(kit, x.onWay)), t('wh.tr.g.sent'), esc(waySub))}
      ${kit.numBox(kit.num(x.waiting), t('wh.tr.g.waiting'), esc(waitSub), x.waiting ? 'warn' : '')}
      ${prices ? `<div class="wnum lock"><b>${esc(kit.money(x.value))}</b><span>${esc(t('wh.tr.box.value'))}</span><small>${kit.mgTag()}</small></div>` : ''}
    </div>`;
  }
  /** One transfer on the list: its number and places, what it carries and where it stands; its pieces and a button. */
  function rowHtml(kit, n) {
    const { esc, t } = kit;
    const q = kit.seesQty();
    const sentSaid = t('wh.tr.sentWhen', { when: kit.when(n.at), who: iso(kit.who(n.by)) });
    let icon;
    let state;
    let side;
    const open = (label, cls = '') => kit.btn(label, `data-tr-open="${esc(n.id)}"`, cls);
    const qty = (v) => (q && v != null ? `<div class="q"><b>${kit.num(v)}</b><small>${esc(t(`wh.tr.pcw.${formOf(v)}`))}</small>${kit.seesPrices() && n.value != null ? `<small class="tr-mgv">${esc(kit.money(n.value))}</small>` : ''}</div>` : '');
    if (n.status === 'sent') {
      icon = kit.ico('🚚', 'violet');
      state = t('wh.tr.row.waitsCount', { to: iso(toName(kit, n)) });
      side = `<div class="wacts">${qty(n.pieces)}${canReceive(kit, n) ? open(t('wh.tr.countGo'), 'btn-dark') : open(t('wh.tr.openGo'))}</div>`;
    } else if (n.status === 'waiting') {
      const r = receivedSum(n);
      icon = kit.ico('✋', 'amber');
      state = [r.good != null ? t('wh.tr.row.counted', { good: kit.num(r.good), damaged: kit.num(r.damaged), missing: kit.num(r.missing) }) : '', t('wh.tr.row.countedAt', { to: iso(toName(kit, n)), when: kit.when(n.received && n.received.at), who: iso(kit.who(n.received && n.received.by)) }), t('wh.tr.row.gapStill')];
      const money = kit.seesPrices() && n.gap && n.gap.cost != null ? `<span class="tr-mgv">${esc(kit.money(n.gap.cost))}</span>` : '';
      side = `<div class="wacts">${money}${kit.owner() ? `<button type="button" class="btn btn-sm" data-wh-approvals>${esc(t('wh.todo.approvalsGo'))}</button>` : open(t('wh.tr.openGo'))}</div>`;
    } else {
      icon = kit.ico(n.status === 'cancelled' ? '↩' : '✓', n.status === 'cancelled' ? 'red' : 'green');
      state = n.status === 'cancelled' ? t('wh.tr.row.cancelled') : n.decision ? t('wh.tr.row.decided') : t('wh.tr.row.allArrived');
      side = `<div class="wacts">${qty(n.pieces)}${open(t('wh.tr.openGo'))}</div>`;
    }
    const sub = kit.dots([linesText(kit, n.lines, 2), n.status === 'waiting' ? '' : sentSaid, ...[].concat(state)].filter(Boolean).map(esc));
    return kit.row(icon, `${kit.noteNo(n.no)} ${way(kit, n)}`, sub, side, `data-tr-row="${esc(n.id)}"`);
  }
  function listCard(kit, d, st) {
    const { esc, t } = kit;
    const counts = { all: (d.sent || []).length + (d.waiting || []).length + (d.done || []).length, sent: (d.sent || []).length, waiting: (d.waiting || []).length, done: (d.done || []).length };
    const chip = (id) => `<button type="button" class="wchip${st.filter === id ? ' on' : ''}" data-tr-filter="${id}" aria-pressed="${st.filter === id}">${esc(t(`wh.tr.f.${id}`))} <small>${kit.num(counts[id])}</small></button>`;
    const groups = groupsOf(d, st.filter).filter((g) => g.list.length);
    const ICON = { sent: '🚚', waiting: '✋', done: '✓' };
    const rows = groups.map((g) => `<div class="tr-ghead">${ICON[g.id]} ${esc(t(`wh.tr.g.${g.id}`))}</div>${g.list.map((n) => rowHtml(kit, n)).join('')}`).join('');
    const add = canSend(kit) ? `<div class="wacts"><button type="button" class="btn btn-primary" data-tr-new>+ ${esc(t('wh.tr.new'))}</button></div>` : '';
    return `<div class="wcard tr-list"><div class="whead"><h2>${esc(t('wh.tab.tr'))}<small>${esc(t('wh.tr.listSub'))}</small></h2>${add}</div>
      <div class="wtool tr-tool"><div class="wchips">${['all', ...GROUPS].map(chip).join('')}</div></div>
      ${rows ? `<div class="wrows">${rows}</div>` : kit.empty(t(st.filter === 'all' ? 'wh.tr.none' : 'wh.tr.noneHere'))}
    </div>`;
  }
  function sideHtml(kit, d) {
    const { esc, t } = kit;
    const x = totals(d);
    const books = kit.seesPrices()
      ? `<div class="wcard"><h2>${esc(t('wh.tr.books'))} ${kit.mgTag()}</h2><div class="wrows">
        ${kit.row(kit.ico('📒'), esc(t('wh.tr.books.never')), esc(t('wh.tr.books.neverSub')))}
        ${kit.row(kit.ico('🚚', 'violet'), esc(t('wh.tr.books.ours')), esc(x.value != null ? t('wh.tr.books.oursSub', { money: kit.money(x.value) }) : t('wh.tr.books.oursAny')))}
        ${kit.row(kit.ico('✋', 'amber'), esc(t('wh.tr.books.gap')), esc(t('wh.tr.books.gapSub')))}
      </div></div>`
      : kit.rule('📒', esc(t('wh.tr.books.rule')), 'tr-r');
    // (What the place at the top does: for whoever may pick more than one place there.)
    const w = kit.where();
    const filter = w && w.several && (w.mine == null || w.mine.length > 1) ? kit.rule('📍', withB(kit, 'wh.tr.placeRule', 'wh.tr.placeRuleB'), 'tr-r') : '';
    return `<div class="stack">${books}${filter}</div>`;
  }
  function listView(kit, d, st) {
    return `${numsHtml(kit, d)}${refillHtml(kit, d)}<div class="g2">${listCard(kit, d, st)}${sideHtml(kit, d)}</div>`;
  }

  // ==================== The slip TR-… (printed; travels with the goods) ====================
  /** The slip on paper: never a price (W-90 point 11). */
  function paperHtml(kit, n) {
    const { esc, t } = kit;
    const q = kit.seesQty();
    const end = (label, id, name) => {
      const addr = kit.tr((kit.ourPlace(id) || {}).address);
      return `<div><span class="muted small">${esc(label)}</span><b><bdi>${esc(name)}</bdi></b>${addr ? `<small><bdi>${esc(addr)}</bdi></small>` : ''}</div>`;
    };
    const rows = (n.lines || []).map((l) => ({ cells: [esc(nameOf(kit, l)), kit.code(codeOf(kit, l)), q && l.qty != null ? kit.num(l.qty) : '—'] }));
    const total = q && n.pieces != null ? kit.num(n.pieces) : '—';
    return `<div class="paper tr-paper" data-tr-paper="${esc(n.no)}">
        <div class="ph"><div><b>${esc(t('wh.tr.paperTitle'))}</b><span class="muted small">${kit.noteNo(n.no)}${esc(sepOf(kit))}${esc(stamp(kit, n.at))}</span></div><div class="tr-qr">${qrSvg(n.no)}<span class="logo">${esc(t('wh.tr.logo'))}</span></div></div>
        <div class="tr-route">${end(t('wh.tr.from'), n.from, fromName(kit, n))}<span class="tr-arrow" aria-hidden="true">${arrow(kit)}</span>${end(t('wh.tr.to'), n.to, toName(kit, n))}</div>
        ${kit.table([[t('wh.col.item')], [t('wh.col.code')], [t('wh.tr.col.qty'), 'n']], rows, [esc(t('wh.tr.total')), '', total], 'tr-st')}
        ${n.note ? `<p class="small tr-pnote"><b>${esc(t('wh.tr.note'))}:</b> <bdi>${esc(n.note)}</bdi></p>` : ''}
        <p class="small muted tr-pnote">${esc(t('wh.tr.paperHow'))}</p>
        <div class="sig"><div class="signed">${esc(kit.who(n.by))}</div><div>${esc(t('wh.tr.signTo', { to: iso(toName(kit, n)) }))}</div></div>
        <p class="small muted tr-by">${esc(t('wh.tr.sentByLine', { name: iso(kit.who(n.by)) }))}</p>
      </div>`;
  }
  function slipCard(kit, st, n) {
    const { esc, t } = kit;
    return `<div class="wcard ws-slip tr-slip" data-tr-slip="${esc(n.no)}">
        <div class="whead"><h2>${esc(t('wh.tr.slip'))}<small>${statusTag(kit, n)}</small></h2><div class="wacts">${kit.btn(`🖨️ ${t('wh.tr.print')}`, 'data-tr-print')}</div></div>
        ${n.status === 'cancelled' ? kit.rule('↩', esc(t('wh.tr.wasCancelled', { from: iso(fromName(kit, n)) })), 'bad') : ''}
        ${paperHtml(kit, n)}
        ${st.errAt === 'slip' ? errRule(kit, st.err) : ''}
        ${canCancel(kit, n) ? `<div class="tr-cancel"><p class="muted small">${esc(t('wh.tr.cancelHint', { from: iso(fromName(kit, n)) }))}</p><div class="wacts">${kit.btn(`✕ ${t('wh.tr.cancel')}`, 'data-tr-cancel', 'no-btn')}</div></div>` : ''}
      </div>`;
  }
  const PRINT_CSS = '.whm .paper{border:0;box-shadow:none;max-width:none;padding:0}'
    + '.whm .tr-qr{display:flex;align-items:center;gap:10px;flex:none}.whm .tr-qrsvg{width:84px;height:84px;display:block}'
    + '.whm .tr-route{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:center;margin:0 0 12px}'
    + '.whm .tr-route>div{border:1px solid #cfd4dc;border-radius:10px;padding:8px 10px}.whm .tr-route span{display:block}.whm .tr-route b{display:block;font-size:15px}.whm .tr-route small{display:block;font-size:12px;color:#4a5160}'
    + '.whm .tr-arrow{font-size:18px;font-weight:800;color:#8a909c}.whm .tr-pnote{margin:10px 0 0;line-height:1.7}.whm .tr-by{margin:6px 0 0}';
  function printSlip(kit, n) {
    if (!n) return;
    kit.print(paperHtml(kit, n), { title: n.no, css: PRINT_CSS });
  }
  function stepsCard(kit, from, to) {
    const { esc, t } = kit;
    const li = (i, text) => `<li><i class="ok">${kit.num(i)}</i><span>${esc(text)}</span></li>`;
    return `<div class="wcard tr-steps"><h2>${esc(t('wh.tr.steps'))}</h2><ol class="wsteps">
      ${li(1, t('wh.tr.step1', { from: iso(from), to: iso(to) }))}${li(2, t('wh.tr.step2'))}${li(3, t('wh.tr.step3', { to: iso(to) }))}${li(4, t('wh.tr.step4'))}</ol></div>`;
  }

  // ==================== «تحويل جديد» (picture 4a) ====================
  const liveIds = (kit) => ((kit.where() || {}).list || []).map((p) => p.id);
  /** A new transfer's starting point: from the place picked (or the person's only place), to another of ours. */
  function newSend(kit) {
    const w = kit.where() || {};
    const mine = myPlaces(kit).map((p) => p.id);
    let from = mine.includes(w.place) ? w.place : mine.length === 1 ? mine[0] : mine.includes(w.production) ? w.production : mine[0] || '';
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { draft = null; }
    const s = { from, to: '', order: [], values: {}, shown: {}, found: [], findQ: '', err: '', bad: [] };
    if (draft && typeof draft === 'object' && mine.includes(draft.from)) {
      from = draft.from;
      Object.assign(s, { from, to: draft.to || '', order: Array.isArray(draft.order) ? draft.order : [], values: draft.values && typeof draft.values === 'object' ? draft.values : {} });
    }
    fixTo(kit, s);
    return s;
  }
  function fixTo(kit, s) {
    const others = liveIds(kit).filter((id) => id !== s.from);
    if (!others.includes(s.to)) s.to = others[0] || '';
  }
  /** The sending place's items (loaded for it), else the home's. */
  const itemsAt = (kit, st) => (st.at && st.at.place === (st.send || {}).from && st.at.items) || kit.items();
  const itemAt = (kit, st, mid) => itemsAt(kit, st).find((m) => m.id === mid) || kit.itemOf(mid);
  const lineAt = (kit, st, mid, vid) => { const m = itemAt(kit, st, mid); return m ? (m.lines || []).find((l) => l.id === (vid || '')) || null : null; };
  /** «متاح ١٨» under a box (its colour: amber when pieces are held for paid orders, red when nothing is free). */
  function availSmall(kit, a, cls = 'tr-av') {
    if (!a) return '';
    const c = a.available <= 1e-9 ? 'out' : a.reserved > 1e-9 ? 'res' : '';
    return `<small class="${cls} ${c}">${kit.esc(kit.t('wh.tr.avail', { n: kit.num(a.available) }))}</small>`;
  }
  function itemBlock(kit, st, mid) {
    const { t, esc } = kit;
    const s = st.send;
    const m = itemAt(kit, st, mid);
    if (!m) return '';
    const vals = s.values[mid] || {};
    const bad = new Set(s.bad || []);
    const from = placeOf(kit, s.from);
    const input = (l, label) => {
      const v = vals[l.id] == null ? '' : vals[l.id];
      const n = kit.qtyOf(v, { min: 0 });
      const chk = n ? lineCheck(n, availOf(l)) : { state: 'ok' };
      const over = bad.has(keyOf(mid, l.id)) || chk.state === 'over' || chk.state === 'held';
      return `<input class="in-q tr-q${over ? ' bad' : ''}" data-tr-q="${esc(mid)}" data-v="${esc(l.id)}" inputmode="${!m.unit || m.unit === 'piece' ? 'numeric' : 'decimal'}" autocomplete="off" value="${esc(v)}" placeholder="${esc(kit.num(0))}" aria-label="${esc(label)}">`;
    };
    const head = `<h3 class="in-ih"><span>${esc(m.name)}${m.productCode ? ` <span class="muted small">${kit.code(String(m.productCode))}</span>` : ''}</span><button type="button" class="in-x" data-tr-remove="${esc(mid)}" aria-label="${esc(t('wh.tr.remove', { name: m.name }))}">✕</button></h3>`;
    const rows = colourRows(m.lines);
    if (!rows) {
      const l = (m.lines || []).find((x) => !x.gone && !x.unsplit) || { id: '' };
      const a = availOf(l);
      return `<div class="in-item tr-item" data-tr-item="${esc(mid)}">${head}<div class="in-one tr-one">${input(l, m.name)}<span class="muted">${esc(kit.unit(m.unit))}</span>${a ? `<small class="muted tr-one-av">${esc(t('wh.tr.availAt', { n: kit.num(a.available), place: iso(from) }))}</small>` : ''}</div></div>`;
    }
    // (Many colours: only the ones being sent get their grid, picked from the chips, scanned or typed; as «استلام».)
    const many = rows.length > 2;
    const shown = new Set(s.shown[mid] || []);
    const typed = (r) => r.cells.some((l) => !blank(vals[l.id]));
    const visible = many ? rows.filter((r) => shown.has(r.colorId) || typed(r)) : rows;
    const others = many ? rows.filter((r) => !visible.includes(r)) : [];
    const chips = others.length ? `<div class="in-cols"><span class="f">${esc(t(visible.length ? 'wh.tr.colMore' : 'wh.tr.colPick'))}</span><div class="wchips">${others.map((r) => `<button type="button" class="wchip in-col" data-tr-col="${esc(r.colorId)}" data-m="${esc(mid)}">${r.hex ? `<span class="sw" style="background:${esc(r.hex)}"></span>` : ''}${esc(r.color ? kit.tr(r.color) : '')}</button>`).join('')}</div></div>` : '';
    const grids = visible.map((r) => {
      const sum = r.cells.reduce((n, l) => n + (kit.qtyOf(vals[l.id], { min: 0 }) || 0), 0);
      const cname = r.color ? kit.tr(r.color) : '';
      const sw = r.hex ? `<span class="sw" style="background:${esc(r.hex)}"></span>` : '';
      return `<div class="grid-wrap"><table class="vg in-vg tr-vg"><caption class="in-cap">${sw}${esc(cname)}</caption><tr><th class="c"></th>${r.cells.map((l) => `<th>${esc(l.size ? kit.tr(l.size) : '')}</th>`).join('')}<th>${esc(t('wh.tr.total'))}</th></tr>
        <tr><th class="c">${sw}${esc(cname)}</th>${r.cells.map((l) => `<td class="inp">${input(l, `${m.name} ${cname} ${l.size ? kit.tr(l.size) : ''}`.trim())}${availSmall(kit, availOf(l))}</td>`).join('')}<td class="in-sum"><b data-tr-sum="${esc(mid)}" data-c="${esc(r.colorId)}">${kit.num(sum)}</b></td></tr></table></div>`;
    }).join('');
    // (Under the grid: what «متاح» is, and each line held for paid orders.)
    const held = (m.lines || []).map((l) => ({ l, a: availOf(l) })).filter((x) => x.a && x.a.reserved > 1e-9 && visible.some((r) => r.cells.includes(x.l)));
    const legend = kit.seesQty() && visible.length ? `<p class="muted small tr-legend">${esc(t('wh.tr.legend', { place: iso(from) }))}${held.length ? ` ${esc(held.map((x) => t('wh.tr.legendHeld', { line: kit.linePart(x.l), shelf: kit.num(x.a.shelf), res: kit.num(x.a.reserved) })).join(kit.ar() ? '؛ ' : '; '))}` : ''}</p>` : '';
    return `<div class="in-item tr-item" data-tr-item="${esc(mid)}">${head}${grids}${chips}${legend}</div>`;
  }
  function foundHtml(kit, s) {
    return s.found.map((m, i) => `<button type="button" class="wrow wh-pick" data-tr-pick="${i}"><span class="ico" aria-hidden="true">${kit.KIND_ICO[(kit.itemOf(m.materialId) || {}).kind] || '📦'}</span><div><b>${kit.esc(m.name)}${m.line ? `${kit.esc(sepOf(kit))}${kit.esc(m.line)}` : ''}</b><small>${kit.code(m.code)}</small></div><span class="q">+</span></button>`).join('');
  }
  /** Each line typed, with what it does at the sending place. */
  function typedLines(kit, st) {
    const s = st.send;
    const { lines } = formLines(s.values, s.order, kit.qtyOf);
    return lines.map((x) => {
      const l = lineAt(kit, st, x.materialId, x.variantId);
      const a = availOf(l);
      return { ...x, l, a, chk: lineCheck(x.qty, a), name: kit.lineName(x.materialId, x.variantId) || (itemAt(kit, st, x.materialId) || {}).name || '—' };
    });
  }
  /** The rule under the lines: what can't go, what will be asked, what goes under its minimum, or all clear. */
  function liveRule(kit, st, list) {
    const { t, esc } = kit;
    const from = iso(placeOf(kit, st.send.from));
    const over = list.find((x) => x.chk.state === 'over');
    if (over) return kit.rule('⚠', esc(t('wh.tr.live.over', { name: iso(over.name), place: from, have: kit.num(over.a.shelf) })), 'bad tr-live');
    const held = list.find((x) => x.chk.state === 'held');
    if (held) return kit.rule('⚠', esc(t('wh.tr.live.held', { name: iso(held.name), free: kit.num(Math.max(0, round3(held.a.shelf - held.a.held))) })), 'bad tr-live');
    const res = list.filter((x) => x.chk.state === 'reserved');
    if (res.length) return kit.rule('✋', esc(t('wh.tr.live.reserved', { name: iso(res[0].name), free: kit.num(Math.max(0, res[0].a.available)) })), 'warn tr-live');
    const low = list.filter((x) => x.chk.state === 'low');
    if (low.length) return kit.rule('⚠', esc(low.map((x) => t('wh.tr.live.low', { name: iso(x.name), place: from, after: kit.num(x.chk.after), min: kit.num(x.a.lowAt) })).join(' ')), 'warn tr-live');
    const mins = list.filter((x) => x.a && x.a.lowAt != null);
    if (list.length && mins.length === list.length) return kit.rule('✓', esc(t('wh.tr.live.ok', { place: from })), 'ok tr-live');
    return '';
  }
  /** «بعد التحويل»: each place now and after (the receiving one once it is counted). */
  function effectCard(kit, st, list) {
    const { t, esc } = kit;
    const s = st.send;
    if (!kit.seesQty()) return '';
    const cell = (now, after, min) => `<span class="tr-cell">${kit.num(now)} ${arrow(kit)} <b>${kit.num(after)}</b>${min != null ? `<small>${esc(t('wh.tr.min', { n: kit.num(min) }))}</small>` : ''}</span>`;
    const rows = list.filter((x) => x.a).map((x) => {
      const there = Number(((x.l && x.l.atPlaces) || {})[s.to]) || 0;
      return { cells: [esc(x.name), cell(x.a.shelf, x.chk.after, x.a.lowAt), cell(there, round3(there + x.qty), null)] };
    });
    const body = rows.length ? kit.table([[t('wh.col.item')], [placeOf(kit, s.from), 'n'], [t('wh.tr.onArrival', { to: placeOf(kit, s.to) }), 'n']], rows, null) : kit.empty(t('wh.tr.effectNone'));
    return `<div class="wcard tr-effect"><h2>${esc(t('wh.tr.effect'))}<small>${esc(t('wh.tr.effectSub', { to: iso(placeOf(kit, s.to)) }))}</small></h2>${body}</div>`;
  }
  /** «قيمة التحويل» (Management & Finance only): each line's pieces × about what one is worth. */
  function valueCard(kit, list) {
    const { t, esc } = kit;
    if (!kit.seesPrices()) return '';
    const rows = [];
    let total = 0;
    let known = true;
    for (const x of list) {
      const u = unitCost(x.l);
      if (u == null) { known = false; rows.push({ cells: [esc(x.name), '—'] }); continue; }
      total += x.qty * u;
      rows.push({ cells: [esc(x.name), esc(`${kit.num(x.qty)} × ${kit.money(u)} = ${kit.money(round2(x.qty * u))}`)] });
    }
    const body = rows.length ? kit.table([[t('wh.col.item')], [t('wh.tr.worked'), 'n']], rows, [esc(t('wh.tr.total')), known ? esc(kit.money(round2(total))) : '—'], 'stack tr-vt') : kit.empty(t('wh.tr.effectNone'));
    return `<div class="wcard tr-value"><h2>${esc(t('wh.tr.value'))} ${kit.mgTag()}</h2>${body}<p class="muted small tr-p">${esc(t('wh.tr.valueNote'))}</p></div>`;
  }
  function footSaid(kit, st) {
    const { lines, total } = formLines(st.send.values, st.send.order, kit.qtyOf);
    return `<b>${kit.esc(pcs(kit, total))}</b>${kit.esc(sepOf(kit))}${kit.esc(kit.lines(lines.length))}`;
  }
  function sendForm(kit, st) {
    const { t, esc } = kit;
    const s = st.send;
    const mine = myPlaces(kit);
    const all = (kit.where() || {}).list || [];
    const prod = (kit.where() || {}).production;
    const opt = (p, on) => `<option value="${esc(p.id)}"${p.id === on ? ' selected' : ''}>${esc(kit.tr(p.name))}${p.id === prod ? ' ⭐' : ''}</option>`;
    const list = typedLines(kit, st);
    const items = s.order.map((mid) => itemBlock(kit, st, mid)).join('');
    return `<div class="wcard in-note tr-send" id="tr-send">
      <div class="whead"><h2>${esc(t('wh.tr.new'))} <span class="note-no">TR-…</span><small>${esc(kit.longDay(kit.todayOf()))}</small></h2>${kit.tag(t('wh.tr.draft'))}</div>
      <div class="fg">
        <div><label class="f" for="tr-from">${esc(t('wh.tr.from'))}</label><select id="tr-from" class="win in-sel" data-tr-from>${mine.map((p) => opt(p, s.from)).join('')}</select></div>
        <div><label class="f" for="tr-to">${esc(t('wh.tr.to'))}</label><select id="tr-to" class="win in-sel" data-tr-to>${all.filter((p) => p.id !== s.from).map((p) => opt(p, s.to)).join('')}</select></div>
        <div><span class="f">${esc(t('wh.tr.by'))}</span><span class="win dim in-by">${esc(myName(kit))}</span></div>
      </div>
      ${kit.rule('ⓘ', esc(t('wh.tr.leaves', { from: iso(placeOf(kit, s.from)), to: iso(placeOf(kit, s.to)) })), 'tr-r')}
      ${s.refill ? kit.rule('🔁', esc(t('wh.tr.rf.filled')), 'tr-r tr-rf-filled') : ''}
      ${items || `<p class="muted small in-none">${esc(t('wh.tr.addFirst'))}</p>`}
      <div class="wtool in-add"><label class="wfind"><span aria-hidden="true">🔍</span><input type="search" class="in-find" data-tr-find autocomplete="off" dir="auto" value="${esc(s.findQ || '')}" placeholder="${esc(t('wh.tr.find'))}" aria-label="${esc(t('wh.tr.find'))}"></label><button type="button" class="btn" data-tr-scan>📷 ${esc(t('wh.scan.btn'))}</button></div>
      <div class="wrows in-found"${s.found.length ? '' : ' hidden'}>${foundHtml(kit, s)}</div>
      <div data-tr-live>${liveRule(kit, st, list)}</div>
      ${errRule(kit, s.err)}
      <div class="in-foot"><span class="muted" data-tr-total>${footSaid(kit, st)}</span><div class="wacts"><button type="button" class="btn" data-tr-draft>${esc(t('wh.tr.saveDraft'))}</button><button type="button" class="btn btn-primary" data-tr-send>${esc(t('wh.tr.send'))}</button></div></div>
      <p class="muted small tr-after">${esc(t('wh.tr.sendPrints'))}</p>
    </div>`;
  }
  function sendSide(kit, st) {
    const list = typedLines(kit, st);
    return `${effectCard(kit, st, list)}${valueCard(kit, list)}`;
  }
  function sendView(kit, d, st) {
    const s = st.send;
    return `${backTop(kit)}<div class="g2 tr-g">${sendForm(kit, st)}<div class="stack"><div data-tr-side>${sendSide(kit, st)}</div>${stepsCard(kit, placeOf(kit, s.from), placeOf(kit, s.to))}</div></div>`;
  }
  /** Updates the sums, the foot, the rule and the side cards as the form is typed (the boxes keep their focus). */
  function liveSend(kit, st) {
    const root = document.getElementById('wh-root');
    if (!root || !st.send) return;
    const s = st.send;
    for (const b of root.querySelectorAll('[data-tr-sum]')) {
      const mid = b.dataset.trSum;
      const m = itemAt(kit, st, mid);
      const vals = s.values[mid] || {};
      b.textContent = kit.num(((m && m.lines) || []).filter((l) => (l.colorId || '') === (b.dataset.c || '')).reduce((n, l) => n + (kit.qtyOf(vals[l.id], { min: 0 }) || 0), 0));
    }
    const list = typedLines(kit, st);
    for (const el of root.querySelectorAll('[data-tr-q]')) {
      const v = (s.values[el.dataset.trQ] || {})[el.dataset.v];
      const n = kit.qtyOf(v, { min: 0 });
      const a = availOf(lineAt(kit, st, el.dataset.trQ, el.dataset.v));
      const st2 = n ? lineCheck(n, a).state : 'ok';
      el.classList.toggle('bad', (!blank(v) && n === undefined) || st2 === 'over' || st2 === 'held');
    }
    const foot = root.querySelector('[data-tr-total]');
    if (foot) foot.innerHTML = footSaid(kit, st);
    const live = root.querySelector('[data-tr-live]');
    if (live) live.innerHTML = liveRule(kit, st, list);
    const side = root.querySelector('[data-tr-side]');
    if (side) side.innerHTML = sendSide(kit, st);
  }
  function addItem(kit, st, materialId, variantId = '') {
    const s = st.send;
    const m = itemAt(kit, st, materialId);
    if (!s || !m) return;
    if (!s.order.includes(materialId)) s.order.push(materialId);
    const lines = (m.lines || []).filter((l) => !l.gone && !l.unsplit);
    const picked = lines.find((l) => l.id === variantId);
    if (picked && picked.colorId) { const list = (s.shown[materialId] ||= []); if (!list.includes(picked.colorId)) list.push(picked.colorId); }
    st.focus = picked ? keyOf(materialId, picked.id) : (colourRows(lines) || []).length > 2 ? null : keyOf(materialId, (lines[0] || {}).id || '');
    s.found = [];
    s.findQ = '';
    kit.render();
  }
  async function look(kit, st, q) {
    const s = st.send;
    const my = ++findSeq;
    // (The list under the box as it is on the page when the answer comes: the form may have been drawn again.)
    const boxNow = () => document.querySelector('#wh-root .tr-send .in-found');
    if (!s) return;
    if (String(q || '').trim().length < 2) { s.found = []; const box = boxNow(); if (box) { box.hidden = true; box.innerHTML = ''; } return; }
    try {
      const r = await kit.api(`/api/admin/warehouse/scan?q=${encodeURIComponent(q)}&lang=${kit.ar() ? 'ar' : 'en'}`);
      if (my !== findSeq || !st.send) return;
      s.found = (r.matches || []).slice(0, 8);
      const box = boxNow();
      if (box) {
        box.hidden = false;
        box.innerHTML = s.found.length ? foundHtml(kit, s) : `<p class="muted small in-p">${kit.esc(kit.t('wh.scan.none'))}</p>`;
      }
    } catch (e) { const box = boxNow(); if (my === findSeq && box) { box.hidden = false; box.innerHTML = `<p class="muted small in-p">${kit.esc(e.message)}</p>`; } }
  }
  /** «ابعتهم برضه» / «لأ، سيبهم»: the dashboard's own question (the coupons' sheet takes both answers' words). */
  async function askReserved(kit, text) {
    const { t } = kit;
    if (window.AdminCoupons && window.AdminCoupons.ask) return (await window.AdminCoupons.ask({ title: t('wh.tr.res.title'), text, ok: t('wh.tr.res.yes'), cancel: t('wh.tr.res.no') })) === 'ok';
    return Boolean(await kit.ask({ title: t('wh.tr.res.title'), note: text, fields: [], ok: t('wh.tr.res.yes') }));
  }
  /** What the question says: the lines held for paid orders (as the form knows them), or the server's words. */
  function reservedText(kit, st, e) {
    const list = typedLines(kit, st).filter((x) => x.chk.state === 'reserved');
    const lines = list.map((x) => kit.t('wh.tr.res.line', { name: iso(x.name), n: kit.num(round3(Math.min(x.a.reserved, x.qty - Math.max(0, x.a.available)))) }));
    return `${lines.length ? lines.join(kit.ar() ? '؛ ' : '; ') : (e && e.message) || ''} ${kit.t('wh.tr.res.wait')}`.trim();
  }
  async function send(kit) {
    const { t } = kit;
    const st = S(kit);
    const s = st.send;
    if (!s || st.sending) return;
    const { lines, bad } = formLines(s.values, s.order, kit.qtyOf);
    s.bad = bad;
    const list = typedLines(kit, st);
    const over = list.find((x) => x.chk.state === 'over' || x.chk.state === 'held');
    s.err = !s.from || !s.to || s.from === s.to ? t('wh.tr.err.places') : bad.length ? t('wh.tr.err.badQty') : !lines.length ? t('wh.tr.err.needLine')
      : over ? t(over.chk.state === 'over' ? 'wh.tr.live.over' : 'wh.tr.live.held', { name: iso(over.name), place: iso(placeOf(kit, s.from)), have: kit.num(over.a.shelf), free: kit.num(Math.max(0, round3(over.a.shelf - over.a.held))) }) : '';
    if (s.err) { kit.render(); kit.toast(s.err, 'error'); return; }
    const body = { from: s.from, to: s.to, lines };
    st.sending = true;
    let res = null;
    try {
      res = await kit.api('/api/admin/warehouse/transfers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    } catch (e) {
      // (Pieces held for paid orders: asked first, sent once the sender says yes; W-90 point 8. The answer's lines are in
      // the error's body, which the dashboard's api doesn't hand on: the question says them from the form.)
      if (e && (e.code === 'whTrReserved' || (e.status === 409 && e.body && e.body.reserved))) {
        st.sending = false;
        if (!(await askReserved(kit, reservedText(kit, st, e)))) return;
        st.sending = true;
        try {
          res = await kit.api('/api/admin/warehouse/transfers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, reservedOk: true }) });
        } catch (e2) { if (!kit.sentForApproval(e2)) { s.err = (e2 && e2.message) || String(e2); kit.toast(s.err, 'error'); } }
      } else if (!kit.sentForApproval(e)) { s.err = (e && e.message) || String(e); kit.toast(s.err, 'error'); }
    } finally { st.sending = false; }
    if (!res || !res.note) { kit.render(); return; }
    const n = res.note;
    try { localStorage.removeItem(DRAFT); } catch (e) { /* private mode */ }
    Object.assign(st, { send: null, open: n.id, err: '', errAt: '', fresh: n });
    kit.toast(t('wh.tr.sentToast', { no: kit.ltr(n.no), to: iso(toName(kit, n)) }));
    toTop();
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
    // (The slip goes with the goods: printed at once.)
    printSlip(kit, n);
  }
  function saveDraft(kit, st) {
    const s = st.send;
    if (!s) return;
    try {
      localStorage.setItem(DRAFT, JSON.stringify({ from: s.from, to: s.to, order: s.order, values: s.values }));
      kit.toast(kit.t('wh.tr.draftSaved'));
    } catch (e) { kit.toast(kit.t('wh.tr.draftFail'), 'error'); }
  }

  // ==================== A transfer open: the count (picture 4c) ====================
  const COUNT_KINDS = ['good', 'damaged', 'missing'];
  function boxes(kit, c) {
    const b = (v, label, cls = '') => `<div class="${cls}"><b>${kit.num(v)}</b><span class="small muted">${kit.esc(kit.t(label))}</span></div>`;
    return `${b(c.sent, 'wh.tr.k.sent')}${b(c.good, 'wh.tr.k.good', 'good')}${b(c.damaged, 'wh.tr.k.damaged', 'spoil')}${b(c.missing, 'wh.tr.k.missing', 'miss')}`;
  }
  const KCOLS = (kit) => [[kit.t('wh.col.item')], [kit.t('wh.tr.k.sent'), 'n'], ...COUNT_KINDS.map((k) => [kit.t(`wh.tr.k.${k}`), 'n ws-k'])];
  /** The rule under the count as typed: no gap (green), or the gap that goes to Management. */
  function countRule(kit, n, c) {
    const { t, esc } = kit;
    if (c.err) return kit.rule('⚠', esc(t(c.err === 'sum' ? 'wh.tr.err.sum' : 'wh.tr.err.badQty')), 'bad');
    const to = iso(toName(kit, n));
    if (!kit.seesQty()) return '';
    if (c.gap > 1e-9) return kit.rule('✋', esc(t('wh.tr.c.gap', { gap: pcs(kit, c.gap), damaged: kit.num(c.damaged), missing: kit.num(c.missing), good: kit.num(c.good), to })), 'warn');
    return kit.rule('✓', esc(t('wh.tr.c.noGap', { pieces: pcs(kit, c.good), to })), 'ok');
  }
  function photosHtml(kit, st) {
    const { esc, t } = kit;
    const files = st.files || [];
    return `${files.map((f, i) => `<span class="phot ws-ph"><img src="${esc(f.url)}" alt=""><button type="button" class="ws-x" data-tr-photo-x="${i}" aria-label="${esc(t('wh.tr.photoDrop'))}">✕</button></span>`).join('')}${files.length < MAX_PHOTOS ? `<label class="phot add ws-add-ph">${esc(t('wh.tr.photoAdd'))}<input type="file" accept="image/*" multiple data-tr-file hidden></label>` : `<span class="muted small">${esc(t('wh.tr.photoMax'))}</span>`}`;
  }
  function countForm(kit, st, n) {
    const { esc, t } = kit;
    const typed = (st.count[n.id] ||= {});
    const q = kit.seesQty();
    const c = countOf(n.lines, typed, kit.qtyOf);
    const rows = (n.lines || []).map((l, i) => {
      const r = c.rows[i];
      const raw = typed[keyOf(l.materialId, l.variantId)] || {};
      const cell = (k) => {
        const auto = r.auto === k;
        const v = auto ? kit.num(r[k]) : raw[k] != null ? raw[k] : k === 'good' && q && r.good != null && blank(raw.good) ? kit.num(r.good) : '';
        return `<input class="ws-in ws-q tr-c${auto ? ' tr-auto' : ''}${r.err && !auto ? ' bad' : ''}" data-tr-c="${i}:${k}" inputmode="${!l.unit || l.unit === 'piece' ? 'numeric' : 'decimal'}" autocomplete="off" dir="auto" placeholder="${kit.num(0)}" value="${esc(v)}" aria-label="${esc(`${t(`wh.tr.k.${k}`)}: ${nameOf(kit, l)}`)}">`;
      };
      const lost = (r.damaged || 0) + (r.missing || 0) > 1e-9;
      return { cls: lost ? 'flag' : '', attrs: `data-tr-line="${i}"`, cells: [`${esc(nameOf(kit, l))}${codeOf(kit, l) ? `<small>${kit.code(codeOf(kit, l))}</small>` : ''}`, q && l.qty != null ? kit.num(l.qty) : '—', ...COUNT_KINDS.map(cell)] };
    });
    const sub = t('wh.tr.c.sub', { from: iso(fromName(kit, n)), when: kit.when(n.at), who: iso(kit.who(n.by)) });
    return `<div class="wcard ws-back tr-recv" data-tr-recv="${esc(n.no)}">
        <div class="whead"><h2>${esc(t('wh.tr.c.title'))} ${kit.noteNo(n.no)}<small>${esc(sub)}</small></h2></div>
        ${kit.rule('ⓘ', withB(kit, 'wh.tr.c.how', 'wh.tr.c.howB'), 'tr-r')}
        ${q ? `<div class="gap ws-gap" data-tr-boxes>${boxes(kit, c)}</div>` : ''}
        ${kit.table(KCOLS(kit), rows, null, 'stack ws-bt')}
        ${q ? `<p class="muted small tr-auto-note">${esc(t('wh.tr.c.auto'))}</p>` : ''}
        <span class="f ws-phlabel">${esc(t('wh.tr.photos'))}</span>
        <div class="wacts ws-photos">${photosHtml(kit, st)}</div>
        <div data-tr-rule>${countRule(kit, n, c)}</div>
        ${st.errAt === 'count' ? errRule(kit, st.err) : ''}
        <button type="button" class="btn btn-primary btn-block" data-tr-save>${esc(t('wh.tr.c.save'))}</button>
        <p class="muted small tr-after">${esc(t('wh.tr.c.after', { no: kit.ltr(n.no), to: iso(toName(kit, n)) }))}</p>
      </div>`;
  }
  /** Updates the auto boxes, the numbers, the rule and the marks as a count is typed (the box typed in keeps its focus). */
  function liveCount(kit, st, n) {
    const root = document.getElementById('wh-root');
    if (!root) return;
    const typed = st.count[n.id] || {};
    const c = countOf(n.lines, typed, kit.qtyOf);
    const bx = root.querySelector('[data-tr-boxes]');
    if (bx) bx.innerHTML = boxes(kit, c);
    const rule = root.querySelector('[data-tr-rule]');
    if (rule) rule.innerHTML = countRule(kit, n, c);
    c.rows.forEach((r, i) => {
      const tr = root.querySelector(`[data-tr-line="${i}"]`);
      if (tr) tr.classList.toggle('flag', (r.damaged || 0) + (r.missing || 0) > 1e-9);
      for (const k of COUNT_KINDS) {
        const el = root.querySelector(`[data-tr-c="${i}:${k}"]`);
        if (!el) continue;
        const auto = r.auto === k;
        el.classList.toggle('tr-auto', auto);
        el.classList.toggle('bad', Boolean(r.err) && !auto);
        if (auto && el !== document.activeElement) el.value = kit.num(r[k]);
      }
    });
  }
  /** What was counted (once received): the numbers, the lines, the photos, and where the gap stands. */
  function countedCard(kit, n) {
    const { esc, t } = kit;
    const q = kit.seesQty();
    const rec = n.received || {};
    const sum = receivedSum(n);
    const rows = (rec.lines || []).map((l) => {
      const named = (n.lines || []).find((x) => x.materialId === l.materialId && (x.variantId || '') === (l.variantId || '')) || l;
      const lost = (Number(l.damaged) || 0) + (Number(l.missing) || 0) > 1e-9;
      return { cls: lost ? 'flag' : '', cells: [`${esc(nameOf(kit, named))}${codeOf(kit, named) ? `<small>${kit.code(codeOf(kit, named))}</small>` : ''}`, ...['sent', ...COUNT_KINDS].map((k) => (q && l[k] != null ? kit.num(l[k]) : '—'))] };
    });
    const sub = t('wh.tr.done.sub', { from: iso(fromName(kit, n)), sent: kit.when(n.at), who: iso(kit.who(n.by)), to: iso(toName(kit, n)), when: kit.when(rec.at), by: iso(kit.who(rec.by)) });
    const photos = (n.photos || []).length ? `<span class="f ws-phlabel">${esc(t('wh.tr.photos'))}</span><div class="wacts ws-photos">${n.photos.map((p) => `<span class="phot ws-ph"><img alt="${esc(t('wh.tr.photoN', { n: kit.num(p.n) }))}" data-whd-photo="${esc(n.id)}|${esc(p.n)}"></span>`).join('')}</div>` : '';
    const gap = n.gap && n.gap.pieces != null ? pcs(kit, n.gap.pieces) : '';
    let rule;
    if (n.status === 'waiting') rule = kit.rule('✋', esc(t('wh.tr.done.waits', { good: kit.num(sum.good || 0), to: iso(toName(kit, n)), gap })), 'warn');
    else if (n.decision) rule = kit.rule('✓', esc(t('wh.tr.done.decided', { gap, money: kit.seesPrices() && n.decision.wastedCost != null ? ` (${kit.money(n.decision.wastedCost)})` : '' })), 'ok');
    else rule = kit.rule('✓', esc(t('wh.tr.done.all', { to: iso(toName(kit, n)) })), 'ok');
    return `<div class="wcard ws-back tr-counted" data-tr-counted="${esc(n.no)}">
        <div class="whead"><h2>${esc(t('wh.tr.c.title'))} ${kit.noteNo(n.no)}<small>${esc(sub)}</small></h2>${statusTag(kit, n)}</div>
        ${q && sum.sent != null ? `<div class="gap ws-gap">${boxes(kit, sum)}</div>` : ''}
        ${kit.table(KCOLS(kit), rows, null, 'stack ws-bt')}
        ${photos}${rule}
      </div>`;
  }
  /** On the way, for whoever doesn't count it here: where it stands. */
  function wayCard(kit, n) {
    const { esc, t } = kit;
    return `<div class="wcard tr-onway"><h2>${esc(t('wh.tr.g.sent'))}<small>${esc(t('wh.tr.row.waitsCount', { to: iso(toName(kit, n)) }))}</small></h2>
      ${kit.rule('🚚', esc(t('wh.tr.wayRule', { from: iso(fromName(kit, n)), to: iso(toName(kit, n)) })), 'tr-r')}
      ${kit.seesQty() && n.pieces != null ? `<p class="muted small tr-p">${esc(t('wh.tr.wayPieces', { pieces: pcs(kit, n.pieces), lines: kit.lines((n.lines || []).length) }))}</p>` : ''}</div>`;
  }
  function trView(kit, d, st, n) {
    const { esc, t } = kit;
    let right;
    if (n.status === 'sent') right = canReceive(kit, n) ? countForm(kit, st, n) : `<div class="stack">${wayCard(kit, n)}${stepsCard(kit, fromName(kit, n), toName(kit, n))}</div>`;
    else if (n.status === 'cancelled') right = `<div class="wcard"><h2>${esc(t('wh.tr.st.cancelled'))}</h2>${kit.rule('↩', esc(t('wh.tr.wasCancelled', { from: iso(fromName(kit, n)) })))}</div>`;
    else right = countedCard(kit, n);
    // (A gap waiting: Management decides it on its card here, as in «الموافقات»; everyone else is told it waits.)
    const below = n.status !== 'waiting' ? ''
      : kit.owner() ? `<div class="tr-decide" data-tr-decide="${esc(n.id)}"></div>`
        : kit.rule('✋', esc(t('wh.tr.waitsMgmt')), 'warn tr-mt');
    return `${backTop(kit)}<div class="g2 even tr-pair">${slipCard(kit, st, n)}${right}</div>${below}`;
  }

  function html(kit, d) {
    if (!d) return '';
    const st = S(kit);
    if (st.send) return sendView(kit, d, st);
    if (st.open) {
      const n = findTr(d, st.open) || (st.fresh && st.fresh.id === st.open ? st.fresh : null);
      if (n) return trView(kit, d, st, n);
      return `${backTop(kit)}${kit.rule('ⓘ', kit.esc(kit.t('wh.tr.gone')))}${listView(kit, d, st)}`;
    }
    return listView(kit, d, st);
  }
  function after(root, kit, d) {
    const st = S(kit);
    if (st.focus) {
      const cut = st.focus.indexOf('\u0000');
      const mid = st.focus.slice(0, cut);
      const vid = st.focus.slice(cut + 1);
      const el = [...root.querySelectorAll('[data-tr-q]')].find((x) => x.dataset.trQ === mid && x.dataset.v === vid);
      st.focus = null;
      if (el) { el.focus(); el.select(); el.scrollIntoView({ block: 'center' }); }
    }
    if (window.AdminWarehouseDecide) {
      window.AdminWarehouseDecide.fillPhotos(root);
      const box = root.querySelector('[data-tr-decide]');
      if (box) {
        window.AdminWarehouseDecide.draw(box, { api: kit.api, onChange: () => { kit.reloadHome().then(() => kit.refresh()).catch(() => {}); } }, { where: 'tr', kinds: ['transfers'], ids: [box.dataset.trDecide] }).catch(() => {});
      }
    }
    void d;
  }

  // ==================== Changes ====================
  const dropFiles = (st) => {
    for (const f of st.files || []) { try { URL.revokeObjectURL(f.url); } catch (e) { /* gone */ } URLS.delete(f.url); }
    st.files = [];
  };
  async function cancel(kit, d) {
    const { t } = kit;
    const st = S(kit);
    const n = findTr(d, st.open) || st.fresh;
    if (!n || n.id !== st.open) return;
    const ok = await kit.ask({ title: t('wh.tr.cancelTitle', { no: kit.ltr(n.no) }), note: t('wh.tr.cancelNote', { from: iso(fromName(kit, n)) }), fields: [], ok: t('wh.tr.cancelOk'), danger: true });
    if (!ok) return;
    const res = await kit.send(`/api/admin/warehouse/transfers/${encodeURIComponent(n.id)}/cancel`, {});
    if (!res || !res.note) return;
    st.fresh = res.note;
    kit.toast(t('wh.tr.cancelled', { no: kit.ltr(n.no) }));
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
  }
  async function saveCount(kit, d) {
    const { t } = kit;
    const st = S(kit);
    const n = findTr(d, st.open) || st.fresh;
    if (!n || n.id !== st.open || st.sending) return;
    const r = cleanCount(n.lines, st.count[n.id] || {}, kit.qtyOf);
    if (r.error) {
      Object.assign(st, { errAt: 'count', err: r.error === 'sum' ? t('wh.tr.err.sumLine', { name: iso(nameOf(kit, r.line || {})), sent: kit.num((r.line || {}).qty) }) : t(r.error === 'badQty' ? 'wh.tr.err.badQty' : 'wh.tr.err.needLine') });
      kit.render();
      return;
    }
    st.sending = true;
    let res = null;
    try {
      res = await kit.api(`/api/admin/warehouse/transfers/${encodeURIComponent(n.id)}/receive`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lines: r.lines }) });
    } catch (e) {
      if (!kit.sentForApproval(e)) { Object.assign(st, { errAt: 'count', err: (e && e.message) || String(e) }); kit.toast(st.err, 'error'); }
    } finally { st.sending = false; }
    if (!res || !res.note) { kit.render(); return; }
    const done = res.note;
    // (The photos go on the transfer once it is counted: POST /notes/:id/photos, one each, six at most.)
    let failed = '';
    for (const f of (st.files || []).slice(0, MAX_PHOTOS)) {
      try { await kit.api(`/api/admin/warehouse/notes/${encodeURIComponent(done.id)}/photos`, { method: 'POST', headers: { 'Content-Type': f.file.type || 'application/octet-stream' }, body: f.file }); } catch (e) { failed = (e && e.message) || String(e); }
    }
    dropFiles(st);
    delete st.count[n.id];
    Object.assign(st, { err: '', errAt: '', fresh: done });
    if (failed) kit.toast(t('wh.tr.photoFail', { msg: failed }), 'error');
    else kit.toast(t(done.status === 'waiting' ? 'wh.tr.savedGap' : 'wh.tr.saved', { no: kit.ltr(done.no) }));
    toTop();
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
  }

  // ---------- Events ----------
  async function click(e, kit, d) {
    const st = S(kit);
    const at = (sel) => e.target.closest(sel);
    let x;
    if (at('[data-tr-list]')) { dropFiles(st); Object.assign(st, { open: null, send: null, err: '', errAt: '', fresh: null }); kit.render(); toTop(); return true; }
    if ((x = at('[data-tr-filter]'))) { st.filter = x.dataset.trFilter; kit.render(); return true; }
    if (at('[data-tr-rf-fold]')) { st.rfFold = !st.rfFold; kit.render(); return true; }
    if ((x = at('[data-tr-rf-go]'))) {
      // (A route as the card drew it: if it moved on meanwhile, the card is drawn again as it is now.)
      const route = findRoute(d && d.refill, x.dataset.f, x.dataset.t);
      if (!route || !route.canSend) { kit.toast(kit.t('wh.tr.rf.gone'), 'error'); await kit.refresh(); return true; }
      fillFromRoute(kit, st, route);
      await loadFrom(kit, st);
      kit.render();
      toTop();
      return true;
    }
    if (at('[data-tr-new]')) {
      dropFiles(st);
      // (The form opens with the sending place's own numbers under its boxes.)
      Object.assign(st, { open: null, send: newSend(kit), err: '', errAt: '' });
      await loadFrom(kit, st);
      kit.render();
      toTop();
      return true;
    }
    if ((x = at('[data-tr-open]')) || ((x = at('[data-tr-row]')) && !at('button'))) {
      const id = x.dataset.trOpen || x.dataset.trRow;
      if (st.open !== id) dropFiles(st);
      Object.assign(st, { open: id, send: null, err: '', errAt: '' });
      kit.render();
      toTop();
      if (!findTr(d, id)) await kit.refresh();
      return true;
    }
    if (at('[data-tr-print]')) { printSlip(kit, findTr(d, st.open) || st.fresh); return true; }
    if (at('[data-tr-cancel]')) { await cancel(kit, d); return true; }
    if (at('[data-tr-save]')) { await saveCount(kit, d); return true; }
    if ((x = at('[data-tr-photo-x]'))) {
      const f = (st.files || [])[Number(x.dataset.trPhotoX)];
      if (f) { try { URL.revokeObjectURL(f.url); } catch (err) { /* gone */ } URLS.delete(f.url); st.files = st.files.filter((y) => y !== f); }
      kit.render();
      return true;
    }
    const s = st.send;
    if (!s) return false;
    if (at('[data-tr-send]')) { await send(kit); return true; }
    if (at('[data-tr-draft]')) { saveDraft(kit, st); return true; }
    if ((x = at('[data-tr-pick]'))) { const m = s.found[Number(x.dataset.trPick)]; if (m) addItem(kit, st, m.materialId, m.variantId); return true; }
    if (at('[data-tr-scan]')) {
      const m = await kit.scan({ title: kit.t('wh.tr.scanTitle') });
      if (m && m.materialId) addItem(kit, st, m.materialId, m.variantId);
      return true;
    }
    if ((x = at('[data-tr-col]'))) {
      const mid = x.dataset.m;
      const list = (s.shown[mid] ||= []);
      if (!list.includes(x.dataset.trCol)) list.push(x.dataset.trCol);
      const first = ((itemAt(kit, st, mid) || {}).lines || []).find((l) => !l.gone && !l.unsplit && (l.colorId || '') === x.dataset.trCol);
      if (first) st.focus = keyOf(mid, first.id);
      kit.render();
      return true;
    }
    if ((x = at('[data-tr-remove]'))) {
      const mid = x.dataset.trRemove;
      s.order = s.order.filter((y) => y !== mid);
      delete s.values[mid];
      delete s.shown[mid];
      kit.render();
      return true;
    }
    return false;
  }
  function input(e, kit, d) {
    const st = S(kit);
    const el = e.target;
    if (el.dataset.trC) {
      const n = findTr(d, st.open) || st.fresh;
      if (!n) return;
      const [i, k] = el.dataset.trC.split(':');
      const l = (n.lines || [])[Number(i)];
      if (!l || !COUNT_KINDS.includes(k)) return;
      const typed = (st.count[n.id] ||= {});
      (typed[keyOf(l.materialId, l.variantId)] ||= {})[k] = el.value;
      liveCount(kit, st, n);
      return;
    }
    const s = st.send;
    if (!s) return;
    if (el.dataset.trQ != null) {
      (s.values[el.dataset.trQ] ||= {})[el.dataset.v] = el.value;
      if (s.bad && s.bad.length) s.bad = s.bad.filter((y) => y !== keyOf(el.dataset.trQ, el.dataset.v));
      if (s.err) { s.err = ''; const r = document.querySelector('#wh-root .tr-send .tr-err'); if (r) r.remove(); }
      liveSend(kit, st);
      return;
    }
    if (el.hasAttribute('data-tr-find')) {
      s.findQ = el.value;
      clearTimeout(findTimer);
      findTimer = setTimeout(() => look(kit, st, el.value), 250);
    }
  }
  function change(e, kit) {
    const st = S(kit);
    const el = e.target;
    const s = st.send;
    if (s && el.hasAttribute('data-tr-from')) {
      s.from = el.value;
      fixTo(kit, s);
      s.err = '';
      st.at = null;
      kit.render();
      loadFrom(kit, st).then(() => { if (st.send) kit.render(); });
      return;
    }
    if (s && el.hasAttribute('data-tr-to')) { s.to = el.value; s.err = ''; kit.render(); return; }
    if (el.hasAttribute('data-tr-file')) {
      const list = (st.files ||= []);
      for (const file of [...(el.files || [])]) {
        if (list.length >= MAX_PHOTOS) { kit.toast(kit.t('wh.tr.photoMax'), 'error'); break; }
        if (!/^image\//.test(file.type || '')) continue;
        const url = URL.createObjectURL(file);
        URLS.add(url);
        list.push({ file, url });
      }
      kit.render();
    }
  }
  function keydown(e, kit) {
    if (e.key !== 'Enter') return;
    const st = S(kit);
    const el = e.target;
    if (st.send && el.hasAttribute('data-tr-find')) {
      e.preventDefault();
      if (st.send.found.length) addItem(kit, st, st.send.found[0].materialId, st.send.found[0].variantId);
      return;
    }
    // (Counting: Enter goes to the next box.)
    if (el.dataset.trQ != null || el.dataset.trC) {
      e.preventDefault();
      const all = [...el.closest('#wh-root').querySelectorAll(el.dataset.trQ != null ? '[data-tr-q]' : '[data-tr-c]')];
      const next = all[all.indexOf(el) + 1];
      if (next) { next.focus(); next.select(); }
    }
  }
  /** Busy while a transfer is being made or counted (the dashboard's own refresh waits). */
  function busy(kit) {
    const st = S(kit);
    const typedCount = Object.values(st.count || {}).some((x) => Object.values(x).some((row) => Object.values(row || {}).some((v) => !blank(v))));
    return Boolean(st.send) || typedCount || (st.files || []).length > 0 || Boolean(st.sending);
  }
  function reset() {
    clearTimeout(findTimer);
    findSeq += 1;
    for (const u of URLS) { try { URL.revokeObjectURL(u); } catch (e) { /* gone */ } }
    URLS.clear();
  }

  window.AdminWarehouse.register('tr', { load, html, after, click, input, change, keydown, busy, reset });

  return { helpers, paperHtml };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseTr;
