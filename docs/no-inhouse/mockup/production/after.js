'use strict';
// What changes in each picture (docs/no-inhouse/plan.md §3.1, points 1–5): the real page is drawn from real orders
// (seed.js), then only the parts that change are rewritten here, in the page, with the dashboard's own classes.
//  production: «الإنتاج» in three groups (not sent yet / at printers & workshops / back, to check), no «ابدأ» / «خلص».
//  cardUnsent: the job card of a job not sent yet: «إرسال للمطبعة/الورشة» first, «خطة شغل» next to it.
//  cardBack:   the job card of a job back from a printer: «سليمة ✓» / «فيه مشكلة: يتعاد», the problem's choice open
//              with «على حساب المطبعة/الورشة» ticked (Management's answer N-3).
//  today:      «اليوم»: the same three counts (5 · 8 · 2) in «الأرقام», «محتاج منك دلوقتي» and «نظرة سريعة».
const { NAMES } = require('./seed');

// Styles for what is new only (the rest is the dashboard's own CSS).
const CSS = `
.ni-proto{margin:0 0 12px;padding:6px 12px;border-radius:8px;background:#fff7e0;color:#8a5a00;font-size:13px;font-weight:600}
.ni-new{display:inline-block;margin-inline-start:8px;padding:1px 8px;border-radius:6px;background:#e0522d;color:#fff;font-size:12px;font-weight:700;vertical-align:middle;line-height:1.6}
.ni-group-h{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}
.ni-group-h .ni-count{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:#171a21;color:#fff;font-size:15px}
.ni-sub{margin:-4px 0 10px;font-size:14px;color:var(--muted,#5b6170)}
.ni-place{background:#efeafd;color:#4b2fa6;font-weight:700}
.ni-plain{background:#e7f3ec;color:#1d6b3c;font-weight:700}
.ni-back{background:#fff3d6;color:#8a5a00;font-weight:700}
.queue-actions .btn,.na-actions .btn{min-height:44px}
body.na #tab-queue [data-ni-group]>.queue-list{display:block;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;margin:0 0 22px}
body.na #tab-queue [data-ni-group]>.queue-list>.queue-express{display:block;margin:0;padding:10px 16px;background:#fff8e6;color:#6b4a00;font-size:14px;font-weight:600;border-bottom:1px solid #f1d28a;line-height:1.6}
body.na #tab-queue [data-ni-group]>.queue-list>.queue-express+.queue-row{border-top:0}
.ni-redo{border:2px solid #e0522d !important}
.ni-redo h3{margin:0 0 10px;display:flex;align-items:center;gap:6px}
.ni-redo label.ni-l{display:block;font-weight:700;font-size:14px;margin:0 0 6px}
.ni-redo textarea{width:100%;box-sizing:border-box;min-height:64px;padding:10px 12px;border:1px solid var(--line,#d9dce3);border-radius:10px;font:inherit;font-size:15px;resize:vertical;background:#fff;color:inherit}
.ni-redo fieldset{border:0;margin:12px 0 0;padding:0}
.ni-redo legend{font-weight:700;font-size:14px;margin:0 0 6px;padding:0}
.ni-opt{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line,#d9dce3);border-radius:12px;margin:0 0 8px;background:#fff;cursor:pointer;min-height:44px;box-sizing:border-box}
.ni-opt.on{border-color:#171a21;box-shadow:0 0 0 1px #171a21}
.ni-opt input{margin:3px 0 0;width:20px;height:20px;flex:none;accent-color:#171a21}
.ni-opt b{display:block;font-size:15px}
.ni-opt small{display:block;color:var(--muted,#5b6170);font-size:13.5px;line-height:1.5;margin-top:2px}
.ni-redo .ni-note{margin:4px 0 12px;font-size:13.5px;color:var(--muted,#5b6170)}
.ni-redo .ni-acts{display:flex;gap:8px;flex-wrap:wrap}
.ni-redo .ni-acts .btn{min-height:44px}
.ni-pressed{background:#171a21 !important;color:#fff !important;border-color:#171a21 !important}
`;

