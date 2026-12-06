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
  function board(role) {
    const root = document.getElementById('tab-housejobs');
    const tile = root.querySelector('.hj-tile.amber'); if (tile) tile.classList.remove('amber');
    const chips = root.querySelector('[data-hj-chips]');
    const chip = (text, n) => `<button type="button" class="na-chip" data-d>${esc(text)}${n == null ? '' : ` <span class="hj-n">(${esc(num(n))})</span>`}</button>`;
    chips.insertAdjacentHTML('beforeend', chip(w('hj.chip.pastConfirm', { n: num(3) }), null) + chip(w('hj.needsMgmt'), 2));
    root.querySelectorAll('[data-hj-row]').forEach((row) => {
      const id = row.dataset.hjRow; const s = D.STATE[id]; if (!s) return;
      const step = row.querySelector('.hj-step');
      const old = step.querySelector('.hj-tag');
      if (s.tone === 'grey' || s.tone === 'amber' || s.tone === 'red') {
        old.outerHTML = pill(id);
        if (s.customer) step.insertAdjacentHTML('beforeend', custTag(id));
        const cust = step.querySelectorAll('.hj-tag'); // today's own «بعد معاد العميل» tag would repeat it
        if (cust.length > 2) cust[cust.length - 1].remove();
      }
      const act = row.querySelector('.hj-act');
      if (s.tone === 'amber') { row.classList.add('wb-amber'); const a = act.querySelector('a'); if (a) { a.textContent = w('hj.remind.wa'); a.setAttribute('data-d', ''); } }
      if (s.tone === 'grey') act.innerHTML = `<button type="button" class="btn btn-sm" data-d>${esc(t('hj.a.open'))}</button>`;
      if (s.tone === 'red') {
        row.classList.add('is-late', 'wb-red');
        act.innerHTML = `<button type="button" class="btn btn-sm" data-d>${esc(t('hj.a.open'))}</button>`;
        if (role === 'ops') step.insertAdjacentHTML('beforeend', `<small class="wb-sub" data-d style="display:block;width:100%;color:var(--ink-2)">${esc(w('hj.mgmtTold'))}</small>`);
      }
      if (s.group && id === 'J9') row.remove();
      if (s.group && id === 'J8') {
        const j8 = job('J8'), j9 = job('J9');
        row.querySelector('.hj-name').innerHTML = `<bdi data-d>${esc(wp('hj.today.amber', 2).split(' ')[0])}</bdi>`;
        row.querySelector('.hj-ord').innerHTML = `<bdi dir="ltr" data-d>${esc(j8.orderNumber)}</bdi>${SEP}<bdi dir="ltr" data-d>${esc(j9.orderNumber)}</bdi>`;
        const sk = row.querySelector('[data-hj-sku]'); if (sk) sk.remove();
        row.querySelector('.hj-qty').innerHTML = esc(P().plural('hj.pieces', j8.pieces + j9.pieces));
        row.querySelector('.hj-act').insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-sm" data-d>${esc(w('hj.grouped.open'))}</button>`);
      }
    });
  }

  // ---- the job card (w08) ----
  const byTags = (by, who) => {
    const h = tag('grey', 'building', w('by.workshop')); const tm = tag('grey', 'team', w('by.team')); const call = tag('grey', 'phone', w('by.call'));
    return `<span class="wb-by">${by === 'house' ? h : by === 'team' ? tm : tm + call}</span>`;
  };
  const li = (cls, text, iso, by) => `<li class="${cls}"><span dir="auto">${esc(text)}</span><small>${esc(whenOf(iso))}${byTags(by)}</small></li>`;
  const LOGS = {
    J5: (j, h) => [
      ['done', t('hj.log.sent', { house: h, channel: t('hj.ch.whatsapp') }), '2026-12-06T11:15:00Z', 'team'],
      ['', w('hj.log.opened', { house: h }), '2026-12-07T07:05:00Z', 'house'],
      ['done', t('hj.log.step.received', { house: h }), '2026-12-07T10:20:00Z', 'call'],
      ['done', t('hj.log.step.working', { house: h }), '2026-12-07T13:00:00Z', 'house'],
      ['now', w('hj.log.cant', { house: h, reason: w('wk.cant.r4') }), '2026-12-08T06:40:00Z', 'house']
    ],
    J10: (j, h) => [
      ['done', t('hj.log.sent', { house: h, channel: t('hj.ch.whatsapp') }), '2026-12-08T07:30:00Z', 'team'],
      ['now', w('hj.log.opened', { house: h }), '2026-12-08T08:05:00Z', 'house']
    ]
  };
  function panel(id, role) {
    const p = document.getElementById('hj-panel'); const j = job(id); const s = D.STATE[id]; const h = house(j);
    const sub = p.querySelector('.hj-sub');
    sub.querySelectorAll('.hj-tag').forEach((x) => x.remove());
    sub.insertAdjacentHTML('beforeend', pill(id) + custTag(id));
    const spec = p.querySelector('.hj-top .hj-spec');
    if (id === 'J5') {
      const due = spec.querySelector('[data-hj-due]');
      due.insertAdjacentHTML('afterend', `<dt data-d>${esc(w('their.date'))}</dt><dd data-d>${esc(dayOf('2026-12-12'))}</dd>`);
      const cust = spec.querySelector('[data-hj-custday]'); if (cust) cust.querySelectorAll('.hj-tag').forEach((x) => x.remove());
      const note = `<p class="na-note bad" data-d role="note"><b>${esc(w('hj.red.cant'))}</b><br>${esc(w('hj.alert.reason', { reason: w('wk.cant.r4') }))}<br>${esc(w('hj.alert.theirDay', { day: dayOf('2026-12-12') }))}${role === 'ops' ? `<br>${esc(w('hj.mgmtTold'))}` : ''}</p>`;
      p.querySelector('[data-hj-story]').insertAdjacentHTML('beforebegin', note);
    }
    if (s.tone === 'grey') p.querySelectorAll('a[data-hj-wa]').forEach((x) => x.remove());
    const ol = p.querySelector('.hj-tl');
    const todo = [...ol.querySelectorAll('li.todo')].map((x) => x.outerHTML).join('');
    ol.innerHTML = LOGS[id](j, h).map(([c, text, iso, by]) => li(c, text, iso, by)).join('') + todo;
    ol.querySelectorAll('li:not(.todo)').forEach((x) => x.setAttribute('data-d', ''));
    if (id === 'J5') {
      const acts = p.querySelector('.hj-acts');
      const btn = `<button type="button" class="btn hj-tell hj-wide" data-d>${esc(w('hj.tapFor'))}</button>`;
      const steps = acts.querySelector('.hj-steps');
      if (steps) steps.insertAdjacentHTML('afterend', btn); else acts.insertAdjacentHTML('beforeend', btn);
    }
  }

  // ---- «اليوم» (w09, w10) ----
  const rowEl = ({ tone, main, acts }) => `<div class="na-row wb-row ${tone || ''}" data-d><span class="wb-main">${main}</span>${acts ? `<span class="na-acts">${acts}</span>` : ''}</div>`;
  const sub = (j) => `<span class="wb-sub">${order(j)}${SEP}${esc(pTxt(j))}${SEP}${esc(qty(j))}</span>`;
  const waBtn = (label, extra = '') => `<a class="btn hj-wa" href="#" data-d${extra}>${esc(label)}</a>`;
  const head = (title, tagHtml) => `<h2 class="na-h2" style="margin:0 0 6px"><button type="button" class="wb-head" data-d><b>${esc(title)}</b>${tagHtml || ''}<span class="chev" aria-hidden="true">${ar() ? '‹' : '›'}</span></button></h2>`;
  const lastDay = (iso) => dayOf(cairoDay(iso));
  function amberCard() {
    const j2 = job('J2'), j8 = job('J8'), j9 = job('J9'), j10 = job('J10');
    const rows = [
      rowEl({ tone: 'amber', main: `<b><bdi>${esc(house(j2))}</bdi></b>${sub(j2)}<span class="wb-pills">${pill('J2')}</span><span class="wb-sub">${esc(t('hj.col.sent'))}${SEP}${esc(whenOf(j2.house.at))}</span>`, acts: waBtn(w('hj.remind.wa')) }),
      rowEl({ tone: 'amber', main: `<b><bdi>${esc(house(j8))}</bdi></b><span class="wb-sub">${order(j8)}${SEP}${order(j9)}</span><span class="wb-pills">${pill('J8')}${tag('grey', null, wp('hj.today.amber', 2).split(' ')[0])}</span><span class="wb-sub">${esc(t('hj.col.sent'))}${SEP}${esc(whenOf(j8.house.at))}</span>`, acts: waBtn(w('hj.remind.wa')) + `<button type="button" class="btn" data-d>${esc(w('hj.grouped.open'))}</button>` })
    ].join('');
    return `<section class="na-card wb-card" data-d data-wb="amber">${head(wp('hj.today.amber', 3))}<div class="na-list">${rows}</div></section>`;
  }
  function redCard(role) {
    const ids = role === 'ops' ? ['J1', 'J5'] : ['J1'];
    const rows = ids.map((id) => { const j = job(id); return rowEl({ tone: 'red', main: `<b><bdi>${esc(house(j))}</bdi></b>${sub(j)}<span class="wb-pills">${pill(id)}${custTag(id)}</span>${role === 'ops' ? `<span class="wb-sub">${esc(w('hj.mgmtTold'))}</span>` : ''}`, acts: `<button type="button" class="btn" data-d>${esc(t('hj.a.open'))}</button>` }); }).join('');
    return `<section class="na-card wb-card" data-d data-wb="red">${role === 'ops' ? head(w('hj.needsMgmt'), tag('red', null, num(ids.length))) : ''}<div class="na-list">${rows}</div></section>`;
  }
  function newsCard(empty) {
    if (empty) return `<div class="na-allgood wb-inset" data-d data-wb="empty" style="cursor:default"><span class="ok" aria-hidden="true">✓</span><span class="txt"><b>${esc(w('hj.nn.empty').replace(' ✓', '').replace('✓', ''))}</b></span></div>`;
    const lasts = [['J3', 3, '2026-12-03T13:00:00Z'], ['J4', 1, '2026-12-07T13:00:00Z']];
    const rows = lasts.map(([id, n, iso]) => { const j = job(id); return rowEl({ main: `<b><bdi>${esc(house(j))}</bdi></b>${sub(j)}<span class="wb-sub">${esc(wp('hj.nn.last', n))}${SEP}${esc(t('hj.st.working'))}${SEP}${esc(lastDay(iso))}</span><span class="wb-sub">${esc(t('hj.col.due'))}${SEP}${esc(dayOf(j.house.due))}</span>`, acts: waBtn(w('hj.followup')) }); }).join('');
    return `<section class="na-card wb-card" data-d data-wb="news">${head(w('hj.nn.title'), tag('grey', null, num(2)))}<p class="wb-subh">${esc(w('hj.nn.sub'))}</p><div class="na-list">${rows}</div></section>`;
  }
  // The maker cards (ds.md 5.6), outside the send panel
  const SUG = {
    amal: { name: 'مطبعة الأمل', out: 5, onTime: 92, avg: 2.1, unit: 18, wa: true },
    badr: { name: 'ورشة البدر', out: 1, onTime: 85, avg: 2.8, unit: 21, wa: true },
    shorouk: { name: 'مطبعة الشروق السريع', out: 1, onTime: 79, avg: 3.2, unit: null, wa: false }
  };
  function sugCard(s, j, first) {
    const m = P().money;
    const price = s.unit && j.itemId === 'J1' ? `<div><small>${esc(t('pr.s.price'))}</small><b>${esc(m(s.unit * j.pieces))}</b><i>${esc(num(j.pieces))} × ${esc(m(s.unit))}</i></div>` : `<div><small>${esc(t('pr.s.price'))}</small><b>—</b><i>${esc(t('pr.s.noPrice'))}</i></div>`;
    return `<div class="wb-sc" data-d><div class="wb-sc-h"><bdi>${esc(s.name)}</bdi></div>
      <div class="wb-sc-g">${price}<div><small>${esc(t('pr.s.out'))}</small><b>${esc(P().plural('pr.s.jobs', s.out))}</b></div>
      <div><small>${esc(t('pr.s.onTime'))}</small><b>${esc(num(s.onTime))}٪</b></div><div><small>&nbsp;</small><b>${esc(P().plural('hj.avg', s.avg))}</b></div></div>
      <button type="button" class="btn${first ? ' btn-primary' : ''}">${esc(w('hj.alert.sendThere'))}</button></div>`;
  }
  const SUGS = { J1: ['amal', 'badr'], J5: ['amal', 'shorouk'] };
  function alertCard(id, role, o = {}) {
    const j = job(id); const s = D.STATE[id]; const h = house(j);
    const titleKey = s.reason === 'cant' ? 'hj.alert.title.cant' : 'hj.alert.title.noAnswer';
    const facts = [
      [t('hj.d.house'), `<b><bdi>${esc(h)}</bdi></b>`],
      [t('hj.d.order'), `${order(j)}${SEP}${esc(pTxt(j))}${SEP}${esc(qty(j))}`],
      [t('hj.d.due'), esc(dayOf(j.house.due))]
    ];
    if (s.reason === 'cant') {
      facts.push([w('their.date'), esc(dayOf('2026-12-12'))]);
      facts.push([w('hj.alert.reason', { reason: '' }).replace(/[:：]\s*$/, ''), esc(w('wk.cant.r4'))]);
    }
    facts.push([t('hj.d.customer'), `${esc(dayOf(j.deliverBy))}${s.customer ? ' ' + tag('red', 'alert', t('hj.cust.after')) : ''}`]);
    const sugg = (SUGS[id] || []).map((k, i) => sugCard(SUG[k], j, i === 0)).join('');
    const hasWa = !!j.house.houseId && D.HOUSES.find((x) => x.id === j.house.houseId).whatsapp;
    const talk = hasWa ? `<a class="btn hj-wa" href="#">${esc(w('alert.talk'))}</a>` : '';
    return `<section class="na-card wb-alert" data-d data-wb="alert-${id}">
      <div class="wb-top">${tag('red', 'alert', w('alert.needsYou'))}</div>
      <h2>${wh(titleKey, { house: h, order: j.orderNumber })}</h2>
      <dl class="wb-facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>
      <div><p class="wb-subh" style="font-weight:700">${esc(w('hj.alert.suggest'))}</p><div class="wb-sc-list">${sugg}</div></div>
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
      lines.insertAdjacentHTML('beforeend', line(w('hj.mgr.late'), 3, 'amber') + line(w('hj.mgr.nonews'), 2, ''));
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
    const text = w('msg.remind', { house: h, order: j.orderNumber, product: pTxt(j), url });
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form'; dlg.setAttribute('data-d', '');
    dlg.innerHTML = `<h3>${esc(w('hj.remind.title'))}</h3>
      <p class="wb-subh"><bdi>${esc(h)}</bdi>${SEP}${order(j)}${SEP}${esc(pTxt(j))}</p>
      <p class="wb-prevh">${esc(t('hj.ch.whatsapp'))}</p><p class="wb-prev">${withUrl(text)}</p>
      <p class="wb-subh" style="margin:10px 0 12px">${esc(w('hj.log.opened', { house: h }))}${SEP}${esc(whenOf('2026-12-07T16:10:00Z'))}</p>
      <div style="display:grid;gap:8px"><a class="btn hj-wa" href="#" style="min-height:48px;display:flex;align-items:center;justify-content:center">${esc(w('hj.remind.wa'))}</a>
      <button type="button" class="btn" style="min-height:48px">${esc(w('hj.remind.email'))}</button>
      <button type="button" class="btn" style="min-height:48px">${esc(t('rd.close'))}</button></div>`;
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
    const add = ['\u0002' + w('msg.link', { url }), '\u0002' + w('msg.linkAsk'), ''];
    lines.splice(at, 0, ...add);
    let html = lines.map((l) => { const neu = l.startsWith('\u0002'); const x = esc(l.replace('\u0002', '')).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<bdi dir="ltr">$1</bdi>'); return neu ? `<span class="wb-new">${x}</span>` : x; }).join('\n');
    return html;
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
    const j = job('J1'); const h = house(j); const day = dayOf(cairoDay(j.house.at));
    document.body.innerHTML = '';
    document.body.className = '';
    document.body.style.cssText = 'margin:0;background:#f4f5f7;font-family:Cairo,Tahoma,Arial,sans-serif;color:#16181d';
    const names = SUG.amal.name + SEP.trim() + ' ' + SUG.badr.name;
    const btn = `<a href="#" style="background:#ca3d1a;color:#fff;text-decoration:none;padding:11px 18px;border-radius:10px;display:inline-block;font-weight:700;margin:0 0 8px">${esc(w('mail.alert.button'))}</a>`;
    document.body.innerHTML = `<div data-d>
      <div class="wb-mailbar"><span style="font-size:22px" aria-hidden="true">${ar() ? '→' : '←'}</span></div>
      <div class="wb-mailhead"><h1>${wh('mail.alert.subject.noAnswer', { order: j.orderNumber, house: h })}</h1>
        <div class="wb-from"><span class="wb-av" aria-hidden="true"><img src="/favicon.svg" alt="" style="width:26px;height:26px"></span><b>${esc(m.brand)}</b></div></div>
      <div style="max-width:560px;margin:0 auto;padding:16px 12px">
        <div style="font-weight:800;font-size:18px;margin-bottom:14px">${esc(m.brand)}</div>
        <div style="background:#fff;border-radius:14px;padding:18px;direction:rtl;text-align:right">
          <p style="margin:0 0 12px;font-weight:700">${esc(w('mail.alert.hello'))}</p>
          <p style="margin:0 0 12px;font-weight:700;color:#9b1c12">${esc(w('hj.red.noAnswer'))}</p>
          <p style="margin:0 0 12px;line-height:1.7">${wh('mail.alert.what.noAnswer', { product: pTxt(j), qty: num(j.pieces), house: h, day })}</p>
          <p style="margin:0 0 14px;line-height:1.7">${esc(w('mail.alert.suggest', { names }))}</p>
          <p style="margin:0 0 14px">${btn}</p>
          <p style="margin:0;color:#555;font-size:13px">${esc(w('mail.alert.once'))}</p>
        </div></div></div>`;
  }
  return { init() {}, setData(d) { D = d; }, board, panel, today, alertOnly, reminder, send, mail, alertCard };
})();
