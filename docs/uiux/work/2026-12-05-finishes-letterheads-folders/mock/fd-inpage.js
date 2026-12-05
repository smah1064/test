/*
 * Lot D (fd-), #340: what this lot puts on today's real pages, in the page (window.FD). Mock only; nothing is saved.
 * Needs the shared files (all Lot A's, untouched): finish-draw.js, finish-data.js, finish-words.js, finish-art.js, finish-parts.js.
 * Every look is FINISH_DRAW's, every part's markup is FINISH_PARTS's, every word is FINISH_WORDS's or FINISH_DATA's.
 * What is this lot's own here: where the parts sit on the preview, the cart, the proof, the order page and the invoice.
 */
(function () {
  'use strict';
  const D = window.FINISH_DATA, W = window.FINISH_WORDS, P = window.FINISH_PARTS, A = window.FINISH_ART, FD = window.FINISH_DRAW;
  const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
  const t = (key, vars) => W.t(key, lang, vars);
  const el = (html) => { const x = document.createElement('template'); x.innerHTML = html.trim(); return x.content.firstChild; };
  const esc = P.esc;
  /** The passes of a sample case as { part id: pass id }. */
  const partPasses = (design, caseId) => { const c = D[design].cases[caseId], o = {}; Object.keys(c.partsOf || {}).forEach((p) => c.partsOf[p].forEach((id) => { o[id] = p; })); return o; };
  /** A sample case's passes in the names file's order (the list never jumps). */
  const passesOf = (design, caseId) => D.passes.filter((p) => D[design].cases[caseId].passes.indexOf(p) >= 0);
  /** A chip's name at 360: the short form for the two glosses (names.md: "a 360 px chip"), the full pass name for a foil. */
  const chipName = (pass) => (/-/.test(pass) ? D.passName(pass, lang) : D.t(D.finishes[pass].short, lang));

  // ---------- the preview (S7): tab, legend, link to 3D, hint, the «التشطيبات» tab's views and chips ----------
  /** The chips under a preview view (ux-spec 16.5): «الكل» and one chip per finish in use (mark + name). A finish's chip means "show me this finish". */
  function buildChips(o) {
    const chips = el('<div class="chips fd-pv-chips" role="group" aria-label="' + esc(t('finish.pv.tab')) + '"></div>');
    chips.appendChild(el('<button type="button" class="chip' + (o.chosen === 'all' ? ' active' : '') + '" aria-pressed="' + (o.chosen === 'all') + '">' + esc(t('finish.view.all')) + '</button>'));
    o.passes.forEach((p) => chips.appendChild(el('<button type="button" class="chip' + (o.chosen === p ? ' active' : '') + '" aria-pressed="' + (o.chosen === p) + '" data-pass-chip="' + p + '">' + P.mark(p) + '<span>' + esc(chipName(p)) + '</span></button>')));
    return chips;
  }
  /** At most two lines: past that a last chip «و{n} كمان» opens the rest in place. The chips must be in the page to be measured. */
  function fitChips(chips, o) {
      const linesOf = () => new Set([...chips.children].filter((c) => !c.hidden).map((c) => Math.round(c.getBoundingClientRect().top))).size;
      let hidden = 0;
      const more = el('<button type="button" class="chip fd-more-chip" aria-expanded="false"></button>');
      while (linesOf() > 2 && hidden < o.passes.length) {
        const shown = [...chips.querySelectorAll('[data-pass-chip]')].filter((c) => !c.hidden);
        shown[shown.length - 1].hidden = true;
        hidden++;
        more.textContent = hidden === 1 ? t('finish.more.one') : hidden === 2 ? t('finish.more.two') : t('finish.more.few', { n: D.num(hidden, lang) });
        if (!more.parentNode) chips.appendChild(more);
      }
    return { lines: linesOf(), hidden };
  }
  /**
   * o: { tab: 'real' | '3d' | 'proof' | 'finish', passes: [pass ids in use], hint: text, to3d: true (the link under the legend),
   * legend: false to leave it out (the «التشطيبات» tab: its chips are the legend), view: 'art' | 'only' | 'over', chosen: 'all' | pass id }.
   */
  function preview(o) {
    const tabs = document.querySelector('.pv-tabs');
    const tab = tabs.querySelector('[data-pv-tab="gloss"]');
    tab.hidden = false;
    tab.textContent = t('finish.pv.tab');
    tabs.querySelectorAll('.side-tab').forEach((b) => b.classList.toggle('active', b.dataset.pvTab === (o.tab === 'finish' ? 'gloss' : o.tab)));
    if (!o.chosen) o.chosen = 'all';
    const foot = document.querySelector('.pv-foot');
    foot.classList.add('fd-foot');
    foot.querySelectorAll('.pv-legend, .fd-to3d, .fd-pv-chips').forEach((e) => e.remove());
    let underInfo = null;
    const underChips = (o.tab === 'real' || o.tab === '3d') && o.chips !== false && o.passes.length;
    if (underChips) {
      // ux 16.5: the chips take the legend's place under Realistic and 3D
      const chips = buildChips(o);
      chips.classList.add('fd-foot-chips');
      chips.style.flex = '1 1 100%'; chips.style.margin = '0'; chips.style.padding = '0';
      foot.prepend(chips);
      underInfo = fitChips(chips, o);
    } else if (o.legend !== false) foot.prepend(el(P.legend(o.passes, lang, { none: false })));
    if (o.to3d) foot.querySelector('.pv-legend, .fd-pv-chips').after(el('<button type="button" class="link-btn fd-to3d">' + esc(t('finish.pv.to3d')) + '</button>'));
    const hint = document.getElementById('pv-hint');
    if (o.hint != null) hint.textContent = o.hint;
    foot.classList.toggle('fd-foot-wide-hint', !!o.wideHint);
    const views = document.getElementById('pv-gviews');
    document.querySelectorAll('.fd-pv-chips:not(.fd-foot-chips)').forEach((e) => e.remove());
    views.hidden = o.tab !== 'finish';
    if (o.tab === 'finish') {
      const names = { art: t('gloss.view.art'), only: t('finish.view.only'), over: t('finish.view.over') };
      views.innerHTML = ['art', 'only', 'over'].map((v) => '<button class="side-tab' + (v === o.view ? ' active' : '') + '" data-pv-gview="' + v + '">' + esc(names[v]) + '</button>').join('');
      const chips = buildChips(o);
      views.after(chips);
      const info = fitChips(chips, o);
      return { chipLines: info.lines, hiddenChips: info.hidden };
    }
    return underInfo ? { chipLines: underInfo.lines, hiddenChips: underInfo.hidden } : {};
  }
  /** Where the piece is in the Realistic picture: the box of its pixels on screen (css px). dark: a black folder. */
  function pieceBox(dark) {
    const cv = document.querySelector('#pv-body canvas.pv-canvas');
    if (!cv) return null;
    const cx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const d = cx.getImageData(0, 0, w, h).data;
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      const on = d[i + 3] > 200 && (dark ? d[i] < 60 && d[i + 1] < 60 && d[i + 2] < 60 : d[i] > 249 && d[i + 1] > 249 && d[i + 2] > 249);
      if (on) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const r = cv.getBoundingClientRect();
    const s = Math.min(r.width / w, r.height / h); // object-fit: contain
    return { w: (x1 - x0) * s, h: (y1 - y0) * s, scale: s };
  }

  // ---------- pictures of the two sample designs at the size they are shown ----------
  /**
   * A canvas of a sample design. o: { design, caseId, view (FINISH_ART's), w (css px), only: pass id (the other finished parts
   * are drawn as print, or left out in 'only'), foilsOnly: true (the clear glosses left out: the black card's "artwork" is its
   * foils), light, marks }. The canvas's css size is set.
   */
  function picture(o) {
    const k = Math.max(2, Math.min(4, Math.ceil(2 * (window.devicePixelRatio || 1))));
    const art = A[o.design]({ lang, w: o.w, k, caseId: o.caseId });
    let passes = partPasses(o.design, o.caseId);
    if (o.only) { const keep = {}; Object.keys(passes).forEach((id) => { if (passes[id] === o.only) keep[id] = passes[id]; }); passes = keep; }
    if (o.foilsOnly) { const keep = {}; Object.keys(passes).forEach((id) => { if (/-/.test(passes[id])) keep[id] = passes[id]; }); passes = keep; }
    const paperId = D[o.design].cases[o.caseId].paper || D[o.design].paper || 'white';
    const paper = o.paper || D.papers[paperId].draw;
    const s = FD.scratch(art.w, art.h, k);
    const res = A.draw(s.cx, art, { view: o.view, passes, paper, bg: true, light: o.light, marks: o.marks !== false, hide: D.papers[paperId].draw === 'black' ? ['photo'] : [] });
    s.cv.style.width = art.w + 'px';
    s.cv.style.height = art.h + 'px';
    s.cv.fdTiers = res;
    return s.cv;
  }

  // ---------- after the editor ----------
  /** Replaces whole text runs on the page (a number, a name, a pack). pairs: [[from (string or RegExp), to]], in order. */
  function swap(pairs, root) {
    const walk = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement.closest('script, style')) nodes.push(n);
    let n = 0;
    nodes.forEach((node) => pairs.forEach(([from, to]) => { const s = node.textContent; const r = typeof from === 'string' ? s.split(from).join(to) : s.replace(from, to); if (r !== s) { node.textContent = r; n++; } }));
    return n;
  }
  /** The finishes block of an item (FINISH_PARTS.lines), with its fold working, so a picture of the open state is a real state. */
  function block(o) {
    const b = el(P.lines(Object.assign({ lang }, o)));
    const more = b.querySelector('.finish-more');
    if (more) {
      const n = o.lines.length - 3;
      const closed = n === 1 ? t('finish.more.one') : n === 2 ? t('finish.more.two') : t(n <= 10 ? 'finish.more.few' : 'finish.more.many', { n: D.num(n, lang) });
      const id = 'fd-lines-' + Math.random().toString(36).slice(2, 7);
      b.id = id;
      more.setAttribute('aria-controls', id);
      more.addEventListener('click', () => { const open = !b.classList.contains('is-open'); b.classList.toggle('is-open', open); more.setAttribute('aria-expanded', String(open)); more.textContent = open ? t('finish.fewer') : closed; });
    }
    return b;
  }
  /** An order's item from the shared data, with what the pages need: names, the pack line, the amounts. */
  function item(orderNo, key) {
    const it = D.orders[orderNo].items.find((x) => x.key === key);
    const design = D[it.design];
    const paper = D.papers[it.paper];
    const pack = D.num(it.qty, lang) + ' ' + D.t(design.unit, lang);
    return Object.assign({}, it, {
      name: D.t(design.product, lang), paperName: D.t(paper.name, lang), packText: pack,
      meta: D.t(paper.name, lang) + (lang === 'en' ? ' · ' : '، ') + pack, // (the site's own separator: common.js sep())
      base: it.pack + (it.paperPrice || 0), black: paper.draw === 'black'
    });
  }

  window.FD = { lang, t, el, esc, partPasses, passesOf, chipName, preview, pieceBox, picture, swap, block, item };
})();
