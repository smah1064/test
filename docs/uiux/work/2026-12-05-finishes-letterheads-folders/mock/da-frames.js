/*
 * Dashboard Lot A (da-), #340: what the lot's frames draw over TODAY'S REAL job card (the side panel `.na-panel`, #78), in the
 * page (window.DA). Mock only. da-shoot.js opens the real panel on the local copy (da-lib.js), loads the shared files and this
 * one, and calls:
 *   DA.job(orderNo, key, o)     the job card's four additions (4.1): the head pills, the spec's rows, «ملفات التشطيب», the plan line
 *   DA.send(orderNo, key, o)    the send panel's changes (4.2): «لمين؟», the two file groups, the count line, the days hint
 *   DA.check(orderNo, key, o)   the check card, first in the panel's body (10.1)
 *   DA.zoom(passId)             a mask opened large in today's own viewer (.na-zoom), its file's name under it
 * Every new part is D_SHARED's (ol.pass-lines, .pass-thumb, .na-sku.is-file) or one of today's (.na-list / .na-row, .na-note,
 * .pill.proc-tag, .print-files-block, p.q-pick-fh, p.notice.warn.small, small.send-custday, section.na-card): nothing is
 * invented here. Every word is D_SHARED.t()'s (the spec's tables, the customer's side's words, today's own).
 * What this file adds or changes on the page carries [data-d] (da-lib.js checks those parts).
 */
