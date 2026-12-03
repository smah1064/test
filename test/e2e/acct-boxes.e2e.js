'use strict';

// «الدفاتر» stage 2 in the browser against a real server (public/js/admin-books-boxes.js, admin-books-receipts.js;
// pictures acc-2, acc-2-phone, acc-3): Management opens a box for Ahmed; Ahmed (Operations, no «الحسابات») finds
// «صندوقي» on his «اليوم» on a phone, records an expense with a photo from the camera, and one over the limit that
// says it waits for Management first; Management approves one, rejects one with a reason, decides the request
// «زوّد الصندوق الأول», refills the box; the receipts list opens a receipt with its voucher, photo and entry; the
// home shows what waits; on a phone nothing goes sideways and every button is at least 44 px; both languages.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.BOOKS_SHOTS || '';
let srv;
let browser;
let token;
let ahmedId;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
let photoFile;

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const r = await asOwner('/api/admin/staff', 'POST', { name: 'أحمد فوزي', username: 'ahmed', roles: ['operations'] });
  ahmedId = r.id;
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'ahmed-long-password' });
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${today.slice(0, 8)}01`, places: { cash: 20000, bank: 10000 }, capital: { ezzat: 15000, sherif: 15000 } });
  await asOwner('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 3000, placeId: 'cash', job: 'التوصيل والمشتريات' });
  photoFile = path.join(require('os').tmpdir(), `bk-receipt-${process.pid}.jpg`);
  await sharp({ create: { width: 1200, height: 1600, channels: 3, background: { r: 245, g: 245, b: 240 } } }).jpeg().toFile(photoFile);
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
  if (process.env.BK_DEBUG) page.on('response', async (r) => { if (r.url().includes('/books/') && r.status() >= 400) console.log('RESP', r.status(), r.url(), await r.text().catch(() => '')); });
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
async function phoneChecks(page, scope, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval(`${scope} button, ${scope} input:not([type=hidden]):not([type=file]):not([type=radio]), ${scope} select, ${scope} label.ac-cam`, (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.classList.contains('bk-lnk') && !e.classList.contains('bk-ph') && !e.classList.contains('bk-x')).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: under 44 px`);
}

test('«صندوقي» on a phone: the card on «اليوم», an expense with a photo, one over the limit waits for Management', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ who: 'ahmed', width: 360, lang });
    await page.waitForSelector('[data-bk-mybox]');
    assert.match(await page.textContent('[data-bk-mybox]'), lang === 'ar' ? /صندوقي/ : /My box/);
    await page.click('[data-bk-mybox]');
    await page.waitForSelector('dialog.bk-mysheet[open] .bk-myform');
    await phoneChecks(page, 'dialog.bk-mysheet', `${lang} mybox`);
    if (lang === 'ar') {
      await page.fill('dialog.bk-mysheet [data-bk-my="amount"]', '٣٢٠');
      await page.fill('dialog.bk-mysheet [data-bk-my="text"]', 'بنزين ومواصلات توصيل طلبات');
      await page.click('dialog.bk-mysheet [data-bk-mycat="transport"]');
      await page.setInputFiles('dialog.bk-mysheet [data-bk-myfile]', photoFile);
      await page.waitForSelector('dialog.bk-mysheet .bk-thumb img');
      await shot(page, 'mybox-360-ar');
      await page.click('dialog.bk-mysheet .bk-myform [type=submit]');
      await page.waitForFunction(() => /بنزين/.test((document.querySelector('dialog.bk-mysheet .na-list') || {}).textContent || ''));
      // Over the limit: the form says so before sending, and it waits for Management.
      await page.fill('dialog.bk-mysheet [data-bk-my="amount"]', '5800');
      await page.waitForFunction(() => /توافق الأول/.test(document.querySelector('dialog.bk-mysheet [data-bk-myover]').textContent));
      await page.fill('dialog.bk-mysheet [data-bk-my="text"]', 'رول فينيل حراري');
      await page.click('dialog.bk-mysheet [data-bk-mycat="materials"]');
      await page.click('dialog.bk-mysheet .bk-myform [type=submit]');
      await page.waitForFunction(() => /مستني قبل الدفع/.test((document.querySelector('dialog.bk-mysheet .na-list') || {}).textContent || ''));
      // Two small ones to review.
      await page.fill('dialog.bk-mysheet [data-bk-my="amount"]', '350');
      await page.fill('dialog.bk-mysheet [data-bk-my="text"]', 'غدا للفريق');
      await page.click('dialog.bk-mysheet [data-bk-mycat="hospitality"]');
      await page.setInputFiles('dialog.bk-mysheet [data-bk-myfile]', photoFile);
      await page.click('dialog.bk-mysheet .bk-myform [type=submit]');
      await page.waitForFunction(() => /غدا/.test((document.querySelector('dialog.bk-mysheet .na-list') || {}).textContent || ''));
    }
    // He has no «الحسابات».
    assert.strictEqual(await page.locator('#na-nav [data-tab="accounts"]:visible').count(), 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
  const mine = await asOwner('/api/admin/books/boxes');
  assert.strictEqual(mine.boxes[0].waitingN, 2);
  assert.strictEqual(mine.boxes[0].requests.length, 1);
});

