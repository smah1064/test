// nl- lot (#344): builds the static pages mock/nl-*.html from the REAL editor (public/editor.html, its style sheets, fonts and editor.js,
// served read-only by nl-serve.js). The real name-list flow is used for the list, the field on the card, the preview of a row and the price
// bar (the parse answer is faked here with the sample story); only the names panel's markup (nl-parts.js) is the design's own.
//   cd mock && NODE_PATH=/opt/node-tools/node_modules node nl-build.js
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path'); const http = require('http');
const P = require('./nl-parts.js');
const { esc, num, w, fill, names } = P;
const PORT = 4870; const BASE = 'http://127.0.0.1:' + PORT; const OUT = __dirname;

// ---------- the sample story ----------
const GUESTS = ['أحمد علي', 'منى حسن', 'سارة', 'Omar Khaled', 'منى حسن', 'عمر خالد', 'هدى إبراهيم', 'ليلى عبد الرحمن محمد السيد عبد العزيز الشناوي',
  'يوسف محمود', 'نورهان السيد', 'مصطفى عبد الله', 'فاطمة الزهراء', 'كريم طارق', 'دينا سمير', 'Mariam Adel', 'خالد منصور', 'رنا حسام', 'محمد فتحي',
  'آية رضا', 'طارق سعيد', 'سلمى أشرف', 'حسن إبراهيم', 'جيهان نبيل', 'أمير وليد', 'بسمة عادل'];
const STAFF = ['هالة منصور', 'طارق فؤاد', 'دعاء سالم', 'شريف نادر', 'ياسمين فتحي'];
const TABLE = (i) => Math.floor(i / 2) + 1;
// the text as pasted: 3 empty lines and a few extra spaces (all tidied by the panel)
const PASTED = (() => { const L = GUESTS.slice(); L[2] = 'سارة  '; L[6] = 'هدى   إبراهيم'; L[16] = ' رنا حسام'; L.splice(18, 0, ''); L.splice(10, 0, ''); L.splice(3, 0, ''); return L.join('\n'); })();
const FIRST = ['أحمد', 'محمد', 'محمود', 'مصطفى', 'يوسف', 'عمر', 'خالد', 'كريم', 'طارق', 'حسن', 'منى', 'سارة', 'هدى', 'ليلى', 'دينا', 'رنا', 'سلمى', 'نورهان', 'فاطمة', 'آية'];
const LAST = ['علي', 'حسن', 'إبراهيم', 'السيد', 'عبد الله', 'سعيد', 'رضا', 'فتحي', 'سمير', 'منصور', 'نبيل', 'أشرف', 'عادل', 'حسام', 'وليد'];
const BIG = Array.from({ length: 1200 }, (_, i) => `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + Math.floor(i / 20)) % LAST.length]}`);

