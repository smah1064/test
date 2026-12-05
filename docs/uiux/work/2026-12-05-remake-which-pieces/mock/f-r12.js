// r12 (after the QA verdict, ux-spec §10.5, §10.12): the customer's «القطعة الجديدة» card, the tracking box's «now» line, the report card (with «القطع: …») and the
// item's own status line, which now names the pieces. States: one piece (black M ×1) being made, the same shipped 8 Dec, and the three-piece sample being made.
const F = require('./f-lib.js');
const D = {
  ar: { one: 'أسود M ×١', many: 'أسود M ×١، XL ×٢', title: 'القطع الجديدة', label: 'القطع', makingOne: 'بنعملها تاني دلوقتي', makingMany: 'بنعملهم تاني دلوقتي', nowMany: 'بنعمل القطع الجديدة (٣ قطع)',
    lineMaking: 'بنعمل تاني: {l}', lineShipped: 'القطعة الجديدة اتشحنت يوم {d}: {l}', date: '٨ ديسمبر ٢٠٢٦', note: '٣ تيشيرتات وصلت فيها خروم: أسود M واحد وXL اتنين.', product: 'تيشيرت كلاسيك' },
  en: { one: 'Black M ×1', many: 'Black M ×1, XL ×2', title: 'Your new pieces', label: 'Pieces', makingOne: 'We are making it again', makingMany: 'We are making them again', nowMany: 'We are making your new pieces (3 pieces)',
    lineMaking: 'Making again: {l}', lineShipped: 'Your new piece shipped on {d}: {l}', date: '8 Dec 2026', note: 'Three shirts arrived with holes: one black M and two XL.', product: 'Classic T-Shirt' },
};
function edit(cfg) {
  const { d, many, shipped } = cfg; const list = many ? d.many : d.one;
  const row = document.querySelector('.help-again-row');
  if (many) document.querySelector('.help-again h2').textContent = d.title;
  const stateNode = [...row.childNodes].find((n) => n.nodeType === 3 && /\S/.test(n.nodeValue));   // today's state words only (the courier line is a separate span)
  const state = stateNode.nodeValue.replace(/^[^:]*:\s*/, '').trim();
  const stateTxt = many ? d.makingMany : state;
  row.innerHTML = `<strong>${d.product}</strong> (<bdi>${list}</bdi>): ${shipped ? state : stateTxt}`.replace(/<\/strong> \(/, '</strong> (');
  // keep the courier lines of the shipped card (they were part of the row)
  if (cfg.extra) row.insertAdjacentHTML('beforeend', cfg.extra);
  const now = document.querySelector('.track-hint'); if (many) now.textContent = d.nowMany;
  const st = document.querySelector('.status-label.st-queued, .status-label.st-shipped');
  st.textContent = (shipped ? d.lineShipped : d.lineMaking).replace('{d}', d.date).replace('{l}', list);
  if (many) { document.querySelectorAll('.help-step-res').forEach((e) => { e.textContent = d.makingMany; }); }
  // the report card: «القطع: …» (help.piecesLabel), as in r11, above «حصل إيه؟»
  const kind = document.querySelector('.help-report .help-report-kind');
  const p = document.createElement('p'); p.className = 'help-report-kind'; p.innerHTML = `<span class="muted">${d.label}:</span> <strong>${list}</strong>`; kind.insertAdjacentElement('beforebegin', p);
  if (many) document.querySelector('.help-report .help-text').textContent = d.note;
}
(async () => {
  const b = await F.chromium.launch();
  for (const lang of ['ar', 'en']) for (const [name, many, srv] of [['one', false, 'again'], ['many', true, 'again'], ['shipped-one', false, 'shipped']]) {
    const shipped = srv === 'shipped'; const w = 360; const p = await F.open(b, { lang, w, h: 900, srv });
    const extra = shipped ? await p.evaluate(() => { const r = document.querySelector('.help-again-row'); const m = r.querySelector('.muted'); return m ? '<br>' + m.outerHTML : ''; }) : '';
    await p.evaluate(`(${edit.toString()})(${JSON.stringify({ d: D[lang], many, shipped, extra })})`);
    await p.evaluate(() => { const c = document.querySelector('[data-help-again]'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 240); });
    await p.waitForTimeout(300); await F.save(p, `r12-card-${name}-${lang}-${w}`);
    await p.evaluate(() => { const c = document.querySelector('.help-report .help-steps'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 330); });
    await p.waitForTimeout(300); await F.save(p, `r12-report-${name}-${lang}-${w}`);
    // the item's own status line, in view
    await p.evaluate(() => { const c = document.querySelector('.status-label.st-queued, .status-label.st-shipped'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 520); });
    await p.waitForTimeout(300); await F.save(p, `r12-item-${name}-${lang}-${w}`);
    await p.context().close();
  }
  await b.close();
})();
