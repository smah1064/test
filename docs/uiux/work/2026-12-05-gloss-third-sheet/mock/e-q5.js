// h5a-cart-mixed-after: a REAL two-sided card with gloss on both sides in the real cart (real print line «الطباعة: الأمام + الخلف»),
// then the item line gets the spec's words and the team fee (+50): 430 + 50 = 480; with shipping 75: 505 + 50 = 555.
const P = require('./e-parts.js'); const { L, WD } = P;
(async () => {
  const b = await L.chromium.launch();
  for (const lang of ['ar', 'en']) {
    const w = WD[lang];
    const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 });
    await L.openEditor(page, lang); await L.uploadCard(page, lang);
    await page.evaluate(() => { const t = [...document.querySelectorAll('[data-side]')].find((e) => e.dataset.side === 'back'); t && t.click(); }); await page.waitForTimeout(1200);
    await L.uploadCard(page, lang);
    await page.evaluate(() => document.querySelector('.gloss-chip[data-choice=both]').click()); await page.waitForTimeout(800);
    await page.click('#add-to-cart'); await page.waitForTimeout(2500);
    await page.goto(L.BASE + '/cart', { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
    await page.evaluate(() => { const t = document.querySelector('#toast-root'); if (t) t.innerHTML = ''; });
    const parts = P.seg(lang, 'mixed').join(' · ');
    console.log(lang, 'relabel', await page.evaluate((parts) => { let n = 0; const re = /· (الوجهين|Both sides) · (?=(سلوفان|Matte))/; const walk = (x) => { if (x.nodeType === 3) { if (re.test(x.textContent)) { x.textContent = x.textContent.replace(re, '· ' + parts + ' · '); n++; } } else [...x.childNodes].forEach(walk); }; walk(document.body); return n; }, parts));
    await page.evaluate(() => {
      const ar = document.documentElement.lang === 'ar'; const to = (n) => (ar ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
      const from = (s) => Number(String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, ''));
      const pairs = { 430: 480, 505: 555 };
      const walk = (x) => { if (x.nodeType === 3) x.textContent = x.textContent.replace(/[0-9٠-٩][0-9٠-٩,٬]*/g, (m) => (pairs[from(m)] ? to(pairs[from(m)]) : m)); else if (!/^(SCRIPT|STYLE)$/.test(x.tagName)) [...x.childNodes].forEach(walk); };
      walk(document.body);
    }, null);
    await page.evaluate(({ w }) => { const s = document.querySelector('.proof-line-st'); s.className = 'proof-line-st'; s.textContent = w.proofLineTeam; document.querySelector('.proof-line-sep').style.display = 'none'; }, { w });
    await P.scrollTo(page, '.cart-item', 150);
    console.log(await page.evaluate(() => [document.querySelector('.cart-item .meta').innerText, document.querySelector('.cart-item .price').innerText, document.getElementById('total').innerText, document.getElementById('bar-total') && document.getElementById('bar-total').innerText, document.documentElement.scrollWidth].join(' || ')));
    await L.save(page, `h5a-cart-mixed-after-${lang}-360`);
    await page.context().close();
  }
  await b.close();
})();
