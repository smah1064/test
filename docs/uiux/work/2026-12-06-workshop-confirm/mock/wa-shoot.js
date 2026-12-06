// Re-shoot: NODE_PATH=/opt/node-tools/node_modules node wa-shoot.js   (from any folder). Writes ../img/<frame>-<lang>-360[-part].png and checks each shot.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'img');
fs.mkdirSync(OUT, { recursive: true });
const SHOTS = [['w01', 1], ['w02', 3], ['w03', 1], ['w04', 3], ['w05', 2], ['w06', 1]];

function inPage(expectDir) {
  const out = [];
  const W = 360;
  const de = document.documentElement;
  if (de.dir !== expectDir) out.push('direction is ' + de.dir);
  if (de.scrollWidth > W) out.push('sideways scroll: ' + de.scrollWidth);
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(s => parseFloat(s)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  function bgOf(el) {
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a === 1) break; } }
    let base = { r: 255, g: 255, b: 255 };
    for (let i = layers.length - 1; i >= 0; i--) { const l = layers[i]; base = { r: l.r * l.a + base.r * (1 - l.a), g: l.g * l.a + base.g * (1 - l.a), b: l.b * l.a + base.b * (1 - l.a) }; }
    return base;
  }
  const label = e => (e.tagName + '.' + (e.className || '') + ' "' + (e.textContent || '').trim().slice(0, 24) + '"');
  const all = [...document.body.querySelectorAll('*')];
  for (const e of all) {
    const r = e.getBoundingClientRect();
    if (r.width && (r.right > W + .5 || r.left < -.5) && !e.closest('[data-skip]')) out.push('outside viewport: ' + label(e));
    const cs = getComputedStyle(e);
    if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) out.push('clipped: ' + label(e));
  }
  // text: size and contrast
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n; (n = walker.nextNode());) {
    if (!n.textContent.trim()) continue;
    const e = n.parentElement; if (seen.has(e)) continue; seen.add(e);
    const cs = getComputedStyle(e);
    if (e.closest('script,style')) continue;
    if (parseFloat(cs.fontSize) < 12) out.push('text under 12px: ' + label(e));
    if (e.closest('[data-skip],[aria-disabled=true]')) continue;
    const fg = parse(cs.color), bg = bgOf(e);
    // composite fg alpha
    const f = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
    const a = lum(f) + .05, b = lum(bg) + .05, ratio = Math.max(a, b) / Math.min(a, b);
    if (ratio < 4.5) out.push('contrast ' + ratio.toFixed(2) + ': ' + label(e));
  }
  // a word never breaks inside itself
  const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w2.nextNode());) {
    if (n.parentElement.closest('script,style')) continue;
    const re = /\S+/g; let m;
    while ((m = re.exec(n.textContent))) {
      const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
      const rects = [...rg.getClientRects()].filter(r => r.width > 0);
      if (rects.length > 1 && new Set(rects.map(r => Math.round(r.top))).size > 1) out.push('word broken: ' + m[0]);
    }
  }
  // tap targets
  for (const e of document.body.querySelectorAll('a[href],button,label.btn,label.chip-radio,input[type=date],input[type=text]')) {
    if (e.closest('[data-skip]')) continue;
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.height < 44 - .5) out.push('tap target ' + r.height.toFixed(1) + 'px high: ' + label(e));
    if (e.dataset.main && r.height < 48 - .5) out.push('main button under 48px: ' + label(e));
    if (e.matches('.wa-x') && r.width < 44) out.push('tap target narrow: ' + label(e));
  }
  // one primary button at a time
  const prim = [...document.querySelectorAll('.btn-primary')].filter(e => !e.closest('[data-skip]')).length;
  if (prim > 1) out.push('more than one primary button: ' + prim);
  // steps direction
  const lis = document.querySelectorAll('.wa-steps li');
  if (lis.length === 3) {
    const a = lis[0].getBoundingClientRect(), c = lis[2].getBoundingClientRect();
    if ((expectDir === 'rtl') !== (a.left > c.left)) out.push('step line runs the wrong way');
  }
  // no-personal words / dot separator near Arabic-Indic digits
  const txt = document.body.innerText;
  if (/·/.test(txt)) out.push('contains a middle dot');
  if (/مورد|EGP|ج\.م|جنيه/.test(txt)) out.push('forbidden word');
  return out;
}

(async () => {
  const browser = await chromium.launch();
  let bad = 0, n = 0;
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, locale: lang === 'ar' ? 'ar-EG' : 'en-GB', isMobile: false });
    for (const [f, parts] of SHOTS) for (let p = 1; p <= parts; p++) {
      const page = await ctx.newPage();
      const errs = [];
      page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
      page.on('pageerror', e => errs.push('pageerror: ' + e.message));
      page.on('requestfailed', r => errs.push('request failed: ' + r.url()));
      await page.goto('file://' + path.join(__dirname, 'wa-' + f + '.html') + '?lang=' + lang + (parts > 1 ? '&part=' + p : ''));
      await page.evaluate(() => document.fonts.ready);
      const name = `${f}-${lang}-360${parts > 1 ? '-' + p : ''}`;
      const probs = errs.concat(await page.evaluate(inPage, lang === 'ar' ? 'rtl' : 'ltr'));
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      if (h * 2 > 7900) probs.push('picture too tall: ' + h * 2);
      await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
      n++;
      console.log((probs.length ? 'FAIL ' : 'ok   ') + name + ' (' + h + ' css px)');
      probs.forEach(x => console.log('       ' + x));
      bad += probs.length;
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  console.log(n + ' pictures, ' + bad + ' problems');
  process.exit(bad ? 1 : 0);
})();
