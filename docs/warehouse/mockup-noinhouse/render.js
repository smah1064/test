'use strict';
// Draws the warehouse's pictures of Management's decision «No printing in house» (docs/no-inhouse/plan.md §3.2 and §3.5,
// stage 0) inside the real dashboard, with the real «المخزن» and «الإنتاج» styles, for his approval before any code.
// Run: node docs/warehouse/mockup-noinhouse/render.js [screenId…]
//   → docs/warehouse/pictures/ni-w<n>-<id>-<lang>-<width>.png (a "today" picture for comparison: ni-w<n>-before-<id>-…).
// Each screen file (s<n>-*.js) exports { SCREENS: [{ n, id, tab?, panel?, only?, html(lang, phone) }], CSS? }:
//  - `tab`: 'warehouse' (default; the picture replaces «المخزن»'s #wh-root), 'staff' (the team's ticks) or 'queue';
//  - `panel`: the job card, opened over «الإنتاج» as the real side panel; html() returns { bg, card } (bg: what shows
//    behind it in «الإنتاج»). The picture is as tall as the card, so nothing in it is cut;
//  - `only`: [lang, width] pairs to draw (a "today" picture: Arabic, computer only).
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, goTab } = require('../../../test/e2e/helpers');
const base = require('./base');

const OUT = path.join(__dirname, '..', 'pictures');
const only = process.argv.slice(2);
const FILES = fs.readdirSync(__dirname).filter((f) => /^s\d+-.*\.js$/.test(f)).sort().map((f) => require(path.join(__dirname, f)));
const SCREENS = FILES.flatMap((m) => m.SCREENS);
const CSS = [base.BASE_CSS, base.CSS, ...FILES.map((m) => m.CSS || '')].join('\n');

(async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const lang of ['ar', 'en']) {
      for (const width of [1366, 360]) {
        const todo = SCREENS.filter((s) => (!only.length || only.includes(s.id)) && (!s.only || s.only.some(([l, w]) => l === lang && w === width)));
        if (!todo.length) continue;
        const phone = width < 1000;
        const height = phone ? 780 : 900;
        const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); sessionStorage.removeItem('pod-wh-view'); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        page.on('pageerror', (e) => console.error('pageerror', String(e)));
        await page.goto(`${srv.base}/admin`);
        await page.fill('#password', 'secret');
        await page.click('#login button[type=submit]');
        await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
        let at = '';
        for (const s of todo) {
          const tab = s.tab || (s.panel ? 'queue' : 'warehouse');
          await page.setViewportSize({ width, height });
          if (tab !== at) {
            await page.evaluate(() => {
              // (A job card drawn before is closed first: its scrim would take the menu's click.)
              document.querySelectorAll('#na-panel, #na-panel-scrim').forEach((x) => x.remove());
              document.body.classList.remove('na-panel-open');
              const b = document.getElementById('na-bottom');
              if (b) b.hidden = false;
            });
            await goTab(page, tab);
            if (tab === 'warehouse') await page.waitForSelector('#wh-root .parts');
            else await page.waitForTimeout(1200); // (the real tab loads its data first; the picture replaces it after)
            at = tab;
          }
          base.setLang(lang);
          const out = s.html(lang, phone);
          const html = s.panel ? out.bg : out;
          const card = s.panel ? out.card : '';
          await page.evaluate(({ html, card, css, tab }) => {
            // (The screens draw themselves again every few seconds while they show: told the page is hidden, they stay.)
            try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); } catch (e) { /* ignore */ }
            let st = document.getElementById('ni-css');
            if (!st) { st = document.createElement('style'); st.id = 'ni-css'; document.head.appendChild(st); }
            st.textContent = css;
            document.querySelectorAll('#na-panel, #na-panel-scrim').forEach((x) => x.remove());
            document.body.classList.remove('na-panel-open');
            const root = tab === 'warehouse' ? document.getElementById('wh-root') : document.getElementById(`tab-${tab}`);
            root.innerHTML = html;
            for (const id of ['emergency-bar', 'weak-pw', 'na-bottom']) { const x = document.getElementById(id); if (x) x.hidden = true; }
            for (const x of document.querySelectorAll('.weak-pw, [data-weak-pw]')) x.hidden = true;
            if (card) {
              const sc = document.createElement('div');
              sc.id = 'na-panel-scrim';
              sc.className = 'na-scrim na-panel-scrim';
              const el = document.createElement('aside');
              el.id = 'na-panel';
              el.className = 'na-panel na-panel-job';
              el.setAttribute('role', 'dialog');
              el.innerHTML = card;
              document.body.append(sc, el);
              document.body.classList.add('na-panel-open');
            }
            // The strip as the real one: the open part in view, an arrow only on a side with more (#229).
            const strip = root.querySelector('[data-wh-strip]');
            const on = strip && strip.querySelector('.part.on');
            if (strip && on && strip.scrollWidth > strip.clientWidth + 1) {
              on.scrollIntoView({ block: 'nearest', inline: 'center' });
              const r0 = strip.getBoundingClientRect();
              const rs = [...strip.querySelectorAll('.part')].map((x) => x.getBoundingClientRect());
              root.querySelector('[data-wh-arr="left"]').hidden = !rs.some((r) => r.left < r0.left - 1);
              root.querySelector('[data-wh-arr="right"]').hidden = !rs.some((r) => r.right > r0.right + 1);
            }
            window.scrollTo(0, 0);
          }, { html, card, css: CSS, tab });
          if (card) {
            // The picture is as tall as the whole card: its head, everything in its body, and its buttons.
            const need = await page.evaluate(() => {
              const p = document.getElementById('na-panel');
              const h = p.querySelector('.na-panel-head');
              const bd = p.querySelector('.na-panel-body');
              const a = p.querySelector('.na-actions');
              return Math.ceil((h ? h.offsetHeight : 0) + (bd ? bd.scrollHeight : 0) + (a ? a.offsetHeight : 0)) + 2;
            });
            await page.setViewportSize({ width, height: Math.max(height, need) });
          }
          await page.mouse.move(phone ? 1 : 700, 1);
          await page.waitForTimeout(250);
          const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (wide > 1) console.error(`!! ${s.id} ${lang} ${width}: ${wide}px sideways`);
          // Anything cut at the screen's edge (a row that scrolls sideways, as the real chips and strip, is fine).
          const off = await page.evaluate(() => {
            const W = window.innerWidth;
            const scrolls = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
            return [...document.querySelectorAll('#wh-root *, main [id^="tab-"]:not([hidden]) *, #na-panel *')]
              .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.left < -1 || r.right > W + 1) && !scrolls(el); })
              .filter((el, i, all) => !all.includes(el.parentElement))
              .slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent || '').trim().slice(0, 40)}"`);
          });
          if (off.length) console.error(`!! ${s.id} ${lang} ${width}: past the edge: ${off.join(' | ')}`);
          if (card) {
            const cut = await page.evaluate(() => { const bd = document.querySelector('#na-panel .na-panel-body'); return bd.scrollHeight - bd.clientHeight; });
            if (cut > 1) console.error(`!! ${s.id} ${lang} ${width}: the card is cut by ${cut}px`);
          }
          const file = path.join(OUT, `ni-w${s.n}-${s.id}-${lang}-${width}.png`);
          await page.screenshot({ path: file, fullPage: !card });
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
