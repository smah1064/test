/*
 * Dashboard Lot B (db-), #340: what the lot's frames draw over TODAY'S REAL pages (the «المراجعة» card, the plan card and its
 * editor in the job card, #337's problem dialog) and the picture of the maker's phone, in the page (window.DB). Mock only.
 * db-shoot.js opens the real page on the local copy (da-lib.js), loads the shared files and this one, and calls:
 *   DB.message(o)            the WhatsApp message as a phone bubble, from today's real text, the new lines marked (4.3)
 *   DB.words()               the spec's new words put where today's page reads its own (POD_STRINGS), before it draws
 *   DB.reviewRows(list)      the «المراجعة» list: the job card's pill(s) on each row (6.1 point 7)
 *   DB.review(orderNo, key, o)   the open Review card: the facts line(s), the passes box, the picture with its two chip rows (6.1)
 *   DB.planCard(o)           the plan card: a step's kind and its passes in its header (5.2)
 *   DB.planEditor(o)         the plan editor: the kind «تشطيبات», the passes' chips, the “in other steps” line, an error (5.2)
 *   DB.problem(o)            #337's problem dialog with the two added fields (5.4, 10.1)
 * Every new part is D_SHARED's (ol.pass-lines, the `checks` field), the customer's side's (the finish mark, the designs'
 * drawing) or one of today's (.pill.proc-tag, dl.rv-facts, section.rv-box, figure.rv-art, .rv-board, .na-chips / .na-chip,
 * .na-note, .spinner, .btn.btn-sm, label.check-chip, .plan-step, .ask-radios / .ask-radio, .ask-form-msg): nothing is
 * invented here. Every word is D_SHARED.t()'s (the spec's tables, the customer's side's words, today's own).
 * What this file adds or changes on the page carries [data-d] (da-lib.js checks those parts).
 */
