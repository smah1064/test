'use strict';

// The free-delivery line ("EGP 950 more for free shipping" with its bar, or "Your order ships free") sits at the
// top of the cart, before the items and the shipping fee (owner, 28 Nov: the customer sees at once that delivery
// can be free). Measured on a 360 px phone in Arabic and on a computer in English.
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

/** A finished mug design (as the editor makes it); its cart entry. */
async function mugEntry(base) {
  const png = (w, h) => sharp({ create: { width: w, height: h, channels: 4, background: { r: 200, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const post = (url, body) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const r = await (await post('/api/designs', { productId: 'mug', color: 'white', size: '11oz', sides: { front: { editor: { objects: [{ type: 'i-text', text: 'hi' }] } } } })).json();
  for (const name of r.files) {
    const body = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print') ? await png(1200, 1200) : await png(60, 72);
    await fetch(`${base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body });
  }
  const d = await (await fetch(`${base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  return { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString() };
}

async function openCart(browser, base, items, { width, height, lang, mobile }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/cart`);
  await page.evaluate((list) => POD.setCart(list), items);
  await page.goto(`${base}/cart`);
  return { ctx, page, errors };
}

const boxes = () => {
  const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top + scrollY), bottom: Math.round(b.bottom + scrollY), left: Math.round(b.left), right: Math.round(b.right), height: Math.round(b.height) }; };
  return { note: r('#free-note'), items: r('#items'), form: r('#checkout'), title: r('main h1'), more: r('#free-note .free-more'), fee: r('#shipping') || r('.dlv-opt'),
    inForm: Boolean(document.querySelector('#checkout #free-note')), sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth, dir: document.documentElement.dir };
};

test('cart: the free-delivery line is at the top, before the items and the shipping fee (360 px Arabic, 1366 px English)', { timeout: 180000 }, async () => {
  const { chromium } = loadPlaywright();
  const srv = await startServer();
  const browser = await chromium.launch();
  try {
    const items = [await mugEntry(srv.base)];

    // Phone, Arabic: under the title, above the items, on the first screen, thumb-size link, no sideways scroll.
    const ph = await openCart(browser, srv.base, items, { width: 360, height: 740, lang: 'ar', mobile: true });
    await ph.page.waitForSelector('#free-note .free-msg');
    const p = await ph.page.evaluate(boxes);
    assert.strictEqual(p.dir, 'rtl');
    assert.strictEqual(p.inForm, false, 'the line is no longer inside the order summary');
    assert.ok(p.note.top >= p.title.bottom, 'under the page title');
    assert.ok(p.note.bottom <= p.items.top, `above the items (line ends ${p.note.bottom}, items start ${p.items.top})`);
    assert.ok(p.note.bottom <= p.form.top, 'above the order summary and its shipping fee');
    assert.ok(p.note.bottom < 740, `whole on the first screen (ends ${p.note.bottom})`);
    assert.ok(p.note.left >= 0 && p.note.right <= 360, 'inside the screen');
    assert.ok(p.more.height >= 44, `"Add another item" is thumb-size (${p.more.height} px)`);
    assert.strictEqual(p.sideways, 0, 'no sideways scroll');
    assert.match(await ph.page.textContent('#free-note .free-msg'), /^فاضل .+ وياخد طلبك شحن مجاني/);
    assert.strictEqual(await ph.page.locator('#free-note [role="progressbar"]').count(), 1);
    assert.deepStrictEqual(ph.errors, []);

    // Nothing in the cart: no line at all.
    await ph.page.evaluate(() => POD.setCart([]));
    await ph.page.goto(`${srv.base}/cart`);
    await ph.page.waitForSelector('#empty:not([hidden])');
    assert.strictEqual(await ph.page.isVisible('#free-note'), false, 'no line with an empty cart');
    await ph.ctx.close();

    // Computer, English: one strip across both columns, above the items and the summary.
    const dk = await openCart(browser, srv.base, items, { width: 1366, height: 800, lang: 'en', mobile: false });
    await dk.page.waitForSelector('#free-note .free-msg');
    const d = await dk.page.evaluate(boxes);
    assert.ok(d.note.bottom <= d.items.top && d.note.bottom <= d.form.top, 'above both columns');
    assert.ok(d.note.left <= d.items.left && d.note.right >= d.form.right, `as wide as the two columns (${d.note.left}-${d.note.right} against ${d.items.left}-${d.form.right})`);
    assert.match(await dk.page.textContent('#free-note .free-msg'), /more for free shipping/);
    assert.strictEqual(d.sideways, 0);
    assert.deepStrictEqual(dk.errors, []);
    await dk.ctx.close();
  } finally {
    await browser.close();
    await srv.close();
  }
});
