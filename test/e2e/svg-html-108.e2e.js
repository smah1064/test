'use strict';

// #108: an SVG with HTML inside (foreignObject, e.g. from draw.io) showed the browser's own English error
// ("Tainted canvases may not be exported"), twice. Now one message in the page's language says what to do; a plain
// SVG is still placed.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

const HTML_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#c63"/><foreignObject x="10" y="10" width="200" height="60"><div xmlns="http://www.w3.org/1999/xhtml">HTML text</div></foreignObject></svg>';
const PLAIN_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#36c"/></svg>';

test('an SVG with HTML inside: plain words in the page\'s language, nothing placed; a plain SVG is placed', { timeout: 180000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    for (const [lang, words] of [['ar', /الملف ده فيه أجزاء ماينفعش تتطبع/], ['en', /This file has parts that can't be printed/]]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${srv.base}/editor?product=tshirt`);
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product);
      const count = () => page.evaluate(() => window.__editor.canvas.getObjects().length);
      const before = await count();
      await page.setInputFiles('#file-input', { name: 'diagram.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(HTML_SVG) });
      await page.waitForFunction((src) => new RegExp(src).test(document.body.innerText), words.source, { timeout: 15000 });
      const text = await page.evaluate(() => document.body.innerText);
      assert.doesNotMatch(text, /Tainted|toBlob|HTMLCanvasElement/);
      assert.strictEqual(await count(), before, 'nothing placed');
      await page.setInputFiles('#file-input', { name: 'plain.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(PLAIN_SVG) });
      await page.waitForFunction((n) => window.__editor.canvas.getObjects().length > n, before, { timeout: 15000 });
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
