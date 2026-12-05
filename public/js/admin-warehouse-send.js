/*
 * The send panel's «الخامة اللي رايحة معاها» / "The blanks going with it" (no printing in house: picture ni-w1a, approved
 * by Management on 3 Dec 2026, #202, proposal 1; docs/warehouse/noinhouse-pictures.md §1a, decisions W-93 and W-94).
 * js/admin.js (wh: wiring) draws it in a job's send panel, for whoever hands over («يسلّم للمطابع والورش ويستلم منها»,
 * wh.workshop; the server checks again), and (stage 2, proposal 15) for whoever sends without that tick: the slip then
 * waits for the place's storekeeper, named, to hand it over («سلّم» in «المخزن» → «المطابع والورش»):
 *
 *  - «سلّم الخامة مع الإرسال، على إيصال واحد», ticked by itself; the place the blanks leave from (several places only;
 *    by default the order's sending place) and who hands them over (the person sending).
 *  - Each line the job still takes from our shelf: its order, the blank and its code, how many it needs, what the
 *    place's shelf has (as the job's row says it, #282) and what of it is reserved for it or held by waste waiting for
 *    Management, and «على الإيصال» (typed; by default what the shelf has free).
 *  - Short at the place: said, never a stop (the job goes now, and the slip carries what the place has), with our other
 *    places that have it free. Stage 2 (proposal 4): two choices then, «{place} تسلّمهم بنفسها» (by default: that
 *    place's own slip, waiting for its storekeeper) or «تحويل لـ{here} الأول» (a slip here waiting for the transfer).
 *  - What happens: one hand-over slip to the printer or workshop, with its QR and no prices.
 *
 * The send's POST carries `body(key)` ({ slip: { place, lines, cover? } }); the server makes the slip with the send
 * (src/warehouse-routes.js handOverForSend) and answers `slip` (the WS note) and `slipsMore` (the other places' slips),
 * or `slipError`; `after(key, answer)` says which, with «اطبع الإيصال». Data: GET /api/admin/warehouse/send-slip?jobs=…&place=…. Words: wh.sd.* in
 * js/i18n-admin-warehouse-send.js; styles: css/admin-warehouse-ws.css (.whs-…). Tests: test/wh-ui-send.test.js.
 */
