// Mock-ups for the owner (29 Nov, evening): item 1 (a complaint's actions) and item 3 (Today's quiet cards), on live ded1e7b.
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright');
const REPO = process.env.UXLAB_REPO; const { createApp } = require(path.join(REPO, 'src/app'));
const more = require('../adminnew/money/seed-more');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const CSS = fs.readFileSync(path.join(__dirname, 'mock.css'), 'utf8'); const MOCK = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
const OPEN = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave', 'accountSignup', 'problems', 'problemPhotos'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));
(async () => {
  const dir = path.join(__dirname, 'data'); fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, '..', 'admin-audit', 'data', 'seed'), dir, { recursive: true });
  const db = JSON.parse(fs.readFileSync(path.join(dir, 'db.json'), 'utf8'));
  const recent = db.orders.find((o) => o.number === 'POD-1004'); recent.shipment.deliveredAt = new Date(Date.now() - 2 * 864e5).toISOString(); recent.shipment.shippedAt = new Date(Date.now() - 4 * 864e5).toISOString();
  fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify(db));
  const app = createApp({ dataDir: dir, adminPassword: 'pw-local-only', limits: OPEN, cleanupEvery: 0, previewStart: false, libraryOnce: ['pause-no-artwork', 'unpause-artwork-enough', 'freeze-text-rule'] });
  const server = await new Promise((res) => { const s = app.listen(0, '127.0.0.1', () => res(s)); }); const base = `http://127.0.0.1:${server.address().port}`;
  await more(base, { ar: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  // A customer's report with a photo, sent through the order page.
  { const c = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: 'ar-EG', serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) {} });
    const p = await c.newPage(); await p.goto(`${base}/order?id=${encodeURIComponent(recent.id)}&k=${encodeURIComponent(recent.linkKey)}`, { waitUntil: 'load' }); await p.waitForTimeout(2200);
    await p.locator('#help [data-help-new]').first().click(); await p.waitForTimeout(800);
    await p.locator('input[name="help-item"]').first().check({ force: true }); await p.waitForTimeout(300); await p.locator('input[name="help-kind"]').nth(1).check({ force: true }); await p.waitForTimeout(300);
    const sharp = require(path.join(REPO, 'node_modules/sharp')); const f = path.join(dir, 'crack.jpg'); fs.writeFileSync(f, await sharp({ create: { width: 800, height: 600, channels: 3, background: '#d8d2c8' } }).jpeg().toBuffer());
    await p.locator('.help-sheet input[type=file]').first().setInputFiles(f); await p.waitForTimeout(700); await p.fill('#help-note', 'المج وصل فيه شرخ جنب الإيد'); await p.locator('#help-send').click(); await p.waitForTimeout(2000); await c.close(); }
  async function admin(user, pf, lang) {
    const desk = pf === 'desk';
    const ctx = await browser.newContext({ viewport: desk ? { width: 1366, height: 800 } : { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: !desk, hasTouch: !desk, locale: lang === 'ar' ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 160)));
    await page.goto(base + '/admin'); await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#username', user); await page.fill('#password', 'local-only-pass-1'); await page.click('#login button[type=submit]'); await page.waitForSelector('#dash:not([hidden])'); await page.waitForTimeout(1800);
    const inject = async (scene) => { await page.addStyleTag({ content: CSS }); await page.evaluate(([src, data]) => { window.__MOCK = data; (0, eval)(src); }, [MOCK, { scene, lang }]); await page.waitForTimeout(500); };
    const shot = async (n, full) => { await page.mouse.move(2, 2).catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, n + '.png'), fullPage: Boolean(full) }); console.log('shot', n, 'sideways', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)); };
    return { page, inject, shot, close: () => ctx.close() };
  }
  for (const [pf, lang] of [['desk', 'ar'], ['m360', 'ar'], ['desk', 'en']]) {
    // Item 1: the complaint
    const openPrb = async (v) => { await v.page.evaluate(() => document.querySelector('[data-tab="problems"]').click()); await v.page.waitForTimeout(1500); await v.page.locator('#tab-problems button').filter({ hasText: /1004|١٠٠٤/ }).first().click(); await v.page.waitForTimeout(1500); };
    for (const scene of ['prb-before', 'prb-after', 'prb-ask']) {
      if (lang === 'en' && scene === 'prb-before') continue;
      const v = await admin('sherif', pf, lang); await openPrb(v);
      if (scene !== 'prb-before') await v.inject(scene);
      if (pf === 'm360' && scene !== 'prb-ask') await v.page.evaluate(() => { const b = document.querySelector('#prb-panel') || document.querySelector('#tab-problems .prb-detail'); const s = b && [...b.querySelectorAll('*'), b].find((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (s) s.scrollTop = 240; });
      await v.shot(`1-${scene}.${pf}.${lang}`); await v.close();
    }
    // Item 3: Today
    for (const scene of ['today-before', 'today-after']) {
      if (lang === 'en' && scene === 'today-before') continue;
      const v = await admin('sherif', pf, lang); if (scene === 'today-after') await v.inject(scene); await v.shot(`3-${scene}.${pf}.${lang}`, pf === 'm360'); await v.close();
    }
  }
  for (const scene of ['today-before', 'today-after']) { const v = await admin('ahmed', 'm360', 'ar'); if (scene === 'today-after') await v.inject(scene); await v.shot(`3-${scene}.m360.ar.operations`, true); await v.close(); }
  await browser.close(); server.closeAllConnections && server.closeAllConnections(); await new Promise((r) => server.close(r)); fs.rmSync(dir, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
