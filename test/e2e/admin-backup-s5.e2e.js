'use strict';

// Admin → Backups in the dashboard's new layout (the approved redesign, QA #67 stage 5), on a real server:
// - no copy yet: the friendly empty state; «اعمل نسخة احتياطية دلوقتي» is the one main action; the warning about
//   customers' details is one amber line; what the file leaves out is behind «الملف مافيهوش إيه؟» (plain words first,
//   one line for the developer);
// - making one: a card with a bar (two answers of the server are replaced, at 42% and 80%, so the card can be read:
//   a test shop's backup is ready in a blink), then the copy in the list with how many the server holds and when the
//   last one was made;
// - «نزّل» saves the file through the browser's own downloads; «حذف» asks in the page (no browser box), Cancel keeps
//   the copy, «امسح النسخة» removes it;
// - a backup being made somewhere else, and one that failed.
// Arabic on a computer (1366 px) and a 360 px phone, English once: no browser boxes, no page errors, no sideways
// scroll, nothing to tap under 44 px on the phone. S5_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.S5_SHOTS || '';
let srv;
let browser;
let ownerToken;
const call = (url, method = 'GET', body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...(ownerToken ? { Authorization: `Bearer ${ownerToken}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
const copies = async () => (await (await call('/api/admin/backups')).json()).backups;
/** Wait until no backup is being made on the server. */
async function settled() {
  for (let i = 0; i < 150; i++) {
    const d = await (await call('/api/admin/backups')).json();
    if (!d.making) return d;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('the backup is still being made');
}
async function clear() {
  await settled();
  for (const b of await copies()) await call(`/api/admin/backups/${encodeURIComponent(b.name)}`, 'DELETE');
  assert.deepStrictEqual(await copies(), []);
}

test.before(async () => {
  srv = await startServer();
  ownerToken = (await (await call('/api/admin/login', 'POST', { password: 'secret' })).json()).token;
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn({ lang = 'ar', width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, acceptDownloads: true, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.boxes = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  // (The browser's own confirm / prompt / alert boxes: none on this screen. Counted, and dismissed so nothing hangs.)
  page.on('dialog', (d) => { page.boxes.push(d.message()); d.dismiss().catch(() => {}); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Controls on the screen, in an open dialog or in a toast shorter than 44 px. */
const small = (page) => page.evaluate(() => [...document.querySelectorAll('#tab-backup :is(button, a.btn, input, select, summary), dialog[open] :is(button, input, select), #toast-root button')]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && r.height < 44; })
  .map((el) => `${el.tagName.toLowerCase()}.${el.className}: ${Math.round(el.getBoundingClientRect().height)} "${(el.textContent || '').trim().slice(0, 30)}"`));
async function shot(page, name) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(200);
  // (A phone: the screen as held, so the bottom bar stands where it is.)
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: page.viewportSize().width >= 1000 });
}
async function waitToast(page, re) {
  await page.waitForFunction((src) => [...document.querySelectorAll('#toast-root .toast')].some((x) => new RegExp(src).test(x.textContent)), re.source, { timeout: 10000 });
}
/** Text without the direction marks (RLM, LRM, isolates). */
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
/** When a copy was made, as the screen says it (Cairo time, the page's digits). */
function when(iso, lang) {
  const d = new Date(iso);
  const loc = lang === 'ar' ? 'ar-EG' : 'en-GB';
  return `${d.toLocaleDateString(loc, { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long' })}${lang === 'ar' ? '، ' : ' · '}${d.toLocaleTimeString(loc, { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' })}`;
}
async function openBackups(page) {
  await goTab(page, 'backup');
  await page.waitForSelector('#tab-backup [data-bk-make]');
}
async function done(page, ctx, label) {
  assert.deepStrictEqual(page.boxes, [], `${label}: no browser boxes`);
  assert.deepStrictEqual(page.errors, [], `${label}: no page errors`);
  await ctx.close();
}
/**
 * The next answers of GET /api/admin/backups are replaced by these (each a function of the real answer), in order;
 * after them the real server answers again.
 */
async function fakeNext(ctx) {
  const queue = [];
  await ctx.route('**/api/admin/backups', async (route) => {
    if (route.request().method() !== 'GET' || !queue.length) return route.continue();
    // (Asked afresh: a "not changed" answer has no body to build on.)
    const { 'if-none-match': tag, ...headers } = route.request().headers();
    const res = await route.fetch({ headers });
    const real = await res.json();
    // (Not kept by the browser: the real answer that follows must not be taken for this one.)
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'no-store' }, body: JSON.stringify(queue.shift()(real)) });
  });
  return queue;
}
const MB83 = Math.round(8.3 * 1024 * 1024);

test('Management, Arabic on a computer: empty, the fold, the progress card, the copy, download, delete asked in the page', { timeout: 150000 }, async () => {
  await clear();
  const { ctx, page } = await signIn();
  const queue = await fakeNext(ctx);
  try {
    await openBackups(page);
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'النسخ الاحتياطي');
    assert.strictEqual(plain(await page.textContent('#tab-backup .abk-lead')), 'ملف واحد فيه كل اللي الموقع حافظه: الطلبات، العملاء، الكوبونات، الفريق، التصميمات وملفات الطباعة، صور المنتجات وسجل النشاط.');

    // No copy yet: a friendly empty state, and nothing about "how many" or "the last one".
    assert.strictEqual(plain(await page.textContent('#bk-none b')), 'مفيش نسخة احتياطية على السيرفر');
    assert.strictEqual(plain(await page.textContent('#bk-none span')), 'اعمل واحدة، وبعدين نزّلها واحفظها في مكان آمن.');
    assert.strictEqual(await page.locator('#bk-count, #bk-last, #bk-list').count(), 0);
    // One main action; the warning about customers' details is one amber line.
    assert.strictEqual(await page.locator('#tab-backup .btn-primary').count(), 1);
    assert.strictEqual(plain(await page.textContent('#tab-backup [data-bk-make]')), 'اعمل نسخة احتياطية دلوقتي');
    assert.strictEqual(await page.locator('#tab-backup .na-note.warn').count(), 1);
    assert.strictEqual(plain(await page.textContent('#tab-backup .na-note.warn')), 'الملف فيه أسامي العملاء وأرقامهم وعناوينهم: احفظه في مكان خاص (مش لينك متشارك)، وامسح النسخ القديمة.');
    const warn = await page.locator('#tab-backup .na-note.warn span').evaluate((el) => ({ h: el.getBoundingClientRect().height, line: parseFloat(getComputedStyle(el).lineHeight) }));
    assert.ok(warn.h < warn.line * 1.5, `the warning is one line on a computer: ${JSON.stringify(warn)}`);
    assert.strictEqual(plain(await page.textContent('#tab-backup .abk-kept')), 'النسخ بتفضل على السيرفر ٣ أيام (آخر نسختين) وبعدين بتتمسح: نزّلها واحفظها في مكان آمن، زي فولدر خاص على السحابة وعلى الكمبيوتر بتاعك.');
    await shot(page, 'backup-empty-desk-ar');

    // «الملف مافيهوش إيه؟»: closed at first, and the hosting's names are not on the screen until it is opened.
    assert.strictEqual(plain(await page.textContent('#bk-fold summary')), 'الملف مافيهوش إيه؟');
    assert.strictEqual(await page.locator('#bk-fold').evaluate((el) => el.open), false);
    assert.doesNotMatch(await page.locator('#tab-backup').innerText(), /GitHub|Hostinger/);
    await page.click('#bk-fold summary');
    assert.deepStrictEqual((await page.$$eval('#bk-fold .in p', (els) => els.map((e) => e.textContent))).map(plain), [
      'كود الموقع وكلمات السر مش جوه الملف: دول محفوظين عند اللي بيدير الاستضافة.',
      'للمبرمج: الكود على GitHub، وكلمات السر والمفاتيح في إعدادات Hostinger.',
    ]);
    assert.strictEqual(await page.isVisible('#bk-fold .in p.abk-hint'), true);

    // Making one: the card with its bar, at 42% and then 80% (only the card moves), then the copy in the list.
    queue.push(
      (real) => ({ ...real, backups: [], making: { name: 'ebda3-backup-x.tar.gz', startedAt: new Date().toISOString(), done: Math.ceil(MB83 * 0.42), total: MB83, files: 104 } }),
      (real) => ({ ...real, backups: [], making: { name: 'ebda3-backup-x.tar.gz', startedAt: new Date().toISOString(), done: Math.ceil(MB83 * 0.8), total: MB83, files: 104 } }),
    );
    await page.click('[data-bk-make]');
    await page.waitForSelector('#bk-making');
    assert.strictEqual(plain(await page.textContent('#bk-making-title')), 'بنعمل النسخة الاحتياطية: ٤٢٪');
    assert.strictEqual(plain(await page.textContent('#bk-making-line')), '١٠٤ ملفات، ٨٫٣ ميجابايت. تقدر تكمّل شغلك، وهتظهر هنا أول ما تخلص.');
    assert.strictEqual(await page.getAttribute('#bk-bar', 'aria-valuenow'), '42');
    await page.waitForFunction(() => { const b = document.getElementById('bk-bar'); const r = b.firstElementChild.getBoundingClientRect().width / b.getBoundingClientRect().width; return r > 0.4 && r < 0.44; });
    assert.strictEqual(await page.isDisabled('[data-bk-make]'), true, 'one at a time');
    assert.strictEqual(await page.locator('#bk-none').count(), 0, 'not "no backup" while one is being made');
    assert.strictEqual(await page.locator('#bk-fold').evaluate((el) => el.open), true, 'the fold stays as it was left');
    await shot(page, 'backup-making-desk-ar');
    await page.evaluate(() => { document.getElementById('bk-making').dataset.mark = 'same'; });
    await page.waitForFunction(() => document.getElementById('bk-making-title').textContent.includes('٨٠'), null, { timeout: 10000 });
    assert.strictEqual(await page.getAttribute('#bk-making', 'data-mark'), 'same', 'the screen is not drawn again for the bar');
    assert.strictEqual(await page.getAttribute('#bk-bar', 'aria-valuenow'), '80');
    await page.waitForSelector('#bk-list .abk-row', { timeout: 30000 });
    assert.strictEqual(await page.locator('#bk-making').count(), 0);
    assert.strictEqual(await page.isDisabled('[data-bk-make]'), false);
    const [copy] = await copies();
    assert.ok(copy, 'the server has the copy');
    assert.strictEqual(await page.locator('#bk-list .abk-row').count(), 1);
    assert.strictEqual(plain(await page.textContent('#bk-count')), 'على السيرفر: نسخة واحدة');
    assert.strictEqual(plain(await page.textContent('#bk-last')), `آخر نسخة اتعملت: ${when(copy.at, 'ar')}`);
    const top = await page.evaluate(() => ({ last: document.getElementById('bk-last').getBoundingClientRect().bottom, list: document.getElementById('bk-list').getBoundingClientRect().top }));
    assert.ok(top.last < top.list, 'when the last one was made stands above the list');
    const first = page.locator('#bk-list .abk-row').first();
    assert.strictEqual(plain(await first.locator('b').textContent()), when(copy.at, 'ar'));
    assert.match(plain(await first.locator('small').textContent()), /^[٠-٩٫]+ (بايت|كيلوبايت|ميجابايت)، ebda3-backup-\d{8}-\d{4}\.tar\.gz$/);
    assert.strictEqual(await first.locator('small bdi').getAttribute('dir'), 'ltr');
    assert.deepStrictEqual((await first.locator('.na-acts .btn').allTextContents()).map(plain), ['نزّل', 'حذف']);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'backup-desk-ar');

    // «نزّل»: the browser's own download.
    const [dl] = await Promise.all([page.waitForEvent('download'), first.locator('[data-bk-get]').click()]);
    assert.match(dl.suggestedFilename(), /^ebda3-backup-\d{8}-\d{4}\.tar\.gz$/);
    assert.deepStrictEqual([...fs.readFileSync(await dl.path()).subarray(0, 2)], [0x1f, 0x8b], 'a gzip file');
    await waitToast(page, /التحميل بدأ: شوف التحميلات في المتصفح\./);

    // «حذف» asks in the page; Cancel keeps the copy.
    await first.locator('[data-bk-del]').click();
    await page.waitForSelector('dialog.ask-form[open]');
    assert.strictEqual(plain(await page.textContent('dialog.ask-form[open] h3')), 'تمسح النسخة دي من السيرفر؟');
    const size = plain(await first.locator('small').textContent()).split('،')[0];
    assert.strictEqual(plain(await page.textContent('dialog.ask-form[open] .cc-ask-text')), `نسخة ${when(copy.at, 'ar')} (${size}). النسخ اللي نزّلتها على جهازك بتفضل عندك.`);
    assert.deepStrictEqual((await page.locator('dialog.ask-form[open] .ask-form-btns .btn').allTextContents()).map(plain), ['إلغاء', 'امسح النسخة']);
    await shot(page, 'backup-delete-desk-ar');
    await page.click('dialog.ask-form[open] [data-cc-ask="no"]');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    assert.strictEqual((await copies()).length, 1, 'still on the server');
    assert.strictEqual(await page.locator('#bk-list .abk-row').count(), 1);
    await first.locator('[data-bk-del]').click();
    await page.click('dialog.ask-form[open] [data-cc-ask="ok"]');
    await waitToast(page, /النسخة اتمسحت من السيرفر\./);
    await page.waitForSelector('#bk-none');
    assert.deepStrictEqual(await copies(), []);
    assert.strictEqual(await page.locator('#bk-count, #bk-last').count(), 0);
    assert.strictEqual(await overflow(page), 0);
  } finally {
    await done(page, ctx, 'Management, Arabic, computer');
  }
});

test('A backup being made somewhere else, and one that could not be finished', { timeout: 90000 }, async () => {
  await clear();
  const { ctx, page } = await signIn();
  const queue = await fakeNext(ctx);
  try {
    queue.push((real) => ({ ...real, making: { elsewhere: true } }), (real) => ({ ...real, making: null, error: { code: 'backupFailed', at: new Date().toISOString(), message: 'آخر نسخة احتياطية ما خلصتش. جرّب تاني.' } }));
    await openBackups(page);
    await page.waitForSelector('#bk-making');
    assert.strictEqual(plain(await page.textContent('#bk-making-title')), 'فيه نسخة احتياطية بتتعمل…');
    assert.strictEqual(plain(await page.textContent('#bk-making-line')), 'تقدر تكمّل شغلك، وهتظهر هنا أول ما تخلص.');
    assert.strictEqual(await page.locator('#bk-bar').count(), 0);
    assert.strictEqual(await page.isDisabled('[data-bk-make]'), true);
    // The next answer: it failed. Said in a red line, and the button works again.
    await page.waitForSelector('#tab-backup .abk-error', { timeout: 10000 });
    assert.strictEqual(plain(await page.textContent('#tab-backup .abk-error')), 'آخر نسخة احتياطية ما خلصتش. جرّب تاني.');
    assert.strictEqual(await page.getAttribute('#tab-backup .abk-error', 'role'), 'alert');
    assert.strictEqual(await page.isDisabled('[data-bk-make]'), false);
    assert.strictEqual(await page.locator('#bk-making').count(), 0);
  } finally {
    await done(page, ctx, 'made elsewhere, failed');
  }
});

test('Management, Arabic on a 360 px phone: make, download and delete with 44 px controls and no sideways scroll', { timeout: 150000 }, async () => {
  await clear();
  const { ctx, page } = await signIn({ width: 360 });
  try {
    await openBackups(page);
    assert.strictEqual(plain(await page.textContent('#bk-none b')), 'مفيش نسخة احتياطية على السيرفر');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    await shot(page, 'backup-empty-phone-ar');
    await page.tap('[data-bk-make]');
    await page.waitForSelector('#bk-list .abk-row', { timeout: 30000 });
    assert.strictEqual(await page.locator('#bk-list .abk-row').count(), 1);
    assert.strictEqual(plain(await page.textContent('#bk-count')), 'على السيرفر: نسخة واحدة');
    assert.strictEqual(await overflow(page), 0);
    assert.deepStrictEqual(await small(page), []);
    // The main button fills the width; a row's two buttons share a line under the copy's name.
    const lay = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { make: r('[data-bk-make]').width, tab: r('#tab-backup').width, what: r('.abk-row .abk-what').bottom, get: r('.abk-row [data-bk-get]'), del: r('.abk-row [data-bk-del]') };
    });
    assert.ok(lay.make > lay.tab - 2, 'the main button takes the whole width');
    assert.ok(lay.get.top >= lay.what - 1 && Math.abs(lay.get.top - lay.del.top) < 2, 'the two buttons under the name, side by side');
    await page.tap('#bk-fold summary');
    assert.strictEqual(await page.isVisible('#bk-fold .in p.abk-hint'), true);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'backup-phone-ar');
    // The end of the page is clear of the phone's bottom bar.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    const end = await page.evaluate(() => ({ bar: document.getElementById('na-bottom').getBoundingClientRect().top, fold: document.getElementById('bk-fold').getBoundingClientRect().bottom }));
    assert.ok(end.fold <= end.bar, JSON.stringify(end));
    await page.evaluate(() => scrollTo(0, 0));
    const [dl] = await Promise.all([page.waitForEvent('download'), page.tap('.abk-row [data-bk-get]')]);
    assert.match(dl.suggestedFilename(), /^ebda3-backup-\d{8}-\d{4}\.tar\.gz$/);
    await page.tap('.abk-row [data-bk-del]');
    await page.waitForSelector('dialog.ask-form[open]');
    assert.deepStrictEqual(await small(page), []);
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'backup-delete-phone-ar');
    await page.tap('dialog.ask-form[open] [data-cc-ask="ok"]');
    await page.waitForSelector('#bk-none');
    assert.deepStrictEqual(await copies(), []);
  } finally {
    await done(page, ctx, 'Management, Arabic, phone');
  }
});

test('English once: two copies, the words, and the switch to Arabic without a reload', { timeout: 120000 }, async () => {
  await clear();
  // Two copies, made on the server (the second gets "-2" in its name when both fall in the same minute).
  for (let i = 0; i < 2; i++) {
    assert.strictEqual((await call('/api/admin/backups', 'POST')).status, 202);
    await settled();
  }
  const list = await copies();
  assert.strictEqual(list.length, 2);
  const { ctx, page } = await signIn({ lang: 'en' });
  try {
    await openBackups(page);
    await page.waitForSelector('#bk-list .abk-row');
    assert.strictEqual(plain(await page.textContent('#dash-title')), 'Backups');
    assert.strictEqual(plain(await page.textContent('#tab-backup .abk-lead')), 'One file with everything the site has saved: orders, customers, coupons, the team, designs and print files, product photos and the activity log.');
    assert.strictEqual(plain(await page.textContent('[data-bk-make]')), 'Make a backup now');
    assert.strictEqual(plain(await page.textContent('#bk-count')), 'On the server: 2 backups');
    assert.strictEqual(plain(await page.textContent('#bk-last')), `Last one made: ${when(list[0].at, 'en')}`);
    assert.strictEqual(plain(await page.textContent('#tab-backup .na-note.warn')), 'The file holds customers’ names, phone numbers and addresses: keep it somewhere private (not a shared link), and delete old copies.');
    assert.strictEqual(await page.locator('#bk-list .abk-row').count(), 2);
    assert.deepStrictEqual(await page.$$eval('#bk-list .abk-row', (els) => els.map((e) => e.dataset.name)), list.map((b) => b.name), 'the newest first');
    assert.match(plain(await page.locator('#bk-list .abk-row small').first().textContent()), /^[\d.]+ (B|KB|MB) · ebda3-backup-\d{8}-\d{4}(-2)?\.tar\.gz$/);
    assert.deepStrictEqual((await page.locator('#bk-list .abk-row').first().locator('.na-acts .btn').allTextContents()).map(plain), ['Download', 'Delete']);
    assert.strictEqual(plain(await page.textContent('#bk-fold summary')), 'What is not in the file?');
    await page.click('#bk-fold summary');
    assert.deepStrictEqual((await page.$$eval('#bk-fold .in p', (els) => els.map((e) => e.textContent))).map(plain), [
      'The site’s code and its passwords are not in the file: whoever runs the hosting keeps them.',
      'For the developer: the code is on GitHub; passwords and keys are in Hostinger’s settings.',
    ]);
    await page.click('#bk-list .abk-row [data-bk-del]');
    await page.waitForSelector('dialog.ask-form[open]');
    assert.strictEqual(plain(await page.textContent('dialog.ask-form[open] h3')), 'Delete this backup from the server?');
    assert.match(plain(await page.textContent('dialog.ask-form[open] .cc-ask-text')), /^The backup of .+ \([\d.]+ (B|KB|MB)\)\. Copies you downloaded to your device stay with you\.$/);
    assert.deepStrictEqual((await page.locator('dialog.ask-form[open] .ask-form-btns .btn').allTextContents()).map(plain), ['Cancel', 'Delete the backup']);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.ask-form', { state: 'detached' });
    assert.strictEqual((await copies()).length, 2, 'Esc keeps the copy');
    assert.strictEqual(await overflow(page), 0);
    await shot(page, 'backup-desk-en');
    // The other language, on the same page; the fold stays open.
    await page.click('.na-top [data-lang-toggle]');
    await page.waitForFunction(() => document.querySelector('[data-bk-make]').textContent.includes('اعمل نسخة احتياطية دلوقتي'));
    assert.strictEqual(plain(await page.textContent('#bk-count')), 'على السيرفر: نسختين');
    assert.strictEqual(await page.locator('#bk-fold').evaluate((el) => el.open), true);
  } finally {
    await done(page, ctx, 'English');
  }
});
