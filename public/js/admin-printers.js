/* «مين يطبع كل منتج»: several printers / workshops per product (Management, 1 Dec 2026, #143; the approved pictures with
 * each product's photo beside its name and a link to its page). Each product has its own list; each place in it is
 * marked with the kinds of work it does for that product. Tick several products to add or remove a place for all of
 * them at once. admin.js calls AdminPrinters.render(box, data, ctx) with the /api/admin/houses answer. */
(() => {
  const S = { q: '', cat: '', none: false, sel: new Set(), form: null, msg: '' };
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

  function chip(p, x) {
    const label = `${houseName(x.houseId)}: ${x.kinds.map(kindName).join('، ')}`;
    return `<span class="pr-p" data-pr-chip="${esc(p.id)}|${esc(x.houseId)}">
      <button type="button" class="pr-p-main" data-pr-edit="${esc(p.id)}|${esc(x.houseId)}" ${ctx.edit ? '' : 'disabled'} aria-label="${esc(t('pr.editAria', { what: label }))}"><b>${esc(ctx.isolate(houseName(x.houseId)))}</b>${x.kinds.map((k) => `<span class="pr-k">${esc(kindName(k))}</span>`).join('')}</button>
      ${ctx.edit ? `<button type="button" class="pr-x" data-pr-drop="${esc(p.id)}|${esc(x.houseId)}" aria-label="${esc(t('pr.dropAria', { what: label }))}">✕</button>` : ''}</span>`;
  }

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
      <div class="pr-kinds">${kinds.map((k) => `<label class="check-chip"><input type="checkbox" data-pr-kind value="${esc(k)}"${f.kinds.has(k) ? ' checked' : ''}> ${esc(kindName(k))}</label>`).join('')}</div>
      <p class="muted small">${esc(t(many ? 'pr.f.kindsManyHelp' : 'pr.f.kindsHelp'))}</p>`}
      ${S.msg ? `<p class="notice warn small" data-pr-msg>${esc(S.msg)}</p>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary btn-sm" data-pr-save>${esc(t(f.mode === 'bulk-remove' ? 'pr.f.remove' : f.mode === 'edit' ? 'pr.f.saveEdit' : 'pr.f.save'))}</button>
        <button type="button" class="btn btn-sm" data-pr-cancel>${esc(t('pr.f.cancel'))}</button>
      </div></div>`;
  }

  function row(p) {
    const list = listOf(p.id);
    const sel = S.sel.has(p.id);
    const formHere = S.form && !String(S.form.mode).startsWith('bulk') && S.form.pid === p.id;
    return `<div class="pr-row${sel ? ' sel' : ''}${list.length ? '' : ' none'}" data-pr-row="${esc(p.id)}">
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

  function draw() {
    if (!box || !data) return;
    const list = shown();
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
      ${bulk}
      <div class="pr-list">${list.length ? list.map(row).join('') : `<p class="muted" style="padding:12px">${esc(t('pr.noMatch'))}</p>`}</div>`;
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
    box.addEventListener('change', (e) => {
      const tick = e.target.closest('[data-pr-tick]');
      if (tick) { if (tick.checked) S.sel.add(tick.dataset.prTick); else S.sel.delete(tick.dataset.prTick); if (S.form && String(S.form.mode).startsWith('bulk') && !S.sel.size) S.form = null; draw(); return; }
      if (e.target.matches('[data-pr-house]') && S.form) S.form.houseId = e.target.value;
      if (e.target.matches('[data-pr-kind]') && S.form) { if (e.target.checked) S.form.kinds.add(e.target.value); else S.form.kinds.delete(e.target.value); }
    });
    box.addEventListener('click', async (e) => {
      const open = e.target.closest('[data-pr-open]');
      if (open) { e.preventDefault(); ctx.openProduct(open.dataset.prOpen); return; }
      const cat = e.target.closest('[data-pr-cat]');
      if (cat) { S.cat = cat.dataset.prCat; S.none = false; draw(); return; }
      if (e.target.closest('[data-pr-none-only]')) { S.none = !S.none; S.cat = ''; draw(); return; }
      if (e.target.closest('[data-pr-unpick]')) { S.sel.clear(); S.form = null; draw(); return; }
      const add = e.target.closest('[data-pr-add]');
      if (add) {
        const p = products().find((x) => x.id === add.dataset.prAdd);
        return openForm({ mode: 'add', pid: p.id, houseId: '', kinds: new Set((p.kinds || []).length === 1 ? p.kinds : []) });
      }
      const ed = e.target.closest('[data-pr-edit]');
      if (ed) {
        const [pid, hid] = ed.dataset.prEdit.split('|');
        const x = listOf(pid).find((y) => y.houseId === hid);
        return openForm({ mode: 'edit', pid, houseId: hid, kinds: new Set(x ? x.kinds : []) });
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
    });
  }

  function render(el, d, c) {
    ctx = c;
    data = d;
    if (box !== el) { box = el; wire(); }
    for (const id of [...S.sel]) if (!products().some((p) => p.id === id)) S.sel.delete(id);
    draw();
  }
  window.AdminPrinters = { render, helpers: { norm, latin } };
})();