// ---------- the browser side ----------
const INIT = () => {
  document.addEventListener('load', (e) => {
    if (e.target.src && /fabric-5/.test(e.target.src)) {
      const o = fabric.Canvas.prototype.initialize;
      fabric.Canvas.prototype.initialize = function (el) { if (el === 'design-canvas' || (el && el.id === 'design-canvas')) window.__cv = this; return o.apply(this, arguments); };
    }
  }, true);
};
const RLM = '‏';
async function open(browser, { product, width, height }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, locale: 'ar-EG' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.addInitScript(INIT);
  await page.goto(`${BASE}/editor.html?product=${product}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  page._errors = errors; return page;
}
async function addCompany(page, text) {
  await page.click('.tool[data-flyout=text]'); await page.waitForTimeout(500);
  await page.evaluate(async (text) => {
    const cv = window.__cv; const o = cv.getActiveObject();
    if (o) { o.set({ text: text + '‏', fontSize: 20, fontFamily: 'Tajawal', fontWeight: 400, originX: 'center', textAlign: 'center', left: 250, top: 262, fill: '#16181d' }); o.setCoords(); }
    cv.discardActiveObject(); cv.requestRenderAll();
  }, text);
  await page.waitForTimeout(400);
}
async function loadList(page, { columns, rows, total, truncated }) {
  await page.route('**/api/merge/parse', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ columns, rows, total: total || rows.length, truncated: !!truncated }) }));
  await page.setInputFiles('#merge-file', { name: 'names.csv', mimeType: 'text/csv', buffer: Buffer.from('x') });
  await page.waitForTimeout(2200);
}
async function previewRow(page, k) {
  await page.click('[data-merge="toggle"]'); await page.waitForTimeout(700);
  for (let i = 0; i < k; i++) { await page.click('[data-merge="next"]'); await page.waitForTimeout(500); }
}
const real = (page) => page.evaluate(() => ({ warn: [...document.querySelectorAll('#merge-body .merge-warn')].map((e) => e.innerText), price: document.querySelector('.panel-foot .price-line').innerText.replace(/\s+/g, ' '), sum: (document.querySelector('.merge-sum') || {}).innerText }));

// freeze: canvases to pictures, scripts out, extra stylesheet in
async function freeze(page) {
  return page.evaluate(() => {
    const st = document.getElementById('stage'); const sx = st.scrollLeft, sy = st.scrollTop;
    document.querySelectorAll('canvas').forEach((cv) => {
      const vis = cv.getBoundingClientRect().width > 0 && cv.closest('.canvas-container');
      if (!vis) { cv.remove(); return; }
      const img = new Image(); img.src = cv.toDataURL('image/png'); img.className = cv.className; img.setAttribute('style', cv.getAttribute('style') || ''); img.alt = '';
      cv.replaceWith(img);
    });
    const cc = document.querySelector('.canvas-container'); if (cc && (sx || sy)) { cc.style.position = 'relative'; cc.style.left = (-sx) + 'px'; cc.style.top = (-sy) + 'px'; st.style.overflow = 'hidden'; }
    document.querySelectorAll('script, link[rel=manifest]').forEach((s) => s.remove());
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/mock/nl.css'; document.head.appendChild(l);
    const ae = document.activeElement; if (ae && ae.blur) ae.blur();
    return '<!doctype html>\n' + document.documentElement.outerHTML;
  });
}
const save = (name, html) => { fs.writeFileSync(path.join(OUT, name + '.html'), html); console.log('built', name, Math.round(html.length / 1024) + ' KB'); };

// ---------- panel markup ----------
const KEYS = [['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج'], ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك'], ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ']];
const keyboard = () => `<div class="nl-keyboard" aria-hidden="true">${KEYS.map((r) => `<div class="kr">${r.map((k) => `<span>${k}</span>`).join('')}</div>`).join('')}<div class="kr"><span class="w">123</span><span class="w">,</span><span class="sp"></span><span class="w">.</span><span class="go">↵</span></div></div>`;

function listRegion(o) {
  const { list, cols = null, shown = 10, sel = null, smalls = [], dups = [], tidy = [], truncated = null, preview = null, desk = false, priceHtml = '', numbered = false, chipsHtml = '', chipsFirst = false, chipsTop = false, counted = null } = o;
  const n = counted != null ? counted : list.length;
  const head = numbered ? fill('merge.num.list', { n: num(n) }) : names(n);
  let h = chipsTop ? chipsHtml : '';
  h += `<div class="merge-sum nl-sum" data-nl-anchor="sum"><span><strong>${head}</strong></span><button class="btn btn-sm" type="button">${esc(w('merge.remove'))}</button></div>`;
  const notes = [];
  tidy.forEach((t) => notes.push(`<p class="nl-tidy">${t}</p>`));
  if (dups.length) notes.push(`<p class="small merge-warn" data-nl-anchor="dup"><span class="row-line">${esc(w('merge.dup.one'))} ${P.rowLinks(dups, list.map((c) => (Array.isArray(c) ? c[0] : c)))}</span><button class="btn btn-sm" type="button">${esc(w('merge.dup.remove'))}</button><span class="note">${esc(w('merge.dup.note'))}</span></p>`);
  if (smalls.length) notes.push(`<p class="small merge-warn" data-nl-anchor="small"><span class="row-line">${esc(w('merge.small.one'))} ${P.rowLinks(smalls, list.map((c) => (Array.isArray(c) ? c[0] : c)))}</span></p>`);
  if (truncated) notes.push(`<p class="small merge-warn" data-nl-anchor="warn">${fill('merge.truncatedPaste', { n: num(truncated.n), max: num(truncated.max) })}</p>`);
  h += `<div data-nl-anchor="notes">${notes.join('')}</div>`;
  if (preview) h += P.previewBlock(preview).replace('class="field nl-prev"', 'class="field nl-prev" data-nl-anchor="nav"');
  if (cols) h += `<div class="nl-heads" aria-hidden="true"><span class="gap-n"></span>${cols.map((c) => `<span>${esc(c)}</span>`).join('')}<span class="gap-x"></span></div>`;
  h += `<ul class="nl-list" data-nl-anchor="list">${list.slice(0, shown).map((c, i) => P.row({ i, cells: Array.isArray(c) ? c : [c], sel: sel === i, small: smalls.includes(i), desk })).join('')}</ul>`;
  if (list.length > shown) h += `<button class="btn btn-sm btn-block nl-more" type="button">${esc(w('merge.more'))}</button>`;
  h += `<p class="muted small" style="margin:8px 0 0" data-nl-anchor="price">${priceHtml}</p>`;
  if (!chipsFirst && !chipsTop) h += chipsHtml;
  return h;
}
const priceCopies = (n) => fill('merge.priceNote', { n: num(n) });
const pricePacks = (n) => fill('merge.priceNote.packs', { n: num(n), c: num(100), what: 'كارت' });

// ---------- one scenario ----------
async function scenario(browser, S) {
  const phone = !S.desk;
  const page = await open(browser, { product: S.product, width: S.desk ? 1366 : 360, height: S.height || (S.desk ? 1000 : 780) });
  if (S.company) await addCompany(page, S.company);
  const openSheet = () => page.evaluate((title) => {
    const b = document.body; b.classList.remove('el-on', 'sheet-check', 'sheet-props'); b.classList.add('sheet-product', 'nl-names', 'nl-pic');
    document.querySelectorAll('.tool.open').forEach((x) => x.classList.remove('open'));
    document.querySelectorAll('.flyout').forEach((f) => { f.hidden = true; });
    document.getElementById('sheet-title').textContent = title;
  }, w('merge.title'));
  if (S.list) {
    await loadList(page, S.list);
    if (phone) { await openSheet(); await page.waitForTimeout(300); }
    if (S.fieldText) await page.evaluate((t) => { const cv = window.__cv; const o = cv.getObjects().find((x) => /\{/.test(x.text || '')); o.set('text', t); o.setCoords(); cv.fire('text:changed', { target: o }); cv.fire('object:modified', { target: o }); cv.requestRenderAll(); }, S.fieldText);
    if (S.preview != null) await previewRow(page, S.preview);
    const r = await real(page); console.log(S.out, 'REAL', JSON.stringify(r));
    S.realInfo = r;
  }
  if (phone) await openSheet();
  else await page.evaluate(() => document.body.classList.add('nl-pic', 'nl-desk'));
  await page.evaluate(() => { if (window.__cv) { window.__cv.discardActiveObject(); window.__cv.requestRenderAll(); }
    document.body.classList.remove('el-on');
    ['el-bar', 'el-strip', 'float-bar'].forEach((id) => { const e = document.getElementById(id); if (e) e.hidden = true; });
    document.querySelectorAll('.flyout').forEach((f) => { f.hidden = true; }); document.querySelectorAll('.tool.open').forEach((x) => x.classList.remove('open')); });
  await page.waitForTimeout(300);
  if (S.kb) await page.evaluate(() => document.body.classList.add('nl-kb'));
  const html = S.panel(S);
  await page.evaluate(({ html }) => { document.getElementById('merge-body').innerHTML = `<div class="nl-panel">${html}</div>`; const sec = document.getElementById('sec-merge'); sec.hidden = false; if (window.matchMedia('(max-width:820px)').matches) { const m = sec.querySelector('p.muted'); } }, { html });
  if (S.desk) await page.evaluate(() => { const sec = document.getElementById('sec-merge'); const p = sec.querySelector('p.muted'); if (p) p.hidden = true; });
  await page.evaluate(() => window.dispatchEvent(new Event('resize'))); await page.waitForTimeout(600);
  if (!S.noZoom) { await page.evaluate(() => document.getElementById('zoom-print').click()); await page.waitForTimeout(700); }
  if (S.numberedBar) await page.evaluate((t) => { const wk = document.createTreeWalker(document.querySelector('.panel-foot'), NodeFilter.SHOW_TEXT); let n; while ((n = wk.nextNode())) n.textContent = n.textContent.replace(/[\u0660-\u0669]+ اسم/, t); }, num(25) + ' نسخة مرقّمة');
  if (S.toast) {
    await page.evaluate(({ msg, undo }) => {
      const root = document.getElementById('toast-root'); const bar = document.querySelector('[data-toast-above]');
      const r = bar.getBoundingClientRect(); root.style.bottom = Math.round(innerHeight - r.top + 10) + 'px';
      root.innerHTML = `<div class="toast" dir="auto">${msg}<button type="button" class="toast-action">${undo}</button></div>`;
    }, { msg: esc(w('merge.name.removed')), undo: esc(w('merge.undo')) });
  }
  if (S.dialog) await page.evaluate((h) => { document.body.insertAdjacentHTML('beforeend', h); }, S.dialog);
  if (S.keyboard) await page.evaluate((h) => { document.documentElement.insertAdjacentHTML('beforeend', h); }, keyboard());
  await page.waitForTimeout(300);
  const ok = await page.evaluate(() => !!document.querySelector('.nl-panel'));
  if (!ok) console.log('WARNING: panel lost in', S.out);
  save(S.page, await freeze(page));
  console.log(S.page, 'errors', JSON.stringify(page._errors));
  await page.context().close();
}

// ---------- the screens ----------
const listWedding = (o = {}) => Object.assign({ columns: ['الاسم'], rows: GUESTS.map((g) => [g]) }, o);
const SMALLS = [7]; const DUPS = [1, 4];
const tidyNotes = [fill('merge.tidy.empty.few', { n: num(3) }), esc(w('merge.tidy.spaces'))];
const wedding = (extra = {}) => Object.assign({
  panel: (S) => P.boxArea({ update: true, text: GUESTS.join('\n'), rows: 3, count: 25 }) + listRegion({ list: GUESTS, sel: S.sel != null ? S.sel : 0, smalls: SMALLS, dups: DUPS, tidy: tidyNotes, preview: { i: S.preview != null ? S.preview : 0, n: 25, label: GUESTS[S.preview || 0] }, priceHtml: priceCopies(25), chipsHtml: P.chips(['الاسم']) })
}, extra);

async function main() {
  const browser = await chromium.launch();
  const SC = [];
  // N1: empty panel, two ways in, greyed button with its reason
  SC.push({ page: 'nl-n1', out: 'nl-n1-ar-360', product: 'placecards', panel: () => P.boxArea({ off: true, rows: 3 }) });
  // N2: keyboard open: the page is the space above the keyboard (780 - 290 = 490 px)
  SC.push({ page: 'nl-n2', out: 'nl-n2-ar-360', product: 'placecards', height: 490, kb: true, keyboard: true,
    panel: () => P.boxArea({ text: GUESTS.slice(0, 6).join('\n'), rows: 4, focus: true, count: 6, help: false, hint: false }) });
  // N3: pasted, used; list + notes
  SC.push(wedding({ page: 'nl-n3', out: 'nl-n3-ar-360', product: 'placecards', list: listWedding(), preview: 0, sel: 0 }));
  // N4: a name tapped (row 3), and after removing it
  SC.push(wedding({ page: 'nl-n4', out: 'nl-n4-ar-360', product: 'placecards', list: listWedding(), preview: 2, sel: 2 }));
  { const G = GUESTS.filter((_, i) => i !== 2);
    SC.push({ page: 'nl-n4-removed', out: 'nl-n4-ar-360-removed', product: 'placecards', list: { columns: ['الاسم'], rows: G.map((g) => [g]) }, toast: true,
      panel: () => P.boxArea({ update: true, text: G.join('\n'), rows: 3, count: 24 }) + listRegion({ list: G, smalls: [6], dups: [1, 3], tidy: [], preview: { i: 0, n: 24, label: '', on: false }, priceHtml: priceCopies(24), chipsHtml: P.chips(['الاسم']) }) }); }
  // N5: WhatsApp leftovers
  { const lines = GUESTS.map((g, i) => `${num(i + 1)}- ${g}`);
    SC.push({ page: 'nl-n5', out: 'nl-n5-ar-360', product: 'placecards',
      panel: () => P.boxArea({ text: lines.join('\n'), rows: 4, count: 25, help: false, extra: `<div class="small merge-warn nl-offer" data-nl-anchor="offer" role="group"><strong>${esc(w('merge.lead.ask'))}</strong><span class="nl-ex">${esc(w('merge.lead.example'))}</span><div class="grid-2"><button class="btn btn-primary btn-sm" type="button">${esc(w('merge.lead.yes'))}</button><button class="btn btn-sm" type="button">${esc(w('merge.lead.no'))}</button></div></div>` }) }); }
  // N6: more than 1000
  SC.push({ page: 'nl-n6', out: 'nl-n6-ar-360', product: 'placecards', list: { columns: ['الاسم'], rows: BIG.slice(0, 1000).map((g) => [g]), total: 1200, truncated: true }, preview: 0,
    panel: () => P.boxArea({ update: true, text: BIG.join('\n'), rows: 3, count: 1000 }) + listRegion({ list: BIG.slice(0, 1000), sel: 0, truncated: { n: 1200, max: 1000 }, preview: { i: 0, n: 1000, label: BIG[0] }, priceHtml: priceCopies(1000), chipsHtml: P.chips(['الاسم']) }) });
  // N7: last check (dialog over the N3 page)
  SC.push(wedding({ page: 'nl-n7', out: 'nl-n7-ar-360', product: 'placecards', list: listWedding(), preview: 0, sel: 0, dialog: null }));
  // N8: business cards, five names
  { const L = STAFF;
    SC.push({ page: 'nl-n8', out: 'nl-n8-ar-360', product: 'bizcards', company: 'مكتب النيل', list: { columns: ['الاسم'], rows: L.map((g) => [g]) }, preview: 0,
      panel: () => P.boxArea({ update: true, text: L.join('\n'), rows: 3, count: 5 }) + P.numBlock({ state: 'greyed' }) + listRegion({ list: L, sel: 0, preview: { i: 0, n: 5, label: L[0] }, priceHtml: pricePacks(5), chipsHtml: P.chips(['الاسم']) }) });
    // N9 greyed: same page, scrolled to the greyed button
    SC.push({ page: 'nl-n9-greyed', out: 'nl-n9-ar-360-greyed', product: 'bizcards', company: 'مكتب النيل', list: { columns: ['الاسم'], rows: L.map((g) => [g]) }, preview: 0,
      panel: () => P.boxArea({ update: true, text: L.join('\n'), rows: 3, count: 5 }) + P.numBlock({ state: 'greyed' }).replace('<div class="nl-numrow"', '<div data-nl-anchor="numgrey" class="nl-numrow"') + listRegion({ list: L, sel: 0, preview: { i: 0, n: 5, label: L[0] }, priceHtml: pricePacks(5), chipsHtml: P.chips(['الاسم']) }) }); }
  // N9: numbering on table numbers (0..25 padded to 2)
  { const NUMS = Array.from({ length: 25 }, (_, i) => num(String(i + 1).padStart(2, '0')));
    SC.push({ page: 'nl-n9', out: 'nl-n9-ar-360', product: 'tablenumbers', numberedBar: true, list: { columns: ['الرقم'], rows: NUMS.map((g) => [g]) }, preview: 6,
      panel: () => P.boxArea({ rows: 3, off: true, help: false }) + P.numBlock({ state: 'open', first: 1, count: 25, pad: 2, digits: 'ar' }) +
        listRegion({ list: NUMS, cols: [w('merge.num.column')], sel: 6, numbered: true, preview: { i: 6, n: 25, label: NUMS[6] }, priceHtml: priceCopies(25), chipsHtml: P.chips(['الرقم']) }) }); }
  // N10: two columns from a spreadsheet
  { const G10 = GUESTS.map((g, i) => (i === 7 ? 'ليلى عبد الرحمن' : g)); const ROWS = G10.map((g, i) => [g, num(TABLE(i))]);
    const text = ['الاسم\tالطاولة'].concat(ROWS.map((r) => r.join('\t'))).join('\n');
    SC.push({ page: 'nl-n10', out: 'nl-n10-ar-360', product: 'placecards', list: { columns: ['الاسم', 'الطاولة'], rows: ROWS }, fieldText: '{الاسم} - طاولة {الطاولة}', preview: 0,
      panel: () => P.boxArea({ update: true, text, rows: 3, count: 25, help: false, extra: '' }) +
        `<p class="nl-found" data-nl-anchor="found" role="status">${esc(w('merge.cols.found.two'))}</p><label class="check nl-hdr"><input type="checkbox" checked> <span>${esc(w('merge.cols.header'))}</span></label>` +
        listRegion({ list: ROWS, cols: ['الاسم', 'الطاولة'], sel: 0, smalls: [], dups: [1, 4], tidy: [], preview: { i: 0, n: 25, label: 'أحمد علي - طاولة ١' }, priceHtml: priceCopies(25), chipsHtml: P.chips(['الاسم', 'الطاولة']), chipsTop: true }) }); }
  // N11: computer
  SC.push(wedding({ page: 'nl-n11', out: 'nl-n11-ar-1366', product: 'placecards', desk: true, list: listWedding(), preview: 0, sel: 0,
    panel: () => P.boxArea({ update: true, text: GUESTS.join('\n'), rows: 4, count: 25 }) + listRegion({ list: GUESTS, shown: 20, sel: 0, smalls: SMALLS, dups: DUPS, tidy: tidyNotes, desk: true, preview: { i: 0, n: 25, label: GUESTS[0] }, priceHtml: priceCopies(25), chipsHtml: P.chips(['الاسم']) }) }));

  const only = process.argv.slice(2);
  for (const S of SC) {
    if (only.length && !only.includes(S.page)) continue;
    if (S.page === 'nl-n7') {
      const price = '٣٠٠ ج.م.';
      S.dialog = `<div class="pv-modal"><div class="card rights-box nl-check" role="dialog" aria-modal="true" aria-labelledby="chk-title"><h3 id="chk-title">${esc(w('merge.check.title'))}</h3>
        <p class="nl-line">${fill('merge.check.body', { n: num(25), first: P.bdi(GUESTS[0]), last: P.bdi(GUESTS[24]) })}</p>
        <p class="nl-line">${priceCopies(25)}</p><p class="nl-price" data-price>${price}</p>
        <p class="nl-line">${esc(w('merge.check.made'))}</p>
        <div class="stack"><button class="btn btn-primary" type="button">${esc(w('cart.add'))}</button><button class="btn is-focus" type="button" id="chk-back">${esc(w('merge.check.back'))}</button></div></div></div>`;
    }
    await scenario(browser, S);
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'nl-used-words.json'), JSON.stringify([...P.used].sort(), null, 1));
}
function up() { return new Promise((r) => http.get(BASE + '/api/products', () => r(true)).on('error', () => r(false))); }
(async () => {
  let srv = null;
  if (!(await up())) { srv = spawn('node', [path.join(__dirname, 'nl-serve.js'), String(PORT)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800)); }
  try { await main(); } finally { if (srv) srv.kill(); }
})();
