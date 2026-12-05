// G's R2 frames (names lists and photo sets, ux-spec §11, ds-check "R2", ruling 18): node g-r2.js <id…>
// Needs my server on 4497 from /home/user/test (read only) on g-data-r2 (r24 r25 r29) or g-data-r2-* (r27 r28): see g-run-r2.sh.
// The tick field is PiecesMock.buildTicks() (pieces-shared.js/.css), put into the REAL dashboard dialog «اعملها تاني».
const L = require('./g-lib.js'); const I = require('./g-inj.js'); const fs = require('fs');
const SHARED_JS = fs.readFileSync(__dirname + '/pieces-shared.js', 'utf8'); const SHARED_CSS = fs.readFileSync(__dirname + '/pieces-shared.css', 'utf8');
const SEED = JSON.parse(fs.readFileSync('/tmp/claude-0/s/648517087483/scratchpad/remake/g/seed-r2.json', 'utf8'));
const PID = { names: 'f3926b88d79d', photos: 'f826dceeb622' };
// the same 60 made-up names as the seed (F's list): #3 «منى سامي», #18 «يوسف عادل», «أحمد علي» #12 and #40, the long one #27
const NAMES = SEED.names;
const AR = (n) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const nameRows = (keys) => (keys || NAMES.map((_, i) => i)).map((i) => ({ key: i, no: i + 1, name: NAMES[i], details: '', cells: [NAMES[i]] }));
// 36 photos as seeded: odd numbers 10 × 15, even 13 × 18; photo 12 three copies, photo 30 two; the real thumbnails of my server,
// photo 21's made to fail (a number the set does not have)
const photoRows = (lang) => Array.from({ length: 36 }, (_, i) => { const n = i + 1; const cm = n % 2 ? '10 × 15' : '13 × 18';
  return { key: n, n, size: lang === 'ar' ? `${AR(cm)} سم` : `${cm} cm`, copies: n === 12 ? 3 : n === 30 ? 2 : 1, thumb: `/files/designs/${SEED.designs.photos}/photos/${n === 21 ? 999 : n}.jpg` }; });
