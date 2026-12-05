/*
 * Admin → «المخزن» → «استلام» (picture wh-3, approved by Management on 3 Dec 2026, #202; docs/warehouse/mockup/pages.js
 * "3. receipt note and the bill match"; how it works: docs/warehouse/how-it-works.md §5 "Receiving", W-32 to W-36, and
 * customer returns W-20, W-51, W-65).
 *
 *  - «إذن استلام» IN-…: the supplier, the bill whose goods arrived (Finance's bills with pieces still on the way), who
 *    received; each stock item counted per size × colour (a grid per colour, quantities in any digits), another item
 *    added by its name or code or by scanning its label; a photo of the supplier's delivery note; «احفظ مسودة» (kept on
 *    this device) and «سجّل الاستلام». Blind: the bill's numbers are never shown in the form. Without a bill only with
 *    «يستلم قبل ما الفاتورة تتسجل» (wh.receiveEarly). Needs «يستلم بضاعة» (wh.receive).
 *  - «بعد ما يتسجل»: what saving does; «أمين المخزن مش بيشوف أسعار» when he doesn't.
 *  - «مطابقة الفاتورة على الاستلام» (Management & Finance): per stock item on a received bill, what the bill says vs
 *    what was counted: short, over, a bill line with no receipt, settled; the price and the gap's value; «سجّل» the
 *    decision (the supplier sends the rest, or the bill is cut to what arrived: a supplier return), «كلّم المورد على
 *    الناقص» (WhatsApp), «عدّل الفاتورة».
 *  - «وصلت ومستنية فاتورة»: notes with pieces that have no bill yet (at the listed price until matched, account 2120);
 *    «طابق على فاتورة» (POST /receipts/:id/match) and «سجّل الفاتورة» (Finance's suppliers screen).
 *  - The bills still to receive, and the latest receipt notes (each can be printed).
 *  - «مرتجع من عميل» (no picture of its own: the same style as the receipt note; wh.returns): an order's item that
 *    used our stock, once the order shipped or was cancelled: each line back to stock, waste or kept as a sample.
 *
 * Registers into js/admin-warehouse.js (AdminWarehouse.register('in', …)); its words: js/i18n-admin-warehouse-in.js;
 * styles: css/admin-warehouse-in.css. The server: src/warehouse-routes.js (GET/POST /receipts, /receipts/:id/match,
 * GET/POST /returns), src/wh-receive.js, src/wh-control.js. Pure helpers at the top (test/wh-ui-in.test.js).
 */
