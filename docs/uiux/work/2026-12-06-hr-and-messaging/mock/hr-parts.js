// hr- lot (#384 A): the parts drawn over today's real dashboard (a local copy, signed in with made-up accounts).
// Words come only from hr-words.js (generated from ux-spec-a.md section 4) by key; keys that exist on the site today come from the site.
// Sample people are made up. Everything it adds carries data-hr so the checks know it. No code for the site.
(function () {
  var W = window.RW;
  var X = { 'sh.report': 'بلّغ الفريق التقني' }; // the report button of #386 (accepted wording)
  var D = '٠١٢٣٤٥٦٧٨٩';
  function num(n) { return String(n).replace(/\d/g, function (c) { return D[c]; }); }
  function T(k, v) {
    var w = W[k], s;
    if (w) s = w.ar; else if (X[k]) s = X[k]; else { s = window.POD.t(k); if (!s || s === k) throw new Error('missing word ' + k); }
    for (var x in (v || {})) s = s.split('{' + x + '}').join(v[x]);
    // «لـ{name}» is written with a tatweel in the spec; a build joins it («لليلى», «لحسن»), so the pictures do too
    return s.replace(/لـ(<bdi>)?(?=[\u0621-\u064A])/g, '$1ل');
  }
  function pl(base, n) { return T(base + '.' + (n === 1 ? 'one' : n === 2 ? 'two' : n <= 10 ? 'few' : 'many'), { n: num(n) }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(v) { return num(String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')) + ' ج.م.'; }
  var DM = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  var DMY = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  var WD = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', timeZone: 'UTC' });
  var MY = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  function dm(iso) { return DM.format(new Date(iso + 'T12:00:00Z')); }
  // «من ١٣ لـ ١٧ ديسمبر»: the first day without its month when both are in one month
  function rng(a, b) { var da = dm(a), db = dm(b); return a.slice(0, 7) === b.slice(0, 7) ? [da.split(' ')[0], db] : [da, db]; }
  function dmy(iso) { return DMY.format(new Date(iso + 'T12:00:00Z')); }
  // "١٣ لـ ١٧ ديسمبر" is built by the spec's own pattern «من {from} لـ {to}»: from and to are day-and-month
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var I = {
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M12 8v3.5M12 14v.01"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
    go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 010 6.4M18 14.8c2 .6 3.2 2.3 3.5 5.2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
  };

  // ---------- sample people (made up; the protected Management account appears by role only) ----------
  var PP = {
    laila: { k: 'laila', n: 'ليلى', ini: 'ل', job: 'مسؤولة التشغيل', c: 'full', login: true, start: '2026-04-06', since: '٨ شهور', pay: ['monthly', 9000], mgr: 'الإدارة', phone: '٠١٠٠٠٠٠٠٠٠٠٠', doc: 19,
      nid: ['٢٩', '٤٥'], birth: '1992-03-14', addr: '٣ شارع الجمهورية، المنصورة', em: ['ماجد', '٠١٠٠٠٠٠٠٠٠٠١'] },
    samir: { k: 'samir', n: 'سمير', ini: 'س', job: 'مصمم جرافيك', c: 'part', login: true, start: '2026-06-01', since: '٦ شهور', pay: ['monthly', 4500], mgr: 'ليلى', off: '2026-12-10' },
    hassan: { k: 'hassan', n: 'حسن', ini: 'ح', job: 'تعبئة وتغليف', c: 'daily', login: false, start: '2026-03-01', since: '٩ شهور', pay: ['daily', 250], mgr: 'ليلى', phone: '٠١٠٠٠٠٠٠٠٠٠٢' },
    iman: { k: 'iman', n: 'إيمان', ini: 'إ', job: 'أمينة مخزن', c: 'trial', login: true, start: '2026-11-15', since: 'شهر واحد', pay: ['monthly', 5000], mgr: 'ليلى', doc: 12 },
    mgmt: { k: 'mgmt', n: 'الإدارة', ini: 'ا', job: '', c: null, login: true, prot: true },
    manal: { k: 'manal', n: 'منال', ini: 'م', job: 'مصممة', c: 'part', login: false, left: '2026-11-30' }
  };
  function plDays(n) { return T('hr.days.' + (n === 1 ? 'one' : n === 2 ? 'two' : n <= 10 ? 'few' : 'many'), { n: num(n) }); }
  function kindWord(k) { return T('hr.lv.' + k); }
  function ctag(p) { return p.c ? '<span class="na-tag">' + T('hr.contract.' + p.c) + '</span>' : ''; }
  function loginTag(p, always) { return p.login ? (always ? '<span class="na-tag">' + T('hr.row.login') + '</span>' : '') : '<span class="na-tag">' + T('hr.row.noLogin') + '</span>'; }

  // ---------- the top bar ----------
  function top(o) {
    $$('.hr-rep').forEach(function (e) { e.remove(); });
    var sp = $('#na-top .na-spacer');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-sm hr-rep'; b.setAttribute('data-hr', ''); b.setAttribute('aria-label', T('sh.report'));
    b.innerHTML = I.report + '<span class="hr-rep-t">' + T('sh.report') + '</span>';
    sp.after(b);
    // the signed-in test account's name is changed to an invented one (no real team names in the pictures)
    $$('#na-side *, #me-menu *').forEach(function (e) {
      if (e.children.length) return;
      var t = e.textContent.trim();
      if (t === 'سلمى') e.textContent = 'هدى';
      else if (t === 'منى') e.textContent = 'ليلى';
      else if (t === 'س' && e.classList.contains('na-avatar')) e.textContent = 'ه';
      else if (t === 'م' && e.classList.contains('na-avatar')) e.textContent = 'ل';
    });
    var q = $('#na-q'); if (q && window.innerWidth < 1000) q.placeholder = window.POD.t('sh.searchShort');
  }
  function hello(name) { var h = $('#tab-today .na-hello h1'); if (h) h.textContent = 'أهلًا، ' + name; }

  // ---------- a sheet (dialog.fin-dlg.fin-sheet) ----------
  function frame(o) {
    $$('dialog.hr-dlg').forEach(function (d) { d.remove(); });
    var d = document.createElement('dialog');
    d.className = 'fin-dlg fin-sheet hr-dlg' + (o.bottom ? ' hr-bottom' : ''); d.setAttribute('data-hr', ''); d.setAttribute('aria-labelledby', 'hr-h');
    var head = o.head || '<header class="fin-sheet-head plain"><div class="fin-sheet-h"><h2 id="hr-h">' + o.title + '</h2></div><button type="button" class="btn btn-sm fin-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button></header>';
    d.innerHTML = head + (o.tabs || '') + '<div class="fin-sheet-body">' + o.body + '</div><footer class="fin-sheet-acts">' + (o.acts || '') + '</footer>';
    document.body.appendChild(d); d.showModal();
    $$('textarea', d).forEach(function (ta) { ta.style.height = Math.max(88, ta.scrollHeight + 2) + 'px'; });
    return d;
  }
  function xBtn() { return '<button type="button" class="btn btn-sm fin-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button>'; }
  function closeActs() { return '<button type="button" class="btn">' + T('bk.close') + '</button>'; }
  function saveActs() { return '<button type="button" class="btn btn-primary">' + T('bk.save') + '</button><button type="button" class="btn">' + T('bk.close') + '</button>'; }
  function personHead(p, edit) {
    var tags = ctag(p) + (p.login ? '<span class="na-tag green">' + T('hr.row.login') + '</span>' : '<span class="na-tag">' + T('hr.row.noLogin') + '</span>') + (p.prot ? '<span class="na-tag blue">' + T('hr.row.protected') + '</span>' : '');
    return '<header class="fin-sheet-head"><span class="na-avatar" aria-hidden="true">' + p.ini + '</span><div class="hr-pname"><h2 id="hr-h"><bdi>' + p.n + '</bdi></h2>' + (p.job ? '<small>' + p.job + '</small>' : '') + '</div>' + xBtn() +
      '<div class="hr-headsub">' + tags + (edit ? '<button type="button" class="btn">' + T('hr.p.edit') + '</button>' : '') + '</div></header>';
  }

  // ---------- radio rows ----------
  var rid = 0;
  function radios(name, legend, items, on) {
    return '<fieldset><legend>' + legend + '</legend>' + items.map(function (it) { return '<label><input type="radio" name="' + name + '" value="' + it[0] + '"' + (on === it[0] ? ' checked' : '') + '>' + it[1] + '</label>'; }).join('') + '</fieldset>';
  }
  function field(label, html) { return '<label>' + label + html + '</label>'; }
  function date(label, iso, extra) { return field(label, '<input type="date" value="' + iso + '"' + (extra || '') + '>'); }

  // ---------- A2: add or change a person ----------
  function addForm() {
    var body = '<form class="na-form hr-form" onsubmit="return false">' +
      '<div class="na-card">' + field(T('bk.pr.name'), '<input type="text" value="ريم">') + field(T('bk.pr.job'), '<input type="text" value="مصممة">') + '</div>' +
      '<div class="na-card">' + radios('hrc', T('hr.f.contract'), ['full', 'part', 'daily', 'piece', 'trial'].map(function (k) { return [k, T('hr.contract.' + k)]; }), 'part') + '</div>' +
      '<div class="na-card"><label>' + T('hr.f.payKind') + '<select>' + ['monthly', 'daily', 'piece'].map(function (k) { return '<option' + (k === 'monthly' ? ' selected' : '') + '>' + T('bk.pr.kind.' + k) + '</option>'; }).join('') + '</select></label>' +
      field(T('bk.pr.rate'), '<input type="text" inputmode="numeric" value="' + num(4000) + '">') + '</div>' +
      '<div class="na-card">' + date(T('hr.f.start'), '2026-12-13') +
      '<label>' + T('hr.f.manager') + '<select><option>' + T('hr.f.noManager') + '</option><option selected>ليلى</option></select></label>' +
      field(T('hr.f.phone'), '<input type="text" inputmode="tel" class="hr-ltr-in" value="٠١٠٠٠٠٠٠٠٠٠٣">') +
      '<label>' + T('bk.pr.login') + '<select><option selected>' + T('bk.pr.noLoginOpt') + '</option></select></label></div>' +
      '<details class="na-fold" open><summary>' + T('hr.f.personal') + '</summary><div class="in"><p class="muted small" style="margin:0">' + T('hr.f.personalNote') + '</p>' +
      '<label>' + T('hr.f.nid') + '<input type="text" inputmode="numeric" class="hr-ltr-in" value="٢٩٩٠٣١٥٠١٢٣٤" aria-invalid="true" aria-describedby="hr-e-nid"></label>' +
      '<p class="na-note bad" id="hr-e-nid" role="alert">' + T('hr.e.nid') + '</p>' +
      date(T('hr.f.birth'), '1996-08-02') + field(T('hr.f.address'), '<input type="text" value="٧ شارع البحر، طنطا">') +
      '<div class="hr-two">' + field(T('hr.f.emName'), '<input type="text" value="هدى">') + field(T('hr.f.emPhone'), '<input type="text" inputmode="tel" class="hr-ltr-in" value="٠١٠٠٠٠٠٠٠٠٠٤">') + '</div></div></details></form>';
    return frame({ title: T('hr.f.addTitle'), body: body, acts: saveActs() });
  }

  // ---------- A3 / A4: a person's page (cards) ----------
  function card(h, inner, cls) { return '<div class="na-card hr-card ' + (cls || '') + '">' + (h ? '<h3>' + h + '</h3>' : '') + inner + '</div>'; }
  function dl(rows) { return '<dl class="hr-dl">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>'; }
  function mask(p) { return '<span class="hr-mask" dir="ltr"><span>' + p.nid[0] + '</span><span>••••</span><span>' + p.nid[1] + '</span></span>'; }
  function cardWork(p) {
    return card(T('hr.p.work'), dl([[T('bk.pr.job'), p.job], [T('hr.f.start'), dmy(p.start) + '<small>' + T('hr.p.since', { t: p.since }) + '</small>'], [T('hr.f.manager'), p.mgr || T('hr.f.noManager')]]));
  }
  function cardPersonal(p) {
    return card(T('hr.f.personal'), '<p class="hint">' + T('hr.f.personalNote') + '</p>' + dl([
      [T('hr.f.nid'), mask(p) + '<button type="button" class="btn btn-sm">' + T('hr.p.show') + '</button>'],
      [T('hr.f.birth'), dmy(p.birth)], [T('hr.f.address'), p.addr],
      [T('hr.f.emName'), '<bdi>' + p.em[0] + '</bdi><bdi dir="ltr">' + p.em[1] + '</bdi>']]));
  }
  function cardPay(p) {
    return card(T('hr.p.pay'), dl([[T('hr.f.payKind'), T('bk.pr.kind.' + p.pay[0])], [T('bk.pr.amount'), money(p.pay[1])]]) + '<button type="button" class="btn">' + T('hr.p.openPay') + '</button>');
  }
  function docRow(name, kind, endIso, days, ended) {
    var tag = endIso ? '<span class="na-tag ' + (ended ? 'red' : days <= 30 ? 'amber' : '') + '">' + T(ended ? 'hr.d.ended' : 'hr.d.ends', { d: dm(endIso) }) + '</span>' : '';
    return '<div class="hr-doc"><div class="hr-doc-h"><b>' + name + '</b><small>' + T('hr.d.kind.' + kind) + '</small></div>' + tag +
      '<div class="na-acts"><button type="button" class="btn btn-sm">' + T('hr.d.open') + '</button><button type="button" class="btn btn-sm">' + T('hr.d.remove') + '</button></div></div>';
  }
  function cardDocs(p) {
    return card(T('hr.d.title'), '<p class="hint">' + T('hr.d.hint') + '</p>' +
      docRow('عقد العمل', 'contract', '2026-12-25', 19) + docRow('صورة البطاقة', 'id') + docRow('شهادة دورة', 'cert', '2027-01-20', 45) +
      '<button type="button" class="btn">' + T('hr.d.add') + '</button>');
  }
  function leaveRow(kind, from, to, days, st) {
    var tag = { wait: 'amber', ok: 'green', no: 'red', undone: '' }[st];
    return '<div class="hr-lv-row"><div><b>' + T(kind === 'off' ? 'hr.ap.cardOff' : 'hr.ap.card', { kind: kindWord(kind), from: rng(from, to)[0], to: rng(from, to)[1], days: pl('hr.lv.count', days) }) + '</b></div><span class="na-tag ' + tag + '">' + T('hr.lv.st.' + st) + '</span></div>';
  }
  function cardLeaveFull(p) {
    var nums = '<div class="na-nums three">' +
      '<div class="na-num"><b>' + num(11) + '</b><span>' + T('hr.lv.annual') + '</span><small>' + T('hr.lv.left', { n: num(11), total: num(14) }) + '</small></div>' +
      '<div class="na-num"><b>' + num(0) + '</b><span>' + T('hr.lv.sick') + '</span><small>' + T('hr.lv.takenOnly', { d: plDays(0) }) + '</small></div>' +
      '<div class="na-num"><b>' + num(0) + '</b><span>' + T('hr.lv.casual') + '</span><small>' + T('hr.lv.takenOnly', { d: plDays(0) }) + '</small></div></div>';
    return card(T('hr.lv.title'), nums + '<div class="hr-lv">' + leaveRow('annual', '2026-12-13', '2026-12-17', 5, 'wait') + leaveRow('annual', '2026-11-08', '2026-11-10', 3, 'ok') + '</div>');
  }
  function cardLeaveDaily(p) {
    var nums = '<div class="na-nums one"><div class="na-num"><span>' + T('hr.lv.takenOnly', { d: plDays(4) }) + '</span></div></div>';
    return card(T('hr.lv.title'), nums + '<p class="hint">' + T('hr.lv.dailyNote') + '</p><div class="hr-lv">' +
      leaveRow('off', '2026-12-08', '2026-12-09', 2, 'ok') + leaveRow('off', '2026-10-18', '2026-10-19', 2, 'ok') + '</div>' +
      '<button type="button" class="btn">' + T('hr.lv.record') + '</button>');
  }
  function leaveBtnFor() { return ''; }
  function cardLeaveNoteLogin() { return card(null, '<p style="margin:0" class="na-note">' + T('hr.p.loginNone') + '</p>'); }
  function pageA3(p) {
    var body = cardWork(p) + cardLeaveFull(p) + cardPersonal(p) + cardPay(p) + cardDocs(p) +
      '<div class="hr-foot"><button type="button" class="btn">' + T('hr.lf.btn') + '</button></div>';
    return frame({ head: personHead(p, true), body: body, acts: closeActs() });
  }
  function pageA4(p) {
    var body = cardLeaveNoteLogin() + cardWork(p) + cardLeaveDaily(p) +
      card(T('hr.p.pay'), dl([[T('hr.f.payKind'), T('bk.pr.kind.' + p.pay[0])], [T('bk.pr.amount'), money(p.pay[1])]]) + '<button type="button" class="btn">' + T('hr.p.openPay') + '</button>');
    return frame({ head: personHead(p, true), body: body, acts: closeActs() });
  }
  // recording leave for someone with no login
  function recordForm() {
    var body = '<form class="na-form hr-form" onsubmit="return false"><p class="na-note">' + T('hr.lv.recordNote') + '</p>' +
      '<div class="na-card"><p class="na-note" style="margin:0">' + T('hr.lv.offNote') + '</p>' +
      '<div class="hr-two">' + date(T('hr.lv.from'), '2026-12-20') + date(T('hr.lv.to'), '2026-12-22') + '</div>' +
      '<p class="na-note ok" role="status">' + pl('hr.lv.count', 3) + '</p></div>' +
      '<div class="na-card"><label>' + T('hr.lv.reason') + '<textarea rows="3"></textarea></label><p class="hint">' + T('hr.lv.reasonHint') + '</p></div></form>';
    return frame({ head: '<header class="fin-sheet-head plain"><div class="fin-sheet-h"><h2 id="hr-h">' + T('hr.lv.record').replace(/^\+\s*/, '') + '</h2><span class="muted">حسن</span></div>' + xBtn() + '</header>', body: body, acts: saveActs() });
  }

  // ---------- A5: leave settings ----------
  function settings() {
    var hol = [['عيد الميلاد المجيد', '2027-01-07'], ['عيد الثورة', '2027-01-25'], ['عيد تحرير سيناء', '2027-04-25'], ['عيد العمال', '2027-05-01'], ['عيد ثورة ٣٠ يونيو', '2027-06-30'], ['عيد ثورة ٢٣ يوليو', '2027-07-23'], ['عيد القوات المسلحة', '2027-10-06']];
    var body = '<form class="na-form hr-form" onsubmit="return false">' +
      '<div class="na-card"><h3>' + T('hr.s.days') + '</h3>' +
      '<div class="hr-days"><label><span>' + T('hr.lv.annual') + '</span><input type="text" inputmode="numeric" value="' + num(21) + '"></label></div>' +
      '<div class="hr-days"><label><span>' + T('hr.lv.sick') + '</span><input type="text" inputmode="numeric" value=""></label></div>' +
      '<div class="hr-days"><label><span>' + T('hr.lv.casual') + '</span><input type="text" inputmode="numeric" value=""></label></div>' +
      '<p class="na-note">' + T('hr.s.daysNote') + '</p></div>' +
      '<div class="na-card">' + radios('hrj', T('hr.s.join'), [['m', T('hr.s.join.month')], ['f', T('hr.s.join.full')]], 'm') + '</div>' +
      '<div class="na-card">' + radios('hre', T('hr.s.end'), [['l', T('hr.s.end.lapse')], ['c', T('hr.s.end.carry', { n: '___' })]], 'l') + '</div>' +
      '<div class="na-card">' + radios('hrd', T('hr.s.daily'), [['o', T('hr.s.daily.off')], ['s', T('hr.s.daily.same')]], 'o') + '</div>' +
      '<div class="na-card"><h3>' + T('hr.s.hol') + '</h3><div class="hr-lv">' + hol.map(function (h) {
        return '<div class="hr-lv-row"><div><b>' + h[0] + '</b><small>' + dm(h[1]) + '</small></div><button type="button" class="btn btn-sm" style="min-height:44px">' + T('hr.d.remove') + '</button></div>';
      }).join('') + '</div><button type="button" class="btn">' + T('hr.s.holAdd') + '</button><p class="na-note">' + T('hr.s.holNote') + '</p></div></form>';
    return frame({ title: T('hr.s.title'), body: body, acts: saveActs() });
  }

  // ---------- the own sheet (tabs) ----------
  function tabs(on) {
    return '<div class="hr-tabs"><div class="na-chips" role="tablist">' + [['slips', 'hr.my.tab.slips'], ['leave', 'hr.my.tab.leave'], ['file', 'hr.my.tab.file']].map(function (t) {
      return '<button type="button" role="tab" class="na-chip' + (on === t[0] ? ' on' : '') + '" aria-selected="' + (on === t[0]) + '">' + T(t[1]) + '</button>';
    }).join('') + '</div></div>';
  }
  function ownLeave(friday) {
    var from = friday ? '2026-12-24' : '2026-12-13', to = friday ? '2026-12-27' : '2026-12-17', n = friday ? 3 : 5;
    var nums = '<div class="na-nums three">' +
      '<div class="na-num"><b>' + num(11) + '</b><span>' + T('hr.lv.annual') + '</span><small>' + T('hr.lv.left', { n: num(11), total: num(14) }) + '</small></div>' +
      '<div class="na-num"><b>' + num(0) + '</b><span>' + T('hr.lv.sick') + '</span><small>' + T('hr.lv.takenOnly', { d: plDays(0) }) + '</small></div>' +
      '<div class="na-num"><b>' + num(0) + '</b><span>' + T('hr.lv.casual') + '</span><small>' + T('hr.lv.takenOnly', { d: plDays(0) }) + '</small></div></div>';
    var form = '<form class="na-form hr-form" onsubmit="return false"><div class="na-card"><h3>' + T('hr.lv.ask') + '</h3>' +
      radios('hrk', T('hr.lv.kind'), ['annual', 'sick', 'casual'].map(function (k) { return [k, kindWord(k)]; }), 'annual') +
      '<div class="hr-two">' + date(T('hr.lv.from'), from) + date(T('hr.lv.to'), to) + '</div>' +
      '<p class="na-note ok" role="status"><b>' + pl('hr.lv.count', n) + '</b>' + (friday ? '<br>' + T('hr.lv.fridayOut') : '') + '</p>' +
      '<label>' + T('hr.lv.reason') + '<textarea rows="3"></textarea></label><p class="hint">' + T('hr.lv.reasonHint') + '</p>' +
      '<button type="button" class="btn btn-primary">' + T('hr.lv.send') + '</button></div></form>';
    var mine = card(T('hr.lv.mineList'), '<div class="hr-lv">' + leaveRow('annual', '2026-11-08', '2026-11-10', 3, 'ok') + '</div>');
    return nums + form + mine;
  }
  function ownLeaveOverlap() {
    var nums = '<div class="na-nums three">' +
      '<div class="na-num"><b>' + num(11) + '</b><span>' + T('hr.lv.annual') + '</span><small>' + T('hr.lv.left', { n: num(11), total: num(14) }) + '</small></div>' +
      '<div class="na-num"><b>' + num(0) + '</b><span>' + T('hr.lv.sick') + '</span><small>' + T('hr.lv.takenOnly', { d: plDays(0) }) + '</small></div>' +
      '<div class="na-num"><b>' + num(0) + '</b><span>' + T('hr.lv.casual') + '</span><small>' + T('hr.lv.takenOnly', { d: plDays(0) }) + '</small></div></div>';
    var form = '<form class="na-form hr-form" onsubmit="return false"><div class="na-card"><h3>' + T('hr.lv.ask') + '</h3>' +
      radios('hrk', T('hr.lv.kind'), ['annual', 'sick', 'casual'].map(function (k) { return [k, kindWord(k)]; }), 'annual') +
      '<div class="hr-two">' + date(T('hr.lv.from'), '2026-12-14') + date(T('hr.lv.to'), '2026-12-15') + '</div>' +
      '<p class="na-note warn" role="alert">' + T('hr.lv.e.overlap') + '</p>' +
      '<button type="button" class="btn btn-primary" disabled>' + T('hr.lv.send') + '</button></div></form>';
    return nums + form;
  }
  function ownSheet(tab, o) {
    o = o || {};
    var body = tab === 'leave' ? (o.overlap ? ownLeaveOverlap() : ownLeave(o.friday)) : ownFile();
    return frame({ title: T('bk.my.slips'), tabs: tabs(tab), body: body, acts: closeActs() });
  }
  function ownFile() {
    var p = PP.laila;
    return card(null, dl([[T('bk.pr.name'), p.n], [T('bk.pr.job'), p.job], [T('hr.f.manager'), p.mgr], [T('hr.f.start'), dmy(p.start)], [T('hr.f.contract'), T('hr.contract.full')],
      [T('hr.f.nid'), mask(p)], [T('hr.f.address'), T('hr.my.file.addr')]])) +
      card(T('hr.my.file.docs'), '<div class="hr-lv"><div class="hr-lv-row"><div><b>عقد العمل</b><small>' + T('hr.d.kind.contract') + '</small></div><span class="na-tag amber">' + T('hr.d.ends', { d: dm('2026-12-25') }) + '</span></div>' +
      '<div class="hr-lv-row"><div><b>صورة البطاقة</b><small>' + T('hr.d.kind.id') + '</small></div></div>' +
      '<div class="hr-lv-row"><div><b>شهادة دورة</b><small>' + T('hr.d.kind.cert') + '</small></div><span class="na-tag">' + T('hr.d.ends', { d: dm('2027-01-20') }) + '</span></div></div>') +
      '<p class="na-note">' + T('hr.my.file.note') + '</p>';
  }
  function myCard() {
    var host = $('[data-bk-today-slips]'); host.hidden = false; var par = host.parentElement; par.hidden = false;
    host.innerHTML = '<button type="button" class="na-card bk-mycard" data-hr><b>💵 ' + T('bk.my.slips') + '</b><span>' + T('bk.my.slipLast', { month: 'ديسمبر ٢٠٢٦', v: money(9000) }) + '</span><small class="hr-new">' + T('hr.my.newOk', { from: rng('2026-12-13', '2026-12-17')[0], to: rng('2026-12-13', '2026-12-17')[1] }) + '</small></button>';
    hello('ليلى');
    $$('#tab-today .na-card.tn-card').forEach(function (e) { e.hidden = true; });
  }

  // ---------- A1 / A13: «الموظفين» ----------
  function stage(titleText, html) {
    $$('#dash > section[id^="tab-"]').forEach(function (s) { s.hidden = true; });
    $$('#tab-hr').forEach(function (e) { e.remove(); });
    $('#dash-title').textContent = titleText; $('#dash').setAttribute('data-screen', 'hr');
    var sec = document.createElement('section'); sec.id = 'tab-hr'; sec.setAttribute('data-hr', ''); sec.innerHTML = html;
    $('#dash > .page-head').after(sec);
    $$('.na-bottom button.on').forEach(function (b) { b.classList.remove('on'); });
    var m = $('.na-bottom [data-more]'); if (m) m.classList.add('on');
    return sec;
  }
  function chipsStrip(on, strip) {
    var list = [['all', T('hr.chip.all', { n: num(5) }), 5], ['off', T('hr.chip.off', { n: num(1) }), 1], ['docs', T('hr.chip.docs', { n: num(2) }), 2], ['left', T('hr.chip.left', { n: num(1) }), 1]];
    return '<div class="na-chips' + (strip ? ' strip' : '') + '" role="group">' + list.map(function (c) {
      var parts = c[1].replace(/\s*[٠-٩]+$/, ''); var n = c[2];
      return '<button type="button" class="na-chip' + (c[0] === on ? ' on' : '') + '" aria-pressed="' + (c[0] === on) + '">' + parts + '<small>' + num(n) + '</small></button>';
    }).join('') + '</div>';
  }
  function viewChips(on) {
    return '<div class="na-chips" role="group">' + [['list', T('hr.view.list')], ['cal', T('hr.view.cal')]].map(function (c) {
      return '<button type="button" class="na-chip' + (c[0] === on ? ' on' : '') + '" aria-pressed="' + (c[0] === on) + '">' + c[1] + '</button>';
    }).join('') + '</div>';
  }
  function searchBox(val) {
    return '<div class="na-search">' + I.search + '<input type="search" value="' + esc(val || '') + '" placeholder="' + esc(T('hr.search')) + '" aria-label="' + esc(T('hr.search')) + '"></div>';
  }
  function row(p, o) {
    o = o || {};
    var line = '';
    if (p.left) line = '<span class="na-tag">' + T('hr.row.left', { d: dm(p.left) }) + '</span>';
    else if (p.off) line = '<span class="na-tag blue">' + T('hr.row.offUntil', { d: dm(p.off) }) + '</span>';
    else if (p.doc) line = '<span class="na-tag amber">' + pl('hr.row.docSoon', p.doc) + '</span>';
    var tags = (p.prot ? '<span class="na-tag blue">' + T('hr.row.protected') + '</span>' : ctag(p) + (p.login ? '' : '<span class="na-tag">' + T('hr.row.noLogin') + '</span>'));
    return '<button type="button" class="na-row st-row hr-row' + (o.open ? ' is-open' : '') + (p.left ? ' is-off' : '') + '"><span class="na-avatar" aria-hidden="true">' + p.ini + '</span><span class="hr-main"><b><bdi>' + p.n + '</bdi></b>' +
      (p.job ? '<small>' + p.job + '</small>' : '') + '<span class="hr-tags">' + tags + line + '</span></span><span class="hr-chev">' + I.go + '</span></button>';
  }
  function listBlock(o) {
    o = o || {};
    var people = [PP.laila, PP.samir, PP.hassan, PP.iman, PP.mgmt];
    return '<div class="na-list st-list" style="margin:0">' + people.map(function (p) { return row(p, { open: o.open === p.k }); }).join('') + '</div>' +
      '<details class="na-fold hr-lefts"><summary>' + T('hr.lf.fold') + '<small>' + num(1) + '</small></summary><div class="na-list">' + row(PP.manal) + '</div></details>';
  }
  function listPage(o) {
    o = o || {};
    var html = '<p class="hr-lead">' + T('hr.help') + '</p><div class="hr-tools">' + searchBox(o.q) +
      '<div class="na-toolbar">' + viewChips('list') + '<button type="button" class="btn btn-primary na-main">' + I.plus.replace('<svg', '<svg style="display:none"') + T('hr.add') + '</button></div>' +
      chipsStrip('all', true) + '</div>' +
      '<p class="hr-count"><span>' + pl('hr.count', 5) + '</span><button type="button" class="btn">' + T('hr.settingsBtn') + '</button></p>' + listBlock();
    return stage(T('hr.title'), html);
  }

  // ---------- A9: the calendar, phone ----------
  var WK = ['أح', 'اث', 'ثل', 'رب', 'خم', 'جم', 'سب'];
  function calPhone(o) {
    o = o || {};
    var ym = o.jan ? '2027-01' : '2026-12', first = o.jan ? 3 : 6, chosen = o.jan ? 7 : 8, todayD = o.jan ? 0 : 6;
    var hols = o.jan ? HOLS['2027-01'] : {};
    var offDays = o.jan ? {} : { 6: 1, 7: 1, 8: 2, 9: 2, 10: 1 };
    var days = []; for (var i = first; i < first + 7; i++) days.push(i);
    var strip = '<div class="na-week" role="listbox" aria-label="' + esc(T('hr.cal.title')) + '">' + days.map(function (d) {
      var iso = ym + '-' + (d < 10 ? '0' + d : d), dow = new Date(iso + 'T12:00:00Z').getUTCDay();
      var cnt = offDays[d], hol = hols[d];
      return '<button type="button" role="option" class="' + (dow === 5 ? 'shade ' : '') + (hol ? 'shade hol ' : '') + (d === todayD ? 'today' : '') + '" aria-selected="' + (d === chosen) + '" aria-label="' + esc(WD.format(new Date(iso + 'T12:00:00Z')) + ' ' + num(d) + (cnt ? '، ' + (cnt === 1 ? T('hr.cal.off.one') : T('hr.cal.off.two')) : '') + (dow === 5 ? '، ' + T('hr.cal.friday') : '') + (hol ? '، ' + T('hr.cal.holiday', { name: hol }) : '')) + '"><small>' + WK[dow] + '</small><b>' + num(d) + '</b>' + (cnt ? '<span class="dot"></span>' : '') + '</button>';
    }).join('') + '</div>';
    var bar = '<div class="hr-monthbar"><button type="button" class="btn btn-icon" aria-label="' + esc(T('hr.cal.prev')) + '">' + I.right + '</button><b>' + MY.format(new Date(ym + '-15T12:00:00Z')) + '</b><button type="button" class="btn btn-icon" aria-label="' + esc(T('hr.cal.next')) + '">' + I.go + '</button></div>';
    function prow(p, kind, wait) {
      return '<div class="na-row hr-row' + (wait ? ' hr-wait' : '') + '" style="cursor:default"><span class="na-avatar" aria-hidden="true">' + p.ini + '</span><span class="hr-main"><b><bdi>' + p.n + '</bdi></b><small>' + p.job + '</small></span>' +
        '<span class="na-tag ' + (wait ? 'amber dashed' : kind === 'off' ? '' : 'blue') + '">' + (wait ? T('hr.lv.st.wait') + '، ' : '') + kindWord(kind) + '</span></div>';
    }
    var cid = ym + '-0' + chosen;
    var legend = T('hr.cal.legend').split('، ');
    var leg = '<ul class="hr-legend" aria-label="' + esc(T('hr.cal.legend')) + '"><li><span class="hr-sw fri"></span>' + legend[5] + '</li><li><span class="hr-sw hol"></span>' + legend[6] + '</li></ul>';
    var list = o.jan ?
      '<p class="na-note">' + T('hr.cal.holiday', { name: '<bdi>' + hols[7] + '</bdi>' }) + '</p><div class="na-empty"><b>' + T('hr.cal.none') + '</b></div>' :
      '<p class="hr-group">' + T('hr.cal.off.two') + '</p><div class="na-list">' + prow(PP.samir, 'annual') + prow(PP.hassan, 'off') + '</div>' +
      '<p class="hr-group">' + T('hr.cal.waiting') + ' (' + num(1) + ')</p><div class="na-list">' + prow(PP.iman, 'casual', true) + '</div>';
    var html = '<div class="hr-tools"><div class="na-toolbar">' + viewChips('cal') + '</div></div>' + bar + strip + leg +
      '<p class="hr-daytitle">' + WD.format(new Date(cid + 'T12:00:00Z')) + ' ' + dm(cid) + '</p>' + list;
    return stage(T('hr.title'), html);
  }

  var LEAVES = {
    '2026-12': [['samir', 'annual', 3, 10, false], ['hassan', 'off', 8, 9, false], ['iman', 'casual', 8, 9, true], ['laila', 'annual', 13, 17, true]],
    '2027-01': [['samir', 'annual', 12, 14, false], ['hassan', 'off', 20, 20, false], ['iman', 'sick', 26, 27, false], ['laila', 'annual', 17, 21, false]]
  };
  var HOLS = { '2027-01': { 7: 'عيد الميلاد المجيد', 25: 'عيد الثورة' } };
  function monthGrid(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var letter = { annual: 'س', sick: 'م', casual: 'ع', off: 'ج' };
    var today = ym === '2026-12' ? 6 : 0;
    function cells(head) {
      var h = '';
      for (var d = 1; d <= n; d++) {
        var dow = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay(), hol = (HOLS[ym] || {})[d];
        var sh = dow === 5 || hol;
        var title = hol ? T('hr.cal.holiday', { name: hol }) : dow === 5 ? T('hr.cal.friday') : '';
        h += '<div class="nm-c' + (sh ? ' shade' : '') + (hol ? ' hol' : '') + (d === today ? ' today' : '') + '" style="grid-column:' + (d + 1) + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + (head ? '<span>' + num(d) + '</span>' : '') + '</div>';
      }
      return h;
    }
    var rows = '<div class="nm-row nm-head" style="--days:' + n + '"><div class="nm-name">' + T('bk.pr.name') + '</div>' + cells(true) + '</div>';
    var ppl = [PP.laila, PP.samir, PP.hassan, PP.iman, PP.mgmt];
    ppl.forEach(function (p) {
      var bars = (LEAVES[ym] || []).filter(function (l) { return l[0] === p.k; }).map(function (l) {
        var label = (l[4] ? T('hr.lv.st.wait') + '، ' : '') + kindWord(l[1]) + '، ' + dm(ym + '-' + (l[2] < 10 ? '0' + l[2] : l[2])) + ' – ' + dm(ym + '-' + (l[3] < 10 ? '0' + l[3] : l[3]));
        return '<span class="nm-bar ' + l[1] + (l[4] ? ' wait' : '') + '" style="grid-column:' + (l[2] + 1) + ' / span ' + (l[3] - l[2] + 1) + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + letter[l[1]] + '</span>';
      }).join('');
      rows += '<div class="nm-row" style="--days:' + n + '"><div class="nm-name"><span class="na-avatar" aria-hidden="true">' + p.ini + '</span><b><bdi>' + p.n + '</bdi></b></div>' + cells(false) + bars + '</div>';
    });
    var legend = T('hr.cal.legend').split('، ');
    var cls = ['annual', 'sick', 'casual', 'off', 'wait', 'fri', 'hol'], lt = ['س', 'م', 'ع', 'ج', '', '', ''];
    var leg = '<ul class="hr-legend" aria-label="' + esc(T('hr.cal.legend')) + '">' + legend.map(function (l, i) { return '<li><span class="hr-sw ' + cls[i] + '">' + lt[i] + '</span>' + l + '</li>'; }).join('') + '</ul>';
    return { grid: '<div class="na-card na-month"><div class="nm-scroll" tabindex="0" role="region" aria-label="' + esc(T('hr.cal.title')) + '"><div class="nm-grid">' + rows + '</div></div></div>', legend: leg, label: MY.format(new Date(Date.UTC(y, m - 1, 15))) };
  }
  function calDesk(ym) {
    var g = monthGrid(ym || '2026-12');
    var html = '<div class="hr-calwrap"><div class="hr-calbar">' + viewChips('cal') + '<span class="grow"></span>' +
      '<button type="button" class="btn btn-icon" aria-label="' + esc(T('hr.cal.prev')) + '" style="min-width:44px">' + I.right + '</button><b style="min-width:110px;text-align:center">' + g.label + '</b>' +
      '<button type="button" class="btn btn-icon" aria-label="' + esc(T('hr.cal.next')) + '" style="min-width:44px">' + I.go + '</button><button type="button" class="btn">' + T('hr.cal.today') + '</button></div>' +
      g.grid + g.legend + '</div>';
    return stage(T('hr.title'), html);
  }

  // ---------- A13: list with a person beside it ----------
  function deskPage(p) {
    var phead = '<div class="hr-phead"><span class="na-avatar" aria-hidden="true">' + p.ini + '</span><div class="hr-pname"><h2><bdi>' + p.n + '</bdi></h2><small>' + p.job + '</small></div><button type="button" class="btn">' + T('hr.p.edit') + '</button>' +
      '<div class="hr-ptags">' + ctag(p) + '<span class="na-tag green">' + T('hr.row.login') + '</span></div></div>';
    var grid = '<div class="hr-pgrid">' + cardWork(p) + cardLeaveFull(p) + cardPersonal(p) + cardPay(p) + '<div class="wide">' + cardDocs(p) + '</div></div>' +
      '<div class="hr-foot"><button type="button" class="btn">' + T('hr.lf.btn') + '</button></div>';
    return '<aside class="hr-page" data-hr>' + phead + grid + '</aside>';
  }
  function deskList() {
    var html = '<div class="hr-tools" style="grid-template-columns:minmax(0,1fr) auto auto auto;align-items:center">' + searchBox() + chipsStrip('all') + viewChips('list') + '<button type="button" class="btn btn-primary na-main">' + T('hr.add') + '</button></div>' +
      '<div class="hr-count"><span>' + pl('hr.count', 5) + '</span><button type="button" class="btn">' + T('hr.settingsBtn') + '</button></div>' +
      '<div class="hr-cols"><div style="display:grid;gap:12px;min-width:0">' + listBlock({ open: 'laila' }) + '</div>' + deskPage(PP.laila) + '</div>';
    return stage(T('hr.title'), html);
  }
  function side() {
    var nav = $('#na-nav'); var st = $('[data-tab="staff"]', nav);
    $$('#na-side .na-link.on, #na-side .na-link.active').forEach(function (l) { l.classList.remove('on', 'active'); });
    var b = document.createElement('button'); b.type = 'button'; b.className = 'na-link on'; b.setAttribute('data-hr', ''); b.setAttribute('data-tab', 'hr');
    b.innerHTML = I.team + '<span>' + T('hr.menu') + '</span>';
    st.after(b);
    var act = $('[data-tab="staff"]', nav); nav.scrollTop = nav.scrollHeight;
  }
  // phone: «المزيد» with the new entry
  function more() {
    var s = $('#na-sheet'); var st = $('[data-tab="staff"], [data-go="staff"]', s);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'na-link'; b.setAttribute('data-hr', ''); b.setAttribute('data-go', 'hr');
    b.innerHTML = I.team + '<span>' + T('hr.menu') + '</span>';
    if (st) st.after(b); else s.appendChild(b);
    s.scrollTop = s.scrollHeight;
  }

  // ---------- A7 / A8: approvals ----------
  function approvals(o) {
    o = o || {};
    $$('#dash > section[id^="tab-"]').forEach(function (s) { s.hidden = true; });
    var sec = $('#tab-approvals'); sec.hidden = false; sec.setAttribute('data-hr', '');
    $('#dash-title').textContent = window.POD.t('sh.approvals'); $('#dash').setAttribute('data-screen', 'approvals');
    $$('.na-bottom button.on').forEach(function (b) { b.classList.remove('on'); });
    var mo = $('.na-bottom [data-more]'); if (mo) mo.classList.add('on');
    var chips = $('.apv-toolbar .na-chips');
    var allLabel = chips.firstElementChild.firstChild.textContent;
    chips.innerHTML = '<button type="button" class="na-chip on" aria-pressed="true">' + allLabel + '<small>' + num(2) + '</small></button>' +
      '<button type="button" class="na-chip" aria-pressed="false">' + T('hr.ap.group') + '<small>' + num(2) + '</small></button>';
    $$('.apv-empty').forEach(function (e) { e.hidden = true; });
    var team = $('[data-apv-sec="team"]'); team.hidden = false;
    function mk(name, job, when, kind, from, to, n, extra, refuse) {
      var r = rng(from, to);
      return '<article class="na-card apv-card hr-apv"><div class="apv-head"><span class="na-tag blue">' + T('hr.ap.group') + '</span><b><bdi>' + name + '</bdi></b><span class="apv-role">' + job + '</span><span class="apv-when">' + dm(when) + '</span></div>' +
      '<div class="apv-body"><p class="apv-sum">' + T('hr.ap.card', { kind: kindWord(kind), from: r[0], to: r[1], days: pl('hr.lv.count', n) }) + '</p>' + extra + '</div>' +
      (refuse ? '<div class="hr-ask" role="group" aria-labelledby="hr-ask-t"><h4 id="hr-ask-t">' + T('hr.ap.rejectTitle') + '</h4><p>' + T('hr.ap.rejectText', { name: '<bdi>' + name + '</bdi>' }) + '</p>' +
        '<input type="text" placeholder="' + esc(T('apv.noteAny')) + '" aria-label="' + esc(T('apv.noteAny')) + '"><div class="acts"><button type="button" class="btn">' + T('apv.reject') + '</button><button type="button" class="btn">' + T('bk.close') + '</button></div></div>'
        : '<div class="apv-decide"><button type="button" class="btn btn-primary">' + T('apv.approve') + '</button><button type="button" class="btn">' + T('apv.reject') + '</button></div>') + '</article>';
    }
    // oldest first: the storekeeper's casual leave (5 Dec), then the Operations lead's annual leave (6 Dec); the refusal asks inside the Operations lead's card
    var card = mk('إيمان', PP.iman.job, '2026-12-05', 'casual', '2026-12-08', '2026-12-09', 2, '<p class="na-note">' + T('hr.lv.clash', { names: '<bdi>سمير</bdi>، <bdi>حسن</bdi>' }) + '</p>', false) +
      mk('ليلى', PP.laila.job, '2026-12-06', 'annual', '2026-12-13', '2026-12-17', 5, '<p class="apv-detail">' + T('hr.ap.after', { d: plDays(6) }) + '</p><p class="na-note">' + T('hr.ap.noneOff') + '</p>', !!o.refuse);
    team.innerHTML = '<div class="apv-list">' + card + '</div>';
    var fold = $('[data-apv-fold=done]'); if (fold) fold.hidden = false;
    var lead = $('.apv-lead'); if (lead) lead.hidden = false;
    return sec;
  }
  function prepared(o) {
    o = o || {};
    var name = o.nologin ? 'حسن' : 'ليلى';
    var r = o.nologin ? rng('2026-12-20', '2026-12-22') : rng('2026-12-13', '2026-12-17');
    var bn = '<bdi>' + name + '</bdi>';
    var text = o.nologin ? T('hr.ap.waText.okOff', { name: name, from: r[0], to: r[1] }) : T('hr.ap.waText.ok', { name: name, kind: kindWord('annual'), from: r[0], to: r[1] });
    var first = o.nologin ? '<p class="na-note" role="status">' + T('hr.ap.noLogin', { name: bn }) + '</p>' : '<p class="na-note ok" role="status">' + T('hr.ap.notified', { name: bn }) + '</p>';
    var body = first + '<div class="hr-wa" style="display:grid;gap:10px"><h3 style="margin:0;font-size:15px">' + T('hr.ap.waTitle') + '</h3>' +
      (o.nophone ? '<p class="na-note warn" role="status">' + T('hr.ap.waNoPhone', { name: bn }) + '</p>' : '') + '<div class="apv-details">' + text + '</div></div>';
    var acts = o.nophone ? '<button type="button" class="btn btn-primary">' + T('hr.ap.waAddPhone') + '</button><button type="button" class="btn">' + T('hr.ap.waCopy') + '</button><button type="button" class="btn">' + T('hr.ap.waLater') + '</button>' :
      '<button type="button" class="btn btn-whatsapp">' + T('hr.ap.waSend') + '</button><button type="button" class="btn">' + T('hr.ap.waCopy') + '</button><button type="button" class="btn">' + T('hr.ap.waLater') + '</button>';
    return frame({ title: T('hr.ap.done'), body: body, acts: acts, bottom: true });
  }

  // ---------- A10: «اليوم» of Management ----------
  function todayMgmt() {
    hello('هدى');
    var needs = $('#tab-today .na-needs'); var none = $('[data-need-none]', needs); if (none) none.remove();
    var a = document.createElement('button'); a.type = 'button'; a.className = 'na-need urgent'; a.setAttribute('data-hr', '');
    a.innerHTML = '<span class="n">' + num(2) + '</span><b>' + T('sh.n.approvals') + '</b><small>' + T('sh.n.approvalsHint') + '</small>';
    var d = document.createElement('button'); d.type = 'button'; d.className = 'na-need warn'; d.setAttribute('data-hr', '');
    d.innerHTML = '<span class="n">' + num(2) + '</span><b>' + T('hr.td.docs') + '</b><small>' + T('hr.td.docsHint') + '</small>';
    needs.append(a, d);
    var q = document.createElement('p'); q.className = 'na-note hr-quiet'; q.setAttribute('data-hr', ''); q.innerHTML = T('hr.td.off', { names: '<bdi>سمير</bdi>' });
    needs.after(q);
    $$('#tab-today .na-allgood, #tab-today .na-quiet').forEach(function (e) { e.hidden = true; });
    $$('#tab-today .na-card.tn-card').forEach(function (e) { e.hidden = true; });
  }

  // ---------- A11: leaving ----------
  function leaving() {
    var p = PP.samir;
    var body = '<form class="na-form hr-form" onsubmit="return false"><div class="na-card">' + date(T('hr.lf.day'), '2026-12-31') + '</div>' +
      '<div class="na-card"><h3>' + T('hr.lf.holds') + '</h3><div class="hr-holds na-list" style="border:0;border-radius:0">' +
      '<div class="na-row"><span>' + T('hr.lf.adv', { v: '<b>' + money(2000) + '</b>' }) + '</span></div>' +
      '<div class="na-row"><span>' + T('hr.lf.owed', { v: '<b>' + money(350) + '</b>' }) + '</span></div>' +
      '<div class="na-row"><span>' + T('hr.lf.box', { name: '<bdi>' + p.n + '</bdi>' }) + '</span></div>' +
      '<div class="na-row"><span>' + T('hr.lf.places', { places: '<bdi>مخزن التغليف</bdi>' }) + '</span></div></div></div>' +
      '<p class="na-note">' + T('hr.lf.noJobs') + '</p><p class="na-note warn">' + T('hr.lf.what') + '</p></form>';
    return frame({ head: '<header class="fin-sheet-head plain"><div class="fin-sheet-h"><h2 id="hr-h">' + T('hr.lf.title', { name: '<bdi>' + p.n + '</bdi>' }) + '</h2></div>' + xBtn() + '</header>', body: body,
      acts: '<button type="button" class="btn btn-primary">' + T('hr.lf.save') + '</button><button type="button" class="btn">' + T('bk.close') + '</button>' });
  }
  function protectedPage() {
    var p = PP.mgmt;
    var body = '<p class="na-note">' + T('hr.p.protectedNote') + '</p>' +
      '<p class="na-note">' + T('hr.lf.protected') + '</p>';
    return frame({ head: personHead(p, false), body: body, acts: closeActs() });
  }

  window.HR = { T: T, num: num, top: top, addForm: addForm, pageA3: pageA3, pageA4: pageA4, recordForm: recordForm, settings: settings, ownSheet: ownSheet, myCard: myCard, listPage: listPage,
    calPhone: calPhone, calDesk: calDesk, deskList: deskList, side: side, more: more, approvals: approvals, prepared: prepared, todayMgmt: todayMgmt, leaving: leaving, protectedPage: protectedPage, PP: PP };
})();
