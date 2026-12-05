'use strict';

// #306 (M1, M2, P2): "let our team place the gloss" in the cart and at checkout.
// - The item's line «لمعة بارزة 3D · الأمام · فريقنا هيحطها» (gloss name · side · gloss.team.cart).
// - Under its proof: «اللمعة لسه مش موجودة هنا…» (gloss.team.proofLater); the cart keeps one tick.
// - Both delivery choices: delivery.byApproval instead of a date; a mixed cart also shows delivery.mixedHint;
//   unticking the team item brings today's dates back.
// Arabic and English, 1366 and 360 px; no raw keys, nothing sideways, no page errors.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

let srv;
let browser;
const SIDE = { editor: { objects: [{ type: 'image', src: 'x' }, { type: 'i-text', text: 'Sara' }] } };
const D = {};

async function make(body) {
  const post = (u, b) => fetch(srv.base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const products = (await (await fetch(`${srv.base}/api/products`)).json()).products;
  const r = await post('/api/designs', body);
  assert.strictEqual(r.status, 201, await r.clone().text());
  const { id, uploadToken, files } = await r.json();
  for (const name of files) {
    let b;
    if (name.endsWith('.svg')) b = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>');
    else if (name.includes('print')) {
      const p = products.find((x) => x.id === body.productId);
      const sd = p.sides.find((x) => x.id === name.replace(/-print\.png$/, ''));
      const w = 1200;
      b = await sharp({ create: { width: w, height: Math.round(w * (sd ? sd.printArea.h / sd.printArea.w : 0.6)), channels: 4, background: '#cc3333' } }).png().toBuffer();
    } else b = await sharp({ create: { width: 60, height: 40, channels: 4, background: '#cc3333' } }).png().toBuffer();
    await fetch(`${srv.base}/api/designs/${id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': uploadToken }, body: b });
  }
  const done = await fetch(`${srv.base}/api/designs/${id}/complete`, { method: 'POST', headers: { 'x-upload-token': uploadToken } });
  assert.strictEqual(done.status, 200, await done.clone().text());
  const d = await done.json();
  return { designId: id, productId: body.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, price: d.price, sides: d.sides.filter((s) => s.process !== 'spot-uv').map((s) => s.name), previewUrl: d.previewUrl, copies: 1 };
}

test.before(async () => {
  srv = await startServer({ raisedGloss: true });
  browser = await (loadPlaywright()).chromium.launch();
  D.team = await make({ productId: 'bizcards', color: 'matte', size: '100', options: { gloss: 'front', lamination: 'matte' }, sides: { front: SIDE }, glossTeam: { sides: ['front'], note: 'الاسم بس' } });
  D.plain = await make({ productId: 'bizcards', color: 'matte', size: '100', options: { lamination: 'matte' }, sides: { front: SIDE } });
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function openCart(items, { lang = 'ar', width = 1366 } = {}) {
  const phone = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
  await ctx.addInitScript(([l, cart]) => {
    try { localStorage.setItem('pod-lang', l); if (!sessionStorage.getItem('__set')) { localStorage.setItem('pod-cart-v2', JSON.stringify(cart)); sessionStorage.setItem('__set', '1'); } } catch (e) { /* none */ }
  }, [lang, items]);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/cart`);
  return { ctx, page };
}
const clean = (s) => String(s || '').replace(/[⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').trim();
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const noKeys = async (page) => assert.doesNotMatch(await page.textContent('main'), /\b(gloss\.team|delivery\.(byApproval|mixedHint))\b|undefined|NaN/);

for (const lang of ['ar', 'en']) {
  for (const width of [1366, 360]) {
    test(`a team item only, ${lang}, ${width} px: the item's line, the second proof line, the dates counted from her approval`, { timeout: 120000 }, async () => {
      const { ctx, page } = await openCart([D.team], { lang, width });
      try {
        await page.waitForSelector('[data-gloss-team]', { timeout: 20000 });
        const line = clean(await page.textContent('[data-gloss-team]'));
        assert.match(line, lang === 'ar' ? /لمعة بارزة 3D.*الأمام.*فريقنا هيحطها/ : /3D raised gloss.*Front.*our team places it/);
        assert.match(clean(await page.textContent('[data-team-later]')), lang === 'ar' ? /هنبعتلك بروفة تانية لما فريقنا يحطها/ : /second proof once our team has placed it/);
        const by = lang === 'ar' ? /بتتحسب من يوم ما توافق على بروفة اللمعة/ : /Counted from the day you approve the gloss proof/;
        await page.waitForFunction(() => /\S/.test(document.getElementById('dlv-by-standard').textContent));
        assert.match(clean(await page.textContent('#dlv-by-standard')), by);
        assert.match(clean(await page.textContent('#dlv-by-express')), by);
        assert.strictEqual(await page.isVisible('#dlv-mixed'), false, 'not mixed');
        await noKeys(page);
        assert.strictEqual(await noSideScroll(page), true);
        assert.deepStrictEqual(page.errors, []);
      } finally {
        await ctx.close();
      }
    });
  }
}

test('a mixed cart: the hint under the choices; unticking the team item brings the dates back', { timeout: 120000 }, async () => {
  const { ctx, page } = await openCart([D.team, D.plain], { lang: 'ar' });
  try {
    await page.waitForSelector('[data-gloss-team]', { timeout: 20000 });
    await page.waitForSelector('#dlv-mixed:not([hidden])');
    assert.match(clean(await page.textContent('#dlv-mixed')), /طلبك كله بيتشحن مع بعض بعد ما توافق على بروفة اللمعة/);
    assert.strictEqual((await page.locator('[data-gloss-team]').count()), 1, 'only the team item has the line');
    // Untick the team item: today's dates.
    const box = page.locator(`input[data-sel="${D.team.designId}"]`);
    if (await box.count()) {
      await page.locator(`label[for="${await box.getAttribute('id')}"]`).click();
      await page.waitForFunction(() => /الاستلام المتوقع/.test(document.getElementById('dlv-by-standard').textContent), null, { timeout: 15000 });
      assert.strictEqual(await page.isVisible('#dlv-mixed'), false);
    } else {
      assert.fail('no tick found for the item');
    }
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('no team item: the cart is as today', { timeout: 120000 }, async () => {
  const { ctx, page } = await openCart([D.plain], { lang: 'ar' });
  try {
    await page.waitForFunction(() => /الاستلام المتوقع/.test(document.getElementById('dlv-by-standard').textContent), null, { timeout: 20000 });
    assert.strictEqual(await page.locator('[data-gloss-team], [data-team-later]').count(), 0);
    assert.strictEqual(await page.isVisible('#dlv-mixed'), false);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
