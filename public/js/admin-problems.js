/*
 * Admin → «مشاكل العملاء» / "Customer problems" (#tab-problems; Get help, owner's option B, 29 Nov 2026: the
 * "Management" screen of the approved design). A customer reports a problem with an order they received (the item or
 * the whole order, what happened, photos, a note); here Management sees the reports and acts on them.
 *
 *  - A list (chips «مفتوحة» new + looking, with a count, and «اتحلت») beside the open report: on a computer the report
 *    sits next to the list; on a phone it opens full screen in the dashboard's shared side panel (.na-panel).
 *  - The report: the order and the customer, the delivery day and whether it is still within the 7 days, what happened
 *    and the customer's note, the design they approved next to their own photos (each opens large in the dashboard's
 *    .na-zoom viewer), the messages, and a reply that shows on the customer's page.
 *  - For those with orders.work (owner, 30 Nov 2026: issue #90): «رد على واتساب» first, the main button in the site's
 *    WhatsApp style (wa.me with the order and the item already typed; the customer was told we reply there within a
 *    working day), «اعملها تاني» (asks first; the item goes back to Production with what happened as its reason, its
 *    spoiled materials recorded as waste; then the report is solved), «رجّع فلوس» (with `payments`: the Orders screen's
 *    refund; a team member's refund waits for Management and the report stays open) and, last, the quiet link «اقفلها
 *    من غير إجراء»: it asks why in the dashboard's own dialog (one of four reasons; a note with «حاجة تانية»), and the
 *    reason is kept in the report's history and the activity log. Opening a new report marks it «بنراجعها» so the
 *    customer sees we're on it. Everyone else sees the report read-only. After each action: the screen is drawn again
 *    first, then the toast.
 *  - The menu's «مشاكل العملاء» carries how many reports are open (#prb-count, made here): Today's card says the same.
 *
 * admin.js calls init({ api, ask, toast, can, access, go }) once, show({ auto }) when the tab opens and every 15 s
 * (count() while another screen is open: the badge), onLang() on a language switch and reset() on signing out. The server side: src/app.js ("Get help"): GET
 * /api/admin/problems, PATCH /api/admin/orders/:orderId/problems/:pid, the photos behind the sign-in. The pure helpers at
 * the top need no page; the views need POD only (test/admin-problems.test.js).
 */
