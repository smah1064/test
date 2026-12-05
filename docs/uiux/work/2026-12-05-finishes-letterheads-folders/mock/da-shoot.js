// Dashboard Lot A (da-), #340: shoots the lot's 20 frames on today's real job card (the local copy of the site), one command:
//
//   . <scratch folder>/env.sh && NODE_PATH=/opt/node-tools/node_modules node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/da-shoot.js
//   (… da-shoot.js d02 d49   shoots only those frames)
//
// Needs the local copy running (bash mock/da-serve.sh <scratch folder> 4704; the first time: bash mock/da-seed.sh …).
// Every frame: today's page as the role sees it → the sample order's facts put into the page's own answers (da-lib.js) →
// the shared files and the lot's own (da.css, da-frames.js) → the new parts drawn over the panel → the checks → the PNG.
// Pictures: ../img/<frame>-<lang>-<width>.png is the WHOLE panel (the viewport grown until its body does not scroll), or the
// panel with the send card / the plan card filling its body; ../img/<frame>-<lang>-<width>-screen.png is the true phone screen.
const L = require('./da-lib.js');
const OWN = ['da.css', 'da-frames.js'];
const A = { no: 1047, key: 'A', product: 'letterhead' };
const B = { no: 1042, key: 'B', product: 'folders' };
const houses = () => L.seed().houses;
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// ---------- the page's own answers, with the sample order's facts (nothing is saved on the local copy) ----------
/** «لمين؟»: who is offered for the job. f.none: nobody does all of it. f.sum: the job's price in the maker's list (Management only). */
const makers = (f) => (url, json) => {
  if (/\/api\/admin\/items\/[^/]+\/printers/.test(url)) {
    const want = f.step ? houses().alsalam : houses().alnour;
    const c = (json.choices || []).find((x) => x.id === want);
    json.choices = f.none || !c ? [] : [c];
    json.others = [];
    if (c && 'price' in c) { c.price = f.sum == null ? null : f.sum; delete c.unitPrice; }
  }
  // the blanks going with the job: the black folder card is ours (1,000 needed, 400 on the shelf, all held for this order)
  if (/\/api\/admin\/warehouse\/send-slip/.test(url) && f.blank) {
    json.canHand = true;
    (json.jobs || []).forEach((j) => { j.lines = [{ materialId: 'black-folder-card', variantId: '', name: { en: 'Black folder card', ar: 'كارت أسود للفولدرات' }, unit: 'piece', need: 1000, shelf: 400, reserved: 400, wasteHeld: 0, onSlip: 400, elsewhere: [] }]; });
  }
};
/** The item back from its maker, waiting for its check (today's own state: the pill in the head, the two buttons in the foot). */
const back = (it, f) => (url, json) => {
  if (!/\/api\/admin\/queue/.test(url)) return;
  const all = ['waiting', 'printing', 'back'].flatMap((k) => json[k] || []);
  const item = all.find((x) => String(x.orderNumber).endsWith(String(it.no)) && x.productId === it.product);
  if (!item) return;
  const house = (id, en) => ({ state: 'back', step: 'back', houseId: houses()[id], houseName: L.D.makers[id].name[en ? 0 : 1], at: new Date(Date.now() - 4 * 864e5).toISOString(), backAt: new Date().toISOString(), due: day(0), needsSample: false });
  if (f.plan) item.plan = f.plan(item, house);
  else item.house = house('alnour', f.lang === 'en');
  json.waiting = (json.waiting || []).filter((x) => x !== item);
  json.back = [item].concat((json.back || []).filter((x) => x !== item));
};
/** Item A in two steps (5.2; question M1): step 1 at Al Nour (printing + passes 2 to 5), step 2 at Al Salam (hot foil, holographic). */
const twoSteps = (state) => (item, house) => ({
  parts: [{ id: 'A', lines: [{ key: 0, qty: 1 }], pieces: 1, show: [{ size: item.size, color: item.color, qty: 1 }], packText: { en: '1 pack (5,000 copies)', ar: 'باكو واحد (٥٬٠٠٠ نسخة)' } }],
  steps: [{ id: 's1', process: 'paper', sides: ['front'], name: { en: 'Paper printing', ar: 'طباعة على الورق' } }, { id: 's2', process: 'paper', sides: ['front'], name: { en: 'Paper printing', ar: 'طباعة على الورق' } }],
  jobs: state === 'step1back'
    ? [{ id: 's1:A', step: 's1', part: 'A', house: house('alnour'), done: false, canSend: false }, { id: 's2:A', step: 's2', part: 'A', house: null, done: false, canSend: false }]
    : [{ id: 's1:A', step: 's1', part: 'A', house: null, done: true, canSend: false, trips: [{ houseName: L.D.makers.alnour.name[1] }] }, { id: 's2:A', step: 's2', part: 'A', house: null, done: false, canSend: true }]
});

