// Draws the dashboard today and with the new shell (mock-up), on a seeded local copy. node draw.js [set]
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright'); const { startCopy, PW } = require('../admin-audit/lab');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const CSS = fs.readFileSync(path.join(__dirname, 'shell.css'), 'utf8'); const JS = fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
const only = process.argv[2] || '';
const PEOPLE = { owner: ['شريف', 'Sherif'], operations: ['أحمد', 'Ahmed'], finance: ['سارة', 'Sara'], catalogue: ['كريم', 'Karim'] };
(async () => {
  const shop = await startCopy('new'); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  async function open(pf, lang) {
    const desk = pf === 'desk'; const ar = lang === 'ar';
    const ctx = await browser.newContext({ viewport: desk ? { width: 1366, height: 800 } : { width: 360, height: 740 }, deviceScaleFactor: desk ? 1 : 2, isMobile: !desk, hasTouch: !desk, locale: ar ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
    const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
    await page.goto(shop.base + '/admin', { waitUntil: 'load' }); await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#password', PW); await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-queue', { state: 'visible' }); await page.waitForTimeout(1200);
    return { ctx, page, desk, ar };
  }
  // the seeded numbers, read from the real pages
  async function facts(page, ar) {
    const d = (s) => Number(String(s).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^\d]/g, '')) || 0;
    const stats = await page.evaluate(() => [...document.querySelectorAll('#stats > *')].map((c) => c.textContent.trim()));
    await page.click('.tabs [data-tab="orders"]'); await page.waitForSelector('tr.order-row'); await page.waitForTimeout(700);
    const o = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#of-chips button')].map((c) => c.textContent.trim()), rows: [...document.querySelectorAll('tr.order-row')].map((r) => ({ number: r.querySelector('td strong').textContent.trim(), name: r.children[1].querySelector('bdi').textContent.trim(), phone: r.children[1].querySelectorAll('bdi')[1] ? r.children[1].querySelectorAll('bdi')[1].textContent.trim() : '', total: r.children[3].textContent.trim(), pill: r.children[4].querySelector('.pill').outerHTML, imgs: [...r.querySelectorAll('.mini-items img')].map((i) => i.getAttribute('src')), eta: (r.children[0].querySelectorAll('.muted')[1] || {}).textContent || '' })) }));
    await page.click('.tabs [data-tab="queue"]'); await page.waitForTimeout(300);
    const c = { review: d(stats[0]), late: d(o.chips[8]), toPrint: d(stats[2]), ready: d(o.chips[5]), fresh: d(o.chips[3]), printing: d(o.chips[4]), waitingCustomer: d(o.chips[2]), last24: 4, approvals: 0, unpaidOrders: 9, noCost: 16, stuck: 1, shippedToday: 0 };
    const money = ar ? { paid: '٨٠٠ ج.م.', unpaid: '٥٬٣١٠ ج.م.', expenses: '٢٬٧٥٠ ج.م.', net: '٣٬٣٦٠ ج.م.' } : { paid: 'EGP 800', unpaid: 'EGP 5,310', expenses: 'EGP 2,750', net: 'EGP 3,360' };
    return { counts: c, latest: o.rows, money };
  }
  const date = (ar) => (ar ? 'الأحد، ٢٩ نوفمبر ٢٠٢٦' : 'Sunday 29 November 2026');
  async function shell(page, ar, f, role, extra) { await page.addStyleTag({ content: CSS }); await page.evaluate(JS); await page.evaluate((o) => window.__na(o), { role, name: PEOPLE[role][ar ? 0 : 1], date: date(ar), ...f, ...(extra || {}) }); await page.waitForTimeout(500); }
  const shot = async (page, name, full) => { await page.mouse.move(2, 2).catch(() => {}); if (full) { const vp = page.viewportSize(); const h = await page.evaluate(() => document.documentElement.scrollHeight); await page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), 2600) }); await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, name + '.tall.png') }); await page.setViewportSize(vp); await page.waitForTimeout(200); } await page.screenshot({ path: path.join(out, name + '.png'), fullPage: false }); const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); console.log(name, 'sideways', sw); };

  const JOBS = {
    async before() {
      for (const [pf, lang] of [['desk', 'ar'], ['m360', 'ar']]) { const { ctx, page } = await open(pf, lang); await shot(page, `before-queue.${pf}.${lang}`); await page.click('.tabs [data-tab="orders"]'); await page.waitForSelector('tr.order-row'); await page.waitForTimeout(600); await shot(page, `before-orders.${pf}.${lang}`); await page.locator('.ship-toggle').nth(8).click(); await page.waitForTimeout(600); await page.locator('.ship-box').scrollIntoViewIfNeeded(); await shot(page, `before-order-open.${pf}.${lang}`); await ctx.close(); }
    },
    async today() {
      for (const [pf, lang] of [['desk', 'ar'], ['m360', 'ar'], ['desk', 'en']]) { const { ctx, page, ar } = await open(pf, lang); const f = await facts(page, ar); await shell(page, ar, f, 'owner'); await shot(page, `today-owner.${pf}.${lang}`, pf !== 'desk'); if (pf === 'm360') { await page.evaluate(() => window.__naSheet()); await page.waitForTimeout(300); await shot(page, `more-sheet.${pf}.${lang}`); } await ctx.close(); }
    },
    async roles() {
      const { ctx, page, ar } = await open('desk', 'ar'); const f = await facts(page, ar);
      for (const role of ['operations', 'finance', 'catalogue']) { await shell(page, ar, f, role); await shot(page, `today-${role}.desk.ar`); }
      await ctx.close();
      const ph = await open('m360', 'ar'); const f2 = await facts(ph.page, true);
      for (const role of ['operations', 'finance', 'catalogue']) { await shell(ph.page, true, f2, role); await shot(ph.page, `today-${role}.m360.ar`); }
      await ph.ctx.close();
    },
    async orders() {
      for (const [pf, lang] of [['desk', 'ar'], ['m360', 'ar']]) {
        const { ctx, page, ar } = await open(pf, lang); const f = await facts(page, ar); await shell(page, ar, f, 'owner', { start: 'orders' }); await page.waitForTimeout(600);
        await page.evaluate(() => document.querySelectorAll('.ship-toggle').forEach((b) => { b.textContent = document.documentElement.lang === 'en' ? 'Open the order' : 'افتح الطلب'; }));
        await shot(page, `orders.${pf}.${lang}`);
        const d = f.latest.find((r) => r.number === 'POD-1007') || f.latest[0];
        await page.evaluate((x) => window.__naOrder(x), { ...d, eta: ar ? 'الاثنين، ٣٠ نوفمبر' : 'Monday 30 November' }); await page.waitForTimeout(500);
        await shot(page, `order-one-place.${pf}.${lang}`);
        if (pf === 'm360') { const h = await page.evaluate(() => document.querySelector('.na-order').scrollHeight); await page.setViewportSize({ width: 360, height: Math.min(h + 10, 2400) }); await page.waitForTimeout(300); await shot(page, `order-one-place-full.${pf}.${lang}`); }
        await ctx.close();
      }
    },
    async search() {
      const { ctx, page, ar } = await open('desk', 'ar'); const f = await facts(page, ar);
      await shell(page, ar, f, 'owner', { search: '0103', results: f.latest.filter((r) => /0103|1033/.test(r.phone)).slice(0, 2) }); await shot(page, 'search.desk.ar'); await ctx.close();
    },
    async tabs() {
      const { ctx, page, ar } = await open('desk', 'ar'); const f = await facts(page, ar); await shell(page, ar, f, 'owner');
      for (const t of ['queue', 'review', 'accounts', 'products', 'coupons']) { await page.evaluate((x) => window.__naGo(x), t); await page.waitForTimeout(1300); await shot(page, `tab-${t}.desk.ar`); }
      await ctx.close();
      const ph = await open('m360', 'ar'); const f2 = await facts(ph.page, true); await shell(ph.page, true, f2, 'owner');
      for (const t of ['queue', 'review']) { await ph.page.evaluate((x) => window.__naGo(x), t); await ph.page.waitForTimeout(1300); await shot(ph.page, `tab-${t}.m360.ar`); }
      await ph.ctx.close();
    },
  };
  for (const k of Object.keys(JOBS)) if (!only || only.split(',').includes(k)) await JOBS[k]();
  await browser.close(); await shop.close();
})().catch((e) => { console.error(e); process.exit(1); });
