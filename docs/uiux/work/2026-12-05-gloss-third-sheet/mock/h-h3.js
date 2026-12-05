// h3: the black card. a = the locked background tapped in the layers list (black.locked + «غيّر الورق»), b = a dark logo on black (black.check.logo, warn).
process.env.VW = '360'; process.env.VH = '780';
const B = require('./h-build.js'); const C = require('./h-c-copy.js'); const L = require('./h-lib.js'); const T = require('./h-text.js');
const fs = require('fs'); const path = require('path');
const which = process.argv[2] || 'ab'; const langs = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : ['ar', 'en'];
const FIX = 'body.editor-page.gloss-page .toast-action{min-height:44px;min-width:44px;white-space:nowrap;flex:none}';
(async () => {
  for (const lang of langs) {
    const X = T[lang], W = C.TX[lang];
    if (which.includes('a')) {
      const R = await B.buildBlack(lang); const { p } = R;
      await C.inject(p, lang);
      await p.evaluate(() => document.querySelector('#ed-prod').click()); await p.waitForTimeout(700);
      await p.evaluate(({ W, ARN }) => {
        const ul = document.getElementById('layers');
        ul.insertAdjacentHTML('beforeend', `<li class="locked gl-locked gl-tapped" tabindex="0" role="button" style="min-height:44px"><span class="grip" aria-hidden="true" style="visibility:hidden;flex:.55">⋮⋮</span><span dir="auto" class="lname" style="flex:1.45">${W.blackLayer}</span><button data-lock class="on" disabled style="cursor:default" aria-label="${W.blackLayer}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg></button><button class="gl-nodel" aria-hidden="true" tabindex="-1">✕</button></li>`);
        document.querySelectorAll('#layers .lname').forEach((e) => { const t = e.textContent; if (t === 'photo') e.textContent = ARN.photo; if (t === 'logo-light') e.textContent = ARN.logo; });
        const sc = document.querySelector('.panel-scroll'); sc.style.scrollBehavior = 'auto'; sc.scrollTop = sc.scrollHeight;
      }, { W: C.plain(W), ARN: lang === 'ar' ? { photo: 'صورة', logo: 'اللوجو' } : { photo: 'Photo', logo: 'Logo' } });
      await p.addStyleTag({ content: FIX + '\n.gl-tapped{outline:2px solid var(--accent,#ca3d1a);outline-offset:-2px;border-radius:10px}' });
      await p.waitForTimeout(300);
      await p.evaluate(({ m, u }) => { POD.toast(m, null, { label: u, run() {} }); }, { m: X.locked, u: X.lockedGo });
      await p.addStyleTag({ content: '#toast-root{bottom:84px !important}' }); await p.waitForTimeout(400);
      const cov = await p.evaluate(() => { const t = document.querySelector('#toast-root .toast').getBoundingClientRect(), r = document.querySelector('.gl-tapped').getBoundingClientRect(); return { toastTop: Math.round(t.top), rowBottom: Math.round(r.bottom), covered: r.bottom > t.top }; }); console.log('cover-before', JSON.stringify(cov));
      if (process.env.PAD) { await p.evaluate(() => { const ul = document.getElementById('layers'); const t = document.querySelector('#toast-root .toast').getBoundingClientRect(); ul.style.paddingBottom = Math.ceil(t.height + 12) + 'px'; const sc = document.querySelector('.panel-scroll'); sc.scrollTop = sc.scrollHeight; }); await p.waitForTimeout(300); console.log('cover-after', JSON.stringify(await p.evaluate(() => { const t = document.querySelector('#toast-root .toast').getBoundingClientRect(), r = document.querySelector('.gl-tapped').getBoundingClientRect(); return { toastTop: Math.round(t.top), rowBottom: Math.round(r.bottom) }; }))); }
      await p.evaluate((n) => { document.getElementById('price').textContent = POD.money(n); }, 240);
      await p.waitForTimeout(500);
      console.log(lang, 'a', JSON.stringify(await p.evaluate(() => { const t = document.querySelector('#toast-root .toast'), a = document.querySelector('#toast-root .toast-action'), r = t.getBoundingClientRect(), q = a.getBoundingClientRect(), li = document.querySelector('.gl-tapped').getBoundingClientRect(); return { toast: [Math.round(r.top), Math.round(r.width), Math.round(r.height)], action: [Math.round(q.width), Math.round(q.height)], row: Math.round(li.height), hs: document.documentElement.scrollWidth > innerWidth }; })));
      await L.save(p, `h3a-locked-${lang}-360`); await R.c.close(); await R.b.close();
    }
    if (which.includes('b')) {
      const R = await B.buildBlack(lang); const { p } = R;
      await C.inject(p, lang);
      const dark = 'data:image/png;base64,' + fs.readFileSync(path.join(L.OLD, 'logo.png')).toString('base64');
      await p.evaluate(async (dark) => { const c = __editor.canvas; const o = c.getObjects().find((x) => x.__id === 'logo'); await new Promise((r) => o.setSrc(dark, r)); o.setCoords(); c.discardActiveObject(); c.requestRenderAll(); }, dark);
      await p.waitForTimeout(400);
      const name = lang === 'ar' ? 'اللوجو' : 'Logo';
      const msg = X.logo.replace('{name}', W.lq[0] + name + W.lq[1]);
      await p.evaluate(() => document.getElementById('check-chip').click()); await p.waitForTimeout(900);
      await p.evaluate(({ msg }) => {
        document.getElementById('check-list').innerHTML = `<li class="warn" data-issue="0"><span>⚠</span><span>${msg}</span></li>`;
        const c = document.getElementById('check-chip'); c.className = 'check-chip warn'; c.innerHTML = '⚠ <span>' + POD.t('check.issues', { n: POD.num(1) }) + '</span>';
        const g = GL.add('rect', {}); g.remove(); GL.red('logo');
      }, { msg });
      await p.evaluate((n) => { document.getElementById('price').textContent = POD.money(n); }, 240);
      await p.waitForTimeout(400);
      console.log(lang, 'b', msg);
      await L.save(p, `h3b-dark-logo-${lang}-360`); await R.c.close(); await R.b.close();
    }
  }
})();
