const P = require('./d-parts.js'); const L = P.L;
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
// puts the team item into the real cart page (price, meta line, totals)
async function cartTeam(page, lang) {
  const W = P.W2[lang];
  await page.evaluate(({ cart }) => {
    const m = (n) => POD.money(n);
    document.querySelector('.cart-item .price').textContent = m(430);
    const meta = document.querySelector('.cart-item .meta'); meta.insertAdjacentHTML('beforeend', `<br>${cart}`);
    document.getElementById('subtotal').textContent = m(430); document.getElementById('total').textContent = m(505);
    document.getElementById('bar-total').textContent = m(505);
    const po = document.getElementById('place-order'); const mm = m(505); po.textContent = po.textContent.replace(/[\u200e\u200f]?(EGP\s*)?[\d\u0660-\u0669][\s\S]*$/, '') + mm;
  }, { cart: W.cart });
}
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    // A: canvas with the one line (in the pill's place)
    let page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 });
    await L.openEditor(page, lang); await L.uploadCard(page, lang); await P.inject(page);
    const W = P.W2[lang];
    await page.evaluate(({ W }) => {
      document.getElementById('price').textContent = POD.money(430);
      const p = document.createElement('p'); p.className = 'gloss-inside-note'; p.setAttribute('role', 'status'); p.textContent = W.printNote;
      document.querySelector('.stage-wrap').appendChild(p);
      document.getElementById('check-chip').style.top = '66px'; p.style.top = '118px';
    }, { W });
    await page.waitForTimeout(300);
    await L.save(page, `t02a-canvas-${lang}-360`);
    // add to cart (real), then cart frames
    await page.click('#add-to-cart'); await page.waitForTimeout(2500);
    await page.goto(L.BASE + '/cart', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await P.inject(page); await cartTeam(page, lang);
    await page.evaluate(() => { const t = document.querySelector('.toast, #toast-root'); if (t) t.innerHTML = ''; window.scrollTo(0, 150); });
    await page.waitForTimeout(400);
    await L.save(page, `t02b-cart-${lang}-360`);
    // C: checkout proof, one tick
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('#tog-0'); await page.waitForTimeout(700);
    await page.evaluate(({ W, EXTRA }) => {
      const ok = document.getElementById('proof-ok'); if (ok) { ok.querySelector('label.approve-check') && ok.querySelector('label.approve-check').insertAdjacentHTML('afterend', `<p class="muted small gt-later" style="margin:8px 0 0;color:var(--ink-2)">${W.proofLater}</p>`); }
      const o = document.getElementById('proof-ok'); o.scrollIntoView(); const nb = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /مش متاح|isn.t available|unavailable/i.test(e.textContent) && e.closest('.card, form, section')); if (nb) nb.parentElement.style.display = 'none';
      const bx = document.getElementById('proof-ok-box'); if (bx) bx.checked = true; window.scrollBy(0, -EXTRA);
    }, { W, EXTRA: lang === 'en' ? 506 : 330 });
    console.log(await page.evaluate(() => [...document.querySelectorAll('.approve-check')].map((e) => e.offsetParent ? 'vis:' + e.textContent.trim().slice(0, 30) : 'hid')));
    await page.waitForTimeout(300);
    await L.save(page, `t02c-checkout-proof-${lang}-360`);
    await page.context().close();
  }
  await b.close();
})();
