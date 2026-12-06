// rb- lot (#386): the parts drawn over today's real dashboard (a local copy, signed in with a made-up account).
// Words come only from rb-words.js (generated from ux-spec.md section 4), by key. Sample data (names, texts, times) is made up.
// Everything it adds carries data-rb so the checks know it. No code for the site: the build reads ux-spec.md, ds.md and the pictures.
(function () {
  var W = window.RW;
  var D = '٠١٢٣٤٥٦٧٨٩';
  function num(n) { return String(n).replace(/\d/g, function (c) { return D[c]; }); }
  function T(k, v) {
    var w = W[k], s;
    if (w) s = w.ar; else { s = window.POD.t(k); if (!s || s === k) throw new Error('missing word ' + k); }
    // (keys that exist in the site today, sh.*, come from the site)
    for (var x in (v || {})) s = s.split('{' + x + '}').join(v[x]); return s;
  }
  function pl(base, n) { return T(base + '.' + (n === 1 ? 'one' : n === 2 ? 'two' : n <= 10 ? 'few' : 'many'), { n: num(n) }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function when(iso) { return window.POD.date(iso); }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PIC = '';

  var I = {
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M12 8v3.5M12 14v.01"/></svg>',
    mine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
  };

  // ---------- sample data (made up) ----------
  var P = { mona: ['منى', 'sh.role.operations'], kareem: ['كريم', 'sh.role.warehouse'], hala: ['هالة', 'sh.role.catalogue'], yasser: ['ياسر', 'sh.role.finance'] };
  var R = {
    12: { no: 12, kind: 'broken', stop: true, st: 'looking', fresh: true, who: 'mona', at: '2026-12-06T10:10:00Z', pics: 1, screen: 'sh.orders', order: 'POD-1007',
      text: 'زرار «ابعت للمطبعة» مابيعملش حاجة لما أدوس عليه في الشغلانة. دوست كذا مرة ومفيش رسالة ولا حاجة.' },
    13: { no: 13, kind: 'question', stop: false, st: 'answered', who: 'kareem', at: '2026-12-05T08:05:00Z', screen: 'sh.warehouse',
      text: 'إزاي أسجّل جرد لرف فاضي؟',
      ans: [{ at: '2026-12-05T09:30:00Z', text: 'افتح الجرد واختار الرف وسيب الكمية صفر.' }] },
    14: { no: 14, kind: 'wrong', stop: false, st: 'received', who: 'hala', at: '2026-12-05T13:20:00Z', screen: 'sh.products',
      text: 'السعر المكتوب تحت الكوب الأبيض مش هو اللي في قايمة الأسعار.' },
    15: { no: 15, kind: 'idea', stop: false, st: 'received', who: 'yasser', at: '2026-12-06T09:40:00Z', screen: 'sh.accounts',
      text: 'ياريت نقدر نطلّع كشف الحساب لشهر كامل مرة واحدة.' },
    9: { no: 9, kind: 'question', stop: false, st: 'answered', fresh: true, who: 'mona', at: '2026-12-03T10:05:00Z', pics: 1, screen: 'sh.queue', order: 'POD-1003',
      text: 'ينفع أغيّر المطبعة بعد ما الشغلانة تتبعت؟',
      ans: [{ at: '2026-12-04T08:30:00Z', text: 'ينفع طالما المطبعة لسه ما أكدتش الاستلام. بعد كده كلّم الإدارة.' }] },
    4: { no: 4, kind: 'broken', stop: false, st: 'fixed', live: true, who: 'mona', at: '2026-11-29T09:15:00Z', screen: 'sh.orders',
      text: 'البحث مابيلاقيش الطلب لما أكتب رقمه من غير POD.',
      ans: [{ at: '2026-11-30T10:00:00Z', text: 'اتصلح.' }] }
  };
  var MINE = [12, 9, 4];
  var ALL = [12, 15, 14, 13, 9, 4]; // Management's order: open (stopping first, newest first), answered, fixed

  // ---------- small builders ----------
  function stTag(r) {
    var m = { received: ['', 'rep.st.received'], looking: ['amber', 'rep.st.looking'], answered: ['blue', 'rep.st.answered'], fixed: ['green', 'rep.st.fixed'] }[r.st];
    return '<span class="na-tag ' + m[0] + '">' + T(m[1]) + '</span>';
  }
  function tags(r) {
    return '<span class="na-tag">' + T('rep.kind.' + r.kind) + '</span>' + stTag(r) + (r.stop && (r.st === 'received' || r.st === 'looking') ? '<span class="na-tag red">' + T('rep.stop.tag') + '</span>' : '');
  }
  function chips(list, on) {
    return '<div class="na-chips" role="group">' + list.map(function (c) {
      return '<button type="button" class="na-chip' + (c[0] === on ? ' on' : '') + '" aria-pressed="' + (c[0] === on) + '">' + c[1] + '<small>' + num(c[2]) + '</small></button>';
    }).join('') + '</div>';
  }
  function mgmtLine(r) { return '<bdi>' + P[r.who][0] + '</bdi>، ' + T(P[r.who][1]); }
  function row(r, o) {
    o = o || {};
    return '<button type="button" class="na-row rb-row' + (o.open ? ' is-open' : '') + '"><span class="rb-main"><span class="rb-top"><b>' + T('rep.no', { no: num(r.no) }) + '</b>' + tags(r) + '</span>' +
      '<span class="rb-said" dir="auto" data-clamp>' + esc(r.text) + '</span>' +
      '<small>' + (o.mgmt ? mgmtLine(r) + '، ' : '') + T('rep.sentOn', { when: when(r.at) }) + '</small></span>' +
      (r.fresh && !o.mgmt ? '<span class="na-badge rb-newb">' + T('rep.new') + '</span>' : '<span></span>') + '</button>';
  }
  function pics(n, label) {
    var h = '';
    for (var i = 1; i <= n; i++) h += '<button type="button" class="rb-thumb" aria-label="' + esc(T('rep.shots.open', { n: num(i) })) + '"><img src="' + PIC + '" alt=""></button>';
    return h ? '<div class="rb-thumbs">' + h + '</div>' : '';
  }

  // ---------- the top bar, the bottom bar ----------
  function top(o) {
    o = o || {};
    $$('.rb-rep').forEach(function (e) { e.remove(); });
    var sp = $('#na-top .na-spacer');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-sm rb-rep'; b.setAttribute('data-rb', ''); b.setAttribute('aria-label', T('sh.report'));
    b.innerHTML = I.report + '<span class="rb-rep-t">' + T('sh.report') + '</span>' + (o.news ? '<span class="na-badge" aria-label="' + esc(pl('rep.changed', o.news)) + '">' + num(o.news) + '</span>' : '');
    sp.after(b);
    var q = $('#na-q'); if (q && window.innerWidth < 1000) q.placeholder = window.POD.t('sh.searchShort');
    var more = $('.na-bottom [data-more]');
    if (more && o.news && window.innerWidth < 1000) { var m = document.createElement('span'); m.className = 'na-badge'; m.setAttribute('data-rb', ''); m.textContent = num(o.news); more.appendChild(m); }
  }

  // ---------- «المزيد» ----------
  function mkLink(attr, icon, text, badge) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'na-link'; b.setAttribute('data-rb', ''); b.setAttribute(attr[0], attr[1]);
    b.innerHTML = icon + '<span>' + text + '</span>' + (badge ? '<span class="na-badge">' + badge + '</span>' : '');
    return b;
  }
  function sheet(o) {
    o = o || {};
    var s = $('#na-sheet'); if (!s) throw new Error('no sheet');
    var g = $$('.na-group', s); var acct = g[g.length - 1];
    var rep = mkLink(['data-sheet', 'report'], I.report, T('sh.report'));
    var mine = mkLink(['data-go', 'myreports'], I.mine, T('sh.myReports'), o.news ? num(o.news) : '');
    acct.after(rep); rep.after(mine);
    if (o.mgmt) { var act = $('[data-go="activity"]', s); act.after(mkLink(['data-go', 'reports'], I.report, T('sh.reportsAll'), num(3))); }
    s.scrollTop = s.scrollHeight;
    return s;
  }

  // ---------- the form ----------
  function hintFor(k) { return k ? T({ broken: 'rep.what.hintBroken', question: 'rep.what.hintQuestion', wrong: 'rep.what.hintWrong', idea: 'rep.what.hintIdea' }[k]) : ''; }
  function formHtml(o) {
    var kinds = ['broken', 'question', 'wrong', 'idea'];
    var busy = o.state === 'sending';
    var desk = window.innerWidth >= 1000;
    var len = o.text ? Array.from(o.text).length : 0;
    var h = '<div class="na-card"><fieldset><legend>' + T('rep.kind') + '</legend>' + kinds.map(function (k) {
      return '<label><input type="radio" name="rbk" value="' + k + '"' + (o.kind === k ? ' checked' : '') + (busy ? ' disabled' : '') + '>' + T('rep.kind.' + k) + '</label>';
    }).join('') + '</fieldset></div>';
    h += '<div class="na-card"><fieldset><legend>' + T('rep.stop') + '</legend>' +
      '<label><input type="radio" name="rbs" value="yes"' + (o.stop === true ? ' checked' : '') + (busy ? ' disabled' : '') + '>' + T('rep.stop.yes') + '</label>' +
      '<label><input type="radio" name="rbs" value="no"' + (o.stop === false ? ' checked' : '') + (busy ? ' disabled' : '') + '>' + T('rep.stop.no') + '</label></fieldset>' +
      (o.stop === true ? '<p class="na-note warn" role="status">' + T('rep.stop.yesNote') + '</p>' : '') + '</div>';
    h += '<div class="na-card"><label for="rb-what" class="rb-lab">' + T('rep.what') + '</label>' + (o.kind ? '<p class="hint" id="rb-hint">' + hintFor(o.kind) + '</p>' : '') +
      '<textarea id="rb-what" dir="auto" maxlength="2000" rows="3"' + (o.kind ? ' aria-describedby="rb-hint"' : '') + (busy ? ' disabled' : '') + '>' + esc(o.text || '') + '</textarea>' +
      '<p class="rb-count"><bdi dir="ltr">' + num(len) + ' / ' + num(2000) + '</bdi></p></div>';
    var shots = o.shots || 0;
    h += '<div class="na-card"><fieldset><legend>' + T('rep.shots') + '</legend>' +
      '<label class="btn rb-add"' + (busy ? ' aria-disabled="true"' : '') + '>' + I.cam + T('rep.shots.add') + '<input type="file" accept="image/*" multiple hidden></label>' +
      '<p class="hint">' + T('rep.shots.addHint') + ' ' + T('rep.shots.max') + '</p>' + (desk ? '<p class="hint">' + T('rep.shots.paste') + '</p>' : '') +
      (shots ? '<div class="rb-pics">' + Array.apply(null, Array(shots)).map(function (_, i) {
        return '<div class="rb-pic na-row"><img src="' + PIC + '" alt=""><span class="rb-pn"><bdi dir="ltr">shot-1204.png</bdi><small><bdi dir="ltr">214 KB</bdi></small></span>' +
          '<button type="button" class="btn btn-sm" aria-label="' + esc(T('rep.shots.open', { n: num(i + 1) })) + '"' + (busy ? ' disabled' : '') + '>' + I.zoom + '</button>' +
          '<button type="button" class="btn btn-sm" aria-label="' + esc(T('rep.shots.remove', { n: num(i + 1) })) + '"' + (busy ? ' disabled' : '') + '>' + I.trash + '</button></div>';
      }).join('') + '</div>' : '') +
      '<p class="na-note warn">' + T('rep.shots.warn') + '</p></fieldset></div>';
    h += '<details class="na-fold rb-fold"' + (o.fold ? ' open' : '') + '><summary>' + T('rep.fold') + '</summary><div class="in"><p>' + T('rep.fold.lead') + '</p><ul>' +
      '<li>' + T('rep.fold.screen') + '</li><li>' + T('rep.fold.device') + '</li><li>' + T('rep.fold.actions') + '</li><li>' + T('rep.fold.errors') + '</li></ul>' +
      '<p class="muted small">' + T('rep.fold.never') + '</p><p class="muted small">' + T('rep.fold.keep', { days: num(90) }) + '</p></div></details>';
    return h;
  }
  function missing(o) { return !o.kind ? 'rep.need.kind' : o.stop == null ? 'rep.need.stop' : !(o.text || '').trim() ? 'rep.need.what' : ''; }
  function form(o) {
    o = o || {};
    $$('dialog.rb-dlg').forEach(function (d) { d.remove(); });
    var d = document.createElement('dialog');
    d.className = 'fin-dlg fin-sheet rb-dlg' + (o.state === 'sending' ? ' rb-busy' : ''); d.setAttribute('data-rb', ''); d.setAttribute('aria-labelledby', 'rb-h');
    var from = T('rep.from', { what: o.from || T('sh.orders') + '، طلب <bdi dir="ltr">POD-1007</bdi>' });
    var body, acts;
    if (o.state === 'sent') {
      body = '<div class="rb-sentcard"><p class="na-note ok" role="status"><b>' + T('rep.sent.title', { no: num(o.no || 12) }) + '</b></p><p>' + T('rep.sent.next') + '</p>' +
        (o.stop ? '<p class="na-note">' + T('rep.sent.stop') + '</p>' : '') + '</div>';
      acts = '<button type="button" class="btn">' + T('rep.sent.open') + '</button><button type="button" class="btn btn-primary">' + T('rep.sent.done') + '</button>';
      from = '';
    } else {
      body = '<form class="na-form rb-form" onsubmit="return false">' + formHtml(o) + '</form>';
      var miss = missing(o);
      if (o.state === 'sending') acts = '<button type="button" class="btn btn-primary" disabled>' + T('rep.sending.pic', { n: num(1), total: num(1) }) + '</button>';
      else if (o.state === 'fail') acts = '<p class="na-note bad rb-acts-note" role="alert"><b>' + T('rep.fail.title') + '</b><br>' + T('rep.fail.net') + '</p><button type="button" class="btn btn-primary">' + T('rep.fail.retry') + '</button>';
      else if (o.state === 'refused') acts = '<p class="na-note bad rb-acts-note" role="alert">' + T('rep.no.many') + '</p><button type="button" class="btn btn-primary" disabled>' + T('rep.fail.retry') + '</button>';
      else acts = (miss ? '<p class="rb-miss" role="status">' + T(miss) + '</p>' : '') + '<button type="button" class="btn btn-primary"' + (miss ? ' disabled' : '') + '>' + T('rep.send') + '</button>';
    }
    d.innerHTML = '<header class="fin-sheet-head"><div class="fin-sheet-h"><h2 id="rb-h">' + T('rep.title') + '</h2></div><button type="button" class="btn btn-sm fin-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button>' +
      (from ? '<p class="muted small rb-from">' + from + '</p>' : '') + '</header><div class="fin-sheet-body">' + body + '</div><footer class="fin-sheet-acts">' + acts + '</footer>';
    document.body.appendChild(d); d.showModal();
    var ta = $('textarea', d); if (ta) ta.style.height = Math.max(96, ta.scrollHeight + 2) + 'px';
    return d;
  }

  // ---------- list pages ----------
  function stage(titleText, html) {
    $$('#dash > section[id^="tab-"]').forEach(function (s) { s.hidden = true; });
    $$('#tab-rb').forEach(function (e) { e.remove(); });
    $('#dash-title').textContent = titleText; $('#dash').setAttribute('data-screen', 'reports');
    var sec = document.createElement('section'); sec.id = 'tab-rb'; sec.setAttribute('data-rb', ''); sec.innerHTML = html;
    $('#dash > .page-head').after(sec);
    $$('.na-bottom button.on').forEach(function (b) { b.classList.remove('on'); });
    var m = $('.na-bottom [data-more]'); if (m) m.classList.add('on');
    return sec;
  }
  function mineEmpty() {
    return stage(T('sh.myReports'), '<p class="rb-lead">' + T('rep.mine.help') + '</p><div class="rb-tools">' +
      chips([['all', T('rep.chip.all'), 0], ['open', T('rep.chip.open'), 0], ['answered', T('rep.chip.answered'), 0], ['fixed', T('rep.chip.fixed'), 0]], 'all') + '</div>' +
      '<div class="na-empty"><b>' + T('rep.mine.empty') + '</b><span>' + T('rep.mine.emptyText') + '</span><div style="margin-top:14px"><button type="button" class="btn btn-primary">' + T('rep.mine.start') + '</button></div></div>');
  }
  function mineList(open) {
    return stage(T('sh.myReports'), '<p class="rb-lead">' + T('rep.mine.help') + '</p><div class="rb-tools">' +
      chips([['all', T('rep.chip.all'), 3], ['open', T('rep.chip.open'), 1], ['answered', T('rep.chip.answered'), 1], ['fixed', T('rep.chip.fixed'), 1]], 'all') + '</div>' +
      '<div class="na-list">' + MINE.map(function (n) { return row(R[n]); }).join('') + '</div>');
  }
  function selects() {
    return '<div class="rb-sels"><select class="al-select" aria-label="' + esc(T('rpl.kind')) + '"><option>' + T('rpl.kind.all') + '</option></select>' +
      '<select class="al-select" aria-label="' + esc(T('rpl.person')) + '"><option>' + T('rpl.person.all') + '</option></select></div>';
  }
  var MCHIPS = [['all', T('rep.chip.all'), 6], ['received', T('rep.st.received'), 2], ['looking', T('rep.st.looking'), 1], ['answered', T('rep.st.answered'), 2], ['fixed', T('rep.st.fixed'), 1], ['stop', T('rpl.chip.stop'), 1]];
  function mgmtChips(on) { return chips(MCHIPS, on); }
  function mgmtList(o) {
    o = o || {};
    var list = '<div class="na-list">' + ALL.map(function (n) { return row(R[n], { mgmt: true, open: o.open === n }); }).join('') + '</div>';
    var tools = '<div class="rb-tools">' + mgmtChips('all') + selects() + '</div>';
    if (o.none) {
      tools = '<div class="rb-tools">' + chips(MCHIPS.map(function (c) { return c[0] === 'stop' ? [c[0], c[1], c[2]] : [c[0], c[1], c[2]]; }), 'stop') + '<div class="rb-sels"><select class="al-select" aria-label="' + esc(T('rpl.kind')) + '"><option>' + T('rep.kind.wrong') + '</option></select><select class="al-select" aria-label="' + esc(T('rpl.person')) + '"><option>' + T('rpl.person.all') + '</option></select></div></div>';
      list = '<div class="na-empty"><b>' + T('rpl.none') + '</b><div style="margin-top:14px"><button type="button" class="btn">' + T('rpl.clear') + '</button></div></div>';
    }
    var inner = '<p class="rb-lead">' + T('rpl.help') + '</p>' + tools;
    if (o.open) inner += '<div class="rb-cols"><div>' + list + '</div><aside class="rb-report rb-panel" data-rb>' + panelInner(R[o.open], true, true) + '</aside></div>';
    else inner += list;
    return stage(T('sh.reportsAll'), inner);
  }

  // ---------- one report: a panel ----------
  function dl(rows) { return '<dl class="spec">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>'; }
  function panelInner(r, mgmt, inline) {
    var head = '<header class="na-panel-head"><div class="na-job-h"><h2 id="rb-ph">' + T('rep.no', { no: num(r.no) }) + '</h2></div>' +
      (inline ? '' : '<button type="button" class="btn btn-sm na-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button>') +
      '<div class="na-job-sub">' + tags(r) + '</div><p style="grid-column:1/-1;margin:0;color:var(--ink-2);font-size:14.5px">' + (mgmt ? mgmtLine(r) + '، ' : '') + T('rep.sentOn', { when: when(r.at) }) + '</p></header>';
    var mineB = '<ul class="na-msgs"><li class="na-msg mine"><p dir="auto">' + esc(r.text) + '</p></li></ul>' + (r.pics ? '<div style="margin-top:10px">' + pics(r.pics) + '</div>' : '');
    var body = '<div class="na-card"><h3>' + (mgmt ? 'اللي اتكتب في البلاغ' : T('rep.mine.yours')) + '</h3>' + mineB + '</div>';
    if (r.ans && r.ans.length) body += '<div class="na-card"><h3>' + T('rep.answers') + '</h3><ul class="na-msgs">' + r.ans.map(function (a) {
      return '<li class="na-msg"><div class="na-msg-who"><b>' + T('rep.team') + '</b><small>' + when(a.at) + '</small></div><p dir="auto">' + esc(a.text) + '</p></li>';
    }).join('') + '</ul></div>';
    else if (!mgmt) body += '<div class="na-card"><h3>' + T('rep.answers') + '</h3><p class="muted" style="margin:0">' + T('rep.noAnswer') + '</p></div>';
    if (r.live) body += '<p class="na-note ok">' + T('rep.st.fixedLive') + '</p>';
    var foot;
    if (mgmt) {
      var d = [[T('rpl.screen'), T(r.screen)]];
      if (r.order) d.push([T('rpl.order'), '<bdi dir="ltr">' + r.order + '</bdi>']);
      d.push([T('rpl.device'), 'عربي، موبايل، <bdi dir="ltr">Chrome 131</bdi>'], [T('rpl.site'), '<span class="na-sku"><bdi dir="ltr">2026.12.06-a41</bdi></span>']);
      body += '<div class="na-card"><h3>' + T('rpl.auto') + '</h3>' + dl(d) + '</div>';
      if (r.no === 12) {
        var acts = ['اترفض: مفيش صلاحية', 'فتحت طلب', 'فتحت طلب', 'اترفض: مفيش صلاحية', 'فتحت طلب', 'فتحت طلب'];
        body += '<details class="na-fold rb-actions-fold"' + (window.__rbOpenActions ? ' open' : '') + '><summary>' + T('rpl.actions') + ' (' + num(30) + ')</summary><div class="in"><div class="rb-fade"><ol class="rb-actions">' +
          acts.map(function (a) { return '<li>' + a + '</li>'; }).join('') + '</ol></div></div></details>';
        body += '<div class="na-card"><h3>' + T('rpl.errors') + '</h3><p class="na-sku" style="margin:0"><bdi dir="ltr">POST /api/admin/orders/:id/send 500</bdi></p></div>';
      } else {
        body += '<div class="na-card"><h3>' + T('rpl.errors') + '</h3><p style="margin:0">' + T('rpl.errors.none') + '</p></div>';
      }
      body += '<p class="muted small rb-ro">' + T('rpl.readOnly') + '</p><p class="muted small rb-ro">' + (r.st === 'fixed' ? T('rpl.deleteOn', { when: '٦ مارس ٢٠٢٧' }) : T('rep.fold.keep', { days: num(90) })) + '</p>';
      foot = '';
    } else {
      foot = r.st === 'answered' || r.st === 'fixed' ? '<div class="na-actions"><button type="button" class="btn">' + T('rep.again') + '</button></div>' : '';
    }
    return head + '<div class="na-panel-body">' + body + '</div>' + foot;
  }
  function panel(n, mgmt) {
    $$('#rb-panel, #rb-scrim').forEach(function (e) { e.remove(); });
    var sc = document.createElement('div'); sc.id = 'rb-scrim'; sc.className = 'na-scrim na-panel-scrim'; sc.setAttribute('data-rb', '');
    var el = document.createElement('aside'); el.id = 'rb-panel'; el.className = 'na-panel rb-panel'; el.setAttribute('data-rb', ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'rb-ph');
    el.innerHTML = panelInner(R[n], mgmt);
    document.body.append(sc, el); document.body.classList.add('na-panel-open');
    return el;
  }
  // ruling 4: the job panel with the report icon in its head, next to its ✕ (also the source of the sample picture)
  function jobPanel(withIcon) {
    $$('#rb-panel, #rb-scrim').forEach(function (e) { e.remove(); });
    var sc = document.createElement('div'); sc.id = 'rb-scrim'; sc.className = 'na-scrim na-panel-scrim'; sc.setAttribute('data-rb', '');
    var el = document.createElement('aside'); el.id = 'rb-panel'; el.className = 'na-panel rb-panel'; el.setAttribute('data-rb', ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'rb-ph');
    el.innerHTML = '<header class="na-panel-head"><div class="na-job-h"><h2 id="rb-ph"><bdi dir="ltr">POD-1007</bdi></h2></div><div class="rb-hbtns">' +
      (withIcon ? '<button type="button" class="btn btn-sm rb-rep rb-rep-head" aria-label="' + esc(T('sh.report')) + '">' + I.report + '</button>' : '') +
      '<button type="button" class="btn btn-sm na-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button></div></header>' +
      '<div class="na-panel-body"><div class="na-card">' + dl([[window.POD.t('fin.hp.product') || 'المنتج', 'كوب أبيض'], ['الكمية', num(24)], ['المطبعة / الورشة', 'مطبعة الأمل']]) + '</div></div>' +
      '<div class="na-actions"><button type="button" class="btn btn-primary">ابعت للمطبعة</button></div>';
    document.body.append(sc, el); document.body.classList.add('na-panel-open');
    return el;
  }

  // ---------- «اليوم» of Management ----------
  function todayCard() {
    var needs = $('#tab-today .na-needs'); if (!needs) throw new Error('no needs');
    var none = $('[data-need-none]', needs); if (none) none.remove();
    var c = document.createElement('button'); c.type = 'button'; c.className = 'na-need urgent'; c.setAttribute('data-rb', '');
    c.innerHTML = '<span class="n">' + num(3) + '</span><b>' + T('rpl.today.title') + '</b><small>' + pl('rpl.today.open', 3) + '<br>' + pl('rpl.today.stop', 1) + '</small>';
    needs.prepend(c);
    $$('#tab-today .na-allgood, #tab-today .na-quiet').forEach(function (e) { e.hidden = true; });
    c.scrollIntoView({ block: 'center' });
    return c;
  }

  // ---------- the side menu on a computer ----------
  function side(o) {
    o = o || {};
    var nav = $('#na-nav'); var me = $('#me-menu');
    $$('#na-side .na-link.on, #na-side .na-link.active').forEach(function (l) { l.classList.remove('on', 'active'); });
    var mine = mkLink(['data-go', 'myreports'], I.mine, T('sh.myReports'), o.news ? num(o.news) : '');
    mine.style.margin = '0 8px'; mine.style.width = 'calc(100% - 16px)';
    me.before(mine);
    if (o.mgmt) {
      var act = $('[data-tab="activity"]', nav);
      var l = mkLink(['data-tab', 'reports'], I.report, T('sh.reportsAll'), num(3)); l.hidden = false; act.after(l);
      if (o.on) l.classList.add('on');
      nav.scrollTop = nav.scrollHeight;
    }
    if (o.onMine) mine.classList.add('on');
  }

  window.RB = { T: T, num: num, setPic: function (u) { PIC = u; }, top: top, sheet: sheet, form: form, mineEmpty: mineEmpty, mineList: mineList, mgmtList: mgmtList, panel: panel, jobPanel: jobPanel, todayCard: todayCard, side: side, R: R };
})();
