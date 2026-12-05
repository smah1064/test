// Designer A: the window and page frames of «شوفه في مكانك» (#323), drawn on the REAL pages of a local copy:
// v1-v3 (before, untouched), v4, v4-tabs7, v5, v11, v12, v13, v19, v20, v22a-c, v23, v24, v25.
// Shared window parts: win-shared.js (A). Room drawing and QR panel: b-room.js and b-qr.js (designer B).
// Run: node a-window.js [onlyId]     Output: ../img/<id>-<lang>-<width>.png (deviceScaleFactor 2)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const W = require('./win-shared');
const S = require('./samples.json');
const OUT = path.join(__dirname, '..', 'img');
const ONLY = process.argv[2];
const t = W.t;
const N = (lang, s) => (lang === 'ar' ? s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : s);

// ---------- A's own additions (not window-shared): /design buttons, /product button, in-app sheet ----------
const EXTRA = `
/* /design: the two buttons in one row at the stage's corner (ds-check 1); the row is absolute, the buttons are not. */
.dp-stage .dp-3d-row { position: absolute; bottom: 14px; inset-inline: 14px; display: flex; flex-wrap: wrap; gap: 8px; pointer-events: none; z-index: 2; }
.dp-stage .dp-3d-row .btn { position: static; pointer-events: auto; background: #fff; display: inline-flex; align-items: center; gap: 6px; }
.dp-stage .dp-3d-col { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.dp-stage .dp-3d-col .btn { position: static; min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; background: #fff; }
.dp-stage .ar-sub { margin: 8px 0 0; text-align: center; color: var(--ink-2); font-size: 13px; line-height: 1.5; }
@media (max-width: 820px) { .dp-stage .dp-3d-row .btn { min-height: 44px; } }
/* /product: plain block button under the photo card (ds-check 1), sub-line under it (ds-check 2) */
.pp-pics .ar-pp-btn { margin-top: 10px; min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; }
.pp-pics .ar-sub { margin: 6px 0 0; text-align: center; font-size: 13px; line-height: 1.5; }
/* in-app sheet (ds-check 10): .share-dialog > .box */
.share-dialog .box .ar-how { margin: 0; }
.share-dialog .box .share-link-row .btn, .share-dialog .box > .btn { min-height: 44px; }
.share-dialog .box > .btn-block { margin-top: 4px; }
.share-dialog .box .share-link-row input { min-height: 44px; }
`;
const CUBE = W.CUBE;

async function ctxFor(b, lang, width) {
  const phone = width < 700;
  const ctx = await b.newContext({ viewport: { width, height: phone ? 800 : 768 }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone });
  await W.setLang(ctx, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  PAGEERR', e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource: the server responded with a status of 404/.test(m.text())) console.log('  ERR', m.text()); });
  return { ctx, page };
}
async function extra(page) {
  await W.injectCss(page);
  await page.evaluate((css) => { if (!document.getElementById('ar-a-extra')) { const s = document.createElement('style'); s.id = 'ar-a-extra'; s.textContent = css; document.head.appendChild(s); } }, EXTRA);
}
async function shot(page, id, lang, width, { fullPage = false } = {}) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const file = `${id}-${lang}-${width}.png`;
  const check = await page.evaluate((phone) => {
    const sw = document.documentElement.scrollWidth;
    const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && el.closest('[hidden]') == null; };
    const scope = document.querySelector('#pv:not([hidden]), .share-dialog:not([hidden])') || document;
    const small = !phone ? [] : [...scope.querySelectorAll('button, a.btn, .chip, .side-tab, label.check')].filter(vis).filter((el) => {
      const r = el.getBoundingClientRect();
      if (el.classList.contains('swatch')) return false;
      return r.height < 43.5;
    }).map((el) => (el.textContent || el.getAttribute('aria-label') || el.className).trim().slice(0, 24));
    return { sw, small };
  }, width < 700);
  await page.screenshot({ path: path.join(OUT, file), fullPage });
  console.log(file, 'scrollWidth', check.sw, check.small.length ? 'UNDER44: ' + check.small.join(' | ') : '');
}