const W = {
  ar: { pickN: 'العميل اختار: {list}', okN: 'اعمل {count} تاني', remadeTotal: 'هتتعمل تاني: {pieces} من الـ{of} اللي رجعوا', remadeOne: 'هتتعمل تاني: القطعة دي' },
  en: { pickN: 'The customer chose: {list}', okN: 'Make {count} again', remadeTotal: 'To be made again: {pieces} of the {of} that came back', remadeOne: 'To be made again: this piece' },
};
// ---- runs in the page: the dialog «اعملها تاني» with the tick field ----
function tickDialog(cfg) {
  const N = cfg.N; const fill = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => (p[k] == null ? '' : p[k]));
  if (!document.getElementById('g-pieces-css')) { const st = document.createElement('style'); st.id = 'g-pieces-css'; st.textContent = cfg.css + 'body.na dialog.ask-form .g-cost{margin:0 0 10px}'; document.head.appendChild(st); }
  if (!window.PiecesMock) (0, eval)(cfg.js);
  const P = window.PiecesMock; const lang = POD.lang; const TW = P.ticksWords[lang];
  const dlg = [...document.querySelectorAll('dialog.ask-form[open]')].pop(); if (!dlg) return 'no dialog';
  const form = dlg.querySelector('form'); const note = form.querySelector('h3 + p.muted'); const radios = form.querySelector('.ask-radios');
  const ok = form.querySelector('.ask-form-btns [value=ok]'); const msg = form.querySelector('.ask-form-msg');
  // paper, no blank of ours (§10.9): the note and the printer's radio without «الخامة السادة»
  if (note) note.textContent = N['prb.remakeNoteNoBlank'];
  const sp = form.querySelector('[name=pays][value=house] ~ span'); if (sp) sp.textContent = fill(N['house.paysHouseNoBlank'], { house: '⁨Cairo Print House⁩' });
  const h3 = form.querySelector('h3'); if (h3) h3.innerHTML = h3.innerHTML.replace(/⁦?(POD-\d+)⁩?/, '<bdi style="white-space:nowrap">$1</bdi>');
  P.fit(dlg);
  const hints = [P.words[lang].whichHint].concat(cfg.pickList ? [fill(cfg.W.pickN, { list: cfg.pickList })] : []);
  const cost = document.createElement('p'); cost.className = 'na-note g-cost';
  const field = P.buildTicks({ kind: cfg.kind, rows: cfg.rows, ticks: cfg.ticks, lang, hints, legend: cfg.legend, total: cfg.remade ? (n, of, l, words) => (n === 1 && of === 1 ? cfg.W.remadeOne : fill(cfg.W.remadeTotal, { pieces: words, of: POD.num(of) })) : undefined,
    onChange: (copies, counts, n) => { ok.textContent = n > 0 ? fill(cfg.W.okN, { count: fill(TW[cfg.kind][n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'], { n: POD.num(n) }) }) : POD.t('prb.remakeOk'); paintCost(n); } });
  (radios || msg).insertAdjacentElement('beforebegin', field.el);
  function paintCost(n) {
    if (!cfg.amounts || n === 0) { cost.remove(); return; }
    cost.innerHTML = fill(N[n === 1 ? 'remake.cost.house.one' : 'remake.cost.house'], { house: '<bdi>⁨Cairo Print House⁩</bdi>' });
    if (!cost.isConnected) (radios || field.el).insertAdjacentElement('afterend', cost);
  }
  paintCost(field.ticked());
  if (cfg.search) field.search(cfg.search);
  if (cfg.more) field.showMore();
  if (cfg.noneError) { msg.textContent = cfg.kind === 'photos' ? TW.pickPhotos : TW.pickNames; msg.hidden = false; msg.style.cssText = 'flex:1 0 100%;margin:0'; ok.parentElement.prepend(msg); }
  if (cfg.focusSearch) { const q = field.el.querySelector('.ap-search input'); if (q) q.focus(); }
  field.reveal();
  if (cfg.scrollRowsTo != null) { const box = field.el.querySelector('.ap-rows'); const r = box.querySelector(`[data-ap-key="${cfg.scrollRowsTo}"]`); if (r) box.scrollTop = r.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 1; }
  dlg.scrollTop = 0;
  if (cfg.dlgTo) { const t = dlg.querySelector(cfg.dlgTo); if (t) dlg.scrollTop = t.getBoundingClientRect().top - dlg.getBoundingClientRect().top + dlg.scrollTop - 8; }
  return 'ok ' + field.ticked();
}
// her pick in the report's row and facts (as r2), «فيها المشكلة»
function reportPick(cfg) {
  document.querySelectorAll(`[data-prb-open="${cfg.pid}"] .prb-said`).forEach((s) => { const bd = s.querySelector('bdi'); if (bd && !s.dataset.g) { s.dataset.g = 1; bd.insertAdjacentHTML('afterend', `${POD.lang === 'ar' ? '، ' : ' · '}<bdi>${cfg.said}</bdi>`); } });
  document.querySelectorAll('[data-prb-facts] dl').forEach((dl) => { if (dl.dataset.g) return; dl.dataset.g = 1; const dts = [...dl.querySelectorAll('dt')]; dts[2].nextElementSibling.insertAdjacentHTML('afterend', `<dt>${cfg.N['prb.d.pieces']}</dt><dd><b><bdi>${cfg.said}</bdi></b></dd>`); });
}
const inPage = (p, fn, cfg) => p.evaluate(`(${fn.toString()})(${JSON.stringify(Object.assign({ N: I.NEW[p.lang], W: W[p.lang], css: SHARED_CSS, js: SHARED_JS }, cfg))})`);
async function openReport(b, { lang, w, h, pid }) {
  const p = await L.open(b, { lang, w, h });
  await p.evaluate(() => { const t = document.querySelector('[data-tab="problems"]'); if (t) t.click(); }); await p.waitForTimeout(2000);
  await p.evaluate((id) => document.querySelector(`[data-prb-open="${id}"]`).click(), pid); await p.waitForTimeout(1500);
  return p;
}
const SAID = { names: { ar: 'الأسامي: منى سامي، يوسف عادل', en: 'Names: منى سامي, يوسف عادل' }, photos: { ar: 'الصور: ٧، ١٢', en: 'Photos: 7, 12' } };
const PICK = { names: { ar: 'منى سامي، يوسف عادل', en: 'منى سامي, يوسف عادل' }, photos: { ar: '٧، ١٢', en: '7, 12' } };
async function frame(b, name, { kind, lang, w, h, ends = [], ...cfg }) {
  const p = await openReport(b, { lang, w, h, pid: PID[kind] });
  await inPage(p, reportPick, { pid: PID[kind], said: SAID[kind][lang] });
  await p.evaluate(() => [...document.querySelectorAll('[data-prb="remake"]')].filter((x) => x.offsetParent).pop().click()); await p.waitForTimeout(700);
  console.log(await inPage(p, tickDialog, Object.assign({ kind, rows: kind === 'names' ? nameRows() : photoRows(lang), ticks: kind === 'names' ? { 2: 1, 17: 1 } : { 7: 1, 12: 1 }, pickList: PICK[kind][lang], amounts: true }, cfg)));
  await p.waitForTimeout(500);
  await L.save(p, name);
  for (const [n, how] of ends) { await p.evaluate(how); await p.waitForTimeout(250); await L.save(p, n); }
  await p.context().close();
}
const dlgEnd = () => { const d = document.querySelector('dialog.ask-form[open]'); d.scrollTop = d.scrollHeight; };
const rowsEnd = () => { const r = document.querySelector('dialog.ask-form[open] .ap-rows'); r.scrollTop = r.scrollHeight; };
const FR = {};
FR.r24 = async (b) => {
  await frame(b, 'r24-ar-1366', { kind: 'names', lang: 'ar', w: 1366 });
  await frame(b, 'r24-ar-360', { kind: 'names', lang: 'ar', w: 360, ends: [['r24-rowsend-ar-360', rowsEnd], ['r24-end-ar-360', dlgEnd]] });
};
FR.r25 = async (b) => {
  await frame(b, 'r25-ar-360', { kind: 'photos', lang: 'ar', w: 360, scrollRowsTo: 10, ends: [['r25-end-ar-360', dlgEnd]] });
};
// r29 edge states (ar 360): the clamp vs the full name; the same name twice; a failed thumbnail; 60 names with a search; nothing ticked; no match
FR.r29 = async (b) => {
  await frame(b, 'r29-long-ar-360', { kind: 'names', lang: 'ar', w: 360, ticks: { 2: 1, 17: 1, 26: 1 }, scrollRowsTo: 25 });
  await frame(b, 'r29-twice-ar-360', { kind: 'names', lang: 'ar', w: 360, search: 'أحمد', ticks: { 2: 1, 17: 1, 11: 1 } });
  await frame(b, 'r29-nomatch-ar-360', { kind: 'names', lang: 'ar', w: 360, search: 'شريف', focusSearch: true });
  await frame(b, 'r29-thumb-ar-360', { kind: 'photos', lang: 'ar', w: 360, scrollRowsTo: 20 });
  await frame(b, 'r29-none-ar-360', { kind: 'names', lang: 'ar', w: 360, ticks: {}, noneError: true, ends: [['r29-noneend-ar-360', dlgEnd]] });
  await frame(b, 'r29-more-ar-360', { kind: 'names', lang: 'ar', w: 360, more: true, ends: [['r29-moreend-ar-360', rowsEnd]] });
};
(async () => {
  const b = await L.chromium.launch();
  for (const id of process.argv.slice(2)) { console.log('==', id); await FR[id](b); }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
module.exports = { NAMES, nameRows, photoRows, W, tickDialog, reportPick, inPage, openReport, PID, SAID };
