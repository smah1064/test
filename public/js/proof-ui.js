/* One proof, drawn the same way at checkout and on /proof: product, colour, size or pieces,
   every printed side (mockup + the print file on a checkerboard, physical size, trim/safe lines),
   book pages, the first rows of a name list, the automatic checks and whether our team checks it.
   Needs common.js (POD) and i18n-proof.js. */
(function () {
  'use strict';
  const { esc, t, tr } = POD;
  const GP = window.PODGlossProof || { nameHtml: () => '', groupHtml: () => '', summaryRows: () => [], bareSides: () => [] }; // ed: raised gloss (#306): the gloss views and rows live in public/js/gloss-proof.js; bareSides: no-gloss fallback
  const cm = (inches) => POD.num(Math.round(inches * 2.54 * 10) / 10);
  // An engraved, laser-cut or CNC piece is made, not printed: its proof takes the '.make' wording of a text, per proof,
  // as the cart lists printed and made items together (QA #99, L-4a: «اللي هيتطبع» under an engraved lantern).
  // (#340: the proof itself, so a folder on the real black card takes the made words too: POD.isMade reads its colour.)
  const tm = (proof, key, params) => POD.tMade(key, params, proof || '');
  const FL = () => window.POD_FINISH_LIST || null; // public/js/finish-list.js (#340): the one list of finishes

  /**
   * #340: the finishes on this proof, one line per pass ({ pass, name }), from its sides' `finishes` (the server's order of the
   * passes; a pass on two sides is listed once). [] without finishes.
   */
  function finishLines(proof) {
    const seen = new Map();
    for (const s of (proof && Array.isArray(proof.sides) ? proof.sides : [])) {
      for (const f of (Array.isArray(s.finishes) ? s.finishes : [])) if (f && f.pass && !seen.has(f.pass)) seen.set(f.pass, { pass: f.pass, name: f.name });
    }
    return [...seen.values()];
  }
  /** A folder on the real black card (#340): nothing printed on it, its finishes are foil and gloss. */
  const blackCard = (proof) => Boolean(proof && proof.color && proof.color.id === 'blackcard');
  /**
   * Does this folder use the matte lamination for its finishes (#340, question 28: its price inside the finish's)? The server's
   * `lamination` when it sends it; else the rule it enforces: on folders flat gloss, 3D raised gloss and raised foil need it.
   */
  function finishLam(proof, lines) {
    if (!lines.length || !proof.product || proof.product.id !== 'folders') return false;
    if (proof.lamination != null) return (proof.lamination && proof.lamination.id ? proof.lamination.id : proof.lamination) === 'matte';
    return lines.some((l) => /^(spotuv|raisedgloss|raisedfoil)/.test(l.pass));
  }

  /** Total pieces: copies, or the sum of the colour/size lines, else 1. */
  function pieces(proof) {
    const lines = qtyLines(proof);
    const fromLines = lines.reduce((n, l) => n + Number(l.qty), 0);
    return Math.max(1, Number(proof.copies) || fromLines || (proof.merge && proof.merge.count) || 1);
  }
  function qtyLines(proof) {
    return Array.isArray(proof.quantities) ? proof.quantities.filter((l) => l && Number(l.qty) > 0) : [];
  }
  /** Black: S×2 · M×5 (one line per colour), the same look as the cart. */
  function qtyHtml(lines) {
    const groups = new Map();
    for (const l of lines) {
      const c = l.color || {};
      const key = c.id || tr(c.name) || '';
      if (!groups.has(key)) groups.set(key, { color: c, lines: [] });
      groups.get(key).lines.push(l);
    }
    return `<div class="qty-break">${[...groups.values()].map((g) => `
      <div class="qty-line">${g.color.hex ? `<span class="qty-dot" style="background:${esc(g.color.hex)}"></span>` : ''}${tr(g.color.name) ? `<span class="qty-cname">${esc(tr(g.color.name))}:</span>` : ''}
        ${g.lines.map((l) => `<span class="qty-chip">${l.size && tr(l.size.label) ? `${esc(tr(l.size.label))}×` : '×'}<b>${esc(POD.num(Number(l.qty)))}</b></span>`).join('')}
      </div>`).join('')}</div>`;
  }

  /** Page numbers and ranges from the checks ("2–4, 6") in the page's digits and list commas ("٢–٤، ٦"). */
  const pageList = (s) => String(s).split(/\s*,\s*/).filter(Boolean)
    .map((part) => part.replace(/\d+/g, (d) => POD.num(Number(d)))).join(POD.lang === 'ar' ? '، ' : ', ');
  /** "3 names" with the Arabic counting forms (2 / 3–10 / the rest). */
  const namesText = (n) => t(n === 2 ? 'proof.names.two' : n % 100 >= 3 && n % 100 <= 10 ? 'proof.names.few' : 'proof.names.many', { n: POD.num(n) });
  function checkText(c, sideNames, proof) {
    const params = { ...(c.params || {}) };
    // The customer's own text keeps its own direction inside the sentence (mixed Arabic / English).
    if (typeof params.name === 'string') params.name = `\u2068${params.name.replace(/^“([\s\S]*)”$/, '$1')}\u2069`;
    // (Font names too: "Lilita One" inside an Arabic sentence.)
    for (const k of ['font', 'suggest']) if (typeof params[k] === 'string') params[k] = `\u2068${params[k]}\u2069`;
    let key = 'pf.' + c.id;
    if (c.id === 'exportSize' && params.error) key = 'pf.exportSize.error';
    if (c.id === 'outsideSafe' && !Number(params.mm)) key = params.name ? 'pf.outsideSafe.named' : 'pf.outsideSafe.edge';
    if (Array.isArray(params.fonts)) params.fonts = params.fonts.join(POD.lang === 'ar' ? '، ' : ', ');
    // Photo numbers ("4, 8, 12") in the page's digits and list commas.
    if (typeof params.photos === 'string') params.photos = params.photos.split(/\s*,\s*/).filter(Boolean).map((n) => POD.num(Number(n))).join(POD.lang === 'ar' ? '، ' : ', ');
    // Booklet pages ("2–4, 6") the same way; one page has its own sentence.
    if (typeof params.pages === 'string') params.pages = pageList(params.pages);
    if (c.id === 'blankPages' && params.count === 1 && t('pf.blankPages.one') !== 'pf.blankPages.one') key = 'pf.blankPages.one';
    // Low-resolution photos: Arabic counts (1 / 2 / 3–10 / more), English one / many.
    if (c.id === 'photoLowRes' && typeof params.count === 'number') {
      const n = params.count;
      const form = n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many';
      if (t(`pf.photoLowRes.${form}`) !== `pf.photoLowRes.${form}`) key = `pf.photoLowRes.${form}`;
    }
    if (typeof params.count === 'number') params.count = POD.num(params.count);
    for (const k of ['dpi', 'mm', 'percent', 'pt', 'widthPx', 'heightPx', 'expectedW', 'expectedH', 'minDpi', 'n', 'max', 'total']) {
      if (typeof params[k] === 'number') params[k] = POD.num(params[k]);
    }
    let msg = tm(proof, key, params);
    if (msg === key) msg = t('pf.unknown', { id: c.id });
    return c.side && sideNames[c.side] ? t('proof.onSide', { side: sideNames[c.side], msg }) : msg;
  }

  const ICON = {
    pass: '<path d="M20 6 9 17l-5-5"/>',
    warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.01"/>',
    fail: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  };
  const icon = (name) => `<svg class="pf-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

  function reviewWhy(review, proof) {
    const reasons = (review && Array.isArray(review.reasons) ? review.reasons : []).filter((r) => r !== 'preflight');
    const words = reasons.map((r) => { const k = 'proof.reason.' + r; const s = tm(proof, k); return s === k ? '' : s; }).filter(Boolean);
    return words.length ? `<span class="pf-why">${esc(t('proof.reviewWhy', { list: words.join(POD.lang === 'ar' ? '، ' : ', ') }))}</span>` : '';
  }

  /** The automatic check results in plain language (+ our team's review when needed). */
  function checksHtml(proof) {
    const pf = proof.preflight || { status: 'pass', checks: [] };
    const status = ['pass', 'warn', 'fail'].includes(pf.status) ? pf.status : 'pass';
    const sideNames = Object.fromEntries([...(proof.sides || []), ...GP.bareSides(proof)].map((s) => [s.id, tr(s.name)])); // ed: raised gloss (#306): a check about a gloss-only side (no print) also gets its name
    // 'skipped': nothing to check for this kind of product (books, DTF sheets).
    const checks = (Array.isArray(pf.checks) ? pf.checks : []).filter((c) => c && c.id !== 'skipped');
    const problems = checks.filter((c) => c.level === 'warn' || c.level === 'fail');
    const infos = checks.filter((c) => c.level !== 'warn' && c.level !== 'fail');
    const review = proof.review && proof.review.needed;
    // The editor and the server can find the same problem: say each thing once. A named edge warning covers the general one on that side.
    const named = new Set(checks.filter((c) => c.id === 'outsideSafe' && c.params && c.params.name).map((c) => c.side));
    const list = (arr) => {
      const seen = new Set();
      const lines = arr.filter((c) => !(c.id === 'outsideSafe' && !(c.params && c.params.name) && !Number(c.params && c.params.mm) && named.has(c.side)))
        .map((c) => ({ c, text: checkText(c, sideNames, proof) })).filter((x) => !seen.has(x.text) && seen.add(x.text));
      return lines.length ? `<ul>${lines.map(({ c, text }) => `<li class="pf-li-${c.level === 'fail' ? 'fail' : c.level === 'warn' ? 'warn' : 'info'}">${esc(text)}</li>`).join('')}</ul>` : '';
    };
    const lead = { pass: 'proof.st.passText', warn: 'proof.st.warnText', fail: 'proof.st.failText' }[status];
    let out = `
      <div class="pf-box pf-${status}" role="group" aria-label="${esc(t('proof.checks'))}">
        ${icon(status)}
        <div>
          <strong class="pf-head">${esc(POD.tMade('proof.st.' + status, null, proof))}</strong>
          ${status === 'pass' && !problems.length ? `<p>${esc(POD.tMade(lead, null, proof))}</p>` : `<p>${esc(POD.tMade(lead, null, proof))}</p>${list(problems)}`}
          ${list(infos)}
          ${status === 'fail' && review ? `<p class="pf-review-line">${esc(tm(proof, 'proof.review'))} ${reviewWhy(proof.review, proof)}</p>` : ''}
        </div>
      </div>`;
    if (review && status !== 'fail') {
      out += `<div class="pf-box pf-review" role="note">${icon('info')}<div><strong>${esc(tm(proof, 'proof.review'))}</strong> ${reviewWhy(proof.review, proof)}</div></div>`;
    }
    return out;
  }

  function specHtml(proof) {
    const lines = qtyLines(proof);
    const n = pieces(proof);
    const names = proof.merge && proof.merge.count;
    const rows = [[t('proof.product'), esc(tr(proof.product && proof.product.name))]];
    // Packs (100 cards, A5 × 500…): the copies ("1,200 copies"), not the number of packs (QA 25 Nov).
    const copies = POD.packCopies ? POD.packCopies(lines) : null;
    // (Pens and wallets come in packs of pieces: "Pieces", not "Copies".)
    const copiesLabel = POD.packWord && POD.packWord(lines) === 'qty.unitPieces' ? 'proof.pieces' : 'proof.copiesTotal';
    if (lines.length > 1) {
      rows.push(copies != null ? [t(copiesLabel), `<span class="qty-pieces">${esc(POD.num(copies))}</span>${qtyHtml(lines)}`] : [t('proof.pieces'), `<span class="qty-pieces">${esc(POD.num(n))}</span>${qtyHtml(lines)}`]);
    } else {
      const one = lines[0];
      const color = (one && one.color) || proof.color || {};
      const size = (one && one.size) || proof.size || {};
      // Products with their own word for it (business cards and photos: "Paper").
      rows.push([proof.product && proof.product.colorLabel ? tr(proof.product.colorLabel) : t('proof.color'), `${color.hex ? `<span class="qty-dot" style="background:${esc(color.hex)}"></span> ` : ''}${esc(tr(color.name))}`]);
      if (tr(size.label)) rows.push([t('proof.size'), esc(tr(size.label))]);
      if (n > 1 && !names) rows.push(copies != null ? [t(copiesLabel), esc(POD.num(copies))] : [t('proof.pieces'), esc(POD.num(n))]);
    }
    if (names) rows.push([t('proof.copies'), esc(namesText(names))]);
    // Embroidered chest with a printed back: both ways are listed.
    const procs = [...new Set([proof.method === 'embroidery' ? 'embroidery' : proof.process, ...(proof.sides || []).map((s) => s.process)].filter(Boolean))]
      .map((p) => 'proof.process.' + p).filter((k) => t(k) !== k);
    // (#340: the black card is not printed: «تشطيبات على كارت أسود».)
    if (blackCard(proof)) rows.push([tm(proof, 'proof.method'), esc(t('fin.p.blackMethod'))]);
    else if (procs.length) rows.push([tm(proof, 'proof.method'), esc(procs.map((k) => t(k)).join(' + '))]);
    rows.push(...GP.summaryRows(proof)); // ed: raised gloss (#306): the choice and lamination rows (none without gloss)
    // #340 (part 6): the finishes she signs for, every one, never folded, in a row across the full width; on a folder its matte
    // lamination, «داخل في السعر».
    const fins = finishLines(proof);
    if (fins.length && finishLam(proof, fins)) rows.push([t('fin.p.lam'), esc(t('fin.p.lamValue'))]);
    const list = fins.length && FL() ? FL().html(fins, { fold: false, price: false }) : '';
    const wide = list ? `<div class="proof-fin-row" data-proof-finishes><dt>${esc(t('fin.p.words'))}</dt><dd>${list}</dd></div>` : '';
    return `<dl class="proof-spec">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}${wide}</dl>`;
  }
  /** #340: under the summary, the guide line of a proof with finishes and, on the black card, what it is. */
  function finishNotes(proof) {
    const out = [];
    if (blackCard(proof)) out.push(`<p class="proof-fin-note" data-proof-black-note>${esc(t('fin.p.blackNote'))}</p>`);
    if (finishLines(proof).length) out.push(`<p class="proof-fin-note" data-proof-fin-note>${esc(t('fin.p.pvNote'))}</p>`);
    return out.join('');
  }

  /*
   * The print file's background (QA 25 Nov: white lettering hardly showed on the light checks, yet the customer
   * checks the spelling there). Light checks, or dark ones: picked by itself once the file has loaded (mostly light
   * ink round see-through parts: dark), and a "Dark background" button on the box to switch. Checks either way, so
   * what isn't printed still shows. Kept per print file while the page is open (the cart draws its proofs again).
   */
  const artBg = new Map(); // artworkUrl -> 'dark' | 'light'
  const bgChosen = new Set(); // artworkUrls whose background the customer picked (never changed for them)
  const BG_ICON = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor"/></svg>';
  /** Mostly light ink (white, cream, yellow…) with see-through parts round it: it hardly shows on the light checks. */
  function lightArtwork(img) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return false;
    const k = Math.min(1, 160 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, c.width, c.height);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let ink = 0;
    let light = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 40) { clear++; continue; }
      ink++;
      // Lightness by the eye's weights (enough to tell light from dark ink).
      if (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2] > 205) light++;
    }
    return ink > 0 && clear / (px.length / 4) >= 0.05 && light / ink >= 0.5;
  }
  function setArtBg(box, dark) {
    box.classList.toggle('is-dark', dark);
    const pic = box.closest('.proof-pic');
    const btn = pic && pic.querySelector('[data-proof-bg]');
    if (btn) btn.setAttribute('aria-pressed', String(dark));
  }
  // The file loaded: dark checks behind light artwork (unless the customer chose).
  document.addEventListener('load', (e) => {
    const img = e.target;
    const box = img && img.tagName === 'IMG' && img.closest('.proof-art-box[data-proof-art]');
    if (!box) return;
    const url = box.dataset.proofArt;
    if (bgChosen.has(url)) return;
    if (!artBg.has(url)) {
      let dark = false;
      try { dark = lightArtwork(img); } catch (err) { /* a file the page can't read: light checks */ }
      artBg.set(url, dark ? 'dark' : 'light');
    }
    setArtBg(box, artBg.get(url) === 'dark');
  }, true);
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-proof-bg]');
    const box = btn && btn.closest('.proof-pic') && btn.closest('.proof-pic').querySelector('.proof-art-box[data-proof-art]');
    if (!box) return;
    const dark = !box.classList.contains('is-dark');
    artBg.set(box.dataset.proofArt, dark ? 'dark' : 'light');
    bgChosen.add(box.dataset.proofArt);
    setArtBg(box, dark);
  });

  function sideHtml(proof, s) {
    const b = Number(s.bleedIn) || 0;
    const w = Number(s.widthIn) || 0;
    const h = Number(s.heightIn) || 0;
    const fullW = w + 2 * b;
    const fullH = h + 2 * b;
    // Only the embroidered side is stitched; a printed back is sized like any print.
    const emb = proof.method === 'embroidery' && (s.process ? s.process === 'embroidery' : !proof.embSide || s.id === proof.embSide);
    const name = tr(s.name);
    const product = tr(proof.product && proof.product.name);
    // Trim and safe lines only for edge-to-edge products (paper, cards): elsewhere the edge isn't cut.
    const safe = b > 0 ? Number(s.safeIn) || 0 : 0;
    const pct = (v, of) => `${(v / of * 100).toFixed(3)}%`;
    const guides = b > 0 && fullW && fullH ? `
      <span class="pf-trim" style="inset:${pct(b, fullH)} ${pct(b, fullW)}"></span>
      ${safe ? `<span class="pf-safe" style="inset:${pct(b + safe, fullH)} ${pct(b + safe, fullW)}"></span>` : ''}` : '';
    const sizeText = w && h ? t(emb ? 'proof.size.embroidery' : 'proof.size.cm', { w: cm(w), h: cm(h) }) : '';
    const dark = artBg.get(s.artworkUrl) === 'dark';
    return `
      <figure class="proof-side">
        ${GP.nameHtml(proof, s)}${'' /* ed: raised gloss (#306): the side's name above its gloss group */}
        <div class="proof-pics">
          ${s.previewUrl ? `<div class="proof-pic"><span class="proof-cap">${esc(t('proof.onProduct'))}</span><div class="proof-mock"><img src="${esc(s.previewUrl)}" alt="${esc(t('proof.mockupAlt', { product, side: name }))}" loading="lazy"></div></div>` : ''}
          ${s.artworkUrl ? `<div class="proof-pic"><div class="proof-cap-row"><span class="proof-cap">${esc(tm(proof, 'proof.printFile'))}</span>
              <button type="button" class="proof-bg-btn" data-proof-bg aria-pressed="${dark}" title="${esc(t('proof.bgDarkHelp'))}">${BG_ICON}<span>${esc(t('proof.bgDark'))}</span></button></div>
            <div class="proof-art-box${dark ? ' is-dark' : ''}" data-proof-art="${esc(s.artworkUrl)}"><a class="proof-art" href="${esc(s.artworkUrl)}" target="_blank" rel="noopener" title="${esc(t('proof.openFull'))}">
              <img src="${esc(s.artworkUrl)}" alt="${esc(tm(proof, 'proof.artAlt', { side: name }))}" loading="lazy">${guides}
            </a></div></div>` : ''}
        </div>
        ${GP.groupHtml(proof, s)}${'' /* ed: raised gloss (#306): the three gloss views under the two pictures */}
        <figcaption>
          <strong>${esc(name)}</strong>
          ${sizeText ? `<span class="proof-dim" dir="auto">${esc(sizeText)}</span>` : ''}
          ${b > 0 ? `<span class="proof-sub">${esc(t('proof.bleed', { b: cm(b) }))}</span>` : ''}
          ${s.widthPx && s.heightPx && s.dpi ? `<span class="proof-sub" dir="auto">${esc(t('proof.pixels', { w: POD.num(s.widthPx), h: POD.num(s.heightPx), dpi: POD.num(s.dpi) }))}</span>` : ''}
          ${s.artworkUrl ? `<a class="proof-sub" href="${esc(s.artworkUrl)}" target="_blank" rel="noopener">${esc(t('proof.openFull'))} <span aria-hidden="true">↗</span></a>` : ''}
        </figcaption>
      </figure>`;
  }

  function mergeHtml(merge) {
    if (!merge || !merge.count) return '';
    const cols = Array.isArray(merge.columns) ? merge.columns : [];
    const rows = Array.isArray(merge.sample) ? merge.sample.slice(0, 5) : [];
    const cell = (row, col, i) => (Array.isArray(row) ? row[i] : row && typeof row === 'object' ? row[col] : i === 0 ? row : '');
    return `
      <div class="proof-names">
        <h4>${esc(namesText(merge.count))}</h4>
        ${rows.length && cols.length ? `
          <p class="muted small">${esc(t('proof.namesFirst', { n: POD.num(rows.length) }))}</p>
          <div class="proof-table-wrap"><table class="proof-table">
            <thead><tr><th scope="col">${esc(t('proof.row'))}</th>${cols.map((c) => `<th scope="col"><bdi>${esc(c)}</bdi></th>`).join('')}</tr></thead>
            <tbody>${rows.map((r, i) => `<tr><td>${esc(POD.num(i + 1))}</td>${cols.map((c, k) => `<td><bdi>${esc(cell(r, c, k) == null ? '' : cell(r, c, k))}</bdi></td>`).join('')}</tr>`).join('')}</tbody>
          </table></div>` : ''}
      </div>`;
  }

  function pagesHtml(pages) {
    return `
      <div class="proof-pages-wrap">
        <h4>${esc(t('proof.pages'))}</h4>
        <ol class="proof-pages">${pages.map((url, i) => `
          <li><a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(t('proof.pageAlt', { n: POD.num(i + 1) }))}" loading="lazy"></a><span>${esc(t('proof.page', { n: POD.num(i + 1) }))}</span></li>`).join('')}
        </ol>
      </div>`;
  }

  /** The whole proof (no approval controls: each page adds its own). */
  function html(proof) {
    const pages = Array.isArray(proof.pages) && proof.pages.length ? proof.pages : null;
    const sides = Array.isArray(proof.sides) ? proof.sides : [];
    const anyBleed = sides.some((s) => Number(s.bleedIn) > 0);
    return `
      <div class="proof">
        <div class="proof-top">
          ${specHtml(proof)}
          ${/* (Only once there is a second version: «النسخة ١» alone told the customer nothing. Owner, 30 Nov.) */ ''}${Number(proof.version) > 1 ? `<span class="proof-ver">${esc(t('proof.version', { v: POD.num(proof.version) }))}</span>` : ''}
        </div>
        ${finishNotes(proof)}
        ${checksHtml(proof)}
        ${pages ? pagesHtml(pages) : `
          <h4 class="proof-h">${esc(tm(proof, 'proof.sides'))}</h4>
          <div class="proof-sides">${[...sides, ...GP.bareSides(proof)].map((s) => sideHtml(proof, s)).join('')}${'' /* ed: raised gloss (#306): gloss-only sides (no print) are drawn after the printed ones, same figure */}</div>
          ${proof.photos ? '' : `<p class="proof-legend"><span class="proof-chk" aria-hidden="true"></span>${esc(tm(proof, 'proof.checker'))}${anyBleed ? ` ${esc(t('proof.trimLegend'))}` : ''}</p>`}`}
        ${mergeHtml(proof.merge)}
      </div>`;
  }

  /** The screen-vs-ink limitation: always shown next to an approval. `made`: only made pieces to approve (no ink, no paper). */
  function screenNote({ printColours = true, made = false } = {}) {
    return `<p class="proof-screen-note">${icon('info')}<span>${esc(POD.tMade('proof.screenNote', null, Boolean(made)))}${printColours ? ` ${esc(POD.tMade('proof.printColoursNote', null, Boolean(made)))}` : ''}</span></p>`;
  }

  window.PODProof = { html, screenNote, checksHtml, pieces, finishLines };
})();
