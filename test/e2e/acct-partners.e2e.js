'use strict';

// «الدفاتر» stage 5 in the browser against a real server (public/js/admin-books-partners.js and the setup's new parts;
// pictures acc-6 and acc-8): Management types a machine into the opening (still balanced), adds a new machine paid
// from the cash box, records a partner's drawing, sees both partners' balances add up; the year close card; «ابدأ
// الدفاتر من جديد» stays off until the word is typed, then wipes (a backup first) and the opening opens empty; Finance
// has no «الشركاء والأصول»; on a phone nothing goes sideways and every button is at least 44 px; both languages.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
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
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${day(0).slice(0, 8)}01`, places: { cash: 40000 }, capital: { ezzat: 20000, sherif: 20000 } });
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
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'accounts');
  await page.waitForSelector('#bk-parts [data-books-view]');
  return { ctx, page };
}
const fillAsk = async (page, values) => { for (const [k, v] of Object.entries(values)) { const el = page.locator(`dialog.ask-form [name="${k}"]`); if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v); else await el.fill(v); } };

test('Management: a machine in the opening, a new machine, a drawing; the partners\' balances add up to their share', async () => {
  const { ctx, page } = await open();
  await page.click('#bk-parts [data-books-view="setup"]');
  await page.waitForSelector('#bk-root .bk-mach');
  await page.click('#bk-root [data-bk-mach-add]');
  await page.fill('#bk-root [data-bk-mach="0|name"]', 'ماكينة طباعة DTF');
  await page.fill('#bk-root [data-bk-mach="0|cost"]', '60000');
  await page.fill('#bk-root [data-bk-mach="0|years"]', '5');
  await page.fill('#bk-root [data-bk-mach="0|spent"]', '1000');
  assert.match(await page.textContent('#bk-root [data-bk-mach-val="0"]'), /٥٩/);
  assert.match(await page.textContent('#bk-balance'), /مش متوازن/);
  await page.fill('#bk-root [data-bk-open="capital-ezzat"]', '49500');
  await page.fill('#bk-root [data-bk-open="capital-sherif"]', '49500');
  assert.match(await page.textContent('#bk-balance'), /متوازن/);
  await page.click('#bk-root [data-bk-open-save]');
  let setup = null;
  for (let i = 0; i < 50 && !(setup && setup.machines.length); i++) { await page.waitForTimeout(100); setup = await asOwner('/api/admin/books/setup'); }
  assert.strictEqual(setup.machines.length, 1);
  // «الشركاء والأصول».
  await page.click('#bk-parts [data-books-view="partners"]');
  await page.waitForSelector('#bk-root .ac-partner');
  await page.click('#bk-root [data-bk-asset-new]');
  await page.waitForSelector('dialog.ask-form[open]');
  await fillAsk(page, { name: 'لابتوب وطابعة المكتب', cost: '24000', years: '4', from: 'p:cash' });
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /لابتوب/.test(document.querySelector('#bk-root .bk-pa-tab tbody').textContent));
  await page.click('#bk-root [data-bk-pa-move="drawings|ezzat"]');
  await page.waitForSelector('dialog.ask-form[open]');
  await fillAsk(page, { amount: '3000', placeId: 'cash' });
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /سحب منه/.test(document.querySelector('#bk-root .ac-partner').textContent));
  const p = await asOwner('/api/admin/books/partners');
  assert.ok(Math.abs(p.partners.reduce((n, x) => n + x.balance, 0) - p.equity) < 0.01);
  assert.strictEqual(p.assets.length, 2);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«ابدأ الدفاتر من جديد»: off until the word is typed; then a backup first, the books wiped, the opening empty; Finance has no partners tab', async () => {
  const { ctx, page } = await open();
  await page.click('#bk-parts [data-books-view="setup"]');
  await page.waitForSelector('#bk-root .bk-restart');
  assert.ok(await page.isDisabled('#bk-root [data-bk-restart]'));
  await page.fill('#bk-re-word', 'ابدأ');
  assert.ok(await page.isDisabled('#bk-root [data-bk-restart]'));
  await page.fill('#bk-re-word', 'ابدأ من جديد');
  assert.ok(!(await page.isDisabled('#bk-root [data-bk-restart]')));
  await page.click('#bk-root [data-bk-restart]');
  await page.waitForFunction(() => document.querySelector('#bk-re-word') && document.querySelector('#bk-re-word').value === '', null, { timeout: 15000 });
  const s = await asOwner('/api/admin/books/setup');
  assert.strictEqual(s.startDate, null);
  assert.deepStrictEqual(s.machines, []);
  const backups = await asOwner('/api/admin/backups');
  assert.ok(backups.backups.length >= 1, 'a backup was made');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  const fin = await open({ who: 'hoda' });
  assert.ok(!(await fin.page.$$eval('#bk-parts [data-books-view]', (els) => els.map((e) => e.dataset.booksView))).includes('partners'));
  await fin.ctx.close();
});

test('a phone, in Arabic and English: the partners page fits, buttons at least 44 px', async () => {
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${day(0).slice(0, 8)}01`, places: { cash: 40000 }, capital: { ezzat: 20000, sherif: 20000 } });
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await page.click('#bk-parts [data-books-more]');
    await page.click('dialog.bk-sheet [data-books-view="partners"]');
    await page.waitForSelector('#bk-root .ac-partner');
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${lang}: ${wide}px sideways`);
    const small = await page.$$eval('#bk-root button, #bk-root input, #bk-root select', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.classList.contains('bk-lnk')).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
    assert.deepStrictEqual(small, [], lang);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
