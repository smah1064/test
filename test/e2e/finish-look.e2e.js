'use strict';

/*
 * #340 stage F3 (Management, 6 Dec 2026, "Yes and do recommended for all"): the look of each finish on the editor's canvas, the one
 * finish mark, the size floor, and the text styles under a foil, in a real browser.
 *
 * What this guards (letterhead, 1,000 pack; Arabic 360 x 780 phone and English 1366 x 768 computer):
 *  - one part per kind (flat spot UV, raised gloss, raised foil, hot foil, holographic, glitter, white hot foil) is drawn in its own
 *    look, read back from the canvas's pixels: the raised gloss has the lift edge (dark, 3 px outside its right edge, where flat spot UV
 *    has only paper); a hot foil has the 1 px pressed-in line inside its top and left, raised foil the light rim there (both read
 *    on a grid-aligned shape drawn by `POD_GLOSS_DRAW.paintFinish`, the editor's one entry point: see that test for why);
 *  - the size floor by the part's shorter side on screen: under 12 px a holographic part is flat silver; from 12 to 27 px it has no
 *    mark; from 28 px it has the mark (a foil's dot in its colour at the part's top-left corner);
 *  - on the Print layer a finished part keeps its look and mark;
 *  - nothing of it reaches a file: the print file's ink is the same with and without finishes, and a finish mask holds only black
 *    (alpha 0 or 255, colour 0,0,0);
 *  - a text with a foil shows no text style (it is drawn plain while it has the foil, its saved style untouched; the style row is
 *    greyed with `finish.fxOff` in each language); removing the foil brings the style back;
 *  - `fx.gold` reads «تدرّج ذهبي (طباعة)» / "Gold gradient (print)" on a letterhead with the switch on, «ذهبي» / "Gold" with it off and
 *    on a mug;
 *  - no page errors, nothing scrolls sideways.
 * Run: PREVIEW_LOCK=off node --test test/e2e/finish-look.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, installPageHelpers } = require('./helpers');

async function open(browser, srv, { product = 'letterhead', lang = 'en', phone = false, size = '1000' } = {}) {
  const ctx = await browser.newContext({ viewport: phone ? { width: 360, height: 780 } : { width: 1366, height: 768 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  if (size) {
    await page.evaluate((z) => { const b = document.querySelector(`#sizes [data-size="${z}"]`); if (b) b.click(); }, size);
    await page.waitForFunction((z) => window.__editor.st.sizeId === z, size);
  }
  await page.waitForTimeout(300);
  await page.evaluate(installPageHelpers);
  return { ctx, page };
}
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);

/**
 * Adds one open bar per pass (an 8 px frame, `b.h` screen px tall, 70 px wide) and gives it its finish. The bars are sized in SCREEN pixels
 * for the zoom the page has once the finishes layout has settled (giving a finish changes the room the pill takes, which fits the design
 * again), so the sizes are placed again until the zoom stops moving. Returns each bar's box on the canvas.
 */
