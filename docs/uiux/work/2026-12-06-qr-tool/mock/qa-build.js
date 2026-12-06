// qa- lot (#343): builds the static pages mock/qa-*.html from the REAL editor.
// It opens public/editor.html (the site's own markup, style sheets, fonts and editor.js, served read-only by qa-serve.js with the catalogue
// of src/products.js), puts a sample design on the canvas, puts the new parts in (only the markup defined by ds.md), then freezes the page
// as static HTML: scripts removed, each canvas turned into a picture, the real style sheets still linked from public/.
//   cd mock && NODE_PATH=/opt/node-tools/node_modules node qa-build.js
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path'); const http = require('http');
const { qr, fitK, ICON } = require('./qa-lib.js');
const W = require('./qa-words.js');
const PORT = 4860; const BASE = 'http://127.0.0.1:' + PORT;
const OUT = __dirname;
const used = new Set();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const w = (k) => { used.add(k); return W[k]; };
const bdi = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
function fill(key, vars = {}, raw = {}) {
  return esc(w(key)).replace(/\{(\w+)\}/g, (m, k) => (k in raw ? raw[k] : k in vars ? bdi(vars[k]) : m));
}
const cut = (s, n = 70) => (s.length > n ? s.slice(0, n) + '…' : s);

// ---------- the sample story (ux-spec.md section 2) ----------
const S = {
  wa: 'https://wa.me/201001234567', waPhone: '01001234567',
  maps: 'https://maps.app.goo.gl/AbCdEfGhIjKlMn9',
  contactName: 'سارة أحمد', contactEmail: 'sara@example.com',
  vcard: 'BEGIN:VCARD\nVERSION:3.0\nN:أحمد;سارة;;;\nFN:سارة أحمد\nTEL;TYPE=CELL:+201001234567\nEMAIL:sara@example.com\nEND:VCARD',
  wifi: 'WIFI:T:WPA;S:CafeNile;P:nile2026;;', wifiName: 'CafeNile', wifiPass: 'nile2026',
  link: 'https://cafenile.example/menu'
};
let dense = 'https://cafenile.example/menu/branch-1/2026?utm_source=qr&utm_medium=print&campaign=ramadan-2026-table-card-menu-nile-corniche-branch-one-extra-long-name-for-test';
dense = dense.slice(0, 150);
const tooLong = dense + '&ref=table-card-0001&lang=ar&session=0123456789abcdef0123456789abcdef&x=1';

// ---------- the live code block and the form parts ----------
function live({ code, k, lineHtml = '', size = 72, dock = false, color = '#000', label = '' }) {
  const tile = code
    ? `<div class="qr-tile">${code.svg({ k, color, label })}</div>`
    : `<div class="qr-tile is-blank" style="width:${size}px;height:${size}px"></div>`;
  return `<div class="qr-live${dock ? ' dock' : ''}">${tile}<p class="qr-line" dir="auto" role="status">${lineHtml}</p></div>`;
}
function field({ id, label, input, help, error }) {
  const d = [help ? id + '-h' : '', error ? id + '-e' : ''].filter(Boolean).join(' ');
  return `<div class="field"><label for="${id}">${esc(label)}</label>${input.replace('<input', `<input id="${id}"${d ? ` aria-describedby="${d}"` : ''}`)}${help ? `<p class="help" id="${id}-h">${esc(help)}</p>` : ''}${error ? `<p class="ask-form-msg" id="${id}-e" role="alert" style="color:var(--bad)"><span aria-hidden="true">⚠</span><span>${esc(error).replace(/\+\d+/g, (m) => `<bdi dir="ltr">${m}</bdi>`)}</span></p>` : ''}</div>`;
}
const input = (o) => `<input type="${o.type || 'text'}"${o.dir ? ` dir="${o.dir}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''} value="${esc(o.value || '')}" maxlength="${o.max || 200}" autocomplete="off"${o.focus ? ' class="is-focus"' : ''}${o.bad ? ' aria-invalid="true"' : ''}${o.extra || ''}>`;
const mainBtn = (key, off) => `<button class="btn btn-primary btn-block qr-main" type="button"${off ? ' disabled' : ''}>${esc(w(key))}</button>`;
const warnRow = (key) => `<ul class="check-list"><li class="warn"><span>⚠</span><span>${esc(w(key))}</span></li></ul>`;
const form = (html, cls = '') => `<div class="qr-form${cls}">${html}</div>`;
const rowHtml = (ic, nameKey, noteKey, cur) => `<button type="button" class="more-row${cur ? ' current' : ''}"><span class="more-ic" aria-hidden="true">${ICON[ic]}</span><span class="more-txt"><b>${esc(w(nameKey))}</b><small>${esc(w(noteKey))}</small></span>${ICON.chev}</button>`;

