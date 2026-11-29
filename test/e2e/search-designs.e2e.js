'use strict';

// Search (QA #29, owner's yes 29 Nov): the header's dropdown has the ready designs as their own group, with the line to
// all of them on /designs already searched; more than five products say how many and link to all; on /designs,
// «مج كريسماس» shows the Christmas designs on the mug, not the one card that mentions a mug.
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

async function page(lang, viewport = { width: 390, height: 844 }) {
  const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 700, hasTouch: viewport.width < 700 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(String(e)));
  return { ctx, p };
}
async function typeInHeader(p, words) {
  await p.click('[data-site-search]');
  await p.fill('#site-search input', words);
}

test('the header: «كريسماس» lists ready designs with the line to all of them on /designs', { timeout: 120000 }, async () => {
  const { ctx, p } = await page('ar');
  try {
    await p.goto(`${srv.base}/`);
    await typeInHeader(p, 'كريسماس');
    const group = p.locator('.site-search-designs-group:not([hidden])');
    await group.waitFor({ timeout: 20000 });
    assert.match(await group.textContent(), /تصميمات جاهزة/);
    assert.strictEqual(await group.locator('.site-search-ditem').count(), 3, 'the best three');
    const all = group.locator('a.site-search-all');
    const said = await all.textContent();
    assert.match(said, /شوف الـ.+ لـ«كريسماس»/);
    // The count is the designs page's own.
    await all.click();
    await p.waitForURL(/\/designs\?q=/);
    await p.waitForFunction(() => document.getElementById('design-count') && document.getElementById('design-count').textContent.trim());
    const count = (await p.textContent('#design-count')).trim();
    assert.ok(said.includes(count.split(' على ')[0]), `"${said}" says the page's count "${count}"`);
    // Products are headed «منتجات» when there are some.
    await p.goto(`${srv.base}/`);
    await typeInHeader(p, 'مج');
    await p.waitForSelector('.site-search-list:not([hidden]) .site-search-group');
    assert.match(await p.textContent('.site-search-list .site-search-group'), /منتجات/);
    // More than five products: how many, and the line to all of them.
    const more = p.locator('a.site-search-more:not([hidden])');
    await more.waitFor();
    assert.match(await more.textContent(), /شوف كل النتايج \([٠-٩]+\)/);
    assert.match(await more.getAttribute('href'), /^\/\?q=%D9%85%D8%AC#products$/);
    const sideways = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(sideways <= 1, `no sideways scroll (${sideways})`);
    assert.deepStrictEqual(p.errors, []);
  } finally {
    await ctx.close();
  }
});

test('/designs: «مج كريسماس» shows the Christmas designs on the mug', { timeout: 120000 }, async () => {
  const { ctx, p } = await page('ar', { width: 1366, height: 900 });
  try {
    await p.goto(`${srv.base}/designs?q=${encodeURIComponent('مج كريسماس')}`);
    await p.waitForFunction(() => document.getElementById('design-count') && document.getElementById('design-count').textContent.trim());
    const count = (await p.textContent('#design-count')).trim();
    assert.match(count, / على /, `on a product: ${count}`);
    assert.ok(await p.locator('#design-grid .design-card').count() > 3, 'many designs, not one card');
    assert.deepStrictEqual(p.errors, []);
  } finally {
    await ctx.close();
  }
});
