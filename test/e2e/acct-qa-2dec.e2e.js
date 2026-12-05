'use strict';

// «الدفاتر»: the testers' screen fixes of 2 Dec 2026 in Chromium against a real server (docs/accounting/decisions.md
// D-58 to D-65):
//  - #186 on a phone, with a books tab open, row 1 «البيع والمصاريف» is one line that opens and closes (aria-expanded)
//    and reaches every tab; the lead waits behind «ⓘ»; the toolbar buttons keep their words on one line; the computer
//    (1366) unchanged;
//  - #193 the receipts, the boxes, a box's spends, the cheques, the salaries, the machines and a manual entry's lines are
//    cards on a phone: every amount and button on the screen, nothing sideways;
//  - #187 a drawing that would take the cash box below zero asks first («الخزنة (كاش) فيها … بس، متأكد؟»); no: nothing
//    saved; yes: saved, and «خلاصة الفلوس» shows the place in red and first on «مستني منك»;
//  - #191 «اقفل الصندوق» says how many spends wait; a spend stuck in a box closed before the fix is approved from
//    «الإيصالات»;
//  - #194 "refill first" with enough in the box reads «ادفع من الصندوق: فيه كفاية» and asks no place;
//  - #185 the partner's name on the receipt (never «[object Object]»), signed «الإدارة».
// Management signs in with a staff login (no shared-password banners), Finance as Hoda. 360 px Arabic and English, 1366.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.BOOKS_SHOTS || '';
let srv;
let browser;
let token;
let ahmedId;
let hodaId;
let stuckId;
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const post = (url, body, tok) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) });
const as = (tok) => (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { assert.ok(r.ok, `${method} ${url}: ${r.status} ${await r.clone().text()}`); return r.json().catch(() => null); });
let asOwner;
const LONG = 'QA شنطة ورق للتغليف — فاتورة المكتبة الكبيرة في شارع التحرير';

async function member(username, name, roles) {
  const r = await asOwner('/api/admin/staff', 'POST', { name, username, roles });
  await post('/api/admin/setup', { token: new URL(r.setupLink).searchParams.get('setup'), password: `${username}-long-password-9x` });
  return { id: r.id, token: (await (await post('/api/admin/login', { username, password: `${username}-long-password-9x` })).json()).token };
}

