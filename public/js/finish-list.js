/**
 * #340 (Management's approved pictures, 6 Dec 2026): an item's finishes under it, one line each: the one finish mark
 * (window.POD_FINISH_MARK, the «editor» chat's script; none drawn here when it isn't on the page), the pass's full name,
 * and in the cart its price at the line's end. The cart and the order page fold past three (a 44 px button «وواحد كمان»
 * / «اعرض أقل»); the proof and the invoice never fold.
 *
 * window.POD_FINISH_LIST:
 *   html(lines, { price, fold, lang, key })   lines: [{ pass, name: { en, ar } | string, price }] (the server's).
 *   toggle(button)                            opens or closes a folded list (wired once below, by `data-fin-more`).
 * Runs in Node too (require) for its unit test.
 */
(function (root) {
  'use strict';
  const FOLD = 3;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = () => root.POD || null;
  const langOf = (lang) => lang || (P() && P().lang) || 'ar';
  const t = (key, params) => (P() && P().t ? P().t(key, params) : key);
  const num = (n) => (P() && P().num ? P().num(n) : String(n));
  const money = (v) => (P() && P().money ? P().money(v) : String(v));
  const nameOf = (l, lang) => {
    const n = l && l.name;
    if (n && typeof n === 'object') return n[lang] || n.en || n.ar || '';
    if (n) return String(n);
    const M = root.POD_FINISH_MARK;
    return M && M.name ? M.name(l.pass, lang) : String((l && l.pass) || '');
  };
  const markOf = (pass, lang) => {
    const M = root.POD_FINISH_MARK;
    try { return M && M.html ? M.html(pass, lang) : ''; } catch (e) { return ''; }
  };
  /** «وواحد كمان» / «واتنين كمان» / «و٣ كمان». */
  function moreWords(n) {
    const k = n === 1 ? 'fin.p.more.one' : n === 2 ? 'fin.p.more.two' : n <= 10 ? 'fin.p.more.few' : 'fin.p.more.many';
    return t(k, { n: num(n) });
  }
  function html(lines, { price = false, fold = false, lang = null, key = '' } = {}) {
    const list = Array.isArray(lines) ? lines.filter((l) => l && l.pass) : [];
    if (!list.length) return '';
    const lg = langOf(lang);
    const folded = fold && list.length > FOLD;
    const row = (l, i) => `<li class="fin-line"${folded && i >= FOLD ? ' data-fin-extra hidden' : ''} data-fin-pass="${esc(l.pass)}">${markOf(l.pass, lg)}<span class="fin-name">${esc(nameOf(l, lg))}</span>${price && typeof l.price === 'number' ? `<span class="fin-price">${esc(money(l.price))}</span>` : ''}</li>`;
    const more = folded ? `<button type="button" class="fin-more" data-fin-more data-fin-words="${esc(moreWords(list.length - FOLD))}" data-fin-fewer="${esc(t('fin.p.fewer'))}" aria-expanded="false"${key ? ` aria-controls="fin-${esc(key)}"` : ''}>${esc(moreWords(list.length - FOLD))}</button>` : '';
    return `<div class="fin-block" data-fin-list><b class="fin-head">${esc(t('fin.p.words'))}</b><ul class="fin-lines"${key ? ` id="fin-${esc(key)}"` : ''}>${list.map(row).join('')}</ul>${more}</div>`;
  }
  /** Open or close: the extra lines show or hide, the button says the other word, focus stays on it. */
  function toggle(btn) {
    const box = btn.closest('[data-fin-list]');
    if (!box) return;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    box.querySelectorAll('[data-fin-extra]').forEach((li) => { li.hidden = !open; });
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? btn.dataset.finFewer : btn.dataset.finWords;
    btn.focus();
  }
  const api = { html, toggle, moreWords, FOLD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.document) {
    root.POD_FINISH_LIST = api;
    root.document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('[data-fin-more]') : null;
      if (b) { e.preventDefault(); toggle(b); }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
