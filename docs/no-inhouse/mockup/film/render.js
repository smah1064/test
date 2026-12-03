'use strict';
// «فيلم DTF» sent to a DTF printer (docs/no-inhouse/plan.md §1 N-4, §3.1 point 7): approval pictures, drawn inside the
// real dashboard with its real styles. A throwaway shop is seeded with seven DTF T-shirt orders (seed.js), the real
// «فيلم DTF» tab is opened, and only what changes is rewritten in the page.
//  before: the tab as it is today (Arabic, 1366), with «الفيلم بيتعمل إزاي؟» open («وبعدين اكبسها قطعة قطعة»).
//  4a: the film screen: the lead (the film goes to a DTF printer, nothing pressed by us), the items waiting to be sent
//      (those already at a printer not offered), «المطبعة» (only the product's places that do DTF), the channel, the
//      agreed day, the note «كل منتج على الفيلم هيتعلّم إنه عند المطبعة (فيلم F12)» and «ابعت الفيلم للمطبعة».
//  4b: after sending: «اتبعت فيلم F12 لـ مطبعة النور»، the seven items «عند المطابع والورش · فيلم F12», and for the
//      T-shirts the second step at a workshop («خطة شغل: فيلم ← كبس»).
// Run (from the repo): flock -w 3600 <lock> node docs/no-inhouse/mockup/film/render.js
//   → docs/no-inhouse/pictures/ni-4-before-film-ar-1366.png, ni-4a-film-<lang>-<width>.png, ni-4b-film-sent-<lang>-<width>.png
const path = require('path');
const fs = require('fs');
const { loadPlaywright, startServer, goTab } = require('../../../../test/e2e/helpers');
const { seed } = require('./seed');

const OUT = path.join(__dirname, '..', '..', 'pictures');
const LOCALE = { ar: 'ar-EG', en: 'en-US' };

