'use strict';

// «المخزن» #229 (points 1 and 2, the UI/UX review approved by Management "Yes 1 to 4", 3 Dec 2026; the picture
// docs/uiux/review-2026-12-03-0630 on claude/eloquent-franklin-47zp5q): on a 360 px phone the row of 9 parts shows 4,
// so the open one was out of sight. Now the open part slides into view, marked, with «‹» / «›» only on a side that has
// more (as Marketing's tabs, #183); and the part's 3–4-line lead waits behind «ⓘ» next to the open part's name (as the
// books', #186): a tap shows it, another hides it. Arabic and English; on a computer nothing changes (the lead shows,
// no «ⓘ», no arrows). Nothing sideways; no page errors. Screenshots: WH_SHOTS=<dir>.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, startServer, goTab } = require('./helpers');

const SHOTS = process.env.WH_SHOTS || '';
const PARTS = ['home', 'items', 'in', 'out', 'ws', 'count', 'buy', 'qr', 'rep'];
let srv;
let browser;

test.before(async () => {
  srv = await startServer();
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open({ width = 360, lang = 'ar' } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: 1, ...(phone ? { hasTouch: true } : {}) });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); sessionStorage.removeItem('pod-wh-view'); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'warehouse');
  await page.waitForSelector('#wh-root .parts');
  return { ctx, page };
}
/** Where the open part is against its strip and the screen, the arrows shown, and how far the page goes sideways. */
const look = (page) => page.evaluate(() => {
  const strip = document.querySelector('#wh-root [data-wh-strip]');
  const on = strip.querySelector('.part.on');
  const s = strip.getBoundingClientRect();
  const r = on.getBoundingClientRect();
  const arrows = [...document.querySelectorAll('#wh-root [data-wh-arr]')].filter((a) => !a.hidden).map((a) => a.dataset.whArr).sort();
  const parts = [...strip.querySelectorAll('.part')].map((b) => b.getBoundingClientRect());
  return {
    view: on.dataset.whView,
    selected: on.getAttribute('aria-selected'),
    inStrip: r.left >= s.left - 1 && r.right <= s.right + 1,
    onScreen: r.left >= -1 && r.right <= window.innerWidth + 1,
    arrows,
    more: { left: parts.some((p) => p.left < s.left - 1), right: parts.some((p) => p.right > s.right + 1) },
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});
/** Until the strip's smooth slide has ended (the same place three times running, 100 ms apart). */
async function settle(page) {
  const at = () => page.evaluate(() => { const s = document.querySelector('#wh-root [data-wh-strip]'); return s ? s.scrollLeft : null; });
  let last = await at();
  let same = 0;
  for (let i = 0; i < 40 && same < 3; i += 1) {
    await page.waitForTimeout(100);
    const now = await at();
    same = now === last ? same + 1 : 0;
    last = now;
  }
}

for (const lang of ['ar', 'en']) {
  test(`#229 (1) phone, ${lang}: every part, once opened, is in view and marked; arrows only on a side with more`, async () => {
    const { ctx, page } = await open({ lang });
    const names = await page.$$eval('#wh-root [data-wh-strip] .part', (els) => els.map((e) => e.dataset.whView));
    assert.deepStrictEqual(names, PARTS, 'Management sees the 9 parts');
    // Before the fix the strip stayed on the first four whatever was open: the 6th to 9th were out of sight.
    for (const v of [...PARTS.slice(4), ...PARTS.slice(0, 4).reverse()]) {
      await page.click(`#wh-root [data-wh-view="${v}"]`);
      await page.waitForSelector(`#wh-root .wh-body[data-wh-part="${v}"]`);
      await settle(page);
      const l = await look(page);
      assert.strictEqual(l.view, v);
      assert.strictEqual(l.selected, 'true');
      assert.ok(l.inStrip && l.onScreen, `${lang} «${v}»: the open part is wholly in view`);
      assert.deepStrictEqual(l.arrows, ['left', 'right'].filter((s) => l.more[s]), `${lang} «${v}»: an arrow only where there is more`);
      assert.ok(l.sideways <= 1, `${lang} «${v}»: ${l.sideways}px sideways`);
      if (SHOTS && v === 'rep') await page.screenshot({ path: path.join(SHOTS, `wh-fix-tabs-${lang}-360-rep.png`) });
    }
    // Opened from elsewhere (as «سجّل» in the books does): in view too.
    await page.evaluate(() => window.AdminWarehouse.open('qr'));
    await page.waitForSelector('#wh-root .wh-body[data-wh-part="qr"]');
    await settle(page);
    assert.ok((await look(page)).inStrip);
    // «›» / «‹» take one part more towards their side.
    await page.evaluate(() => window.AdminWarehouse.open('home'));
    await page.waitForSelector('#wh-root .wh-body[data-wh-part="home"]');
    await settle(page);
    const side = (await look(page)).arrows[0];
    assert.ok(side, 'on «الرئيسية» the other parts are past one side');
    const before = await page.$eval('#wh-root [data-wh-strip]', (s) => s.scrollLeft);
    await page.click(`#wh-root [data-wh-arr="${side}"]`);
    await settle(page);
    assert.notStrictEqual(await page.$eval('#wh-root [data-wh-strip]', (s) => s.scrollLeft), before, 'the arrow moved the strip');
    assert.ok((await page.$eval(`#wh-root [data-wh-arr="${side}"]`, (a) => a.getBoundingClientRect().height)) >= 44);
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });

  test(`#229 (2) phone, ${lang}: the lead waits behind «ⓘ» next to the open part's name, and the work starts higher`, async () => {
    const { ctx, page } = await open({ lang });
    for (const v of ['home', 'count', 'rep']) {
      await page.click(`#wh-root [data-wh-view="${v}"]`);
      await page.waitForSelector(`#wh-root .wh-body[data-wh-part="${v}"]`);
      const name = await page.textContent('#wh-root .wh-tabname b');
      assert.strictEqual(name, await page.textContent(`#wh-root [data-wh-view="${v}"]`).then((x) => x.replace(/\s*[\d٠-٩]+$/, '').trim()));
      assert.ok(await page.locator('#wh-root .lead').isHidden(), `«${v}»: the lead is folded`);
      const info = page.locator('#wh-root [data-wh-info]');
      assert.strictEqual(await info.getAttribute('aria-expanded'), 'false');
      assert.ok((await info.evaluate((e) => e.getBoundingClientRect().height)) >= 44);
      const folded = await page.$eval('#wh-root .wh-body', (b) => b.getBoundingClientRect().top);
      await info.click();
      assert.ok(await page.locator('#wh-root .lead').isVisible(), `«${v}»: «ⓘ» shows the lead`);
      assert.strictEqual(await info.getAttribute('aria-expanded'), 'true');
      const shown = await page.$eval('#wh-root .wh-body', (b) => b.getBoundingClientRect().top);
      assert.ok(shown - folded >= 40, `«${v}»: the work starts ${shown - folded}px higher with the lead folded`);
      if (SHOTS && v === 'count') await page.screenshot({ path: path.join(SHOTS, `wh-fix-lead-${lang}-360-open.png`) });
      await info.click();
      assert.ok(await page.locator('#wh-root .lead').isHidden(), `«${v}»: a second tap hides it`);
    }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `wh-fix-lead-${lang}-360.png`) });
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('#229 on a computer: nothing changes (the lead shows, no «ⓘ», no arrows, the parts on their row)', async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open({ width: 1366, lang });
    await page.click('#wh-root [data-wh-view="rep"]');
    await page.waitForSelector('#wh-root .wh-body[data-wh-part="rep"]');
    assert.ok(await page.locator('#wh-root .lead').isVisible());
    assert.ok(await page.locator('#wh-root [data-wh-info]').isHidden());
    assert.ok(await page.locator('#wh-root .wh-tabname').isHidden());
    assert.strictEqual(await page.locator('#wh-root [data-wh-arr]:visible').count(), 0);
    const tops = await page.$$eval('#wh-root [data-wh-strip] .part', (els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().top)))]);
    assert.strictEqual(tops.length, 1, 'the 9 parts on one row');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});
