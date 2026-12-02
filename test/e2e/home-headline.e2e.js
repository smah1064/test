'use strict';

// The home headline's coloured phrase («وفرّح بيها.» / "Love it.") is never split over two lines (owner's go, 29 Nov:
// on a 412 px phone «وفرّح» sat on the first line and «بيها.» alone on the second). Measured from 360 px to a computer,
// in Arabic and in English.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

test('home headline: the coloured phrase stays on one line at every width, Arabic and English', { timeout: 120000 }, async () => {
  const { chromium } = loadPlaywright();
  const srv = await startServer();
  const browser = await chromium.launch();
  try {
    for (const lang of ['ar', 'en']) {
      for (const width of [360, 390, 412, 430, 480, 600, 820, 1366]) {
        const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 1, isMobile: width < 700, hasTouch: width < 700 });
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        await page.goto(`${srv.base}/`);
        await page.waitForSelector('.hm-hero h1 em');
        await page.evaluate(() => document.fonts.ready);
        const m = await page.evaluate(() => {
          const h = document.querySelector('.hm-hero h1'); const em = h.querySelector('em');
          const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size; };
          const hb = h.getBoundingClientRect(); const eb = em.getBoundingClientRect();
          return { text: em.textContent.trim(), emLines: lines(em), inside: eb.left >= hb.left - 1 && eb.right <= hb.right + 1, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        assert.strictEqual(m.text, lang === 'ar' ? 'وفرّح بيها.' : 'Love it.');
        assert.strictEqual(m.emLines, 1, `${lang} at ${width}px: the coloured phrase is on one line`);
        assert.ok(m.inside, `${lang} at ${width}px: the phrase stays inside the headline`);
        assert.strictEqual(m.sideways, 0, `${lang} at ${width}px: no sideways scroll`);
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