async function seedBars(page, bars) {
  const place = (list) => page.evaluate((list2) => {
    const E = window.__editor;
    const c = E.canvas;
    const vt = c.viewportTransform[0];
    const r = E.rects().trim;
    // (Two bars to a row, rows spaced in screen pixels so the bars never touch at any zoom.)
    const rowTop = [];
    list2.forEach((b, i) => { const row = Math.floor(i / 2); rowTop[row] = Math.max(rowTop[row] || 0, b.h); });
    const offs = [];
    rowTop.reduce((n, h, row) => { offs[row] = n; return n + h + 16; }, 14);
    list2.forEach((b, i) => {
      let o = c.getObjects().find((x) => x.name === b.pass + '@' + b.h + '#' + i);
      const props = { left: r.x + 14 / vt + (i % 2) * 80 / vt, top: r.y + offs[Math.floor(i / 2)] / vt, width: 62 / vt, height: (b.h - 8) / vt, strokeWidth: 8 / vt };
      if (!o) {
        o = new fabric.Rect({ ...props, fill: 'transparent', stroke: '#1b2230', padding: 0, originX: 'left', originY: 'top', name: b.pass + '@' + b.h + '#' + i });
        c.add(o);
        o.setCoords();
        E.setFinish(o, b.pass);
      } else { o.set(props); o.setCoords(); }
    });
    c.discardActiveObject();
    c.requestRenderAll();
    return vt;
  }, list);
  for (let round = 0, was = null; round < 6; round++) {
    const vt = await place(bars);
    await page.waitForTimeout(500);
    const now = await page.evaluate(() => window.__editor.canvas.viewportTransform[0]);
    if (was !== null && Math.abs(now - vt) < 1e-6) break;
    was = vt;
  }
  return boxesOf(page);
}
/** Where each bar is on the canvas now (read again after a layer change: the page may fit the design again). */
function boxesOf(page) {
  return page.evaluate(() => {
    const c = window.__editor.canvas;
    return c.getObjects().filter((o) => o.name && o.name.includes('@')).map((o) => { const br = o.getBoundingRect(false, true); return { name: o.name, x: br.left, y: br.top, w: br.width, h: br.height }; });
  });
}
/** The canvas pixel (css px, device scale 1) as [r, g, b, a]. */
const pixel = (page, x, y) => page.evaluate(({ x, y }) => Array.from(window.__editor.canvas.lowerCanvasEl.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data), { x, y });
const lum = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
const near = (p, rgb, tol) => rgb.every((v, i) => Math.abs(p[i] - v) <= tol);
const isGold = (p) => p[0] > 170 && p[0] - p[2] > 50 && p[3] === 255;

