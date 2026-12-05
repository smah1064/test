// h4b: the shop-edit save dialog with the empty-note line. a = today's shopEdit.noteNeeded, b = shopEdit.noteNeededGloss. 1366.
const H = require('./h-parts.js'); const { L, T } = H;
const D = { ar: { title: 'احفظ تعديل إبداع', help: 'ابعته للعميل يوافق عليه (هيشوف ملاحظتك مع البروفة الجديدة).', label: 'غيّرت إيه (للعميل)', send: 'ابعته للعميل يوافق', cancel: 'إلغاء' },
  en: { title: 'Save the shop’s edit', help: 'Send it to the customer to approve (they see your note with the new proof).', label: 'What you changed (for the customer)', send: 'Send to the customer to approve', cancel: 'Cancel' } };
const langs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['ar', 'en'];
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) for (const fr of ['a', 'b']) {
    const page = await H.setup(b, lang, 1366); const X = T[lang], d = D[lang];
    await H.chooseFront(page); await page.evaluate(() => { document.getElementById('toast-root').innerHTML = ''; });
    await H.teamGroup(page, lang, { text: { ar: 'الاسم واللوجو بس، من غير الصورة.', en: 'The name and the logo only, not the photo.' }[lang], count: 'none' });
    await page.evaluate(() => { const sc = document.querySelector('.panel-scroll'); sc.style.scrollBehavior = 'auto'; sc.scrollTop += document.getElementById('gt-field').getBoundingClientRect().top - sc.getBoundingClientRect().top - 2; });
    await H.setPrice(page, 380); await H.fitCard(page);
    await page.evaluate(({ d, msg }) => {
      const box = document.getElementById('shop-edit-ask');
      document.getElementById('shop-edit-title').textContent = d.title; document.getElementById('shop-edit-help').textContent = d.help;
      box.querySelector('label b').textContent = d.label; document.getElementById('shop-edit-send').textContent = d.send; document.getElementById('shop-edit-cancel').textContent = d.cancel;
      document.getElementById('shop-edit-print').style.display = 'none';
      const m = document.getElementById('shop-edit-msg'); m.textContent = msg; m.hidden = false;
      box.hidden = false; const ta = document.getElementById('shop-edit-note'); ta.value = ''; ta.focus();
    }, { d, msg: fr === 'a' ? X.noteBefore : X.noteGloss });
    await page.waitForTimeout(1500); if (fr === 'b') await H.teamChip(page, lang); await page.waitForTimeout(300);
    const info = await page.evaluate(() => { const m = document.getElementById('shop-edit-msg'), r = m.getBoundingClientRect(); return { msg: m.textContent, color: getComputedStyle(m).color, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; });
    console.log(lang, fr, JSON.stringify(info));
    await L.save(page, `h4b${fr}-note-${fr === 'a' ? 'before' : 'after'}-${lang}-1366`);
    await page.context().close();
  }
  await b.close();
})();
