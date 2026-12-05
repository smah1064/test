'use strict';
/*
 * Draws pages of a local copy of the shop and saves pictures, as they are today or with a design proposal ("mod")
 * laid over them.
 *
 *   node render.js --out <dir> [--mod <dir>] [--scenes a,b|all] [--profiles m360,desk] [--langs ar,en]
 *                  [--dpr 1] [--prepay] [--list]
 *
 * --mod <dir>   a folder with revamp.css (added at the end of the shop's styles.css) and/or revamp.js (run in every
 *               page once its HTML is parsed; it may rearrange or add elements; keep it safe to run on any page).
 * --prepay      the shop as it will talk about paying at launch (prepayment only, guarantee page on).
 * Output per scene / profile / language:
 *   <scene>.<profile>.<lang>.full.png     the whole page (cut at the scene's maximum height)
 *   <scene>.<profile>.<lang>.sheetN.png   phones: the page in two-screen slices side by side (easy to look at)
 *   <scene>.<profile>.<lang>.pN.png       computers: the page in slices, one file each
 *   report.json                           numbers per picture (sideways scroll, height, small buttons, errors)
 *
 * ALWAYS run it through the lock so only one browser is open at a time:
 *   flock <uxlab>/browser.lock node render.js ...
 */
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');
const { startShop, REPO } = require('./shop');
const sharp = require(path.join(REPO, 'node_modules/sharp'));

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) continue;
  const next = process.argv[i + 1];
  if (next === undefined || next.startsWith('--')) args[a.slice(2)] = true;
  else { args[a.slice(2)] = next; i++; }
}

const PROFILES = {
  m360: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } },
  px7: { ...devices['Pixel 7'] },
  desk: { viewport: { width: 1366, height: 800 } },
};

const customer = (lang) => ({
  name: lang === 'ar' ? 'منى علي' : 'Mona Ali', phone: '01012345678',
  city: lang === 'ar' ? 'مدينة نصر' : 'Nasr City', address: lang === 'ar' ? '١٢ شارع عباس العقاد' : '12 Abbas El Akkad St',
});

