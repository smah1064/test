// r13: the queue row for the remake (AFTER) and today's row after a whole-item remake (BEFORE).
const L = require('./h-lib.js'); const { W } = require('./h-inj.js');
const which = process.argv[2]; // before | after
(async () => {
  const b = await L.chromium.launch();
  const cases = which === 'before' ? [['ar', 360]] : [['ar', 360], ['en', 1366]];
  for (const [lang, w] of cases) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 1100 : 900 });
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
    if (which === 'after') {
      await p.evaluate(({ T }) => {
        const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]); const num = POD.num;
        const row = document.querySelector('.queue-row[data-job-row]');
        row.querySelector('.jl-redo').textContent = fill(T.row, { list: fill(T.line, { n: num(1) }), of: num(23) });
        // only the remade line's chip (the item's total stays in the order line: «٢٣ قطعة»)
        row.querySelectorAll('.qty-sum .qty-grp').forEach((g) => {
          const dot = g.querySelector('.qty-dot'); if (!/1f2023/i.test(dot.getAttribute('style'))) { g.remove(); return; }
          g.querySelectorAll('.qty-chip').forEach((c) => { if (!/^M×/.test(c.textContent.trim())) c.remove(); });
          g.querySelectorAll('.qty-chip > span b').forEach((x) => { x.textContent = num(1); });
        });
      }, { T: W[lang] });
    }
    // frame: from the section heading to the bottom of the row
    const clip = await p.evaluate(() => { const row = document.querySelector('.queue-row[data-job-row]'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); const r = row.getBoundingClientRect(); const h = [...document.querySelectorAll('#tab-queue h2, #tab-queue h3')][0]; const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top) - 10); return { x: 0, y: top, width: innerWidth, height: r.bottom + 12 - top }; });
    await p.waitForTimeout(300);
    await L.save(p, `r13-${which === 'before' ? 'before-' : ''}${lang === 'ar' ? 'ar' : 'en'}-${w}`.replace('r13-before-ar', 'r13-before-ar'), { clip });
    await p.context().close();
  }
  await b.close();
})();
