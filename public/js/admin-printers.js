/* «مين يطبع كل منتج»: several printers / workshops per product (Management, 1 Dec 2026, #143; the approved pictures with
 * each product's photo beside its name and a link to its page). Each product has its own list; each place in it is
 * marked with the kinds of work it does for that product. Tick several products to add or remove a place for all of
 * them at once. admin.js calls AdminPrinters.render(box, data, ctx) with the /api/admin/houses answer.
 * With nothing typed and no chip picked, the list is folded (#158, Management 2 Dec 2026): «محتاجين مطبعة أو ورشة»
 * first, then every group on one line that opens on a tap; a search or a chip shows the flat list, as before. */
(() => {
  // (open: the groups opened in the folded view, by category id; more: «اعرض الباقي» pressed. #158.)
  const S = { q: '', cat: '', none: false, sel: new Set(), form: null, msg: '', open: new Set(), more: false };
  const NEED_FIRST = 8;
  let ctx = null;
  let data = null;
  let box = null;
  const t = (k, v) => ctx.t(k, v);
  const esc = (s) => ctx.esc(s);
  const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const latin = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  const houseName = (id) => ((data.houses || []).find((h) => h.id === id) || {}).name || '';
  const kindName = (k) => { const n = (data.kindNames || {})[k]; return n ? (POD.lang === 'ar' ? n.ar : n.en) : k.toUpperCase(); };
  const listOf = (pid) => (data.printers || {})[pid] || [];
  const products = () => (data.products || []).filter((p) => !p.archived || listOf(p.id).length);

  /** The products shown: the search (name or code), the group chip, «من غير مطبعة». */
  function shown() {
    const q = norm(latin(S.q).trim());
    return products().filter((p) => (!S.cat || p.category === S.cat)
      && (!S.none || !listOf(p.id).length)
      && (!q || norm(ctx.tr(p.name)).includes(q) || norm(p.name.en).includes(q) || norm(p.name.ar).includes(q) || (p.sku && String(p.sku).startsWith(q)) || p.id.includes(q)));
  }

  /**
   * The folded view (#158, Management 2 Dec 2026): the products with no printer or workshop, then every group with
   * its products and how many of them have none. Groups in the categories' order (the chips' order), a category the
   * list doesn't know after them; a group with no products is left out. `has(p)`: the product has a printer.
   */
  function fold(list, categories, has) {
    const groups = new Map();
    for (const c of categories || []) groups.set(c.id, { id: c.id, name: c.name, products: [], without: 0 });
    for (const p of list) {
      if (!groups.has(p.category)) groups.set(p.category, { id: p.category, name: p.category, products: [], without: 0 });
      const g = groups.get(p.category);
      g.products.push(p);
      if (!has(p)) g.without += 1;
    }
    return { need: list.filter((p) => !has(p)), groups: [...groups.values()].filter((g) => g.products.length) };
  }
  /** Folded when nothing is typed and no chip is picked; else the flat list, as before. */
  const folded = () => !S.q.trim() && !S.cat && !S.none;

  function chip(p, x) {
    const label = `${houseName(x.houseId)}: ${x.kinds.map(kindName).join('، ')}`;
    return `<span class="pr-p" data-pr-chip="${esc(p.id)}|${esc(x.houseId)}">
      <button type="button" class="pr-p-main" data-pr-edit="${esc(p.id)}|${esc(x.houseId)}" ${ctx.edit ? '' : 'disabled'} aria-label="${esc(t('pr.editAria', { what: label }))}"><b>${esc(ctx.isolate(houseName(x.houseId)))}</b>${x.kinds.map((k) => `<span class="pr-k">${esc(kindName(k))}</span>`).join('')}</button>
      ${ctx.edit ? `<button type="button" class="pr-x" data-pr-drop="${esc(p.id)}|${esc(x.houseId)}" aria-label="${esc(t('pr.dropAria', { what: label }))}">✕</button>` : ''}</span>`;
  }

  /** (#340 F3 b4) The finishes a maker does for letterheads and folders: ticked under their own «تشطيبات» label. */
  const isFin = (k) => (data.finishKinds || []).includes(k);
  const kindChip = (k) => `<label class="check-chip"><input type="checkbox" data-pr-kind value="${esc(k)}"${S.form.kinds.has(k) ? ' checked' : ''}> ${esc(kindName(k))}</label>`;

  /** The form to add a place (one product, or the ticked ones), or change what one does. */
  function form() {
    const f = S.form;
    if (!f) return '';
    const many = f.mode === 'bulk-add' || f.mode === 'bulk-remove';
    const ids = many ? [...S.sel] : [f.pid];
    const prods = ids.map((id) => products().find((p) => p.id === id)).filter(Boolean);
    const kinds = [...new Set(prods.flatMap((p) => p.kinds || []))];
    const taken = f.mode === 'add' ? new Set(listOf(f.pid).map((x) => x.houseId)) : new Set();
    const options = (data.houses || []).filter((h) => !taken.has(h.id) || h.id === f.houseId);
    const title = f.mode === 'bulk-add' ? t('pr.f.bulkAdd', { n: POD.num(ids.length) }) : f.mode === 'bulk-remove' ? t('pr.f.bulkRemove', { n: POD.num(ids.length) })
      : f.mode === 'edit' ? t('pr.f.edit', { house: ctx.isolate(houseName(f.houseId)), product: ctx.tr(prods[0].name) }) : t('pr.f.add', { product: ctx.tr(prods[0].name) });
    return `<div class="pr-form" data-pr-form role="group" aria-label="${esc(title)}">
      <h4>${esc(title)}</h4>
      ${f.mode === 'edit' ? '' : `<label class="pr-lbl" for="pr-house">${esc(t('pr.f.who'))}</label>
      <select id="pr-house" data-pr-house><option value="">${esc(t('pr.f.pick'))}</option>${options.map((h) => `<option value="${esc(h.id)}"${h.id === f.houseId ? ' selected' : ''}>${esc(ctx.isolate(h.name))}</option>`).join('')}</select>`}
      ${f.mode === 'bulk-remove' ? '' : `<div class="pr-lbl">${esc(t(many ? 'pr.f.kindsMany' : 'pr.f.kinds'))}</div>
      <div class="pr-kinds">${kinds.filter((k) => !isFin(k)).map(kindChip).join('')}</div>
      ${kinds.some(isFin) ? `<div class="pr-lbl small" data-pr-fin-lbl>${esc(t('pr.f.kindsFinish'))}</div>
      <div class="pr-kinds" data-pr-fin-kinds>${kinds.filter(isFin).map(kindChip).join('')}</div>` : ''}
      <p class="muted small">${esc(t(many ? 'pr.f.kindsManyHelp' : 'pr.f.kindsHelp'))}</p>`}
      ${S.msg ? `<p class="notice warn small" data-pr-msg>${esc(S.msg)}</p>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" data-pr-save>${esc(t(f.mode === 'bulk-remove' ? 'pr.f.remove' : f.mode === 'edit' ? 'pr.f.saveEdit' : 'pr.f.save'))}</button>
        <button type="button" class="btn btn-sm" data-pr-cancel>${esc(t('pr.f.cancel'))}</button>
      </div></div>`;
  }

  /** One product's line. `where`: the part of the page it is in («flat», «need» or «g:<group>»): a product can be in
   * «محتاجين…» and in its opened group at once, and its form opens only where it was asked for. */
  function row(p, where = 'flat') {
    const list = listOf(p.id);
    const sel = S.sel.has(p.id);
    const formHere = S.form && !String(S.form.mode).startsWith('bulk') && S.form.pid === p.id && (S.form.where || 'flat') === where;
    return `<div class="pr-row${sel ? ' sel' : ''}${list.length ? '' : ' none'}" data-pr-row="${esc(p.id)}" data-pr-key="${esc(`${where}|${p.id}`)}">
      ${ctx.edit ? `<label class="pr-c"><input type="checkbox" data-pr-tick="${esc(p.id)}"${sel ? ' checked' : ''} aria-label="${esc(t('pr.tickAria', { product: ctx.tr(p.name) }))}"></label>` : ''}
      <a class="pr-pic" href="/admin#product=${esc(p.id)}" data-pr-open="${esc(p.id)}" tabindex="-1" aria-hidden="true">${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : ''}</a>
      <div class="pr-n"><a href="/admin#product=${esc(p.id)}" data-pr-open="${esc(p.id)}"><b>${esc(ctx.tr(p.name))}</b></a>${p.sku ? ` <bdi class="na-sku" dir="ltr">${esc(p.sku)}</bdi>` : ''}
        <small>${esc(ctx.tr(((data.categories || []).find((c) => c.id === p.category) || {}).name || ''))}${SEP()}<a href="/product?id=${encodeURIComponent(p.id)}" target="_blank" rel="noopener" data-pr-site>${esc(t('pr.onSite'))} ↗</a></small></div>
      <div class="pr-l">${list.length ? list.map((x) => chip(p, x)).join('') : `<span class="pr-warn" data-pr-none>${esc(t('pr.none'))}</span>`}
        ${ctx.edit && data.houses.length ? `<button type="button" class="pr-add" data-pr-add="${esc(p.id)}">＋ ${esc(t('pr.add'))}</button>` : ''}</div>
      ${formHere ? form() : ''}
    </div>`;
  }
  const SEP = () => ' · ';
  const CHEV = '<svg class="pr-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const groupRows = (g) => g.products.map((p) => row(p, `g:${g.id}`)).join('');

  /** «محتاجين مطبعة أو ورشة» first (the first 8, then «اعرض الباقي»), then every group folded to one line. */
  function foldedList(all) {
    const f = fold(all, data.categories, (p) => listOf(p.id).length > 0);
    const need = S.more ? f.need : f.need.slice(0, NEED_FIRST);
    const needPart = f.need.length ? `<section class="pr-need" data-pr-need data-pr-key="need">
      <h3 class="pr-need-h">⚠ ${esc(t('pr.need', { n: POD.num(f.need.length) }))}</h3>
      <div class="pr-list">${need.map((p) => row(p, 'need')).join('')}</div>
      ${need.length < f.need.length ? `<button type="button" class="pr-more" data-pr-more>${esc(t('pr.more', { n: POD.num(f.need.length - need.length) }))}</button>` : ''}
    </section>` : '';
    const groups = f.groups.map((g) => {
      const open = S.open.has(g.id);
      const state = g.without ? `<span class="pr-g-st warn">${esc(POD.plural('pr.g.without', g.without))}</span>` : `<span class="pr-g-st ok">✓ ${esc(t('pr.g.ok'))}</span>`;
      return `<details class="pr-grp" data-pr-grp="${esc(g.id)}" data-pr-key="${esc(`g:${g.id}`)}"${open ? ' open' : ''}>
        <summary>${CHEV}<span class="pr-g-t"><span class="pr-g-name">${esc(ctx.tr(g.name))}</span><span class="pr-g-n">${esc(POD.plural('pr.g.products', g.products.length))}</span></span>${state}</summary>
        <div class="pr-list">${open ? groupRows(g) : ''}</div></details>`;
    }).join('');
    return `${needPart}<div class="pr-groups" data-pr-groups><h3 class="pr-groups-h">${esc(t('pr.groups', { n: POD.num(all.length) }))}</h3>${groups}</div>`;
  }

  function draw() {
    if (!box || !data) return;
    const list = shown();
    const isFolded = folded() && list.length > 0;
    const without = products().filter((p) => !listOf(p.id).length).length;
    const cats = (data.categories || []).filter((c) => products().some((p) => p.category === c.id));
    const chipBtn = (on, attrs, label, cls = '') => `<button type="button" class="na-chip${on ? ' on' : ''}${cls}" aria-pressed="${on}" ${attrs}>${esc(label)}</button>`;
    const bulk = ctx.edit && S.sel.size ? `<div class="pr-bulk" data-pr-bulk><span>${esc(t('pr.picked', { n: POD.num(S.sel.size) }))}</span>
      <button type="button" class="btn btn-primary btn-sm" data-pr-bulk-add>＋ ${esc(t('pr.bulkAdd'))}</button>
      <button type="button" class="btn btn-sm" data-pr-bulk-remove>${esc(t('pr.bulkRemove'))}</button>
      <button type="button" class="link-btn" data-pr-unpick>${esc(t('pr.unpick'))}</button></div>${S.form && String(S.form.mode).startsWith('bulk') ? form() : ''}` : '';
    box.innerHTML = `<p class="pr-lead">${t('pr.lead')}</p>
      <div class="pr-bar">
        <input type="search" class="pr-q" data-pr-q value="${esc(S.q)}" placeholder="${esc(t('pr.search'))}" aria-label="${esc(t('pr.search'))}">
        <div class="na-chips" role="group">${chipBtn(!S.cat && !S.none, 'data-pr-cat=""', t('pr.all'))}${cats.map((c) => chipBtn(S.cat === c.id, `data-pr-cat="${esc(c.id)}"`, ctx.tr(c.name))).join('')}${without ? chipBtn(S.none, 'data-pr-none-only', t('pr.withoutN', { n: POD.num(without) }), ' pr-warn-chip') : ''}</div>
      </div>
      ${isFolded ? `<p class="pr-fold-note" data-pr-fold-note>${esc(t('pr.foldNote'))}</p>` : ''}
      ${bulk}
      ${isFolded ? foldedList(list) : `<div class="pr-list">${list.length ? list.map((p) => row(p)).join('') : `<p class="muted" style="padding:12px">${esc(t('pr.noMatch'))}</p>`}</div>`}`;
    const n = document.getElementById('house-map-n');
    if (n) n.textContent = t('pr.count', { n: POD.num(products().length), none: POD.num(without) });
  }

  async function save(pid, list) {
    const r = await ctx.api(`/api/admin/product-printers/${encodeURIComponent(pid)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ printers: list }) });
    if (r && r.pending) { POD.toast(t('pr.sentForApproval')); return false; }
    data.printers = r.printers;
    if (ctx.changed) ctx.changed();
    return true;
  }
  /** Where the page is around `el` (its row, its group or section), to put it back in the same place after a redraw:
   * the page above can grow or shrink (the «اختار» bar, a product leaving «محتاجين…»). */
  function marks(el) {
    const out = [];
    for (let n = el && el.closest ? el.closest('[data-pr-key]') : null; n; n = n.parentElement ? n.parentElement.closest('[data-pr-key]') : null) out.push({ key: n.dataset.prKey, top: n.getBoundingClientRect().top });
    return out;
  }
  function restore(list) {
    if (!list.length || !box.offsetParent) return;
    for (const m of list) {
      const el = box.querySelector(`[data-pr-key="${CSS.escape(m.key)}"]`);
      if (!el) continue;
      const d = el.getBoundingClientRect().top - m.top;
      if (Math.abs(d) >= 1) window.scrollBy(0, d);
      return;
    }
  }
  /** Where a click asks for a product's form: the part of the page it was clicked in. */
  const whereOf = (el) => { const r = el.closest('[data-pr-row][data-pr-key]'); return r ? r.dataset.prKey.slice(0, r.dataset.prKey.lastIndexOf('|')) : 'flat'; };

  function openForm(f) { S.form = f; S.msg = ''; draw(); const el = box.querySelector('[data-pr-form] select, [data-pr-form] input'); if (el) el.focus({ preventScroll: true }); }

  function wire() {
    box.addEventListener('input', (e) => {
      if (e.target.matches('[data-pr-q]')) {
        S.q = e.target.value;
        const at = e.target.selectionStart;
        draw();
        const q = box.querySelector('[data-pr-q]');
        q.focus(); try { q.setSelectionRange(at, at); } catch (err) { /* fine */ }
      }
    });
    // A group opened or closed (#158): its products drawn only while it is open (so a product shows once, unless it
    // is in «محتاجين…» too), remembered across redraws. (Drawing a group already open fires this too: nothing to do.)
    box.addEventListener('toggle', (e) => {
      const det = e.target;
      if (!det.matches || !det.matches('[data-pr-grp]') || !box.contains(det)) return;
      const id = det.dataset.prGrp;
      if (det.open === S.open.has(id)) return;
      const body = det.querySelector(':scope > .pr-list');
      if (det.open) {
        S.open.add(id);
        const g = fold(products(), data.categories, () => true).groups.find((x) => x.id === id);
        body.innerHTML = g ? groupRows(g) : '';
      } else {
        S.open.delete(id);
        if (S.form && S.form.where === `g:${id}`) { S.form = null; S.msg = ''; }
        body.innerHTML = '';
      }
    }, true);
    box.addEventListener('change', (e) => {
      const tick = e.target.closest('[data-pr-tick]');
      if (tick) {
        const at = marks(tick);
        if (tick.checked) S.sel.add(tick.dataset.prTick); else S.sel.delete(tick.dataset.prTick);
        if (S.form && String(S.form.mode).startsWith('bulk') && !S.sel.size) S.form = null;
        draw();
        restore(at);
        const again = box.querySelector(`[data-pr-key="${CSS.escape(at.length ? at[0].key : '')}"] [data-pr-tick]`);
        if (again) again.focus({ preventScroll: true });
        return;
      }
      if (e.target.matches('[data-pr-house]') && S.form) S.form.houseId = e.target.value;
      if (e.target.matches('[data-pr-kind]') && S.form) { if (e.target.checked) S.form.kinds.add(e.target.value); else S.form.kinds.delete(e.target.value); }
    });
    box.addEventListener('click', async (e) => {
      if (e.target.closest('[data-pr-open]')) return click(e);
      if (e.target.closest('[data-pr-grp] > summary')) return; // (a group opens or closes by itself: the toggle above)
      const at = marks(e.target);
      try { await click(e); } finally { restore(at); }
    });
  }

  async function click(e) {
    const open = e.target.closest('[data-pr-open]');
    if (open) { e.preventDefault(); ctx.openProduct(open.dataset.prOpen); return; }
    const cat = e.target.closest('[data-pr-cat]');
    if (cat) { S.cat = cat.dataset.prCat; S.none = false; draw(); return; }
    if (e.target.closest('[data-pr-none-only]')) { S.none = !S.none; S.cat = ''; draw(); return; }
    if (e.target.closest('[data-pr-unpick]')) { S.sel.clear(); S.form = null; draw(); return; }
    if (e.target.closest('[data-pr-more]')) {
      S.more = true;
      draw();
      // (On to the first product that was behind «اعرض الباقي».)
      const next = box.querySelectorAll('[data-pr-need] [data-pr-row]')[NEED_FIRST];
      const el = next && next.querySelector('[data-pr-tick], [data-pr-add], a');
      if (el) el.focus({ preventScroll: true });
      return;
    }
    const add = e.target.closest('[data-pr-add]');
    if (add) {
      const p = products().find((x) => x.id === add.dataset.prAdd);
      return openForm({ mode: 'add', pid: p.id, where: whereOf(add), houseId: '', kinds: new Set((p.kinds || []).length === 1 ? p.kinds : []) });
    }
    const ed = e.target.closest('[data-pr-edit]');
    if (ed) {
      const [pid, hid] = ed.dataset.prEdit.split('|');
      const x = listOf(pid).find((y) => y.houseId === hid);
      return openForm({ mode: 'edit', pid, where: whereOf(ed), houseId: hid, kinds: new Set(x ? x.kinds : []) });
    }
    if (e.target.closest('[data-pr-bulk-add]')) return openForm({ mode: 'bulk-add', houseId: '', kinds: new Set() });
    if (e.target.closest('[data-pr-bulk-remove]')) return openForm({ mode: 'bulk-remove', houseId: '', kinds: new Set() });
    if (e.target.closest('[data-pr-cancel]')) { S.form = null; S.msg = ''; draw(); return; }
    const drop = e.target.closest('[data-pr-drop]');
    if (drop) {
      const [pid, hid] = drop.dataset.prDrop.split('|');
      drop.disabled = true;
      try { if (await save(pid, listOf(pid).filter((x) => x.houseId !== hid))) POD.toast(t('pr.dropped', { house: ctx.isolate(houseName(hid)) })); } catch (err) { if (!ctx.pending(err)) POD.toast(err.message, 'error'); }
      draw();
      return;
    }
    if (e.target.closest('[data-pr-save]')) {
      const f = S.form;
      if (!f.houseId) { S.msg = t('pr.f.needHouse'); draw(); return; }
      if (f.mode !== 'bulk-remove' && !f.kinds.size) { S.msg = t('pr.f.needKind'); draw(); return; }
      try {
        // (Products left out of a "for all" save are said in the same message as "Saved": two toasts in a row hid the
        // first at once. QA #153.)
        let skipped = [];
        if (f.mode === 'add' || f.mode === 'edit') {
          const list = listOf(f.pid).filter((x) => x.houseId !== f.houseId);
          const at = listOf(f.pid).findIndex((x) => x.houseId === f.houseId);
          const next = { houseId: f.houseId, kinds: [...f.kinds] };
          if (at >= 0) list.splice(at, 0, next); else list.push(next);
          if (!(await save(f.pid, list))) return;
        } else {
          const r = await ctx.api('/api/admin/product-printers', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ productIds: [...S.sel], ...(f.mode === 'bulk-add' ? { add: { houseId: f.houseId, kinds: [...f.kinds] } } : { remove: f.houseId }) }) });
          if (r && r.pending) { POD.toast(t('pr.sentForApproval')); S.form = null; draw(); return; }
          data.printers = r.printers;
          if (ctx.changed) ctx.changed();
          skipped = (r.skipped || []).map((id) => ctx.tr((products().find((p) => p.id === id) || {}).name || id));
          S.sel.clear();
        }
        // «اتحفظ. اتسابوا (مش بيتعملوا بالشغل ده): فلايرز» / "Saved. Left out (not made with that work): Flyers".
        POD.toast(skipped.length ? `${t('pr.saved')}. ${t('pr.skipped', { list: skipped.join(POD.lang === 'ar' ? '، ' : ', ') })}` : t('pr.saved'));
        S.form = null;
        S.msg = '';
        draw();
      } catch (err) {
        // (Sent to Management for approval: said already; the form closes, nothing changed yet.)
        if (ctx.pending(err)) { S.form = null; S.msg = ''; S.sel.clear(); } else S.msg = err.message;
        draw();
      }
    }
  }

  function render(el, d, c) {
    ctx = c;
    data = d;
    if (box !== el) { box = el; wire(); }
    for (const id of [...S.sel]) if (!products().some((p) => p.id === id)) S.sel.delete(id);
    draw();
  }
  window.AdminPrinters = { render, helpers: { norm, latin, fold } };
})();
