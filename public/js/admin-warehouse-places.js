/*
 * Admin → «المخزن» → «الأماكن» (Management only; picture pl-2, approved by Management with the places pictures on
 * 3 Dec 2026, W-90; docs/warehouse/mockup-places/s2-places.js; docs/warehouse/places-plan.md §4.2; W-82 … W-90).
 * Opened from «⚙️ الأماكن» next to the place switcher (js/admin-warehouse.js placeBar), not from the row of parts.
 *
 *  - A card per open place: its name (and the name in the other language, in its own direction), its address, ⭐ on
 *    the production place; «مين بيشتغل هنا» (the storekeepers ticked to it and the Operations cover, W-83 and W-90
 *    points 4–5: someone with no places ticked works in the production place); «فيه إيه» (the items and the quantity, the
 *    value only for whoever sees prices); «في الطريق منه وليه» (the transfers, stage 2: none before); «غيّر الاسم»,
 *    «خليه مكان الإنتاج» (asked first, with W-90 point 2) and «أرشف» (only when it holds nothing, nothing is on the way,
 *    it isn't the production place and it isn't the only open place: W-89, W-90 point 3; else the reason under it).
 *  - «المخزن» renamed: a line saying only the name changed (W-26). The production place's rules (W-84, W-90 point 2).
 *  - «أضف مكان» (a new place starts empty, W-89), or the limit once it is reached; «مين بيشتغل فين» with a link to
 *    «الفريق والصلاحيات», where the places are ticked; the archived places folded at the bottom.
 *
 * Registers into js/admin-warehouse.js (AdminWarehouse.register('places', …)); its words: js/i18n-admin-warehouse-
 * places.js; styles: css/admin-warehouse-places.css. The server: /api/admin/warehouse/places (src/warehouse-routes.js,
 * src/wh-places.js), Management's alone. Pure helpers at the top (test/wh-ui-places.test.js).
 */
