// measures the window's header, swatch and footer at 1366 in B's room tab (QA S6, against notes-A's table)
const { chromium } = require('playwright');
const W = require('./win-shared'); const B = require('./b-win');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1, bypassCSP: true });
  await W.setLang(ctx, 'ar'); const page = await ctx.newPage();
  await B.openDesign(page, '/design?id=ph-poster&product=poster&color=black&size=45x60');
  await B.roomTab(page, { lang: 'ar', product: 'poster', size: '45x60', colour: 'black', room: 'living', phone: false, qr: 'https://x', capHtml: 'x' });
  console.log(await page.evaluate(() => {
    const h = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); };
    return { head: h('#pv .pv-head'), tabs: h('#pv .pv-head .side-tab') || h('#pv .side-tab'), swatch: h('#pv-colors .swatch'), foot: h('#pv .pv-foot'), chip: h('#pv-sizes .chip') };
  }));
  await b.close();
})();
