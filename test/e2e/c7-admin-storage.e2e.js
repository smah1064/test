'use strict';

// Code check (#210), batch 5: the dashboard works when the browser blocks site data. MDN: sessionStorage then throws
// a SecurityError; admin.js read it at load time with no try/catch, so the whole dashboard script stopped.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer();
  const { chromium } = loadPlaywright();
  browser = await chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('the dashboard loads and signs in with sessionStorage blocked (a browser that blocks site data)', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } });
  });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1', { timeout: 20000 });
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
