// h4c / h4d: the note counter (normal and at the limit), 360 and 1366, the team group of t01a/t01b with fee 50.
const H = require('./h-parts.js'); const { L, T } = H;
const NOTE = { ar: 'الاسم واللوجو بس، من غير الصورة.', en: 'The name and the logo only, not the photo.' };
const LONG = { ar: 'عايزة اللمعة على اسمي واللوجو بس. الصورة تفضل زي ما هي، من غير لمعة خالص. وياريت ما تقربوش من الإطار الرفيع حوالين الكارت لأنه رقيق وممكن يبوظ. لو الاسم طويل شوية خلّوا اللمعة على الحروف نفسها مش على المساحة اللي حواليها. أنا هراجع البروفة وأوافق عليها لو مظبوطة، ولو في حاجة مش عاجباني هقولكم أعدّلها. الكروت دي لمعرض هحضره الأسبوع الجاي، فالمهم تطلع نضيفة ومتظبطة من أول مرة. شكرًا ليكم على تعبكم ومجهودكم الجميل في الشغل ده. وياريت لو في أي سؤال عن اللون أو المكان تكلموني قبل ما تبدأوا، عشان نتفق على كل حاجة بالتفصيل من الأول.', en: 'I want the gloss on my name and the logo only. The photo should stay as it is, with no gloss at all. Please do not touch the thin border around the card, because it is delicate and could get spoiled. If the name is a little long, keep the gloss on the letters themselves, not on the space around them. I will check the proof and approve it if it is right, and if something is not right I will tell you what to change. These cards are for an exhibition next week, so the most important thing is that they come out clean the first time. Thank you for your effort.' };
const langs = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['ar', 'en'];
const w = +(process.argv[3] || 360); const state = process.argv[4] || 'normal';
(async () => {
  const b = await L.chromium.launch();
  for (const lang of langs) {
    const page = await H.setup(b, lang, w);
    await H.chooseFront(page); await page.evaluate(() => { document.getElementById('toast-root').innerHTML = ''; });
    await H.css(page, H.COUNTER_CSS);
    const text = state === 'full' ? LONG[lang].slice(0, 500) : NOTE[lang];
    if (w < 500) { await page.evaluate(() => document.querySelector('#ed-prod').click()); await page.waitForTimeout(700); }
    await H.teamGroup(page, lang, { text, count: 'normal'.length ? (state === 'full' ? 'full' : 'normal') : 'none' });
    await H.setPrice(page, 380);
    await page.evaluate(() => { document.getElementById('toast-root').innerHTML = ''; const sc = document.querySelector('.panel-scroll'); sc.style.scrollBehavior = 'auto'; });
    await page.evaluate(() => { const sc = document.querySelector('.panel-scroll'); const f = document.getElementById('gt-field'); sc.scrollTop += f.getBoundingClientRect().top - sc.getBoundingClientRect().top - 2; });
    if (state === 'full') await page.evaluate(() => { const ta = document.getElementById('gt-ta'); ta.scrollTop = 0; });
    await page.waitForTimeout(1500); if (w >= 500) await H.teamChip(page, lang); await H.fitCard(page); await page.evaluate(() => { const c = __editor.canvas; c.calcOffset(); c.renderAll(); }); await page.waitForTimeout(500);
    const info = await page.evaluate(() => { const c = document.getElementById('gt-counter').getBoundingClientRect(), s = document.querySelector('.panel-scroll').getBoundingClientRect(); return { counter: [Math.round(c.top), Math.round(c.bottom)], panel: [Math.round(s.top), Math.round(s.bottom)], len: document.getElementById('gt-ta').value.length, hs: document.documentElement.scrollWidth > innerWidth }; });
    console.log(lang, w, state, JSON.stringify(info));
    await L.save(page, `h4${state === 'full' ? 'd-count-limit' : 'c-count'}-${lang}-${w}`);
    await page.context().close();
  }
  await b.close();
})();
