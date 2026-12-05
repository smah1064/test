'use strict';

// #178: a calendar's year option is shown with its first choice already chosen, but it was saved only when the customer
// tapped a chip, so an untouched year was missing from the design and the cart. It is now saved as shown; a tapped
// year is still the one saved. (The default year changes every 1 September, so it is read from src/products.js.)
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');
const { calendarYears } = require('../../src/products');

const toArabic = (s) => String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const VIEWS = [
  { lang: 'ar', width: 360, height: 780, phone: true },
  { lang: 'en', width: 1366, height: 900, phone: false },
];

async function addCalendar(srv, browser, product, view, tapSecond) {
  const ctx = await browser.newContext({ viewport: { width: view.width, height: view.height }, ...(view.phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, view.lang);
  // The print-check sheet is answered "add anyway", as newContext in helpers.js does.
  await ctx.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (!box) return;
      new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${srv.base}/editor?product=${product}`);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  await page.click('.tools [data-flyout="text"]');
  if (await page.isVisible('#flyout-text')) await page.locator('#text-presets button').first().click();
  await page.waitForSelector('#p-text', { state: 'visible' });
  await page.fill('#p-text', view.lang === 'ar' ? 'شركة النور للتجارة' : 'Al Nour Trading');
  await page.dispatchEvent('#p-text', 'input');
  await page.waitForTimeout(400);
  const chips = page.locator('[data-opt="year"]');
  const shown = await chips.evaluateAll((els) => els.map((e) => ({ text: e.textContent.trim(), active: e.classList.contains('active') })));
  if (tapSecond) {
    await page.evaluate(() => document.querySelectorAll('[data-opt="year"]')[1].scrollIntoView({ block: 'center' }));
    await chips.nth(1).click();
    await page.waitForTimeout(300);
  }
  await page.click('#add-to-cart');
  await page.waitForURL(/\/cart/, { timeout: 60000 });
  await page.waitForLoadState('load');
  await page.waitForTimeout(800);
  const id = await page.evaluate(() => POD.getCart().slice(-1)[0].designId);
  const design = await (await fetch(`${srv.base}/api/designs/${id}`)).json();
  const cartText = await page.evaluate(() => document.body.innerText);
  await ctx.close();
  return { design, cartText, shown, errors };
}

test('#178: a calendar year left on its default is saved and shown in the cart', { timeout: 300000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const years = calendarYears().map(String);
    assert.ok(years.length >= 2, 'the calendars offer at least two years');
    for (const product of ['calendar', 'deskcalendar']) {
      for (const view of VIEWS) {
        const r = await addCalendar(srv, browser, product, view, false);
        const where = `${product} ${view.lang} ${view.width}`;
        assert.strictEqual(r.shown.filter((c) => c.active).length, 1, `one year chip is chosen, ${where}`);
        assert.ok(r.design.options && r.design.options.year, `the year is saved, ${where}: ${JSON.stringify(r.design.options)}`);
        assert.strictEqual(String(r.design.options.year.id), years[0], `the first year is saved, ${where}`);
        const shownYear = view.lang === 'ar' ? toArabic(years[0]) : years[0];
        assert.ok(r.cartText.includes(shownYear), `the cart shows ${shownYear}, ${where}`);
        assert.deepStrictEqual(r.errors, []);
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

test('#178: a year the customer taps is the one saved', { timeout: 300000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  try {
    const years = calendarYears().map(String);
    for (const product of ['calendar', 'deskcalendar']) {
      const r = await addCalendar(srv, browser, product, VIEWS[1], true);
      assert.ok(r.design.options && r.design.options.year, `the year is saved, ${product}`);
      assert.strictEqual(String(r.design.options.year.id), years[1], `the second year is saved, ${product}`);
      assert.ok(r.cartText.includes(years[1]), `the cart shows ${years[1]}, ${product}`);
      assert.deepStrictEqual(r.errors, []);
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});
