/*
 * #337 (Management, 5 Dec 2026; approved build note part 5): the one field «أنهي قطع؟» with a − n + stepper per line, used on
 * the customer's «في مشكلة» sheet, in Management's «اعملها تاني» step and at the check card. Built from the UI/UX account's
 * approved mock (docs/uiux/work/2026-12-05-remake-which-pieces/mock/pieces-shared.js `build`), with the shop's own words
 * (POD.t: remake.ofN, remake.less, remake.more, remake.packLine, remake.ofPacks.*) and digits (POD.num). Styles:
 * public/css/ask-pieces.css. The counts live here, not in the page: the server checks them again.
 *
 * AskPieces.build(opts) → { el, counts(), pieces(), total(), of, reveal(), set(key, n), error(on) }
 *   opts.lines   [{ key, qty (the line's count), color: { name: { en, ar } | string, hex } | null, size: { label } | null,
 *                  pack: copies | null }]  (an item's lines with their words, as the server sends them: `pieceLines`)
 *   opts.counts  { [key]: n } preset (her pick)          opts.legend, opts.hints [..]
 *   opts.head    true: the column words over the rows (the dashboard); false on her sheet
 *   opts.total   fn(total, of) → text for the total line, or false for none
 *   opts.onChange(total, counts)
 * AskPieces.listText(lines, lang): the `{list}` recipe: «أسود M ×١، XL ×٢؛ كحلي M ×١» (colour once before its first line).
 * AskPieces.fit(dlg): a dashboard dialog that holds the field keeps to the screen, its buttons stuck to its foot.
 */
