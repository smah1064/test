// rb- lot (#386): shoots the pictures into ../img and checks each one by script (the checks file is ../checks.md, written at the end).
// Re-shoot (see ../notes-rb.md):
//   S=/tmp/claude-0/s/813987471960/scratchpad/rb ; . $S/env.sh ; (the local copy runs on port 4533, see the notes)
//   NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-06-report-button/mock/rb-shoot.js [r1 r2 ...]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.MG_BASE || 'http://127.0.0.1:4533';
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const WHO = { ops: ['mona', 'MOCK_OPS_PW'], mgmt: ['salma', 'MOCK_MGMT_PW'] };
const LOG = [];

async function open(b, { role = 'ops', w = 360, h }) {
  h = h || (w < 500 ? 780 : 900);
  const ctx = await b.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: 'ar-EG', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript(() => { try { localStorage.setItem('pod-lang', 'ar'); localStorage.setItem('lang', 'ar'); } catch (e) {} });
  await ctx.addInitScript(() => { const si = window.setInterval.bind(window); window.__iv = []; window.setInterval = (...a) => { const id = si(...a); window.__iv.push(id); return id; }; });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-06T10:40:00.000Z'));
  page.errs = [];
  page.on('console', (m) => { if (m.type() === 'error') page.errs.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errs.push(String(e).slice(0, 200)));
  const [u, pw] = WHO[role];
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  await page.fill('#username', u); await page.fill('#password', process.env[pw]); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { (window.__iv || []).forEach((id) => clearInterval(id)); });
  await page.addStyleTag({ path: path.join(HERE, 'msg.css') });
  for (const f of ['msg-words.js', 'msg-parts.js']) await page.addScriptTag({ path: path.join(HERE, f) });
  const pic = path.join(IMG, 'rb-sample-shot.png');
  if (fs.existsSync(pic)) await page.evaluate((u) => window.RB.setPic(u), 'data:image/png;base64,' + fs.readFileSync(pic).toString('base64'));
  page.role = role; page.w = w;
  return page;
}

