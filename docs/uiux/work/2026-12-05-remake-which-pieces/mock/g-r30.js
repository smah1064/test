// G, frames r30–r38 (ux-spec.md §12): the piece step inside today's two other «فيها مشكلة» dialogs, built on the REAL
// dialogs of my local server (read only, scratch data from g-seed-r30.js + g-r30-patch.js).
//   node g-r30.js plain   (server on the g-data-r30plain folder): r30 r31 r32 r36 r37 r38
//   node g-r30.js plan    (server on the g-data-r30plan folder):  r33 r34 r35 r38-plan
// A = «عند المطابع والورش» → «فيها مشكلة» (admin-house-jobs.js checkBad); B = a plan's part in «الإنتاج» (admin.js plan.redo).
// Only three parts are added, in §12.2's order: the pieces field (pieces-shared.js, as r18), «على حساب مين؟» (today's
// paysField markup, A only: B has it today), Management's charge line. Today's titles, buttons, labels, toasts untouched;
// new words: hj.bad.notePieces / hj.bad.notePlanPieces (forced, §12.3), the rest reused from the step.
const fs = require('fs'); const path = require('path');
const L = require('./g-lib.js');
const SHARED_JS = fs.readFileSync(path.join(__dirname, 'pieces-shared.js'), 'utf8');
const SHARED_CSS = fs.readFileSync(path.join(__dirname, 'pieces-shared.css'), 'utf8');
const SEED = path.join(L.SCR, 'seed-r30.json');
const NEW = {
  ar: {
    'hj.bad.notePieces': 'القطع اللي هتختارها هترجع للإنتاج تتعمل تاني، والسبب ده هيتسجل. الباقي يتحسب سليم.',
    'hj.bad.notePlanPieces': 'القطع اللي هتختارها من الدفعة دي هترجع لخطة الشغل عشان تتبعت تاني، والسبب ده هيتسجل. باقي الدفعة يتحسب سليم، وباقي الخطة زي ما هو.', // ruling 26c
    'remake.cost.house': 'الحساب: مفيش، {house} هتعملهم تاني ببلاش', 'remake.cost.house.one': 'الحساب: مفيش، {house} هتعملها تاني ببلاش',
    'remake.cost.us': 'الحساب علينا: +{amount} ({n} × {price})', 'remake.pickOne': 'اختار قطعة واحدة على الأقل.',
    reason: 'الطباعة باهتة على الصدر في قطعتين',
  },
  en: {
    'hj.bad.notePieces': 'The pieces you choose go back to Production to be made again, with this reason. The rest count as fine.',
    'hj.bad.notePlanPieces': 'The pieces you choose from this part go back to the work plan to be sent again, with this reason. The rest of this part counts as fine; the rest of the plan stays as it is.', // ruling 26c
    'remake.cost.house': 'Charge: none, {house} makes them again free', 'remake.cost.house.one': 'Charge: none, {house} makes it again free',
    'remake.cost.us': 'Charge, at our cost: +{amount} ({n} × {price})', 'remake.pickOne': 'Choose at least one piece.',
    reason: 'print is faint on the chest on two pieces',
  },
};
// runs in the page, on the open ask-form
function inject(cfg) {
  const N = cfg.N; const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => (p[k] == null ? '' : p[k]));
  if (!document.getElementById('g-pieces-css')) { const st = document.createElement('style'); st.id = 'g-pieces-css'; st.textContent = cfg.css + '\nbody.na dialog.ask-form .g-cost { margin: 0 0 10px; }\n'; document.head.appendChild(st); }
  if (!window.PiecesMock) (0, eval)(cfg.js);
  const dlg = [...document.querySelectorAll('dialog.ask-form[open]')].pop(); if (!dlg) return 'no dialog';
  const form = dlg.querySelector('form'); const note = form.querySelector('h3 + p.muted'); const msg = form.querySelector('.ask-form-msg');
  const reason = form.querySelector('textarea, input[type=text]');
  if (cfg.reason) { reason.value = cfg.reason; reason.dispatchEvent(new Event('input', { bubbles: true })); }
  const lang = POD.lang; const P = window.PiecesMock;
  // forced note (A only, and only with the pieces field)
  if (cfg.lines && cfg.noteKey && note) note.textContent = N[cfg.noteKey];
  // «على حساب مين؟»: today's paysField, drawn in askForm's own markup (A gains it, R0 (c); B already has it)
  let radios = form.querySelector('.ask-radios');
  if (!radios) {
    const opts = [{ value: 'house', label: POD.t('house.paysHouse', { house: `⁨${cfg.house}⁩` }) }];
    if (cfg.mgmt) opts.push({ value: 'us', label: POD.t('house.paysUs') });
    radios = document.createElement('fieldset'); radios.className = 'field ask-radios';
    radios.innerHTML = `<legend>${POD.t('house.paysWho')}</legend>` + opts.map((x, k) => `<label class="check ask-radio" for="askf-9-${k}"><input id="askf-9-${k}" name="pays" type="radio" value="${x.value}"${k === 0 ? ' checked' : ''}> <span></span></label>`).join('');
    opts.forEach((x, k) => { radios.querySelectorAll('span')[k].textContent = x.label; });
    msg.insertAdjacentElement('beforebegin', radios);
  }
  // the pieces field, between the reason and the radio (as r18)
  let field = null; const cost = document.createElement('p'); cost.className = 'na-note g-cost';
  function paintCost(n) {
    if (!cfg.mgmt || !field || n === 0) { cost.remove(); return; }
    const us = (form.querySelector('[name=pays]:checked') || {}).value === 'us';
    cost.innerHTML = us ? fill(N['remake.cost.us'].replace('+{amount}', `<bdi dir="${lang === 'ar' ? 'rtl' : 'ltr'}">+{amount}</bdi>`), { amount: POD.money(n * cfg.price), n: POD.num(n), price: POD.money(cfg.price) })
      : fill(N[n === 1 ? 'remake.cost.house.one' : 'remake.cost.house'], { house: `<bdi>⁨${cfg.house}⁩</bdi>` });
    if (!cost.isConnected) radios.insertAdjacentElement('afterend', cost);
  }
  if (cfg.lines) {
    field = P.build(Object.assign({ lines: cfg.lines, counts: cfg.counts || {}, lang, unit: 'piece', onChange: (n) => paintCost(n) }, cfg.noHint ? { hints: [] } : {})); // A, a plan's job: no hint (ruling 26b)
    radios.insertAdjacentElement('beforebegin', field.el);
    P.fit(dlg);
    form.querySelectorAll('[name=pays]').forEach((r) => r.addEventListener('change', () => paintCost(field.total())));
    paintCost(field.total());
  }
  if (cfg.errors) { msg.innerHTML = ''; [cfg.emptyText, N['remake.pickOne']].forEach((s, i) => { if (i) msg.appendChild(document.createElement('br')); msg.appendChild(document.createTextNode(s)); }); msg.hidden = false; }
  if (field && field.total() > 0) field.reveal(); // the chosen row in view (scroll only if needed)
  dlg.scrollTop = cfg.end ? dlg.scrollHeight : 0;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (cfg.focusReason) reason.focus();
  return 'ok';
}
const run = (p, cfg) => p.evaluate(`(${inject.toString()})(${JSON.stringify(Object.assign({ N: NEW[p.lang], css: SHARED_CSS, js: SHARED_JS }, cfg))})`);

