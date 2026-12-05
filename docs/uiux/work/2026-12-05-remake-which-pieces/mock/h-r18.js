// r18 (question 1): the piece step at the check, using G's shared stepper (pieces-shared.js/.css, not edited).
const L = require('./h-lib.js'); const fs = require('fs');
const CSS = fs.readFileSync(__dirname + '/pieces-shared.css', 'utf8');
const SHARED = fs.readFileSync(__dirname + '/pieces-shared.js', 'utf8');
const cases = [['ar', 360], ['en', 1366]];
(async () => {
  const b = await L.chromium.launch();
  for (const [lang, w] of cases) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 780 : 900 });
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
    await p.addStyleTag({ content: CSS }); await p.addScriptTag({ content: SHARED });
    await p.evaluate(() => document.querySelector('.queue-row.is-making [data-redo]').click()); await p.waitForTimeout(800);
    await p.evaluate(() => {
      const dlg = document.querySelector('dialog.ask-form[open]'); 
      // the item's real lines, read from its chips (colour, size, qty)
      const row = document.querySelector('.queue-row.is-making'); const lines = []; let k = 0;
      row.querySelectorAll('.qty-sum .qty-grp').forEach((g) => {
        const name = g.querySelector('b').textContent.replace(/:\s*$/, ''); const hex = g.querySelector('.qty-dot').style.background;
        g.querySelectorAll('.qty-chip').forEach((c) => { const m = c.querySelector('span').textContent.trim().match(/^(.+?)×(.+)$/); lines.push({ key: k++, color: { name, hex }, line: m[1], qty: Number(String(m[2]).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) ) }); });
      });
      const pm = PiecesMock.build({ lines, counts: { 3: 2 }, lang: document.documentElement.lang.startsWith('ar') ? 'ar' : 'en', hints: [PiecesMock.words[document.documentElement.lang.startsWith('ar') ? 'ar' : 'en'].whichHint] });
      const pays = [...dlg.querySelectorAll('fieldset, .field')].find((x) => x.querySelector('input[type=radio]'));
      PiecesMock.fit(dlg); pays.before(pm.el); pm.reveal(); window.__pm = pm;
    });
    await p.waitForTimeout(400);
    await L.save(p, `r18-step-${lang}-${w}`); await p.context().close();
  }
  await b.close();
})();
