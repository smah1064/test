// Pictures 9 (phone, Arabic first) and 10 (computer, English first): the folded card, fold band and greyed papers.
const L = require('./b-lib');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : (which === '9' ? ['ar', 'en'] : ['en', 'ar']);
const D = '/tmp/claude-0/s/648517087483/scratchpad/gloss/b/';
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const phone = which === '9';
    const page = await L.newPage(b, { lang, w: phone ? 360 : 1366, h: phone ? 780 : 768, dsf: phone ? 2 : 1 });
    await L.openEditor(page, 'foldedcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    // 9: opens from the right (the fold is the cover's right edge); 10: from the left (its left edge)
    const foldSide = which === '9' ? 'right' : 'left';
    await page.evaluate((s) => document.querySelector(`#prod-options [data-opt=fold][data-choice=${s}]`).click(), foldSide);
    await page.waitForTimeout(900);
    await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="25"]'); b && b.click(); });
    await page.waitForTimeout(500);
    let el = await L.addCover(page, lang, 0);
    // picture 9: the title reaches 4 mm into the fold band (right edge); picture 10: clear of the band
    const dx = await page.evaluate(({ which, el }) => {
      const g = G.geo(), T = g.R.trim; const K = window.__card;
      if (which === '9') { const target = T.x + T.w - 4 * g.upm; return target - (el.title.x + el.title.w); }
      return 0;
    }, { which, el });
    if (which === '9') { el = await page.evaluate(({ dx }) => { const K = window.__card; K.title.set('left', K.title.left + dx); K.title.setCoords(); window.__editor.canvas.requestRenderAll(); const bx = (o) => { const q = o.getBoundingRect(true, true); return { x: q.left, y: q.top, w: q.width, h: q.height }; }; return { title: bx(K.title), heart: bx(K.heart) }; }, { dx }); }
    await page.waitForTimeout(500);
    const pre = await page.evaluate(({ which, lang }) => {
      G.clean();
      const g = G.geo(), T = g.R.trim, E = window.__editor, K = window.__card;
      const box = (o) => { const q = o.getBoundingRect(true, true); return { x: q.left, y: q.top, w: q.width, h: q.height }; };
      const tb = box(K.title), hb = box(K.heart);
      const inset = 5 * g.upm;
      const tints = [{ x: T.x + inset, y: T.y + inset, w: T.w - 2 * inset, h: T.h - 2 * inset, shape: 'frame', t: 1.2, noink: true }];
      let extra = 0;
      if (which === '10') { const r = 62; const cx = hb.x + hb.w / 2, cy = hb.y + hb.h / 2; tints.push({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, shape: 'circle', noink: true }); extra = Math.PI * r * r; }
      tints.push({ x: tb.x - 2, y: tb.y - 2, w: tb.w + 4, h: tb.h + 4, shape: 'rect' });
      tints.push(Object.assign(G.pathTint(K.heart), { x: hb.x, y: hb.y, w: hb.w, h: hb.h }));
      const th = 1.2 * g.upm, fw = T.w - 2 * inset, fh = T.h - 2 * inset;
      const area = 2 * (fw + fh) * th - 4 * th * th + (tb.w + 4) * (tb.h + 4) + hb.w * hb.h * 0.72 + extra;
      return { tints, pct: Math.round(area / (T.w * T.h) * 100), tb, T, upm: g.upm };
    }, { which, lang });
    console.log('pct', pre.pct);
    await page.evaluate(({ pre, which, lang }) => {
      const sideName = G.t('cover');
      const E = window.__editor;
      G.ghost(.35);
      const fold = { side: which === '9' ? 'right' : 'left', mm: 6, labelAt: .74 };
      G.overlay({ edge: true, fold, tints: pre.tints });
      if (window.__editor.st) { /* nothing */ }
    }, { pre, which, lang });
    if (which === '10') {
      await page.evaluate(({ pre }) => {
        G.greySwatches([...document.querySelectorAll('#swatches .swatch')].filter((s) => /pearl|kraft|لؤلؤ|كرافت/i.test(s.title)).map((s) => s.dataset.color));
        const sw = document.querySelector('#swatches'); G.addWhyAfter(sw, false);
        G.optionField({ on: true, choices: [{ k: 'cover', price: 90, active: true }], help: false });
        const f = document.getElementById('gloss-field'); const inc = document.createElement('p'); inc.className = 'gloss-why'; inc.textContent = G.t('included'); f.appendChild(inc);
        G.methodField({ layer: 'gloss', sideName: G.t('cover') });
        G.meterSection({ pct: pre.pct, level: 'warn', side: G.t('cover'), warnAt: 30, stopAt: 50 });
        G.legend();
        G.chip('warn', '⚠ <span>' + POD.t('check.issues', { n: POD.num(1) }) + '</span>');
        G.checkList([{ level: 'warn', text: G.t('warnMsg') }]);
      }, { pre });
    }
    await page.evaluate(() => { const e = window.__editor; e.st.issueObjs = new Set(); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll(); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: D + `f${which}-${lang}-1.png` });
    const heights = await page.evaluate(() => [...document.querySelectorAll('.panel-scroll > *, .panel-scroll #prod-options > *')].map((e) => (e.id || e.className.toString().slice(0, 18)) + ':' + Math.round(e.getBoundingClientRect().height)).join(' | '));
    console.log(heights);
    await page.context().close();
  }
  await b.close();
})();
