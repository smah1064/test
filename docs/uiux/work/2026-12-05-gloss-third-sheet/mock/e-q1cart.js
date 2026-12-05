// h1a-c (cart), h5a (cart, team places one side), h2a-b (cart proof line), h1d + h2c (expanded proof)
const P = require('./e-parts.js'); const { L, WD } = P;
(async () => {
  const b = await L.chromium.launch();
  for (const lang of (process.argv[2] ? [process.argv[2]] : ['ar', 'en'])) {
    const w = WD[lang];
    const item = '.cart-cart-item, .cart-item';
    // ---- plain gloss: before / after
    let page = await P.cartPage(b, lang);
    await P.scrollTo(page, '.cart-item', 150); await L.save(page, `h1a-cart-before-${lang}-360`);
    console.log('relabel', await P.relabel(page, lang, 'plain'));
    await L.save(page, `h1b-cart-after-${lang}-360`);
    // ---- team item, today's approved line (ruling 26) with «جاهز للطباعة»: before for Q2
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await P.relabel(page, lang, 'teamOld'); await P.feePrices(page);
    await P.scrollTo(page, '.cart-item', 150); await L.save(page, `h2a-cart-before-${lang}-360`);
    await P.scrollTo(page, '.cart-item', 150); await L.save(page, `h1c-cart-team-after-${lang}-360`);
    // after: Q2 proof line words, neutral, no tick
    await page.evaluate(({ w }) => { const s = document.querySelector('.proof-line-st'); s.className = 'proof-line-st'; s.textContent = w.proofLineTeam; document.querySelector('.proof-line-sep').style.display = 'none'; }, { w });
    await P.scrollTo(page, '.cart-item', 150); await L.save(page, `h2b-cart-after-${lang}-360`);
    // ---- Q5: both sides, team places the front, she places the back
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await P.relabel(page, lang, 'mixed'); await P.feePrices(page, 50, true);
    await page.evaluate(({ w }) => { const s = document.querySelector('.proof-line-st'); s.className = 'proof-line-st'; s.textContent = w.proofLineTeam; document.querySelector('.proof-line-sep').style.display = 'none'; }, { w });
    await P.scrollTo(page, '.cart-item', 150); await L.save(page, `h5a-cart-mixed-after-${lang}-360`);
    // ---- expanded proof, plain: before / after (the size row)
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await page.click('#tog-0'); await page.waitForTimeout(800);
    await P.scrollTo(page, '.cart-proof-title', 130); await L.save(page, `h1d-proof-before-${lang}-360`);
    await P.relabel(page, lang, 'plain'); await L.save(page, `h1d-proof-after-${lang}-360`);
    // ---- expanded proof, team: before (today's head) / after (head «الفحص تمام»)
    await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await page.click('#tog-0'); await page.waitForTimeout(800);
    await P.relabel(page, lang, 'teamOld'); await P.feePrices(page);
    await P.scrollTo(page, '.cart-proof-title', 130); await L.save(page, `h2c-proof-before-${lang}-360`);
    await page.evaluate(({ w }) => { const h = document.querySelector('.pf-box.pf-pass .pf-head, .pf-box.pf-pass strong, .pf-box.pf-pass b'); window.__h = h ? h.outerHTML : document.querySelector('.pf-box.pf-pass').innerHTML; const box = document.querySelector('.pf-box.pf-pass'); const walk = (x) => { if (x.nodeType === 3 && /جاهز للطباعة|Ready to print/.test(x.textContent)) x.textContent = x.textContent.replace(/جاهز للطباعة|Ready to print/, w.passTeam); else [...x.childNodes].forEach(walk); }; walk(box); }, { w });
    console.log(lang, await page.evaluate(() => [window.__h, document.querySelector('.pf-box.pf-pass').innerText]));
    await L.save(page, `h2c-proof-after-${lang}-360`);
    console.log(lang, 'scrollWidth', await page.evaluate(() => document.documentElement.scrollWidth));
    await page.context().close();
  }
  await b.close();
})();
