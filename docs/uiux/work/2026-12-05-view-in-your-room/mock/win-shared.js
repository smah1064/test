// «شوفه في مكانك» (#323): shared window additions for the mock (designer A, 5 Dec 2026).
// Node module for Playwright scripts. Every function takes a Playwright `page` whose live-preview window (#pv) is open
// (on /design, the editor, or a /product page with the window copied in) and injects the new parts into it.
// The CSS is in win-shared.css next to this file. Words are letter for letter from ux-spec.md section 3.
//
//   const W = require('./win-shared');
//   await W.openDesignWindow(page, { url: '/design?id=ph-poster&product=poster&color=black&size=45x60', lang: 'ar', tab: '3d' });
//   await W.addRoomTab(page, { lang: 'ar', active: false });
//   await W.addFooter(page, { lang: 'ar', mode: '3d', button: 'ar' });
//   await W.addColourNote(page, { lang: 'ar', product: 'poster' });
//   await W.addChoices(page, { product: 'poster', size: '45x60', colour: 'black', lang: 'ar' });
//
// Base URL: process.env.BASE || http://localhost:4487 (designer A's server; B may set BASE to its own).
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:4487';
const CSS = fs.readFileSync(path.join(__dirname, 'win-shared.css'), 'utf8');

// ---------- Words (ux-spec.md section 3; existing keys copied from public/js/i18n.js) ----------
const WORDS = {
  'ar.btn': ['View in your room', 'شوفه في مكانك'],
  'ar.btnRoom': ['See it in a room', 'شوفه في أوضة'],
  'ar.btnSub': ['See your piece at its real size before you order. It\'s made just for you.', 'شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها. بتتعمل مخصوص ليك.'],
  'ar.loading': ['Getting your piece ready at its real size…', 'بنجهّز قطعتك بمقاسها الحقيقي…'], // spec 12.5: no {p}; the percentage is its own <bdi>
  'ar.pct': ['{p}%', '{p}٪'],
  'ar.camera': ['Allow the camera when your browser asks, to see the piece in your room.', 'اسمح بالكاميرا لما المتصفح يسألك، عشان تشوف القطعة في مكانك.'],
  'ar.hint.wall': ['Move your phone slowly and point it at the wall', 'حرّك موبايلك ببطء ووجّهه على الحيطة'],
  'ar.hint.floor': ['Move your phone slowly and point it at the floor', 'حرّك موبايلك ببطء ووجّهه على الأرض'],
  'ar.hint.table': ['Move your phone slowly and point it at the table', 'حرّك موبايلك ببطء ووجّهه على الترابيزة'],
  'ar.placed': ['Drag it to move it. This is its real size.', 'اسحبها بصباعك عشان تحركها. ده مقاسها الحقيقي.'],
  'ar.lost.wall': ['Lost the wall. Point your phone back at it slowly.', 'تهنا عن الحيطة. رجّع الموبايل عليها ببطء.'],
  'ar.lost.floor': ['Lost the floor. Point your phone back at it slowly.', 'تهنا عن الأرض. رجّع الموبايل عليها ببطء.'],
  'ar.lost.table': ['Lost the table. Point your phone back at it slowly.', 'تهنا عن الترابيزة. رجّع الموبايل عليها ببطء.'],
  'ar.hard': ['A plain wall is hard to find. Turn on more light or point at a frame or a switch.', 'الحيطة السادة صعب نلاقيها. نوّر الأوضة أكتر أو وجّه على برواز أو مفتاح نور.'],
  'ar.back': ['Back from the camera. Change the size or colour here and look again.', 'رجعت من الكاميرا. غيّر المقاس أو اللون هنا وبصّ تاني.'],
  'ar.iosAfter': ['When you\'re done, change the size or colour here and look again.', 'لما تخلص، غيّر المقاس أو اللون هنا وبصّ تاني.'],
  'ar.again': ['Look again', 'بصّ تاني'],
  'ar.failed': ['The camera didn\'t open. If your browser asked about the camera, allow it and try again, or see it in a room.', 'الكاميرا مافتحتش. لو المتصفح سألك عن الكاميرا اسمح بيها وجرّب تاني، أو شوفه في أوضة.'],
  'ar.prepFailed': ['We couldn\'t get your piece ready. Try again.', 'معرفناش نجهّز قطعتك. جرّب تاني.'],
  'ar.noAr': ['Your phone can\'t open the camera view for this, so here is a room at the real size.', 'موبايلك مش بيفتح الكاميرا للقطع دي، فرسمنالك أوضة بالمقاس الحقيقي.'],
  'ar.roomNote': ['A drawing at true scale, not a photo of your home.', 'رسم بالمقاس الحقيقي، مش صورة لبيتك.'],
  'ar.inapp.title': ['Open in Safari to see it in your room', 'افتحها في Safari عشان تشوفه في مكانك'],
  'ar.inapp.titleAndroid': ['Open in Chrome to see it in your room', 'افتحها في Chrome عشان تشوفه في مكانك'],
  'ar.inapp.how': ['Tap ⋯ at the top, then “Open in browser”. Or copy the link and paste it there.', 'دوس على ⋯ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك.'],
  'ar.inapp.howAndroid': ['Tap ⋮ at the top, then “Open in browser”. Or copy the link and paste it there.', 'دوس على ⋮ فوق واختار «Open in browser»، أو انسخ الرابط وحطه هناك.'], // spec 12.7
  'ar.inapp.copyDesign': ['Copy a link to your design', 'انسخ رابط تصميمك'],
  'ar.qr.title': ['Scan with your phone to see your piece on your wall', 'امسح الكود بموبايلك وشوف قطعتك على حيطتك'],
  'ar.qr.titleFloor': ['Scan with your phone to see your piece on your floor', 'امسح الكود بموبايلك وشوف قطعتك على الأرض'],
  'ar.qr.titleTable': ['Scan with your phone to see your piece on your table', 'امسح الكود بموبايلك وشوف قطعتك على ترابيزتك'],
  'ar.qr.line': ['Same design, size and colour. A phone that can\'t open the camera view shows a room instead.', 'نفس التصميم والمقاس واللون. الموبايل اللي مش بيفتح الكاميرا هيوريك أوضة بدالها.'],
  'ar.qr.make': ['Make the code', 'اعمل الكود'],
  'ar.qr.makeNote': ['This saves a private link to your design.', 'ده بيحفظ رابط خاص لتصميمك.'],
  'ar.qr.making': ['Making the code…', 'بنعمل الكود…'],
  'ar.colourNote': ['This shows the size and the place. Light changes colours, so check them in «{tab}».', 'ده بيوريك المقاس والمكان. النور بيغيّر الألوان، فشوف الألوان في «{tab}».'],
  'ar.lines': ['Size lines', 'خطوط المقاس'],
  'ar.roomTab': ['In a room', 'في أوضة'],
  'ar.room.living': ['Living room', 'الصالة'],
  'ar.room.bedroom': ['Bedroom', 'أوضة النوم'],
  'ar.room.prayer': ['Prayer corner', 'ركن الصلاة'],
  'ar.room.desk': ['Desk', 'المكتب'],
  'ar.mug440cam': ['The camera view is for the 325 ml mug for now. Choose 325 ml to see it on your table.', 'الكاميرا متاحة لمج الـ ٣٢٥ مل دلوقتي. اختار ٣٢٥ مل عشان تشوفه على ترابيزتك.'], // spec 12.3
  'ar.orderThis': ['Order this size', 'اطلبه بالمقاس ده'],
  'ar.depth': ['4 cm deep', 'عمق ٤ سم'],
  'ar.thick': ['1.8 cm thick', 'سُمك ١٫٨ سم'],
  'ar.roomCaption': ['{product} {size}, drawn to the same scale as the {thing} ({thingSize}).', '{product} {size}، مرسومة بنفس مقياس {thing} ({thingSize}).'],
  // existing keys (public/js/i18n.js), copied
  'msg.network': ['No internet connection. Check your connection and try again.', 'مفيش اتصال بالإنترنت. اتأكد من الاتصال وحاول تاني.'],
  'net.retry': ['Try again', 'جرّب تاني'],
  'share.copy': ['Copy link', 'نسخ الرابط'],
  'share.copied': ['Link copied', 'الرابط اتنسخ'],
  'pv.proof': ['Print colours', 'ألوان الطباعة'],
  'pv.proof.make': ['Final colours', 'الألوان النهائية'],
  'bar.close': ['Close', 'إغلاق'],
  'tooFast': ['Too many tries. Wait a minute and try again.', 'محاولات كتير. استنى دقيقة وجرّب تاني.'],
};
/** A word in a language, with {params} filled in. */
function t(lang, key, params = {}) {
  const pair = WORDS[key];
  if (!pair) throw new Error('No word ' + key);
  let s = pair[lang === 'ar' ? 1 : 0];
  for (const [k, v] of Object.entries(params)) s = s.split('{' + k + '}').join(String(v));
  return s;
}
/** Digits in the page's language (as POD.num: ar-EG for Arabic). */
function num(lang, n) {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { maximumFractionDigits: 1, useGrouping: false }).format(n);
}
// The 16 px outline cube of #dp-preview (design.html:76), for the AR / room button.
const CUBE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>';

