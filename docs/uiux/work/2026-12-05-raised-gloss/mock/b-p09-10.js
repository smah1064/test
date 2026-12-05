// Pictures 9 (phone) and 10 (computer): the folded card cover, fold band, greyed papers.
const L = require('./b-lib');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
const D = '/tmp/claude-0/s/648517087483/scratchpad/gloss/b/';
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const phone = which === '9';
    const page = await L.newPage(b, { lang, w: phone ? 360 : 1366, h: phone ? 780 : 768, dsf: phone ? 2 : 1 });
    await L.openEditor(page, 'foldedcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    // Arabic opens from the right (fold = the cover's right edge), English from the left (left edge)
    const foldSide = lang === 'ar' ? 'right' : 'left';
    await page.evaluate((s) => document.querySelector(`#prod-options [data-opt=fold][data-choice=${s}]`).click(), foldSide);
    await page.waitForTimeout(900);
    await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="25"]'); b && b.click(); });
    await page.waitForTimeout(500);
    if (phone) {
      // The build must keep 108 px above and below the product for the pill (pillRoom, editor.js:724: embroidery 108, else 56).
      // Here: the same room, by 26 px of margin above and below the stage (the fit then sees a shorter stage).
      await page.addStyleTag({ content: '.stage-wrap { background: radial-gradient(circle at 50% 40%, #ffffff 0, #eef0f4 70%); } #stage { margin-block: 54px 0 !important; background: none !important; }' });
      await page.waitForTimeout(700);
    }
    let el = await L.addCover(page, lang, 0);
    if (phone) {
      const dx = await page.evaluate(({ el, foldSide }) => { const g = G.geo(), T = g.R.trim; return foldSide === 'right' ? (T.x + T.w - 2 * g.upm) - (el.title.x + el.title.w) : (T.x + 2 * g.upm) - el.title.x; }, { el, foldSide });
      await page.evaluate(({ dx }) => { const K = window.__card; K.title.set('left', K.title.left + dx); K.title.setCoords(); window.__editor.canvas.requestRenderAll(); }, { dx });
    }
    await page.waitForTimeout(500);
    const pre = await page.evaluate(({ which }) => {
      G.clean();
      const g = G.geo(), T = g.R.trim, K = window.__card;
      const tb = G.box(K.title), hb = G.box(K.heart);
      const inset = 5 * g.upm; const th = 1.2 * g.upm;
      const tints = which === '10' ? [] : [{ x: T.x + inset, y: T.y + inset, w: T.w - 2 * inset, h: T.h - 2 * inset, shape: 'frame', t: 1.2, noink: true }];
      let extra = 0;
      if (which === '10') { const bx = T.x + 24, by = T.y + 212, bw = T.w - 48, bh = 80; tints.push({ x: bx, y: by, w: bw, h: bh, shape: 'rect', noink: true }); extra = bw * bh; }
      const pad = which === '9' ? 0 : 2; tints.push({ x: tb.x - pad, y: tb.y - pad, w: tb.w + 2 * pad, h: tb.h + 2 * pad, shape: 'rect' });
      tints.push(Object.assign(G.pathTint(K.heart), { x: hb.x, y: hb.y, w: hb.w, h: hb.h }));
      const fw = T.w - 2 * inset, fh = T.h - 2 * inset;
      const area = (which === '10' ? 0 : 2 * (fw + fh) * th - 4 * th * th) + (tb.w + 2 * pad) * (tb.h + 2 * pad) + hb.w * hb.h * 0.72 + extra;
      return { tints, pct: which === '10' ? Math.round(area / (T.w * T.h) * 100) : 23, raw: Math.round(area / (T.w * T.h) * 100) };
    }, { which });
    console.log(lang, 'pct raw', pre.raw, 'shown', pre.pct);
    await page.evaluate(({ pre, which, foldSide }) => {
      G.setPrice(which === '9' || which === '10' ? 570 : 0);
      G.ghost(which === '10' ? .8 : .35);
      G.overlay({ edge: true, fold: { side: foldSide, mm: 6, labelAt: .74, red: which === '9' }, tints: pre.tints });
    }, { pre, which, foldSide });
    if (which === '10') {
      await page.evaluate(({ pre }) => {
        G.greySwatches([...document.querySelectorAll('#swatches .swatch')].filter((s) => /pearl|kraft|لؤلؤ|كرافت|شيمر|صدف/i.test(s.title)).map((s) => s.dataset.color));
        G.addWhyAfter(document.querySelector('#swatches'), false);
        G.optionField({ on: true, choices: [{ k: 'cover', price: 90, active: true }], help: false });
        const f = document.getElementById('gloss-field'); const inc = document.createElement('p'); inc.className = 'gloss-why'; inc.textContent = G.t('included'); f.appendChild(inc);
        G.methodField({ layer: 'gloss', sideName: G.t('cover') });
        G.meterSection({ pct: pre.pct, level: 'warn', side: G.t('cover'), warnAt: 30, stopAt: 50 });
        G.legend();
        G.chip('warn', '⚠ <span>' + POD.t('check.issues', { n: POD.num(1) }) + '</span>');
        G.checkList([{ level: 'warn', text: G.t('warnMsg') }]);
        const e = window.__editor; e.st.issueObjs = new Set(); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll();
      }, { pre });
      await page.waitForTimeout(300);
      // main: the dock scrolled to the gloss option, switch and meter; b: the top (greyed papers)
      await page.evaluate(() => { const ps = document.querySelector('.panel-scroll'); const f = document.getElementById('gloss-field'); ps.scrollTop += f.getBoundingClientRect().top - ps.getBoundingClientRect().top - 4; });
      await page.waitForTimeout(200);
      await L.save(page, `g10-folded-desktop-${lang}-1366`);
      await page.evaluate(() => { document.querySelector('.panel-scroll').scrollTop = 0; });
      await page.waitForTimeout(200);
      await L.save(page, `g10b-folded-papers-${lang}-1366`);
    } else {
      await page.evaluate(({ pre, lang }) => {
        const pill = document.getElementById('method-pill'); pill.hidden = false;
        pill.innerHTML = [['print', G.t('print')], ['gloss', G.t('layer')]].map(([k, l]) => `<button type="button" class="side-tab ${k === 'gloss' ? 'active' : ''}" data-method="${k}" aria-pressed="${k === 'gloss'}">${G.esc(l)}</button>`).join('');
        const m = document.createElement('div'); m.className = 'gloss-meter on-stage'; m.innerHTML = G.meterHtml({ pct: pre.pct, level: 'ok', side: G.t('cover'), warnAt: 30, stopAt: 50 }).replace(/^<div class="gloss-meter[^"]*" role="group">/, '').replace(/<\/div>$/, '');
        document.querySelector('.stage-wrap').appendChild(m);
        G.legend();
        const name = G.AR ? '«شكراً من القلب»' : '“Thank you”';
        G.chip('bad', '⚠ <span>' + POD.t('check.issues', { n: POD.num(1) }) + '</span>');
        G.checkList([{ level: 'error', text: G.t('checkFold', { name, mm: POD.num(6) }) }]);
        const e = window.__editor; e.st.issueObjs = new Set([window.__card.title]); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll();
      }, { pre, lang });
      await page.waitForTimeout(300);
      await page.screenshot({ path: D + `f9-${lang}-main.png` });
      await L.save(page, `g09-folded-cover-${lang}-360`);
      // the check sheet (the chip's own bottom sheet) with the error item
      await page.click('#check-chip'); await page.waitForTimeout(500);
      await page.evaluate(({ lang, pre, foldSide }) => {
        const name = G.AR ? '«شكراً من القلب»' : '“Thank you”';
        G.checkList([{ level: 'error', text: G.t('checkFold', { name, mm: POD.num(6) }) }]);
        const m = document.querySelector('.gloss-meter.on-stage'); if (m) m.style.display = 'none';
        G.overlay({ edge: true, fold: { side: foldSide, mm: 6, labelAt: .74, red: true }, tints: pre.tints });
        const e = window.__editor; e.st.issueObjs = new Set([window.__card.title]); e.canvas.requestRenderAll();
      }, { lang, pre, foldSide });
      await page.waitForTimeout(300);
      await L.save(page, `g09b-folded-checks-${lang}-360`);
    }
    await page.context().close();
  }
  await b.close();
})();
