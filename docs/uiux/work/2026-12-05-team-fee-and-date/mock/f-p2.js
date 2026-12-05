const { buildCart, F } = require('./f-p2lib.js');
const args = process.argv.slice(2); const langs = args.find((a) => /^(ar|en)$/.test(a)) ? [args.find((a) => /^(ar|en)$/.test(a))] : ['ar', 'en'];
const only = args.find((a) => /^p2/.test(a));
const TX = {
  ar: { by: 'بتتحسب من يوم ما توافق على بروفة اللمعة', hint: 'طلبك كله بيتشحن مع بعض بعد ما توافق على بروفة اللمعة. عايز الحاجات التانية توصل قبل كده؟ اطلبها في طلب لوحده.', line: 'لمعة بارزة 3D · الأمام · فريقنا هيحطها',
    mail: { h: 'أهلًا منة،', body: 'شكرًا لطلبك! استلمنا طلبك وهنبدأ نعمل كل قطعة مخصوص ليك. هنتواصل معاك قبل الشحن.', no: 'طلب رقم', nn: '١٠٠٣', it: 'كروت شخصية', sub: 'المنتجات', ship: 'الشحن', tot: 'الإجمالي', pre: 'الدفع مقدّمًا', std: 'توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة', exp: '⚡ توصيل سريع خلال يومين عمل من موافقتك على بروفة اللمعة', expLbl: '⚡ توصيل سريع', s2: '١٧٥ ج.م.', t2: '٥٥٥ ج.م.', track: 'تابع طلبك', m: (n) => '٣٨٠ ج.م.', t: '٤٥٥ ج.م.', s: '٧٥ ج.م.', brand: 'إبداع', old: 'توصيل عادي خلال ٥ أيام عمل من تأكيد الدفع' } },
  en: { by: 'Counted from the day you approve the gloss proof', hint: 'Your whole order ships together, after you approve the gloss proof. Want the other items sooner? Order them separately.', line: '3D raised gloss · Front · our team places it',
    mail: { h: 'Hi Menna,', body: 'Thank you for your order! We have received it and will make each item just for you. We will contact you before shipping.', no: 'Order no.', nn: '1003', it: 'Business Cards', sub: 'Items', ship: 'Shipping', tot: 'Total', pre: 'Payment in advance', std: 'Standard delivery within 5 business days of your approval of the gloss proof', exp: '⚡ Express delivery within 2 business days of your approval of the gloss proof', expLbl: '⚡ Express delivery', s2: 'EGP 175', t2: 'EGP 555', track: 'Track your order', t: 'EGP 455', m: () => 'EGP 380', s: 'EGP 75', brand: 'ebda3', old: 'Standard delivery within 5 business days of confirmed payment' } }
};
const nd = (lang, n) => (lang === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));
const money = (lang, n) => (lang === 'ar' ? `${nd(lang, n)} ج.م.` : `EGP ${n}`);
const mailBlock = (lang, m, text, express) => {
  const ar = lang === 'ar'; const dir = ar ? 'rtl' : 'ltr';
  const sum = (l, v, b) => `<tr><td style="padding:4px 0;${b ? 'font-weight:700' : ''}">${l}</td><td style="padding:4px 0;text-align:${ar ? 'left' : 'right'};${b ? 'font-weight:700' : ''}">${v}</td></tr>`;
  return `<div style="max-width:560px;margin:0 auto;padding:24px 16px"><div style="font-weight:800;font-size:18px;margin-bottom:16px">${m.brand}</div>
  <div style="background:#fff;border-radius:14px;padding:20px;direction:${dir};text-align:${ar ? 'right' : 'left'}">
    <h2 style="margin:0 0 12px">${m.h}</h2><p style="margin:0 0 16px">${m.body}</p><p style="margin:0 0 12px;font-weight:700">${m.no} ${m.nn}</p>
    <table style="width:100%;border-collapse:collapse"><tr><td style="padding:8px 0;border-bottom:1px solid #eee">${nd(lang, 1)}. ${m.it}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:${ar ? 'left' : 'right'}">${m.m()}</td></tr></table>
    <table style="width:100%;margin-top:12px;border-collapse:collapse">${sum(m.sub, m.m())}${express ? sum(`${m.ship} (${m.expLbl})`, m.s2) : sum(m.ship, m.s)}${sum(`${m.tot} (${m.pre})`, express ? m.t2 : m.t, true)}</table>
    <p style="margin:12px 0 0;font-weight:700">🚚 ${text}</p>
    <p style="margin:20px 0 0"><a href="#" style="background:#ca3d1a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;display:inline-block;font-weight:700">${m.track}</a></p>
  </div></div>`;
};
(async () => {
  const b = await F.chromium.launch();
  for (const lang of langs) {
    const tx = TX[lang];
    const prep = async (page, o) => {
      if (o.express) { await page.click('input[value="express"]', { force: true }).catch(() => {}); await page.waitForTimeout(600); }
      await page.evaluate(({ tx, o, lang }) => {
        document.querySelectorAll('header *').forEach((e) => { if (e.children.length === 0 && /^[A-Za-zء-ي]$/.test(e.textContent.trim())) e.style.display = 'none'; });
        const money = (n) => POD.money(n);
        const items = [...document.querySelectorAll('.cart-item')];
        if (o.team) { items[0].querySelector('.price').textContent = money(380); items[0].querySelector('.meta').insertAdjacentHTML('beforeend', '<br>' + tx.line); }
        if (o.team) ['standard', 'express'].forEach((s) => { const e = document.getElementById('dlv-by-' + s); if (e) e.textContent = tx.by; });
        if (o.hint) { const d = document.querySelector('.dlv-days'); d.insertAdjacentHTML('beforebegin', `<p class="muted small" id="dlv-mixed-hint" style="margin:8px 0 8px">${tx.hint}</p>`); }
      }, { tx: { by: tx.by, hint: tx.hint, line: tx.line }, o, lang });
      await page.evaluate(({ o }) => {
        const money = (n) => POD.money(n);
        if (o.team) { const sub = o.mixed ? 530 : 380, ship = 75, tot = sub + ship + (o.express ? 100 : 0); document.getElementById('subtotal').textContent = money(sub); document.getElementById('shipping').textContent = money(ship); document.getElementById('total').textContent = money(tot); document.getElementById('bar-total').textContent = money(tot);
          const po = document.getElementById('place-order'); po.textContent = po.textContent.replace(/[‎‏]?(EGP\s*)?[\d٠-٩][\s\S]*$/, '') + money(tot); }
        if (o.pointer) { const e = document.querySelector('.delivery-pick'); e.scrollIntoView(); window.scrollBy(0, -110); }
      }, { o });
      await page.evaluate(() => { document.activeElement && document.activeElement.blur(); const st = document.createElement('style'); st.textContent = '.delivery-pick .dlv-opt:focus-within{outline:none}'; document.head.appendChild(st); });
      await page.waitForTimeout(400);
    };
    const frames = [['p2a-before', { n: 1 }], ['p2b-team-only', { n: 1, team: true }], ['p2c-mixed', { n: 2, team: true, mixed: true, hint: true, express: true }]];
    for (const [name, o] of frames) {
      if (only && !name.startsWith(only)) continue;
      const page = await buildCart(b, lang, o.n);
      o.pointer = true; await prep(page, o);
      const m = await page.evaluate(() => { const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }; const by = document.getElementById('dlv-by-standard'); return { sw: document.documentElement.scrollWidth, opt: r(document.querySelector('.dlv-opt')), byFont: getComputedStyle(by).fontSize, byColor: getComputedStyle(by).color, hintFont: document.getElementById('dlv-mixed-hint') && getComputedStyle(document.getElementById('dlv-mixed-hint')).fontSize }; });
      console.log(lang, name, JSON.stringify(m));
      await F.save(page, `${name}-${lang}-360`); await page.context().close();
    }
    if (!only || only.startsWith('p2d')) {
      for (const [nm, text] of [['p2d-email', tx.mail.std], ['p2d-email-express', tx.mail.exp]]) {
        const page = await F.ctxPage(b, { lang, w: 360, h: 640, dsf: 2 });
        await page.setContent(`<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f4f5f7;font-family:Tahoma,Arial,sans-serif;color:#16181d">${mailBlock(lang, tx.mail, text, nm.endsWith('express'))}</body></html>`);
        await page.waitForTimeout(300);
        console.log(lang, nm, await page.evaluate(() => document.documentElement.scrollWidth + 'x' + document.documentElement.scrollHeight));
        await F.save(page, `${nm}-${lang}-360`, { fullPage: true }); await page.context().close();
      }
    }
  }
  await b.close();
})();