test.before(async () => {
  srv = await startServer();
  token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  asOwner = as(token);
  browser = await loadPlaywright().chromium.launch();
  await member('mgr', 'عزت الإدارة', ['owner']);
  const hoda = await member('hoda', 'هدى', ['finance']);
  hodaId = hoda.id;
  const ahmed = await member('ahmed', 'أحمد فوزي', ['operations']);
  ahmedId = ahmed.id;
  const asAhmed = as(ahmed.token);
  const asHoda = as(hoda.token);
  await asOwner('/api/admin/books/opening', 'PUT', { startDate: `${today.slice(0, 8)}01`, places: { cash: 5000, bank: 30000 }, capital: { ezzat: 17500, sherif: 17500 } });
  await asOwner('/api/admin/cash/moves', 'POST', { kind: 'withdraw', reason: 'drawings', partnerId: 'ezzat', placeId: 'cash', amount: 1000, date: today });
  const emp = await asOwner('/api/admin/books/employees', 'POST', { name: 'محمد سعيد عبد الرحمن', job: 'تشغيل الماكينات', pay: { kind: 'monthly', base: 6000 } });
  await asOwner('/api/admin/books/advances', 'POST', { employeeId: emp.id, amount: 500, date: today, placeId: 'bank', plan: { kind: 'next' } });
  await asOwner('/api/admin/books/assets', 'POST', { name: 'مكبس حراري ٤٠×٦٠', cost: 12000, lifeMonths: 36, date: today, placeId: 'bank' });
  // Ahmed's box: a waiting spend (long words), an approved one, a rejected one with a long reason, a request over the limit.
  const box = await asOwner('/api/admin/books/boxes', 'POST', { holderStaffId: ahmedId, amount: 1500, placeId: 'bank', job: 'التوصيل والمشتريات' });
  await asAhmed('/api/admin/books/mybox/expenses', 'POST', { amount: 250, categoryId: 'transport', text: LONG });
  const ok = await asAhmed('/api/admin/books/mybox/expenses', 'POST', { amount: 80, categoryId: 'transport', text: 'بنزين' });
  await asOwner(`/api/admin/books/box-expenses/${ok.id}/approve`, 'POST', {});
  const no = await asAhmed('/api/admin/books/mybox/expenses', 'POST', { amount: 120, categoryId: 'hospitality', text: 'غدا للفريق' });
  await asOwner(`/api/admin/books/box-expenses/${no.id}/reject`, 'POST', { why: 'مش مصروف شغل، والإيصال مش واضح ومفيهوش تاريخ ولا اسم المحل' });
  await asAhmed('/api/admin/books/mybox/expenses', 'POST', { amount: 5600, categoryId: 'materials', text: 'رول فينيل حراري' });
  void box;
  // Hoda's box holds 6,300; she asks for 5,500 (over the limit, but the box has enough: #194).
  await asOwner('/api/admin/books/boxes', 'POST', { holderStaffId: hodaId, amount: 6300, placeId: 'bank' });
  await asHoda('/api/admin/books/mybox/expenses', 'POST', { amount: 5500, categoryId: 'materials', text: 'خامات الشهر' });
  // Cheques and a receipt by hand.
  await asOwner('/api/admin/books/cheques', 'POST', { dir: 'in', no: '10045872', bank: 'البنك الأهلي المصري', name: 'شركة الندى للتجارة والتوريدات', account: '1350', amount: 15000, date: today, dueDate: today });
  await asOwner('/api/admin/books/cheques', 'POST', { dir: 'out', no: '552190', bank: 'بنك مصر', name: 'مصنع الأمل', account: '5100', amount: 2000, date: today, dueDate: today });
  await asOwner('/api/admin/books/receipts', 'POST', { dir: 'in', date: today, placeId: 'cash', account: '4500', amount: 250.5, text: 'بيع كرتونة تيشرتات لورشة الفن' });
  // A spend stuck in a box closed before #191 (the server refuses that now): a third box, closed in the data.
  const mona = await member('mona', 'منى', ['operations']);
  const mb = await asOwner('/api/admin/books/boxes', 'POST', { holderStaffId: mona.id, amount: 1000, placeId: 'cash' });
  stuckId = (await as(mona.token)('/api/admin/books/mybox/expenses', 'POST', { amount: 75, categoryId: 'transport', text: 'مواصلات مشوار البنك' })).id;
  await srv.store.mutate((db) => { db.boxes.find((b) => b.id === mb.id).closedAt = new Date().toISOString(); });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ who = 'mgr', width = 1366, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 740 : 900 }, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#username', who);
  await page.fill('#password', `${who}-long-password-9x`);
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'accounts');
  await page.waitForSelector('#bk-parts [data-books-view]');
  return { ctx, page };
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }); };
/** Open a books tab (from row 2, or «المزيد» on a phone). */
async function view(page, v) {
  const tab = page.locator(`#bk-parts [data-books-view="${v}"]`);
  if (await tab.count()) await tab.click();
  else {
    await page.click('#bk-parts [data-books-more]');
    await page.click(`dialog.bk-sheet[open] [data-books-view="${v}"]`);
  }
  await page.waitForFunction((x) => { const b = document.querySelector(`#bk-parts [data-books-view="${x}"]`); return b && b.classList.contains('on') && document.querySelector('#bk-root .bk-leadbox') && document.querySelector('#bk-root').children.length > 1; }, v);
  await page.waitForTimeout(250);
}
/** Nothing sideways: the page, and no books table scrolling inside its card. */
async function noSideways(page, where) {
  const r = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    inside: [...document.querySelectorAll('#bk-root .bk-scroll')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => `${e.querySelector('table') && e.querySelector('table').className} ${e.scrollWidth}/${e.clientWidth}`),
  }));
  assert.ok(r.page <= 1, `${where}: the page goes ${r.page}px sideways`);
  assert.deepStrictEqual(r.inside, [], `${where}: a table scrolls sideways inside its card`);
}
/** Every amount and every button of the cards is on the screen, and no word stands alone on a line in a narrow column. */
async function cardsOnScreen(page, where) {
  const off = await page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    return [...document.querySelectorAll('#bk-root .bk-cards td.c-amt, #bk-root .bk-cards button, #bk-root .bk-cards input, #bk-root .bk-cards select')]
      .filter((e) => e.offsetParent)
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.left < -0.5 || r.right > W + 0.5 || r.width < 1)
      .map(({ e, r }) => `${e.tagName}.${e.className} ${Math.round(r.left)}…${Math.round(r.right)}`);
  });
  assert.deepStrictEqual(off, [], `${where}: off the screen`);
  const narrow = await page.evaluate(() => [...document.querySelectorAll('#bk-root .bk-cards td.c-full')].filter((e) => e.offsetParent && e.getBoundingClientRect().width < 200).length);
  assert.strictEqual(narrow, 0, `${where}: who / what for gets its own full line`);
}

