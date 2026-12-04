// Mock-up (proposal, 30 Nov): "photograph a purchase bill and the form fills itself", drawn over the real bill page of live 1262e0a.
const path = require('path'); const fs = require('fs'); const { chromium } = require('playwright');
const { startAt } = require('../admin-audit/lab'); const more = require('../adminnew/money/seed-more');
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const IMG = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'sample-bill.jpg')).toString('base64');
const CSS = fs.readFileSync(path.join(__dirname, 'mock.css'), 'utf8'); const MOCK = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
(async () => {
  const dir = path.join(__dirname, 'data'); fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, '..', 'admin-audit', 'data', 'seed'), dir, { recursive: true });
  const shop = await startAt(dir); await more(shop.base, { ar: true });
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const login = async (pf) => { const desk = pf === 'desk'; const c = await browser.newContext({ viewport: desk ? { width: 1366, height: 900 } : { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: !desk, hasTouch: !desk, locale: 'ar-EG', serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); } catch (e) {} }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 160))); await p.goto(shop.base + '/admin'); await p.waitForSelector('#login:not([hidden]) #password'); await p.fill('#username', 'sara'); await p.fill('#password', 'local-only-pass-1'); await p.click('#login button[type=submit]'); await p.waitForSelector('#dash:not([hidden])'); await p.waitForTimeout(1200); return { c, p }; };
  const tab = async (p, t) => { await p.evaluate((x) => document.querySelector(`[data-tab="${x}"]`).click(), t); await p.waitForTimeout(1300); };
  const dlg = async (p, vals) => { for (const [k, v] of Object.entries(vals)) { const e = p.locator(`dialog[open] [name="${k}"]`).first(); if ((await e.evaluate((x) => x.tagName)) === 'SELECT') await e.selectOption({ label: v }); else await e.fill(v); } await p.locator('dialog[open] button[type=submit], dialog[open] .btn-primary').last().click(); await p.waitForTimeout(1300); };
  { const { c, p } = await login('desk'); await tab(p, 'parties'); await p.click('[data-fin="supplier-new"]'); await p.waitForTimeout(400); await dlg(p, { name: 'مصنع الأمل للمجات', phone: '01011112222', termsDays: '30' });
    await tab(p, 'materials'); await p.click('[data-fin="m-new"]'); await p.waitForTimeout(400); await dlg(p, { name: 'مج سادة أبيض ١١ أونص', 'sup-0': 'مصنع الأمل للمجات', 'price-0': '45' }); await c.close(); }
  const inject = async (p, scene) => { await p.addStyleTag({ content: CSS }); await p.evaluate(([src, data]) => { window.__MOCK = data; (0, eval)(src); }, [MOCK, { scene, IMG }]); await p.waitForTimeout(600); };
  const openBill = async (p) => { await tab(p, 'parties'); await p.click('[data-fin="bill-new"]'); await p.waitForTimeout(1000); await p.evaluate(() => scrollTo(0, 0)); };
  const fill = async (p) => {
    await p.locator('select[name="partyId"]').selectOption({ label: 'مصنع الأمل للمجات' }); await p.waitForTimeout(500);
    await p.fill('[data-b="no"]', '1287'); await p.fill('input[name="date"]', '2026-11-28');
    await p.selectOption('select[name="line-0-mat"]', { index: 1 }); await p.waitForTimeout(400);
    await p.fill('[name="line-0-text"]', 'مج سادة أبيض ١١ أونص (سبلميشن)'); await p.fill('[name="line-0-qty"]', '100'); await p.fill('[name="line-0-price"]', '45');
    await p.locator('button', { hasText: 'سطر تاني' }).first().click(); await p.waitForTimeout(500);
    await p.fill('[name="line-1-text"]', 'كرتونة تغليف مج'); await p.fill('[name="line-1-qty"]', '10'); await p.fill('[name="line-1-price"]', '12');
    await p.locator('input[name="fin-mode"]').nth(1).check(); await p.waitForTimeout(500);
    await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(300);
  };
  { const { c, p } = await login('desk'); await openBill(p); await p.screenshot({ path: path.join(out, '0-bill-today.desk.ar.png') }); await fill(p); await inject(p, 'filled'); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(out, '3-filled.desk.ar.png'), fullPage: true }); console.log('desk done'); await c.close(); }
  { const { c, p } = await login('m360'); await openBill(p); await inject(p, 'entry'); await p.screenshot({ path: path.join(out, '1-entry.m360.ar.png') });
    await inject(p, 'sheet'); await p.screenshot({ path: path.join(out, '2-photo.m360.ar.png') }); await c.close(); }
  { const { c, p } = await login('m360'); await openBill(p); await fill(p); await inject(p, 'filled-phone'); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(out, '3-filled.m360.ar.png'), fullPage: true }); console.log('sideways', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)); await c.close(); }
  await browser.close(); await shop.close(); fs.rmSync(dir, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
