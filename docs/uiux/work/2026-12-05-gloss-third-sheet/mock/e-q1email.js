// h1h: the order mail (360). Real emailHtml of src/notify.js (loaded by source in this script only, not edited), fed a real local order.
const P = require('./e-parts.js'); const { L, WD } = P; const O = require(L.SCR + '/orders.json');
const Module = require('module'); const fs = require('fs');
function loadEmailHtml() {
  const f = '/home/user/test/src/notify.js'; const src = fs.readFileSync(f, 'utf8') + '\nmodule.exports.__emailHtml = emailHtml;';
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths('/home/user/test/src'); m._compile(src, f); return m.exports.__emailHtml;
}
(async () => {
  const emailHtml = loadEmailHtml(); const tok = fs.readFileSync(L.SCR + '/admtok.txt', 'utf8').trim();
  const b = await L.chromium.launch();
  for (const lang of ['ar', 'en']) {
    const o = O[lang];
    const lst = await (await fetch(L.BASE + '/api/admin/orders', { headers: { Authorization: 'Bearer ' + tok } })).json(); const arr = Array.isArray(lst) ? lst : lst.orders; const order = arr.find((x) => x.id === o.id);
    const it = order.items[0]; console.log(lang, 'label', JSON.stringify(it.size.label), order.number, Object.keys(order).slice(0, 12).join());
    const links = { base: L.BASE, track: L.BASE + '/order?id=' + o.id, admin: '' };
    for (const [name, kind] of [['before', null], ['after', 'plain'], ['team-after', 'team']]) {
      const copy = JSON.parse(JSON.stringify(order)); const lab = copy.items[0].size.label;
      if (kind) { const re = / · (الأمام|Front) · /; const field = lang === 'ar' ? 'ar' : 'en'; const apply = (s) => (typeof s === 'string' ? s.replace(re, ' · ' + P.seg(lang, kind).join(' · ') + ' · ') : s);
        if (typeof lab === 'string') copy.items[0].size.label = apply(lab); else copy.items[0].size.label = { ...lab, en: apply(lab.en), ar: apply(lab.ar) }; }
      if (kind === 'team') { const add = (n) => n + 50; copy.items[0].price = add(copy.items[0].price); copy.subtotal = add(copy.subtotal); copy.total = add(copy.total); }
      const LINE = { ar: '🚚 توصيل عادي خلال ٥ أيام عمل من موافقتك على بروفة اللمعة', en: '🚚 Standard delivery within 5 business days of your approval of the gloss proof' }; // team-fee sheet, mail.deliveryAfterApproval
      let html = emailHtml(copy, links, lang, false);
      if (kind === 'team') html = html.replace(/(<p style="margin:12px 0 0;font-weight:700">)🚚[^<]*(<\/p>)/, '$1' + LINE[lang] + '$2');
      const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 2 }); await page.setContent(html); await page.waitForTimeout(300); await page.setViewportSize({ width: 360, height: Math.ceil(await page.evaluate(() => document.body.scrollHeight)) });
      await page.evaluate(() => { document.querySelectorAll('a').forEach((a) => a.removeAttribute('href')); });
      const hh = await page.evaluate(() => Math.ceil(document.querySelector('div[style*="border-radius:14px"]').getBoundingClientRect().bottom) + 24); await page.setViewportSize({ width: 360, height: hh }); await L.save(page, `h1h-email-${name}-${lang}-360`); await page.context().close();
    }
  }
  await b.close();
})();
// NOTE: the pictures are cropped afterwards to 720 x 570 px (the mail card and its top margin) with sharp: extract({left:0, top:0, width:720, height:570}).
