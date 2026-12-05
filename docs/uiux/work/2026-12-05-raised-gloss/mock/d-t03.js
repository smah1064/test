const P = require('./d-parts.js'); const L = P.L;
const O = require(L.SCR + '/orders.json');
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
const T = {
  ar: { after: 'أول ما التحويل يتأكد، فريقنا هيحط اللمعة ويبعتلك بروفة.', work: 'فريقنا بيحط اللمعة. هنبعتلك بروفة توافق عليها.', await: 'عملنالك بروفة جديدة. من فضلك راجعها ووافق عليها علشان الطباعة تبدأ.', btn: 'راجع البروفة ووافق عليها', yours: 'طلبك: ', words: 'الاسم بس من غير اللوجو.', cart: 'لمعة بارزة 3D · الأمام · فريقنا هيحطها' },
  en: { after: 'Once your transfer is confirmed, our team places the gloss and sends you a proof.', work: 'Our team is placing your gloss. We\'ll send you a proof to approve.', await: 'We made a new proof for you. Please check it and approve it so printing can start.', btn: 'Check and approve the proof', yours: 'You asked: ', words: 'The name only, without the logo.', cart: '3D raised gloss · Front · Our team places it' },
};
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const t = T[lang];
    for (const fr of ['a', 'b', 'c', 'd']) {
      const o = O[`${lang}-${fr === 'a' ? 'unpaid' : 'paid'}`];
      const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 });
      await page.goto(`${L.BASE}/order?id=${o.id}&k=${o.k}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
      await P.inject(page);
      await page.evaluate(({ t, fr }) => {
        const m = (n) => POD.money(n);
        // numbers of the team item: 150 + 180 + 100 = 430, shipping 75, total 505
        const walk = (n) => { if (n.nodeType === 3) { n.textContent = n.textContent.replace(/(٢٢٥|225)/g, lang0 === 'ar' ? '٥٠٥' : '505').replace(/(١٥٠|150)/g, lang0 === 'ar' ? '٤٣٠' : '430'); } else [...n.childNodes].forEach(walk); };
        const lang0 = document.documentElement.lang === 'ar' ? 'ar' : 'en';
        walk(document.querySelector('main'));
        const tr = document.querySelector('.track-card'); if (tr) tr.style.display = 'none';
        const oa = document.querySelector('.order-actions'); if (oa) oa.style.display = 'none';
        const dl = document.querySelector('.dlv-top'); if (dl) dl.style.display = 'none';
        const item = document.querySelector('.order-items .cart-item');
        const meta = item.querySelector('.muted, .meta, small'); 
        let st = item.querySelector('.item-approved');
        const cls = { a: 'wait-pay', b: 'review', c: 'awaiting_approval', d: 'review' }[fr];
        const body = { a: `<p>${t.after}</p>`, b: `<p>${t.work}</p>`, c: `<p>${t.await}</p><a class="btn btn-sm btn-primary" href="#" style="min-height:44px;display:inline-flex;align-items:center">${t.btn}</a>`, d: `<p><strong>${t.yours}<bdi>${t.words}</bdi></strong></p><p>${t.work}</p>` }[fr];
        const html = `<div class="item-proof-state ${cls}">${body}</div>`;
        if (st) st.outerHTML = html; else item.querySelector('div:nth-child(2)').insertAdjacentHTML('beforeend', html);
        const h = item.querySelector('h3, strong, b'); 
        const mt = item.querySelector('div:nth-child(2)'); mt.insertAdjacentHTML('afterbegin', '');
      }, { t, fr });
      // the gloss line under the product name (real meta line + the cart wording)
      await page.evaluate(({ t }) => { const d = document.querySelector('.order-items .cart-item > div:nth-child(2)'); const first = [...d.children].find((e) => /كارت|cards/.test(e.textContent)); if (first) first.insertAdjacentHTML('beforeend', `<br>${t.cart}`); }, { t });
      await page.evaluate((fr) => {
        if (fr !== 'a') { document.querySelectorAll('.pay-state.paid p').forEach((e) => { e.style.display = 'none'; }); document.querySelectorAll('.order-items .status-label').forEach((e) => { e.style.display = 'none'; }); }
        else { document.querySelectorAll('.pm-to-line').forEach((e, i) => { if (i > 0) e.style.display = 'none'; }); const l2 = document.querySelectorAll('.pay-state ol li')[1]; if (l2) l2.style.display = 'none'; }
        const h = document.querySelector('.page-head h1'); const y = (fr === 'a' ? document.querySelector('.pay-state') : h).getBoundingClientRect().top + scrollY - 124; window.scrollTo(0, y);
      }, fr);
      await page.waitForTimeout(300);
      console.log(lang, fr, await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight })));
      await L.save(page, `t03${fr}-${{ a: 'not-paid', b: 'working', c: 'proof-waiting', d: 'change-asked' }[fr]}-${lang}-360`);
      await page.context().close();
    }
  }
  await b.close();
})();
