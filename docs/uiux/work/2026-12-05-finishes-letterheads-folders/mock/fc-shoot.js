// Lot C (prefix fc-), #340: ONE command shoots the whole lot (frames f31 to f41, the black folder in the editor).
//   NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/fc-shoot.js
// Needs a local, read-only copy of the shop (never the live site): FC_SHOP, http://localhost:4702 if left out.
// A shot's id (or a frame's) after the command shoots only that: `... fc-shoot.js f34` ; `--sheets` only the sheet pages.
// Every shot opens its own page, so one never leaks into the next. What is today's and what is the mock's: fc-stage.js.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const SHOP = process.env.FC_SHOP || 'http://localhost:4702';
const FILES = ['finish-draw.js', 'finish-data.js', 'finish-words.js', 'finish-art.js', 'finish-parts.js', 'fc-parts.js', 'fc-stage.js', 'fc-recipes.js'];
const { SHOTS, SHEETS } = require('./fc-frames.js');

/** Opens the folder in the local copy's editor and makes it ready for a shot. */
async function open(browser, { lang, width, height }) {
  const phone = width < 500;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone, bypassCSP: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }, lang);
  await page.goto(SHOP + '/editor.html?product=folders&lang=' + lang, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => window.__editor && window.__editor.canvas && window.__editor.rects, null, { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.addStyleTag({ path: path.join(HERE, 'finish.css') });
  await page.addStyleTag({ path: path.join(HERE, 'fc.css') });
  for (const f of FILES) await page.addScriptTag({ path: path.join(HERE, f) });
  await page.evaluate((l) => window.FC.init({ lang: l }), lang);
  return { page, ctx, errors };
}

/** The checks every shot gets, run inside the page: sideways scroll, cut words, small targets, small text, direction, contrast. */
function inPageChecks(W) {
  // (W is the width the shot was asked for: a phone's page that is pushed wider grows its own innerWidth and scrolls, so nothing here trusts innerWidth)
  const seen = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false; return r.bottom > 0 && r.top < innerHeight; };
  const shown = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { if (n.hidden || getComputedStyle(n).display === 'none') return false; } return seen(e); };
  const out = { wide: Math.max(document.documentElement.scrollWidth, innerWidth, Math.abs(scrollX) + W) - W, dir: document.documentElement.dir, lang: document.documentElement.lang, cut: [], small: [], tiny: [], low: [], off: [] };
  // words cut by their box
  document.querySelectorAll('.fo-name, .fo-state, .fs-name, .fl-price, .finish-chip, .fh-title, .gloss-tag, .gm-text, .gloss-ltag, .ma-title, .ma-price, .finish-list .lname, .side-tab, .fc-paper-off, .check-chip span').forEach((e) => { if (shown(e) && e.scrollWidth > e.clientWidth + 1) out.cut.push((e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 40)); });
  // the new parts stay inside the screen
  document.querySelectorAll('.finish-opt, .foil-sw, .finish-chip, .gloss-inside-note.fc-slot, dialog.move-ask, dialog.move-ask .btn, .finish-list li, .gloss-meter, .toast, dialog.pod-ask, .fc-paper-off, #sizes .chip, .fc-pack-why, .more-row').forEach((e) => { if (!shown(e)) return; const r = e.getBoundingClientRect(); if (r.left + scrollX < -0.5 || r.right + scrollX > W + 0.5) out.off.push((e.className || e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); });
  // targets at least 44 px
  document.querySelectorAll('.finish-opt, .foil-sw, .finish-back, .finish-chip, .method-pill .side-tab, .finish-bin, dialog.move-ask .btn, dialog.pod-ask button, .toast-action, #sizes .chip, .more-row, .check-chip, #el-bar [data-el]:not([hidden]), .tool-ai').forEach((e) => {
    if (!shown(e)) return;
    if (W > 820 && e.matches('.check-chip, #sizes .chip')) return; // (today's own parts on a computer, a pointer's targets: not the mock's)
    const r = e.getBoundingClientRect();
    const before = getComputedStyle(e, '::before'), bh = parseFloat(before.height) || 0, bw = parseFloat(before.width) || 0; // (a swatch's hit area is its ::before)
    const h = Math.max(r.height, parseFloat(getComputedStyle(e).minHeight) || 0, bh), w = Math.max(r.width, bw);
    if (h < 43.5 || w < 43.5) out.small.push((e.className || e.tagName) + ' ' + Math.round(w) + 'x' + Math.round(h) + ': ' + e.textContent.trim().slice(0, 24));
  });
  // text at least 12 px, in the parts the mock writes
  document.querySelectorAll('.finish-opts *, .foil-sws *, .finish-head *, .finish-chip, .gloss-inside-note.fc-slot, dialog.move-ask *, .finish-list *, .gloss-meter *, .fc-paper-off *, .fc-pack-why, .fc-noink, .fc-line, .gloss-ltag, .gloss-tag, .fc-sum *, .fc-list-field .summary *, .fc-lam').forEach((e) => {
    if (!shown(e) || !e.textContent.trim() || e.children.length) return;
    const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12) out.tiny.push((e.className || e.tagName) + ' ' + f + 'px: ' + e.textContent.trim().slice(0, 30));
  });
  // contrast of the mock's words on their own ground (4.5 : 1)
  const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return { l: 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]), a: m.length > 3 ? m[3] : 1 }; };
  const ground = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; if (b && lum(b).a > 0.95) return b; } return 'rgb(255,255,255)'; };
  document.querySelectorAll('.fo-name, .fo-state span, .fs-name, .fh-title, .finish-back, .finish-chip, .gloss-inside-note.fc-slot, .ma-title, .ma-lines li, .ma-price, .gloss-sub, .finish-list .lname, .finish-list small, .fl-price, .gm-text, .gm-tag, .gloss-tag, .gloss-ltag, .fc-noink, .fc-line, .fc-pack-why, .fc-paper-off span, .fc-lam, .fc-sum span, .fc-list-field .summary span').forEach((e) => {
    if (!shown(e) || !e.textContent.trim()) return;
    const s = getComputedStyle(e); const a = lum(s.color), b = lum(ground(e));
    const op = (() => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; })();
    const ratio = (Math.max(a.l, b.l) + 0.05) / (Math.min(a.l, b.l) + 0.05);
    if (ratio < 4.5 || op < 0.99) out.low.push((e.className || e.tagName) + ' ' + ratio.toFixed(2) + (op < 0.99 ? ' opacity ' + op : '') + ': ' + e.textContent.trim().slice(0, 24));
  });
  return out;
}

