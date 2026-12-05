'use strict';

// Product page, English, 360 px phone: the "Ready designs on this product" title wraps to two lines, and its last
// line must not run into the grey help line under it (issue #7: the help line had margin-top:-6px, which put it
// 2 px above the bottom of the title). Also checked in Arabic and on a computer, where the title fits on one line.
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

async function measure(lang, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
  }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${srv.base}/product?id=mug`, { waitUntil: 'load' });
  await page.waitForFunction(() => {
    const h = document.querySelector('#pp-ready h2');
    const p = h && h.nextElementSibling;
    return h && h.textContent.trim() && p && p.textContent.trim() && document.querySelectorAll('#pp-grid .pp-design').length > 0;
  }, null, { timeout: 30000 });
  const m = await page.evaluate(() => {
    const h = document.querySelector('#pp-ready h2');
    const p = h.nextElementSibling;
    const lh = parseFloat(getComputedStyle(h).lineHeight);
    const hr = h.getBoundingClientRect();
    return { tag: p.tagName, hBottom: hr.bottom, pTop: p.getBoundingClientRect().top, lines: Math.round(hr.height / lh), text: h.textContent.trim() };
  });
  await ctx.close();
  assert.deepStrictEqual(errors, []);
  return m;
}

for (const [lang, width] of [['en', 360], ['ar', 360], ['en', 1366]]) {
  test(`product page, ${lang}, ${width}px: the ready designs title ends at or above the help line`, async () => {
    const m = await measure(lang, width);
    assert.strictEqual(m.tag, 'P');
    if (lang === 'en' && width === 360) assert.ok(m.lines >= 2, `the English title wraps at 360 px (${m.lines} lines: "${m.text}")`);
    assert.ok(m.hBottom <= m.pTop, `title bottom ${m.hBottom} is at or above the help line top ${m.pTop}`);
    assert.ok(m.pTop - m.hBottom <= 8, `the help line still sits close under the title (${m.pTop - m.hBottom} px)`);
  });
}