(function () {
  'use strict';
  const S = window.D_SHARED, D = window.FINISH_DATA, FA = window.FINISH_ART, FD = window.FINISH_DRAW;
  const esc = S.esc;
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const d = (node, what) => { node.setAttribute('data-d', what); return node; };
  const makerName = (id) => S.pair(D.makers[id].name);
  const lower = (w) => (S.ar() || /^\d/.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1));
  const stepName = (w) => (w.step === 'print' ? S.t('job.order.print') : w.step === 'cut' ? S.t('job.order.cut') : w.step === 'cutfold' ? S.t('job.order.cutFold') : S.pair(w.name));

  // ------------------------------------------------------------------------------------------------ the message (4.3)
  /**
   * o: { text (today's real message, made by the site's own send: db-msg.js), block (the spec's own block of 4.3, verbatim,
   *      as lines), orderNo, key, maker ('alnour' | 'alsalam'), step: { n, of } (a plan step's message: its kind is «تشطيبات»,
   *      only its own file goes), time }.
   * The sample order's facts are put into today's lines as every dashboard frame does (the local copy cannot hold a pack of
   * 1,000 or a black card: da-lib.js). New and changed lines are marked with a dashed box; the legend is outside the bubble.
   */
  function message(o) {
    const it = S.item(o.orderNo, o.key), ar = S.ar();
    const lines = o.text.replace(/https?:\/\/\S+/g, 'https://…').split('\n');
    const out = [];            // [{ text, mark }]
    const key = (l) => { const m = /^\*([^*]+):\*\s?(.*)$/.exec(l); return m ? { k: m[1], v: m[2] } : null; };
    const T = ar ? { order: 'الطلب', colour: 'اللون / المقاس', method: 'طريقة الطباعة', qty: 'الكمية', files: 'الملفات' } : { order: 'Order', colour: 'Colour / size', method: 'Print method', qty: 'Quantity', files: 'Files' };
    // the local copy's own pack (500 sheets, 250 folders) wherever a line says it: the sample order's quantity instead
    const localQty = /(?:500|250|٥٠٠|٢٥٠)/g;
    const methodNow = (lines.map(key).find((x) => x && x.k === T.method) || { v: '' }).v;   // today's own words for the step's kind
    const going = o.step ? it.work.filter((w) => w.pass && o.step.passes.includes(w.pass)) : it.work.filter((w) => w.pass);
    let inFiles = false, filesDone = false;
    lines.forEach((l, i) => {
      const kv = key(l);
      // the makers' English names on an English dashboard (the message is written in the sender's language)
      if (i === 0) { out.push({ text: l.replace(D.makers.alnour.name[1], makerName('alnour')).replace(D.makers.alsalam.name[1], makerName('alsalam')) }); return; }
      if (/^\*🔁/.test(l) && o.step) { out.push({ text: l.replace(methodNow, S.t('fin.hp.m.finishes')), mark: true }); return; }
      if (kv && kv.k === T.order) { out.push({ text: '*' + kv.k + ':* POD-' + o.orderNo + ' (' + S.num(it.order.items.indexOf(it.item) + 1) + '/' + S.num(it.order.items.length) + ')' }); return; }
      if (kv && kv.k === T.colour) {
        let v = kv.v.replace(localQty, S.num(it.qty));
        if (it.black) v = S.pair(D.papers.black.name) + v.slice(v.search(/[،·]/) - (ar ? 0 : 1));
        out.push({ text: '*' + kv.k + ':* ' + v });
        return;
      }
      if (kv && kv.k === T.method) {
        const changed = it.black || o.step;
        out.push({ text: '*' + kv.k + ':* ' + (it.black ? S.t('msg.the-method-line-no-print') : o.step ? S.t('fin.hp.m.finishes') : kv.v), mark: !!changed });
        // today's single gloss line's place: the spec's block (4.3), word for word
        o.block.forEach((b, n) => out.push({ text: /^(ترتيب الشغل:|Order of work:|المطلوب منكم:|What we need from you:)$/.test(b) ? '*' + b + '*' : b, mark: true, first: n === 0 }));
        return;
      }
      if (kv && kv.k === T.qty) { out.push({ text: '*' + kv.k + ':* ' + kv.v.replace(localQty, S.num(it.qty)) }); return; }
      if (l === '*' + T.files + ':*') { inFiles = true; out.push({ text: l }); return; }
      if (inFiles && /^• /.test(l)) {
        // a black folder takes no ink and a finishes step prints nothing: no print file and no design preview go (d14, d22)
        const guide = /علامات الطي|fold marks/.test(l);
        if ((it.black || o.step) && !guide) return;
        if (o.step && guide) return;
        out.push({ text: l });
        return;
      }
      if (inFiles && !filesDone) {
        // the finish files, in the order of work and with its numbers
        filesDone = true; inFiles = false;
        going.forEach((w) => out.push({ text: '• ' + S.num(w.n) + '. ' + S.passName(w.pass) + ': https://…', mark: true }));
      }
      out.push({ text: l });
    });
    const fmt = (t) => esc(t).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/(https:\/\/…)/g, '<span class="lk" dir="ltr">$1</span>') || '&nbsp;';
    let html = '', open = false;
    out.forEach((x) => {
      if (x.mark && (!open || x.first)) { if (open) html += '</div>'; html += '<div class="db-wa-mark">'; open = true; }
      if (!x.mark && open) { html += '</div>'; open = false; }
      html += '<div class="db-wa-ln" dir="auto">' + fmt(x.text) + '</div>';
    });
    if (open) html += '</div>';
    document.body.className = 'db-wa';
    document.body.innerHTML = '<div class="db-wa-top">إبداع</div><div class="db-wa-chat"><div class="db-wa-bub" data-d="msg">' + html + '<div class="db-wa-t">' + esc(o.time) + '</div></div></div>' +
      '<div class="db-wa-leg" data-d="legend"><i aria-hidden="true"></i><p>' + (ar ? 'العلامات بتوضّح السطور الجديدة بس، مش جزء من الرسالة.' : 'The marks show the new lines only; they are not part of the message.') + '</p></div>';
    return out.map((x) => (x.mark ? '+ ' : '  ') + x.text);
  }

  // ------------------------------------------------------------------------------------------------ the Review card (6.1)
  /**
   * The spec's new words where today's page reads its own (window.POD_STRINGS, [English, Arabic] as the page's own are), so
   * today's own code writes them: the reason «فيه تشطيبات…», the step kind «تشطيبات», and the two accepted warnings under the
   * ids the customer's spec gives them (pf.finishCover, pf.finishText: "the same sentences" as its checks).
   */
  function words() {
    const P = window.POD_STRINGS, W = window.FINISH_WORDS;
    Object.keys(S.WORDS).forEach((k) => { if (!P[k]) P[k] = S.WORDS[k]; });
    P['pf.finishCover'] = W['finish.meter.warn.gloss'];
    P['pf.finishText'] = W['finish.check.textWarn'];
  }
  const card = (id) => document.getElementById('rv-' + id);
  /** The list: the job card's own pill(s) on each row, beside the product (6.1 point 7). rows: [{ id, orderNo, key }]. */
  function reviewRows(rows) {
    rows.forEach((r) => {
      const c = card(r.id);
      if (!c || c.querySelector('[data-d="pill"]')) return;
      const line = c.querySelectorAll('.rv-sum .rv-line')[1];
      const tmp = document.createElement('span');
      tmp.innerHTML = S.pills(r.orderNo, r.key);
      [...tmp.children].forEach((x) => line.append(' ', d(x, 'pill')));
    });
  }
  /** A view of the sample design as a picture (the customer's side's own drawing: FINISH_ART). view: 'art' | 'only' | 'over'. */
  function picture(orderNo, key, view, which) {
    const it = S.item(orderNo, key), art = S.artOf(orderNo, key);
    const passes = {};
    Object.keys(it.partsOf).forEach((part) => { if (which === 'all' || it.partsOf[part] === which) passes[part] = it.partsOf[part]; });
    const cv = document.createElement('canvas');
    cv.width = art.w * art.k; cv.height = art.h * art.k;
    const cx = cv.getContext('2d');
    cx.scale(art.k, art.k);
    // «التصميم»: the artwork alone; on the black card (no ink) the card with its finishes, as her proof showed it (6.1 point 6)
    FA.draw(cx, art, { view: view === 'only' ? 'only' : view === 'art' && !it.black ? 'art' : 'print', passes: view === 'art' && it.black ? it.partsOf : passes, paper: it.black ? 'black' : 'white', bg: true, marks: false, hide: it.black ? ['photo'] : [] });
    return { url: cv.toDataURL('image/png'), w: art.w, h: art.h };
  }
  /**
   * The open Review card of a sample item. id: the item's id on the page; o: { view: 'over' (picked first) | 'only' | 'art',
   * which: 'all' (picked first) | a pass id, state: 'ready' | 'loading' | 'failed', focus: true (the focus ring on the chosen
   * finish chip, for a still picture) }.
   */
  function review(id, orderNo, key, o) {
    o = Object.assign({ view: 'over', which: 'all', state: 'ready' }, o || {});
    const it = S.item(orderNo, key), c = card(id);
    reviewRows([{ id, orderNo, key }]);
    // the facts: «التشطيبات: …» (full names, the order of work); on a black folder the paper's one line under today's row
    const dl = c.querySelector('dl.rv-facts');
    const fact = S.t('rv.fin.fact', { list: '\u0001' }).split('\u0001')[0].replace(/[:：]\s*$/, '');
    dl.append(d(el('<dt>' + esc(fact) + '</dt>'), 'fact'), d(el('<dd>' + esc(S.list(it.passes.map(S.passName))) + '</dd>'), 'fact'));
    if (it.black) dl.querySelectorAll('dd')[1].append(d(el('<div class="muted small">' + esc(S.t('paper.blackcard.help')) + '</div>'), 'paper'));
    // the passes box: in the aside, right after today's checks box
    const lines = it.work.filter((w) => w.pass).map((w) => ({ n: w.n, pass: w.pass, end: esc(S.coverText(w, { short: true })) }));
    const box = d(el('<section class="rv-box db-passes"><h3>' + esc(S.t('finish.words')) + ' <span class="muted small">' + esc(D.finishCount(it.passes.length, S.lang())) + '</span></h3>' + S.passLines(lines, { label: S.t('finish.words') }) + '</section>'), 'passes');
    c.querySelector('.rv-checks-box').after(box);
    // the picture, in the proof column, after today's artwork: what the customer saw on her proof, with its two rows of chips
    const arts = c.querySelectorAll('.rv-proof figure.rv-art');
    const side = arts[arts.length - 1].querySelector('figcaption b').textContent.split(':').slice(1).join(':').trim();
    const chip = (on, label, extra) => '<button type="button" class="na-chip' + (on ? ' on' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (extra || '') + '>' + esc(label) + '</button>';
    const views = [['art', 'gloss.view.art'], ['only', 'finish.view.only'], ['over', 'finish.view.over']];
    const pic = o.state === 'ready' ? picture(orderNo, key, o.view, o.which) : null;
    const art = S.artOf(orderNo, key);
    const place = 'aspect-ratio:' + art.w + ' / ' + art.h + ';width:min(100%, ' + Math.max(120, Math.round((340 * art.w) / art.h)) + 'px)';
    const fig = d(el('<figure class="rv-art db-fin">' +
      '<figcaption><b>' + esc(S.t('rv.fin.side', { side })) + '</b></figcaption>' +
      (it.black ? '<p class="na-note">' + esc(S.t('rv.fin.black')) + '</p>' : '') +
      '<div class="na-chips" role="group" aria-label="' + esc(S.t('rv.fin.view.aria')) + '">' + views.map(([v, k]) => chip(o.view === v, S.t(k))).join('') + '</div>' +
      '<div class="na-chips" role="group" aria-label="' + esc(S.t('rv.fin.which.aria')) + '">' + chip(o.which === 'all', S.t('finish.view.all')) + it.passes.map((p) => chip(o.which === p, S.passName(p), ' data-pass="' + p + '"')).join('') + '</div>' +
      (o.state === 'ready' ? '<div class="rv-board db-fin-board" style="' + place + '"><img src="' + pic.url + '" alt="' + esc(S.t('rv.fin.side', { side })) + '" data-zoom="' + esc(JSON.stringify([pic.url])) + '"></div>'
        : o.state === 'loading' ? '<div class="rv-board db-fin-board db-fin-wait" style="' + place + '" role="status"><span class="spinner" aria-hidden="true"></span><span>' + esc(S.t('rv.fin.loading')) + '</span></div>'
          : '<div class="rv-board db-fin-board db-fin-wait is-bad" style="' + place + '" role="alert"><span>' + esc(S.t('rv.fin.failed')) + '</span><button type="button" class="btn btn-sm">' + esc(S.t('job.finFile.retry')) + '</button></div>') +
      '</figure>'), 'finpic');
    arts[arts.length - 1].after(fig);
    // on a phone each row is one line that scrolls sideways: the chosen chip scrolled into view
    fig.querySelectorAll('.na-chips').forEach((row) => { const on = row.querySelector('.na-chip.on'); if (on && row.scrollWidth > row.clientWidth) on.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    if (o.focus) { const on = fig.querySelectorAll('.na-chips')[1].querySelector('.na-chip.on'); if (on) on.classList.add('db-focus'); }
    return it;
  }

  window.DB = { message, words, reviewRows, review, picture, makerName, lower, stepName };
})();
