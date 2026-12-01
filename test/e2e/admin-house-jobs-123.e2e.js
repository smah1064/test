'use strict';

// «عند المطابع والورش», the reviewer's points of #123 (section 1, approved by Management, 30 Nov 2026), in the browser
// against a real server:
//  1.1 a job whose agreed day is later than the customer's delivery day: «بعد معاد العميل» in red with the customer's
//      day, at the top, counted in the menu's badge and the "late" tile;
//  1.2 a sample photo waiting for our check: «العينة وصلت: شوفها», its chip, «شوف العينة» opens the job at its sample;
//  1.3 the steps the server refuses while the sample isn't fine are off with the reason, «العينة تمام ✓» the main action;
//  1.4 on a computer the step pill never runs over the «اتبعتت» time (Arabic and English);
//  1.5 on a 360 px phone the first job shows on the first screen and its name is a 44 px tap; read-only Finance gets
//      no «قولّهم على واتساب».
// HJ_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.HJ_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function asOwner(url, method = 'GET', body, raw) {
  const r = await fetch(srv.base + url, { method, headers: { 'Content-Type': raw ? 'image/png' : 'application/json', Authorization: `Bearer ${ownerToken}` }, body: raw || (body ? JSON.stringify(body) : undefined) });
  assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`);
  return r.json().catch(() => null);
}
const PEOPLE = {
  operations: { username: 'omar', name: 'عمر', roles: ['operations'] },
  finance: { username: 'sara', name: 'Sara سارة', roles: ['finance'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
const art = (w, h, rgb = { r: 200, g: 40, b: 40 }) => sharp({ create: { width: w, height: h, channels: 4, background: { ...rgb, alpha: 1 } } }).png().toBuffer();
/** A mug ordered and approved at checkout (standard delivery: the customer's day is 5 working days on). */
async function mugOrder(name) {
  const created = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'Hi' }] } } } })).json();
  for (const f of created.files) {
    const body = f.endsWith('-print.png') ? await art(2590, 1049) : f.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : await art(60, 52);
    await fetch(`${srv.base}/api/designs/${created.id}/files/${f}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${d.id}/proof`)).json();
  const q = await (await post('/api/cart/quote', { designIds: [d.id] })).json();
  const r = await post('/api/orders', { customer: { name, phone: '01012345678', governorate: 'cairo', city: 'Nasr City', address: '12 Abbas El Akkad St' }, designIds: [d.id], expectedTotal: q.total, approvals: { [d.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(r.status, 201, await r.clone().text());
  return r.json();
}
const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const ids = {};
const orders = {};

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 740 : 900 }, deviceScaleFactor: 1, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  await ctx.route(/^https:\/\/(api\.)?wa\.me\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><p>wa</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => { page.errors.push(`a browser box: ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  if (role === 'owner') await page.fill('#password', 'secret');
  else {
    await page.fill('#username', PEOPLE[role].username);
    await page.fill('#password', password(role));
  }
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
async function shot(page, name, opts = {}) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), ...opts });
}
const rowIds = (page) => page.$$eval('#tab-housejobs [data-hj-row]', (rows) => rows.map((r) => r.dataset.hjRow));
/** Rows (in the table of a computer) whose step pill or tag runs over the «اتبعتت» column. */
const overlaps = (page) => page.$$eval('#tab-housejobs .hj-row:not(.hj-cols)', (rows) => rows.filter((r) => {
  const sent = r.querySelector('.hj-sent').getBoundingClientRect();
  const rtl = getComputedStyle(r).direction === 'rtl';
  return [...r.querySelectorAll('.hj-step .hj-tag')].some((p) => { const a = p.getBoundingClientRect(); return rtl ? a.left < sent.right - 1 : a.right > sent.left + 1; });
}).map((r) => r.dataset.hjRow));

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const p of Object.values(PEOPLE)) {
    const r = await asOwner('/api/admin/staff', 'POST', p);
    const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
    assert.strictEqual((await post('/api/admin/setup', { token, password: `${p.username}-long-password` })).status, 200);
  }
  const nour = await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' });
  const delta = await asOwner('/api/admin/houses', 'POST', { name: 'Delta Sublimation', whatsapp: '01012223344' });
  for (const [k, n] of [['late', 'سارة حسن'], ['plain', 'هبة محمود'], ['sampleIn', 'أحمد سمير'], ['after', 'منى علي'], ['sampleBad', 'نادين يوسف']]) {
    orders[k] = await mugOrder(n);
    ids[k] = orders[k].items[0].id;
  }
  const send = (k, houseId, extra) => asOwner(`/api/admin/items/${ids[k]}/send`, 'POST', { houseId, channel: 'whatsapp', formats: ['pdf'], ...extra });
  const step = (k, s) => asOwner(`/api/admin/items/${ids[k]}/house-step`, 'POST', { step: s });
  // Nour: one late for its agreed day, one being made, one whose sample photo waits for our check.
  await send('late', nour.id, { due: day(3) });
  await step('late', 'received');
  await asOwner(`/api/admin/items/${ids.late}/house-plan`, 'POST', { due: day(-2) });
  await send('plain', nour.id, { due: day(2) });
  await step('plain', 'working');
  await send('sampleIn', nour.id, { due: day(3), needsSample: true });
  await step('sampleIn', 'received');
  await asOwner(`/api/admin/items/${ids.sampleIn}/house-sample`, 'POST', null, await art(400, 300, { r: 40, g: 90, b: 160 }));
  // Delta: one agreed for a day after the customer's (5 working days is 7 days at most), one sample with a problem.
  await send('after', delta.id, { due: day(10) });
  await send('sampleBad', delta.id, { due: day(3), needsSample: true });
  await step('sampleBad', 'received');
  await asOwner(`/api/admin/items/${ids.sampleBad}/house-sample`, 'POST', null, await art(400, 300));
  await asOwner(`/api/admin/items/${ids.sampleBad}/house-sample-check`, 'POST', { ok: false, note: 'اللون باهت' });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): «بعد معاد العميل» in red at the top and in the badge; «العينة وصلت: شوفها» opens the sample; the panel', { timeout: 120000 }, async () => {
  const listed = (await asOwner('/api/admin/house-jobs')).jobs.find((j) => j.itemId === ids.after);
  assert.ok(listed.deliverBy && listed.deliverBy < listed.house.due, `${listed.deliverBy} < ${listed.house.due}`);
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  // The badge (counted while Today is open): the late one and the one after the customer's day.
  await page.waitForFunction(() => { const b = document.getElementById('hj-count'); return b && !b.hidden && b.textContent === '٢'; });
  await goTab(page, 'housejobs');
  await page.waitForSelector('#tab-housejobs [data-hj-row]');
  assert.strictEqual(await page.textContent('#tab-housejobs [data-hj-tile="late"] b'), '٢');
  assert.strictEqual((await rowIds(page))[0], ids.after, 'at the top');
  const after = page.locator(`#tab-housejobs [data-hj-row="${ids.after}"]`);
  assert.match(await after.getAttribute('class'), /is-late/);
  assert.strictEqual(await after.locator('[data-hj-cust="after"]').textContent(), 'بعد معاد العميل');
  assert.match(await after.locator('[data-hj-cust]').evaluate((x) => getComputedStyle(x).color), /rgb\(155, 28, 18\)/);
  assert.match(await after.locator('[data-hj-custday]').textContent(), /^العميل لازم يستلم /);
  assert.ok(await after.locator('[data-hj-wa="ask"]').isVisible());
  // The «متأخر» chip: both.
  await page.click('#tab-housejobs .na-chip[data-hj-chip="late"]');
  assert.deepStrictEqual((await rowIds(page)).sort(), [ids.after, ids.late].sort());
  await page.click('#tab-housejobs .na-chip[data-hj-chip="all"]');
  // The sample here: its pill, its chip, «شوف العينة».
  const here = page.locator(`#tab-housejobs [data-hj-row="${ids.sampleIn}"]`);
  assert.strictEqual(await here.locator('[data-hj-state]').textContent(), 'العينة وصلت: شوفها');
  assert.match(await page.textContent('#tab-housejobs .na-chip[data-hj-chip="sampleIn"]'), /العينة وصلت \(١\)/);
  assert.strictEqual(await page.textContent('#tab-housejobs .na-chip[data-hj-chip="sample"] .hj-n'), '(١)', 'only the one waiting on the printer');
  assert.deepStrictEqual(await overlaps(page), [], 'no pill over «اتبعتت»');
  await shot(page, 'board-123-1366-ar', { fullPage: true });
  await here.locator('[data-hj-see]').click();
  await page.waitForSelector('#hj-panel [data-hj-sample]');
  await page.waitForFunction(() => document.activeElement && document.activeElement.matches('#hj-panel [data-hj-photo]'));
  const inView = await page.evaluate(() => { const c = document.querySelector('#hj-panel [data-hj-sample]').getBoundingClientRect(); return c.top >= 0 && c.top < innerHeight; });
  assert.ok(inView, 'the sample card in view');
  assert.strictEqual(await page.textContent('#hj-panel [data-hj-why]'), 'مستنيين نقول إن العينة تمام');
  assert.ok(await page.isDisabled('#hj-panel [data-hj-step="working"]'));
  assert.match(await page.getAttribute('#hj-panel [data-hj="sampleOk"]', 'class'), /btn-primary/);
  await shot(page, 'panel-123-sample-1366-ar');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#hj-panel', { state: 'detached' });
  // The job after the customer's day: the customer's day in its own red line.
  await after.locator('.hj-name').click();
  await page.waitForSelector('#hj-panel #hj-h');
  assert.match(await page.textContent('#hj-panel [data-hj-custday]'), /^العميل لازم يستلم .*بعد معاد العميل$/);
  assert.match(await page.getAttribute('#hj-panel [data-hj-top]', 'class'), /late/);
  await shot(page, 'panel-123-after-1366-ar');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English, computer: the pills stay in their column; the tags in English', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('owner', { lang: 'en', width: 1366 });
  await goTab(page, 'housejobs');
  await page.waitForSelector('#tab-housejobs [data-hj-row]');
  assert.deepStrictEqual(await overlaps(page), []);
  assert.strictEqual(await page.textContent(`[data-hj-row="${ids.after}"] [data-hj-cust]`), 'After the customer\'s day');
  assert.strictEqual(await page.textContent(`[data-hj-row="${ids.sampleIn}"] [data-hj-see]`), 'See the sample');
  await shot(page, 'board-123-1366-en', { fullPage: true });
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Operations on a 360 px phone: the first job on the first screen, the tiles in one line, the name a 44 px tap', { timeout: 90000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await signIn('operations', { lang, width: 360 });
    await goTab(page, 'housejobs');
    await page.waitForSelector('#tab-housejobs [data-hj-row]');
    await page.evaluate(() => window.scrollTo(0, 0));
    const m = await page.evaluate(() => {
      const row = document.querySelector('#tab-housejobs [data-hj-row]');
      const name = row.querySelector('.hj-name').getBoundingClientRect();
      const tiles = [...document.querySelectorAll('#tab-housejobs .hj-tile')].map((x) => Math.round(x.getBoundingClientRect().top));
      const short = [...document.querySelectorAll('#tab-housejobs .hj-tile-s')].every((x) => x.scrollWidth <= x.clientWidth + 1);
      const bar = document.getElementById('na-bottom');
      return { nameTop: name.top, nameH: name.height, tiles, short, fold: bar ? bar.getBoundingClientRect().top : innerHeight, wide: document.documentElement.scrollWidth > innerWidth };
    });
    assert.ok(m.nameTop + 44 <= m.fold, `${lang}: the first job's name above the fold (${m.nameTop} / ${m.fold})`);
    assert.ok(m.nameH >= 44, `${lang}: ${m.nameH}`);
    assert.strictEqual(new Set(m.tiles).size, 1, `${lang}: one line of tiles ${m.tiles}`);
    assert.ok(m.short, `${lang}: the short names fit`);
    assert.ok(!m.wide, `${lang}: no sideways scroll`);
    await shot(page, `board-123-360-${lang}`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('Finance reads it only: no «قولّهم على واتساب» on a sample problem, no «شوف العينة»', { timeout: 90000 }, async () => {
  const { ctx, page } = await signIn('finance', { lang: 'ar', width: 1366 });
  await goTab(page, 'housejobs');
  await page.waitForSelector('#tab-housejobs [data-hj-row]');
  assert.strictEqual(await page.locator('#tab-housejobs [data-hj-see], #tab-housejobs [data-hj-act], #tab-housejobs [data-hj-wa]').count(), 0);
  await page.click(`#tab-housejobs [data-hj-row="${ids.sampleBad}"] .hj-name`);
  await page.waitForSelector('#hj-panel [data-hj-verdict="bad"]');
  assert.strictEqual(await page.locator('#hj-panel [data-hj-tell], #hj-panel [data-hj-why], #hj-panel [data-hj-step]').count(), 0);
  assert.match(await page.textContent('#hj-panel'), /للقراءة بس/);
  await shot(page, 'panel-123-finance-1366-ar');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
