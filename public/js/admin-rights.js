/*
 * Admin → Rights requests (Management and Operations: the "rights" permission): people who say a design uses their
 * work, sent from the /rights page (POST /api/takedown). GET /api/admin/takedowns lists them newest first with the
 * number still open; PATCH /api/admin/takedowns/:id { status: 'new'|'done', note } marks one handled (or open again)
 * with the team's note.
 * The approved redesign (QA #67 stage 5: docs/uiux/admin-redesign-2026-11-29, money/README.md, section 4):
 *   - one line that says what the screen is for, then the chips «مفتوحة / خلصت / الكل»;
 *   - a card per request: what they wrote first, then the rights holder, the link and the contact, with «إيميل»,
 *     «اتصال» and «واتساب» as links, and for whoever may open Ready designs «افتح التصميم في «تصميمات جاهزة»»;
 *   - one line for the team's note (saved when the box is left, or with the main button) and the main button
 *     «علّم إنه خلص», which answers with «تراجع»;
 *   - Operations cannot open Ready designs: no button, and a line that says Management pauses the design.
 * admin.js calls AdminRights.init({ api, library, goToDesign }) once, show() when the tab opens (/admin#rights, the
 * link in Management's WhatsApp alert), count() on the dashboard's refresh for the menu's badge, onLang() on a
 * language switch and reset() on signing out. Everything it shows lives in #tab-rights; everything the visitor typed
 * is escaped and shown as text (links only for an http(s) link, an email or a phone number, built here).
 */
