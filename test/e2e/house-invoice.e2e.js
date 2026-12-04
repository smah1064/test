'use strict';

// «سجّل فاتورتهم» in the browser (Management's approval of the N-7 pictures, 3 Dec 2026, #240 additions 4 to 6;
// pictures docs/no-inhouse/pictures/ni-7a-*, ni-7b-*): on a printer's account «سجّل فاتورتهم» replaces «فاتورة جديدة»;
// the side sheet ticks last month's open jobs by itself, shows «فاتورتهم · شغلنا المتعلّم · الفرق», a difference's
// three reasons; «صلّح سعر شغلانة» brings it to zero and saving marks the jobs «اتطابقت مع فاتورة …». The expense form
// says «طباعة» is closed and an old «طباعة» expense is tagged. Arabic and English, 1366 and 360: nothing sideways, every
// button at least 44 px, no browser dialog, no page error. HINV_SHOTS=<dir> saves screenshots there.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');
const finance = require('../../src/finance');

const SHOTS = process.env.HINV_SHOTS || '';
const today = finance.dayOf(new Date().toISOString());
const first = `${today.slice(0, 8)}01`;
const lastEnd = finance.addDays(first, -1);
const lastStart = `${lastEnd.slice(0, 8)}01`;
const day = (n) => `${lastStart.slice(0, 8)}${String(n).padStart(2, '0')}`;
const NAME = { ar: 'مطبعة النور', en: 'Al Nour Print' };
// Last month's jobs (3,300 in all; the canvas 450 on our list, 600 on theirs), one redone free; this month's one.
const JOBS = [
  ['n1', 1384, 'تيشيرت قطن كلاسيك M', 'Classic cotton T-shirt M', 'dtf', 10, 1, 650, day(3)],
  ['n2', 1391, 'مج سيراميك أبيض 11oz', 'White ceramic mug 11oz', 'sublimation', 24, 1, 480, day(6)],
  ['n3', 1397, 'دعوات عيد ميلاد A6 × 50', 'Birthday invitations A6 × 50', 'paper', 1, 1, 350, day(9)],
  ['n4', 1402, 'تيشيرت أطفال 8Y', 'Kids T-shirt 8Y', 'dtf', 6, 1, 300, day(12)],
  ['n5', 1405, 'لوحة كانفاس 40×60', 'Canvas print 40×60', 'canvas', 1, 1, 450, day(15)],
  ['n6', 1410, 'هودي XL', 'Hoodie XL', 'dtf', 4, 2, 520, day(18)],
  ['n7', 1413, 'مج سحري 11oz', 'Magic mug 11oz', 'sublimation', 12, 1, 360, day(21)],
  ['n8', 1416, 'ستيكرز A4 × 20', 'Stickers A4 × 20', 'paper', 1, 1, 190, day(25)],
  ['n9', 1384, 'تيشيرت قطن كلاسيك M', 'Classic cotton T-shirt M', 'dtf', 2, 1, 0, day(27), true],
  ['d1', 1426, 'تيشيرت قطن كلاسيك L', 'Classic cotton T-shirt L', 'dtf', 4, 1, 260, first],
];

let browser;
test.before(async () => { browser = await loadPlaywright().chromium.launch(); });
test.after(async () => { if (browser) await browser.close(); });

async function seed(srv, lang) {
  const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const token = (await (await post('/api/admin/login', { password: 'secret' })).json()).token;
  const house = await (await post('/api/admin/houses', { name: NAME[lang], whatsapp: '01112223344' }, { Authorization: `Bearer ${token}` })).json();
  assert.ok(house.id, JSON.stringify(house));
  const partyId = `h-${house.id}`;
  srv.store.mutate((db) => {
    db.jobCharges ||= [];
    for (const [no, order, ar, en, process, pieces, sides, amount, date, redo] of JOBS) {
      db.jobCharges.push({ id: `job-${no}`, partyId, houseId: house.id, itemId: null, orderId: null, orderNo: order, date, amount, priced: true, text: lang === 'ar' ? ar : en, productId: 'mug', sides, pieces, process, ...(redo ? { redo: true } : {}), createdAt: `${date}T09:30:00.000Z` });
    }
    db.expenses ||= [];
    db.expenses.push({ id: 'x1', date: today, category: 'printing', amount: 250, description: lang === 'ar' ? 'بانر للمحل' : 'Shop banner', placeId: 'cash', createdAt: `${today}T10:00:00.000Z` });
  });
  return { partyId };
}

async function noSideways(page, what) {
  const wide = await page.evaluate(() => {
    const d = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const b = document.querySelector('dialog[open] .fin-sheet-body');
    return Math.max(d, b ? b.scrollWidth - b.clientWidth : 0);
  });
  assert.ok(wide <= 1, `${what}: ${wide}px sideways`);
}
async function bigEnough(page, scope, what) {
  const small = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((el) => el.offsetParent !== null).map((el) => {
    const r = el.getBoundingClientRect();
    return { t: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
  }).filter((x) => x.w < 44 || x.h < 44), scope);
  assert.deepStrictEqual(small, [], `${what}: buttons under 44 px`);
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name), fullPage: true }); } };

