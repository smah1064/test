/*
 * Admin → Ready designs, the owner's approved redesign (QA #67, stage 4: docs/uiux/admin-redesign-2026-11-29,
 * catalogue/README.md, "Ready designs" and "Catalogue's own view"). Moved here from admin.js, which keeps the wiring:
 * AdminLibrary.init({ api, ask, toast, can, access, go, sentForApproval, sendOnce, tab, showTab, refresh }) once,
 * show({ auto }) when the screen opens or refreshes, onLang(), onRole(), open('new' | 'zip'), goToDesign(id).
 *
 *   - One toolbar: search, «ارفع تصميمات (ملف مضغوط)», «+ تصميم جاهز»; each button opens its own form under it.
 *     Management's text-only rule is behind the quiet «إعداد العرض» at the end of the filters.
 *   - The state chips, then the filters: theme, product (which designs are offered on one product; the whole list is
 *     filtered, not only the tiles drawn), artwork, order.
 *   - A gallery, 50 at a time: a tile has its tick box, the picture (tap = bigger), name, theme, state, one main
 *     button and "⋯" (bigger picture, open on the site, remove).
 *   - Several at once: tick, then the bar. Every question is asked in the page (the dashboard's own dialog, never the
 *     browser's box), and the answer comes with «تراجع» (the same request with the opposite value).
 *   - A team member's changes wait for Management: said in a line at the top, in each question, and on the tiles.
 *
 * GET /api/admin/library: { categories, settings: { textOnlyLimited }, designs } (removed ones too). The list is drawn
 * again when a filter changes; after an action on one design only the tiles that changed are redrawn and stay where
 * they are (a design shown again doesn't jump out of "Paused" while reviewing).
 * Styles: public/css/admin-library.css. Words: js/i18n-admin-library.js (rd.*), js/i18n.js (lib.*).
 * Tested in test/admin-library.test.js and test/e2e/admin-library.e2e.js.
 */
