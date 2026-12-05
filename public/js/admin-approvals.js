/*
 * Admin → Approvals (Management) / My requests (everyone else), the approved redesign (QA #67, stage 5:
 * docs/uiux/admin-redesign-2026-11-29, money/README.md, section 4).
 * Changes a team member makes to products or money wait here until Management approves or rejects them. One line
 * says what the screen is for, then one toolbar of chips, then a card per request: who asked and their role, when,
 * what changes and the values asked for, one line for an optional note, «وافق» and «ارفض» («ارفض» asks first, in
 * the page). A transfer more than 5% over the amount due arrives here too, with a line saying what approving does.
 * Everyone else sees their own requests with what happened to each (who decided, when, Management's note) and
 * «اسحب الطلب» on one still waiting (asked in the page). No browser confirm(), prompt() or alert().
 * Server: GET /api/admin/approvals?status=pending|all, POST /api/admin/approvals/:id/approve|reject { note },
 * DELETE /api/admin/approvals/:id (the person who asked takes it back).
 * admin.js calls AdminApprovals.init({ api, access, counted }) once (counted(n): the tab's badge), then
 * show({ auto }) when the tab opens or refreshes, onLang(), reset(). Wording: js/i18n-admin-approvals.js (apv.*);
 * styles: css/admin-approvals.css (.apv-*).
 */
