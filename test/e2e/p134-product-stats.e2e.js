'use strict';

// Issue #134 (owner's OK, 1 Dec 2026), points 2 and 3, in the browser against a real server.
// 2. The product page, Arabic and English: with nothing saved «صمّم من الصفر» keeps its line; with a saved design
//    «كمّل تصميمي» says it opens the saved design and «صمّم واحد جديد» says it is a blank product and the saved one
//    stays as it is.
// 3. «الإحصائيات», Arabic and English, phone (390 px) and computer (1366 px): a period with no change says so naming
//    the period («زي الشهر اللي فات» / "same as last month"), on its own line under the label, not as part of its words.
// No page error. P134_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.P134_SHOTS || '';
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

async function page0(lang, width) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  return { ctx, page };
}

const PP = {
  ar: {
    scratch: ['صمّم من الصفر', 'افتح المصمم على منتج فاضي: ضيف كلامك وصورك وأشكالك.'],
    cont: ['كمّل تصميمي', 'افتح تصميمك المحفوظ وكمّل من مكان ما وقفت.'],
    fresh: ['صمّم واحد جديد', 'منتج فاضي: ضيف كلامك وصورك وأشكالك. تصميمك المحفوظ هيفضل زي ما هو.'],
  },
  en: {
    scratch: ['Start from scratch', 'Open the designer with a blank product: add your text, photos and shapes.'],
    cont: ['Continue my design', 'Open your saved design and carry on where you left off.'],
    fresh: ['Design a new one', 'A blank product: add your text, photos and shapes. Your saved design stays as it is.'],
  },
};
// A choice's words, line by line (the icon, an emoji in its own span, left out).
const words = async (page, sel) => (await page.innerText(sel)).split('\n').map((s) => s.trim()).filter((s) => s && !/^\p{Extended_Pictographic}/u.test(s));

for (const lang of ['ar', 'en']) {
  test(`product page (${lang}): «صمّم من الصفر» with nothing saved; «كمّل تصميمي» and «صمّم واحد جديد» say what they open`, { timeout: 90000 }, async () => {
    const { ctx, page } = await page0(lang, 390);
    try {
      await page.goto(`${srv.base}/product?id=mug`);
      await page.waitForFunction(() => document.getElementById('pp-scratch-title').textContent.trim() !== '');
      // Nothing saved: one choice, its line as it was.
      assert.deepStrictEqual(await words(page, '#pp-scratch'), PP[lang].scratch);
      assert.strictEqual(await page.isVisible('#pp-new'), false);
      // A saved design for the mug.
      await page.evaluate(() => POD.drafts.set('mug', { productId: 'mug', colorId: 'white', sizeId: '11oz', savedAt: new Date().toISOString(), designs: { front: [{ type: 'i-text', text: 'Layla' }] } }));
      await page.reload();
      await page.waitForSelector('#pp-new:not([hidden])');
      assert.deepStrictEqual(await words(page, '#pp-scratch'), PP[lang].cont);
      assert.deepStrictEqual(await words(page, '#pp-new'), PP[lang].fresh);
      assert.match(await page.getAttribute('#pp-new', 'href'), /fresh=1/);
      if (SHOTS && lang === 'ar') { await page.$eval('#pp-choices', (e) => e.scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(SHOTS, 'p134-product-ar.png') }); }
      // The other language, switched on the page: the lines follow.
      const other = lang === 'ar' ? 'en' : 'ar';
      await page.evaluate((l) => POD.setLang(l), other);
      await page.waitForFunction((title) => document.getElementById('pp-scratch-title').textContent === title, PP[other].cont[0]);
      assert.deepStrictEqual(await words(page, '#pp-scratch'), PP[other].cont);
      assert.deepStrictEqual(await words(page, '#pp-new'), PP[other].fresh);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

const SAME = {
  ar: { today: 'زي امبارح', week: 'زي الأسبوع اللي فات', month: 'زي الشهر اللي فات', quarter: 'زي الـ٣ شهور اللي قبلها', year: 'زي السنة اللي فاتت' },
  en: { today: 'same as yesterday', week: 'same as last week', month: 'same as last month', quarter: 'same as the 3 months before', year: 'same as last year' },
};
const LABEL = { ar: 'الطلبات', en: 'orders' }; // (#309: the Arabic tile's words are a title under its number)

for (const [lang, width] of [['ar', 390], ['ar', 1366], ['en', 390], ['en', 1366]]) {
  test(`statistics (${lang}, ${width} px): no change says so naming the period, on its own line under the label`, { timeout: 90000 }, async () => {
    const { ctx, page } = await page0(lang, width);
    try {
      await page.goto(`${srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
      await goTab(page, 'stats');
      await page.waitForSelector('#tab-stats .st-tiles');
      // (No orders at all on this server: every period is the same as the one before.)
      for (const p of ['month', 'today', 'week', 'quarter', 'year']) {
        if (p !== 'month') await page.click(`#tab-stats [data-st-period="${p}"]`);
        // (Waits for this period's own words: the last period's numbers can still be on screen while these load.)
        await page.waitForFunction(([pp, want]) => { const c = document.querySelector('#tab-stats .na-chip.on'); const n = document.querySelector('#tab-stats [data-st-tile="orders"] .st-same'); return c && c.dataset.stPeriod === pp && n && n.innerText.trim() === want; }, [p, SAME[lang][p]], { timeout: 15000 })
          .catch(async () => { throw new Error(`${p}: «${await page.evaluate(() => (document.querySelector('#tab-stats [data-st-tile="orders"]') || {}).innerText)}»`); });
        const tile = '#tab-stats [data-st-tile="orders"]';
        assert.strictEqual((await page.innerText(`${tile} .st-same`)).trim(), SAME[lang][p], p);
        assert.strictEqual((await page.innerText(`${tile} > span`)).trim(), LABEL[lang], `${p}: the label alone`);
        // Its own line, under the label.
        // (Measured on the tile on screen then: a redraw can replace it between finding and measuring, which read a
        // removed one, display '' and no size.)
        const where = await (await page.waitForFunction((sel) => {
          const e = document.querySelector(sel);
          const same = e && e.isConnected && e.querySelector('.st-same');
          if (!same || !same.isConnected) return null;
          const l = e.querySelector(':scope > span').getBoundingClientRect();
          const n = same.getBoundingClientRect();
          return { below: n.top >= l.bottom - 1, display: getComputedStyle(same).display, inside: n.right <= e.getBoundingClientRect().right + 1 };
        }, tile, { timeout: 15000 })).jsonValue();
        assert.deepStrictEqual(where, { below: true, display: 'block', inside: true }, p);
        // Only the first tile says it.
        assert.strictEqual(await page.locator('#tab-stats .st-same').count(), 1, p);
      }
      if (SHOTS && lang === 'ar' && width === 390) await page.screenshot({ path: path.join(SHOTS, 'p134-stats-ar-phone.png') });
      assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
    }
  });
}
