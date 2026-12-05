const S = require('./s-lib.js'); const { T } = S;
const [,, which, langArg] = process.argv; const langs = langArg ? [langArg] : ['ar', 'en'];
// New words, word for word from ux-spec.md (section "The design"); kept words come from the page (POD.t)
const NEW = {
  ar: { two: 'طلبين: ', few: (n) => `${n} طلبات: `, earliest: (d, o) => `أقرب معاد للعميل: ${d} (طلب <bdi>${o}</bdi>)`, afterOrder: (o, d) => `المعاد ده بعد ما لازم طلب <bdi>${o}</bdi> يوصل للعميل (${d}).`, from2: 'من طلبين: ', sep: '، ' },
  en: { two: '2 orders: ', few: (n) => `${n} orders: `, earliest: (d, o) => `The earliest the customer needs it: ${d} (order <bdi>${o}</bdi>)`, afterOrder: (o, d) => `This day is after order <bdi>${o}</bdi> must reach the customer (${d}).`, from2: 'From 2 orders: ', sep: ' · ' },
};
// runs in the page: restructures the real panel into the proposed one. cfg: {orders:[{no, n, express, day, rows:[i]}], sub:'list'|'count', lang}
function inject(cfg) {
  const L = cfg.N; const panel = document.querySelector('.na-panel');
  const rows = [...panel.querySelectorAll('.q-pick-row')];
  const noOf = (r) => (r.querySelector('.na-sku') || {}).textContent;
  const byNo = {}; rows.forEach((r) => { byNo[noOf(r)] = r; });
  const idNo = {}; rows.forEach((r) => { idNo[r.dataset.pickRow] = noOf(r); });
  // 1. the sub line
  const sub = panel.querySelector('.na-job-sub > span');
  const list = cfg.orders.map((o) => `<bdi>${o.no}</bdi>`).join(L.sep);
  if (cfg.sub === 'count') sub.innerHTML = POD.plural('q.orders', cfg.orders.length);
  else sub.innerHTML = (cfg.orders.length === 2 ? L.two : L.few(POD.num(cfg.orders.length))) + list;
  // 2. the list: one list per order under a heading line
  const card = rows[0].closest('.na-card'); const wrap = rows[0].parentElement; const holder = document.createElement('div');
  cfg.orders.forEach((o, k) => {
    rows.length; const g = document.createElement('div'); if (k) g.style.marginTop = '10px';
    const pcs = POD.plural('wh.ws.pc', o.n);
    const tag = o.express ? ` <span class="na-tag amber">${POD.t('admin.expressBy', { date: POD.day(o.express) })}</span>` : '';
    const dayTxt = !o.express && o.day ? ` · ${POD.t('houses.custDay', { date: POD.day(o.day) })}` : '';
    g.innerHTML = `<p class="q-pick-fh"><bdi class="na-sku">${o.no}</bdi> <span class="muted">· ${pcs}${dayTxt}</span>${tag}</p><div class="na-list"></div>`;
    const ol = g.querySelector('.na-list');
    o.rows.forEach((i) => { const r = typeof i === 'string' ? byNo[i] : byNo[i.clone].cloneNode(true); const s = r.querySelector('.na-sku'); if (s) s.remove(); ol.appendChild(r); });
    holder.appendChild(g);
  });
  wrap.replaceWith(holder);
  // 3. file groups: the order number first
  panel.querySelectorAll('.q-pick-files').forEach((f) => { const p = f.querySelector('p.q-pick-fh'); p.insertAdjacentHTML('afterbegin', `<bdi class="na-sku">${idNo[f.dataset.pickFiles]}</bdi> `); });
}
const run = (p, cfg, lang) => p.evaluate(`(${inject.toString()})(${JSON.stringify(Object.assign({}, cfg, { N: NEW[lang] }))})`);
const setDue = (p, d) => p.evaluate(`(function(){var e=document.getElementById('pick-due'); e.value=${JSON.stringify(d)}; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));})()`).then(() => p.waitForTimeout(700));
const panelTop = (p) => p.evaluate(() => { const b = document.querySelector('.na-panel-body'); if (b) b.scrollTop = 0; });
const O2 = (a, b2) => [Object.assign({ no: 'POD-1029', n: 1, rows: ['POD-1029'] }, a), Object.assign({ no: 'POD-1030', n: 1, rows: ['POD-1030'] }, b2)];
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
        await run(p, { sub: 'count', orders: [{ no: 'POD-1029', n: 1, rows: ['POD-1029'], express: '2026-12-08' }, { no: 'POD-1030', n: 1, rows: ['POD-1030'], day: '2026-12-10' }, { no: 'POD-1019', n: 1, rows: [{ clone: 'POD-1029' }], day: '2026-12-11' }, { no: 'POD-1010', n: 2, rows: [{ clone: 'POD-1030' }, { clone: 'POD-1029' }], day: '2026-12-12' }] }, lang);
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
      await p.evaluate(S.sub('#pick-due', 'center')); await p.waitForTimeout(300);
      await S.shot(p, 's4a-day-same', lang, w);
    }
    if (which === 's4b' || which === 's4c') { // diff: 1030 on 7 Dec
      const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      const warn = which === 's4c';
      if (warn) await setDue(p, '2026-12-09');
      await p.evaluate(({ e }) => { document.querySelector('.send-custday').innerHTML = e; }, { e: N.earliest(await p.evaluate(() => POD.day('2026-12-07')), 'POD-1030') });
      if (warn) await p.evaluate(({ m }) => { const n = document.querySelector('.send-panel .notice.warn'); if (n) n.innerHTML = m; else console.log('no warn'); }, { m: N.afterOrder('POD-1030', await p.evaluate(() => POD.day('2026-12-07'))) });
      const kw = await p.evaluate(() => !!document.querySelector('.send-panel .notice.warn'));
      console.log(lang, w, 'warning element:', kw);
      await p.evaluate(S.sub(warn ? '.send-panel .notice.warn' : '#pick-due', 'center')); await p.waitForTimeout(300);
      await S.shot(p, warn ? 's4c-day-warn' : 's4b-day-differ', lang, w);
    }
    if (which === 's6') { // base: blanks of both orders from one place, one slip
      const p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await p.evaluate(S.sub('.whm', 'start')); if (w === 360) await p.evaluate(() => { const b = document.querySelector('.na-panel-body'); b.scrollTop -= 60; }); await p.waitForTimeout(300);
      await S.shot(p, 's6-blanks', lang, w);
    }
    if (which === 's8') { // late: 1029 express 8 Dec, 1030 late (3 Dec)
      let p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await run(p, { sub: 'list', orders: O2({ express: '2026-12-08' }, { day: '2026-12-03' }) }, lang); await panelTop(p); await p.waitForTimeout(300);
      await S.shot(p, 's8-express-late', lang, w);
      p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
      await setDue(p, '2026-12-08');
      const d3 = await p.evaluate(() => POD.day('2026-12-03'));
      await p.evaluate(({ e }) => { document.querySelector('.send-custday').innerHTML = e; }, { e: N.earliest(d3, 'POD-1030') });
      await p.evaluate(({ m }) => { const n = document.querySelector('.send-panel .notice.warn'); if (n) n.innerHTML = m; }, { m: N.afterOrder('POD-1030', d3) });
      await p.evaluate(S.sub('.send-panel .notice.warn', 'center')); await p.waitForTimeout(300);
      await S.shot(p, 's8b-express-late-day', lang, w);
    }
  }
  await b.close();
})();
