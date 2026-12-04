'use strict';
// Draws the «no printing in house» pictures for «الإنتاج», the job card and «اليوم» (docs/no-inhouse/plan.md §3.1,
// stage 0), inside the real dashboard with real orders (seed.js), for Management's approval before any code.
// Run (a browser run, under the shared lock):
//   flock -w 3600 <scratchpad>/browser.lock node docs/no-inhouse/mockup/production/render.js [shot…]
// → docs/no-inhouse/pictures/ni-<n>-<id>-<lang>-<width>.png, plus the "before" ones (ar, 1366) from the unchanged page.
// Only what changes is rewritten in the page (after.js); everything else is the dashboard's own.
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, goTab } = require('../../../../test/e2e/helpers');
const { seed } = require('./seed');
const after = require('./after');

const OUT = path.join(__dirname, '..', '..', 'pictures');
const only = process.argv.slice(2);
const want = (id) => !only.length || only.includes(id);

async function signIn(browser, srv, lang, width) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror', String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await page.evaluate(() => { for (const id of ['emergency-bar', 'weak-pw']) { const x = document.getElementById(id); if (x) x.hidden = true; } for (const x of document.querySelectorAll('.weak-pw, [data-weak-pw]')) x.hidden = true; });
  return { ctx, page, phone };
}

async function shot(page, file, { full = true } = {}) {
  await page.mouse.move(1, 1);
  await page.waitForTimeout(250);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (wide > 1) console.error(`!! ${path.basename(file)}: ${wide}px sideways`);
  const small = await page.evaluate(() => [...document.querySelectorAll('.ni-new button, .ni-new .btn, [data-ni] button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.innerText.trim()).slice(0, 5));
  if (small.length) console.error(`!! ${path.basename(file)}: buttons under 44px: ${small.join(' | ')}`);
  await page.screenshot({ path: file, fullPage: full });
  console.log(file);
}

const showBar = (page) => page.evaluate(() => { const b = document.getElementById('na-bottom'); if (b) b.hidden = false; });
async function openQueue(page) {
  await showBar(page);
  await goTab(page, 'queue');
  await page.waitForSelector('#stats [data-q-filter="all"]');
  await page.waitForTimeout(600);
}
async function openCard(page, itemId) {
  await page.click(`[data-toggle-item="${itemId}"]`);
  await page.waitForSelector('.na-panel-body .na-job-top', { timeout: 15000 });
  await page.waitForTimeout(500);
}
async function closeCard(page) {
  const x = page.locator('[data-panel-close], .na-panel-x').first();
  if (await x.isVisible().catch(() => false)) await x.click();
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
}

(async () => {
  const browser = await loadPlaywright().chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const lang of ['ar', 'en']) {
      const srv = await startServer();
      try {
        const S = await seed(srv.base, lang);
        const api = (url, method, body) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${S.token}` }, body: body && JSON.stringify(body) });
        // ---- Before (today's page, unchanged): Arabic, computer only. Omar's T-shirt is "being made" by us, as today. ----
        if (lang === 'ar' && (want('before') || !only.length)) {
          await api(`/api/admin/items/${S.tee.id}`, 'PATCH', { status: 'printing' });
          const { ctx, page } = await signIn(browser, srv, lang, 1366);
          await openQueue(page);
          await shot(page, path.join(OUT, 'ni-1-before-production-ar-1366.png'));
          await openCard(page, S.mug.id);
          await shot(page, path.join(OUT, 'ni-2a-before-card-unsent-ar-1366.png'), { full: false });
          await closeCard(page);
          await openCard(page, S.back.id);
          await shot(page, path.join(OUT, 'ni-2b-before-card-back-ar-1366.png'), { full: false });
          await closeCard(page);
          await goTab(page, 'today');
          await page.waitForTimeout(800);
          await shot(page, path.join(OUT, 'ni-3-before-today-ar-1366.png'));
          await ctx.close();
          await api(`/api/admin/items/${S.tee.id}`, 'PATCH', { status: 'queued' });
        }
        // ---- After: the proposed pages ----
        for (const width of [1366, 360]) {
          const { ctx, page, phone } = await signIn(browser, srv, lang, width);
          const ids = { mug: S.mug.id, tee: S.tee.id, plain: S.plain.id, back: S.back.id, late: S.late.id, awayTee: S.awayTee.id, awayMug: S.awayMug.id };
          if (want('production')) {
            await openQueue(page);
            await after.production(page, lang, ids, phone);
            await shot(page, path.join(OUT, `ni-1-production-${lang}-${width}.png`));
          }
          if (want('card-unsent')) {
            await openQueue(page);
            await openCard(page, S.mug.id);
            await after.production(page, lang, ids, phone);
            await after.cardUnsent(page, lang, ids, phone);
            await shot(page, path.join(OUT, `ni-2a-card-unsent-${lang}-${width}.png`), { full: false });
            await closeCard(page);
          }
          if (want('card-back')) {
            await openQueue(page);
            await openCard(page, S.back.id);
            await after.production(page, lang, ids, phone);
            await after.cardBack(page, lang, ids, phone);
            await shot(page, path.join(OUT, `ni-2b-card-back-${lang}-${width}.png`), { full: false });
            await closeCard(page);
          }
          if (want('today')) {
            await showBar(page);
            await goTab(page, 'today');
            await page.waitForTimeout(800);
            await after.today(page, lang, phone);
            await shot(page, path.join(OUT, `ni-3-today-${lang}-${width}.png`));
          }
          await ctx.close();
        }
      } finally {
        await srv.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