const prep = (page) => page.evaluate((css) => {
  // (The screen draws itself again every 15 seconds while the tab shows: told it is hidden, so the picture stays.)
  try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); } catch (e) { /* ignore */ }
  let st = document.getElementById('ni-css');
  if (!st) { st = document.createElement('style'); st.id = 'ni-css'; document.head.appendChild(st); }
  st.textContent = css;
}, CSS);

async function production(page, lang, ids, phone) {
  await prep(page);
  await page.evaluate(({ lang, ids, phone, N }) => {
    const ar = lang === 'ar';
    const T = (a, e) => (ar ? a : e);
    const num = (n) => window.POD.num(n);
    const tab = document.getElementById('tab-queue');
    const row = (id) => tab.querySelector(`[data-job-row="${id}"]`);
    const newTag = () => `<span class="ni-new">${T('جديد', 'New')}</span>`;
    // (Drawn again: the earlier groups go; the screen's own rows are back in its lists.)
    for (const g of tab.querySelectorAll('[data-ni-group]')) g.remove();
    if (!tab.querySelector('.ni-proto')) tab.insertAdjacentHTML('afterbegin', `<p class="ni-proto">${T('صورة مقترحة للموافقة · الطلبات والأسماء أمثلة', 'A proposed picture for approval · the orders and names are examples')}</p>`);

    const unsent = [ids.mug, ids.tee, ids.plain];
    const out = [ids.late, ids.awayTee, ids.awayMug];
    const back = [ids.back];
    const houseOf = { [ids.late]: N.nour, [ids.awayTee]: N.amal, [ids.awayMug]: N.nour, [ids.back]: N.nour };

    // ---- The buttons on top: three counts in place of «بيتعمل دلوقتي» / «مستني التنفيذ» ----
    const stats = document.getElementById('stats');
    const chip = (k, n, label) => `<button type="button" class="card stat stat-act stat-${k} has" data-ni-filter="${k}"><b>${num(n)}</b><span>${label}</span></button>`;
    const printing = stats.querySelector('[data-q-filter="printing"]');
    const print = stats.querySelector('[data-q-filter="print"]');
    const at = print || printing;
    at.insertAdjacentHTML('beforebegin', chip('print', unsent.length, T('مستني يتبعت', 'Waiting to be sent')) + chip('printing', out.length, T('عند المطابع والورش', 'At printers & workshops')) + chip('back', back.length, T('رجعت ومستنية الفحص', 'Back, to check')));
    if (print) print.remove();
    if (printing) printing.remove();

    // ---- Each row: one main action ----
    for (const id of [ids.mug, ids.tee]) {
      const r = row(id);
      const start = r.querySelector('.queue-actions [data-status]');
      if (start) start.remove();
      const send = r.querySelector('[data-send-toggle]');
      if (send) { send.classList.add('btn-primary'); send.classList.remove('btn-sm'); send.classList.add('btn-sm'); }
      const p = r.querySelector('.pill.queued, .pill.printing');
      if (p) { p.className = 'pill queued'; p.textContent = T('لسه ما اتبعتتش', 'Not sent yet'); }
    }
    {
      const r = row(ids.plain);
      for (const b of r.querySelectorAll('.queue-actions [data-status], .queue-actions [data-send-toggle]')) b.remove();
      r.querySelector('.queue-actions').insertAdjacentHTML('beforeend', `<button class="btn btn-sm btn-primary" type="button">${T('جاهز للتغليف ✓', 'Ready to pack ✓')}</button>`);
      const p = r.querySelector('.pill.queued');
      if (p) p.remove();
      const strong = r.querySelector('strong');
      const line = `<div class="house-line"><span class="pill ni-plain">${T('سادة: من غير طباعة', 'Plain: no printing')}</span> <span class="muted small">${T('مش بيتبعت لحد: جهّزه للتغليف على طول.', 'Not sent anywhere: it goes straight to packing.')}</span></div>`;
      (r.querySelector('.house-line') || strong.parentElement.querySelector('.muted.small')).insertAdjacentHTML('beforebegin', line);
    }
    for (const id of out) {
      const r = row(id);
      const hl = r.querySelector('.house-line');
      const keep = [...hl.querySelectorAll('.pill.late-pill, .pill.house-due, .pill.house-step, .pill.house-days')];
      const due = keep.filter((x) => x.matches('.late-pill, .house-due'));
      const step = keep.filter((x) => x.matches('.house-step'));
      const days = keep.filter((x) => x.matches('.house-days'));
      hl.innerHTML = `<span class="pill ni-place">🏭 <bdi>${houseOf[id]}</bdi></span> ${[...due, ...step, ...days].map((x) => x.outerHTML).join(' ')}`;
      // (The row's own «عند المطابع والورش» link moves to the group's line.)
      for (const a of r.querySelectorAll('[data-go-tab="housejobs"]')) if (!a.closest('.house-line')) a.remove();
    }
    {
      const r = row(ids.back);
      const hl = r.querySelector('.house-line');
      hl.innerHTML = `<span class="pill ni-back">${T(`رجعت من <bdi>${houseOf[ids.back]}</bdi>: افحصها`, `Back from <bdi>${houseOf[ids.back]}</bdi>: check it`)}</span>`;
    }

    // ---- Three groups in place of «بيتعمل دلوقتي» / «مستني التنفيذ» ----
    const h1 = tab.querySelector('h2[data-i18n="admin.onPress"]');
    const h2 = tab.querySelector('h2[data-i18n="admin.upNext"]');
    const cur = document.getElementById('current');
    const up = document.getElementById('up-next');
    const express = up.querySelector('.queue-express');
    const group = (k, title, n, sub, list) => {
      const box = document.createElement('div');
      box.dataset.niGroup = k;
      box.innerHTML = `<h2 class="q-h ni-group-h">${title} <span class="ni-count">${num(n)}</span>${newTag()}</h2><p class="ni-sub">${sub}</p><div class="queue-list"></div>`;
      const ql = box.querySelector('.queue-list');
      if (k === 'unsent' && express) ql.appendChild(express);
      for (const id of list) ql.appendChild(row(id));
      return box;
    };
    const g1 = group('unsent', T('مستني يتبعت', 'Waiting to be sent'), unsent.length, T('لسه ما اتبعتش لأي مطبعة أو ورشة. ابعت كل شغلانة، والسريع الأول. المنتج السادة مش بيتبعت: بيروح للتغليف على طول.', 'Not sent to any printer or workshop yet. Send each job, express first. A plain item is not sent: it goes straight to packing.'), unsent);
    const g2 = group('out', T('عند المطابع والورش', 'At printers & workshops'), out.length, T('اتبعتت ومستنيينها ترجع: على كل شغلانة اسم المكان واليوم اللي اتفقنا عليه. لما توصلك دوس «استلمناها».', 'Sent, and on the way back to us: each job shows the place and the day agreed with it. When it reaches you, press "It came back".') + ` <button type="button" class="tl-linkish" data-go-tab="housejobs">${T('تفاصيل كل مكان ←', 'Each place in detail →')}</button>`, out);
    const g3 = group('back', T('رجعت ومستنية الفحص', 'Back, to check'), back.length, T('افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد على حساب المطبعة/الورشة.', 'Check each piece: a good one goes to packing; one with a problem is made again at the printer\'s or workshop\'s cost.'), back);
    h1.before(g1, g2, g3);
    for (const el of [h1, h2, cur, up]) { el.hidden = true; el.removeAttribute('data-q-part'); }
    window.scrollTo(0, 0);
    if (phone) { const b = document.getElementById('na-bottom'); if (b) b.hidden = true; }
  }, { lang, ids, phone, N: NAMES[lang] });
}

