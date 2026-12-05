const L = require('./e-lib.js'); const WD = require('./e-words.js');
const SEP = ' · ';
// the gloss segment of the item line, as the build's withOptions would join it: name, side, [team part]
function seg(lang, kind) {
  const w = WD[lang];
  if (kind === 'plain') return [w.gloss, w.front];
  if (kind === 'team') return [w.gloss, w.front, w.team];
  if (kind === 'mixed') return [w.gloss, w.both, w.teamSideFront];
  if (kind === 'teamOld') return [w.gloss, w.front, w.team]; // ruling 26 line, as already approved
}
// replace the bare side in the item line (every text node that holds it), in the page
async function relabel(page, lang, kind) {
  const parts = seg(lang, kind).join(SEP);
  return page.evaluate(({ parts }) => {
    let n = 0; const re = /· (الأمام|Front) · (?=(سلوفان|Matte))/;
    const walk = (x) => { if (x.nodeType === 3) { if (re.test(x.textContent)) { x.textContent = x.textContent.replace(re, '· ' + parts + ' · '); n++; } } else [...x.childNodes].forEach(walk); };
    walk(document.body); return n;
  }, { parts });
}
// digits of the team item's price: 330 -> 380 (+50 fee), 405 -> 455 (kept as the real sums plus the fee)
async function feePrices(page, add = 50, mixed = false) {
  await page.evaluate(({ add, mixed }) => {
    const ar = document.documentElement.lang === 'ar'; const to = (n) => (ar ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
    const from = (s) => Number(String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, ''));
    const pairs = mixed ? { 330: 430, 405: 505 } : { 330: 330 + add, 405: 405 + add };
    const walk = (x) => { if (x.nodeType === 3) { x.textContent = x.textContent.replace(/[0-9٠-٩][0-9٠-٩,٬]*/g, (m) => { const v = from(m); return pairs[v] ? to(pairs[v]) : m; }); } else if (!/^(SCRIPT|STYLE)$/.test(x.tagName)) [...x.childNodes].forEach(walk); };
    walk(document.body);
  }, { add, mixed });
}
// a cart with one gloss-front card (real editor, real add to cart)
async function cartPage(b, lang, w = 360, h = 780) {
  const page = await L.newPage(b, { lang, w, h, dsf: 2 });
  await L.openEditor(page, lang); await L.uploadCard(page, lang);
  await page.evaluate(() => document.querySelector('.gloss-chip[data-choice=front]').click()); await page.waitForTimeout(800);
  await page.click('#add-to-cart'); await page.waitForTimeout(2500);
  await page.goto(L.BASE + '/cart', { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
  await page.evaluate(() => { const t = document.querySelector('#toast-root'); if (t) t.innerHTML = ''; });
  return page;
}
async function scrollTo(page, sel, off = 130) { await page.evaluate(({ sel, off }) => { const e = document.querySelector(sel); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - off); }, { sel, off }); await page.waitForTimeout(350); }
module.exports = { L, WD, seg, relabel, feePrices, cartPage, scrollTo };
// hides the local copy's sign-in warnings and the side menu's sign-in label (replaced with the role name)
async function cleanAdmin(page, lang) {
  await page.evaluate(({ role }) => {
    document.querySelectorAll('div, p, aside').forEach((e) => { if (e.children.length < 3 && /Hostinger|ADMIN_PASSWORD|الطوارئ|[Ee]mergency/i.test(e.textContent) && !e.closest('nav, aside') && e.textContent.length < 250) e.style.display = 'none'; });
    document.querySelectorAll('aside *, nav *').forEach((e) => { if (e.children.length === 0 && /دخول الطوارئ|[Ee]mergency/i.test(e.textContent)) e.textContent = role; });
  }, { role: WD[lang].role });
}
// relabel only inside one element
async function relabelIn(page, lang, el, kind) {
  const parts = seg(lang, kind).join(SEP);
  return el.evaluate((root, parts) => { let n = 0; const re = /· (الأمام|Front) · (?=(سلوفان|Matte))/; const walk = (x) => { if (x.nodeType === 3) { if (re.test(x.textContent)) { x.textContent = x.textContent.replace(re, '· ' + parts + ' · '); n++; } } else [...x.childNodes].forEach(walk); }; walk(root); return n; }, parts);
}
module.exports.cleanAdmin = cleanAdmin; module.exports.relabelIn = relabelIn;