async function injectCss(page) {
  const has = await page.evaluate(() => !!document.getElementById('ar-shared-css'));
  if (!has) await page.addStyleTag({ content: CSS }).then((h) => h.evaluate((el) => { el.id = 'ar-shared-css'; }));
}

/** Opens a page with the language set (localStorage pod-lang, as the site keeps it). Call before goto on a new context. */
async function setLang(context, lang) {
  await context.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) {} }, lang);
}

/** /design: opens the page, its live-preview window, and a tab ('real' | '3d' | 'proof'). Waits for the 3D to be ready. */
async function openDesignWindow(page, { url, tab = '3d', spin = true, wait = 4000 }) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForSelector('#dp-preview:not([hidden])');
  await page.waitForTimeout(600);
  await page.click('#dp-preview');
  await page.waitForSelector('#pv:not([hidden])');
  if (!spin) await page.evaluate(() => { document.getElementById('pv-spin').checked = false; });
  if (tab !== 'real') await page.click(`[data-pv-tab="${tab}"]`);
  if (tab === '3d') await waitFor3d(page);
  await page.waitForTimeout(wait);
  await injectCss(page);
}
/** The editor: opens /editor?…, its live-preview window, and a tab. (`#preview-open-m` on phones, `#preview-open` on computers.) */
async function openEditorWindow(page, { url, tab = '3d', spin = true, wait = 4000 }) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const btn = (await page.isVisible('#preview-open-m')) ? '#preview-open-m' : '#preview-open';
  await page.click(btn);
  await page.waitForSelector('#pv:not([hidden])');
  if (!spin) await page.evaluate(() => { document.getElementById('pv-spin').checked = false; });
  if (tab !== 'real') await page.click(`[data-pv-tab="${tab}"]`);
  if (tab === '3d') await waitFor3d(page);
  await page.waitForTimeout(wait);
  await injectCss(page);
}
async function waitFor3d(page) {
  await page.waitForFunction(() => { const c = document.getElementById('pv-3d'); return c && c.__pod3d; }, null, { timeout: 30000 });
  await page.evaluate(() => document.getElementById('pv-3d').__pod3d.ready);
}
/** Stops the 3D's auto-spin and puts the camera on its first view (as the window opens), for still pictures. */
async function holdStill(page) {
  await page.evaluate(() => {
    const d = document.getElementById('pv-3d').__pod3d;
    d.controls.autoRotate = false;
  });
  await page.waitForTimeout(800); // damping settles
}

