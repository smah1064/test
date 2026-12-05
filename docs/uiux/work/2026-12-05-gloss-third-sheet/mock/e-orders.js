// Makes real local orders (test names only): one paid order per language, front gloss chosen in the real editor.
const L = require('./e-lib.js'); const fs = require('fs');
(async () => {
  const b = await L.chromium.launch(); const out = {};
  const tok = fs.readFileSync(L.SCR + '/admtok.txt', 'utf8').trim();
  for (const lang of ['ar', 'en']) {
    const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 1 });
    await L.openEditor(page, lang); await L.uploadCard(page, lang);
    await page.evaluate(() => document.querySelector('.gloss-chip[data-choice=front]').click()); await page.waitForTimeout(800);
    await page.click('#add-to-cart'); await page.waitForTimeout(2500);
    await page.goto(L.BASE + '/cart', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await page.fill('#name', lang === 'ar' ? 'عميل تجريبي' : 'Test Customer'); await page.fill('#phone', '01000000000'); await page.fill('#city', 'Maadi'); await page.fill('#address', 'Test street 1');
    await page.selectOption('#governorate', { index: 1 }); await page.check('#proof-ok-box'); await page.waitForTimeout(400);
    await page.click('#place-order'); await page.waitForURL(/order\?id=/, { timeout: 20000 });
    const u = new URL(page.url()); const id = u.searchParams.get('id'), k = u.searchParams.get('k');
    const r = await fetch(L.BASE + `/api/admin/orders/${id}/payment`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ status: 'paid' }) }); console.log('paid', r.status);
    out[lang] = { id, k }; await page.context().close();
  }
  fs.writeFileSync(L.SCR + '/orders.json', JSON.stringify(out, null, 1)); console.log(out);
  await b.close();
})();
