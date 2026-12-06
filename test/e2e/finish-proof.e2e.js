'use strict';

// #340 (#306's gloss proof moved onto the finishes of letterheads and folders), the PROOF in the browser (public/js/gloss-proof.js,
// used by public/js/proof-ui.js and public/js/proof-page.js). Guards, in Arabic on a 360 px touch phone and in English on a 1366 px
// computer:
//  - /proof for a letterhead of 1,000 with a finish layer: one «بروفة اللمعة» group with three canvases and their captions; «اللمعة بس»
//    is violet where the mask is black and white elsewhere; «التصميم» has no violet; «اللمعة فوق التصميم» has violet only near or
//    inside the mask; the three line up (same trim, same size); no summary rows (the server sends no `proof.gloss` any more); TWO ticks,
//    each row 44 px high; «موافق، اطبعوه» with one tick says `proofPage.needOk` and focuses the first empty box, with both it approves
//    and the server records it;
//  - two finishes on one side (spot UV above, hot foil gold below) draw ONE group showing the UNION of their masks (the later stages give
//    each finish its own look);
//  - a mask address that 404s leaves an empty box (caption kept) and no error;
//  - a proof without finishes (switch off, a letterhead under 1,000, or a mug with the switch on): no group, no gloss class anywhere in
//    the proof, one tick, approval as before;
//  - the cart: the item's opened proof shows the three views, still ONE tick, and ordering works;
//  - no sideways scroll at 360, no page errors.
//  REMOVED (#340): the #306 tests of a card glossed on both sides and of a BACK with gloss and no print (proof.gloss.bare): letterheads and
//  folders have one printed side and the server sends no bare sides any more.
// The feature is off unless the server starts with `finishes: true`; masks are made as test/finish-printer.test.js does (the top half
// of the print page black).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const FIN = { productId: 'letterhead', color: 'white', size: '1000' };
const EDITOR = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const block = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();

