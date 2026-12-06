// qb-: shared by the shooters. open() starts a browser page on the LOCAL copy of the site (never the live site) with the editor's CSP lifted
// for our own injected parts, loads the vendored QR library + qb parts into it.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const M = __dirname, ROOT = path.join(M, '../../../../..'), IMG = path.join(M, '../img');
const SITE = process.env.QB_SITE || 'http://127.0.0.1:4345';   // local copy of the site (PREVIEW_LOCK=off PORT=4345 DATA_DIR=<scratch> node server.js)
const STATIC = process.env.QB_STATIC || 'http://127.0.0.1:4346'; // node qb-serve.js 4346
const words = JSON.parse(fs.readFileSync(path.join(M, 'qb-words.json'), 'utf8'));
const shots = [];
const results = {};
// the checks of the brief, run in the page before each picture; `scope` = the parts that are ours (new parts, or today's parts the picture is about)
const MEASURE = ({ scope, name, secret }) => {
  const q = (sel) => [...document.querySelectorAll(sel)];
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]'); };
  const roots = q(scope).filter(vis);
  const inScope = (e) => roots.some((r) => r === e || r.contains(e));
  const out = { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, scopeFound: roots.length, small: [], smallText: [], broken: [], contrast: [], dialogs: [], squares: [] };
  const tap = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],label.check,label.approve-check,summary';
  for (const e of q(tap)) { if (!vis(e) || !inScope(e)) continue; const r = e.getBoundingClientRect(); const tgt = e.tagName === 'INPUT' && e.closest('label') ? e.closest('label').getBoundingClientRect() : r; if (Math.min(tgt.width, tgt.height) < 43.5 || tgt.height < 43.5) out.small.push({ el: (e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 24), w: Math.round(tgt.width), h: Math.round(tgt.height) }); }
  const lum = (c) => { const v = [c[0], c[1], c[2]].map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const rgba = (s) => { const m = s.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]]; };
  const ground = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0.5) return c; } return [255, 255, 255, 1]; };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let min = 99;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const e = n.parentElement; if (!e || !n.textContent.trim() || !vis(e) || !inScope(e) || ['SCRIPT', 'STYLE'].includes(e.tagName)) continue;
    const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize); if (fs < min) min = fs; if (fs < 12) out.smallText.push({ t: n.textContent.trim().slice(0, 24), fs });
    const dis = e.closest(':disabled'); const f = rgba(cs.color), g = ground(e);
    if (!dis && !seen.has(e)) { seen.add(e); const a = lum(f), b = lum(g), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < 4.5) out.contrast.push({ t: n.textContent.trim().slice(0, 24), ratio: +r.toFixed(2) }); }
    // a word broken across lines: one word (no spaces) whose box has two line tops
    const words = n.textContent.split(/\s+/).filter(Boolean);
    let pos = 0;
    for (const wd of words) { const i = n.textContent.indexOf(wd, pos); pos = i + wd.length; if (wd.length < 4) continue; const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + wd.length); const tops = new Set([...rg.getClientRects()].map((r) => Math.round(r.top / 4))); if (tops.size > 1) out.broken.push(wd.slice(0, 30)); }
  }
  out.minFont = min === 99 ? null : min;
  for (const d of q('[role=dialog],dialog[open]')) { if (!vis(d)) continue; const id = d.getAttribute('aria-labelledby'); out.dialogs.push({ id: d.id || d.className, labelled: Boolean(id && document.getElementById(id) && document.getElementById(id).textContent.trim()) || Boolean(d.getAttribute('aria-label')), modal: d.getAttribute('aria-modal') === 'true' || d.tagName === 'DIALOG' }); }
  for (const s of q('svg.qb-code')) { if (!vis(s)) continue; const vb = s.viewBox.baseVal.width, w = s.getBoundingClientRect().width; const per = w / vb; out.squares.push({ modules: vb, px: w, perModule: per, whole: Math.abs(per - Math.round(per)) < 1e-6 }); }
  if (secret) { const c = document.body.cloneNode(true); c.querySelectorAll('script,style').forEach((x) => x.remove()); out.secretInPage = c.innerHTML.includes(secret) || document.body.innerText.includes(secret); }
  return out;
};
async function measure(p, name, o) { const r = await p.evaluate(MEASURE, { scope: o.scope, name, secret: o.secret }); results[name] = r; return r; }
async function browser() { return chromium.launch(); }
async function ctx(b, w = 360, h = 780) { return b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ar-EG', bypassCSP: true }); }
async function parts(p) {
  await p.addScriptTag({ path: path.join(ROOT, 'public/vendor/qrcode-generator-1.4.4.js') });
  for (const f of ['qb-qr.js', 'qb-data.js']) await p.addScriptTag({ path: path.join(M, f) });
  await p.evaluate((w) => { window.QBW = w; }, words);
  await p.addScriptTag({ path: path.join(M, 'qb-editor-parts.js') });
}
async function editor(b, product, opt = {}) {
  const c = await ctx(b, opt.w, opt.h); const p = await c.newPage();
  p.errors = []; p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); }); p.on('pageerror', (e) => p.errors.push(String(e.message)));
  await p.goto(`${SITE}/editor.html?product=${product}${opt.q || ''}&fresh=1`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await parts(p);
  return p;
}
const out = (name) => path.join(IMG, name + '.png');
async function save(p, name, o = {}) {
  await p.waitForTimeout(o.wait || 400);
  if (o.scope) await measure(p, name, o);
  await p.screenshot({ path: out(name), fullPage: Boolean(o.full) });
  shots.push(name);
  return name;
}
function writeChecks() { const f = path.join(M, 'qb-checks.json'); let old = {}; try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* none */ } Object.assign(old, results); fs.writeFileSync(f, JSON.stringify(old, null, 1)); }
module.exports = { writeChecks, results, browser, ctx, editor, parts, save, out, words, SITE, STATIC, M, ROOT, IMG, shots };
