// r11, her report card on the order page (the real card, seeded report) with the new line «القطع: …» under the item.
const F = require('./f-lib.js');
function inject(cfg) {
  const lang = document.documentElement.lang.startsWith('ar') ? 'ar' : 'en';
  const card = document.querySelector('.help-report'); const kind = card.querySelector('.help-report-kind');
  const [label, ...rest] = cfg.text.split(': ');
  const p = document.createElement('p'); p.className = 'help-report-kind'; p.setAttribute('data-new', '');
  p.innerHTML = `<span class="muted">${label}:</span> <strong>${rest.join(': ')}</strong>`;
  kind.insertAdjacentElement('beforebegin', p);
}
(async () => {
  const b = await F.chromium.launch();
  const T = { ar: 'القطع: أسود M ×١', en: 'Pieces: Black M ×1' };
  for (const [lang, w] of [['ar', 360], ['en', 360], ['ar', 1366]]) {
    const p = await F.open(b, { lang, w, h: w === 360 ? 800 : 1000, srv: 'report' });
    await p.evaluate(`(${inject.toString()})(${JSON.stringify({ text: T[lang] })})`);
    await p.evaluate(() => document.querySelector('.help-report').scrollIntoView({ block: 'start' })); await p.evaluate(() => window.scrollBy(0, -70));
    await p.waitForTimeout(400);
    await F.save(p, `r11-card-${lang}-${w}`); await p.context().close();
  }
  await b.close();
})();
