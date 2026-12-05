const S = require('./s-lib.js'); const { T } = S;
const { NEW, run, setDue, panelTop, O2 } = require('./s-inj.js');
const [,, which, langArg] = process.argv; const langs = langArg ? [langArg] : ['ar', 'en'];
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) {
    const N = NEW[lang];
    if (which === 's2') { // scenario express: 1029 express by 8 Dec, 1030 day 10 Dec
      let p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await run(p, { sub: 'list', orders: O2({ express: '2026-12-08' }, { day: '2026-12-10' }) }, lang); await panelTop(p); await p.waitForTimeout(300);
      await S.shot(p, 's2-panel', lang, w);
      if (w === 360) { // four orders: the count only in the fixed head (rows are cloned from the two real ones; numbers are the shop's)
        p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
        await run(p, { sub: 'count', orders: [{ no: 'POD-1010', n: 2, rows: [{ clone: 'POD-1030' }, { clone: 'POD-1029' }], day: '2026-12-12' }, { no: 'POD-1019', n: 1, rows: [{ clone: 'POD-1029' }], day: '2026-12-11' }, { no: 'POD-1029', n: 1, rows: ['POD-1029'], express: '2026-12-08' }, { no: 'POD-1030', n: 1, rows: ['POD-1030'], day: '2026-12-10' }] }, lang);
        await p.evaluate(({ lang }) => { document.getElementById('na-panel-h').textContent = lang === 'ar' ? 'ابعت ٥ قطع لمطبعة أو ورشة واحدة' : 'Send 5 pieces to one printer or workshop'; }, { lang });
        await panelTop(p); await p.waitForTimeout(300);
        await S.shot(p, 's2b-panel-four-orders', lang, w);
      }
    }
    if (which === 's3') { // base: both on 10 Dec
      const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await run(p, { sub: 'list', orders: O2({ day: '2026-12-10' }, { day: '2026-12-10' }) }, lang);
      await p.evaluate(S.sub('.q-pick-files', 'start')); if (w === 360) await p.evaluate(() => { const b = document.querySelector('.na-panel-body'); b.scrollTop -= 70; }); await p.waitForTimeout(300);
      await S.shot(p, 's3-files', lang, w);
    }
    if (which === 's4a') { // base: same day, today's line
      const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await run(p, { sub: 'list', orders: O2({ day: '2026-12-10' }, { day: '2026-12-10' }) }, lang);
      await p.evaluate(S.sub('#pick-due', 'center')); await p.waitForTimeout(300);
      await S.shot(p, 's4a-day-same', lang, w);
    }
    if (which === 's4b' || which === 's4c') { // diff: 1030 on 7 Dec
      const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'], h: which === 's4c' && w === 360 ? 870 : undefined });
      const warn = which === 's4c';
      if (warn) { await p.evaluate(() => { const c = document.querySelector('.na-panel .whm input[type=checkbox]'); if (c && c.checked) c.click(); }); await p.waitForTimeout(700); await setDue(p, '2026-12-09'); }
      await run(p, { sub: 'list', orders: O2({ day: '2026-12-10' }, { day: '2026-12-07' }) }, lang);
      await p.evaluate(({ e }) => { document.querySelector('.send-custday').innerHTML = e; }, { e: N.earliest(await p.evaluate(() => POD.day('2026-12-07')), 'POD-1030') });
      if (warn) await p.evaluate(({ m }) => { const n = document.querySelector('.send-panel .notice.warn'); if (n) n.innerHTML = m; else console.log('no warn'); }, { m: N.afterOrder('POD-1030', await p.evaluate(() => POD.day('2026-12-07'))) });
      const kw = await p.evaluate(() => !!document.querySelector('.send-panel .notice.warn'));
      console.log(lang, w, 'warning element:', kw);
      await p.evaluate(S.sub(warn ? '#pick-due' : '#pick-due', warn ? 'start' : 'center')); await p.waitForTimeout(300);
      await S.shot(p, warn ? 's4c-day-warn' : 's4b-day-differ', lang, w);
    }
    if (which === 's6') { // base: blanks of both orders from one place, one slip
      const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await run(p, { sub: 'list', orders: O2({ day: '2026-12-10' }, { day: '2026-12-10' }) }, lang);
      await p.evaluate(S.sub('.na-panel .whm', 'start')); if (w === 360) await p.evaluate(() => { const b = document.querySelector('.na-panel-body'); b.scrollTop -= 60; }); await p.waitForTimeout(300);
      await S.shot(p, 's6-blanks', lang, w);
    }
    if (which === 's8') { // late: 1029 express 8 Dec, 1030 late (3 Dec)
      let p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await run(p, { sub: 'list', orders: O2({ express: '2026-12-08' }, { day: '2026-12-03' }) }, lang); await panelTop(p); await p.waitForTimeout(300);
      await S.shot(p, 's8-express-late', lang, w);
      p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'], h: w === 360 ? 870 : undefined });
      await p.evaluate(() => { const c = document.querySelector('.na-panel .whm input[type=checkbox]'); if (c && c.checked) c.click(); }); await p.waitForTimeout(700);
      await setDue(p, '2026-12-08');
      await run(p, { sub: 'list', orders: O2({ express: '2026-12-08' }, { day: '2026-12-03' }) }, lang);
      const d3 = await p.evaluate(() => POD.day('2026-12-03'));
      await p.evaluate(({ e }) => { document.querySelector('.send-custday').innerHTML = e; }, { e: N.earliest(d3, 'POD-1030') });
      await p.evaluate(({ m }) => { const n = document.querySelector('.send-panel .notice.warn'); if (n) n.innerHTML = m; }, { m: N.afterOrder('POD-1030', d3) });
      await p.evaluate(S.sub('#pick-due', 'start')); await p.waitForTimeout(300);
      await S.shot(p, 's8b-express-late-day', lang, w);
    }
  }
  await b.close();
})();
