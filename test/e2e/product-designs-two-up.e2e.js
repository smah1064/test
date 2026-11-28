'use strict';

// Product page on phones: the ready designs under a product stand two per row at 600px and less (they were one
// per row: 24 designs took about 15 screens), their buttons ("Order as is", "Edit") are one above the other and
// 44 px tall, nothing is cut or leaves its card, and the page doesn't scroll sideways at 360px, in Arabic and
// English. Computers (1366px) look exactly as without the change.
//
// "Without the change" is the same page with the section cut out of styles.css.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

const SECTION_START = '/* ==========================================================================\n   Product page on phones: ready designs two per row';
const SECTION_END = '/* (end of Product page on phones: ready designs two per row) */';

let srv;
let browser;
let devices;
test.before(async () => {
  srv = await startServer();
  const pw = loadPlaywright();
  devices = pw.devices;
  browser = await pw.chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function openProduct(lang, opts, without = false) {
  const { defaultBrowserType, ...rest } = opts; // (Chromium for every device)
  const ctx = await browser.newContext({ ...rest, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ }
  }, lang);
  if (without) {
    await ctx.route('**/css/styles.css*', async (route) => {
      const res = await route.fetch();
      const css = await res.text();
      const a = css.indexOf(SECTION_START);
      const b = css.indexOf(SECTION_END);
      assert.ok(a > 0 && b > a, 'the section is marked in styles.css');
      await route.fulfill({ response: res, body: css.slice(0, a) + css.slice(b + SECTION_END.length) });
    });
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.errors = errors;
  await page.goto(`${srv.base}/product?id=mug`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#pp-grid .pp-design').length >= 4, null, { timeout: 30000 });
  return { ctx, page };
}

/** What the test looks at: every card and button's box, cut texts, and the page's width. */
const measure = () => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right) }; };
  const cards = [...document.querySelectorAll('#pp-grid .pp-design')];
  return {
    cards: cards.map(box),
    buttons: cards.flatMap((c) => [...c.querySelectorAll('.pp-actions .btn')].map((b) => ({
      ...box(b), card: box(c), cut: b.scrollWidth > b.clientWidth + 1, text: b.textContent.trim(),
    }))),
    more: [...document.querySelectorAll('#pp-more .btn')].map(box),
    sideways: document.documentElement.scrollWidth - innerWidth,
    listHeight: Math.round(document.getElementById('pp-grid').getBoundingClientRect().height),
  };
};

const PHONES = {
  'Pixel 7 (412px)': () => devices['Pixel 7'],
  '360px phone': () => ({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 } }),
};

for (const [name, device] of Object.entries(PHONES)) {
  for (const lang of ['ar', 'en']) {
    test(`ready designs on a product page, ${name}, ${lang}: two per row, 44 px buttons, nothing cut`, async () => {
      const { ctx, page } = await openProduct(lang, device());
      const m = await page.evaluate(measure);
      const before = await openProduct(lang, device(), true);
      const old = await before.page.evaluate(measure);
      await before.ctx.close();

      assert.strictEqual(m.cards.length, old.cards.length, 'the same designs as before');
      assert.strictEqual(m.cards[0].y, m.cards[1].y, 'the first two designs share a row');
      assert.notStrictEqual(m.cards[0].x, m.cards[1].x);
      assert.notStrictEqual(m.cards[2].y, m.cards[0].y, 'the third starts the next row');
      assert.ok(old.cards[1].y > old.cards[0].y, 'before: one per row');
      assert.ok(m.listHeight < old.listHeight * 0.75, `the list is much shorter (${m.listHeight} against ${old.listHeight})`);
      if (lang === 'ar') assert.ok(m.cards[0].x > m.cards[1].x, 'Arabic: the first design is on the right');
      else assert.ok(m.cards[0].x < m.cards[1].x, 'English: the first design is on the left');

      assert.ok(m.buttons.length >= m.cards.length);
      for (const b of m.buttons) {
        assert.ok(b.h >= 44, `"${b.text}" is 44 px tall (${b.h})`);
        assert.ok(b.w >= 44);
        assert.ok(!b.cut, `"${b.text}" is not cut`);
        assert.ok(b.x >= b.card.x && b.r <= b.card.r, `"${b.text}" stays inside its card`);
      }
      for (const b of m.more) assert.ok(b.h >= 44, 'Show more designs is 44 px tall');
      assert.ok(m.sideways <= 0, 'no sideways scroll');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    });
  }
}

test('ready designs on a product page, computer (1366px): exactly as before', async () => {
  for (const lang of ['ar', 'en']) {
    const now = await openProduct(lang, { viewport: { width: 1366, height: 900 } });
    const before = await openProduct(lang, { viewport: { width: 1366, height: 900 } }, true);
    assert.deepStrictEqual(await now.page.evaluate(measure), await before.page.evaluate(measure));
    await now.ctx.close();
    await before.ctx.close();
  }
});
