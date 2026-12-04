'use strict';

/**
 * Production's buttons as filters (Management, 30 Nov 2026: "whenever I choose any filter, it goes down to all the work
 * but I don't know which one"; the approved picture): «الكل» first and marked; the button pressed turns dark and stays
 * marked; a line says what is shown with «اعرض الكل ✕»; only its work shows: late jobs and orders only (with the day
 * each was due), ready to ship apart from waiting for an item; a button at 0 is faded and does nothing; the same
 * button again shows everything; the choice stays when the screen draws itself again.
 *
 * Run:  node --test test/e2e/queue-filters.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');
const { sendOut, bringBack, madeOutside } = require('../made-outside');

let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const admin = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json(); });
/** The plain request, for the made-outside steps (sent to a printer, back, checked: no printing in house, #240). */
const raw = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();

async function mugOrder(name) {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

const items = {};
test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  // One not sent yet, one at a printer, one back to check, one finished (its one-item order ready to ship).
  items.waiting = (await mugOrder('Waiting Wael')).items[0].id;
  items.making = (await mugOrder('Making Mona')).items[0].id;
  await sendOut(raw, items.making);
  items.back = (await mugOrder('Back Basma')).items[0].id;
  await bringBack(raw, items.back);
  const done = await mugOrder('Ready Rana');
  items.ready = done.items[0].id;
  items.readyOrder = done.number;
  assert.strictEqual((await madeOutside(raw, items.ready)).status, 200);
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(daysAhead = 0) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  // (Days ahead: every order is past the day it should arrive by.)
  if (daysAhead) await page.clock.setSystemTime(new Date(Date.now() + daysAhead * 864e5));
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await page.click('#na-nav [data-tab="queue"]');
  await page.waitForSelector('#stats [data-q-filter="all"]');
  return { ctx, page };
}
const chips = (page) => page.$$eval('#stats .stat', (els) => els.map((b) => ({ k: b.dataset.qFilter || b.dataset.statGo, on: b.classList.contains('on'), off: b.disabled, text: b.innerText.replace(/\s+/g, ' ').trim() })));
const visible = (page) => page.$$eval('#tab-queue [data-q-part]', (els) => [...new Set(els.filter((e) => !e.hidden).map((e) => e.dataset.qPart))]);
const rows = (page) => page.$$eval('#tab-queue [data-job-row]', (els) => els.filter((e) => e.offsetParent).map((e) => e.dataset.jobRow));
const press = async (page, k) => { await page.click(`#stats [data-q-filter="${k}"]`); await page.waitForFunction((x) => document.querySelector('#tab-queue').dataset.qShowing === x, k); };