test('#186 a phone: row 1 folds into one line that opens and closes; the lead behind «ⓘ»; the screen starts higher', async () => {
  for (const [who, lang] of [['mgr', 'ar'], ['mgr', 'en'], ['hoda', 'ar']]) {
    const { ctx, page } = await open({ who, width: 360, lang });
    await view(page, 'home');
    const fold = page.locator('.bk-fold1');
    assert.ok(await fold.isVisible(), `${who} ${lang}: the folded line`);
    assert.strictEqual(await fold.getAttribute('aria-expanded'), 'false');
    assert.match(await fold.textContent(), lang === 'ar' ? /البيع والمصاريف.*الأرباح، الأسعار، المصروفات/ : /Sales & expenses.*Profit, prices, expenses/);
    assert.strictEqual(await page.locator('#acc-parts').isVisible(), false, 'its four tabs folded away');
    assert.ok((await fold.boundingBox()).height <= 52, 'one line');
    // The lead waits behind «ⓘ»; a tap shows it, another hides it.
    assert.strictEqual(await page.locator('#bk-root .bk-lead').isVisible(), false);
    await page.click('#bk-root [data-bk-info]');
    await page.locator('#bk-root .bk-lead').waitFor({ state: 'visible' }); // (c7 #210: isVisible() does not wait)
    assert.ok(await page.locator('#bk-root .bk-lead').isVisible());
    assert.strictEqual(await page.getAttribute('#bk-root [data-bk-info]', 'aria-expanded'), 'true');
    await page.click('#bk-root [data-bk-info]');
    await page.locator('#bk-root .bk-lead').waitFor({ state: 'hidden' });
    assert.strictEqual(await page.locator('#bk-root .bk-lead').isVisible(), false);
    // Each books tab: the screen starts in the top half (it started at about 430–450 of 740 before), nothing sideways.
    const tabs = who === 'mgr' ? ['home', 'boxes', 'receipts', 'cheques', 'payroll', 'partners', 'reports', 'setup'] : ['home', 'boxes', 'receipts', 'cheques', 'reports'];
    for (const v of tabs) {
      await view(page, v);
      const top = await page.evaluate(() => { const e = [...document.querySelectorAll('#bk-root > :not(.bk-leadbox)')].find((x) => x.offsetParent && x.getBoundingClientRect().height > 20); return e ? e.getBoundingClientRect().top + window.scrollY : 9999; });
      assert.ok(top <= 370, `${who} ${lang} ${v}: the screen starts at ${Math.round(top)} of 740`);
      await noSideways(page, `${who} ${lang} ${v}`);
    }
    await view(page, 'home');
    await shot(page, `fold-360-${who}-${lang}`);
    // Opened: the four tabs, each reachable; choosing one opens it as before (row 1 as it was, the books step aside).
    await fold.click();
    await page.locator('#acc-parts').waitFor({ state: 'visible' });
    assert.strictEqual(await fold.getAttribute('aria-expanded'), 'true');
    assert.ok(await page.locator('#acc-parts').isVisible());
    await fold.click();
    await page.locator('#acc-parts').waitFor({ state: 'hidden' });
    assert.strictEqual(await page.locator('#acc-parts').isVisible(), false, 'closes again');
    await fold.click();
    await page.click('#acc-parts [data-acc-view="expenses"]');
    await page.waitForFunction(() => document.querySelector('#acc-parts [data-acc-view="expenses"]').classList.contains('on'));
    await fold.waitFor({ state: 'hidden' });
    assert.strictEqual(await fold.isVisible(), false, 'a row-1 tab open: row 1 shows as before');
    assert.ok(await page.locator('#acc-parts').isVisible());
    assert.ok(await page.locator('#bk-row .ac-plabel').isVisible(), 'row 2 as before');
    await view(page, 'receipts');
    await fold.waitFor({ state: 'visible' });
    assert.ok(await fold.isVisible(), 'a books tab again: folded again');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#186 the toolbar buttons keep their words on one line (Salaries in English at 360); 1366 unchanged', async () => {
  for (const lang of ['en', 'ar']) {
    const { ctx, page } = await open({ width: 360, lang });
    for (const v of ['payroll', 'receipts', 'cheques', 'reports']) {
      await view(page, v);
      const broken = await page.$$eval('#bk-root .bk-acts .btn', (els) => els.filter((b) => b.offsetParent && (b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().height > 50)).map((b) => `${b.textContent.trim()} ${Math.round(b.getBoundingClientRect().height)}`));
      assert.deepStrictEqual(broken, [], `${lang} ${v}: a button broken in two`);
    }
    await view(page, 'payroll');
    await shot(page, `payroll-360-${lang}`);
    await ctx.close();
  }
  const { ctx, page } = await open({ width: 1366 });
  await view(page, 'home');
  assert.strictEqual(await page.locator('.bk-fold1').isVisible(), false, 'no folded line on a computer');
  assert.ok(await page.locator('#acc-parts').isVisible(), 'row 1 as before');
  assert.ok(await page.locator('#bk-root .bk-lead').isVisible(), 'the lead as before');
  assert.strictEqual(await page.locator('#bk-root .bk-tabname').isVisible(), false);
  for (const v of ['receipts', 'boxes', 'cheques', 'payroll', 'partners']) {
    await view(page, v);
    assert.ok(await page.locator('#bk-root table.bk-cards thead').first().isVisible(), `${v}: a table with its head on a computer`);
    await noSideways(page, `1366 ${v}`);
  }
  await shot(page, 'partners-1366-ar');
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#193 a phone: the books tables are cards; every amount, state and button on the screen', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 360, lang });
    await view(page, 'receipts');
    await page.waitForSelector('#bk-root .bk-rlist tbody tr[data-bk-ropen]');
    await cardsOnScreen(page, `${lang} receipts`);
    await noSideways(page, `${lang} receipts`);
    assert.ok(!/\[object Object\]/.test(await page.textContent('#bk-root .bk-rlist')), '#185: no [object Object]');
    await shot(page, `receipts-360-${lang}`);
    await view(page, 'boxes');
    await page.waitForSelector('#bk-root .bk-boxes');
    const boxId = await page.getAttribute('#bk-root .bk-boxes [data-bk-box-open]', 'data-bk-box-open');
    await page.click(`#bk-root .bk-boxes [data-bk-box-open="${boxId}"]`);
    // (The box's own answer first: its button marked open and its spends drawn. A table drawn before the answer came was
    // drawn again under the scroll, and the run failed once in a while.)
    await page.waitForSelector(`#bk-root .bk-boxes [data-bk-box-open="${boxId}"].btn-dark`);
    await page.waitForSelector('#bk-root .bk-bexp tbody tr:has-text("QA شنطة") [data-bk-approve]');
    await page.locator('#bk-root .bk-bexp').scrollIntoViewIfNeeded();
    await cardsOnScreen(page, `${lang} boxes`);
    await noSideways(page, `${lang} boxes`);
    // The waiting spend: its amount and «اعتمد / ارفض» on the screen; its words not one per line.
    const row = page.locator('#bk-root .bk-bexp tbody tr', { hasText: 'QA شنطة' });
    assert.ok(await row.locator('[data-bk-approve]').isVisible());
    const what = await row.locator('td.c-full').boundingBox();
    assert.ok(what.width >= 260 && what.height < 80, `the description has its line (${Math.round(what.width)}×${Math.round(what.height)})`);
    await shot(page, `box-360-${lang}`);
    for (const v of ['cheques', 'payroll', 'partners']) {
      await view(page, v);
      await cardsOnScreen(page, `${lang} ${v}`);
      await noSideways(page, `${lang} ${v}`);
      await shot(page, `${v}-360-${lang}`);
    }
    // #193 follow-up (2 Dec, 20:58): the reports' general ledger and trial balance are cards too; their closing balances
    // were off the screen.
    await view(page, 'reports');
    for (const rep of ['ledger', 'trial']) {
      await page.click(`#bk-root [data-bk-report="${rep}"]`);
      await page.waitForSelector(`#bk-root [data-bk-report="${rep}"].on`);
      await page.waitForSelector('#bk-root table.bk-tb.bk-cards tbody tr');
      await cardsOnScreen(page, `${lang} ${rep}`);
      await noSideways(page, `${lang} ${rep}`);
      const off = await page.evaluate(() => {
        const W = document.documentElement.clientWidth;
        return [...document.querySelectorAll('#bk-root table.bk-tb td[data-l]')].filter((e) => e.offsetParent)
          .map((e) => e.getBoundingClientRect()).filter((r) => r.left < -0.5 || r.right > W + 0.5 || r.width < 1).length;
      });
      assert.strictEqual(off, 0, `${lang} ${rep}: every amount on the screen`);
      const closing = page.locator('#bk-root table.bk-tb tfoot td[data-l]').last();
      assert.ok(await closing.isVisible(), `${lang} ${rep}: the closing total on the screen`);
      await shot(page, `${rep}-360-${lang}`);
    }
    await view(page, 'setup');
    await page.waitForSelector('#bk-root .bk-man-lines');
    await cardsOnScreen(page, `${lang} manual entry`);
    await noSideways(page, `${lang} setup`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#194 "refill first" with enough in the box: «ادفع من الصندوق: فيه كفاية», no place asked', async () => {
  const { ctx, page } = await open({ width: 1366 });
  await view(page, 'boxes');
  await page.click('#bk-root .bk-boxes tr:has-text("هدى") [data-bk-box-open]');
  await page.waitForFunction(() => /هدى/.test((document.querySelector('#bk-root #bk-box h2') || {}).textContent || '') && document.querySelector('#bk-root .bk-req'));
  const txt = await page.textContent('#bk-root .bk-ways');
  assert.match(txt, /ادفع من الصندوق: فيه كفاية \(\u200f?٦٬٣٠٠/);
  assert.ok(!/يتحول ٠/.test(txt), 'no refill of 0 promised');
  await page.click('#bk-root .bk-way input[value="refill"]');
  await page.click('#bk-root [data-bk-decide]');
  await page.waitForFunction(() => !document.querySelector('#bk-root .bk-req'));
  assert.strictEqual(await page.locator('dialog.ask-form[open]').count(), 0, 'no place asked');
  const box = (await asOwner('/api/admin/books/boxes')).boxes.find((b) => b.holderStaffId === hodaId);
  assert.strictEqual(box.left, 800);
  // Ahmed's box lacks some: the words say the real refill.
  await page.click('#bk-root .bk-boxes tr:has-text("أحمد") [data-bk-box-open]');
  await page.waitForFunction(() => /أحمد/.test((document.querySelector('#bk-root #bk-box h2') || {}).textContent || '') && document.querySelector('#bk-root .bk-req'));
  assert.match(await page.textContent('#bk-root .bk-ways'), /يتحول[^٠-٩]*٤٬٥٥٠[^٠-٩]*من الخزنة/);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#191 «اقفل الصندوق» says how many wait; a spend stuck in a closed box is approved from «الإيصالات»', async () => {
  const { ctx, page } = await open({ width: 1366 });
  await view(page, 'home');
  assert.match(await page.textContent('#bk-root .ac-list'), /منى ١ \(اتقفل\)/, 'the closed box\'s waiting spend is on «مستني منك»');
  await view(page, 'boxes');
  await page.click('#bk-root .bk-boxes tr:has-text("أحمد") [data-bk-box-open]');
  await page.click('#bk-root [data-bk-close-box]');
  await page.waitForFunction(() => /مستنية قرارك/.test((document.querySelector('#toast-root') || {}).textContent || ''));
  assert.strictEqual(await page.locator('dialog.ask-form[open]').count(), 0, 'not even asked');
  await view(page, 'receipts');
  await page.click('#bk-root [data-bk-rchip="waiting"]');
  await page.waitForFunction(() => document.querySelector('#bk-root [data-bk-rchip="waiting"]').classList.contains('on'));
  await page.click('#bk-root .bk-rlist tbody tr:has-text("مواصلات مشوار البنك") td.c-full');
  await page.waitForSelector('#bk-root [data-bk-rapprove]');
  await page.click('#bk-root [data-bk-rapprove]');
  await page.waitForFunction(() => !document.querySelector('#bk-root [data-bk-rapprove]'));
  const boxes = await asOwner('/api/admin/books/boxes?closed=1');
  const mona = boxes.boxes.find((b) => b.closedAt);
  assert.strictEqual(mona.waitingN, 0, 'decided');
  const home = await asOwner('/api/admin/books/home');
  assert.ok(!(home.review.per || []).some((x) => x.closed));
  void stuckId;
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

test('#185 #187 a drawing from a cash box that holds less: asked first; then red on «خلاصة الفلوس»; the receipt names the partner', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: lang === 'ar' ? 360 : 1366, lang });
    await view(page, 'partners');
    const cash = (await asOwner('/api/admin/books/partners')).places.find((p) => p.id === 'cash').balance;
    await page.click('#bk-root [data-bk-pa-move="drawings|sherif"]');
    await page.waitForSelector('dialog.ask-form[open]');
    await page.fill('dialog.ask-form [name="amount"]', String(cash > 0 ? cash + 985 : 100));
    await page.selectOption('dialog.ask-form [name="placeId"]', 'cash');
    await page.click('dialog.ask-form [value="ok"]');
    await page.waitForFunction((l) => (l === 'ar' ? /فيها .* بس، متأكد؟/ : /holds only .* Are you sure\?|already below zero/).test((document.querySelector('dialog.ask-form[open]') || {}).textContent || ''), lang, { timeout: 8000 }).catch(async (e) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `od-fail-${lang}.png`) }); console.log('DLG', await page.evaluate(() => [...document.querySelectorAll('dialog')].map((d) => d.open + ' ' + d.textContent).join(' | '))); throw e; });
    if (lang === 'ar') {
      // No: nothing is saved.
      await page.click('dialog.ask-form[open] [value="cancel"]');
      await page.waitForTimeout(300);
      assert.strictEqual((await asOwner('/api/admin/books/partners')).places.find((p) => p.id === 'cash').balance, cash, 'nothing saved');
      await page.click('#bk-root [data-bk-pa-move="drawings|sherif"]');
      await page.waitForSelector('dialog.ask-form[open]');
      await page.fill('dialog.ask-form [name="amount"]', String(cash + 985));
      await page.selectOption('dialog.ask-form [name="placeId"]', 'cash');
      await page.click('dialog.ask-form [value="ok"]');
      await page.waitForFunction(() => /متأكد؟/.test((document.querySelector('dialog.ask-form[open]') || {}).textContent || ''));
      await page.click('dialog.ask-form[open] [value="ok"]');
      await page.waitForFunction((c) => /سحب/.test(document.querySelector('#bk-root').textContent) && !document.querySelector('dialog.ask-form[open]'), cash);
      assert.strictEqual((await asOwner('/api/admin/books/partners')).places.find((p) => p.id === 'cash').balance, -985);
    } else {
      // (Already below zero: it says so.)
      assert.match(await page.textContent('dialog.ask-form[open]'), /already below zero/);
      await page.click('dialog.ask-form[open] [value="cancel"]');
    }
    await view(page, 'home');
    const neg = page.locator('#bk-root .na-num.bk-neg');
    assert.strictEqual(await neg.count(), 1, 'the cash box in red');
    assert.match(await neg.textContent(), lang === 'ar' ? /-\u200f?٩٨٥/ : /-EGP\s*985|EGP\s*-985|-985/);
    const color = await neg.locator('b').evaluate((b) => getComputedStyle(b).color);
    assert.strictEqual(color, 'rgb(180, 35, 24)');
    const first = page.locator('#bk-root .ac-list .na-row').first();
    assert.match(await first.textContent(), lang === 'ar' ? /الخزنة \(كاش\) بالسالب/ : /below zero/);
    await shot(page, `negative-${lang}`);
    await first.locator('[data-bk-go]').click();
    await page.waitForSelector('#bk-root .bk-drill');
    // #189: the drawing's line shows its receipt number, which opens the receipt; #185: it names the partner.
    const link = page.locator('#bk-root .bk-drill .bk-src', { hasText: lang === 'ar' ? 'ص-' : 'OUT-' }).first();
    await link.click();
    await page.waitForSelector('#bk-root #bk-voucher');
    const v = await page.textContent('#bk-root #bk-voucher');
    assert.ok(!/object Object|owner/.test(v), v);
    assert.match(v, lang === 'ar' ? /صرفنا لـ:\s*(عزت|شريف)/ : /(Ezzat|Sherif)/);
    assert.match(v, lang === 'ar' ? /الإدارة|عزت الإدارة/ : /Management|عزت الإدارة/);
    await noSideways(page, `${lang} voucher`);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

