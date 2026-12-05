// G's frames: node g-frames.js <id…>  (needs my server on 4497; r6 and r7 need the g-data-more folder: see g-run.sh)
const L = require('./g-lib.js'); const I = require('./g-inj.js');
const PID = { shirt: '09116f91df5f', mug: '605190c7f5f9', cards: '9d00e80593ad' };
async function data() {
  const lg = await (await fetch(L.BASE + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'mona', password: process.env.MOCK_MGMT_PW }) })).json();
  const r = await (await fetch(L.BASE + '/api/admin/problems', { headers: { Authorization: 'Bearer ' + lg.token } })).json();
  return r.problems || r;
}
const linesOf = (item, lang, packs) => (item.quantities || []).map((q, key) => ({ key, color: packs ? null : { name: q.color.name[lang], hex: q.color.hex }, line: lang === 'ar' ? q.size.label[lang].replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : q.size.label[lang], qty: q.qty }));
async function openReport(b, { lang, w, h, role = 'mgmt', pid = PID.shirt }) {
  const p = await L.open(b, { lang, w, h, role });
  await p.evaluate(() => { const t = document.querySelector('[data-tab="problems"]') || [...document.querySelectorAll('a,button')].find((x) => /مشاكل العملاء|Customer problems/.test(x.textContent)); if (t) t.click(); });
  await p.waitForTimeout(2000);
  await p.evaluate((id) => document.querySelector(`[data-prb-open="${id}"]`).click(), pid); await p.waitForTimeout(1500);
  return p;
}
async function openDialog(p) { await p.evaluate(() => [...document.querySelectorAll('[data-prb="remake"]')].filter((x) => x.offsetParent).pop().click()); await p.waitForTimeout(700); }
const FR = {};
const shirtCfg = (it, lang, extra) => Object.assign({ pid: PID.shirt, lines: linesOf(it, lang), pick: { 3: 1 }, counts: { 3: 1 }, house: 'Cairo Print House', price: 70, amounts: true, fromCustomer: true, unit: 'piece' }, extra);
// r1 BEFORE: today's report and today's dialog, untouched
FR.r1 = async (b, P) => {
  let p = await openReport(b, { lang: 'ar', w: 360 }); await L.save(p, 'r1-report-ar-360'); await openDialog(p); await L.save(p, 'r1-before-ar-360'); await p.context().close();
  p = await openReport(b, { lang: 'en', w: 1366 }); await openDialog(p); await L.save(p, 'r1-before-en-1366'); await p.context().close();
};
// r2: her pick in the row and the facts
FR.r2 = async (b, P) => {
  const it = P.find((x) => x.id === PID.shirt).item;
  for (const [lang, w] of [['ar', 360], ['ar', 1366], ['en', 1366]]) {
    const p = await openReport(b, { lang, w });
    await I.run(p, shirtCfg(it, lang, { report: true }));
    if (w === 360) {
      await L.save(p, `r2-report-${lang}-${w}`);
      await p.evaluate(() => { const x = [...document.querySelectorAll('[data-prb="close"]')].filter((e) => e.offsetParent).pop(); if (x) x.click(); }); await p.waitForTimeout(800);
      await I.run(p, shirtCfg(it, lang, { report: true })); await L.save(p, `r2-row-${lang}-${w}`);
    } else await L.save(p, `r2-report-${lang}-${w}`);
    await p.context().close();
  }
};
const dlgFrame = async (b, P, name, lang, w, cfg, o = {}) => {
  const it = P.find((x) => x.id === (cfg.pid || PID.shirt)).item;
  const p = await openReport(b, { lang, w, role: o.role || 'mgmt', pid: cfg.pid || PID.shirt });
  await I.run(p, Object.assign({}, typeof cfg.lines === 'function' ? Object.assign({}, cfg, { lines: cfg.lines(it, lang) }) : shirtCfg(it, lang, cfg), { report: true }));
  await openDialog(p);
  const c = typeof cfg.lines === 'function' ? Object.assign({}, cfg, { lines: cfg.lines(it, lang) }) : shirtCfg(it, lang, cfg);
  console.log(await I.run(p, Object.assign({}, c, { dialog: true, report: false })));
  await p.waitForTimeout(300);
  if (o.endMain) { await p.evaluate(() => { const d = document.querySelector('dialog.ask-form[open]'); d.scrollTop = d.scrollHeight; }); await p.waitForTimeout(200); }
  await L.save(p, name);
  if (o.end) { await p.evaluate(() => { const d = document.querySelector('dialog.ask-form[open]'); d.scrollTop = d.scrollHeight; }); await p.waitForTimeout(200); await L.save(p, o.end); }
  await p.context().close();
};
FR.r3 = async (b, P) => {
  await dlgFrame(b, P, 'r3-step-ar-360', 'ar', 360, {}, { end: 'r3-stepend-ar-360' });
  await dlgFrame(b, P, 'r3-step-en-360', 'en', 360, {}, { end: 'r3-stepend-en-360' });
  await dlgFrame(b, P, 'r3-step-ar-1366', 'ar', 1366, {});
  await dlgFrame(b, P, 'r3-step-en-1366', 'en', 1366, {});
  await dlgFrame(b, P, 'r3b-step-ar-360', 'ar', 360, { counts: { 3: 1, 4: 2 }, rowsAt: 3 }, { end: 'r3b-stepend-ar-360' });
};
FR.r4ar = async (b, P) => { await dlgFrame(b, P, 'r4-usar-tmp', 'ar', 360, { pays: 'us' }, { end: 'r4-usend-ar-360' }); };
FR.r4 = async (b, P) => {
  await dlgFrame(b, P, 'r4-us-ar-1366', 'ar', 1366, { pays: 'us' }, { endMain: true });
  await dlgFrame(b, P, 'r4-us-en-360', 'en', 360, { pays: 'us' }, { end: 'r4-usend-en-360' });
};
FR.r5 = async (b, P) => { await dlgFrame(b, P, 'r5-ops-ar-360', 'ar', 360, { amounts: false }, { role: 'ops', end: 'r5-opsend-ar-360' }); };
// r8: Thu 10 Dec, 11:20 am (§10.12): she reports the new black M again; two remakes before, the last on 7 Dec. Needs g-data-r8.
const SHORT = { ar: { name: 'تيشيرت كلاسيك سادة أسود M', reason: 'الطباعة باهتة على الصدر' }, en: { name: 'Classic T-shirt blank, Black M', reason: 'the print is faint on the chest' } };
FR.r8 = async (b, P) => {
  for (const [lang, w] of [['ar', 1366], ['en', 360]]) await dlgFrame(b, P, `r8-short-${lang}-${w}`, lang, w, { short: { name: SHORT[lang].name, n: 1 }, before: { n: 2, date: '2026-12-07', reason: SHORT[lang].reason } }, w === 360 ? { end: `r8-shortend-${lang}-${w}` } : { endMain: true });
};
FR.r9 = async (b, P) => {
  await dlgFrame(b, P, 'r9-none-ar-360', 'ar', 360, { counts: {}, noneError: true }, { end: 'r9-noneend-ar-360' });
  const p = await openReport(b, { lang: 'ar', w: 360 });
  const it = P.find((x) => x.id === PID.shirt).item;
  await I.run(p, shirtCfg(it, 'ar', { report: true, refused: I.refused('ar') }));
  await p.evaluate(() => { const b = [...document.querySelectorAll('.prb-body')].filter((e) => e.offsetParent).pop(); if (b) b.scrollTop = b.scrollHeight; }); await p.waitForTimeout(200);
  await L.save(p, 'r9-refused-ar-360'); await p.context().close();
};
// r6, r7: need the other two reports (g-data-more)
FR.r6 = async (b, P) => {
  const p = await openReport(b, { lang: 'en', w: 360, pid: PID.mug }); await openDialog(p); await L.save(p, 'r6-mug-en-360'); await p.context().close();
};
FR.r7 = async (b, P) => {
  await dlgFrame(b, P, 'r7-packs-ar-360', 'ar', 360, { pid: PID.cards, unit: 'pack', lines: (it, lang) => linesOf(it, lang, true), pick: { 0: 1 }, counts: { 0: 1 }, house: 'Cairo Print House', price: 120, amounts: true, fromCustomer: true, noBlank: true }, { end: 'r7-packsend-ar-360' });
};
(async () => {
  const P = await data(); const b = await L.chromium.launch();
  for (const id of process.argv.slice(2)) { console.log('==', id); await FR[id](b, P); }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