test('«الكل» first and marked; a button pressed stays marked and shows only its work; the same one again, everything', { timeout: 120000 }, async () => {
  const { ctx, page } = await open();
  try {
    let c = await chips(page);
    assert.strictEqual(c[0].k, 'all');
    assert.strictEqual(c[0].text, 'الكل');
    assert.deepStrictEqual(c.filter((x) => x.on).map((x) => x.k), ['all']);
    assert.strictEqual(await page.locator('#q-showing').isHidden(), true);
    // Nothing late: faded, and pressing it does nothing. «مستني مراجعتك» still opens Review (↗).
    assert.strictEqual(c.find((x) => x.k === 'late').off, true);
    assert.match(c.find((x) => x.k === 'tab:review').text, /↗/);

    // «مستني يتبعت»: marked; only the job not sent yet; the line says what is shown.
    await press(page, 'print');
    c = await chips(page);
    assert.deepStrictEqual(c.filter((x) => x.on).map((x) => x.k), ['print']);
    assert.deepStrictEqual(await visible(page), ['print']);
    assert.deepStrictEqual(await rows(page), [items.waiting]);
    assert.strictEqual((await page.innerText('#q-showing')).replace(/\s+/g, ' ').trim(), 'بتعرض: الشغل اللي لسه ما اتبعتش بس (شغلانة واحدة) اعرض الكل ✕');
    // «عند المطابع والورش»: only the job at a printer.
    await press(page, 'printing');
    assert.deepStrictEqual(await visible(page), ['printing']);
    assert.deepStrictEqual(await rows(page), [items.making]);
    assert.match(await page.innerText('#q-showing'), /الشغل اللي عند المطابع والورش بس \(شغلانة واحدة\)/);
    // «رجعت ومستنية الفحص»: only the job back from the printer, with «سليمة ✓».
    await press(page, 'back');
    assert.deepStrictEqual(await visible(page), ['back']);
    assert.deepStrictEqual(await rows(page), [items.back]);
    assert.match(await page.innerText('#q-showing'), /الشغل اللي رجع ومستني الفحص بس \(شغلانة واحدة\)/);
    assert.strictEqual(await page.locator(`[data-job-row="${items.back}"] [data-status="printed"]`).count(), 1);
    // «طلبات جاهزة للشحن»: the ready order only.
    await press(page, 'ship');
    assert.deepStrictEqual(await visible(page), ['ship']);
    assert.strictEqual(await page.locator('#to-ship .card').count(), 1);
    assert.match(await page.innerText('#to-ship'), new RegExp(items.readyOrder));
    assert.match(await page.innerText('#q-showing'), /الطلبات الجاهزة للشحن بس \(طلب واحد\)/);
    // A click on plain text anywhere below (an order's card, the line, the heading) keeps the filter (Management, 30 Nov:
    // "when I click on any text below anywhere, it cancels the filter").
    for (const sel of ['#to-ship .card', '#q-showing span', '.gather-head h2']) {
      await page.locator(sel).first().click({ position: { x: 5, y: 5 } });
      assert.strictEqual(await page.$eval('#tab-queue', (e) => e.dataset.qShowing), 'ship', sel);
      assert.deepStrictEqual(await visible(page), ['ship'], sel);
    }
    // The choice stays when the screen draws itself again (every 15 seconds).
    await page.evaluate(() => document.querySelector('[data-tab="queue"]').click());
    await page.waitForTimeout(800);
    assert.deepStrictEqual((await chips(page)).filter((x) => x.on).map((x) => x.k), ['ship']);
    // The same button again: everything; «اعرض الكل» does the same.
    await page.click('#stats [data-q-filter="ship"]');
    await page.waitForFunction(() => document.querySelector('#tab-queue').dataset.qShowing === 'all');
    assert.deepStrictEqual((await visible(page)).sort(), ['back', 'print', 'printing', 'ship']);
    await press(page, 'print');
    await page.click('#q-showing [data-q-filter="all"]');
    await page.waitForFunction(() => document.querySelector('#tab-queue').dataset.qShowing === 'all');
    assert.strictEqual(await page.locator('#q-showing').isHidden(), true);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('«متأخر»: only the late work, each with the day it was due, in a red frame', { timeout: 120000 }, async () => {
  const { ctx, page } = await open(30);
  try {
    const late = (await chips(page)).find((x) => x.k === 'late');
    assert.strictEqual(late.off, false);
    assert.match(late.text, /^٤ متأخر$|^متأخر ٤$|٤/);
    await press(page, 'late');
    assert.deepStrictEqual((await rows(page)).sort(), [items.waiting, items.making, items.back].sort());
    assert.strictEqual(await page.locator('#to-ship .card').count(), 1, 'the late order ready to ship too');
    // (#251: the tag stays «متأخر»; the day it was due is the red line under the name.)
    assert.strictEqual((await page.innerText(`[data-job-row="${items.waiting}"] .late-pill`)).trim(), 'متأخر');
    assert.match(await page.innerText(`[data-job-row="${items.waiting}"] .jl-late`), /^متأخر: كان لازم يوصل /);
    const border = await page.$eval(`[data-job-row="${items.waiting}"]`, (e) => getComputedStyle(e).borderTopColor);
    assert.strictEqual(border, 'rgb(201, 42, 42)');
    assert.match(await page.innerText('#q-showing'), /الشغل المتأخر بس \(٤ شغلانات\)/);
    // Back to everything: the same «متأخر» tag, the red line still says the day.
    await page.click('#q-showing [data-q-filter="all"]');
    await page.waitForFunction(() => document.querySelector('#tab-queue').dataset.qShowing === 'all');
    assert.strictEqual((await page.innerText(`[data-job-row="${items.waiting}"] .late-pill`)).trim(), 'متأخر');
    const all = await page.innerText('#tab-queue');
    assert.ok(!/[0-9٠-٩]\s*·|·\s*[0-9٠-٩]/.test(all), 'no «·» next to a digit');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