async function token() {
  const lg = await (await fetch(L.BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'mona', password: process.env.MOCK_MGMT_PW }) })).json();
  return lg.token;
}
async function shirt() {
  const t = await token();
  const r = await (await fetch(L.BASE + '/api/admin/orders?search=POD-1001', { headers: { Authorization: 'Bearer ' + t } })).json();
  return (r.orders || r)[0].items.find((i) => i.productId === 'tshirt');
}
const AR = (s) => s.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
// the item's lines (A plain: all of them); a plan's part: only its lines, capped at the part's counts (§12.2)
const linesOf = (item, lang, part) => (item.quantities || []).map((q, key) => ({ key, color: { name: q.color.name[lang], hex: q.color.hex }, line: lang === 'ar' ? AR(q.size.label[lang]) : q.size.label[lang], qty: q.qty }))
  .map((l) => { if (!part) return l; const pl = item.plan.parts.find((x) => x.id === part).lines.find((x) => x.key === l.key); return Object.assign({}, l, { qty: pl ? pl.qty : 0 }); })
  .filter((l) => l.qty > 0);

async function page(b, lang, w, role) {
  const p = await L.open(b, { lang, w, role });
  await p.clock.setFixedTime(new Date('2026-12-03T14:00:00+02:00')); // the first check, Thu 3 Dec
  return p;
}
// A: «عند المطابع والورش», the row's own «فيها مشكلة»
async function openA(p, hjId) {
  await p.evaluate(() => document.querySelector('[data-tab="housejobs"]').click()); await p.waitForTimeout(2200);
  await p.evaluate((id) => document.querySelector(`[data-hj-act="bad"][data-hj-id="${id}"]`).click(), hjId); await p.waitForTimeout(700);
}
// B: «الإنتاج» → the item's «التفاصيل والملفات» → the part's «فيها مشكلة»
async function openB(p, itemId, job) {
  await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2200);
  await p.evaluate((id) => document.querySelector(`[data-toggle-item="${id}"]`).click(), itemId); await p.waitForTimeout(1500);
  await p.evaluate((j) => [...document.querySelectorAll(`[data-plan-redo][data-job="${j}"]`)].filter((x) => x.offsetParent).pop().click(), job); await p.waitForTimeout(700);
}
async function shot(p, name, cfg, end) {
  console.log(name, await run(p, cfg)); await p.waitForTimeout(250);
  await L.save(p, name);
  if (end) { await p.evaluate(() => { const d = document.querySelector('dialog.ask-form[open]'); d.scrollTop = d.scrollHeight; }); await p.waitForTimeout(200); await L.save(p, end); }
  await p.context().close();
}

