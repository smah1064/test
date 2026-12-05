// Dashboard Lot A (da-), #340: what a dashboard frame's script needs (Node, Playwright). Lots db- and dc- may require it as it
// is (their own port and scratch folder through the environment); ask Lot A for a change, do not copy it.
//
//   const L = require('./da-lib.js');
//   const page = await L.open(browser, { lang: 'ar', w: 360, role: 'ops' });     // signed in on the local copy, today's page
//   await L.inject(page);                 // finish.css, d-shared.css, the finish scripts, d-shared.js (+ your own files)
//   …draw over the page…                  // page.evaluate(...)
//   await L.save(page, 'd02-ar-360');     // the checks, then the PNG (deviceScaleFactor 2) in ../img
//
// The environment: DA_BASE (default http://127.0.0.1:4704), DA_SCRATCH (default: Lot A's scratch folder; seed.json is read
// from it), MOCK_MGMT_PW, MOCK_OPS_PW, MOCK_FIN_PW, MOCK_WH_PW (the made-up accounts' sign-in words: `. <scratch>/env.sh`).
// Nothing here writes outside ../img. The local copy is only read through its own pages; the live site is never opened.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const HERE = __dirname;
const IMG = path.join(HERE, '..', 'img');
const BASE = process.env.DA_BASE || 'http://127.0.0.1:4704';
const SCRATCH = process.env.DA_SCRATCH || '/tmp/claude-0/s/648517087483/scratchpad/finishes/da/site';
globalThis.window = globalThis;
require('./finish-data.js');
const D = globalThis.FINISH_DATA;

// The four made-up accounts of da-seed.js, named after their roles. [username, the sign-in word's variable, English, Arabic]
const WHO = {
  mgmt: ['mgmt', 'MOCK_MGMT_PW', 'Management', 'الإدارة'],
  ops: ['ops', 'MOCK_OPS_PW', 'Operations', 'التشغيل'],
  finance: ['finance', 'MOCK_FIN_PW', 'Finance', 'الحسابات'],
  warehouse: ['warehouse', 'MOCK_WH_PW', 'Warehouse', 'المخزن']
};
const seed = () => JSON.parse(fs.readFileSync(path.join(SCRATCH, 'seed.json'), 'utf8'));

// ---------- the sample data over the local copy's answers ----------
// Today's site has no pack of 1,000 or more and no black card, so the local copy holds a pack of 500 / 250 on matte white
// (da-seed.js). Every answer of the dashboard's API is read on its way to the page and the sample order's own facts are put
// in (finish-data.js): the quantity, the black card, and in English the made-up names. Nothing is saved anywhere.
const EN_NAMES = [[D.makers.alnour.name[1], D.makers.alnour.name[0]], [D.makers.alsalam.name[1], D.makers.alsalam.name[0]], [D.customer.name[1], D.customer.name[0]], ['١٢ شارع النهضة', '12 Al Nahda St'], ['مدينة نصر', 'Nasr City']];
function sampleItem(it, number) {
  const n = Number(String(number || '').replace(/\D/g, ''));
  const order = D.orders[n];
  if (!order || !it || typeof it !== 'object' || !it.productId) return;
  const s = order.items.find((x) => (x.design === 'folder' ? 'folders' : x.design) === it.productId);
  if (!s) return;
  const def = D[s.design];
  const label = { en: D.num(s.qty, 'en') + ' ' + def.unit[0], ar: D.num(s.qty, 'ar') + ' ' + def.unit[1] };
  if (it.size && typeof it.size === 'object') Object.assign(it.size, { label, copies: s.qty });
  if (it.sizeLabel && typeof it.sizeLabel === 'object') it.sizeLabel = label;
  if (s.paper === 'black' && it.color && typeof it.color === 'object') Object.assign(it.color, { id: 'black', name: { en: D.papers.black.name[0], ar: D.papers.black.name[1] }, hex: D.papers.black.hex });
}
/** Remembers the sample items' ids as the page's own answers name them. */
function note(page, v) {
  if (Array.isArray(v)) return v.forEach((x) => note(page, x));
  if (!v || typeof v !== 'object') return;
  if (v.id && v.productId && v.orderNumber && Array.isArray(v.sides)) page.items[String(v.orderNumber).replace(/\D/g, '') + ':' + v.productId] = v.id;
  Object.keys(v).forEach((k) => note(page, v[k]));
}
function walk(v, lang, shown) {
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = walk(v[i], lang, shown); return v; }
  if (v && typeof v === 'object') {
    if (v.orderNumber) sampleItem(v, v.orderNumber);
    if (v.number && Array.isArray(v.items)) v.items.forEach((it) => sampleItem(it, v.number));
    for (const k of Object.keys(v)) v[k] = walk(v[k], lang, shown);
    return v;
  }
  if (typeof v === 'string' && lang === 'en') { for (const [ar, en] of EN_NAMES) if (v.indexOf(ar) >= 0) v = v.split(ar).join(en); if (shown && v === shown[3]) v = shown[2]; }
  return v;
}

