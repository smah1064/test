// Lot B (prefix fb-), #340: ONE COMMAND re-shoots the whole lot (13 frames: f01, f08, f22 to f30, f43, f54) and its sheets.
//
//   1. the local, read-only copy of the shop must be running (never the live site), from /home/user/test:
//        PREVIEW_LOCK=off PORT=4701 DATA_DIR=<a new folder of your own outside the repository> ADMIN_PASSWORD=<your own made-up word> node server.js
//   2. NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fb-shoot.js
//      (a few frames only: add their ids, e.g. `... fb-shoot.js f22 f23`; the sheets only: `... fb-shoot.js sheets`)
//
// Every shot is checked by script before it is written (FB.measure in fb-stage.js): nothing wider than the screen, no name,
// price or tag cut, the new controls at least 44 px, the mock's text at least 12 px, contrast, the page's direction, no missing
// word, no console error. A fault is printed with the shot's name and the run ends with exit code 1.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const ed = require('./fb-editor.js');
const frames = require('./fb-frames.js');
const sheets = require('./fb-sheets.js');
const IMG = path.join(__dirname, '..', 'img');

(async () => {
  const want = process.argv.slice(2);
  const browser = await chromium.launch();
  let faults = 0;
  const shots = [];
  for (const f of frames) {
    if (want.length && want.indexOf(f.id) < 0 && want.indexOf(f.id.replace(/[a-z]$/, '')) < 0) continue;
    const o = await ed.open(browser, f);
    if (o.skipped) { console.log('SKIPPED ' + f.id + ': ' + o.skipped + ' (is the local copy running at ' + ed.SHOP + '?)'); faults++; continue; }
    const page = o.page;
    const h = {
      page,
      ev: (fn, arg) => page.evaluate(fn, arg),
      say: (s) => console.log('       ' + s),
      async check(name, opt) {
        const m = await page.evaluate(() => FB.measure());
        const bad = [];
        if (m.wide > 0) bad.push('sideways scroll: ' + m.wide + ' px');
        ['cut', 'small', 'tiny', 'out', 'faint', 'missing'].forEach((k) => { if (m[k].length && !((opt && opt.skip) || []).includes(k)) bad.push(k + ': ' + m[k].join(' | ')); });
        if (m.dir !== (f.lang === 'ar' ? 'rtl' : 'ltr') || m.lang !== f.lang) bad.push('direction: ' + m.dir + ' / ' + m.lang);
        if (o.errors.length) { bad.push('console: ' + o.errors.join(' | ')); o.errors.length = 0; }
        console.log((bad.length ? 'FAULT ' : 'ok    ') + name + (bad.length ? '\n       ' + bad.join('\n       ') : ''));
        faults += bad.length ? 1 : 0;
      },
      async shot(name, opt) {
        await page.waitForTimeout(350);
        await page.evaluate(() => FB.dress());
        await h.check(name, opt);
        let clip;
        if (opt && opt.clip === 'foot') clip = await page.evaluate((lift) => { const t = document.querySelector('#toast-root .toast'), top = Math.max(0, Math.round(t.getBoundingClientRect().top) - lift); return { x: 0, y: top, width: window.innerWidth, height: window.innerHeight - top }; }, opt.lift || 150);
        else if (opt && opt.clip) clip = opt.clip;
        await page.screenshot({ path: path.join(IMG, name + '.png'), clip });
        shots.push(name);
      },
      // the sheet's own content, unrolled: a taller screen for a moment, so what a phone shows in two or three scrolls is on one picture
      async whole(name, from, to) {
        const size = page.viewportSize();
        await page.setViewportSize({ width: size.width, height: 2000 });
        const tag = await page.addStyleTag({ content: '.panel-scroll { max-height: none !important; height: auto !important; overflow: visible !important; } #toast-root { display: none !important; }' });
        await page.waitForTimeout(500);
        await page.evaluate(() => FB.dress());
        const clip = await page.evaluate(([a, b]) => { const A = document.querySelector(a).getBoundingClientRect(), B = document.querySelector(b).getBoundingClientRect(); const top = Math.round(A.top - 10); return { x: 0, y: top, width: window.innerWidth, height: Math.round(B.bottom + 12) - top }; }, [from, to]);
        await h.check(name);
        await page.screenshot({ path: path.join(IMG, name + '.png'), clip });
        shots.push(name);
        await tag.evaluate((e) => e.remove());
        await page.setViewportSize(size);
        await page.waitForTimeout(400);
      }
    };
    try { await f.run(h); } catch (e) { console.log('FAULT ' + f.id + ': ' + String(e.stack || e).split('\n').slice(0, 4).join('\n       ')); faults++; }
    await o.ctx.close();
  }
  // the sheets: several states side by side, each with its caption (fb-sheet.html, opened straight from this folder)
  for (const s of sheets) {
    if (want.length && want.indexOf('sheets') < 0 && !s.frames.some((id) => want.indexOf(id) >= 0)) continue;
    const missing = s.shots.filter((x) => !fs.existsSync(path.join(IMG, x.img + '.png')));
    if (missing.length) { console.log('SKIPPED sheet ' + s.out + ': no picture yet for ' + missing.map((x) => x.img).join(', ')); faults++; continue; }
    const ctx = await browser.newContext({ viewport: { width: s.width, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('file://' + path.join(__dirname, 'fb-sheet.html') + '?sheet=' + s.id);
    await page.waitForFunction(() => window.fbReady === true, null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - window.innerWidth, dir: document.documentElement.dir, tiny: Array.from(document.querySelectorAll('body *')).filter((e) => Array.from(e.childNodes).some((x) => x.nodeType === 3 && x.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length }));
    const bad = [];
    if (m.wide > 0) bad.push('sideways scroll: ' + m.wide + ' px');
    if (m.tiny) bad.push('text under 12 px: ' + m.tiny);
    if (m.dir !== (s.lang === 'ar' ? 'rtl' : 'ltr')) bad.push('direction: ' + m.dir);
    if (errors.length) bad.push('console: ' + errors.join(' | '));
    console.log((bad.length ? 'FAULT ' : 'ok    ') + s.out + (bad.length ? '\n       ' + bad.join('\n       ') : ''));
    faults += bad.length ? 1 : 0;
    await page.screenshot({ path: path.join(IMG, s.out + '.png'), fullPage: true });
    shots.push(s.out);
    await ctx.close();
  }
  await browser.close();
  console.log('\n' + shots.length + ' pictures in ' + IMG + '; ' + (faults ? faults + ' FAULT(S)' : 'no fault'));
  process.exit(faults ? 1 : 0);
})();
