/*
 * Admin → «المخزن» → «قائمة الشراء» (picture wh-7, approved by Management on 3 Dec 2026, #202; docs/warehouse/mockup/
 * pages.js "7. the «to buy» list"; how it works: docs/warehouse/how-it-works.md §5 "To buy", W-9, W-13, W-41).
 *
 *  - What we need to buy: every line bought per order that paid orders need beyond the shelf («بيتشترى مع الطلب»),
 *    every stocked line short for paid orders («محجوز أكتر من الموجود») or at or under its warning level («قرب يخلص»),
 *    with the orders that need it.
 *  - Grouped by the usual supplier (the newest bill's, else the cheapest listed): «مورد» here is right, a seller of
 *    blanks and materials, never a printer or a workshop. Each group: «ابعت القايمة واتساب» (to the supplier's number
 *    when Finance has it).
 *  - The chips «كله» / «لطلبات مدفوعة» / «قرب يخلص», and «اطبع» (the list as shown, with the quantities typed).
 *  - The quantity starts as what the orders need + enough to pass the warning level by half of it, and can be changed
 *    before sending. Ordering happens outside the system (W-13); once it arrives and is counted in «استلام», the line
 *    goes away by itself.
 *
 * Registers into js/admin-warehouse.js (AdminWarehouse.register('buy', …)); its words: js/i18n-admin-warehouse-buy.js;
 * styles: css/admin-warehouse-in.css (shared with «استلام»). The server: GET /api/admin/warehouse/tobuy
 * (src/warehouse-routes.js, src/wh-issue.js toBuy). Pure helpers at the top (test/wh-ui-in.test.js).
 */
