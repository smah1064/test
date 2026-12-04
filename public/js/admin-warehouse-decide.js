/*
 * Admin → «الموافقات»: the warehouse's own cards, for Management (W-53; pictures approved on 3 Dec 2026, #202:
 * docs/warehouse/pictures/wh-6-count-*.png «في «الموافقات»: فرق جرد» and the gap card of wh-5-workshop-*.png; the
 * mock-up docs/warehouse/mockup/pages.js, the end of "5." and "6."). What waits for his decision, each decided on the
 * card itself (not a held request: «عِدّه تاني» and «الورشة تتحمّل» are choices only he makes, W-46, W-49):
 *
 *  - A count difference: what the system had, what was counted, the difference and its value, who counted it and
 *    when, the line's last move and its last count; «اعتمد الفرق» / «عِدّه تاني» / «ارفض», per line (or all at once).
 *  - A workshop gap: what was sent and what came back (good, spoiled, missing), its photos, its value; «الورشة
 *    تتحمّل» (off what we owe it) or «هالك علينا» (5400), the whole gap at once or piece by piece.
 *  - Waste waiting: the lines, the reason, the photos, the value; approve or reject (with his reason if he gives one).
 *  - A printer’s or workshop’s gap booked to it by default (no printing in house, picture ni-w4a, W-93): not waiting
 *    for a decision, shown while its month is open; what it was, what it cost, «المطبعة/الورشة تدفع» on «من الأول»;
 *    «خليها علينا» (our waste, 5400) or «كل قطعة لوحدها» (POST /gaps/:id/change). Once he changes it, it is his
 *    decision and leaves. Not counted in the badge: nothing waits for him.
 *  - W-95 (the owner's correction of 3 Dec 2026, picture docs/blanks-supplies/returns.html step 2): a made piece back
 *    from a customer: the order, the piece, the reason, its full cost (the blank's and the printer's or workshop's);
 *    «احتفظ بيها كمنتج جاهز» (a returned ready-made piece in stock) or «هالك» (5400). POST /returns/:id/decide.
 *  - A transfer's gap (phase 2, picture pl-4d; W-90 point 9): from which place to which, what was sent and what was
 *    counted (good, damaged, missing), its photos, its value; one decision, «هالك علينا» (5400): between our places
 *    there is no third party to charge.
 *
 * Server: GET /api/admin/warehouse/approvals (and /gaps for what each hand-over sent, /items/:id for a line's last
 * move and count), POST /counts/:id/decide, /gaps/:id, /gaps/:id/change, /waste/:id/decide, /transfers/:id/decide
 * (src/warehouse-routes.js; `approvals`).
 *
 * It needs no «المخزن» tab: js/admin-approvals.js gives it a box and its own api (draw(box, { api })); «جرد» draws
 * the count differences in its own column (where: 'count'), «التحويلات» a transfer's gap under it (where: 'tr').
 * Words: js/i18n-admin-warehouse-count.js (wh.dec.*), js/i18n-admin-warehouse-tr.js (wh.tr.dec.*); styles:
 * css/admin-warehouse-count.css, css/admin-warehouse-tr.css. The pure helpers at the top need no page (test/wh-ui-count.test.js).
 */
