// probe: glyph x-positions of the can label inside the real window (QA S2)
const { chromium } = require('playwright');
const W = require('./win-shared'); const B = require('./b-win');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, bypassCSP: true });
  await W.setLang(ctx, 'ar'); const page = await ctx.newPage();
  await B.openDesign(page, '/design?id=st-up-bokra&product=mug&color=white&size=11oz');
  await B.roomTab(page, { lang: 'ar', product: 'mug', size: '11oz', colour: 'white', room: 'desk', phone: true, capHtml: 'x', roomH: 420 });
  const r = await page.evaluate(() => {
    const el = [...document.querySelectorAll('.b-room-lbl .ar-pill')].find((e) => e.textContent.includes('كانز'));
    const out = []; const walk = (n) => { if (n.nodeType === 3) { for (let i = 0; i < n.data.length; i++) { const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const q = rg.getBoundingClientRect(); out.push(n.data[i] + ' ' + n.data[i].codePointAt(0).toString(16) + ' ' + Math.round(q.x) + ',' + Math.round(q.y)); } } else n.childNodes.forEach(walk); };
    walk(el); return { html: el.innerHTML, out, font: getComputedStyle(el).fontFamily };
  });
  console.log(JSON.stringify(r, null, 0)); await b.close();
})();
