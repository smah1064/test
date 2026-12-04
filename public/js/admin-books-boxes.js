/*
 * Admin → «الحسابات» → «الدفاتر» → «الصناديق الفرعية», and a holder's own «صندوقي» on «اليوم» (Management's decision 5
 * and its answers of 1 Dec 2026, #142; plan §8; pictures acc-2 and acc-2-phone). Guide: docs/accounting/how-it-works.md,
 * "public/js/admin-books-boxes.js".
 *
 *  - «الصناديق الفرعية» (acc-2): the rule line (over the limit, approved before paying; «غيّر الحد» for Management),
 *    «+ صندوق جديد», the boxes table (given, spent, left, waiting, approved and not refilled) with the totals; one box
 *    open: its five numbers, a request over the limit with its two ways («ادفع من الخزنة الرئيسية» / «زوّد الصندوق
 *    الأول») and «وافق» / «ارفض», «زوّد الصندوق بـ …» (the approved total since the last refill), its expenses with
 *    their photos and ✓ / ✗ (rejecting asks why), «كشف الصندوق» (print / PDF) and «اقفل الصندوق». Finance reads; only
 *    Management acts (boxes.review).
 *  - «صندوقي» (acc-2-phone): a card on the holder's «اليوم» (no new menu item: Management, #142); opening it shows what
 *    is left, what waits, what they owe, the form (amount, what for, category chips, a photo from the camera or the
 *    gallery, made ≤ 1600 px in the browser; over the limit it says it waits for Management first) and their last
 *    expenses.
 *
 * Registered with js/admin-books.js (AdminBooks.register('boxes', …)); its words are in js/i18n-admin-books.js. The server:
 * src/acct-routes.js (GET /api/admin/books/boxes, /mybox; POST boxes, refill, close, approve, reject, decide; photos).
 */
