'use strict';

// #166: on a phone, «التسويق» → «الحملات والمؤثرين» didn't scroll sideways until an influencer was added: their link
// «ebda3.me/go/mariamhandmadecrafts» couldn't wrap. #168: the «كلّمنا واتساب» button covered the footer's last links
// («الخصوصية», «طلب إزالة») and the size guide's no-exchange notice. Arabic and English, 360 px.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
let srv;
let browser;
let token;
const before = process.env.SHOP_WHATSAPP;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test.before(async () => {
  process.env.SHOP_WHATSAPP = '+20 100 123 4567';
  srv = await startServer({ requireApproval: false });
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (before === undefined) delete process.env.SHOP_WHATSAPP; else process.env.SHOP_WHATSAPP = before;
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('#166: an influencer with a long handle: the link wraps in its card, nothing sideways on a phone', async () => {
  const add = await post('/api/admin/marketing/partners', { name: 'Mariam Handmade', handle: '@mariam.handmade.crafts' }, { Authorization: `Bearer ${token}` });
  assert.ok(add.ok, await add.text());
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'marketing');
    await page.waitForSelector('#tab-marketing .st-tiles');
    await page.click('[data-mk-sub="campaigns"]');
    await page.waitForSelector('[data-mk-partner="mariamhandmadecrafts"]');
    const seen = await page.evaluate(() => {
      const card = document.querySelector('[data-mk-partner="mariamhandmadecrafts"]').getBoundingClientRect();
      const code = [...document.querySelectorAll('[data-mk-partner="mariamhandmadecrafts"] code')].map((c) => c.getBoundingClientRect());
      return { page: document.documentElement.scrollWidth, inner: window.innerWidth, card: [card.left, card.right], code: code.map((r) => [r.left, r.right]) };
    });
    const where = `${lang}: ${JSON.stringify(seen)}`;
    assert.ok(seen.page <= seen.inner + 1, where);
    for (const [l, r] of seen.code) assert.ok(l >= seen.card[0] - 1 && r <= seen.card[1] + 1, where);
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  }
});

test('#168: with the WhatsApp button on, the footer\'s last links can be tapped, and the size guide is not covered', async () => {
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, userAgent: UA, hasTouch: true });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    await ctx.route(/wa\.me|whatsapp\.com|googletagmanager\.com|google-analytics\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '' }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const url of ['/', '/privacy', '/product?id=tshirt']) {
      await page.goto(srv.base + url, { waitUntil: 'load' });
      await page.waitForSelector('#mk-wa');
      // (The consent message, if any, is answered first: it lifts the button.)
      const no = page.locator('[data-mk-consent="no"], [data-mk-no]');
      if (await no.count()) await no.first().click().catch(() => {});
      // (At the very bottom, and still there once the page stopped growing: a product page fills in after it loads.)
      let last = -1;
      for (let k = 0; k < 40; k += 1) {
        const h = await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); return document.documentElement.scrollHeight; });
        await page.waitForTimeout(250);
        const atEnd = await page.evaluate(() => Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1);
        if (atEnd && h === last) break;
        last = h;
      }
      const hidden = await page.evaluate(() => {
        const btn = document.getElementById('mk-wa').getBoundingClientRect();
        const links = [...document.querySelectorAll('footer a')].filter((a) => a.offsetParent);
        return links.filter((a) => {
          const r = a.getBoundingClientRect();
          const x = r.left + r.width / 2;
          const y = r.top + r.height / 2;
          const under = x >= btn.left && x <= btn.right && y >= btn.top && y <= btn.bottom;
          return under || document.elementFromPoint(x, y) !== a && !a.contains(document.elementFromPoint(x, y));
        }).map((a) => a.innerText.trim());
      });
      assert.deepStrictEqual(hidden, [], `${lang} ${url}: footer links under the button`);
    }
    // The size guide: the button steps aside while it is open, and comes back after.
    await page.goto(`${srv.base}/product?id=tshirt`, { waitUntil: 'load' });
    await page.waitForSelector('#mk-wa');
    const guide = page.locator('#pp-size-guide [data-size-guide], #pp-size-guide button, #pp-size-guide a').first();
    if (await guide.count()) {
      await guide.click();
      await page.waitForSelector('.sg-modal');
      assert.strictEqual(await page.isVisible('#mk-wa'), false, `${lang}: the button over the size guide`);
      await page.keyboard.press('Escape');
      await page.waitForSelector('.sg-modal', { state: 'detached' }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('.sg-modal:not([hidden])'));
      assert.strictEqual(await page.isVisible('#mk-wa'), true, `${lang}: the button back after the guide`);
    }
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  }
});
