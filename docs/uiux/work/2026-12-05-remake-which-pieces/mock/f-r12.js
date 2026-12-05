// r12: the customer's «القطعة الجديدة» card, tracking line and the report's step, for one piece (today's real page: nothing changes)
// and for several (the spec's «Many» keys swapped in, text only, key by key).
const F = require('./f-lib.js');
const MAP = {
  ar: [['القطعة الجديدة', 'القطع الجديدة', 'help.again.titleMany'], ['بنعملها تاني دلوقتي', 'بنعملهم تاني دلوقتي', 'help.again.makingMany'], ['بنعمل القطعة الجديدة', 'بنعمل القطع الجديدة (٣ قطع)', 'track.now.againMakingMany']],
  en: [['Your new piece', 'Your new pieces', 'help.again.titleMany'], ['We are making it again', 'We are making them again', 'help.again.makingMany'], ['We are making your new piece', 'We are making your new pieces (3 pieces)', 'track.now.againMakingMany']],
};
function swap(map) {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const done = [];
  while ((n = w.nextNode())) { const t = n.nodeValue.trim(); const m = map.find((x, i) => (i === 0 ? x[0] === t : n.nodeValue.includes(x[0]))); if (m) { n.nodeValue = n.nodeValue.replace(m[0], m[1]); done.push(m[2]); } }
  return done;
}
(async () => {
  const b = await F.chromium.launch();
  for (const lang of ['ar', 'en']) for (const many of [false, true]) {
    const w = 360; const p = await F.open(b, { lang, w, h: 900, srv: 'again' });
    if (many) console.log(lang, 'swapped', await p.evaluate(`(${swap.toString()})(${JSON.stringify(MAP[lang])})`));
    // (a) the green card + the tracking box with its «now» line
    await p.evaluate(() => { const c = document.querySelector('[data-help-again]'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 240); });
    await p.waitForTimeout(300); await F.save(p, `r12-card-${many ? 'many' : 'one'}-${lang}-${w}`);
    // (b) the report card's progress: its last step
    await p.evaluate(() => { const c = document.querySelector('.help-report .help-steps'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 300); });
    await p.waitForTimeout(300); await F.save(p, `r12-report-${many ? 'many' : 'one'}-${lang}-${w}`);
    await p.context().close();
  }
  await b.close();
})();
