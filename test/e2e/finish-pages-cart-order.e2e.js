'use strict';

// #340 (Management's approved pictures, 6 Dec 2026; the build file's parts 5, 6 and 8): the finishes on the CART and the ORDER
// PAGE, outside the editor. Guards, in Arabic on a 360 px touch phone and in English at 390 px:
//  - the cart: under each item's grey line (paper and pack only) a block «التشطيبات», one line per finish with its price at
//    the line's end; one finish: no button; five: three lines and «واتنين كمان» (44 px), open shows five with «اعرض أقل», the
//    focus stays on the button and nothing above it moves, and it stays open when the items are drawn again; the item's
//    total is shown; the block is kept with the item (its finishes stored in the cart);
//  - a black folder (the real black card) is made, not printed: no «الطباعة: …» line and no sides text, its proof line in the
//    made words;
//  - checkout: a second tick «موافق على مكان كل تشطيب ولونه» under the first; without it «اطلب» says `fin.p.needOk`, focuses
//    the box and sends nothing (and the server itself refuses it: `finishApprove`); with it each finished item's approval
//    says `finishes: true` and the order is placed;
//  - the order page: the same block, names only, folded the same way (open keeps the focus, and stays open when the page is
//    drawn again); the black folder's own line in the made words and no sides text; a mixed order keeps the print words at
//    the order's level; a black folder alone takes the made words there too;
//  - no sideways scroll, no page errors.
// The feature is off unless the server starts with `finishes: true`. Prices are the SAMPLES of src/finishes.js (read from the
// server's own quote here, not written in).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const EDITOR = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
// (The black card has no print: its side says `ink: false` and sends its picture only, as test/finishes-340.test.js.)
const BLACK_SIDE = { ink: false, editor: { objects: [{ type: 'i-text', text: 'Sara', finish: 'hotfoil-gold', finishOnly: true }] } };
const layers = (passes) => Object.fromEntries(passes.map((p) => [`fin-${p}-front`, { parts: 1 }]));
const FIVE = ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'hotfoil-gold', 'hotfoil-white'];
const BLACK3 = ['raisedgloss', 'hotfoil-gold', 'hotfoil-white'];
const letterhead = (passes) => ({ productId: 'letterhead', color: 'white', size: '1000', sides: { front: EDITOR, ...layers(passes) } });
const blackFolder = () => ({ productId: 'folders', color: 'blackcard', size: '1000', options: { lamination: 'matte' }, sides: { front: BLACK_SIDE, ...layers(BLACK3) } });
const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();

async function boot(extra) {
  const srv = await startServer(extra);
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { srv, json };
}

/** A finished design through the API (a finish layer gets a mask: the top half of its print page black). */
async function makeDesign(base, body) {
  const post = (url, b) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const created = await r.json();
  const prod = (await (await fetch(`${base}/api/products`)).json()).products.find((p) => p.id === body.productId);
  for (const name of created.files) {
    let data;
    if (name.startsWith('fin-')) {
      const sd = prod.sides.find((s) => s.id === /^fin-.+-([a-z0-9]+)-print\.png$/.exec(name)[1]);
      const bleed = sd.bleedIn || 0;
      const wIn = sd.printWidthIn || sd.printWidthCm / 2.54;
      const w = Math.round((wIn + 2 * bleed) * 100);
      const h = Math.round(((wIn * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100);
      data = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: 0 }]).png().toBuffer();
    } else if (name.endsWith('.svg')) data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else data = await block(name.includes('print') ? 1200 : 60, name.includes('print') ? 800 : 40, '#cc3333');
    const put = await fetch(`${base}/api/designs/${created.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': created.uploadToken }, body: data });
    assert.strictEqual(put.status, 204, name);
  }
  const done = await fetch(`${base}/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  return done.json();
}
/** The cart's entry for a design, as the editor adds it (without its finishes: the cart gets them from the shop). */
const cartItem = (d) => ({ designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() });

async function context(browser, lang) {
  const { devices } = loadPlaywright();
  const ctx = lang === 'ar'
    ? await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 })
    : await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
}
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** One item's finishes block in the cart or on the order page: the lines shown, their names and prices, and the button. */
const finState = (page, sel) => page.locator(sel).evaluate((box) => {
  const shown = [...box.querySelectorAll('.fin-line')].filter((li) => !li.hidden && li.getBoundingClientRect().height > 0);
  const b = box.querySelector('[data-fin-more]');
  return {
    head: box.querySelector('.fin-head').textContent,
    shown: shown.length,
    all: box.querySelectorAll('.fin-line').length,
    names: shown.map((li) => li.querySelector('.fin-name').textContent),
    prices: shown.map((li) => (li.querySelector('.fin-price') ? li.querySelector('.fin-price').textContent : null)),
    button: b ? { text: b.textContent, expanded: b.getAttribute('aria-expanded'), h: b.getBoundingClientRect().height, focused: document.activeElement === b } : null,
    headTop: Math.round(box.querySelector('.fin-head').getBoundingClientRect().top + window.scrollY), // (in the page, not the window: the click scrolls)
  };
});