window.AdminLibrary = (() => {
  'use strict';

  const { esc, t, tr } = POD;
  const $ = (id) => document.getElementById(id);
  // (A "·" next to Arabic-Indic digits reads as the zero «٠»: the Arabic page separates with the Arabic comma, POD.sep.)
  const SEP = () => (POD.sep ? POD.sep() : POD.lang === 'ar' ? '، ' : ' · ');
  const JSON_HEADERS = { 'Content-Type': 'application/json' };
  let H = null; // what admin.js hands over (see init)
  const can = (perm) => Boolean(H && H.can(perm));
  const onScreen = () => Boolean(H && H.tab() === 'library');
  const toast = (...a) => H.toast(...a);
  /** A change by this person waits for Management (everyone but Management itself). */
  const forApproval = () => { const a = H && H.access(); return Boolean(a && !a.owner); };

  let lastLibrary = null;
  const LIB_PAGE = 50;
  const LIB = { limit: LIB_PAGE, limitKey: '', view: 'all', q: '', cat: '', prod: '', art: '', sort: 'new', ids: [], html: new Map(), picked: new Set(), sig: '', drawn: false, ruleBusy: false, bulkBusy: false, menu: '', fold: '', who: '' };
  const libById = new Map();
  const libHay = new Map();

  // ---------- The parts that need no page (tested on their own) ----------
  /** live: on the site; paused; deleted; none: not paused but on no product (see the tile's note). */
  const libState = (d) => (d.deleted ? 'deleted' : d.hidden ? 'paused' : Array.isArray(d.products) && !d.products.length ? 'none' : 'live');
  /** The day 6 days ago (YYYY-MM-DD): with today, the last 7 days. */
  const libWeekAgo = () => {
    const d = new Date(Date.now() - 6 * 864e5);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const LIB_VIEWS = {
    all: (d) => !d.deleted,
    live: (d) => libState(d) === 'live',
    paused: (d) => libState(d) === 'paused',
    none: (d) => libState(d) === 'none',
    deleted: (d) => Boolean(d.deleted),
    uploaded: (d) => !d.deleted && Boolean(d.uploaded), // from Upload designs (zip)
    week: (d) => !d.deleted && Boolean(d.addedOn) && d.addedOn >= libWeekAgo(), // added in the last 7 days
  };
  // Search ignores case, Arabic short vowels and tatweel, the alef / yaa / taa marbuta spellings and digit styles (as /designs).
  // (The vowels' range stops at U+065F: the Arabic-Indic digits U+0660-U+0669 right after it are turned into 0-9, not dropped.)
  const libNorm = (s) => String(s || '').toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06F0))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  /** What the search looks in: the name in both languages, the code, and the words printed on the design. */
  const libWords = (d) => ` ${libNorm([d.id, d.name && d.name.en, d.name && d.name.ar, ...(d.items || []).filter((i) => i.kind === 'text').map((i) => String(i.text || '').replace(/\{[^{}]*\}/g, ' '))].join(' '))} `;
  /**
   * The designs matching the search, theme, product and artwork filters (the chips count within these). `prod`: only
   * the designs offered on that product. `hay(d)`: the design's searchable words.
   */
  function libMatch(designs, { q = '', cat = '', prod = '', art = '' } = {}, hay = libWords) {
    const terms = libNorm(q).split(' ').filter(Boolean);
    return designs.filter((d) => (!cat || d.category === cat)
      && (!prod || (Array.isArray(d.products) && d.products.includes(prod)))
      && (!art || (art === 'yes') === Boolean(d.artwork))
      && terms.every((w) => hay(d).includes(w)));
  }
  /** [[productId, how many designs are offered on it]], most designs first (removed designs are not counted). */
  function libProductCounts(designs) {
    const n = new Map();
    for (const d of designs) if (!d.deleted) for (const id of d.products || []) n.set(id, (n.get(id) || 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  }
  const LIB_BODY = { pause: { hidden: true }, show: { hidden: false }, delete: { deleted: true }, back: { deleted: false } };
  /** «تراجع»: the same request with the opposite value. */
  const libUndoBody = (act) => { const [k, v] = Object.entries(LIB_BODY[act])[0]; return { [k]: !v }; };
  /** Which of `list` an action changes. */
  const libFor = (act, list) => list.filter((d) => (act === 'back' ? d.deleted : !d.deleted && (act === 'delete' || (act === 'pause') === !d.hidden)));
  /** A question as the dialog shows it: [the question itself, what happens]. */
  function libQuestion(text) {
    const s = String(text || '').trim();
    const i = s.search(/[?؟](?=\s|$)/); // (a "?" inside a design's name is not the question's end)
    return i < 0 ? [s, ''] : [s.slice(0, i + 1), s.slice(i + 1).trim()];
  }
  /**
   * The ready designs with a change waiting for Management, from the approvals list (GET /api/admin/approvals?status=pending:
   * all of them for Management, a team member's own): { n: requests about ready designs, ids: the designs named }.
   */
  function libWaiting(approvals) {
    const out = { n: 0, ids: new Set() };
    for (const a of approvals || []) {
      const path = String((a && a.path) || '').split(/[?#]/)[0];
      if (!a || a.status !== 'pending' || !/^\/api\/admin\/library(\/|$)/.test(path)) continue;
      out.n += 1;
      const one = /^\/api\/admin\/library\/([^/]+)$/.exec(path);
      if (one && !['settings', 'uploads', 'words'].includes(one[1])) out.ids.add(decodeURIComponent(one[1]));
      // (Several at once: the request's short copy lists its first 30 designs; `ids`, all of them, if the server sends it.)
      const ids = Array.isArray(a.ids) ? a.ids : a.details && Array.isArray(a.details.ids) ? a.details.ids : [];
      for (const id of ids) if (typeof id === 'string' && !/^… \d+ more$/.test(id)) out.ids.add(id);
    }
    return out;
  }

  // ---------- Dates, order, counts ----------
  /** "25 Nov" / «٢٥ نوفمبر» (with the year when it isn't this year). */
  const libAddedDay = (ymd) => {
    try {
      const d = new Date(ymd + 'T12:00:00Z');
      const year = d.getUTCFullYear() !== new Date().getFullYear();
      return d.toLocaleDateString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
    } catch (e) {
      return ymd;
    }
  };
  /** The list in the order picked: newest or oldest added first (undated last), or by name. Ties keep their order. */
  function libSorted(list) {
    if (LIB.sort === 'name') {
      const coll = new Intl.Collator(POD.lang === 'ar' ? 'ar' : 'en', { sensitivity: 'base', numeric: true });
      return list.slice().sort((a, b) => coll.compare(tr(a.name), tr(b.name)));
    }
    const dir = LIB.sort === 'old' ? 1 : -1;
    return list.slice().sort((a, b) => (!a.addedOn || !b.addedOn ? Boolean(b.addedOn) - Boolean(a.addedOn) : a.addedOn === b.addedOn ? 0 : (a.addedOn < b.addedOn ? -1 : 1) * dir));
  }
  const libSig = (lib) => JSON.stringify([lib.settings || null, lib.categories.length, lib.designs.map((d) => [d.id, d.hidden, d.deleted, d.limited, d.product, d.color, (d.products || []).join(' '), d.addedOn])]);
  const libWhat = (n) => POD.plural('rd.n', n);
  /** «إعداد العرض», as the texts name Management's switch (a team member has no such button: "Management's"). */
  const libSetting = () => t(can('settings') ? 'rd.settingName' : 'rd.settingNameTeam');

  // ---------- Editable words in uploaded designs ----------
  // GET /api/admin/library/words: { enabled, dailyMax, usedToday, designs: { id: { status, error, at } } }, status
  // 'queued' | 'working' | 'ready' | 'none' | 'failed' | 'kept' | 'off' (src/words.js). Read with the list; a tile's
  // line (and its picture, drawn with or without the words as text) is redrawn when its status changes.
  const LIB_WORDS = { map: new Map(), info: null };
  async function loadLibWords() {
    if (!can('library.view')) return;
    let w;
    try {
      w = await H.api('/api/admin/library/words');
    } catch (e) {
      return; // (an older server: no line)
    }
    const before = LIB_WORDS.map;
    LIB_WORDS.info = { enabled: Boolean(w.enabled), dailyMax: Number(w.dailyMax) || 0, usedToday: Number(w.usedToday) || 0 };
    LIB_WORDS.map = new Map(Object.entries(w.designs || {}));
    for (const [id, x] of LIB_WORDS.map) {
      const was = before.get(id);
      if (!was || was.status === x.status) continue;
      // The picture shows the words as text (ready) or as drawn: draw it again.
      for (const key of [...libPics.keys()].filter((k) => k.startsWith(id + '|'))) {
        libPics.delete(key);
        libPicDone.delete(key);
      }
    }
    if (LIB.drawn && onScreen()) patchLibRows();
  }
  const LIB_WORDS_WHY = { key: 'key', busy: 'busy', timeout: 'busy', badPicture: 'picture', tooBig: 'picture' };
  function libWordsHtml(d) {
    const w = d.uploaded && !d.deleted ? LIB_WORDS.map.get(d.id) : null;
    if (!w || !w.status) return '';
    const up = can('uploads');
    const btn = (act, key) => (up ? `<button type="button" class="btn btn-sm rd-words-btn" data-rd-words="${act}" data-id="${esc(d.id)}">${esc(t(key))}</button>` : '');
    const info = LIB_WORDS.info || {};
    const capped = w.status === 'queued' && info.dailyMax > 0 && info.usedToday >= info.dailyMax;
    const why = w.status === 'failed' && LIB_WORDS_WHY[w.error] ? ` (${esc(t('rd.words.why.' + LIB_WORDS_WHY[w.error]))})` : '';
    const line = {
      ready: [esc(t('rd.words.ready')), btn('keep', 'rd.words.keep')],
      queued: [esc(t(capped ? 'rd.words.waitDay' : 'rd.words.working')), ''],
      working: [esc(t('rd.words.working')), ''],
      none: [esc(t('rd.words.none')), ''],
      failed: [esc(t('rd.words.failed')) + why, btn('retry', 'rd.words.retry')],
      kept: [esc(t('rd.words.kept')), btn('use', 'rd.words.use')],
      // (The key's name is English in the Arabic line too.)
      off: [esc(t('rd.words.off', { key: '\u0000' })).replace('\u0000', '<bdi dir="ltr">GEMINI_API_KEY</bdi>'), ''],
    }[w.status];
    if (!line) return '';
    return `<div class="small rd-words rd-words-${esc(w.status)}"><span>${line[0]}</span>${line[1]}</div>`;
  }
  async function libWordsAct(btn) {
    const d = libById.get(btn.dataset.id);
    const action = btn.dataset.rdWords;
    if (!d) return;
    const name = tr(d.name);
    btn.disabled = true;
    try {
      const r = await H.api(`/api/admin/library/${encodeURIComponent(d.id)}/words`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ action }) });
      toast(t(action === 'keep' ? 'rd.words.keptOk' : r.status === 'ready' ? 'rd.words.readyOk' : 'rd.words.workingOk', { name }));
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
      return;
    }
    // The design's picture changed (with or without the words as text): the list, then the lines.
    try {
      renderLibrary(await H.api('/api/admin/library'), { auto: true });
    } catch (e) { /* the next refresh */ }
    await loadLibWords();
  }

  // ---------- A team member's requests waiting for Management ----------
  const WAIT = { n: 0, ids: new Set(), at: 0 };
  const ICON_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  /** The approvals list again (not on every 15-second refresh: once a minute is enough for a line of text). */
  async function loadLibWaiting({ auto = false } = {}) {
    if (auto && Date.now() - WAIT.at < 60000) return;
    WAIT.at = Date.now();
    let r = null;
    try {
      r = await H.api('/api/admin/approvals?status=pending');
    } catch (e) {
      if (e && e.status === 401) throw e;
      return; // (the line stays as it was)
    }
    const w = libWaiting((r && r.approvals) || []);
    const changed = w.n !== WAIT.n || w.ids.size !== WAIT.ids.size || [...w.ids].some((id) => !WAIT.ids.has(id));
    WAIT.n = w.n;
    WAIT.ids = w.ids;
    renderLibMine();
    if (changed && LIB.drawn && onScreen()) patchLibRows();
  }
  /**
   * The line above the toolbar. Management: how many changes to ready designs wait for its approval (nothing when none).
   * A team member: their own waiting requests, or the one quiet line that says every change here goes to Management.
   */
  function renderLibMine() {
    const box = $('lib-mine');
    if (!box) return;
    const team = forApproval();
    let html = '';
    if (WAIT.n) {
      html = `<p class="na-note warn rd-mine">${ICON_CLOCK}<span>${esc(POD.plural(team ? 'rd.waitTeam' : 'rd.waitMine', WAIT.n))}</span><button type="button" class="btn btn-sm" data-rd-go="approvals">${esc(t(team ? 'rd.myRequests' : 'rd.openApprovals'))}</button></p>`;
    } else if (team && can('library.edit')) {
      html = `<p class="na-note rd-mine">${ICON_CLOCK}<span>${esc(t('rd.teamLine'))}</span></p>`;
    }
    if (box.dataset.sig !== html) { box.dataset.sig = html; box.innerHTML = html; }
  }

  // ---------- The list ----------
  function setLibrary(lib) {
    lastLibrary = lib;
    libById.clear();
    libHay.clear();
    for (const d of lib.designs) {
      libById.set(d.id, d);
      libHay.set(d.id, libWords(d));
    }
  }
  /**
   * Draw the screen. On the 15-second refresh (auto) nothing is redrawn unless a design changed (then only
   * the tiles that changed); otherwise the list follows the filters again.
   */
  function renderLibrary(lib, { auto = false } = {}) {
    const sig = libSig(lib);
    const same = sig === LIB.sig;
    setLibrary(lib);
    LIB.sig = sig;
    renderLibRule();
    if (auto && LIB.drawn) {
      if (!same) { renderLibProducts(); patchLibRows(); }
      return;
    }
    const sel = $('lib-cat');
    const keep = sel.value;
    sel.innerHTML = lib.categories.map((c) => `<option value="${esc(c.id)}">${esc(tr(c.name))}</option>`).join('');
    if (keep) sel.value = keep;
    const fc = $('lib-fcat');
    fc.innerHTML = `<option value="">${esc(t('rd.allCats'))}</option>` + lib.categories.map((c) => `<option value="${esc(c.id)}">${esc(tr(c.name))}</option>`).join('');
    fc.value = LIB.cat;
    if (fc.value !== LIB.cat) LIB.cat = '';
    $('lib-fart').value = LIB.art;
    $('lib-sort').value = LIB.sort;
    renderLibProducts();
    renderLibRows();
    // Product names for the filter and the notes (the pictures need the catalogue too).
    if (!libCatalog) {
      POD.loadCatalog().then((c) => {
        if (libCatalog) return;
        libCatalog = c;
        renderLibProducts();
        if (onScreen()) patchLibRows();
      }).catch(() => {});
    }
  }
  const libProductName = (id) => { const p = libCatalog && libCatalog.products.find((x) => x.id === id); return p ? tr(p.name) : id; };
  /** The product filter: every product some design is offered on, with how many. */
  function renderLibProducts() {
    const sel = $('lib-fprod');
    if (!sel || !lastLibrary) return;
    const counts = libProductCounts(lastLibrary.designs);
    if (LIB.prod && !counts.some(([id]) => id === LIB.prod)) counts.push([LIB.prod, 0]); // (the one picked stays in the list)
    const html = `<option value="">${esc(t('rd.allProducts'))}</option>` + counts.map(([id, n]) => `<option value="${esc(id)}">${esc(t('rd.productN', { name: libProductName(id), n: POD.num(n) }))}</option>`).join('');
    if (sel.dataset.sig !== html) { sel.dataset.sig = html; sel.innerHTML = html; }
    sel.value = LIB.prod;
  }
  function renderLibRule() {
    const s = can('settings') ? lastLibrary.settings : null; // the switch is Management's (settings)
    $('lib-rule').hidden = !s;
    $('lib-set-btn').hidden = !s;
    if (!s) {
      if (LIB.fold === 'lib-set') setFold('');
      return;
    }
    if (!LIB.ruleBusy) $('lib-limit').checked = Boolean(s.textOnlyLimited);
    const limited = lastLibrary.designs.filter((d) => d.limited && !d.deleted && !d.hidden);
    $('lib-rule-now').textContent = s.textOnlyLimited
      ? t('rd.ruleNow', { limited: libWhat(limited.filter((d) => d.products.length).length), none: libWhat(limited.filter((d) => !d.products.length).length) })
      : '';
  }
  /** The designs matching the search, theme, product and artwork filters (the chips count within these). */
  function libScoped() {
    return libMatch(lastLibrary.designs, LIB, (d) => libHay.get(d.id));
  }
  const libMoreHtml = (left) => `<div class="rd-more"><button class="btn" type="button" data-lib-more>${esc(t('rd.showMore', { n: POD.num(Math.min(LIB_PAGE, left)), left: POD.num(left) }))}</button></div>`;
  function renderLibRows() {
    if (!lastLibrary) return;
    if (!LIB_VIEWS[LIB.view]) LIB.view = 'all';
    const list = libSorted(libScoped().filter(LIB_VIEWS[LIB.view]));
    LIB.ids = list.map((d) => d.id);
    const ids = new Set(LIB.ids);
    for (const id of [...LIB.picked]) if (!ids.has(id)) LIB.picked.delete(id);
    LIB.html.clear();
    // (A "⋯" list open when the tiles are drawn again, e.g. by the regular refresh: opened again on the same design
    // after the redraw, not closed under the person's finger.)
    const menuWas = LIB.menu;
    const menuHadFocus = Boolean(libMenuEl && libMenuEl.contains(document.activeElement));
    closeLibMenu();
    if (libIO) libIO.disconnect();
    libWant.clear();
    const box = $('lib-list');
    // 50 at a time with "Show more" (all 717 were drawn at once, 3,567 controls: admin review A12, QA #43); a new
    // search, theme, product or view starts again at 50.
    const key = JSON.stringify([LIB.view, LIB.q, LIB.cat, LIB.prod, LIB.art, LIB.sort]);
    if (LIB.limitKey !== key) { LIB.limitKey = key; LIB.limit = LIB_PAGE; }
    const shown = list.slice(0, LIB.limit || LIB_PAGE);
    box.innerHTML = list.length ? shown.map((d) => {
      const h = libRowHtml(d);
      LIB.html.set(d.id, h);
      return h;
    }).join('') + (list.length > shown.length ? libMoreHtml(list.length - shown.length) : '') : libEmptyHtml();
    LIB.drawn = true;
    observeLibPics(box);
    renderLibChips();
    renderLibBar();
    if (menuWas) {
      const dots = box.querySelector(`[data-rd-dots="${CSS.escape(menuWas)}"]`);
      if (dots) openLibMenu(dots, { focus: menuHadFocus });
    }
  }
  /** «اعرض ٥٠ كمان»: the next tiles are added after the ones on screen (those are not drawn again). */
  function moreLibRows() {
    const box = $('lib-list');
    const from = box.querySelectorAll('[data-rd-row]').length;
    const next = LIB.ids.slice(from, from + LIB_PAGE).map((id) => libById.get(id)).filter(Boolean);
    LIB.limit = from + LIB_PAGE;
    const more = box.querySelector('.rd-more');
    if (more) more.remove();
    const left = LIB.ids.length - from - next.length;
    box.insertAdjacentHTML('beforeend', next.map((d) => {
      const h = libRowHtml(d);
      LIB.html.set(d.id, h);
      return h;
    }).join('') + (left > 0 ? libMoreHtml(left) : ''));
    observeLibPics(box);
    renderLibChips();
    // (the keyboard carries on at the first of the new tiles)
    const first = box.querySelectorAll('[data-rd-row]')[from];
    const f = first && first.querySelector('[data-rd-pick], [data-rd-view]');
    if (f) f.focus({ preventScroll: true });
  }
  /** Redraw the tiles on screen that changed; a removed one leaves the list (and one brought back leaves «الممسوحة»). */
  function patchLibRows() {
    const box = $('lib-list');
    const els = new Map([...box.querySelectorAll('[data-rd-row]')].map((el) => [el.dataset.rdRow, el]));
    const keep = [];
    for (const id of LIB.ids) {
      const d = libById.get(id);
      const el = els.get(id);
      if (!d || (LIB.view === 'deleted') !== Boolean(d.deleted)) {
        if (el) { if (libIO) libIO.unobserve(el); el.remove(); }
        LIB.html.delete(id);
        LIB.picked.delete(id);
        libWant.delete(id);
        if (LIB.menu === id) closeLibMenu();
        continue;
      }
      keep.push(id);
      if (el) patchLibRow(id, el);
    }
    LIB.ids = keep;
    if (!keep.length) box.innerHTML = libEmptyHtml();
    observeLibPics(box);
    renderLibChips();
    renderLibBar();
  }
  function patchLibRow(id, el = $('lib-list').querySelector(`[data-rd-row="${CSS.escape(id)}"]`)) {
    const d = libById.get(id);
    if (!el || !d) return;
    const h = libRowHtml(d);
    if (h === LIB.html.get(id)) return;
    if (libIO) libIO.unobserve(el);
    // (The tile is replaced: the keyboard stays on the same button of the new one.)
    const at = el.contains(document.activeElement) ? document.activeElement : null;
    const focusSel = at && (at.matches('[data-rd-dots]') ? '[data-rd-dots]' : at.matches('[data-rd-pick]') ? '[data-rd-pick]' : at.matches('[data-rd-view]') ? '[data-rd-view]' : at.matches('[data-rd-act]') ? '[data-rd-act]' : '');
    el.outerHTML = h;
    LIB.html.set(id, h);
    const now = $('lib-list').querySelector(`[data-rd-row="${CSS.escape(id)}"]`);
    if (!now) return;
    if (now.hasAttribute('data-rd-need')) observeLibPics(now.parentNode, now);
    if (LIB.menu === id) { const dots = now.querySelector('[data-rd-dots]'); if (dots) dots.setAttribute('aria-expanded', 'true'); else closeLibMenu(); }
    if (focusSel) { const f = now.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  }

  function renderLibChips() {
    const scoped = libScoped();
    const n = {};
    for (const v of Object.keys(LIB_VIEWS)) n[v] = scoped.filter(LIB_VIEWS[v]).length;
    // "New this week", "Uploaded" and "On no product" (not paused, but the rule or the catalogue leaves them nowhere) only when there are some.
    const some = new Set(['week', 'uploaded', 'none']);
    const box = $('lib-chips');
    const html = ['all', 'week', 'uploaded', 'live', 'paused', 'none', 'deleted'].filter((v) => !some.has(v) || n[v] || LIB.view === v)
      .map((v) => `<button type="button" class="na-chip rd-chip-${v}${LIB.view === v ? ' on' : ''}" data-rd-filter="${v}" aria-pressed="${LIB.view === v}">${esc(t('rd.f.' + v))}<small class="rd-chip-n">${esc(POD.num(n[v]))}</small></button>`).join('');
    // (drawn again only when something changed: the keyboard stays on its chip, a click is never lost to a refresh)
    if (box.dataset.sig !== html) {
      const had = box.contains(document.activeElement);
      box.dataset.sig = html;
      box.innerHTML = html;
      if (had) { const on = box.querySelector('.na-chip.on'); if (on) on.focus({ preventScroll: true }); }
    }
    // (On a phone the chips are one line that slides: the one chosen is brought into view.)
    if (box.dataset.view !== LIB.view) {
      box.dataset.view = LIB.view;
      const on = box.querySelector('.na-chip.on');
      if (on && box.scrollWidth > box.clientWidth) box.scrollLeft += on.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - on.offsetWidth) / 2;
    }
    const drawn = Math.min(LIB.ids.length, $('lib-list').querySelectorAll('[data-rd-row]').length);
    $('lib-count').textContent = !LIB.ids.length ? ''
      : LIB.view === 'deleted' ? t('rd.countDeleted', { what: libWhat(LIB.ids.length) })
        : drawn < LIB.ids.length ? t('rd.showing', { a: POD.num(drawn), what: libWhat(LIB.ids.length) }) : libWhat(LIB.ids.length);
  }

  // ---------- One tile ----------
  const LIB_TAG = { live: 'green', paused: 'amber', none: 'red', deleted: '' };
  const libPill = (st) => `<span class="na-tag rd-pill rd-pill-${st} ${LIB_TAG[st]}">${esc(t('rd.st.' + st))}</span>`;
  const libCatName = (id) => tr((lastLibrary.categories.find((c) => c.id === id) || {}).name || id);
  /** The products a design is offered on, by name when the site's catalogue is loaded (for the pictures). */
  function libProductList(d) {
    const names = libCatalog ? d.products.map((id) => (libCatalog.products.find((p) => p.id === id) || {}).name).filter(Boolean).map(tr) : [];
    if (names.length !== d.products.length || !names.length) return POD.plural('rd.p', d.products.length);
    const shown = names.slice(0, 3).join(POD.lang === 'ar' ? '، ' : ', ');
    return names.length > 3 ? `${shown} ${t('rd.more', { n: POD.num(names.length - 3) })}` : shown;
  }
  function libNote(d, st) {
    if (st === 'deleted') return t(d.hidden ? 'rd.backPaused' : 'rd.backLive');
    if (st === 'none') return t(d.limited ? 'rd.noneLimited' : 'rd.noneSold', { setting: libSetting() });
    if (st === 'paused' && d.limited && !d.products.length) return t('rd.pausedLimited', { setting: libSetting() });
    if (st === 'live' && d.limited) return t('rd.limited', { list: libProductList(d) });
    return '';
  }
  /** Theme, who added it and when: the tile says the theme; the whole line is its tooltip and is in the bigger picture. */
  const libMeta = (d) => [libCatName(d.category), d.uploaded ? t('rd.uploadedBy', { who: !d.by || d.by === 'owner' ? t('up.byOwner') : d.by }) : t(d.custom ? 'rd.yours' : 'rd.starter'), d.addedOn ? t('rd.added', { date: libAddedDay(d.addedOn) }) : ''].filter(Boolean).join(SEP());
  const libOpenHref = (d) => `/design?id=${encodeURIComponent(d.id)}`;
  /**
   * A tile: the tick box, the picture (tap = bigger), name, theme, state, one main button and "⋯" (its short list is
   * one floating box for the whole gallery: see openLibMenu). The notes that matter while working stay on the tile
   * ("on no product", the uploaded design's words); the rest is in the bigger picture.
   */
  function libRowHtml(d) {
    const st = libState(d);
    const name = tr(d.name);
    const note = st === 'none' || st === 'paused' ? libNote(d, st) : '';
    const id = esc(d.id);
    const need = !d.preview && !libPicDone.has(libPicKey(d));
    const edit = can('library.edit');
    const main = !edit ? (st === 'live' ? `<a class="btn rd-act" href="${esc(libOpenHref(d))}" target="_blank" rel="noopener">${esc(t('rd.open'))} ↗</a>` : '')
      : st === 'deleted' ? `<button class="btn rd-act" type="button" data-rd-act="back" data-id="${id}">${esc(t('rd.back'))}</button>`
        : st === 'paused' ? `<button class="btn rd-act rd-btn-show" type="button" data-rd-act="show" data-id="${id}" title="${esc(t('rd.show'))}">${esc(t('rd.showShort'))}</button>`
          : `<button class="btn rd-act" type="button" data-rd-act="pause" data-id="${id}">${esc(t('rd.pause'))}</button>`;
    const dots = edit && st !== 'deleted' ? `<button class="btn rd-dots" type="button" data-rd-dots="${id}" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(t('rd.moreFor', { name }))}"><span aria-hidden="true">⋯</span></button>` : '';
    const waiting = WAIT.ids.has(d.id) ? `<span class="na-tag blue rd-pill-wait">${esc(t(forApproval() ? 'rd.tagWaitTeam' : 'rd.tagWaitMine'))}</span>` : '';
    return `<article class="rd-tile rd-is-${st}${LIB.picked.has(d.id) ? ' is-picked' : ''}" data-rd-row="${id}"${need ? ' data-rd-need' : ''}>
        ${edit ? `<label class="rd-tick"><input type="checkbox" class="rd-pick" data-rd-pick="${id}" ${LIB.picked.has(d.id) ? 'checked' : ''} aria-label="${esc(t('rd.pick', { name }))}"><span aria-hidden="true"></span></label>` : ''}
        <button type="button" class="rd-thumb" data-rd-view="${id}" data-rd-on="${esc(libShownOn(d) || '')}" aria-label="${esc(t('rd.bigger', { name }))}">${libPicHtml(d)}</button>
        <div class="rd-main">
          <div class="rd-title"><strong dir="auto">${esc(name)}</strong></div>
          <span class="rd-line2" title="${esc(libMeta(d))}">${esc(libCatName(d.category))}</span>
          <div class="rd-pills">${libPill(st)}${waiting}</div>
          ${note ? `<div class="rd-note rd-note-${st}">${esc(note)}</div>` : ''}
          ${libWordsHtml(d)}
        </div>
        ${main || dots ? `<div class="rd-acts">${main}${dots}</div>` : ''}
      </article>`;
  }
  const libFiltered = () => Boolean(LIB.q.trim() || LIB.cat || LIB.prod || LIB.art);
  function libEmptyHtml() {
    const filtered = libFiltered();
    return `<div class="na-empty rd-empty"><b>${esc(t(LIB.view === 'deleted' && !filtered ? 'rd.noneDeleted' : 'rd.none'))}</b>${filtered ? `<button type="button" class="btn" data-rd-clear>${esc(t('rd.clear'))}</button>` : ''}</div>`;
  }

  // ---------- The "⋯" list of a tile ----------
  // One box for the whole gallery, laid over the page next to the tile's button: a tile is redrawn when its picture
  // arrives (the list stays open), and on a phone the list is never cut off by the tile, the screen's edge or the bar
  // at the bottom (it opens upwards when there is no room under the button).
  let libMenuEl = null;
  function closeLibMenu({ focus = false } = {}) {
    if (!LIB.menu) return;
    const dots = $('lib-list').querySelector(`[data-rd-dots="${CSS.escape(LIB.menu)}"]`);
    if (dots) dots.setAttribute('aria-expanded', 'false');
    LIB.menu = '';
    if (libMenuEl) libMenuEl.hidden = true;
    if (libMenuWatch) libMenuWatch.disconnect();
    if (focus && dots) dots.focus({ preventScroll: true });
  }
  // While the list is open, the tiles can still move (a picture or a words line arriving changes a tile's height): the
  // list follows its button (it was left behind, lying a few px over the button).
  let libMenuWatch = null;
  function openLibMenu(dots, { focus = true } = {}) {
    const id = dots.dataset.rdDots;
    const d = libById.get(id);
    if (!d) return;
    if (LIB.menu === id) return void closeLibMenu();
    closeLibMenu();
    const tabEl = $('tab-library');
    if (!libMenuEl) {
      libMenuEl = document.createElement('div');
      libMenuEl.className = 'rd-menu';
      libMenuEl.id = 'lib-menu';
      libMenuEl.setAttribute('role', 'menu');
      libMenuEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-rd-menu]');
        if (!b) return;
        const design = libMenuEl.dataset.id;
        const act = b.dataset.rdMenu;
        closeLibMenu({ focus: act !== 'bigger' });
        if (act === 'bigger') openLibViewer(design);
        else if (act === 'delete') libAct(design, 'delete');
        // (act === 'open': the link itself opens the design's page in a new tab)
      });
      libMenuEl.addEventListener('keydown', (e) => {
        const items = [...libMenuEl.querySelectorAll('[data-rd-menu]')];
        const i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
        else if (e.key === 'Tab') closeLibMenu({ focus: true }); // (Tab then carries on from the tile's button)
      });
      tabEl.appendChild(libMenuEl);
    }
    const st = libState(d);
    const name = tr(d.name);
    libMenuEl.dataset.id = id;
    libMenuEl.setAttribute('aria-label', t('rd.moreFor', { name }));
    libMenuEl.innerHTML = `<button type="button" class="btn" role="menuitem" data-rd-menu="bigger">${esc(t('rd.biggerShort'))}</button>
      ${st === 'live' ? `<a class="btn" role="menuitem" data-rd-menu="open" href="${esc(libOpenHref(d))}" target="_blank" rel="noopener">${esc(t('rd.open'))} ↗</a>` : ''}
      <button type="button" class="btn rd-danger" role="menuitem" data-rd-menu="delete">${esc(t('rd.delete'))}</button>`;
    libMenuEl.hidden = false;
    LIB.menu = id;
    dots.setAttribute('aria-expanded', 'true');
    placeLibMenu(dots);
    if (window.ResizeObserver) {
      if (!libMenuWatch) {
        libMenuWatch = new ResizeObserver(() => {
          const now = LIB.menu && $('lib-list').querySelector(`[data-rd-dots="${CSS.escape(LIB.menu)}"]`);
          if (now && libMenuEl && !libMenuEl.hidden) placeLibMenu(now);
        });
      }
      libMenuWatch.observe($('lib-list'));
    }
    if (focus) libMenuEl.querySelector('[data-rd-menu]').focus({ preventScroll: true });
  }
  /** Under the button, its far edge on the button's; above it when the screen (less the bars at the bottom) has no room. */
  function placeLibMenu(dots) {
    const tabEl = $('tab-library');
    const host = tabEl.getBoundingClientRect();
    const b = dots.getBoundingClientRect();
    const m = libMenuEl.getBoundingClientRect();
    const rtl = document.documentElement.dir === 'rtl';
    // (the far edge: left in Arabic, right in English; kept inside the screen's own width)
    let left = rtl ? b.left : b.right - m.width;
    left = Math.max(host.left, Math.min(left, host.right - m.width));
    const nav = $('na-bottom');
    const navTop = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect().top : window.innerHeight;
    const bar = $('lib-bar');
    const barTop = bar && !bar.hidden ? bar.getBoundingClientRect().top : window.innerHeight;
    const floor = Math.min(window.innerHeight, navTop, barTop) - 8;
    const below = b.bottom + 6;
    const top = below + m.height <= floor || b.top - 6 - m.height < 8 ? below : b.top - 6 - m.height;
    libMenuEl.style.left = `${Math.round(left - host.left)}px`;
    libMenuEl.style.top = `${Math.round(top - host.top)}px`;
  }

  // ---------- Pictures ----------
  // The team's own designs have a preview PNG. The starter ones are drawn here with the site's own renderer
  // (design-render.js, loaded the first time it's needed), only for the tiles on screen, one at a time, and
  // kept: a close-up for the tile (420 px), and the close-up plus the whole product (as the site shows it) to zoom.
  let libCatalog = null;
  let libRenderer = null;
  function loadLibRenderer() {
    if (window.POD_RENDER) return Promise.resolve();
    if (!libRenderer) {
      // The same version stamp as this page's own scripts, so a deploy never mixes old and new files.
      const own = document.querySelector('script[src*="/js/admin.js"]');
      const v = (own && (own.getAttribute('src').match(/[?&]v=([^&#]+)/) || [])[1]) || '';
      const files = ['/vendor/fabric-5.3.0.min.js', '/js/fabric-ext.js', '/js/templates.js', '/js/stickers.js', '/js/photo-mockups.js', '/js/design-render.js'];
      libRenderer = files.reduce((p, src) => p.then(() => (src.includes('fabric-5') && window.fabric ? null : new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = v ? `${src}?v=${encodeURIComponent(v)}` : src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('script'));
        document.head.appendChild(s);
      }))), Promise.resolve()).catch((e) => {
        libRenderer = null;
        throw e;
      });
    }
    return libRenderer;
  }
  const libPics = new Map(); // picture key -> promise of { crop, full } (URLs), or null
  const libPicDone = new Map(); // the same, once drawn
  // Where a design is shown can change with the text-only rule (product, colour).
  /**
   * The product a tile shows the design on: the product the list is filtered by, when the design is offered on it (owner,
   * 5 Dec 2026: «ألبوم صور» picked, the designs were still shown on a T-shirt); else the design's own product.
   */
  const libShownOn = (d) => (LIB.prod && (d.products || []).includes(LIB.prod) ? LIB.prod : d.product);
  const libPicKey = (d) => `${d.id}|${libShownOn(d)}|${libShownOn(d) === d.product ? d.color : ''}`;
  const libBlobUrl = (cv) => new Promise((resolve, reject) => cv.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error('export'))), 'image/webp', 0.86));
  async function drawLibPic(d) {
    await loadLibRenderer();
    if (!libCatalog) {
      libCatalog = await POD.loadCatalog();
      renderLibProducts();
      if (LIB.drawn && onScreen()) patchLibRows(); // product names in the tiles' notes
    }
    const products = libCatalog.products.filter((p) => !p.kind);
    const want = libShownOn(d);
    const product = products.find((p) => p.id === want) || products.find((p) => p.id === d.product) || products.find((p) => (d.products || []).includes(p.id));
    if (product) {
      try {
        const color = (product.id === d.product && product.colors.find((c) => c.id === d.color && POD.canPick(c))) || POD.firstPick(product.colors);
        const st = await POD_RENDER.stage(d, product, product.sides[0], color);
        try {
          const a = st.R.trim;
          const crop = POD_RENDER.picture(st, 420 / Math.min(POD_RENDER.W, POD_RENDER.H, Math.max(a.w, a.h) * 1.15), 1.15);
          const full = await POD_RENDER.productPicture(st, 0.9);
          return { crop: await libBlobUrl(crop), full: await libBlobUrl(full) };
        } finally {
          st.canvas.dispose();
        }
      } catch (e) { /* the layout alone below */ }
    }
    // None of its products on sale (or the product picture failed): the layout alone, on white.
    const url = await window.POD_DESIGN.templateThumb({ id: d.id, items: d.items, aspect: d.aspect });
    return { crop: url, full: null };
  }
  function libPic(d) {
    const key = libPicKey(d);
    if (!libPics.has(key)) {
      // (A picture that couldn't be drawn is false: the tile says so instead of staying grey. #110)
      libPics.set(key, (d.kind === 'template' ? drawLibPic(d) : Promise.resolve(null)).catch(() => false).then((p) => {
        libPicDone.set(key, p);
        return p;
      }));
    }
    return libPics.get(key);
  }
  const libZoomUrls = (d) => {
    if (d.preview) return [d.preview];
    const p = libPicDone.get(libPicKey(d));
    return p ? [p.crop, p.full].filter(Boolean) : [];
  };
  function libPicHtml(d) {
    if (d.preview) return `<img src="${esc(d.preview)}" alt="" loading="lazy" decoding="async">`;
    const key = libPicKey(d);
    // While it is drawn: the soft grey loading tile with its shimmer (#110, owner's choice 2a).
    if (!libPicDone.has(key)) return `<span class="rd-ph rd-ph-wait" role="img" aria-label="${esc(t('rd.loading'))}"></span>`;
    const p = libPicDone.get(key);
    if (p === false) return libPicFailHtml();
    return p ? `<img src="${esc(p.crop)}" alt="" decoding="async">` : '<span class="rd-ph" aria-hidden="true">Aa</span>';
  }
  const libPicFailHtml = () => `<span class="rd-ph rd-ph-fail">${esc(t('rd.picCant'))}</span>`;
  // Tiles waiting for a picture that are on screen (or nearly), drawn in the order they come.
  const libWant = new Set();
  let libIO = null;
  function observeLibPics(root, only) {
    if (!libIO && typeof IntersectionObserver !== 'undefined') {
      libIO = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) libWant.add(e.target.dataset.rdRow);
          else libWant.delete(e.target.dataset.rdRow);
        }
        pumpLibPics();
      }, { rootMargin: '300px 0px' });
    }
    const rows = only ? [only] : root.querySelectorAll('[data-rd-row][data-rd-need]');
    rows.forEach((el) => (libIO ? libIO.observe(el) : libWant.add(el.dataset.rdRow)));
    if (!libIO) pumpLibPics();
  }
  let libPumping = false;
  async function pumpLibPics() {
    if (libPumping) return;
    libPumping = true;
    try {
      while (libWant.size) {
        const id = libWant.values().next().value;
        libWant.delete(id);
        const d = libById.get(id);
        if (!d) continue;
        if (!libPicDone.has(libPicKey(d))) {
          await libPic(d);
          await new Promise((r) => setTimeout(r, 0)); // scrolling and clicks go in between
        }
        if (onScreen()) patchLibRow(id);
      }
    } finally {
      libPumping = false;
    }
  }
  // A bigger picture, with what the tile leaves out: the code, who added it and when, the products it is on.
  let libViewer = null;
  async function openLibViewer(id) {
    const d = libById.get(id);
    if (!d) return;
    if (!libViewer) {
      libViewer = document.createElement('dialog');
      libViewer.className = 'rd-viewer';
      libViewer.addEventListener('click', (e) => { if (e.target === libViewer || e.target.closest('[data-rd-close]')) libViewer.close(); });
      document.body.appendChild(libViewer);
    }
    const draw = () => {
      const urls = libZoomUrls(d);
      const waiting = !d.preview && !libPicDone.has(libPicKey(d));
      const st = libState(d);
      const note = libNote(d, st);
      const on = st !== 'deleted' && Array.isArray(d.products) && d.products.length ? t('rd.onProducts', { list: libProductList(d) }) : '';
      libViewer.setAttribute('aria-label', tr(d.name));
      libViewer.innerHTML = `<div class="rd-viewer-box">
          <div class="rd-viewer-head"><strong dir="auto">${esc(tr(d.name))}</strong>${libPill(st)}<button type="button" class="btn btn-sm" data-rd-close>${esc(t('rd.close'))}</button></div>
          <div class="rd-viewer-pics${urls.length > 1 ? ' two' : ''}">${urls.length ? urls.map((u) => `<img src="${esc(u)}" alt="">`).join('') : `<p class="muted">${esc(t(waiting ? 'rd.loading' : 'rd.picFail'))}</p>`}</div>
          <div class="rd-viewer-facts">
            <div>${esc(libMeta(d))}${SEP()}<span class="na-tag ${d.artwork ? 'blue' : ''}">${esc(t(d.artwork ? 'rd.withArt' : 'rd.textOnly'))}</span></div>
            <div>${esc(t('rd.code'))} <bdi class="rd-id" dir="ltr">${esc(d.id)}</bdi></div>
            ${on && !(st === 'live' && d.limited) ? `<div>${esc(on)}</div>` : ''}
            ${note ? `<div class="rd-note rd-note-${st}">${esc(note)}</div>` : ''}
          </div>
        </div>`;
    };
    libViewer.dataset.id = id;
    draw();
    if (!libViewer.open) libViewer.showModal();
    if (!d.preview && !libPicDone.has(libPicKey(d))) {
      await libPic(d);
      if (libViewer.open && libViewer.dataset.id === id) draw();
      patchLibRow(id);
    }
  }

  // ---------- Several at once: the ticked ones ----------
  /** Next to the count: «علّم على الكل (n)». The ticked tiles get their own bar, kept at the bottom of the screen. */
  function renderLibBar() {
    if (!can('library.edit')) {
      $('lib-all').innerHTML = '';
      $('lib-all').dataset.sig = '';
      $('lib-bar').hidden = true;
      return;
    }
    const shown = LIB.ids.map((id) => libById.get(id)).filter(Boolean);
    const picked = shown.filter((d) => LIB.picked.has(d.id));
    // (A phone's bar keeps its buttons on one line: «اظهرهم على الموقع (١)» is «اظهرهم (١)» there. #124)
    const btn = (act, key, n, cls = '', short = '') => (n ? `<button type="button" class="btn ${cls}" data-rd-bulk="${act}" ${LIB.bulkBusy ? 'disabled' : ''}${short ? ` aria-label="${esc(t(key, { n: POD.num(n) }))}"` : ''}>${short ? `<span class="rd-wide">${esc(t(key, { n: POD.num(n) }))}</span><span class="rd-narrow">${esc(t(short, { n: POD.num(n) }))}</span>` : esc(t(key, { n: POD.num(n) }))}</button>` : '');
    const allBox = $('lib-all');
    const allHtml = shown.length ? `<label class="check rd-pickall"><input type="checkbox" data-rd-pickall ${picked.length === shown.length ? 'checked' : ''}> ${esc(t('rd.pickAll', { n: POD.num(shown.length) }))}</label>` : '';
    if (allBox.dataset.sig !== allHtml) {
      const had = allBox.contains(document.activeElement);
      allBox.dataset.sig = allHtml;
      allBox.innerHTML = allHtml;
      if (had) { const x = allBox.querySelector('[data-rd-pickall]'); if (x) x.focus({ preventScroll: true }); }
    }
    const bar = $('lib-bar');
    const barHtml = picked.length ? `<span class="rd-bar-what" role="status">${esc(t('rd.picked', { what: libWhat(picked.length) }))}</span>
      <div class="rd-bar-acts">
        ${btn('pause', 'rd.pick.pause', libFor('pause', picked).length)}
        ${btn('show', 'rd.pick.show', libFor('show', picked).length, 'rd-btn-show', 'rd.pick.showShort')}
        ${btn('delete', 'rd.pick.delete', libFor('delete', picked).length, 'rd-danger')}
        ${btn('back', 'rd.pick.back', libFor('back', picked).length)}
        <button type="button" class="btn rd-unpick" data-rd-bulk="unpick">${esc(t('rd.unpick'))}</button>
      </div>` : '';
    if (bar.dataset.sig !== barHtml) { bar.dataset.sig = barHtml; bar.innerHTML = barHtml; }
    if (bar.hidden !== !picked.length) {
      bar.hidden = !picked.length;
      // (Above the phone's own bar: measured again now, as a reload drew this screen before that bar was there.)
      if (picked.length) measureNav();
      if (LIB.menu) closeLibMenu(); // (the bar may now lie where the list was)
    }
  }
  /** The question in the page: today's words, the question as the title; a team member is told it goes to Management. */
  async function libAsk(text, ok, danger) {
    const [title, note] = libQuestion(text);
    return Boolean(await H.ask({ title, note: [note, forApproval() ? t('rd.askTeam') : ''].filter(Boolean).join(' '), fields: [], ok, danger }));
  }
  /** One request for one design or several: PATCH with the flags (a single delete keeps its own route). */
  async function libSend(ids, act, body) {
    if (ids.length === 1) {
      const url = '/api/admin/library/' + encodeURIComponent(ids[0]);
      if (act === 'delete') await H.api(url, { method: 'DELETE' });
      else await H.api(url, { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify(body) });
      return 1;
    }
    const r = await H.api('/api/admin/library', { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify({ ids, ...body }) });
    return Number(r && r.changed) || 0;
  }
  /** «تراجع» on an answer: the same designs, the opposite value; the list is read again. */
  const libUndoAction = (ids, act) => ({ label: t('rd.undo'), run: () => libUndo(ids, act) });
  async function libUndo(ids, act) {
    try {
      await libSend(ids, '', libUndoBody(act));
      renderLibrary(await H.api('/api/admin/library'));
      toast(t('rd.undone'));
    } catch (err) {
      if (H.sentForApproval(err)) loadLibWaiting().catch(() => {});
      else toast(err.message, 'error');
    }
  }
  async function libBulk(act) {
    const shown = LIB.ids.map((id) => libById.get(id)).filter(Boolean);
    const picked = shown.filter((d) => LIB.picked.has(d.id));
    const ids = libFor(act, picked).map((d) => d.id);
    if (!ids.length || LIB.bulkBusy) return;
    const ok = t(`rd.pick.${act}`, { n: POD.num(ids.length) });
    if (!(await libAsk(t(`rd.confirm.${act}.${ids.length === 1 ? 'one' : 'other'}`, { what: libWhat(ids.length) }), ok, act === 'delete'))) return;
    LIB.bulkBusy = true;
    renderLibBar();
    try {
      const changed = await libSend(ids, act, LIB_BODY[act]);
      LIB.picked.clear();
      renderLibrary(await H.api('/api/admin/library'));
      const none = act === 'show' ? ids.filter((id) => libById.has(id) && libState(libById.get(id)) === 'none').length : 0;
      toast(none ? t('rd.done.showSomeNone', { what: libWhat(changed), none: POD.num(none), setting: libSetting() }) : t('rd.done.' + act, { what: libWhat(changed) }), '', libUndoAction(ids, act));
      // (the bar is gone and the list was drawn again: the keyboard carries on at «علّم على الكل»)
      const all = $('lib-all').querySelector('[data-rd-pickall]');
      if (all && (!document.activeElement || document.activeElement === document.body)) all.focus({ preventScroll: true });
    } catch (err) {
      // (Sent for Management's approval: said once by the dashboard; the line at the top counts it, the tiles say
      // they wait, and the ticks go: the request is out.)
      if (H.sentForApproval(err)) {
        LIB.picked.clear();
        $('lib-list').querySelectorAll('[data-rd-row].is-picked').forEach((el) => { el.classList.remove('is-picked'); const x = el.querySelector('[data-rd-pick]'); if (x) x.checked = false; });
        loadLibWaiting().catch(() => {});
      } else toast(err.message, 'error');
    } finally {
      LIB.bulkBusy = false;
      renderLibBar();
    }
  }

  // ---------- One design ----------
  async function libAct(id, act, btn) {
    const d = libById.get(id);
    if (!d || !LIB_BODY[act]) return;
    const name = tr(d.name);
    if (act === 'delete' && !(await libAsk(t('rd.confirmDelete', { name }), t('rd.delete'), true))) return;
    if (btn && btn.isConnected) btn.disabled = true;
    try {
      await libSend([d.id], act, LIB_BODY[act]);
      Object.assign(d, LIB_BODY[act]);
      LIB.sig = libSig(lastLibrary);
      patchLibRows();
      toast(act === 'pause' ? t('rd.pausedOk', { name })
        : act === 'show' ? t(libState(d) === 'none' ? 'rd.shownNone' : 'rd.shownOk', { name, setting: libSetting() })
          : act === 'delete' ? t('rd.deletedOk', { name })
            : t(d.hidden ? 'rd.backOkPaused' : 'rd.backOkLive', { name }), '', libUndoAction([d.id], act));
    } catch (err) {
      if (H.sentForApproval(err)) loadLibWaiting().catch(() => {});
      else toast(err.message, 'error');
      const again = $('lib-list').querySelector(`[data-rd-act][data-id="${CSS.escape(id)}"]`);
      if (again) again.disabled = false;
    }
    // Read the list again (the counts, and anything someone else changed). The products that show only
    // picture designs are a fixed list, so pausing or removing one design never moves the others.
    H.api('/api/admin/library').then((lib) => onScreen() && renderLibrary(lib, { auto: true })).catch(() => {});
  }
  /** Tick (or untick) every design the filters match, the ones not drawn yet too. */
  function libPickAll(on) {
    LIB.picked = new Set(on ? LIB.ids : []);
    $('lib-list').querySelectorAll('[data-rd-pick]').forEach((x) => { x.checked = on; x.closest('[data-rd-row]').classList.toggle('is-picked', on); });
    renderLibBar();
  }
  function libClearFilters() {
    LIB.q = '';
    LIB.cat = '';
    LIB.prod = '';
    LIB.art = '';
    $('lib-q').value = '';
    $('lib-fcat').value = '';
    $('lib-fprod').value = '';
    $('lib-fart').value = '';
  }
  /** Rights requests → "Find it in Ready designs": the list searched for that design (in «الممسوحة» when it was removed). */
  async function goToDesign(id, { deleted = false } = {}) {
    libClearFilters();
    LIB.q = String(id).slice(0, 60);
    LIB.view = deleted ? 'deleted' : 'all';
    LIB.picked.clear();
    $('lib-q').value = LIB.q;
    H.showTab('library');
    try {
      await H.refresh();
    } catch (e) {
      if (e && !e.ownerOnly && e.status !== 401) toast(e.message, 'error');
    }
    // The list, with the search box above it.
    $('lib-q').closest('.na-toolbar').scrollIntoView({ block: 'start' });
  }

  // ---------- The forms under the toolbar: one open at a time ----------
  const FOLDS = ['lib-zip', 'lib-new', 'lib-set', 'lib-fonts-f'];
  function setFold(id, { focus = false } = {}) {
    LIB.fold = FOLDS.includes(id) ? id : '';
    for (const f of FOLDS) {
      const box = $(f);
      if (box) box.hidden = f !== LIB.fold;
      const btn = document.querySelector(`#tab-library [data-rd-fold="${f}"]`);
      if (btn) { btn.setAttribute('aria-expanded', String(f === LIB.fold)); btn.classList.toggle('is-open', f === LIB.fold); }
    }
    const box = LIB.fold && $(LIB.fold);
    if (!box) return;
    if (focus) {
      const first = box.querySelector('input:not([type="file"]):not([type="hidden"]):not([tabindex="-1"]), button:not([data-rd-fold-close]):not(:disabled), select');
      if (first) first.focus({ preventScroll: true });
    }
    // (Opened from further down the page, or from Today: the form is brought into view.)
    const r = box.getBoundingClientRect();
    if (r.top < 70 || r.top > window.innerHeight - 120) $('lib-q').closest('.na-toolbar').scrollIntoView({ block: 'start' });
  }
  /** Who may add what: the two buttons (and their forms) only for those who may. */
  function renderLibAdds() {
    const zip = can('uploads');
    const add = can('library.edit');
    $('lib-zip-btn').hidden = !zip;
    $('lib-new-btn').hidden = !add;
    if ($('lib-fonts-btn')) $('lib-fonts-btn').hidden = !can('library.view'); // (#351: the site's fonts)
    if ((LIB.fold === 'lib-zip' && !zip) || (LIB.fold === 'lib-new' && !add)) setFold('');
  }
  /** How tall the phone's bar at the bottom is (two lines of words on some phones): the ticked designs' bar sits above it. */
  function measureNav() {
    const nav = $('na-bottom');
    const h = nav && getComputedStyle(nav).display !== 'none' ? Math.round(nav.getBoundingClientRect().height) : 0;
    $('tab-library').style.setProperty('--rd-nav', `${h}px`);
  }

  function bind() {
    const tabEl = $('tab-library');
    $('lib-list').addEventListener('click', (e) => {
      if (e.target.closest('[data-lib-more]')) return void moreLibRows();
      const dots = e.target.closest('[data-rd-dots]');
      if (dots) return void openLibMenu(dots);
      const view = e.target.closest('[data-rd-view]');
      if (view) return void openLibViewer(view.dataset.rdView);
      if (e.target.closest('[data-rd-clear]')) {
        libClearFilters();
        renderLibRows();
        return;
      }
      const words = e.target.closest('[data-rd-words]');
      if (words) return void libWordsAct(words);
      const btn = e.target.closest('[data-rd-act]');
      if (btn) libAct(btn.dataset.id, btn.dataset.rdAct, btn);
    });
    // A tile's picture that doesn't load (a preview gone, a broken file): said on the tile, not left grey (#110).
    $('lib-list').addEventListener('error', (e) => {
      const img = e.target;
      if (img && img.tagName === 'IMG' && img.parentNode && img.closest('.rd-thumb')) img.outerHTML = libPicFailHtml();
    }, true);
    $('lib-list').addEventListener('change', (e) => {
      const box = e.target.closest('[data-rd-pick]');
      if (!box) return;
      if (box.checked) LIB.picked.add(box.dataset.rdPick);
      else LIB.picked.delete(box.dataset.rdPick);
      box.closest('[data-rd-row]').classList.toggle('is-picked', box.checked);
      renderLibBar();
    });
    ['lib-all', 'lib-bar'].forEach((box) => {
      $(box).addEventListener('click', (e) => {
        const b = e.target.closest('[data-rd-bulk]');
        if (!b) return;
        if (b.dataset.rdBulk === 'unpick') libPickAll(false);
        else libBulk(b.dataset.rdBulk);
      });
      $(box).addEventListener('change', (e) => { if (e.target.matches('[data-rd-pickall]')) libPickAll(e.target.checked); });
    });
    $('lib-chips').addEventListener('click', (e) => {
      const b = e.target.closest('[data-rd-filter]');
      if (!b || b.dataset.rdFilter === LIB.view) return;
      LIB.view = b.dataset.rdFilter;
      LIB.picked.clear();
      renderLibRows();
    });
    let libTyping = null;
    $('lib-q').addEventListener('input', () => {
      clearTimeout(libTyping);
      libTyping = setTimeout(() => {
        LIB.q = $('lib-q').value.slice(0, 60);
        if (lastLibrary) renderLibRows();
      }, 200);
    });
    for (const [id, key] of [['lib-fcat', 'cat'], ['lib-fprod', 'prod'], ['lib-sort', 'sort'], ['lib-fart', 'art']]) {
      $(id).addEventListener('change', (e) => {
        LIB[key] = e.target.value;
        if (lastLibrary) renderLibRows();
      });
    }
    $('lib-limit').addEventListener('change', async (e) => {
      const box = e.target;
      const on = box.checked;
      LIB.ruleBusy = true;
      box.disabled = true;
      $('lib-rule-now').textContent = t('rd.saving');
      try {
        await H.api('/api/admin/library/settings', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ textOnlyLimited: on }) });
        LIB.ruleBusy = false;
        renderLibrary(await H.api('/api/admin/library'));
        toast(t(on ? 'rd.ruleOn' : 'rd.ruleOff'));
      } catch (err) {
        box.checked = !on;
        toast(err.message, 'error');
      } finally {
        LIB.ruleBusy = false;
        box.disabled = false;
        if (lastLibrary) renderLibRule();
        if (LIB.fold === 'lib-set') box.focus({ preventScroll: true });
      }
    });
    // (One at a time: a double-click added the design twice.)
    $('lib-add').addEventListener('submit', (e) => {
      e.preventDefault();
      H.sendOnce($('lib-add'), async () => {
        const msg = $('lib-msg');
        msg.style.color = '';
        msg.textContent = t('notify.sending');
        try {
          const d = await H.api('/api/admin/library', {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({ share: $('lib-share').value, nameAr: $('lib-name-ar').value, nameEn: $('lib-name-en').value, category: $('lib-cat').value }),
          });
          msg.style.color = 'var(--ok)';
          msg.textContent = t('lib.added', { name: tr(d.name) });
          $('lib-share').value = '';
          $('lib-name-ar').value = '';
          $('lib-name-en').value = '';
          renderLibrary(await H.api('/api/admin/library'));
        } catch (err) {
          // (Sent for Management's approval: said in plain words, the boxes keep what was typed.)
          msg.style.color = H.sentForApproval(err) ? '' : '#c92a2a';
          msg.textContent = err.message;
          if (H.sentForApproval(err)) loadLibWaiting().catch(() => {});
        }
      });
    });
    tabEl.addEventListener('click', (e) => {
      const open = e.target.closest('[data-rd-fold]');
      if (open) return void setFold(LIB.fold === open.dataset.rdFold ? '' : open.dataset.rdFold, { focus: true });
      if (e.target.closest('[data-rd-fold-close]')) {
        const was = LIB.fold;
        setFold('');
        const btn = was && tabEl.querySelector(`[data-rd-fold="${was}"]`);
        if (btn) btn.focus({ preventScroll: true });
        return;
      }
      const go = e.target.closest('[data-rd-go]');
      if (go) H.go({ tab: go.dataset.rdGo });
    });
    // The "⋯" list closes on a tap anywhere else, on Esc (the keyboard goes back to its button) and when the screen turns.
    document.addEventListener('click', (e) => {
      if (LIB.menu && !e.target.closest('[data-rd-dots], #lib-menu')) closeLibMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !onScreen() || document.querySelector('dialog[open]')) return;
      if (LIB.menu) { e.preventDefault(); closeLibMenu({ focus: true }); return; }
      // (The share-link form and the setting close on Esc; an upload being checked is never closed by a stray key.)
      const fold = LIB.fold && LIB.fold !== 'lib-zip' && $(LIB.fold);
      if (fold && fold.contains(document.activeElement)) {
        const btn = tabEl.querySelector(`[data-rd-fold="${LIB.fold}"]`);
        setFold('');
        if (btn) btn.focus({ preventScroll: true });
      }
    });
    window.addEventListener('resize', () => { closeLibMenu(); if (onScreen()) measureNav(); });
  }

  return {
    init(h) {
      H = h;
      bind();
    },
    /** The screen opened (or its 15-second refresh). */
    async show({ auto = false } = {}) {
      // (Someone else signed in on this page: their own waiting requests, no ticks of the last person's.)
      const a = H.access();
      const me = a ? JSON.stringify([Boolean(a.owner), a.shown || '', a.roles || []]) : '';
      if (me !== LIB.who) {
        LIB.who = me;
        LIB.picked.clear();
        WAIT.n = 0;
        WAIT.ids = new Set();
        WAIT.at = 0;
      }
      measureNav();
      renderLibAdds();
      renderLibMine();
      renderLibrary(await H.api('/api/admin/library'), { auto });
      await loadLibWords();
      // Upload designs (zip): for those who may upload.
      if (can('uploads')) await AdminUploads.show({ auto }).catch((e) => { if (e.status === 401) throw e; });
      else $('lib-up').innerHTML = '';
      // Fonts (#351): everyone who sees Ready designs sees the list; adding and removing need «library.edit».
      if (window.AdminFonts) await AdminFonts.show(H).catch((e) => { if (e.status === 401) throw e; });
      await loadLibWaiting({ auto });
    },
    onLang() {
      renderLibMine();
      if (lastLibrary) renderLibrary(lastLibrary);
      if (libViewer && libViewer.open) libViewer.close();
      AdminUploads.onLang();
      if (window.AdminFonts) AdminFonts.onLang();
    },
    /** Who is signed in changed (or their roles): the buttons, Management's setting, the line at the top. */
    onRole() {
      if (!H) return;
      renderLibAdds();
      renderLibMine();
      if (lastLibrary) renderLibRule();
    },
    /** Today's shortcuts: «+ تصميم جاهز» or the zip upload opens with its form in view. */
    open(what) {
      // (Today's «تصميمات موقوفة مؤقتًا» card: the list on that chip.)
      if (what === 'paused') {
        if (LIB.view !== 'paused') { LIB.view = 'paused'; LIB.picked.clear(); renderLibRows(); }
        return;
      }
      const id = what === 'zip' ? 'lib-zip' : 'lib-new';
      if ($(id === 'lib-zip' ? 'lib-zip-btn' : 'lib-new-btn').hidden) return;
      setFold(id, { focus: true });
    },
    goToDesign,
    /** For Upload designs (js/admin-uploads.js): the site's renderer, the themes, and "new designs were published". */
    renderer: loadLibRenderer,
    categories: () => (lastLibrary ? lastLibrary.categories : []),
    published: () => H.api('/api/admin/library').then((lib) => onScreen() && renderLibrary(lib)).then(() => onScreen() && loadLibWords()).then(() => loadLibWaiting()).catch(() => {}),
    // (the parts that need no page: test/admin-library.test.js)
    state: libState, norm: libNorm, match: libMatch, productCounts: libProductCounts, undoBody: libUndoBody, actsOn: libFor, question: libQuestion, waiting: libWaiting, BODY: LIB_BODY,
  };
})();
