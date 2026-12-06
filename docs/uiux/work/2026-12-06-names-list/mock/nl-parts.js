// nl- lot (#344): markup of the names panel (only the parts ds.md defines), as strings. Words come from nl-words.js by key.
const W = require('./nl-words.js');
const used = new Set();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AR = '٠١٢٣٤٥٦٧٨٩';
const num = (n) => (typeof n === 'number' && n >= 1000 ? n.toLocaleString('en-US').replace(/,/g, '٬') : String(n)).replace(/\d/g, (d) => AR[d]);          // POD.num in the Arabic page (thousands mark ٬ as the site prints it)
const w = (k) => { if (!(k in W)) throw new Error('missing word ' + k); used.add(k); return W[k]; };
const fill = (k, v = {}) => esc(w(k)).replace(/\{(\w+)\}/g, (m, x) => (x in v ? v[x] : m));
const bdi = (s) => `<bdi dir="auto">${esc(s)}</bdi>`;
const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
const names = (n) => fill(n === 1 ? 'buy.names.one' : n === 2 ? 'buy.names.two' : n % 100 >= 3 && n % 100 <= 10 ? 'buy.names.few' : 'buy.names.many', { n: num(n) });
const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

const tabs = (active = 'paste') => `<div class="side-tabs nl-tabs" role="tablist"><button class="side-tab${active === 'paste' ? ' active' : ''}" role="tab" aria-selected="${active === 'paste'}" type="button">${esc(w('merge.tab.paste'))}</button><button class="side-tab${active === 'file' ? ' active' : ''}" role="tab" aria-selected="${active === 'file'}" type="button">${esc(w('merge.tab.file'))}</button></div>`;

// the box area: label, box, live count, the button, (reason when greyed), help
function boxArea({ update = false, text = '', rows = 3, focus = false, count = null, off = false, help = true, hint = true, extra = '', scrollEnd = false, id = 'nl-box' }) {
  const n = count;
  return `${tabs('paste')}
  <div class="field"><label for="${id}">${esc(w('merge.paste.label'))}</label>
  <textarea id="${id}" dir="auto" rows="${rows}" ${hint ? `placeholder="${esc(w('merge.paste.hint'))}"` : ''} aria-describedby="${id}-c"${focus ? ' class="is-focus"' : ''}>${esc(text)}</textarea>
  <p class="nl-count" id="${id}-c" aria-live="polite">${n ? `<strong>${names(n)}</strong>` : ''}</p></div>
  ${extra}
  <button class="btn btn-primary btn-block nl-use" type="button"${off || update ? ` disabled aria-disabled="true" aria-describedby="${update ? 'nl-same' : 'nl-none'}"` : ''}>${esc(w(update ? 'merge.paste.update' : 'merge.paste.use'))}</button>
  ${off ? `<p class="nl-reason" id="nl-none">${esc(w('merge.paste.none'))}</p>` : ''}${update ? `<p class="nl-reason" id="nl-same">${esc(w('merge.paste.same'))}</p>` : ''}
  ${help ? `<p class="nl-help">${esc(w('merge.paste.help'))}</p>` : ''}`;
}

// M1: one row. cells = [name] or [name, table]; sel shows the remove button on phones; desk shows it always
function row({ i, cells, sel = false, small = false, desk = false, name1 }) {
  const cs = cells.length > 1 ? cells.map((c) => `<span class="nl-cell">${bdi(c)}</span>`).join('') : `<span class="nl-name">${bdi(cells[0])}</span>`;
  const rm = sel || desk ? `<button class="nl-rm" type="button" aria-label="${esc(w('merge.name.removeRow').replace('{i}', num(i + 1)).replace('{name}', cells[0]))}">${TRASH}</button>` : '';
  return `<li class="nl-row${sel ? ' sel' : ''}" data-row="${i}"><button class="nl-pick" type="button"${sel ? ' aria-current="true"' : ''}><span class="nl-n">${num(i + 1)}</span>${cs}${small ? `<span class="pill">${esc(w('merge.long.mark'))}</span>` : ''}</button>${rm}</li>`;
}
const rowLinks = (arr, nm) => arr.map((i) => `<button class="link-btn" type="button" aria-label="${esc(w('merge.rowLink').replace('{i}', num(i + 1)).replace('{name}', nm ? nm[i] : ''))}">${num(i + 1)}</button>`).join('، ');

