const P = require('./d-parts.js'); const L = P.L;
const O = require(L.SCR + '/orders.json');
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
// wording: ux-spec-2 section 4 and "Changes after the first drawing" sections 2 and 5, letter for letter
const T = {
  ar: { after: 'أول ما التحويل يتأكد، فريقنا هيحط اللمعة ويبعتلك بروفة.', work: 'فريقنا بيحط اللمعة. هنبعتلك بروفة توافق عليها.', await: 'عملنالك بروفة جديدة. من فضلك راجعها ووافق عليها علشان الطباعة تبدأ.', btn: 'راجع البروفة ووافق عليها', yours: 'طلبك: ', words: 'الاسم بس من غير اللوجو.', rej: 'وصل طلبك. فريقنا هيعدّل اللمعة ويبعتلك بروفة جديدة.', wait: 'الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.', cart: 'لمعة بارزة 3D · الأمام · فريقنا هيحطها',
    item: { b: 'فريقنا بيحط اللمعة', c: 'في بروفة مستنياك', d: 'فريقنا بيعدّل اللمعة' }, placed: { a: 'استلمنا طلبك. فريقنا هيبدأ في اللمعة أول ما التحويل يتأكد.', b: 'استلمنا طلبك. فريقنا بيحط اللمعة الأول.', c: 'راجع البروفة ووافق عليها.', d: 'وصل طلبك. هنبعتلك بروفة جديدة.' } },
  en: { after: 'Once your transfer is confirmed, our team places the gloss and sends you a proof.', work: "Our team is placing your gloss. We'll send you a proof to approve.", await: 'We made a new proof for you. Please check it and approve it so printing can start.', btn: 'Check and approve the proof', yours: 'You asked: ', words: 'The name only, without the logo.', rej: 'We got your request. Our team will change the gloss and send you a new proof.', wait: 'Your order goes to the printer or workshop after you approve the proof.', cart: '3D raised gloss · Front · our team places it',
    item: { b: 'Our team is placing the gloss', c: 'A proof is waiting for you', d: 'Our team is changing the gloss' }, placed: { a: "We've got your order. Our team starts on the gloss once your transfer is confirmed.", b: "We've got your order. Our team is placing the gloss first.", c: 'Check the proof and approve it.', d: 'We got your request. A new proof is coming.' } },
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
        const lang0 = document.documentElement.lang === 'ar' ? 'ar' : 'en';
        const walk = (n) => { if (n.nodeType === 3) { n.textContent = n.textContent.replace(/(٢٢٥|225)/g, lang0 === 'ar' ? '٥٠٥' : '505').replace(/(١٥٠|150)/g, lang0 === 'ar' ? '٤٣٠' : '430').replace(/1005/g, '1003'); } else [...n.childNodes].forEach(walk); };
        walk(document.querySelector('main')); { const w2 = (n) => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/1005/g, '1003'); else [...n.childNodes].forEach(w2); }; w2(document.querySelector('h1') || document.body); document.querySelectorAll('h1, h2').forEach(w2); }
        // no tracking card, no order actions, no delivery line with a date (ruling 19)
        ['.track-card', '.order-actions', '.dlv-top'].forEach((s) => { const e = document.querySelector(s); if (e) e.style.display = 'none'; });
        document.querySelectorAll('main *').forEach((e) => { if (e.children.length <= 1 && /🚚|الاستلام المتوقع|expected by|Expected/i.test(e.textContent) && e.textContent.length < 160) e.style.display = 'none'; });
        const item = document.querySelector('.order-items .cart-item');
        const st = item.querySelector('.item-approved');
        const cls = { a: 'wait-pay', b: 'review', c: 'awaiting_approval', d: 'review' }[fr];
        const body = { a: `<p>${t.after}</p>`, b: `<p>${t.work}</p>`, c: `<p>${t.await}</p><p>${t.wait}</p><a class="btn btn-sm btn-primary" href="#" style="min-height:44px;display:inline-flex;align-items:center">${t.btn}</a>`, d: `<p><strong>${t.yours}<bdi>${t.words}</bdi></strong></p><p>${t.rej}</p>` }[fr];
        const html = `<div class="item-proof-state ${cls}">${body}</div>`;
        if (st) st.outerHTML = html; else item.querySelector('div:nth-child(2)').insertAdjacentHTML('beforeend', html);
        const d = item.querySelector('div:nth-child(2)'); const first = [...d.children].find((e) => /كارت|cards/.test(e.textContent));
        if (first) first.insertAdjacentHTML('beforeend', `<br>${t.cart}`);
        // the item line and the order line of the team variant
        const lab = item.querySelector('.status-label'); if (lab && fr !== 'a') lab.textContent = t.item[fr];
        const ps = document.querySelector('.pay-state');
        if (fr === 'a') { ps.querySelector('h3').insertAdjacentHTML('afterend', `<p>${t.placed.a}</p>`); document.querySelectorAll('.pm-to-line').forEach((e, i) => { if (i > 0) e.style.display = 'none'; }); const l2 = ps.querySelectorAll('ol li')[1]; if (l2) l2.style.display = 'none'; }
        else { const p = ps.querySelector('p'); if (p) { p.textContent = t.placed[fr]; p.style.display = ''; } }
        const h = document.querySelector('.page-head h1'); const y = (fr === 'a' ? ps : h).getBoundingClientRect().top + scrollY - 124; window.scrollTo(0, y);
      }, { t, fr });
      await page.waitForTimeout(300);
      console.log(lang, fr, JSON.stringify(await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, date: /الاستلام المتوقع|expected by/i.test([document.querySelector("main").innerText].join(' ')) }))));
      await L.save(page, `t03${fr}-${{ a: 'not-paid', b: 'working', c: 'proof-waiting', d: 'change-asked' }[fr]}-${lang}-360`);
      await page.context().close();
    }
  }
  await b.close();
})();
