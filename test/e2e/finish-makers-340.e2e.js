'use strict';

/**
 * #340 F3 (file 1, part b point 4; Management's answer 34): «بتعمل إيه للمنتج ده» on letterheads and folders takes four more ticks
 * under a small «تشطيبات» label (flat gloss, 3D raised gloss, raised foil, hot foil: per finish, never per foil colour); the
 * chip of a maker shows them like the other work. Switched off: no finish ticks.
 */
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

async function run(finishes, width) {
  const srv = await startServer({ finishes });
  const browser = await loadPlaywright().chromium.launch();
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const token = (await (await json('/api/admin/login', 'POST', { password: 'secret' })).json()).token;
  const auth = { Authorization: `Bearer ${token}` };
  const house = await (await json('/api/admin/houses', 'POST', { name: 'ورشة البصمة', whatsapp: '01112223355' }, auth)).json();
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#dash:not([hidden])');
  await goTab(page, 'houses');
  await page.waitForSelector('#house-map [data-pr-q]');
  await page.fill('#house-map [data-pr-q]', 'letterhead');
  await page.waitForSelector('#house-map [data-pr-add="letterhead"]');
  await page.click('#house-map [data-pr-add="letterhead"]');
  await page.waitForSelector('#house-map [data-pr-form]');
  await page.selectOption('#house-map [data-pr-house]', house.id);
  return { srv, browser, page, errors, house, json, auth };
}

test('#340 F3 b4 makers per product, switched on (Arabic, phone 360): the four finish ticks under «تشطيبات», saved per finish', { timeout: 180000 }, async () => {
  const { srv, browser, page, errors, house, json, auth } = await run(true, 360);
  try {
    assert.strictEqual((await page.innerText('#house-map [data-pr-fin-lbl]')).trim(), 'تشطيبات');
    const fin = await page.$$eval('#house-map [data-pr-fin-kinds] label', (ls) => ls.map((l) => l.textContent.trim()));
    assert.deepStrictEqual(fin, ['لمعة مسطّحة', 'لمعة بارزة 3D', 'فويل بارز', 'بصمة فويل']);
    const first = await page.$$eval('#house-map [data-pr-form] .pr-kinds:not([data-pr-fin-kinds]) [data-pr-kind]', (xs) => xs.map((x) => x.value));
    assert.deepStrictEqual(first, ['paper'], 'the printing stays in the first row');
    for (const k of ['paper', 'hotfoil']) await page.check(`#house-map [data-pr-kind][value="${k}"]`);
    const box = await page.locator('#house-map [data-pr-fin-kinds] label').first().boundingBox();
    assert.ok(box.height >= 44, `a tick chip is 44px high on a phone (${box.height})`);
    await page.click('#house-map [data-pr-save]');
    await page.waitForSelector(`#house-map [data-pr-chip="letterhead|${house.id}"]`);
    assert.match(await page.innerText(`#house-map [data-pr-chip="letterhead|${house.id}"]`), /بصمة فويل/);
    const saved = await (await json('/api/admin/houses', 'GET', undefined, auth)).json();
    assert.deepStrictEqual(saved.printers.letterhead, [{ houseId: house.id, kinds: ['paper', 'hotfoil'] }]);
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); await srv.close(); }
});

test('#340 F3 b4 makers per product, switched off (Arabic, computer): no finish ticks', { timeout: 180000 }, async () => {
  const { srv, browser, page, errors } = await run(false, 1366);
  try {
    assert.strictEqual(await page.locator('#house-map [data-pr-fin-lbl]').count(), 0);
    assert.strictEqual(await page.locator('#house-map [data-pr-kind][value="spotuv"]').count(), 0);
    assert.deepStrictEqual(errors, []);
  } finally { await browser.close(); await srv.close(); }
});
