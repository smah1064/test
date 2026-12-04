/*
 * Admin → Activity log, the approved redesign (QA #67, stage 5: docs/uiux/admin-redesign-2026-11-29, money/README.md,
 * section 4 "Activity log"). Everything done in the dashboard, newest first.
 *   - Grouped by Cairo day under a heading («النهارده، الأحد، ٢٩ نوفمبر»), so a row carries only the time, what
 *     happened (the server's summary in the page's language), who, and one result tag (done, sent for approval,
 *     refused, failed).
 *   - Order numbers read left to right and without «#» («POD-1010»); on the Arabic page the « · » and « — » the server
 *     puts between parts become «، » (a raised dot next to a number reads as a zero: A20). What someone typed keeps
 *     its own direction (the server's isolates, <bdi>).
 *   - The shared password's sign-in (id "owner") reads «الإدارة» with the tag «دخول طوارئ», once.
 *   - Management sees everyone and picks a person; the others see their own lines. Days: the chips «الكل / النهارده /
 *     آخر ٧ أيام / اختار أيام» (the two date boxes show only for the last one). The latest 500 lines first, «اعرض
 *     الأقدم» for the next 500; «نزّل ملف إكسل» writes every line of the chosen person and days (read page by page,
 *     at most 50,000 lines, said when cut).
 * Server: GET /api/admin/activity?who=&from=YYYY-MM-DD&to=YYYY-MM-DD&limit=&before=<at>|<id> → { entries, more, next }
 * (from / to are Cairo days). admin.js calls AdminActivity.init({ api, access }) once, show({ auto }) when the tab
 * opens or refreshes. Words: js/i18n-admin-activity.js; styles: css/admin-activity.css.
 */