window.AdminApprovals = (() => {
  'use strict';

  const { esc, t } = POD;
  const $ = (id) => document.getElementById(id);
  const box = () => $('tab-approvals');
  const JSON_HEADERS = { 'Content-Type': 'application/json' };
  const PAY_ACTION = 'POST /api/admin/orders/:orderId/payments';
  const ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  let cfg = null;
  let bound = false;
  const S = {
    view: '', // Management: 'pending' (waiting first) or 'all'; the others: 'all', 'pending' or 'done'
    list: null,
    error: '',
    decided: new Map(), // id -> request decided here: stays on screen with its result until the tab is opened again
    note: {}, // id -> note typed
    msg: {}, // id -> { text, ok }
    busy: new Set(),
    asking: false, // a question is open: the 15-second refresh waits
    sig: '',
  };

  const owner = () => Boolean(cfg && cfg.access() && cfg.access().owner);
  const view = () => S.view || (owner() ? 'pending' : 'all');
  const inLang = (v) => AdminRoles.inLang(v);
  const ar = () => POD.lang === 'ar';
  // (Values someone typed come in isolates: their digits stay as typed, and a line that starts with one still reads
  // in its own words' direction, which dir="auto" would take from the typed value.)
  const dirOf = (text) => POD.textDir(text);
  const iso = (s) => `\u2068${s}\u2069`;
  // wh: the warehouse's own cards for Management (count differences, workshop gaps, waste waiting: #202), drawn by
  // js/admin-warehouse-decide.js into a box of this tab; decided on the card itself, not as a request. (#224: the box
  // sits above the chips, which count and filter only the team's requests, so «مستنية ٠» is never just above
  // warehouse cards that wait.)
  const whOn = () => owner() && Boolean(window.AdminWarehouseDecide);
  function whDraw() {
    const b = $('apv-wh');
    if (b && whOn()) window.AdminWarehouseDecide.draw(b, { api: cfg.api, onChange: whAfter }, { where: 'approvals' }).then(whAfter, () => {});
    whAfter();
  }
  // wh: the warehouse's cards count on the tab's badge, and «مفيش حاجة مستنية موافقتك» hides while they show.
  const whWaiting = () => (whOn() ? window.AdminWarehouseDecide.waiting() || 0 : 0);
  function whAfter() {
    const b = $('apv-wh');
    const empty = box() && box().querySelector('[data-ap-empty]');
    if (empty) empty.hidden = Boolean(b && !b.hidden && b.innerHTML.trim());
    if (S.list && cfg.counted && whOn() && window.AdminWarehouseDecide.waiting() != null) cfg.counted(waitingCount());
  }
  /** «٢٩ نوفمبر، ٨:٠٣ ص» / "29 November · 8:04", Cairo time; the year only when it is not this one. */
  function when(at) {
    const d = new Date(at);
    if (!at || Number.isNaN(d.getTime())) return '';
    const loc = ar() ? 'ar-EG' : 'en-GB';
    const zone = { timeZone: 'Africa/Cairo' };
    try {
      const year = (x) => x.toLocaleDateString('en-GB', { ...zone, year: 'numeric' });
      const day = d.toLocaleDateString(loc, { ...zone, day: 'numeric', month: 'long', ...(year(d) === year(new Date()) ? {} : { year: 'numeric' }) });
      return `${day}${POD.sep()}${d.toLocaleTimeString(loc, { ...zone, hourCycle: 'h12', hour: 'numeric', minute: '2-digit' })}`;
    } catch (e) {
      return AdminRoles.cairoTime(at);
    }
  }
  const roleNames = (roles) => (roles || []).filter((r) => AdminRoles.ROLES.includes(r)).map((r) => t('role.' + r)).join(ar() ? '، ' : ', ');
  /** The shared password's sign-in is «الإدارة», never its id. */
  const person = (p) => (!p ? '' : p.id === 'owner' ? t('role.owner') : p.name || '');
  // (Still to decide: waiting ones, and ones that failed when approved: those can be approved again or refused.)
  const open = (a) => a.status === 'pending' || a.status === 'failed' || a.status === 'applying';
  const stateOf = (a) => (['pending', 'approved', 'rejected', 'cancelled', 'failed'].includes(a.status) ? a.status : 'pending');
  const TAG = { pending: 'amber', approved: 'green', rejected: 'red', cancelled: '', failed: 'red' };
  /** Waiting ones first, then the newest. */
  const order = (a, b) => (open(a) !== open(b) ? (open(a) ? -1 : 1) : String(b.at || '').localeCompare(String(a.at || '')));
  function all() {
    const list = (S.list || []).map((a) => S.decided.get(a.id) || a);
    // Decided here while "Waiting" is shown: kept on screen with the result.
    for (const [id, a] of S.decided) if (!list.some((x) => x.id === id)) list.push(a);
    return list.sort(order);
  }
  /** The requests under the open chip. (Management's chips ask the server; the others' sort their own list.) */
  function shown() {
    const list = all();
    if (owner() || view() === 'all') return list;
    return list.filter((a) => S.decided.has(a.id) || (view() === 'pending' ? open(a) : !open(a)));
  }
  const waitingCount = () => all().filter(open).length + whWaiting(); // wh: + the warehouse's cards

  // ---------- Words ----------
  /**
   * A line the server wrote, safe to put in the page: an order number reads left to right and without «#», and on
   * the Arabic page no «·» or long dash stands between its parts (next to a number a raised dot reads as a zero).
   */
  const said = (s) => esc(ar() ? String(s).replace(/ [·—] /g, '، ') : String(s)).replace(/#?(POD-\d+)/g, '<bdi dir="ltr" class="apv-ord">$1</bdi>');
  /** The same line as plain words, for a question's text. */
  function plain(s) {
    const x = String(s == null ? '' : s).replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/#(POD-\d+)/g, '$1');
    return (ar() ? x.replace(/ [·—] /g, '، ') : x).trim();
  }
  const summaryOf = (a) => inLang(a.summary) || inLang(a.label) || '';
  const amountOf = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
  /** A transfer a team member typed that is more than 5% over the amount due (anything less counts at once). */
  const isPay = (a) => a.action === PAY_ACTION;
  /** What the server says about such a transfer, when it does: { due, extra } as amounts. */
  const payFacts = (a) => {
    const p = a.pay && typeof a.pay === 'object' ? a.pay : {};
    return { amount: amountOf(p.amount) || amountOf(a.details && a.details.amount), due: amountOf(p.due), extra: amountOf(p.extra) };
  };

  // ---------- Drawing ----------
  function changesHtml(a) {
    const rows = [];
    const pay = isPay(a) ? payFacts(a) : null;
    // (The transfer's two amounts side by side, when the server sends what was due.)
    if (pay && pay.due && pay.amount) rows.push([t('apv.pay.due'), esc(POD.money(pay.due))], [t('apv.pay.got'), esc(POD.money(pay.amount))]);
    for (const c of Array.isArray(a.changes) ? a.changes : []) {
      if (pay && pay.due && pay.amount && c.field && c.field.en === 'amount') continue;
      // Each value keeps its own direction inside the line; the old value first when the server sends it.
      const value = inLang(c.value);
      const from = c.from === undefined || c.from === null ? '' : inLang(c.from);
      const now = `<bdi dir="${dirOf(value)}">${esc(value)}</bdi>`;
      rows.push([inLang(c.field), from && from !== value ? esc(t('apv.fromTo', { from: '\u0001', to: '\u0002' })).replace('\u0001', `<bdi class="apv-old" dir="${dirOf(from)}">${esc(from)}</bdi>`).replace('\u0002', now) : now]);
    }
    return rows.length ? `<dl class="apv-dl">${rows.map(([k, v]) => `<div><dt>${esc(k)}:</dt> <dd>${v}</dd></div>`).join(' ')}</dl>` : '';
  }
  function payNoteHtml(a) {
    if (!isPay(a) || !open(a)) return '';
    const { amount, extra } = payFacts(a);
    const text = !owner() ? t('apv.pay.mine')
      : !amount ? t('apv.pay.ownerPlain')
        : extra ? t('apv.pay.ownerExtra', { amount: POD.money(amount), extra: POD.money(extra) })
          : t('apv.pay.owner', { amount: POD.money(amount) });
    return `<p class="na-note warn apv-pay" role="note">${esc(text)}</p>`;
  }
  // wh: card 22 (Management, 4 Dec 2026): a receipt note's correction says what his yes does, in grey, to Management only.
  // (Every number 0: that line's words wait for their picture, so none is shown.)
  const WH_FIX = 'POST /api/admin/warehouse/receipts/:id/fix'; // wh:
  function whFixHtml(a) { // wh:
    if (a.action !== WH_FIX || !open(a) || !owner()) return ''; // wh:
    const d = a.details && typeof a.details === 'object' ? a.details : {}; // wh:
    if (typeof d.no !== 'string' || !Array.isArray(d.lines) || !d.lines.some((l) => l && typeof l.qty === 'number' && l.qty > 0)) return ''; // wh:
    return `<p class="na-note apv-whfix" role="note">${esc(t('wh.fix.yesMeans', { no: `⁦${d.no}⁩`, name: iso((a.by && a.by.name) || '') }))}</p>`; // wh:
  } // wh:
  function decidedHtml(a) {
    const st = stateOf(a);
    const status = t('apv.st.' + st);
    // (Taken back by the person who asked: no "by".)
    const by = a.decidedBy && !(st === 'cancelled' && a.by && a.decidedBy.id === a.by.id) ? person(a.decidedBy) : '';
    const at = when(a.decidedAt);
    // (The name in its own direction: "Nour نور" next to the date stays in one piece.)
    const line = by ? t('apv.decidedBy', { status, name: iso(by), when: at }) : at ? t('apv.decidedAt', { status, when: at }) : '';
    const note = inLang(a.note);
    const error = inLang(a.error);
    const detail = inLang(a.detail);
    return `${line ? `<p class="apv-decided">${esc(line)}</p>` : ''}
      ${note ? `<p class="na-note apv-reply" dir="auto">${esc(t('apv.reply', { note: iso(note) }))}</p>` : ''}
      ${error ? `<p class="na-note bad apv-error" dir="auto">${esc(t('apv.why', { error: iso(error) }))}</p>` : ''}
      ${detail ? `<p class="apv-detail" dir="${dirOf(detail)}">${esc(detail)}</p>` : ''}`;
  }
  function actsHtml(a) {
    if (!open(a)) return '';
    const id = esc(a.id);
    const busy = S.busy.has(a.id) ? 'disabled' : '';
    if (!owner()) return `<div class="apv-acts"><button class="btn btn-sm" type="button" data-ap-act="cancel" data-ap-id="${id}" ${busy}>${esc(t('apv.withdraw'))}</button></div>`;
    const name = (a.by && a.by.name) || '';
    return `
      <div class="apv-decide">
        <input type="text" id="ap-note-${id}" data-ap-note="${id}" maxlength="500" dir="auto" autocomplete="off" aria-label="${esc(name ? t('apv.note', { name }) : t('apv.noteAny'))}" placeholder="${esc(name ? t('apv.notePh', { name }) : t('apv.noteAny'))}" value="${esc(S.note[a.id] || '')}">
        <button class="btn btn-primary" type="button" data-ap-act="approve" data-ap-id="${id}" ${busy}>${ICON.check}<span>${esc(t('apv.approve'))}</span></button>
        <button class="btn" type="button" data-ap-act="reject" data-ap-id="${id}" ${busy}>${ICON.x}<span>${esc(t('apv.reject'))}</span></button>
      </div>`;
  }
  function cardHtml(a) {
    const st = stateOf(a);
    const summary = summaryOf(a) || a.action || '';
    const changes = changesHtml(a);
    // (Older answers: the details as one text.)
    const details = changes ? '' : inLang(a.details);
    const m = S.msg[a.id];
    const roles = roleNames(a.roles);
    const thumb = a.thumb && /^data:image\/webp;base64,/.test(a.thumb)
      ? `<button type="button" class="apv-thumb-btn" data-ap-zoom aria-pressed="false" title="${esc(t('apv.photoZoom'))}"><img class="apv-thumb" src="${esc(a.thumb)}" alt="${esc(t('apv.photoAlt'))}" loading="lazy"></button>` : '';
    const pics = Array.isArray(a.pics) && a.pics.length
      ? `<div class="apv-pics">${a.pics.filter((p) => p && /^\/(library-upload|api\/shares|catalog-photos|files\/designs|photo-shoot-pics)\//.test(p.url)).map((p) => `<figure class="apv-pic"><img src="${esc(p.url)}" alt="${esc(inLang(p.name) || t('apv.photoAlt'))}" loading="lazy"><figcaption dir="auto">${esc(inLang(p.name) || '')}</figcaption></figure>`).join('')}</div>` : '';
    return `
      <article class="na-card apv-card apv-${st}" id="ap-${esc(a.id)}" data-ap="${esc(a.id)}" data-ap-st="${st}">
        <div class="apv-head">
          <span class="na-tag ${TAG[st]}">${esc(t('apv.st.' + st))}</span>
          ${owner() ? `<b dir="auto">${esc((a.by && a.by.name) || '')}</b>${roles ? ` <span class="apv-role">${esc(roles)}</span>` : ''}` : ''}
          <span class="apv-when">${esc(t('apv.sentAt', { when: when(a.at) }))}</span>
        </div>
        <div class="apv-body">
          <p class="apv-sum" dir="${dirOf(summary)}">${said(summary)}</p>
          ${a.changedSince && open(a) ? `<p class="na-note warn apv-changed" role="note">${esc(t('apv.changedSince'))}</p>` : ''}
          ${thumb}${pics}${changes}
          ${details ? `<div class="apv-details" dir="${dirOf(details)}">${esc(details)}</div>` : ''}
          ${payNoteHtml(a)}
          ${whFixHtml(a) /* wh: card 22 */}
          ${st !== 'pending' ? decidedHtml(a) : ''}
        </div>
        ${actsHtml(a)}
        ${m ? `<p class="na-note ${m.ok ? 'ok' : 'bad'} apv-msg" aria-live="polite">${esc(m.text)}</p>` : ''}
      </article>`;
  }
  function chipsHtml() {
    const own = owner();
    const list = all();
    const waiting = list.filter(open).length;
    const chip = (v, n) => `<button type="button" class="na-chip${view() === v ? ' on' : ''}" data-ap-view="${v}" aria-pressed="${view() === v}">${esc(t('apv.f.' + v))}${n === undefined ? '' : `<small>${esc(POD.num(n))}</small>`}</button>`;
    return own ? chip('pending', waiting) + chip('all') : chip('pending', waiting) + chip('done', list.length - waiting) + chip('all');
  }
  function emptyHtml() {
    const key = owner() ? (view() === 'pending' ? 'pending' : 'all') : all().length ? 'filter' : 'mine';
    return `<div class="na-empty apv-empty" data-ap-empty="${key}"><b>${esc(t('apv.none.' + key))}</b> <span>${esc(t(`apv.none.${key}Sub`))}</span></div>`;
  }
  function render() {
    const el = box();
    if (!el) return;
    // (A note being typed stays where the cursor is.)
    const typing = document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset.apNote !== undefined ? document.activeElement : null;
    const keep = typing ? { id: typing.id, at: typing.selectionStart } : null;
    const list = shown();
    el.innerHTML = `
      <p class="apv-lead">${esc(t(owner() ? 'apv.lead' : 'apv.leadMine'))}</p>
      ${whOn() ? '<div id="apv-wh" hidden></div>' : ''}
      <div class="na-toolbar apv-toolbar"><div class="na-chips" role="group" aria-label="${esc(t('apv.chips'))}">${chipsHtml()}</div></div>
      ${S.error ? `<p class="na-note bad apv-load-error" role="alert">${esc(S.error)}</p>` : ''}
      ${!S.list && !S.error ? `<p class="na-note apv-loading">${esc(t('pm.loading'))}</p>`
        : list.length ? `<div class="apv-list">${list.map(cardHtml).join('')}</div>` : S.list ? emptyHtml() : ''}`;
    S.sig = JSON.stringify(S.list);
    whDraw();
    const again = keep && $(keep.id);
    if (again) {
      again.focus({ preventScroll: true });
      try { again.setSelectionRange(keep.at, keep.at); } catch (e) { /* not a text box */ }
    }
  }

  // ---------- Server ----------
  async function load() {
    const status = owner() ? view() : 'all';
    try {
      const r = await cfg.api(`/api/admin/approvals?status=${status}`);
      S.list = Array.isArray(r && r.approvals) ? r.approvals : [];
      S.error = '';
    } catch (e) {
      if (e.status === 401) throw e;
      S.error = e.message;
    }
    if (S.list && cfg.counted) cfg.counted(waitingCount());
  }
  /** The dashboard's in-page question (js/admin-coupons.js): 'ok' or null. */
  async function ask(q) {
    if (!window.AdminCoupons || !AdminCoupons.ask) return null;
    S.asking = true;
    try {
      return await AdminCoupons.ask({ ...q, cancel: t('apv.keep') });
    } finally {
      S.asking = false;
    }
  }
  /** «ارفض» and «اسحب الطلب» ask first, in the page; «وافق» does not. */
  async function sure(a, what) {
    if (what === 'approve') return true;
    const summary = plain(summaryOf(a) || a.action || '');
    const note = (S.note[a.id] || '').trim();
    const q = what === 'reject'
      ? { title: t('apv.rejectAsk'), text: t(note ? 'apv.rejectTextNote' : 'apv.rejectText', { summary, name: (a.by && a.by.name) || '' }), ok: t('apv.rejectOk'), danger: true }
      : { title: t('apv.withdrawAsk'), text: t('apv.withdrawText', { summary }), ok: t('apv.withdrawOk') };
    const yes = (await ask(q)) === 'ok';
    if (!yes) {
      const back = box() && box().querySelector(`[data-ap-act="${what}"][data-ap-id="${CSS.escape(a.id)}"]`);
      if (back) back.focus({ preventScroll: true });
    }
    return yes;
  }
  /** The line under a card after it was decided here. */
  function doneMsg(a, next, result) {
    if (next.status === 'failed') return { text: t('apv.done.failed', { error: inLang(next.error) || '—' }), ok: false };
    if (next.status === 'rejected') return { text: t('apv.done.rejected'), ok: true };
    if (next.status !== 'approved') return { text: t('apv.done.cancelled'), ok: true };
    // (An approved transfer: the order is paid, and what is over the amount due is the customer's credit.)
    if (isPay(a) && result && result.status === 'paid') {
      const extra = amountOf(result.extra);
      return { text: extra ? t('apv.done.paidExtra', { extra: POD.money(extra) }) : t('apv.done.paid'), ok: true };
    }
    return { text: t('apv.done.approved'), ok: true };
  }
  async function act(id, what) {
    const a = all().find((x) => x.id === id);
    if (!a || S.busy.has(id) || S.asking || !open(a)) return;
    if (!(await sure(a, what))) return;
    if (S.busy.has(id)) return;
    const note = (S.note[id] || '').trim();
    S.busy.add(id);
    S.msg[id] = { text: t('apv.working'), ok: true };
    render();
    try {
      const r = what === 'cancel'
        ? await cfg.api(`/api/admin/approvals/${encodeURIComponent(id)}`, { method: 'DELETE' })
        : await cfg.api(`/api/admin/approvals/${encodeURIComponent(id)}/${what}`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify(note ? { note } : {}) });
      const next = (r && r.approval) || { ...a, status: what === 'approve' ? 'approved' : what === 'reject' ? 'rejected' : 'cancelled' };
      S.decided.set(id, { ...a, ...next });
      delete S.note[id];
      // After approving: live now, or approved but it failed (with the reason).
      S.msg[id] = doneMsg(a, next, r && r.result);
    } catch (e) {
      if (e.status !== 401) S.msg[id] = { text: e.message, ok: false };
      // Already decided by someone else ("the list is up to date now"): the list is asked again at once, so the
      // card shows what was decided and the count is right (it waited for the next refresh: QA 25 Nov).
      if (e.status === 409) {
        try {
          await load();
          let now = (S.list || []).find((x) => x.id === id);
          // (The "Waiting" view no longer lists it: found among all of them, so the card stays with its result and
          // the "Already decided by …" line instead of vanishing. QA 25 Nov.)
          if (!now) {
            const every = await cfg.api('/api/admin/approvals?status=all').catch(() => null);
            now = ((every && every.approvals) || []).find((x) => x.id === id);
          }
          if (now && now.status !== 'pending') S.decided.set(id, { ...a, ...now });
          else if (!now) S.decided.set(id, a);
        } catch (err) { /* the 15-second refresh tries again */ }
      }
    }
    S.busy.delete(id);
    render();
    if (cfg.counted) cfg.counted(waitingCount());
  }

  function bind() {
    const el = box();
    if (!el || bound) return;
    bound = true;
    el.addEventListener('click', (e) => {
      const v = e.target.closest('[data-ap-view]');
      if (v) {
        if (v.dataset.apView === view()) return;
        S.view = v.dataset.apView;
        S.decided.clear();
        S.msg = {};
        // (The others' chips sort the list they already have; Management's ask the server.)
        if (!owner()) {
          render();
          const on = el.querySelector('.na-chip.on');
          if (on) on.focus({ preventScroll: true });
          return;
        }
        S.list = null;
        render();
        const on = el.querySelector('.na-chip.on');
        if (on) on.focus({ preventScroll: true });
        load().then(render).catch(() => {});
        return;
      }
      // A waiting photo: tap to see it bigger, tap again for the small one.
      const z = e.target.closest('[data-ap-zoom]');
      if (z) {
        z.setAttribute('aria-pressed', String(z.classList.toggle('big')));
        return;
      }
      const b = e.target.closest('[data-ap-act]');
      if (b) act(b.dataset.apId, b.dataset.apAct);
    });
    el.addEventListener('input', (e) => {
      const id = e.target.dataset && e.target.dataset.apNote;
      if (id) S.note[id] = e.target.value;
    });
  }

  return {
    init(c) {
      cfg = c;
      bind();
    },
    async show({ auto = false } = {}) {
      bind();
      // (A note being typed, a question open or a request on its way: the 15-second refresh leaves the tab as it is.)
      const el = box();
      const typing = el && el.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      if (auto && (typing || S.asking || S.busy.size)) return;
      // Opened again: what was decided before is read from the server like the rest.
      if (!auto) {
        S.decided.clear();
        S.msg = {};
      }
      await load();
      if (auto && JSON.stringify(S.list) === S.sig) { whDraw(); return; }
      render();
    },
    onLang() {
      if (box() && (S.list || S.error)) render();
    },
    reset() {
      S.view = '';
      S.list = null;
      S.error = '';
      S.decided.clear();
      S.note = {};
      S.msg = {};
      S.busy.clear();
      S.asking = false;
      S.sig = '';
      if (window.AdminWarehouseDecide) window.AdminWarehouseDecide.reset();
      if (box()) box().innerHTML = '';
    },
  };
})();
