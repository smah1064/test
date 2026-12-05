// Pictures 9 (phone, Arabic, cover with title in the fold band) and 10 (computer, English, panel with greyed papers).
const L = require('./b-lib');
const which = process.argv[2]; const langs = process.argv[3] ? [process.argv[3]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const phone = which === '9';
    const page = await L.newPage(b, { lang, w: phone ? 360 : 1366, h: phone ? 780 : 768, dsf: phone ? 2 : 1 });
    await L.openEditor(page, 'foldedcards');
    await page.addStyleTag({ content: L.CSS });
    await page.addScriptTag({ path: L.path.join(L.HERE, 'b-inpage.js') });
    // "opens from": 9 = from the right (fold on the right edge), 10 = from the left (fold on the left edge)
    const foldSide = which === '9' ? 'right' : 'left';
    await page.evaluate((s) => document.querySelector(`#prod-options [data-opt=fold][data-choice=${s}]`).click(), foldSide);
    await page.waitForTimeout(900);
    // the 25-card pack
    await page.evaluate(() => { const b = document.querySelector('#sizes [data-size="25"]'); b && b.click(); });
    await page.waitForTimeout(500);
    const mm = 2.095; // placeholder, real value measured below
    const dx = which === '9' ? 0 : 0;
    let el = await L.addCover(page, lang, 0);
    await page.waitForTimeout(500);
    console.log(JSON.stringify(el.trim));
    await page.screenshot({ path: `/tmp/claude-0/s/648517087483/scratchpad/gloss/b/f${which}-${lang}-0.png` });
    await page.context().close();
  }
  await b.close();
})();