async function looksStory(browser, srv, { lang, phone }) {
  const { ctx, page } = await open(browser, srv, { lang, phone });
  if (phone) await page.evaluate(() => window.__editor.setGlossLayer(true)); // (the layer first: opening it fits the design again, and the bars are sized in screen pixels)
  // (The right-hand column holds the pairs that are compared at their right edge: it has nothing beside it.)
  await seedBars(page, [
    { pass: 'hotfoil-holo', h: 8 }, { pass: 'spotuv', h: 30 },
    { pass: 'hotfoil-gold', h: 20 }, { pass: 'raisedgloss', h: 30 },
    { pass: 'raisedfoil-holo', h: 30 }, { pass: 'raisedfoil-gold', h: 30 },
    { pass: 'raisedfoil-glitter', h: 30 }, { pass: 'hotfoil-gold', h: 30 },
    { pass: 'hotfoil-white', h: 30 }, { pass: 'raisedfoil-silver', h: 30 },
  ]);
  await page.waitForTimeout(500);
  const midY = (b) => b.y + 4; // (the bars are open frames with an 8 px line, so the middle of the top line is the solid place to read: it also keeps the 'big solid area' check quiet)

  for (const layer of ['finishes', 'print']) {
    await page.evaluate((l) => window.__editor.setGlossLayer(l === 'finishes'), layer);
    await page.waitForTimeout(400);
    const B = Object.fromEntries((await boxesOf(page)).map((b, i) => [i, b]));
    const tag = `${lang}/${phone ? 'phone' : 'computer'}/${layer}`;
    // The lift edge: the outline once more, 2 px right and down. Read as the width of the dark run to the right of the bar, at the middle of
    // its top line: a raised gloss is about 2 px wider than a flat spot UV there, a raised foil than a hot foil (an exact pixel would depend
    // on where the edge falls in the pixel grid).
    const run = (b) => page.evaluate(({ x, y }) => {
      const d = window.__editor.canvas.lowerCanvasEl.getContext('2d').getImageData(Math.round(x), Math.round(y), 6, 1).data;
      let n = 0;
      for (let i = 0; i < 6; i++) if (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2] < 215) n++;
      return n;
    }, { x: b.x + b.w, y: midY(b) });
    const [flatRun, liftRun, hotRun, raisedFoilRun] = [await run(B[1]), await run(B[3]), await run(B[7]), await run(B[5])];
    assert.ok(liftRun >= flatRun + 1, `${tag}: raised gloss has the lift edge (${liftRun} dark px past its edge, flat spot UV ${flatRun})`);
    assert.ok(raisedFoilRun >= hotRun + 1, `${tag}: raised foil has the lift edge, hot foil has none (${raisedFoilRun} vs ${hotRun})`);
    // (Hot foil's pressed-in line and raised foil's rim are 1 px bands: they are checked on a grid-aligned shape in the test
    // "paintFinish draws the pressed-in line and the rim" below, not here. Found in the F4 review: on the editor's canvas the look is
    // drawn from the part's own pixels, which Fabric may soften by up to one pixel (a clipped part renders through its own cache),
    // so the look can sit a pixel off the box Fabric reports; reading fixed rows from that box was fragile, and reading wider
    // windows let the outline pass for the line. The 1.5 px outline covers the pixel on screen.)
    const hotIn = await pixel(page, B[7].x + B[7].w / 2, B[7].y + 5);
    // Foils are solid metal in their colour (the print under them is hidden); white hot foil is white with an outline.
    assert.ok(isGold(hotIn), `${tag}: gold`);
    assert.ok(near(await pixel(page, B[8].x + B[8].w / 2, midY(B[8])), [255, 255, 255], 2), `${tag}: white foil is white`);
    assert.ok(near(await pixel(page, B[8].x + B[8].w / 2, B[8].y - 1), [74, 81, 96], 40) || lum(await pixel(page, B[8].x + 3, B[8].y - 1)) < 200, `${tag}: white foil has its thin outline`);
    // Holographic has hard bands (several different colours along the bar), glitter has speckles (many different pixels).
    const row = await page.evaluate(({ x, y, w }) => Array.from(window.__editor.canvas.lowerCanvasEl.getContext('2d').getImageData(Math.round(x), Math.round(y), Math.round(w), 1).data), { x: B[4].x + 2, y: midY(B[4]), w: B[4].w - 4 });
    const colours = new Set(); for (let i = 0; i < row.length; i += 4) colours.add(`${row[i] >> 3},${row[i + 1] >> 3},${row[i + 2] >> 3}`);
    assert.ok(colours.size >= 5, `${tag}: holographic bands (${colours.size} colours)`);
    // The size floor. Under 12 px: holographic is flat silver. 12 to 27 px: no mark. 28 px and more: the mark (a gold dot at the top-left corner).
    const small = await pixel(page, B[0].x + B[0].w / 2, midY(B[0]));
    assert.ok(near(small, [191, 196, 202], 4), `${tag}: holographic under 12 px is flat silver (${small})`);
    const mid = await pixel(page, B[2].x - 2, B[2].y - 2); // (2 px out from the corner, along the diagonal: inside the mark's dot)
    const big = await pixel(page, B[7].x - 2, B[7].y - 2);
    assert.ok(!isGold(mid), `${tag}: a 20 px part has no mark (${mid})`);
    assert.ok(isGold(big), `${tag}: a 30 px part has its mark, a gold dot at its corner (${big})`);
    // The mark's ring (its disc is 16 px across, centred on the corner): the darkest pixel in the small square 4 to 8 px ABOVE the
    // corner and 1 to 5 px to its right is the ring when there is a mark, and paper when there is none. (Above the part, not beside
    // it: the part's outline reaches only 2 px out, the lift edge goes down and right, and on the computer the hatched no-finish
    // margin by the trim comes within 6 px of the left column's parts.)
    const ring = (b) => page.evaluate(({ x, y }) => { const d = window.__editor.canvas.lowerCanvasEl.getContext('2d').getImageData(Math.round(x) + 1, Math.round(y) - 8, 5, 5).data; let m = 255; for (let i = 0; i < 25; i++) m = Math.min(m, 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]); return m; }, { x: b.x, y: b.y });
    const [ringMid, ringBig] = [await ring(B[2]), await ring(B[7])];
    assert.ok(ringMid > 200, `${tag}: no mark's ring above the 20 px part's corner, only paper (${Math.round(ringMid)})`);
    assert.ok(ringBig < 170, `${tag}: the 30 px part's mark has its ring (${Math.round(ringBig)})`);
  }
  assert.ok(await noSideways(page));
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
}

test('#340 F3 the looks, the size floor and the mark, on both layers (Arabic phone, English computer)', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    await looksStory(browser, srv, { lang: 'ar', phone: true });
    await looksStory(browser, srv, { lang: 'en', phone: false });
  } finally { await browser.close(); await srv.close(); }
});

