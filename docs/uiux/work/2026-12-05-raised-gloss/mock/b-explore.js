const L = require('./b-lib');
(async () => {
  const b = await L.chromium.launch();
  const page = await L.newPage(b, { lang: 'en', w: 1366, h: 768, dsf: 1 });
  await L.openEditor(page, 'foldedcards');
  await page.addStyleTag({ content: L.CSS });
  await page.evaluate(() => document.querySelector('#prod-options [data-opt=fold][data-choice=left]').click());
  await page.waitForTimeout(800);
  const r = await L.addCover(page, 'en', 0);
  await page.waitForTimeout(600);
  console.log(JSON.stringify(r), await page.evaluate(() => { const E = window.__editor, g = E.canvas.getZoom(); const sd = E.st.product.sides[0]; return JSON.stringify({ z: g, w: E.rects('front').trim, wi: sd.printWidthIn, safe: E.rects('front').sf, up: E.rects('front').u }); }));
  await page.screenshot({ path: '/tmp/claude-0/s/648517087483/scratchpad/gloss/b/f1.png' });
  await b.close();
})();