/** The proposal's note on top of an open job card. */
const cardNote = (page, lang) => page.evaluate((lang) => {
  const body = document.querySelector('.na-panel-body');
  if (body && !body.querySelector('.ni-proto')) body.insertAdjacentHTML('afterbegin', `<p class="ni-proto" style="margin:0">${lang === 'ar' ? 'صورة مقترحة للموافقة · الأسماء أمثلة' : 'A proposed picture for approval · the names are examples'}</p>`);
}, lang);

async function cardUnsent(page, lang) {
  await prep(page);
  await cardNote(page, lang);
  await page.evaluate((lang) => {
    const T = (a, e) => (lang === 'ar' ? a : e);
    const head = document.querySelector('.na-job-head');
    const p = head.querySelector('.pill.queued, .pill.printing');
    if (p) { p.className = 'pill queued'; p.textContent = T('لسه ما اتبعتتش', 'Not sent yet'); }
    const acts = document.querySelector('.na-actions');
    acts.innerHTML = `<button class="btn btn-primary" type="button">📤 ${T('إرسال للمطبعة/الورشة', 'Send to printer or workshop')}</button><button class="btn" type="button">✂ ${T('خطة شغل', 'Work plan')}</button>`;
  }, lang);
}

async function cardBack(page, lang, ids, phone) {
  await prep(page);
  await cardNote(page, lang);
  await page.evaluate(({ lang, N, phone }) => {
    const T = (a, e) => (lang === 'ar' ? a : e);
    const head = document.querySelector('.na-job-head');
    const hl = head.querySelector('.house-line');
    if (hl) hl.innerHTML = `<span class="pill ni-back">${T(`رجعت من <bdi>${N.nour}</bdi>: افحصها`, `Back from <bdi>${N.nour}</bdi>: check it`)}</span>`;
    const body = document.querySelector('.na-panel-body');
    body.querySelector('.ni-proto').insertAdjacentHTML('afterend', `<section class="na-card ni-redo" data-ni>
      <h3>${T('فيه مشكلة: يتعاد', 'Problem: redo it')}<span class="ni-new">${T('جديد', 'New')}</span></h3>
      <label class="ni-l">${T(`إيه المشكلة فيها؟ (بتتسجّل مع الشغلانة)`, 'What was wrong? (kept with the job)')}</label>
      <textarea rows="2">${T('الطباعة باهتة ومايلة ناحية اليد', 'The print is faded and tilted toward the handle')}</textarea>
      <fieldset><legend>${T('على حساب مين؟', 'Who pays for it?')}</legend>
        <label class="ni-opt on"><input type="radio" name="ni-who" checked><span><b>${T(`على حساب المطبعة/الورشة (<bdi>${N.nour}</bdi>)`, `The printer or workshop (<bdi>${N.nour}</bdi>)`)}</b><small>${T('بتتعاد ببلاش، والمج السادة اللي باظ بيتخصم من حسابها.', 'They make it again free, and our spoiled blank mug is charged to their account.')}</small></span></label>
        <label class="ni-opt"><input type="radio" name="ni-who"><span><b>${T('علينا إحنا', 'Us')}</b><small>${T('لو الغلط مش منهم. الإدارة بس تقدر تختار ده.', 'When it was not their mistake. Only Management can choose this.')}</small></span></label>
      </fieldset>
      <p class="ni-note">${T('الشغلانة بترجع لـ«مستني يتبعت» وتتبعت تاني.', 'The job goes back to "Waiting to be sent" and is sent again.')}</p>
      <div class="ni-acts"><button class="btn btn-primary" type="button">${T('سجّل وابعتها تتعاد', 'Save: send it to be redone')}</button><button class="btn" type="button">${T('رجوع', 'Cancel')}</button></div>
    </section>`);
    const acts = document.querySelector('.na-actions');
    const redo = acts && acts.querySelector('[data-redo]');
    if (redo) redo.classList.add('ni-pressed');
    body.scrollTop = 0;
    void phone;
  }, { lang, N: NAMES[lang], phone });
}

