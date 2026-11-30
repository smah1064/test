/*
 * Admin → Backups (Management only), the approved redesign (QA #67, stage 5: docs/uiux/admin-redesign-2026-11-29,
 * money/README.md, section 4 "Backups"). One file with everything the site has saved (orders, customers, designs and
 * print files, product photos, the activity log), made on the server in the background, then downloaded through a
 * signed link the browser saves itself (no size limit in the page; the download can be resumed).
 *   - «اعمل نسخة احتياطية دلوقتي» is the one main action; how many copies the server holds and when the last one was
 *     made stand next to it; the warning about customers' details is one amber line.
 *   - A backup being made is a card with a bar (its progress is asked for every 2 seconds, and only the card changes).
 *   - A row per copy: when, its size and file name, «نزّل» and «حذف» (asked in the page: AdminCoupons.ask, no browser
 *     box). No copy yet: a friendly empty state.
 *   - What the file leaves out (the code, the passwords and keys) is behind «الملف مافيهوش إيه؟»: plain words first,
 *     one line for the developer.
 * Server: GET /api/admin/backups → { backups: [{ name, at, bytes }], making, error }, POST /api/admin/backups,
 * POST /api/admin/backups/:name/link → { url }, DELETE /api/admin/backups/:name (src/backup.js).
 * admin.js calls AdminBackup.init({ api }) once, show() when the tab opens and onLang() on a language switch.
 * Words: js/i18n-admin-backup.js; styles: css/admin-backup.css.
 */