// Why a shape of our own and not the editor's canvas: the 1 px band sits on the part's own pixels, which Fabric may soften by up to
// one pixel (a clipped part renders through its own cache), so on the canvas it can sit a pixel off the box Fabric reports (F4
// review). Here the shape is a whole number of pixels, so the band is exactly rows 20-21 and columns 20-21 at k = 2. The editor
// draws every finish through this same function (the looks test above shows each pass reaching it: gold, white, bands, the lift).
test('#340 F3 paintFinish draws the pressed-in line (hot foil) and the rim (raised foil), on light papers and above the size floor only', { timeout: 120000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    const paint = (pass, paper, px) => page.evaluate(({ pass, paper, px }) => {
      const G = window.POD_GLOSS_DRAW;
      const [w, h, k] = [60, 40, 2];
      const ink = G.scratch(w, h, k);
      ink.cx.fillStyle = '#000';
      ink.cx.fillRect(10, 10, 40, 20); // (css px: device rows 20-59, columns 20-99)
      const out = G.scratch(w, h, k);
      out.cx.fillStyle = paper === 'black' ? '#111111' : '#ffffff';
      out.cx.fillRect(0, 0, w, h);
      const r = G.paintFinish(out.cx, ink.cv, pass, { w, h, k, paper, px });
      const d = out.cx.getImageData(0, 0, w * k, h * k).data;
      const lumAt = (x, y) => { const i = (y * w * k + x) * 4; return Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); };
      // the band (rows 20-21 at the middle; columns 20-21 at mid-height) against the fill 3 css px further in
      return { tier: r && r.tier, top: lumAt(60, 20), top2: lumAt(60, 21), below: lumAt(60, 26), left: lumAt(20, 40), right: lumAt(26, 40) };
    }, { pass, paper, px });
    const shaded = (r) => r.top < r.below - 25 && r.top2 < r.below - 25 && r.left < r.right - 25;
    const lit = (r) => r.top > r.below + 25 && r.top2 > r.below + 25 && r.left > r.right + 25;
    const none = (r) => Math.abs(r.top - r.below) < 12 && Math.abs(r.left - r.right) < 12;
    for (const pass of ['hotfoil-gold', 'hotfoil-silver', 'hotfoil-white']) {
      const r = await paint(pass, 'white');
      assert.strictEqual(r.tier, 'full', `${pass}: a 20 px part is drawn in full`);
      assert.ok(shaded(r), `${pass} on white: the pressed-in line inside the top and left (${JSON.stringify(r)})`);
      assert.ok(shaded(await paint(pass, 'kraft')), `${pass} on kraft: the pressed-in line too (a light paper)`);
    }
    for (const pass of ['raisedfoil-gold', 'raisedfoil-silver', 'raisedfoil-rosegold']) {
      const r = await paint(pass, 'white');
      assert.ok(lit(r), `${pass} on white: the light rim inside the top and left (${JSON.stringify(r)})`);
    }
    // On the black card a hot foil is the fill alone (the build file, Part 1); under the size floor neither band is drawn.
    const black = await paint('hotfoil-gold', 'black');
    assert.ok(none(black), `hot foil on the black card: no pressed-in line (${JSON.stringify(black)})`);
    for (const pass of ['hotfoil-white', 'raisedfoil-gold']) {
      const r = await paint(pass, 'white', 8);
      assert.strictEqual(r.tier, 'flat', `${pass}: a part 8 px on screen is under the floor`);
      assert.ok(none(r), `${pass} under 12 px: no band, only the outline and a flat fill (${JSON.stringify(r)})`);
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F3 nothing of the looks reaches a file: the print file is the same with and without finishes, and a finish mask is only black', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seedBars(page, [{ pass: 'spotuv', h: 40 }]);
    await page.evaluate(() => { window.__editor.setFinish(window.__editor.canvas.getObjects().find((o) => o.name.includes('@')), null); });
    const side = () => window.__editor.st.product.sides.find((s) => s.id === window.__editor.st.side);
    const inkOf = () => page.evaluate(async () => { const px = await window.__t.decode(await window.__editor.exportPrint(window.__editor.st.product.sides.find((s) => s.id === window.__editor.st.side))); return { ink: Math.round(window.__t.ink(px).ink), sum: Array.from(px.data).reduce((n, v, i) => (i % 97 === 0 ? n + v : n), 0) }; });
    const plain = await inkOf();
    await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name.includes('@')), 'hotfoil-gold'); E.setGlossLayer(true); });
    await page.waitForTimeout(400);
    assert.deepStrictEqual(await inkOf(), plain, 'the print file is the same with a finish on the bar');
    const m = await page.evaluate(async () => {
      const px = await window.__t.decode(await window.__editor.exportFinishMask(window.__editor.st.product.sides.find((s) => s.id === window.__editor.st.side), 'hotfoil-gold'));
      let bad = 0; let solid = 0;
      for (let i = 0; i < px.data.length; i += 4) { const a = px.data[i + 3]; if (a !== 0 && a !== 255) bad++; if (a === 255) { solid++; if (px.data[i] || px.data[i + 1] || px.data[i + 2]) bad++; } }
      return { bad, solid };
    });
    assert.strictEqual(m.bad, 0, 'the mask has only black or nothing');
    assert.ok(m.solid > 100, 'and the bar is in it');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

