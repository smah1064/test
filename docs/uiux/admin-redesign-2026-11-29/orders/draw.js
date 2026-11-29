const path = require('path'); const fs = require('fs'); const { session } = require('../lib');
const css = fs.readFileSync(path.join(__dirname, 'mod.css'), 'utf8'); const js = fs.readFileSync(path.join(__dirname, 'mod.js'), 'utf8');
const which = process.argv[2] || 'all';
(async () => {
  const s = await session('orders', path.join(__dirname, 'out'));
  if (which === 'all' || which === 'before') for (const pf of ['desk', 'm360']) { const v = await s.open(pf, 'ar', { shell: false, start: 'orders' }); await v.shot(`orders-before.${pf}.ar`); await v.page.locator('.ship-toggle').nth(8).click(); await v.page.waitForTimeout(500); await v.page.locator('.ship-box').scrollIntoViewIfNeeded(); await v.shot(`order-before-open.${pf}.ar`); await v.close(); }
  if (which === 'all' || which === 'after') for (const [pf, lang] of [['desk', 'ar'], ['m360', 'ar'], ['desk', 'en']]) {
    const v = await s.open(pf, lang, { start: 'orders', css, js }); await v.shot(`orders-after.${pf}.${lang}`);
    if (lang === 'ar') { await v.page.evaluate(() => window.__naPayline()); await v.shot(`orders-after-payments.${pf}.ar`);
      await v.page.evaluate(() => document.querySelector('.na-payline').remove());
      const btn = v.page.locator('tr.order-row', { hasText: 'POD-1007' }).locator('.ship-toggle'); await btn.scrollIntoViewIfNeeded(); await btn.click(); await v.page.waitForSelector('.na-order', { timeout: 8000 }).catch(() => console.log('NO PANEL', pf)); await v.page.waitForTimeout(500); await v.shot(`order-after-open.${pf}.ar`);
      if (pf === 'm360') { const h = await v.page.evaluate(() => (document.querySelector('.na-order') || document.body).scrollHeight); await v.page.setViewportSize({ width: 360, height: Math.min(h + 10, 2400) }); await v.page.waitForTimeout(300); await v.shot('order-after-open-whole.m360.ar'); } }
    await v.close(); }
  await s.close();
})().catch((e) => { console.error(e); process.exit(1); });
