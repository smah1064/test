// wb- lot (#353): the new parts of the dashboard frames w07 to w14, drawn over today's real pages with today's classes
// and tokens (ds.md). Every new word is read from window.WB_WORDS (written from ux-spec.md by wb-words-build.js); today's own
// words come from the page's own POD.t. Nothing here is code for the site.
window.WB = (() => {
  const P = () => window.POD;
  const ar = () => P().lang === 'ar';
  const esc = (s) => P().esc(String(s == null ? '' : s));
  const t = (k, p) => P().t(k, p);
  const num = (n) => P().num(n);
  const SEP = '، ';
  let D = null;
  const w = (k, p = {}) => { const e = window.WB_WORDS[k]; if (!e || !e[ar() ? 1 : 0]) throw new Error('no word ' + k); let s = e[ar() ? 1 : 0]; for (const x of Object.keys(p)) s = s.split('{' + x + '}').join(p[x]); return s; };
  /** A new word with its names kept in their own direction (the order number left to right, the maker's name as it is). */
  const wh = (k, p = {}) => { const keep = {}; const q = {}; Object.keys(p).forEach((x, i) => { keep['\u0001' + i + '\u0002'] = [x, p[x]]; q[x] = '\u0001' + i + '\u0002'; }); let s = esc(w(k, q)); Object.keys(keep).forEach((m) => { const [x, v] = keep[m]; s = s.split(m).join(`<bdi dir="${x === 'order' ? 'ltr' : 'auto'}">${esc(v)}</bdi>`); }); return s; };
  const form = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  const wp = (base, n, p = {}) => w(base + '.' + form(n), { ...p, n: num(n) });
  const ICON = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16v.01"/>',
    building: '<path d="M4 21V5l8-2v18"/><path d="M12 9l8 2v10"/><path d="M2 21h20"/><path d="M8 9v.01M8 13v.01M8 17v.01M16 13v.01M16 17v.01"/>',
    team: '<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0114 0v2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
    check: '<path d="M5 12l5 5L20 7"/>'
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
  const g = (icon, text) => `<span class="wb-g">${icon === 'x' ? '' : svg(icon)}${esc(text)}</span>`;
  const tag = (tone, icon, text) => `<span class="na-tag hj-tag ${tone}" data-d>${icon ? g(icon, text) : esc(text)}</span>`;
  // ---- days and times (Cairo) ----
  const cairoDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date(iso));
  const dayOf = (ymd) => new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(ymd + 'T12:00:00Z')).replace('،', '');
  const timeOf = (iso) => new Date(iso).toLocaleTimeString('ar-EG', { hourCycle: 'h12', timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
  const whenOf = (iso) => dayOf(cairoDay(iso)) + ' ' + timeOf(iso);
  const job = (id) => D.JOBS.find((j) => j.itemId === id);
  const house = (j) => j.house.houseName;
  const order = (j) => `<bdi dir="ltr">${esc(j.orderNumber)}</bdi>`;
  const qty = (j) => P().plural('hj.pieces', j.pieces);
  const pTxt = (j) => P().tr(j.productName);
  const avgTxt = (n) => t('hj.avg.many', { n: new Intl.NumberFormat(ar() ? 'ar-EG' : 'en-US').format(n) });
  const url = 'https://ebda3.me/j/Kx7Pq2';
  /** A template with {url} (and the rest already put in) as HTML: escaped, the link in its own direction. */
  const withUrl = (s) => esc(s).split(esc(url)).join(`<bdi dir="ltr">${esc(url)}</bdi>`);

  // ---- the pills: grey, amber, red, the same tokens everywhere ----
  const reasonKey = { noAnswer: 'hj.red.noAnswer', cant: 'hj.red.cant', customer: 'hj.red.customer' };
  function pill(id) {
    const s = D.STATE[id];
    if (s.tone === 'grey') return tag('grey', null, t('hj.st.sent'));
    if (s.tone === 'amber') return tag('amber', 'clock', w('hj.amber'));
    if (s.tone === 'red') return tag('red', 'alert', w(reasonKey[s.reason]));
    return '';
  }
  const custTag = (id) => (D.STATE[id].customer ? tag('red', 'alert', w('hj.red.customer')) : '');

  // ---- «عند المطابع والورش» (w13) ----
  const OPEN = () => `<button type="button" class="btn btn-sm" data-d>${esc(t('hj.a.open'))}</button>`;
  const REMIND = () => `<a class="btn hj-wa" href="#" data-d>${esc(w('hj.remind.wa'))}</a>`;
  function board(role) {
    const root = document.getElementById('tab-housejobs');
    const grey = D.JOBS.filter((j) => D.STATE[j.itemId].tone === 'grey').length;
    const amber = D.JOBS.filter((j) => D.STATE[j.itemId].tone === 'amber').length;
    const red = D.JOBS.filter((j) => D.STATE[j.itemId].tone === 'red').length;
    const noNews = D.JOBS.filter((j) => D.STATE[j.itemId].tone === 'noNews').length;
    const tile = root.querySelector('.hj-tile.amber'); if (tile) { tile.classList.remove('amber'); }
    const chips = root.querySelector('[data-hj-chips]');
    const sentChip = chips.querySelector('[data-hj-chip="sent"]'); if (sentChip) sentChip.innerHTML = `${esc(t('hj.chip.sent'))} <span class="hj-n">(${esc(num(grey))})</span>`;
    const mk = (text) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'na-chip'; b.setAttribute('data-d', ''); b.textContent = text; return b; };
    const news = [mk(w('hj.chip.pastConfirm', { n: num(amber) })), mk(w('hj.chip.needsMgmt', { n: num(red) })), mk(w('hj.chip.noNews', { n: num(noNews) }))];
    const late = chips.querySelector('[data-hj-chip="late"]');
    // the spec's place is right after «متأخر»; on a phone the three come first so they are on the screen (the row scrolls)
    if (window.innerWidth < 700) news.slice().reverse().forEach((c) => chips.insertBefore(c, chips.firstChild)); else news.slice().reverse().forEach((c) => late.after(c));
    const lg = root.querySelector('[data-hj-legend]');
    if (lg) { lg.setAttribute('data-d', ''); lg.textContent = lg.textContent.replace(/\s*الأحمر = عدّى المعاد\.?/, '').trim() + ' ' + w('hj.legend.colours'); }
    root.querySelectorAll('[data-hj-row]').forEach((row) => {
      const id = row.dataset.hjRow; const s = D.STATE[id]; if (!s) return;
      const step = row.querySelector('.hj-step');
      const old = step.querySelector('.hj-tag');
      if (s.tone === 'grey' || s.tone === 'amber' || s.tone === 'red') {
        old.outerHTML = pill(id);
        if (s.customer) step.insertAdjacentHTML('beforeend', custTag(id));
        const cust = step.querySelectorAll('.hj-tag'); // today's own «بعد معاد العميل» tag would repeat it
        if (cust.length > 2) cust[cust.length - 1].remove();
      } else if (old && old.classList.contains('amber')) { old.classList.remove('amber'); old.classList.add('grey'); }
      const act = row.querySelector('.hj-act');
      if (s.tone === 'amber') { row.classList.add('wb-amber'); act.innerHTML = REMIND() + OPEN(); }
      else act.innerHTML = OPEN();
      if (s.tone === 'red') {
        row.classList.add('is-late', 'wb-red');
        if (role === 'ops') step.insertAdjacentHTML('beforeend', `<small class="wb-sub" data-d style="display:block;width:100%;color:var(--ink-2)">${esc(w('hj.mgmtTold'))}</small>`);
      }
      if (s.group && id === 'J9') row.remove();
      if (s.group && id === 'J8') {
        const j8 = job('J8'), j9 = job('J9');
        row.querySelector('.hj-name').innerHTML = `<bdi data-d>${esc(wp('hj.jobs', 2))}</bdi>`;
        row.querySelector('.hj-ord').innerHTML = `<bdi dir="ltr" data-d>${esc(j8.orderNumber)}</bdi>${SEP}<bdi dir="ltr" data-d>${esc(j9.orderNumber)}</bdi>`;
        const sk = row.querySelector('[data-hj-sku]'); if (sk) sk.remove();
        row.querySelector('.hj-qty').innerHTML = ''; // unlike pieces are never added: no total
      }
    });
  }

  // ---- the job card (w08) ----
  const byTags = (by, h) => (by ? `<span class="wb-by">${by === 'house' ? tag('grey', 'building', w('hj.by.house', { house: h })) : tag('grey', 'team', w('hj.by.team'))}</span>` : '');
  const li = (cls, text, iso, by, h) => `<li class="${cls}"><span dir="auto">${esc(text)}</span><small>${esc(whenOf(iso))}${byTags(by, h)}</small></li>`;
  const liRed = (text, extra, lines = []) => `<li class="now wb-redline"><span dir="auto">${esc(text)}</span>${extra ? `<small>${extra}</small>` : ''}${lines.map((x) => `<span class="wb-under" dir="auto">${esc(x)}</span>`).join('')}</li>`;
  const LOGS = {
    J5: (j, h) => [
      li('done', t('hj.log.sent', { house: h, channel: t('hj.ch.whatsapp') }), '2026-12-06T09:15:00Z', 'team', h),
      li('', w('hj.log.opened', { house: h }), '2026-12-07T07:05:00Z', null, h),
      li('done', t('hj.log.step.received', { house: h }), '2026-12-07T10:20:00Z', 'team', h),
      li('done', t('hj.log.step.working', { house: h }), '2026-12-07T13:00:00Z', 'house', h),
      liRed(w('hj.log.cant', { house: h, reason: w('wk.cant.r4') }), `${esc(whenOf('2026-12-08T06:40:00Z'))}${byTags('house', h)}`, [w('hj.alert.theirDay', { day: dayOf('2026-12-12') }), w('hj.mgmtTold')])
    ],
    J10: (j, h) => [
      li('done', t('hj.log.sent', { house: h, channel: t('hj.ch.whatsapp') }), '2026-12-08T07:30:00Z', 'team', h),
      li('', w('hj.log.opened', { house: h }), '2026-12-08T08:05:00Z', null, h)
    ]
  };
  function panel(id, role) {
    const p = document.getElementById('hj-panel'); const j = job(id); const s = D.STATE[id]; const h = house(j);
    const sub = p.querySelector('.hj-sub');
    sub.querySelectorAll('.hj-tag').forEach((x) => x.remove());
    sub.insertAdjacentHTML('beforeend', pill(id) + custTag(id));
    const spec = p.querySelector('.hj-top .hj-spec');
    if (id === 'J5') {
      const cust = spec.querySelector('[data-hj-custday]'); if (cust) cust.querySelectorAll('.hj-tag').forEach((x) => x.remove());
    }
    if (s.tone === 'grey') p.querySelectorAll('a[data-hj-wa]').forEach((x) => x.remove());
    const ol = p.querySelector('.hj-tl');
    const todo = [...ol.querySelectorAll('li.todo')].map((x) => x.outerHTML).join('');
    ol.innerHTML = LOGS[id](j, h).join('') + todo;
    ol.querySelectorAll('li:not(.todo)').forEach((x) => x.setAttribute('data-d', ''));
  }

  // ---- «اليوم» (w09, w10) ----
  const rowEl = ({ tone, main, acts }) => `<div class="na-row wb-row ${tone || ''}" data-d><span class="wb-main">${main}</span>${acts ? `<span class="na-acts">${acts}</span>` : ''}</div>`;
  const sub = (j) => `<span class="wb-sub">${order(j)}${SEP}${esc(pTxt(j))}${SEP}${esc(qty(j))}</span>`;
  const waBtn = (label, extra = '') => `<a class="btn hj-wa" href="#" data-d${extra}>${esc(label)}</a>`;
  const openBtn = () => `<button type="button" class="btn" data-d>${esc(t('hj.a.open'))}</button>`;
  const head = (title, tagHtml) => `<h2 class="na-h2" style="margin:0 0 6px"><button type="button" class="wb-head" data-d><b>${esc(title)}</b>${tagHtml || ''}<span class="chev" aria-hidden="true">${ar() ? '‹' : '›'}</span></button></h2>`;
  const lastDay = (iso) => dayOf(cairoDay(iso));
  const jobsOf = (tone) => D.JOBS.filter((j) => D.STATE[j.itemId].tone === tone);
  function amberCard() {
    const j2 = job('J2'), j8 = job('J8'), j9 = job('J9');
    const rows = [
      rowEl({ tone: 'amber', main: `<b><bdi>${esc(house(j2))}</bdi></b>${sub(j2)}<span class="wb-pills">${pill('J2')}</span><span class="wb-sub">${esc(t('hj.col.sent'))}${SEP}${esc(whenOf(j2.house.at))}</span>`, acts: waBtn(w('hj.remind.wa')) + openBtn() }),
      rowEl({ tone: 'amber', main: `<b><bdi>${esc(house(j8))}</bdi></b><span class="wb-sub">${order(j8)}${SEP}${order(j9)}</span><span class="wb-pills">${pill('J8')}${tag('grey', null, wp('hj.jobs', 2))}</span><span class="wb-sub">${esc(t('hj.col.sent'))}${SEP}${esc(whenOf(j8.house.at))}</span>`, acts: waBtn(w('hj.remind.wa')) + `<button type="button" class="btn" data-d>${esc(w('hj.grouped.open'))}</button>` })
    ].join('');
    return `<section class="na-card wb-card" data-d data-wb="amber">${head(wp('hj.today.amber', jobsOf('amber').length))}<div class="na-list">${rows}</div></section>`;
  }
  function redRow(id, role) {
    const j = job(id);
    return rowEl({ tone: 'red', main: `<b><bdi>${esc(house(j))}</bdi></b>${sub(j)}<span class="wb-pills">${pill(id)}${custTag(id)}</span>${role === 'ops' ? `<span class="wb-sub">${esc(w('hj.mgmtTold'))}</span>` : ''}`, acts: openBtn() });
  }
  function redCard(role) {
    const ids = role === 'ops' ? ['J1', 'J5'] : ['J1'];
    return `<section class="na-card wb-card" data-d data-wb="red">${role === 'ops' ? head(w('hj.needsMgmt'), tag('red', null, num(ids.length))) : ''}<div class="na-list">${ids.map((id) => redRow(id, role)).join('')}</div></section>`;
  }
  const STEP_WORD = { sent: 'hj.st.sent', received: 'hj.st.received', working: 'hj.st.working' };
  function newsCard(empty) {
    if (empty) return `<div class="na-allgood wb-inset" data-d data-wb="empty" style="cursor:default"><span class="ok" aria-hidden="true">✓</span><span class="txt"><b>${esc(w('hj.nn.empty').replace(' ✓', '').replace('✓', ''))}</b></span></div>`;
    // agreed day nearest first (J3, then J11)
    const list = jobsOf('noNews').sort((a, b) => a.house.due.localeCompare(b.house.due));
    const rows = list.map((j) => {
      const last = j.house.log[j.house.log.length - 1];
      const what = last.kind === 'sent' ? t('hj.st.sent') : t(STEP_WORD[last.step]);
      return rowEl({ main: `<b><bdi>${esc(house(j))}</bdi></b>${sub(j)}<span class="wb-sub">${esc(wp('hj.nn.last', D.STATE[j.itemId].days))}${SEP}${esc(what)}${SEP}${esc(lastDay(last.at))}</span><span class="wb-sub">${esc(t('hj.col.due'))}${SEP}${esc(dayOf(j.house.due))}</span>`, acts: waBtn(w('hj.followup')) + openBtn() });
    }).join('');
    return `<section class="na-card wb-card" data-d data-wb="news">${head(w('hj.nn.title'), tag('grey', null, num(list.length)))}<p class="wb-subh">${esc(w('hj.nn.sub'))}</p><div class="na-list">${rows}</div></section>`;
  }
  // The maker cards (ds.md 5.6), outside the send panel
  const SUG = {
    amal: { name: 'مطبعة الأمل', out: 5, onTime: 92, avg: 2.1, unit: 18 },
    badr: { name: 'ورشة البدر', out: 2, onTime: 85, avg: 2.8, unit: 21, own: () => w('hj.alert.theirOwn.cant', { reason: w('wk.cant.r4') }) },
    shorouk: { name: 'مطبعة الشروق السريع', out: 1, onTime: 80, avg: 3.2, unit: null, own: () => w('hj.alert.theirOwn.noAnswer') }
  };
  function sugCard(s, j, first) {
    const m = P().money;
    const price = s.unit && j.itemId === 'J1' ? `<div><small>${esc(t('pr.s.price'))}</small><b>${esc(m(s.unit * j.pieces))}</b><i>${esc(num(j.pieces))} × ${esc(m(s.unit))}</i></div>` : `<div><small>${esc(t('pr.s.price'))}</small><b>—</b><i>${esc(t('pr.s.noPrice'))}</i></div>`;
    const own = s.own ? `<div class="wb-own">${tag('red', 'alert', s.own())}</div>` : '';
    return `<div class="wb-sc" data-d><div class="wb-sc-h"><bdi>${esc(s.name)}</bdi></div>${own}
      <div class="wb-sc-g">${price}<div><small>${esc(t('pr.s.out'))}</small><b>${esc(P().plural('pr.s.jobs', s.out))}</b></div>
      <div><small>${esc(t('pr.s.onTime'))}</small><b>${esc(num(s.onTime))}٪</b></div><div><small>&nbsp;</small><b>${esc(avgTxt(s.avg))}</b></div></div>
      <button type="button" class="btn${first ? ' btn-primary' : ''}">${esc(w('hj.alert.sendThere'))}</button></div>`;
  }
  // the rule: a maker with a red job of its own comes last, with its red pill and a plain button; primary on the first without one
  const SUGS = { J1: ['amal', 'badr'], J5: ['amal', 'shorouk'] };
  function alertCard(id, role, o = {}) {
    const j = job(id); const s = D.STATE[id]; const h = house(j);
    const titleKey = s.reason === 'cant' ? 'hj.alert.title.cant' : 'hj.alert.title.noAnswer';
    const facts = [
      [t('hj.d.house'), `<b><bdi>${esc(h)}</bdi></b>`],
      [t('hj.d.order'), `${order(j)}${SEP}${esc(pTxt(j))}${SEP}${esc(qty(j))}`],
      [t('hj.d.due'), esc(dayOf(j.house.due))]
    ];
    facts.push([t('hj.d.customer'), esc(dayOf(j.deliverBy))]);
    if (s.customer) facts.push(['', tag('red', 'alert', w('hj.red.customer')), 'wide']);
    const why = s.reason === 'cant' ? `<p class="wb-line" data-d><b>${esc(w('hj.alert.reason', { reason: w('wk.cant.r4') }))}</b><br>${esc(w('hj.alert.theirDay', { day: dayOf(s.theirDay) }))}</p>` : '';
    const sugg = (SUGS[id] || []).map((k, i) => sugCard(SUG[k], j, i === 0)).join('');
    const hasWa = !!j.house.houseId && D.HOUSES.find((x) => x.id === j.house.houseId).whatsapp;
    const talk = hasWa ? `<a class="btn hj-wa" href="#">${esc(w('hj.alert.callThem'))}</a>` : '';
    return `<section class="na-card wb-alert" data-d data-wb="alert-${id}">
      <div class="wb-top">${tag('red', 'alert', w('hj.alert.needsYou'))}</div>
      <h2>${wh(titleKey, { house: h, order: j.orderNumber })}</h2>
      <dl class="wb-facts">${facts.map(([k, v, wide]) => (wide ? `<dd class="wb-wide">${v}</dd>` : `<dt>${esc(k)}</dt><dd>${v}</dd>`)).join('')}</dl>${why}
      <div><p class="wb-subh" style="font-weight:700">${esc(w('hj.alert.suggest'))}</p><div class="wb-sc-list">${sugg}</div></div>
      <p class="na-note" data-d role="note">${esc(w('hj.alert.moveNote'))}</p>
      <div class="wb-btns"><button type="button" class="btn">${esc(w('hj.alert.keep', { house: h }))}</button>${talk}</div></section>`;
  }
  function today(role, o = {}) {
    const box = document.getElementById('tab-today');
    const hello = box.querySelector('.na-hello');
    const needs = [...box.querySelectorAll('h2.na-h2')].map((h) => h.parentElement).find((e) => e.querySelector('.na-needs')) || hello;
    if (role === 'mgmt') {
      const h2 = [...box.querySelectorAll('h2.na-h2')].find((h) => h.textContent.trim() === t('sh.needs'));
      box.querySelectorAll('[data-need-none]').forEach((x) => x.remove());
      h2.insertAdjacentHTML('afterend', `<div class="wb-stack" style="display:grid;gap:12px;margin-bottom:12px">${alertCard('J5', role)}${redCard('mgmt')}</div>`);
      const team = [...box.querySelectorAll('h2.na-h2')].find((h) => h.textContent.trim() === t('sh.blk.team'));
      const lines = team.parentElement.querySelector('.na-qlines');
      const line = (title, n, tone) => `<button type="button" class="na-qline" data-d><b>${esc(title)}</b><span class="na-tag ${tone}" aria-hidden="true">${esc(num(n))}</span><span class="chev" aria-hidden="true">${ar() ? '‹' : '›'}</span></button>`;
      lines.insertAdjacentHTML('beforeend', line(w('hj.mgr.late'), jobsOf('amber').length, 'amber') + line(w('hj.mgr.nonews'), jobsOf('noNews').length, ''));
    } else {
      needs.insertAdjacentHTML('afterend', `<div class="wb-stack" style="display:grid;gap:12px;margin-top:12px">${redCard('ops')}${amberCard()}${newsCard(false)}</div>`);
    }
  }
  function alertOnly(id) {
    const box = document.getElementById('tab-today');
    box.innerHTML = `<div class="na-hello"><h1>${esc(t('sh.today'))}</h1></div><div style="display:grid;gap:12px">${alertCard(id, 'mgmt')}</div>`;
  }

  // ---- the reminder sheet (w11) ----
  function reminder() {
    const j = job('J2'); const h = house(j);
    const hs = D.HOUSES.find((x) => x.id === j.house.houseId);
    const text = w('msg.remind', { house: h, order: j.orderNumber, product: pTxt(j), url });
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form'; dlg.setAttribute('data-d', '');
    // only the maker's own ways: ورشة الندى has WhatsApp and no e-mail
    const ways = (hs.whatsapp ? `<a class="btn hj-wa" href="#" style="min-height:48px;display:flex;align-items:center;justify-content:center">${esc(w('hj.remind.wa'))}</a>` : '') + (hs.email ? `<button type="button" class="btn" style="min-height:48px">${esc(w('hj.remind.email'))}</button>` : '');
    dlg.innerHTML = `<h3>${esc(w('hj.remind.title'))}</h3>
      <p class="wb-subh"><bdi>${esc(h)}</bdi>${SEP}${order(j)}${SEP}${esc(pTxt(j))}</p>
      <p class="wb-prevh">${esc(t('hj.ch.whatsapp'))}</p><p class="wb-prev">${withUrl(text)}</p>
      <p class="wb-subh" style="margin:10px 0 12px">${esc(w('hj.log.opened', { house: h }))}${SEP}${esc(whenOf('2026-12-07T16:10:00Z'))}</p>
      <div style="display:grid;gap:8px">${ways}
      <button type="button" class="btn" style="min-height:48px">${esc(w('hj.remind.close'))}</button></div>`;
    document.body.appendChild(dlg); dlg.showModal();
  }

  // ---- the send panel's message preview (w07) ----
  const emailTop = (m) => `<div style="background:#f4f5f7;border-radius:10px;padding:12px;font-family:Tahoma,Cairo,Arial,sans-serif;color:#16181d" data-d>
    <div style="font-weight:800;font-size:17px;margin-bottom:10px">${esc(m.brand)}</div>
    <div class="wb-clip" style="background:#fff;border-radius:14px;padding:16px;direction:${ar() ? 'rtl' : 'ltr'};text-align:${ar() ? 'right' : 'left'};font-size:14.5px;line-height:1.7">
      <p style="margin:0 0 8px">${esc(m.hello)}</p><p style="margin:0 0 8px">${esc(m.intro)}</p><p style="margin:0 0 8px;font-weight:700">${esc(m.due)}</p>
      <p style="margin:0 0 8px;font-weight:700">${withUrl(w('msg.link', { url }))}</p><p style="margin:0 0 8px">${esc(w('msg.linkAsk'))}</p>
      <p style="margin:0;color:#555">…</p></div></div>`;
  function wa(m) {
    const lines = m.wa.split('\n'); const at = lines.findIndex((l) => l.startsWith(m.expiresStart));
    const fmt = (body) => esc(body).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<bdi dir="ltr">$1</bdi>');
    // after the expiry line: a blank line, the three new lines (one marked block), then today's thanks
    const block = [w('msg.link', { url }), w('msg.linkAsk'), w('msg.linkEnds')].map(fmt).join('\n');
    const head = lines.slice(0, at + 1).map(fmt).join('\n');
    const tail = lines.slice(at + 1).map(fmt).join('\n');
    return head + '\n\n<span class="wb-new">' + block + '</span>' + tail;
  }
  function send(m) {
    const j = job('J2');
    document.body.classList.add('na-panel-open');
    const p = document.createElement('aside'); p.id = 'wb-panel'; p.className = 'na-panel'; p.setAttribute('data-d', '');
    p.innerHTML = `<header class="na-panel-head"><div class="na-job-h"><h2><bdi>${esc(t('hj.jobTitle', { item: pTxt(j), qty: qty(j) }))}</bdi></h2></div><button type="button" class="btn btn-sm na-x" aria-label="${esc(t('sh.close'))}">✕</button></header>
      <div class="na-panel-body"><div class="send-panel" style="display:grid;gap:12px">
        <div class="field"><label>${esc(t('pr.s.who'))}</label><div class="chip-row"><span class="check-chip"><b><bdi>${esc(house(j))}</bdi></b></span></div></div>
        <div class="field"><label>${esc(t('houses.via'))}</label><div class="chip-row"><span class="check-chip"><b>${esc(t('hj.ch.whatsapp'))}</b></span></div></div>
        <div class="field"><label>${esc(t('houses.due'))}</label><div class="check-chip" style="display:inline-block"><b>${esc(dayOf(j.house.due))}</b></div></div>
        <div><p class="wb-prevh">${esc(t('hj.ch.whatsapp'))}</p><p class="wb-prev" data-d>${wa(m)}</p></div>
        <div><p class="wb-prevh">${esc(t('hj.ch.email'))}</p><p style="margin:0 0 8px;font-weight:700;font-size:14.5px">${esc(m.subject)}</p>${emailTop(m)}</div>
        <button type="button" class="btn btn-primary" style="min-height:48px">${esc(t('houses.sendNow'))}</button>
      </div></div>`;
    document.body.appendChild(p);
  }

  // ---- the e-mail to Management, in a phone's mail view (w14) ----
  function mail(m) {
    const j = job('J5'); const st = D.STATE.J5; const h = house(j);
    document.body.innerHTML = '';
    document.body.className = '';
    document.body.style.cssText = 'margin:0;background:#f4f5f7;font-family:Cairo,Tahoma,Arial,sans-serif;color:#16181d';
    const names = SUG.amal.name + SEP.trim() + ' ' + SUG.shorouk.name;
    const btn = `<a href="#" style="background:#ca3d1a;color:#fff;text-decoration:none;padding:11px 18px;border-radius:10px;display:inline-block;font-weight:700;margin:0 0 8px">${esc(w('mail.alert.button'))}</a>`;
    const theirDay = dayOf(st.theirDay); const custDay = dayOf(j.deliverBy);
    // one e-mail for the job, naming both causes known when it is sent (Management's answer 42 B); the subject names the most serious
    document.body.innerHTML = `<div data-d>
      <div class="wb-mailbar"><span style="font-size:22px" aria-hidden="true">${ar() ? '→' : '←'}</span></div>
      <div class="wb-mailhead"><h1>${wh('mail.alert.subject.cant', { order: j.orderNumber, house: h })}</h1>
        <div class="wb-from"><span class="wb-av" aria-hidden="true"><img src="/favicon.svg" alt="" style="width:26px;height:26px"></span><b>${esc(m.brand)}</b></div></div>
      <div style="max-width:560px;margin:0 auto;padding:16px 12px">
        <div style="font-weight:800;font-size:18px;margin-bottom:14px">${esc(m.brand)}</div>
        <div style="background:#fff;border-radius:14px;padding:18px;direction:rtl;text-align:right">
          <p style="margin:0 0 12px;font-weight:700">${esc(w('mail.alert.hello'))}</p>
          <p style="margin:0 0 12px;line-height:1.7">${wh('mail.alert.what.cant', { house: h, product: pTxt(j), reason: w('wk.cant.r4'), theirDay })}</p>
          <p style="margin:0 0 12px;line-height:1.7">${wh('mail.alert.what.customerTheirs', { house: h, theirDay, custDay })}</p>
          <p style="margin:0 0 14px;line-height:1.7;font-weight:700">${esc(w('mail.alert.days', { day: dayOf(j.house.due), custDay }))}</p>
          <p style="margin:0 0 14px;line-height:1.7">${esc(w('mail.alert.suggest', { names }))}</p>
          <p style="margin:0 0 14px">${btn}</p>
          <p style="margin:0;color:#555;font-size:13px">${esc(w('mail.alert.once'))}</p>
        </div></div></div>`;
  }
  return { init() {}, setData(d) { D = d; }, board, panel, today, alertOnly, reminder, send, mail, alertCard };
})();