window.AdminWarehousePlaces = (() => {
  'use strict';

  // ==================== Pure helpers (no page) ====================
  const MAIN = 'main';
  /** Which form a counted word takes in Arabic: 1, 2, 3–10, 11 or more («صنف واحد / صنفين / ٣ أصناف / ١١ صنف»). */
  const formOf = (n) => { const v = Number(n); return v === 1 ? 'one' : v === 2 ? 'two' : Number.isInteger(v) && v >= 3 && v <= 10 ? 'few' : 'many'; };
  /** Our open places (the answer's list holds the archived ones too). */
  const openOf = (a) => ((a && a.list) || []).filter((p) => !p.archived);
  const placeOf = (a, id) => ((a && a.list) || []).find((p) => p.id === id) || null;
  /** The production place's id (the answer's, else the open place marked so, else today's warehouse). */
  const productionOf = (a) => (a && a.production) || (openOf(a).find((p) => p.production) || {}).id || MAIN;
  /**
   * Where a person works: the open places ticked for him, or the production place when none is (src/wh-places.js
   * scopeOf: a storekeeper from before the places, or whose places were all archived).
   */
  function placesOf(w, a) {
    const open = new Set(openOf(a).map((p) => p.id));
    const mine = (Array.isArray(w && w.places) ? w.places : []).filter((id) => open.has(id));
    return mine.length ? mine : [productionOf(a)];
  }
  /** Who works in the warehouse: the storekeepers and the Operations people ticked to issue when he is away (W-15). */
  const workersOf = (a) => ((a && a.workers) || []).filter((w) => w && (w.storekeeper || w.cover));
  /** The people of one place: its storekeepers and its covers. */
  function peopleAt(a, id) {
    const here = workersOf(a).filter((w) => placesOf(w, a).includes(id));
    return { keepers: here.filter((w) => w.storekeeper), covers: here.filter((w) => !w.storekeeper && w.cover) };
  }
  /**
   * Why a place can't be archived (W-89, W-90 point 3), in the order said: it holds stock, something is on the way to
   * or from it, it is the production place, it is the only open place. Empty: it can be archived. (The only open place
   * is the production place too: that is said once, as the only place.)
   */
  function blockers(a, p) {
    if (!p || p.archived) return [];
    const out = [];
    const h = p.holds || {};
    if (Number(h.items) > 0 || Math.abs(Number(h.qty) || 0) > 1e-9) out.push('holds');
    if (Array.isArray(p.onTheWay) && p.onTheWay.length) out.push('way');
    const last = openOf(a).length < 2;
    if (p.production && !last) out.push('prod');
    if (last) out.push('last');
    return out;
  }
  /**
   * Whether no more places can be added: the server counts every place added (archived ones too, not today's
   * warehouse) against its limit (src/wh-places.js add, MAX_PLACES).
   */
  const atMax = (a) => Boolean(a && Number(a.max) > 0 && ((a.list || []).filter((p) => p.id !== MAIN).length >= Number(a.max)));
  const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  /** What the add and rename forms send: { name: { ar, en }, address }, or null with no name in either language. */
  function bodyOf(v) {
    const ar = clean(v && v.ar);
    const en = clean(v && v.en);
    if (!ar && !en) return null;
    return { name: { ar, en }, address: clean(v && v.address) };
  }
  /** The reasons joined into one sentence: «فيه بضاعة، وفيه تحويلين…، وهو مكان الإنتاج» / "a, b, and c". */
  function joinWhy(parts, arabic) {
    const xs = (parts || []).filter(Boolean);
    if (arabic) return xs.map((x, i) => (i ? `و${x}` : x)).join('، ');
    return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')}, and ${xs[xs.length - 1]}`;
  }
  const helpers = { formOf, openOf, placeOf, productionOf, placesOf, workersOf, peopleAt, blockers, atMax, bodyOf, joinWhy };
  if (typeof document === 'undefined' || !window.AdminWarehouse) return { helpers };

  // ==================== The page ====================
  const EMPTY = () => ({ ar: '', en: '', address: '' });
  const S = (k) => { const st = k.state('places'); st.add ||= EMPTY(); return st; };
  const load = (k) => k.api('/api/admin/warehouse/places');
  /** A typed name inside plain text (a toast, a dialog): kept in its own direction (a first-strong isolate). */
  const iso = (s) => `⁨${s}⁩`;
  const bdi = (k, s, dir = '') => `<bdi${dir ? ` dir="${dir}"` : ''}>${k.esc(s)}</bdi>`;
  /** A word as HTML: escaped, its **parts** in bold, and the `html` params put in as given (already escaped). */
  function rich(k, key, html = {}) {
    const marks = [];
    const params = {};
    for (const [name, v] of Object.entries(html)) { params[name] = `\u0001${marks.length}\u0001`; marks.push(v); }
    return k.esc(k.t(key, params)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\u0001(\d+)\u0001/g, (m, i) => marks[Number(i)]);
  }
  const nameOf = (k, a, id) => { const p = placeOf(a, id); return p ? k.tr(p.name) : ''; };
  const head = (k, icon, key) => `<div class="pl-pc-ghead"><span aria-hidden="true">${icon}</span> ${k.esc(k.t(key))}</div>`;
  const card = (title, body, { sub = '', side = '', cls = '', attrs = '' } = {}) => `<div class="wcard ${cls}" ${attrs}><div class="whead"><h2>${title}${sub ? `<small>${sub}</small>` : ''}</h2>${side}</div>${body}</div>`;
  const placeTag = (k, a, id) => `<span class="pl-pc-tag">📍 ${bdi(k, nameOf(k, a, id) || id)}</span>`;
  /** Names in a sentence that is plain text: each kept in its own direction. */
  const namesSaid = (k, a, ids) => ids.map((id) => iso(nameOf(k, a, id))).join(k.ar() ? '، ' : ', ');

  /** The name, address and fields of the add and rename forms (`v`: what is typed). */
  function fields(k, form, v) {
    const { t, esc } = k;
    const input = (key, dir, max, label, hint) => `<div><label class="f" for="pl-pc-${form}-${key}">${esc(t(label))}</label><input id="pl-pc-${form}-${key}" class="pl-pc-in" type="text" name="${key}" dir="${dir}" maxlength="${max}" autocomplete="off" placeholder="${esc(t(hint))}" value="${esc(v[key] || '')}" data-pc-field="${form}.${key}"></div>`;
    return `<div class="fg two">${input('ar', 'rtl', 40, 'wh.pc.nameAr', 'wh.pc.nameArHint')}${input('en', 'ltr', 40, 'wh.pc.nameEn', 'wh.pc.nameEnHint')}</div>
      <div class="pl-pc-addr">${input('address', 'auto', 120, 'wh.pc.address', 'wh.pc.addressHint')}</div>`;
  }
  const formActs = (k, cancelAttr, okKey) => `<div class="wacts pl-pc-formacts"><button type="button" class="btn btn-sm" ${cancelAttr}>${k.esc(k.t('wh.pc.cancel'))}</button><button type="submit" class="btn btn-sm btn-primary">${k.esc(k.t(okKey))}</button></div>`;

  /** Why the place can't be archived, in one sentence. */
  function whySaid(k, reasons, p) {
    const n = Array.isArray(p.onTheWay) ? p.onTheWay.length : 0;
    const said = reasons.map((r) => (r === 'way' ? k.t(`wh.pc.why.way.${formOf(n)}`, { n: k.num(n) }) : k.t(`wh.pc.why.${r}`)));
    return k.t('wh.pc.why', { list: joinWhy(said, k.ar()) });
  }

  /** One place's card (picture pl-2). */
  function placeCard(k, a, p, st) {
    const { t, esc } = k;
    const own = k.tr(p.name);
    const other = (p.name && (k.ar() ? p.name.en : p.name.ar)) || '';
    const sub = k.dots([
      other && other !== own ? `${esc(t('wh.pc.inOther'))}: ${bdi(k, other, k.ar() ? 'ltr' : 'rtl')}` : '',
      p.address ? bdi(k, p.address) : '',
    ]);
    const since = p.createdAt && !Number.isNaN(Date.parse(p.createdAt)) ? k.day(k.todayOf(new Date(p.createdAt))) : '';
    const side = p.production ? `<span class="tg amber">⭐ ${esc(t('wh.pc.prodTag'))}</span>` : since ? `<span class="muted small">${esc(t('wh.pc.since', { day: since }))}</span>` : '';

    // 👥 Who works here: its storekeepers, and who covers when he is away.
    const { keepers, covers } = peopleAt(a, p.id);
    const noOne = `<span class="muted">${esc(t('wh.pc.noOne'))}</span>`;
    const people = [
      ...(keepers.length ? keepers.map((w) => {
        const also = placesOf(w, a).filter((id) => id !== p.id);
        return k.row(k.ico('👤'), `${esc(t('wh.pc.keeperL'))}: ${bdi(k, w.name)}`, esc(also.length ? t('wh.pc.keeperAlso', { list: namesSaid(k, a, also) }) : t('wh.pc.keeperSub')), '', 'data-pc-keeper');
      }) : [k.row(k.ico('👤'), `${esc(t('wh.pc.keeperL'))}: ${noOne}`, esc(t('wh.pc.keeperNone')))]),
      ...(covers.length ? covers.map((w) => k.row(k.ico('🙋'), `${esc(t('wh.pc.coverL'))}: ${bdi(k, w.name)}`, esc(t('wh.pc.coverSub')), '', 'data-pc-cover'))
        : [k.row(k.ico('🙋'), `${esc(t('wh.pc.coverL'))}: ${noOne}`, esc(t('wh.pc.coverNone')))]),
    ];
    // 📦 What it holds: its items and quantity; the value only for whoever sees prices.
    const h = p.holds || {};
    const items = Number(h.items) || 0;
    const value = items && k.seesPrices() && h.value != null ? `<div class="q"><b>${esc(k.money(h.value))}</b><small>${k.mgTag()}</small></div>` : '';
    const what = items
      ? k.row(k.ico('📦', 'blue'), esc(t(`wh.pc.items.${formOf(items)}`, { n: k.num(items) })), h.qty != null ? esc(t('wh.pc.qty', { n: k.num(h.qty) })) : '', value, 'data-pc-holds')
      : k.row(k.ico('📭'), esc(t('wh.pc.empty')), esc(t('wh.pc.emptySub')), '', 'data-pc-holds');
    // 🚚 On the way to or from it (stage 2's transfers; none before).
    const way = Array.isArray(p.onTheWay) ? p.onTheWay : [];
    const ways = way.length ? way.map((n) => {
      const out = n.from === p.id;
      const there = out ? n.to : n.from;
      return k.row(k.ico('🚚', 'violet'), `${rich(k, out ? 'wh.pc.wayTo' : 'wh.pc.wayFrom', { place: bdi(k, nameOf(k, a, there) || '—') })} ${k.noteNo(n.no)}`, '', `<div class="q">${k.tag(t('wh.pc.onWay'), 'violet')}</div>`);
    }).join('') : `<p class="pl-pc-none">${esc(t('wh.pc.wayNone'))}</p>`;

    let foot;
    if (st.edit && st.edit.id === p.id) {
      foot = `<form class="pl-pc-form pl-pc-edit" data-pc-edit="${esc(p.id)}" aria-label="${esc(t('wh.pc.renameTitle', { name: own }))}" novalidate>
        ${fields(k, 'ed', st.edit)}
        <p class="muted small pl-pc-note">${esc(t('wh.pc.renameNote'))}</p>
        ${formActs(k, 'data-pc-cancel-edit', 'wh.pc.save')}
      </form>`;
    } else {
      const why = blockers(a, p);
      const whyId = `pl-pc-why-${esc(p.id)}`;
      foot = `<div class="wacts pl-pc-acts">
          ${k.btn(`✏️ ${t('wh.pc.rename')}`, `data-pc-rename="${esc(p.id)}"`)}
          ${p.production ? `<span class="tg amber pl-pc-prod" data-pc-is-prod>⭐ ${esc(t('wh.pc.isProd'))}</span>` : k.btn(`⭐ ${t('wh.pc.makeProd')}`, `data-pc-prod="${esc(p.id)}"`)}
          ${k.btn(`🗄️ ${t('wh.pc.archive')}`, `data-pc-archive="${esc(p.id)}"${why.length ? ` disabled aria-describedby="${whyId}"` : ''}`)}
        </div>${why.length ? `<p class="pl-pc-why" id="${whyId}" data-pc-why>🔒 ${esc(whySaid(k, why, p))}</p>` : ''}`;
    }
    const title = `📍 ${bdi(k, own)}${p.production ? ` <span class="pl-star" title="${esc(t('wh.pc.prodTag'))}">⭐</span>` : ''}`;
    return card(title, `<div class="wrows">${head(k, '👥', 'wh.pc.who')}${people.join('')}${head(k, '📦', 'wh.pc.holds')}${what}${head(k, '🚚', 'wh.pc.way')}${ways}</div>${foot}`,
      { sub, side, cls: `pl-pc-card${p.production ? ' prod' : ''}`, attrs: `data-pc-place="${esc(p.id)}"` });
  }

  /** «➕ أضف مكان», or the limit once every place the server allows was added. */
  function addCard(k, a, st) {
    const { t, esc } = k;
    const body = atMax(a)
      ? k.rule('🚫', esc(t('wh.pc.atMax', { count: t(`wh.pc.places.${formOf(a.max)}`, { n: k.num(a.max) }) })), 'warn pl-pc-max')
      : `<form class="pl-pc-form" data-pc-add novalidate>
          ${fields(k, 'add', st.add)}
          ${k.rule('📭', rich(k, 'wh.pc.ruleEmpty'))}
          ${k.rule('👥', esc(t('wh.pc.ruleTeam')))}
          ${formActs(k, 'data-pc-clear', 'wh.pc.addGo')}
        </form>`;
    return card(`➕ ${esc(t('wh.pc.add'))}`, body, { sub: esc(t('wh.pc.addSub')), cls: 'pl-pc-addcard' });
  }

  /** «👥 مين بيشتغل فين»: each storekeeper and cover with his places; Finance and Management see every place. */
  function whoWhere(k, a) {
    const { t, esc } = k;
    const all = `<div class="q"><span class="tg">🌐 ${esc(t('wh.pc.every'))}</span></div>`;
    const people = workersOf(a).map((w) => k.row(k.ico('👤'), bdi(k, w.name), esc(t(w.storekeeper ? 'wh.pc.roleKeeper' : 'wh.pc.roleCover')),
      `<div class="q pl-pc-tags">${placesOf(w, a).map((id) => placeTag(k, a, id)).join('')}</div>`, `data-pc-worker="${esc(w.id)}"`));
    const rows = [
      ...(people.length ? people : [`<p class="pl-pc-none">${esc(t('wh.pc.noWorkers'))}</p>`]),
      k.row(k.ico('👤'), esc(t('wh.pc.finance')), esc(t('wh.pc.financeSub')), all),
      k.row(k.ico('👤'), esc(t('wh.pc.mgmt')), esc(t('wh.pc.mgmtSub')), all),
    ];
    return card(`👥 ${esc(t('wh.pc.whoWhere'))}`, `<div class="wrows pl-pc-who">${rows.join('')}</div>
      <div class="wacts pl-pc-go"><button type="button" class="link small btn-link" data-pc-team>${esc(t('wh.pc.team'))}</button></div>`, { sub: esc(t('wh.pc.whoWhereSub')), cls: 'pl-pc-whocard' });
  }

  function html(k, d) {
    if (!d || !Array.isArray(d.list)) return '';
    const { t, esc } = k;
    const st = S(k);
    const main = placeOf(d, MAIN);
    const renamed = main && main.named && !main.archived ? k.rule('🏷️', rich(k, 'wh.pc.renamed', { name: bdi(k, k.tr(main.name)) }), 'ok pl-pc-renamed') : '';
    const gone = d.list.filter((p) => p.archived);
    const archived = gone.length ? `<details class="pl-pc-arch"${st.archOpen ? ' open' : ''}><summary>🗄️ ${esc(t('wh.pc.archived', { n: k.num(gone.length) }))}</summary>
        <div class="wrows">${gone.map((p) => k.row(k.ico('🗄️'), bdi(k, k.tr(p.name)), p.address ? bdi(k, p.address) : '', '', `data-pc-gone="${esc(p.id)}"`)).join('')}</div></details>` : '';
    return `<div class="pl-pc">
      ${renamed}
      <div class="pl-pc-cards">${openOf(d).map((p) => placeCard(k, d, p, st)).join('')}</div>
      <div class="pl-pc-rules">${k.rule('⭐', rich(k, 'wh.pc.ruleProd'))}${k.rule('🔀', rich(k, 'wh.pc.ruleSwitch'))}</div>
      <div class="g2">${addCard(k, d, st)}${whoWhere(k, d)}</div>
      ${archived}
    </div>`;
  }

  // ---------- Changes ----------
  /** After a change: the home's data again (the switcher follows the places), then the page with the new answer. */
  async function after(k, d, r) {
    const { added, ...answer } = r;
    Object.assign(d, answer);
    try { await k.reloadHome(); } catch (e) { /* the switcher catches up on the next refresh */ }
    k.render();
  }
  const url = (id, more = '') => `/api/admin/warehouse/places/${encodeURIComponent(id)}${more}`;
  const focus = (id) => { const el = document.getElementById(id); if (el) el.focus(); };
  async function add(k, d) {
    const st = S(k);
    const body = bodyOf(st.add);
    if (!body) { k.toast(k.t('wh.pc.needName'), 'error'); focus('pl-pc-add-ar'); return; }
    st.working = true;
    try {
      const r = await k.send('/api/admin/warehouse/places', body);
      if (!r) return;
      st.add = EMPTY();
      const p = placeOf(r, r.added);
      await after(k, d, r);
      k.toast(k.t('wh.pc.added', { name: iso(p ? k.tr(p.name) : clean(k.ar() ? body.name.ar || body.name.en : body.name.en || body.name.ar)) }));
    } finally { st.working = false; }
  }
  async function rename(k, d, id) {
    const st = S(k);
    const body = bodyOf(st.edit);
    if (!body) { k.toast(k.t('wh.pc.needName'), 'error'); focus('pl-pc-ed-ar'); return; }
    st.working = true;
    try {
      const r = await k.send(url(id), body, { method: 'PUT' });
      if (!r) return;
      st.edit = null;
      await after(k, d, r);
      k.toast(k.t('wh.pc.saved', { name: iso(nameOf(k, r, id)) }));
    } finally { st.working = false; }
  }
  async function makeProduction(k, d, id) {
    const st = S(k);
    const name = iso(nameOf(k, d, id));
    st.working = true;
    try {
      const ok = await k.ask({ title: k.t('wh.pc.prodAsk', { name }), note: k.t('wh.pc.prodAskNote', { name }), fields: [], ok: k.t('wh.pc.prodOk') });
      if (!ok) return;
      const r = await k.send(url(id, '/production'), {});
      if (!r) return;
      await after(k, d, r);
      k.toast(k.t('wh.pc.prodDone', { name }));
    } finally { st.working = false; }
  }
  async function archive(k, d, id) {
    const st = S(k);
    const name = iso(nameOf(k, d, id));
    st.working = true;
    try {
      const ok = await k.ask({ title: k.t('wh.pc.archAsk', { name }), note: k.t('wh.pc.archNote'), fields: [], ok: k.t('wh.pc.archOk'), danger: true });
      if (!ok) return;
      const r = await k.send(url(id, '/archive'), {});
      if (!r) return;
      if (st.edit && st.edit.id === id) st.edit = null;
      await after(k, d, r);
      k.toast(k.t('wh.pc.archDone', { name }));
    } finally { st.working = false; }
  }

  // ---------- Events ----------
  async function click(e, k, d) {
    if (!d || !Array.isArray(d.list)) return false;
    const st = S(k);
    let b;
    if ((b = e.target.closest('[data-pc-rename]'))) {
      const p = placeOf(d, b.dataset.pcRename);
      if (!p) return true;
      st.edit = { id: p.id, ar: (p.name && p.name.ar) || '', en: (p.name && p.name.en) || '', address: p.address || '' };
      k.render();
      focus('pl-pc-ed-ar');
      return true;
    }
    if (e.target.closest('[data-pc-cancel-edit]')) { st.edit = null; k.render(); return true; }
    if ((b = e.target.closest('[data-pc-prod]'))) { await makeProduction(k, d, b.dataset.pcProd); return true; }
    if ((b = e.target.closest('[data-pc-archive]'))) { if (!b.disabled) await archive(k, d, b.dataset.pcArchive); return true; }
    if (e.target.closest('[data-pc-clear]')) { st.add = EMPTY(); k.render(); return true; }
    if (e.target.closest('[data-pc-team]')) { k.go('staff'); return true; }
    // (The archived places stay open or folded as left, through the page's redraws.)
    if ((b = e.target.closest('.pl-pc-arch > summary'))) { st.archOpen = !b.parentElement.open; return true; }
    return false;
  }
  function input(e, k) {
    const f = e.target && e.target.dataset ? e.target.dataset.pcField : '';
    if (!f) return;
    const st = S(k);
    const [form, key] = f.split('.');
    if (form === 'add') st.add[key] = e.target.value;
    else if (form === 'ed' && st.edit) st.edit[key] = e.target.value;
  }
  function submit(e, k, d) {
    const f = e.target && e.target.closest ? e.target.closest('form') : null;
    if (!f || !d) return;
    if (f.matches('[data-pc-add]')) { e.preventDefault(); add(k, d); } else if (f.matches('[data-pc-edit]')) { e.preventDefault(); rename(k, d, f.dataset.pcEdit); }
  }
  function keydown(e, k) {
    if (e.key !== 'Escape' || !e.target.closest || !e.target.closest('[data-pc-edit]')) return;
    S(k).edit = null;
    k.render();
  }
  /** Not redrawn by the dashboard's refresh while a name is being typed or a change is on its way. */
  function busy(k) {
    const st = S(k);
    return Boolean(st.edit || st.working || Object.values(st.add || {}).some((v) => clean(v)));
  }

  window.AdminWarehouse.register('places', { load, html, click, input, submit, keydown, busy });
  return { helpers };
})();
if (typeof module !== 'undefined') module.exports = window.AdminWarehousePlaces;