(function () {
  const t = (k, p) => (window.POD && POD.t ? POD.t(k, p) : k);
  const num = (n) => (window.POD && POD.num ? POD.num(n) : String(n));
  const lang = () => (window.POD && POD.lang) || ((document.documentElement.lang || '').startsWith('ar') ? 'ar' : 'en');
  // (The shop's own tr when there: Arabic digits in Arabic words, «١٠٠ كارت».)
  const tr = (v) => (window.POD && POD.tr ? POD.tr(v) : v && typeof v === 'object' ? v[lang()] || v.en || v.ar || '' : String(v == null ? '' : v));
  const form = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const colorName = (l) => (l.color ? tr(l.color.name) : '');
  const sizeWords = (l) => (l.size ? tr(l.size.label) : '');

  /** The `{list}` recipe (build note "Wording"): «أسود M ×١، XL ×٢؛ كحلي M ×١» / “Black M ×1, XL ×2; Navy M ×1”. */
  function listText(lines, opts = {}) {
    const ar = lang() === 'ar';
    const sep = ar ? '، ' : ', ';
    const grpSep = ar ? '؛ ' : '; ';
    const parts = [];
    let cur = null;
    let group = [];
    const flush = () => { if (group.length) parts.push(group.join(sep)); group = []; };
    for (const l of lines || []) {
      const n = Number(l.qty) || 0;
      if (!n) continue;
      if (l.pack) { // packs: «باكو واحد (١٠٠ كارت)»
        flush();
        parts.push(`${t(`remake.packs.${form(n)}`, { n: num(n) })} (${sizeWords(l) || num(l.pack)})`);
        continue;
      }
      if (!l.color && !l.size && opts.of) { flush(); parts.push(t('remake.nOf', { n: num(n), of: num(opts.of) })); continue; }
      const c = colorName(l);
      const words = [c !== cur ? c : '', sizeWords(l)].filter(Boolean).join(' ');
      if (c !== cur) { flush(); cur = c; }
      group.push(`${words} ×${num(n)}`);
    }
    flush();
    return parts.join(grpSep);
  }

  function build(opts) {
    const lines = (opts.lines || []).map((l) => ({ ...l, qty: Number(l.of != null ? l.of : l.qty) || 0 }));
    const counts = {};
    lines.forEach((l) => { counts[l.key] = Math.max(0, Math.min(l.qty, Number((opts.counts || {})[l.key]) || 0)); });
    const of = lines.reduce((s, l) => s + l.qty, 0);
    const el = document.createElement('fieldset');
    el.className = 'field ask-pieces';
    el.setAttribute('data-ask-pieces', '');
    let html = `<legend>${esc(opts.legend || '')}</legend>${(opts.hints || []).filter(Boolean).map((h) => `<p class="ap-hint">${esc(h)}</p>`).join('')}<div class="ap-rows" tabindex="-1">`;
    if (opts.head) html += `<div class="ap-head" aria-hidden="true"><span class="ap-h-line"><span></span><span class="ap-h-of">${esc(t('remake.col.ordered'))}</span></span><span class="ap-h-again">${esc(t('remake.col.again'))}</span></div>`;
    let last = null;
    lines.forEach((l) => {
      const cname = colorName(l);
      if (cname && cname !== last) { html += `<div class="ap-grp">${l.color && l.color.hex ? `<span class="qty-dot" style="background:${esc(l.color.hex)}"></span>` : ''}<bdi>${esc(cname)}</bdi></div>`; last = cname; }
      const lineTxt = l.pack ? t('remake.packLine', { copies: sizeWords(l) || num(l.pack) }) : sizeWords(l) || cname || t('remake.piecesWord');
      const ofTxt = l.pack ? t(`remake.ofPacks.${form(l.qty)}`, { n: num(l.qty) }) : t('remake.ofN', { n: num(l.qty) });
      const say = [cname, lineTxt].filter(Boolean).join(' ');
      html += `<div class="ap-row" data-ap-key="${esc(l.key)}"><span class="ap-line"><b><bdi>${esc(lineTxt)}</bdi></b><span class="ap-of">${esc(ofTxt)}</span></span>`
        + `<span class="qty-step" dir="ltr" role="group" aria-label="${esc(say)}"><button type="button" class="btn" data-ap-less aria-label="${esc(t('remake.less', { line: say }))}">−</button>`
        + `<output class="qty-n" aria-live="polite"></output><button type="button" class="btn" data-ap-more aria-label="${esc(t('remake.more', { line: say }))}">+</button></span></div>`;
    });
    html += '</div><p class="ap-err help-err" role="alert" hidden></p>';
    if (opts.total) html += '<p class="na-note ap-total" role="status" data-ap-total></p>';
    el.innerHTML = html;
    const total = () => Object.values(counts).reduce((s, n) => s + n, 0);
    function paint() {
      lines.forEach((l) => {
        const row = el.querySelector(`[data-ap-key="${CSS.escape(String(l.key))}"]`);
        const n = counts[l.key];
        row.querySelector('output').textContent = num(n);
        row.classList.toggle('is-on', n > 0);
        row.querySelector('[data-ap-less]').disabled = n <= 0;
        row.querySelector('[data-ap-more]').disabled = n >= l.qty;
      });
      const tl = el.querySelector('[data-ap-total]');
      if (tl && typeof opts.total === 'function') tl.textContent = opts.total(total(), of);
      if (total() > 0) error(false);
      if (opts.onChange) opts.onChange(total(), { ...counts });
      // (for a dialog that follows the counts: its button's words, the charge line)
      el.dispatchEvent(new CustomEvent('ap-change', { bubbles: true, detail: { total: total() } }));
    }
    function error(on, text) {
      const m = el.querySelector('.ap-err');
      el.classList.toggle('has-error', Boolean(on));
      if (!on) { m.hidden = true; return; }
      m.textContent = text || '';
      m.hidden = !text;
      const first = el.querySelector('[data-ap-more]:not(:disabled)') || el.querySelector('[data-ap-more]');
      if (first) first.focus();
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ap-less],[data-ap-more]');
      if (!b || b.disabled) return;
      const key = b.closest('[data-ap-key]').dataset.apKey;
      const l = lines.find((x) => String(x.key) === key);
      counts[l.key] = Math.max(0, Math.min(l.qty, counts[l.key] + (b.hasAttribute('data-ap-more') ? 1 : -1)));
      paint();
    });
    paint();
    /** Once in the page: the rows open at the first line with a count (her pick), its colour's header in view. */
    function reveal() {
      const rows = el.querySelector('.ap-rows');
      const on = el.querySelector('.ap-row.is-on');
      if (!rows || !on) return;
      let top = on;
      const prev = on.previousElementSibling;
      if (prev && prev.classList.contains('ap-grp')) top = prev;
      const head = el.querySelector('.ap-head');
      rows.scrollTop = Math.max(0, top.getBoundingClientRect().top - rows.getBoundingClientRect().top + rows.scrollTop - (head ? head.offsetHeight : 0) - 4);
    }
    return {
      el, of, total, reveal, error,
      counts: () => ({ ...counts }),
      /** The pick as the server takes it: [{ key, qty }], lines with a count only. */
      pieces: () => lines.filter((l) => counts[l.key] > 0).map((l) => ({ key: l.key, qty: counts[l.key] })),
      set: (k, n) => { counts[k] = n; paint(); },
    };
  }
  const fit = (dlg) => { if (dlg) dlg.classList.add('pieces-fit'); return dlg; };
  /** «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة», or packs «باكو واحد…». */
  const count = (n, pack) => t(`remake.${pack ? 'packs' : 'pieces'}.${form(n)}`, { n: num(n) });
  window.AskPieces = { build, listText, fit, count, form };
})();
