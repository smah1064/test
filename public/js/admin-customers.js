/*
 * Customer accounts, the owner's approved redesign (QA #67, stage 3: docs/uiux/admin-redesign-2026-11-29,
 * money/README.md, section 3, and the owner's decision 6 of 29 Nov).
 *   - The line under the title says who is listed (accounts only; a guest's orders are in All orders), and the team's
 *     line adds that Management makes a reset link (admin.js sets #cu-help's key with the person's permissions).
 *   - A row: name, mobile and email, orders and their total, the last order and "account since"; «طلباته» opens All
 *     orders on that customer. A number or name not found: «مفيش حساب بالرقم ده» and «دوّر عليه في كل الطلبات».
 *   - The wallet open on the row, one line per amount in columns (amount, where it came from in today's words
 *     `wallet.why.*` with the note typed with it, the day; stacked on a phone). The server sends it only to people who
 *     see money: Management and Finance (decision 6). Operations sees no amounts, no wallet, no reset link.
 *   - «ضيف أو صحّح الرصيد»: Management only, while paying in advance is on (credit exists only then). The in-page dialog
 *     picks «زوّد الرصيد» or «نقّص الرصيد» (a phone's number pad has no minus key: fault 5), the amount, the reason, and
 *     shows «الرصيد بعد الحفظ» as it is typed; taking off more than the balance says so and Save goes grey (the server
 *     refuses it too: walletBelowZero). "Take off" is sent as a negative amount, as before.
 *   - The password-reset link: Management's (`customers.contact`), as before.
 * Wired from admin.js (mount: the dashboard's api and permissions). Tested in test/admin-coupons-customers.test.js.
 */
