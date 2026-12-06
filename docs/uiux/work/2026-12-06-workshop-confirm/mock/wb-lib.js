// wb- lot (#353, dashboard frames w07 to w14): what the frames' scripts need. The page is today's real dashboard on a local
// copy (read only from /home/user/test), signed in with a made-up account named after its role. Its answers for «اليوم» and
// «عند المطابع والورش» are replaced by the sample data of the spec (wb-data.js); nothing is saved anywhere. New parts are drawn
// over the page by wb-parts.js. The checks follow da-lib.js's (copied: da-lib.js is another lot's file), plus the colour rule.
//
// Environment: WB_BASE (default http://127.0.0.1:4811), MOCK_MGMT_PW, MOCK_OPS_PW (`. <scratch>/env.sh`).
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const DATA = require('./wb-data.js');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const BASE = process.env.WB_BASE || 'http://127.0.0.1:4811';
const WHO = { mgmt: ['mgmt', 'MOCK_MGMT_PW', 'الإدارة'], ops: ['ops', 'MOCK_OPS_PW', 'التشغيل'] };
// Today's counts for each role (sample numbers: the spec gives none; the ones that matter are the house ones).
// One story for every picture (ux-spec.md section 7): 10 jobs out; no job past its agreed day; one sample waiting our check (J6).
// The tiles that the story does not touch are 0, so nothing on a page contradicts it.
const COUNTS = {
  ops: { review: 0, toMake: 0, houseLate: 0, houseAfterCustomer: 0, sampleArrived: 1, houseBack: 0, printing: DATA.JOBS.length },
  mgmt: { review: 0, toMake: 0, houseLate: 0, houseAfterCustomer: 0, sampleArrived: 1, houseBack: 0, fresh: 0, printing: DATA.JOBS.length }
};
const STORY_PIECES = DATA.JOBS.reduce((n, j) => n + j.pieces, 0);

async function open(browser, o) {
  const { lang = 'ar', w, role = 'ops', fake = true } = o;
  const h = o.h || (w < 500 ? 780 : 768);
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }, lang);
  await ctx.addInitScript(() => { const si = window.setInterval.bind(window); window.__iv = []; window.setInterval = (...a) => { const id = si(...a); window.__iv.push(id); return id; }; });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-08T08:30:00.000Z'));
  page.errors = []; page.bad = []; page.lang = lang; page.role = role; page.w = w; page.h = h;
  page.on('response', (r) => { if (r.status() >= 400) page.bad.push(r.status() + ' ' + r.url().replace(BASE, '').slice(0, 90)); });
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  await page.route('**/api/admin/**', async (route) => {
    const req = route.request();
    const url = req.url().replace(BASE, '');
    if (req.method() === 'GET' && /house-sample\//.test(url)) return route.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') });
    if (req.method() === 'GET' && fake && /^\/api\/admin\/house-jobs/.test(url)) {
      return route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: JSON.stringify({ today: '2026-12-08', jobs: DATA.JOBS, houses: DATA.HOUSES }) });
    }
    if (req.method() !== 'GET') return route.continue();
    let res;
    try { res = await route.fetch(); } catch (e) { return route.abort(); }
    if (!/json/.test(res.headers()['content-type'] || '') || res.status() !== 200 || !/^\/api\/admin\/today/.test(url)) return route.fulfill({ response: res });
    const json = JSON.parse(await res.text());
    json.date = '2026-12-08';
    Object.assign(json.counts, COUNTS[role]);
    Object.assign(json.numbers.now, { orders: DATA.JOBS.length, jobs: DATA.JOBS.length, pieces: STORY_PIECES, atHouses: DATA.JOBS.length, atHouseJobs: DATA.JOBS.length, toSend: 0, back: 0 });
    const headers = Object.assign({}, res.headers()); delete headers.etag; delete headers['content-length'];
    return route.fulfill({ status: 200, headers, body: JSON.stringify(json) });
  });
  const [username, pw] = WHO[role];
  if (!process.env[pw]) throw new Error(pw + ' is not set: run `. <your scratch folder>/env.sh` first');
  await page.goto(BASE + '/admin', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#login:not([hidden]) #password');
  await page.fill('#username', username); await page.fill('#password', process.env[pw]); await page.click('#login button[type=submit]');
  await page.waitForSelector('#login', { state: 'hidden' });
  await page.waitForTimeout(1200);
  return page;
}
async function tab(page, id) {
  await page.evaluate((id) => { const b = document.querySelector('[data-tab="' + id + '"]'); if (b) b.click(); }, id);
  await page.waitForTimeout(1200);
}
/** Stops the page's own timers (its polling would draw the screens again and take the parts away). */
async function freeze(page) {
  await page.evaluate(() => { (window.__iv || []).forEach((id) => clearInterval(id)); });
}
async function inject(page) {
  await page.addStyleTag({ path: path.join(HERE, 'wb.css') });
  for (const f of ['wb-words.js', 'wb-parts.js']) await page.addScriptTag({ path: path.join(HERE, f) });
  await page.evaluate((d) => { window.WB.setData(d); window.WB.init(); }, { JOBS: DATA.JOBS, STATE: DATA.STATE, HOUSES: DATA.HOUSES });
}

