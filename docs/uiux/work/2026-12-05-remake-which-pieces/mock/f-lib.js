// F's helpers (customer side, #337): open the real order page on my local servers, open the real report form, save PNGs.
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname, IMG = path.join(HERE, '..', 'img');
const { id: ID, key: KEY } = JSON.parse(require('fs').readFileSync(process.env.MOCK_ORDER_FILE || '/tmp/claude-0/s/648517087483/scratchpad/remake/f-order.json', 'utf8')); // the scratch order's page link is kept outside the repository
const PORT = { form: 4521, report: 4496, again: 4522, shipped: 4523, r2: 4531, r2b: 4532 };   // 4521: no report yet; 4496: her report is open; 4522: report solved by a remake in progress
const ITEM = '4faa051d-bd2d-485a-b293-5d82e40580bb';
async function open(b, { lang, w, h, srv = 'form' }) {
  const ctx = await b.newContext({ bypassCSP: true, viewport: { width: w, height: h || (w < 500 ? 800 : 900) }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage(); page.errors = []; page.lang = lang; page.w = w;
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  await page.goto(`http://localhost:${PORT[srv]}/order?id=${ID}&k=${KEY}`, { waitUntil: 'load' });
  await page.waitForSelector('#help, .help-row, [data-help-again], .help-report', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1800);
  return page;
}
/** The real form, opened from «عندي مشكلة في قطعة», the T-shirt picked (the item radio). */
async function openForm(page, { pick = ITEM } = {}) {
  await page.evaluate(() => { const r = document.querySelector('.help-row'); r.click(); });
  await page.waitForSelector('dialog.help-sheet[open]'); await page.waitForTimeout(500);
  if (pick) { await page.evaluate((id) => { const r = document.querySelector(`input[name="help-item"][value="${id}"]`); r.click(); }, pick); await page.waitForTimeout(400); }
}
async function wide(page) { return page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, inner: innerWidth, dlg: (() => { const d = document.querySelector('dialog[open]'); return d ? d.scrollWidth - d.clientWidth : 0; })() })); }
async function save(page, name, opts = {}) {
  await page.waitForTimeout(200);
  const wd = await wide(page);
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!opts.fullPage }, opts.clip ? { clip: opts.clip } : {}));
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  console.log('saved', name, Math.round(buf.length / 1024) + ' KB', 'scrollWidth', wd.scrollW, 'of', wd.inner, 'dlgOverflow', wd.dlg, 'errors:', JSON.stringify(page.errors));
}
module.exports = { chromium, open, openForm, save, wide, IMG, HERE, ID, KEY, ITEM, PORT, fs, path };
