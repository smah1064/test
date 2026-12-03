'use strict';
// Draws the phase 2 pictures (several places; docs/warehouse/places-plan.md §4) inside the real dashboard, with the real
// «المخزن» styles, for Management's approval (stage 0).
// Run: node docs/warehouse/mockup-places/render.js [screenId…]  → docs/warehouse/pictures/pl-<n>-<id>-<lang>-<width>.png
// Each screen file (s<n>-*.js) exports { SCREENS: [{ n, id, tab?, html(lang, phone) }], CSS? } (`tab`: 'warehouse' unless
// the screen is another tab's, e.g. 'staff' for the team's ticks).
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, goTab } = require('../../../test/e2e/helpers');
const base = require('./base');

const OUT = path.join(__dirname, '..', 'pictures');
const only = process.argv.slice(2);
const FILES = fs.readdirSync(__dirname).filter((f) => /^s\d+-.*\.js$/.test(f)).sort().map((f) => require(path.join(__dirname, f)));
const SCREENS = FILES.flatMap((m) => m.SCREENS);
// (A screen file may bring styles of its own for what it adds: `CSS`.)
const CSS = [base.CSS, ...FILES.map((m) => m.CSS || '')].join('\n');

(async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const lang of ['ar', 'en']) {
      for (const width of [1366, 360]) {
        const phone = width < 1000;
        const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); sessionStorage.removeItem('pod-wh-view'); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        page.on('pageerror', (e) => console.error('pageerror', String(e)));
        await page.goto(`${srv.base}/admin`);
        await page.fill('#password', 'secret');
        await page.click('#login button[type=submit]');
        await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
        let at = '';
        for (const s of SCREENS) {
          if (only.length && !only.includes(s.id)) continue;
          // (A screen of another tab, e.g. the team's ticks: `tab`; its picture replaces that tab's whole section.)
          const tab = s.tab || 'warehouse';
          if (tab !== at) {
            await goTab(page, tab);
            if (tab === 'warehouse') await page.waitForSelector('#wh-root .parts');
            else await page.waitForTimeout(1200); // (the real tab loads its data first; the picture replaces it after)
            at = tab;
          }
          base.setLang(lang);
          const html = s.html(lang, phone);
          await page.evaluate(({ html, css, tab }) => {
            let st = document.getElementById('pl-css');
            if (!st) { st = document.createElement('style'); st.id = 'pl-css'; document.head.appendChild(st); }
            st.textContent = css;
            const root = tab === 'warehouse' ? document.getElementById('wh-root') : document.getElementById(`tab-${tab}`);
            root.innerHTML = html;
            for (const id of ['emergency-bar', 'weak-pw', 'na-bottom']) { const x = document.getElementById(id); if (x) x.hidden = true; }
            for (const x of document.querySelectorAll('.weak-pw, [data-weak-pw]')) x.hidden = true;
            // The strip as the real one: the open part in view, an arrow only on a side with more (#229).
            const strip = root.querySelector('[data-wh-strip]');
            const on = strip && strip.querySelector('.part.on');
            if (strip && on && strip.scrollWidth > strip.clientWidth + 1) {
              on.scrollIntoView({ block: 'nearest', inline: 'center' });
              const s = strip.getBoundingClientRect();
              const rs = [...strip.querySelectorAll('.part')].map((b) => b.getBoundingClientRect());
              root.querySelector('[data-wh-arr="left"]').hidden = !rs.some((r) => r.left < s.left - 1);
              root.querySelector('[data-wh-arr="right"]').hidden = !rs.some((r) => r.right > s.right + 1);
            }
            window.scrollTo(0, 0);
          }, { html, css: CSS, tab });
          await page.mouse.move(phone ? 1 : 700, 1);
          await page.waitForTimeout(200);
          const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (wide > 1) console.error(`!! ${s.id} ${lang} ${width}: ${wide}px sideways`);
          const file = path.join(OUT, `pl-${s.n}-${s.id}-${lang}-${width}.png`);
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