// ---------- the frames ----------
const NOUR_A = { sum: 14100, print: 4500, fin: 9600, missing: ['hotfoil-holo'] };   // 4,500 + (1,500 + 2,300 + 2,900 + 2,900); one pass with no price (spec 16.1 point 6)
const OTHERS = [{ maker: 'alsalam', kinds: ['hotfoil'] }];
const FRAMES = [
  // (a) the job card
  { id: 'd01', lang: 'ar', w: 1366, role: 'ops', kind: 'job', it: A },
  { id: 'd02', lang: 'ar', w: 360, role: 'ops', kind: 'job', it: A, screen: true },
  { id: 'd03', lang: 'en', w: 1366, role: 'ops', kind: 'job', it: A },
  { id: 'd04', lang: 'en', w: 360, role: 'ops', kind: 'job', it: A },
  { id: 'd05', lang: 'ar', w: 360, role: 'ops', kind: 'job', it: A, job: { states: { 'raisedfoil-silver': 'making', 'hotfoil-holo': 'failed' }, focus: 'spotuv' }, only: '.na-job-files' },
  { id: 'd06', lang: 'ar', w: 360, role: 'ops', kind: 'zoom', it: A, pass: 'hotfoil-holo' },
  { id: 'd07', lang: 'ar', w: 360, role: 'ops', kind: 'job', it: B, screen: true },
  { id: 'd08', lang: 'en', w: 1366, role: 'ops', kind: 'job', it: B },
  // (a) the send panel
  { id: 'd09', lang: 'ar', w: 1366, role: 'mgmt', kind: 'send', it: A, sum: NOUR_A.sum, send: { amounts: NOUR_A, others: OTHERS, days: 2 } },
  { id: 'd10', lang: 'ar', w: 360, role: 'ops', kind: 'send', it: A, send: { others: OTHERS, days: 2 }, screen: '.na-job-send .send-grid' },
  { id: 'd11', lang: 'en', w: 360, role: 'ops', kind: 'send', it: A, send: { others: OTHERS, days: 2 } },
  { id: 'd13', lang: 'ar', w: 360, role: 'ops', kind: 'send', it: A, send: { others: OTHERS, days: 2, error: 'hotfoil-holo' } },
  { id: 'd14', lang: 'ar', w: 360, role: 'ops', kind: 'send', it: B, blank: true, send: { others: OTHERS } },
  { id: 'd55', lang: 'ar', w: 360, role: 'mgmt', kind: 'send', it: A, sum: NOUR_A.sum, send: { amounts: NOUR_A, others: OTHERS, days: 2 } },
  // (g) the check when it comes back
  { id: 'd49', lang: 'ar', w: 360, role: 'ops', kind: 'check', it: A, screen: true },
  { id: 'd50', lang: 'en', w: 1366, role: 'ops', kind: 'check', it: A },
  { id: 'd51', lang: 'ar', w: 360, role: 'ops', kind: 'check', it: B },
  // drawn last: they depend on question M1 (a finish done at a second workshop), drawn as the spec recommends (rulings 7 and 9)
  { id: 'd12', lang: 'ar', w: 360, role: 'ops', kind: 'send', it: A, none: true, m1: true,
    send: { none: true, others: [{ maker: 'alnour', kinds: ['paper', 'spotuv', 'raisedgloss', 'raisedfoil'] }, { maker: 'alsalam', kinds: ['hotfoil'] }] } },
  { id: 'd22', lang: 'ar', w: 360, role: 'ops', kind: 'step-send', it: A, step: true, m1: true,
    send: { step: { going: ['hotfoil-holo'], done: 1 }, others: [{ maker: 'alnour', kinds: ['paper', 'spotuv', 'raisedgloss', 'raisedfoil'] }] } },
  { id: 'd60', lang: 'ar', w: 360, role: 'ops', kind: 'step-check', it: A, m1: true }
];

const name = (f, extra) => f.id + '-' + f.lang + '-' + f.w + (extra || '');
const draw = (page, fn, ...args) => page.evaluate(([fn, args]) => { window.DA[fn](...args); }, [fn, args]);

/** The send panel opened and filled as she would: the maker picked, the agreed day typed. Today's own controls throughout. */
async function openSend(page, f, id, key) {
  await page.evaluate((k) => document.querySelector('[data-send-toggle="' + k + '"]').click(), key || id);
  await page.waitForSelector('.send-panel .sc-list, .send-panel [data-send-cmp-loading]');
  await page.waitForFunction(() => !document.querySelector('.send-panel [data-send-cmp-loading]'));
  await page.waitForTimeout(500);
  if (!f.none) {
    await page.evaluate((h) => document.querySelector('.send-panel .sc input[value="' + h + '"]').click(), f.step ? houses().alsalam : houses().alnour);
    await page.waitForTimeout(900);
    const due = await page.$('.send-panel input[type=date]');
    await due.fill(day(4));
    await due.dispatchEvent('change');
    await page.waitForTimeout(900);
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  }
}
/** A plan's words that today's site does not have yet (the step kind «تشطيبات», a step's passes in its header: 5.2). */
const planWords = (page) => page.evaluate(() => {
  const S = window.D_SHARED, D = window.DA;
  const heads = [...document.querySelectorAll('#na-panel .plan-card .plan-step')];
  const names = [S.t('fin.hp.m.paper'), S.t('fin.hp.m.finishes')];
  const short = [['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver'], ['hotfoil-holo']];
  heads.forEach((h, i) => {
    h.querySelector('b').textContent = S.t('plan.step', { n: S.num(i + 1), name: names[i] });
    h.querySelector('small').textContent = S.list(short[i].map(S.passName));
    h.setAttribute('data-d', 'planstep');
  });
  const tools = document.querySelector('#na-panel .plan-card .plan-top .plan-tools'); if (tools) tools.remove();
  void D;
});