window.AdminWarehouseIn = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  /** A quantity typed (Arabic or English digits): the core's rule, so both screens read a number the same way. */
  const qtyOf = (v) => {
    const core = window.AdminWarehouse && window.AdminWarehouse.helpers;
    return core ? core.qtyOf(v) : undefined;
  };
  /**
   * A stock item's lines as the receipt grid shows them: one row per colour, each with its sizes in the product's
   * order; null for an item with a single line (no sizes or colours). A line no longer on the product, and stock not
   * split yet, can't be received (the server takes only the product's lines).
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
   * What the form holds, as the server takes it: `values` { materialId: { variantId: typed } }, `order` the items in
   * the order they were added. Returns { lines: [{ materialId, variantId, qty }], bad: ['materialId|variantId'], total }.
   * Empty and 0 are left out; anything that isn't a number is `bad`.
   */
  function formLines(values, order) {
    const lines = [];
    const bad = [];
    const ids = [...new Set([...(order || []), ...Object.keys(values || {})])];
    for (const mid of ids) {
      const row = (values || {})[mid] || {};
      for (const [vid, typed] of Object.entries(row)) {
        if (typed == null || String(typed).trim() === '') continue;
        const q = qtyOf(typed);
        if (q === undefined) { bad.push(`${mid}|${vid}`); continue; }
        if (q > 0) lines.push({ materialId: mid, variantId: vid, qty: q });
      }
    }
    return { lines, bad, total: round3(lines.reduce((s, l) => s + l.qty, 0)) };
  }
  /** The form's lines added up per unit (pieces first, then the items' order of units): [{ unit, qty }]; metres and
   *  pieces are never one number (#218's follow-up). `unitOf(materialId)` gives an item's unit (a piece when none). */
  const UNIT_ORDER = ['piece', 'sheet', 'meter', 'sqm', 'kg', 'liter', 'roll', 'pack'];
  function unitTotals(lines, unitOf) {
    const by = new Map();
    for (const l of lines || []) { const u = unitOf(l.materialId) || 'piece'; by.set(u, round3((by.get(u) || 0) + l.qty)); }
    const rank = (u) => { const i = UNIT_ORDER.indexOf(u); return i < 0 ? UNIT_ORDER.length : i; };
    return [...by].sort(([a], [b]) => rank(a) - rank(b)).map(([unit, qty]) => ({ unit, qty }));
  }
  /**
   * The bill matched to what was counted (W-34, W-35), per stock item on it. `bill`: Finance's bill (its lines with
   * their price), else null; `view`: the warehouse's view of it (billed and still on the way per item, no money), else
   * null; `notes`: the receipt notes (each with `bills`, its lines' qty / fromBill / noBill). A note counted against the
   * bill (its first bill, pieces taken from it) counts whole, the extra too; a note matched to it later counts what was
   * matched. Status: ok, short (fewer, the rest still on the way), none (nothing counted, still on the way), over (more
   * counted: the extra waits for a bill), extra (counted against it but not on it), settled (fewer, nothing left on the
   * way: returned or taken off the bill). Returns { rows, nos, totals }.
   */
  function matchRows(billId, { bill = null, view = null, notes = [] } = {}) {
    const by = new Map();
    const row = (mid) => {
      if (!by.has(mid)) by.set(mid, { materialId: mid, texts: [], billed: 0, value: null, counted: 0, sizes: [] });
      return by.get(mid);
    };
    if (bill) {
      for (const l of bill.lines || []) {
        if (!l || !l.materialId) continue;
        const r = row(l.materialId);
        r.texts.push({ text: l.text || '', qty: Number(l.qty) || 0 });
        r.billed = round3(r.billed + (Number(l.qty) || 0));
        if (l.price != null) r.value = round2((r.value || 0) + (Number(l.qty) || 0) * Number(l.price));
      }
    } else if (view) for (const l of view.lines || []) row(l.materialId).billed = round3(Number(l.billed) || 0);
    const way = new Map(((view && view.lines) || []).map((l) => [l.materialId, Number(l.onTheWay) || 0]));
    const nos = [];
    for (const n of notes || []) {
      const bills = n.bills || [];
      if (!bills.includes(billId)) continue;
      const against = bills[0] === billId && (n.lines || []).some((l) => Number(l.fromBill) > 0);
      let any = false;
      for (const l of n.lines || []) {
        const q = against ? round3(Number(l.qty) || 0) : round3((Number(l.qty) || 0) - (Number(l.noBill) || 0));
        if (!(q > 0)) continue;
        any = true;
        const r = row(l.materialId);
        r.counted = round3(r.counted + q);
        const s = r.sizes.find((x) => x.variantId === (l.variantId || ''));
        if (s) s.qty = round3(s.qty + q);
        else r.sizes.push({ variantId: l.variantId || '', qty: q });
      }
      if (any) nos.push(n.no);
    }
    const rows = [...by.values()].map((r) => {
      const left = way.get(r.materialId) || 0;
      const diff = round3(r.counted - r.billed);
      let status = 'ok';
      if (!(r.billed > 0)) status = 'extra';
      else if (!(r.counted > 0)) status = left > 1e-9 ? 'none' : 'settled';
      else if (diff < -1e-9) status = left > 1e-9 ? 'short' : 'settled';
      else if (diff > 1e-9) status = 'over';
      const price = r.value != null && r.billed > 0 ? round2(r.value / r.billed) : null;
      // (The gap still open: what is short (at most what is still on the way); the extra, to be billed.)
      const gapQty = status === 'short' || status === 'none' ? round3(Math.min(-diff, left || -diff)) : status === 'over' || status === 'extra' ? diff : 0;
      return { ...r, onTheWay: left, diff, status, price, gapQty, gap: price != null ? round2(Math.abs(gapQty) * price) : null };
    });
    const sum = (f) => round3(rows.reduce((s, r) => s + f(r), 0));
    const totals = {
      billed: sum((r) => r.billed), counted: sum((r) => r.counted),
      short: sum((r) => (r.status === 'short' || r.status === 'none' ? r.gapQty : 0)),
      over: sum((r) => (r.status === 'over' || r.status === 'extra' ? r.gapQty : 0)),
      gap: rows.some((r) => r.gap != null) ? round2(rows.reduce((s, r) => s + (r.status === 'short' || r.status === 'none' ? r.gap || 0 : 0), 0)) : null,
    };
    return { rows, nos, totals };
  }
  /** An order's number as typed («pod-١٣٢٤», «1324»): upper case, Latin digits, no spaces. */
  const orderKey = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\s+/g, '').toUpperCase();
  /** Is `number` (POD-1324) the order typed: the whole number, or its digits alone? */
  function sameOrder(number, typed) {
    const a = orderKey(number);
    const b = orderKey(typed);
    if (!a || !b) return false;
    if (a === b) return true;
    const digits = (x) => x.replace(/\D/g, '');
    return /^\d+$/.test(b) && digits(a) === b;
  }
  /**
   * A customer return as the server takes it: `can` the item's lines that can come back ({ materialId, variantId,
   * qty? }), `values` { key: typed }, `to` { key: 'stock'|'waste'|'sample' }. Returns { lines, bad, noTo, over, total }:
   * `bad` not a number, `noTo` a quantity with nowhere chosen, `over` more than the item used (when known).
   */
  function returnLines(can, values, to, made = false) {
    const lines = [];
    const bad = [];
    const noTo = [];
    const over = [];
    for (const l of can || []) {
      const key = `${l.materialId}|${l.variantId || ''}`;
      const typed = (values || {})[key];
      if (typed == null || String(typed).trim() === '') continue;
      const q = qtyOf(typed);
      if (q === undefined) { bad.push(key); continue; }
      if (!(q > 0)) continue;
      if (l.qty != null && q > Number(l.qty) + 1e-9) { over.push(key); continue; }
      // (W-95: a made (printed) piece can't go back as a blank: it waits for Management's decision.)
      const where = made ? 'decide' : (to || {})[key];
      if (!made && !['stock', 'waste', 'sample'].includes(where)) { noTo.push(key); continue; }
      lines.push({ materialId: l.materialId, variantId: l.variantId || '', qty: q, to: where });
    }
    return { lines, bad, noTo, over, total: round3(lines.reduce((s, l) => s + l.qty, 0)) };
  }
  const helpers = { colourRows, formLines, unitTotals, matchRows, orderKey, sameOrder, returnLines };
  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers };

  // ==================== The page ====================
  const DRAFT = 'pod-wh-in-draft';
  const MAX_PHOTOS = 6;
  let findTimer = null;
  let findSeq = 0;
  const S = (k) => {
    const st = k.state('in');
    st.values ||= {};
    st.order ||= [];
    st.photos ||= [];
    st.found ||= [];
    st.shown ||= {};
    st.ret ||= { q: '', items: null, itemId: '', values: {}, to: {}, reason: '' };
    return st;
  };
  const sep = (k) => (k.ar() ? '، ' : ' · ');
  const keyOf = (mid, vid) => `${mid}|${vid || ''}`;
  const suppliers = (d) => (d.parties || []).filter((p) => p.kind !== 'house');
  const partyLabel = (k, d, id) => { const p = (d.parties || []).find((x) => x.id === id); return p ? k.tr(p.name) : k.partyName(id) || ''; };
  const billsOf = (d, partyId) => (d.toReceive || []).filter((b) => b.partyId === partyId);
  const billLabel = (k, b) => `${b.no || k.t('wh.in.billNoNumber')}${sep(k)}${k.day(b.date)}`;
  const opened = (k) => new Set((((k.home() || {}).opening) || {}).opened || []);
  /** Who is receiving: the name on the dashboard's corner (the server writes the same name on the note). */
  const myName = (k) => { const el = document.getElementById('na-name'); return (el && el.textContent.trim()) || k.who(null); };
  const timeNow = (k) => new Date().toLocaleTimeString(k.ar() ? 'ar-EG' : 'en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
  /** The lines' names alone (for whoever doesn't see quantities). */
  const namesOf = (k, lines) => [...new Set((lines || []).map((l) => k.lineName(l.materialId, l.variantId)).filter(Boolean))].slice(0, 3).join(k.ar() ? '، ' : ', ');
  /** «أسود: S ١٠، M ٢٠؛ أبيض: M ٢٠» — what was counted per colour and size. */
  function sizesSaid(k, mid, sizes) {
    const m = k.itemOf(mid);
    const groups = new Map();
    for (const s of sizes) {
      const l = k.lineOf(m, s.variantId);
      const c = l && l.color ? k.tr(l.color) : '';
      const z = l && l.size ? k.tr(l.size) : l ? '' : s.variantId;
      if (!groups.has(c)) groups.set(c, []);
      groups.get(c).push(`${z ? `${z} ` : ''}${k.num(s.qty)}`.trim());
    }
    return [...groups.entries()].map(([c, list]) => `${c ? `${c}: ` : ''}${list.join(k.ar() ? '، ' : ', ')}`).join(k.ar() ? '؛ ' : '; ');
  }

  // ---------- The draft (this device only) ----------
  function readDraft() {
    try { const v = JSON.parse(localStorage.getItem(DRAFT) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; }
  }
  function writeDraft(st) {
    try { localStorage.setItem(DRAFT, JSON.stringify({ partyId: st.partyId || '', billId: st.billId || '', values: st.values, order: st.order })); return true; } catch (e) { return false; }
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT); } catch (e) { /* private mode */ } }

  // ---------- Loading ----------
  async function load(k) {
    const st = S(k);
    // (Phase 2, stage 3: the notes of the place shown.)
    const d = await k.api(k.withPlace('/api/admin/warehouse/receipts'));
    d.bills = {};
    d.partyInfo = {};
    // (The bills in full, for the match: Finance's own route, for whoever keeps the bills and sees the prices.)
    if (k.seesPrices() && k.seesQty() && k.can('payables')) {
      const pids = [...new Set(matchIds(d, st).map((id) => { const v = (d.toReceive || []).find((b) => b.id === id); return v ? v.partyId : id === st.focusBill && st.focusParty ? st.focusParty : st.lastNote && st.lastNote.partyId; }).filter(Boolean))].slice(0, 4);
      await Promise.all(pids.map(async (pid) => {
        try {
          const p = await k.api(`/api/admin/parties/${encodeURIComponent(pid)}`);
          d.partyInfo[pid] = p.party || {};
          for (const b of p.bills || []) d.bills[b.id] = b;
        } catch (e) { /* the match shows the warehouse's numbers only */ }
      }));
    }
    // (Management: does the storekeeper see prices? The card «أمين المخزن مش بيشوف أسعار» says so only when true.)
    d.keeperPrices = null;
    if (k.owner()) {
      try { d.keeperPrices = ((await k.api('/api/admin/warehouse/ticks')).ticks || []).some((x) => x.id === 'wh.prices' && x.on); } catch (e) { /* not shown */ }
    }
    return d;
  }
  /** The bills shown in «مطابقة الفاتورة على الاستلام»: the note just saved, then each bill received with pieces still on the way. */
  function matchIds(d, st) {
    const ids = [];
    // (W-76: opened from the books' «مستني منك» on this bill: its match first.)
    if (st.focusBill) ids.push(st.focusBill);
    const last = st.lastNote && (st.lastNote.bills || [])[0];
    if (last && !ids.includes(last)) ids.push(last);
    for (const b of d.toReceive || []) if ((b.notes || []).length && !ids.includes(b.id)) ids.push(b.id);
    return ids.slice(0, 4);
  }

  // ---------- The form's starting point ----------
  function addBillItems(k, st, d, billId) {
    const b = (d.toReceive || []).find((x) => x.id === billId);
    if (!b) return;
    const open = opened(k);
    for (const l of b.lines || []) if (open.has(l.materialId) && k.itemOf(l.materialId) && !st.order.includes(l.materialId)) st.order.push(l.materialId);
  }
  function ensure(k, st, d) {
    if (!st.init) {
      st.init = true;
      const draft = readDraft();
      if (draft) Object.assign(st, { partyId: draft.partyId || '', billId: draft.billId || '', values: draft.values || {}, order: draft.order || [] });
    }
    const sups = suppliers(d);
    if (!st.partyId || !sups.some((p) => p.id === st.partyId)) {
      const b = (d.toReceive || [])[0];
      st.partyId = b ? b.partyId : (sups[0] || {}).id || '';
      st.billId = b ? b.id : '';
      if (b) addBillItems(k, st, d, b.id);
    }
    const bills = billsOf(d, st.partyId);
    if (st.billId && !bills.some((b) => b.id === st.billId)) st.billId = (bills[0] || {}).id || '';
    if (!st.billId && bills.length && !k.has('wh.receiveEarly')) st.billId = bills[0].id;
    st.order = st.order.filter((id) => k.itemOf(id));
  }

  // ==================== Drawing ====================
  function html(k, d) {
    if (!d) return '';
    const st = S(k);
    ensure(k, st, d);
    const left = st.mode === 'return' ? returnCard(k, st) : k.has('wh.receive') ? noteCard(k, st, d) : noReceiveCard(k);
    const right = `<div class="stack">${st.mode === 'return' ? retSteps(k) : steps(k, st, d)}${noPrices(k, d)}${st.mode !== 'return' && k.has('wh.returns') ? retEntry(k) : ''}</div>`;
    return `<div class="g2 in-top">${left}${right}</div>
      ${k.seesPrices() && k.seesQty() ? matchIds(d, st).map((id) => matchCard(k, d, id)).join('') : ''}
      ${waitingCard(k, st, d)}
      ${toReceiveCard(k, d)}
      ${latestCard(k, st, d)}`;
  }

  // ---------- «إذن استلام» ----------
  function noteCard(k, st, d) {
    const { t, esc } = k;
    const sups = suppliers(d);
    const bills = billsOf(d, st.partyId);
    const early = k.has('wh.receiveEarly');
    const { lines, total } = formLines(st.values, st.order);
    const noBillWay = !bills.length && !early;
    const saved = st.lastNote ? savedRule(k, st.lastNote) : '';
    const items = st.order.map((mid) => itemBlock(k, st, mid)).join('');
    return `<div class="wcard in-note" id="in-note">
      <div class="whead"><h2>${esc(t('wh.in.note'))}<small>${esc(`${k.longDay(k.todayOf())}${sep(k)}${timeNow(k)}`)}</small></h2>${k.tag(t('wh.in.draft'))}</div>
      ${saved}
      ${k.atLine()}
      <div class="fg">
        <div><label class="f" for="in-party">${esc(t('wh.in.supplier'))}</label><select id="in-party" class="win in-sel" data-in-party>${sups.length ? sups.map((p) => `<option value="${esc(p.id)}"${p.id === st.partyId ? ' selected' : ''}>${esc(k.tr(p.name))}</option>`).join('') : `<option value="">${esc(t('wh.in.noSuppliers'))}</option>`}</select></div>
        <div><label class="f" for="in-bill">${esc(t('wh.in.bill'))}</label><select id="in-bill" class="win in-sel" data-in-bill>${bills.map((b) => `<option value="${esc(b.id)}"${b.id === st.billId ? ' selected' : ''}>${esc(billLabel(k, b))}</option>`).join('')}${early ? `<option value=""${!st.billId ? ' selected' : ''}>${esc(t('wh.in.noBillYet'))}</option>` : ''}${noBillWay ? `<option value="">${esc(t('wh.in.noBills'))}</option>` : ''}</select></div>
        <div><span class="f">${esc(t('wh.in.by'))}</span><span class="win dim in-by">${esc(myName(k))}</span></div>
      </div>
      ${noBillWay ? k.rule('⚑', esc(t('wh.in.noBillsRule')), 'warn') : ''}
      ${k.rule('ⓘ', t('wh.in.blind', { b: `<b>${esc(t('wh.in.blindB'))}</b>` }))}
      ${items || `<p class="muted small in-none">${esc(t(bills.length || early ? 'wh.in.addFirst' : 'wh.in.addFirstNoBill'))}</p>`}
      <div class="wtool in-add"><label class="wfind"><span aria-hidden="true">🔍</span><input type="search" class="in-find" data-in-find autocomplete="off" dir="auto" value="${esc(st.findQ || '')}" placeholder="${esc(t('wh.in.find'))}" aria-label="${esc(t('wh.in.find'))}"></label><button type="button" class="btn" data-in-scan>📷 ${esc(t('wh.scan.btn'))}</button></div>
      <div class="wrows in-found"${st.found.length ? '' : ' hidden'}>${foundHtml(k, st)}</div>
      <span class="f">${esc(t('wh.in.photo'))}</span>
      <div class="wacts in-photos">${st.photos.map((p, i) => `<span class="phot in-ph" style="background-image:url('${esc(p.url)}')"><button type="button" class="in-ph-x" data-in-photo-x="${i}" aria-label="${esc(t('wh.in.photoRemove'))}">✕</button></span>`).join('')}${st.photos.length < MAX_PHOTOS ? `<label class="phot add">+ ${esc(t('wh.in.photoAdd'))}<input type="file" accept="image/*" multiple data-in-photo hidden></label>` : ''}</div>
      <div class="in-foot"><span class="muted" data-in-total>${totalSaid(k, lines)}</span><div class="wacts"><button type="button" class="btn" data-in-draft>${esc(t('wh.in.saveDraft'))}</button><button type="button" class="btn btn-primary" data-in-save${noBillWay || !sups.length ? ' disabled' : ''}>${esc(t('wh.in.save'))}</button></div></div>
    </div>`;
  }
  // #223: «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة», as the lines' count (wh.lines.*); a part of one takes the last.
  const piecesSaid = (k, n) => k.t(`wh.in.pieces.${n === 1 ? 'one' : n === 2 ? 'two' : Number.isInteger(n) && n >= 3 && n <= 10 ? 'few' : 'many'}`, { n: k.num(n) });
  // Per unit: «١٢ قطعة، ٣٫٥ متر · ٤ سطور»; pieces alone as before; nothing yet: «٠ قطعة».
  const unitOfItem = (k) => (mid) => { const m = k.itemOf(mid); return (m && m.unit) || 'piece'; };
  const inUnitSaid = (k, u) => (u.unit === 'piece' ? piecesSaid(k, u.qty) : `${k.num(u.qty)} ${k.ar() ? k.unit(u.unit) : k.unit(u.unit).toLowerCase()}`);
  const totalSaid = (k, lines) => {
    const units = unitTotals(lines, unitOfItem(k));
    const said = units.length ? units.map((u) => inUnitSaid(k, u)).join(k.ar() ? '، ' : ', ') : piecesSaid(k, 0);
    return `<b>${k.esc(said)}</b>${k.esc(sep(k))}${k.esc(k.lines(lines.length))}`;
  };
  /** «الـ ١٢ قطعة بتدخل الرف…» only when every line is in pieces; else the words with no number. */
  const allPieces = (k, lines) => unitTotals(lines, unitOfItem(k)).every((u) => u.unit === 'piece');
  /** «🏷️ اطبع ملصقات»: the labels part prints one label per piece that arrived on the note (needs «يطبع ملصقات QR»). */
  const labelsBtn = (k, n, { icon = false } = {}) => (k.has('wh.labels') && n && n.id
    ? `<button type="button" class="btn btn-sm" data-in-labels="${k.esc(n.id)}" data-no="${k.esc(n.no || '')}"${icon ? ` aria-label="${k.esc(k.t('wh.in.labelsNo', { no: n.no || '' }))}"` : ''}>🏷️${icon ? '' : ` ${k.esc(k.t('wh.in.labels'))}`}</button>` : '');
  function savedRule(k, n) {
    const { t, esc } = k;
    const pieces = (n.lines || []).reduce((s, l) => s + (Number(l.qty) || 0), 0);
    const early = Number(n.noBill) || 0;
    const said = k.seesQty() ? t('wh.in.savedLine', { no: n.no, n: k.num(pieces) }) : t('wh.in.savedLineNoQty', { no: n.no });
    return `<div class="rule ok in-saved"><span aria-hidden="true">✓</span><span>${esc(said)}${early > 0 && k.seesQty() ? ` ${esc(t('wh.in.savedEarly', { n: k.num(early) }))}` : ''}</span><span class="wacts"><button type="button" class="btn btn-sm" data-in-print="${esc(n.id)}">🖨️ ${esc(t('wh.in.print'))}</button>${labelsBtn(k, n)}</span></div>`;
  }
  /** #216: the keypad: whole numbers for an item counted in pieces (the server refuses a part of one), a decimal point
   *  for metres, litres… (as «الجرد» and «المطابع والورش»). */
  const keypad = (unit) => (!unit || unit === 'piece' ? 'numeric' : 'decimal');
  /** One stock item in the form: its grid per colour (or one box), each colour's total. */
  function itemBlock(k, st, mid) {
    const { t, esc } = k;
    const m = k.itemOf(mid);
    if (!m) return '';
    const vals = st.values[mid] || {};
    const rows = colourRows(m.lines);
    const bad = new Set(st.bad || []);
    const input = (l, label) => {
      const key = keyOf(mid, l.id);
      const v = vals[l.id] == null ? '' : vals[l.id];
      return `<input class="in-q${bad.has(key) ? ' bad' : ''}" data-in-q="${esc(mid)}" data-v="${esc(l.id)}" inputmode="${keypad(m.unit)}" autocomplete="off" value="${esc(v)}" placeholder="${esc(k.num(0))}" aria-label="${esc(label)}">`;
    };
    const head = `<h3 class="in-ih"><span>${esc(m.name)}${m.productCode ? ` <span class="muted small">${k.code(String(m.productCode))}</span>` : ''}</span><button type="button" class="in-x" data-in-remove="${esc(mid)}" aria-label="${esc(t('wh.in.remove', { name: m.name }))}">✕</button></h3>`;
    if (!rows) {
      const l = (m.lines || []).find((x) => !x.gone && !x.unsplit) || { id: '' };
      return `<div class="in-item" data-in-item="${esc(mid)}">${head}<div class="in-one">${input(l, m.name)}<span class="muted">${esc(k.unit(m.unit))}</span></div></div>`;
    }
    // (Many colours: only the ones that arrived get their grid (picked from the chips, scanned, or already typed).)
    const many = rows.length > 2;
    const shown = new Set(st.shown[mid] || []);
    const typed = (r) => r.cells.some((l) => vals[l.id] != null && String(vals[l.id]).trim() !== '');
    const visible = many ? rows.filter((r) => shown.has(r.colorId) || typed(r)) : rows;
    const others = many ? rows.filter((r) => !visible.includes(r)) : [];
    const chips = others.length ? `<div class="in-cols"><span class="f">${esc(t(visible.length ? 'wh.in.colMore' : 'wh.in.colPick'))}</span><div class="wchips">${others.map((r) => `<button type="button" class="wchip in-col" data-in-col="${esc(keyOf(mid, r.colorId))}">${r.hex ? `<span class="sw" style="background:${esc(r.hex)}"></span>` : ''}${esc(r.color ? k.tr(r.color) : '')}</button>`).join('')}</div></div>` : '';
    const grids = visible.map((r) => {
      const sum = r.cells.reduce((s, l) => s + (qtyOf(vals[l.id]) || 0), 0);
      const cname = r.color ? k.tr(r.color) : '';
      const sw = r.hex ? `<span class="sw" style="background:${esc(r.hex)}"></span>` : '';
      return `<div class="grid-wrap"><table class="vg in-vg"><caption class="in-cap">${sw}${esc(cname)}</caption><tr><th class="c"></th>${r.cells.map((l) => `<th>${esc(l.size ? k.tr(l.size) : '')}</th>`).join('')}<th>${esc(t('wh.in.total'))}</th></tr>
        <tr><th class="c">${sw}${esc(cname)}</th>${r.cells.map((l) => `<td class="inp">${input(l, `${m.name} ${cname} ${l.size ? k.tr(l.size) : ''}`.trim())}</td>`).join('')}<td class="in-sum"><b data-in-sum="${esc(keyOf(mid, r.colorId))}">${k.num(sum)}</b></td></tr></table></div>`;
    }).join('');
    return `<div class="in-item" data-in-item="${esc(mid)}">${head}${grids}${chips}</div>`;
  }
  function foundHtml(k, st) {
    const open = opened(k);
    return st.found.map((m, i) => {
      const ok = open.has(m.materialId);
      return `<button type="button" class="wrow wh-pick${ok ? '' : ' in-off'}" data-in-pick="${i}"><span class="ico" aria-hidden="true">${k.KIND_ICO[(k.itemOf(m.materialId) || {}).kind] || '📦'}</span><div><b>${k.esc(m.name)}${m.line ? `${k.esc(sep(k))}${k.esc(m.line)}` : ''}</b><small>${ok ? k.code(m.code) : k.esc(k.t('wh.in.notOpenedShort'))}</small></div><span class="q">+</span></button>`;
    }).join('');
  }
  function noReceiveCard(k) {
    return `<div class="wcard in-note"><h2>${k.esc(k.t('wh.in.note'))}</h2>${k.rule('ⓘ', k.esc(k.t('wh.in.noReceive')))}</div>`;
  }

  // ---------- «بعد ما يتسجل» and the cards beside ----------
  const step1 = (k, total, lines) => (total > 0 && k.seesQty() && (!lines || allPieces(k, lines)) ? k.t('wh.in.step1', { n: k.num(total) }) : k.t('wh.in.step1Any'));
  function steps(k, st, d) {
    const { t, esc } = k;
    const { total, lines } = formLines(st.values, st.order);
    const bill = (d.toReceive || []).find((b) => b.id === st.billId);
    return `<div class="wcard"><h2>${esc(t('wh.in.once'))}</h2><ol class="wsteps">
      <li><i class="ok">${k.num(1)}</i><span data-in-step1>${esc(step1(k, total, lines))}</span></li>
      <li><i class="ok">${k.num(2)}</i><span>${esc(bill ? t('wh.in.step2', { bill: bill.no || t('wh.in.billNoNumber') }) : t('wh.in.step2Any'))}</span></li>
      <li><i class="ok">${k.num(3)}</i><span>${esc(t('wh.in.step3'))}</span></li></ol>
      ${st.lastNote && k.has('wh.labels') ? `<div class="in-labels"><p class="muted small in-p">${esc(t('wh.in.labelsStep', { no: st.lastNote.no }))}</p>${labelsBtn(k, st.lastNote)}</div>` : ''}</div>`;
  }
  function retSteps(k) {
    const { t, esc } = k;
    return `<div class="wcard"><h2>${esc(t('wh.in.once'))}</h2><ol class="wsteps">
      <li><i class="ok">${k.num(1)}</i><span>${esc(t('wh.in.retStep1'))}</span></li>
      <li><i class="ok">${k.num(2)}</i><span>${esc(t('wh.in.retStep2'))}</span></li>
      <li><i class="ok">${k.num(3)}</i><span>${esc(t('wh.in.retStep3'))}</span></li></ol></div>`;
  }
  /** «أمين المخزن مش بيشوف أسعار»: for the storekeeper himself, and for Management while the tick is off. */
  function noPrices(k, d) {
    const show = !k.seesPrices() || d.keeperPrices === false;
    if (!show) return '';
    return `<div class="wcard dash"><h3>${k.esc(k.t('wh.in.noPricesT'))}</h3><p class="muted small in-p">${k.esc(k.t('wh.in.noPrices'))}</p></div>`;
  }
  function retEntry(k) {
    const { t, esc } = k;
    return `<div class="wcard in-ret-entry"><h3>↩ ${esc(t('wh.in.ret'))}</h3><p class="muted small in-p">${esc(t('wh.in.retEntry'))}</p><button type="button" class="btn" data-in-mode="return">${esc(t('wh.in.retOpen'))}</button></div>`;
  }

  // ---------- «مطابقة الفاتورة على الاستلام» (Management & Finance) ----------
  /** W-76: «المورد هيبعت الباقي» recorded on this item of the bill (it left the books' «مستني منك»). */
  function waitedSaid(k, view, materialId) {
    const l = view && (view.lines || []).find((x) => x.materialId === materialId);
    if (!l || !l.waited) return '';
    return `<small class="in-waited">${k.esc(k.t('wh.in.mWaited', { when: k.when(l.waited.at) }))}</small>`;
  }
  const STATUS_CLS = { ok: 'ok', short: 'flag', over: 'flag', extra: 'flag', none: 'bad', settled: '' };
  function matchCard(k, d, billId) {
    const { t, esc } = k;
    const view = (d.toReceive || []).find((b) => b.id === billId) || null;
    const bill = d.bills[billId] || null;
    if (!view && !bill) return '';
    const m = matchRows(billId, { bill, view, notes: d.notes || [] });
    if (!m.nos.length || !m.rows.length) return '';
    const partyId = (bill && bill.partyId) || (view && view.partyId);
    const party = partyLabel(k, d, partyId);
    const no = (bill && bill.no) || (view && view.no) || t('wh.in.billNoNumber');
    const counted = m.nos.length === 1 ? t('wh.in.mCountedNo', { no: m.nos[0] }) : t('wh.in.mCounted');
    const money = (v) => (v == null ? '—' : esc(k.money(v)));
    const decide = k.can('payables');
    const rows = m.rows.map((r) => {
      const item = k.itemOf(r.materialId);
      const name = item ? item.name : r.materialId;
      const texts = r.texts.length > 1 || (r.texts[0] && r.texts[0].text && r.texts[0].text !== name) ? r.texts.map((x) => `${x.text || name} ${k.num(x.qty)}`).join(k.ar() ? '، ' : ' · ') : '';
      const sizes = r.sizes.length && (item && item.byVariant) ? sizesSaid(k, r.materialId, r.sizes) : '';
      const tagOf = {
        ok: k.tag(t('wh.in.mOk'), 'green'),
        short: `${k.tag(t('wh.in.mShort', { n: k.num(-r.diff) }), 'red')}<small>${esc(t('wh.in.mStillOut', { n: k.num(r.onTheWay) }))}</small>${waitedSaid(k, view, r.materialId)}`,
        none: `${k.tag(t('wh.in.mNone'), 'red')}${waitedSaid(k, view, r.materialId)}`,
        over: `${k.tag(t('wh.in.mOver', { n: k.num(r.diff) }), 'amber')}<small>${esc(t('wh.in.mOverSub'))}</small>`,
        extra: `${k.tag(t('wh.in.mExtra'), 'amber')}<small>${esc(t('wh.in.mOverSub'))}</small>`,
        settled: `${k.tag(t('wh.in.mSettled'))}<small>${esc(t('wh.in.mSettledSub'))}</small>`,
      }[r.status];
      const open = r.status === 'short' || r.status === 'none';
      return {
        cls: STATUS_CLS[r.status],
        cells: [`${esc(name)}${texts ? `<small>${esc(texts)}</small>` : ''}${sizes ? `<small>${esc(sizes)}</small>` : ''}`, r.billed > 0 ? k.num(r.billed) : '—', r.counted > 0 ? k.num(r.counted) : '—', tagOf,
          money(r.price), r.status === 'ok' || r.status === 'settled' ? '—' : money(r.gap),
          open && decide && r.price != null ? `<button type="button" class="btn btn-sm" data-in-decide="${esc(billId)}" data-m="${esc(r.materialId)}">${esc(t('wh.in.mDecide'))}</button>` : ''],
      };
    });
    const tt = m.totals;
    const diffSaid = tt.short > 0 ? t('wh.in.mShortN', { n: k.num(tt.short) }) : tt.over > 0 ? t('wh.in.mOverN', { n: k.num(tt.over) }) : t('wh.in.mAllOk');
    const anyShort = m.rows.some((r) => r.status === 'short' || r.status === 'none');
    const acts = `${anyShort ? `<button type="button" class="btn btn-sm" data-in-ask="${esc(billId)}">${esc(t('wh.in.mAsk'))}</button>` : ''}${k.can('payables') ? `<button type="button" class="btn btn-sm" data-in-editbill>${esc(t('wh.in.mEdit'))}</button>` : ''}`;
    return `<div class="wcard in-match" data-in-match="${esc(billId)}">
      <div class="whead"><h2>${esc(t('wh.in.mTitle'))} ${k.mgTag()}<small>${esc(t('wh.in.mSub', { no, party }))}</small></h2>${acts ? `<div class="wacts">${acts}</div>` : ''}</div>
      ${k.table([[t('wh.in.mLine')], [t('wh.in.mBilled'), 'n'], [counted, 'n'], [t('wh.in.mDiff'), 'n'], [t('wh.in.mPrice'), 'n'], [t('wh.in.mGap'), 'n'], ['', 'n']], rows,
        [esc(t('wh.in.total')), k.num(tt.billed), k.num(tt.counted), esc(diffSaid), '', tt.gap ? esc(k.money(tt.gap)) : '', ''])}
      ${anyShort ? `<div class="rule warn in-mrule"><span aria-hidden="true">⚑</span><span>${esc(t('wh.in.mRule', { n: k.num(tt.counted) }))}</span></div>` : ''}
    </div>`;
  }

  // ---------- «وصلت ومستنية فاتورة» ----------
  function waitingCard(k, st, d) {
    const { t, esc } = k;
    const list = d.waitingBill || [];
    if (!list.length || !(k.seesPrices() || k.has('wh.receive'))) return '';
    const rows = list.map((n) => {
      const lines = (n.lines || []).filter((l) => l.noBill == null || l.noBill > 1e-9);
      const pieces = lines.reduce((s, l) => s + (Number(l.noBill) || 0), 0);
      const mats = [...new Set(lines.map((l) => l.materialId))];
      const what = !k.seesQty() ? namesOf(k, lines) : mats.length === 1 ? t('wh.in.wPieces', { n: k.num(pieces), name: (k.itemOf(mats[0]) || {}).name || '' }) : k.linesSaid(lines.map((l) => ({ ...l, qty: l.noBill })), 2);
      const value = k.seesPrices() ? lines.reduce((s, l) => s + (Number(l.noBill) || 0) * (Number(l.price) || 0), 0) : null;
      const unitPrice = k.seesPrices() && lines.length === 1 && lines[0].price != null ? lines[0].price : null;
      const sub = [t('wh.in.wCounted', { day: k.day(n.date) }), value != null ? (unitPrice != null ? t('wh.in.wAtListed', { v: k.money(unitPrice) }) : t('wh.in.wAtListedAll', { v: k.money(value) })) : '', k.seesPrices() ? t('wh.in.wBooks') : ''].filter(Boolean).join(sep(k));
      const bills = billsOf(d, n.partyId);
      const acts = `${k.has('wh.receive') && bills.length ? `<button type="button" class="btn btn-sm" data-in-match-note="${esc(n.id)}">${esc(t('wh.in.wMatch'))}</button>` : ''}${k.can('payables') ? `<button type="button" class="btn btn-sm btn-dark" data-in-enterbill="${esc(n.id)}">${esc(t('wh.in.wEnter'))}</button>` : ''}`;
      return k.row(k.ico('📦', 'amber'), `${k.noteNo(n.no)}${esc(sep(k))}${esc(partyLabel(k, d, n.partyId))}${what ? `${esc(sep(k))}${esc(what)}` : ''}`, esc(sub), acts ? `<div class="wacts">${acts}</div>` : '');
    }).join('');
    return `<div class="wcard in-waiting"><div class="whead"><h2>${esc(t('wh.in.wTitle'))} ${k.seesPrices() ? k.mgTag() : ''}</h2></div><div class="wrows">${rows}</div></div>`;
  }

  // ---------- The bills still to receive ----------
  function toReceiveCard(k, d) {
    const { t, esc } = k;
    const list = d.toReceive || [];
    if (!list.length) return '';
    const rows = list.map((b) => {
      const names = (b.lines || []).map((l) => (k.itemOf(l.materialId) || {}).name || '').filter(Boolean).join(k.ar() ? '، ' : ', ');
      const sub = [k.day(b.date), names, (b.notes || []).length ? t('wh.in.rPart', { nos: b.notes.map((x) => k.ltr(x.no)).join(k.ar() ? '، ' : ', ') }) : ''].filter(Boolean).join(sep(k));
      return k.row(k.ico('🧾', (b.notes || []).length ? 'amber' : 'blue'), `<bdi class="l">${esc(b.no || t('wh.in.billNoNumber'))}</bdi>${esc(sep(k))}${esc(partyLabel(k, d, b.partyId))}`, esc(sub),
        k.has('wh.receive') ? `<div class="wacts"><button type="button" class="btn btn-sm${(b.notes || []).length ? '' : ' btn-dark'}" data-in-take="${esc(b.id)}">${esc(t((b.notes || []).length ? 'wh.in.rRest' : 'wh.todo.toReceiveGo'))}</button></div>` : '');
    }).join('');
    return `<div class="wcard in-toreceive"><div class="whead"><h2>${esc(t('wh.in.rTitle'))}<small>${esc(t('wh.in.rSub'))}</small></h2></div><div class="wrows">${rows}</div></div>`;
  }

  // ---------- The latest receipt notes ----------
  function latestCard(k, st, d) {
    const { t, esc } = k;
    const notes = d.notes || [];
    const shown = st.allNotes ? notes : notes.slice(0, 8);
    const cols = [[t('wh.col.note')], [t('wh.col.what')], [t('wh.col.by')], [t('wh.col.when')], [k.seesQty() ? t('wh.col.qty') : '', 'n'], ['', 'n in-acts']];
    const rows = shown.map((n) => {
      const pieces = (n.lines || []).reduce((s, l) => s + (Number(l.qty) || 0), 0);
      // (#294: a cancelled note stays in the list with the neutral «اتلغى», nothing to print or label.)
      const off = n.status === 'cancelled';
      const tag = off ? ` ${k.tag(t('wh.tr.st.cancelled'))}` : n.waiting ? ` ${k.tag(k.seesQty() ? t('wh.in.lWaitingN', { n: k.num(n.noBill) }) : t('wh.in.lWaiting'), 'amber')}` : '';
      // (#282, seen while drawing item 5: «+١٢» read left to right, its plus before the number in Arabic too.)
      return { cls: off ? 'in-void' : '', attrs: `data-in-row="${esc(n.id)}"`, cells: [`${k.noteNo(n.no)}${tag}`,
        esc(`${partyLabel(k, d, n.partyId)}${sep(k)}${k.seesQty() ? k.linesSaid(n.lines, 2) : namesOf(k, n.lines)}`), esc(k.who(n.by)), esc(k.when(n.at)), k.seesQty() ? `<bdi class="n in-qty" dir="ltr">+${esc(k.num(pieces))}</bdi>` : '',
        `${off ? '' : `<span class="wacts in-racts"><button type="button" class="btn btn-sm" data-in-print="${esc(n.id)}" aria-label="${esc(t('wh.in.printNo', { no: n.no }))}">🖨️</button>${labelsBtn(k, n, { icon: true })}</span>`}${noteActs(k, n)}`] };
    });
    return `<div class="wcard in-latest"><div class="whead"><h2>${esc(t('wh.in.lTitle'))}</h2>${notes.length > 8 ? `<button type="button" class="btn btn-sm" data-in-all>${esc(t(st.allNotes ? 'wh.in.lLess' : 'wh.in.lAll', { n: k.num(notes.length) }))}</button>` : ''}</div>
      ${rows.length ? k.table(cols, rows) : k.empty(t('wh.in.lNone'))}</div>`;
  }

  // ---------- #294 and card 22 (Management, 4 Dec 2026): «الغي الإذن» the same day, «اطلب تصحيح» after ----------
  /**
   * Under a receipt row's print and labels buttons, for the person who recorded it (and records receipts): «الغي الإذن»
   * the same day while Finance hasn't matched it, else greyed with its reason (the matched one first); on their older
   * note, not matched and nothing of it used, «اطلب تصحيح», or while one waits the amber «التصحيح مستني الإدارة» with
   * «اسحب الطلب». Not for Management (his own change needs no approval: no picture of it) nor for whoever doesn't see
   * quantities (the form shows what was recorded; its blind label waits for its picture). A cancelled note: nothing.
   */
  function noteActs(k, n) {
    const { t, esc } = k;
    if (!k.has('wh.receive') || !n.own || n.status === 'cancelled') return '';
    const can = Boolean(n.sameDay && !n.billMatched);
    const why = n.billMatched ? t('wh.note.matched') : !n.sameDay ? t('wh.note.oldDay') : '';
    const parts = [`<button type="button" class="btn in-nbtn" data-in-cancel="${esc(n.id)}"${can ? '' : ' disabled'}>${esc(t('wh.note.cancel'))}</button>`];
    if (!can && why) parts.push(`<small class="in-why">${esc(why)}</small>`);
    if (n.fix) parts.push(`<span class="in-fixw">${k.tag(t('wh.note.fixWaiting'), 'amber')}</span>`, `<button type="button" class="btn in-nbtn" data-in-withdraw="${esc(n.fix.id)}" data-note="${esc(n.id)}">${esc(t('apv.withdraw'))}</button>`);
    else if (!n.sameDay && !n.billMatched && !n.used && k.seesQty() && !k.owner()) parts.push(`<button type="button" class="btn in-nbtn" data-in-fix="${esc(n.id)}">${esc(t('wh.note.fix'))}</button>`);
    return `<div class="in-nacts">${parts.join('')}</div>`;
  }
  let asking = false;
  /** A value from the data inside a sentence, kept in its own direction (an Arabic name in an English line). */
  const iso = (s) => `⁨${s}⁩`;
  /** The page's own question or small form (dialog.ask-form), with «المخزن»'s buttons; gone once closed. */
  function sheet(html, labelId) {
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form whm in-ask';
    dlg.setAttribute('aria-labelledby', labelId);
    dlg.innerHTML = html;
    document.body.appendChild(dlg);
    return dlg;
  }
  const backTo = (sel) => { const b = document.querySelector(`#wh-root ${sel}`); if (b && !b.disabled) b.focus({ preventScroll: true }); };
  /** «الغي الإذن»: one question («لا، سيبه» has the keyboard); a refusal is said inside it, nothing changed. */
  function cancelNote(k, d, id) {
    const { t, esc } = k;
    const n = (d.notes || []).find((x) => x.id === id);
    if (!n || asking) return Promise.resolve();
    asking = true;
    return new Promise((resolve) => {
      const dlg = sheet(`<form method="dialog">
        <p class="in-ask-q" id="in-ask-q">${esc(t('wh.note.cancelAsk', { no: k.ltr(n.no) }))}</p>
        <p class="ask-form-msg small" role="alert" hidden></p>
        <div class="row ask-form-btns"><button class="btn btn-primary" type="button" data-in-ask-ok>${esc(t('wh.tr.cancelOk'))}</button><button class="btn" type="button" data-in-ask-no>${esc(t('apv.keep'))}</button></div>
      </form>`, 'in-ask-q');
      const msg = dlg.querySelector('.ask-form-msg');
      const ok = dlg.querySelector('[data-in-ask-ok]');
      let sending = false;
      const end = (focus) => { try { dlg.close(); } catch (e) { /* closed */ } dlg.remove(); asking = false; resolve(); if (focus) backTo(`[data-in-cancel="${CSS.escape(id)}"]`); };
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!sending) end(true); });
      dlg.addEventListener('click', async (e) => {
        if (e.target.closest('[data-in-ask-no]')) { if (!sending) end(true); return; }
        if (!e.target.closest('[data-in-ask-ok]') || sending) return;
        sending = true;
        ok.disabled = true;
        msg.hidden = true;
        try {
          await k.api(`/api/admin/warehouse/receipts/${encodeURIComponent(id)}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
          end(false);
          k.toast(t('wh.note.cancelled', { no: k.ltr(n.no) }));
          await k.reloadHome();
          await k.refresh();
        } catch (err) {
          sending = false;
          ok.disabled = false;
          if (err && err.status === 401) return void end(false);
          msg.textContent = (err && err.message) || '';
          msg.hidden = false;
        }
      });
      dlg.showModal();
      dlg.querySelector('[data-in-ask-no]').focus();
    });
  }
  /**
   * «اطلب تصحيح» (card 22): «تصحيح IN-…», the supplier and the day, one box per line of the note in its order (what was
   * recorded in it), «إيه الغلط؟» and its hint; «ابعت للإدارة» sends it to «الموافقات» (the dashboard's «اتبعت للإدارة
   * للموافقة: …»). The server checks it all; a refusal or a failed send is said inside, and what was typed stays.
   */
  function fixNote(k, d, id) {
    const { t, esc } = k;
    const n = (d.notes || []).find((x) => x.id === id);
    if (!n || asking) return Promise.resolve();
    asking = true;
    const lines = n.lines || [];
    // (The number as the page's boxes show it: its digits, no thousands mark, which a box doesn't read back.)
    const fmt = new Intl.NumberFormat(k.ar() ? 'ar-EG' : 'en-US', { useGrouping: false, maximumFractionDigits: 3 });
    return new Promise((resolve) => {
      const dlg = sheet(`<form method="dialog" novalidate>
        <h3 id="in-fix-t">${esc(t('wh.fix.title', { no: k.ltr(n.no) }))}</h3>
        <p class="muted">${esc(t('wh.fix.note', { party: iso(partyLabel(k, d, n.partyId)), day: k.day(n.date) }))}</p>
        ${lines.map((l, i) => `<label class="field" for="in-fix-${i}"><span>${esc(t('wh.fix.line', { name: iso(k.lineName(l.materialId, l.variantId) || l.materialId), n: k.num(l.qty) }))}</span><input id="in-fix-${i}" class="in-fix-q" data-in-fix-q="${i}" type="text" inputmode="${keypad((k.itemOf(l.materialId) || {}).unit)}" autocomplete="off" maxlength="20" value="${esc(fmt.format(Number(l.qty) || 0))}"></label>`).join('')}
        <label class="field" for="in-fix-why"><span>${esc(t('wh.fix.why'))}</span><textarea id="in-fix-why" rows="3" maxlength="300" dir="auto"></textarea></label>
        <p class="muted small in-fix-hint">${esc(t('wh.fix.zeroHint'))}</p>
        <p class="ask-form-msg small" role="alert" hidden></p>
        <div class="row ask-form-btns"><button class="btn btn-primary" type="submit" data-in-fix-send>${esc(t('wh.fix.send'))}</button><button class="btn" type="button" data-in-ask-no>${esc(t('me.cancel'))}</button></div>
      </form>`, 'in-fix-t');
      dlg.classList.add('in-fix');
      const msg = dlg.querySelector('.ask-form-msg');
      const send = dlg.querySelector('[data-in-fix-send]');
      let sending = false;
      const end = (focus) => { try { dlg.close(); } catch (e) { /* closed */ } dlg.remove(); asking = false; resolve(); if (focus) backTo(`[data-in-fix="${CSS.escape(id)}"]`); };
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!sending) end(true); });
      dlg.querySelector('[data-in-ask-no]').addEventListener('click', () => { if (!sending) end(true); });
      dlg.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (sending) return;
        // (A number as any box reads it, else what was typed: the server refuses it, and says so.)
        const body = { no: n.no, lines: lines.map((l, i) => {
          const raw = dlg.querySelector(`[data-in-fix-q="${i}"]`).value;
          const q = k.qtyOf(raw);
          return { materialId: l.materialId, variantId: l.variantId || '', qty: q === undefined ? String(raw) : q };
        }), why: dlg.querySelector('#in-fix-why').value.trim() };
        sending = true;
        send.disabled = true;
        msg.hidden = true;
        try {
          await k.api(`/api/admin/warehouse/receipts/${encodeURIComponent(id)}/fix`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          end(false);
          await k.reloadHome();
          await k.refresh();
        } catch (err) {
          // (Sent: the dashboard said «اتبعت للإدارة للموافقة: …», or «مستني الإدارة بالفعل» for the same one again.)
          if (k.sentForApproval(err)) { end(false); await k.refresh(); return; }
          sending = false;
          send.disabled = false;
          if (err && err.status === 401) return void end(false);
          msg.textContent = (err && err.message) || '';
          msg.hidden = false;
        }
      });
      dlg.showModal();
      const first = dlg.querySelector('[data-in-fix-q]') || dlg.querySelector('textarea');
      if (first) { first.focus(); if (first.select) first.select(); }
    });
  }
  /** «اسحب الطلب»: today's question for a team request, then the request is withdrawn and the row is back as it was. */
  async function withdrawFix(k, d, approvalId, noteId) {
    const { t } = k;
    const n = (d.notes || []).find((x) => x.id === noteId);
    if (!n || !n.fix || asking || !(window.AdminCoupons && window.AdminCoupons.ask)) return;
    asking = true;
    try {
      const yes = await window.AdminCoupons.ask({ title: t('apv.withdrawAsk'), text: t('apv.withdrawText', { summary: k.tr(n.fix.summary) }), ok: t('apv.withdrawOk'), cancel: t('apv.keep') });
      if (yes !== 'ok') return void backTo(`[data-in-withdraw="${CSS.escape(approvalId)}"]`);
      await k.api(`/api/admin/approvals/${encodeURIComponent(approvalId)}`, { method: 'DELETE' });
      k.toast(t('apv.done.cancelled'));
    } catch (err) {
      if (!err || err.status !== 401) k.toast((err && err.message) || '', 'error');
    } finally {
      asking = false;
    }
    await k.refresh();
  }

  // ---------- «مرتجع من عميل» ----------
  function returnCard(k, st) {
    const { t, esc } = k;
    const r = st.ret;
    const items = r.items || [];
    const it = items.find((x) => x.itemId === r.itemId) || null;
    let body = '';
    if (r.looking) body = `<p class="muted">${esc(t('wh.loading'))}</p>`;
    else if (r.items && !items.length) body = k.rule('ⓘ', esc(t(k.can('orders.view') ? 'wh.in.retNone' : 'wh.in.retNoneKeeper')), 'warn');
    else if (items.length) {
      const pick = items.length > 1 ? `<div class="in-ret-items" role="radiogroup" aria-label="${esc(t('wh.in.retWhich'))}">${items.map((x) => `<label class="in-ret-it${x.itemId === r.itemId ? ' on' : ''}"><input type="radio" name="in-ret-item" value="${esc(x.itemId)}" data-in-ret-item${x.itemId === r.itemId ? ' checked' : ''}><span><b>${esc(k.tr(x.productName))}</b><small>${k.code(x.orderNo)} ${x.shipped ? k.tag(t('wh.in.retCan'), 'green') : k.tag(t('wh.in.retNotYet'), 'red')}</small></span></label>`).join('')}</div>` : '';
      body = `${pick}${it ? retItem(k, st, it) : ''}`;
    }
    const lr = r.lastNote ? `<div class="rule ok in-saved"><span aria-hidden="true">✓</span><span>${esc(t('wh.in.retSaved', { no: r.lastNote.no }))}</span></div>` : '';
    return `<div class="wcard in-note in-ret" id="in-note">
      <div class="whead"><h2>${esc(t('wh.in.ret'))}<small>${esc(`${k.longDay(k.todayOf())}${sep(k)}${timeNow(k)}`)}</small></h2><div class="wacts">${k.tag(t('wh.in.draft'))}<button type="button" class="btn btn-sm" data-in-mode="receipt">${esc(t('wh.in.retBack'))}</button></div></div>
      ${lr}
      ${k.atLine()}
      <div class="fg two">
        <div><label class="f" for="in-ret-q">${esc(t('wh.in.retOrder'))}</label><div class="in-ret-find"><input id="in-ret-q" class="win in-in" data-in-ret-q autocomplete="off" dir="ltr" value="${esc(r.q || '')}" placeholder="POD-1324"><button type="button" class="btn" data-in-ret-find>${esc(t('wh.in.retFind'))}</button></div></div>
        <div><span class="f">${esc(t('wh.in.by'))}</span><span class="win dim in-by">${esc(myName(k))}</span></div>
      </div>
      ${k.rule('ⓘ', esc(t('wh.in.retRule')))}
      ${body}
    </div>`;
  }
  function retItem(k, st, it) {
    const { t, esc } = k;
    const r = st.ret;
    const lines = it.lines || [];
    const qty = k.seesQty();
    // (W-95, picture docs/blanks-supplies/returns.html step 1: a printed piece can't go back to the blanks: it waits.)
    const sel = (key) => (it.made ? `<span class="in-to in-to-made" data-in-ret-decide><span class="off" aria-disabled="true">${esc(t('wh.in.retToBlank'))} <small>${esc(t('wh.in.retToBlankWhy'))}</small></span><b class="on">✓ ${esc(t('wh.in.retTo.decide'))}</b></span>` : `<select class="win in-sel in-to" data-in-ret-to="${esc(key)}" aria-label="${esc(t('wh.in.retTo'))}"><option value="">${esc(t('wh.in.retPick'))}</option>${['stock', 'waste', 'sample'].map((x) => `<option value="${x}"${r.to[key] === x ? ' selected' : ''}>${esc(t(`wh.in.retTo.${x}`))}</option>`).join('')}</select>`);
    const rows = lines.map((l) => {
      const key = keyOf(l.materialId, l.variantId);
      const nm = k.tr(l.name) || k.lineName(l.materialId, l.variantId);
      return { cells: [`${esc(nm)}${l.code ? `<small>${k.code(l.code)}</small>` : ''}`, ...(qty ? [k.num(l.qty)] : []), `<input class="win in-in in-rq${(r.bad || []).includes(key) ? ' bad' : ''}" data-in-ret-qty="${esc(key)}" inputmode="${keypad((k.itemOf(l.materialId) || {}).unit)}" autocomplete="off" value="${esc(r.values[key] == null ? '' : r.values[key])}" placeholder="${esc(k.num(0))}" aria-label="${esc(t('wh.in.retBackQty', { name: nm }))}">`, sel(key)] };
    });
    const cols = [[t('wh.col.item')], ...(qty ? [[t('wh.in.retUsed'), 'n']] : []), [t('wh.in.retBackCol'), 'n'], [t('wh.in.retTo')]];
    const earlier = (it.notes || []).map((n) => `${k.noteNo(n.no)} ${esc(k.day(n.date))}: ${esc((n.lines || []).map((l) => `${k.tr(l.name)}${l.qty != null && k.seesQty() ? ` ×${k.num(l.qty)}` : ''} ${t(`wh.in.retTo.${l.to}`)}`).join(k.ar() ? '، ' : ', '))}`).join('<br>');
    const { total } = returnLines(lines, r.values, r.to);
    return `<div class="in-ret-body">
      <h3>${esc(k.tr(it.productName))} <span class="muted small">${k.code(it.orderNo)}</span></h3>
      ${it.shipped ? '' : k.rule('⚑', esc(t('wh.in.retNotShipped')), 'bad')}
      ${it.made && lines.length ? k.rule('ⓘ', esc(t('wh.in.retMade')), 'warn') : ''}
      ${lines.length ? k.table(cols, rows) : k.rule('ⓘ', esc(t('wh.in.retNothing')))}
      ${earlier ? `<p class="muted small in-p">${esc(t('wh.in.retEarlier'))}<br>${earlier}</p>` : ''}
      ${lines.length ? `<label class="f" for="in-ret-why">${esc(t('wh.in.retWhy'))}</label><input id="in-ret-why" class="win in-in" data-in-ret-why maxlength="200" dir="auto" value="${esc(r.reason || '')}" placeholder="${esc(t('wh.in.retWhyPh'))}">` : ''}
      ${!lines.length ? '' : `<div class="in-foot"><span class="muted" data-in-ret-total>${qty ? `<b>${esc(piecesSaid(k, total))}</b>` : ''}</span><div class="wacts"><button type="button" class="btn btn-primary" data-in-ret-save${!it.shipped || !lines.length ? ' disabled' : ''}>${esc(t('wh.in.retSave'))}</button></div></div>`}
    </div>`;
  }
  /** The order's items: from the warehouse's own notes (issues name the item and its order), and for whoever sees orders, the order itself. */
  async function findOrder(k, q) {
    const ids = [];
    const add = (id) => { if (id && !ids.includes(id)) ids.push(id); };
    try {
      const out = await k.api('/api/admin/warehouse/out');
      for (const n of out.notes || []) {
        if (n.itemId && sameOrder(n.orderNo, q)) add(n.itemId);
        // (One note for several orders, W-67: the orders are under `items`, QA of 3 Dec 2026.)
        for (const x of n.items || []) if (x && x.itemId && sameOrder(x.orderNo, q)) add(x.itemId);
      }
      for (const u of out.usedWithoutNote || []) if (sameOrder(u.orderNo, q)) add(u.itemId);
      // (Done with no slip, picture ni-w2, W-96: no longer under «اتصرف بدون إذن».)
      for (const u of out.noSlip || []) if (sameOrder(u.orderNo, q)) add(u.itemId);
    } catch (e) { /* the orders' own list below */ }
    if (k.can('orders.view')) {
      try {
        const s = await k.api(`/api/admin/search?q=${encodeURIComponent(q)}`);
        const hit = (s.orders || []).filter((o) => sameOrder(o.number, q)).slice(0, 3);
        if (hit.length) {
          const full = await k.api(`/api/admin/orders?ids=${hit.map((o) => encodeURIComponent(o.id)).join(',')}`);
          for (const o of full.orders || []) for (const it of o.items || []) add(it.id);
        }
      } catch (e) { /* the warehouse's notes alone */ }
    }
    const items = [];
    for (const id of ids.slice(0, 12)) {
      try { items.push(await k.api(`/api/admin/warehouse/returns?itemId=${encodeURIComponent(id)}`)); } catch (e) { /* gone */ }
    }
    return items;
  }

  // ==================== After drawing, and events ====================
  function after(root, k) {
    const st = S(k);
    if (st.focus) {
      const cut = st.focus.indexOf('|');
      const mid = st.focus.slice(0, cut);
      const vid = st.focus.slice(cut + 1);
      const el = [...root.querySelectorAll('[data-in-q]')].find((x) => x.dataset.inQ === mid && x.dataset.v === (vid || ''));
      st.focus = null;
      if (el) { el.focus(); el.select(); el.scrollIntoView({ block: 'center' }); }
    }
    if (st.focusFind) { st.focusFind = false; const f = root.querySelector('[data-in-find]'); if (f) f.focus(); }
    // (Once drawn with its data: brought into view, then the page goes back to its usual order.)
    if (st.focusBill && root.querySelector('.in-top')) {
      const card = [...root.querySelectorAll('[data-in-match]')].find((x) => x.dataset.inMatch === st.focusBill);
      st.focusBill = null;
      st.focusParty = null;
      if (card) card.scrollIntoView({ block: 'start' });
    }
  }
  /** Adds a stock item to the form (a line picked: its box gets the focus). */
  function showColour(st, mid, colorId) {
    const list = (st.shown[mid] ||= []);
    if (!list.includes(colorId)) list.push(colorId);
  }
  function addItem(k, materialId, variantId = '') {
    const st = S(k);
    const m = k.itemOf(materialId);
    if (!m) return;
    if (!opened(k).has(materialId)) return void k.toast(k.t('wh.in.notOpened', { name: m.name }), 'error');
    if (!st.order.includes(materialId)) st.order.push(materialId);
    const lines = (m.lines || []).filter((l) => !l.gone && !l.unsplit);
    const picked = lines.find((l) => l.id === variantId);
    if (picked && picked.colorId) showColour(st, materialId, picked.colorId);
    st.focus = picked ? keyOf(materialId, picked.id) : (colourRows(lines) || []).length > 2 ? null : keyOf(materialId, (lines[0] || {}).id || '');
    st.found = [];
    st.findQ = '';
    k.render();
  }
  function updateTotals(root, k) {
    const st = S(k);
    for (const b of root.querySelectorAll('[data-in-sum]')) {
      const [mid, colorId] = b.dataset.inSum.split('|');
      const m = k.itemOf(mid);
      const vals = st.values[mid] || {};
      b.textContent = k.num(((m && m.lines) || []).filter((l) => (l.colorId || '') === (colorId || '')).reduce((s, l) => s + (qtyOf(vals[l.id]) || 0), 0));
    }
    const { lines, total } = formLines(st.values, st.order);
    const el = root.querySelector('[data-in-total]');
    if (el) el.innerHTML = totalSaid(k, lines);
    const s1 = root.querySelector('[data-in-step1]');
    if (s1) s1.textContent = step1(k, total, lines);
  }
  async function look(k, q) {
    const st = S(k);
    const my = ++findSeq;
    const box = document.querySelector('#wh-root .in-found');
    if (String(q || '').trim().length < 2) { st.found = []; if (box) { box.hidden = true; box.innerHTML = ''; } return; }
    try {
      const r = await k.api(`/api/admin/warehouse/scan?q=${encodeURIComponent(q)}&lang=${k.ar() ? 'ar' : 'en'}`);
      if (my !== findSeq) return;
      st.found = (r.matches || []).slice(0, 8);
      if (box) {
        box.hidden = false;
        box.innerHTML = st.found.length ? foundHtml(k, st) : `<p class="muted small in-p in-nofind">${k.esc(k.t('wh.scan.none'))}</p>`;
      }
    } catch (e) { if (my === findSeq && box) { box.hidden = false; box.innerHTML = `<p class="muted small in-p">${k.esc(e.message)}</p>`; } }
  }

  async function save(k, d) {
    const st = S(k);
    const { lines, bad } = formLines(st.values, st.order);
    st.bad = bad;
    if (bad.length) { k.render(); return void k.toast(k.t('wh.in.badQty'), 'error'); }
    if (!lines.length) return void k.toast(k.t('wh.in.empty'), 'error');
    if (!st.partyId) return void k.toast(k.t('wh.in.pickSupplier'), 'error');
    st.saving = true;
    const r = await k.send('/api/admin/warehouse/receipts', { partyId: st.partyId, ...(st.billId ? { billId: st.billId } : {}), lines, ...k.placeBody() });
    if (!r || !r.note) { st.saving = false; return; }
    const note = r.note;
    // (The photos of the delivery note, once the note has its number.)
    let failed = null;
    for (const p of st.photos) {
      try { await k.api(`/api/admin/warehouse/notes/${encodeURIComponent(note.id)}/photos`, { method: 'POST', headers: { 'Content-Type': p.file.type || 'image/jpeg' }, body: p.file }); } catch (e) { failed = e; break; }
    }
    for (const p of st.photos) { try { URL.revokeObjectURL(p.url); } catch (e) { /* gone */ } }
    Object.assign(st, { values: {}, order: [], shown: {}, photos: [], bad: [], found: [], findQ: '', lastNote: note, saving: false, partyId: '', billId: '' });
    clearDraft();
    k.toast(k.t('wh.in.saved', { no: note.no }));
    if (failed) k.toast(k.t('wh.in.photosFailed', { why: failed.message }), 'error');
    await k.reloadHome();
    await k.refresh();
    const top = document.getElementById('in-note');
    if (top) top.scrollIntoView({ block: 'start' });
  }
  /** «سجّل»: the decision on a bill's shortage: the supplier sends the rest, or the bill is cut to what arrived. */
  async function decide(k, d, billId, materialId) {
    const { t } = k;
    const view = (d.toReceive || []).find((b) => b.id === billId) || null;
    const bill = d.bills[billId] || null;
    const r = matchRows(billId, { bill, view, notes: d.notes || [] }).rows.find((x) => x.materialId === materialId);
    if (!r || !(r.gapQty > 0) || r.price == null) return;
    const name = (k.itemOf(materialId) || {}).name || '';
    const no = (bill && bill.no) || (view && view.no) || t('wh.in.billNoNumber');
    const amount = round2(r.gapQty * r.price);
    const v = await k.ask({
      title: t('wh.in.dTitle', { name }),
      note: t('wh.in.dNote', { n: k.num(r.gapQty), no }),
      fields: [{ key: 'way', label: t('wh.in.dWay'), type: 'select', value: 'wait', options: [{ value: 'wait', label: t('wh.in.dWait') }, { value: 'cut', label: t('wh.in.dCut', { v: k.money(amount) }) }] }],
      ok: t('wh.in.dOk'),
    });
    if (!v) return;
    if (v.way !== 'cut') {
      // (W-76: recorded, so the line leaves the books' «مستني منك»; the bill stays on the list until the rest is counted.)
      const w = await k.send(`/api/admin/warehouse/bills/${encodeURIComponent(billId)}/wait`, { materialId });
      if (!w) return;
      k.toast(t('wh.in.dWaiting'));
      await k.refresh();
      return;
    }
    const text = t('wh.in.dText', { no, name, n: k.num(r.gapQty) });
    const res = await k.send('/api/admin/supplier-returns', { partyId: (bill && bill.partyId) || view.partyId, amount, date: k.todayOf(), text, materialId, qty: r.gapQty });
    if (!res) return;
    k.toast(t('wh.in.dDone', { v: k.money(amount) }));
    await k.reloadHome();
    await k.refresh();
  }
  function askSupplier(k, d, billId) {
    const view = (d.toReceive || []).find((b) => b.id === billId) || null;
    const bill = d.bills[billId] || null;
    const rows = matchRows(billId, { bill, view, notes: d.notes || [] }).rows.filter((r) => (r.status === 'short' || r.status === 'none') && r.gapQty > 0);
    const partyId = (bill && bill.partyId) || (view && view.partyId);
    const info = d.partyInfo[partyId] || {};
    const no = (bill && bill.no) || (view && view.no) || '';
    const list = rows.map((r) => `- ${(k.itemOf(r.materialId) || {}).name || ''}: ${k.num(r.gapQty)}`).join('\n');
    const known = ((d.parties || []).find((p) => p.id === partyId) || {}).phone;
    k.whatsapp(`${k.t('wh.in.waHello', { no })}\n${list}\n${k.t('wh.in.waThanks')}`, info.whatsapp || info.phone || known || '');
  }
  async function matchNote(k, d, noteId) {
    const { t } = k;
    const n = (d.waitingBill || []).find((x) => x.id === noteId);
    if (!n) return;
    const bills = billsOf(d, n.partyId);
    if (!bills.length) return;
    const v = await k.ask({
      title: t('wh.in.wMatchT', { no: n.no }),
      note: t('wh.in.wMatchNote'),
      fields: [{ key: 'bill', label: t('wh.in.bill'), type: 'select', value: bills[0].id, options: bills.map((b) => ({ value: b.id, label: billLabel(k, b) })) }],
      ok: t('wh.in.wMatch'),
    });
    if (!v || !v.bill) return;
    const r = await k.send(`/api/admin/warehouse/receipts/${encodeURIComponent(noteId)}/match`, { billId: v.bill });
    if (!r) return;
    const q = (r.matched || []).reduce((s, x) => s + (Number(x.qty) || 0), 0);
    k.toast(k.seesQty() ? t('wh.in.wMatched', { n: k.num(q), no: n.no }) : t('wh.in.wMatchedNoQty', { no: n.no }));
    await k.reloadHome();
    await k.refresh();
  }
  function printNote(k, d, id) {
    const { t, esc } = k;
    const st = S(k);
    const n = (d.notes || []).find((x) => x.id === id) || (st.lastNote && st.lastNote.id === id ? st.lastNote : null);
    if (!n) return;
    const bill = (n.bills || [])[0] ? ((d.toReceive || []).find((b) => b.id === n.bills[0]) || d.bills[n.bills[0]] || null) : null;
    const rows = (n.lines || []).map((l) => {
      const m = k.itemOf(l.materialId);
      const line = k.lineOf(m, l.variantId);
      return `<tr><td>${esc(m ? m.name : '')}</td><td>${esc(k.linePart(line))}</td><td><bdi class="l">${esc((line && line.code) || '')}</bdi></td><td class="n">${k.seesQty() ? esc(k.num(l.qty)) : ''}</td></tr>`;
    }).join('');
    k.print(`<div class="paper">
      <div class="ph"><div><span class="logo">${esc(t('wh.in.pShop'))}</span><b>${esc(t('wh.in.note'))} ${k.noteNo(n.no)}</b><small>${esc(k.longDay(n.date))}</small></div><div class="muted small">${esc(t('wh.in.supplier'))}: ${esc(partyLabel(k, d, n.partyId))}${bill ? `<br>${esc(t('wh.in.bill'))}: <bdi class="l">${esc(bill.no || '')}</bdi>` : ''}</div></div>
      <table class="wt"><thead><tr><th>${esc(t('wh.col.item'))}</th><th>${esc(t('wh.in.pLine'))}</th><th>${esc(t('wh.col.code'))}</th><th class="n">${esc(t('wh.col.qty'))}</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="sig"><div>${esc(t('wh.in.pGot'))}<br>${esc(k.who(n.by))}</div><div>${esc(t('wh.in.pGave'))}</div></div>
    </div>`, { title: `${t('wh.in.note')} ${n.no}` });
  }

  async function click(e, k, d) {
    if (!d) return false;
    const st = S(k);
    const el = (sel) => e.target.closest(sel);
    let b;
    if ((b = el('[data-in-mode]'))) {
      st.mode = b.dataset.inMode === 'return' ? 'return' : 'receipt';
      k.render();
      const top = document.getElementById('in-note');
      if (top) top.scrollIntoView({ block: 'start' });
      if (st.mode === 'return') { const q = document.getElementById('in-ret-q'); if (q) q.focus({ preventScroll: true }); }
      return true;
    }
    if ((b = el('[data-in-pick]'))) { const m = st.found[Number(b.dataset.inPick)]; if (m) addItem(k, m.materialId, m.variantId); return true; }
    if (el('[data-in-scan]')) {
      const m = await k.scan({ title: k.t('wh.in.scanTitle') });
      if (m) addItem(k, m.materialId, m.variantId);
      return true;
    }
    if ((b = el('[data-in-col]'))) {
      const [mid, colorId] = b.dataset.inCol.split('|');
      showColour(st, mid, colorId);
      const first = ((k.itemOf(mid) || {}).lines || []).find((l) => !l.gone && !l.unsplit && (l.colorId || '') === colorId);
      if (first) st.focus = keyOf(mid, first.id);
      k.render();
      return true;
    }
    if ((b = el('[data-in-remove]'))) {
      const mid = b.dataset.inRemove;
      st.order = st.order.filter((x) => x !== mid);
      delete st.values[mid];
      delete st.shown[mid];
      k.render();
      return true;
    }
    if ((b = el('[data-in-photo-x]'))) {
      const [p] = st.photos.splice(Number(b.dataset.inPhotoX), 1);
      if (p) { try { URL.revokeObjectURL(p.url); } catch (x) { /* gone */ } }
      k.render();
      return true;
    }
    if (el('[data-in-draft]')) {
      const ok = writeDraft(st);
      k.toast(k.t(ok ? 'wh.in.draftSaved' : 'wh.in.draftNot'), ok ? undefined : 'error');
      return true;
    }
    if (el('[data-in-save]')) { if (!st.saving) await save(k, d); return true; }
    if ((b = el('[data-in-take]'))) {
      const bill = (d.toReceive || []).find((x) => x.id === b.dataset.inTake);
      if (bill) {
        Object.assign(st, { mode: 'receipt', partyId: bill.partyId, billId: bill.id });
        addBillItems(k, st, d, bill.id);
        k.render();
        const top = document.getElementById('in-note');
        if (top) top.scrollIntoView({ block: 'start' });
      }
      return true;
    }
    if ((b = el('[data-in-cancel]'))) { if (!b.disabled) await cancelNote(k, d, b.dataset.inCancel); return true; }
    if ((b = el('[data-in-fix]'))) { await fixNote(k, d, b.dataset.inFix); return true; }
    if ((b = el('[data-in-withdraw]'))) { await withdrawFix(k, d, b.dataset.inWithdraw, b.dataset.note); return true; }
    if ((b = el('[data-in-print]'))) { printNote(k, d, b.dataset.inPrint); return true; }
    if ((b = el('[data-in-labels]'))) { k.open('qr', { noteId: b.dataset.inLabels, noteNo: b.dataset.no || '' }); return true; }
    if (el('[data-in-all]')) { st.allNotes = !st.allNotes; k.render(); return true; }
    if ((b = el('[data-in-decide]'))) { await decide(k, d, b.dataset.inDecide, b.dataset.m); return true; }
    if ((b = el('[data-in-ask]'))) { askSupplier(k, d, b.dataset.inAsk); return true; }
    if ((b = el('[data-in-enterbill]')) && b.dataset.inEnterbill && window.AdminFinance && typeof window.AdminFinance.billForNote === 'function') {
      // #219: Finance's bill form with the note's supplier, its items (the pieces with no bill yet, at the receipt price)
      // and the note, matched to the bill when it is saved; not the suppliers' list to start again from.
      const n = (d.waitingBill || []).find((x) => x.id === b.dataset.inEnterbill);
      if (n) {
        const lines = (n.lines || []).filter((l) => l.noBill == null || l.noBill > 1e-9).map((l) => ({ materialId: l.materialId, qty: l.noBill == null ? l.qty : l.noBill, price: l.price }));
        await window.AdminFinance.billForNote({ id: n.id, partyId: n.partyId, lines });
        return true;
      }
    }
    if (el('[data-in-editbill]') || el('[data-in-enterbill]')) { k.go('parties'); return true; }
    if ((b = el('[data-in-match-note]'))) { await matchNote(k, d, b.dataset.inMatchNote); return true; }
    if (el('[data-in-ret-find]')) { await retFind(k); return true; }
    if (el('[data-in-ret-save]')) { await retSave(k); return true; }
    return false;
  }
  async function retFind(k) {
    const st = S(k);
    const r = st.ret;
    const q = String(r.q || '').trim();
    if (!q) return void k.toast(k.t('wh.in.retTypeOrder'), 'error');
    Object.assign(r, { looking: true, items: null, itemId: '', values: {}, to: {}, bad: [], lastNote: null });
    k.render();
    try {
      const items = await findOrder(k, q);
      r.items = items;
      r.itemId = ((items.find((x) => x.shipped && (x.lines || []).length) || items[0]) || {}).itemId || '';
    } finally { r.looking = false; }
    k.render();
  }
  async function retSave(k) {
    const st = S(k);
    const r = st.ret;
    const it = (r.items || []).find((x) => x.itemId === r.itemId);
    if (!it || r.saving) return;
    const out = returnLines(it.lines, r.values, r.to, Boolean(it.made));
    r.bad = [...out.bad, ...out.over];
    if (out.bad.length) { k.render(); return void k.toast(k.t('wh.in.badQty'), 'error'); }
    if (out.over.length) { k.render(); return void k.toast(k.t('wh.in.retOver'), 'error'); }
    if (out.noTo.length) return void k.toast(k.t('wh.in.retPickTo'), 'error');
    if (!out.lines.length) return void k.toast(k.t('wh.in.retEmpty'), 'error');
    r.saving = true;
    const res = await k.send('/api/admin/warehouse/returns', { itemId: it.itemId, lines: out.lines, ...(r.reason ? { reason: r.reason } : {}), ...k.placeBody() });
    r.saving = false;
    if (!res || !res.note) return;
    k.toast(k.t('wh.in.retSaved', { no: res.note.no }));
    try {
      const fresh = await k.api(`/api/admin/warehouse/returns?itemId=${encodeURIComponent(it.itemId)}`);
      r.items = r.items.map((x) => (x.itemId === it.itemId ? fresh : x));
    } catch (e) { /* kept */ }
    Object.assign(r, { values: {}, to: {}, bad: [], reason: '', lastNote: res.note });
    await k.reloadHome();
    await k.refresh();
  }
  function input(e, k) {
    const st = S(k);
    const x = e.target;
    const root = x.closest('#wh-root');
    if (x.matches('[data-in-q]')) {
      const mid = x.dataset.inQ;
      (st.values[mid] ||= {})[x.dataset.v] = x.value;
      const ok = x.value.trim() === '' || qtyOf(x.value) !== undefined;
      x.classList.toggle('bad', !ok);
      if (ok && st.bad) st.bad = st.bad.filter((y) => y !== keyOf(mid, x.dataset.v));
      updateTotals(root, k);
      return;
    }
    if (x.matches('[data-in-find]')) {
      st.findQ = x.value;
      clearTimeout(findTimer);
      findTimer = setTimeout(() => look(k, x.value), 250);
      return;
    }
    if (x.matches('[data-in-ret-q]')) { st.ret.q = x.value; return; }
    if (x.matches('[data-in-ret-why]')) { st.ret.reason = x.value; return; }
    if (x.matches('[data-in-ret-qty]')) {
      st.ret.values[x.dataset.inRetQty] = x.value;
      const ok = x.value.trim() === '' || qtyOf(x.value) !== undefined;
      x.classList.toggle('bad', !ok);
      const it = (st.ret.items || []).find((y) => y.itemId === st.ret.itemId);
      const tot = root.querySelector('[data-in-ret-total]');
      if (it && tot && k.seesQty()) {
        let sum = 0;
        for (const l of it.lines || []) sum += qtyOf(st.ret.values[keyOf(l.materialId, l.variantId)]) || 0;
        tot.innerHTML = `<b>${k.esc(piecesSaid(k, round3(sum)))}</b>`;
      }
    }
  }
  function change(e, k, d) {
    const st = S(k);
    const x = e.target;
    if (x.matches('[data-in-party]')) {
      st.partyId = x.value;
      const bills = billsOf(d, st.partyId);
      st.billId = (bills[0] || {}).id || '';
      if (st.billId) addBillItems(k, st, d, st.billId);
      k.render();
      return;
    }
    if (x.matches('[data-in-bill]')) {
      st.billId = x.value;
      if (st.billId) addBillItems(k, st, d, st.billId);
      k.render();
      return;
    }
    if (x.matches('[data-in-photo]')) {
      for (const f of [...(x.files || [])]) {
        if (st.photos.length >= MAX_PHOTOS) break;
        if (!/^image\//.test(f.type || '')) continue;
        st.photos.push({ file: f, url: URL.createObjectURL(f) });
      }
      k.render();
      return;
    }
    if (x.matches('[data-in-ret-item]')) { st.ret.itemId = x.value; st.ret.values = {}; st.ret.to = {}; st.ret.bad = []; k.render(); return; }
    if (x.matches('[data-in-ret-to]')) { st.ret.to[x.dataset.inRetTo] = x.value; }
  }
  function keydown(e, k) {
    if (e.key !== 'Enter') return;
    const st = S(k);
    const x = e.target;
    if (x.matches('[data-in-find]')) {
      e.preventDefault();
      if (st.found.length) addItem(k, st.found[0].materialId, st.found[0].variantId);
      return;
    }
    if (x.matches('[data-in-ret-q]')) { e.preventDefault(); st.ret.q = x.value; retFind(k); return; }
    // (Counting: Enter goes to the next box.)
    if (x.matches('[data-in-q]')) {
      e.preventDefault();
      const all = [...x.closest('#wh-root').querySelectorAll('[data-in-q]')];
      const next = all[all.indexOf(x) + 1];
      if (next) { next.focus(); next.select(); }
    }
  }
  const busy = (k) => { const st = S(k); return Boolean(asking || st.saving || st.found.length || (st.ret && (st.ret.looking || st.ret.saving))); };
  function reset() { clearTimeout(findTimer); findSeq += 1; }

  /**
   * W-76 (Management, 3 Dec 2026): the row of the books' «مستني منك» (js/admin-books.js) for a bill whose counted pieces
   * differ from it (src/wh-receive.js billGaps; the route adds the names). «سجّل» opens its match in «المخزن» → «استلام».
   */
  function booksRow(w) {
    const k = window.AdminWarehouse.kit();
    const { t, esc } = k;
    const party = k.tr(w.partyName || '');
    const no = w.no ? k.ltr(w.no) : t('wh.in.billNoNumber'); // (#233: the supplier's own bill number, as typed)
    const v = k.money(w.value);
    const head = w.short > 0 && w.over > 0 ? t('wh.in.bkBoth', { no, party, s: k.num(w.short), o: k.num(w.over), v })
      : w.short > 0 ? t('wh.in.bkShort', { no, party, n: k.num(w.short), v }) : t('wh.in.bkOver', { no, party, n: k.num(w.over), v });
    const nos = (w.notes || []).map(k.ltr).join(k.ar() ? '، ' : ', ');
    const items = (w.items || []).slice(0, 3).map((x) => t('wh.in.bkItem', { name: k.tr(x.name || ''), b: k.num(x.billed), c: k.num(x.counted) })).join(k.ar() ? '، ' : '; ');
    const sub = [nos ? `${items} ${t('wh.in.bkIn', { nos })}.` : `${items}.`, w.short > 0 ? t('wh.in.bkAskShort') : t('wh.in.bkAskOver')].join(' ');
    const go = JSON.stringify({ tab: 'warehouse', wh: 'in', bill: w.billId, party: w.partyId });
    return `<div class="na-row" data-bk-bill="${esc(w.billId)}"><span class="ac-ico amber" aria-hidden="true">📦</span><div><b>${esc(head)}</b><small>${esc(sub)}</small></div><div class="na-acts"><button class="btn btn-sm${w.short > 0 ? ' btn-dark' : ''}" type="button" data-bk-go='${esc(go)}'>${esc(t(w.short > 0 ? 'wh.in.bkGo' : 'wh.in.bkOpen'))}</button></div></div>`;
  }

  window.AdminWarehouse.register('in', { load, html, after, click, input, change, keydown, busy, reset });
  return { helpers, booksRow };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseIn;
