const L = require('./e-lib.js');
(async () => {
  const b = await L.chromium.launch(); const lang = 'ar';
  const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 1 });
  await L.openEditor(page, lang); await L.uploadCard(page, lang);
  console.log(await page.evaluate(() => [...document.querySelectorAll('.gloss-chip')].map((c) => c.dataset.choice + ':' + c.textContent)));
  await page.evaluate(() => document.querySelector('.gloss-chip[data-choice=front]').click()); await page.waitForTimeout(800);
  await page.click('#add-to-cart'); await page.waitForTimeout(2500);
  console.log(page.url(), await page.evaluate(() => document.body.innerText.slice(0, 300)));
  await page.screenshot({ path: L.SCR + '/shots/probe.png' });
  await page.goto(L.BASE + '/cart', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  console.log(await page.evaluate(() => document.querySelector('.cart-item') && document.querySelector('.cart-item').innerText));
  await b.close();
})();
