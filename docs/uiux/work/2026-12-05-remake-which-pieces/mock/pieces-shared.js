/* Shared mock (designer G, #337): builds the piece rows `.ask-pieces` from a list of lines and preset counts.
   Words: ux-spec.md section 5 (keys named beside each). Digits through POD.num when the page has it (Arabic digits in
   Arabic). Load pieces-shared.css with it. Usage: see PIECES-READY. */
(function () {
  const W = {
    ar: { which: 'أنهي قطع تتعمل تاني؟', whichHint: 'دول بس اللي هيرجعوا للإنتاج وللمطبعة/الورشة.', fromCustomer: 'متعبّية من اختيار العميل، وتقدر تغيّرها.',
      colOrdered: 'اتطلب', colAgain: 'تتعمل تاني', ofN: 'من {n}', less: 'واحدة أقل: {line}', more: 'واحدة كمان: {line}',
      total: 'هتتعمل تاني: {pieces} من {of}', none: 'لسه ما اخترتش ولا قطعة من {of}', customerPick: 'العميل اختار: {list}',
      packLine: 'باكو {copies}', ofPacks: { one: 'من باكو واحد', two: 'من باكوين', few: 'من {n} باكوهات', many: 'من {n} باكو' },
      howManyBad: 'كام واحدة فيها المشكلة؟', howManyPacksBad: 'كام باكو فيه المشكلة؟', howManyHint: 'اختار من كل لون ومقاس.', pickOne: 'اختار قطعة واحدة على الأقل.', packsOnly: 'الباكو بيتعمل تاني كله.',
      pieces: { one: 'قطعة واحدة', two: 'قطعتين', few: '{n} قطع', many: '{n} قطعة' }, packs: { one: 'باكو واحد', two: '{n} باكو', few: '{n} باكو', many: '{n} باكو' } },
    en: { which: 'Which pieces to make again?', whichHint: 'Only these go back to Production and to the printer or workshop.', fromCustomer: "Filled in from the customer's choice; you can change it.",
      colOrdered: 'Ordered', colAgain: 'Again', ofN: 'of {n}', less: 'One less: {line}', more: 'One more: {line}',
      total: 'To be made again: {pieces} of {of}', none: 'None chosen yet, of {of}', customerPick: 'The customer chose: {list}',
      packLine: 'Pack of {copies}', ofPacks: { one: 'of 1 pack', two: 'of 2 packs', few: 'of {n} packs', many: 'of {n} packs' },
      howManyBad: 'How many have the problem?', howManyPacksBad: 'How many packs have the problem?', howManyHint: 'Choose from each colour and size.', pickOne: 'Choose at least one piece.', packsOnly: 'Packs are made again whole.',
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
      const say = [cname, unit === 'pack' && opts.packWords !== false ? fill(L.packLine, { copies: l.line }) : l.line].filter(Boolean).join(' ');
      // packs (QA 10): «باكو ١٠٠ كارت» / «من باكوين» (opts.packWords false: the line's words as given)
      const pk = unit === 'pack' && opts.packWords !== false;
      const lineTxt = pk ? fill(L.packLine, { copies: l.line }) : l.line;
      const ofTxt = pk ? fill(L.ofPacks[form(l.qty)], { n: num(l.qty, lang) }) : fill(L.ofN, { n: num(l.qty, lang) });
      html += `<div class="ap-row" data-ap-key="${esc(l.key)}"><span class="ap-line"><b><bdi>${esc(lineTxt)}</bdi></b><span class="ap-of">${esc(ofTxt)}</span></span>`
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
      // at zero: «لسه ما اخترتش ولا قطعة من ٢٣» (QA 8), never «٠ قطعة»
      if (t) t.textContent = typeof opts.total === 'function' ? opts.total(total(), of, lang) : total() === 0 ? fill(L.none, { of: num(of, lang) }) : fill(L.total, { pieces: count(total(), lang, unit), of: num(of, lang) });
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
  /** «العميل اختار: أسود M ×١» (remake.customerPick): a fixed hint, from her pick, not from the current counts. */
  function pickText(lines, pick, lang, unit) {
    lang = lang || langOf(); const L = W[lang];
    // packs read as the report card does: «باكو واحد (١٠٠ كارت)»
    const one = (l) => (unit === 'pack' ? `${count(pick[l.key], lang, 'pack')} (${l.line})` : `${[l.color ? l.color.name : '', l.line].filter(Boolean).join(' ')} ×${num(pick[l.key], lang)}`);
    const list = lines.filter((l) => (pick || {})[l.key]).map(one).join(lang === 'ar' ? '، ' : ', ');
    return list ? fill(L.customerPick, { list }) : '';
  }
  /** A dashboard askForm dialog that holds the field: keeps to the screen, sticky foot, buttons sized to their words. */
  const fit = (dlg) => { if (dlg) dlg.classList.add('pieces-fit'); return dlg; };
  // ==== R2: names lists and photo sets (ux-spec §11.5 words, ds-check "R2", ruling 18) ====
  const T = {
    ar: { whichNames: 'أنهي أسماء فيها المشكلة؟', remakeWhichNames: 'أنهي أسماء تتعمل تاني؟', remakeWhichPhotos: 'أنهي صور تتعمل تاني؟', photosList: 'الصور {list}', namesLabel: 'الأسماء: {list}', photosLabel: 'الصور: {list}',
      checkNames: { one: 'إعادة: افحص الاسم ده بس', two: 'إعادة: افحص الاسمين دول بس', few: 'إعادة: افحص الـ{n} أسماء دول بس', many: 'إعادة: افحص الـ{n} اسم دول بس' },
      checkPhotos: { one: 'إعادة: افحص الصورة دي بس', two: 'إعادة: افحص الصورتين دول بس', few: 'إعادة: افحص الـ{n} صور دول بس', many: 'إعادة: افحص الـ{n} صورة دول بس' }, whichPhotos: 'أنهي صور فيها المشكلة؟', copiesBad: 'كام نسخة فيها المشكلة؟',
      searchNames: 'دوّر على اسم', searchPhotos: 'دوّر برقم الصورة', noNameMatch: 'مفيش اسم بالكلام ده.', noPhotoMatch: 'مفيش صورة بالرقم ده.',
      showMore: 'اعرض {n} كمان', ticked: 'اخترت {count} من {of}: {list}', tickedAll: 'اخترت الـ{of} كلهم', tickAll: 'كلهم فيهم المشكلة',
      untickAll: 'شيل الكل', rowNo: '#{n}', photoNo: 'الصورة {n}', pickNames: 'اختار اسم واحد على الأقل.', pickPhotos: 'اختار صورة واحدة على الأقل.',
      andMore: 'و{n} كمان', noneNames: 'لسه ما اخترتش ولا اسم من {of}', nonePhotos: 'لسه ما اخترتش ولا صورة من {of}',
      totalAll: 'هتتعمل تاني: الـ{of} كلهم', ofN: 'من {n}', packWords: 'باكو {copies}', sep: '، ',
      names: { one: 'اسم واحد', two: 'اسمين', few: '{n} أسماء', many: '{n} اسم' },
      photos: { one: 'صورة واحدة', two: 'صورتين', few: '{n} صور', many: '{n} صورة' },
      copies: { one: 'نسخة واحدة', two: 'نسختين', few: '{n} نسخ', many: '{n} نسخة' } },
    en: { whichNames: 'Which names have the problem?', remakeWhichNames: 'Which names to make again?', remakeWhichPhotos: 'Which photos to make again?', photosList: 'photos {list}', namesLabel: 'Names: {list}', photosLabel: 'Photos: {list}',
      checkNames: { one: 'Remake: check this name only', two: 'Remake: check these 2 names only', few: 'Remake: check these {n} names only', many: 'Remake: check these {n} names only' },
      checkPhotos: { one: 'Remake: check this photo only', two: 'Remake: check these 2 photos only', few: 'Remake: check these {n} photos only', many: 'Remake: check these {n} photos only' }, whichPhotos: 'Which photos have the problem?', copiesBad: 'How many copies have the problem?',
      searchNames: 'Look for a name', searchPhotos: 'Look for a photo number', noNameMatch: 'No name matches that.', noPhotoMatch: 'No photo has that number.',
      showMore: 'Show {n} more', ticked: 'You chose {count} of {of}: {list}', tickedAll: 'You chose all {of}', tickAll: 'They all have the problem',
      untickAll: 'Clear all', rowNo: '#{n}', photoNo: 'Photo {n}', pickNames: 'Choose at least one name.', pickPhotos: 'Choose at least one photo.',
      andMore: 'and {n} more', noneNames: 'No name chosen yet, of {of}', nonePhotos: 'No photo chosen yet, of {of}',
      totalAll: 'To be made again: all {of}', ofN: 'of {n}', packWords: 'Pack of {copies}', sep: ', ',
      names: { one: '1 name', two: '2 names', few: '{n} names', many: '{n} names' },
      photos: { one: '1 photo', two: '2 photos', few: '{n} photos', many: '{n} photos' },
      copies: { one: '1 copy', two: '2 copies', few: '{n} copies', many: '{n} copies' } },
  };
  const counted = (n, lang, kind) => fill(T[lang][kind][form(n)], { n: num(n, lang) });
  /** Search text: Arabic digits → Latin, hamza forms / ta marbuta / alef maqsura folded, marks dropped, lower case. */
  const fold = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6F0))
    .replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase().replace(/\s+/g, ' ').trim();
  /**
   * buildTicks(opts) → { el, counts(), total(), of, ticked(), reveal(), set(key, n), search(q), showMore(), error(on) }
   * opts.kind   'names' | 'photos'
   * opts.rows   names:  [{ key, name, no, details: 'M، أسود' | '', cells: [all the row's cells, for the search], pack: '100 كارت' | null }]
   *             photos: [{ key, n, size: '١٠ × ١٥ سم', copies, thumb: url | null }]          (key = the row index / photo number)
   * opts.ticks  { [key]: copies }  preset (her pick; a name is 1)     opts.lang 'ar' | 'en'
   * opts.note   'total' (Management, default: one note «هتتعمل تاني: اسمين من ٦٠ (…)» + «شيل الكل») | 'chosen' (her form: «اخترت …», hidden at none)
   * opts.total  fn(n, of, lang, kindWord) → the note's lead text (e.g. remake.totalRemade); default remake.total in names/photos
   * opts.noteClass  the note's box: 'na-note' (default, the dashboard) | 'help-about' (her sheet, help.css:111)
   * opts.legend / opts.hints [..]   opts.searchFrom (default 10: a search above 10 rows)   opts.page (default 50)
   * opts.onChange(total, counts, ticked)
   * Ticks live here, not in the DOM: filtering and paging never lose them.
   */
  function buildTicks(opts) {
    const lang = opts.lang || langOf(); const L = T[lang]; const kind = opts.kind === 'photos' ? 'photos' : 'names';
    const rows = opts.rows; const of = rows.length; const page = opts.page || 50; const noteMode = opts.note || 'total';
    const ticks = new Map(); rows.forEach((r) => { const v = Number((opts.ticks || {})[r.key]) || 0; if (v > 0) ticks.set(String(r.key), kind === 'photos' ? Math.min(v, r.copies || 1) : 1); });
    const byKey = new Map(rows.map((r) => [String(r.key), r]));
    // a name that appears more than once is told apart by its row number in every list («أحمد علي #١٢»)
    const twice = new Set(); if (kind === 'names') { const seen = {}; rows.forEach((r) => { const k = fold(r.name); seen[k] = (seen[k] || 0) + 1; }); rows.forEach((r) => { if (seen[fold(r.name)] > 1) twice.add(String(r.key)); }); }
    const label = (r) => (kind === 'photos' ? num(r.n, lang) : twice.has(String(r.key)) ? `${r.name} \u2066${fill(L.rowNo, { n: num(r.no, lang) })}\u2069` : r.name);
    const hay = rows.map((r) => (kind === 'photos' ? String(r.n) : fold([r.name, ...(r.cells || []), r.details || ''].join(' '))));
    let q = ''; let shown = page;
    const uid = 'apt' + Math.random().toString(36).slice(2, 8);
    const el = document.createElement('fieldset'); el.className = 'field ask-pieces'; el.setAttribute('data-ask-pieces', ''); el.dataset.apKind = kind;
    const hints = opts.hints !== undefined ? opts.hints : [W[lang].whichHint];
    const withSearch = of > (opts.searchFrom == null ? 10 : opts.searchFrom);
    el.innerHTML = `<legend>${esc(opts.legend || (kind === 'photos' ? L.whichPhotos : L.whichNames))}</legend>${hints.map((h) => `<p class="ap-hint">${esc(h)}</p>`).join('')}`
      + (withSearch ? `<div class="ap-search"><label for="${uid}-q">${esc(kind === 'photos' ? L.searchPhotos : L.searchNames)}</label>`
        + `<input id="${uid}-q" type="text" autocomplete="off" enterkeyhint="search" inputmode="${kind === 'photos' ? 'numeric' : 'search'}" aria-controls="${uid}-rows">`
        + `<button type="button" class="btn ap-all">${esc(L.tickAll)}</button></div>` : '')
      + `<p class="${esc(opts.noteClass || 'na-note')} ap-chosen" role="status" aria-live="polite"><span class="ap-chosen-t"></span><button type="button" class="ap-clear">${esc(L.untickAll)}</button></p>`
      + `<div class="ap-rows" id="${uid}-rows" tabindex="-1"></div>`;
    const box = el.querySelector('.ap-rows'); const note = el.querySelector('.ap-chosen'); const input = el.querySelector('.ap-search input'); const allBtn = el.querySelector('.ap-all');
    const listOf = (keys, max, br) => { // br: the note's brackets, kept glued to the first and last name (never a «)» alone on a line)
      const items = keys.map((k) => { const r = byKey.get(k); const c = ticks.get(k);
        return kind === 'photos' && c > 1 ? `${label(r)} (${counted(c, lang, 'copies')})` : label(r); });
      const head = items.slice(0, max); const more = items.length - head.length;
      // each name its own <bdi> (an Arabic name in an English line never breaks across it, consistency fix 3)
      // Arabic names are joined by «، » in an English line too (QA R2 issue 6): the comma of the names' own script
      const sep = head.some((x) => /[\u0600-\u06FF]/.test(x)) && !head.every((x) => /^[\d\u0660-\u0669 ()]+$/.test(x)) ? '، ' : L.sep;
      const bdir = (x) => (/[A-Za-z\u0620-\u064A]/.test(x) ? '' : ` dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`); // a bare number takes the line's direction (its brackets would mirror wrong)
      const bits = head.map((x, i) => `<bdi${bdir(x)}>${br && i === 0 ? '(' : ''}${esc(x)}${br && i === head.length - 1 && !(more > 0) ? ')' : ''}</bdi>`);
      return bits.join(sep) + (more > 0 ? `${lang === 'ar' ? ' ' : ', '}<bdi>${esc(fill(L.andMore, { n: num(more, lang) }))}${br ? ')' : ''}</bdi>` : '');
    };
    const total = () => [...ticks.values()].reduce((s, n) => s + n, 0);
    function rowHtml(r, i) {
      const k = String(r.key); const on = ticks.has(k); const id = `${uid}-${i}`;
      const name = kind === 'photos' ? fill(L.photoNo, { n: num(r.n, lang) }) : r.name;
      const bits = kind === 'photos' ? [r.size, (r.copies || 1) > 1 ? counted(r.copies, lang, 'copies') : '']
        : [r.details, r.pack ? fill(L.packWords, { copies: r.pack }) : ''];
      const no = kind === 'names' ? `<bdi class="ap-no" dir="ltr">${esc(fill(L.rowNo, { n: num(r.no, lang) }))}</bdi>` : '';
      const det = [no, ...bits.filter(Boolean).map((b) => `<bdi>${esc(b)}</bdi>`)].filter(Boolean).join(lang === 'ar' ? '، ' : ' · '); // (never «·» in Arabic: it reads as the digit zero «٠»)
      const thumb = kind === 'photos' ? (r.thumb ? `<span class="ap-thumb"><img alt="" src="${esc(r.thumb)}" loading="lazy" decoding="async"></span>` : '<span class="ap-thumb is-none"></span>') : '';
      let h = `<div class="ap-row ap-tick${on ? ' is-on' : ''}" data-ap-key="${esc(k)}"><label for="${id}"${kind === 'names' ? ` title="${esc(r.name)}"` : ''}><input id="${id}" type="checkbox"${on ? ' checked' : ''}>${thumb}`
        + `<span class="ap-line"><b class="ap-name"><bdi dir="auto">${esc(name)}</bdi></b><span class="ap-of">${det}</span></span></label>`;
      if (kind === 'photos' && (r.copies || 1) > 1) {
        const c = ticks.get(k) || 1; const say = fill(L.photoNo, { n: num(r.n, lang) });
        h += `<div class="ap-copies"><span class="ap-copies-t">${esc(L.copiesBad)}</span><span class="ap-of">${esc(fill(L.ofN, { n: num(r.copies, lang) }))}</span>`
          + `<span class="qty-step" dir="ltr" role="group" aria-label="${esc(say)}"><button type="button" class="btn" data-ap-less aria-label="${esc(fill(W[lang].less, { line: say }))}"${c <= 1 ? ' disabled' : ''}>−</button>`
          + `<output class="qty-n" aria-live="polite">${esc(num(c, lang))}</output><button type="button" class="btn" data-ap-more aria-label="${esc(fill(W[lang].more, { line: say }))}"${c >= r.copies ? ' disabled' : ''}>+</button></span></div>`;
      }
      return h + '</div>';
    }
    function matches() { if (!q) return rows.map((r, i) => i); const f = fold(q); return rows.map((r, i) => i).filter((i) => (kind === 'photos' ? hay[i].startsWith(f.replace(/\D/g, '')) && f.replace(/\D/g, '') : hay[i].includes(f))); }
    function paintRows() {
      const idx = matches(); const vis = idx.slice(0, shown);
      let h = vis.map((i) => rowHtml(rows[i], i)).join('');
      if (!idx.length) h = `<p class="ap-hint">${esc(kind === 'photos' ? L.noPhotoMatch : L.noNameMatch)}</p>`;
      const rest = idx.length - vis.length;
      if (rest > 0) h += `<button type="button" class="btn btn-block ap-more">${esc(fill(L.showMore, { n: num(Math.min(page, rest), lang) }))}</button>`;
      box.innerHTML = h;
    }
    function paintNote() {
      const keys = rows.map((r) => String(r.key)).filter((k) => ticks.has(k)); const n = keys.length; const t = note.querySelector('.ap-chosen-t');
      const kindWord = (x) => counted(x, lang, kind);
      let lead; let list = '';
      if (noteMode === 'chosen') {
        note.hidden = n === 0;
        lead = n === of && of > 1 ? fill(L.tickedAll, { of: num(of, lang) }) : fill(L.ticked, { count: kindWord(n), of: num(of, lang), list: '\u0000' });
        if (lead.includes('\u0000')) { const [a] = lead.split('\u0000'); lead = a; list = listOf(keys, 3); }
        t.innerHTML = esc(lead) + (list ? `<span class="ap-chosen-list">${list}</span>` : '');
      } else {
        note.hidden = false;
        const copies = total();
        if (n === 0) lead = fill(kind === 'photos' ? L.nonePhotos : L.noneNames, { of: num(of, lang) });
        else if (typeof opts.total === 'function') lead = opts.total(n, of, lang, kindWord(n) + (kind === 'photos' ? ` (${counted(copies, lang, 'copies')})` : ''));
        else if (n === of && of > 1) lead = fill(L.totalAll, { of: num(of, lang) });
        else lead = fill(W[lang].total, { pieces: kindWord(n) + (kind === 'photos' ? ` (${counted(copies, lang, 'copies')})` : ''), of: num(of, lang) });
        if (n && !(n === of && of > 1)) list = listOf(keys, 3, true);
        t.innerHTML = `<b>${esc(lead)}</b>` + (list ? ` <span class="ap-chosen-list">${list}</span>` : '');
      }
      note.querySelector('.ap-clear').hidden = n === 0;
      if (allBtn) allBtn.disabled = !!q || n === of;
      if (opts.onChange) opts.onChange(total(), counts(), n);
    }
    const counts = () => { const o = {}; ticks.forEach((v, k) => { o[k] = v; }); return o; };
    function paintRow(k) { const i = rows.findIndex((r) => String(r.key) === k); const cur = box.querySelector(`[data-ap-key="${CSS.escape(k)}"]`); if (cur) { const tmp = document.createElement('div'); tmp.innerHTML = rowHtml(rows[i], i); const fresh = tmp.firstElementChild; cur.replaceWith(fresh); return fresh; } return null; }
    el.addEventListener('change', (e) => {
      const cb = e.target.closest('.ap-tick input[type=checkbox]'); if (!cb) return; const k = cb.closest('[data-ap-key]').dataset.apKey;
      if (cb.checked) ticks.set(k, kind === 'photos' && ticks.get(k) ? ticks.get(k) : 1); else ticks.delete(k);
      const fresh = paintRow(k); if (fresh) fresh.querySelector('input').focus(); paintNote();
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ap-less],[data-ap-more]');
      if (b && !b.disabled) { const k = b.closest('[data-ap-key]').dataset.apKey; const r = byKey.get(k); const v = (ticks.get(k) || 1) + (b.hasAttribute('data-ap-more') ? 1 : -1); ticks.set(k, Math.max(1, Math.min(r.copies, v)));
        const fresh = paintRow(k); if (fresh) fresh.querySelector(b.hasAttribute('data-ap-more') ? '[data-ap-more]' : '[data-ap-less]').focus(); paintNote(); return; }
      if (e.target.closest('.ap-more')) { showMore(); return; }
      if (e.target.closest('.ap-clear')) { ticks.clear(); paintRows(); paintNote(); (input || box).focus(); return; }
      if (e.target.closest('.ap-all') && !q) { rows.forEach((r) => ticks.set(String(r.key), kind === 'photos' ? (r.copies || 1) : 1)); paintRows(); paintNote(); }
    });
    if (input) input.addEventListener('input', () => { q = input.value; shown = page; paintRows(); paintNote(); });
    // a thumbnail that did not load: the same empty 52 px box (help-pic-none), still tickable; the number is in the row's text
    el.addEventListener('error', (e) => { const img = e.target; if (img && img.tagName === 'IMG' && img.parentElement && img.parentElement.classList.contains('ap-thumb')) { img.parentElement.classList.add('is-none'); img.remove(); } }, true);
    function showMore() { const btn = box.querySelector('.ap-more'); const first = box.querySelectorAll('.ap-tick').length; shown += page; paintRows(); const nb = box.querySelector('.ap-more'); const nr = box.querySelectorAll('.ap-tick')[first]; if (nb) nb.focus(); else if (nr) nr.querySelector('input').focus(); return !!btn; }
    paintRows(); paintNote();
    /** Once in the page: the rows open at the first ticked row. */
    function reveal() { const on = box.querySelector('.ap-tick.is-on'); if (!on) return; const top = on.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop; if (top + on.offsetHeight > box.clientHeight) box.scrollTop = Math.max(0, top - 4); }
    return { el, counts, total, of, ticked: () => ticks.size, reveal, showMore,
      search: (s) => { if (input) { input.value = s; input.dispatchEvent(new Event('input', { bubbles: true })); } },
      set: (k, n) => { k = String(k); if (n > 0) ticks.set(k, kind === 'photos' ? Math.min(n, byKey.get(k).copies || 1) : 1); else ticks.delete(k); paintRow(k); paintNote(); },
      words: L };
  }
  /** «الصور ٧، ١٢» / «الصور ٧، ١٢ (نسختين)» (remake.photosList) from { n: copies }. Ruling 21a: a bracket after a photo's
   *  number is THAT photo's copies, only when more than 1; the total of copies is the total line's alone. */
  function photosPick(pick, lang) { lang = lang || langOf(); const L = T[lang]; const ks = Object.keys(pick || {}).map(Number).sort((a, b) => a - b);
    return fill(L.photosList, { list: ks.map((k) => num(k, lang) + (Number(pick[k]) > 1 ? ` (${counted(Number(pick[k]), lang, 'copies')})` : '')).join(L.sep) }); }
  window.PiecesMock = { build, buildTicks, photosPick, counted, count, fit, pickText, words: W, ticksWords: T, HEX };
})();
