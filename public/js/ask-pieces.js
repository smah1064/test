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

  // ==== #337 card R2: names lists and photo sets: the tick list in the same field (the approved mock's buildTicks) ====
  const tk = (k, p) => t(`ticks.${k}`, p);
  /** «اسمين» / «٣ صور» / «نسختين»: kind 'names' | 'photos' | 'copies'. */
  const counted = (n, kind) => tk(`${kind}.${form(n)}`, { n: num(n) });
  /** Search text: Arabic digits → Latin, hamza forms, «ة» and «ى» folded, marks dropped, lower case. */
  const fold = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6F0))
    .replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase().replace(/\s+/g, ' ').trim();
  /**
   * buildTicks(opts) → { el, counts(), total(), of, ticked(), reveal(), set(key, n), search(q), showMore(), error(on), picks() }
   *   opts.kind   'names' | 'photos'
   *   opts.rows   names:  [{ key (row index), name, no (its number, from 1), details ('M، أسود' | ''), cells [..], pack | null }]
   *               photos: [{ key (photo number), n, size ('١٠ × ١٥ سم'), copies, thumb: url | null }]
   *   opts.ticks  { [key]: copies } preset (her pick; a name is 1)
   *   opts.note   'total' (Management: «هتتعمل تاني: اسمين من ٦٠ (…)») | 'chosen' (her form: «اخترت …», hidden at none)
   *   opts.total  fn(n, of, kindWords) → the note's lead (e.g. remake.totalRemade); opts.noteClass 'na-note' | 'help-about'
   *   opts.legend, opts.hints [..], opts.searchFrom (10), opts.page (50), opts.onChange(total, counts, ticked)
   * Ticks live here, not in the page: the search and the paging never lose one. Dispatches 'ap-change' as build() does.
   */
  function buildTicks(opts) {
    const kind = opts.kind === 'photos' ? 'photos' : 'names';
    const rows = opts.rows || [];
    const of = rows.length;
    const page = opts.page || 50;
    const noteMode = opts.note || 'total';
    const ticks = new Map();
    rows.forEach((r) => { const v = Number((opts.ticks || {})[r.key]) || 0; if (v > 0) ticks.set(String(r.key), kind === 'photos' ? Math.min(v, r.copies || 1) : 1); });
    const byKey = new Map(rows.map((r) => [String(r.key), r]));
    // (A name that appears more than once is told apart by its number in every list: «أحمد علي #١٢».)
    const twice = new Set();
    if (kind === 'names') { const seen = {}; rows.forEach((r) => { const k = fold(r.name); seen[k] = (seen[k] || 0) + 1; }); rows.forEach((r) => { if (seen[fold(r.name)] > 1) twice.add(String(r.key)); }); }
    const label = (r) => (kind === 'photos' ? num(r.n) : twice.has(String(r.key)) ? `${r.name} ⁦${tk('rowNo', { n: num(r.no) })}⁩` : r.name);
    const hay = rows.map((r) => (kind === 'photos' ? String(r.n) : fold([r.name, ...(r.cells || []), r.details || ''].join(' '))));
    let q = '';
    let shown = page;
    const uid = `apt${Math.random().toString(36).slice(2, 8)}`;
    const el = document.createElement('fieldset');
    el.className = 'field ask-pieces';
    el.setAttribute('data-ask-pieces', '');
    el.dataset.apKind = kind;
    const hints = opts.hints !== undefined ? opts.hints : [t('remake.whichHint')];
    const withSearch = of > (opts.searchFrom == null ? 10 : opts.searchFrom);
    el.innerHTML = `<legend>${esc(opts.legend || tk(kind === 'photos' ? 'whichPhotos' : 'whichNames'))}</legend>${hints.filter(Boolean).map((h) => `<p class="ap-hint">${esc(h)}</p>`).join('')}`
      + (withSearch ? `<div class="ap-search"><label for="${uid}-q">${esc(tk(kind === 'photos' ? 'searchPhotos' : 'searchNames'))}</label>`
        + `<input id="${uid}-q" type="text" autocomplete="off" enterkeyhint="search" inputmode="${kind === 'photos' ? 'numeric' : 'search'}" aria-controls="${uid}-rows">`
        + `<button type="button" class="btn ap-all">${esc(tk('tickAll'))}</button></div>` : '')
      + `<p class="${esc(opts.noteClass || 'na-note')} ap-chosen" role="status" aria-live="polite"><span class="ap-chosen-t"></span><button type="button" class="ap-clear">${esc(tk('untickAll'))}</button></p>`
      + `<div class="ap-rows" id="${uid}-rows" tabindex="-1"></div><p class="ap-err help-err" role="alert" hidden></p>`;
    const box = el.querySelector('.ap-rows');
    const note = el.querySelector('.ap-chosen');
    const input = el.querySelector('.ap-search input');
    const allBtn = el.querySelector('.ap-all');
    const ar = lang() === 'ar';
    const listOf = (keys, max, br) => {
      const items = keys.map((k) => { const r = byKey.get(k); const c = ticks.get(k); return kind === 'photos' && c > 1 ? `${label(r)} (${counted(c, 'copies')})` : label(r); });
      const head = items.slice(0, max);
      const more = items.length - head.length;
      const sep = head.some((x) => /[؀-ۿ]/.test(x)) && !head.every((x) => /^[\d٠-٩ ()]+$/.test(x)) ? '، ' : tk('sep');
      const bdir = (x) => (/[A-Za-zؠ-ي]/.test(x) ? '' : ` dir="${ar ? 'rtl' : 'ltr'}"`);
      // (#378 point 3: the brackets outside the names' isolates, around the whole list: inside the first and last name's they
      // showed in the middle of an English line.)
      const bits = head.map((x) => `<bdi${bdir(x)}>${esc(x)}</bdi>`);
      return `${br ? '(' : ''}${bits.join(sep)}${more > 0 ? `${ar ? ' ' : ', '}<bdi>${esc(tk('andMore', { n: num(more) }))}</bdi>` : ''}${br ? ')' : ''}`;
    };
    const total = () => [...ticks.values()].reduce((s, n) => s + n, 0);
    function rowHtml(r, i) {
      const k = String(r.key);
      const on = ticks.has(k);
      const id = `${uid}-${i}`;
      const name = kind === 'photos' ? tk('photoNo', { n: num(r.n) }) : r.name;
      const bits = kind === 'photos' ? [r.size, (r.copies || 1) > 1 ? counted(r.copies, 'copies') : ''] : [r.details, r.pack ? tk('packWords', { copies: r.pack }) : ''];
      const no = kind === 'names' ? `<bdi class="ap-no" dir="ltr">${esc(tk('rowNo', { n: num(r.no) }))}</bdi>` : '';
      // (Never «·» in Arabic: beside Arabic digits it reads as a zero.)
      const det = [no, ...bits.filter(Boolean).map((b) => `<bdi>${esc(b)}</bdi>`)].filter(Boolean).join(ar ? '، ' : ' · ');
      const thumb = kind === 'photos' ? (r.thumb ? `<span class="ap-thumb"><img alt="" src="${esc(r.thumb)}" loading="lazy" decoding="async"></span>` : '<span class="ap-thumb is-none"></span>') : '';
      let h = `<div class="ap-row ap-tick${on ? ' is-on' : ''}" data-ap-key="${esc(k)}"><label for="${id}"${kind === 'names' ? ` title="${esc(r.name)}"` : ''}><input id="${id}" type="checkbox"${on ? ' checked' : ''}>${thumb}`
        + `<span class="ap-line"><b class="ap-name"><bdi dir="auto">${esc(name)}</bdi></b><span class="ap-of">${det}</span></span></label>`;
      if (kind === 'photos' && (r.copies || 1) > 1) {
        const c = ticks.get(k) || 1;
        const say = tk('photoNo', { n: num(r.n) });
        h += `<div class="ap-copies"><span class="ap-copies-t">${esc(tk('copiesBad'))}</span><span class="ap-of">${esc(t('remake.ofN', { n: num(r.copies) }))}</span>`
          + `<span class="qty-step" dir="ltr" role="group" aria-label="${esc(say)}"><button type="button" class="btn" data-ap-less aria-label="${esc(t('remake.less', { line: say }))}"${c <= 1 ? ' disabled' : ''}>−</button>`
          + `<output class="qty-n" aria-live="polite">${esc(num(c))}</output><button type="button" class="btn" data-ap-more aria-label="${esc(t('remake.more', { line: say }))}"${c >= r.copies ? ' disabled' : ''}>+</button></span></div>`;
      }
      return `${h}</div>`;
    }
    function matches() {
      const all = rows.map((r, i) => i);
      if (!q) return all;
      const f = fold(q);
      const d = f.replace(/\D/g, '');
      return all.filter((i) => (kind === 'photos' ? d && hay[i].startsWith(d) : hay[i].includes(f)));
    }
    function paintRows() {
      const idx = matches();
      const vis = idx.slice(0, shown);
      let h = vis.map((i) => rowHtml(rows[i], i)).join('');
      if (!idx.length) h = `<p class="ap-hint">${esc(tk(kind === 'photos' ? 'noPhotoMatch' : 'noNameMatch'))}</p>`;
      const rest = idx.length - vis.length;
      if (rest > 0) h += `<button type="button" class="btn btn-block ap-more">${esc(tk('showMore', { n: num(Math.min(page, rest)) }))}</button>`;
      box.innerHTML = h;
    }
    const counts = () => { const o = {}; ticks.forEach((v, k) => { o[k] = v; }); return o; };
    function paintNote() {
      const keys = rows.map((r) => String(r.key)).filter((k) => ticks.has(k));
      const n = keys.length;
      const tEl = note.querySelector('.ap-chosen-t');
      const kindWord = (x) => counted(x, kind);
      let lead;
      let list = '';
      if (noteMode === 'chosen') {
        note.hidden = n === 0;
        lead = n === of && of > 1 ? tk('tickedAll', { of: num(of) }) : tk('ticked', { count: kindWord(n), of: num(of), list: '\u0000' });
        if (lead.includes('\u0000')) { lead = lead.split('\u0000')[0]; list = listOf(keys, 3); }
        tEl.innerHTML = esc(lead) + (list ? `<span class="ap-chosen-list">${list}</span>` : '');
      } else {
        note.hidden = false;
        const copies = total();
        const words = kindWord(n) + (kind === 'photos' ? ` (${counted(copies, 'copies')})` : '');
        if (n === 0) lead = tk(kind === 'photos' ? 'nonePhotos' : 'noneNames', { of: num(of) });
        else if (typeof opts.total === 'function') lead = opts.total(n, of, words);
        else if (n === of && of > 1) lead = tk('totalAll', { of: num(of) });
        else lead = t('remake.total', { pieces: words, of: num(of) });
        if (n && !(n === of && of > 1)) list = listOf(keys, 3, true);
        tEl.innerHTML = `<b>${esc(lead)}</b>${list ? ` <span class="ap-chosen-list">${list}</span>` : ''}`;
      }
      note.querySelector('.ap-clear').hidden = n === 0;
      if (allBtn) allBtn.disabled = Boolean(q) || n === of;
      if (n > 0) error(false);
      if (opts.onChange) opts.onChange(total(), counts(), n);
      el.dispatchEvent(new CustomEvent('ap-change', { bubbles: true, detail: { total: total(), ticked: n } }));
    }
    function paintRow(k) {
      const i = rows.findIndex((r) => String(r.key) === k);
      const cur = box.querySelector(`[data-ap-key="${CSS.escape(k)}"]`);
      if (!cur) return null;
      const tmp = document.createElement('div');
      tmp.innerHTML = rowHtml(rows[i], i);
      const fresh = tmp.firstElementChild;
      cur.replaceWith(fresh);
      return fresh;
    }
    function error(on, text) {
      const m = el.querySelector('.ap-err');
      el.classList.toggle('has-error', Boolean(on));
      if (!on) { m.hidden = true; return; }
      m.textContent = text || '';
      m.hidden = !text;
      const first = input || el.querySelector('.ap-tick input');
      if (first) first.focus();
    }
    el.addEventListener('change', (e) => {
      const cb = e.target.closest('.ap-tick input[type=checkbox]');
      if (!cb) return;
      const k = cb.closest('[data-ap-key]').dataset.apKey;
      // (A photo ticked newly starts at 1 copy.)
      if (cb.checked) ticks.set(k, kind === 'photos' && ticks.get(k) ? ticks.get(k) : 1); else ticks.delete(k);
      const fresh = paintRow(k);
      if (fresh) fresh.querySelector('input').focus();
      paintNote();
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ap-less],[data-ap-more]');
      if (b && !b.disabled) {
        const k = b.closest('[data-ap-key]').dataset.apKey;
        const r = byKey.get(k);
        ticks.set(k, Math.max(1, Math.min(r.copies, (ticks.get(k) || 1) + (b.hasAttribute('data-ap-more') ? 1 : -1))));
        const fresh = paintRow(k);
        if (fresh) fresh.querySelector(b.hasAttribute('data-ap-more') ? '[data-ap-more]' : '[data-ap-less]').focus();
        paintNote();
        return;
      }
      if (e.target.closest('.ap-more')) { showMore(); return; }
      if (e.target.closest('.ap-clear')) { ticks.clear(); paintRows(); paintNote(); (input || box).focus(); return; }
      if (e.target.closest('.ap-all') && !q) { rows.forEach((r) => ticks.set(String(r.key), kind === 'photos' ? (r.copies || 1) : 1)); paintRows(); paintNote(); }
    });
    if (input) input.addEventListener('input', () => { q = input.value; shown = page; paintRows(); paintNote(); });
    // (A thumbnail that did not load: the same empty 52 px box, still tickable; its number is in the row's text.)
    el.addEventListener('error', (e) => { const img = e.target; if (img && img.tagName === 'IMG' && img.parentElement && img.parentElement.classList.contains('ap-thumb')) { img.parentElement.classList.add('is-none'); img.remove(); } }, true);
    function showMore() {
      const first = box.querySelectorAll('.ap-tick').length;
      shown += page;
      paintRows();
      const nb = box.querySelector('.ap-more');
      const nr = box.querySelectorAll('.ap-tick')[first];
      if (nb) nb.focus(); else if (nr) nr.querySelector('input').focus();
    }
    paintRows();
    paintNote();
    function reveal() {
      const on = box.querySelector('.ap-tick.is-on');
      if (!on) return;
      const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      if (top + on.offsetHeight > box.clientHeight) box.scrollTop = Math.max(0, top - 4);
    }
    /** The pick as the server takes it: names [i, …]; photos [{ n, copies }]. In the list's order. */
    const picks = () => {
      const keys = rows.map((r) => String(r.key)).filter((k) => ticks.has(k));
      return kind === 'photos' ? keys.map((k) => ({ n: Number(k), copies: ticks.get(k) })) : keys.map(Number);
    };
    return {
      el, counts, total, of, kind, error, reveal, showMore, picks,
      ticked: () => ticks.size,
      pieces: picks,
      search: (s) => { if (input) { input.value = s; input.dispatchEvent(new Event('input', { bubbles: true })); } },
      set: (k, n) => { k = String(k); if (n > 0) ticks.set(k, kind === 'photos' ? Math.min(n, byKey.get(k).copies || 1) : 1); else ticks.delete(k); paintRow(k); paintNote(); },
    };
  }
  /** «الصور ٧، ١٢ (نسختين)» (ticks.photosList) from [{ n, copies }]: a bracket after a photo is that photo's copies, above 1. */
  const photosList = (prints) => tk('photosList', { list: (prints || []).map((p) => num(p.n) + (Number(p.copies) > 1 ? ` (${counted(Number(p.copies), 'copies')})` : '')).join(lang() === 'ar' ? '، ' : ', ') });
  /** «منى سامي، يوسف عادل» (the first `max`, then «و{n} كمان») from [{ i, name }]. */
  const namesList = (rows, max = 3) => {
    // (#378: each name isolated, so Arabic names keep their order inside an English line.)
    const list = (rows || []).slice(0, max).map((r) => `\u2068${r.name || tk('rowNo', { n: num(r.i + 1) })}\u2069`);
    const more = (rows || []).length - list.length;
    return list.join(lang() === 'ar' ? '، ' : ', ') + (more > 0 ? `${lang() === 'ar' ? ' ' : ', '}${tk('andMore', { n: num(more) })}` : '');
  };
  /** «قطعة واحدة / قطعتين / ٣ قطع / ١١ قطعة», or packs «باكو واحد…». */
  const count = (n, pack) => t(`remake.${pack ? 'packs' : 'pieces'}.${form(n)}`, { n: num(n) });
  window.AskPieces = { build, buildTicks, listText, fit, count, form, counted, photosList, namesList, fold };
})();