(async () => {
  const which = process.argv[2]; const S = JSON.parse(fs.readFileSync(SEED, 'utf8'));
  const it = await shirt(); const shirtId = it.id; const mugId = S.order.items.find((i) => i.productId === 'mug').id;
  const b = await L.chromium.launch();
  const R = (lang) => NEW[lang].reason;
  if (which === 'plain') {
    const A = (lang, extra) => Object.assign({ lines: linesOf(it, lang), counts: { 3: 2 }, noteKey: 'hj.bad.notePieces', reason: R(lang), house: 'Cairo Print House', price: 70, mgmt: true }, extra);
    let p = await page(b, 'ar', 360); await openA(p, shirtId); await shot(p, 'r30-ar-360', A('ar'), 'r31-ar-360');
    p = await page(b, 'ar', 360, 'ops'); await openA(p, shirtId); await shot(p, 'r32-top-ar-360', A('ar', { mgmt: false }), 'r32-ar-360');
    p = await page(b, 'ar', 360); await openA(p, mugId); await shot(p, 'r36-ar-360', { reason: 'الطباعة باهتة', house: 'Cairo Print House', mgmt: true });
    p = await page(b, 'ar', 360); await openA(p, shirtId);
    await shot(p, 'r37-top-ar-360', A('ar', { counts: {}, reason: '', errors: true, emptyText: await p.evaluate(() => POD.t('hj.bad.empty')) }), 'r37-ar-360');
    p = await page(b, 'en', 360); await openA(p, shirtId); await shot(p, 'r38-en-360', A('en'), 'r38-end-en-360');
  } else if (which === 'plan') {
    const B = (lang, part, extra) => Object.assign({ lines: linesOf(it, lang, part), reason: R(lang), mgmt: true }, extra);
    let p = await page(b, 'ar', 360); await openA(p, `${shirtId}~s1:B`);
    await shot(p, 'r33-ar-360', B('ar', 'B', { counts: { 6: 1 }, noteKey: 'hj.bad.notePlanPieces', noHint: true, reason: 'الطباعة باهتة على الصدر', house: 'Lotus Lane Print Workshop', price: 75 }), 'r33-end-ar-360');
    if (!process.env.ONLY_A) { p = await page(b, 'ar', 360); await openB(p, shirtId, 's1:A');
    await shot(p, 'r34-ar-360', B('ar', 'A', { counts: { 3: 2 }, house: 'Cairo Print House', price: 70 }), 'r34-end-ar-360');
    p = await page(b, 'ar', 1366); await openB(p, shirtId, 's1:A');
    await shot(p, 'r35-ar-1366', B('ar', 'A', { counts: { 3: 2 }, house: 'Cairo Print House', price: 70 }), 'r35-end-ar-1366'); }
    p = await page(b, 'en', 360); await openA(p, `${shirtId}~s1:B`);
    await shot(p, 'r38-plan-en-360', B('en', 'B', { counts: { 6: 1 }, noteKey: 'hj.bad.notePlanPieces', noHint: true, reason: 'print is faint on the chest', house: 'Lotus Lane Print Workshop', price: 75 }), 'r38-plan-end-en-360');
  }
  await b.close();
})();
