'use strict';

// Owner, 28 Nov 2026 (print production): a folded card or brochure opens from the right (Arabic) or the left
// (English). The editor chooses it from the page's language, draws the piece that way, and puts new text on the
// cover panel of the way a brochure opens.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, newContext, openEditor } = require('./helpers');

test('fold choice: seeded from the language, drawn that way, and the brochure cover panel follows it', { timeout: 240000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const open = async (lang, product) => {
      const ctx = await newContext(browser);
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      return { ctx, page: await openEditor(ctx, srv.base, product) };
    };
    const fold = (page) => page.evaluate(() => window.__editor.st.options.fold);
    const choose = async (page, id) => {
      await page.evaluate((c) => document.querySelector(`#prod-options [data-opt="fold"][data-choice="${c}"]`).click(), id);
      await page.waitForFunction((c) => window.__editor.st.options.fold === c, id);
      await page.waitForTimeout(900);
    };
    const drawing = (page) => page.evaluate(() => {
      const { canvas } = window.__editor;
      const bg = canvas.backgroundImage;
      const el = bg && (bg.getElement ? bg.getElement() : bg._element);
      return el ? el.src.length + ':' + el.src.slice(-160) : '';
    });

    // The card: Arabic opens from the right, English from the left; the drawing changes with the choice.
    {
      const { ctx, page } = await open('ar', 'foldedcards');
      assert.strictEqual(await fold(page), 'right');
      assert.strictEqual(await page.locator('#prod-options [data-opt="fold"]').count(), 2, 'both ways offered');
      const right = await drawing(page);
      await choose(page, 'left');
      const left = await drawing(page);
      assert.ok(right && left && right !== left, 'the cover is drawn the other way round');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
    {
      const { ctx, page } = await open('en', 'foldedcards');
      assert.strictEqual(await fold(page), 'left');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }

    // The brochure: new text goes on the cover panel of the way it opens (left third for the right fold, right
    // third for the left one), whatever the page's language.
    {
      const { ctx, page } = await open('ar', 'brochures');
      assert.strictEqual(await fold(page), 'right');
      const addText = async () => {
        await page.evaluate(() => { const { canvas } = window.__editor; canvas.getObjects().filter((o) => o.type === 'i-text').forEach((o) => canvas.remove(o)); });
        await page.click('.tools [data-flyout="text"]');
        await page.click('#text-presets [data-i="0"]');
        await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'i-text'));
        await page.waitForTimeout(500);
        return page.evaluate(() => {
          const { canvas, st } = window.__editor;
          const r = canvas.getObjects().find((x) => x.type === 'i-text').getBoundingRect(true, true);
          const a = st.product.sides.find((s) => s.id === st.side).printArea;
          return ((r.left + r.width / 2) - a.x) / a.w;
        });
      };
      const onRightFold = await addText();
      assert.ok(onRightFold < 0.34, `the left third: ${onRightFold}`);
      await choose(page, 'left');
      const onLeftFold = await addText();
      assert.ok(onLeftFold > 0.66, `the right third: ${onLeftFold}`);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }

    // The calendar offers its two years.
    {
      const { ctx, page } = await open('en', 'calendar');
      assert.strictEqual(await page.locator('#prod-options [data-opt="year"]').count(), 2);
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