test('Management: the home says what waits; the box: approve one, reject one with its reason, «زوّد الصندوق الأول», then refill', async () => {
  const { ctx, page } = await open();
  await goTab(page, 'accounts');
  await page.click('#bk-parts [data-books-view="home"]');
  await page.waitForSelector('#bk-root .bk-tiles');
  assert.match(await page.textContent('#bk-root .bk-tiles'), /مستني مراجعتك/);
  assert.match(await page.textContent('#bk-root .ac-list'), /عايز توافق قبل ما يدفع/);
  await page.click('#bk-root [data-bk-box-go]');
  await page.waitForSelector('#bk-root #bk-box .bk-req');
  assert.match(await page.textContent('#bk-root .bk-boxes'), /أحمد فوزي/);
  // The photo the holder took is there, behind the sign-in.
  await page.waitForFunction(() => { const i = document.querySelector('#bk-root #bk-box img[data-bk-photo]'); return i && i.naturalWidth > 0; });
  await page.click('#bk-root .bk-bexp tr:has-text("بنزين") [data-bk-approve]');
  await page.waitForFunction(() => document.querySelectorAll('#bk-root [data-bk-approve]').length === 1);
  await page.click('#bk-root .bk-bexp tr:has-text("غدا") [data-bk-reject]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  assert.ok(await page.locator('dialog.ask-form[open] .ask-form-msg:not([hidden])').count(), 'a reason is needed');
  await page.fill('dialog.ask-form [name="why"]', 'مش مصروف شغل');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /مش مصروف شغل/.test(document.querySelector('#bk-root #bk-box').textContent));
  await page.click('#bk-root .bk-way input[value="refill"]');
  await page.click('#bk-root [data-bk-decide]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => !document.querySelector('#bk-root .bk-req'));
  await shot(page, 'boxes-1366-ar');
  await page.click('#bk-root [data-bk-refill]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => !document.querySelector('#bk-root [data-bk-refill]'));
  const box = (await asOwner('/api/admin/books/boxes')).boxes[0];
  assert.deepStrictEqual([box.waitingN, box.rejected, box.approvedSinceRefill], [0, 350, 0]);
  const tb = await asOwner('/api/admin/books/report?kind=trial&period=all');
  assert.ok(tb.report.balanced);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the receipts: the list, a receipt opened (voucher, photo, entry), a photo added, a receipt by hand', async () => {
  const { ctx, page } = await open();
  await goTab(page, 'accounts');
  await page.click('#bk-parts [data-books-view="receipts"]');
  await page.waitForSelector('#bk-root .bk-rlist tbody tr[data-bk-ropen]');
  assert.ok(await page.locator('#bk-root .bk-rlist tbody tr[data-bk-ropen]').count() >= 4);
  await page.click('#bk-root [data-bk-rchip="waiting"]');
  await page.waitForFunction(() => document.querySelector('#bk-root [data-bk-rchip="waiting"]').classList.contains('on'));
  await page.click('#bk-root [data-bk-rchip="all"]');
  await page.fill('#bk-root [data-bk-rq]', 'بنزين');
  await page.waitForFunction(() => document.querySelectorAll('#bk-root .bk-rlist tbody tr[data-bk-ropen]').length === 1);
  await page.click('#bk-root .bk-rlist tbody tr[data-bk-ropen] td:nth-child(4)');
  await page.waitForSelector('#bk-root #bk-voucher');
  assert.match(await page.textContent('#bk-root #bk-voucher'), /إيصال صرف نقدية/);
  assert.match(await page.textContent('#bk-root #bk-voucher'), /صندوق أحمد فوزي/);
  assert.match(await page.textContent('#bk-root .bk-rone .entry'), /مواصلات/);
  await page.setInputFiles('#bk-root [data-bk-rfile]', photoFile);
  await page.waitForFunction(() => document.querySelectorAll('#bk-root .bk-photos img[data-bk-photo]').length === 2);
  await page.fill('#bk-root [data-bk-rq]', '');
  await page.click('#bk-root [data-bk-rnew]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.fill('dialog.ask-form [name="amount"]', '1800');
  await page.fill('dialog.ask-form [name="text"]', 'ورشة الفن: بيع كرتونة تيشرتات');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /س-/.test((document.querySelector('#bk-root #bk-voucher') || {}).textContent || ''));
  await shot(page, 'receipts-1366-ar');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a phone, in Arabic and English: the boxes and the receipts fit, buttons at least 44 px', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await goTab(page, 'accounts');
    await page.waitForSelector('#bk-parts [data-books-view]');
    // (#229 point 4: three tabs, or two, and «المزيد»: a tab not shown is opened from «المزيد».)
    assert.strictEqual(await page.locator('#bk-parts [data-books-more]').count(), 1);
    for (const v of ['boxes', 'receipts']) {
      if (await page.locator(`#bk-parts [data-books-view="${v}"]`).count()) await page.click(`#bk-parts [data-books-view="${v}"]`);
      else {
        await page.click('#bk-parts [data-books-more]');
        await page.click(`dialog.bk-sheet[open] [data-books-view="${v}"]`);
      }
      await page.waitForSelector('#bk-root .bk-leadbox'); // (#186: on a phone the lead waits behind «ⓘ»)
      await page.waitForTimeout(400);
      await phoneChecks(page, '#bk-root', `${lang} ${v}`);
      await shot(page, `${v}-360-${lang}`);
    }
    await page.click('#bk-parts [data-books-more]');
    await page.waitForSelector('dialog.bk-sheet[open] [data-books-view="setup"]');
    await page.click('dialog.bk-sheet [data-books-view="setup"]');
    await page.waitForSelector('#bk-root .bk-opening');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
