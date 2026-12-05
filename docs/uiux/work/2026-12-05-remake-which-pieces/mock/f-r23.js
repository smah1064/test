// F, R2 (#337) r23: her report card with «الأسماء: …» and the item's order-page line «بنعمل تاني: …», the first three names then «و٤ كمان».
process.env.MOCK_ORDER_FILE = process.env.MOCK_ORDER_FILE || '/tmp/claude-0/s/648517087483/scratchpad/remake/f/seed-r2.json';
const F = require('./f-lib.js'); const FF = require('./f-form.js');
const SEED = JSON.parse(F.fs.readFileSync(process.env.MOCK_ORDER_FILE, 'utf8'));
function inject(cfg) {
  const lang = document.documentElement.lang.startsWith('ar') ? 'ar' : 'en';
  const Tw = PiecesMock.ticksWords[lang]; const dg = (s) => (lang === 'ar' ? String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s));
  const picked = cfg.ticks.slice().sort((a, b) => a - b).map((i) => cfg.names[i]);
  const list = picked.slice(0, 3).join(Tw.sep) + (picked.length > 3 ? (lang === 'ar' ? ' ' : ', ') + Tw.andMore.replace('{n}', dg(picked.length - 3)) : '');
  const card = [...document.querySelectorAll('.help-report')].find((c) => c.textContent.includes(cfg.productWord));
  const kind = card.querySelector('.help-report-kind');
  const p = document.createElement('p'); p.className = 'help-report-kind';
  p.innerHTML = `<span class="muted">${cfg.label}</span> <strong><bdi>${list.replace(/(و\S+ كمان|and \d+ more)$/, '<span style="white-space:nowrap">$1</span>')}</bdi></strong>`;
  kind.insertAdjacentElement('beforebegin', p);
  const note = card.querySelector('.help-text'); if (note) note.textContent = cfg.note;
  // her report at its «بتتعمل تاني» step (as r12-report): sent, looking and remaking, the last current
  const lis = card.querySelectorAll('.help-steps li');
  lis.forEach((li, i) => { li.classList.add('done'); li.classList.toggle('current', i === 2); if (i === 2) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  lis[2].querySelector('.help-step-lbl').textContent = cfg.remaking;
  const when = (li, txt) => { let w = li.querySelector('.help-step-when'); if (!w) { w = document.createElement('span'); w.className = 'help-step-when'; li.querySelector('.help-step-text').appendChild(w); } w.textContent = txt; };
  when(lis[1], cfg.t2); when(lis[2], cfg.t3);
  const res = document.createElement('span'); res.className = 'help-step-res'; res.textContent = cfg.res; lis[2].querySelector('.help-step-lbl').insertAdjacentElement('afterend', res);
  const st = document.querySelectorAll('.status-label')[0]; st.textContent = cfg.line.replace('{l}', list);
  st.className = 'status-label st-queued';
  return list;
}
(async () => {
  const b = await F.chromium.launch();
  const ticks = [2, 17, 0, 5, 9, 13, 20];
  const C = { ar: { productWord: 'كروت دعوة', label: 'الأسماء:', line: 'بنعمل تاني: {l}', remaking: 'بتتعمل تاني', res: 'بنعملهم تاني دلوقتي', t2: '٥ ديسمبر ٢٠٢٦، ٤:٥٢ م', t3: '٥ ديسمبر ٢٠٢٦، ٥:١٠ م', note: 'الطباعة باهتة في ٧ أسماء. الباقي تمام.' },
    en: { productWord: 'Invitation', label: 'Names:', line: 'Making again: {l}', note: 'The print is faint on 7 names. The rest is fine.' } };
  for (const [lang, w] of [['ar', 360]]) {
    const p = await F.open(b, { lang, w, h: 800, srv: 'r2b' });
    await FF.addAssets(p);
    console.log(await p.evaluate(inject, Object.assign({ ticks, names: SEED.names }, C[lang])));
    await p.waitForTimeout(300);
    const y = await p.evaluate(() => { const c = [...document.querySelectorAll('.help-report')].find((x) => x.textContent.includes('كروت دعوة')); return c.getBoundingClientRect().top + scrollY - 125; });
    await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(300);
    await F.save(p, `r23-${lang}-${w}`);
    await p.evaluate(() => { const l = document.querySelectorAll('.status-label')[0]; window.scrollTo(0, l.getBoundingClientRect().top + scrollY - 260); }); await p.waitForTimeout(300);
    await F.save(p, `r23-${lang}-${w}-scrolled`);
    await p.context().close();
  }
  await b.close();
})();