// ---------- the window, after ----------
const LINES = {
  poster: { '45x60': [45, 60], '30x40': [30, 40] }, canvas: { '40x60': [40, 60], '30x45': [30, 45], '60x90': [60, 90] },
  canvaswide: { '40x60': [60, 40], '30x45': [45, 30], '60x90': [90, 60] }, calligraphypanel: { '60x120': [60, 120], '40x80': [40, 80] },
};
async function sizeLines(page, lang, product, size) {
  const [w, h] = LINES[product][size];
  await page.waitForTimeout(700); // the 3D has resized to the smaller view
  const c = await W.frontFace(page);
  const cm = (n) => (lang === 'ar' ? `${W.num('ar', n)} سم` : `${n} cm`);
  await W.addSizeLines(page, { corners: c, width: cm(w), height: cm(h), dir: lang === 'ar' ? 'rtl' : 'ltr' });
}
async function strip(page, lang, kind) {
  await page.evaluate(({ text, again }) => {
    document.querySelectorAll('#pv .ar-strip').forEach((n) => n.remove());
    const d = document.createElement('div');
    d.className = 'notice is-neutral ar-strip';
    d.setAttribute('role', 'status');
    d.innerHTML = '<span></span><button type="button" class="btn btn-sm"></button>';
    d.querySelector('span').textContent = text;
    d.querySelector('button').textContent = again;
    document.getElementById('pv-body').after(d);
    const note = document.getElementById('pv-colour-note');
    if (note) note.hidden = true; // the strip already says it (fix round 2)
  }, { text: t(lang, kind === 'ios' ? 'ar.iosAfter' : 'ar.back'), again: t(lang, 'ar.again') });
}
/** The window in its 3D tab with every addition. entry: 'editor' | 'design'. */
async function window3d(page, { entry, lang, product, size, colour, button = 'ar', buttonStyle = 'primary', order = false, lines = true, onlyTabs }) {
  const s = S[product];
  if (entry === 'editor') await W.openEditorWindow(page, { url: `/editor?library=${s.design}&product=${product}&color=${colour}&size=${size}`, tab: '3d' });
  else await W.openDesignWindow(page, { url: s.designPage.replace(/color=[^&]*/, 'color=' + colour).replace(/size=[^&]*/, 'size=' + size), tab: '3d' });
  await W.holdStill(page);
  await extra(page);
  await page.evaluate(() => document.getElementById('pv').classList.add('ar-scroll'));
  await W.addRoomTab(page, { lang });
  if (onlyTabs) await W.onlyTabs(page, onlyTabs);
  await W.addFooter(page, { lang, mode: '3d', button, buttonStyle, order });
  await W.addChoices(page, { product, size, colour, lang });
  await W.addColourNote(page, { lang, product });
  if (lines) await sizeLines(page, lang, product, size);
}

