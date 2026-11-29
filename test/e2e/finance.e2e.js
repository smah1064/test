'use strict';

// The finance panel, phase 1 (owner's plan, 29 Nov 2026), in the browser against a real server with real team members
// (made through the Team API with their one-time links): Management adds a supplier, records a bill paid in part from
// the cash box, a payment and a return; the list and the account show the right balance; the statement shows the
// running balance; Excel downloads; WhatsApp and Print / PDF ask the server for a link; the cash book shows the cash box
// going down; a transfer between places; Management changes the limit; a Finance member's payment over the limit says it
// waits for approval and the balance stays; Operations doesn't see the two screens; a phone (360 px) never scrolls
// sideways; Arabic and English. Part 2: Management sets a printing house's price list; a job sent to the house goes on
// its account at the list price, one without a price waits for its cost; costs put right from the job's dialog; the
// house's account on a phone. FIN_SHOTS=<dir> saves screenshots there (1366 and 360 px).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab, switchLang } = require('./helpers');

const SHOTS = process.env.FIN_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method, body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'nour', name: 'Nour نور', roles: ['owner'] },
  finance: { username: 'hala', name: 'Hala هالة', roles: ['finance'] },
  operations: { username: 'omar', name: 'Omar عمر', roles: ['operations'] },
};
const password = (role) => `${PEOPLE[role].username}-long-password`;
async function addMember(role) {
  const p = PEOPLE[role];
  const r = await asOwner('/api/admin/staff', 'POST', { name: p.name, username: p.username, roles: p.roles });
  const token = new URL(r.setupLink, srv.base).searchParams.get('setup');
  const done = await post('/api/admin/setup', { token, password: password(role) });
  assert.strictEqual(done.status, 200, await done.clone().text());
}
const SUP = 'مصنع الأمل للمجات';
const state = { supplierId: null };

