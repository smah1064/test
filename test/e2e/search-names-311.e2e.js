'use strict';

// Two search faults found by QA on 5 Dec 2026 (live 2ad8f8a):
// - #282 F26 re-test: on a phone, an order's answer in the dashboard's top search stays inside its box with a long
//   customer name: the number and the stage on the first line, the name cut with «…», the whole mobile number.
// - #311: «المنتجات»'s search reads Arabic digits as Latin ones: «كانز ١٦» (as the dashboard shows the name) finds the
//   product stored «كانز 16», and picking it in the top search opens it there.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const art = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer();

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  browser = await loadPlaywright().chromium.launch();
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.endsWith('-print.png') ? await art(2590, 1049) : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const o = await post('/api/orders', { customer: { name: 'Mohamed Abdelrahman El-Sayed Ibrahim Abou El-Enein Hassanein', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total });
  assert.strictEqual(o.status, 201, await o.clone().text());
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(lang, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, ...(width < 1000 ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return page;
}

test('F26: a long name on a phone: the answer inside the box, the stage seen, the mobile whole', async () => {
  for (const lang of ['ar', 'en']) {
    const page = await open(lang, 360);
    await page.fill('.na-search input', '0105555');
    await page.waitForSelector('.na-res .na-res-no');
    const m = await page.$eval('.na-res:has(.na-res-no)', (el) => {
      const box = el.closest('.na-results').getBoundingClientRect();
      const inside = (r) => r.left >= box.left - 1 && r.right <= box.right + 1;
      const ph = el.querySelector('small[dir=ltr]');
      return { answer: inside(el.getBoundingClientRect()), stage: inside(el.querySelector('.pill').getBoundingClientRect()), phone: ph.scrollWidth <= ph.clientWidth + 1 && inside(ph.getBoundingClientRect()), sideways: el.closest('.na-results').scrollWidth - el.closest('.na-results').clientWidth };
    });
    assert.deepStrictEqual(m, { answer: true, stage: true, phone: true, sideways: 0 }, lang);
    assert.deepStrictEqual(page.errors, []);
    await page.context().close();
  }
});

test('#311: «كانز ١٦» finds «كانز 16» in «المنتجات», and the top search opens it there', async () => {
  const page = await open('ar', 1366);
  await page.fill('.na-search input', 'كانز');
  await page.waitForSelector('.na-res[data-pick]');
  const pick = page.locator('.na-res', { hasText: '١٦' }).first();
  await pick.click();
  await page.waitForSelector('#tab-products:not([hidden])');
  await page.waitForFunction(() => document.querySelectorAll('#tab-products article.pm-row').length > 0, null, { timeout: 15000 });
  const shown = await page.$$eval('#tab-products article.pm-row', (rs) => rs.filter((r) => r.offsetParent !== null).map((r) => r.textContent.replace(/\s+/g, ' ')));
  assert.ok(shown.length >= 1 && shown.every((x) => /كانز/.test(x)), JSON.stringify(shown.slice(0, 3)));
  assert.ok(shown.some((x) => /١٦|16/.test(x)), 'the 16 oz glass');
  assert.deepStrictEqual(page.errors, []);
  await page.context().close();
});
