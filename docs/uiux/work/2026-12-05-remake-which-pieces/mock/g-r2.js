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
  if (note && !cfg.keepNote) note.textContent = N['prb.remakeNoteNoBlank'];
  const sp = form.querySelector('[name=pays][value=house] ~ span'); if (sp) sp.textContent = fill(N['house.paysHouseNoBlank'], { house: '⁨Cairo Print House⁩' });
  const h3 = form.querySelector('h3'); if (h3) h3.innerHTML = h3.innerHTML.replace(/⁦?(POD-\d+)⁩?/, '<bdi style="white-space:nowrap">$1</bdi>');
  P.fit(dlg);
  const hints = [P.words[lang].whichHint].concat(cfg.pickList ? [fill(cfg.W.pickN, { list: cfg.kind === 'photos' ? P.photosPick(cfg.ticks, lang) : cfg.pickList })] : []);
  const cost = document.createElement('p'); cost.className = 'na-note g-cost';
  const field = P.buildTicks({ kind: cfg.kind, rows: cfg.rows, ticks: cfg.ticks, lang, hints, legend: cfg.legend || (cfg.kind === 'photos' ? TW.remakeWhichPhotos : TW.remakeWhichNames), total: cfg.remade ? (n, of, l, words) => (n === 1 && of === 1 ? cfg.W.remadeOne : fill(cfg.W.remadeTotal, { pieces: words, of: POD.num(of) })) : undefined,
    onChange: (copies, counts, n) => { if (cfg.keepOk) { paintCost(n); return; } ok.textContent = n > 0 ? fill(cfg.W.okN, { count: fill(TW[cfg.kind][n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'], { n: POD.num(n) }) }) : POD.t('prb.remakeOk'); paintCost(n); } });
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
const SAID = { names: { ar: 'الأسماء: منى سامي، يوسف عادل', en: 'Names: منى سامي, يوسف عادل' }, photos: { ar: 'الصور: ٧، ١٢', en: 'Photos: 7, 12' } };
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
  // the same long name not ticked (ux-spec: two lines then «…»; at 360 the sample's name, and even a 60-character one, fits two lines: notes-G R2)
  await frame(b, 'r29-longoff-ar-360', { kind: 'names', lang: 'ar', w: 360, scrollRowsTo: 25 });
  await frame(b, 'r29-twice-ar-360', { kind: 'names', lang: 'ar', w: 360, search: 'أحمد', ticks: { 2: 1, 17: 1, 11: 1 } });
  await frame(b, 'r29-nomatch-ar-360', { kind: 'names', lang: 'ar', w: 360, search: 'شريف', focusSearch: true });
  await frame(b, 'r29-thumb-ar-360', { kind: 'photos', lang: 'ar', w: 360, scrollRowsTo: 20 });
  await frame(b, 'r29-none-ar-360', { kind: 'names', lang: 'ar', w: 360, ticks: {}, noneError: true, ends: [['r29-noneend-ar-360', dlgEnd]] });
  await frame(b, 'r29-more-ar-360', { kind: 'names', lang: 'ar', w: 360, more: true, ends: [['r29-moreend-ar-360', rowsEnd]] });
};

// ---- r27 / r28: the queue row and the check (needs g-data-r2-queued for the row, g-data-r2-check for the band and the check) ----
const BAND = { ar: { check: 'إعادة: افحص الاسمين دول بس', line: 'الأسماء: <bdi style="display:inline-block">منى سامي</bdi>، <bdi style="display:inline-block">يوسف عادل</bdi>', why: 'السبب: {reason}', reason: 'الطباعة مش زي التصميم: الطباعة باهتة في اسمين، ٣ و١٨. الباقي تمام.',
  pays: 'على حساب {house}', src: 'بعد مشكلة من العميل', ofTotal: 'من أصل {pieces}', pieces: '٦٠ قطعة', row: 'يتعاد: اسمين من ٦٠ <span style="display:block">(<bdi style="display:inline-block">منى سامي</bdi>، <bdi style="display:inline-block">يوسف عادل</bdi>)</span>', intro: 'افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد.' } };
function bandInPage(a) {
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]); const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const T = a.T; const row = document.querySelector(a.queued ? '.queue-row' : '.queue-row.is-making'); if (!row) return 'no row';
  // only the remade copies on the chip (×٢), as H's r13 / r16 do for the counter field
  const tw = document.createTreeWalker(row.querySelector('.qty-sum') || row, NodeFilter.SHOW_TEXT); let tn; while ((tn = tw.nextNode())) { if (/×\s*[٠-٩0-9]+\s*$/.test(tn.nodeValue)) tn.nodeValue = tn.nodeValue.replace(/×\s*[٠-٩0-9]+\s*$/, '×' + POD.num(2)); else if (/^\s*[٠-٩0-9]+\s*$/.test(tn.nodeValue) && tn.parentElement.closest('.qty-chip')) tn.nodeValue = POD.num(2); }
  if (a.queued) { const r = row.querySelector('.jl-redo'); if (r) { r.innerHTML = T.row; r.style.display = 'block'; const nx = r.nextElementSibling; if (nx && nx.classList.contains('jl-sep')) nx.remove(); } /* the names on their own line; today's «، » after it would start the next line */ return r ? 'row ok' : 'no jl-redo'; }
  const pill = 'class="pill" style="background:var(--tone-info-bg);color:var(--tone-info-ink);white-space:normal;max-width:100%;overflow-wrap:anywhere;line-height:1.4"';
  const band = document.createElement('div'); band.className = 'na-note'; band.setAttribute('role', 'note'); band.style.cssText = 'display:grid;gap:6px;margin:8px 0 4px;max-width:560px';
  band.innerHTML = `<div style="font-weight:700;color:var(--ink);line-height:1.4">${esc(T.check)}</div><div style="color:var(--ink);line-height:1.5">${T.line}</div>`
    + `<div style="color:var(--ink-2);line-height:1.5;overflow-wrap:anywhere">${fill(esc(T.why), { reason: '<bdi dir="auto">' + esc(T.reason) + '</bdi>' })}</div>`
    + `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px"><span ${pill}>${fill(T.pays, { house: '<bdi>Cairo Print House</bdi>' })}</span><span ${pill}>${esc(T.src)}</span></div>`;
  row.querySelector('.job-lines').after(band);
  const qp = row.querySelector('.jl-order .qty-pieces'); if (qp) { const sep = qp.previousElementSibling; if (sep && sep.classList.contains('jl-sep')) sep.remove(); qp.remove(); }
  const sum = row.querySelector('.qty-sum'); const of = document.createElement('p'); of.className = 'muted small'; of.style.margin = '2px 0 0'; of.textContent = fill(T.ofTotal, { pieces: T.pieces }); sum.after(of);
  let h = row.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling;
  if (!h && row.parentElement) { h = row.parentElement.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; }
  const intro = h && h.nextElementSibling; if (intro && intro.tagName === 'P') intro.textContent = T.intro;
  return 'band ok';
}
async function queue(b, { queued }) {
  const p = await L.open(b, { lang: 'ar', w: 360, h: 1000 });
  await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
  console.log(await p.evaluate(`(${bandInPage.toString()})(${JSON.stringify({ T: BAND.ar, queued })})`));
  return p;
}
const rowClip = (p) => p.evaluate(() => { const row = document.querySelector('.queue-row'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -130); const r = row.getBoundingClientRect(); const h = [...document.querySelectorAll('#tab-queue h2, #tab-queue h3')].filter((x) => x.getBoundingClientRect().top < r.top).pop(); const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top) - 10); return { x: 0, y: top, width: innerWidth, height: Math.min(innerHeight - top, r.bottom + 12 - top) }; });
FR.r28row = async (b) => { const p = await queue(b, { queued: true }); await p.waitForTimeout(300); await L.save(p, 'r28-row-ar-360', { clip: await rowClip(p) }); await p.context().close(); };
FR.r28band = async (b) => { const p = await queue(b, { queued: false }); await p.waitForTimeout(300); await L.save(p, 'r28-band-ar-360', { clip: await rowClip(p) }); await p.context().close(); };
// r27: the check finds them faulty again: only the 2 remade names, none ticked (then one ticked), remake.totalRemade
FR.r27 = async (b) => {
  for (const [name, ticks] of [['r27-ar-360', {}], ['r27-one-ar-360', { 2: 1 }]]) {
    const p = await queue(b, { queued: false }); await p.setViewportSize({ width: 360, height: 780 });
    await p.evaluate(() => document.querySelector('.queue-row.is-making [data-redo]').click()); await p.waitForTimeout(800);
    const ta = await p.$('dialog.ask-form[open] textarea'); if (ta) await ta.fill('الاسم لسه باهت');
    console.log(await inPage(p, tickDialog, { kind: 'names', rows: nameRows([2, 17]), ticks, amounts: true, remade: true, keepNote: true, keepOk: true }));
    await p.waitForTimeout(400); await L.save(p, name);
    if (name === 'r27-ar-360') { /* at 780 the whole dialog fits (QA R2 issue 9: the end shot was the same file); the end is shot on a 360 × 640 phone, where the dialog scrolls */ await p.setViewportSize({ width: 360, height: 640 }); await p.waitForTimeout(300); await p.evaluate(dlgEnd); await p.waitForTimeout(250); await L.save(p, 'r27-end-ar-360'); }
    await p.context().close();
  }
};
(async () => {
  const b = await L.chromium.launch();
  for (const id of process.argv.slice(2)) { console.log('==', id); await FR[id](b); }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
module.exports = { NAMES, nameRows, photoRows, W, tickDialog, reportPick, inPage, openReport, PID, SAID };