// ---------- checks (in the page) ----------
function inPage(opt) {
  const out = [];
  const de = document.documentElement;
  if (de.dir !== 'rtl') out.push('direction ' + de.dir);
  if (de.scrollWidth > window.innerWidth + 1) out.push('sideways scroll: page is ' + de.scrollWidth + ' wide');
  const phone = window.innerWidth < 1000;
  const roots = [...document.querySelectorAll('[data-mg]')].filter((r) => getComputedStyle(r).display !== 'none');
  if (!roots.length) out.push('no part of the mock on the page');
  const label = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ' "' + (e.textContent || '').trim().slice(0, 26) + '"';
  const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const bgOf = (el) => { let col = null; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) { if (!col) col = c; else col = [col[0] * col[3] + c[0] * (1 - col[3]), col[1] * col[3] + c[1] * (1 - col[3]), col[2] * col[3] + c[2] * (1 - col[3]), Math.min(1, col[3] + c[3] * (1 - col[3]))]; if (col[3] >= .999) break; } } return col || [255, 255, 255, 1]; };
  const seen = new Set();
  for (const root of roots) {
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (seen.has(el)) continue; seen.add(el);
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.width <= 2 || r.height <= 2) continue;
      if (el.closest('[data-skip]')) continue;
      // inside a scrolling body only what is in view counts for position; widths always count
      if (r.right > window.innerWidth + 0.5 || r.left < -0.5) { if (!el.closest('.na-chips')) out.push('outside the screen sideways: ' + label(el)); }
      if (el.matches('button, a[href], select, textarea, summary, input:not([type=hidden]):not([type=file]):not([type=radio]), label.btn, label:has(> input[type=radio])')) {
        const min = phone ? 44 : (el.matches('.na-link, .na-chip') ? 36 : 40); // on a computer the side menu's rows and the chips keep their neighbours' size (38 and 36)
        const dis = el.disabled || el.getAttribute('aria-disabled') === 'true';
        if (r.height < min - 0.5 || r.width < Math.min(min, 44) - 0.5) out.push('tap target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + label(el));
      }
      if (el.matches('input:not([type=radio]):not([type=checkbox]):not([type=file]), textarea, select') && parseFloat(cs.fontSize) < 15.99) out.push('field under 16 px (' + cs.fontSize + '): ' + label(el));
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!own.length) continue;
      const size = parseFloat(cs.fontSize);
      if (size < 12 - 0.01) out.push('text under 12 px: ' + label(el));
      if (cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1 && !el.closest('.na-chips')) out.push('text clipped sideways: ' + label(el));
      if (cs.overflowY === 'hidden' && !el.hasAttribute('data-clamp') && !el.closest('[data-clamp],.rb-fade,.rb-thumb') && el.scrollHeight > el.clientHeight + 2 && cs.display !== 'inline') out.push('text clipped: ' + label(el));
      if (el.closest('.rb-busy, [data-dim]')) continue;
      if (el.closest('button:disabled, [aria-disabled=true]')) continue;
      const fg = rgba(cs.color), bg = bgOf(el);
      if (fg) {
        const f = [fg[0] * fg[3] + bg[0] * (1 - fg[3]), fg[1] * fg[3] + bg[1] * (1 - fg[3]), fg[2] * fg[3] + bg[2] * (1 - fg[3])];
        const ratio = (Math.max(lum(f), lum(bg)) + .05) / (Math.min(lum(f), lum(bg)) + .05);
        const big = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
        let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
        if (op < .999) out.push('dimmed by opacity: ' + label(el));
        else if (ratio < (big ? 3 : 4.5) - .01) out.push('contrast ' + ratio.toFixed(2) + ': ' + label(el));
      }
      for (const n of own) {
        if (/مورد/.test(n.nodeValue)) out.push('forbidden word: ' + label(el));
        if (/[٠-٩]\s·\s|\s·\s[٠-٩]/.test(n.nodeValue)) out.push('middle dot beside digits: ' + label(el));
      }
    }
    // a word broken across lines, a number or name broken
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const par = n.parentElement; if (!par || getComputedStyle(par).display === 'none' || par.closest('[data-clamp]')) continue;
      const fs = parseFloat(getComputedStyle(par).fontSize);
      const re = /\S+/g; let m;
      while ((m = re.exec(n.nodeValue))) {
        if (m[0].length < 3) continue;
        const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        const rs = [...rg.getClientRects()].filter((q) => q.width > 0);
        if (rs.length > 1 && Math.max(...rs.map((q) => q.top)) - Math.min(...rs.map((q) => q.top)) > fs * .6) out.push('a word breaks across lines: ' + m[0].slice(0, 24));
      }
    }
  }
  // squeezed text: a narrow text box with many lines
  for (const root of roots) for (const el of root.querySelectorAll('*')) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 6)) continue;
    const r = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize);
    if (r.width > 0 && r.width < fs * 3 && r.height > fs * 4.5) out.push('squeezed: ' + el.textContent.trim().slice(0, 24));
  }
  for (const sel of (opt.need || [])) if (!document.querySelector(sel)) out.push('missing: ' + sel);
  return out;
}

async function save(page, name, o = {}) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const fails = await page.evaluate(inPage, { need: o.need });
  if (page.errs.length) fails.push('console: ' + page.errs.join(' | '));
  if (o.extra) fails.push(...(await o.extra(page)));
  fs.mkdirSync(IMG, { recursive: true });
  const vp = page.viewportSize();
  const buf = o.element ? await page.locator(o.element).screenshot({ type: 'png' }) : await page.screenshot({ type: 'png', fullPage: !!o.full });
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  const hpx = o.full ? await page.evaluate(() => document.documentElement.scrollHeight) : vp.height;
  if (hpx * 2 > 7900) fails.push('picture taller than 7,900 px: ' + hpx * 2);
  const line = (fails.length ? 'FAIL ' : 'ok   ') + name + '  ' + vp.width + 'x' + hpx + (fails.length ? '\n       ' + [...new Set(fails)].join('\n       ') : '');
  console.log(line); LOG.push({ name, w: vp.width, h: hpx, fails: [...new Set(fails)] });
  if (fails.length) process.exitCode = 1;
}
// make the viewport as tall as the form's content (a phone's scrolling body shown whole)
async function fitForm(page) {
  await page.setViewportSize({ width: page.w, height: 3000 }); await page.waitForTimeout(150);
  const need = await page.evaluate(() => { const d = document.querySelector('dialog.rb-dlg'); const b = d.querySelector('.fin-sheet-body'); const last = b.lastElementChild.getBoundingClientRect().bottom - b.getBoundingClientRect().top; return Math.ceil(d.querySelector('.fin-sheet-head').offsetHeight + last + 18 + d.querySelector('.fin-sheet-acts').offsetHeight) + 1; });
  await page.setViewportSize({ width: page.w, height: need }); await page.waitForTimeout(200);
}
async function growPage(page) {
  for (let i = 0; i < 2; i++) { const h = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight)); await page.setViewportSize({ width: page.w, height: Math.max(h, 700) }); await page.waitForTimeout(150); }
}
