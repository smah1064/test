'use strict';

// #256 (owner, 4 Dec 2026: "Yes for 1 to 3", the restore-fixes batch from the UI/UX account's study):
// 1 the editor with no products list says what went wrong and offers «جرّب تاني»; 4 the shop's fields and buttons are
// 44 px high on phones, fields' text 16 px; 5 the phone's Back closes the «المزيد» sheet and the header search first;
// 6 a focus ring that can be seen; 7 the warehouse's text links are links, not grey buttons; 8 English «Today» cards
// stay inside the column; 9 the orders table's first columns are wide enough at 1366.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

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
const phone = (lang = 'ar') => browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true }).then(async (ctx) => {
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
});
async function signIn(page) {
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
}

test('1: the editor with no products list: the reason in Arabic and «جرّب تاني», never a bare frame', { timeout: 90000 }, async () => {
  const ctx = await phone();
  try {
    const page = await ctx.newPage();
    await page.route('**/api/products', (r) => r.abort('internetdisconnected'));
    await page.goto(`${srv.base}/editor?product=mug`);
    await page.waitForSelector('.ed-loadfail [data-ed-retry]', { timeout: 30000 });
    const text = await page.textContent('.ed-loadfail');
    assert.match(text, /مفيش اتصال بالإنترنت/);
    assert.doesNotMatch(text, /Failed to fetch/);
    assert.match(text, /جرّب تاني/);
    const h = await page.$eval('.ed-loadfail [data-ed-retry]', (b) => b.getBoundingClientRect().height);
    assert.ok(h >= 44, `retry ${h}`);
    // Back online: «جرّب تاني» loads the editor.
    await page.unroute('**/api/products');
    await page.click('.ed-loadfail [data-ed-retry]');
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  } finally {
    await ctx.close();
  }
});

test('4 + 6: on a phone the checkout fields are 44 px high with 16 px text, and focus shows the accent ring', { timeout: 90000 }, async () => {
  const ctx = await phone();
  try {
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/account`);
    await page.waitForSelector('input[type=password]', { state: 'attached' });
    const fields = await page.$$eval('input[type=tel], input[type=password], input[type=text], input[type=email]', (els) => els.filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return [r.height, parseFloat(getComputedStyle(e).fontSize)]; }));
    assert.ok(fields.length > 0);
    for (const [h, fs] of fields) { assert.ok(h >= 44, `field ${h}`); assert.ok(fs >= 16, `text ${fs}`); }
    const btns = await page.$$eval('.btn', (els) => els.filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().height));
    for (const h of btns) assert.ok(h >= 44, `button ${h}`);
    const f = await page.$('input:visible');
    await f.focus();
    const ring = await f.evaluate((e) => getComputedStyle(e).outlineColor);
    assert.strictEqual(ring, 'rgb(202, 61, 26)', 'the accent ring');
  } finally {
    await ctx.close();
  }
});

test('5: the phone\'s Back closes the header search and the «المزيد» sheet, and stays on the page', { timeout: 120000 }, async () => {
  const ctx = await phone();
  try {
    const page = await ctx.newPage();
    await page.goto(`${srv.base}/`);
    await page.goto(`${srv.base}/cart`);
    await page.click('[data-site-search]');
    await page.waitForSelector('#site-search:not([hidden])');
    await page.goBack();
    await page.waitForSelector('#site-search', { state: 'hidden', timeout: 5000 });
    assert.match(page.url(), /\/cart/);
    // Closed with ✕: no step left behind.
    await page.click('[data-site-search]');
    await page.click('[data-site-search-close]');
    await page.waitForTimeout(300);
    await page.goBack();
    await page.waitForURL((u) => !/\/cart/.test(u.pathname), { timeout: 10000 });

    await signIn(page);
    await page.click('#na-bottom [data-more]');
    await page.waitForSelector('#na-sheet');
    await page.goBack();
    await page.waitForSelector('#na-sheet', { state: 'detached', timeout: 5000 });
    assert.match(page.url(), /\/admin/);
    // A screen from the sheet still opens and the sheet leaves no step.
    await page.click('#na-bottom [data-more]');
    await page.waitForSelector('#na-sheet .na-link');
    await page.click('#na-sheet [data-sheet="close"]');
    await page.waitForSelector('#na-sheet', { state: 'detached' });
    assert.match(page.url(), /\/admin/);
  } finally {
    await ctx.close();
  }
});

test('8: English «Today» on a 360 px phone: every card inside the column', { timeout: 90000 }, async () => {
  const ctx = await phone('en');
  try {
    const page = await ctx.newPage();
    await signIn(page);
    const over = await page.evaluate(() => {
      const col = document.querySelector('#tab-today').getBoundingClientRect();
      return [...document.querySelectorAll('#tab-today > *, #tab-today .na-need')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).filter((r) => r.right > col.right + 0.5 || r.left < col.left - 0.5).length;
    });
    assert.strictEqual(over, 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sideways');
  } finally {
    await ctx.close();
  }
});

test('7 + 9: the warehouse links are links 44 px high; at 1366 the orders table\'s order and customer columns are wide', { timeout: 120000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  try {
    const page = await ctx.newPage();
    await signIn(page);
    const css = await page.evaluate(() => {
      const b = document.createElement('button');
      b.className = 'link small btn-link';
      b.textContent = 'x';
      const box = document.createElement('div');
      box.className = 'whm';
      box.append(b);
      document.body.append(box);
      const s = getComputedStyle(b);
      const out = [s.backgroundColor, s.borderTopWidth, b.getBoundingClientRect().height];
      box.remove();
      return out;
    });
    assert.deepStrictEqual(css.slice(0, 2), ['rgba(0, 0, 0, 0)', '0px']);
    assert.ok(css[2] >= 44, `link ${css[2]}`);
    await goTab(page, 'orders');
    const w = await page.evaluate(() => {
      const d = document.createElement('tbody');
      d.innerHTML = '<tr class="order-row"><td class="oc-order">x</td><td class="oc-customer">y</td><td class="oc-items">z</td><td>1</td><td>s</td></tr>';
      document.querySelector('#tab-orders table.orders').append(d);
      const r = [d.querySelector('.oc-order').getBoundingClientRect().width, d.querySelector('.oc-customer').getBoundingClientRect().width];
      d.remove();
      return r;
    });
    assert.ok(w[0] >= 220 && w[1] >= 200, JSON.stringify(w));
  } finally {
    await ctx.close();
  }
});