async function shootOne(browser, id, s) {
  const o = await open(browser, { lang: s.lang, width: s.width, height: s.height || (s.width < 500 ? 780 : 768) });
  await o.page.evaluate(({ recipe, arg }) => window.FC_RECIPES[recipe](arg), { recipe: s.recipe, arg: s.arg });
  await o.page.waitForTimeout(s.settle || 500);
  // FC_SELFTEST=1: breaks the row on purpose, to see that the checks below do catch it (never used for a real shot)
  if (process.env.FC_SELFTEST) await o.page.addStyleTag({ content: '.finish-opt .fo-name { font-size: 10px !important; max-width: 20px !important; overflow: hidden !important; color: #bbb !important; flex: none !important; } .finish-opt { min-height: 30px !important; height: 30px !important; } .stage-bar .finish-chip { transform: translateX(-80px); }' });
  const report = await o.page.evaluate(() => window.FC.report());
  const checks = await o.page.evaluate(inPageChecks, s.width);
  if (!process.env.FC_SELFTEST) await o.page.screenshot({ path: path.join(IMG, s.out + '.png') });
  await o.ctx.close();
  return { errors: o.errors, report, checks };
}

(async () => {
  const want = process.argv.slice(2).filter((a) => !/^--/.test(a));
  const onlySheets = process.argv.includes('--sheets');
  // the spec's value of black.tag (section 15.1): the shared words file must carry it
  const specTag = { en: 'Not on black', ar: 'مش على الأسود' };
  const browser = await chromium.launch();
  let bad = 0;
  const ids = Object.keys(SHOTS).filter((id) => !want.length || want.some((w) => id.indexOf(w) === 0));
  if (!onlySheets) {
    for (const id of ids) {
      const s = SHOTS[id];
      let r;
      try { r = await shootOne(browser, id, s); } catch (e) { bad++; console.log('FAIL ' + id + ': ' + String(e.message || e).split('\n')[0]); continue; }
      const c = r.checks, notes = [];
      if (r.errors.length) notes.push('console: ' + r.errors.join(' | '));
      if (c.wide > 0) notes.push('sideways ' + c.wide + ' px');
      if (c.dir !== (s.lang === 'ar' ? 'rtl' : 'ltr') || c.lang !== s.lang) notes.push('direction ' + c.dir + ' / ' + c.lang);
      if (c.cut.length) notes.push('cut: ' + c.cut.join(' ; '));
      if (c.off.length) notes.push('off screen: ' + c.off.join(' ; '));
      if (c.small.length) notes.push('under 44: ' + c.small.join(' ; '));
      if (c.tiny.length) notes.push('under 12 px: ' + c.tiny.join(' ; '));
      if (c.low.length) notes.push('contrast: ' + c.low.join(' ; '));
      if (r.report.blackTag !== specTag[s.lang]) notes.push('black.tag is not the spec\'s: ' + r.report.blackTag);
      if (notes.length) bad++;
      console.log((notes.length ? 'CHECK ' : 'ok    ') + s.out + '.png  fit ' + JSON.stringify(r.report.fit) + ' sheet ' + JSON.stringify(r.report.sheet) + ' tiers ' + JSON.stringify(r.report.tiers) + (notes.length ? '\n      ' + notes.join('\n      ') : ''));
    }
  }
  // the sheet pages: each frame's shots side by side with their captions (static pages, no shop needed)
  for (const sh of process.env.FC_SELFTEST ? [] : SHEETS) {
    if (want.length && !want.some((w) => sh.out.indexOf(w) === 0 || sh.page.indexOf(w) >= 0)) continue;
    const missing = sh.needs.filter((f) => !fs.existsSync(path.join(IMG, f + '.png')));
    if (missing.length) { bad++; console.log('FAIL ' + sh.out + ': no ' + missing.join(', ')); continue; }
    const ctx = await browser.newContext({ viewport: { width: sh.width, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('file://' + path.join(HERE, sh.page) + '?lang=' + sh.lang, { waitUntil: 'load' });
    await page.waitForSelector('body[data-drawn="1"]', { timeout: 15000 });
    const box = await page.evaluate(() => { const w = document.querySelector('.fc-wrap').getBoundingClientRect(); return { w: Math.ceil(w.width), h: Math.ceil(w.height), wide: document.documentElement.scrollWidth - innerWidth }; });
    await page.setViewportSize({ width: Math.max(box.w, 360), height: 900 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(IMG, sh.out + '.png'), fullPage: true });
    if (errors.length) bad++;
    console.log((errors.length ? 'CHECK ' : 'ok    ') + sh.out + '.png  ' + box.w + ' x ' + box.h + (errors.length ? '\n      console: ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  await browser.close();
  console.log(bad ? bad + ' to look at' : 'all clean');
  process.exit(bad ? 1 : 0);
})();
