/* In-page helpers for the B pictures. Injected by Playwright (addScriptTag); nothing here ships to the site. */
(function () {
  const AR = document.documentElement.lang === 'ar';
  const E = () => window.__editor;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => POD.num(n);
  const money = (n) => POD.money(n);
  // Wording: ux-spec section 5, letter for letter. [en, ar]
  const S = {
    name: ['3D raised gloss', 'لمعة بارزة 3D'], sub: ['Raised spot UV', 'سبوت يو في بارز'],
    help: ['A clear raised shine you can feel, only on the parts you choose: a name, a logo or a border.', 'لمعة شفافة بارزة بتحسّها بإيدك، على الأجزاء اللي تختارها بس: اسم أو لوجو أو إطار.'],
    none: ['No gloss', 'من غير لمعة'], front: ['Front', 'الأمام'], back: ['Back', 'الخلف'], both: ['Both sides', 'الوجهين'], cover: ['Cover', 'الغلاف'],
    days: ['Produced for you. Raised gloss adds about {days}.', 'بينتج مخصوص ليك، واللمعة البارزة بتزوّد حوالي {days}.'],
    days3: ['3 working days', '٣ أيام شغل'],
    why: ['The shine shows best, and sticks best, on a matte surface.', 'اللمعة بتبان وبتلزق أحسن على السطح المط.'],
    tag: ['Not with gloss', 'مش مع اللمعة'],
    included: ['Matte lamination is included in the price.', 'السلوفان المط داخل في السعر.'],
    print: ['Print', 'طباعة'], layer: ['Gloss', 'لمعة'], layerName: ['{side} gloss', 'لمعة {side}'],
    printNote: ['Gloss is on for the {side}. Tap Gloss to choose what shines.', 'اللمعة شغالة على {side}. دوس لمعة عشان تختار إيه اللي يلمع.'],
    layerNote: ['Tap any word, shape or logo to make it shine. Your print stays visible underneath.', 'دوس على أي كلمة أو شكل أو لوجو عشان يلمع. الطباعة بتفضل ظاهرة تحتها.'],
    follows: ['The gloss follows a word if you change or move it.', 'اللمعة بتمشي مع الكلمة لو غيّرتها أو حرّكتها.'],
    only: ['Gloss-only shape', 'شكل لمعة بس'],
    meter: ['Gloss covers {pct}% of the {side}', 'اللمعة على {pct}٪ من {side}'],
    ok: ['Good', 'تمام'], warnTag: ['A lot of gloss', 'لمعة كتير'],
    warnMsg: ['A lot of gloss: the cards can stick together. Use less.', 'لمعة كتير: الكروت ممكن تلزق في بعض. قلّلها.'],
    legend: ['No gloss here', 'ممنوع اللمعة هنا'], edge: ['Edge', 'حافة'], fold: ['Fold', 'طيّة'],
    noSide: ["This side can't take gloss: {why}.", 'الوش ده مش بياخد لمعة: {why}.'], whyInside: ['it is an inside page', 'هو صفحة داخلية'],
    checkFold: ['{name} is on the fold. Keep {mm} mm on each side of the fold free of gloss.', '{name} على الطيّة. سيب {mm} مم من كل ناحية من الطيّة من غير لمعة.'],
    stopOne: ['One thing about the gloss on the {side} must be fixed before you add to cart.', 'في حاجة واحدة في اللمعة على {side} لازم تتصلّح قبل ما تضيف للسلة.'],
    pvTab: ['Gloss', 'اللمعة'], vArt: ['Artwork', 'التصميم'], vOnly: ['Gloss only', 'اللمعة بس'], vOver: ['Gloss over the artwork', 'اللمعة فوق التصميم'],
    pvNote: ['The preview is a guide, not an exact replica. Fine details, small text and the amount of gloss may look different.', 'المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وكمية اللمعة ممكن يبانوا مختلفين.'],
    pvTurn: ['Turn the card to see the shine.', 'لفّ الكارت عشان تشوف اللمعة.'],
    proofTitle: ['Gloss proof', 'بروفة اللمعة'],
    proofOk: ["I've previewed the design and the gloss, and I approve where the gloss goes.", 'شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة.'],
    cardFront: ['Front', 'الأمام'], cardBack: ['Back', 'الخلف'],
  };
  Object.assign(S, {
    sFront: ['front', 'الوش الأمامي'], sBack: ['back', 'الوش الخلفي'], sCover: ['cover', 'الغلاف'],
    checkFold: ['{name} is on the fold. Keep {mm} mm next to the fold free of gloss.', '{name} على الطيّة. سيب {mm} مم جنب الطيّة من غير لمعة.'],
    whyInside: ['it is the inside page', 'ده الوش اللي من جوه'],
    whyPaperBiz: ["Glossy white and kraft don't work with gloss: the shine shows best, and sticks best, on a matte surface.", 'الأبيض اللامع والكرافت مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط.'],
    whyPaperFold: ["Pearl shimmer and kraft don't work with gloss: the shine shows best, and sticks best, on a matte surface.", 'اللؤلؤي والكرافت مش مع اللمعة: اللمعة بتبان وبتلزق أحسن على السطح المط.'],
    big: ['Printers advise against big solid gloss areas ({w} × {h} mm). Split it up or add a pattern.', 'المطابع بتنصح تتجنّب مساحات اللمعة الكبيرة المصمتة ({w} × {h} مم). قسّمها أو اعمل فيها شكل.'],
    foldLegend: ['Fold: no gloss', 'طيّة: ممنوع اللمعة'],
    otherSide: ['This side is fine · check: {sides}', 'الوجه ده تمام · راجع: {sides}'],
    only: ['Gloss-only shape', 'شكل لمعة بس'],
  });
  const t = (k, p = {}) => { let s = S[k][AR ? 1 : 0]; for (const x in p) s = s.replace('{' + x + '}', p[x]); return s; };

  // ---- canvas geometry ----
  const geo = () => {
    const e = E(), c = e.canvas, z = c.getZoom(), R = e.rects(e.st.side), sd = e.st.product.sides.find((s) => s.id === e.st.side) || {};
    const unitsPerMm = R.trim.w / (sd.printWidthIn * 25.4);
    return { c, z, R, mm: unitsPerMm * z, upm: unitsPerMm };
  };
  const box = (o) => { const r = o.getBoundingRect(true, true); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

  const svgNS = 'http://www.w3.org/2000/svg';
  const SPARK = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 6.2 3.8 10 5 6.2 6.2 5 10 3.8 6.2 0 5 3.8 3.8Z" fill="#6b2fb3"/></svg>';
  const NOINK = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.6 8.4 8.4 1.6" stroke="#6b2fb3" stroke-width="1.3" stroke-linecap="round"/></svg>';

  /**
   * The overlay on the canvas: edge band, fold band, gloss tint with outline, gloss marks, zone labels.
   * Everything is placed from the canvas's own zoom, so it sits on the elements at the real scale.
   * cfg: { edge:true, fold:{side:'left'|'right', mm:6}, tints:[{x,y,w,h (scene units), shape:'rect'|'circle'|'frame', t:mm for frame, noink, mark}], labels:[{text,x,y,rot}] }
   */
  function overlay(cfg) {
    const g = geo(), { c, z, R, mm } = g, T = R.trim, S_ = R.safe;
    const cont = c.wrapperEl; let ov = cont.querySelector('.gloss-ov'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.className = 'gloss-ov'; ov.style.width = c.getWidth() + 'px'; ov.style.height = c.getHeight() + 'px';
    const P = (v) => v * z;
    let svg = `<svg width="${c.getWidth()}" height="${c.getHeight()}"><defs>
      <pattern id="gv" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5.5" height="5.5" fill="rgba(107,47,179,.16)"/><rect width="1.5" height="5.5" fill="#6b2fb3"/></pattern>
      <pattern id="gn" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1" height="6" fill="rgba(70,74,82,.6)"/></pattern></defs>`;
    const pathRect = (r) => `M${P(r.x)} ${P(r.y)}h${P(r.w)}v${P(r.h)}h${-P(r.w)}z`;
    const marks = [];
    const labels = [];
    // edge band: trim to safe line (the product's own), not on the fold side
    if (cfg.edge) {
      let inner = S_;
      if (cfg.fold) { const l = cfg.fold.side === 'left'; inner = { x: l ? T.x : S_.x, y: S_.y, w: l ? S_.x + S_.w - T.x : T.x + T.w - S_.x, h: S_.h }; }
      svg += `<path d="${pathRect(T)}${pathRect(inner)}" fill="url(#gn)" fill-rule="evenodd"/>`;
    }
    let foldPx = 0;
    if (cfg.fold) {
      const w = cfg.fold.mm * g.upm; const left = cfg.fold.side === 'left';
      const fb = { x: left ? T.x : T.x + T.w - w, y: T.y, w, h: T.h };
      foldPx = P(w);
      // one look (ds-check addendum 1): the card's own colour under a flat #e3e6ec at 85% (hides the safe line and print-edge dashes there), a dash-dot fold line on the trim side
      svg += `<rect x="${P(fb.x) - (left ? 2 : 0)}" y="${P(fb.y) - 2}" width="${P(fb.w) + 2}" height="${P(fb.h) + 4}" fill="${cfg.fold.under || '#f7f4ec'}"/>`;
      svg += `<rect x="${P(fb.x)}" y="${P(fb.y)}" width="${P(fb.w)}" height="${P(fb.h)}" fill="rgba(227,230,236,.85)"/>`;
      const fx = left ? T.x : T.x + T.w;
      svg += `<line x1="${P(fx)}" y1="${P(fb.y)}" x2="${P(fx)}" y2="${P(fb.y + fb.h)}" stroke="#4a5160" stroke-width="1.5" stroke-dasharray="8 3 2 3" stroke-linecap="butt"/>`;
      if (cfg.fold.red) svg += `<rect x="${P(fb.x)}" y="${P(fb.y)}" width="${P(fb.w)}" height="${P(fb.h)}" fill="none" stroke="rgba(224,49,49,.95)" stroke-width="2" stroke-dasharray="4 3"/>`;
      labels.push({ text: t('fold'), x: fb.x + fb.w / 2, y: T.y + T.h * (cfg.fold.labelAt || .72), rot: true });
    }
    for (const it of cfg.tints || []) {
      let shape = '';
      if (it.shape === 'circle') {
        const r = it.w / 2, cx = it.x + r, cy = it.y + it.h / 2;
        shape += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(r)}" fill="url(#gv)"/>`;
        shape += `<circle cx="${P(cx)}" cy="${P(cy)}" r="${P(r)}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3.5"/><circle cx="${P(cx)}" cy="${P(cy)}" r="${P(r)}" fill="none" stroke="#6b2fb3" stroke-width="1.5"/>`;
      } else if (it.shape === 'frame') {
        const th = (it.t || 1.2) * g.upm; const o = { x: it.x, y: it.y, w: it.w, h: it.h }; const inn = { x: it.x + th, y: it.y + th, w: it.w - 2 * th, h: it.h - 2 * th };
        shape += `<path d="${pathRect(o)}${pathRect(inn)}" fill="url(#gv)" fill-rule="evenodd"/>`;
        shape += `<path d="${pathRect(o)}${pathRect(inn)}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3.5"/><path d="${pathRect(o)}${pathRect(inn)}" fill="none" stroke="#6b2fb3" stroke-width="1.5"/>`;
      } else if (it.shape === 'path') {
        const m = it.m.map((v, i) => (i < 4 ? v * z : v * z)); const tr = `matrix(${m.join(' ')}) translate(${-it.off[0]} ${-it.off[1]})`;
        shape += `<path d="${it.d}" transform="${tr}" fill="url(#gv)"/><path d="${it.d}" transform="${tr}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="${3.5 / z}"/><path d="${it.d}" transform="${tr}" fill="none" stroke="#6b2fb3" stroke-width="${1.5 / z}"/>`;
      } else {
        shape += `<rect x="${P(it.x)}" y="${P(it.y)}" width="${P(it.w)}" height="${P(it.h)}" rx="3" fill="url(#gv)"/>`;
        shape += `<rect x="${P(it.x)}" y="${P(it.y)}" width="${P(it.w)}" height="${P(it.h)}" rx="3" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3.5"/><rect x="${P(it.x)}" y="${P(it.y)}" width="${P(it.w)}" height="${P(it.h)}" rx="3" fill="none" stroke="#6b2fb3" stroke-width="1.5"/>`;
      }
      svg += shape;
      if (it.mark !== false && P(it.w) >= 28) {
        if (it.shape === 'circle') { const r = it.w / 2, k = Math.SQRT1_2; marks.push({ x: P(it.x + r - r * k), y: P(it.y + it.h / 2 - r * k), noink: it.noink }); } else marks.push({ x: P(it.x), y: P(it.y), noink: it.noink });
      }
    }
    svg += '</svg>';
    ov.innerHTML = svg;
    for (const m of marks) { const d = document.createElement('span'); d.className = 'gloss-mark'; d.style.left = m.x - 8 + 'px'; d.style.top = m.y - 8 + 'px'; d.innerHTML = m.noink ? NOINK : SPARK; ov.appendChild(d); }
    if (cfg.edge && cfg.edgeLabel) labels.push({ text: t('edge'), x: cfg.edgeLabel.x, y: cfg.edgeLabel.y });
    for (const l of [...labels, ...(cfg.labels || [])]) { const d = document.createElement('span'); d.className = 'zone-label' + (l.rot ? ' rot' : ''); d.textContent = l.text; d.style.left = P(l.x) + 'px'; d.style.top = P(l.y) + 'px'; ov.appendChild(d); }
    cont.appendChild(ov);
    return { zoom: z, pxPerMm: mm, foldPx, edgePx: (R.safe.x - T.x) * z };
  }

  function pathTint(o) { const m = o.calcTransformMatrix(); return { shape: 'path', d: o.path.map((c) => c.join(' ')).join(' '), m, off: [o.pathOffset.x, o.pathOffset.y] }; }
  function ghost(a) { a = .5; const e = E(); e.canvas.getObjects().forEach((o) => { if (o.name !== '__cropper') o.set('opacity', a); }); e.canvas.requestRenderAll(); }

  // ---- panel pieces ----
  const chipsHtml = (list) => list.map((c) => `<button type="button" class="chip${c.active ? ' active' : ''}${c.off ? ' gloss-off' : ''}"${c.off ? ' aria-disabled="true"' : ''}>${esc(c.label)}${c.price ? ` <span style="opacity:.7">+${esc(money(c.price))}</span>` : ''}${c.off ? ` <span class="gloss-tag">${esc(t('tag'))}</span>` : ''}</button>`).join('');
  function optionField(cfg) {
    // cfg: { choices:[{k,price,active}], why:true, included:bool, help:true }
    const host = document.getElementById('prod-options');
    const f = document.createElement('div'); f.className = 'field gloss-field'; f.id = 'gloss-field';
    const list = [{ label: t('none'), active: !cfg.on }, ...cfg.choices.map((c) => ({ label: t(c.k), price: c.price, active: c.active }))];
    f.innerHTML = `<label>${esc(t('name'))}</label><span class="gloss-sub">${esc(t('sub'))}</span>
      <div class="chips">${chipsHtml(list)}</div>
      ${cfg.help ? `<p class="muted small" style="margin:6px 0 0;line-height:1.5;color:var(--ink-2)">${esc(t('help'))}</p>` : ''}
      ${cfg.on ? `<p class="gloss-days">${esc(t('days', { days: '\u0001' })).replace('\u0001', '<b>' + esc(t('days3')) + '</b>')}</p>` : ''}`;
    host.appendChild(f); return f;
  }
  function greyLamination() {
    document.querySelectorAll('#prod-options .chip[data-choice]').forEach((b) => {
      const id = b.dataset.choice; const keep = id === 'matte';
      b.classList.toggle('active', keep); b.classList.remove('gloss-off'); b.removeAttribute('aria-disabled');
      if (keep) { [...b.children].forEach((c) => { if (/[+]|\u0660-\u0669|\d/.test(c.textContent) && c.children.length === 0) c.remove(); }); } else { b.classList.add('gloss-off'); b.setAttribute('aria-disabled', 'true'); b.insertAdjacentHTML('beforeend', ` <span class="gloss-tag">${esc(t('tag'))}</span>`); }
    });
  }
  function greySwatches(ids) {
    document.querySelectorAll('#swatches .swatch').forEach((b) => { const off = ids.includes(b.dataset.color); b.classList.toggle('gloss-off', off); if (off) { b.setAttribute('aria-disabled', 'true'); b.title += ' · ' + t('tag'); b.setAttribute('aria-label', b.title); } });
  }
  function addWhyAfter(el, withIncluded) {
    const p = document.createElement('p'); p.className = 'gloss-why'; p.setAttribute('role', 'status'); p.textContent = t('why');
    el.after(p); if (withIncluded) { const q = document.createElement('p'); q.className = 'gloss-why'; q.textContent = t('included'); p.after(q); }
    return p;
  }
  function methodField(cfg) {
    const f = document.getElementById('method-field'); f.hidden = false;
    // the switch and the meter sit right under the option row, so the three gloss things stay together
    let sec = document.getElementById('gloss-layer-sec');
    if (!sec) { sec = document.createElement('div'); sec.className = 'field'; sec.id = 'gloss-layer-sec'; const anchor = document.getElementById('gloss-field'); if (anchor) anchor.after(sec); else document.getElementById('sec-check').before(sec); }
    sec.appendChild(f); f.style.marginBottom = '12px';
    f.querySelector('label').textContent = t('layerName', { side: AR ? cfg.sideName : cfg.sideName.charAt(0).toUpperCase() + cfg.sideName.slice(1) });
    document.getElementById('method-chips').innerHTML = [['print', t('print')], ['gloss', t('layer')]].map(([k, l]) => `<button type="button" class="chip${cfg.layer === k ? ' active' : ''}" aria-pressed="${cfg.layer === k}">${esc(l)}</button>`).join('');
    const n = document.getElementById('method-note');
    n.style.color = 'var(--ink-2)'; n.style.fontSize = '13px';
    n.innerHTML = cfg.layer === 'gloss' ? `${esc(t('layerNote'))} ${esc(t('follows'))}` : esc(t('printNote', { side: cfg.sideName }));
  }
  function meterHtml(cfg) {
    // cfg: { pct, level:'ok'|'warn'|'stop', side, warnAt, stopAt }
    const lv = cfg.level;
    const tag = { ok: t('ok'), warn: t('warnTag'), stop: t('warnTag') }[lv];
    return `<div class="gloss-meter ${lv === 'ok' ? '' : lv}" role="group"><div class="gm-row"><span class="gm-text">${esc(t('meter', { pct: num(cfg.pct), side: cfg.side }))}</span><span class="gm-tag ${lv === 'ok' ? '' : lv}">${esc(tag)}</span></div>
      <div class="gm-track"><i class="gm-fill ${lv === 'ok' ? '' : lv}" style="width:${cfg.pct}%"></i><b class="gm-tick" style="inset-inline-start:${cfg.warnAt}%"></b><b class="gm-tick" style="inset-inline-start:${cfg.stopAt}%"></b></div>
      ${lv === 'warn' ? `<p class="gm-msg">${esc(t('warnMsg'))}</p>` : ''}</div>`;
  }
  function meterSection(cfg) {
    let sec = document.getElementById('gloss-layer-sec');
    if (!sec) { sec = document.createElement('div'); sec.className = 'field'; sec.id = 'gloss-layer-sec'; const anchor = document.getElementById('gloss-field'); if (anchor) anchor.after(sec); else document.getElementById('sec-check').before(sec); }
    const d = document.createElement('div'); d.id = 'gloss-meter-sec'; d.innerHTML = meterHtml(cfg); sec.appendChild(d); return d;
  }
  function legend(fold) {
    const l = document.getElementById('check-legend');
    l.insertAdjacentHTML('beforeend', `<li><i class="lg lg-gloss"></i>${esc(t('layer'))}</li><li><i class="lg lg-nogloss"></i>${esc(t('legend'))}</li>${fold ? `<li><i class="lg lg-fold"></i>${esc(t('foldLegend'))}</li>` : ''}`);
  }
  function chip(level, html) { const c = document.getElementById('check-chip'); c.className = 'check-chip ' + level; c.innerHTML = html; }
  function checkList(items) { document.getElementById('check-list').innerHTML = items.map((i) => `<li class="${i.level}"><span>${i.level === 'error' ? '⛔' : i.level === 'warn' ? '⚠' : '✓'}</span><span>${esc(i.text)}</span></li>`).join(''); }
  function clean() { const e = E(); e.st.guides = null; ['sample-note', 'stage-hint', 'start-here'].forEach((id) => { const x = document.getElementById(id); if (x) x.hidden = true, x.style.display = 'none'; }); }
  function setPrice(n) { document.querySelectorAll('.price-line .amount, #top-price, .amount').forEach((e) => { if (/[\d\u0660-\u0669]/.test(e.textContent) && e.closest('.panel-foot')) e.textContent = money(n); }); }
  window.G = { setPrice, pathTint, t, S, esc, num, money, geo, box, overlay, ghost, optionField, greyLamination, greySwatches, addWhyAfter, methodField, meterHtml, meterSection, legend, chip, checkList, clean, AR };
})();

// ---- preview + proof helpers (second part) ----
(function () {
  const { t, esc } = window.G;
  /** The raster of the glossy parts (name, logo, border), solid black on transparent, T.w*k by T.h*k. */
  window.G.glossMask = function (names, k) {
    // The glossed objects drawn alone, with the same call that draws the artwork, so the mask sits on the print exactly.
    const E = window.__editor, g = window.G.geo(), T = g.R.trim, K = window.__card, c = E.canvas;
    const objs = c.getObjects(); const keep = names.map((n) => K[n]);
    const vis = objs.map((o) => o.visible), clips = objs.map((o) => o.clipPath);
    const bgI = c.backgroundImage, ovI = c.overlayImage, vt = c.viewportTransform.slice();
    objs.forEach((o) => { o.visible = keep.includes(o); o.clipPath = null; o.dirty = true; });
    c.backgroundImage = null; c.overlayImage = null; c.setViewportTransform([1, 0, 0, 1, 0, 0]); E.st.exporting = true;
    const el = c.toCanvasElement(k, { left: T.x, top: T.y, width: T.w, height: T.h });
    c.backgroundImage = bgI; c.overlayImage = ovI; c.setViewportTransform(vt); E.st.exporting = false;
    objs.forEach((o, i) => { o.visible = vis[i]; o.clipPath = clips[i]; o.dirty = true; });
    const cv = document.createElement('canvas'); cv.width = el.width; cv.height = el.height; const cx = cv.getContext('2d');
    cx.drawImage(el, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'source-over';
    // the gloss-only border (4.6 mm in, 1.2 mm thick)
    const inset = 4.6 * g.upm * k, th = 1.2 * g.upm * k; cx.fillStyle = '#000'; cx.beginPath(); cx.rect(inset, inset, cv.width - 2 * inset, cv.height - 2 * inset); cx.rect(inset + th, inset + th, cv.width - 2 * (inset + th), cv.height - 2 * (inset + th)); cx.fill('evenodd');
    return cv.toDataURL('image/png');
  };
  function homography(src, dst) { // 4 points each -> 3x3 (array of 9), solving 8 equations
    const A = [], b = [];
    for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    const n = 8; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
    const h = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * h[c]; h[i] = s / A[i][i]; }
    return [...h, 1];
  }
  /**
   * The gloss layer over a card picture. quad = [[x,y]x4] (tl, tr, br, bl) in page px; mask = glossMask url.
   * mode: 'only' (white card + hatched gloss), 'over' (artwork kept, hatch + outline over it), 'sheen' (raised shine, 3D)
   */
  window.G.cardLayer = function ({ quad, mask, mode, W, H, host, sheenAt = .55 }) {
    const h = homography([[0, 0], [W, 0], [W, H], [0, H]], quad);
    const m3 = `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,${h[8]})`;
    const d = document.createElement('div'); d.className = 'gloss-card-layer'; d.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;transform:${m3};pointer-events:none;z-index:2147483000;`;
    const id = 'gl' + Math.random().toString(36).slice(2, 6);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><defs>
      <pattern id="${id}v" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5.5" height="5.5" fill="rgba(107,47,179,.16)"/><rect width="1.5" height="5.5" fill="#6b2fb3"/></pattern>
      <mask id="${id}m" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><image href="${mask}" width="${W}" height="${H}"/></mask>
      <filter id="${id}o" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="d"/><feComposite in="d" in2="SourceAlpha" operator="out" result="ring"/><feFlood flood-color="#6b2fb3"/><feComposite in2="ring" operator="in" result="vr"/><feMorphology in="SourceAlpha" operator="dilate" radius="2.1" result="d2"/><feComposite in="d2" in2="d" operator="out" result="halo"/><feFlood flood-color="#fff" flood-opacity=".95"/><feComposite in2="halo" operator="in" result="wr"/><feMerge><feMergeNode in="wr"/><feMergeNode in="vr"/></feMerge></filter>
      <filter id="${id}s" x="-6%" y="-6%" width="112%" height="112%"><feOffset in="SourceAlpha" dx="1.2" dy="1.5" result="o1"/><feGaussianBlur in="o1" stdDeviation=".9" result="b1"/><feFlood flood-color="#000" flood-opacity=".38"/><feComposite in2="b1" operator="in" result="shadow"/>
        <feMorphology in="SourceAlpha" operator="dilate" radius=".7" result="dl"/><feComposite in="dl" in2="SourceAlpha" operator="out" result="edge"/><feFlood flood-color="#000" flood-opacity=".22"/><feComposite in2="edge" operator="in" result="edgeD"/>
        <feOffset in="SourceAlpha" dx="1.5" dy="1.7" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="rim"/><feFlood flood-color="#fff" flood-opacity="1"/><feComposite in2="rim" operator="in" result="rimW"/>
        <feMerge><feMergeNode in="shadow"/><feMergeNode in="edgeD"/><feMergeNode in="rimW"/></feMerge></filter>
      <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${W * (sheenAt - .30)}" y1="0" x2="${W * (sheenAt + .20)}" y2="${H}"><stop offset=".22" stop-color="#fff" stop-opacity="0"/><stop offset=".44" stop-color="#fff" stop-opacity=".42"/><stop offset=".56" stop-color="#fff" stop-opacity=".42"/><stop offset=".78" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
    if (mode === 'only') svg += `<rect width="${W}" height="${H}" fill="#fff"/><g mask="url(#${id}m)"><rect width="${W}" height="${H}" fill="url(#${id}v)"/></g><image href="${mask}" width="${W}" height="${H}" filter="url(#${id}o)"/>`;
    if (mode === 'over') svg += `<g mask="url(#${id}m)"><rect width="${W}" height="${H}" fill="url(#${id}v)"/></g><image href="${mask}" width="${W}" height="${H}" filter="url(#${id}o)"/>`;
    if (mode === 'sheen') {
      // ds-check addendum 3: the colours stay 100%; a rim (top-left) and a soft shadow (bottom-right) on every glossed shape, one white band at 30 deg from vertical, 8% of the card's width, centred at 58%
      const u = 1.3, bw = W * .08, cx0 = W * .58, cy0 = H / 2, ca = Math.cos(Math.PI / 6), sa = Math.sin(Math.PI / 6);
      svg = svg.replace('</defs>', `<filter id="${id}r" x="-4%" y="-4%" width="108%" height="108%"><feOffset in="SourceAlpha" dx="${u}" dy="${u}" result="sh"/><feComposite in="SourceAlpha" in2="sh" operator="out" result="rim"/><feFlood flood-color="#fff" flood-opacity=".9"/><feComposite in2="rim" operator="in" result="rimW"/>
        <feGaussianBlur in="sh" stdDeviation=".4" result="sb"/><feComposite in="sb" in2="SourceAlpha" operator="out" result="so"/><feFlood flood-color="#000" flood-opacity=".15"/><feComposite in2="so" operator="in" result="shd"/><feMerge><feMergeNode in="shd"/><feMergeNode in="rimW"/></feMerge></filter>
        <linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="${cx0 - bw / 2 * ca}" y1="${cy0 - bw / 2 * sa}" x2="${cx0 + bw / 2 * ca}" y2="${cy0 + bw / 2 * sa}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="${W * .2 - bw / 2 * ca}" y1="${cy0 - bw / 2 * sa}" x2="${W * .2 + bw / 2 * ca}" y2="${cy0 + bw / 2 * sa}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`);
      svg += `<image href="${mask}" width="${W}" height="${H}" filter="url(#${id}r)"/><g mask="url(#${id}m)"><rect width="${W}" height="${H}" fill="url(#${id}b)"/><rect width="${W}" height="${H}" fill="url(#${id}c)"/></g>`;
    }
    svg += '</svg>'; d.innerHTML = svg; (host || document.body).appendChild(d); return d;
  };
})();
