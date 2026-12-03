/*
 * Admin → «المخزن» → «جرد» (picture wh-6, approved by Management on 3 Dec 2026, #202; mock-up docs/warehouse/mockup/
 * pages.js "6."; the rules: docs/warehouse/how-it-works.md §5 "Control" and "The first count", W-17, W-48 to W-53,
 * W-61 to W-66).
 *
 *  - The numbers: this week's spot check, the next full count, the differences waiting for Management, the first count.
 *  - A count (CNT-…), blind: the month's full count, the week's spot check (5 lines the system picks) or lines the
 *    person chooses (POST /counts; a line in another count is refused, whCountBusy). Each line counted with the
 *    scan sheet or the list, in any digits, then «سجّل الجرد» (POST /counts/:id/lines). The number the system expects
 *    is never shown here to anyone without «الموافقات»: the server leaves it out, and nothing here works it out.
 *  - «بعد ما يتسجل»: what matched, and each difference: put in at once, or waiting for Management (the person's
 *    «فرق الجرد محتاج موافقة»). Management sees the count differences' cards here too (js/admin-warehouse-decide.js).
 *  - The first count (W-17) for the stock items never counted (the home's «اجردهم» opens this part): every size and
 *    colour of an item, 0 where there is none (POST /opening; whCountAll says which item is not complete).
 *  - Waste «هالك»: lines, a reason and photos (POST /waste, then each photo to POST /notes/:id/photos as it is);
 *    taken off the shelf at once, or waiting for Management (the person's «الهالك محتاج موافقة»).
 *
 * Registers into js/admin-warehouse.js (AdminWarehouse.register('count', …)). Words: js/i18n-admin-warehouse-count.js;
 * styles: css/admin-warehouse-count.css. The pure helpers need no page (test/wh-ui-count.test.js).
 */
(() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  /** A line's key, safe in an HTML attribute (a NUL would come back as U+FFFD). */
  const keyOf = (materialId, variantId) => JSON.stringify([String(materialId == null ? '' : materialId), typeof variantId === 'string' ? variantId : '']);
  /** A line still to count (or to count again, as Management asked). */
  const isOpenLine = (l) => l && (l.status === 'open' || l.status === 'recount');
  const RANK = { spot: 0, month: 1, free: 2 };
  /** Every count the screen knows: open (to count or waiting), the latest done, and one asked for by its id. */
  const allCounts = (d) => [...((d && d.open) || []), ...((d && d.done) || []), ...(d && d.one ? [d.one] : [])];
  /** The count the card shows: the one asked for, else the first with lines still to count (the week's, the month's, chosen lines), else none. */
  function currentCount(d, wantId) {
    if (wantId) {
      const n = allCounts(d).find((x) => x.id === wantId);
      if (n) return n;
    }
    const open = ((d && d.open) || []).filter((n) => (n.lines || []).some(isOpenLine));
    return open.slice().sort((a, b) => (RANK[a.kind] ?? 3) - (RANK[b.kind] ?? 3))[0] || null;
  }
  /** How far a count is: its lines saved, or typed now, of all of them. */
  function progress(note, typed = {}) {
    const lines = (note && note.lines) || [];
    const done = lines.filter((l) => !isOpenLine(l) || String(typed[keyOf(l.materialId, l.variantId)] ?? '').trim() !== '').length;
    return { done, total: lines.length };
  }
  /** The lines typed, to save: [{ materialId, variantId, counted }]; `bad`: the keys typed that are not a number of 0 or more. */
  function toSave(note, typed, qtyOf) {
    const lines = [];
    const bad = [];
    for (const l of (note && note.lines) || []) {
      if (!isOpenLine(l)) continue;
      const k = keyOf(l.materialId, l.variantId);
      const v = (typed || {})[k];
      if (v == null || String(v).trim() === '') continue;
      const q = qtyOf(v, { min: 0 });
      if (q === undefined) bad.push(k);
      else lines.push({ materialId: l.materialId, variantId: l.variantId || '', counted: q });
    }
    return { lines, bad };
  }
  /** After saving: how many lines match, the lines with a difference (waiting, put in, rejected) and how many are to count again. */
  function outcome(note) {
    const lines = (note && note.lines) || [];
    return { ok: lines.filter((l) => l.status === 'ok').length, off: lines.filter((l) => ['waiting', 'applied', 'rejected'].includes(l.status)), recount: lines.filter((l) => l.status === 'recount').length };
  }
  /** Differences waiting for Management over the counts not done: { lines, nos }. */
  function waitingOf(d) {
    const nos = [];
    let lines = 0;
    for (const c of (d && d.open) || []) {
      const w = (c.lines || []).filter((l) => l.status === 'waiting').length;
      if (w) { lines += w; nos.push(c.no); }
    }
    return { lines, nos };
  }
  /** Lines in a count now (to count, to count again, waiting): Map(key → that count's number), as the server keeps them (W-61). */
  function busyOf(d) {
    const out = new Map();
    for (const c of (d && d.open) || []) for (const l of c.lines || []) if (isOpenLine(l) || l.status === 'waiting') out.set(keyOf(l.materialId, l.variantId), c.no);
    return out;
  }
  /** The first count: an item's lines to count, every size × colour its product lists now (none gone, none unsplit). */
  const openingLines = (item) => ((item && item.lines) || []).filter((l) => !l.gone && !l.unsplit);
  /** The first count of one item as typed: the lines to send, the lines left empty, the ones that are not a number. */
  function openingBody(item, typed, qtyOf) {
    const lines = [];
    const missing = [];
    const bad = [];
    for (const l of openingLines(item)) {
      const v = (typed || {})[l.id || ''];
      if (v == null || String(v).trim() === '') { missing.push(l.id || ''); continue; }
      const q = qtyOf(v, { min: 0 });
      if (q === undefined) bad.push(l.id || '');
      else lines.push({ materialId: item.id, variantId: l.id || '', counted: q });
    }
    return { lines, missing, bad };
  }
  /** Which words say a number of items (Arabic: صنف واحد، صنفين، ٣ أصناف، ١١ صنف). */
  const countWord = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n >= 3 && n <= 10 ? 'few' : 'many');
  /** Waste as typed: { body: { lines, reason } } to send, or { error: a word key }. */
  function wasteBody(form, qtyOf) {
    const f = form || {};
    const lines = [];
    for (const l of f.lines || []) {
      const q = qtyOf(l.qty, { min: 0 });
      if (q === undefined || !(q > 0)) return { error: 'wh.cnt.w.badQty' };
      lines.push({ materialId: l.materialId, variantId: l.variantId || '', qty: q });
    }
    if (!lines.length) return { error: 'wh.cnt.w.empty' };
    const reason = String(f.reason || '').trim();
    if (reason.length < 2) return { error: 'wh.cnt.w.needReason' };
    return { body: { lines, reason } };
  }
  const helpers = { keyOf, isOpenLine, currentCount, progress, toSave, outcome, waitingOf, busyOf, openingLines, openingBody, countWord, wasteBody };
  window.AdminWarehouseCount = { helpers };
  if (!window.AdminWarehouse || typeof document === 'undefined') return;

  // ==================== The part ====================
  const W = window.AdminWarehouse;
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const ST = (kit) => {
    const st = kit.state('count');
    st.typed ||= {};
    st.op ||= {};
    st.opSent ||= {};
    st.free ||= [];
    return st;
  };
  const typedOf = (st, id) => (st.typed[id] ||= {});
  const sepOf = (kit) => (kit.ar() ? '، ' : ' · ');
  const itemsSaid = (kit, n) => t(`wh.cnt.n.${countWord(n)}`, { n: kit.num(n) });
  const unitWord = (kit, u) => { const w = kit.unit(u); return kit.ar() ? w : w.toLowerCase(); };
  const monthName = (kit, m) => (/^\d{4}-\d{2}$/.test(String(m || '')) ? new Date(`${m}-15T12:00:00Z`).toLocaleDateString(kit.ar() ? 'ar-EG' : 'en-GB', { month: 'long', timeZone: 'UTC' }) : '');
  const nameOf = (kit, l) => kit.lineName(l.materialId, l.variantId) || kit.tr(l.name) || '';
  const iconOf = (kit, materialId) => { const m = kit.itemOf(materialId); return kit.ico(kit.KIND_ICO[m && m.kind] || '📦'); };
  const root = () => document.getElementById('wh-root');
  /** #216: the keypad: whole numbers for an item counted in pieces (the server refuses fractions), a decimal point for metres, litres… */
  const keypad = (unit) => (!unit || unit === 'piece' ? 'numeric' : 'decimal');
  const needsOk = (kit, flag) => ((kit.me() && kit.me().perms) || []).includes(flag);

  async function load(kit) {
    const st = ST(kit);
    // (Phase 2, stage 3: the counts and waste of the place shown, W-88.)
    const [data, waste] = await Promise.all([kit.api(kit.withPlace('/api/admin/warehouse/counts')), kit.api(kit.withPlace('/api/admin/warehouse/waste')).catch(() => null)]);
    const d = { ...(data || {}), waste };
    // (A count not among the open and latest done ones: asked for by its id.)
    if (st.countId && !allCounts(d).some((n) => n.id === st.countId)) {
      try { d.one = (await kit.api(`/api/admin/warehouse/counts/${encodeURIComponent(st.countId)}`)).note; } catch (e) { st.countId = null; }
    }
    return d;
  }

  // ---------- The numbers ----------
  function numsHtml(kit, d) {
    const spot = d.spot || { lines: [] };
    const spotNote = allCounts(d).find((n) => n.id === spot.noteId) || null;
    const spotDone = Boolean(spotNote && !(spotNote.lines || []).some(isOpenLine));
    const month = d.month || {};
    const w = waitingOf(d);
    const op = (kit.home() && kit.home().opening) || {};
    const first = (op.notes || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)))[0] || null;
    const left = (op.toCount || []).length;
    return `<div class="wnums four">
      ${kit.numBox(esc(itemsSaid(kit, (spot.lines || []).length)), t('wh.countKind.spot'), esc(spotDone ? t('wh.cnt.spotDone') : (spot.lines || []).length ? t('wh.cnt.spotPicked', { day: kit.longDay(spot.from) }) : t('wh.cnt.spotNone')), spotDone ? 'good' : 'warn')}
      ${kit.numBox(esc(kit.day(month.due)), t(month.done ? 'wh.cnt.monthDone' : 'wh.cnt.nextFull'), esc(t('wh.cnt.beforeLock', { month: monthName(kit, month.month) })), month.done ? 'good' : '')}
      ${kit.numBox(kit.num(w.lines), t(w.lines > 1 ? 'wh.cnt.waitingDiffs' : 'wh.cnt.waitingDiff'), w.nos.length ? w.nos.map((no) => kit.noteNo(no)).join(' ') : esc(t('wh.cnt.noneWaiting')), w.lines ? 'bad' : '')}
      ${kit.numBox(esc(first ? kit.day(first.date) : t('wh.cnt.firstNot')), t('wh.cnt.first'), esc(left ? t('wh.cnt.firstLeft', { items: itemsSaid(kit, left) }) : t('wh.cnt.firstSub')), first && !left ? 'good' : first ? '' : 'warn')}
    </div>`;
  }

  // ---------- The count (picture wh-6) ----------
  function lineRow(kit, n, l, typed, canCount) {
    const k = keyOf(l.materialId, l.variantId);
    const m = kit.itemOf(l.materialId);
    const name = nameOf(kit, l);
    const status = isOpenLine(l) ? (l.status === 'recount' ? kit.tag(t('wh.cnt.st.recount'), 'amber') : '') : kit.tag(t(`wh.cnt.st.${l.status}`), { ok: 'green', waiting: 'amber', applied: 'blue', rejected: '' }[l.status] || '');
    // (Where it sits, «رف A3», when the item says (W-68), then its code and how it is counted.)
    const sub = [m && m.location ? esc(t('wh.cnt.loc', { loc: m.location })) : '', l.code ? kit.code(l.code) : '', esc(t('wh.cnt.byUnit', { unit: unitWord(kit, l.unit || (m && m.unit)) }))].filter(Boolean).join(esc(sepOf(kit)));
    // (#222: pieces set aside for waste waiting for approval leave the shelf once it is approved: not counted with it.)
    const waste = isOpenLine(l) && Array.isArray(l.wasteNos) && l.wasteNos.length ? `<small class="wcnt-waste">${esc(t('wh.cnt.wasteOut'))} ${l.wasteNos.map((no) => kit.noteNo(no)).join(' ')}</small>` : '';
    let side;
    if (isOpenLine(l) && canCount && n.status === 'open') {
      side = `<input class="win big wcnt-in" type="text" inputmode="${keypad(l.unit || (m && m.unit))}" autocomplete="off" enterkeyhint="next" data-wcnt-in="${esc(k)}" value="${esc(typed[k] ?? '')}" placeholder="${esc(t('wh.cnt.typeCount'))}" aria-label="${esc(name)}">`;
    } else side = `<span class="win big dim">${l.counted != null ? kit.num(l.counted) : isOpenLine(l) || l.status === 'cancelled' ? '' : '✓'}</span>`;
    const hay = `${name} ${kit.tr(l.name)} ${l.code || ''}`.toLowerCase();
    return `<div class="wrow wcnt-row${isOpenLine(l) ? '' : ' saved'}" data-wcnt-row="${esc(k)}" data-wcnt-hay="${esc(hay)}">${iconOf(kit, l.materialId)}<div><b>${esc(name)}</b><small>${sub}${status ? ` ${status}` : ''}</small>${waste}</div><div class="wcnt-q">${side}</div></div>`;
  }
  function countHtml(kit, d, n) {
    const st = ST(kit);
    const typed = typedOf(st, n.id);
    const canCount = kit.has('wh.count');
    const open = n.status === 'open' && (n.lines || []).some(isOpenLine);
    const p = progress(n, typed);
    const blindRule = kit.rule('🙈', `<b>${esc(t('wh.cnt.blindB'))}</b> ${esc(t(kit.can('approvals') ? 'wh.cnt.blindMg' : 'wh.cnt.blindYou'))}`);
    const closed = n.status === 'cancelled'
      ? kit.rule('✕', esc(t('wh.cnt.cancelledRule', { who: kit.who(n.cancelled && n.cancelled.by), when: kit.when(n.cancelled && n.cancelled.at) })))
      : kit.rule('✓', esc(t((n.lines || []).some((l) => l.status === 'waiting') ? 'wh.cnt.waitingAll' : 'wh.cnt.closed')), 'ok');
    // (#226: a count in progress is cancelled while nothing of it waits for Management: his to decide, as before.)
    const cancel = n.status === 'open' && canCount && !(n.lines || []).some((l) => l.status === 'waiting') ? `<button type="button" class="btn no-btn" data-wcnt-cancel>${esc(t('wh.cnt.cancel'))}</button>` : '';
    return `<div class="wcard wcnt" data-wcnt="${esc(n.id)}">
      <div class="whead"><h2>${esc(t(`wh.countKind.${n.kind || 'free'}`))} ${kit.noteNo(n.no)}<small>${esc(t('wh.cnt.startedBy', { who: kit.who(n.by), when: kit.when(n.at) }))}</small></h2>${open && canCount ? `<button type="button" class="btn btn-sm" data-wcnt-scan>📷 ${esc(t('wh.scan.btn'))}</button>` : ''}</div>
      ${open ? blindRule : closed}
      ${(n.lines || []).length > 12 ? `<div class="wtool"><input type="search" class="wcnt-find" data-wcnt-filter dir="auto" autocomplete="off" placeholder="${esc(t('wh.cnt.find'))}" aria-label="${esc(t('wh.cnt.find'))}" value="${esc(st.filter || '')}"></div>` : ''}
      <div class="wrows">${(n.lines || []).map((l) => lineRow(kit, n, l, typed, canCount)).join('')}</div>
      ${open && canCount ? `<div class="wacts wcnt-foot"><span class="muted small" data-wcnt-prog>${esc(t('wh.cnt.ofN', { n: kit.num(p.done), total: kit.num(p.total) }))}</span><span class="wacts">${cancel}<button type="button" class="btn btn-primary" data-wcnt-save>${esc(t('wh.cnt.save'))}</button></span></div>` : ''}
    </div>`;
  }
  /** «بعد ما يتسجل»: before anything is saved, what happens then; after, what matched and each difference. */
  function offSaid(kit, l) {
    const name = nameOf(kit, l);
    const tail = t(`wh.cnt.tail.${l.status}`);
    let head;
    // (The system's number comes only to Management: the server sends it to no one else.)
    if (l.system != null && l.counted != null && l.diff != null) head = t('wh.cnt.offMg', { name, system: kit.num(l.system), counted: kit.num(l.counted), diff: t(Number(l.diff) < 0 ? 'wh.cnt.short' : 'wh.cnt.over', { n: kit.num(Math.abs(Number(l.diff))) }) });
    else if (l.counted != null) head = t('wh.cnt.offBlind', { name, counted: kit.num(l.counted) });
    else head = t('wh.cnt.offBlindNoQty', { name });
    return `${head} ${tail}`;
  }
  function afterHtml(kit, n) {
    const o = outcome(n);
    const step = (mark, cls, text) => `<li><i class="${cls}" aria-hidden="true">${mark}</i><span>${esc(text)}</span></li>`;
    const steps = [];
    if (!o.ok && !o.off.length) {
      steps.push(step('✓', 'ok', t('wh.cnt.ruleMatch')));
      steps.push(step('!', 'bad', t(needsOk(kit, 'wh.countNeedsOk') ? 'wh.cnt.ruleOk' : 'wh.cnt.ruleNow')));
    } else {
      if (o.ok) steps.push(step('✓', 'ok', o.ok === 1 ? t('wh.cnt.afterMatch1') : t('wh.cnt.afterMatch', { items: itemsSaid(kit, o.ok) })));
      for (const l of o.off) steps.push(step('!', 'bad', offSaid(kit, l)));
    }
    return `<div class="wcard wcnt-after"><h2>${esc(t('wh.cnt.after'))}</h2><ol class="wsteps">${steps.join('')}</ol></div>`;
  }

  // ---------- Starting a count ----------
  function startHtml(kit, d, back) {
    const st = ST(kit);
    const can = kit.has('wh.count');
    const spot = d.spot || { lines: [] };
    const month = d.month || {};
    const counts = allCounts(d);
    const spotNote = counts.find((n) => n.id === spot.noteId) || null;
    const monthNote = counts.find((n) => n.id === month.noteId) || null;
    const lines = d.lines || [];
    const sep = esc(sepOf(kit));
    const goFor = (kind, note) => {
      if (!can) return '';
      if (note && (note.lines || []).some(isOpenLine)) return `<div class="wacts"><button type="button" class="btn btn-sm btn-dark" data-wcnt-open="${esc(note.id)}">${esc(t('wh.cnt.continue'))}</button></div>`;
      if (note) return `<div class="wacts">${kit.tag(t(note.status === 'waiting' ? 'wh.cnt.st.waiting' : 'wh.cnt.done'), note.status === 'waiting' ? 'amber' : 'green')}</div>`;
      return `<div class="wacts"><button type="button" class="btn btn-sm btn-dark" data-wcnt-start="${kind}">${esc(t('wh.todo.countGo'))}</button></div>`;
    };
    const rows = [];
    if (!lines.length) rows.push(kit.rule('🧮', esc(t('wh.cnt.noLines')), 'warn'));
    else {
      const spotNames = (spot.lines || []).map((l) => nameOf(kit, l));
      const said = spotNames.length > 3 ? `${spotNames.slice(0, 3).join(kit.ar() ? '، ' : ', ')}${kit.ar() ? '، ' : ', '}${t('wh.andMore', { n: kit.num(spotNames.length - 3) })}` : spotNames.join(kit.ar() ? '، ' : ', ');
      if ((spot.lines || []).length) rows.push(kit.row(kit.ico('🔍', 'green'), esc(t('wh.cnt.spotLine', { items: itemsSaid(kit, spot.lines.length) })), esc(said), goFor('spot', spotNote), 'data-wcnt-kind="spot"'));
      rows.push(kit.row(kit.ico('🗓️', 'amber'), esc(t('wh.cnt.monthLine', { n: kit.num(lines.length) })), esc(t('wh.cnt.monthDue', { day: kit.day(month.due) })), goFor('month', monthNote), 'data-wcnt-kind="month"'));
      rows.push(kit.row(kit.ico('☑️', 'blue'), esc(t('wh.cnt.freeLine')), esc(t('wh.cnt.freeSub')), can ? `<div class="wacts"><button type="button" class="btn btn-sm" data-wcnt-free aria-expanded="${Boolean(st.freeOpen)}">${esc(t('wh.cnt.choose'))}</button></div>` : '', 'data-wcnt-kind="free"'));
    }
    let picker = '';
    if (st.freeOpen && can && lines.length) {
      const busy = busyOf(d);
      const q = String(st.freeQ || '').trim().toLowerCase();
      const opts = lines.map((l) => {
        const k = keyOf(l.materialId, l.variantId);
        const name = nameOf(kit, l);
        const hay = `${name} ${kit.tr(l.name)} ${l.code || ''}`.toLowerCase();
        const inNo = busy.get(k);
        return `<label class="wcnt-opt${inNo ? ' off' : ''}" data-wcnt-hay="${esc(hay)}"${q && !hay.includes(q) ? ' hidden' : ''}><input type="checkbox" data-wcnt-pick="${esc(k)}"${st.free.includes(k) ? ' checked' : ''}${inNo ? ' disabled' : ''}><span><b>${esc(name)}</b><small>${l.code ? kit.code(l.code) : ''}${inNo ? `${l.code ? sep : ''}${esc(t('wh.cnt.inCount', { no: inNo }))}` : ''}</small></span></label>`;
      }).join('');
      picker = `<div class="wcnt-free">
        <input type="search" class="wcnt-find" data-wcnt-freeq dir="auto" autocomplete="off" placeholder="${esc(t('wh.cnt.find'))}" aria-label="${esc(t('wh.cnt.find'))}" value="${esc(st.freeQ || '')}">
        <div class="wcnt-pick">${opts}</div>
        <div class="wacts wcnt-foot"><span></span><button type="button" class="btn btn-primary" data-wcnt-free-go${st.free.length ? '' : ' disabled'}>${esc(t('wh.cnt.startN', { n: kit.num(st.free.length) }))}</button></div>
      </div>`;
    }
    return `<div class="wcard wcnt-start">
      <div class="whead"><h2>${esc(t('wh.cnt.start'))}<small>${esc(t('wh.cnt.startSub'))}</small></h2>${back ? `<button type="button" class="btn btn-sm" data-wcnt-back>${esc(t('wh.cnt.back'))}</button>` : ''}</div>
      ${kit.atLine()}
      ${rows.length && lines.length ? `<div class="wrows">${rows.join('')}</div>` : rows.join('')}
      ${picker}
    </div>`;
  }

  // ---------- The counts, open and done ----------
  function listHtml(kit, d, cur) {
    const list = [...((d && d.open) || []), ...((d && d.done) || []).slice(0, 10)];
    const can = kit.has('wh.count');
    const rows = list.map((n) => {
      const o = outcome(n);
      const p = progress(n);
      const st = n.status === 'open' ? kit.tag(t('wh.cnt.stc.open'), 'blue') : n.status === 'waiting' ? kit.tag(t('wh.cnt.st.waiting'), 'amber') : n.status === 'cancelled' ? kit.tag(t('wh.cnt.stc.cancelled'), '') : kit.tag(t('wh.cnt.stc.done'), 'green');
      const res = n.status === 'open' ? t('wh.cnt.ofN', { n: kit.num(p.done), total: kit.num(p.total) }) : t('wh.cnt.res', { ok: kit.num(o.ok), off: kit.num(o.off.length) });
      return { cls: cur && cur.id === n.id ? 'flag' : '', attrs: `data-wcnt-open="${esc(n.id)}" tabindex="0" role="button"`, cells: [`${kit.noteNo(n.no)} ${st}`, esc(t(`wh.countKind.${n.kind || 'free'}`)), kit.num((n.lines || []).length), esc(kit.who(n.by)), esc(kit.when(n.at)), esc(res)] };
    });
    return `<div class="wcard wcnt-list">
      <div class="whead"><h2>${esc(t('wh.cnt.list'))}<small>${esc(t('wh.cnt.listSub'))}</small></h2>${can && cur ? `<button type="button" class="btn btn-sm" data-wcnt-new>${esc(t('wh.cnt.new'))}</button>` : ''}</div>
      ${rows.length ? kit.table([[t('wh.col.note')], [t('wh.cnt.col.kind')], [t('wh.cnt.col.lines'), 'n'], [t('wh.col.by')], [t('wh.col.when')], [t('wh.cnt.col.result')]], rows) : kit.empty(t('wh.cnt.noCounts'))}
    </div>`;
  }

  // ---------- The first count (W-17) ----------
  function openingHtml(kit) {
    const op = kit.home() && kit.home().opening;
    if (!op || !(op.toCount || []).length || !kit.has('wh.count')) return '';
    const st = ST(kit);
    const list = op.toCount.map((id) => kit.itemOf(id)).filter(Boolean);
    if (!list.length) return '';
    const rows = list.map((m) => {
      const ls = openingLines(m);
      const sent = st.opSent[m.id];
      const side = sent ? `<div class="wacts">${kit.tag(t('wh.cnt.op.sent'), 'amber')}</div>` : st.opItem === m.id ? '' : `<div class="wacts"><button type="button" class="btn btn-sm btn-dark" data-wcnt-op="${esc(m.id)}">${esc(t('wh.cnt.op.go'))}</button></div>`;
      return kit.row(kit.ico(kit.KIND_ICO[m.kind] || '📦'), esc(m.name), `${kit.kindTag(m.kind)} ${esc(ls.length > 1 ? t('wh.cnt.op.lines', { n: kit.num(ls.length) }) : t('wh.cnt.op.one'))}`, side, `data-wcnt-opitem="${esc(m.id)}"`);
    }).join('');
    const cur = list.find((m) => m.id === st.opItem && !st.opSent[m.id]) || null;
    let form = '';
    if (cur) {
      const typed = st.op[cur.id] || {};
      const ls = openingLines(cur);
      const cells = ls.map((l) => {
        const label = kit.linePart(l) || cur.name;
        return `<label class="wcnt-cell" for="wcnt-op-${esc(cur.id)}-${esc(l.id || 'one')}"><span><b>${l.hex ? `<span class="sw" style="background:${esc(l.hex)}" aria-hidden="true"></span>` : ''}${esc(label)}</b>${l.code ? `<small>${kit.code(l.code)}</small>` : ''}</span>
          <input class="win big wcnt-in" type="text" inputmode="${keypad(cur.unit)}" autocomplete="off" id="wcnt-op-${esc(cur.id)}-${esc(l.id || 'one')}" data-wcnt-opin="${esc(l.id || '')}" value="${esc(typed[l.id || ''] ?? '')}" placeholder="${esc(t('wh.cnt.typeCount'))}"></label>`;
      }).join('');
      const left = ls.filter((l) => String(typed[l.id || ''] ?? '').trim() === '').length;
      form = `<div class="wcnt-op" data-wcnt-opform="${esc(cur.id)}">
        <h3>${esc(cur.name)} <small>${esc(t('wh.cnt.byUnit', { unit: unitWord(kit, cur.unit) }))}</small></h3>
        <div class="wcnt-grid">${cells}</div>
        <div class="wacts wcnt-foot"><span class="muted small" data-wcnt-opleft>${left ? esc(t('wh.cnt.op.left', { n: kit.num(left) })) : ''}</span><span class="wacts">${ls.length > 1 ? `<button type="button" class="btn" data-wcnt-op-zero>${esc(t('wh.cnt.op.zero'))}</button>` : ''}<button type="button" class="btn btn-primary" data-wcnt-op-save>${esc(t('wh.cnt.op.save'))}</button></span></div>
      </div>`;
    }
    return `<div class="wcard wcnt-opening">
      <div class="whead"><h2>${esc(t('wh.countKind.opening'))}<small>${esc(t('wh.cnt.firstLeft', { items: itemsSaid(kit, list.length) }))}</small></h2></div>
      ${kit.rule('🧮', esc(t('wh.cnt.op.rule')), 'warn')}
      <div class="wrows">${rows}</div>
      ${form}
    </div>`;
  }

  // ---------- Waste «هالك» ----------
  function wasteHtml(kit, d) {
    const st = ST(kit);
    const f = st.waste;
    const can = kit.has('wh.waste');
    const notes = ((d.waste && d.waste.notes) || []).slice(0, 5);
    const sep = sepOf(kit);
    let form = '';
    if (f && can) {
      const lines = f.lines.map((l, i) => `<div class="wrow wcnt-row">${iconOf(kit, l.materialId)}<div><b>${esc(l.name)}</b>${l.code ? `<small>${kit.code(l.code)}</small>` : ''}</div><div class="wcnt-q wcnt-wq"><input class="win wcnt-in" type="text" inputmode="${keypad((kit.itemOf(l.materialId) || {}).unit)}" autocomplete="off" data-wcnt-wqty="${i}" value="${esc(l.qty ?? '')}" placeholder="${esc(t('wh.cnt.w.howMany'))}" aria-label="${esc(`${t('wh.cnt.w.howMany')}: ${l.name}`)}"><button type="button" class="btn btn-sm" data-wcnt-w-rm="${i}" aria-label="${esc(`${t('wh.cnt.w.remove')}: ${l.name}`)}">✕</button></div></div>`).join('');
      const photos = f.files.map((x, i) => `<span class="phot wcnt-ph"><img alt="" src="${esc(x.url)}"><button type="button" class="wcnt-ph-rm" data-wcnt-w-ph-rm="${i}" aria-label="${esc(t('wh.cnt.w.remove'))}">✕</button></span>`).join('');
      form = `<div class="wcnt-wform">
        ${kit.rule(needsOk(kit, 'wh.wasteNeedsOk') ? '✋' : 'ℹ️', esc(t(needsOk(kit, 'wh.wasteNeedsOk') ? 'wh.cnt.w.waits' : 'wh.cnt.w.now')), needsOk(kit, 'wh.wasteNeedsOk') ? 'warn' : '')}
        ${lines ? `<div class="wrows">${lines}</div>` : ''}
        <div class="wacts wcnt-wadd"><button type="button" class="btn btn-sm" data-wcnt-w-line>📷 ${esc(t('wh.cnt.w.line'))}</button></div>
        <label class="f" for="wcnt-w-reason">${esc(t('wh.cnt.w.reason'))}</label>
        <input id="wcnt-w-reason" class="wcnt-find" type="text" maxlength="200" dir="auto" autocomplete="off" data-wcnt-wreason value="${esc(f.reason || '')}" placeholder="${esc(t('wh.cnt.w.reasonPh'))}">
        <span class="f wcnt-wph">${esc(t('wh.cnt.w.photos'))}</span>
        <div class="wacts">${photos}${f.files.length < 6 ? `<label class="phot add">+ ${esc(t('wh.cnt.w.photo'))}<input type="file" accept="image/*" multiple hidden data-wcnt-w-files></label>` : ''}</div>
        <div class="wacts wcnt-foot"><button type="button" class="btn" data-wcnt-w-cancel>${esc(t('wh.cnt.w.cancel'))}</button><button type="button" class="btn btn-primary" data-wcnt-w-save>${esc(t('wh.cnt.w.save'))}</button></div>
      </div>`;
    }
    const recent = notes.map((n) => {
      const lines = (n.lines || []).map((l) => `${nameOf(kit, l)}${l.qty != null ? ` ×${kit.num(l.qty)}` : ''}`).join(kit.ar() ? '، ' : ', ');
      const tagged = n.status === 'waiting' ? kit.tag(t('wh.cnt.st.waiting'), 'amber') : n.status === 'rejected' ? kit.tag(t('wh.cnt.w.st.rejected'), 'red') : kit.tag(t('wh.cnt.w.st.done'), 'green');
      // (#227: no photo once Management decided, approved or rejected: the server refuses it too.)
      const addPh = can && !n.decided && n.status !== 'rejected' && (n.photos || []).length < 6 ? `<label class="btn btn-sm wcnt-addph">📷 + ${esc(t('wh.cnt.w.photo'))}<input type="file" accept="image/*" hidden data-wcnt-wphoto="${esc(n.id)}" data-wcnt-wno="${esc(n.no)}"></label>` : '';
      const pics = (n.photos || []).map((p) => `<span class="phot sm"><img alt="" data-whd-photo="${esc(n.id)}|${esc(p.n)}"></span>`).join('');
      // (#225: rejected: Management's reason, where the storekeeper sees «اترفض».)
      const why = n.status === 'rejected' && n.decided && n.decided.why ? `<small class="wcnt-why"><b>${esc(t('wh.cnt.w.why'))}</b> <bdi>${esc(n.decided.why)}</bdi></small>` : '';
      return `<div class="wrow wcnt-wnote">${kit.ico('🗑️', 'red')}<div><b>${kit.noteNo(n.no)} ${esc(n.reason || '')}</b> ${tagged}<small>${esc(lines)}${esc(sep)}${esc(kit.who(n.by))} ${esc(kit.when(n.at))}</small>${why}${pics ? `<span class="wcnt-pics">${pics}</span>` : ''}</div>${addPh ? `<div class="wacts">${addPh}</div>` : ''}</div>`;
    }).join('');
    return `<div class="wcard wcnt-waste">
      <div class="whead"><h2>${esc(t('wh.note.waste'))}<small>${esc(t('wh.cnt.w.sub'))}</small></h2>${can && !f ? `<button type="button" class="btn btn-sm" data-wcnt-w-add>${esc(t('wh.cnt.w.add'))}</button>` : ''}</div>
      ${f ? kit.atLine() : ''}
      ${form}
      <h3 class="wcnt-wrecent">${esc(t('wh.cnt.w.recent'))}</h3>
      ${recent ? `<div class="wrows">${recent}</div>` : kit.empty(t('wh.cnt.w.none'))}
    </div>`;
  }

  // ---------- The part ----------
  function html(kit, d) {
    if (!d) return `<p class="muted">${esc(t('wh.loading'))}</p>`;
    const st = ST(kit);
    const cur = currentCount(d, st.countId);
    const shown = st.picking || !cur ? null : cur;
    return `${numsHtml(kit, d)}
      <div class="g2">
        <div class="stack">${openingHtml(kit)}${shown ? countHtml(kit, d, shown) : startHtml(kit, d, Boolean(st.picking && cur))}</div>
        <div class="stack">${shown && shown.status !== 'cancelled' ? afterHtml(kit, shown) : ''}${kit.can('approvals') ? '<div class="wh-dec-box" data-whd-here hidden></div>' : ''}${wasteHtml(kit, d)}</div>
      </div>
      ${listHtml(kit, d, shown)}`;
  }
  function after(rootEl, kit) {
    const box = rootEl.querySelector('[data-whd-here]');
    if (box && window.AdminWarehouseDecide) {
      window.AdminWarehouseDecide.draw(box, { api: kit.api, onChange: () => { kit.reloadHome().then(() => kit.refresh()).catch(() => {}); } }, { where: 'count', kinds: ['counts'] }).catch(() => {});
    }
    if (window.AdminWarehouseDecide) window.AdminWarehouseDecide.fillPhotos(rootEl);
  }
  const refreshAll = async (kit) => { try { await kit.reloadHome(); } catch (e) { /* the refresh says */ } return kit.refresh(); };

  async function saveCount(kit, d) {
    const st = ST(kit);
    const n = currentCount(d, st.countId);
    if (!n) return;
    const typed = typedOf(st, n.id);
    const r = toSave(n, typed, kit.qtyOf);
    const box = root();
    if (r.bad.length) {
      for (const k of r.bad) { const el = box && [...box.querySelectorAll('[data-wcnt-in]')].find((x) => x.dataset.wcntIn === k); if (el) el.classList.add('bad'); }
      kit.toast(t('wh.cnt.badQty'), 'error');
      return;
    }
    if (!r.lines.length) { kit.toast(t('wh.cnt.nothingTyped'), 'error'); return; }
    const res = await kit.send(`/api/admin/warehouse/counts/${encodeURIComponent(n.id)}/lines`, { lines: r.lines });
    if (!res || !res.note) return;
    for (const l of r.lines) delete typed[keyOf(l.materialId, l.variantId)];
    st.countId = res.note.id;
    const saved = (res.note.lines || []).filter((l) => r.lines.some((x) => keyOf(x.materialId, x.variantId) === keyOf(l.materialId, l.variantId)));
    const ok = saved.filter((l) => l.status === 'ok').length;
    const off = saved.length - ok;
    kit.toast(off ? t('wh.cnt.saved', { ok: kit.num(ok), off: kit.num(off) }) : t('wh.cnt.savedAll', { n: kit.num(saved.length) }));
    await refreshAll(kit);
  }
  /** #226: the count in progress cancelled, once asked: what was typed in it is dropped, its lines free for other counts. */
  async function cancelCount(kit, d) {
    const st = ST(kit);
    const n = currentCount(d, st.countId);
    if (!n) return;
    const ok = await kit.ask({ title: t('wh.cnt.cancelAsk', { no: n.no }), note: t('wh.cnt.cancelNote'), fields: [], ok: t('wh.cnt.cancelOk'), danger: true });
    if (!ok) return;
    const res = await kit.send(`/api/admin/warehouse/counts/${encodeURIComponent(n.id)}/cancel`, {});
    if (!res || !res.note) return;
    delete st.typed[n.id];
    st.countId = null;
    kit.toast(t('wh.cnt.cancelDone', { no: n.no }));
    await refreshAll(kit);
  }
  async function start(kit, kind, lines = null) {
    const st = ST(kit);
    const res = await kit.send('/api/admin/warehouse/counts', { kind, ...(lines ? { lines } : {}), ...kit.placeBody() });
    if (!res || !res.note) return;
    Object.assign(st, { countId: res.note.id, picking: false, freeOpen: false, free: [], freeQ: '', filter: '' });
    await refreshAll(kit);
  }
  async function saveOpening(kit) {
    const st = ST(kit);
    const item = kit.itemOf(st.opItem);
    if (!item || st.sending) return;
    const r = openingBody(item, st.op[item.id] || {}, kit.qtyOf);
    if (r.bad.length) { kit.toast(t('wh.cnt.badQty'), 'error'); return; }
    if (!r.lines.length) { kit.toast(t('wh.cnt.nothingTyped'), 'error'); return; }
    // (Sent as typed: the server says which item is not complete (whCountAll). A storekeeper whose differences need
    // Management's yes: it waits for him (HTTP 202), said by the dashboard.)
    st.sending = true;
    let res = null;
    try {
      res = await kit.api('/api/admin/warehouse/opening', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lines: r.lines }) });
    } catch (e) {
      if (kit.sentForApproval(e)) { st.opSent[item.id] = true; delete st.op[item.id]; st.opItem = null; kit.render(); } else if (e.status !== 401) kit.toast(e.message, 'error');
      return;
    } finally { st.sending = false; }
    delete st.op[item.id];
    st.opItem = null;
    if (res && res.note) kit.toast(t('wh.cnt.op.done', { no: res.note.no }));
    await refreshAll(kit);
  }
  async function saveWaste(kit) {
    const st = ST(kit);
    const f = st.waste;
    if (!f) return;
    const r = wasteBody(f, kit.qtyOf);
    if (r.error) { kit.toast(t(r.error), 'error'); return; }
    const res = await kit.send('/api/admin/warehouse/waste', { ...r.body, ...kit.placeBody() });
    if (!res || !res.note) return;
    // (The photos next, each as it is: the server keeps a JPEG of it.)
    for (const x of f.files) await kit.send(`/api/admin/warehouse/notes/${encodeURIComponent(res.note.id)}/photos`, x.file, { raw: true, headers: { 'Content-Type': x.file.type || 'application/octet-stream' } });
    for (const x of f.files) try { URL.revokeObjectURL(x.url); } catch (e) { /* gone */ }
    st.waste = null;
    kit.toast(t(res.note.status === 'waiting' ? 'wh.cnt.w.doneWait' : 'wh.cnt.w.doneNow', { no: res.note.no }));
    await refreshAll(kit);
  }
  /** After a line is scanned or picked: shown, marked and ready to type in. */
  function goTo(k) {
    const box = root();
    const row = box && [...box.querySelectorAll('[data-wcnt-row]')].find((x) => x.dataset.wcntRow === k);
    if (!row) return false;
    row.hidden = false;
    for (const x of box.querySelectorAll('.wcnt-row.hit')) x.classList.remove('hit');
    row.classList.add('hit');
    row.scrollIntoView({ block: 'center' });
    const inp = row.querySelector('input');
    if (inp) inp.focus({ preventScroll: true });
    return true;
  }
  function updateProgress(kit, d) {
    const st = ST(kit);
    const n = currentCount(d, st.countId);
    const el = root() && root().querySelector('[data-wcnt-prog]');
    if (!n || !el) return;
    const p = progress(n, typedOf(st, n.id));
    el.textContent = t('wh.cnt.ofN', { n: kit.num(p.done), total: kit.num(p.total) });
  }
  const filterRows = (sel, q) => {
    const s = String(q || '').trim().toLowerCase();
    for (const el of (root() || document).querySelectorAll(sel)) el.hidden = Boolean(s) && !el.dataset.wcntHay.includes(s);
  };

  async function click(e, kit, d) {
    // (The count differences' cards handle their own buttons: js/admin-warehouse-decide.js.)
    if (e.target.closest('[data-whd-here]')) return true;
    if (!d) return false;
    const st = ST(kit);
    const on = (sel) => e.target.closest(sel);
    let x;
    if (on('[data-wcnt-scan]')) {
      const p = await kit.scan({ title: t('wh.cnt.scanTitle') });
      if (p && !goTo(keyOf(p.materialId, p.variantId))) kit.toast(t('wh.cnt.notInCount'), 'error');
      return true;
    }
    if (on('[data-wcnt-save]')) { await saveCount(kit, d); return true; }
    if (on('[data-wcnt-cancel]')) { await cancelCount(kit, d); return true; }
    if ((x = on('[data-wcnt-start]'))) { await start(kit, x.dataset.wcntStart); return true; }
    if ((x = on('[data-wcnt-open]'))) { Object.assign(st, { countId: x.dataset.wcntOpen, picking: false, filter: '' }); kit.refresh(); return true; }
    if (on('[data-wcnt-new]')) { st.picking = true; kit.render(); return true; }
    if (on('[data-wcnt-back]')) { st.picking = false; kit.render(); return true; }
    if (on('[data-wcnt-free]')) { st.freeOpen = !st.freeOpen; kit.render(); return true; }
    if (on('[data-wcnt-free-go]')) {
      const lines = (d.lines || []).filter((l) => st.free.includes(keyOf(l.materialId, l.variantId))).map((l) => ({ materialId: l.materialId, variantId: l.variantId || '' }));
      if (lines.length) await start(kit, 'free', lines);
      return true;
    }
    if ((x = on('[data-wcnt-op]'))) {
      st.opItem = x.dataset.wcntOp;
      kit.render();
      const first = root() && root().querySelector('[data-wcnt-opform] input');
      if (first) { first.scrollIntoView({ block: 'center' }); first.focus({ preventScroll: true }); }
      return true;
    }
    if (on('[data-wcnt-op-zero]')) {
      const item = kit.itemOf(st.opItem);
      if (item) { const typed = (st.op[item.id] ||= {}); for (const l of openingLines(item)) if (String(typed[l.id || ''] ?? '').trim() === '') typed[l.id || ''] = '0'; }
      kit.render();
      return true;
    }
    if (on('[data-wcnt-op-save]')) { await saveOpening(kit); return true; }
    if (on('[data-wcnt-w-add]')) { st.waste = { lines: [], reason: '', files: [] }; kit.render(); return true; }
    if (on('[data-wcnt-w-cancel]')) { for (const f of (st.waste && st.waste.files) || []) try { URL.revokeObjectURL(f.url); } catch (err) { /* gone */ } st.waste = null; kit.render(); return true; }
    if (on('[data-wcnt-w-line]')) {
      const p = await kit.scan({ title: t('wh.cnt.w.pick') });
      if (p && st.waste) {
        const k = keyOf(p.materialId, p.variantId);
        if (!st.waste.lines.some((l) => keyOf(l.materialId, l.variantId) === k)) st.waste.lines.push({ materialId: p.materialId, variantId: p.variantId || '', name: kit.lineName(p.materialId, p.variantId) || [p.name, p.line].filter(Boolean).join(sepOf(kit)), code: p.code || '', qty: '' });
        kit.render();
        const i = st.waste.lines.findIndex((l) => keyOf(l.materialId, l.variantId) === k);
        const inp = root() && root().querySelector(`[data-wcnt-wqty="${i}"]`);
        if (inp) inp.focus();
      }
      return true;
    }
    if ((x = on('[data-wcnt-w-rm]'))) { if (st.waste) st.waste.lines.splice(Number(x.dataset.wcntWRm), 1); kit.render(); return true; }
    if ((x = on('[data-wcnt-w-ph-rm]'))) {
      if (st.waste) { const [f] = st.waste.files.splice(Number(x.dataset.wcntWPhRm), 1); if (f) try { URL.revokeObjectURL(f.url); } catch (err) { /* gone */ } }
      kit.render();
      return true;
    }
    if (on('[data-wcnt-w-save]')) { await saveWaste(kit); return true; }
    return false;
  }
  function input(e, kit, d) {
    const el = e.target;
    const st = ST(kit);
    const ds = el.dataset || {};
    if (ds.wcntIn !== undefined && !ds.wcntOpin) {
      const n = currentCount(d, st.countId);
      if (!n) return;
      typedOf(st, n.id)[ds.wcntIn] = el.value;
      el.classList.remove('bad');
      updateProgress(kit, d);
    } else if (ds.wcntOpin !== undefined) {
      (st.op[st.opItem] ||= {})[ds.wcntOpin] = el.value;
      const item = kit.itemOf(st.opItem);
      const left = item ? openingLines(item).filter((l) => String((st.op[st.opItem] || {})[l.id || ''] ?? '').trim() === '').length : 0;
      const box = root() && root().querySelector('[data-wcnt-opleft]');
      if (box) box.textContent = left ? t('wh.cnt.op.left', { n: kit.num(left) }) : '';
    } else if (ds.wcntFilter !== undefined) {
      st.filter = el.value;
      filterRows('.wcnt [data-wcnt-row]', el.value);
    } else if (ds.wcntFreeq !== undefined) {
      st.freeQ = el.value;
      filterRows('.wcnt-pick [data-wcnt-hay]', el.value);
    } else if (ds.wcntWqty !== undefined && st.waste) {
      const l = st.waste.lines[Number(ds.wcntWqty)];
      if (l) l.qty = el.value;
    } else if (ds.wcntWreason !== undefined && st.waste) st.waste.reason = el.value;
  }
  async function change(e, kit) {
    const el = e.target;
    const st = ST(kit);
    const ds = el.dataset || {};
    if (ds.wcntPick !== undefined) {
      st.free = st.free.filter((k) => k !== ds.wcntPick);
      if (el.checked) st.free.push(ds.wcntPick);
      const go = root() && root().querySelector('[data-wcnt-free-go]');
      if (go) { go.textContent = t('wh.cnt.startN', { n: kit.num(st.free.length) }); go.disabled = !st.free.length; }
    } else if (ds.wcntWFiles !== undefined && st.waste) {
      const files = [...(el.files || [])].filter((f) => /^image\//.test(f.type || 'image/'));
      for (const f of files) {
        if (st.waste.files.length >= 6) { kit.toast(t('wh.cnt.w.max'), 'error'); break; }
        st.waste.files.push({ file: f, url: URL.createObjectURL(f) });
      }
      kit.render();
    } else if (ds.wcntWphoto !== undefined) {
      const f = el.files && el.files[0];
      if (!f) return;
      const r = await kit.send(`/api/admin/warehouse/notes/${encodeURIComponent(ds.wcntWphoto)}/photos`, f, { raw: true, headers: { 'Content-Type': f.type || 'application/octet-stream' } });
      if (r) { kit.toast(t('wh.cnt.w.photoAdded', { no: ds.wcntWno || '' })); kit.refresh(); }
    }
  }
  function keydown(e, kit) {
    // (Enter on a count goes to the next line, as on paper.)
    if (e.key !== 'Enter') return;
    const el = e.target;
    // (A count on the list opens with Enter too.)
    if (el.matches && el.matches('tr[data-wcnt-open]')) { e.preventDefault(); el.click(); return; }
    if (!el.matches || !el.matches('[data-wcnt-in], [data-wcnt-opin]')) return;
    e.preventDefault();
    const all = [...(root() || document).querySelectorAll('[data-wcnt-in], [data-wcnt-opin]')].filter((x) => !x.closest('[hidden]'));
    const next = all[all.indexOf(el) + 1];
    if (next) next.focus();
    else if (el.matches('[data-wcnt-opin]')) { const b = root().querySelector('[data-wcnt-op-save]'); if (b) b.focus(); } else { const b = root().querySelector('[data-wcnt-save]'); if (b) b.focus(); }
    void kit;
  }
  /** Someone in the middle of a count, a first count, waste or a choice of lines: the dashboard's refresh waits. */
  function busy(kit) {
    const st = ST(kit);
    const typing = (o) => Object.values(o || {}).some((v) => String(v ?? '').trim() !== '');
    return Object.values(st.typed).some(typing) || Boolean(st.waste) || Boolean(st.opItem && typing(st.op[st.opItem])) || Boolean(st.freeOpen && st.free.length);
  }
  function reset() { /* (the core empties every part's state) */ }

  W.register('count', { load, html, after, click, input, change, keydown, busy, reset });
})();