window.AdminWarehouseSend = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  /** A line of the block: its job, its stock item and its size × colour. */
  const keyOf = (l) => `${l.itemId || ''}\u0000${l.materialId || ''}\u0000${l.variantId || ''}`;
  const blank = (v) => v == null || String(v).trim() === '';
  /** Every line of the block's jobs, each with its job's `itemId` and `orderNo`. */
  const allLines = (data) => ((data && data.jobs) || []).flatMap((j) => (j.lines || []).map((l) => ({ ...l, itemId: j.itemId, orderNo: j.orderNo })));
  /** What goes on the slip of a line: what was typed, else the default (`onSlip`: what the shelf has, up to the need). */
  const onSlipOf = (l, typed) => (typed && typed[keyOf(l)] !== undefined ? typed[keyOf(l)] : l.onSlip == null ? '' : String(l.onSlip));
  /**
   * The slip's lines as they are sent: [{ itemId, materialId, variantId, qty }] (lines with none left out), or
   * { error: 'badQty', line } (`qtyOf`: the kit's, any digits).
   */
  function slipLines(data, typed, qtyOf) {
    const out = [];
    for (const l of allLines(data)) {
      const raw = onSlipOf(l, typed);
      if (blank(raw)) continue;
      const v = qtyOf(raw, { min: 0 });
      if (v === undefined) return { error: 'badQty', line: l };
      if (v > 1e-9) out.push({ itemId: l.itemId, materialId: l.materialId, variantId: l.variantId || '', qty: v });
    }
    return { lines: out };
  }
  /**
   * { need, on, lines, house }: what the jobs take, what goes on the slip (as typed so far), how many lines, and what is
   * set aside of ours already at the printer or workshop (stage 3, proposal 13).
   */
  function totals(data, typed, qtyOf) {
    const lines = allLines(data);
    let on = 0;
    for (const l of lines) {
      const v = qtyOf(onSlipOf(l, typed), { min: 0 });
      if (v !== undefined) on += v;
    }
    return { need: round3(lines.reduce((n, l) => n + (Number(l.need) || 0), 0)), on: round3(on), lines: lines.length, house: round3(lines.reduce((n, l) => n + (Number(l.fromHouse) || 0), 0)) };
  }
  /** What a line still takes from our shelf: what it needs less what is set aside for it at the printer or workshop. */
  const restOf = (l) => round3((Number(l.need) || 0) - (Number(l.fromHouse) || 0));
  /**
   * #282 point 6: what of the place's shelf may go on a slip: the shelf («على الرف», as «المخزن» and the job's row show it)
   * less what waste waiting for Management holds (#222). null when the shelf isn't seen.
   */
  const freeOf = (l) => (l.shelf == null ? null : round3(Number(l.shelf) - (Number(l.wasteHeld) || 0)));
  /** #282 point 4: a count's form in Arabic and English (as wh.lines.* / wh.ws.pc.*): 1, 2, 3–10, else. */
  const formOf = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : Number.isInteger(n) && n >= 3 && n <= 10 ? 'few' : 'many');
  /** #282 point 5: a number put in a box, in the page's digits (Arabic-Indic in Arabic), never grouped (qtyOf reads it). */
  const digitsOf = (n, ar) => (n == null || n === '' ? '' : ar ? String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫') : String(n));
  /** The lines short at the place (typed less than needed), each with what is missing and where else it is free. */
  function shortLines(data, typed, qtyOf) {
    return allLines(data).map((l) => ({ ...l, missing: round3(restOf(l) - (qtyOf(onSlipOf(l, typed), { min: 0 }) || 0)) })).filter((l) => l.missing > 1e-9);
  }
  /** Stage 3 (proposal 13): whether the send sets free pieces at the printer or workshop aside for its jobs. */
  const takesHouse = (data) => allLines(data).some((l) => l.takesHouse);
  /**
   * Stage 2 (proposal 4): what our other places can cover of the lines short here: [{ itemId, orderNo, materialId,
   * variantId, name, qty, place, placeName, keepers }], each from the place with the most free (never more than it has).
   */
  function coverPlan(data, typed, qtyOf) {
    const out = [];
    for (const l of shortLines(data, typed, qtyOf)) {
      const best = (l.elsewhere || []).filter((e) => Number(e.free) > 1e-9).sort((a, b) => Number(b.free) - Number(a.free))[0];
      if (!best) continue;
      out.push({ itemId: l.itemId, orderNo: l.orderNo, materialId: l.materialId, variantId: l.variantId || '', name: l.name, qty: round3(Math.min(l.missing, Number(best.free))), place: best.placeId, placeName: best.name, keepers: best.keepers || [] });
    }
    return out;
  }
  /** The cover as the send carries it: { how, lines } ('there': each line with its place), or null. */
  function coverBody(plan, how) {
    if (!plan.length || (how !== 'there' && how !== 'stock')) return null;
    return { how, lines: plan.map((l) => ({ itemId: l.itemId, materialId: l.materialId, variantId: l.variantId, qty: l.qty, ...(how === 'there' ? { place: l.place } : {}) })) };
  }
  /** The slips the send made (stage 2: the sending place's, then the other places'), from its answer. */
  const madeOf = (answer) => (answer && answer.slip ? [answer.slip, ...(Array.isArray(answer.slipsMore) ? answer.slipsMore : [])] : []);
  const helpers = { keyOf, allLines, onSlipOf, slipLines, totals, restOf, freeOf, formOf, digitsOf, shortLines, takesHouse, coverPlan, coverBody, madeOf };

  if (typeof document === 'undefined') return { helpers };

  // ==================== The page ====================
  /** Each send panel's block: key → { want, data, err, loading, on, place, typed, made, failed }. */
  const S = new Map();
  /** Draws the panels again (admin.js gives it): after the data comes, or the place changes. */
  let redraw = () => {};
  const K = () => (window.AdminWarehouse && window.AdminWarehouse.kit ? window.AdminWarehouse.kit() : null);
  const sepOf = (k) => (k.ar() ? '، ' : ' · ');
  const iso = (v) => (v ? `⁨${v}⁩` : '');
  const pieces = (k, n) => k.t(`wh.ws.pc.${formOf(n)}`, { n: k.num(n) });

  /** The jobs this block asks about: "itemId" or "itemId~jobId". */
  const wantOf = (item, job) => `${item.id}${job ? `~${job.id}` : ''}`;
  async function load(key, s) {
    const k = K();
    if (!k || s.loading) return;
    s.loading = true;
    try {
      s.data = await k.api(`/api/admin/warehouse/send-slip?jobs=${encodeURIComponent(s.want)}${s.place ? `&place=${encodeURIComponent(s.place)}` : ''}${s.house ? `&house=${encodeURIComponent(s.house)}` : ''}`);
      s.err = '';
      if (!s.place) s.place = s.data.place;
    } catch (e) {
      s.data = null;
      s.err = (e && e.message) || String(e);
    } finally {
      s.loading = false;
      redraw(key);
    }
  }
  /** A panel's block state (made the first time it is drawn, its data asked for then). */
  function stateOf(key, item, job, house = '', wantAll = '') {
    // (#286, main chat: several pieces sent together ask once for all of them, `want` "id1,id2".)
    const want = wantAll || wantOf(item, job);
    let s = S.get(key);
    if (!s || s.want !== want) {
      s = { want, data: null, err: '', loading: false, on: true, place: '', typed: {}, made: null, aside: null, failed: '', cover: 'there', house };
      S.set(key, s);
    }
    // (Stage 3, proposal 13: another printer or workshop picked: what it holds of ours free is asked again.)
    if (s.house !== house && !(s.made && s.made.length) && !(s.aside && s.aside.length)) Object.assign(s, { house, data: null, err: '', typed: {} });
    if (!s.data && !s.err && !s.loading) load(key, s);
    return s;
  }

  /** Whether the printer or workshop picked holds free pieces of ours for these jobs (stage 3, proposal 13). */
  const hasHouse = (d) => Boolean(d && d.house) || takesHouse(d);
  /** «٦ بتوعنا فاضيين / من POD-1398 اللي اتلغى · هيتخصص له ٤» (picture ni-w6b). */
  function houseCell(k, l) {
    const { esc, t } = k;
    if (!l.takesHouse && !(Number(l.houseFree) > 1e-9)) return '—';
    const from = (l.fromOrders || []).map((x) => t('wh.sd.fromOrder', { order: k.ltr(x.orderNo) })).join(k.ar() ? '، ' : ', ');
    const free = k.seesQty() && l.houseFree != null ? esc(t('wh.sd.houseFree', { n: k.num(l.houseFree) })) : '';
    const take = l.takesHouse ? k.tag(k.seesQty() && l.fromHouse != null ? t('wh.sd.takes', { n: k.num(l.fromHouse) }) : t('wh.sd.takesNoQty'), 'green') : '';
    return `${free}${from ? `<small>${esc(from)}</small>` : ''}${take ? ` ${take}` : ''}`;
  }
  /**
   * A line's state as typed: { over (more than the shelf has free), held (still on the shelf, but held by waste waiting),
   * missing (under what it needs) }.
   */
  function lineState(k, s, l) {
    const v = k.qtyOf(onSlipOf(l, s.typed), { min: 0 });
    const free = freeOf(l);
    const over = v !== undefined && free != null && v > free + 1e-9;
    return { over, held: over && v <= Number(l.shelf) + 1e-9, missing: v === undefined ? 0 : round3(restOf(l) - v) };
  }
  /** The mark beside «على الإيصال»: «أكتر من الرف» («أكتر من المتاح»), «ناقص ٦» or ✓ (only for whoever sees quantities). */
  function markOf(k, x) {
    if (!k.seesQty()) return '';
    return x.over ? k.tag(k.t(x.held ? 'wh.sd.overHeld' : 'wh.sd.over'), 'red') : x.missing > 1e-9 ? k.tag(k.t('wh.sd.short', { n: k.num(x.missing) }), 'amber') : k.tag('✓', 'green');
  }
  function lineRow(k, s, l, i) {
    const { esc, t } = k;
    const q = k.seesQty();
    // (#282 point 5: what the box starts with, in the page's digits; what is typed stays as typed.)
    const typed = s.typed[keyOf(l)] !== undefined ? s.typed[keyOf(l)] : digitsOf(l.onSlip, k.ar());
    const state = lineState(k, s, l);
    const { over, missing } = state;
    const mark = `<span data-whs-mark="${esc(s.key)}|${i}">${markOf(k, state)}</span>`;
    // (#282 points 4 and 6: «على الرف ٣٠» as the job's row says it; «قطعة واحدة منهم محجوزة ليه»; what waste holds.)
    const counted = (key, n) => `<small>${esc(t(`wh.sd.${key}.${formOf(n)}`, { n: k.num(n) }))}</small>`;
    const at = q ? `<span class="whs-c">${esc(t('wh.sd.onShelf', { n: k.num(l.shelf) }))}${l.reserved > 1e-9 ? counted('reserved', round3(l.reserved)) : ''}${l.wasteHeld > 1e-9 ? counted('held', round3(l.wasteHeld)) : ''}</span>` : '—';
    const box = `<input class="ws-in whs-q${over ? ' bad' : ''}" data-whs-q="${esc(s.key)}|${i}" inputmode="${!l.unit || l.unit === 'piece' ? 'numeric' : 'decimal'}" autocomplete="off" dir="auto" value="${esc(typed)}" aria-label="${esc(`${t('wh.sd.col.on')}: ${k.tr(l.name)}`)}" ${s.on ? '' : 'disabled'}>`;
    // (Stage 3, proposal 13, picture ni-w6b: ours free at the printer or workshop, counted first.)
    const house = hasHouse(s.data) ? [houseCell(k, l)] : [];
    return {
      cls: over ? 'bad' : missing > 1e-9 ? 'flag' : '',
      attrs: `data-whs-row="${esc(s.key)}|${i}"`,
      // (#282 points 2 and 3, #265: an order number and a code never break; the blank's name and code one block.)
      cells: [k.code(l.orderNo), `<span class="whs-c">${esc(k.tr(l.name))}${l.code ? `<small>${k.code(l.code)}</small>` : ''}</span>`, q ? k.num(l.need) : '—', ...house, at, `<span class="whs-on">${box}${mark}</span>`],
    };
  }
  function shortRule(k, s) {
    const { esc, t } = k;
    if (!k.seesQty() || !s.on) return '';
    const list = shortLines(s.data, s.typed, k.qtyOf);
    if (!list.length) return '';
    const here = k.tr(s.data.placeName) || '';
    const said = list.map((l) => {
      const there = (l.elsewhere || []).map((e) => t('wh.sd.hasThere', { place: iso(k.tr(e.name)), n: k.num(e.free) }));
      return `${t('wh.sd.shortAt', { name: iso(k.tr(l.name)), n: k.num(l.missing), place: iso(here) })}${there.length ? `${sepOf(k)}${there.join(sepOf(k))}` : ''}.`;
    });
    const covered = coverPlan(s.data, s.typed, k.qtyOf).length;
    return k.rule('⚠', `${esc(said.join(' '))} ${esc(covered ? t('wh.sd.noStopCover', { place: iso(here) }) : t('wh.sd.noStop'))}`, 'warn');
  }
  /** Names in a sentence: «محمود حسن»، «محمود حسن وكريم عادل», "Mahmoud and Karim". */
  function namesSaid(k, names) {
    const list = (names || []).filter(Boolean).map((x) => iso(k.who(x) || x));
    if (list.length < 2) return list.join('');
    return `${list.slice(0, -1).join(k.ar() ? '، ' : ', ')}${k.ar() ? ' و' : ' and '}${list[list.length - 1]}`;
  }
  /** A place's name from the panel's own list (the warehouse's list may not be loaded in «الإنتاج»). */
  const placeNameOf = (k, d, id) => k.tr((((d && d.places) || []).find((p) => p.id === id) || {}).name) || (d && id === d.place ? k.tr(d.placeName) : '') || k.tr(k.placeName(id)) || '';
  /** Who hands a place's slip over: its storekeepers by name, else «أمين {place}» / "the storekeeper at {place}". */
  const keepersSaid = (k, names, placeName) => namesSaid(k, names) || k.t('wh.sd.keeperOf', { place: iso(placeName) });
  /** Words standing alone in a field: "The storekeeper at …" (English only; Arabic has no capitals). */
  const capital = (k, x) => (k.ar() || !x ? x : x[0].toUpperCase() + x.slice(1));
  /**
   * Stage 2 (proposal 4, picture 1a): the place is short and another of ours has it free: «{place} تسلّمهم للمطبعة»
   * (by default: its own slip, waiting for its storekeeper) or «تحويل لـ{here} الأول» (a slip here, waiting for the
   * transfer). Only for whoever sees quantities.
   */
  function coverHtml(k, s) {
    const { esc, t } = k;
    if (!k.seesQty() || !s.on) return '';
    const plan = coverPlan(s.data, s.typed, k.qtyOf);
    if (!plan.length) return '';
    const here = k.tr(s.data.placeName) || '';
    const there = [...new Map(plan.map((l) => [l.place, l])).values()];
    const thereNames = there.map((l) => iso(k.tr(l.placeName))).join(k.ar() ? ' و' : ' and ');
    const who = there.map((l) => keepersSaid(k, l.keepers, k.tr(l.placeName))).join(k.ar() ? '، ' : ', ');
    const n = round3(plan.reduce((x, l) => x + l.qty, 0));
    const card = (how, title, sub) => `<label class="whs-card${s.cover === how ? ' on' : ''}"><input type="radio" name="whs-cover-${esc(s.key)}" value="${how}" data-whs-cover="${esc(s.key)}" ${s.cover === how ? 'checked' : ''}><b>${esc(title)}</b><span>${esc(sub)}</span></label>`;
    return `<div class="whs-cover">
        ${card('there', t('wh.sd.coverThere', { place: thereNames }), t('wh.sd.coverThereSub', { pieces: pieces(k, n), who }))}
        ${card('stock', t('wh.sd.coverStock', { here: iso(here) }), t('wh.sd.coverStockSub', { place: thereNames, here: iso(here) }))}
      </div>`;
  }
  /** «إيصال تسليم واحد لـ{house}: {pieces}، من غير أسعار.» (what is typed so far). */
  function slipRule(k, s, houseName) {
    const q = k.seesQty();
    const on = totals(s.data, s.typed, k.qtyOf).on;
    // (Stage 3, proposal 13: everything set aside at the printer or workshop: no slip. Stage 2: nothing from here, the
    // other place's own slip says itself; else nothing on the slip.)
    if (!(on > 1e-9)) {
      if (takesHouse(s.data)) return k.rule('✓', k.esc(k.t('wh.sd.noSlipHouse')), 'ok');
      if (q && coverPlan(s.data, s.typed, k.qtyOf).length) return '';
      return k.rule('🧾', k.esc(k.t('wh.sd.noSlip')), '');
    }
    const said = k.t(!houseName ? 'wh.sd.oneSlipNoHouse' : q ? 'wh.sd.oneSlip' : 'wh.sd.oneSlipNoQty', { house: iso(houseName), pieces: q ? pieces(k, on) : '' });
    // (Stage 2, proposal 15: whoever sends without the tick: the slip waits for the place's storekeeper.)
    const wait = s.data.canHand ? '' : ` ${k.t('wh.sd.waitsFor', { who: keepersSaid(k, s.data.keepers, k.tr(s.data.placeName)) })}`;
    return k.rule('🧾', k.esc(`${said}${wait}`), 'ok');
  }
  /**
   * The block in a job's send panel: '' for whoever doesn't hand over, or a job already issued or done. `houseName`:
   * the printer or workshop picked ('' before one is).
   */
  function html(key, { item, job = null, houseName = '', houseId = '', want = '' } = {}) {
    const k = K();
    if (!k || !item || !k.can('wh') || ['printed', 'shipped'].includes(item.status)) return '';
    const s = stateOf(key, item, job, houseId || '', want);
    s.key = key;
    s.houseName = houseName;
    const { esc, t } = k;
    const head = `<p class="whs-h">📦 ${esc(t('wh.sd.title'))}</p>`;
    if (s.err) return `<div class="whm" data-whs="${esc(key)}"><div class="whs-block">${head}${k.rule('!', esc(s.err), 'bad')}</div></div>`;
    if (!s.data) return `<div class="whm" data-whs="${esc(key)}"><div class="whs-block">${head}<p class="muted small">${esc(t('wh.sd.loading'))}</p></div></div>`;
    const d = s.data;
    if ((s.made && s.made.length) || (s.aside && s.aside.length)) {
      // (Stage 3, proposal 13: the free pieces set aside at the printer or workshop, nothing moved.)
      const asides = (s.aside || []).map((a) => k.rule('✓', esc(k.seesQty() && a.qty != null
        ? t('wh.sd.asideMade', { pieces: pieces(k, a.qty), order: k.ltr(a.orderNo), house: iso(houseName || k.tr(a.partyName)), no: k.ltr(a.hoNo) })
        : t('wh.sd.asideMadeNoQty', { order: k.ltr(a.orderNo), house: iso(houseName || k.tr(a.partyName)), no: k.ltr(a.hoNo) })), 'ok'));
      const rules = (s.made || []).map((n, i) => {
        const house = iso(houseName || k.tr(n.partyName));
        const p = pieces(k, round3((n.lines || []).reduce((x, l) => x + (Number(l.qty) || 0), 0)));
        const at = placeNameOf(k, d, n.placeId || 'main');
        // (Stage 2: a slip waiting for «سلّم»: who hands it over, and where.)
        const said = n.status === 'pending'
          ? t(k.seesQty() ? 'wh.sd.madeWait' : 'wh.sd.madeWaitNoQty', { no: k.ltr(n.no), house, pieces: p, who: keepersSaid(k, n.keepers, at), place: iso(at) })
          : k.seesQty() ? t('wh.sd.made', { no: k.ltr(n.no), house, pieces: p }) : t('wh.sd.madeNoQty', { no: k.ltr(n.no), house });
        // (#282 point 7: «🖨️ اطبع» on its own row under the sentence, never in the middle of it.)
        return `${k.rule(n.status === 'pending' ? '⏳' : '✓', esc(said), n.status === 'pending' ? 'warn' : 'ok')}<div class="whs-print">${k.btn(`🖨️ ${t('wh.ws.print')}`, `data-whs-print="${esc(key)}|${i}"`)}</div>`;
      });
      return `<div class="whm" data-whs="${esc(key)}"><div class="whs-block">${head}${asides.join('')}${rules.join('')}</div></div>`;
    }
    const lines = allLines(d);
    if (!lines.length) {
      const why = d.jobs.some((j) => j.issued) ? 'wh.sd.issued' : 'wh.sd.nothing';
      return `<div class="whm" data-whs="${esc(key)}"><div class="whs-block">${head}<p class="muted small">${esc(t(why))}</p></div></div>`;
    }
    const q = k.seesQty();
    const tot = totals(d, s.typed, k.qtyOf);
    const placePick = d.places && d.places.length > 1
      ? `<select data-whs-place="${esc(key)}" ${s.on ? '' : 'disabled'}>${d.places.map((p) => `<option value="${esc(p.id)}" ${p.id === d.place ? 'selected' : ''}>${esc(k.tr(p.name))}${p.sending ? esc(` · ${t('wh.sd.sending')}`) : ''}</option>`).join('')}</select>`
      : `<span class="whs-ro">${esc(k.tr(d.placeName))}</span>`;
    const atHouse = hasHouse(d);
    const hName = k.tr(d.house && d.house.name) || houseName;
    const cols = [[t('wh.col.order'), 'whs-o'], [t('wh.sd.col.blank')], [t('wh.sd.col.need'), 'n'], ...(atHouse ? [[t('wh.sd.col.house', { house: hName })]] : []), [t('wh.sd.col.at', { place: k.tr(d.placeName) })], [t('wh.sd.col.on'), 'n']];
    const foot = [esc(t('wh.ws.total')), '', q ? k.num(tot.need) : '—', ...(atHouse ? [q && tot.house > 1e-9 ? k.num(tot.house) : ''] : []), '', q ? `<span data-whs-total="${esc(key)}">${k.num(tot.on)}</span>` : '—'];
    // (Stage 3, proposal 13, picture ni-w6b: «من: ورشة الفن · عندهم ٦ فاضيين», and the moves say it; nothing moves.)
    const houseRule = atHouse && s.on ? `${k.rule('🏭', esc(q && d.house && d.house.houseFree != null ? t('wh.sd.fromHouse', { house: iso(hName), n: k.num(d.house.houseFree) }) : t('wh.sd.fromHouseNoQty', { house: iso(hName) })), 'ok')}${takesHouse(d) ? k.rule('📝', esc(t('wh.sd.asideNote', { house: iso(hName), order: k.ltr([...new Set(allLines(d).filter((l) => l.takesHouse).map((l) => l.orderNo))].join(k.ar() ? '، ' : ', ')) })), '') : ''}` : '';
    return `<div class="whm" data-whs="${esc(key)}"><div class="whs-block">
        ${head}
        <label class="whs-tick"><input type="checkbox" data-whs-on="${esc(key)}" ${s.on ? 'checked' : ''}> ${esc(d.canHand ? t('wh.sd.tick') : t('wh.sd.tickKeeper', { place: iso(k.tr(d.placeName)) }))}</label>
        <div class="whs-who">
          <div class="field"><label>${esc(t('wh.sd.from'))}</label>${placePick}</div>
          <div class="field"><label>${esc(t('wh.sd.by'))}</label><span class="whs-ro">${esc(d.canHand ? k.who(d.hander) || '' : capital(k, keepersSaid(k, d.keepers, k.tr(d.placeName))))}</span></div>
        </div>
        ${houseRule}
        ${s.on ? k.table(cols, lines.map((l, i) => lineRow(k, s, l, i)), foot, 'stack whs-t') : `<p class="muted small">${esc(t('wh.sd.off'))}</p>`}
        <div data-whs-rule="${esc(key)}">${shortRule(k, s)}</div>
        <div data-whs-cover-box="${esc(key)}">${coverHtml(k, s)}</div>
        ${s.on ? `<div data-whs-slip="${esc(key)}">${slipRule(k, s, houseName)}</div>` : ''}
        ${s.failed ? k.rule('!', esc(s.failed), 'bad') : ''}
      </div></div>`;
  }
  /**
   * What the send's POST carries for this panel: { slip: { place, lines } }, or {} (not ticked, nothing on it, or the
   * block not drawn). Throws, with the words to show, when a number can't be read.
   */
  function body(key) {
    const k = K();
    const s = S.get(key);
    if (!k || !s || !s.data || !s.on || (s.made && s.made.length) || (s.aside && s.aside.length)) return {};
    const r = slipLines(s.data, s.typed, k.qtyOf);
    if (r.error) throw new Error(k.t('wh.sd.badQty', { name: k.tr(r.line.name) }));
    // (Stage 2: what another place covers, as chosen; only for whoever sees quantities, who saw the choice.)
    const cover = k.seesQty() ? coverBody(coverPlan(s.data, s.typed, k.qtyOf), s.cover) : null;
    // (Stage 3, proposal 13: the printer's or workshop's free pieces of ours set aside first.)
    const house = takesHouse(s.data);
    return r.lines.length || cover || house ? { slip: { place: s.data.place, lines: r.lines, ...(cover ? { cover } : {}), ...(house ? { fromHouse: true } : {}) } } : {};
  }
  /** The send button's words when the blanks go with it («إرسال وتسليم الخامة (٧ قطع)»), else '' (the button's own). */
  function label(key) {
    const k = K();
    const s = S.get(key);
    if (!k || !s || !s.data || !s.on || (s.made && s.made.length) || (s.aside && s.aside.length)) return '';
    const r = slipLines(s.data, s.typed, k.qtyOf);
    if (r.error || !r.lines.length) return '';
    // (Stage 2: without the tick the slip goes with the send to the storekeeper: «إرسال مع إيصال الخامة».)
    const ask = s.data.canHand ? '' : 'Ask';
    return k.seesQty() ? k.t(`wh.sd.sendAnd${ask}`, { pieces: pieces(k, round3(r.lines.reduce((n, l) => n + l.qty, 0))) }) : k.t(`wh.sd.sendAnd${ask}NoQty`);
  }
  /** The send's answer: the slip made (`slip`), or why it wasn't (`slipError`: the send stands). */
  function after(key, answer) {
    const s = S.get(key);
    if (!s || !answer) return;
    const k = K();
    if (answer.slip || (answer.slipAside && answer.slipAside.length)) { s.made = madeOf(answer); s.aside = answer.slipAside || null; s.failed = ''; }
    else if (answer.slipError) s.failed = k ? k.t('wh.sd.notMade', { why: answer.slipError }) : answer.slipError;
  }
  /** Before sending again (a corrected file), or after a send: the block asks again. */
  function forget(key) { S.delete(key); }
  /** Prints the slip made with the send (as «المخزن» → «المطابع والورش» prints it). */
  function print(key, i = 0) {
    const s = S.get(key);
    const n = s && s.made ? s.made[Number(i) || 0] : null;
    if (n && window.AdminWarehouseWs && window.AdminWarehouseWs.printNote) window.AdminWarehouseWs.printNote(n);
  }

  // ---------- Typing (the inputs keep their focus: only the numbers and the marks are drawn again) ----------
  function live(key) {
    const k = K();
    const s = S.get(key);
    if (!k || !s || !s.data) return;
    const tot = totals(s.data, s.typed, k.qtyOf);
    for (const el of document.querySelectorAll(`[data-whs-total="${CSS.escape(key)}"]`)) el.textContent = k.num(tot.on);
    for (const el of document.querySelectorAll(`[data-whs-rule="${CSS.escape(key)}"]`)) el.innerHTML = shortRule(k, s);
    for (const el of document.querySelectorAll(`[data-whs-cover-box="${CSS.escape(key)}"]`)) el.innerHTML = coverHtml(k, s);
    for (const el of document.querySelectorAll(`[data-whs-slip="${CSS.escape(key)}"]`)) el.innerHTML = slipRule(k, s, s.houseName || '');
    // (Each line's mark and colour: drawn again in place, never the whole panel, so a click on «إرسال» isn't lost.)
    allLines(s.data).forEach((l, i) => {
      const x = lineState(k, s, l);
      const id = `${key}|${i}`;
      for (const el of document.querySelectorAll(`[data-whs-mark="${CSS.escape(id)}"]`)) el.innerHTML = markOf(k, x);
      for (const el of document.querySelectorAll(`[data-whs-row="${CSS.escape(id)}"]`)) { el.classList.toggle('bad', x.over); el.classList.toggle('flag', !x.over && x.missing > 1e-9); }
      for (const el of document.querySelectorAll(`[data-whs-q="${CSS.escape(id)}"]`)) el.classList.toggle('bad', x.over);
    });
    const said = label(key);
    for (const el of document.querySelectorAll(`[data-send-go="${CSS.escape(key)}"]`)) if (!el.disabled && said) el.textContent = said;
  }
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el || !el.dataset || el.dataset.whsQ == null) return;
    const [key, i] = el.dataset.whsQ.split('|');
    const s = S.get(key);
    const l = s && s.data ? allLines(s.data)[Number(i)] : null;
    if (!l) return;
    s.typed[keyOf(l)] = el.value;
    live(key);
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el || !el.dataset) return;
    if (el.dataset.whsOn != null) {
      const s = S.get(el.dataset.whsOn);
      if (s) { s.on = el.checked; redraw(el.dataset.whsOn); }
      return;
    }
    if (el.dataset.whsCover != null) {
      const s = S.get(el.dataset.whsCover);
      if (s) { s.cover = el.value; live(el.dataset.whsCover); }
      return;
    }
    if (el.dataset.whsPlace != null) {
      const s = S.get(el.dataset.whsPlace);
      if (!s) return;
      Object.assign(s, { place: el.value, data: null, typed: {}, err: '' });
      load(el.dataset.whsPlace, s);
      redraw(el.dataset.whsPlace);
    }
  });
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-whs-print]') : null;
    if (b) { const [key, i] = b.dataset.whsPrint.split('|'); print(key, i); }
  });

  return { helpers, html, body, label, after, forget, print, onRedraw(fn) { redraw = typeof fn === 'function' ? fn : () => {}; } };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehouseSend;
