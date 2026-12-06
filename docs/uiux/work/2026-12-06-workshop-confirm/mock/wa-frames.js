/* Frames w01 to w06 of the workshop's page. Words come only from wa-words.js (generated from ux-spec.md).
   Sample data below is made up (ux-spec.md section 7); Arabic product, size, day and month names are data, not UI words. */
(function () {
  var q = new URLSearchParams(location.search);
  var L = q.get('lang') === 'en' ? 'en' : 'ar';
  var PART = +(q.get('part') || 1);
  var d = document.documentElement; d.lang = L; d.dir = L === 'ar' ? 'rtl' : 'ltr';
  var AR = L === 'ar';

  function num(n) { n = String(n); return AR ? n.replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }).replace('.', '٫') : n; }
  function T(key, v) {
    var w = window.WK[key]; if (!w) throw new Error('missing word ' + key);
    var s = w[L];
    for (var k in (v || {})) s = s.split('{' + k + '}').join(v[k]);
    return s;
  }
  function plural(base, n) {
    var f = AR ? (n === 1 ? 'one' : n === 2 ? 'two' : n <= 10 ? 'few' : 'many') : (n === 1 ? 'one' : n === 2 ? 'two' : n <= 10 ? 'few' : 'many');
    return T(base + '.' + f, { n: num(n) });
  }
  var WD = { ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
  var MO = { ar: 'ديسمبر', en: 'Dec' };
  function day(iso) { var dt = new Date(iso + 'T12:00:00Z'); return WD[L][dt.getUTCDay()] + ' ' + num(dt.getUTCDate()) + ' ' + MO[L]; }

  var HOUSE = 'مطبعة الأمل';
  var JOBS = {
    J4: { order: 'POD-1043', p: { ar: 'نوت بوك', en: 'Notebooks' }, qty: 30, size: { ar: 'غلاف أزرق، A5', en: 'A5, blue cover' }, method: { ar: 'طباعة', en: 'Printing' }, due: '2026-12-14',
      files: [['POD-1043-cover.pdf', '1.2'], ['POD-1043-inside.pdf', '3.4']] },
    J8: { order: 'POD-1045', p: { ar: 'ستيكرات', en: 'Stickers' }, qty: 200, size: { ar: '٥ سم، شفاف', en: '5 cm, clear' }, method: { ar: 'طباعة وقص', en: 'Printing and cutting' }, due: '2026-12-14',
      files: [['POD-1045-sheet.pdf', '0.8']] },
    J9: { order: 'POD-1046', p: { ar: 'ميداليات', en: 'Keyrings' }, qty: 50, size: { ar: 'مستطيل، أسود', en: 'Rectangle, black' }, method: { ar: 'طباعة', en: 'Printing' }, due: '2026-12-14', files: [['POD-1046-art.pdf', '0.5']] },
    J10: { order: 'POD-1047', p: { ar: 'أكواب', en: 'Mugs' }, qty: 6, size: { ar: '٣٢٥ مل، أبيض', en: '325 ml, white' }, method: { ar: 'طباعة', en: 'Printing' }, due: '2026-12-10', files: [['POD-1047-wrap.pdf', '1.6']] },
    J5: { order: 'POD-1039', p: { ar: 'بوسترات', en: 'Posters' }, qty: 10, size: { ar: 'A3، ورق لامع', en: 'A3, gloss paper' }, method: { ar: 'طباعة', en: 'Printing' }, due: '2026-12-09', files: [['POD-1039-poster.pdf', '4.8']] },
    J6: { order: 'POD-1038', p: { ar: 'أكواب', en: 'Mugs' }, qty: 40, size: { ar: '٣٢٥ مل، أبيض', en: '325 ml, white' }, method: { ar: 'طباعة', en: 'Printing' }, due: '2026-12-09', files: [['POD-1038-wrap.pdf', '2.1']] }
  };
  function pn(j) { return j.p[L]; }

  var ICON = {
    chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    cam: '<svg class="wa-camera" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    check: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    arrow: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true" style="' + (AR ? 'transform:scaleX(-1)' : '') + '"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    x: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    bang: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 5v9M12 18.5v.5"/></svg>'
  };
  var MUG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#eef1f6"/><rect x="24" y="26" width="38" height="44" rx="5" fill="#fff" stroke="#646b7a" stroke-width="3"/><path d="M62 36h8a8 8 0 0 1 0 16h-8" fill="none" stroke="#646b7a" stroke-width="3"/><circle cx="43" cy="48" r="7" fill="#ca3d1a"/></svg>');

  function header() {
    return '<header class="site-header"><div class="inner"><a class="brand" href="#" aria-label="إبداع · ebda3"><img src="../../../../../public/img/logo-' + (AR ? 'ar' : 'en') + '-header.svg" alt="' + (AR ? 'إبداع' : 'ebda3') + '" width="' + (AR ? 61 : 98) + '" height="40"></a>' +
      '<button class="btn btn-sm lang-toggle" type="button">' + T('wk.lang') + '</button></div></header>';
  }
  function hello() { return '<div><h1 class="wa-hello">' + T('wk.hello', { house: HOUSE }) + '</h1><p class="wa-intro">' + T('wk.intro') + '</p></div>'; }
  function steps(cur) { // cur: 1..3 = the step to do now; 4 = all done
    var names = [T('wk.btn.received'), T('wk.btn.working'), T('wk.btn.ready')];
    return '<ol class="wa-steps" aria-label="' + T('wk.title') + '">' + names.map(function (n, i) {
      var k = i + 1 < cur ? 'done' : i + 1 === cur ? 'now' : '';
      return '<li class="' + k + '"><span class="c">' + (k === 'done' ? '✓' : num(i + 1)) + '</span><span>' + n + '</span></li>';
    }).join('') + '</ol>';
  }
  function tag(state) {
    var cls = state === 'ready' ? 'blue' : '';
    return '<span class="na-tag ' + cls + '">' + T('wk.state.' + state) + '</span>';
  }
  function spec(j, noOrder) {
    return '<dl class="wa-spec">' +
      (noOrder ? '' : '<dt>' + T('wk.order') + '</dt><dd><bdi dir="ltr">' + j.order + '</bdi></dd>') +
      '<dt>' + T('wk.qty') + '</dt><dd>' + num(j.qty) + '</dd>' +
      '<dt>' + T('wk.size') + '</dt><dd>' + j.size[L] + '</dd>' +
      '<dt>' + T('wk.method') + '</dt><dd>' + j.method[L] + '</dd>' +
      '<dt>' + T('wk.due') + '</dt><dd class="wa-due">' + day(j.due) + '</dd></dl>';
  }
  function files(j) {
    var mb = AR ? 'ميجا' : 'MB', sep = AR ? '،' : ',';
    return '<div class="wa-files"><h3>' + T('wk.files') + '</h3>' + j.files.map(function (f) {
      return '<a class="btn wa-file" href="#"><bdi dir="ltr">' + f[0] + '</bdi><small><bdi dir="ltr">PDF</bdi>' + sep + ' ' + num(f[1]) + ' ' + mb + '</small></a>';
    }).join('') + '</div>';
  }
  function head(j, state) { return '<div class="wa-head"><h2 class="wa-product">' + pn(j) + '</h2>' + tag(state) + '</div>'; }
  // mode per button: 'primary' | 'plain' | 'done' | 'off'
  function btn(key, mode, extra) {
    var cls = 'btn btn-lg btn-block' + (mode === 'primary' ? ' btn-primary' : '') + (mode === 'done' ? ' is-done' : '');
    var a = mode === 'done' ? ' aria-pressed="true"' : mode === 'off' ? ' aria-disabled="true"' : '';
    return '<button type="button" class="' + cls + '" data-main="1"' + a + '>' + (mode === 'done' ? '✓ ' : '') + T('wk.btn.' + key) + '</button>' + (extra || '');
  }
  function acts(m, opt) {
    opt = opt || {};
    var why = opt.why ? '<p class="wa-why">' + T('wk.sample.off') + '</p>' : '';
    var h = btn('received', m[0]);
    h += btn('working', m[1]);
    h += btn('ready', m[2]) + why;
    if (opt.undo) h += '<div class="wa-undo"><button type="button" class="link-btn">' + T('wk.undo') + '</button><small>' + plural('wk.undoLeft', opt.undo) + '</small></div>';
    if (opt.cant !== false) h += '<button type="button" class="link-btn">' + T('wk.btn.cant') + '</button>';
    return '<div class="wa-acts">' + h + '</div>';
  }
  function note(kind, text) { return '<p class="na-note ' + kind + '" aria-live="polite">' + text + '</p>'; }
  var CAL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
  function fakeDate(id, val) { return '<div class="wa-date" id="' + id + '" role="textbox" aria-readonly="true"><span>' + (val ? day(val) : '—') + '</span>' + CAL + '</div>'; }
  function dateField(j, val) {
    return '<div class="wa-field"><label for="rd">' + T('wk.date.label', { day: day(j.due) }) + ' <span class="wa-opt">(' + T('wk.date.optional') + ')</span></label>' +
      fakeDate('rd', val) +
      '<button type="button" class="btn">' + T('wk.date.save') + '</button></div>';
  }
  function page(inner) { return header() + '<main class="container">' + inner + '</main>'; }

  // Today's own word and key (public/js/i18n-admin-books.js 'bk.cancel': ['Cancel', 'إلغاء']); ruling 2d. Not in the wk table.
  var CANCEL = { en: 'Cancel', ar: 'إلغاء' };
  var F = {};
  function firstOpen(j) {
    return page(hello() + '<section class="card">' + head(j, 'sent') + steps(1) + spec(j) + files(j) + acts(['primary', 'plain', 'plain']) + '</section>');
  }
  F.w01 = function () { return firstOpen(JOBS.J10); }; // J10: sent Tue 8 Dec 9:30, no news yet: truly first open
  F.w02 = function (p) {
    var j = JOBS.J10, n, v = '';
    if (p === 1) n = note('ok', T('wk.saved.received'));
    if (p === 2) { n = note('ok', T('wk.date.saved', { day: day('2026-12-09') })); v = '2026-12-09'; }
    if (p === 3) { n = note('bad', T('wk.date.late', { day: day(j.due) })); v = '2026-12-12'; }
    return page(hello() + '<section class="card">' + head(j, 'received') + steps(2) + n + dateField(j, v) + acts(['done', 'primary', 'plain'], { undo: 8 }) + spec(j) + files(j) + '</section>');
  };
  F.w03 = function () {
    var a = JOBS.J8, b = JOBS.J9, c = JOBS.J4;
    function row(j, state, open) {
      return '<button type="button" class="wa-row" aria-expanded="' + !!open + '"><span class="t"><b>' + pn(j) + '</b><span class="q">× ' + num(j.qty) + '</span></span>' + ICON.chev +
        '<span class="m"><span class="o">' + T('wk.order') + ' <bdi dir="ltr">' + j.order + '</bdi></span>' + tag(state) + '</span></button>';
    }
    var top = '<section class="card">' + hello() + '<button type="button" class="btn btn-lg btn-block btn-primary" data-main="1">' + T('wk.btn.allN', { n: num(2) }) + '</button></section>';
    var open = '<section class="card" style="gap:12px">' + row(a, 'sent', true) + spec(a, true) + files(a) + acts(['plain', 'plain', 'plain']) + '</section>';
    return page(top + open + row(b, 'sent') + row(c, 'working'));
  };
  F.w04 = function (p) {
    var j = JOBS.J6, h = '', pic = '';
    var add = function (primary) {
      return '<label class="btn btn-lg btn-block' + (primary ? ' btn-primary' : '') + '" data-main="1" tabindex="0">' + ICON.cam + T('wk.sample.btn') + '<input type="file" accept="image/*" capture="environment" hidden></label>';
    };
    if (p === 1) h = note('warn', T('wk.sample.ask')) + '<div class="wa-acts">' + add(true) + '</div>' + acts(['done', 'off', 'off'], { why: true });
    if (p === 2) h = note('warn', T('wk.sample.ask')) +
      '<div class="wa-sent"><img class="wa-thumb" src="' + MUG + '" alt="" width="96" height="96"><div class="meta"><bdi dir="ltr">IMG_2041.jpg</bdi>' + note('', T('wk.sample.sent')) + '</div></div>' +
      '<div class="wa-acts">' + add(false) + '</div>' + acts(['done', 'off', 'off'], { why: true });
    if (p === 3) h = note('ok', T('wk.sample.fine')) + acts(['done', 'primary', 'plain']);
    return page(hello() + '<section class="card">' + head(j, 'received') + steps(2) + h + spec(j) + files(j) + '</section>');
  };
  F.w05 = function (p) {
    HOUSE = 'ورشة البدر';
    var back = firstOpen(JOBS.J5);
    var reasons = [1, 2, 3, 4, 5, 6], sel = p === 1 ? 4 : 6;
    var chips = reasons.map(function (i) {
      return '<label class="chip-radio' + (i === sel ? ' on' : '') + '"><input type="radio" name="r"' + (i === sel ? ' checked' : '') + '>' + T('wk.cant.r' + i) + '</label>';
    }).join('');
    var other = sel === 6 ? '<div class="wa-field"><label for="ot">' + T('wk.cant.other') + '</label><input id="ot" type="text" maxlength="200"></div>' : '';
    var dlg = '<div class="ask-form" role="dialog" aria-modal="true"><button type="button" class="btn wa-x" aria-label="×">×</button><h3>' + T('wk.cant.title') + '</h3>' +
      '<div class="wa-chips">' + chips + '</div>' + other +
      '<div class="wa-field"><label for="ed">' + T('wk.cant.day') + '</label>'+ fakeDate('ed', '2026-12-12') + '</div>' +
      note('', T('wk.cant.note')) +
      '<div class="ask-form-btns"><button type="button" class="btn btn-primary" data-main="1"' + (p === 2 ? ' aria-disabled="true"' : '') + '>' + T('wk.cant.send') + '</button>' + (p === 2 ? '<p class="wa-why" style="margin:0">' + T('wk.cant.needOther') + '</p>' : '') + '<button type="button" class="btn">' + CANCEL[L] + '</button></div></div>';
    return '<div class="wa-stage"><div aria-hidden="true" data-skip="1">' + back + '</div><div class="wa-scrim">' + dlg + '</div></div>';
  };
  F.w06 = function () {
    function closed(g, cls, text, extra) { return header() + '<main class="container"><div class="wa-closed"><span class="g ' + cls + '">' + g + '</span><p>' + text + '</p>' + (extra || '') + '</div></main>'; }
    var wa = '<a class="btn btn-lg" href="https://wa.me/200000000000" style="min-height:52px">' + T('wk.callUs') + '</a>';
    var j = JOBS.J10;
    var offline = header() + '<main class="container"><section class="card">' + head(j, 'sent') + note('bad', T('wk.offline')) + acts(['primary', 'plain', 'plain']) + '</section></main>';
    var wa2 = wa.replace('btn btn-lg', 'btn btn-lg');
    return closed(ICON.check, 'ok', T('wk.done')) + '<div class="wa-sep"></div>' + closed(ICON.arrow, '', T('wk.moved') + '</p><p>' + T('wk.moved.hold'), wa) + '<div class="wa-sep"></div>' +
      closed(ICON.x, '', T('wk.cancelled'), wa) + '<div class="wa-sep"></div>' + closed(ICON.bang, '', T('wk.expired'), wa) + '<div class="wa-sep"></div>' + offline;
  };

  window.WA = { render: function (f) { document.title = T('wk.title'); document.body.innerHTML = F[f](PART); } };
})();