/** The tab «في أوضة» (one more .side-tab, right after «ثلاثي الأبعاد»). active: it is the open tab (the others lose .active). */
async function addRoomTab(page, { lang, active = false }) {
  await injectCss(page);
  await page.evaluate(({ label, active }) => {
    let tab = document.querySelector('#pv [data-ar-tab="room"]');
    if (!tab) {
      tab = document.createElement('button');
      tab.className = 'side-tab';
      tab.type = 'button';
      tab.dataset.arTab = 'room';
      tab.textContent = label;
      const three = document.querySelector('#pv [data-pv-tab="3d"]');
      three.after(tab);
    }
    if (active) {
      document.querySelectorAll('#pv .pv-tabs .side-tab').forEach((b) => b.classList.remove('active'));
      tab.classList.add('active');
    }
  }, { label: t(lang, 'ar.roomTab'), active });
}
/** Only these tabs stay visible (for /product: ['3d', 'room']). */
async function onlyTabs(page, keep) {
  await page.evaluate((keep) => {
    document.querySelectorAll('#pv .pv-tabs .side-tab').forEach((b) => {
      const id = b.dataset.pvTab || b.dataset.arTab;
      if (!keep.includes(id)) b.hidden = true;
    });
  }, keep);
}

/**
 * The footer. mode '3d': hint + «دوران تلقائي» + «خطوط المقاس» + «حفظ الصورة» + the button;
 * mode 'room': hint + «حفظ الصورة» + the button (no spin, no lines tick).
 * button: 'ar' (ar.btn), 'room' (ar.btnRoom) or null. buttonStyle: 'primary' (window) or 'plain' (/product, where
 * «اطلبه بالمقاس ده» is the primary). order: true adds «اطلبه بالمقاس ده» (/product). hint: replaces #pv-hint's text.
 */