/** The words of both pictures, in one language. */
function words(lang) {
  const ar = lang === 'ar';
  const T = (a, e) => (ar ? a : e);
  const n = (v) => Number(v).toLocaleString(LOCALE[lang]);
  return {
    T, n,
    proto: T('صورة مقترحة للموافقة · الأسماء والأرقام أمثلة', 'A proposed picture for approval · names and numbers are examples'),
    isNew: T('جديد', 'New'),
    lead: T(
      `اختار قطع DTF اللي هتتبعت لمطبعة DTF. بنرصّها على فيلم عرضه ${n(56)} سم، والمطبعة هي اللي بتطبعه. إحنا مش بنطبع ولا بنكبس عندنا.`,
      'Choose the DTF items to send to a DTF printer. We nest them on 56 cm film and the printer prints it. Nothing is printed or pressed at our place.'),
    waiting: T('قطع DTF مستنية تتبعت', 'DTF items waiting to be sent'),
    count: T(`${n(7)} من ${n(7)} مختارة`, '7 of 7 chosen'),
    none: T('شيل الاختيار', 'Choose none'),
    notSent: T('مستني يتبعت', 'Not sent yet'),
    outLine: T(`${n(3)} قطع DTF عند المطابع والورش دلوقتي، فمش ظاهرة هنا.`, '3 DTF items are at printers & workshops now, so they are not offered here.'),
    outLink: T('شوفها في «عند المطابع والورش»', 'See them in “At printers & workshops”'),
    // The send card
    sendTitle: T('ابعت الفيلم', 'Send the film'),
    film: T(`فيلم F12، عرض ${n(56)} سم`, 'Film F12, 56 cm wide'),
    filmSub: T(`${n(7)} منتجات، ${n(8)} طبعات (تيشيرت سارة وشّين)`, '7 items, 8 prints (Sara’s T-shirt has two sides)'),
    peek: T('شوف الفيلم PDF', 'See the film PDF'),
    printer: T('المطبعة', 'Printer'),
    printerHelp: T('المطابع اللي بتعمل DTF للتيشيرت (من «المطابع والورش» بتاعة المنتج)', 'The printers that do DTF for this T-shirt (from the product’s printers & workshops)'),
    houses: [
      { name: T('مطبعة النور', 'Al Nour print shop'), on: true, tag: T('آخر مرة بعتنالها', 'Used last time'), out: T(`${n(3)} شغلانة`, '3 jobs'), onTime: T(`${n(90)}٪`, '90%'), onTimeOf: T(`من آخر ${n(10)}`, 'of the last 10'), last: T('٢٨ نوفمبر', '28 Nov') },
      { name: T('مطبعة الشروق DTF', 'Al Shorouk DTF'), on: false, tag: '', out: T('مفيش', 'None'), onTime: T(`${n(75)}٪`, '75%'), onTimeOf: T(`من آخر ${n(4)}`, 'of the last 4'), last: T('١٥ نوفمبر', '15 Nov') },
    ],
    outNow: T('عندها لينا دلوقتي', 'Our jobs there now'),
    onTime: T('في المعاد', 'On time'),
    last: T('آخر مرة', 'Last time'),
    others: T('ورشة الأمل بتعمل التيشيرت ده بس مش DTF (تطريز)، فمش ظاهرة.', 'Al Amal workshop makes this T-shirt, but not DTF (embroidery), so it is not offered.'),
    via: T('الإرسال عبر', 'Send by'),
    wa: T('واتساب', 'WhatsApp'),
    email: T('الإيميل', 'Email'),
    due: T('هتبقى جاهزة يوم (المعاد المتفق عليه)', 'Ready by (the day they agreed)'),
    dueVal: T('الأحد ٦ ديسمبر ٢٠٢٦', 'Sunday 6 Dec 2026'),
    custDay: T('أقرب عميل مستني لحد الثلاثاء ٨ ديسمبر', 'The earliest customer waits until Tuesday 8 Dec'),
    note: T('رسالة للمطبعة (اختياري)', 'A note for the printer (optional)'),
    noteVal: T('الفيلم عرض ٥٦ سم، معكوس. اطبعوه على مات لو سمحتم.', 'The film is 56 cm wide, mirrored. Matte, please.'),
    willMark: T('كل منتج على الفيلم هيتعلّم إنه عند المطبعة (فيلم F12).', 'Every item on the film will be marked as at the printer (film F12).'),
    sendBtn: T('ابعت الفيلم للمطبعة', 'Send the film to the printer'),
    // After sending
    sent: T('اتبعت فيلم F12 لـ مطبعة النور، ٧ منتجات', 'Film F12 sent to Al Nour print shop, 7 items'),
    sentSub: T('على الواتساب · النهارده ١١:٤٠ · هتبقى جاهزة الأحد ٦ ديسمبر', 'By WhatsApp · today 11:40 · ready by Sunday 6 Dec'),
    goOut: T('شوف «عند المطابع والورش»', 'Open “At printers & workshops”'),
    dl: T('نزّل الفيلم PDF', 'Download the film PDF'),
    onF12: T('على فيلم F12', 'On film F12'),
    onF12Sub: T('مطبعة النور', 'Al Nour print shop'),
    atTag: T('عند المطابع والورش · فيلم F12', 'At printers & workshops · film F12'),
    rowSub: T('مطبعة النور · جاهزة الأحد ٦ ديسمبر', 'Al Nour print shop · ready Sun 6 Dec'),
    planTag: T('خطة شغل: فيلم ← كبس', 'Work plan: film → press'),
    pressTitle: T('التيشيرتات: الكبس خطوة تانية في ورشة', 'T-shirts: pressing is a second step at a workshop'),
    pressText: T(
      'مطبعة النور بتطبع الفيلم بس. عشان كده كل تيشيرت عليه «خطة شغل: فيلم ← كبس». لما الفيلم يرجع، الخطوة التانية تتبعت لورشة تكبسه على التيشيرت، ومعاه التيشيرتات السادة.',
      'Al Nour prints the film only. So each T-shirt now has a work plan: film → press. When the film is back, step 2 goes to a workshop that presses it on the T-shirts, with the blank T-shirts.'),
    pressStep1: T('١ فيلم: عند مطبعة النور', '1 Film: at Al Nour'),
    pressStep2: T('٢ كبس: مستني الفيلم', '2 Press: waits for the film'),
    pressBtn: T('اختار ورشة الكبس', 'Choose the pressing workshop'),
    emptyB: T('مفيش قطع DTF مستنية تتبعت', 'No DTF items are waiting to be sent'),
    emptyS: T('أي قطعة طريقة طباعتها DTF بتظهر هنا لوحدها لحد ما تتبعت.', 'Any item printed by DTF shows here by itself until it is sent.'),
    how: T('الفيلم بيتعمل إزاي؟', 'How the film is made'),
    howText: T(
      `بنرصّ القطع على فيلم عرضه ${n(56)} سم عشان نوفّر الفيلم، معكوسة، بحواف حادة وملصق صغير تحت كل قطعة (رقم الطلب والمقاس). الملف بيتبعت لمطبعة DTF هي اللي تطبعه، وكل قطعة عليه بتتعلّم إنها عندها. الكبس على القطعة بيتعمل في ورشة، خطوة تانية في خطة الشغل.`,
      'We nest the pieces on 56 cm film to save film, mirrored, with crisp edges and a small label under each piece (order number and size). The file is sent to a DTF printer, who prints it, and every piece on it is marked as at that printer. Pressing on the garment is done at a workshop, as a second step of the work plan.'),
  };
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>';
const ICON_FILE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/></svg>';

/** 4a: the film screen. `rows`: the real rows' picture, name and line. */
function screenA(W, rows) {
  const list = rows.map((r) => `
    <label class="na-row tl-tick film-row">
      <input type="checkbox" checked>
      <img src="${esc(r.img)}" alt="">
      <div class="tl-txt">
        <div class="tl-l1"><b>${esc(r.name)}</b><span class="pill queued">${esc(W.notSent)}</span></div>
        <small>${esc(r.line)}</small>
      </div>
    </label>`).join('');
  const house = (h) => `
    <label class="sc"><input type="radio" name="nf-house" ${h.on ? 'checked' : ''}>
      <div class="sc-b"><div class="sc-h"><b>${esc(h.name)}</b><span class="sc-t g">DTF</span>${h.tag ? `<span class="sc-t">${esc(h.tag)}</span>` : ''}</div>
        <div class="sc-g">
          <div><small>${esc(W.outNow)}</small><b>${esc(h.out)}</b></div>
          <div><small>${esc(W.onTime)}</small><b>${esc(h.onTime)}</b><i>${esc(h.onTimeOf)}</i></div>
          <div><small>${esc(W.last)}</small><b>${esc(h.last)}</b></div>
        </div></div></label>`;
  return `
  <div class="tl-mod nf">
    <p class="nf-proto">${esc(W.proto)}</p>
    <div class="na-toolbar"><p class="tl-lead">${esc(W.lead)} <span class="nf-new">${esc(W.isNew)}</span></p></div>
    <div class="nf-wrap">
      <section class="tl-sec">
        <h2 class="na-h2"><span>${esc(W.waiting)}</span><small class="tl-count">${esc(W.count)}</small><button type="button" class="tl-linkish">${esc(W.none)}</button></h2>
        <p class="nf-out">↗ ${esc(W.outLine)} <button type="button" class="tl-linkish">${esc(W.outLink)}</button></p>
        <div><div class="na-list">${list}</div></div>
      </section>
      <section class="na-card send-panel nf-send">
        <h2 class="na-h2">${esc(W.sendTitle)} <span class="nf-new">${esc(W.isNew)}</span></h2>
        <div class="nf-film"><span class="nf-ico">${ICON_FILE}</span><div><b>${esc(W.film)}</b><small>${esc(W.filmSub)}</small></div><button type="button" class="btn btn-sm nf-peek">${esc(W.peek)}</button></div>
        <div class="field"><label>${esc(W.printer)}</label>
          <p class="muted small nf-help">${esc(W.printerHelp)}</p>
          <div class="sc-list nf-sc" role="radiogroup">${W.houses.map(house).join('')}</div>
          <p class="muted small nf-help">${esc(W.others)}</p>
        </div>
        <div class="field"><label>${esc(W.via)}</label>
          <div class="chip-row"><label class="chip-radio"><input type="radio" name="nf-ch" checked> ${esc(W.wa)}</label><label class="chip-radio"><input type="radio" name="nf-ch"> ${esc(W.email)}</label></div>
        </div>
        <div class="field"><label>${esc(W.due)}</label><div class="nf-date">📅 ${esc(W.dueVal)}</div><small class="muted nf-help">${esc(W.custDay)}</small></div>
        <div class="field"><label>${esc(W.note)}</label><div class="nf-text">${esc(W.noteVal)}</div></div>
        <p class="na-note nf-mark">🏭 ${esc(W.willMark).replace('F12', '<bdi>F12</bdi>')}</p>
        <button type="button" class="btn btn-primary na-main nf-go">${ICON_SEND}<span>${esc(W.sendBtn)}</span></button>
      </section>
    </div>
  </div>`;
}

/** 4b: after sending. */
function screenB(W, rows) {
  const list = rows.map((r) => `
    <div class="na-row film-row nf-sent-row">
      <img src="${esc(r.img)}" alt="">
      <div class="tl-txt">
        <div class="tl-l1"><b>${esc(r.name)}</b><span class="na-tag amber">${esc(W.atTag)}</span><span class="na-tag blue">${esc(W.planTag)}</span></div>
        <small>${esc(r.line)}</small>
        <small>${esc(W.rowSub)}</small>
      </div>
    </div>`).join('');
  return `
  <div class="tl-mod nf">
    <p class="nf-proto">${esc(W.proto)}</p>
    <div class="na-toolbar"><p class="tl-lead">${esc(W.lead)}</p></div>
    <div class="na-note ok nf-done" role="status">
      <div class="nf-done-t"><span class="nf-tick">✓</span><div><b>${esc(W.sent)}</b><small>${esc(W.sentSub)}</small></div></div>
      <div class="nf-acts"><button type="button" class="btn btn-sm btn-dark">${esc(W.goOut)}</button><button type="button" class="btn btn-sm">${ICON_FILE}<span>${esc(W.dl)}</span></button></div>
    </div>
    <div class="nf-press">
      <div class="nf-press-t"><span aria-hidden="true">👕</span><div><b>${esc(W.pressTitle)}</b> <span class="nf-new">${esc(W.isNew)}</span><p>${esc(W.pressText)}</p></div></div>
      <div class="nf-steps"><span class="nf-step on">${esc(W.pressStep1)}</span><span class="nf-arrow"><i class="nf-ah">${W.T('←', '→')}</i><i class="nf-av">↓</i></span><span class="nf-step">${esc(W.pressStep2)}</span></div>
      <div class="nf-acts"><button type="button" class="btn btn-sm">${esc(W.pressBtn)}</button></div>
    </div>
    <section class="tl-sec">
      <h2 class="na-h2"><span>${esc(W.onF12)}</span><small class="tl-count">${esc(W.onF12Sub)}</small></h2>
      <div class="na-list">${list}</div>
    </section>
    <section class="tl-sec">
      <h2 class="na-h2"><span>${esc(W.waiting)}</span></h2>
      <div class="na-empty"><b>${esc(W.emptyB)}</b><span>${esc(W.emptyS)}</span></div>
    </section>
    <details class="tl-fold" open><summary>${esc(W.how)}</summary><p>${esc(W.howText)}</p></details>
  </div>`;
}

const CSS = `
.nf .nf-proto{margin:0;padding:6px 12px;border-radius:8px;background:#fff7e0;color:#8a5a00;font-size:13px;font-weight:600}
.nf .nf-new{display:inline-block;padding:1px 8px;border-radius:999px;background:#7c3aed;color:#fff;font-size:11.5px;font-weight:700;vertical-align:2px;white-space:nowrap}
.nf .nf-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,400px);gap:20px;align-items:start}
.nf .nf-out{margin:0;color:var(--ink-2);font-size:14px}
.nf .nf-send{margin:0;padding:16px;background:#fff;display:grid;gap:12px}
.nf .nf-send .na-h2{margin:0}
.nf .nf-send .field{margin:0}
.nf .nf-send .field > label{display:block;font-weight:700;font-size:14.5px;margin-bottom:4px}
.nf .nf-help{display:block;margin:0 0 6px;font-size:13px;color:var(--ink-2)}
.nf .nf-sc{grid-template-columns:minmax(0,1fr);margin:0 0 6px}
.nf .nf-sc .sc-g{grid-template-columns:repeat(3,minmax(0,1fr))}
.nf .nf-sc .sc{min-height:44px}
.nf .nf-film{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:#f4f5f8;border:1px solid var(--line)}
.nf .nf-film small{display:block;color:var(--ink-2);font-size:13px}
.nf .nf-ico svg{width:26px;height:26px;color:#c2410c}
.nf .nf-peek,.nf .nf-acts .btn{min-height:44px}
.nf .chip-radio{min-height:44px;padding-inline:14px;font-weight:600;font-size:14px}
.nf .nf-date,.nf .nf-text{min-height:44px;display:flex;align-items:center;padding:8px 12px;border:1px solid #cfd4dd;border-radius:10px;background:#fff;font-size:14.5px}
.nf .nf-date{margin-bottom:4px}
.nf .nf-mark{background:#eef3ff;border-color:#c9d6ff;color:#1f3a8a;font-weight:600}
.nf .nf-go{width:100%;min-height:50px;justify-content:center;font-size:16px}
.nf .nf-go svg{width:20px;height:20px}
.nf .nf-done{display:grid;gap:10px;padding:14px 16px}
.nf .nf-done-t{display:flex;gap:12px;align-items:flex-start}
.nf .nf-done-t b{display:block;font-size:17px;color:#0f5c2e}
.nf .nf-done-t small{display:block;font-size:13.5px;color:#2e6b45;margin-top:2px}
.nf .nf-tick{flex:none;width:32px;height:32px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;font-weight:800}
.nf .nf-acts{display:flex;flex-wrap:wrap;gap:8px}
.nf .nf-acts .btn svg{width:16px;height:16px}
.nf .nf-press{display:grid;gap:10px;padding:14px 16px;border-radius:14px;background:#f2f5ff;border:1px solid #c9d6ff}
.nf .nf-press-t{display:flex;gap:10px;align-items:flex-start;font-size:14.5px}
.nf .nf-press-t > span{font-size:22px;line-height:1}
.nf .nf-press-t b{color:#1f3a8a;font-size:15.5px}
.nf .nf-press-t p{margin:4px 0 0;color:#2b3140;line-height:1.6}
.nf .nf-steps{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.nf .nf-step{padding:6px 12px;border-radius:999px;background:#fff;border:1px dashed #9aa8d6;font-weight:700;font-size:13.5px;color:#4a5160}
.nf .nf-step.on{background:#fff1c2;border:1px solid #f1d28a;color:#6b4a00}
.nf .nf-arrow{font-weight:800;color:#1f3a8a}
.nf .nf-arrow i{font-style:normal}
.nf .nf-av{display:none}
.nf .tl-linkish{min-height:44px}
.nf .nf-sent-row{grid-template-columns:auto minmax(0,1fr)}
.nf .tl-fold p{line-height:1.7}
@media (max-width:999px){
  .nf .nf-wrap{grid-template-columns:minmax(0,1fr)}
  .nf .nf-film{grid-template-columns:auto minmax(0,1fr)}
  .nf .nf-film .nf-peek{grid-column:1/-1}
  .nf .nf-acts .btn{flex:1 1 100%}
  .nf .nf-sc .sc-g{grid-template-columns:repeat(2,minmax(0,1fr))}
  .nf .nf-steps{flex-direction:column;align-items:flex-start;gap:4px}
  .nf .nf-ah{display:none}
  .nf .nf-av{display:inline;padding-inline-start:14px}
}`;

(async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  try {
    await seed(srv);
    for (const lang of ['ar', 'en']) {
      for (const width of [1366, 360]) {
        const phone = width < 1000;
        const ctx = await browser.newContext({ viewport: { width, height: phone ? 780 : 900 }, deviceScaleFactor: phone ? 2 : 1.25, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        page.on('pageerror', (e) => console.error('pageerror', String(e)));
        await page.goto(`${srv.base}/admin`);
        await page.fill('#password', 'secret');
        await page.click('#login button[type=submit]');
        await page.waitForSelector('#tab-today:not([hidden]) .na-hello h1');
        await goTab(page, 'film');
        await page.waitForSelector('#film-list .film-row');
        // (The sign-in notices of a test shop, not part of the screen.)
        await page.evaluate(() => {
          for (const id of ['emergency-bar', 'weak-pw', 'na-bottom']) { const x = document.getElementById(id); if (x) x.hidden = true; }
          for (const x of document.querySelectorAll('.weak-pw, [data-weak-pw], .na-emergency, #na-emergency')) x.hidden = true;
        });
        await page.waitForTimeout(600);
        const shot = async (name) => {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.mouse.move(phone ? 1 : 700, 1);
          await page.waitForTimeout(250);
          const fit = await page.evaluate(() => {
            const doc = document.documentElement;
            const small = [...document.querySelectorAll('#tab-film button, #tab-film .btn, #tab-film .chip-radio, #tab-film .sc, #tab-film summary')].filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return { what: (e.className || e.tagName).toString().slice(0, 30), txt: e.textContent.trim().slice(0, 20), h: Math.round(b.height), w: Math.round(b.width) }; }).filter((b) => b.h < 44);
            return { wide: doc.scrollWidth - doc.clientWidth, small };
          });
          if (fit.wide > 1) console.error(`!! ${name}: ${fit.wide}px sideways`);
          if (fit.small.length && name !== 'ni-4-before-film-ar-1366') console.error(`!! ${name}: under 44px`, JSON.stringify(fit.small));
          const file = path.join(OUT, `${name}.png`);
          await page.screenshot({ path: file, fullPage: true });
          console.log(file);
        };
        if (lang === 'ar' && width === 1366) {
          await page.evaluate(() => { document.getElementById('film-how').open = true; });
          await shot('ni-4-before-film-ar-1366');
        }
        const rows = await page.$$eval('#film-list .film-row', (els) => els.map((el) => ({ img: el.querySelector('img').getAttribute('src'), name: el.querySelector('.tl-l1 b').textContent, line: el.querySelector('small').textContent })));
        const W = words(lang);
        for (const [name, html] of [[`ni-4a-film-${lang}-${width}`, screenA(W, rows)], [`ni-4b-film-sent-${lang}-${width}`, screenB(W, rows)]]) {
          await page.evaluate(({ html, css }) => {
            let st = document.getElementById('nf-css');
            if (!st) { st = document.createElement('style'); st.id = 'nf-css'; document.head.appendChild(st); }
            st.textContent = css;
            document.getElementById('tab-film').innerHTML = html;
          }, { html, css: CSS });
          await page.waitForFunction(() => [...document.querySelectorAll('#tab-film img')].every((i) => i.complete));
          await shot(name);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
