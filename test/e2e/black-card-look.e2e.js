'use strict';

/*
 * #306 second sheet (owner's yes, 5 Dec 2026), E3 + E4 + E5: how the matte black card «أسود مطفي» LOOKS and WARNS in the editor, in a real
 * browser (Arabic phone 360 x 780 touch, English computer 1366 x 900). Part 1 (the paper, its price, the locked layer) is test/e2e/black-card.e2e.js.
 *
 * What this guards:
 *  - E3: on black, a near-black word gets `black.check.ink` (exact words, chip turns warn, the word has the red dashed outline); a white word,
 *    a dark word with a white outline, a dark word on a solid shape, a dark photo, a dark drawing (group) get none; on matte white the same dark word
 *    gets none; accepting the warning and adding to the cart stores `inkOnColour` with the paper's name, and the cart's proof shows its words;
 *  - E4: the marks on black (the table "Marks on black"): the glossed word's outline is #b07cf0 and never #6b2fb3 (the mark's disc is excluded), a
 *    white halo sits outside it, the edge band has the white -45 degree hatch; on matte white today's violet stays and #b07cf0 is nowhere; the
 *    print-area size label reads on what is behind it (--ink-2 #4a5160 on the light stage and light products, light on a black card's bleed
 *    on a computer and on a black T-shirt; measured at 3:1 against the pixels behind it);
 *  - E5: on black with gloss the preview's 3D tab says `black.pv.note` on its own full-width row above the spin box and not `gloss.pv.turn`; on
 *    white the foot is as before; without gloss no line; the dark shine set is in the module and in Realistic nothing is darker than the plain
 *    picture on black (a pale rim, not a shadow) while on white a shadow shows.
 * Run: PREVIEW_LOCK=off node --test test/e2e/black-card-look.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

async function turnBlackOn(srv) {
  const login = await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json();
  const r = await fetch(`${srv.base}/api/admin/catalog/bizcards`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` }, body: JSON.stringify({ colors: {} }) });
  assert.strictEqual(r.status, 200);
}
async function open(browser, srv, { product = 'bizcards', lang = 'en', phone = false, query = '', ask = 'add' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(([l, a]) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (box && a === 'add') new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  }, [lang, ask]);
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.errors = [];
  page.posts = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/designs$/.test(r.url())) { try { page.posts.push(JSON.parse(r.postData())); } catch (e) { /* not JSON */ } } });
  await page.goto(`${srv.base}/editor?product=${product}${query}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  return { ctx, page };
}
/** A word on the shown face. `o` overrides (fill, stroke...). */
const addWord = (page, text, o = {}) => page.evaluate(([txt, extra]) => {
  const E = window.__editor;
  const r = E.rects().trim;
  const w = new fabric.IText(txt, { fontFamily: 'Montserrat', fill: '#16181d', originX: 'left', originY: 'top', left: r.x + r.w * 0.2, top: r.y + r.h * 0.2, fontSize: r.w * 0.1, name: extra.name || 'word', ...extra });
  E.canvas.add(w);
  E.canvas.discardActiveObject();
  E.canvas.requestRenderAll();
  E.canvas.fire('object:modified', { target: w });
}, [text, o]);
const clearWords = (page) => page.evaluate(() => {
  const E = window.__editor;
  E.canvas.getObjects().filter((o) => !o.blackCard).forEach((o) => E.canvas.remove(o));
  E.canvas.requestRenderAll();
  E.canvas.fire('object:modified', { target: E.canvas.getObjects()[0] });
});
const issueKeys = (page) => page.evaluate(() => window.__editor.checkIssues().map((i) => i.key));
const pickPaper = async (page, id) => { await page.evaluate((c) => document.querySelector(`#swatches [data-color="${c}"]`).click(), id); await page.waitForFunction((c) => window.__editor.st.colorId === c, id); await page.waitForTimeout(400); };
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1);
/** The gloss chips live in the product sheet on a phone: opens it, runs `fn`, closes it again. */
async function inSheet(page, fn) {
  const phone = await page.evaluate(() => window.innerWidth <= 820);
  if (phone && !(await page.isVisible('#prod-options'))) { await page.click('[data-sheet="product"]'); await page.waitForSelector('#prod-options', { state: 'visible' }); await page.waitForTimeout(300); }
  await fn();
  if (phone && (await page.isVisible('#sheet-close'))) { await page.click('#sheet-close'); await page.waitForTimeout(400); }
}
const glossBoth = (page) => inSheet(page, async () => { await page.click('.gloss-chip[data-choice="both"]'); await page.waitForFunction(() => window.__editor.glossCfg() && window.__editor.glossCfg().on); });
const settle = (page, ms = 500) => page.waitForTimeout(ms);
const stripMarks = (s) => String(s).replace(/[⁦-⁩‎‏]/g, '');