async function addFooter(page, { lang, mode = '3d', button = 'ar', buttonStyle = 'primary', order = false, lines = true, hint }) {
  await injectCss(page);
  await page.evaluate(({ mode, button, buttonStyle, order, lines, hint, w }) => {
    const foot = document.querySelector('#pv .pv-foot');
    foot.querySelectorAll('.ar-added').forEach((n) => n.remove());
    const spin = document.getElementById('pv-spin-wrap');
    spin.hidden = mode !== '3d';
    if (hint != null) document.getElementById('pv-hint').textContent = hint;
    if (mode === '3d') {
      const tick = document.createElement('label');
      tick.className = 'check ar-added';
      tick.id = 'pv-lines-wrap';
      tick.innerHTML = `<input type="checkbox" id="pv-lines" ${lines ? 'checked' : ''}> <span></span>`;
      tick.querySelector('span').textContent = w.lines;
      spin.after(tick);
    }
    if (button) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn ${buttonStyle === 'primary' ? 'btn-primary ' : ''}ar-btn ar-added`;
      b.id = 'pv-ar';
      b.innerHTML = w.cube + '<span></span>';
      b.querySelector('span').textContent = button === 'ar' ? w.btn : w.btnRoom;
      foot.appendChild(b);
    }
    if (order) {
      const a = document.createElement('a');
      a.className = 'btn btn-primary ar-order ar-added';
      a.href = '#';
      a.textContent = w.order;
      foot.appendChild(a);
    }
  }, { mode, button, buttonStyle, order, lines, hint, w: { lines: t(lang, 'ar.lines'), btn: t(lang, 'ar.btn'), btnRoom: t(lang, 'ar.btnRoom'), order: t(lang, 'ar.orderThis'), cube: CUBE } });
}

/**
 * The choices row under the view (between .pv-body / strip / colour note and the footer). Built from the page's own
 * catalogue (POD.loadCatalog) exactly as /design builds #dp-sizes and #dp-colors (design.js:441-464): size chips with
 * POD.sizeNote, colour swatches with the colour's name; one-colour products (mug) show no colour row; one-size,
 * one-colour products (prayermat) show only `note` (a .muted.small line) if given, else no row.
 */
async function addChoices(page, { product, size, colour, lang, note }) {
  await injectCss(page);
  await page.evaluate(async ({ product, size, colour, note, lang }) => {
    const cat = await window.POD.loadCatalog();
    const p = cat.products.find((x) => x.id === product);
    const tr = (o) => (window.POD.tr ? window.POD.tr(o) : (o && typeof o === 'object' ? o[lang] || o.en : o)); // POD.tr: the page's digits
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const t = window.POD_I18N ? window.POD_I18N.t : null;
    const L = { size: lang === 'ar' ? 'المقاس' : 'Size', colour: lang === 'ar' ? 'اللون' : 'Colour' }; // design.size, design.color
    const old = document.getElementById('pv-choices');
    if (old) old.remove();
    const row = document.createElement('div');
    row.className = 'pv-choices';
    row.id = 'pv-choices';
    const parts = [];
    if (p.sizes.length > 1) {
      parts.push(`<div class="field"><label id="pv-size-label">${esc(L.size)}</label><div class="chips" id="pv-sizes" role="group" aria-labelledby="pv-size-label">`
        + p.sizes.map((s) => {
          const on = s.id === size;
          const nt = window.POD.sizeNote(p, s);
          return `<button type="button" class="chip ${on ? 'active' : ''}" aria-pressed="${on}">${esc(tr(s.label))}${nt ? ` <span style="opacity:.7">${esc(nt)}</span>` : ''}</button>`;
        }).join('') + '</div></div>');
    }
    if (p.colors.length > 1) {
      const c = p.colors.find((x) => x.id === colour) || p.colors[0];
      const lab = p.colorLabel ? tr(p.colorLabel) : L.colour;
      parts.push(`<div class="field"><label id="pv-color-label">${esc(lab)}: <span class="muted">${esc(tr(c.name))}</span></label><div class="swatches" id="pv-colors" role="group" aria-labelledby="pv-color-label">`
        + p.colors.map((x) => `<button type="button" class="swatch ${x.id === c.id ? 'active' : ''}${window.POD.luminance(x.hex) > 0.8 ? ' is-light' : ''}" aria-label="${esc(tr(x.name))}" title="${esc(tr(x.name))}" style="background:${esc(x.hex)}"></button>`).join('')
        + '</div></div>');
    }
    if (!parts.length && note) parts.push(`<p class="muted small" style="margin:0">${esc(note)}</p>`);
    if (!parts.length) return;
    row.innerHTML = parts.join('');
    const foot = document.querySelector('#pv .pv-foot');
    foot.before(row);
  }, { product, size, colour, note, lang });
}

/** The colour note under the view (ds-check 13). product 'calligraphypanel' points to «الألوان النهائية», else «ألوان الطباعة». */
async function addColourNote(page, { lang, product }) {
  await injectCss(page);
  const tab = t(lang, product === 'calligraphypanel' ? 'pv.proof.make' : 'pv.proof');
  const [before, after] = t(lang, 'ar.colourNote').split('{tab}');
  await page.evaluate(({ before, after, tab }) => {
    let p = document.getElementById('pv-colour-note');
    if (!p) {
      p = document.createElement('p');
      p.id = 'pv-colour-note';
      p.className = 'muted small pv-colour-note';
    }
    p.textContent = before;
    const b = document.createElement('b');
    b.textContent = tab;
    p.append(b, document.createTextNode(after));
    const anchor = document.getElementById('pv-choices') || document.querySelector('#pv .pv-foot');
    anchor.before(p);
  }, { before, after, tab });
}

/** N4: the loading state over the view: spinner kept; line 1 the sentence (ar.loading without {p}); line 2 the bar with
 * the percentage in its own <bdi> at the bar's inline-end (fix round). Size lines are hidden while loading. */
async function addProgress(page, { lang, p }) {
  await injectCss(page);
  const sentence = t(lang, 'ar.loading');
  const pct = t(lang, 'ar.pct', { p: num(lang, p) }); // «٤٠٪» / "40%"
  await page.evaluate(({ sentence, pct, p }) => {
    const body = document.getElementById('pv-body');
    body.classList.add('ar-is-loading');
    let box = document.getElementById('ar-loading');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ar-loading';
      box.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;background:rgba(246,247,249,.86);z-index:4';
      box.innerHTML = '<div class="pv-loading ar-loading" role="status"><div class="spinner"></div><div class="ar-loading-text"></div><div class="ar-progress-row"><div class="ar-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></div><bdi class="ar-pct"></bdi></div></div>';
      body.appendChild(box);
    }
    box.querySelector('.ar-loading-text').textContent = sentence;
    box.querySelector('.ar-pct').textContent = pct;
    const bar = box.querySelector('.ar-progress');
    bar.setAttribute('aria-valuenow', String(p));
    bar.querySelector('span').style.cssText = `width:${p}%;transition:none`;
  }, { sentence, pct, p });
}

/**
 * Size lines over .pv-body (ds-check 7). Corners in .pv-body's own CSS pixels: { tl, tr, br, bl } each [x, y]
 * (the piece's front face as seen). width/height: label texts (e.g. '٤٥ سم'). The width line runs under the bottom edge,
 * the height line beside the inline-end edge (left in Arabic, right in English), each `gap` px off the piece.
 */
async function addSizeLines(page, { corners, width, height, dir = 'rtl', gap = 18 }) {
  await injectCss(page);
  await page.evaluate(({ c, width, height, dir, gap }) => {
    const body = document.getElementById('pv-body');
    body.querySelectorAll('.ar-lines').forEach((n) => n.remove());
    const box = document.createElement('div');
    box.className = 'ar-lines';
    box.setAttribute('aria-hidden', 'true');
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
    const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const mul = (a, k) => [a[0] * k, a[1] * k];
    const unit = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
    // bottom edge, pushed down (perpendicular, away from the centre)
    const centre = mul(add(add(c.tl, c.tr), add(c.br, c.bl)), 0.25);
    const off = (p, q) => { const d = unit(sub(q, p)); let n = [-d[1], d[0]]; const mid = mul(add(p, q), 0.5); if ((mid[0] - centre[0]) * n[0] + (mid[1] - centre[1]) * n[1] < 0) n = mul(n, -1); return n; };
    const seg = (p, q) => { const n = off(p, q); const a = add(p, mul(n, gap)); const b = add(q, mul(n, gap)); const tk = 6; const ta = [add(a, mul(n, -tk / 2)), add(a, mul(n, tk / 2))]; const tb = [add(b, mul(n, -tk / 2)), add(b, mul(n, tk / 2))]; return { a, b, ta, tb, n }; };
    const W = seg(c.bl, c.br);
    const sideEnd = dir === 'rtl' ? [c.tl, c.bl] : [c.tr, c.br];
    const H = seg(sideEnd[0], sideEnd[1]);
    const path = (s) => `M${s.a[0]},${s.a[1]}L${s.b[0]},${s.b[1]}M${s.ta[0][0]},${s.ta[0][1]}L${s.ta[1][0]},${s.ta[1][1]}M${s.tb[0][0]},${s.tb[0][1]}L${s.tb[1][0]},${s.tb[1][1]}`;
    const d = path(W) + path(H);
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><path class="under" d="${d}"/><path class="line" d="${d}"/></svg>`;
    const pill = (s, text) => {
      const el = document.createElement('span');
      el.className = 'ar-pill';
      const bdi = document.createElement('bdi');
      bdi.textContent = text;
      el.appendChild(bdi);
      box.appendChild(el);
      // QA S3: a line shorter than its pill + 16 px would be hidden by the pill: the pill moves off the line, outward
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      const pw = el.offsetWidth; const ph = el.offsetHeight;
      const along = Math.abs((s.b[0] - s.a[0]) / (len || 1)) > 0.7 ? pw : ph; // the pill's extent along the line
      let m = mul(add(s.a, s.b), 0.5);
      if (len < along + 16) { const across = Math.abs(s.n[0]) > 0.7 ? pw : ph; m = add(m, mul(s.n, across / 2 + 6)); }
      el.style.left = m[0] + 'px';
      el.style.top = m[1] + 'px';
    };
    pill(W, width);
    pill(H, height);
    body.appendChild(box);
  }, { c: corners, width, height, dir, gap });
}

