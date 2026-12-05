// h5: the mixed card. Front = the team's side (one picture, uploaded card), back = hers (built shapes).
// a = sheet (help + helpSides), b = front tab (printNote in the pill's slot), c = back tab (pill, tint, meter), d = reset toast. 360 AR/EN; a/b also at 1366.
const W_ = +(process.argv[4] || 360); process.env.VW = String(W_); process.env.VH = W_ < 500 ? '780' : '768';
const B = require('./h-build.js'); const H = require('./h-parts.js'); const { L, T } = H;
const ATX = require(L.OLD + '/a-text.js'); const path = require('path');
const which = process.argv[2] || 'abcd'; const langs = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : ['ar', 'en'];
const FIX = 'body.editor-page.gloss-page .toast-action{min-height:44px;min-width:44px;white-space:nowrap;flex:none}';
const BACK = { ar: 'الوش الخلفي', en: 'back' };
async function prep(lang) {
  const R = await B.build(lang); const { p } = R; p.errors = [];
  await p.evaluate(() => { const c = __editor.canvas; c.getObjects().slice().forEach((o) => c.remove(o)); c.discardActiveObject(); c.requestRenderAll(); });
  await L.uploadCard(p, lang);
  await p.evaluate(() => document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()));
  await H.P.inject(p); await p.addScriptTag({ path: path.join(L.OLD, 'a-parts.js') });
  await p.addStyleTag({ content: H.COUNTER_CSS + FIX });
  await p.evaluate(() => { { const tr = document.getElementById('toast-root'); if (tr) tr.innerHTML = ''; } });
  return R;
}
const clearToast = (p) => p.evaluate(() => { const tr = document.getElementById('toast-root'); if (tr) tr.innerHTML = ''; });
async function chooseBoth(p) { await p.evaluate(() => document.querySelector('.gloss-chip[data-choice=both]').click()); await p.waitForTimeout(800); await clearToast(p); }
async function noPill(p) { await p.evaluate(() => { const gn = document.getElementById('gloss-note'); if (gn) { gn.hidden = true; gn.style.display = 'none'; } const e = document.getElementById('method-pill'); if (e) { e.hidden = true; e.style.display = 'none'; } }); }
async function teamSideNote(p, t) { await p.evaluate((t) => { const m = document.querySelector('[data-method]'); const f = m && m.closest('.field'); if (!f) return; f.innerHTML = '<p class="gt-help" role="status" style="margin:0">' + t + '</p>'; }, t); }
(async () => {
  for (const lang of langs) {
    const X = T[lang], W2 = H.P.W2[lang], A = ATX[lang];
    const wide = W_ >= 500;
    if (which.includes('a')) {
      const R = await prep(lang); const { p } = R;
      await chooseBoth(p);
      if (!wide) { await p.evaluate(() => document.querySelector('#ed-prod').click()); await p.waitForTimeout(700); }
      await H.teamGroup(p, lang, { text: { ar: 'الاسم واللوجو بس، من غير الصورة.', en: 'The name and the logo only, not the photo.' }[lang], count: 'none', sides: X.front });
      await H.setPrice(p, 480); await H.fitCard(p);
      await p.evaluate(() => { const sc = document.querySelector('.panel-scroll'); sc.style.scrollBehavior = 'auto'; sc.scrollTop += document.getElementById('gt-field').getBoundingClientRect().top - sc.getBoundingClientRect().top - 2; });
      if (wide) await teamSideNote(p, W2.printNote);
      await p.waitForTimeout(1500); if (wide) await H.teamChip(p, lang); await p.waitForTimeout(400);
      console.log(lang, 'a', JSON.stringify(await p.evaluate(() => ({ help: [...document.querySelectorAll('.gt-help')].map((e) => e.textContent), hs: document.documentElement.scrollWidth > innerWidth }))));
      await L.save(p, `h5a-mixed-sheet-${lang}-${W_}`); await R.c.close(); await R.b.close();
    }
    if (which.includes('b')) {
      const R = await prep(lang); const { p } = R;
      await chooseBoth(p); await H.setPrice(p, 480); await p.waitForTimeout(1800); await noPill(p);
      await p.evaluate(({ t }) => { let p_ = document.querySelector('.gloss-inside-note'); if (!p_) { p_ = document.createElement('p'); p_.className = 'gloss-inside-note'; p_.setAttribute('role', 'status'); document.querySelector('.stage-wrap').appendChild(p_); }
        p_.hidden = false; p_.textContent = t; document.getElementById('check-chip').style.top = '66px'; }, { t: W2.printNote });
      await H.teamChip(p, lang); await H.fitCard(p);
      if (wide) {
        await H.teamGroup(p, lang, { text: { ar: 'الاسم واللوجو بس، من غير الصورة.', en: 'The name and the logo only, not the photo.' }[lang], count: 'none', sides: X.front });
        await teamSideNote(p, W2.printNote);
        await p.evaluate(() => { const sc = document.querySelector('.panel-scroll'); sc.style.scrollBehavior = 'auto'; sc.scrollTop += document.getElementById('gt-field').getBoundingClientRect().top - sc.getBoundingClientRect().top - 2; });
        await p.evaluate((t) => { document.querySelectorAll('.gloss-inside-note').forEach((n) => n.remove()); const sw = document.querySelector('.stage-wrap'), c = document.getElementById('check-chip');
          const n = document.createElement('p'); n.id = 'gt-desk-line'; n.setAttribute('role', 'status'); n.textContent = t;
          n.style.cssText = 'position:absolute;z-index:4;margin:0;left:' + Math.round(c.getBoundingClientRect().left - sw.getBoundingClientRect().left + 6) + 'px;width:440px;font-size:13px;line-height:1.5;color:var(--ink-2);top:' + Math.round(c.getBoundingClientRect().bottom - sw.getBoundingClientRect().top + 8) + 'px'; sw.appendChild(n); }, W2.printNote);
        await p.waitForTimeout(400); await H.teamChip(p, lang);
        await p.evaluate(() => { const n = document.getElementById('gt-desk-line'), c = document.getElementById('check-chip'), sw = document.querySelector('.stage-wrap'); n.style.top = Math.round(c.getBoundingClientRect().bottom - sw.getBoundingClientRect().top + 8) + 'px'; const cr = c.getBoundingClientRect(), sr = sw.getBoundingClientRect(); if (getComputedStyle(document.body).direction === 'ltr') { n.style.left = Math.round(cr.right - sr.left - 440) + 'px'; n.style.textAlign = 'right'; } else n.style.left = Math.round(cr.left - sr.left + 6) + 'px'; });
        await p.waitForTimeout(300);
        await L.save(p, `h5b-mixed-front-${lang}-${W_}`); await R.c.close(); await R.b.close(); continue;
      }
      await p.evaluate(() => { const c = document.getElementById('check-chip'), n = document.querySelector('.gloss-inside-note'), sw = document.querySelector('.stage-wrap'); n.style.top = Math.round(c.getBoundingClientRect().bottom - sw.getBoundingClientRect().top + 8) + 'px'; });
      await p.waitForTimeout(400);
      await p.evaluate((t) => { const gn = document.getElementById('gloss-note'); if (gn) { gn.hidden = true; gn.style.display = 'none'; } const all = [...document.querySelectorAll('.gloss-inside-note')]; all.slice(1).forEach((n) => n.remove()); const n = all[0]; n.textContent = t; n.hidden = false; const c = document.getElementById('check-chip'), sw = document.querySelector('.stage-wrap'); n.style.top = Math.round(c.getBoundingClientRect().bottom - sw.getBoundingClientRect().top + 8) + 'px'; }, W2.printNote);
      await L.save(p, `h5b-mixed-front-${lang}-${W_}`); await R.c.close(); await R.b.close();
    }
    if (which.includes('c')) {
      const R = await prep(lang); const { p } = R;
      await chooseBoth(p); await H.setPrice(p, 480);
      await p.evaluate(() => [...document.querySelectorAll('#side-tabs button')][1].click()); await p.waitForTimeout(1800); await noPill(p); await H.setPrice(p, 480); await p.evaluate(() => document.querySelectorAll('.gloss-inside-note').forEach((n) => { n.hidden = true; n.style.display = 'none'; }));
      await p.evaluate(() => { const c = __editor.canvas; c.getObjects().forEach((o) => { o.__id = o.type === 'image' ? 'logo' : 'name'; }); c.discardActiveObject(); c.requestRenderAll(); });
      await H.teamChip(p, lang);
      await p.evaluate(({ W }) => { const e = document.getElementById('method-pill'); e.hidden = false; e.style.display = '';
        e.innerHTML = ['print', 'gloss'].map((m) => `<button type="button" class="side-tab ${m === 'gloss' ? 'active' : ''}" data-method="${m}" aria-pressed="${m === 'gloss'}">${m === 'print' ? W.printTab : W.glossTab}</button>`).join(''); }, { W: H.plain(A) });
      await p.evaluate(() => document.querySelector('.stage-wrap').insertAdjacentHTML('beforeend', '<div class="gl-meter ok gl-on-stage" role="group"><div class="gl-meter-row"><b></b><span class="gl-meter-tag"></span></div><div class="gl-bar"><i style="width:0"></i><u style="inset-inline-start:30%"></u><u style="inset-inline-start:50%"></u></div></div>'));
      await p.waitForTimeout(500);
      await p.evaluate(() => { GL.placeMeter(); GL.measure(['name', 'logo']); GL.ghost(true); });
      await p.evaluate(() => { GL.edgeBand(12.2); GL.tint('name', {}); GL.tint('logo', { shape: 'ellipse', pad: 2 }); });
      const r = await p.evaluate(({ tpl, tags }) => GL.finishMeter(tpl, tags), { tpl: A.meter('{pct}', BACK[lang]), tags: H.plain({ ok: A.ok, warn: A.warnTag, stop: A.stopTag }) });
      console.log(lang, 'c meter', JSON.stringify(r));
      await p.evaluate(() => { const c = document.getElementById('check-chip'), pl = document.getElementById('method-pill'), sw = document.querySelector('.stage-wrap'); c.style.top = Math.round(pl.getBoundingClientRect().bottom - sw.getBoundingClientRect().top + 8) + 'px'; GL.placeMeter && 0; ['gloss-note', 'gloss-inside-note'].forEach((i) => { const e = document.getElementById(i); if (e) { e.hidden = true; e.style.display = 'none'; } }); });
      await p.waitForTimeout(400);
      await L.save(p, `h5c-mixed-back-${lang}-${W_}`); await R.c.close(); await R.b.close();
    }
    if (which.includes('d')) {
      const R = await prep(lang); const { p } = R;
      await chooseBoth(p);
      await B.addText(p, 2, 'url', { set: { text: 'menna.example', fontSize: 15, fill: '#1a1d24', textAlign: 'left' }, left: 215, top: 346 });
      await p.evaluate(() => { const c = __editor.canvas; c.discardActiveObject(); c.requestRenderAll(); document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); });
      await p.waitForTimeout(1800); await clearToast(p); await H.setPrice(p, 430);
      await p.evaluate(({ m, u }) => { POD.toast(m, null, { label: u, run() {} }); }, { m: X.resetSide.replace('{side}', X.front), u: X.undo });
      await p.evaluate(() => { const e = document.querySelector('.panel-foot'); const top = e ? e.getBoundingClientRect().top : innerHeight; document.getElementById('toast-root').style.setProperty('bottom', Math.round(innerHeight - top + 8) + 'px', 'important'); });
      await p.addStyleTag({ content: '#toast-root{bottom:' + (780 - 693 + 8) + 'px !important}' });
      await p.waitForTimeout(500);
      console.log('dbg', JSON.stringify(await p.evaluate(() => { const r = document.getElementById('toast-root'); const t = r.querySelector('.toast'); return [r.getAttribute('style'), getComputedStyle(r).bottom, getComputedStyle(r).position, r.getBoundingClientRect().top, document.querySelectorAll('#toast-root').length, getComputedStyle(t).position, getComputedStyle(t).bottom, getComputedStyle(t).transform]; })));
      console.log(lang, 'd', JSON.stringify(await p.evaluate(() => { const t = document.querySelector('#toast-root .toast'), r = t.getBoundingClientRect(), a = document.querySelector('#toast-root .toast-action').getBoundingClientRect(); return { text: t.textContent, toast: [Math.round(r.top), Math.round(r.width), Math.round(r.height)], act: [Math.round(a.width), Math.round(a.height)] }; })));
      await L.save(p, `h5d-reset-toast-${lang}-${W_}`); await R.c.close(); await R.b.close();
    }
  }
})();
