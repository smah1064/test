'use strict';

/**
 * QA #99, the lanterns on the customer pages (engraved wooden lanterns with a name plaque), in the browser.
 *  L-2   The finish picked on the product page is the one "Edit this design" opens the editor with (navy was picked, the
 *        sage lantern opened), and the description names no finish.
 *  L-4a  An engraved lantern is made, not printed: the cart and the proof say «جاهز للتنفيذ» / «اللي هيتنفذ», as its
 *        editor does; a printed mug next to it keeps «جاهز للطباعة» / «اللي هيتطبع».
 *  L-4b  The ready-design page offers no "3D and more views" on a lantern (it has no 3D); a T-shirt keeps it.
 *  L-4f  On phones the finish circles, "← All products" and the language button can each be hit in a 44 x 44 px box
 *        (point by point with document.elementFromPoint, so an invisible hit area counts), nothing looks different and
 *        no page scrolls sideways at 360 px.
 * Arabic at 360 px and 1366 px; English spot checks.
 *
 * Run:  node --test test/e2e/lantern-customer-pages.e2e.js
 */
const test = require('node:test');
const assert = require('node:assert');
const sharp = require('sharp');
const { loadPlaywright, startServer } = require('./helpers');

const LANTERN = 'mashrabiyalantern';
const PRINT_WORDS = /طبع|طباع|حبر|\bprint|\bink\b/i;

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

