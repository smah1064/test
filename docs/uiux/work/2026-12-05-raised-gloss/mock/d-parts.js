// Shared builders for the D pictures. Wording from ux-spec-2 section 4 (letter for letter) and the first sheet's keys.
const L = require('./d-lib.js');
const TX = require('./a-text.js');
const W2 = {
  ar: { made: 'بينتج مخصوص ليك.', q: 'مين يحط اللمعة؟', me: 'هحط اللمعة بنفسي', team: 'سيب فريقنا يحط اللمعة', teamChip: 'سيب فريقنا يحط اللمعة', note: 'قولنا إيه اللي يلمع', ph: 'مثلًا: الاسم واللوجو بس، من غير الإطار.', help: 'هنحط اللمعة ونبعتلك بروفة توافق عليها. مفيش حاجة بتتنفّذ قبل ما توافق.', needNote: 'اكتب إيه اللي يلمع الأول.', printNote: 'فريقنا هيحط اللمعة على الوش الأمامي. هتشوفها في بروفة الأول.', cart: 'لمعة بارزة 3D · الأمام · فريقنا هيحطها', proofLater: 'اللمعة لسه مش موجودة هنا. هنبعتلك بروفة تانية لما فريقنا يحطها.', onePic: 'تصميمك صورة واحدة، فمش هينفع تدوس على أجزائه. ارسم الأشكال اللي عايزها تلمع.', typed: 'الاسم واللوجو بس، من غير الصورة.', side: 'الأمام' },
  en: { made: 'Produced for you.', q: 'Who places the gloss?', me: "I'll place it", team: 'Let our team place the gloss', teamChip: 'Our team places it', note: 'Tell us what should shine', ph: 'For example: the name and the logo only, not the border.', help: 'We place the gloss and send you a proof to approve. Nothing is made before you approve.', needNote: 'Write what should shine first.', printNote: "Our team will place the gloss on the front. You'll see it in a proof first.", cart: '3D raised gloss · Front · our team places it', proofLater: "The gloss isn't here yet. We'll send you a second proof once our team has placed it.", onePic: "Your design is one picture, so its parts can't be tapped. Draw the shapes you want to shine.", typed: 'The name and the logo only, not the photo.', side: 'Front' },
};
async function inject(p, extra) {
  await p.addStyleTag({ path: L.path.join(L.HERE, 'gloss-A.css') });
  await p.addStyleTag({ path: L.path.join(L.HERE, 'gloss-B.css') });
  await p.addStyleTag({ path: L.path.join(L.HERE, 'gloss-D.css') });
  await p.evaluate(() => document.body.classList.add('gl-mock'));
}
const plain = (W) => Object.fromEntries(Object.entries(W).filter(([k, v]) => typeof v !== 'function' && !Array.isArray(v)));
// the first sheet's option row, Front chosen, "Produced for you." only (no days), lamination forced to matte; then the team group
async function optionRows(p, lang, o) {
  const W = Object.assign(plain(TX[lang]), plain(W2[lang]));
  await p.evaluate(({ W, o }) => {
    const m = (n) => '+' + POD.money(n);
    const chips = [`<button class="chip" aria-pressed="false">${W.none}</button>`,
      `<button class="chip active" aria-pressed="true">${W.front} <span style="opacity:.7">${m(180)}</span></button>`,
      `<button class="chip" aria-pressed="false">${W.both} <span style="opacity:.7">${m(230)}</span></button>`];
    const gloss = `<div class="field gl-field"><div class="gl-label"><label>${W.name}</label><span class="gl-sub">${W.sub}</span></div><div class="chips" role="radiogroup" aria-label="${W.name}">${chips.join('')}</div><p class="gl-days">${W.made}</p></div>`;
    const team = o.team;
    const g2 = `<div class="field gt-field" id="gt-field"><label id="gt-q">${W.q}</label><div class="chips" role="radiogroup" aria-labelledby="gt-q">
      <button class="chip ${team ? '' : 'active'}" role="radio" aria-checked="${!team}">${W.me}</button>
      <button class="chip ${team ? 'active' : ''}" role="radio" aria-checked="${team}">${W.teamChip} <span style="opacity:.7">${m(100)}</span></button></div>
      <p class="gt-help">${W.help}</p>
      ${team && !o.desk ? `<div class="gt-note ${o.err ? 'has-err' : ''}"><label for="gt-ta">${W.note}</label><textarea id="gt-ta" dir="auto" maxlength="500" placeholder="${W.ph}" ${o.err ? 'aria-invalid="true" aria-describedby="gt-err"' : ''}>${o.text || ''}</textarea>${o.err ? `<p class="gt-err" id="gt-err" role="alert">${W.needNote}</p>` : ''}</div>` : ''}</div>`;
    const box = document.getElementById('prod-options');
    box.insertAdjacentHTML('afterbegin', gloss + g2);
    const f = [...box.querySelectorAll('.field')].find((x) => x.querySelector('[data-opt="lamination"]'));
    const cs = [...f.querySelectorAll('.chip')];
    cs.forEach((c, i) => { if (i === 1) { c.querySelectorAll('span').forEach((s) => s.remove()); c.classList.add('active'); c.setAttribute('aria-pressed', 'true'); } else { c.classList.remove('active'); c.classList.add('gloss-off'); c.setAttribute('aria-disabled', 'true'); c.querySelectorAll('span').forEach((s) => s.remove()); c.insertAdjacentHTML('beforeend', `<span class="gloss-tag">${W.tag}</span>`); } });
    const para = f.querySelector('p'); para.className = 'gl-why'; para.removeAttribute('style'); para.textContent = W.why + ' ' + W.included;
    // price: base 150 (front only, as the editor shows) + 180 gloss front + 100 team fee
    document.getElementById('price').textContent = POD.money(150 + 180 + (o.team ? 100 : 0));
  }, { W, o });
}
async function pill(p, lang, active) {
  const W = plain(TX[lang]);
  await p.evaluate(({ W, active }) => { const e = document.getElementById('method-pill'); e.hidden = false;
    e.innerHTML = ['print', 'gloss'].map((m) => `<button type="button" class="side-tab ${m === active ? 'active' : ''}" data-method="${m}" aria-pressed="${m === active}">${m === 'print' ? W.printTab : W.glossTab}</button>`).join(''); }, { W, active });
}
async function glossStage(p, lang) { // Gloss layer, nothing glossed yet: ghost, edge band + label, meter 0%, chip
  const W = plain(TX[lang]);
  await p.evaluate(({ W }) => { const c = document.getElementById('check-chip'); c.className = 'check-chip idle'; c.innerHTML = '<span>' + W.nothingYet + '</span>'; }, { W });
  await pill(p, lang, 'gloss');
  await p.evaluate(() => { const c = __editor.canvas, v = c.viewportTransform.slice(); v[5] += 30; c.setViewportTransform(v); c.requestRenderAll(); });
  await p.evaluate(() => document.querySelector('.stage-wrap').insertAdjacentHTML('beforeend', '<div class="gl-meter ok gl-on-stage" role="group"><div class="gl-meter-row"><b></b><span class="gl-meter-tag"></span></div><div class="gl-bar"><i style="width:0"></i><u style="inset-inline-start:30%"></u><u style="inset-inline-start:50%"></u></div></div>'));
  await p.addScriptTag({ path: L.path.join(L.HERE, 'a-parts.js') });
  await p.evaluate(({ W }) => { const c = __editor.canvas; c.getObjects().forEach((o) => { if (o.type === 'image') o.__id = 'pic'; }); GL.placeMeter(); GL.ghost(true); GL.edgeBand(12.2); GL.edgeLabel(W.zoneEdge);
    document.querySelector('.gl-meter b').textContent = W.meterNone; document.querySelector('.gl-meter-tag').style.display = 'none'; }, { W: Object.assign(plain(TX[lang]), { meterNone: TX[lang].meterNone(TX[lang].sideWord) }) }).catch(() => {});
}
module.exports = { pill, glossStage, inject, optionRows, W2, TX, plain, L };
