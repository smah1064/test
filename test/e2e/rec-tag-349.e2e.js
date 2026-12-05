'use strict';

// QA #349: the «· موصى به» / "· recommended" tag on a job card's first file button stays on one line when the button's
// long label wraps (it was squeezed to one word a line). The job card's own markup and the site's styles, at 360 and 1366.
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

test('the recommended tag is one line high beside a wrapping label (ar and en, 360 and 1366)', async () => {
  const labels = {
    ar: ['⬇ ملف الكتاب PDF، الصفحات الداخلية (الغلاف ملف لوحده؛ ٣٠٠ DPI، هامش قص ٣ مم)', 'موصى به', 'rtl'],
    en: ['⬇ Booklet, all pages in order (PDF), with crop marks and 3 mm bleed', 'recommended', 'ltr'],
  };
  for (const width of [360, 1366]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/admin`);
    for (const [lang, [label, rec, dir]] of Object.entries(labels)) {
      await page.evaluate(({ label, rec, dir }) => {
        document.body.innerHTML = `<div dir="${dir}" style="padding:16px;max-width:${innerWidth - 32}px"><div class="print-files"><button class="btn btn-sm btn-primary">${label} <span class="rec">· ${rec}</span></button></div></div>`;
      }, { label, rec, dir });
      const r = await page.evaluate(() => {
        const tag = document.querySelector('.rec');
        const line = parseFloat(getComputedStyle(tag).lineHeight) || parseFloat(getComputedStyle(tag).fontSize) * 1.5;
        return { h: tag.getBoundingClientRect().height, line, right: tag.getBoundingClientRect().right, left: tag.getBoundingClientRect().left, w: innerWidth };
      });
      assert.ok(r.h <= r.line * 1.3, `${lang} ${width}: one line (${r.h} vs ${r.line})`);
      assert.ok(r.left >= 0 && r.right <= r.w, `${lang} ${width}: on the screen`);
    }
    await ctx.close();
  }
});
