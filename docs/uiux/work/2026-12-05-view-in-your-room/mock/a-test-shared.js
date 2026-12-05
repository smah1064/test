// Designer A: smoke test of win-shared.js (/design poster, 3D tab, all shared parts), 360 ar and 1366 en.
const { chromium } = require('playwright');
const W = require('./win-shared');
(async () => {
  const b = await chromium.launch();
  for (const [lang, width, height] of [['ar', 360, 800], ['en', 1366, 860]]) {
    const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: width < 700, hasTouch: width < 700 });
    await W.setLang(ctx, lang);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERR', e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
    await W.openDesignWindow(page, { url: '/design?id=ph-poster&product=poster&color=black&size=45x60', tab: '3d' });
    await W.holdStill(page);
    await W.addRoomTab(page, { lang });
    await W.addFooter(page, { lang, mode: '3d', button: 'ar' });
    await W.addChoices(page, { product: 'poster', size: '45x60', colour: 'black', lang });
    await W.addColourNote(page, { lang, product: 'poster' });
    await page.waitForTimeout(500);
    const c = await W.frontFace(page);
    await W.addSizeLines(page, { corners: c, width: lang === 'ar' ? '٤٥ سم' : '45 cm', height: lang === 'ar' ? '٦٠ سم' : '60 cm', dir: lang === 'ar' ? 'rtl' : 'ltr' });
    console.log(lang, JSON.stringify(c), await page.evaluate(() => document.documentElement.scrollWidth));
    await page.screenshot({ path: `/tmp/claude-0/s/648517087483/scratchpad/t-${lang}-${width}.png` });
    await W.addProgress(page, { lang, p: 40 });
    await page.screenshot({ path: `/tmp/claude-0/s/648517087483/scratchpad/t2-${lang}-${width}.png` });
    await ctx.close();
  }
  await b.close();
})();
