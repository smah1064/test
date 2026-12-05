const S = require('./s-lib.js'); const { T } = S; const { NEW, run, O2 } = require('./s-inj.js');
const [,, which, langArg] = process.argv; const langs = langArg ? [langArg] : ['ar', 'en'];
const FROM2 = { ar: 'من طلبين: ', en: 'From 2 orders: ' }; const SEP = { ar: '، ', en: ' · ' };
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) {
    const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
    if (which === 's7' || which === 's6b') await run(p, { sub: 'list', orders: O2({ day: '2026-12-10' }, { day: '2026-12-10' }) }, lang);
    if (which === 's7') {
      await p.evaluate(({ from, sep }) => {
        const house = '⁨مطبعة النخبة DTF (تجريبي)⁩';
        const iso = (k, ps) => { const o = { house }; return POD.t(k, Object.assign({}, ps, o)); };
        const hr = document.querySelector('[data-pick-go]').closest('.row');
        const card = document.createElement('div'); card.className = 'na-card film-done'; card.setAttribute('role', 'status'); card.style.cssText = 'display:grid;gap:10px;';
        card.innerHTML = `<b>${POD.t('pq.pick.done', { pieces: POD.plural('wh.ws.pc', 2), house })}</b>
          <small class="muted">${POD.t('film.sentWa', { date: POD.day('2026-12-08') })}</small>
          <small class="muted">${from}<bdi class="na-sku">POD-1029</bdi>${sep}<bdi class="na-sku">POD-1030</bdi></small>
          <span class="small">${POD.t('houses.sentWhatsApp', { house })}</span>
          <div class="row" style="display:flex;flex-wrap:wrap;gap:10px"><button type="button" class="btn btn-primary">${POD.t('film.seeHouses')}</button><a class="btn" href="#">${POD.t('houses.openWhatsApp')}</a><button type="button" class="btn">${POD.t('rd.close')}</button></div>`;
        hr.replaceWith(card);
        // the fields above are read-only once sent
        document.querySelectorAll('.na-job-send input, .na-job-send textarea, .na-job-send .sc').forEach((e) => { e.disabled = true; });
        card.scrollIntoView({ block: 'end' });
      }, { from: FROM2[lang], sep: SEP[lang] });
      await p.waitForTimeout(300);
      await S.shot(p, 's7-sent', lang, w);
    }
    if (which === 's6b') {
      await p.evaluate(() => {
        const blk = document.querySelector('.na-panel .whm .whs-block');
        const nothing = (no, prod) => `<p class="muted small"><bdi class="na-sku">${no}</bdi> · ${POD.t('wh.sd.nothingFor', { product: prod })}</p>`;
        blk.innerHTML = `<p class="whs-h">📦 ${POD.t('wh.sd.title')}</p>${nothing('POD-1029', POD.tr ? 'تيشيرت كلاسيك' : '')}${nothing('POD-1030', 'مج سيراميك')}`;
        blk.scrollIntoView({ block: 'center' });
      });
      await p.waitForTimeout(300);
      await S.shot(p, 's6b-blanks-nothing', lang, w);
    }
  }
  await b.close();
})();