/** A server, its JSON helpers and an admin token. `extra`: createApp options. */
async function boot(extra) {
  const srv = await startServer(extra);
  const json = (url, method, body, headers = {}) => fetch(srv.base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const login = await (await json('/api/admin/login', 'POST', { password: 'secret' })).json();
  const admin = (url, body) => json(url, 'POST', body, { Authorization: `Bearer ${login.token}` });
  return { srv, json, admin };
}

/** A finished design through the API (gloss layers get a mask: the top half of the print page black). Returns the finished design. */
async function makeDesign(base, body, maskOf) {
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
      const w = Math.round(((sd.printWidthIn || sd.printWidthCm / 2.54) + 2 * bleed) * 100); // (100 ppi: the server only needs the page's shape, test/finishes-340.test.js does the same)
      const h = Math.round((((sd.printWidthIn || sd.printWidthCm / 2.54) * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 100); // (100 ppi: the server only needs the page's shape, test/finishes-340.test.js does the same)
      data = maskOf ? await maskOf(name, w, h, bleed) : await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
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
const finSides = { front: EDITOR, 'fin-spotuv-front': { parts: 1 } };

/**
 * An ordered design whose proof the shop has sent: reopened, then approved from Review, which sends the customer the proof link
 * (the shop's own way, src/app.js review route). Returns { token, order, item, design }.
 */
async function sentProof(env, body, maskOf) {
  const design = await makeDesign(env.srv.base, body, maskOf);
  const q = await (await env.json('/api/cart/quote', 'POST', { designIds: [design.id] })).json();
  const placed = await env.json('/api/orders', 'POST', { customer: CUSTOMER, designIds: [design.id], expectedTotal: q.total });
  assert.strictEqual(placed.status, 201, await placed.clone().text());
  const order = await placed.json();
  const item = order.items[0];
  const status = async () => (await (await env.json(`/api/orders/${order.id}`, 'GET', undefined, { 'x-order-key': order.key })).json()).items[0];
  if ((await status()).status === 'queued') {
    const re = await env.admin(`/api/admin/items/${item.id}/review`, { action: 'reopen', note: 'check the gloss' });
    assert.strictEqual(re.status, 200, await re.clone().text());
  }
  const ap = await env.admin(`/api/admin/items/${item.id}/review`, { action: 'approve' });
  assert.strictEqual(ap.status, 200, await ap.clone().text());
  const now = await status();
  assert.strictEqual(now.status, 'awaiting_approval');
  return { token: new URL(now.proofUrl, env.srv.base).searchParams.get('t'), order, item, design };
}

/** A browser context: Arabic on a 360 px touch phone, or English on a 1366 px computer. */
async function context(browser, lang) {
  const { devices } = loadPlaywright();
  const ctx = lang === 'ar'
    ? await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 })
    : await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  return ctx;
}
async function openProof(ctx, base, token, wait = true) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${base}/proof?t=${token}`);
  await page.waitForSelector('.proof-sides');
  if (wait) await page.waitForFunction(() => { const c = document.querySelectorAll('.gloss-proof canvas'); return c.length > 0 && [...c].every((x) => x.dataset.gpDrawn); }, null, { timeout: 30000 });
  return page;
}

const WORDS = {
  ar: { art: 'التصميم', only: 'اللمعة بس', over: 'اللمعة فوق التصميم', title: 'بروفة اللمعة', both: 'الوجهين', lamRow: 'السلوفان', lam: 'مط (داخل في السعر)', gloss: 'لمعة بارزة 3D', note: /المعاينة للتوضيح/ },
  en: { art: 'Artwork', only: 'Gloss only', over: 'Gloss over the artwork', title: 'Gloss proof', both: 'Both sides', lamRow: 'Lamination', lam: 'Matte (included)', gloss: '3D raised gloss', note: /The preview is a guide/ },
};

for (const lang of ['ar', 'en']) {
  test(`/proof (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 1366 px'}): a letterhead with a finish layer, three views, no summary rows, two ticks`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ finishes: true, requireApproval: false });
    const browser = await chromium.launch();
    const w = WORDS[lang];
    try {
      const sent = await sentProof(env, { ...FIN, sides: finSides });
      const ctx = await context(browser, lang);
      const page = await openProof(ctx, env.srv.base, sent.token);

      // One side, one group, with its name above the group and the group's title.
      assert.strictEqual(await page.locator('.gloss-proof').count(), 1);
      assert.strictEqual(await page.locator('.gloss-side-name').count(), 1);
      assert.deepStrictEqual(await page.locator('.gloss-proof-title').allTextContents(), [w.title]);
      assert.strictEqual(await page.locator('.proof-side').count(), 1);
      const nameAbove = await page.locator('.proof-side').first().evaluate((f) => f.querySelector('.gloss-side-name').getBoundingClientRect().bottom <= f.querySelector('.proof-pics').getBoundingClientRect().top + 1);
      assert.ok(nameAbove, "the side's name is above its pictures and group");

      // Three canvases per group, with their captions, in this order; each named for screen readers with the side.
      for (let g = 0; g < 1; g++) {
        const group = page.locator('.gloss-proof').nth(g);
        assert.deepStrictEqual(await group.locator('.proof-cap').allTextContents(), [w.art, w.only, w.over]);
        assert.strictEqual(await group.locator('canvas[role="img"]').count(), 3);
        const sideName = await page.locator('.gloss-side-name').nth(g).textContent();
        const labels = await group.locator('canvas').evaluateAll((cs) => cs.map((c) => c.getAttribute('aria-label')));
        assert.deepStrictEqual(labels, [`${w.art} — ${sideName}`, `${w.only} — ${sideName}`, `${w.over} — ${sideName}`]);
        assert.match(await group.locator('.gloss-proof-note').textContent(), w.note);
        assert.ok(await group.locator('.gloss-proof-note').isVisible(), 'the guide line is shown');
        // Line up: the same size, and (computer) in one row, (phone) one under the other.
        const r = await group.locator('canvas').evaluateAll((cs) => cs.map((c) => { const b = c.getBoundingClientRect(); return { l: Math.round(b.left), top: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; }));
        assert.ok(r.every((x) => x.w === r[0].w && x.h === r[0].h), `same size ${JSON.stringify(r)}`);
        if (lang === 'en') assert.ok(r.every((x) => x.top === r[0].top), 'one row');
        else assert.ok(r[0].top < r[1].top && r[1].top < r[2].top && r.every((x) => x.l === r[0].l), 'one column on a phone');
      }
      // (Pixel reads per group, by position.)
      const read = (g, view) => page.evaluate(([gi, v]) => {
        const c = document.querySelectorAll('.gloss-proof')[gi].querySelector(`canvas[data-gp-view="${v}"]`);
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const o = { top: { violet: 0, white: 0 }, bottom: { violet: 0, white: 0 }, W: c.width, H: c.height };
        for (let y = 0; y < c.height; y++) {
          const part = y < c.height * 0.4 ? o.top : y >= c.height * 0.6 ? o.bottom : null;
          if (!part) continue;
          for (let x = 0; x < c.width; x++) {
            const i = (y * c.width + x) * 4;
            if (Math.abs(d[i] - 107) < 40 && Math.abs(d[i + 1] - 47) < 40 && Math.abs(d[i + 2] - 179) < 40) part.violet++;
            if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245) part.white++;
          }
        }
        return o;
      }, [g, view]);
      for (let g = 0; g < 1; g++) {
        const art = await read(g, 'art');
        assert.strictEqual(art.top.violet + art.bottom.violet, 0, 'no violet in the artwork view');
        const only = await read(g, 'only');
        const area = only.W * only.H * 0.4;
        assert.ok(only.top.violet > area * 0.9, `solid violet where the mask is black: ${JSON.stringify(only)}`);
        assert.ok(only.bottom.white > area * 0.9 && only.bottom.violet === 0, `white elsewhere: ${JSON.stringify(only)}`);
        const over = await read(g, 'over');
        assert.ok(over.top.violet > 20, `the tint inside the shape: ${JSON.stringify(over)}`);
        assert.strictEqual(over.bottom.violet, 0, `no violet away from the shape: ${JSON.stringify(over)}`);
        assert.ok(over.top.violet < only.top.violet * 0.6, 'hatched, not solid');
      }

      // No summary rows any more (#340: the server sends no proof.gloss), and no gloss word in the "Printing" row.
      const spec = await page.locator('.proof-spec > div').evaluateAll((els) => els.map((e) => [e.querySelector('dt').textContent, e.querySelector('dd').textContent.trim()]));
      assert.ok(spec.every(([k, v]) => k !== w.gloss && k !== w.lamRow && !/spot|UV/i.test(k + v)), JSON.stringify(spec));

      // Two ticks, 44 px high; approving needs both.
      assert.strictEqual(await page.locator('.approve-check input[type=checkbox]').count(), 2);
      const tick = await page.locator('.approve-check').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
      assert.ok(tick.every((h) => h >= 43.5), `tick rows ${tick}`);
      const needOk = await page.evaluate(() => POD.t('proofPage.needOk'));
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.textContent('#form-err'), needOk);
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok', 'focus on the first empty box');
      await page.check('#ok');
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.textContent('#form-err'), await page.evaluate(() => POD.t('fin.p.needOk')), 'one tick is not enough: the second box\'s own sentence (#340, part 6)');
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok2', 'focus on the box still empty');
      assert.strictEqual(await page.isChecked('#ok'), true, 'the first tick is kept');
      await page.check('#ok2');
      assert.strictEqual(await page.textContent('#form-err'), '', 'the message goes when both are ticked');
      if (lang === 'ar') assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'no sideways scroll');
      await page.click('[data-act="approve"]');
      await page.waitForSelector('.proof-done.approved');
      const after = await (await env.json(`/api/orders/${sent.order.id}`, 'GET', undefined, { 'x-order-key': sent.order.key })).json();
      assert.notStrictEqual(after.items[0].status, 'awaiting_approval', 'no longer waiting for the customer');
      assert.ok(after.items[0].approval, 'the server recorded the approval');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });
}

