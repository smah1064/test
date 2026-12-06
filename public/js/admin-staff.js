/*
 * Admin → Team and roles (Management only), in the approved redesign (#67 stage 5: docs/uiux/admin-redesign-2026-11-29,
 * money/README.md, section 4). The team comes first: a row per person with name, role tags, state, sign-in name and
 * last sign-in; on the row only «وقّفه» / «شغّله» and «تعديل». «تعديل» opens the name and roles, with «لينك تفعيل
 * جديد» and «شيله من الفريق» inside. «+ ضيف حد للفريق» opens the add form. Under the list a card per role says what
 * it sees, does and never does, drawn from the role list (AdminRoles.roleCard: the server's permissions per role when
 * its answer carries them, else the page's copy of src/roles.js); the same short line stands under each tick box.
 * Who confirms customers' transfers is the roles' matter (the role that holds `payments`): the edit panel says so.
 * Turning off, removing and a new set-up link ask in the page (AdminCoupons.ask): no browser confirm().
 * Nobody types a password for someone else: the person sets their own from a one-time link (48 hours), which
 * Management sends by WhatsApp or copies. Nobody takes away their own Management role or turns themselves off.
 * Server: GET/POST /api/admin/staff, PATCH/DELETE /api/admin/staff/:id, POST /api/admin/staff/:id/setup-link.
 * admin.js calls AdminStaff.init({ api, access }) once, show({ auto }) when the tab opens or refreshes, onLang().
 * wh: under the role cards, the «المخزن» role's ticks (picture wh-8, Management's decisions 14 and 15 of 2 Dec 2026,
 * #202): each tick Management gives or takes from the storekeeper, saved at once for everyone with the role (GET/PUT
 * /api/admin/warehouse/ticks); the Operations people who may issue when the storekeeper is away (PUT
 * /api/admin/warehouse/cover/:id; a protected Management account shows no switch); who has the role. Words:
 * js/i18n-admin-warehouse-items.js; styles: css/admin-warehouse.css and css/admin-warehouse-items.css (.whm).
 * wh: with two places of ours or more (phase 2, picture pl-7, W-90 points 4–5): «مين عنده الدور ده، وفين», each
 * storekeeper's places ticked (PUT /api/admin/warehouse/places-of/:id, saved at once; a storekeeper keeps one at least),
 * what he then sees in «المخزن»; the cover's own places; who sees every place. With one place: as before.
 */
