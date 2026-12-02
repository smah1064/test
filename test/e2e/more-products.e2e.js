'use strict';

// One design on more products (owner's approved journey, 29 Nov 2026: #73 stages B and C). The editor's button under
// Add to cart (new designs and cart items, never a new version for an order or the team's edit), the product sheet
// (Suggested first, tick several, the editor's own checks on the cards, then the check step with a size required for
// clothes; the product being designed listed first and added through the editor's own Add to cart), each product
// saved as its own design and cart item (at most ten at a time), the cart's group line with a toast and Undo, the
// suggestions under an item just added (/cart?added=1: «+ ضيف» goes straight to the check step) and the "⋯" menu's
// «على منتج تاني», then one approval tick for the lot and the order accepted. The phone's Back and Esc close the sheet
// without leaving the editor; a language switch redraws it. Arabic at 360 px and 1366 px, English at 1366 px; no
// browser dialogs, no page errors, no sideways scroll on a phone, controls 44 px or taller.
const test = require('node:test');
const assert = require('node:assert');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
test.before(async () => {
  srv = await startServer({ prepayOnly: true });
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

const NAME = encodeURIComponent('ليلى');
const EDIT = (product) => `/editor?library=ce-bday-ya-sara&product=${product}&color=white&name=${NAME}`;
const PHONE = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true };
const DESK = { viewport: { width: 1366, height: 800 } };

/** A browser in a language; the editor's print-check sheet answered "Add anyway" (as the other tests do). */
async function context(device, lang) {
  const ctx = await browser.newContext({ ...device, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => {
    try { localStorage.setItem('pod-lang', l); } catch (e) { /* none */ }
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.getElementById('check-ask');
      if (!box) return;
      new MutationObserver(() => { if (!box.hidden) document.getElementById('check-ask-add').click(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    });
  }, lang);
  return ctx;
}
/** A page that records page errors and browser dialogs (there must be none). */
async function open(ctx, url) {
  const page = await ctx.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(`error: ${e}`));
  page.on('dialog', (d) => { page.problems.push(`dialog: ${d.type()} ${d.message()}`); d.dismiss().catch(() => {}); });
  await page.goto(srv.base + url, { waitUntil: 'load' });
  return page;
}
async function editor(ctx, url) {
  const page = await open(ctx, url);
  await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
  return page;
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Buttons in sight inside `root` shorter than 44 px (names). */
const small = (page, root) => page.evaluate((sel) => [...document.querySelectorAll(`${sel} button, ${sel} a.btn`)]
  .filter((b) => b.offsetParent !== null && !b.disabled)
  .map((b) => [b.textContent.trim().slice(0, 30) || b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().height)])
  .filter(([, h]) => h < 44), root);
const cart = (page) => page.evaluate(() => POD.getCart().map((it) => ({ id: it.designId, product: it.productId })));

test('editor (Arabic, 360 px): the button, the sheet, three products added, the cart\'s group line and Undo', { timeout: 300000 }, async () => {
  const ctx = await context(PHONE, 'ar');
  try {
    const page = await editor(ctx, EDIT('kidstee'));
    await page.waitForSelector('#mp-entry:not([hidden])', { timeout: 15000 });
    // Step 1, on a phone: a floating button over the design with the others (a full-width one under Add to cart took the
    // design's height: the T-shirt's print area fell under a third of the screen). At 360 px its icon only, the full
    // name for screen readers; clear of «معاينة حية» and Undo / Redo.
    const entry = await page.evaluate(() => {
      const b = document.getElementById('mp-entry');
      const R = (e) => e.getBoundingClientRect();
      const r = R(b);
      const hit = (q) => r.left < q.right - 0.5 && q.left < r.right - 0.5 && r.top < q.bottom - 0.5 && q.top < r.bottom - 0.5;
      return { label: b.getAttribute('aria-label'), w: r.width, h: r.height, above: r.bottom <= R(document.querySelector('.panel-foot')).top + 0.5, clear: !['preview-open', 'undo', 'redo'].some((id) => hit(R(document.getElementById(id)))) };
    });
    assert.strictEqual(entry.label, 'نفس التصميم على منتجات تانية');
    assert.ok(entry.h >= 44 && entry.w >= 44 && entry.above && entry.clear, JSON.stringify(entry));

    // Step 2: the whole screen on a phone; «مقترحة» first; the design fitted on each card.
    await page.click('#mp-entry');
    await page.waitForSelector('.mp-card');
    const sheet = await page.evaluate(() => {
      const r = document.querySelector('.mp-sheet').getBoundingClientRect();
      return { w: r.width, h: r.height, title: document.getElementById('mp-h').textContent, chips: [...document.querySelectorAll('[data-chip]')].map((c) => c.textContent), active: document.querySelector('[data-chip].active').dataset.chip, cards: [...document.querySelectorAll('[data-card]')].map((c) => c.dataset.card), from: document.querySelector('.mp-from').textContent };
    });
    assert.strictEqual(sheet.w, 360);
    assert.ok(sheet.h > 700, `height ${sheet.h}`);
    assert.strictEqual(sheet.title, 'نفس التصميم على منتجات تانية');
    assert.strictEqual(sheet.chips[0], 'مقترحة');
    assert.strictEqual(sheet.chips[sheet.chips.length - 1], 'الكل');
    assert.ok(sheet.chips.includes('ملابس') && sheet.chips.includes('حفر وقص ليزر'), sheet.chips.join('|'));
    assert.ok(!sheet.chips.includes('كتب أطفال') && !sheet.chips.includes('طباعة صور'), 'no books, no photo prints');
    assert.strictEqual(sheet.active, 'suggested');
    assert.deepStrictEqual(sheet.cards, ['mug', 'cushion', 'tote', 'poster', 'tshirt', 'notebook', 'bottle', 'keychain']);
    assert.match(sheet.from, /معمول على: تيشيرت أطفال، أبيض/);
    // The cards' pictures are the design drawn on each product.
    await page.waitForFunction(() => /^blob:/.test(document.querySelector('[data-card="mug"] img').src), null, { timeout: 60000 });
    assert.match(await page.textContent('.mp-foot'), /علّم على المنتجات/);
    assert.ok(await page.isDisabled('[data-go="3"]'));
    for (const id of ['mug', 'cushion', 'tshirt']) await page.click(`[data-tick="${id}"]`);
    assert.strictEqual(await page.getAttribute('[data-tick="mug"]', 'aria-checked'), 'true');
    assert.match(await page.textContent('.mp-sum'), /^٤ منتجات/, 'with the kids\' T-shirt being designed');
    assert.doesNotMatch(await page.textContent('.mp-foot'), /·/);
    assert.deepStrictEqual(await small(page, '.mp-sheet'), []);
    assert.strictEqual(await sideways(page), 0);

    // The laser products: engraving in one tone; the cake topper's cut falls apart, so no tick, «ظبّطه في المحرر».
    await page.click('[data-chip="laser"]');
    await page.waitForSelector('[data-card="caketopper"]');
    await page.$eval('[data-card="caketopper"]', (el) => el.scrollIntoView());
    await page.waitForSelector('.mp-card.needs[data-card="caketopper"]', { timeout: 90000 });
    assert.match(await page.textContent('[data-card="caketopper"] .mp-needs'), /^محتاج تظبيط: القص هيطلع/);
    assert.strictEqual(await page.textContent('[data-card="caketopper"] .mp-adjust'), 'ظبّطه في المحرر');
    assert.strictEqual(await page.$('[data-tick="caketopper"]'), null);
    assert.match(await page.textContent('[data-card="engrframe"]'), /حفر بلون واحد/);
    assert.strictEqual(await sideways(page), 0);

    // Step 3: the check; a size is required for clothes.
    await page.click('[data-go="3"]');
    await page.waitForSelector('.mp-row');
    assert.strictEqual(await page.textContent('#mp-h'), 'راجعهم قبل ما تضيفهم');
    // The product being designed first, «اللي بتصممه دلوقتي», then the ones ticked.
    assert.deepStrictEqual(await page.$$eval('[data-row]', (rows) => rows.map((r) => r.dataset.row)), ['__current', 'mug', 'cushion', 'tshirt']);
    assert.match(await page.textContent('[data-row="__current"]'), /اللي بتصممه دلوقتي/);
    assert.match(await page.textContent('[data-row="__current"]'), /تيشيرت أطفال/);
    const notes = await page.$$eval('.mp-notes li', (li) => li.map((x) => x.textContent));
    assert.deepStrictEqual(notes, ['كل منتج نسخة لوحده. لو عايز تظبط واحد، دوس «تعديل التصميم» عليه في السلة، والباقي مش هيتغير.', 'كلهم هيوصلوا مع بعض في نفس الطلب.', 'فريقنا هيراجع كل قطعة قبل الطباعة.']);
    assert.ok(await page.$('[data-row="tshirt"] [data-size]'), 'size chips for the T-shirt');
    // (A mug in two sizes shows its sizes too, already on the first: only clothes must pick.)
    assert.strictEqual(await page.$$eval('[data-row="mug"] [data-size][aria-checked="true"]', (x) => x.length), 1);
    assert.match(await page.textContent('[data-add]'), /^ضيف ٤ للسلة، /);
    assert.deepStrictEqual(await small(page, '.mp-sheet'), []);
    // «شيل» takes one out; «رجوع» and back again keeps the rest.
    await page.click('[data-row="cushion"] .mp-remove');
    assert.match(await page.textContent('[data-add]'), /^ضيف ٣ للسلة، /);
    await page.click('.mp-foot [data-go="2"]');
    await page.click('[data-tick="cushion"]').catch(async () => { await page.click('[data-chip="suggested"]'); await page.click('[data-tick="cushion"]'); });
    await page.click('[data-go="3"]');
    await page.click('[data-add]');
    await page.waitForSelector('[data-row="tshirt"] .mp-need-size:not([hidden])');
    assert.strictEqual(await page.textContent('[data-row="tshirt"] .mp-need-size'), 'أنهي مقاس؟');
    assert.ok(await page.isVisible('[data-row="__current"] .mp-need-size'), 'the kids\' T-shirt needs its size too');
    assert.strictEqual(new URL(page.url()).pathname, '/editor', 'still in the editor');
    await page.click('[data-row="tshirt"] [data-size="M"]');
    await page.click('[data-row="__current"] [data-size]');
    await page.click('[data-add]');
    // The progress in the sheet, which stays open while it saves.
    await page.waitForFunction(() => /بنجهّز/.test(document.querySelector('[data-add]') ? document.querySelector('[data-add]').textContent : ''), null, { timeout: 30000 });

    // Step 4: the cart; four items, each its own design, one group; one line over them; the toast with Undo.
    await page.waitForURL(/\/cart/, { timeout: 180000 });
    await page.waitForSelector('.mp-group');
    const items = await cart(page);
    assert.strictEqual(items.length, 4);
    assert.strictEqual(new Set(items.map((x) => x.id)).size, 4, 'each its own design');
    assert.deepStrictEqual(items.map((x) => x.product).sort(), ['cushion', 'kidstee', 'mug', 'tshirt']);
    assert.strictEqual(new Set(await page.evaluate(() => POD.getCart().map((it) => it.moreGroup))).size, 1, 'one group id');
    assert.match(await page.textContent('.mp-group'), /نفس التصميم على ٤ منتجات/);
    assert.match(await page.textContent('.mp-group'), /كل واحد تقدر تعدّله لوحده/);
    assert.strictEqual(await page.$$eval('.mp-in-group', (x) => x.length), 4);
    assert.match(await page.textContent('.toast.mp-undo'), /اتضافوا ٤ منتجات للسلة/);
    assert.strictEqual(await page.$('.mp-suggest'), null, 'no suggestions after the sheet');
    assert.strictEqual(await page.textContent('.toast.mp-undo button'), 'تراجع');
    // (With a short wait: it measured under 44 px once in a full run, right as the toast appeared, and never on its own.
    // A button that stays smaller still fails here.)
    await page.waitForFunction(() => { const b = document.querySelector('.toast.mp-undo button'); return b && b.getBoundingClientRect().height >= 44; }, null, { timeout: 5000 });
    assert.strictEqual(await sideways(page), 0);
    // Each item stays a normal cart item (Edit design, Remove, its proof line), and the help line names «على منتج تاني».
    assert.strictEqual(await page.$$eval('[data-entry-for] [data-remove]', (x) => x.length), 4);
    assert.match(await page.textContent('#cart-note'), /على منتج تاني/);
    assert.doesNotMatch(await page.textContent('#cart-note'), /نسخة أخرى/);
    // Undo takes them out again.
    await page.click('.toast.mp-undo button');
    await page.waitForFunction(() => POD.getCart().length === 0);
    assert.strictEqual(await page.$('.mp-group'), null);
    assert.deepStrictEqual(page.problems, []);
  } finally {
    await ctx.close();
  }
});

test('the computer, Arabic and English: a dialog of about 960 px, the check step\'s words', { timeout: 180000 }, async () => {
  for (const lang of ['ar', 'en']) {
    const ctx = await context(DESK, lang);
    try {
      const page = await editor(ctx, EDIT('kidstee'));
      await page.waitForSelector('#mp-entry:not([hidden])', { timeout: 15000 });
      // (Its full name on a computer; on phones it floats over the design as «منتجات تانية», the full name for readers.)
      assert.strictEqual((await page.innerText('#mp-entry')).trim(), lang === 'ar' ? 'نفس التصميم على منتجات تانية' : 'Same design on more products');
      assert.strictEqual(await page.getAttribute('#mp-entry', 'aria-label'), lang === 'ar' ? 'نفس التصميم على منتجات تانية' : 'Same design on more products');
      await page.click('#mp-entry');
      await page.waitForSelector('.mp-card');
      const w = await page.$eval('.mp-sheet', (s) => s.getBoundingClientRect().width);
      assert.ok(w >= 940 && w <= 960, `width ${w}`);
      assert.strictEqual(await page.textContent('#mp-h'), lang === 'ar' ? 'نفس التصميم على منتجات تانية' : 'Your design on more products');
      assert.strictEqual(await page.textContent('[data-chip].active'), lang === 'ar' ? 'مقترحة' : 'Suggested');
      await page.click('[data-tick="mug"]');
      await page.click('[data-tick="tote"]');
      assert.match(await page.textContent('.mp-sum'), lang === 'ar' ? /^٣ منتجات/ : /^3 products/);
      await page.click('[data-go="3"]');
      await page.waitForSelector('.mp-row');
      assert.match(await page.textContent('[data-add]'), lang === 'ar' ? /^ضيف ٣ للسلة، / : /^Add 3 to cart · EGP/);
      assert.strictEqual(await page.textContent('[data-row="tote"] .mp-remove'), lang === 'ar' ? 'شيل' : 'Remove');
      // Another colour: the picture and the colour's name follow.
      const before = await page.$eval('[data-row="tote"] .mp-lbl', (x) => x.textContent);
      await page.click('[data-row="tote"] .mp-dot:not(.on)');
      assert.notStrictEqual(await page.$eval('[data-row="tote"] .mp-lbl', (x) => x.textContent), before);
      // Escape closes the sheet, back to the editor as it was.
      await page.keyboard.press('Escape');
      assert.strictEqual(await page.isVisible('#mp-sheet'), false);
      // The browser's (phone's) Back closes it too, and stays in the editor.
      await page.click('#mp-entry');
      await page.waitForSelector('.mp-card');
      await page.goBack();
      await page.waitForSelector('#mp-sheet', { state: 'hidden' });
      assert.strictEqual(new URL(page.url()).pathname, '/editor');
      assert.ok(await page.evaluate(() => Boolean(window.__editor && window.__editor.st.product)), 'the same editor');
      // A language switch while it is open redraws it; at most ten at a time (the product being designed counts).
      await page.click('#mp-entry');
      await page.waitForSelector('.mp-card');
      await page.evaluate((l) => POD.setLang(l), lang === 'ar' ? 'en' : 'ar');
      assert.strictEqual(await page.textContent('#mp-h'), lang === 'ar' ? 'Your design on more products' : 'نفس التصميم على منتجات تانية');
      await page.evaluate((l) => POD.setLang(l), lang);
      await page.click('[data-chip="all"]');
      for (const el of (await page.$$('[data-tick]')).slice(0, 12)) await el.click();
      assert.strictEqual(await page.$$eval('[data-tick][aria-checked="true"]', (x) => x.length), 9);
      assert.match(await page.textContent('#toast-root'), lang === 'ar' ? /لحد ١٠ منتجات في المرة/ : /Up to 10 products at a time/);
      await page.click('.mp-x');
      assert.deepStrictEqual(page.problems, []);
    } finally {
      await ctx.close();
    }
  }
});

test('cart (Arabic, 360 px): the suggestions after adding one item, «+ ضيف» in two taps, the "⋯" «على منتج تاني»; revise and the team\'s edit have no button', { timeout: 300000 }, async () => {
  const ctx = await context(PHONE, 'ar');
  try {
    // A mug added from the editor as today.
    const page = await editor(ctx, EDIT('mug'));
    await page.waitForSelector('#mp-entry:not([hidden])', { timeout: 15000 });
    await page.waitForTimeout(800);
    await page.click('#add-to-cart');
    await page.waitForURL(/\/cart/, { timeout: 120000 });
    // Step 5: under it, «حطّ تصميمك كمان على» with four products from the suggested list.
    await page.waitForSelector('.mp-suggest .mp-sg', { timeout: 60000 });
    const first = (await cart(page))[0];
    assert.ok(await page.$(`[data-entry-for="${first.id}"] .mp-suggest`), 'under the item just added');
    assert.strictEqual(await page.textContent('.mp-suggest h3'), 'حطّ تصميمك كمان على');
    assert.match(await page.textContent('.mp-sg-all'), /كل المنتجات/);
    assert.strictEqual(await page.$$eval('.mp-sg', (x) => x.length), 4);
    assert.match(await page.textContent('.mp-sg-add'), /\+ ضيف/);
    // The row scrolls sideways inside itself; the page doesn't.
    const row = await page.$eval('.mp-sg-row', (r) => ({ sw: r.scrollWidth, cw: r.clientWidth }));
    assert.ok(row.sw > row.cw, JSON.stringify(row));
    assert.strictEqual(await sideways(page), 0);
    assert.deepStrictEqual(await small(page, '.mp-suggest'), []);
    // «+ ضيف»: the sheet at the check step with that product, then «ضيف ١ للسلة»: two taps.
    const pid = await page.$eval('.mp-sg-add', (b) => b.dataset.sgAdd);
    await page.click('.mp-sg-add');
    await page.waitForSelector('.mp-sheet[data-step="3"] .mp-row');
    assert.deepStrictEqual(await page.$$eval('[data-row]', (r) => r.map((x) => x.dataset.row)), [pid]);
    await page.click('[data-add]');
    await page.waitForSelector('#mp-sheet', { state: 'hidden', timeout: 120000 });
    await page.waitForSelector('.mp-group');
    const two = await cart(page);
    assert.strictEqual(two.length, 2);
    assert.match(await page.textContent('.mp-group'), /نفس التصميم على منتجين/);
    assert.strictEqual(await page.$('.mp-suggest'), null, 'the suggestions go once used');
    assert.match(await page.textContent('.toast.mp-undo'), /اتضاف منتج واحد للسلة/);

    // The "⋯" menu: «على منتج تاني» opens the same sheet here (step 2), not the editor.
    await page.click('#more-0');
    const link = page.locator('#more-menu-0 [data-mp-on]');
    assert.strictEqual(await link.textContent(), 'على منتج تاني');
    await link.click();
    await page.waitForSelector('.mp-sheet[data-step="2"] .mp-card');
    assert.strictEqual(new URL(page.url()).pathname, '/cart');
    assert.strictEqual(await sideways(page), 0);
    await page.click('.mp-x');
    assert.strictEqual(await page.isVisible('#mp-sheet'), false);

    // The lot is approved with the one tick next to "Place order" (today's single approval: one tap however many
    // products), and the order is accepted.
    await page.waitForFunction(() => !document.getElementById('proof-ok').hidden, null, { timeout: 60000 });
    await page.fill('#name', 'منى علي');
    await page.fill('#phone', '01012345678');
    await page.selectOption('#governorate', 'cairo');
    await page.fill('#city', 'مدينة نصر');
    await page.fill('#address', '١٢ شارع عباس العقاد');
    await page.check('#proof-ok-box');
    await page.click('#place-order');
    await page.waitForURL(/\/order\?/, { timeout: 60000 });
    await page.waitForSelector('.placed', { timeout: 30000 });
    const order = await page.evaluate(async () => {
      const u = new URL(location.href);
      const id = u.searchParams.get('id');
      return POD.api('/api/orders/' + encodeURIComponent(id), { headers: POD.orderHeaders(POD.orderKey(id, u.searchParams.get('k'))) });
    });
    assert.strictEqual((order.items || []).length, 2, JSON.stringify(order).slice(0, 300));
    assert.deepStrictEqual(page.problems, []);

    // The editor: a cart item has the button; a new version for an order and the team's edit don't.
    const id = two[1].id;
    const fake = '11111111-1111-4111-8111-111111111111.22222222-2222-4222-8222-222222222222';
    const states = {};
    for (const [k, q] of [['cartEdit', `?design=${id}&cart=1`], ['revise', `?design=${id}&revise=${fake}`], ['shopEdit', `?design=${id}&shopEdit=${fake}`]]) {
      const ed = await editor(ctx, `/editor${q}`);
      await ed.waitForTimeout(1500);
      states[k] = await ed.isVisible('#mp-entry');
      await ed.close();
    }
    assert.deepStrictEqual(states, { cartEdit: true, revise: false, shopEdit: false });
  } finally {
    await ctx.close();
  }
});
