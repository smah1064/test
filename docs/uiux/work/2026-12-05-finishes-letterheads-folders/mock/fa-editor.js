// Lot A (prefix fa-), #340, step 2: the frames drawn on TODAY'S REAL EDITOR (f02 to f07, f09 to f13, f16). Used by fa-shoot.js;
// needs a local copy of the shop (never the live site). What is today's and what is the mock's is said at the top of
// fa-editor-page.js, which this script puts into the page. Each frame opens its own page, so one frame never leaks into the next.
const path = require('path');
const HERE = __dirname;
const FILES = ['finish-draw.js', 'finish-data.js', 'finish-words.js', 'finish-art.js', 'finish-parts.js', 'fa-editor-page.js'];

/** Opens the letterhead in the local copy's editor and makes it ready for a frame. Returns { page, ctx, errors } or { skipped }. */
async function open(browser, { shop, lang, width, height }) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone, bypassCSP: true });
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
  await page.waitForTimeout(1000);
  await page.addStyleTag({ path: path.join(HERE, 'finish.css') });
  for (const f of FILES) await page.addScriptTag({ path: path.join(HERE, f) });
  await page.evaluate((l) => window.FAE.init({ lang: l }), lang);
  return { page, ctx, errors };
}

// ---------- the frames: each is the steps run inside the page (window.FAE), then one picture ----------
const main = { logo: 'raisedfoil-gold', name: 'raisedgloss', line: 'hotfoil-silver', band: 'spotuv' };
const FRAMES = {
  // f02: Print layer right after the product sheet closed: the pill and the note
  f02: { width: 360, run: async () => { const F = window.FAE; await F.layer('print', { printNote: true }); F.dress({ note: 'print', check: 'check.ok', total: 1500 }); await F.fit(172); F.dress({ note: 'print', check: 'check.ok', total: 1500 }); } },
  // f03: Finishes layer, nothing used: the ghost, the edge band with its label, the empty line; no chip, no meter
  f03: { width: 360, run: async () => { const F = window.FAE; await F.layer('finishes'); F.dress({ note: 'empty', check: 'check.nothing', total: 1500 }); await F.fit(172); F.dress({ note: 'empty', check: 'check.nothing', total: 1500 }); window.__editor.st.glossLabelAt = Date.now(); window.__editor.canvas.requestRenderAll(); } },
  // f04: the logo selected: the five finish cards in #el-strip; the note and the meter stepped aside
  f04: { width: 360, run: async (o) => {
    const F = window.FAE, D = window.FINISH_DATA, P = window.FINISH_PARTS;
    await F.layer('finishes'); await F.select('logo');
    F.strip(P.opts({ lang: F.S.lang, partName: F.label('logo'), chosen: 'plain', prices: D.letterhead.finishPrices[1000] }));
    F.dress({ check: 'check.nothing', total: 1500, floatBar: false });
    await F.fit(o && o.room ? o.room : 108);
    F.dress({ check: 'check.nothing', total: 1500, floatBar: false });
  } },
  // f05: «فويل بارز» chosen: the colours in the cards' place, nothing applied yet
  f05: { width: 360, run: async () => {
    const F = window.FAE, D = window.FINISH_DATA, P = window.FINISH_PARTS;
    await F.layer('finishes'); await F.select('logo');
    F.strip(P.colours({ lang: F.S.lang, finish: 'raisedfoil', price: D.letterhead.finishPrices[1000].raisedfoil }) + '<p class="gloss-why">' + P.esc(F.t('foil.pick')) + '</p>');
    F.dress({ check: 'check.nothing', total: 1500, floatBar: false });
    await F.fit(108);
    F.dress({ check: 'check.nothing', total: 1500, floatBar: false });
  } },
  // f06: gold applied: the logo in raised gold, the toast with «تراجع», total 2,600, the chip, finish.logoFoil
  f06: { width: 360, run: async () => {
    const F = window.FAE, D = window.FINISH_DATA, P = window.FINISH_PARTS;
    await F.layer('finishes'); F.passes({ logo: 'raisedfoil-gold' }); await F.select('logo');
    F.strip(P.colours({ lang: F.S.lang, finish: 'raisedfoil', price: 1100, chosen: 'gold' }) + '<p class="gloss-why">' + P.esc(F.t('finish.logoFoil')) + '</p>');
    const d = { check: 'check.ok', total: 2600, floatBar: false, chip: { count: 1, price: 1100 } };
    F.dress(d);
    await F.fit(108);
    F.dress(d);
    F.toast(F.addedText('raisedfoil-gold', 1100, 1000));
  } }
};

/** Shoots one frame. Returns { errors, report } or { skipped }. */
async function shoot(browser, { shop, lang, img, frame, out, height, arg }) {
  const f = FRAMES[frame];
  const o = await open(browser, { shop, lang, width: f.width, height: height || (f.width < 500 ? 780 : 768) });
  if (o.skipped) return o;
  await o.page.evaluate(f.run, arg || null);
  await o.page.waitForTimeout(700);
  await o.page.evaluate(() => window.FAE.last());
  const report = await o.page.evaluate(() => window.FAE.report());
  const checks = await o.page.evaluate(() => {
    const cut = [], small = [];
    document.querySelectorAll('.fo-name, .fo-state, .fs-name, .finish-chip, .fh-title, .gloss-tag, .gm-text').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) cut.push(e.className + ': ' + e.textContent.trim().slice(0, 40)); });
    document.querySelectorAll('.finish-opt, .foil-sw, .finish-back, .finish-chip, .method-pill .side-tab, .finish-more').forEach((e) => { const r = e.getBoundingClientRect(); const h = Math.max(r.height, parseFloat(getComputedStyle(e).minHeight) || 0); if (r.width && (h < 44 || r.width < 44)) small.push(e.className + ' ' + Math.round(r.width) + 'x' + Math.round(h)); });
    const strip = document.getElementById('el-strip');
    return { cut, small, dir: document.documentElement.dir, strip: strip && !strip.hidden ? Math.round(strip.getBoundingClientRect().height) : 0 };
  });
  await o.page.screenshot({ path: path.join(img, out + '.png') });
  await o.ctx.close();
  return { errors: o.errors, report, checks };
}

module.exports = { open, shoot, FRAMES, main };