// ---------- the browser side ----------
const INIT = () => {
  document.addEventListener('load', (e) => {
    if (e.target.src && /fabric-5/.test(e.target.src)) {
      const o = fabric.Canvas.prototype.initialize;
      fabric.Canvas.prototype.initialize = function (el) { if (el === 'design-canvas' || (el && el.id === 'design-canvas')) window.__cv = this; return o.apply(this, arguments); };
    }
  }, true);
};

async function openEditor(browser, { product, width, height, dpr = 2 }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, locale: 'ar-EG' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(INIT);
  await page.goto(`${BASE}/editor.html?product=${product}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  page._errors = errors;
  return page;
}
const RLM = '‏'; const LRM = '‎'; // keep the editor's "still a sample text" check quiet (invisible marks, never printed)
async function addTexts(page, items, desktop) {
  await page.click('.tool[data-flyout=text]'); await page.waitForTimeout(500);
  if (desktop) { await page.click('.text-preset[data-i="0"]'); await page.waitForTimeout(700); }
  await page.evaluate(async (items) => {
    const cv = window.__cv; const base = cv.getActiveObject();
    const mk = (text, o) => new Promise((r) => base.clone((c) => { c.set(Object.assign({ text }, o)); cv.add(c); r(c); }, ['name', 'direction']));
    const [first, ...rest] = items;
    base.set(Object.assign({ text: first.text }, first.o));
    for (const it of rest) await mk(it.text, it.o);
    cv.discardActiveObject(); cv.requestRenderAll();
  }, items);
  await page.waitForTimeout(400);
}
const R = (o) => Object.assign({ originX: 'right', textAlign: 'right', fontFamily: 'Tajawal', fontWeight: 400, fill: '#16181d' }, o);
const SARA = [
  { text: 'سارة أحمد' + RLM, o: R({ fontSize: 30, fontFamily: 'Cairo', fontWeight: 700, left: 408, top: 262 }) },
  { text: 'مصممة جرافيك' + RLM, o: R({ fontSize: 17, left: 408, top: 300 }) },
  { text: '0100 123 4567' + LRM, o: R({ fontSize: 15, left: 408, top: 378, direction: 'ltr' }) },
  { text: 'sara@example.com' + LRM, o: R({ fontSize: 14, left: 408, top: 402, direction: 'ltr' }) }
];
const C = (o) => Object.assign({ originX: 'center', textAlign: 'center', fontFamily: 'Cairo', fontWeight: 700, fill: '#16181d' }, o);
const INVITE = [
  { text: 'دعوة فرح' + RLM, o: C({ fontSize: 22, left: 250, top: 150 }) },
  { text: 'مريم وكريم' + RLM, o: C({ fontSize: 30, left: 250, top: 215, fontFamily: 'Lalezar', fontWeight: 400 }) }
];
const CAFE = [{ text: 'كافيه النيل' + RLM, o: C({ fontSize: 36, left: 250, top: 150, fontFamily: 'Lalezar', fontWeight: 400 }) }];

// set the phone's sheet state by hand (what setSheet('props') does) with the new form inside
async function propsSheet(page, title, html) {
  await page.evaluate(({ title, html }) => {
    const b = document.body;
    b.classList.remove('el-on', 'sheet-product', 'sheet-check'); b.classList.add('sheet-props');
    document.querySelectorAll('.tool.open').forEach((x) => x.classList.remove('open'));
    document.querySelectorAll('.flyout').forEach((f) => { f.hidden = true; });
    document.getElementById('el-bar').hidden = true; document.getElementById('el-strip').hidden = true;
    document.getElementById('sheet-title').textContent = title;
    document.getElementById('props').innerHTML = html;
    window.dispatchEvent(new Event('resize'));
  }, { title, html });
  await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('zoom-print').click()); // the editor's own zoom to the print area
  await page.waitForTimeout(700);
}
async function flyoutMore(page, title, rowsHtml, replace) {
  await page.click('.tool-more'); await page.waitForTimeout(500);
  await page.evaluate(({ title, rowsHtml, replace }) => {
    const fl = document.getElementById('flyout-more'); const list = fl.querySelector('.more-list');
    if (title) fl.querySelector('.fly-head h4').textContent = title;
    if (replace) list.innerHTML = rowsHtml;
    else { const lib = list.querySelector('[data-more="library"]'); lib.insertAdjacentHTML('afterend', rowsHtml); }
  }, { title, rowsHtml, replace });
  await page.waitForTimeout(300);
}
// freeze: canvases to pictures, scripts out, extra stylesheet in; returns the html
async function freeze(page, extraCss = '') {
  const html = await page.evaluate((extraCss) => {
    const st = document.getElementById('stage'); const sx = st.scrollLeft, sy = st.scrollTop;
    document.querySelectorAll('canvas').forEach((cv) => {
      const vis = cv.getBoundingClientRect().width > 0 && cv.closest('.canvas-container');
      if (!vis) { cv.remove(); return; }
      const img = new Image(); img.src = cv.toDataURL('image/png'); img.className = cv.className; img.setAttribute('style', cv.getAttribute('style') || ''); img.alt = '';
      cv.replaceWith(img);
    });
    const cc = document.querySelector('.canvas-container'); if (cc && (sx || sy)) { cc.style.position = 'relative'; cc.style.left = (-sx) + 'px'; cc.style.top = (-sy) + 'px'; st.style.overflow = 'hidden'; }
    document.querySelectorAll('script, link[rel=manifest]').forEach((s) => s.remove());
    document.querySelectorAll('[data-qa-hide]').forEach((s) => s.remove());
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/mock/qa.css'; document.head.appendChild(l);
    if (extraCss) { const s = document.createElement('style'); s.textContent = extraCss; document.head.appendChild(s); }
    const ae = document.activeElement; if (ae && ae.blur) ae.blur();
    return '<!doctype html>\n' + document.documentElement.outerHTML;
  }, extraCss);
  return html;
}
const save = (name, html) => { fs.writeFileSync(path.join(OUT, name + '.html'), html); console.log('built', name, Math.round(html.length / 1024) + ' KB'); };

// ---------- the screens ----------
async function main() {
  const browser = await chromium.launch();
  const info = {};

  // S1: «المزيد» with the new row (business card, empty design, as today's picture)
  { const p = await openEditor(browser, { product: 'bizcards', width: 360, height: 780 });
    await flyoutMore(p, null, rowHtml('qr', 'more.qr', 'more.qrNote'), false);
    save('qa-s1', await freeze(p)); info.s1 = p._errors; await p.context().close(); }
  // S1 hint: the empty design with the hint
  { const p = await openEditor(browser, { product: 'bizcards', width: 360, height: 780 });
    await p.evaluate((txt) => { const h = document.getElementById('stage-hint'); h.hidden = false; h.removeAttribute('data-i18n'); h.textContent = txt; h.style.bottom = '62px'; }, w('qr.hint'));
    save('qa-s1-hint', await freeze(p)); await p.context().close(); }

  // S2: what the code opens (Sara's card behind)
  { const p = await openEditor(browser, { product: 'bizcards', width: 360, height: 780 });
    await addTexts(p, SARA);
    const rows = [['place', 'place'], ['whatsapp', 'whatsapp'], ['contact', 'contact'], ['link', 'link'], ['wifi', 'wifi']].map(([ic, t]) => rowHtml(ic, 'qr.type.' + t, 'qr.type.' + t + 'Note')).join('');
    await p.evaluate(() => { document.getElementById('check-chip').className = 'check-chip ok'; });
    await flyoutMore(p, w('qr.title'), rows, true);
    save('qa-s2', await freeze(p)); info.s2 = p._errors; await p.context().close(); }

  // phone forms
  const phoneForm = async (name, product, design, html, title = w('qr.layer')) => {
    const p = await openEditor(browser, { product, width: 360, height: 780 });
    await addTexts(p, design);
    await propsSheet(p, title, html);
    save(name, await freeze(p)); info[name] = p._errors; await p.context().close();
  };
  const sizeFor = (code, max = 76) => fitK(code.n + 8, max);

  // S3 WhatsApp
  { const code = qr(S.wa); const k = sizeFor(code);
    const line = fill('qr.opens.wa', { phone: S.waPhone });
    const f = (bad) => form(
      live({ code: bad ? null : code, k, size: 66, lineHtml: bad ? '' : line }) +
      field({ id: 'wa-n', label: w('qr.wa.number'), input: input({ type: 'tel', dir: 'ltr', mode: 'tel', value: bad ? '0225551234' : S.waPhone, focus: !bad, bad }), help: bad ? '' : w('qr.wa.help'), error: bad ? w('qr.wa.bad') : '' }) +
      field({ id: 'wa-m', label: w('qr.wa.msg'), input: input({ type: 'text', dir: 'auto', max: 120 }), help: w('qr.wa.msgHelp') }) +
      mainBtn('qr.add', bad));
    await phoneForm('qa-s3', 'bizcards', SARA, f(false));
    await phoneForm('qa-s3-error', 'bizcards', SARA, f(true)); }

  // S4 Location
  { const code = qr(S.maps); const k = sizeFor(code);
    await phoneForm('qa-s4', 'invitations', INVITE, form(
      live({ code, k, lineHtml: fill('qr.opens.place', { link: S.maps }) }) +
      field({ id: 'pl-l', label: w('qr.place.link'), input: input({ type: 'url', dir: 'ltr', mode: 'url', value: S.maps, focus: true, max: 2000 }), help: w('qr.place.help') }) +
      mainBtn('qr.add'))); }

  // S5 Contact
  { const code = qr(S.vcard); const k = sizeFor(code);
    await phoneForm('qa-s5', 'bizcards', SARA, form(
      live({ code, k, lineHtml: fill('qr.opens.contact', { phone: S.waPhone }, { name: esc(S.contactName) }) }) +
      `<div class="fill-offer"><button class="btn btn-sm" type="button">${esc(w('qr.contact.fill'))}</button></div>` +
      field({ id: 'ct-n', label: w('qr.contact.name'), input: input({ type: 'text', dir: 'auto', value: S.contactName, max: 60 }) }) +
      field({ id: 'ct-p', label: w('qr.contact.phone'), input: input({ type: 'tel', dir: 'ltr', mode: 'tel', value: S.waPhone, max: 30 }) }) +
      field({ id: 'ct-e', label: w('qr.contact.email'), input: input({ type: 'email', dir: 'ltr', mode: 'email', value: S.contactEmail, focus: true, max: 120 }) }) +
      mainBtn('qr.add'))); }

  // S6 Wi-Fi, password hidden and shown
  { const code = qr(S.wifi); const k = 1.5; // 55.5 px tile here so the warning is in view on the first screen
    const f = (show) => form(
      live({ code, k, lineHtml: fill('qr.opens.wifi', {}, { name: bdi(S.wifiName) }) }) +
      field({ id: 'wf-n', label: w('qr.wifi.name'), input: input({ type: 'text', dir: 'auto', value: S.wifiName, max: 32 }) }) +
      `<div class="field"><label for="wf-p">${esc(w('qr.wifi.pass'))}</label><div class="secret-row"><input id="wf-p" type="${show ? 'text' : 'password'}" dir="ltr" value="${S.wifiPass}" maxlength="63" autocomplete="off" spellcheck="false" autocapitalize="off" aria-describedby="wf-p-h"${show ? ' class="is-focus"' : ''}><button class="btn btn-sm" type="button" aria-pressed="${show}">${esc(w(show ? 'qr.wifi.hide' : 'qr.wifi.show'))}</button></div>${warnRow('qr.wifi.warn').replace('<ul class="check-list">', '<ul class="check-list" style="margin:8px 0 0">')}<p class="help" id="wf-p-h">${esc(w('qr.wifi.passHelp'))}</p></div>` +
      mainBtn('qr.add'), ' tight');
    await phoneForm('qa-s6', 'qrstand', CAFE, f(false));
    await phoneForm('qa-s6-shown', 'qrstand', CAFE, f(true)); }

  // S7 Link: the dense one and the refusal
  { const code = qr(dense); const k = sizeFor(code);
    info.denseBytes = Buffer.byteLength(dense); info.denseModules = code.n;
    await phoneForm('qa-s7', 'qrstand', CAFE, form(
      live({ code, k, lineHtml: fill('qr.opens.link', { link: cut(dense) }) }) +
      field({ id: 'lk-u', label: w('qr.link.url'), input: input({ type: 'url', dir: 'ltr', mode: 'url', value: dense, focus: true, max: 2000 }), help: w('qr.link.help') }) +
      warnRow('qr.check.dense') + mainBtn('qr.add')));
    info.tooLongBytes = Buffer.byteLength(tooLong);
    await phoneForm('qa-s7-long', 'qrstand', CAFE, form(
      live({ code: null, size: 66, lineHtml: '' }) +
      field({ id: 'lk-u', label: w('qr.link.url'), input: input({ type: 'url', dir: 'ltr', mode: 'url', value: tooLong, bad: true, max: 2000 }), help: w('qr.link.help'), error: w('qr.link.long') }) +
      mainBtn('qr.add', true))); }

  // S10 computer: the form docked beside the canvas, the code on the canvas
  { const p = await openEditor(browser, { product: 'bizcards', width: 1366, height: 800 });
    await addTexts(p, SARA, true);
    const code = qr(S.wa); const kDock = fitK(code.n + 8, 120);
    const T = code.n + 8; const side = 104; const mod = side / code.n; // 2.6 cm code on the 9 cm card (40 px a cm)
    await p.evaluate(({ d, n, side, left, top }) => {
      const cv = window.__cv; const mod = side / n; const T = n + 8;
      const white = new fabric.Rect({ left: left, top: top, width: T * mod, height: T * mod, fill: '#fff', selectable: false, evented: false, name: 'qa-zone' });
      const guide = new fabric.Rect({ left: left, top: top, width: T * mod, height: T * mod, fill: 'rgba(0,0,0,0)', stroke: 'rgba(70,74,82,.6)', strokeWidth: 1, strokeDashArray: [2, 3], selectable: false, evented: false, name: 'qa-guide', strokeUniform: true });
      const path = new fabric.Path(d, { fill: '#000', objectCaching: false, name: 'كود QR' });
      cv.add(white); cv.add(path);
      path.set({ scaleX: mod, scaleY: mod });
      // the path's own origin is its first square: place by its bounding box
      path.set({ left: left, top: top }); path.setCoords();
      cv.add(guide); cv.setActiveObject(path); cv.requestRenderAll();
    }, { d: code.path(), n: code.n, side, left: 165, top: 330 });
    await p.click('#zoom-fit'); await p.waitForTimeout(600);
    console.log('s10 objs', JSON.stringify(await p.evaluate(() => window.__cv.getObjects().map((o) => [o.name || o.type, Math.round(o.left), Math.round(o.top), Math.round(o.getScaledWidth()), Math.round(o.getScaledHeight()), o.originX]))));
    console.log('s10 issues', await p.evaluate(() => document.getElementById('check-list').innerText));
    const f = form(
      live({ code, k: kDock, dock: true, size: 120, lineHtml: fill('qr.opens.wa', { phone: S.waPhone }) }) +
      field({ id: 'wa-n', label: w('qr.wa.number'), input: input({ type: 'tel', dir: 'ltr', mode: 'tel', value: S.waPhone, focus: true }), help: w('qr.wa.help') }) +
      field({ id: 'wa-m', label: w('qr.wa.msg'), input: input({ type: 'text', dir: 'auto', max: 120 }), help: w('qr.wa.msgHelp') }) +
      mainBtn('qr.save'));
    await p.evaluate(({ f, title, tool, change }) => {
      document.getElementById('props-title').textContent = title; document.getElementById('props').innerHTML = f;
      const shapes = document.querySelector('.tools .tool[data-flyout="shapes"]');
      shapes.insertAdjacentHTML('afterend', tool);
      const fb = document.getElementById('float-bar'); const sel = [...fb.querySelectorAll('button')].find((b) => /اختار الكل/.test(b.textContent)); if (sel) { ['title', 'aria-label'].forEach((a) => { if (sel.hasAttribute(a)) sel.setAttribute(a, change); }); [...sel.childNodes].forEach((n) => { if (n.nodeType === 3 && n.textContent.trim()) n.textContent = change; }); sel.querySelectorAll('span').forEach((n) => { if (/اختار/.test(n.textContent)) n.textContent = change; }); }
    }, { change: w('qr.change'), f, title: w('qr.layer'), tool: `<button class="tool tool-qr" type="button">${ICON.rail('qr')}<span>${esc(w('more.qr'))}</span></button>` });
    await p.waitForTimeout(300);
    save('qa-s10', await freeze(p)); info.s10 = p._errors; await p.context().close(); }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'qa-used-words.json'), JSON.stringify([...used].sort(), null, 1));
  console.log(JSON.stringify(info));
}

// own server
function up() { return new Promise((r) => http.get(BASE + '/api/products', () => r(true)).on('error', () => r(false))); }
(async () => {
  let srv = null;
  if (!(await up())) { srv = spawn('node', [path.join(__dirname, 'qa-serve.js'), String(PORT)], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 800)); }
  try { await main(); } finally { if (srv) srv.kill(); }
})();
