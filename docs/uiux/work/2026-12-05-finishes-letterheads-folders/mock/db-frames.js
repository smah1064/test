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

  window.DB = { message, makerName, lower, stepName };
})();