/** Put two ready designs in the cart the way a customer does (design page, "Add to cart"). */
async function fillCart(page, base, n = 2) {
  const picks = [['xm-trees-plaid-bows', 'mug', 'white'], ['xm-trees-big-bows', 'tote', '']].slice(0, n);
  for (const [id, product, color] of picks) {
    await page.goto(`${base}/design?id=${id}&product=${product}${color ? `&color=${color}` : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => { const i = document.getElementById('dp-img'); const s = document.getElementById('dp-spin'); return i && i.src.startsWith('blob:') && s && s.hidden; }, null, { timeout: 60000 });
    await page.click('#dp-add');
    // (a size may be asked for first)
    await Promise.race([page.waitForURL(/\/cart/, { timeout: 60000 }), page.waitForSelector('#size-ask:not([hidden]) #size-ask-chips button', { timeout: 60000 }).then(async (b) => { await b.click(); await page.waitForURL(/\/cart/, { timeout: 60000 }); })]);
    await page.waitForSelector('[data-proof-for] .proof-short', { timeout: 60000 });
  }
}
async function fillDetails(page, lang) {
  const c = customer(lang);
  await page.fill('#name', c.name);
  await page.fill('#phone', c.phone);
  await page.selectOption('#governorate', 'cairo');
  await page.fill('#city', c.city);
  await page.fill('#address', c.address);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
}
const editorReady = (page) => page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 45000 });

/**
 * The scenes. url: where to go; act: what a customer does there before the picture; max: the tallest picture (CSS px);
 * slow: pictures drawn one after another as they scroll into view (wait longer); fold: only the first screen.
 */
const SCENES = {
  home: { about: 'Home page, whole page', url: '/', max: 7400 },
  'home-search': { about: 'Header search open with a word typed', url: '/', fold: true, act: async (page, { lang }) => {
    await page.click('[data-site-search]');
    await page.waitForSelector('#site-search:not([hidden]) input', { timeout: 10000 });
    await page.fill('#site-search input', lang === 'ar' ? 'مج' : 'mug');
    await page.waitForTimeout(900);
  } },
  'home-allproducts': { about: 'Home page: "All products" list after choosing a category', url: '/#products', max: 3000, act: async (page) => {
    await page.waitForSelector('#cats .chip', { timeout: 15000 });
    const chips = await page.$$('#cats .chip');
    if (chips[1]) await chips[1].click();
    await page.waitForTimeout(600);
    await page.evaluate(() => { const e = document.getElementById('products'); if (e) scrollTo(0, e.getBoundingClientRect().top + scrollY - 120); });
  }, keepScroll: true },
  'product-mug': { about: 'Product page (mug): photo, price, the two ways to start, ready designs', url: '/product?id=mug', max: 3700, slow: true },
  'product-tshirt': { about: 'Product page (T-shirt): colours, sizes, size guide', url: '/product?id=tshirt', max: 2300, slow: true },
  'product-calligraphy': { about: 'Product page (wooden calligraphy board, a workshop product)', url: '/product?id=calligraphy', max: 2600, slow: true },
  designs: { about: 'Ready designs page', url: '/designs', max: 3000 },
  design: { about: 'One ready design: choose product, colour, size, add to cart', url: '/design?id=xm-trees-plaid-bows&product=mug&color=white', max: 3000, act: async (page) => {
    await page.waitForFunction(() => { const i = document.getElementById('dp-img'); const s = document.getElementById('dp-spin'); return i && i.src.startsWith('blob:') && s && s.hidden; }, null, { timeout: 60000 });
  } },
  editor: { about: 'Design editor, just opened on a T-shirt', url: '/editor?product=tshirt', fold: true, act: editorReady },
  'editor-text': { about: 'Design editor with a line of text added and selected', url: '/editor?product=tshirt', fold: true, act: async (page) => {
    await editorReady(page);
    await page.click('.tool[data-flyout="text"]');
    await page.waitForTimeout(700);
    await page.waitForTimeout(1500); // (on phones the tool adds a line of text at once and opens its sheet)
    const added = await page.evaluate(() => window.__editor.canvas.getObjects().length);
    if (!added) { const preset = await page.$('#text-presets button, #text-presets .text-preset'); if (preset) await preset.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(1500); }
  } },
  'editor-templates': { about: 'Design editor: ready templates panel open', url: '/editor?product=tshirt', fold: true, act: async (page) => {
    await editorReady(page);
    await page.click('.tool[data-flyout="templates"]');
    await page.waitForTimeout(2500);
  } },
  'editor-product': { about: 'Design editor: product / colour / size sheet', url: '/editor?product=tshirt', fold: true, act: async (page) => {
    await editorReady(page);
    const mobile = await page.evaluate(() => innerWidth <= 820);
    if (mobile) { await page.click('#ed-prod'); await page.waitForTimeout(1200); }
  } },
  'editor-ready': { about: 'Design editor opened from a ready design (mug)', url: '/editor?library=xm-trees-plaid-bows&product=mug&color=white', fold: true, act: async (page) => { await editorReady(page); await page.waitForTimeout(2500); } },
  'cart-empty': { about: 'Cart with nothing in it', url: '/cart', max: 1500 },
  cart: { about: 'Cart with two ready designs, checkout form not yet filled', max: 5200, act: async (page, { base }) => { await fillCart(page, base); await page.waitForTimeout(3800); } },
  checkout: { about: 'Cart + checkout with the customer\'s details filled, ready to place the order', max: 5200, act: async (page, { base, lang }) => {
    await fillCart(page, base);
    await fillDetails(page, lang);
    await page.waitForTimeout(3800);
  } },
  order: { about: 'The page a customer sees right after placing an order', max: 4200, act: async (page, { base, lang }) => {
    await fillCart(page, base, 1);
    await fillDetails(page, lang);
    await page.click('#place-order');
    await page.waitForURL(/\/order\?/, { timeout: 60000 });
    await page.waitForSelector('.placed', { timeout: 30000 });
    await page.waitForTimeout(1200);
  } },
  account: { about: 'Sign in / create account', url: '/account', max: 2000 },
  photos: { about: 'Photo prints', url: '/photos', max: 2600 },
  book: { about: 'Kids\' books', url: '/book', max: 3200 },
  guarantee: { about: 'Guarantee page (only exists with --prepay)', url: '/guarantee', max: 3200 },
  privacy: { about: 'Privacy page', url: '/privacy', max: 2400 },
  rights: { about: 'Rights holders page', url: '/rights', max: 2400 },
  notfound: { about: 'Page not found', url: '/no-such-page', max: 1200 },
};

if (args.list) {
  for (const [k, v] of Object.entries(SCENES)) console.log(k.padEnd(22), v.about);
  process.exit(0);
}

const out = path.resolve(args.out || '.');
fs.mkdirSync(out, { recursive: true });
const want = !args.scenes || args.scenes === 'all' ? Object.keys(SCENES) : String(args.scenes).split(',');
const profiles = String(args.profiles || 'm360').split(',');
const langs = String(args.langs || 'ar').split(',');
const dpr = Number(args.dpr) || 1;
const mod = args.mod ? path.resolve(args.mod) : null;
const modCss = mod && fs.existsSync(path.join(mod, 'revamp.css')) ? fs.readFileSync(path.join(mod, 'revamp.css'), 'utf8') : '';
const modJs = mod && fs.existsSync(path.join(mod, 'revamp.js')) ? fs.readFileSync(path.join(mod, 'revamp.js'), 'utf8') : '';

async function settle(page, limit, slow) {
  const vh = page.viewportSize().height;
  let h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(h, limit); y += Math.round(vh * 0.75)) {
    await page.evaluate((v) => scrollTo(0, v), y);
    await page.waitForTimeout(slow ? 1100 : 260);
    h = await page.evaluate(() => document.documentElement.scrollHeight);
  }
  await page.evaluate(() => scrollTo(0, 0));
  // Pictures further down the page are loaded lazily and some are drawn by the shop on first request: ask for
  // them all now and give them time, so no card is photographed empty.
  await page.evaluate(() => { for (const i of document.images) if (i.loading === 'lazy') i.loading = 'eager'; });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 20000 }).catch(() => {});
  // Ready-design pictures are drawn in the browser one at a time once they have been on screen: wait for the
  // ones inside the part we photograph.
  await page.waitForFunction((lim) => ![...document.querySelectorAll('img[data-design]:not([src])')].some((i) => { const r = i.getBoundingClientRect(); return r.width > 0 && r.top + scrollY < lim; }), limit, { timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
  // The shop's photos are marked "decode when convenient"; a photograph taken before that leaves the photo blank.
  // Decode them all now, and make any later repaint wait for its pictures.
  await page.evaluate(async () => { for (const i of document.images) i.decoding = 'sync'; await Promise.all([...document.images].filter((i) => i.currentSrc).map((i) => i.decode().catch(() => {}))); }).catch(() => {});
  await page.waitForTimeout(450);
}

// A long page is photographed in bands of two screens and joined: one very tall picture at double sharpness can
// come out with a photo missing (the judge found a blank product card that way), bands do not.
async function shootTall(page, file, y0, width, height) {
  const BAND = 1480; const parts = [];
  for (let y = 0; y < height; y += BAND) parts.push({ top: y, buf: await page.screenshot({ fullPage: true, clip: { x: 0, y: y0 + y, width, height: Math.min(BAND, height - y) } }) });
  if (parts.length === 1) { fs.writeFileSync(file, parts[0].buf); return; }
  const k = (await sharp(parts[0].buf).metadata()).width / width;
  await sharp({ create: { width: Math.round(width * k), height: Math.round(height * k), channels: 4, background: '#ffffff' } })
    .composite(parts.map((p) => ({ input: p.buf, left: 0, top: Math.round(p.top * k) }))).png().toFile(file);
}

const measure = () => {
  const de = document.documentElement;
  const seen = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < de.scrollHeight; };
  const small = [...document.querySelectorAll('a,button,input:not([type=hidden]),select,textarea,[role=button],summary')].filter(seen).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; });
  const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 2 || r.left < -2) && getComputedStyle(e).position !== 'fixed'; });
  return {
    sidewaysScroll: Math.max(0, de.scrollWidth - innerWidth), pageHeight: de.scrollHeight, screens: +(de.scrollHeight / innerHeight).toFixed(1),
    smallTargetsByBox: small.length, smallExamples: small.slice(0, 8).map((e) => `${(e.id && '#' + e.id) || (typeof e.className === 'string' && e.className && '.' + e.className.split(' ')[0]) || e.tagName} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
    outsideScreen: de.scrollWidth > innerWidth + 1 ? wide.slice(0, 5).map((e) => (e.id && '#' + e.id) || e.className || e.tagName) : [],
  };
};

async function slices(file, stem, isPhone) {
  const meta = await sharp(file).metadata();
  const H = Math.round((isPhone ? 1480 : 1400) * dpr);
  const n = Math.ceil(meta.height / H);
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(await sharp(file).extract({ left: 0, top: i * H, width: meta.width, height: Math.min(H, meta.height - i * H) }).toBuffer());
  const made = [];
  if (!isPhone) {
    for (let i = 0; i < n; i++) { const f = `${stem}.p${i + 1}.png`; await sharp(parts[i]).resize({ width: 1366 }).png().toFile(f); made.push(path.basename(f)); }
    return made;
  }
  const per = 5; const gap = 14;
  for (let s = 0; s * per < n; s++) {
    const group = parts.slice(s * per, s * per + per);
    const f = `${stem}.sheet${s + 1}.png`;
    let img = sharp({ create: { width: group.length * (meta.width + gap) - gap, height: H, channels: 3, background: '#8a8f98' } })
      .composite(group.map((input, i) => ({ input, left: i * (meta.width + gap), top: 0 })));
    if (dpr !== 1) img = sharp(await img.png().toBuffer()).resize({ width: Math.round((group.length * (meta.width + gap) - gap) / dpr) });
    await img.png().toFile(f);
    made.push(path.basename(f));
  }
  return made;
}

(async () => {
  const shop = await startShop({ prepay: Boolean(args.prepay) });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const reportFile = path.join(out, 'report.json');
  const report = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf8')) : {};
  for (const name of want) {
    const sc = SCENES[name];
    if (!sc) { console.log(`unknown scene: ${name}`); continue; }
    for (const pf of profiles) for (const lang of langs) {
      const key = `${name}.${pf}.${lang}`;
      const { defaultBrowserType, ...device } = PROFILES[pf];
      const ctx = await browser.newContext({ ...device, deviceScaleFactor: dpr, serviceWorkers: 'block', bypassCSP: true, locale: lang === 'ar' ? 'ar-EG' : 'en-GB' });
      await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
      if (modCss) {
        await ctx.route('**/css/styles.css*', async (route) => {
          const res = await route.fetch();
          await route.fulfill({ response: res, body: `${await res.text()}\n/* ===== design proposal ===== */\n${modCss}` });
        });
      }
      if (modJs) await ctx.addInitScript(`(() => { const run = () => { try { ${modJs}\n } catch (e) { console.error('revamp.js: ' + (e && e.stack || e)); } }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run(); })();`);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
      page.on('console', (m) => { if (m.type() === 'error' && /revamp\.js/.test(m.text())) errors.push(m.text().slice(0, 400)); });
      page.on('dialog', (d) => d.accept().catch(() => {}));
      const t0 = Date.now();
      try {
        if (sc.url) await page.goto(shop.base + sc.url, { waitUntil: 'load', timeout: 60000 });
        await page.waitForTimeout(sc.url ? 900 : 0);
        if (sc.act) await sc.act(page, { base: shop.base, lang, pf });
        const max = sc.fold ? page.viewportSize().height : sc.max || 4000;
        const at = sc.keepScroll ? await page.evaluate(() => scrollY) : 0;
        if (!sc.fold && !sc.keepScroll) await settle(page, max, sc.slow);
        const m = await page.evaluate(measure);
        const stem = path.join(out, key);
        const full = `${stem}.full.png`;
        if (sc.fold) await page.screenshot({ path: full });
        else await shootTall(page, full, at, page.viewportSize().width, Math.max(200, Math.min(max, m.pageHeight - at)));
        const files = sc.fold ? [path.basename(full)] : await slices(full, stem, pf !== 'desk');
        report[key] = { about: sc.about, ...m, errors, look: files, shownHeight: sc.fold ? page.viewportSize().height : Math.min(max, m.pageHeight - at) };
        console.log(`${key}  ok  ${((Date.now() - t0) / 1000).toFixed(1)}s  height ${m.pageHeight}px (${m.screens} screens)  sideways ${m.sidewaysScroll}  small ${m.smallTargetsByBox}${errors.length ? '  ERRORS ' + JSON.stringify(errors) : ''}  -> ${files.join(', ')}`);
      } catch (e) {
        report[key] = { about: sc.about, failed: String(e).slice(0, 400), errors };
        console.log(`${key}  FAILED  ${String(e).slice(0, 300)}`);
        await page.screenshot({ path: path.join(out, `${key}.failed.png`) }).catch(() => {});
      }
      await ctx.close();
    }
  }
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 1));
  await browser.close();
  await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
