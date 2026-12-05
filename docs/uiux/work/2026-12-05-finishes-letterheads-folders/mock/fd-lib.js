// Lot D (fd-), #340: what its scripts share. Local copy of the shop only (never the live site); nothing under src/ or public/
// is touched; nothing secret is kept here (the local copy's own sign-in word lives in the scratch folder, FD_SCRATCH).
//
//   FD_SHOP     the local copy (default http://localhost:4703), started as lots-brief.md says, on its own scratch DATA_DIR
//   FD_SCRATCH  the scratch folder (default /tmp/claude-0/s/648517087483/scratchpad/fd): state.json, the pictures given to the
//               real editor, admin-word.txt (the made-up word the local copy was started with, followed by "Zx9!")
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const SHOP = process.env.FD_SHOP || 'http://localhost:4703';
const SCRATCH = process.env.FD_SCRATCH || '/tmp/claude-0/s/648517087483/scratchpad/fd';
const SHARED = ['finish-draw.js', 'finish-data.js', 'finish-words.js', 'finish-art.js', 'finish-parts.js', 'fd-inpage.js'];

let failed = 0;
const lines = [];
const out = (s) => { lines.push(s); console.log(s); };
const say = (ok, what) => { if (!ok) failed++; out((ok ? '  ok   ' : '  FAIL ') + what); };

async function shopUp() {
  try { const r = await fetch(SHOP + '/api/products'); return r.ok; } catch (e) { return false; }
}

/** A browser context as a phone (360) or a computer (1366), in one language, Cairo time. o: { lang, width, height, reduced, state }. */
async function context(browser, o) {
  const phone = o.width < 500;
  const ctx = await browser.newContext({
    viewport: { width: o.width, height: o.height || (phone ? 780 : 768) }, deviceScaleFactor: 2, hasTouch: phone, isMobile: phone, bypassCSP: true,
    locale: o.lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo', reducedMotion: o.reduced ? 'reduce' : 'no-preference', storageState: o.state || undefined
  });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }, o.lang);
  return ctx;
}
async function newPage(ctx) {
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 240)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 240)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  return page;
}

// ---------- the sample designs as pictures (drawn by the shared files on fd-art.html) ----------
let artPage = null;
async function art(browser, o) {
  if (!artPage) {
    artPage = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await artPage.goto('file://' + path.join(HERE, 'fd-art.html'));
    await artPage.evaluate(() => window.FD_ART.fonts());
  }
  return artPage.evaluate((o) => window.FD_ART.picture(o), o);
}
async function artCall(browser, fn, arg) { await art(browser, { design: 'letterhead', caseId: 'main', lang: 'ar', view: 'art', w: 40, k: 1 }); return artPage.evaluate(([fn, arg]) => window.FD_ART[fn](arg), [fn, arg]); }
/** The picture as a file in the scratch folder (the real editor takes a file). Returns its path. */
async function artFile(browser, name, o) {
  const f = path.join(SCRATCH, 'art', name + '.png');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const url = await art(browser, o);
  fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
  return f;
}

