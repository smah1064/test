'use strict';

// QA #76, the owner's check-back (decision of 29 Nov): on the finance screens a money box typed with a comma that is not
// a thousands mark ("1,5", "12,75") is never saved silently. The screen asks first, in the page, «قصدك ١٫٥٠ ج.م.؟» /
// "Did you mean EGP 1.50?" (each such box as «كتبت 1,5 وهتتسجل ١٫٥٠ ج.م.»), with «أيوه، سجّلها» and «عدّلها».
// In the browser against a real server with real team members (Management, and a Finance member over the limit):
//  - a supplier payment: "1,5" asks; «عدّلها» and Escape keep the form as typed, the cursor in the box, nothing sent;
//    «أيوه» saves 1.50; "1,250", "1.5" and «١٫٥» save without a question; the same form sent again after the server
//    refused it is not asked twice; a box changed since is asked about again;
//  - a purchase bill with two such boxes (a line's price, «مدفوع دلوقتي») asks once, naming both; a box of a way of
//    paying that isn't chosen is not asked about;
//  - the cash book (a deposit, a transfer with its fee, a count), a return, a printing house's price and a job's cost,
//    a material's price, the approval limit;
//  - a Finance member over the limit: asked first, then sent for Management's approval as before;
//  - Arabic at 1366 px and 360 px (nothing sideways, 44 px to tap), English; no browser dialog, no page error.
// FIN76_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.FIN76_SHOTS || '';
let srv;
let browser;
let ownerToken;
const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const call = (url, method, body, token) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
const asOwner = (url, method = 'GET', body) => call(url, method, body, ownerToken)
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });

const PEOPLE = {
  owner: { username: 'sherif', name: 'Sherif شريف', roles: ['owner'] },
  finance: { username: 'sara', name: 'Sara سارة', roles: ['finance'] },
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
const HOUSE = 'مطبعة الشروق';
const ids = {};

async function signIn(role, { width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), locale: lang === 'ar' ? 'ar-EG' : 'en-GB' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.browserDialogs = [];
  // Everything the page saves (not what it reads): its address, what it sent, and the server's answer once in.
  page.saves = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (In-page dialogs only: a browser confirm / alert would be a failure.)
  page.on('dialog', (d) => { page.browserDialogs.push(d.message()); d.dismiss().catch(() => {}); });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (r.method() === 'GET' || !u.pathname.startsWith('/api/admin/') || u.pathname === '/api/admin/login') return;
    const save = { method: r.method(), path: u.pathname, body: r.postDataJSON(), status: null };
    page.saves.push(save);
    r.response().then((res) => { save.status = res ? res.status() : null; }).catch(() => {});
  });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', PEOPLE[role].username);
  await page.fill('#password', password(role));
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  page.saves.length = 0;
  return { ctx, page };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const clean = (s) => String(s || '').replace(/[⁦-⁩\u200E\u200F\u061C]/g, '').replace(/\s+/g, ' ').trim();
const money = async (page, n) => clean(await page.evaluate((v) => POD.money(v), n));
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
// The question, and the form under it (a dialog of the finance screens, or the bill's own screen).
const Q = 'dialog.fin-dlg[open]:has([data-fin-commas])';
const FORM = 'dialog.fin-dlg[open]:not(:has([data-fin-commas]))';
const box = (name) => `${FORM} [name="${name}"]`;
const noDialogs = (page) => page.waitForSelector('dialog.fin-dlg', { state: 'detached' });
/** The question on the screen: its title, each box's label and sentence, its two buttons. */
async function asked(page) {
  await page.waitForSelector(Q);
  return {
    title: clean(await page.textContent(`${Q} h3`)),
    lines: await page.$$eval(`${Q} [data-fin-comma]`, (ls) => ls.map((li) => [li.getAttribute('data-fin-comma'), (li.querySelector('b') || {}).textContent || '', li.querySelector('span').textContent])),
    change: clean(await page.textContent(`${Q} [data-close]`)),
    yes: clean(await page.textContent(`${Q} [data-ok]`)),
  };
}
const answer = async (page, yes) => {
  await page.click(`${Q} ${yes ? '[data-ok]' : '[data-close]'}`);
  await page.waitForSelector(Q, { state: 'detached' });
};
const focused = (page) => page.evaluate(() => (document.activeElement && document.activeElement.getAttribute('name')) || '');
/** The last thing the page saved, once the server has answered it. */
async function lastSave(page, n) {
  await page.waitForFunction(() => true);
  for (let i = 0; i < 100 && (page.saves.length < n || page.saves[n - 1].status === null); i++) await page.waitForTimeout(50);
  assert.strictEqual(page.saves.length, n, `saves: ${JSON.stringify(page.saves)}`);
  return page.saves[n - 1];
}
async function openAccount(page, id) {
  await goTab(page, 'parties');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="${id}"] .fin-name`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${id}"]`);
}
async function payDialog(page, amount) {
  await page.click('#tab-parties .fin-actions [data-fin="pay"]');
  await page.waitForSelector(box('amount'));
  await page.fill(box('amount'), amount);
}
const paymentsOf = async (id) => (await asOwner(`/api/admin/parties/${id}`)).statement.lines.filter((l) => l.kind === 'payment').map((l) => l.credit).sort((a, b) => a - b);