const SIZES = {
  phone: () => ({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 }),
  desktop: () => ({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 }),
};
/** A context in `lang` at `size`; `cutCss` serves styles.css without a marked part (the look before it). */
async function context(lang, size, cutCss = null) {
  const { defaultBrowserType, ...opts } = SIZES[size](); // (Chromium for every device)
  const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
  if (cutCss) {
    await ctx.route('**/css/styles.css*', async (route) => {
      const res = await route.fetch();
      const css = await res.text();
      const a = css.indexOf(cutCss[0]);
      const b = css.indexOf(cutCss[1], a);
      assert.ok(a > 0 && b > a, 'the part to cut is in styles.css');
      await route.fulfill({ response: res, body: css.slice(0, a) + css.slice(b + cutCss[1].length) });
    });
  }
  return ctx;
}
async function open(ctx, url, waitFor) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(srv.base + url, { waitUntil: 'load' });
  if (waitFor) await page.waitForSelector(waitFor, { timeout: 30000 });
  await page.waitForFunction(() => { const b = document.querySelector('.site-header .lang-toggle'); return !b || b.textContent.trim(); }, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return page;
}
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const post = (url, body, headers = {}) => fetch(srv.base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
/** A finished design as the editor makes it (print file at the product's own size, so the checks pass); its cart entry. */
async function entry(productId, colorId, text) {
  const { products } = await (await fetch(`${srv.base}/api/products`)).json();
  const p = products.find((x) => x.id === productId);
  const sd = p.sides[0];
  const w = Math.round(sd.printWidthIn * 300);
  const h = Math.round((w * sd.printArea.h) / sd.printArea.w);
  const r = await (await post('/api/designs', { productId, color: colorId || p.colors[0].id, size: p.sizes[0].id, sides: { [sd.id]: { editor: { objects: [{ type: 'i-text', text }] } } } })).json();
  assert.ok(r.files, JSON.stringify(r));
  for (const name of r.files) {
    const data = name.endsWith('.svg') ? Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') : name.includes('print')
      ? await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect x="${w * 0.2}" y="${h * 0.3}" width="${w * 0.6}" height="${h * 0.3}" fill="#4e3220"/></svg>`)).png().toBuffer()
      : await sharp({ create: { width: 60, height: 72, channels: 4, background: '#fff' } }).png().toBuffer();
    await fetch(`${srv.base}/api/designs/${r.id}/files/${name}`, { method: 'PUT', headers: { 'x-upload-token': r.uploadToken }, body: data });
  }
  const d = await (await fetch(`${srv.base}/api/designs/${r.id}/complete`, { method: 'POST', headers: { 'x-upload-token': r.uploadToken } })).json();
  assert.ok(d.id, JSON.stringify(d));
  return { designId: d.id, productId: d.productId, productName: d.productName, colorName: d.color.name, sizeLabel: d.size.label, sides: d.sides.map((s) => s.name), price: d.price, previewUrl: d.previewUrl, addedAt: new Date().toISOString(), print: { w, h } };
}

// ---------------------------------------------------------------------------------------------------------------------
// L-2
// ---------------------------------------------------------------------------------------------------------------------
test('L-2: the lanterns\' descriptions name no finish (the page shows it next to the circles)', async () => {
  const { products } = await (await fetch(`${srv.base}/api/products`)).json();
  for (const id of ['familyfanous', 'arabesquelantern', LANTERN, 'mihrablantern']) {
    const p = products.find((x) => x.id === id);
    assert.doesNotMatch(p.description.en, /sage|navy|burgundy|warm white|black|terracotta/i, `${id} (English)`);
    assert.doesNotMatch(p.description.ar, /أخضر هادي|كحلي|نبيتي|أبيض دافي|أسود|طوبي/, `${id} (Arabic)`);
  }
  for (const id of [LANTERN, 'mihrablantern']) {
    const p = products.find((x) => x.id === id);
    assert.ok(p.colors.length > 1, `${id} has finishes to pick`);
    assert.match(p.description.ar, /مدهون بالتشطيب اللي تختاره/);
    assert.match(p.description.en, /painted in the finish you choose/);
  }
});

for (const [lang, size] of [['ar', 'phone'], ['ar', 'desktop'], ['en', 'phone']]) {
  test(`L-2 (${lang}, ${size}): the finish picked on the product page is the one the editor opens`, { timeout: 120000 }, async () => {
    const ctx = await context(lang, size);
    try {
      const page = await open(ctx, `/product?id=${LANTERN}`, '#pp:not([hidden]) #pp-swatches .swatch');
      const edit = page.locator('#pp-edit-this');
      // Nothing picked yet: the photo's design in its own finish, as before.
      assert.strictEqual(await edit.getAttribute('href'), `/editor?library=ph-${LANTERN}&product=${LANTERN}&color=sage`);
      assert.match(await edit.textContent(), lang === 'ar' ? /عدّل التصميم ده/ : /Edit this design/);
      assert.doesNotMatch(await page.textContent('#pp-desc'), /أخضر هادي|أبيض دافي|sage green|warm white/i);
      const cardLinks = () => page.$$eval('#pp-grid .pp-design a[href^="/editor?library="]', (as) => as.map((a) => a.getAttribute('href')));
      assert.ok((await cardLinks()).length > 0 && (await cardLinks()).every((h) => !/pick=1/.test(h)), 'nothing picked yet on the ready designs\' cards');

      // Navy picked: the plain navy lantern is shown, named next to the circles; the description still fits.
      await page.locator('#pp-swatches [data-color="navy"]').click();
      assert.match(await page.textContent('#pp-color-name'), lang === 'ar' ? /كحلي/ : /Navy/);
      assert.ok(await edit.isHidden(), 'the plain picture shows no ready design');
      assert.doesNotMatch(await page.textContent('#pp-desc'), /أخضر هادي|أبيض دافي|sage green|warm white/i);
      // Back on the photo: "Edit this design" carries navy, said to be the customer's pick.
      await page.locator('#pp-gallery [data-view="life"]').click();
      assert.strictEqual(await edit.getAttribute('href'), `/editor?library=ph-${LANTERN}&product=${LANTERN}&color=navy&pick=1`);
      // The ready designs' cards under it open the editor in navy too.
      assert.ok((await cardLinks()).length > 0 && (await cardLinks()).every((h) => /&color=navy&pick=1$/.test(h)), JSON.stringify(await cardLinks()));
      // (The "with a ready-made design" picture too, where the product has one.)
      if (await page.locator('#pp-gallery [data-view="designed"]').count()) {
        await page.locator('#pp-gallery [data-view="designed"]').click();
        assert.match(await edit.getAttribute('href'), /&color=navy&pick=1$/);
        await page.locator('#pp-gallery [data-view="life"]').click();
      }
      assert.strictEqual(await sideways(page), 0, 'no sideways scroll');

      // The editor opens the navy lantern, with the design on it.
      await edit.click();
      await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas, null, { timeout: 60000 });
      assert.strictEqual(await page.evaluate(() => window.__editor.st.product.id), LANTERN);
      assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'navy', 'the picked finish, not the design\'s own sage');
      assert.strictEqual(await page.evaluate(() => window.__editor.st.libraryId), `ph-${LANTERN}`);
      assert.deepStrictEqual(page.errors, []);

      // A link to the page with the finish in it (?color=) counts as picked too.
      const again = await open(ctx, `/product?id=${LANTERN}&color=burgundy`, '#pp:not([hidden]) #pp-swatches .swatch');
      await again.locator('#pp-gallery [data-view="life"]').click();
      assert.match(await again.locator('#pp-edit-this').getAttribute('href'), /&color=burgundy&pick=1$/);
      assert.deepStrictEqual(again.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

test('L-2: a finish picked later wins over the finish an older draft of the same design was left in', { timeout: 120000 }, async () => {
  const ctx = await context('ar', 'desktop');
  try {
    // The design opened from the page with nothing picked (sage), then the customer changes the finish in the editor.
    const first = await open(ctx, `/editor?library=ph-${LANTERN}&product=${LANTERN}&color=sage`);
    await first.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.libraryId && window.__editor.canvas.getObjects().some((o) => typeof o.text === 'string'), null, { timeout: 60000 });
    await first.locator('#swatches [data-color="white"]').click();
    await first.waitForFunction(() => window.__editor.st.colorId === 'white');
    await first.waitForSelector('#ed-saved:not([hidden])', { timeout: 20000 }); // (the draft is kept: «اتحفظ». c7 #210: a signal, not 2.5 s)
    await first.close();
    // Navy picked on the product page now: the editor opens navy.
    const page = await open(ctx, `/product?id=${LANTERN}`, '#pp:not([hidden]) #pp-swatches .swatch');
    await page.locator('#pp-swatches [data-color="navy"]').click();
    await page.locator('#pp-gallery [data-view="life"]').click();
    await page.locator('#pp-edit-this').click();
    await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product && window.__editor.canvas, null, { timeout: 60000 });
    assert.strictEqual(await page.evaluate(() => window.__editor.st.colorId), 'navy');
  } finally {
    await ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// L-4a
// ---------------------------------------------------------------------------------------------------------------------
async function openCart(ctx, items) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  await page.goto(`${srv.base}/cart`);
  await page.evaluate((list) => POD.setCart(list), items.map(({ print, ...it }) => it));
  await page.goto(`${srv.base}/cart`);
  await page.waitForFunction((n) => document.querySelectorAll('[data-proof-for] .proof-line').length === n, items.length, { timeout: 60000 });
  await page.waitForTimeout(400);
  return page;
}
/** The texts of one item's proof in the cart: its line, and (opened) its details. */
async function cartProof(page, designId) {
  const line = await page.evaluate((id) => [...document.querySelectorAll('[data-proof-for]')].find((el) => el.dataset.proofFor === id).querySelector('.proof-line-st').textContent.trim(), designId);
  await page.evaluate((id) => [...document.querySelectorAll('[data-proof-toggle]')].find((el) => el.dataset.proofToggle === id).click(), designId);
  await page.waitForFunction((id) => [...document.querySelectorAll('[data-proof-for]')].find((el) => el.dataset.proofFor === id).querySelector('.proof .proof-h'), designId, { timeout: 30000 });
  const out = await page.evaluate((id) => {
    const box = [...document.querySelectorAll('[data-proof-for]')].find((el) => el.dataset.proofFor === id);
    const text = (sel) => [...box.querySelectorAll(sel)].map((el) => el.textContent.trim().replace(/\s+/g, ' '));
    return {
      head: text('.proof-h')[0], status: text('.pf-head')[0], caps: text('.proof-cap'), spec: text('.proof-spec dt'), legend: text('.proof-legend')[0],
      alts: [...box.querySelectorAll('.proof-art img')].map((img) => img.alt), all: box.innerText.replace(/\s+/g, ' '),
    };
  }, designId);
  return { line, ...out };
}

for (const [lang, size] of [['ar', 'phone'], ['ar', 'desktop'], ['en', 'desktop']]) {
  test(`L-4a (${lang}, ${size}): in the cart an engraved lantern is "made", the mug next to it "printed"`, { timeout: 180000 }, async () => {
    const lantern = await entry(LANTERN, 'navy', 'سارة');
    const mug = await entry('mug', 'white', 'hi');
    const ctx = await context(lang, size);
    try {
      const page = await openCart(ctx, [lantern, mug]);
      const ar = lang === 'ar';
      const L = await cartProof(page, lantern.designId);
      assert.strictEqual(L.line, ar ? '✓ جاهز للتنفيذ' : '✓ Ready to make');
      assert.strictEqual(L.status, ar ? 'جاهز للتنفيذ' : 'Ready to make');
      assert.strictEqual(L.head, ar ? 'اللي هيتنفذ' : 'What will be made');
      assert.ok(L.caps.includes(ar ? 'ملف التنفيذ' : 'Production file'), JSON.stringify(L.caps));
      assert.ok(L.spec.includes(ar ? 'طريقة التنفيذ' : 'How it is made'), JSON.stringify(L.spec));
      assert.match(L.all, ar ? /حفر بالليزر/ : /Laser engraving/);
      assert.match(L.alts[0], ar ? /^ملف تنفيذ / : /^Production file for /);
      assert.match(L.legend, ar ? /مفيهوش تصميم/ : /no design/);
      assert.doesNotMatch(L.all, PRINT_WORDS, 'nothing in the lantern\'s proof says printing');
      // Its line above the proof too («التنفيذ: لوحة الاسم»).
      const meta = await page.evaluate((id) => [...document.querySelectorAll('[data-meta-for]')].find((el) => el.dataset.metaFor === id).innerText, lantern.designId);
      assert.match(meta, ar ? /التنفيذ: / : /Made: /);
      assert.doesNotMatch(meta, PRINT_WORDS);

      // The printed mug keeps its words.
      const M = await cartProof(page, mug.designId);
      assert.strictEqual(M.line, ar ? '✓ جاهز للطباعة' : '✓ Ready to print');
      assert.strictEqual(M.head, ar ? 'اللي هيتطبع' : 'What will be printed');
      assert.ok(M.caps.includes(ar ? 'ملف الطباعة' : 'Print file'), JSON.stringify(M.caps));
      assert.ok(M.spec.includes(ar ? 'طريقة الطباعة' : 'Printing'), JSON.stringify(M.spec));

      // The note behind the tick's "Details": a printed item is there, so it is the printing one.
      const note = () => page.evaluate(() => document.getElementById('proof-ok-note').textContent.replace(/\s+/g, ' ').trim());
      assert.match(await note(), ar ? /الطابعة بتستخدم حبر/ : /printers use ink/);
      assert.strictEqual(await sideways(page), 0, 'no sideways scroll');
      assert.deepStrictEqual(page.errors, []);
      await page.close();

      // The lantern alone: the note has no ink, no paper and names the editor's «الألوان النهائية».
      const alone = await openCart(ctx, [lantern]);
      const text = await alone.evaluate(() => document.getElementById('proof-ok-note').textContent.replace(/\s+/g, ' ').trim());
      assert.match(text, ar ? /دي بروفة على الشاشة.*الخشب.*«الألوان النهائية»/ : /This is a screen proof.*wood.*“Final colours”/);
      assert.doesNotMatch(text, PRINT_WORDS);
      assert.doesNotMatch(await alone.evaluate(() => document.querySelector('main').innerText), /طبع|طباع|\bprint/i, 'a cart with only a lantern never says printing');
      assert.strictEqual(await sideways(alone), 0);
      assert.deepStrictEqual(alone.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

/** An ordered item whose file the shop corrected: a new proof waits for the customer; its link. */
async function proofLink(item) {
  const admin = { Authorization: `Bearer ${(await (await post('/api/admin/login', { password: 'secret' })).json()).token}` };
  const q = await (await post('/api/cart/quote', { designIds: [item.designId] })).json();
  const proof = await (await fetch(`${srv.base}/api/designs/${item.designId}/proof`)).json();
  const o = await post('/api/orders', { customer: { name: 'Mona', phone: '01011112222', governorate: 'cairo', city: 'Nasr City', address: '3 Street 9' }, designIds: [item.designId], expectedTotal: q.total, approvals: { [item.designId]: { proofHash: proof.proofHash } } });
  assert.strictEqual(o.status, 201, await o.clone().text());
  const order = await o.json();
  const fixed = await sharp({ create: { width: item.print.w, height: item.print.h, channels: 4, background: { r: 78, g: 50, b: 32, alpha: 1 } } }).png().toBuffer();
  const rep = await fetch(`${srv.base}/api/admin/items/${order.items[0].id}/replacement/front`, { method: 'PUT', headers: { 'Content-Type': 'image/png', ...admin }, body: fixed });
  assert.strictEqual(rep.status, 200, await rep.clone().text());
  const re = await (await post(`/api/admin/items/${order.items[0].id}/resend-proof`, {}, admin)).json();
  assert.match(re.proofLink, /^\/proof\?t=/);
  return re.proofLink.replace(/&lang=\w+/, '') + (order.key ? `&k=${order.key}` : '');
}

for (const [lang, size] of [['ar', 'phone'], ['ar', 'desktop'], ['en', 'phone']]) {
  test(`L-4a (${lang}, ${size}): the proof page of an engraved lantern says "made", from the intro to the thank-you`, { timeout: 180000 }, async () => {
    const link = await proofLink(await entry(LANTERN, 'sage', 'عيلة منصور'));
    const mugLink = await proofLink(await entry('mug', 'white', 'hi'));
    const ctx = await context(lang, size);
    try {
      const ar = lang === 'ar';
      const page = await open(ctx, link, '#content .proof');
      const read = () => page.evaluate(() => document.getElementById('content').innerText.replace(/\s+/g, ' '));
      let all = await read();
      assert.match(all, ar ? /القطعة بتتنفّذ من الملف ده بالظبط/ : /Your piece is made from exactly this file/);
      assert.match(all, ar ? /اللي هيتنفذ/ : /What will be made/);
      assert.match(all, ar ? /ملف التنفيذ/ : /Production file/);
      assert.match(all, ar ? /طريقة التنفيذ/ : /How it is made/);
      assert.strictEqual((await page.textContent('[data-act="approve"]')).trim(), ar ? 'موافق، نفّذوه' : 'Approve for making');
      assert.match(await page.textContent('.proof-screen-note'), ar ? /«الألوان النهائية»/ : /“Final colours”/);
      assert.doesNotMatch(all, PRINT_WORDS, 'the lantern\'s proof page never says printing');
      assert.strictEqual(await sideways(page), 0, 'no sideways scroll');
      // Approved: the thank-you too.
      await page.check('#ok');
      await page.click('[data-act="approve"]');
      await page.waitForSelector('#done');
      all = await read();
      assert.match(all, ar ? /البروفة اتوافق عليها والمنتج رايح للتنفيذ/ : /approved and the item goes into production/);
      assert.doesNotMatch(all, PRINT_WORDS);
      assert.deepStrictEqual(page.errors, []);

      // A printed mug's proof page keeps its words.
      const mug = await open(ctx, mugLink, '#content .proof');
      const text = await mug.evaluate(() => document.getElementById('content').innerText.replace(/\s+/g, ' '));
      assert.match(text, ar ? /الملف ده هو اللي هيتطبع بالظبط/ : /Exactly this file is printed/);
      assert.match(text, ar ? /اللي هيتطبع/ : /What will be printed/);
      assert.strictEqual((await mug.textContent('[data-act="approve"]')).trim(), ar ? 'موافق، اطبعوه' : 'Approve for printing');
      assert.deepStrictEqual(mug.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// L-4b
// ---------------------------------------------------------------------------------------------------------------------
for (const [lang, size] of [['ar', 'phone'], ['ar', 'desktop'], ['en', 'desktop']]) {
  test(`L-4b (${lang}, ${size}): no "3D and more views" on a lantern's ready design; a T-shirt's keeps it`, { timeout: 120000 }, async () => {
    const ctx = await context(lang, size);
    try {
      for (const id of ['lan-mash-family-ar', 'lan-mihrab-family-ar', `ph-${LANTERN}`]) {
        const page = await open(ctx, `/design?id=${id}`, '#dp:not([hidden]) #dp-colors .swatch');
        await page.waitForFunction(() => document.getElementById('dp-img').getAttribute('src'), null, { timeout: 60000 });
        assert.strictEqual(await page.evaluate(() => window.__design.state.product.model.no3d), true, `${id}: its product has no 3D`);
        assert.ok(await page.locator('#dp-preview').isHidden(), `${id}: no 3D button`);
        assert.doesNotMatch(await page.evaluate(() => document.querySelector('main').innerText), /ثلاثية الأبعاد|3D/);
        // Another finish: still none.
        await page.locator('#dp-colors .swatch:not(.active):not(.sold-out)').first().click();
        assert.ok(await page.locator('#dp-preview').isHidden());
        assert.strictEqual(await sideways(page), 0, 'no sideways scroll');
        assert.deepStrictEqual(page.errors, []);
        await page.close();
      }
      const shirt = await open(ctx, '/design?id=mesh-fady', '#dp:not([hidden]) #dp-colors .swatch');
      await shirt.waitForFunction(() => document.getElementById('dp-img').getAttribute('src'), null, { timeout: 60000 });
      assert.ok(await shirt.locator('#dp-preview').isVisible(), 'a T-shirt keeps the button');
      assert.strictEqual((await shirt.textContent('#dp-preview')).trim(), lang === 'ar' ? 'معاينة ثلاثية الأبعاد' : '3D and more views');
      await shirt.click('#dp-preview');
      await shirt.waitForSelector('#pv:not([hidden]) [data-pv-tab="3d"]:not([hidden])');
      assert.deepStrictEqual(shirt.errors, []);
    } finally {
      await ctx.close();
    }
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// L-4f
// ---------------------------------------------------------------------------------------------------------------------
/**
 * In the page: for each visible element matching `sel` (scrolled to the middle of the screen unless it is in the header),
 * its box, how far a tap still lands on it (tapW x tapH) and the points of the 44 x 44 box centred on it (within its
 * 44 px circle) that land elsewhere. (As test/e2e/thumb-buttons.e2e.js measures.)
 */
function tapAreas(sel) {
  const hits = (el, x, y) => { const h = document.elementFromPoint(x, y); return Boolean(h) && (h === el || el.contains(h)); };
  return [...document.querySelectorAll(sel)].filter((el) => el.getBoundingClientRect().width > 0).map((el) => {
    if (!el.closest('.site-header')) el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const reach = (dx, dy) => { let d = 0; while (d < 40 && hits(el, cx + dx * (d + 1), cy + dy * (d + 1))) d++; return d; };
    const misses = [];
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const ox = i * 5.25;
        const oy = j * 5.25;
        if (Math.hypot(ox, oy) > 21.5) continue;
        if (!hits(el, cx + ox, cy + oy)) misses.push([ox, oy]);
      }
    }
    return { label: (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, cx, cy: cy + window.scrollY, tapW: reach(-1, 0) + reach(1, 0) + 1, tapH: reach(0, -1) + reach(0, 1) + 1, misses };
  });
}
const thumbSize = (list, what, n) => {
  if (n != null) assert.strictEqual(list.length, n, `${what}: ${n} to measure`);
  assert.ok(list.length > 0, `${what}: found`);
  for (const a of list) assert.ok(a.tapW >= 44 && a.tapH >= 44 && a.misses.length === 0, `${what} "${a.label}" can be hit in 44 x 44 (box ${a.w} x ${a.h}, tap ${a.tapW} x ${a.tapH}, misses ${JSON.stringify(a.misses)})`);
};
const BACK_CSS = ['/* The product page\'s "← All products" link (QA #99, L-4f', '}\n}\n'];
/** Where the things round the back link sit (the look must not move). */
const layout = (page) => page.evaluate(() => {
  window.scrollTo(0, 0);
  const box = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
  return { back: box('.pp-back'), name: box('#pp-name'), swatches: box('#pp-swatches'), choices: box('#pp-choices'), header: box('.site-header'), lang: box('.site-header .lang-toggle'), page: document.documentElement.scrollHeight };
});

for (const lang of ['ar', 'en']) {
  test(`L-4f (${lang}, 360 px): the lantern page's finish circles, "All products" and the language button are thumb-size`, { timeout: 120000 }, async () => {
    const ctx = await context(lang, 'phone');
    const before = await context(lang, 'phone', BACK_CSS);
    try {
      const page = await open(ctx, `/product?id=${LANTERN}`, '#pp:not([hidden]) #pp-swatches .swatch');
      const swatches = await page.evaluate(tapAreas, '#pp-swatches .swatch');
      thumbSize(swatches, 'finish circle', 4);
      // (Neighbours' areas don't overlap: 44 px or more from centre to centre.)
      for (let i = 1; i < swatches.length; i++) assert.ok(Math.hypot(swatches[i].cx - swatches[i - 1].cx, swatches[i].cy - swatches[i - 1].cy) >= 44, 'finish circles 44 px apart');
      const back = await page.evaluate(tapAreas, '.pp-back');
      thumbSize(back, 'All products', 1);
      assert.match(back[0].label, lang === 'ar' ? /كل المنتجات/ : /All products/);
      thumbSize(await page.evaluate(tapAreas, '.site-header .lang-toggle'), 'language button', 1);
      // The link's area covers no other button: the picture buttons above it are still hit over their whole box.
      const thumbs = await page.evaluate(() => [...document.querySelectorAll('#pp-gallery .pp-thumb')].map((b) => {
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        // (Along the bottom edge, clear of the round corners.)
        return [0.25, 0.5, 0.75].every((k) => b.contains(document.elementFromPoint(r.left + r.width * k, r.bottom - 1)));
      }));
      assert.ok(thumbs.length >= 2 && thumbs.every(Boolean), 'the picture buttons keep their bottom edge');
      assert.strictEqual(await sideways(page), 0, 'no sideways scroll');
      // The look: nothing moved (the same page without the new rule).
      const old = await open(before, `/product?id=${LANTERN}`, '#pp:not([hidden]) #pp-swatches .swatch');
      assert.strictEqual((await old.evaluate(tapAreas, '.pp-back'))[0].tapH < 44, true, 'without the rule the link is too low for a thumb');
      assert.deepStrictEqual(await layout(page), await layout(old), 'the page looks the same with the bigger hit area');
      // A tap 18 px above the link's middle opens the home page's products.
      const r = await page.evaluate(() => { const el = document.querySelector('.pp-back'); el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await Promise.all([page.waitForURL(/\/(#products)?$/), page.touchscreen.tap(r.x, r.y - 18)]);
      assert.deepStrictEqual(page.errors, []);
    } finally {
      await ctx.close();
      await before.close();
    }
  });
}

test('L-4f: two other pages at 360 px (a T-shirt\'s page, a ready design) keep their look and thumb-size buttons; computers are not touched', { timeout: 120000 }, async () => {
  const ctx = await context('ar', 'phone');
  const before = await context('ar', 'phone', BACK_CSS);
  const wide = await context('ar', 'desktop');
  const wideBefore = await context('ar', 'desktop', BACK_CSS);
  try {
    // A T-shirt's product page: the same link and circles (more of them, on two rows).
    const shirt = await open(ctx, '/product?id=tshirt', '#pp:not([hidden]) #pp-swatches .swatch');
    thumbSize(await shirt.evaluate(tapAreas, '.pp-back'), 'All products', 1);
    thumbSize(await shirt.evaluate(tapAreas, '#pp-swatches .swatch'), 'colour circle');
    thumbSize(await shirt.evaluate(tapAreas, '.site-header .lang-toggle'), 'language button', 1);
    assert.strictEqual(await sideways(shirt), 0);
    const shirtOld = await open(before, '/product?id=tshirt', '#pp:not([hidden]) #pp-swatches .swatch');
    assert.deepStrictEqual(await layout(shirt), await layout(shirtOld), 'the T-shirt page looks the same');
    // A ready design's page (no such link there): circles and language button as before, nothing sideways.
    const design = await open(ctx, '/design?id=mesh-fady', '#dp:not([hidden]) #dp-colors .swatch');
    thumbSize(await design.evaluate(tapAreas, '#dp-colors .swatch'), 'colour circle');
    thumbSize(await design.evaluate(tapAreas, '.site-header .lang-toggle'), 'language button', 1);
    assert.strictEqual(await sideways(design), 0);
    // The cart: the language button, nothing sideways.
    const cart = await open(ctx, '/cart');
    thumbSize(await cart.evaluate(tapAreas, '.site-header .lang-toggle'), 'language button', 1);
    assert.strictEqual(await sideways(cart), 0);
    for (const p of [shirt, design, cart]) assert.deepStrictEqual(p.errors, []);

    // Computers: the lantern page exactly as without the rule (no area added there).
    const pc = await open(wide, `/product?id=${LANTERN}`, '#pp:not([hidden]) #pp-swatches .swatch');
    const pcOld = await open(wideBefore, `/product?id=${LANTERN}`, '#pp:not([hidden]) #pp-swatches .swatch');
    assert.deepStrictEqual(await layout(pc), await layout(pcOld));
    assert.strictEqual(await pc.evaluate(() => getComputedStyle(document.querySelector('.pp-back'), '::before').content), 'none');
    assert.strictEqual(await sideways(pc), 0);
  } finally {
    for (const c of [ctx, before, wide, wideBefore]) await c.close();
  }
});
