const L = require('./b-lib');
(async () => {
  const b = await L.chromium.launch();
  const page = await L.newPage(b, { lang: 'ar', w: 360, h: 780, dsf: 2 });
  await L.openEditor(page, 'foldedcards');
  const r = await page.evaluate(() => {
    const out = [];
    const f = (e, d) => { if (d > 3) return; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); out.push('  '.repeat(d) + e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ').join('.') : '') + ` [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] ${cs.position}`); [...e.children].forEach((c) => f(c, d + 1)); };
    f(document.querySelector('.editor-grid') || document.body.querySelector('main') || document.body, 0);
    return out.join('\n');
  });
  console.log(r.slice(0, 5000));
  await b.close();
})();