/**
 * Projects the 3D piece's front face to .pv-body pixels (the real model's corners through the real camera):
 * returns { tl, tr, br, bl }. Uses the window's own debug handle (#pv-3d.__pod3d, preview3d.js:3134).
 * Front = the face nearest the camera (largest z in the piece's own frame).
 */
async function frontFace(page) {
  return page.evaluate(() => {
    const d = document.getElementById('pv-3d').__pod3d;
    const { camera, scene } = d;
    const el = document.getElementById('pv-3d');
    const body = document.getElementById('pv-body').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // the piece: the scene child with the most meshes
    let piece = null; let best = -1;
    scene.children.forEach((o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n++; }); if (n > best && !o.isLight) { best = n; piece = o; } });
    const V = camera.position.constructor;
    // the piece's own box (without its turn): turn it straight for a moment
    const keep = piece.quaternion.clone();
    piece.quaternion.identity();
    piece.updateMatrixWorld(true);
    let min = new V(Infinity, Infinity, Infinity); let max = new V(-Infinity, -Infinity, -Infinity);
    piece.traverse((c) => {
      if (!c.isMesh || !c.geometry) return;
      c.geometry.computeBoundingBox();
      const bb = c.geometry.boundingBox;
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
        const p = new V(x, y, z).applyMatrix4(c.matrixWorld).sub(piece.position);
        min.min(p); max.max(p);
      }
    });
    piece.quaternion.copy(keep);
    piece.updateMatrixWorld(true);
    const z = max.z;
    const pts = { tl: [min.x, max.y], tr: [max.x, max.y], br: [max.x, min.y], bl: [min.x, min.y] };
    const out = {};
    for (const [k, [x, y]] of Object.entries(pts)) {
      const p = new V(x, y, z).applyQuaternion(piece.quaternion).add(piece.position);
      p.project(camera);
      out[k] = [(p.x + 1) / 2 * r.width + (r.left - body.left), (1 - p.y) / 2 * r.height + (r.top - body.top)];
    }
    return out;
  });
}

module.exports = { BASE, WORDS, t, num, CUBE, injectCss, setLang, openDesignWindow, openEditorWindow, waitFor3d, holdStill, addRoomTab, onlyTabs, addFooter, addChoices, addColourNote, addProgress, addSizeLines, frontFace };
