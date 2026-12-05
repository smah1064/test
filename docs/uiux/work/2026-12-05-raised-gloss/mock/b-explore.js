const L = require('./b-lib');
const fs = require('fs');
(async () => {
  const b = await L.chromium.launch();
  const page = await L.newPage(b, { lang: 'ar', w: 360, h: 780, dsf: 2 });
  await L.openEditor(page, 'bizcards');
  await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
  await L.addCard(page, 'ar', 'front');
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => { const K = window.__card; const o = K.name; const el = o.toCanvasElement({ multiplier: 4 }); return { w: el.width, h: el.height, bb: o.getBoundingRect(true, true), lo: [o.left, o.top, o.scaleX, o.width, o.height], vis: o.visible, op: o.opacity }; });
  console.log(JSON.stringify(info));
  const url = await page.evaluate(() => G.glossMask(['name', 'logo'], 4));
  fs.writeFileSync('/tmp/claude-0/s/648517087483/scratchpad/gloss/b/mask.png', Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
})();