window.AdminBooksBoxes = (() => {
  'use strict';
  if (typeof document === 'undefined' || !window.AdminBooks) return {};
  const B = { chip: 'all', way: 'main', mine: null, form: { amount: '', text: '', cat: '' }, files: [] };
  const STATUS = { waiting: 'amber', approved: 'green', rejected: 'red', request: 'amber', refused: 'red' };

  // ==================== «الصناديق الفرعية» ====================
  async function load(k) {
    const id = k.S.boxId || '';
    const r = await k.H.api(`/api/admin/books/boxes${id ? `?id=${encodeURIComponent(id)}` : ''}`);
    // (None chosen: the box that most needs Management opens under the list, as in the picture: a request over the
    // limit first, then the most waiting for review, else the first.)
    if (!id && r.boxes.length) {
      const pick = r.boxes.find((b) => b.requests.length) || [...r.boxes].sort((a, b) => b.waitingN - a.waitingN)[0];
      k.S.boxId = pick.id;
      return k.H.api(`/api/admin/books/boxes?id=${encodeURIComponent(pick.id)}`);
    }
    return r;
  }
  function html(k) {
    const d = k.S.part;
    if (!d) return '';
    const { t, esc, money, num } = k;
    const rule = `<div class="ac-rule"><span aria-hidden="true">ⓘ</span><span>${t('bk.box.rule', { v: `<b>${esc(money(d.limit))}</b>` })}</span>${d.review ? `<button type="button" class="link-btn ac-link" data-books-go="setup">${esc(t('bk.box.changeLimit'))}</button>` : ''}${d.review ? `<button class="btn btn-dark bk-newbox" type="button" data-bk-box-new>${esc(t('bk.box.new'))}</button>` : ''}</div>`;
    // (#193: on a phone each box is a card: the person and what is left first, the other numbers with their labels,
    // the button full width; css/admin-books.css .bk-cards.)
    const L = (key) => ` data-l="${esc(t(key))}"`;
    const rows = d.boxes.map((b) => `<tr class="${k.S.boxId === b.id ? 'on' : ''}">
      <td class="c-head"><b>${esc(b.holder)}</b><small>${esc([b.job, b.since ? t('bk.box.since', { d: k.shortDay(b.since) }) : ''].filter(Boolean).join(k.ar() ? '، ' : ' · '))}</small></td>
      <td class="n c-sm"${L('bk.box.given')}>${money(b.given)}</td><td class="n c-sm"${L('bk.box.spent')}>${money(b.spent)}</td>
      <td class="n c-amt${b.almostOut ? ' warn' : ''}"${L('bk.box.left')}>${money(b.left)}${b.almostOut ? ` <span class="na-tag amber">${esc(t('bk.box.almostOut'))}</span>` : ''}</td>
      <td class="n c-sm"${L('bk.box.waiting')}>${money(b.waiting)}<small>${esc(t('bk.box.nExp', { n: num(b.waitingN) }))}</small>${b.requests.length ? `<span class="na-tag amber">${esc(t('bk.box.reqTag', { v: num(b.requests[0].amount) }))}</span>` : ''}</td>
      <td class="n c-sm"${L('bk.box.notRefilled')}>${money(b.approvedSinceRefill)}</td>
      <td class="n c-acts"><button class="btn btn-sm${k.S.boxId === b.id ? ' btn-dark' : ''}" type="button" data-bk-box-open="${esc(b.id)}">${esc(t(k.S.boxId === b.id ? 'bk.box.opened' : 'bk.box.open'))}</button></td></tr>`).join('');
    const table = d.boxes.length ? `<div class="na-card"><h2 class="na-h2">${esc(t('bk.box.list'))}</h2><div class="bk-scroll"><table class="fin-table bk-boxes bk-cards"><thead><tr><th>${esc(t('bk.box.person'))}</th><th class="n">${esc(t('bk.box.given'))}</th><th class="n">${esc(t('bk.box.spent'))}</th><th class="n">${esc(t('bk.box.left'))}</th><th class="n">${esc(t('bk.box.waiting'))}</th><th class="n">${esc(t('bk.box.notRefilled'))}</th><th></th></tr></thead>
      <tbody>${rows}</tbody><tfoot><tr><td class="c-head"><b>${esc(t('bk.st.total'))}</b></td><td class="n c-sm"${L('bk.box.given')}>${money(d.totals.given)}</td><td class="n c-sm"${L('bk.box.spent')}>${money(d.totals.spent)}</td><td class="n c-amt"${L('bk.box.left')}>${money(d.totals.left)}</td><td class="n c-sm"${L('bk.box.waiting')}>${money(d.totals.waiting)}</td><td class="n c-sm"${L('bk.box.notRefilled')}>${money(d.totals.approvedSinceRefill)}</td><td></td></tr></tfoot></table></div></div>`
      : `<div class="na-card"><p class="muted">${esc(t('bk.box.none'))}</p></div>`;
    return `${rule}${table}${d.box ? boxHtml(k, d) : ''}`;
  }
  function boxHtml(k, d) {
    const { t, esc, money, num } = k;
    const b = d.box;
    const mini = (v, label, cls = '') => `<div class="${cls}"><b>${v}</b><span>${esc(label)}</span></div>`;
    const lastFund = (b.moves || []).find((m) => m.kind === 'fund' || m.kind === 'refill');
    const minis = `<div class="ac-mini">
      ${mini(money(b.given), t('bk.box.givenSub', { d: lastFund ? k.shortDay(lastFund.date) : '' }))}
      ${mini(money(b.spent), t('bk.box.spentSub', { n: num(b.expensesN) }))}
      ${mini(money(b.left), t('bk.box.leftNow'), b.almostOut ? 'warn' : '')}
      ${mini(money(b.waiting), t('bk.box.waitingSub', { n: num(b.waitingN) }), b.waitingN ? 'warn' : '')}
      ${mini(money(b.rejected), t('bk.box.owedSub'), b.rejected ? 'bad' : '')}</div>`;
    const req = (b.expenses || []).filter((x) => x.status === 'request').map((x) => {
      const lack = k.round2(Math.max(0, x.amount - b.left));
      const way = (w, title, text) => `<label class="bk-way${B.way === w ? ' on' : ''}"><input type="radio" name="bk-way" value="${w}"${B.way === w ? ' checked' : ''}><span><b>${esc(title)}</b><small>${esc(text)}</small></span></label>`;
      return `<div class="bk-req" data-bk-req="${esc(x.id)}"><div class="ac-head"><h3>✋ ${esc(t('bk.box.reqTitle', { v: money(x.amount) }))} <span class="na-tag amber">${esc(t('bk.box.overLimit', { v: num(d.limit) }))}</span></h3><span class="muted small">${esc(k.shortDay(x.date))}</span></div>
        <p>${esc(t('bk.box.reqText', { text: x.text, left: money(b.left) }))}</p>${(x.photos || []).length ? `<span class="ac-th">${x.photos.map((n) => k.photoTag(x.photoKey, n)).join('')}</span>` : ''}
        ${d.review ? `<div class="bk-ways">${way('main', t('bk.box.wayMain'), t('bk.box.wayMainSub', { v: money(x.amount), box: b.holder }))}${lack > 0 ? way('refill', t('bk.box.wayRefill'), t('bk.box.wayRefillSub', { lack: money(lack), v: money(x.amount), box: b.holder })) : way('refill', t('bk.box.wayBox', { left: money(b.left) }), t('bk.box.wayBoxSub', { v: money(x.amount), after: money(k.round2(b.left - x.amount)) }))}</div>
        <div class="ac-acts bk-req-acts"><button class="btn ok-btn" type="button" data-bk-decide="${esc(x.id)}">${esc(t('bk.box.agree'))}</button><button class="btn no-btn" type="button" data-bk-reject="${esc(x.id)}">${esc(t('bk.box.reject'))}</button></div>` : `<p class="na-note">${esc(t('bk.box.mgmtDecides'))}</p>`}</div>`;
    }).join('');
    const refill = d.review && !b.closedAt && b.approvedSinceRefill > 0 ? `<div class="ac-refill"><button class="btn btn-primary" type="button" data-bk-refill="${esc(b.id)}">${esc(t('bk.box.refillBy', { v: money(b.approvedSinceRefill) }))}</button><span>${esc(t('bk.box.refillSub', { after: money(k.round2(b.left + b.approvedSinceRefill)) }))}</span></div>` : '';
    const list = (b.expenses || []).filter((x) => x.status !== 'request');
    const counts = { all: list.length, waiting: list.filter((x) => x.status === 'waiting').length, approved: list.filter((x) => x.status === 'approved').length, rejected: list.filter((x) => x.status === 'rejected' || x.status === 'refused').length };
    const shown = list.filter((x) => B.chip === 'all' || x.status === B.chip || (B.chip === 'rejected' && x.status === 'refused'));
    const chips = `<div class="na-toolbar"><div class="na-chips">${['all', 'waiting', 'approved', 'rejected'].map((c) => `<button type="button" class="na-chip${B.chip === c ? ' on' : ''}" data-bk-bchip="${c}">${esc(t(`bk.box.chip.${c}`))} <span class="na-tag">${esc(num(counts[c]))}</span></button>`).join('')}</div><span class="muted small">${esc(t('bk.box.photosWho'))}</span></div>`;
    const rows = shown.map((x) => {
      const st = x.status === 'refused' ? 'rejected' : x.status;
      // (#197: on paper the buttons go and the state is written: «مستني».)
      const acts = x.status === 'waiting' && d.review ? `<div class="ac-row-acts"><button class="btn btn-sm ok-btn" type="button" data-bk-approve="${esc(x.id)}">${esc(t('bk.box.approve'))}</button><button class="btn btn-sm no-btn" type="button" data-bk-reject="${esc(x.id)}">${esc(t('bk.box.reject'))}</button></div><span class="na-tag amber bk-print-only">${esc(t('bk.box.st.waiting'))}</span>` : `<span class="na-tag ${STATUS[x.status]}">${esc(t(`bk.box.st.${st}`))}</span>`;
      // (#196: a spend with no photo of its receipt is marked for Management.)
      const noPhoto = !(x.photos || []).length;
      return `<tr class="${x.status === 'waiting' ? 'on' : x.status === 'rejected' ? 'rej' : ''}"><td class="c-in">${esc(k.shortDay(x.date))}<small>${esc(k.shownNo(x.receiptNo || ''))}</small></td>
        <td class="c-full"><b><bdi dir="auto">${esc(x.text)}</bdi></b>${x.status === 'rejected' && x.review ? `<small class="bad">${esc(t('bk.box.rejectedWhy', { d: k.shortDay(String(x.review.at).slice(0, 10)), why: x.review.why || '' }))}</small>` : ''}${x.paidFromPlace ? `<small>${esc(t('bk.box.paidMain'))}</small>` : ''}</td>
        <td class="c-in"><span class="na-tag">${esc(k.tr(x.category))}</span></td>
        <td class="c-sm" data-l="${esc(t('bk.box.photos'))}">${noPhoto ? `<span class="na-tag amber bk-nophoto">${esc(t('bk.box.noPhoto'))}</span>` : `<span class="ac-th">${(x.photos || []).map((n) => k.photoTag(x.photoKey, n)).join('')}</span>`}</td>
        <td class="n c-amt">${money(x.amount)}</td><td class="n c-acts">${acts}</td></tr>`;
    }).join('');
    const sum = (s) => k.round2(list.filter((x) => x.status === s && !x.paidFromPlace).reduce((n, x) => n + x.amount, 0));
    const table = `<div class="bk-scroll"><table class="fin-table bk-bexp bk-cards"><thead><tr><th>${esc(t('bk.box.day'))}</th><th>${esc(t('bk.box.what'))}</th><th>${esc(t('bk.box.cat'))}</th><th>${esc(t('bk.box.photos'))}</th><th class="n">${esc(t('bk.box.amount'))}</th><th class="n">${esc(t('bk.box.state'))}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="6" class="muted">${esc(t('bk.box.noExp'))}</td></tr>`}</tbody>
      <tfoot><tr><td></td><td colspan="3" class="c-full">${esc(t('bk.box.foot', { a: num(sum('approved')), w: num(sum('waiting')), r: num(sum('rejected')) }))}</td><td class="n c-amt">${money(b.spent)}</td><td></td></tr></tfoot></table></div>`;
    // (#197: the printed statement says whose box, the period and when it was printed.)
    const printHead = `<div class="bk-print-head"><b>${esc(t('bk.box.printTitle', { name: b.holder }))}${b.job ? ` · ${esc(b.job)}` : ''}</b><span>${esc(t('bk.box.printPeriod', { from: k.longDay(b.since || ''), to: k.longDay(k.todayOf()) }))}</span><span>${esc(t('bk.box.printedOn', { d: new Date().toLocaleString(k.ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }) }))}</span></div>`;
    return `<div class="na-card bk-box" id="bk-box">${printHead}<div class="ac-boxhead"><h2>${esc(t('bk.box.title', { name: b.holder }))} ${b.job ? `<span class="na-tag blue">${esc(b.job)}</span>` : ''}${b.closedAt ? ` <span class="na-tag">${esc(t('bk.box.closedTag'))}</span>` : ''}</h2>
      <div class="ac-acts"><button class="btn" type="button" data-bk-print-box>${esc(t('bk.box.statement'))}</button>${d.review && !b.closedAt ? `<button class="btn" type="button" data-bk-close-box="${esc(b.id)}">${esc(t('bk.box.close'))}</button>` : ''}</div></div>
      ${minis}${req}${refill}${chips}${table}<p class="na-note bk-note">${esc(t('bk.box.footNote', { v: num(d.limit) }))}</p></div>`;
  }
  const placeOpts = (k, list, sel) => list.map((p) => ({ value: p.id, label: k.tr(p.name) })).map((o) => ({ ...o, ...(o.value === sel ? {} : {}) }));
  async function click(e, k) {
    const d = k.S.part;
    const { t } = k;
    const o = e.target.closest('[data-bk-box-open]');
    if (o) { k.S.boxId = o.dataset.bkBoxOpen; await k.refresh(); const el = document.getElementById('bk-box'); if (el) el.scrollIntoView({ block: 'start' }); return true; }
    const c = e.target.closest('[data-bk-bchip]');
    if (c) { B.chip = c.dataset.bkBchip; k.render(); return true; }
    if (e.target.closest('[data-bk-print-box]')) {
      // (#197: the statement lists every spend, whatever chip is on the screen.)
      const chip = B.chip;
      B.chip = 'all';
      k.render();
      document.body.classList.add('bk-print-box');
      window.print();
      setTimeout(() => { document.body.classList.remove('bk-print-box'); B.chip = chip; k.render(); }, 500);
      return true;
    }
    if (e.target.closest('[data-bk-box-new]')) {
      const v = await k.H.ask({
        title: t('bk.box.newTitle'),
        note: t('bk.box.newNote'),
        fields: [
          { key: 'who', label: t('bk.box.who'), type: 'select', options: d.staff.map((s) => ({ value: s.id, label: s.name })) },
          { key: 'job', label: t('bk.box.job') },
          { key: 'amount', label: t('bk.box.firstAmount'), inputmode: 'decimal', dir: 'ltr' },
          { key: 'placeId', label: t('bk.box.from'), type: 'select', options: placeOpts(k, d.places), value: (d.places[0] || {}).id },
        ],
        ok: t('bk.box.newOk'),
        check: (x) => (!x.who ? t('bk.box.pickWho') : k.amountErr(x.amount)),
      });
      if (!v) return true;
      if (!(await k.placeOk(d.places, v.placeId, k.amountOf(v.amount)))) return true;
      const r = await k.send('/api/admin/books/boxes', 'POST', { holderStaffId: v.who, job: v.job, amount: k.amountOf(v.amount), placeId: v.placeId }, t('bk.box.newDone'));
      if (r && r.id) { k.S.boxId = r.id; await k.refresh(); }
      return true;
    }
    const rf = e.target.closest('[data-bk-refill]');
    if (rf) {
      const v = await k.H.ask({ title: t('bk.box.refillTitle'), note: t('bk.box.refillNote', { v: k.money(d.box.approvedSinceRefill) }), fields: [{ key: 'placeId', label: t('bk.box.from'), type: 'select', options: placeOpts(k, d.places), value: d.box.placeId }], ok: t('bk.box.refillOk') });
      if (v && !(await k.placeOk(d.places, v.placeId, d.box.approvedSinceRefill))) return true;
      if (v) await k.send(`/api/admin/books/boxes/${encodeURIComponent(rf.dataset.bkRefill)}/refill`, 'POST', { placeId: v.placeId }, t('bk.box.refilled'));
      return true;
    }
    const cl = e.target.closest('[data-bk-close-box]');
    if (cl) {
      // (#191: not while a spend waits for a decision: it would wait for good. The server refuses it too.)
      const undecided = (d.box.waitingN || 0) + (d.box.requests || []).length;
      if (undecided) { k.H.toast(t(undecided === 1 ? 'bk.box.closeWaitOne' : 'bk.box.closeWaitMany', { n: k.num(undecided) }), 'error'); return true; }
      const v = await k.H.ask({ title: t('bk.box.closeTitle'), note: t('bk.box.closeNote', { v: k.money(d.box.left) }), fields: [{ key: 'placeId', label: t('bk.box.backTo'), type: 'select', options: placeOpts(k, d.places), value: d.box.placeId }], ok: t('bk.box.close'), danger: true });
      if (v) { await k.send(`/api/admin/books/boxes/${encodeURIComponent(cl.dataset.bkCloseBox)}/close`, 'POST', { placeId: v.placeId }, t('bk.box.closed')); k.S.boxId = null; await k.refresh(); }
      return true;
    }
    const ap = e.target.closest('[data-bk-approve]');
    if (ap) { await k.send(`/api/admin/books/box-expenses/${encodeURIComponent(ap.dataset.bkApprove)}/approve`, 'POST', {}, t('bk.box.approved')); return true; }
    const rj = e.target.closest('[data-bk-reject]');
    if (rj) {
      const v = await k.H.ask({ title: t('bk.box.rejectTitle'), note: t('bk.box.rejectNote'), fields: [{ key: 'why', label: t('bk.box.why') }], ok: t('bk.box.reject'), danger: true, check: (x) => (!x.why ? t('bk.box.whyNeeded') : '') });
      if (v) await k.send(`/api/admin/books/box-expenses/${encodeURIComponent(rj.dataset.bkReject)}/reject`, 'POST', { why: v.why }, t('bk.box.rejected'));
      return true;
    }
    const dc = e.target.closest('[data-bk-decide]');
    if (dc) {
      const x = (d.box.expenses || []).find((y) => y.id === dc.dataset.bkDecide);
      const lack = x ? k.round2(Math.max(0, x.amount - d.box.left)) : 0;
      // (#194: "refill first" when the box already holds enough: nothing moves into it, so no place is asked for.)
      if (B.way === 'refill' && x && lack === 0) {
        await k.send(`/api/admin/books/box-expenses/${encodeURIComponent(dc.dataset.bkDecide)}/decide`, 'POST', { way: 'refill' }, t('bk.box.decided'));
        return true;
      }
      const v = await k.H.ask({ title: t(B.way === 'main' ? 'bk.box.wayMain' : 'bk.box.wayRefill'), fields: [{ key: 'placeId', label: t('bk.box.from'), type: 'select', options: placeOpts(k, d.places), value: (d.places.find((p) => p.kind === 'cash') || d.places[0] || {}).id }], ok: t('bk.box.agree') });
      if (v && x && !(await k.placeOk(d.places, v.placeId, B.way === 'main' ? x.amount : lack))) return true;
      if (v) await k.send(`/api/admin/books/box-expenses/${encodeURIComponent(dc.dataset.bkDecide)}/decide`, 'POST', { way: B.way, placeId: v.placeId }, t('bk.box.decided'));
      return true;
    }
    return false;
  }
  function change(e, k) {
    if (e.target.name === 'bk-way') { B.way = e.target.value; k.render(); }
  }
  AdminBooks.register('boxes', { load, html, click, change, reset() { B.chip = 'all'; B.way = 'main'; } });

  // ==================== «صندوقي» on «اليوم» (acc-2-phone) ====================
  /** The card (js/admin-today.js asks for it); nothing for someone without a box. */
  async function todayCard(host) {
    const k = AdminBooks.kit();
    if (!k || !k.H || !host) return;
    let r;
    try { r = await k.H.api('/api/admin/books/mybox'); } catch (e) { return; }
    B.mine = r;
    const box = r && r.box;
    host.innerHTML = box ? `<button type="button" class="na-card bk-mycard" data-bk-mybox><b>🧰 ${k.esc(k.t('bk.my.title'))}</b><span>${k.esc(k.t('bk.my.cardLeft', { v: k.money(box.left) }))}</span>${box.waitingN ? `<small>${k.esc(k.t('bk.my.cardWaiting', { v: k.money(box.waiting), n: k.num(box.waitingN) }))}</small>` : ''}${box.owed ? `<small class="bad">${k.esc(k.t('bk.my.cardOwed', { v: k.money(box.owed) }))}</small>` : ''}</button>` : '';
    host.hidden = !box;
  }
  function mineHtml(k) {
    const { t, esc, money, num } = k;
    const r = B.mine || {};
    const box = r.box;
    if (!box) return `<p class="muted">${esc(t('bk.my.none'))}</p>`;
    const rejected = (box.expenses || []).filter((x) => x.status === 'rejected');
    const owed = rejected.length ? `<p class="bk-owed-note">${esc(t('bk.my.owed', { v: money(box.owed), what: rejected.map((x) => `«${x.text}»${x.review && x.review.why ? ` (${x.review.why})` : ''}`).join(k.ar() ? '، ' : ', ') }))}</p>` : '';
    const over = k.amountOf(B.form.amount) > Number(r.limit || 0);
    const cats = (r.categories || []).map((c) => `<button type="button" class="na-chip${B.form.cat === c.id ? ' on' : ''}" data-bk-mycat="${esc(c.id)}" aria-pressed="${B.form.cat === c.id}">${esc(k.tr(c.name))}</button>`).join('');
    const files = B.files.map((f, i) => `<span class="bk-thumb"><img alt="" src="${f.url}"><button type="button" class="bk-x" data-bk-unfile="${i}" aria-label="${esc(t('bk.my.removePhoto'))}">×</button></span>`).join('');
    // (#196: a spend still waiting can take its receipt's photo here, e.g. when it failed to upload with the form.)
    const addPh = (x) => ((x.status === 'waiting' || x.status === 'request') && (x.photos || []).length < 5 ? `<label class="bk-myaddph"><input type="file" accept="image/*" capture="environment" data-bk-myaddph="${esc(x.photoKey)}" hidden>📷 ${esc(t('bk.my.addPhoto'))}</label>` : '');
    const last = (box.expenses || []).slice(0, 8).map((x) => `<div class="na-row"><span class="ac-th">${(x.photos || []).slice(0, 1).map((n) => k.photoTag(x.photoKey, n)).join('')}</span><div><b><bdi dir="auto">${esc(x.text)}</bdi></b><small>${esc(k.shortDay(x.date))} · ${money(x.amount)}</small>${(x.photos || []).length ? '' : `<small class="warn">${esc(t('bk.my.noPhoto'))}</small>`}</div><span class="na-tag ${STATUS[x.status]}">${esc(t(`bk.my.st.${x.status}`))}</span>${addPh(x)}</div>`).join('');
    return `<div class="bk-mine"><div class="na-nums">${k.tile(money(box.left), t('bk.my.left'), '', box.almostOut ? 'warn' : '')}${k.tile(money(box.waiting), t('bk.my.waiting'), esc(t('bk.box.nExp', { n: num(box.waitingN) })))}</div>${owed}
      <form class="na-card bk-myform" data-bk-myform><h3>${esc(t('bk.my.new'))}</h3>
        <label class="ac-f"><span>${esc(t('bk.my.amount'))}</span><span class="ac-in"><input type="text" inputmode="decimal" dir="ltr" data-bk-my="amount" value="${esc(B.form.amount)}" autocomplete="off"><span class="u">${esc(t('bk.egp'))}</span></span></label>
        <label class="ac-f"><span>${esc(t('bk.my.what'))}</span><textarea rows="2" maxlength="200" dir="auto" data-bk-my="text">${esc(B.form.text)}</textarea></label>
        <div class="ac-f"><span>${esc(t('bk.my.cat'))}</span><div class="na-chips">${cats}</div></div>
        <div class="ac-f"><span>${esc(t('bk.my.photo'))}</span><span class="hint">${esc(t('bk.my.photoHint'))}</span><div class="bk-files">${files}<label class="ac-cam"><input type="file" accept="image/*" capture="environment" data-bk-myfile hidden multiple>📷 ${esc(t(B.files.length ? 'bk.my.more' : 'bk.my.shoot'))}</label></div></div>
        <p class="muted small${over ? ' warn' : ''}" data-bk-myover>${esc(t(over ? 'bk.my.overNow' : 'bk.my.overRule', { v: num(r.limit) }))}</p>
        <button class="btn btn-primary btn-block" type="submit">${esc(t(over ? 'bk.my.sendAsk' : 'bk.my.save'))}</button></form>
      <div class="na-card"><h3>${esc(t('bk.my.last'))}</h3><div class="na-list">${last || `<p class="muted">${esc(t('bk.my.noneYet'))}</p>`}</div></div></div>`;
  }
  /** «صندوقي» opened: the phone picture, in a full sheet over «اليوم». */
  async function openMine() {
    const k = AdminBooks.kit();
    const r = await k.H.api('/api/admin/books/mybox');
    B.mine = r;
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form bk-sheet bk-mysheet';
    const draw = () => {
      dlg.innerHTML = `<div class="bk-sheet-head"><h2>${k.esc(k.t('bk.my.title'))}</h2><button class="btn" type="button" data-sheet-close>${k.esc(k.t('bk.close'))}</button></div>${mineHtml(k)}`;
      k.loadPhotos(dlg);
    };
    draw();
    document.body.appendChild(dlg);
    const done = () => { dlg.close(); dlg.remove(); for (const f of B.files) URL.revokeObjectURL(f.url); B.files = []; };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(); });
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-sheet-close]')) return done();
      const c = e.target.closest('[data-bk-mycat]');
      if (c) { B.form.cat = c.dataset.bkMycat; draw(); }
      const x = e.target.closest('[data-bk-unfile]');
      if (x) { const [f] = B.files.splice(Number(x.dataset.bkUnfile), 1); if (f) URL.revokeObjectURL(f.url); draw(); }
    });
    dlg.addEventListener('input', (e) => {
      const f = e.target.dataset.bkMy;
      if (!f) return;
      B.form[f] = e.target.value;
      if (f === 'amount') {
        const over = k.amountOf(B.form.amount) > Number(r.limit || 0);
        const p = dlg.querySelector('[data-bk-myover]');
        p.textContent = k.t(over ? 'bk.my.overNow' : 'bk.my.overRule', { v: k.num(r.limit) });
        p.classList.toggle('warn', over);
        dlg.querySelector('.bk-myform [type=submit]').textContent = k.t(over ? 'bk.my.sendAsk' : 'bk.my.save');
      }
    });
    dlg.addEventListener('change', async (e) => {
      const add = e.target.closest && e.target.closest('[data-bk-myaddph]');
      if (add) {
        const f = add.files[0];
        if (!f) return;
        try {
          await k.uploadPhoto(add.dataset.bkMyaddph, f);
          k.H.toast(k.t('bk.my.photoAdded'));
        } catch (err) { k.H.toast(k.t('bk.my.photoFailedAgain'), 'error'); }
        B.mine = await k.H.api('/api/admin/books/mybox').catch(() => B.mine);
        draw();
        return;
      }
      if (!e.target.matches('[data-bk-myfile]')) return;
      for (const file of [...e.target.files].slice(0, 5 - B.files.length)) B.files.push({ file, url: URL.createObjectURL(file) });
      draw();
    });
    dlg.addEventListener('submit', async (e) => {
      e.preventDefault();
      const amount = k.amountOf(B.form.amount);
      if (!(amount > 0)) return void k.H.toast(k.amountErr(B.form.amount), 'error');
      if (!B.form.text.trim()) return void k.H.toast(k.t('bk.my.needWhat'), 'error');
      if (!B.form.cat) return void k.H.toast(k.t('bk.my.needCat'), 'error');
      if (!B.files.length && amount <= Number(r.limit || 0)) return void k.H.toast(k.t('bk.my.needPhoto'), 'error');
      const btn = dlg.querySelector('.bk-myform [type=submit]');
      btn.disabled = true;
      try {
        const x = await k.H.api('/api/admin/books/mybox/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount, categoryId: B.form.cat, text: B.form.text.trim() }) });
        // (Over the limit it has no receipt number yet: its photos wait under the expense's own key: D-31.)
        // (#196: a photo that didn't go is said and stays said: «اتسجل» never covers it.)
        let failed = 0;
        for (const f of B.files) await k.uploadPhoto(x.receiptNo || `x-${x.id}`, f.file).catch(() => { failed += 1; });
        for (const f of B.files) URL.revokeObjectURL(f.url);
        B.files = [];
        B.form = { amount: '', text: '', cat: '' };
        if (failed) k.H.toast(k.t('bk.my.savedNoPhoto'), 'error');
        else k.H.toast(k.t(x.status === 'request' ? 'bk.my.asked' : 'bk.my.saved'));
        B.mine = await k.H.api('/api/admin/books/mybox');
        draw();
      } catch (err) {
        if (err && err.status !== 401) k.H.toast(err.message, 'error');
        btn.disabled = false;
      }
    });
    dlg.showModal();
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-bk-mybox]')) openMine(); });
  return { todayCard, openMine };
})();
