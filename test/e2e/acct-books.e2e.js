'use strict';

// «الدفاتر» stage 1 in the browser against a real server (public/js/admin-books.js; pictures acc-1, acc-7, acc-8):
// Management sees the second row inside «الحسابات», the «حدد تاريخ بداية الدفاتر» card before a start date, enters the
// opening balances in «إعداد الدفاتر» (refused while unbalanced, saved once balanced), and «خلاصة الفلوس» then shows the
// money; a monthly expense is confirmed from «مستني منك»; the reports open an account down to its lines; row 1 and
// row 2 never both have a tab chosen; Finance sees the books but not the setup; Operations has no «الحسابات»; on a
// phone (360 px) nothing goes sideways and every button is at least 44 px; both languages; no page error.
// BOOKS_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.BOOKS_SHOTS || '';
let srv;
let browser;
let token;
const post = (url, body, tk) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

async function addMember(username, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name: username, username, roles });
  const setup = new URL(r.setupLink).searchParams.get('setup');
  await post('/api/admin/setup', { token: setup, password: `${username}-long-password` });
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await addMember('hoda', ['finance']);
  await addMember('omar', ['operations']);
  // Rent repeats every month on the 1st: it waits in «مستني منك» once the books start.
  const setup = await asOwner('/api/admin/books/setup');
  await asOwner('/api/admin/books/categories', 'PUT', { categories: setup.categories.map((c) => (c.id === 'rent' ? { ...c, monthly: { amount: 1200, day: 1, placeId: 'cash' } } : c)) });
  await asOwner('/api/admin/expenses', 'POST', { date: today, amount: 300, category: 'marketing', description: 'إعلان إنستجرام', placeId: 'cash' });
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
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
const books = async (page, view) => {
  await page.click(`#bk-parts [data-books-view="${view}"]`);
  await page.waitForSelector(`#bk-root:not([hidden]) .bk-leadbox`); // (#186: on a phone the lead itself waits behind «ⓘ»)
};
/** Nothing sideways, and every button and box in the books at least 44 px tall on a phone. */
async function phoneChecks(page, where) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${where}: ${wide}px sideways`);
  const small = await page.$$eval('#bk-root button:not([hidden]), #bk-root input:not([type=hidden]), #bk-root select, #bk-parts button', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.classList.contains('bk-lnk') && !e.classList.contains('bk-src')).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepStrictEqual(small, [], `${where}: under 44 px`);
}

test('Management: no start date yet, the opening refused while unbalanced, then saved; the home shows the money', async () => {
  const { ctx, page } = await open();
  await goTab(page, 'accounts');
  await page.waitForSelector('#bk-parts [data-books-view="home"]');
  assert.deepStrictEqual(await page.$$eval('#bk-parts [data-books-view]', (els) => els.map((e) => e.dataset.booksView)), ['home', 'boxes', 'receipts', 'cheques', 'payroll', 'partners', 'reports', 'setup']);
  assert.match(await page.textContent('#bk-parts [data-books-view="setup"]'), /الإدارة بس/);
  await books(page, 'home');
  await page.waitForSelector('#bk-root .bk-start');
  assert.match(await page.textContent('#bk-root .bk-start'), /حدد تاريخ بداية الدفاتر/);
  // Row 1 steps aside: none of its tabs chosen, its parts hidden.
  assert.strictEqual(await page.locator('#acc-parts .acc-part.on').count(), 0);
  assert.ok(await page.locator('#acc-overview').isHidden());
  await page.click('#bk-root .bk-start [data-books-go="setup"]');
  await page.waitForSelector('#bk-root .bk-opening');
  await page.fill('#bk-start', `${today.slice(0, 8)}01`);
  await page.dispatchEvent('#bk-start', 'change');
  await page.fill('#bk-root [data-bk-open="place-cash"]', '١٠٬٠٠٠');
  await page.fill('#bk-root [data-bk-open="capital-ezzat"]', '4000');
  await page.waitForFunction(() => /مش متوازن/.test(document.getElementById('bk-balance').textContent));
  await page.click('#bk-root [data-bk-open-save]');
  await page.waitForSelector('.toast, [role=status].toast, #toast', { timeout: 5000 }).catch(() => {});
  assert.strictEqual(JSON.parse(await (await fetch(`${srv.base}/api/admin/books/setup`, { headers: { Authorization: `Bearer ${token}` } })).text()).startDate, null, 'not saved while unbalanced');
  await page.fill('#bk-root [data-bk-open="capital-ezzat"]', '5000');
  await page.fill('#bk-root [data-bk-open="capital-sherif"]', '5000');
  await page.waitForFunction(() => /✓/.test(document.getElementById('bk-balance').textContent));
  await shot(page, 'setup-1366-ar');
  await page.click('#bk-root [data-bk-open-save]');
  await page.waitForFunction(() => /متحفظة/.test((document.querySelector('#bk-root .bk-opening .na-note') || {}).textContent || ''));
  await books(page, 'home');
  await page.waitForSelector('#bk-root .bk-tiles');
  const cash = await page.textContent('#bk-root .ac-places .na-num:first-child b');
  assert.match(cash, /٩٬٧٠٠/, 'the opening 10,000 less the ad 300');
  assert.match(await page.textContent('#bk-root .ac-menu'), /ميزان المراجعة متوازن/);
  // The monthly rent waits; confirming it records it as an expense.
  await page.waitForSelector('#bk-root [data-bk-confirm]');
  await page.click('#bk-root [data-bk-confirm]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => !document.querySelector('#bk-root [data-bk-confirm]'));
  await shot(page, 'home-1366-ar');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the reports: the four tabs, a line opened down to its records, the trial balance balanced; row 1 back', async () => {
  const { ctx, page } = await open();
  await goTab(page, 'accounts');
  await books(page, 'reports');
  await page.waitForSelector('#bk-root [data-bk-report="income"].on');
  await page.click('#bk-root [data-bk-acc="6400"]');
  await page.waitForSelector('#bk-root .bk-drill');
  assert.match(await page.textContent('#bk-root .bk-drill'), /إعلان إنستجرام/);
  assert.match(await page.textContent('#bk-root .bk-drill'), /مصروف/);
  await page.click('#bk-root [data-bk-report="trial"]');
  await page.waitForSelector('#bk-root .bk-tb');
  assert.match(await page.textContent('#bk-root .ac-balance'), /متوازن/);
  await page.click('#bk-root [data-bk-report="balance"]');
  await page.waitForSelector('#bk-root .ac-st tr.big');
  assert.match(await page.textContent('#bk-root .ac-st tr.big'), /✓/);
  await shot(page, 'reports-1366-ar');
  // Back to row 1: the books step aside, the expenses show.
  await page.click('#acc-parts [data-acc-view="expenses"]');
  await page.waitForSelector('#acc-expenses:not([hidden])');
  assert.ok(await page.locator('#bk-root').isHidden());
  assert.strictEqual(await page.locator('#bk-parts .acc-part.on').count(), 0);
  // The expense category comes from the data list, with its name.
  assert.ok(await page.locator('#exp-cat option[value="hospitality"]').count());
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Finance sees the home and the reports, never the setup; Operations has no «الحسابات»', async () => {
  const fin = await open({ who: 'hoda' });
  await goTab(fin.page, 'accounts');
  await fin.page.waitForSelector('#bk-parts [data-books-view]');
  assert.deepStrictEqual(await fin.page.$$eval('#bk-parts [data-books-view]', (els) => els.map((e) => e.dataset.booksView)), ['home', 'boxes', 'receipts', 'cheques', 'reports']);
  await books(fin.page, 'home');
  await fin.page.waitForSelector('#bk-root .bk-tiles');
  assert.strictEqual(await fin.page.locator('#bk-root [data-books-go="setup"]').count(), 0);
  assert.deepStrictEqual(fin.page.errors, []);
  await fin.ctx.close();
  const ops = await open({ who: 'omar' });
  assert.strictEqual(await ops.page.locator('#na-nav [data-tab="accounts"]').count() && await ops.page.locator('#na-nav [data-tab="accounts"]').isVisible(), false);
  await ops.ctx.close();
});

test('a phone, in Arabic and English: nothing sideways, buttons at least 44 px, three tabs (or two) then «المزيد»', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await goTab(page, 'accounts');
    await page.waitForSelector('#bk-parts [data-books-view]');
    // (#229 point 4: three tabs and «المزيد» on one line; two when three don't fit in the language.)
    const shown = await page.$$eval('#bk-parts [data-books-view]', (els) => els.map((e) => e.dataset.booksView));
    assert.ok(['home,receipts,reports', 'home,reports'].includes(shown.join()), shown.join());
    assert.strictEqual(await page.locator('#bk-parts [data-books-more]').count(), 1);
    for (const v of ['home', 'reports', 'setup']) {
      if (v === 'setup') {
        await page.click('#bk-parts [data-books-more]');
        await page.click('dialog.bk-sheet [data-books-view="setup"]');
        await page.waitForSelector('#bk-root .bk-opening');
      } else await books(page, v);
      await page.waitForTimeout(300);
      await phoneChecks(page, `${lang} ${v}`);
      await shot(page, `${v}-360-${lang}`);
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('every tab one after another, both ways: each draws only with its own data (no page error)', async () => {
  const { ctx, page } = await open();
  await goTab(page, 'accounts');
  await page.waitForSelector('#bk-parts [data-books-view]');
  const views = await page.$$eval('#bk-parts [data-books-view]', (els) => els.map((e) => e.dataset.booksView));
  assert.strictEqual(views.length, 8);
  for (const v of [...views, ...[...views].reverse()]) {
    await page.click(`#bk-parts [data-books-view="${v}"]`);
    await page.waitForFunction((x) => document.querySelector(`#bk-parts [data-books-view="${x}"].on`) && document.querySelector('#bk-root .bk-lead'), v);
    await page.waitForTimeout(150);
  }
  // (Quickly, without waiting for each tab's data: a late answer must not draw over the next tab.)
  for (const v of ['payroll', 'cheques', 'partners', 'boxes', 'payroll', 'receipts']) await page.click(`#bk-parts [data-books-view="${v}"]`);
  // (c7 #210: the last tab drawn, and every answer in, instead of 1.5 s; a late answer would draw over it.)
  await page.waitForFunction(() => /إيصال/.test((document.querySelector('#bk-root .bk-lead') || {}).textContent || ''));
  await page.waitForLoadState('networkidle');
  assert.match(await page.textContent('#bk-root .bk-lead'), /إيصال/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