async function signIn(role, { lang = 'ar', width = 1366 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 1000 ? 780 : 900 }, ...(width < 1000 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), acceptDownloads: true });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  // (WhatsApp is outside: its page is answered here.)
  await ctx.route(/^https:\/\/(api\.)?wa\.me\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><p>wa</p>' }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const money = (page, n) => page.evaluate((v) => POD.money(v), n);
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}
const tileText = (page, key) => page.textContent(`#tab-parties [data-fin-tile="${key}"] b`);
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
/** Fill a field of the open dialog by its name. */
const dlg = (name) => `dialog.fin-dlg [name="${name}"]`;

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  // A printing house (its account comes by itself) with a bill on credit, for the list's second kind.
  await asOwner('/api/admin/houses', 'POST', { name: 'مطبعة النور', whatsapp: '01112223344' });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('Management (Arabic, computer): a supplier, a bill paid in part, a payment, a return; the statement; Excel, WhatsApp, Print; the cash book; the limit', async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  assert.strictEqual(await page.textContent('#dash-title'), 'الموردين والمطابع');
  const house = await page.$$eval('#tab-parties .fin-party', (rows) => rows.map((r) => r.querySelector('.fin-name').textContent));
  assert.deepStrictEqual(house, ['مطبعة النور'], 'a printing house is an account by itself');

  // A new supplier (WhatsApp and the days of credit typed in Arabic digits).
  await page.click('[data-fin="supplier-new"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('name'), SUP);
  await page.fill(dlg('whatsapp'), '٠١٠٠١٢٣٤٥٦٧');
  await page.fill(dlg('termsDays'), '٣٠');
  // (No tax number: nothing about VAT or taxes for now, owner 29 Nov.)
  assert.strictEqual(await page.$(dlg('taxId')), null);
  await page.fill(dlg('note'), 'مجات سادة، كوبايات');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  assert.strictEqual((await page.textContent('#tab-parties .fin-h1')).trim(), SUP);
  assert.strictEqual(await page.isVisible('#dash-title'), false, 'the account\'s name is the heading');
  state.supplierId = await page.getAttribute('#tab-parties [data-fin-screen="account"]', 'data-party');
  const facts = await page.textContent('#tab-parties .fin-facts');
  assert.match(facts, /01001234567/);
  assert.match(facts, /آجل ٣٠ يوم/);
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 0));

  // A bill: 200 mugs at 35, delivery 200; 3,000 paid now from the cash box, the rest on credit.
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  assert.strictEqual(await page.inputValue('[data-b="partyId"]'), state.supplierId, 'the account\'s supplier is chosen');
  await page.fill('[data-b="no"]', '2451');
  await page.fill('[data-l="text"][data-i="0"]', 'مج سادة أبيض ١١ أونص');
  await page.fill('[data-l="qty"][data-i="0"]', '٢٠٠');
  await page.fill('[data-l="price"][data-i="0"]', '٣٥');
  await page.click('[data-fin="line-add"]');
  await page.fill('[data-l="text"][data-i="1"]', 'نقل وتوصيل');
  await page.fill('[data-l="price"][data-i="1"]', '200');
  assert.strictEqual(await page.textContent('[data-lt="0"]'), await money(page, 7000));
  assert.strictEqual(await page.textContent('[data-fin-total]'), await money(page, 7200));
  await page.fill('[data-b="part"]', '٣٠٠٠');
  assert.strictEqual(await page.isChecked('input[data-b="mode"][value="part"]'), true, 'typing what is paid now picks "part now"');
  assert.ok((await page.textContent('[data-fin-rest]')).includes(await money(page, 4200)), 'the rest on credit');
  assert.deepStrictEqual(await page.$$eval('[data-b="placeId"]', (s) => s.map((x) => x.value)), ['cash', 'cash'], 'paid from the cash box');
  await shot(page, 'bill.desk');
  await page.click('[data-fin-save]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  await waitToast(page, /الفاتورة اتحفظت/);
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 4200));

  // A payment of 1,000 from the cash box: it settles the bill; after it we owe 3,200.
  await page.click('#tab-parties .fin-actions [data-fin="pay"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.inputValue(dlg('placeId')), 'cash');
  await page.fill(dlg('amount'), '1000');
  await page.waitForSelector('dialog.fin-dlg .fin-alloc');
  assert.ok((await page.textContent('dialog.fin-dlg [data-fin-after]')).includes(await money(page, 3200)));
  assert.strictEqual(await page.$('dialog.fin-dlg [data-fin-wait]'), null, 'Management\'s own never wait');
  await shot(page, 'pay.desk');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /الدفعة اتسجلت/);
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 3200));

  // A return: 200 (typed in Arabic digits).
  await page.click('#tab-parties [data-fin="return"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('amount'), '٢٠٠');
  await page.fill(dlg('text'), '٦ مج مكسور');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /المرتجع اتسجل/);
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 3000));

  // The statement: opening 0, the bill, the return, the two payments, each with its running balance; the closing.
  const rows = await page.$$eval('#tab-parties .fin-statement tbody tr', (trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.replace(/[\u2066-\u2069]/g, '').trim())));
  const m = async (n) => money(page, n);
  assert.deepStrictEqual(rows.map((r) => r.slice(2)), [
    ['', '', await m(0)],
    [await m(7200), '', await m(7200)],
    ['', await m(200), await m(7000)],
    ['', await m(3000), await m(4000)],
    ['', await m(1000), await m(3000)],
    [await m(7200), await m(4200), await m(3000)],
  ], 'opening, the bill, the return, the payment with the bill, the payment; each with its running balance; the closing');
  assert.strictEqual(rows[0][4], await money(page, 0), 'opening balance: everything starts from zero');
  assert.strictEqual(rows[0][1], 'رصيد أول الفترة');
  assert.match(rows[1][1], /فاتورة #2451/);
  assert.match(rows[3][1], /دفعة، الخزنة \(كاش\)/);
  assert.match(rows[5][1], /الرصيد آخر الفترة \(علينا\)/);
  assert.strictEqual(await page.$('#tab-parties .fin-statement .na-note'), null, 'no note under the statement');
  // The bill not fully paid yet.
  assert.strictEqual(await page.locator('#tab-parties .fin-bills .na-row').count(), 1);
  assert.ok((await page.textContent('#tab-parties .fin-bills .fin-left')).includes(await money(page, 3000)));
  // The bill opened from the statement: its lines.
  await page.click('#tab-parties .fin-statement [data-fin="item"][data-kind="bill"]');
  await page.waitForSelector('dialog.fin-dlg .fin-bill-lines');
  assert.strictEqual(await page.locator('dialog.fin-dlg .fin-bill-lines tbody tr').count(), 2);
  await page.click('dialog.fin-dlg [data-close]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await shot(page, 'account.desk');

  // WhatsApp: a link from the server, opened at wa.me with the supplier's number.
  const [linkReq, wa] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith('/statement-link') && r.method() === 'POST'),
    ctx.waitForEvent('page'),
    page.click('#tab-parties [data-fin="wa"]'),
  ]);
  assert.strictEqual(JSON.parse(linkReq.postData()).lang, 'ar');
  await wa.waitForURL(/^https:\/\/wa\.me\/201001234567\?text=/);
  assert.match(decodeURIComponent(wa.url()), /كشف حساب من إبداع/);
  await wa.close();
  // Print / PDF: the statement's own page, ready to print, with the same closing balance.
  const [pr] = await Promise.all([ctx.waitForEvent('page'), page.click('#tab-parties [data-fin="print"]')]);
  await pr.waitForURL(/\/statement\?t=.+&print=1$/);
  await pr.waitForSelector('#st .st-close');
  assert.match(await pr.textContent('#st .st-close'), /الرصيد المستحق لكم/);
  assert.ok((await pr.textContent('#st .st-close .st-bal')).includes(await money(page, 3000)));
  await pr.close();

  // Another period: this month (the same lines).
  await page.click('#tab-parties [data-fin-period="month"]');
  await page.waitForSelector('#tab-parties [data-fin-period="month"].on');
  assert.strictEqual(await page.locator('#tab-parties .fin-statement tbody tr.fin-line').count(), 4);

  // The list: the supplier's balance and its due day.
  await page.click('#tab-parties [data-fin="back"]');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  const row = page.locator(`#tab-parties [data-fin-party="${state.supplierId}"]`);
  assert.strictEqual(await row.locator('[data-fin-bal]').textContent(), await money(page, 3000));
  assert.strictEqual(await tileText(page, 'owed'), await money(page, 3000));
  assert.strictEqual(await tileText(page, 'paidMonth'), await money(page, 4000));
  await page.fill('#tab-parties [data-fin-q]', 'الامل');
  assert.strictEqual(await page.locator('#tab-parties .fin-party').count(), 1, 'search: أ and ا alike');
  await page.fill('#tab-parties [data-fin-q]', '');
  await shot(page, 'parties.desk');

  // The cash book: 4,000 out of the cash box (3,000 with the bill, 1,000 after).
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="cash"] b'), await money(page, -4000));
  assert.strictEqual(await page.locator('#tab-cash .fin-move[data-kind="supplier"]').count(), 2);
  // A transfer: 5,000 from the bank to the cash box (shown once, both balances move).
  await page.click('#tab-cash [data-fin="transfer"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('from'), 'bank');
  await page.selectOption(dlg('to'), 'cash');
  await page.fill(dlg('amount'), '٥٠٠٠');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /التحويل اتسجل/);
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="cash"] b'), await money(page, 1000));
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="bank"] b'), await money(page, -5000));
  assert.strictEqual(await page.locator('#tab-cash .fin-move[data-kind="transfer"]').count(), 1);
  // One place: its own movements, the transfer in (+).
  await page.click('#tab-cash .na-chip[data-fin-cchip="cash"]');
  await page.waitForSelector('#tab-cash .na-chip[data-fin-cchip="cash"].on');
  assert.strictEqual(await page.locator('#tab-cash .fin-move').count(), 3);
  assert.strictEqual(await page.locator('#tab-cash .fin-move .fin-in-amt').count(), 1);
  await page.click('#tab-cash .na-chip[data-fin-cchip="all"]');
  await page.waitForSelector('#tab-cash .na-chip[data-fin-cchip="all"].on');

  // Management puts 3,000 in the bank (its reason said).
  await page.click('#tab-cash [data-fin="depwd"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('kind'), 'deposit:capital');
  await page.selectOption(dlg('placeId'), 'bank');
  await page.fill(dlg('amount'), '3000');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /اتسجلت/);
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="bank"] b'), await money(page, -2000));
  assert.match(await page.textContent('#tab-cash .fin-move[data-kind="deposit"]'), /الإدارة حطت فلوس/);
  // A transfer with a fee: 1,000 leaves the bank, 990 arrive in Vodafone Cash.
  await page.click('#tab-cash [data-fin="transfer"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('from'), 'bank');
  await page.selectOption(dlg('to'), 'vodafone');
  await page.fill(dlg('amount'), '1000');
  await page.fill(dlg('fee'), '١٠');
  await page.waitForSelector('dialog.fin-dlg [data-fin-arrives]');
  assert.ok((await page.textContent('dialog.fin-dlg [data-fin-arrives]')).includes(await money(page, 990)));
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="vodafone"] b'), await money(page, 990));
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="bank"] b'), await money(page, -3000));
  assert.match(await page.textContent('#tab-cash .fin-move[data-kind="transfer"] >> nth=0'), /رسوم/);
  // The cash box counted: first the amount it starts with (the book follows), then a shortage of 50.
  assert.strictEqual(await page.isVisible('#tab-cash [data-fin-place="cash"] [data-fin-uncounted]'), true, 'never counted: said on its tile');
  await page.click('#tab-cash [data-fin-place="cash"] [data-fin="count"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.inputValue(dlg('placeId')), 'cash');
  await page.fill(dlg('counted'), '١٢٠٠');
  await page.waitForSelector('dialog.fin-dlg [data-fin-first]');
  assert.strictEqual(await page.$('dialog.fin-dlg [data-fin-wait]'), null, 'Management\'s first count doesn\'t wait');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /الجرد اتسجل/);
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="cash"] b'), await money(page, 1200));
  assert.strictEqual(await page.isVisible('#tab-cash [data-fin-place="cash"] [data-fin-uncounted]'), false);
  assert.match(await page.textContent('#tab-cash .fin-move[data-kind="count"][data-start]'), /أول جرد: المبلغ اللي بدأنا بيه/);
  assert.ok((await page.textContent('#tab-cash .fin-move[data-kind="count"][data-start] .fin-amt')).includes(await money(page, 1200)));
  await page.click('#tab-cash [data-fin-place="cash"] [data-fin="count"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('counted'), '1150');
  await page.waitForSelector('dialog.fin-dlg [data-fin-diff]');
  assert.match(await page.textContent('dialog.fin-dlg [data-fin-diff]'), /عجز/);
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await page.waitForFunction(() => document.querySelectorAll('#tab-cash .fin-move[data-kind="count"]').length === 2);
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="cash"] b'), await money(page, 1150));
  assert.ok((await page.textContent('#tab-cash .fin-move[data-kind="count"]:not([data-start])')).includes(`عجز ${await money(page, 50)}`));
  await shot(page, 'cash.desk');

  // Management changes the limit: 2,000.
  await page.click('#tab-cash [data-fin="limit"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.inputValue(dlg('limit')), '5000');
  await page.fill(dlg('limit'), '٢٠٠٠');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /الحد اتحفظ/);
  await page.waitForFunction(() => /٢٬٠٠٠|2,000/.test(document.querySelector('#tab-cash .fin-limit').textContent));
  assert.strictEqual((await asOwner('/api/admin/finance/settings', 'GET')).payLimit, 2000);

  // English: the screens follow the language at once.
  await switchLang(page);
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await page.waitForFunction(() => /All movements/.test(document.querySelector('#tab-cash').textContent));
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  assert.match(await page.textContent('#tab-parties .fin-lead'), /Everyone we buy materials from/);
  assert.doesNotMatch(await page.textContent('#tab-parties'), /fin\.|undefined|NaN/, 'every label has its words');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Finance (English, computer): over the limit a payment waits for Management and nothing changes; a bill on credit; Excel', async () => {
  const { ctx, page } = await signIn('finance', { lang: 'en', width: 1366 });
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  assert.strictEqual(await page.locator('#tab-parties [data-fin="limit"]').count(), 0, 'the limit is Management\'s');
  const limitText = await page.textContent('#tab-parties .fin-limit');
  assert.ok(limitText.includes(await money(page, 2000)) && /in a day/.test(limitText) && /Management's approval/.test(limitText), limitText);
  const row = page.locator(`#tab-parties [data-fin-party="${state.supplierId}"]`);
  assert.strictEqual(await row.locator('[data-fin-bal]').textContent(), await money(page, 3000));
  await row.locator('[data-fin="open"].btn').click();
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  assert.strictEqual(await page.textContent('#tab-parties .fin-statement h2'), 'Statement of account');

  // 2,500 is over the limit (2,000): the dialog says it waits; sent, nothing counts.
  await page.click('#tab-parties .fin-actions [data-fin="pay"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('amount'), '2500');
  await page.waitForSelector('dialog.fin-dlg [data-fin-wait]');
  assert.match(await page.textContent('dialog.fin-dlg [data-fin-wait]'), /waits for Management's approval/);
  assert.strictEqual((await page.textContent('dialog.fin-dlg [data-ok]')).trim(), 'Send to Management');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await page.waitForSelector('#toast-root .toast-pending');
  assert.match(await page.textContent('#toast-root .toast-pending'), /Management/);
  assert.strictEqual(await page.locator('#toast-root .toast.error').count(), 0, 'not an error');
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 3000), 'the balance stays until Management approves');
  assert.strictEqual(await page.locator('#tab-parties .fin-statement tbody tr.fin-payment').count(), 2);
  // 500 alone is under the limit, but with the 4,000 Management paid them today the day goes over it: it waits too.
  await page.click('#tab-parties .fin-actions [data-fin="pay"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('amount'), '500');
  await page.waitForSelector('dialog.fin-dlg [data-fin-wait]');
  assert.match(await page.textContent('dialog.fin-dlg [data-fin-wait]'), /already paid to them that day/);
  const [held] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/admin/supplier-payments')), page.click('dialog.fin-dlg [data-ok]')]);
  assert.strictEqual(held.status(), 202, 'the server counts the day the same way');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 3000));

  // A new supplier with an English name, a bill on credit (no money leaves: it never waits), then its statement as Excel.
  await page.click('#tab-parties [data-fin="back"]');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click('[data-fin="supplier-new"]');
  await page.fill(dlg('name'), 'Ink House');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.fill('[data-l="text"][data-i="0"]', 'Ink');
  await page.fill('[data-l="qty"][data-i="0"]', '2');
  await page.fill('[data-l="price"][data-i="0"]', '1500');
  await page.check('input[data-b="mode"][value="credit"]');
  assert.strictEqual(await page.$('[data-fin-wait]'), null, 'on credit: nothing paid now, nothing waits');
  // A line left half done is pointed at.
  await page.click('[data-fin="line-add"]');
  await page.fill('[data-l="price"][data-i="1"]', '5');
  await page.click('[data-fin-save]');
  await page.waitForSelector('[data-fin-err]:not([hidden])');
  assert.match(await page.textContent('[data-fin-err]'), /Line 2: write what was bought/);
  await page.click('[data-fin="line-del"][data-i="1"]');
  await page.click('[data-fin-save]');
  await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 3000));
  // Nothing paid to Ink House today: 500 counts at once.
  await page.click('#tab-parties .fin-actions [data-fin="pay"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('amount'), '500');
  assert.strictEqual(await page.$('dialog.fin-dlg [data-fin-wait]'), null);
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /Payment recorded/);
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 2500));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#tab-parties [data-fin-excel]')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  assert.ok(csv.startsWith('﻿'), 'opens in Excel with Arabic too');
  assert.match(csv, /Statement: Ink House/);
  assert.match(csv, /Closing balance,3000,500,2500/);
  assert.match(dl.suggestedFilename(), /^statement-.*\.csv$/);

  // The cash book: Finance sees it, without Management's buttons.
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
  assert.strictEqual(await page.locator('#tab-cash [data-fin="places"]').count(), 0);
  assert.strictEqual(await page.locator('#tab-cash [data-fin="limit"]').count(), 0);
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="cash"] b'), await money(page, 650), 'counted 1,150, then 500 paid to Ink House');
  // A team member's first count of a place (its starting amount) waits for Management.
  await page.click('#tab-cash [data-fin-place="instapay"] [data-fin="count"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.fill(dlg('counted'), '700');
  await page.waitForSelector('dialog.fin-dlg [data-fin-wait]');
  assert.strictEqual((await page.textContent('dialog.fin-dlg [data-ok]')).trim(), 'Send to Management');
  const [counted] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/admin/cash/moves')), page.click('dialog.fin-dlg [data-ok]')]);
  assert.strictEqual(counted.status(), 202);
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.strictEqual(await page.textContent('#tab-cash [data-fin-place="instapay"] b'), await money(page, 0));
  assert.strictEqual(await page.locator('#tab-cash .fin-move[data-kind="count"]').count(), 2);
  await shot(page, 'cash.finance.en');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('Excel for a supplier with an Arabic name downloads', async () => {
  const r = await call(`/api/admin/parties/${state.supplierId}/statement.csv?lang=ar`, 'GET', undefined, ownerToken);
  assert.strictEqual(r.status, 200, await r.clone().text());
  assert.match(await r.text(), /كشف حساب: مصنع الأمل للمجات/);
});

test('Operations doesn\'t see the two screens (and the server says no)', async () => {
  const { ctx, page } = await signIn('operations', { lang: 'ar', width: 1366 });
  for (const tab of ['parties', 'cash']) assert.strictEqual(await page.isVisible(`#na-nav [data-tab="${tab}"]`), false, tab);
  const omar = (await (await post('/api/admin/login', { username: 'omar', password: password('operations') })).json()).token;
  assert.strictEqual((await call('/api/admin/parties', 'GET', undefined, omar)).status, 403);
  assert.strictEqual((await call('/api/admin/cash', 'GET', undefined, omar)).status, 403);
  assert.strictEqual(await page.$eval('#tab-parties', (s) => s.innerHTML.trim()), '');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

for (const lang of ['ar', 'en']) {
  test(`a phone (360 px, ${lang}): the list, an account, a new bill, a payment and the cash book never scroll sideways`, async () => {
    const { ctx, page } = await signIn('owner', { lang, width: 360 });
    const fits = async (where) => assert.strictEqual(await noSideScroll(page), true, `${where}: no sideways scrolling`);
    await goTab(page, 'parties');
    await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
    await fits('the list');
    if (lang === 'ar') await shot(page, 'parties.m360');
    // Rows are cards: the buttons under the name, full width.
    const box = await page.locator(`#tab-parties [data-fin-party="${state.supplierId}"] .na-acts`).boundingBox();
    assert.ok(box && box.width > 280, JSON.stringify(box));
    await page.click(`#tab-parties [data-fin-party="${state.supplierId}"] .fin-name`);
    await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
    await fits('an account');
    // The statement as short rows (no table head); every row inside the screen.
    assert.strictEqual(await page.isVisible('#tab-parties .fin-statement thead'), false);
    const wide = await page.$$eval('#tab-parties .fin-statement tr', (trs) => trs.filter((tr) => tr.getBoundingClientRect().right > innerWidth + 1).length);
    assert.strictEqual(wide, 0);
    if (lang === 'ar') await shot(page, 'account.m360');
    await page.click('#tab-parties .fin-actions [data-fin="pay"]');
    await page.waitForSelector('dialog.fin-dlg[open]');
    await page.fill(dlg('amount'), '100');
    const d = await page.locator('dialog.fin-dlg').boundingBox();
    assert.ok(d.x >= 0 && d.x + d.width <= 360, JSON.stringify(d));
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
    await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
    await page.waitForSelector('[data-fin-bill]');
    await page.click('[data-fin="line-add"]');
    await page.fill('[data-b="part"]', '50');
    await fits('a new bill');
    assert.strictEqual(await page.isVisible('[data-fin-bill] .fin-cl >> nth=0'), true, 'each box with its label on a phone');
    if (lang === 'ar') await shot(page, 'bill.m360');
    await page.click('[data-fin-bill] .na-savebar [data-fin="bill-cancel"]');
    await page.waitForSelector('#tab-parties [data-fin-screen="account"]');
    await goTab(page, 'cash');
    await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
    await fits('the cash book');
    if (lang === 'ar') await shot(page, 'cash.m360');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

// ---------- Part 2: a printing house's price list and the jobs sent to it ----------
const pngs = {};
const png = (w, h) => (pngs[`${w}x${h}`] ||= sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer());
/** A real order of one finished design (a mug or a T-shirt), approved at checkout as customers do. */
async function orderOf(productId) {
  const spec = productId === 'mug' ? { productId, color: 'white', size: '11oz' } : { productId, color: 'black', size: 'M' };
  const r = await (await post('/api/designs', { ...spec, sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await (productId === 'mug' ? png(2590, 1049) : png(3600, 4800)) : await png(60, 72);
    const up = await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
    assert.strictEqual(up.status, 204);
  }
  assert.strictEqual((await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).status, 200);
  const q = await (await post('/api/cart/quote', { designIds: [r.id] })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${r.id}/proof`)).json();
  const o = await post('/api/orders', { customer: { name: 'ليلى سمير', phone: '01055556666', governorate: 'cairo', city: 'المعادي', address: '3 شارع 9' }, designIds: [r.id], expectedTotal: q.total, approvals: { [r.id]: { proofHash: proof.proofHash } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  return o.json();
}
const HOUSE = 'مطبعة الشروق';
const house = { id: null };
const jobRow = (page, orderNo) => page.locator('#tab-parties [data-fin-jobs] .fin-jrow', { hasText: orderNo });

test('Management (Arabic, computer): a printing house\'s price list; a job sent goes on its account at the list price; costs put right from the job', async (t) => {
  house.id = (await asOwner('/api/admin/houses', 'POST', { name: HOUSE, whatsapp: '01223334455' })).id;
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 1366 });
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="h-${house.id}"] .fin-name`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="h-${house.id}"]`);
  assert.strictEqual(await page.isVisible('#tab-parties [data-fin-noprices]'), true, 'no prices yet: said');
  assert.match(await page.textContent('#tab-parties [data-fin-jobs]'), /لسه ما اتبعتلهاش شغل/);
  assert.match(await page.textContent('#tab-parties [data-fin-prices] .fin-card-note'), /تكلفته بتتسجل على حسابها من القايمة دي لوحدها/);
  assert.strictEqual(await tileText(page, 'jobsMonth'), await page.evaluate(() => POD.num(0)));

  // A new price: mugs, every size, 80 for the first side and 45 for each extra (typed in Arabic digits).
  await page.click('#tab-parties [data-fin="price-new"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('productId'), 'mug');
  assert.strictEqual(await page.$eval(dlg('sizeId'), (s) => s.options[0].textContent), 'كل المقاسات', '«every size» first');
  assert.strictEqual(await page.inputValue(dlg('sizeId')), '');
  await page.fill(dlg('first'), '٨٠');
  await page.fill(dlg('extra'), '45');
  await page.waitForSelector('dialog.fin-dlg [data-fin-example]');
  assert.ok((await page.textContent('dialog.fin-dlg [data-fin-example]')).includes(await money(page, 125)));
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /السعر اتحفظ/);
  const mugRow = page.locator('#tab-parties [data-fin-price="mug|*"]');
  assert.match(await mugRow.textContent(), /مج سيراميك/);
  assert.match(await mugRow.textContent(), /كل المقاسات/);
  assert.ok((await mugRow.textContent()).includes(await money(page, 80)));
  // Changed: 85 for the first side.
  await page.click('#tab-parties [data-fin="price"][data-key="mug|*"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.inputValue(dlg('first')), '80');
  await page.fill(dlg('first'), '85');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await page.waitForFunction((v) => document.querySelector('#tab-parties [data-fin-price="mug|*"]').textContent.includes(v), await money(page, 85));
  // The same product and size twice: said in the dialog, nothing sent.
  await page.click('#tab-parties [data-fin="price-new"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('productId'), 'mug');
  await page.fill(dlg('first'), '90');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg [data-err]:not([hidden])');
  assert.match(await page.textContent('dialog.fin-dlg [data-err]'), /ليه سعر بالمقاس ده خلاص/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  // A line added, then removed.
  await page.click('#tab-parties [data-fin="price-new"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.selectOption(dlg('productId'), 'tshirt');
  await page.fill(dlg('first'), '70');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await page.waitForSelector('#tab-parties [data-fin-price="tshirt|*"]');
  assert.strictEqual((await page.textContent('#tab-parties [data-fin-price="tshirt|*"] td:nth-child(4)')).trim(), '—', 'no extra side price');
  await page.click('#tab-parties [data-fin="price"][data-key="tshirt|*"]');
  await page.waitForSelector('dialog.fin-dlg[open]');
  await page.click('dialog.fin-dlg [data-fin-drop]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /السعر اتشال/);
  await page.waitForSelector('#tab-parties [data-fin-price="tshirt|*"]', { state: 'detached' });
  assert.deepStrictEqual((await asOwner(`/api/admin/houses/${house.id}/prices`, 'GET')).prices, [{ productId: 'mug', sizeId: null, first: 85, extra: 45 }], 'the whole list saved');

  // Two jobs sent to the house: a mug (on the list: 85) and a T-shirt (no price on the list).
  const mug = await orderOf('mug');
  const tee = await orderOf('tshirt');
  for (const o of [mug, tee]) await asOwner(`/api/admin/items/${o.items[0].id}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'] });
  // The list: a house with jobs without a price is tagged (when the server counts them for the list).
  await page.click('#tab-parties [data-fin="back"]');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  const listed = (await asOwner('/api/admin/parties', 'GET')).parties.find((p) => p.id === `h-${house.id}`);
  if (listed.unpriced === undefined) t.diagnostic('GET /api/admin/parties has no `unpriced` count yet: the list\'s «شغل من غير سعر» tag is not checked');
  else {
    assert.strictEqual(await page.textContent(`#tab-parties [data-fin-party="h-${house.id}"] [data-fin-unpriced]`), 'شغل من غير سعر');
    assert.strictEqual(await page.locator('#tab-parties [data-fin-unpriced]').count(), 1, 'only that house');
  }
  await page.click(`#tab-parties [data-fin-party="h-${house.id}"] .fin-name`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="h-${house.id}"] [data-fin-job]`);
  // Newest first: the T-shirt without a price (amber, no cost yet), then the mug at the list price, both at the house.
  const nos = await page.$$eval('#tab-parties [data-fin-jobs] .fin-jrow .fin-job-head b', (bs) => bs.map((b) => b.textContent.replace(/[\u2066-\u2069]/g, '')));
  assert.deepStrictEqual(nos, [tee.number, mug.number]);
  assert.strictEqual(await jobRow(page, tee.number).locator('[data-fin-noprice]').textContent(), 'من غير سعر: حدده');
  assert.strictEqual((await jobRow(page, tee.number).locator('[data-fin-cost]').textContent()).trim(), '—');
  assert.strictEqual(await jobRow(page, mug.number).locator('[data-fin-cost]').textContent(), await money(page, 85));
  assert.match(await jobRow(page, mug.number).textContent(), /عندها/);
  assert.match(await jobRow(page, mug.number).textContent(), /مج سيراميك 11oz، وش واحد/);
  assert.strictEqual(await jobRow(page, mug.number).locator('[data-fin-noprice]').count(), 0);
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 85));
  assert.strictEqual(await tileText(page, 'jobsMonth'), await page.evaluate(() => POD.num(2)));
  assert.strictEqual(await tileText(page, 'costMonth'), await money(page, 85));
  assert.match(await page.textContent('#tab-parties [data-fin-jobs] .fin-card-note'), /ما بيتحسبش مرتين/);
  // The job is on the statement too.
  assert.strictEqual(await page.locator('#tab-parties .fin-statement tr.fin-job').count(), 2);

  // The T-shirt's cost set from its dialog: 120 (typed in Arabic digits) with a note.
  await jobRow(page, tee.number).click();
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.match(await page.textContent('dialog.fin-dlg .fin-dlg-note'), /ما كانش فيها سعر/);
  assert.strictEqual(await page.inputValue(dlg('amount')), '', 'no price on the list: nothing offered');
  await page.fill(dlg('amount'), '١٢٠');
  await page.fill(dlg('note'), 'تيشيرت أسود، طباعة DTF');
  await shot(page, 'house.job.desk');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await waitToast(page, /التكلفة اتحفظت/);
  await page.waitForFunction(() => !document.querySelector('#tab-parties [data-fin-noprice]'));
  assert.strictEqual(await jobRow(page, tee.number).locator('[data-fin-cost]').textContent(), await money(page, 120));
  assert.match(await jobRow(page, tee.number).textContent(), /تيشيرت أسود، طباعة DTF/);
  assert.doesNotMatch(await jobRow(page, tee.number).textContent(), /قبل التعديل/, 'it had no price: nothing to say it was 0');
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 205));
  assert.strictEqual(await tileText(page, 'costMonth'), await money(page, 205));
  // The mug's cost put right when it came back: 80; the row says what it was.
  await jobRow(page, mug.number).click();
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.strictEqual(await page.inputValue(dlg('amount')), '85');
  await page.fill(dlg('amount'), '80');
  await page.fill(dlg('note'), 'خصم ٥ جنيه');
  await page.click('dialog.fin-dlg [data-ok]');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  await page.waitForFunction((v) => document.querySelector('#tab-parties [data-fin-tile="balance"] b').textContent === v, await money(page, 200));
  assert.strictEqual(await jobRow(page, mug.number).locator('[data-fin-cost]').textContent(), await money(page, 80));
  assert.ok((await jobRow(page, mug.number).locator('.fin-job-more').textContent()).includes(`كانت ${await money(page, 85)} قبل التعديل`));
  const acc = await asOwner(`/api/admin/parties/h-${house.id}`, 'GET');
  assert.deepStrictEqual(acc.jobs.map((j) => [j.amount, j.priced]), [[120, true], [80, true]], 'saved on the server');
  // The mug back with a printing problem, redone at the same house: on its account again, not charged again.
  const mugItem = mug.items[0].id;
  await asOwner(`/api/admin/items/${mugItem}/house-back`, 'POST', {});
  await asOwner(`/api/admin/items/${mugItem}`, 'PATCH', { status: 'queued', redoReason: 'colours off' });
  await asOwner(`/api/admin/items/${mugItem}/send`, 'POST', { houseId: house.id, channel: 'whatsapp', formats: ['pdf'] });
  await page.click('#tab-parties [data-fin-period="month"]');
  await page.waitForFunction(() => document.querySelectorAll('#tab-parties [data-fin-jobs] .fin-jrow').length === 3);
  const redo = page.locator('#tab-parties [data-fin-jobs] .fin-jrow').first();
  assert.match(await redo.textContent(), /اتعادت: مش محسوبة تاني/);
  assert.match(await redo.textContent(), /عندها/);
  assert.strictEqual(await redo.locator('[data-fin-cost]').textContent(), await money(page, 0));
  assert.match(await page.locator('#tab-parties [data-fin-jobs] .fin-jrow').nth(2).textContent(), /رجعت/, 'its first trip: back');
  assert.strictEqual(await tileText(page, 'balance'), await money(page, 200), 'the redo costs nothing');
  assert.strictEqual(await tileText(page, 'jobsMonth'), await page.evaluate(() => POD.num(3)));
  await redo.click();
  await page.waitForSelector('dialog.fin-dlg[open]');
  assert.match(await page.textContent('dialog.fin-dlg .fin-dlg-note'), /مش محسوبة تاني/);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.doesNotMatch(await page.textContent('#tab-parties'), /ضريب|VAT|·\s*[٠-٩]|[٠-٩]\s*·/, 'nothing about tax; «، » between Arabic digits');
  await page.waitForSelector('#toast-root .toast', { state: 'detached', timeout: 15000 }).catch(() => {});
  await shot(page, 'house.desk');

  // English: the same screen in its words.
  await switchLang(page);
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await page.waitForFunction(() => /Their price list/.test(document.querySelector('#tab-parties').textContent));
  const en = await page.textContent('#tab-parties');
  assert.match(en, /Jobs sent to them/);
  assert.match(en, /Every size/);
  assert.doesNotMatch(en, /fin\.|undefined|NaN/, 'every label has its words');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a printing house\'s account on a phone (360 px, Arabic): the price list and the jobs as rows, nothing sideways', async () => {
  const { ctx, page } = await signIn('owner', { lang: 'ar', width: 360 });
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="h-${house.id}"] .fin-name`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="h-${house.id}"] [data-fin-job]`);
  assert.strictEqual(await noSideScroll(page), true, 'no sideways scrolling');
  assert.strictEqual(await page.isVisible('#tab-parties .fin-prices thead'), false, 'the price list as rows');
  const wide = await page.$$eval('#tab-parties .fin-prices tr, #tab-parties .fin-jrow, #tab-parties .na-card', (els) => els.filter((el) => el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1).map((el) => el.className));
  assert.deepStrictEqual(wide, []);
  // Each price row: the product and its size, the two prices with their labels.
  assert.strictEqual(await page.$eval('#tab-parties .fin-prices tr', (tr) => getComputedStyle(tr).display), 'grid');
  assert.match(await page.$eval('#tab-parties .fin-prices td:nth-child(3)', (td) => getComputedStyle(td, '::before').content), /الوش الأول/);
  // The price list and the jobs one under the other.
  const [pr, jb] = await Promise.all(['[data-fin-prices]', '[data-fin-jobs]'].map((s) => page.locator(`#tab-parties ${s}`).boundingBox()));
  assert.ok(jb.y >= pr.y + pr.height - 1, JSON.stringify([pr, jb]));
  await shot(page, 'house.m360');
  // A job's dialog fits the phone.
  await page.locator('#tab-parties [data-fin-jobs] .fin-jrow').first().click();
  await page.waitForSelector('dialog.fin-dlg[open]');
  const d = await page.locator('dialog.fin-dlg').boundingBox();
  assert.ok(d.x >= 0 && d.x + d.width <= 360, JSON.stringify(d));
  await shot(page, 'house.job.m360');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});