/**
 * A signed-in dashboard page on the local copy. o: { lang: 'ar' | 'en', w: 360 | 1366, h, role: 'ops' | 'mgmt' | 'finance' |
 * 'warehouse', patch: (url, json) => void (a frame's own change to an answer, after the sample data is put in),
 * fake: (url) => json | undefined (an answer made whole, for a state the local copy has no data for) }.
 * page.errors collects console errors; page.setPatch(fn) changes the frame's patch later.
 */
/** Final review row 15: the code under the order of work carries its own order's number (the scratch site's product codes start with another number). */
function ownCodes(v) {
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v)) { v.forEach(ownCodes); return; }
  const m = typeof v.orderNumber === 'string' && /(\d{4})$/.exec(v.orderNumber);
  if (m) {
    const fix = (c) => (typeof c === 'string' ? c.replace(/^\d+(?=-)/, m[1]) : c);
    if (v.sku) v.sku = fix(v.sku);
    if (Array.isArray(v.skuLines)) v.skuLines.forEach((l) => { if (l && l.sku) l.sku = fix(l.sku); });
  }
  Object.keys(v).forEach((k) => { if (v[k] && typeof v[k] === 'object') ownCodes(v[k]); });
}
async function open(browser, o) {
  const { lang, w, role = 'ops' } = o;
  const h = o.h || (w < 500 ? 780 : 768);
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500, locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); localStorage.setItem('lang', l); } catch (e) { /* private mode */ } }, lang);
  const page = await ctx.newPage();
  page.errors = [];
  page.items = {}; page.seen = {};
  page.lang = lang; page.role = role; page.w = w; page.h = h;
  let patch = o.patch || null;
  page.setPatch = (fn) => { patch = fn; };
  // o.fake: (url) => json for an answer the local copy cannot give (a state today's site has no data for); else undefined
  const fake = o.fake || null;
  page.bad = [];
  page.on('response', (r) => { if (r.status() >= 400) page.bad.push(r.status() + ' ' + r.url().replace(BASE, '').slice(0, 90)); });
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => page.errors.push(String(e).slice(0, 200)));
  await page.route('**/api/admin/**', async (route) => {
    const req = route.request();
    if (req.method() !== 'GET') return route.continue();
    if (fake) { const made = fake(req.url().replace(BASE, '')); if (made !== undefined) return route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: JSON.stringify(walk(made, lang, WHO[role])) }); }
    let res;
    try { res = await route.fetch(); } catch (e) { return route.abort(); }
    if (!/json/.test(res.headers()['content-type'] || '') || res.status() !== 200) return route.fulfill({ response: res });
    let json;
    try { json = JSON.parse(await res.text()); } catch (e) { return route.fulfill({ response: res }); }
    const short = req.url().replace(BASE, '');
    page.seen[short.split('?')[0]] = JSON.parse(JSON.stringify(json));
    note(page, json);
    json = walk(json, lang, WHO[role]);
    ownCodes(json);
    if (patch) { const out = patch(req.url().replace(BASE, ''), json); if (out !== undefined) json = out; }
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
/** Opens a tab of the dashboard by its id (today's side menu). */
async function tab(page, id) {
  await page.evaluate((id) => { const b = document.querySelector('[data-tab="' + id + '"]'); if (b) b.click(); }, id);
  await page.waitForTimeout(1200);
}
/** The id of a sample item on the local copy (read from the page's own answers): orderNo 1042 | 1047, productId 'letterhead' | 'folders'. */
const itemId = (page, orderNo, productId) => page.items[orderNo + ':' + productId] || null;
/** Opens a sample item's job card (the side panel) from «الإنتاج». */
async function openJob(page, orderNo, productId) {
  if (!itemId(page, orderNo, productId)) await tab(page, 'queue');
  const id = itemId(page, orderNo, productId);
  if (!id) throw new Error('no item ' + orderNo + ' ' + productId + ' on the local copy: seed it first (da-seed.sh)');
  if (!(await page.$('[data-toggle-item="' + id + '"]'))) await tab(page, 'queue');
  await page.evaluate((id) => document.querySelector('[data-toggle-item="' + id + '"]').click(), id);
  await page.waitForSelector('#na-panel.na-panel-job .na-panel-body');
  await page.waitForTimeout(700);
  return id;
}
/** The shared files on a real page: the customer's side's first, then the dashboard's, then the frame's own (paths in mock/). */
async function inject(page, own = []) {
  for (const f of ['finish.css', 'd-shared.css', ...own.filter((x) => /\.css$/.test(x))]) await page.addStyleTag({ path: path.join(HERE, f) });
  for (const f of ['finish-draw.js', 'finish-data.js', 'finish-words.js', 'finish-art.js', 'finish-parts.js', 'd-shared.js', ...own.filter((x) => /\.js$/.test(x))]) await page.addScriptTag({ path: path.join(HERE, f) });
  await page.evaluate(() => window.D_SHARED.fonts());
}
/** Stops the page's own timers (its polling would draw the panel again and take the mock's parts away). */
async function freeze(page) {
  await page.evaluate(() => { const top = setTimeout(() => {}, 0); for (let i = 0; i <= top + 50; i++) { clearInterval(i); } });
}

