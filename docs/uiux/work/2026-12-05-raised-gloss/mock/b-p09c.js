// Picture 9, extra frame: the Inside tab with its one-line reason (phone).
const L = require('./b-lib');
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 });
    await L.openEditor(page, 'foldedcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    await page.addStyleTag({ content: '.stage-wrap { background: radial-gradient(circle at 50% 40%, #ffffff 0, #eef0f4 70%); } #stage { margin-block: 110px 0 !important; background: none !important; }' });
    await page.evaluate((s) => document.querySelector(`#prod-options [data-opt=fold][data-choice=${s}]`).click(), lang === 'ar' ? 'right' : 'left');
    await page.waitForTimeout(700);
    await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="25"]'); b && b.click(); });
    await page.evaluate(() => [...document.querySelectorAll('#side-tabs .side-tab')][1].click());
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      G.setPrice(570);
      const sw = document.getElementById('method-pill'); sw.hidden = true;
      const p = document.createElement('p'); p.className = 'gloss-inside-note'; p.setAttribute('role', 'status');
      p.textContent = G.t('noSide', { why: G.t('whyInside') });
      document.querySelector('.stage-wrap').appendChild(p);
      G.chip('warn', '⚠ <span>' + POD.t('check.otherSide', { sides: G.t('cover') }) + '</span>');
      document.getElementById('check-chip').style.top = '66px'; p.style.top = '118px';
    });
    await page.waitForTimeout(300);
    await L.save(page, `g09c-folded-inside-${lang}-360`);
    await page.context().close();
  }
  await b.close();
})();