test('/proof: two finishes on one side draw one group with the union of their masks; a mask that 404s leaves an empty box and no error', { timeout: 240000 }, async () => {
  const { chromium } = loadPlaywright();
  const env = await boot({ finishes: true, requireApproval: false });
  const browser = await chromium.launch();
  try {
    // spot UV: the top half of the print page; hot foil gold: the bottom half.
    const halves = async (name, w, h) => {
      const clear = { r: 0, g: 0, b: 0, alpha: 0 };
      const top = name.startsWith('fin-spotuv');
      return sharp({ create: { width: w, height: h, channels: 4, background: clear } }).composite([{ input: await block(w, Math.round(h / 2), { r: 0, g: 0, b: 0, alpha: 1 }), left: 0, top: top ? 0 : Math.round(h / 2) }]).png().toBuffer();
    };
    const sent = await sentProof(env, { ...FIN, sides: { front: EDITOR, 'fin-spotuv-front': { parts: 1 }, 'fin-hotfoil-gold-front': { parts: 1 } } }, halves);
    const ctx = await context(browser, 'en');
    const page = await openProof(ctx, env.srv.base, sent.token);
    assert.strictEqual(await page.locator('.gloss-proof').count(), 1, 'one group for the side');
    assert.strictEqual(await page.locator('.proof-side').count(), 1);
    const masks = await page.locator('.gloss-proof').getAttribute('data-gp-mask');
    assert.strictEqual(JSON.parse(masks).length, 2, 'both masks are in the group');
    const only = await page.locator('canvas[data-gp-view="only"]').evaluate((c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let top = 0; let bottom = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (Math.abs(d[i] - 107) < 40 && Math.abs(d[i + 1] - 47) < 40 && Math.abs(d[i + 2] - 179) < 40) { if (y < c.height * 0.4) top++; else if (y >= c.height * 0.6) bottom++; } }
      return { top, bottom, area: c.width * c.height * 0.4 };
    });
    assert.ok(only.top > only.area * 0.9 && only.bottom > only.area * 0.9, `violet in both halves: ${JSON.stringify(only)}`);
    assert.deepStrictEqual(page.errors, []);

    // The first mask's address answers 404: the views keep their captions; the other mask still draws; nothing throws.
    const ctx2 = await context(browser, 'en');
    const p2 = await ctx2.newPage();
    p2.errors = [];
    p2.on('pageerror', (e) => p2.errors.push(String(e)));
    await p2.route(/fin-spotuv-front-proof/, (r) => r.fulfill({ status: 404, body: 'gone' }));
    await p2.goto(`${env.srv.base}/proof?t=${sent.token}`);
    await p2.waitForSelector('.gloss-proof');
    await p2.waitForFunction(() => document.querySelector('canvas[data-gp-view="only"]').dataset.gpDrawn);
    assert.deepStrictEqual(await p2.locator('.gloss-proof .proof-cap').allTextContents(), ['Artwork', 'Gloss only', 'Gloss over the artwork']);
    assert.deepStrictEqual(p2.errors, []);
    // Both masks 404: the artwork view still draws; the two views that need a mask stay empty.
    const ctx3 = await context(browser, 'en');
    const p3 = await ctx3.newPage();
    p3.errors = [];
    p3.on('pageerror', (e) => p3.errors.push(String(e)));
    await p3.route(/fin-[a-z-]+-front-proof/, (r) => r.fulfill({ status: 404, body: 'gone' }));
    await p3.goto(`${env.srv.base}/proof?t=${sent.token}`);
    await p3.waitForSelector('.gloss-proof');
    await p3.waitForFunction(() => document.querySelector('canvas[data-gp-view="art"]').dataset.gpDrawn);
    await p3.waitForFunction(() => document.querySelector('canvas[data-gp-view="only"]').hidden && document.querySelector('canvas[data-gp-view="over"]').hidden);
    assert.strictEqual(await p3.locator('.gloss-box').count(), 3, 'three boxes');
    assert.ok((await p3.locator('.gloss-box').evaluateAll((bs) => bs.every((b) => b.clientHeight > 100))), 'the boxes keep their size');
    assert.deepStrictEqual(p3.errors, []);
    await ctx.close();
    await ctx2.close();
    await ctx3.close();
  } finally {
    await browser.close();
    await env.srv.close();
  }
});

