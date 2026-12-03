'use strict';
// Draws the warehouse pictures (plan §5) inside the real dashboard, for Management's approval (stage 0).
// Run: node docs/warehouse/mockup/render.js [screenId…]  → docs/warehouse/pictures/wh-<n>-<id>-<lang>-<width>.png
// The dashboard is the real one (signed in as Management on a test shop); only the open tab's content is the mock-up.
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, goTab } = require('../../../test/e2e/helpers');
const pages = require('./pages');
const css = require('./css');

const OUT = path.join(__dirname, '..', 'pictures');
const only = process.argv.slice(2);

(async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const lang of ['ar', 'en']) {
      for (const width of [1366, 360]) {
        const phone = width < 1000;
        const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        page.on('pageerror', (e) => console.error('pageerror', String(e)));
        await page.goto(`${srv.base}/admin`);
        await page.fill('#password', 'secret');
        await page.click('#login button[type=submit]');
        await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
        for (const s of pages.SCREENS) {
          if (only.length && !only.includes(s.id)) continue;
          await goTab(page, s.tab || 'materials');
          await page.waitForTimeout(1200); // (the real tab loads its data first; the picture replaces it after)
          await page.evaluate(({ s, html, cssText, lang }) => {
            // «المخزن» gets its own menu item under the production tools (plan §6 stage 1); «الخامات والمخزون» moves into it.
            const link = document.querySelector('#na-nav [data-tab="materials"]');
            const houses = document.querySelector('#na-nav [data-tab="houses"]');
            if (link && houses && houses.nextElementSibling !== link) houses.after(link);
            if (link) link.querySelector('span').textContent = lang === 'ar' ? 'المخزن' : 'Warehouse';
            if (link) link.querySelector('svg').innerHTML = '<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8"/><path d="M7 17h10"/>';
            const sheetLink = document.querySelector('#na-sheet [data-go="materials"] span, #na-bottom [data-go="materials"] span');
            if (sheetLink) sheetLink.textContent = lang === 'ar' ? 'المخزن' : 'Warehouse';
            let st = document.getElementById('whm-css');
            if (!st) { st = document.createElement('style'); st.id = 'whm-css'; document.head.appendChild(st); }
            st.textContent = cssText;
            const sec = document.getElementById(`tab-${s.tab || 'materials'}`);
            for (const x of document.querySelectorAll('#dash > section')) x.hidden = x !== sec;
            sec.innerHTML = html;
            if (s.title) document.getElementById('dash-title').textContent = s.title[lang];
            for (const id of ['emergency-bar', 'weak-pw', 'na-bottom']) { const x = document.getElementById(id); if (x) x.hidden = true; }
            for (const x of document.querySelectorAll('#na-side, #na-nav')) x.scrollTop = 0;
            window.scrollTo(0, 0);
          }, { s: { id: s.id, tab: s.tab, title: s.title }, html: s.html(lang, phone), cssText: css, lang });
          await page.mouse.move(phone ? 1 : 700, 1);
          await page.waitForTimeout(150);
          const file = path.join(OUT, `wh-${s.n}-${s.id}-${lang}-${width}.png`);
          await page.screenshot({ path: file, fullPage: true });
          console.log(file);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
