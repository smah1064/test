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
 *  - Several places of ours (stage 4, picture pl-5b; W-86, W-90 point 6): one list for the whole company, all places
 *    together, whichever place is picked at the top. A stocked line is on it when all places together are at or under
 *    the company-wide level; its quantity starts at what they still lack after the transfers (`short`); «لمين» (the
 *    place that needs it, where it is received) takes the orders' column (the orders move into «ليه»); «ليه» says all
 *    places' numbers and what comes by transfer («🔁 ١٥ جايين بتحويل من مدينة نصر») or «مفيش زيادة في أي مكان»; the rule
 *    on top links to the refill suggestions on «التحويلات»; «مش في القايمة: فيه زيادة في مكان تاني» lists the lines
 *    under a place's minimum that a transfer covers. With one place: exactly as before.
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
   * the quantities aren't known (no «يشوف الكميات»). With several places (the line has `short`, W-90 point 6): what all
   * our places together still lack after the transfers.
   */
  function suggest(l) {
    if (!l || l.need == null) return null;
    const need = Math.max(0, Number(l.need) || 0);
    if (l.short != null) return round3(Math.max(Number(l.short) || 0, need, 1));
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
  /** What comes by transfer to a line on the list (several places): [{ from, qty }], one per sending place, biggest first. */
  function byFrom(list) {
    const out = [];
    for (const x of list || []) {
      if (!x || !x.from) continue;
      const have = out.find((y) => y.from === x.from);
      if (have) have.qty = round3(have.qty + (Number(x.qty) || 0));
      else out.push({ from: x.from, qty: round3(Number(x.qty) || 0) });
    }
    return out.sort((a, b) => b.qty - a.qty);
  }
  /** «مش في القايمة: فيه زيادة في مكان تاني» shows under «كله» and «قرب يخلص» (it is about stocked lines). */
  const coveredShown = (chip) => chip === 'all' || chip === 'low';
  const helpers = { chipOf, counts, suggest, filterGroups, keyOf, formOf, byFrom, coveredShown };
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
  const listSep = (k) => (k.ar() ? '، ' : ', ');
  const isoName = (v) => (v ? `\u2068${v}\u2069` : '');
  /** One of our places by id, in the page's language. */
  const placeSaid = (k, id) => k.ourName(id) || id || '';
  /** «📍 الرئيسي»: «لمين», the place that needs it (where it is received and counted in «استلام»). */
  const placePill = (k, id) => (id ? `<span class="buy-pl">📍 <bdi>${k.esc(placeSaid(k, id))}</bdi></span>` : '');
  /** «كل الأماكن: متاح ١٤ (على الرف ٢٢، محجوز ٨)، والحدود ١٥»: the shelf and reserved when the home shows every place. */
  function allSaid(k, l, available, level, unit) {
    const { t } = k;
    const q = (n) => (unit && unit !== 'piece' ? inUnit(k, n, unit) : k.num(n));
    const w = k.where();
    const every = Boolean(w) && (w.list || []).every((p) => (w.at || []).includes(p.id));
    const home = every && l ? k.lineOf(k.itemOf(l.materialId), l.variantId || '') : null;
    const held = home && home.shelf != null && Number(home.reserved) > 1e-9 ? ` ${t('wh.buy.pl.shelfRes', { shelf: q(home.shelf), res: q(home.reserved) })}` : '';
    return `${t('wh.buy.pl.all', { n: q(available) })}${held}${level != null ? `${listSep(k)}${t('wh.buy.pl.mins', { min: q(level) })}` : ''}`;
  }
  /** Several places: all places' numbers, what comes by transfer (or that no place has spare), and the orders. */
  function whyAll(k, l, unit) {
    const { t, esc } = k;
    const q = (n) => (unit && unit !== 'piece' ? inUnit(k, n, unit) : k.num(n));
    const out = [];
    if (k.seesQty() && l.why !== 'perOrder' && l.available != null) {
      out.push(`<small>${esc(allSaid(k, l, l.available, l.lowAt, unit))}</small>`);
      const from = byFrom(l.byTransfer);
      const said = from.map((x, i) => t(i ? 'wh.buy.pl.byTrMore' : `wh.buy.pl.byTr.${x.qty === 1 ? 'one' : 'many'}`, { n: q(x.qty), from: isoName(placeSaid(k, x.from)) })).join(listSep(k));
      out.push(`<small class="buy-tr">${esc(from.length ? `🔁 ${said}` : t('wh.buy.pl.noSpare'))}</small>`);
    }
    if ((l.orders || []).length) {
      const nos = l.orders.map((o) => `<bdi class="l">${esc(o)}</bdi>`).join(k.ar() ? '، ' : ', ');
      out.push(`<small class="buy-ord">${esc(t('wh.buy.pl.orders', { orders: '\u0001' })).split('\u0001').join(nos)}</small>`);
    }
    // (One block beside the tag, so a phone's stacked row keeps the label, the tag and the lines in their places.)
    return `${k.tag(t(`wh.buy.why.${l.why}`), WHY_CLS[l.why] || '')}${out.length ? `<span class="buy-why">${out.join('')}</span>` : ''}`;
  }
  /** Why a line is on the list, and its numbers. */
  function why(k, l, unit, several = false) {
    if (several) return whyAll(k, l, unit);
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
    // (Several places: «لمين» takes the orders' column, picture pl-5b; the orders are said under «ليه».)
    const several = Boolean(d.several);
    const cols = [[t('wh.col.item')], [t('wh.buy.why')], [t('wh.col.qty'), 'n'], several ? [t('wh.buy.pl.for'), 'buy-for'] : [t('wh.col.order')]];
    const cards = groups.map((g) => {
      const rows = g.lines.map((l) => {
        const n = named(k, d, l);
        const unit = n.unit && n.unit !== 'piece' ? `<span class="muted small">${esc(k.ar() ? k.unit(n.unit) : k.unit(n.unit).toLowerCase())}</span>` : '';
        return { cells: [`${esc(n.name)}${n.code ? `<small>${k.code(n.code)}</small>` : ''}`, why(k, l, n.unit, several),
          `<span class="buy-qcell"><input class="win buy-q" data-buy-q="${esc(keyOf(l))}" inputmode="decimal" autocomplete="off" value="${esc(qtyText(k, st, l))}" aria-label="${esc(t('wh.buy.qtyOf', { name: n.name }))}">${unit}</span>`,
          several ? placePill(k, l.forPlace) : (l.orders || []).map((o) => `<bdi class="l">${esc(o)}</bdi>`).join(k.ar() ? '، ' : ', ')] };
      });
      return `<div class="wcard buy-group" data-buy-group="${esc(g.partyId || '')}">
        <div class="whead"><h2>${esc(supplierName(k, g))}<small>${esc(t(g.partyId ? 'wh.buy.usual' : 'wh.buy.noSupplierSub'))}</small></h2><div class="wacts"><button type="button" class="btn btn-sm btn-whatsapp" data-buy-wa="${esc(g.partyId || '')}">💬 ${esc(t('wh.buy.wa'))}</button></div></div>
        ${k.table(cols, rows)}
      </div>`;
    }).join('');
    const none = !(d.lines || []).length ? k.rule('✓', esc(t('wh.buy.nothing')), 'ok') : !groups.length ? k.empty(t('wh.buy.nothingHere')) : '';
    return `<div class="wtool buy-tool"><div class="wchips">${chips}</div><span class="buy-sp"></span><button type="button" class="btn" data-buy-print${groups.length ? '' : ' disabled'}>🖨️ ${esc(t('wh.buy.print'))}</button></div>
      ${several ? allRule(k) : ''}${none}${cards}
      ${several && coveredShown(st.chip) ? coveredCard(k, d) : ''}
      ${k.rule('ⓘ', esc(t(several ? 'wh.buy.pl.rule' : 'wh.buy.rule')), 'buy-rule')}`;
  }
  /** Several places: «كل الأماكن مع بعض: …» on top, with the way to the refill suggestions on «التحويلات». */
  function allRule(k) {
    const { t, esc } = k;
    const text = t('wh.buy.pl.top', { b: '\u0001' }).split('\u0001').map(esc).join(`<b>${esc(t('wh.buy.pl.topB'))}</b>`);
    const link = window.AdminWarehouseTr ? ` <button type="button" class="link-btn buy-trlink" data-wh-view="tr">${esc(t('wh.buy.pl.toTr'))} ${k.ar() ? '←' : '→'}</button>` : '';
    return k.rule('🔁', `${text}${link}`, 'buy-all');
  }
  /** «مش في القايمة: فيه زيادة في مكان تاني»: under a place's minimum, but another place's spare covers it by transfer. */
  function coveredCard(k, d) {
    const { t, esc } = k;
    const list = d.covered || [];
    if (!list.length) return '';
    const rows = list.map((c) => {
      const n = named(k, d, c);
      const q = (v) => (n.unit && n.unit !== 'piece' ? inUnit(k, v, n.unit) : k.num(v));
      const m = k.itemOf(c.materialId);
      const to = isoName(placeSaid(k, c.to));
      const from = isoName(placeSaid(k, c.from));
      const sub = c.qty != null
        ? `${t('wh.buy.pl.cov', { to, from, a: q(c.toAvailable), min: q(c.toMin), spare: q(c.spare), n: q(c.qty) })} ${allSaid(k, null, c.available, c.level, n.unit)}.`
        : t('wh.buy.pl.covNoQty', { to, from });
      return k.row(k.ico(k.KIND_ICO[(m || {}).kind] || '📦'), `${esc(n.name)} ${placePill(k, c.to)}`, esc(sub), `<div class="wacts">${k.tag(t('wh.buy.pl.trTag'), 'violet')}</div>`, `data-buy-cov="${esc(keyOf(c))}"`);
    }).join('');
    return `<div class="wcard buy-cov"><h2>${esc(t('wh.buy.pl.covTitle'))}</h2><div class="wrows">${rows}</div></div>`;
  }
  /** The lines of a group as sent or printed: the name, the code, the quantity typed (in its unit), the orders. */
  function rowsOf(k, d, st, g) {
    return g.lines.map((l) => {
      const n = named(k, d, l);
      const typed = qtyText(k, st, l);
      const q = k.qtyOf(typed);
      return { ...n, qty: q, typed, orders: l.orders || [], forPlace: l.forPlace || '' };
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
    // (Several places: «لمين» too, where each line is received.)
    const several = Boolean(d.several);
    const body = groups.map((g) => `<h3>${esc(supplierName(k, g))}</h3>
      <table class="wt"><thead><tr><th>${esc(t('wh.col.item'))}</th><th>${esc(t('wh.col.code'))}</th><th class="n">${esc(t('wh.col.qty'))}</th>${several ? `<th>${esc(t('wh.buy.pl.for'))}</th>` : ''}<th>${esc(t('wh.col.order'))}</th></tr></thead><tbody>
      ${rowsOf(k, d, st, g).map((r) => `<tr><td>${esc(r.name)}</td><td><bdi class="l">${esc(r.code)}</bdi></td><td class="n">${r.qty != null ? esc(inUnit(k, r.qty, r.unit)) : ''}</td>${several ? `<td>${esc(placeSaid(k, r.forPlace))}</td>` : ''}<td>${esc(r.orders.join(k.ar() ? '، ' : ', '))}</td></tr>`).join('')}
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