// ---------- today's real editor ----------
async function openEditor(page, product, lang) {
  await page.goto(`${SHOP}/editor.html?product=${product}&lang=${lang}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => window.__editor && window.__editor.canvas && window.__editor.rects, null, { timeout: 20000 });
  await page.waitForTimeout(1000);
}
/** Gives the real editor one picture through its own file input and lays it over the whole piece (to the bleed). */
async function giveDesign(page, file) {
  await page.evaluate(() => { const t = document.querySelector('.tool[data-flyout="upload"]'); if (t) t.click(); });
  await page.waitForTimeout(400);
  await page.setInputFiles('#file-input', file);
  await page.waitForFunction(() => window.__editor.canvas.getObjects().some((o) => o.type === 'image'), null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); });
  await page.evaluate(() => {
    const E = window.__editor, c = E.canvas, R = E.rects(E.st.side), bl = R.bleed || R.trim;
    const im = c.getObjects().filter((o) => o.type === 'image').pop();
    im.set({ originX: 'left', originY: 'top', scaleX: bl.w / im.width, scaleY: bl.h / im.height, left: bl.x, top: bl.y });
    im.setCoords();
    c.discardActiveObject();
    c.requestRenderAll();
  });
  await page.waitForTimeout(500);
}
/** Swaps the picture of the design on the real canvas (the same design at another moment of the light). */
async function swapDesign(page, dataUrl) {
  await page.evaluate((url) => new Promise((done) => {
    const c = window.__editor.canvas;
    const im = c.getObjects().filter((o) => o.type === 'image').pop();
    const w = im.width * im.scaleX, h = im.height * im.scaleY;
    im.setSrc(url, () => { im.set({ scaleX: w / im.width, scaleY: h / im.height }); im.setCoords(); c.requestRenderAll(); done(); });
  }), dataUrl);
  await page.waitForTimeout(300);
}

/** The shared look and words on a real page: finish.css, fd.css, the shared scripts and this lot's in-page helper. */
async function inject(page) {
  await page.addStyleTag({ path: path.join(HERE, 'finish.css') });
  await page.addStyleTag({ path: path.join(HERE, 'fd.css') });
  for (const f of SHARED) await page.addScriptTag({ path: path.join(HERE, f) });
}

// ---------- the checks every shot gets ----------
/**
 * No console error; nothing wider than the screen; direction right; and for the parts this lot adds (o.sel, a selector list):
 * nothing clipped, controls at least 44 px, text at least 12 px, text contrast at least 4.5 : 1 (3 : 1 from 18.66 px bold or 24 px).
 */
async function check(page, name, o) {
  o = o || {};
  out(name);
  const errs = (page.errors || []).filter((e) => !/favicon|ERR_ABORTED|net::ERR_FAILED.*m\/hit/.test(e) && !(o.allow && o.allow.test(e)));
  say(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ').slice(0, 400) : ''));
  const m = await page.evaluate((o) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const scope = o.root ? document.querySelector(o.root) : document;
    const own = o.sel ? [...scope.querySelectorAll(o.sel)].filter(vis) : [];
    const cut = [], small = [], tiny = [], faint = [];
    const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
    const rgba = (s) => { const n = (s.match(/[\d.]+/g) || []).map(Number); return n.length >= 3 ? [n[0], n[1], n[2], n.length > 3 ? n[3] : 1] : null; };
    const bgOf = (e) => { let acc = null; for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c && c[3] > 0) { if (c[3] >= 0.99) { return acc ? acc.map((v, i) => v * acc[3] + c[i] * (1 - acc[3])).slice(0, 3) : c.slice(0, 3); } if (!acc) acc = c; } } return acc ? acc.map((v, i) => (i < 3 ? v * acc[3] + 255 * (1 - acc[3]) : 1)).slice(0, 3) : [255, 255, 255]; };
    own.forEach((e) => {
      const r = e.getBoundingClientRect();
      const label = (e.className && e.className.baseVal == null ? String(e.className).split(' ')[0] : e.tagName.toLowerCase()) + ': ' + (e.textContent || '').trim().slice(0, 28);
      if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') cut.push(label);
      if (r.left < -0.5 || r.right > window.innerWidth + 0.5) cut.push(label + ' (off the screen)');
      if (e.matches('button, a[href], input, [role="radio"], [role="tab"], label.approve-check, .chip')) {
        const h = Math.max(r.height, parseFloat(getComputedStyle(e).minHeight) || 0);
        if (h < 43.5 || r.width < 43.5) small.push(label + ' ' + Math.round(r.width) + 'x' + Math.round(h));
      }
      const own1 = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (own1) {
        const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
        if (fs < 12) tiny.push(label + ' ' + fs + 'px');
        const fg = rgba(cs.color), bg = bgOf(e);
        if (fg) {
          const mix = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
          const a = lum(mix), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const big = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
          if (ratio < (big ? 3 : 4.5)) faint.push(label + ' ' + ratio.toFixed(2));
        }
      }
    });
    return { wide: document.documentElement.scrollWidth - window.innerWidth, dir: document.documentElement.dir, cut, small, tiny, faint, n: own.length };
  }, { sel: o.sel || '', root: o.root || '' });
  say(m.wide <= 0, 'nothing wider than the screen' + (m.wide > 0 ? ' (' + m.wide + ' px over)' : ''));
  say(m.dir === (o.lang === 'ar' ? 'rtl' : 'ltr'), 'direction ' + m.dir);
  if (o.sel) {
    say(m.n > 0, 'the added parts are on the page (' + m.n + ' elements checked)');
    say(m.cut.length === 0, 'nothing clipped' + (m.cut.length ? ': ' + m.cut.join(' | ') : ''));
    say(m.small.length === 0, 'targets at least 44 px' + (m.small.length ? ': ' + m.small.join(' | ') : ''));
    say(m.tiny.length === 0, 'text at least 12 px' + (m.tiny.length ? ': ' + m.tiny.join(' | ') : ''));
    say(m.faint.length === 0, 'text contrast' + (m.faint.length ? ': ' + m.faint.join(' | ') : ''));
  }
  return m;
}
/** The words that must never appear (rules of CLAUDE.md and the brief), read from what the page shows. */
async function words(page, o) {
  const bad = await page.evaluate((o) => {
    const root = (o && o.root && document.querySelector(o.root)) || document.body;
    const text = root.innerText;
    const found = [];
    [[/عند الاستلام|cash on delivery/i, 'cash on delivery'], [/فريقنا هيحط|our team place/i, 'let our team place it'], [/[٠-٩] · |· [٠-٩]/, '« · » beside Arabic-Indic digits'], [/\[[a-z]+\.[a-zA-Z.]+\]/, 'a missing word key'], [/undefined|NaN/, 'undefined / NaN']]
      .forEach((p) => { const m = text.match(p[0]); if (m) found.push(p[1] + ' («' + text.slice(Math.max(0, m.index - 20), m.index + 30).replace(/\s+/g, ' ') + '»)'); });
    return found;
  }, o || {});
  say(bad.length === 0, 'no forbidden or missing words' + (bad.length ? ': ' + bad.join(' | ') : ''));
}
async function shot(page, name, o) {
  o = o || {};
  fs.mkdirSync(IMG, { recursive: true });
  // a whole page or a part of it: from the top, so the site's sticky head sits where it belongs
  if (o.fullPage || o.clip) { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(150); }
  await page.screenshot(Object.assign({ path: path.join(o.dir || IMG, name + '.png'), fullPage: !!(o.fullPage || o.clip) }, o.clip ? { clip: o.clip } : {}));
}
/** Long pages also come as crops of at most 360 x 780 (css px), cut at the tops given. */
async function crops(page, name, tops, width) {
  const total = await page.evaluate(() => { window.scrollTo(0, 0); return document.documentElement.scrollHeight; });
  let i = 1;
  for (const top of tops) {
    const y = Math.max(0, Math.min(top, total - 780));
    await page.screenshot({ path: path.join(IMG, name + '-' + i + '.png'), fullPage: true, clip: { x: 0, y, width: width || 360, height: Math.min(780, total - y) } });
    i++;
  }
}
const state = () => { try { return JSON.parse(fs.readFileSync(path.join(SCRATCH, 'state.json'), 'utf8')); } catch (e) { return null; } };

module.exports = { chromium, fs, path, HERE, IMG, SHOP, SCRATCH, say, out, lines, failedCount: () => failed, shopUp, context, newPage, art, artCall, artFile, openEditor, giveDesign, swapDesign, inject, check, words, shot, crops, state };
