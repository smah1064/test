// G's helpers: sign in on my local server (4497), open «مشاكل العملاء», save a screenshot at deviceScaleFactor 2.
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const BASE = 'http://localhost:4497', HERE = __dirname, IMG = path.join(HERE, '..', 'img');
const SCR = '/tmp/claude-0/s/648517087483/scratchpad/remake/g';
const WHO = { mgmt: ['mona', process.env.MOCK_MGMT_PW, 'Mona', 'Management', 'الإدارة'], ops: ['ahmed', process.env.MOCK_OPS_PW, 'Ahmed', 'Operations', 'التشغيل'] };
async function open(b, { lang, w, h, role = 'mgmt' }) {
  const ctx = await b.newContext({ bypassCSP: true, viewport: { width: w, height: h || (w < 500 ? 780 : 900) }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) {} }, lang);
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  const [u, p] = WHO[role];
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  await page.fill('#username', u); await page.fill('#password', p); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' }); await page.waitForTimeout(1500);
  page.role = role; page.lang = lang;
  return page;
}
// the sign-in's first name → the role's name (side menu, header, the report's history)
async function scrub(page) {
  const [, , first, en, ar] = WHO[page.role]; const R = page.lang === 'ar' ? ar : en;
  await page.evaluate(({ first, R }) => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    const re = new RegExp('\\b' + first + '\\b', 'g');
    while ((n = w.nextNode())) { if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, R); re.lastIndex = 0; }
    document.querySelectorAll('[aria-label],[title]').forEach((e) => { for (const a of ['aria-label', 'title']) { const v = e.getAttribute(a); if (v && v.includes(first)) e.setAttribute(a, v.split(first).join(R)); } });
    document.querySelectorAll('.avatar, [class*=avatar], [class*=initial]').forEach((e) => { if (e.children.length === 0 && e.textContent.trim() === first[0]) e.textContent = R[0]; });
  }, { first, R });
}
async function save(page, name, opts = {}) {
  await scrub(page); await page.waitForTimeout(150);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!opts.fullPage }, opts.clip ? { clip: opts.clip } : {}));
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  console.log('saved', name, Math.round(buf.length / 1024) + ' KB', 'scrollWidth', wide, 'errors:', JSON.stringify(page.errors));
}
async function problems(page) {
  await page.evaluate(() => { const t = document.querySelector('[data-tab="problems"]') || [...document.querySelectorAll('a,button')].find((x) => /مشاكل العملاء|Customer problems/.test(x.textContent)); if (t) t.click(); });
  await page.waitForTimeout(2000);
  await page.evaluate(() => { const r = document.querySelector('[data-prb-open]'); if (r) r.click(); });
  await page.waitForTimeout(1500);
}
module.exports = { chromium, open, save, scrub, problems, BASE, HERE, IMG, SCR, fs, path, WHO };
