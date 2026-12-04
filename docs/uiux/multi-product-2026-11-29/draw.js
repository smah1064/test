// Mock-up: one design on several products (owner's request, 29 Nov). Drawn over the real pages of a copy of the
// live branch: the editor and the cart. Product pictures are the shop's own renders of the same design.
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright'); const { startShop } = require('../tools/shop');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const NAME = encodeURIComponent('ليلى');
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean); const want = (k) => !ONLY.length || ONLY.includes(k);
const IMG = Object.fromEntries(fs.readdirSync(path.join(__dirname, 'sq')).map((f) => [f.replace('.webp', ''), 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, 'sq', f)).toString('base64')]));
const CSS = fs.readFileSync(path.join(__dirname, 'mock.css'), 'utf8');
const MOCK = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
(async () => {
  const shop = await startShop({ prepay: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const products = await (await fetch(shop.base + '/api/products')).json();
  const P = Object.fromEntries((Array.isArray(products) ? products : products.products).map((p) => [p.id, { id: p.id, name: p.name, category: p.category, price: p.price ?? p.basePrice ?? ((p.sizes || [])[0] || {}).price, colors: (p.colors || []).map((c) => ({ id: c.id, hex: c.hex, name: c.name })), sizes: (p.sizes || []).map((z) => ({ id: z.id, label: z.label })) }]));
  const PF = { m360: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, desk: { viewport: { width: 1366, height: 800 } } };
  const ctxFor = async (pf, lang, init = '') => { const c = await browser.newContext({ ...PF[pf], locale: lang === 'ar' ? 'ar-EG' : 'en-GB', serviceWorkers: 'block', deviceScaleFactor: 2 }); await c.addInitScript(([l, cart]) => { try { localStorage.setItem('pod-lang', l); if (cart) localStorage.setItem('pod-cart-v2', cart); } catch (e) {} }, [lang, init]); return c; };
  const inject = async (page, scene, extra = {}) => {
    await page.addStyleTag({ content: CSS });
    await page.evaluate(([src, data]) => { window.__MOCK = data; (0, eval)(src); }, [MOCK, { scene, IMG, P, ...extra }]);
    await page.waitForTimeout(700);
    await page.evaluate(async () => { await Promise.all([...document.querySelectorAll('.mm img')].map((i) => i.decode().catch(() => {}))); });
  };
  const shot = async (page, name, full = false) => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, name + '.png'), fullPage: full }); console.log('shot', name); };
  const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  // A real cart: the kids' T-shirt the customer made (and, for the "after" cart, the three products added from the sheet).
  async function realCart(items) {
    const c = await ctxFor('desk', 'ar'); const p = await c.newPage(); p.on('dialog', (d) => d.accept());
    for (const [id, size] of items) {
      await p.goto(`${shop.base}/editor?library=ce-bday-ya-sara&product=${id}&color=white&name=${NAME}`, { waitUntil: 'load' });
      await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2500);
      if (size) await p.locator('#sizes button', { hasText: size }).first().click().catch((e) => console.log('size', e.message.slice(0, 60)));
      await p.waitForTimeout(300); await p.click('#add-to-cart');
      await p.waitForURL(/\/cart/, { timeout: 60000 }).catch(async () => { console.log('no cart for', id); await p.screenshot({ path: path.join(out, '_stuck-' + id + '.png') }); });
      await p.waitForTimeout(1500);
    }
    const cart = await p.evaluate(() => localStorage.getItem('pod-cart-v2')); await c.close(); return cart;
  }
  const lab = async (pf, lang, url, init) => { const c = await ctxFor(pf, lang, init); const p = await c.newPage(); p.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 140))); await p.goto(shop.base + url, { waitUntil: 'load' }); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(3200); return { c, p }; };
  const EDIT = `/editor?library=ce-bday-ya-sara&product=kidstee&color=white&name=${NAME}`;
  for (const pf of ['m360', 'desk']) {
    for (const lang of (pf === 'desk' ? ['ar', 'en'] : ['ar'])) {
      const tag = `${pf}.${lang}`;
      if (want('editor')) { const { c, p } = await lab(pf, lang, EDIT); if (lang === 'ar') await shot(p, `editor-before.${tag}`); await inject(p, 'entry', { lang }); await shot(p, `1-editor-entry.${tag}`); await c.close(); }
      if (want('pick')) { const { c, p } = await lab(pf, lang, EDIT); await inject(p, 'pick', { lang }); await shot(p, `2-pick.${tag}`); console.log('sideways', await sideways(p)); if (pf === 'm360') { await p.evaluate(() => { const b = document.querySelector('.mm-body'); b.scrollTop = b.scrollHeight; }); await shot(p, `2-pick-more.${tag}`); } await c.close(); }
      if (want('review')) { const { c, p } = await lab(pf, lang, EDIT); await inject(p, 'review', { lang }); await shot(p, `3-review.${tag}`); if (pf === 'm360') { await p.evaluate(() => { const b = document.querySelector('.mm-body'); b.scrollTop = b.scrollHeight; }); await shot(p, `3-review-end.${tag}`); } await c.close(); }
    }
  }
  if (want('cart')) {
    const one = await realCart([['kidstee', '٦']]);
    for (const pf of ['m360', 'desk']) {
      const { c, p } = await lab(pf, 'ar', '/cart', one); await shot(p, `cart-before.${pf}.ar`);
      const more = p.locator('.actions [aria-haspopup], .actions [aria-expanded]').first();
      if (pf === 'm360' && await more.count()) { await more.click(); await p.waitForTimeout(500); await shot(p, `cart-before-menu.${pf}.ar`); await p.keyboard.press('Escape'); }
      await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2500);
      await inject(p, 'suggest', { lang: 'ar' }); await p.evaluate((m) => { const g = document.querySelector('.mm-suggest'); scrollTo(0, g.getBoundingClientRect().top + scrollY - (m ? 330 : 360)); }, pf === 'm360'); await shot(p, `5-cart-suggest.${pf}.ar`); console.log('sideways', await sideways(p)); await c.close();
    }
    const four = await realCart([['kidstee', '٦'], ['tote'], ['cushion'], ['mug'], ['tshirt', 'M']]);
    for (const pf of ['m360', 'desk']) { const { c, p } = await lab(pf, 'ar', '/cart', four); await inject(p, 'cart', { lang: 'ar' }); await p.evaluate(() => { const g = document.querySelector('.mm-group'); scrollTo(0, g.getBoundingClientRect().top + scrollY - 130); }); await shot(p, `4-cart-after.${pf}.ar`); await c.close(); }
  }
  await browser.close(); await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
