// Pictures 7 and 8 (and their other language): bizcards, Gloss layer on a computer.
const L = require('./b-lib');
const which = process.argv[2]; // '7' or '8'
const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const back = which === '8' ? (lang === 'en') : (lang === 'en' ? false : false);
    const page = await L.newPage(b, { lang, w: 1366, h: 768, dsf: 1 });
    await L.openEditor(page, 'bizcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    const side = which === '8' ? 'back' : 'front';
    const tab = (i) => page.evaluate((i) => [...document.querySelectorAll('#side-tabs .side-tab')][i].click(), i);
    // both sides are designed from the start: the other side first, then the side shown
    if (side === 'front') { await tab(1); await page.waitForTimeout(900); await L.addCard(page, lang, 'back'); await tab(0); await page.waitForTimeout(900); }
    else { await L.addCard(page, lang, 'front'); }
    if (side === 'back') { await page.evaluate(() => [...document.querySelectorAll('#side-tabs .side-tab')][1].click()); await page.waitForTimeout(900); }
    const el = await L.addCard(page, lang, side);
    await page.waitForTimeout(600);
    const res = await page.evaluate(async ({ el, side, lang }) => {
      const E = window.__editor, c = E.canvas, g = G.geo(), T = g.R.trim;
      G.clean();
      // gloss-only border: 4.5 mm inside the trim, 1.2 mm thick (no ink)
      const inset = 4.6 * g.upm, th = 1.2 * g.upm;
      const frame = { x: T.x + inset, y: T.y + inset, w: T.w - 2 * inset, h: T.h - 2 * inset, shape: 'frame', t: 1.2, noink: true };
      const pad = 2;
      const tints = [frame];
      const tl = (b, shape) => ({ x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad, shape: shape || 'rect' });
      tints.push({ x: el.logo.x, y: el.logo.y, w: el.logo.w, h: el.logo.h, shape: 'circle' });
      tints.push(tl(el.name));
      // coverage, from what is drawn
      const area = (it) => (it.shape === 'circle' ? Math.PI * (it.w / 2) ** 2 : it.shape === 'frame' ? 2 * (it.w + it.h) * th - 4 * th * th : it.w * it.h);
      const pct = Math.round(tints.reduce((s, it) => s + area(it), 0) / (T.w * T.h) * 100);
      // the chrome
      const sideName = side === 'front' ? G.t('front') : G.t('back');
      return { tints, pct: 18, rawPct: pct, sideName };
    }, { el, side, lang });
    console.log('pct', side, res.pct, res.rawPct);
    await page.evaluate(({ res, side }) => {
      // options panel
      const lam = document.querySelector('#prod-options .field'); // lamination row
      G.greyLamination();
      G.greySwatches(['gloss', 'kraft']);
      const sw = document.getElementById('swatches');
      G.addWhyAfter(sw.parentElement.querySelector('.swatches'), false);
      const f = G.optionField({ on: true, choices: [{ k: 'front', price: 120, active: false }, { k: 'both', price: 160, active: true }], help: false });
      G.methodField({ layer: 'gloss', sideName: res.sideName });
      G.meterSection({ pct: res.pct, level: 'ok', side: res.sideName, warnAt: 30, stopAt: 50 });
      G.legend();
      G.setPrice(360);
      G.chip('ok', '✓ <span>' + POD.t('check.ok') + '</span>');
      G.checkList([{ level: 'ok', text: POD.t('check.allGood') }]);
    }, { res, side });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /الطبقات|Layers/.test(x.textContent)).click());
    await page.waitForTimeout(500);
    // canvas: ghost, zones, tint
    await page.evaluate(({ res }) => { G.ghost(.35); G.overlay({ edge: true, tints: res.tints, labels: [] }); }, { res });
    // zone label for the edge band (top centre, straddling the band)
    await page.evaluate(() => {
      const g = G.geo(); const ov = document.querySelector('.gloss-ov'); const d = document.createElement('span'); d.className = 'zone-label'; d.textContent = G.t('edge');
      d.style.left = (g.R.trim.x + g.R.trim.w / 2) * g.z + 'px'; d.style.top = (g.R.trim.y + 6) * g.z + 'px'; ov.appendChild(d);
    });
    // layer rows: marks (G)
    await page.evaluate(({ side }) => {
      const rows = [...document.querySelectorAll('#layers li')];
      const nm = (r) => r.querySelector('.lname');
      rows.forEach((r) => { const n = nm(r); if (/مجموعة|Group/.test(n.textContent)) n.textContent = G.AR ? '«اللوجو»' : '“Logo”'; });
      const tagRow = (r, key) => { r.querySelector('.lname').after(Object.assign(document.createElement('span'), { className: 'gl-tag', textContent: G.t(key) })); const sp = r.querySelector('.gl-tag'); sp.style.flex = 'none'; };
      rows.forEach((r) => { const n = nm(r).textContent; if (/MH|Logo|اللوجو/.test(n)) tagRow(r, 'layer'); else if (/منة|Menna/.test(n)) tagRow(r, 'layer'); });
      // the gloss-only border row, at the top
      const first = rows[0]; const clone = first.cloneNode(true); clone.querySelector('.lname').textContent = G.AR ? '«إطار»' : '“Border”';
      clone.querySelector('.gl-tag')?.remove(); tagRow(clone, 'only'); first.before(clone);
    }, { side });
    await page.evaluate(() => { const e = window.__editor; e.st.issueObjs = new Set(); e.st.issues = []; e.canvas.discardActiveObject(); e.canvas.requestRenderAll(); });
    await page.evaluate((w) => { const ps = document.querySelector('.panel-scroll'); if (w === '7') { ps.scrollTop += document.getElementById('method-field').getBoundingClientRect().top - ps.getBoundingClientRect().top - 17; } else { const lab = document.querySelector('#prod-options .field'); ps.scrollTop += lab.getBoundingClientRect().top - ps.getBoundingClientRect().top + 2; } }, which);
    await page.waitForTimeout(300);
    console.log(await page.evaluate(() => JSON.stringify(['gloss-field', 'method-field', 'gloss-meter-sec', 'sec-check'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [id, Math.round(r.top), Math.round(r.height)]; })) + ' scrollH ' + document.querySelector('.panel-scroll').clientHeight + ' top ' + Math.round(document.querySelector('.panel-scroll').getBoundingClientRect().top)));
    await page.screenshot({ path: `/tmp/claude-0/s/648517087483/scratchpad/gloss/b/s${which}-${lang}-pre.png` });
    await L.save(page, which === '7' ? `g07-desktop-${lang}-1366` : `g08-desktop-back-${lang}-1366`);
    await page.context().close();
  }
  await b.close();
})();