/** A text with a gold-gradient style (the fabric properties the style sets), on the canvas, with `textFx` saved. */
async function seedStyledText(page, lang) {
  await page.evaluate((ar) => {
    const E = window.__editor;
    const r = E.rects().trim;
    const o = new fabric.IText(ar ? 'منة حسن' : 'Menna Hassan', { fontFamily: ar ? 'Cairo' : 'Montserrat', fill: '#1b2230', originX: 'left', originY: 'top', left: r.x + 20, top: r.y + 30, fontSize: r.w * 0.09, fontWeight: 'bold', name: 'styled' });
    o.set({ textFx: 'shadow', shadow: new fabric.Shadow({ color: 'rgba(0,0,0,.38)', blur: 3, offsetX: 3, offsetY: 3 }) });
    E.canvas.add(o);
    o.setCoords();
    E.canvas.setActiveObject(o);
    E.canvas.requestRenderAll();
  }, lang === 'ar');
}
const renders = (page) => page.evaluate(() => {
  const o = window.__editor.canvas.getObjects().find((x) => x.name === 'styled');
  const seen = [];
  const was = o.render;
  o.render = function (ctx) { seen.push(Boolean(this.shadow)); return was.call(this, ctx); };
  window.__editor.canvas.renderAll();
  o.render = was;
  return { seen, shadowAfter: Boolean(o.shadow), textFx: o.textFx };
});

