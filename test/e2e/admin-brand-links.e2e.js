'use strict';

/**
 * The dashboard's logo and «لوحة التحكم» (Management, 30 Nov 2026): the logo opens the website, as before; the words
 * «لوحة التحكم» beside it open the dashboard's home, Today, from any screen.
 *
 * Run:  node --test test/e2e/admin-brand-links.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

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

test('the logo goes to the website; «لوحة التحكم» goes to Today, from any screen', { timeout: 120000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    // The logo: a link to the website, named for screen readers.
    assert.strictEqual(await page.getAttribute('.na-brand .na-brand-site', 'href'), '/');
    assert.strictEqual(await page.getAttribute('.na-brand .na-brand-site', 'aria-label'), 'الموقع');
    assert.strictEqual(await page.locator('.na-brand .na-brand-site .na-brand-logo').count(), 1);
    // «لوحة التحكم»: its own link, to the dashboard's home.
    const home = page.locator('#na-home');
    assert.strictEqual((await home.innerText()).trim(), 'لوحة التحكم');
    assert.strictEqual(await home.getAttribute('href'), '/admin');
    await page.click('[data-tab="queue"]');
    await page.waitForSelector('#tab-queue:not([hidden])');
    await home.click();
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    assert.ok(await page.locator('#tab-queue').isHidden());
    assert.strictEqual(new URL(page.url()).pathname, '/admin', 'no page load: the same dashboard');
    assert.strictEqual(await page.locator('#na-nav [data-tab="today"].active').count(), 1);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