test('/proof without finishes (switch off, a letterhead under 1,000 with the switch on, and a mug with the switch on): no gloss group, no gloss class, one tick, approval as before', { timeout: 240000 }, async () => {
  const { chromium } = loadPlaywright();
  const off = await boot({ requireApproval: false });
  const on = await boot({ finishes: true, requireApproval: false });
  const browser = await chromium.launch();
  try {
    const cases = [
      [off, { productId: 'letterhead', color: 'white', size: '500', sides: { front: EDITOR } }],
      [on, { productId: 'letterhead', color: 'white', size: '500', sides: { front: EDITOR } }],
      [on, { productId: 'mug', color: 'white', size: '11oz', sides: { front: EDITOR } }],
    ];
    for (const [env, body] of cases) {
      const sent = await sentProof(env, body);
      const ctx = await context(browser, 'en');
      const page = await openProof(ctx, env.srv.base, sent.token, false);
      assert.strictEqual(await page.locator('.gloss-proof, .gloss-side-name, #ok2').count(), 0);
      assert.doesNotMatch(await page.locator('.proof').evaluate((e) => e.outerHTML), /gloss/i, 'no gloss class or word in the proof');
      assert.strictEqual(await page.locator('.approve-check input[type=checkbox]').count(), 1, 'one tick');
      assert.strictEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.proof-sides')).gridTemplateColumns.split(' ').length) >= 1, true);
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.textContent('#form-err'), await page.evaluate(() => POD.t('proofPage.needOk')));
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok');
      await page.check('#ok');
      await page.click('[data-act="approve"]');
      await page.waitForSelector('.proof-done.approved');
      const after = await (await env.json(`/api/orders/${sent.order.id}`, 'GET', undefined, { 'x-order-key': sent.order.key })).json();
      assert.ok(after.items[0].approval, 'approved as before');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    await off.srv.close();
    await on.srv.close();
  }
});

