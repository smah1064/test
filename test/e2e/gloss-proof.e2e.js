'use strict';

// #306, 3D raised gloss («لمعة بارزة 3D»), stage D1: the gloss on the PROOF, in the browser (public/js/gloss-proof.js, used by
// public/js/proof-ui.js and public/js/proof-page.js). Guards, in Arabic on a 360 px touch phone and in English on a 1366 px
// computer:
//  - /proof for a card glossed on both sides: one «بروفة اللمعة» group per side with three canvases and their captions; «اللمعة بس»
//    is violet where the mask is black and white elsewhere; «التصميم» has no violet; «اللمعة فوق التصميم» has violet only near or
//    inside the mask; the three line up (same trim, same size); the summary rows (the choice, the lamination); TWO ticks, each
//    row 44 px high; «موافق، اطبعوه» with one tick says `proofPage.needOk` and focuses the first empty box, with both it approves
//    and the server records it;
//  - /proof for the front only: one group, the back as today;
//  - a proof without gloss (switch off, or a mug): no gloss group, no gloss class anywhere in the proof, one tick, approval as before;
//  - the cart: the gloss item's opened proof shows the three views, still ONE tick, and ordering works;
//  - a card glossed on BOTH sides whose back has NO print, only a gloss border (proof.gloss.bare): the back is drawn after the front
//    on the cart's proof and on /proof, with its name and size, no mockup and no print-file box, «التصميم» blank paper, «اللمعة بس»
//    violet at the border only, «اللمعة فوق التصميم» violet near the border only, its check lines start with «الخلف:» / "Back:",
//    two ticks still needed; a proof with gloss on the front only is unchanged (one figure);
//  - no sideways scroll at 360, no page errors; a mask address that 404s leaves an empty box (caption kept) and no error.
// The feature is off unless the server starts with `raisedGloss: true`; masks are made as test/gloss-printer.test.js does (the top
// half of the print page black).
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const CUSTOMER = { name: 'Laila Samir', phone: '01055556666', governorate: 'cairo', city: 'Maadi', address: '3 Street 9' };
const BOTH = { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'both', lamination: 'matte' } };
const FRONT = { productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' } };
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
    if (name.startsWith('gloss-')) {
      const sd = prod.sides.find((s) => s.id === name.replace(/^gloss-/, '').replace(/-print\.png$/, ''));
      const bleed = sd.bleedIn || 0;
      const w = Math.round(((sd.printWidthIn || sd.printWidthCm / 2.54) + 2 * bleed) * 600);
      const h = Math.round((((sd.printWidthIn || sd.printWidthCm / 2.54) * sd.printArea.h) / sd.printArea.w + 2 * bleed) * 600);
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
const bothSides = { front: EDITOR, back: EDITOR, 'gloss-front': EDITOR, 'gloss-back': EDITOR };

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
  test(`/proof (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 1366 px'}): gloss on both sides, three views each, the rows, two ticks`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ raisedGloss: true, requireApproval: false });
    const browser = await chromium.launch();
    const w = WORDS[lang];
    try {
      const sent = await sentProof(env, { ...BOTH, sides: bothSides });
      const ctx = await context(browser, lang);
      const page = await openProof(ctx, env.srv.base, sent.token);

      // Two sides, stacked in one column, each with its name above the group and the group's title.
      assert.strictEqual(await page.locator('.gloss-proof').count(), 2);
      assert.strictEqual(await page.locator('.gloss-side-name').count(), 2);
      assert.deepStrictEqual(await page.locator('.gloss-proof-title').allTextContents(), [w.title, w.title]);
      const boxes = await page.locator('.proof-side').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), top: r.top, w: Math.round(r.width) }; }));
      assert.strictEqual(boxes.length, 2);
      assert.strictEqual(boxes[0].l, boxes[1].l, 'one column');
      assert.ok(boxes[1].top > boxes[0].top);
      const nameAbove = await page.locator('.proof-side').first().evaluate((f) => f.querySelector('.gloss-side-name').getBoundingClientRect().bottom <= f.querySelector('.proof-pics').getBoundingClientRect().top + 1);
      assert.ok(nameAbove, "the side's name is above its pictures and group");

      // Three canvases per group, with their captions, in this order; each named for screen readers with the side.
      for (let g = 0; g < 2; g++) {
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
      for (let g = 0; g < 2; g++) {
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

      // Summary rows: the choice and the lamination (and no gloss word in the "Printing" row).
      const spec = await page.locator('.proof-spec > div').evaluateAll((els) => els.map((e) => [e.querySelector('dt').textContent, e.querySelector('dd').textContent.trim()]));
      assert.ok(spec.some(([k, v]) => k === w.gloss && v === w.both), JSON.stringify(spec));
      assert.ok(spec.some(([k, v]) => k === w.lamRow && v === w.lam), JSON.stringify(spec));
      assert.ok(spec.every(([k, v]) => !/spot|UV/i.test(k + v)), 'no spot-uv process row');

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
      assert.strictEqual(await page.textContent('#form-err'), needOk, 'one tick is not enough');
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

test('/proof: front only has one group (front) and the back as today; a mask that 404s leaves an empty box and no error', { timeout: 240000 }, async () => {
  const { chromium } = loadPlaywright();
  const env = await boot({ raisedGloss: true, requireApproval: false });
  const browser = await chromium.launch();
  try {
    const sent = await sentProof(env, { ...FRONT, sides: { front: EDITOR, back: EDITOR, 'gloss-front': EDITOR } });
    const ctx = await context(browser, 'en');
    const page = await openProof(ctx, env.srv.base, sent.token);
    assert.strictEqual(await page.locator('.gloss-proof').count(), 1);
    assert.strictEqual(await page.locator('.proof-side').count(), 2);
    assert.strictEqual(await page.locator('.proof-side').nth(1).locator('.gloss-proof, .gloss-side-name').count(), 0, 'the back has no gloss group');
    assert.strictEqual(await page.locator('.proof-side').nth(0).locator('.gloss-proof').count(), 1);
    const spec = await page.locator('.proof-spec').textContent();
    assert.match(spec, /Front/);
    assert.deepStrictEqual(page.errors, []);

    // The mask's address answers 404: the views keep their captions and show an empty box; nothing throws.
    const ctx2 = await context(browser, 'en');
    const p2 = await ctx2.newPage();
    p2.errors = [];
    p2.on('pageerror', (e) => p2.errors.push(String(e)));
    await p2.route(/gloss-front-proof/, (r) => r.fulfill({ status: 404, body: 'gone' }));
    await p2.goto(`${env.srv.base}/proof?t=${sent.token}`);
    await p2.waitForSelector('.gloss-proof');
    // The artwork view still draws; «Gloss only» and «Gloss over the artwork» need the mask, so they stay empty.
    await p2.waitForFunction(() => document.querySelector('canvas[data-gp-view="art"]').dataset.gpDrawn);
    await p2.waitForFunction(() => document.querySelector('canvas[data-gp-view="only"]').hidden && document.querySelector('canvas[data-gp-view="over"]').hidden);
    assert.deepStrictEqual(await p2.locator('.gloss-proof .proof-cap').allTextContents(), ['Artwork', 'Gloss only', 'Gloss over the artwork']);
    assert.strictEqual(await p2.locator('.gloss-box').count(), 3, 'three boxes');
    assert.ok((await p2.locator('.gloss-box').evaluateAll((bs) => bs.every((b) => b.clientHeight > 100))), 'the boxes keep their size');
    assert.deepStrictEqual(p2.errors, []);
    await ctx.close();
    await ctx2.close();
  } finally {
    await browser.close();
    await env.srv.close();
  }
});

test('/proof without gloss (switch off, and a mug with the switch on): no gloss group, no gloss class, one tick, approval as before', { timeout: 240000 }, async () => {
  const { chromium } = loadPlaywright();
  const off = await boot({ requireApproval: false });
  const on = await boot({ raisedGloss: true, requireApproval: false });
  const browser = await chromium.launch();
  try {
    const cases = [
      [off, { productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: EDITOR } }],
      [on, { productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: EDITOR } }],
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
  test(`cart (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 1366 px'}): the gloss item's opened proof shows the three views, one tick, ordering works`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ raisedGloss: true });
    const browser = await chromium.launch();
    try {
      const d = await makeDesign(env.srv.base, { ...BOTH, sides: bothSides });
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
      await page.waitForFunction(() => document.querySelectorAll('.gloss-proof canvas[data-gp-drawn]').length === 6, null, { timeout: 30000 });
      assert.strictEqual(await page.locator('.gloss-proof').count(), 2);
      assert.deepStrictEqual(await page.locator('.gloss-proof').first().locator('.proof-cap').allTextContents(), [WORDS[lang].art, WORDS[lang].only, WORDS[lang].over]);
      assert.strictEqual(await page.locator('#ok2').count(), 0, 'no second tick in the cart');
      assert.strictEqual(await page.locator('#proof-ok-box').count(), 1, 'the cart keeps its one tick');
      const spec = await page.locator('.proof-spec').first().textContent();
      assert.ok(spec.includes(WORDS[lang].both) && spec.includes(WORDS[lang].lam), spec);
      if (lang === 'ar') assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'no sideways scroll');
      await page.check('#proof-ok-box');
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

// ---------- a side with gloss and NO print (#306, point 12: every glossed side shows its three views) ----------
// The back has only a gloss border: black strips 0.4 in wide along the edges of the print page (bleed included), nothing else.
const borderMask = async (name, w, h) => {
  const clear = { r: 0, g: 0, b: 0, alpha: 0 };
  const black = { r: 0, g: 0, b: 0, alpha: 1 };
  if (!name.startsWith('gloss-back')) return sharp({ create: { width: w, height: h, channels: 4, background: clear } }).composite([{ input: await block(w, Math.round(h / 2), black), left: 0, top: 0 }]).png().toBuffer();
  const t = 240;
  return sharp({ create: { width: w, height: h, channels: 4, background: clear } }).composite([
    { input: await block(w, t, black), left: 0, top: 0 }, { input: await block(w, t, black), left: 0, top: h - t },
    { input: await block(t, h, black), left: 0, top: 0 }, { input: await block(t, h, black), left: w - t, top: 0 },
  ]).png().toBuffer();
};
const COVER = { id: 'glossCover', level: 'warn', side: 'back', params: { percent: 42 } };
const BARE_BODY = { ...BOTH, sides: { front: EDITOR, 'gloss-front': EDITOR, 'gloss-back': EDITOR }, clientChecks: [COVER] };
const BARE_WORDS = {
  // (The card's trim, 3.54 x 2.16 in, as the proof writes it: 'proof.size.cm', its numbers through POD.num.)
  ar: { back: 'الخلف', size: /^٩ × ٥٫٥ سم$/, cover: /^الخلف: لمعة كتير/ },
  en: { back: 'Back', size: /^9 × 5\.5 cm$/, cover: /^Back: A lot of gloss/ },
};

/** What a page shows for the card with a bare back; one list of asserts for the cart's proof and for /proof. */
async function assertBare(page, lang, where) {
  const w = WORDS[lang];
  const b = BARE_WORDS[lang];
  const figs = page.locator('.proof-side');
  assert.strictEqual(await figs.count(), 2, `${where}: the front and the bare back`);
  assert.strictEqual(await page.locator('.gloss-proof').count(), 2, `${where}: a group for each`);
  const back = figs.nth(1);
  assert.ok((await figs.nth(0).boundingBox()).y < (await back.boundingBox()).y, `${where}: the back is after the front`);
  assert.strictEqual(await back.locator('.gloss-proof').getAttribute('data-gp-bare'), '1', `${where}: marked bare`);
  assert.strictEqual(await figs.nth(0).locator('.gloss-proof').getAttribute('data-gp-bare'), null, `${where}: the front is not`);
  assert.strictEqual(await back.locator('.gloss-side-name').textContent(), b.back, `${where}: name above`);
  assert.ok(await back.evaluate((f) => f.querySelector('.gloss-side-name').getBoundingClientRect().bottom <= f.querySelector('.gloss-proof').getBoundingClientRect().top + 1), `${where}: the name is above the group`);
  assert.strictEqual(await back.locator('figcaption strong').textContent(), b.back, `${where}: figcaption name`);
  assert.match(await back.locator('figcaption .proof-dim').textContent(), b.size, `${where}: the size`);
  assert.strictEqual(await back.locator('.proof-mock, .proof-art-box, .proof-art, .proof-bg-btn, img').count(), 0, `${where}: no mockup and no print-file box`);
  assert.deepStrictEqual(await back.locator('.gloss-proof .proof-cap').allTextContents(), [w.art, w.only, w.over], `${where}: three views`);
  // Pixels of the back's views: the middle 30-70 % (nothing there) and a strip of the left edge (the border).
  const read = (view) => back.locator(`canvas[data-gp-view="${view}"]`).evaluate((c) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const o = { mid: { violet: 0, white: 0, n: 0 }, edge: { violet: 0, white: 0, n: 0 }, other: 0, W: c.width, H: c.height, hidden: c.hidden };
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      const part = x > c.width * 0.3 && x < c.width * 0.7 && y > c.height * 0.3 && y < c.height * 0.7 ? o.mid : x < c.width * 0.04 && y > c.height * 0.3 && y < c.height * 0.7 ? o.edge : null;
      const violet = Math.abs(d[i] - 107) < 40 && Math.abs(d[i + 1] - 47) < 40 && Math.abs(d[i + 2] - 179) < 40;
      const white = d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245;
      if (!white) o.other++;
      if (!part) continue;
      part.n++;
      if (violet) part.violet++;
      if (white) part.white++;
    }
    return o;
  });
  const art = await read('art');
  assert.strictEqual(art.hidden, false, `${where}: «${w.art}» is drawn`);
  assert.strictEqual(art.other, 0, `${where}: «${w.art}» is blank paper: ${JSON.stringify(art)}`);
  const only = await read('only');
  assert.ok(only.edge.violet > only.edge.n * 0.9, `${where}: violet at the border: ${JSON.stringify(only)}`);
  assert.ok(only.mid.white === only.mid.n, `${where}: white elsewhere: ${JSON.stringify(only)}`);
  const over = await read('over');
  assert.ok(over.edge.violet > 5, `${where}: the tint near the border: ${JSON.stringify(over)}`);
  assert.strictEqual(over.mid.violet, 0, `${where}: no violet away from the border: ${JSON.stringify(over)}`);
  assert.ok(over.mid.white === over.mid.n, `${where}: blank paper under the tint: ${JSON.stringify(over)}`);
  assert.deepStrictEqual([art.W, art.H], [only.W, only.H], `${where}: the three line up`);
  // Its check lines start with the side's name.
  const lines = (await page.locator('.pf-box li').allTextContents()).map((x) => x.replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim());
  assert.ok(lines.some((l) => b.cover.test(l)), `${where}: the back's coverage line starts with «${b.back}:»: ${JSON.stringify(lines)}`);
}

for (const lang of ['ar', 'en']) {
  test(`/proof (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 1366 px'}): a back with gloss and NO print is drawn too; a front-only proof is unchanged`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ raisedGloss: true, requireApproval: false });
    const browser = await chromium.launch();
    try {
      const design = await makeDesign(env.srv.base, BARE_BODY, borderMask);
      const proofJson = await (await fetch(`${env.srv.base}/api/designs/${design.id}/proof`)).json();
      assert.deepStrictEqual(proofJson.sides.map((s) => s.id), ['front'], 'the back has no print');
      assert.deepStrictEqual((proofJson.gloss.bare || []).map((s) => s.id), ['back'], 'and is in gloss.bare');
      const sent = await sentProof(env, BARE_BODY, borderMask);
      const ctx = await context(browser, lang);
      const page = await openProof(ctx, env.srv.base, sent.token);
      await assertBare(page, lang, '/proof');
      // Both ticks are still needed.
      assert.strictEqual(await page.locator('.approve-check input[type=checkbox]').count(), 2);
      await page.check('#ok');
      await page.click('[data-act="approve"]');
      assert.strictEqual(await page.textContent('#form-err'), await page.evaluate(() => POD.t('proofPage.needOk')), 'one tick is not enough');
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'ok2');
      if (lang === 'ar') assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'no sideways scroll');
      assert.deepStrictEqual(page.errors, []);
      await ctx.close();

      // Gloss on the front only (the back is not printed either): one figure, one group, as before.
      const front = await sentProof(env, { ...FRONT, sides: { front: EDITOR, 'gloss-front': EDITOR } });
      const ctx2 = await context(browser, lang);
      const p2 = await openProof(ctx2, env.srv.base, front.token);
      assert.strictEqual(await p2.locator('.proof-side').count(), 1);
      assert.strictEqual(await p2.locator('.gloss-proof').count(), 1);
      assert.strictEqual(await p2.locator('.gloss-proof[data-gp-bare]').count(), 0);
      assert.deepStrictEqual(p2.errors, []);
      await ctx2.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });

  test(`cart (${lang === 'ar' ? 'Arabic, 360 px touch' : 'English, 1366 px'}): the opened proof draws a back with gloss and NO print`, { timeout: 240000 }, async () => {
    const { chromium } = loadPlaywright();
    const env = await boot({ raisedGloss: true });
    const browser = await chromium.launch();
    try {
      const d = await makeDesign(env.srv.base, BARE_BODY, borderMask);
      const item = { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
      const ctx = await context(browser, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`${env.srv.base}/cart`);
      await page.evaluate((list) => POD.setCart(list), [item]);
      await page.goto(`${env.srv.base}/cart`);
      await page.waitForSelector('[data-proof-for] .proof-line', { timeout: 60000 });
      await page.click('#tog-0');
      await page.waitForFunction(() => document.querySelectorAll('.gloss-proof canvas[data-gp-drawn]').length === 6, null, { timeout: 30000 });
      await assertBare(page, lang, 'cart');
      assert.strictEqual(await page.locator('#ok2').count(), 0, 'no second tick in the cart');
      assert.strictEqual(await page.locator('#proof-ok-box').count(), 1, 'the cart keeps its one tick');
      if (lang === 'ar') assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'no sideways scroll');
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    } finally {
      await browser.close();
      await env.srv.close();
    }
  });
}
