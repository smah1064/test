// r18 afterwards: the queue row of the item checked in parts: «يتعاد: أسود M ×٢ من ٢٣» + «سليم ٢١ من ٢٣، والباقي بيتعاد».
const L = require('./h-lib.js'); const { W } = require('./h-inj.js'); const fs = require('fs');
const CSS = fs.readFileSync(__dirname + '/h-check.css', 'utf8');
(async () => {
  const b = await L.chromium.launch();
  for (const [lang, w] of [['ar', 360], ['en', 1366]]) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 1100 : 900 });
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500); await p.addStyleTag({ content: CSS });
    await p.evaluate(({ T }) => {
      const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]); const num = POD.num;
      const row = document.querySelector('.queue-row[data-job-row]');
      row.querySelector('.jl-redo').textContent = fill(T.row, { list: fill(T.line, { n: num(2) }), of: num(23) });
      const rest = document.createElement('div'); rest.className = 'jl jl-rest small muted'; rest.textContent = fill(T.rest, { done: num(21), all: num(23) });
      row.querySelector('.jl-where').after(rest);
      row.querySelectorAll('.qty-sum .qty-grp').forEach((g) => {
        const dot = g.querySelector('.qty-dot'); if (!/1f2023/i.test(dot.getAttribute('style'))) { g.remove(); return; }
        g.querySelectorAll('.qty-chip').forEach((c) => { if (!/^M×/.test(c.textContent.trim())) c.remove(); });
        g.querySelectorAll('.qty-chip > span b').forEach((x) => { x.textContent = num(2); });
      });
    }, { T: W[lang] });
    const clip = await p.evaluate(() => { const row = document.querySelector('.queue-row[data-job-row]'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); const r = row.getBoundingClientRect(); const h = [...document.querySelectorAll('#tab-queue h2, #tab-queue h3')][0]; const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top) - 10); return { x: 0, y: top, width: innerWidth, height: r.bottom + 12 - top }; });
    await p.waitForTimeout(300); await L.save(p, `r18-card-${lang}-${w}`, { clip }); await p.context().close();
  }
  await b.close();
})();
