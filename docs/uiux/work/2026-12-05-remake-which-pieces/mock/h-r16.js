// r16 (remake no. 1 back, Mon 7 Dec 2:00 pm) and r17 (remake no. 2 back, Tue 8 Dec 1:00 pm): the check card with the remake band.
const L = require('./h-lib.js'); const { W } = require('./h-inj.js'); const { applyBand, INTRO } = require('./h-band.js');
const which = process.argv[2]; // r16 | r17
const REASON = { r16: 'وصلت مكسورة أو فيها عيب: تيشيرت واحد أسود مقاس M وصل فيه خرم، والباقي سليم.', r17: { ar: 'الطباعة باهتة على الصدر', en: 'print is faint on the chest' } };
const DAY = { r16: '2026-12-07T14:00:00+02:00', r17: '2026-12-08T13:00:00+02:00' };
const cases = which === 'r16' ? [['ar', 360], ['en', 360], ['ar', 1366], ['en', 1366]] : [['en', 1366], ['ar', 360]];
(async () => {
  const b = await L.chromium.launch();
  for (const [lang, w] of cases) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 1500 : 1000 });
    await p.clock.setFixedTime(new Date(DAY[which])); // the dashboard's clock says the day of the timeline (no date is printed on this card)
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
    await p.evaluate(applyBand, { T: W[lang], pays: 'house', src: which === 'r16' ? 'customer' : 'check', nth: which === 'r17' ? 2 : 0, reason: which === 'r16' ? REASON.r16 : REASON.r17[lang], intro: INTRO[lang] });
    const clip = await p.evaluate(() => { const row = document.querySelector('.queue-row.is-making'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150);
      let h = row.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; if (!h && row.parentElement) { h = row.parentElement.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; }
      const r = row.getBoundingClientRect(); const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top - 40) - 10); return { x: 0, y: top, width: innerWidth, height: Math.min(innerHeight - top, r.bottom + 12 - top) }; });
    await p.waitForTimeout(300);
    await L.save(p, `${which}-${which === 'r16' ? 'check' : 'second'}-${lang}-${w}`, { clip }); await p.context().close();
  }
  await b.close();
})();
