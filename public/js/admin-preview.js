/*
 * Admin → Private preview (Management only: the "preview" permission): open the site to everyone or keep it
 * private, and the people invited before it opens, each with a personal link (src/preview.js on the server).
 * The approved redesign (QA #67 stage 5: docs/uiux/admin-redesign-2026-11-29, money/README.md, section 4):
 *   - one card says the state in big letters («الموقع دلوقتي: خاص: للمدعوين بس» or «مفتوح للكل»), what it means,
 *     and the switch, which asks in the page first;
 *   - inviting is one line: the name and «اعمل لينك دعوة»; "your own code" opens from a link;
 *   - a row per invited person: state, code, visits; «واتساب», «انسخ اللينك», «وقّف الدخول», «شيل» (the last two
 *     ask in the page first). The long link itself is not printed on the rows: it is copied or sent.
 * No browser confirm(): the questions are the dashboard's in-page dialog (AdminCoupons.ask).
 * admin.js calls AdminPreview.init({ api }) once, show() when the tab opens and onLang() on a
 * language switch. Everything it shows lives in #tab-preview.
 */
window.AdminPreview = (() => {
  const { t, esc } = POD;
  const $ = (id) => document.getElementById(id);
  let api = null;
  let data = null; // { on, people: [...] }
  let fresh = ''; // the person just invited: their row is highlighted
  let said = null; // the last message under the form: { text, bad, key } (kept through a language switch)
  let drawnIn = ''; // the language the tab was last drawn in
  let ownCode = false; // the "your own code" box is open
  // An invitation is being made: one at a time (QA 25 Nov: a double-click made two invitations with two codes).
  let adding = false;
  let acting = false; // a row's or the switch's request is out: one at a time

  const box = () => $('tab-preview');
  /** A day in Cairo time, as people say it: «٢٩ نوفمبر» / "29 November". */
  const shortDay = (iso) => new Date(iso).toLocaleDateString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
  const waLink = (p) => `https://wa.me/?text=${encodeURIComponent(t('pv.message', { name: p.name, link: p.link }))}`;
  const ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  /** The dashboard's in-page question: 'ok', 'alt' or null. */
  const ask = (o) => window.AdminCoupons.ask({ cancel: t('pv.cancel'), ...o });

  function render() {
    const root = box();
    if (!root || !data) return;
    const people = data.people || [];
    drawnIn = POD.lang;
    // "Your own code": a link until it is asked for, then a box beside the name.
    const own = ownCode
      ? `<label class="na-find pv-in pv-own"><input type="text" id="pv-own" maxlength="40" dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="${esc(t('pv.ownCode'))}" placeholder="${esc(t('pv.ownCodePh'))}"></label>`
      : `<button class="link-btn pv-own-open" type="button" data-pv-own>${esc(t('pv.ownCodeOpen'))}</button>`;
    root.innerHTML = `
      <p class="pv-lead">${esc(t('pv.help'))}</p>
      <div class="na-card pv-state ${data.on ? 'on' : 'off'}">
        <div class="pv-state-text">
          <span class="pv-state-l">${esc(t('pv.now'))}</span>
          <b class="pv-state-v">${esc(t(data.on ? 'pv.stateOn' : 'pv.stateOff'))}</b>
          <small>${esc(t(data.on ? 'pv.meanOn' : 'pv.meanOff'))}</small>
        </div>
        <button class="btn" type="button" data-pv-switch>${esc(t(data.on ? 'pv.openAll' : 'pv.makePrivate'))}</button>
      </div>
      <h2 class="na-h2 pv-h2">${esc(t('pv.people'))}${people.length ? ` <small class="pv-n">${esc(POD.num(people.length))}</small>` : ''}</h2>
      <form class="na-toolbar pv-add" id="pv-add" novalidate>
        <label class="na-find pv-in"><input type="text" id="pv-name" maxlength="60" dir="auto" autocomplete="off" aria-label="${esc(t('pv.name'))}" placeholder="${esc(t('pv.namePh'))}"></label>
        ${own}
        <button class="btn btn-primary na-main" type="submit" ${adding ? 'disabled' : ''}>${ICON_PLUS}<span>${esc(t('pv.add'))}</span></button>
      </form>
      <p class="small pv-msg" id="pv-msg" role="status"></p>
      <div id="pv-list">
        ${people.length ? `<div class="na-list">${people.slice().reverse().map(row).join('')}</div>` : `<div class="na-empty pv-empty"><b>${esc(t('pv.none'))}</b><span>${esc(t(data.on ? 'pv.noneOn' : 'pv.noneOff'))}</span></div>`}
      </div>`;
  }
  function row(p) {
    const state = p.off ? ['', 'pv.offTag'] : p.visits ? ['green', 'pv.opened'] : ['amber', 'pv.notOpened'];
    const visits = p.visits ? `${POD.sep()}${POD.plural('pv.visits', p.visits)}${p.lastSeen ? `${POD.sep()}${t('pv.lastSeen', { when: shortDay(p.lastSeen) })}` : ''}` : '';
    return `
      <div class="na-row pv-row ${p.off ? 'is-off' : ''} ${p.id === fresh ? 'is-new' : ''}" data-id="${esc(p.id)}">
        <span class="na-avatar" aria-hidden="true">${esc([...String(p.name || '?')][0] || '?')}</span>
        <div class="pv-info">
          <b dir="auto">${esc(p.name)}</b> <span class="na-tag ${state[0]} pv-tag">${esc(t(state[1]))}</span>
          <small>${esc(t('pv.code'))}: <code dir="ltr">${esc(p.code)}</code>${esc(visits)}</small>
        </div>
        <div class="na-acts pv-actions">
          ${p.off ? `<button class="btn btn-sm" type="button" data-pv-off="">${esc(t('pv.turnOn'))}</button>` : `<a class="btn btn-sm pv-wa" href="${esc(waLink(p))}" target="_blank" rel="noopener">${esc(t('pv.whatsapp'))}</a>
          <button class="btn btn-sm" type="button" data-pv-copy>${esc(t('pv.copy'))}</button>
          <button class="btn btn-sm" type="button" data-pv-off="1">${esc(t('pv.turnOff'))}</button>`}
          <button class="btn btn-sm na-danger" type="button" data-pv-remove>${esc(t('pv.remove'))}</button>
        </div>
      </div>`;
  }
  const say = (text, bad, key) => {
    said = { text, bad, key };
    const m = $('pv-msg');
    if (!m) return;
    m.textContent = key ? t(key) : text;
    m.classList.toggle('bad', Boolean(bad));
  };
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // (No clipboard permission: select it from a hidden field.)
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }
  const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  /** Shut someone out, or let them in again; the list is read again and the answer is a toast (shut out: with «تراجع»). */
  async function setOff(p, off) {
    await api(`/api/admin/preview/people/${encodeURIComponent(p.id)}`, json('PATCH', { off }));
    data = await api('/api/admin/preview');
    redrawKeepingForm();
    const undo = off ? { label: t('pv.undo'), run: () => { setOff(p, false).catch((err) => POD.toast(err.message, 'error')); } } : undefined;
    POD.toast(t(off ? 'pv.offDone' : 'pv.onDone', { name: p.name }), undefined, undo);
  }

  function bind() {
    const root = box();
    if (!root || root.__bound) return;
    root.__bound = true;
    root.addEventListener('submit', async (e) => {
      if (e.target.id !== 'pv-add') return;
      e.preventDefault();
      // (Another submit while the first is out, a double-click or Enter again, is ignored.)
      if (adding) return;
      const name = $('pv-name').value.trim();
      const code = $('pv-own') ? $('pv-own').value.trim() : '';
      if (!name) {
        // (Said in the page's own words, not in the browser's bubble.)
        say('', true, 'pv.err.fieldRequired');
        if ($('pv-name').focus) $('pv-name').focus();
        return;
      }
      adding = true;
      const button = () => $('pv-add') && $('pv-add').querySelector('button[type="submit"]');
      if (button()) button().disabled = true;
      try {
        const p = await api('/api/admin/preview/people', json('POST', { name, ...(code ? { code } : {}) }));
        fresh = p.id;
        ownCode = false;
        data = await api('/api/admin/preview');
        render();
        say('', false);
        POD.toast(t(await copy(p.link) ? 'pv.addedCopied' : 'pv.added'));
      } catch (err) {
        // (The site's refusal comes in the language asked in: its code says it again after a switch.)
        // (Sent for Management's approval: plain words, not an error.)
        say(err.message, !err.pending, err.code && window.POD_STRINGS && window.POD_STRINGS['pv.err.' + err.code] ? 'pv.err.' + err.code : null);
      } finally {
        adding = false;
        if (button()) button().disabled = false;
      }
    });
    root.addEventListener('click', async (e) => {
      if (e.target.closest('[data-pv-own]')) {
        // "Your own code": the box opens next to the name, which keeps what was typed.
        ownCode = true;
        redrawKeepingForm();
        if ($('pv-own')) $('pv-own').focus();
        return;
      }
      const sw = e.target.closest('[data-pv-switch]');
      const r = e.target.closest('.pv-row');
      const p = r && data && (data.people || []).find((x) => x.id === r.dataset.id);
      if (acting || (!sw && !p)) return;
      acting = true;
      try {
        if (sw) {
          const next = !data.on;
          const go = await ask({ title: t(next ? 'pv.askPrivate' : 'pv.askOpen'), text: t(next ? 'pv.askPrivateText' : 'pv.askOpenText'), ok: t(next ? 'pv.askPrivateOk' : 'pv.openAll') });
          if (go !== 'ok') return;
          data = await api('/api/admin/preview', json('PUT', { on: next }));
          redrawKeepingForm();
          POD.toast(t(next ? 'pv.nowPrivate' : 'pv.nowOpen'));
        } else if (e.target.closest('[data-pv-copy]')) {
          POD.toast(await copy(p.link) ? t('pv.copied') : p.link);
        } else if (e.target.closest('[data-pv-off]')) {
          const off = Boolean(e.target.closest('[data-pv-off]').dataset.pvOff);
          if (off && (await ask({ title: t('pv.askOff', { name: p.name }), text: t('pv.askOffText'), ok: t('pv.turnOff') })) !== 'ok') return;
          await setOff(p, off);
        } else if (e.target.closest('[data-pv-remove]')) {
          const go = await ask({ title: t('pv.askRemove', { name: p.name }), text: t('pv.askRemoveText'), ok: t('pv.askRemoveOk'), danger: true, alt: p.off ? '' : t('pv.offInstead') });
          if (go === 'alt') return void (await setOff(p, true));
          if (go !== 'ok') return;
          data = await api(`/api/admin/preview/people/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
          redrawKeepingForm();
          POD.toast(t('pv.removed', { name: p.name }));
        }
      } catch (err) {
        POD.toast(err.message, 'error');
      } finally {
        acting = false;
      }
    });
  }

  /** Draws the tab again keeping the invite form as it was: both boxes, the one being typed in (with
   * its cursor) and the last message. */
  function redrawKeepingForm() {
    const kept = ['pv-name', 'pv-own'].map((id) => {
      const el = $(id);
      if (!el) return null;
      const focused = document.activeElement === el;
      return { id, value: el.value, focused, start: focused ? el.selectionStart : null, end: focused ? el.selectionEnd : null, dir: focused ? el.selectionDirection : null };
    });
    render();
    for (const k of kept) {
      const el = k && $(k.id);
      if (!el) continue;
      el.value = k.value;
      if (k.focused) {
        el.focus({ preventScroll: true });
        try { el.setSelectionRange(k.start, k.end, k.dir || 'none'); } catch (e) { /* (no cursor to put back) */ }
      }
    }
    if (said) say(said.text, said.bad, said.key);
  }

  return {
    init(c) {
      api = c.api;
    },
    async show() {
      bind();
      const before = data && JSON.stringify(data);
      data = await api('/api/admin/preview');
      // The 15-second refresh with nothing new: the tab stays exactly as it is.
      if (before === JSON.stringify(data) && drawnIn === POD.lang && $('pv-add')) return;
      // (Something changed while the admin was typing an invite: the form keeps what was typed.)
      redrawKeepingForm();
    },
    onLang() {
      // (What was typed and the last message stay.)
      redrawKeepingForm();
    },
  };
})();
