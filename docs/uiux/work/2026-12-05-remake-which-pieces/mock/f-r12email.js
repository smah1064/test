const F = require('./f-lib.js'); const fs = require('fs');
const E = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/f/emails.json', 'utf8'));
const NEW = {
  ar: { list: 'أسود M ×١، XL ×٢', pieces: '٣ قطع', product: 'تيشيرت كلاسيك',
    answered: (p) => `هنعملك ${p.pieces} من ${p.product} من جديد (${p.list}). تقدر تتابعهم من صفحة طلبك، وهنبعتلك لما يتشحنوا.`,
    shipped: (p) => `عملنالك ${p.pieces} من ${p.product} من جديد، واتشحنوا ودلوقتي في الطريق ليك.`, shippedSubject: 'طلبك رقم ١٠٠١: القطع الجديدة في الطريق' },
  en: { list: 'Black M ×1, XL ×2', pieces: '3 pieces', product: 'Classic T-Shirt',
    answered: (p) => `We are making ${p.pieces} of your ${p.product} again (${p.list}). You can follow them on your order page, and we will write to you when they ship.`,
    shipped: (p) => `We made ${p.pieces} of your ${p.product} again, and they have shipped.`, shippedSubject: 'Order no. 1001: your new pieces are on their way · ebda3' },
};
const TODAY = { ar: { answered: 'هنعملك القطعة (تيشيرت كلاسيك) من جديد. هتلاقي هي فين في صفحة طلبك، وهنبعتلك لما تتشحن.', shipped: 'عملنالك تيشيرت كلاسيك من جديد، واتشحن ودلوقتي في الطريق ليك.' },
  en: { answered: 'We are making the piece (Classic T-Shirt) again for you. Your order page shows where it is, and we will write to you when it ships.', shipped: 'We made your Classic T-Shirt again, and it has shipped: it is on its way to you.' } };
(async () => {
  const b = await F.chromium.launch();
  for (const lang of ['ar', 'en']) for (const kind of ['shipped', 'answered']) for (const many of [false, true]) {
    let { subject, html } = E[lang][kind]; const N = NEW[lang];
    if (many) { if (!html.includes(TODAY[lang][kind])) throw new Error('sentence not found ' + lang + kind); html = html.replace(TODAY[lang][kind], N[kind](N)); if (kind === 'shipped') subject = N.shippedSubject; }
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const bar = `<div style="background:#fff;border-bottom:1px solid #d5d8de;padding:10px 16px;font:14px/1.5 Arial,sans-serif;direction:${dir};color:#16181d"><div style="color:#667;font-size:12px">${lang === 'ar' ? 'الموضوع' : 'Subject'}</div><b>${subject}</b></div>`;
    html = html.replace(/(<body[^>]*>)/, `$1${bar}`);
    const ctx = await b.newContext({ viewport: { width: 360, height: 700 }, deviceScaleFactor: 2 }); const p = await ctx.newPage(); p.errors = []; p.lang = lang;
    await p.setContent(html, { waitUntil: 'load' });
    const h = await p.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height)); await p.setViewportSize({ width: 360, height: h });
    await F.save(p, `r12-email-${kind}-${many ? 'many' : 'one'}-${lang}-360`); await ctx.close();
  }
  await b.close();
})();
