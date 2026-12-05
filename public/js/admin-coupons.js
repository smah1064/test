/*
 * Coupons and Customer accounts, the owner's approved redesign (QA #67, stage 3: docs/uiux/admin-redesign-2026-11-29,
 * money/README.md, sections 2 and 3). The parts that need none of the dashboard's state:
 *   - a coupon's state (active, paused, ended, used up) and the list's three chips «الكل / شغالة / متوقفة أو منتهية»;
 *   - ask(): the dashboard's in-page question with a third, softer answer («وقّفه مؤقتًا بدل كده» when deleting),
 *     drawn like askForm's dialog (dialog.ask-form) — no browser confirm() or prompt();
 *   - number boxes in the page's digits (owner's decision, 29 Nov: Arabic digits on the Arabic page), still read as
 *     0-9 by the dashboard's number rule.
 * The screen itself is drawn by renderCoupons in admin.js (its form is in admin.html). Tested in
 * test/admin-coupons-customers.test.js.
 */
window.AdminCoupons = (() => {
  'use strict';

  /** live | paused | expired | usedUp | later, on the shop's day (YYYY-MM-DD, Cairo). `later`: on, but it starts on a
   *  later day, and customers are refused until then (Management, 4 Dec 2026, #302): never shown as «شغال». */
  function state(c, today) {
    if (!c || !c.active) return 'paused';
    if (c.endsOn && c.endsOn < today) return 'expired';
    if (c.maxUses && Number(c.uses) >= Number(c.maxUses)) return 'usedUp';
    if (c.startsOn && c.startsOn > today) return 'later';
    return 'live';
  }
  // («لسه ما بدأتش»: its own chip, shown only while some coupon hasn't started yet: Management, 5 Dec 2026, #302.)
  const CHIPS = ['all', 'live', 'later', 'off'];
  /** Whether a coupon in state `s` shows under the chip. */
  const inChip = (chip, s) => chip === 'all' || (chip === 'live' ? s === 'live' : chip === 'later' ? s === 'later' : s !== 'live' && s !== 'later');
  /** { all, live, later, off } for a list of coupons. */
  function counts(list, today) {
    const out = { all: 0, live: 0, later: 0, off: 0 };
    for (const c of list || []) {
      const s = state(c, today);
      out.all += 1;
      out[s === 'live' || s === 'later' ? s : 'off'] += 1;
    }
    return out;
  }
  /** The chips to draw: «لسه ما بدأتش» only while some coupon hasn't started. */
  const chipsFor = (n) => CHIPS.filter((c) => c !== 'later' || n.later > 0);
  /** A coupon request waiting for Management that makes a new coupon (it is not in the coupons list yet). */
  const isNewCouponRequest = (a) => Boolean(a && a.status !== 'cancelled' && String(a.method || '').toUpperCase() === 'POST' && /^\/api\/admin\/coupons\/?(?:[?#]|$)/.test(String(a.path || '')));

  // ---------- number boxes in the page's digits ----------
  const AR = '٠١٢٣٤٥٦٧٨٩';
  /**
   * A number as a box shows it on this page: Arabic-Indic digits and the Arabic decimal mark «٫» on the Arabic page,
   * 0-9 on the English one. A comma stays a comma ("1,5" is read 1.5 and "1,250" 1250 by js/amount-text.js).
   */
  function pageDigits(v, lang) {
    const s = String(v == null ? '' : v);
    if (lang === 'ar') return s.replace(/[0-9]/g, (d) => AR[d]).replace(/\./g, '٫');
    return s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0)).replace(/٫/g, '.');
  }
  /** Boxes marked data-page-digits under root follow the page's digits as they are typed (the caret stays put). */
  function digitBoxes(root, lang) {
    root.addEventListener('input', (e) => {
      const el = e.target;
      if (!el || !el.matches || !el.matches('input[data-page-digits]')) return;
      const next = pageDigits(el.value, lang());
      if (next === el.value) return;
      const at = el.selectionStart;
      el.value = next; // (the same length: one character for one)
      try { el.setSelectionRange(at, at); } catch (err) { /* not a text box */ }
      // (the dashboard's number check runs on the same event; it reads both kinds of digits)
    }, true);
  }

  // ---------- the in-page question ----------
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /**
   * { title, text, ok, danger, alt, cancel } → 'ok', 'alt' or null (Cancel, Esc, a tap outside). The safer answer has
   * the keyboard first: Cancel for a danger, else the main answer.
   */
  function ask({ title, text = '', ok, danger = false, alt = '', cancel }) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'ask-form cc-ask';
      dlg.setAttribute('aria-labelledby', 'cc-ask-title');
      dlg.innerHTML = `<form method="dialog">
        <h3 id="cc-ask-title">${escHtml(title)}</h3>${text ? `<p class="cc-ask-text">${escHtml(text)}</p>` : ''}
        <div class="row ask-form-btns">${alt ? `<button class="btn cc-ask-alt" type="button" data-cc-ask="alt">${escHtml(alt)}</button>` : ''}<button class="btn" type="button" data-cc-ask="no">${escHtml(cancel)}</button><button class="btn ${danger ? 'btn-danger ask-danger' : 'btn-primary'}" type="button" data-cc-ask="ok">${escHtml(ok)}</button></div>
      </form>`;
      document.body.appendChild(dlg);
      let done = false;
      const end = (v) => {
        if (done) return;
        done = true;
        try { dlg.close(); } catch (e) { /* already closed */ }
        dlg.remove();
        resolve(v);
      };
      dlg.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cc-ask]');
        if (b) end(b.dataset.ccAsk === 'ok' ? 'ok' : b.dataset.ccAsk === 'alt' ? 'alt' : null);
        else if (e.target === dlg) {
          // (the dimmed area around it; not the dialog's own padding)
          const r = dlg.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(null);
        }
      });
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); end(null); });
      dlg.showModal();
      dlg.querySelector(`[data-cc-ask="${danger ? 'no' : 'ok'}"]`).focus();
    });
  }

  return { state, CHIPS, chipsFor, inChip, counts, isNewCouponRequest, pageDigits, digitBoxes, ask };
})();
