const T = require('./t-lib.js');
const args = process.argv.slice(2); const langs = args.find((a) => /^(ar|en)$/.test(a)) ? [args.find((a) => /^(ar|en)$/.test(a))] : ['ar', 'en'];
const W = { ar: { tile: 'تحويلات للمراجعة', role: 'العمليات', wait: ['طلب واحد مستني الدفع', 'طلبين مستنيين الدفع', '{n} طلبات مستنية الدفع'], chk: ['تحويل واحد للمراجعة', 'تحويلين للمراجعة', '{n} تحويلات للمراجعة'], sep: '، ' },
  en: { tile: 'Transfers to check', role: 'Operations', wait: ['1 order waiting for payment', '2 orders waiting for payment', '{n} orders waiting for payment'], chk: ['1 transfer to check', '2 transfers to check', '{n} transfers to check'], sep: ' · ' } };
const frames = [['q1a-before', null], ['q1b-after', { u: 3, c: 2 }], ['q1b2-after-first-screen', { u: 3, c: 2, first: true }], ['q1c-zero-transfers', { u: 3, c: 0 }], ['q1c-zero-unpaid', { u: 0, c: 2 }]];
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) for (const [name, o] of frames) {
    if (o && o.first && w > 500) continue;
    const page = await T.open(b, { lang, w, h: w > 500 ? 820 : 780, role: 'ops' });
    await page.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await page.waitForTimeout(2200);
    await T.clean(page, 'ops', lang);
    await page.evaluate(({ o, W }) => {
      // the local sign-in's first name is replaced by the role name
      document.querySelectorAll('aside *, nav *').forEach((e) => { if (e.children.length === 0 && /^(أحمد|Ahmed)$/.test(e.textContent.trim())) e.textContent = W.role; if (e.children.length === 0 && /^(أ|A)$/.test(e.textContent.trim())) e.textContent = W.role[0]; });
      if (!o) return;
      const plural = (a, n) => (n === 1 ? a[0] : n === 2 ? a[1] : a[2].replace('{n}', POD.num(n)));
      const pay = document.querySelector('#stats .stat-pay'); const st = document.getElementById('stats');
      if (o.u) pay.querySelector('b').textContent = POD.num(o.u);
      let chk = null;
      if (o.c) { chk = document.createElement('button'); chk.type = 'button'; chk.className = 'card stat stat-act stat-check has'; chk.dataset.qFilter = 'check'; chk.setAttribute('aria-pressed', 'false'); chk.innerHTML = `<b>${POD.num(o.c)}</b><span>${W.tile}</span>`; pay.after(chk); }
      if (!o.u) pay.remove();
      const help = document.querySelector('#awaiting-pay > p.muted'); const parts = [o.u ? plural(W.wait, o.u) : '', o.c ? plural(W.chk, o.c) : ''].filter(Boolean);
      help.insertAdjacentHTML('afterend', `<p class="muted small" id="pay-split" style="margin-top:4px">${parts.join(W.sep)}</p>`);
      document.querySelectorAll('#awaiting-pay-list .pay-row').forEach((r) => { const isChk = Boolean(r.querySelector('.pay-check')); if ((isChk && !o.c) || (!isChk && !o.u)) r.style.display = 'none'; });
      if (!o.first && chk && innerWidth < 500) { chk.scrollIntoView({ inline: 'center', block: 'nearest' }); }
    }, { o, W: W[lang] });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, 0));
    const m = await page.evaluate(() => { const s = document.getElementById('stats'); const c = document.querySelector('.stat-check'); const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), Math.round(b.height)]; }; return { sw: document.documentElement.scrollWidth, statsScrolls: s.scrollWidth > s.clientWidth + 2, tiles: [...s.querySelectorAll('.stat')].length, check: r(c), pay: r(document.querySelector('.stat-pay')) }; });
    console.log(lang, w, name, JSON.stringify(m));
    await T.save(page, `${name}-${lang}-${w}`); await page.context().close();
  }
  await b.close();
})();
