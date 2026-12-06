// Mock-up: the customer's wallet on the account page, and credit used at checkout (owner, 28 Nov).
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright'); const { startShop } = require('../tools/shop');
const out = path.join(__dirname, 'out-wallet'); fs.mkdirSync(out, { recursive: true });
const WALLET = (ar) => `<section class="card" id="pm-wallet" style="margin:0 0 14px;padding:16px;display:grid;gap:8px">
  <h2 style="margin:0;font-size:18px">${ar ? 'محفظتك' : 'Your wallet'}</h2>
  <p style="margin:0;font-size:26px;font-weight:800">${ar ? '٢٥ ج.م.' : 'EGP 25'}</p>
  <p class="muted" style="margin:0">${ar ? 'الرصيد ده بيتخصم لوحده من طلبك الجاي.' : 'This credit comes off your next order by itself.'}</p>
  <div style="border-top:1px solid #e3e6ec;padding-top:8px;display:flex;justify-content:space-between;gap:12px;font-size:14.5px"><span>${ar ? 'زيادة في تحويل الطلب رقم ١٠٠١' : 'Extra sent with order no. 1001'}<br><span class="muted small">${ar ? '٢٨ نوفمبر ٢٠٢٦' : '28 November 2026'}</span></span><b style="color:#15803d;white-space:nowrap">${ar ? '+ ٢٥ ج.م.' : '+ EGP 25'}</b></div>
</section>`;
(async () => {
  const shop = await startShop({ prepay: true }); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: lang === 'ar' ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(shop.base + '/account', { waitUntil: 'load' }); await page.waitForSelector('#acct-out:not([hidden])');
    await page.screenshot({ path: path.join(out, `account-before.${lang}.png`) });
    await page.click('[data-acct-tab="up"]'); await page.waitForSelector('#f-up:not([hidden])');
    await page.fill('#up-name', lang === 'ar' ? 'منى علي' : 'Mona Ali'); await page.fill('#up-phone', lang === 'ar' ? '01012345678' : '01112345678'); await page.fill('#up-pass', 'local-only-123');
    await page.click('#f-up button[type=submit]'); await page.waitForSelector('#acct-in:not([hidden])', { timeout: 15000 }); await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(out, `account-in-before.${lang}.png`) });
    await page.evaluate((html) => { document.querySelector('#acct-in .acct-views').insertAdjacentHTML('beforebegin', html); }, WALLET(lang === 'ar'));
    const m = await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    await page.screenshot({ path: path.join(out, `account-in-after.${lang}.png`) });
    console.log(lang, 'sideways', m.sideways, 'errors', errors.length);
    await ctx.close();
  }
  await browser.close(); await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