// the preview strip (today's .merge-nav)
function previewBlock({ i, n, label, on = true }) {
  return `<div class="field nl-prev"><label>${esc(w('merge.preview'))}</label>
   <div class="merge-nav"><button class="btn btn-sm" type="button" aria-label="${esc(w('merge.prev'))}">‹</button>
   <button class="btn btn-sm${on ? ' active' : ''}" type="button">${on ? fill('merge.row', { i: num(i + 1), n: num(n), v: esc(label) }) : esc(w('merge.showNames'))}</button>
   <button class="btn btn-sm" type="button" aria-label="${esc(w('merge.next'))}">›</button></div>
   ${on ? `<button class="btn btn-sm btn-block" style="margin-top:6px" type="button">${esc(w('merge.backToEdit'))}</button>` : ''}</div>`;
}
const chips = (cols, unusedIdx = -1) => `<div class="field"><label>${esc(w('merge.insert'))}</label><div class="chips nl-chips">${cols.map((c, i) => `<button class="chip" type="button"><bdi dir="auto">{${esc(c)}}</bdi></button>`).join('')}</div><p class="muted small" style="margin:6px 0 0;line-height:1.5">${fill('merge.insertHelp', { field: ltr('{' + cols[0] + '}') })}</p></div>`;

// the numbering block (step 2)
function numBlock({ state, first = 1, count = 25, pad = 2, digits = 'ar', what = 'كارت', c = 100 }) {
  if (state === 'greyed') {
    return `<div class="nl-numrow" style="margin-top:14px"><button class="btn btn-primary btn-block" type="button" disabled aria-disabled="true" aria-describedby="nl-numno" style="min-height:48px">${esc(w('merge.num.title'))}</button><p class="nl-reason" id="nl-numno">${fill('merge.num.no', { c: num(c), what })}</p></div>`;
  }
  const D = (n) => (digits === 'ar' ? num(n) : String(n));
  const padN = (n) => String(n).padStart(pad, '0');
  const f = D(padN(first)).replace(/^/, ''); const l = D(padN(first + count - 1));
  const inp = (id, label, v) => `<div class="field"><label for="${id}">${esc(label)}</label><input id="${id}" type="text" inputmode="numeric" dir="ltr" value="${esc(v)}" autocomplete="off"></div>`;
  return `<div class="nl-num" data-nl-anchor="num"><h4>${esc(w('merge.num.title'))}</h4>
   <div class="grid-2">${inp('nl-from', w('merge.num.from'), num(first))}${inp('nl-count', w('merge.num.count'), num(count))}</div>
   <div class="grid-2"><div class="field"><label>${esc(w('merge.num.digits'))}</label><div class="btn-group" role="group"><button class="btn${digits === 'ar' ? ' active' : ''}" type="button" aria-pressed="${digits === 'ar'}">${esc(w('merge.num.digits.ar'))}</button><button class="btn${digits === 'en' ? ' active' : ''}" type="button" aria-pressed="${digits === 'en'}">${esc(w('merge.num.digits.en'))}</button></div></div>${inp('nl-pad', w('merge.num.pad'), num(pad))}</div>
   <p class="res" role="status">${fill('merge.num.result', { first: ltr(f), last: ltr(l) })}</p>
   <button class="btn btn-primary btn-sm btn-block" type="button" style="min-height:48px">${esc(w('merge.num.add'))}</button></div>`;
}

module.exports = { used, esc, num, w, fill, bdi, ltr, names, row, rowLinks, previewBlock, chips, boxArea, tabs, numBlock, TRASH };
