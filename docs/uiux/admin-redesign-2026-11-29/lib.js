'use strict';
// Shared by every screen's drawing script: a seeded local dashboard, signed in, with the new shell laid over it.
//   const { session } = require('../lib');   const s = await session('copyname');
//   const v = await s.open('desk'|'m360', 'ar'|'en', { role: 'owner'|'operations'|'finance'|'catalogue', start: 'queue', shell: true|false, css, js });
//   v.page (Playwright), await v.go('review'), await v.shot('name')  -> <outDir>/name.png, await v.close();   await s.close();
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright'); const { startCopy, PW } = require('../admin-audit/lab');
const SHELL_CSS = () => fs.readFileSync(path.join(__dirname, 'shell.css'), 'utf8'); const SHELL_JS = () => fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
const PEOPLE = { owner: ['شريف', 'Sherif'], operations: ['أحمد', 'Ahmed'], finance: ['سارة', 'Sara'], catalogue: ['كريم', 'Karim'] };
async function session(name, outDir) {
  const shop = await startCopy(name || 'mod'); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  if (outDir) fs.mkdirSync(outDir, { recursive: true });
  async function open(pf, lang, opt = {}) {
    const desk = pf === 'desk'; const ar = lang !== 'en';
    const ctx = await browser.newContext({ viewport: desk ? { width: 1366, height: 800 } : { width: 360, height: 740 }, deviceScaleFactor: desk ? 1 : 2, isMobile: !desk, hasTouch: !desk, locale: ar ? 'ar-EG' : 'en-GB', serviceWorkers: 'block' });
    await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, ar ? 'ar' : 'en');
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => { errors.push(String(e).slice(0, 200)); console.log('pageerror', String(e).slice(0, 200)); });
    await page.goto(shop.base + '/admin', { waitUntil: 'load' }); await page.waitForSelector('#login:not([hidden]) #password'); await page.fill('#password', PW); await page.click('#login button[type=submit]');
    await page.waitForSelector('#tab-queue', { state: 'visible' }); await page.waitForTimeout(1200);
    const role = opt.role || 'owner';
    const go = async (tab) => { if (opt.shell === false) { if (tab !== 'today') await page.click(`.tabs [data-tab="${tab}"]`); } else await page.evaluate((t) => window.__naGo(t), tab); await page.waitForTimeout(1200); };
    if (opt.shell !== false) {
      const d = (t) => Number(String(t || '').replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[^\d]/g, '')) || 0;
      const tiles = await page.evaluate(() => [...document.querySelectorAll('#stats > *')].map((c) => (c.children[0] || c).textContent.trim()));
      await page.click('.tabs [data-tab="orders"]'); await page.waitForSelector('tr.order-row', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500);
      const ord = await page.evaluate(() => ({ chips: Object.fromEntries([...document.querySelectorAll('#of-chips [data-of-chip]')].map((c) => [c.dataset.ofChip, (c.querySelector('.of-n') || {}).textContent || ''])), rows: [...document.querySelectorAll('tr.order-row')].slice(0, 8).map((r) => ({ number: r.querySelector('td strong').textContent.trim(), name: r.children[1].querySelector('bdi').textContent.trim(), phone: (r.children[1].querySelectorAll('bdi')[1] || {}).textContent || '', total: r.children[3].textContent.trim(), pill: (r.children[4].querySelector('.pill') || {}).outerHTML || '' })) }));
      await page.click('.tabs [data-tab="queue"]'); await page.waitForTimeout(300);
      const counts = { review: d(tiles[0]), late: d(tiles[1]), toPrint: d(tiles[2]), printing: d(tiles[3]), ready: d(tiles[4]), stuck: d(tiles[5]), fresh: d(ord.chips.received), waitingCustomer: d(ord.chips.customer), last24: 4, approvals: 0, unpaidOrders: 9, noCost: 16, shippedToday: 0 };
      const money = ar ? { paid: '٨٠٠ ج.م.', unpaid: '٥٬٣١٠ ج.م.', expenses: '٢٬٧٥٠ ج.م.', net: '٣٬٣٦٠ ج.م.' } : { paid: 'EGP 800', unpaid: 'EGP 5,310', expenses: 'EGP 2,750', net: 'EGP 3,360' };
      await page.addStyleTag({ content: SHELL_CSS() + '\n' + (opt.css || '') }); await page.evaluate(SHELL_JS());
      await page.evaluate((o) => window.__na(o), { role, name: PEOPLE[role][ar ? 0 : 1], date: ar ? 'الأحد، ٢٩ نوفمبر ٢٠٢٦' : 'Sunday 29 November 2026', counts, latest: ord.rows, money, start: opt.start || 'today', ...(opt.extra || {}) });
      await page.waitForTimeout(900);
      if (opt.js) { await page.evaluate(opt.js); await page.waitForTimeout(400); }
    } else if (opt.start && opt.start !== 'today') await go(opt.start);
    const shot = async (file, o = {}) => {
      await page.mouse.move(2, 2).catch(() => {});
      const vp = page.viewportSize();
      if (o.tall) { const h = await page.evaluate(() => document.documentElement.scrollHeight); await page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), o.max || 2600) }); await page.waitForTimeout(250); }
      await page.screenshot({ path: path.join(outDir || __dirname, file + '.png') });
      if (o.tall) { await page.setViewportSize(vp); await page.waitForTimeout(150); }
      const m = await page.evaluate(() => ({ sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
      console.log(file, 'sideways', m.sideways, errors.length ? 'ERRORS ' + errors.length : '');
    };
    return { page, ar, desk, go, shot, errors, close: () => ctx.close() };
  }
  return { open, base: shop.base, close: async () => { await browser.close(); await shop.close(); } };
}
module.exports = { session, PEOPLE };
