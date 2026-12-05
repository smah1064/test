// h4a: gloss.front.done toast after c02c (price 380), 360 and 1366.
process.env.VW = process.argv[3] || '360'; process.env.VH = process.env.VW === '1366' ? '768' : '780';
const B = require('./h-build.js'); const C = require('./h-c-copy.js'); const L = require('./h-lib.js'); const T = require('./h-text.js');
const langs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['ar', 'en'];
(async () => {
  for (const lang of langs) {
    const R = await B.build(lang); const { p } = R; const X = T[lang]; const W = C.TX[lang];
    await C.inject(p, lang);
    if (+process.env.VW >= 500) await p.evaluate(() => { document.body.classList.remove('gl-mock'); document.querySelectorAll('.flyout .fly-close').forEach((e) => e.click()); const a = document.querySelector('.tool.active'); if (a) a.click(); const f = document.getElementById('flyout-text'); if (f && f.offsetParent) { document.querySelector('.tool[data-flyout="text"]').click(); } });
    else { await p.evaluate(() => document.querySelector('#ed-prod').click()); await p.waitForTimeout(700); }
    await p.waitForTimeout(500); console.log('dock', await p.evaluate(() => [document.body.className, [...document.querySelectorAll('.flyout')].filter((f) => f.offsetParent).map((f) => f.id)]));
    await p.evaluate(() => document.querySelector('.gloss-chip[data-choice=both]').click()); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('.gloss-chip[data-choice=front]').click()); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById('toast-root').innerHTML = ''; });
    console.log(await p.evaluate(() => [document.querySelector('.gloss-chip.active') && document.querySelector('.gloss-chip.active').dataset.choice, document.getElementById('price').textContent, !!document.querySelector('.gl-field'), !!document.querySelector('.gloss-field')]));
    await p.evaluate(() => { const sc = document.querySelector('.panel-scroll'); sc.style.scrollBehavior = 'auto'; const f = document.querySelector('.gloss-chip').closest('.field'); sc.scrollTop += f.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4; });
    await p.addStyleTag({ content: 'body.editor-page.gloss-page .toast-action{min-height:44px;min-width:44px;white-space:nowrap;flex:none}' });
    console.log('body', await p.evaluate(() => document.body.className));
    await p.evaluate(({ m, u }) => { POD.toast(m, null, { label: u, run() {} }); }, { m: X.frontDone, u: X.undo });
    await p.addStyleTag({ content: +process.env.VW < 500 ? '#toast-root{bottom:84px !important}' : '#toast-root{bottom:72px !important}' });
    await p.waitForTimeout(600);
    const info = await p.evaluate(() => { const t = document.querySelector('#toast-root .toast'), a = document.querySelector('#toast-root .toast-action'); const r = t && t.getBoundingClientRect(), q = a && a.getBoundingClientRect(); return { toast: r && [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], action: q && [Math.round(q.width), Math.round(q.height)], hs: document.documentElement.scrollWidth > innerWidth }; });
    console.log(lang, process.env.VW, JSON.stringify(info));
    await p.mouse.move(660, 30); const hold = await p.evaluate(() => { const t = document.getElementById('toast-root'); return !!t; });
    await L.save(p, `h4a-front-done-${lang}-${process.env.VW}`);
    await R.c.close(); await R.b.close();
  }
})();