// ---------- in-app sheet ----------
async function sheet(page, { lang, os, editor }) {
  await extra(page);
  await page.evaluate(({ w, editor, link }) => {
    const d = document.createElement('div');
    d.className = 'share-dialog';
    d.id = 'ar-inapp';
    d.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="ar-inapp-title">
      <div class="head"><h3 id="ar-inapp-title"></h3><button class="fly-close" aria-label="">✕</button></div>
      <p class="muted small ar-how"></p>
      ${editor ? '<button type="button" class="btn btn-primary btn-block ar-copy-design"></button>' : '<div class="share-link-row"><input type="text" readonly dir="ltr"><button class="btn btn-primary ar-copy"></button></div>'}
      <button type="button" class="btn btn-block ar-room"><span></span></button>
    </div>`;
    d.querySelector('h3').textContent = w.title;
    d.querySelector('.fly-close').setAttribute('aria-label', w.close);
    // the English words in the Arabic line are isolated (<bdi>) so the sentence keeps its order
    const how = d.querySelector('.ar-how');
    // only the English words are isolated; the quotes stay in the sentence's own direction («…» in Arabic, “…” in English)
    const m = w.how.match(/^(.*?[«“])(Open in browser)([»”].*)$/);
    // R2: the marks and the words are one unit that never breaks, in the page's own direction, with only the English words
    // isolated LTR inside it, so «…» render as every other «…» on the site (opening « at the right in Arabic).
    if (m) {
      const q = document.createElement('span');
      q.dir = document.documentElement.dir || 'ltr';
      q.style.cssText = 'unicode-bidi:isolate;white-space:nowrap';
      const bi = document.createElement('bdi'); bi.dir = 'ltr'; bi.textContent = m[2];
      q.append(m[1].slice(-1), bi, m[3].slice(0, 1));
      how.append(document.createTextNode(m[1].slice(0, -1)), q, document.createTextNode(m[3].slice(1)));
    } else how.textContent = w.how;
    if (editor) d.querySelector('.ar-copy-design').textContent = w.copyDesign;
    else { d.querySelector('input').value = link; d.querySelector('.ar-copy').textContent = w.copy; }
    const room = d.querySelector('.ar-room');
    room.insertAdjacentHTML('afterbegin', w.cube);
    room.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px';
    room.querySelector('span').textContent = w.room;
    document.body.appendChild(d);
  }, {
    editor, link: 'https://ebda3.me/design?id=ph-poster&product=poster&color=black&size=45x60',
    w: { title: t(lang, os === 'ios' ? 'ar.inapp.title' : 'ar.inapp.titleAndroid'), how: t(lang, os === 'ios' ? 'ar.inapp.how' : 'ar.inapp.howAndroid'), copy: t(lang, 'share.copy'), copyDesign: t(lang, 'ar.inapp.copyDesign'), room: t(lang, 'ar.btnRoom'), close: t(lang, 'bar.close'), cube: CUBE },
  });
  if (editor) await page.evaluate(() => { const c = document.querySelector('#ar-inapp .box'); c.style.display = 'flex'; c.style.flexDirection = 'column'; c.style.gap = '12px'; });
  else await page.evaluate(() => { const c = document.querySelector('#ar-inapp .box'); c.style.display = 'flex'; c.style.flexDirection = 'column'; c.style.gap = '4px'; });
}

// ---------- /design and /product page buttons ----------
async function designButtons(page, lang, width = 360) {
  await extra(page);
  await page.evaluate(({ w, phone }) => {
    const stage = document.querySelector('.dp-stage');
    const pv = document.getElementById('dp-preview');
    const b = document.createElement('button');
    b.className = 'btn btn-sm';
    b.id = 'dp-ar';
    b.innerHTML = w.cube + '<span></span>';
    b.querySelector('span').textContent = w.btn;
    const p = document.createElement('p');
    p.className = 'muted small ar-sub';
    p.textContent = w.sub;
    if (phone) {
      // up to 640 px: both out of the picture, under it, two plain block buttons (as /product), then the sub-line
      const col = document.createElement('div');
      col.className = 'dp-3d-col';
      stage.appendChild(col);
      pv.classList.remove('btn-sm'); b.classList.remove('btn-sm');
      pv.classList.add('btn-block'); b.classList.add('btn-block');
      col.append(pv, b);
      stage.appendChild(p);
    } else {
      // computer: one row in the picture's corner, where .dp-3d is today
      const row = document.createElement('div');
      row.className = 'dp-3d-row';
      pv.before(row);
      row.append(pv, b);
    }
  }, { w: { btn: t(lang, width < 641 ? 'ar.btn' : 'ar.btnRoom'), sub: t(lang, 'ar.btnSub'), cube: CUBE }, phone: width < 641 }); // a computer: «شوفه في أوضة»
}
async function productButton(page, lang, opts = {}) {
  const computer = !!opts.computer; // a computer: «شوفه في أوضة» and no sub-line (spec: the line is for phones only; ruling 30a)
  await extra(page);
  await page.evaluate(({ w, computer }) => {
    const card = document.querySelector('.pp-photo');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-block ar-pp-btn';
    b.innerHTML = w.cube + '<span></span>';
    b.querySelector('span').textContent = w.btn;
    const p = document.createElement('p');
    p.className = 'muted small ar-sub';
    p.textContent = w.sub;
    // under the thumbnails (spec 12.7, S10), so the gallery stays with its photo
    const gal = document.getElementById('pp-gallery');
    if (computer) (gal && !gal.hidden ? gal : card).after(b);
    else (gal && !gal.hidden ? gal : card).after(b, p);
  }, { w: { btn: t(lang, computer ? 'ar.btnRoom' : 'ar.btn'), sub: t(lang, 'ar.btnSub'), cube: CUBE }, computer });
}

// ---------- room + QR (v22): B's room drawing and QR panel inside the editor window ----------
async function roomWithQr(page, { lang, product, size, colour, qrState }) {
  const R = require('./b-room');
  const Q = require('./b-qr');
  const flatFile = path.join(__dirname, 'b-flat', product + '.png');
  const flat = 'data:image/png;base64,' + fs.readFileSync(flatFile).toString('base64');
  await page.addStyleTag({ content: fs.readFileSync(path.join(__dirname, 'b-room.css'), 'utf8') + Q.CSS });
  await W.addRoomTab(page, { lang, active: true });
  // room chips (poster family): .side-tabs.pv-sides
  await page.evaluate(({ living, bedroom }) => {
    const sides = document.getElementById('pv-sides');
    sides.hidden = false;
    sides.innerHTML = '';
    for (const [k, label, on] of [['living', living, true], ['bedroom', bedroom, false]]) {
      const b = document.createElement('button');
      b.className = 'side-tab' + (on ? ' active' : '');
      b.textContent = label;
      sides.appendChild(b);
    }
    document.getElementById('pv-models').hidden = true;
  }, { living: t(lang, 'ar.room.living'), bedroom: t(lang, 'ar.room.bedroom') });
  await W.addFooter(page, { lang, mode: 'room', button: null });
  await W.addChoices(page, { product, size, colour, lang });
  await W.addColourNote(page, { lang, product });
  const box = await page.evaluate(() => { const r = document.getElementById('pv-body').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  const panelW = 312; const gap = 20; const pad = 12;
  const roomW = Math.floor(box.w - panelW - gap - pad * 2);
  const capH = 52;
  const roomH = Math.floor(box.h - pad * 2 - capH);
  const svg = R.bRoom({ product, sizeId: size, room: 'living', lang, width: roomW, height: roomH, colour, flat, lines: true });
  const cap = R.caption({ product, sizeId: size, room: 'living', lang });
  const panel = Q.panel({ lang, titleKey: 'ar.qr.title', state: qrState, url: 'https://ebda3.me/editor?share=sample', codePx: 192 });
  await page.evaluate(({ svg, cap, note, panel, roomW, roomH, pad, gap }) => {
    const body = document.getElementById('pv-body');
    [...body.children].forEach((c) => { c.style.display = 'none'; });
    const wrap = document.createElement('div');
    wrap.style.cssText = `position:absolute;inset:0;display:flex;gap:${gap}px;padding:${pad}px;align-items:center;justify-content:center;background:#fff`;
    wrap.innerHTML = `<figure style="margin:0;width:${roomW}px;display:flex;flex-direction:column;gap:6px"><div style="width:${roomW}px;height:${roomH}px;overflow:hidden;border-radius:10px">${svg}</div><figcaption class="muted small" style="line-height:1.5;margin:0">${cap}<br>${note}</figcaption></figure>${panel}`;
    body.appendChild(wrap);
    document.getElementById('pv-hint').textContent = '';
  }, { svg, cap, note: t(lang, 'ar.roomNote'), panel, roomW, roomH, pad, gap });
}

