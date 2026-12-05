const F = require('./f-lib.js'); const L2 = require('../../2026-12-05-raised-gloss/mock/d-lib.js');
// a cart with n copies of the business card (real editor, real cart); returns the page on /cart with the form filled
async function buildCart(b, lang, n) {
  const page = await F.ctxPage(b, { lang, w: 360, h: 780, dsf: 2 });
  for (let i = 0; i < n; i++) {
    await L2.openEditor(page, lang); await L2.uploadCard(page, lang);
    await page.click('#add-to-cart'); await page.waitForTimeout(2500);
  }
  await page.goto(F.BASE + '/cart', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  await page.fill('#name', lang === 'ar' ? 'منة تجريبي' : 'Test Customer'); await page.fill('#phone', '01000000000'); await page.fill('#city', 'Maadi'); await page.fill('#address', 'Test street 1');
  await page.selectOption('#governorate', { index: 1 }); await page.waitForTimeout(1500);
  return page;
}
module.exports = { buildCart, F };
