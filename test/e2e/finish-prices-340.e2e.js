'use strict';

/**
 * #340 F3 (the dashboard's build file, part d; Management's answer 33): Finance types a maker's finish prices from its quote, in
 * «أسعار التشطيبات» under its price list: a price for the whole pack per finish and foil colour («أي لون» or one colour; none for
 * the two glosses), the extra days only when the quote adds some; the same line twice is refused. Switched off: no card.
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const FORM = 'dialog.fin-dlg[open]';
const box = (name) => `${FORM} [name="${name}"]`;

async function run({ finishes, width, lang }) {
  const srv = await startServer({ finishes });
  const browser = await loadPlaywright().chromium.launch();
  try {
    const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const token = (await (await json('/api/admin/login', 'POST', { password: 'secret' })).json()).token;
    const house = await (await json('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' }, { Authorization: `Bearer ${token}` })).json();
    const phone = width < 1000;
    const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#dash:not([hidden])');
    await goTab(page, 'parties');
    await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
    await page.click(`#tab-parties [data-fin-party="h-${house.id}"] .fin-name`);
    await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="h-${house.id}"]`);
    await page.click('#tab-parties [data-fin-fold="prices"] > summary');
    await page.waitForSelector('#tab-parties [data-fin-prices]');
    return { srv, browser, page, errors, house, token, json };
  } catch (e) { await browser.close(); await srv.close(); throw e; }
}

test('#340 F3 finish prices, switched on (Arabic, phone 360): add, the colour only for foil, the same line refused, the line in its group', { timeout: 240000 }, async () => {
  const env = await run({ finishes: true, width: 360, lang: 'ar' });
  const { page, errors } = env;
  try {
    await page.waitForSelector('#tab-parties [data-fin-finish-prices] [data-fin-nofprices]');
    // Hot foil gold for 1,000 letterheads, 800, two days.
    await page.click('#tab-parties [data-fin="fprice-new"]');
    await page.waitForSelector(box('pack'));
    const packs = await page.$$eval(`${box('pack')} option`, (os) => os.map((o) => o.value).filter(Boolean));
    assert.ok(packs.includes('letterhead|1000') && packs.every((v) => !/\|(100|250|500)$/.test(v)), packs.join(' '));
    await page.selectOption(box('pack'), 'letterhead|1000');
    await page.selectOption(box('kind'), 'spotuv');
    await page.waitForTimeout(200);
    assert.strictEqual(await page.locator(box('colour')).isVisible(), false, 'no colour for a gloss');
    await page.selectOption(box('kind'), 'hotfoil');
    await page.waitForTimeout(200);
    assert.strictEqual(await page.locator(box('colour')).isVisible(), true);
    const colours = await page.$$eval(`${box('colour')} option`, (os) => os.map((o) => o.value));
    assert.deepStrictEqual(colours, ['', 'gold', 'silver', 'rosegold', 'holo', 'glitter', 'white']);
    await page.selectOption(box('colour'), 'gold');
    await page.fill(box('amount'), '800');
    await page.fill(box('days'), '2');
    await page.click(`${FORM} [data-ok]`);
    await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
    await page.waitForSelector('#tab-parties [data-fin-fprice="letterhead|1000|hotfoil|gold"]');
    const row = (await page.innerText('#tab-parties [data-fin-fprice="letterhead|1000|hotfoil|gold"]')).replace(/\s+/g, ' ');
    assert.match(row, /بصمة فويل/);
    assert.match(row, /ذهبي/);
    assert.match(row, /٨٠٠/);
    assert.match(row, /٢/);
    // The same line again: refused in the form.
    await page.click('#tab-parties [data-fin="fprice-new"]');
    await page.waitForSelector(box('pack'));
    await page.selectOption(box('pack'), 'letterhead|1000');
    await page.selectOption(box('kind'), 'hotfoil');
    await page.waitForTimeout(200);
    await page.selectOption(box('colour'), 'gold');
    await page.fill(box('amount'), '900');
    await page.click(`${FORM} [data-ok]`);
    await page.waitForFunction(() => /ليها سعر للتشطيب ده بالكمية دي خلاص/.test(document.querySelector('dialog.fin-dlg[open]').innerText));
    // Saved on the server as typed.
    const r = await (await env.json(`/api/admin/houses/${env.house.id}/finish-prices`, 'GET', undefined, { Authorization: `Bearer ${env.token}` })).json();
    assert.deepStrictEqual(r.prices, [{ productId: 'letterhead', sizeId: '1000', kind: 'hotfoil', colour: 'gold', amount: 800, days: 2 }]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nothing scrolls sideways');
    assert.deepStrictEqual(errors, []);
  } finally { await env.browser.close(); await env.srv.close(); }
});

test('#340 F3 finish prices, switched off (English 1366): no card', { timeout: 180000 }, async () => {
  const env = await run({ finishes: false, width: 1366, lang: 'en' });
  try {
    assert.strictEqual(await env.page.locator('#tab-parties [data-fin-finish-prices]').count(), 0);
    assert.deepStrictEqual(env.errors, []);
  } finally { await env.browser.close(); await env.srv.close(); }
});
