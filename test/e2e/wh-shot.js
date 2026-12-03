'use strict';

// The warehouse browser tests' pictures for the docs (docs/warehouse/screens/, WH_SHOTS=<folder>): the whole page in
// one window as tall as the page, from the top and without toasts, so the sticky top bar and the phone's bottom bar sit
// where they do on the screen (a full-page picture draws fixed bars where the window ended). Not a test file itself.
const fs = require('fs');
const path = require('path');

async function wholePage(page, file) {
  const vp = page.viewportSize();
  await page.evaluate(() => window.scrollTo(0, 0));
  const tall = () => page.evaluate(() => document.documentElement.scrollHeight);
  let h = await tall();
  for (let i = 0; i < 3; i += 1) {
    await page.setViewportSize({ width: vp.width, height: Math.min(12000, Math.max(vp.height, h)) });
    await page.waitForTimeout(150);
    const again = await tall();
    if (again <= h) break;
    h = again;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, style: '#toast-root{display:none!important}' });
  await page.setViewportSize(vp);
  await page.waitForTimeout(100);
}

module.exports = { wholePage };
