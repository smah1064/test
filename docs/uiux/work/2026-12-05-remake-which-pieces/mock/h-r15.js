// r15 BEFORE (today's check card) and r18 BEFORE (today's «فيه مشكلة: يتعاد» dialog).
const L = require('./h-lib.js');
const [,, what] = process.argv;
const goCheck = async (p) => { await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500); };
const clipOf = (p) => p.evaluate(() => { const row = document.querySelector('.queue-row.is-making'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150);
  let h = row.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; if (!h && row.parentElement) { h = row.parentElement.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; }
  const r = row.getBoundingClientRect(); const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top - 40) - 10); return { x: 0, y: top, width: innerWidth, height: Math.min(innerHeight - top, r.bottom + 12 - top) }; });
(async () => {
  const b = await L.chromium.launch();
  if (what === 'r15') for (const [lang, w] of [['ar', 360], ['ar', 1366]]) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 1500 : 1000 }); await goCheck(p);
    const clip = await clipOf(p); await p.waitForTimeout(300);
    await L.save(p, `r15-before-${lang}-${w}`, { clip }); await p.context().close();
  }
  if (what === 'r18') {
    const p = await L.open(b, { lang: 'ar', w: 360, h: 780 }); await goCheck(p);
    await p.evaluate(() => document.querySelector('.queue-row.is-making [data-redo]').click()); await p.waitForTimeout(800);
    await L.save(p, 'r18-before-ar-360'); await p.context().close();
  }
  await b.close();
})();