window.AdminStaff = (() => {
  'use strict';

  const { esc, t } = POD;
  const $ = (id) => document.getElementById(id);
  const box = () => $('tab-staff');
  const JSON_HEADERS = { 'Content-Type': 'application/json' };
  const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;
  const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  /** The roles as the cards and tick boxes show them (the design's order), then any other the page knows. */
  const SHOWN = ['owner', 'operations', 'finance', 'catalogue'];
  const roleOrder = () => [...SHOWN.filter((r) => AdminRoles.ROLES.includes(r)), ...AdminRoles.ROLES.filter((r) => !SHOWN.includes(r))];

  let cfg = null;
  let bound = false;
  const S = {
    staff: null, // GET /api/admin/staff
    roles: null, // { role: its permissions } from the same answer (null: the page's own copy)
    error: '',
    denied: false, // drawn for someone who is not Management
    adding: false, // the add form is open
    editing: null, // the person whose edit panel is open
    link: null, // { id, name, username, url }: the set-up link just made
    busy: new Set(),
    msg: {}, // person id -> what went wrong (shown under their row)
    sig: '',
    // wh: the storekeeper's ticks (GET /api/admin/warehouse/ticks), the ticks as changed and not saved yet (null: as
    // saved), a request on its way, and what went wrong (the ticks' card, the cover's card).
    wh: null,
    whErr: '',
    whDraft: null,
    whBusy: false,
    whMsg: '',
    whCoverMsg: '',
    // wh: phase 2 (several places of ours, picture pl-7): whose places card is open (undefined: the first storekeeper's;
    // '': none), and what went wrong per person (person id -> the server's words).
    whOpen: undefined,
    whPlMsg: {},
  };

  const me = () => (cfg && cfg.access()) || {};
  const allowed = () => AdminRoles.can(me(), 'staff');
  /** The person signed in (their own row): by id when the session has it, else by username. */
  const isMe = (u) => {
    const a = me();
    return Boolean(a.id ? u.id === a.id : a.name && u.username === a.name);
  };
  const person = (id) => (S.staff || []).find((x) => x.id === id) || null;
  /** One of the protected Management accounts (src/owners.js): listed here with no buttons. */
  const isLocked = (u) => Boolean(u && u.locked);
  /** A person's roles (an old product manager's account: the catalogue). */
  const rolesOf = (u) => (Array.isArray(u.roles) ? u.roles.filter((r) => AdminRoles.ROLES.includes(r)) : u.role === 'products' ? ['catalogue'] : []);
  const permsBy = () => S.roles || AdminRoles.ROLE_PERMS;
  const absLink = (link) => {
    try {
      return new URL(link, location.origin).href;
    } catch (e) {
      return String(link || '');
    }
  };
  const comma = () => (POD.lang === 'ar' ? '، ' : ', ');
  /** A typed name inside the page's words: it keeps its own direction (first-strong isolate). */
  const iso = (s) => `\u2068${s}\u2069`;
  const initial = (name) => ([...String(name || '').trim()][0] || '?').toLocaleUpperCase();
  /** «٢٩ نوفمبر، ٨:٠٣ ص» / "29 November, 08:03": Cairo time, the page's digits; the year only when it is not this one. */
  function when(iso8601) {
    const d = new Date(iso8601);
    if (!iso8601 || Number.isNaN(d.getTime())) return '';
    const loc = POD.lang === 'ar' ? 'ar-EG' : 'en-GB';
    try {
      const thisYear = AdminRoles.cairoDay(d).slice(0, 4) === AdminRoles.cairoDay().slice(0, 4);
      const day = d.toLocaleDateString(loc, { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', ...(thisYear ? {} : { year: 'numeric' }) });
      return `${day}${comma()}${d.toLocaleTimeString(loc, { timeZone: 'Africa/Cairo', hourCycle: 'h12', hour: 'numeric', minute: '2-digit' })}`;
    } catch (e) {
      return AdminRoles.cairoTime(iso8601);
    }
  }
  const ask = (o) => (window.AdminCoupons && AdminCoupons.ask ? AdminCoupons.ask({ cancel: t('staff.cancel'), ...o }) : Promise.resolve(null));

  // ---------- What each role sees and does ----------
  /** Screens in the side menu's order (the page's own order when the menu is not drawn). */
  function inMenuOrder(tabs) {
    const menu = [...document.querySelectorAll('#na-nav [data-tab]')].map((b) => b.dataset.tab);
    const at = (tab) => (menu.indexOf(tab) < 0 ? menu.length : menu.indexOf(tab));
    return tabs.slice().sort((a, b) => at(a) - at(b));
  }
  function cardHtml(role) {
    const c = AdminRoles.roleCard(role, permsBy()[role]);
    const sees = c.everyScreen ? t('staff.everyScreen')
      : inMenuOrder(c.screens).map((tab) => (tab === 'orders' && c.amounts ? t('staff.ordersAmounts') : t('sh.' + tab))).join(comma());
    const lines = (part, keys) => keys.map((k) => t(`role.${role}.${part}.${k}`)).join(' ');
    return `
      <div class="na-card st-rolecard" data-st-role="${esc(role)}">
        <h3>${esc(t('role.' + role))}</h3>
        <dl>
          <dt>${esc(t('staff.sees'))}</dt><dd data-st-part="sees">${esc(sees)}</dd>
          ${c.does.length ? `<dt>${esc(t('staff.does'))}</dt><dd data-st-part="does">${esc(lines('does', c.does))}</dd>` : ''}
          ${c.never.length ? `<dt class="no">${esc(t('staff.never'))}</dt><dd data-st-part="never">${esc(lines('never', c.never))}</dd>` : ''}
        </dl>
      </div>`;
  }
  const cardsHtml = () => `
      <section class="st-roles" aria-labelledby="st-roles-h">
        <h2 class="na-h2" id="st-roles-h">${esc(t('staff.rolesTitle'))}</h2>
        <div class="st-rolegrid">${roleOrder().map(cardHtml).join('')}</div>
        ${whTicksHtml()}
        <p class="st-hint st-roles-foot">${esc(t('staff.logged'))}</p>
      </section>`;

  // ---------- wh: the «المخزن» role's ticks, the cover, who has the role (picture wh-8) ----------
  /** The ticks' route is Management's alone (src/roles.js 'owner-only'). */
  const whMine = () => Boolean(me().owner);
  /** A tick's name as the picture says it, else the server's. */
  function whTickName(x) {
    const k = `wh.tick.${String(x.id).replace(/^wh\./, '')}`;
    const w = t(k);
    return w && w !== k ? w : (x.name && (x.name[POD.lang] || x.name.en)) || x.id;
  }
  const whSaved = () => (S.wh ? S.wh.ticks.filter((x) => x.on).map((x) => x.id) : []);
  const whOn = () => S.whDraft || whSaved();
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  /** «١ ديسمبر»: the day someone joined, Cairo's, in the page's digits. */
  const whDay = (at) => {
    const d = new Date(at);
    if (!at || Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(POD.lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long' });
  };
  function whSwitch(attrs, on, label, disabled) {
    return `<button type="button" class="wh-sw" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(label)}" ${attrs}${disabled ? ' disabled aria-busy="true"' : ''}><span class="sw2${on ? ' on' : ''}" aria-hidden="true"></span></button>`;
  }

  // ---------- wh: phase 2, several places of ours (picture pl-7; W-83, W-90 points 4–5) ----------
  /** Our open places (GET /api/admin/warehouse/ticks `places`); none from an older server. */
  const whPlaces = () => (S.wh && Array.isArray(S.wh.places) ? S.wh.places : []);
  /** Two places or more: the places' ticks are drawn. With one place the screen stays as it was. */
  const whSeveral = () => whPlaces().length > 1;
  const whPlaceName = (p) => (p ? POD.tr(p.name) || p.id : '');
  const whProduction = () => whPlaces().find((p) => p.id === S.wh.production) || whPlaces().find((p) => p.production) || whPlaces()[0];
  const whIsKeeper = (id) => (S.wh.storekeepers || []).some((k) => k.id === id);
  /** Sees every place (Management, Finance): no places to tick. */
  const whSeesAll = (u) => rolesOf(u).some((r) => r === 'owner' || r === 'finance');
  /**
   * The places ticked for someone: { ids, byDefault }. A storekeeper with none ticked works in the production place until
   * one is (shown ticked, `byDefault`); the cover with none covers there (shown as none, with a line saying so).
   */
  function whTicked(x) {
    const live = whPlaces().map((p) => p.id);
    const ids = (x.places || []).filter((id) => live.includes(id));
    if (ids.length || !whIsKeeper(x.id) || !whProduction()) return { ids, byDefault: false };
    return { ids: [whProduction().id], byDefault: true };
  }
  /** Whose card is open: the one picked, else the first storekeeper with places to tick. */
  function whOpenId() {
    if (S.whOpen !== undefined) return S.whOpen;
    const k = (S.wh.storekeepers || []).find((x) => { const u = person(x.id) || {}; return !isLocked(u) && !whSeesAll(u); });
    return k ? k.id : '';
  }
  /** A place as a tick chip (the closed card and the cover): ✔ when ticked. */
  function whChip(id, p, on) {
    return `<button type="button" class="pl-tk-chip${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-st-wh-pl="${esc(p.id)}" data-st-wh-pl-who="${esc(id)}"${S.whBusy ? ' disabled aria-busy="true"' : ''}><i aria-hidden="true">${on ? '✔' : ''}</i><bdi>${esc(whPlaceName(p))}</bdi>${p.production ? ` <span class="pl-star" title="${esc(t('wh.ticks.plProduction'))}">⭐</span>` : ''}</button>`;
  }
  const whChips = (id, ids) => `<div class="pl-tk-chips" role="group" aria-label="${esc(t('wh.ticks.plPlaces'))}"><span class="pl-tk-lbl" aria-hidden="true">📍 ${esc(t('wh.ticks.plPlaces'))}</span>${whPlaces().map((p) => whChip(id, p, ids.includes(p.id))).join('')}</div>`;
  const whEvery = () => `<span class="tg">🌐 ${esc(t('wh.ticks.plEvery'))}</span>`;
  const whPlMsgHtml = (id) => (S.whPlMsg[id] ? `<p class="na-note bad wh-tk-msg pl-tk-msg" role="alert">${esc(S.whPlMsg[id])}</p>` : '');
  /** What a storekeeper then sees in «المخزن»: «مكانك: …» with one place, the place switcher with more (as js/admin-warehouse.js draws it). */
  function whSeesHtml(name, ids) {
    const mine = whPlaces().filter((p) => ids.includes(p.id));
    if (!mine.length) return '';
    const one = mine.length === 1;
    const bar = one
      ? `<p class="pl-one">📍 ${esc(t('wh.pl.yours'))}: <b><bdi>${esc(whPlaceName(mine[0]))}</bdi></b></p>`
      : `<div class="pl-bar"><span class="pl-lbl">📍 ${esc(t('wh.pl.label'))}</span><div class="pl-chips">${mine.map((p, i) => `<span class="pl-chip${i ? '' : ' on'}"><bdi>${esc(whPlaceName(p))}</bdi>${p.production ? ' <span class="pl-star" aria-hidden="true">⭐</span>' : ''}</span>`).join('')}</div></div>`;
    return `<div class="pl-tk-see" data-st-wh-sees>
        <p class="pl-tk-h">👁️ ${esc(t('wh.ticks.plSee', { name: iso(name) }))}</p>
        <div class="pl-tk-case"><span class="tg${one ? ' green' : ''}">${esc(t(one ? 'wh.ticks.plNowOne' : 'wh.ticks.plNowMany'))}</span>${bar}<small>${esc(one ? t('wh.ticks.plSeeOne', { place: iso(whPlaceName(mine[0])) }) : t('wh.ticks.plSeeMany'))}</small></div>
      </div>`;
  }
  /** One storekeeper in «مين عنده الدور ده، وفين»: open (the places' boxes, what he sees), else his places as chips. */
  function whKeeperHtml(k) {
    const u = person(k.id) || {};
    const since = whDay(u.createdAt);
    const sub = since ? t('wh.ticks.since', { role: t('role.warehouse'), day: since }) : t('role.warehouse');
    const face = `<span class="na-avatar" aria-hidden="true">${esc(initial(k.name))}</span><span class="pl-tk-name"><b><bdi>${esc(k.name)}</bdi></b><small>${esc(sub)}</small></span>`;
    // (A protected Management account is never changed from the dashboard, and Management and Finance see every place.)
    if (isLocked(u) || whSeesAll(u)) {
      return `<div class="pl-tk-person" data-st-wh-keeper="${esc(k.id)}"><div class="pl-tk-who">${face}</div><span class="pl-tk-all">${isLocked(u) ? `<small class="wh-prot">${esc(t('wh.ticks.protected'))}</small>` : ''}${whEvery()}</span></div>`;
    }
    const { ids, byDefault } = whTicked(k);
    const open = whOpenId() === k.id;
    const who = `<button type="button" class="pl-tk-who" data-st-wh-open="${esc(k.id)}" aria-expanded="${open}">${face}<span class="pl-tk-arrow" aria-hidden="true">▾</span></button>`;
    const dflt = byDefault ? `<p class="pl-tk-dflt">${esc(t('wh.ticks.plDefault', { place: iso(whPlaceName(whProduction())) }))}</p>` : '';
    if (!open) return `<div class="pl-tk-person" data-st-wh-keeper="${esc(k.id)}">${who}${whChips(k.id, ids)}${dflt}${whPlMsgHtml(k.id)}</div>`;
    const boxes = whPlaces().map((p) => {
      const small = [p.address ? `<bdi>${esc(p.address)}</bdi>` : '', p.production ? esc(t('wh.ticks.plProduction')) : ''].filter(Boolean).join(esc(POD.sep ? POD.sep() : ' · '));
      return `<label class="st-check"><input type="checkbox" data-st-wh-pl="${esc(p.id)}" data-st-wh-pl-who="${esc(k.id)}"${ids.includes(p.id) ? ' checked' : ''}${S.whBusy ? ' disabled' : ''}><span><b><bdi>${esc(whPlaceName(p))}</bdi>${p.production ? ` <span class="pl-star" title="${esc(t('wh.ticks.plProduction'))}">⭐</span>` : ''}</b>${small ? `<small>${small}</small>` : ''}</span></label>`;
    }).join('');
    return `<div class="pl-tk-person open" data-st-wh-keeper="${esc(k.id)}">
        ${who}
        <fieldset class="st-roles-pick pl-tk-pick"><legend>📍 ${esc(t('wh.ticks.plPlaces'))}<small>${esc(t('wh.ticks.plPlacesSub'))}</small></legend>${boxes}</fieldset>
        ${dflt}${whPlMsgHtml(k.id)}
        ${whSeesHtml(k.name, ids)}
        <p class="pl-tk-must">⚠️ ${esc(t('wh.ticks.plMust'))}</p>
      </div>`;
  }
  /** «مين عنده الدور ده، وفين» (replaces «مين عنده الدور ده» with two places or more). */
  function whWhereHtml() {
    const keepers = (S.wh.storekeepers || []).map(whKeeperHtml).join('');
    return `<div class="wcard pl-tk-card" data-st-wh-where>
        <div class="whead"><h2>${esc(t('wh.ticks.plWho'))}<small>${esc(t('wh.ticks.plWhoSub'))}</small></h2><span class="mg">${esc(t('wh.ticks.mgOnly'))}</span></div>
        ${keepers || `<p class="muted small">${esc(t('wh.ticks.whoNone'))}</p>`}
      </div>`;
  }
  /** The cover's own places, under his switch (only while it is on): none ticked = the production place. */
  function whCoverPlacesHtml(c) {
    if (!c.issue) return '';
    const { ids } = whTicked(c);
    const none = ids.length ? '' : `<small class="pl-tk-dflt">${esc(t('wh.ticks.plCoverNone', { place: iso(whPlaceName(whProduction())) }))}</small>`;
    return `${whChips(c.id, ids)}${none}${whPlMsgHtml(c.id)}`;
  }
  /** Under the cover: each one covers only in his places, and where no one covers. */
  function whCoverNoteHtml() {
    const on = (S.wh.cover || []).filter((c) => c.issue && !isLocked(person(c.id) || {}));
    if (!on.length) return '';
    const prod = whProduction();
    const covered = new Set(on.flatMap((c) => { const { ids } = whTicked(c); return ids.length ? ids : prod ? [prod.id] : []; }));
    const bare = whPlaces().filter((p) => !covered.has(p.id)).map((p) => iso(whPlaceName(p)));
    return `<p class="muted small pl-tk-note">${esc(t('wh.ticks.plCoverNote'))}${bare.length ? ` ${esc(t('wh.ticks.plNoCover', { places: bare.join(comma()) }))}` : ''}</p>`;
  }
  /** «بيشوفوا كل الأماكن»: Finance (by name) and Management. */
  function whAllHtml() {
    const fin = (S.staff || []).filter((u) => u.active !== false && rolesOf(u).includes('finance') && !rolesOf(u).includes('owner'));
    const row = (ico, title, sub, auto) => `<div class="wrow"><span class="ico" aria-hidden="true">${ico}</span><div><b${auto ? ' dir="auto"' : ''}>${esc(title)}</b><small>${esc(sub)}</small></div><div class="q">${whEvery()}</div></div>`;
    const rows = fin.length ? fin.map((u) => row('👤', u.name || u.username, t('wh.ticks.plFinOf', { role: t('role.finance') }), true)).join('') : row('👤', t('role.finance'), t('wh.ticks.plFin'));
    return `<div class="wcard" data-st-wh-all>
        <h2>${esc(t('wh.ticks.plAll'))}<small>${esc(t('wh.ticks.plAllSub'))}</small></h2>
        <div class="wrows">${rows}${row('🛡️', t('role.owner'), t('wh.ticks.plMgmt'))}</div>
      </div>`;
  }
  /** The role's rule with two places or more: the ticks stay the role's, each uses them in his own places. */
  function whRuleHtml() {
    const [a, b] = t('wh.ticks.plRule', { only: '\u0000' }).split('\u0000');
    return `<div class="rule pl-tk-rule"><span aria-hidden="true">📍</span><span>${esc(a)}<b>${esc(t('wh.ticks.plRuleOnly'))}</b>${esc(b || '')}</span></div>`;
  }

  function whTicksHtml() {
    if (!whMine()) return '';
    if (!S.wh) return `<div class="whm st-wh" id="st-wh">${S.whErr ? `<p class="na-note bad" role="alert">${esc(S.whErr)}</p>` : `<p class="st-hint">${esc(t('wh.ticks.loading'))}</p>`}</div>`;
    const on = whOn();
    const saved = whSaved();
    // wh: two places of ours or more (phase 2, picture pl-7); with one, everything below is as before.
    const several = whSeveral();
    const ticks = S.wh.ticks.map((x) => {
      const name = whTickName(x);
      const isOn = on.includes(x.id);
      const changed = isOn !== saved.includes(x.id);
      return `<div class="tick${changed ? ' changed' : ''}" data-st-wh-row="${esc(x.id)}"><div><b>${esc(name)}</b><small>${esc(t('wh.ticks.start', { mark: x.start ? '✔' : '✘' }))}${changed ? ` · <span class="tg amber">${esc(t('wh.ticks.changed'))}</span>` : ''}</small></div>${whSwitch(`data-st-wh-tick="${esc(x.id)}"`, isOn, name, S.whBusy)}</div>`;
    }).join('');
    // (A workshop's gap is always Management's decision: shown ticked, and nothing to change. W-46.)
    const gap = `<div class="tick"><div><b>${esc(t('wh.ticks.gap'))}</b><small>${esc(t('wh.ticks.gapSub'))}</small></div><span class="wh-sw" role="switch" aria-checked="true" aria-disabled="true" aria-label="${esc(t('wh.ticks.gap'))}"><span class="sw2 on lock" aria-hidden="true"></span></span></div>`;
    const cover = (S.wh.cover || []).map((c) => {
      const u = person(c.id) || {};
      const sub = rolesOf(u).map((r) => t('role.' + r)).join(POD.sep ? POD.sep() : ' · ');
      // (A protected Management account is never changed from the dashboard: no switch. Management's rule, 30 Nov.)
      const locked = isLocked(u);
      // wh: with two places or more, the cover's own places under his switch (W-90 point 5).
      const pl = several && !locked ? whCoverPlacesHtml(c) : '';
      return `<div class="tick${pl ? ' pl-tk-cov' : ''}" data-st-wh-person="${esc(c.id)}"><div><b dir="auto">${esc(c.name)}</b><small>${esc(sub)}${locked ? `${sub ? ' · ' : ''}<span class="wh-prot">${esc(t('wh.ticks.protected'))}</span>` : ''}</small></div>${locked ? '' : whSwitch(`data-st-wh-cover="${esc(c.id)}"`, c.issue, c.name, S.whBusy)}${pl}</div>`;
    }).join('');
    const keepers = (S.wh.storekeepers || []).map((k) => {
      const u = person(k.id) || {};
      const since = whDay(u.createdAt);
      return `<div class="wrow" data-st-wh-keeper="${esc(k.id)}"><span class="ico" aria-hidden="true">👤</span><div><b dir="auto">${esc(k.name)}</b><small>${esc(since ? t('wh.ticks.since', { role: t('role.warehouse'), day: since }) : t('role.warehouse'))}</small></div></div>`;
    }).join('');
    const dirty = !sameSet(on, saved);
    const role = `
            <div class="wcard" data-st-wh-ticks>
              <div class="whead"><h2>${esc(t('wh.ticks.title'))}<small>${esc(t('wh.ticks.sub'))}</small></h2><span class="mg">${esc(t('wh.ticks.mgOnly'))}</span></div>
              ${several ? whRuleHtml() : ''}
              <div class="wrows">${ticks}${gap}</div>
              ${S.whMsg ? `<p class="na-note bad wh-tk-msg" role="alert">${esc(S.whMsg)}</p>` : ''}
              <div class="wacts" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-st-wh-reset ${S.whBusy ? 'disabled' : ''}>${esc(t('wh.ticks.reset'))}</button><button type="button" class="btn btn-primary" data-st-wh-save ${S.whBusy || !dirty ? 'disabled' : ''}>${esc(t('wh.ticks.save'))}</button></div>
            </div>`;
    const coverCard = `
              <div class="wcard" data-st-wh-cover-card>
                <h2>${esc(t('wh.ticks.cover'))}<small>${esc(t('wh.ticks.coverSub'))}</small></h2>
                ${cover ? `<div class="wrows">${cover}</div>` : `<p class="muted small">${esc(t('wh.ticks.coverNone'))}</p>`}
                ${S.whCoverMsg ? `<p class="na-note bad wh-tk-msg" role="alert">${esc(S.whCoverMsg)}</p>` : ''}
                ${several ? whCoverNoteHtml() : ''}
              </div>`;
    const fin = `
              <div class="wcard dash">
                <h3>${esc(t('role.finance'))}</h3>
                <p class="muted small" style="margin:0">${esc(t('wh.ticks.fin'))}</p>
              </div>`;
    // wh: two places or more (picture pl-7): who works where above the role's ticks; who sees every place by the cover.
    if (several) {
      return `
        <div class="whm st-wh pl-tk" id="st-wh">
          <p class="lead">${esc(t('wh.ticks.lead'))} ${esc(t('wh.ticks.plLead'))}</p>
          <div class="g2">
            <div class="stack">${whWhereHtml()}${role}</div>
            <div class="stack">${coverCard}${whAllHtml()}${fin}</div>
          </div>
        </div>`;
    }
    return `
        <div class="whm st-wh" id="st-wh">
          <p class="lead">${esc(t('wh.ticks.lead'))}</p>
          <div class="g2">
            ${role}
            <div class="stack">
              ${coverCard}
              <div class="wcard" data-st-wh-who>
                <h2>${esc(t('wh.ticks.who'))}</h2>
                ${keepers ? `<div class="wrows">${keepers}</div>` : `<p class="muted small">${esc(t('wh.ticks.whoNone'))}</p>`}
              </div>
              ${fin}
            </div>
          </div>
        </div>`;
  }
  function whToggle(id) {
    if (!S.wh || S.whBusy) return;
    const on = whOn().filter((x) => x !== id);
    if (!whOn().includes(id)) on.push(id);
    const ordered = S.wh.ticks.map((x) => x.id).filter((x) => on.includes(x));
    S.whDraft = sameSet(ordered, whSaved()) ? null : ordered;
    S.whMsg = '';
    render();
    focusOn(`[data-st-wh-tick="${CSS.escape(id)}"]`);
  }
  function whReset() {
    if (!S.wh || S.whBusy) return;
    const start = S.wh.ticks.filter((x) => x.start).map((x) => x.id);
    S.whDraft = sameSet(start, whSaved()) ? null : start;
    S.whMsg = '';
    render();
    focusOn('[data-st-wh-reset]');
  }
  async function whSave() {
    if (!S.wh || S.whBusy) return;
    const on = whOn();
    S.whBusy = true;
    S.whMsg = '';
    render();
    try {
      S.wh = await cfg.api('/api/admin/warehouse/ticks', { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ on }) });
      S.whDraft = null;
      POD.toast(t('wh.ticks.saved'));
    } catch (e) {
      if (e.status !== 401) S.whMsg = e.message;
    }
    S.whBusy = false;
    render();
    focusOn('[data-st-wh-reset]');
  }
  async function whCover(id) {
    const c = S.wh && (S.wh.cover || []).find((x) => x.id === id);
    if (!c || S.whBusy) return;
    S.whBusy = true;
    S.whCoverMsg = '';
    render();
    try {
      S.wh = await cfg.api(`/api/admin/warehouse/cover/${encodeURIComponent(id)}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ issue: !c.issue }) });
      POD.toast(t(c.issue ? 'wh.ticks.coverOff' : 'wh.ticks.coverOn', { name: iso(c.name) }));
    } catch (e) {
      if (e.status !== 401) S.whCoverMsg = e.message;
    }
    S.whBusy = false;
    render();
    focusOn(`[data-st-wh-cover="${CSS.escape(id)}"]`);
  }
  // wh: phase 2 (picture pl-7). A storekeeper's card opened or closed (one open at a time).
  function whOpenCard(id) {
    if (!S.wh) return;
    S.whOpen = whOpenId() === id ? '' : id;
    render();
    focusOn(`[data-st-wh-open="${CSS.escape(id)}"]`);
  }
  // wh: one place ticked or unticked for someone, saved at once (PUT /api/admin/warehouse/places-of/:id). The server
  // refuses a storekeeper's last place, in the page's words: said under him, and his boxes stay as saved.
  async function whPlace(id, placeId) {
    if (!S.wh || S.whBusy || !id || !placeId) return;
    const x = (S.wh.storekeepers || []).find((y) => y.id === id) || (S.wh.cover || []).find((y) => y.id === id);
    if (!x || isLocked(person(id) || {})) return;
    const cur = whTicked(x).ids;
    const next = cur.includes(placeId) ? cur.filter((p) => p !== placeId) : [...cur, placeId];
    const places = whPlaces().map((p) => p.id).filter((p) => next.includes(p));
    S.whBusy = true;
    delete S.whPlMsg[id];
    render();
    try {
      const r = await cfg.api(`/api/admin/warehouse/places-of/${encodeURIComponent(id)}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify({ places }) });
      // (The «الأماكن» answer: each worker's places as saved now.)
      const w = r && Array.isArray(r.workers) ? r.workers.find((y) => y.id === id) : null;
      const got = w && Array.isArray(w.places) ? w.places : places;
      for (const y of [...(S.wh.storekeepers || []), ...(S.wh.cover || [])]) if (y.id === id) y.places = got.slice();
      POD.toast(t('wh.ticks.plSaved', { name: iso(x.name) }));
    } catch (e) {
      if (e.status !== 401) S.whPlMsg[id] = e.message;
    }
    S.whBusy = false;
    render();
    focusOn(`[data-st-wh-pl-who="${CSS.escape(id)}"][data-st-wh-pl="${CSS.escape(placeId)}"]`);
  }
  /** The line about customers' transfers for a set of roles: part of a role they hold, or the role to give them. */
  function payHint(picked) {
    const pay = AdminRoles.payRoles(permsBy());
    // (Named by the role made for it, not by Management, when there is one.)
    const named = (list) => t('role.' + (list.find((r) => r !== 'owner') || list[0]));
    const held = pay.filter((r) => picked.has(r));
    if (held.length) return t('staff.pay.yes', { role: named(held) });
    return pay.length ? t('staff.pay.no', { role: named(pay) }) : '';
  }

  // ---------- Drawing ----------
  function roleChecks(prefix, picked, lockOwner) {
    return roleOrder().map((r) => `
      <label class="st-check${lockOwner && r === 'owner' ? ' is-locked' : ''}">
        <input type="checkbox" name="${esc(prefix)}-role" value="${r}" ${picked.has(r) ? 'checked' : ''} ${lockOwner && r === 'owner' ? 'disabled' : ''}>
        <span><b>${esc(t('role.' + r))}</b><small>${esc(t('role.' + r + '.help'))}</small></span>
      </label>`).join('');
  }
  function linkHtml() {
    const l = S.link;
    if (!l) return '';
    const text = t('staff.waText', { first: POD.firstName ? POD.firstName(l.name) : l.name, username: l.username, url: l.url });
    const title = t('staff.linkTitle', { name: l.name });
    return `
      <div class="na-card st-link" id="st-link" role="status" tabindex="-1" data-st-link-for="${esc(l.id)}">
        <div class="st-card-head">
          <h2 class="na-h2">${esc(t('staff.linkTitle', { name: '\u0001' })).replace('\u0001', `<bdi>${esc(l.name)}</bdi>`)}</h2>
          <p class="st-hint">${esc(t('staff.linkHelp'))}</p>
        </div>
        <div class="st-link-row">
          <input type="text" readonly dir="ltr" id="st-link-url" value="${esc(l.url)}" aria-label="${esc(title)}">
          <a class="btn btn-whatsapp" id="st-wa" target="_blank" rel="noopener" href="${esc('https://wa.me/?text=' + encodeURIComponent(text))}">${esc(t('staff.sendWa'))}</a>
          <button class="btn" type="button" data-st-copy>${esc(t('staff.copy'))}</button>
          <button class="btn" type="button" data-st-link-done>${esc(t('staff.done'))}</button>
        </div>
      </div>`;
  }
  function addHtml(keep) {
    return `
      <form class="na-card st-add" id="st-add" novalidate>
        <div class="st-card-head">
          <h2 class="na-h2">${esc(t('staff.addTitle'))}</h2>
          <p class="st-hint">${esc(t('staff.addHelp'))}</p>
        </div>
        <div class="st-grid">
          <div class="field"><label for="st-name">${esc(t('staff.name'))}</label><input type="text" id="st-name" maxlength="60" dir="auto" autocomplete="off" required value="${esc(keep.name)}"></div>
          <div class="field"><label for="st-user">${esc(t('staff.username'))}</label><input type="text" id="st-user" maxlength="30" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" required placeholder="mostafa" aria-describedby="st-user-help" value="${esc(keep.username)}"><span class="st-hint" id="st-user-help">${esc(t('staff.usernameHelp'))}</span></div>
        </div>
        <fieldset class="st-roles-pick"><legend>${esc(t('staff.roles'))}</legend>${roleChecks('st-new', keep.roles, false)}</fieldset>
        <p class="na-note bad" id="st-add-err" role="alert" hidden></p>
        <div class="st-form-end"><button class="btn" type="button" data-st-add-cancel>${esc(t('staff.cancel'))}</button><button class="btn btn-primary" type="submit">${esc(t('staff.add'))}</button></div>
      </form>`;
  }
  /** The edit panel: the name and roles as saved, or as typed so far (`draft`) when the screen is drawn again. */
  function editHtml(u, mine, draft) {
    const roles = draft ? draft.roles : new Set(rolesOf(u));
    const lock = mine && rolesOf(u).includes('owner');
    const id = esc(u.id);
    const busy = S.busy.has(u.id) ? 'disabled' : '';
    return `
      <form class="st-edit" data-st-edit="${id}" novalidate>
        <div class="field"><label for="st-e-name-${id}">${esc(t('staff.name'))}</label><input type="text" id="st-e-name-${id}" name="name" maxlength="60" dir="auto" autocomplete="off" value="${esc(draft ? draft.name : u.name)}" required></div>
        <fieldset class="st-roles-pick"><legend>${esc(t('staff.roles'))}</legend>${roleChecks('st-e-' + u.id, roles, lock)}</fieldset>
        ${mine ? `<p class="st-hint">${esc(t('staff.selfOwner'))}</p>` : `<p class="st-hint" data-st-pay>${esc(payHint(roles))}</p>`}
        <div class="st-foot">
          ${mine ? '<span></span>' : `<div class="st-more"><button class="btn btn-sm" type="button" data-st-act="link" ${busy}>${esc(t('staff.newLink'))}</button><button class="btn btn-sm na-danger" type="button" data-st-act="remove" ${busy}>${esc(t('staff.remove'))}</button></div>`}
          <div class="st-form-end"><button class="btn" type="button" data-st-act="cancel">${esc(t('staff.cancel'))}</button><button class="btn btn-primary" type="submit" ${busy}>${esc(t('staff.save'))}</button></div>
        </div>
      </form>`;
  }
  function rowHtml(u, draft) {
    const mine = isMe(u);
    const off = u.active === false;
    const state = off ? 'off' : u.setupPending ? 'setup' : 'active';
    const tone = { off: '', setup: ' amber', active: ' green' }[state];
    const open = S.editing === u.id;
    const busy = S.busy.has(u.id) ? 'disabled' : '';
    const last = u.lastSignIn ? when(u.lastSignIn) : '';
    // (The protected Management accounts are listed with nothing to change, turn off or remove: Management's rule, 30 Nov.)
    const acts = open || isLocked(u) ? '' : `
        <div class="na-acts">
          ${mine ? '' : `<button class="btn btn-sm" type="button" data-st-act="${off ? 'on' : 'off'}" ${busy}>${esc(t(off ? 'staff.turnOn' : 'staff.turnOff'))}</button>`}
          <button class="btn btn-sm" type="button" data-st-act="edit" ${busy}>${esc(t('staff.edit'))}</button>
        </div>`;
    return `
      <div class="na-row st-row${off ? ' is-off' : ''}${open ? ' is-open' : ''}" data-st-row="${esc(u.id)}">
        <span class="na-avatar" aria-hidden="true">${esc(initial(u.name))}</span>
        <div class="st-main">
          <b class="st-name" dir="auto">${esc(u.name)}</b>${mine ? ` <span class="na-tag">${esc(t('staff.you'))}</span>` : ''}
          ${rolesOf(u).map((r) => `<span class="na-tag blue">${esc(t('role.' + r))}</span>`).join(' ')}
          <span class="na-tag${tone} st-state">${esc(t('staff.st.' + state))}</span>
          <small><span>${esc(t('staff.signInName'))} <bdi dir="ltr">${esc(u.username)}</bdi></span><span class="st-sep">${esc(POD.sep())}</span><span class="st-last">${esc(last ? t('staff.lastIn', { when: last }) : t('staff.neverIn'))}</span></small>
        </div>${acts}
        ${open ? editHtml(u, mine, draft) : ''}
        ${S.msg[u.id] ? `<p class="na-note bad st-msg" role="alert">${esc(S.msg[u.id])}</p>` : ''}
      </div>`;
  }
  /** The add form as typed (and the box with the cursor), kept when the screen is drawn again. */
  function typed() {
    const f = $('st-add');
    if (!f) return null;
    return {
      name: f.querySelector('#st-name').value,
      username: f.querySelector('#st-user').value,
      roles: new Set([...f.querySelectorAll('input[name="st-new-role"]:checked')].map((x) => x.value)),
      focus: document.activeElement && f.contains(document.activeElement) ? document.activeElement.id : '',
    };
  }
  /** The open edit panel as typed so far: { name, roles }. */
  function editDraft() {
    const f = box() && box().querySelector('.st-edit');
    if (!f || !S.editing || f.dataset.stEdit !== S.editing) return null;
    return { name: f.elements.name.value, roles: new Set([...f.querySelectorAll('input[type=checkbox]')].filter((x) => x.checked).map((x) => x.value)) };
  }
  function render() {
    const el = box();
    if (!el) return;
    S.denied = !allowed();
    if (S.denied) {
      el.innerHTML = `<div class="na-empty" id="st-denied"><b>${esc(t('staff.onlyMgmt'))}</b></div>`;
      return;
    }
    const keep = typed() || { name: '', username: '', roles: new Set(), focus: '' };
    const draft = editDraft();
    const list = S.staff;
    el.innerHTML = `
      <p class="st-lead" id="st-lead">${esc(t('staff.lead'))}</p>
      <div class="na-toolbar">
        <span class="st-count" id="st-count">${list && list.length ? esc(POD.plural('staff.count', list.length)) : ''}</span>
        ${S.adding ? '' : `<button class="btn btn-primary na-main st-add-open" type="button" id="st-add-open" data-st-add-open>${PLUS}<span>${esc(t('staff.addTitle'))}</span></button>`}
      </div>
      ${linkHtml()}
      ${S.adding ? addHtml(keep) : ''}
      ${S.error ? `<p class="na-note bad st-error" role="alert">${esc(S.error)}</p>` : ''}
      ${!list ? (S.error ? '' : `<p class="na-loading">${esc(t('pm.loading'))}</p>`)
        : list.length ? `<div class="na-list st-list" id="st-list">${list.map((u) => rowHtml(u, u.id === S.editing ? draft : null)).join('')}</div>`
          : `<div class="na-empty st-none"><b>${esc(t('staff.none'))}</b><span>${esc(t('staff.noneText'))}</span></div>`}
      ${cardsHtml()}`;
    if (S.adding && keep.focus && $(keep.focus)) $(keep.focus).focus({ preventScroll: true });
    S.sig = JSON.stringify([list, S.roles, S.wh]);
  }
  const focusOn = (sel) => {
    const x = box() && box().querySelector(sel);
    if (x) x.focus();
  };
  const rowSel = (id) => `[data-st-row="${CSS.escape(id)}"]`;

  // ---------- Server ----------
  async function load() {
    try {
      const r = await cfg.api('/api/admin/staff');
      S.staff = Array.isArray(r && r.staff) ? r.staff : [];
      // (What each role may do, as the server has it: the cards and the transfers line follow it.)
      const sent = Array.isArray(r && r.roles) ? r.roles.filter((x) => x && typeof x.id === 'string' && Array.isArray(x.perms)) : [];
      S.roles = sent.length ? Object.fromEntries(sent.map((x) => [x.id, x.perms])) : null;
      S.error = '';
    } catch (e) {
      if (e.status === 401) throw e;
      S.error = e.message;
    }
    // wh: the storekeeper's ticks and the cover (Management's alone, as the server allows).
    if (whMine()) {
      try {
        S.wh = await cfg.api('/api/admin/warehouse/ticks');
        S.whErr = '';
      } catch (e) {
        if (e.status === 401) throw e;
        S.whErr = e.message;
      }
    }
  }
  const put = (u) => {
    if (!u || !S.staff) return;
    const k = S.staff.findIndex((x) => x.id === u.id);
    if (k >= 0) S.staff[k] = { ...S.staff[k], ...u };
    else S.staff.push(u);
  };
  const sameRoles = (a, b) => [...a].sort().join(',') === [...b].sort().join(',');
  async function act(id, what) {
    let u = person(id);
    if (!u || S.busy.has(id)) return;
    if (what === 'edit') {
      S.editing = id;
      delete S.msg[id];
      render();
      focusOn(`${rowSel(id)} input[name="name"]`);
      return;
    }
    if (what === 'cancel') {
      S.editing = null;
      delete S.msg[id];
      render();
      focusOn(`${rowSel(id)} [data-st-act="edit"]`);
      return;
    }
    // Turning off, removing and a new link ask first, in the page, each with its own explanation.
    const name = iso(u.name);
    if (what === 'off') {
      if ((await ask({ title: t('staff.askOff', { name }), text: t('staff.askOffText'), ok: t('staff.turnOff') })) !== 'ok') return;
    } else if (what === 'remove') {
      const a = await ask({ title: t('staff.askRemove', { name }), text: t('staff.askRemoveText'), ok: t('staff.remove'), danger: true, alt: u.active === false ? '' : t('staff.offInstead') });
      if (a === 'alt') what = 'off';
      else if (a !== 'ok') return;
    } else if (what === 'link') {
      if ((await ask({ title: t('staff.askLink', { name }), text: t('staff.askLinkText'), ok: t('staff.makeLink') })) !== 'ok') return;
    }
    // (The list may have been read again while the question was open.)
    u = person(id);
    if (!u || S.busy.has(id)) return;
    const draft = S.editing === id ? editDraft() : null;
    const changed = Boolean(draft && (draft.name.trim() !== (u.name || '') || !sameRoles(draft.roles, rolesOf(u))));
    delete S.msg[id];
    S.busy.add(id);
    render();
    let done = false;
    try {
      if (what === 'off' || what === 'on') {
        const r = await cfg.api(`/api/admin/staff/${encodeURIComponent(id)}`, { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify({ active: what === 'on' }) });
        // (The row as the server has it now: a colleague's role change shows, and the next edit starts from it. QA 25 Nov.)
        put((r && (r.user || (r.id ? r : null))) || { ...u, active: what === 'on' });
        if (S.editing === id) S.editing = null;
        POD.toast(t(what === 'on' ? 'staff.onDone' : 'staff.offDone', { name }));
      } else if (what === 'link') {
        const r = await cfg.api(`/api/admin/staff/${encodeURIComponent(id)}/setup-link`, { method: 'POST' });
        S.link = { id, name: u.name, username: u.username, url: absLink(r && r.setupLink) };
        // (The panel closes, unless something typed in it is not saved yet.)
        if (S.editing === id && !changed) S.editing = null;
      } else if (what === 'remove') {
        await cfg.api(`/api/admin/staff/${encodeURIComponent(id)}`, { method: 'DELETE' });
        S.staff = S.staff.filter((x) => x.id !== id);
        if (S.link && S.link.id === id) S.link = null;
        if (S.editing === id) S.editing = null;
        POD.toast(t('staff.removed', { name }));
      }
      done = true;
    } catch (e) {
      if (e.status !== 401) S.msg[id] = e.message;
    }
    S.busy.delete(id);
    render();
    if (!done) return;
    if (what === 'link') focusLink();
    else if (what === 'remove') focusOn('#st-add-open');
    else focusOn(`${rowSel(id)} [data-st-act="${what === 'on' ? 'off' : 'on'}"]`);
  }
  function focusLink() {
    const l = $('st-link');
    if (!l) return;
    l.scrollIntoView({ block: 'center', behavior: 'smooth' });
    l.focus({ preventScroll: true });
  }
  async function saveEdit(form) {
    const id = form.dataset.stEdit;
    const u = person(id);
    if (!u || S.busy.has(id)) return;
    const name = form.elements.name.value.trim();
    const roles = [...form.querySelectorAll('input[type=checkbox]')].filter((x) => x.checked || (x.disabled && x.value === 'owner')).map((x) => x.value);
    // (What was typed stays in the panel: the screen is drawn again around it.)
    const refuse = (text) => {
      S.msg[id] = text;
      render();
      if (!name) focusOn(`${rowSel(id)} input[name="name"]`);
    };
    if (!name) return refuse(t('staff.bad'));
    if (!roles.length) return refuse(t('staff.noRole'));
    // (Your own Management role stays, whatever the boxes say.)
    if (isMe(u) && rolesOf(u).includes('owner') && !roles.includes('owner')) roles.unshift('owner');
    // Only what was changed here goes: a colleague's change made meanwhile (a role taken away) isn't undone by
    // saving a name fix from a form opened earlier (QA 25 Nov).
    const body = {};
    if (name !== (u.name || '')) body.name = name;
    if (!sameRoles(roles, rolesOf(u))) body.roles = roles;
    const close = () => {
      S.editing = null;
      delete S.msg[id];
      POD.toast(t('staff.saved'));
      render();
      focusOn(`${rowSel(id)} [data-st-act="edit"]`);
    };
    if (!Object.keys(body).length) return close();
    delete S.msg[id];
    S.busy.add(id);
    render();
    try {
      const r = await cfg.api(`/api/admin/staff/${encodeURIComponent(id)}`, { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify(body) });
      put((r && (r.user || (r.id ? r : null))) || { ...u, ...body });
      S.busy.delete(id);
      close();
    } catch (e) {
      S.busy.delete(id);
      if (e.status !== 401) S.msg[id] = e.message;
      render();
    }
  }
  let adding = false;
  async function add(form) {
    if (adding) return;
    const err = $('st-add-err');
    const say = (m) => { err.textContent = m; err.hidden = !m; };
    const name = form.querySelector('#st-name').value.trim();
    const username = form.querySelector('#st-user').value.trim().toLowerCase();
    const roles = [...form.querySelectorAll('input[name="st-new-role"]:checked')].map((x) => x.value);
    if (!name || !USERNAME.test(username)) return void (say(t('staff.bad')), form.querySelector(name ? '#st-user' : '#st-name').focus());
    if (!roles.length) return void say(t('staff.noRole'));
    say('');
    adding = true;
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    try {
      const r = await cfg.api('/api/admin/staff', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ name, username, roles }) });
      const user = (r && r.user) || { id: username, name, username, roles, active: true, setupPending: true, createdAt: new Date().toISOString() };
      put(user);
      S.link = { id: user.id, name: user.name || name, username: user.username || username, url: absLink(r && r.setupLink) };
      // The form closes (a fresh one next time), and the set-up link card names the new person.
      S.adding = false;
      POD.toast(t('staff.added', { name: iso(user.name || name) }));
      render();
      focusLink();
    } catch (e) {
      if (e.status !== 401 && $('st-add-err')) {
        $('st-add-err').textContent = e.message;
        $('st-add-err').hidden = false;
      }
    } finally {
      adding = false;
      const b = $('st-add') && $('st-add').querySelector('[type=submit]');
      if (b) b.disabled = false;
    }
  }
  /** «+ ضيف حد للفريق»: the add form, with the cursor in the name. */
  function openAdd() {
    S.adding = true;
    if (box() && (S.staff || S.error) && allowed()) {
      render();
      focusOn('#st-name');
    }
  }

  function bind() {
    const el = box();
    if (!el || bound) return;
    bound = true;
    el.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-st-act]');
      if (a) {
        const row = a.closest('[data-st-row]');
        if (row) act(row.dataset.stRow, a.dataset.stAct);
        return;
      }
      // wh: the storekeeper's ticks and the cover (picture wh-8).
      const wt = e.target.closest('[data-st-wh-tick]');
      if (wt) return void whToggle(wt.dataset.stWhTick);
      if (e.target.closest('[data-st-wh-reset]')) return void whReset();
      if (e.target.closest('[data-st-wh-save]')) return void whSave();
      const wc = e.target.closest('[data-st-wh-cover]');
      if (wc) return void whCover(wc.dataset.stWhCover);
      // wh: the places ticked per person (phase 2, picture pl-7): a card opened, a place ticked (a box or a chip).
      const wo = e.target.closest('[data-st-wh-open]');
      if (wo) return void whOpenCard(wo.dataset.stWhOpen);
      const wp = e.target.closest('[data-st-wh-pl]');
      if (wp) return void whPlace(wp.dataset.stWhPlWho, wp.dataset.stWhPl);
      if (e.target.closest('[data-st-add-open]')) return void openAdd();
      if (e.target.closest('[data-st-add-cancel]')) {
        S.adding = false;
        render();
        focusOn('#st-add-open');
        return;
      }
      if (e.target.closest('[data-st-copy]')) {
        const input = $('st-link-url');
        try {
          await navigator.clipboard.writeText(input.value);
        } catch (err) {
          input.select();
          document.execCommand('copy');
        }
        POD.toast(t('staff.copied'));
        return;
      }
      if (e.target.closest('[data-st-link-done]')) {
        S.link = null;
        render();
      }
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      if (e.target.id === 'st-add') add(e.target);
      else if (e.target.matches('[data-st-edit]')) saveEdit(e.target);
    });
    // Sign-in names: small letters as typed.
    el.addEventListener('input', (e) => {
      if (e.target.id === 'st-user') {
        const v = e.target.value.toLowerCase().replace(/\s+/g, '');
        if (v !== e.target.value) e.target.value = v;
      }
    });
    // The transfers line follows the roles as they are ticked.
    el.addEventListener('change', (e) => {
      const form = e.target.closest && e.target.closest('.st-edit');
      const hint = form && form.querySelector('[data-st-pay]');
      if (hint && e.target.type === 'checkbox') hint.textContent = payHint(new Set([...form.querySelectorAll('input[type=checkbox]')].filter((x) => x.checked).map((x) => x.value)));
    });
  }

  return {
    init(c) {
      cfg = c;
      bind();
    },
    async show({ auto = false } = {}) {
      bind();
      // Management's screen: anyone else gets one line, and nothing is asked of the server.
      if (!allowed()) return void render();
      // The 15-second refresh never redraws under Management's hands (typing, an edit panel open).
      const el = box();
      if (auto && (S.editing || (el && el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))) return;
      await load();
      if (auto && JSON.stringify([S.staff, S.roles, S.wh]) === S.sig) return;
      render();
    },
    onLang() {
      if (box() && (S.staff || S.error || S.denied)) render();
    },
    /** For a shortcut elsewhere ("Add a team member"): the add form opens once the screen is drawn. */
    openAdd,
    reset() {
      S.staff = null;
      S.roles = null;
      S.error = '';
      S.denied = false;
      S.adding = false;
      S.editing = null;
      S.link = null;
      S.busy.clear();
      S.msg = {};
      S.sig = '';
      Object.assign(S, { wh: null, whErr: '', whDraft: null, whBusy: false, whMsg: '', whCoverMsg: '' });
      // wh: phase 2, the places' cards (picture pl-7).
      Object.assign(S, { whOpen: undefined, whPlMsg: {} });
      if (box()) box().innerHTML = '';
    },
  };
})();
