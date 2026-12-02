'use strict';

// «الدفاتر» stage 4 in the browser against a real server (public/js/admin-books-payroll.js; pictures acc-5 and
// acc-5-payslip-phone): Management adds a person paid by the day from the dialog, gives an advance over 3 months (its
// months shown before saving), types the days, approves the month and pays everyone; the payslip button opens WhatsApp
// with the signed link; a person whose login is linked sees «مرتبي» on «اليوم» with only their own payslip and downloads
// the PDF; Finance has no «المرتبات» tab; on a phone nothing goes sideways and every button is at least 44 px; both
// languages; no page error.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer, goTab } = require('./helpers');

let srv;
let browser;
let token;
let ahmedId;
const post = (url, body) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const asOwner = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const member = async (name, username, roles) => {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password` });
  return r.id;
};

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
  await member('هدى', 'hoda', ['finance']);
  ahmedId = await member('أحمد فوزي', 'ahmed', ['operations']);
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${day(0).slice(0, 8)}01`, places: { cash: 50000 }, capital: { ezzat: 25000, sherif: 25000 } });
  await asOwner('/api/admin/books/employees', 'POST', { name: 'كريم عادل', job: 'التشغيل', pay: { kind: 'monthly', base: 6000 } });
  await asOwner('/api/admin/books/employees', 'POST', { name: 'أحمد فوزي', job: 'التوصيل', staffId: ahmedId, pay: { kind: 'monthly', base: 5000 } });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});
async function open({ who = 'owner', width = 1366, lang = 'ar', books = true } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true } : {}), acceptDownloads: true });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  if (who !== 'owner') await page.fill('#username', who);
  await page.fill('#password', who === 'owner' ? 'secret' : `${who}-long-password`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  if (books) {
    await goTab(page, 'accounts');
    await page.waitForSelector('#bk-parts [data-books-view]');
  }
  return { ctx, page };
}
const fillAsk = async (page, values) => { for (const [k, v] of Object.entries(values)) { const el = page.locator(`dialog.ask-form [name="${k}"]`); if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v); else await el.fill(v); } };

test('Management: a person paid by the day, an advance over 3 months, the days typed, the month approved and paid, the payslip by WhatsApp', async () => {
  const { ctx, page } = await open();
  await page.click('#bk-parts [data-books-view="payroll"]');
  await page.waitForSelector('#bk-root .bk-pr');
  await page.click('#bk-root .bk-acts [data-bk-pemp]');
  await page.waitForSelector('dialog.ask-form[open]');
  await fillAsk(page, { name: 'محمود رجب', job: 'التشطيب', kind: 'daily', amount: '250', phone: '01012345678' });
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForFunction(() => /محمود رجب/.test(document.querySelector('#bk-root .bk-pr tbody').textContent));
  // The advance: its three months show before it is saved.
  await page.selectOption('#bk-root [data-bk-pa="employeeId"]', { label: 'كريم عادل' });
  await page.fill('#bk-root [data-bk-pa="amount"]', '3000');
  await page.check('#bk-root input[name="bk-pplan"][value="months"]');
  await page.waitForFunction(() => /١٬?٠٠٠|1,?000/.test(document.querySelector('#bk-root .bk-way.on small').textContent));
  await page.click('#bk-root [data-bk-padv] button[type=submit]');
  await page.waitForFunction(() => !document.querySelector('#bk-root [data-bk-pa="amount"]').value);
  const karim = (await asOwner('/api/admin/books/payroll')).lines.find((l) => l.name === 'كريم عادل');
  assert.deepStrictEqual([karim.advancesLeft, karim.advances[0].schedule.length, karim.advances[0].schedule[0].amount], [3000, 3, 1000]);
  // The days, typed in the table, kept as a draft.
  const mahmoud = (await asOwner('/api/admin/books/payroll')).employees.find((e) => e.name === 'محمود رجب').id;
  await page.fill(`#bk-root [data-bk-pt="${mahmoud}|units"]`, '24');
  await page.waitForFunction(() => /٦٬?٠٠٠|6,?000/.test([...document.querySelectorAll('#bk-root .bk-pr tbody tr')].find((tr) => /محمود/.test(tr.textContent)).textContent), null, { timeout: 5000 });
  await page.click('#bk-root [data-bk-papprove]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForSelector('#bk-root [data-bk-ppayall]');
  await page.click('#bk-root [data-bk-ppayall]');
  await page.waitForSelector('dialog.ask-form[open]');
  await page.click('dialog.ask-form [value="ok"]');
  await page.waitForSelector('#bk-root .bk-pr tfoot .na-tag.green');
  const d = await asOwner('/api/admin/books/payroll');
  assert.strictEqual(d.status, 'approved');
  assert.strictEqual(d.totals.left, 0);
  assert.strictEqual(d.lines.find((l) => l.name === 'محمود رجب').base, 6000);
  // The payslip: WhatsApp opens with the signed link.
  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await page.click(`#bk-root [data-bk-pslip="${mahmoud}"]`);
  await page.waitForFunction(() => window.__opened.length === 1);
  const wa = await page.evaluate(() => window.__opened[0]);
  assert.match(wa, /^https:\/\/wa\.me\/201012345678\?text=/);
  const link = /https?:\/\/\S+\/api\/admin\/payslip\?t=[\w.-]+/.exec(decodeURIComponent(wa.split('text=')[1]))[0];
  const pdf = await fetch(`${srv.base}${new URL(link).pathname}${new URL(link).search}`);
  assert.strictEqual(pdf.headers.get('content-type'), 'application/pdf');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('«مرتبي»: the person sees only their own payslip on «اليوم» and downloads the PDF; Finance has no «المرتبات»', async () => {
  const { ctx, page } = await open({ who: 'ahmed', width: 360, books: false });
  await page.waitForSelector('[data-bk-today-slips]:not([hidden]) [data-bk-myslips]');
  await page.click('[data-bk-myslips]');
  await page.waitForSelector('dialog.bk-mysheet[open]');
  const txt = await page.textContent('dialog.bk-mysheet');
  assert.match(txt, /٥٬?٠٠٠|5,?000/);
  assert.ok(!/كريم|محمود/.test(txt), 'nobody else\'s pay');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('dialog.bk-mysheet [data-bk-myslip-pdf]')]);
  assert.match(dl.suggestedFilename(), /^payslip-\d{4}-\d{2}\.pdf$/);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 1, `${wide}px sideways`);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
  const fin = await open({ who: 'hoda' });
  assert.ok(!(await fin.page.$$eval('#bk-parts [data-books-view]', (els) => els.map((e) => e.dataset.booksView))).includes('payroll'));
  assert.strictEqual(await fin.page.$('[data-bk-today-slips]:not([hidden]) [data-bk-myslips]'), null);
  await fin.ctx.close();
});

test('a phone, in Arabic and English: the payroll fits, buttons at least 44 px', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await page.click('#bk-parts [data-books-more]');
    await page.click('dialog.bk-sheet [data-books-view="payroll"]');
    await page.waitForSelector('#bk-root .bk-pr');
    await page.waitForTimeout(300);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${lang}: ${wide}px sideways`);
    const small = await page.$$eval('#bk-root button, #bk-root input:not([type=file]):not([type=radio]), #bk-root select', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && !e.classList.contains('bk-lnk')).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)}`));
    assert.deepStrictEqual(small, [], lang);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
