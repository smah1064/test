// r10 BEFORE: today's customer form (whole line only), untouched.
const F = require('./f-lib.js');
(async () => {
  const b = await F.chromium.launch();
  for (const [lang, w] of [['ar', 360], ['en', 360]]) {
    const p = await F.open(b, { lang, w }); await F.openForm(p);
    await F.save(p, `r10-form-before-${lang}-${w}`); await p.context().close();
  }
  await b.close();
})();
