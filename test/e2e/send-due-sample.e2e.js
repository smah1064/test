'use strict';

/**
 * «عند الموردين», the send form (Management's answers, 30 Nov 2026): a job still to be made goes to a printing house
 * with the day agreed with it, typed each time (never filled in by itself: the send button waits for it), and
 * «محتاج عينة» when a photo of its first piece is wanted before the rest. The job's card then shows the agreed day,
 * «مستنية العينة», and a link to «عند الموردين»; the menu has the screen.
 *
 * Run:  node --test test/e2e/send-due-sample.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, pickHouse } = require('./helpers');

let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

async function mugItem() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) {
    const body = f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52);
    await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return (await o.json()).items[0].id;
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('the send form asks for the agreed day and offers «محتاج عينة»; the job card then shows them', { timeout: 180000 }, async () => {
  const house = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
  const item = await mugItem();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // (The WhatsApp window the form opens: closed at once.)
  ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    // The menu has the new screen, under Production.
    assert.strictEqual((await page.locator('#na-nav [data-tab="housejobs"]').innerText()).trim(), 'عند المطابع والورش');
    await page.click('[data-tab="queue"]');
    await page.waitForSelector(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.click(`[data-job-row="${item}"] [data-send-toggle]`);
    // (None picked by itself, #143: the team picks.)
    await page.waitForSelector(`#na-panel [data-send-card="${house.id}"]`);
    assert.strictEqual(await page.locator(`#na-panel [data-send-house="${item}"]:checked`).count(), 0);
    await pickHouse(page, item, house.id);
    // No day yet: the button waits, and says why.
    const go = page.locator(`#na-panel [data-send-go="${item}"]`);
    assert.ok(await go.isDisabled());
    assert.match(await page.innerText('#na-panel [data-send-due-hint]'), /اختار اليوم اللي المطبعة أو الورشة اتفقت/);
    assert.strictEqual(await page.locator(`#na-panel [data-send-due="${item}"]`).inputValue(), '', 'never filled in by itself');
    assert.match(await page.innerText('#na-panel .send-sample'), /محتاج عينة/);
    assert.strictEqual(await page.locator(`#na-panel [data-send-sample="${item}"]`).isChecked(), false);
    const due = day(3);
    await page.fill(`#na-panel [data-send-due="${item}"]`, due);
    await page.locator(`#na-panel [data-send-due="${item}"]`).dispatchEvent('change');
    await page.check(`#na-panel [data-send-sample="${item}"]`);
    await page.waitForFunction((id) => { const b = document.querySelector(`#na-panel [data-send-go="${id}"]`); return b && !b.disabled; }, item);
    assert.strictEqual(await page.locator('#na-panel [data-send-due-hint]').count(), 0);
    await page.click(`#na-panel [data-send-go="${item}"]`);
    await page.waitForFunction(() => /واتساب/.test((document.querySelector('#na-panel .send-msg') || {}).innerText || ''));
    const job = (await asOwner('/api/admin/house-jobs')).jobs.find((j) => j.itemId === item);
    assert.deepStrictEqual([job.house.due, job.house.needsSample, job.house.step], [due, true, 'sent']);

    // The row says the sample is awaited, and the printer's name opens the screen (#251: the agreed day is in the
    // card, and on the row only once it is late).
    await page.click('#na-panel [data-panel-close]');
    const line = page.locator(`[data-job-row="${item}"] .jl-where`).first();
    await line.waitFor();
    const text = await line.innerText();
    assert.match(text, /مستنية العينة/);
    assert.ok(!/·\s*[٠-٩0-9]|[٠-٩0-9]\s*·/.test(text), text);
    await line.locator('[data-go-tab="housejobs"]').click();
    await page.waitForSelector('#tab-housejobs:not([hidden])', { state: 'attached' });
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
