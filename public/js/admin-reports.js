/*
 * «بلّغ الفريق التقني» (#385, #386; Management, 6 Dec 2026: the build file approved, "79. Yes 80. Yes"): the report
 * button on every dashboard screen, the form, «بلاغاتي» (every login's own reports) and «بلاغات الفريق» (Management
 * reads every report; nothing to write: answer 78 A). The tech team answers from its side (src/app.js /api/tech/...).
 *
 *  - The tab's own small buffer (build must 5): the script errors and failed requests of this tab, a failed request as
 *    method, path pattern and status only; sent with a report, never anything else.
 *  - The form: a side sheet on a computer, full screen on a phone (dialog.fin-dlg.fin-sheet). Kind and «ده موقّف
 *    شغلك؟» required, nothing chosen at first; what happened; up to 3 pictures (chosen, dropped, or pasted with Ctrl+V on
 *    a computer); what is sent by itself in words. Closing keeps the draft (on this device, also after signing in again);
 *    a sent report clears it. Sending: the report, then each picture; a failure keeps everything, «جرّب تاني» sends only
 *    what did not go.
 *  - «بلاغاتي» and «بلاغات الفريق»: lists with chips, a report opened in the dashboard's side panel (.na-panel).
 *  - The count (reports with news): on the top-bar button, on «المزيد» and on «بلاغاتي», always the same.
 *
 * admin.js calls init(ctx) once; open({ follow }) from the buttons; showMine/showAll when their tab opens and every
 * 15 s; count() with the other counts; onLang(); reset() on signing out. ctx: { api, put(url, blob), blob(url),
 * access(), go(tab), screen() → { key, name: { en, ar } }, ref() → the open order's number, zoom(urls, i, title) }.
 */
