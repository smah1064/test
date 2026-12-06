'use strict';

// «الإحصائيات» (Management's approved picture, 30 Nov 2026) in the browser against a real server: the period chips
// (this month marked), eight tiles for Management (four counts, three amounts, the problem share), the four lists, the
// product table sorted by a column and searched, a product opened (pieces month by month, sizes and colours, the money
// in a piece, problems, where it was made) and back; Operations sees the counts and no money anywhere; on a phone
// nothing sideways and nothing under 44 px to tap. No page error. STATS_SHOTS=<dir> saves screenshots there.
// Issue #123: a late share says its base («١ من شغلانة واحدة معادها جه»); the mug has no costs, so the profit says
// «تقريبي» and the mug has no margin («من غير تكاليف»); a job's order is «POD-…»; Operations never reads «ليس رقمًا»;
// on a phone the products and the printers and workshops are rows (a sort box, a tap opens them), no table.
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

async function open({ who = 'owner', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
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
    assert.match(await page.innerText('#tab-stats [data-st-tile="lateJobRate"]'), /^١٠٠٪\s*\(١ من شغلانة واحدة معادها جه\)/);
    // (No costs filled in for the mug: the profit is approximate, and says how many products.)
    assert.match(await page.innerText('#tab-stats [data-st-tile="profit"]'), /تقريبي/);
    assert.match(await page.innerText('#tab-stats [data-st-nocost]'), /^المكسب تقريبي: منتج واحد اتباع من غير تكاليف متسجلة/);
    assert.doesNotMatch(await page.innerText('#tab-stats [data-st-tile="revenue"]'), /تقريبي/);
    assert.match(await page.innerText('#tab-stats [data-st-tile="orders"]'), /^٣\s*الطلبات/);
    assert.match(await page.innerText('#tab-stats [data-st-tile="revenue"]'), /ج\.م/);
    assert.strictEqual(await page.locator('#tab-stats .st-box[data-st-list]').count(), 7);
    assert.match(await page.innerText('#tab-stats [data-st-list="lateHouses"]'), /١\. ورشة الأمل\s*١٠٠٪\s*\(١ من شغلانة واحدة معادها جه\)، متوسط يومين/);
    assert.match(await page.innerText('#tab-stats [data-st-list="lateOrders"]'), /مفيش طلب اتأخر على العميل/);
    assert.match(await page.innerText('#tab-stats [data-st-part="houses"]'), /ورشة الأمل[^]*١٠٠٪\s*١ من شغلانة واحدة معادها جه/);
    assert.match(await page.innerText('#tab-stats [data-st-latenote]'), /^«اتأخر» محسوبة من الشغلانات اللي معادها جه بس/);
    assert.match(await page.innerText('#tab-stats [data-st-part="products"] tr[data-st-product="mug"]'), /من غير تكاليف/);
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
    // (The Arabic screen searched in English: the mug's English name finds it. Issue #128.)
    await page.fill('#tab-stats [data-st-find]', 'Ceramic Mug');
    assert.deepStrictEqual(await rows(), ['mug']);
    await page.fill('#tab-stats [data-st-find]', '');
    assert.strictEqual(await page.evaluate(() => document.activeElement.matches('[data-st-find]')), true);

    // A product opened: its parts, then back.
    await page.click('#tab-stats tr[data-st-product="mug"]');
    await page.waitForSelector('#tab-stats .st-detail');
    assert.strictEqual(await page.locator('#tab-stats .st-bars > div').count(), 6);
    assert.match(await page.innerText('#tab-stats .st-detail h2'), /٣ قطع في ٣ طلبات/);
    assert.match(await page.innerText('#tab-stats [data-st-part="money"]'), /متوسط سعر البيع/);
    assert.match(await page.innerText('#tab-stats [data-st-part="money"]'), /من غير تكاليف[^]*المكسب\s*—[^]*مفيش تكاليف متسجلة للمنتج ده/);
    assert.match(await page.innerText('#tab-stats .st-detail h2'), /من غير تكاليف/);
    assert.match(await page.innerText('#tab-stats [data-st-part="problems"]'), /اتعمل عند\s*ورشة الأمل ١٠٠٪ \(اتأخر ١\)/);
    await shot(page, 'stats-product');
    await page.click('#tab-stats [data-st-back]');
    await page.waitForSelector('#tab-stats .st-table');

    // A printer or workshop opened: its late job, then back.
    await page.click('#tab-stats tr[data-st-house]');
    await page.waitForSelector('#tab-stats [data-st-house-detail]');
    assert.match(await page.innerText('#tab-stats [data-st-house-detail] h2'), /ورشة الأمل.*شغلانة واحدة، اتأخر منهم ١/);
    assert.match(await page.innerText('#tab-stats [data-st-part="jobs"] tbody tr.late'), /يومين/);
    // (The order as elsewhere on the dashboard: «POD-1001», not «١٠٠١».)
    assert.match((await page.innerText('#tab-stats [data-st-part="jobs"] tbody tr.late td')).trim(), /^POD-\d+$/);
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

test('English: no costs instead of a margin, Arabic names searched, this week against last week\'s same days, the costs filled in', { timeout: 120000 }, async () => {
  const { ctx, page } = await open({ lang: 'en' });
  try {
    // (No costs for the mug: «no costs yet», never 100%; the profit approximate. Issue #126.)
    assert.match(await page.innerText('#tab-stats [data-st-tile="profit"]'), /approximate/);
    assert.match(await page.innerText('#tab-stats [data-st-nocost]'), /^Profit is approximate: 1 product sold with no costs filled in/);
    const mugRow = await page.innerText('#tab-stats [data-st-part="products"] tr[data-st-product="mug"]');
    assert.match(mugRow, /no costs yet/);
    assert.doesNotMatch(mugRow, /100%/);
    assert.match(await page.innerText('#tab-stats [data-st-list="lowMargin"]'), /No product that sells a lot earns under 20%/);
    // (The English screen searched in Arabic, letters loosely: «مج», «سيراميك». Issue #128.)
    const rows = () => page.$$eval('#tab-stats .st-table tbody tr[data-st-product]', (els) => els.map((e) => e.dataset.stProduct));
    await page.fill('#tab-stats [data-st-find]', 'مج سيراميك');
    assert.deepStrictEqual(await rows(), ['mug']);
    await page.fill('#tab-stats [data-st-find]', 'سيرأميك');
    assert.deepStrictEqual(await rows(), ['mug']);
    await page.fill('#tab-stats [data-st-find]', '');

    // This week: compared with last week's Saturday → the same weekday (from − 7 … to − 7). Issue #125.
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    const back7 = (d) => new Date(Date.parse(`${d}T12:00:00Z`) - 7 * 864e5).toISOString().slice(0, 10);
    const sat = new Date(Date.parse(`${today}T12:00:00Z`) - ((new Date(`${today}T12:00:00Z`).getUTCDay() + 1) % 7) * 864e5).toISOString().slice(0, 10);
    const [req] = await Promise.all([page.waitForRequest((r) => r.url().includes('/api/admin/stats?') && r.url().includes(`from=${sat}`)), page.click('#tab-stats [data-st-period="week"]')]);
    const q = new URL(req.url()).searchParams;
    assert.deepStrictEqual([q.get('from'), q.get('to'), q.get('pfrom'), q.get('pto')], [sat, today, back7(sat), back7(today)]);
    await page.waitForFunction(() => /This week/i.test(document.querySelector('#tab-stats .na-chip.on').innerText));
    assert.match(await page.innerText('#tab-stats [data-st-tile="orders"]'), /↑ the period before: 0/);

    // One product with no costs: says so, no margin, and the way to fill them in («Prices & costs», no-cost products).
    await page.click('#tab-stats tr[data-st-product="mug"]');
    await page.waitForSelector('#tab-stats .st-detail');
    assert.match(await page.innerText('#tab-stats .st-detail h2'), /no costs yet/);
    assert.doesNotMatch(await page.innerText('#tab-stats .st-detail h2'), /100%/);
    assert.match(await page.innerText('#tab-stats [data-st-part="money"]'), /No costs are filled in for this product/);
    await page.click('#tab-stats [data-st-part="money"] [data-st-fill]');
    await page.waitForSelector('#tab-accounts:not([hidden]) #acc-prices:not([hidden]) [data-acc-chip="nocost"].on');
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
    assert.doesNotMatch(text, /ليس رقمًا|NaN|تقريبي/);
    await page.click('#tab-stats tr[data-st-product="mug"]');
    await page.waitForSelector('#tab-stats .st-detail');
    assert.strictEqual(await page.locator('#tab-stats [data-st-part="money"]').count(), 0);
    assert.ok(!/ج\.م/.test(await page.innerText('#tab-stats')));
    // (A count, not money: «رجّعنا فلوس ٠», never «ليس رقمًا». Issue #123, 5.1.)
    assert.match(await page.innerText('#tab-stats [data-st-part="problems"]'), /رجّعنا فلوس\s*٠/);
    assert.doesNotMatch(await page.innerText('#tab-stats'), /ليس رقمًا|NaN|undefined/);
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
    // Rows, not tables that scroll sideways (issue #123, 5.2 and 7): the products and the printers and workshops.
    assert.strictEqual(await page.locator('#tab-stats table').count(), 0);
    assert.strictEqual(await page.locator('#tab-stats [data-st-part="houses"] .st-card[data-st-house]').count(), 1);
    assert.match(await page.innerText('#tab-stats [data-st-part="houses"] .st-card'), /ورشة الأمل[^]*١ من شغلانة واحدة معادها جه[^]*شغلانات/);
    assert.match(await page.innerText('#tab-stats [data-st-part="products"] .st-card[data-st-product="mug"]'), /مج[^]*القطع\s*٣[^]*نسبة المكسب\s*من غير تكاليف/);
    // The sort box: by name, then the direction.
    const cards = () => page.$$eval('#tab-stats [data-st-part="products"] .st-card', (els) => els.map((e) => e.dataset.stProduct));
    await page.click('#tab-stats [data-st-unsold]');
    assert.strictEqual((await cards())[0], 'mug');
    await page.selectOption('#tab-stats [data-st-sel]', 'name');
    const byName = await cards();
    assert.notStrictEqual(byName[0], 'mug');
    await page.click('#tab-stats [data-st-dir]');
    assert.deepStrictEqual(await cards(), [...byName].reverse());
    await check();
    await page.click('#tab-stats [data-st-unsold]');
    // A printer or workshop opened: its jobs as rows, the order as «POD-…».
    await page.click('#tab-stats .st-card[data-st-house]');
    await page.waitForSelector('#tab-stats [data-st-house-detail]');
    assert.strictEqual(await page.locator('#tab-stats table').count(), 0);
    assert.match(await page.innerText('#tab-stats [data-st-part="jobs"] .st-card.late'), /^POD-\d+/);
    await check();
    await shot(page, 'stats-phone-house');
    await page.click('#tab-stats [data-st-back]');
    await page.waitForSelector('#tab-stats .st-cards');
    await page.click('#tab-stats .st-card[data-st-product="mug"]');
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
    // (No printing in house, #240: not sent yet · at printers & workshops · back to check, as «الإنتاج» groups them.)
    assert.strictEqual(await val('toSend'), '٢');
    assert.strictEqual(await val('atHouses'), '٠', 'back from the workshop: not out any more');
    assert.strictEqual(await val('back'), '١', 'back from the workshop: to check');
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

test('English (#282 F23): nothing sideways at 360 or 1366, every part opened', { timeout: 180000 }, async () => {
  for (const width of [360, 1366]) {
    const { ctx, page } = await open({ lang: 'en', width });
    try {
      // (Every fold opened, so whatever it holds is measured too.)
      await page.$$eval('#tab-stats details', (ds) => ds.forEach((d) => { d.open = true; }));
      await page.waitForTimeout(300);
      const m = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        // (A row that scrolls sideways on purpose, the period chips, may hold chips past the edge.)
        const scrolls = (el) => { for (let x = el.parentElement; x && x.id !== 'tab-stats'; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth) return true; } return false; };
        const out = [...document.querySelectorAll('#tab-stats *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && (r.right > vw + 1 || r.left < -1) && !scrolls(el); })
          .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}: ${(el.textContent || '').trim().slice(0, 50)}`);
        return { page: document.documentElement.scrollWidth - vw, out: out.slice(0, 8) };
      });
      await shot(page, `stats-en-${width}`);
      assert.deepStrictEqual(m, { page: 0, out: [] }, `English at ${width}`);
    } finally {
      await ctx.close();
    }
  }
});
