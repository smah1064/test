const F = require('./f-lib.js'); const X = require('./f-form.js');
const only = process.argv[2];
async function shoot(b, { lang, w, name, kind = 'lines', counts, err, focusFirst, scrollTo = 'pieces', kindChip = 'damaged', itemId = F.ITEM, route, h }) {
  const p = await F.open(b, { lang, w, h });
  if (route) await p.route(`**/api/orders/${F.ID}?*`, async (r) => { const res = await r.fetch(); const j = await res.json(); route(j); await r.fulfill({ response: res, json: j }); });
  if (route) { await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1800); }
  await F.openForm(p, { pick: itemId });
  await p.evaluate((k) => { const c = document.getElementById('help-kind-' + k); c.click(); }, kindChip); await p.waitForTimeout(300);
  await X.addAssets(p); await X.loadOrder(p);
  if (route) await p.evaluate((j) => {}, null);
  await p.evaluate(`(${X.inject.toString()})(${JSON.stringify({ W: X.W[lang], kind, counts, err, focusFirst, itemId })})`);
  await p.waitForTimeout(400);
  await p.evaluate((s) => {
    const body = document.querySelector('.help-sheet-body'); const el = document.querySelector('.ask-pieces');
    if (s === 'pieces') { body.scrollTop = el.offsetTop - 8 - (body.offsetTop || 0) + 0; const r = el.getBoundingClientRect(), br = body.getBoundingClientRect(); body.scrollTop += r.top - br.top - 8; }
    else if (s === 'end') body.scrollTop = body.scrollHeight;
    else if (s === 'top') body.scrollTop = 0;
  }, scrollTo);
  await p.waitForTimeout(300);
  await F.save(p, name); await p.context().close();
}
(async () => {
  const b = await F.chromium.launch();
  const sets = [['ar', 360], ['en', 360], ['ar', 1366]];
  for (const [lang, w] of sets) {
    if (only && only !== 'form') break;
    const h = w === 1366 ? 1000 : 800;
    await shoot(b, { lang, w, h, name: `r11-form-${lang}-${w}`, counts: { 3: 1 }, scrollTo: w === 1366 ? 'top' : 'pieces' });
    await shoot(b, { lang, w, h, name: `r11-form-top-${lang}-${w}`, counts: { 3: 1 }, scrollTo: 'top' });
    await shoot(b, { lang, w, h, name: `r11-form-end-${lang}-${w}`, counts: { 3: 1 }, scrollTo: 'end' });
    await shoot(b, { lang, w, h, name: `r11-error-${lang}-${w}`, counts: {}, err: true, focusFirst: true });
  }
  await b.close();
})();