for (const lang of ['ar', 'en']) {
  test(`cart (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 1366 px'}): the finish item's opened proof shows the three views, one tick, ordering works`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ finishes: true });
    const browser = await chromium.launch();
    try {
      const d = await makeDesign(env.srv.base, { ...FIN, sides: finSides });
      const item = { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
      const ctx = await context(browser, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${env.srv.base}/cart`);
      await page.evaluate((list) => POD.setCart(list), [item]);
      await page.goto(`${env.srv.base}/cart`);
      await page.waitForSelector('[data-proof-for] .proof-line', { timeout: 60000 });
      assert.strictEqual(await page.locator('.gloss-proof').count(), 0, 'folded away until opened');
      await page.click('#tog-0');
      await page.waitForFunction(() => document.querySelectorAll('.gloss-proof canvas[data-gp-drawn]').length === 3, null, { timeout: 30000 });
      assert.strictEqual(await page.locator('.gloss-proof').count(), 1);
      assert.deepStrictEqual(await page.locator('.gloss-proof').first().locator('.proof-cap').allTextContents(), [WORDS[lang].art, WORDS[lang].only, WORDS[lang].over]);
      assert.strictEqual(await page.locator('#ok2').count(), 0, 'no proof-page tick in the cart');
      assert.strictEqual(await page.locator('#proof-ok-box').count(), 1, 'the cart keeps its tick');
      if (lang === 'ar') assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'no sideways scroll');
      await page.check('#proof-ok-box');
      // (#340 F2, part 6: a design with finishes takes the cart's second tick too, under the first; the full check of it is
      // test/e2e/finish-pages-cart-order.e2e.js.)
      await page.check('#fin-ok-box');
      await page.fill('#name', 'Mona Ali');
      await page.fill('#phone', '01012345678');
      await page.selectOption('#governorate', 'cairo');
      await page.fill('#city', 'Nasr City');
      await page.fill('#address', '12 Abbas El Akkad St');
      const ordered = page.waitForResponse((r) => /\/api\/orders$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 });
      await page.click('#place-order');
      assert.strictEqual((await ordered).status(), 201);
      await page.waitForURL(/\/order\?/, { timeout: 60000 });
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });
}