// =====================================================================================================================
const frames = {
  // ---------- before (today's pages, nothing injected) ----------
  async v1(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await W.openEditorWindow(page, { url: '/editor?library=ph-poster&product=poster&color=black', tab: '3d' });
    await W.holdStill(page);
    await shot(page, 'v1', 'ar', 360);
    await ctx.close();
  },
  async v2(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 1366);
    await page.goto(W.BASE + S.poster.designPage, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    await shot(page, 'v2', 'ar', 1366);
    await ctx.close();
  },
  async v3(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await page.goto(W.BASE + '/product?id=canvas', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    await shot(page, 'v3', 'ar', 360);
    await ctx.close();
  },
  // ---------- v4: 3D tab with size lines, the tick, the AR button, the colour note (and the choices row) ----------
  async v4(b) {
    for (const [lang, width, entry, product] of [['ar', 360, 'editor', 'poster'], ['en', 360, 'design', 'canvaswide'], ['ar', 1366, 'editor', 'poster'], ['en', 1366, 'design', 'canvaswide']]) {
      const { ctx, page } = await ctxFor(b, lang, width);
      const s = S[product];
      await window3d(page, { entry, lang, product, size: s.size, colour: s.colour, button: width < 700 ? 'ar' : 'room' }); // a computer has no AR: «شوفه في أوضة»
      await shot(page, 'v4', lang, width);
      await ctx.close();
    }
  },
  // the editor's seven tabs, wrapped at 360 (ds-check 9: draw the wrapped state)
  async v4tabs(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await window3d(page, { entry: 'editor', lang: 'ar', product: 'poster', size: '45x60', colour: 'black' });
    await page.evaluate(() => document.querySelectorAll('#pv .pv-tabs .side-tab').forEach((x) => { x.hidden = false; if (!x.textContent.trim()) x.textContent = x.dataset.pvTab; }));
    await page.waitForTimeout(600);
    await sizeLines(page, 'ar', 'poster', '45x60');
    await shot(page, 'v4-tabs7', 'ar', 360);
    await ctx.close();
  },
  // ---------- v5: loading 40 % ----------
  async v5(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await window3d(page, { entry: 'editor', lang: 'ar', product: 'poster', size: '45x60', colour: 'black' });
    await W.addProgress(page, { lang: 'ar', p: 40 });
    await page.evaluate(() => {
      const bt = document.getElementById('pv-ar');
      bt.setAttribute('aria-busy', 'true');
      bt.querySelector('svg').outerHTML = '<span class="spinner spinner-sm" aria-hidden="true"></span>';
    });
    await shot(page, 'v5', 'ar', 360);
    await ctx.close();
  },
  // ---------- v11: the camera didn't open ----------
  async v11(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await window3d(page, { entry: 'editor', lang: 'ar', product: 'poster', size: '45x60', colour: 'black', button: null, lines: false });
    await page.evaluate(({ text, retry, room, cube }) => {
      const body = document.getElementById('pv-body');
      [...body.children].forEach((c) => { c.style.visibility = 'hidden'; });
      const box = document.createElement('div');
      box.className = 'ar-error';
      box.setAttribute('role', 'alert');
      box.innerHTML = `<p></p><div class="ar-error-btns"><button class="btn btn-primary" data-net-retry></button><button class="btn ar-btn" style="display:inline-flex;align-items:center;gap:8px">${cube}<span></span></button></div>`;
      box.querySelector('p').textContent = text;
      box.querySelector('[data-net-retry]').textContent = retry;
      box.querySelector('.ar-btn span').textContent = room;
      body.appendChild(box);
      document.getElementById('pv-colour-note').hidden = true;
      document.getElementById('pv-lines-wrap').hidden = true;
      document.getElementById('pv-spin-wrap').hidden = true;
      document.getElementById('pv-hint').textContent = '';
      document.getElementById('pv-download').hidden = true; // nothing to save (fix round 7)
    }, { text: t('ar', 'ar.failed'), retry: t('ar', 'net.retry'), room: t('ar', 'ar.btnRoom'), cube: CUBE });
    await shot(page, 'v11', 'ar', 360);
    await ctx.close();
  },
  // ---------- v12: back from the camera (canvas, as v9) ----------
  async v12(b) {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await ctxFor(b, lang, 360);
      await window3d(page, { entry: 'design', lang, product: 'canvas', size: '40x60', colour: 'wrap', lines: false });
      await strip(page, lang, 'back');
      await sizeLines(page, lang, 'canvas', '40x60');
      await shot(page, 'v12', lang, 360);
      if (lang === 'ar') { // a shorter phone (360 x 640): the view keeps 240 px, the window scrolls under it, the footer stays
        await page.setViewportSize({ width: 360, height: 640 });
        await page.waitForTimeout(900);
        await sizeLines(page, lang, 'canvas', '40x60');
        await page.evaluate(() => { const bx = document.querySelector('#pv .pv-box'); bx.scrollTop = 150; });
        await page.waitForTimeout(300);
        await shot(page, 'v12-scrolled', lang, 360);
      }
      await ctx.close();
    }
  },
  // ---------- v13: iPhone, after the tap (our page; Apple's screen is never drawn) ----------
  async v13(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await window3d(page, { entry: 'design', lang: 'ar', product: 'canvas', size: '40x60', colour: 'wrap', lines: false });
    await strip(page, 'ar', 'ios');
    await sizeLines(page, 'ar', 'canvas', '40x60');
    await shot(page, 'v13', 'ar', 360);
    await ctx.close();
  },
  // ---------- v19: in-app sheet on /design (Instagram on iPhone: Safari) ----------
  async v19(b) {
    const { ctx, page } = await ctxFor(b, 'ar', 360);
    await page.goto(W.BASE + S.poster.designPage, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await designButtons(page, 'ar');
    await sheet(page, { lang: 'ar', os: 'ios', editor: false });
    await shot(page, 'v19', 'ar', 360);
    await ctx.close();
  },
  // ---------- v20: in-app sheet in the editor (Android in-app: Chrome) ----------
  async v20(b) {
    for (const lang of ['en', 'ar']) {
      const { ctx, page } = await ctxFor(b, lang, 360);
      await window3d(page, { entry: 'editor', lang, product: 'poster', size: '45x60', colour: 'black' });
      await sheet(page, { lang, os: 'android', editor: true });
      await shot(page, 'v20', lang, 360);
      await ctx.close();
    }
  },
  // ---------- v4-mug440: the mug's 3D tab with 440 ml chosen (spec 12.3): no camera yet, «شوفه في أوضة» + ar.mug440cam ----------
  async v4mug(b) {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await ctxFor(b, lang, 360);
      // no size lines: the 440 ml mug is not measured (ruling 8); the lines tick is not shown for it
      await window3d(page, { entry: 'design', lang, product: 'mug', size: '15oz', colour: 'white', button: 'room', lines: false });
      await page.evaluate((line) => {
        document.getElementById('pv-lines-wrap').hidden = true;
        document.getElementById('pv-spin-wrap').style.flex = '1 1 100%'; // one tick left: it keeps its own line, the buttons share the next
        const p = document.createElement('p');
        p.className = 'muted small ar-added';
        p.id = 'pv-ar-why';
        p.style.cssText = 'flex:1 1 100%;margin:0;order:7;line-height:1.5';
        p.textContent = line;
        document.querySelector('#pv .pv-foot').appendChild(p);
      }, t(lang, 'ar.mug440cam'));
      await shot(page, 'v4-mug440', lang, 360);
      await ctx.close();
    }
  },
  // ---------- v22: editor on a computer, room + QR: make, making, too fast ----------
  async v22(b) {
    for (const [sfx, qrState] of [['a', 'make'], ['b', 'making'], ['c', 'error']]) {
      const { ctx, page } = await ctxFor(b, 'ar', 1366);
      await W.openEditorWindow(page, { url: '/editor?library=ph-poster&product=poster&color=black&size=45x60', tab: '3d' });
      await W.holdStill(page);
      await extra(page);
      await roomWithQr(page, { lang: 'ar', product: 'poster', size: '45x60', colour: 'black', qrState });
      await shot(page, 'v22' + sfx, 'ar', 1366);
      await ctx.close();
    }
  },
  // ---------- v23: /design on a phone, the two buttons ----------
  async v23(b) {
    for (const [lang, width] of [['ar', 360], ['en', 360], ['ar', 1366], ['en', 1366]]) {
      const { ctx, page } = await ctxFor(b, lang, width);
      await page.goto(W.BASE + S.poster.designPage, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await designButtons(page, lang, width);
      await page.evaluate((phone) => window.scrollTo(0, phone ? 70 : 230), width < 700); // 1366: the photo's lower corner in view
      await shot(page, 'v23', lang, width);
      await ctx.close();
    }
  },
  // ---------- v24: /product on a phone, the button under the photo ----------
  async v24(b) {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await ctxFor(b, lang, 360);
      await page.goto(W.BASE + '/product?id=canvas', { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await productButton(page, lang);
      await page.evaluate(() => window.scrollTo(0, 60));
      await shot(page, 'v24', lang, 360);
      await ctx.close();
    }
  },
  // ---------- v1 at 1366 (ruling 30a): today's /product for the poster (as v1-ar-360), the button under the small photos ----------
  async v1pp(b) {
    for (const lang of ['ar', 'en']) {
      const { ctx, page } = await ctxFor(b, lang, 1366);
      const errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(W.BASE + '/product?id=poster', { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await productButton(page, lang, { computer: true });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect(); return { x: Math.round(x.x), y: Math.round(x.y), w: Math.round(x.width), h: Math.round(x.height), b: Math.round(x.bottom) }; };
        const btn = document.querySelector('.ar-pp-btn'); const cs = getComputedStyle(btn);
        return { btn: r(btn), gal: r(document.getElementById('pp-gallery')), photo: r(document.querySelector('.pp-photo')), info: r(document.querySelector('.pp-info') || document.querySelector('.pp-pics')?.nextElementSibling), color: cs.color, bg: cs.backgroundColor, border: cs.borderColor, vh: innerHeight, sw: document.documentElement.scrollWidth };
      });
      console.log('v1pp', lang, JSON.stringify(m), 'console errors:', errs.length, errs.slice(0, 3).join(' | '));
      // at 1366 x 768 the small photos (and so the button) sit below the first view: the page is shown scrolled just
      // enough to see the photo's lower part, the small photos and the button (first view: see notes-A.md)
      await page.evaluate((y) => window.scrollTo(0, y), m.btn.b + 24 - m.vh);
      await shot(page, 'v1', lang, 1366);
      await ctx.close();
    }
  },
  // the one alternative (hand-back only, not approved): the same button in the text column, under the two choices,
  // so it is seen on the first view at 1366 x 768
  async v1alt(b) {
    for (const lang of ['ar', 'en']) {
    const { ctx, page } = await ctxFor(b, lang, 1366);
    await page.goto(W.BASE + '/product?id=poster', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await productButton(page, lang, { computer: true });
    const m = await page.evaluate(() => {
      const btn = document.querySelector('.ar-pp-btn');
      document.querySelector('.pp-info .pp-choices').after(btn);
      btn.style.cssText = 'margin-top:12px;min-height:44px;display:flex;align-items:center;justify-content:center;gap:8px';
      const r = btn.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), vh: innerHeight };
    });
    console.log('v1alt', lang, JSON.stringify(m), 'scrollY', await page.evaluate(() => scrollY));
    await shot(page, 'v1-alt', lang, 1366);
    await ctx.close();
    }
  },
  // ---------- v25: /product window: 3D and room tabs only, choices, «اطلبه بالمقاس ده» ----------
  // /product has no window today: the window is built on /design (same markup, same size) and its picture is laid,
  // as the window, over the real /product page (at 1366 the page shows behind the scrim; at 360 the window is full screen).
  async v25(b) {
    for (const [lang, width] of [['ar', 360], ['en', 360], ['ar', 1366], ['en', 1366]]) {
      const one = await ctxFor(b, lang, width);
      await window3d(one.page, { entry: 'design', lang, product: 'canvas', size: '30x45', colour: 'wrap', button: width < 700 ? 'ar' : 'room', buttonStyle: 'plain', order: true, onlyTabs: ['3d', 'room'] });
      await one.page.evaluate(() => document.fonts.ready);
      const rect = await one.page.evaluate(() => { const r = document.querySelector('#pv .pv-box').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      const png = await one.page.locator('#pv .pv-box').screenshot();
      await one.ctx.close();
      const { ctx, page } = await ctxFor(b, lang, width);
      await page.goto(W.BASE + '/product?id=canvas', { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      await productButton(page, lang);
      await page.evaluate(({ src, rect }) => {
        const m = document.createElement('div');
        m.className = 'pv-modal';
        m.id = 'pv-picture';
        m.style.cssText = 'display:block;padding:0';
        m.innerHTML = `<img alt="" src="${src}" style="position:fixed;left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;border-radius:${rect.w < 700 ? 0 : 18}px;box-shadow:0 20px 60px rgba(0,0,0,.3)">`;
        document.body.appendChild(m);
      }, { src: 'data:image/png;base64,' + png.toString('base64'), rect });
      await shot(page, 'v25', lang, width);
      await ctx.close();
    }
  },
};

(async () => {
  const b = await chromium.launch();
  for (const [id, fn] of Object.entries(frames)) {
    if (ONLY && !ONLY.split(',').includes(id)) continue;
    try { await fn(b); } catch (e) { console.log('FAILED', id, e.message.split('\n')[0]); }
  }
  await b.close();
})();
