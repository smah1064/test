/*
 * Admin → Ready designs → Fonts (#351, Management 5 Dec 2026; the approved picture: docs/designs/351-352/b5).
 * The fonts the team added (GET /api/admin/fonts), and «ضيف خط»: a TTF / OTF / WOFF2 file, its Arabic and English names,
 * the languages it writes and the licence tick (POST /api/admin/fonts?…, the file as the body). Management adds at once;
 * a Catalogue member's font waits in «الموافقات» (the server answers 202). Added fonts join the editor for every customer.
 * admin-library.js calls AdminFonts.show(h) when the Ready designs tab loads, and onLang() on a language switch.
 * Everything lives in #lib-fonts.
 */
window.AdminFonts = (() => {
  const { t, esc } = POD;
  const $ = (id) => document.getElementById(id);
  const MAX = 10 * 2 ** 20;
  let H = null;
  let data = null;
  const S = { open: false, file: null, msg: '', bad: false, busy: false, nameAr: '', nameEn: '', ar: false, en: true, licence: false };
  const root = () => $('lib-fonts');

  const scriptsWord = (f) => (f.scripts || []).length > 1 ? t('fo.both') : (f.scripts || [])[0] === 'ar' ? t('fo.ar') : t('fo.en');
  /** The added fonts' own faces, so each row shows its letters (approved fonts only: the public stylesheet). */
  function loadFaces() {
    if (document.querySelector('link[data-custom-fonts]')) document.querySelector('link[data-custom-fonts]').remove();
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = `/fonts/custom.css?v=${Date.now()}`;
    l.setAttribute('data-custom-fonts', '');
    document.head.appendChild(l);
  }
  function rowHtml(f) {
    const edit = H && H.can('library.edit');
    return `<tr data-font="${esc(f.id)}">
        <td><b dir="ltr">${esc(f.family)}</b>${f.nameAr ? ` <span class="muted">${esc(f.nameAr)}</span>` : ''}
          <div class="fo-sample" style="font-family:'${esc(f.family).replace(/'/g, '')}';font-weight:${Number(f.weight) || 400}${f.italic ? ';font-style:italic' : ''}" dir="auto">${esc(t('fo.sample'))}</div>
          <div class="muted small">${esc(t('fo.weight', { w: POD.num(f.weight) }))}${f.italic ? `${esc(POD.sep())}${esc(t('fo.italic'))}` : ''}</div></td>
        <td>${esc(scriptsWord(f))}</td>
        <td><span class="na-tag green">${esc(t('fo.inEditor'))}</span>${edit ? ` <button type="button" class="btn btn-sm" data-font-remove="${esc(f.id)}">${esc(t('fo.remove'))}</button>` : ''}</td>
      </tr>`;
  }
  function formHtml() {
    const owner = H && H.access && H.access() && (H.access().role === 'owner' || (H.access().roles || []).includes('owner'));
    return `<form class="na-card fo-form" data-font-form novalidate aria-labelledby="fo-add-title">
        <h3 id="fo-add-title">${esc(t('fo.addTitle'))}</h3>
        <div class="fo-field"><span class="fo-lbl">${esc(t('fo.file'))}</span>
          <div class="fo-file"><input type="file" id="fo-file" class="up-sr" accept=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2" tabindex="-1" aria-hidden="true">
            <button type="button" class="btn" data-font-choose>${esc(t('fo.choose'))}</button>
            <bdi class="small" dir="ltr">${esc(S.file ? S.file.name : '')}</bdi></div>
          <p class="muted small">${esc(t('fo.fileHelp'))}</p></div>
        <div class="two">
          <label><span>${esc(t('fo.nameAr'))}</span><input type="text" data-font-name="ar" dir="rtl" maxlength="40" value="${esc(S.nameAr)}"></label>
          <label><span>${esc(t('fo.nameEn'))}</span><input type="text" data-font-name="en" dir="ltr" lang="en" maxlength="40" value="${esc(S.nameEn)}"><small class="muted">${esc(t('fo.nameEnHelp'))}</small></label>
        </div>
        <fieldset class="fo-scripts"><legend>${esc(t('fo.writes'))}</legend>
          <label class="check-chip"><input type="checkbox" data-font-script="ar" ${S.ar ? 'checked' : ''}> ${esc(t('fo.ar'))}</label>
          <label class="check-chip"><input type="checkbox" data-font-script="en" ${S.en ? 'checked' : ''}> ${esc(t('fo.en'))}</label>
        </fieldset>
        <label class="check fo-licence"><input type="checkbox" data-font-licence ${S.licence ? 'checked' : ''}> <span><b>${esc(t('fo.licence'))}</b></span></label>
        <p class="na-note ok small">${esc(t('fo.after'))}</p>
        ${S.msg ? `<p class="na-note ${S.bad ? 'bad' : 'ok'}" role="${S.bad ? 'alert' : 'status'}">${esc(S.msg)}</p>` : ''}
        <div class="tl-form-acts">
          <button type="submit" class="btn btn-primary" ${S.busy ? 'disabled' : ''}>${esc(t(owner ? 'fo.save' : 'fo.send'))}</button>
          <button type="button" class="btn" data-font-cancel>${esc(t('fo.cancel'))}</button>
        </div>
      </form>`;
  }
  function render() {
    const el = root();
    if (!el) return;
    if (!data) { el.innerHTML = ''; return; }
    const edit = H && H.can('library.edit');
    const n = (data.siteFamilies || 0) + new Set(data.fonts.map((f) => f.family)).size;
    el.innerHTML = `<section class="na-card fo-card" aria-labelledby="fo-title">
        <div class="fo-head"><h2 id="fo-title">${esc(t('fo.title', { n: POD.num(n) }))}</h2>
          ${edit && !S.open ? `<button type="button" class="btn btn-primary" data-font-add>＋ ${esc(t('fo.add'))}</button>` : ''}</div>
        <p class="muted small">${esc(t('fo.help'))}</p>
        ${S.msg && !S.open ? `<p class="na-note ${S.bad ? 'bad' : 'ok'}" role="status">${esc(S.msg)}</p>` : ''}
        <div class="fo-table-wrap"><table class="fo-table">
          <thead><tr><th>${esc(t('fo.colFont'))}</th><th>${esc(t('fo.colScripts'))}</th><th>${esc(t('fo.colState'))}</th></tr></thead>
          <tbody>
            ${data.waiting.map((w) => `<tr data-font-waiting><td><b dir="ltr">${esc(w.nameEn)}</b>${w.nameAr ? ` <span class="muted">${esc(w.nameAr)}</span>` : ''}</td><td></td><td><span class="na-tag amber">${esc(t('fo.waiting'))}</span></td></tr>`).join('')}
            ${data.fonts.map(rowHtml).join('')}
            ${!data.fonts.length && !data.waiting.length ? `<tr><td colspan="3" class="muted">${esc(t('fo.none'))}</td></tr>` : ''}
            <tr><td colspan="3" class="muted small">${esc(t('fo.builtIn', { n: POD.num(data.siteFamilies || 0) }))}</td></tr>
          </tbody>
        </table></div>
        ${S.open ? formHtml() : ''}
      </section>`;
  }
  async function load() {
    data = await H.api('/api/admin/fonts');
    loadFaces();
    render();
  }
  async function submit() {
    if (!S.file) return say(t('fo.pickFile'), true);
    if (!S.ar && !S.en) return say(t('fo.pickScript'), true);
    if (S.file.size > MAX) return say(t('fo.fileHelp'), true);
    S.busy = true;
    render();
    const q = new URLSearchParams({ nameEn: S.nameEn.trim(), nameAr: S.nameAr.trim(), scripts: [S.ar && 'ar', S.en && 'en'].filter(Boolean).join(','), licence: S.licence ? '1' : '0', file: S.file.name });
    try {
      const r = await H.api(`/api/admin/fonts?${q}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: S.file });
      Object.assign(S, { open: false, file: null, nameAr: '', nameEn: '', licence: false, busy: false, msg: t('fo.added', { name: r.font.family }), bad: false });
      await load();
    } catch (e) {
      S.busy = false;
      if (H.sentForApproval && H.sentForApproval(e)) {
        Object.assign(S, { open: false, file: null, nameAr: '', nameEn: '', licence: false, msg: t('fo.sent'), bad: false });
        return load();
      }
      say(e.message, true);
    }
  }
  function say(text, bad = false) {
    S.msg = text;
    S.bad = bad;
    render();
  }
  async function remove(id) {
    const f = data.fonts.find((x) => x.id === id);
    if (!f) return;
    const yes = H.ask ? Boolean(await H.ask({ title: t('fo.removeAsk', { name: f.family }), note: t('fo.removeSub'), fields: [], ok: t('fo.remove'), danger: true })) : window.confirm(t('fo.removeAsk', { name: f.family }));
    if (!yes) return;
    try {
      await H.api(`/api/admin/fonts/${encodeURIComponent(id)}`, { method: 'DELETE' });
      S.msg = '';
      await load();
    } catch (e) {
      if (H.sentForApproval && H.sentForApproval(e)) return say(t('fo.sent'));
      say(e.message, true);
    }
  }
  function wire() {
    const el = root();
    if (!el || el.dataset.wired) return;
    el.dataset.wired = '1';
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-font-add')) { Object.assign(S, { open: true, msg: '' }); render(); const f = el.querySelector('[data-font-form]'); if (f) f.scrollIntoView({ block: 'nearest' }); }
      else if (b.hasAttribute('data-font-cancel')) { Object.assign(S, { open: false, file: null, msg: '' }); render(); }
      else if (b.hasAttribute('data-font-choose')) $('fo-file').click();
      else if (b.dataset.fontRemove) remove(b.dataset.fontRemove);
    });
    el.addEventListener('change', (e) => {
      const x = e.target;
      if (x.id === 'fo-file') { S.file = x.files && x.files[0] ? x.files[0] : null; if (S.file && !S.nameEn) S.nameEn = S.file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 40); render(); }
      else if (x.dataset.fontScript) S[x.dataset.fontScript] = x.checked;
      else if (x.hasAttribute('data-font-licence')) S.licence = x.checked;
    });
    el.addEventListener('input', (e) => {
      const x = e.target;
      if (x.dataset.fontName === 'ar') S.nameAr = x.value;
      else if (x.dataset.fontName === 'en') S.nameEn = x.value;
    });
    el.addEventListener('submit', (e) => { if (e.target.matches('[data-font-form]')) { e.preventDefault(); submit(); } });
  }
  return {
    async show(h) {
      H = h;
      wire();
      await load();
    },
    onLang() { render(); },
    reset() { data = null; Object.assign(S, { open: false, file: null, msg: '' }); render(); },
  };
})();
