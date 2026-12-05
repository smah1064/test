// r11 special cases, ar 360: one line of several pieces («كام واحدة؟»); packs («كام باكو؟»). Data: the sample order; the mug's count changed in the
// API answer (route) to 5 for the first frame, since the sample's mug is one piece.
const F = require('./f-lib.js'); const fs = require('fs');
(async () => {
  const src = fs.readFileSync(require('path').join(__dirname, 'f-r11.js'), 'utf8');
  const b = await F.chromium.launch();
  const X = require('./f-form.js');
  async function go(name, lang, itemId, kind, counts, route) {
    const p = await F.open(b, { lang, w: 360, h: 800 });
    if (route) { await p.route(`**/api/orders/${F.ID}?*`, async (r) => { const res = await r.fetch(); const j = await res.json(); route(j); await r.fulfill({ response: res, json: j }); }); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1800); }
    await F.openForm(p, { pick: itemId });
    await p.evaluate(() => document.getElementById('help-kind-damaged').click()); await p.waitForTimeout(300);
    if (kind === 'one') await p.evaluate((l) => { const sp = document.querySelector('.help-pick-item:has(input:checked) .help-pick-text span'); const t = l === 'ar' ? '٥ قطع' : '5 pieces'; sp.textContent = sp.textContent + (l === 'ar' ? '، ' : ' · ') + t; }, lang);
    await X.addAssets(p); await X.loadOrder(p);
    await p.evaluate(`(${X.inject.toString()})(${JSON.stringify({ W: X.W[lang], kind, counts, itemId })})`);
    await p.waitForTimeout(300);
    await p.evaluate(() => { const body = document.querySelector('.help-sheet-body'); const lab = document.querySelector('.help-pick-item:has(input:checked)'); const r = lab.getBoundingClientRect(), br = body.getBoundingClientRect(); body.scrollTop += r.top - br.top - 4; });
    await p.waitForTimeout(300);
    await F.save(p, name); await p.context().close();
  }
  const MUG = '14df8c8d-ecf9-4e0d-ad94-b402502f438d', CARDS = '7a25828a-a357-4959-9bbc-46ebc2f91533';
  const five = (j) => { const m = j.items.find((i) => i.id === MUG); m.copies = 5; m.quantities = [{ color: m.color, size: m.size, qty: 5, unitPrice: m.unitPrice, sku: '1002-01-01' }]; };
  for (const lang of ['ar', 'en']) {
    await go(`r11-one-line-${lang}-360`, lang, MUG, 'one', { 0: 2 }, five);
    await go(`r11-packs-${lang}-360`, lang, CARDS, 'packs', { 0: 1 });
  }
  await b.close();
})();