const pngs = {};
const png = (w, h) => (pngs[`${w}x${h}`] ||= sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer());
/** A real order of one finished mug, approved at checkout as customers do (a job for the printing house). */
async function mugOrder() {
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(2590, 1049) : await png(60, 72);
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

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  for (const role of Object.keys(PEOPLE)) await addMember(role);
  ids.sup = (await asOwner('/api/admin/parties', 'POST', { name: SUP, whatsapp: '01011112222', termsDays: 30 })).id;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

test('a supplier payment (Management, Arabic, 1366): "1,5" is asked about; «عدّلها» and Escape save nothing; «أيوه» saves 1.50; "1,250" and "1.5" are not asked about', async () => {
  const { ctx, page } = await signIn('owner');
  await openAccount(page, ids.sup);
  await payDialog(page, '1,5');
  await page.click(`${FORM} [data-ok]`);
  const q = await asked(page);
  assert.strictEqual(q.title, `قصدك ${await money(page, 1.5)}؟`);
  assert.strictEqual(q.title, 'قصدك ١٫٥٠ ج.م.؟');
  assert.strictEqual(q.lines.length, 1);
  assert.strictEqual(q.lines[0][0], 'amount');
  assert.strictEqual(clean(q.lines[0][1]), 'المبلغ', 'the box is named');
  assert.strictEqual(clean(q.lines[0][2]), 'كتبت 1,5 وهتتسجل ١٫٥٠ ج.م.');
  assert.strictEqual(q.change, 'عدّلها');
  assert.strictEqual(q.yes, 'أيوه، سجّلها');
  assert.strictEqual(await page.locator('dialog.fin-dlg[open]').count(), 2, 'over the form, which stays');
  // (It starts on «عدّلها»: a second Enter by habit saves nothing.)
  assert.strictEqual(await page.evaluate(() => document.activeElement.matches('dialog.fin-dlg [data-close]') && Boolean(document.activeElement.closest('dialog').querySelector('[data-fin-commas]'))), true);
  await shot(page, 'pay-ask.desk.ar');
  assert.deepStrictEqual(page.saves, [], 'nothing sent while it asks');

  // «عدّلها»: the form as typed, the cursor in that box, nothing saved, no error said.
  await answer(page, false);
  assert.strictEqual(await page.inputValue(box('amount')), '1,5');
  assert.strictEqual(await focused(page), 'amount');
  assert.strictEqual(await page.isHidden(`${FORM} [data-err]`), true);
  assert.strictEqual(await page.isEnabled(`${FORM} [data-ok]`), true);
  // (The 15-second refresh while the form is open leaves it as it is.)
  await page.evaluate(() => AdminFinance.show('parties', { auto: true }));
  assert.strictEqual(await page.inputValue(box('amount')), '1,5');
  // Escape on the question: the same.
  await page.click(`${FORM} [data-ok]`);
  await asked(page);
  await page.keyboard.press('Escape');
  await page.waitForSelector(Q, { state: 'detached' });
  assert.strictEqual(await page.inputValue(box('amount')), '1,5');
  assert.strictEqual(await focused(page), 'amount');
  assert.deepStrictEqual(page.saves, []);
  assert.deepStrictEqual(await paymentsOf(ids.sup), []);

  // «أيوه، سجّلها»: saved as 1.50.
  await page.keyboard.press('Enter');
  await asked(page);
  await answer(page, true);
  await noDialogs(page);
  await waitToast(page, /الدفعة اتسجلت/);
  const first = await lastSave(page, 1);
  assert.strictEqual(first.path, '/api/admin/supplier-payments');
  assert.strictEqual(first.body.amount, 1.5, 'sent as a plain number');
  assert.strictEqual(first.status, 201);
  assert.deepStrictEqual(await paymentsOf(ids.sup), [1.5]);

  // A thousands comma, a point, the Arabic decimal mark: saved straight away.
  let n = 1;
  for (const [typed, egp] of [['1,250', 1250], ['1.5', 1.5], ['١٫٥', 1.5], ['١٬٢٥٠٫٥', 1250.5]]) {
    await payDialog(page, typed);
    await page.click(`${FORM} [data-ok]`);
    await noDialogs(page);
    const s = await lastSave(page, ++n);
    assert.strictEqual(s.body.amount, egp, typed);
    assert.strictEqual(s.status, 201);
  }
  assert.strictEqual(await page.locator(Q).count(), 0);
  assert.deepStrictEqual(await paymentsOf(ids.sup), [1.5, 1.5, 1.5, 1250, 1250.5]);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('answered once (Management): the same form sent again after the server refused it is not asked twice; a box changed since is', async () => {
  const { ctx, page } = await signIn('owner');
  await openAccount(page, ids.sup);
  // The server refuses the first try (as it would a place no longer used).
  await page.route('**/api/admin/supplier-payments', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'جرّب تاني' }) }), { times: 1 });
  await payDialog(page, '2,5');
  await page.click(`${FORM} [data-ok]`);
  assert.strictEqual((await asked(page)).title, `قصدك ${await money(page, 2.5)}؟`);
  await answer(page, true);
  await page.waitForSelector(`${FORM} [data-err]:not([hidden])`);
  assert.strictEqual(clean(await page.textContent(`${FORM} [data-err]`)), 'جرّب تاني');
  assert.strictEqual(await page.inputValue(box('amount')), '2,5');
  assert.strictEqual((await lastSave(page, 1)).status, 400);
  // Another field changed, the amount as it was: not asked again.
  await page.fill(box('ref'), 'TR-77');
  await page.click(`${FORM} [data-ok]`);
  await noDialogs(page);
  const again = await lastSave(page, 2);
  assert.deepStrictEqual([again.body.amount, again.body.ref, again.status], [2.5, 'TR-77', 201]);
  assert.strictEqual(await page.locator(Q).count(), 0);

  // Answered, refused by the server, then the amount changed to another such text: asked about the new one.
  await page.route('**/api/admin/supplier-payments', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'جرّب تاني' }) }), { times: 1 });
  await payDialog(page, '3,5');
  await page.click(`${FORM} [data-ok]`);
  await asked(page);
  await answer(page, true);
  await page.waitForSelector(`${FORM} [data-err]:not([hidden])`);
  await page.fill(box('amount'), '4,75');
  await page.click(`${FORM} [data-ok]`);
  const q = await asked(page);
  assert.strictEqual(q.title, `قصدك ${await money(page, 4.75)}؟`);
  assert.strictEqual(clean(q.lines[0][2]), `كتبت 4,75 وهتتسجل ${await money(page, 4.75)}`);
  await answer(page, false);
  // Typed with a point instead: saved without a question.
  await page.fill(box('amount'), '4.75');
  await page.click(`${FORM} [data-ok]`);
  await noDialogs(page);
  const last = await lastSave(page, 4);
  assert.deepStrictEqual([last.body.amount, last.status], [4.75, 201]);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a purchase bill (Management, Arabic, 1366): two such boxes are asked about once, both named; a way of paying not chosen is not asked about', async () => {
  const { ctx, page } = await signIn('owner');
  await openAccount(page, ids.sup);
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.fill('[data-b="no"]', 'B-76');
  await page.fill('[data-l="text"][data-i="0"]', 'ورق تغليف');
  await page.fill('[data-l="qty"][data-i="0"]', '2');
  await page.fill('[name="line-0-price"]', '12,5');
  await page.click('[data-fin="line-add"]');
  await page.fill('[data-l="text"][data-i="1"]', 'كراتين شحن');
  await page.fill('[name="line-1-price"]', '1,250');
  assert.strictEqual(clean(await page.textContent('[data-fin-total]')), await money(page, 1275), '2 × 12.50 + 1,250');
  // Part paid now, typed with a comma too.
  await page.fill('[name="part"]', '1,5');
  assert.strictEqual(await page.isChecked('[data-b="mode"][value="part"]'), true);
  await page.click('[data-fin-save]');
  const q = await asked(page);
  assert.strictEqual(q.title, 'قصدك المبالغ دي؟');
  assert.deepStrictEqual(q.lines.map((l) => l[0]), ['line-0-price', 'part'], 'the two boxes, once; "1,250" is not one');
  assert.strictEqual(clean(q.lines[0][1]), 'سعر الوحدة ١');
  assert.strictEqual(clean(q.lines[0][2]), `كتبت 12,5 وهتتسجل ${await money(page, 12.5)}`);
  assert.strictEqual(clean(q.lines[1][1]), 'المدفوع دلوقتي');
  assert.strictEqual(clean(q.lines[1][2]), `كتبت 1,5 وهتتسجل ${await money(page, 1.5)}`);
  assert.strictEqual(await page.locator('dialog.fin-dlg[open]').count(), 1, 'one question');
  await shot(page, 'bill-ask.desk.ar');

  // «عدّلها»: the bill as typed, the cursor in the first such box, nothing saved.
  await answer(page, false);
  await page.waitForSelector('[data-fin-bill]');
  assert.strictEqual(await focused(page), 'line-0-price');
  assert.deepStrictEqual(await page.$$eval('[data-fin-bill] [data-fin-money]', (els) => els.map((e) => e.value)), ['12,5', '1,250', '1,5']);
  assert.strictEqual(await page.inputValue('[data-l="text"][data-i="1"]'), 'كراتين شحن');
  assert.strictEqual(await page.isEnabled('[data-fin-save]'), true);
  assert.strictEqual(await page.isHidden('[data-fin-err]'), true);
  assert.deepStrictEqual(page.saves, []);
  await page.evaluate(() => AdminFinance.show('parties', { auto: true }));
  assert.strictEqual(await page.inputValue('[name="line-0-price"]'), '12,5', 'the refresh leaves the bill as typed');

  // Paid all now instead: «مدفوع دلوقتي» is not sent, so only the price is asked about.
  await page.check('[data-b="mode"][value="all"]');
  await page.click('[data-fin-save]');
  const one = await asked(page);
  assert.strictEqual(one.title, `قصدك ${await money(page, 12.5)}؟`);
  assert.deepStrictEqual(one.lines.map((l) => l[0]), ['line-0-price']);
  await page.keyboard.press('Escape');
  await page.waitForSelector(Q, { state: 'detached' });
  assert.strictEqual(await focused(page), 'line-0-price');
  assert.deepStrictEqual(page.saves, []);

  // Part now again, and «أيوه، سجّلها»: saved with both as decimals.
  await page.check('[data-b="mode"][value="part"]');
  await page.click('[data-fin-save]');
  assert.strictEqual((await asked(page)).lines.length, 2);
  await answer(page, true);
  await waitToast(page, /الفاتورة اتحفظت/);
  const s = await lastSave(page, 1);
  assert.strictEqual(s.path, '/api/admin/bills');
  assert.deepStrictEqual(s.body.lines.map((l) => l.price), [12.5, 1250]);
  assert.strictEqual(s.body.paidNow, 1.5);
  assert.strictEqual(s.status, 201);
  const bill = (await asOwner(`/api/admin/parties/${ids.sup}`)).bills.find((b) => b.no === 'B-76');
  assert.strictEqual(bill.total, 1275);

  // A bill typed with points and thousands commas only: saved straight away.
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${ids.sup}"]`);
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.fill('[data-l="text"][data-i="0"]', 'شريط لاصق');
  await page.fill('[name="line-0-price"]', '2,500.50');
  await page.click('[data-fin-save]');
  await waitToast(page, /الفاتورة اتحفظت/);
  assert.strictEqual((await lastSave(page, 2)).body.lines[0].price, 2500.5);
  assert.strictEqual(await page.locator(Q).count(), 0);

  // A quantity typed with a comma: 1.5, never 15 (the total said EGP 1,500 for 1,5 × 100), and asked about as a number.
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="${ids.sup}"]`);
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.fill('[data-l="text"][data-i="0"]', 'فيلم طباعة');
  await page.fill('[data-l="qty"][data-i="0"]', '1,5');
  await page.fill('[name="line-0-price"]', '100');
  assert.strictEqual(clean(await page.textContent('[data-fin-total]')), await money(page, 150), '1.5 × 100');
  await page.click('[data-fin-save]');
  const qq = await asked(page);
  assert.strictEqual(qq.title, 'قصدك ١٫٥؟');
  assert.deepStrictEqual(qq.lines.map((l) => l[0]), ['line-0-qty']);
  assert.strictEqual(clean(qq.lines[0][2]), 'كتبت 1,5 وهتتسجل ١٫٥');
  await answer(page, true);
  await waitToast(page, /الفاتورة اتحفظت/);
  const sq = await lastSave(page, 3);
  assert.strictEqual(sq.body.lines[0].qty, 1.5);
  assert.strictEqual(sq.status, 201);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the cash book (Management, Arabic, 1366): a deposit, a transfer with its fee (both named, once), a count', async () => {
  const { ctx, page } = await signIn('owner');
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
  // A deposit of "250,75".
  await page.click('#tab-cash [data-fin="depwd"]');
  await page.waitForSelector(box('amount'));
  await page.fill(box('amount'), '250,75');
  await page.click(`${FORM} [data-ok]`);
  const dep = await asked(page);
  assert.strictEqual(dep.title, `قصدك ${await money(page, 250.75)}؟`);
  assert.deepStrictEqual(page.saves, []);
  await answer(page, false);
  assert.strictEqual(await page.inputValue(box('amount')), '250,75');
  assert.strictEqual(await focused(page), 'amount');
  // (The cash book's own refresh leaves the dialog as it is.)
  await page.evaluate(() => AdminFinance.show('cash', { auto: true }));
  assert.strictEqual(await page.inputValue(box('amount')), '250,75');
  await page.click(`${FORM} [data-ok]`);
  await asked(page);
  await answer(page, true);
  await noDialogs(page);
  await waitToast(page, /اتسجلت/);
  const d = await lastSave(page, 1);
  assert.deepStrictEqual([d.path, d.body.kind, d.body.amount, d.status], ['/api/admin/cash/moves', 'deposit', 250.75, 201]);

  // A transfer of "100,5" with a fee of "1,5": one question, both named.
  await page.click('#tab-cash [data-fin="transfer"]');
  await page.waitForSelector(box('amount'));
  await page.selectOption(box('from'), 'cash');
  const to = await page.$eval(box('to'), (s) => [...s.options].map((o) => o.value).find((v) => v && v !== 'cash'));
  await page.selectOption(box('to'), to);
  await page.fill(box('amount'), '100,5');
  await page.fill(box('fee'), '1,5');
  await page.click(`${FORM} [data-ok]`);
  const tr = await asked(page);
  assert.strictEqual(tr.title, 'قصدك المبالغ دي؟');
  assert.deepStrictEqual(tr.lines.map((l) => [l[0], clean(l[1])]), [['amount', 'المبلغ'], ['fee', 'رسوم التحويل (اختياري)']]);
  assert.strictEqual(clean(tr.lines[1][2]), `كتبت 1,5 وهتتسجل ${await money(page, 1.5)}`);
  await answer(page, true);
  await noDialogs(page);
  const t2 = await lastSave(page, 2);
  assert.deepStrictEqual([t2.body.kind, t2.body.amount, t2.body.fee, t2.status], ['transfer', 100.5, 1.5, 201]);

  // A count of "150,25".
  await page.click('#tab-cash [data-fin-place="cash"] [data-fin="count"]');
  await page.waitForSelector(box('counted'));
  await page.fill(box('counted'), '150,25');
  await page.click(`${FORM} [data-ok]`);
  assert.strictEqual((await asked(page)).title, `قصدك ${await money(page, 150.25)}؟`);
  await answer(page, true);
  await noDialogs(page);
  const c = await lastSave(page, 3);
  assert.deepStrictEqual([c.body.kind, c.body.counted, c.status], ['count', 150.25, 201]);

  // The approval limit is a money box too: asked about, and left as it was.
  await page.click('#tab-cash [data-fin-limtoggle]');
  await page.click('#tab-cash [data-fin="limit"]');
  await page.waitForSelector(box('limit'));
  await page.fill(box('limit'), '5000,5');
  await page.click(`${FORM} [data-ok]`);
  assert.strictEqual((await asked(page)).title, `قصدك ${await money(page, 5000.5)}؟`);
  await answer(page, false);
  await page.click(`${FORM} [data-close]`);
  await noDialogs(page);
  assert.strictEqual(page.saves.length, 3, 'the limit not changed');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('the other money boxes (Management, Arabic, 1366): a return, a printing house\'s price and a job\'s cost, a material\'s price', async () => {
  ids.house = (await asOwner('/api/admin/houses', 'POST', { name: HOUSE, whatsapp: '01223334455' })).id;
  const { ctx, page } = await signIn('owner');
  // A return / discount of "3,5".
  await openAccount(page, ids.sup);
  await page.click('#tab-parties .fin-actions [data-fin="return"]');
  await page.waitForSelector(box('amount'));
  await page.fill(box('amount'), '3,5');
  await page.fill(box('text'), 'خصم على الكمية');
  await page.click(`${FORM} [data-ok]`);
  assert.strictEqual((await asked(page)).title, `قصدك ${await money(page, 3.5)}؟`);
  await answer(page, true);
  await noDialogs(page);
  const ret = await lastSave(page, 1);
  assert.deepStrictEqual([ret.path, ret.body.amount, ret.status], ['/api/admin/supplier-returns', 3.5, 201]);

  // A printing house's price: the first side "80,5", each extra side "45" (not asked about).
  await openAccount(page, `h-${ids.house}`);
  // (#292: the price list is in the fold «الأسعار», closed until opened.)
  await page.click('#tab-parties [data-fin-fold="prices"] > summary');
  await page.click('#tab-parties [data-fin="price-new"]');
  await page.waitForSelector(box('first'));
  await page.selectOption(box('productId'), 'mug');
  await page.fill(box('first'), '80,5');
  await page.fill(box('extra'), '45');
  await page.click(`${FORM} [data-ok]`);
  const hp = await asked(page);
  assert.strictEqual(hp.title, `قصدك ${await money(page, 80.5)}؟`);
  assert.deepStrictEqual(hp.lines.map((l) => l[0]), ['first']);
  await answer(page, true);
  await noDialogs(page);
  const price = await lastSave(page, 2);
  assert.deepStrictEqual([price.body.prices[0].first, price.body.prices[0].extra, price.status], [80.5, 45, 200]);

  // A job sent to the house, its cost put right to "90,5".
  const order = await mugOrder();
  await asOwner(`/api/admin/items/${order.items[0].id}/send`, 'POST', { houseId: ids.house, channel: 'whatsapp', due: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }), formats: ['pdf'] });
  await page.click('#tab-parties [data-fin="back"]');
  await page.waitForSelector('#tab-parties [data-fin-screen="list"]');
  await page.click(`#tab-parties [data-fin-party="h-${ids.house}"] .fin-name`);
  await page.waitForSelector(`#tab-parties [data-fin-screen="account"][data-party="h-${ids.house}"] [data-fin-job]`);
  await page.click('#tab-parties [data-fin-now] .fin-jrow');
  await page.waitForSelector(box('amount'));
  assert.strictEqual(await page.inputValue(box('amount')), '80.5', 'the cost from the list, with a point: never asked about by itself');
  await page.fill(box('amount'), '90,5');
  await page.click(`${FORM} [data-ok]`);
  assert.strictEqual((await asked(page)).title, `قصدك ${await money(page, 90.5)}؟`);
  await answer(page, true);
  await noDialogs(page);
  const job = await lastSave(page, 3);
  assert.deepStrictEqual([job.method, job.body.amount, job.status], ['PATCH', 90.5, 200]);

  // A material's price from its supplier: named with the supplier; its low level (a quantity) is not a money box.
  await goTab(page, 'materials');
  await page.waitForSelector('#tab-materials [data-fin="m-new"]');
  await page.click('#tab-materials [data-fin="m-new"]');
  await page.waitForSelector(box('name'));
  await page.fill(box('name'), 'مج سادة أبيض');
  await page.fill(box('lowAt'), '20');
  await page.selectOption(box('sup-0'), ids.sup);
  await page.fill(box('price-0'), '45,5');
  await page.click(`${FORM} [data-ok]`);
  const mat = await asked(page);
  assert.strictEqual(mat.title, `قصدك ${await money(page, 45.5)}؟`);
  assert.deepStrictEqual(mat.lines.map((l) => l[0]), ['price-0']);
  assert.ok(clean(mat.lines[0][1]).includes(SUP), mat.lines[0][1]);
  await answer(page, true);
  await noDialogs(page);
  const m = await lastSave(page, 4);
  assert.deepStrictEqual([m.path, m.body.suppliers[0].price, m.status], ['/api/admin/materials', 45.5, 201]);
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a Finance member over the limit (Arabic, 1366): asked first, then sent for Management\'s approval as before', async () => {
  const { ctx, page } = await signIn('finance');
  await openAccount(page, ids.sup);
  const paid = await paymentsOf(ids.sup);
  await payDialog(page, '7000,5');
  await page.waitForSelector(`${FORM} [data-fin-wait]`);
  assert.strictEqual(clean(await page.textContent(`${FORM} [data-ok]`)), 'ابعت للإدارة');
  await page.click(`${FORM} [data-ok]`);
  const q = await asked(page);
  assert.strictEqual(q.title, `قصدك ${await money(page, 7000.5)}؟`);
  assert.strictEqual(clean(q.lines[0][2]), `كتبت 7000,5 وهتتسجل ${await money(page, 7000.5)}`);
  assert.deepStrictEqual(page.saves, [], 'nothing sent for approval while it asks');
  // «عدّلها»: nothing sent, nothing waiting.
  await answer(page, false);
  assert.strictEqual(await page.inputValue(box('amount')), '7000,5');
  assert.deepStrictEqual(page.saves, []);
  assert.strictEqual((await asOwner('/api/admin/approvals')).approvals.filter((a) => a.status === 'pending').length, 0);
  // «أيوه، سجّلها»: sent for approval (202), the greyed row on the account, in no balance.
  await page.click(`${FORM} [data-ok]`);
  await asked(page);
  await answer(page, true);
  await noDialogs(page);
  const s = await lastSave(page, 1);
  assert.deepStrictEqual([s.path, s.body.amount, s.status], ['/api/admin/supplier-payments', 7000.5, 202]);
  const row = '#tab-parties [data-fin-pends] .fin-pend[data-pend-kind="payment"]';
  await page.waitForSelector(row);
  const text = clean(await page.textContent(row));
  assert.ok(text.includes('مستني موافقة الإدارة') && text.includes(await money(page, 7000.5)), text);
  assert.deepStrictEqual(await paymentsOf(ids.sup), paid, 'not paid yet');
  assert.strictEqual((await asOwner('/api/admin/approvals')).approvals.filter((a) => a.status === 'pending').length, 1);
  await shot(page, 'pay-pending.desk.ar');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('a phone (360 px, Arabic, Finance): the question fits over the bill and over a dialog; 44 px to tap; nothing sideways', async () => {
  const { ctx, page } = await signIn('finance', { width: 360 });
  await openAccount(page, ids.sup);
  await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
  await page.waitForSelector('[data-fin-bill]');
  await page.fill('[data-l="text"][data-i="0"]', 'ورق تغليف هدايا بشريط');
  await page.fill('[name="line-0-price"]', '12,5');
  await page.fill('[name="part"]', '1,5');
  await page.tap('[data-fin-save]');
  const q = await asked(page);
  assert.strictEqual(q.title, 'قصدك المبالغ دي؟');
  assert.strictEqual(q.lines.length, 2);
  const fits = async () => {
    const r = await page.$eval(Q, (d) => { const b = d.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, sw: d.scrollWidth, cw: d.clientWidth }; });
    assert.ok(r.left >= 0 && r.right <= 360 && r.top >= 0 && r.bottom <= 780, JSON.stringify(r));
    assert.ok(r.sw <= r.cw, `nothing sideways inside the question: ${JSON.stringify(r)}`);
    assert.ok(await noSideScroll(page), 'nothing sideways on the page');
    const heights = await page.$$eval(`${Q} .acts .btn`, (bs) => bs.map((b) => b.getBoundingClientRect().height));
    assert.ok(heights.length === 2 && heights.every((h) => h >= 44), heights.join());
  };
  await fits();
  await shot(page, 'bill-ask.m360.ar');
  await page.tap(`${Q} [data-close]`);
  await page.waitForSelector(Q, { state: 'detached' });
  assert.strictEqual(await focused(page), 'line-0-price');
  assert.strictEqual(await page.inputValue('[name="line-0-price"]'), '12,5');
  assert.strictEqual(await page.inputValue('[name="part"]'), '1,5');
  assert.ok(await noSideScroll(page));
  assert.deepStrictEqual(page.saves, []);

  // Over a dialog (a deposit in the cash book).
  await page.fill('[name="line-0-price"]', '');
  await page.fill('[name="part"]', '');
  await page.fill('[data-l="text"][data-i="0"]', '');
  await goTab(page, 'cash');
  await page.waitForSelector('#tab-cash [data-fin-screen="cash"]');
  await page.tap('#tab-cash [data-fin="depwd"]');
  await page.waitForSelector(box('amount'));
  await page.fill(box('amount'), '99,5');
  await page.tap(`${FORM} [data-ok]`);
  assert.strictEqual((await asked(page)).title, `قصدك ${await money(page, 99.5)}؟`);
  await fits();
  await shot(page, 'deposit-ask.m360.ar');
  await page.tap(`${Q} [data-ok]`);
  await noDialogs(page);
  const s = await lastSave(page, 1);
  assert.strictEqual(s.body.amount, 99.5);
  assert.ok((await asOwner('/api/admin/cash')).moves.some((m) => m.kind === 'deposit' && m.amount === 99.5), 'in the cash book');
  assert.deepStrictEqual(page.browserDialogs, []);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('English (Management, 1366 and 360): "Did you mean EGP 1.50?", "Yes, save it" and "Change it"', async () => {
  for (const width of [1366, 360]) {
    const { ctx, page } = await signIn('owner', { width, lang: 'en' });
    await openAccount(page, ids.sup);
    await payDialog(page, '1,5');
    await page.click(`${FORM} [data-ok]`);
    const q = await asked(page);
    assert.strictEqual(q.title, 'Did you mean EGP 1.50?');
    assert.strictEqual(clean(q.lines[0][1]), 'Amount');
    assert.strictEqual(clean(q.lines[0][2]), 'You typed 1,5; it will be saved as EGP 1.50');
    assert.strictEqual(q.yes, 'Yes, save it');
    assert.strictEqual(q.change, 'Change it');
    assert.ok(await noSideScroll(page));
    await shot(page, `pay-ask.${width}.en`);
    await answer(page, false);
    assert.strictEqual(await page.inputValue(box('amount')), '1,5');
    assert.deepStrictEqual(page.saves, []);
    assert.deepStrictEqual(page.browserDialogs, []);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#250: on a phone, a bill line\'s «نوعها» takes the line\'s whole width and its choices read in full (Arabic and English)', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await signIn('finance', { width: 360, lang });
    await openAccount(page, ids.sup);
    await page.click('#tab-parties .fin-actions [data-fin="bill-new"]');
    await page.waitForSelector('[data-fin-bill]');
    await page.fill('[data-l="text"][data-i="0"]', 'رول فينيل ذهبي للمكبس');
    await page.waitForSelector('.fin-line-kind select');
    await page.selectOption('.fin-line-kind select', 'supply');
    const m = await page.evaluate(() => {
      const sel = document.querySelector('.fin-line-kind select');
      const form = document.querySelector('[data-fin-bill]');
      const row = sel.closest('tr');
      const s = sel.getBoundingClientRect();
      // The chosen option's text, measured in the select's own font.
      const c = document.createElement('canvas').getContext('2d');
      c.font = getComputedStyle(sel).font;
      const cell = row.querySelector('td');
      return { sel: s.width, row: cell.getBoundingClientRect().width, form: row.previousElementSibling.getBoundingClientRect().width, text: c.measureText(sel.options[sel.selectedIndex].text).width };
    });
    assert.ok(m.row >= m.form * 0.95, `${lang}: the kind's cell is the line's whole width, not half (${JSON.stringify(m)})`);
    assert.ok(m.sel >= m.text + 30, `${lang}: «${lang === 'ar' ? 'مستلزمات إنتاج' : 'Production supply'}» reads in full (${JSON.stringify(m)})`);
    assert.ok(await noSideScroll(page), `${lang}: nothing sideways`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
