const P = require('./d-parts.js'); const L = P.L;
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    for (const fr of ['a', 'b', 'c']) {
      const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 });
      await L.openEditor(page, lang); await L.uploadCard(page, lang);
      await P.inject(page); const W = P.W2[lang];
      if (fr !== 'c') {
        await page.evaluate(() => document.querySelector('#ed-prod').click()); await page.waitForTimeout(700);
        await P.optionRows(page, lang, { team: true, text: fr === 'a' ? W.typed : '', err: fr === 'b' });
        await page.evaluate(() => { const s = document.querySelector('.panel-scroll'); const f = document.getElementById('gt-field'); s.style.maxHeight = 'none'; });
        await page.evaluate((fr) => { const s = document.querySelector('.panel-scroll'); const f = document.querySelector(fr === 'a' ? '.gl-field' : '#gt-field'); s.scrollTop += f.getBoundingClientRect().top - s.getBoundingClientRect().top - 6; if (fr === 'a') { const g = document.querySelector('.gl-field'); let e = g.previousElementSibling; while (e) { e.style.visibility = 'hidden'; e = e.previousElementSibling; } const par = g.parentElement; [...par.parentElement.children].forEach((x) => { if (x !== par && x.compareDocumentPosition(g) & 4) x.style.visibility = 'hidden'; }); } if (fr === 'b') { document.getElementById('gt-ta').focus(); } }, fr);
        await page.waitForTimeout(400);
      }
      if (fr === 'c') {
        await P.glossStage(page, lang);
        await page.evaluate(({ W, btn }) => { const w = document.querySelector('.stage-wrap'); const a = document.getElementById('method-pill').getBoundingClientRect(), r = w.getBoundingClientRect();
          const d = document.createElement('div'); d.className = 'gt-onepic'; d.innerHTML = `<p>${W.onePic}</p><button type="button" class="btn btn-sm">${btn}</button>`; d.style.top = Math.round(a.bottom - r.top + 8) + 'px'; w.appendChild(d);
          document.getElementById('price').textContent = POD.money(330); }, { W, btn: W.team });
        await page.waitForTimeout(300);
        console.log(lang, 'btn', JSON.stringify(await page.evaluate(() => { const r = document.querySelector('.gt-onepic .btn').getBoundingClientRect(); return [r.width, r.height]; })));
      }
      await L.save(page, `t01${fr}-${{a:'team-choice',b:'empty-note',c:'gloss-layer'}[fr]}-${lang}-360`);
      await page.context().close();
    }
  }
  await b.close();
})();