window.AdminRights = (() => {
  const { t, esc } = POD;
  const $ = (id) => document.getElementById(id);
  let api = null;
  let goToDesign = null;
  // (Can this person open Ready designs? Operations can't: the page then doesn't ask for them, and says who pauses.)
  let library = () => true;
  let data = null; // { takedowns, open }
  let error = '';
  let drawnSig = '';
  let view = 'open'; // the chip: open | done | all
  const notes = {}; // id -> note being typed (kept through a redraw)
  const msgs = {}; // id -> { text, ok }
  const busy = new Set();
  const savingNote = new Set(); // a note on its way to the server (Enter, then leaving the box: one save)
  // Ready designs by id (for "Open the design in Ready designs"), read when a request links to one.
  let designs = null;
  let designsAt = 0;

  const box = () => $('tab-rights');
  const isOpen = (r) => r.status !== 'done';
  const VIEWS = ['open', 'done', 'all'];
  const inView = (r) => view === 'all' || (view === 'open') === isOpen(r);

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
    phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
  };

  // ---------- What the visitor typed, made useful ----------
  /** Any digits as 0-9, without the spaces, dashes and marks phones add. */
  const digitsOf = (s) => POD.latinDigits(s).replace(/[\s\-().\u200b-\u200f\u202a-\u202e\u2060-\u2069\u00a0]/g, '');
  /**
   * A phone number in the contact text: { tel, wa } (wa '' for a landline). Egyptian mobiles in any form
   * (010…, +20 10…, ٠١٠…), Egyptian landlines (02…), numbers with a country code (+971…, 00966…).
   */
  function phoneOf(text) {
    const d = digitsOf(text);
    let m = /^(?:\+|00)?(?:20)?0?(1[0125]\d{8})$/.exec(d);
    if (m) return { tel: '+20' + m[1], wa: '20' + m[1], shown: '0' + m[1] };
    m = /^(?:\+|00)([1-9]\d{7,14})$/.exec(d);
    if (m && !m[1].startsWith('20')) return { tel: '+' + m[1], wa: m[1], shown: '+' + m[1] };
    m = /^(?:(?:\+|00)20|0)([2-9]\d{7,8})$/.exec(d);
    if (m) return { tel: '+20' + m[1], wa: '', shown: '0' + m[1] };
    return null;
  }
  const EMAIL_RE = /[^\s@,;:<>()"'،؛]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}/g;
  /** The emails and phone numbers in "mona@x.com / 0100 123 4567". */
  function contactsOf(text) {
    const s = String(text || '');
    const emails = [...new Set(s.match(EMAIL_RE) || [])];
    const rest = s.replace(EMAIL_RE, ' ');
    const phones = [];
    for (const part of POD.latinDigits(rest).match(/[+]?\d[\d\s\-().\u200e\u200f]{6,}\d/g) || []) {
      const p = phoneOf(part);
      if (p && !phones.some((x) => x.tel === p.tel)) phones.push(p);
    }
    return { emails, phones };
  }
  /** An http(s) address (a bare "ebda3.me/design?id=…" too), or null for anything else (an order number…). */
  function urlOf(text) {
    const s = String(text || '').trim();
    if (!s || /\s/.test(s)) return null;
    const withScheme = /^https?:\/\//i.test(s) ? s : /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#]\S*)?$/i.test(s) ? 'https://' + s : '';
    if (!withScheme) return null;
    try {
      const u = new URL(withScheme);
      return /^https?:$/.test(u.protocol) ? u : null;
    } catch (e) {
      return null;
    }
  }
  /** The link points at a ready design's page (/design?id=…). */
  const isDesignLink = (u) => Boolean(u && /^\/design(?:\.html)?\/?$/.test(u.pathname) && u.searchParams.get('id'));
  /** A ready design of the site the link points at, when it is one. */
  function designOf(u) {
    if (!designs || !isDesignLink(u)) return null;
    return designs.get(u.searchParams.get('id') || '') || null;
  }
  const needDesigns = () => (data ? data.takedowns : []).some((r) => isDesignLink(urlOf(r.link)));
  async function loadDesigns() {
    if (!library() || !needDesigns() || (designs && Date.now() - designsAt < 5 * 60e3)) return;
    try {
      const lib = await api('/api/admin/library');
      designs = new Map((lib.designs || []).map((d) => [d.id, { id: d.id, name: d.name, deleted: Boolean(d.deleted) }]));
      designsAt = Date.now();
    } catch (e) {
      if (e.status === 401) throw e;
    }
  }

  // ---------- Drawing ----------
  const shortLink = (s) => (s.length > 80 ? s.slice(0, 77) + '…' : s);
  /** A day in Cairo time, as people say it: «٢٩ نوفمبر» / "29 November". */
  const shortDay = (iso) => new Date(iso).toLocaleDateString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
  /**
   * An email or a phone number as typed (the form's box is left to right): left to right on both pages, each
   * word isolated so "٠١٠ ١٢٣٤ ٥٦٧٨" keeps its order (Arabic-Indic digit groups otherwise swap places).
   * With Arabic words in it, its own direction.
   */
  function ltrText(s) {
    const str = String(s || '');
    if (/[\u0600-\u065F\u066E-\u06EF\u06FA-\u06FF]/.test(str)) return `<bdi dir="auto" class="tk-text">${esc(str)}</bdi>`;
    return `<bdi dir="ltr" class="tk-text">${str.split(/(\s+)/).map((x, i) => (i % 2 ? esc(x) : x ? `<bdi>${esc(x)}</bdi>` : '')).join('')}</bdi>`;
  }
  /** «إيميل», «اتصال», «واتساب»: real links built here from what was found in the contact line (never the typed text as a link). */
  function contactActs(r) {
    const { emails, phones } = contactsOf(r.contact);
    // (Two emails or two numbers: each button says which one it is.)
    const which = (list, shown) => (list.length > 1 ? ` <bdi dir="ltr">${esc(shown)}</bdi>` : '');
    return [
      ...emails.map((e) => `<a class="btn btn-sm" href="mailto:${esc(encodeURIComponent(e).replace(/%40/g, '@'))}" title="${esc(e)}">${ICON.mail}<span>${esc(t('tk.email'))}${which(emails, e)}</span></a>`),
      ...phones.flatMap((p) => [
        `<a class="btn btn-sm" href="tel:${esc(p.tel)}" title="${esc(p.shown)}">${ICON.phone}<span>${esc(t('tk.call'))}${which(phones, p.shown)}</span></a>`,
        p.wa ? `<a class="btn btn-sm tk-wa" href="https://wa.me/${esc(p.wa)}" target="_blank" rel="noopener noreferrer" title="${esc(p.shown)}"><span>${esc(t('tk.whatsapp'))}${which(phones, p.shown)}</span></a>` : '',
      ]),
    ].filter(Boolean);
  }
  function linkHtml(u, r) {
    if (!u) return `<bdi dir="auto" class="tk-text">${esc(r.link)}</bdi>`;
    return `<a class="tk-link" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer nofollow" dir="ltr" title="${esc(t('tk.newTab'))}">${esc(shortLink(r.link))}</a>`;
  }
  function row(r) {
    const open = isOpen(r);
    const m = msgs[r.id];
    const off = busy.has(r.id) ? 'disabled' : '';
    // (One line: a note saved from the old two-line box keeps its words.)
    const note = String(notes[r.id] !== undefined ? notes[r.id] : r.note || '').replace(/\s*\n\s*/g, ' ');
    const u = r.link ? urlOf(r.link) : null;
    const d = designOf(u);
    const facts = [
      r.owner ? ['tk.owner', `<bdi dir="auto" class="tk-text">${esc(r.owner)}</bdi>`] : null,
      r.link ? [u ? 'tk.linkUrl' : 'tk.link', linkHtml(u, r)] : null,
      ['tk.contact', ltrText(r.contact)],
    ].filter(Boolean);
    const acts = [
      ...contactActs(r),
      d ? `<button class="btn btn-sm tk-design" type="button" data-tk-design="${esc(d.id)}" title="${esc(POD.tr(d.name) || d.id)}">${esc(t('tk.openDesign'))}</button>` : '',
    ].filter(Boolean);
    // (Operations: nobody here can pause the design, so the card says who does, before the request is closed.)
    const askMgmt = open && !library() && isDesignLink(u);
    const main = open
      ? `<button class="btn btn-primary" type="button" data-tk-status="done" data-tk-id="${esc(r.id)}" ${off}>${ICON.check}<span>${esc(t('tk.markDone'))}</span></button>`
      : `<button class="btn" type="button" data-tk-status="new" data-tk-id="${esc(r.id)}" ${off}>${esc(t('tk.reopen'))}</button>`;
    return `
      <article class="na-card tk-item ${open ? 'is-open' : 'is-done'}" id="tk-${esc(r.id)}" data-tk="${esc(r.id)}">
        <div class="tk-head">
          <span class="na-tag ${open ? 'amber' : 'green'} tk-state">${esc(t(open ? 'tk.state.new' : 'tk.state.done'))}</span>
          <b class="tk-name"><bdi dir="auto">${esc(r.name)}</bdi></b>
          <span class="tk-when">${esc(t('tk.sent', { when: POD.date(r.at) }))}${!open && r.doneAt ? `${esc(POD.sep())}${esc(t('tk.doneAt', { when: shortDay(r.doneAt) }))}` : ''}</span>
        </div>
        <div class="tk-details" dir="auto">${esc(r.details)}</div>
        <dl class="tk-facts">${facts.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`).join('')}</dl>
        ${acts.length ? `<div class="tk-acts">${acts.join('')}</div>` : ''}
        ${askMgmt ? `<p class="na-note tk-mgmt">${esc(t('tk.askMgmt'))}</p>` : ''}
        <div class="tk-decide">
          <input type="text" id="tk-note-${esc(r.id)}" maxlength="1000" dir="auto" autocomplete="off" data-tk-note="${esc(r.id)}" aria-label="${esc(t('tk.note'))}" placeholder="${esc(t('tk.notePh'))}" value="${esc(note)}">
          ${main}
        </div>
        <span class="small tk-msg ${m ? (m.ok ? 'ok' : 'bad') : ''}" role="status" data-tk-msg>${m ? esc(m.text) : ''}</span>
      </article>`;
  }
  function emptyHtml(list) {
    const [title, text] = !list.length ? ['tk.none', 'tk.noneText'] : view === 'open' ? ['tk.noOpen', 'tk.noOpenText'] : ['tk.noneHere', ''];
    return `<div class="na-empty tk-empty"><b>${esc(t(title))}</b>${text ? `<span>${esc(t(text))}</span>` : ''}</div>`;
  }
  function render() {
    const root = box();
    if (!root) return;
    const list = data ? data.takedowns : [];
    const n = { open: list.filter(isOpen).length, done: list.filter((r) => !isOpen(r)).length };
    const shown = list.filter(inView);
    drawnSig = sigOf();
    const chip = (v) => `<button type="button" class="na-chip${view === v ? ' on' : ''}" aria-pressed="${view === v}" data-tk-view="${v}">${esc(t('tk.view.' + v))}${v === 'all' ? '' : `<small>${esc(POD.num(n[v]))}</small>`}</button>`;
    root.innerHTML = `
      <p class="tk-lead">${esc(t(library() ? 'tk.help' : 'tk.helpNoLibrary'))}</p>
      ${error ? `<p class="na-note bad tk-error">${esc(error)}</p>` : ''}
      ${!data ? '' : `
        <div class="na-toolbar"><div class="na-chips" role="group" aria-label="${esc(t('tk.tab'))}">${VIEWS.map(chip).join('')}</div></div>
        ${shown.length ? `<div class="tk-list">${shown.map(row).join('')}</div>` : emptyHtml(list)}`}`;
    badge();
  }
  const sigOf = () => JSON.stringify([POD.lang, error, data, view, Object.keys(msgs).length, [...busy], designs ? designs.size : 0, library()]);
  /** The menu's badge: how many are still open. */
  function badge() {
    const el = $('tk-count');
    if (!el) return;
    const n = data ? data.open : 0;
    el.hidden = !n;
    el.textContent = n ? POD.num(n) : '';
    el.title = n ? POD.plural('tk.open', n) : '';
  }

  async function load() {
    try {
      data = await api('/api/admin/takedowns');
      error = '';
    } catch (e) {
      if (e.status === 401 || e.ownerOnly) throw e;
      error = e.message || t('tk.loadFailed');
    }
  }
  /** A note box being typed in: the 15-second refresh leaves the tab as it is. */
  const typing = () => {
    const a = document.activeElement;
    return Boolean(a && a.matches && a.matches('[data-tk-note]') && box().contains(a));
  };
  const find = (id) => (data ? data.takedowns.find((x) => x.id === id) : null);
  const send = (id, body) => api(`/api/admin/takedowns/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(body) });
  const noteOf = (id, r) => (notes[id] !== undefined ? notes[id] : r.note || '');

  /** Handled, or open again (the note typed so far goes with it). `undo`: the answer offers «تراجع». */
  async function setStatus(id, status, { undo = false } = {}) {
    const r = find(id);
    if (!r || busy.has(id)) return;
    busy.add(id);
    delete msgs[id];
    render();
    try {
      const out = await send(id, { status, note: noteOf(id, r) });
      const list = data.takedowns;
      const k = list.findIndex((x) => x.id === id);
      if (k >= 0) list[k] = out.takedown;
      data.open = list.filter(isOpen).length;
      delete notes[id];
      // (Under «مفتوحة» the card leaves the list: the answer is a toast, with the way back.)
      POD.toast(t(status === 'done' ? 'tk.doneSaved' : 'tk.reopened'), undefined, undo ? { label: t('tk.undo'), run: () => { setStatus(id, status === 'done' ? 'new' : 'done'); } } : undefined);
    } catch (e) {
      msgs[id] = { text: e.message, ok: false };
      POD.toast(e.message, 'error');
    } finally {
      busy.delete(id);
    }
    render();
  }
  /** The line under a card's note, written in place (no redraw: the button being clicked stays where it is). */
  function say(id, text, ok) {
    msgs[id] = { text, ok };
    const el = box().querySelector(`[data-tk="${CSS.escape(id)}"] [data-tk-msg]`);
    if (el) {
      el.textContent = text;
      el.className = `small tk-msg ${ok ? 'ok' : 'bad'}`;
    }
    drawnSig = sigOf();
  }
  /** The note alone, when its box is left or Enter is pressed: saved if it changed. */
  async function saveNote(id) {
    const r = find(id);
    if (!r || busy.has(id) || savingNote.has(id) || notes[id] === undefined) return;
    const typed = notes[id];
    if (typed.trim() === String(r.note || '').trim()) return;
    savingNote.add(id);
    try {
      const out = await send(id, { note: typed });
      // (Only the note: «علّم إنه خلص» may have been pressed meanwhile, and its answer has the status.)
      const cur = find(id);
      if (cur) cur.note = out.takedown.note;
      if (notes[id] === typed) delete notes[id];
      if (!busy.has(id)) say(id, t('tk.noteSaved'), true);
    } catch (e) {
      if (e.status !== 401) say(id, e.message, false);
    } finally {
      savingNote.delete(id);
    }
    // (More was typed while it was on its way, and the box has been left since.)
    if (notes[id] !== undefined && notes[id] !== typed && document.activeElement !== $('tk-note-' + id)) saveNote(id);
  }

  function init(opts) {
    api = opts.api;
    goToDesign = opts.goToDesign || null;
    // (Asked each time: the sign-in can change while the page is open.)
    library = typeof opts.library === 'function' ? opts.library : () => opts.library !== false;
    const root = box();
    root.addEventListener('input', (e) => {
      const id = e.target.dataset && e.target.dataset.tkNote;
      if (id) notes[id] = e.target.value;
    });
    root.addEventListener('change', (e) => {
      const id = e.target.dataset && e.target.dataset.tkNote;
      if (id) saveNote(id);
    });
    root.addEventListener('keydown', (e) => {
      const id = e.target.dataset && e.target.dataset.tkNote;
      if (id && e.key === 'Enter') {
        e.preventDefault();
        saveNote(id);
      }
    });
    root.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-tk-view]');
      if (chip) {
        view = VIEWS.includes(chip.dataset.tkView) ? chip.dataset.tkView : 'open';
        for (const id of Object.keys(msgs)) delete msgs[id];
        render();
        const on = root.querySelector('.na-chip.on');
        if (on) on.focus({ preventScroll: true });
        return;
      }
      const st = e.target.closest('[data-tk-status]');
      if (st) {
        setStatus(st.dataset.tkId, st.dataset.tkStatus, { undo: st.dataset.tkStatus === 'done' });
        return;
      }
      const des = e.target.closest('[data-tk-design]');
      if (des && goToDesign && designs) {
        const d = designs.get(des.dataset.tkDesign);
        if (d) goToDesign(d.id, { deleted: d.deleted });
      }
    });
  }
  return {
    init,
    async show({ auto = false } = {}) {
      if (auto && typing()) return;
      await load();
      await loadDesigns();
      // (The refresh redraws only when something changed, so a message or the scroll stays put.)
      if (auto && sigOf() === drawnSig) return;
      if (auto) for (const id of Object.keys(msgs)) delete msgs[id];
      render();
    },
    /** For the badge, on the dashboard's refresh (other tabs). */
    async count() {
      try {
        data = await api('/api/admin/takedowns');
      } catch (e) {
        if (e.status === 401) throw e;
      }
      badge();
    },
    onLang() {
      if (data || error) render();
      else badge();
    },
    badge,
    reset() {
      data = null;
      error = '';
      designs = null;
      drawnSig = '';
      view = 'open';
      for (const o of [notes, msgs]) for (const k of Object.keys(o)) delete o[k];
      busy.clear();
      badge();
      const root = box();
      if (root) root.innerHTML = '';
    },
  };
})();