/**
 * One picture of the whole side panel: the viewport grows until the panel's body does not scroll (its head and its foot stay
 * where they are on a phone, at the top and at the bottom). The true phone screen is the same page at 360 x 780.
 */
async function tall(page, min) {
  const need = await page.evaluate(() => { const p = document.querySelector('#na-panel'), b = p.querySelector('.na-panel-body'); b.scrollTop = 0; return Math.ceil(p.getBoundingClientRect().height - b.clientHeight + b.scrollHeight) + 1; });
  await page.setViewportSize({ width: page.w, height: Math.max(need, min || 0) });
  await page.waitForTimeout(150);
}
/** The panel with one of its cards filling the body (as if scrolled to it): the head, that card, the foot. sel: the card. */
async function focusOn(page, sel, extra) {
  const need = await page.evaluate(({ sel, extra }) => {
    const p = document.querySelector('#na-panel'), b = p.querySelector('.na-panel-body'), c = p.querySelector(sel);
    const more = extra ? [...p.querySelectorAll(extra)].reduce((n, x) => n + x.getBoundingClientRect().height + 12, 0) : 0;
    return Math.ceil(p.getBoundingClientRect().height - b.clientHeight + c.getBoundingClientRect().height + more + 26);
  }, { sel, extra: extra || '' });
  await page.setViewportSize({ width: page.w, height: need });
  await page.waitForTimeout(120);
  await page.evaluate((sel) => { const p = document.querySelector('#na-panel'), b = p.querySelector('.na-panel-body'), c = p.querySelector(sel); b.scrollTop += c.getBoundingClientRect().top - b.getBoundingClientRect().top - 12; }, sel);
  await page.waitForTimeout(120);
}
/** The true phone screen (360 x 780) or desk screen (1366 x 768), the panel's body scrolled so that `sel` is at its top. */
async function screen(page, sel) {
  await page.setViewportSize({ width: page.w, height: page.w < 500 ? 780 : 768 });
  await page.waitForTimeout(120);
  await page.evaluate((sel) => { const p = document.querySelector('#na-panel'), b = p.querySelector('.na-panel-body'); b.scrollTop = 0; const c = sel && p.querySelector(sel); if (c) b.scrollTop = c.getBoundingClientRect().top - b.getBoundingClientRect().top - 12; }, sel || '');
  await page.waitForTimeout(120);
}

// ---------- the checks (run on every picture) ----------
/**
 * Looks at the mock's own parts (everything under an element marked [data-d]) and at the page as a whole:
 * no console error; nothing wider than the screen; direction right for the language; in the mock's parts: no text cut
 * (an element narrower than its text), targets at least 44 px at phone width (40 px at desk width: the dashboard's own rule),
 * text at least 12 px, contrast at least 4.5 : 1 (3 : 1 from 18.66 px bold or 24 px), no Arabic « · » beside Arabic-Indic digits.
 * Returns the list of failures (empty = clean).
 */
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
          if (!el.disabled && (box.height < min - 0.5 || box.width < Math.min(min, 44) - 0.5) && !el.matches('.link-btn.is-inline')) fails.push('target under ' + min + ' px: ' + what + ' ' + Math.round(box.width) + 'x' + Math.round(box.height));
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
    if (o.need) for (const sel of o.need) if (!document.querySelector(sel)) fails.push('missing: ' + sel);
    return { fails, roots: roots.length };
  }, o);
  if (!res.roots && !o.noRoots) res.fails.push('no mock part on the page ([data-d])');
  const errs = (page.errors || []).filter((e) => !(o.allowErrors || []).some((a) => e.indexOf(a) >= 0));
  if (errs.length) res.fails.push('console: ' + errs.join(' | ') + ((page.bad || []).length ? ' [' + page.bad.join(' | ') + ']' : ''));
  return res.fails;
}
let failed = 0;
/** The checks, then the picture. o: { fullPage, clip, need: [selectors that must be there], skipCheck }. */
async function save(page, name, o = {}) {
  await page.waitForTimeout(200);
  const fails = o.skipCheck ? [] : await check(page, o);
  fs.mkdirSync(IMG, { recursive: true });
  const buf = await page.screenshot(Object.assign({ type: 'png', fullPage: !!o.fullPage }, o.clip ? { clip: o.clip } : {}));
  fs.writeFileSync(path.join(IMG, name + '.png'), buf);
  const vp = page.viewportSize();
  console.log((fails.length ? 'FAIL ' : 'ok   ') + name + '  ' + vp.width + 'x' + vp.height + '  ' + Math.round(buf.length / 1024) + ' KB' + (fails.length ? '\n       ' + fails.join('\n       ') : ''));
  if (fails.length) failed++;
  return fails;
}
const failures = () => failed;

module.exports = { chromium, open, tab, openJob, tall, focusOn, screen, inject, freeze, check, save, failures, seed, itemId, WHO, BASE, SCRATCH, HERE, IMG, D, fs, path };