window.AdminActivity = (() => {
  'use strict';

  const P = () => window.POD;
  const R = () => window.AdminRoles;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(String(s == null ? '' : s));
  const $ = (id) => document.getElementById(id);
  const box = () => $('tab-activity');
  const LIMIT = 500;
  const CSV_MAX = 50000;
  const DAYS = ['all', 'today', 'week', 'custom'];
  const RES_TAG = { ok: 'green', pending: 'amber', refused: 'red', failed: 'red' };
  const ICON_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 20h14"/></svg>';

  let cfg = null;
  let bound = false;
  const S = { entries: null, error: '', who: '', days: 'all', from: '', to: '', people: new Map(), staffRead: false, sig: '', more: false, next: '', older: false, busy: '' };

  // ---------- Days (Cairo days, as the server counts them) ----------
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  /** A calendar day moved by n days: ('2026-11-29', -6) → '2026-11-23'. */
  function shiftDay(ymd, n) {
    const d = new Date(`${ymd}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  /** What a chip asks the server for: { from, to } ('' = no limit). `today` is the shop's day (Cairo). */
  function rangeFor(days, today, from = '', to = '') {
    if (days === 'today') return { from: today, to: today };
    if (days === 'week') return { from: shiftDay(today, -6), to: today };
    if (days === 'custom') return { from: isDay(from) ? from : '', to: isDay(to) ? to : '' };
    return { from: '', to: '' };
  }
  /** Lines (newest first) under the Cairo day each falls on: [{ day, rows }], the newest day first. */
  function groupByDay(list, dayOf) {
    const groups = [];
    for (const e of list || []) {
      const day = dayOf(e.at);
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.rows.push(e);
      else groups.push({ day, rows: [e] });
    }
    return groups;
  }
  /** A day's heading: «الأحد، ٢٩ نوفمبر» / "Sunday 29 November" (the year when it isn't this one). */
  function dayName(ymd, lang, today) {
    if (!isDay(ymd)) return String(ymd || '');
    const year = isDay(today) && ymd.slice(0, 4) !== today.slice(0, 4);
    try {
      return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
    } catch (e) {
      return ymd;
    }
  }
  /** The time of day in Cairo, in the page's digits: «٨:٠٤ ص» / "8:04". */
  function timeOf(iso, lang) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    try {
      return d.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  // ---------- A line the server wrote ----------
  /**
   * On the Arabic page the " · " and " — " between a line's parts become «، » (A20). What sits inside isolates
   * (U+2066 … U+2069: a value someone typed) is left as typed.
   */
  function calm(text, lang) {
    const s = String(text == null ? '' : text);
    if (lang !== 'ar') return s;
    let depth = 0;
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c >= 0x2066 && c <= 0x2068) depth++;
      else if (c === 0x2069) depth = Math.max(0, depth - 1);
      if (!depth && s[i] === ' ' && (s[i + 1] === '·' || s[i + 1] === '—') && s[i + 2] === ' ') {
        out += '، ';
        i += 2;
      } else out += s[i];
    }
    return out;
  }
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** The line as HTML: escaped, an order number without "#" and left to right («POD-1010»). */
  function saidHtml(text, lang) {
    return escHtml(calm(text, lang)).replace(/#?(POD-\d+)/g, '<bdi dir="ltr" class="al-ord">$1</bdi>');
  }
  /** done | pending | refused | failed (outcome 'failed': an approval whose change couldn't be applied). */
  const resOf = (e) => (e.outcome === 'failed' ? 'failed' : R().resultOf(e.status, e));
  /** The shared password's sign-in: the server names it "owner". */
  const isEmergencyWho = (w) => Boolean(w && w.id === 'owner');

  const owner = () => Boolean(cfg && cfg.access() && cfg.access().owner);
  const lang = () => P().lang;
  const sep = () => (lang() === 'ar' ? '، ' : ' · ');
  const today = () => R().cairoDay();
  const range = () => rangeFor(S.days, today(), S.from, S.to);
  const backwards = () => Boolean(S.days === 'custom' && isDay(S.from) && isDay(S.to) && S.from > S.to);
  const filtered = () => Boolean(S.who || S.days !== 'all');
  const filtersKey = () => JSON.stringify([S.who, range()]);
  const newestFirst = (list) => list.slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
  const tag = (cls, text) => `<span class="na-tag ${cls}">${esc(text)}</span>`;

  // ---------- Drawing ----------
  /**
   * Two people the screen knows under one name: only then is the sign-in name said next to it («Sara (sara.f)»), so
   * they can be told apart; everyone else reads by name alone, as the approved pictures show.
   */
  function shared(id, name) {
    const n = String(name || '').trim().toLowerCase();
    if (!n) return false;
    for (const [other, p] of S.people) if (other !== id && String(p.name || '').trim().toLowerCase() === n) return true;
    return false;
  }
  /** Who did it: the name (and the sign-in name when needed) each in its own direction, the roles, and the emergency tag once. */
  function whoHtml(e) {
    const w = e.who;
    const emergency = Boolean(e.emergency) || isEmergencyWho(w);
    const shown = !w ? '—' : isEmergencyWho(w) ? t('al.mgmt') : w.name || w.id || '—';
    const name = `<b><bdi>${esc(shown)}</bdi></b>${w && !isEmergencyWho(w) && w.username && w.username !== w.name && shared(w.id, w.name) ? ` <bdi dir="ltr">(${esc(w.username)})</bdi>` : ''}`;
    // (A role that says the same as the name is left out: «الإدارة، الإدارة».)
    const roles = (e.roles || []).filter((r) => R().ROLES.includes(r)).map((r) => t('role.' + r)).filter((r) => r !== shown).join(lang() === 'ar' ? '، ' : ', ');
    return `${name}${roles ? `${sep()}${esc(roles)}` : ''}${emergency ? ` ${tag('al-emergency', t('al.emergency'))}` : ''}`;
  }
  function rowHtml(e, own) {
    const res = resOf(e);
    // (Values someone typed come in isolates: their digits stay as typed, and a line that starts with one still
    // reads in its own words' direction, which dir="auto" would take from the typed value.)
    const what = R().inLang(e.summary) || e.action || '';
    // (Who approved a change made by someone else; the method and address only go in the file.)
    const by = e.approvedByEmergency ? t('al.approvedBy', { name: t('al.emergencyName') }) : e.approvedBy ? t('al.approvedBy', { name: e.approvedBy }) : '';
    return `
      <div class="na-row act-row al-row act-${res}" role="listitem">
        <span class="al-time">${esc(timeOf(e.at, lang()))}</span>
        <div class="al-body">
          <span class="al-what" dir="${P().textDir(what)}">${saidHtml(what, lang())}</span>
          ${by ? `<small class="al-by" dir="auto">${esc(by)}</small>` : ''}
          <div class="al-meta">${own ? `<small class="al-who">${whoHtml(e)}</small>` : ''}<span class="al-res">${tag(RES_TAG[res], t('al.res.' + res))}</span></div>
        </div>
      </div>`;
  }
  function peopleOptions() {
    const label = (id, p) => (id === 'owner' ? t('al.emergencyName') : `${p.name}${p.username && p.username !== p.name && shared(id, p.name) ? ` (${p.username})` : ''}`);
    const list = [...S.people.entries()].map(([id, p]) => [id, label(id, p)]).sort((a, b) => a[1].localeCompare(b[1]));
    return `<option value="">${esc(t('al.everyone'))}</option>${list.map(([id, name]) => `<option value="${esc(id)}" ${S.who === id ? 'selected' : ''}>${esc(`⁨${name}⁩`)}</option>`).join('')}`;
  }
  const emptyHtml = (title, text, action = '') => `<div class="na-empty al-empty"><b>${esc(title)}</b><span>${esc(text)}</span>${action}</div>`;
  function renderList() {
    const own = owner();
    const wrap = $('act-list');
    if (!wrap) return;
    const list = S.entries ? newestFirst(S.entries) : null;
    const now = today();
    // (When older lines aren't loaded yet the count says so: the list isn't the whole period.)
    $('act-count').textContent = list && list.length ? [`${P().plural('al.count', list.length)}${t('al.cairo')}`, S.more ? t('al.moreThere') : ''].filter(Boolean).join(' ') : '';
    $('act-count').hidden = !(list && list.length);
    const csv = $('act-csv');
    csv.disabled = !list || !list.length || Boolean(S.busy);
    csv.querySelector('span').textContent = t(S.busy === 'csv' ? 'al.csvBusy' : 'al.csv');
    wrap.innerHTML = S.error ? `<p class="na-note bad" role="alert">${esc(S.error)}</p>`
      : !list ? `<p class="al-loading">${esc(t('al.loading'))}</p>`
        : !list.length ? (filtered()
          ? emptyHtml(t('al.none'), t(own ? 'al.noneHint' : 'al.noneHintMine'), `<div class="al-empty-act"><button class="btn" type="button" data-act-all>${esc(t('al.showAll'))}</button></div>`)
          : emptyHtml(t('al.noneYet'), t(own ? 'al.noneYetHint' : 'al.noneYetHintMine')))
          : `${groupByDay(list, (at) => R().cairoDay(at)).map((g) => `
            <section class="al-group" data-day="${esc(g.day)}">
              <h3 class="al-day">${g.day === now ? esc(t('al.today')) : ''}${esc(dayName(g.day, lang(), now))}</h3>
              <div class="na-list" role="list">${g.rows.map((e) => rowHtml(e, own)).join('')}</div>
            </section>`).join('')}
          ${S.more ? `<p class="al-older"><button class="btn" type="button" id="act-older" ${S.busy ? 'disabled' : ''}>${esc(t(S.busy === 'older' ? 'al.loading' : 'al.older'))}</button></p>` : ''}`;
    S.sig = JSON.stringify(S.entries);
  }
  /** The chips, the date boxes and the person as the state has them (without drawing the screen again). */
  function syncTools() {
    const el = box();
    if (!el || !$('act-dates')) return;
    el.querySelectorAll('[data-act-days]').forEach((b) => {
      const on = b.dataset.actDays === S.days;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('act-dates').hidden = S.days !== 'custom';
    $('act-from').value = S.from;
    $('act-to').value = S.to;
    $('act-range').hidden = !backwards();
    if ($('act-who')) $('act-who').value = S.who;
  }
  function render() {
    const el = box();
    if (!el) return;
    const own = owner();
    el.innerHTML = `
      <p class="al-lead">${esc(t(own ? 'al.help' : 'al.helpMine'))}</p>
      <div class="na-toolbar al-tools">
        ${own ? `<select id="act-who" class="al-select" aria-label="${esc(t('al.who'))}">${peopleOptions()}</select>` : ''}
        <div class="na-chips" id="act-days" role="group" aria-label="${esc(t('al.days'))}">${DAYS.map((d) => `<button type="button" class="na-chip${S.days === d ? ' on' : ''}" data-act-days="${d}" aria-pressed="${S.days === d}">${esc(t('al.d.' + d))}</button>`).join('')}</div>
        <button class="btn na-main al-quiet" type="button" id="act-csv">${ICON_DOWN}<span>${esc(t('al.csv'))}</span></button>
      </div>
      <div class="al-dates" id="act-dates" ${S.days === 'custom' ? '' : 'hidden'}>
        <label>${esc(t('al.from'))}<input type="date" id="act-from" value="${esc(S.from)}"></label>
        <label>${esc(t('al.to'))}<input type="date" id="act-to" value="${esc(S.to)}"></label>
      </div>
      <p class="na-note bad al-range" id="act-range" role="alert" ${backwards() ? '' : 'hidden'}>${esc(t('al.rangeBackwards'))}</p>
      <p class="al-total" id="act-count" aria-live="polite" hidden></p>
      <div class="act-list al-list" id="act-list"></div>`;
    renderList();
  }

  // ---------- Server ----------
  async function readPeople() {
    // Management picks a person: the team (and anyone in the entries, e.g. someone removed since).
    if (!owner() || S.staffRead) return;
    S.staffRead = true;
    try {
      const r = await cfg.api('/api/admin/staff');
      for (const u of (r && r.staff) || []) if (u.id) S.people.set(u.id, { name: u.name || u.username || u.id, username: u.username || '' });
    } catch (e) {
      if (e.status === 401) throw e;
    }
  }
  /** One page of lines for the filters: the latest, or those older than `before` ("<at>|<id>"). */
  function page(before) {
    const q = new URLSearchParams();
    const r = range();
    if (S.who && owner()) q.set('who', S.who);
    if (r.from) q.set('from', r.from);
    if (r.to) q.set('to', r.to);
    q.set('limit', String(LIMIT));
    if (before) q.set('before', before);
    return cfg.api(`/api/admin/activity?${q}`).then((a) => ({ entries: Array.isArray(a && a.entries) ? a.entries : [], more: Boolean(a && a.more && a.next), next: (a && a.next) || '' }));
  }
  /** People named in the lines join the list (someone removed since, the shared password's sign-in). */
  const meet = (list) => { for (const e of list) if (e.who && e.who.id && !S.people.has(e.who.id)) S.people.set(e.who.id, { name: e.who.name || e.who.id, username: e.who.username || '' }); };
  async function load() {
    if (backwards()) return;
    const filters = filtersKey();
    try {
      const r = await page('');
      if (filters !== filtersKey()) return; // (the filters changed meanwhile: their own load draws)
      meet(r.entries);
      S.error = '';
      // A refresh after «اعرض الأقدم»: the new lines join the top, the older pages stay.
      if (S.older && S.entries) {
        const have = new Set(S.entries.map((e) => e.id));
        S.entries = [...r.entries.filter((e) => !have.has(e.id)), ...S.entries];
        return;
      }
      S.entries = r.entries;
      S.more = r.more;
      S.next = r.next;
    } catch (e) {
      if (e.status === 401) throw e;
      S.error = e.message;
    }
  }
  async function loadOlder() {
    if (!S.more || !S.next || S.busy) return;
    const filters = filtersKey();
    S.busy = 'older';
    renderList();
    try {
      const r = await page(S.next);
      if (filters !== filtersKey()) return;
      meet(r.entries);
      const have = new Set((S.entries || []).map((e) => e.id));
      S.entries = [...(S.entries || []), ...r.entries.filter((e) => !have.has(e.id))];
      S.more = r.more;
      S.next = r.next;
      S.older = true;
    } catch (e) {
      if (e.status === 401) throw e;
      P().toast(e.message, 'error');
    } finally {
      S.busy = '';
      renderList();
    }
  }
  /** Every line for the chosen person and days, as a file a spreadsheet opens (the page's language; times in Cairo and in UTC). */
  async function exportCsv() {
    if (!S.entries || !S.entries.length || S.busy) return;
    let all = S.entries.slice();
    if (S.more) {
      // (The pages not loaded yet are read here, not added to the list on the screen.)
      S.busy = 'csv';
      renderList();
      try {
        let next = S.next;
        const have = new Set(all.map((e) => e.id));
        while (next && all.length < CSV_MAX) {
          const r = await page(next);
          for (const e of r.entries) if (!have.has(e.id)) { have.add(e.id); all.push(e); }
          next = r.more ? r.next : '';
        }
        if (next || all.length > CSV_MAX) {
          all = newestFirst(all).slice(0, CSV_MAX);
          P().toast(t('al.csvCut', { n: P().num(CSV_MAX) }), 'error');
        }
      } catch (e) {
        if (e.status === 401) throw e;
        P().toast(e.message, 'error');
        return;
      } finally {
        S.busy = '';
        renderList();
      }
    }
    const sorted = newestFirst(all);
    const labels = [t('al.csv.cairo'), t('al.csv.utc'), t('al.csv.who'), t('al.csv.roles'), t('al.csv.what'), t('al.csv.result'), 'HTTP', t('al.csv.method'), t('al.csv.path'), t('al.csv.approval'), t('al.emergency')];
    const rows = R().activityRows(sorted, { lang: lang(), labels, result: (r) => t('al.res.' + r), role: (r) => t('role.' + r) });
    // (The shared password's sign-in in this screen's words: «الإدارة (دخول الطوارئ)».)
    sorted.forEach((e, i) => { if (isEmergencyWho(e.who) && rows[i + 1]) rows[i + 1][2] = t('al.emergencyName'); });
    const url = URL.createObjectURL(new Blob([R().toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `activity-${R().cairoDay()}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  /** The filters changed: the list is read again from its first page. */
  function reload() {
    syncTools();
    if (backwards()) return;
    S.entries = null;
    S.error = '';
    S.more = false;
    S.next = '';
    S.older = false;
    renderList();
    load().then(renderList).catch(() => {});
  }
  function bind() {
    const el = box();
    if (!el || bound) return;
    bound = true;
    el.addEventListener('change', (e) => {
      const id = e.target.id;
      if (id !== 'act-who' && id !== 'act-from' && id !== 'act-to') return;
      S.who = $('act-who') ? $('act-who').value : '';
      S.from = $('act-from').value;
      S.to = $('act-to').value;
      reload();
    });
    el.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-act-days]');
      if (chip && DAYS.includes(chip.dataset.actDays) && chip.dataset.actDays !== S.days) {
        // («اختار أيام» opens on the days shown just now, so the list stays until a date is changed.)
        if (chip.dataset.actDays === 'custom') ({ from: S.from, to: S.to } = range());
        S.days = chip.dataset.actDays;
        reload();
      } else if (e.target.closest('[data-act-all]')) {
        S.who = '';
        S.days = 'all';
        S.from = '';
        S.to = '';
        reload();
        const all = el.querySelector('[data-act-days="all"]');
        if (all) all.focus();
      } else if (e.target.closest('#act-csv')) exportCsv().catch(() => {});
      else if (e.target.closest('#act-older')) loadOlder().catch(() => {});
    });
  }

  return {
    // (Pure parts, tested in test/admin-activity-backup.test.js.)
    rangeFor, shiftDay, groupByDay, dayName, timeOf, calm, saidHtml,
    init(c) {
      cfg = c;
      bind();
    },
    async show({ auto = false } = {}) {
      bind();
      const el = box();
      if (auto && el && el.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
      await readPeople();
      await load();
      if (auto && $('act-list')) {
        if (JSON.stringify(S.entries) !== S.sig) renderList();
        return;
      }
      render();
    },
    onLang() {
      if (box() && (S.entries || S.error)) render();
    },
    reset() {
      S.entries = null;
      S.error = '';
      S.who = '';
      S.days = 'all';
      S.from = '';
      S.to = '';
      S.people.clear();
      S.staffRead = false;
      S.sig = '';
      S.more = false;
      S.next = '';
      S.older = false;
      S.busy = '';
      if (box()) box().innerHTML = '';
    },
  };
})();