// ---------- The second batch (#195, #196, #197, #199) ----------
test('#195 «+ أصل» / "+ Asset" in the opening\'s machines table stays on one line at 360 and 390', async () => {
  for (const [lang, width] of [['ar', 360], ['en', 360], ['ar', 390], ['en', 390]]) {
    const { ctx, page } = await open({ width, lang });
    await view(page, 'setup');
    const b = page.locator('#bk-root [data-bk-mach-add]');
    await b.scrollIntoViewIfNeeded();
    const m = await b.evaluate((e) => ({ h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width, sw: e.scrollWidth, cw: e.clientWidth }));
    assert.ok(m.h <= 48 && m.sw <= m.cw + 1 && m.w > 100, `${lang} ${width}: ${JSON.stringify(m)}`);
    await noSideways(page, `${lang} ${width} setup`);
    await ctx.close();
  }
});

test('#196 «صندوقي»: a photo that fails is said (not covered by «اتسجل»); «📷 ضيف صورة» adds it from the list; Management sees «من غير صورة» until then', async () => {
  const photo = path.join(require('os').tmpdir(), `bk-196-${process.pid}.jpg`);
  await require('sharp')({ create: { width: 800, height: 1000, channels: 3, background: { r: 245, g: 245, b: 240 } } }).jpeg().toFile(photo);
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(String(e)));
    await page.goto(`${srv.base}/admin`);
    await page.fill('#username', 'ahmed');
    await page.fill('#password', 'ahmed-long-password-9x');
    await page.click('#login button[type=submit]');
    await page.waitForSelector('[data-bk-mybox]');
    await page.click('[data-bk-mybox]');
    await page.waitForSelector('dialog.bk-mysheet[open] .bk-myform');
    const text = `QA ${lang} ورق تغليف`;
    await page.fill('dialog.bk-mysheet [data-bk-my="amount"]', '45');
    await page.fill('dialog.bk-mysheet [data-bk-my="text"]', text);
    await page.click('dialog.bk-mysheet [data-bk-mycat="transport"]');
    await page.setInputFiles('dialog.bk-mysheet [data-bk-myfile]', photo);
    // The photo upload is cut, as a weak signal would.
    await page.route('**/photos', (r) => r.abort());
    await page.click('dialog.bk-mysheet .bk-myform [type=submit]');
    await page.waitForFunction((t) => (document.querySelector('dialog.bk-mysheet .na-list') || {}).textContent.includes(t), text);
    await page.waitForTimeout(400);
    const said = await page.textContent('#toast-root');
    assert.match(said, lang === 'ar' ? /اتسجل، بس الصورة ماتحفظتش/ : /the photo was not saved/, said);
    assert.ok(!(lang === 'ar' ? /اتسجل: مستني مراجعة/ : /Recorded: it waits/).test(said), '«اتسجل» does not cover it');
    await page.unroute('**/photos');
    const row = page.locator('dialog.bk-mysheet .na-list .na-row', { hasText: text });
    assert.match(await row.textContent(), lang === 'ar' ? /لسه من غير صورة/ : /No photo of the receipt yet/);
    // Management sees it marked.
    const id = (await asOwner('/api/admin/books/boxes')).boxes.find((b) => b.holderStaffId === ahmedId).id;
    const box = (await asOwner(`/api/admin/books/boxes?id=${id}`)).box;
    assert.strictEqual(box.expenses.find((x) => x.text === text).photos.length, 0);
    if (lang === 'ar') {
      const m = await open({ width: 1366 });
      await view(m.page, 'boxes');
      await m.page.click('#bk-root .bk-boxes tr:has-text("أحمد") [data-bk-box-open]');
      await m.page.waitForFunction(() => /أحمد/.test((document.querySelector('#bk-root #bk-box h2') || {}).textContent || ''));
      assert.match(await m.page.locator('#bk-root .bk-bexp tbody tr', { hasText: text }).textContent(), /من غير صورة/);
      await m.ctx.close();
    }
    // «📷 ضيف صورة» on its row.
    await row.locator('[data-bk-myaddph]').setInputFiles(photo);
    await page.waitForFunction(() => /الصورة اتحفظت|The photo is saved/.test(document.querySelector('#toast-root').textContent));
    await page.waitForFunction((t) => { const r = [...document.querySelectorAll('dialog.bk-mysheet .na-list .na-row')].find((x) => x.textContent.includes(t)); return r && r.querySelector('img[data-bk-photo]'); }, text);
    assert.strictEqual((await asOwner(`/api/admin/books/boxes?id=${id}`)).box.expenses.find((x) => x.text === text).photos.length, 1, 'Management sees the photo');
    const small = await page.$$eval('dialog.bk-mysheet .bk-myaddph', (els) => els.filter((e) => e.getBoundingClientRect().height < 43.5).length);
    assert.strictEqual(small, 0, '44 px');
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#197 «كشف الصندوق (PDF)»: on paper no buttons or choices, every spend with its state, whose box, the period and the print day', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 1366, lang });
    await view(page, 'boxes');
    await page.click('#bk-root .bk-boxes tbody tr:first-child [data-bk-box-open]');
    await page.waitForSelector('#bk-root #bk-box .bk-req');
    // (As the button does: the class, then the browser prints.)
    await page.evaluate(() => { window.print = () => {}; });
    await page.click('#bk-root [data-bk-print-box]');
    await page.emulateMedia({ media: 'print' });
    const r = await page.evaluate(() => {
      const box = document.getElementById('bk-box');
      const shown = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).display === 'none') return false; return true; };
      return {
        buttons: [...box.querySelectorAll('button, input, .bk-way')].filter(shown).map((e) => e.textContent.trim().slice(0, 30)),
        head: shown(box.querySelector('.bk-print-head')) ? box.querySelector('.bk-print-head').textContent : '',
        states: [...box.querySelectorAll('.bk-bexp tbody tr')].map((tr) => [...tr.querySelectorAll('td')].pop()).map((td) => [...td.querySelectorAll('*')].filter(shown).map((e) => e.textContent.trim()).join('') || td.innerText.trim()),
        tap: /دوس على الصورة|tap a photo/i.test([...box.querySelectorAll('*')].filter(shown).map((e) => e.childNodes.length === 1 ? e.textContent : '').join(' ')),
      };
    });
    assert.deepStrictEqual(r.buttons, [], `${lang}: no buttons or choices on paper`);
    assert.match(r.head, lang === 'ar' ? /كشف صندوق .*من .*لحد .*اتطبع/ : /Statement of .*box.*From .* to .*Printed/);
    assert.ok(r.states.length >= 3 && r.states.every((x) => x), `${lang}: every spend has its state: ${JSON.stringify(r.states)}`);
    assert.ok(r.states.some((x) => (lang === 'ar' ? /مستني/ : /Waiting/).test(x)), 'a waiting one says so');
    assert.ok(!r.tap, 'no "tap a photo" note');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `statement-print-${lang}.png`), fullPage: true });
    await page.emulateMedia({ media: 'screen' });
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('#199 a month that has not come: no «اعتمد الشهر», a note instead', async () => {
  const { ctx, page } = await open({ width: 1366 });
  await view(page, 'payroll');
  const next = await page.$eval('#bk-root [data-bk-pmonth] option:last-child', (o) => o.value);
  await page.selectOption('#bk-root [data-bk-pmonth]', next);
  await page.waitForFunction(() => /يتعتمد لما الشهر يبدأ/.test(document.querySelector('#bk-root').textContent));
  assert.strictEqual(await page.locator('#bk-root [data-bk-papprove]').count(), 0);
  assert.deepStrictEqual(page.errors, []);
  await ctx.close();
});

