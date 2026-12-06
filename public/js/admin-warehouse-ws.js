/*
 * Admin → «المخزن» → «المطابع والورش»: our blanks at printers & workshops (picture wh-5 approved by Management on 3 Dec 2026,
 * #202; docs/warehouse/how-it-works.md §5 "Our blanks at printers & workshops", decisions W-42 to W-47 and W-61 to W-66).
 *
 *  - The list: what of ours is at each printer & workshop now (GET /api/admin/warehouse/workshops): per workshop its
 *    pieces, its open hand-overs (the one due first first; «متأخرة» / «ميعادها النهارده») and its gaps waiting for
 *    Management; then the latest slips (WS and WR). A row opens its hand-over.
 *  - A hand-over open (the picture): its slip «إيصال تسليم لورشة» (print it: kit.print; send it on WhatsApp:
 *    kit.whatsapp, to the workshop's number when the dashboard knows it; «الغي التسليم ده» for one made by mistake,
 *    before anything came back) beside «استلام من ورشة» (each line good / spoiled / missing / unused, the gap in pieces
 *    and, for whoever sees prices, about what it is worth; photos of the spoiled pieces; «سجّل الاستلام» → WR-…). A gap
 *    waits for Management in «الموافقات» (the decision card is there, js/admin-warehouse-decide.js): said here, with
 *    the way there for Management.
 *  - A new slip WS-… (GET /handover/plan for an order's item, POST /handovers): opened from the job's «إرسال للمطبعة/الورشة» panel
 *    (admin.js) through AdminWarehouseWs.handover({ itemId, partyId }): the lines the item still takes from our shelf,
 *    the workshop, the day due back, «سلّم»; then the slip as above.
 *
 * Who: anyone with «المخزن» sees it; handing over, receiving back and cancelling need «يسلّم للمطابع والورش ويستلم منها»
 * (wh.workshop; the server checks again). Quantities need wh.qty, money wh.prices (the server leaves them out).
 * Registers into js/admin-warehouse.js; the pure helpers at the top need no page (test/wh-ui-ws.test.js).
 */
