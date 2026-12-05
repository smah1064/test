// r18-card (again case): the queue row afterwards, «يتعاد: أسود M ×١ من ٢٣», no «سليم…» line.
// r18b (arg: first): the first check, 2 of 23 faint: «يتعاد: أسود M ×٢ من ٢٣» + «سليم ٢١ من ٢٣، والباقي بيتعاد» (ar 360).
const L = require('./h-lib.js'); const { W } = require('./h-inj.js');
const mode = process.argv[2] || 'again';
const cases = mode === 'again' ? [['ar', 360], ['en', 1366]] : [['ar', 360]];
(async () => {
  const b = await L.chromium.launch();
  for (const [lang, w] of cases) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 1100 : 900 });
    await p.clock.setFixedTime(new Date('2026-12-07T14:00:00+02:00'));
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
    await p.evaluate(({ T, mode, lang }) => {
      const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]); const num = POD.num; const n = mode === 'again' ? 1 : 2;
      const row = document.querySelector('.queue-row[data-job-row]');
      row.querySelector('.jl-redo').textContent = fill(T.row, { list: fill(T.line, { n: num(n) }), of: num(23) });
      if (mode === 'again' && lang === 'en') { const bd = row.querySelector('.jl-where bdi[dir=auto]'); if (bd) bd.textContent = 'print is faint on the chest'; }
      if (mode === 'first') { const rest = document.createElement('div'); rest.className = 'jl small muted'; rest.textContent = fill(T.rest, { done: num(21), all: num(23) }); row.querySelector('.jl-where').after(rest); }
      row.querySelectorAll('.qty-sum .qty-grp').forEach((g) => {
        const dot = g.querySelector('.qty-dot'); if (!/1f2023/i.test(dot.getAttribute('style'))) { g.remove(); return; }
        g.querySelectorAll('.qty-chip').forEach((c) => { if (!/^M×/.test(c.textContent.trim())) c.remove(); });
        g.querySelectorAll('.qty-chip > span b').forEach((x) => { x.textContent = num(n); });
      });
    }, { T: W[lang], mode, lang });
    const clip = await p.evaluate(() => { const row = document.querySelector('.queue-row[data-job-row]'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); const r = row.getBoundingClientRect(); const h = [...document.querySelectorAll('#tab-queue h2, #tab-queue h3')][0]; const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top) - 10); return { x: 0, y: top, width: innerWidth, height: r.bottom + 12 - top }; });
    await p.waitForTimeout(300); await L.save(p, mode === 'again' ? `r18-card-${lang}-${w}` : `r18b-${lang}-${w}`, { clip }); await p.context().close();
  }
  await b.close();
})();