/** RGBA pixels of a screenshot-free read of the main canvas: { data, w, h } for the css box [x0, y0, x1, y1] of the page's canvas element. */
const canvasPixels = (page) => page.evaluate(() => {
  const cv = window.__editor.canvas.lowerCanvasEl;
  const cx = cv.getContext('2d');
  const d = cx.getImageData(0, 0, cv.width, cv.height);
  return { w: cv.width, h: cv.height, data: Array.from(d.data), scale: cv.width / cv.getBoundingClientRect().width };
});
/** The glossed name's box in canvas PIXELS (its bounding rect through the viewport transform). */
const boxPx = (page, name) => page.evaluate((n) => {
  const E = window.__editor;
  const o = E.canvas.getObjects().find((x) => x.name === n);
  const r = o.getBoundingRect(false, true);
  const k = E.canvas.lowerCanvasEl.width / E.canvas.getWidth();
  return { x: r.left * k, y: r.top * k, w: r.width * k, h: r.height * k };
}, name);
const near = (a, b, tol) => Math.abs(a[0] - b[0]) <= tol && Math.abs(a[1] - b[1]) <= tol && Math.abs(a[2] - b[2]) <= tol;
/** Counts of the colour families inside a pixel box (the sparkle mark's disc at the box's top-left corner is left out). */
function colourCounts(P, box, tol = 34, skipMark = 26) {
  const c = { lilac: 0, violet: 0, white: 0, grey: 0, total: 0 };
  const x0 = Math.max(0, Math.floor(box.x - 8)); const x1 = Math.min(P.w, Math.ceil(box.x + box.w + 8));
  const y0 = Math.max(0, Math.floor(box.y - 8)); const y1 = Math.min(P.h, Math.ceil(box.y + box.h + 8));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (x < box.x + skipMark && y < box.y + skipMark) continue; // (the 16 px mark: a white disc with its own violet ring, unchanged on black)
      const i = (y * P.w + x) * 4;
      const px = [P.data[i], P.data[i + 1], P.data[i + 2]];
      c.total++;
      if (near(px, [176, 124, 240], tol)) c.lilac++;
      else if (near(px, [107, 47, 179], 26)) c.violet++;
      else if (Math.min(...px) >= 190 && Math.max(...px) - Math.min(...px) <= 25) c.white++; // (the 1 px halo is anti-aliased: light grey to white)
    }
  }
  return c;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// E3: the dark-ink warning