// ---------- the checks ----------
async function check(page, o = {}) {
  const res = await page.evaluate((o) => {
    const fails = [];
    const de = document.documentElement;
    if (de.scrollWidth > window.innerWidth + 1) fails.push('wider than the screen by ' + (de.scrollWidth - window.innerWidth) + ' px');
    const want = (window.POD && window.POD.lang) === 'en' ? 'ltr' : 'rtl';
    if (de.dir !== want) fails.push('direction ' + de.dir + ', wanted ' + want);
    const phone = window.innerWidth < 1000;
    const roots = [...document.querySelectorAll('[data-d]')].filter((r) => getComputedStyle(r).display !== 'none');
    const seen = new Set();
    const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
    const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const bgOf = (el) => { let col = null; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) { if (!col) col = c; else col = [col[0] * col[3] + c[0] * (1 - col[3]), col[1] * col[3] + c[1] * (1 - col[3]), col[2] * col[3] + c[2] * (1 - col[3]), Math.min(1, col[3] + c[3] * (1 - col[3]))]; if (col[3] >= 0.999) break; } } return col || [255, 255, 255, 1]; };
    const inView = (r) => r.width > 0 && r.height > 0;
    for (const root of roots) {
      const all = [root, ...root.querySelectorAll('*')];
      for (const el of all) {
        if (seen.has(el)) continue; seen.add(el);
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (!inView(r)) continue;
        const what = (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : el.tagName.toLowerCase()) + ' “' + (el.textContent || '').trim().slice(0, 30) + '”';
        // targets
        if (el.matches('button, a[href], input, select, textarea, summary, label.check-chip, label.chip-radio, label.sc, .na-chip')) {
          const box = el.matches('input[type=checkbox], input[type=radio]') && el.closest('label') ? el.closest('label').getBoundingClientRect() : r;
          const min = phone ? 44 : 40;
          if (!phone && el.matches('#tab-housejobs .hj-act .btn, #tab-housejobs .na-chip')) { /* a new part in today's table follows its neighbours' size at desk width (ruling 3) */ } else if (!el.disabled && (box.height < min - 0.5 || box.width < Math.min(min, 44) - 0.5) && !el.matches('.link-btn.is-inline')) fails.push('target under ' + min + ' px: ' + what + ' ' + Math.round(box.width) + 'x' + Math.round(box.height));
        }
        // text: size, cut, contrast, the separator
        const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
        if (!own.length) continue;
        const size = parseFloat(cs.fontSize);
        if (size < 12 - 0.01) fails.push('text under 12 px (' + size + '): ' + what);
        if (cs.overflow !== 'visible' && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis') fails.push('text cut: ' + what);
        if (cs.whiteSpace === 'nowrap' && el.parentElement && r.width > el.parentElement.getBoundingClientRect().width + 1 && !el.closest('.na-chips')) fails.push('wider than its box: ' + what);
        if (r.left < -0.5 || r.right > window.innerWidth + 0.5) { if (!el.closest('.na-chips')) fails.push('outside the screen: ' + what); }
        const fg = rgba(cs.color), bg = bgOf(el);
        if (fg) {
          const f = [fg[0] * fg[3] + bg[0] * (1 - fg[3]), fg[1] * fg[3] + bg[1] * (1 - fg[3]), fg[2] * fg[3] + bg[2] * (1 - fg[3])];
          const l1 = lum(f), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
          const big = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
          if (op < 0.999) fails.push('dimmed by opacity (' + op.toFixed(2) + '): ' + what);
          else if (ratio < (big ? 3 : 4.5) - 0.01 && !el.disabled && !el.closest('[disabled]')) fails.push('contrast ' + ratio.toFixed(2) + ': ' + what);
        }
        for (const n of own) if (/[٠-٩٪]\s·\s|\s·\s[٠-٩]/.test(n.nodeValue)) fails.push('« · » beside Arabic-Indic digits: ' + what);
      }
    }
    // a word squeezed one letter a line: a text box narrower than 3 em with more than 3 lines
    for (const root of roots) for (const el of root.querySelectorAll('*')) { const cs = getComputedStyle(el); if ([...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 6)) { const r = el.getBoundingClientRect(); const fs = parseFloat(cs.fontSize); if (r.width > 0 && r.width < fs * 3 && r.height > fs * 4.5) fails.push('squeezed: ' + (el.textContent || '').trim().slice(0, 30)); } }
    // a word or an order number broken across two lines (a text box with a hyphenless break inside one word)
    for (const root of roots) {
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const par = n.parentElement; if (!par || getComputedStyle(par).display === 'none') continue;
        const fsz = parseFloat(getComputedStyle(par).fontSize);
        const re = /\S+/g; let m;
        while ((m = re.exec(n.nodeValue))) {
          if (m[0].length < 3) continue;
          const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const rs = [...rg.getClientRects()].filter((q) => q.width > 0);
          if (rs.length > 1 && Math.max(...rs.map((q) => q.top)) - Math.min(...rs.map((q) => q.top)) > fsz * 0.6) fails.push('a word breaks across lines: “' + m[0].slice(0, 24) + '”');
        }
      }
      for (const b of root.querySelectorAll('bdi')) { const rs = [...b.getClientRects()]; if (rs.length > 1 && Math.max(...rs.map((q) => q.top)) - Math.min(...rs.map((q) => q.top)) > 6) fails.push('a name or order number breaks: “' + b.textContent.slice(0, 24) + '”'); }
    }
    if (o.need) for (const sel of o.need) if (!document.querySelector(sel)) fails.push('missing: ' + sel);
    return { fails, roots: roots.length };
  }, o);
  if (!res.roots && !o.noRoots) res.fails.push('no mock part on the page ([data-d])');
  const errs = (page.errors || []).filter((e) => !(o.allowErrors || []).some((a) => e.indexOf(a) >= 0));
  if (errs.length) res.fails.push('console: ' + errs.join(' | ') + ((page.bad || []).length ? ' [' + page.bad.join(' | ') + ']' : ''));
  return res.fails;
}
/** Amber and red text only in the two ink tokens (ds.md section 0): any other amber-ish or red-ish text colour in the mock's parts fails. */
async function colourRule(page) {
  return page.evaluate(() => {
    const fails = []; const seen = new Set();
    for (const root of document.querySelectorAll('[data-d]')) for (const el of [root, ...root.querySelectorAll('*')]) {
      if (seen.has(el)) continue; seen.add(el);
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color); if (!m) continue;
      const [r, g, b] = [+m[1], +m[2], +m[3]];
      const amber = r > 120 && g > 70 && b < 70 && r - b > 80 && g > b + 40; const red = r > 120 && g < 80 && b < 80;
      const ok = (r === 107 && g === 74 && b === 0) || (r === 155 && g === 28 && b === 18);
      if ((amber || red) && !ok) fails.push('amber/red text not in its ink token: rgb(' + r + ',' + g + ',' + b + ') “' + (el.textContent || '').trim().slice(0, 25) + '”');
    }
    return fails;
  });
}
let failed = 0;
/** The checks, then the picture. o: { fullPage, clip, need, skipCheck, maxH }. */
async function save(page, name, o = {}) {
  await page.waitForTimeout(250);
  const fails = o.skipCheck ? [] : [...(await check(page, o)), ...(await colourRule(page))];
  fs.mkdirSync(IMG, { recursive: true });
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!o.fullPage }, o.clip ? { clip: o.clip } : {}));
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  const vp = page.viewportSize();
  const hpx = o.fullPage ? await page.evaluate(() => document.documentElement.scrollHeight) : vp.height;
  if (hpx > 7900) fails.push('picture taller than 7,900 px: ' + hpx);
  console.log((fails.length ? 'FAIL ' : 'ok   ') + name + '  ' + vp.width + 'x' + hpx + '  ' + Math.round(buf.length / 1024) + ' KB' + (fails.length ? '\n       ' + fails.join('\n       ') : ''));
  if (fails.length) failed++;
  return fails;
}
const failures = () => failed;
module.exports = { chromium, open, tab, freeze, inject, check, save, failures, BASE, HERE, IMG, DATA, fs, path };