window.AdminWarehouseDecide = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** A line's key, safe in an HTML attribute (a NUL would come back as U+FFFD). */
  const keyOf = (materialId, variantId) => JSON.stringify([String(materialId == null ? '' : materialId), typeof variantId === 'string' ? variantId : '']);
  const sameLine = (a, b) => a.materialId === b.materialId && (a.variantId || '') === (b.variantId || '');
  /** A count's lines waiting for Management. */
  const waitingLines = (note) => ((note && note.lines) || []).filter((l) => l.status === 'waiting');
  /** A workshop gap in numbers: what the hand-over sent (null when not known), what came back, the gap's pieces, value, and one price per piece (null when they differ). */
  function gapNums(note, handover) {
    const sum = (k) => round3(((note && note.lines) || []).reduce((n, l) => n + (Number(l[k]) || 0), 0));
    const g = (note && note.gap) || {};
    const lines = g.lines || [];
    const pieces = round3(g.pieces != null ? g.pieces : lines.reduce((n, x) => n + (Number(x.spoiled) || 0) + (Number(x.missing) || 0), 0));
    const cost = round2(g.cost != null ? g.cost : lines.reduce((n, x) => n + (Number(x.cost) || 0), 0));
    let unit = pieces > 0 ? round2(cost / pieces) : null;
    const each = lines.every((x) => {
      const lost = (Number(x.spoiled) || 0) + (Number(x.missing) || 0);
      return lost > 0 && unit != null && Math.abs(round2((Number(x.cost) || 0) / lost) - unit) < 0.005;
    });
    if (!each || unit == null || Math.abs(round2(unit * pieces) - cost) >= 0.005) unit = null;
    const sent = handover && Array.isArray(handover.lines) ? round3(handover.lines.reduce((n, l) => n + (Number(l.qty) || 0), 0)) : null;
    return { sent, good: sum('good'), spoiled: sum('spoiled'), missing: sum('missing'), unused: sum('unused'), pieces, cost, unit };
  }
  /**
   * The gap shared piece by piece, as typed: what the workshop pays for on each line (`house`: key → text); the rest of
   * that line's spoiled and missing pieces are our waste. Returns the body's lines, or null when a line's number is not
   * between 0 and its spoiled + missing pieces.
   */
  function splitLines(gap, house, qtyOf) {
    const out = [];
    for (const g of (gap && gap.lines) || []) {
      const lost = round3((Number(g.spoiled) || 0) + (Number(g.missing) || 0));
      const v = (house || {})[keyOf(g.materialId, g.variantId)];
      const h = v == null || String(v).trim() === '' ? 0 : qtyOf(v, { min: 0 });
      if (h === undefined || h > lost + 1e-9) return null;
      out.push({ materialId: g.materialId, variantId: g.variantId || '', house: h, waste: round3(lost - h) });
    }
    return out.length ? out : null;
  }
  /**
   * A counted line's history from its stock item's page (notes newest first): the latest other note on that line
   * (its last move) and the latest other count of it with its result ('ok', 'applied', 'rejected', 'waiting' or
   * 'opening'). { move: { no, at } | null, count: { res, date } | null }.
   */
  function lineHistory(page, noteId, line) {
    const notes = (page && page.notes) || [];
    const mine = (n) => (n.lines || []).find((x) => sameLine(x, line)) || null;
    const move = notes.find((n) => n.id !== noteId && n.type !== 'count' && mine(n)) || null;
    let count = null;
    for (const n of notes) {
      if (n.id === noteId || n.type !== 'count') continue;
      const x = mine(n);
      if (!x) continue;
      const res = n.opening ? 'opening' : x.status;
      if (!['ok', 'applied', 'rejected', 'waiting', 'opening'].includes(res)) continue;
      count = { res, date: n.date };
      break;
    }
    return { move: move ? { no: move.no, at: move.at } : null, count };
  }
  /** What a decision on a count did, from the answer's note: 'stale' when the line was counted again meanwhile. */
  function countDone(note, line, decision) {
    const l = line ? ((note && note.lines) || []).find((x) => sameLine(x, line)) : null;
    if (l && l.decided && l.decided.stale) return 'stale';
    if (!line && ((note && note.lines) || []).some((x) => x.decided && x.decided.stale && decision === 'approve')) return 'stale';
    return decision;
  }
  /**
   * A transfer's gap in numbers, from what the receiving place counted: sent, good, damaged, missing; the gap's pieces
   * and value (the server's, else the lines').
   */
  function trNums(note) {
    const lines = (note && note.received && note.received.lines) || [];
    const sum = (k) => round3(lines.reduce((n, l) => n + (Number(l[k]) || 0), 0));
    const g = (note && note.gap) || {};
    return {
      sent: sum('sent'), good: sum('good'), damaged: sum('damaged'), missing: sum('missing'),
      pieces: round3(g.pieces != null ? g.pieces : sum('damaged') + sum('missing')),
      cost: round2(g.cost != null ? g.cost : (g.lines || []).reduce((n, x) => n + (Number(x.cost) || 0), 0)),
    };
  }
  const helpers = { keyOf, waitingLines, gapNums, splitLines, lineHistory, countDone, trNums, round2, round3 };

  // ==================== The page ====================
  if (typeof document === 'undefined') return { helpers };
  const P = () => window.POD;
  const K = () => (window.AdminWarehouse ? window.AdminWarehouse.kit() : null);
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const ar = () => P().lang === 'ar';
  const tr = (v) => (v && typeof v === 'object' ? v[P().lang] || v.en || v.ar || '' : v == null ? '' : String(v));
  const num = (n) => (K() ? K().num(n) : String(n));
  const money = (n) => (K() ? K().money(n) : P().money(n));
  const when = (at) => (K() ? K().when(at) : '');
  const day = (d) => (K() ? K().day(d) : d);
  const who = (n) => (K() ? K().who(n) : String(n || ''));
  const qtyOf = (v, o) => (window.AdminWarehouse ? window.AdminWarehouse.helpers.qtyOf(v, o) : (Number.isFinite(Number(v)) ? Number(v) : undefined));
  /** Between the parts of a line: «، » on the Arabic page (no raised dot by a number there), « · » in English. */
  const sep = () => (ar() ? '، ' : ' · ');
  const noteNo = (no) => `<span class="note-no">${esc(no || '')}</span>`;
  const code = (c) => (c ? `<bdi class="l">${esc(c)}</bdi>` : '');
  const tag = (text, cls = '') => `<span class="tg ${cls}">${esc(text)}</span>`;
  /** «مستني» on a card that waits; not in «الموافقات», where everything waits (#284, approved 4 Dec 2026). */
  const waitingTag = (where) => (where === 'approvals' ? '' : tag(t('wh.dec.waiting'), 'amber'));
  const JSON_HEADERS = { 'Content-Type': 'application/json' };

  const S = {
    data: null, handovers: new Map(), pages: new Map(), at: 0, loading: null, error: '',
    busy: new Set(), msg: {}, flash: [], choice: {}, per: {}, house: {}, why: {},
  };
  /** The boxes drawn into: { el, host: { api, onChange }, opts: { where, kinds } }. */
  const boxes = new Set();
  const apiOf = (host) => (host && host.api) || ((url, o) => K().api(url, o));

  // ---------- The server ----------
  function load(host) {
    if (S.loading) return S.loading;
    const api = apiOf(host);
    S.loading = (async () => {
      try {
        const [a, g] = await Promise.all([api('/api/admin/warehouse/approvals'), api('/api/admin/warehouse/gaps').catch(() => null)]);
        S.data = a || {};
        S.handovers = new Map([...((g && g.waiting) || []), ...((g && g.charged) || [])].map((x) => [x.id, x.handover]));
        S.error = '';
        // (Each line waiting: its stock item's page, for its last move and last count; ten items at most.)
        const ids = [...new Set((S.data.counts || []).flatMap((c) => waitingLines(c).map((l) => l.materialId)))].filter((id) => !S.pages.has(id)).slice(0, 10);
        await Promise.all(ids.map((id) => api(`/api/admin/warehouse/items/${encodeURIComponent(id)}`).then((p) => S.pages.set(id, p)).catch(() => S.pages.set(id, null))));
      } catch (e) {
        // (Not Management: nothing to show. Signed out: the dashboard says so.)
        S.error = e && (e.status === 403 || e.status === 401 || e.ownerOnly) ? '' : (e && e.message) || '';
        if (e && (e.status === 403 || e.ownerOnly)) S.data = {};
      }
      S.at = Date.now();
    })().finally(() => { S.loading = null; });
    return S.loading;
  }
  /** Someone typing in a card, or a decision on its way: the cards are not drawn again under their fingers. */
  const busyNow = () => S.busy.size > 0 || [...boxes].some((b) => b.el.isConnected && b.el.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName));

  // ---------- Drawing ----------
  const lineName = (l) => tr(l.name) || l.materialId;
  const msgOf = (id) => (S.msg[id] ? `<p class="rule bad whd-msg" role="alert"><span aria-hidden="true">!</span><span>${esc(S.msg[id])}</span></p>` : '');
  const photosOf = (n) => ((n.photos || []).length ? `<div class="wacts whd-photos">${n.photos.map((p) => `<button type="button" class="phot" data-whd-zoom aria-pressed="false" aria-label="${esc(t('wh.dec.photo', { n: num(p.n) }))}"><img alt="" data-whd-photo="${esc(n.id)}|${esc(p.n)}"></button>`).join('')}</div>` : '');
  /** A note's number inside a sentence: kept left to right (Unicode's isolate marks) and, once escaped, on one line
   *  (`.whd-no`; it broke at its hyphen: «WST-» / «0002»). */
  const ltr = (x) => `\u2066${x}\u2069`;
  function countCard(n, where) {
    const waiting = waitingLines(n);
    if (!waiting.length) return '';
    const dis = S.busy.has(n.id) ? 'disabled' : '';
    const blocks = waiting.map((l) => {
      const k = keyOf(l.materialId, l.variantId);
      const diff = Number(l.diff) || 0;
      const facts = [t('wh.dec.countedBy', { who: who(l.countedBy), when: when(l.countedAt) })];
      const h = lineHistory(S.pages.get(l.materialId), n.id, l);
      // (A note's number kept whole in Arabic text: «WST-0002», not «-WST 0002».)
      if (h.move) facts.push(t('wh.dec.lastMove', { no: ltr(h.move.no), when: when(h.move.at) }));
      if (h.count) facts.push(t('wh.dec.lastCount', { res: t(`wh.dec.res.${h.count.res}`), day: day(h.count.date) }));
      if (Array.isArray(l.tries) && l.tries.length) facts.push(t('wh.dec.tries', { n: num(l.tries.length) }));
      // (#222: the system's number is the shelf less the waste waiting on the line: said, with its notes.)
      if (Number(l.wasteHeld) > 0) facts.push(t('wh.dec.wasteHeld', { shelf: num((Number(l.system) || 0) + Number(l.wasteHeld)), n: num(l.wasteHeld), nos: (l.wasteNos || []).map(ltr).join(ar() ? '، ' : ', ') }));
      const b = (d, label, cls = '') => `<button type="button" class="btn ${cls}" data-whd-cnt="${d}" data-whd-id="${esc(n.id)}" data-whd-k="${esc(k)}" ${dis}>${esc(t(label))}</button>`;
      return `<div class="whd-line" data-whd-line="${esc(k)}">
        <p class="whd-what"><b>${noteNo(n.no)}${esc(sep())}${esc(lineName(l))}</b>${l.code ? ` <small class="muted">${code(l.code)}</small>` : ''}</p>
        <div class="gap three">
          <div><b>${num(l.system)}</b><span class="small muted">${esc(t('wh.dec.system'))}</span></div>
          <div><b>${num(l.counted)}</b><span class="small muted">${esc(t('wh.dec.counted'))}</span></div>
          <div class="${diff < 0 ? 'miss' : 'good'}"><b><bdi>${diff > 0 ? '+' : ''}${num(diff)}</bdi></b><span class="small muted">${l.value != null ? esc(money(Math.abs(Number(l.value) || 0))) : ''}</span></div>
        </div>
        <p class="muted small whd-facts">${esc(facts.join(sep())).replace(/\u2066([^\u2069]*)\u2069/g, '<bdi class="whd-no">\u2066$1\u2069</bdi>')}</p>
        <div class="wacts">${b('approve', 'wh.dec.approve', 'ok-btn')}${b('again', 'wh.dec.again')}${b('reject', 'wh.dec.reject', 'no-btn')}</div>
      </div>`;
    });
    const all = waiting.length > 1 ? `<div class="wacts whd-all"><span class="muted small">${esc(t('wh.dec.forAll', { n: num(waiting.length) }))}</span>
      <button type="button" class="btn ok-btn" data-whd-cnt="approve" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.allApprove'))}</button>
      <button type="button" class="btn" data-whd-cnt="again" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.allAgain'))}</button>
      <button type="button" class="btn no-btn" data-whd-cnt="reject" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.allReject'))}</button></div>` : '';
    return `<div class="wcard whd-card" data-whd-count="${esc(n.id)}">
      <div class="whead"><h2>${esc(t(where === 'approvals' ? 'wh.dec.cnt.title' : 'wh.dec.cnt.inAp'))}</h2>${waitingTag(where)}</div>
      ${blocks.join('')}${all}${msgOf(n.id)}
    </div>`;
  }
  /** The gap piece by piece: each line's spoiled + missing, what the printer or workshop pays (typed), the rest ours. */
  function splitTable(n, house, houseKey = 'wh.dec.gap.house') {
    const g = n.gap || { lines: [] };
    const rows = (g.lines || []).map((gl) => {
      const k = keyOf(gl.materialId, gl.variantId);
      const named = (n.lines || []).find((y) => sameLine(y, gl)) || gl;
      const lost = round3((Number(gl.spoiled) || 0) + (Number(gl.missing) || 0));
      const h = qtyOf(house[k] == null || house[k] === '' ? '0' : house[k], { min: 0 });
      const waste = h === undefined || h > lost ? '—' : num(round3(lost - h));
      return `<tr><td data-l="${esc(t('wh.col.item'))}">${esc(lineName(named))}</td><td class="n" data-l="${esc(t('wh.dec.gap.lost'))}">${num(lost)}</td>
          <td class="n" data-l="${esc(t(houseKey))}"><input type="text" inputmode="${!named.unit || named.unit === 'piece' ? 'numeric' : 'decimal'}" autocomplete="off" class="whd-in" data-whd-key="house|${esc(n.id)}|${esc(k)}" value="${esc(house[k] || '')}" placeholder="${num(0)}" aria-label="${esc(`${t(houseKey)}: ${lineName(named)}`)}"></td>
          <td class="n" data-l="${esc(t('wh.dec.gap.waste'))}" data-whd-waste="${esc(k)}">${waste}</td></tr>`;
    }).join('');
    return `<table class="wt stack whd-split"><thead><tr><th>${esc(t('wh.col.item'))}</th><th class="n">${esc(t('wh.dec.gap.lost'))}</th><th class="n">${esc(t(houseKey))}</th><th class="n">${esc(t('wh.dec.gap.waste'))}</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  /** What a gap's card says it was: sent, back good / spoiled / missing, unused, and its worth. */
  function gapSaid(n) {
    const x = gapNums(n, S.handovers.get(n.id));
    const why = [n.note || '', (n.photos || []).length ? t('wh.dec.gap.why') : ''].filter(Boolean).join(ar() ? '، ' : ', ');
    return [
      t(x.sent != null ? 'wh.dec.gap.said' : 'wh.dec.gap.saidBack', { sent: num(x.sent), good: num(x.good), spoiled: num(x.spoiled), missing: num(x.missing), why: why ? ` (${why})` : '' }),
      x.unused ? t('wh.dec.gap.unused', { n: num(x.unused) }) : '',
      x.unit != null ? t('wh.dec.gap.calc', { pieces: num(x.pieces), unit: money(x.unit), total: money(x.cost) }) : t('wh.dec.gap.total', { pieces: num(x.pieces), total: money(x.cost) }),
    ].filter(Boolean).join(' ');
  }
  /**
   * A gap booked to its printer or workshop by default (picture ni-w4a): not waiting; Management may make it ours, or
   * share it piece by piece (the table starts from what each line is charged now).
   */
  function chargedCard(n, where) {
    const party = tr(n.partyName) || '';
    const dis = S.busy.has(n.id) ? 'disabled' : '';
    const d = n.decision || {};
    const charged = Number(d.chargedCost) || 0;
    let body;
    if (S.per[n.id]) {
      // (Each line starts from what it is charged now, in the page's digits, as a number is typed there.)
      if (!S.house[n.id]) S.house[n.id] = Object.fromEntries((d.lines || []).map((l) => [keyOf(l.materialId, l.variantId), l.charged ? num(l.charged).replace(/[,\u066c]/g, '') : '']));
      body = `${splitTable(n, S.house[n.id], 'wh.dec.ch.house')}
        <div class="wacts whd-go"><button type="button" class="btn" data-whd-ch-per="0" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.whole'))}</button><button type="button" class="btn btn-dark" data-whd-ch-split data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.approveSplit'))}</button></div>`;
    } else {
      body = `<div class="choice whd-ch-now">
          <div class="on"><b>✓ ${esc(t('wh.dec.ch.house'))} ${tag(t('wh.dec.ch.byDefault'), 'dark')}</b>${esc(t('wh.dec.ch.houseSub', { money: money(charged), party, screen: t('sh.parties') }))}</div>
          <div><b>${esc(t('wh.dec.ch.ours'))}</b>${esc(t('wh.dec.ch.oursSub', { money: money(charged) }))}</div>
        </div>
        <div class="wacts whd-go"><button type="button" class="btn" data-whd-ch-per="1" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.perPiece'))}</button><button type="button" class="btn btn-dark" data-whd-ch-ours data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.ch.makeOurs'))}</button></div>`;
    }
    return `<div class="wcard whd-card" data-whd-charged="${esc(n.id)}">
      <div class="whead"><h2>${esc(t(where === 'approvals' ? 'wh.dec.ch.title' : 'wh.dec.ch.inAp'))} <span class="mg">${esc(t('wh.dec.mgOnly'))}</span><small>${esc(t('wh.dec.ch.sub'))}</small></h2>${tag(t('wh.dec.ch.tag'), 'green')}</div>
      <p class="whd-what"><b>${esc(party)}${esc(sep())}${noteNo(n.no)}${n.orderNo ? `${esc(sep())}${code(n.orderNo)}` : ''}</b></p>
      <p class="muted small whd-said">${esc(gapSaid(n))}</p>
      ${photosOf(n)}${body}${msgOf(n.id)}
    </div>`;
  }
  function gapCard(n, where) {
    const party = tr(n.partyName) || '';
    const dis = S.busy.has(n.id) ? 'disabled' : '';
    const x = gapNums(n, S.handovers.get(n.id));
    const choice = S.choice[n.id] === 'waste' ? 'waste' : 'house';
    let body;
    if (S.per[n.id]) {
      body = `${splitTable(n, S.house[n.id] || {})}
        <div class="wacts whd-go"><button type="button" class="btn" data-whd-gap-per="0" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.whole'))}</button><button type="button" class="btn btn-dark" data-whd-gap-split data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.approveSplit'))}</button></div>`;
    } else {
      const ch = (v, title, sub) => `<button type="button" class="whd-ch${choice === v ? ' on' : ''}" data-whd-gap-ch="${v}" data-whd-id="${esc(n.id)}" aria-pressed="${choice === v}"><b>${esc(t(title))}</b>${esc(sub)}</button>`;
      body = `<div class="choice">${ch('house', 'wh.dec.gap.house', t('wh.dec.gap.houseSub', { money: money(x.cost), party, screen: t('sh.parties') }))}${ch('waste', 'wh.dec.gap.waste', t('wh.dec.gap.wasteSub', { money: money(x.cost) }))}</div>
        <div class="wacts whd-go"><button type="button" class="btn" data-whd-gap-per="1" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.perPiece'))}</button><button type="button" class="btn btn-dark" data-whd-gap-ok data-whd-id="${esc(n.id)}" ${dis}>${esc(t(choice === 'house' ? 'wh.dec.gap.approveHouse' : 'wh.dec.gap.approveWaste'))}</button></div>`;
    }
    return `<div class="wcard whd-card" data-whd-gap="${esc(n.id)}">
      <div class="whead"><h2>${esc(t(where === 'approvals' ? 'wh.dec.gap.title' : 'wh.dec.gap.inAp'))} <span class="mg">${esc(t('wh.dec.mgOnly'))}</span><small>${esc(t('wh.dec.gap.sub'))}</small></h2></div>
      <p class="whd-what"><b>${esc(party)}${esc(sep())}${noteNo(n.no)}${n.orderNo ? `${esc(sep())}${code(n.orderNo)}` : ''}</b></p>
      <p class="muted small whd-said">${esc(gapSaid(n))}</p>
      ${photosOf(n)}${body}${msgOf(n.id)}
    </div>`;
  }
  function wasteCard(n, where) {
    const dis = S.busy.has(n.id) ? 'disabled' : '';
    const total = round2((n.lines || []).reduce((s, l) => s + (Number(l.value) || 0), 0));
    const lines = (n.lines || []).map((l) => `${lineName(l)}${l.qty != null ? ` ×${num(l.qty)}` : ''}`).join(sep());
    return `<div class="wcard whd-card" data-whd-waste="${esc(n.id)}">
      <div class="whead"><h2>${esc(t(where === 'approvals' ? 'wh.dec.w.title' : 'wh.dec.w.inAp'))}</h2>${waitingTag(where)}</div>
      <p class="whd-what"><b>${noteNo(n.no)}${esc(sep())}<bdi>${esc(n.reason || '')}</bdi></b></p>
      <p class="muted small whd-said">${esc(lines)}${total > 0 ? esc(`${sep()}${t('wh.dec.w.total', { money: money(total) })}`) : ''}</p>
      ${photosOf(n)}
      <p class="muted small whd-facts">${esc(t('wh.dec.w.by', { who: who(n.by), when: when(n.at) }))}${n.note ? `${esc(sep())}<bdi>${esc(n.note)}</bdi>` : ''}</p>
      <input type="text" class="whd-in whd-why" maxlength="300" dir="auto" autocomplete="off" data-whd-key="why|${esc(n.id)}" value="${esc(S.why[n.id] || '')}" placeholder="${esc(t('wh.dec.w.why'))}" aria-label="${esc(t('wh.dec.w.why'))}">
      <div class="wacts"><button type="button" class="btn ok-btn" data-whd-waste-ok="1" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.w.approve'))}</button><button type="button" class="btn no-btn" data-whd-waste-ok="0" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.reject'))}</button></div>
      ${msgOf(n.id)}
    </div>`;
  }
  /** A transfer's gap (picture pl-4d): the places, the lines as counted, the photos, the value; «هالك علينا» only. */
  function trCard(n, where) {
    const x = trNums(n);
    const dis = S.busy.has(n.id) ? 'disabled' : '';
    const iso = (v) => (v ? `\u2068${v}\u2069` : '');
    const from = tr(n.fromName) || n.from || '';
    const to = tr(n.toName) || n.to || '';
    const rec = n.received || {};
    const pill = (name, cls) => `<span class="tr-tag ${cls}">📍 <bdi>${esc(name)}</bdi></span>`;
    const pcs = (v) => t(`wh.tr.pc.${v === 1 ? 'one' : v === 2 ? 'two' : Number.isInteger(v) && v >= 3 && v <= 10 ? 'few' : 'many'}`, { n: num(v) });
    const facts = [t('wh.tr.dec.countedAt', { to: iso(to) }), when(rec.at), rec.by ? who(rec.by) : ''].filter(Boolean).join(sep());
    const cell = (k, v) => `<td class="n" data-l="${esc(t(`wh.tr.k.${k}`))}">${v == null ? '—' : num(v)}</td>`;
    const rows = (rec.lines || []).map((l) => {
      const named = (n.lines || []).find((y) => sameLine(y, l)) || l;
      const lost = (Number(l.damaged) || 0) + (Number(l.missing) || 0) > 1e-9;
      return `<tr class="${lost ? 'flag' : ''}"><td data-l="${esc(t('wh.col.item'))}">${esc(lineName(named))}${named.code ? `<small>${code(named.code)}</small>` : ''}</td>${cell('sent', l.sent)}${cell('good', l.good)}${cell('damaged', l.damaged)}${cell('missing', l.missing)}</tr>`;
    }).join('');
    const why = (n.photos || []).length ? ` (${t('wh.dec.gap.why')})` : '';
    const said = `${t('wh.tr.dec.said', { sent: num(x.sent), good: num(x.good), damaged: num(x.damaged), missing: num(x.missing), why })} ${t('wh.tr.dec.cost', { pieces: pcs(x.pieces), money: money(x.cost) })}`;
    const arrow = ar() ? '←' : '→';
    return `<div class="wcard whd-card tr-dcard" data-whd-tr="${esc(n.id)}">
      <div class="whead"><h2>${esc(t(where === 'approvals' ? 'wh.tr.dec.title' : 'wh.tr.dec.inAp'))} <span class="mg">${esc(t('wh.dec.mgOnly'))}</span><small>${esc(t('wh.dec.gap.sub'))}</small></h2></div>
      <p class="whd-what tr-way"><b>${pill(from, 'from')}<span class="tr-arrow" aria-hidden="true">${arrow}</span>${pill(to, 'to')}${esc(sep())}${noteNo(n.no)}</b></p>
      <p class="muted small whd-facts">📍 ${esc(facts)}</p>
      <table class="wt stack tr-dt"><thead><tr><th>${esc(t('wh.col.item'))}</th><th class="n">${esc(t('wh.tr.k.sent'))}</th><th class="n">${esc(t('wh.tr.k.good'))}</th><th class="n">${esc(t('wh.tr.k.damaged'))}</th><th class="n">${esc(t('wh.tr.k.missing'))}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="muted small whd-said">${esc(said)}</p>
      ${photosOf(n)}
      <div class="choice tr-one"><div class="on"><b>${esc(t('wh.dec.gap.waste'))}</b>${esc(t('wh.tr.dec.wasteSub', { money: money(x.cost) }))}</div></div>
      <p class="muted small tr-p">${esc(t('wh.tr.dec.noThird'))}</p>
      <div class="rule warn"><span aria-hidden="true">⚠</span><span>${esc(t('wh.tr.dec.until', { from: iso(from), to: iso(to) }))}</span></div>
      <div class="wacts whd-go"><button type="button" class="btn btn-dark" data-whd-tr-ok data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.gap.approveWaste'))}</button></div>
      ${msgOf(n.id)}
    </div>`;
  }
  /** W-95: a made piece back from a customer, waiting for «احتفظ بيها كمنتج جاهز» or «هالك». */
  function returnCard(n, where) {
    const dis = S.busy.has(n.id) ? 'disabled' : '';
    const lines = (n.lines || []).map((l) => `${lineName(l)}${l.qty != null ? ` ×${num(l.qty)}` : ''}`).join(sep());
    const cost = n.cost != null ? t('wh.dec.r.cost', { money: money(n.cost), blank: money(round2((n.lines || []).reduce((x, l) => x + (Number(l.blankCost) || 0) * (Number(l.qty) || 0), 0))), house: money(round2((n.lines || []).reduce((x, l) => x + (Number(l.houseCost) || 0) * (Number(l.qty) || 0), 0))) }) : '';
    const name = n.productName ? tr(n.productName) : '';
    // (Picture docs/blanks-supplies/returns.html, step 2: the piece's picture, what it is, the order it came back from and
    // why, its full cost, «احتفظ بيها كمنتج جاهز» (green) / «هالك» (red), and what waste means.)
    const pic = n.picture ? `<img class="whd-ret-pic" src="${esc(n.picture)}" alt="" loading="lazy">` : '<span class="whd-ret-pic" aria-hidden="true">👕</span>';
    return `<div class="wcard whd-card whd-ret" data-whd-ret="${esc(n.id)}">
      <div class="whead"><h2>${esc(t('wh.dec.r.title'))}</h2>${waitingTag(where)}</div>
      <div class="whd-ret-row">${pic}<div>
        <p class="whd-what"><b>${esc([name, lines].filter(Boolean).join(sep()))}</b></p>
        <p class="muted small whd-said">${esc(t('wh.dec.r.from', { no: n.orderNo || '' }))}${n.reason ? esc(`${sep()}${t('wh.dec.r.reason', { why: n.reason })}`) : ''}${esc(sep())}${noteNo(n.no)}</p>
        ${cost ? `<p class="small whd-cost" data-whd-ret-cost>${esc(cost)}</p>` : ''}
      </div></div>
      <div class="wacts"><button type="button" class="btn ok-btn" data-whd-ret-keep="1" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.r.keep'))}</button><button type="button" class="btn no-btn" data-whd-ret-keep="0" data-whd-id="${esc(n.id)}" ${dis}>${esc(t('wh.dec.r.waste'))}</button></div>
      <p class="muted small whd-facts">${esc(t('wh.dec.r.wasteMeans'))}</p>
      ${msgOf(n.id)}
    </div>`;
  }
  function decideReturn(rec, id, keep) {
    const n = ((S.data && S.data.returns) || []).find((x) => x.id === id);
    if (!n) return;
    act(rec, id, 'returns', `/api/admin/warehouse/returns/${encodeURIComponent(id)}/decide`, { keep }, () => t(keep ? 'wh.dec.r.doneKeep' : 'wh.dec.r.doneWaste', { no: n.no }));
  }
  function html(opts) {
    const kinds = opts.kinds || ['counts', 'gaps', 'charged', 'transfers', 'waste', 'returns'];
    const where = opts.where || 'approvals';
    // (Only some cards: «التحويلات» draws the one transfer open.)
    const only = Array.isArray(opts.ids) ? (n) => opts.ids.includes(n.id) : () => true;
    const d = S.data || {};
    if (S.error) return `<div class="whm whd"><div class="rule bad" role="alert"><span aria-hidden="true">!</span><span>${esc(S.error)}</span></div></div>`;
    const cards = [];
    if (kinds.includes('counts')) for (const n of (d.counts || []).filter(only)) cards.push(countCard(n, where));
    if (kinds.includes('gaps')) for (const n of (d.gaps || []).filter(only)) cards.push(gapCard(n, where));
    if (kinds.includes('charged')) for (const n of (d.charged || []).filter(only)) cards.push(chargedCard(n, where));
    if (kinds.includes('transfers')) for (const n of (d.transfers || []).filter(only)) cards.push(trCard(n, where));
    if (kinds.includes('waste')) for (const n of (d.waste || []).filter(only)) cards.push(wasteCard(n, where));
    if (kinds.includes('returns')) for (const n of (d.returns || []).filter(only)) cards.push(returnCard(n, where));
    const flash = S.flash.filter((f) => kinds.includes(f.kind)).map((f) => `<div class="rule ok whd-flash" role="status"><span aria-hidden="true">✓</span><span>${esc(f.text)}</span></div>`).join('');
    const body = cards.join('').trim();
    if (!body && !flash) return '';
    // (Only gaps booked to their printer or workshop, picture ni-w4a: nothing waits for him; said so.)
    const waits = ['counts', 'gaps', 'transfers', 'waste'].some((k) => kinds.includes(k) && (d[k] || []).filter(only).length);
    const [title, sub] = waits ? ['wh.dec.title', 'wh.dec.sub'] : ['wh.dec.chTitle', 'wh.dec.chSub'];
    const head = where === 'approvals' && opts.head !== false ? `<div class="whead whd-head"><h2>${esc(t(title))}<small>${esc(t(sub))}</small></h2></div>` : '';
    return `<div class="whm whd" data-whd-where="${esc(where)}">${head}${flash}${body}</div>`;
  }
  function paint(rec) {
    const { el } = rec;
    // (A number being typed keeps its place.)
    const a = document.activeElement;
    const keep = a && el.contains(a) && a.dataset && a.dataset.whdKey ? { key: a.dataset.whdKey, at: a.selectionStart } : null;
    el.innerHTML = html(rec.opts || {});
    el.hidden = !el.innerHTML;
    fillPhotos(el);
    if (keep) {
      const again = [...el.querySelectorAll('[data-whd-key]')].find((x) => x.dataset.whdKey === keep.key);
      if (again) {
        again.focus({ preventScroll: true });
        try { again.setSelectionRange(keep.at, keep.at); } catch (e) { /* not a text box */ }
      }
    }
  }
  function paintAll() {
    for (const r of [...boxes]) {
      if (!r.el.isConnected) { boxes.delete(r); continue; }
      paint(r);
    }
  }

  // ---------- Photos (behind the sign-in: read with it, kept as local pictures) ----------
  const blobs = new Map();
  const token = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
  async function photoOf(url) {
    if (blobs.has(url)) return blobs.get(url);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
    if (!res.ok) throw new Error(String(res.status));
    const src = URL.createObjectURL(await res.blob());
    blobs.set(url, src);
    return src;
  }
  /** Fills every img[data-whd-photo="<note id>|<n>"] under `root` with the note's photo. */
  function fillPhotos(root) {
    for (const img of (root || document).querySelectorAll('img[data-whd-photo]:not([data-done])')) {
      img.setAttribute('data-done', '');
      const [id, n] = img.dataset.whdPhoto.split('|');
      photoOf(`/api/admin/warehouse/notes/${encodeURIComponent(id)}/photos/${encodeURIComponent(n)}`)
        .then((src) => { img.src = src; })
        .catch(() => { const b = img.closest('.phot'); if (b) b.classList.add('gone'); });
    }
  }

  // ---------- Deciding ----------
  /** «ارفض» asks first, in the page (the dashboard's own question). */
  async function sure(title, text) {
    if (!window.AdminCoupons || !window.AdminCoupons.ask) return true;
    return (await window.AdminCoupons.ask({ title, text, ok: t('wh.dec.reject'), danger: true, cancel: t('wh.dec.keep') })) === 'ok';
  }
  async function act(rec, id, kind, url, body, doneText) {
    if (S.busy.has(id)) return;
    S.busy.add(id);
    delete S.msg[id];
    paintAll();
    let ok = false;
    try {
      const r = await apiOf(rec.host)(url, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(body) });
      S.flash.unshift({ kind, text: doneText(r || {}) });
      S.flash = S.flash.slice(0, 6);
      for (const k of ['choice', 'per', 'house', 'why']) delete S[k][id];
      ok = true;
    } catch (e) {
      if (e.status !== 401) S.msg[id] = e.message;
    }
    S.busy.delete(id);
    S.pages.clear();
    await load(rec.host).catch(() => {});
    paintAll();
    if (ok) for (const b of [...boxes]) if (b.host && b.host.onChange) b.host.onChange();
  }
  function decideCount(rec, id, k, decision) {
    const n = ((S.data && S.data.counts) || []).find((x) => x.id === id);
    if (!n) return null;
    const line = k ? waitingLines(n).find((l) => keyOf(l.materialId, l.variantId) === k) : null;
    if (k && !line) return null;
    const go = async () => {
      if (decision === 'reject' && !(await sure(t('wh.dec.rejectAsk'), t('wh.dec.rejectText')))) return;
      const body = line ? { lines: [{ materialId: line.materialId, variantId: line.variantId || '', decision }] } : { all: decision };
      await act(rec, id, 'counts', `/api/admin/warehouse/counts/${encodeURIComponent(id)}/decide`, body, (r) => t(`wh.dec.done.${countDone(r.note, line, decision)}`, { no: n.no }));
    };
    return go();
  }
  function decideGap(rec, id, split) {
    const n = ((S.data && S.data.gaps) || []).find((x) => x.id === id);
    if (!n) return null;
    let body;
    if (split) {
      const lines = splitLines(n.gap, S.house[id] || {}, qtyOf);
      if (!lines) { S.msg[id] = t('wh.dec.gap.splitBad'); paintAll(); return null; }
      body = { lines };
    } else body = { pays: S.choice[id] === 'waste' ? 'waste' : 'house' };
    const party = tr(n.partyName) || '';
    return act(rec, id, 'gaps', `/api/admin/warehouse/gaps/${encodeURIComponent(id)}`, body, (r) => {
      const d = (r.note && r.note.decision) || {};
      const house = Number(d.chargedCost) || 0;
      const waste = Number(d.wastedCost) || 0;
      if (house > 0 && waste > 0) return t('wh.dec.gap.doneSplit', { no: n.no, party, house: money(house), waste: money(waste) });
      if (waste > 0 || body.pays === 'waste') return t('wh.dec.gap.doneWaste', { no: n.no, money: money(waste) });
      return t('wh.dec.gap.doneHouse', { no: n.no, party, money: money(house) });
    });
  }
  /** Management changes a gap booked to the printer or workshop: the whole gap ours, or piece by piece. */
  function changeGap(rec, id, split) {
    const n = ((S.data && S.data.charged) || []).find((x) => x.id === id);
    if (!n) return null;
    let body;
    if (split) {
      const lines = splitLines(n.gap, S.house[id] || {}, qtyOf);
      if (!lines) { S.msg[id] = t('wh.dec.gap.splitBad'); paintAll(); return null; }
      body = { lines };
    } else body = { pays: 'waste' };
    const party = tr(n.partyName) || '';
    return act(rec, id, 'charged', `/api/admin/warehouse/gaps/${encodeURIComponent(id)}/change`, body, (r) => {
      const d = (r.note && r.note.decision) || {};
      const house = Number(d.chargedCost) || 0;
      const waste = Number(d.wastedCost) || 0;
      if (house > 0 && waste > 0) return t('wh.dec.gap.doneSplit', { no: n.no, party, house: money(house), waste: money(waste) });
      if (waste > 0 || body.pays === 'waste') return t('wh.dec.gap.doneWaste', { no: n.no, money: money(waste) });
      return t('wh.dec.gap.doneHouse', { no: n.no, party, money: money(house) });
    });
  }
  function decideTr(rec, id) {
    const n = ((S.data && S.data.transfers) || []).find((x) => x.id === id);
    if (!n) return null;
    return act(rec, id, 'transfers', `/api/admin/warehouse/transfers/${encodeURIComponent(id)}/decide`, {}, (r) => {
      const d = (r.note && r.note.decision) || {};
      return t('wh.dec.gap.doneWaste', { no: n.no, money: money(d.wastedCost != null ? d.wastedCost : trNums(n).cost) });
    });
  }
  async function decideWaste(rec, id, approve) {
    const n = ((S.data && S.data.waste) || []).find((x) => x.id === id);
    if (!n) return;
    if (!approve && !(await sure(t('wh.dec.w.rejectAsk'), t('wh.dec.w.rejectText')))) return;
    const why = String(S.why[id] || '').trim();
    await act(rec, id, 'waste', `/api/admin/warehouse/waste/${encodeURIComponent(id)}/decide`, { approve, ...(!approve && why ? { why } : {}) }, () => t(approve ? 'wh.dec.w.doneOk' : 'wh.dec.w.doneNo', { no: n.no }));
  }

  // ---------- Events (each box its own) ----------
  const recOf = (el) => [...boxes].find((b) => b.el === el) || null;
  function bind(el) {
    el.addEventListener('click', (e) => {
      const rec = recOf(el);
      if (!rec) return;
      const z = e.target.closest('[data-whd-zoom]');
      if (z) { z.setAttribute('aria-pressed', String(z.classList.toggle('big'))); return; }
      const b = e.target.closest('button[data-whd-id]');
      if (!b || b.disabled) return;
      const id = b.dataset.whdId;
      if (b.dataset.whdCnt) decideCount(rec, id, b.dataset.whdK || '', b.dataset.whdCnt);
      else if (b.dataset.whdGapCh) { S.choice[id] = b.dataset.whdGapCh; paintAll(); }
      else if (b.dataset.whdGapPer) { S.per[id] = b.dataset.whdGapPer === '1'; delete S.msg[id]; paintAll(); }
      else if (b.dataset.whdGapOk !== undefined) decideGap(rec, id, false);
      else if (b.dataset.whdGapSplit !== undefined) decideGap(rec, id, true);
      else if (b.dataset.whdChPer) { S.per[id] = b.dataset.whdChPer === '1'; if (!S.per[id]) delete S.house[id]; delete S.msg[id]; paintAll(); }
      else if (b.dataset.whdChOurs !== undefined) changeGap(rec, id, false);
      else if (b.dataset.whdChSplit !== undefined) changeGap(rec, id, true);
      else if (b.dataset.whdWasteOk) decideWaste(rec, id, b.dataset.whdWasteOk === '1');
      else if (b.dataset.whdTrOk !== undefined) decideTr(rec, id);
      else if (b.dataset.whdRetKeep) decideReturn(rec, id, b.dataset.whdRetKeep === '1');
    });
    el.addEventListener('input', (e) => {
      const key = e.target.dataset && e.target.dataset.whdKey;
      if (!key) return;
      // ("<what>|<note id>|<line key>": the line's key may hold a «|» of its own, as «white|M».)
      const [what, id, ...rest] = key.split('|');
      const k = rest.join('|');
      if (what === 'why') S.why[id] = e.target.value;
      if (what === 'house') {
        (S.house[id] ||= {})[k] = e.target.value;
        // (The rest of the line is our waste: shown as it is typed.)
        const n = [...((S.data && S.data.gaps) || []), ...((S.data && S.data.charged) || [])].find((x) => x.id === id);
        const gl = n && ((n.gap && n.gap.lines) || []).find((y) => keyOf(y.materialId, y.variantId) === k);
        const cell = [...el.querySelectorAll('[data-whd-waste]')].find((c) => c.dataset.whdWaste === k && c.closest(`[data-whd-gap="${CSS.escape(id)}"], [data-whd-charged="${CSS.escape(id)}"]`));
        if (gl && cell) {
          const lost = round3((Number(gl.spoiled) || 0) + (Number(gl.missing) || 0));
          const h = qtyOf(e.target.value === '' ? '0' : e.target.value, { min: 0 });
          cell.textContent = h === undefined || h > lost ? '—' : num(round3(lost - h));
        }
      }
    });
  }

  return {
    helpers,
    /**
     * Draws the warehouse's cards into `box` (from what is known at once; asked again when older than 5 seconds or
     * `force`). host: { api (the dashboard's), onChange () (a decision was made) }; opts: { where: 'approvals'|'count'|'tr',
     * kinds: ['counts', 'gaps', 'charged', 'transfers', 'waste', 'returns'], ids (only these notes' cards), head (false:
     * no «المخزن: …» head on «الموافقات», for its returns and its «للعلم بس» fold, #284) }.
     */
    async draw(box, host = {}, opts = {}) {
      if (!box) return;
      let rec = recOf(box);
      if (!rec) { rec = { el: box }; boxes.add(rec); bind(box); }
      rec.host = host;
      rec.opts = opts;
      paint(rec);
      if ((opts.force || !S.data || Date.now() - S.at > 5000) && !busyNow()) {
        await load(host);
        paintAll();
      }
    },
    fillPhotos,
    /** How many cards wait for Management (for «الموافقات»'s badge); null before they were read. */
    waiting() {
      if (!S.data) return null;
      return (S.data.counts || []).length + (S.data.gaps || []).length + (S.data.transfers || []).length + (S.data.waste || []).length + (S.data.returns || []).length;
    },
    /** Signed out: nothing kept. */
    reset() {
      Object.assign(S, { data: null, handovers: new Map(), pages: new Map(), at: 0, error: '', busy: new Set(), msg: {}, flash: [], choice: {}, per: {}, house: {}, why: {} });
      boxes.clear();
      for (const u of blobs.values()) try { URL.revokeObjectURL(u); } catch (e) { /* gone */ }
      blobs.clear();
    },
  };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseDecide;