for (const [lang, phone, off, note, gold] of [
  ['ar', true, 'شكل النص مش بيبان تحت الفويل. هيرجع لو شلت الفويل.', 'تدرّج ذهبي (طباعة)', 'ذهبي'],
  ['en', false, "Text styles don't show under foil. The style comes back if you remove the foil.", 'Gold gradient (print)', 'Gold'],
]) {
  test(`#340 F3 text styles under a foil (${lang}, ${phone ? 'phone' : 'computer'}): drawn plain, row greyed, the style comes back; fx.gold's print name`, { timeout: 300000 }, async () => {
    const srv = await startServer({ finishes: true });
    const offSrv = await startServer();
    const browser = await loadPlaywright().chromium.launch();
    try {
      const { ctx, page } = await open(browser, srv, { lang, phone });
      await seedStyledText(page, lang);
      const fxChips = () => page.evaluate(() => ({
        greyed: Boolean(document.querySelector('.finish-fx-off .fx-chip')),
        disabled: document.querySelectorAll('.fx-chip[aria-disabled="true"]').length,
        note: (document.querySelector('.finish-fx-note') || {}).textContent || '',
        gold: (document.querySelector('.fx-chip[data-fx="gold"] small') || {}).textContent || '',
        active: [...new Set(Array.from(document.querySelectorAll('.fx-chip.active')).map((c) => c.dataset.fx))],
      }));
      const openFx = async () => {
        if (phone) await page.evaluate(() => { const b = document.querySelector('#el-bar [data-el="fx"]'); if (b && !document.querySelector('#el-strip .fx-chip')) b.click(); });
        await page.waitForTimeout(300);
      };
      await openFx();
      // Before any foil: the style shows (the shadow is drawn), the row is live, and the gold style carries its print name.
      let r = await renders(page);
      assert.ok(r.seen.length && r.seen.every(Boolean), 'the style is drawn before the foil');
      let c = await fxChips();
      assert.strictEqual(c.greyed, false);
      assert.strictEqual(c.gold, note, 'fx.gold reads its print name on a letterhead with the switch on');
      const json0 = await page.evaluate(() => JSON.stringify(window.__editor.canvas.getObjects().find((x) => x.name === 'styled').toObject(['textFx', 'finish'])));
      // A foil on the text: the style is not drawn, the saved properties are untouched, the row is greyed with the words.
      await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((x) => x.name === 'styled'), 'hotfoil-gold'); E.canvas.setActiveObject(E.canvas.getObjects().find((x) => x.name === 'styled')); });
      await openFx();
      r = await renders(page);
      assert.ok(r.seen.length && r.seen.every((s) => !s), 'no text style is drawn under a foil');
      assert.strictEqual(r.shadowAfter, true, 'its saved shadow is untouched');
      assert.strictEqual(r.textFx, 'shadow', 'and so is its textFx');
      c = await fxChips();
      assert.ok(c.greyed && c.disabled >= 5, 'the style row is greyed');
      assert.strictEqual(c.note, off, 'with finish.fxOff');
      assert.deepStrictEqual(c.active, [], 'no style looks chosen');
      // A tap on a greyed style does nothing (review addition): the text keeps its saved style.
      await page.evaluate(() => { const b = document.querySelector('.finish-fx-off .fx-chip[data-fx="neon"]'); if (b) b.click(); });
      await page.waitForTimeout(200);
      assert.strictEqual(await page.evaluate(() => window.__editor.canvas.getObjects().find((x) => x.name === 'styled').textFx), 'shadow', 'a tap on a greyed style changes nothing');
      // Removing the foil brings the style back.
      await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((x) => x.name === 'styled'), null); E.canvas.setActiveObject(E.canvas.getObjects().find((x) => x.name === 'styled')); });
      await openFx();
      r = await renders(page);
      assert.ok(r.seen.length && r.seen.every(Boolean), 'the style is back after the foil is removed');
      c = await fxChips();
      assert.strictEqual(c.greyed, false);
      assert.deepStrictEqual(c.active, ['shadow']);
      assert.strictEqual(await page.evaluate(() => JSON.stringify(window.__editor.canvas.getObjects().find((x) => x.name === 'styled').toObject(['textFx', 'finish']))), json0, 'the saved JSON is as it was');
      // A clear gloss does NOT turn the style off in this stage (its stop is the checks stage).
      await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((x) => x.name === 'styled'), 'spotuv'); });
      r = await renders(page);
      assert.ok(r.seen.every(Boolean), 'a clear gloss keeps the style for now');
      assert.ok(await noSideways(page));
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
      // With the switch off: «ذهبي» / "Gold"; and on a mug.
      for (const product of ['letterhead', 'mug']) {
        const o2 = await open(browser, product === 'letterhead' ? offSrv : srv, { product, lang, size: null });
        await seedStyledText(o2.page, lang);
        if (phone) await o2.page.evaluate(() => { const b = document.querySelector('#el-bar [data-el="fx"]'); if (b) b.click(); });
        await o2.page.waitForTimeout(400);
        const g = await o2.page.evaluate(() => (document.querySelector('.fx-chip[data-fx="gold"] small') || {}).textContent || '');
        assert.strictEqual(g, gold, `${product}: fx.gold reads «${gold}»`);
        assert.deepStrictEqual(o2.page.errors, []);
        await o2.ctx.close();
      }
    } finally { await browser.close(); await srv.close(); await offSrv.close(); }
  });
}

// ---------- Review additions (the «editor» chat's review of F3) ----------

