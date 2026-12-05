const L = require('./h-lib.js');
(async () => { const b = await L.chromium.launch(); const p = await L.newPage(b, { lang: 'en', w: 1366, h: 768, dsf: 1 });
  await L.openEditor(p, 'en'); await L.uploadCard(p, 'en');
  await new Promise(r=>setTimeout(r,1500)); console.log(JSON.stringify(await p.evaluate(() => { const E = __editor, c = E.canvas, R = E.rects(E.st.side); const im = c.getObjects().filter((o) => o.type === 'image'); return { bleed: R.bleed, cw: c.width, zoom: c.getZoom(), ims: im.map((o) => [o.width, o.height, o.scaleX, o.left, o.top, o.getScaledWidth(), !!o.clipPath]) }; })));
  await b.close(); })();
