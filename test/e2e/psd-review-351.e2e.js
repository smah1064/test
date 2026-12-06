'use strict';
// #351 (Management, 5 Dec 2026; the approved pictures docs/designs/351-352/b2, b3, b5), in the dashboard:
// - a zip with a two-sided PSD, a front / back pair of pictures and a lone …-front picture: the PSD's card shows its
//   front and back, its layers, the replaced font with a choice of site font, "as in the editor" drawn from its layers;
//   the pair is one card (the back's own card hidden), swapped, unpaired and paired again by hand; the lone front says
//   «مالوش ضهر» and can be kept one-sided; published, the two-sided designs go on two-sided products;
// - «خطوط الموقع»: a font added by Management shows in the list with its letters.
// Arabic on a computer (1366) and on a phone (360): no page errors, nothing sideways.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const sharp = require('sharp');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
const { loadPlaywright, startServer, goTab } = require('./helpers');

initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));
const plain = (s) => String(s == null ? '' : s).replace(/[‎‏⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
function img(w, h, rgba) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(rgba, i * 4);
  return { width: w, height: h, data };
}
const layer = (name, left, top, w, h, rgba) => ({ name, left, top, right: left + w, bottom: top + h, imageData: img(w, h, rgba) });
function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = f.data;
    const packed = zlib.deflateRawSync(raw);
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

let srv;
let browser;
let owner;
let zip;
test.before(async () => {
  srv = await startServer();
  owner = (await (await fetch(`${srv.base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json()).token;
  const psd = writePsdBuffer({
    width: 2200, height: 600,
    children: [
      { name: 'ضهر', artboard: { rect: { left: 1150, top: 0, right: 2200, bottom: 600 } }, children: [
        layer('back bg', 1150, 0, 1050, 600, [232, 184, 74, 255]),
        layer('back logo', 1550, 150, 200, 200, [15, 45, 74, 255]),
      ] },
      { name: 'وش', artboard: { rect: { left: 0, top: 0, right: 1050, bottom: 600 } }, children: [
        layer('front bg', 0, 0, 1050, 600, [15, 45, 74, 255]),
        layer('logo', 60, 60, 120, 120, [232, 184, 74, 255]),
        { name: 'name', text: { text: 'Ahmed Ali', transform: [1, 0, 0, 1, 300, 250], style: { font: { name: 'HelveticaNeue-Bold' }, fontSize: 60, fillColor: { r: 255, g: 255, b: 255 } } } },
      ] },
    ],
  });
  const pic = (bg) => sharp({ create: { width: 1050, height: 600, channels: 3, background: bg } })
    .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="600"><circle cx="300" cy="300" r="200" fill="#ffffff"/><rect x="600" y="150" width="300" height="300" fill="#222222"/></svg>') }]).png().toBuffer();
  zip = makeZip([
    { name: 'cards/ahmed.psd', data: psd },
    { name: 'cards/sara-front.png', data: await pic('#336699') },
    { name: 'cards/sara-back.png', data: await pic('#993366') },
    { name: 'cards/omar-front.png', data: await pic('#669933') },
  ]);
  browser = await loadPlaywright().chromium.launch();
});
test.after(async () => {
  if (browser) await browser.close();
  if (srv) await srv.close();
});

async function signIn({ width = 1366 } = {}) {
  const phone = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) { /* ignore */ } });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(String(e)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.goto(`${srv.base}/admin`);
  await page.fill('#password', 'secret');
  await page.click('#login button[type=submit]');
  await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
  await goTab(page, 'library');
  await page.waitForSelector('#lib-list .rd-tile');
  return { ctx, page };
}
const cards = (page) => page.locator('#lib-up .up-items [data-up-item]');
const cardBy = async (page, file) => {
  const n = await cards(page).count();
  for (let i = 0; i < n; i++) {
    const c = cards(page).nth(i);
    if (plain(await c.locator('.up-path').textContent()) === file) return c;
  }
  return null;
};
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('#351: the review of a zip with a two-sided PSD, a pair and a lone front; publish', async () => {
  const { ctx, page } = await signIn();
  try {
    await page.click('#lib-zip-btn');
    await page.waitForSelector('#lib-up [data-up-choose]');
    await page.setInputFiles('#up-file', { name: 'cards.zip', mimeType: 'application/zip', buffer: zip });
    await page.waitForSelector('#lib-up .up-items [data-up-item]', { timeout: 60000 });
    // The PSD, the pair's front (its back is inside it) and the lone front: three cards.
    assert.strictEqual(await cards(page).count(), 3);
    const psdCard = await cardBy(page, 'cards/ahmed.psd');
    assert.ok(psdCard, 'the PSD has a card');
    assert.match(plain(await psdCard.locator('[data-up2]').textContent()), /وشين · ملف واحد فيه لوحتين/);
    assert.strictEqual(await psdCard.locator('.up2-side').count(), 2);
    assert.match(plain(await psdCard.locator('.up2-note').first().textContent()), /خط مش على الموقع، اتغيّر لأقرب خط: ?HelveticaNeue-Bold ← Montserrat/);
    await psdCard.locator('[data-up2-layers] > summary').click();
    assert.match(plain(await psdCard.locator('[data-up2-layers] > summary').textContent()), /الطبقات \(٥\)/);
    const sel = psdCard.locator('select[data-up2-font]');
    assert.strictEqual(await sel.inputValue(), 'Montserrat');
    await sel.selectOption('Oswald');
    // (Drawn again: the choice kept.)
    const psdCard2 = await cardBy(page, 'cards/ahmed.psd');
    assert.strictEqual(await psdCard2.locator('select[data-up2-font]').inputValue(), 'Oswald');
    await psdCard2.locator('[data-up2-look="editor"]').click();
    const card3 = await cardBy(page, 'cards/ahmed.psd');
    await card3.locator('canvas[data-up2-draw]').first().waitFor();
    assert.strictEqual(await card3.locator('canvas[data-up2-draw]').count(), 2, 'both sides drawn from their layers');

    // The pair: one card, tagged; unpair → two cards; pair again by hand → one.
    let pair = await cardBy(page, 'cards/sara-front.png');
    assert.match(plain(await pair.locator('[data-up2]').textContent()), /وشين · اتربطوا بالاسم/);
    await pair.locator('[data-up2-swap]').click();
    pair = await cardBy(page, 'cards/sara-front.png');
    await pair.locator('[data-up2-unpair]').click();
    assert.strictEqual(await cards(page).count(), 4, 'the back has its own card again');
    pair = await cardBy(page, 'cards/sara-front.png');
    const backId = await (await cardBy(page, 'cards/sara-back.png')).getAttribute('data-up-item');
    await pair.locator('select[data-up2-pair]').selectOption(backId);
    assert.strictEqual(await cards(page).count(), 3);
    pair = await cardBy(page, 'cards/sara-front.png');
    assert.match(plain(await pair.locator('[data-up2]').textContent()), /وشين · اتربطوا باليد/);

    // The lone front: «مالوش ضهر», kept one-sided.
    let lone = await cardBy(page, 'cards/omar-front.png');
    assert.match(plain(await lone.locator('[data-up2]').textContent()), /مالوش ضهر/);
    await lone.locator('[data-up2-one]').click();
    lone = await cardBy(page, 'cards/omar-front.png');
    assert.strictEqual(await lone.locator('[data-up2]').count(), 0);
    assert.ok((await sideways(page)) <= 1);

    // Business cards for all three, then publish.
    for (const f of ['cards/ahmed.psd', 'cards/sara-front.png', 'cards/omar-front.png']) {
      let c = await cardBy(page, f);
      if (!(await c.locator('[data-up-prod="bizcards"]').count()) && await c.locator('[data-up-more]').count()) { await c.locator('[data-up-more]').click(); c = await cardBy(page, f); }
      const chip = c.locator('[data-up-prod="bizcards"]');
      if (await chip.count()) { if ((await chip.getAttribute('aria-pressed')) !== 'true') await chip.click(); }
      else await c.locator('[data-up-add]').selectOption('bizcards');
    }
    await page.click('#lib-up [data-up-publish]');
    await page.waitForFunction(() => !document.querySelector('#lib-up .up-items [data-up-item]'), null, { timeout: 30000 });
    const lib = (await (await fetch(`${srv.base}/api/admin/library`, { headers: { Authorization: `Bearer ${owner}` } })).json()).designs;
    const layered = lib.filter((d) => d.id.startsWith('c-'));
    assert.strictEqual(layered.length, 2, 'the PSD and the pair: designs of separate pieces');
    for (const d of layered) assert.ok(d.products.every((pid) => ['bizcards', 'tshirt', 'kidstee', 'hoodie', 'sweatshirt', 'cushion', 'tote', 'phonecase', 'notebook', 'polo', 'oversized', 'ziphoodie', 'denim', 'kidshoodie', 'jersey', 'invitations', 'flyers', 'idcards', 'postcards', 'foldedcards', 'giftvouchers', 'bookmarks', 'brochures', 'menus', 'booklets', 'tablenumbers', 'placecards'].includes(pid)), `${d.id}: two-sided products only (${d.products})`);
    const full = await Promise.all(layered.map(async (d) => { const r = await (await fetch(`${srv.base}/api/library/${d.id}`)).json(); return r.design || r; }));
    const nd = full.find((d) => d.objects.some((o) => o.type === 'i-text'));
    assert.ok(nd, 'the PSD design has editable words');
    assert.strictEqual(nd.objects.find((o) => o.type === 'i-text').fontFamily, 'Oswald', 'the font chosen in the review');
    assert.ok(full.every((d) => d.back && d.back.objects.length), 'both keep their back');
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#351: «خطوط الموقع» on a phone; Management adds a font and it shows with its letters', async () => {
  const { ctx, page } = await signIn({ width: 360 });
  try {
    await page.click('#lib-fonts-btn');
    await page.waitForSelector('#lib-fonts .fo-card');
    assert.match(plain(await page.textContent('#lib-fonts h2')), /خطوط الموقع \(٤١\)/);
    await page.click('#lib-fonts [data-font-add]');
    await page.setInputFiles('#fo-file', { name: 'Brand-Bold.ttf', mimeType: 'font/ttf', buffer: fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'book-fonts', 'cairo-arabic-700-normal.ttf')) });
    await page.fill('#lib-fonts [data-font-name="ar"]', 'براند');
    await page.fill('#lib-fonts [data-font-name="en"]', 'Brand Bold');
    await page.check('#lib-fonts [data-font-script="ar"]');
    await page.click('#lib-fonts button[type=submit]');
    assert.match(plain(await page.textContent('#lib-fonts [role=alert]')), /علّم الأول إن عندنا حق استخدام الخط ده/);
    await page.check('#lib-fonts [data-font-licence]');
    await page.click('#lib-fonts button[type=submit]');
    await page.waitForSelector('#lib-fonts tr[data-font]');
    assert.match(plain(await page.textContent('#lib-fonts tr[data-font]')), /Brand Bold براند/);
    assert.match(plain(await page.textContent('#lib-fonts h2')), /خطوط الموقع \(٤٢\)/);
    assert.ok((await sideways(page)) <= 1);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});

test('#352: a laser design from SVG + DXF + CDR in the review: its files, colour roles, size, checks; published', async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160mm" height="220mm" viewBox="0 0 160 220">
    <rect x="5" y="5" width="150" height="210" rx="4" fill="none" stroke="#ff0000" stroke-width="0.1"/>
    <path d="M80 60 C65 40 40 55 55 75 L80 100 L105 75 C120 55 95 40 80 60 Z" fill="#000000"/>
    <path d="M20 190 L140 190" stroke="#00aa00" stroke-width="0.3" fill="none"/>
    <text x="80" y="150" font-size="16" font-family="Montserrat" text-anchor="middle" fill="#000000">Ahmed</text></svg>`;
  const dxf = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', '0', '62', '1', '10', '0', '20', '0', '11', '160', '21', '0', '0', 'ENDSEC', '0', 'EOF'].join('\n');
  const laserZip = makeZip([{ name: 'signs/gold.svg', data: Buffer.from(svg) }, { name: 'signs/gold.dxf', data: Buffer.from(dxf) }, { name: 'signs/gold.cdr', data: Buffer.from('CDR fake') }]);
  const { ctx, page } = await signIn({ width: 360 });
  try {
    await page.click('#lib-zip-btn');
    await page.waitForSelector('#lib-up [data-up-choose]');
    await page.setInputFiles('#up-file', { name: 'laser.zip', mimeType: 'application/zip', buffer: laserZip });
    await page.waitForSelector('#lib-up .up-items [data-up-item]', { timeout: 60000 });
    assert.strictEqual(await cards(page).count(), 1, 'three files, one design');
    let card = cards(page).first();
    assert.match(plain(await card.locator('[data-up2]').textContent()), /ليزر · فيكتور/);
    assert.strictEqual(await card.locator('.up2-files li').count(), 3);
    assert.match(plain(await card.locator('.up2-files').textContent()), /CDR ?اتحفظ\. بيتبعت للورشة بس لو العميل ما غيّرش حاجة/);
    // The green line's colour isn't known: chosen by hand.
    assert.match(plain(await card.locator('.up2-roles').textContent()), /لونه مش معروف/);
    await card.locator('select[data-up2-role="stroke:#00aa00"]').selectOption('score');
    card = cards(page).first();
    assert.doesNotMatch(plain(await card.locator('.up2-roles').textContent()), /لونه مش معروف/);
    assert.match(plain(await card.locator('.up2-checks').textContent()), /عرض شعاع الليزر \(kerf\) بتظبطه الورشة/);
    // The plaque: its size asks to be agreed.
    const chip = card.locator('[data-up-prod="engrplaque"]');
    if (await chip.count()) { if ((await chip.getAttribute('aria-pressed')) !== 'true') await chip.click(); }
    else await card.locator('[data-up-add]').selectOption('engrplaque');
    // (Products other than the plaque off, so the plaque comes first.)
    for (const b of await cards(page).first().locator('[data-up-prod][aria-pressed="true"]').all()) if ((await b.getAttribute('data-up-prod')) !== 'engrplaque') await b.click();
    await page.click('#lib-up [data-up-publish]');
    card = cards(page).first();
    await card.locator('[data-up2-size="ok"]').waitFor();
    assert.match(plain(await card.locator('[data-up2]').textContent()), /الرسم ١٦٠ × ٢٢٠ مم ← مساحة المنتج/);
    await card.locator('[data-up2-size="ok"]').click();
    await page.click('#lib-up [data-up-publish]');
    await page.waitForFunction(() => !document.querySelector('#lib-up .up-items [data-up-item]'), null, { timeout: 30000 });
    assert.ok((await sideways(page)) <= 1);
    assert.deepStrictEqual(page.errors, []);
  } finally {
    await ctx.close();
  }
});
