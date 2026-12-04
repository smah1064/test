'use strict';

// D-50 (Management, 2 Dec 2026): «ده أصل (ماكينة)» under a bill's line. Ticked, «عمره كام سنة؟» shows; saved, the machine
// is in the books (from the bill, spread over its years). Arabic on a computer, English on a 360 px phone: the tick is
// a real 20 px box beside its words, nothing sideways; with no years typed, the bill says which line.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
let supId;
const post = (u, b, h = {}) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b) });
const asOwner = async (u, method = 'GET', body) => (await fetch(srv.base + u, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })).json();

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const p = await asOwner('/api/admin/parties', 'POST', { name: 'شركة المكن', kind: 'supplier' });
  supId = (p.party || p).id;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

for (const [lang, width, name] of [['ar', 1366, 'مكبس حراري'], ['en', 360, 'Heat press']]) {
  test(`«ده أصل (ماكينة)» on a bill's line, ${lang} ${width} px: ticked, the years; saved, the machine is in the books`, { timeout: 120000 }, async () => {
    const phone = width < 800;
    const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    try {
      await page.goto(`${srv.base}/admin`);
      await page.fill('#password', 'secret');
      await page.click('#login button[type=submit]');
      await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
      await goTab(page, 'parties');
      await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
      await page.click('#tab-parties .fin-tb-acts [data-fin="bill-new"]');
      await page.waitForSelector('[data-fin-bill]');
      await page.selectOption('[data-fin-bill] [data-b="partyId"]', supId);
      await page.fill('tr[data-line="0"] [data-l="text"]', name);
      await page.fill('tr[data-line="0"] [data-l="qty"]', '1');
      await page.fill('tr[data-line="0"] [data-l="price"]', '24000');
      const tick = page.locator('[data-asset-row="0"] [data-l="isAsset"]');
      assert.strictEqual((await page.innerText('[data-asset-row="0"] .fin-asset-tick')).trim(), lang === 'ar' ? 'ده أصل (ماكينة)' : 'This is an asset (a machine)');
      const box = await tick.boundingBox();
      assert.ok(box.width <= 24 && box.height <= 24, `a real tick box: ${JSON.stringify(box)}`);
      await tick.check();
      await page.waitForSelector('[data-asset-row="0"] [data-l="years"]');
      // No years: the bill says which line.
      await page.check('[data-fin-bill] input[data-b="mode"][value="credit"]');
      await page.click('[data-fin-save]');
      await page.waitForSelector('[data-fin-err]:not([hidden])');
      assert.match(await page.innerText('[data-fin-err]'), lang === 'ar' ? /السطر ١: اكتب عمر الماكينة بالسنين/ : /Line 1: type how many years the machine lasts/);
      await page.fill('[data-asset-row="0"] [data-l="years"]', lang === 'ar' ? '٤' : '4');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing sideways');
      await page.click('[data-fin-save]');
      await page.waitForSelector('[data-fin-screen="account"]');
      const partners = await asOwner('/api/admin/books/partners');
      const assets = JSON.stringify(partners);
      assert.ok(assets.includes(name), assets.slice(0, 400));
      assert.deepStrictEqual(errors, []);
    } finally {
      await ctx.close();
    }
  });
}