(function () {
  'use strict';
  const S = window.D_SHARED, D = window.FINISH_DATA;
  const esc = S.esc;
  const panel = () => document.querySelector('#na-panel');
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const d = (node, what) => { node.setAttribute('data-d', what); return node; };
  const iso = (s) => '⁨' + s + '⁩';
  const makerName = (id) => S.pair(D.makers[id].name);
  /** A step's or a pass's words in the order of work. */
  const stepName = (w) => (w.step === 'print' ? S.t('job.order.print') : w.step === 'cut' ? S.t('job.order.cut') : w.step === 'cutfold' ? S.t('job.order.cutFold') : S.pair(w.name));
  const orderLines = (it) => it.work.map((w) => (w.pass ? { n: w.n, pass: w.pass } : { n: w.n, name: stepName(w) }));
  /** The words a maker's tick has for a pass's finish (fin.hp.m.<kind>: per finish, not per foil colour). */
  const kindWord = (k) => { const w = S.t('fin.hp.m.' + k); return S.ar() || /^\d/.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1); };   // (in a sentence: “(hot foil)”, as the spec writes it)

  // ------------------------------------------------------------------------------------------------ the job card (4.1)
  /**
   * o: { states: { passId: 'making' | 'failed' } (a row's state in its buttons' place; the others are ready),
   *      focus: passId (that row's small picture with the focus ring, for a still picture) }
   */
  function job(orderNo, key, o) {
    o = o || {};
    const it = S.item(orderNo, key), p = panel();
    // 1. the head pills: “5 finishes” beside today's «طباعة»; on a black folder “Black card · no printing” takes its place
    const proc = p.querySelector('.na-job-h .pill.proc-tag');
    const tmp = document.createElement('span');
    tmp.innerHTML = S.pills(orderNo, key);
    let at = proc;
    [...tmp.children].forEach((x) => { at.after(' ', d(x, 'pill')); at = x; });
    if (it.black) proc.remove();
    // 2. the specification: today's rows, and the new ones
    const dl = p.querySelector('.na-job-spec dl.spec');
    const dts = [...dl.querySelectorAll('dt')];
    const row = (label, html, what) => [d(el('<dt>' + esc(label) + '</dt>'), what), d(el('<dd>' + html + '</dd>'), what)];
    const method = dts.find((x) => x.textContent.trim() === S.t('admin.method'));
    if (method) {
      const dd = method.nextElementSibling;
      if (it.black) { method.textContent = S.t('job.method.fin'); d(method, 'method'); dd.textContent = S.t('process.finishOnly'); d(dd, 'method'); }
      else dd.append(' ', d(el('<span>' + esc(S.t('process.withFinish')) + '</span>'), 'method'));
    }
    if (it.black) {
      // a piece with no ink: its size row keeps the values (size, pixels, DPI) and says what the size is (16.1 point 3)
      const sizeDt = dts.find((x) => /px|dpi/i.test((x.nextElementSibling || {}).textContent || '') && x !== method);
      if (sizeDt) { sizeDt.textContent = S.t('job.size.noInk'); d(sizeDt, 'size'); }
      const cdd = dts[0].nextElementSibling;
      cdd.append(d(el('<div class="muted small">' + esc(S.t('paper.blackcard.help')) + '</div>'), 'paper'));
      cdd.after(...row(S.t('job.blank'), esc(S.t('job.blank.name')) + '<div class="muted small">' + esc(S.t('job.blank.ours')) + '</div>', 'blank'));
    }
    dl.append(...row(S.t('job.order'), S.passLines(orderLines(it), { label: S.t('job.order') }), 'order'));
    // 3. the files card: «ملفات التشطيب: {side}» under today's print block, one row a pass
    const files = p.querySelector('.na-job-files');
    const blocks = [...files.querySelectorAll('.print-files-block')];
    const head = (b) => b.querySelector('div.small');
    const printBlock = blocks.find((b) => b.querySelector('[data-download*="format=pdf-marks"]'));
    const foldBlock = blocks.find((b) => b.querySelector('[data-download*="format=fold-pdf"]'));
    const side = head(printBlock).textContent.split(':').slice(1).join(':').trim();
    const fin = d(el('<div class="print-files-block da-fin-files"><div class="small muted" style="font-weight:700;margin-bottom:6px">' + esc(S.t('job.finFiles', { side })) + '</div>' +
      '<p class="muted small da-help">' + esc(S.t('job.finFiles.help')) + '</p><div class="na-list"></div></div>'), 'finfiles');
    const list = fin.querySelector('.na-list');
    it.work.filter((w) => w.pass).forEach((w) => {
      const st = (o.states || {})[w.pass] || 'ready';
      const r = el('<div class="na-row" data-pass="' + esc(w.pass) + '"><div class="da-fin-text"><b>' + esc(S.num(w.n)) + '. ' + S.named(w.pass) + '</b><small>' + S.fileHtml(w.file) + '</small><small>' + esc(S.coverText(w)) + '</small></div><div class="na-acts print-files"></div></div>');
      const th = S.thumb(orderNo, key, w.pass, { state: st === 'ready' ? '' : 'empty', focus: o.focus === w.pass });
      if (st === 'ready') {
        // today's own viewer opens it (#80): the whole page, black on white, the pass's name in the bar
        th.setAttribute('data-zoom-open', JSON.stringify([S.maskPage(orderNo, key, w.pass, 720).toDataURL('image/png')]));
        th.setAttribute('data-zoom-title', S.passName(w.pass));
        th.setAttribute('data-zoom-file', w.file);
      } else th.disabled = true;
      r.prepend(th);
      r.querySelector('.na-acts').innerHTML = st === 'making' ? '<span class="da-fstate" role="status"><span class="spinner spinner-sm" aria-hidden="true"></span>' + esc(S.t('job.finFile.making')) + '</span>'
        : st === 'failed' ? '<span class="da-fstate is-bad" role="alert">' + esc(S.t('job.finFile.failed')) + '</span><button type="button" class="btn btn-sm">' + esc(S.t('job.finFile.retry')) + '</button>'
          : '<button type="button" class="btn btn-sm btn-primary">⬇ ' + esc(S.t('fmt.mask-pdf')) + '</button><button type="button" class="btn btn-sm">⬇ ' + esc(S.t('fmt.mask-png')) + '</button>';
      list.append(r);
    });
    if (it.black) {
      // no print file: the note in the print block's place; today's «القطعة كلها مفرودة» block stays where it is, retitled
      const note = d(el('<p class="na-note da-noprint">' + esc(S.t('job.noPrint')) + '</p>'), 'noprint');
      printBlock.replaceWith(note);
      note.after(fin);
      if (foldBlock) { head(foldBlock).textContent = S.t('job.foldGuide'); d(head(foldBlock), 'guide'); }
    } else printBlock.after(fin);
    // 4. the plan card's default line (5.5): the item goes as a whole, the printing and all the finishes
    const whole = p.querySelector('.plan-card > p.muted.small');
    if (whole && !p.querySelector('.plan-card .plan-grid')) { whole.textContent = S.t(it.black ? 'plan.wholeFinBlack' : 'plan.wholeFin'); d(whole, 'plan'); }
    return it;
  }

  // ------------------------------------------------------------------------------------------------ the send panel (4.2)
  /**
   * o: { root (the .send-panel to change: the first one if left out),
   *      amounts: { print, fin, missing: [passId] } (Management only: the split line and the missing-price line under the picked card),
   *      others: [{ maker, kinds: [finish kind | 'paper'] }] (the makers that make the product but not all of its work),
   *      none: true (nobody does all of it: the panel's own warning and «ضيف مرحلة»; no card),
   *      days: n (the picked maker's list adds n working days),
   *      error: passId (after «إرسال» failed: the file for that pass could not be made),
   *      step: { going: [passId], done: n } (a plan step's send: only `going` are sent, the others are "Done in step n") }
   */
  function send(orderNo, key, o) {
    o = o || {};
    const it = S.item(orderNo, key), p = panel();
    const sp = o.root || p.querySelector('.send-panel');
    // «لمين؟»
    const who = sp.querySelector('.send-who');
    const otherLines = (o.others || []).map((x) => d(el('<p class="muted small" data-send-others>' + esc(S.t('pr.s.othersAll', { list: iso(makerName(x.maker)) + ' (' + x.kinds.map(kindWord).join(S.ar() ? '، ' : ', ') + ')' })) + '</p>'), 'others'));
    if (o.none) {
      [...who.children].forEach((x) => { if (x.tagName !== 'LABEL') x.remove(); });
      who.append(d(el('<p class="notice warn small" style="margin:0 0 8px" data-send-none role="status">' + esc(S.t('pr.s.noneAll')) + '</p>'), 'none'),
        d(el('<div class="row da-none-act"><button type="button" class="btn btn-sm" data-plan-mode="step">＋ ' + esc(S.t('plan.addStep')) + '</button></div>'), 'none'), ...otherLines);
    } else {
      const help = who.querySelector('p.muted.small');
      help.textContent = S.t('pr.s.whoAll'); d(help, 'who');
      who.querySelector('.sc-list').after(...otherLines);
      const picked = who.querySelector('.sc:has(input:checked) .sc-b');
      if (picked && o.amounts) {
        const a = o.amounts;
        picked.append(d(el('<p class="da-sc-line">' + esc(S.t('pr.s.priceSplit', { print: S.money(a.print), fin: S.money(a.fin) })) + '</p>'), 'split'));
        if (a.missing && a.missing.length) picked.append(d(el('<p class="da-sc-line is-warn">' + esc(S.t('pr.s.noPricePass', { list: S.list(a.missing.map(S.passName)) })) + '</p>'), 'noprice'));
      }
    }
    // «الملفات المرسلة»: the print ticks (today's), then the finish files with no tick, then the count
    const ff = [...sp.querySelectorAll('.field')].find((f) => f.querySelector('.send-files'));
    const ticks = ff.querySelector('.send-files');
    const going = o.step ? o.step.going : it.passes;
    const lines = it.work.filter((w) => w.pass).map((w) => (going.includes(w.pass) ? { n: w.n, pass: w.pass, end: S.tailHtml(w.tail) } : { n: w.n, pass: w.pass, muted: true, end: esc(S.t('send.doneStep', { n: S.num(o.step.done) })) }));
    let printN = 0;
    let refChip = null;
    if (it.black || o.step) {
      // a black folder (no ink) or a finishes step: no print ticks. On a black folder the guide is the list's first line.
      // The customer's design preview stays: one tick chip (today's own) under its own small heading (16.1 point 2).
      if (it.black) {
        refChip = [...ticks.querySelectorAll('label')].find((l) => /preview/.test(l.querySelector('input').value)) || null;
        if (refChip) refChip.querySelector('input').checked = !o.noPreview;
      }
      if (refChip) { ticks.innerHTML = ''; ticks.append(refChip); } else ticks.remove();
      if (it.black) lines.unshift({ n: null, name: S.t('job.foldGuide') });
      ff.append(d(el('<p class="q-pick-fh">' + esc(S.t(it.black ? 'send.grp.always' : 'send.grp.finish')) + '</p>'), 'grp'));
    } else {
      printN = ticks.querySelectorAll('input:checked').length;
      ticks.before(d(el('<p class="q-pick-fh">' + esc(S.t('send.grp.print')) + '</p>'), 'grp'));
      ff.append(d(el('<p class="q-pick-fh da-grp2">' + esc(S.t('send.grp.finish')) + '</p>'), 'grp'));
    }
    ff.append(d(el(S.passLines(lines, { label: S.t(it.black ? 'send.grp.always' : 'send.grp.finish') })), 'files'));
    if (it.black) {
      // under the list: the preview chip with its small heading, then the count (the guide and the preview count as files)
      ff.append(d(el('<p class="q-pick-fh da-grp2">' + esc(S.t('send.grp.ref')) + '</p>'), 'grp'));
      if (refChip) ff.append(ticks);
      const prev = !!refChip && refChip.querySelector('input').checked;
      const n = going.length + 1 + (prev ? 1 : 0);
      ff.append(d(el('<p class="small da-count">' + esc(S.counted('send.count', n, { split: S.t(prev ? 'send.count.splitBlack' : 'send.count.splitBlackNoPrev', { f: S.counted('send.unit.fin', going.length) }) })) + '</p>'), 'count'));
    } else {
      const n = printN + going.length;
      ff.append(d(el('<p class="small da-count">' + esc(n > 2 ? S.counted('send.count', n, { split: S.t('send.count.split', { p: S.counted('send.unit.print', printN), f: S.counted('send.unit.fin', going.length) }) }) : S.counted('send.count', n)) + '</p>'), 'count'));
    }
    // the day: the picked maker's finish prices add working days (a hint; the day is still the one agreed and typed)
    if (o.days) {
      const cust = sp.querySelector('.send-custday');
      const hint = d(el('<small class="muted send-custday">' + esc(S.counted('send.finDays', o.days)) + '</small>'), 'days');
      if (cust) cust.after(hint); else sp.querySelector('input[type=date]').after(hint);
    }
    // after «إرسال» failed: beside the button, today's place and today's ink
    if (o.error) {
      const msg = sp.querySelector('.send-msg');
      msg.innerHTML = '<span style="color:var(--danger, #c0392b)">' + esc(S.t('finishFileFailed', { pass: S.passName(o.error) })) + '</span>';
      d(msg, 'error');
    }
    return it;
  }

  // ------------------------------------------------------------------------------------------------ the check card (10.1)
  /**
   * The check card, first in the panel's body. o: { step: { n, maker, passes: [passId], print: bool, last: bool } } for a
   * plan step's card (only what that step did, its heading naming the step and the maker, the link to its buttons).
   */
  function check(orderNo, key, o) {
    o = o || {};
    const it = S.item(orderNo, key), p = panel();
    const st = o.step || null;
    const passes = st ? st.passes : it.passes;
    const colour = (pass) => { const c = pass.split('-')[1]; const w = S.pair(D.colours[c]); return S.ar() ? w : w.toLowerCase(); };
    const look = (pass) => {
      const f = pass.split('-')[0];
      if (f === 'spotuv') return S.t('house.finCheck.spotuv');
      if (f === 'raisedgloss') return S.t('house.finCheck.raisedgloss', { mm: S.num(0.2) });
      return S.t('house.finCheck.' + f, { colour: colour(pass) });
    };
    const line = (text) => '<p>' + esc(text) + '</p>';
    const rows = it.work.filter((w) => w.pass && passes.includes(w.pass));
    const folds = it.design === 'folder';
    const sheets = folds || rows.some((w) => w.coverage && w.coverage.sheet > 30);
    const card = d(el('<section class="na-card da-check">' +
      '<h3>' + esc(st ? S.t('house.finCheck.titleStep', { n: S.num(st.n) }) : S.t('house.finCheck.title')) + '</h3>' +
      (st ? '<p class="muted small da-check-who"><bdi>' + esc(makerName(st.maker)) + '</bdi></p>' : '') +
      line(S.t('house.finCheck.count', { qty: it.qtyText })) +
      (!it.black && (!st || st.print) ? line(S.t('house.finCheck.print')) : '') +
      '<div class="na-list"></div>' +
      (!st || st.last ? line(S.t('house.finCheck.edges')) + (folds ? line(S.t('house.finCheck.fold')) : '') + (it.black ? line(S.t('house.finCheck.black')) : '') + (sheets ? line(S.t('house.finSheets')) : '') : '') +
      (st ? '<p class="da-check-to"><button type="button" class="link-btn">' + esc(S.t('house.finCheck.toStep', { n: S.num(st.n) })) + '</button></p>' : '') +
      '</section>'), 'check');
    const list = card.querySelector('.na-list');
    rows.forEach((w) => {
      const r = el('<div class="na-row" data-pass="' + esc(w.pass) + '"><div><b>' + S.named(w.pass) + '</b><small>' + esc(look(w.pass)) + '</small></div></div>');
      const th = S.thumb(orderNo, key, w.pass, {});
      th.setAttribute('data-zoom-open', JSON.stringify([S.maskPage(orderNo, key, w.pass, 720).toDataURL('image/png')]));
      th.setAttribute('data-zoom-title', S.passName(w.pass));
      r.prepend(th);
      list.append(r);
    });
    p.querySelector('.na-panel-body').prepend(card);
    // the job has already come back: "will be sent as a whole" is in the future, so the plan card's default line goes (final review row 11)
    const fut = p.querySelector('.plan-card > p.muted.small[data-d="plan"]');
    if (fut && !st) fut.remove();
    return it;
  }

  // ------------------------------------------------------------------------------------------------ a mask opened large (d06)
  /** Opens a row's small picture in today's viewer (its own click), then writes the file's name under the picture. */
  function zoom(passId) {
    const th = panel().querySelector('.da-fin-files .pass-thumb[data-pass-thumb="' + passId + '"]');
    th.click();
    const z = document.querySelector('.na-zoom');
    const more = z.querySelector('.more');
    more.prepend(d(el('<bdi dir="ltr" class="da-zoom-file">' + esc(th.getAttribute('data-zoom-file')) + '</bdi>'), 'zoomfile'));
    d(z.querySelector('.bar b'), 'zoomname');
    return true;
  }

  window.DA = { job, send, check, zoom, orderLines, makerName, kindWord };
})();
