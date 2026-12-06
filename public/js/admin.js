/* Production dashboard: works through the print queue one item at a time. */
(function () {
  'use strict';

  const { esc, money, toast, t, tr } = POD;
  // The password is sent once to sign in; after that a session token is used.
  const KEY = 'pod-admin-token';
  const $ = (id) => document.getElementById(id);
  // Arabic lists with numbers: a "·" next to Arabic-Indic digits reads as the zero "٠" ("١٣ طلب · ١٣ منتج" looks like
  // "١٣ طلب ٠١٣ منتج"), so the Arabic page separates them with the Arabic comma. English keeps the dot.
  const SEP = () => (POD.lang === 'ar' ? '، ' : ' · ');
  /** A text from the strings with "·" between numbers: the same, Arabic comma in Arabic. */
  const listed = (s) => (POD.lang === 'ar' ? String(s).replace(/ · /g, '، ') : String(s));
  /*
   * Number boxes ([data-num]: coupons, expenses, the shipping cost in admin.html; Accounts' real costs and the
   * prices & costs table drawn below) are text boxes with a number keyboard: a number box drops what an Arabic
   * keyboard types ("١٥", "٢٫٥") and stays empty, which read as 0 or deleted a saved cost. What is typed is read
   * with POD.latinDigits (Arabic-Indic and Persian digits, the Arabic decimal "٫"); grouping marks and spaces are
   * left out. data-min and data-whole keep the checks the number boxes had (shown when the form is sent);
   * data-need: an empty box is a mistake too (never taken as 0).
   */
  // (Read by the one rule for every money box, js/amount-text.js: "1,250" is 1250, "1,5" is 1.5. QA #76.)
  const numText = (el) => { const raw = POD.latinDigits(el.value).replace(/[\s\u066C\u200E\u200F]/g, '').replace(/\u2212/g, '-'); const x = raw && typeof POD_AMOUNT !== 'undefined' ? POD_AMOUNT.amountText(raw, { signed: true }) : null; return x === null ? raw : x; };
  function numProblem(el) {
    const s = numText(el);
    // (A box can say its own empty message: "0 if there is none" made delivery free for every order on "Free from". QA #47.)
    if (!s) return el.hasAttribute('data-need') ? t(el.dataset.needMsg || 'num.empty') : '';
    if (!/^-?\d*\.?\d+$/.test(s)) return t('num.bad');
    const v = Number(s);
    if (el.hasAttribute('data-whole') && !Number.isInteger(v)) return t('num.whole');
    // (A smallest amount under 1, as 0.01 for an expense, read "Type 0 or more" for a 0 it refused. QA #21.)
    if (el.dataset.min != null && v < Number(el.dataset.min)) return Number(el.dataset.min) > 0 && Number(el.dataset.min) < 1 ? t('num.above0') : t('num.min', { min: POD.num(Number(el.dataset.min)) });
    if (el.dataset.max != null && v > Number(el.dataset.max)) return t('num.max', { max: POD.num(Number(el.dataset.max)) });
    return '';
  }
  /** Check a number box now (the browser shows the message when its form is sent); true when it is fine. */
  const checkNum = (el) => {
    el.setCustomValidity(numProblem(el));
    return el.checkValidity();
  };
  /** A number box's value: '' when empty, else the number as 0-9 text ("١٥٫٥" → "15.5"). */
  const numValue = (el) => numText(el);
  document.addEventListener('input', (e) => {
    if (e.target.matches && e.target.matches('input[data-num]')) checkNum(e.target);
  });
  /**
   * Forms that add something (a ready design, an expense, a coupon): one request at a time. While it is out the
   * form's button is off and another submit (a double-click, Enter pressed again) is ignored, so nothing is saved
   * twice (QA 25 Nov: a double-click added the expense twice and counted it twice in the net profit).
   */
  const sending = new WeakSet();
  async function sendOnce(form, work) {
    if (sending.has(form)) return false;
    sending.add(form);
    const buttons = [...form.querySelectorAll('button[type="submit"]')];
    buttons.forEach((b) => { b.disabled = true; });
    try {
      await work();
      return true;
    } finally {
      sending.delete(form);
      buttons.forEach((b) => { b.disabled = false; });
    }
  }
  /**
   * A string as HTML with some of its values (names a customer or the owner typed) each in its own direction:
   * "Print Co." keeps its dot and "عيد Eid" its order inside a line of the other language (QA 25 Nov).
   */
  function tIsolated(key, params, own) {
    const marks = Object.keys(own).map((k, n) => [k, `\u0001${n}\u0001`]);
    let html = esc(listed(t(key, { ...params, ...Object.fromEntries(marks) })));
    for (const [k, m] of marks) html = html.replace(m, `<bdi dir="auto">${esc(own[k])}</bdi>`);
    return html;
  }
  try { sessionStorage.removeItem('pod-admin-password'); } catch (e) { /* old versions kept the password */ }
  // c7 (#210): MDN: sessionStorage throws a SecurityError when the browser blocks site data. Every use goes through
  // these, so the dashboard still loads (the sign-in then lasts until the page is reloaded).
  const tabStore = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* site data blocked */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* site data blocked */ } },
  };
  let token = tabStore.get(KEY) || '';
  const authHeader = () => ({ Authorization: 'Bearer ' + token });
  /*
   * Who is signed in and what they may do (public/js/admin-roles.js): the session's roles and permissions.
   * An answer from before roles (no perms): the owner can do everything, a product manager ('products') has
   * the catalogue (Products and Ready designs), as before. role: 'owner', or 'staff' for everyone else.
   */
  const ROLE_KEY = 'pod-admin-role';
  let role = '';
  let who = '';
  let access = null; // AdminRoles.access(session)
  let sessionAt = 0;
  const can = (perm) => AdminRoles.can(access, perm);
  /** The only admin routes an old product manager's token may use (the owner's answer 401 and would sign them out). */
  const staffRoute = (url) => /^\/api\/admin\/(session|logout|catalog|library|photo-products)(\/|\?|$)/.test(url) && !/^\/api\/admin\/library\/settings/.test(url);
  /** Until the page knows who is signed in, and for an old product manager's sign-in, only those routes are called. */
  const mayCall = (url) => staffRoute(url) || Boolean(access && (access.system || access.owner));
  // (Everyone starts on Today: the dashboard's new layout, QA #67.)
  let tab = 'today';
  let cashPlacesList = null; // (the cash book's places, read once: see cashPlaces)
  let lastQueue = null;
  let whOut = null; // wh: the warehouse line under each piece in «الإنتاج» (AdminWarehouseOut.data(); picture wh-4)
  let lastOrders = null; // All orders: the page shown (QA #34: the server sends one page for the filters)
  let lastView = null; // …and its numbers: { total, matching, counts, choices, pay }
  const orderCache = new Map(); // id -> order, for jobs whose order is not on the page (their delivery, their box)
  /** The page of All orders for the filters as they are now. */
  let ordersFor = ''; // the filters that page was asked for
  async function fetchOrders() {
    const asked = JSON.stringify(AdminOrderFilters.query());
    const r = await adminApi('/api/admin/orders?view=' + encodeURIComponent(asked));
    lastOrders = r.orders || [];
    lastView = r.view || null;
    ordersFor = asked;
    for (const o of lastOrders) orderCache.set(o.id, o);
    // (The order open beside the list, not on this page: read again too, so its box shows what was just done.)
    if (panel.kind === 'order' && !lastOrders.some((o) => o.id === panel.id)) {
      try { for (const o of (await adminApi('/api/admin/orders?ids=' + encodeURIComponent(panel.id))).orders || []) orderCache.set(o.id, o); } catch (e) { if (e.status === 401) throw e; }
    }
    return lastOrders;
  }
  let lastFilm = null;
  const filmPicked = new Set();
  const filmSeen = new Set();
  let filmMsg = '';
  // «فيلم DTF» sent to a DTF printer (#240): the places it can go to, the card's choices, and the last film sent.
  let filmHouses = [];
  const filmSend = { houseId: '', channel: '', due: '', note: '' };
  let filmSent = null;

  /** Express orders: the order's delivery (on the item, else from the orders list), and a small pill for job cards. */
  let ordersFetchedAt = 0;
  const deliveryOf = (item) => item.delivery || (orderCache.get(item.orderId) || {}).delivery || null;
  /** A gift from Management (Gifts release 1): made like any job, priced 0, packed with the order. */
  const giftPill = (item) => (item.gift ? ` <span class="pill gift-tag" data-gift-tag title="${esc(t('gift.jobHint'))}">${esc(t('gift.tag'))}</span>` : '');
  function expressPill(item) {
    const d = deliveryOf(item);
    if (!d || d.speed !== 'express') return '';
    return ` <span class="pill dlv-express-pill" title="${esc(t('admin.custDayTitle', { date: POD.day(d.by) }))}">${esc(d.by ? listed(t('admin.expressBy', { date: day(d.by) })) : t('delivery.express'))}</span>`;
  }
  /** The customer asked at checkout for one sample first (printed and checked before the rest). */
  const wantsSample = (item) => Boolean(item && (item.sample === true || (item.approval && item.approval.sample === true)));
  /** The sample's instruction in plain sight on the job, phones too (it was only the pill's hover text: QA #35). */
  function sampleNote(item) {
    return wantsSample(item) && ['queued', 'printing'].includes(item.status) ? `<p class="job-sample-note small">${esc(t('admin.sampleHelp'))}</p>` : '';
  }
  function samplePill(item) {
    return wantsSample(item) ? ` <span class="pill sample-pill" title="${esc(t('admin.sampleHelp'))}">${esc(t('admin.samplePill'))}</span>` : '';
  }
  /** Job lists don't carry the order's delivery: read the orders once (again when a new order shows up). */
  async function ensureOrders(items) {
    if (!can('orders.view')) return false; // (Catalogue's Review: no orders list)
    // (Only the orders not known yet, by id: never every order since the shop opened. QA #34.)
    const missing = [...new Set(items.filter((i) => i && i.orderId && !orderCache.has(i.orderId)).map((i) => i.orderId))].slice(0, 200);
    if (!missing.length) return false;
    if (Date.now() - ordersFetchedAt < 30000) return false;
    ordersFetchedAt = Date.now();
    try {
      for (const o of (await adminApi('/api/admin/orders?ids=' + encodeURIComponent(missing.join(',')))).orders || []) orderCache.set(o.id, o);
      return true;
    } catch (e) {
      if (e.status === 401) throw e;
      return false;
    }
  }

  // DTF film in the approved redesign (QA #67, stage 5): one toolbar with the one main action, rows with a 44 px tick,
  // "N of M chosen" with choose all / none, and the long explanation folded under the list.
  const FILM_WIDTH_CM = 56;
  function renderFilm(items) {
    for (const id of [...filmPicked]) if (!items.some((i) => i.id === id)) filmPicked.delete(id);
    // New items start ticked; an item the admin unticked stays unticked across refreshes.
    items.forEach((it) => { if (!filmSeen.has(it.id)) { filmSeen.add(it.id); if (!it.filmBatch) filmPicked.add(it.id); } });
    $('film-lead').textContent = t('tl.film.lead', { w: POD.num(FILM_WIDTH_CM) });
    $('film-list').innerHTML = items.length
      ? `<div class="na-list">${items.map((it) => `
        <label class="na-row tl-tick film-row">
          <input type="checkbox" data-film="${it.id}" ${filmPicked.has(it.id) ? 'checked' : ''}>
          <img src="${esc(it.sides[0].previewUrl)}" alt="" ${zoomAttr(it)}>
          <div class="tl-txt">
            <div class="tl-l1"><b>${esc(tr(it.productName))}</b>${pill(it.status)}${expressPill(it)}${samplePill(it)}${giftPill(it)}${piecesPill(it)}${it.filmBatch ? `<span class="na-tag green">${esc(t('admin.onFilm', { id: it.filmBatch.id }))}</span>` : ''}</div>
            <small>${esc([it.orderNumber, t('admin.spec.itemOf', { i: it.position, n: it.of }), ...colourSizeText(it), (it.sides.length > 4 ? POD.sidesText(it.sides) : it.sides.map((sd) => `${tr(sd.name)} ${t('admin.cmSize', { w: POD.num(sd.widthIn * 2.54), h: POD.num(sd.heightIn * 2.54) })}`).join(' + '))].join(SEP()))}</small>
            ${hasQty(it) ? qtySummary(it) : ''}
          </div>
        </label>`).join('')}</div>`
      : '';
    $('film-sec').hidden = !items.length;
    $('film-empty').hidden = Boolean(items.length);
    $('film-empty').innerHTML = items.length ? '' : `<div class="na-empty"><b>${esc(t('tl.film.empty'))}</b><span>${esc(t('tl.film.emptyHelp'))}</span></div>`;
    $('film-msg').textContent = filmMsg ? `✓ ${filmMsg}` : '';
    $('film-msg').hidden = !filmMsg;
    filmCount(items.length);
    renderFilmSend(items);
    renderFilmSent();
  }
  /**
   * The card that sends the film (no printing in house, Management 3 Dec 2026, #240, picture ni-4a): the film, the DTF
   * printer (the chosen pieces' products' own «المطابع والورش» that do DTF; every place when none is set), the way to send
   * it, the day agreed, a note, and «ابعت الفيلم للمطبعة».
   */
  function renderFilmSend(items) {
    const card = $('film-send');
    card.hidden = !items.length;
    if (!items.length) { card.innerHTML = ''; return; }
    const picked = items.filter((i) => filmPicked.has(i.id));
    const products = new Set(picked.map((i) => i.productId));
    const dtf = filmHouses.filter((h) => (h.dtfFor || []).some((p) => products.has(p)));
    const list = dtf.length ? dtf : filmHouses;
    if (!list.some((h) => h.id === filmSend.houseId)) filmSend.houseId = list.length ? list[0].id : '';
    const house = list.find((h) => h.id === filmSend.houseId) || null;
    const ways = house ? ['whatsapp', 'email'].filter((w) => house[w]) : [];
    if (!ways.includes(filmSend.channel)) filmSend.channel = house && house.prefer && ways.includes(house.prefer) ? house.prefer : ways[0] || '';
    if (!filmSend.due) { const d = new Date(Date.now() + 2 * 864e5); filmSend.due = ymd(d); }
    const prints = picked.reduce((n, it) => n + (it.sides || []).length, 0);
    const others = filmHouses.filter((h) => !(h.dtfFor || []).length).map((h) => h.name);
    card.innerHTML = `<h2>${esc(t('film.sendTitle'))}</h2>
      <div class="film-what"><span><b>${esc(t('film.sendWhat', { n: POD.num(picked.length) }))}</b><br><small class="muted">${esc(t('film.sendWhatSub', { w: POD.num(FILM_WIDTH_CM), prints: POD.num(prints) }))}</small></span></div>
      <div><b>${esc(t('film.house'))}</b><p class="muted small" style="margin:2px 0 8px">${esc(t(dtf.length ? 'film.houseHelp' : 'film.houseNone'))}</p>
        ${list.length ? `<div class="film-houses" role="radiogroup">${list.map((h) => `<label class="film-house"><input type="radio" name="film-house" value="${esc(h.id)}"${h.id === filmSend.houseId ? ' checked' : ''}> <b><bdi>${esc(h.name)}</bdi></b>${(h.dtfFor || []).length ? ' <span class="na-tag green">DTF</span>' : ''}</label>`).join('')}</div>` : `<p class="notice small" style="margin:0">${esc(t('houses.none'))} <button type="button" class="tl-linkish" data-go-tab="houses">${esc(t('houses.goSetup'))}</button></p>`}
        ${dtf.length && others.length ? `<p class="muted small" style="margin:6px 0 0">${esc(t('film.notDtf', { names: others.join('، ') }))}</p>` : ''}</div>
      ${house ? `<div><b>${esc(t('film.channel'))}</b><div class="film-chan" style="margin-top:6px">${ways.map((w) => `<label><input type="radio" name="film-chan" value="${w}"${w === filmSend.channel ? ' checked' : ''}> ${esc(t(w === 'email' ? 'film.email' : 'film.whatsapp'))}</label>`).join('') || `<span class="muted small">${esc(t('houses.addWhatsApp'))}</span>`}</div></div>
      <label class="field"><span><b>${esc(t('film.due'))}</b></span><input type="date" id="film-due" value="${esc(filmSend.due)}" min="${esc(ymd(new Date()))}"></label>
      <label class="field"><span><b>${esc(t('film.note'))}</b></span><textarea id="film-note" rows="2" maxlength="500" dir="auto">${esc(filmSend.note)}</textarea></label>
      <p class="film-note">${esc(t('film.mark'))}</p>
      <button type="button" class="btn btn-primary" id="film-send-go"${picked.length && ways.length ? '' : ' disabled'}>${esc(t('film.send'))}</button>` : ''}`;
  }
  /** After a film is sent (picture ni-4b): what went where, and the pressing as the next step at a workshop. */
  function renderFilmSent() {
    const box = $('film-sent');
    box.hidden = !filmSent;
    if (!filmSent) { box.innerHTML = ''; return; }
    const f = filmSent;
    box.innerHTML = `<div class="na-card film-done" role="status"><b>✓ ${esc(t('film.sent', { id: f.film, house: f.house.name, n: POD.num(f.items.length) }))}</b>
        <small class="muted">${esc(t(f.whatsappUrl ? 'film.sentWa' : 'film.sentEmail', { date: day(f.due) }))}</small>
        <div class="row"><button type="button" class="btn btn-primary" data-go-tab="housejobs">${esc(t('film.seeHouses'))}</button>${f.whatsappUrl ? `<a class="btn" href="${esc(f.whatsappUrl)}" target="_blank" rel="noopener">${esc(t('film.openWa'))}</a>` : ''}</div></div>
      <div class="na-card film-done film-press"><b>👕 ${esc(t('film.pressTitle'))}</b><span>${esc(t('film.pressText', { house: f.house.name }))}</span>
        <div class="row"><button type="button" class="btn" data-go-tab="queue">${esc(t('film.pressGo'))}</button></div></div>`;
  }
  document.addEventListener('change', (e) => {
    if (e.target.name === 'film-house') { filmSend.houseId = e.target.value; filmSend.channel = ''; if (lastFilm) renderFilmSend(lastFilm); }
    else if (e.target.name === 'film-chan') filmSend.channel = e.target.value;
    else if (e.target.id === 'film-due') filmSend.due = e.target.value;
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'film-note') filmSend.note = e.target.value; });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('#film-send-go');
    if (!b || b.disabled) return;
    const ids = [...document.querySelectorAll('[data-film]:checked')].map((c) => c.dataset.film);
    if (!ids.length) return;
    b.disabled = true;
    b.textContent = t('film.sending');
    try {
      const r = await adminApi('/api/admin/dtf-film/send', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ itemIds: ids, houseId: filmSend.houseId, channel: filmSend.channel, due: filmSend.due, note: filmSend.note }) });
      if (r.whatsappUrl) window.open(r.whatsappUrl, '_blank', 'noopener');
      filmSent = r;
      filmSend.note = '';
      filmMsg = '';
      filmPicked.clear();
      await refresh();
      $('film-sent').scrollIntoView({ block: 'start' });
    } catch (err) {
      toast(err.message, 'error');
      b.disabled = false;
      b.textContent = t('film.send');
    }
  });
  /** "2 of 3 chosen", the choose all / none link, and the main button (off with nothing chosen). */
  function filmCount(all = document.querySelectorAll('#film-list [data-film]').length) {
    const c = AdminTools.filmCount(filmPicked.size, all);
    $('film-count').textContent = t('tl.film.count', { n: POD.num(c.picked), all: POD.num(c.all) });
    $('film-all').textContent = t(c.link === 'none' ? 'tl.film.none' : 'tl.film.all');
    $('film-all').dataset.pick = c.link;
    $('film-build').disabled = !c.picked;
  }

  /** The last answer of each list, for the refresh's "if it changed" (QA #34). Emptied on sign-out. */
  const listCache = new Map();
  async function adminApi(url, options = {}) {
    // Until we know who is signed in, and for an old product manager's sign-in, owner-only routes are never called.
    if (!mayCall(url)) {
      const err = new Error(t('pm.ownerOnly'));
      err.status = 403;
      err.ownerOnly = true;
      throw err;
    }
    let body;
    try {
      body = await POD.api(url, { ...options, ...(!options.method || options.method === 'GET' ? { etags: listCache } : {}), headers: { ...(options.headers || {}), ...authHeader() } });
    } catch (e) {
      if (e.status === 401) signOut(e.message);
      throw e;
    }
    // A staff member's change to products or money waits for an owner (HTTP 202 { pending, approval }): said once
    // ("Sent to an owner for approval"), and thrown as an error marked `pending`, so no caller takes the answer for
    // the saved thing and the form stays as typed (the change isn't live).
    return AdminRoles.settle(body);
  }
  /** A change sent for an owner's approval (see adminApi): not a failure, nothing more to say. */
  const sentForApproval = (e) => AdminRoles.isPendingError(e);

  function signOut(message) {
    listCache.clear();
    const wasIn = Boolean(token);
    if (token) fetch('/api/admin/logout', { method: 'POST', headers: authHeader() }).catch(() => {});
    token = '';
    role = '';
    who = '';
    access = null;
    sessionAt = 0;
    tabStore.del(KEY); // c7
    tabStore.del('pod-admin-tab');
    tabStore.del(ROLE_KEY); // c7
    if (window.AdminProducts) AdminProducts.reset();
    if (window.AdminUploads) AdminUploads.reset();
    if (window.AdminRights) AdminRights.reset();
    if (window.AdminFinance) AdminFinance.reset();
    if (window.AdminAccounts) AdminAccounts.reset();
    if (window.AdminBooks) AdminBooks.reset(); // acct: «الدفاتر» (#142)
    if (window.AdminWarehouse) AdminWarehouse.reset(); // wh: «المخزن» (#202)
    if (window.AdminProblems) AdminProblems.reset();
    if (window.AdminReports) AdminReports.reset(); // (#386)
    if (window.AdminHouseJobs) AdminHouseJobs.reset();
    if (window.AdminStats) AdminStats.reset();
    if (window.AdminMarketing) AdminMarketing.reset();
    if (window.AdminGifts) AdminGifts.reset();
    cashPlacesList = null;
    for (const m of [window.AdminStaff, window.AdminApprovals, window.AdminActivity, window.AdminOrderFilters]) if (m) m.reset();
    // (The next person starts on their own Today, with an empty search box and nothing open.)
    closePanel();
    todayData = null;
    todayDrawn = '';
    $('tab-today').innerHTML = '';
    $('na-q').value = '';
    $('na-results').hidden = true;
    tab = 'today';
    showTab('today');
    applyRole();
    $('weak-pw').hidden = true;
    showDash(false);
    $('logout').hidden = true;
    $('login').hidden = false;
    if (message && wasIn) toast(message, 'error'); // several requests fail at once: say it once
  }

  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('login').querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      // A username: the person's own login. None: the shared owner password (the emergency owner login).
      const username = $('username').value.trim().toLowerCase();
      const res = await POD.api('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(username ? { username, password: $('password').value } : { password: $('password').value }),
      });
      token = res.token;
      tabStore.set(KEY, token); // c7
      // (Whether email is set up: right away, not only after a reload.)
      if (typeof res.emailReady === 'boolean') emailReady = res.emailReady;
      setAccess(res, res.shown || res.name || username);
      sessionAt = 0; // (the session is read with the first refresh: paying in advance and the like, at once. QA #68)
      $('password').value = '';
      $('weak-pw').hidden = !(role === 'owner' && res.weakPassword);
      await refresh();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
  $('logout').addEventListener('click', async () => {
    // (A product's changes typed and not saved: asked in the page, as before another screen opens.)
    if (window.AdminProducts && !(await AdminProducts.mayLeave())) return;
    signOut();
  });

  /** Who is signed in, from the sign-in answer or the session: the tabs and the screens follow. */
  function setAccess(session, fallbackName) {
    access = AdminRoles.access(session, fallbackName);
    role = access.owner ? 'owner' : 'staff';
    who = access.shown;
    tabStore.set(ROLE_KEY, role); // c7
    applyRole();
  }
  const roleNames = (roles) => roles.map((r) => t('role.' + r)).join(POD.lang === 'ar' ? '، ' : ', ');
  /** Parts of the page (admin.html) that change things, and the permission each needs. */
  // (The printing-house form opens from its own button, which only people who may change houses see: renderHouses.)
  const STATIC_PERMS = [['lib-add', 'library.edit'], ['cp-form', 'coupons.edit'], ['notify-card', 'settings']];
  /**
   * The tabs this person may use (the others are hidden), who is signed in ("Mostafa · Catalogue"), the emergency
   * owner login's warning, and the parts of the screens that need a permission to change things.
   */
  function applyRole() {
    document.querySelectorAll('[data-tab]').forEach((b) => { b.hidden = !AdminRoles.tabAllowed(access, b.dataset.tab); });
    // (An old owner sign-in, the shared password before roles: no name to show, as before.)
    const named = Boolean(access && (access.system || !access.owner));
    // (The emergency login is the shared owner password, not a person.)
    const name = !access ? '' : access.emergency ? t('me.emergencyName') : access.shown || t('role.owner');
    // (The name in its own direction: "Mostafa مصطفى" stays in one piece next to the roles.)
    const whoText = !named ? '' : access.emergency ? name : t('me.who', { name: `\u2068${name}\u2069`, roles: roleNames(access.roles) });
    $('me-menu').hidden = !named;
    if (!named) $('me-menu').open = false;
    $('admin-who').textContent = whoText;
    $('me-who').textContent = whoText;
    $('me-btn').title = whoText || t('me.menu');
    // Personal logins change their own password; the shared emergency password is changed on the server.
    $('me-pw').hidden = !(access && access.system && !access.emergency);
    $('emergency-bar').hidden = !(access && access.emergency);
    // Approvals for owners, "My requests" for the others.
    const apLabel = $('ap-tab-label');
    apLabel.dataset.i18n = access && !access.owner ? 'sh.myRequests' : 'sh.approvals';
    apLabel.textContent = t(apLabel.dataset.i18n);
    if (tab === 'approvals') showTab(tab);
    renderApprovalsBadge();
    applyShell(name);
    // Forms that change things: only for those who may (the shop's shipping cost: seen by all of Accounts).
    for (const [id, perm] of STATIC_PERMS) $(id).hidden = !can(perm);
    // (Reset links are the owners': the team's help says who makes one.)
    const cuHelp = $('cu-help');
    if (cuHelp) {
      cuHelp.dataset.i18n = can('customers.contact') ? 'cu.help' : 'cu.helpTeam';
      cuHelp.textContent = t(cuHelp.dataset.i18n);
    }
    if (window.AdminLibrary) AdminLibrary.onRole();
    if (access && !access.owner) $('weak-pw').hidden = true;
    if (access && !AdminRoles.tabAllowed(access, tab)) {
      const next = AdminRoles.pickTab(access, tab);
      if (next) showTab(next);
    }
  }
  /** The Approvals tab's badge: changes waiting for an owner (owners), or the person's own waiting requests. */
  function renderApprovalsBadge() {
    const el = $('ap-count');
    const n = AdminRoles.badgeCount(access);
    el.hidden = !n;
    el.textContent = n ? POD.num(n) : '';
    el.title = n ? POD.plural('ap.count', n) : '';
  }
  // ---------- The new layout (owner's approved redesign: QA #67, stage 1) ----------
  // A side menu by groups on a computer; on a phone a bottom bar with the role's main screens and «المزيد» for the
  // rest; one search box at the top; Today first. The screens themselves are the ones the old tabs opened.
  const BAR = { owner: ['today', 'queue', 'review', 'orders'], operations: ['today', 'queue', 'review', 'orders'], finance: ['today', 'orders', 'accounts', 'cash'], catalogue: ['today', 'products', 'library'], marketing: ['today', 'marketing', 'coupons'], warehouse: ['today', 'warehouse'] }; // wh: the storekeeper's bar (only what that role opens: «الإنتاج» isn't, #282)
  // (The phone bar's shorter words for two of them.)
  const BAR_WORDS = { orders: 'sh.ordersShort', library: 'sh.libraryShort' };
  const BADGES = { review: 'rv-count', approvals: 'ap-count', rights: 'tk-count', housejobs: 'hj-count', myreports: 'rep-count', reportsall: 'rpl-count' }; // (#386: «بلاغاتي», «بلاغات الفريق»)
  /** Signed in: the dashboard with its menu; signed out (or setting a password): neither. */
  function showDash(on) {
    $('dash').hidden = !on;
    document.body.classList.toggle('na', on);
    $('na-side').hidden = !on;
    const bar = $('na-bottom');
    if (bar) bar.hidden = !on;
    if (!on) closeSheet();
  }
  const navIcon = (tb) => {
    const b = document.querySelector(`#na-nav [data-tab="${tb}"] svg`);
    return b ? b.outerHTML : '';
  };
  const navWords = (tb) => {
    const el = document.querySelector(`#na-nav [data-tab="${tb}"] [data-i18n]`);
    return el ? t(el.dataset.i18n) : tb;
  };
  const badgeOf = (tb) => {
    // («مشاكل العملاء»: its badge, every open report, is made and counted by admin-problems.js.)
    const el = tb === 'problems' ? $('prb-count') : BADGES[tb] && $(BADGES[tb]);
    return el && !el.hidden && el.textContent ? `<span class="na-badge">${esc(el.textContent)}</span>` : '';
  };
  /** The phone bar's screens for this person: their main role's, the ones they may open. */
  function barTabs() {
    if (!access) return [];
    const roles = access.roles || [];
    const main = access.owner ? 'owner' : ['operations', 'finance', 'catalogue', 'marketing', 'warehouse'].find((r) => roles.includes(r)) || 'owner'; // wh: + warehouse
    return (BAR[main] || BAR.owner).filter((tb) => AdminRoles.tabAllowed(access, tb));
  }
  /** The menu's group names only over a group with something this person may open; who is signed in; the phone bar. */
  function applyShell(name) {
    // (One menu order for every role: #293, approved design card 11. «الخامات والمخزون» sits right after «المخزن» and
    // is hidden wherever «المخزن» shows: W-19.)
    const mat = document.querySelector('#na-nav [data-tab="materials"]');
    const whLink = document.querySelector('#na-nav [data-tab="warehouse"]');
    if (mat && whLink && !whLink.hidden) mat.hidden = true;
    document.querySelectorAll('#na-nav .na-group').forEach((g) => {
      let n = g.nextElementSibling;
      let any = false;
      while (n && !n.classList.contains('na-group')) { if (!n.hidden) any = true; n = n.nextElementSibling; }
      g.hidden = !any;
    });
    const roles = (access && access.roles) || [];
    const roleWords = roles.map((r) => t('sh.role.' + r)).join(POD.lang === 'ar' ? '، ' : ', ');
    $('na-name').textContent = access ? name || roleWords : '';
    // (The emergency login's name already says it is Management's: said once.)
    $('na-role').textContent = access && name && !access.emergency ? roleWords : '';
    // (Cut with «…» when long, #116: the whole name and role on hover.)
    $('na-name').title = [$('na-name').textContent, $('na-role').textContent].filter(Boolean).join(POD.lang === 'ar' ? '، ' : ', ');
    $('na-avatar').textContent = access ? Array.from(name || roleWords || ' ')[0] : '';
    // The logo in the page's language.
    const logo = `/img/logo-${POD.lang === 'en' ? 'en' : 'ar'}-header.svg`;
    for (const img of document.querySelectorAll('.na-brand-logo, .na-top .na-logo')) if (img.getAttribute('src') !== logo) img.setAttribute('src', logo);
    drawBar();
    // (Phones: the search box's short word «دوّر», so the report icon fits beside it at 360 and 320: #386 rule 2.)
    const q = $('na-q');
    if (q) {
      q.dataset.i18nPlaceholder = matchMedia('(max-width: 999px)').matches ? 'sh.searchShort' : 'sh.search';
      q.placeholder = t(q.dataset.i18nPlaceholder);
    }
    if (tab === 'today') renderToday();
  }
  function drawBar() {
    let bar = $('na-bottom');
    if (!bar) {
      bar = document.createElement('nav');
      bar.id = 'na-bottom';
      bar.className = 'na-bottom';
      bar.hidden = $('dash').hidden;
      document.body.appendChild(bar);
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-go]');
        if (b) { closeSheet(); openTab(b.dataset.go); scrollTo(0, 0); return; }
        if (e.target.closest('[data-more]')) openSheet();
      });
      // How tall the bar is, for whatever sits just above it (a screen's save bar): a label on two lines makes it
      // taller than the usual 60 px (Finance's «الخزنة والبنوك»), and a save bar sat partly behind it.
      if (window.ResizeObserver) {
        new ResizeObserver(() => {
          const h = bar.offsetHeight;
          if (h) document.documentElement.style.setProperty('--na-bottom-h', `${h}px`);
          else document.documentElement.style.removeProperty('--na-bottom-h');
        }).observe(bar);
      }
    }
    const list = barTabs();
    bar.setAttribute('aria-label', t('sh.menu'));
    bar.style.gridTemplateColumns = `repeat(${list.length + 1}, 1fr)`;
    bar.innerHTML = list.map((tb) => `<button type="button" data-go="${tb}"${tb === tab ? ' class="on"' : ''}>${navIcon(tb)}<span>${esc(BAR_WORDS[tb] ? t(BAR_WORDS[tb]) : navWords(tb))}</span>${badgeOf(tb)}</button>`).join('')
      + `<button type="button" data-more aria-haspopup="dialog">${moreBadge(list)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><span>${esc(t('sh.more'))}</span></button>`;
  }
  /** «المزيد»'s number: my reports with news (#386, rule 4: the same number on the bar button and «بلاغاتي»). */
  function moreBadge(list) {
    if ((list || []).includes('myreports')) return '';
    const el = $('rep-count');
    return el && !el.hidden && el.textContent ? `<span class="na-badge">${esc(el.textContent)}</span>` : '';
  }
  /** «المزيد» on a phone: every other screen this person may open, by group, then the language and signing out. */
  function openSheet() {
    closeSheet();
    const onBar = new Set(barTabs());
    const parts = [];
    let group = '';
    for (const el of document.querySelectorAll('#na-nav > *')) {
      // («المخزن»'s group of one has no heading: a 16 px gap instead, so it doesn't read as part of «العملاء». #293)
      if (el.classList.contains('na-group')) { group = el.hidden ? '' : el.classList.contains('na-gap') ? '<div class="na-gap" aria-hidden="true"></div>' : `<div class="na-group">${esc(el.textContent)}</div>`; continue; }
      if (el.hidden || onBar.has(el.dataset.tab) || el.dataset.tab === 'myreports' || el.classList.contains('na-rep-gap')) continue;
      if (group) { parts.push(group); group = ''; }
      parts.push(`<button type="button" class="na-link${el.dataset.tab === tab ? ' on' : ''}" data-go="${el.dataset.tab}">${navIcon(el.dataset.tab)}<span>${esc(navWords(el.dataset.tab))}</span>${badgeOf(el.dataset.tab)}</button>`);
    }
    const who = $('na-name').textContent;
    const roleLine = $('na-role').textContent;
    parts.push(`<div class="na-group">${esc(roleLine ? `${who}${POD.lang === 'ar' ? '، ' : ', '}${roleLine}` : who)}</div>`);
    // («بلّغ الفريق التقني» and «بلاغاتي» right after the name line: #386, rule 5.)
    if (access && access.system) {
      const repIcon = navIcon('myreports');
      parts.push(`<button type="button" class="na-link" data-sheet="report">${repIcon}<span>${esc(t('sh.report'))}</span></button>`);
      parts.push(`<button type="button" class="na-link${tab === 'myreports' ? ' on' : ''}" data-go="myreports">${repIcon}<span>${esc(t('sh.myReports'))}</span>${badgeOf('myreports')}</button>`);
    }
    if (!$('me-pw').hidden) parts.push(`<button type="button" class="na-link" data-sheet="pw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg><span>${esc(t('me.changePw'))}</span></button>`);
    parts.push(`<button type="button" class="na-link" data-sheet="lang"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg><span>${esc(t('lang.other'))}</span></button>`);
    parts.push(`<button type="button" class="na-link" data-sheet="out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h12"/></svg><span>${esc(t('sh.signOut'))}</span></button>`);
    const scrim = document.createElement('div');
    scrim.className = 'na-scrim na-sheet-scrim';
    const sheet = document.createElement('div');
    sheet.className = 'na-sheet';
    sheet.id = 'na-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', t('sh.more'));
    sheet.innerHTML = `<div class="grab"></div><button type="button" class="btn btn-sm na-sheet-x" data-sheet="close" aria-label="${esc(t('sh.close'))}" style="position:absolute;inset-inline-end:12px;top:10px;min-width:44px;min-height:44px">✕</button>${parts.join('')}`;
    document.body.append(scrim, sheet);
    scrim.addEventListener('click', closeSheet);
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) { closeSheet(); openTab(b.dataset.go); scrollTo(0, 0); return; }
      const a = e.target.closest('[data-sheet]');
      if (!a) return;
      closeSheet();
      if (a.dataset.sheet === 'pw') passwordDialog();
      else if (a.dataset.sheet === 'report' && window.AdminReports) AdminReports.open();
      else if (a.dataset.sheet === 'lang') document.querySelector('.na-top [data-lang-toggle]').click();
      else if (a.dataset.sheet === 'out') $('logout').click();
    });
    const first = sheet.querySelector('.na-link');
    if (first) first.focus();
    // (#256 fix 5, as #141: the phone's Back closes the sheet, never leaves the dashboard.)
    sheetBack = window.POD && POD.backStep ? POD.backStep(() => closeSheet(true)) : null;
  }
  let sheetBack = null;
  function closeSheet(fromBack) {
    document.querySelectorAll('#na-sheet, .na-sheet-scrim').forEach((e) => e.remove());
    const back = sheetBack;
    sheetBack = null;
    if (back && fromBack !== true) back();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('na-sheet')) { closeSheet(); const m = document.querySelector('#na-bottom [data-more]'); if (m) m.focus(); } });
  matchMedia('(max-width: 999px)').addEventListener('change', () => { const q = $('na-q'); if (q && access) { q.dataset.i18nPlaceholder = matchMedia('(max-width: 999px)').matches ? 'sh.searchShort' : 'sh.search'; q.placeholder = t(q.dataset.i18nPlaceholder); } });
  // The phone bar's numbers follow the menu's (Review, Approvals, Rights requests are counted by their own screens).
  {
    const watch = new MutationObserver(() => { if ($('na-bottom')) drawBar(); });
    for (const id of Object.values(BADGES)) watch.observe($(id), { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
  }

  // ---------- Today ----------
  let todayData = null;
  let todayDrawn = '';
  async function loadToday() {
    todayData = await adminApi('/api/admin/today');
    renderToday();
  }
  function renderToday() {
    if (!todayData || !window.AdminToday) return;
    // (The refreshes draw it again only when something changed: a focused card keeps its focus.)
    const key = `${POD.lang} ${(access && access.roles || []).join()} ${JSON.stringify(todayData)}`;
    if (key === todayDrawn && $('tab-today').firstChild) return;
    todayDrawn = key;
    AdminToday.render($('tab-today'), todayData, { roles: (access && access.roles) || [], can: (tb) => AdminRoles.tabAllowed(access, tb), name: access && !access.emergency ? access.shown : '' });
  }
  /**
   * Go somewhere from Today or the search box: { tab, chip, pay, at, order, q, product }. The Orders screen opens with
   * its filters set (a chip, not paid yet, or one order's number); the others with their own search filled in.
   */
  async function goTo(g) {
    if (!g || !g.tab || !AdminRoles.tabAllowed(access, g.tab)) return;
    if (g.tab === 'orders' && window.AdminOrderFilters) {
      if (g.order || g.q) AdminOrderFilters.find(g.order || g.q);
      else if (g.chip || g.pay) AdminOrderFilters.preset({ chip: g.chip, pay: g.pay });
    }
    if (g.tab === 'customers' && g.q != null) $('cu-q').value = g.q;
    // («عند المطابع والورش» from a card: on that card's chip, never the one last pressed there. #282 F19.)
    if (g.tab === 'housejobs' && window.AdminHouseJobs && AdminHouseJobs.chip) AdminHouseJobs.chip(g.chip || 'all');
    // («الإنتاج» from a card with a filter (#283): pressed before the list is drawn.)
    if (g.tab === 'queue' && g.qf && Q_PARTS[g.qf] !== undefined) qFilter = g.qf;
    scrollTo(0, 0);
    if (!(await openTab(g.tab))) return;
    // (An order: All orders filtered to it, and the order itself open beside the list: QA #67.)
    if (g.tab === 'orders' && g.orderId) openOrderPanel(g.orderId);
    if (g.tab === 'warehouse' && g.wh && window.AdminWarehouse) await AdminWarehouse.open(g.wh, g.bill ? { focusBill: g.bill, focusParty: g.party || null, mode: 'receipt' } : g.whOpts || null); // wh: a view of «المخزن» (W-76: a bill's match)
    const at = g.at;
    const focus = (el) => { if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } };
    if (g.tab === 'products' && g.q != null) {
      const box = $('pm-q');
      if (box) { box.value = g.q; box.dispatchEvent(new Event('input', { bubbles: true })); }
      // The product picked, brought into view: on a phone the intro and the filters filled the first screen (QA #71).
      if (g.productId) {
        const sel = `#pm-rows .pm-row[data-id="${CSS.escape(g.productId)}"]`;
        for (let i = 0; i < 40 && !document.querySelector(sel); i += 1) await new Promise((r) => setTimeout(r, 50));
        const row = document.querySelector(sel);
        if (row) row.scrollIntoView({ block: 'center' });
      }
    }
    if (g.tab === 'queue' && g.qf) {
      // (The pressed filter in view, the filter line slid sideways to it on a phone, and the page at the filters, so
      // the first item is on the first screen: #283.)
      if (lastQueue) renderQueue(lastQueue);
      const on = document.querySelector(`#stats [data-q-filter="${CSS.escape(g.qf)}"]`);
      if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
      const top = $('stats');
      if (top) top.scrollIntoView({ block: 'start' });
    }
    if (at === 'gather') { const h = document.querySelector('#tab-queue .gather-head'); if (h) h.scrollIntoView({ block: 'start' }); }
    else if (at === 'search') focus($('of-q'));
    else if (at === 'new' && g.tab === 'coupons' && can('coupons.edit')) { $('cp-new').click(); focus($('cp-code')); }
    else if (at === 'new' && g.tab === 'products') { const b = document.querySelector('[data-pm-act="new"]'); if (b) b.click(); }
    else if ((at === 'prices' || at === 'expense') && window.AdminAccounts) await AdminAccounts.open(at === 'prices' ? 'prices' : 'expenses', { form: at === 'expense' });
    else if ((at === 'new' || at === 'zip' || at === 'paused') && g.tab === 'library') AdminLibrary.open(at);
    // (Today's «ضيف حد للفريق»: the Team screen with its add form open; the form waits behind its button now.)
    else if (at === 'add' && g.tab === 'staff' && window.AdminStaff) AdminStaff.openAdd();
  }
  $('tab-today').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    let whOpts = null;
    try { whOpts = b.dataset.goWhOpts ? JSON.parse(b.dataset.goWhOpts) : null; } catch (err) { whOpts = null; }
    goTo({ tab: b.dataset.go, chip: b.dataset.goChip, pay: b.dataset.goPay, at: b.dataset.goAt, order: b.dataset.goOrder, orderId: b.dataset.goId, qf: b.dataset.goQf, wh: b.dataset.goWh, whOpts });
  });
  // ---------- The one search box ----------
  if (window.AdminSearch) {
    AdminSearch.mount({
      input: $('na-q'),
      box: $('na-results'),
      api: (url) => adminApi(url),
      go: (pick) => {
        if (pick.kind === 'order') goTo({ tab: 'orders', order: pick.number, orderId: pick.id });
        else if (pick.kind === 'orders') goTo({ tab: 'orders', q: pick.q });
        else if (pick.kind === 'customer') goTo({ tab: 'customers', q: pick.q });
        else if (pick.kind === 'product') goTo({ tab: 'products', q: pick.q, productId: pick.id });
      },
    });
  }

  /** Who is signed in (the roles are kept on the server with the token); read again now and then (badge, roles). */
  async function loadSession() {
    const r = await adminApi('/api/admin/session');
    // The person's own name, as after signing in ("Mostafa مصطفى", not the username "mostafa").
    if (typeof r.emailReady === 'boolean') emailReady = r.emailReady;
    setAccess(r, r.shown || r.name);
    sessionAt = Date.now();
    // The ways to pay (paid in advance only): whether the transfer details are saved.
    if (r.payment) POD.payment.set(r.payment);
    $('weak-pw').hidden = !(role === 'owner' && r.weakPassword);
  }

  /** Open a screen (side menu, phone bar, the More sheet, Today's cards, the search box): true once it is drawn. */
  async function openTab(next) {
    // A product's changes typed and not saved: asked in the page before leaving (redesign stage 4, #67).
    if (tab === 'products' && next !== 'products' && window.AdminProducts && !(await AdminProducts.mayLeave())) {
      document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x.dataset.tab === tab));
      return false;
    }
    // Prices typed in Accounts and not saved: asked in the page before leaving (admin review A2).
    if (tab === 'accounts' && next !== 'accounts' && window.AdminAccounts && !(await AdminAccounts.mayLeave())) {
      document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x.dataset.tab === tab));
      return false;
    }
    showTab(next);
    if (tab !== next) return false;
    try {
      await refresh();
    } catch (e) {
      if (e && !e.ownerOnly && e.status !== 401) toast(e.message, 'error');
      return false;
    }
    return true;
  }
  document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { openTab(b.dataset.tab); }));
  // «لوحة التحكم» beside the logo: the dashboard's home, Today (the logo itself opens the website). A new tab or window
  // (Ctrl / middle click) opens /admin as a link does.
  const home = $('na-home');
  if (home) home.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    openTab(AdminRoles.pickTab(access, 'today'));
  });
  function showTab(next) {
    // (Another screen: a job's card or an order open beside this one closes.)
    if (panel.kind && next !== tab) closePanel();
    tab = next;
    // (Kept for this browser tab: a reload opens the same tab, when this person may open it.)
    try { sessionStorage.setItem('pod-admin-tab', tab); } catch (e) { /* private mode */ }
    document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x.dataset.tab === tab));
    document.querySelectorAll('#na-bottom [data-go]').forEach((x) => x.classList.toggle('on', x.dataset.go === tab));
    $('dash').dataset.screen = tab; // (not data-tab: the menu's buttons are the [data-tab] ones)
    $('tab-today').hidden = tab !== 'today';
    $('tab-products').hidden = tab !== 'products';
    // (The heading says which tab is open: its button's own words, except the queue and products.)
    const tabBtn = document.querySelector(`[data-tab="${tab}"]`);
    const tabKey = tabBtn && (tabBtn.dataset.i18n || (tabBtn.querySelector('[data-i18n]') || {}).dataset?.i18n);
    $('dash-title').dataset.i18n = tab === 'products' ? 'pm.pageTitle' : !tabKey ? 'sh.today' : tabKey;
    $('dash-title').textContent = t($('dash-title').dataset.i18n);
    $('tab-queue').hidden = tab !== 'queue';
    $('tab-orders').hidden = tab !== 'orders';
    $('tab-review').hidden = tab !== 'review';
    $('tab-film').hidden = tab !== 'film';
    $('tab-library').hidden = tab !== 'library';
    $('tab-houses').hidden = tab !== 'houses';
    $('tab-accounts').hidden = tab !== 'accounts';
    $('tab-coupons').hidden = tab !== 'coupons';
    $('tab-parties').hidden = tab !== 'parties';
    $('tab-cash').hidden = tab !== 'cash';
    $('tab-materials').hidden = tab !== 'materials';
    if ($('tab-warehouse')) $('tab-warehouse').hidden = tab !== 'warehouse'; // wh:
    $('tab-problems').hidden = tab !== 'problems';
    if ($('tab-myreports')) $('tab-myreports').hidden = tab !== 'myreports'; // (#386)
    if ($('tab-reportsall')) $('tab-reportsall').hidden = tab !== 'reportsall';
    $('tab-housejobs').hidden = tab !== 'housejobs';
    $('tab-stats').hidden = tab !== 'stats';
    if ($('tab-marketing')) $('tab-marketing').hidden = tab !== 'marketing';
    $('tab-customers').hidden = tab !== 'customers';
    $('tab-preview').hidden = tab !== 'preview';
    $('tab-rights').hidden = tab !== 'rights';
    $('tab-staff').hidden = tab !== 'staff';
    $('tab-approvals').hidden = tab !== 'approvals';
    $('tab-activity').hidden = tab !== 'activity';
    $('tab-backup').hidden = tab !== 'backup';
    // /admin#rights (the link in the owner's alert for a rights request) opens Rights requests; the address
    // follows that tab, so a reload stays on it and leaving it doesn't come back to it.
    if (tab === 'rights' && location.hash !== '#rights') history.replaceState(null, '', '#rights');
    else if (tab !== 'rights' && location.hash === '#rights') history.replaceState(null, '', location.pathname + location.search);
  }

  /**
   * «سجّل الشحن»: the order opens beside the list, wherever it is, with the cursor in "Courier" (owner's choice A, QA #67;
   * it used to jump to All orders).
   */
  function openShipping(orderId, from) {
    openOrderPanel(orderId, from, 'courier');
  }
  // Items the shop or the customer still has to approve: never printable.
  const IN_REVIEW = new Set(['review', 'awaiting_approval', 'changes_requested']);
  const pill = (status) => `<span class="pill ${status}">${esc(t('admin.status.' + status))}</span>`;
  // Production sizes in Western digits with a dot, like the inches, DPI and pixels next to them
  // (Arabic digits and the Arabic decimal mark are easy to misread on the print floor).
  const cm = (inches) => String(Math.round(inches * 2.54 * 10) / 10);

  // ---------- One artwork in several colours / sizes (item.quantities) ----------
  if (!document.querySelector('link[href="/css/quantities.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/css/quantities.css';
    document.head.appendChild(link);
  }
  const qtyLines = (item) => (Array.isArray(item.quantities) ? item.quantities.filter((l) => l && Number(l.qty) > 0) : []);
  const piecesOf = (item) => Math.max(1, Number(item.copies) || qtyLines(item).reduce((n, l) => n + Number(l.qty), 0) || 1);
  const piecesText = (n) => t('adminQty.n.' + (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'), { n: POD.num(n) });
  /** "1,200 copies" for packs (200 cards + 1000 cards), else "2 pieces" (QA 25 Nov). */
  // (An item ordered as one pack size, «٣٢ صفحة × ١٠٠ نسخة», has no quantity lines: its size is the pack. QA #147.)
  const packLines = (item) => (qtyLines(item).length ? qtyLines(item) : item.size && item.size.pack ? [{ qty: Math.max(1, Number(item.copies) || 1), size: item.size }] : []);
  const countText = (item) => {
    const copies = POD.packCopies ? POD.packCopies(packLines(item)) : null;
    return copies != null ? POD.plural(POD.packWord ? POD.packWord(packLines(item)) : 'qty.copies', copies) : piecesText(piecesOf(item));
  };
  /** True when the shop prints more than one piece of this item in colours/sizes listed in quantities. */
  const hasQty = (item) => qtyLines(item).length > 1 || (qtyLines(item).length === 1 && piecesOf(item) > 1);
  /** The lines grouped by colour, in the order they come: [{ color, lines, qty }]. */
  function qtyGroups(item) {
    const groups = new Map();
    for (const l of qtyLines(item)) {
      const c = l.color || {};
      const key = c.id || tr(c.name) || '';
      if (!groups.has(key)) groups.set(key, { color: c, lines: [], qty: 0 });
      const g = groups.get(key);
      g.lines.push(l);
      g.qty += Number(l.qty);
    }
    return [...groups.values()];
  }
  const swatch = (c) => (c && c.hex ? `<span class="qty-dot" style="background:${esc(c.hex)}"></span>` : '');
  const sizeName = (l) => (l.size && tr(l.size.label)) || '';
  /** #150: a quantity line's own product code, when the item's lines have different codes (else none: one code for all). */
  const lineSku = (item, l) => { const k = item && item.skuLines && Array.isArray(item.quantities) ? item.quantities.indexOf(l) : -1; return k >= 0 && item.skuLines[k] ? item.skuLines[k].sku || '' : ''; };
  const skuUnder = (code) => (code ? `<bdi class="qty-sku" dir="ltr" data-line-sku>${esc(code)}</bdi>` : '');
  /** Production table: colour swatch + name, then size × pieces, then pieces per colour and the total. */
  function qtyTable(item) {
    const groups = qtyGroups(item);
    return `
      <div class="qty-prod">
        <table>
          <thead><tr><th>${esc(t('adminQty.colour'))}</th><th>${esc(t(item.skuLines ? 'adminQty.sizesCode' : 'adminQty.sizes'))}</th><th class="qty-n">${esc(t('adminQty.count'))}</th></tr></thead>
          <tbody>${groups.map((g) => `
            <tr>
              <td class="qty-color">${swatch(g.color)}${esc(tr(g.color.name) || '—')}</td>
              <td><div class="qty-sizes">${g.lines.map((l) => (lineSku(item, l)
                ? `<span class="qty-size has-sku"><span class="qty-size-top">${sizeName(l) ? `<span>${esc(sizeName(l))}</span>` : ''}<b>×${esc(POD.num(Number(l.qty)))}</b></span>${skuUnder(lineSku(item, l))}</span>`
                : `<span class="qty-size">${sizeName(l) ? `<span>${esc(sizeName(l))}</span>` : ''}<b>×${esc(POD.num(Number(l.qty)))}</b></span>`)).join('')}</div></td>
              <td class="qty-n">${esc(POD.num(g.qty))}</td>
            </tr>`).join('')}
          </tbody>
          <tfoot><tr><td colspan="2">${esc(t('adminQty.total'))}</td><td class="qty-n">${esc(POD.num(piecesOf(item)))}</td></tr></tfoot>
        </table>
      </div>
      ${item.merge || item.kind === 'photoset' ? '' : `<div class="qty-names-note">${esc(t('adminQty.sameArt'))}</div>`}`;
  }
  /** Short form for lists: ● Black: S×2 M×5 L×3 · ● White: M×2. */
  function qtySummary(item) {
    return `<div class="qty-sum">${qtyGroups(item).map((g) => `<span class="qty-grp">${swatch(g.color)}<b>${esc(tr(g.color.name))}${tr(g.color.name) ? ':' : ''}</b>${g.lines.map((l) => (lineSku(item, l) ? `<span class="qty-chip has-sku"><span>${esc(sizeName(l))}×<b>${esc(POD.num(Number(l.qty)))}</b></span>${skuUnder(lineSku(item, l))}</span>` : `<span class="qty-chip">${esc(sizeName(l))}×<b>${esc(POD.num(Number(l.qty)))}</b></span>`)).join('')}</span>`).join('')}</div>`;
  }
  // Plain items (glasses from stock) keep their count in copies: shown big, so the packer sends them all (QA 28 Nov).
  const plainCount = (item) => Math.max(1, Number(item.copies) || 1);
  /** QA #326: what goes in the box for one item on the packing card and list: its size lines with their counts, or ×n. */
  /** #326 (UI/UX review 5 Dec): one quantities line (2 copies from the cart): its colour and size as words, the count in its own chip. */
  const oneLineCount = (item) => {
    const l = qtyLines(item)[0];
    const words = [tr((l.color || {}).name), sizeName(l)].filter(Boolean).join(SEP());
    return ` <span class="pack-count" data-pack-count><span class="qty-sum">${words ? `<span class="qty-grp">${swatch(l.color)}<span class="muted small">${esc(words)}</span></span>` : ''}<span class="qty-chip" data-pack-copies>×<b>${esc(POD.num(piecesOf(item)))}</b></span></span></span>`;
  };
  const packCount = (item) => (hasQty(item) && qtyLines(item).length === 1 && !lineSku(item, qtyLines(item)[0]) ? oneLineCount(item) : hasQty(item) ? ` <span class="pack-count" data-pack-count>${qtySummary(item)}</span>` : piecesOf(item) > 1 && item.kind !== 'blank' ? ` <span class="pack-count" data-pack-count><span class="qty-sum"><span class="qty-chip">×<b>${esc(POD.num(piecesOf(item)))}</b></span></span></span>` : ''); // (QA #326 follow-up: copies in a chip of their own line, never «٢٠٢٧×٢»)
  const piecesPill = (item) => (hasQty(item) ? ` <span class="qty-pieces">${esc(countText(item))}</span>` : item.kind === 'blank' ? ` <span class="qty-pieces">${esc(piecesText(plainCount(item)))}</span>` : '');
  /** "Black · M" for one piece, or nothing when the summary below lists the colours and sizes. */
  const colourSizeText = (item) => (hasQty(item) ? [] : [tr(item.color.name), tr(item.size.label), ...(item.kind === 'blank' ? [piecesText(plainCount(item))] : [])]);
  const anyDark = (item) => (qtyLines(item).length ? qtyLines(item).some((l) => l.color && isDark(l.color.hex)) : Boolean(item.color && isDark(item.color.hex)));

  /** One line the customer typed (Arabic, English or both): its own direction, so it is never scrambled. */
  const line = (v) => `<bdi dir="auto">${esc(v)}</bdi>`;
  /** The same for plain text (a <select>'s options can't hold a <bdi>): "Print Co." between isolating marks. */
  const isolate = (v) => `\u2068${v}\u2069`;
  function address(c) {
    if (c.governorate || c.address) {
      // City and governorate with the page's comma: "Dokki, Giza" / «الدقي، الجيزة» (not "Dokki، Giza" in English).
      // (Only the city typed by the customer is isolated: «Maadi، القاهرة» reads city then governorate in Arabic too,
      // as on the invoice. QA 26 Nov.)
      const place = [c.city ? line(c.city) : '', c.governorateName ? esc(tr(c.governorateName)) : ''].filter(Boolean).join(POD.lang === 'ar' ? '، ' : ', ');
      return [...[c.name, c.address].filter(Boolean).map(line), place, ...(c.notes ? [line(`(${c.notes})`)] : [])].filter(Boolean).join('<br>');
    }
    // Orders placed before the Egypt checkout.
    return [c.name, c.address1, c.address2, [c.city, c.region, c.postalCode].filter(Boolean).join(' '), c.country].filter(Boolean).map(line).join('<br>');
  }

  function redrawLine(item) {
    const r = item.redraw;
    if (!r) return esc(t('admin.redraw.off'));
    if (r.status === 'off' && r.reason === 'aiOff') return esc(t('admin.redraw.offAi'));
    const line = esc(t('admin.redraw.' + r.status, { done: POD.num(r.done || 0), total: POD.num(r.total || 0) }));
    // Which pages stayed as the preview (their number in the book's file, the cover being 1), not only how many.
    const failed = (r.failed || []).map((i) => POD.num(i + 1));
    const kept = failed.length ? `${SEP()}${esc(POD.plural('admin.redraw.kept', failed.length))} <span class="muted" data-redraw-pages>(${esc(t('admin.redraw.keptPages', { list: failed.join(POD.lang === 'ar' ? '، ' : ', ') }))})</span>` : '';
    // Drawn again only before printing starts (the pages swapped under the printer and the job stuck). The pages that
    // failed: the work team may try them again. The whole book again (12 to 14 paid images, and the customer approves
    // it again): Management only, asked first. It was one tap for anyone (QA #100).
    const open = ['done', 'failed'].includes(r.status) && !['printing', 'printed', 'shipped'].includes(item.status);
    const retry = open && failed.length ? ` <button class="btn btn-sm" data-redraw="${esc(item.id)}" data-only="failed" data-n="${failed.length}">${esc(t('admin.redraw.retry'))}</button>` : '';
    const again = open && role === 'owner' ? ` <button class="btn btn-sm" data-redraw="${esc(item.id)}" data-n="${Number(r.total) || 0}">${esc(t('admin.redraw.again'))}</button>` : '';
    return line + kept + retry + again;
  }
  function placementText(o) {
    const parts = [];
    if (o.y) parts.push(t(o.y > 0 ? 'area.lower' : 'area.higher', { n: POD.num(Math.abs(o.y)) }));
    if (o.x) parts.push(t(o.x > 0 ? 'area.right' : 'area.left', { n: POD.num(Math.abs(o.x)) }));
    return parts.join(POD.lang === 'ar' ? ' و' : ', ');
  }
  /**
   * How the item is made (as src/dispatch.js processesOf): embroidery with a printed side (the back, or the
   * front next to the stitches) is ['embroidery', 'dtg'], so the print isn't missed; otherwise its one process.
   * (Each side of an embroidery design records its own process; older ones were embroidery only.)
   */
  function processesOf(item, sides = item.sides) {
    if (item.method !== 'embroidery') return item.process ? [item.process] : [];
    return ['embroidery', ...new Set((sides || []).map((s) => s && s.process).filter((p) => p && p !== 'embroidery'))];
  }
  /** "Embroidery + DTG print" / «تطريز + طباعة DTG». */
  const methodBoth = (procs) => t('admin.methodBoth', { print: procs.filter((p) => p !== 'embroidery').map((p) => (hasStr('method.' + p) ? t('method.' + p) : p.toUpperCase())).join(' + ') });
  /**
   * A thread colour's name in the page's language: «دهبي» / "Gold" (QA 25 Nov: "Red / Gold / Lime" in Arabic).
   * The names are the shades of src/embroidery.js THREADS (js/i18n-admin-threads.js); an item keeps the English one.
   */
  const threadName = (c) => (c && hasStr('thread.' + c.name) ? t('thread.' + c.name) : String((c && c.name) || ''));
  /** An embroidery's stitch facts: stitches, threads, size and what to check (the queue's details and Review). */
  function embFacts(item) {
    if (!item.emb) return '';
    return `
          <div><strong>${esc(listed(t('admin.embSummary', { n: POD.num(item.emb.stitches), c: POD.plural('emb.threads', item.emb.colors.length), w: item.emb.widthMm, h: item.emb.heightMm })))}</strong></div>
          <ol class="emb-threads">${item.emb.colors.map((c) => `<li><span class="dot" style="display:inline-block;vertical-align:middle;background:${esc(c.hex)}"></span> ${esc(threadName(c))} <span class="muted">(<bdi dir="ltr">${esc(c.hex)}</bdi>${SEP()}${esc(POD.num(c.stitches))})</span></li>`).join('')}</ol>
          ${(item.emb.warnings || []).filter((w) => w !== 'empty').map((w) => `<div class="small" style="color:var(--warn)">⚠ ${esc(t('admin.embWarn.' + w))}</div>`).join('')}`;
  }
  /**
   * Review: an embroidery job's stitches before the decision (they were offered only in the queue, after approval:
   * the "may lose detail" warning came when the customer could no longer be asked. QA #12): the facts above, the
   * stitch preview and the DST of the embroidered side.
   */
  function rvEmbroidery(item) {
    if (!item.emb) return '';
    const side = (item.sides || []).find((sd) => sd.process === 'embroidery' && sd.printUrl) || (item.sides || []).find((sd) => sd.printUrl);
    const btn = (f, primary) => (side ? `<button class="btn btn-sm${primary ? ' btn-primary' : ''}" type="button" data-download="${esc(side.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}</button>` : '');
    return `<section class="rv-emb" data-rv-emb><h4>${esc(t('admin.emb'))}</h4>${embFacts(item)}<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${btn('stitches', true)}${btn('dst')}</div></section>`;
  }
  /**
   * What to make. brief: the job card's own (QA #67): its header already names the order and the product, the customer
   * and address are folded under it (customerFacts), and the payment line is left out (owner's choice, 29 Nov).
   */
  function spec(item, brief = false) {
    const c = item.customer;
    return `
      <dl class="spec">
        ${brief ? '' : `<dt>${esc(t('admin.spec.order'))}</dt><dd>${esc(item.orderNumber)}${SEP()}${esc(t('admin.spec.itemOf', { i: item.position, n: item.of }))}</dd>
        <dt>${esc(t('admin.spec.product'))}</dt><dd>${esc(tr(item.productName))}</dd>`}
        ${hasQty(item) ? `<dt>${esc(t('adminQty.title'))}</dt><dd class="qty-dd">${qtyTable(item)}</dd>` : `<dt>${esc(t('admin.spec.colourSize'))}</dt><dd>${esc(tr(item.color.name))} <span class="dot" style="display:inline-block;vertical-align:middle;background:${esc(item.color.hex)}"></span>${SEP()}${esc(tr(item.size.label))}</dd>`}
        ${item.kind === 'blank' ? `<dt>${esc(t('admin.plainQty'))}</dt><dd><strong class="qty-pieces">${esc(piecesText(plainCount(item)))}</strong></dd>` : item.kind === 'photoset' ? `<dt>${esc(t('fmt.photos-zip'))}</dt><dd>${esc(listed(t('admin.photoFiles', { n: counted('admin.photos', (item.photos || []).length), prints: counted('admin.prints', (item.photos || []).reduce((n, p) => n + p.copies, 0)) })))}${SEP()}${esc(t('admin.photoSpec'))}${item.sides[0] && item.sides[0].dpi && item.sides[0].dpi < 150 ? `<div class="small" style="color:var(--warn);margin-top:4px">⚠ ${esc(t('admin.photoLowRes'))}</div>` : ''}</dd>` : printGroups(item).map(({ label, s }) => `<dt>${esc(label)}</dt><dd>${item.printedSheets ? `<strong>${esc(tr(item.printedSheets))}</strong><div class="muted small">${esc(t('admin.artArea'))}: ` : ''}<bdi dir="ltr">${cm(s.widthIn)} × ${cm(s.heightIn)} cm (${s.widthIn} × ${s.heightIn} in)</bdi>${item.printedSheets ? '</div>' : ''}${s.bleedIn ? ` <bdi>${esc(t('admin.bleed', { mm: String(Math.round(s.bleedIn * 25.4)) /* in 0-9 like the sizes and pixels beside it (QA 25 Nov: ٣ next to 20.3 and 300) */ }))}</bdi>` : ''}${SEP()}<bdi dir="ltr">${s.widthPx} × ${s.heightPx} px · ${s.dpi} DPI${s.process === 'finish' ? '' /* ed: #340: a finish mask is black K100 for the printer, not a colour picture: no sRGB */ : ' · sRGB'}</bdi>${s.offsetCm ? `<div class="placement-note">📍 ${esc(t('admin.placement', { v: placementText(s.offsetCm) }))}</div>` : ''}</dd>`).join('')}
        ${item.emb ? `<dt>${esc(t('admin.emb'))}</dt><dd>${embFacts(item)}</dd>` : ''}
        ${item.merge ? `<dt>${esc(t('admin.mergeCopies'))}</dt><dd><strong>${esc(t('admin.mergeSpec', { n: POD.num(item.merge.count), cols: item.merge.columns.join(', ') }))}</strong></dd>` : ''}
        ${item.pattern ? `<dt>${esc(t('admin.pattern'))}</dt><dd><strong>${esc(t('admin.patternSpec', { tile: item.pattern.tileCm, repeat: t('pat.' + item.pattern.repeat), w: item.pattern.fabricCm[0], h: item.pattern.fabricCm[1] }))}</strong></dd>` : ''}
        ${item.process ? `<dt>${esc(t('admin.method'))}</dt><dd>
          ${(item.methods || []).length > 1 ? `<div class="btn-group" style="max-width:180px;margin-bottom:6px">${item.methods.map((m) => `<button class="btn btn-sm ${m === item.process ? 'active' : ''}" data-item="${item.id}" data-method="${m}">${esc(t('method.' + m))}</button>`).join('')}</div>` : ''}
          ${processesOf(item).length > 1
    ? `<div class="method-both"><strong>${esc(methodBoth(processesOf(item)))}</strong></div>${processesOf(item).map((p) => `<div class="method-step">${esc(t('process.' + p))}</div>`).join('')}`
    : (item.sides || []).some((sd) => sd.fan)
      // (A tapered cup: the fan instruction instead of the flat one, not under it. QA 28 Nov.)
      ? `<strong style="color:var(--warn)">${esc(`${hasStr('method.' + item.process) ? t('method.' + item.process) : String(item.process).toUpperCase()}. ${t('process.fan')}`)}</strong>`
      : esc(t(item.kind === 'photoset' ? 'process.photo' : item.kind === 'book' ? 'process.book' : item.paged ? 'process.booklet' : 'process.' + item.process))}
          ${processesOf(item).includes('dtg') && anyDark(item) ? `<div class="small" style="color:var(--warn);margin-top:4px">${esc(t('admin.darkHint'))}</div>` : ''}
          ${item.filmBatch ? `<div><span class="pill printed">${esc(t('admin.onFilm', { id: item.filmBatch.id }))}</span></div>` : ''}
        </dd>` : ''}
        ${item.kind === 'book' ? `<dt>${esc(t('admin.bookFiles'))}</dt><dd>${redrawLine(item)}</dd>` : ''}
        ${item.kind === 'gangsheet' && item.sides[0] ? `<dt>${esc(t('admin.spec.print', { side: tr(item.sides[0].name) }))}</dt><dd>${esc(listed(t('admin.sheetInfo', { w: POD.num(item.sides[0].widthIn * 2.54), l: POD.num(Math.round(item.sides[0].heightIn * 2.54)), n: POD.num(item.pieces || 0), dpi: item.sides[0].dpi || '?' })))}</dd>` : ''}
        ${brief ? '' : `${customerFacts(c)}${payLines(item)}`}
      </dl>`;
  }
  /**
   * The print lines of the specs: one per side; a booklet's or a calendar's pages with the same size, pixels and
   * placement are one line («طباعة كل الصفحات (٣٢)»), not 32 lines alike (Management, 1 Dec 2026).
   */
  function printGroups(item) {
    const one = (s) => ({ label: t('admin.spec.print', { side: tr(s.name) }), s });
    const sides = item.sides || [];
    if (sides.length <= 4) return sides.map(one);
    const key = (s) => [s.widthIn, s.heightIn, s.bleedIn, s.widthPx, s.heightPx, s.dpi, JSON.stringify(s.offsetCm || null)].join('|');
    const groups = new Map();
    for (const s of sides) { const k = key(s); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
    return [...groups.values()].map((list) => (list.length === 1 ? one(list[0])
      : { label: list.length === sides.length ? t('admin.spec.printAll', { n: POD.num(list.length) }) : list.length <= 3 ? t('admin.spec.print', { side: list.map((s) => tr(s.name)).join(POD.lang === 'ar' ? '، ' : ', ') }) : t('admin.spec.printSome', { n: POD.num(list.length) }), s: list[0] }));
  }
  /** The customer's address, phone and email (in the job card: folded under «العميل والعنوان»). */
  function customerFacts(c) {
    return `<dt>${esc(t('admin.spec.shipTo'))}</dt><dd>${address(c)}</dd>
        ${c.phone ? `<dt>${esc(t('admin.spec.phone'))}</dt><dd><a href="tel:${esc(c.phone)}" dir="ltr">${esc(c.phone)}</a></dd>` : ''}
        ${c.email ? `<dt>${esc(t('admin.spec.email'))}</dt><dd><bdi dir="ltr">${esc(c.email)}</bdi></dd>` : ''}`;
  }
  /**
   * How the order is paid, and the coupon. The amounts only when the answer has them: people without
   * orders.amounts (Operations) get no totals or discounts, and never see "EGP NaN".
   */
  function payLines(item) {
    const total = AdminRoles.isAmount(item.orderTotal) ? money(item.orderTotal) : '';
    const p = item.payment;
    let html = '';
    if (p && p.status === 'paid') html = `<dt>${esc(t('admin.spec.payment'))}</dt><dd><span class="pill pay-paid">${esc(t('admin.paidPill'))}</span>${total ? ` ${esc(t('admin.paidNothing', { amount: total }))}` : ''}</dd>`;
    // (Paid in advance, not paid yet: the way and what is waited for. QA #24.)
    // (Orders from before 1 Dec 2026, paid on delivery, have no line: no way to wait for.)
    else if (p && ['transfer', 'wallet', 'instapay', 'online'].includes(p.method)) html = `<dt>${esc(t('admin.spec.payment'))}</dt><dd>${esc(t('pay.waitingLine', { way: PAY_WAY(p.method), amount: total }))}</dd>`;
    // (A free-delivery coupon says what it did, not "-EGP 0". QA #19.)
    if (item.coupon) html += `<dt>${esc(t('coupon.discount'))}</dt><dd><bdi dir="ltr">${esc(item.coupon.code)}</bdi>${item.coupon.freeShipping ? `${SEP()}${esc(t('coupon.freeDelivery', { amount: AdminRoles.isAmount(item.coupon.shippingWaived) ? money(item.coupon.shippingWaived) : '' }).replace(/ \(\)$/, ''))}` : AdminRoles.isAmount(item.coupon.discount) && item.coupon.discount > 0 ? `${SEP()}-${esc(money(item.coupon.discount))}` : ''}</dd>`;
    return html;
  }

  /**
   * UV extras (print production, 28 Nov): a sticker read through the glass goes as the mirrored files only (the plain
   * PDF would print the wrong way round); a white-backed piece also gets its white-ink layer.
   */
  function uvFormats(item, list) {
    let out = list;
    if (item.mirrored) out = ['pdf-mirror', 'png-mirror', ...out.filter((f) => !['pdf', 'pdf-marks', 'png', 'png-mirror', 'tiff'].includes(f))];
    if (item.uvWhite && !out.includes('uv-white')) out = [...out, 'uv-white'];
    return out;
  }
  const RECOMMENDED = { finish: 'gloss-pdf', dtg: 'png', dtf: 'dtf-film', sublimation: 'png-mirror', uv: 'pdf', paper: 'pdf-marks', canvas: 'pdf', textile: 'png', embroidery: 'dst', engrave: 'laser-svg', lasercut: 'laser-svg', cnc: 'laser-svg' }; // ed: #340: 'finish' (a finish layer, was 'spot-uv' in #306) recommends the printer's mask PDF
  const FORMATS_BY_METHOD = {
    dtg: ['png', 'dtg-white', 'pdf', 'tiff'],
    dtf: ['dtf-film', 'dtf-pdf', 'png', 'pdf'],
    sublimation: ['png-mirror', 'png', 'pdf', 'tiff'],
    uv: ['pdf', 'png', 'pdf-marks', 'tiff'],
    finish: ['gloss-pdf', 'png'], // ed: #340: a finish layer's files: the printer's mask PDF, then the mask PNG
    paper: ['pdf-marks', 'pdf', 'tiff', 'png'],
    canvas: ['pdf', 'tiff', 'png', 'pdf-marks'],
    textile: ['png', 'tiff', 'pdf'],
    embroidery: ['dst', 'stitches', 'png', 'pdf'],
    engrave: ['laser-svg', 'laser-dxf', 'laser-pdf', 'engrave-png', 'cut-svg', 'png'],
    lasercut: ['laser-svg', 'laser-dxf', 'laser-pdf', 'cut-svg', 'png'],
    cnc: ['laser-svg', 'laser-dxf', 'laser-pdf', 'cut-svg', 'engrave-png', 'png'],
  };
  const isDark = (hex) => {
    const n = parseInt(String(hex || '#ffffff').slice(1), 16);
    return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.5;
  };
  // ---------- #340 F3: finishes on the job card (the dashboard's build file, part a) ----------
  const countWord = (base, n, more = {}) => t(`${base}.${n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many'}`, { n: POD.num(n), ...more });
  /** The job card's pills for an item with finishes: «كارت أسود · من غير طباعة» on the black card, then the count of passes. */
  function finishPills(item) {
    const fj = item.finishJob;
    if (!fj) return '';
    const passes = fj.order.filter((x) => x.kind === 'pass').length;
    return `${fj.black ? `<span class="pill" data-fin-black>${esc(t('job.blackcard'))}</span>` : ''}<span class="pill" data-fin-count>${esc(countWord('fj.count', passes))}</span>`;
  }
  /** One step of the order of work, in words. */
  const workWord = (x) => (x.kind === 'print' ? t('job.order.print') : x.kind === 'lam' ? t('job.order.lam') : x.kind === 'cut' ? t(x.fold ? 'job.order.cutFold' : 'job.order.cut') : tr(x.name));
  /**
   * «ترتيب الشغل» and the finish files, per side: one numbered row per pass (its place in the order of work, the finish mark when the
   * page has it, the full name, the file's whole name left to right, its coverage, «ماسك PDF» and «ماسك PNG»). Never folded.
   */
  function finishFilesCard(item) {
    const fj = item.finishJob;
    if (!fj) return '';
    const mark = (pass) => (window.POD_FINISH_MARK && POD_FINISH_MARK.html ? POD_FINISH_MARK.html(pass, POD.lang) : '');
    const sideName = (on) => tr(((item.sides || []).find((sd) => sd.id === on) || {}).name || on);
    const order = `<div class="fin-order" data-fin-order><b class="small">${esc(t('job.order'))}</b><ol class="pass-lines">${fj.order.map((x) => `<li data-step="${esc(x.kind)}"${x.pass ? ` data-pass="${esc(x.pass)}"` : ''}><span class="pl-n">${esc(POD.num(x.n))}.</span>${x.pass ? mark(x.pass) : ''}<span>${esc(workWord(x))}</span></li>`).join('')}</ol></div>`;
    const sides = [...new Set(fj.files.map((f) => f.on))];
    const rows = sides.map((on) => `<div class="print-files-block fin-files" data-fin-files="${esc(on)}"><div class="small muted" style="font-weight:700;margin-bottom:2px">${esc(t('job.finFiles', { side: sideName(on) }))}</div><div class="small muted" style="margin-bottom:6px">${esc(t('job.finFiles.help'))}</div>
      <ol class="pass-lines">${fj.files.filter((f) => f.on === on).map((f) => `<li data-fin-file="${esc(f.id)}">${can('files') ? `<button type="button" class="pass-thumb" data-zoom-open="${esc(JSON.stringify([`${f.printUrl}?format=png`]))}" data-zoom-at="0" data-zoom-title="${esc(tr(f.name))}" aria-label="${esc(t('house.finCheck.thumb', { name: tr(f.name) }))}"><img src="${esc(f.printUrl)}?format=png" alt="" loading="lazy" onerror="this.hidden=true"></button>` : ''}<span class="pl-n">${esc(POD.num(f.n || 0))}.</span>${mark(f.pass)}<span class="pl-body"><b>${esc(tr(f.name))}</b><span class="na-sku is-file" dir="ltr">${esc(f.file)}.pdf</span>${typeof f.cover === 'number' ? `<span class="muted small">${esc(t('job.finFile.cover', { pct: POD.num(Math.round(f.cover)), side: sideName(on) }))}</span>` : ''}</span>${can('files') ? `<span class="pl-acts"><button class="btn btn-sm btn-primary" type="button" data-download="${esc(f.printUrl)}?format=gloss-pdf">⬇ ${esc(t('fmt.mask-pdf'))}</button><button class="btn btn-sm" type="button" data-download="${esc(f.printUrl)}?format=png">⬇ ${esc(t('fmt.mask-png'))}</button></span>` : ''}</li>`).join('')}</ol></div>`).join('');
    return `${order}${fj.black ? `<p class="notice small" data-fin-noprint>${esc(t('job.noPrint'))}</p>` : ''}${rows}`;
  }
  function printFiles(item, s) {
    if (!can('files')) return '';
    if (s && s.process === 'finish' && item.finishJob) return ''; // (#340 F3: a finish layer's files are in the finish files card)
    // (#340 F3 a2: a black folder has nothing printed: no print files, only the cutting and folding guide (the flat piece, lines only).)
    if (item.finishJob && item.finishJob.black) {
      return item.foldSheet && item.sides[0] === s ? `<div class="print-files-block" data-fin-guide><div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('job.foldGuide'))}</div><div class="small muted" style="margin-bottom:6px">${esc(t('job.foldGuide.help'))}</div>
        <div class="print-files"><button class="btn btn-sm btn-primary" data-download="${esc(s.printUrl)}?format=fold-pdf">⬇ ${esc(t('job.foldGuide.btn'))}</button></div></div>` : '';
    }
    if (item.kind === 'book') {
      return `
        <div class="print-files-block"><div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('admin.bookFiles'))}</div><div class="print-files">
          ${['book-pdf', 'book-cover', 'proof'].map((f, k) => `<button class="btn btn-sm ${k === 0 ? 'btn-primary' : ''}" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}${k === 0 ? ` <span class="rec">· ${esc(t('admin.recommended'))}</span>` : ''}</button>`).join('')}
        </div></div>`;
    }
    if (item.kind === 'photoset') {
      const prints = (item.photos || []).reduce((n, p) => n + p.copies, 0);
      return `
        <div class="print-files-block"><div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('admin.photoFiles', { n: counted('admin.photos', (item.photos || []).length), prints: counted('admin.prints', prints) }))}</div><div class="print-files">
          ${['photos-zip', 'proof'].map((f, k) => `<button class="btn btn-sm ${k === 0 ? 'btn-primary' : ''}" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}${k === 0 ? ` <span class="rec">· ${esc(t('admin.recommended'))}</span>` : ''}</button>`).join('')}
        </div></div>`;
    }
    // A plain item (a glass from stock): nothing to print.
    if (item.kind === 'blank') return '';
    if (item.kind === 'gangsheet') {
      return `
        <div class="print-files-block"><div class="print-files">
          ${['sheet-pdf', 'sheet-pdf-plain', 'proof'].map((f, k) => `<button class="btn btn-sm ${k === 0 ? 'btn-primary' : ''}" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}${k === 0 ? ` <span class="rec">· ${esc(t('admin.recommended'))}</span>` : ''}</button>`).join('')}
        </div></div>`;
    }
    // Embroidered chest with a printed back: each side gets the files for how it is made.
    const proc = s.process || item.process;
    // A tapered cup (made from measurements): the design bent to the cup's fan comes first; the flat files stay below.
    const rec = s.fan ? 'fan-pdf' : item.mirrored && proc === 'uv' ? 'pdf-mirror' : RECOMMENDED[proc] || 'png';
    const formats = (s.fan ? ['fan-pdf', 'fan-png', 'fan-mirror'] : []).concat(item.raised ? ['layers-svg', 'letters-svg'] : []).concat(proc === 'uv' ? uvFormats(item, FORMATS_BY_METHOD.uv) : FORMATS_BY_METHOD[proc] || ['png', 'pdf', 'pdf-marks', 'png-mirror', 'tiff']).concat(s.hasSvg && !(item.mirrored && proc === 'uv') ? ['svg'] : []).concat(item.cutFormats || [])
      // A calendar: only its complete PDF (the art-only pictures have no month pages).
      .filter((f) => !item.calendar || f === 'pdf' || f === 'pdf-marks')
      // An engraving with no cut line: its cut-lines file would be empty (QA #11).
      .filter((f) => !(item.noCutLines && f === 'cut-svg'));
    // Name list: every copy with its own name. Shown once (with the first side); the side files below show copy 1.
    const mergeBlock = item.merge && item.sides[0] === s ? `
      <div class="print-files-block">
        <div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(listed(t('admin.mergeFiles', { n: POD.num(item.merge.count) })))}</div>
        <div class="print-files">
          ${mergeFormats(item).map((f, k) => `<button class="btn btn-sm ${k === 0 ? 'btn-primary' : ''}" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}${k === 0 ? ` <span class="rec">· ${esc(t('admin.recommended'))}</span>` : ''}</button>`).join('')}
        </div>
      </div>` : '';
    // Booklets: every page together, in reading order or imposed for folding and stapling (shown with the first page).
    const bookletBlock = item.paged && item.sides[0] === s ? `
      <div class="print-files-block">
        <div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('admin.bookletFiles', { n: POD.num(item.sides.length) }))}</div>
        <div class="print-files">
          ${['booklet-pdf', 'booklet-imposed', ...(item.pdfSource ? ['source-pdf'] : [])].map((f, k) => `<button class="btn btn-sm ${k === 0 ? 'btn-primary' : ''}" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}${k === 0 ? ` <span class="rec">· ${esc(t('admin.recommended'))}</span>` : ''}</button>`).join('')}
        </div>
      </div>` : '';
    // A folded item (card, brochure, folder): the whole piece as one flat sheet with fold marks, shown with the first side.
    const foldBlock = item.foldSheet && item.sides[0] === s ? `
      <div class="print-files-block">
        <div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('admin.foldFiles'))}</div>
        <div class="print-files">
          <button class="btn btn-sm btn-primary" data-download="${esc(s.printUrl)}?format=fold-pdf">⬇ ${esc(t('fmt.fold-pdf'))} <span class="rec">· ${esc(t('admin.recommended'))}</span></button>
        </div>
      </div>` : '';
    // A lantern: everything the workshop needs in one ZIP (the drawings, the assembly, this order's name as SVG and
    // DXF, the instructions), first and recommended (owner's must, 29 Nov: #84). The plaque's files stay below.
    const packBlock = item.workshopPack && item.sides[0] === s ? `
      <div class="print-files-block" data-workshop-pack>
        <div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('admin.workshopPack'))}</div>
        <div class="print-files">
          <button class="btn btn-sm btn-primary" data-download="${esc(s.printUrl)}?format=workshop-zip" title="${esc(t('admin.workshopPackHint'))}">⬇ ${esc(t('fmt.workshop-zip'))} <span class="rec">· ${esc(t('admin.recommended'))}</span></button>
        </div>
      </div>` : '';
    // (One file is "recommended" on a card: a folded sheet's or a lantern's pack, said above. Two were: QA #99, L-4.)
    // A names list: the file with every name is the one to print; a side's own files have only the first name, so
    // they are a sample, never «موصى به» (QA #148: 10,000 cards of one person could be printed from them).
    const only = item.foldSheet || (item.workshopPack && item.sides[0] === s) || item.paged || Boolean(item.merge);
    // A booklet's pages one by one: folded under one line, the whole booklet's files above are the ones to use
    // (Management, 1 Dec 2026: 32 pages showed 160 buttons and 32 «موصى به»).
    const sides = item.sides || [];
    const fold = item.paged && sides.length > 4;
    const open = fold && sides[0] === s ? `<details class="pages-files"><summary>${esc(t('admin.pageFiles', { n: POD.num(sides.length) }))}</summary>` : '';
    const close = fold && sides[sides.length - 1] === s ? '</details>' : '';
    return packBlock + mergeBlock + bookletBlock + foldBlock + open + `
      <div class="print-files-block">
        <div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(item.calendar ? t('admin.calendarFiles') : item.merge ? t('admin.filesSample', { side: tr(s.name) }) : t('admin.files', { side: tr(s.name) }))}</div>
        <div class="print-files">
          ${formats.filter((f) => !s.fan || /^fan-/.test(f)).map((f) => `<button class="btn btn-sm ${f === rec && !only ? 'btn-primary' : ''}" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}${f === rec && !only ? ` <span class="rec">· ${esc(t('admin.recommended'))}</span>` : ''}</button>`).join('')}
        </div>
        ${s.fan ? `<details class="small" style="margin-top:6px"><summary>${esc(t('admin.flatFiles'))}</summary><div class="print-files" style="margin-top:6px">${formats.filter((f) => !/^fan-/.test(f)).map((f) => `<button class="btn btn-sm" data-download="${esc(s.printUrl)}?format=${f}">⬇ ${esc(t('fmt.' + f))}</button>`).join('')}</div></details>` : ''}
      </div>${close}`;
  }

  // ---------- Sending items to printing houses ----------
  let housesData = null;
  const sendOpen = new Set();
  const sendState = {};
  const findHouse = (id) => (housesData && housesData.houses.find((h) => h.id === id)) || null;
  const printPdfKey = (item) => (item.merge ? 'merge-pdf-marks' : item.kind === 'book' ? 'book-pdf' : item.kind === 'gangsheet' ? 'sheet-pdf' : item.kind === 'photoset' ? 'photos-zip' : 'pdf');
  /** Name-list files; garments (DTF / DTG) also get the names alone, to print over a plain base. */
  function mergeFormats(item) {
    return ['merge-pdf-marks', 'merge-pdf', 'merge-zip', 'merge-csv', ...(['dtf', 'dtg'].includes(item.process) ? ['merge-names-zip'] : [])];
  }
  /** "3 صور", "11 نسخة", "1 photo" (Arabic: 1, 2, 3–10, the rest). */
  function counted(base, n) {
    const k = n % 100;
    return t(`${base}.${n === 1 ? 'one' : n === 2 ? 'two' : k >= 3 && k <= 10 ? 'few' : 'many'}`, { n: POD.num(n) });
  }
  const sendKey = (item, job) => (job ? `${item.id}~${job.id}` : item.id);
  /** The item and plan job a send form's key names. */
  function sendTarget(key) {
    const [itemId, jobId] = String(key).split('~');
    const item = itemById(itemId);
    return { item, job: item && jobId && item.plan ? item.plan.jobs.find((j) => j.id === jobId) || null : null };
  }
  /** One step of a plan: its method's files only (embroidery: the stitch file and its picture; a print: no stitches). */
  function sendFormats(item, job = null) {
    const all = sendFormatsAll(item);
    if (!job || !item.plan) return all;
    const step = item.plan.steps.find((x) => x.id === job.step);
    const stitch = ['dst', 'stitches'];
    return step && step.process === 'embroidery' ? all.filter((f) => stitch.includes(f) || f === 'preview-pdf') : all.filter((f) => !stitch.includes(f));
  }
  function sendFormatsAll(item) {
    if (item.kind === 'book') return ['book-pdf', 'book-cover', 'preview-pdf', 'proof'];
    if (item.merge) return [...mergeFormats(item), 'preview-pdf'];
    if (item.kind === 'photoset') return ['photos-zip', 'proof'];
    if (item.kind === 'gangsheet') return ['sheet-pdf', 'sheet-pdf-plain', 'preview-pdf', 'proof'];
    // A plain item (a glass from stock): nothing to send but its picture.
    if (item.kind === 'blank') return ['proof'];
    // (#340 F3 a4: a black folder: nothing printed; the guide always goes (the server adds it), the design for reference is the tick.)
    if (item.finishJob && item.finishJob.black) return ['preview-pdf'];
    // A tapered cup: its fan files first (QA 28 Nov: the flat PDF went, which prints as a rectangle).
    if (item.sides.some((sd) => sd.fan)) return ['fan-pdf', 'fan-png', 'fan-mirror', 'preview-pdf', 'pdf', 'png'];
    const procs = [...new Set([item.process, ...item.sides.map((sd) => sd.process)].filter(Boolean))].filter((p) => p !== 'finish'); // ed: #340: no tick for the finish masks: the server always sends each one, once, as its mask PDF
    // Booklets: all pages in order first and recommended; the printer's machine arranges them for stapling itself
    // (Management, 1 Dec 2026). The arranged file stays for a printer without that.
    if (item.paged) return ['booklet-pdf', 'booklet-imposed', ...(item.pdfSource ? ['source-pdf'] : []), 'preview-pdf'];
    const more = procs.flatMap((p) => FORMATS_BY_METHOD[p] || ['png', 'pdf-marks', 'png-mirror', 'tiff']).concat(item.sides.some((sd) => sd.hasSvg) ? ['svg'] : []);
    const all = [...new Set(['pdf', 'preview-pdf', ...more, ...(item.pattern ? ['repeat'] : [])])];
    const sent = procs.includes('uv') ? uvFormats(item, all).filter((f) => !(item.mirrored && f === 'svg')) : all;
    // A folded item: its flat sheet first; a cut item: its cut lines too (print production, 28 Nov); a lantern: its whole
    // workshop pack first (#84).
    // (#352: a laser design's own files, CDR / AI…, offered only while the customer changed nothing: item.vecOrig.)
    return [...new Set([...(item.workshopPack ? ['workshop-zip'] : []), ...(item.vecOrig ? ['laser-orig'] : []), ...(item.foldSheet ? ['fold-pdf'] : []), ...sent, ...(item.cutFormats || [])])].filter((f) => !item.calendar || ['pdf', 'pdf-marks', 'preview-pdf'].includes(f))
      // (An engraving with no cut line, a lantern's plaque: no cut-lines file to send, as on its job card. QA #99, L-4.)
      .filter((f) => !(item.noCutLines && f === 'cut-svg'));
  }
  // #352 (Management, 5 Dec 2026): a laser / CNC piece sent to a printer or workshop that says which files it takes gets
  // those ticked (SVG → the LightBurn file, DXF, AI / PDF), in place of the usual ones. Nothing said: as before.
  const TAKES_FORMAT = { svg: 'laser-svg', dxf: 'laser-dxf', pdf: 'laser-pdf' };
  const LASER_PROCS = ['engrave', 'lasercut', 'cnc'];
  function takesTicks(item, job, h) {
    if (!h || !(h.takes || []).length) return null;
    const procs = [item.process, ...(item.sides || []).map((sd) => sd.process)].filter(Boolean);
    if (!procs.some((p) => LASER_PROCS.includes(p))) return null;
    const offered = sendFormats(item, job);
    const want = h.takes.map((k) => TAKES_FORMAT[k]).filter((f) => offered.includes(f));
    return want.length ? new Set([...want, ...(offered.includes('preview-pdf') ? ['preview-pdf'] : [])]) : null;
  }
  function sendDefaults(item, job = null) {
    // (None picked by itself: the team chooses from the comparison, #143. Sent again: the same place, below.)
    const houseId = '';
    const house = findHouse(houseId);
    // Only files offered for this item (photo sets have no preview PDF).
    const offered = sendFormats(item, job);
    // Embroidery goes as the stitch file with the picture of the stitches (a DST only marks where the thread
    // changes; the picture shows the colours, which the message lists too); a print PDF only when something is
    // printed too. Booklets go imposed.
    const stitched = item.sides.filter((sd) => (sd.process || item.process) === 'embroidery').length;
    const printedToo = item.sides.length > stitched;
    // (Sublimation and DTF go as the file made for them, the mirrored print or the film: the plain PDF would print
    // the wrong way round on the transfer. Tester 1, 26 Nov.)
    const procs = [...new Set([item.process, ...item.sides.map((sd) => sd.process)].filter(Boolean))];
    // (DTG: the transparent PNG the job card recommends, and the white underbase when any piece is a dark colour, as
    // the card says. QA #156: the plain PDF was ticked and no white layer for black T-shirts.)
    // (A normal product: the dashboard's data says kind "product" (src/app.js adminItem), a test item may have none.
    // QA #156 again: `!item.kind` never matched in the real dashboard.)
    const plainProduct = !item.kind || item.kind === 'product';
    const transfer = plainProduct && !item.merge && procs.length === 1 && ['sublimation', 'dtf', 'dtg'].includes(procs[0]) && offered.includes(RECOMMENDED[procs[0]]) ? RECOMMENDED[procs[0]] : null;
    const underbase = transfer === 'png' && procs[0] === 'dtg' && anyDark(item) && offered.includes('dtg-white') ? ['dtg-white'] : [];
    // (#204: a kids book is its inside pages AND its cover spread: the book PDF holds no cover since #101, so the cover
    // must go too, or the printer gets a book without one.)
    const main = item.kind === 'book' ? ['book-pdf', 'book-cover'] : item.workshopPack ? ['workshop-zip'] : item.sides.some((sd) => sd.fan) ? ['fan-pdf'] : item.kind === 'blank' ? ['proof'] : item.paged ? ['booklet-pdf'] : [...(stitched ? ['dst', 'stitches'] : []), ...(!stitched || printedToo ? [transfer || (item.mirrored && offered.includes('pdf-mirror') ? 'pdf-mirror' : item.foldSheet && offered.includes('fold-pdf') ? 'fold-pdf' : printPdfKey(item))] : []), ...underbase, ...(item.uvWhite ? ['uv-white'] : [])];
    // (Sent again while it is at the same house: its agreed day and sample choice as they are. Else a sample when the
    // customer asked for one.)
    const trip = job ? job.house : item.house;
    const away = trip && trip.state === 'away' ? trip : null;
    // (A job of a plan: its method's files, everything of that method ticked; sent again: the same place.)
    const ticks = job ? offered.filter((f) => f !== 'svg') : [...main, 'preview-pdf'].filter((f) => offered.includes(f));
    const redo = job && (job.redos || []).slice(-1)[0];
    // (#373: the next steps done at the same place, ticked as they went last time: sent again, or after a redo.)
    const lastTrip = away || (job && (job.trips || []).slice(-1)[0]);
    const withN = job ? Math.min((job.nextSteps || []).length, ((lastTrip && lastTrip.withJobs) || []).length) : 0;
    return { houseId: (away && away.houseId) || (redo && findHouse(redo.houseId) ? redo.houseId : houseId), channel: house ? house.prefer : 'email', formats: new Set(ticks), note: '', msg: '', busy: false, due: (away && away.due) || '', needsSample: away ? Boolean(away.needsSample) : Boolean(item.sample), withN };
  }
  // (Cairo time, as everywhere else in the dashboard: a laptop set to another zone showed other times. QA #64.)
  const when = (iso) => new Date(iso).toLocaleString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
  function sendHistory(item) {
    // (To be made again: the earlier trip's sends aren't shown, or it read as already at the printer. #277.)
    const since = item.redo && item.status === 'queued' ? String(item.redo.at || '') : '';
    const list = (item.sends || []).filter((x) => !since || String(x.at) > since).slice(-3).reverse();
    if (!list.length) return '';
    // (The printing house's name in its own direction: "Print Co." keeps its dot on an Arabic page.)
    return `<div class="send-history">${list.map((x) => `<div>📤 ${tIsolated('houses.sentLine', { channel: t(x.channel === 'email' ? 'houses.byEmail' : 'houses.byWhatsApp'), date: when(x.at) }, { house: x.houseName })}</div>`).join('')}</div>`;
  }
  function sendButton(item, big) {
    return `<button class="btn ${big ? 'btn-lg shrink' : 'btn-sm'}" data-send-toggle="${item.id}" type="button">📤 ${esc(t('houses.send'))}</button>`;
  }
  /** The comparison of the printers / workshops that can make this job (#143), asked for once per open form. */
  function loadCompare(item, job, key) {
    const st = sendState[key];
    st.cmp = null;
    adminApi(`/api/admin/items/${encodeURIComponent(item.id)}/printers${job ? `?job=${encodeURIComponent(job.id)}` : ''}`)
      .then((r) => { st.cmp = r; })
      .catch(() => { st.cmp = { kinds: [], choices: [], others: [], failed: true }; })
      .finally(() => { rerenderQueue(); if (panel.kind === 'job') drawPanel(); });
  }
  /**
   * «لمين؟»: the product's printers / workshops that do this kind of work, side by side (price of this job from their
   * list, our jobs there now, on time, last time), none ticked: the team picks (#143). With none set for the product,
   * every printer / workshop, said so, with a way to set them.
   */
  function sendChoices(st, key) {
    const cmp = st.cmp;
    if (!cmp) return `<p class="muted small" data-send-cmp-loading>${esc(t('pr.s.loading'))}</p>`;
    const kindName = (k) => { const n = ((housesData && housesData.kindNames) || {})[k]; return n ? (POD.lang === 'ar' ? n.ar : n.en) : String(k).toUpperCase(); };
    const kind = cmp.kinds.map(kindName).join(' + ');
    const own = cmp.choices.length > 0;
    // (A place sent to before stays offered: sent again, it is that one.)
    const list = own ? cmp.choices : housesData.houses.map((h) => ({ id: h.id, name: h.name, all: true }));
    const priced = list.filter((c) => typeof c.price === 'number');
    const low = priced.length > 1 ? Math.min(...priced.map((c) => c.price)) : null;
    const card = (c) => sendCard(c, { low, name: `send-house-${key}`, attr: `data-send-house="${esc(key)}"`, on: st.houseId === c.id });
    return `<p class="muted small" style="margin:0 0 4px">${esc(own ? t('pr.s.whoHelp', { kind }) : t('pr.s.none', { kind }))}${own ? '' : ` <button type="button" class="tl-linkish" data-go-tab="houses">${esc(t('pr.s.setUp'))}</button>`}</p>
      <div class="sc-list" role="radiogroup" aria-label="${esc(t('pr.s.who'))}">${list.map(card).join('')}</div>
      ${cmp.others.length ? `<p class="muted small" data-send-others>${esc(t('pr.s.others', { kind, list: cmp.others.map((o) => `${isolate(o.name)} (${o.kinds.map(kindName).join('، ')})`).join('، ') }))}</p>` : ''}
      ${own && !st.houseId ? `<p class="muted small" style="margin:2px 0 0">${esc(t('pr.s.equal'))}</p>` : ''}`;
  }
  /**
   * One printer's or workshop's card in «لمين؟» (#143): its name and tags, then its price for the job, our jobs there now,
   * on time and last time. (#286: the panel for several pieces draws it with no price cell.)
   */
  function sendCard(c, { low = null, name, attr, on, noPrice = false }) {
    const tags = [
      low !== null && c.price === low ? `<span class="sc-t g">${esc(t('pr.s.cheapest'))}</span>` : '',
      c.timed >= 3 && c.onTime !== null && c.onTime < 80 ? `<span class="sc-t a">${esc(t('pr.s.late'))}</span>` : '',
      !c.all && !c.lastAt ? `<span class="sc-t">${esc(t('pr.s.new'))}</span>` : '',
    ].join('');
    const cell = (label, value, note = '') => `<div><small>${esc(label)}</small><b>${value}</b>${note ? `<i>${esc(note)}</i>` : ''}</div>`;
    const facts = c.all ? '' : `<div class="sc-g">
      ${'price' in c && !noPrice ? cell(t('pr.s.price'), c.price === null ? '—' : esc(POD.money(c.price)), c.price === null ? t('pr.s.noPrice') : c.unitPrice ? `${POD.num(c.pieces)} × ${POD.money(c.unitPrice)}` : '') : ''}
      ${cell(t('pr.s.out'), esc(c.out ? POD.plural('pr.s.jobs', c.out) : t('pr.s.noJobs')))}
      ${cell(t('pr.s.onTime'), c.onTime === null ? '—' : esc(`${POD.num(c.onTime)}٪`.replace('٪', POD.lang === 'ar' ? '٪' : '%')), c.timed ? POD.plural('pr.s.onTimeOf', c.timed) : '')}
      ${cell(t('pr.s.last'), esc(c.lastAt ? day(String(c.lastAt).slice(0, 10)) : t('pr.s.never')))}
    </div>`;
    // (#340 F3, part a point 4: an item with finishes: «طباعة … + تشطيبات …», then the passes with no price in its list, in the
    // warning ink, and the days its finish prices add.)
    const f = c.fin;
    const passWord = (p) => { const k = String(p).split('-'); return `${t(`fin.hp.m.${k[0]}`) === `fin.hp.m.${k[0]}` ? k[0] : t(`fin.hp.m.${k[0]}`)}${k[1] ? ` ${t(`fin.fp.foil.${k[1]}`)}` : ''}`; };
    const finLine = f && !c.all ? `${f.cost ? `<div class="small" data-sc-split>${esc(f.cost.print === null ? t('pr.s.priceFin') : t('pr.s.priceSplit', { print: POD.money(f.cost.print), fin: POD.money(f.cost.finishes) }))}</div>` : ''}${(f.missing || []).length ? `<div class="small" style="color:var(--warn)" data-sc-noprice>${esc(t('pr.s.noPricePass', { list: f.missing.map(passWord).join(POD.lang === 'ar' ? '، ' : '; ') }))}</div>` : ''}${f.days ? `<div class="small muted" data-sc-days>${esc(countWord('send.finDays', f.days))}</div>` : ''}` : '';
    return `<label class="sc" data-send-card="${esc(c.id)}"><input type="radio" name="${esc(name)}" ${attr} value="${esc(c.id)}"${on ? ' checked' : ''}>
      <div class="sc-b"><div class="sc-h"><b>${esc(isolate(c.name))}</b>${tags}</div>${facts}${finLine}</div></label>`;
  }
  /** The send form, for the item as a whole or for one job of its work plan (a key of its own: item~job). */
  function sendPanel(item, job = null) {
    const key = sendKey(item, job);
    if (!sendOpen.has(key)) return '';
    if (!housesData || !housesData.houses.length) {
      return `<div class="send-panel"><p class="muted small" style="margin:0 0 8px">${esc(t('houses.none'))}</p><button class="btn btn-sm" type="button" data-go-tab="houses">${esc(t('houses.goSetup'))}</button></div>`;
    }
    const st = (sendState[key] ||= sendDefaults(item, job));
    // (A place deleted since it was picked: back to none picked. None picked yet is not that.)
    if (st.houseId && !findHouse(st.houseId)) Object.assign(st, sendDefaults(item, job), { formats: st.formats, cmp: undefined });
    const house = findHouse(st.houseId);
    if (st.cmp === undefined) loadCompare(item, job, key);
    // (#379: the channel is `c`; `key` stays this item's or job's send state, read back by the change handler.)
    const ch = (c, ok) => `<label class="chip-radio ${ok ? '' : 'is-off'}"><input type="radio" name="send-ch-${key}" value="${c}" data-send-channel="${key}" ${st.channel === c ? 'checked' : ''} ${ok ? '' : 'disabled'}> ${esc(t(c === 'email' ? 'houses.byEmail' : 'houses.byWhatsApp'))}${ok ? '' : ` <span class="muted">${esc(t(c === 'email' ? 'houses.noEmail' : 'houses.noWhatsApp'))}</span>`}</label>`;
    const emailOff = Boolean(house) && st.channel === 'email' && !housesData.email;
    // (#123 2.3: email not set up and no WhatsApp number for this place: the way out is its number, not Hostinger.)
    const noWay = emailOff && !(house && house.whatsapp);
    // A job still to be made goes with the day agreed with the house (typed each time, never filled in by itself:
    // Management, 30 Nov); a finished one sent again for its files doesn't go to «عند المطابع والورش».
    const dueAsked = !['printed', 'shipped'].includes(item.status);
    // (#123 1.1: the customer's day beside it, and a warning when the agreed day is after it.)
    const custDay = ((deliveryOf(item) || {}).by || '').slice(0, 10);
    const tooLate = Boolean(dueAsked && st.due && custDay && st.due > custDay);
    return `
      <div class="send-panel" data-send-panel="${key}">
        <div class="field send-who"><label>${esc(t('pr.s.who'))}</label>${sendChoices(st, key)}</div>
        <div class="send-grid">
          <div class="field"><label>${esc(t('houses.via'))}</label><div class="chip-row">${ch('email', Boolean(house && house.email))}${ch('whatsapp', Boolean(house && house.whatsapp))}</div></div>
        </div>
        ${noWay ? `<p class="notice small" style="margin:0 0 10px" data-send-noway>${esc(t('houses.addWhatsApp'))} <button type="button" class="tl-linkish" data-go-tab="houses">${esc(t('houses.goHouses'))}</button></p>${access && access.owner ? `<p class="muted small" style="margin:0 0 10px">${esc(t('houses.emailOff'))}</p>` : ''}`
          : emailOff ? `<p class="notice small" style="margin:0 0 10px">${esc(t(access && access.owner ? 'houses.emailOff' : 'houses.emailOffTeam'))}</p>` : ''}
        <div class="field"><label>${esc(t('houses.files'))}</label>
          <div class="send-files">${sendFormats(item, job).map((f) => `<label class="check-chip"><input type="checkbox" data-send-format="${key}" value="${f}" ${st.formats.has(f) ? 'checked' : ''}> ${esc(sendFileWords(item, job, f))}</label>`).join('')}</div>
        </div>
        ${sendFinishFiles(item, job, st)}
        ${dueAsked ? sendWithBlock(item, job, key, st, house) : ''}
        ${dueAsked ? `<div class="send-grid">
          <div class="field"><label for="send-due-${key}">${esc(t('houses.due'))}</label><input type="date" id="send-due-${key}" data-send-due="${key}" value="${esc(st.due)}" min="${ymd(new Date())}" required>${custDay ? `<small class="muted send-custday" data-send-custday>${esc(t('houses.custDay', { date: day(custDay) }))}</small>` : ''}</div>
          <div class="field"><label class="check-chip send-sample"><input type="checkbox" data-send-sample="${key}" ${st.needsSample ? 'checked' : ''}> ${esc(t('houses.needsSample'))}</label></div>
        </div>` : ''}
        ${dueAsked ? whSendBlock(key, item, job, house) : ''}
        <div class="field"><label>${esc(t('houses.note'))}</label><textarea rows="2" maxlength="500" dir="auto" data-send-note="${key}">${esc(st.note)}</textarea></div>
        ${job && item.plan && (item.plan.steps.find((x) => x.id === job.step) || {}).process === 'embroidery' && !sendFormats(item, job).some((f) => f === 'dst' || f === 'stitches') ? `<p class="notice warn small" style="margin:0 0 8px" data-send-nostitch>${esc(t('plan.noStitchFile'))}</p>` : ''}
        ${dueAsked && !st.due ? `<p class="muted small" style="margin:0 0 8px" data-send-due-hint>${esc(t(st.duePast ? 'houses.duePast' : 'houses.dueNeeded'))}</p>` : ''}
        ${tooLate ? `<p class="notice warn small" style="margin:0 0 8px" data-send-too-late>${esc(t('houses.afterCustomer', { date: day(custDay) }))}</p>` : ''}
        <div class="row" style="flex-wrap:wrap;gap:10px;align-items:center">
          ${st.sent ? `<span class="pill ok" data-send-done>${esc(t('houses.sentDone'))}</span><button class="btn btn-sm" type="button" data-send-again="${key}">${esc(t('houses.sendAgain'))}</button>`
            : `<button class="btn btn-primary shrink" type="button" data-send-go="${key}" ${st.busy || !house || emailOff || !st.formats.size || (dueAsked && !st.due) ? 'disabled' : ''}>${esc(st.busy ? t('houses.sending') : house ? whSendLabel(key) || t('houses.sendNow') : t('pr.s.pickFirst'))}</button>`}
          ${whSlipBtn(key, item)}
          <span class="small send-msg">${st.msg || ''}</span>
        </div>
      </div>`;
  }
  /**
   * #340 F3 (part a, point 4): the finish files of this send, a list with no ticks (each always goes: leaving one out is the
   * mistake to prevent), each with its file's ending; then one count line «٧ ملفات هتتبعت: ملفين طباعة + ٥ ملفات تشطيب».
   * A step of a work plan: its own sides' finishes only. '' without finishes.
   */
  function sendFinishFiles(item, job, st) {
    const fj = item.finishJob;
    if (!fj) return '';
    const step = job && item.plan ? item.plan.steps.find((x) => x.id === job.step) : null;
    const files = fj.files.filter((f) => !step || step.sides.includes(f.id));
    if (!files.length) return '';
    const prints = [...st.formats].filter((f) => sendFormats(item, job).includes(f)).length;
    // (#340 F3 a4: a black folder: the guide first, with no number and no tick, then the finish files; the count says so.)
    const black = fj.black && item.foldSheet && !step;
    const total = prints + files.length + (black ? 1 : 0);
    const split = black ? t(prints ? 'send.unit.blackSplit' : 'send.unit.blackGuide', { fin: countWord('send.unit.fin', files.length) }) : `${countWord('send.unit.print', prints)} + ${countWord('send.unit.fin', files.length)}`;
    const count = total === 1 ? t('send.count.one') : total === 2 ? t('send.count.two') : countWord('send.count', total, { split });
    return `<div class="field" data-send-fin><label>${esc(t('send.grp.finish'))}</label>
      ${black ? `<p class="small" data-send-guide style="margin:0 0 4px"><b>${esc(t('job.foldGuide'))}</b></p>` : ''}<ol class="pass-lines">${files.map((f) => `<li><span class="pl-n">${esc(POD.num(f.n || 0))}.</span>${window.POD_FINISH_MARK && POD_FINISH_MARK.html ? POD_FINISH_MARK.html(f.pass, POD.lang) : ''}<span class="pl-body"><b>${esc(tr(f.name))}</b><span class="na-sku is-file" dir="ltr">${esc(f.file.slice(f.file.lastIndexOf('_', f.file.lastIndexOf('_') - 1)))}</span></span></li>`).join('')}</ol>
      <p class="small muted" data-send-count style="margin:4px 0 0">${esc(count)}</p></div>`;
  }
  /**
   * #373 (Management, 6 Dec 2026): a job's next steps (same part, in order, still to be sent) can be done at the same place:
   * ticked, they go in this send with their own files, one day and one sample, and come back once. Ticking a later step
   * ticks the ones before it; unticking one unticks those after.
   */
  function sendWithBlock(item, job, key, st, house) {
    const plan = item.plan;
    const next = job && plan ? (job.nextSteps || []).map((id) => plan.jobs.find((j) => j.id === id)).filter(Boolean) : [];
    if (!next.length) return '';
    const at = house ? isolate(house.name) : t('plan.withThere');
    return `<div class="field send-with" data-send-with-box="${esc(key)}"><label>${esc(t('plan.withTitle'))}</label>
      ${next.map((j, i) => { const n = plan.steps.findIndex((x) => x.id === j.step) + 1; return `<label class="check-chip"><input type="checkbox" data-send-with="${esc(key)}" value="${i}" ${i < st.withN ? 'checked' : ''}> ${esc(t('plan.withStep', { n: POD.num(n), name: stepWord(plan.steps[n - 1].process), house: at }))}</label>`; }).join('')}
      <small class="muted" style="display:block;margin-top:4px" data-send-with-hint>${esc(t(st.withN ? 'plan.withOnce' : 'plan.withBack'))}</small></div>`;
  }
  /** The steps ticked to go with a job, for the send: [{ jobId, formats }], each with its own method's files. */
  function sendWithBody(item, job, st) {
    if (!job || !st.withN) return [];
    return (job.nextSteps || []).slice(0, st.withN).map((id) => {
      const j = item.plan.jobs.find((x) => x.id === id);
      return j ? { jobId: id, formats: sendFormats(item, j).filter((f) => f !== 'svg') } : null;
    }).filter(Boolean);
  }
  // wh: «📦 إيصال تسليم خامات» beside «ابعت»: the blanks from our shelf go with the job on a hand-over slip (picture wh-5);
  // wh: with the send panel's own block (picture ni-w1a, js/admin-warehouse-send.js) the slip is made with the send.
  const whSlipBtn = (key, item) => (can('wh.workshop') && window.AdminWarehouseWs && !window.AdminWarehouseSend && !['printed', 'shipped'].includes(item.status) ? `<button class="btn btn-sm" type="button" data-wh-slip="${esc(key)}">${esc(t('wh.slipBtn'))}</button>` : ''); // wh:
  // wh: «الخامة اللي رايحة معاها» (picture ni-w1a): the blanks go with the send, on one slip; the button says so.
  const whSendBlock = (key, item, job, house) => (window.AdminWarehouseSend ? AdminWarehouseSend.html(key, { item, job, houseName: house ? house.name : '', houseId: house ? house.id : '' }) : ''); // wh: (houseId: its free pieces of ours count first, stage 3)
  const whSendLabel = (key) => (window.AdminWarehouseSend ? AdminWarehouseSend.label(key) : ''); // wh:
  if (window.AdminWarehouseSend) AdminWarehouseSend.onRedraw(() => { rerenderQueue(); if (panel.kind === 'job' || panel.kind === 'pick') drawPanel(true, true); }); // wh: (#286: the several-piece panel too)
  // ---------- #286: several pieces ticked in «مستني يتبعت» and sent together (cards 4, 21 and 23, owner's yes 4 Dec) ----------
  // A tick on each row whose step is «📤 إرسال للمطبعة/الورشة»; with any ticked, a bar «{n} متعلّمين · شيل العلامات ·
  // ابعتهم مع بعض». One ticked: today's single send. Several: one panel (kind 'pick'): the ticked pieces, the printers
  // and workshops set for all of them, the files piece by piece, one day, one sample tick, the blanks (one line per piece
  // when none goes on a slip; one slip for all when every piece has blanks going from one place and the sender doesn't
  // hand over), one note, one WhatsApp message (POST /api/admin/items/send-batch). Any other blanks case isn't drawn
  // yet (c04c): «ابعتهم مع بعض» then opens today's single send for the first ticked piece, the others stay ticked.
  const pick = new Set();
  /** The panel's state: { ids, items, mode ('none' | 'nothing' | 'slip'), slip, houseId, channel, formats, due, ... }. */
  let pickSend = null;
  const PICK_KEY = 'pick';
  /** #329 R2: the piece whose single send was opened from the bar while others stayed ticked ('' otherwise). */
  let pickAlone = '';
  /** A row the team may tick: waiting to be sent as a whole (no plan, not out, not a plain item), for whoever sends. */
  const pickable = (item) => item && item.status === 'queued' && !item.plan && !item.house && item.kind !== 'blank' && can('production');
  const pickTick = (item) => (pickable(item) ? `<label class="q-tick"><input type="checkbox" data-pick="${esc(item.id)}"${pick.has(item.id) ? ' checked' : ''} aria-label="${esc(t('pq.pick.tick', { product: tr(item.productName) }))}"></label>` : '');
  /** The ticked pieces still waiting, in the list's order. */
  const pickedNow = () => ((lastQueue && lastQueue.waiting) || []).filter((i) => pick.has(i.id) && pickable(i));
  function renderPickBar() {
    let bar = $('pick-bar');
    const list = $('up-next');
    if (!bar && list) {
      bar = document.createElement('div');
      bar.id = 'pick-bar';
      bar.className = 'na-savebar q-pickbar';
      list.after(bar);
    }
    if (!bar) return;
    const now = pickedNow();
    for (const id of [...pick]) if (!now.some((i) => i.id === id)) pick.delete(id);
    const parts = Q_PARTS[qFilter];
    bar.hidden = !now.length || Boolean(parts && !parts.includes('print'));
    // (#286 S1, Management's yes 5 Dec: pieces of several orders go together too, so #329 R3a's held button is gone.)
    bar.innerHTML = now.length ? `<span class="q-pick-n" role="status">${esc(POD.plural('pq.pick.count', now.length))}</span>
      <button type="button" class="btn" data-pick-clear>${esc(t('pq.pick.clear'))}</button>
      <button type="button" class="btn btn-primary" data-pick-send>${esc(t('pq.pick.send'))}</button>` : '';
  }
  /**
   * A piece's colour and size as its row says them: «أبيض، S». Several colour × size lines (#312): every colour, and the
   * size only when there is one («أبيض، أسود»), never the first line's alone.
   */
  const pieceVariant = (item) => {
    const lines = qtyLines(item);
    const list = (xs) => [...new Set(xs.filter(Boolean))];
    const colors = lines.length > 1 ? list(lines.map((l) => l.color && tr(l.color.name))) : [item.color && tr(item.color.name)].filter(Boolean);
    const sizes = lines.length > 1 ? list(lines.map((l) => l.size && tr(l.size.label))) : [item.size && tr(item.size.label)].filter(Boolean);
    return [...colors, ...(sizes.length === 1 ? sizes : [])].join(POD.lang === 'ar' ? '، ' : ', ');
  };
  /** Product · colour، size, as the piece's row says it. */
  const pieceSaid = (item) => [tr(item.productName), pieceVariant(item)].filter(Boolean).join(SEP());
  /** #286 S1: an order number as a number (POD-999 before POD-1000). */
  const orderNo = (n) => { const m = /(\d+)\s*$/.exec(String(n || '')); return m ? Number(m[1]) : Infinity; };
  /** The ticked pieces in ascending order number, then in the list's order: the panel's one order for everything. */
  const byOrderNo = (items) => items.map((x, k) => [x, k]).sort((a, b) => orderNo(a[0].orderNumber) - orderNo(b[0].orderNumber) || String(a[0].orderNumber).localeCompare(String(b[0].orderNumber)) || a[1] - b[1]).map((x) => x[0]);
  /** An order number as a chip that never breaks at its hyphen. */
  const orderChip = (n) => `<bdi class="na-sku">${esc(n)}</bdi>`;
  /** A sentence with an order chip in it ({order}), its other values plain. */
  // #286 (UI/UX review 5 Dec): a bracketed «(طلب POD-…)» stays whole, so its number never drops to a line of its own.
  const tOrder = (key, params, order) => esc(listed(t(key, { ...params, order: '\u0001' })))
    .replace(/\(([^()\u0001]*)\u0001\)/, (m, pre) => `<span class="no-break" style="white-space:nowrap">(${pre}\u0001)</span>`)
    .replace('\u0001', orderChip(order));
  /**
   * The blanks of the ticked pieces (c04c): 'none' (no warehouse access: no block, as today), 'nothing' (none goes on a
   * slip: one line per piece), 'slip' (every piece's blanks on one slip, from one place, waiting for the storekeeper),
   * or 'single' (any other case: not drawn yet, so the pieces go one at a time).
   */
  async function pickSlipMode(ids) {
    if (!window.AdminWarehouseSend || !can('wh')) return { mode: 'none' };
    let d;
    try { d = await adminApi(`/api/admin/warehouse/send-slip?jobs=${encodeURIComponent(ids.join(','))}`); } catch (e) { return { mode: 'single' }; }
    const jobs = (d && d.jobs) || [];
    const lines = jobs.flatMap((j) => j.lines || []);
    if (!lines.length) return { mode: 'nothing', data: d };
    const every = ids.every((id) => jobs.some((j) => j.itemId === id && (j.lines || []).length));
    // (Short at the sending place, or ours free at the printer: the cases with two places, not drawn for several.)
    const short = lines.some((l) => l.onSlip != null && Number(l.onSlip) + 1e-9 < (Number(l.need) || 0) - (Number(l.fromHouse) || 0));
    const atHouse = lines.some((l) => l.takesHouse);
    return every && !d.canHand && !short && !atHouse ? { mode: 'slip', data: d } : { mode: 'single' };
  }
  /** «لمين؟» for all the ticked pieces: the places set for every product (a product with none set adds no limit). */
  function pickChoices(ps) {
    const answers = ps.ids.map((id) => ps.cmps[id]);
    if (answers.some((a) => a === undefined || a === null)) return `<p class="muted small" data-send-cmp-loading>${esc(t('pr.s.loading'))}</p>`;
    const own = answers.filter((a) => !a.failed && a.choices.length);
    const common = own.length ? own[0].choices.filter((c) => own.every((a) => a.choices.some((x) => x.id === c.id))) : [];
    // (None set, or none makes them all (held for its picture): every printer and workshop, no line over them.)
    const list = common.length ? common : housesData.houses.map((h) => ({ id: h.id, name: h.name, all: true }));
    const card = (c) => sendCard(c, { name: 'pick-house', attr: 'data-pick-house', on: ps.houseId === c.id, noPrice: true });
    return `${common.length ? `<p class="muted small" style="margin:0 0 4px">${esc(t('pq.pick.whoHelp'))}</p>` : ''}
      <div class="sc-list" role="radiogroup" aria-label="${esc(t('pr.s.who'))}">${list.map(card).join('')}</div>
      ${common.length && !ps.houseId ? `<p class="muted small" style="margin:2px 0 0">${esc(t('pr.s.equal'))}</p>` : ''}`;
  }
  /** The blanks block: one line per piece saying why none goes on a slip, or today's block asked once for all. */
  function pickBlanks(ps, house) {
    if (ps.mode === 'nothing') {
      const jobs = (ps.slip && ps.slip.jobs) || [];
      return `<div class="whm" data-whs="${PICK_KEY}"><div class="whs-block"><p class="whs-h">📦 ${esc(t('wh.sd.title'))}</p>${ps.items.map((i) => {
        const j = jobs.find((x) => x.itemId === i.id) || {};
        const many = new Set(ps.items.map((x) => x.orderNumber)).size > 1; // (#286 S1: the order number first)
        return `<p class="muted small" data-pick-blank="${esc(i.id)}">${many ? `${orderChip(i.orderNumber)}${esc(SEP())}` : ''}${esc(t(j.issued ? 'wh.sd.issuedFor' : 'wh.sd.nothingFor', { product: tr(i.productName) }))}</p>`;
      }).join('')}</div></div>`;
    }
    if (ps.mode === 'slip') return AdminWarehouseSend.html(PICK_KEY, { item: ps.items[0], want: ps.ids.join(','), houseName: house ? house.name : '', houseId: house ? house.id : '' });
    return '';
  }
  function pickPanelHtml() {
    const ps = pickSend;
    if (!ps) return '';
    if (!ps.done) {
      // (A piece sent meanwhile, or gone from «مستني يتبعت»: left out; fewer than two left, the panel closes.)
      const still = ps.items.filter((i) => pickable(itemById(i.id)));
      if (still.length < 2) return '';
      if (still.length !== ps.items.length) { ps.items = still; ps.ids = still.map((i) => i.id); }
    }
    const n = ps.items.length;
    const orders = [...new Set(ps.items.map((i) => i.orderNumber))];
    const many = orders.length > 1;
    const of = ps.items[0].of;
    // (#286 S1: several orders: two or three named, four and more the count only; each number in its own <bdi>.)
    const subHtml = !many ? esc([orders[0], t(of > 10 ? 'pq.pick.ofMany' : 'pq.pick.of', { k: POD.num(n), m: POD.num(of) })].join(SEP()))
      : orders.length <= 3 ? esc(t(orders.length === 2 ? 'pq.pick.orders.two' : 'pq.pick.orders.few', { n: POD.num(orders.length), list: '\u0001' })).replace('\u0001', orders.map((x) => `<bdi>${esc(x)}</bdi>`).join(esc(SEP())))
        : esc(POD.plural('q.orders', orders.length));
    const house = findHouse(ps.houseId);
    const row = (i) => `<div class="na-row q-pick-row" data-pick-row="${esc(i.id)}"><img src="${esc(i.sides[0].previewUrl)}" alt=""><span><b>${esc(tr(i.productName))}</b><small class="muted">${esc([pieceVariant(i), countText(i)].filter(Boolean).join(SEP()))}</small></span>${many ? '' : `<span class="na-sku">${esc(i.orderNumber)}</span>`}</div>`;
    // (One group per order: its number and ticked pieces, then its express tag or its customer's day.)
    const group = (num, k) => {
      const mine = ps.items.filter((i) => i.orderNumber === num);
      const d = deliveryOf(mine[0]) || {};
      const second = d.speed === 'express' ? `<span class="na-tag amber">${esc(d.by ? listed(t('admin.expressBy', { date: day(d.by) })) : t('delivery.express'))}</span>`
        : d.by ? esc(t('houses.custDay', { date: day(d.by) })) : '';
      return `<div class="q-pick-order" data-pick-order="${esc(num)}"><h4 class="q-pick-fh"><span id="pick-o-${k}">${orderChip(num)}<span class="muted">${esc(SEP())}${esc(POD.plural('q.jobs', mine.length))}</span></span>${second ? `<span class="muted q-pick-day">${second}</span>` : ''}</h4>
        <div class="na-list" role="group" aria-labelledby="pick-o-${k}">${mine.map(row).join('')}</div></div>`;
    };
    const list = `<section class="na-card"><h3>${esc(t('pq.pick.list'))}</h3>${many ? orders.map(group).join('') : `<div class="na-list">${ps.items.map(row).join('')}</div>`}</section>`;
    const head = `<header class="na-panel-head na-job-head">
        <div class="na-job-h"><h2 id="na-panel-h">${esc(POD.plural('pq.pick.title', n))}</h2></div>
        ${panelX()}
        <div class="na-job-sub"><span>${subHtml}</span></div>
      </header>`;
    if (!housesData || !housesData.houses.length) {
      return `${head}<div class="na-panel-body">${list}<section class="na-card"><p class="muted small" style="margin:0 0 8px">${esc(t('houses.none'))}</p><button class="btn btn-sm" type="button" data-go-tab="houses">${esc(t('houses.goSetup'))}</button></section></div>`;
    }
    // (#329 R3b: several pieces go by WhatsApp: a place's e-mail is greyed with its reason beside it, outside the chip.)
    const ch = (k, ok) => {
      const one = k === 'email' && ok;
      return `<label class="chip-radio ${ok && !one ? '' : 'is-off'}"><input type="radio" name="pick-ch" value="${k}" data-pick-channel ${ps.channel === k && !one ? 'checked' : ''} ${ok && !one ? '' : 'disabled'}> ${esc(t(k === 'email' ? 'houses.byEmail' : 'houses.byWhatsApp'))}${ok ? '' : ` <span class="muted">${esc(t(k === 'email' ? 'houses.noEmail' : 'houses.noWhatsApp'))}</span>`}</label>${one ? ` <span class="muted" data-pick-email-one>${esc(t('pq.pick.emailOne'))}</span>` : ''}`;
    };
    const files = ps.items.map((i) => `<div class="q-pick-files" data-pick-files="${esc(i.id)}"><p class="q-pick-fh">${many ? `${orderChip(i.orderNumber)} ` : ''}${esc(pieceSaid(i))}</p>
        <div class="send-files">${sendFormats(i).map((f) => `<label class="check-chip"><input type="checkbox" data-pick-format="${esc(i.id)}" value="${f}" ${ps.formats[i.id].has(f) ? 'checked' : ''}> ${esc(sendFileWords(i, null, f))}</label>`).join('')}</div></div>`).join('');
    // (#286 S1: each order's customer day; when they differ, the earliest and its order (the lower number on a tie).)
    const days = orders.map((num) => ({ num, by: ((deliveryOf(ps.items.find((i) => i.orderNumber === num)) || {}).by || '').slice(0, 10) })).filter((x) => x.by);
    const earliest = days.slice().sort((a, b) => a.by.localeCompare(b.by) || orderNo(a.num) - orderNo(b.num))[0] || null;
    const differ = new Set(days.map((x) => x.by)).size > 1;
    const custDay = earliest ? earliest.by : '';
    const tooLate = Boolean(ps.due && custDay && ps.due > custDay);
    const custLine = !custDay ? '' : differ ? `<small class="muted send-custday" role="status" data-pick-earliest>${tOrder('pq.pick.custEarliest', { date: day(custDay) }, earliest.num)}</small>` : `<small class="muted send-custday">${esc(t('houses.custDay', { date: day(custDay) }))}</small>`;
    const lateLine = !tooLate ? '' : differ ? `<p class="notice warn small" style="margin:0 0 8px" role="status" data-send-too-late>${tOrder('pq.pick.afterOrder', { date: day(custDay) }, earliest.num)}</p>` : `<p class="notice warn small" style="margin:0 0 8px" data-send-too-late>${esc(t('houses.afterCustomer', { date: day(custDay) }))}</p>`;
    const noFiles = ps.items.some((i) => !sendFormats(i).some((f) => ps.formats[i.id].has(f)));
    const label = house ? (ps.mode === 'slip' && whSendLabel(PICK_KEY)) || t('houses.sendNow') : t('pr.s.pickFirst');
    const done = ps.done;
    const result = done ? `<div class="na-card film-done" role="status" data-pick-done>
        <b>${tIsolated('pq.pick.done', { pieces: POD.plural('q.jobs', done.n) }, { house: done.house })}</b>
        <small class="muted">${esc(t('film.sentWa', { date: day(done.due) }))}</small>
        ${done.orders && done.orders.length > 1 ? `<small class="muted" data-pick-done-orders>${esc(t(done.orders.length === 2 ? 'pq.pick.doneFrom.two' : done.orders.length <= 10 ? 'pq.pick.doneFrom.few' : 'pq.pick.doneFrom.many', { n: POD.num(done.orders.length), list: '\u0001' })).replace('\u0001', done.orders.map(orderChip).join(esc(SEP())))}</small>` : ''}
        <span class="small">${tIsolated('houses.sentWhatsApp', {}, { house: done.house })}</span>
        ${ps.mode === 'slip' ? pickBlanks(ps, house) : ''}
        <div class="row"><button type="button" class="btn btn-primary" data-go-tab="housejobs">${esc(t('film.seeHouses'))}</button><a class="btn" href="${esc(done.url)}" target="_blank" rel="noopener">${esc(t('houses.openWhatsApp'))}</a><button type="button" class="btn" data-panel-close>${esc(t('rd.close'))}</button></div>
      </div>` : '';
    return `${head}
      <div class="na-panel-body">
        ${list}
        <section class="na-card na-job-send"><fieldset class="q-pick-form"${done ? ' disabled' : ''}><div class="send-panel" data-send-panel="${PICK_KEY}">
          <div class="field send-who"><label>${esc(t('pr.s.who'))}</label>${pickChoices(ps)}</div>
          <div class="send-grid"><div class="field"><label>${esc(t('houses.via'))}</label><div class="chip-row">${ch('email', Boolean(house && house.email))}${ch('whatsapp', Boolean(house && house.whatsapp))}</div>${house && house.email ? `<p class="muted small" data-pick-wa-only>${esc(t('pq.pick.waOnly'))}</p>` : ''}</div></div>
          <div class="field"><label>${esc(t('houses.files'))}</label>${files}</div>
          <div class="send-grid">
            <div class="field"><label for="pick-due">${esc(t('houses.due'))}</label><input type="date" id="pick-due" data-pick-due value="${esc(ps.due)}" min="${ymd(new Date())}" required>${custLine}</div>
            <div class="field"><label class="check-chip send-sample"><input type="checkbox" data-pick-sample ${ps.needsSample ? 'checked' : ''}> ${esc(t('houses.needsSample'))}</label></div>
          </div>
          ${done ? '' : pickBlanks(ps, house)}
          <div class="field"><label for="pick-note">${esc(t('houses.note'))}</label><textarea id="pick-note" rows="2" maxlength="500" dir="auto" data-pick-note>${esc(ps.note)}</textarea></div>
          ${!ps.due ? `<p class="muted small" style="margin:0 0 8px" data-send-due-hint>${esc(t(ps.duePast ? 'houses.duePast' : 'houses.dueNeeded'))}</p>` : ''}
          ${lateLine}
          ${done ? '' : `<div class="row" style="flex-wrap:wrap;gap:10px;align-items:center">
            <button class="btn btn-primary shrink" type="button" data-pick-go ${ps.busy || !house || noFiles || !ps.due ? 'disabled' : ''}>${esc(ps.busy ? t('houses.sending') : label)}</button>
            <span class="small send-msg" data-pick-msg>${ps.msg || ''}</span>
          </div>`}
        </div></fieldset></section>
        ${result}
      </div>`;
  }
  /** The comparison for each ticked piece (as the single send asks it), drawn when every answer is in. */
  function loadPickCompare(ps) {
    for (const id of ps.ids) {
      ps.cmps[id] = null;
      adminApi(`/api/admin/items/${encodeURIComponent(id)}/printers`)
        .then((r) => { ps.cmps[id] = r; })
        .catch(() => { ps.cmps[id] = { kinds: [], choices: [], others: [], failed: true }; })
        .finally(() => { if (panel.kind === 'pick' && pickSend === ps) drawPanel(true, true); });
    }
  }
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.pick !== undefined) {
      if (el.checked) pick.add(el.dataset.pick);
      else pick.delete(el.dataset.pick);
      renderPickBar();
      return;
    }
    const ps = pickSend;
    if (!ps || ps.done || !el.closest || !el.closest('#na-panel')) return;
    if (el.dataset.pickHouse !== undefined) {
      ps.houseId = el.value;
      const h = findHouse(el.value);
      if (h) ps.channel = 'whatsapp'; // (#329 R3b: several pieces go by WhatsApp, whatever the place prefers)
      for (const i of ps.items) { const tk = takesTicks(i, null, h); if (tk) ps.formats[i.id] = tk; } // (#352: the files it takes)
    } else if (el.dataset.pickChannel !== undefined) ps.channel = el.value === 'email' ? 'whatsapp' : el.value;
    else if (el.dataset.pickFormat !== undefined) {
      const set = ps.formats[el.dataset.pickFormat];
      if (!set) return;
      if (el.checked) set.add(el.value);
      else set.delete(el.value);
    } else if (el.dataset.pickDue !== undefined) {
      const v = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : '';
      if (v) ps.duePast = v < ymd(new Date());
      ps.due = v && !ps.duePast ? v : '';
    } else if (el.dataset.pickSample !== undefined) ps.needsSample = el.checked;
    else return;
    ps.msg = '';
    drawPanel(true, true);
  });
  document.addEventListener('input', (e) => {
    if (pickSend && e.target.dataset && e.target.dataset.pickNote !== undefined) pickSend.note = e.target.value;
  });
  document.addEventListener('click', async (e) => {
    if (e.target.closest('[data-pick-clear]')) { pick.clear(); rerenderQueue(); return; }
    const open = e.target.closest('[data-pick-send]');
    if (open) {
      if (open.disabled) return;
      const items = pickedNow();
      if (!items.length) return;
      open.disabled = true;
      try {
        if (!housesData) housesData = await adminApi('/api/admin/houses').catch(() => null);
        // (One ticked, or a blanks case not drawn for several: today's single send, for the first ticked piece.)
        // (#286 S1: the panel's copy in ascending order number; the single send keeps the list's first, the one due first.)
        const sorted = byOrderNo(items);
        const slip = items.length > 1 ? await pickSlipMode(sorted.map((i) => i.id)) : { mode: 'single' };
        if (slip.mode === 'single') {
          sendOpen.add(items[0].id);
          // (#329 R2: opened alone while others are ticked: the panel says why and what to do next.)
          pickAlone = items.length > 1 ? items[0].id : '';
          openPanel('job', items[0].id, open);
          return;
        }
        if (window.AdminWarehouseSend) AdminWarehouseSend.forget(PICK_KEY);
        pickSend = {
          ids: sorted.map((i) => i.id), items: sorted, mode: slip.mode, slip: slip.data || null, houseId: '', channel: 'whatsapp',
          formats: Object.fromEntries(sorted.map((i) => [i.id, sendDefaults(i).formats])), due: '', duePast: false,
          needsSample: sorted.some((i) => i.sample), note: '', busy: false, msg: '', cmps: {}, done: null,
        };
        loadPickCompare(pickSend);
        openPanel('pick', PICK_KEY, open);
      } finally {
        open.disabled = false;
      }
      return;
    }
    const go = e.target.closest('[data-pick-go]');
    if (!go || go.disabled) return;
    const ps = pickSend;
    if (!ps || ps.busy || ps.done) return;
    const house = findHouse(ps.houseId);
    let slipBody = {};
    try { slipBody = ps.mode === 'slip' ? AdminWarehouseSend.body(PICK_KEY) : {}; } catch (err) { ps.msg = `<span style="color:var(--danger, #c0392b)">${esc(err.message)}</span>`; drawPanel(true, true); return; }
    // Open the WhatsApp window now (browsers block it after waiting for the server).
    const win = ps.channel === 'whatsapp' ? window.open('about:blank', '_blank') : null;
    ps.busy = true;
    ps.msg = '';
    drawPanel(true, true);
    try {
      const r = await adminApi('/api/admin/items/send-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang },
        body: JSON.stringify({
          pieces: ps.items.map((i) => ({ itemId: i.id, formats: [...ps.formats[i.id]].filter((f) => sendFormats(i).includes(f)) })),
          houseId: ps.houseId, channel: ps.channel, due: ps.due, note: ps.note, needsSample: ps.needsSample, ...slipBody,
        }),
      });
      if (ps.mode === 'slip') AdminWarehouseSend.after(PICK_KEY, r);
      if (win) { win.opener = null; win.location.href = r.whatsappUrl; }
      ps.done = { url: r.whatsappUrl, house: house ? house.name : (r.house || {}).name || '', due: r.due, n: r.pieces, orders: [...new Set(ps.items.map((i) => i.orderNumber))] };
      for (const i of ps.items) pick.delete(i.id);
      refresh();
    } catch (err) {
      if (win) win.close();
      ps.msg = `<span style="color:var(--danger, #c0392b)">${esc(err.message)}</span>`;
    } finally {
      ps.busy = false;
      if (panel.kind === 'pick') drawPanel(true, true);
      rerenderQueue();
    }
  });

  const rerenderQueue = () => lastQueue && renderQueue(lastQueue);
  const itemById = (id) => lastQueue && [...lastQueue.printing, ...lastQueue.waiting, ...(lastQueue.back || []), ...lastQueue.toShip].find((i) => i.id === id);
  /** An item of any order loaded in the dashboard (a past one too), else from the work lists. */
  const anyItem = (id) => {
    for (const o of [...(lastOrders || []), ...orderCache.values()]) { const it = (o.items || []).find((i) => i.id === id); if (it) return it; }
    return itemById(id) || null;
  };
  document.addEventListener('click', async (e) => {
    const go = e.target.closest('[data-go-tab]');
    if (go) { document.querySelector(`[data-tab="${go.dataset.goTab}"]`).click(); return; }
    // wh: a production card's warehouse button («اصرف ٢» / «اصرف برضه» / «استخدم الجاهزة»), then the list again.
    const whb = whOut && window.AdminWarehouseOut && !e.target.closest('#wh-root') ? e.target.closest('[data-wh-out-issue], [data-wh-out-ready]') : null; // wh:
    if (whb) { // wh:
      if (whb.disabled) return; // wh:
      whb.disabled = true; // wh:
      try { if (await AdminWarehouseOut.click(e, whOut)) await refresh(); } finally { whb.disabled = false; } // wh:
      return; // wh:
    } // wh:
    // wh: the hand-over slip for this job, opened in «المخزن» → «الورش» with the place and the day of the send form.
    const whs = e.target.closest('[data-wh-slip]'); // wh:
    if (whs && window.AdminWarehouseWs) { // wh:
      const wst = sendState[whs.dataset.whSlip] || {}; // wh:
      const { item: wit, job: wjob } = sendTarget(whs.dataset.whSlip); // wh:
      if (wit) await AdminWarehouseWs.handover({ itemId: wit.id, partyId: wst.houseId || '', jobId: wjob ? wjob.id : null, due: wst.due || '' }); // wh:
      return; // wh:
    } // wh:
    const tog = e.target.closest('[data-send-toggle]');
    if (tog) {
      const id = tog.dataset.sendToggle;
      const inCard = Boolean(tog.closest('#na-panel'));
      // (From a row: the job card opens with the form in it, QA #67; in the card, the button folds it.)
      if (sendOpen.has(id) && inCard) sendOpen.delete(id);
      else { sendOpen.add(id); if (!housesData) housesData = await adminApi('/api/admin/houses').catch(() => null); }
      if (!inCard) openPanel('job', id.split('~')[0], tog);
      else rerenderQueue();
      if (sendOpen.has(id)) { const f = document.querySelector(`#na-panel [data-send-panel="${CSS.escape(id)}"], #na-panel .send-panel`); if (f) f.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    // «ابعت تاني»: asked first, then the form is ready to send again (a corrected file, another place).
    const again = e.target.closest('[data-send-again]');
    if (again) {
      const ast = sendState[again.dataset.sendAgain];
      if (!ast) return;
      const ok = await askForm({ title: t('houses.sendAgainAsk'), ok: t('houses.sendAgain'), fields: [] }).catch(() => null);
      if (!ok) return;
      ast.sent = false;
      ast.msg = '';
      if (window.AdminWarehouseSend) AdminWarehouseSend.forget(again.dataset.sendAgain); // wh: asked again: what is left to hand over
      rerenderQueue();
      if (panel.kind === 'job') drawPanel(true);
      return;
    }
    const btn = e.target.closest('[data-send-go]');
    if (!btn) return;
    const id = btn.dataset.sendGo;
    const st = sendState[id];
    const { item, job } = sendTarget(id);
    if (!st || !item || st.busy) return;
    // Open the WhatsApp window now (browsers block it after waiting for the server).
    const win = st.channel === 'whatsapp' ? window.open('about:blank', '_blank') : null;
    st.busy = true;
    st.msg = '';
    rerenderQueue();
    try {
      const r = await adminApi(`/api/admin/items/${encodeURIComponent(item.id)}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang },
        body: JSON.stringify({ houseId: st.houseId, channel: st.channel, formats: [...st.formats].filter((f) => sendFormats(item, job).includes(f)), note: st.note, ...(job ? { jobId: job.id } : {}), ...(!['printed', 'shipped'].includes(item.status) ? { due: st.due, needsSample: st.needsSample, ...(sendWithBody(item, job, st).length ? { with: sendWithBody(item, job, st) } : {}), ...(window.AdminWarehouseSend ? AdminWarehouseSend.body(id) : {}) } : {}) }), // wh: the blanks' slip
      });
      if (window.AdminWarehouseSend) AdminWarehouseSend.after(id, r); // wh: the slip made with the send (or why not)
      item.sends = r.item.sends;
      item.house = r.item.house;
      item.plan = r.item.plan;
      // (#123 2.1: sent, the form says so and «إرسال» is gone: a second press sent it again.)
      st.sent = true;
      const house = findHouse(st.houseId);
      if (r.whatsappUrl) {
        if (win) { win.opener = null; win.location.href = r.whatsappUrl; }
        st.msg = `<span style="color:var(--ok);font-weight:600">${tIsolated('houses.sentWhatsApp', {}, { house: house ? house.name : '' })}</span> <a class="btn btn-sm" href="${esc(r.whatsappUrl)}" target="_blank" rel="noopener">${esc(t('houses.openWhatsApp'))}</a>`;
      } else {
        st.msg = `<span style="color:var(--ok);font-weight:600">${tIsolated('houses.sentEmail', {}, { house: house ? house.name : '' })}</span>`;
        toast(t('houses.sentEmail', { house: house ? house.name : '' }));
      }
    } catch (err) {
      if (win) win.close();
      st.msg = `<span style="color:var(--danger, #c0392b)">${esc(err.message)}</span>`;
    } finally {
      st.busy = false;
      rerenderQueue();
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    const id = el.dataset.sendHouse || el.dataset.sendChannel || el.dataset.sendFormat || el.dataset.sendDue || el.dataset.sendSample || el.dataset.sendWith;
    if (!id || !sendState[id]) return;
    const st = sendState[id];
    if (el.dataset.sendDue) {
      // (#123 2.2: a typed past day is refused here too, not taken and «متأخر» at once.)
      const v = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : '';
      // (An empty box after a refused day keeps saying why: the box is drawn again empty and its change comes again.)
      if (v) st.duePast = v < ymd(new Date());
      st.due = v && !st.duePast ? v : '';
    }
    else if (el.dataset.sendSample) st.needsSample = el.checked;
    else if (el.dataset.sendWith) { const i = Number(el.value) || 0; st.withN = el.checked ? i + 1 : i; } // (#373: in order)
    else if (el.dataset.sendHouse) {
      st.houseId = el.value;
      const h = findHouse(el.value);
      if (h) st.channel = h.prefer;
      const tg = sendTarget(id);
      const tk = tg && tg.item ? takesTicks(tg.item, tg.job || null, h) : null;
      if (tk) st.formats = tk;
    } else if (el.dataset.sendChannel) st.channel = el.value;
    else if (el.checked) st.formats.add(el.value);
    else st.formats.delete(el.value);
    st.msg = '';
    rerenderQueue();
    // (A choice made, a day or a place: drawn at once even with the cursor still in that box, so «إرسال» is ready;
    // and where the person is in the card, not back at its top. QA #279 point 3.)
    if (panel.kind === 'job') drawPanel(true, true);
  });
  document.addEventListener('input', (e) => {
    const id = e.target.dataset && e.target.dataset.sendNote;
    if (id && sendState[id]) sendState[id].note = e.target.value;
  });

  // ---------- Printing houses tab ----------
  // WhatsApp needs a mobile number with its country code. The server checks it (src/dispatch.js
  // whatsappDigits); here the form says what's wrong with the usual mistakes.
  function waProblem(v) {
    const d = String(v || '').replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) & 0xf)).replace(/[^\d+]/g, '');
    if (!d) return '';
    if (/^(?:0|(?:\+|00)?200?)[2-9]\d{7,8}$/.test(d) && !/^(?:\+|00)?20?0?1[0125]\d{8}$/.test(d)) return 'landline'; // 02…, 03…, +20 2…
    if (/^[2-9]\d{6,9}$/.test(d)) return 'local'; // no country code
    return '';
  }
  /** A number saved before the check (e.g. 1001234567, 0225551234): wa.me can't open it. */
  const waSavedBad = (digits) => Boolean(digits) && (!/^[1-9]\d{7,14}$/.test(digits) || /^1[0125]\d{8}$/.test(digits) || (/^20/.test(digits) && !/^201[0125]\d{8}$/.test(digits)));
  // Printing houses in the approved redesign (QA #67, stage 5): the houses first, as rows; the add form behind its
  // button; "who prints each product" by group, one choice per group with single products set apart under
  // «استثناءات»; every change answers with a toast and «تراجع»; deleting asks in the page.
  const houseTyped = {}; // 'g:<group>' / 'p:<product>' -> the choice sent for Management's approval, shown until decided
  const houseOpen = new Set(); // the groups whose exceptions are open
  let houseFormOpen = false;
  const houseName = (id) => (findHouse(id) || {}).name || '';
  function renderHouses(d) {
    const edit = can('houses.edit');
    const v = AdminTools.view(d, houseTyped);
    const off = $('houses-email-off');
    off.hidden = d.email;
    off.innerHTML = d.email ? '' : `${esc(t('tl.h.emailOff'))} ${esc(t(role === 'owner' ? 'tl.h.emailOffMgmt' : 'tl.h.emailOffTeam'))}${role === 'owner' ? `<small>${esc(t('tl.h.emailOffDev'))}</small>` : ''}`;
    $('house-add').hidden = !edit || houseFormOpen;
    $('house-form').hidden = !houseFormOpen;
    $('house-n').textContent = POD.num(d.houses.length);
    const prods = (n) => AdminTools.products(n, POD.lang, POD.num);
    // (How many products each one makes: from the products' own lists, #143.)
    v.uses = (id) => Object.values(d.printers || {}).filter((l) => l.some((x) => x.houseId === id)).length;
    $('house-list').innerHTML = d.houses.length
      ? `<div class="na-list">${d.houses.map((h) => `
        <div class="na-row tl-plain house-row" data-house="${esc(h.id)}">
          <div class="tl-txt">
            <div class="tl-l1"><b>${line(h.name)}</b><span class="na-tag">${esc(t('tl.h.sentBy', { how: t(h.prefer === 'email' ? 'houses.byEmail' : 'houses.byWhatsApp') }))}</span><span class="na-tag${v.uses(h.id) ? ' blue' : ''}" data-house-uses>${esc(v.uses(h.id) ? t('tl.h.prints', { n: prods(v.uses(h.id)) }) : t('tl.h.noProducts'))}</span>${h.whatsapp && waSavedBad(h.whatsapp) ? `<span class="na-tag amber wa-bad-pill">${esc(t('houses.waCheck'))}</span>` : ''}</div>
            <small>${[h.whatsapp ? `${esc(t('houses.byWhatsApp'))} <bdi dir="ltr">+${esc(h.whatsapp)}</bdi>` : '', h.email ? `<bdi dir="ltr">${esc(h.email)}</bdi>` : ''].filter(Boolean).join(SEP())}</small>
            ${h.notes ? `<small>${line(h.notes)}</small>` : ''}
          </div>
          ${edit ? `<div class="na-acts">
            <button class="btn btn-sm" type="button" data-house-edit="${esc(h.id)}">${esc(t('houses.edit'))}</button>
            <button class="btn btn-sm na-danger" type="button" data-house-del="${esc(h.id)}">${esc(t('houses.delete'))}</button>
          </div>` : ''}
        </div>`).join('')}</div>`
      : `<div class="na-empty"><b>${esc(t('tl.h.empty'))}</b>${edit ? `<span>${esc(t('tl.h.emptyHelp'))}</span>` : ''}</div>`;
    // Who makes each product (#143, Management 1 Dec 2026): several printers / workshops per product, each with the
    // kinds of work it does for it (admin-printers.js).
    $('house-map-sec').hidden = false;
    AdminPrinters.render($('house-map'), d, {
      t, esc, tr, isolate, edit, api: adminApi, pending: sentForApproval,
      // (A list changed: each printer's «بتطبع … منتج» above follows.)
      changed: () => renderHouses(d),
      // (The product's page in «المنتجات».)
      openProduct: (id) => { if (window.AdminProducts && AdminProducts.preset) AdminProducts.preset({ id }); const b = document.querySelector('#na-nav [data-tab="products"]'); if (b) b.click(); },
    });
  }
  function houseFormShow(h = null) {
    houseFormOpen = true;
    $('house-form').reset();
    $('house-id').value = h ? h.id : '';
    $('house-name').value = h ? h.name : '';
    $('house-email').value = (h && h.email) || '';
    // A number saved before the check goes back without the "+", so saving turns it into a proper one (or says what's wrong).
    $('house-wa').value = h && h.whatsapp ? (waSavedBad(h.whatsapp) ? '' : '+') + h.whatsapp : '';
    $('house-prefer').value = h ? h.prefer : 'whatsapp';
    $('house-notes').value = (h && h.notes) || '';
    document.querySelectorAll('[data-house-takes]').forEach((b) => { b.checked = Boolean(h && (h.takes || []).includes(b.value)); });
    $('house-form-title').textContent = t(h ? 'houses.editTitle' : 'houses.addTitle');
    houseMsg('');
    $('house-form').hidden = false;
    $('house-add').hidden = true;
    $('house-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('house-name').focus({ preventScroll: true });
  }
  function resetHouseForm() {
    houseFormOpen = false;
    $('house-form').reset();
    $('house-id').value = '';
    houseMsg('');
    $('house-form').hidden = true;
    $('house-add').hidden = !can('houses.edit');
  }
  function houseMsg(text) {
    $('house-msg').textContent = text;
    $('house-msg').hidden = !text;
  }
  $('house-add').addEventListener('click', () => houseFormShow());
  $('house-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('house-id').value;
    const body = { name: $('house-name').value, email: $('house-email').value, whatsapp: $('house-wa').value, prefer: $('house-prefer').value, notes: $('house-notes').value, takes: [...document.querySelectorAll('[data-house-takes]:checked')].map((b) => b.value) };
    if (!body.name.trim()) {
      houseMsg(t('tl.h.nameFirst'));
      $('house-name').focus();
      return;
    }
    const wa = waProblem(body.whatsapp);
    if (wa) {
      houseMsg(t(wa === 'landline' ? 'houses.waLandline' : 'houses.waLocal'));
      $('house-wa').focus();
      return;
    }
    $('house-save').disabled = true;
    try {
      const saved = await adminApi(id ? `/api/admin/houses/${encodeURIComponent(id)}` : '/api/admin/houses', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(body) });
      resetHouseForm();
      houseToast(t('tl.h.savedName', { name: isolate((saved && saved.name) || body.name.trim()) }));
      renderHouses((housesData = await adminApi('/api/admin/houses')));
    } catch (err) {
      if (sentForApproval(err)) resetHouseForm();
      else houseMsg(err.message);
    } finally {
      $('house-save').disabled = false;
    }
  });
  $('house-cancel').addEventListener('click', resetHouseForm);
  $('house-list').addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-house-edit]');
    const del = e.target.closest('[data-house-del]');
    const h = findHouse((ed || del || {}).dataset ? (ed || del).dataset.houseEdit || (ed || del).dataset.houseDel : '');
    if (!h) return;
    if (ed) return houseFormShow(h);
    // (The dashboard's own question, not the browser's box: it names the house and how many products lose it.)
    // (From the products' own lists, #143.)
    const n = Object.values(housesData.printers || {}).filter((l) => l.some((x) => x.houseId === h.id)).length;
    const text = n === 0 ? t('tl.h.delText0') : n === 1 ? t('tl.h.delText1') : t('tl.h.delText', { n: AdminTools.products(n, POD.lang, POD.num) });
    if ((await AdminCoupons.ask({ title: t('tl.h.delTitle', { name: isolate(h.name) }), text, ok: t('tl.h.delOk'), danger: true, cancel: t('houses.cancel') })) !== 'ok') return;
    try {
      await adminApi(`/api/admin/houses/${encodeURIComponent(h.id)}`, { method: 'DELETE' });
      if ($('house-id').value === h.id) resetHouseForm();
      renderHouses((housesData = await adminApi('/api/admin/houses')));
      houseToast(t('tl.h.deleted', { name: isolate(h.name) }));
    } catch (err) {
      if (!sentForApproval(err)) toast(err.message, 'error');
    }
  });
  /** Save one choice (a group's or a product's) and take the server's answer as the new state. */
  async function putHouse(kind, id, houseId) {
    const r = await adminApi(kind === 'g' ? '/api/admin/group-houses' : '/api/admin/product-houses', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(kind === 'g' ? { category: id, houseId: houseId || '' } : { productId: id, houseId: houseId || null }) });
    delete houseTyped[`${kind}:${id}`];
    Object.assign(housesData, { productHouses: r.productHouses, groupHouses: r.groupHouses, effective: r.effective });
    return r;
  }
  /** One message at a time on this screen: an older «تراجع» would put back a change made before the newest one. */
  function houseToast(text, undo = null) {
    document.querySelectorAll('#toast-root .toast').forEach((x) => x.remove());
    toast(text, null, undo);
  }
  const houseUndo = (steps) => ({
    label: t('tl.undo'),
    run: async () => {
      try {
        for (const [kind, id, houseId] of steps) await putHouse(kind, id, houseId);
        renderHouses(housesData);
        houseToast(t('tl.h.undone'));
      } catch (err) {
        renderHouses(housesData);
        if (!sentForApproval(err)) toast(err.message, 'error');
      }
    },
  });
  $('house-map').addEventListener('click', (e) => {
    const b = e.target.closest('[data-house-open]');
    if (!b) return;
    if (!houseOpen.delete(b.dataset.houseOpen)) houseOpen.add(b.dataset.houseOpen);
    renderHouses(housesData);
    const again = document.querySelector(`[data-house-open="${CSS.escape(b.dataset.houseOpen)}"]`);
    if (again) again.focus({ preventScroll: true });
  });
  $('house-map').addEventListener('change', async (e) => {
    const gid = e.target.dataset.mapGroup;
    const pid = e.target.dataset.mapProduct;
    if (!gid && !pid) return;
    const kind = gid ? 'g' : 'p';
    const id = gid || pid;
    const value = e.target.value;
    const before = AdminTools.view(housesData, houseTyped);
    const group = before.groups.find((g) => (gid ? g.id === gid : g.products.some((p) => p.id === pid)));
    try {
      if (gid) {
        const was = group.house;
        const r = await putHouse('g', gid, value);
        const now = AdminTools.view(housesData, houseTyped).groups.find((g) => g.id === gid);
        const follow = now.products.length - now.exceptions;
        const kept = now.exceptions === 0 ? '' : ` ${now.exceptions === 1 ? t('tl.h.toastKept1') : t('tl.h.toastKept', { x: AdminTools.exceptions(now.exceptions, POD.lang, POD.num) })}`;
        const said = value
          ? (follow === 1 ? t('tl.h.toastGroup1', { group: tr(group.name), house: isolate(houseName(value)) }) : t('tl.h.toastGroup', { group: tr(group.name), n: AdminTools.products(follow, POD.lang, POD.num), house: isolate(houseName(value)) })) + kept
          : t('tl.h.toastGroupNone', { group: tr(group.name) }) + kept;
        // (Undo: the group back, then the products that had been set apart to the new house and so followed it.)
        houseToast(said, houseUndo([['g', gid, was], ...(r.dropped || []).map((x) => ['p', x.productId, x.houseId])]));
      } else {
        const p = group.products.find((x) => x.id === pid);
        await putHouse('p', pid, value);
        const name = tr(p.name);
        houseToast(!value ? t('tl.h.toastPBack', { product: name }) : value === AdminTools.NONE ? t('tl.h.toastPNone', { product: name }) : t('tl.h.toastP', { product: name, house: isolate(houseName(value)) }), houseUndo([['p', pid, p.own]]));
      }
    } catch (err) {
      if (sentForApproval(err)) houseTyped[`${kind}:${id}`] = value;
      else toast(err.message, 'error');
    }
    renderHouses(housesData);
    // (The list was drawn again: the box just changed keeps the keyboard's place.)
    const again = document.querySelector(gid ? `[data-map-group="${CSS.escape(gid)}"]` : `[data-map-product="${CSS.escape(pid)}"]`);
    if (again) again.focus({ preventScroll: true });
  });

  /** The customer's design (all sides / book pages) as one PDF, to check or send them. */
  function previewFile(item) {
    const s = item.sides[0];
    if (!s || !s.printUrl || !can('files') || item.kind === 'blank') return '';
    return `
      <div class="print-files-block">
        <div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('admin.customerPreview'))}</div>
        <div class="print-files"><button class="btn btn-sm" data-download="${esc(s.printUrl)}?format=preview-pdf">⬇ ${esc(t('fmt.preview-pdf'))}</button>${item.pattern ? `<button class="btn btn-sm" data-download="${esc(s.printUrl)}?format=repeat">⬇ ${esc(t('fmt.repeat'))}</button>` : ''}</div>
      </div>`;
  }
  // Big picture when the mouse is over a thumbnail (all sides of the item).
  function zoomAttr(item) {
    return `data-zoom="${esc(JSON.stringify(item.sides.map((s) => s.previewUrl).filter(Boolean)))}"`; // ed: raised gloss (#306): a gloss layer has no picture (previewUrl null)
  }

  /**
   * What kind of job it is, now the buttons say "Start" and "Done" for all (owner's yes, 29 Nov: QA #4): print,
   * engraving, laser cut, CNC or embroidery, so the team still sees which machine it goes to.
   */
  function procTag(item) {
    if (item.kind === 'blank') return '';
    const p = item.method === 'embroidery' || item.process === 'embroidery' ? 'embroidery' : ['engrave', 'lasercut', 'cnc'].includes(item.process) ? item.process : 'print';
    return ` <span class="pill proc-tag proc-${p}">${esc(t('proc.' + p))}</span>`;
  }
  // ---------- Keeping an order's items together (owner's design, 28 Nov: QA #42) ----------
  /** The order's progress and its shelf, beside the status on every row. */
  function orderTag(item) {
    // (Finished: «قطعة واحدة: جاهز», not "ships when finished". QA #68.)
    if (!item.of || item.of === 1) return ` <span class="pill ord-tag${item.status === 'printed' ? ' is-complete' : ''}">${esc(t(item.status === 'printed' ? 'gather.singleReady' : 'gather.single'))}</span>`;
    const parts = [t('gather.tag', { n: POD.orderNo(item.orderNumber), done: POD.num(item.done || 0), of: POD.num(item.of) })];
    if (item.shelf) parts.push(t('gather.shelf', { n: POD.num(item.shelf) }));
    return ` <span class="pill ord-tag${item.done === item.of ? ' is-complete' : ''}">${esc(parts.join(SEP()))}</span>`;
  }
  const daysSince = (iso) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 864e5));
  /** ed: raised gloss (#306)
   * The return check's gloss lines (#306, research point 10): for an item with gloss sides, one muted line saying what to look at
   * (exactly in place within 0.2 mm, no cracks on the fold, no gloss on the cut edges, pieces not stuck together), and a second
   * one, "put a sheet between the pieces", when the piece folds (the stored gloss layer says `folds`, from the product's gloss
   * data: no product id here) or any gloss side covers more than 30% (the side's stored coveragePct). Returns '' for any other
   * item. Plain lines, no control.
   */
  function glossCheckLines(item) { // ed: raised gloss (#306)
    const masks = (item.sides || []).filter((sd) => sd && sd.process === 'finish'); // ed: #340: finish layers (was 'spot-uv')
    if (!masks.length) return ''; // ed: raised gloss (#306)
    const limit = 30; // ed: raised gloss (#306): the same number as SETTINGS.coverageWarnPct in public/js/gloss-rules.js (the dashboard page does not load that file)
    const sheets = masks.some((sd) => sd.folds || Number(sd.coveragePct) > limit); // ed: raised gloss (#306)
    return `<div class="muted small">${esc(t('house.glossCheck'))}</div>${sheets ? `<div class="muted small">${esc(t('house.glossSheets'))}</div>` : ''}`; // ed: raised gloss (#306)
  } // ed: raised gloss (#306): new function
  /**
   * #340 F3 (part g): the check when it comes back, a card first in the job card's body (it replaces the gloss lines in the head):
   * the count, the printing (not on the black card), one row per pass in the order of work (the mask's small picture to hold the
   * piece against, the pass as the title, what to look at under it, a foil's colour in words), then the plain lines: the cut edges,
   * the fold on a folder, the real black card, and the packing line when a finish covers a lot or the piece folds. No ticks: one
   * «سليمة ✓» says all of it. A plan's step: one card per job that is back, its heading naming the step, only what that step did
   * (the edges and packing on the last step's), and a link to the step's buttons. '' when nothing with finishes is back.
   */
  function finCheckCards(item) {
    const fj = item.finishJob;
    if (!fj) return '';
    const plan = planOf(item);
    if (!plan) return item.house && item.house.state === 'back' ? finCheckCard(item, { passes: fj.order.filter((x) => x.kind === 'pass').map((x) => x.pass), print: !fj.black, last: true }) : '';
    return plan.jobs.filter((j) => !j.done && j.house && j.house.state === 'back').map((j) => {
      const st = plan.steps.find((x) => x.id === j.step);
      const n = plan.steps.indexOf(st) + 1;
      const passes = fj.order.filter((x) => x.kind === 'pass' && (st.sides || []).some((sid) => String(sid).startsWith(`fin-${x.pass}-`))).map((x) => x.pass);
      const print = !fj.black && (st.sides || []).some((sid) => !String(sid).startsWith('fin-'));
      return passes.length || print ? finCheckCard(item, { passes, print, last: n === plan.steps.length, step: n, jobId: j.id }) : '';
    }).join('');
  }
  function finCheckCard(item, { passes, print, last, step = 0, jobId = '' }) {
    const fj = item.finishJob;
    const fold = item.productId === 'folders';
    const row = (body) => `<li>${body}</li>`;
    const passRow = (pass) => {
      const x = fj.order.find((o) => o.pass === pass) || {};
      const files = fj.files.filter((f) => f.pass === pass);
      const name = tr(x.name);
      const [kind, colour] = String(pass).split('-');
      const colourWord = colour ? (hasStr(`fin.fp.foil.${colour}`) ? t(`fin.fp.foil.${colour}`) : colour) : '';
      const words = kind === 'raisedgloss' ? t('house.finCheck.raisedgloss', { mm: POD.num(0.2) }) : hasStr(`house.finCheck.${kind}`) ? t(`house.finCheck.${kind}`, { colour: POD.lang === 'ar' ? colourWord : colourWord.toLowerCase() }) : '';
      const urls = files.map((f) => `${f.printUrl}?format=png`);
      const thumb = urls.length ? `<button type="button" class="pass-thumb" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="0" data-zoom-title="${esc(name)}" aria-label="${esc(t('house.finCheck.thumb', { name }))}"><img src="${esc(urls[0])}" alt="" loading="lazy" onerror="this.hidden=true"></button>` : '<span class="pass-thumb" aria-hidden="true"></span>';
      return `<li class="fin-check-pass" data-fin-check-pass="${esc(pass)}">${thumb}<span class="pl-body"><b>${esc(name)}</b><span class="small">${esc(words)}</span></span></li>`;
    };
    const big = fj.files.some((f) => typeof f.cover === 'number' && f.cover > 30);
    const lines = [
      row(esc(t('house.finCheck.count', { qty: countText(item) }))),
      print ? row(esc(t('house.finCheck.print'))) : '',
      ...passes.map(passRow),
      last ? row(esc(t('house.finCheck.edges'))) : '',
      last && fold ? row(esc(t('house.finCheck.fold'))) : '',
      last && fj.black ? row(esc(t('house.finCheck.black'))) : '',
      last && (big || fold) ? row(esc(t('house.finSheets'))) : '',
    ].filter(Boolean).join('');
    return `<section class="na-card fin-check" data-fin-check${jobId ? `="${esc(jobId)}"` : ''}><h3>${esc(step ? t('house.finCheck.titleStep', { n: POD.num(step) }) : t('house.finCheck.title'))}</h3>
      <ul class="fin-check-lines">${lines}</ul>${step ? `<button type="button" class="link-btn" data-fin-tostep="${esc(jobId)}">${esc(t('house.finCheck.toStep', { n: POD.num(step) }))}</button>` : ''}</section>`;
  }
  /** At an outside printing house: away since when, or back and waiting for its check. */
  /** #337: the remade pieces' words («أسود M ×١») and how many of the item's pieces, or null for a whole-item remake. */
  function redoPiecesInfo(item) {
    const r = item && item.redo;
    if (!r || !Array.isArray(r.piecesView) || !r.piecesView.length || !window.AskPieces) return null;
    const n = r.piecesView.reduce((s2, l) => s2 + (Number(l.qty) || 0), 0);
    const of = (item.pieceLines || r.piecesView).reduce((s2, l) => s2 + (Number(l.of) || 0), 0);
    const packs = r.piecesView.every((l) => l.pack);
    return { n, of, packs, list: AskPieces.listText(r.piecesView), lines: r.piecesView };
  }
  /**
   * The queue row's amber words for a remake: «يتعاد: أسود M ×١ من ٥»; #337 R2: «يتعاد: اسمين من ٦٠ (منى سامي، يوسف عادل)» /
   * «يتعاد: صورتين من ٣٦ (٧، ١٢)», the first 3 then «و{n} كمان». Null: the whole item (today's «يتعاد»).
   */
  function redoRowWords(item) {
    const r = item && item.redo;
    if (r && window.AskPieces && AskPieces.counted && (Array.isArray(r.rows) && r.rows.length)) {
      return t('remake.rowTicks', { pieces: AskPieces.counted(r.rows.length, 'names'), of: POD.num((item.merge && item.merge.count) || r.rows.length), list: AskPieces.namesList(r.rows, 3) });
    }
    if (r && window.AskPieces && AskPieces.counted && Array.isArray(r.prints) && r.prints.length) {
      const nums = r.prints.slice(0, 3).map((x) => POD.num(x.n)).join(POD.lang === 'ar' ? '، ' : ', ') + (r.prints.length > 3 ? `${POD.lang === 'ar' ? ' ' : ', '}${t('ticks.andMore', { n: POD.num(r.prints.length - 3) })}` : '');
      return t('remake.rowTicks', { pieces: AskPieces.counted(r.prints.length, 'photos'), of: POD.num((item.photos || []).length || r.prints.length), list: nums });
    }
    const pi = redoPiecesInfo(item);
    return pi ? t('remake.row', { list: pi.list, of: POD.num(pi.of) }) : null;
  }
  /**
   * #337 (part 9): the remake band on the check card: «إعادة: افحص القطعة دي بس», the pieces, the reason, who pays (no amount),
   * where it came from and, from the second remake, its number. A first making: none.
   */
  function redoBand(item) {
    const r = item && item.redo;
    if (!r || !item.house || item.house.state !== 'back') return '';
    let info = redoPiecesInfo(item);
    let n = info ? info.n : 0;
    let title = info ? t(`remake.check.${AskPieces.form(n)}`, { n: POD.num(n) }) : t('remake.check.one');
    // (#337 R2: «إعادة: افحص الاسمين دول بس», «الأسماء: …» / «الصور: ٧، ١٢», the first 10.)
    if (window.AskPieces && AskPieces.counted && ((r.rows && r.rows.length) || (r.prints && r.prints.length))) {
      const names = Boolean(r.rows && r.rows.length);
      n = names ? r.rows.length : r.prints.length;
      title = t(`ticks.${names ? 'checkNames' : 'checkPhotos'}.${AskPieces.form(n)}`, { n: POD.num(n) });
      const list = names ? AskPieces.namesList(r.rows, 10) : r.prints.slice(0, 10).map((x) => POD.num(x.n) + (x.copies > 1 ? ` (${AskPieces.counted(x.copies, 'copies')})` : '')).join(POD.lang === 'ar' ? '، ' : ', ') + (r.prints.length > 10 ? ` ${t('ticks.andMore', { n: POD.num(r.prints.length - 10) })}` : '');
      info = { list: t(names ? 'ticks.namesLabel' : 'ticks.photosLabel', { list }), of: names ? (item.merge && item.merge.count) || n : (item.copies || n) };
    }
    const pills = [
      `<span class="pill rm-pill">${esc(r.pays === 'us' ? t('remake.pays.us') : t('remake.pays.house', { house: r.houseName || t('house.paysHouseAny') }))}</span>`,
      `<span class="pill rm-pill">${esc(t(r.src === 'customer' || r.after ? 'remake.src.customer' : 'remake.src.check'))}</span>`,
      item.redoCount > 1 ? `<span class="pill rm-pill">${esc(t('remake.nth', { n: POD.num(item.redoCount) }))}</span>` : '',
    ].join('');
    return `<div class="na-note rm-band"><b>${esc(title)}</b>${info ? `<div><bdi dir="auto">${esc(info.list)}</bdi></div>` : ''}<div class="small">${esc(t('remake.why', { reason: '' }).trim())} <bdi dir="auto">${esc(redoWhy(r))}</bdi></div><div class="rm-pills">${pills}</div>${info ? `<div class="muted small">${esc(t('remake.ofTotal', { pieces: piecesText(info.of) }))}</div>` : ''}</div>`;
  }
  function houseLine(item) {
    const h = item.house;
    // To be made again: it came back from a printing house with a problem (QA #66).
    // (#337: by piece, «يتعاد: أسود M ×١ من ٢٣».)
    if (!h && item.redo && item.status === 'queued') { return `<div class="house-line"><span class="pill pay-check">${esc(redoRowWords(item) || t('house.toRedo'))}</span> <span class="muted small"><bdi>${esc(item.redo.houseName || '')}</bdi>${SEP()}<bdi dir="auto">${esc(redoWhy(item.redo))}</bdi></span></div>`; }
    if (!h) return '';
    if (h.state === 'back') return `<div class="house-line"><span class="pill pay-check">${esc(t('house.back'))}</span>${item.finishJob ? '' : glossCheckLines(item)}</div>${redoBand(item)}`; // (#340 F3 g: with finishes, the check is a card first in the body) // ed: raised gloss (#306): what to check on the gloss when it is back (#337: the remake band)
    const d = daysSince(h.at);
    // (As approved, QA #68: the days out as a tag, and one line «مطبعة النور، اتبعت ٢٦ نوفمبر».)
    // («عند المطابع والورش»: where it is there, the agreed day, late, waiting for its sample; the screen has the rest.)
    const step = h.step && h.step !== 'sent' ? ` <span class="pill house-step">${esc(t(`house.step.${h.step}`))}</span>` : '';
    const late = h.due && h.step !== 'ready' && h.due < ymd(new Date());
    const due = h.due ? ` <span class="pill ${late ? 'late-pill' : 'house-due'}">${esc(t(late ? 'house.lateBy' : 'house.dueOn', { date: day(h.due) }))}</span>` : '';
    const sample = h.needsSample && !(h.sample && h.sample.ok) ? ` <span class="pill pay-check">${esc(t('house.waitsSample'))}</span>` : '';
    return `<div class="house-line"><span class="pill house-away">${esc(t('house.away'))}</span>${step} <span class="pill house-days">${esc(d ? POD.plural('house.outFor', d) : t('house.outToday'))}</span>${due}${sample} <span class="muted small">${esc(t('house.sentOn', { house: h.houseName || '', date: POD.date(h.at) }))}</span> <button type="button" class="tl-linkish" data-go-tab="housejobs">${esc(t('house.track'))}</button></div>`;
  }
  /** The job's state: at a printing house, its own tag instead of «في الانتظار» (QA #68); else its status. */
  const jobPill = (item) => (item.house ? '' : pill(item.status));
  /** Past the day it should arrive by, and not shipped: marked on the row too, not only counted at the top (QA #68). */
  function latePill(item) {
    const d = deliveryOf(item);
    if (!(d && d.by && String(d.by).slice(0, 10) < ymd(new Date()) && item.status !== 'shipped')) return '';
    // (Production filtered to the late work: the day it was due, said on the row.)
    return ` <span class="pill late-pill">${esc(qFilter === 'late' ? t('q.lateBy', { date: day(String(d.by).slice(0, 10)) }) : t('admin.now.late'))}</span>`;
  }
  /**
   * A job's one main step (no printing in house, Management 3 Dec 2026, #240): not sent yet → «إرسال للمطبعة/الورشة»
   * (on the card «خطة شغل» beside it); at a printer or workshop → «استلمناها»; back → «سليمة ✓» / «فيه مشكلة: يتعاد»;
   * a plan → its own cells, then «خلص» when every job is back. A plain item is made by nobody: «جاهز للتغليف ✓».
   * There is no «ابدأ» / «خلص» of our own any more.
   */
  function mainActions(item, inCard) {
    const sz = inCard ? '' : 'btn-sm';
    if (item.plan) return item.plan.done ? `<button class="btn ${sz} btn-primary" type="button" data-item="${item.id}" data-status="printed">${esc(t('plan.finish'))}</button>` : '';
    if (item.house) return houseButtons(item, false);
    if (!can('production')) return '';
    if (item.kind === 'blank') return `<button class="btn ${sz} btn-primary" type="button" data-item="${item.id}" data-status="printed">${esc(t('admin.readyToPack'))}</button>`;
    return `<button class="btn ${sz} btn-primary" data-send-toggle="${item.id}" type="button">📤 ${esc(t('houses.send'))}</button>${inCard ? `<button type="button" class="btn" data-plan-edit="${esc(item.id)}" data-plan-mode="${planPieces(item) > 1 ? 'split' : 'step'}">✂ ${esc(t('plan.title'))}</button>` : ''}`;
  }
  /** Its buttons, in place of the usual next step: "It came back", then "Checked: finished" or "Problem: redo it". */
  function houseButtons(item, big) {
    const sz = big ? 'btn-lg' : 'btn-sm';
    if (!can('production')) return '';
    if (item.house.state === 'back') return `<button class="btn ${sz} btn-primary" data-item="${item.id}" data-status="printed">${esc(t('house.checkedOk'))}</button><button class="btn ${sz}" data-item="${item.id}" data-status="queued" data-redo="1">${esc(t('house.redo'))}</button>`;
    // (While its sample isn't fine yet the server refuses «استلمناها»: greyed out with the reason, as on «عند المطابع والورش».)
    const h = item.house;
    if (h && h.needsSample && !(h.sample && h.sample.ok)) return `<button class="btn ${sz}" data-house-back="${item.id}" disabled title="${esc(t('house.sampleFirst'))}">${esc(t('house.cameBack'))}</button> <span class="muted small">${esc(t('house.sampleFirst'))}</span> <button type="button" class="tl-linkish" data-go-tab="housejobs">${esc(t('house.track'))}</button>`;
    return `<button class="btn ${sz} btn-primary" data-house-back="${item.id}">${esc(t('house.cameBack'))}</button>`;
  }
  /** "Classic T-Shirt is finished. Put it on Shelf 7. Order POD-1007 is complete: 3 of 3, pack it." */
  function finishedText(item, f) {
    const name = tr(item.productName);
    const n = POD.orderNo(item.orderNumber);
    if (f.of === 1) return t('gather.doneSingle', { name, n });
    if (!f.shelf) return t('gather.doneNoShelf', { name, n });
    if (f.complete) return t('gather.doneComplete', { name, shelf: POD.num(f.shelf), n, done: POD.num(f.done), of: POD.num(f.of) });
    return t('gather.donePart', { name, shelf: POD.num(f.shelf), n, done: POD.num(f.done), of: POD.num(f.of) });
  }
  /** One order in "Gather and ship": complete (green, one ship button) or waiting for an item (amber, no button). */
  function gatherCard(g) {
    const c = g.customer || {};
    const d = g.delivery || {};
    const single = g.of === 1;
    const shelf = g.shelf ? ` <span class="pill gather-shelf">${esc(t('gather.shelf', { n: POD.num(g.shelf) }))}</span>` : g.shelfWanted ? ` <span class="pill pay-check">${esc(t('gather.noShelf'))}</span>` : '';
    const state = single ? t(g.complete ? 'gather.singleReady' : 'gather.single') : g.complete ? t('gather.complete', { done: POD.num(g.done), of: POD.num(g.of) }) : t('gather.partial', { done: POD.num(g.done), of: POD.num(g.of) });
    const left = g.of - g.done;
    const days = daysSince(g.since);
    const waitText = g.complete ? '' : t(left === 1 ? 'gather.waitOne' : 'gather.waitMany', { items: POD.plural('gather.pieces', left), since: days ? POD.plural('gather.days', days) : t('gather.today') });
    const itemState = (x) => {
      if (x.status === 'printed') return `<span class="gather-ok-mark">${esc(t(single ? 'gather.finished' : 'gather.onShelf'))}</span>`;
      // (Which printing house and since when, on the waiting card too: QA #68.)
      if (x.house && x.house.state === 'away') return `<span class="gather-house"><span class="pill house-away">${esc(t('house.away'))}</span> <span class="muted small">${esc(t('house.sentOn', { house: x.house.houseName || '', date: POD.date(x.house.at) }))}</span></span>`;
      if (x.house && x.house.state === 'back') return `<span class="pill pay-check">${esc(t('house.back'))}</span>`;
      return pill(x.status);
    };
    const giftMark = ` <b class="gift-tag" data-gift-tag>${esc(t('gift.packLine'))}</b>`;
    const items = g.items.map((x) => `<li>${x.previewUrl ? `<img src="${esc(x.previewUrl)}" alt="" loading="lazy">` : ''}<span class="gather-item-name"><bdi>${esc(tr(x.productName))}</bdi>${colourSizeText(x).length ? ` <span class="muted small">${esc(colourSizeText(x).join(SEP()))}</span>` : ''}${packCount(x)}${x.gift ? giftMark : ''}</span>${itemState(x)}</li>`).join('')
      // (Gifts from stock go in the box too: listed so the packer does not forget them.)
      + (g.extras || []).map((x) => `<li><span class="gather-item-name"><bdi>${esc(x.name)}</bdi> <span class="muted small">${esc(extraQty(x))}</span>${giftMark}</span></li>`).join('');
    const when = d.by ? t(d.speed === 'express' ? 'gather.express' : 'gather.standard', { date: day(d.by) }) : '';
    return `<div class="card gather-card ${g.complete ? 'is-complete' : 'is-waiting'}" data-gather="${esc(g.orderId)}">
        <div class="gather-top"><strong>${esc(g.orderNumber)}</strong> <span class="gather-who"><bdi>${esc(c.name || '')}</bdi>${c.governorateName ? `${SEP()}${esc(tr(c.governorateName))}` : ''}</span> ${g.again ? '' : `<span class="pill ${g.complete ? 'gather-ok' : 'gather-wait'}">${esc(state)}</span>`}${shelf}${d.speed === 'express' ? ` <span class="pill dlv-express-pill">${esc(t('delivery.express'))}</span>` : ''}${waitText ? ` <span class="gather-wait-head small">${esc(waitText)}</span>` : ''}</div>
        ${g.again ? `<div class="small" data-gather-again><b>${esc(t('again.title'))}</b></div>` : ''}
        ${when ? `<div class="small muted">${esc(when)}</div>` : ''}
        <ul class="gather-items">${items}</ul>
        ${g.complete
    ? g.again ? `<div class="row gather-btns">${can('orders.work') ? `<button class="btn btn-primary" type="button" data-again-ship="${esc(g.items[0].id)}" data-order="${esc(g.orderId)}" data-name="${esc(tr(g.items[0].productName))}">${esc(t('again.ship'))}</button>` : ''}</div>`
    : `<div class="row gather-btns">${can('orders.work') ? `<button class="btn btn-primary" type="button" data-gather-ship="${esc(g.orderId)}" data-number="${esc(g.orderNumber)}">${esc(t('gather.ship'))}</button>` : ''}<button class="btn" type="button" data-pack="${esc(g.orderId)}">${esc(t('gather.packList'))}</button></div>`
    : `<p class="gather-wait-line small">${esc(t('gather.shipsWhenAll'))}</p>`}
      </div>`;
  }
  let lastGather = [];
  function renderGather(q, only) {
    lastGather = q.gather || [];
    const list = only || lastGather;
    const sh = q.shelves || {};
    $('shelves-info').innerHTML = sh.count ? `${esc(t('gather.shelvesUsed', { used: POD.num(sh.used || 0), count: POD.num(sh.count) }))}${role === 'owner' ? ` <button class="link-btn small" type="button" data-shelves-edit>${esc(t('gather.shelvesEdit'))}</button>` : ''}` : '';
    const notes = [];
    // All shelves taken: said at once, with the orders that have waited longest (their items free the shelves).
    if (sh.full) {
      const oldest = list.filter((g) => !g.complete && g.shelf).sort((a, b) => a.since.localeCompare(b.since)).slice(0, 5);
      notes.push(`<div class="notice shelves-full"><strong>${esc(t('gather.full', { count: POD.num(sh.count) }))}</strong>${sh.wanting ? ` ${esc(POD.plural('gather.wanting', sh.wanting))}` : ''}${oldest.length ? `<br>${esc(t('gather.oldest'))} ${oldest.map((g) => `<bdi>${esc(g.orderNumber)}</bdi> (${esc(t('gather.shelf', { n: POD.num(g.shelf) }))})`).join(SEP())}` : ''}</div>`);
    }
    for (const e of q.emptyShelves || []) {
      notes.push(`<div class="notice shelf-empty">${esc(t('gather.emptyCancelled', { shelf: POD.num(e.shelf), n: POD.orderNo(e.orderNumber) }))} ${can('production') ? `<button class="btn btn-sm" type="button" data-shelf-emptied="${esc(e.orderId)}">${esc(t('gather.emptied'))}</button>` : ''}</div>`);
    }
    $('gather-notes').innerHTML = notes.join('');
    $('to-ship').innerHTML = list.length ? list.map(gatherCard).join('') : `<p class="muted">${esc(t('admin.nothingToShip'))}</p>`;
  }
  /**
   * The packing list: the order, its shelf, the customer's name, phone and address, and each item as a tick. (#271: the
   * count is what goes in the box: the items and the gift extras, one tick each.)
   */
  function openPackList(g) {
    const c = g.customer || {};
    const dlg = document.createElement('dialog');
    dlg.className = 'pack-list';
    dlg.innerHTML = `<h2>${esc(t('gather.packTitle', { n: g.orderNumber }))}</h2>
      <p>${esc([g.shelf ? t('gather.shelf', { n: POD.num(g.shelf) }) : '', POD.plural('gather.pieces', g.items.reduce((n, x) => n + piecesOf(x), 0) + (g.extras || []).reduce((n, x) => n + Math.max(1, Number(x.qty) || 1), 0))].filter(Boolean).join(SEP()))}</p>
      <div class="pack-to">${address(c)}${c.phone ? `<br><bdi dir="ltr">${esc(c.phone)}</bdi>` : ''}</div>
      <ul class="pack-items">${g.items.map((x, i) => `<li><label class="check" for="pk-${i}"><input type="checkbox" id="pk-${i}"> <span><bdi>${esc(tr(x.productName))}</bdi>${colourSizeText(x).length ? ` <span class="muted small">${esc(colourSizeText(x).join(SEP()))}</span>` : ''}${packCount(x)}${x.gift ? ` <b class="gift-tag" data-gift-tag>${esc(t('gift.packLine'))}</b>` : ''}</span></label></li>`).join('')}${(g.extras || []).map((x, i) => `<li><label class="check" for="pkx-${i}"><input type="checkbox" id="pkx-${i}"> <span><bdi>${esc(x.name)}</bdi> <span class="muted small">${esc(extraQty(x))}</span> <b class="gift-tag" data-gift-tag>${esc(t('gift.packLine'))}</b></span></label></li>`).join('')}</ul>
      ${(g.giftMessages || []).length ? `<div class="pack-gift" data-pack-gift><b>${esc(t('gift.message'))}:</b>${g.giftMessages.map((m) => `<p><bdi dir="auto">${esc(m)}</bdi></p>`).join('')}</div>` : ''}
      ${(g.giftMessages || []).length ? `<div class="gift-card-print" aria-hidden="true"><h1>${esc(t('gift.cardTitle'))}</h1>${g.giftMessages.map((m) => `<p dir="auto">${esc(m)}</p>`).join('')}<div class="mark">ebda3.me</div></div>` : ''}
      <div class="row pack-btns"><button class="btn btn-primary" type="button" data-pack-print>${esc(t('gather.packPrint'))}</button>${(g.giftMessages || []).length ? `<button class="btn" type="button" data-gift-card>${esc(t('gift.printCard'))}</button>` : ''}<button class="btn" type="button" data-pack-close>${esc(t('acc.close'))}</button></div>`;
    document.body.appendChild(dlg);
    const done = () => { dlg.close(); dlg.remove(); document.body.classList.remove('printing-pack', 'printing-gift-card'); };
    dlg.querySelector('[data-pack-close]').addEventListener('click', done);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(); });
    dlg.querySelector('[data-pack-print]').addEventListener('click', () => {
      document.body.classList.remove('printing-gift-card');
      document.body.classList.add('printing-pack');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-pack'), 500);
    });
    // The gift card that goes in the box: the message on a card of its own, printed without the list.
    const card = dlg.querySelector('[data-gift-card]');
    if (card) card.addEventListener('click', () => {
      document.body.classList.remove('printing-pack');
      document.body.classList.add('printing-gift-card');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-gift-card'), 500);
    });
    dlg.showModal();
  }
  document.addEventListener('click', async (e) => {
    const ship = e.target.closest('[data-gather-ship]');
    if (ship) return void openShipping(ship.dataset.gatherShip, ship);
    const pk = e.target.closest('[data-pack]');
    if (pk) { const g = lastGather.find((x) => x.orderId === pk.dataset.pack); if (g) openPackList(g); return; }
    const em = e.target.closest('[data-shelf-emptied]');
    const hb = e.target.closest('[data-house-back]');
    const se = e.target.closest('[data-shelves-edit]');
    try {
      if (em) {
        em.disabled = true;
        await adminApi(`/api/admin/orders/${encodeURIComponent(em.dataset.shelfEmptied)}/shelf-emptied`, { method: 'POST' });
        await refresh();
      } else if (hb) {
        hb.disabled = true;
        await adminApi(`/api/admin/items/${encodeURIComponent(hb.dataset.houseBack)}/house-back`, { method: 'POST' });
        toast(t('house.backSaid'));
        await refresh();
      } else if (se) {
        const got = await askForm({ title: t('gather.shelvesTitle'), note: t('gather.shelvesHelp'), fields: [{ key: 'count', label: t('gather.shelvesCount'), type: 'text', inputmode: 'numeric', dir: 'ltr' }], ok: t('houses.save'),
          check: (v) => (/^\d{1,3}$/.test(POD.latinDigits(v.count)) && Number(POD.latinDigits(v.count)) >= 1 ? '' : t('gather.shelvesBad')) });
        if (!got) return;
        await adminApi('/api/admin/shelves', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ count: Number(POD.latinDigits(got.count)) }) });
        await refresh();
      }
    } catch (err) {
      if (!sentForApproval(err)) toast(err.message, 'error');
      if (em) em.disabled = false;
      if (hb) hb.disabled = false;
    }
  });
  // ---------- An approved job that can't be printed as it is: back to Review (owner's request, 25 Nov) ----------
  // From the press or the waiting list: the reason (for the team) is required. In Review the shop then fixes the file
  // (the customer approves the new proof, with a note of what changed) or asks the customer for a change.
  const backOpen = new Set();
  const backMsg = {};
  const backBusy = new Set();
  function backPanel(item) {
    if (!can('review.work') || !['queued', 'printing'].includes(item.status) || item.kind === 'blank') return '';
    const id = esc(item.id);
    const m = backMsg[item.id];
    if (!backOpen.has(item.id)) {
      return `<div class="back-review">${m ? msgHtml(m) : ''}<button class="btn btn-sm" type="button" data-back-open="${id}">⚠ ${esc(t('back.open'))}</button></div>`;
    }
    return `
      <div class="back-review card" role="group" aria-labelledby="back-h-${id}" style="margin-top:10px;padding:12px">
        <h4 id="back-h-${id}" style="margin:0 0 4px">${esc(t('back.title'))}</h4>
        <p class="muted small" style="margin:0 0 8px">${esc(t('back.help'))}</p>
        <label class="small" for="back-why-${id}"><b>${esc(t('back.why'))}</b></label>
        <textarea id="back-why-${id}" data-back-why="${id}" rows="2" maxlength="1000" dir="auto" placeholder="${esc(t('back.whyPh'))}" style="width:100%">${esc(backWhy[item.id] || '')}</textarea>
        <div class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px">
          <button class="btn btn-sm btn-primary" type="button" data-back-send="${id}" ${backBusy.has(item.id) ? 'disabled' : ''}>${esc(t('back.send'))}</button>
          <button class="btn btn-sm" type="button" data-back-cancel="${id}">${esc(t('back.cancel'))}</button>
        </div>
        ${m ? msgHtml(m) : ''}
      </div>`;
  }
  const backWhy = {};
  document.addEventListener('input', (e) => {
    const id = e.target && e.target.dataset && e.target.dataset.backWhy;
    if (id) backWhy[id] = e.target.value;
  });
  document.addEventListener('click', async (e) => {
    const openB = e.target.closest('[data-back-open]');
    const cancel = e.target.closest('[data-back-cancel]');
    const send = e.target.closest('[data-back-send]');
    if (!openB && !cancel && !send) return;
    const id = (openB || cancel || send).dataset.backOpen || (openB || cancel || send).dataset.backCancel || (openB || cancel || send).dataset.backSend;
    if (openB) { backOpen.add(id); delete backMsg[id]; }
    if (cancel) { backOpen.delete(id); delete backMsg[id]; }
    if (send) {
      const why = (backWhy[id] || '').trim();
      if (!why) {
        backMsg[id] = { text: t('back.whyNeeded'), ok: false };
      } else if (!backBusy.has(id)) {
        backBusy.add(id);
        if (lastQueue) renderQueue(lastQueue);
        try {
          const r = await adminApi(`/api/admin/items/${encodeURIComponent(id)}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reopen', note: why }) });
          backOpen.delete(id);
          delete backWhy[id];
          // Sent to a printing house or on a DTF film already: said, so it is stopped there too.
          const warn = (r.warnings || []).map((w) => (w.kind === 'house' ? t('back.warnHouse', { house: w.house, date: POD.date(w.at) }) : t('back.warnFilm', { film: w.film }))).join(' ');
          toast(warn ? `${t('back.done')} ${warn}` : t('back.done'), warn ? 'error' : undefined);
          delete backMsg[id];
          loadReviewCount();
          await refresh();
        } catch (err) {
          backMsg[id] = { text: err.message, ok: false };
        }
        backBusy.delete(id);
      }
    }
    if (lastQueue) renderQueue(lastQueue);
    const box = document.getElementById('back-why-' + id);
    if (openB && box) box.focus();
  });

  /** Imported design: a badge, and where it came from (the customer confirmed the rights). */
  const importBadge = (item) => (item.imports && item.imports.length ? ` <span class="pill import-pill" title="${esc(t('admin.imported.title'))}">${esc(t('admin.imported'))}</span>` : '');
  const importInfo = (item) => (item.imports && item.imports.length
    ? `<div class="import-info small"><strong>${esc(t('admin.imported.from'))}</strong> ${item.imports.map((u) => { const label = esc(u.length > 70 ? u.slice(0, 67) + '…' : u); return /^https?:\/\//i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow" dir="ltr">${label}</a>` : `<span dir="ltr">${label}</span>`; }).join('<br>')}<div class="muted">${esc(t('admin.imported.rights', { date: POD.date(item.rightsConfirmedAt || item.orderedAt) }))}</div></div>`
    : '');

  /**
   * One job, as a row (being made or waiting: QA #67, the owner's approved redesign): its picture (opens large), name and
   * tags, the order line, and its buttons. «التفاصيل والملفات» opens the job card beside the list (jobPanelHtml).
   */
  // wh: the warehouse's line under a piece and its button (picture wh-4: «جاهز للصرف» / «مستني الخامة» / a ready piece /
  // «الورشة توفّر الخامة»), from «المخزن»'s issue list; nothing for a piece already issued or one it doesn't stock.
  const whEntry = (item) => (whOut && window.AdminWarehouseOut ? AdminWarehouseOut.entryFor(item, whOut) : null); // wh:
  const whLine = (item) => (whOut && window.AdminWarehouseOut ? AdminWarehouseOut.lineHtml(whEntry(item)) : ''); // wh:
  const whActs = (item) => (whOut && window.AdminWarehouseOut ? AdminWarehouseOut.actionsHtml(whEntry(item)) : ''); // wh:
  /*
   * #251 (owner, 4 Dec 2026: "Yes for the new production rows"): two tags at most beside the name, «⚡ سريع» and
   * «متأخر»; the rest in plain lines: the order (its number opens it) with colour, size and the order's progress; the
   * printer or workshop (its name opens «عند المطابع والورش») with the kind of job, its step and the days out; and, only
   * when late, a red line. The group's own name («مستني يتبعت»، «عند المطبعة/الورشة») is not said again in its rows.
   */
  function expressTag(item) {
    const d = deliveryOf(item);
    if (!d || d.speed !== 'express') return '';
    return ` <span class="pill dlv-express-pill"${d.by ? ` title="${esc(t('admin.custDayTitle', { date: POD.day(d.by) }))}"` : ''}>${esc(t('delivery.express'))}</span>`;
  }
  const customerLate = (item) => { const d = deliveryOf(item); return d && d.by && String(d.by).slice(0, 10) < ymd(new Date()) && item.status !== 'shipped' ? String(d.by).slice(0, 10) : null; };
  const houseLate = (item) => { const h = item.house; return h && h.state !== 'back' && h.due && h.step !== 'ready' && h.due < ymd(new Date()) ? h.due : null; };
  const lateTag = (item) => (customerLate(item) || houseLate(item) ? ` <span class="pill late-pill">${esc(t('admin.now.late'))}</span>` : '');
  function progressText(item) {
    if (!item.of || item.of === 1) return t(item.status === 'printed' ? 'gather.singleReady' : 'gather.single');
    const parts = [t('gather.tag', { n: POD.orderNo(item.orderNumber), done: POD.num(item.done || 0), of: POD.num(item.of) })];
    if (item.shelf) parts.push(t('gather.shelf', { n: POD.num(item.shelf) }));
    return parts.join(SEP());
  }
  function jobLines(item) {
    const P = (cls, text) => `<span class="${cls}">${esc(text)}</span>`;
    const p = item.method === 'embroidery' || item.process === 'embroidery' ? 'embroidery' : ['engrave', 'lasercut', 'cnc'].includes(item.process) ? item.process : 'print';
    // 1. The order: its number opens it.
    const first = [
      `<button class="link-btn small" type="button" data-show-order="${esc(item.orderId)}" data-number="${esc(item.orderNumber)}" title="${esc(t('admin.showOrder'))}"><bdi dir="ltr">${esc(item.orderNumber)}</bdi></button>`,
      esc(colourSizeText(item).filter(Boolean).join(POD.lang === 'ar' ? '، ' : ', ')), // (the sides are in «التفاصيل والملفات»: #251's picture)
      P(`ord-tag${item.status === 'printed' || (item.of > 1 && item.done === item.of) ? ' is-complete' : ''}`, progressText(item)),
      hasQty(item) ? P('qty-pieces', countText(item)) : item.kind === 'blank' ? P('qty-pieces', piecesText(plainCount(item))) : '',
      item.gift ? `<span class="gift-tag" data-gift-tag title="${esc(t('gift.jobHint'))}">${esc(t('gift.tag'))}</span>` : '',
      wantsSample(item) ? `<span class="sample-pill" title="${esc(t('admin.sampleHelp'))}">${esc(t('admin.samplePill'))}</span>` : '',
      item.imports && item.imports.length ? `<span class="import-pill" title="${esc(t('admin.imported.title'))}">${esc(t('admin.imported'))}</span>` : '',
    ].filter(Boolean);
    // 2. Where it is made: the printer or workshop (opens «عند المطابع والورش»), the kind of job, its step, the days out.
    const h = item.house;
    const proc = item.kind === 'blank' ? '' : P(`proc-tag proc-${p}`, t('proc.' + p));
    let second = [];
    if (h && h.state !== 'back') {
      const d = daysSince(h.at);
      second = [
        `<button type="button" class="link-btn small jl-house" data-go-tab="housejobs" title="${esc(t('house.sentOn', { house: h.houseName || '', date: POD.date(h.at) }))}"><bdi>${esc(h.houseName || t('house.away'))}</bdi></button>`,
        proc,
        h.step && h.step !== 'sent' ? P('house-step', t(`house.step.${h.step}`)) : '',
        P('house-days', d ? POD.plural('house.outFor', d) : t('house.outToday')),
        h.needsSample && !(h.sample && h.sample.ok) ? P('house-sample', t('house.waitsSample')) : '',
      ];
    } else if (!h && item.redo && item.status === 'queued') {
      // (#337: «يتعاد: أسود M ×١ من ٢٣»; R2: names or photos)
      second = [P('jl-redo', redoRowWords(item) || t('house.toRedo')), proc, `<bdi>${esc(item.redo.houseName || '')}</bdi>`, `<bdi dir="auto">${esc(redoWhy(item.redo))}</bdi>`];
    } else second = [proc];
    second = second.filter(Boolean);
    // 3. Only when late, in red: the printer's or workshop's day and / or the customer's.
    const hl = houseLate(item);
    const cl = customerLate(item);
    const third = [hl ? t('house.lateBy', { date: day(hl) }) : '', cl ? t('q.lateBy', { date: day(cl) }) : ''].filter(Boolean);
    const sep = `<span class="jl-sep">${esc(SEP())}</span>`;
    return `<div class="job-lines">
            <div class="jl jl-order muted small">${first.join(sep)}</div>
            ${second.length ? `<div class="jl jl-where small">${second.join(sep)}</div>` : ''}
            ${third.length ? `<div class="jl jl-late small">${esc(third.join(SEP()))}</div>` : ''}
          </div>`;
  }
  function row(item) {
    if (IN_REVIEW.has(item.status)) return reviewQueueRow(item);
    const making = item.status === 'printing';
    const isOpen = panel.kind === 'job' && panel.id === item.id;
    const tick = pickTick(item);
    return `
      <div class="card queue-row${making ? ' is-making' : ''}${isOpen ? ' is-open' : ''}${tick ? ' has-tick' : ''}" data-job-row="${esc(item.id)}">
        ${tick}<img src="${esc(item.sides[0].previewUrl)}" alt="" ${zoomAttr(item)}>
        <div>
          <strong>${esc(tr(item.productName))}</strong>${expressTag(item)}${lateTag(item)}
          ${jobLines(item)}${planLine(item)}${whLine(item)}
          ${sampleNote(item)}
          ${hasQty(item) ? qtySummary(item) : ''}
          ${item.sends && item.sends.length && !item.house ? sendHistory(item) : ''}
        </div>
        <div class="queue-actions">
          <button class="btn btn-sm" type="button" data-toggle-item="${item.id}" aria-expanded="${isOpen}" aria-haspopup="dialog">${esc(t('admin.details'))}</button>
          ${whActs(item)}
          ${mainActions(item, false)}
        </div>
      </div>`;
  }

  /**
   * Paid in advance, not paid yet (launch; QA #24): the orders waiting for their money, one line each, with the way to
   * pay, the customer's reference when they said they paid, until when it waits, and "Payment received".
   */
  const PAY_WAY = (m) => t('pay.way.' + m);
  /** #329 R1: a transfer to check (sent, not confirmed, nothing waiting for Management), as «كل الطلبات» splits them. */
  const isTransferCheck = (it) => Boolean(it.payment && it.payment.status === 'checking' && !it.payment.approval);
  function renderAwaitingPay(q) {
    const items = q.awaitingPayment || [];
    const byOrder = new Map();
    for (const it of items) if (!byOrder.has(it.orderId)) byOrder.set(it.orderId, it);
    const first = [...byOrder.values()];
    const waiting = first.filter((it) => !isTransferCheck(it));
    const checking = first.filter(isTransferCheck);
    $('awaiting-pay').hidden = !waiting.length;
    $('awaiting-check').hidden = !checking.length;
    const row = (it, inCheck) => {
      const p = it.payment || {};
      // (The amount is checked in the order's payment box, never one click here: owner, 28 Nov: QA #30.)
      // (Recorded and waiting for Management's approval of an overpayment: said as «كل الطلبات» says it. #282 F14)
      // (#329 R1: in «تحويلات للمراجعة» the heading says it, so no pill on every row.)
      const shot = p.approval ? ` <span class="pill pay-check">${esc(t('dpay.pill.approval'))}</span>` : p.status === 'checking' && !inCheck ? ` <span class="pill pay-check">${esc(t('dpay.pill.check'))}</span>` : '';
      // (Still in Review: said, so the job is looked at there too. QA #46.)
      const inReview = items.some((x) => x.orderId === it.orderId && ['review', 'awaiting_approval', 'changes_requested'].includes(x.status)) ? ` ${pill('review')}` : '';
      return `<div class="card pay-row" data-pay-row="${esc(it.orderId)}"><div class="pay-row-main"><strong>${esc(it.orderNumber)}</strong>${it.customer && it.customer.name ? `<div class="muted small pay-row-who"><bdi>${esc(it.customer.name)}</bdi></div>` : ''}${shot}${inReview}<div class="small">${esc(PAY_WAY(p.method))}${AdminRoles.isAmount(it.orderTotal) ? `${SEP()}${esc(money(it.orderTotal))}` : ''}</div>${p.dueAt ? `<div class="muted small">${esc(t('pay.dueBy', { date: POD.date(p.dueAt) }))}</div>` : ''}</div>
        ${can('payments') ? `<button class="btn btn-sm btn-primary" type="button" data-pay-open="${esc(it.orderId)}" data-number="${esc(it.orderNumber)}">${esc(t('dpay.open'))}</button>` : ''}</div>`;
    };
    $('awaiting-pay-list').innerHTML = waiting.map((it) => row(it, false)).join('');
    $('awaiting-check-list').innerHTML = checking.map((it) => row(it, true)).join('');
  }
  for (const id of ['awaiting-pay-list', 'awaiting-check-list']) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('[data-pay-open]');
      if (b) openOrderPanel(b.dataset.payOpen, b);
    });
  }
  // ---------- Production's filters (Management, 30 Nov 2026: "it goes down to all the work but I don't know which one") ----------
  // Each button above the lists is a filter: the one pressed stays marked, a line says what is shown with «اعرض الكل»,
  // and only its work shows (late: only the late jobs and orders, ready to ship apart from waiting for an item). «الكل»
  // first, marked when the screen opens. Kept while the screen draws itself again every 15 seconds.
  let qFilter = 'all';
  /** Which parts of the screen each filter shows (data-q-part in admin.html). */
  const Q_PARTS = { all: null, late: ['printing', 'print', 'back', 'ship'], pay: ['pay'], check: ['check'], print: ['print'], printing: ['printing'], back: ['back'], ship: ['ship'], waitItem: ['ship'] };
  // Late: past the customer's day, or (#123 4.1 / #114) out at a printer or workshop past the day agreed with it and not
  // ready yet, as its own row and «عند المطابع والورش» say.
  const lateAtHouse = (i, today) => [i.house, ...((i.plan && i.plan.jobs) || []).map((j) => j.house)].some((h) => h && h.state === 'away' && h.step !== 'ready' && h.due && h.due < today);
  const isLateItem = (i, today) => { const d = deliveryOf(i); return Boolean(d && d.by && String(d.by).slice(0, 10) < today) || lateAtHouse(i, today); };
  const isLateOrder = (g, today) => Boolean(g.delivery && g.delivery.by && String(g.delivery.by).slice(0, 10) < today);
  function renderQueue(q) {
    // What needs the shop now (admin review A5, QA #43): each a button, in place of four print counts.
    const today = ymd(new Date());
    const lateItems = (list) => (list || []).filter((i) => isLateItem(i, today));
    const lateOrders = (q.gather || []).filter((g) => isLateOrder(g, today));
    const counts = {
      review: reviewCount || 0,
      late: lateItems(q.printing).length + lateItems(q.waiting).length + lateItems(q.back).length + lateOrders.length,
      // (#329 R1: the orders nobody paid and the transfers to check, each tile matching its own group.)
      pay: new Set((q.awaitingPayment || []).filter((i) => !isTransferCheck(i)).map((i) => i.orderId)).size,
      check: new Set((q.awaitingPayment || []).filter(isTransferCheck).map((i) => i.orderId)).size,
      // (The owner's four counts, QA #42: waiting, printing, orders ready to ship, orders waiting for an item.)
      print: (q.waiting || []).length,
      printing: (q.printing || []).length,
      back: (q.back || []).length,
      ship: (q.gather || []).filter((g) => g.complete).length,
      waitItem: (q.gather || []).filter((g) => !g.complete).length,
    };
    const keys = ['all', 'review', 'late', 'pay', 'check', 'print', 'printing', 'back', 'ship', 'waitItem'].filter((k) => !['pay', 'check'].includes(k) || counts[k] || qFilter === k);
    // Paying in advance with no transfer details saved: nobody can order; Management is told where to fix it (QA #30).
    const noWay = POD.payment.transfer === false && can('payments');
    $('stats').innerHTML = (noWay ? `<p class="notice pay-noway" style="flex-basis:100%">${esc(t('dpay.noWay'))}</p>` : '') + keys.map((k) => {
      const on = qFilter === k;
      if (k === 'all') return `<button type="button" class="card stat stat-act stat-all${on ? ' on' : ''}" data-q-filter="all" aria-pressed="${on}"><span>${esc(t('q.all'))}</span></button>`;
      const n = counts[k];
      // («مستني مراجعتك» opens the Review screen, as before; a button at 0 is faded and does nothing.)
      const go = k === 'review' ? ' data-stat-go="tab:review"' : ` data-q-filter="${k}" aria-pressed="${on}"`;
      return `<button type="button" class="card stat stat-act stat-${k}${n ? ' has' : ' zero'}${on ? ' on' : ''}"${go}${!n && !on ? ' disabled' : ''}><b>${POD.num(n)}</b><span>${esc(t(k === 'pay' ? 'admin.now.pay' : `admin.now.${k}`))}</span>${k === 'review' ? '<i class="stat-go" aria-hidden="true">↗</i>' : ''}</button>`;
    }).join('');
    const f = qFilter;
    const shown = {
      printing: f === 'late' ? lateItems(q.printing) : q.printing,
      waiting: f === 'late' ? lateItems(q.waiting) : q.waiting,
      back: f === 'late' ? lateItems(q.back) : q.back || [],
      gather: f === 'late' ? lateOrders : f === 'ship' ? (q.gather || []).filter((g) => g.complete) : f === 'waitItem' ? (q.gather || []).filter((g) => !g.complete) : q.gather || [],
    };
    renderAwaitingPay(q);
    // What is shown, with the way back to everything.
    const line = $('q-showing');
    if (f === 'all') line.hidden = true;
    else {
      const n = counts[f];
      const unit = ['ship', 'waitItem', 'pay', 'check'].includes(f) ? 'q.orders' : 'q.jobs';
      line.hidden = false;
      line.innerHTML = `<span>${esc(t('q.showing'))} <b>${esc(t(`q.what.${f}`))}</b> (${esc(POD.plural(unit, n))})</span><button type="button" class="link-btn q-all" data-q-filter="all">${esc(t('q.showAll'))} ✕</button>`;
    }
    const parts = Q_PARTS[f];
    for (const el of document.querySelectorAll('#tab-queue [data-q-part]')) el.hidden = Boolean(parts) && !parts.includes(el.dataset.qPart);
    if (parts) {
      $('awaiting-pay').hidden = !parts.includes('pay') || !$('awaiting-pay-list').children.length;
      $('awaiting-check').hidden = !parts.includes('check') || !$('awaiting-check-list').children.length;
    }
    // (Late: a part with nothing late is left out, heading and all.)
    if (f === 'late') {
      for (const el of document.querySelectorAll('#tab-queue [data-q-part="printing"]')) el.hidden = !shown.printing.length;
      for (const el of document.querySelectorAll('#tab-queue [data-q-part="print"]')) el.hidden = !shown.waiting.length;
      for (const el of document.querySelectorAll('#tab-queue [data-q-part="back"]')) el.hidden = !shown.back.length;
      for (const el of document.querySelectorAll('#tab-queue [data-q-part="ship"]')) el.hidden = !shown.gather.length;
    }
    // (Not data-q-filter: that marks the buttons, and a click anywhere on the screen would have counted as one, putting
    // the filter back to everything. Management, 30 Nov.)
    $('tab-queue').dataset.qShowing = f;
    // (Nothing anywhere: one "the work queue is clear" in the first group; a group with nothing says so in a line.)
    const nothing = !q.printing.length && !q.waiting.length && !(q.back || []).length;
    $('current').innerHTML = shown.printing.length ? shown.printing.map(row).join('') : `<p class="muted">${esc(t('q.none.printing'))}</p>`;
    $('back-list').innerHTML = shown.back.length ? shown.back.map(row).join('') : `<p class="muted">${esc(t('q.none.back'))}</p>`;
    // Express jobs waiting: said at the top, with the first day one is due (they come first in the list. QA #22).
    const express = q.waiting.filter((i) => (deliveryOf(i) || {}).speed === 'express');
    const firstDue = express.map((i) => deliveryOf(i).by).filter(Boolean).sort()[0];
    // (The list's first line, not a pill: QA #67.)
    const expressNote = express.length ? `<p class="queue-express" data-express-waiting>⚡ ${esc(t('admin.expressWaiting', { n: POD.num(express.length), date: firstDue ? day(firstDue) : '' }))}</p>` : '';
    $('up-next').innerHTML = shown.waiting.length ? (f === 'late' ? '' : expressNote) + shown.waiting.map(row).join('')
      : nothing ? `<div class="card empty"><h3>${esc(t('admin.clearTitle'))}</h3><p class="muted">${esc(t('admin.clearText'))}</p></div>` : `<p class="muted">${esc(t('q.none.print'))}</p>`;
    renderGather(q, shown.gather);
    renderPickBar();
    // (A filter left with nothing, e.g. the last late job finished: said, with the way back.)
    if (f !== 'all' && !counts[f] && line) line.innerHTML = `<span>${esc(t('q.nothingNow'))}</span><button type="button" class="link-btn q-all" data-q-filter="all">${esc(t('q.showAll'))} ✕</button>`;
    renderReviewNotice();
    if (panel.kind === 'job' || panel.kind === 'pick') drawPanel();
  }
  document.addEventListener('click', (e) => {
    const qf = e.target.closest('button[data-q-filter]');
    if (qf && !qf.disabled) {
      // (The same button again: back to everything.)
      qFilter = qf.dataset.qFilter === qFilter ? 'all' : qf.dataset.qFilter;
      if (lastQueue) renderQueue(lastQueue);
      const top = $('stats');
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' });
      return;
    }
    const go = e.target.closest('[data-stat-go]');
    if (go) {
      const to = go.dataset.statGo;
      if (to.startsWith('tab:')) { const tb = document.querySelector(`[data-tab="${to.slice(4)}"]`); if (tb) tb.click(); return; }
      const el = document.querySelector(to);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
  });
  // An item's details and files from its order's panel (any order, past ones too).
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-item-files]');
    if (!b) return;
    panel.orderId = b.dataset.order || '';
    openPanel('files', b.dataset.itemFiles, b);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-toggle-item]');
    if (!b) return;
    const id = b.dataset.toggleItem;
    if (panel.kind === 'job' && panel.id === id) closePanel();
    else openPanel('job', id, b);
  });


  // ---------- The side panel (owner's approved redesign, QA #67 stage 2) ----------
  // A job's details and files, or one order, open beside the list (the whole screen on a phone) instead of unfolding
  // inside it: the list stays where it was. The panel is drawn again with the list (the 15-second refresh) and stays
  // open while its job or order is there; ✕, a tap outside it or Esc closes it.
  const panel = { kind: '', id: '', from: null, fromKey: '' };
  /** A button found again by its data-… attributes (the list is drawn again under an open panel). */
  const keyOf = (el) => (el && el.dataset ? Object.entries(el.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('') : '');
  function openPanel(kind, id, from) {
    const again = panel.kind === kind && panel.id === id;
    // The phone's Back closes the card or the order's panel first, not the dashboard (#141).
    if (!panel.kind && window.POD && POD.backStep) panel.back = POD.backStep(() => closePanel(true));
    panel.kind = kind;
    panel.id = id;
    // (A button inside the panel itself is gone once the panel changes: the one that opened it first stays.)
    if (from && !from.closest('#na-panel')) { panel.from = from; panel.fromKey = keyOf(from); }
    drawPanel(!again);
    const x = document.querySelector('#na-panel [data-panel-close]');
    if (x && !again) x.focus({ preventScroll: true });
  }
  function closePanel(byBack) {
    byBack = byBack === true;
    pickAlone = ''; // (#329 R2)
    const back = panel.from;
    const key = panel.fromKey;
    if (panel.back) { const done = panel.back; panel.back = null; if (!byBack) done(); }
    panel.kind = '';
    panel.id = '';
    panel.from = null;
    panel.fromKey = '';
    document.querySelectorAll('#na-panel, #na-panel-scrim').forEach((x) => x.remove());
    document.body.classList.remove('na-panel-open');
    markOpenRows();
    // The keyboard back where it was: the same button, or the one drawn in its place since (a step changed, a refresh).
    const to = back && back.isConnected ? back : key ? [...document.querySelectorAll(key)].find((b) => b.offsetParent !== null) : null;
    if (to) to.focus({ preventScroll: true });
  }
  /** Draw the panel's job or order again (fresh: just opened, from the top); closed when it is gone. */
  function drawPanel(fresh = false, keepPlace = false) {
    if (!panel.kind) return;
    const html = panel.kind === 'job' ? jobPanelHtml(panel.id) : panel.kind === 'pick' ? pickPanelHtml() : panel.kind === 'files' ? filesPanelHtml(panel.id) : orderPanelHtml(panel.id);
    if (!html) {
      // (An order not loaded yet: asked for, then drawn. A job finished or gone from the lists: the card closes.)
      if (panel.kind === 'order' && !orderById(panel.id)) { loadPanelOrder(panel.id); return; }
      if (panel.kind === 'files' && panel.orderId && !orderById(panel.orderId)) { loadPanelOrder(panel.orderId); return; }
      closePanel();
      return;
    }
    let el = $('na-panel');
    const a = document.activeElement;
    // (Typing in the panel: not drawn again under the cursor; the next refresh does it.)
    if (el && !fresh && a && el.contains(a) && a.matches('input:not([type=checkbox]):not([type=radio]), textarea, select')) return;
    if (!el) {
      const sc = document.createElement('div');
      sc.id = 'na-panel-scrim';
      sc.className = 'na-scrim na-panel-scrim';
      sc.addEventListener('click', () => closePanel());
      el = document.createElement('aside');
      el.id = 'na-panel';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-labelledby', 'na-panel-h');
      document.body.append(sc, el);
    }
    const body = el.querySelector('.na-panel-body');
    // (keepPlace: drawn again at once, typing or not, but where the person is: the send form's blanks block redraws
    // after each choice, and the card jumped back to its top every time. QA #279 point 3.)
    const y = body && (!fresh || keepPlace) ? body.scrollTop : 0;
    const focusKey = (!fresh || keepPlace) && a && el.contains(a) ? keyOf(a) : '';
    el.className = `na-panel na-panel-${panel.kind}`;
    el.innerHTML = html;
    const nb = el.querySelector('.na-panel-body');
    if (nb) nb.scrollTop = y;
    // (A button pressed in the panel keeps the keyboard there after it is drawn again.)
    if (focusKey) { const f = el.querySelector(focusKey); if (f) f.focus({ preventScroll: true }); }
    document.body.classList.add('na-panel-open');
    markOpenRows();
    if (panel.kind === 'order') loadProofs();
  }
  /** The rows whose job or order is open: marked, and their buttons say so to a screen reader. */
  function markOpenRows() {
    document.querySelectorAll('[data-job-row]').forEach((r) => r.classList.toggle('is-open', panel.kind === 'job' && r.dataset.jobRow === panel.id));
    document.querySelectorAll('[data-toggle-item]').forEach((b) => b.setAttribute('aria-expanded', String(panel.kind === 'job' && b.dataset.toggleItem === panel.id)));
    document.querySelectorAll('[data-ship-toggle]').forEach((b) => {
      const on = panel.kind === 'order' && b.dataset.shipToggle === panel.id;
      b.setAttribute('aria-expanded', String(on));
      const tr2 = b.closest('tr');
      if (tr2) tr2.classList.toggle('open', on);
    });
  }
  let panelLoading = '';
  async function loadPanelOrder(id) {
    if (panelLoading === id) return;
    panelLoading = id;
    try {
      for (const o of (await adminApi('/api/admin/orders?ids=' + encodeURIComponent(id))).orders || []) orderCache.set(o.id, o);
    } catch (e) {
      if (e.status !== 401) toast(e.message, 'error');
    }
    panelLoading = '';
    if (panel.kind === 'order' && panel.id === id) {
      if (orderById(id)) drawPanel(true);
      else closePanel();
    }
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-panel-close]')) closePanel(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !panel.kind || document.querySelector('dialog[open], .na-zoom, #na-sheet')) return;
    closePanel();
  });
  const panelX = () => `<button type="button" class="btn btn-sm na-x na-rep-in" data-report-open aria-label="${esc(t('sh.report'))}" title="${esc(t('sh.report'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.4A8 8 0 1121 12z"/><path d="M12 8v4.5"/><path d="M12 16h.01"/></svg></button><button type="button" class="btn btn-sm na-x" data-panel-close aria-label="${esc(t('sh.close'))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;

  /**
   * A job's card (QA #67, approved «التفاصيل والملفات»): the design large (opens larger), what to make, the print files
   * (the recommended one first), the customer's preview, the customer and address folded, sending to a printing house,
   * "a problem with this file?" last, and the job's buttons fixed at the bottom («ابدأ» becomes «خلص» in the same place).
   */
  // ---------- The work plan (Management's design and answers, 30 Nov): one job split by parts and steps ----------
  // The quantity split any way between printers and workshops (parts), steps done in order with the pieces back to us
  // and checked between two (e.g. DTF on the back, then embroidery on the chest). Each part of each step is a job: sent
  // from its box (its own place, agreed day, sample, cost), back, checked «سليمة ✓» or «فيها مشكلة» (sent again). The item
  // is finished when every box is checked. Saved on the server (PUT …/plan) before anything is sent.
  const STEP_KEYS = ['dtf', 'dtg', 'sublimation', 'embroidery', 'uv', 'paper', 'canvas', 'textile', 'engrave', 'lasercut', 'cnc', 'photo', 'book', 'finish']; // (#340 F3 b2: «تشطيبات», on an item with finishes only)
  // (#123 3.2: the methods that fit the item, not all 13 for a mug: its own, and the others of its kind of product.)
  const STEP_FAMILIES = [['dtf', 'dtg', 'embroidery', 'textile'], ['sublimation', 'uv'], ['engrave', 'lasercut', 'cnc', 'uv'], ['paper', 'photo', 'canvas', 'book', 'uv']];
  function stepKeysFor(item, keep = []) {
    const own = [...new Set([item.process, ...(item.sides || []).map((sd) => sd.process), item.method === 'embroidery' ? 'embroidery' : null].filter(Boolean).map((p) => String(p).toLowerCase()))];
    const cloth = own.some((p) => ['dtf', 'dtg', 'textile', 'embroidery'].includes(p));
    const fam = STEP_FAMILIES.filter((f) => own.some((p) => f.includes(p)) && (cloth || !f.includes('embroidery'))).flat();
    const ok = new Set([...own, ...fam, ...keep]);
    const list = STEP_KEYS.filter((k) => ok.has(k) && (k !== 'finish' || item.finishJob));
    return list.length ? list : STEP_KEYS.filter((k) => k !== 'finish');
  }
  /** #340 F3 (part b point 3): a finish layer's pass («fin-hotfoil-gold-front» → «hotfoil-gold»), or null for a printed side. */
  const layerPass = (id) => { const m = /^fin-(.+)-[a-z0-9]+$/.exec(String(id)); return m ? m[1] : null; };
  /** A new step's method (#369): one of the item's own, not used yet; embroidery first on cloth (print, then embroidery). */
  function nextStepProcess(item, steps) {
    const keys = stepKeysFor(item);
    const used = (steps || []).map((x) => x.process);
    return keys.includes('embroidery') && !used.includes('embroidery') ? 'embroidery' : keys.find((k) => !used.includes(k)) || keys[0];
  }
  const stepWord = (process) => t(`fin.hp.m.${process}`);
  const partLetter = (id) => (POD.lang === 'ar' ? 'أبجدهوزحطي'['ABCDEFGHIJ'.indexOf(id)] || id : id);
  /** A quantity line's words: colour and size (or «الكمية» for an item without sizes). */
  function qtyLineWords(item, key) {
    const l = (item.quantities || [])[key];
    const w = l ? [l.color && tr(l.color.name), l.size && tr(l.size.label)].filter(Boolean).join(SEP()) : '';
    return w || [item.color && tr(item.color.name), item.size && tr(item.size.label)].filter(Boolean).join(SEP()) || t('plan.qty');
  }
  const planOf = (item) => item.plan || null;
  /** The item's pieces as the plan splits them (its size lines, else its copies): one piece can't be split (#118). */
  const planPieces = (item) => (item.planSuggest && item.planSuggest.parts && item.planSuggest.parts[0] ? item.planSuggest.parts[0].lines.reduce((n, l) => n + (Number(l.qty) || 0), 0) : 2);
  /** A file to send, as the form names it: a part of a split names list gets its own names only (#119). */
  function sendFileWords(item, job, f) {
    const pt = job && item.plan && /^merge-/.test(f) ? item.plan.parts.find((x) => x.id === job.part) : null;
    return pt && pt.rows ? t('fmt.partNames', { names: t('plan.namesOnly', { from: POD.num(pt.rows.from + 1), to: POD.num(pt.rows.to) }), file: t('fmt.' + f).replace(/^(All names|كل الأسماء) · /, '') }) : t('fmt.' + f);
  }
  /** A part's quantity: packs as «٣ باكوهات (٣٠٠ نسخة)» like «عند المطابع والورش» (#118), else «٣ قطع». */
  const partQty = (pt) => (pt && pt.packText ? tr(pt.packText) : POD.plural('gather.pieces', pt ? pt.pieces : 0));
  /**
   * A names list split into parts (#119): the part's names, in the list's order: «الأسماء ١–٣: أحمد سمير، منى علي، سارة
   * حسن» (the first 6, then «…»); just the numbers when the names aren't here (a list over 200).
   */
  function partNames(item, rows) {
    if (!rows) return '';
    const all = Array.isArray(item.mergeNames) ? item.mergeNames : [];
    const list = all.length >= rows.to ? all.slice(rows.from, rows.to).filter(Boolean) : [];
    const shown = list.slice(0, 6).join(POD.lang === 'ar' ? '، ' : ', ') + (list.length > 6 ? '…' : '');
    return t(shown ? 'plan.names' : 'plan.namesOnly', { from: POD.num(rows.from + 1), to: POD.num(rows.to), list: shown });
  }
  /** One box of the grid: where the job is, and what to do with it. */
  function planCell(item, job, plan) {
    const h = job.house;
    const last = (job.trips || []).slice(-1)[0] || (job.redos || []).slice(-1)[0] || null;
    const where = h ? h.houseName : job.rides ? job.ridesHouse : last ? last.houseName : '';
    const key = sendKey(item, job);
    const mine = can('production');
    let state;
    let acts = '';
    let cls = '';
    if (job.done) { state = `<span class="pill plan-ok">${esc(t('plan.done'))}</span>`; cls = ' done'; }
    else if (h && h.state === 'back') {
      state = `<span class="pill pay-check">${esc(t('plan.back'))}</span>`;
      cls = ' back';
      if (mine) acts = `<button type="button" class="btn btn-sm btn-primary" data-plan-ok="${esc(item.id)}" data-job="${esc(job.id)}">${esc(t('plan.ok'))}</button><button type="button" class="btn btn-sm" data-plan-redo="${esc(item.id)}" data-job="${esc(job.id)}">${esc(t('plan.redo'))}</button>`;
    } else if (h) {
      const late = h.due && h.step !== 'ready' && h.due < ymd(new Date());
      state = `<span class="pill ${late ? 'late-pill' : 'house-step'}">${esc(late ? t('house.lateBy', { date: day(h.due) }) : h.step && h.step !== 'sent' ? t(`house.step.${h.step}`) : t('plan.sent'))}</span>${h.due && !late ? ` <span class="muted small">${esc(t('house.dueOn', { date: day(h.due) }))}</span>` : ''}`;
      cls = ' away';
      acts = `<button type="button" class="tl-linkish" data-go-tab="housejobs">${esc(t('house.track'))}</button>`;
    } else if (job.rides) {
      // (#373: gone with the step before to the same place; back and checked with it.)
      const ln = plan.steps.findIndex((x) => x.id === String(job.rides).split(':')[0]) + 1;
      state = `<span class="pill ${job.ridesBack ? 'pay-check' : 'house-step'}" data-plan-rides>${esc(t(job.ridesBack ? 'plan.ridesBack' : 'plan.rides', { n: POD.num(ln) }))}</span>`;
      cls = job.ridesBack ? ' back' : ' away';
    } else if (job.canSend) {
      state = `<span class="pill plan-next">${esc(t('plan.ready'))}</span>`;
      cls = ' next';
      if (mine) acts = `<button type="button" class="btn btn-sm btn-primary" data-send-toggle="${esc(key)}" aria-expanded="${sendOpen.has(key)}">📤 ${esc(plan.parts.length > 1 ? t('plan.sendPart', { p: partLetter(job.part) }) : t('plan.send'))}</button>`;
    } else {
      const n = plan.steps.findIndex((x) => x.id === job.step);
      state = `<span class="pill">${esc(t('plan.waitStep', { n: POD.num(n) }))}</span>`;
      cls = ' wait';
    }
    // (#337 Part B: the pieces going back, and the part's good ones, with the queue row's words.)
    const rp = !job.done && job.redoPieces && window.AskPieces ? job.redoPieces : null;
    const rpLine = rp ? `<div class="muted small" data-plan-redo-pieces>${esc(t('remake.row', { list: AskPieces.listText(rp.pieces), of: POD.num(rp.of) }))}${rp.of > rp.count ? `${SEP()}${esc(t('remake.rest', { done: POD.num(rp.of - rp.count), all: POD.num(rp.of) }))}` : ''}</div>` : '';
    const redo = !job.done && !h && (job.redos || []).length ? `<div class="muted small">${esc(t('plan.redoneFor', { why: redoWhy(job.redos[job.redos.length - 1]) }))}</div>${rpLine}` : rpLine;
    // (#123 3.1 / #118: the box says its part and step, for a phone where the grid stacks.)
    const pt = plan.parts.find((x) => x.id === job.part);
    const sn = plan.steps.findIndex((x) => x.id === job.step) + 1;
    const tag = `<small class="plan-cell-tag">${esc([plan.steps.length > 1 ? t('plan.stepShort', { n: POD.num(sn) }) : '', plan.parts.length > 1 ? t('plan.part', { p: partLetter(job.part), n: partQty(pt) }) : ''].filter(Boolean).join(SEP()))}</small>`;
    return `<div class="plan-cell${cls}" data-plan-job="${esc(job.id)}">${plan.parts.length > 1 || plan.steps.length > 1 ? tag : ''}<b>${where ? `<bdi>${esc(where)}</bdi>` : esc(t('plan.nowhere'))}</b><div class="plan-state">${state}</div>${redo}${acts ? `<div class="plan-acts">${acts}</div>` : ''}</div>`;
  }
  function planCard(item) {
    const plan = planOf(item);
    const id = esc(item.id);
    const mine = can('production');
    if (!plan) {
      if (!mine) return '';
      const sug = item.planSuggest;
      const two = sug && sug.steps.length > 1;
      return `<section class="na-card plan-card" data-plan="${id}"><h3>${esc(t('plan.title'))}</h3>
        ${item.finishJob && item.house && item.house.state === 'back' ? '' : `<p class="muted small">${esc(item.house ? t('plan.sentWhole') : item.finishJob ? t(item.finishJob.black ? 'plan.wholeFinBlack' : 'plan.wholeFin') : two ? t('plan.suggestTwo', { a: stepWord(sug.steps[0].process), b: stepWord(sug.steps[1].process) }) : t('plan.whole'))}</p>`}
        ${item.house ? '' : `<div class="row plan-start">${two ? `<button type="button" class="btn btn-primary" data-plan-use="${id}">${esc(t('plan.useSuggest'))}</button>` : ''}${planPieces(item) > 1 ? `<button type="button" class="btn" data-plan-edit="${id}" data-plan-mode="split">✂ ${esc(t('plan.split'))}</button>` : ''}<button type="button" class="btn" data-plan-edit="${id}" data-plan-mode="step">＋ ${esc(t('plan.addStep'))}</button></div>`}
      </section>`;
    }
    const doneN = plan.jobs.filter((j) => j.done).length;
    const started = plan.jobs.some((j) => j.done || j.house || (j.trips || []).length || (j.redos || []).length);
    const head = plan.parts.map((pt) => `<div class="plan-h"><b>${esc(t('plan.part', { p: partLetter(pt.id), n: partQty(pt) }))}</b>${pt.show.some((l) => l.color || l.size) ? `<small>${esc(pt.show.map((l) => `${[l.color && tr(l.color.name), l.size && tr(l.size.label)].filter(Boolean).join(SEP())} ×${POD.num(l.qty)}`).join(POD.lang === 'ar' ? '؛ ' : '; '))}</small>` : ''}${pt.rows ? `<small class="plan-names" data-plan-names="${esc(pt.id)}">${esc(partNames(item, pt.rows))}</small>` : ''}</div>`).join('');
    const rows = plan.steps.map((st, i) => `<div class="plan-step"><b>${esc(t('plan.step', { n: POD.num(i + 1), name: stepWord(st.process) }))}</b><small>${esc(st.sides.map((sid) => tr(((item.sides || []).find((x) => x.id === sid) || {}).name || sid)).join(SEP()))}</small></div>${plan.parts.map((pt) => planCell(item, plan.jobs.find((j) => j.id === `${st.id}:${pt.id}`), plan)).join('')}`).join('');
    // The send forms opened from the boxes, under the grid, each named.
    const forms = plan.jobs.filter((j) => sendOpen.has(sendKey(item, j))).map((j) => {
      const n = plan.steps.findIndex((x) => x.id === j.step) + 1;
      return `<div class="plan-send"><h4>${esc(t('plan.sendTitle', { n: POD.num(n), p: partLetter(j.part) }))}</h4>${sendPanel(item, j)}</div>`;
    }).join('');
    return `<section class="na-card plan-card" data-plan="${id}">
      <div class="plan-top"><h3>${esc(t('plan.title'))}</h3><span class="muted small">${esc(t('plan.progress', { done: POD.num(doneN), all: POD.num(plan.jobs.length) }))}</span>
        ${mine && !started ? `<span class="plan-tools"><button type="button" class="btn btn-sm" data-plan-edit="${id}" data-plan-mode="edit">${esc(t('plan.edit'))}</button><button type="button" class="btn btn-sm" data-plan-clear="${id}">${esc(t('plan.clear'))}</button></span>` : ''}</div>
      <div class="plan-grid" style="--parts:${plan.parts.length}"><div></div>${head}${rows}</div>
      ${plan.done ? `<p class="notice small plan-alldone">${esc(t('plan.allDone'))}</p>` : ''}
      ${forms}
    </section>`;
  }
  /** The plan's one line on a Production row. */
  function planLine(item) {
    const plan = planOf(item);
    if (!plan) return '';
    const done = plan.jobs.filter((j) => j.done).length;
    return `<div class="house-line plan-line"><span class="pill house-step">${esc(t('plan.row', { steps: POD.plural('plan.nSteps', plan.steps.length), parts: POD.plural('plan.nParts', plan.parts.length), done: POD.num(done), all: POD.num(plan.jobs.length) }))}</span></div>`;
  }

  // The plan editor: steps (in order, a method and the sides each) and parts (how many of each line in each part).
  async function openPlanEditor(item, mode) {
    const base = item.plan ? { parts: item.plan.parts.map((pt) => ({ lines: pt.lines.map((l) => ({ key: l.key, qty: l.qty })) })), steps: item.plan.steps.map((st) => ({ process: st.process, sides: [...st.sides] })) } : JSON.parse(JSON.stringify(item.planSuggest));
    const lines = base.parts[0].lines.map((l) => ({ key: l.key, all: base.parts.reduce((n, pt) => n + (pt.lines.find((x) => x.key === l.key) || { qty: 0 }).qty, 0) }));
    const st = { steps: base.steps, parts: base.parts.map((pt) => lines.map((l) => (pt.lines.find((x) => x.key === l.key) || { qty: 0 }).qty)) };
    const half = () => { const n = st.parts.length; st.parts = st.parts.map((_, i) => lines.map((l) => Math.floor(l.all / n) + (i < l.all % n ? 1 : 0))); };
    if (mode === 'split' && st.parts.length === 1) { st.parts.push(lines.map(() => 0)); half(); }
    // (#369 re-test: the card's «＋ ضيف مرحلة» picks as the editor's own button does: one of the item's methods, not used yet;
    // embroidery only on cloth.)
    // (#340 F3 b2: on an item with finishes a new step is a «تشطيبات» one with no pass yet: the printing stays the first step.)
    const newStep = () => (item.finishJob ? { process: 'finish', sides: [] } : { process: nextStepProcess(item, st.steps), sides: [((item.sides || [])[0] || {}).id].filter(Boolean) });
    if (mode === 'step') st.steps.push(newStep());
    const dlg = document.createElement('dialog');
    dlg.className = 'ask-form plan-dlg';
    dlg.setAttribute('aria-labelledby', 'plan-dlg-h');
    document.body.appendChild(dlg);
    const sides = item.sides || [];
    const num = (v) => { const n = Number(POD.latinDigits(String(v || '').trim() || '0')); return Number.isInteger(n) && n >= 0 ? n : NaN; };
    const sums = () => lines.map((l, k) => st.parts.reduce((n, pt) => n + (Number.isFinite(pt[k]) ? pt[k] : NaN), 0));
    // (A names list: which names each part takes, in order, as the numbers are typed. #119.)
    const namesPreview = () => {
      let from = 0;
      return [esc(t('plan.namesNote')), ...st.parts.map((pt, j) => {
        const n = pt.reduce((m, v) => m + (Number.isFinite(v) ? v : 0), 0);
        const rows = { from, to: from + n };
        from += n;
        return n > 0 ? `<b>${esc(t('plan.partShort', { p: partLetter('ABCDEFGHIJ'[j]) }))}:</b> ${esc(partNames(item, rows))}` : '';
      })].filter(Boolean).join('<br>');
    };
    // (#340 F3 b3: on an item with finishes, each step's second row of chips: «التشطيبات في المرحلة دي:», one chip per pass (all its
    // layers together, a folder's front and back), in the order of work; the passes another step took are one muted line.)
    const passList = item.finishJob ? item.finishJob.order.filter((o) => o.kind === 'pass') : [];
    const layersOfPass = (pass) => sides.map((sd) => sd.id).filter((id) => layerPass(id) === pass);
    const passRows = (x, i) => {
      if (!passList.length) return '';
      const elsewhere = passList.filter((o) => st.steps.some((y, k) => k !== i && y.sides.some((id) => layerPass(id) === o.pass)));
      const mine = passList.filter((o) => !elsewhere.includes(o));
      return `<span class="plan-ed-sides plan-ed-passes" data-pe-passes="${i}">${esc(t('plan.passes'))} ${mine.map((o) => `<label class="check-chip"><input type="checkbox" data-pe-pass="${i}" value="${esc(o.pass)}"${x.sides.some((id) => layerPass(id) === o.pass) ? ' checked' : ''}> <span>${esc(tr(o.name))}</span></label>`).join('')}</span>
        ${elsewhere.length ? `<span class="muted small" data-pe-elsewhere="${i}">${esc(t('plan.passElsewhere', { list: elsewhere.map((o) => tr(o.name)).join('، ') }))}</span>` : ''}`;
    };
    const draw = () => {
      const tot = sums();
      dlg.innerHTML = `<h2 id="plan-dlg-h">${esc(t('plan.editTitle'))}</h2>
        <fieldset class="plan-ed-steps"><legend>${esc(t('plan.steps'))}</legend>${st.steps.map((x, i) => `<div class="plan-ed-step" data-i="${i}"><b>${esc(POD.num(i + 1))}.</b>
          <label><span class="sr-only">${esc(t('plan.method'))}</span><select data-pe-proc="${i}">${stepKeysFor(item, [x.process]).map((k) => `<option value="${k}"${x.process === k ? ' selected' : ''}>${esc(stepWord(k))}</option>`).join('')}</select></label>
          <span class="plan-ed-sides">${esc(t('plan.on'))} ${sides.filter((sd) => !layerPass(sd.id)).map((sd) => `<label class="check-chip"><input type="checkbox" data-pe-side="${i}" value="${esc(sd.id)}"${x.sides.includes(sd.id) ? ' checked' : ''}> ${esc(tr(sd.name))}</label>`).join('')}</span>
          ${passRows(x, i)}
          ${st.steps.length > 1 ? `<button type="button" class="btn btn-sm" data-pe-rmstep="${i}" aria-label="${esc(t('plan.remove'))}">✕</button>` : ''}</div>`).join('')}
          <button type="button" class="btn btn-sm" data-pe-addstep>＋ ${esc(t('plan.addStep'))}</button></fieldset>
        <fieldset class="plan-ed-parts"><legend>${esc(t('plan.parts'))}</legend>
          <div class="plan-ed-table" role="table" style="--n:${st.parts.length}"><div class="plan-ed-row head" role="row"><span role="columnheader">${esc(t('plan.line'))}</span><span role="columnheader">${esc(t('plan.all'))}</span>${st.parts.map((_, j) => `<span role="columnheader">${esc(t('plan.partShort', { p: partLetter('ABCDEFGHIJ'[j]) }))}${st.parts.length > 1 ? ` <button type="button" class="link-btn" data-pe-rmpart="${j}" aria-label="${esc(t('plan.remove'))}">✕</button>` : ''}</span>`).join('')}<span role="columnheader"></span></div>
          ${lines.map((l, k) => `<div class="plan-ed-row" role="row"><span role="cell">${esc(qtyLineWords(item, l.key))}</span><span role="cell">${esc(POD.num(l.all))}</span>${st.parts.map((pt, j) => `<span role="cell"><input type="text" inputmode="numeric" dir="ltr" data-pe-qty="${j}:${k}" value="${Number.isFinite(pt[k]) ? pt[k] : ''}" aria-label="${esc(`${t('plan.partShort', { p: partLetter('ABCDEFGHIJ'[j]) })}، ${qtyLineWords(item, l.key)}`)}"></span>`).join('')}<b role="cell" class="${tot[k] === l.all ? 'ok' : 'bad'}" data-pe-sum="${k}">${Number.isFinite(tot[k]) ? esc(POD.num(tot[k])) : '?'}</b></div>`).join('')}</div>
          ${item.merge && st.parts.length > 1 ? `<p class="muted small plan-ed-names" data-pe-names>${namesPreview()}</p>` : ''}
          ${lines.reduce((n, l) => n + l.all, 0) < 2 ? '' : `<div class="row"><button type="button" class="btn btn-sm" data-pe-addpart${st.parts.length >= 10 ? ` disabled title="${esc(t('plan.maxParts'))}"` : ''}>＋ ${esc(t('plan.addPart'))}</button>${st.parts.length >= 10 ? `<span class="muted small">${esc(t('plan.maxParts'))}</span>` : ''}<button type="button" class="btn btn-sm" data-pe-half>${esc(t('plan.half'))}</button></div>`}</fieldset>
        <p class="na-note bad" data-pe-msg role="alert" hidden></p>
        <div class="row ask-btns"><button type="button" class="btn" data-pe-cancel>${esc(t('staff.cancel'))}</button><button type="button" class="btn btn-primary" data-pe-save>${esc(t('plan.save'))}</button></div>`;
    };
    draw();
    dlg.showModal();
    const close = () => { dlg.close(); dlg.remove(); };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    dlg.addEventListener('change', (e) => {
      const x = e.target;
      if (x.dataset.peProc !== undefined) st.steps[Number(x.dataset.peProc)].process = x.value;
      else if (x.dataset.pePass !== undefined) {
        const s1 = st.steps[Number(x.dataset.pePass)];
        const ids = layersOfPass(x.value);
        s1.sides = x.checked ? [...new Set([...s1.sides, ...ids])] : s1.sides.filter((v) => !ids.includes(v));
        draw();
      } else if (x.dataset.peSide !== undefined) {
        const s1 = st.steps[Number(x.dataset.peSide)];
        s1.sides = x.checked ? [...new Set([...s1.sides, x.value])] : s1.sides.filter((v) => v !== x.value);
      }
    });
    dlg.addEventListener('input', (e) => {
      const x = e.target;
      if (x.dataset.peQty === undefined) return;
      const [j, k] = x.dataset.peQty.split(':').map(Number);
      st.parts[j][k] = num(x.value);
      // (Only the line's total is drawn again, so the cursor stays in the box.)
      const tot = sums()[k];
      const b = dlg.querySelector(`[data-pe-sum="${k}"]`);
      if (b) { b.textContent = Number.isFinite(tot) ? POD.num(tot) : '?'; b.className = tot === lines[k].all ? 'ok' : 'bad'; }
      const names = dlg.querySelector('[data-pe-names]');
      if (names) names.innerHTML = namesPreview();
    });
    dlg.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.peCancel !== undefined) return close();
      if (b.dataset.peAddstep !== undefined) {
        // (#369: a new step starts with one of the item's own methods, one not used yet; embroidery only on cloth, as in
        // Management's example: print, then embroidery.)
        st.steps.push(newStep());
        return draw();
      }
      if (b.dataset.peRmstep !== undefined) { st.steps.splice(Number(b.dataset.peRmstep), 1); return draw(); }
      if (b.dataset.peAddpart !== undefined) { if (st.parts.length < 10) st.parts.push(lines.map(() => 0)); return draw(); }
      if (b.dataset.peRmpart !== undefined) { st.parts.splice(Number(b.dataset.peRmpart), 1); if (st.parts.length === 1) st.parts[0] = lines.map((l) => l.all); return draw(); }
      if (b.dataset.peHalf !== undefined) { half(); return draw(); }
      if (b.dataset.peSave !== undefined) {
        const msg = dlg.querySelector('[data-pe-msg]');
        if (sums().some((v, k) => v !== lines[k].all)) { msg.hidden = false; msg.textContent = t('plan.sumBad'); return; }
        b.disabled = true;
        try {
          const r = await adminApi(`/api/admin/items/${encodeURIComponent(item.id)}/plan`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ parts: st.parts.map((pt) => ({ lines: lines.map((l, k) => ({ key: l.key, qty: pt[k] })) })), steps: st.steps }) });
          Object.assign(item, { plan: r.plan, planSuggest: r.planSuggest });
          close();
          rerenderQueue();
          toast(t('plan.saved'));
        } catch (err) {
          msg.hidden = false;
          msg.textContent = err.message;
          b.disabled = false;
        }
      }
    });
  }
  document.addEventListener('click', async (e) => {
    const ed = e.target.closest('[data-plan-edit]');
    const use = e.target.closest('[data-plan-use]');
    const clr = e.target.closest('[data-plan-clear]');
    // (#340 F3 g: the step's check card's link: to the step's box, its «سليمة ✓» in focus.)
    const toStep = e.target.closest('[data-fin-tostep]');
    if (toStep) {
      const b = document.querySelector(`[data-plan-ok][data-job="${CSS.escape(toStep.dataset.finTostep)}"]`);
      if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
      return;
    }
    const ok = e.target.closest('[data-plan-ok]');
    const redo = e.target.closest('[data-plan-redo]');
    const b = ed || use || clr || ok || redo;
    if (!b) return;
    const item = itemById(b.dataset.planEdit || b.dataset.planUse || b.dataset.planClear || b.dataset.planOk || b.dataset.planRedo);
    if (!item) return;
    if (ed) return openPlanEditor(item, ed.dataset.planMode);
    const call = (url, body) => adminApi(url, { method: url.endsWith('/plan') ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(body) });
    try {
      b.disabled = true;
      let r;
      if (use) r = await call(`/api/admin/items/${encodeURIComponent(item.id)}/plan`, item.planSuggest);
      else if (clr) r = await call(`/api/admin/items/${encodeURIComponent(item.id)}/plan`, { clear: true });
      else if (ok) r = await call(`/api/admin/items/${encodeURIComponent(item.id)}/jobs/${encodeURIComponent(ok.dataset.job)}/check`, { ok: true });
      else {
        const job = ((item.plan && item.plan.jobs) || []).find((j) => j.id === redo.dataset.job);
        // (#337 Part B, dialog B: which of the part's pieces go back, who pays, and Management's charge.)
        const parts = remakeCheckParts({
          lines: job && job.pieceLines, remade: Boolean(job && job.redoPieces), house: (job && job.house && job.house.houseName) || '', noBlank: item.blanksOurs === false,
          cost: (pieces) => call(`/api/admin/items/${encodeURIComponent(item.id)}/remake-cost`, { jobId: redo.dataset.job, pieces }),
        });
        // (#340 F3 b8: on an item with finishes, «المشكلة في إيه؟» for what this step did, and after the first step «إيه اللي هيتعاد؟».)
        const st = job && item.plan.steps.find((x) => x.id === job.step);
        const stepN = st ? item.plan.steps.indexOf(st) + 1 : 1;
        const stepPasses = st && item.finishJob ? item.finishJob.order.filter((x) => x.kind === 'pass' && (st.sides || []).some((sid) => String(sid).startsWith(`fin-${x.pass}-`))).map((x) => x.pass) : null;
        const whereF = st ? redoWhereField(item, { passes: stepPasses, print: (st.sides || []).some((sid) => !String(sid).startsWith('fin-')) }) : null;
        const scopeF = whereF && stepN > 1 ? { key: 'scope', type: 'radio', label: t('house.redoScope'), value: 'step', options: [{ value: 'step', label: t('house.redoScope.step') }, { value: 'all', label: t('house.redoScope.all') }] } : null;
        const got = await askForm({ title: t('plan.redo'), note: t('plan.redoAsk'), fields: [{ key: 'reason', label: t('plan.redoLabel'), type: 'text' }, ...[whereF, scopeF].filter(Boolean), ...parts.fields], ok: t('plan.redo'), ready: parts.ready, check: (v) => parts.check(v, !String(v.reason || '').trim() ? t('plan.redoAsk') : whereF && !(v.where && v.where.length) ? t('house.redoWhere.need') : '') });
        if (!got) { b.disabled = false; return; }
        const chosen = parts.pick(got);
        r = await call(`/api/admin/items/${encodeURIComponent(item.id)}/jobs/${encodeURIComponent(redo.dataset.job)}/check`, { ok: false, reason: got.reason, redoPays: got.pays === 'us' ? 'us' : 'house', from: 'plan', ...(chosen ? { redoPieces: chosen } : {}), ...(whereF ? { redoWhere: got.where } : {}), ...(scopeF ? { redoScope: got.scope === 'all' ? 'all' : 'step' } : {}) });
      }
      Object.assign(item, { plan: r.plan, planSuggest: r.planSuggest, house: r.house });
      rerenderQueue();
      toast(t(use ? 'plan.saved' : clr ? 'plan.cleared' : ok ? (r.plan && r.plan.done ? 'plan.allDone' : 'plan.checked') : 'plan.toRedo'));
    } catch (err) {
      b.disabled = false;
      toast(err.message, 'error');
    }
  });
  /** The item's product codes on its job card (#140), as on «عند المطابع والورش»: one, or each line's. */
  function jobSkus(item) {
    // (#150: an item whose sizes have different codes shows each under its size in the table above; this block is
    // only for one code.)
    if (item.skuLines && hasQty(item)) return '';
    const list = [...new Set(item.skuLines ? item.skuLines.map((l) => l.sku) : item.sku ? [item.sku] : [])].filter(Boolean);
    return list.length ? `<p class="na-job-sku" data-job-sku><span class="muted">${esc(t('hj.d.sku'))}:</span> ${list.map((c) => `<bdi class="na-sku" dir="ltr">${esc(c)}</bdi>`).join(' ')}</p>` : '';
  }
  function jobPanelHtml(id) {
    const item = itemById(id);
    if (!item || IN_REVIEW.has(item.status) || item.status === 'printed' || item.status === 'shipped') return '';
    const shots = (item.sides || []).filter((x) => x.previewUrl);
    const urls = shots.map((x) => x.previewUrl);
    const title = tr(item.productName);
    const zoomIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>';
    const pics = shots.length ? `<div class="na-shot">${shots.map((x, k) => `<button type="button" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="${k}" data-zoom-title="${esc(title)}" aria-label="${esc(t('job.enlargeAria'))}${shots.length > 1 ? ` (${esc(tr(x.name))})` : ''}"><img src="${esc(x.previewUrl)}" alt=""><span class="cap">${zoomIcon}${esc(t('job.enlarge'))}</span></button>`).join('')}</div>` : '';
    // Many pages (a booklet, a calendar): the cover large and every page small with its number under it, each opening
    // the large viewer at that page; one column each squeezed them into thin strips (Management, 1 Dec 2026).
    const many = shots.length > 4;
    const pages = many ? `<div class="na-pages"><button type="button" class="na-pages-cover" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="0" data-zoom-title="${esc(title)}" aria-label="${esc(t('job.enlargeAria'))} (${esc(tr(shots[0].name))})"><img src="${esc(shots[0].previewUrl)}" alt=""><span class="cap">${zoomIcon}${esc(t('job.browse', { n: POD.num(shots.length) }))}</span></button>
      <div class="na-pages-grid" role="list">${shots.map((x, k) => `<button type="button" role="listitem" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="${k}" data-zoom-title="${esc(title)}" aria-label="${esc(tr(x.name))}"><img src="${esc(x.previewUrl)}" alt="" loading="lazy"><span>${esc(POD.num(k + 1))}</span></button>`).join('')}</div></div>` : '';
    const files = (item.sides || []).map((x) => printFiles(item, x)).join('') + finishFilesCard(item) + previewFile(item);
    const c = item.customer || {};
    const sent = item.house || item.plan ? '' : sendHistory(item);
    const actions = mainActions(item, true);
    return `<header class="na-panel-head na-job-head">
        <div class="na-job-h"><h2 id="na-panel-h">${esc(title)}</h2> ${jobPill(item)}${item.finishJob && item.finishJob.black ? '' : procTag(item)}${finishPills(item)}${orderTag(item)}${latePill(item)}${expressPill(item)}${samplePill(item)}${giftPill(item)}${importBadge(item)}${piecesPill(item)}</div>
        ${panelX()}
        <div class="na-job-sub"><span>${esc([item.orderNumber, t('admin.spec.itemOf', { i: item.position, n: item.of })].join(SEP()))}</span> <button class="link-btn" type="button" data-show-order="${esc(item.orderId)}" data-number="${esc(item.orderNumber)}">${esc(t('admin.showOrder'))}</button></div>
        ${pickAlone === item.id ? `<p class="na-note na-pick-alone" role="status" data-pick-alone>${tIsolated('pq.pick.alone', {}, { product: title })}</p>` : ''}
        ${houseLine(item)}${whLine(item)}${whActs(item)}${sampleNote(item)}
      </header>
      <div class="na-panel-body">
        ${finCheckCards(item)}
        <section class="na-card na-job-top${shots.length === 1 ? ' one' : ''}${many ? ' many' : ''}">${many ? pages : pics}<div class="na-job-spec"><h3>${esc(t('job.spec'))}</h3>${spec(item, true)}${jobSkus(item)}</div></section>
        ${importInfo(item) ? `<section class="na-card">${importInfo(item)}</section>` : ''}
        ${files.trim() ? `<section class="na-card na-job-files">${files}</section>` : ''}
        ${!item.plan && (sent || sendOpen.has(item.id)) ? `<section class="na-card na-job-send">${sent}${sendPanel(item)}</section>` : ''}
        ${planCard(item)}
        <details class="na-fold na-job-who"><summary>${esc(t('job.customer'))}</summary><div class="in"><dl class="spec">${customerFacts(c)}</dl></div></details>
        ${backPanel(item)}
      </div>
      ${can('production') || can('orders.work') ? `<div class="na-actions">${actions}</div>` : ''}`;
  }

  /**
   * Any item's details and files, from its order's panel: a past order too (shipped, delivered, cancelled), which has
   * left «الإنتاج» (Management, 2 Dec 2026: "how can I see past orders with all details and files?"). The job card's
   * pictures, spec, codes and every file, with what was sent to printers & workshops; nothing that changes the order.
   */
  function filesPanelHtml(id) {
    const item = anyItem(id);
    if (!item) return '';
    const shots = (item.sides || []).filter((x) => x.previewUrl);
    const urls = shots.map((x) => x.previewUrl);
    const title = tr(item.productName);
    const many = shots.length > 4;
    const pics = shots.length ? (many
      ? `<div class="na-pages"><button type="button" class="na-pages-cover" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="0" data-zoom-title="${esc(title)}" aria-label="${esc(t('job.enlargeAria'))} (${esc(tr(shots[0].name))})"><img src="${esc(shots[0].previewUrl)}" alt=""><span class="cap">${esc(t('job.browse', { n: POD.num(shots.length) }))}</span></button>
      <div class="na-pages-grid" role="list">${shots.map((x, k) => `<button type="button" role="listitem" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="${k}" data-zoom-title="${esc(title)}" aria-label="${esc(tr(x.name))}"><img src="${esc(x.previewUrl)}" alt="" loading="lazy"><span>${esc(POD.num(k + 1))}</span></button>`).join('')}</div></div>`
      : `<div class="na-shot">${shots.map((x, k) => `<button type="button" data-zoom-open="${esc(JSON.stringify(urls))}" data-zoom-at="${k}" data-zoom-title="${esc(title)}" aria-label="${esc(t('job.enlargeAria'))}${shots.length > 1 ? ` (${esc(tr(x.name))})` : ''}"><img src="${esc(x.previewUrl)}" alt=""><span class="cap">${esc(t('job.enlarge'))}</span></button>`).join('')}</div>`) : '';
    const files = item.filesGone ? (can('files') ? `<p class="notice small" data-files-gone>${esc(t('admin.filesGoneBook'))}</p>` : '')
      : (item.sides || []).map((x) => printFiles(item, x)).join('') + finishFilesCard(item) + previewFile(item);
    const sent = (item.sends || []).length ? sendHistory(item) : '';
    return `<header class="na-panel-head na-job-head">
        <div class="na-job-h"><h2 id="na-panel-h">${esc(title)}</h2> ${pill(item.status)}${procTag(item)}${giftPill(item)}${importBadge(item)}${piecesPill(item)}</div>
        ${panelX()}
        <div class="na-job-sub"><span>${esc([item.orderNumber, t('admin.spec.itemOf', { i: item.position, n: item.of })].join(SEP()))}</span> <button class="link-btn" type="button" data-show-order="${esc(item.orderId)}" data-number="${esc(item.orderNumber)}">${esc(t('admin.backToOrder'))}</button></div>
      </header>
      <div class="na-panel-body" data-files-panel="${esc(item.id)}">
        <section class="na-card na-job-top${shots.length === 1 ? ' one' : ''}${many ? ' many' : ''}">${pics}<div class="na-job-spec"><h3>${esc(t('job.spec'))}</h3>${spec(item, true)}${jobSkus(item)}</div></section>
        ${importInfo(item) ? `<section class="na-card">${importInfo(item)}</section>` : ''}
        ${files.trim() ? `<section class="na-card na-job-files">${files}</section>` : ''}
        ${sent ? `<section class="na-card na-job-send">${sent}</section>` : ''}
      </div>`;
  }

  /**
   * One order (QA #67, approved «افتح الطلب»): the dashboard's own order box beside the list, each part in its own card,
   * every real button working there (shipping, payment, cancel, refunds, notes). From All orders, the work queue
   * («سجّل الشحن», «اعرض الطلب», «راجع الدفع»), Today and the search box.
   */
  function orderPanelHtml(id) {
    const o = orderById(id);
    if (!o) return '';
    return `<header class="na-panel-head na-order-head">
        <div class="na-job-h"><h2 id="na-panel-h">${esc(o.number)}</h2> ${orderPill(o)} ${payPill(o)}${o.delivery && o.delivery.speed === 'express' ? ` <span class="pill dlv-express-pill">${esc(t('delivery.express'))}</span>` : ''}</div>
        ${panelX()}
      </header>
      <div class="na-panel-body">${shipBox(o)}</div>`;
  }
  /** Open an order beside the list, wherever the button is (the cursor in "Courier" when asked: «سجّل الشحن»). */
  function openOrderPanel(orderId, from, focusField) {
    openPanel('order', orderId, from);
    // (Read again as it opens: a piece checked in «الإنتاج» meanwhile unfolds its shipping part at once. #290)
    const had = orderById(orderId);
    if (had) {
      adminApi('/api/admin/orders?ids=' + encodeURIComponent(orderId)).then((r) => {
        const o = ((r && r.orders) || [])[0];
        if (!o) return;
        const changed = JSON.stringify(o.items.map((i) => i.status)) !== JSON.stringify(had.items.map((i) => i.status));
        orderCache.set(o.id, o);
        const k = lastOrders ? lastOrders.findIndex((x) => x.id === o.id) : -1;
        if (k >= 0) lastOrders[k] = o;
        if (changed && panel.kind === 'order' && panel.id === orderId) drawPanel(false, true);
      }).catch(() => {});
    }
    if (!focusField) return;
    let tries = 0;
    const focus = () => {
      const f = document.getElementById(`ship-${focusField}-${orderId}`);
      if (f && !f.disabled) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); return; }
      if (++tries < 40 && panel.kind === 'order' && panel.id === orderId) setTimeout(focus, 100);
    };
    focus();
  }

  // ---------- A picture opened large (every thumbnail; phones have no hover: QA #67, admin review A13) ----------
  // ✕ closes it, a tap on the picture doubles it (again: back to fit), arrows go through an item's sides.
  function openZoom(urls, at = 0, title = '') {
    const list = (urls || []).filter(Boolean);
    if (!list.length) return;
    document.querySelectorAll('.na-zoom').forEach((x) => x.remove());
    const back = document.activeElement;
    let i = Math.min(Math.max(0, at), list.length - 1);
    const z = document.createElement('div');
    z.className = 'na-zoom';
    z.setAttribute('role', 'dialog');
    z.setAttribute('aria-modal', 'true');
    z.setAttribute('aria-label', title || t('job.enlargeAria'));
    const hover = matchMedia('(hover: hover)').matches;
    const draw = () => {
      const big = z.classList.contains('big');
      z.innerHTML = `<div class="bar"><b>${esc(title)}</b><button type="button" data-zx aria-label="${esc(t('sh.close'))}">✕</button></div>
        <div class="view"><img src="${esc(list[i])}" alt=""></div>
        <div class="more">${list.length > 1 ? `<button type="button" data-zp aria-label="${esc(t('zoom.prev'))}">${POD.lang === 'ar' ? '→' : '←'}</button><span>${esc(POD.num(i + 1))} / ${esc(POD.num(list.length))}</span><button type="button" data-zn aria-label="${esc(t('zoom.next'))}">${POD.lang === 'ar' ? '←' : '→'}</button>` : ''}<span>${esc(t(big ? (hover ? 'zoom.fitClick' : 'zoom.fit') : (hover ? 'zoom.biggerClick' : 'zoom.bigger')))}</span></div>`;
    };
    const close = () => { z.remove(); document.removeEventListener('keydown', key, true); if (back && back.isConnected) back.focus({ preventScroll: true }); };
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (list.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const fwd = (e.key === 'ArrowLeft') === (POD.lang === 'ar'); i = (i + (fwd ? 1 : list.length - 1)) % list.length; z.classList.remove('big'); draw(); }
    };
    z.addEventListener('click', (e) => {
      if (e.target.closest('[data-zx]')) return close();
      if (e.target.closest('[data-zp]')) { i = (i + list.length - 1) % list.length; z.classList.remove('big'); return draw(); }
      if (e.target.closest('[data-zn]')) { i = (i + 1) % list.length; z.classList.remove('big'); return draw(); }
      if (e.target.closest('.view img')) { z.classList.toggle('big'); return draw(); }
      if (e.target.closest('.view')) close();
    });
    document.addEventListener('keydown', key, true);
    draw();
    document.body.appendChild(z);
    z.querySelector('[data-zx]').focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zoom-open]');
    if (!b) return;
    let urls = [];
    try { urls = JSON.parse(b.dataset.zoomOpen); } catch (err) { urls = []; }
    openZoom(urls, Number(b.dataset.zoomAt) || 0, b.dataset.zoomTitle || '');
  });

  // ---------- Orders: shipping, delivery and payment ----------
  let notifySt = null; // which notification channels are set up
  let emailReady = null; // email sending set up (from the session: the team can't read the notifications card)
  const shipDraft = {}; // order id -> unsaved field values
  const shipMsg = {}; // order id -> { text, ok }
  // After Finance records a transfer that makes an order paid: the next transfer waiting to be checked, in the same panel
  // (#285, approved design card 3). order id -> transfers still waiting after it (0: «مفيش تحويلات تانية مستنية»).
  const payNext = {};
  /** The transfers waiting to be checked, oldest first: only those whose row reads «تحويل للمراجعة» (not waiting for
   * Management's approval of an overpayment, not cancelled, not expired: #285 point 1). */
  async function transfersToCheck(except) {
    const view = JSON.stringify({ pay: 'check', sort: 'old', limit: 2000 });
    const r = await adminApi('/api/admin/orders?view=' + encodeURIComponent(view));
    return (r.orders || []).filter((o) => o.id !== except && !o.cancelled && o.payment && payState(o) === 'check' && prepaid(o));
  }
  const SHIP_FIELDS = ['courier', 'trackingNumber', 'trackingUrl', 'eta'];
  const COURIERS = () => ['Bosta', 'Aramex', t('ship.courier.egyptPost'), 'Mylerz', 'J&T Express', 'SMSA', 'DHL', t('ship.courier.own')];
  const isDelivered = (o) => o.status === 'delivered' || Boolean(o.shipment && o.shipment.deliveredAt);
  const isShipped = (o) => isDelivered(o) || o.status === 'shipped' || Boolean(o.shipment && o.shipment.shippedAt);
  const orderState = (o) => (isDelivered(o) ? 'delivered' : o.status);
  // (A cancelled order said "Ship.Status.Cancelled": admin review fault 1, QA #43.)
  // (Every piece done and not shipped yet: «جاهزة للشحن», the chip's own words, not «قيد التنفيذ». #282 F14)
  const readyToShip = (o) => !o.cancelled && !isShipped(o) && (o.items || []).length > 0 && o.items.every((i) => i.status === 'printed' || i.status === 'shipped');
  const orderPill = (o) => (readyToShip(o) ? `<span class="pill delivered">${esc(t('of.chip.ready'))}</span>` : statusPill(orderState(o)));
  const statusPill = (s) => `<span class="pill ${s === 'delivered' ? 'delivered' : s === 'shipped' ? 'shipped' : s === 'received' ? 'queued' : s === 'in_review' ? 'review' : s === 'cancelled' ? 'cancelled' : 'printing'}">${esc(t('ship.status.' + s))}</span>`;
  const isPaid = (o) => Boolean(o.payment && o.payment.status === 'paid');
  // (Paid in advance: the transfer's own states, as the owner approved them, 28 Nov: QA #30.)
  const prepaid = (o) => Boolean(o && o.payment && o.payment.method && o.payment.method !== 'cod');
  const payState = (o) => {
    const p = o.payment || {};
    if (p.status === 'paid') return 'paid';
    if (p.status === 'expired') return 'expired';
    if (p.approvalWaiting) return 'approval';
    if (p.status === 'checking') return 'check';
    return 'waiting';
  };
  // (A cancelled order waits for no money: no «مستنية الدفع» beside «اتلغى». #282.)
  const payPill = (o) => (o.cancelled && !isPaid(o) ? '' : prepaid(o)
    ? `<span class="pill ${{ paid: 'pay-paid', check: 'pay-check', approval: 'pay-check', expired: 'pay-off', waiting: 'pay-pending' }[payState(o)]}">${esc(t('dpay.pill.' + payState(o)))}</span>`
    : `<span class="pill ${isPaid(o) ? 'pay-paid' : 'pay-pending'}">${esc(t(isPaid(o) ? 'ship.paid' : 'ship.unpaid'))}</span>`);
  const sumReceived = (p) => Math.round(((p && p.received) || []).reduce((n, r) => n + (Number(r.amount) || 0), 0) * 100) / 100;
  /** What the amount typed will do, said before anything is pressed (owner's approved screens). */
  function payHint(o, typed) {
    const p = o.payment || {};
    const due = Number(p.amount) || 0;
    const got = sumReceived(p);
    const n = exactAmount(typed); // (read as it will be saved: "1,5" is 1.50 here too, never 15. QA #76)
    if (!n || n <= 0) return '';
    const total = Math.round((got + n) * 100) / 100;
    if (total > due * 1.05 + 0.004 && role !== 'owner') return t('dpay.hint.approval', { amount: money(n) });
    if (total + 0.004 >= due) return total > due + 0.004 ? t('dpay.hint.more', { extra: money(total - due) }) : t('dpay.hint.full');
    return t('dpay.hint.less', { amount: money(n), left: money(due - total), h: POD.num(p.holdHours || 24) });
  }
  const leftTime = (iso) => {
    const ms = Date.parse(iso) - Date.now();
    if (!(ms > 0)) return '';
    const h = Math.floor(ms / 3600e3);
    const m = Math.floor((ms % 3600e3) / 60e3);
    return t('dpay.left', { h: POD.num(h), m: POD.num(m) });
  };
  /**
   * What each screenshot says, read in the background (#103, 3c): the first line is what is written in it, the others
   * what to look at. «استخدم المبلغ ده» only fills the amount box: the team still checks the money arrived and confirms.
   */
  function shotReads(o, may) {
    const id = esc(o.id);
    return ((o.payment && o.payment.proofs) || []).filter((x) => x.shotRead).map((x) => {
      const r = x.shotRead;
      const tag = `<span class="na-tag" title="${esc(POD.date(x.at))}">${esc(t('dpay.read.shot', { n: POD.num(x.n) }))}</span>`;
      if (r.error) return `<div class="dpay-read" data-dpay-read="${x.n}">${tag} <span class="muted">${esc(t(r.error === 'limit' ? 'dpay.read.limit' : 'dpay.read.failed'))}</span></div>`;
      const lines = Array.isArray(r.lines && r.lines[POD.lang]) ? r.lines[POD.lang] : [];
      const use = may && typeof r.amount === 'number' && r.amount > 0 ? ` <button type="button" class="btn btn-sm" data-dpay-use="${id}" data-amount="${esc(String(r.amount))}">${esc(t('dpay.read.use'))}</button>` : '';
      return `<div class="dpay-read" data-dpay-read="${x.n}">${tag} <span dir="auto">${esc(lines[0] || '')}</span>${use}
        ${lines.slice(1).map((l) => `<p class="na-note warn small dpay-read-warn" dir="auto">${esc(l)}</p>`).join('')}</div>`;
    }).join('');
  }
  /** The transfer's box in the order's panel (owner's approved screens, 28 Nov: QA #30). */
  function transferBox(o) {
    const id = esc(o.id);
    const p = o.payment || {};
    const st = payState(o);
    const way = t('dpay.way');
    const due = Number(p.amount) || 0;
    // (People without amounts (Operations) get the payment's state and way only: it read «اتدفع ٠ ج.م.». 1 Dec 2026.)
    const hasAmt = AdminRoles.isAmount(p.amount);
    const got = sumReceived(p);
    const may = can('payments');
    // (The screenshots are for people who check payments: for the others (Operations) the server refuses them, and the
    // box showed a broken picture. #282 F22.)
    const shots = !may ? '' : (p.proofs || []).map((x) => `<button type="button" class="dpay-shot" data-proof="${id}" data-n="${x.n}" title="${esc(t('dpay.shot'))}"><img alt="" data-proof-src="/api/admin/orders/${id}/proofs/${x.n}"><span class="small">${esc(POD.date(x.at))}</span></button>`).join('');
    // (Management can take back a transfer recorded by mistake: QA #58.)
    const lines = (p.received || []).map((r, i) => `<li>${esc(money(r.amount))}${SEP()}${tIsolated('dpay.confirmedBy', { date: POD.date(r.at) }, { who: whoName(r.name) }) /* (the name in its own direction: #282 F28) */}${role === 'owner' ? ` <button class="link-btn small" type="button" data-dpay-unrecord="${id}" data-n="${i}" data-amount="${esc(String(r.amount))}">${esc(t('dpay.unrecord'))}</button>` : ''}</li>`).join('');
    if (st === 'paid') {
      return `<div class="dpay dpay-paid" data-dpay="${id}"><b>✓ ${esc(hasAmt ? t('dpay.paid', { amount: money(due) }) : `${t('admin.paidPill')}${SEP()}${way}`)}</b>
        ${o.delivery && o.delivery.by && !isShipped(o) && !o.cancelled ? `<p class="small">${esc(t('dpay.paidFrom', { date: day(o.delivery.by) }))}</p>` : ''}
        ${got > due + 0.004 ? `<p class="small">${esc(t('dpay.extraSaved', { extra: money(got - due) }))}</p>` : ''}
        <ul class="small dpay-lines">${lines}</ul>${may && typeof payNext[o.id] === 'number' ? (payNext[o.id] > 0
          ? `<p class="dpay-next"><button class="btn btn-primary" type="button" data-dpay-next="${id}">${esc(t('dpay.next', { n: POD.num(payNext[o.id]) }))} <span aria-hidden="true">${POD.lang === 'ar' ? '←' : '→'}</span></button></p>`
          : `<p class="muted dpay-next-none">${esc(t('dpay.nextNone'))}</p>`) : ''}${shots ? `<div class="dpay-shots">${shots}</div>` : ''}</div>`;
    }
    const field = (reopen) => (may ? `<div class="dpay-amount"><label for="dpay-amt-${id}">${esc(t('dpay.amount'))}</label><span class="row"><input type="text" inputmode="decimal" autocomplete="off" dir="ltr" id="dpay-amt-${id}" data-dpay-amt="${id}" placeholder="${esc(String(Math.max(0, Math.round((due - got) * 100) / 100)))}"> <span class="muted">${esc(t('dpay.egp'))}</span></span>
        <p class="small dpay-hint" data-dpay-hint="${id}" aria-live="polite"></p>
        <div class="row dpay-btns"><button class="btn btn-sm btn-primary" type="button" data-dpay-record="${id}" ${reopen ? 'data-reopen="1"' : ''} disabled>${esc(t(reopen ? 'dpay.reopen' : 'dpay.record'))}</button>
        ${!reopen && (p.proofs || []).length ? `<button class="btn btn-sm" type="button" data-dpay-notfound="${id}">${esc(t('dpay.notReceived'))}</button>` : ''}</div></div>` : '');
    if (st === 'expired') {
      return `<div class="dpay dpay-off" data-dpay="${id}"><b>${esc(t('dpay.expired', { h: POD.num(p.holdHours || 24) }))}</b><p class="small">${esc(t('dpay.expiredText'))}</p>
        ${p.toCredit ? `<p class="small">${esc(t('dpay.toCredit', { amount: money(p.toCredit) }))}</p>` : ''}${shots ? `<div class="dpay-shots">${shots}</div>` : ''}
        ${field(true)}${role === 'owner' ? `<button class="btn btn-sm" type="button" data-dpay-credit="${id}">${esc(t('dpay.saveCredit'))}</button>` : ''}</div>`;
    }
    return `<div class="dpay" data-dpay="${id}">
      <p><b>${esc(t(st === 'check' ? (may ? 'dpay.checkTitle' : 'dpay.checkOthers') : st === 'approval' ? 'dpay.approvalTitle' : 'dpay.waitTitle'))}</b></p>
      ${shots ? `<div class="dpay-shots">${shots}</div>${shotReads(o, may)}` : may ? `<p class="small muted">${esc(t('dpay.noShot'))}</p>` : ''}
      <dl class="spec small">
        <dt>${esc(t('dpay.payingBy'))}</dt><dd>${esc(way)}${SEP()}<bdi dir="ltr">${esc(p.payTo || '')}</bdi></dd>
        ${hasAmt ? `<dt>${esc(t('dpay.due'))}</dt><dd><b>${esc(money(due))}</b>${got ? `${SEP()}${esc(t('dpay.gotSoFar', { got: money(got), left: money(Math.max(0, due - got)) }))}` : ''}</dd>` : ''}
        ${p.dueAt ? `<dt>${esc(t('dpay.heldUntil'))}</dt><dd>${esc(POD.date(p.dueAt))}${leftTime(p.dueAt) ? ` (${esc(leftTime(p.dueAt))})` : ''}</dd>` : ''}
      </dl>
      ${lines ? `<ul class="small dpay-lines">${lines}</ul>` : ''}
      ${p.approvalWaiting ? `<p class="notice small">${esc(t('dpay.approvalWaiting', { amount: money(p.approvalWaiting.amount), who: p.approvalWaiting.by || '' }))}</p>` : field(false)}
      ${p.notFound ? `<p class="small muted">${esc(t('dpay.notFoundSaid', { date: POD.date(p.notFound) }))}</p>` : ''}
    </div>`;
  }
  /** A calendar day (YYYY-MM-DD) as the dashboard shows days: "Thu 26 Nov"; withYear adds the year when it isn't this year. */
  const day = (ymd, withYear = false) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) return ymd || '';
    const year = withYear === 'always' || (withYear && Number(ymd.slice(0, 4)) !== new Date().getFullYear());
    return new Date(ymd + 'T12:00:00Z').toLocaleDateString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  };
  const shipValue = (o, k) => {
    const v = shipDraft[o.id] && shipDraft[o.id][k] !== undefined ? shipDraft[o.id][k] : (o.shipment && o.shipment[k]) || '';
    return k === 'trackingNumber' ? trackingText(v) : v;
  };
  const TIMELINE_STEPS = ['placed', 'production', 'printed', 'shipped', 'delivered'];
  function timelineOf(o) {
    if (Array.isArray(o.timeline) && o.timeline.length) return o.timeline;
    // Older server answers without a timeline: what we know.
    const sh = o.shipment || {};
    return TIMELINE_STEPS.map((step) => ({ step, at: step === 'placed' ? o.createdAt : step === 'shipped' ? sh.shippedAt || null : step === 'delivered' ? sh.deliveredAt || null : null }));
  }
  /** A tracking number in 0-9 ("٧٧٨٨-AB" typed on an Arabic keyboard is 7788-AB for the courier and the English email). */
  const trackingText = (v) => POD.latinDigits(v);
  /**
   * Courier · tracking number · delivered / expected day, each part in its own direction (QA 25 Nov: in one <bdi>
   * "Bosta بوسطة", "7788-AB" and the date ran into each other: "AB · Delivered … 11:15-٧٧٨٨ · Bosta بوسطة").
   */
  /** The day the customer expects it: the one the shop set (as their order page shows it), else the promised one (QA 26 Nov). */
  const dueDay = (o) => (dueIsCourier(o) ? o.shipment.eta : o.delivery ? o.delivery.by : '');
  /** The day shown is the courier's (typed in the shipping form, not delivered yet), not the one promised to the customer. */
  const dueIsCourier = (o) => Boolean(o.shipment && /^\d{4}-\d{2}-\d{2}/.test(o.shipment.eta || '') && !o.shipment.deliveredAt);
  function shipNote(o) {
    const sh = o.shipment || {};
    const bits = [];
    if (sh.courier) bits.push(`<bdi dir="auto">${esc(sh.courier)}</bdi>`);
    if (sh.trackingNumber) bits.push(`<bdi dir="ltr">${esc(trackingText(sh.trackingNumber))}</bdi>`);
    if (isDelivered(o) && sh.deliveredAt) bits.push(`<bdi>${esc(t('ship.deliveredOn', { date: POD.date(sh.deliveredAt) }))}</bdi>`);
    else if (isShipped(o) && sh.eta) bits.push(`<bdi>${esc(t('ship.etaShort', { date: day(sh.eta) }))}</bdi>`);
    return bits.length ? `<span class="ship-note">${bits.join(esc(SEP()))}</span>` : '';
  }
  /**
   * An amount read exactly as typed (QA #44): Arabic or Western digits, one decimal mark ("." "," or "٫"), at most two
   * decimals; a minus sign, letters or anything else: NaN (refused, never guessed).
   */
  const exactAmount = (v) => {
    const x = POD_AMOUNT.amountText(String(v == null ? '' : v));
    return x !== null && /^\d{1,7}(\.\d{1,2})?$/.test(x) ? Number(x) : NaN;
  };
  /**
   * A form's check that asks before a comma is saved as a decimal mark (the owner's decision on QA #76: "1,5" is never
   * saved without «قصدك ١٫٥٠ ج.م.؟»). The first press of the button with such an amount shows the question in the
   * form; the same amount pressed again is the answer yes; an amount changed since is asked about again.
   */
  const commaSure = (check, okKey) => {
    let sure = null;
    return (v) => {
      const typed = String(v.amount || '');
      if (typed !== sure) sure = null; // (an answer is for the amount it was asked about)
      const bad = check(v);
      if (bad) return bad;
      if (!POD_AMOUNT.commaAsDecimal(typed) || sure === typed) return '';
      sure = typed;
      return t('ord.commaSure', { amount: money(exactAmount(typed)), ok: t(okKey) });
    };
  };
  /** Who did it, in words ("owner" is the emergency login's id: it read «عن طريق owner». Admin review A19.) */
  const whoName = (by) => (!by ? '' : by === 'owner' ? t('me.emergencyName') : by === 'system' ? t('ord.bySystem') : by);
  /**
   * A small form in the page (admin review A7): { title, note, fields: [{ key, label, type, inputmode, dir }], ok,
   * danger, check(values) -> message or '' }. Resolves the values, or null when closed.
   */
  /**
   * The cash book's places (the finance panel), for "arrived in" / "paid back from" when a payment or a refund is
   * recorded: read once; none (an older server, or no access) and the server goes by how the customer paid.
   */
  async function cashPlaces() {
    if (cashPlacesList) return cashPlacesList;
    if (!can('payables')) return [];
    try {
      const r = await adminApi('/api/admin/finance/settings');
      cashPlacesList = (r.places || []).filter((x) => !x.archived);
    } catch (e) { return []; }
    return cashPlacesList;
  }
  const placeLabel = (x) => (x.name && typeof x.name === 'object' ? x.name[POD.lang] || x.name.en : String(x.name || x.id));
  /** Where a customer's money most likely is, by how they paid (as the server guesses when nobody chose). */
  const placeGuess = (list, method) => {
    const kind = method === 'wallet' || method === 'transfer' ? 'wallet' : method === 'instapay' ? 'instapay' : method === 'card' || method === 'online' ? 'bank' : 'cash';
    return (list.find((x) => x.kind === kind) || list[0] || {}).id || '';
  };
  const placeField = (list, key, label, method) => (list.length ? [{ key, label, type: 'select', options: list.map((x) => ({ value: x.id, label: placeLabel(x) })), value: placeGuess(list, method) }] : []);
  /**
   * «على حساب مين؟» when a job is made again (no printing in house, Management 3 Dec 2026, #240 N-3): the printer or
   * workshop by default (made again free, our spoiled blank on its account); «علينا إحنا» for Management only.
   */
  /** «(name)» kept whole in its own direction, brackets and all: on a phone the brackets split from a Latin name (#347). */
  const inBrackets = (name) => `\u2068(${name})\u2069`;
  function paysField(house, { noBlank = false } = {}) {
    // (The makers' names in their own direction inside the Arabic line: «(Cairo Print + …)» was mixed into it. #321)
    // (#337: with no blank of ours, the choice names no spoiled blank: house.paysHouseNoBlank.)
    const options = [{ value: 'house', label: t(noBlank ? 'house.paysHouseNoBlank' : 'house.paysHouse', { house: inBrackets(house || t('house.paysHouseAny')) }) }];
    if (role === 'owner') options.push({ value: 'us', label: t('house.paysUs') });
    // (#321: choices whose words wrap, read in full on a phone; a closed list cut them mid-name.)
    return { key: 'pays', label: t('house.paysWho'), type: 'radio', value: 'house', options };
  }
  /**
   * #337 Part B (Management, 5 Dec 2026): a check's «فيها مشكلة» asks which pieces go back. The parts the two dialogs
   * share (A in «عند المطابع والورش», B in a work plan's part): the pieces field (nothing chosen at first), «على حساب مين؟»
   * with that job's own printer or workshop, and Management's charge line (only with the pieces field). Returns
   * { fields, ready, pick(v), check(v, reasonText) }: `fields` go after the dialog's reason; `check` says the reason's
   * sentence first, then remake.pickOne, and puts the focus on the first field that fails.
   *   lines: the job's pieceLines (null: one piece or one pack); remade: limited to a remake's pieces; hint: remake.whichHint;
   *   house, noBlank: for paysField; cost(pieces, pays): the server's { amount, price, count, noPrice } (POST …/remake-cost).
   */
  function remakeCheckParts({ lines = null, remade = false, hint = true, house = '', noBlank = false, cost = null, ticks = null } = {}) {
    const P2 = window.AskPieces;
    // (#337 R2: `ticks` { kind, rows }: a names list or a photo set gets the tick list instead of the counters.)
    const tickUse = Boolean(ticks && Array.isArray(ticks.rows) && ticks.rows.length && P2 && P2.buildTicks);
    const use = tickUse || Boolean(Array.isArray(lines) && lines.length && P2);
    const packs = !tickUse && use && lines.every((l) => l.pack);
    const fields = [];
    if (tickUse) {
      fields.push({ key: 'pieces', type: 'pieces', opts: {
        kind: ticks.kind, rows: ticks.rows, ticks: {}, legend: t(ticks.kind === 'names' ? 'ticks.remakeWhichNames' : 'ticks.remakeWhichPhotos'), hints: hint ? [t('remake.whichHint')] : [],
        ...(remade ? { total: (n, all, words) => (n === 1 && all === 1 ? t('remake.totalRemade.oneOfOne') : t('remake.totalRemade', { pieces: words, of: POD.num(all) })) } : {}),
      } });
    } else if (use) {
      fields.push({
        key: 'pieces', type: 'pieces',
        opts: {
          lines, counts: {}, head: true,
          legend: t(packs ? 'remake.whichPacks' : 'remake.which'), hints: hint ? [t(packs ? 'remake.packsOnly' : 'remake.whichHint')] : [],
          total: (k, all) => (k ? t(remade ? 'remake.totalRemade' : 'remake.total', { pieces: P2.count(k, packs), of: POD.num(all) }) : t('remake.none', { of: packs ? POD.num(all) : P2.count(all, false) })),
        },
      });
    }
    fields.push(paysField(house, { noBlank }));
    if (use && role === 'owner' && cost) fields.push({ key: 'cost', type: 'line', cls: 'na-note', text: '', hidden: true });
    let dlgNow = null;
    let timer = null;
    let seq = 0;
    const ready = (dlg, w) => {
      dlgNow = dlg;
      const pw = w.pieces;
      const costEl = dlg.querySelector('[data-ask-line="cost"]');
      if (!pw || !costEl) return;
      const paint = () => {
        const k = tickUse ? pw.ticked() : pw.total();
        const payUs = (dlg.querySelector('[name="pays"]:checked') || {}).value === 'us';
        if (!k) { costEl.hidden = true; return; }
        costEl.hidden = false;
        if (!payUs) { costEl.textContent = t(`remake.cost.house.${P2.form(k)}`, { house: house || t('house.paysHouseAny') }); return; }
        costEl.textContent = t('remake.costing');
        clearTimeout(timer);
        const mine = ++seq;
        timer = setTimeout(async () => {
          try {
            const r = await cost(pw.pieces());
            if (mine !== seq) return;
            costEl.textContent = r.noPrice ? t('remake.cost.noPrice', { house: house || t('house.paysHouseAny') }) : t('remake.cost.us', { amount: money(r.amount), n: POD.num(r.count), price: money(r.price) });
          } catch (e) { if (mine === seq) costEl.hidden = true; }
        }, 250);
      };
      dlg.addEventListener('ap-change', paint);
      dlg.addEventListener('change', paint);
      paint();
    };
    const check = (v, reasonBad) => {
      const none = use && !(v.pieces && v.pieces.length);
      const said = [reasonBad || '', none ? t(tickUse ? (ticks.kind === 'names' ? 'ticks.pickNames' : 'ticks.pickPhotos') : 'remake.pickOne') : ''].filter(Boolean).join(' ');
      if (said && dlgNow) {
        // (The focus on the first field that fails: the reason, else the first «+».)
        const first = reasonBad ? dlgNow.querySelector('textarea, input[type="text"]:not(.ap-search input)') : dlgNow.querySelector('.ap-search input, .ap-tick input, [data-ap-more]:not(:disabled)');
        if (first) setTimeout(() => first.focus(), 0);
        const ap = dlgNow.querySelector('.ask-pieces');
        if (ap) ap.classList.toggle('has-error', none);
      }
      return said;
    };
    const pick = (v) => (use && v.pieces && v.pieces.length ? v.pieces : null);
    // (What the request carries: redoPieces, or R2's redoRows / redoPrints.)
    const body = (v) => { const pk = pick(v); return !pk ? {} : tickUse ? (ticks.kind === 'names' ? { redoRows: pk } : { redoPrints: pk }) : { redoPieces: pk }; };
    return { fields, ready, check, pick, body, use, tickKind: tickUse ? ticks.kind : null };
  }
  /**
   * (#337: two more field types: `pieces`, the stepper field «أنهي قطع؟» (public/js/ask-pieces.js; `f.opts` its options; its
   * value is the pick [{ key, qty }]; the dialog then keeps to the screen, `pieces-fit`), and `line`, a fixed line of text
   * (`f.text`, `f.cls`; `f.hidden`) a caller may change while the dialog is open. `ready(dlg, widgets)` runs once it is open.)
   */
  /**
   * #340 F3 (part b point 8, part g point 5): «المشكلة في إيه؟» on an item with finishes, several can be on: the printing (not on
   * the black card), each pass, the cutting, the count. null for an item without finishes. `passes`: only these passes (a step's).
   */
  function redoWhereField(item, { passes = null, print = true } = {}) {
    const fj = item && item.finishJob;
    if (!fj) return null;
    const list = fj.order.filter((x) => x.kind === 'pass' && (!passes || passes.includes(x.pass)));
    return { key: 'where', type: 'checks', label: t('house.redoWhere'), options: [
      ...(fj.black || !print ? [] : [{ value: 'print', label: t('job.order.print') }]),
      ...list.map((x) => ({ value: x.pass, label: tr(x.name) })),
      { value: 'cut', label: t(item.productId === 'folders' ? 'job.order.cutFold' : 'job.order.cut') },
      { value: 'count', label: t('house.redoWhere.count') },
    ] };
  }
  function askForm({ title, note = '', fields, ok, danger = false, check = null, cancel = '', ready = null }) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'ask-form';
      const widgets = {};
      dlg.innerHTML = `<form method="dialog">
        <h3>${esc(title)}</h3>${note ? `<p class="muted">${esc(note)}</p>` : ''}
        ${fields.map((f, i) => (f.type === 'pieces' ? `<div data-ask-slot="${i}"></div>`
          : f.type === 'line' ? `<p class="${esc(f.cls || 'na-note')}" data-ask-line="${esc(f.key)}"${f.hidden || !f.text ? ' hidden' : ''}>${esc(f.text || '')}</p>`
          : f.type === 'checks' ? `<fieldset class="field ask-checks" data-ask-checks="${esc(f.key)}"><legend>${esc(f.label)}</legend><div class="ask-chips">${(f.options || []).map((x, k) => `<label class="check-chip" for="askf-${i}-${k}"><input id="askf-${i}-${k}" name="${esc(f.key)}" type="checkbox" value="${esc(x.value)}"${(f.value || []).includes(x.value) ? ' checked' : ''}> <span>${x.html || esc(x.label)}</span></label>`).join('')}</div></fieldset>`
          : f.type === 'radio' ? `<fieldset class="field ask-radios"><legend>${esc(f.label)}</legend>${(f.options || []).map((x, k) => `<label class="check ask-radio" for="askf-${i}-${k}"><input id="askf-${i}-${k}" name="${esc(f.key)}" type="radio" value="${esc(x.value)}"${x.value === f.value ? ' checked' : ''}> <span>${esc(x.label)}</span></label>`).join('')}</fieldset>`
          : f.type === 'check' ? `<label class="check ask-check" for="askf-${i}"><input id="askf-${i}" name="${esc(f.key)}" type="checkbox"${f.value === true ? ' checked' : ''}> <span>${esc(f.label)}</span></label>` : `<label class="field" for="askf-${i}"><span>${esc(f.label)}</span>${f.type === 'select'
          ? `<select id="askf-${i}" name="${esc(f.key)}">${(f.options || []).map((x) => `<option value="${esc(x.value)}"${x.value === f.value ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`
          : f.type === 'textarea'
          ? `<textarea id="askf-${i}" name="${esc(f.key)}" rows="3" maxlength="${Number(f.maxlength) || 500}" dir="auto">${esc(f.value || '')}</textarea>`
          : `<input id="askf-${i}" name="${esc(f.key)}" type="text" autocomplete="off" maxlength="200" ${f.inputmode ? `inputmode="${esc(f.inputmode)}"` : ''} dir="${esc(f.dir || 'auto')}"${f.value ? ` value="${esc(f.value)}"` : ''}>`}</label>`)).join('')}
        <p class="ask-form-msg small" role="alert" hidden></p>
        <div class="row ask-form-btns"><button class="btn ${danger ? 'btn-danger ask-danger' : 'btn-primary'}" value="ok" type="submit">${esc(ok)}</button><button class="btn" value="cancel" type="button" data-ask-close>${esc(cancel || t('me.cancel'))}</button></div>
      </form>`;
      fields.forEach((f, i) => {
        if (f.type !== 'pieces' || !window.AskPieces) return;
        // (#337 R2: `opts.kind` 'names' | 'photos': the tick list in the same field.)
        const w = (f.opts || {}).kind && AskPieces.buildTicks ? AskPieces.buildTicks(f.opts) : AskPieces.build(f.opts || {});
        widgets[f.key] = w;
        dlg.querySelector(`[data-ask-slot="${i}"]`).replaceWith(w.el);
        AskPieces.fit(dlg);
      });
      document.body.appendChild(dlg);
      const done = (v) => { dlg.close(); dlg.remove(); resolve(v); };
      dlg.querySelector('[data-ask-close]').addEventListener('click', () => done(null));
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
      dlg.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = Object.fromEntries(fields.filter((f) => f.type !== 'line').map((f) => { if (f.type === 'pieces') return [f.key, widgets[f.key] ? widgets[f.key].pieces() : []]; if (f.type === 'checks') return [f.key, [...dlg.querySelectorAll(`[name="${CSS.escape(f.key)}"]:checked`)].map((x) => x.value)]; const el = dlg.querySelector(f.type === 'radio' ? `[name="${CSS.escape(f.key)}"]:checked` : `[name="${CSS.escape(f.key)}"]`); return [f.key, f.type === 'check' ? el.checked : f.type === 'radio' ? (el ? el.value : '') : el.value.trim()]; }));
        const bad = check ? check(v) : '';
        if (bad) { const m = dlg.querySelector('.ask-form-msg'); m.textContent = bad; m.hidden = false; return; }
        done(v);
      });
      dlg.showModal();
      const first = dlg.querySelector('input, textarea');
      if (first) first.focus();
      Object.values(widgets).forEach((w) => w.reveal());
      if (ready) ready(dlg, widgets);
    });
  }
  /**
   * Everything about the order in its own box (admin review A3, QA #43): the products with colour and size, where it
   * goes (the street address and the customer's note, kept after shipping too), the phone to call, and the coupon.
   */
  // Gifts from Management (Gifts release 1): a gift can be added or taken off only by an owner, before shipping.
  const giftsOpen = (o) => role === 'owner' && !o.cancelled && !isShipped(o);
  function giftTag(g) {
    // (The card's words are written out under the gift, see giftCard: a tooltip can't be read on a phone. QA #99, G-9.)
    const title = g.surprise ? t('gift.surpriseHint') : '';
    return ` <span class="pill gift-tag" data-gift-tag${title ? ` title="${esc(title)}"` : ''}>${esc(t('gift.tag'))}${g.surprise ? ` <span class="muted">${esc(t('gift.surprise'))}</span>` : ''}</span>`;
  }
  /**
   * The words on a gift's card, written out under it, and for Management «عدّل كلام الكارت» until the order ships
   * (they were in a tooltip only, and could not be put right without taking the gift off: QA #99, G-9).
   */
  function giftCard(o, id, g, open) {
    const m = String((g && g.message) || '');
    if (!m && !open) return '';
    return `<span class="gift-card-msg" data-gift-msg="${esc(id)}">${m ? `<span class="muted">${esc(t('gift.message'))}:</span> <bdi dir="auto">${esc(m)}</bdi>` : `<span class="muted">${esc(t('gift.noMessage'))}</span>`}${open ? ` <button class="link-btn small" type="button" data-gift-edit="${esc(id)}" data-order="${esc(o.id)}">${esc(t(m ? 'gift.editMessage' : 'gift.addMessage'))}</button>` : ''}</span>`;
  }
  const giftRemove = (o, id) => `<button class="link-btn small gift-off" type="button" data-gift-remove="${esc(id)}" data-order="${esc(o.id)}">${esc(t('gift.remove'))}</button>`;
  // ("2 pieces" / «قطعتين»: the customer pages' words for a unit, js/i18n-gifts.js.)
  const extraQty = (x) => (window.PODGifts ? PODGifts.qtyText(x) : `${POD.num(Number(x.qty))} ${t('fin.unit.' + x.unit)}`);
  function orderFacts(o) {
    const c = o.customer || {};
    const open = giftsOpen(o);
    // (Each item's product code, #136: «1001-02-02», or each line's when its colours or sizes differ.)
    // (#150: an item whose sizes have different codes shows each under its size in the colour lines; the chips here are
    // for one code.)
    const skuChips = (i) => [...new Set(i.skuLines && hasQty(i) ? [] : i.skuLines ? i.skuLines.map((l) => l.sku) : i.sku ? [i.sku] : [])].map((c) => ` <span class="ord-sku" dir="ltr" data-ord-sku>${esc(c)}</span>`).join('');
    const items = (o.items || []).map((i) => `<li${i.gift ? ' class="is-gift"' : ''}><bdi>${esc(tr(i.productName))}</bdi>${colourSizeText(i).length ? ` <span class="muted">${esc(colourSizeText(i).join(SEP()))}</span>` : ''}${hasQty(i) ? ` ${qtySummary(i)}` : ''} ${pill(i.status)}${skuChips(i)}${i.gift ? giftTag(i.gift) : ''}${i.gift && open && ['queued', 'review'].includes(i.status) ? ` ${giftRemove(o, i.id)}` : ''}${i.gift ? giftCard(o, i.id, i.gift, open) : ''}${i.noSlip ? `<span class="ord-noslip" data-ord-noslip><span class="ord-ns-tag">⚠ ${esc(t('wh.ns.flag'))}</span><small>${esc(t('wh.ns.orderSub'))}</small></span>` : ''} <button class="link-btn small ord-files" type="button" data-item-files="${esc(i.id)}" data-order="${esc(o.id)}">${esc(t('admin.details'))}</button></li>`).join('');
    // wh: (above) «اتسلّم للمطبعة/الورشة من غير إيصال · أمين المخزن هيأكّدها» under an item flagged (picture ni-w2).
    const extras = (o.extras || []).map((x) => `<li class="is-gift" data-gift-extra="${esc(x.id)}"><bdi>${esc(x.name)}</bdi> <span class="muted">${esc(extraQty(x))}</span>${giftTag(x.gift || {})}${open ? ` ${giftRemove(o, x.id)}` : ''}${giftCard(o, x.id, x.gift || {}, open)}</li>`).join('');
    const add = open ? `<div class="gift-add-row"><button class="btn btn-sm" type="button" data-gift-add="${esc(o.id)}">${esc(t('gift.add'))}</button></div>` : '';
    return `<dl class="spec ord-facts">
        <dt>${esc(t('admin.col.items'))}</dt><dd><ol class="ord-items">${items}${extras}</ol>${add}</dd>
        <dt>${esc(t('admin.spec.shipTo'))}</dt><dd>${address(c)}</dd>
        ${c.phone ? `<dt>${esc(t('admin.spec.phone'))}</dt><dd><a href="tel:${esc(c.phone)}" dir="ltr">${esc(c.phone)}</a></dd>` : ''}
        ${notifyFacts(o)}
        ${o.coupon && o.coupon.code ? `<dt>${esc(t('ord.coupon'))}</dt><dd><bdi dir="ltr">${esc(o.coupon.code)}</bdi></dd>` : ''}
      </dl>`;
  }
  /**
   * A piece made again after the order was delivered (Get help → «اعملها تاني»: QA #80): where it is, and for the team
   * working on orders, "shipped" once it is finished (the customer is told) and "delivered" once it arrives.
   */
  function againBox(o) {
    const list = (o.items || []).filter((i) => i.again && i.again.state !== 'delivered');
    if (!list.length) return '';
    const work = can('orders.work') && !o.cancelled;
    const stateText = (a) => (a.state === 'shipped' ? t('again.shipped', { date: POD.date(a.shippedAt) }) : t(a.state === 'ready' ? 'again.ready' : 'again.making'));
    // (#337: the remade pieces in brackets after the item's name; «القطع الجديدة» when more than one.)
    const many = list.some((i) => (Number(i.again.count) || 1) > 1);
    // (#337 R2: the remade names, or the photos as «الصور ٧، ١٢».)
    const piecesOf = (i) => (!window.AskPieces ? ''
      : Array.isArray(i.again.rows) && i.again.rows.length && AskPieces.namesList ? ` (${AskPieces.namesList(i.again.rows, 3)})`
        : Array.isArray(i.again.prints) && i.again.prints.length && AskPieces.photosList ? ` (${AskPieces.photosList(i.again.prints)})`
          : Array.isArray(i.again.pieces) && i.again.pieces.length ? ` (${AskPieces.listText(i.again.pieces)})` : '');
    return `<div class="notice again-box" data-again-box><strong>${esc(t(many ? 'again.titleMany' : 'again.title'))}</strong>${list.map((i) => `
        <div class="again-row" data-again="${esc(i.id)}"><span><bdi>${esc(tr(i.productName) + piecesOf(i))}</bdi>: ${esc(stateText(i.again))}${i.again.trackingNumber ? ` <span class="muted small" dir="ltr">${esc(i.again.trackingNumber)}</span>` : ''}</span>
        ${work && i.again.state === 'ready' ? `<button class="btn btn-sm btn-primary" type="button" data-again-ship="${esc(i.id)}" data-order="${esc(o.id)}">${esc(t('again.ship'))}</button>` : ''}
        ${work && i.again.state === 'shipped' ? `<button class="btn btn-sm" type="button" data-again-deliver="${esc(i.id)}" data-order="${esc(o.id)}">${esc(t('again.deliver'))}</button>` : ''}</div>`).join('')}
      </div>`;
  }
  function shipBox(o) {
    const id = esc(o.id);
    // Shipping work for orders.work (Finance sees orders read-only); the invoice and the customer's order page
    // show the amounts (only for orders.amounts).
    // (A cancelled order: no save, shipped or delivered buttons, its boxes read-only: admin review fault 4, QA #43.)
    const work = can('orders.work') && !o.cancelled;
    const field = (k, type, extra = '') => `<div class="field"><label for="ship-${k}-${id}">${esc(t('ship.' + k))}</label><input type="${type}" id="ship-${k}-${id}" data-ship-field="${k}" data-order="${id}" value="${esc(shipValue(o, k))}" ${extra}${work ? '' : ' disabled'}></div>`;
    const steps = timelineOf(o).map((s) => `<li class="${s.at ? 'done' : ''}"><b>${esc(t('ship.step.' + s.step))}</b><span>${esc(s.at ? POD.date(s.at) : t('ship.notYet'))}</span></li>`).join('');
    const m = shipMsg[o.id];
    // (#290, approved design card 8: a paid order with pieces not yet checked: its shipping fields, their note and
    // buttons fold to one grey line until every piece is done (as the server checks before it ships). Not paid,
    // shipped, delivered and cancelled orders stay as they were.)
    const waitPieces = isPaid(o) && !o.cancelled && !isShipped(o) ? o.items.filter((i) => i.status !== 'printed' && i.status !== 'shipped').length : 0;
    const email = o.customer && o.customer.email;
    const hint = isShipped(o) ? '' : `<p class="muted small" style="margin:0">${esc(!email ? t('ship.noEmailHint') : (notifySt ? !notifySt.customerEmail : emailReady === false) ? t('ship.emailOffHint', { email }) : t('ship.emailHint', { email }))}</p>`;
    return `<div class="ship-box" data-ship-box="${id}">
      <div class="ship-head">
        <h3>${esc(t('ship.title', { number: o.number }))}</h3>
        ${orderPill(o)}
        <div class="ship-links">
          ${can('orders.amounts') ? `<button class="btn btn-sm" type="button" data-team-view="invoice" data-order="${id}">${esc(t('ship.invoice'))}</button>` : ''}
          <button class="btn btn-sm" type="button" data-team-view="order" data-order="${id}" title="${esc(t('ship.orderPageHint'))}">${esc(t('ship.orderPage'))}</button>
        </div>
      </div>
      ${prepaid(o) ? transferBox(o) : ''}
      ${orderFacts(o)}
      ${againBox(o)}
      <div><div class="muted small" style="margin-bottom:6px">${esc(t('ship.timeline'))}</div><ol class="ship-steps">${steps}</ol></div>
      ${waitPieces ? `<p class="na-note ship-wait" data-ship-wait="${id}">${esc(t('ship.waitPieces', { done: POD.num(o.items.length - waitPieces), n: POD.num(o.items.length) }))}</p>${m ? `<p class="ship-msg ${m.wait ? 'wait' : m.ok ? 'ok' : 'bad'}" aria-live="polite">${esc(m.text)}</p>` : ''}` : `<div class="ship-fields">
        ${field('courier', 'text', `list="ship-couriers" maxlength="60" autocomplete="off" placeholder="${esc(t('ship.courierPh'))}"`)}
        ${field('trackingNumber', 'text', 'maxlength="80" dir="ltr" autocomplete="off"')}
        ${field('trackingUrl', 'url', 'maxlength="500" dir="ltr" placeholder="https://…"')}
        ${field('eta', 'date', `dir="ltr" min="${esc(String(o.createdAt || '').slice(0, 10))}"`)}
      </div>
      ${work ? hint : ''}
      <div class="ship-actions">
        ${work ? `<button class="btn btn-sm" data-ship-save="${id}">${esc(t('ship.save'))}</button>
        ${isShipped(o) ? '' : `<button class="btn btn-sm btn-primary" data-ship-shipped="${id}">${esc(t('ship.markShipped'))}</button>`}
        ${isDelivered(o)
          ? `<button class="btn btn-sm" data-ship-delivered="${id}" data-value="">${esc(t('ship.undoDelivered'))}</button>`
          : `<button class="btn btn-sm ${isShipped(o) ? 'btn-primary' : ''}" data-ship-delivered="${id}" data-value="1">${esc(t('ship.markDelivered'))}</button>`}` : ''}
        <span class="ship-msg ${m ? (m.wait ? 'wait' : m.ok ? 'ok' : 'bad') : ''}" aria-live="polite">${m ? esc(m.text) : ''}</span>
      </div>`}
      ${orderExtras(o)}
    </div>`;
  }
  /**
   * Cancel, refund and the team's notes on an order (owner's decision, 28 Nov: QA #9). A team member's cancel or
   * refund waits for an owner; bringing a cancelled order back is an owner's.
   */
  function orderExtras(o) {
    const id = esc(o.id);
    const refunds = o.refunds || [];
    const refunded = refunds.reduce((n, r) => n + (Number(r.amount) || 0), 0);
    // (Only money that actually came in: credit the order used went back to the customer's wallet. QA #63.)
    const cash = prepaid(o) ? Math.min(sumReceived(o.payment), Number(o.payment.amount) || 0) : Number(o.total);
    const owed = o.cancelled && isPaid(o) && AdminRoles.isAmount(o.total) ? Math.max(0, Math.round((cash - refunded) * 100) / 100) : 0;
    const cancel = o.cancelled
      ? `<div class="notice ord-cancelled" data-ord-cancelled><strong>${esc(t('ord.cancelledOn', { date: POD.date(o.cancelled.at), who: whoName(o.cancelled.by) }))}</strong>${owed > 0 ? `<div class="small" data-ord-owed><b>${esc(t('ord.stillToRefund', { amount: money(owed) }))}</b></div>` : ''}<div><bdi dir="auto">${esc(o.cancelled.reason === 'notPaid' && o.cancelled.auto ? t('ord.reasonNotPaid') : o.cancelled.reason || '')}</bdi></div>${role === 'owner' ? `<button class="btn btn-sm" type="button" data-ord-uncancel="${id}">${esc(t('ord.uncancel'))}</button>` : ''}</div>`
      : !isShipped(o) && can('orders.work') ? `<button class="link-btn small ord-cancel-btn" type="button" data-ord-cancel="${id}">${esc(t('ord.cancel'))}</button>` : '';
    const refund = `${refunds.length ? `<ul class="ord-refunds small">${refunds.map((r) => `<li>${esc(t('ord.refundLine', { amount: AdminRoles.isAmount(r.amount) ? money(r.amount) : '', date: POD.date(r.at), who: whoName(r.by) }))}${r.note ? `${SEP()}<bdi dir="auto">${esc(r.note)}</bdi>` : ''}${role === 'owner' && r.id ? ` <button class="link-btn small" type="button" data-ord-unrefund="${id}" data-refund="${esc(r.id)}">${esc(t('ord.unrefund'))}</button>` : ''}</li>`).join('')}</ul>` : ''}${isPaid(o) && can('payments') && !(AdminRoles.isAmount(o.total) && refunded >= Number(o.total)) ? `<button class="btn btn-sm" type="button" data-ord-refund="${id}">${esc(t('ord.refund'))}</button>` : ''}`;
    const notes = o.teamNotes || [];
    const noteList = notes.length ? `<ul class="ord-notes small">${notes.map((n) => `<li><bdi dir="auto">${esc(n.text)}</bdi> <span class="muted">· ${esc(n.by || '')} · ${esc(POD.date(n.at))}</span></li>`).join('')}</ul>` : '';
    return `<div class="ord-extras" data-ord-extras>
        <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">${cancel}${refund}</div>
        <div class="ord-notes-box"><strong class="small">${esc(t('ord.notes'))}</strong>${noteList}
          <div class="row" style="gap:6px;margin-top:4px"><input type="text" maxlength="500" dir="auto" id="ord-note-${id}" placeholder="${esc(t('ord.notePh'))}" style="flex:1 1 auto"><button class="btn btn-sm" type="button" data-ord-note="${id}">${esc(t('ord.noteAdd'))}</button></div>
        </div>
      </div>`;
  }
  /** Orders table: for items in several colours/sizes, what to print (product · pieces, then colour: size×n). */
  function orderQty(o) {
    const mixed = o.items.map((it, k) => ({ it, k })).filter((x) => hasQty(x.it));
    if (!mixed.length) return '';
    return `<div class="qty-orders">${mixed.map(({ it, k }) => `<div class="qty-oi"><strong>${o.items.length > 1 ? esc(POD.num(k + 1)) + '. ' : ''}${esc(tr(it.productName))}</strong>${piecesPill(it)}${qtySummary(it)}</div>`).join('')}</div>`;
  }
  /**
   * #150 point 4: «كل الطلبات» searched by a product code: under each order, the item that has it, its colour, size,
   * count and code (the same line as the top search).
   */
  function listMatch(o) {
    const code = AdminOrderFilters.typedCode ? AdminOrderFilters.typedCode() : '';
    const m = code && AdminOrderFilters.codeMatch(o, code);
    if (!m) return '';
    const what = [tr(m.line.color && m.line.color.name), tr(m.line.size && m.line.size.label)].filter(Boolean).join(POD.lang === 'ar' ? '، ' : ' · ');
    return `<p class="small muted ord-code-match" data-ord-match><bdi>${esc(tr(m.item.productName))}</bdi>${what ? ` · <bdi>${esc(what)}</bdi>` : ''} ×${esc(POD.num(m.line.qty))} <span class="ord-sku" dir="ltr">${esc(m.sku)}</span>${m.more ? ` ${esc(t('sh.found.more', { n: POD.num(m.more) }))}` : ''}</p>`;
  }
  function renderOrders(orders) {
    // Search, status chips and filters (admin-order-filters.js): the orders to draw, 50 at a time.
    const shown = AdminOrderFilters.view(orders, lastView);
    $('ship-couriers').innerHTML = COURIERS().map((c) => `<option value="${esc(c)}"></option>`).join('');
    const col = (k) => esc(t('admin.col.' + k));
    // The Total column only when the answer has totals (people without orders.amounts get none: no empty column).
    const totals = orders.length ? AdminRoles.anyAmount(orders, 'total') : can('orders.amounts');
    // (What was sent is in the order's panel now, not a column: issue #74.)
    const cols = totals ? 5 : 4;
    $('orders-total-col').hidden = !totals;
    $('orders').innerHTML = shown.length ? shown.map((o) => `
      <tr class="order-row ${panel.kind === 'order' && panel.id === o.id ? 'open' : ''}">
        <td class="oc-order" data-label="${col('order')}"><strong>${esc(o.number)}</strong>${o.delivery && o.delivery.speed === 'express' ? ` <span class="pill dlv-express-pill">${esc(t('delivery.express'))}</span>` : ''}<div class="muted small">${esc(POD.date(o.createdAt))}</div>${dueDay(o) ? `<div class="muted small">${esc(t(dueIsCourier(o) ? 'delivery.by' : 'ord.custDay', { date: POD.day(dueDay(o)) }))}</div>` : ''}</td>
        <td class="oc-customer" data-label="${col('customer')}">${line(o.customer.name)}<div class="muted small"><bdi dir="ltr">${esc(o.customer.phone || o.customer.email || '')}</bdi></div><div class="muted small">${esc(tr(o.customer.governorateName) || '')}</div></td>
        <td class="oc-items" data-label="${col('items')}"><div class="mini-items">${o.items.map((i) => IN_REVIEW.has(i.status)
          ? `<span class="rv-mini" title="${esc(tr(i.productName))}: ${esc(t('admin.status.' + i.status))}"><img src="${esc(i.sides[0].previewUrl)}" alt="" ${zoomAttr(i)}><span class="rv-mini-flag" aria-hidden="true">!</span></span>`
          : `<img src="${esc(i.sides[0].previewUrl)}" title="${esc(tr(i.productName))}: ${esc(t('admin.status.' + i.status))}" alt="" ${zoomAttr(i)}>`).join('')}</div><p class="mini-names">${o.items.map((i) => `<bdi>${esc(tr(i.productName))}</bdi>`).join(POD.lang === 'ar' ? '، ' : ', ')}</p>${listMatch(o)}${orderReview(o)}${orderQty(o)}</td>
        ${totals ? `<td class="oc-total" data-label="${col('total')}">${AdminRoles.isAmount(o.total) ? esc(money(o.total)) : '—'}</td>` : ''}
        <td class="oc-state" data-label="${col('status')}"><div class="order-state">${orderPill(o)} ${payPill(o)}${shipNote(o)}</div>
          <button class="btn btn-sm ship-toggle" type="button" data-ship-toggle="${esc(o.id)}" aria-haspopup="dialog" aria-expanded="${panel.kind === 'order' && panel.id === o.id}">${esc(t('ord.open'))}</button></td>
      </tr>`).join('') : `<tr><td colspan="${cols}" class="muted">${(lastView ? lastView.allOrders : orders.length) ? AdminOrderFilters.emptyHtml() : esc(t('admin.noOrders'))}</td></tr>`;
    renderPayLine();
    if (panel.kind === 'order') drawPanel();
    loadProofs();
    // (Which filters the rows on screen are for: the tests wait for this to match the filters set.)
    $('orders').dataset.for = ordersFor;
  }
  const orderById = (id) => (lastOrders && lastOrders.find((o) => o.id === id)) || orderCache.get(id);
  // The transfer screenshots are behind the sign-in: fetched with it, kept as local pictures (QA #30).
  const proofUrls = new Map();
  async function loadProofs() {
    for (const img of document.querySelectorAll('img[data-proof-src]:not([src])')) {
      const url = img.dataset.proofSrc;
      try {
        if (!proofUrls.has(url)) {
          const res = await fetch(url, { headers: authHeader() });
          if (!res.ok) continue;
          proofUrls.set(url, URL.createObjectURL(await res.blob()));
        }
        img.src = proofUrls.get(url);
      } catch (e) { /* shown next time */ }
    }
  }
  /** One line when payments need someone: "1 transfer to check · 2 orders waiting for payment" (QA #30). */
  function renderPayLine() {
    const el = $('pay-line');
    if (!el) return;
    // (Counted by the server over every order, not only the page shown: QA #34.)
    const pay = (lastView && lastView.pay) || { check: 0, waiting: 0 };
    const check = pay.check;
    const waiting = pay.waiting;
    const any = check + waiting;
    el.hidden = !can('payments') || !any;
    el.innerHTML = any ? `<span><b>${esc(t('dpay.lineLead'))}</b> ${esc([check ? POD.plural('dpay.lineCheck', check) : '', waiting ? POD.plural('dpay.lineWaiting', waiting) : ''].filter(Boolean).join(POD.lang === 'ar' ? '، ' : ' · '))}</span> <button class="btn btn-sm" type="button" data-pay-line>${esc(t('dpay.lineShow'))}</button>` : '';
  }
  $('pay-line').addEventListener('click', (e) => { if (e.target.closest('[data-pay-line]') && AdminOrderFilters.unpaidOnly) AdminOrderFilters.unpaidOnly(); });
  // (The open order is drawn again with the list, or on its own when it was opened from another screen.)
  const rerenderOrders = () => (lastOrders ? renderOrders(lastOrders) : panel.kind === 'order' && drawPanel());
  // A filter, the search or "Show more" changed: that page from the server, then drawn (QA #34).
  const refetchOrders = () => fetchOrders().then(() => renderOrders(lastOrders)).catch((e) => { if (e && e.status !== 401) toast(e.message, 'error'); });
  AdminOrderFilters.mount({ rerender: refetchOrders, state: orderState, amounts: () => can('orders.amounts') });
  document.addEventListener('input', (e) => {
    if (!e.target.closest('#orders, .na-panel-order')) return;
    // The amount received: what it will do, said under it, and the button says the amount (owner's approved screens).
    const amt = e.target.closest('[data-dpay-amt]');
    if (amt) {
      const id = amt.dataset.dpayAmt;
      const o = orderById(id);
      if (!o) return;
      const n = exactAmount(amt.value); // (exactly as typed, as refunds: QA #58)
      const hint = document.querySelector(`[data-dpay-hint="${CSS.escape(id)}"]`);
      if (hint) hint.textContent = payHint(o, amt.value);
      const btn = document.querySelector(`[data-dpay-record="${CSS.escape(id)}"]`);
      if (btn) {
        btn.disabled = !(n > 0);
        const p = o.payment || {};
        const over = sumReceived(p) + n > (Number(p.amount) || 0) * 1.05 + 0.004 && role !== 'owner';
        btn.textContent = n > 0 ? t(over ? 'dpay.sendApproval' : btn.dataset.reopen ? 'dpay.reopenAmount' : 'dpay.recordAmount', { amount: money(n) }) : t(btn.dataset.reopen ? 'dpay.reopen' : 'dpay.record');
      }
      return;
    }
    const f = e.target.closest('[data-ship-field]');
    if (!f) return;
    // The tracking number in 0-9 as it is typed (the cursor stays where it was: each digit is one character).
    if (f.dataset.shipField === 'trackingNumber' && trackingText(f.value) !== f.value) {
      const [a, b] = [f.selectionStart, f.selectionEnd];
      f.value = trackingText(f.value);
      try { f.setSelectionRange(a, b); } catch (err) { /* (no cursor) */ }
    }
    (shipDraft[f.dataset.order] ||= {})[f.dataset.shipField] = f.value;
    const msg = f.closest('.ship-box').querySelector('.ship-msg');
    if (msg && shipMsg[f.dataset.order]) { delete shipMsg[f.dataset.order]; msg.textContent = ''; msg.className = 'ship-msg'; }
  });
  function shipFieldsOf(id) {
    const out = {};
    for (const k of SHIP_FIELDS) {
      const el = document.getElementById(`ship-${k}-${id}`);
      if (el) out[k] = (k === 'trackingNumber' ? trackingText(el.value) : el.value).trim() || null;
    }
    return out;
  }
  /** An order's items that are not printed yet, numbered as in the order: "1. T-shirt (Queued), 2. Mug (Printing)". */
  function unprintedList(o) {
    return o.items.map((i, k) => ({ i, k })).filter(({ i }) => i.status !== 'printed' && i.status !== 'shipped')
      .map(({ i, k }) => `${o.items.length > 1 ? `${POD.num(k + 1)}. ` : ''}${tr(i.productName)} (${t('admin.status.' + i.status)})`)
      .join(POD.lang === 'ar' ? '، ' : ', ');
  }
  /**
   * "Mark shipped" or "Mark delivered" on an order with pieces not done yet: not shipped, and the box says which
   * (#245, no printing in house: each piece comes back from its printer or workshop and is checked before it ships;
   * once «ship anyway?», QA 25 Nov). Items still in review: the server refuses by itself.
   */
  async function shipReady(o) {
    if (!o || o.items.some((i) => IN_REVIEW.has(i.status))) return true;
    if (!unprintedList(o)) return true;
    // (This page's copy of the order can be older than the pieces: «سليمة ✓» in «الإنتاج» changes them, not this copy.
    // So it is read again before saying "not done yet", and never refused on an old copy. QA #279 point 1.)
    try {
      const fresh = ((await adminApi('/api/admin/orders?ids=' + encodeURIComponent(o.id))).orders || []).find((x) => x.id === o.id);
      if (fresh) { Object.assign(o, fresh); orderCache.set(o.id, o); }
    } catch (e) { if (e.status === 401) throw e; }
    if (o.items.some((i) => IN_REVIEW.has(i.status))) return true;
    const list = unprintedList(o);
    if (!list) return true;
    shipMsg[o.id] = { text: `${t('ship.notPrintedList', { list })} ${t('ship.notReadyWhy')}`, ok: false };
    rerenderOrders();
    return false;
  }
  async function saveShipment(id, extra, doneKey, btn) {
    const o = orderById(id);
    if (!o) return;
    // (Only the fields changed here, against what this page last read: a colleague's correction to another field stays.)
    const typed = shipFieldsOf(id);
    const was = o.shipment || {};
    const changed = Object.fromEntries(Object.entries(typed).filter(([k, v]) => String(v == null ? '' : v) !== String(was[k] == null ? '' : was[k])));
    const body = { ...changed, ...extra };
    if (body.trackingUrl && !/^https?:\/\//i.test(body.trackingUrl)) {
      shipMsg[id] = { text: t('ship.badUrl'), ok: false };
      rerenderOrders();
      return;
    }
    if (btn) btn.disabled = true;
    const msgEl = document.querySelector(`[data-ship-box="${CSS.escape(id)}"] .ship-msg`);
    if (msgEl) { msgEl.className = 'ship-msg'; msgEl.textContent = t('ship.saving'); }
    try {
      const r = await adminApi(`/api/admin/orders/${encodeURIComponent(id)}/shipment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (r.shipment !== undefined) o.shipment = r.shipment;
      if (r.status) o.status = r.status;
      if (r.timeline) o.timeline = r.timeline;
      if (body.shipped || body.delivered) o.items.forEach((i) => { i.status = 'shipped'; });
      delete shipDraft[id];
      shipMsg[id] = { text: t(doneKey), ok: true };
    } catch (err) {
      shipMsg[id] = { text: err.message, ok: false, wait: sentForApproval(err) };
    }
    rerenderOrders();
  }
  document.addEventListener('click', async (e) => {
    // (QA #332: a made-again piece's «سجّل إنها اتشحنت» is on «الإنتاج»'s gather card too, outside #orders.)
    if (!e.target.closest('#orders, .na-panel-order, .gather-card [data-again-ship], .gather-card [data-again-deliver]')) return;
    // The order page (or invoice) as the customer sees it: a link that works for 30 minutes, amounts only for
    // people allowed them (the order's own key never reaches the dashboard). The tab opens with the tap itself
    // (a pop-up blocker lets that through), then goes to the link once it is made.
    const tv = e.target.closest('[data-team-view]');
    if (tv) {
      const w = window.open('', '_blank');
      try { if (w) w.opener = null; } catch (err) { /* (some browsers) */ }
      try {
        const r = await adminApi(`/api/admin/orders/${encodeURIComponent(tv.dataset.order)}/team-view`, { method: 'POST' });
        const url = tv.dataset.teamView === 'invoice' ? r.invoice : r.link;
        if (!url || !/^\/(order|invoice)\?/.test(url)) throw new Error(t('msg.requestFailed', { status: 403 }));
        if (w && !w.closed) w.location.href = url;
        else location.href = url;
      } catch (err) {
        if (w && !w.closed) w.close();
        POD.toast(err.message, 'error');
      }
      return;
    }
    // «افتح الطلب»: the order beside the list (QA #67).
    const tog = e.target.closest('[data-ship-toggle]');
    if (tog) {
      const id = tog.dataset.shipToggle;
      if (panel.kind === 'order' && panel.id === id) closePanel();
      else { delete shipMsg[id]; openOrderPanel(id, tog); }
      return;
    }
    const save = e.target.closest('[data-ship-save]');
    if (save) return saveShipment(save.dataset.shipSave, {}, 'ship.saved', save);
    const shipped = e.target.closest('[data-ship-shipped]');
    if (shipped) {
      if (!(await shipReady(orderById(shipped.dataset.shipShipped)))) return;
      // No tracking number: asked first (the customer is told "on its way" with nothing to follow: A1, QA #43).
      const sid = shipped.dataset.shipShipped;
      const typed = (k) => ((document.getElementById(`ship-${k}-${sid}`) || {}).value || '').trim();
      if (!typed('trackingNumber') && !typed('trackingUrl') && !(await askForm({ title: t('ship.noTrackingAsk'), fields: [], ok: t('ship.markShipped') }))) return;
      return saveShipment(shipped.dataset.shipShipped, { shipped: true }, 'ship.shippedDone', shipped);
    }
    const del = e.target.closest('[data-ship-delivered]');
    if (del) {
      const on = Boolean(del.dataset.value);
      // Delivered also marks every item shipped and sends the "on its way" email: asked first like "Mark shipped".
      if (on && !(await shipReady(orderById(del.dataset.shipDelivered)))) return;
      return saveShipment(del.dataset.shipDelivered, { delivered: on }, on ? 'ship.deliveredDone' : 'ship.undeliveredDone', del);
    }
    // Cancel, refund, notes (QA #9).
    // ---- The transfer box (QA #30) ----
    const shotBtn = e.target.closest('[data-proof]');
    if (shotBtn) {
      const img = shotBtn.querySelector('img');
      if (img && img.src) { const box = document.createElement('div'); box.id = 'tap-zoom'; box.className = 'tap-zoom'; box.innerHTML = `<img src="${esc(img.src)}" alt="">`; box.addEventListener('click', () => box.remove()); document.body.appendChild(box); }
      return;
    }
    // «استخدم المبلغ ده»: the amount read from a screenshot goes into the box (nothing is recorded until the team presses).
    const use = e.target.closest('[data-dpay-use]');
    if (use) {
      const box = document.querySelector(`[data-dpay-amt="${CSS.escape(use.dataset.dpayUse)}"]`);
      if (box) {
        box.value = use.dataset.amount;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.focus();
      }
      return;
    }
    const rec = e.target.closest('[data-dpay-record]');
    if (rec) {
      const id = rec.dataset.dpayRecord;
      const o = orderById(id);
      const box = document.getElementById(`dpay-amt-${id}`);
      const n = exactAmount(box && box.value); // ("1,5" is 1.5; "-50" or "4 25" are refused: QA #58)
      if (!o || !(n > 0)) {
        if (box && box.value.trim()) toast(t('ord.refundBad'), 'error');
        return void (box && box.focus());
      }
      const amount = money(n);
      // More than what is still due: said plainly, with what becomes the customer's credit (a typo, 4,250 for 425: QA #58).
      const left = Math.round(((Number(o.payment.amount) || 0) - sumReceived(o.payment)) * 100) / 100;
      const over = n > left + 0.004 ? Math.round((n - left) * 100) / 100 : 0;
      // (Where it arrived: the cash book counts it in that place.) A second click while the places load or the question
      // is open does nothing: it could have recorded the same money twice (review, 29 Nov).
      if (rec.dataset.asking) return;
      rec.dataset.asking = '1';
      let ok;
      try {
        const places = await cashPlaces();
        ok = await askForm({ title: t('dpay.sure', { amount }), note: over ? t('dpay.sureOver', { amount, extra: money(over), left: money(left) }) : t('dpay.sureNote'), fields: placeField(places, 'placeId', t('dpay.arrivedIn'), o.payment && o.payment.method), ok: t('dpay.sureOk', { amount }), danger: Boolean(over) });
      } finally {
        delete rec.dataset.asking;
      }
      if (!ok) return;
      rec.disabled = true;
      try {
        const out = await adminApi(`/api/admin/orders/${encodeURIComponent(id)}/payments`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ amount: n, ...(ok.placeId ? { placeId: ok.placeId } : {}), ...(rec.dataset.reopen ? { reopen: true } : {}) }) });
        shipMsg[id] = { text: t(out.status === 'paid' ? 'dpay.done.paid' : 'dpay.done.partial', { left: money(out.left || 0) }), ok: true };
        // (Paid now: how many transfers still wait to be checked, for the button to the next one. #285)
        if (out.status === 'paid') { try { payNext[id] = (await transfersToCheck(id)).length; } catch (e) { delete payNext[id]; } }
      } catch (err) {
        shipMsg[id] = { text: sentForApproval(err) ? t('dpay.done.approval') : err.message, ok: false, wait: sentForApproval(err) };
      }
      await fetchOrders();
      rerenderOrders();
      return;
    }
    // «التحويل اللي بعده»: the next one is worked out now, not when the box was drawn (someone else may have taken it). #285
    const nextBtn = e.target.closest('[data-dpay-next]');
    if (nextBtn) {
      const id = nextBtn.dataset.dpayNext;
      nextBtn.disabled = true;
      let list;
      try { list = await transfersToCheck(id); } catch (err) { nextBtn.disabled = false; return void toast(err.message, 'error'); }
      if (!list.length) {
        payNext[id] = 0;
        rerenderOrders();
        return;
      }
      delete payNext[id];
      for (const o of list) orderCache.set(o.id, o);
      openOrderPanel(list[0].id, nextBtn);
      return;
    }
    const unrec = e.target.closest('[data-dpay-unrecord]');
    if (unrec) {
      const id = unrec.dataset.dpayUnrecord;
      const sure = await askForm({ title: t('dpay.unrecordSure', { amount: money(Number(unrec.dataset.amount)) }), note: t('dpay.unrecordNote'), fields: [], ok: t('dpay.unrecord'), danger: true });
      if (!sure) return;
      try {
        await adminApi(`/api/admin/orders/${encodeURIComponent(id)}/payments/${encodeURIComponent(unrec.dataset.n)}`, { method: 'DELETE', headers: { 'x-lang': POD.lang } });
        shipMsg[id] = { text: t('dpay.unrecorded'), ok: true };
      } catch (err) { toast(err.message, 'error'); }
      await fetchOrders();
      rerenderOrders();
      return;
    }
    const nf = e.target.closest('[data-dpay-notfound]');
    if (nf) {
      if (!(await askForm({ title: t('dpay.notReceivedAsk'), fields: [], ok: t('ask.notReceivedOk') }))) return;
      nf.disabled = true;
      try { await adminApi(`/api/admin/orders/${encodeURIComponent(nf.dataset.dpayNotfound)}/payments/not-found`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); }
      catch (err) { toast(err.message, 'error'); }
      await fetchOrders();
      rerenderOrders();
      return;
    }
    const cr = e.target.closest('[data-dpay-credit]');
    if (cr) {
      const o = orderById(cr.dataset.dpayCredit);
      if (!o || !o.customer || !o.customer.phone) return;
      const got = await askForm({ title: t('dpay.creditTitle', { n: POD.orderNo(o.number) }), fields: [{ key: 'amount', label: t('dpay.amount'), type: 'text', inputmode: 'decimal', dir: 'ltr' }, { key: 'note', label: t('dpay.creditNote'), type: 'text' }], ok: t('dpay.saveCredit'),
        check: commaSure((v) => (exactAmount(v.amount) > 0 ? '' : t('ord.refundBad')), 'dpay.saveCredit') });
      if (!got) return;
      try {
        await adminApi(`/api/admin/wallets/${encodeURIComponent(o.customer.phone)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ amount: exactAmount(got.amount), note: got.note || t('dpay.creditDefault', { n: o.number }), orderId: o.id }) });
        toast(t('dpay.creditSaved'));
      } catch (err) { toast(err.message, 'error'); }
      return;
    }
    // A refund recorded by mistake: Management takes it back (QA #44).
    const unref = e.target.closest('[data-ord-unrefund]');
    if (unref) {
      const o = orderById(unref.dataset.ordUnrefund);
      const r = o && (o.refunds || []).find((x) => x.id === unref.dataset.refund);
      if (!r) return;
      // (A refund the customer was emailed about: a correction offered, ticked by default. #278 option B.)
      // (Or still being sent: removed seconds after it was recorded, the e-mail goes all the same. #278 re-test.)
      const emailed = Boolean(r.emailedAt || r.emailing);
      const sure = await askForm({ title: t('ord.unrefundSure', { amount: money(r.amount), n: POD.orderNo(o.number) }), fields: emailed ? [{ key: 'correct', label: t('ord.unrefundCorrect'), type: 'check', value: true }] : [], ok: t('ord.unrefund'), danger: true });
      if (!sure) return;
      try {
        await adminApi(`/api/admin/orders/${encodeURIComponent(o.id)}/refunds/${encodeURIComponent(r.id)}${emailed && sure.correct ? '?correct=1' : ''}`, { method: 'DELETE' });
        await fetchOrders();
        rerenderOrders();
      } catch (err) { toast(err.message, 'error'); }
      return;
    }
    // A piece made again (QA #80): shipped (courier and tracking number if any; the customer is told), then delivered.
    const againAct = e.target.closest('[data-again-ship],[data-again-deliver]');
    if (againAct) {
      const d = againAct.dataset;
      if (d.busy) return;
      const id = d.againShip || d.againDeliver;
      const o = orderById(d.order);
      const it = o && (o.items || []).find((x) => x.id === id);
      let body;
      if (d.againShip) {
        const got = await askForm({ title: t('again.shipAsk', { item: it ? tr(it.productName) : d.name || '' }), note: t('again.shipNote'), fields: [{ key: 'courier', label: t('ship.courier'), type: 'text' }, { key: 'trackingNumber', label: t('ship.trackingNumber'), type: 'text', dir: 'ltr' }], ok: t('again.ship') });
        if (!got) return;
        body = { shipped: true, courier: got.courier || '', trackingNumber: got.trackingNumber || '' };
      } else {
        if (!(await askForm({ title: t('again.deliverAsk', { item: it ? tr(it.productName) : '' }), fields: [], ok: t('again.deliver') }))) return;
        body = { delivered: true };
      }
      d.busy = '1';
      try {
        await adminApi(`/api/admin/items/${encodeURIComponent(id)}/again`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(body) });
        await fetchOrders();
        rerenderOrders();
        if (tab === 'queue' || tab === 'today') refresh(); // (QA #332: the remade piece's card on «الإنتاج» goes)
        toast(t(d.againShip ? 'again.shippedDone' : 'again.deliveredDone'));
      } catch (err) { if (!sentForApproval(err)) toast(err.message, 'error'); } finally { delete d.busy; }
      return;
    }
    // Gifts (release 1): the dialog is AdminGifts'; taking a gift off asks first, then the list is read again.
    const giftAdd = e.target.closest('[data-gift-add]');
    if (giftAdd) {
      const o = orderById(giftAdd.dataset.giftAdd);
      if (o && window.AdminGifts) AdminGifts.open(o, { from: giftAdd, onDone: async () => { await fetchOrders(); rerenderOrders(); toast(t('gift.added')); } });
      return;
    }
    const giftEdit = e.target.closest('[data-gift-edit]');
    if (giftEdit) {
      const d = giftEdit.dataset;
      const o = orderById(d.order);
      const g = o && ([...(o.items || []), ...(o.extras || [])].find((x) => x.id === d.giftEdit) || {}).gift;
      if (!g || d.busy) return;
      const got = await askForm({ title: t('gift.editMessageTitle'), note: t(g.surprise ? 'gift.editMessageNoteSurprise' : 'gift.editMessageNote'), fields: [{ key: 'message', label: t('gift.message'), type: 'textarea', value: g.message || '', maxlength: 200 }], ok: t('gift.saveMessage') });
      if (!got) return;
      d.busy = '1';
      try {
        await adminApi(`/api/admin/orders/${encodeURIComponent(d.order)}/gifts/${encodeURIComponent(d.giftEdit)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ message: got.message }) });
        toast(t('gift.messageSaved'));
        await fetchOrders();
        rerenderOrders();
      } catch (err) { toast(err.message, 'error'); } finally { delete d.busy; }
      return;
    }
    const giftOff = e.target.closest('[data-gift-remove]');
    if (giftOff) {
      const d = giftOff.dataset;
      if (d.busy) return;
      if (!(await askForm({ title: t('gift.removeAsk'), fields: [], ok: t('gift.remove'), danger: true }))) return;
      d.busy = '1';
      try {
        await adminApi(`/api/admin/orders/${encodeURIComponent(d.order)}/gifts/${encodeURIComponent(d.giftRemove)}`, { method: 'DELETE' });
        toast(t('gift.removed'));
        await fetchOrders();
        rerenderOrders();
      } catch (err) { toast(err.message, 'error'); } finally { delete d.busy; }
      return;
    }
    const ordAct = e.target.closest('[data-ord-cancel],[data-ord-uncancel],[data-ord-refund],[data-ord-note]');
    if (ordAct) {
      const d = ordAct.dataset;
      const id = d.ordCancel || d.ordUncancel || d.ordRefund || d.ordNote;
      const o = orderById(id);
      let url;
      let body;
      if (d.ordCancel) {
        // A small form in the page, not the browser's box (admin review A7, QA #43).
        // Pieces not made yet go back in stock by themselves; made ones only when ticked (QA #50).
        const made = o && (o.items || []).some((i) => i.status === 'printed');
        const fields = [{ key: 'reason', label: t('ord.cancelReason'), type: 'textarea' }];
        if (made) fields.push({ key: 'restockMade', label: t('ord.restockMade'), type: 'check' });
        // Work out at a printer or workshop now: said first, with where (#120); those jobs stay on «عند المطابع والورش».
        const out = new Map();
        for (const it of (o && o.items) || []) {
          const trips = it.plan ? (it.plan.jobs || []).map((j) => j.house) : [it.house];
          for (const h of trips) if (h && h.state === 'away') out.set(h.houseName || '', (out.get(h.houseName || '') || 0) + 1);
        }
        const awayNote = [...out.entries()].map(([name, n]) => t('ord.cancelAway', { house: name, n: POD.plural('house.nJobs', n) })).join(' ');
        const got = await askForm({ title: t('ord.cancelAsk', { n: o ? POD.orderNo(o.number) : '' }), note: [awayNote, t('ord.cancelStock')].filter(Boolean).join(' '), fields, ok: t('ord.cancelOk'), danger: true });
        if (!got) return;
        url = 'cancel';
        body = { reason: got.reason, ...(got.restockMade ? { restockMade: true } : {}) };
      } else if (d.ordUncancel) {
        if (!(await askForm({ title: t('ord.uncancelAsk'), fields: [], ok: t('ord.uncancel') }))) return;
        url = 'uncancel';
        body = {};
      } else if (d.ordRefund) {
        // (The cash book's places are read before the form opens: a second click meanwhile does nothing. Review, 29 Nov.)
        if (d.asking) return;
        d.asking = '1';
        const refundPlaces = await cashPlaces().finally(() => { delete d.asking; });
        // One form: the order's total beside the amount, the note under it, and the amount said back on the button.
        const total = o && AdminRoles.isAmount(o.total) ? money(o.total) : '';
        // What can still be given back: the total less the refunds recorded (the server's own rule). Checked in the
        // form, before the "sure?" question: 5,000 on an order of 930 was asked about, then refused beside the
        // shipping buttons (QA #92).
        const given = o && Array.isArray(o.refunds) ? o.refunds.reduce((n, r) => n + (AdminRoles.isAmount(r.amount) ? r.amount : 0), 0) : 0;
        const left = o && AdminRoles.isAmount(o.total) ? Math.round((o.total - given) * 100) / 100 : null;
        const got = await askForm({
          title: t('ord.refundTitle', { n: o ? POD.orderNo(o.number) : '' }),
          note: total ? `${t('ord.refundTotal', { total })}${given > 0 && left != null ? ` ${t('ord.refundLeft', { amount: money(left) })}` : ''}` : '',
          fields: [{ key: 'amount', label: t('ord.refundAsk'), type: 'text', inputmode: 'decimal', dir: 'ltr' }, ...placeField(refundPlaces, 'placeId', t('ord.refundFrom'), o && o.payment && o.payment.method), { key: 'note', label: t('ord.refundNoteAsk'), type: 'text' }],
          ok: t('ord.refundOk'),
          check: (v) => (!(exactAmount(v.amount) > 0) ? t('ord.refundBad') : left != null && exactAmount(v.amount) > left + 0.004 ? t('ord.refundMax', { amount: money(left) }) : ''),
        });
        if (!got) return;
        // The amount said once more before it is saved; "Back" at any step saves nothing (QA #44).
        const amt = exactAmount(got.amount);
        // (When an email really goes, said here: a typo is caught before the customer reads it. #278 option A.)
        const sure = await askForm({ title: `${t('ord.refundSure', { amount: money(amt), n: o ? POD.orderNo(o.number) : '' })}${o && o.emailsCustomer ? ` ${t('ord.refundEmailed')}` : ''}`, fields: [], ok: t('ord.refundOk') });
        if (!sure) return;
        url = 'refunds';
        body = { amount: amt, note: got.note || '', ...(got.placeId ? { placeId: got.placeId } : {}) };
      } else {
        const box = document.getElementById(`ord-note-${id}`);
        if (!box || !box.value.trim()) return void (box && box.focus());
        url = 'notes';
        body = { text: box.value };
      }
      ordAct.disabled = true;
      try {
        await adminApi(`/api/admin/orders/${encodeURIComponent(id)}/${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(body) });
        shipMsg[id] = { text: t('ord.done.' + url), ok: true };
        await fetchOrders();
        rerenderOrders();
      } catch (err) {
        // (A refund the server refuses is said where the person is looking, not beside the shipping buttons.)
        if (url === 'refunds' && !sentForApproval(err)) toast(err.message, 'error');
        else shipMsg[id] = { text: err.message, ok: false, wait: sentForApproval(err) };
        rerenderOrders();
      }
      return;
    }
  });
  // ---------- Ready-made designs ----------
  // Their screen (the gallery, its filters, several at once, the two forms, Management's display setting) is drawn by
  // js/admin-library.js since stage 4 of the redesign (QA #67); here only its wiring: AdminLibrary.init below, show()
  // in refresh(), onLang(), onRole() in applyRole(), open() from Today's shortcuts.

  // ---------- Order notifications ----------
  const NOTIFY_CHANNELS = [['adminWhatsApp', '📱'], ['adminEmail', '✉️'], ['customerEmail', '👤']];
  /**
   * What was sent about an order, in its panel (issue #74: the «الإشعارات» column in All orders read «مفيش» on most
   * rows): when it was ordered (WhatsApp and email to you, email to the customer) and when it was shipped, each with
   * its time and whether it went.
   */
  function notifyFacts(o) {
    const n = o.notifications;
    if (!n) return '';
    const mark = (st) => `${st === 'sent' ? '✓' : '✗'} ${t('notify.' + st)}`;
    const placed = NOTIFY_CHANNELS.filter(([k]) => n[k] && n[k] !== 'off').map(([k]) => `${t('notify.' + k)} ${mark(n[k])}`);
    const lines = [
      placed.length ? `${t('notify.atOrder', { when: n.at ? when(n.at) : POD.date(o.createdAt) })}: ${placed.join(POD.lang === 'ar' ? '، ' : ', ')}` : '',
      n.shipped && (n.shipped.email === 'sent' || n.shipped.email === 'failed') ? `${t('notify.atShipped', { when: when(n.shipped.at) })}: ${t('notify.customerEmail')} ${mark(n.shipped.email)}` : '',
    ].filter(Boolean);
    return `<dt>${esc(t('notify.col'))}</dt><dd data-notify-facts>${lines.length ? lines.map((l) => `<div class="small">${esc(l)}</div>`).join('') : `<span class="muted small">${esc(t('notify.none'))}</span>`}</dd>`;
  }
  async function renderNotifyStatus() {
    try {
      const st = await adminApi('/api/admin/notifications');
      notifySt = st;
      $('notify-status').innerHTML = ['adminWhatsApp', 'adminEmail', 'customerEmail', 'customerWhatsAppButton'].map((k) =>
        `<div class="notify-row"><span class="dot ${st[k] ? 'on' : 'off'}"></span>${esc(t('notify.' + k))}<span class="muted small">${esc(t(st[k] ? 'notify.on' : 'notify.offSetup'))}</span></div>`).join('');
      $('notify-test').disabled = !st.adminWhatsApp && !st.adminEmail;
    } catch (e) { /* signed out */ }
  }
  $('notify-test').addEventListener('click', async () => {
    const btn = $('notify-test');
    btn.disabled = true;
    $('notify-msg').textContent = t('notify.sending');
    try {
      const r = await adminApi('/api/admin/notifications/test', { method: 'POST' });
      $('notify-msg').textContent = ['adminWhatsApp', 'adminEmail'].filter((k) => r[k] !== 'off')
        .map((k) => `${t('notify.' + k)}: ${t('notify.' + r[k])}${r[k + 'Error'] ? ` (${r[k + 'Error']})` : ''}`).join(' · ');
    } catch (e) {
      $('notify-msg').textContent = e.message;
    } finally {
      btn.disabled = false;
    }
  });

  async function refresh({ auto = false } = {}) {
    if (!token) {
      $('login').hidden = false;
      return;
    }
    // (Right after signing in too: the sign-in's answer doesn't say whether paying in advance is on, so the credit button
    // came only with the 30-second re-read. QA #68.)
    if (!access || !sessionAt) await loadSession();
    // Now and then the session again: the badge on Approvals, and roles an owner changed meanwhile.
    else if (auto && Date.now() - sessionAt > 30000) await loadSession();
    // Only the tabs this person has (the first of them when the one asked for isn't theirs).
    const allowed = AdminRoles.pickTab(access, tab);
    if (allowed && allowed !== tab) showTab(allowed);
    if (tab === 'products') {
      $('login').hidden = true;
      showDash(true);
      $('logout').hidden = false;
      await AdminProducts.show({ auto });
      return;
    }
    if (tab === 'today') await loadToday();
    else if (tab === 'queue') {
      // Don't redraw while the admin is typing in a send form, or the reason a job goes back to Review (QA 25 Nov).
      if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.send-panel, .back-review') && lastQueue) return;
      if (!housesData) housesData = await adminApi('/api/admin/houses').catch(() => null);
      const wo = can('wh') && window.AdminWarehouseOut ? AdminWarehouseOut.data().catch(() => null) : null; // wh: the cards' warehouse lines
      const q = await adminApi('/api/admin/queue');
      await ensureOrders([...q.printing, ...q.waiting, ...(q.back || []), ...q.toShip]);
      whOut = await wo; // wh:
      renderQueue((lastQueue = q));
    } else if (tab === 'review') await loadReview();
    else if (tab === 'houses') renderHouses((housesData = await adminApi('/api/admin/houses')));
    else if (tab === 'accounts' && window.AdminBooks && AdminBooks.active()) await AdminBooks.show({ auto }); // acct: a books tab is open (#142)
    else if (tab === 'accounts' && window.AdminAccounts) await AdminAccounts.show({ auto });
    else if (tab === 'coupons') await loadCoupons();
    else if (tab === 'customers') await loadCustomers({ auto });
    else if (tab === 'preview') await AdminPreview.show();
    else if (tab === 'backup') await AdminBackup.show();
    else if ((tab === 'parties' || tab === 'cash' || tab === 'materials') && window.AdminFinance) {
      if (tab === 'cash') cashPlacesList = null; // (renamed or new places are offered with the next payment)
      await AdminFinance.show(tab, { auto });
    }
    else if (tab === 'warehouse' && window.AdminWarehouse) await AdminWarehouse.show({ auto }); // wh: «المخزن»
    else if (tab === 'problems' && window.AdminProblems) await AdminProblems.show({ auto });
    else if (tab === 'myreports' && window.AdminReports) await AdminReports.showMine({ auto }); // (#386)
    else if (tab === 'reportsall' && window.AdminReports) await AdminReports.showAll({ auto });
    else if (tab === 'housejobs' && window.AdminHouseJobs) await AdminHouseJobs.show({ auto });
    else if (tab === 'stats' && window.AdminStats) await AdminStats.show({ auto });
    else if (tab === 'marketing' && window.AdminMarketing) await AdminMarketing.show({ auto });
    else if (tab === 'rights') await AdminRights.show({ auto });
    else if (tab === 'film') {
      const r = await adminApi('/api/admin/dtf-items');
      const items = r.items;
      filmHouses = r.houses || [];
      await ensureOrders(items);
      renderFilm((lastFilm = items));
    }
    else if (tab === 'library') await AdminLibrary.show({ auto });
    else if (tab === 'staff') await AdminStaff.show({ auto });
    else if (tab === 'approvals') await AdminApprovals.show({ auto });
    else if (tab === 'activity') await AdminActivity.show({ auto });
    else {
      // Don't redraw while the admin is typing in a shipping box.
      if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.ship-box') && lastOrders) return;
      renderOrders(await fetchOrders());
      if (can('settings')) renderNotifyStatus();
    }
    $('login').hidden = true;
    showDash(true);
    $('logout').hidden = false;
    if (tab !== 'review' && can('review.view')) loadReviewCount();
    // The Rights requests tab's badge: how many are still open (for those who handle them).
    if (tab !== 'rights' && can('rights')) AdminRights.count().catch(() => {});
    // «مشاكل العملاء»'s badge: every open report (its own screen counts them while it is open).
    if (tab !== 'problems' && window.AdminProblems && AdminRoles.tabAllowed(access, 'problems')) AdminProblems.count().catch(() => {});
    // «عند المطابع والورش»'s badge: the jobs late at a printing house (its own screen counts them while it is open).
    if (tab !== 'housejobs' && window.AdminHouseJobs && AdminRoles.tabAllowed(access, 'housejobs')) AdminHouseJobs.count().catch(() => {});
    // «بلّغ الفريق التقني» (#386, rule 4): my reports with news, on the top-bar button, «المزيد» and «بلاغاتي».
    if (tab !== 'myreports' && window.AdminReports && access && access.system) AdminReports.count().catch(() => {});
  }

  document.addEventListener('pod:langchange', () => {
    applyRole();
    if (tab === 'products' && window.AdminProducts) AdminProducts.onLang();
    if (tab === 'preview' && window.AdminPreview) AdminPreview.onLang();
    if (tab === 'backup' && window.AdminBackup) AdminBackup.onLang();
    if ((tab === 'parties' || tab === 'cash' || tab === 'materials') && window.AdminFinance) AdminFinance.onLang(tab);
    if (tab === 'problems' && window.AdminProblems) AdminProblems.onLang();
    if (window.AdminReports) AdminReports.onLang(); // (#386)
    if (window.AdminHouseJobs) AdminHouseJobs.onLang(tab === 'housejobs');
    if (window.AdminStats) AdminStats.onLang(tab === 'stats');
    if (window.AdminMarketing) AdminMarketing.onLang(tab === 'marketing');
    if (tab === 'rights') AdminRights.onLang();
    else AdminRights.badge();
    if (tab === 'queue' && lastQueue) renderQueue(lastQueue);
    if (tab === 'orders' && lastOrders) { renderOrders(lastOrders); if (can('settings')) renderNotifyStatus(); }
    if (tab === 'review' && reviewData) renderReview();
    renderReviewCount();
    if (tab === 'film' && lastFilm) renderFilm(lastFilm);
    if (tab === 'library') AdminLibrary.onLang();
    if (tab === 'houses' && housesData) renderHouses(housesData);
    if (tab === 'accounts' && window.AdminAccounts) AdminAccounts.onLang();
    if (window.AdminBooks) AdminBooks.onLang(); // acct: «الدفاتر» (#142)
    if (window.AdminWarehouse) AdminWarehouse.onLang(); // wh: «المخزن»
    if (tab === 'coupons' && couponData) renderCoupons(couponData);
    if (tab === 'customers' && customerData) renderCustomers(customerData);
    if (tab === 'staff') AdminStaff.onLang();
    if (tab === 'approvals') AdminApprovals.onLang();
    if (tab === 'activity') AdminActivity.onLang();
  });

  // ---------- Customer accounts (QA #67 stage 3): drawn by public/js/admin-customers.js ----------
  // Management, Finance (reads the wallets: owner's decision 6) and Operations (no amounts). Credit and the reset link
  // are Management's; «طلباته» and «دوّر عليه في كل الطلبات» open All orders on those words.
  let customerData = null;
  AdminCustomers.mount({
    api: (url, options) => adminApi(url, options),
    can,
    isOwner: () => role === 'owner',
    canOrders: () => Boolean(access && AdminRoles.tabAllowed(access, 'orders')),
    goOrders: (q) => goTo({ tab: 'orders', q: q || '' }),
  });
  async function loadCustomers(opts) {
    customerData = await AdminCustomers.load(opts);
  }
  function renderCustomers() {
    AdminCustomers.render();
  }

  $('film-list').addEventListener('change', (e) => {
    const id = e.target.dataset.film;
    if (!id) return;
    if (e.target.checked) filmPicked.add(id);
    else filmPicked.delete(id);
    filmCount();
    if (lastFilm) renderFilmSend(lastFilm);
  });
  $('film-all').addEventListener('click', () => {
    const all = $('film-all').dataset.pick !== 'none';
    document.querySelectorAll('#film-list [data-film]').forEach((c) => {
      c.checked = all;
      if (all) filmPicked.add(c.dataset.film);
      else filmPicked.delete(c.dataset.film);
    });
    filmCount();
    if (lastFilm) renderFilmSend(lastFilm);
  });
  $('film-build').addEventListener('click', async () => {
    const ids = [...document.querySelectorAll('[data-film]:checked')].map((c) => c.dataset.film);
    if (!ids.length) return;
    const btn = $('film-build');
    btn.disabled = true;
    $('film-build-text').textContent = t('admin.filmBuilding');
    try {
      const res = await fetch('/api/admin/dtf-film', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader(), 'x-lang': POD.lang },
        body: JSON.stringify({ itemIds: ids, preview: true }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Film failed');
      // («شوف الفيلم PDF», #240: to look at before sending; no number given out, nothing marked.)
      const len = Number(res.headers.get('x-film-length-in')) * 2.54;
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: 'dtf-film-preview.pdf' });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      filmMsg = t('film.previewDone', { len: POD.num(Math.round(len)) });
      if (lastFilm) renderFilm(lastFilm);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      $('film-build-text').textContent = t('film.preview');
      filmCount();
    }
  });

  // ---------- Accounts: js/admin-accounts.js (stage 3 of the redesign, #67) ----------
  // The shop's day is Cairo's, whatever the admin's computer clock says (coupons' dates, the queue's late jobs).
  const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
  const ymd = (d) => CAIRO_DAY.format(d);

  // ---------- Coupons (QA #67 stage 3, owner's approved redesign) ----------
  // The list first, with the chips «الكل / شغالة / متوقفة أو منتهية»; «+ كوبون» opens a short form (code, kind, value,
  // Save) with everything else under «حدود وشروط». Pausing and deleting ask in the page (AdminCoupons.ask), and a pause
  // answers with «تراجع». A team member's Save sends the coupon for Management's approval; their waiting requests show in
  // the list with «اسحب الطلب». The state and the chips: public/js/admin-coupons.js.
  let couponData = null;
  let cpChip = 'all';
  let cpMine = []; // this person's coupon requests still waiting for Management (from the approvals list)
  const cpPicked = new Set();
  // The form has no product picker: a coupon limited to some products keeps that list when edited.
  let cpProducts = [];
  // Products the shop stopped selling (archived) are named as such.
  const cpList = (ids, from) => ids.map((id) => {
    const x = from.find((y) => y.id === id) || {};
    return tr(x.name || id) + (x.archived ? ` (${t('pm.arch.tag')})` : '');
  }).join(POD.lang === 'ar' ? '، ' : ', ');
  // (Number boxes in the page's digits: Arabic ones on the Arabic page. Owner's decision, 29 Nov.)
  const boxNum = (v) => (v === undefined || v === null || v === '' ? '' : AdminCoupons.pageDigits(v, POD.lang));
  AdminCoupons.digitBoxes($('tab-coupons'), () => POD.lang);
  function cpProductsNote() {
    let el = $('cp-prod-note');
    if (!el) {
      el = document.createElement('p');
      el.id = 'cp-prod-note';
      el.className = 'na-note warn small';
      $('cp-cats').parentNode.appendChild(el);
    }
    el.hidden = !cpProducts.length;
    el.textContent = cpProducts.length && couponData ? t('cp.keepProducts', { list: cpList(cpProducts, couponData.products) }) : '';
  }
  function couponSummary(c) {
    const parts = [c.type === 'percent' ? t('cp.sumPercent', { v: POD.num(c.value) }) : c.type === 'fixed' ? t('cp.sumFixed', { v: money(c.value) }) : t('cp.freeship')];
    if (c.maxDiscount) parts.push(t('cp.sumMax', { v: money(c.maxDiscount) }));
    if (c.minOrder) parts.push(t('cp.sumMin', { v: money(c.minOrder) }));
    if (c.perCustomer) parts.push(POD.plural('cp.per', Number(c.perCustomer)));
    // (Days in the page language, and in Arabic the arrow points the way it reads: "١ ديسمبر ← ٣١ ديسمبر". QA 25 Nov.)
    // (A coupon that ended already: the year too, else "→ Sat 31 Jan" read as next January. QA #33.)
    const ended = c.endsOn && c.endsOn < ymd(new Date());
    const yr = ended ? 'always' : true;
    if (c.startsOn || c.endsOn) parts.push(`${c.startsOn ? day(c.startsOn, yr) : '…'} ${POD.lang === 'ar' ? '←' : '→'} ${c.endsOn ? day(c.endsOn, yr) : '…'}`);
    // Applied without a code when it is the cart's best value (owner, 26 Nov).
    if (c.auto) parts.push(t('cp.sumAuto'));
    // Limited to some products and / or categories: name them in the page language.
    const from = couponData || { products: [], categories: [] };
    const only = [Array.isArray(c.products) && c.products.length ? cpList(c.products, from.products) : '', Array.isArray(c.categories) && c.categories.length ? cpList(c.categories, from.categories) : ''].filter(Boolean);
    if (only.length) parts.push(t('cp.sumOnly', { list: only.join(POD.lang === 'ar' ? '، ' : ', ') }));
    return parts.join(SEP());
  }
  /** How often it was used and what it gave ("Used 2 times · EGP 190 discount given"; «لسه ما اتستخدمش»). */
  function couponUsage(c) {
    const uses = Number(c.uses) || 0;
    const parts = uses
      ? [c.maxUses ? t('cp.usedOf', { used: POD.plural('cp.used', uses), max: POD.num(c.maxUses) }) : POD.plural('cp.used', uses)]
      : [t('cp.notUsed'), ...(c.maxUses ? [POD.plural('cp.maxTimes', Number(c.maxUses))] : [])];
    if (Number(c.discountGiven) > 0) parts.push(t('cp.given', { v: money(c.discountGiven) }));
    return parts.join(SEP());
  }
  // (A coupon that starts later: «هيبدأ يوم ٦ ديسمبر», not green: customers can't use it yet. #302.)
  const cpTag = (s, c) => `<span class="na-tag${s === 'live' ? ' green' : ''}">${esc(s === 'later' ? t('cp.state.later', { day: day(c.startsOn, true) }) : t('cp.state.' + s))}</span>`;
  const cpWaitTag = () => `<span class="na-tag amber">${esc(t('cp.waiting'))}</span>`;
  /** The coupons, and this person's waiting requests (a team member: from the approvals list), drawn. */
  async function loadCoupons() {
    const [d, mine] = await Promise.all([
      adminApi('/api/admin/coupons'),
      can('approvals') ? Promise.resolve(null) : adminApi('/api/admin/approvals?status=pending').catch((e) => { if (e.status === 401) throw e; return null; }),
    ]);
    couponData = d;
    cpMine = mine && Array.isArray(mine.approvals) ? mine.approvals.filter((a) => a.status === 'pending' && /^\/api\/admin\/coupons(\/|\?|$)/.test(String(a.path || ''))) : [];
    // «التسويق» stage 3: each coupon's results (uses, sales, discount given) for its row.
    if (window.AdminMarketing) await AdminMarketing.loadCouponResults(adminApi);
    renderCoupons(couponData);
  }
  function renderCoupons(d) {
    if (!$('cp-cats').dataset.ready || $('cp-cats').dataset.lang !== POD.lang) {
      $('cp-cats').innerHTML = d.categories.map((c) => `<label class="check-chip"><input type="checkbox" value="${esc(c.id)}" data-cp-cat ${cpPicked.has(c.id) ? 'checked' : ''}> ${esc(tr(c.name))}</label>`).join('');
      $('cp-cats').dataset.ready = '1';
      $('cp-cats').dataset.lang = POD.lang;
    }
    const mgmt = role === 'owner';
    const edit = can('coupons.edit');
    $('cp-lead').textContent = t(mgmt ? 'cp.lead' : 'cp.leadTeam');
    $('cp-save').textContent = t(mgmt ? 'houses.save' : 'cp.sendApproval');
    $('cp-new').hidden = !edit || !$('cp-form-wrap').hidden;
    const today = ymd(new Date());
    const list = d.coupons.slice().reverse();
    const n = AdminCoupons.counts(list, today);
    // (The chip «لسه ما بدأتش» emptied while chosen (its coupon started today): back to «الكل». #302)
    if (cpChip === 'later' && !n.later) cpChip = 'all';
    $('cp-chips').innerHTML = AdminCoupons.chipsFor(n).map((c) => `<button type="button" class="na-chip${cpChip === c ? ' on' : ''}" aria-pressed="${cpChip === c}" data-cp-chip="${c}">${esc(t('cp.chip.' + c))}<small>${esc(POD.num(n[c]))}</small></button>`).join('');
    const mineIds = new Set(cpMine.map((a) => a.id));
    const withdraw = (id, code) => `<button class="btn btn-sm" type="button" data-cp-withdraw="${esc(id)}" data-code="${esc(code || '')}">${esc(t('cp.withdraw'))}</button>`;
    // New coupons waiting for Management: not in the list yet (under «الكل» only).
    const waiting = cpChip !== 'all' ? '' : cpMine.filter(AdminCoupons.isNewCouponRequest).map((a) => {
      const c = { categories: [], products: [], ...(a.details && typeof a.details === 'object' ? a.details : {}) };
      return `<div class="na-row cp-row wait" data-cp-wait="${esc(a.id)}">
        <div class="cp-main"><div class="cp-head"><b class="cp-code" dir="ltr">${esc(String(c.code || '').toUpperCase())}</b> ${cpWaitTag()}</div>
          <small>${esc(couponSummary(c))}</small><small>${esc(t('cp.waitingNew'))}</small></div>
        <div class="na-acts">${withdraw(a.id, c.code)}</div></div>`;
    }).join('');
    const rows = list.map((c) => ({ c, s: AdminCoupons.state(c, today) })).filter((x) => AdminCoupons.inChip(cpChip, x.s)).map(({ c, s }) => `
      <div class="na-row cp-row${s === 'live' ? '' : ' off'}" data-cp-row="${esc(c.id)}">
        <div class="cp-main">
          <div class="cp-head"><b class="cp-code" dir="ltr">${esc(c.code)}</b> ${cpTag(s, c)}${(c.waiting || []).length ? ` ${cpWaitTag()}` : ''}</div>
          ${(c.waiting || []).map((w) => `<small class="cp-waiting" data-cp-waiting>${esc(tr(w.summary))}${!mgmt && mineIds.has(w.id) ? ` ${withdraw(w.id, c.code)}` : ''}</small>`).join('')}
          <small>${esc(couponSummary(c))}</small>
          <small>${esc(couponUsage(c))}${c.note ? `${SEP()}${line(c.note)}` : ''}</small>
          ${window.AdminMarketing ? AdminMarketing.couponLine(c) : ''}
        </div>
        ${edit ? `<div class="na-acts">
          <button class="btn btn-sm" type="button" data-cp-toggle="${esc(c.id)}">${esc(t(c.active ? 'cp.pause' : 'cp.resume'))}</button>
          <button class="btn btn-sm" type="button" data-cp-edit="${esc(c.id)}">${esc(t('houses.edit'))}</button>
          <button class="btn btn-sm na-danger" type="button" data-cp-del="${esc(c.id)}">${esc(t('houses.delete'))}</button>
        </div>` : ''}
      </div>`).join('');
    const empty = (title, text, act) => `<div class="na-empty"><b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}${act || ''}</div>`;
    $('cp-list').innerHTML = rows || waiting ? `<div class="na-list">${waiting}${rows}</div>`
      : list.length ? empty(t('cp.noneHere'), t('cp.noneHereHelp'), `<div class="cc-empty-act"><button class="btn" type="button" data-cp-chip="all">${esc(t('cp.showAll'))}</button></div>`)
      : empty(t('cp.empty'), edit ? t('cp.emptyHelp') : '');
    cpProductsNote();
    cpTypeChanged();
  }
  function cpTypeChanged() {
    const type = $('cp-type').value;
    $('cp-value-f').hidden = type === 'freeship';
    $('cp-max-f').hidden = type !== 'percent';
    $('cp-value-l').dataset.i18n = type === 'percent' ? 'cp.valuePercent' : 'cp.valueFixed';
    $('cp-value-l').textContent = t($('cp-value-l').dataset.i18n);
    // The number boxes checked again after the form was filled in, emptied or a box hidden (not sent then).
    $('cp-form').querySelectorAll('input[data-num]').forEach((el) => el.setCustomValidity(el.closest('[hidden]') ? '' : numProblem(el)));
  }
  $('cp-type').addEventListener('change', cpTypeChanged);
  // The coupon as it was when its edit form opened: only what changed is sent (a colleague's pause made meanwhile
  // isn't undone by saving a note from a form opened earlier. QA 25 Nov).
  let cpEditing = null;
  const cpNorm = (v) => (v === undefined || v === null || v === '' ? null : Array.isArray(v) ? [...v].map(String).sort() : typeof v === 'number' ? v : String(v));
  /** The form open (new, or a coupon's edit), «+ كوبون» hidden meanwhile. */
  function cpOpenForm() {
    $('cp-form-wrap').hidden = false;
    $('cp-new').hidden = true;
    $('cp-save').textContent = t(role === 'owner' ? 'houses.save' : 'cp.sendApproval');
    cpTypeChanged();
  }
  /** The form emptied and folded away (Cancel, or saved). */
  function resetCouponForm() {
    cpEditing = null;
    $('cp-form').reset();
    $('cp-id').value = '';
    $('cp-active').checked = true;
    if ($('cp-auto')) $('cp-auto').checked = false;
    cpPicked.clear();
    $('cp-cats').querySelectorAll('input').forEach((i) => { i.checked = false; });
    cpProducts = [];
    cpProductsNote();
    $('cp-limits').open = false;
    $('cp-msg').textContent = '';
    $('cp-form-title').textContent = t('cp.addTitle');
    $('cp-form-wrap').hidden = true;
    $('cp-new').hidden = !can('coupons.edit');
    cpTypeChanged();
  }
  $('cp-new').addEventListener('click', () => {
    resetCouponForm();
    cpOpenForm();
    $('cp-code').focus();
  });
  $('cp-cancel').addEventListener('click', () => {
    resetCouponForm();
    $('cp-new').focus();
  });
  $('cp-cats').addEventListener('change', (e) => { if (e.target.dataset.cpCat !== undefined) { if (e.target.checked) cpPicked.add(e.target.value); else cpPicked.delete(e.target.value); } });
  // (One at a time: a double-click sent the coupon twice, and the second answer said its code was taken.)
  // A box inside the folded limits that needs fixing: the fold opens so it can be seen.
  $('cp-form').addEventListener('invalid', (e) => { if (e.target.closest('#cp-limits')) $('cp-limits').open = true; }, true);
  $('cp-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sendOnce($('cp-form'), async () => {
      const id = $('cp-id').value;
      const body = {
        code: $('cp-code').value, type: $('cp-type').value, value: numValue($('cp-value')), maxDiscount: numValue($('cp-max')), minOrder: numValue($('cp-min')),
        maxUses: numValue($('cp-uses')), perCustomer: numValue($('cp-per')), startsOn: $('cp-start').value, endsOn: $('cp-end').value,
        categories: [...cpPicked], products: id ? cpProducts : [], active: $('cp-active').checked, auto: Boolean($('cp-auto') && $('cp-auto').checked), note: $('cp-note').value,
      };
      const live = body.active;
      if (id && cpEditing && cpEditing.id === id) {
        for (const k of Object.keys(body)) if (JSON.stringify(cpNorm(body[k])) === JSON.stringify(cpNorm(cpEditing[k]))) delete body[k];
        // (The value goes with its type: a percent and an amount aren't the same number.)
        if ('type' in body && !('value' in body)) body.value = numValue($('cp-value'));
        if (!Object.keys(body).length) {
          resetCouponForm();
          toast(t('cp.saved'));
          return;
        }
      }
      try {
        $('cp-msg').textContent = '';
        await adminApi(id ? `/api/admin/coupons/${encodeURIComponent(id)}` : '/api/admin/coupons', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(body) });
        resetCouponForm();
        // (Starting on a later day: said so, never «شغال دلوقتي». #302.)
        const later = Boolean(body.startsOn && body.startsOn > ymd(new Date()));
        toast(!id && live && later ? t('cp.savedLater', { day: day(body.startsOn, true) }) : t(!id && live ? 'cp.savedLive' : 'cp.saved'));
        await loadCoupons();
      } catch (err) {
        // (Sent for Management's approval: the form keeps what was typed, and the list shows the request waiting.)
        $('cp-msg').textContent = err.message;
        if (sentForApproval(err)) loadCoupons().catch(() => {});
      }
    });
  });
  /** Pause or turn on (only the switch is sent: QA 25 Nov); a pause answers with «تراجع». */
  async function cpSetActive(c, on) {
    try {
      await adminApi(`/api/admin/coupons/${encodeURIComponent(c.id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ active: on }) });
      await loadCoupons();
      toast(t(on ? 'cp.resumed' : 'cp.paused', { code: c.code }), '', on ? undefined : { label: t('cp.undo'), run: () => cpSetActive(c, true) });
    } catch (err) {
      if (sentForApproval(err)) loadCoupons().catch(() => {});
      else toast(err.message, 'error');
    }
  }
  const cpUsedText = (c) => (Number(c.uses) ? t('cp.usedKeep', { times: POD.plural('cp.times', Number(c.uses)) }) : t('cp.notUsedYet'));
  $('tab-coupons').addEventListener('click', async (e) => {
    const chip = e.target.closest('[data-cp-chip]');
    if (chip) {
      cpChip = chip.dataset.cpChip;
      if (couponData) renderCoupons(couponData);
      const on = $('cp-chips').querySelector(`[data-cp-chip="${CSS.escape(cpChip)}"]`);
      if (on) on.focus();
      return;
    }
    const find = (id) => couponData && couponData.coupons.find((c) => c.id === id);
    const ed = e.target.closest('[data-cp-edit]');
    const del = e.target.closest('[data-cp-del]');
    const tog = e.target.closest('[data-cp-toggle]');
    const wd = e.target.closest('[data-cp-withdraw]');
    try {
      if (ed) {
        const c = find(ed.dataset.cpEdit);
        if (!c) return;
        resetCouponForm();
        cpEditing = JSON.parse(JSON.stringify(c)); // what the form started from (only changes are sent)
        $('cp-id').value = c.id;
        $('cp-code').value = c.code;
        $('cp-type').value = c.type;
        $('cp-value').value = c.type === 'freeship' ? '' : boxNum(c.value);
        $('cp-max').value = boxNum(c.maxDiscount || '');
        $('cp-min').value = boxNum(c.minOrder || '');
        $('cp-uses').value = boxNum(c.maxUses || '');
        $('cp-per').value = boxNum(c.perCustomer || '');
        $('cp-start').value = c.startsOn || '';
        $('cp-end').value = c.endsOn || '';
        $('cp-note').value = c.note || '';
        $('cp-active').checked = c.active;
        if ($('cp-auto')) $('cp-auto').checked = Boolean(c.auto);
        cpPicked.clear();
        c.categories.forEach((x) => cpPicked.add(x));
        $('cp-cats').querySelectorAll('input').forEach((i) => { i.checked = cpPicked.has(i.value); });
        cpProducts = (c.products || []).slice();
        cpProductsNote();
        // (A coupon with limits opens them: admin review A22.)
        $('cp-limits').open = Boolean(c.maxDiscount || c.minOrder || c.maxUses || c.perCustomer || c.startsOn || c.endsOn || c.auto || !c.active || c.note || c.categories.length || cpProducts.length);
        $('cp-form-title').textContent = t('cp.editTitle');
        cpOpenForm();
        $('cp-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
        $('cp-code').focus({ preventScroll: true });
      } else if (tog) {
        const c = find(tog.dataset.cpToggle);
        if (!c) return;
        if (!c.active) return cpSetActive(c, true);
        // (Pausing asks first, naming the coupon and what happens: owner's choice, 29 Nov.)
        const go = await AdminCoupons.ask({ title: t('cp.pauseAsk', { code: c.code }), text: `${t('cp.pauseText')} ${cpUsedText(c)}`, ok: t('cp.pauseOk'), cancel: t('me.cancel') });
        if (go === 'ok') await cpSetActive(c, false);
      } else if (del) {
        const c = find(del.dataset.cpDel);
        if (!c) return;
        const go = await AdminCoupons.ask({ title: t('cp.deleteAsk', { code: c.code }), text: `${t('cp.deleteText')} ${cpUsedText(c)}`, ok: t('cp.deleteOk'), danger: true, alt: c.active ? t('cp.pauseInstead') : '', cancel: t('me.cancel') });
        if (go === 'alt') await cpSetActive(c, false);
        else if (go === 'ok') {
          try {
            await adminApi(`/api/admin/coupons/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
            if ($('cp-id').value === c.id) resetCouponForm();
            await loadCoupons();
            toast(t('cp.deleted', { code: c.code }));
          } catch (err) {
            // Sent for Management's approval: the row now says it's waiting (so it isn't pressed again).
            if (sentForApproval(err)) loadCoupons().catch(() => {});
            else toast(err.message, 'error');
          }
        }
      } else if (wd) {
        const go = await AdminCoupons.ask({ title: t('cp.withdrawAsk'), text: t('cp.withdrawText', { code: wd.dataset.code || '' }), ok: t('cp.withdraw'), cancel: t('me.cancel') });
        if (go !== 'ok') return;
        await adminApi(`/api/admin/approvals/${encodeURIComponent(wd.dataset.cpWithdraw)}`, { method: 'DELETE' });
        toast(t('cp.withdrawn'));
        await loadCoupons();
        loadSession().catch(() => {}); // (the count of my requests on the menu)
      }
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  // ---------- Review: complex or flagged jobs, checked by the shop before printing ----------
  let reviewData = null; // { items } from GET /api/admin/review, oldest first
  let reviewCount = null; // null until the list has loaded once
  let reviewError = '';
  let rvScrollTo = null;
  const rvOpen = new Set(); // item ids whose details are open
  const rvNote = {}; // item id -> unsent note to the customer
  const rvMsg = {}; // item id -> { text, ok }
  const rvSideMsg = {}; // `${item id}:${side id}` -> { text, ok }
  const rvLink = {}; // item id -> proof link returned by "resend"
  const rvBusy = new Set();
  const hasStr = (k) => Boolean(window.POD_STRINGS[k]);
  const byAgeRv = (a, b) => String(a.orderedAt || '').localeCompare(String(b.orderedAt || '')) || (a.position || 0) - (b.position || 0);
  const proofOf = (item) => (item && item.proof) || {};
  const rvSides = (item) => (proofOf(item).sides && proofOf(item).sides.length ? proofOf(item).sides : (item && item.sides) || []);
  const rvReasons = (item) => [...new Set([...((item.review && item.review.reasons) || []), ...((proofOf(item).review && proofOf(item).review.reasons) || [])])];
  const rvFind = (id) => reviewData && reviewData.items.find((i) => i.id === id);
  const mm = (inches) => Math.round(inches * 25.4 * 10) / 10;
  const absLink = (link) => { try { return new URL(link, location.origin).href; } catch (e) { return link; } };

  function setReview(items) {
    reviewData = { items: items.slice().sort(byAgeRv) };
    // The badge counts only what waits for the shop (it said ٢ while both waited for the customer: admin review A5).
    reviewCount = reviewData.items.filter((i) => i.status === 'review').length;
  }
  // (A corrected file being chosen: the file window is open, so the card isn't drawn again under it and the file
  // chosen isn't lost. Two minutes at most. QA 25 Nov.)
  let rvPickingAt = 0;
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#rv-list [data-rv-file], #rv-list [data-rv-photo], #rv-list .rv-photo-row label')) rvPickingAt = Date.now(); }, true);
  document.addEventListener('change', (e) => { if (e.target.closest && e.target.closest('#rv-list [data-rv-file], #rv-list [data-rv-photo]')) rvPickingAt = 0; }, true);
  window.addEventListener('focus', () => { setTimeout(() => { rvPickingAt = 0; }, 1500); });
  async function loadReview() {
    // Don't redraw while the admin is typing a note, or choosing a file.
    const ae = document.activeElement;
    if (reviewData && ae && ae.closest && ae.closest('#rv-list') && ae.tagName === 'TEXTAREA') return;
    if (reviewData && rvPickingAt && Date.now() - rvPickingAt < 120000) return;
    try {
      const items = (await adminApi('/api/admin/review')).items || [];
      await ensureOrders(items);
      setReview(items);
      reviewError = '';
    } catch (err) {
      if (err.status === 401) throw err;
      reviewError = err.message || t('rv.loadFailed');
    }
    renderReview();
    renderReviewCount();
  }
  async function loadReviewCount() {
    try {
      setReview((await adminApi('/api/admin/review')).items || []);
    } catch (e) { /* not available or signed out: no badge */ }
    renderReviewCount();
    renderReviewNotice();
  }
  function renderReviewCount() {
    // (The opening screen's "Waiting for your review" follows too.)
    const card = document.querySelector('#stats .stat-review');
    if (card) { card.querySelector('b').textContent = POD.num(reviewCount || 0); card.classList.toggle('has', Boolean(reviewCount)); }
    const el = $('rv-count');
    if (!el) return;
    el.hidden = !reviewCount;
    el.textContent = reviewCount ? POD.num(reviewCount) : '';
    el.title = reviewCount ? POD.plural('rv.count', reviewCount) : '';
  }
  /** On the print queue: how many jobs wait for review (they are not in the queue until approved). */
  function renderReviewNotice() {
    const el = $('rv-queue-note');
    if (!el) return;
    el.innerHTML = reviewCount
      ? `<div class="notice rv-queue-notice"><span>${esc(POD.plural('rv.queueNotice', reviewCount))}</span><button class="btn btn-sm" type="button" data-go-tab="review">${esc(t('rv.goReview'))}</button></div>`
      : '';
  }
  /** An item in the print queue that still needs approval: a badge and a link, no print buttons. */
  function reviewQueueRow(item) {
    return `
      <div class="card queue-row rv-qrow">
        <img src="${esc(item.sides[0].previewUrl)}" alt="" ${zoomAttr(item)}>
        <div>
          <strong>${esc(tr(item.productName))}</strong> ${pill(item.status)} <span class="pill rv-noprint">${esc(t('rv.notPrintable'))}</span>${expressPill(item)}${samplePill(item)}${piecesPill(item)}
          <div class="muted small">${esc([item.orderNumber, t('admin.spec.itemOf', { i: item.position, n: item.of }), ...colourSizeText(item)].join(SEP()))}</div>
        </div>
        <div class="queue-actions">${can('review.view') ? `<button class="btn btn-sm" type="button" data-rv-goto="${esc(item.id)}">${esc(t('rv.goReview'))}</button>` : ''}</div>
      </div>`;
  }
  /** Orders table: items waiting for review or the customer's approval. */
  function orderReview(o) {
    const waiting = o.items.filter((i) => IN_REVIEW.has(i.status));
    if (!waiting.length) return '';
    return `<div class="rv-order-note">${waiting.map((i) => `<span class="rv-order-item"><span class="pill ${esc(i.status)}">${o.items.length > 1 ? esc(POD.num(i.position)) + '. ' : ''}${esc(t('admin.status.' + i.status))}</span>${can('review.view') ? `<button class="btn btn-sm" type="button" data-rv-goto="${esc(i.id)}">${esc(t('rv.goReview'))}</button>` : ''}</span>`).join('')}</div>`;
  }

  function reasonText(item, r) {
    if (r === 'reopened') {
      // (Sent to a printing house or on a DTF film when it came back: said here until it's dealt with.)
      const ws = (item.review && Array.isArray(item.review.reopenWarnings) ? item.review.reopenWarnings : []).map((w) => (w.kind === 'house' ? t('back.warnHouse', { house: w.house, date: POD.date(w.at) }) : t('back.warnFilm', { film: w.film })));
      return [t('rv.reason.reopened', { why: (item.review && item.review.reopenReason) || '' }), ...ws.map((x) => `⚠ ${x}`)].join(' ');
    }
    const m = proofOf(item).merge || item.merge;
    if (r === 'nameList' && m && m.count) return `${t('rv.reason.nameList')}${SEP()}${t('rv.copies', { n: POD.num(m.count) })}`;
    if (r === 'bulk') return `${t('rv.reason.bulk')}${SEP()}${countText(item)}`;
    return hasStr('rv.reason.' + r) ? t('rv.reason.' + r) : r;
  }
  function renderReview() {
    const el = $('rv-list');
    if (!reviewData) {
      el.innerHTML = reviewError ? `<p class="notice">${esc(reviewError)}</p>` : '';
      return;
    }
    const items = reviewData.items;
    // Two parts (QA #67, admin review A5): what waits for the shop's check first, then what waits for the customer.
    // (#257, owner 4 Dec: paid first, then the rest; each group oldest first, as the server sends them.)
    const mine = items.filter((i) => i.status === 'review').sort((a, b) => (b.paid === false ? 0 : 1) - (a.paid === false ? 0 : 1));
    const theirs = items.filter((i) => i.status !== 'review');
    const head = (k, n) => `<h2 class="rv-part-h" data-rv-part="${k}">${esc(t(k === 'mine' ? 'rv.mineH' : 'rv.theirsH', { n: POD.num(n) }))} <small>${esc(t(k === 'mine' ? 'rv.mineLine' : 'rv.theirsLine'))}</small></h2>`;
    el.innerHTML = (reviewError ? `<p class="notice small">${esc(reviewError)}</p>` : '')
      + (!items.length ? `<div class="card empty rv-empty"><p class="muted">${esc(t('rv.empty'))}</p></div>`
        : head('mine', mine.length) + (mine.length ? mine.map(rvRow).join('') : `<div class="card empty rv-empty"><p class="muted">${esc(t('rv.mineNone'))}</p></div>`)
          + (theirs.length ? head('theirs', theirs.length) + theirs.map(rvRow).join('') : ''));
    // (An item open on a phone fills the screen: the page under it doesn't scroll.)
    document.body.classList.toggle('rv-open', Boolean(el.querySelector('.rv-item.is-open')));
    if (rvScrollTo) {
      const target = document.getElementById('rv-' + rvScrollTo);
      if (target) target.scrollIntoView({ block: 'start' });
      rvScrollTo = null;
    }
  }
  /** #257: «مدفوع» or «مستنية الدفع» on each review card (two pills only: «تحويل للمراجعة» would read as a design review). */
  const rvPayPill = (item) => (typeof item.paid === 'boolean' ? ` <span class="pill ${item.paid ? 'pay-paid' : 'pay-pending'}" data-rv-pay="${item.paid ? 'paid' : 'waiting'}">${esc(t(item.paid ? 'dpay.pill.paid' : 'dpay.pill.waiting'))}</span>` : '');
  function rvRow(item) {
    const isOpen = rvOpen.has(item.id);
    const c = item.customer || {};
    const thumb = (rvSides(item)[0] || {}).previewUrl || (item.sides && item.sides[0] && item.sides[0].previewUrl) || '';
    const m = proofOf(item).merge || item.merge;
    return `
      <article class="card rv-item ${isOpen ? 'is-open' : ''}" id="rv-${esc(item.id)}">
        <div class="rv-head">
          ${thumb ? `<img class="rv-thumb" src="${esc(thumb)}" alt="" ${item.sides ? zoomAttr(item) : ''}>` : '<span class="rv-thumb"></span>'}
          <div class="rv-sum">
            <div class="rv-line"><strong>${esc(item.orderNumber || '')}</strong> <span class="muted small">${esc(t('admin.spec.itemOf', { i: item.position, n: item.of }))}</span> ${pill(item.status)}${rvPayPill(item)}${expressPill(item)}${samplePill(item)}${finishPills(item)}</div>
            <div class="rv-line"><b>${esc(tr(item.productName))}</b>${SEP()}${esc(m && m.count ? t('rv.copies', { n: POD.num(m.count) }) : countText(item))}</div>
            <div class="rv-line small">${c.name ? line(c.name) : ''} ${c.phone || c.email ? `<bdi dir="ltr" class="muted">${esc(c.phone || c.email)}</bdi>` : ''}</div>
            <ul class="rv-reasons">${rvReasons(item).map((r) => `<li class="rv-reason rv-r-${esc(r)}">${esc(reasonText(item, r))}</li>`).join('')}</ul>
            <div class="muted small">${esc(t('rv.ordered', { date: when(item.orderedAt) }))}</div>
          </div>
          <button class="btn btn-sm rv-toggle" type="button" data-rv-toggle="${esc(item.id)}" aria-expanded="${isOpen}">${esc(t(isOpen ? 'rv.close' : 'rv.open'))} ${isOpen ? '▴' : '▾'}</button>
        </div>
        ${isOpen ? rvDetail(item) : ''}
      </article>`;
  }

  function rvDetail(item) {
    const proof = proofOf(item);
    const sides = rvSides(item);
    const color = proof.color || item.color || {};
    const size = proof.size || item.size || {};
    const process = proof.process || item.process;
    // Embroidery with a printed side: both, each with how it's made.
    const procs = processesOf({ method: proof.method === 'embroidery' ? 'embroidery' : item.method, process }, sides);
    const facts = [
      [t('rv.product'), esc(tr((proof.product && proof.product.name) || item.productName))],
      hasQty(item) ? [t('adminQty.title'), qtySummary(item)] : [t('rv.colourSize'), `${color.hex ? `<span class="qty-dot" style="background:${esc(color.hex)}"></span>` : ''}${esc(tr(color.name))}${SEP()}${esc(tr(size.label))}`],
      procs.length > 1 ? [t('rv.method'), `<strong>${esc(methodBoth(procs))}</strong>${procs.filter((p) => hasStr('process.' + p)).map((p) => `<div class="method-step">${esc(t('process.' + p))}</div>`).join('')}`]
        : process && (item.sides || []).some((sd) => sd.fan) ? [t('rv.method'), `<strong style="color:var(--warn)">${esc(`${hasStr('method.' + process) ? t('method.' + process) : process.toUpperCase()}. ${t('process.fan')}`)}</strong>`]
        : process && hasStr('process.' + process) ? [t('rv.method'), esc(t('process.' + process))] : null,
      ...rvFinishFacts(item),
    ].filter(Boolean);
    return `
      <div class="rv-detail">
        <p class="rv-status-help rv-st-${esc(item.status)}">${esc(hasStr('rv.statusHelp.' + item.status) ? t('rv.statusHelp.' + item.status) : '')}</p>
        ${rvComment(item)}
        <div class="rv-grid">
          <section class="rv-proof">
            <h3>${esc(t('rv.proof'))} ${proof.version ? `<span class="pill queued">${esc(t('rv.version', { v: proof.version }))}</span>` : ''}</h3>
            <dl class="rv-facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>
            ${rvEmbroidery(item)}
            ${proof.pages && proof.pages.length ? rvPages(proof.pages) : ''}
            <div class="rv-mockups">${sides.filter((s) => s.previewUrl).map((s) => `<figure><img src="${esc(s.previewUrl)}" alt="" loading="lazy" data-zoom="${esc(JSON.stringify([s.previewUrl]))}"><figcaption>${esc(t('rv.mockup'))} · ${esc(tr(s.name))}</figcaption></figure>`).join('')}</div>
            ${sides.map((s) => rvArtwork(s, item.emb || proof.method === 'embroidery' ? color.hex : '')).join('')}
            ${rvFinishPicture(item)}
            <p class="rv-screen-note small">${esc(t('rv.screenNote'))}</p>
          </section>
          <div class="rv-aside">
            ${rvChecks(item)}
            ${rvFinishBox(item)}
            ${rvActions(item)}
            ${proof.merge || item.merge ? rvNames(item) : ''}
            ${rvHistory(item)}
            ${item.kind === 'book' || proof.pages || item.kind === 'photoset' ? rvPhotos(item) : rvReplace(item)}
            ${rvLinkBox(item)}
          </div>
        </div>
      </div>`;
  }
  // ---------- #340 F3 (part c): an item with finishes on the Review card ----------
  /** Each pass once, in the order of work: { n, pass, name, covers: [{ on, cover }] } from the job card's finish files. */
  function rvPassLines(item) {
    const fj = item.finishJob;
    if (!fj) return [];
    return fj.order.filter((x) => x.kind === 'pass').map((x) => ({ n: x.n, pass: x.pass, name: x.name, covers: fj.files.filter((f) => f.pass === x.pass && typeof f.cover === 'number').map((f) => ({ on: f.on, cover: f.cover })) }));
  }
  const rvSideName = (item, on) => tr(((item.sides || []).find((sd) => sd.id === on) || {}).name || on);
  /** The facts line «التشطيبات: …» (full names, in the order of work), and the paper on the black card. */
  function rvFinishFacts(item) {
    const lines = rvPassLines(item);
    if (!lines.length) return [];
    return [...(item.finishJob.black ? [[t('rv.fin.paperK'), esc(t('rv.fin.paper'))]] : []), [t('rv.fin.factK'), esc(lines.map((l) => tr(l.name)).join('، '))]];
  }
  /** The passes box in the aside: «التشطيبات» with the count, a numbered line per pass (mark, full name, coverage per side). */
  function rvFinishBox(item) {
    const lines = rvPassLines(item);
    if (!lines.length) return '';
    const mark = (pass) => (window.POD_FINISH_MARK && POD_FINISH_MARK.html ? POD_FINISH_MARK.html(pass, POD.lang) : '');
    return `<section class="rv-box rv-fin-box" data-rv-finishes>
        <h3>${esc(t('rv.fin.h'))} <span class="pill" data-fin-count>${esc(countWord('fj.count', lines.length))}</span></h3>
        <ol class="pass-lines">${lines.map((l, k) => `<li data-pass="${esc(l.pass)}"><span class="pl-n">${esc(POD.num(k + 1))}.</span>${mark(l.pass)}<span class="pl-body"><b>${esc(tr(l.name))}</b>${l.covers.length ? `<span class="muted small" data-rv-cover>${esc(l.covers.map((c) => t('rv.fin.cover', { pct: POD.num(Math.round(c.cover)), side: rvSideName(item, c.on) })).join(SEP()))}</span>` : ''}</span></li>`).join('')}</ol>
      </section>`;
  }
  /** In the proof column, after the artwork: what the customer saw on her proof (the editor chat's views), the black card's note. */
  function rvFinishPicture(item) {
    if (!item.finishJob) return '';
    const proof = proofOf(item);
    const views = window.PODGlossProof ? (proof.sides || []).map((s) => window.PODGlossProof.groupHtml(proof, s)).join('') : '';
    return `<div class="rv-fin-pic" data-rv-fin-pic><div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('rv.fin.picH'))}</div>
      ${item.finishJob.black ? `<p class="notice small" data-rv-fin-black>${esc(t('rv.fin.black'))}</p>` : ''}${views}</div>`;
  }
  function rvPages(pages) {
    const shown = pages.slice(0, 12);
    return `<div class="rv-pages-wrap"><div class="small muted" style="font-weight:700;margin-bottom:6px">${esc(t('rv.pages'))}</div>
      <div class="rv-pages">${shown.map((u, k) => `<figure><img src="${esc(u)}" alt="" loading="lazy" data-zoom="${esc(JSON.stringify([u]))}"><figcaption>${esc(POD.num(k + 1))}</figcaption></figure>`).join('')}</div>
      ${pages.length > shown.length ? `<div class="muted small">${esc(t('rv.morePages', { n: POD.num(pages.length - shown.length) }))}</div>` : ''}</div>`;
  }
  /**
   * One printed side: the print file on a checkerboard with the trim and safe lines, then its sizes. (This card is
   * the owner's check, in the page's language and digits like the rest of Review; the job card for the print floor
   * keeps its sizes in 0-9, see cm above. In the page's direction too: "١٢٠٠ × ١٦٠٠" forced left to right reads
   * 1600 × 1200.)
   */
  // (ground: the garment's colour behind an embroidery's artwork; a white name on the checkerboard couldn't be seen. QA #12.)
  function rvArtwork(s, ground = '') {
    const b = Number(s.bleedIn) || 0;
    const safe = Number(s.safeIn) || 0;
    const w = Number(s.widthIn) || 0;
    const h = Number(s.heightIn) || 0;
    const W = w + 2 * b || 1;
    const H = h + 2 * b || 1;
    const r = (x, y, rw, rh, cls) => `<rect class="${cls}" x="${x}" y="${y}" width="${Math.max(0, rw)}" height="${Math.max(0, rh)}" vector-effect="non-scaling-stroke"/>`;
    const board = s.artworkUrl ? `
      <div class="rv-board" style="aspect-ratio:${W} / ${H};width:min(100%, ${Math.max(120, Math.round((340 * W) / H))}px)${/^#[0-9a-f]{3,8}$/i.test(ground || '') ? `;background:${ground}` : ''}">
        <img src="${esc(s.artworkUrl)}" alt="${esc(t('rv.artwork', { side: tr(s.name) }))}" loading="lazy">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${r(b, b, w, h, 'rv-trim')}${safe ? r(b + safe, b + safe, w - 2 * safe, h - 2 * safe, 'rv-safe') : ''}</svg>
      </div>
      <div class="rv-legend small"><span><i class="rv-key rv-key-trim"></i>${esc(t('rv.legendTrim'))}</span>${safe ? `<span><i class="rv-key rv-key-safe"></i>${esc(t('rv.legendSafe'))}</span>` : ''}</div>` : '';
    const extra = [b ? t('rv.bleed', { mm: mm(b) }) : '', safe ? t('rv.safe', { mm: mm(safe) }) : ''].filter(Boolean).join(SEP());
    return `
      <figure class="rv-art">
        <figcaption><b>${esc(t('rv.artwork', { side: tr(s.name) }))}</b></figcaption>
        ${board}
        <dl class="rv-dims small">
          ${w && h ? `<dt>${esc(t('rv.size'))}</dt><dd>${esc(t('rv.sizeLine', { w: Number(cm(w)), h: Number(cm(h)), wi: Math.round(w * 100) / 100, hi: Math.round(h * 100) / 100 }))}${extra ? `<div class="muted">${esc(extra)}</div>` : ''}</dd>` : ''}
          ${s.widthPx && s.heightPx ? `<dt>DPI · px</dt><dd dir="ltr">${esc(t('rv.resolution', { dpi: s.dpi || '?', w: s.widthPx, h: s.heightPx }))}</dd>` : ''}
        </dl>
      </figure>`;
  }
  /**
   * A print check in the page's words and digits: numbers stay numbers, so t() writes them as ١٢٣ on the Arabic
   * page like the rest of the card (QA 25 Nov: "1200 × 1600 px", "139 DPI" inside Arabic sentences).
   */
  function checkText(c) {
    const p = {};
    const n = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);
    for (const [k, v] of Object.entries(c.params || {})) p[k] = Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? POD.num(x) : x)).join(POD.lang === 'ar' ? '، ' : ', ') : n(v);
    // Booklet pages left blank ("2–4, 6"): the page's digits and list commas, as on the proof; one page has its own sentence.
    if (typeof p.pages === 'string') p.pages = p.pages.split(/\s*,\s*/).filter(Boolean).map((r) => r.replace(/\d+/g, (d) => POD.num(Number(d)))).join(POD.lang === 'ar' ? '، ' : ', ');
    const one = c.id === 'blankPages' && (c.params || {}).count === 1;
    // (Touching the edge, 0 mm: said in words, as the proof page does, not "closer than 0 mm", QA 25 Nov.)
    const key = one ? 'pf.blankPages.one' : c.id === 'outsideSafe' && !Number((c.params || {}).mm) ? ((c.params || {}).name ? 'pf.outsideSafe.named' : 'pf.outsideSafe.edge') : 'pf.' + c.id;
    return hasStr(key) ? t(key, p) : hasStr('pf.' + c.id) ? t('pf.' + c.id, p) : t('pf.unknown', { id: c.id });
  }
  function rvChecks(item) {
    const pf = item.preflight || proofOf(item).preflight;
    const checks = (pf && pf.checks) || [];
    const rank = { fail: 0, warn: 1, info: 2 };
    const list = checks.slice().sort((a, b) => (rank[a.level] ?? 3) - (rank[b.level] ?? 3));
    const sideName = (id) => { const s = rvSides(item).find((x) => x.id === id) || ((proofOf(item).gloss || {}).bare || []).find((x) => x.id === id); return s ? tr(s.name) : id; }; // ed: raised gloss (#306): a side with gloss and no print is named too (its warning read "back: …")
    return `
      <section class="rv-box rv-checks-box">
        <h3>${esc(t('rv.checks'))} ${pf && pf.status ? `<span class="rv-pf rv-pf-${esc(pf.status)}">${esc(t('rv.pf.' + pf.status))}</span>` : ''}</h3>
        ${!pf ? `<p class="muted small">${esc(t('rv.checksNone'))}</p>` : !list.length ? `<p class="small rv-ok">✓ ${esc(t('rv.checksPass'))}</p>` : `
        <ul class="rv-checks">${list.map((c) => `
          <li class="rv-check rv-lv-${esc(c.level)}"><span class="rv-lv">${esc(hasStr('rv.level.' + c.level) ? t('rv.level.' + c.level) : c.level)}</span><span class="rv-check-text">${c.side ? `<b>${esc(sideName(c.side))}:</b> ` : ''}${esc(checkText(c))}</span></li>`).join('')}
        </ul>`}
      </section>`;
  }
  /** The newest note: the customer's comment when they asked for changes, or the shop's note to them. */
  function rvLastNote(item) {
    const list = item.approvals || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const a = list[i] || {};
      if (a.by === 'customer' && a.action === 'rejected') return a.note ? { who: 'customer', note: a.note, at: a.at } : null;
      if (a.by === 'shop' && a.action === 'changes' && a.note && !a.side) return { who: 'shop', note: a.note, at: a.at };
      if (a.action === 'approved') return null;
    }
    return null;
  }
  function rvComment(item) {
    const n = rvLastNote(item);
    if (!n) return '';
    return `<blockquote class="rv-comment rv-comment-${n.who}"><div class="small"><b>${esc(t(n.who === 'customer' ? 'rv.customerComment' : 'rv.shopNote'))}</b>${n.at ? `${SEP()}<span class="muted">${esc(when(n.at))}</span>` : ''}</div><p dir="auto">${esc(n.note)}</p></blockquote>`;
  }
  function rvHistory(item) {
    const list = (item.approvals || []).slice().reverse();
    const isReplace = (a) => a.by === 'shop' && a.action === 'changes' && a.side;
    const sideName = (id) => { const s = rvSides(item).find((x) => x.id === id); return s ? tr(s.name) : id; };
    const what = (a) => (isReplace(a) ? `${t('rv.action.replaced')} · ${sideName(a.side)}` : hasStr('rv.action.' + a.action) ? t('rv.action.' + a.action) : a.action || '');
    const by = (a) => [hasStr('rv.by.' + a.by) ? t('rv.by.' + a.by) : a.by || '', a.via && hasStr('rv.via.' + a.via) ? t('rv.via.' + a.via) : ''].filter(Boolean).join(' ');
    return `
      <section class="rv-box">
        <h3>${esc(t('rv.history'))}</h3>
        ${list.length ? `
        <table class="rv-history">
          <thead><tr><th>${esc(t('rv.col.action'))}</th><th>${esc(t('rv.col.by'))}</th><th>${esc(t('rv.col.when'))}</th><th>${esc(t('rv.col.version'))}</th><th>${esc(t('rv.col.note'))}</th></tr></thead>
          <tbody>${list.map((a) => `
            <tr class="rv-h-${esc(a.action)}">
              <td data-label="${esc(t('rv.col.action'))}"><span><b>${esc(what(a))}</b>${a.sample ? ` <span class="pill rv-sample">${esc(t('rv.sampleAsked'))}</span>` : ''}</span></td>
              <td data-label="${esc(t('rv.col.by'))}"><span>${esc(by(a))}</span></td>
              <td data-label="${esc(t('rv.col.when'))}"><span>${a.at ? esc(when(a.at)) : '—'}</span></td>
              <td data-label="${esc(t('rv.col.version'))}"><span>${a.version != null ? esc(/^\d+$/.test(String(a.version)) ? POD.num(Number(a.version)) : String(a.version)) : '—'}</span></td>
              <td data-label="${esc(t('rv.col.note'))}"><span dir="auto">${a.note ? esc(a.note) : '<span class="muted">—</span>'}</span></td>
            </tr>`).join('')}
          </tbody>
        </table>` : `<p class="muted small">${esc(t('rv.historyNone'))}</p>`}
      </section>`;
  }
  function rvNames(item) {
    const m = { ...(item.merge || {}), ...(proofOf(item).merge || {}) };
    const cols = m.columns || [];
    const rows = (m.sample || []).slice(0, 3);
    const cell = (row, col, k) => (Array.isArray(row) ? row[k] : row && typeof row === 'object' ? row[col] : k === 0 ? row : '');
    const printUrl = item.sides && item.sides[0] && item.sides[0].printUrl;
    return `
      <section class="rv-box">
        <h3>${esc(t('rv.nameList'))}</h3>
        <p class="small" style="margin:0 0 8px">${esc(t('rv.nameListInfo', { n: POD.num(m.count || 0), cols: cols.join(', ') }))}</p>
        ${rows.length && cols.length ? `
        <div class="rv-names-wrap"><div class="muted small">${esc(t('rv.nameListFirst'))}</div>
          <table class="rv-names"><thead><tr><th>#</th>${cols.map((c) => `<th dir="auto">${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map((row, i) => `<tr><td>${esc(POD.num(i + 1))}</td>${cols.map((c, k) => `<td dir="auto">${esc(cell(row, c, k) ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>
        </div>` : ''}
        ${printUrl ? `<button class="btn btn-sm" type="button" data-download="${esc(printUrl)}?format=merge-csv">⬇ ${esc(t('rv.csv'))}</button>` : ''}
      </section>`;
  }
  /** QA #334: why a piece is made again, the problem's kind in the reader's language (a remake from «مشاكل العملاء»). */
  const redoWhy = (r) => (r && r.kind && hasStr('prb.kind.' + r.kind) ? `${t('prb.kind.' + r.kind)}${r.note ? `: ${r.note}` : ''}` : (r && r.reason) || '');
  const msgHtml = (m) => (m ? `<p class="rv-msg ${m.ok ? 'ok' : 'bad'}" aria-live="polite">${esc(m.text)}</p>` : '<p class="rv-msg" aria-live="polite"></p>');
  function rvActions(item) {
    if (!can('review.work')) return `<section class="rv-box rv-decide"><h3>${esc(t('rv.actions'))}</h3><p class="muted small rv-readonly">${esc(t('role.reviewReadOnly'))}</p></section>`;
    const id = esc(item.id);
    const busy = rvBusy.has(item.id);
    const v = proofOf(item).version;
    return `
      <section class="rv-box rv-decide">
        <h3>${esc(t('rv.actions'))}</h3>
        ${item.status === 'awaiting_approval' ? `<p class="muted small">${esc(t('rv.awaitingNote', { v: v || '' }))}</p>` : ''}
        ${item.status !== 'awaiting_approval' && !customerApproved(item) ? `<p class="rv-hint small">${esc(t('rv.notYetApproved'))}</p>` : ''}
        <label class="small" for="rv-note-${id}"><b>${esc(t('rv.note'))}</b></label>
        <textarea id="rv-note-${id}" data-rv-note="${id}" rows="3" maxlength="1000" dir="auto" placeholder="${esc(t('rv.notePh'))}">${esc(rvNote[item.id] || '')}</textarea>
        <div class="rv-btns">
          <button class="btn btn-primary" type="button" data-rv-act="approve" data-rv-id="${id}" ${busy ? 'disabled' : ''}>✓ ${esc(t('rv.approve'))}</button>
          ${item.kind && item.kind !== 'product' ? '' : `<button class="btn" type="button" data-rv-act="changes" data-rv-id="${id}" ${busy ? 'disabled' : ''} data-short="${esc(t('rv.askChangesShort'))}"><span class="rv-btn-long">✎ ${esc(t('rv.askChanges'))}</span></button>`}
        </div>
        ${rvShopEdit(item)}
        ${msgHtml(rvMsg[item.id])}
      </section>`;
  }
  /**
   * The shop edits the design itself (owner's request, 25 Nov): the editor opens with the job's design; saved, it goes
   * to the customer to approve, or prints without asking (an owner's decision; anyone else asks an owner).
   */
  function rvShopEdit(item) {
    if ((item.kind && item.kind !== 'product') || !/^[0-9a-f-]{36}$/i.test(item.designId || '') || !item.orderId) return '';
    if (item.shopEditWaiting) return `<p class="rv-hint small">⏳ ${esc(t('rv.shopEditWaiting', { by: item.shopEditWaiting.by || '—' }))}</p>`;
    return `
        <div class="rv-shopedit" style="margin-top:10px">
          <button class="btn" type="button" data-rv-shopedit="${esc(item.id)}" ${rvBusy.has(item.id) ? 'disabled' : ''}>🖌 ${esc(t('rv.shopEdit'))}</button>
          <p class="muted small" style="margin:4px 0 0">${esc(t(access && access.owner ? 'rv.shopEditHelp' : 'rv.shopEditHelpTeam'))}</p>
        </div>`;
  }
  /** Did the customer approve exactly the files that are there now? (Else approving sends them the proof first.) */
  const customerApproved = (item) => Boolean(item.approval && item.filesMatchApproval !== false && (!proofOf(item).proofHash || item.approval.proofHash === proofOf(item).proofHash));
  function rvReplace(item) {
    if (item.kind === 'gangsheet' || !can('review.work')) return '';
    const sides = rvSides(item).filter((s) => s.widthPx && s.heightPx);
    if (!sides.length) return '';
    // Name lists: the item data doesn't say which sides carry the names (the server refuses those),
    // so no replacement upload at all; the customer corrects the list or the design.
    if (proofOf(item).merge || item.merge) {
      return `
      <section class="rv-box">
        <h3>${esc(t('rv.replace'))}</h3>
        <p class="muted small rv-replace-names" style="margin:0">${esc(t('rv.replaceNamesNote'))}</p>
      </section>`;
    }
    const busy = rvBusy.has(item.id);
    return `
      <section class="rv-box">
        <h3>${esc(t('rv.replace'))}</h3>
        <p class="muted small" style="margin:0 0 8px">${esc(t('rv.replaceHelp'))}</p>
        ${sides.map((s) => `
          <div class="rv-up">
            <label class="btn btn-sm rv-file ${busy ? 'is-busy' : ''}">
              <input class="rv-file-input" type="file" accept="image/png" data-rv-file="${esc(item.id)}" data-rv-side="${esc(s.id)}" ${busy ? 'disabled' : ''}>
              ⬆ ${esc(t('rv.replaceSide', { side: tr(s.name), w: s.widthPx, h: s.heightPx }))}
            </label>
            ${rvSideMsg[item.id + ':' + s.id] ? msgHtml(rvSideMsg[item.id + ':' + s.id]) : ''}
          </div>`).join('')}
      </section>`;
  }
  function rvLinkBox(item) {
    const id = esc(item.id);
    const link = rvLink[item.id] || item.proofLink;
    // Waiting for the customer's changes: their own "edit it and send it again" link, to pass on by WhatsApp
    // (a customer with no email). It opens that item in the editor only: no amounts, nothing else of the order.
    const edit = item.status === 'changes_requested' && typeof item.reviseLink === 'string' && /^\/editor\?/.test(item.reviseLink) ? item.reviseLink : null;
    return `
      <section class="rv-box">
        <h3>${esc(t('rv.link'))}</h3>
        ${link ? `<div class="rv-link"><input type="text" readonly dir="ltr" id="rv-link-${id}" value="${esc(absLink(link))}" aria-label="${esc(t('rv.link'))}"><button class="btn btn-sm" type="button" data-rv-copy="${id}">${esc(t('rv.copy'))}</button></div>
          <p class="muted small" style="margin:4px 0 0">${esc(t('rv.linkForCustomer'))}</p>` : edit ? '' : `<p class="muted small">${esc(t('rv.linkNone'))}</p>`}
        ${edit ? `<p class="small" style="margin:8px 0 4px"><b>${esc(t('rv.editLink'))}</b></p>
          <div class="rv-link"><input type="text" readonly dir="ltr" id="rv-link-edit-${id}" value="${esc(absLink(edit))}" aria-label="${esc(t('rv.editLink'))}"><button class="btn btn-sm" type="button" data-rv-copy="edit-${id}">${esc(t('rv.copy'))}</button></div>
          <p class="muted small" style="margin:4px 0 0">${esc(t('rv.editLinkHelp'))}</p>` : ''}
        ${!can('review.work') ? '' : item.status === 'awaiting_approval'
          ? `<button class="btn btn-sm" type="button" data-rv-act="resend" data-rv-id="${id}" ${rvBusy.has(item.id) ? 'disabled' : ''}>↻ ${esc(t('rv.resend'))}</button>`
          : `<p class="muted small" style="margin:0">${esc(t('rv.resendWhen'))}</p>`}
        ${rvMsg['link:' + item.id] ? msgHtml(rvMsg['link:' + item.id]) : ''}
      </section>`;
  }

  /** Put an item from an action's answer into the list (it leaves the list once printable). */
  function rvApply(id, r) {
    const fresh = r && (r.item && r.item.id ? r.item : r.id ? r : null);
    if (!fresh || !reviewData) return false;
    const list = reviewData.items;
    const k = list.findIndex((i) => i.id === id);
    if (!IN_REVIEW.has(fresh.status)) {
      if (k >= 0) list.splice(k, 1);
      rvOpen.delete(id);
    } else if (k >= 0) list[k] = { ...list[k], ...fresh };
    else list.push(fresh);
    reviewCount = list.length;
    return true;
  }
  async function rvAfter(id, r) {
    if (!rvApply(id, r)) {
      // The answer was only a status: read the list again.
      try { setReview((await adminApi('/api/admin/review')).items || []); } catch (e) { /* keep what we have */ }
    }
    renderReviewCount();
  }
  async function rvAction(id, act) {
    const note = (rvNote[id] || '').trim();
    const msgKey = act === 'resend' ? 'link:' + id : id;
    const waitingChanges = act === 'approve' && (rvFind(id) || {}).status === 'changes_requested';
    if ((act === 'changes' || waitingChanges) && !note) {
      rvMsg[id] = { text: t(waitingChanges ? 'rv.changesApproveNote' : 'rv.noteRequired'), ok: false };
      renderReview();
      const ta = document.getElementById('rv-note-' + id);
      if (ta) ta.focus();
      return;
    }
    // Owner's decision 7 (QA #67): the automatic check says «فيه مشاكل» → «وافق برضه؟», naming them.
    if (act === 'approve') {
      const it = rvFind(id);
      const pf = it && (it.preflight || proofOf(it).preflight);
      const fails = ((pf && pf.checks) || []).filter((c) => c.level === 'fail');
      if (fails.length) {
        const sideName = (sid) => { const x = rvSides(it).find((y) => y.id === sid); return x ? tr(x.name) : ''; };
        const list = fails.map((c) => `${c.side && sideName(c.side) ? `${sideName(c.side)}: ` : ''}${checkText(c)}`).join(POD.lang === 'ar' ? '، ' : '; ');
        if (!(await askForm({ title: t('rv.approveAnyway'), note: t('rv.approveAnywayNote', { list }), fields: [], ok: t('rv.approveAnywayOk') }))) return;
      }
    }
    rvBusy.add(id);
    rvMsg[msgKey] = { text: t('rv.working'), ok: true };
    renderReview();
    try {
      if (act === 'resend') {
        const r = await adminApi(`/api/admin/items/${encodeURIComponent(id)}/resend-proof`, { method: 'POST', headers: { 'x-lang': POD.lang } });
        if (r && r.proofLink) {
          rvLink[id] = r.proofLink;
          const it = rvFind(id);
          if (it) it.proofLink = r.proofLink;
        }
        rvMsg[msgKey] = { text: t('rv.resent'), ok: true };
      } else {
        const r = await adminApi(`/api/admin/items/${encodeURIComponent(id)}/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang },
          body: JSON.stringify({ action: act, ...(note ? { note } : {}) }),
        });
        await rvAfter(id, r);
        delete rvNote[id];
        // Approving files the customer has not approved sends them the proof first.
        const done = t(act === 'changes' ? 'rv.changesSent' : r && r.status === 'awaiting_approval' ? 'rv.approvedProofSent' : 'rv.approved');
        rvMsg[msgKey] = { text: done, ok: true };
        toast(done);
      }
    } catch (err) {
      rvMsg[msgKey] = { text: err.message, ok: false };
    }
    rvBusy.delete(id);
    renderReview();
  }
  /** Width and height from a PNG's header (no need to decode a big print file). */
  async function pngSize(file) {
    const head = new Uint8Array(await file.slice(0, 24).arrayBuffer());
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    if (head.length < 24 || !sig.every((x, i) => head[i] === x)) return null;
    const dv = new DataView(head.buffer);
    return { w: dv.getUint32(16), h: dv.getUint32(20) };
  }
  /**
   * Photo prints and kids' books (not made in the editor; owner's decision, 25 Nov): the team puts in a better photo
   * (usually from the customer by WhatsApp), with the note of what changed; the customer approves the new proof.
   * (Each photo's size in brackets: after "·" it read as one number in Arabic, "صورة ١ · ١٠" as "١٠٠١". QA 25 Nov.)
   */
  function rvPhotos(item) {
    const isBook = item.kind === 'book';
    if (!can('review.work') || !(isBook || item.kind === 'photoset')) return '';
    const photos = isBook ? [{ n: 'face' }] : (proofOf(item).photos || []);
    if (!photos.length) return '';
    const id = esc(item.id);
    const busy = rvBusy.has(item.id);
    return `
      <section class="rv-box rv-photos">
        <h3>${esc(t(isBook ? 'rv.photoBookTitle' : 'rv.photoTitle'))}</h3>
        <p class="muted small" style="margin:0 0 8px">${esc(t(isBook ? 'rv.photoBookHelp' : 'rv.photoHelp'))}</p>
        ${photos.slice(0, 60).map((p) => {
          const key = item.id + ':photo:' + p.n;
          return `
          <div class="rv-photo-row" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0">
            ${p.url ? `<img src="${esc(p.url)}" alt="" width="48" height="48" style="object-fit:cover;border-radius:6px" loading="lazy">` : ''}
            <span class="small">${esc(isBook ? t('rv.photoChild') : t('rv.photoN', { n: POD.num(p.n) }))}${p.size && p.size.label ? ` <bdi>(${esc(tr(p.size.label))})</bdi>` : ''}</span>
            <label class="btn btn-sm${busy ? ' disabled' : ''}">${esc(t('rv.photoReplace'))}<input type="file" accept="image/*" hidden data-rv-photo="${id}" data-rv-n="${esc(String(p.n))}" ${busy ? 'disabled' : ''}></label>
            ${rvSideMsg[key] ? msgHtml(rvSideMsg[key]) : ''}
          </div>`;
        }).join('')}
      </section>`;
  }
  /*
   * Kids' books: the child's face is fitted into the oval before it is sent, as the book page does (public/js/book.js:
   * the same oval, view and 720 × 900 picture), so the book gets the face, not a whole phone photo (head, body and
   * room) squeezed into the oval with a tiny face in it (QA 26 Nov). A square view of the photo with the oval; drag it
   * (mouse or finger) or move it with the arrow keys; the slider (or + and −) zooms.
   */
  const FACE_RY = 0.42; // the oval's half height, of the square view (book.js OVAL_RY)
  const FACE_RX = FACE_RY * 0.8;
  /** The chosen face as the book takes it (a 720 × 900 JPEG), or null when cancelled; throws when the browser can't open the photo. */
  async function rvFaceCrop(file, version) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => (im.naturalWidth && im.naturalHeight ? resolve(im) : reject(new Error('empty')));
        im.onerror = () => reject(new Error('unreadable'));
        im.src = url;
      });
      return await faceCropDialog(img, version);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function faceCropDialog(img, version) {
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    const base = Math.min(W, H); // photo pixels across the square view at zoom 1
    const crop = { zoom: 2, x: W / 2, y: H * 0.4 }; // x/y: the photo's point under the oval's centre (as book.js starts)
    const span = () => base / crop.zoom;
    const clamp = () => {
      crop.zoom = Math.min(4, Math.max(1, crop.zoom));
      const half = span() / 2;
      crop.x = Math.min(Math.max(crop.x, half), W - half);
      crop.y = Math.min(Math.max(crop.y, half), H - half);
    };
    const d = document.createElement('dialog');
    d.className = 'pm-dlg rv-crop-dlg';
    d.setAttribute('aria-labelledby', 'rv-crop-title');
    d.innerHTML = `<form method="dialog" class="pm-dlg-form">
        <h3 id="rv-crop-title">${esc(t('rv.cropTitle'))}</h3>
        <p class="muted small" id="rv-crop-hint">${esc(t('rv.cropHint'))}</p>
        <canvas class="rv-crop-view" width="600" height="600" tabindex="0" role="application" aria-label="${esc(t('rv.cropPhoto'))}" aria-describedby="rv-crop-hint"></canvas>
        <div class="rv-crop-zoom"><label for="rv-crop-zoom">${esc(t('rv.cropZoom'))}</label><input type="range" id="rv-crop-zoom" min="1" max="4" step="0.01"></div>
        <p class="muted small">${esc(t('rv.cropProof', { v: version }))}</p>
        <div class="pm-dlg-btns"><button class="btn" type="button" data-crop-cancel>${esc(t('rv.cropCancel'))}</button><button class="btn btn-primary" type="submit" data-crop-use>${esc(t('rv.cropUse'))}</button></div>
      </form>`;
    document.body.appendChild(d);
    const cv = d.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const zoomIn = d.querySelector('#rv-crop-zoom');
    function draw() {
      const S = cv.width;
      const k = S / span();
      ctx.fillStyle = '#e9ecf1';
      ctx.fillRect(0, 0, S, S);
      ctx.drawImage(img, S / 2 - crop.x * k, S / 2 - crop.y * k, W * k, H * k);
      // Everything outside the face oval (hairline to chin) dimmed; the oval and the eye line dotted.
      ctx.save();
      ctx.fillStyle = 'rgba(20,24,33,.55)';
      ctx.beginPath();
      ctx.rect(0, 0, S, S);
      ctx.ellipse(S / 2, S / 2, S * FACE_RX, S * FACE_RY, 0, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(S / 2, S / 2, S * FACE_RX, S * FACE_RY, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(S * (0.5 - FACE_RX * 0.8), S * (0.5 - FACE_RY * 0.12));
      ctx.lineTo(S * (0.5 + FACE_RX * 0.8), S * (0.5 - FACE_RY * 0.12));
      ctx.stroke();
      ctx.restore();
    }
    const update = () => {
      clamp();
      zoomIn.value = String(crop.zoom);
      draw();
    };
    /** The oval's bounding box (4:5) as a 720 × 900 JPEG, white behind a cut-out photo (as book.js exportFace). */
    const exportFace = () => new Promise((resolve) => {
      const out = document.createElement('canvas');
      out.width = 720;
      out.height = 900;
      const h = span() * FACE_RY * 2;
      const w = span() * FACE_RX * 2;
      const g = out.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 720, 900);
      g.drawImage(img, crop.x - w / 2, crop.y - h / 2, w, h, 0, 0, 720, 900);
      out.toBlob(resolve, 'image/jpeg', 0.9);
    });
    zoomIn.addEventListener('input', () => {
      crop.zoom = Number(zoomIn.value) || 1;
      update();
    });
    let drag = null;
    cv.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      cv.setPointerCapture(e.pointerId);
      cv.classList.add('dragging');
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: crop.x, cy: crop.y };
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const k = span() / (cv.getBoundingClientRect().width || 1); // photo pixels per screen pixel
      crop.x = drag.cx - (e.clientX - drag.x) * k;
      crop.y = drag.cy - (e.clientY - drag.y) * k;
      update();
    });
    const endDrag = () => {
      drag = null;
      cv.classList.remove('dragging');
    };
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('lostpointercapture', endDrag);
    // Arrow keys move the photo the way it is dragged (a little; with Shift, more); + and − zoom.
    cv.addEventListener('keydown', (e) => {
      const step = span() * (e.shiftKey ? 0.1 : 0.02);
      const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (moves[e.key]) {
        crop.x += moves[e.key][0];
        crop.y += moves[e.key][1];
      } else if (e.key === '+' || e.key === '=') crop.zoom += 0.1;
      else if (e.key === '-' || e.key === '_') crop.zoom -= 0.1;
      else return;
      e.preventDefault();
      update();
    });
    return new Promise((resolve) => {
      const form = d.querySelector('form');
      d.querySelector('[data-crop-cancel]').addEventListener('click', () => d.close());
      d.addEventListener('close', () => {
        d.remove();
        resolve(null);
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = d.querySelector('[data-crop-use]');
        ok.disabled = true;
        const blob = await exportFace();
        if (!blob) return void (ok.disabled = false);
        resolve(blob);
        d.close();
      });
      update();
      d.showModal();
      cv.focus();
    });
  }
  async function rvPhotoUpload(input) {
    const id = input.dataset.rvPhoto;
    const n = input.dataset.rvN;
    const file = input.files && input.files[0];
    input.value = '';
    const item = rvFind(id);
    if (!file || !item) return;
    const key = id + ':photo:' + n;
    const fail = (text) => { rvSideMsg[key] = { text, ok: false }; renderReview(); };
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) return fail(t('rv.photoNotImage'));
    const changeNote = (rvNote[id] || '').trim();
    if (!changeNote) return fail(t('rv.replaceNoteNeeded'));
    const nextV = (Number(proofOf(item).version) || 0) + 1;
    let body = file;
    if (item.kind === 'book') {
      // The face fitted into the oval (the dialog says the customer gets it as the new proof): its 720 × 900 JPEG is sent.
      try {
        body = await rvFaceCrop(file, nextV);
      } catch (err) {
        return fail(t('rv.cropUnreadable'));
      }
      if (!body) { delete rvSideMsg[key]; renderReview(); return; }
    } else if (!(await askForm({ title: t('rv.replaceConfirm', { v: nextV }), fields: [], ok: t('ask.replaceOk') }))) { delete rvSideMsg[key]; renderReview(); return; }
    rvBusy.add(id);
    rvSideMsg[key] = { text: t('rv.replaceUploading'), ok: true };
    renderReview();
    try {
      const r = await adminApi(`/api/admin/items/${encodeURIComponent(id)}/photo/${encodeURIComponent(n)}`, {
        method: 'PUT',
        headers: { 'Content-Type': body.type || 'application/octet-stream', 'x-lang': POD.lang, 'x-review-note': encodeURIComponent(changeNote) },
        body,
      });
      delete rvNote[id];
      await rvAfter(id, r);
      const v = proofOf(rvFind(id)).version || nextV;
      rvSideMsg[key] = { text: t('rv.replaceDone', { v }), ok: true };
      toast(t('rv.replaceDone', { v }));
    } catch (err) {
      rvSideMsg[key] = { text: err.message, ok: false };
    }
    rvBusy.delete(id);
    renderReview();
  }
  async function rvUpload(input) {
    const id = input.dataset.rvFile;
    const sideId = input.dataset.rvSide;
    const file = input.files && input.files[0];
    input.value = '';
    const item = rvFind(id);
    const side = item && rvSides(item).find((s) => s.id === sideId);
    if (!file || !side) return;
    const key = id + ':' + sideId;
    const fail = (text) => { rvSideMsg[key] = { text, ok: false }; renderReview(); };
    let size = null;
    try { size = await pngSize(file); } catch (e) { return fail(t('rv.replaceUnreadable')); }
    if (!size) return fail(t('rv.replaceNotPng'));
    if (size.w !== Number(side.widthPx) || size.h !== Number(side.heightPx)) {
      return fail(t('rv.replaceBadSize', { w: size.w, h: size.h, side: tr(side.name), ew: side.widthPx, eh: side.heightPx }));
    }
    // What was changed, for the customer (with the new proof): required, so they know what to look at.
    const changeNote = (rvNote[id] || '').trim();
    if (!changeNote) return fail(t('rv.replaceNoteNeeded'));
    const nextV = (Number(proofOf(item).version) || 0) + 1;
    // (Asked in the page, not the browser's own box: QA #67.)
    if (!(await askForm({ title: t('rv.replaceConfirm', { v: nextV }), fields: [], ok: t('ask.replaceOk') }))) { delete rvSideMsg[key]; renderReview(); return; }
    rvBusy.add(id);
    rvSideMsg[key] = { text: t('rv.replaceUploading'), ok: true };
    renderReview();
    try {
      const r = await adminApi(`/api/admin/items/${encodeURIComponent(id)}/replacement/${encodeURIComponent(sideId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'image/png', 'x-lang': POD.lang, 'x-review-note': encodeURIComponent(changeNote) },
        body: file,
      });
      // (Sent with this file: the next side or decision needs its own note. QA 25 Nov.)
      delete rvNote[id];
      await rvAfter(id, r);
      const v = proofOf(rvFind(id)).version || nextV;
      rvSideMsg[key] = { text: t('rv.replaceDone', { v }), ok: true };
      toast(t('rv.replaceDone', { v }));
    } catch (err) {
      rvSideMsg[key] = { text: err.message, ok: false };
    }
    rvBusy.delete(id);
    renderReview();
  }
  $('rv-list').addEventListener('click', async (e) => {
    const tog = e.target.closest('[data-rv-toggle]');
    if (tog) {
      const id = tog.dataset.rvToggle;
      if (rvOpen.has(id)) rvOpen.delete(id);
      else rvOpen.add(id);
      renderReview();
      return;
    }
    const act = e.target.closest('[data-rv-act]');
    if (act) return rvAction(act.dataset.rvId, act.dataset.rvAct);
    // (A new tab of this window: it keeps this tab's sign-in, which the editor uses to save.)
    const se = e.target.closest('[data-rv-shopedit]');
    if (se) {
      const it = rvFind(se.dataset.rvShopedit);
      if (it) window.open(`/editor?design=${encodeURIComponent(it.designId)}&shopEdit=${encodeURIComponent(it.orderId)}.${encodeURIComponent(it.id)}`, '_blank');
      return;
    }
    const copy = e.target.closest('[data-rv-copy]');
    if (copy) {
      const input = document.getElementById('rv-link-' + copy.dataset.rvCopy);
      if (!input) return;
      try {
        await navigator.clipboard.writeText(input.value);
      } catch (err) {
        input.select();
        document.execCommand('copy');
      }
      toast(t('rv.copied'));
    }
  });
  $('rv-list').addEventListener('input', (e) => {
    const id = e.target.dataset && e.target.dataset.rvNote;
    if (id) rvNote[id] = e.target.value;
  });
  $('rv-list').addEventListener('change', (e) => {
    if (e.target.matches('[data-rv-file]')) rvUpload(e.target);
    if (e.target.matches('[data-rv-photo]')) rvPhotoUpload(e.target);
  });
  // "Open in Review" from the print queue and the orders table.
  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-rv-goto]');
    if (!go) return;
    rvOpen.add(go.dataset.rvGoto);
    rvScrollTo = go.dataset.rvGoto;
    document.querySelector('[data-tab="review"]').click();
  });

  // ---------- Large preview on hover ----------
  const zoom = document.createElement('div');
  zoom.className = 'zoom-pop';
  zoom.hidden = true;
  document.body.appendChild(zoom);
  let zoomFor = null;
  function placeZoom(x, y) {
    const r = zoom.getBoundingClientRect();
    const pad = 16;
    let left = x + 24;
    if (left + r.width > innerWidth - pad) left = x - 24 - r.width;
    left = Math.max(pad, left);
    const top = Math.min(Math.max(pad, y - r.height / 2), innerHeight - r.height - pad);
    zoom.style.left = `${left}px`;
    zoom.style.top = `${Math.max(pad, top)}px`;
  }
  // A tap (phone) or a click (computer) on a design's picture opens it large, with ✕ and a second size (admin review
  // A13, QA #67); on a computer the hover preview stays as it is.
  document.addEventListener('click', (e) => {
    const img = e.target.closest && e.target.closest('img[data-zoom]');
    if (!img || e.target.closest('button, a, .na-zoom')) return;
    let urls = [];
    try { urls = JSON.parse(img.dataset.zoom); } catch (err) { urls = [img.src]; }
    zoom.hidden = true;
    const row2 = img.closest('[data-job-row], .gather-items li, .rv-item, tr');
    const name = row2 && row2.querySelector('strong, b, bdi');
    openZoom(urls, 0, name ? name.textContent.trim() : '');
  });
  document.addEventListener('mouseover', (e) => {
    const img = e.target.closest && e.target.closest('[data-zoom]');
    if (img === zoomFor) return;
    zoomFor = img;
    if (!img || !matchMedia('(hover: hover)').matches) { zoom.hidden = true; return; }
    let urls = [];
    try { urls = JSON.parse(img.dataset.zoom); } catch (err) { urls = [img.src]; }
    zoom.classList.toggle('two', urls.length === 2);
    zoom.classList.toggle('many', urls.length > 2);
    // Booklets: the pages wrap into rows sized to fit the window; past 12, the first 11 and "+N pages".
    const MAXZ = 12;
    const shown = urls.length > MAXZ ? urls.slice(0, MAXZ - 1) : urls;
    const tiles = shown.length + (urls.length > MAXZ ? 1 : 0);
    if (urls.length > 2) {
      const cols = Math.min(tiles, Math.max(2, Math.ceil(Math.sqrt(tiles * 1.4))));
      const rows = Math.ceil(tiles / cols);
      const w = Math.min(220, (innerWidth * 0.9 - 16 - 8 * (cols - 1)) / cols);
      const h = Math.min(w * 1.3, (innerHeight * 0.88 - 16 - 8 * (rows - 1)) / rows);
      zoom.style.setProperty('--zoom-w', `${Math.floor(w)}px`);
      zoom.style.setProperty('--zoom-h', `${Math.floor(h)}px`);
      zoom.style.setProperty('--zoom-cols', String(cols));
    }
    zoom.innerHTML = shown.map((u) => `<img src="${esc(u)}" alt="">`).join('') + (urls.length > MAXZ ? `<span class="zoom-more">${esc(t('admin.zoomMore', { n: POD.num(urls.length - shown.length) }))}</span>` : '');
    zoom.hidden = false;
    placeZoom(e.clientX, e.clientY);
    zoom.querySelectorAll('img').forEach((im) => im.addEventListener('load', () => zoomFor === img && placeZoom(e.clientX, e.clientY), { once: true }));
  });
  document.addEventListener('mousemove', (e) => { if (!zoom.hidden && zoomFor) placeZoom(e.clientX, e.clientY); });
  document.addEventListener('scroll', () => { zoom.hidden = true; zoomFor = null; }, { passive: true, capture: true });

  document.addEventListener('click', async (e) => {
    const dl = e.target.closest('[data-download]');
    if (dl) {
      try {
        const res = await fetch(dl.dataset.download, { headers: { ...authHeader(), 'x-lang': POD.lang } });
        if (!res.ok) {
          // 409 notApproved: the file is not (or no longer) the one the customer approved.
          const body = (res.headers.get('content-type') || '').includes('json') ? await res.json().catch(() => null) : null;
          throw new Error((body && body.error) || t(res.status === 409 ? 'rv.notApproved' : 'admin.downloadFailed'));
        }
        // (The name as it is, Arabic included, from filename*=UTF-8''…; else the plain filename="…".)
        const cd = res.headers.get('content-disposition') || '';
        const star = /filename\*=UTF-8''([^;]+)/i.exec(cd);
        let name = /filename="?([^";]+)"?/.exec(cd)?.[1] || 'print.png';
        if (star) { try { name = decodeURIComponent(star[1]); } catch (e) { /* keep the plain name */ } }
        const url = URL.createObjectURL(await res.blob());
        const a = Object.assign(document.createElement('a'), { href: url, download: name });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      } catch (err) {
        toast(err.message, 'error');
      }
      return;
    }
    const rbtn = e.target.closest('[data-redraw]');
    if (rbtn) {
      // Paid images: said and asked before anything is drawn.
      const only = rbtn.dataset.only === 'failed';
      const n = POD.num(Number(rbtn.dataset.n) || 0);
      const sure = await askForm(only
        ? { title: t('admin.redraw.retryAsk'), note: t('admin.redraw.retryNote', { n }), fields: [], ok: t('admin.redraw.retry') }
        : { title: t('admin.redraw.againAsk'), note: t('admin.redraw.againNote', { n }), fields: [], ok: t('admin.redraw.againOk') });
      if (!sure) return;
      rbtn.disabled = true;
      try {
        await adminApi('/api/admin/items/' + encodeURIComponent(rbtn.dataset.redraw) + '/redraw', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify(only ? { only: 'failed' } : {}) });
        toast(t('admin.redraw.started'));
        await refresh();
      } catch (err) {
        toast(err.message, 'error');
        rbtn.disabled = false;
      }
      return;
    }
    // "Show the order": the order beside the list, in place (admin review A3, QA #67).
    const so = e.target.closest('[data-show-order]');
    if (so) return openOrderPanel(so.dataset.showOrder, so);
    const mbtn = e.target.closest('[data-item][data-method]');
    if (mbtn) {
      try {
        await adminApi('/api/admin/items/' + encodeURIComponent(mbtn.dataset.item), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ process: mbtn.dataset.method }),
        });
        await refresh();
      } catch (err) {
        toast(err.message, 'error');
      }
      return;
    }
    const btn = e.target.closest('[data-item][data-status]');
    if (!btn) return;
    // "Ship" in the queue opens the order's shipping box (courier and tracking number) in All orders; it no longer
    // marks the whole order shipped with one click and nothing to track (admin review A1, QA #43).
    if (btn.dataset.status === 'shipped') {
      const it = itemById(btn.dataset.item);
      if (it) openShipping(it.orderId, btn);
      return;
    }
    // "Problem: redo it": what was wrong, kept with the job and the printing house's name (QA #66).
    let redoReason = '';
    let redoPays = '';
    if (btn.dataset.redo) {
      const it = itemById(btn.dataset.item);
      delete btn.dataset.redoPieces;
      // #337 (R1, part 10): which pieces are made again: every line of the item at a first making, each up to its count;
      // a remake found faulty again: only its remade lines, each up to its remade count. All rows start at 0.
      const pi = it && redoPiecesInfo(it);
      const rows = it && window.AskPieces ? (pi ? pi.lines.map((l) => ({ ...l, of: l.qty })) : it.pieceLines) : null;
      const packs = Boolean(rows && rows.every((l) => l.pack));
      const fields = [{ key: 'reason', label: t('house.redoWhy'), type: 'textarea' }];
      // #337 R2 (part 9): a names list or a photo set: the tick list, nothing ticked; a remake found faulty again: only its own
      // names or photos (a photo up to its remade copies). A photo ticked here starts at 1 copy.
      const tkind = it && window.AskPieces && AskPieces.buildTicks ? it.ticksKind || null : null;
      let tRows = null;
      const remadeT = Boolean(it && it.redo && (it.redo.rows || it.redo.prints));
      if (tkind === 'names') {
        try {
          const all = (await adminApi(`/api/admin/items/${encodeURIComponent(it.id)}/names`)).rows || [];
          const only = remadeT && it.redo.rows ? new Set(it.redo.rows.map((x) => x.i)) : null;
          tRows = all.filter((x) => !only || only.has(x.i)).map((x) => ({ key: x.i, name: x.name, no: x.i + 1, details: [x.size, x.color].filter(Boolean).join(POD.lang === 'ar' ? '، ' : ' · '), cells: x.cells || [], pack: it.size && it.size.pack ? tr(it.size.label) : null }));
        } catch (e) { tRows = null; }
      } else if (tkind === 'photos') {
        const lim = remadeT && it.redo.prints ? new Map(it.redo.prints.map((x) => [Number(x.n), Number(x.copies) || 1])) : null;
        tRows = (it.photos || []).filter((ph) => !lim || lim.has(Number(ph.n))).map((ph) => ({ key: ph.n, n: ph.n, size: tr(ph.size && ph.size.label), copies: lim ? lim.get(Number(ph.n)) : Number(ph.copies) || 1, thumb: it.designId ? `/files/designs/${encodeURIComponent(it.designId)}/photos/${ph.n}.jpg` : null }));
      }
      if (tkind && tRows && tRows.length) {
        fields.push({ key: 'ticks', type: 'pieces', opts: {
          kind: tkind, rows: tRows, ticks: {}, legend: t(tkind === 'names' ? 'ticks.remakeWhichNames' : 'ticks.remakeWhichPhotos'), hints: [t('remake.whichHint')],
          ...(remadeT ? { total: (n, all, words) => (n === 1 && all === 1 ? t('remake.totalRemade.oneOfOne') : t('remake.totalRemade', { pieces: words, of: POD.num(all) })) } : {}),
        } });
      } else if (tkind && !tRows) {
        fields.push({ key: 'gone', type: 'line', cls: 'notice warn small', text: t('remake.namesGone') });
      }
      if (!tkind && rows && rows.length) {
        fields.push({ key: 'pieces', type: 'pieces', opts: {
          lines: rows, head: true, legend: t(packs ? 'remake.whichPacks' : 'remake.which'), hints: [t(packs ? 'remake.packsOnly' : 'remake.whichHint')],
          total: (k, all) => (pi ? (k === 1 && all === 1 ? t('remake.totalRemade.oneOfOne') : t('remake.totalRemade', { pieces: AskPieces.count(k, packs), of: POD.num(all) })) : k ? t('remake.total', { pieces: AskPieces.count(k, packs), of: POD.num(all) }) : t('remake.none', { of: AskPieces.count(all, packs) })),
        } });
      }
      const whereF = redoWhereField(it);
      if (whereF) fields.splice(1, 0, whereF);
      fields.push(paysField((it && it.house && it.house.houseName) || '', { noBlank: it && it.blanksOurs === false }));
      const got = await askForm({ title: t('house.redoAsk', { house: it && it.house && it.house.houseName ? inBrackets(it.house.houseName) : '' }).trim(), fields, ok: t('house.redo'),
        check: (v) => (!v.reason ? t('house.redoNeed') : whereF && !(v.where && v.where.length) ? t('house.redoWhere.need') : tkind && !tRows ? t('remake.namesGone') : tkind && tRows && tRows.length && !(v.ticks && v.ticks.length) ? t(tkind === 'names' ? 'ticks.pickNames' : 'ticks.pickPhotos') : !tkind && rows && rows.length && !(v.pieces && v.pieces.length) ? t('remake.pickOne') : '') });
      if (!got) return;
      redoReason = got.reason;
      redoPays = got.pays === 'us' ? 'us' : 'house';
      delete btn.dataset.redoWhere;
      if (got.where && got.where.length) btn.dataset.redoWhere = JSON.stringify(got.where);
      if (got.pieces && got.pieces.length) btn.dataset.redoPieces = JSON.stringify(got.pieces);
      delete btn.dataset.redoTicks;
      if (got.ticks && got.ticks.length) btn.dataset.redoTicks = JSON.stringify(tkind === 'names' ? { redoRows: got.ticks } : { redoPrints: got.ticks });
    }
    btn.disabled = true;
    try {
      // (from: the status this list shows; if a colleague moved the job meanwhile, the server says so.)
      const shown = itemById(btn.dataset.item);
      const itemId = btn.dataset.item;
      const to = btn.dataset.status;
      const got = await adminApi('/api/admin/items/' + encodeURIComponent(itemId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang },
        body: JSON.stringify({ status: to, ...(shown && shown.status ? { from: shown.status } : {}), ...(redoReason ? { redoReason, redoPays } : {}), ...(redoReason && btn.dataset.redoPieces ? { redoPieces: JSON.parse(btn.dataset.redoPieces) } : {}), ...(redoReason && btn.dataset.redoTicks ? JSON.parse(btn.dataset.redoTicks) : {}), ...(redoReason && btn.dataset.redoWhere ? { redoWhere: JSON.parse(btn.dataset.redoWhere) } : {}) }),
      });
      // Said, with the way back (the row vanished into another list with no word: admin review A6, QA #43).
      // Finished: where to put it and how far its order is (QA #42).
      if (shown && shown.status) {
        const back = shown.status;
        const said = got && got.finished ? finishedText(shown, got.finished) : btn.dataset.redo ? t('house.redoSaid', { name: tr(shown.productName) }) : t('admin.movedTo', { n: shown.orderNumber || '', status: t('admin.status.' + to) });
        toast(said, got && got.finished && got.finished.shelvesFull ? 'error' : undefined, {
          label: t('admin.undoMove'),
          run: async () => {
            try {
              await adminApi('/api/admin/items/' + encodeURIComponent(itemId), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: back, from: to }) });
              await refresh();
            } catch (err) { toast(err.message, 'error'); }
          },
        });
      }
      await refresh();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
      if (err.status === 409) refresh().catch(() => {});
    }
  });

  AdminProducts.init({ api: adminApi, role: () => role, can, legacyOwner: () => Boolean(access && access.owner && !access.system) });
  AdminPreview.init({ api: adminApi });
  AdminBackup.init({ api: adminApi });
  // The finance panel: suppliers and printing houses, the cash book (its own file; the dialogs and toasts are these).
  if (window.AdminFinance) AdminFinance.init({ api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(g) });
  // Accounts (stage 3 of the redesign, #67): its own file, the same dialogs, toasts and number boxes.
  if (window.AdminAccounts) {
    AdminAccounts.init({
      api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(g), sentForApproval,
      checkNum, numValue, numProblem, sendOnce,
      // A request taken back: one less of "My requests" on the badge.
      withdrew: () => { if (access && !access.owner && access.myPending > 0) { access.myPending -= 1; renderApprovalsBadge(); } },
    });
  }
  // Customers' problem reports (Get help): its own file, the same dialogs and toasts.
  if (window.AdminHouseJobs) AdminHouseJobs.init({ api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(typeof g === 'string' ? { tab: g } : g), refresh: () => refresh(), remakeParts: remakeCheckParts }); // (#337 Part B)
  if (window.AdminStats) AdminStats.init({ api: adminApi, toast, can, go: (g) => goTo(g) });
  // acct: «الدفاتر», the second row of tabs inside «الحسابات» (Management's plan, 1 Dec 2026, #142).
  if (window.AdminBooks) AdminBooks.init({ api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(g), sentForApproval }); // acct:
  // wh: «المخزن», a menu item of its own (Management's plan and pictures, #202).
  if (window.AdminWarehouse) AdminWarehouse.init({ api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(typeof g === 'string' ? { tab: g } : g), sentForApproval }); // wh:
  // «التسويق» (#139, stage 1).
  if (window.AdminMarketing) AdminMarketing.init({ api: adminApi, toast, can, go: (g) => goTo(g) });
  if (window.AdminProblems) AdminProblems.init({ api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(typeof g === 'string' ? { tab: g } : g), paysField, role: () => role, money }); // (#337: who sees the charge, and its amount)
  if (window.AdminGifts) AdminGifts.init({ api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(typeof g === 'string' ? { tab: g } : g) });
  // «بلّغ الفريق التقني» (#386): the report button, «بلاغاتي», «بلاغات الفريق». The screen a report comes from is the open
  // tab's own name in both languages; the open order's number as the dashboard shows it, never the customer (rule 6).
  if (window.AdminReports) {
    const both = (key) => { const v = (window.POD_STRINGS || {})[key]; return Array.isArray(v) ? { en: v[0], ar: v[1] } : { en: key, ar: key }; };
    AdminReports.init({
      api: adminApi, access: () => access, go: (tb) => openTab(tb), zoom: (urls, i, title) => openZoom(urls, i, title),
      screen: () => { const b = document.querySelector(`#na-nav [data-tab="${tab}"] [data-i18n]`); return { key: tab, name: both(b ? b.dataset.i18n : 'sh.today') }; },
      ref: () => { const p = $('na-panel'); if (!p) return ''; const so = p.querySelector('[data-show-order]'); if (so && so.dataset.number) return so.dataset.number; return panel.kind === 'order' && $('na-panel-h') ? $('na-panel-h').textContent.trim() : ''; },
      put: async (url, blob) => {
        let r;
        try { r = await fetch(url, { method: 'PUT', headers: { ...authHeader(), 'Content-Type': blob.type || 'application/octet-stream', 'x-lang': POD.lang }, body: blob }); } catch (e) { const err = new Error(t('msg.network')); err.network = true; throw err; }
        const body = await r.json().catch(() => null);
        if (!r.ok) { const err = new Error((body && body.error) || t('msg.requestFailed', { status: r.status })); err.status = r.status; err.code = body && body.code; if (r.status === 401) signOut(err.message); throw err; }
        return body;
      },
      blob: async (url) => { const r = await fetch(url, { headers: authHeader() }); if (!r.ok) throw new Error(String(r.status)); return URL.createObjectURL(await r.blob()); },
    });
  }
  // ("Find it in Ready designs" only for those who see that tab.)
  AdminRights.init({ api: adminApi, library: () => can('library.view'), goToDesign: (id, o) => (can('library.view') ? AdminLibrary.goToDesign(id, o) : undefined) });
  AdminStaff.init({ api: adminApi, access: () => access });
  AdminApprovals.init({
    api: adminApi,
    access: () => access,
    // The badge follows what the list says is waiting.
    counted: (n) => {
      if (!access) return;
      if (access.owner) access.pendingApprovals = n;
      else access.myPending = n;
      renderApprovalsBadge();
    },
  });
  AdminActivity.init({ api: adminApi, access: () => access });
  // A change sent for an owner's approval: one more of "My requests" on the tab's badge.
  AdminRoles.onPending(() => {
    if (!access || access.owner) return;
    access.myPending += 1;
    renderApprovalsBadge();
  });
  // Ready designs (stage 4 of the redesign, #67): its own file, the same dialogs and toasts.
  AdminLibrary.init({
    api: adminApi, ask: askForm, toast, can, access: () => access, go: (g) => goTo(g), sentForApproval, sendOnce,
    tab: () => tab, showTab, refresh: () => refresh(),
  });
  AdminUploads.init({
    api: adminApi,
    ask: askForm,
    token: () => token,
    signOut,
    renderer: AdminLibrary.renderer,
    categories: AdminLibrary.categories,
    // New designs published: the list below shows them.
    published: AdminLibrary.published,
  });
  // /admin#rights: the owner's WhatsApp / email alert for a rights request opens Rights requests (a product
  // manager is sent to their own tabs as usual once the page knows who is signed in).
  const tabFromHash = () => (location.hash === '#rights' ? 'rights' : '');
  const savedTab = (() => { try { return sessionStorage.getItem('pod-admin-tab') || ''; } catch (e) { return ''; } })();
  if (tabFromHash()) showTab(tabFromHash());
  else if (savedTab && savedTab !== tab && document.querySelector(`[data-tab="${savedTab}"]`)) showTab(savedTab);
  else showTab(tab);
  window.addEventListener('hashchange', () => {
    const want = tabFromHash();
    if (want && want !== tab && AdminRoles.tabAllowed(access, want)) document.querySelector(`[data-tab="${want}"]`).click();
  });

  // ---------- My account: who is signed in, change my password ----------
  document.addEventListener('click', (e) => {
    if ($('me-menu').open && !e.target.closest('#me-menu')) $('me-menu').open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('me-menu').open) {
      $('me-menu').open = false;
      const s = $('me-menu').querySelector('summary');
      if (s) s.focus();
    }
  });
  $('me-pw').addEventListener('click', () => {
    $('me-menu').open = false;
    passwordDialog();
  });
  /** Change my own password (personal logins; not the shared emergency owner password). */
  function passwordDialog() {
    const d = document.createElement('dialog');
    d.className = 'pm-dlg me-dlg';
    d.innerHTML = `<form class="pm-dlg-form" novalidate>
        <h3>${esc(t('me.changePw'))}</h3>
        <p class="muted small">${esc(t('me.pwHelp'))}</p>
        <input type="text" name="username" autocomplete="username" value="${esc((access && access.name) || '')}" hidden>
        <div class="field"><label for="me-cur">${esc(t('me.current'))}</label><input type="password" id="me-cur" name="current" autocomplete="current-password" dir="ltr" maxlength="200" required></div>
        <div class="field"><label for="me-new">${esc(t('me.new'))}</label><input type="password" id="me-new" name="password" autocomplete="new-password" dir="ltr" minlength="10" maxlength="200" required></div>
        <div class="field"><label for="me-new2">${esc(t('me.again'))}</label><input type="password" id="me-new2" name="again" autocomplete="new-password" dir="ltr" maxlength="200" required></div>
        <p class="ro-err" role="alert" hidden></p>
        <div class="pm-dlg-btns"><button class="btn" type="button" data-me-cancel>${esc(t('me.cancel'))}</button><button class="btn btn-primary" type="submit">${esc(t('me.save'))}</button></div>
      </form>`;
    document.body.appendChild(d);
    const form = d.querySelector('form');
    const err = d.querySelector('.ro-err');
    const say = (m) => { err.textContent = m; err.hidden = !m; };
    form.addEventListener('input', () => say(''));
    d.querySelector('[data-me-cancel]').addEventListener('click', () => d.close());
    d.addEventListener('close', () => d.remove());
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const current = form.current.value;
      const password = form.password.value;
      if (!current) return void (say(t('me.needCurrent')), form.current.focus());
      if (password.length < 10) return void (say(t('me.pwShort')), form.password.focus());
      if (password !== form.again.value) return void (say(t('me.pwMismatch')), form.again.focus());
      say('');
      const ok = form.querySelector('[type=submit]');
      ok.disabled = true;
      try {
        const r = await adminApi('/api/admin/me/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current, password }) });
        // A new password signs out every other browser: this one carries on with the new sign-in it got back.
        if (r && typeof r.token === 'string' && r.token) {
          token = r.token;
          tabStore.set(KEY, token); // c7
        }
        d.close();
        toast(t('me.pwDone'));
      } catch (ex) {
        if (ex.status !== 401) say(ex.message);
      } finally {
        ok.disabled = false;
      }
    });
    d.showModal();
    form.current.focus();
  }

  // ---------- Setting a password from the one-time link (/admin?setup=TOKEN) ----------
  const setupToken = (() => { try { return new URLSearchParams(location.search).get('setup') || ''; } catch (e) { return ''; } })();
  function showSetup() {
    $('login').hidden = true;
    showDash(false);
    $('setup').hidden = false;
    $('setup-pw').focus();
  }
  $('setup').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = $('setup-pw').value;
    const say = (m) => { $('setup-err').textContent = m; $('setup-err').hidden = !m; };
    if (pw.length < 10) return void (say(t('me.pwShort')), $('setup-pw').focus());
    if (pw !== $('setup-pw2').value) return void (say(t('me.pwMismatch')), $('setup-pw2').focus());
    say('');
    const btn = $('setup').querySelector('[type=submit]');
    btn.disabled = true;
    try {
      const r = await POD.api('/api/admin/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: setupToken, password: pw }) });
      const username = (r && r.username) || '';
      $('setup-pw').value = '';
      $('setup-pw2').value = '';
      $('setup').hidden = true;
      $('setup-done').hidden = false;
      // (The username in its own direction inside the Arabic sentence.)
      $('setup-done-text').textContent = t('setup.done', { username: `\u2068${username}\u2069` });
      $('setup-go').dataset.username = username;
      // The link is used up: a reload shows the sign-in, not the form again.
      try { history.replaceState(null, '', location.pathname); } catch (err) { /* the address keeps it */ }
    } catch (ex) {
      // An expired or used link (or one that never was): ask for a new one. A password the server refuses: its words.
      // (Too many tries: the server's own "wait" message, not "the link expired".)
      say(ex.status >= 400 && ex.status < 500 && ex.status !== 429 && !/password/i.test(ex.code || '') ? t('setup.bad') : ex.message);
    } finally {
      btn.disabled = false;
    }
  });
  // "Go to sign in": the sign-in form here, with the username filled in.
  $('setup-go').addEventListener('click', (e) => {
    e.preventDefault();
    $('setup-done').hidden = true;
    $('username').value = $('setup-go').dataset.username || '';
    $('login').hidden = false;
    $('password').focus();
  });

  if (setupToken) {
    showSetup();
  } else {
    // Who is signed in first (a product manager's page must never call the owner's routes), then the tab.
    refresh().catch(() => {});
  }
  setInterval(() => !document.hidden && token && $('setup').hidden && $('setup-done').hidden && refresh({ auto: true }).catch(() => {}), 15000);
})();
