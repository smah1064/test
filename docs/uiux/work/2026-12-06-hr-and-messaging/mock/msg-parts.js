// msg- lot (#384 part B): the parts drawn over today's real dashboard (a local copy, signed in with a made-up account).
// Words: only msg-words.js (from ux-spec-b.md section 4, by key) and the site's own keys. People, orders and messages are made up.
// Everything it adds carries data-mg so the checks know it. No code for the site.
(function () {
  var W = window.MW;
  var D = '٠١٢٣٤٥٦٧٨٩';
  function num(n) { return String(n).replace(/\d/g, function (c) { return D[c]; }); }
  function T(k, v) {
    var w = W[k], s;
    if (w) s = w.ar; else { s = window.POD.t(k); if (!s || s === k) throw new Error('missing word ' + k); }
    for (var x in (v || {})) s = s.split('{' + x + '}').join(v[x]); return s;
  }
  function pl(base, n) { return T(base + '.' + (n === 1 ? 'one' : n === 2 ? 'two' : n <= 10 ? 'few' : 'many'), { n: num(n) }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hm(h, m) { var ap = h >= 12 ? 'م' : 'ص'; var h12 = h % 12 || 12; return num(h12) + ':' + num(('0' + m).slice(-2)) + ' ' + ap; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function svg(p, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + p + '</svg>'; }
  var I = {
    report: svg('<path d="M4 4h16v12H9l-5 4z"/><path d="M12 8v3.5M12 14v.01"/>'),
    msgs: svg('<path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.2A8 8 0 1121 12z"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>').replace('stroke-width="2"', 'stroke-width="2.5"'),
    back: svg('<path d="M9 6l6 6-6 6"/>', ' class="mg-ic-dir"'),
    chev: svg('<path d="M15 6l-6 6 6 6"/>', ' class="chev mg-ic-dir"'),
    eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    eyeoff: svg('<path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.9M6.6 7.6A16.5 16.5 0 002 12s3.6 6 10 6a9.7 9.7 0 003.8-.8"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
    people: svg('<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 010 8"/><path d="M19 15c2 1 3 3 3 6"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>').replace('stroke-width="2"', 'stroke-width="2.4"'),
    clip: svg('<path d="M21 11.5l-8.5 8.5a5.5 5.5 0 01-7.8-7.8l9-9a3.7 3.7 0 015.2 5.2l-9 9a1.8 1.8 0 01-2.6-2.6l8.2-8.2"/>'),
    order: svg('<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>'),
    img: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>'),
    pdf: svg('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 14h6M9 17h4"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
    note: svg('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>'),
    bell: svg('<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>'),
    group: svg('<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>')
  };
  // two made-up pictures (no photograph of anyone): a shelf with boxes and mugs, and a printed mug on a desk
  function uri(s) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(s); }
  var P_SHELF = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" fill="#e9e3d8"/><rect y="86" width="240" height="8" fill="#b88c5a"/><rect y="170" width="240" height="8" fill="#b88c5a"/><rect x="20" y="30" width="62" height="56" fill="#c9a56e"/><rect x="92" y="38" width="62" height="48" fill="#d8b985"/><rect x="164" y="26" width="56" height="60" fill="#c9a56e"/><g fill="#fff" stroke="#c8ccd4" stroke-width="2"><rect x="24" y="116" width="34" height="54" rx="5"/><rect x="66" y="116" width="34" height="54" rx="5"/><rect x="108" y="116" width="34" height="54" rx="5"/><rect x="150" y="116" width="34" height="54" rx="5"/><rect x="192" y="116" width="34" height="54" rx="5"/></g><rect x="20" y="196" width="200" height="30" fill="#d8b985"/></svg>');
  var P_MUG = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3ebdd"/><stop offset="1" stop-color="#d9c6a3"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><rect y="170" width="240" height="70" fill="#c49a62"/><rect x="62" y="70" width="96" height="110" rx="10" fill="#fff" stroke="#c8ccd4" stroke-width="3"/><path d="M158 94h14a16 16 0 010 48h-14" fill="none" stroke="#c8ccd4" stroke-width="10"/><rect x="82" y="100" width="56" height="40" rx="6" fill="#ca3d1a" opacity=".85"/></svg>');

  // ---------- made-up people ----------
  // [name, role key of the site]; the two protected owner accounts are only ever «الإدارة» (role), never a name
  var R = { ops: 'sh.role.operations', wh: 'sh.role.warehouse', cat: 'sh.role.catalogue', fin: 'sh.role.finance', mkt: 'sh.role.marketing', own: 'sh.role.owner' };
  var role = function (k) { return window.POD.t(R[k]); };

  // ---------- small builders ----------
  function avatar(init, cls) { return '<span class="na-avatar big ' + (cls || '') + '" aria-hidden="true">' + (cls === 'team' ? I.people : esc(init)) + '</span>'; }
  function tagH(text, cls) { return '<span class="na-tag ' + (cls || '') + '">' + text + '</span>'; }
  function chips(list, on) {
    return '<div class="na-chips" role="group">' + list.map(function (c) { return '<button type="button" class="na-chip' + (c[0] === on ? ' on' : '') + '" aria-pressed="' + (c[0] === on) + '">' + c[1] + (c[2] !== undefined ? '<small>' + num(c[2]) + '</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  function find(ph, val) { return '<div class="na-find">' + I.search + '<input type="search" placeholder="' + esc(ph) + '" value="' + esc(val || '') + '" aria-label="' + esc(ph) + '"></div>'; }
  function line(tone, text) { return '<p class="na-note ' + tone + ' mg-fixed" data-fixed="' + tone + '">' + ({ read: I.eye, team: I.people, priv: I.lock }[tone]) + '<span>' + text + '</span></p>'; }
  function div(label, isNew) { return '<div class="na-div' + (isNew ? ' new' : '') + '" role="separator">' + label + '</div>'; }
  function mention(name, me) { return '<bdi class="na-mention' + (me ? ' me' : '') + '">@' + esc(name) + '</bdi>'; }
  function orderCard(no) { return '<button type="button" class="na-ref">' + I.order + '<span>' + T('msg.order.card', { no: '<bdi dir="ltr" class="na-sku">' + no + '</bdi>' }) + '</span></button>'; }
  function photo(src, label) { return '<button type="button" class="na-photo" aria-label="' + esc(label || 'photo.jpg') + '"><img src="' + src + '" alt="' + esc(label || 'photo.jpg') + '"></button>'; }
  function pdf(name, size) { return '<a class="na-file" href="#">' + I.pdf + '<span><b><bdi dir="auto">' + esc(name) + '</bdi></b><small class="na-sku"><bdi dir="ltr">' + size + '</bdi></small></span></a>'; }
  function goneFile(img) { return '<div class="na-file gone">' + (img ? I.img : I.pdf) + '<span>' + T(img ? 'msg.file.goneImg' : 'msg.file.gonePdf') + '</span></div>'; }
  // a bubble. o: own, who, role (team and notes show the sender), html (already escaped), time, extra, cls, seen
  function bub(o) {
    var who = o.who ? '<div class="na-msg-who"><b><bdi>' + esc(o.who) + '</bdi></b>' + (o.role ? '<small>' + o.role + '</small>' : '') + '</div>' : '';
    var li = '<li class="na-msg' + (o.own ? ' own' : '') + (o.cls ? ' ' + o.cls : '') + '">' + who + (o.html ? '<p dir="auto">' + o.html + '</p>' : '') + (o.extra || '') + (o.time ? '<small class="na-msg-time">' + o.time + '</small>' : '') + (o.hidby ? '<small class="na-msg-hidby">' + o.hidby + '</small>' : '') + '</li>';
    return li + (o.seen ? '<li class="na-msg-seen" style="list-style:none">' + T('msg.seen', { when: o.seen }) + '</li>' : '');
  }
  function hid(o) { // the placeholder everyone else sees
    return '<li class="na-msg is-hid' + (o.own ? ' own' : '') + '">' + (o.who ? '<div class="na-msg-who"><b><bdi>' + esc(o.who) + '</bdi></b>' + (o.role ? '<small>' + o.role + '</small>' : '') + '</div>' : '') + '<p>' + I.eyeoff + '<span>' + T('msg.hidden') + '</span></p>' + (o.time ? '<small class="na-msg-time">' + o.time + '</small>' : '') + '</li>';
  }
  function msgs(items) { return '<ul class="na-msgs">' + items.join('') + '</ul>'; }

  // composer. o: attach (bool), send ('send' | 'note'), ph, value, menu, pick (html), hint, mentionHint
  function composer(o) {
    o = o || {};
    var lab = o.send === 'note' ? window.POD.t('ord.noteAdd') : T('msg.send');
    var h = '';
    if (o.menu) h += '<div class="mg-menu" role="menu"><button type="button" class="na-res" role="menuitem">' + I.clip + '<span>' + T('msg.attach') + '</span></button><button type="button" class="na-res" role="menuitem">' + I.order + '<span>' + T('msg.attach.order') + '</span></button></div>';
    if (o.pick) h += o.pick;
    h += '<div class="mg-comp' + (o.send === 'note' ? ' note' : '') + '">' + (o.attach === false ? '' : '<button type="button" class="btn plus" aria-label="' + esc(T('msg.attach')) + '">' + I.plus + '</button>') +
      '<textarea rows="1" dir="auto" placeholder="' + esc(o.ph || T('msg.ph')) + '" aria-label="' + esc(o.ph || T('msg.ph')) + '">' + esc(o.value || '') + '</textarea>' +
      '<button type="button" class="btn btn-primary send"' + (o.value ? '' : ' disabled') + '>' + lab + '</button></div>';
    if (o.mentionHint) h += '<p class="mg-hint">' + T('msg.mention.hint') + '</p>';
    if (o.hint !== false) h += '<p class="mg-hint">' + T('msg.hint') + '</p>';
    return h;
  }
  function pickList(rows) { // the «@» list: people who may open the thing
    return '<div class="mg-pick" role="listbox">' + rows.map(function (g) { return '<h5>' + g[0] + '</h5>' + g[1].map(function (p) { return '<button type="button" class="na-res" role="option"><b><bdi>' + esc(p) + '</bdi></b><small>' + g[0] + '</small></button>'; }).join(''); }).join('') + '</div>';
  }

  // ---------- panel (chat or thread) ----------
  function head(o) {
    var lead = o.x ? '<button type="button" class="btn btn-sm mg-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button>' : '<button type="button" class="btn btn-sm mg-back" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.back + '</button>';
    if (o.thread) return '<header class="mg-head">' + '<div class="mg-who"><b>' + o.name + '</b></div>' + lead + '</header>';
    return '<header class="mg-head">' + lead + avatar(o.init, o.avCls) + '<div class="mg-who"><b><bdi>' + esc(o.name) + '</bdi></b><span>' + o.sub + '</span></div><button type="button" class="btn btn-sm det">' + T('msg.details') + '</button></header>';
  }
  function panelHtml(o) {
    return head(o.head) + (o.line || '') + '<div class="mg-body" id="mg-body">' + o.body + '</div>' + (o.foot ? '<div class="mg-foot">' + o.foot + '</div>' : '');
  }
  function panel(o) {
    $$('#mg-panel, #mg-scrim').forEach(function (e) { e.remove(); });
    var sc = document.createElement('div'); sc.id = 'mg-scrim'; sc.className = 'na-scrim na-panel-scrim'; sc.setAttribute('data-mg', '');
    var el = document.createElement('aside'); el.id = 'mg-panel'; el.className = 'na-panel mg-panel'; el.setAttribute('data-mg', ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', o.label || '');
    el.innerHTML = panelHtml(o);
    document.body.append(sc, el); document.body.classList.add('na-panel-open');
    return el;
  }
  // the pane of a computer (no scrim)
  function pane(o) { return '<section class="mg-pane" data-mg aria-label="' + esc(o.label || '') + '">' + panelHtml(o) + '</section>'; }

  // ---------- top bar, bottom bar ----------
  function top(o) {
    o = o || {};
    $$('.mg-rep').forEach(function (e) { e.remove(); });
    var sp = $('#na-top .na-spacer');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-sm mg-rep'; b.setAttribute('data-mg', ''); b.setAttribute('aria-label', 'بلّغ الفريق التقني');
    b.innerHTML = I.report + '<span class="mg-rep-t">بلّغ الفريق التقني</span>';
    sp.after(b);
    var q = $('#na-q'); if (q && window.innerWidth < 1000) q.placeholder = window.POD.t('sh.searchShort');
    var more = $('.na-bottom [data-more]');
    if (more && o.more && window.innerWidth < 1000) { var m = document.createElement('span'); m.className = 'na-badge'; m.setAttribute('data-mg', ''); m.textContent = num(o.more); more.appendChild(m); }
  }
  function mkLink(attr, icon, text, badge) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'na-link'; b.setAttribute('data-mg', ''); b.setAttribute(attr[0], attr[1]);
    b.innerHTML = icon + '<span>' + text + '</span>' + (badge ? '<span class="na-badge">' + badge + '</span>' : '');
    return b;
  }
  // B1 left: «المزيد», the first entry is «الرسايل»
  function sheet(o) {
    o = o || {};
    var s = $('#na-sheet'); if (!s) throw new Error('no sheet');
    var x = $('.na-sheet-x', s);
    var l = mkLink(['data-go', 'messages'], I.msgs, T('sh.messages'), o.n ? num(o.n) : '');
    x.after(l);
    if (o.mgmt) { var act = $('[data-go="activity"]', s); act.after(mkLink(['data-go', 'chatsAll'], I.group, T('sh.chatsAll'))); }
    s.scrollTop = 0;
    return s;
  }
  // computer: the side menu
  function side(o) {
    o = o || {};
    var nav = $('#na-nav');
    $$('#na-side .na-link.on, #na-side .na-link.active').forEach(function (l) { l.classList.remove('on', 'active'); });
    var today = $('[data-tab="today"]', nav);
    var l = mkLink(['data-tab', 'messages'], I.msgs, T('sh.messages'), o.n ? num(o.n) : '');
    today.after(l);
    if (o.on === 'messages') l.classList.add('active');
    if (o.mgmt) {
      var act = $('[data-tab="activity"]', nav);
      var all = mkLink(['data-tab', 'chatsAll'], I.group, T('sh.chatsAll')); act.after(all);
      if (o.on === 'all') { all.classList.add('active'); setTimeout(function () { nav.scrollTop = all.offsetTop - 200; }, 0); }
    }
  }
  // B1 right: «اليوم»
  function todayCard(o) {
    var needs = $('#tab-today .na-needs:not(.na-quiet)');
    if (!needs) { var h = $$('#tab-today h2').filter(function (e) { return /محتاج منك/.test(e.textContent); })[0]; if (!h) throw new Error('no needs'); needs = document.createElement('div'); needs.className = 'na-needs'; h.after(needs); }
    var none = $('[data-need-none]', needs); if (none) none.remove();
    var c = document.createElement('button'); c.type = 'button'; c.className = 'na-need urgent'; c.setAttribute('data-mg', '');
    c.innerHTML = '<span class="n">' + num(o.n) + '</span><b>' + T('msg.card.title') + '</b><small>' + (o.m ? pl('msg.mentioned', o.m) : pl('msg.news', o.n)) + '</small>';
    needs.prepend(c);
    $$('#tab-today .na-allgood, #tab-today .na-quiet').forEach(function (e) { e.hidden = true; });
    return c;
  }

  // ---------- the page of a list ----------
  function stage(titleText, html, nav) {
    $$('#dash > section[id^="tab-"]').forEach(function (s) { s.hidden = true; });
    $$('#tab-mg').forEach(function (e) { e.remove(); });
    $('#dash-title').textContent = titleText; $('#dash').setAttribute('data-screen', 'messages');
    var sec = document.createElement('section'); sec.id = 'tab-mg'; sec.setAttribute('data-mg', ''); sec.innerHTML = html;
    $('#dash > .page-head').after(sec);
    $$('.na-bottom button.on').forEach(function (b) { b.classList.remove('on'); });
    var m = $('.na-bottom [data-more]'); if (m) m.classList.add('on');
    return sec;
  }
  function row(o) {
    return '<button type="button" class="na-row go mg-row' + (o.news ? ' new' : '') + (o.gone ? ' gone' : '') + (o.open ? ' is-open' : '') + '">' + avatar(o.init, o.av) +
      '<span class="mg-main"><span class="mg-top"><b><bdi>' + esc(o.name) + '</bdi></b>' + (o.tag || '') + '</span><span class="mg-last"><bdi dir="auto">' + o.last + '</bdi></span></span>' +
      '<span class="mg-end"><small>' + o.time + '</small>' + (o.news ? '<span class="na-badge" aria-label="' + esc(pl('msg.divider', o.news)) + '">' + num(o.news) + '</span>' : '') + '</span></button>';
  }
  var ROWS = [
    { init: 'أ', name: 'أمينة', tag: tagH(role('wh')), last: T('msg.row.hidden'), time: hm(13, 50), news: 2 },
    { av: 'team', name: 'فريق ' + role('ops'), last: 'سامح: @منى ابعتي رقم الشغلانة لأمينة', time: hm(13, 40), news: 3 },
    { init: 'ي', name: 'ياسر', tag: tagH(role('fin')), last: T('msg.row.photo'), time: hm(11, 30), news: 1 },
    { init: 'إ', av: 'priv', name: role('own'), tag: tagH(T('msg.private.tag'), 'mg-tag-priv'), last: T('msg.row.you') + ' تمام', time: hm(10, 10) },
    { av: 'team', name: T('msg.team.all'), last: 'هبة: اجتماع الفريق الأحد الساعة ' + num(10) + '.', time: T('msg.day.yesterday') },
    { init: 'ه', name: 'هالة', tag: tagH(role('cat')), last: T('msg.row.you') + ' تمام', time: num(4) + ' ديسمبر' },
    { init: 'م', av: 'gone', name: 'مريم', tag: tagH(T('msg.left'), 'mg-tag-gone'), last: 'شكرًا يا جماعة', time: num(28) + ' نوفمبر', gone: true }
  ];
  function pushCard() {
    return '<div class="na-note mg-pushcard" data-card="push"><b>' + T('msg.push.card') + '</b><span>' + T('msg.push.help') + '</span><button type="button" class="btn">' + T('msg.push.turnOn') + '</button></div>';
  }
  function listHtml(o) {
    o = o || {};
    var h = '<p class="mg-lead">' + T('msg.list.help') + '</p><div class="mg-tools">' + find(T('msg.find')) +
      chips([['all', T('msg.chip.all'), 7], ['d', T('msg.chip.direct'), 5], ['t', T('msg.chip.teams'), 2]], 'all') +
      '<button type="button" class="btn btn-primary na-main mg-new">' + I.plus + T('msg.new') + '</button></div>';
    h += pushCard();
    h += '<div class="na-list">' + ROWS.map(row).join('') + '</div>';
    return h;
  }
  function list(o) { return stage(T('sh.messages'), listHtml(o)); }
  function empty(o) {
    o = o || {};
    var h = '<p class="mg-lead">' + T('msg.list.help') + '</p>' +
      '<div class="na-empty"><p style="margin:0 0 14px;color:var(--ink);font-size:16px;line-height:1.6">' + T(o.alone ? 'msg.list.alone' : 'msg.list.empty') + '</p>' +
      (o.alone ? '' : '<button type="button" class="btn btn-primary mg-new">' + I.plus + T('msg.new') + '</button>') + '</div>';
    return stage(T('sh.messages'), h);
  }

  // ---------- B4: new chat ----------
  function newChat(o) {
    o = o || {};
    $$('dialog.mg-newsheet').forEach(function (d) { d.remove(); });
    var teams = !!o.teams, q = o.q || '';
    var G = [[role('own'), [['الإدارة', 'ex', 'إ']]], [role('ops'), [['سامح'], ['رنا'], ['طارق'], ['هبة']]], [role('fin'), [['ياسر', 'ex']]], [role('wh'), [['أمينة', 'ex'], ['كريم']]], [role('cat'), [['هالة', 'ex']]]];
    var body = '<div class="mg-seg" role="tablist"><button type="button" role="tab" aria-selected="' + !teams + '" class="na-chip' + (!teams ? ' on' : '') + '">' + T('msg.new.direct') + '</button><button type="button" role="tab" aria-selected="' + teams + '" class="na-chip' + (teams ? ' on' : '') + '">' + T('msg.new.team') + '</button></div>';
    body += '<p class="mg-lead">' + T(teams ? 'msg.new.helpTeam' : 'msg.new.helpDirect') + '</p>';
    if (!teams) {
      body += find(T('msg.new.find'), q);
      var shown = 0, inner = '';
      G.forEach(function (g) {
        var ps = g[1].filter(function (p) { return !q || p[0].indexOf(q) >= 0; });
        if (!ps.length) return; shown += ps.length;
        inner += '<div><div class="na-group">' + g[0] + '</div><div class="na-list">' + ps.map(function (p) {
          return '<button type="button" class="na-row go mg-pr">' + avatar(p[2] || p[0].charAt(0)) + '<span class="mg-main"><b><bdi>' + esc(p[0]) + '</bdi></b><small>' + g[0] + '</small></span>' + (p[1] === 'ex' ? tagH(T('msg.new.exists'), 'blue') : '<span></span>') + '</button>';
        }).join('') + '</div></div>';
      });
      body += shown ? '<div class="mg-people">' + inner + '</div>' : '<div class="na-empty"><p style="margin:0">' + T('msg.new.noOne') + '</p></div>';
    } else {
      body += '<div class="na-list">' +
        [['فريق ' + role('ops'), 5, 'ex'], [T('msg.team.all'), 9, 'ex']].map(function (t) {
          return '<button type="button" class="na-row go mg-pr">' + avatar('', 'team') + '<span class="mg-main"><b><bdi>' + esc(t[0]) + '</bdi></b><small>' + pl('msg.members', t[1]) + '</small></span>' + tagH(T('msg.new.exists'), 'blue') + '</button>';
        }).join('') + '</div>';
    }
    var d = document.createElement('dialog');
    d.className = 'fin-dlg fin-sheet mg-newsheet'; d.setAttribute('data-mg', ''); d.setAttribute('aria-labelledby', 'mg-nh');
    d.innerHTML = '<header class="fin-sheet-head"><div class="fin-sheet-h"><h2 id="mg-nh">' + T('msg.new.title') + '</h2></div><button type="button" class="btn btn-sm fin-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button></header><div class="fin-sheet-body">' + body + '</div>';
    document.body.appendChild(d); d.showModal();
    return d;
  }

  // ---------- the chats ----------
  function oneToOne(o) {
    o = o || {};
    var other = 'أمينة';
    var body = '<button type="button" class="btn mg-older">' + T('msg.older') + '</button>' +
      div(T('msg.day.yesterday')) +
      msgs([
        bub({ own: true, html: 'الأكواب البيضاء وصلت؟', time: hm(16, 20) }),
        bub({ html: 'لسه. الشحنة هتوصل بكرة الصبح.', time: hm(16, 32) }),
        bub({ html: 'هبلغك أول ما توصل.', time: hm(16, 33) })
      ]) + div(T('msg.day.today')) +
      msgs([bub({ html: 'الشحنة وصلت. اتعدّت واتخزنت.', time: hm(12, 5) })]) +
      div(pl('msg.divider', 2), true) +
      msgs([
        bub({ extra: photo(P_SHELF, 'shelf-white-mugs.jpg'), time: hm(13, 48) }),
        hid({ time: hm(13, 50) }),
        bub({ own: true, html: 'تمام. ' + 'خلّي ' + num(24) + ' كوب على جنب للطلب ده.', extra: orderCard('POD-1007'), time: hm(14, 10), seen: hm(14, 15) })
      ]);
    return panel({ label: other, head: { init: 'أ', name: other, sub: tagH(role('wh')) }, line: line('read', T('msg.line.mgmt')), body: body, foot: composer({}) });
  }
  // B5 old: a chat whose last message was 2 Sep 2026, opened today; the files of it are gone, the words stay, the details sheet shows msg.keep
  function oldChat() {
    var body = div(num(1) + ' سبتمبر ٢٠٢٦') + msgs([
      bub({ own: true, html: 'ده شكل الرف بعد الجرد.', time: hm(11, 2) }),
      bub({ extra: goneFile(true), time: hm(11, 10) }),
      bub({ html: 'وده ملف جدول الجرد.', extra: goneFile(false), time: hm(11, 12) })
    ]) + div(num(2) + ' سبتمبر ٢٠٢٦') + msgs([
      bub({ own: true, html: 'تمام، شكرًا يا كريم.', time: hm(9, 40) })
    ]);
    var el = panel({ label: 'كريم', head: { init: 'ك', name: 'كريم', sub: tagH(role('wh')) }, line: line('read', T('msg.line.mgmt')), body: body, foot: composer({}) });
    var sh = document.createElement('div'); sh.className = 'na-sheet'; sh.id = 'mg-details'; sh.setAttribute('data-mg', ''); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', T('msg.details'));
    sh.innerHTML = '<div class="grab"></div><button type="button" class="btn btn-sm na-sheet-x" style="position:absolute;inset-inline-end:12px;top:10px;min-width:44px;min-height:44px" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button>' +
      '<h3 style="margin:8px 0 10px;font-size:18px">' + T('msg.details') + '</h3><dl class="spec" style="display:grid;grid-template-columns:116px minmax(0,1fr);gap:8px 12px;margin:0 0 12px;font-size:14.5px"><dt style="color:var(--ink-2)">كريم</dt><dd style="margin:0;font-weight:600">' + role('wh') + '</dd></dl>' +
      '<p style="margin:0;color:var(--ink-2);font-size:14.5px;line-height:1.6">' + T('msg.keep') + '</p>';
    document.body.appendChild(sh);
    return el;
  }
  function ownerChat() {
    var body = div(T('msg.day.yesterday')) + msgs([
      bub({ own: true, html: 'صباح الخير. فيه تحويل لمصاريف الأسبوع محتاج موافقتك قبل ما أنفّذه.', time: hm(17, 2) }),
      bub({ html: 'ابعتلي التفاصيل وأنا هراجعها الصبح.', time: hm(17, 40) })
    ]) + div(T('msg.day.today')) + msgs([
      bub({ own: true, html: 'بعتّ التفاصيل على الموافقات.', time: hm(9, 30) }),
      bub({ html: 'تمام.', time: hm(10, 10) }),
      bub({ own: true, html: 'شكرًا.', time: hm(10, 12) })
    ]);
    return panel({ label: role('own'), head: { init: 'إ', avCls: 'priv', name: role('own'), sub: tagH(T('msg.private.tag'), 'mg-tag-priv') }, line: line('priv', T('msg.line.private', { who: role('own') })), body: body, foot: composer({}) });
  }
  function teamChat() {
    var ops = role('ops');
    var body = div(T('msg.day.today')) + msgs([
      bub({ who: 'رنا', role: ops, html: 'نتفق على معاد الاستلام بعد الضهر؟ أنا أقدر الساعة ' + num(3) + '.', time: hm(13, 5) }),
      bub({ who: 'طارق', role: ops, html: num(3) + ' مناسبة. مين معاه العربية؟', time: hm(13, 12) }),
      bub({ who: 'هبة', role: ops, html: 'ده جدول الاستلام.', extra: pdf('pickup-schedule.pdf', num(240) + ' KB'), time: hm(13, 20) }),
      bub({ own: true, who: 'منى', role: ops, html: 'تمام، أنا جاية معاكم. ' + mention('طارق') + ' خلّي بالك من الكراتين.', time: hm(13, 30) })
    ]) + div(T('msg.divider.one'), true) + msgs([
      bub({ who: 'سامح', role: ops, html: mention('منى', true) + ' ابعتي رقم الشغلانة لأمينة.', time: hm(13, 40) })
    ]);
    return panel({ label: 'فريق ' + ops, head: { init: '', avCls: 'team', name: 'فريق ' + ops, sub: tagH(pl('msg.members', 5)) }, line: line('read', T('msg.line.mgmt')), body: body, foot: composer({}) });
  }

  // ---------- notes on the work ----------
  function opPanel(kind, o) {
    o = o || {};
    $$('#mg-op, #mg-scrim-op').forEach(function (e) { e.remove(); });
    var sc = document.createElement('div'); sc.id = 'mg-scrim-op'; sc.className = 'na-scrim na-panel-scrim'; sc.setAttribute('data-mg', '');
    var el = document.createElement('aside'); el.id = 'mg-op'; el.className = 'na-panel mg-op'; el.setAttribute('data-mg', ''); el.setAttribute('role', 'dialog');
    var short = '<div class="na-card mg-short"><button type="button" class="na-row go">' + I.note + '<b>' + o.shortText + '</b>' + (o.newText ? '<span class="na-badge">' + o.newText + '</span>' : '<span></span>') + I.chev + '</button></div>';
    var spec;
    if (kind === 'order') {
      spec = '<div class="na-card"><dl class="spec"><dt>المنتج</dt><dd>كوب أبيض مطبوع</dd><dt>الكمية</dt><dd>' + num(24) + '</dd><dt>الدفع</dt><dd>تحويل فودافون كاش</dd><dt>التسليم</dt><dd>' + num(10) + ' ديسمبر</dd></dl></div>';
    } else {
      spec = '<div class="na-card"><dl class="spec"><dt>المنتج</dt><dd>كوب أبيض مطبوع</dd><dt>الكمية</dt><dd>' + num(24) + '</dd><dt>المطبعة / الورشة</dt><dd>مطبعة الأمل</dd><dt>اتبعتت</dt><dd>' + num(3) + ' ديسمبر</dd></dl></div>';
    }
    var logCard = kind === 'job' ? '<div class="na-card"><h3>' + 'اللي حصل' + '</h3><ul class="mg-log"><li><b>اتبعتت الشغلانة</b><small>' + num(3) + ' ديسمبر، ' + hm(11, 0) + '</small></li><li><b>المطبعة أكدت الاستلام</b><small>' + num(4) + ' ديسمبر، ' + hm(9, 15) + '</small></li></ul></div>' : '';
    el.innerHTML = '<header class="na-panel-head"><div class="na-job-h"><h2><bdi dir="ltr">POD-1007</bdi></h2>' + tagH(kind === 'order' ? 'بيتجهز' : 'عند المطبعة', 'amber') + '</div><button type="button" class="btn btn-sm na-x" aria-label="' + esc(window.POD.t('sh.close')) + '">' + I.x + '</button></header>' +
      '<div class="na-panel-body">' + (kind === 'order' ? short + spec : spec + short + logCard) + '</div>' +
      '<div class="na-actions"><button type="button" class="btn btn-primary">' + (kind === 'order' ? 'ابعت للمطبعة' : 'سجّل الاستلام') + '</button></div>';
    document.body.append(sc, el); document.body.classList.add('na-panel-open');
    return el;
  }
  function orderShort() { return opPanel('order', { shortText: pl('msg.notes.line', 3) + '، ' + T('msg.notes.newOne'), newText: '' }); }
  function jobShort() { return opPanel('job', { shortText: pl('msg.notes.line', 2) + '، ' + T('msg.notes.newOne') }); }
  function orderThread(o) {
    o = o || {};
    var ops = role('ops'), fin = role('fin');
    var body = msgs([
      bub({ who: 'هبة', html: 'العميل كلمنا، التوصيل بعد ' + num(6) + ' المسا.', time: num(3) + ' ديسمبر' }),
      bub({ who: 'سامح', html: 'اتأكدنا من الكمية ' + num(24) + '.', time: num(4) + ' ديسمبر' })
    ]) + div(T('msg.divider.one'), true) + msgs([
      bub({ own: true, who: 'منى', role: ops, html: mention('ياسر') + ' التحويل ده وصل؟ صورة الإشعار تحت.', extra: photo(P_MUG, 'transfer-notice.jpg'), time: hm(13, 25) })
    ]);
    var pick = o.pick ? pickList([[fin, ['ياسر']], [ops, ['سامح', 'هبة', 'رنا']]]) : '';
    return panel({ label: T('msg.notes.head'), head: { x: true, thread: true, name: T('msg.notes.head') }, line: line('team', T('msg.notes.onlyOrder')), body: body,
      foot: composer({ send: 'note', ph: window.POD.t('ord.notePh'), pick: pick, value: o.pick ? '@' : '', mentionHint: true }) });
  }
  function jobThread() {
    var ops = role('ops');
    var body = msgs([
      bub({ who: 'سامح', html: 'اتبعتت العينة.', time: num(3) + ' ديسمبر' })
    ]) + div(T('msg.divider.one'), true) + msgs([
      bub({ who: 'رنا', role: ops, html: 'العينة رجعت. الطباعة تمام.', extra: photo(P_MUG, 'sample.jpg'), time: hm(12, 40) })
    ]);
    return panel({ label: T('msg.notes.head'), head: { x: true, thread: true, name: T('msg.notes.head') }, line: line('team', T('msg.notes.onlyJob')), body: body, foot: composer({ send: 'note', ph: window.POD.t('ord.notePh'), mentionHint: true }) });
  }
  function leavePage() {
    $$('#tab-mg').forEach(function (e) { e.remove(); });
    var card = '<div class="na-card" style="display:grid;gap:10px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><b style="font-size:16px">هالة</b>' + tagH(role('cat')) + '</div>' +
      '<p style="margin:0">إجازة سنوية، ' + num(13) + ' لـ ' + num(17) + ' ديسمبر، ' + num(5) + ' أيام شغل</p>' +
      '<div class="mg-short na-card" style="margin:0"><button type="button" class="na-row go">' + I.note + '<b>' + T('msg.notes.leaveHead') + ' ' + num(2) + '</b><span></span>' + I.chev + '</button></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-primary" style="flex:1 1 120px;min-height:44px">وافق</button><button type="button" class="btn" style="flex:1 1 120px;min-height:44px">ارفض</button></div></div>';
    return stage(window.POD.t('sh.approvals'), '<div class="mg-tools">' + chips([['a', T('msg.chip.all'), 2], ['l', 'إجازات ' + num(1), undefined]], 'l') + '</div><h2 class="na-h2">' + 'إجازات' + '</h2>' + card);
  }
  function leaveThread() {
    var body = msgs([
      bub({ who: 'هالة', role: role('cat'), html: 'محتاجة الإجازة دي لظرف عائلي. هسلّم الشغل المفتوح قبلها.', time: num(5) + ' ديسمبر، ' + hm(9, 10) }),
      bub({ own: true, who: role('own'), html: 'تمام. ابعتيلي قايمة اللي لسه مفتوح قبل الخميس.', time: num(5) + ' ديسمبر، ' + hm(11, 45) })
    ]);
    return panel({ label: T('msg.notes.leaveHead'), head: { x: true, thread: true, name: T('msg.notes.leaveHead') }, line: line('team', T('msg.notes.onlyLeave')), body: body, foot: composer({ send: 'note', attach: false, ph: window.POD.t('ord.notePh'), hint: true }) });
  }

  // ---------- B11 hiding ----------
  function hiding() {
    $$('#mg-stack').forEach(function (e) { e.remove(); });
    var tx = 'الكمية اللي قلتها ' + num(30) + ' غلط، المقصود ' + num(24) + '.';
    var ops = role('ops');
    var anno = function (t) { return '<span class="mg-anno" data-skip>' + t + '</span>'; };
    var h = '<div class="mg-stack mg-static" id="mg-stack" data-mg>' +
      '<section>' + anno('1  Author: menu on the own message') + '<ul class="na-msgs">' + bub({ own: true, html: esc(tx), time: hm(13, 30) }) + '</ul>' +
      '<div class="na-sheet" role="dialog" aria-label="' + esc(T('msg.hide')) + '"><div class="grab"></div><button type="button" class="na-link">' + I.eyeoff + '<span>' + T('msg.hide') + '</span></button><button type="button" class="na-link">' + I.x.replace('stroke-width="2.5"', 'stroke-width="2"') + '<span>' + T('msg.hide.cancel') + '</span></button></div></section>' +
      '<section>' + anno('2  Author: the one-time question') + '<div class="na-dialog" role="alertdialog"><p style="color:var(--ink);font-size:16px;line-height:1.6">' + T('msg.hide.ask') + '</p><div class="acts"><button type="button" class="btn">' + T('msg.hide.cancel') + '</button><button type="button" class="btn btn-primary">' + T('msg.hide.ok') + '</button></div></div></section>' +
      '<section>' + anno('3  Author: own view afterwards') + '<ul class="na-msgs">' + bub({ own: true, cls: 'is-hid mine', html: esc(tx), time: hm(13, 30), extra: '' }).replace('<p dir="auto">', '<p dir="auto"><span class="na-tag hidtag" style="margin-inline:0 6px">' + T('msg.hidden.mine') + '</span>') + '</ul></section>' +
      '<section>' + anno('4  Other member') + '<ul class="na-msgs">' + hid({ who: 'منى', role: ops, time: hm(13, 30) }) + '</ul></section>' +
      '<section>' + anno('5  Management reading') + '<ul class="na-msgs">' + bub({ who: 'منى', role: ops, cls: 'is-hid mgmt', html: esc(tx), time: hm(13, 30), hidby: T('msg.hidden.by', { who: 'عضو ' + ops, when: T('msg.day.today') + ' ' + hm(14, 15) }) }) + '</ul></section></div>';
    var sec = stage(T('sh.messages'), h);
    return sec;
  }

  // ---------- B12 notices ----------
  function notices() {
    var anno = function (t) { return '<span class="mg-anno" data-skip>' + t + '</span>'; };
    var card = function (a, noteTone, noteText, btn, extra) {
      return '<section>' + anno(a) + '<div class="mg-sheetcard"><div class="grab"></div><h2>' + T('msg.push.row') + '</h2><p class="mg-lead" style="margin:0">' + T('msg.push.help') + '</p>' +
        (noteText ? '<p class="na-note ' + noteTone + '" role="status">' + noteText + '</p>' : '') + (extra || '') + (btn ? '<button type="button" class="btn ' + (btn[1] ? 'btn-primary' : '') + '">' + btn[0] + '</button>' : '') + '</div></section>';
    };
    var h = '<div class="mg-stack mg-static" data-mg>' +
      card('1  Not asked yet', '', '', [T('msg.push.turnOn'), true]) +
      card('2  On', 'ok', T('msg.push.on'), [T('msg.push.turnOff'), false]) +
      card('3  Turned off by me', '', T('msg.push.off'), [T('msg.push.turnOn'), true]) +
      card('4  Blocked by the phone', 'bad', T('msg.push.blocked'), null) +
      card('5  iPhone, not on the home screen', 'warn', T('msg.push.ios'), null) +
      card('6  Not supported', '', T('msg.push.none'), null) +
      '<section>' + anno('7  After turning on') + '<div class="na-toast" role="status">' + T('msg.push.done') + '</div></section></div>';
    return stage(T('sh.messages'), h);
  }

  // ---------- B13 / B14 on a computer ----------
  function allChats() {
    var sels = '<div class="mg-sels"><label>' + T('msg.all.person') + '<select class="al-select"><option>' + T('msg.all.anyone') + '</option></select></label></div>';
    var rows = [
      { init: 'ي', name: T('msg.all.between', { a: 'ياسر', b: 'هالة' }), last: 'هبعتلك الفاتورة بكرة.', time: hm(12, 20), open: true },
      { av: 'team', name: 'فريق ' + role('ops'), last: 'سامح: @منى ابعتي رقم الشغلانة لأمينة', time: hm(13, 40) },
      { init: 'أ', name: T('msg.all.between', { a: 'أمينة', b: 'كريم' }), last: 'الرف التالت اتجرد.', time: hm(11, 5) },
      { init: 'ر', name: T('msg.all.between', { a: 'رنا', b: 'طارق' }), last: 'تمام.', time: T('msg.day.yesterday') },
      { av: 'team', name: T('msg.team.all'), last: 'هبة: اجتماع الفريق الأحد الساعة ' + num(10) + '.', time: T('msg.day.yesterday') },
      { init: 'ه', name: T('msg.all.between', { a: 'هبة', b: 'سامح' }), last: T('msg.row.pdf'), time: num(4) + ' ديسمبر' }
    ];
    var tx = 'الكمية اللي قلتها ' + num(30) + ' غلط، المقصود ' + num(24) + '.';
    var body = div(T('msg.day.today')) + msgs([
      bub({ who: 'ياسر', role: role('fin'), html: 'التحويل بتاع الطلب وصل. هبعتلك الفاتورة بكرة.', time: hm(12, 5) }),
      bub({ cls: 'is-hid mgmt', who: 'هالة', role: role('cat'), html: esc(tx), time: hm(12, 12), hidby: T('msg.hidden.by', { who: 'هالة', when: T('msg.day.today') + ' ' + hm(12, 14) }) }),
      bub({ who: 'ياسر', role: role('fin'), html: 'تمام.', time: hm(12, 20) })
    ]).replace(/<li class="na-msg"><div class="na-msg-who"><b><bdi>هالة/, '<li class="na-msg own"><div class="na-msg-who"><b><bdi>هالة');
    var pn = '<section class="mg-pane" data-mg aria-label="' + esc(T('msg.all.between', { a: 'ياسر', b: 'هالة' })) + '"><header class="mg-head"><div class="mg-who"><b>' + T('msg.all.between', { a: '<bdi>ياسر</bdi>', b: '<bdi>هالة</bdi>' }) + '</b><span>' + tagH(T('msg.chip.direct')) + '</span></div></header>' + line('read', T('msg.all.line')) + '<div class="mg-body">' + body + '</div></section>';
    var h = '<p class="mg-lead">' + T('msg.all.help') + '</p><div class="mg-tools" style="margin-bottom:14px"><div style="display:flex;flex-wrap:wrap;gap:12px;align-items:end">' + sels + chips([['all', T('msg.chip.all'), 6], ['d', T('msg.chip.direct'), 4], ['t', T('msg.chip.teams'), 2]], 'all') + '</div></div>' +
      '<div class="mg-cols"><div class="na-list">' + rows.map(row).join('') + '</div>' + pn + '</div>';
    return stage(T('sh.chatsAll'), h);
  }
  function chatsDesk() {
    var rows = ROWS.map(function (r, i) { var c = Object.assign({}, r); if (i === 0) c.open = true; return c; });
    var body = '<button type="button" class="btn mg-older">' + T('msg.older') + '</button>' + div(T('msg.day.yesterday')) + msgs([
        bub({ own: true, html: 'الأكواب البيضاء وصلت؟', time: hm(16, 20) }),
        bub({ html: 'لسه. الشحنة هتوصل بكرة الصبح.', time: hm(16, 32) })
      ]) + div(T('msg.day.today')) + msgs([bub({ html: 'الشحنة وصلت. اتعدّت واتخزنت.', time: hm(12, 5) })]) +
      div(pl('msg.divider', 2), true) + msgs([
        bub({ extra: photo(P_SHELF, 'shelf-white-mugs.jpg'), time: hm(13, 48) }),
        hid({ time: hm(13, 50) }),
        bub({ own: true, html: 'تمام. خلّي ' + num(24) + ' كوب على جنب للطلب ده.', extra: orderCard('POD-1007'), time: hm(14, 10), seen: hm(14, 15) })
      ]);
    var pn = '<section class="mg-pane" data-mg aria-label="أمينة"><header class="mg-head">' + avatar('أ') + '<div class="mg-who"><b><bdi>أمينة</bdi></b><span>' + tagH(role('wh')) + '</span></div><button type="button" class="btn btn-sm det">' + T('msg.details') + '</button></header>' + line('read', T('msg.line.mgmt')) + '<div class="mg-body">' + body + '</div><div class="mg-foot">' + composer({}) + '</div></section>';
    var h = '<p class="mg-lead">' + T('msg.list.help') + '</p><div class="mg-cols"><div><div class="mg-tools">' + find(T('msg.find')) + chips([['all', T('msg.chip.all'), 7], ['d', T('msg.chip.direct'), 5], ['t', T('msg.chip.teams'), 2]], 'all') + '<button type="button" class="btn btn-primary na-main mg-new">' + I.plus + T('msg.new') + '</button></div><div class="na-list">' + rows.map(row).join('') + '</div></div>' + pn + '</div>';
    return stage(T('sh.messages'), h);
  }

  window.MG = { T: T, num: num, top: top, sheet: sheet, side: side, todayCard: todayCard, list: list, empty: empty, newChat: newChat, oneToOne: oneToOne, oldChat: oldChat, ownerChat: ownerChat, teamChat: teamChat,
    orderShort: orderShort, jobShort: jobShort, orderThread: orderThread, jobThread: jobThread, leavePage: leavePage, leaveThread: leaveThread, hiding: hiding, notices: notices, allChats: allChats, chatsDesk: chatsDesk,
    menuOpen: function () { var f = $('#mg-panel .mg-foot'); var c = f.querySelector('.mg-comp'); f.insertAdjacentHTML('afterbegin', '<div class="mg-menu" role="menu"><button type="button" class="na-res" role="menuitem">' + I.clip + '<span>' + T('msg.attach') + '</span></button><button type="button" class="na-res" role="menuitem">' + I.order + '<span>' + T('msg.attach.order') + '</span></button></div>'); } };
})();
