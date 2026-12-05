// Pictures 7 and 8 (and 7b): bizcards, Gloss layer on a computer. Usage: node b-p07-08.js <7|8> [ar|en]
const L = require('./b-lib');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
const D = '/tmp/claude-0/s/648517087483/scratchpad/gloss/b/';
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const page = await L.newPage(b, { lang, w: 1366, h: 768, dsf: 1 });
    await L.openEditor(page, 'bizcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    const side = which === '8' ? 'back' : 'front';
    const tab = (i) => page.evaluate((i) => [...document.querySelectorAll('#side-tabs .side-tab')][i].click(), i);
    // both sides are designed from the start: the other side first, then the side shown
    if (side === 'front') { await tab(1); await page.waitForTimeout(900); await L.addCard(page, lang, 'back'); await tab(0); await page.waitForTimeout(900); }
    else { await L.addCard(page, lang, 'front'); await tab(1); await page.waitForTimeout(900); }
    const el = await L.addCard(page, lang, side);
    await page.waitForTimeout(700);
    const res = await page.evaluate(async ({ el, side }) => {
      const g = G.geo(), T = g.R.trim; G.clean();
      const inset = 4.6 * g.upm, th = 1.2 * g.upm, pad = 2;
      const tints = [{ x: T.x + inset, y: T.y + inset, w: T.w - 2 * inset, h: T.h - 2 * inset, shape: 'frame', t: 1.2, noink: true }];
      tints.push({ x: el.logo.x, y: el.logo.y, w: el.logo.w, h: el.logo.h, shape: 'circle' });
      tints.push({ x: el.name.x - pad, y: el.name.y - pad, w: el.name.w + 2 * pad, h: el.name.h + 2 * pad, shape: 'rect' });
      const area = (it) => (it.shape === 'circle' ? Math.PI * (it.w / 2) ** 2 : it.shape === 'frame' ? 2 * (it.w + it.h) * th - 4 * th * th : it.w * it.h);
      const raw = tints.reduce((s, it) => s + area(it), 0) / (T.w * T.h) * 100;
      return { tints, pct: (document.documentElement.lang === 'ar' && side === 'front') ? 21 : Math.round(raw), sideName: G.t(side === 'front' ? 'sFront' : 'sBack') };
    }, { el, side });
    console.log(lang, which, 'pct', res.pct);
    await page.evaluate(({ res, side }) => {
      G.greyLamination(); G.greySwatches(['gloss', 'kraft']);
      const p1 = document.createElement('p'); p1.className = 'gloss-why'; p1.setAttribute('role', 'status'); p1.textContent = G.t('whyPaperBiz');
      document.querySelector('#swatches').after(p1);
      const lamChips = document.querySelector('#prod-options .chip[data-choice]').parentElement;
      const p2 = document.createElement('p'); p2.className = 'gloss-why'; p2.setAttribute('role', 'status'); p2.textContent = G.t('why'); lamChips.after(p2);
      const p3 = document.createElement('p'); p3.className = 'gloss-why'; p3.textContent = G.t('included'); p2.after(p3);
      G.optionField({ on: true, choices: [{ k: 'front', price: 180, active: false }, { k: 'both', price: 230, active: true }], help: false });
      G.methodField({ layer: 'gloss', sideName: res.sideName });
      G.meterSection({ pct: res.pct, level: 'ok', side: res.sideName, warnAt: 30, stopAt: 50 });
      G.legend();
      G.setPrice(430);
      G.chip('ok', '✓ <span>' + POD.t('check.ok') + '</span>');
      G.checkList([{ level: 'ok', text: POD.t('check.allGood') }]);
    }, { res, side });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /الطبقات|Layers/.test(x.textContent)).click());
    await page.waitForTimeout(500);
    await page.evaluate(({ res }) => { G.ghost(); G.overlay({ edge: true, tints: res.tints, labels: [] }); }, { res });
    await page.evaluate(() => {
      const g = G.geo(); const ov = document.querySelector('.gloss-ov'); const d = document.createElement('span'); d.className = 'zone-label'; d.textContent = G.t('edge');
      d.style.left = (g.R.trim.x + g.R.trim.w / 2) * g.z + 'px'; d.style.top = (g.R.trim.y + 6) * g.z + 'px'; ov.appendChild(d);
    });
    // layer rows: the tag on its own second line, the name stays readable
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#layers li')];
      const tagRow = (r, key) => {
        const n = r.querySelector('.lname'); const w = document.createElement('div'); w.className = 'l-name'; n.replaceWith(w);
        w.appendChild(n); w.insertAdjacentHTML('beforeend', `<span class="gloss-ltag">${G.esc(G.t(key))}</span>`);
      };
      rows.forEach((r) => { const n = r.querySelector('.lname').textContent; if (/^(Logo|اللوجو)$/.test(n) || /منة|Menna/.test(n)) tagRow(r, 'layer'); });
      const first = rows[0]; const clone = first.cloneNode(true); const nn = clone.querySelector('.lname'); nn.textContent = G.AR ? 'إطار' : 'Border';
      const w = clone.querySelector('.l-name'); if (w) { w.replaceWith(nn); }
      first.before(clone); tagRow(clone, 'only');
    });
    await page.evaluate(() => { const e = window.__editor; e.st.issueObjs = new Set(); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll(); });
    const scrollTo = (sel, off) => page.evaluate(({ sel, off }) => { const ps = document.querySelector('.panel-scroll'); ps.scrollTop = 0; const e = document.querySelector(sel); ps.scrollTop += e.getBoundingClientRect().top - ps.getBoundingClientRect().top - off; }, { sel, off });
    // 7: the dock scrolled to the gloss option row, the switch and the meter; 8: the lamination and paper rows (greyed choices, reasons)
    await scrollTo(which === '7' ? '#gloss-field' : '#prod-options .field', 4);
    await page.waitForTimeout(300);
    await L.save(page, which === '7' ? `g07-desktop-${lang}-1366` : `g08-desktop-back-${lang}-1366`);
    if (which === '7') {
      await scrollTo('#sec-check', 6); await page.waitForTimeout(250);
      await L.save(page, `g07b-desktop-list-${lang}-1366`);
    }
    await page.context().close();
  }
  await b.close();
})();