for (const lang of ['ar', 'en']) {
  test(`cart and order page (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 390 px'}): the finishes block, the black folder made, the second tick at checkout`, { timeout: 300000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ finishes: true });
    const browser = await chromium.launch();
    try {
      const one = await makeDesign(env.srv.base, letterhead(['spotuv']));
      const five = await makeDesign(env.srv.base, letterhead(FIVE));
      const black = await makeDesign(env.srv.base, blackFolder());
      const quote = await (await env.json('/api/cart/quote', 'POST', { designIds: [one.id, five.id, black.id] })).json();
      const fin = Object.fromEntries(quote.items.map((q) => [q.designId, q.finishes]));
      assert.deepStrictEqual([one, five, black].map((d) => (fin[d.id] || []).length), [1, 5, 3], 'the shop prices each finish');

      // The server refuses a design with finishes approved without the second tick (and takes it with it: see below).
      const hashOf = async (d) => (await (await fetch(`${env.srv.base}/api/designs/${d.id}/proof`)).json()).proofHash;
      const bare = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [one.id], expectedTotal: quote.items[0].price, approvals: { [one.id]: { proofHash: await hashOf(one) } } });
      assert.strictEqual(bare.status, 400);
      const bareBody = await bare.json();
      assert.strictEqual(bareBody.code, 'finishApprove');

      const ctx = await context(browser, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const orderPosts = [];
      page.on('request', (r) => { if (/\/api\/orders$/.test(r.url()) && r.method() === 'POST') orderPosts.push(JSON.parse(r.postData() || '{}')); });
      await page.goto(`${env.srv.base}/cart`);
      await page.evaluate((list) => POD.setCart(list), [one, five, black].map(cartItem));
      await page.goto(`${env.srv.base}/cart`);
      await page.waitForFunction(() => document.querySelectorAll('[data-fin-for] .fin-block').length === 3, null, { timeout: 60000 });
      await page.waitForFunction(() => document.querySelectorAll('[data-proof-for] .proof-line').length === 3, null, { timeout: 60000 });
      const T = (k, p) => page.evaluate(([key, params]) => POD.t(key, params), [k, p]);
      const money = (v) => page.evaluate((x) => POD.money(x), v);
      const entry = (d) => `[data-entry-for="${d.id}"]`;

      // Kept with the item: the next visit draws the block with the item.
      assert.deepStrictEqual(await page.evaluate(() => POD.getCart().map((it) => (it.finishes || []).length)), [1, 5, 3]);

      // One finish: the block, its price, no button.
      const s1 = await finState(page, `${entry(one)} .fin-block`);
      assert.strictEqual(s1.head, await T('fin.p.words'));
      assert.strictEqual(s1.shown, 1);
      assert.strictEqual(s1.button, null, 'no button for one finish');
      assert.deepStrictEqual(s1.prices, [await money(fin[one.id][0].price)]);
      assert.deepStrictEqual(s1.names, [fin[one.id][0].name[lang]]);
      // Under the grey line (paper and pack only), the item's total shown.
      const meta1 = await page.locator(`${entry(one)} .meta`).textContent();
      assert.ok(!FIVE.some((p) => meta1.includes(fin[five.id].find((f) => f.pass === p).name[lang])), `no finish in the grey line: ${meta1}`);
      assert.ok(await page.locator(`${entry(one)} .meta`).evaluate((m) => m.getBoundingClientRect().bottom <= m.parentElement.querySelector('.fin-block').getBoundingClientRect().top + 1), 'the block is under the grey line');
      assert.ok(await page.locator(`${entry(one)} .item-head .price`).isVisible());
      assert.match(await page.locator(`${entry(one)} .item-head .price`).textContent(), new RegExp(String(await money(one.price)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

      // Five finishes: three lines and «واتنين كمان»; open: five, «اعرض أقل», the focus stays, nothing above moves.
      const s5 = await finState(page, `${entry(five)} .fin-block`);
      assert.strictEqual(s5.shown, 3);
      assert.strictEqual(s5.all, 5);
      assert.strictEqual(s5.button.text, await T('fin.p.more.two'));
      assert.strictEqual(s5.button.expanded, 'false');
      assert.ok(s5.button.h >= 44, `the button is 44 px high: ${s5.button.h}`);
      assert.deepStrictEqual(s5.prices, await Promise.all(fin[five.id].slice(0, 3).map((f) => money(f.price))));
      await page.locator(`${entry(five)} [data-fin-more]`).click();
      const o5 = await finState(page, `${entry(five)} .fin-block`);
      assert.strictEqual(o5.shown, 5);
      assert.strictEqual(o5.button.text, await T('fin.p.fewer'));
      assert.strictEqual(o5.button.expanded, 'true');
      assert.ok(o5.button.focused, 'the focus stays on the button');
      assert.strictEqual(o5.headTop, s5.headTop, 'nothing above it moves');
      assert.deepStrictEqual(o5.names, fin[five.id].map((f) => f.name[lang]), 'every finish, by its full name');
      assert.deepStrictEqual(o5.prices, await Promise.all(fin[five.id].map((f) => money(f.price))), 'each line its own price');
      // Drawn again (today's prices arriving): still open, the focus still on its button.
      await page.evaluate(() => window.POD_CART_PAGE.changed());
      await page.waitForTimeout(800);
      const again = await finState(page, `${entry(five)} .fin-block`);
      assert.strictEqual(again.shown, 5, 'still open after the items are drawn again');
      assert.strictEqual(again.button.text, await T('fin.p.fewer'));
      assert.ok(again.button.focused, 'and the focus kept');
      // Closed again from the keyboard.
      await page.keyboard.press('Enter');
      const c5 = await finState(page, `${entry(five)} .fin-block`);
      assert.strictEqual(c5.shown, 3);
      assert.strictEqual(c5.button.text, await T('fin.p.more.two'));
      assert.ok(c5.button.focused);
      // The item's "⋯" menu still opens and closes as before (finish-list.js keeps its words in data-more too).
      const menuBtn = page.locator(`${entry(five)} .more-wrap [data-more]`);
      assert.strictEqual(await menuBtn.count(), 1, 'the item has its "⋯" menu');
      await menuBtn.click();
      assert.strictEqual(await menuBtn.getAttribute('aria-expanded'), 'true');
      assert.strictEqual(await page.locator(`${entry(five)} [data-fin-more]`).getAttribute('aria-expanded'), 'false', 'the menu leaves the fold alone');
      assert.strictEqual((await finState(page, `${entry(five)} .fin-block`)).shown, 3, 'and the finishes as they are');
      assert.ok(await page.locator(`${entry(five)} .fin-lines`).isVisible(), 'the list is not hidden by the menu');
      await page.keyboard.press('Escape');
      assert.strictEqual(await menuBtn.getAttribute('aria-expanded'), 'false');
      assert.ok(await page.locator(`${entry(five)} .fin-lines`).isVisible());

      // The black folder: made, not printed. No «الطباعة: …» and no sides; its three finishes; its proof line in the made words.
      const metaB = await page.locator(`${entry(black)} .meta`).textContent();
      const printedWord = (await T('cart.printed', { sides: '' })).replace(/[:：]\s*$/, '').trim();
      assert.ok(!metaB.includes(printedWord), `no «${printedWord}» on the black folder: ${metaB}`);
      assert.ok(!metaB.includes(await page.evaluate((s) => POD.sidesText(s), black.sides.map((s) => s.name))), `no sides text: ${metaB}`);
      const sB = await finState(page, `${entry(black)} .fin-block`);
      assert.strictEqual(sB.shown, 3);
      assert.strictEqual(sB.button, null);
      const lineB = await page.locator(`[data-proof-for="${black.id}"] .proof-line-st`).textContent();
      const made = await page.evaluate(() => [POD.tMade('proof.st.pass', null, true), POD.tMade('cart.proofLine.check', null, true)]);
      assert.ok(made.some((w) => lineB.includes(w)), `the black folder's proof line in the made words: ${lineB}`);
      // A letterhead with finishes is printed: it keeps the print words.
      assert.ok((await page.locator(`${entry(one)} .meta`).textContent()).includes(printedWord));
      if (lang === 'ar') assert.ok((await noSideways(page)) <= 0, 'no sideways scroll in the cart');

      // Checkout: the first tick, then the second; without the second nothing is sent.
      await page.fill('#name', 'Mona Ali');
      await page.fill('#phone', '01012345678');
      await page.selectOption('#governorate', 'cairo');
      await page.fill('#city', 'Nasr City');
      await page.fill('#address', '12 Abbas El Akkad St');
      assert.ok(await page.locator('#fin-ok').isHidden() === false, 'the second tick is shown for designs with finishes');
      await page.check('#proof-ok-box');
      assert.strictEqual(await page.isChecked('#fin-ok-box'), false);
      const finTop = await page.locator('#fin-ok').evaluate((e) => e.getBoundingClientRect().top);
      const firstBottom = await page.locator('#proof-ok-box').evaluate((e) => e.closest('.proof-ok-line').getBoundingClientRect().bottom);
      assert.ok(finTop >= firstBottom - 1, 'the second tick is under the first');
      assert.ok((await page.locator('label[for="fin-ok-box"]').evaluate((e) => e.getBoundingClientRect().height)) >= 43.5, 'its row is 44 px high');
      assert.strictEqual((await page.locator('label[for="fin-ok-box"]').textContent()).trim(), await T('fin.p.ok'));
      await page.click('#place-order');
      await page.waitForFunction(() => !document.getElementById('fin-ok-nudge').hidden);
      assert.strictEqual((await page.locator('#fin-ok-nudge').textContent()).trim(), await T('fin.p.needOk'));
      await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'fin-ok-box');
      await page.waitForTimeout(400);
      assert.strictEqual(orderPosts.length, 0, 'nothing sent without the second tick');
      await page.check('#fin-ok-box');
      assert.ok(await page.locator('#fin-ok-nudge').isHidden(), 'the message goes once ticked');
      if (lang === 'ar') assert.ok((await noSideways(page)) <= 0, 'no sideways scroll at checkout');
      const ordered = page.waitForResponse((r) => /\/api\/orders$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 });
      await page.click('#place-order');
      const res = await ordered;
      assert.strictEqual(res.status(), 201);
      assert.strictEqual(orderPosts.length, 1);
      for (const d of [one, five, black]) assert.strictEqual(orderPosts[0].approvals[d.id].finishes, true, `${d.productId}: approved with the second tick`);
      await page.waitForURL(/\/order\?/, { timeout: 60000 });

      // The order page: the same block, names only, folded the same way.
      await page.waitForFunction(() => document.querySelectorAll('.order-items .fin-block').length === 3, null, { timeout: 60000 });
      const items = page.locator('.order-items > .cart-item');
      assert.strictEqual(await items.count(), 3);
      assert.strictEqual(await page.locator('.order-items .fin-price').count(), 0, 'names only on the order page');
      const idx = await page.evaluate(() => [...document.querySelectorAll('.order-items > .cart-item')].map((el) => el.querySelectorAll('.fin-line').length));
      const at = (n) => `.order-items > .cart-item:nth-child(${idx.indexOf(n) + 1})`;
      const p1 = await finState(page, `${at(1)} .fin-block`);
      assert.strictEqual(p1.button, null);
      const p5 = await finState(page, `${at(5)} .fin-block`);
      assert.strictEqual(p5.shown, 3);
      assert.strictEqual(p5.button.text, await T('fin.p.more.two'));
      assert.ok(p5.button.h >= 44);
      await page.locator(`${at(5)} [data-fin-more]`).click();
      const q5 = await finState(page, `${at(5)} .fin-block`);
      assert.strictEqual(q5.shown, 5);
      assert.strictEqual(q5.button.text, await T('fin.p.fewer'));
      assert.ok(q5.button.focused, 'the focus stays on the button');
      assert.strictEqual(q5.headTop, p5.headTop, 'nothing above it moves');
      assert.deepStrictEqual(q5.names, fin[five.id].map((f) => f.name[lang]));
      // Drawn again (as every 30 seconds): still open, the focus kept.
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('pod:langchange')));
      const r5 = await finState(page, `${at(5)} .fin-block`);
      assert.strictEqual(r5.shown, 5, 'still open after the page is drawn again');
      assert.ok(r5.button.focused, 'and the focus kept');
      // The black folder's own line: made words, no sides text; the letterheads keep the print words; the order level (a
      // mixed order) keeps the print words.
      const steps = (sel) => page.locator(`${sel} .status-steps > div`).evaluateAll((ds) => ds.map((d) => d.getAttribute('title')));
      const [printing, makingWord] = await page.evaluate(() => [POD.tMade('item.printing', null, false), POD.tMade('item.printing', null, true)]);
      assert.ok((await steps(at(3))).includes(makingWord), 'the black folder is made');
      assert.ok((await steps(at(1))).includes(printing), 'the letterhead is printed');
      const metaOB = await page.locator(`${at(3)} .meta`).textContent();
      assert.ok(!metaOB.includes(await page.evaluate((s) => POD.sidesText(s), black.sides.map((s) => s.name))), `no sides text on the black folder: ${metaOB}`);
      assert.ok(!/[،·]\s*$/.test(metaOB.trim()), `no separator left at the end: ${metaOB}`);
      const labels = await page.locator('.track-lbl').allTextContents();
      assert.ok(labels.includes(await T('track.printed')), `the order level keeps the print words: ${labels}`);
      assert.ok(!labels.includes(await page.evaluate(() => POD.tMade('track.printed', {}, true))));
      if (lang === 'ar') assert.ok((await noSideways(page)) <= 0, 'no sideways scroll on the order page');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });
}

