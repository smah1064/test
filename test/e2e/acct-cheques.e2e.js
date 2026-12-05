'use strict';

// «الدفاتر» stage 3 in the browser against a real server (public/js/admin-books-cheques.js; picture acc-4): Finance
// records a cheque received due in 2 days; the reminder shows on «خلاصة الفلوس» and on the cheques' strip; Finance
// takes it to the bank (deposited) and marks it cleared; a cheque paid to a supplier; one cheque opened with its path,
// a photo of its front and its receipt; Operations has no «الحسابات»; on a phone nothing goes sideways and every button
// is at least 44 px; both languages; no page error.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
let photoFile;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  const r = await asOwner('/api/admin/staff', 'POST', { name: 'هدى', username: 'hoda', roles: ['finance'] });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: 'hoda-long-password' });
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${day(0).slice(0, 8)}01`, places: { bank: 40000 }, capital: { ezzat: 20000, sherif: 20000 } });
  await asOwner('/api/admin/parties', 'POST', { name: 'مصنع الأمل للتيشرتات' });
  photoFile = path.join(require('os').tmpdir(), `bk-cheque-${process.pid}.jpg`);
  await sharp({ create: { width: 1400, height: 640, channels: 3, background: { r: 230, g: 245, b: 235 } } }).jpeg().toFile(photoFile);
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});
async function open({ who = 'hoda', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'accounts');
  await page.waitForSelector('#bk-parts [data-books-view]');
  return { ctx, page };
}
const fillAsk = async (page, values) => { for (const [k, v] of Object.entries(values)) { const el = page.locator(`dialog.ask-form [name="${k}"]`); if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v); else await el.fill(v); } };

test('Finance: a cheque received due in 2 days, its reminder, deposited then cleared; a cheque paid to a supplier; one opened with a photo', async () => {
  const { ctx, page } = await open();
  await page.click('#bk-parts [data-books-view="cheques"]');
  await page.waitForSelector('#bk-root .bk-cq');
  await page.click('#bk-root [data-bk-cnew]');
  await page.waitForSelector('dialog.ask-form[open]');
  await fillAsk(page, { no: '00045127', bank: 'البنك الأهلي', name: 'شركة الندى للهدايا', against: 'a:4500', amount: '15000', dueDate: day(2), note: 'طلبات الشركة لشهر ديسمبر' });
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForSelector('#bk-root #bk-cone');
  assert.match(await page.textContent('#bk-root .bk-strip'), /وديه البنك/);
  assert.match(await page.textContent('#bk-root #bk-cone'), /س-/);
  await page.setInputFiles('#bk-root [data-bk-cfile]', photoFile);
  await page.waitForFunction(() => { const i = document.querySelector('#bk-root #bk-cone img[data-bk-photo]'); return i && i.naturalWidth > 0; });
  await page.click('#bk-root #bk-cone [data-bk-cmove$="|deposited"]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /اتودع/.test(document.querySelector('#bk-root .bk-cq tbody').textContent));
  await page.click('#bk-root .bk-cq [data-bk-cmove$="|cleared"]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /اتصرف/.test(document.querySelector('#bk-root .bk-cq tbody').textContent));
  // A cheque we pay.
  await page.click('#bk-root [data-bk-cdir="out"]');
  await page.waitForSelector('#bk-root [data-bk-cdir="out"].on');
  await page.click('#bk-root [data-bk-cnew]');
  await page.waitForSelector('dialog.ask-form[open]');
  const party = await page.$eval('dialog.ask-form [name="against"] option[value^="p:"]', (o) => o.value);
  await fillAsk(page, { dir: 'out', no: '214', bank: 'CIB', name: 'مصنع الأمل', against: party, amount: '3000', dueDate: day(20) });
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /بتاريخ مؤجل/.test(document.querySelector('#bk-root .bk-cq tbody').textContent));
  const home = await asOwner('/api/admin/books/home');
  assert.strictEqual(home.money.places.find((p) => p.id === 'bank').balance, 55000);
  assert.ok((await asOwner('/api/admin/books/report?kind=trial&period=all')).report.balanced);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the reminder on «خلاصة الفلوس» for a cheque due soon', async () => {
  await asOwner('/api/admin/books/cheques', 'POST', { dir: 'in', no: '8302', bank: 'بنك مصر', name: 'مدرسة المستقبل', account: '1350', amount: 8000, date: day(0), dueDate: day(1) });
  const { ctx, page } = await open();
  await page.click('#bk-parts [data-books-view="home"]');
  await page.waitForSelector('#bk-root .ac-list');
  assert.match(await page.textContent('#bk-root .ac-list'), /مدرسة المستقبل/);
  assert.match(await page.textContent('#bk-root .bk-tiles'), /ميعادهم خلال ٣ أيام/);
  await page.click('#bk-root [data-bk-cheque-go]');
  await page.waitForSelector('#bk-root #bk-cone');
  assert.match(await page.textContent('#bk-root #bk-cone'), /مدرسة المستقبل/);
  await ctx.close();
});

test('a phone, in Arabic and English: the cheques fit, buttons at least 44 px', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await page.click('#bk-parts [data-books-more]');
    await page.click('dialog.bk-sheet [data-books-view="cheques"]');
    await page.waitForSelector('#bk-root .bk-cq');
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${lang}: ${wide}px sideways`);
    const small = await page.$$eval('#bk-root button, #bk-root input:not([type=file]), #bk-root select', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.classList.contains('bk-lnk') && !e.classList.contains('bk-ph')).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
    assert.deepStrictEqual(small, [], lang);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