// #229 point 4 (UI/UX review, Management "Yes 1 to 4", 3 Dec): on a phone, row 2 is one line: three tabs and «المزيد»
// (two when three don't fit), the open tab always among them; every other tab is under «المزيد».
test('#229 a phone: the books tabs are one line (the open one among them, the rest under «المزيد»)', async () => {
  for (const [who, lang, width] of [['mgr', 'ar', 360], ['mgr', 'en', 360], ['hoda', 'ar', 360], ['mgr', 'en', 390]]) {
    const { ctx, page } = await open({ who, width, lang });
    for (const v of ['home', 'setup']) {
      if (v === 'setup' && who !== 'mgr') continue;
      await view(page, v);
      const tops = await page.$$eval('#bk-parts > button', (b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
      assert.ok(Math.max(...tops) - Math.min(...tops) <= 4, `${who} ${lang} ${width} ${v}: one line ${tops}`);
      assert.ok(await page.locator(`#bk-parts [data-books-view="${v}"].on`).isVisible(), `${v}: the open tab shown`);
      assert.ok(await page.locator('#bk-parts [data-books-more]').isVisible(), '«المزيد»');
      const shown = await page.$$eval('#bk-parts [data-books-view]', (b) => b.length);
      assert.ok(shown === 2 || shown === 3, `three (or two) tabs: ${shown}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nothing sideways');
    }
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
