const F = require('./f-lib.js'); const X = require('./f-form.js');
(async () => { const b = await F.chromium.launch();
 for (const [lang, w] of [['ar', 360], ['en', 360], ['ar', 1366]]) {
  const p = await F.open(b, { lang, w, h: 800 }); await F.openForm(p); await X.addAssets(p); await X.loadOrder(p);
  await p.evaluate(`(${X.inject.toString()})(${JSON.stringify({ W: X.W[lang], kind: 'lines', counts: { 3: 1 }, itemId: F.ITEM })})`);
  console.log(lang, w, await p.evaluate(() => { const r = (s) => [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect()); const bt = r('.ask-pieces .qty-step .btn'); const rows = r('.ask-pieces .ap-row'); const f = r('.help-send')[0];
   return { stepperMin: Math.min(...bt.map((x) => Math.min(x.width, x.height))), rowMin: Math.min(...rows.map((x) => x.height)), sendH: f.height, n: rows.length, narrow: [...document.querySelectorAll('.ask-pieces *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1).length }; }));
  await p.context().close(); }
 await b.close(); })();
