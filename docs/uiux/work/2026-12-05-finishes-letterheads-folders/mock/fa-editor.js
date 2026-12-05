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
  f02: { width: 360, run: async () => { const F = window.FAE; await F.layer('print', { printNote: true }); F.dress({ note: 'print', check: 'check.ok', total: 1500 }); await F.fit(188); F.dress({ note: 'print', check: 'check.ok', total: 1500 }); } },
  // f03: Finishes layer, nothing used: the ghost, the edge band with its label, the empty line; no chip, no meter
  f03: { width: 360, run: async () => { const F = window.FAE; await F.layer('finishes'); F.dress({ note: 'empty', check: 'check.nothing', total: 1500 }); await F.fit({ top: 204, bottom: 140 }); F.dress({ note: 'empty', check: 'check.nothing', total: 1500 }); /* (finish.empty takes three lines at 360, 79 px against the 64 px the editor keeps today: a build note) */ window.__editor.st.glossLabelAt = Date.now(); window.__editor.canvas.requestRenderAll(); } },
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
  } },
  // f10 (English twin of f04 + f05): the tagline chosen while the logo carries raised foil and the line hot foil in gold:
  // the cards say "In use"; with o.colours hot foil's six colours, silver just applied, a tick on gold, foil.tickNote
  f10: { width: 360, run: async (o) => {
    const F = window.FAE, D = window.FINISH_DATA, P = window.FINISH_PARTS, pr = D.letterhead.finishPrices[1000];
    await F.layer('finishes');
    F.passes(Object.assign({ logo: 'raisedfoil-gold', line: 'hotfoil-gold' }, o.colours ? { tagline: 'hotfoil-silver' } : {}));
    await F.select('tagline');
    F.strip(o.colours
      ? P.colours({ lang: F.S.lang, finish: 'hotfoil', price: pr.hotfoil, chosen: 'silver', inUse: ['gold'] }) + '<p class="gloss-why">' + P.esc(F.t('foil.tickNote')) + '</p>'
      : P.opts({ lang: F.S.lang, partName: F.label('tagline'), chosen: 'plain', prices: pr, inUse: ['raisedfoil', 'hotfoil'] }));
    const d = { check: 'check.ok', total: 1500 + pr.raisedfoil + pr.hotfoil * (o.colours ? 2 : 1), chip: { count: o.colours ? 3 : 2, price: pr.raisedfoil + pr.hotfoil * (o.colours ? 2 : 1) }, floatBar: false };
    F.dress(d); await F.fit(108); F.dress(d);
  } },
  // f07: four finishes placed, nothing chosen: the chip, the one meter row (the worst), small parts at the size floor
  f07: { width: 360, run: async (o) => {
    const F = window.FAE;
    await F.layer(o.layer || 'finishes'); F.passes(o.main);
    // (o.noMeter: f15's pair, the key at phone scale: the same frame with the meter out of the design area, so the sheet has the pill's room alone)
    const d = { check: 'check.ok', total: 4900, chip: { count: 4, price: 3400 }, meter: o.noMeter ? undefined : F.worst() };
    F.dress(d); await F.fit(o.noMeter ? 108 : 144); F.dress(d);
    if (!o.zoom) return;
    // the same letterhead at 300% of this fit (ruling 19): the sheet's head under the corner picture, the logo's side in view
    const ar = F.S.lang !== 'en';
    await F.zoom(F.S.sheet.mm * o.zoom, (sheet, stage) => ({ from: { x: ar ? sheet.x + sheet.w : sheet.x, y: sheet.y }, to: { x: ar ? stage.x + stage.w - 10 : stage.x + 10, y: stage.y + 282 } })); // (the corner card ends 250 px down the design area; the print-area label stands 24 px over the sheet)
  } },
  // f07 (a) and (b), question 13 (spec 15.4): the company name chosen, the finish row open, «لمعة بارزة 3D» just tapped
  f07q: { width: 360, run: async (o) => {
    const F = window.FAE, D = window.FINISH_DATA, P = window.FINISH_PARTS;
    await F.layer('finishes'); F.passes({ logo: 'raisedfoil-gold', name: 'raisedgloss' }); await F.select('name');
    F.strip(P.opts({ lang: F.S.lang, partName: F.label('name'), chosen: 'raisedgloss', prices: D.letterhead.finishPrices[1000], inUse: ['raisedgloss', 'raisedfoil'] }) +
      (o.close ? '' : '<p class="gloss-why">' + P.esc(F.t('finish.zoomHint')) + '</p>'));
    const d = { check: 'check.ok', total: 3500, chip: { count: 2, price: 2000 }, floatBar: false };
    F.dress(d);
    if (!o.close) { await F.fit(108); F.dress(d); return; }
    // (b): the smallest zoom that brings the name's shorter side to 28 px, its longer side at most the screen less 48 px;
    // the name and its mark 8 px clear of the corner picture: under it when it is wider than the room beside it
    const b = F.S.mmBoxes.name;
    const mm = Math.min(29 / Math.min(b.w, b.h), (window.innerWidth - 48) / Math.max(b.w, b.h)); // (29: the drawn word measures a pixel under its box)
    await F.zoom(mm, (sheet, stage) => { const n = F.partBox('name', sheet); return { from: { x: n.x + n.w / 2, y: n.y }, to: { x: stage.x + stage.w / 2, y: stage.y + 250 + 8 + 12 } }; }); // (the card ends 250 px down the design area; 8 px clear of the mark, which stands 8 px and the outline 4 px above the word)
    F.S.close = { nameMm: [Math.round(b.w * 10) / 10, Math.round(b.h * 10) / 10], pxPerMm: Math.round(mm * 100) / 100 };
  } },
  // f16: Print layer with the four finishes in place: the print at full strength, each finish in its look
  f16: { width: 360, run: async (o) => {
    const F = window.FAE, P = window.FINISH_PARTS;
    await F.layer('print'); F.passes(Object.assign({}, o.main, o.foilWord ? { tagline: 'raisedfoil-gold' } : {}));
    const d = { check: 'check.ok', total: 4900, chip: { count: 4, price: 3400 }, meter: F.worst(), floatBar: o.fx ? false : undefined };
    if (o.fx) {
      // the text-style row (today's own strip) for the tagline: «ذهبي» renamed on these two products (question 12); greyed
      // with its reason while the word carries a foil
      await F.select('tagline');
      document.querySelector('#el-bar [data-el="fx"]').click(); await F.wait(500);
      const strip = document.getElementById('el-strip');
      const gold = strip.querySelector('[data-fx="gold"]');
      gold.querySelector('small').textContent = F.t('fx.gold.print');
      if (o.foilWord) {
        strip.querySelectorAll('.fx-chip').forEach((c) => { c.classList.remove('active'); c.setAttribute('aria-pressed', 'false'); c.setAttribute('aria-disabled', 'true'); });
        strip.insertAdjacentHTML('beforeend', '<p class="gloss-why">' + P.esc(F.t('finish.fxOff')) + '</p>');
      }
      const sc = strip.querySelector('.strip-scroll'); sc.scrollLeft = F.S.lang === 'en' ? sc.scrollWidth : -sc.scrollWidth;
    }
    F.dress(d); await F.fit(144); F.dress(d);
  } },
  // f13 (a): a photo selected: the whole grid greyed, with the reason
  f13a: { width: 360, run: async (o) => {
    const F = window.FAE, D = window.FINISH_DATA, P = window.FINISH_PARTS;
    await F.addPhoto(); await F.layer('finishes'); F.passes(o.main); await F.select('photo');
    F.strip(P.opts({ lang: F.S.lang, partName: D.t(D.folder.parts[3].label, F.S.lang), chosen: 'plain', prices: D.letterhead.finishPrices[1000], inUse: ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'], allOff: true }) + '<p class="gloss-why">' + P.esc(F.t('finish.photo')) + '</p>');
    const d = { check: 'check.ok', total: 4900, chip: { count: 4, price: 3400 }, floatBar: false };
    F.dress(d); await F.fit(108); F.dress(d);
  } },
  // f13 (b): the layers list (today's sheet): the finish-only line tagged, a small part (the 9 pt address) picked from it
  f13b: { width: 360, run: async (o) => {
    const F = window.FAE, P = window.FINISH_PARTS, c = window.__editor.canvas;
    await F.layer('finishes'); F.passes(o.main);
    document.querySelector('[data-more="layers"]').click(); await F.wait(700);
    const row = (id) => document.querySelector('#layers li[data-i="' + c.getObjects().indexOf(F.S.objs[id]) + '"]');
    const line = row('line').querySelector('.lname');
    line.outerHTML = '<span class="l-name">' + line.outerHTML + '<span class="gloss-ltag" aria-label="' + P.esc(F.t('finish.only')) + '">' + P.esc(F.t('finish.only.short')) + '</span></span>';
    row('address').classList.add('active');
    F.S.dressed = { total: 4900, check: 'check.ok' }; F.numbers(4900);
    F.S.keep = true;
  } },
  // f11 (f12 is its English twin): the computer, Finishes layer, the logo chosen (raised foil, gold)
  f11: { width: 1366, run: async (o) => {
    const F = window.FAE;
    await F.layer('finishes'); F.passes(o.main); await F.select('logo'); await F.wait(300);
    F.desk({ part: 'logo', finish: 'raisedfoil', colour: 'gold', total: 4900, sum: 3400, count: 4,
      used: { spotuv: { price: 600, parts: 1 }, raisedgloss: { price: 900, parts: 1 }, raisedfoil: { price: 1100, colours: ['gold'] }, hotfoil: { price: 800, colours: ['silver'] } } });
    await F.wait(200);
    F.panelTo(o.panel || '#method-field');
  } }
};

/** Shoots one frame. Returns { errors, report } or { skipped }. */
async function shoot(browser, { shop, lang, img, frame, out, height, arg, cropTo }) {
  const f = FRAMES[frame];
  const o = await open(browser, { shop, lang, width: f.width, height: height || (f.width < 500 ? 780 : 768) });
  if (o.skipped) return o;
  await o.page.evaluate(f.run, Object.assign({ main }, arg || {}));
  await o.page.waitForTimeout(700);
  await o.page.evaluate(() => window.FAE.last());
  await o.page.waitForTimeout(450);
  await o.page.evaluate(() => window.FAE.last()); // (once more: the editor redraws its bars a moment after a sheet opens)
  const report = await o.page.evaluate(() => window.FAE.report());
  const checks = await o.page.evaluate(() => {
    const cut = [], small = [];
    document.querySelectorAll('.fo-name, .fo-state, .fs-name, .finish-chip, .fh-title, .gloss-tag, .gm-text').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) cut.push(e.className + ': ' + e.textContent.trim().slice(0, 40)); });
    document.querySelectorAll('.finish-opt, .foil-sw, .finish-back, .finish-chip, .method-pill .side-tab, .finish-more').forEach((e) => { const r = e.getBoundingClientRect(); const h = Math.max(r.height, parseFloat(getComputedStyle(e).minHeight) || 0); if (r.width && (h < 44 || r.width < 44)) small.push(e.className + ' ' + Math.round(r.width) + 'x' + Math.round(h)); });
    const strip = document.getElementById('el-strip');
    return { cut, small, dir: document.documentElement.dir, strip: strip && !strip.hidden ? Math.round(strip.getBoundingClientRect().height) : 0 };
  });
  if (f.width > 500 && arg && arg.panel) await o.page.evaluate((sel) => window.FAE.panelTo(sel), arg.panel);
  const clip = cropTo === 'panel' ? await o.page.evaluate(() => { const r = document.querySelector('.panel').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }) : cropTo ? await o.page.evaluate((sel) => { const e = document.querySelector(sel); const r = e.getBoundingClientRect(); return { x: 0, y: 0, width: window.innerWidth, height: Math.min(window.innerHeight, Math.round(r.bottom + 14)) }; }, cropTo) : undefined;
  await o.page.screenshot({ path: path.join(img, out + '.png'), clip });
  await o.ctx.close();
  return { errors: o.errors, report, checks };
}

module.exports = { open, shoot, FRAMES, main };
