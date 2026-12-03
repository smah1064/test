'use strict';

// «المخزن» core in the browser against a real server (public/js/admin-warehouse.js; picture wh-1): the menu item
// replaces «الخامات والمخزون» (W-19) and opens «الرئيسية» with the numbers, the to-dos, what runs low and the
// latest notes; the storekeeper (the «المخزن» role) sees quantities but no money, Finance sees the stock value too;
// the older materials screen stays one link away for the recipes; the scan sheet finds a line by a name typed; on a
// phone nothing goes sideways; both languages; no page errors. WH_SHOTS=<dir> saves the pictures (ar/en 1366, ar/en 360).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
// (From the top, so the sticky bars stay where they are; without the toasts: the docs' pictures.)
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true, style: '#toast-root{display:none!important}' }); } };

let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('mahmoud', ['warehouse']);
  await addMember('mona', ['finance']);
  const sup = (await asOwner('/api/admin/parties', 'POST', { name: 'Nile Supplies Co.' })).id;
  const carton = (await asOwner('/api/admin/warehouse/items', 'POST', { name: 'Small carton 20x20', unit: 'piece', kind: 'packaging', lowAt: 50, suppliers: [{ partyId: sup, price: 4 }] })).item;
  await asOwner('/api/admin/warehouse/items', 'POST', { name: 'Blank mug', unit: 'piece', kind: 'blank', productId: 'mug', lowAt: 5 });
  await asOwner('/api/admin/warehouse/opening', 'POST', { lines: carton.lines.map((l) => ({ materialId: carton.id, variantId: l.id, counted: 35, unitCost: 4 })) });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const home = async (page) => {
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
};

test('Management: «المخزن» in the menu instead of «الخامات والمخزون»; the home\'s numbers, to-dos, low list and latest notes', async () => {
  const { ctx, page } = await open();
  assert.strictEqual(await page.locator('#na-nav [data-tab="warehouse"]:visible').count(), 1);
  assert.strictEqual(await page.locator('#na-nav [data-tab="materials"]:visible').count(), 0, 'W-19: the older item is hidden');
  await home(page);
  assert.strictEqual((await page.textContent('#dash-title')).trim(), 'المخزن');
  const nums = await page.textContent('#wh-root .wnums');
  assert.match(nums, /٢ صنف/);
  assert.match(nums, /قيمة المخزون/);
  assert.match(nums, /١٤٠/, '35 × 4 = 140');
  // The mug was never counted: the to-do «اجردهم».
  assert.match(await page.textContent('#wh-root'), /صنف واحد لسه متجردش أول مرة/);
  // Running low: the carton (35 ≤ 50) and the mug's lines (0 ≤ 5); a «·» never sits by an Arabic number.
  const low = await page.textContent('#wh-root .wrows [data-wh-item]');
  assert.match(low, /Small carton/);
  assert.doesNotMatch(await page.textContent('#wh-root'), /[٠-٩] ·|· [٠-٩]/);
  // The latest notes: the first count.
  assert.match(await page.textContent('#wh-root table.wt'), /CNT-0001/);
  await shot(page, 'home-ar-1366');
  // The older screen, for the recipes.
  await page.click('#wh-root [data-wh-old]');
  await page.waitForSelector('#tab-materials:not([hidden])');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .wnums');
  // English.
  await page.click('#lang-toggle').catch(() => {});
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the storekeeper sees quantities but no money; Finance sees the stock value', async () => {
  {
    const { ctx, page } = await open({ who: 'mahmoud' });
    await home(page);
    const nums = await page.textContent('#wh-root .wnums');
    assert.match(nums, /قرب يخلص/);
    assert.doesNotMatch(nums, /قيمة المخزون/);
    assert.doesNotMatch(await page.textContent('#wh-root'), /ج\.م/);
    assert.strictEqual(await page.locator('#wh-root [data-wh-old]').count(), 0, 'no «stock» tick: no older screen');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ who: 'mona', lang: 'en' });
    await home(page);
    await shot(page, 'home-en-1366');
    const nums = await page.textContent('#wh-root .wnums');
    assert.match(nums, /Stock value/);
    assert.match(nums, /140/);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('the scan sheet finds a line by a name typed, and closes with nothing picked', async () => {
  const { ctx, page } = await open();
  await home(page);
  const picked = page.evaluate(() => window.AdminWarehouse.kit().scan());
  await page.waitForSelector('dialog.wh-scan[open] #wh-scan-q');
  await page.fill('dialog.wh-scan #wh-scan-q', 'carton');
  await page.waitForSelector('dialog.wh-scan [data-wh-pick]');
  await page.click('dialog.wh-scan [data-wh-pick]');
  const r = await picked;
  assert.match(r.name, /Small carton/);
  const none = page.evaluate(() => window.AdminWarehouse.kit().scan());
  await page.waitForSelector('dialog.wh-scan[open]');
  await page.click('dialog.wh-scan [data-wh-scan-close]');
  assert.strictEqual(await none, null);
  assert.strictEqual(await page.locator('dialog.wh-scan').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('on a phone, both languages: nothing goes sideways, the parts row and the cards fit', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await home(page);
    await shot(page, `home-${lang}-360`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${lang}: ${wide}px sideways`);
    const over = await page.$$eval('#wh-root .wcard, #wh-root .wnum', (els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 || e.getBoundingClientRect().left < -1).length);
    assert.strictEqual(over, 0, `${lang}: a card past the edge`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
