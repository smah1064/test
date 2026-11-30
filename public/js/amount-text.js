/* An amount as someone types it, read the same way in every money box of the dashboard and on the server (QA #76: the
 * refund box read "1,5" as 1.50 while the purchase bill read it as 15).
 *
 * One rule:
 *  - Arabic-Indic or Persian digits are read as 0-9; the direction marks are dropped;
 *  - «٫» or "." is the decimal mark;
 *  - «٬», a comma or a space followed by exactly three digits separates thousands ("1,250", "12,500.50", "12 500");
 *    a single comma followed by one or two digits at the end is the decimal mark ("1,5" is 1.50, "12,75" is 12.75);
 *  - anything else ("0x10", "1e3", "1,5000", "1.2.3", letters) is not an amount.
 *
 *   amountText(v, { signed }) -> "1250.5" (plain digits, one "." at most, "-" in front only when signed), or null.
 *   commaAsDecimal(v, { signed }) -> true when what was typed is an amount only because its comma was read as the
 *     decimal mark ("1,5", "1,50", "12,75", «١,٥»): the screen asks "Did you mean EGP 1.50?" before saving it (the
 *     owner's decision, 29 Nov). "1,250", "1.5", «١٫٥», "15" and anything amountText refuses: false.
 *
 * Shared by the server (src/finance.js, src/app.js) and the dashboard (js/admin.js, js/admin-finance.js,
 * js/admin-problems.js) like js/pack-prices.js.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.POD_AMOUNT = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** What was typed with its digits as 0-9, no direction marks, single spaces, «٫» as "." and «−» as "-". */
  const tidy = (v) => v
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u200E\u200F\u061C]/g, '')
    .replace(/[\s\u00A0\u202F]+/g, ' ')
    .trim()
    .replace(/\u066B/g, '.')
    .replace(/\u2212/g, '-');
  /** A single comma before one or two digits at the end: the decimal mark ("1,5" is 1.50). */
  const COMMA_DECIMAL = /^\d+,\d{1,2}$/;

  function amountText(v, { signed = false } = {}) {
    if (typeof v === 'number') return Number.isFinite(v) && (signed || v >= 0) ? String(v) : null;
    if (typeof v !== 'string') return null;
    let s = tidy(v);
    let sign = '';
    if (signed && s.startsWith('-')) { sign = '-'; s = s.slice(1); }
    // Thousands: «٬», a comma or a space, each before exactly three digits ("1,250", "١٬٢٥٠", "12 500"); "4 25" is not.
    if (/^\d{1,3}([,\u066C ]\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/[,\u066C ]/g, '');
    else if (COMMA_DECIMAL.test(s)) s = s.replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(s) && !/^\.\d+$/.test(s)) return null;
    return sign + (s.startsWith('.') ? `0${s}` : s);
  }

  function commaAsDecimal(v, { signed = false } = {}) {
    if (typeof v !== 'string') return false;
    const s = tidy(v);
    return COMMA_DECIMAL.test(signed && s.startsWith('-') ? s.slice(1) : s);
  }

  return { amountText, commaAsDecimal };
});