// ---------------------------------------------------------------------------------------------------------------------------------
test('#306 E3 Arabic phone: a dark word on black is warned (exact words, chip, red dashed outline); the cases that are not warned; white paper none; accepted, it travels as inkOnColour with the paper\'s name', { timeout: 300000 }, async () => {
  const srv = await startServer();
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'ar', phone: true });
    await pickPaper(page, 'black');
    await addWord(page, 'Menna', { fill: '#1a1a1a', name: 'dark' });
    await settle(page);
    // The warning, with its exact words (the name is the layer's, in its quotes).
    const iss = await page.evaluate(() => window.__editor.checkIssues().filter((i) => i.key === 'black.check.ink').map((i) => ({ name: i.params.name, colour: i.params.colour, level: i.level })));
    assert.strictEqual(iss.length, 1, JSON.stringify(iss));
    assert.strictEqual(iss[0].level, 'warn');
    assert.strictEqual(stripMarks(iss[0].colour), 'أسود مطفي', 'the paper\'s name travels with it');
    const li = stripMarks(await page.evaluate(() => { document.getElementById('check-chip').click(); return [...document.querySelectorAll('#check-list li')].map((x) => x.textContent).join('\n'); }));
    assert.ok(li.includes(`${stripMarks(iss[0].name)} مش هيبان تقريبًا على الكارت الأسود. اختار لون فاتح، أو ضيف إطار.`), li);
    assert.ok(!/على القطع/.test(li), 'not the garment words');
    assert.ok(await page.evaluate(() => document.getElementById('check-chip').classList.contains('warn')), 'the chip is warn');
    // The red dashed outline on the word: red pixels round its box on the canvas (3 px outside).
    await page.evaluate(() => { const E = window.__editor; E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); });
    await page.evaluate(() => { const c = document.getElementById('sheet-close'); if (c && c.offsetParent) c.click(); });
    await settle(page);
    const P = await canvasPixels(page);
    const b = await boxPx(page, 'dark');
    let red = 0;
    for (let y = Math.floor(b.y - 8); y < Math.ceil(b.y + b.h + 8); y++) {
      for (let x = Math.floor(b.x - 8); x < Math.ceil(b.x + b.w + 8); x++) {
        const i = (y * P.w + x) * 4;
        if (P.data[i] > 200 && P.data[i + 1] < 90 && P.data[i + 2] < 90) red++;
      }
    }
    assert.ok(red > 20, `the red dashed outline is drawn round the word (${red} red pixels)`);

    // Not warned: a white word; a dark word with a white outline; a dark word on a solid shape; a dark photo; a dark drawing (group).
    await clearWords(page);
    await addWord(page, 'Menna', { fill: '#ffffff', name: 'w1' });
    await settle(page, 300);
    assert.ok(!(await issueKeys(page)).includes('black.check.ink'), 'a white word');
    await clearWords(page);
    await addWord(page, 'Menna', { fill: '#111111', stroke: '#ffffff', strokeWidth: 3, name: 'w2' });
    await settle(page, 300);
    assert.ok(!(await issueKeys(page)).includes('black.check.ink'), 'a dark word with a white outline');
    await clearWords(page);
    await page.evaluate(() => {
      const E = window.__editor; const r = E.rects().trim;
      const s = new fabric.Rect({ left: r.x + r.w * 0.1, top: r.y + r.h * 0.1, width: r.w * 0.8, height: r.h * 0.6, fill: '#ffd43b', originX: 'left', originY: 'top', name: 'Square' });
      E.canvas.add(s);
    });
    await addWord(page, 'Menna', { fill: '#111111', name: 'w3' });
    await page.evaluate(() => { const E = window.__editor; const r = E.rects().trim; const w = E.canvas.getObjects().find((o) => o.name === 'w3'); w.set({ left: r.x + r.w * 0.2, top: r.y + r.h * 0.25 }); w.setCoords(); E.canvas.fire('object:modified', { target: w }); });
    await settle(page, 300);
    assert.ok(!(await issueKeys(page)).includes('black.check.ink'), 'a dark word on a solid shape');
    await clearWords(page);
    await page.evaluate(async () => {
      const E = window.__editor; const r = E.rects().trim;
      const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200;
      const x = cv.getContext('2d'); x.fillStyle = '#101010'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#1b1b1b'; x.fillRect(40, 40, 200, 100);
      const img = await new Promise((res) => fabric.Image.fromURL(cv.toDataURL('image/png'), res));
      img.set({ left: r.x + r.w * 0.25, top: r.y + r.h * 0.2, originX: 'left', originY: 'top', name: 'Photo' });
      img.scaleToWidth(r.w * 0.4);
      E.canvas.add(img);
      E.canvas.fire('object:modified', { target: img });
    });
    await settle(page, 300);
    assert.ok(!(await issueKeys(page)).includes('black.check.ink'), 'a dark uploaded photo');
    await clearWords(page);
    await page.evaluate(() => {
      const E = window.__editor; const r = E.rects().trim;
      const g = new fabric.Group([new fabric.Rect({ width: 60, height: 20, fill: '#111111' }), new fabric.Circle({ radius: 14, fill: '#161616', left: 70 })], { left: r.x + r.w * 0.3, top: r.y + r.h * 0.3, originX: 'left', originY: 'top', name: 'Drawing' });
      E.canvas.add(g);
      E.canvas.fire('object:modified', { target: g });
    });
    await settle(page, 300);
    assert.ok(!(await issueKeys(page)).includes('black.check.ink'), 'a dark drawing (a group)');
    assert.ok(!(await issueKeys(page)).includes('check.inkOnColour'), 'and nothing of the old garment words');

    // Matte white: the same dark word is fine.
    await clearWords(page);
    await pickPaper(page, 'matte');
    await addWord(page, 'Menna', { fill: '#1a1a1a', name: 'dark2' });
    await settle(page, 300);
    const wk = await issueKeys(page);
    assert.ok(!wk.includes('black.check.ink') && !wk.includes('check.inkOnColour'), `matte white: ${wk}`);
    await page.evaluate(() => document.getElementById('check-chip').click());

    // Accepting the warning: black again, a dark word, «أضف للسلة برضه»: clientChecks carries inkOnColour with the paper's name.
    await clearWords(page);
    await pickPaper(page, 'black');
    await addWord(page, 'Menna', { fill: '#1a1a1a', name: 'dark3' });
    await settle(page, 400);
    await page.click('#add-to-cart');
    await page.waitForURL(/\/cart/, { timeout: 90000 });
    assert.strictEqual(page.posts.length, 1);
    const ink = page.posts[0].clientChecks.filter((c) => c.id === 'inkOnColour');
    assert.strictEqual(ink.length, 1, JSON.stringify(page.posts[0].clientChecks));
    assert.strictEqual(ink[0].level, 'warn');
    assert.strictEqual(ink[0].side, 'front');
    assert.strictEqual(ink[0].params.colour, 'أسود مطفي');
    assert.ok(typeof ink[0].params.name === 'string' && ink[0].params.name.length > 0 && !/[“”«»]/.test(ink[0].params.name), JSON.stringify(ink[0]));
    assert.ok(!page.posts[0].clientChecks.some((c) => /black\.check/.test(c.id)), 'no new check id');
    // The cart's proof says it in the proof's words.
    await page.waitForSelector('[data-proof-for] .proof-line', { timeout: 60000 });
    await page.click('#tog-0');
    await page.waitForSelector('.pf-box li', { timeout: 30000 });
    const lines = (await page.locator('.pf-box li').allTextContents()).map((s) => stripMarks(s).replace(/\s+/g, ' ').trim());
    assert.ok(lines.some((l) => /مش هيبان تقريبًا على القطع اللي لونها «أسود مطفي»/.test(l)), JSON.stringify(lines));
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 E3 English computer: the same warning in English, the chip, and none on white paper', { timeout: 300000 }, async () => {
  const srv = await startServer();
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const { ctx, page } = await open(browser, srv, { lang: 'en' });
    await pickPaper(page, 'black');
    await addWord(page, 'Menna', { fill: '#1a1a1a', name: 'dark' });
    await settle(page);
    const list = stripMarks(await page.evaluate(() => [...document.querySelectorAll('#check-list li')].map((x) => x.textContent).join('\n')));
    assert.match(list, /will hardly show on the black card\. Pick a light colour, or add an outline\./);
    assert.ok(!/garment|pieces in/.test(list));
    assert.ok(await page.evaluate(() => document.getElementById('check-chip').classList.contains('warn')));
    // A kraft card and a glossy white one: no warning (the paper is not dark).
    for (const id of ['kraft', 'gloss']) {
      await pickPaper(page, id);
      await addWord(page, 'Menna', { fill: '#1a1a1a', name: 'dark' }).catch(() => {});
      const k = await issueKeys(page);
      assert.ok(!k.includes('black.check.ink'), `${id}: ${k}`);
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// E4: the marks on black
// ---------------------------------------------------------------------------------------------------------------------------------
/** A glossed orange word on the Gloss layer of the chosen paper (gloss on both faces); returns the page on the Gloss layer. */
async function glossedName(browser, srv, { lang, phone, paper }) {
  const t = await open(browser, srv, { lang, phone });
  const { page } = t;
  if (paper !== 'matte') await pickPaper(page, paper);
  await addWord(page, 'Menna', { fill: '#ff8a00', name: 'name' });
  await glossBoth(page);
  await page.evaluate(() => { const E = window.__editor; E.setGlossLayer(true); E.toggleGloss(E.canvas.getObjects().find((o) => o.name === 'name')); E.canvas.discardActiveObject(); E.canvas.requestRenderAll(); });
  await page.evaluate(() => { const c = document.getElementById('sheet-close'); if (c && c.offsetParent) c.click(); });
  await settle(page, 700);
  return t;
}

test('#306 E4 Arabic phone: on black the gloss marks are lilac #b07cf0 with a white halo and a white hatch band; on white they stay violet', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const B = await glossedName(browser, srv, { lang: 'ar', phone: true, paper: 'black' });
    const pb = await boxPx(B.page, 'name');
    const cb = colourCounts(await canvasPixels(B.page), pb);
    assert.ok(cb.lilac > 60, `lilac outline / hatch pixels on black: ${JSON.stringify(cb)}`);
    assert.strictEqual(cb.violet, 0, `no #6b2fb3 on black: ${JSON.stringify(cb)}`);
    assert.ok(cb.white > 8, `the white halo: ${JSON.stringify(cb)}`);
    // The edge band (the card's unglossable border) has the white -45 degree hatch on black: light grey, not the dark grey of a light paper.
    const lightHatch = await B.page.evaluate(() => {
      const E = window.__editor;
      const R = E.rects().trim;
      const cv = E.canvas.lowerCanvasEl;
      const vt = E.canvas.viewportTransform;
      const k = cv.width / E.canvas.getWidth();
      // The top edge strip of the trim: 0.4 mm-ish in from the edge (the band is 2 mm deep, inside the trim).
      const x0 = Math.round((R.x * vt[0] + vt[4]) * k + 20 * k);
      const y0 = Math.round((R.y * vt[3] + vt[5]) * k + 1);
      const w = Math.round(R.w * vt[0] * k - 40 * k);
      const d = cv.getContext('2d').getImageData(x0, y0, w, 6).data;
      let light = 0; let dark = 0; let bright = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] > 70 && Math.abs(d[i] - d[i + 2]) < 20) light++; else if (d[i] < 40) dark++; // (a 1 px slanted line is anti-aliased: well above the paper's 29, below 255)
        if (Math.min(d[i], d[i + 1], d[i + 2]) >= 160) bright++;
      }
      return { light, dark, bright };
    });
    assert.ok(lightHatch.light > 40, `white hatch pixels in the edge band: ${JSON.stringify(lightHatch)}`);
    // The black background is the paper: drawn at full strength UNDER the bands, so the hatch is the table's .8 white (not dimmed to a mid grey by a
    // half-strength black drawn over it) and the bleed outside the trim is black, not a grey frame (picture b03).
    assert.ok(lightHatch.bright > 10, `the hatch is bright white on black, not dimmed: ${JSON.stringify(lightHatch)}`);
    const bleed = await B.page.evaluate(() => {
      const E = window.__editor;
      const { trim: R, b } = E.rects();
      const cv = E.canvas.lowerCanvasEl;
      const vt = E.canvas.viewportTransform;
      const k = cv.width / E.canvas.getWidth();
      // The strip between the bleed edge and the trim along the bottom of the card, away from the corners.
      const x0 = Math.round((R.x * vt[0] + vt[4]) * k + 30 * k);
      const y0 = Math.round(((R.y + R.h) * vt[3] + vt[5]) * k + 2);
      const h = Math.max(1, Math.floor(b * vt[3] * k) - 4);
      const w = Math.round(R.w * vt[0] * k - 60 * k);
      const d = cv.getContext('2d').getImageData(x0, y0, w, h).data;
      let max = 0; let minAlpha = 255;
      for (let i = 0; i < d.length; i += 4) { max = Math.max(max, d[i], d[i + 1], d[i + 2]); minAlpha = Math.min(minAlpha, d[i + 3]); }
      return { max, minAlpha, h };
    });
    // (Opaque as well as dark: at half strength the black is see-through, alpha 128, and the light stage behind it makes the grey frame.)
    assert.ok(bleed.max <= 60 && bleed.minAlpha >= 230, `the bleed is opaque black on the Gloss layer, not a grey frame: ${JSON.stringify(bleed)}`);
    // The print ghost: the print seen on the Gloss layer is at 50%: the orange word is dimmed (not full orange).
    await B.ctx.close();

    const W = await glossedName(browser, srv, { lang: 'ar', phone: true, paper: 'matte' });
    const pw = await boxPx(W.page, 'name');
    const cw = colourCounts(await canvasPixels(W.page), pw, 10); // (tight: a violet-and-white blend is not #b07cf0)
    assert.ok(cw.violet > 40, `today's violet on white: ${JSON.stringify(cw)}`);
    assert.strictEqual(cw.lilac, 0, `no #b07cf0 on a light paper: ${JSON.stringify(cw)}`);
    const darkHatch = await W.page.evaluate(() => {
      const E = window.__editor;
      const R = E.rects().trim;
      const cv = E.canvas.lowerCanvasEl;
      const vt = E.canvas.viewportTransform;
      const k = cv.width / E.canvas.getWidth();
      const x0 = Math.round((R.x * vt[0] + vt[4]) * k + 20 * k);
      const y0 = Math.round((R.y * vt[3] + vt[5]) * k + 1);
      const w = Math.round(R.w * vt[0] * k - 40 * k);
      const d = cv.getContext('2d').getImageData(x0, y0, w, 6).data;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] < 200 && Math.abs(d[i] - d[i + 2]) < 40) dark++;
      return dark;
    });
    assert.ok(darkHatch > 8, `the dark grey hatch stays on white: ${darkHatch}`);
    assert.ok(await noSideways(W.page));
    assert.deepStrictEqual([...B.page.errors, ...W.page.errors], []);
    await W.ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#306 E4 English computer: the same marks on black and on white', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const B = await glossedName(browser, srv, { lang: 'en', phone: false, paper: 'black' });
    const cb = colourCounts(await canvasPixels(B.page), await boxPx(B.page, 'name'));
    assert.ok(cb.lilac > 60 && cb.violet === 0 && cb.white > 8, JSON.stringify(cb));
    if (process.env.SHOTS) await B.page.screenshot({ path: `${process.env.SHOTS}/gloss-on-black-en-1366.png` }); // (screenshots only when asked)
    await B.ctx.close();
    const W = await glossedName(browser, srv, { lang: 'en', phone: false, paper: 'matte' });
    const cw = colourCounts(await canvasPixels(W.page), await boxPx(W.page, 'name'), 10);
    assert.ok(cw.violet > 40 && cw.lilac === 0, JSON.stringify(cw));
    assert.deepStrictEqual([...B.page.errors, ...W.page.errors], []);
    await W.ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});