async function today(page, lang, phone) {
  await prep(page);
  await page.evaluate(({ lang, phone }) => {
    const T = (a, e) => (lang === 'ar' ? a : e);
    const num = (n) => window.POD.num(n);
    const root = document.getElementById('tab-today');
    const newTag = `<span class="ni-new">${T('جديد', 'New')}</span>`;
    const hello = root.querySelector('.na-hello');
    if (hello && !root.querySelector('.ni-proto')) hello.insertAdjacentHTML('beforebegin', `<p class="ni-proto">${T('صورة مقترحة للموافقة · الأرقام أمثلة', 'A proposed picture for approval · the numbers are examples')}</p>`);
    const C = { unsent: 5, out: 8, back: 2 };
    const L = { unsent: T('مستني يتبعت', 'waiting to be sent'), out: T('عند المطابع والورش', 'at printers & workshops'), back: T('رجعت ومستنية الفحص', 'back, to check') };
    // «الأرقام»: the three counts after the open orders; on a phone, its folded line says the same three.
    const cell = (k, v) => { const c = root.querySelector(`[data-tn="${k}"]`); if (c) c.innerHTML = `<b>${num(v[0])}</b><span>${v[1]}</span>`; };
    cell('openJobs', [C.unsent, L.unsent]);
    cell('openPieces', [C.out, L.out]);
    cell('atHouses', [C.back, L.back]);
    const fold = root.querySelector('.tn-fold-n');
    if (fold) {
      const sep = fold.querySelector('.tn-fold-sep');
      const s = sep ? sep.textContent : ' · ';
      const items = [[C.unsent, L.unsent], [C.out, L.out], [C.back, L.back]];
      fold.innerHTML = items.map(([v, l], i) => `<span class="tn-fold-i"><b>${num(v)}</b> ${l}${i < items.length - 1 ? `<span class="tn-fold-sep">${s}</span>` : ''}</span>`).join(' ');
    }
    const tnh = root.querySelector('.tn-h span');
    if (tnh && !tnh.querySelector('.ni-new')) tnh.insertAdjacentHTML('beforeend', newTag);
    // «محتاج منك دلوقتي»: «مستني يتبعت» in place of «شغلانات مستنية التنفيذ», and «رجعت ومستنية الفحص» beside it.
    const toMake = root.querySelector('[data-need="toMake"]');
    if (toMake) {
      toMake.outerHTML = `<button type="button" class="na-need" data-need="unsent"><span class="n">${num(C.unsent)}</span><b>${T('مستني يتبعت', 'Waiting to be sent')}${newTag}</b><small>${T('ابعتها لمطبعة أو ورشة، السريع الأول', 'Send them to a printer or workshop, express first')}</small></button>`
        + `<button type="button" class="na-need warn" data-need="houseBack"><span class="n">${num(C.back)}</span><b>${T('رجعت ومستنية الفحص', 'Back, to check')}${newTag}</b><small>${T('افحصها قبل ما تتحسب خلصت', 'Check them before they count as finished')}</small></button>`;
    }
    // «نظرة سريعة»: «عند المطابع والورش» in place of «بيتعمل دلوقتي».
    const pr = root.querySelector('[data-num="printing"]');
    if (pr) pr.innerHTML = `<b>${num(C.out)}</b><span>${T('عند المطابع والورش', 'At printers & workshops')}${newTag}</span>`;
    window.scrollTo(0, 0);
    if (phone) { const b = document.getElementById('na-bottom'); if (b) b.hidden = true; }
  }, { lang, phone });
}

module.exports = { production, cardUnsent, cardBack, today, CSS };
