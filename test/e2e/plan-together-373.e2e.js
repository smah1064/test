'use strict';

/**
 * #373 (Management, 6 Dec 2026): steps in a row at one place go together. The send form of step 1 offers «المرحلة ٢
 * (تطريز) هتتعمل عند مطبعة النور كمان»; ticked, the box of step 2 says it went with step 1, the board shows one row
 * «المرحلتين ١ و٢ من ٢», and once back, step 2 is checked with step 1.
 *
 * Before #373, the work plan on the job card (Management's approved picture and answers, 30 Nov 2026): «قسّم الكمية» splits the
 * quantity into parts (any numbers), «ضيف مرحلة» adds a step; the grid shows each part of each step as a box; a box
 * sends its own job (its files, its pieces, the agreed day); a later step waits for the one before; back boxes are
 * checked «سليمة ✓» or «فيها مشكلة»; «خلصت ✓» once every box is checked.
 *
 * Run:  node --test test/e2e/plan-card.e2e.js      (pictures: PLAN373_SHOTS=<folder>)
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, pickHouse } = require('./helpers');

const SHOTS = process.env.PLAN373_SHOTS || '';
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

test('step 1 with step 2 at «مطبعة النور»: one send, the box of step 2 goes with it, one row, checked together', { timeout: 240000 }, async () => {
  const nour = await admin('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344', prefer: 'whatsapp' });
  const item = await shirtOrder();
  await admin(`/api/admin/items/${item}/plan`, 'PUT', { parts: [{ lines: [{ key: 0, qty: 2 }, { key: 1, qty: 1 }] }, { lines: [{ key: 0, qty: 0 }, { key: 1, qty: 2 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  ctx.on('page', (p) => { if (p !== page) p.close().catch(() => {}); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
  const reload = async () => { await page.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await page.waitForTimeout(700); await page.waitForSelector(`[data-job-row="${item}"]`); };
  let sent = null;
  page.on('request', (r) => { if (r.method() === 'POST' && /\/send$/.test(new URL(r.url()).pathname)) sent = JSON.parse(r.postData() || '{}'); });
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
    await reload();
    await page.click(`[data-job-row="${item}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel .plan-grid');
    // The plan editor's words say the rule.
    await page.click('#na-panel [data-plan-job="s1:A"] [data-send-toggle]');
    const key = `${item}~s1:A`;
    await page.waitForSelector(`#na-panel [data-send-with-box="${key}"]`);
    assert.match(await page.innerText(`#na-panel [data-send-with-box="${key}"]`), /المرحلة ٢ \(تطريز\) هتتعمل عند نفس المكان كمان/);
    await pickHouse(page, key, nour.id);
    assert.match(await page.innerText(`#na-panel [data-send-with-box="${key}"]`), /المرحلة ٢ \(تطريز\) هتتعمل عند .?مطبعة النور.? كمان[\s\S]*ترجع عندنا بعد المرحلة دي/);
    await page.check(`#na-panel [data-send-with="${key}"][value="0"]`);
    await page.waitForFunction((k) => /رسالة واحدة فيها ملفات كل مرحلة/.test(document.querySelector(`#na-panel [data-send-with-box="${k}"]`).innerText), key);
    await page.fill(`#na-panel [data-send-due="${key}"]`, day(3));
    await page.locator(`#na-panel [data-send-due="${key}"]`).dispatchEvent('change');
    // On a phone: the ticks fit the screen.
    await page.setViewportSize({ width: 360, height: 780 });
    const wide = await page.evaluate((k) => { const b = document.querySelector(`#na-panel [data-send-with-box="${k}"]`).getBoundingClientRect(); return { right: Math.round(b.right), left: Math.round(b.left), page: document.documentElement.scrollWidth }; }, key);
    assert.ok(wide.left >= 0 && wide.right <= 360 && wide.page <= 360, JSON.stringify(wide));
    await shot('send-with-phone');
    await page.setViewportSize({ width: 1366, height: 900 });
    await shot('send-with');
    await page.click(`#na-panel [data-send-go="${key}"]`);
    await page.waitForFunction(() => /واتساب/.test((document.querySelector('#na-panel .plan-send .send-msg') || {}).innerText || ''));
    assert.strictEqual(sent.jobId, 's1:A');
    assert.deepStrictEqual(sent.with.map((w) => w.jobId), ['s2:A']);
    assert.ok(sent.with[0].formats.length > 0);
    await reload();
    await page.waitForSelector('#na-panel [data-plan-job="s2:A"] [data-plan-rides]');
    assert.match(await page.innerText('#na-panel [data-plan-job="s2:A"]'), /مطبعة النور[\s\S]*راحت مع المرحلة ١/);
    assert.match(await page.innerText('#na-panel [data-plan-job="s2:B"]'), /مستنية المرحلة ١ ترجع/, 'part ب: not sent, still waits');
    // The board: one row for both steps.
    // (The job's side panel stays open over the page: the menu item pressed as the page's own reload does.)
    await page.evaluate(() => document.querySelector('#na-nav [data-tab="housejobs"]').click());
    await page.waitForSelector('#tab-housejobs [data-hj-row]');
    const stages = await page.$$eval('#tab-housejobs [data-hj-stage-n]', (els) => els.map((e) => e.innerText));
    assert.ok(stages.some((s) => /المرحلتين ١ و٢ من ٢: DTF \(نقل حراري\) ثم تطريز/.test(s)), stages.join(' | '));
    await shot('board-row');
    // Back: step 2's box says so, and is checked with step 1.
    await admin(`/api/admin/items/${item}/house-back?job=s1:A`, 'POST', {});
    await reload();
    await page.waitForSelector(`[data-job-row="${item}"] [data-toggle-item]`);
    if (!(await page.locator('#na-panel .plan-grid').count())) await page.click(`[data-job-row="${item}"] [data-toggle-item]`);
    await page.waitForSelector('#na-panel [data-plan-job="s1:A"] [data-plan-ok]');
    assert.match(await page.innerText('#na-panel [data-plan-job="s2:A"]'), /رجعت مع المرحلة ١: بتتفحص معاها/);
    await page.click('#na-panel [data-plan-job="s1:A"] [data-plan-ok]');
    await page.waitForFunction(() => document.querySelector('#na-panel [data-plan-job="s2:A"]').classList.contains('done'));
    assert.match(await page.innerText('#na-panel [data-plan-job="s2:A"]'), /مطبعة النور/);
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
