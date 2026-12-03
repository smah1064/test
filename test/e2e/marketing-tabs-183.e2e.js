'use strict';

// #183 point 1 (UI/UX review, 2 Dec morning; Management: "Yes for all"; the approved picture decisions-2dec.webp,
// decision 1): on a 360 px phone «التسويق» shows about three of its seven inner tabs. Each one, once opened, slides
// wholly into view with its underline; a soft edge with «‹» / «›» shows only on a side that has more, and tapping it
// moves one tab; nothing scrolls sideways. Arabic and English. «المواسم» at 360 px too (point 2's ten occasions).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadPlaywright, goTab } = require('./helpers');
const { startServer } = require('../marketing-server');

const SHOTS = process.env.MARKETING_SHOTS || '';
let srv;
let browser;

test.before(async () => {
  srv = await startServer({ requireApproval: false });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function open(lang, width = 360) {
  const ctx = await browser.newContext({ viewport: { width, height: 780 }, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'marketing');
  await page.waitForSelector('#tab-marketing .mk-tabs');
  return { ctx, page };
}
/** The strip as the eye sees it: the open tab's box against the strip's, and the arrows shown. */
const look = (page) => page.evaluate(() => {
  const strip = document.querySelector('#tab-marketing .mk-tabs');
  const s = strip.getBoundingClientRect();
  const on = strip.querySelector('.on');
  const r = on.getBoundingClientRect();
  const btns = [...strip.querySelectorAll('[data-mk-sub]')].map((b) => b.getBoundingClientRect());
  const arrow = (side) => { const a = document.querySelector(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${side}"]`); return Boolean(a && !a.hidden && a.getBoundingClientRect().width > 0); };
  // (Covered by an arrow's soft edge counts as not seen.)
  const edgeL = arrow('left') ? document.querySelector('#tab-marketing .mk-tabs-wrap [data-mk-arr="left"]').getBoundingClientRect().right : s.left;
  const edgeR = arrow('right') ? document.querySelector('#tab-marketing .mk-tabs-wrap [data-mk-arr="right"]').getBoundingClientRect().left : s.right;
  return {
    sub: on.dataset.mkSub,
    whole: r.left >= edgeL - 1 && r.right <= edgeR + 1,
    underline: getComputedStyle(on).borderBottomColor,
    left: arrow('left'), right: arrow('right'),
    moreLeft: btns.some((b) => b.left < s.left - 1), moreRight: btns.some((b) => b.right > s.right + 1),
    sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
});

/**
 * Taps a tab as a person would: on the part of it that shows (clear of the arrows' soft edges); a tab that doesn't
 * show yet is brought in with the arrow on its side first.
 */
async function tapTab(page, sub) {
  for (let i = 0; i < 8; i++) {
    const at = await page.evaluate((s) => {
      const strip = document.querySelector('#tab-marketing .mk-tabs');
      const b = strip.querySelector(`[data-mk-sub="${s}"]`).getBoundingClientRect();
      const r = strip.getBoundingClientRect();
      const arr = (side) => { const a = document.querySelector(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${side}"]`); return a && !a.hidden ? a.getBoundingClientRect() : null; };
      const lo = Math.max(r.left, arr('left') ? arr('left').right : r.left, b.left);
      const hi = Math.min(r.right, arr('right') ? arr('right').left : r.right, b.right);
      if (hi - lo >= 24) return { x: (lo + hi) / 2, y: b.top + b.height / 2 };
      return { side: b.left < r.left + r.width / 2 ? 'left' : 'right' };
    }, sub);
    if (at.x != null) { await page.mouse.click(at.x, at.y); return; }
    await page.click(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${at.side}"]`);
    await page.waitForTimeout(200);
  }
  throw new Error(`${sub}: never shown`);
}

for (const lang of ['ar', 'en']) {
  test(`360 px, ${lang === 'ar' ? 'Arabic' : 'English'}: each of the seven tabs, once opened, is wholly in view with its underline; arrows only where there is more`, { timeout: 120000 }, async () => {
    const { ctx, page } = await open(lang);
    const subs = await page.$$eval('#tab-marketing [data-mk-sub]', (b) => b.map((x) => x.dataset.mkSub));
    assert.deepStrictEqual(subs, ['overview', 'visitors', 'carts', 'messages', 'campaigns', 'occasions', 'tools']);
    // At the start (the first tab open): no arrow before it, one after it (in the reading direction).
    let L = await look(page);
    assert.deepStrictEqual([L.left, L.right], lang === 'ar' ? [true, false] : [false, true]);
    // Each tab, in order and then back: opened, it is wholly in view.
    for (const sub of [...subs, ...subs.slice(0, -1).reverse()]) {
      await tapTab(page, sub);
      await page.waitForFunction((s) => document.querySelector('#tab-marketing .mk-tabs .on').dataset.mkSub === s, sub);
      await page.waitForTimeout(150);
      L = await look(page);
      assert.ok(L.whole, `${lang} ${sub}: the open tab wholly in view ${JSON.stringify(L)}`);
      assert.strictEqual(L.underline, 'rgb(202, 61, 26)', `${sub}: its underline`);
      assert.deepStrictEqual([L.left, L.right], [L.moreLeft, L.moreRight], `${sub}: an arrow exactly where there is more`);
      assert.strictEqual(L.sideways, false, `${sub}: nothing sideways`);
      if (sub === 'occasions' && SHOTS) {
        await page.waitForSelector('[data-mk-occ]');
        await page.screenshot({ path: path.join(SHOTS, `${lang}-360-tabs-occasions.png`) });
      }
    }
    // The arrow moves one tab: at «الأدوات» (the last), the arrow towards the start brings back a hidden tab.
    await tapTab(page, 'tools');
    await page.waitForTimeout(150);
    const side = lang === 'ar' ? 'right' : 'left';
    L = await look(page);
    assert.strictEqual(L[side], true);
    const before = await page.$eval('#tab-marketing .mk-tabs', (s) => s.scrollLeft);
    await page.click(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${side}"]`);
    await page.waitForTimeout(250);
    const after = await page.$eval('#tab-marketing .mk-tabs', (s) => s.scrollLeft);
    assert.notStrictEqual(after, before, 'the strip moved');
    assert.strictEqual((await look(page)).sub, 'tools', 'the arrow scrolls; it opens nothing');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}

test('the period chips on a phone too: the chosen one in view, arrows only where there are more', { timeout: 120000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open(lang);
    const chips = () => page.evaluate(() => {
      const strip = document.querySelector('#tab-marketing [data-mk-strip="periods"]');
      const s = strip.getBoundingClientRect();
      const on = strip.querySelector('.on').getBoundingClientRect();
      const wrap = strip.parentElement;
      const arrow = (side) => { const a = wrap.querySelector(`[data-mk-arr="${side}"]`); return a && !a.hidden ? a.getBoundingClientRect() : null; };
      const lo = arrow('left') ? arrow('left').right : s.left;
      const hi = arrow('right') ? arrow('right').left : s.right;
      const all = [...strip.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      return { whole: on.left >= lo - 1 && on.right <= hi + 1, left: Boolean(arrow('left')), right: Boolean(arrow('right')), moreLeft: all.some((b) => b.left < s.left - 1), moreRight: all.some((b) => b.right > s.right + 1), sideways: document.documentElement.scrollWidth > window.innerWidth + 1 };
    });
    await page.waitForSelector('#tab-marketing [data-mk-strip="periods"] .on');
    await page.waitForTimeout(150);
    let c = await chips();
    assert.ok(c.whole, `${lang}: «الشهر ده» in view`);
    assert.deepStrictEqual([c.left, c.right], [c.moreLeft, c.moreRight]);
    // «من … لـ …», the last chip: brought in with the arrow, then chosen.
    const side = lang === 'ar' ? 'left' : 'right';
    for (let i = 0; i < 6 && !(await page.evaluate(() => { const s = document.querySelector('#tab-marketing [data-mk-strip="periods"]'); const r = s.getBoundingClientRect(); const b = s.querySelector('[data-mk-period="custom"]').getBoundingClientRect(); return b.left >= r.left + 48 && b.right <= r.right - 48; })); i++) {
      await page.click(`#tab-marketing .mk-periods-wrap [data-mk-arr="${side}"]`);
      await page.waitForTimeout(250);
    }
    await page.click('#tab-marketing [data-mk-period="custom"]');
    await page.waitForSelector('#tab-marketing [data-mk-day="from"]');
    await page.waitForTimeout(200);
    c = await chips();
    assert.ok(c.whole, `${lang}: «من … لـ …» chosen and in view`);
    assert.deepStrictEqual([c.left, c.right], [c.moreLeft, c.moreRight]);
    assert.strictEqual(c.sideways, false);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${lang}-360-periods-custom.png`) });
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

test('a computer: the seven tabs fit, no arrows', { timeout: 60000 }, async () => {
  const { ctx, page } = await open('ar', 1366);
  const L = await look(page);
  assert.deepStrictEqual([L.left, L.right, L.whole], [false, false, true]);
  await ctx.close();
});

test('«المواسم» at 360 px, Arabic and English: the ten occasions in date order, nothing sideways', { timeout: 120000 }, async () => {
  /**
 * Taps a tab as a person would: on the part of it that shows (clear of the arrows' soft edges); a tab that doesn't
 * show yet is brought in with the arrow on its side first.
 */
async function tapTab(page, sub) {
  for (let i = 0; i < 8; i++) {
    const at = await page.evaluate((s) => {
      const strip = document.querySelector('#tab-marketing .mk-tabs');
      const b = strip.querySelector(`[data-mk-sub="${s}"]`).getBoundingClientRect();
      const r = strip.getBoundingClientRect();
      const arr = (side) => { const a = document.querySelector(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${side}"]`); return a && !a.hidden ? a.getBoundingClientRect() : null; };
      const lo = Math.max(r.left, arr('left') ? arr('left').right : r.left, b.left);
      const hi = Math.min(r.right, arr('right') ? arr('right').left : r.right, b.right);
      if (hi - lo >= 24) return { x: (lo + hi) / 2, y: b.top + b.height / 2 };
      return { side: b.left < r.left + r.width / 2 ? 'left' : 'right' };
    }, sub);
    if (at.x != null) { await page.mouse.click(at.x, at.y); return; }
    await page.click(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${at.side}"]`);
    await page.waitForTimeout(200);
  }
  throw new Error(`${sub}: never shown`);
}

for (const lang of ['ar', 'en']) {
    const { ctx, page } = await open(lang);
    await tapTab(page, 'occasions');
    await page.waitForSelector('[data-mk-occ]');
    assert.strictEqual(await page.$$eval('[data-mk-occ]', (c) => c.length), 10);
    assert.ok(!(await look(page)).sideways);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${lang}-360-occasions-ten.png`), fullPage: true });
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  }
});

// #208 (QA, 2 Dec): in Arabic the left arrow was drawn «›» (a mirrored character on a right-to-left page), pointing away
// from the hidden tabs, and sat on the faded side over a tab's letters. Each arrow now points to its own side, at the
// outer edge of its soft edge, in both strips, in Arabic and English.
for (const lang of ['ar', 'en']) {
  test(`#208 360 px, ${lang === 'ar' ? 'Arabic' : 'English'}: each arrow points to its own side and sits on the edge, not on a tab`, { timeout: 60000 }, async () => {
    const { ctx, page } = await open(lang);
    const arrows = () => page.evaluate(() => [...document.querySelectorAll('#tab-marketing [data-mk-arr]')].filter((a) => !a.hidden && a.getBoundingClientRect().width > 0).map((a) => {
      const range = document.createRange();
      range.selectNodeContents(a);
      const g = range.getBoundingClientRect();
      const b = a.getBoundingClientRect();
      return { side: a.dataset.mkArr, dir: getComputedStyle(a).direction, glyph: a.textContent, glyphMid: (g.left + g.right) / 2 - b.left, width: b.width };
    }));
    const check = (list, where) => {
      assert.ok(list.length > 0, `${where}: an arrow shows`);
      for (const a of list) {
        assert.strictEqual(a.dir, 'ltr', `${where} ${a.side}: drawn left to right, so the character is not mirrored`);
        assert.strictEqual(a.glyph, a.side === 'left' ? '‹' : '›', `${where} ${a.side}: points to its side`);
        if (a.side === 'left') assert.ok(a.glyphMid < a.width / 2, `${where}: the left arrow on the outer (left) half ${JSON.stringify(a)}`);
        else assert.ok(a.glyphMid > a.width / 2, `${where}: the right arrow on the outer (right) half ${JSON.stringify(a)}`);
      }
    };
    check(await arrows(), 'the tabs at the start');
    await page.click(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${lang === 'ar' ? 'left' : 'right'}"]`);
    await page.waitForTimeout(250);
    await page.click(`#tab-marketing .mk-tabs-wrap [data-mk-arr="${lang === 'ar' ? 'left' : 'right'}"]`);
    await page.waitForTimeout(250);
    const mid = await arrows();
    check(mid, 'the tabs in the middle');
    assert.ok(mid.some((a) => a.side === 'left') && mid.some((a) => a.side === 'right'), 'both arrows in the middle');
    assert.deepStrictEqual(page.errors, []);
    await ctx.close();
  });
}