// The size label's colour follows what is behind it (E4 read with its reason: "the label sits outside the card, on the light stage"):
// --ink-2 #4a5160 where it is on the light stage (a phone card, picture b03) or on a light product; the light #f1f2f4 where it lands ON a
// dark product (inside a black card's bleed on a computer, on a black T-shirt). Each case is measured: the label's colour against the
// pixels right behind it in a screenshot, at least 3:1, plus the colour expected for the case.
test('#306 E4 the print-area size label reads on what is behind it: --ink-2 on the stage and light products, light on a dark card bleed and a black T-shirt', { timeout: 300000 }, async () => {
  const srv = await startServer();
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    /** The label's fill and its box on screen (css px), recorded when its text is drawn on the editor's canvas. */
    const label = async (page) => {
      await page.evaluate(() => {
        const proto = CanvasRenderingContext2D.prototype;
        if (!proto.__fillTextWrapped) {
          const orig = proto.fillText;
          proto.fillText = function (txt, x, y, ...a) {
            if (this.canvas === window.__editor.canvas.lowerCanvasEl && /×.*(cm|سم)$/.test(String(txt))) { // (only the editor's own canvas: the overview and exports draw it too; the label or its short form «{w} × {h} سم»)
              const m = this.getTransform();
              const w = this.measureText(txt).width;
              const align = this.textAlign;
              const left = align === 'right' || (align === 'start' && this.direction === 'rtl') || (align === 'end' && this.direction !== 'rtl') ? x - w : align === 'center' ? x - w / 2 : x;
              const cv = this.canvas;
              const r = cv.getBoundingClientRect();
              const k = r.width / cv.width; // (css px per canvas pixel)
              const base = r.y + (m.d * y + m.f) * k; // (the text's baseline on screen; the 11 px label's letters stand about 9 px above it)
              window.__label = { fill: String(this.fillStyle), x: r.x + (m.a * left + m.e) * k, y: base - 9, w: m.a * w * k, h: 8 };
            }
            return orig.call(this, txt, x, y, ...a);
          };
          proto.__fillTextWrapped = true;
        }
        window.__label = null;
        window.__editor.canvas.requestRenderAll();
      });
      await settle(page, 400);
      return page.evaluate(() => window.__label);
    };
    /** The commonest colour beside the label's text, at its own height (what it sits on), from a screenshot: 6 px boxes on both sides. */
    const behind = async (page, L) => {
      const count = {};
      for (const x of [L.x - 8, L.x + L.w + 2]) {
        const clip = { x: Math.max(0, Math.round(x)), y: Math.round(L.y + 3), width: 6, height: 4 };
        const { data, info } = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
        for (let i = 0; i < data.length; i += info.channels) { const k = [data[i], data[i + 1], data[i + 2]].map((v) => v >> 3 << 3).join(','); count[k] = (count[k] || 0) + 1; }
      }
      return Object.entries(count).sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
    };
    const lum = (c) => { const v = c.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const contrast = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const bleedPx = (page) => page.evaluate(() => window.__editor.rects().b * window.__editor.canvas.viewportTransform[0]);
    const cases = [
      { name: 'matte white card, computer', product: 'bizcards', lang: 'en', phone: false, paper: null, want: '#4a5160' },
      { name: 'black card, computer (the label inside the bleed)', product: 'bizcards', lang: 'en', phone: false, paper: 'black', want: '#f1f2f4', bleedAtLeast: 9 },
      { name: 'black card, Arabic phone (the label on the stage, picture b03)', product: 'bizcards', lang: 'ar', phone: true, paper: 'black', want: '#4a5160', bleedUnder: 9 },
      { name: 'matte white card, Arabic phone', product: 'bizcards', lang: 'ar', phone: true, paper: null, want: '#4a5160' },
      { name: 'black T-shirt, computer', product: 'tshirt', lang: 'en', phone: false, query: '&color=black&size=M', want: '#f1f2f4' },
      { name: 'black T-shirt, Arabic phone', product: 'tshirt', lang: 'ar', phone: true, query: '&color=black&size=M', want: '#f1f2f4' },
      { name: 'white T-shirt, computer', product: 'tshirt', lang: 'en', phone: false, query: '&color=white&size=M', want: '#4a5160' },
    ];
    for (const c of cases) {
      const T = await open(browser, srv, { product: c.product, lang: c.lang, phone: c.phone, query: c.query || '' });
      if (c.paper) await pickPaper(T.page, c.paper);
      const b = await bleedPx(T.page);
      if (c.bleedAtLeast) assert.ok(b >= c.bleedAtLeast, `${c.name}: the bleed is ${b} px on screen`);
      if (c.bleedUnder) assert.ok(b < c.bleedUnder, `${c.name}: the bleed is ${b} px on screen`);
      const L = await label(T.page);
      assert.ok(L, `${c.name}: the label is drawn`);
      assert.strictEqual(L.fill, c.want, c.name);
      const bg = await behind(T.page, L);
      const ratio = contrast(rgb(L.fill), bg);
      assert.ok(ratio >= 3, `${c.name}: ${L.fill} on rgb(${bg}) is ${ratio.toFixed(2)}:1 (label box ${JSON.stringify(L)})`);
      assert.deepStrictEqual(T.page.errors, [], c.name);
      await T.ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// E5: the preview on black
// ---------------------------------------------------------------------------------------------------------------------------------
async function openPreview(page) {
  await page.evaluate(() => document.getElementById('preview-open').click());
  await page.waitForSelector('#pv:not([hidden])');
  await page.waitForSelector('#pv-body canvas.pv-canvas', { timeout: 60000 });
}
async function pvTab(page, tab) {
  await page.click(`[data-pv-tab="${tab}"]`);
  if (tab === '3d') {
    await page.waitForFunction(() => { const el = document.getElementById('pv-3d'); return el && el.__pod3d && el.querySelector('canvas'); }, null, { timeout: 60000 });
    await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
  } else await page.waitForFunction(() => !document.querySelector('#pv-body .pv-loading') && document.querySelector('#pv-body canvas.pv-canvas, #pv-body .pv-proof'), null, { timeout: 60000 });
  await page.waitForTimeout(200);
}
const snap = (page) => page.evaluate(() => document.querySelector('#pv-body canvas.pv-canvas').toDataURL('image/png')).then((u) => Buffer.from(u.split(',')[1], 'base64'));
async function pix(buf) { const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; }
/** The foot of the preview: the hint's text, its box and the spin box's box. */
const foot = (page) => page.evaluate(() => {
  const box = (id) => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom, hidden: e.hidden || !e.offsetParent }; };
  return { hint: document.getElementById('pv-hint').textContent.trim(), hintBox: box('pv-hint'), spin: box('pv-spin-wrap'), dl: box('pv-download'), foot: (() => { const r = document.querySelector('.pv-foot').getBoundingClientRect(); return { x: r.x, w: r.width, bottom: r.bottom }; })() };
});
const NOTE = { en: 'On a black card the gloss shows when the card moves in the light. This picture is a guide.', ar: 'على الكارت الأسود اللمعة بتبان لما الكارت يتحرك قدام الضوء. الصورة دي تقريبية.' };
const TURN = { en: 'Turn the card to see the shine.', ar: 'لفّ الكارت عشان تشوف اللمعة.' };

async function previewCard(browser, srv, { lang, phone, paper, gloss = true }) {
  const t = await open(browser, srv, { lang, phone });
  const { page } = t;
  if (paper !== 'matte') await pickPaper(page, paper);
  await addWord(page, 'Menna', { fill: '#e8b04a', name: 'name' });
  if (gloss) {
    await glossBoth(page);
    await page.evaluate(() => { const E = window.__editor; E.setGlossLayer(true); E.toggleGloss(E.canvas.getObjects().find((o) => o.name === 'name')); E.setGlossLayer(false); });
    await page.evaluate(() => { const c = document.getElementById('sheet-close'); if (c && c.offsetParent) c.click(); });
    await settle(page, 400);
  }
  return t;
}

for (const [lang, phone] of [['ar', true], ['en', false]]) {
  test(`#306 E5 ${lang === 'ar' ? 'Arabic phone' : 'English computer'}: the 3D tab on black with gloss says black.pv.note on its own row above the spin box; white and no-gloss footers are as before`, { timeout: 300000 }, async () => {
    const srv = await startServer({ raisedGloss: true });
    await turnBlackOn(srv);
    const browser = await loadPlaywright().chromium.launch();
    try {
      const B = await previewCard(browser, srv, { lang, phone, paper: 'black' });
      await openPreview(B.page);
      await pvTab(B.page, '3d');
      const f = await foot(B.page);
      assert.strictEqual(f.hint, NOTE[lang], 'black.pv.note, exact words');
      assert.notStrictEqual(f.hint, TURN[lang]);
      assert.ok(f.hintBox.w >= f.foot.w - 40, `its own full-width row (${f.hintBox.w} of ${f.foot.w})`);
      assert.ok(f.hintBox.bottom <= f.spin.y + 1 && f.hintBox.bottom <= f.dl.y + 1, 'above the spin box and the save button');
      assert.ok(!f.spin.hidden, 'the spin box is there');
      if (process.env.SHOTS) await B.page.screenshot({ path: `${process.env.SHOTS}/preview-3d-black-${lang}-${phone ? 360 : 1366}.png` }); // (screenshots only when asked)
      // The note is the 3D tab's hint only; another tab keeps its own hint.
      await pvTab(B.page, 'real');
      assert.ok(!(await foot(B.page)).hint.includes(NOTE[lang].slice(0, 12)));
      if (phone) assert.ok(await noSideways(B.page));
      assert.deepStrictEqual(B.page.errors, []);
      await B.ctx.close();

      const W = await previewCard(browser, srv, { lang, phone, paper: 'matte' });
      await openPreview(W.page);
      await pvTab(W.page, '3d');
      const fw = await foot(W.page);
      assert.strictEqual(fw.hint, TURN[lang], 'matte white with gloss: as today');
      assert.ok(fw.hintBox.w < fw.foot.w - 40 || phone, 'not a row of its own');
      assert.ok(await W.page.evaluate(() => !document.getElementById('pv-hint').classList.contains('gloss-pv-note')));
      await W.ctx.close();

      const N = await previewCard(browser, srv, { lang, phone, paper: 'black', gloss: false });
      await openPreview(N.page);
      await pvTab(N.page, '3d');
      const fn = await foot(N.page);
      assert.ok(fn.hint !== NOTE[lang] && fn.hint !== TURN[lang], `no gloss, no line: «${fn.hint}»`);
      assert.deepStrictEqual([...W.page.errors, ...N.page.errors], []);
      await N.ctx.close();
    } finally {
      await browser.close();
      await srv.close();
    }
  });
}

test('#306 E5 the dark shine set is in the module and used: on black a pale rim (nothing darker than the plain picture); on white a shadow', { timeout: 300000 }, async () => {
  const srv = await startServer({ raisedGloss: true });
  await turnBlackOn(srv);
  const browser = await loadPlaywright().chromium.launch();
  try {
    const B = await previewCard(browser, srv, { lang: 'en', phone: false, paper: 'black' });
    // The module's settings (so the printer's sample can change them): rims, band.
    const set = await B.page.evaluate(() => { const S = window.POD_GLOSS_DRAW.SHINE; return { dark: S.dark, light: { rim: S.rim, shadow: S.shadow, bandWidth: S.bandWidth, bandAlpha: S.bandAlpha }, look: window.POD_GLOSS_DRAW.LOOK.dark }; });
    assert.strictEqual(set.dark.rim, 'rgba(255,255,255,.9)');
    assert.strictEqual(set.dark.rimFar, 'rgba(255,255,255,.25)');
    assert.strictEqual(set.dark.bandWidth, 0.1);
    assert.strictEqual(set.dark.bandAlpha, 0.7);
    assert.strictEqual(set.light.shadow, 'rgba(0,0,0,.15)', 'the light set is untouched');
    assert.strictEqual(set.light.bandWidth, 0.08);
    assert.strictEqual(set.look.violet, '#b07cf0');
    // The module itself: a white square on a black layer; dark = a pale pixel just past its bottom-right corner, light = a shadow there.
    const rim = await B.page.evaluate(() => {
      const D = window.POD_GLOSS_DRAW;
      const mk = (fill) => { const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'); x.fillStyle = fill; x.fillRect(0, 0, 120, 120); return c; };
      const mask = document.createElement('canvas'); mask.width = mask.height = 120;
      const mx = mask.getContext('2d'); mx.fillStyle = '#000'; mx.fillRect(40, 40, 40, 40);
      const box = { x: 0, y: 0, w: 120, h: 120 };
      const at = (cv, x, y) => [...cv.getContext('2d').getImageData(x, y, 1, 1).data];
      const dark = D.shine(mk('#1d1d1d'), mask, box, 1, null, true);
      const lightOnBlack = D.shine(mk('#1d1d1d'), mask, box, 1, null, false);
      const onWhite = D.shine(mk('#ffffff'), mask, box, 1, null, false);
      return { darkBR: at(dark, 80, 80), darkTL: at(dark, 39, 39), lightBR: at(lightOnBlack, 80, 80), whiteBR: at(onWhite, 80, 80) };
    });
    assert.ok(rim.darkBR[0] > 29 + 8, `dark set: the bottom-right rim is lighter than the black next to it: ${rim.darkBR}`);
    assert.ok(rim.darkTL[0] > 29 + 60, `dark set: the top-left rim is white: ${rim.darkTL}`);
    assert.ok(rim.lightBR[0] <= 29, `light set on black draws a shadow (no lighter): ${rim.lightBR}`);
    assert.ok(rim.whiteBR[0] < 255 - 8, `light set on white: a darker shadow: ${rim.whiteBR}`);
    // Realistic: against the same design with no gloss, nothing is darker on black; some pixels are lighter.
    await openPreview(B.page);
    await pvTab(B.page, 'real');
    const withGloss = await pix(await snap(B.page));
    const P = await open(browser, srv, { lang: 'en', phone: false });
    await pickPaper(P.page, 'black');
    await addWord(P.page, 'Menna', { fill: '#e8b04a', name: 'name' });
    await openPreview(P.page);
    const plain = await pix(await snap(P.page));
    assert.strictEqual(withGloss.w, plain.w);
    let lighter = 0; let darker = 0;
    for (let i = 0; i < plain.data.length; i += 4) {
      const d = withGloss.data[i] + withGloss.data[i + 1] + withGloss.data[i + 2] - (plain.data[i] + plain.data[i + 1] + plain.data[i + 2]);
      if (d > 24) lighter++; else if (d < -24) darker++;
    }
    assert.ok(lighter > 80, `Realistic on black: a pale rim and band: ${lighter}`);
    assert.strictEqual(darker, 0, `Realistic on black: nothing darker than the plain picture (a shadow would be): ${darker}`);
    await B.ctx.close();
    await P.ctx.close();

    // The same on white: today's shadow stays (some pixels are darker).
    const W = await previewCard(browser, srv, { lang: 'en', phone: false, paper: 'matte' });
    await openPreview(W.page);
    await pvTab(W.page, 'real');
    const wg = await pix(await snap(W.page));
    const PW = await open(browser, srv, { lang: 'en', phone: false });
    await addWord(PW.page, 'Menna', { fill: '#e8b04a', name: 'name' });
    await openPreview(PW.page);
    const wp = await pix(await snap(PW.page));
    let wd = 0;
    for (let i = 0; i < wp.data.length; i += 4) if (wg.data[i] + wg.data[i + 1] + wg.data[i + 2] - (wp.data[i] + wp.data[i + 1] + wp.data[i + 2]) < -12) wd++;
    assert.ok(wd > 20, `on white the rim's shadow is darker than the plain picture: ${wd}`);
    assert.deepStrictEqual([...B.page.errors, ...P.page.errors, ...W.page.errors, ...PW.page.errors], []);
    await W.ctx.close();
    await PW.ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
