const P = require('./d-parts.js'); const L = P.L;
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
const T = (en, ar, lang) => (lang === 'ar' ? ar : en);
// builds the views of the one-picture card inside the page: the team traces the name and the logo (dark pixels of the picture itself)
const BUILD = async ({ src, lang }) => {
  const im = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const W = im.width, H = im.height, mkc = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const art = mkc(); art.getContext('2d').drawImage(im, 0, 0);
  const d = art.getContext('2d').getImageData(0, 0, W, H);
  const mk = mkc(), mx = mk.getContext('2d'), md = mx.createImageData(W, H);
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const dark = d.data[i] < 110 && d.data[i + 1] < 110 && d.data[i + 2] < 125; const inName = lang === 'ar' ? (x > 540 && y > 170 && y < 305) : (x > 420 && y > 100 && y < 245); if (dark && inName) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const pad = 10; window.__rect = [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
  mx.fillStyle = '#000'; mx.fillRect(...window.__rect); mx.beginPath(); mx.arc(246, 246, 120, 0, 7); mx.fill(); // the whole logo disc shines
  const ring = (ctx, col, r) => { const t = mkc(), x = t.getContext('2d'); for (let a = 0; a < 16; a++) x.drawImage(mk, Math.cos(a / 16 * 6.283) * r, Math.sin(a / 16 * 6.283) * r); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out'; x.drawImage(mk, 0, 0); ctx.drawImage(t, 0, 0); };
  const only = mkc(), ox = only.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, W, H);
  { const t = mkc(), x = t.getContext('2d'); x.drawImage(mk, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#6b2fb3'; x.fillRect(0, 0, W, H); ox.drawImage(t, 0, 0); }
  const over = mkc(), vx = over.getContext('2d'); vx.drawImage(art, 0, 0); ring(vx, '#fff', 6); ring(vx, '#6b2fb3', 3.6);
  { const t = mkc(), x = t.getContext('2d'); x.fillStyle = 'rgba(107,47,179,.16)'; x.fillRect(0, 0, W, H); x.strokeStyle = '#6b2fb3'; x.lineWidth = 3.6; for (let q = -H; q < W + H; q += 13) { x.beginPath(); x.moveTo(q, H); x.lineTo(q + H, 0); x.stroke(); } x.globalCompositeOperation = 'destination-in'; x.drawImage(mk, 0, 0); vx.drawImage(t, 0, 0); }
  const mu = document.createElement('canvas'); mu.width = 640; mu.height = 440; const m = mu.getContext('2d'); m.fillStyle = '#e8eaee'; m.fillRect(0, 0, 640, 440);
  m.save(); m.shadowColor = 'rgba(0,0,0,.28)'; m.shadowBlur = 24; m.shadowOffsetY = 10; m.fillStyle = '#f7f4ec'; m.fillRect(100, 110, 440, 269); m.restore(); m.drawImage(art, 24, 24, W - 48, H - 48, 100, 110, 440, 269);
  return { art: art.toDataURL('image/png'), only: only.toDataURL('image/png'), over: over.toDataURL('image/png'), mock: mu.toDataURL('image/jpeg', .9) };
};
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const cardB64 = 'data:image/png;base64,' + L.fs.readFileSync(L.path.join(L.HERE, `d-card-${lang}.png`)).toString('base64');
    for (const fr of ['a', 'b', 'c']) {
      const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 }); page.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });
      const V = await page.evaluate(BUILD, { src: cardB64, lang }).catch(() => null) || null;
      let views = V;
      if (!views) { await page.goto(L.BASE + '/'); views = await page.evaluate(BUILD, { src: cardB64, lang }); }
      const proof = { proofHash: 'h2', version: 2, process: 'paper', copies: 100, product: { name: { ar: 'كروت شخصية', en: 'Business cards' }, colorLabel: { ar: 'الورق', en: 'Paper' } }, color: { name: { ar: 'أبيض مطفي', en: 'Matte white' } }, size: {},
        sides: [{ id: 'front', name: { ar: 'الوش الأمامي', en: 'Front' }, previewUrl: views.mock, artworkUrl: views.art, bleedIn: 0.08, widthIn: 3.543, heightIn: 2.165, safeIn: 0.12 }], preflight: { status: 'pass', checks: [] } };
      const note = T('We placed the gloss on the name and the logo, not the photo, as you asked.', 'حطّينا اللمعة على الاسم واللوجو، من غير الصورة، زي ما طلبت.', lang);
      await page.route('**/api/orders/x**', (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
      await page.route('**/api/proofs/**', (r) => {
        if (r.request().method() === 'POST') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, status: 'changes_requested' }) });
        return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ proof, order: { id: 'x', number: 1003 }, item: { position: 1, productName: proof.product.name }, status: 'awaiting_approval', note }) });
      });
      await page.goto(`${L.BASE}/proof?t=tok2`, { waitUntil: 'networkidle' }); await page.waitForSelector('.proof-side'); await page.waitForTimeout(800);
      await P.inject(page);
      await page.addStyleTag({ content: '.gloss-proof .proof-art-box.gloss-art{overflow:hidden;aspect-ratio:1140/720;height:auto;display:flex;align-items:center;justify-content:center}.gloss-proof .proof-art-box img{width:100%;height:100%;max-height:none;object-fit:contain}' });
      const txt = { gl: T('3D raised gloss', 'لمعة بارزة 3D', lang), glv: T('Front', 'الأمام', lang), lam: T('Lamination', 'السلوفان', lang), lamv: T('Matte (included)', 'مط (داخل في السعر)', lang), title: T('Gloss proof', 'بروفة اللمعة', lang), art: T('Artwork', 'التصميم', lang), only: T('Gloss only', 'اللمعة بس', lang), over: T('Gloss over the artwork', 'اللمعة فوق التصميم', lang),
        guide: T('The preview is a guide, not an exact replica. Fine details, small text and the amount of gloss may look different.', 'المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وكمية اللمعة ممكن يبانوا مختلفين.', lang),
        ok: T("I've previewed the design and the gloss, and I approve where the gloss goes.", 'شفت التصميم واللمعة في المعاينة ووافقت على مكان اللمعة.', lang), need: T('Tick the second box to confirm where the gloss goes.', 'علّم على المربع التاني علشان تأكد مكان اللمعة.', lang) };
      await page.evaluate(({ V, txt, fr, note, f7, sideName }) => {
        const fs = document.querySelector('.proof-side'), v = V;
        { const leaf = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.textContent.includes(note.slice(0, 20))).pop(); const host = leaf ? (leaf.closest('.pf-box, blockquote, p, div') || leaf) : null; const line = document.createElement('p'); line.className = 'gloss-wait small'; line.style.cssText = 'margin:8px 0;color:var(--ink-2)'; line.textContent = f7; if (host) host.after(line); }
        { const h = document.createElement('h3'); h.className = 'side-name'; h.textContent = sideName; fs.prepend(h); }
        const pic = (cap, src) => `<div class="proof-pic"><span class="proof-cap">${cap}</span><div class="proof-art-box gloss-art"><img src="${src}" alt="${cap}"></div></div>`;
        const g = document.createElement('div'); g.className = 'gloss-proof'; g.innerHTML = `<h4>${txt.title}</h4><div class="proof-pics">${pic(txt.art, v.art)}${pic(txt.only, v.only)}${pic(txt.over, v.over)}</div><p class="muted small">${txt.guide}</p>`;
        fs.querySelector('figcaption').before(g);
        const first = document.querySelector('.approve-check'); const box = document.createElement('div'); box.className = 'approve-box'; first.before(box); box.appendChild(first);
        const second = document.createElement('label'); second.className = 'approve-check'; second.htmlFor = 'ok2'; second.innerHTML = `<input type="checkbox" id="ok2"><span>${txt.ok}</span>`; box.appendChild(second);
        const dl = document.querySelector('.proof-spec'); [[txt.gl, txt.glv], [txt.lam, txt.lamv]].forEach(([k, x]) => dl.insertAdjacentHTML('beforeend', `<div><dt>${k}</dt><dd>${x}</dd></div>`));
        first.querySelector('input').checked = true;
        if (fr === 'a') second.querySelector('input').checked = true;
        const fe = document.getElementById('form-err'); if (fe) { box.after(fe); if (fr === 'b') fe.textContent = txt.need; }
      }, { V: views, txt, fr, note, f7: T('Your order goes to the printer or workshop after you approve the proof.', 'الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.', lang), sideName: T('Front', 'الوش الأمامي', lang) });
      if (fr === 'a') { await page.waitForTimeout(400); await L.save(page, `t05a-proof-${lang}-360`, { fullPage: true }); 
        const ys = await page.evaluate(() => { const t = (q, o) => Math.max(0, Math.round(document.querySelector(q).getBoundingClientRect().top + scrollY - o)); const h = document.documentElement.scrollHeight; return [0, t('.proof-side', 14), t('.gloss-proof h4', 16), t('.approve-box', 150)].map((y) => Math.min(y, h - 780)); });
        for (let i = 0; i < 4; i++) await L.save(page, `t05a-${i + 1}-${lang}-360`, { fullPage: true, clip: { x: 0, y: ys[i], width: 360, height: 780 } }); }
      if (fr === 'b') { await page.evaluate(() => { const e = document.querySelector('.approve-box'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200); }); await page.waitForTimeout(300); await L.save(page, `t05b-second-tick-empty-${lang}-360`); }
      if (fr === 'c') {
        await page.click('[data-act="reject"]'); await page.waitForTimeout(400);
        await page.fill('#comment', T('The name only, without the logo.', 'الاسم بس من غير اللوجو.', lang));
        await page.evaluate(() => { const e = document.querySelector('#reject-form'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 160); }); await page.waitForTimeout(300);
        await L.save(page, `t05c-ask-change-${lang}-360`);
        await page.click('#reject-form button[type=submit]'); await page.waitForTimeout(900);
        await page.evaluate((x) => { document.querySelector('#done h2').textContent = x; window.scrollTo(0, 0); }, T('We got your request. Our team will change the gloss and send you a new proof.', 'وصل طلبك. فريقنا هيعدّل اللمعة ويبعتلك بروفة جديدة.', lang));
        await L.save(page, `t05d-thanks-${lang}-360`);
      }
      await page.context().close();
    }
  }
  await b.close();
})();
