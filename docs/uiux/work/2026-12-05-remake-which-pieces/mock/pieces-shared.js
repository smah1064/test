/* Shared mock (designer G, #337): builds the piece rows `.ask-pieces` from a list of lines and preset counts.
   Words: ux-spec.md section 5 (keys named beside each). Digits through POD.num when the page has it (Arabic digits in
   Arabic). Load pieces-shared.css with it. Usage: see PIECES-READY. */
(function () {
  const W = {
    ar: { which: 'أنهي قطع تتعمل تاني؟', whichHint: 'دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة.', fromCustomer: 'متعبّية من اختيار العميل، وتقدر تغيّرها.',
      colOrdered: 'اتطلب', colAgain: 'تتعمل تاني', ofN: 'من {n}', less: 'واحدة أقل: {line}', more: 'واحدة كمان: {line}',
      total: 'هتتعمل تاني: {pieces} من {of}', pickOne: 'اختار قطعة واحدة على الأقل.', packsOnly: 'الباكو بيتعمل تاني كله.',
      pieces: { one: 'قطعة واحدة', two: 'قطعتين', few: '{n} قطع', many: '{n} قطعة' }, packs: { one: 'باكو واحد', two: '{n} باكو', few: '{n} باكو', many: '{n} باكو' } },
    en: { which: 'Which pieces to make again?', whichHint: 'Only these go back to Production and to the printer or workshop.', fromCustomer: "Filled in from the customer's choice; you can change it.",
      colOrdered: 'Ordered', colAgain: 'Again', ofN: 'of {n}', less: 'One less: {line}', more: 'One more: {line}',
      total: 'Made again: {pieces} of {of}', pickOne: 'Choose at least one piece.', packsOnly: 'Packs are made again whole.',
      pieces: { one: '1 piece', two: '2 pieces', few: '{n} pieces', many: '{n} pieces' }, packs: { one: '1 pack', two: '2 packs', few: '{n} packs', many: '{n} packs' } },
  };
  const langOf = () => (document.documentElement.lang || '').startsWith('ar') ? 'ar' : 'en';
  const num = (n, lang) => (window.POD && POD.num && (!lang || lang === (POD.lang || langOf())) ? POD.num(n) : new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB').format(n));
  const form = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => (p[k] == null ? '' : p[k]));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** «قطعة واحدة» / «٣ قطع» / "2 packs"… */
  function count(n, lang, unit) { const w = W[lang][unit === 'pack' ? 'packs' : 'pieces'][form(n)]; return fill(w, { n: num(n, lang) }); }
  /**
   * build(opts) → { el, counts(), total(), set(key, n) }
   * opts.lines  [{ key, color: { name, hex } | null, line: 'M' (the line's own words), qty }]  (grouped by colour, in order)
   * opts.counts { [key]: n }  preset (her pick)       opts.lang 'ar' | 'en' (default: the page's)
   * opts.unit   'piece' | 'pack'                      opts.legend / opts.hints [..] (default: Management's words)
   * opts.total  true (default: «هتتعمل تاني: … من …» as .na-note) | false | fn(total, of, lang) → text
   * opts.head   true (default) the column words over the rows     opts.onChange(total, counts)
   */
  function build(opts) {
    const lang = opts.lang || langOf(); const L = W[lang]; const unit = opts.unit || 'piece';
    const counts = {}; opts.lines.forEach((l) => { counts[l.key] = Math.max(0, Math.min(l.qty, Number((opts.counts || {})[l.key]) || 0)); });
    const of = opts.lines.reduce((s, l) => s + l.qty, 0);
    const el = document.createElement('fieldset'); el.className = 'field ask-pieces'; el.setAttribute('data-ask-pieces', '');
    const hints = opts.hints !== undefined ? opts.hints : [L.whichHint];
    let html = `<legend>${esc(opts.legend || L.which)}</legend>${hints.map((h) => `<p class="ap-hint">${esc(h)}</p>`).join('')}<div class="ap-rows" tabindex="-1">`;
    if (opts.head !== false) html += `<div class="ap-head" aria-hidden="true"><span class="ap-h-line"><span></span><span class="ap-h-of">${esc(L.colOrdered)}</span></span><span class="ap-h-again">${esc(L.colAgain)}</span></div>`;
    let last = null;
    opts.lines.forEach((l) => {
      const cname = l.color ? l.color.name : '';
      if (cname && cname !== last) { html += `<div class="ap-grp">${l.color.hex ? `<span class="qty-dot" style="background:${esc(l.color.hex)}"></span>` : ''}<bdi>${esc(cname)}</bdi></div>`; last = cname; }
      const say = [cname, l.line].filter(Boolean).join(' ');
      html += `<div class="ap-row" data-ap-key="${esc(l.key)}"><span class="ap-line"><b><bdi>${esc(l.line)}</bdi></b><span class="ap-of">${esc(fill(L.ofN, { n: num(l.qty, lang) }))}</span></span>`
        + `<span class="qty-step" dir="ltr" role="group" aria-label="${esc(say)}"><button type="button" class="btn" data-ap-less aria-label="${esc(fill(L.less, { line: say }))}">−</button>`
        + `<output class="qty-n" aria-live="polite"></output><button type="button" class="btn" data-ap-more aria-label="${esc(fill(L.more, { line: say }))}">+</button></span></div>`;
    });
    html += '</div>';
    if (opts.total !== false) html += '<p class="na-note ap-total" data-ap-total></p>';
    el.innerHTML = html;
    const total = () => Object.values(counts).reduce((s, n) => s + n, 0);
    function paint() {
      opts.lines.forEach((l) => {
        const row = el.querySelector(`[data-ap-key="${CSS.escape(String(l.key))}"]`); const n = counts[l.key];
        row.querySelector('output').textContent = num(n, lang); row.classList.toggle('is-on', n > 0);
        row.querySelector('[data-ap-less]').disabled = n <= 0; row.querySelector('[data-ap-more]').disabled = n >= l.qty;
      });
      const t = el.querySelector('[data-ap-total]');
      if (t) t.textContent = typeof opts.total === 'function' ? opts.total(total(), of, lang) : fill(L.total, { pieces: count(total(), lang, unit), of: num(of, lang) });
      if (opts.onChange) opts.onChange(total(), Object.assign({}, counts));
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ap-less],[data-ap-more]'); if (!b || b.disabled) return;
      const key = b.closest('[data-ap-key]').dataset.apKey; const l = opts.lines.find((x) => String(x.key) === key);
      counts[l.key] = Math.max(0, Math.min(l.qty, counts[l.key] + (b.hasAttribute('data-ap-more') ? 1 : -1))); paint();
    });
    paint();
    /** Once in the page: the rows open at the first line with a count (her pick), its colour's header in view. */
    function reveal() {
      const rows = el.querySelector('.ap-rows'); const on = el.querySelector('.ap-row.is-on'); if (!rows || !on) return;
      let top = on; const prev = on.previousElementSibling; if (prev && prev.classList.contains('ap-grp')) top = prev;
      const head = el.querySelector('.ap-head');
      rows.scrollTop = Math.max(0, top.getBoundingClientRect().top - rows.getBoundingClientRect().top + rows.scrollTop - (head ? head.offsetHeight : 0) - 4);
    }
    return { el, counts: () => Object.assign({}, counts), total, of, reveal, set: (k, n) => { counts[k] = n; paint(); } };
  }
  /** The shop's colour dots for the sample order's colours (the swatches the product uses). */
  const HEX = { white: '#ffffff', black: '#111111', navy: '#1f2a44', red: '#c62828', heather: '#9e9e9e' };
  /** A dashboard askForm dialog that holds the field: keeps to the screen, sticky foot, buttons sized to their words. */
  const fit = (dlg) => { if (dlg) dlg.classList.add('pieces-fit'); return dlg; };
  window.PiecesMock = { build, count, fit, words: W, HEX };
})();
