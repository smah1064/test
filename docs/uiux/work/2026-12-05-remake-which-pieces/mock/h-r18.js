// r18 (Mon 7 Dec, 2:00 pm): the piece step at the check of remake no. 1, found faulty again: ONE row, black M «من ١», ×1 (ux-spec 10.2).
// r18b-step (arg: first): the first check, every line of the item capped at its ordered count, black M ×2 (2 of 23 faint).
// Management signed in: the charge line (Q4, 10.11). Uses G's shared stepper (pieces-shared.js/.css) and its `pieces-fit` rule.
const L = require('./h-lib.js'); const { W } = require('./h-inj.js'); const { applyBand, INTRO } = require('./h-band.js'); const fs = require('fs');
const CSS = fs.readFileSync(__dirname + '/pieces-shared.css', 'utf8'); const SHARED = fs.readFileSync(__dirname + '/pieces-shared.js', 'utf8');
const mode = process.argv[2] || 'again'; // again | first
const REASON = { ar: 'الطباعة باهتة على الصدر', en: 'print is faint on the chest' };
const COST = { ar: { one: 'الحساب: مفيش، {house} هتعملها تاني ببلاش', many: 'الحساب: مفيش، {house} هتعملهم تاني ببلاش' }, en: { one: 'Charge: none, {house} makes it again free', many: 'Charge: none, {house} makes them again free' } };
const cases = mode === 'again' ? [['ar', 360], ['en', 360], ['en', 1366]] : [['ar', 360]];
(async () => {
  const b = await L.chromium.launch();
  for (const [lang, w] of cases) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 780 : 900 });
    await p.clock.setFixedTime(new Date('2026-12-07T14:00:00+02:00'));
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
    await p.addStyleTag({ content: CSS }); await p.addScriptTag({ content: SHARED });
    if (mode === 'again') await p.evaluate(applyBand, { T: W[lang], pays: 'house', src: 'customer', nth: 0, reason: 'وصلت مكسورة أو فيها عيب: تيشيرت واحد أسود مقاس M وصل فيه خرم، والباقي سليم.', intro: INTRO[lang] }); // the card behind the dialog is r16's (before its chips are read below)
    await p.evaluate(() => document.querySelector('.queue-row.is-making [data-redo]').click()); await p.waitForTimeout(800);
    await p.fill('dialog.ask-form[open] textarea', mode === 'again' ? REASON[lang] : (lang === 'ar' ? 'الطباعة باهتة على الصدر في قطعتين' : 'print is faint on the chest on two pieces'));
    await p.evaluate(({ mode, cost }) => {
      const dlg = document.querySelector('dialog.ask-form[open]');
      let lines = []; let k = 0;
      if (mode === 'again') lines = [{ key: 0, color: { name: document.documentElement.lang.startsWith('ar') ? 'أسود' : 'Black', hex: '#1f2023' }, line: 'M', qty: 1 }];
      else document.querySelectorAll('.queue-row.is-making .qty-sum .qty-grp').forEach((g) => { const name = g.querySelector('b').textContent.replace(/:\s*$/, ''); const hex = g.querySelector('.qty-dot').style.background;
        g.querySelectorAll('.qty-chip').forEach((c) => { const m = c.querySelector('span').textContent.trim().match(/^(.+?)×(.+)$/); lines.push({ key: k++, color: { name, hex }, line: m[1], qty: Number(String(m[2]).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) }); }); });
      const lang = document.documentElement.lang.startsWith('ar') ? 'ar' : 'en';
      const pm = PiecesMock.build({ lines, counts: mode === 'again' ? { 0: 1 } : { 3: 2 }, lang, hints: [PiecesMock.words[lang].whichHint], total: mode === 'again' ? (() => lang === 'ar' ? 'هتتعمل تاني: القطعة دي' : 'To be made again: this piece') : true }); // remake.totalRemade.oneOfOne (10.14) // no «العميل اختار…» at the check
      const pays = [...dlg.querySelectorAll('fieldset, .field')].find((x) => x.querySelector('input[type=radio]'));
      PiecesMock.fit(dlg); pays.before(pm.el);
      const c = document.createElement('p'); c.className = 'na-note'; c.style.margin = '0 0 10px'; c.innerHTML = cost.replace('{house}', '<bdi>Cairo Print House</bdi>');
      pm.el.after(c); pm.reveal();
    }, { mode, cost: mode === 'again' ? COST[lang].one : COST[lang].many });
    await p.waitForTimeout(400);
    await L.save(p, mode === 'again' ? `r18-step-${lang}-${w}` : `r18b-step-${lang}-${w}`); await p.context().close();
  }
  await b.close();
})();