window.AdminWarehouseBuy = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** Which chip a line is under: bought for paid orders, or running low (short for paid orders too). */
  const chipOf = (why) => (why === 'perOrder' ? 'paid' : 'low');
  /** How many lines each chip holds. */
  function counts(lines) {
    const out = { all: 0, paid: 0, low: 0 };
    for (const l of lines || []) { out.all += 1; out[chipOf(l.why)] += 1; }
    return out;
  }
  /**
   * Where the quantity starts: what paid orders need beyond the shelf, plus (for a stocked line with a warning level)
   * enough to bring what is free to one and a half times that level. Never under 1 for a line on the list; null when
   * the quantities aren't known (no «يشوف الكميات»).
   */
  function suggest(l) {
    if (!l || l.need == null) return null;
    const need = Math.max(0, Number(l.need) || 0);
    let q = need;
    if (l.why !== 'perOrder' && l.lowAt != null) {
      const free = Math.max(0, Number(l.available) || 0);
      q = need + Math.max(0, Math.ceil(Number(l.lowAt) * 1.5) - free);
    }
    return round3(Math.max(q, need, 1));
  }
  /** The groups (by usual supplier) with only the lines of the chip chosen; empty groups left out. */
  function filterGroups(groups, chip) {
    return (groups || []).map((g) => ({ ...g, lines: (g.lines || []).filter((l) => chip === 'all' || chipOf(l.why) === chip) })).filter((g) => g.lines.length);
  }
  const keyOf = (l) => `${l.materialId}|${l.variantId || ''}`;
  /** #223: which form a count of pieces takes, as the lines' (wh.lines.*): 1, 2, 3–10, else (a part of one too). */
  const formOf = (n) => { const v = Number(n); return v === 1 ? 'one' : v === 2 ? 'two' : Number.isInteger(v) && v >= 3 && v <= 10 ? 'few' : 'many'; };
  const helpers = { chipOf, counts, suggest, filterGroups, keyOf, formOf };
  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers };

  // ==================== The page ====================
  const S = (k) => { const st = k.state('buy'); st.chip ||= 'all'; st.qty ||= {}; return st; };
  const WHY_CLS = { perOrder: 'violet', short: 'red', low: 'amber' };
  async function load(k) {
    const d = await k.api('/api/admin/warehouse/tobuy');
    // (The suppliers' WhatsApp numbers: the server sends each supplier's with its list.)
    d.phones = {};
    for (const g of d.bySupplier || []) if (g.partyId && g.phone) d.phones[g.partyId] = g.phone;
    return d;
  }
  const itemOf = (d, id) => (d.items || []).find((x) => x.id === id) || null;
  /** A line's name and code: «تيشيرت قطن سادة، أسود 2XL» and its product code. */
  function named(k, d, l) {
    const m = itemOf(d, l.materialId);
    const line = m ? (m.lines || []).find((x) => x.id === (l.variantId || '')) : null;
    const part = line ? [k.tr(line.color), k.tr(line.size)].filter(Boolean).join(' ') : '';
    return { name: m ? `${m.name}${part ? ` ${part}` : ''}` : k.lineName(l.materialId, l.variantId), code: (line && line.code) || '', unit: (m && m.unit) || 'piece' };
  }
  const sep = (k) => (k.ar() ? '، ' : ' · ');
  /** A quantity in its unit: «قطعة واحدة», «١٢ قطعة», «٣ رول», "1 piece", "12 pieces", "3 roll" (#223: the pieces' forms). */
  const inUnit = (k, n, unit) => (!unit || unit === 'piece' ? k.t(`wh.in.pieces.${formOf(n)}`, { n: k.num(n) }) : `${k.num(n)} ${k.ar() ? k.unit(unit) : k.unit(unit).toLowerCase()}`);
  const supplierName = (k, g) => (g.partyId ? k.tr(g.partyName) || k.partyName(g.partyId) : k.t('wh.buy.noSupplier'));
  const qtyText = (k, st, l) => { const v = st.qty[keyOf(l)]; if (v != null) return v; const s = suggest(l); return s == null ? '' : k.num(s); };
  /** Why a line is on the list, and its numbers. */
  function why(k, l, unit) {
    const { t, esc } = k;
    const line = k.lineOf(k.itemOf(l.materialId), l.variantId || '');
    // (A quantity in its unit when it isn't pieces: «٣ رول».)
    const q = (n) => (unit && unit !== 'piece' ? inUnit(k, n, unit) : k.num(n));
    const warn = l.lowAt != null ? t('wh.buy.warnAt', { at: q(l.lowAt) }) : '';
    let sub = '';
    if (k.seesQty()) {
      if (l.why === 'short') sub = [line && line.shelf != null ? t('wh.buy.shortSub', { shelf: q(line.shelf), res: q(line.reserved) }) : t('wh.buy.needSub', { n: q(l.need) }), warn].filter(Boolean).join(sep(k));
      else if (l.why === 'low') sub = [t('wh.buy.lowSub', { n: q(l.available) }), warn].filter(Boolean).join(sep(k));
    }
    return `${k.tag(t(`wh.buy.why.${l.why}`), WHY_CLS[l.why] || '')}${sub ? `<small>${esc(sub)}</small>` : ''}`;
  }
  function html(k, d) {
    if (!d) return '';
    const { t, esc } = k;
    const st = S(k);
    const c = counts(d.lines);
    const chips = [['all', 'wh.buy.all'], ['paid', 'wh.buy.paid'], ['low', 'wh.buy.low']].map(([id, key]) => `<button type="button" class="wchip${st.chip === id ? ' on' : ''}" data-buy-chip="${id}" aria-pressed="${st.chip === id}">${esc(t(key))} <small>${k.num(c[id])}</small></button>`).join('');
    const groups = filterGroups(d.bySupplier, st.chip);
    const cols = [[t('wh.col.item')], [t('wh.buy.why')], [t('wh.col.qty'), 'n'], [t('wh.col.order')]];
    const cards = groups.map((g) => {
      const rows = g.lines.map((l) => {
        const n = named(k, d, l);
        const unit = n.unit && n.unit !== 'piece' ? `<span class="muted small">${esc(k.ar() ? k.unit(n.unit) : k.unit(n.unit).toLowerCase())}</span>` : '';
        return { cells: [`${esc(n.name)}${n.code ? `<small>${k.code(n.code)}</small>` : ''}`, why(k, l, n.unit),
          `<span class="buy-qcell"><input class="win buy-q" data-buy-q="${esc(keyOf(l))}" inputmode="decimal" autocomplete="off" value="${esc(qtyText(k, st, l))}" aria-label="${esc(t('wh.buy.qtyOf', { name: n.name }))}">${unit}</span>`,
          (l.orders || []).map((o) => `<bdi class="l">${esc(o)}</bdi>`).join(k.ar() ? '، ' : ', ')] };
      });
      return `<div class="wcard buy-group" data-buy-group="${esc(g.partyId || '')}">
        <div class="whead"><h2>${esc(supplierName(k, g))}<small>${esc(t(g.partyId ? 'wh.buy.usual' : 'wh.buy.noSupplierSub'))}</small></h2><div class="wacts"><button type="button" class="btn btn-sm btn-whatsapp" data-buy-wa="${esc(g.partyId || '')}">💬 ${esc(t('wh.buy.wa'))}</button></div></div>
        ${k.table(cols, rows)}
      </div>`;
    }).join('');
    const none = !(d.lines || []).length ? k.rule('✓', esc(t('wh.buy.nothing')), 'ok') : !groups.length ? k.empty(t('wh.buy.nothingHere')) : '';
    return `<div class="wtool buy-tool"><div class="wchips">${chips}</div><span class="buy-sp"></span><button type="button" class="btn" data-buy-print${groups.length ? '' : ' disabled'}>🖨️ ${esc(t('wh.buy.print'))}</button></div>
      ${none}${cards}
      ${k.rule('ⓘ', esc(t('wh.buy.rule')), 'buy-rule')}`;
  }
  /** The lines of a group as sent or printed: the name, the code, the quantity typed (in its unit), the orders. */
  function rowsOf(k, d, st, g) {
    return g.lines.map((l) => {
      const n = named(k, d, l);
      const typed = qtyText(k, st, l);
      const q = k.qtyOf(typed);
      return { ...n, qty: q, typed, orders: l.orders || [] };
    });
  }
  function send(k, d, partyId) {
    const st = S(k);
    const g = filterGroups(d.bySupplier, st.chip).find((x) => (x.partyId || '') === partyId);
    if (!g) return;
    const lines = rowsOf(k, d, st, g).filter((r) => r.qty == null || r.qty > 0).map((r) => `- ${r.name}${r.code ? ` (${r.code})` : ''}: ${r.qty != null ? inUnit(k, r.qty, r.unit) : ''}`.trim());
    k.whatsapp(`${k.t('wh.buy.waHello')}\n${lines.join('\n')}\n${k.t('wh.buy.waThanks')}`, (d.phones || {})[partyId] || '');
  }
  function print(k, d) {
    const { t, esc } = k;
    const st = S(k);
    const groups = filterGroups(d.bySupplier, st.chip);
    const body = groups.map((g) => `<h3>${esc(supplierName(k, g))}</h3>
      <table class="wt"><thead><tr><th>${esc(t('wh.col.item'))}</th><th>${esc(t('wh.col.code'))}</th><th class="n">${esc(t('wh.col.qty'))}</th><th>${esc(t('wh.col.order'))}</th></tr></thead><tbody>
      ${rowsOf(k, d, st, g).map((r) => `<tr><td>${esc(r.name)}</td><td><bdi class="l">${esc(r.code)}</bdi></td><td class="n">${r.qty != null ? esc(inUnit(k, r.qty, r.unit)) : ''}</td><td>${esc(r.orders.join(k.ar() ? '، ' : ', '))}</td></tr>`).join('')}
      </tbody></table>`).join('');
    k.print(`<div class="paper buy-paper"><div class="ph"><div><span class="logo">${esc(t('wh.in.pShop'))}</span><b>${esc(t('wh.tab.buy'))}</b><small>${esc(k.longDay(k.todayOf()))}</small></div></div>${body}</div>`, { title: t('wh.tab.buy'), css: '.buy-paper{max-width:none}.buy-paper h3{margin:14px 0 6px}' });
  }
  function click(e, k, d) {
    if (!d) return false;
    const st = S(k);
    let b;
    if ((b = e.target.closest('[data-buy-chip]'))) { st.chip = b.dataset.buyChip; k.render(); return true; }
    if (e.target.closest('[data-buy-print]')) { print(k, d); return true; }
    if ((b = e.target.closest('[data-buy-wa]'))) { send(k, d, b.dataset.buyWa); return true; }
    return false;
  }
  function input(e, k) {
    const x = e.target;
    if (!x.matches('[data-buy-q]')) return;
    S(k).qty[x.dataset.buyQ] = x.value;
    x.classList.toggle('bad', x.value.trim() !== '' && k.qtyOf(x.value) === undefined);
  }

  window.AdminWarehouse.register('buy', { load, html, click, input });
  return { helpers };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseBuy;
