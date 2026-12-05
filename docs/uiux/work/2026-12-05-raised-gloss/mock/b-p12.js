// Picture 12: the proof page (bizcards, both sides), built from the real proof.html with the order data mocked.
const L = require('./b-lib');
const langs = process.argv[2] ? [process.argv[2]] : ['en', 'ar'];
const T = (en, ar, lang) => (lang === 'ar' ? ar : en);
// in the editor page: the three views for the side now showing (data URLs)
async function views(page) {
  return page.evaluate(async () => {
    const k = 1.5, E = window.__editor, c = E.canvas, R = E.rects(E.st.side), bl = R.bleed, Tr = R.trim;
    E.st.issueObjs = new Set(); c.discardActiveObject();
    const objs = c.getObjects(); const clips = objs.map((o) => o.clipPath); objs.forEach((o) => { o.clipPath = null; o.dirty = true; });
    const bgI = c.backgroundImage, ovI = c.overlayImage, vt = c.viewportTransform.slice(); c.backgroundImage = null; c.overlayImage = null; c.setViewportTransform([1, 0, 0, 1, 0, 0]); E.st.exporting = true;
    const art = c.toCanvasElement(k, { left: bl.x, top: bl.y, width: bl.w, height: bl.h });
    c.backgroundImage = bgI; c.overlayImage = ovI; c.setViewportTransform(vt); E.st.exporting = false;
    objs.forEach((o, i) => { o.clipPath = clips[i]; o.dirty = true; });
    const W = art.width, H = art.height, ox = (Tr.x - bl.x) * k, oy = (Tr.y - bl.y) * k;
    const mk = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = G.glossMask(['name', 'logo'], k); });
    const hatch = (ctx) => { // violet hatch inside the mask only
      const t = document.createElement('canvas'); t.width = W; t.height = H; const x = t.getContext('2d');
      x.drawImage(mk, ox, oy); x.globalCompositeOperation = 'source-in';
      x.fillStyle = 'rgba(107,47,179,.16)'; x.fillRect(0, 0, W, H); x.strokeStyle = '#6b2fb3'; x.lineWidth = 3.6;
      for (let d = -H; d < W + H; d += 13) { x.beginPath(); x.moveTo(d, H); x.lineTo(d + H, 0); x.stroke(); }
      ctx.drawImage(t, 0, 0);
    };
    const ring = (ctx, col, r) => { // outline round the mask
      const t = document.createElement('canvas'); t.width = W; t.height = H; const x = t.getContext('2d');
      for (let a = 0; a < 16; a++) x.drawImage(mk, ox + Math.cos(a / 16 * 6.283) * r, oy + Math.sin(a / 16 * 6.283) * r);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'destination-out'; x.drawImage(mk, ox, oy); ctx.drawImage(t, 0, 0);
    };
    const mkc = () => { const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; return c2; };
    const only = mkc(), ox2 = only.getContext('2d'); ox2.fillStyle = '#fff'; ox2.fillRect(0, 0, W, H);
    { const t = mkc(), x = t.getContext('2d'); x.drawImage(mk, ox, oy); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#6b2fb3'; x.fillRect(0, 0, W, H); ox2.drawImage(t, 0, 0); }
    const over = mkc(), vx = over.getContext('2d'); vx.drawImage(art, 0, 0); ring(vx, '#fff', 6); ring(vx, '#6b2fb3', 3.6); hatch(vx);
    // the mock-up: the card on a soft desk with a shadow
    const mu = document.createElement('canvas'); mu.width = 640; mu.height = 440; const m = mu.getContext('2d');
    m.fillStyle = '#e8eaee'; m.fillRect(0, 0, 640, 440); const cw = 440, ch = cw * Tr.h / Tr.w;
    m.save(); m.shadowColor = 'rgba(0,0,0,.28)'; m.shadowBlur = 24; m.shadowOffsetY = 10; m.fillStyle = '#f7f4ec'; m.fillRect(100, 110, cw, ch); m.restore();
    m.drawImage(art, ox, oy, Tr.w * k, Tr.h * k, 100, 110, cw, ch);
    return { art: art.toDataURL('image/png'), only: only.toDataURL('image/png'), over: over.toDataURL('image/png'), mock: mu.toDataURL('image/jpeg', .9), W, H, trimW: Tr.w, trimH: Tr.h, bleedU: Tr.x - bl.x };
  });
}
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    // ---- 1. draw the two sides in the editor
    const ed = await L.newPage(b, { lang, w: 1366, h: 768, dsf: 1 });
    await L.openEditor(ed, 'bizcards');
    await ed.addStyleTag({ content: L.CSS });
    await ed.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    const V = {};
    await L.addCard(ed, lang, 'front'); await ed.waitForTimeout(300); V.front = await views(ed);
    await ed.evaluate(() => [...document.querySelectorAll('#side-tabs .side-tab')][1].click()); await ed.waitForTimeout(900);
    await L.addCard(ed, lang, 'back'); await ed.waitForTimeout(300); V.back = await views(ed);
    await ed.context().close();
    // ---- 2. the real proof page with mocked data
    const page = await L.newPage(b, { lang, w: 1366, h: 768, dsf: 1 });
    const side = (id, nm, v) => ({ id, name: nm, previewUrl: v.mock, artworkUrl: v.art, bleedIn: 0.08, widthIn: 3.543, heightIn: 2.165, safeIn: 0.12 });
    const proof = {
      proofHash: 'h1', version: 1, process: 'paper', copies: 100,
      product: { name: { ar: 'كروت شخصية', en: 'Business cards' }, colorLabel: { ar: 'الورق', en: 'Paper' } },
      color: { name: { ar: 'مطفي', en: 'Matte' } }, size: {},
      sides: [side('front', { ar: 'الوش الأمامي', en: 'Front' }, V.front), side('back', { ar: 'الوش الخلفي', en: 'Back' }, V.back)],
      preflight: { status: 'pass', checks: [] },
    };
    await page.route('**/api/proofs/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ proof, order: { number: 1042 }, item: { position: 1, productName: proof.product.name }, status: 'awaiting_approval' }) }));
    await page.goto(`${L.BASE}/proof.html?t=tok1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.proof-side'); await page.waitForTimeout(800);
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') }).catch(() => {});
    const txt = { gl: T('3D raised gloss', 'لمعة بارزة 3D', lang), glv: T('Both sides', 'الوجهين', lang), lam: T('Lamination', 'السلوفان', lang), lamv: T('Matte (included)', 'مط (داخل في السعر)', lang), title: T('Gloss proof', 'بروفة اللمعة', lang), art: T('Artwork', 'التصميم', lang), only: T('Gloss only', 'اللمعة بس', lang), over: T('Gloss over the artwork', 'اللمعة فوق التصميم', lang),
      note: T('The preview is a guide, not an exact replica. Fine details, small text and the amount of gloss may look different.', 'المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وكمية اللمعة ممكن يبانوا مختلفين.', lang),
      ok: T("I've previewed the design and the gloss, and I approve where the gloss goes.", 'شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة.', lang) };
    await page.evaluate(({ V, txt }) => {
      const sides = [V.front, V.back];
      document.querySelectorAll('.proof-side').forEach((fs, i) => {
        const v = sides[i];
        const pic = (cap, src) => `<div class="proof-pic"><span class="proof-cap">${cap}</span><div class="proof-art-box gloss-art"><img src="${src}" alt="${cap}"></div></div>`;
        const g = document.createElement('div'); g.className = 'gloss-proof';
        g.innerHTML = `<h4>${txt.title}</h4><div class="proof-pics">${pic(txt.art, v.art)}${pic(txt.only, v.only)}${pic(txt.over, v.over)}</div><p class="muted small">${txt.note}</p>`;
        fs.querySelector('figcaption').before(g);
      });
      const first = document.querySelector('.approve-check');
      const box = document.createElement('div'); box.className = 'approve-box'; first.before(box); box.appendChild(first);
      const second = document.createElement('label'); second.className = 'approve-check'; second.htmlFor = 'ok2';
      second.innerHTML = `<input type="checkbox" id="ok2"><span>${txt.ok}</span>`; box.appendChild(second);
      const dl = document.querySelector('.proof-spec');
      [[txt.gl, txt.glv], [txt.lam, txt.lamv]].forEach(([k, v]) => dl.insertAdjacentHTML('beforeend', `<div><dt>${k}</dt><dd>${v}</dd></div>`));
      document.querySelectorAll('.proof-side').forEach((fs, i) => { const nm = fs.querySelector('figcaption strong').textContent; fs.insertAdjacentHTML('afterbegin', `<p class="side-name">${nm}</p>`); });
      first.querySelector('input').checked = true; second.querySelector('input').checked = true;
      const fe = document.getElementById('form-err'); if (fe) box.after(fe);
      window.scrollTo(0, 0);
    }, { V, txt });
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.documentElement.scrollHeight }));
    console.log(lang, 'page', JSON.stringify(m));
    await L.save(page, `g12-proof-${lang}-1366`, { fullPage: true });
    await page.context().close();
  }
  await b.close();
})();