window.AdminWarehouseWs = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  /** What a workshop gives back of each line (src/wh-house.js BACK_KINDS). */
  const KINDS = ['good', 'spoiled', 'missing', 'unused'];
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** A line's key: its stock item and its size × colour. */
  const keyOf = (materialId, variantId) => `${materialId || ''}\u0000${variantId || ''}`;
  /**
   * A return's row: its line, and its job on a slip for several (picture ni-w1b: the same piece can be on it for two
   * orders, each its own row).
   */
  const rowKey = (l) => `${keyOf(l.materialId, l.variantId)}${l.itemId ? `\u0000${l.itemId}` : ''}`;
  const blank = (v) => v == null || String(v).trim() === '';
  /**
   * A printer & workshop's party id («h-…», the place its pieces are at) from what the caller knows: the party id
   * itself, or the printing house's id (the job's send panel).
   */
  function partyIdOf(id, parties = []) {
    const s = String(id || '');
    if (!s) return '';
    const houses = (parties || []).filter((p) => p && p.kind === 'house');
    if (houses.some((p) => p.id === s)) return s;
    if (houses.some((p) => p.id === `h-${s}`)) return `h-${s}`;
    return s.startsWith('h-') ? s : `h-${s}`;
  }
  /** When an open hand-over is due back: 'over' (its day passed), 'today', 'on' (later), 'none' (no day). */
  function dueState(ho, today) {
    if (!ho || !ho.due) return 'none';
    if (ho.overdue || (today && ho.due < today)) return 'over';
    if (ho.dueToday || ho.due === today) return 'today';
    return 'on';
  }
  /** The lines of a hand-over still at the workshop (all of them when the quantities are hidden). */
  const linesOut = (ho) => ((ho && ho.lines) || []).filter((l) => l.left == null || Number(l.left) > 1e-9);
  /**
   * What was typed on a return so far: { sent, out, good, spoiled, missing, unused, gap, bad } (`typed`: { [key]: {
   * good, spoiled, … } as typed }; `qtyOf`: the kit's, any digits).
   */
  function backTotals(lines, typed, qtyOf) {
    const t = { sent: 0, out: 0, good: 0, spoiled: 0, missing: 0, unused: 0, gap: 0, bad: false };
    for (const l of lines || []) {
      t.sent += Number(l.qty) || 0;
      t.out += l.left != null ? Number(l.left) || 0 : Number(l.qty) || 0;
      const row = (typed || {})[rowKey(l)] || {};
      for (const k of KINDS) {
        if (blank(row[k])) continue;
        const v = qtyOf(row[k], { min: 0 });
        if (v === undefined) t.bad = true;
        else t[k] += v;
      }
    }
    for (const k of ['sent', 'out', ...KINDS]) t[k] = round3(t[k]);
    t.gap = round3(t.spoiled + t.missing);
    return t;
  }
  /**
   * A return as it is sent: { lines: [{ materialId, variantId, good, spoiled, missing, unused }] } (lines with nothing
   * typed left out: they stay at the workshop), or { error: 'badQty' | 'needLine' | 'tooMany', line, left }.
   */
  function cleanBack(lines, typed, qtyOf) {
    const out = [];
    for (const l of lines || []) {
      const row = (typed || {})[rowKey(l)] || {};
      const x = { ...(l.itemId ? { itemId: l.itemId } : {}), materialId: l.materialId, variantId: l.variantId || '' };
      let n = 0;
      for (const k of KINDS) {
        const v = blank(row[k]) ? 0 : qtyOf(row[k], { min: 0 });
        if (v === undefined) return { error: 'badQty', line: l };
        x[k] = v;
        n += v;
      }
      if (l.left != null && n > Number(l.left) + 1e-9) return { error: 'tooMany', line: l, left: Number(l.left) };
      if (n > 1e-9) out.push(x);
    }
    return out.length ? { lines: out } : { error: 'needLine' };
  }
  /**
   * A slip's lines as they are sent: [{ materialId, variantId, qty }] (`lines`: the suggested ones and those added, each
   * with its suggested `qty`; `typed`: { [key]: what was typed }), or { error: 'badQty' | 'needLine' }.
   */
  function cleanSlip(lines, typed, qtyOf) {
    const out = [];
    for (const l of lines || []) {
      const k = keyOf(l.materialId, l.variantId);
      const raw = typed && typed[k] !== undefined ? typed[k] : l.qty;
      if (blank(raw)) continue;
      const v = qtyOf(raw, { min: 0 });
      if (v === undefined) return { error: 'badQty', line: l };
      if (v > 1e-9) out.push({ materialId: l.materialId, variantId: l.variantId || '', qty: v });
    }
    return out.length ? { lines: out } : { error: 'needLine' };
  }
  /**
   * About what a gap is worth: each spoiled or missing piece at what the workshop's pieces of that line are worth on
   * average (`placeLines`: GET /workshops places[].lines, with `value` for whoever sees prices). null when unknown.
   */
  function gapValue(lines, placeLines) {
    let total = 0;
    let any = false;
    for (const l of lines || []) {
      const lost = (Number(l.spoiled) || 0) + (Number(l.missing) || 0);
      if (!(lost > 1e-9)) continue;
      const p = (placeLines || []).find((x) => x.materialId === l.materialId && (x.variantId || '') === (l.variantId || ''));
      if (!p || p.value == null || !(Number(p.qty) > 1e-9)) return null;
      total += lost * (Number(p.value) / Number(p.qty));
      any = true;
    }
    return any ? Math.round(total * 100) / 100 : null;
  }
  /** Which word a number of pieces takes: 1 «قطعة واحدة», 2 «قطعتين», 3–10 «قطع», else «قطعة». */
  function piecesKey(n) {
    const v = Number(n);
    if (v === 1) return 'one';
    if (v === 2) return 'two';
    if (Number.isInteger(v) && v >= 3 && v <= 10) return 'few';
    return 'many';
  }
  /**
   * The workshops on the list: [{ partyId, partyName, out: [hand-overs], gaps: [returns waiting], pieces, value, lines }],
   * those with a hand-over out first (the one due first first, as the server sends them), then the others holding ours.
   */
  function groups(out, places, gaps) {
    const by = new Map();
    const g = (pid, name) => {
      if (!by.has(pid)) by.set(pid, { partyId: pid, partyName: name || null, out: [], gaps: [], pieces: null, value: null, lines: [] });
      const x = by.get(pid);
      if (!x.partyName && name) x.partyName = name;
      return x;
    };
    for (const ho of out || []) g(ho.partyId, ho.partyName).out.push(ho);
    for (const p of places || []) Object.assign(g(p.partyId, p.partyName), { pieces: p.pieces == null ? null : p.pieces, value: p.value == null ? null : p.value, lines: p.lines || [] });
    for (const n of gaps || []) g(n.partyId, n.partyName).gaps.push(n);
    return [...by.values()];
  }
  /** The slip as a WhatsApp message (its words given in the page's language). */
  function slipText({ head, stamp, to, job, lines = [], total = '', due = '', by = '' }) {
    return [head, stamp, to, job, ...lines.map((l) => `- ${l.name}${l.code ? ` (${l.code})` : ''}${l.qty !== '' && l.qty != null ? `: ${l.qty}` : ''}`), total, due, by].filter(Boolean).join('\n');
  }
  /**
   * Card 5 (#287): «كله رجع سليم»: «سليم» of every line still out holds what is still out of it (`left`, else what was
   * handed over), in the page's digits (`digits`); the other boxes as typed. Returns the new typed rows.
   */
  function allOk(lines, typed, digits = String) {
    const out = { ...(typed || {}) };
    for (const l of lines || []) {
      const v = l.left != null ? Number(l.left) : Number(l.qty);
      if (!(v > 1e-9)) continue;
      out[rowKey(l)] = { ...(out[rowKey(l)] || {}), good: digits(round3(v)) };
    }
    return out;
  }
  /** Whose a slip's row is: its own job on a slip for several, else the slip's. */
  const ownerOf = (ho, l) => (l && l.itemId ? { itemId: l.itemId, jobId: l.jobId || null } : { itemId: ho.itemId, jobId: ho.jobId || null });
  /**
   * Card 25 (#288, c06b): what saving the return as typed does to each job the server says it can send on (`ho.goes`:
   * [{ itemId, jobId?, orderNo, moreOut }]): [{ kind: 'check' | 'wait', orderNo }], one per order and kind: 'check' when
   * nothing of that job's blanks would still be out (on this slip, or another at the same place: `moreOut`), 'wait' when
   * some of it was typed and some would still be out. Nothing for a job none of whose lines was typed.
   */
  function goesSaid(ho, typed, qtyOf) {
    const out = [];
    for (const g of (ho && ho.goes) || []) {
      const rows = linesOut(ho).filter((l) => { const o = ownerOf(ho, l); return o.itemId === g.itemId && (o.jobId || null) === (g.jobId || null); });
      let any = false;
      let full = rows.length > 0;
      for (const l of rows) {
        const row = (typed || {})[rowKey(l)] || {};
        const n = KINDS.reduce((x, k) => { const v = blank(row[k]) ? 0 : qtyOf(row[k], { min: 0 }); return x + (v === undefined ? 0 : v); }, 0);
        if (n > 1e-9) any = true;
        if (l.left == null || n < Number(l.left) - 1e-9) full = false;
      }
      if (!any) continue;
      const kind = full && !g.moreOut ? 'check' : 'wait';
      if (!out.some((x) => x.kind === kind && x.orderNo === g.orderNo)) out.push({ kind, orderNo: g.orderNo });
    }
    return out;
  }
  const helpers = { KINDS, keyOf, rowKey, partyIdOf, dueState, linesOut, backTotals, cleanBack, cleanSlip, gapValue, piecesKey, groups, slipText, allOk, goesSaid };

  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers, handover() {} };

  // ==================== The page ====================
  /** The workshops' WhatsApp numbers, from the printers & workshops list (for whoever may open it). */
  let PHONES = null;
  /** The product of a slip made on this page (the slip's «الشغل»). */
  const NAMES = new Map();
  /** Photos picked and not sent yet: their object URLs, let go of later. */
  const URLS = new Set();
  const W = () => window.AdminWarehouse.kit();

  // ---------- Small pieces ----------
  const sepOf = (kit) => (kit.ar() ? '، ' : ' · ');
  /** A name kept in its own direction inside a sentence of the other language (an Arabic workshop on an English page). */
  const iso = (v) => (v ? `\u2068${v}\u2069` : '');
  /** Parts said one after the other (each name in them kept apart with iso). */
  const joinSaid = (kit, parts) => parts.filter(Boolean).join(sepOf(kit));
  const houseName = (kit, n) => kit.tr(n && n.partyName) || kit.partyName(n && n.partyId) || kit.placeName(n && n.partyId) || '';
  const pieces = (kit, n) => kit.t(`wh.ws.pc.${piecesKey(n)}`, { n: kit.num(n) });
  const sum = (lines, k) => round3((lines || []).reduce((n, l) => n + (Number(l[k]) || 0), 0));
  const backCount = (l) => KINDS.reduce((n, k) => n + (Number(l[k]) || 0), 0);
  /** A line's name: the colour and size alone when every line is of the same stock item («أبيض M»). */
  function nameOf(kit, l, short = false) {
    const m = kit.itemOf(l.materialId);
    if (short && m && l.variantId) {
      const part = kit.linePart(kit.lineOf(m, l.variantId));
      if (part) return part;
    }
    return kit.lineName(l.materialId, l.variantId) || kit.tr(l.name) || '—';
  }
  /** Every line of the same stock item, each with its colour or size: named by those alone. */
  const oneItem = (kit, lines) => (lines || []).length > 0 && new Set(lines.map((l) => l.materialId)).size === 1
    && lines.every((l) => l.variantId && kit.linePart(kit.lineOf(kit.itemOf(l.materialId), l.variantId)));
  const codeOf = (kit, l) => l.code || (kit.lineOf(kit.itemOf(l.materialId), l.variantId) || {}).code || '';
  /** #216: the keypad: whole numbers for an item counted in pieces (the server refuses fractions), a decimal point for metres, litres… */
  const keypad = (kit, l) => { const u = l.unit || (kit.itemOf(l.materialId) || {}).unit; return !u || u === 'piece' ? 'numeric' : 'decimal'; };
  /** A note's lines in a few words: «أبيض M ×١٠، L ×١٠». */
  function linesText(kit, n, max = 2) {
    const short = oneItem(kit, n.lines);
    const list = (n.lines || []).map((l) => {
      const q = n.type === 'back' ? backCount(l) : n.status === 'out' && l.left != null ? l.left : l.qty;
      return `${iso(nameOf(kit, l, short))}${kit.seesQty() && q != null ? ` ×${kit.num(q)}` : ''}`;
    });
    const sep = kit.ar() ? '، ' : ', ';
    const head = short && list.length && kit.itemOf(n.lines[0].materialId) ? `${iso(kit.itemOf(n.lines[0].materialId).name)} ` : '';
    return `${head}${list.length > max ? `${list.slice(0, max).join(sep)}${sep}${kit.t('wh.andMore', { n: kit.num(list.length - max) })}` : list.join(sep)}`.trim();
  }
  /** «الاتنين، ١٤ ديسمبر ٢٠٢٦، ٣:٣٠ م» / "Monday, 14 Dec 2026 · 15:30" (Cairo's). */
  function stamp(kit, at) {
    const d = new Date(at || Date.now());
    if (Number.isNaN(d.getTime())) return '';
    const loc = kit.ar() ? 'ar-EG' : 'en-GB';
    const day = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: kit.ar() ? 'long' : 'short', year: 'numeric', timeZone: 'Africa/Cairo' });
    const time = d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
    return `${day}${sepOf(kit)}${time}`;
  }
  function dueTag(kit, ho) {
    const s = dueState(ho, kit.todayOf());
    if (s === 'over') return kit.tag(kit.t('wh.ws.due.over', { day: kit.day(ho.due) }), 'red');
    if (s === 'today') return kit.tag(kit.t('wh.ws.due.today'), 'amber');
    if (s === 'on') return kit.tag(kit.t('wh.ws.due.on', { day: kit.day(ho.due) }), 'blue');
    return kit.tag(kit.t('wh.ws.due.none'));
  }
  function statusTag(kit, ho) {
    if (ho.status === 'cancelled') return kit.tag(kit.t('wh.ws.st.cancelled'), 'red');
    // (Stage 2, proposals 4 and 15: made with a send, waiting for the place's «سلّم».)
    if (ho.status === 'pending') return kit.tag(kit.t('wh.ws.st.pending'), 'amber');
    if (ho.status === 'back') return kit.tag(kit.t('wh.ws.st.back'), 'green');
    // (Proposal 7: a slip made after the fact for a job done with no slip; nothing is out on it.)
    if (ho.afterUse) return kit.tag(kit.t('wh.ws.st.after'), 'green');
    return dueTag(kit, ho);
  }
  /** A gap the printer or workshop pays by default (picture ni-w4a) that Management hasn't changed. */
  const chargedByDefault = (n) => Boolean(n && n.decision && n.decision.byDefault && !(n.decision.changes || []).length);
  function backTag(kit, n) {
    if (n.status === 'waiting') return kit.tag(kit.t('wh.ws.st.waiting'), 'amber');
    if (chargedByDefault(n)) return kit.tag(kit.t('wh.ws.st.charged'), 'green');
    if (n.decision) return kit.tag(kit.t('wh.ws.st.decided'), 'green');
    return kit.tag(kit.t('wh.ws.st.done'), 'green');
  }
  const errRule = (kit, msg) => (msg ? `<div class="rule bad ws-err" role="alert"><span aria-hidden="true">⚠</span><span>${kit.esc(msg)}</span></div>` : '');
  const findHo = (d, id) => (id ? ((d && d.out) || []).find((x) => x.id === id) || ((d && d.pending) || []).find((x) => x.id === id) || ((d && d.notes) || []).find((x) => x.type === 'handover' && x.id === id) || null : null);
  const backsOf = (d, ho) => ((d && d.notes) || []).filter((n) => n.type === 'back' && n.handoverId === ho.id);
  const placeOf = (d, pid) => ((d && d.places) || []).find((p) => p.partyId === pid) || null;
  const phoneOf = (kit, pid) => {
    const p = ((kit.home() && kit.home().parties) || []).find((x) => x.id === pid);
    return (p && (p.whatsapp || p.phone)) || (PHONES && PHONES.get(pid)) || '';
  };
  const backBtn = (kit) => `<div class="wacts ws-top"><button type="button" class="btn btn-sm" data-ws-list>${kit.ar() ? '→' : '←'} ${kit.esc(kit.t('wh.ws.all'))}</button></div>`;

  // ---------- Loading ----------
  async function loadPlan(kit, s) {
    try {
      const q = `itemId=${encodeURIComponent(s.itemId)}${s.jobId ? `&jobId=${encodeURIComponent(s.jobId)}` : ''}`;
      // (Phase 2, stage 3: the shelf of the place it goes out from, the one shown.)
      const p = await kit.api(kit.withPlace(`/api/admin/warehouse/handover/plan?${q}`));
      s.plan = p;
      const parties = (kit.home() && kit.home().parties) || [];
      const planParty = p.houseId ? partyIdOf(p.houseId, parties) : '';
      if (!s.partyId && planParty) s.partyId = planParty;
      if (!s.due && p.due && (!planParty || s.partyId === planParty)) s.due = p.due;
    } catch (e) {
      s.planErr = (e && e.message) || String(e);
    }
  }
  async function loadPhones(kit) {
    try {
      const r = await kit.api('/api/admin/houses');
      PHONES = new Map(((r && r.houses) || []).map((h) => [`h-${h.id}`, h.whatsapp || h.phone || '']));
    } catch (e) { PHONES = new Map(); }
  }
  async function load(kit) {
    const st = kit.state('ws');
    const s = st.slip;
    const [d] = await Promise.all([
      kit.api(kit.withPlace('/api/admin/warehouse/workshops')),
      s && !s.plan && !s.planErr ? loadPlan(kit, s) : null,
      (st.open || s) && PHONES === null && kit.can('houses.view') ? loadPhones(kit) : null,
    ]);
    return d;
  }

  // ---------- The list: ours at each printer & workshop ----------
  function hoRowHtml(kit, ho) {
    const { esc, t } = kit;
    const st = dueState(ho, kit.todayOf());
    const icon = kit.ico(st === 'over' ? '⏰' : '🏭', st === 'over' ? 'red' : st === 'today' ? 'amber' : 'violet');
    const title = `${kit.noteNo(ho.no)}${ho.orderNo ? ` ${kit.code(ho.orderNo)}` : ''} ${dueTag(kit, ho)}`;
    const sub = joinSaid(kit, [linesText(kit, ho, 3), t('wh.ws.handedOn', { day: kit.day(ho.date) }), iso(kit.who(ho.by))]);
    // (Card 5: «استلم منهم» opens the form with the slip folded; «الإيصال», the slip itself.)
    const side = `<div class="wacts">${kit.has('wh.workshop') ? kit.btn(t('wh.todo.wsDueGo'), `data-ws-open="${esc(ho.id)}" data-ws-fold-to="0"`, 'btn-dark') : ''}${kit.btn(t('wh.ws.slipBtn'), `data-ws-open="${esc(ho.id)}" data-ws-fold-to="1"`)}</div>`;
    return kit.row(icon, title, esc(sub), side, `data-ws-open="${esc(ho.id)}" data-ws-ho="${esc(ho.no)}"`);
  }
  function gapRowHtml(kit, n) {
    const { esc, t } = kit;
    const p = n.gap && n.gap.pieces != null ? n.gap.pieces : null;
    const title = esc(p != null ? t('wh.ws.gapRow', { no: n.no, pieces: pieces(kit, p) }) : t('wh.ws.gapRowNoQty', { no: n.no }));
    const sub = joinSaid(kit, [n.handoverNo || '', n.orderNo || '', kit.seesPrices() && n.gap && n.gap.cost != null ? kit.money(n.gap.cost) : '']);
    const side = kit.owner() ? `<div class="wacts"><button type="button" class="btn btn-sm" data-wh-approvals>${esc(t('wh.todo.approvalsGo'))}</button></div>` : '';
    return kit.row(kit.ico('⚑', 'amber'), title, esc(sub), side, `data-ws-open="${esc(n.handoverId || '')}"`);
  }
  function groupHtml(kit, g) {
    const { esc, t } = kit;
    const name = kit.tr(g.partyName) || kit.partyName(g.partyId) || kit.placeName(g.partyId) || g.partyId;
    const qty = kit.seesQty() && g.pieces != null ? `<div class="q"><b>${kit.num(g.pieces)}</b><small>${esc(t('wh.pieces'))}${kit.seesPrices() && g.value != null ? `${sepOf(kit)}${esc(kit.money(g.value))}` : ''}</small></div>` : '';
    const rows = [...g.out.map((ho) => hoRowHtml(kit, ho)), ...g.gaps.map((n) => gapRowHtml(kit, n))];
    const held = !rows.length && g.lines.length ? `<p class="muted small ws-held">${esc(g.lines.map((l) => `${iso(nameOf(kit, l))}${kit.seesQty() && l.qty != null ? ` ×${kit.num(l.qty)}` : ''}`).join(kit.ar() ? '، ' : ', '))}</p>` : '';
    return `<div class="ws-group" data-ws-group="${esc(g.partyId)}"><div class="whead"><h3>🏭 ${esc(name)}</h3>${qty}</div>${rows.length ? `<div class="wrows">${rows.join('')}</div>` : held}</div>`;
  }
  /**
   * #221: a note's number and its tags as one piece: in a phone's stacked table each would be its own flex item, the
   * number squeezed («WR-» over «0001») and the tags run past the card. Together they wrap, the number whole.
   */
  const noteCell = (kit, no, tags) => `<span class="ws-noteid">${kit.noteNo(no)}${tags ? ` ${tags}` : ''}</span>`;
  function notesHtml(kit, d) {
    const { esc, t } = kit;
    const list = ((d && d.notes) || []).slice(0, 12);
    if (!list.length) return kit.empty(t('wh.ws.noNotes'));
    const rows = list.map((n) => {
      // (#282 F16: a slip still waiting for «سلّم» moved nothing yet: no «−», and it says it waits.)
      const q = n.type === 'back' ? `+${kit.num(sum(n.lines.map((l) => ({ q: backCount(l) })), 'q'))}` : n.status === 'pending' ? '—' : `−${kit.num(sum(n.lines, 'qty'))}`;
      const tags = `${kit.noteTag(n.type)}${n.status === 'cancelled' ? ` ${kit.tag(t('wh.ws.st.cancelled'), 'red')}` : ''}${n.type === 'handover' && n.status === 'pending' ? ` ${kit.tag(t('wh.ws.st.pending'), 'amber')}` : ''}${n.type === 'back' && n.status === 'waiting' ? ` ${kit.tag(t('wh.ws.st.waiting'), 'amber')}` : ''}${n.type === 'back' && chargedByDefault(n) ? ` ${kit.tag(t('wh.ws.st.charged'), 'green')}` : ''}${n.type === 'handover' && n.afterUse ? ` ${kit.tag(t('wh.ws.st.after'), 'green')}` : ''}`;
      return {
        cls: 'ws-click',
        attrs: `data-ws-open="${esc(n.type === 'handover' ? n.id : n.handoverId || '')}"`,
        cells: [noteCell(kit, n.no, tags), esc(joinSaid(kit, [iso(houseName(kit, n)), n.orderNo || '', linesText(kit, n)])), esc(kit.who(n.by)), esc(kit.when(n.at)), kit.seesQty() ? `<span class="n">${esc(q)}</span>` : ''],
      };
    });
    return kit.table([[t('wh.col.note')], [t('wh.col.what')], [t('wh.col.by')], [t('wh.col.when')], [kit.seesQty() ? t('wh.col.qty') : '', 'n']], rows);
  }
  /** A slip row's tag (stage 3, proposal 13): «اتخصص» for pieces set aside for its order, «فاضيين» for a cancelled one's. */
  const rowTag = (kit, l) => (l.asideIn ? ` ${kit.tag(kit.t('wh.ws.tagAside'), 'green')}` : l.free ? ` ${kit.tag(kit.t('wh.ws.tagFree'), 'amber')}` : '');
  /** Who hands a waiting slip over: «مستني محمود حسن يسلّمهم», or the transfer it waits for; or that it can only be cancelled. */
  function waitSaid(kit, ho) {
    const at = kit.tr(kit.placeName(ho.placeId || 'main')) || '';
    if (ho.stale) return kit.t('wh.ws.stale');
    const names = (ho.keepers || []).map((x) => iso(kit.who(x) || x));
    const who = names.length ? names.join(kit.ar() ? ' أو ' : ' or ') : kit.t('wh.ws.keeperOf', { place: iso(at) });
    return ho.waits === 'stock' ? kit.t('wh.ws.waitsStock', { place: iso(at), who }) : kit.t('wh.ws.waitsFor', { who });
  }
  /** A slip waiting for «سلّم» (picture 1b's «WS-0025 · مستني كريم عادل يسلّمه»): «سلّم» for whoever may. */
  function pendingRowHtml(kit, ho) {
    const { esc, t } = kit;
    const at = kit.tr(kit.placeName(ho.placeId || 'main')) || '';
    const title = `${kit.noteNo(ho.no)}${ho.orderNo ? ` ${kit.code(ho.orderNo)}` : ''} ${kit.tag(`📍 ${at}`)}`;
    const sub = joinSaid(kit, [houseName(kit, ho), linesText(kit, ho, 3), waitSaid(kit, ho)]);
    const go = ho.canHand && !ho.stale ? kit.btn(t('wh.ws.hand'), `data-ws-hand="${esc(ho.id)}"`, 'btn-dark') : '';
    return kit.row(kit.ico('⏳', ho.stale ? 'red' : 'amber'), title, esc(sub), `<div class="wacts">${go}${kit.btn(t('wh.ws.slipBtn'), `data-ws-open="${esc(ho.id)}"`)}</div>`, `data-ws-pending="${esc(ho.no)}"`);
  }
  function listView(kit, d) {
    const { esc, t } = kit;
    const gs = groups(d.out, d.places, d.gaps);
    const waiting = (d.pending || []).length ? `<div class="wcard ws-pending"><div class="whead"><h2>${esc(t('wh.ws.pendingH'))}</h2><span class="muted small">${esc(t('wh.ws.pendingSub'))}</span></div><div class="wrows">${d.pending.map((ho) => pendingRowHtml(kit, ho)).join('')}</div></div>` : '';
    return `${waiting}<div class="wcard ws-list"><div class="whead"><h2>${esc(t('wh.home.atWorkshops'))}</h2><span class="muted small">${esc(t('wh.home.stillOurs'))}</span></div>
        ${gs.length ? gs.map((g) => groupHtml(kit, g)).join('') : kit.empty(t('wh.home.noneOut'))}
        <p class="muted small ws-how">${esc(t('wh.ws.howTo'))}</p></div>
      <div class="wcard"><div class="whead"><h2>${esc(t('wh.ws.latest'))}</h2><span class="muted small">${esc(t('wh.ws.latestSub'))}</span></div>${notesHtml(kit, d)}</div>`;
  }

  // ---------- The slip (WS): on paper, printed, on WhatsApp ----------
  /** The slip's «الشغل» (the product, when known) or «الطلب». */
  function jobOf(kit, ho, productName) {
    // (One slip for several orders, picture ni-w1b: «الطلبات: POD-1409، POD-1412»; each line says its own.)
    if (ho.jobs && ho.jobs.length > 1) return { label: kit.t('wh.ws.orders'), said: [...new Set(ho.jobs.map((j) => j.orderNo))].join(sepOf(kit)) };
    const name = kit.tr(productName || ho.productName || NAMES.get(ho.id));
    return name ? { label: kit.t('wh.ws.job'), said: `${name}${ho.orderNo ? `${sepOf(kit)}${ho.orderNo}` : ''}` } : { label: kit.t('wh.col.order'), said: ho.orderNo || '' };
  }
  function paperHtml(kit, ho) {
    const { esc, t } = kit;
    const q = kit.seesQty();
    // (One slip for several orders, picture ni-w1b: an order column first.)
    const many = Boolean(ho.jobs && ho.jobs.length > 1);
    const rows = (ho.lines || []).map((l) => ({ cells: [...(many ? [kit.code(l.orderNo || '')] : []), esc(nameOf(kit, l)), kit.code(codeOf(kit, l)), q && l.qty != null ? kit.num(l.qty) : '—'] }));
    const job = jobOf(kit, ho);
    return `<div class="paper">
        <div class="ph"><div><b>${esc(t('wh.ws.paperTitle'))}</b><span class="muted small">${kit.noteNo(ho.no)}${esc(sepOf(kit))}${esc(stamp(kit, ho.at))}</span></div><span class="logo">${esc(t('wh.ws.logo'))}</span></div>
        <p class="ws-to"><b>${esc(t('wh.ws.to'))}:</b> <bdi>${esc(houseName(kit, ho))}</bdi>${job.said ? `${esc(sepOf(kit))}<b>${esc(job.label)}:</b> <bdi>${esc(job.said)}</bdi>` : ''}</p>
        ${kit.table([...(many ? [[t('wh.col.order')]] : []), [t('wh.col.item')], [t('wh.col.code')], [t('wh.ws.col.qty'), 'n']], rows, [esc(t('wh.ws.total')), ...(many ? [''] : []), '', q ? kit.num(sum(ho.lines, 'qty')) : '—'], '')}
        ${ho.note ? `<p class="small ws-pnote"><b>${esc(t('wh.ws.note'))}:</b> ${esc(ho.note)}</p>` : ''}
        <p class="small muted ws-due">${esc(ho.due ? t('wh.ws.dueLine', { day: kit.longDay(ho.due) }) : t('wh.ws.noDueLine'))}</p>
        <div class="sig"><div class="signed">${esc(kit.who(ho.by))}</div><div>${esc(t('wh.ws.signature'))}</div></div>
        <p class="small muted ws-by">${esc(ho.status === 'pending' ? t('wh.ws.askedBy', { name: kit.who(ho.by) }) : `${t('wh.ws.handedBy', { name: kit.who(ho.by) })}${ho.asked && ho.asked.by ? ` ${t('wh.ws.askedBy', { name: kit.who(ho.asked.by) })}` : ''}`)}</p>
      </div>`;
  }
  function slipCard(kit, st, ho) {
    const { esc, t } = kit;
    const acts = `<div class="wacts">${kit.btn(`🖨️ ${t('wh.ws.print')}`, 'data-ws-print')}${kit.btn(`💬 ${t('wh.ws.whatsapp')}`, 'data-ws-wa', 'btn-whatsapp')}</div>`;
    // (Stage 3, proposal 13: a slip holding pieces set aside for another order comes back, never cancelled.)
    const canCancel = (ho.status === 'out' || ho.status === 'pending') && !(ho.backs || []).length && !(ho.lines || []).some((l) => l.asideIn || l.asideOut) && kit.has('wh.workshop');
    const wait = ho.status === 'pending' ? kit.rule('⏳', `${esc(waitSaid(kit, ho))}${ho.canHand && !ho.stale ? ` ${kit.btn(t('wh.ws.hand'), `data-ws-hand="${esc(ho.id)}"`, 'btn-dark')}` : ''}`, ho.stale ? 'bad' : 'warn') : '';
    return `<div class="wcard ws-slip" data-ws-slip="${esc(ho.no)}">
        <div class="whead"><h2>${esc(t('wh.ws.slip'))}<small>${statusTag(kit, ho)}</small></h2>${acts}</div>
        ${ho.status === 'cancelled' ? kit.rule('↩', esc(t('wh.ws.wasCancelled')), 'bad') : ''}
        ${wait}
        ${paperHtml(kit, ho)}
        ${st.errAt === 'slip' ? errRule(kit, st.err) : ''}
        ${canCancel ? `<div class="wacts ws-cancel">${kit.btn(`✕ ${t('wh.ws.cancel')}`, 'data-ws-cancel', 'no-btn')}</div>` : ''}
      </div>`;
  }
  const PRINT_CSS = '.whm .paper{border:0;box-shadow:none;max-width:none;padding:0}.whm .ws-to{margin:0 0 8px}.whm .ws-due{margin:10px 0 0}.whm .ws-by{margin:6px 0 0}';
  function printSlip(kit, d) {
    const ho = findHo(d, kit.state('ws').open);
    if (!ho) return;
    kit.print(paperHtml(kit, ho), { title: ho.no, css: PRINT_CSS });
  }
  /** Prints a slip as the server gave it (the one made with the send, js/admin-warehouse-send.js). */
  function printNote(ho) {
    const kit = W();
    if (kit && ho) kit.print(paperHtml(kit, ho), { title: ho.no, css: PRINT_CSS });
  }
  function sendWhatsapp(kit, d) {
    const { t } = kit;
    const ho = findHo(d, kit.state('ws').open);
    if (!ho) return;
    const q = kit.seesQty();
    const job = jobOf(kit, ho);
    const text = slipText({
      head: `*${t('wh.ws.paperTitle')}* ${ho.no}`,
      stamp: stamp(kit, ho.at),
      to: `${t('wh.ws.to')}: ${houseName(kit, ho)}`,
      job: job.said ? `${job.label}: ${job.said}` : '',
      lines: (ho.lines || []).map((l) => ({ name: `${ho.jobs && l.orderNo ? `${l.orderNo} · ` : ''}${nameOf(kit, l)}`, code: codeOf(kit, l), qty: q && l.qty != null ? kit.num(l.qty) : '' })),
      total: q ? `${t('wh.ws.total')}: ${kit.num(sum(ho.lines, 'qty'))}` : '',
      due: ho.due ? t('wh.ws.dueLine', { day: kit.longDay(ho.due) }) : t('wh.ws.noDueLine'),
      by: t('wh.ws.handedBy', { name: kit.who(ho.by) }),
    });
    kit.whatsapp(text, phoneOf(kit, ho.partyId));
  }

  // ---------- A new slip ----------
  /** The slip's lines: those suggested for the item (GET /handover/plan) and those added (the scan sheet). */
  function slipLines(kit, s) {
    const out = ((s.plan && s.plan.lines) || []).map((l) => ({ ...l, added: false }));
    for (const x of s.extra || []) if (!out.some((l) => l.materialId === x.materialId && l.variantId === x.variantId)) out.push({ ...x, added: true, qty: '' });
    return out.map((l) => ({ ...l, shelf: l.shelf != null ? l.shelf : (kit.lineOf(kit.itemOf(l.materialId), l.variantId) || {}).shelf }));
  }
  const typedSlip = (s, l) => (s.typed && s.typed[keyOf(l.materialId, l.variantId)] !== undefined ? s.typed[keyOf(l.materialId, l.variantId)] : l.qty == null ? '' : String(l.qty));
  function slipForm(kit, st) {
    const { esc, t } = kit;
    const s = st.slip;
    const p = s.plan;
    const head = p ? `<small>${esc(t('wh.ws.forPiece', { product: iso(kit.tr(p.productName)), order: p.orderNo || '' }))}</small>` : '';
    if (!p && !s.planErr) return `<div class="wcard ws-new"><div class="whead"><h2>${esc(t('wh.ws.newTitle'))}</h2></div><p class="muted">${esc(t('wh.loading'))}</p></div>`;
    if (!p) return `<div class="wcard ws-new"><div class="whead"><h2>${esc(t('wh.ws.newTitle'))}</h2></div>${errRule(kit, s.planErr)}</div>`;
    const houses = ((kit.home() && kit.home().parties) || []).filter((x) => x.kind === 'house');
    const sel = `<select id="ws-house" class="ws-in ws-sel" data-ws-house><option value="">${esc(t('wh.ws.pickHouse'))}</option>${houses.map((h) => `<option value="${esc(h.id)}"${h.id === s.partyId ? ' selected' : ''}>${esc(kit.tr(h.name))}</option>`).join('')}</select>`;
    const lines = slipLines(kit, s);
    const q = kit.seesQty();
    const rows = lines.map((l, i) => {
      const v = typedSlip(s, l);
      const n = kit.qtyOf(v, { min: 0 });
      const over = q && l.shelf != null && n !== undefined && n > Number(l.shelf) + 1e-9;
      return {
        cells: [`${esc(nameOf(kit, l))}${q && l.shelf != null ? `<small>${esc(t('wh.ws.onShelf', { n: kit.num(l.shelf) }))}</small>` : ''}`, kit.code(codeOf(kit, l)),
          `<span class="ws-qcell"><input class="ws-in ws-q${over ? ' bad' : ''}" data-ws-sq="${i}" inputmode="${keypad(kit, l)}" autocomplete="off" dir="auto" value="${esc(v)}" aria-label="${esc(`${t('wh.ws.col.qty')}: ${nameOf(kit, l)}`)}">${l.added ? `<button type="button" class="ws-x" data-ws-drop="${i}" aria-label="${esc(t('wh.ws.dropLine'))}">✕</button>` : ''}</span>`],
      };
    });
    const tot = cleanSlip(lines, s.typed, kit.qtyOf);
    const total = tot.lines ? kit.num(sum(tot.lines, 'qty')) : '—';
    return `<div class="wcard ws-slip ws-new">
        <div class="whead"><h2>${esc(t('wh.ws.newTitle'))}${head}</h2></div>
        ${kit.atLine()}
        <div class="paper ws-paper-in">
          <div class="ph"><div><b>${esc(t('wh.ws.paperTitle'))}</b><span class="muted small"><span class="note-no">WS-…</span>${esc(sepOf(kit))}${esc(stamp(kit))}</span></div><span class="logo">${esc(t('wh.ws.logo'))}</span></div>
          <label class="f" for="ws-house">${esc(t('wh.ws.toWho'))}</label>${sel}
          <p class="ws-to"><b>${esc(t('wh.ws.job'))}:</b> <bdi>${esc([kit.tr(p.productName), p.orderNo].filter(Boolean).join(sepOf(kit)))}</bdi></p>
          ${lines.length ? kit.table([[t('wh.col.item')], [t('wh.col.code')], [t('wh.ws.col.qty'), 'n']], rows, [esc(t('wh.ws.total')), '', `<span data-ws-total>${total}</span>`], 'ws-st') : `<div class="rule"><span aria-hidden="true">ⓘ</span><span>${esc(t('wh.ws.noLines'))}</span></div>`}
          <div class="wacts ws-add">${kit.btn(t('wh.ws.addLine'), 'data-ws-add')}</div>
          <div class="fg two ws-fields">
            <div><label class="f" for="ws-due">${esc(t('wh.ws.dueLabel'))}</label><input id="ws-due" class="ws-in" type="date" data-ws-due value="${esc(s.due || '')}"><small class="muted">${esc(t('wh.ws.dueHint'))}</small></div>
            <div><label class="f" for="ws-note">${esc(t('wh.ws.noteLabel'))}</label><input id="ws-note" class="ws-in ws-note" data-ws-note maxlength="300" dir="auto" autocomplete="off" value="${esc(s.note || '')}"></div>
          </div>
          <p class="small muted ws-due">${esc(t('wh.ws.settled'))}</p>
        </div>
        ${errRule(kit, s.err)}
        ${kit.has('wh.workshop') ? `<button type="button" class="btn btn-primary btn-block ws-give" data-ws-give>${esc(t('wh.ws.give'))}</button>` : kit.rule('🔒', esc(t('wh.ws.noPerm')))}
      </div>`;
  }
  function slipView(kit, d, st) {
    const { esc, t } = kit;
    const s = st.slip;
    const g = s.partyId ? groups(d.out, d.places, d.gaps).find((x) => x.partyId === s.partyId) : null;
    const name = s.partyId ? houseName(kit, { partyId: s.partyId }) : '';
    const side = `<div class="wcard ws-there"><div class="whead"><h2>${esc(name ? t('wh.ws.atHouseNow', { house: iso(name) }) : t('wh.home.atWorkshops'))}</h2><span class="muted small">${esc(t('wh.home.stillOurs'))}</span></div>
        ${!s.partyId ? `<p class="muted small">${esc(t('wh.ws.pickHouse'))}</p>` : g ? groupHtml(kit, g) : kit.empty(t('wh.ws.nothingThere'))}</div>`;
    return `${backBtn(kit)}<div class="g2 even">${slipForm(kit, st)}${side}</div>`;
  }

  // ---------- Back from a workshop (WR) ----------
  function boxes(kit, tot, { sentLabel = 'wh.ws.k.sent', sent } = {}) {
    const { esc, t } = kit;
    const b = (v, label, cls = '') => `<div class="${cls}"><b>${kit.num(v)}</b><span class="small muted">${esc(t(label))}</span></div>`;
    return `${b(sent, sentLabel)}${b(tot.good, 'wh.ws.k.good', 'good')}${b(tot.spoiled, 'wh.ws.k.spoiled', 'spoil')}${b(tot.missing, 'wh.ws.k.missing', 'miss')}`;
  }
  /** The rule under a return as typed: the gap (and about what it is worth), the good ones, the unused ones. */
  function backRule(kit, d, ho, tot, typedLines) {
    const { esc, t } = kit;
    const parts = [];
    if (tot.gap > 1e-9) {
      // (No printing in house, picture ni-w4a: charged to the printer or workshop as it is saved.)
      const place = placeOf(d, ho.partyId);
      const v = kit.seesPrices() ? gapValue(typedLines, place && place.lines) : null;
      parts.push(t('wh.ws.gapWarn', { pieces: pieces(kit, tot.gap), spoiled: kit.num(tot.spoiled), missing: kit.num(tot.missing), house: iso(houseName(kit, ho)), money: v != null ? t('wh.ws.gapWarnMoney', { money: kit.money(v) }) : '' }));
    }
    if (tot.good > 1e-9) parts.push(tot.good === 1 ? t('wh.ws.goodGo1') : t('wh.ws.goodGo', { good: kit.num(tot.good) }));
    if (tot.unused > 1e-9) parts.push(tot.unused === 1 ? t('wh.ws.unusedGo1') : t('wh.ws.unusedGo', { n: kit.num(tot.unused) }));
    if (!parts.length) return '';
    return tot.gap > 1e-9 ? kit.rule('⚑', esc(parts.join(' ')), 'warn') : kit.rule('✓', esc(parts.join(' ')), 'ok');
  }
  /** What was typed, as lines with numbers (for the gap's worth). */
  function typedLines(kit, lines, typed) {
    return lines.map((l) => {
      const row = typed[rowKey(l)] || {};
      const x = { materialId: l.materialId, variantId: l.variantId };
      for (const k of KINDS) x[k] = blank(row[k]) ? 0 : kit.qtyOf(row[k], { min: 0 }) || 0;
      return x;
    });
  }
  function photosHtml(kit, st) {
    const { esc, t } = kit;
    const files = st.files || [];
    return `${files.map((f, i) => `<span class="phot ws-ph"><img src="${esc(f.url)}" alt=""><button type="button" class="ws-x" data-ws-photo-x="${i}" aria-label="${esc(t('wh.ws.photoDrop'))}">✕</button></span>`).join('')}${files.length < 6 ? `<label class="phot add ws-add-ph">${esc(t('wh.ws.photoAdd'))}<input type="file" accept="image/*" multiple data-ws-file hidden></label>` : `<span class="muted small">${esc(t('wh.ws.photoMax'))}</span>`}`;
  }
  /**
   * Card 25 (c06b): above «سجّل الاستلام», what the save does to the job: «بعد ما تسجّل، شغل … بيروح للإنتاج يتفحص.» or
   * «شغل … بيفضل مستني لحد ما يرجع الباقي من …». Never for a blind count (the server sends no `goes` then).
   */
  function goesHtml(kit, ho, typed) {
    if (!kit.seesQty()) return '';
    return goesSaid(ho, typed, kit.qtyOf).map((g) => `<p class="muted small ws-rest ws-goes" data-ws-go="${g.kind}">${kit.esc(g.kind === 'check' ? kit.t('wh.ws.goesCheck', { order: g.orderNo }) : kit.t('wh.ws.goesWait', { order: g.orderNo, house: iso(houseName(kit, ho)) }))}</p>`).join('');
  }
  /** A number as typed in the page's digits («١٢» on the Arabic page), never grouped, so the boxes read it back. */
  const digits = (kit) => (v) => {
    const s = String(round3(v));
    return kit.ar() ? s.replace(/[0-9]/g, (x) => '٠١٢٣٤٥٦٧٨٩'[Number(x)]).replace('.', '٫') : s;
  };
  /** The day a slip was handed over, day and month: «٣٠ نوفمبر» / “30 Nov”. */
  function shortDay(kit, d) {
    if (!kit.isDay(d)) return '';
    return new Date(`${d}T12:00:00Z`).toLocaleDateString(kit.ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: kit.ar() ? 'long' : 'short', timeZone: 'UTC' });
  }
  /**
   * Card 5 (#287): beside the return form, the slip folded to one line «إيصال WS-0003، ١ صنف، اتسلّم ٣٠ نوفمبر ▾»;
   * opened, today's slip as it was (print, WhatsApp, «الغي التسليم ده»).
   */
  function foldHtml(kit, st, ho) {
    const { esc, t } = kit;
    const n = (ho.lines || []).length;
    const line = t('wh.ws.slipLine', { no: iso(ho.no), items: t(`wh.ws.slipItems.${piecesKey(n)}`, { n: kit.num(n) }), date: shortDay(kit, ho.date) });
    return `<details class="na-fold ws-fold" data-ws-fold="${esc(ho.id)}"${(st.fold || {})[ho.id] ? ' open' : ''}><summary>${esc(line)}</summary><div class="in">${slipCard(kit, st, ho)}</div></details>`;
  }
  function backForm(kit, d, st, ho) {
    const { esc, t } = kit;
    const typed = ((st.back ||= {})[ho.id] ||= {});
    const lines = linesOut(ho);
    const short = oneItem(kit, lines);
    const q = kit.seesQty();
    const tot = backTotals(lines, typed, kit.qtyOf);
    const anyBack = (ho.backs || []).length > 0;
    const cell = (i, k, l) => {
      const v = (typed[rowKey(l)] || {})[k];
      const bad = k === 'missing' && kit.qtyOf(v, { min: 0 }) > 0;
      return `<input class="ws-in ws-q${bad ? ' bad' : ''}" data-ws-q="${i}:${k}" inputmode="${keypad(kit, l)}" autocomplete="off" dir="auto" placeholder="${kit.num(0)}" value="${esc(v == null ? '' : v)}" aria-label="${esc(`${t(`wh.ws.k.${k}`)}: ${nameOf(kit, l)}`)}">`;
    };
    const rows = lines.map((l, i) => {
      const row = typed[rowKey(l)] || {};
      const lost = ['spoiled', 'missing'].some((k) => kit.qtyOf(row[k], { min: 0 }) > 0);
      const sent = q && l.qty != null ? `${kit.num(l.left != null ? l.left : l.qty)}${l.left != null && Number(l.left) < Number(l.qty) - 1e-9 ? `<small>${esc(t('wh.ws.ofQty', { n: kit.num(l.qty) }))}</small>` : ''}` : '—';
      // (A slip for several orders: each row says its order, picture ni-w1b.)
      // (Stage 3, proposal 13: a row set aside for another order says so; a cancelled order's row, «فاضيين».)
      const own = (ho.jobs || l.asideIn || l.free) && l.orderNo ? `<small>${kit.code(l.orderNo)}${rowTag(kit, l)}</small>` : '';
      return { cls: lost ? 'flag' : '', attrs: `data-ws-line="${i}"`, cells: [`${esc(nameOf(kit, l, short))}${own}`, sent, ...KINDS.map((k) => cell(i, k, l))] };
    });
    const cols = [[t('wh.col.item')], [t('wh.ws.col.sent'), 'n'], ...KINDS.map((k) => [t(`wh.ws.k.${k}`), 'n ws-k'])];
    const sub = t('wh.ws.backSub', { house: iso(houseName(kit, ho)), day: kit.day(ho.date), no: ho.no });
    // (Phase 2, stage 3: the unused pieces come back to the place it went out from, W-89.)
    const backAt = kit.where() && kit.where().several ? `<p class="pl-at">📍 ${esc(t('wh.pl.at', { place: kit.ourName(ho.placeId || 'main') }))}</p>` : '';
    return `<div class="wcard ws-back" data-ws-back="${esc(ho.no)}">
        <div class="whead"><h2>${esc(t('wh.ws.back'))}<small>${esc(sub)}</small></h2></div>
        ${backAt}
        ${q ? `<button type="button" class="btn btn-block ws-allok" data-ws-allok>${esc(t('wh.ws.allOk'))}</button>${(st.allOk || {})[ho.id] ? kit.rule('✓', esc(t('wh.ws.allOkHint')), 'ok ws-allok-hint') : ''}` : ''}
        ${q ? `<div class="gap ws-gap" data-ws-boxes>${boxes(kit, tot, { sentLabel: anyBack ? 'wh.ws.k.out' : 'wh.ws.k.sent', sent: anyBack ? tot.out : tot.sent })}</div>` : ''}
        ${kit.table(cols, rows, null, 'stack ws-bt')}
        <span class="f ws-phlabel">${esc(t('wh.ws.photos'))}</span>
        <div class="wacts ws-photos">${photosHtml(kit, st)}</div>
        <div data-ws-rule>${backRule(kit, d, ho, tot, typedLines(kit, lines, typed))}</div>
        <p class="muted small ws-rest">${esc(t('wh.ws.restStays'))}</p>
        <div data-ws-goes>${goesHtml(kit, ho, typed)}</div>
        ${st.errAt === 'back' ? errRule(kit, st.err) : ''}
        <button type="button" class="btn btn-primary btn-block" data-ws-save>${esc(t('wh.ws.save'))}</button>
      </div>`;
  }
  /** Updates the numbers, the rule and the marks as a return is typed (the inputs keep their focus). */
  function liveBack(kit, d, st, ho) {
    const root = document.getElementById('wh-root');
    if (!root) return;
    const typed = (st.back || {})[ho.id] || {};
    const lines = linesOut(ho);
    const tot = backTotals(lines, typed, kit.qtyOf);
    const anyBack = (ho.backs || []).length > 0;
    const bx = root.querySelector('[data-ws-boxes]');
    if (bx) bx.innerHTML = boxes(kit, tot, { sentLabel: anyBack ? 'wh.ws.k.out' : 'wh.ws.k.sent', sent: anyBack ? tot.out : tot.sent });
    const r = root.querySelector('[data-ws-rule]');
    if (r) r.innerHTML = backRule(kit, d, ho, tot, typedLines(kit, lines, typed));
    const g = root.querySelector('[data-ws-goes]');
    if (g) g.innerHTML = goesHtml(kit, ho, typed);
    lines.forEach((l, i) => {
      const row = typed[rowKey(l)] || {};
      const tr = root.querySelector(`[data-ws-line="${i}"]`);
      if (tr) tr.classList.toggle('flag', ['spoiled', 'missing'].some((k) => kit.qtyOf(row[k], { min: 0 }) > 0));
      const miss = root.querySelector(`[data-ws-q="${i}:missing"]`);
      if (miss) miss.classList.toggle('bad', kit.qtyOf(row.missing, { min: 0 }) > 0);
    });
  }
  function liveSlip(kit, st) {
    const root = document.getElementById('wh-root');
    const s = st.slip;
    if (!root || !s) return;
    const lines = slipLines(kit, s);
    const r = cleanSlip(lines, s.typed, kit.qtyOf);
    const tot = root.querySelector('[data-ws-total]');
    if (tot) tot.textContent = r.lines ? kit.num(sum(r.lines, 'qty')) : '—';
    lines.forEach((l, i) => {
      const el = root.querySelector(`[data-ws-sq="${i}"]`);
      const n = kit.qtyOf(typedSlip(s, l), { min: 0 });
      if (el) el.classList.toggle('bad', kit.seesQty() && l.shelf != null && n !== undefined && n > Number(l.shelf) + 1e-9);
    });
  }
  /** A hand-over that isn't open for a return (all back, cancelled, or no tick): what came back, read only. */
  function backSummary(kit, d, ho, backs) {
    const { esc, t } = kit;
    const last = backs[0];
    const q = kit.seesQty();
    const short = oneItem(kit, ho.lines);
    if (ho.status === 'cancelled') return `<div class="wcard ws-back"><div class="whead"><h2>${esc(t('wh.ws.back'))}</h2></div>${kit.rule('↩', esc(t('wh.ws.wasCancelled')))}</div>`;
    if (ho.afterUse) return `<div class="wcard ws-back"><div class="whead"><h2>${esc(t('wh.ws.back'))}</h2></div>${kit.rule('✓', esc(t('wh.ws.afterUse', { when: ho.usedAt ? kit.when(ho.usedAt) : kit.day(ho.date) })), 'ok')}</div>`;
    const tot = { good: sum(ho.lines, 'good'), spoiled: sum(ho.lines, 'spoiled'), missing: sum(ho.lines, 'missing') };
    const rows = (ho.lines || []).map((l) => ({ cls: (Number(l.spoiled) || 0) + (Number(l.missing) || 0) > 0 ? 'flag' : '', cells: [esc(nameOf(kit, l, short)), ...['qty', ...KINDS].map((k) => (q && l[k] != null ? kit.num(l[k]) : '—'))] }));
    const cols = [[t('wh.col.item')], [t('wh.ws.col.sent'), 'n'], ...KINDS.map((k) => [t(`wh.ws.k.${k}`), 'n'])];
    const sub = last ? t('wh.ws.backDone', { house: iso(houseName(kit, ho)), when: kit.when(last.at) }) : t('wh.ws.backSub', { house: iso(houseName(kit, ho)), day: kit.day(ho.date), no: ho.no });
    const note = ho.status === 'back' ? kit.rule('✓', esc(t('wh.ws.allBack')), 'ok') : `${kit.rule('🏭', esc(t('wh.ws.stillThere')))}${kit.has('wh.workshop') ? '' : `<p class="muted small">${esc(t('wh.ws.noPerm'))}</p>`}`;
    return `<div class="wcard ws-back" data-ws-back="${esc(ho.no)}">
        <div class="whead"><h2>${esc(t('wh.ws.back'))}${last ? ` ${kit.noteNo(last.no)}` : ''}<small>${esc(sub)}</small></h2></div>
        ${q && backs.length ? `<div class="gap ws-gap">${boxes(kit, tot, { sent: sum(ho.lines, 'qty') })}</div>` : ''}
        ${backs.length ? kit.table(cols, rows, null, 'stack ws-bt') : ''}
        ${note}
      </div>`;
  }
  function returnsCard(kit, ho, backs) {
    const { esc, t } = kit;
    if (!backs.length) return '';
    const q = kit.seesQty();
    const rows = backs.map((n) => ({
      cells: [noteCell(kit, n.no, backTag(kit, n)), esc(kit.when(n.at)), esc(kit.who(n.by)), ...KINDS.map((k) => (q ? kit.num(sum(n.lines, k)) : '—')),
        (n.photos || []).length ? esc(t('wh.ws.photosN', { n: kit.num(n.photos.length) })) : ''],
    }));
    return `<div class="wcard ws-returns"><h2>${esc(t('wh.ws.returns'))}</h2>${kit.table([[t('wh.col.note')], [t('wh.col.when')], [t('wh.col.by')], ...KINDS.map((k) => [t(`wh.ws.k.${k}`), 'n']), ['']], rows)}</div>`;
  }
  /**
   * A gap waiting (saved before no printing in house): Management decides it in «الموافقات» (the card there); said
   * here, with the way there. A gap charged to the printer or workshop by default (picture ni-w4a): said so, and that
   * Management can make it ours there.
   */
  function gapCards(kit, ho, backs) {
    const { esc, t } = kit;
    const charged = backs.filter(chargedByDefault).map((n) => {
      const q = kit.seesQty();
      const said = q ? t('wh.ws.gapSaid', { sent: kit.num(sum(ho.lines, 'qty')), good: kit.num(sum(n.lines, 'good')), spoiled: kit.num(sum(n.lines, 'spoiled')), missing: kit.num(sum(n.lines, 'missing')) }) : '';
      const money = kit.seesPrices() && n.decision.chargedCost != null ? t('wh.ws.chMoney', { money: kit.money(n.decision.chargedCost) }) : '';
      return `<div class="wcard ws-gapcard" data-ws-gap="${esc(n.no)}" data-ws-charged>
          <div class="whead"><h2>${esc(t('wh.ws.chTitle'))} <span class="mg">${esc(t('wh.ws.mgmtOnly'))}</span><small>${esc(t('wh.ws.chSub'))}</small></h2>${kit.tag(t('wh.ws.chTag'), 'green')}</div>
          <p class="ws-gp"><b><bdi>${esc(houseName(kit, n))}</bdi>${esc(sepOf(kit))}${kit.noteNo(n.no)}${n.orderNo ? `${esc(sepOf(kit))}${kit.code(n.orderNo)}` : ''}</b></p>
          ${said ? `<p class="muted small ws-gsaid">${esc(said)}</p>` : ''}
          ${kit.rule('🏭', esc(t('wh.ws.chRule', { house: iso(houseName(kit, n)), money })), 'ok')}
          ${kit.owner() ? `<div class="wacts ws-gapgo"><button type="button" class="btn" data-wh-approvals>${esc(t('wh.todo.approvalsGo'))}</button></div>` : ''}
        </div>`;
    });
    return charged.join('') + backs.filter((n) => n.status === 'waiting').map((n) => {
      const q = kit.seesQty();
      const said = q ? t('wh.ws.gapSaid', { sent: kit.num(sum(ho.lines, 'qty')), good: kit.num(sum(n.lines, 'good')), spoiled: kit.num(sum(n.lines, 'spoiled')), missing: kit.num(sum(n.lines, 'missing')) }) : '';
      const cost = kit.seesPrices() && n.gap && n.gap.cost != null ? t('wh.ws.gapCost', { pieces: q && n.gap.pieces != null ? pieces(kit, n.gap.pieces) : '', money: kit.money(n.gap.cost) }) : '';
      return `<div class="wcard ws-gapcard" data-ws-gap="${esc(n.no)}">
          <div class="whead"><h2>${esc(t('wh.ws.gapTitle'))} <span class="mg">${esc(t('wh.ws.mgmtOnly'))}</span><small>${esc(t('wh.ws.gapAlways'))}</small></h2></div>
          <p class="ws-gp"><b><bdi>${esc(houseName(kit, n))}</bdi>${esc(sepOf(kit))}${kit.noteNo(n.no)}${n.orderNo ? `${esc(sepOf(kit))}${kit.code(n.orderNo)}` : ''}</b></p>
          ${said || cost ? `<p class="muted small ws-gsaid">${esc([said, cost].filter(Boolean).join(' '))}</p>` : ''}
          ${kit.rule('✋', esc(t('wh.ws.waitsMgmt')), 'warn')}
          ${kit.owner() ? `<div class="wacts ws-gapgo"><button type="button" class="btn btn-dark" data-wh-approvals>${esc(t('wh.todo.approvalsGo'))}</button></div>` : ''}
        </div>`;
    }).join('');
  }
  function openView(kit, d, st, ho) {
    // (Stage 2: a slip waiting for «سلّم»: nothing is at the printer or workshop yet, nothing to count back.)
    if (ho.status === 'pending') return `${backBtn(kit)}${slipCard(kit, st, ho)}`;
    const backs = backsOf(d, ho);
    // (Card 5: with the return form, the slip folds to one line, so the form starts on the first screen.)
    const form = ho.status === 'out' && kit.has('wh.workshop');
    const right = form ? backForm(kit, d, st, ho) : backSummary(kit, d, ho, backs);
    return `${backBtn(kit)}<div class="g2 even">${form ? foldHtml(kit, st, ho) : slipCard(kit, st, ho)}${right}</div>${gapCards(kit, ho, backs)}${returnsCard(kit, ho, backs)}`;
  }

  function html(kit, d) {
    if (!d) return '';
    const st = kit.state('ws');
    if (st.slip) return slipView(kit, d, st);
    if (st.open) {
      const ho = findHo(d, st.open);
      if (ho) return openView(kit, d, st, ho);
      return `${backBtn(kit)}${kit.rule('ⓘ', kit.esc(kit.t('wh.ws.goneHo')))}${listView(kit, d)}`;
    }
    return listView(kit, d);
  }

  // ---------- Changes ----------
  /** Sends a change: the answer, or null after saying why (a toast, and in the card: `holder.err`). */
  async function post(kit, holder, where, url, body) {
    if (holder.sending) return null;
    holder.sending = true;
    holder.err = '';
    try {
      return await kit.api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    } catch (e) {
      if (!kit.sentForApproval(e)) {
        holder.err = (e && e.message) || String(e);
        holder.errAt = where;
        kit.toast(holder.err, 'error');
      }
      return null;
    } finally { holder.sending = false; }
  }
  const dropFiles = (st) => {
    for (const f of st.files || []) { try { URL.revokeObjectURL(f.url); } catch (e) { /* gone */ } URLS.delete(f.url); }
    st.files = [];
  };
  const toTop = () => { try { window.scrollTo({ top: 0 }); } catch (e) { /* none */ } };
  async function give(kit) {
    const { t } = kit;
    const st = kit.state('ws');
    const s = st.slip;
    if (!s || !s.plan) return;
    const r = cleanSlip(slipLines(kit, s), s.typed, kit.qtyOf);
    s.err = !s.partyId ? t('wh.ws.pickHouse') : r.error ? t(r.error === 'badQty' ? 'wh.ws.badQty' : 'wh.ws.needLine') : '';
    if (s.err) { kit.render(); return; }
    const note = String(s.note || '').trim();
    const res = await post(kit, s, 'new', '/api/admin/warehouse/handovers', { itemId: s.itemId, ...(s.jobId ? { jobId: s.jobId } : {}), houseId: s.partyId, ...(s.due ? { due: s.due } : {}), lines: r.lines, ...(note ? { note } : {}), ...kit.placeBody() });
    if (!res || !res.note) { kit.render(); return; }
    const n = res.note;
    if (s.plan.productName) NAMES.set(n.id, s.plan.productName);
    Object.assign(st, { slip: null, open: n.id, err: '', errAt: '' });
    // (Just handed over: the slip open, to print or send.)
    (st.fold ||= {})[n.id] = true;
    dropFiles(st);
    kit.toast(t('wh.ws.given', { no: n.no, house: iso(houseName(kit, n)) }));
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
  }
  async function cancel(kit, d) {
    const { t } = kit;
    const st = kit.state('ws');
    const ho = findHo(d, st.open);
    if (!ho) return;
    const ok = await kit.ask({ title: t('wh.ws.cancelTitle', { no: ho.no }), note: t('wh.ws.cancelNote'), fields: [], ok: t('wh.ws.cancelOk'), danger: true });
    if (!ok) return;
    const res = await post(kit, st, 'slip', `/api/admin/warehouse/handovers/${encodeURIComponent(ho.id)}/cancel`, {});
    if (!res) { kit.render(); return; }
    st.err = '';
    kit.toast(t('wh.ws.cancelled', { no: ho.no }));
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
  }
  /** «سلّم» (stage 2): a slip made with a send handed over now; its paper opens. */
  async function hand(kit, d, id) {
    const { t } = kit;
    const st = kit.state('ws');
    const ho = findHo(d, id);
    if (!ho) return;
    const res = await post(kit, st, 'slip', `/api/admin/warehouse/handovers/${encodeURIComponent(ho.id)}/hand`, {});
    if (!res || !res.note) { kit.render(); return; }
    Object.assign(st, { open: res.note.id, slip: null, err: '', errAt: '' });
    (st.fold ||= {})[res.note.id] = true;
    kit.toast(t('wh.ws.handed', { no: res.note.no, house: iso(houseName(kit, res.note)) }));
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
  }
  async function saveBack(kit, d) {
    const { t } = kit;
    const st = kit.state('ws');
    const ho = findHo(d, st.open);
    if (!ho) return;
    const r = cleanBack(linesOut(ho), (st.back || {})[ho.id] || {}, kit.qtyOf);
    if (r.error) {
      Object.assign(st, { errAt: 'back', err: r.error === 'tooMany' ? t('wh.ws.tooMany', { name: nameOf(kit, r.line), left: kit.num(r.left) }) : t(r.error === 'badQty' ? 'wh.ws.badQty' : 'wh.ws.needLine') });
      kit.render();
      return;
    }
    const res = await post(kit, st, 'back', `/api/admin/warehouse/handovers/${encodeURIComponent(ho.id)}/back`, { lines: r.lines });
    if (!res || !res.note) { kit.render(); return; }
    const wr = res.note;
    // (The photos go on the return once it has its number: POST /notes/:id/photos, one each, six at most.)
    let failed = '';
    for (const f of (st.files || []).slice(0, 6)) {
      try { await kit.api(`/api/admin/warehouse/notes/${encodeURIComponent(wr.id)}/photos`, { method: 'POST', headers: { 'Content-Type': f.file.type || 'application/octet-stream' }, body: f.file }); } catch (e) { failed = (e && e.message) || String(e); }
    }
    dropFiles(st);
    delete st.back[ho.id];
    if (st.allOk) delete st.allOk[ho.id];
    Object.assign(st, { err: '', errAt: '' });
    // (Card 25: the jobs the count sent on to the check, «شغل … راح للإنتاج يتفحص.»; not to a blind count, which it would
    // tell whether it was short.)
    const went = kit.seesQty() ? [...new Set((res.moved || []).map((x) => x.orderNo).filter(Boolean))].map((o) => t('wh.ws.toCheck', { order: o })) : [];
    if (failed) kit.toast(t('wh.ws.photoFail', { msg: failed }), 'error');
    else kit.toast([t(wr.status === 'waiting' ? 'wh.ws.savedGap' : chargedByDefault(wr) ? 'wh.ws.savedCharged' : 'wh.ws.saved', { no: wr.no, house: iso(houseName(kit, ho)) }), ...went].join(' '));
    try { await kit.reloadHome(); } catch (e) { /* the refresh says it */ }
    await kit.refresh();
  }
  async function addLine(kit) {
    const s = kit.state('ws').slip;
    if (!s) return;
    const pick = await kit.scan();
    if (!pick || !pick.materialId) return;
    const vid = pick.variantId || '';
    const there = slipLines(kit, s).some((l) => l.materialId === pick.materialId && (l.variantId || '') === vid);
    if (!there) (s.extra ||= []).push({ materialId: pick.materialId, variantId: vid, name: kit.dots([pick.name, pick.line]), code: pick.code || '' });
    kit.render();
  }

  // ---------- Events ----------
  async function click(e, kit, d) {
    const st = kit.state('ws');
    const at = (sel) => e.target.closest(sel);
    let x;
    if (at('[data-ws-list]')) { dropFiles(st); Object.assign(st, { open: null, slip: null, focus: null, focusSeen: null, err: '', errAt: '' }); kit.render(); toTop(); return true; }
    if ((x = at('[data-ws-open]'))) {
      if (!x.dataset.wsOpen) return true;
      if (st.open !== x.dataset.wsOpen) dropFiles(st);
      if (x.dataset.wsFoldTo) (st.fold ||= {})[x.dataset.wsOpen] = x.dataset.wsFoldTo === '1';
      Object.assign(st, { open: x.dataset.wsOpen, slip: null, focus: null, focusSeen: null, err: '', errAt: '' });
      kit.render();
      toTop();
      // (Phones for WhatsApp: asked for once, the first time a slip is open.)
      if (PHONES === null && kit.can('houses.view')) loadPhones(kit);
      return true;
    }
    if (at('[data-ws-print]')) { printSlip(kit, d); return true; }
    if (at('[data-ws-wa]')) { sendWhatsapp(kit, d); return true; }
    if (at('[data-ws-cancel]')) { await cancel(kit, d); return true; }
    if ((x = at('[data-ws-hand]'))) { await hand(kit, d, x.dataset.wsHand); return true; }
    if (at('[data-ws-give]')) { await give(kit); return true; }
    if (at('[data-ws-add]')) { await addLine(kit); return true; }
    if ((x = at('[data-ws-drop]')) && st.slip) {
      const l = slipLines(kit, st.slip)[Number(x.dataset.wsDrop)];
      if (l) st.slip.extra = (st.slip.extra || []).filter((y) => !(y.materialId === l.materialId && y.variantId === l.variantId));
      kit.render();
      return true;
    }
    if (at('[data-ws-save]')) { await saveBack(kit, d); return true; }
    // (Card 5: the fold remembers whether it is open; the page's own <details> opens it.)
    if ((x = at('[data-ws-fold] > summary'))) { (st.fold ||= {})[x.parentElement.dataset.wsFold] = !x.parentElement.open; return true; }
    if (at('[data-ws-allok]')) {
      const ho = findHo(d, st.open);
      if (!ho || !kit.seesQty()) return true;
      (st.back ||= {})[ho.id] = allOk(linesOut(ho), st.back[ho.id], digits(kit));
      (st.allOk ||= {})[ho.id] = true;
      kit.render();
      return true;
    }
    if ((x = at('[data-ws-photo-x]'))) {
      const f = (st.files || [])[Number(x.dataset.wsPhotoX)];
      if (f) { try { URL.revokeObjectURL(f.url); } catch (err) { /* gone */ } URLS.delete(f.url); st.files = st.files.filter((y) => y !== f); }
      kit.render();
      return true;
    }
    return false;
  }
  function input(e, kit, d) {
    const st = kit.state('ws');
    const el = e.target;
    if (el.dataset.wsQ) {
      const ho = findHo(d, st.open);
      if (!ho) return;
      const [i, k] = el.dataset.wsQ.split(':');
      const l = linesOut(ho)[Number(i)];
      if (!l || !KINDS.includes(k)) return;
      const typed = ((st.back ||= {})[ho.id] ||= {});
      (typed[rowKey(l)] ||= {})[k] = el.value;
      liveBack(kit, d, st, ho);
      return;
    }
    if (!st.slip) return;
    if (el.dataset.wsSq != null) {
      const l = slipLines(kit, st.slip)[Number(el.dataset.wsSq)];
      if (!l) return;
      (st.slip.typed ||= {})[keyOf(l.materialId, l.variantId)] = el.value;
      liveSlip(kit, st);
    } else if (el.hasAttribute('data-ws-due')) st.slip.due = el.value;
    else if (el.hasAttribute('data-ws-note')) st.slip.note = el.value;
  }
  function change(e, kit) {
    const st = kit.state('ws');
    const el = e.target;
    if (el.hasAttribute('data-ws-house') && st.slip) { st.slip.partyId = el.value; st.slip.err = ''; kit.render(); return; }
    if (el.hasAttribute('data-ws-due') && st.slip) { st.slip.due = el.value; return; }
    if (el.hasAttribute('data-ws-file')) {
      const list = (st.files ||= []);
      for (const file of [...(el.files || [])]) {
        if (list.length >= 6) { kit.toast(kit.t('wh.ws.photoMax'), 'error'); break; }
        if (!/^image\//.test(file.type || '')) continue;
        const url = URL.createObjectURL(file);
        URLS.add(url);
        list.push({ file, url });
      }
      kit.render();
    }
  }
  /** Busy while a slip or a return is being filled in (the dashboard's own refresh waits). */
  function busy(kit) {
    const st = kit.state('ws');
    const typedBack = Object.values(st.back || {}).some((x) => Object.values(x).some((row) => Object.values(row || {}).some((v) => !blank(v))));
    return Boolean(st.slip) || typedBack || (st.files || []).length > 0 || Boolean(st.sending);
  }
  function reset() {
    PHONES = null;
    NAMES.clear();
    for (const u of URLS) { try { URL.revokeObjectURL(u); } catch (e) { /* gone */ } }
    URLS.clear();
  }

  /**
   * After drawing: a slip asked for from elsewhere (card 6's «اليوم» card with several slips: `focus`, a slip's id)
   * marked on the list, and scrolled into view once; until the person opens something.
   */
  function after(root, kit) {
    const st = kit.state('ws');
    if (!st.focus || st.open || st.slip) return;
    const row = [...root.querySelectorAll('.wrow[data-ws-open]')].find((x) => x.dataset.wsOpen === st.focus);
    if (!row) return;
    row.classList.add('ws-focus');
    if (st.focusSeen === st.focus) return;
    st.focusSeen = st.focus;
    try { row.scrollIntoView({ block: 'center' }); } catch (e) { /* none */ }
  }

  window.AdminWarehouse.register('ws', { load, html, after, click, input, change, busy, reset });

  /**
   * For the job's «إرسال للمطبعة/الورشة» panel (admin.js): opens «المخزن» → «المطابع والورش» with a new slip ready for that piece.
   * `itemId`: the order's item; `partyId`: the printer & workshop (its party id «h-…» or the printing house's id);
   * `jobId`: the work plan's job, when it is one; `due`: the day agreed («YYYY-MM-DD»), when known.
   */
  function handover({ itemId, partyId = '', houseId = '', jobId = null, due = '' } = {}) {
    if (!itemId) return Promise.resolve();
    const kit = W();
    const parties = (kit.home() && kit.home().parties) || [];
    const id = partyId || houseId ? partyIdOf(partyId || houseId, parties) : '';
    const st = kit.state('ws');
    dropFiles(st);
    const slip = { itemId: String(itemId), jobId: jobId ? String(jobId) : null, partyId: id, due: kit.isDay(due) ? due : '', note: '', typed: {}, extra: [], plan: null, planErr: '', err: '' };
    const opened = kit.open('ws', { slip, open: null, err: '', errAt: '' });
    const tab = document.getElementById('tab-warehouse');
    return Promise.all([opened, tab && tab.hidden ? kit.go('warehouse') : null]);
  }

  return { helpers, handover, printNote };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseWs;
