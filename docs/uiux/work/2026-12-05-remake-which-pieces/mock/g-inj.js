// G: the new design put into the REAL page (my local server, f4ae39f). New words word for word from ux-spec.md section 5;
// words kept from today come from the page itself (POD.t). The piece rows come from pieces-shared.js / .css.
const fs = require('fs'); const path = require('path');
const SHARED_JS = fs.readFileSync(path.join(__dirname, 'pieces-shared.js'), 'utf8');
const SHARED_CSS = fs.readFileSync(path.join(__dirname, 'pieces-shared.css'), 'utf8');
const NEW = {
  ar: {
    'prb.d.pieces': 'فيها المشكلة', 'prb.remakeNotePieces': 'القطع اللي هتختارها هترجع للإنتاج، وخامتها السادة اللي باظت هتتسجل هالك، والمشكلة هتتعلّم إنها اتحلت.',
    'prb.remakeOkN': 'اعمل {pieces} تاني', 'remake.cost.house': 'الحساب: مفيش، {house} هتعملهم تاني ببلاش', 'remake.cost.us': 'الحساب علينا: +{amount} ({n} × {price})',
    'remake.blankShort': 'الخامة السادة: {name} ناقص {n} في مكان التسليم. الإرسال مش بيستنى، وهتدخل قائمة الشراء.',
    'remake.before.one': 'اتعملت تاني قبل كده مرة: {date}، {reason}', 'remake.pickOne': 'اختار قطعة واحدة على الأقل.',
    'remake.cost.house.one': 'الحساب: مفيش، {house} هتعملها تاني ببلاش',
    'remake.refused': 'ماتعملتش تاني: القطع اللي اخترتها مابقتش زي اللي في الطلب. ممكن حد عدّله أو عملها تاني في نفس الوقت. دوس «اعملها تاني» واختار من جديد.',
    'prb.remakeNoteNoBlank': 'القطع اللي هتختارها هترجع للإنتاج، والمشكلة هتتعلّم إنها اتحلت.', 'house.paysHouseNoBlank': 'على حساب المطبعة/الورشة ({house}): تتعاد ببلاش',
    'remake.before.two': 'اتعملت تاني مرتين قبل كده، آخرهم: {date}، {reason}', 'help.howManyPacksBad': 'كام باكو فيه المشكلة؟',
    'help.howManyPacks': 'كام باكو؟', 'remake.packsOnly': 'الباكو بيتعمل تاني كله.', 'remake.fromCustomer': 'متعبّية من اختيار العميل، وتقدر تغيّرها.',
  },
  en: {
    'prb.d.pieces': 'With the problem', 'prb.remakeNotePieces': 'The pieces you choose go back to Production, their spoiled blanks are recorded as waste, and the problem is marked solved.',
    'prb.remakeOkN': 'Make {pieces} again', 'remake.cost.house': 'Charge: none, {house} makes them again free', 'remake.cost.us': 'Charge, at our cost: +{amount} ({n} × {price})',
    'remake.blankShort': 'Blanks: {name} is {n} short at the sending place. Sending doesn\'t wait; it goes on the “to buy” list.',
    'remake.before.one': 'Made again once before: {date}, {reason}', 'remake.pickOne': 'Choose at least one piece.',
    'remake.cost.house.one': 'Charge: none, {house} makes it again free',
    'remake.refused': 'Not made again: the pieces you chose don\'t match the order any more. Someone may have changed it or remade them meanwhile. Press “Make it again” and choose again.',
    'prb.remakeNoteNoBlank': 'The pieces you choose go back to Production, and the problem is marked solved.', 'house.paysHouseNoBlank': 'The printer or workshop ({house}): made again free',
    'remake.before.two': 'Made again twice before; last: {date}, {reason}', 'help.howManyPacksBad': 'How many packs have the problem?',
    'help.howManyPacks': 'How many packs?', 'remake.packsOnly': 'Packs are made again whole.', 'remake.fromCustomer': 'Filled in from the customer\'s choice; you can change it.',
  },
};
// runs in the page
function pageInject(cfg) {
  const N = cfg.N; const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => (p[k] == null ? '' : p[k]));
  if (!document.getElementById('g-pieces-css')) { const st = document.createElement('style'); st.id = 'g-pieces-css'; st.textContent = cfg.css + `
    body.na dialog.ask-form .g-cost, body.na dialog.ask-form .g-short { margin: 0 0 10px; }
    body.na dialog.ask-form .g-before { margin: -2px 0 0; }
`; document.head.appendChild(st); }
  if (!window.PiecesMock) (0, eval)(cfg.js);
  const lineWords = (l, n) => `${[l.color ? l.color.name : '', l.line].filter(Boolean).join(' ')} ×${POD.num(n)}`;
  const picked = (cfg.lines || []).filter((l) => (cfg.pick || {})[l.key]).map((l) => lineWords(l, cfg.pick[l.key])).join(POD.lang === 'ar' ? '، ' : ', ');
  // ---- the report: the row and the facts ----
  if (cfg.report && picked) {
    document.querySelectorAll(`[data-prb-open="${cfg.pid}"] .prb-said`).forEach((s) => {
      const bd = s.querySelector('bdi'); if (bd && !s.dataset.g) { s.dataset.g = 1; bd.insertAdjacentHTML('afterend', `${POD.lang === 'ar' ? '، ' : ' · '}<bdi>${picked}</bdi>`); }
    });
    document.querySelectorAll('[data-prb-facts] dl').forEach((dl) => {
      if (dl.dataset.g) return; dl.dataset.g = 1;
      const dts = [...dl.querySelectorAll('dt')]; const itemDt = dts[2];
      itemDt.nextElementSibling.insertAdjacentHTML('afterend', `<dt data-g-new>${N['prb.d.pieces']}</dt><dd data-g-new><b><bdi>${picked}</bdi></b></dd>`);
    });
  }
  // ---- the dialog ----
  if (cfg.dialog) {
    const dlg = [...document.querySelectorAll('dialog.ask-form[open]')].pop(); if (!dlg || dlg.dataset.g) return 'no dialog';
    dlg.dataset.g = 1;
    const form = dlg.querySelector('form'); const note = form.querySelector('h3 + p.muted'); const radios = form.querySelector('.ask-radios');
    const ok = form.querySelector('.ask-form-btns [value=ok]'); const msg = form.querySelector('.ask-form-msg');
    if (note) note.textContent = N[cfg.noBlank ? 'prb.remakeNoteNoBlank' : 'prb.remakeNotePieces'];
    // no blank of ours (cards on the printer's paper): the radio without «الخامة السادة» (house.paysHouseNoBlank, §10.9)
    if (cfg.noBlank) { const sp = form.querySelector('[name=pays][value=house] + span, [name=pays][value=house] ~ span'); if (sp) sp.textContent = fill(N['house.paysHouseNoBlank'], { house: `\u2068${cfg.house}\u2069` }); }
    // the order number never breaks (rule 4): today's title broke «POD-» / «1001» on a phone
    const h3 = form.querySelector('h3'); if (h3) h3.innerHTML = h3.innerHTML.replace(/\u2066?(POD-\d+)\u2069?/, '<bdi style="white-space:nowrap">$1</bdi>');
    const P = window.PiecesMock; const lang = POD.lang; P.fit(dlg);
    const cost = document.createElement('p'); cost.className = 'na-note g-cost'; let field = null;
    const pickHint = cfg.fromCustomer ? P.pickText(cfg.lines, cfg.pick, lang, cfg.unit) : '';
    const hints = (cfg.unit === 'pack' ? [N['remake.packsOnly']] : [P.words[lang].whichHint]).concat(pickHint ? [pickHint] : []);
    field = P.build({ lines: cfg.lines, counts: cfg.counts, lang, unit: cfg.unit, legend: cfg.unit === 'pack' ? N['help.howManyPacks'] : undefined, packWords: true, hints,
      onChange: (n) => { ok.textContent = n > 0 ? fill(N['prb.remakeOkN'], { pieces: P.count(n, lang, cfg.unit) }) : POD.t('prb.remakeOk'); paintCost(n); } });
    (radios || msg).insertAdjacentElement('beforebegin', field.el);
    const shortDay = (ymd) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: lang === 'ar' ? 'long' : 'short', timeZone: 'Africa/Cairo' }).format(new Date(ymd + 'T12:00:00Z'));
    if (cfg.before) field.el.insertAdjacentHTML('beforeend', `<p class="muted small g-before">${fill(N[cfg.before.n === 2 ? 'remake.before.two' : 'remake.before.one'], { date: shortDay(cfg.before.date), reason: `<bdi>${cfg.before.reason}</bdi>` })}</p>`);
    // the charge line (orders.amounts only: Management and Finance), under «على حساب مين؟»
    function paintCost(n) {
      if (!cfg.amounts || n === 0) { cost.remove(); return; } // nothing chosen: no charge to say
      const us = (form.querySelector('[name=pays]:checked') || {}).value === 'us';
      cost.innerHTML = us ? fill(N['remake.cost.us'].replace('+{amount}', `<bdi dir="${POD.lang === 'ar' ? 'rtl' : 'ltr'}">+{amount}</bdi>`), { amount: POD.money(n * cfg.price), n: POD.num(n), price: POD.money(cfg.price) }) : fill(N[n === 1 ? 'remake.cost.house.one' : 'remake.cost.house'], { house: `<bdi>⁨${cfg.house}⁩</bdi>` });
      if (!cost.isConnected && (radios || field)) (radios || field.el).insertAdjacentElement('afterend', cost);
    }
    form.querySelectorAll('[name=pays]').forEach((r) => r.addEventListener('change', () => paintCost(field.total())));
    if (cfg.pays === 'us') { const r = form.querySelector('[name=pays][value=us]'); if (r) { r.checked = true; } }
    paintCost(field.total());
    if (cfg.short) msg.insertAdjacentHTML('beforebegin', `<p class="na-note warn g-short">${fill(N['remake.blankShort'], { name: `<bdi>${cfg.short.name}</bdi>`, n: POD.num(cfg.short.n) })}</p>`);
    // «اختار قطعة واحدة على الأقل.» in the open dialog, the first stepper focused
    if (cfg.noneError) { msg.textContent = N['remake.pickOne']; msg.hidden = false; msg.style.cssText = 'flex:1 0 100%;margin:0'; ok.parentElement.prepend(msg); const b = field.el.querySelector('[data-ap-more]'); if (b) b.focus(); }
    field.reveal();
    dlg.scrollTop = cfg.dlgEnd ? dlg.scrollHeight : 0;
    return 'ok';
  }
  // ---- a server refusal, in the report panel, the dialog gone ----
  if (cfg.refused) {
    document.querySelectorAll('.prb-actions').forEach((a) => { if (!a.previousElementSibling || !a.previousElementSibling.matches('.prb-failed')) a.insertAdjacentHTML('beforebegin', `<p class="prb-failed" role="alert" data-prb-failed>${cfg.refused}</p>`); });
  }
}
const refused = (lang) => NEW[lang]['remake.refused'];
const run = (page, cfg) => page.evaluate(`(${pageInject.toString()})(${JSON.stringify(Object.assign({ N: NEW[page.lang], css: SHARED_CSS, js: SHARED_JS }, cfg))})`);
module.exports = { NEW, run, refused };
