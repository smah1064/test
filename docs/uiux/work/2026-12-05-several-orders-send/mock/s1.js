const S = require('./s-lib.js'); const { T } = S;
const langs = process.argv[2] ? [process.argv[2]] : ['ar', 'en'];
(async () => {
  const b = await T.chromium.launch();
  for (const lang of langs) for (const w of [1366, 360]) {
    // s1a-before: two orders ticked, panel open, a day chosen, «إرسال» pressed: the page's own refusal
    let p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'] });
    await p.evaluate(() => { const d = document.getElementById('pick-due'); d.value = '2026-12-08'; d.dispatchEvent(new Event('input', { bubbles: true })); d.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.waitForTimeout(600);
    const dis = await p.evaluate(() => document.querySelector('[data-pick-go]').disabled);
    await p.evaluate(() => document.querySelector('[data-pick-go]').click()); await p.waitForTimeout(2500);
    const msg = await p.evaluate(() => (document.querySelector('[data-pick-msg]') || {}).textContent);
    console.log(lang, w, 'go disabled before click:', dis, 'msg:', msg);
    await p.evaluate(S.sub('[data-pick-msg]', 'center'));
    await S.shot(p, 's1a-before', lang, w);
    // s1b-after: the bar with both orders' pieces ticked, button on (today's page has no greyed state)
    p = await S.start(b, { lang, w, pods: ['POD-1029', 'POD-1030'], panel: false });
    await p.evaluate(`(function(){var i=${S.rowOf('POD-1029')};var r=(i.closest('[class*=item], .card')||i.parentElement.parentElement).getBoundingClientRect();window.scrollBy(0,r.top-${w === 360 ? 72 : 120});})()`);
    await p.waitForTimeout(400);
    await S.shot(p, 's1b-after', lang, w);
  }
  await b.close();
})();
