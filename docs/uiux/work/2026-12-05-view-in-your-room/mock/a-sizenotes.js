// Designer A: the size chips' labels and price notes (POD.sizeNote, as /design shows them), per product and language.
const { chromium } = require('playwright');
const W = require('./win-shared');
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const lang of ['ar', 'en']) {
    const ctx = await b.newContext(); await W.setLang(ctx, lang); const p = await ctx.newPage();
    await p.goto(W.BASE + '/design?id=ph-poster&product=poster', { waitUntil: 'networkidle' });
    out[lang] = await p.evaluate(async (lang) => {
      const cat = await POD.loadCatalog(); const r = {};
      for (const id of ['poster', 'canvas', 'canvaswide', 'calligraphypanel', 'prayermat', 'mug']) {
        const pr = cat.products.find((x) => x.id === id);
        r[id] = pr.sizes.map((s) => ({ id: s.id, label: POD.tr(s.label), note: POD.sizeNote(pr, s) }));
      }
      return r;
    }, lang);
    await ctx.close();
  }
  require('fs').writeFileSync(__dirname + '/a-sizenotes.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out.ar));
  await b.close();
})();
