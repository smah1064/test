'use strict';

/**
 * The work plan on the job card (Management's approved picture and answers, 30 Nov 2026): «قسّم الكمية» splits the
 * quantity into parts (any numbers), «ضيف مرحلة» adds a step; the grid shows each part of each step as a box; a box
 * sends its own job (its files, its pieces, the agreed day); a later step waits for the one before; back boxes are
 * checked «سليمة ✓» or «فيها مشكلة»; «خلصت ✓» once every box is checked.
 *
 * Run:  node --test test/e2e/plan-card.e2e.js      (pictures: PLAN_SHOTS=<folder>)
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, pickHouse } = require('./helpers');

/** #337 Part B: «فيها مشكلة» asks which pieces when there are several: all of them, as the dialog did before. */
async function pickAll(page) {
  for (;;) {
    const b = page.locator('dialog.ask-form[open] [data-ap-more]:not([disabled])');
    if (!(await b.count())) break;
    await b.first().click();
  }
}

const SHOTS = process.env.PLAN_SHOTS || '';
let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const admin = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

async function shirtOrder() {
  const side = { editor: { objects: [{ type: 'i-text', text: 'hi' }] } };
  const r = await (await post('/api/designs', { productId: 'tshirt', color: 'black', size: 'M', quantities: [{ color: 'black', size: 'M', qty: 2 }, { color: 'black', size: 'L', qty: 3 }], sides: { front: side, back: side } })).json();
  for (const f of r.files) await fetch(`${srv.base}/api/designs/${r.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : f.includes('print') ? await png(3600, 4800) : await png(60, 72) });
  await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } });
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = (await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json()).proofHash;
  const o = await post('/api/orders', { customer: { name: 'شركة النيل', phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return (await o.json()).items[0].id;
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

test('split the quantity, add a step, send a box, check it, the next step opens, finished at the end', { timeout: 240000 }, async () => {
  const nour = await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
  const amal = await admin('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355', prefer: 'whatsapp' });
  const item = await shirtOrder();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  // (The WhatsApp windows the form opens: closed at once.)
  ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
  // (The screen loaded again, as its 15-second refresh does, with the job's card left open.)
  const reload = async () => { await page.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await page.waitForTimeout(700); await page.waitForSelector(`[data-job-row="${item}"]`); };
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await reload();
    await page.click(`[data-job-row="${item}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel .plan-card');
    assert.match(await page.innerText('#na-panel .plan-card'), /هتتبعت كاملة لمطبعة أو ورشة واحدة/);

    // «قسّم الكمية»: two parts, split evenly; then the numbers typed: part أ = 2 M + 1 L, part ب = 2 L.
    await page.click('#na-panel [data-plan-mode="split"]');
    await page.waitForSelector('dialog.plan-dlg[open]');
    assert.strictEqual(await page.locator('dialog.plan-dlg [data-pe-qty]').count(), 4);
    // #121 (QA, 1 Dec): each part's box sits under its own heading, narrow; on a 360 px phone too (scrolled to it).
    const lined = () => page.evaluate(() => {
      const heads = [...document.querySelectorAll('dialog.plan-dlg .plan-ed-row.head > *')];
      return [0, 1].map((j) => {
        const box = document.querySelector(`dialog.plan-dlg [data-pe-qty="${j}:0"]`);
        box.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const h = heads[j + 2].getBoundingClientRect();
        const b = box.getBoundingClientRect();
        return { head: [Math.round(h.left), Math.round(h.right)], box: [Math.round(b.left), Math.round(b.right)], under: b.left >= h.left - 1 && b.right <= h.right + 1, w: Math.round(b.width) };
      });
    });
    for (const c of await lined()) { assert.ok(c.under, JSON.stringify(c)); assert.ok(c.w <= 90, JSON.stringify(c)); }
    await page.setViewportSize({ width: 360, height: 780 });
    for (const c of await lined()) assert.ok(c.under, `phone: ${JSON.stringify(c)}`);
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.fill('dialog.plan-dlg [data-pe-qty="0:1"]', '٣');
    assert.strictEqual(await page.innerText('dialog.plan-dlg [data-pe-sum="1"]'), '٤');
    await page.click('dialog.plan-dlg [data-pe-save]');
    assert.match(await page.innerText('dialog.plan-dlg [data-pe-msg]'), /كل سطر لازم مجموعه يساوي كميته/);
    await page.fill('dialog.plan-dlg [data-pe-qty="0:0"]', '2');
    await page.fill('dialog.plan-dlg [data-pe-qty="1:0"]', '0');
    await page.fill('dialog.plan-dlg [data-pe-qty="0:1"]', '1');
    await page.fill('dialog.plan-dlg [data-pe-qty="1:1"]', '2');
    // A second step: embroidery on the front; the first on the back only.
    await page.click('dialog.plan-dlg [data-pe-addstep]');
    await page.selectOption('dialog.plan-dlg [data-pe-proc="0"]', 'dtf');
    await page.uncheck('dialog.plan-dlg [data-pe-side="0"][value="front"]').catch(() => {});
    await page.check('dialog.plan-dlg [data-pe-side="0"][value="back"]');
    await page.selectOption('dialog.plan-dlg [data-pe-proc="1"]', 'embroidery');
    await shot('plan-editor');
    await page.click('dialog.plan-dlg [data-pe-save]');
    await page.waitForSelector('dialog.plan-dlg', { state: 'detached' });
    await page.waitForSelector('#na-panel .plan-grid');
    const cells = () => page.$$eval('#na-panel .plan-cell', (els) => els.map((e) => [e.dataset.planJob, e.className.replace('plan-cell', '').trim()]));
    assert.deepStrictEqual(await cells(), [['s1:A', 'next'], ['s1:B', 'next'], ['s2:A', 'wait'], ['s2:B', 'wait']]);
    assert.match(await page.innerText('#na-panel .plan-grid'), /دفعة أ: ٣ قطع/);
    assert.match(await page.innerText('#na-panel .plan-grid'), /المرحلة ٢: تطريز/);
    assert.match(await page.innerText(`[data-job-row="${item}"]`), /خطة: مرحلتين، دفعتين\. اتفحص ٠ من ٤/);
    await shot('plan-grid');

    // Send box s1:A: its form under the grid, named; the day first.
    await page.click('#na-panel [data-plan-job="s1:A"] [data-send-toggle]');
    await page.waitForSelector('#na-panel .plan-send .send-panel');
    assert.match(await page.innerText('#na-panel .plan-send h4'), /إرسال المرحلة ١، دفعة أ/);
    const key = `${item}~s1:A`;
    await pickHouse(page, key, nour.id);
    await page.fill(`#na-panel [data-send-due="${key}"]`, day(3));
    await page.locator(`#na-panel [data-send-due="${key}"]`).dispatchEvent('change');
    await page.click(`#na-panel [data-send-go="${key}"]`);
    await page.waitForFunction(() => /واتساب/.test((document.querySelector('#na-panel .plan-send .send-msg') || {}).innerText || ''));
    let job = (await admin('/api/admin/house-jobs')).jobs.find((j) => j.jobId === 's1:A');
    assert.deepStrictEqual([job.house.houseId, job.pieces, job.stage.n], [nour.id, 3, 1]);

    // Back (from «عند المطابع والورش»), then checked here: the next step of part أ opens.
    await admin(`/api/admin/items/${item}/house-back?job=s1:A`, 'POST', {});
    await reload();
    await page.waitForSelector('#na-panel [data-plan-job="s1:A"] [data-plan-ok]');
    await page.click('#na-panel [data-plan-job="s1:A"] [data-plan-ok]');
    await page.waitForFunction(() => document.querySelector('#na-panel [data-plan-job="s2:A"]').classList.contains('next'));
    assert.deepStrictEqual(await cells(), [['s1:A', 'done'], ['s1:B', 'next'], ['s2:A', 'next'], ['s2:B', 'wait']]);

    // The rest done through the server, then «خلصت ✓».
    const sendJob = (jobId, houseId) => admin(`/api/admin/items/${item}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], due: day(3), jobId });
    for (const [j, h] of [['s1:B', nour.id], ['s2:A', amal.id]]) { await sendJob(j, h); await admin(`/api/admin/items/${item}/house-back?job=${j}`, 'POST', {}); await admin(`/api/admin/items/${item}/jobs/${j}/check`, 'POST', { ok: true }); }
    await sendJob('s2:B', amal.id);
    await admin(`/api/admin/items/${item}/house-back?job=s2:B`, 'POST', {});
    await reload();
    // «فيها مشكلة»: asked why in the page; the box goes back to be sent.
    await page.click('#na-panel [data-plan-job="s2:B"] [data-plan-redo]');
    await page.waitForSelector('dialog.ask-form[open]');
    await page.fill('dialog.ask-form[open] input', 'الخيط مش اللون الصح');
    await pickAll(page);
    await page.click('dialog.ask-form[open] [data-cc-ask="ok"], dialog.ask-form[open] [type=submit]');
    await page.waitForFunction(() => document.querySelector('#na-panel [data-plan-job="s2:B"]').classList.contains('next'));
    assert.match(await page.innerText('#na-panel [data-plan-job="s2:B"]'), /هتتعمل تاني: الخيط مش اللون الصح/);
    await sendJob('s2:B', amal.id);
    await admin(`/api/admin/items/${item}/house-back?job=s2:B`, 'POST', {});
    await admin(`/api/admin/items/${item}/jobs/s2:B/check`, 'POST', { ok: true });
    await reload();
    await page.waitForSelector('#na-panel .plan-alldone');
    await shot('plan-done');
    await page.click('#na-panel .na-actions [data-status="printed"]');
    // (Sent = being made, #240: it was under «عند المطابع والورش» or «رجعت ومستنية الفحص»; done, it leaves them all.)
    await page.waitForFunction((id) => !document.querySelector(`#up-next [data-job-row="${id}"], #current [data-job-row="${id}"], #back-list [data-job-row="${id}"]`), item);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