test('#340 F3 a foil text prints plain (its style is off in the print file and the mask too, as on screen), and its saved style is kept', { timeout: 300000 }, async () => {
  // Why: the ink under a foil is printed (the agreed data, knockOut false), so a shadow left in the print file would show beside the
  // foil while the screen shows plain letters (Part 7: "the style is switched off while it has the foil").
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seedStyledText(page, 'en');
    const styled = () => window.__editor.canvas.getObjects().find((x) => x.name === 'styled');
    const printOf = () => page.evaluate(async () => {
      const E = window.__editor;
      const px = await window.__t.decode(await E.exportPrint(E.st.product.sides.find((s) => s.id === E.st.side)));
      return { ink: Math.round(window.__t.ink(px).ink), sum: Array.from(px.data).reduce((n, v, i) => (i % 97 === 0 ? n + v : n), 0) };
    });
    const maskOf = () => page.evaluate(async () => {
      const E = window.__editor;
      const px = await window.__t.decode(await E.exportFinishMask(E.st.product.sides.find((s) => s.id === E.st.side), 'hotfoil-gold'));
      let solid = 0;
      for (let i = 3; i < px.data.length; i += 4) if (px.data[i] === 255) solid++;
      return solid;
    });
    const setFin = (pass) => page.evaluate((p) => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((x) => x.name === 'styled'), p); }, pass);
    const withStyle = await printOf();
    await setFin('hotfoil-gold');
    const foilPrint = await printOf();
    const foilMask = await maskOf();
    const kept = await page.evaluate((f) => { const o = (0, eval)(`(${f})`)(); return { shadow: Boolean(o.shadow), textFx: o.textFx }; }, styled.toString());
    assert.deepStrictEqual(kept, { shadow: true, textFx: 'shadow' }, 'the saved style is untouched after the files are made');
    // The same text with its style really taken off (shadow none: what the 'shadow' style adds), still with the foil.
    await page.evaluate(() => { const o = window.__editor.canvas.getObjects().find((x) => x.name === 'styled'); o.set({ shadow: null }); });
    const plainPrint = await printOf();
    const plainMask = await maskOf();
    assert.notDeepStrictEqual(withStyle, plainPrint, 'the shadow is in the print file of a text with no foil (the test can see it)');
    assert.deepStrictEqual(foilPrint, plainPrint, 'a foil text prints as its plain letters');
    assert.strictEqual(foilMask, plainMask, 'and its mask is the plain letters only (a shadow never widens it)');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F3 the finish mark as HTML (finish.css): violet ring for a clear gloss, grey for a foil, the lift edge on raised kinds, 16 px even in the layers list', { timeout: 120000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    const looks = await page.evaluate(() => {
      const host = document.createElement('ul');
      host.className = 'layers';
      document.body.appendChild(host);
      const out = {};
      for (const pass of ['spotuv', 'raisedgloss', 'hotfoil-gold', 'raisedfoil-silver']) {
        const li = document.createElement('li');
        li.innerHTML = window.POD_FINISH_MARK.html(pass, 'en') + '<span>A long layer name that fills the row of the list</span>';
        host.appendChild(li);
        const el = li.querySelector('.finish-mark');
        const cs = getComputedStyle(el);
        out[pass] = { ring: cs.borderTopColor, shadow: cs.boxShadow, w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height, label: el.getAttribute('aria-label') };
      }
      host.remove();
      return out;
    });
    assert.strictEqual(looks.spotuv.ring, 'rgb(107, 47, 179)', 'a clear gloss: the violet ring');
    assert.strictEqual(looks['hotfoil-gold'].ring, 'rgb(74, 81, 96)', 'a foil: the grey ring');
    assert.strictEqual(looks['raisedfoil-silver'].ring, 'rgb(74, 81, 96)');
    assert.strictEqual(looks.spotuv.shadow, 'none', 'flat: no lift edge');
    assert.strictEqual(looks['hotfoil-gold'].shadow, 'none');
    assert.match(looks.raisedgloss.shadow, /rgba\(23, 26, 33, 0\.6\) 2px 2px/, 'raised: the lift edge, 2 px right and down');
    assert.match(looks['raisedfoil-silver'].shadow, /rgba\(23, 26, 33, 0\.6\) 2px 2px/);
    for (const [pass, l] of Object.entries(looks)) assert.ok(l.w === 16 && l.h === 16, `${pass}: 16 px in the layers list (${l.w} x ${l.h})`);
    assert.strictEqual(looks['hotfoil-gold'].label, 'Hot foil, gold');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F3 on the black card (folders): foils have no outline, the lift edge turns light', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { product: 'folders', lang: 'en' });
    await page.evaluate(() => { const b = document.querySelector('#swatches [data-color="blackcard"]'); if (b) b.click(); });
    await page.waitForFunction(() => window.__editor.st.colorId === 'blackcard', null, { timeout: 10000 });
    await page.waitForTimeout(400);
    await seedBars(page, [{ pass: 'raisedfoil-gold', h: 30 }, { pass: 'hotfoil-gold', h: 30 }]);
    await page.evaluate(() => window.__editor.setGlossLayer(true));
    await page.waitForTimeout(500);
    const B = await boxesOf(page);
    const paper = await pixel(page, B[1].x + B[1].w + 20, B[1].y + 4);
    assert.ok(lum(paper) < 80, `the paper is the black card (${paper})`);
    // No #4a5160 outline: just above a foil's top edge is the paper, not the grey line.
    for (const b of B) {
      const above = await pixel(page, b.x + b.w / 2, b.y - 1);
      assert.ok(!near(above, [74, 81, 96], 18), `${b.name}: no foil outline on the black card (${above})`);
    }
    // The lift edge is light on black: count the pixels to the right of each bar's edge that are clearly lighter than the paper.
    const lightRun = (b) => page.evaluate(({ x, y, p }) => {
      const d = window.__editor.canvas.lowerCanvasEl.getContext('2d').getImageData(Math.round(x), Math.round(y), 6, 1).data;
      let n = 0;
      for (let i = 0; i < 6; i++) if (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2] > p + 25) n++;
      return n;
    }, { x: b.x + b.w, y: b.y + b.h / 2, p: lum(paper) });
    const [raised, hot] = [await lightRun(B[0]), await lightRun(B[1])];
    assert.ok(raised >= hot + 1, `raised foil's light lift edge on black (${raised} light px past its edge, hot foil ${hot})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F3 the corner overview ("fault 10") shows a finished part in its look', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    // A solid printed block in dark ink, given hot foil gold: on the overview it must read gold (the foil), not the dark print.
    await page.evaluate(() => {
      const E = window.__editor;
      const r = E.rects().trim;
      const o = new fabric.Rect({ left: r.x + r.w * 0.1, top: r.y + r.h * 0.1, width: r.w * 0.5, height: r.h * 0.25, fill: '#1b2230', originX: 'left', originY: 'top', name: 'block' });
      E.canvas.add(o);
      o.setCoords();
      E.setFinish(o, 'hotfoil-gold');
      E.canvas.discardActiveObject();
      E.canvas.requestRenderAll();
    });
    await page.click('#zoom-in');
    await page.click('#zoom-in');
    await page.waitForFunction(() => !document.getElementById('overview').hidden, null, { timeout: 5000 });
    await page.waitForTimeout(600);
    const px = await page.evaluate(() => {
      const c = window.__editor.canvas;
      const o = c.getObjects().find((x) => x.name === 'block');
      const br = o.getBoundingRect(false, true);
      const k = Math.min(150 / c.getWidth(), 150 / c.getHeight());
      const cv = document.getElementById('overview-canvas');
      return Array.from(cv.getContext('2d').getImageData(Math.round((br.left + br.width / 2) * k), Math.round((br.top + br.height / 2) * k), 1, 1).data);
    });
    assert.ok(isGold(px), `the overview shows the block in gold foil, not its dark print (${px})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F3 changing a part\'s finish redraws its look (the picture is kept per object AND per finish)', { timeout: 300000 }, async () => {
  const srv = await startServer({ finishes: true });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await seedBars(page, [{ pass: 'spotuv', h: 30 }]);
    await page.evaluate(() => window.__editor.setGlossLayer(true));
    await page.waitForTimeout(400);
    let [b] = await boxesOf(page);
    const at = () => pixel(page, b.x + b.w / 2, b.y + 4);
    const before = await at();
    assert.ok(!isGold(before), `flat spot UV is violet, not gold (${before})`);
    await page.evaluate(() => { const E = window.__editor; E.setFinish(E.canvas.getObjects().find((o) => o.name.includes('@')), 'hotfoil-gold'); E.canvas.requestRenderAll(); });
    await page.waitForTimeout(400);
    [b] = await boxesOf(page);
    const after = await at();
    assert.ok(isGold(after), `the same bar given hot foil gold now reads gold (${after})`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally { await browser.close(); await srv.close(); }
});
