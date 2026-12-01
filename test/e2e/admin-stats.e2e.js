'use strict';

// «الإحصائيات» (Management's approved picture, 30 Nov 2026) in the browser against a real server: the period chips
// (this month marked), eight tiles for Management (four counts, three amounts, the problem share), the four lists, the
// product table sorted by a column and searched, a product opened (pieces month by month, sizes and colours, the money
// in a piece, problems, where it was made) and back; Operations sees the counts and no money anywhere; on a phone
// nothing sideways and nothing under 44 px to tap. No page error. STATS_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.STATS_SHOTS || '';
let srv;
let browser;
let token;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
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

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const orders = [];
  for (const n of ['Ali', 'Mona', 'Rana']) orders.push(await mugOrder(n));
  // One sent to a workshop with an agreed day two days ago, back today: late by 2 days.
  const day = (d) => new Date(Date.now() + d * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const h = await asOwner('/api/admin/houses', 'POST', { name: 'ورشة الأمل', whatsapp: '01112223355' });
  const itemId = orders[0].items[0].id;
  await asOwner(`/api/admin/items/${itemId}/send`, 'POST', { houseId: h.id, channel: 'whatsapp', formats: ['pdf'], due: day(0) });
  await asOwner(`/api/admin/items/${itemId}/house-plan`, 'POST', { due: day(-2) });
  await asOwner(`/api/admin/items/${itemId}/house-back`, 'POST', {});
  const made = await asOwner('/api/admin/staff', 'POST', { name: 'Karim كريم', username: 'karim', roles: ['operations'] });
  await post('/api/admin/setup', { token: new URL(made.setupLink, srv.base).searchParams.get('setup'), password: 'karim-long-password' });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'owner', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (who === 'operations') await page.fill('#username', 'karim');
  await page.fill('#password', who === 'operations' ? 'karim-long-password' : 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'stats');
  await page.waitForSelector('#tab-stats .st-tiles');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const tiles = (page) => page.$$eval('#tab-stats .st-tile', (els) => els.map((e) => e.dataset.stTile));

test('Management: the tiles, the lists, the table sorted and searched, a product opened and back', { timeout: 120000 }, async () => {
  const { ctx, page } = await open();
  try {
    assert.strictEqual(await page.innerText('#dash-title'), 'الإحصائيات');
    assert.strictEqual((await page.innerText('#tab-stats .na-chip.on')).trim(), 'الشهر ده');
    assert.deepStrictEqual(await tiles(page), ['orders', 'jobs', 'products', 'pieces', 'revenue', 'profit', 'avgOrder', 'lateOrderRate', 'lateJobRate', 'complaints', 'remade']);
    // Nothing promised has come due yet: «—»; the late job at the workshop: 100% (1 of 1).
    assert.match(await page.innerText('#tab-stats [data-st-tile="lateOrderRate"]'), /^—/);
    assert.match(await page.innerText('#tab-stats [data-st-tile="lateJobRate"]'), /^١٠٠٪\s*\(١ من ١\)/);
    assert.match(await page.innerText('#tab-stats [data-st-tile="orders"]'), /^٣\s*طلب/);
    assert.match(await page.innerText('#tab-stats [data-st-tile="revenue"]'), /ج\.م/);
    assert.strictEqual(await page.locator('#tab-stats .st-box[data-st-list]').count(), 7);
    assert.match(await page.innerText('#tab-stats [data-st-list="lateHouses"]'), /١\. ورشة الأمل\s*١٠٠٪ \(١ من ١\)، متوسط يومين/);
    assert.match(await page.innerText('#tab-stats [data-st-list="lateOrders"]'), /مفيش طلب اتأخر على العميل/);
    assert.match(await page.innerText('#tab-stats [data-st-part="houses"]'), /ورشة الأمل/);
    assert.match(await page.innerText('#tab-stats [data-st-list="best"]'), /١\. .*\n?.*٣ قطع/);
    await shot(page, 'stats-desk');

    // The table: by pieces (most first); by name; searched.
    const rows = () => page.$$eval('#tab-stats .st-table tbody tr[data-st-product]', (els) => els.map((e) => e.dataset.stProduct));
    // (Only what sold; the rest on asking.)
    assert.deepStrictEqual(await rows(), ['mug']);
    await page.click('#tab-stats [data-st-unsold]');
    assert.ok((await rows()).length > 10);
    assert.strictEqual((await rows())[0], 'mug');
    await page.click('#tab-stats [data-st-sort="pieces"]');
    assert.notStrictEqual((await rows())[0], 'mug');
    await page.fill('#tab-stats [data-st-find]', 'couplemugs');
    assert.deepStrictEqual(await rows(), ['couplemugs']);
    await page.fill('#tab-stats [data-st-find]', '');
    assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-st-find]')), true);

    // A product opened: its parts, then back.
    await page.click('#tab-stats tr[data-st-product="mug"]');
    await page.waitForSelector('#tab-stats .st-detail');
    assert.strictEqual(await page.locator('#tab-stats .st-bars > div').count(), 6);
    assert.match(await page.innerText('#tab-stats .st-detail h2'), /٣ قطع في ٣ طلبات/);
    assert.match(await page.innerText('#tab-stats [data-st-part="money"]'), /متوسط سعر البيع/);
    assert.match(await page.innerText('#tab-stats [data-st-part="problems"]'), /اتعمل عند\s*ورشة الأمل ١٠٠٪ \(اتأخر ١\)/);
    await shot(page, 'stats-product');
    await page.click('#tab-stats [data-st-back]');
    await page.waitForSelector('#tab-stats .st-table');

    // A printer or workshop opened: its late job, then back.
    await page.click('#tab-stats tr[data-st-house]');
    await page.waitForSelector('#tab-stats [data-st-house-detail]');
    assert.match(await page.innerText('#tab-stats [data-st-house-detail] h2'), /ورشة الأمل.*شغلانة واحدة، اتأخر منهم ١/);
    assert.match(await page.innerText('#tab-stats [data-st-part="jobs"] tbody tr.late'), /يومين/);
    await shot(page, 'stats-house');
    await page.click('#tab-stats [data-st-back]');
    await page.waitForSelector('#tab-stats .st-table');

    // Another period: today; the Excel file downloads.
    await page.click('#tab-stats [data-st-period="today"]');
    await page.waitForFunction(() => /النهارده/.test(document.querySelector('#tab-stats .na-chip.on').innerText));
    // (Nothing yesterday: no percentage, yesterday's number instead.)
    assert.match(await page.innerText('#tab-stats [data-st-tile="orders"]'), /↑ اللي قبلها: ٠/);
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#tab-stats [data-st-excel]')]);
    assert.match(file.suggestedFilename(), /^statistics-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('Operations: the counts, no money anywhere', { timeout: 120000 }, async () => {
  const { ctx, page } = await open({ who: 'operations' });
  try {
    assert.deepStrictEqual(await tiles(page), ['orders', 'jobs', 'products', 'pieces', 'lateOrderRate', 'lateJobRate', 'complaints', 'remade']);
    assert.strictEqual(await page.locator('#tab-stats .st-box[data-st-list]').count(), 6);
    assert.ok(!/تكلفة شغلها/.test(await page.innerText('#tab-stats [data-st-part="houses"]')));
    const text = await page.innerText('#tab-stats');
    assert.ok(!/ج\.م|المبيعات|المكسب|التكلفة/.test(text), text.slice(0, 400));
    await page.click('#tab-stats tr[data-st-product="mug"]');
    await page.waitForSelector('#tab-stats .st-detail');
    assert.strictEqual(await page.locator('#tab-stats [data-st-part="money"]').count(), 0);
    assert.ok(!/ج\.م/.test(await page.innerText('#tab-stats')));
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('On a phone: nothing sideways, nothing under 44 px to tap', { timeout: 120000 }, async () => {
  const { ctx, page } = await open({ width: 360 });
  try {
    const check = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sideways');
      const small = await page.evaluate(() => [...document.querySelectorAll('#tab-stats button, #tab-stats input, #tab-stats select')]
        .filter((el) => el.offsetParent !== null && !el.closest('.st-tablewrap thead'))
        .map((el) => { const r = el.getBoundingClientRect(); return { el: el.outerHTML.slice(0, 80), h: Math.round(r.height) }; })
        .filter((x) => x.h < 44));
      assert.deepStrictEqual(small, []);
    };
    await check();
    await shot(page, 'stats-phone');
    await page.click('#tab-stats tr[data-st-product="mug"]');
    await page.waitForSelector('#tab-stats .st-detail');
    await check();
    await shot(page, 'stats-phone-product');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('«الأرقام» on «اليوم»: in the works now, a period chip, and the full statistics one tap away', { timeout: 120000 }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${srv.base}/admin`);
    await page.fill('#password', 'secret');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-today [data-today-numbers]');
    const val = (k) => page.$eval(`#tab-today [data-today-numbers] [data-tn="${k}"]:not([hidden] *) b`, (e) => e.textContent.trim());
    assert.strictEqual(await val('openOrders'), '٣');
    assert.strictEqual(await val('openJobs'), '٣');
    assert.strictEqual(await val('openPieces'), '٣');
    assert.strictEqual(await val('atHouses'), '٠', 'back from the workshop: not out any more');
    assert.strictEqual((await page.innerText('#tab-today .tn-chips .na-chip.on')).trim(), 'الشهر ده');
    assert.strictEqual(await page.$eval('#tab-today [data-tn-row="month"] [data-tn="orders"] b', (e) => e.textContent.trim()), '٣');
    await page.click('#tab-today [data-tn-period="today"]');
    assert.strictEqual(await page.locator('#tab-today [data-tn-row="today"]').isVisible(), true);
    assert.strictEqual(await page.locator('#tab-today [data-tn-row="month"]').isVisible(), false);
    assert.strictEqual(await page.$eval('#tab-today [data-tn-row="today"] [data-tn="pieces"] b', (e) => e.textContent.trim()), '٣');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'today-numbers.png') });
    await page.click('#tab-today .tn-more');
    await page.waitForSelector('#tab-stats:not([hidden]) .st-tiles');
    assert.deepStrictEqual(errors, []);
  } finally {
    await ctx.close();
  }
});
