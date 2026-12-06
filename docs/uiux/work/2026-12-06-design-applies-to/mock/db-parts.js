// db- lot (#350, S8 to S13): draws the new screens over today's real dashboard page (or, for S13, today's real shop page), with the
// real classes and tokens. Words: da.* from DBW (made from the spec's tables), reused keys from the page's own POD.t, sentences of the
// spec's prose from DBL. Numbers: the spec's sample story (section 6) and the shop's own data (DBD). Mock only: nothing is saved.
(function () {
  'use strict';
  const D = window.DBD, W = window.DBW, L = window.DBL;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => POD.num(n);
  const t = (k, p) => POD.t(k, p);
  /** A da.* word with its {holes} filled. */
  const w = (k, p) => { if (W[k] === undefined) throw new Error('no word ' + k); return W[k].replace(/\{(\w+)\}/g, (m, h) => (p && p[h] !== undefined ? p[h] : m)); };
  const wpl = (base, n, p) => w(base + '.' + POD.pluralForm(n), Object.assign({ n: num(n) }, p));
  const nDes = (n) => POD.plural('rd.n', n);      // «١١ تصميم» / «٣ تصميمات»
  const nProd = (n) => POD.plural('rd.p', n);
  const SEP = () => POD.sep();
  const gname = (g) => g.name;
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  const bdi = (s) => `<bdi dir="auto">${esc(s)}</bdi>`;
  const code = (s) => `<bdi class="rd-id" dir="ltr">${esc(s)}</bdi>`;
  const tag = (txt, cls = '') => `<span class="na-tag ${cls}">${esc(txt)}</span>`;
  const state = { pics: {} };
  // Arabic-Indic digits inside names on Arabic screens («طقم كوستر (٤)»); codes like A3 / A5 stay Latin
  const dg = (s) => String(s).replace(/(?<![A-Za-z0-9])[0-9]+(?![A-Za-z0-9])/g, (m) => num(parseInt(m, 10)));
  D.groups.forEach((g) => g.products.forEach((p) => { p.name = dg(p.name); }));
  D.subjects.forEach((x) => { x.name = dg(x.name); });
  Object.values(D.designs).forEach((x) => { x.name = dg(x.name); });
  D.kora.forEach((x) => { x.name = dg(x.name); });
  const res = (a, b) => w('da.sum.result.' + POD.pluralForm(b), { a: num(a), b: num(b) });
  const resD = (a, b) => w('da.sum.resultD.' + POD.pluralForm(b), { a: num(a), b: num(b) });

  // ---------- the pieces (N1, N2, N3, N4, N6) ----------
  const box = '<span class="da-box" aria-hidden="true"></span>';
  /** N2: one product row. o: { id, name, st: off|on|grey|forced, tags:[html], why:[text], colours: html, moves: text } */
  function row(o) {
    const on = o.st === 'on' || o.st === 'forced';
    const reasons = (o.why || []).map((r) => `<p class="da-why"><span class="glyph" aria-hidden="true">⚠</span><span><span class="visually-hidden">تحذير: </span>${esc(r)}</span></p>`).join('');
    const tags = (o.tags || []).length ? `<div class="da-tags">${o.tags.join('')}</div>` : '';
    return `<div class="da-row${o.st === 'grey' ? ' is-grey' : ''}${o.st === 'forced' ? ' is-forced' : ''}" data-d data-prod="${esc(o.id)}">
      <button type="button" class="da-pick${o.st === 'grey' ? ' is-grey' : ''}" role="checkbox" aria-checked="${on}"><span class="da-boxwrap">${box}</span><span class="da-name"><bdi dir="auto">${esc(o.name)}</bdi></span></button>
      <div class="da-meta">${o.code ? code(o.code) : ''}${tags}${reasons}${o.colours || ''}</div></div>`;
  }
  /** N1: a group (header + folded or open body). */
  function group(g, a, b, open, rows, o = {}) {
    const chk = a === 0 ? 'false' : a === b ? 'true' : 'mixed';
    const countWord = w('da.d.groupOf', { a: num(a), b: num(b) });
    return `<div class="da-group" data-d data-group="${g.key}">
      <div class="da-group-head">
        <button type="button" class="da-tick" role="checkbox" aria-checked="${chk}" aria-label="${esc(w('da.d.groupTick', { name: gname(g) }))}"><span class="da-boxwrap">${box}</span></button>
        <button type="button" class="da-toggle" aria-expanded="${open}" aria-controls="gb-${g.key}"><span class="da-gname">${esc(gname(g))}</span>${o.dot ? '<span class="da-dot" aria-hidden="true"></span>' : ''}<span class="na-tag" aria-label="${esc(countWord + (o.dot ? '، ' + w('da.chg.one') : ''))}">${esc(countWord)}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      </div>
      <div class="da-gbody" id="gb-${g.key}" role="group" aria-labelledby="gb-${g.key}"${open ? '' : ' hidden'}>${open ? rows : ''}</div></div>`;
  }
  const dirty = (n) => `<p class="da-dirty" role="status">${esc(wpl('da.chg', n))}</p>`;
  /** A full-screen panel (360) over the page: scrim + aside.na-panel (as #hj-panel). */
  function panel(o) {
    document.querySelectorAll('.db-panel, .db-scrim').forEach((e) => e.remove());
    const sc = document.createElement('div'); sc.className = 'na-scrim na-panel-scrim db-scrim';
    const el = document.createElement('aside'); el.className = 'na-panel da-panel db-panel'; el.id = 'db-panel';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'db-h');
    el.innerHTML = `<div class="na-panel-head" data-d><div><h2 id="db-h">${o.title}</h2>${o.sub ? `<p class="da-lead" style="margin-top:2px">${o.sub}</p>` : ''}</div><button type="button" class="btn na-x" aria-label="${esc(t('rd.close'))}">${X}</button></div>
      <div class="na-panel-body" id="db-body">${o.body}</div>${o.foot ? `<div class="na-actions" data-d>${o.foot}</div>` : ''}`;
    document.body.append(sc, el); document.body.classList.add('na-panel-open');
    return el;
  }
  /** N6: dialog.da-sheet, opened with showModal (top layer, backdrop). */
  function sheet(o) {
    document.querySelectorAll('dialog.da-sheet').forEach((e) => e.remove());
    const d = document.createElement('dialog'); d.className = 'da-sheet' + (o.full ? ' is-full' : ''); d.id = 'db-sheet';
    d.setAttribute('aria-labelledby', 'db-sh');
    d.innerHTML = `<div class="grab" aria-hidden="true"></div><div class="da-sheet-head" data-d><h3 id="db-sh">${o.title}</h3><button type="button" class="btn na-x" aria-label="${esc(t('rd.close'))}">${X}</button></div>
      <div class="da-sheet-body" data-d>${o.body}</div><div class="da-sheet-foot" data-d>${o.foot}</div>`;
    document.body.append(d); d.showModal();
    return d;
  }
  const find = (ph) => `<label class="na-find" data-d>${SEARCH}<input type="search" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off"></label>`;
  const pname = (id) => { for (const g of D.groups) for (const p of g.products) if (p.id === id) return p.name; return id; };
  const prodsOf = (gk) => D.groups.find((g) => g.key === gk).products;
  const fmtWhat = (key, what) => w(key).replace('{what}', `<b>${esc(what)}</b>`);

  // ---------- S8a: the list of categories ----------
  function s8a() {
    const subs = D.subjects.slice().sort((a, b) => b.n - a.n);
    const licensed = (s) => /^licensed/.test(s.id);
    const rows = subs.map((s) => licensed(s)
      ? `<div class="na-row" data-d style="grid-template-columns:minmax(0,1fr)"><span><b dir="auto">${esc(s.name)}</b><small>${esc(L['lic.line'])}</small></span></div>`
      : `<button type="button" class="na-qline" data-d><b dir="auto">${esc(s.name)}</b><span class="na-tag" aria-hidden="true">${esc(nDes(s.n))}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>`).join('');
    panel({ title: esc(w('da.sj.title')), body: `<p class="da-lead" data-d>${esc(w('da.sj.intro'))}</p>${find(w('da.sj.search'))}<div class="na-list na-qlines" data-d>${rows}</div>` });
  }

  // ---------- S8b: one category, «رمضان» ----------
  function s8b() {
    const ram = new Set(D.ramadanList); ram.add('deskcalendar');          // the picture's moment: + «نتيجة مكتب (ستاند)»
    const saved = new Set(D.ramadanList);
    const groups = D.groups.map((g) => {
      const ps = g.products; const a = ps.filter((p) => ram.has(p.id)).length;
      const changed = ps.some((p) => ram.has(p.id) !== saved.has(p.id));
      const open = changed;
      const rows = ps.map((p) => row({ id: p.id, name: p.name, st: ram.has(p.id) ? 'on' : 'off', tags: ram.has(p.id) !== saved.has(p.id) ? [tag(w('da.sj.moves', { what: nDes(22) }), 'blue')] : [] })).join('');
      return group(g, a, ps.length, open, rows, { dot: changed });
    }).join('');
    const totalNow = ram.size;
    const counts = [['da.sj.follow', 13], ['da.sj.changed', 11], ['da.sj.own', 40]].map(([k, n]) => `<div class="na-row" style="grid-template-columns:minmax(0,1fr)"><span>${fmtWhat(k, nDes(n))}</span></div>`).join('');
    const ok = (13 + 11 + 40 === 64);
    if (!ok) throw new Error('64 does not add up');
    const effect = w('da.sj.effect', { a: nDes(22), b: nDes(2), why: L['sj.effectWhy'] });
    if (effect !== L['sj.effectFull']) throw new Error('effect sentence differs from the spec: ' + effect);
    const sum = `<div class="na-card da-sum" data-d role="status"><h2>${esc(w('da.sum.title'))}</h2><dl>
        <dt>${esc(w('da.sum.added', { n: num(1) }))}</dt><dd></dd><dd class="da-names" style="justify-self:start">${esc(L['p.desk'])}</dd>
        <dt><span class="glyph" aria-hidden="true">⚠ </span><span>${esc(L['sj.effectWhy'])}</span></dt><dd>${tag(nDes(2), 'amber')}</dd>
        <dt><span>${fmtWhat('da.sj.own', nDes(40))}</span></dt><dd></dd>
        <dd class="da-res">${esc(res(D.ramadanList.length, totalNow))}</dd></dl></div>`;
    panel({
      title: esc(L['c.ramadan']), sub: esc(nDes(64)),
      body: `<div class="na-list" data-d>${counts}</div>
        <p class="da-lead" style="color:var(--ink);font-weight:700;font-size:15px" data-d role="status">${esc(w('da.d.on', { what: nProd(totalNow), total: num(69) }))}</p>
        ${find(w('da.d.search'))}
        <div class="na-list" data-d>${groups}</div>
        <div class="da-effect" data-d><p class="na-note" role="status">${esc(effect)}</p><button type="button" class="link-btn">${esc(w('da.sj.see'))}</button></div>${sum}`,
      foot: `${dirty(1)}<button type="button" class="btn btn-primary da-main">${esc(w('da.d.save'))}</button><button type="button" class="btn">${esc(w('da.d.discard'))}</button>`
    });
    return { total: totalNow };
  }

  // ---------- S9: a product's side, «مج سيراميك» ----------
  const licensed = (x) => /^licensed/.test(x.id);
  function s9() {
    // 33 subjects that have a list (the licensed one has no switch and is not in the list); the picture's moment: «أطفال» switched on
    const subs = D.subjects.filter((x) => !licensed(x)).sort((a, b) => b.n - a.n);
    const licMug = D.subjects.filter(licensed).reduce((n, x) => n + x.mug, 0);
    const KIDS_ON = 15;
    let onCount = 0, designs = licMug;
    const rows = subs.map((x) => {
      const isKids = x.id === 'kids';
      const a = isKids ? KIDS_ON : x.mug; designs += a;
      onCount += 1;                                   // every row is switched on at the picture's moment
      const lbl = w('da.pr.openSub', { name: x.name });
      return `<div class="da-sub-row${isKids ? ' da-changed' : ''}" data-d data-sub="${esc(x.id)}"><button type="button" class="da-sub-open" aria-label="${esc(lbl)}"><b dir="auto">${esc(x.name)}</b>${tag(w('da.pr.count', { a: num(a), b: num(x.n) }))}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><label class="rd-switch"><input type="checkbox" checked aria-label="${esc(x.name)}"><span class="rd-switch-ui" aria-hidden="true"></span></label></div>`;
    }).join('');
    if (subs.length !== 33) throw new Error('33 rows expected, got ' + subs.length);
    if (designs !== D.mugTotal + KIDS_ON) throw new Error('397 + 15 expected, got ' + designs);
    const hand = D.hand.map((d) => `<div class="da-hand" data-d>${state.pics[d.id] ? `<img class="th" alt="" src="${state.pics[d.id]}">` : '<span class="th"></span>'}<span><b dir="auto">${esc(d.name)}</b></span><button type="button" class="btn pm-dots" aria-label="${esc(d.name)}"><span aria-hidden="true">⋯</span></button>${code(d.id)}</div>`).join('');
    panel({
      title: esc(L['p.mug']), sub: esc(w('da.pr.title')),
      body: `<p class="na-card" data-d style="font-size:15px" role="status"><b>${esc(wpl('da.pr.shown', designs))}</b></p>
        <div class="na-card" data-d style="padding:0;overflow:hidden"><div style="padding:14px 16px 6px" class="da-sec-h"><h3 style="margin:0 0 8px">${esc(w('da.pr.sub', { product: L['p.mug'] }))}</h3>${tag(w('da.pr.count', { a: num(onCount), b: num(subs.length) }))}</div>${rows}</div>
        <div class="da-lines" data-d role="status"><p class="na-note">${esc(wpl('da.pr.join', KIDS_ON))}</p><p class="na-note">${esc(wpl('da.pr.stay', 1))}</p></div>
        <div class="na-card" data-d style="padding:0;overflow:hidden"><div style="padding:14px 16px 6px"><h3 style="margin:0 0 4px">${esc(w('da.pr.byHand', { n: num(D.hand.length) }))}</h3></div>${hand}<div style="padding:10px 16px;border-top:1px solid var(--line)"><button type="button" class="btn" style="min-height:44px">${esc(w('da.pr.add'))}</button></div></div>`,
      foot: `${dirty(1)}<button type="button" class="btn btn-primary da-main">${esc(w('da.d.save'))}</button><button type="button" class="btn">${esc(w('da.d.discard'))}</button>`
    });
    return { rows: subs.length, on: onCount, designs, tag: onCount + ' of ' + subs.length };
  }

  // ---------- S9b: one subject's designs on this product: «كورة» on «مج سيراميك» ----------
  function s9b() {
    const k = D.kora; const subj = D.subjects.find((x) => x.id === 'football');
    const OFF = 'captain';                              // the picture's moment: «الكابتن» unticked by hand
    let a = 0;
    const rows = k.map((d) => {
      if (!d.mug) return row({ id: d.id, name: d.name, st: 'grey', code: d.id, why: [L['sj.effectWhy']] });
      const off = d.id === OFF; if (!off) a++;
      return row({ id: d.id, name: d.name, st: off ? 'off' : 'on', code: d.id, tags: off ? [tag(w('da.tag.removed'))] : [] });
    }).join('');
    if (k.length !== 20 || a !== 17 || k.filter((d) => d.mug).length - 1 !== 17) throw new Error('S9b: 20 designs, 18 - 1 = 17 expected; got ' + k.length + ' / ' + a);
    panel({
      title: esc(w('da.pr.subTitle', { name: subj.name, product: L['p.mug'] })),
      body: `<p class="da-sub-count na-card" data-d role="status">${tag(w('da.pr.count', { a: num(a), b: num(k.length) }))}<span>${esc(w('da.pr.of'))}</span></p>
        <div class="na-list" data-d>${rows}</div>`,
      foot: `${dirty(1)}<button type="button" class="btn btn-primary da-main">${esc(w('da.d.save'))}</button><button type="button" class="btn">${esc(w('da.d.discard'))}</button>`
    });
    return { rows: k.length, on: a, result: resD(18, a) };
  }

  /** S9b's «احفظ»: the summary sheet 6b (N6 + N4): اتشال (١): الكابتن and the result «من ١٨ لـ١٧ تصميم». */
  function s9bsheet() {
    const cap = D.kora.find((d) => d.id === 'captain');
    sheet({
      title: esc(w('da.sum.title')),
      body: `<div class="na-card da-sum" data-d role="status"><dl><dt>${esc(w('da.sum.removed', { n: num(1) }))}</dt><dd></dd><dd class="da-names" style="justify-self:start">${esc(cap.name)}</dd><dd class="da-res">${esc(resD(18, 17))}</dd></dl></div>`,
      foot: `<button type="button" class="btn btn-primary">${esc(w('da.d.save'))}</button><button type="button" class="btn">${esc(w('da.sum.back'))}</button>`
    });
    return resD(18, 17);
  }

  // ---------- S10: many at once ----------
  const NAMES12 = ['kora-hayaty', 'captain', 'goooal', 'number-10', 'ev-el-shella', 'ev-sa7by-akhoya', 'ev-bff-best', 'ev-bff-friends', 'mesh-fady', 'coffee-first', 'sleep-best', 'cnc2-panel-alhamdulillah'];
  /** The bulk bar (today's .rd-bar, #lib-bar): «المنتجات…» + the others; four would show: pause and show fold into «⋯». */
  function bar(o) {
    const bar = document.getElementById('lib-bar');
    const n = 12;
    const btn = (cls, txt, act) => `<button type="button" class="btn ${cls}" data-d data-rd-bulk="${act}">${esc(txt)}</button>`;
    const fold = o.fold;
    const acts = [
      btn('db-prod', w('da.d.edit'), 'products'),
      fold ? `<button type="button" class="btn db-more" data-d data-rd-bulk="more" aria-haspopup="menu" aria-expanded="${!!o.menu}" aria-label="${esc(w('da.b.more'))}"><span aria-hidden="true">⋯</span></button>`
        : btn('', t('rd.pick.pause', { n: num(n) }), 'pause'),
      btn('rd-danger', t('rd.pick.delete', { n: num(n) }), 'delete')
    ].join('');
    bar.hidden = false; bar.dataset.sig = 'db';
    bar.innerHTML = `<span class="rd-bar-what" role="status">${esc(t('rd.picked', { what: nDes(n) }))}</span><div class="rd-bar-acts">${acts}<button type="button" class="btn rd-unpick" data-rd-bulk="unpick" data-d>${esc(t('rd.unpick'))}</button></div>`;
    if (o.menu) {
      const m = document.createElement('div'); m.className = 'rd-menu db-menu'; m.setAttribute('role', 'menu'); m.id = 'db-barmenu';
      m.innerHTML = `<button type="button" class="btn" role="menuitem" data-d>${esc(t('rd.pick.pause', { n: num(10) }))}</button><button type="button" class="btn" role="menuitem" data-d>${esc(t('rd.pick.showShort', { n: num(2) }))}</button>`;
      document.body.append(m);
      const r = bar.getBoundingClientRect(); const mr = m.getBoundingClientRect();
      m.style.top = Math.max(8, r.top - mr.height - 6) + 'px';
      const mb = bar.querySelector('.db-more').getBoundingClientRect();
      m.style.insetInlineStart = 'auto'; m.style.insetInlineEnd = 'auto'; m.style.left = Math.max(8, Math.min(window.innerWidth - 8 - mr.width, mb.left)) + 'px';
    }
  }
  /** The ticked designs' own tiles go first in the gallery (the list shows 50 of 731: the ones he ticked are where he left them). */
  function tickTiles(ids) {
    const gal = document.getElementById('lib-list');
    ids.slice().reverse().forEach((id) => { const c = document.querySelector(`[data-rd-pick="${id}"]`); if (!c) throw new Error('tile not in the list: ' + id); const t = c.closest('.rd-tile'); gal.prepend(t); if (!c.checked) c.click(); });
  }

  function s10sheet() {
    // the picture's moment: «ضيف», «لوحة كانفاس (طولية)» ticked in المنزل; 12 = 7 change + 4 already have it + 1 skipped
    const g = D.groups.find((x) => x.key === 'g.home');
    const rows = g.products.map((p) => row({ id: p.id, name: p.name, st: p.id === 'canvas' ? 'on' : 'off' })).join('');
    const groups = D.groups.map((x) => {
      const picked = x.key === 'g.home' ? 1 : 0;
      return group(x, picked, x.products.length, x.key === 'g.home', x.key === 'g.home' ? rows : '', { dot: picked > 0 });
    }).join('');
    const seg = ['da.b.add', 'da.b.remove', 'da.b.cats'].map((k, i) => `<label class="pm-seg-opt"><input type="radio" name="db-way" ${i === 0 ? 'checked' : ''}><span>${esc(w(k))}</span></label>`).join('');
    const change = 7, already = 4, skipped = 1;
    if (change + already + skipped !== 12) throw new Error('12 does not add up');
    sheet({
      full: true, title: esc(w('da.b.title', { what: nDes(12) })),
      body: `<div class="pm-seg da-seg" role="radiogroup" data-d>${seg}</div>${find(w('da.d.search'))}<div class="na-list" data-d>${groups}</div>`,
      foot: `<p class="da-s1" role="status"><b>${esc(w('da.b.s1', { what: nDes(change) }))}</b></p>
        <p class="da-s2">${esc([w('da.b.k.already', { what: nDes(already) }), w('da.b.k.skipped', { what: nDes(skipped) })].join(SEP()))}</p>
        <button type="button" class="btn btn-primary">${esc(w('da.b.go.add', { what: nDes(change) }))}</button><button type="button" class="btn">${esc(w('da.sum.back'))}</button>`
    });
  }

  // ---------- S11: the list's new chips, the row, the tiles ----------
  function chips(scrollToNew) {
    const box = document.getElementById('lib-chips');
    const chip = (txt, n) => `<button type="button" class="na-chip" data-d aria-pressed="false">${esc(txt)}<small class="rd-chip-n">${esc(num(n))}</small></button>`;
    box.insertAdjacentHTML('beforeend', chip(w('da.f.adjusted'), 57) + chip(t('rd.f.none'), 57) + chip(w('da.f.waiting'), 1));
    box.dataset.sig = 'db';
    if (scrollToNew) {                                  // slide so that the first new chip is whole, with the next ones after it
      const first = box.querySelectorAll('.na-chip')[box.querySelectorAll('.na-chip').length - 3];
      const bb = box.getBoundingClientRect(); const d = (bb.right - 12) - first.getBoundingClientRect().right; box.scrollLeft -= d; if (Math.abs(first.getBoundingClientRect().right - (bb.right - 12)) > 4) box.scrollLeft += 2 * d;
    }
  }
  /** The row under the filters (today's .na-qline in a .na-list): «شوف منتجات كل قسم», or the chosen category's line with its count in a tag. */
  function subjRow(cat) {
    const host = document.querySelector('.rd-filters') || document.getElementById('lib-chips');
    document.querySelectorAll('.db-subjrow').forEach((e) => e.remove());
    const el = document.createElement('div'); el.className = 'na-list na-qlines db-subjrow';
    let inner;
    if (cat) {
      const [pre, post] = W['da.e.subjectLine'].split('{what}');
      inner = `<button type="button" class="na-qline" data-d style="grid-template-columns:minmax(0,1fr) auto"><b>${esc(pre.replace('{cat}', cat.name))}${tag(nDes(cat.n))}${esc(post)}</b><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>`;
    } else inner = `<button type="button" class="na-qline" data-d style="grid-template-columns:minmax(0,1fr) auto"><b>${esc(w('da.e.allCats'))}</b><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>`;
    el.innerHTML = inner;
    host.after(el);
    return el;
  }
  /** A real tile (cloned from the page) with the new line «على ٢٦ منتج» and at most three tags: waiting, status, شكل واحد, معدّلة. */
  function tile(el, o) {
    const main = el.querySelector('.rd-main'); const pills = el.querySelector('.rd-pills');
    const line2 = el.querySelector('.rd-line2');
    const l = document.createElement('span'); l.className = 'rd-line2'; l.textContent = w('da.t.on', { what: nProd(o.products) }); line2.after(l);
    const status = pills.querySelector('.rd-pill');
    pills.innerHTML = '';
    const list = [];
    if (o.wait) list.push(`<span class="na-tag blue rd-pill-wait">${esc(t('rd.tagWaitMine'))}</span>`);
    list.push(status ? status.outerHTML : '');
    if (o.lock) list.push(tag(w('da.t.lock')));
    if (o.adjusted) list.push(tag(w('da.t.adjusted')));
    if (list.length > 3) throw new Error('more than three tags');
    pills.innerHTML = list.join('');
    return el;
  }

  // ---------- S12: the approval cards ----------
  function card(o) {
    const names = (list) => {
      const six = list.slice(0, 6).map((n) => `<bdi dir="auto">${esc(n)}</bdi>`).join(POD.sep());
      return list.length > 6 ? `<span class="da-list">${six} <button type="button" class="link-btn">${esc(t('rd.more', { n: num(list.length - 6) }))}</button></span>` : `<span class="da-list">${six}</span>`;
    };
    const dl = o.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');
    const warns = (o.warns || []).map((x) => { const bad = typeof x === 'object'; return `<p class="na-note ${bad ? 'bad' : 'warn'}"><span aria-hidden="true">⚠ </span>${esc(bad ? x.t : x)}</p>`; }).join('');
    return `<article class="na-card apv-card apv-pending" data-d>
      <div class="apv-head"><b dir="auto">${esc(L['a.who'])}</b><span class="apv-when">${esc(t('apv.sentAt', { when: o.when }))}</span></div>
      <div class="apv-body"><p class="apv-sum" dir="auto">${esc(o.sum)}</p>${o.changed ? `<p class="na-note warn apv-changed" role="note">${esc(t('apv.changedSince'))}</p>` : ''}<dl class="da-dl">${dl}</dl>${warns}</div>
      <div class="apv-decide"><input type="text" dir="auto" placeholder="${esc(L['ap.noteMono'])}" aria-label="${esc(t('apv.note', { name: L['a.who'] }))}"><button class="btn btn-primary" type="button">${CHECK}<span>${esc(t('apv.approve'))}</span></button><button class="btn" type="button">${X.replace('stroke-width="2"', 'stroke-width="2"')}<span>${esc(t('apv.reject'))}</span></button></div></article>`;
  }
  function s12() {
    const nm = (id) => D.designs[id].name;
    const six = ['kora-hayaty', 'captain', 'goooal', 'number-10', 'ev-el-shella', 'ev-sa7by-akhoya', 'ev-bff-best', 'ev-bff-friends', 'mesh-fady', 'coffee-first', 'sleep-best', 'cnc2-panel-alhamdulillah'].map(nm);
    const names = (list) => `<span class="da-list">${list.slice(0, 6).map((n) => `<bdi dir="auto">${esc(n)}</bdi>`).join(POD.sep())}${list.length > 6 ? ` <button type="button" class="link-btn">${esc(t('rd.more', { n: num(list.length - 6) }))}</button>` : ''}</span>`;
    const A = card({ when: '٥ ديسمبر، ١٠:٣٠ ص', sum: w('da.ap.one', { name: L['sq.name'] }),
      rows: [[w('da.apf.design'), `<bdi dir="auto">${esc(L['sq.name'])}</bdi> ${code('sq-not-lazy')}`], [w('da.sum.added', { n: num(2) }), esc([L['p.greeting'], L['p.postcards']].join(POD.sep()))], [w('da.sum.removed', { n: num(1) }), esc(L['p.magic'])], [w('da.apf.result'), esc(L['ap.resultOne'])]] });
    const B = card({ when: '٥ ديسمبر، ١٠:٥٢ ص', sum: w('da.ap.many', { what: nDes(12) }),
      rows: [[w('da.apf.designs'), `${esc(nDes(12))}${names(six)}`], [w('da.sum.added', { n: num(1) }), esc(L['p.canvas'])], [w('da.apf.result'), esc(L['ap.resultMany'])]] });
    const C = card({ when: '٥ ديسمبر، ١١:٠٥ ص', sum: w('da.ap.subject', { name: L['c.ramadan'] }),
      rows: [[w('da.apf.subject'), esc(L['c.ramadan'])], [w('da.sum.added', { n: num(1) }), esc(L['p.desk'])], [w('da.apf.stay'), `${esc(nDes(2))}: ${esc([D.designs['fa-ram-neon-nights'].name, D.designs['fa-ram-shahr-el-kheir'].name].join(POD.sep()))}`], [w('da.apf.result'), esc(L['ap.resultSubject'])]],
      warns: [L['sj.effectWhy'] + ': ' + D.designs['fa-ram-neon-nights'].name + POD.sep() + D.designs['fa-ram-shahr-el-kheir'].name] });
    // not asked for, spec S12: a design with a licence warning, a forced warning and a colours row, and the «changedSince» mark
    const Dd = card({ when: '٥ ديسمبر، ١١:٢٠ ص', sum: w('da.ap.one', { name: D.designs['lic-sm-invitation'].name }), changed: true,
      rows: [[w('da.apf.design'), `<bdi dir="auto">${esc(D.designs['lic-sm-invitation'].name)}</bdi> ${code('lic-sm-invitation')}`], [w('da.sum.added', { n: num(2) }), esc([L['p.deskmat'], L['p.banner']].join(POD.sep()))], [w('da.apf.colours'), esc(L['ap.colours'].replace(/^ألوان:\s*/, ''))], [w('da.apf.result'), esc(res(1, 3))]],
      warns: [{ t: L['ap.warnLicence'] }, w('da.why.shape'), L['ap.warnForced']] });
    return [A, B, C, Dd];
  }

  window.DB = { tile, panel, sheet, s8a, s8b, s9, s9b, s9bsheet, s10sheet, bar, tickTiles, chips, subjRow, s12, card, state, row, group, nDes, w, num, L, D, esc, tag, code };
})();
