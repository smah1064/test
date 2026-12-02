'use strict';

// QA #172: a booklet on a phone, with the text settings open after adding a title. A booklet has two more rows above
// the design than a T-shirt (the page strip «الغلاف ١ ٢ ٣ …» and the «١ للمراجعة» / undo / zoom row), so on a
// 360 × 780 phone the design area above the sheet was 81 px tall and the page was drawn 90 × 107 px: what was typed
// could not be read. While a settings sheet is open those rows step aside (on short phones the page strip folds away
// too), as the T-shirt's floating buttons do, and they are back once the sheet is closed. The T-shirt keeps its room.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(product, lang, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}

/** Text → a title, with its settings sheet open (phones add the title at once; the computer lists the styles first). */
async function addTitle(page, lang) {
  await page.click('.tools [data-flyout="text"]');
  if (await page.isVisible('#flyout-text')) await page.locator('#text-presets button').first().click();
  await page.waitForSelector('#p-text', { state: 'visible' });
  await page.fill('#p-text', lang === 'ar' ? 'دليل المنتجات Product Guide ٢٠٢٧' : 'Product Guide 2027');
  await page.dispatchEvent('#p-text', 'input');
  await page.waitForTimeout(500); // (the design area re-fits on the next frame)
}

/** The design area, the canvas and the page (the print's trim) as drawn on screen. */
const measure = (page) => page.evaluate(() => {
  const c = window.__editor.canvas;
  const vt = c.viewportTransform;
  const a = window.__editor.rects().trim;
  const cv = c.lowerCanvasEl.getBoundingClientRect();
  const vis = (id) => { const e = document.getElementById(id); return Boolean(e && e.offsetParent !== null && e.getBoundingClientRect().height > 0); };
  return {
    stage: Math.round(document.getElementById('stage').getBoundingClientRect().height),
    canvas: { w: Math.round(cv.width), h: Math.round(cv.height) },
    page: { w: Math.round(a.w * vt[0]), h: Math.round(a.h * vt[3]) },
    strip: vis('side-tabs'),
    undo: vis('undo'),
    chip: vis('check-chip'),
    sideways: document.documentElement.scrollWidth - innerWidth,
  };
});

for (const lang of ['ar', 'en']) {
  test(`#172 ${lang} 360 × 780: a booklet's page stays big enough to read what is typed; the T-shirt keeps its room`, { timeout: 120000 }, async () => {
    const vp = { width: 360, height: 780 };
    const shirt = await open('tshirt', lang, vp);
    await addTitle(shirt.page, lang);
    const t = await measure(shirt.page);
    // (Before the fix the T-shirt had a 232 px area here, its print area about 119 × 159 px.)
    assert.ok(t.stage >= 228, `T-shirt design area ${t.stage} px (${lang})`);
    assert.ok(t.page.w >= 115, `T-shirt print area ${JSON.stringify(t.page)} (${lang})`);
    assert.deepStrictEqual(shirt.errors, [], `T-shirt page errors (${lang})`);
    await shirt.ctx.close();

    const { ctx, page, errors } = await open('booklets', lang, vp);
    // The page strip and the review / undo row are there before the sheet opens.
    const closed = await measure(page);
    assert.ok(closed.strip && closed.undo && closed.chip, `rows above the booklet before: ${JSON.stringify(closed)} (${lang})`);
    await addTitle(page, lang);
    const m = await measure(page);
    // (Before: an 81 px area, the canvas 90 × 107 px.)
    assert.ok(m.stage >= 200, `booklet design area ${m.stage} px tall (${lang})`);
    assert.ok(m.stage >= t.stage - 4, `booklet design area ${m.stage} px, T-shirt ${t.stage} px (${lang})`);
    assert.ok(m.canvas.w >= 150, `booklet canvas ${JSON.stringify(m.canvas)} (${lang})`);
    assert.ok(m.page.w >= 120 && m.page.h >= 170, `booklet page drawn ${JSON.stringify(m.page)} (${lang})`);
    assert.strictEqual(m.sideways, 0, `sideways scroll (${lang})`);
    // Closed again: the page strip and undo are back, and the page is drawn big again.
    await page.click('#sheet-close');
    await page.waitForTimeout(400);
    const after = await measure(page);
    assert.ok(after.strip && after.undo && after.chip, `rows back after closing: ${JSON.stringify(after)} (${lang})`);
    assert.ok(after.canvas.w >= closed.canvas.w - 2, `canvas re-fitted after closing: ${JSON.stringify(after.canvas)} vs ${JSON.stringify(closed.canvas)} (${lang})`);
    assert.deepStrictEqual(errors, [], `booklet page errors (${lang})`);
    await ctx.close();
  });
}

test('#172 390 × 844: the page strip stays while the sheet is open, and switching page works', { timeout: 90000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page, errors } = await open('booklets', lang, { width: 390, height: 844 });
    await addTitle(page, lang);
    const m = await measure(page);
    assert.ok(m.stage >= 200, `design area ${m.stage} px (${lang})`);
    assert.ok(m.strip, `page strip shown (${lang})`);
    assert.ok(!m.undo && !m.chip, `review / undo row steps aside: ${JSON.stringify(m)} (${lang})`);
    await page.click('#side-tabs [data-side="p2"]');
    await page.waitForFunction(() => window.__editor.st.side === 'p2');
    assert.strictEqual((await measure(page)).sideways, 0);
    assert.deepStrictEqual(errors, [], lang);
    await ctx.close();
  }
});

test('#172 360 × 640: the booklet is no worse off than the T-shirt', { timeout: 90000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const vp = { width: 360, height: 640 };
    const shirt = await open('tshirt', lang, vp);
    await addTitle(shirt.page, lang);
    const t = await measure(shirt.page);
    await shirt.ctx.close();
    const { ctx, page, errors } = await open('booklets', lang, vp);
    await addTitle(page, lang);
    const m = await measure(page);
    assert.ok(m.stage >= t.stage - 4 && m.stage >= 120, `booklet ${m.stage} px, T-shirt ${t.stage} px (${lang})`);
    assert.ok(m.page.h >= 90, `booklet page drawn ${JSON.stringify(m.page)} (${lang})`);
    assert.deepStrictEqual([...shirt.errors, ...errors], [], lang);
    await ctx.close();
  }
});
