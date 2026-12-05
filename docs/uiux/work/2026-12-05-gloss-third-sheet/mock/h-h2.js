// h2: the check chip of a team item. a = today (before), b = after (check.okTeam, neutral .idle chip, no tick).
const H = require('./h-parts.js'); const { L, T } = H;
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) for (const fr of ['a', 'b']) {
    const page = await H.setup(b, lang, 360); const W = H.P.W2[lang], X = T[lang];
    await H.setPrice(page, 380); await page.waitForTimeout(2500);
    await page.evaluate(({ W, X, fr }) => {
      const p = document.createElement('p'); p.className = 'gloss-inside-note'; p.setAttribute('role', 'status'); p.textContent = W.printNote;
      const sw = document.querySelector('.stage-wrap'); sw.appendChild(p);
      const c = document.getElementById('check-chip');
      if (fr === 'b') { c.className = 'check-chip idle'; c.innerHTML = '<span>' + X.okTeam + '</span>';
        c.style.cssText += ';white-space:normal;max-width:236px;text-align:start;line-height:1.35;border-radius:22px;min-height:44px;height:auto;padding:6px 14px;display:inline-flex;align-items:center;font-size:13px'; }
      c.style.top = '66px';
      const r = c.getBoundingClientRect(), w = sw.getBoundingClientRect();
      p.style.top = Math.round(r.bottom - w.top + 8) + 'px';
      window.__r = [Math.round(r.width), Math.round(r.height)];
    }, { W, X, fr });
    console.log(lang, fr, 'chip', await page.evaluate(() => window.__r), 'h-scroll', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await page.waitForTimeout(300);
    await L.save(page, `h2${fr}-chip-${fr === 'a' ? 'before' : 'after'}-${lang}-360`);
    await page.context().close();
  }
  await b.close();
})();
