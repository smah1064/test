'use strict';

// #180: the editor's per-size quantity boxes (business cards: «١٠٠ كارت · ٢٠٠ كارت …») left 14 px for the number, so a
// typed «100» read «10» (Arabic) or "00" (English). A 3- and 4-digit count is now read whole, on a computer and a phone.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('#180: a 3-digit count is read whole in the quantity boxes', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, width] of [['ar', 1366], ['en', 1024], ['ar', 360]]) {
      const phone = width < 800;
      const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      page.on('dialog', (d) => d.dismiss().catch(() => {}));
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/editor?product=bizcards`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
      if (phone && !(await page.isVisible('#qty-field .qty-in'))) {
        // (On a phone the quantities are in the product sheet.)
        const open = page.locator('[data-sheet="product"], #product-open, [data-open-sheet="product"]').first();
        if (await open.count()) await open.click();
      }
      await page.waitForSelector('#qty-field .qty-in', { state: 'visible' });
      const box = page.locator('#qty-field .qty-in').first();
      await box.fill('');
      await box.pressSequentially('100'); // (c7 #210: type() is deprecated; key by key as before)
      await page.waitForTimeout(200);
      const seen = await box.evaluate((el) => {
        const cs = getComputedStyle(el);
        const room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const c = document.createElement('canvas').getContext('2d');
        c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        return { value: el.value, room: Math.round(room), need: Math.ceil(c.measureText('0000').width), scroll: el.scrollWidth, client: el.clientWidth };
      });
      const where = `${lang} ${width}: ${JSON.stringify(seen)}`;
      assert.match(seen.value, /^(100|١٠٠)$/, where);
      assert.ok(seen.room >= seen.need, `room for 4 digits, ${where}`);
      assert.ok(seen.scroll <= seen.client, where);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

// #180 (again): the most one box takes is 1000, and it must be read whole too. T-shirts: a size grid of boxes.
test('#180: a 4-digit count (1000) is read whole in the t-shirt size boxes', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, width] of [['en', 360], ['ar', 1366]]) {
      const phone = width < 800;
      const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      page.on('dialog', (d) => d.dismiss().catch(() => {}));
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/editor?product=tshirt`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
      if (phone) await page.locator('[data-sheet="product"]:visible').first().click(); // (the quantities are in the product sheet)
      await page.waitForSelector('#qty-field [data-qgrid="open"], #qty-field .qty-in', { state: 'visible' });
      const more = page.locator('#qty-field [data-qgrid="open"]');
      if (await more.count()) { await more.scrollIntoViewIfNeeded(); await more.click(); } // (opens the size grid)
      await page.waitForSelector('#qty-field .qty-in', { state: 'visible' });
      const box = page.locator('#qty-field .qty-in').first();
      await box.fill('');
      await box.pressSequentially('1000');
      await page.waitForTimeout(200);
      const seen = await box.evaluate((el) => {
        const cs = getComputedStyle(el);
        const room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const c = document.createElement('canvas').getContext('2d');
        c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        return { value: el.value, room: Math.round(room), need: Math.ceil(c.measureText(el.value).width), scroll: el.scrollWidth, client: el.clientWidth };
      });
      const where = `${lang} ${width}: ${JSON.stringify(seen)}`;
      assert.match(seen.value, /^(1000|١٠٠٠)$/, where);
      assert.ok(seen.room >= seen.need, `room for 1000, ${where}`);
      assert.ok(seen.scroll <= seen.client, where);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