for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`«سجّل فاتورتهم» and the closed «طباعة»: ${lang}, ${width}`, async () => {
      const srv = await startServer();
      const phone = width < 1000;
      const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
      try {
        const { partyId } = await seed(srv, lang);
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        const errors = [];
        const dialogs = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
        await page.goto(`${srv.base}/admin`);
        await page.fill('#password', 'secret');
        await page.click('#login button[type=submit]');
        await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');

        // The printer's account: «سجّل فاتورتهم», never «فاتورة جديدة».
        await goTab(page, 'parties');
        await page.click(`#tab-parties [data-fin-party="${partyId}"] .fin-name`);
        await page.waitForSelector('#tab-parties [data-fin-screen="account"] [data-fin-jobs]');
        const acc = page.locator('#tab-parties [data-fin-screen="account"]');
        assert.strictEqual(await acc.locator('[data-fin="bill-new"]').count(), 0, 'no «فاتورة جديدة» on a printer\'s account');
        const rec = acc.locator('[data-fin="hinv-new"]');
        assert.strictEqual((await rec.innerText()).trim(), lang === 'ar' ? 'سجّل فاتورتهم' : 'Record their invoice');
        await rec.click();

        // The sheet: last month's 9 jobs ticked by themselves (3,300), this month's not.
        const sheet = page.locator('dialog.fin-hi-sheet[open]');
        await sheet.waitFor();
        const ticked = await sheet.locator('[data-hi-tick]:checked').evaluateAll((els) => els.map((e) => e.dataset.hiTick));
        assert.deepStrictEqual(ticked.sort(), JOBS.filter((j) => j[0] !== 'd1').map((j) => `job-${j[0]}`).sort());
        assert.ok(!(await sheet.locator('[data-hi-tick="job-d1"]').isChecked()));
        const strip = await sheet.locator('[data-hi-cmp]').innerText();
        assert.match(strip, lang === 'ar' ? /٣٬٣٠٠/ : /3,300/);
        assert.ok(await sheet.locator('[data-hi-diff]').isHidden(), 'no difference before their total');
        await sheet.locator('[data-hi="no"]').fill('2741');
        await sheet.locator('[data-hi="total"]').fill('3450');
        // A difference of 150: its three reasons.
        await sheet.locator('[data-hi-diff]').waitFor();
        assert.match(await sheet.locator('[data-hi-diffh]').innerText(), lang === 'ar' ? /١٥٠/ : /150/);
        assert.strictEqual(await sheet.locator('[data-hi-opt]').count(), 3);
        await sheet.locator('[data-hi-opt="fix"] input[type=radio]').check();
        await sheet.locator('[data-hi-fixbox] select').selectOption('job-n5');
        // Its price on their invoice starts as what makes the difference zero.
        assert.strictEqual(await sheet.locator('[data-hi="fixAmount"]').inputValue(), '600');
        await sheet.locator('[data-hi-zero].ok').waitFor();
        assert.ok(await sheet.locator('[data-hi-listbox]').isVisible(), 'the price list can follow');
        assert.strictEqual(await sheet.locator('[data-hi-row="job-n5"] [data-hi-fixtag]').count(), 1);
        assert.match(await sheet.locator('[data-hi-list]').innerText(), lang === 'ar' ? /٣٬٥٦٠.*٣٬٧١٠/ : /3,560.*3,710/);
        await noSideways(page, `sheet ${lang} ${width}`);
        await bigEnough(page, 'dialog.fin-hi-sheet[open] button, dialog.fin-hi-sheet[open] .fin-hi-cbox, dialog.fin-hi-sheet[open] .fin-hi-jrow, dialog.fin-hi-sheet[open] .fin-hi-opt > label', `sheet ${lang} ${width}`);
        await shot(page, `hinv-sheet-${lang}-${width}.png`);
        // Saved: the jobs marked, the sheet gone, their balance up by 150 only.
        await sheet.locator('[data-hi-save]').click();
        await page.waitForSelector('dialog.fin-hi-sheet', { state: 'detached' });
        await page.waitForFunction(() => document.querySelectorAll('#tab-parties [data-fin-matched]').length >= 9);
        const tile = await acc.locator('[data-fin-tile="balance"] b').innerText();
        assert.match(tile, lang === 'ar' ? /٣٬٧١٠/ : /3,710/);
        await noSideways(page, `account ${lang} ${width}`);
        await shot(page, `hinv-account-${lang}-${width}.png`);

        // The expense form: «طباعة» no longer offered, the note and its button; the old one tagged.
        await goTab(page, 'accounts');
        await page.click('#acc-parts [data-acc-view="expenses"]');
        await page.waitForSelector('#acc-exp-list [data-exp="x1"]');
        if (phone) {
          await page.click('#acc-exp-open');
          await page.waitForSelector('#acc-exp-form:not([hidden])');
        }
        const cats = await page.locator('#exp-cat option').evaluateAll((els) => els.map((e) => e.value));
        assert.ok(!cats.includes('printing') && cats.includes('blanks') && cats.includes('supplies') && !cats.includes('materials'), cats.join()); // (W-95 / D-73: «خامات» became «خامات سادة» and «مستلزمات إنتاج»)
        const note = page.locator('#acc-exp-closed');
        assert.match(await note.innerText(), lang === 'ar' ? /«طباعة» مش نوع مصروف خلاص/ : /“Printing” is no longer an expense type/);
        await page.waitForSelector('#acc-exp-list [data-exp="x1"] [data-exp-closed]');
        await noSideways(page, `expenses ${lang} ${width}`);
        await bigEnough(page, '#acc-exp-closed button', `expense note ${lang} ${width}`);
        await shot(page, `hinv-expense-${lang}-${width}.png`);
        // Its button opens «المطابع والورش».
        await note.locator('[data-acc-go="parties"]').click();
        await page.waitForSelector('#tab-parties', { state: 'visible' });
        assert.deepStrictEqual(errors, []);
        assert.deepStrictEqual(dialogs, []);
      } finally {
        await ctx.close();
        await srv.close();
      }
    });
  }
}
