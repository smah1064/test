const L = require('./h-lib.js');
(async () => {
  const b = await L.chromium.launch(); const lang = 'ar';
  const page = await L.newPage(b, { lang, w: 360, h: 780, dsf: 1 });
  await L.openEditor(page, lang); await L.uploadCard(page, lang);
  console.log(await page.evaluate(() => ({chips:[...document.querySelectorAll('.gloss-chip')].map(c=>c.dataset.choice+':'+c.textContent), chip:document.getElementById('check-chip').outerHTML, pill:!!document.getElementById('method-pill'), tb:[...document.querySelectorAll('[id]')].map(e=>e.id).filter(i=>/gloss|shop|team|toast|msg/i.test(i))})));
  await page.screenshot({ path: L.SCR + '/shots/probe.png' });
  await b.close();
})();