window.AdminBackup = (() => {
  'use strict';

  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(String(s == null ? '' : s));
  const $ = (id) => document.getElementById(id);
  const box = () => $('tab-backup');
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    down: svg('<path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 20h14"/>'),
    lock: svg('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>'),
    chev: svg('<path d="M6 9l6 6 6-6"/>'),
  };
  let api = null;
  let data = null;
  let poll = null;
  let busy = false;
  let foldOpen = false; // «الملف مافيهوش إيه؟» stays as the person left it while the screen is drawn again

  // ---------- Pure parts (tested in test/admin-activity-backup.test.js) ----------
  /** A size in the unit it reads best in: { n, unit } with unit 0 (bytes) … 4 (terabytes), n to one decimal at most. */
  function sizeParts(bytes) {
    let i = 0;
    let v = Math.max(0, Number(bytes) || 0);
    while (v >= 1024 && i < 4) { v /= 1024; i++; }
    return { n: v >= 100 || i === 0 ? Math.round(v) : Math.round(v * 10) / 10, unit: i };
  }
  /** How far a backup being made is, 0 to 99 (100 is "ready": the card goes then). */
  const pct = (m) => (m && m.total ? Math.max(0, Math.min(99, Math.floor((m.done / m.total) * 100))) : 0);

  const UNITS = ['b', 'kb', 'mb', 'gb', 'tb'];
  const sep = () => (P().lang === 'ar' ? '، ' : ' · ');
  /** «٨٫٣ ميجابايت» / "8.3 MB", in the page's digits. */
  function size(bytes) {
    const s = sizeParts(bytes);
    return `${P().num(s.n)} ${t('bk.unit.' + UNITS[s.unit])}`;
  }
  /** When a copy was made, in Cairo time: «٢٩ نوفمبر، ٨:٠٤ ص» / "29 November · 8:04" (the year when it isn't this one). */
  function when(iso) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    const loc = P().lang === 'ar' ? 'ar-EG' : 'en-GB';
    const yearOf = (x) => new Intl.DateTimeFormat('en', { timeZone: 'Africa/Cairo', year: 'numeric' }).format(x);
    try {
      const day = d.toLocaleDateString(loc, { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', ...(yearOf(d) !== yearOf(new Date()) ? { year: 'numeric' } : {}) });
      return `${day}${sep()}${d.toLocaleTimeString(loc, { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' })}`;
    } catch (e) {
      return d.toISOString();
    }
  }

  // ---------- Drawing ----------
  /** The words of the card for a backup being made: its title and the line under it. */
  function makingWords(m) {
    if (m.elsewhere) return { title: t('bk.makingElsewhere'), line: t('bk.carryOn') };
    const about = [m.files ? P().plural('bk.files', m.files) : '', m.total ? size(m.total) : ''].filter(Boolean).join(sep());
    return { title: t('bk.making', { p: P().num(pct(m)) }), line: `${about ? `${about}. ` : ''}${t('bk.carryOn')}` };
  }
  function makingHtml(m) {
    const w = makingWords(m);
    return `<div class="na-card abk-making" id="bk-making">
        <b id="bk-making-title">${esc(w.title)}</b>
        <small id="bk-making-line">${esc(w.line)}</small>
        ${m.elsewhere ? '' : `<div class="abk-bar" id="bk-bar" role="progressbar" aria-labelledby="bk-making-title" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(m)}"><span style="width:${pct(m)}%"></span></div>`}
      </div>`;
  }
  const rowHtml = (b) => `
          <div class="na-row abk-row" role="listitem" data-name="${esc(b.name)}">
            <div class="abk-what">
              <b>${esc(when(b.at))}</b>
              <small>${esc(size(b.bytes))}${sep()}<bdi dir="ltr" class="abk-name">${esc(b.name)}</bdi></small>
            </div>
            <div class="na-acts">
              <button class="btn btn-sm btn-primary abk-get" type="button" data-bk-get>${ICON.down}<span>${esc(t('bk.download'))}</span></button>
              <button class="btn btn-sm na-danger" type="button" data-bk-del>${esc(t('bk.delete'))}</button>
            </div>
          </div>`;
  /** What decides the screen's shape (the copies, whether one is being made, an error): the bar's progress is not in it. */
  const shapeOf = (d) => JSON.stringify([(d.backups || []).map((b) => [b.name, b.at, b.bytes]), d.making ? (d.making.elsewhere ? 'elsewhere' : 'here') : '', d.error ? d.error.message || d.error.code || 'error' : '', busy]);
  let shape = '';

  function render() {
    const root = box();
    if (!root || !data) return;
    const m = data.making;
    const list = data.backups || [];
    root.innerHTML = `
      <p class="abk-lead">${esc(t('bk.help'))}</p>
      <div class="na-toolbar abk-tools">
        <p class="abk-state" id="bk-state">${list.length ? `<span id="bk-count">${esc(t('bk.onServer', { copies: P().plural('bk.copies', list.length) }))}</span><span id="bk-last">${esc(t('bk.last', { when: when(list[0].at) }))}</span>` : ''}</p>
        <button class="btn btn-primary na-main" type="button" data-bk-make ${m || busy ? 'disabled' : ''}>${ICON.plus}<span>${esc(t('bk.make'))}</span></button>
      </div>
      <p class="na-note warn abk-warn">${ICON.lock}<span>${esc(t('bk.private'))}</span></p>
      ${data.error && !m ? `<p class="na-note bad abk-error" role="alert">${esc(data.error.message || t('bk.failed'))}</p>` : ''}
      ${m ? makingHtml(m) : ''}
      ${list.length ? `<div class="na-list abk-list" id="bk-list" role="list">${list.map(rowHtml).join('')}</div>`
        : m ? '' : `<div class="na-empty abk-empty" id="bk-none"><b>${esc(t('bk.none'))}</b><span>${esc(t('bk.noneHint'))}</span></div>`}
      <p class="abk-hint abk-kept">${esc(t('bk.kept'))}</p>
      <details class="na-fold abk-fold" id="bk-fold"${foldOpen ? ' open' : ''}>
        <summary>${esc(t('bk.notIn'))}${ICON.chev}</summary>
        <div class="in"><p>${esc(t('bk.notInPlain'))}</p><p class="abk-hint">${esc(t('bk.notInDev'))}</p></div>
      </details>`;
    shape = shapeOf(data);
  }
  /** The same screen with a backup further along: only the card's words and its bar move. */
  function progress() {
    const m = data && data.making;
    if (!m || !$('bk-making')) return;
    const w = makingWords(m);
    $('bk-making-title').textContent = w.title;
    $('bk-making-line').textContent = w.line;
    const bar = $('bk-bar');
    if (bar) {
      bar.setAttribute('aria-valuenow', String(pct(m)));
      bar.firstElementChild.style.width = `${pct(m)}%`;
    }
  }

  async function load() {
    data = await api('/api/admin/backups');
    // (Drawn again only when something changed: the fold, the keyboard's place and a button being read stay put.)
    if (shapeOf(data) !== shape || !$('bk-state')) render();
    else progress();
    clearTimeout(poll);
    // (While one is being made: its progress every 2 seconds, until it is ready.)
    if (data.making && box() && !box().hidden) poll = setTimeout(() => load().catch(() => {}), 2000);
  }

  function bind() {
    const root = box();
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    // (toggle does not bubble: caught on its way down)
    root.addEventListener('toggle', (e) => { if (e.target.id === 'bk-fold') foldOpen = e.target.open; }, true);
    root.addEventListener('click', async (e) => {
      const make = e.target.closest('[data-bk-make]');
      const get = e.target.closest('[data-bk-get]');
      const del = e.target.closest('[data-bk-del]');
      const name = (e.target.closest('[data-name]') || {}).dataset?.name;
      try {
        if (make && !busy) {
          busy = true;
          render();
          try {
            await api('/api/admin/backups', { method: 'POST', headers: { 'x-lang': P().lang } });
          } finally {
            busy = false;
          }
          await load();
        } else if (get && name) {
          const r = await api(`/api/admin/backups/${encodeURIComponent(name)}/link`, { method: 'POST', headers: { 'x-lang': P().lang } });
          // The browser saves it (its own downloads list, which can resume it).
          const a = Object.assign(document.createElement('a'), { href: r.url, download: name, rel: 'noopener' });
          document.body.appendChild(a);
          a.click();
          a.remove();
          P().toast(t('bk.started'));
        } else if (del && name) {
          const b = ((data && data.backups) || []).find((x) => x.name === name);
          const go = await window.AdminCoupons.ask({
            title: t('bk.deleteAsk'),
            text: `${b ? `${t('bk.deleteWhich', { when: when(b.at), size: size(b.bytes) })} ` : ''}${t('bk.deleteKept')}`,
            ok: t('bk.deleteOk'), danger: true, cancel: t('bk.cancel'),
          });
          if (go !== 'ok') return;
          await api(`/api/admin/backups/${encodeURIComponent(name)}`, { method: 'DELETE', headers: { 'x-lang': P().lang } });
          P().toast(t('bk.deleted'));
          await load();
        }
      } catch (err) {
        if (err && err.status === 401) throw err;
        P().toast(err.message, 'error');
        load().catch(() => {});
      }
    });
  }

  return {
    sizeParts, pct,
    init(c) {
      api = c.api;
      bind();
    },
    async show() {
      bind();
      await load();
    },
    onLang() {
      if (data) render();
    },
  };
})();
