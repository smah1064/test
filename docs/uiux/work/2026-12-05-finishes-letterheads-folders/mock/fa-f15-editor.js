// Lot A (prefix fa-), #340, frame f15: the sample letterhead with its four finishes on TODAY'S REAL EDITOR at phone size
// (360 x 780), drawn at the sheet's true size on screen. Used by fa-shoot.js; needs a local copy of the shop (never the live site).
//
// What is today's and what is the mock's:
//   today's (untouched, from the local copy): the whole page, its CSS and fonts, the top bar, the tools, the design area and its
//     canvas, the check chip, the undo and preview buttons, the buy bar, the pill's own element (#method-pill) and its CSS.
//   the mock's (put in by this script, nothing saved): finish.css and the finish scripts; the pill's two halves («طباعة | تشطيبات»,
//     the element is hidden on a letterhead today); the room the pill takes (what pillRoom() gives when a pill is on); the chip
//     finish.chip; the design and its finishes, painted on the real canvas after each render by finish-art.js / finish-draw.js;
//     the sample numbers of the spec's main case in the top bar and the buy bar (1,000 sheets is not a pack today).
const path = require('path');
const HERE = __dirname;

exports.shoot = async function (browser, { shop, lang, img }) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, bypassCSP: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }, lang);
  try {
    await page.goto(shop + '/editor.html?product=letterhead&lang=' + lang, { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForFunction(() => window.__editor && window.__editor.canvas && window.__editor.rects, null, { timeout: 15000 });
  } catch (e) {
    await ctx.close();
    return { skipped: String(e.message || e).split('\n')[0] };
  }
  await page.waitForTimeout(1200);
  await page.addStyleTag({ path: path.join(HERE, 'finish.css') });
  for (const f of ['finish-draw.js', 'finish-data.js', 'finish-words.js', 'finish-art.js', 'finish-parts.js']) await page.addScriptTag({ path: path.join(HERE, f) });

  const info = await page.evaluate(async (lang) => {
    const E = window.__editor, c = E.canvas, D = window.FINISH_DATA, W = window.FINISH_WORDS, A = window.FINISH_ART;
    const t = (k, v) => W.t(k, lang, v);
    const main = D.letterhead.cases.main;
    // 1. a design is on the sheet now: today's "start here" hint leaves
    document.head.insertAdjacentHTML('beforeend', '<style>#start-here, #stage-hint { display: none !important; }</style>');
    // 2. the pill, on the Finishes layer
    const pill = document.getElementById('method-pill');
    pill.innerHTML = '<button type="button" class="side-tab" aria-pressed="false">' + t('emb.print') + '</button><button type="button" class="side-tab active" aria-pressed="true">' + t('finish.layer') + '</button>';
    pill.hidden = false;
    // 3. the room a pill takes on a phone: 108 px above and below the product instead of 56 (editor.js pillRoom(), fit())
        // (fit() is the editor's own; its zoom-out button calls it with the zoom times 0.8, so 1 goes in as 1 / 0.8)
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // pillRoom() gives that room to a product with a pill (today: embroidery or gloss). For this one fit() the letterhead is
    // marked as such, then the mark is taken off again; nothing else reads it in between and nothing is saved.
    const had = E.st.product.embroidery;
    E.st.product.embroidery = true;
    E.st.zoom = 1 / 0.8;
    document.getElementById('zoom-out').click();
    await wait(450);
    E.st.product.embroidery = had;
    // Today's fit() centres the product by scrolling the design area, and a letterhead's canvas has too little above the sheet
    // to scroll to once the sheet is this small: it would sit 49 px high, under the pill. The frame shows it where it belongs
    // (the middle of the room), by a top margin on the canvas's own box. A build note for the «editor» chat (notes-fa.md).
    {
      const stage = document.getElementById('stage').getBoundingClientRect();
      const vt = c.viewportTransform, R = E.rects().trim, cr = c.lowerCanvasEl.getBoundingClientRect();
      const mid = cr.top + (R.y + R.h / 2) * vt[3] + vt[5];
      const by = Math.round(stage.top + stage.height / 2 - mid);
      if (by > 0) c.wrapperEl.style.marginTop = by + 'px';
      window.__faShift = by;
    }
    // 4. the design and its finishes on the real canvas, at the sheet's own place and size
    const passes = {};
    Object.keys(main.partsOf).forEach((pass) => main.partsOf[pass].forEach((id) => { passes[id] = pass; }));
    let art = null, res = null, sheet = null;
    const paintAll = () => {
      const vt = c.viewportTransform, R = E.rects().trim;
      const w = R.w * vt[0], x = R.x * vt[0] + vt[4], y = R.y * vt[3] + vt[5];
      if (!art || Math.abs(art.w - w) > 0.01) art = A.letterhead({ lang, w, k: 2 });
      const cx = c.getContext(), r = c.getRetinaScaling();
      cx.save();
      cx.setTransform(r, 0, 0, r, 0, 0);
      const drawn = A.draw(cx, art, { view: 'finishes', passes, paper: 'white', x, y, marks: true });
      A.bands(cx, art, { paper: 'white', x, y });
      cx.restore();
      // (zoomed in, the editor also renders this canvas small for its own "whole piece" card: the design is painted there too,
      // but the numbers reported are the design area's)
      if (w < 100) return;
      res = drawn;
      sheet = { w: Math.round(w * 10) / 10, h: Math.round(R.h * vt[3] * 10) / 10, mm: Math.round((w / D.letterhead.size.wMm) * 100) / 100 };
    };
    c.on('after:render', paintAll);
    c.requestRenderAll();
    await wait(300);
    // 5. the chip in the pill's row, the check chip's word, the sample numbers
    document.querySelector('.stage-bar').insertAdjacentHTML('beforeend', '<button type="button" class="finish-chip">' + t('finish.chip', { count: D.finishCount(main.passes.length, lang), price: D.money(main.total - main.pack, lang) }) + '</button>');
    const chip = document.getElementById('check-chip');
    const words = [...chip.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (words.length) words[words.length - 1].textContent = t('check.ok'); else chip.textContent = t('check.ok');
    document.getElementById('price').textContent = D.money(main.total, lang);
    const was = D.num(100, lang), now = D.num(1000, lang);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.parentElement.closest('script, style, #stage')) continue;
      const s = n.textContent;
      if (new RegExp('(^|[^0-9٠-٩٬,.])' + was + '(?=\\s)').test(s)) n.textContent = s.replace(new RegExp('(^|[^0-9٠-٩٬,.])' + was + '(?=\\s)'), '$1' + now);
    }
    const tiersNow = () => { const o = {}; Object.keys(res || {}).forEach((id) => { if (res[id]) o[id] = res[id].tier + ' ' + Math.round(res[id].short * 10) / 10; }); return o; };
    window.__fa = { now: () => ({ sheet, tiers: tiersNow() }) };
    const tiers = tiersNow();
    const pr = pill.getBoundingClientRect(), fr = document.querySelector('.finish-chip').getBoundingClientRect();
    return { sheet, tiers, shift: window.__faShift, wide: document.documentElement.scrollWidth - window.innerWidth, pill: [Math.round(pr.left), Math.round(pr.top), Math.round(pr.width), Math.round(pr.height)], chip: [Math.round(fr.left), Math.round(fr.top), Math.round(fr.width), Math.round(fr.height)] };
  }, lang);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(img, 'f15-editor-' + lang + '-360.png') });

  // The same letterhead at 300% (rulings 19): today's zoom (pinch on a phone, up to 800%), on the sheet's head where the logo,
  // the name and the line are. Three times the fit size above, so the same base: the pill's room is given for this fit() too.
  const close = await page.evaluate(async (lang) => {
    const E = window.__editor, c = E.canvas;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const had = E.st.product.embroidery;
    E.st.product.embroidery = true;
    E.st.zoom = 3 / 0.8;
    document.getElementById('zoom-out').click();
    await wait(700);
    E.st.product.embroidery = had;
    c.wrapperEl.style.marginTop = '';
    await wait(100);
    const stage = document.getElementById('stage'), sr = stage.getBoundingClientRect();
    const vt = c.viewportTransform, R = E.rects().trim, cr = c.lowerCanvasEl.getBoundingClientRect();
    const top = cr.top + R.y * vt[3] + vt[5], left = cr.left + R.x * vt[0] + vt[4], right = left + R.w * vt[0];
    stage.scrollTop += top - (sr.top + 240); // the sheet's head under the editor's own "whole piece" card (as far as it scrolls)
    stage.scrollLeft += lang === 'en' ? left - (sr.left + 10) : right - (sr.right - 10); // the logo's side in view
    await wait(500);
    return Object.assign({ zoom: Math.round(E.st.zoom * 100) }, window.__fa.now());
  }, lang);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(img, 'f15-editor-' + lang + '-360-300.png') });
  await ctx.close();
  return Object.assign({ errors, close }, info);
};
