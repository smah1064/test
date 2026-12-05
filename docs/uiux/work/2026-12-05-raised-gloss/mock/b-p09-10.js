// Pictures 9 (phone, with 9b the check sheet) and 10 (computer, with 10b the papers): the folded card cover.
// Usage: node b-p09-10.js <9|10> [ar|en]
const L = require('./b-lib');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const phone = which === '9';
    const page = await L.newPage(b, { lang, w: phone ? 360 : 1366, h: phone ? 780 : 768, dsf: phone ? 2 : 1 });
    await L.openEditor(page, 'foldedcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    const foldSide = lang === 'ar' ? 'right' : 'left';
    await page.evaluate((s) => document.querySelector(`#prod-options [data-opt=fold][data-choice=${s}]`).click(), foldSide);
    await page.waitForTimeout(900);
    await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="25"]'); b && b.click(); });
    await page.waitForTimeout(500);
    if (phone) {
      // room for the pill (pillRoom, editor.js:724): 54 px of margin above the stage
      await page.addStyleTag({ content: '.stage-wrap { background: radial-gradient(circle at 50% 40%, #ffffff 0, #eef0f4 70%); } #stage { margin-block: 54px 0 !important; background: none !important; }' });
      await page.waitForTimeout(700);
    }
    await page.evaluate((w) => { window.__heartGap = w === '10' ? 20 : 22; window.__titleSize = w === '10' ? (document.documentElement.lang === 'ar' ? 25 : 32) : 0; }, which);
    let el = await L.addCover(page, lang, 0);
    if (!phone) {
      const dx = await page.evaluate(({ el, foldSide }) => { const g = G.geo(), T = g.R.trim, gap = 12.6 + 7; return foldSide === 'right' ? Math.min(0, (T.x + T.w - gap) - (el.title.x + el.title.w)) : Math.max(0, (T.x + gap) - el.title.x); }, { el, foldSide });
      await page.evaluate(({ dx }) => { const K = window.__card; K.title.set('left', K.title.left + dx); K.title.setCoords(); K.heart && 0; window.__editor.canvas.requestRenderAll(); }, { dx });
    }
    if (phone) {
      const dx = await page.evaluate(({ el, foldSide }) => { const g = G.geo(), T = g.R.trim; return foldSide === 'right' ? (T.x + T.w - 2 * g.upm) - (el.title.x + el.title.w) : (T.x + 2 * g.upm) - el.title.x; }, { el, foldSide });
      await page.evaluate(({ dx }) => { const K = window.__card; K.title.set('left', K.title.left + dx); K.title.setCoords(); window.__editor.canvas.requestRenderAll(); }, { dx });
    }
    await page.waitForTimeout(500);
    const pre = await page.evaluate(({ which }) => {
      G.clean();
      const g = G.geo(), T = g.R.trim, K = window.__card;
      const tb = G.box(K.title), hb = G.box(K.heart);
      const pad = which === '9' ? 0 : 2;
      const tints = [];
      let extra = 0, big = null;
      const tArea = (tb.w + 2 * pad) * (tb.h + 2 * pad), hArea = hb.w * hb.h * 0.72;
      if (which === '10') {
        // one large gloss-only band across the lower third: it clears the title and the heart, and brings the cover to 36%
        const bx = T.x + 20, bw = T.w - 40, by = hb.y + hb.h + 14;
        let bh = (0.36 * T.w * T.h - tArea - hArea) / bw; bh = Math.min(bh, T.y + T.h - 12 - by);
        tints.push({ x: bx, y: by, w: bw, h: bh, shape: 'rect', noink: true }); extra = bw * bh;
        big = { w: Math.round(bw / g.upm), h: Math.round(bh / g.upm) };
      }
      tints.push({ x: tb.x - pad, y: tb.y - pad, w: tb.w + 2 * pad, h: tb.h + 2 * pad, shape: 'rect' });
      tints.push(Object.assign(G.pathTint(K.heart), { x: hb.x, y: hb.y, w: hb.w, h: hb.h }));
      const pct = Math.round((tArea + hArea + extra) / (T.w * T.h) * 100);
      return { tints, pct, big, title: { x: tb.x, w: tb.w }, trim: { x: T.x, w: T.w }, upm: g.upm };
    }, { which });
    console.log(lang, which, 'pct', pre.pct, 'big', JSON.stringify(pre.big));
    await page.evaluate(({ pre, which, foldSide }) => {
      G.setPrice(570); G.ghost();
      window.__ovm = G.overlay({ edge: true, fold: { side: foldSide, mm: 6, labelAt: .74, red: which === '9' }, tints: pre.tints });
    }, { pre, which, foldSide });
    const meas = await page.evaluate(() => window.__ovm); console.log(lang, which, 'measured: fold band', meas.foldPx.toFixed(1), 'px, edge margin', meas.edgePx.toFixed(1), 'px (CSS px)');
    if (which === '10') {
      await page.evaluate(({ pre, lang }) => {
        G.greySwatches([...document.querySelectorAll('#swatches .swatch')].filter((s) => /pearl|kraft|لؤلؤ|كرافت|شيمر|صدف/i.test(s.title)).map((s) => s.dataset.color));
        const p1 = document.createElement('p'); p1.className = 'gloss-why'; p1.setAttribute('role', 'status'); p1.textContent = G.t('whyPaperFold'); document.querySelector('#swatches').after(p1);
        G.optionField({ on: true, choices: [{ k: 'cover', price: 90, active: true }], help: false });
        { const f = document.getElementById('gloss-field'); const inc = document.createElement('p'); inc.className = 'gloss-why'; inc.textContent = G.t('included'); f.appendChild(inc); }
        G.methodField({ layer: 'gloss', sideName: G.t('sCover') });
        G.meterSection({ pct: pre.pct, level: 'warn', side: G.t('sCover'), warnAt: 30, stopAt: 50 });
        G.legend(true);
        G.chip('warn', '⚠ <span>' + POD.t('check.issues', { n: POD.num(2) }) + '</span>');
        G.checkList([{ level: 'warn', text: G.t('warnMsg') }, { level: 'warn', text: G.t('big', { w: POD.num(pre.big.w), h: POD.num(pre.big.h) }) }]);
        const e = window.__editor; e.st.issueObjs = new Set(); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll();
      }, { pre, lang });
      await page.waitForTimeout(300);
      await page.evaluate(() => { const ps = document.querySelector('.panel-scroll'); const f = document.getElementById('gloss-field'); ps.scrollTop += f.getBoundingClientRect().top - ps.getBoundingClientRect().top - 4; });
      await page.waitForTimeout(200);
      await L.save(page, `g10-folded-desktop-${lang}-1366`);
      await page.evaluate(() => { const ps = document.querySelector('.panel-scroll'); ps.scrollTop = 0; const sw = document.getElementById('swatches'); const o = document.querySelector('#prod-options [data-opt=fold]'); const f = (o && (o.closest('.field') || o.parentElement)); if (f) ps.scrollTop += f.getBoundingClientRect().bottom - ps.getBoundingClientRect().bottom + 12; });
      await page.waitForTimeout(200);
      await L.save(page, `g10b-folded-papers-${lang}-1366`);
    } else {
      await page.evaluate(({ pre, lang }) => {
        const pill = document.getElementById('method-pill'); pill.hidden = false;
        pill.innerHTML = [['print', G.t('print')], ['gloss', G.t('layer')]].map(([k, l]) => `<button type="button" class="side-tab ${k === 'gloss' ? 'active' : ''}" data-method="${k}" aria-pressed="${k === 'gloss'}">${G.esc(l)}</button>`).join('');
        const m = document.createElement('div'); m.className = 'gloss-meter on-stage'; m.innerHTML = G.meterHtml({ pct: pre.pct, level: 'ok', side: G.t('sCover'), warnAt: 30, stopAt: 50 }).replace(/^<div class="gloss-meter[^"]*" role="group">/, '').replace(/<\/div>$/, '');
        document.querySelector('.stage-wrap').appendChild(m);
        const name = G.AR ? '«شكراً من القلب»' : '“Thank you”';
        G.chip('bad', '⚠ <span>' + POD.t('check.issues', { n: POD.num(1) }) + '</span>');
        G.checkList([{ level: 'error', text: G.t('checkFold', { name, mm: POD.num(6) }) }]);
        const e = window.__editor; e.st.issueObjs = new Set([window.__card.title]); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll();
      }, { pre, lang });
      await page.waitForTimeout(300);
      await L.save(page, `g09-folded-cover-${lang}-360`);
      // the check sheet (the chip's own bottom sheet): meter, then the list, then the legend
      await page.click('#check-chip'); await page.waitForTimeout(500);
      await page.evaluate(({ lang, pre, foldSide }) => {
        const name = G.AR ? '«شكراً من القلب»' : '“Thank you”';
        G.checkList([{ level: 'error', text: G.t('checkFold', { name, mm: POD.num(6) }) }]);
        const m = document.querySelector('.gloss-meter.on-stage'); if (m) m.style.display = 'none';
        const list = document.getElementById('check-list');
        const mm = document.createElement('div'); mm.innerHTML = G.meterHtml({ pct: pre.pct, level: 'ok', side: G.t('sCover'), warnAt: 30, stopAt: 50 }); mm.style.margin = '0 0 10px'; list.before(mm);
        G.legend(true); list.after(document.getElementById('check-legend'));
      }, { lang, pre, foldSide });
      await page.waitForTimeout(900);
      await page.evaluate(({ pre, foldSide }) => {
        G.overlay({ edge: true, fold: { side: foldSide, mm: 6, labelAt: .74, red: true }, tints: pre.tints });
        const e = window.__editor; e.st.issueObjs = new Set([window.__card.title]); e.canvas.requestRenderAll();
      }, { pre, foldSide });
      await page.waitForTimeout(300);
      await L.save(page, `g09b-folded-checks-${lang}-360`);
    }
    await page.context().close();
  }
  await b.close();
})();
