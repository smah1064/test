// Designer A: the window's computer sizes (1366), for designer B to match (QA S6).
const { chromium } = require('playwright');
const W = require('./win-shared');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); await W.setLang(ctx, 'ar');
  const page = await ctx.newPage();
  await W.openDesignWindow(page, { url: '/design?id=ph-poster&product=poster&color=black&size=45x60', tab: '3d', wait: 1500 });
  await W.addRoomTab(page, { lang: 'ar' });
  await W.addFooter(page, { lang: 'ar', mode: '3d', button: 'room' });
  await W.addChoices(page, { product: 'poster', size: '45x60', colour: 'black', lang: 'ar' });
  const r = await page.evaluate(() => {
    const m = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return `${Math.round(r.width)}×${Math.round(r.height)} font ${cs.fontSize}/${cs.fontWeight} pad ${cs.padding} radius ${cs.borderRadius}`; };
    return { tab: m('#pv .pv-tabs .side-tab.active'), tabs: m('#pv .pv-tabs'), close: m('#pv-close'), title: m('#pv-title'), chip: m('#pv-sizes .chip'), chipActive: m('#pv-sizes .chip.active'), swatch: m('#pv-colors .swatch'), label: m('#pv-choices .field > label'), save: m('#pv-download'), ar: m('#pv-ar'), tick: m('#pv-lines-wrap'), foot: m('#pv .pv-foot'), head: m('#pv .pv-head') };
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