async function shoot(browser, f) {
  const patch = f.kind === 'check' ? back(f.it, f) : f.kind === 'step-check' ? back(f.it, { plan: twoSteps('step1back') }) : f.kind === 'step-send' ? ((u, j) => { back(f.it, { plan: twoSteps('step2send') })(u, j); makers(f)(u, j); if (/\/api\/admin\/queue/.test(u)) { j.waiting = (j.back || []).concat(j.waiting || []); j.back = []; } }) : makers(f);
  // a plan step's send: the local copy has no such plan, so the two answers about the step's job are made here
  const fake = f.kind !== 'step-send' ? null : (url) => {
    if (/\/api\/admin\/items\/[^/]+\/printers\?job=/.test(url)) return { kinds: ['paper'], choices: [{ id: houses().alsalam, name: L.D.makers.alsalam.name[1], out: 0, onTime: null, timed: 0, lastAt: null, kinds: ['paper'] }], others: [], orderNumber: 'POD-' + f.it.no };
    if (/\/api\/admin\/warehouse\/send-slip/.test(url)) return { canHand: false, hander: '', keepers: [], place: 'main', placeName: { en: 'Warehouse', ar: 'المخزن' }, jobs: [{ itemId: '', jobId: 's2:A', orderNo: 'POD-' + f.it.no, productName: { en: 'Letterhead Paper', ar: 'ورق مراسلات (ليترهيد)' }, lines: [] }] };
    return undefined;
  };
  const page = await L.open(browser, { lang: f.lang, w: f.w, role: f.role, patch, fake });
  const id = await L.openJob(page, f.it.no, f.it.product);
  if (f.kind === 'send') await openSend(page, f, id);
  if (f.kind === 'step-send') await openSend(page, f, id, id + '~s2:A');
  await L.inject(page, OWN);
  await L.freeze(page);
  if (f.kind !== 'step-send' && f.kind !== 'step-check') await draw(page, 'job', f.it.no, f.it.key, f.job || {});
  else {
    // a plan's job card: the same additions, and the plan card's own words for the two steps
    await draw(page, 'job', f.it.no, f.it.key, {});
    await planWords(page);
  }
  if (f.kind === 'zoom') { await draw(page, 'zoom', f.pass); await L.save(page, name(f), { need: ['.na-zoom .da-zoom-file'] }); return page.context().close(); }
  if (f.kind === 'send') { await draw(page, 'send', f.it.no, f.it.key, f.send); await L.focusOn(page, '.na-job-send'); }
  if (f.kind === 'step-send') {
    await page.evaluate(([no, key, o]) => { o.root = document.querySelector('#na-panel .plan-send .send-panel'); window.DA.send(no, key, o); }, [f.it.no, f.it.key, f.send]);
    await L.focusOn(page, '.plan-card');
  }
  if (f.kind === 'check') { await draw(page, 'check', f.it.no, f.it.key, {}); await L.tall(page); }
  if (f.kind === 'step-check') {
    await draw(page, 'check', f.it.no, f.it.key, { step: { n: 1, maker: 'alnour', passes: ['spotuv', 'raisedgloss', 'raisedfoil-gold', 'raisedfoil-silver'], print: true, last: false } });
    await L.tall(page);
  }
  if (f.kind === 'job') { if (f.only) await L.focusOn(page, f.only); else await L.tall(page); }
  await L.save(page, name(f), { need: f.kind === 'job' ? ['.da-fin-files .pass-thumb', 'ol.pass-lines'] : f.kind === 'check' || f.kind === 'step-check' ? ['.da-check .pass-thumb'] : ['.send-panel ol.pass-lines'] });
  if (f.screen) { await L.screen(page, f.screen === true ? '' : f.screen); await L.save(page, name(f, '-screen')); }
  await page.context().close();
}

(async () => {
  const want = process.argv.slice(2);
  const list = FRAMES.filter((f) => !want.length || want.includes(f.id));
  const browser = await L.chromium.launch();
  for (const f of list) {
    try { await shoot(browser, f); } catch (e) { console.log('FAIL ' + name(f) + '  ' + String(e.message || e).split('\n')[0]); process.exitCode = 1; }
  }
  await browser.close();
  if (L.failures()) { console.log(L.failures() + ' picture(s) did not pass the checks'); process.exitCode = 1; }
})();