test('order page (Arabic, 360 px): a black folder alone takes the made words at the order level too; one finish block, no sides', { timeout: 240000 }, async () => {
  const { chromium } = loadPlaywright();
  const env = await boot({ finishes: true });
  const browser = await chromium.launch();
  try {
    const black = await makeDesign(env.srv.base, blackFolder());
    const proof = await (await fetch(`${env.srv.base}/api/designs/${black.id}/proof`)).json();
    const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [black.id] })).json();
    const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [black.id], expectedTotal: q.total, approvals: { [black.id]: { proofHash: proof.proofHash, finishes: true } } });
    assert.strictEqual(placed.status, 201, await placed.clone().text());
    const order = await placed.json();
    const got = await (await env.json(`/api/orders/${order.id}`, 'GET', undefined, { 'x-order-key': order.key })).json();
    assert.deepStrictEqual(got.items[0].finishes.map((f) => f.pass), BLACK3, 'the order carries its finishes');
    const ctx = await context(browser, 'ar');
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${env.srv.base}/order?id=${order.id}&k=${order.key}`);
    await page.waitForSelector('.order-items .fin-block', { timeout: 60000 });
    assert.strictEqual(await page.locator('.order-items .fin-line').count(), 3);
    assert.strictEqual(await page.locator('.order-items [data-fin-more]').count(), 0);
    const labels = await page.locator('.track-lbl').allTextContents();
    assert.ok(labels.includes(await page.evaluate(() => POD.tMade('track.printed', {}, true))), `made words at the order level: ${labels}`);
    const meta = await page.locator('.order-items .meta').textContent();
    assert.ok(!meta.includes(await page.evaluate((s) => POD.sidesText(s), black.sides.map((s) => s.name))), meta);
    assert.ok((await noSideways(page)) <= 0);
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    await env.srv.close();
  }
});
