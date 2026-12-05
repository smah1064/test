'use strict';

// #123 (approved by the owner), the send form and Production:
//  - 1.1 the customer's day under the agreed day, and a warning when the agreed day is after it;
//  - 2.2 a typed past day is refused in the page; 2.1 once sent, «اتبعتت ✓» and «ابعت تاني» (asked first), no second
//    send by a second press; 2.3 a printer with email only and email not set up: add its WhatsApp number;
//  - 4.1 / #114 «متأخر» includes a job late at the printer;
//  - 3.2 / #118 the plan offers the mug's own kind of methods, and no «قسّم الكمية» for one piece.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer, pickHouse, goTab } = require('./helpers');

let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const plus = (ymd, d) => new Date(Date.parse(`${ymd}T12:00:00Z`) + d * 864e5).toISOString().slice(0, 10);

async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(2590, 1049) : await png(60, 52) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name: 'منى علي', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await page.click('#na-nav [data-tab="queue"]');
  return { ctx, page };
}

test('the send form: the customer\'s day, a past day refused, sent once, «ابعت تاني» asked; email only: add WhatsApp', { timeout: 180000 }, async () => {
  const nour = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
  await asOwner('/api/admin/houses', 'POST', { name: 'Delta Sublimation', email: 'jobs@delta.example', prefer: 'email' });
  const order = await mugOrder();
  const item = order.items[0].id;
  const custDay = order.delivery.by.slice(0, 10);
  const { ctx, page } = await open();
  try {
    await page.waitForSelector(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.click(`[data-job-row="${item}"] [data-send-toggle]`);
    await pickHouse(page, item, nour.id);
    assert.match(await page.innerText('#na-panel [data-send-custday]'), /العميل لازم يستلم/);
    const setDay = async (v) => { await page.fill(`#na-panel [data-send-due="${item}"]`, v); await page.locator(`#na-panel [data-send-due="${item}"]`).dispatchEvent('change'); };
    // After the customer's day: warned (sending stays possible).
    await setDay(plus(custDay, 2));
    await page.waitForSelector('#na-panel [data-send-too-late]');
    assert.match(await page.innerText('#na-panel [data-send-too-late]'), /المعاد ده بعد ما لازم الطلب يوصل للعميل/);
    // A past day: refused, the button waits.
    await setDay(day(-1));
    await page.waitForFunction(() => /المعاد لازم يكون النهارده أو بعده/.test((document.querySelector('#na-panel [data-send-due-hint]') || {}).textContent || ''));
    assert.ok(await page.locator(`#na-panel [data-send-go="${item}"]`).isDisabled());
    // Today: sent; then «اتبعتت ✓», no second send by a second press.
    await setDay(day(0));
    await page.click(`#na-panel [data-send-go="${item}"]`);
    await page.waitForSelector('#na-panel [data-send-done]');
    assert.strictEqual(await page.locator(`#na-panel [data-send-go="${item}"]`).count(), 0);
    // «ابعت تاني»: asked in the page, then the form can send again.
    await page.click(`#na-panel [data-send-again="${item}"]`);
    await page.waitForSelector('dialog.ask-form[open]');
    await page.click('dialog.ask-form[open] [type=submit]');
    await page.waitForSelector(`#na-panel [data-send-go="${item}"]`);
    // Email only, email not set up: the way out is the place's WhatsApp number.
    const delta = (await asOwner('/api/admin/houses')).houses.find((h) => h.name === 'Delta Sublimation');
    await pickHouse(page, item, delta.id);
    await page.waitForSelector('#na-panel [data-send-noway]');
    assert.match(await page.innerText('#na-panel [data-send-noway]'), /ضيف رقم الواتساب بتاعها/);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('«متأخر» includes a job late at the printer; the plan offers the mug\'s methods and no split for one piece', { timeout: 180000 }, async () => {
  const house = (await asOwner('/api/admin/houses')).houses[0];
  const order = await mugOrder();
  const item = order.items[0].id;
  await asOwner(`/api/admin/items/${item}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'], due: day(0) });
  await asOwner(`/api/admin/items/${item}/house-plan`, 'POST', { due: day(-2) });
  const other = (await mugOrder()).items[0].id;
  const { ctx, page } = await open();
  try {
    await page.waitForSelector('#stats [data-q-filter="late"]');
    await page.click('#stats [data-q-filter="late"]');
    await page.waitForFunction(() => document.querySelector('#tab-queue').dataset.qShowing === 'late');
    const rows = await page.$$eval('#tab-queue [data-job-row]', (els) => els.filter((e) => e.offsetParent).map((e) => e.dataset.jobRow));
    assert.ok(rows.includes(item), 'late at the printer: in «متأخر»');
    assert.ok(!rows.includes(other), 'not late: not there');
    // The plan of a one-piece mug: steps yes, no split; the methods are the mug's kind.
    await page.click('#q-showing [data-q-filter="all"]');
    await page.click(`[data-job-row="${other}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel .plan-card');
    assert.strictEqual(await page.locator('#na-panel [data-plan-mode="split"]').count(), 0);
    await page.click('#na-panel [data-plan-mode="step"]');
    await page.waitForSelector('dialog.plan-dlg[open]');
    const methods = await page.$$eval('dialog.plan-dlg [data-pe-proc="0"] option', (els) => els.map((o) => o.value));
    assert.deepStrictEqual(methods.sort(), ['sublimation', 'uv']);
    assert.strictEqual(await page.locator('dialog.plan-dlg [data-pe-addpart]').count(), 0);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

// QA #279 point 3: the job card stays where the person is in the send form. Opening the form, choosing the printer,
// the day and a file each drew the card again from its top (one send needed thousands of pixels of scrolling).
test('the send form keeps its place: the card doesn\'t jump back to its top on opening or on each choice (360 px)', { timeout: 180000 }, async () => {
  const nour = (await asOwner('/api/admin/houses')).houses.find((h) => h.name === 'مطبعة النور') || await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
  const order = await mugOrder();
  const item = order.items[0].id;
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await goTab(page, 'queue');
    await page.waitForSelector(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.click(`[data-job-row="${item}"] [data-send-toggle]`);
    await page.waitForSelector(`#na-panel [data-send-panel="${item}"] [data-send-card]`);
    const top = () => page.evaluate(() => (document.querySelector('#na-panel .na-panel-body') || {}).scrollTop || 0);
    // Scrolled down to the printers, then a choice: the card stays there.
    const at = async (sel) => page.evaluate((s) => { const b = document.querySelector('#na-panel .na-panel-body'); const el = document.querySelector(s); b.scrollTop += el.getBoundingClientRect().top - b.getBoundingClientRect().top - 40; return b.scrollTop; }, sel);
    await page.waitForTimeout(400); // (the blanks block's own redraw, after the form opens)
    const before = await at(`#na-panel [data-send-panel="${item}"] [data-send-card="${nour.id}"]`);
    assert.ok(before > 100, `the printers are lower down in the card at 360 px: ${before}`);
    await pickHouse(page, item, nour.id);
    await page.waitForTimeout(400);
    assert.ok(Math.abs((await top()) - before) < 60, `after choosing the printer: ${await top()} (was ${before})`);
    // The day: the same.
    const dueSel = `#na-panel [data-send-due="${item}"]`;
    const d0 = await at(dueSel);
    await page.fill(dueSel, day(1));
    await page.locator(dueSel).dispatchEvent('change');
    await page.waitForTimeout(400);
    assert.ok(Math.abs((await top()) - d0) < 60, `after choosing the day: ${await top()} (was ${d0})`);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
