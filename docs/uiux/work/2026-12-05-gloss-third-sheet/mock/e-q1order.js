// h1e (order page item line), h2d (first proof's hint), h2e (after a change). Real order page of a paid local order.
const P = require('./e-parts.js'); const { L, WD } = P; const O = require(L.SCR + '/orders.json');
async function open(b, lang, w) {
  const o = O[lang]; const page = await L.newPage(b, { lang, w, h: w > 500 ? 900 : 780, dsf: 2 });
  await page.goto(`${L.BASE}/order?id=${o.id}&k=${o.k}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  await page.evaluate(() => { document.querySelectorAll('div, p').forEach((e) => { if (e.children.length < 3 && /ADMIN_PASSWORD|emergency/i.test(e.textContent) && e.textContent.length < 250) e.style.display = 'none'; }); });
  return page;
}
// a team item's order page shows no delivery date before her approval (approved T3 / team-fee sheet): tracker card, date lines and the totals card's delivery line are hidden
const hideDates = (page) => page.evaluate(() => {
  ['.track-card', '.dlv-top'].forEach((s) => { const e = document.querySelector(s); if (e) e.style.display = 'none'; });
  document.querySelectorAll('main *').forEach((e) => { if (e.children.length <= 1 && /🚚|الاستلام المتوقع|expected by|Expected/i.test(e.textContent) && e.textContent.length < 160) e.style.display = 'none'; });
});
const toTeamNums = (page) => P.feePrices(page);
async function toItem(page, off = 130) { await P.scrollTo(page, '.order-items .cart-item', off); }
// the proof-state box of the item (recipe of the approved t03c/t03d), with the given paragraphs
async function proofState(page, lang, o) {
  await page.evaluate(({ o }) => {
    ['.track-card', '.order-actions', '.dlv-top'].forEach((s) => { const e = document.querySelector(s); if (e) e.style.display = 'none'; });
    document.querySelectorAll('main *').forEach((e) => { if (e.children.length <= 1 && /🚚|الاستلام المتوقع|expected by|Expected/i.test(e.textContent) && e.textContent.length < 160) e.style.display = 'none'; });
    const item = document.querySelector('.order-items .cart-item'); const st = item.querySelector('.item-approved');
    const html = `<div class="item-proof-state ${o.cls || 'awaiting_approval'}">${o.body}</div>`;
    if (st) st.outerHTML = html; else item.querySelector('div:nth-child(2)').insertAdjacentHTML('beforeend', html);
    const lab = item.querySelector('.status-label'); if (lab) lab.textContent = o.label;
    const ps = document.querySelector('.pay-state'); const p = ps && ps.querySelector('p'); if (p) p.textContent = o.placed;
  }, { o });
}
const W3 = { // approved t03b words (second sheet): the team is placing the gloss, before her first proof
  ar: { work: 'فريقنا بيحط اللمعة. هنبعتلك بروفة توافق عليها.', item: 'فريقنا بيحط اللمعة', placed: 'استلمنا طلبك. فريقنا بيحط اللمعة الأول.' },
  en: { work: "Our team is placing your gloss. We'll send you a proof to approve.", item: 'Our team is placing the gloss', placed: "We've got your order. Our team is placing the gloss first." } };
const T = {
  ar: { label: 'في بروفة مستنياك', placed: 'راجع البروفة ووافق عليها.', waitOld: 'الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.' },
  en: { label: 'A proof is waiting for you', placed: 'Check the proof and approve it.', waitOld: 'Your order goes to the printer or workshop after you approve the proof.' },
};
(async () => {
  const b = await L.chromium.launch();
  for (const lang of (process.argv[2] ? [process.argv[2]] : ['ar', 'en'])) {
    const w = WD[lang], t = T[lang];
    for (const width of lang === 'en' ? [360, 1366] : [360]) {
      const page = await open(b, lang, width);
      await toItem(page); await L.save(page, `h1e-order-before-${lang}-${width}`);
      console.log('relabel', await P.relabel(page, lang, 'plain'));
      await L.save(page, `h1e-order-after-${lang}-${width}`);
      await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(900);
      console.log('relabel', await P.relabel(page, lang, 'team')); await toTeamNums(page);
      await proofState(page, lang, { cls: 'review', body: `<p>${W3[lang].work}</p>`, label: W3[lang].item, placed: W3[lang].placed });
      await hideDates(page); await toItem(page); await L.save(page, `h1f-order-team-after-${lang}-${width}`);
      await page.context().close();
    }
    // first proof: before (today's hint) / after; and after a change
    if (process.env.ONLY_H1F) continue;
    const mk = async (name, body) => {
      const page = await open(b, lang, 360);
      await P.relabel(page, lang, 'team'); await P.feePrices(page);
      await proofState(page, lang, { body, label: t.label, placed: t.placed });
      await toItem(page, 110); await L.save(page, name); console.log(name, 'sw', await page.evaluate(() => document.documentElement.scrollWidth)); await page.context().close();
    };
    const btn = `<a class="btn btn-sm btn-primary" href="#" style="min-height:44px;display:inline-flex;align-items:center">${w.btn}</a>`;
    await mk(`h2d-first-proof-before-${lang}-360`, `<p>${w.todayAwait}</p><p>${t.waitOld}</p>${btn}`);
    await mk(`h2d-first-proof-after-${lang}-360`, `<p>${w.hintTeam}</p>${btn}`);
    await mk(`h2e-after-change-after-${lang}-360`, `<p>${w.hintAgain}</p>${btn}`);
  }
  await b.close();
})();
