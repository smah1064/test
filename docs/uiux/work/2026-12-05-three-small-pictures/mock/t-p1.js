const T = require('./t-lib.js');
const args = process.argv.slice(2); const langs = args.find((a) => /^(ar|en)$/.test(a)) ? [args.find((a) => /^(ar|en)$/.test(a))] : ['ar', 'en'];
const W = {
  ar: { tile: 'تحويلات للمراجعة', role: 'العمليات', title: 'تحويلات للمراجعة', help: 'العميل بعت التحويل والحسابات لسه ماأكّدتوش: مش هيتبعت لمطبعة أو ورشة غير لما يتأكّد.', what: 'التحويلات اللي للمراجعة بس', pill: /تحويل للمراجعة/ },
  en: { tile: 'Transfers to check', role: 'Operations', title: 'Transfers to check', help: 'The customer sent a transfer and Finance has not confirmed it yet: it is not sent to a printer or workshop until it is confirmed.', what: 'transfers to check only', pill: /Transfer to check/ },
};
const frames = [['q1a-before', null], ['q1b-after', { u: 1, c: 1 }], ['q1b2-after-first-screen', { u: 1, c: 1, first: true }], ['q1c-zero-transfers', { u: 1, c: 0 }], ['q1c-zero-unpaid', { u: 0, c: 1 }], ['q1d-filter-check', { u: 1, c: 1, on: true }]];
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) for (const [name, o] of frames) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
    if (o && o.first && w > 500) continue;
    const page = await T.open(b, { lang, w, h: w > 500 ? 820 : 780, role: 'ops' });
    await page.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await page.waitForTimeout(2200);
    await T.clean(page, 'ops', lang);
    if (o && o.on) { await page.evaluate(() => document.querySelector('.stat-pay').click()); await page.waitForTimeout(800); }
    const m = await page.evaluate(({ o, W }) => {
      document.querySelectorAll('aside *, nav *').forEach((e) => { if (e.children.length === 0 && /^(أحمد|Ahmed)$/.test(e.textContent.trim())) e.textContent = W.role; if (e.children.length === 0 && /^(أ|A)$/.test(e.textContent.trim())) e.textContent = W.role[0]; });
      if (!o) return null;
      const g1 = document.getElementById('awaiting-pay'); const rows = [...g1.querySelectorAll('#awaiting-pay-list .pay-row')];
      const isChk = (r) => { const p = r.querySelector('.pay-check'); return Boolean(p && W.pill.test(p.textContent)); };
      const chkRows = rows.filter(isChk); const unpaidRows = rows.filter((r) => !isChk(r));
      // second group: a copy of the first with its own heading and lead line
      const g2 = g1.cloneNode(true); /* keeps the group's own styles (they are keyed to #awaiting-pay in admin-orders.css:197-203); the build uses the same part */ g2.querySelector('#awaiting-pay-list').id = 'awaiting-check-list';
      g2.querySelector('h2').textContent = W.title; g2.querySelector('p.muted').textContent = W.help;
      g1.after(g2);
      const l2 = g2.querySelector('#awaiting-check-list'); const l1 = g1.querySelector('#awaiting-pay-list');
      [...l2.querySelectorAll('.pay-row')].forEach((r) => { if (!isChk(r)) r.remove(); else r.querySelectorAll('.pay-check').forEach((p) => p.remove()); });
      [...l1.querySelectorAll('.pay-row')].forEach((r) => { if (isChk(r)) r.remove(); });
      const pay = document.querySelector('#stats .stat-pay'); const st = document.getElementById('stats');
      const nu = unpaidRows.length, nc = chkRows.length;
      if (nu) pay.querySelector('b').textContent = POD.num(nu);
      let chk = null;
      if (o.c) { chk = document.createElement('button'); chk.type = 'button'; chk.className = 'card stat stat-act stat-check has'; chk.dataset.qFilter = 'check'; chk.setAttribute('aria-pressed', 'false'); chk.innerHTML = `<b>${POD.num(nc)}</b><span>${W.tile}</span>`; pay.after(chk); }
      if (!o.u) { pay.remove(); g1.hidden = true; }
      if (!o.c) g2.hidden = true;
      if (o.on) {
        pay.classList.remove('on'); pay.setAttribute('aria-pressed', 'false'); chk.classList.add('on'); chk.setAttribute('aria-pressed', 'true'); g1.hidden = true;
        const line = document.getElementById('q-showing'); const bb = line.querySelector('span b'); bb.textContent = W.what;
        const sp = line.querySelector('span'); const last = [...sp.childNodes].reverse().find((n) => n.nodeType === 3 && /[(（]/.test(n.nodeValue));
        const cnt = POD.plural('q.orders', nc); last.nodeValue = last.nodeValue.replace(/[(（][^)）]*[)）]/, '(' + cnt + ')');
      }
      if (!o.first && chk && innerWidth < 500) chk.scrollIntoView({ inline: 'center', block: 'nearest' });
      return { nu, nc };
    }, { o, W: W[lang] });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, 0));
    const mm = await page.evaluate(() => { const s = document.getElementById('stats'); const c = document.querySelector('.stat-check'); const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.width), Math.round(b.height)]; }; return { sw: document.documentElement.scrollWidth, check: r(c), pay: r(document.querySelector('.stat-pay')) }; });
    console.log(lang, w, name, JSON.stringify(m), JSON.stringify(mm));
    await T.save(page, `${name}-${lang}-${w}`); await page.context().close();
  }
  await b.close();
})();