window.AdminProblems = (() => {
  'use strict';

  // ==================== Pure helpers (no page, no POD) ====================
  const KINDS = ['print', 'damaged', 'wrong', 'missing', 'other'];
  const ENDS = ['remade', 'refunded', 'none'];
  const STATUSES = ['new', 'looking', 'solved'];
  const CHIPS = ['open', 'solved'];
  /** Why a report is closed with nothing done (the server's own list): one is needed, a note with 'other'. */
  const CLOSE_WHY = ['whatsapp', 'customerOk', 'notOurs', 'other'];
  /** What the close dialog still needs: 'pick' (no reason chosen), 'noteNeeded' («حاجة تانية» with no note) or ''. */
  const closeMissing = (v) => (!v || !CLOSE_WHY.includes(v.reason) ? 'pick' : v.reason === 'other' && !String(v.note || '').trim() ? 'noteNeeded' : '');
  /** Arabic-Indic and Persian digits as 0-9. */
  const latin = (s) => String(s == null ? '' : s)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
  /**
   * A phone number as wa.me wants it: an Egyptian mobile in any form (01…, 1…, +20 1…, 0020 1…, ٠١…) as 201…; a number
   * with another country's code as it is; '' for anything else (a landline, a typo): no WhatsApp button then.
   */
  function waNumber(phone) {
    const d = latin(phone).replace(/[\s\-().​-‏‪-‮⁠-⁩ ]/g, '');
    let m = /^(?:\+|00)?(?:20)?0?(1[0125]\d{8})$/.exec(d);
    if (m) return `20${m[1]}`;
    m = /^(?:\+|00)([1-9]\d{7,14})$/.exec(d);
    if (m && !m[1].startsWith('20')) return m[1];
    return '';
  }
  /** The WhatsApp link to the customer with `text` already typed, or '' (see waNumber). */
  const waLink = (phone, text) => {
    const n = waNumber(phone);
    return n ? `https://wa.me/${n}?text=${encodeURIComponent(String(text || ''))}` : '';
  };
  const statusOf = (p) => (p && STATUSES.includes(p.status) ? p.status : 'new');
  const isOpen = (p) => statusOf(p) !== 'solved';
  /** The list for a chip: «مفتوحة» (new and looking) or «اتحلت», as the server sent it (newest first). */
  const filterProblems = (list, chip) => (list || []).filter((p) => (chip === 'solved' ? !isOpen(p) : isOpen(p)));
  /** How many of each (the chips' count; the server's own counts are the same once a change is put in). */
  function countsOf(list) {
    const c = { new: 0, looking: 0, solved: 0, open: 0 };
    for (const p of list || []) { c[statusOf(p)] += 1; if (isOpen(p)) c.open += 1; }
    return c;
  }
  /** Opening this report marks it «بنراجعها»: a new one, opened by someone who works on orders. */
  const marksLooking = (p, canWork) => Boolean(canWork && p && statusOf(p) === 'new');
  /** Why the item is made again, as Production and the waste line see it: «what happened: the customer's note». */
  function redoReason(kindLabel, note) {
    const n = String(note == null ? '' : note).replace(/\s+/g, ' ').trim();
    return (n ? `${kindLabel}: ${n}` : String(kindLabel || '')).slice(0, 300);
  }
  /**
   * An amount read exactly as typed (as the Orders screen reads a refund): Arabic or Western digits, one decimal mark
   * ("." "," or "٫"), at most two decimals; anything else NaN (refused, never guessed).
   */
  const exactAmount = (v) => {
    // (The dashboard's one rule for a comma, js/amount-text.js: "1,250" is 1250, "1,5" is 1.5. QA #76.)
    const A = (typeof window !== 'undefined' && window.POD_AMOUNT) || (typeof require === 'function' ? require('./amount-text.js') : null);
    const x = A ? A.amountText(latin(v)) : null;
    return x !== null && /^\d{1,7}(\.\d{1,2})?$/.test(x) ? Number(x) : NaN;
  };
  const cairoYear = (d) => {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric' }).format(d); } catch (e) { return String(d.getUTCFullYear()); }
  };
  /** A moment in Cairo's time, short: "29 Nov, 14:05" / «٢٩ نوفمبر، ٢:٠٥ م» (with the year when it isn't this year). */
  function whenText(iso, lang = 'ar', now = new Date()) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    const year = cairoYear(d) !== cairoYear(now);
    try {
      return d.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), hour: 'numeric', minute: '2-digit' });
    } catch (e) { return d.toISOString(); }
  }
  /** The day a moment falls on in Cairo: "29 Nov" / «٢٩ نوفمبر» (with the year when it isn't this year). */
  function dayText(iso, lang = 'ar', now = new Date()) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    const year = cairoYear(d) !== cairoYear(now);
    try {
      return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
    } catch (e) { return d.toISOString().slice(0, 10); }
  }
  /**
   * The steps after the report itself (looking, solved…): [{ status, at, by, end }]; one closed with nothing done also
   * has why ({ reason, note }).
   */
  function laterSteps(p) {
    const list = ((p && p.history) || []).filter((h) => h && STATUSES.includes(h.status));
    return list.slice(list.length && list[0].status === 'new' ? 1 : 0).map((h) => ({
      status: h.status, at: h.at || '', by: h.by || '',
      end: h.status === 'solved' ? (ENDS.includes(h.resolution) ? h.resolution : ENDS.includes(p.resolution) ? p.resolution : 'none') : '',
      ...(h.status === 'solved' && CLOSE_WHY.includes(h.reason) ? { reason: h.reason, note: String(h.note || '') } : {}),
    }));
  }
  const helpers = { KINDS, ENDS, STATUSES, CHIPS, CLOSE_WHY, closeMissing, latin, waNumber, waLink, statusOf, isOpen, filterProblems, countsOf, marksLooking, redoReason, exactAmount, whenText, dayText, laterSteps };

  // ==================== Words and pieces of the page (POD, no DOM) ====================
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s == null ? '' : s);
  const SEP = () => P().sep();
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const money = (n) => P().money(round2(n));
  const isAmount = (v) => Boolean(window.AdminRoles && window.AdminRoles.isAmount(v));
  /** The order as the rest of the dashboard writes it ("POD-1004": All orders, Production, search), kept in its own
   *  direction inside a line of the other one (QA #77). */
  const orderRef = (n) => (n ? `⁦${n}⁩` : '');
  /** To the customer (the WhatsApp text): "#1004" / «#١٠٠٤», as their own pages say it. */
  const customerRef = (n) => (n ? `⁦#${P().orderNo(n)}⁩` : '');
  const kindLabel = (kind) => t(`prb.kind.${KINDS.includes(kind) ? kind : 'other'}`);
  /** The item in words: its product, colour and size ("Mug، White، 11 oz"); «الطلب كله» for the whole order. */
  function itemWords(item) {
    if (!item) return t('prb.wholeOrder');
    const one = !(Array.isArray(item.quantities) && item.quantities.length > 1);
    return [P().tr(item.productName), one && item.color ? P().tr(item.color.name) : '', one && item.size ? P().tr(item.size.label) : ''].filter(Boolean).join(SEP());
  }
  /** Who wrote or did it ("owner" is the emergency sign-in's id). */
  const whoName = (by) => (!by ? '' : by === 'owner' ? t('me.emergencyName') : by === 'system' ? t('ord.bySystem') : String(by));

  const ICONS = {
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  /** The status as a pill: new (the accent), looking (amber), solved (green). */
  function statusPill(p) {
    const st = statusOf(p);
    return `<span class="na-tag ${st === 'new' ? 'prb-new' : st === 'looking' ? 'amber' : 'green'}" data-prb-status="${st}">${esc(t(`prb.st.${st}`))}</span>`;
  }
  // (Made again: where the new piece is until it reaches the customer, not just "made again". QA #80.)
  const againWords = (a) => (a.state === 'shipped' ? t('prb.again.shipped', { date: P().date(a.shippedAt) }) : a.state === 'delivered' ? t('prb.again.delivered', { date: P().date(a.deliveredAt) }) : t(a.state === 'ready' ? 'prb.again.ready' : 'prb.again.making'));
  const endWords = (p) => (statusOf(p) !== 'solved' ? '' : p.resolution === 'remade' && p.again ? againWords(p.again) : t(`prb.end.${ENDS.includes(p.resolution) ? p.resolution : 'none'}`));

  /** One row of the list. ctx: { open } (this report is the one shown). */
  function rowHtml(p, ctx = {}) {
    const item = p.item;
    const shot = item && (item.sides || []).find((s) => s && s.previewUrl);
    const name = (p.customer && p.customer.name) || '';
    const end = endWords(p);
    return `<button type="button" class="na-row prb-row${ctx.open ? ' is-open' : ''}" data-prb-open="${esc(p.id)}"${ctx.open ? ' aria-current="true"' : ''}>
      <span class="prb-thumb">${shot ? `<img src="${esc(shot.previewUrl)}" alt="" loading="lazy">` : I('box')}</span>
      <span class="prb-main">
        <span class="prb-top"><b class="prb-no">${esc(orderRef(p.orderNo))}</b> <bdi dir="auto" class="prb-name">${esc(name)}</bdi></span>
        <small class="prb-said"><bdi dir="auto">${esc(itemWords(item))}</bdi>${p.pieces && p.pieces.length && window.AskPieces ? `${esc(SEP())}<bdi dir="auto">${esc(AskPieces.listText(p.pieces))}</bdi>` : ''}${esc(SEP())}${esc(kindLabel(p.kind))}</small>
        <small class="prb-when">${esc(whenText(p.at, P().lang))}</small>
      </span>
      <span class="prb-state">${statusPill(p)}${end ? `<small class="prb-end">${esc(end)}</small>` : ''}</span>
    </button>`;
  }

  /**
   * The open report: its head, its cards and (orders.work) its buttons, the same markup beside the list and in the
   * phone's panel. ctx: { work (orders.work), pay (payments), draft (the reply being typed), blob(url) (a customer's
   * photo already read, as a local picture, or ''), go (the order can be opened in Orders) }.
   */
  function reportHtml(p, ctx = {}) {
    const lang = P().lang;
    const item = p.item;
    const c = p.customer || {};
    const n = orderRef(p.orderNo);
    const solved = statusOf(p) === 'solved';
    const what = itemWords(item);
    const delivered = p.deliveredAt
      ? `${esc(dayText(p.deliveredAt, lang))} <span class="na-tag ${p.withinDays ? 'green' : 'amber'}" data-prb-days>${esc(t(p.withinDays ? 'prb.within' : 'prb.past'))}</span>`
      : `<span class="muted">${esc(t('prb.notDelivered'))}</span>`;
    const facts = `<section class="prb-card" data-prb-facts><dl class="prb-spec">
        <dt>${esc(t('prb.d.order'))}</dt><dd><b>${esc(n)}</b>${ctx.go ? ` <button type="button" class="link-btn prb-link" data-prb="order">${esc(t('prb.openOrder'))}</button>` : ''}</dd>
        <dt>${esc(t('prb.d.customer'))}</dt><dd><bdi dir="auto">${esc(c.name || '')}</bdi>${c.phone ? `<br><a href="tel:${esc(latin(c.phone).replace(/[^\d+]/g, ''))}" dir="ltr" data-prb-phone>${esc(c.phone)}</a>` : ''}</dd>
        <dt>${esc(t('prb.d.item'))}</dt><dd><bdi dir="auto">${esc(what)}</bdi></dd>
        ${p.pieces && p.pieces.length && window.AskPieces ? `<dt>${esc(t('prb.d.pieces'))}</dt><dd><bdi dir="auto">${esc(AskPieces.listText(p.pieces))}</bdi></dd>` : ''}
        <dt>${esc(t('prb.d.delivered'))}</dt><dd>${delivered}</dd>
      </dl></section>`;
    const happened = `<section class="prb-card" data-prb-what><h3>${esc(t('prb.what'))}</h3>
        <p class="prb-kind"><b>${esc(kindLabel(p.kind))}</b></p>
        ${p.note ? `<p class="prb-note" dir="auto">${esc(p.note)}</p>` : `<p class="muted prb-nonote">${esc(t('prb.noNote'))}</p>`}</section>`;
    // The design the customer approved beside their photos (each opens large).
    const shots = item ? (item.sides || []).filter((s) => s && s.previewUrl) : [];
    const urls = JSON.stringify(shots.map((s) => s.previewUrl));
    const title = item ? P().tr(item.productName) : '';
    const design = item ? `<div class="prb-col" data-prb-design><h3>${esc(t('prb.design'))}</h3>${shots.length
      ? `<div class="prb-pics">${shots.map((s, k) => `<button type="button" class="prb-pic" data-zoom-open="${esc(urls)}" data-zoom-at="${k}" data-zoom-title="${esc(title)}" aria-label="${esc(t('job.enlargeAria'))}${shots.length > 1 ? ` (${esc(P().tr(s.name))})` : ''}"><img src="${esc(s.previewUrl)}" alt=""></button>`).join('')}</div>`
      : '<p class="muted">—</p>'}</div>` : '';
    const photos = p.photos || [];
    const blob = typeof ctx.blob === 'function' ? ctx.blob : () => '';
    const got = photos.map((ph) => blob(ph.url));
    const all = photos.length && got.every(Boolean) ? ` data-zoom-open="${esc(JSON.stringify(got))}"` : '';
    const theirs = `<div class="prb-col" data-prb-theirs><h3>${esc(t('prb.photos'))}</h3>${photos.length
      ? `<div class="prb-pics" data-prb-photos>${photos.map((ph, k) => `<button type="button" class="prb-pic" data-prb-photo="${esc(ph.url)}" data-zoom-at="${k}" data-zoom-title="${esc(t('prb.photos'))}" aria-label="${esc(t('prb.photoAria', { n: P().num(k + 1) }))}"${all}><img alt="" data-prb-src="${esc(ph.url)}"${got[k] ? ` src="${esc(got[k])}"` : ''}></button>`).join('')}</div>`
      : `<p class="muted">${esc(t('prb.noPhotos'))}</p>`}</div>`;
    const compare = `<section class="prb-card prb-compare${item ? '' : ' one'}">${design}${theirs}</section>`;
    // The messages (the customer's and ours) and the reply box.
    const notes = (p.notes || []).map((x) => {
      const mine = x.by === 'shop';
      const who = mine ? whoName(x.byName) || t('prb.fromShop') : c.name || t('prb.d.customer');
      return `<li class="prb-msg ${mine ? 'shop' : 'customer'}"><span class="prb-msg-who"><b><bdi dir="auto">${esc(who)}</bdi></b> <small>${esc(whenText(x.at, lang))}</small></span><p dir="auto">${esc(x.text)}</p></li>`;
    }).join('');
    const reply = ctx.work ? `<div class="prb-reply">
        <label for="prb-reply-${esc(p.id)}">${esc(t('prb.reply'))} <span class="hint">${esc(t('prb.replyHint'))}</span></label>
        <textarea id="prb-reply-${esc(p.id)}" data-prb-reply="${esc(p.id)}" rows="3" maxlength="1000" dir="auto" placeholder="${esc(t('prb.replyPh'))}">${esc(ctx.draft || '')}</textarea>
        <p class="na-note bad" data-prb-reply-err role="alert" hidden></p>
        <div class="prb-reply-acts"><button type="button" class="btn btn-primary" data-prb="reply">${esc(t('prb.send'))}</button></div>
      </div>` : '';
    const thread = `<section class="prb-card" data-prb-thread><h3>${esc(t('prb.thread'))}</h3>${notes ? `<ol class="prb-notes">${notes}</ol>` : `<p class="muted">${esc(t('prb.noNotes'))}</p>`}${reply}</section>`;
    const steps = laterSteps(p);
    // (Closed with nothing done: why, and the note, as they were given.)
    const stepWords = (s) => (s.reason && s.end === 'none' ? t('prb.h.closed', { why: t(`prb.why.${s.reason}`) }) : s.status === 'solved' ? t('prb.h.solved', { end: t(`prb.end.${s.end}`) }) : t(`prb.h.${s.status}`));
    const hist = steps.length ? `<section class="prb-card" data-prb-steps><h3>${esc(t('prb.steps'))}</h3><ol class="prb-hist">${steps.map((s) => `<li${s.reason ? ` data-prb-why="${esc(s.reason)}"` : ''}><b>${esc(stepWords(s))}</b>${esc(SEP())}${s.by ? `<bdi dir="auto">${esc(whoName(s.by))}</bdi>${esc(SEP())}` : ''}${esc(whenText(s.at, lang))}${s.note ? `<p class="prb-why-note" dir="auto">${esc(s.note)}</p>` : ''}</li>`).join('')}</ol></section>` : '';
    // What can be done (orders.work); everyone else reads it.
    let foot;
    if (ctx.work) {
      const wa = waLink(c.phone, t('prb.waText', { name: P().firstName ? P().firstName(c.name || '') : c.name || '', n: customerRef(p.orderNo), item: what }));
      // (A refund needs a paid order: one not paid yet doesn't offer it, whether the report is about an item or the
      // whole order. It read the item's payment only, so a whole-order report always offered it: QA #104.)
      const unpaid = p.orderPaid === false || Boolean(item && item.payment && item.payment.status && item.payment.status !== 'paid');
      // WhatsApp first, the main button (the site's own WhatsApp button, with its logo); the quiet close link last.
      const mid = [
        !solved && item ? `<button type="button" class="btn" data-prb="remake">${esc(t('prb.a.remake'))}</button>` : '',
        !solved && ctx.pay && !unpaid ? `<button type="button" class="btn" data-prb="refund">${esc(t('prb.a.refund'))}</button>` : '',
      ].filter(Boolean);
      const acts = [
        wa ? `<a class="btn btn-whatsapp" href="${esc(wa)}" target="_blank" rel="noopener" data-prb-wa>${esc(t('prb.a.wa'))}</a>` : `<span class="muted small prb-nowa">${esc(t('prb.noWa'))}</span>`,
        ...mid,
        !solved ? `<button type="button" class="link-btn prb-close" data-prb="none">${esc(t('prb.a.none'))}</button>` : '',
      ].filter(Boolean).join('');
      // (What the server refused, kept above the buttons until the next action: a toast alone is easy to miss. QA #104.)
      const refused = ctx.failed ? `<p class="prb-failed" role="alert" data-prb-failed>${esc(ctx.failed)}</p>` : '';
      foot = `${refused}<div class="na-actions prb-actions" data-prb-mid="${mid.length}">${acts}</div>`;
    } else {
      foot = `<div class="na-actions prb-actions prb-ro"><p class="muted small">${esc(t('prb.readOnly'))}</p></div>`;
    }
    return `<header class="na-panel-head prb-head">
        <div class="na-job-h"><h2 id="prb-h">${esc(t('prb.title', { n }))}</h2> ${statusPill(p)}</div>
        <button type="button" class="btn btn-sm na-x prb-x" data-prb="close" aria-label="${esc(t('sh.close'))}" title="${esc(t('sh.close'))}">${I('x')}</button>
        <p class="na-job-sub prb-sub">${esc(t('prb.reported', { when: whenText(p.at, lang) }))}</p>
      </header>
      <div class="na-panel-body prb-body">
        ${solved ? `<p class="na-note ok" data-prb-solved>${esc(t('prb.h.solved', { end: endWords(p) }))}</p>` : ''}
        ${facts}${happened}${compare}${thread}${hist}
      </div>
      ${foot}`;
  }
  const views = { rowHtml, reportHtml, itemWords, statusPill };

  // ==================== The page ====================
  let o = null; // { api, ask, toast, can, access, go }
  const S = {
    data: null, // GET /api/admin/problems
    err: '',
    chip: 'open',
    open: null, // the report shown (its id)
    drafts: {}, // report id -> the reply being typed (kept through a redraw)
    failed: null, // { id, text }: what the server refused on the report shown, until the next action
  };
  let drawnSig = '';
  let busy = false;
  const marking = new Set(); // reports being marked «بنراجعها»
  const blobs = new Map(); // a photo's address -> the local picture read with the sign-in
  const reading = new Set();
  let places = null; // the cash book's places (a refund's "paid back from")
  let asking = false;

  const $ = (id) => document.getElementById(id);
  const root = () => $('tab-problems');
  const panelEl = () => $('prb-panel');
  const can = (perm) => Boolean(o && o.can && o.can(perm));
  const pending = (e) => Boolean(window.AdminRoles && window.AdminRoles.isPendingError(e));
  const toast = (m, type) => (o && o.toast ? o.toast(m, type) : P().toast(m, type));
  const JSONH = () => ({ 'Content-Type': 'application/json', 'x-lang': P().lang });
  const send = (url, method, body) => o.api(url, { method, headers: JSONH(), ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const enc = encodeURIComponent;
  const isPhone = () => Boolean(window.matchMedia && window.matchMedia('(max-width: 999px)').matches);
  const typingIn = (box) => {
    const a = document.activeElement;
    return Boolean(box && a && box.contains(a) && a.matches && a.matches('input, select, textarea'));
  };
  const list = () => (S.data && Array.isArray(S.data.problems) ? S.data.problems : []);
  const byId = (id) => list().find((p) => p.id === id) || null;
  const current = () => (S.open ? byId(S.open) : null);
  const ctxFor = (p) => ({ work: can('orders.work'), pay: can('payments'), draft: S.drafts[p.id] || '', blob: (u) => blobs.get(u) || '', go: Boolean(o && o.go), failed: S.failed && S.failed.id === p.id ? S.failed.text : '' });
  /** A report changed by the server: put in its place, the counts with it. */
  function put(np) {
    if (!np || !np.id || !S.data) return;
    const i = list().findIndex((p) => p.id === np.id);
    if (i >= 0) S.data.problems[i] = np;
    S.data.counts = countsOf(list());
    badge(S.data.counts.open);
  }
  const patchProblem = (p, body) => send(`/api/admin/orders/${enc(p.orderId)}/problems/${enc(p.id)}`, 'PATCH', body);

  // ---------- The menu's badge: every open report (new and being looked at), as Today's card counts them ----------
  let openCount = 0;
  /** The badge on the menu's «مشاكل العملاء» (made once: the menu's markup is the page's own). */
  function badgeEl() {
    if (typeof document === 'undefined') return null;
    let el = $('prb-count');
    if (el) return el;
    const link = document.querySelector('#na-nav [data-tab="problems"]');
    if (!link) return null;
    el = document.createElement('span');
    el.id = 'prb-count';
    el.className = 'na-badge';
    el.hidden = true;
    link.appendChild(el);
    return el;
  }
  function badge(n) {
    if (n !== undefined) openCount = Number.isInteger(n) && n > 0 ? n : 0;
    const el = badgeEl();
    if (!el) return;
    el.hidden = !openCount;
    el.textContent = openCount && window.POD ? P().num(openCount) : '';
    el.title = openCount && window.POD ? `${t('prb.chip.open')}: ${P().num(openCount)}` : '';
  }
  /** Another screen is open: the badge alone is brought up to date. */
  async function count() {
    if (!o || !can('orders.view')) return;
    const r = await o.api('/api/admin/problems');
    badge(countsOf(r && r.problems).open);
  }

  // ---------- Drawing ----------
  const sig = () => JSON.stringify([P().lang, S.data, S.err, S.chip, S.open, can('orders.work'), can('payments')]);
  function shellHtml() {
    return `<div class="prb" data-prb-screen>
      <p class="prb-lead">${esc(t('prb.lead'))}</p>
      <div data-prb-err></div>
      <div class="na-toolbar prb-toolbar"><div class="na-chips" role="group" aria-label="${esc(t('prb.chips'))}" data-prb-chips></div></div>
      <div class="prb-cols">
        <div class="prb-listcol" data-prb-rows></div>
        <aside class="prb-report" data-prb-side></aside>
      </div>
    </div>`;
  }
  function chipsHtml() {
    const n = countsOf(list());
    return CHIPS.map((c) => `<button type="button" class="na-chip${S.chip === c ? ' on' : ''}" data-prb-chip="${c}" aria-pressed="${S.chip === c}">${esc(t(`prb.chip.${c}`))}${c === 'open' ? ` <small data-prb-count>${esc(P().num(n.open))}</small>` : ''}</button>`).join('');
  }
  function rowsHtml() {
    if (!S.data) return S.err ? '' : `<p class="na-loading">${esc(t('prb.loading'))}</p>`;
    const shown = filterProblems(list(), S.chip);
    if (!shown.length) {
      return S.chip === 'solved'
        ? `<div class="na-empty" data-prb-empty><b>${esc(t('prb.none.solved'))}</b></div>`
        : `<div class="na-empty" data-prb-empty><b>${esc(t('prb.none.open'))}</b>${esc(t('prb.none.openHint'))}</div>`;
    }
    return `<div class="na-list prb-list">${shown.map((p) => rowHtml(p, { open: p.id === S.open })).join('')}</div>`;
  }
  function drawLists() {
    const box = root();
    if (!box) return;
    if (!box.querySelector('[data-prb-screen]')) box.innerHTML = shellHtml();
    // (A row or a chip pressed keeps the keyboard after the list is drawn again.)
    const a = document.activeElement;
    const key = a && box.contains(a) && a.dataset ? (a.dataset.prbOpen ? `[data-prb-open="${CSS.escape(a.dataset.prbOpen)}"]` : a.dataset.prbChip ? `[data-prb-chip="${CSS.escape(a.dataset.prbChip)}"]` : '') : '';
    box.querySelector('[data-prb-err]').innerHTML = S.err ? `<p class="na-note bad" role="alert">${esc(S.err)}</p>` : '';
    box.querySelector('[data-prb-chips]').innerHTML = chipsHtml();
    box.querySelector('[data-prb-rows]').innerHTML = rowsHtml();
    const back = key && box.querySelector(key);
    if (back) back.focus({ preventScroll: true });
  }
  /**
   * The report into `el`. While a box in it is being typed in it is left as it is (only its status pill is brought up
   * to date), unless `force`: an action of this screen just finished. `fresh`: just opened, from the top.
   */
  function paint(el, p, { fresh = false, force = false } = {}) {
    const a = document.activeElement;
    const inside = Boolean(a && el.contains(a));
    if (!fresh && !force && inside && a.matches('input, textarea, select') && el.dataset.pid === p.id) {
      const pill = el.querySelector('[data-prb-status]');
      if (pill) pill.outerHTML = statusPill(p);
      return;
    }
    const body = el.querySelector('.na-panel-body');
    const y = body && !fresh && el.dataset.pid === p.id ? body.scrollTop : 0;
    const focusKey = !fresh && inside && a.dataset && a.dataset.prb ? a.dataset.prb : '';
    el.dataset.pid = p.id;
    el.innerHTML = reportHtml(p, ctxFor(p));
    const nb = el.querySelector('.na-panel-body');
    if (nb) nb.scrollTop = y;
    if (focusKey) {
      const f = el.querySelector(`[data-prb="${focusKey}"]`);
      if (f) f.focus({ preventScroll: true });
    }
  }
  function ensurePanel() {
    let el = panelEl();
    if (el) return el;
    const sc = document.createElement('div');
    sc.id = 'prb-panel-scrim';
    sc.className = 'na-scrim na-panel-scrim';
    sc.addEventListener('click', () => closeReport());
    el = document.createElement('aside');
    el.id = 'prb-panel';
    el.className = 'na-panel na-panel-problem prb-panel';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'prb-h');
    el.addEventListener('click', caught(onClick));
    el.addEventListener('input', onInput);
    document.body.append(sc, el);
    document.body.classList.add('na-panel-open');
    return el;
  }
  function removePanel() {
    const el = panelEl();
    const sc = $('prb-panel-scrim');
    if (!el && !sc) return;
    if (el) el.remove();
    if (sc) sc.remove();
    // (The Orders screens' own panel keeps the page from scrolling while it is open.)
    if (!$('na-panel')) document.body.classList.remove('na-panel-open');
  }
  /** The open report: beside the list on a computer, full screen in the side panel on a phone. */
  function drawReport(opts = {}) {
    const box = root();
    if (!box) return;
    const side = box.querySelector('[data-prb-side]');
    if (S.open && S.data && !byId(S.open)) S.open = null;
    const p = current();
    if (isPhone()) {
      if (side) { side.innerHTML = ''; side.classList.remove('empty'); delete side.dataset.pid; }
      if (!p || box.hidden) { removePanel(); return; }
      paint(ensurePanel(), p, opts);
      return;
    }
    removePanel();
    if (!side) return;
    if (!p) {
      side.classList.add('empty');
      delete side.dataset.pid;
      side.innerHTML = S.data && list().length ? `<p class="prb-pick">${esc(t('prb.pick'))}</p>` : '';
      return;
    }
    side.classList.remove('empty');
    paint(side, p, opts);
    fitSide();
  }
  /**
   * The report beside the list ends at the window's bottom (its buttons always in view; its cards scroll inside it):
   * from where it starts now (below the chips at first, under the top bar once the page is scrolled).
   */
  function fitSide() {
    const box = root();
    const side = box && box.querySelector('[data-prb-side]');
    if (!side) return;
    const cols = side.parentElement;
    if (box.hidden || isPhone() || side.classList.contains('empty') || !side.firstElementChild || !cols) { side.style.maxHeight = ''; return; }
    const top = Math.max(78, cols.getBoundingClientRect().top);
    side.style.maxHeight = `${Math.max(320, Math.floor(window.innerHeight - top - 16))}px`;
  }
  let fitting = 0;
  const fitSoon = () => { if (!fitting) fitting = requestAnimationFrame(() => { fitting = 0; fitSide(); }); };
  function render(opts = {}) {
    if (!root()) return;
    drawLists();
    drawReport(opts);
    drawnSig = sig();
    loadPhotos();
  }

  // ---------- The customer's photos (behind the sign-in: read with it, kept as local pictures) ----------
  const token = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
  /** Every photo button of a report opens the viewer once all its photos are read (the arrows go through them). */
  function fillZoom() {
    document.querySelectorAll('#tab-problems [data-prb-photos], #prb-panel [data-prb-photos]').forEach((group) => {
      const btns = [...group.querySelectorAll('[data-prb-photo]')];
      const got = btns.map((b) => blobs.get(b.dataset.prbPhoto));
      if (!got.length || got.some((u) => !u)) return;
      const json = JSON.stringify(got);
      btns.forEach((b) => b.setAttribute('data-zoom-open', json));
    });
  }
  async function loadPhotos() {
    const imgs = [...document.querySelectorAll('#tab-problems img[data-prb-src], #prb-panel img[data-prb-src]')];
    await Promise.all(imgs.map(async (img) => {
      const url = img.dataset.prbSrc;
      if (blobs.has(url)) {
        if (img.getAttribute('src') !== blobs.get(url)) img.src = blobs.get(url);
        return;
      }
      if (reading.has(url)) return;
      reading.add(url);
      try {
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
        if (res.ok) blobs.set(url, URL.createObjectURL(await res.blob()));
      } catch (e) { /* shown with the next drawing */ } finally { reading.delete(url); }
      // (Drawn again meanwhile: every picture of this photo gets it.)
      if (blobs.has(url)) document.querySelectorAll('#tab-problems img[data-prb-src], #prb-panel img[data-prb-src]').forEach((x) => { if (x.dataset.prbSrc === url) x.src = blobs.get(url); });
    }));
    fillZoom();
  }

  // ---------- Reading ----------
  async function load() {
    try {
      S.data = await o.api('/api/admin/problems');
      S.err = '';
      badge(countsOf(list()).open);
    } catch (e) {
      if (e.status === 401 || e.ownerOnly) throw e;
      S.err = e.message || t('prb.loadFailed');
    }
  }

  // ---------- Opening and closing a report ----------
  async function openReport(id) {
    const p = byId(id);
    if (!p) return;
    const again = S.open === id && (isPhone() ? Boolean(panelEl()) : true);
    if (S.open !== id) S.failed = null;
    S.open = id;
    drawLists();
    drawReport({ fresh: !again });
    drawnSig = sig();
    loadPhotos();
    if (isPhone() && !again) {
      const x = panelEl() && panelEl().querySelector('[data-prb="close"]');
      if (x) x.focus({ preventScroll: true });
    }
    // A new report opened by someone who works on orders: «بنراجعها», so the customer sees we're on it.
    if (!marksLooking(p, can('orders.work')) || marking.has(id)) return;
    marking.add(id);
    try {
      put(await patchProblem(p, { status: 'looking' }));
    } catch (e) {
      if (e && e.status === 401) return;
      if (!pending(e)) toast((e && e.message) || String(e), 'error');
    } finally {
      marking.delete(id);
    }
    drawLists();
    drawReport();
    drawnSig = sig();
  }
  function closeReport(refocus = true) {
    const id = S.open;
    S.open = null;
    S.failed = null;
    removePanel();
    drawLists();
    drawReport({ fresh: true });
    drawnSig = sig();
    const back = refocus && id && root() && root().querySelector(`[data-prb-open="${CSS.escape(id)}"]`);
    if (back) back.focus({ preventScroll: true });
  }

  // ---------- What Management does ----------
  /**
   * An action: `fn` talks to the server; then the list is read again and drawn, and only then `done` is said. A change
   * a team member's role sends for Management's approval was said by the dashboard already: nothing more, nothing saved.
   */
  async function act(fn, done) {
    if (busy) return;
    busy = true;
    S.failed = null;
    let ok = false;
    let failed = '';
    try {
      await fn();
      ok = true;
    } catch (e) {
      if (e && e.status === 401) { busy = false; return; }
      if (!pending(e)) failed = (e && e.message) || String(e);
    }
    try { await load(); } catch (e) { if (e && e.status === 401) { busy = false; return; } }
    if (failed && S.open) S.failed = { id: S.open, text: failed };
    render({ force: true });
    busy = false;
    if (ok) toast(Array.isArray(done) ? t(done[0], done[1]) : t(done)); // (#337: words with a count)
    else if (failed) toast(failed, 'error');
  }
  async function sendReply(btn) {
    const p = current();
    if (!p || !can('orders.work') || busy) return;
    const host = btn.closest('.prb-reply');
    const box = host && host.querySelector('[data-prb-reply]');
    const err = host && host.querySelector('[data-prb-reply-err]');
    const text = String((box && box.value) || '').trim();
    if (!text) {
      if (err) { err.textContent = t('prb.replyEmpty'); err.hidden = false; }
      if (box) box.focus();
      return;
    }
    busy = true;
    btn.disabled = true;
    let np;
    try {
      np = await patchProblem(p, { reply: text });
    } catch (e) {
      busy = false;
      btn.disabled = false;
      if (e && e.status === 401) return;
      if (err && !pending(e)) { err.textContent = (e && e.message) || String(e); err.hidden = false; }
      return;
    }
    put(np);
    delete S.drafts[p.id];
    render({ force: true });
    busy = false;
    toast(t('prb.done.reply'));
  }
  /**
   * «اعملها تاني» (#337, Management 5 Dec 2026; approved build note part 6): for an item of several pieces or packs, which
   * pieces are made again, filled in from her pick; the total; from the second remake a line with the last one; «على حساب
   * مين؟»; the charge (Management only, R4); the button names the count. One piece or one pack: today's dialog (one pack
   * adds «الباكو كله هيتعمل تاني»). A names list or a photo set: today's whole-item dialog (R2's note comes later).
   */
  async function remake() {
    const p = current();
    const item = p && p.item;
    if (!item || !isOpen(p) || !can('orders.work') || busy) return;
    const n = orderRef(p.orderNo);
    const owner = Boolean(o.role && o.role() === 'owner');
    const house = (p.madeBy && p.madeBy.houseName) || '';
    const noBlank = item.blanksOurs === false;
    // «على حساب مين؟» as in Production's redo (Management, 4 Dec 2026, #277 option A): the printer or workshop that made it
    // (the default), or «علينا إحنا» for Management only.
    const pays = o.paysField ? o.paysField(house, { noBlank }) : null;
    const lines = Array.isArray(item.pieceLines) && item.pieceLines.length ? item.pieceLines : null;
    const packs = Boolean(lines && lines.every((l) => l.pack));
    const fields = [];
    let ok = t('prb.remakeOk');
    let note = t('prb.remakeNote');
    const P2 = window.AskPieces;
    // #337 R2: a names list or a photo set: the tick list, opened with her names or photos ticked and her copies set.
    const tkind = P2 && P2.buildTicks ? item.ticksKind || null : null;
    let tRows = null;
    if (tkind === 'names') {
      try {
        const r = await o.api(`/api/admin/items/${enc(item.id)}/names`);
        tRows = (r.rows || []).map((x) => ({ key: x.i, name: x.name, no: x.i + 1, details: [x.size, x.color].filter(Boolean).join(POD.lang === 'ar' ? '، ' : ' · '), cells: x.cells || [], pack: item.size && item.size.pack ? P().tr(item.size.label) : null }));
      } catch (e) { tRows = null; }
    } else if (tkind === 'photos') {
      tRows = (item.photos || []).map((ph) => ({ key: ph.n, n: ph.n, size: P().tr(ph.size && ph.size.label), copies: Number(ph.copies) || 1, thumb: item.designId ? `/files/designs/${encodeURIComponent(item.designId)}/photos/${ph.n}.jpg` : null }));
    }
    if (tkind && !tRows) {
      // (The names can't be read: said in the field's place, and the step's button is off.)
      fields.push({ key: 'gone', type: 'line', cls: 'notice warn small', text: t('remake.namesGone') });
    } else if (tkind) {
      note = t(noBlank ? 'prb.remakeNoteNoBlank' : 'prb.remakeNotePieces');
      const her = tkind === 'names' ? Object.fromEntries((p.rows || []).map((x) => [x.i, 1])) : Object.fromEntries((p.prints || []).map((x) => [x.n, x.copies]));
      const pick = tkind === 'names' ? (p.rows && p.rows.length ? t('remake.customerPick', { list: P2.namesList(p.rows, 10) }) : t('prb.piecesNone'))
        : p.prints && p.prints.length ? t('remake.customerPick', { list: P2.photosList(p.prints) }) : t('prb.piecesNone');
      fields.push({ key: 'pieces', type: 'pieces', opts: { kind: tkind, rows: tRows, ticks: her, legend: t(tkind === 'names' ? 'ticks.remakeWhichNames' : 'ticks.remakeWhichPhotos'), hints: [t('remake.whichHint'), pick] } });
      const before = item.redoBefore;
      if (before && item.redoCount > 0) {
        const k = item.redoCount;
        fields.push({ key: 'before', type: 'line', cls: 'muted small', text: t(`remake.before.${P2.form(k)}`, { n: P().num(k), date: P().date ? P().date(before.at) : String(before.at || '').slice(0, 10), reason: redoReason(before.kind ? kindLabel(before.kind) : before.reason || '', before.note || '') }) });
      }
    } else if (lines && P2) {
      note = t(noBlank ? 'prb.remakeNoteNoBlank' : 'prb.remakeNotePieces');
      const her = Object.fromEntries((p.pieces || []).map((x) => [x.key, x.qty]));
      const pick = p.pieces && p.pieces.length ? t('remake.customerPick', { list: P2.listText(p.pieces) }) : t('prb.piecesNone');
      const of = lines.reduce((s2, l) => s2 + (Number(l.of) || 0), 0);
      fields.push({
        key: 'pieces', type: 'pieces',
        opts: {
          lines, counts: her, head: true,
          legend: t(packs ? 'remake.whichPacks' : 'remake.which'), hints: [t(packs ? 'remake.packsOnly' : 'remake.whichHint'), pick],
          total: (k, all) => (k ? t('remake.total', { pieces: P2.count(k, packs), of: P().num(all) }) : t('remake.none', { of: packs ? P().num(all) : P2.count(all, false) })),
        },
      });
      // From the second remake: the last one's date and why.
      const before = item.redoBefore;
      if (before && item.redoCount > 0) {
        const k = item.redoCount;
        fields.push({ key: 'before', type: 'line', cls: 'muted small', text: t(`remake.before.${P2.form(k)}`, { n: P().num(k), date: P().date ? P().date(before.at) : String(before.at || '').slice(0, 10), reason: redoReason(before.kind ? kindLabel(before.kind) : before.reason || '', before.note || '') }) });
      }
    } else if (!lines && item.size && item.size.pack && !item.merge && item.kind !== 'photoset') {
      // One pack: the whole pack is made again.
      fields.push({ key: 'onePack', type: 'line', text: t('remake.onePack', { copies: P().tr(item.size.label) }) });
    }
    if (pays) fields.push(pays);
    const ticking = Boolean(tkind && tRows);
    if (((lines && P2) || ticking) && owner) fields.push({ key: 'cost', type: 'line', cls: 'na-note', text: '', hidden: true });
    // (Counted in names or photos for a tick list: «اعمل اسمين تاني».)
    const many = (k) => (ticking ? P2.counted(k, tkind) : P2.count(k, packs));
    const label = (k) => (k ? t('prb.remakeOkN', { pieces: many(k) }) : t('prb.remakeOk'));
    // The charge (R4): asked of the server for the chosen pieces as they change, to Management only.
    let costTimer = null;
    let seq = 0;
    const ready = (dlg, w) => {
      const pw = w.pieces;
      if (!pw) return;
      const btn = dlg.querySelector('.ask-form-btns [value="ok"]');
      const costEl = dlg.querySelector('[data-ask-line="cost"]');
      if (tkind && !tRows && btn) btn.disabled = true;
      const paint = () => {
        const k = ticking ? pw.ticked() : pw.total();
        if (btn) btn.textContent = label(k);
        if (!costEl) return;
        const payUs = (dlg.querySelector('[name="pays"]:checked') || {}).value === 'us';
        if (!k) { costEl.hidden = true; return; }
        if (!payUs) { costEl.hidden = false; costEl.textContent = t(`remake.cost.house.${P2.form(k)}`, { house: house || t('house.paysHouseAny') }); return; }
        costEl.hidden = false;
        costEl.textContent = t('remake.costing');
        clearTimeout(costTimer);
        const mine = ++seq;
        costTimer = setTimeout(async () => {
          try {
            const r = await send(`/api/admin/items/${enc(item.id)}/remake-cost`, 'POST', ticking ? (tkind === 'names' ? { rows: pw.picks() } : { prints: pw.picks() }) : { pieces: pw.pieces() });
            if (mine !== seq) return;
            costEl.textContent = r.noPrice ? t('remake.cost.noPrice', { house: house || t('house.paysHouseAny') }) : t('remake.cost.us', { amount: o.money(r.amount), n: P().num(r.count), price: o.money(r.price) });
          } catch (e) { if (mine === seq) costEl.hidden = true; }
        }, 250);
      };
      dlg.addEventListener('ap-change', paint);
      dlg.addEventListener('change', paint);
      paint();
    };
    const sure = await o.ask({
      // (#378: a non-breaking hyphen keeps «POD‑1001» on one line on a phone.)
      title: t('prb.remakeAsk', { item: P().tr(item.productName), n: String(n).replace(/-/g, '\u2011') }), note, fields, ok, ready,
      check: (v) => (ticking && !(v.pieces && v.pieces.length) ? t(tkind === 'names' ? 'ticks.pickNames' : 'ticks.pickPhotos') : lines && P2 && !ticking && !(v.pieces && v.pieces.length) ? t('remake.pickOne') : ''),
    });
    if (!sure) return;
    const chosen = sure.pieces && sure.pieces.length ? sure.pieces : null;
    const count = !chosen ? 0 : ticking ? chosen.length : chosen.reduce((s2, x) => s2 + x.qty, 0);
    const pickBody = !chosen ? {} : ticking ? (tkind === 'names' ? { redoRows: chosen } : { redoPrints: chosen }) : { redoPieces: chosen };
    await act(async () => {
      // (Back to Production; the remade pieces' blanks were spoiled: recorded as waste by the server.)
      // (QA #334: the kind as a key and her note apart, so each reader sees the kind in their own language.)
      await send(`/api/admin/items/${enc(item.id)}`, 'PATCH', { status: 'queued', redoReason: redoReason(kindLabel(p.kind), p.note), redoKind: KINDS.includes(p.kind) ? p.kind : 'other', redoNote: String(p.note || ''), redoPays: sure.pays === 'us' ? 'us' : 'house', ...pickBody });
      await patchProblem(p, { status: 'solved', resolution: 'remade' });
    }, chosen ? ['prb.done.remadeN', { pieces: many(count) }] : 'prb.done.remade');
  }
  /** The cash book's places, for "paid back from": read once; none (no access) and the server goes by how they paid. */
  async function cashPlaces() {
    if (places) return places;
    if (!can('payables')) return [];
    try {
      const r = await o.api('/api/admin/finance/settings');
      places = (r.places || []).filter((x) => !x.archived);
    } catch (e) { return []; }
    return places;
  }
  const placeLabel = (x) => (x.name && typeof x.name === 'object' ? x.name[P().lang] || x.name.en : String(x.name || x.id));
  /** Where a customer's money most likely is, by how they paid (as the Orders screen guesses). */
  function placeField(spots, method) {
    if (!spots.length) return [];
    const kind = method === 'wallet' || method === 'transfer' ? 'wallet' : method === 'instapay' ? 'instapay' : method === 'card' || method === 'online' ? 'bank' : 'cash';
    const value = (spots.find((x) => x.kind === kind) || spots[0] || {}).id || '';
    return [{ key: 'placeId', label: t('ord.refundFrom'), type: 'select', options: spots.map((x) => ({ value: x.id, label: placeLabel(x) })), value }];
  }
  async function refund() {
    const p = current();
    if (!p || !isOpen(p) || !can('orders.work') || !can('payments') || busy || asking) return;
    // (The places are read before the form opens: a second click meanwhile does nothing.)
    asking = true;
    let spots;
    try { spots = await cashPlaces(); } finally { asking = false; }
    const item = p.item;
    const n = orderRef(p.orderNo);
    const note = [item && isAmount(item.orderTotal) ? t('ord.refundTotal', { total: money(item.orderTotal) }) : '', item && isAmount(item.price) ? t('prb.itemPrice', { amount: money(item.price) }) : ''].filter(Boolean).join(SEP());
    const got = await o.ask({
      title: t('ord.refundTitle', { n }),
      note,
      fields: [{ key: 'amount', label: t('ord.refundAsk'), type: 'text', inputmode: 'decimal', dir: 'ltr' }, ...placeField(spots, item && item.payment && item.payment.method), { key: 'note', label: t('ord.refundNoteAsk'), type: 'text' }],
      ok: t('ord.refundOk'),
      check: (v) => (exactAmount(v.amount) > 0 ? '' : t('ord.refundBad')),
    });
    if (!got) return;
    const amount = exactAmount(got.amount);
    // (The amount said once more before it is saved; "Cancel" at any step saves nothing.)
    const sure = await o.ask({ title: `${t('ord.refundSure', { amount: money(amount), n })}${p.emailsCustomer ? ` ${t('ord.refundEmailed')}` : ''}`, fields: [], ok: t('ord.refundOk') });
    if (!sure) return;
    await act(async () => {
      // (A team member's refund waits for Management: 202, thrown as "pending"; the report stays open until it's saved.)
      await send(`/api/admin/orders/${enc(p.orderId)}/refunds`, 'POST', { amount, note: got.note || t('prb.refundNote', { kind: kindLabel(p.kind) }), ...(got.placeId ? { placeId: got.placeId } : {}) });
      await patchProblem(p, { status: 'solved', resolution: 'refunded' });
    }, 'prb.done.refunded');
  }
  /**
   * The close dialog as approved: the dashboard's own dialog (`ask`), its list of reasons shown as four choices to tap
   * (none chosen at first: one is needed), over the note. The list stays in the form, so the answer is read as usual.
   */
  function dressCloseDialog() {
    const dlg = [...document.querySelectorAll('dialog.ask-form[open]')].pop();
    const sel = dlg && dlg.querySelector('select[name="reason"]');
    const field = sel && sel.closest('label');
    if (!field) return;
    dlg.id = 'prb-ask';
    const set = document.createElement('fieldset');
    set.className = 'prb-reasons';
    set.innerHTML = `<legend>${esc(t('prb.close.why'))}</legend>${CLOSE_WHY.map((k) => `<label class="prb-reason"><input type="radio" name="prb-why" value="${k}"><span>${esc(t(`prb.why.${k}`))}</span></label>`).join('')}`;
    field.hidden = true;
    field.before(set);
    set.addEventListener('change', (e) => {
      if (!e.target || e.target.name !== 'prb-why') return;
      sel.value = e.target.value;
      set.querySelectorAll('.prb-reason').forEach((l) => l.classList.toggle('on', l.contains(e.target)));
      const msg = dlg.querySelector('.ask-form-msg');
      if (msg) msg.hidden = true;
    });
    const first = set.querySelector('input');
    if (first) first.focus({ preventScroll: true });
  }
  /** «اقفلها من غير إجراء»: asks why first (a reason; a note with «حاجة تانية»); the server keeps both on the report. */
  async function closeNone() {
    const p = current();
    if (!p || !isOpen(p) || !can('orders.work') || busy || asking) return;
    asking = true;
    let got;
    try {
      const asked = o.ask({
        title: t('prb.close.title'),
        note: t('prb.close.line'),
        fields: [
          { key: 'reason', label: t('prb.close.why'), type: 'select', value: '', options: [{ value: '', label: t('prb.close.choose') }, ...CLOSE_WHY.map((k) => ({ value: k, label: t(`prb.why.${k}`) }))] },
          { key: 'note', label: t('prb.close.note'), type: 'textarea' },
        ],
        ok: t('prb.close.ok'),
        check: (v) => { const m = closeMissing(v); return m ? t(`prb.close.${m}`) : ''; },
      });
      dressCloseDialog();
      got = await asked;
    } finally { asking = false; }
    if (!got) return;
    await act(() => patchProblem(p, { status: 'solved', resolution: 'none', reason: got.reason, ...(got.note ? { note: got.note } : {}) }), 'prb.done.none');
  }
  function goOrder() {
    const p = current();
    if (!p || !o.go) return;
    closeReport(false);
    o.go({ tab: 'orders', order: p.orderNo, orderId: p.orderId });
  }

  // ---------- Events ----------
  async function onClick(e) {
    const chip = e.target.closest('[data-prb-chip]');
    if (chip) {
      S.chip = CHIPS.includes(chip.dataset.prbChip) ? chip.dataset.prbChip : 'open';
      drawLists();
      drawnSig = sig();
      return;
    }
    const row = e.target.closest('[data-prb-open]');
    if (row) return openReport(row.dataset.prbOpen);
    const b = e.target.closest('[data-prb]');
    if (!b) return;
    const a = b.dataset.prb;
    if (a === 'close') return closeReport();
    if (a === 'reply') return sendReply(b);
    if (a === 'remake') return remake();
    if (a === 'refund') return refund();
    if (a === 'none') return closeNone();
    if (a === 'order') return goOrder();
  }
  function onInput(e) {
    const box = e.target.closest && e.target.closest('[data-prb-reply]');
    if (!box) return;
    S.drafts[box.dataset.prbReply] = box.value;
    const err = box.parentElement && box.parentElement.querySelector('[data-prb-reply-err]');
    if (err && !err.hidden) err.hidden = true;
  }
  const caught = (fn) => (e) => Promise.resolve(fn(e)).catch((err) => { if (err && err.status !== 401) toast(err.message || String(err), 'error'); });

  function init(opts) {
    o = opts || {};
    const box = root();
    if (box) {
      box.addEventListener('click', caught(onClick));
      box.addEventListener('input', onInput);
      // Another screen opened: the report's panel (on a phone) closes with this one.
      if (window.MutationObserver) {
        new MutationObserver(() => { if (box.hidden && (S.open || panelEl())) { S.open = null; removePanel(); } }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
      }
    }
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !panelEl() || document.querySelector('dialog[open], .na-zoom')) return;
      closeReport();
    });
    // (The badge's digits follow the language, whichever screen is open.)
    document.addEventListener('pod:langchange', () => badge());
    // A computer's window made narrow (or a phone turned): the report moves between beside the list and the panel.
    const mq = window.matchMedia && window.matchMedia('(max-width: 999px)');
    const moved = () => { if (S.open && root() && !root().hidden) drawReport({ force: true }); };
    window.addEventListener('scroll', fitSoon, { passive: true });
    window.addEventListener('resize', fitSoon);
    if (mq && mq.addEventListener) mq.addEventListener('change', moved);
    else if (mq && mq.addListener) mq.addListener(moved);
  }
  async function show({ auto = false } = {}) {
    if (!o) return;
    const box = root();
    if (!box) return;
    if (!can('orders.view')) { box.innerHTML = ''; removePanel(); return; }
    // (A dialog, the large picture or the report's panel open, a reply being typed, an action under way: left as it is.)
    if (auto && (busy || document.querySelector('dialog[open], .na-zoom') || panelEl() || typingIn(box))) return;
    if (!auto) places = null; // (renamed or new places of the cash book are offered with the next refund)
    if (!S.data && !S.err) drawLists();
    await load();
    if (auto && sig() === drawnSig) return;
    render();
  }
  // (The badge's place in the menu is there before admin.js starts.)
  badgeEl();
  return {
    init,
    show,
    count,
    onLang() {
      const box = root();
      if (!box || (!S.data && !S.err)) return;
      box.innerHTML = '';
      render({ force: true });
    },
    reset() {
      Object.assign(S, { data: null, err: '', chip: 'open', open: null, drafts: {} });
      drawnSig = '';
      busy = false;
      asking = false;
      places = null;
      marking.clear();
      badge(0);
      removePanel();
      for (const u of blobs.values()) { try { URL.revokeObjectURL(u); } catch (e) { /* gone */ } }
      blobs.clear();
      if (root()) root().innerHTML = '';
    },
    helpers,
    views,
  };
})();