window.AdminCustomers = (() => {
  'use strict';

  let cfg = null;
  let data = null; // the last answer of GET /api/admin/customers
  let timer = null;
  const resetLinks = new Map(); // customer id -> { url, whatsapp }
  const $ = (id) => document.getElementById(id);
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(String(s == null ? '' : s));
  const SEP = () => (P().lang === 'ar' ? '، ' : ' · ');
  const round2 = (n) => Math.round(n * 100) / 100;

  /** A day as people say it, in Cairo time: «١٦ نوفمبر» / "16 November" (the year too when it isn't this year). */
  function shortDay(iso, lang = P().lang, now = new Date()) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    const yearOf = (x) => new Intl.DateTimeFormat('en', { timeZone: 'Africa/Cairo', year: 'numeric' }).format(x);
    return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo', ...(yearOf(d) !== yearOf(now) ? { year: 'numeric' } : {}) });
  }
  /** An amount exactly as typed (Arabic or 0-9 digits, one decimal mark, two decimals at most), else NaN. */
  function typedAmount(v) {
    const x = typeof window.POD_AMOUNT !== 'undefined' ? window.POD_AMOUNT.amountText(String(v == null ? '' : v)) : String(v == null ? '' : v).trim();
    return x !== null && /^\d{1,7}(\.\d{1,2})?$/.test(x) ? Number(x) : NaN;
  }
  /**
   * The credit form's check, as the amount is typed: { state: 'empty' | 'bad' | 'tooMuch' | 'ok', amount, after }.
   * `off` takes the amount off the balance; under zero is refused (the server says walletBelowZero too).
   */
  function creditCheck(balance, off, typed, parse = typedAmount) {
    const bal = Number(balance) || 0;
    if (String(typed == null ? '' : typed).trim() === '') return { state: 'empty', amount: 0, after: bal };
    const n = parse(typed);
    if (!(n > 0)) return { state: 'bad', amount: 0, after: bal };
    const after = round2(bal + (off ? -n : n));
    return { state: after < 0 ? 'tooMuch' : 'ok', amount: n, after };
  }

  // ---------- the list ----------
  async function load({ auto = false } = {}) {
    // (The dashboard's own refresh: not while something in the list has the keyboard, e.g. a reset link being copied.)
    if (auto && document.activeElement && document.activeElement.closest && document.activeElement.closest('#cu-list') && data) return data;
    data = await cfg.api('/api/admin/customers?q=' + encodeURIComponent($('cu-q').value.trim()));
    render();
    return data;
  }
  const isAmount = (v) => (window.AdminRoles && AdminRoles.isAmount ? AdminRoles.isAmount(v) : typeof v === 'number' && Number.isFinite(v));
  const ordNo = (s) => esc(s).replace(/#?(POD-\d+)/g, '<bdi dir="ltr" class="cu-ord">$1</bdi>');
  /** Where an amount in the wallet came from, in today's words, with the note typed with it. */
  function why(e) {
    // (Credit used on an order names it when the entry carries its number: #98.)
    const kind = (e.why || 'manual') === 'manual' && e.amount < 0 ? 'manualOff' : e.why === 'spent' && e.orderNo ? 'spentOn' : e.why || 'manual';
    const base = esc(t('wallet.why.' + kind, { n: e.orderNo ? P().orderNo(e.orderNo) : '' }));
    return `${base}${e.note ? `: <bdi dir="auto">${ordNo(e.note)}</bdi>` : ''}`;
  }
  /** Nobody proved this mobile is theirs yet (no code sent): said wherever the credit is, which follows the number (#98). */
  const unconfirmedTag = (c) => (c && c.phone && c.phoneConfirmed === false ? ` <span class="na-tag amber" data-cu-unconfirmed>${esc(t('cu.phoneUnconfirmed'))}</span>` : '');
  const walletLines = (w) => (w.entries.length ? `<ul>${w.entries.map((e) => `<li><b class="cu-amt">${e.amount < 0 ? '−' : '+'} ${esc(P().money(Math.abs(e.amount)))}</b><span class="cu-why">${why(e)}</span><span class="cu-day">${esc(shortDay(e.at))}</span></li>`).join('')}</ul>` : '');
  function walletBox(w, c) {
    if (!w || !Array.isArray(w.entries)) return '';
    return `<div class="cu-wallet" data-cu-wallet><b class="cu-wallet-h">${esc(t('cu.wallet', { amount: P().money(w.balance || 0) }))}${unconfirmedTag(c)}</b>${walletLines(w)}</div>`;
  }
  /** The number's credit goes in the yellow box (not the account's own) while the mobile isn't confirmed. #57 */
  const creditApart = (c) => Boolean(c.samePhone && c.phone && c.phoneConfirmed === false && c.wallet && Array.isArray(c.wallet.entries));
  /**
   * Guest orders with the same mobile, nobody having proved the number is this account's (no SMS code yet): a yellow
   * box apart, never counted as the account's own (#57, Management's OK of 1 Dec 2026 from the picture):
   * «بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب», «١ طلب كضيف (POD-1002، ١٬٠٢٥ ج.م.)، رصيد ١٢٠ ج.م.» (amounts
   * only for people who see money) and what to check before giving details or using the credit.
   */
  function samePhoneBox(c) {
    const s = c.samePhone;
    if (!s || !(Number(s.orders) > 0)) return '';
    const P_ = P();
    const inside = [(s.numbers || []).map((n) => `<bdi dir="ltr" class="cu-ord">${esc(n)}</bdi>`).join(esc(SEP())) + (Number(s.orders) > (s.numbers || []).length ? '…' : ''), isAmount(s.spent) ? esc(P_.money(s.spent)) : ''].filter(Boolean).join(esc(SEP()));
    const credit = creditApart(c);
    const line = [`${esc(P_.plural('cu.same.orders', Number(s.orders)))}${inside ? ` (${inside})` : ''}`, credit ? esc(t('cu.same.credit', { amount: P_.money(c.wallet.balance || 0) })) : ''].filter(Boolean).join(esc(SEP()));
    return `<div class="na-note warn cu-same" data-cu-same>
      <span class="na-tag amber cu-same-tag"${credit ? ' data-cu-unconfirmed' : ''}>${esc(t('cu.same.tag'))}</span>
      <p class="cu-same-line">${line}</p>
      <p class="cu-same-check">${esc(t('cu.same.check'))}</p>
      ${credit ? `<div class="cu-wallet in-same" data-cu-wallet>${walletLines(c.wallet)}</div>` : ''}
    </div>`;
  }
  function linkBox(c) {
    const link = resetLinks.get(c.id);
    if (!link) return '';
    const msg = t('cu.waText', { name: P().firstName ? P().firstName(c.name) : String(c.name || '').split(' ')[0], url: link.url });
    return `<div class="cu-link"><p>${esc(t('cu.linkReady'))}</p><input type="text" readonly dir="ltr" value="${esc(link.url)}" data-cu-copy="${esc(c.id)}" aria-label="${esc(t('cu.resetBtn'))}">
      <div class="cu-link-acts"><button class="btn btn-sm" type="button" data-cu-copybtn="${esc(c.id)}">${esc(t('cu.copy'))}</button>
      ${link.whatsapp ? `<a class="btn btn-sm btn-whatsapp" target="_blank" rel="noopener" href="${esc(link.whatsapp + '?text=' + encodeURIComponent(msg))}">${esc(t('cu.sendWa'))}</a>` : ''}
      ${c.email ? `<a class="btn btn-sm" href="${esc('mailto:' + c.email + '?subject=' + encodeURIComponent(t('cu.mailSubject')) + '&body=' + encodeURIComponent(msg))}">${esc(t('cu.sendMail'))}</a>` : ''}</div></div>`;
  }
  function row(c) {
    const P_ = P();
    const linked = c.linked || {};
    const tags = [linked.google ? t('cu.google') : '', linked.facebook ? t('cu.facebook') : ''].filter(Boolean).map((x) => `<span class="na-tag">${esc(x)}</span>`).join('')
      + (c.hasPassword === false && !linked.google && !linked.facebook ? `<span class="na-tag amber">${esc(t('cu.noPassword'))}</span>` : '');
    const contact = [c.phone ? `<bdi dir="ltr">${esc(c.phone)}</bdi>` : '', c.email ? `<bdi dir="ltr">${esc(c.email)}</bdi>` : ''].filter(Boolean).join(esc(SEP())) || '—';
    const orders = Number(c.orders) || 0;
    // (With guest orders on the same mobile, the count says it is the account's own: #57.)
    const facts = [
      c.samePhone ? esc(t('cu.ownOrders', { n: P_.num(orders) })) : orders ? esc(P_.plural('cu.orderCount', orders)) : esc(t('cu.noOrders')),
      orders && isAmount(c.spent) ? esc(P_.money(c.spent)) : '',
      c.lastOrder ? esc(t('cu.last', { date: shortDay(c.lastOrder) })) : '',
      c.gifts ? `<span class="pill gift-tag" data-cu-gifts>${esc(P_.plural('cu.gifts', c.gifts))}</span>` : '',
    ].filter(Boolean).join(esc(SEP()));
    const since = c.createdAt ? `<span class="cu-sep">${esc(SEP())}</span><span class="cu-since">${esc(t('cu.since', { date: shortDay(c.createdAt) }))}</span>` : '';
    const acts = [
      orders && cfg.canOrders() ? `<button class="btn btn-sm" type="button" data-cu-orders="${esc(c.id)}">${esc(t('cu.theirOrders'))}</button>` : '',
      // (Whenever credit can exist: paying in advance, or today's cash-or-transfer mode, where a transfer can leave
      // credit. Owner, 30 Nov 2026: #90 point 5.)
      cfg.isOwner() && c.phone && P_.payment && (P_.payment.prepayOnly || P_.payment.choice) ? `<button class="btn btn-sm" type="button" data-cu-credit="${esc(c.id)}">${esc(t('cu.creditBtn'))}</button>` : '',
      cfg.can('customers.contact') ? `<button class="btn btn-sm" type="button" data-cu-reset="${esc(c.id)}">${esc(t('cu.resetBtn'))}</button>` : '',
    ].filter(Boolean).join('');
    return `<div class="na-row cu-row${acts ? '' : ' no-acts'}" data-cu-id="${esc(c.id)}">
      <span class="na-avatar" aria-hidden="true">${esc(Array.from(String(c.name || '?').trim())[0] || '?')}</span>
      <div class="cu-main">
        <div class="cu-name"><b dir="auto">${esc(c.name)}</b>${tags}</div>
        <small>${contact}</small>
        <small>${facts}${since}</small>
        ${samePhoneBox(c)}
        ${creditApart(c) ? '' : walletBox(c.wallet, c)}
        ${linkBox(c)}
      </div>
      ${acts ? `<div class="na-acts">${acts}</div>` : ''}
    </div>`;
  }
  function render() {
    if (!data) return;
    const P_ = P();
    const q = $('cu-q').value.trim();
    $('cu-count').textContent = t('cu.count', { n: P_.num(data.customers.length), total: P_.num(data.total) });
    const toOrders = cfg.canOrders();
    let html;
    if (data.customers.length) html = `<div class="na-list">${data.customers.map(row).join('')}</div>`;
    else if (q) {
      // (A guest has no account: the same words searched in All orders. Admin review A14, QA #43.)
      const number = /\d{4,}/.test(P_.latinDigits(q).replace(/\D/g, ''));
      html = `<div class="na-empty"><b>${esc(t(number ? 'cu.noNumber' : 'cu.noName'))}</b><span>${esc(t('cu.guestHint'))}</span>${toOrders ? `<div class="cc-empty-act"><button class="btn btn-primary" type="button" data-cu-in-orders><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg> ${esc(t('cu.searchOrders'))}</button></div>` : ''}</div>`;
    } else html = `<div class="na-empty"><b>${esc(t('cu.none'))}</b><span>${esc(t('cu.noneHelp'))}</span>${toOrders ? `<div class="cc-empty-act"><button class="btn" type="button" data-cu-in-orders>${esc(t('cu.openOrders'))}</button></div>` : ''}</div>`;
    $('cu-list').innerHTML = html;
  }
  const find = (id) => data && data.customers.find((c) => c.id === id);

  // ---------- add or correct credit (Management) ----------
  function creditDialog(c) {
    const P_ = P();
    let balance = c.wallet && Number.isFinite(Number(c.wallet.balance)) ? Number(c.wallet.balance) : 0;
    let off = false;
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form cu-credit';
    dlg.setAttribute('aria-labelledby', 'cu-credit-title');
    dlg.innerHTML = `<form method="dialog" novalidate>
      <h3 id="cu-credit-title">${esc(t('cu.creditTitle'))}</h3>
      <p class="cu-credit-who"><bdi dir="auto">${esc(c.name)}</bdi>${esc(SEP())}<span data-cu-now></span>${unconfirmedTag(c)}</p>
      <div class="cu-dir" role="group" aria-label="${esc(t('cu.creditDir'))}">
        <button type="button" class="na-chip on" aria-pressed="true" data-cu-dir="add">${esc(t('cu.creditAdd'))}</button>
        <button type="button" class="na-chip" aria-pressed="false" data-cu-dir="off">${esc(t('cu.creditOff'))}</button>
      </div>
      <div class="na-form">
        <label for="cu-credit-amount"><span>${esc(t('cu.creditAmount'))}</span><input id="cu-credit-amount" name="amount" type="text" inputmode="decimal" autocomplete="off" maxlength="12" dir="ltr" data-page-digits></label>
        <label for="cu-credit-note"><span>${esc(t('dpay.creditNote'))}</span><input id="cu-credit-note" name="note" type="text" autocomplete="off" maxlength="200" dir="auto"></label>
      </div>
      <div class="cu-after" data-cu-after aria-live="polite"></div>
      <p class="ask-form-msg small" role="alert" hidden></p>
      <div class="row ask-form-btns"><button class="btn" type="button" data-cu-cancel>${esc(t('me.cancel'))}</button><button class="btn btn-primary" type="submit" data-cu-save>${esc(t('cu.creditSave'))}</button></div>
    </form>`;
    document.body.appendChild(dlg);
    const amount = dlg.querySelector('[name="amount"]');
    const note = dlg.querySelector('[name="note"]');
    const msg = dlg.querySelector('.ask-form-msg');
    const save = dlg.querySelector('[data-cu-save]');
    const say = (text) => { msg.textContent = text || ''; msg.hidden = !text; };
    const lang = () => P_.lang;
    window.AdminCoupons.digitBoxes(dlg, lang);
    function update() {
      dlg.querySelector('[data-cu-now]').innerHTML = esc(t('cu.creditNow', { amount: '\u0001' })).replace('\u0001', `<b>${esc(P_.money(balance))}</b>`);
      const r = creditCheck(balance, off, amount.value);
      const box = dlg.querySelector('[data-cu-after]');
      if (r.state === 'tooMuch') {
        box.innerHTML = `<p class="na-note bad">${esc(t('cu.creditTooMuch', { amount: P_.money(balance) }))}</p>`;
        save.disabled = true;
      } else {
        box.innerHTML = `<p class="cu-after-line">${r.state === 'ok' ? `${esc(t('cu.creditAfter', { amount: '\u0001' })).replace('\u0001', `<b>${esc(P_.money(r.after))}</b>`)}${esc(SEP())}` : ''}${esc(t('cu.creditHelp2'))}</p>`;
        save.disabled = false;
      }
    }
    const done = () => { try { dlg.close(); } catch (e) { /* closed */ } dlg.remove(); };
    dlg.addEventListener('click', (e) => {
      const d = e.target.closest('[data-cu-dir]');
      if (d) {
        off = d.dataset.cuDir === 'off';
        dlg.querySelectorAll('[data-cu-dir]').forEach((b) => { const on = b === d; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        say('');
        update();
        return;
      }
      if (e.target.closest('[data-cu-cancel]')) done();
    });
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(); });
    let sure = null; // (the comma amount already answered «قصدك …؟»: QA #76)
    amount.addEventListener('input', () => { sure = null; say(''); update(); });
    note.addEventListener('input', () => say(''));
    let busy = false;
    dlg.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const r = creditCheck(balance, off, amount.value);
      if (r.state === 'empty' || r.state === 'bad') { say(t('cu.creditBad')); amount.focus(); return; }
      if (r.state === 'tooMuch') return;
      if (!note.value.trim()) { say(t('cu.creditWhy')); note.focus(); return; }
      // "1,5": asked «قصدك ١٫٥٠ ج.م.؟» before it is saved (the owner's decision on QA #76); the same amount saved
      // again is the answer yes, one changed since is asked about again.
      if (window.POD_AMOUNT && window.POD_AMOUNT.commaAsDecimal(amount.value) && sure !== amount.value) {
        sure = amount.value;
        say(t('ord.commaSure', { amount: P_.money(r.amount), ok: t('cu.creditSave') }));
        return;
      }
      busy = true;
      save.disabled = true;
      try {
        await cfg.api(`/api/admin/wallets/${encodeURIComponent(c.phone)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': P_.lang }, body: JSON.stringify({ amount: (off ? -1 : 1) * r.amount, note: note.value.trim() }) });
        done();
        P_.toast(t('dpay.creditSaved'));
        await load().catch((err) => P_.toast(err.message, 'error'));
      } catch (err) {
        say(err.message);
        busy = false;
        update();
      }
    });
    update();
    dlg.showModal();
    amount.focus();
    // The balance as the server has it now (the list may be a minute old).
    cfg.api(`/api/admin/wallets/${encodeURIComponent(c.phone)}`).then((w) => {
      if (w && Number.isFinite(Number(w.balance)) && dlg.isConnected) { balance = Number(w.balance); update(); }
    }).catch(() => {});
    return dlg;
  }

  // ---------- wiring ----------
  /**
   * cfg: { api(url, options), can(perm), isOwner(), canOrders(), goOrders(q) }.
   */
  function mount(config) {
    cfg = config;
    $('cu-q').addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => load().catch((e) => P().toast(e.message, 'error')), 250);
    });
    $('cu-list').addEventListener('click', async (e) => {
      const go = e.target.closest('[data-cu-orders]');
      if (go) {
        const c = find(go.dataset.cuOrders);
        if (c) cfg.goOrders(c.phone || c.email || c.name);
        return;
      }
      if (e.target.closest('[data-cu-in-orders]')) { cfg.goOrders($('cu-q').value.trim()); return; }
      const cr = e.target.closest('[data-cu-credit]');
      if (cr) {
        const c = find(cr.dataset.cuCredit);
        if (c) creditDialog(c);
        return;
      }
      const r = e.target.closest('[data-cu-reset]');
      if (r) {
        r.disabled = true;
        try {
          const link = await cfg.api(`/api/admin/customers/${encodeURIComponent(r.dataset.cuReset)}/reset-link`, { method: 'POST' });
          resetLinks.set(r.dataset.cuReset, link);
          render();
          const box = $('cu-list').querySelector(`[data-cu-copy="${CSS.escape(r.dataset.cuReset)}"]`);
          if (box) box.focus();
        } catch (err) {
          P().toast(err.message, 'error');
          r.disabled = false;
        }
        return;
      }
      const cp = e.target.closest('[data-cu-copybtn]');
      if (cp) {
        const input = $('cu-list').querySelector(`[data-cu-copy="${CSS.escape(cp.dataset.cuCopybtn)}"]`);
        try {
          await navigator.clipboard.writeText(input.value);
        } catch (err) {
          input.select();
          document.execCommand('copy');
        }
        P().toast(t('cu.copied'));
      }
    });
    // (Paying in advance turned on or off: the credit button follows.)
    document.addEventListener('pod:paymentchange', () => { if (data && !$('tab-customers').hidden) render(); });
  }
  const reset = () => { data = null; resetLinks.clear(); };

  return { mount, load, render, reset, creditCheck, typedAmount, shortDay, get data() { return data; } };
})();