window.AdminReports = (() => {
  'use strict';
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s);
  const num = (n) => P().num(n);
  const $ = (id) => document.getElementById(id);
  const MAX_PICS = 3;
  const MAX_MB = 10;
  const MAX_TEXT = 2000;
  const KEEP_DAYS = 90;
  const KINDS = ['broken', 'question', 'wrong', 'idea'];
  const KIND_WORD = { broken: 'rep.kind.broken', question: 'rep.kind.question', wrong: 'rep.kind.wrong', idea: 'rep.kind.idea' };
  const HINT = { broken: 'rep.what.hintBroken', question: 'rep.what.hintQuestion', wrong: 'rep.what.hintWrong', idea: 'rep.what.hintIdea' };
  const ST_WORD = { received: 'rep.st.received', looking: 'rep.st.looking', answered: 'rep.st.answered', fixed: 'rep.st.fixed' };
  const ST_TONE = { received: '', looking: 'amber', answered: 'blue', fixed: 'green' };
  const OPEN = new Set(['received', 'looking']);

  // ==================== The tab's own buffer: errors and failed requests (names only) ====================
  const buffer = [];
  const keep = (kind, text) => {
    const s = String(text || '').slice(0, 300);
    if (!s) return;
    buffer.push({ at: new Date().toISOString(), kind, text: s });
    if (buffer.length > 20) buffer.shift();
  };
  /** An address as a path pattern: no query, no hash, ids and numbers as ":id". */
  function pattern(u) {
    try {
      const p = new URL(String(u || ''), location.href);
      return p.pathname.replace(/\/(?:\d+|[0-9a-f]{6,}[\w-]*|[\w-]{20,})(?=\/|$)/gi, '/:id').slice(0, 120);
    } catch (e) { return ''; }
  }
  window.addEventListener('error', (e) => keep('error', `${e.message || 'error'}${e.filename ? ` (${pattern(e.filename)}:${e.lineno || 0})` : ''}`));
  window.addEventListener('unhandledrejection', (e) => keep('error', (e.reason && e.reason.message) || String(e.reason || 'rejected')));
  if (window.fetch && !window.fetch.repKept) {
    const f = window.fetch.bind(window);
    const wrapped = async (input, init) => {
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      const url = typeof input === 'string' ? input : input && input.url;
      const mine = /\/api\/admin\/reports/.test(String(url || ''));
      try {
        const r = await f(input, init);
        if (!r.ok && !mine && r.status !== 304) keep('request', `${method} ${pattern(url)} ${r.status}`);
        return r;
      } catch (e) {
        if (!mine) keep('request', `${method} ${pattern(url)} failed`);
        throw e;
      }
    };
    wrapped.repKept = true;
    window.fetch = wrapped;
  }

  // ==================== State ====================
  let ctx = null;
  /** A JSON request through the dashboard's own api (its sign-in, its errors). */
  const post = (url, body) => ctx.api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const S = {
    mine: null, mineErr: false, chipMine: 'all', all: null, allErr: false, chipAll: 'all', kindF: '', personF: '',
    news: 0, open: null, openFull: false, card: null,
  };
  // The form's draft: { kind, stop, text, follow } on this device; the pictures in memory (Blobs) while the page lives.
  const F = { kind: '', stop: null, text: '', follow: null, pics: [], restored: false, sending: false, sentNo: null, upNext: 0, note: '', noteTone: '', done: null, from: null, ref: '' };
  const draftKey = () => `pod-rep-draft:${(ctx && ctx.access() && (ctx.access().emergency ? 'emergency' : ctx.access().id)) || 'x'}`;
  function saveDraft() {
    try {
      const empty = !F.kind && F.stop == null && !F.text.trim() && !F.follow;
      if (empty) localStorage.removeItem(draftKey());
      else localStorage.setItem(draftKey(), JSON.stringify({ kind: F.kind, stop: F.stop, text: F.text, follow: F.follow }));
    } catch (e) { /* private mode: kept in memory only */ }
  }
  function loadDraft() {
    try { return JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch (e) { return null; }
  }
  function clearDraft() {
    try { localStorage.removeItem(draftKey()); } catch (e) { /* nothing kept */ }
    Object.assign(F, { kind: '', stop: null, text: '', follow: null, pics: [], restored: false, sentNo: null, upNext: 0, note: '', noteTone: '' });
  }
  const hasDraft = () => Boolean(F.kind || F.stop != null || F.text.trim() || F.pics.length);
  const isPhone = () => matchMedia('(max-width: 999px)').matches;
  const missing = () => (!F.kind ? 'rep.need.kind' : F.stop == null ? 'rep.need.stop' : !F.text.trim() ? 'rep.need.what' : '');

  // ==================== Icons ====================
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.4A8 8 0 1121 12z"/><path d="M12 8v4.5"/><path d="M12 16h.01"/></svg>';
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';

  // ==================== The form ====================
  let dlg = null;
  let dlgBack = null;
  const picUrls = new Map(); // Blob -> object URL
  const urlOf = (b) => { if (!picUrls.has(b)) picUrls.set(b, URL.createObjectURL(b)); return picUrls.get(b); };
  function fromLine() {
    const sc = F.from;
    const name = sc && sc.name ? (P().lang === 'en' ? sc.name.en : sc.name.ar) || sc.key : '';
    const what = [name, F.ref].filter(Boolean).join(P().lang === 'ar' ? '، ' : ', ');
    return what ? `<p class="rep-from">${esc(t('rep.from', { what }))}</p>` : '';
  }
  function radio(name, value, label, on) {
    return `<label class="rep-radio"><input type="radio" name="${name}" value="${esc(value)}"${on ? ' checked' : ''}><span>${esc(label)}</span></label>`;
  }
  function shotsHtml() {
    const tiles = F.pics.map((b, i) => `<div class="rep-shot"><img src="${esc(urlOf(b))}" alt="">
        <button type="button" class="btn btn-sm rep-ib" data-rep-shot-open="${i}" aria-label="${esc(t('rep.shots.open', { n: num(i + 1) }))}" title="${esc(t('rep.shots.open', { n: num(i + 1) }))}">${ZOOM}</button>
        <button type="button" class="btn btn-sm rep-ib" data-rep-shot-x="${i}" aria-label="${esc(t('rep.shots.remove', { n: num(i + 1) }))}" title="${esc(t('rep.shots.remove', { n: num(i + 1) }))}">${TRASH}</button></div>`).join('');
    const add = F.pics.length < MAX_PICS
      ? `<label class="btn btn-sm rep-add">${esc(t('rep.shots.add'))}<input type="file" accept="image/*" multiple hidden data-rep-file></label>`
      : `<span class="hint">${esc(t('rep.shots.max'))}</span>`;
    return `<div class="rep-shots">${tiles}${add}</div>
      <p class="hint">${esc(t('rep.shots.addHint'))}${isPhone() ? '' : ` ${esc(t('rep.shots.paste'))}`}</p>
      <p class="na-note warn">${esc(t('rep.shots.warn'))}</p>`;
  }
  function foldHtml() {
    return `<details class="na-fold rep-fold"><summary>${esc(t('rep.fold'))}</summary><div class="in">
        <p>${esc(t('rep.fold.lead'))}</p>
        <ul><li>${esc(t('rep.fold.screen'))}</li><li>${esc(t('rep.fold.device'))}</li><li>${esc(t('rep.fold.actions'))}</li><li>${esc(t('rep.fold.errors'))}</li></ul>
        <p class="na-note">${esc(t('rep.fold.never'))}</p>
        <p class="hint">${esc(t('rep.fold.keep', { days: num(KEEP_DAYS) }))}</p></div></details>`;
  }
  function counter() {
    return `<span class="rep-count" dir="ltr"><bdi>${esc(num(F.text.length))}</bdi> / <bdi>${esc(num(MAX_TEXT))}</bdi></span>`;
  }
  function formBody() {
    return `${F.restored ? `<div class="na-note ok rep-restored" role="status"><span>${esc(t('rep.draft'))}</span> <button type="button" class="link-btn" data-rep-clear>${esc(t('rep.draft.clear'))}</button></div>` : ''}
      <fieldset class="rep-group"><legend>${esc(t('rep.kind'))}</legend>${KINDS.map((k) => radio('rep-kind', k, t(KIND_WORD[k]), F.kind === k)).join('')}</fieldset>
      <fieldset class="rep-group"><legend>${esc(t('rep.stop'))}</legend>${radio('rep-stop', 'yes', t('rep.stop.yes'), F.stop === true)}${radio('rep-stop', 'no', t('rep.stop.no'), F.stop === false)}
        ${F.stop === true ? `<p class="na-note warn" data-rep-stopnote>${esc(t('rep.stop.yesNote'))}</p>` : ''}</fieldset>
      <label class="rep-what"><span>${esc(t('rep.what'))}</span>
        <textarea rows="4" dir="auto" maxlength="${MAX_TEXT}" data-rep-text>${esc(F.text)}</textarea></label>
      <p class="hint rep-hintline"><span data-rep-hint>${F.kind ? esc(t(HINT[F.kind])) : ''}</span>${counter()}</p>
      <div class="rep-group"><b>${esc(t('rep.shots'))}</b>${shotsHtml()}</div>
      ${foldHtml()}`;
  }
  function footHtml() {
    const need = missing();
    const label = F.sending ? (F.sentNo && F.pics.length ? t('rep.sending.pic', { n: num(Math.min(F.upNext + 1, F.pics.length)), total: num(F.pics.length) }) : t('rep.sending')) : t('rep.send');
    return `${F.note ? `<p class="na-note ${F.noteTone || 'bad'}" role="alert" data-rep-note>${F.note}</p>` : need && !F.sending ? `<p class="hint rep-need" data-rep-need>${esc(t(need))}</p>` : ''}
      <button type="button" class="btn btn-primary" data-rep-send${need || F.sending ? ' disabled' : ''}${F.sending ? ' aria-busy="true"' : ''}>${esc(F.note && !F.sending ? t('rep.fail.retry') : label)}</button>`;
  }
  function sentHtml(r) {
    return `<div class="rep-sent" role="status"><h3>${esc(t('rep.sent.title', { no: num(r.no) }))}</h3>
      <p>${esc(t('rep.sent.next'))}</p>${r.whatsapp ? `<p class="na-note warn">${esc(t('rep.sent.stop'))}</p>` : ''}</div>`;
  }
  function drawForm({ keepFocus = true } = {}) {
    if (!dlg) return;
    const a = document.activeElement;
    const focusKey = keepFocus && a && dlg.contains(a) ? (a.matches('[data-rep-text]') ? '[data-rep-text]' : a.name ? `input[name="${a.name}"][value="${a.value}"]` : '') : '';
    const sel = a && a.matches && a.matches('[data-rep-text]') ? [a.selectionStart, a.selectionEnd] : null;
    const body = dlg.querySelector('.fin-sheet-body');
    const y = body ? body.scrollTop : 0;
    dlg.innerHTML = `<header class="fin-sheet-head"><div class="fin-sheet-h"><h2 id="rep-h">${esc(t('rep.title'))}</h2></div>
        <button type="button" class="btn btn-sm fin-x" data-rep-close aria-label="${esc(t('rep.close'))}" title="${esc(t('rep.close'))}">${X}</button>${F.done ? '' : fromLine()}</header>
      <div class="fin-sheet-body na-form rep-form">${F.done ? sentHtml(F.done) : formBody()}</div>
      <div class="fin-sheet-acts">${F.done ? `<button type="button" class="btn" data-rep-mine>${esc(t('rep.sent.open'))}</button><button type="button" class="btn btn-primary" data-rep-close>${esc(t('rep.sent.done'))}</button>` : footHtml()}</div>`;
    const nb = dlg.querySelector('.fin-sheet-body');
    if (nb) nb.scrollTop = y;
    if (focusKey) {
      const f = dlg.querySelector(focusKey);
      if (f) { f.focus({ preventScroll: true }); if (sel && f.setSelectionRange) f.setSelectionRange(sel[0], sel[1]); }
    }
  }
  /** Only the footer and the counter (typing: the box keeps its cursor). */
  function drawFoot() {
    if (!dlg || F.done) return;
    const acts = dlg.querySelector('.fin-sheet-acts');
    if (acts) acts.innerHTML = footHtml();
    const c = dlg.querySelector('.rep-count');
    if (c) c.outerHTML = counter();
  }
  /** Open the form: on the screen as it is now (its name and the open order's number), the draft put back. */
  function open({ follow = null } = {}) {
    if (!ctx) return;
    if (dlg) { dlg.querySelector('[data-rep-close]').focus(); return; }
    if (!F.sending && !F.sentNo) {
      if (!hasDraft()) {
        const d = loadDraft();
        if (d && (d.kind || d.stop != null || String(d.text || '').trim())) Object.assign(F, { kind: KINDS.includes(d.kind) ? d.kind : '', stop: typeof d.stop === 'boolean' ? d.stop : null, text: String(d.text || '').slice(0, MAX_TEXT), follow: d.follow || null, restored: true });
      } else F.restored = true;
    }
    if (follow) {
      F.follow = follow;
      const line = t('rep.follow', { no: num(follow) });
      if (!F.text.startsWith(line)) F.text = `${line} ${F.text}`.trim().slice(0, MAX_TEXT);
    }
    F.from = ctx.screen ? ctx.screen() : null;
    F.ref = ctx.ref ? ctx.ref() || '' : '';
    F.done = null;
    dlg = document.createElement('dialog');
    dlg.className = 'fin-dlg fin-sheet rep-dlg';
    dlg.setAttribute('aria-labelledby', 'rep-h');
    document.body.appendChild(dlg);
    drawForm({ keepFocus: false });
    dlg.addEventListener('click', onClick);
    dlg.addEventListener('change', onChange);
    dlg.addEventListener('input', onInput);
    dlg.addEventListener('paste', onPaste);
    dlg.addEventListener('dragover', (e) => { if ([...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
    dlg.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); addPics([...e.dataTransfer.files]); } });
    // (Escape and the phone's Back close it; the draft stays. A tap outside never closes it: rule 15.)
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    dlg.showModal();
    dlgBack = P().backStep ? P().backStep(() => close(true)) : null;
    const first = dlg.querySelector('input[name="rep-kind"]:checked') || dlg.querySelector('input[name="rep-kind"]') || dlg.querySelector('[data-rep-close]');
    if (first) first.focus({ preventScroll: true });
  }
  function close(byBack) {
    if (!dlg) return;
    saveDraft();
    const d = dlg;
    dlg = null;
    d.close();
    d.remove();
    if (F.done) clearDraft();
    F.done = null;
    F.restored = false;
    const back = dlgBack;
    dlgBack = null;
    if (back && byBack !== true) back();
  }
  async function addPics(files) {
    F.note = '';
    for (const f of files) {
      if (F.pics.length >= MAX_PICS) { F.note = esc(t('rep.no.pics')); F.noteTone = 'bad'; break; }
      const n = F.pics.length + 1;
      if (!/^image\//.test(f.type || '')) { F.note = esc(t('rep.no.type', { n: num(n) })); F.noteTone = 'bad'; continue; }
      if (f.size > MAX_MB * 2 ** 20) { F.note = esc(t('rep.no.big', { n: num(n), mb: num(MAX_MB) })); F.noteTone = 'bad'; continue; }
      F.pics.push(f);
    }
    drawForm();
  }
  function onPaste(e) {
    const items = [...((e.clipboardData && e.clipboardData.items) || [])].filter((x) => x.kind === 'file' && /^image\//.test(x.type));
    if (!items.length) return;
    e.preventDefault();
    addPics(items.map((x) => x.getAsFile()).filter(Boolean));
  }
  function onChange(e) {
    const el = e.target;
    if (el.name === 'rep-kind') { F.kind = el.value; drawForm(); saveDraft(); }
    else if (el.name === 'rep-stop') { F.stop = el.value === 'yes'; drawForm(); saveDraft(); }
    else if (el.matches('[data-rep-file]')) { addPics([...(el.files || [])]); el.value = ''; }
  }
  function onInput(e) {
    if (!e.target.matches('[data-rep-text]')) return;
    F.text = e.target.value.slice(0, MAX_TEXT);
    if (F.note && F.noteTone !== 'bad-keep') F.note = F.note && F.sentNo ? F.note : '';
    drawFoot();
    saveDraft();
  }
  function onClick(e) {
    const b = e.target.closest('button, [data-rep-close]');
    if (!b) return;
    if (b.matches('[data-rep-close]')) close();
    else if (b.matches('[data-rep-clear]')) { clearDraft(); drawForm({ keepFocus: false }); }
    else if (b.matches('[data-rep-shot-x]')) { F.pics.splice(Number(b.dataset.repShotX), 1); F.note = ''; drawForm(); }
    else if (b.matches('[data-rep-shot-open]')) ctx.zoom(F.pics.map(urlOf), Number(b.dataset.repShotOpen), t('rep.shots'));
    else if (b.matches('[data-rep-send]')) send();
    else if (b.matches('[data-rep-mine]')) { close(); ctx.go('myreports'); }
  }
  /** The refusal or failure in the form's footer (rule 18, 19): the text stays. */
  function failNote(err, picN) {
    const st = err && err.status;
    const code = err && err.code;
    if (picN && (code === 'reportBig' || code === 'reportType')) return esc(err.message || t('rep.fail.pic', { n: num(picN) }));
    if (!st || (err && err.network)) return `<b>${esc(t('rep.fail.title'))}</b> ${esc(t('rep.fail.net'))}${picN ? ` ${esc(t('rep.fail.pic', { n: num(picN) }))}` : ''}`;
    if (st === 401) return esc(t('rep.no.session'));
    if (st === 403) return esc(t('rep.no.right'));
    if (st === 429) return esc(t('rep.no.many'));
    if (st >= 500) return `<b>${esc(t('rep.fail.title'))}</b> ${esc(t('rep.fail.server'))}${picN ? ` ${esc(t('rep.fail.pic', { n: num(picN) }))}` : ''}`;
    return esc((err && err.message) || t('rep.fail.server'));
  }
  async function send() {
    if (F.sending || missing()) return;
    F.sending = true;
    F.note = '';
    drawForm();
    try {
      if (!F.sentNo) {
        const r = await post('/api/admin/reports', { kind: F.kind, stop: F.stop, text: F.text, follow: F.follow, pics: F.pics.length, screen: F.from, ref: F.ref, lang: P().lang, device: isPhone() ? 'phone' : 'computer', errors: buffer.slice() });
        F.sentNo = r.no;
        F.whatsapp = Boolean(r.whatsapp);
        F.upNext = 0;
      }
      for (; F.upNext < F.pics.length; F.upNext++) {
        drawFoot();
        try {
          await ctx.put(`/api/admin/reports/${F.sentNo}/pics/${F.upNext + 1}`, F.pics[F.upNext]);
        } catch (err) {
          F.sending = false;
          F.note = failNote(err, F.upNext + 1);
          drawForm();
          return;
        }
      }
      F.sending = false;
      F.done = { no: F.sentNo, whatsapp: F.whatsapp };
      const draft = draftKey();
      try { localStorage.removeItem(draft); } catch (e) { /* nothing kept */ }
      Object.assign(F, { kind: '', stop: null, text: '', follow: null, pics: [], restored: false, sentNo: null, upNext: 0, note: '' });
      drawForm({ keepFocus: false });
      const done = dlg && dlg.querySelector('.fin-sheet-acts .btn-primary');
      if (done) done.focus({ preventScroll: true });
      count().catch(() => {});
      if (S.mine) showMine({ auto: true }).catch(() => {});
    } catch (err) {
      F.sending = false;
      F.note = failNote(err);
      saveDraft();
      drawForm();
    }
  }

  // ==================== «بلاغاتي» and «بلاغات الفريق» ====================
  const kindTag = (r) => `<span class="na-tag">${esc(t(KIND_WORD[r.kind] || 'rep.kind.broken'))}</span>`;
  const statusTag = (r) => `<span class="na-tag ${ST_TONE[r.status] || ''}">${esc(t(ST_WORD[r.status] || 'rep.st.received'))}</span>`;
  const stopTag = (r) => (r.stop ? `<span class="na-tag red">${esc(t('rep.stop.tag'))}</span>` : '');
  const whoOf = (r) => (r.emergency ? t('rep.emergency') : r.who || '');
  const rolesOf = (r) => (r.roles || []).map((x) => t(`sh.role.${x}`)).join(P().lang === 'ar' ? '، ' : ', ');
  const when = (iso) => (iso ? P().date(iso) : '');
  const repNo = (r) => t('rep.no', { no: num(r.no) });

  function rowHtml(r, { team = false } = {}) {
    return `<button type="button" class="na-row rep-row${S.open === r.no ? ' on' : ''}" data-rep-row="${r.no}">
        <span class="rep-row-main"><b>${esc(repNo(r))}</b> ${kindTag(r)} ${statusTag(r)} ${stopTag(r)}${r.news && !team ? ` <span class="na-badge rep-new">${esc(t('rep.new'))}</span>` : ''}
          <small dir="auto">${esc(r.first)}</small>
          <small>${team ? `<bdi>${esc(whoOf(r))}</bdi>${r.emergency || !rolesOf(r) ? '' : ` (${esc(rolesOf(r))})`}${P().lang === 'ar' ? '، ' : ', '}` : ''}${esc(t('rep.sentOn', { when: when(r.at) }))}</small></span>
      </button>`;
  }
  function chipsHtml(list, ids, chosen, attr, countOf, wordOf) {
    return `<div class="na-chips rep-chips" role="group" aria-label="${esc(t('rep.chips'))}">${ids.map((id) => `<button type="button" class="na-chip${chosen === id ? ' on' : ''}" aria-pressed="${chosen === id}" ${attr}="${id}">${esc(t(wordOf(id)))} <span class="rep-chip-n">${esc(num(countOf(id)))}</span></button>`).join('')}</div>`;
  }
  // «بلاغاتي»
  const MINE_CHIPS = ['all', 'open', 'answered', 'fixed'];
  const mineHas = (r, c) => (c === 'all' ? true : c === 'open' ? OPEN.has(r.status) : r.status === c);
  async function showMine({ auto = false } = {}) {
    const box = $('tab-myreports');
    if (!box || !ctx) return;
    if (!S.mine && !auto) box.innerHTML = `<p class="na-loading">${esc(t('rep.loading'))}</p>`;
    try {
      const d = await ctx.api('/api/admin/reports/mine');
      S.mine = d.reports || [];
      S.mineErr = false;
      setNews(d.news || 0);
    } catch (e) {
      S.mineErr = true;
    }
    drawMine();
  }
  function drawMine() {
    const box = $('tab-myreports');
    if (!box) return;
    if (S.mineErr && !S.mine) { box.innerHTML = `<p class="na-note bad" role="alert">${esc(t('rep.error'))}</p>`; return; }
    const list = S.mine || [];
    if (!list.length) {
      box.innerHTML = `<div class="rep-screen"><p class="muted">${esc(t('rep.mine.help'))}</p><div class="na-empty"><b>${esc(t('rep.mine.empty'))}</b><p>${esc(t('rep.mine.emptyText'))}</p><button type="button" class="btn btn-primary" data-rep-open-form>${esc(t('rep.mine.start'))}</button></div></div>`;
      return;
    }
    const shown = list.filter((r) => mineHas(r, S.chipMine));
    box.innerHTML = `<div class="rep-screen"><p class="muted">${esc(t('rep.mine.help'))}</p>
      ${chipsHtml(list, MINE_CHIPS, S.chipMine, 'data-rep-chip', (c) => list.filter((r) => mineHas(r, c)).length, (c) => `rep.chip.${c}`)}
      <div class="na-list rep-list">${shown.map((r) => rowHtml(r)).join('')}</div></div>`;
  }
  // «بلاغات الفريق» (Management)
  const ALL_CHIPS = ['all', 'received', 'looking', 'answered', 'fixed', 'stop'];
  const allHas = (r, c) => (c === 'all' ? true : c === 'stop' ? r.stop : r.status === c);
  const personKey = (r) => `${r.emergency ? 'e' : 'u'}:${r.whoId}`;
  async function showAll({ auto = false } = {}) {
    const box = $('tab-reportsall');
    if (!box || !ctx) return;
    if (!S.all && !auto) box.innerHTML = `<p class="na-loading">${esc(t('rep.loading'))}</p>`;
    try {
      S.all = await ctx.api('/api/admin/reports');
      S.allErr = false;
      setTeamCount(S.all.open || 0);
    } catch (e) {
      S.allErr = true;
    }
    drawAll();
  }
  function drawAll() {
    const box = $('tab-reportsall');
    if (!box) return;
    if (S.allErr && !S.all) { box.innerHTML = `<p class="na-note bad" role="alert">${esc(t('rep.error'))}</p>`; return; }
    const d = S.all || { reports: [], people: [] };
    const list = d.reports || [];
    if (!list.length) { box.innerHTML = `<div class="rep-screen"><p class="muted">${esc(t('rpl.help'))}</p><div class="na-empty"><b>${esc(t('rpl.empty'))}</b></div></div>`; return; }
    const a = document.activeElement;
    const focusSel = a && box.contains(a) && a.matches('select') ? `[${a.getAttributeNames().find((x) => x.startsWith('data-rpl'))}]` : '';
    const base = list.filter((r) => (!S.kindF || r.kind === S.kindF) && (!S.personF || personKey(r) === S.personF));
    const shown = base.filter((r) => allHas(r, S.chipAll));
    const word = (c) => (c === 'stop' ? 'rpl.chip.stop' : c === 'all' ? 'rep.chip.all' : ST_WORD[c]);
    const people = (d.people || []).map((p) => `<option value="${esc(p.id)}"${S.personF === p.id ? ' selected' : ''}>${esc(p.emergency ? t('rep.emergency') : p.who || '')}</option>`).join('');
    box.innerHTML = `<div class="rep-screen"><p class="muted">${esc(t('rpl.help'))}</p>
      ${chipsHtml(base, ALL_CHIPS, S.chipAll, 'data-rpl-chip', (c) => base.filter((r) => allHas(r, c)).length, word)}
      <div class="rep-filters">
        <label><span>${esc(t('rpl.kind'))}</span><select data-rpl-kind><option value="">${esc(t('rpl.kind.all'))}</option>${KINDS.map((k) => `<option value="${k}"${S.kindF === k ? ' selected' : ''}>${esc(t(KIND_WORD[k]))}</option>`).join('')}</select></label>
        <label><span>${esc(t('rpl.person'))}</span><select data-rpl-person><option value="">${esc(t('rpl.person.all'))}</option>${people}</select></label>
      </div>
      ${shown.length ? `<div class="na-list rep-list">${shown.map((r) => rowHtml(r, { team: true })).join('')}</div>` : `<div class="na-empty"><b>${esc(t('rpl.none'))}</b><button type="button" class="btn" data-rpl-clear>${esc(t('rpl.clear'))}</button></div>`}</div>`;
    if (focusSel) { const f = box.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  }

  // ==================== A report opened (the dashboard's side panel) ====================
  const panelEl = () => $('rep-panel');
  function ensurePanel() {
    let el = panelEl();
    if (el) return el;
    const sc = document.createElement('div');
    sc.id = 'rep-panel-scrim';
    sc.className = 'na-scrim na-panel-scrim';
    sc.addEventListener('click', () => closeCard());
    el = document.createElement('aside');
    el.id = 'rep-panel';
    el.className = 'na-panel rep-panel';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'rep-card-h');
    el.addEventListener('click', onPanelClick);
    document.body.append(sc, el);
    document.body.classList.add('na-panel-open');
    return el;
  }
  let cardBack = null;
  function closeCard(byBack) {
    const el = panelEl();
    if (el) el.remove();
    const sc = $('rep-panel-scrim');
    if (sc) sc.remove();
    if (!$('na-panel')) document.body.classList.remove('na-panel-open');
    S.open = null;
    S.card = null;
    const back = cardBack;
    cardBack = null;
    if (back && byBack !== true) back();
    if (S.openFull) drawAll(); else drawMine();
  }
  const picSrc = new Map();
  async function loadPics(el, r) {
    for (const p of r.pics || []) {
      const url = `/api/admin/reports/pics/${r.no}/${p.n}`;
      if (!picSrc.has(url)) {
        try { picSrc.set(url, await ctx.blob(url)); } catch (e) { continue; }
      }
      const img = el.querySelector(`img[data-rep-pic="${p.n}"]`);
      if (img && img.getAttribute('src') !== picSrc.get(url)) img.src = picSrc.get(url);
    }
  }
  function answersHtml(r) {
    if (!r.answers.length) return `<p class="muted">${esc(t('rep.noAnswer'))}</p>`;
    return `<div class="na-msgs">${r.answers.map((a) => `<div class="na-msg team"><div class="na-msg-who"><b>${esc(t('rep.team'))}</b> <small>${esc(when(a.at))}</small></div><div dir="auto">${esc(a.text)}</div></div>`).join('')}</div>`;
  }
  function picsHtml(r) {
    if (r.purged) return `<p class="muted">${esc(t('rep.gone', { days: num(r.keepDays || KEEP_DAYS) }))}</p>`;
    if (!r.pics.length) return '';
    return `<div class="rep-shots">${r.pics.map((p) => `<button type="button" class="rep-shot rep-shot-btn" data-rep-zoom="${p.n}" aria-label="${esc(t('rep.shots.open', { n: num(p.n) }))}"><img alt="" data-rep-pic="${p.n}"></button>`).join('')}</div>`;
  }
  function keepLine(r) {
    if (r.deleteOn) return `<p class="hint">${esc(t('rpl.deleteOn', { when: P().day ? P().day(String(r.deleteOn).slice(0, 10)) : when(r.deleteOn) }))}</p>`;
    return `<p class="hint">${esc(t('rep.fold.keep', { days: num(r.keepDays || KEEP_DAYS) }))}</p>`;
  }
  function cardHtml(r, full) {
    const status = r.status === 'fixed' && r.live ? `<p class="na-note ok">${esc(t('rep.st.fixedLive'))}</p>` : '';
    const head = `<header class="na-panel-head rep-card-head"><div class="na-job-h"><h2 id="rep-card-h">${esc(repNo(r))}</h2> ${kindTag(r)} ${statusTag(r)} ${stopTag(r)}</div>
        <button type="button" class="btn btn-sm na-x" data-rep-card-x aria-label="${esc(t('rep.close'))}">✕</button>
        <div class="na-job-sub"><span>${full ? `<bdi>${esc(whoOf(r))}</bdi>${r.emergency || !rolesOf(r) ? '' : ` (${esc(rolesOf(r))})`}${P().lang === 'ar' ? '، ' : ', '}` : ''}${esc(t('rep.sentOn', { when: when(r.at) }))}</span></div></header>`;
    const wrote = `<section class="na-card"><h3>${esc(t(full ? 'rpl.wrote' : 'rep.mine.yours'))}</h3><p class="rep-text" dir="auto">${esc(r.text)}</p>${picsHtml(r)}</section>`;
    const auto = full ? `<section class="na-card"><h3>${esc(t('rpl.auto'))}</h3><dl class="spec rep-spec">
        <dt>${esc(t('rpl.screen'))}</dt><dd>${esc(r.screen ? (P().lang === 'en' ? r.screen.name && r.screen.name.en : r.screen.name && r.screen.name.ar) || r.screen.key : '—')}</dd>
        <dt>${esc(t('rpl.order'))}</dt><dd><bdi>${esc(r.ref || '—')}</bdi></dd>
        <dt>${esc(t('rpl.device'))}</dt><dd><span class="na-sku">${esc([r.device, r.browser, r.lang].filter(Boolean).join(' · '))}</span></dd>
        <dt>${esc(t('rpl.site'))}</dt><dd><span class="na-sku">${esc(r.version || '—')}</span></dd></dl>
        <details class="na-fold"><summary>${esc(t('rpl.actions'))} (${esc(num((r.actions || []).length))})</summary><div class="in"><ol class="rep-actions">${(r.actions || []).map((a) => `<li>${esc(P().tr(a.label) || '')}${a.refused ? ` <span class="na-tag red">${esc(P().tr(a.refused))}</span>` : ''} <small class="muted">${esc(when(a.at))}</small></li>`).join('')}</ol></div></details>
        <details class="na-fold"><summary>${esc(t('rpl.errors'))} (${esc(num((r.errors || []).length))})</summary><div class="in">${(r.errors || []).length ? `<ul class="rep-errors">${r.errors.map((x) => `<li><code dir="ltr">${esc(x.text)}</code></li>`).join('')}</ul>` : `<p class="muted">${esc(t('rpl.errors.none'))}</p>`}</div></details>
      </section>` : '';
    const answers = `<section class="na-card"><h3>${esc(t('rep.answers'))}</h3>${status}${answersHtml(r)}</section>`;
    const again = !full && (r.status === 'answered' || r.status === 'fixed') ? `<button type="button" class="btn" data-rep-again="${r.no}">${esc(t('rep.again'))}</button>` : '';
    const foot = full ? `<p class="na-note">${esc(t('rpl.readOnly'))}</p>` : '';
    return `${head}<div class="na-panel-body rep-card">${wrote}${auto}${answers}${keepLine(r)}${again}${foot}</div>`;
  }
  async function openCard(no, full) {
    S.open = Number(no);
    S.openFull = Boolean(full);
    const el = ensurePanel();
    if (!cardBack && P().backStep) cardBack = P().backStep(() => closeCard(true));
    el.innerHTML = `<p class="na-loading">${esc(t('rep.loading'))}</p>`;
    try {
      const d = await ctx.api(full ? `/api/admin/reports/all/${S.open}` : `/api/admin/reports/mine/${S.open}`);
      S.card = d.report;
      el.innerHTML = cardHtml(d.report, full);
      loadPics(el, d.report);
      const x = el.querySelector('[data-rep-card-x]');
      if (x) x.focus({ preventScroll: true });
      // Opening it clears its «جديد» and takes one off the count (rule 26): only the person's own.
      if (!full && d.report.news) {
        await post(`/api/admin/reports/mine/${S.open}/seen`, {}).catch(() => {});
        const row = (S.mine || []).find((r) => r.no === S.open);
        if (row) row.news = false;
        setNews(Math.max(0, S.news - 1));
      }
    } catch (e) {
      el.innerHTML = `<header class="na-panel-head"><div class="na-job-h"><h2 id="rep-card-h">${esc(t('rep.no', { no: num(no) }))}</h2></div><button type="button" class="btn btn-sm na-x" data-rep-card-x aria-label="${esc(t('rep.close'))}">✕</button></header><div class="na-panel-body"><p class="na-note bad" role="alert">${esc(t('rep.error'))}</p></div>`;
    }
    if (full) drawAll(); else drawMine();
  }
  function onPanelClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('[data-rep-card-x]')) closeCard();
    else if (b.matches('[data-rep-zoom]') && S.card) {
      const urls = S.card.pics.map((p) => picSrc.get(`/api/admin/reports/pics/${S.card.no}/${p.n}`)).filter(Boolean);
      ctx.zoom(urls, Math.max(0, S.card.pics.findIndex((p) => p.n === Number(b.dataset.repZoom))), repNo(S.card));
    } else if (b.matches('[data-rep-again]')) { const no = Number(b.dataset.repAgain); closeCard(); open({ follow: no }); }
  }
  function onScreenClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('[data-rep-row]')) openCard(b.dataset.repRow, b.closest('#tab-reportsall') != null);
    else if (b.matches('[data-rep-chip]')) { S.chipMine = b.dataset.repChip; drawMine(); }
    else if (b.matches('[data-rpl-chip]')) { S.chipAll = b.dataset.rplChip; drawAll(); }
    else if (b.matches('[data-rpl-clear]')) { Object.assign(S, { chipAll: 'all', kindF: '', personF: '' }); drawAll(); }
    else if (b.matches('[data-rep-open-form]')) open();
  }
  function onScreenChange(e) {
    if (e.target.matches('[data-rpl-kind]')) { S.kindF = e.target.value; drawAll(); }
    else if (e.target.matches('[data-rpl-person]')) { S.personF = e.target.value; drawAll(); }
  }

  // ==================== The count (rule 4): the top-bar button, «المزيد», «بلاغاتي» ====================
  function setNews(n) {
    S.news = n;
    for (const id of ['rep-count', 'rep-top-count']) {
      const el = $(id);
      if (!el) continue;
      el.hidden = !(n > 0);
      el.textContent = n > 0 ? num(n) : '';
    }
    const top = $('rep-top');
    if (top) top.setAttribute('aria-label', n > 0 ? `${t('sh.report')}${P().lang === 'ar' ? '، ' : ', '}${P().plural('rep.changed', n)}` : t('sh.report'));
  }
  function setTeamCount(n) {
    const el = $('rpl-count');
    if (!el) return;
    el.hidden = !(n > 0);
    el.textContent = n > 0 ? num(n) : '';
  }
  async function count() {
    if (!ctx) return;
    const d = await ctx.api('/api/admin/reports/mine');
    S.mine = d.reports || [];
    setNews(d.news || 0);
    const a = ctx.access();
    if (a && a.owner) {
      try { S.all = await ctx.api('/api/admin/reports'); setTeamCount(S.all.open || 0); } catch (e) { /* the next refresh */ }
    }
  }

  function init(c) {
    ctx = c;
    for (const id of ['tab-myreports', 'tab-reportsall']) {
      const box = $(id);
      if (!box) continue;
      box.addEventListener('click', onScreenClick);
      box.addEventListener('change', onScreenChange);
    }
    document.addEventListener('click', (e) => { if (e.target.closest('[data-report-open]')) { e.preventDefault(); open(); } });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !panelEl() || dlg || document.querySelector('.na-zoom')) return;
      closeCard();
    });
  }
  function onLang() {
    if (dlg) drawForm();
    setNews(S.news);
    if (S.mine && $('tab-myreports') && !$('tab-myreports').hidden) drawMine();
    if (S.all && $('tab-reportsall') && !$('tab-reportsall').hidden) drawAll();
    if (panelEl() && S.card) { panelEl().innerHTML = cardHtml(S.card, S.openFull); loadPics(panelEl(), S.card); }
  }
  function reset() {
    if (dlg) close();
    if (panelEl()) closeCard();
    Object.assign(S, { mine: null, all: null, news: 0, open: null, card: null, chipMine: 'all', chipAll: 'all', kindF: '', personF: '' });
    Object.assign(F, { kind: '', stop: null, text: '', follow: null, pics: [], restored: false, sending: false, sentNo: null, upNext: 0, note: '', done: null });
    setNews(0);
    setTeamCount(0);
    picSrc.forEach((u) => URL.revokeObjectURL(u));
    picSrc.clear();
  }

  return { init, open, showMine, showAll, count, onLang, reset, buffer, pattern, _state: S, _form: F };
})();
