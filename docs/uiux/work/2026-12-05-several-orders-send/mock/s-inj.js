// New words, word for word from ux-spec.md (section "The design"); kept words come from the page (POD.t)
const NEW = {
  ar: { two: 'طلبين: ', few: (n) => `${n} طلبات: `, earliest: (d, o) => `أقرب معاد للعميل: ${d} <span style="white-space:nowrap">(طلب <bdi class="na-sku">${o}</bdi>)</span>`, afterOrder: (o, d) => `المعاد ده بعد ما لازم طلب <bdi class="na-sku">${o}</bdi> يوصل للعميل (${d}).`, from2: 'من طلبين: ', sep: '، ' },
  en: { two: '2 orders: ', few: (n) => `${n} orders: `, earliest: (d, o) => `The earliest the customer needs it: ${d} <span style="white-space:nowrap">(order <bdi class="na-sku">${o}</bdi>)</span>`, afterOrder: (o, d) => `This day is after order <bdi class="na-sku">${o}</bdi> must reach the customer (${d}).`, from2: 'From 2 orders: ', sep: ' · ' },
};
// runs in the page: restructures the real panel into the proposed one. cfg: {orders:[{no, n, express, day, rows:[i]}], sub:'list'|'count', lang}
function inject(cfg) {
  const L = cfg.N; const panel = document.querySelector('.na-panel');
  const rows = [...panel.querySelectorAll('.q-pick-row')];
  const noOf = (r) => (r.querySelector('.na-sku') || {}).textContent;
  const byNo = {}; rows.forEach((r) => { byNo[noOf(r)] = r; });
  const idNo = {}; rows.forEach((r) => { idNo[r.dataset.pickRow] = noOf(r); });
  // 1. the sub line
  const sub = panel.querySelector('.na-job-sub > span');
  const list = cfg.orders.map((o) => `<bdi>${o.no}</bdi>`).join(L.sep);
  if (cfg.sub === 'count') sub.innerHTML = POD.plural('q.orders', cfg.orders.length);
  else sub.innerHTML = (cfg.orders.length === 2 ? L.two : L.few(POD.num(cfg.orders.length))) + list;
  // 2. the list: one list per order under a heading line
  const card = rows[0].closest('.na-card'); const wrap = rows[0].parentElement; const holder = document.createElement('div');
  cfg.orders.forEach((o, k) => {
    rows.length; const g = document.createElement('div'); if (k) g.style.marginTop = '10px';
    const pcs = POD.plural('wh.ws.pc', o.n);
    const tag = o.express ? ` <span class="na-tag amber">${POD.t('admin.expressBy', { date: POD.day(o.express) })}</span>` : '';
    const blk = cfg.sub === 'count'; // four headings: the count, then the day or the tag on its own line, the same for every order
    const dayTxt = !o.express && o.day ? (blk ? `<span class="muted" style="display:block">${POD.t('houses.custDay', { date: POD.day(o.day) })}</span>` : ` · ${POD.t('houses.custDay', { date: POD.day(o.day) })}`) : '';
    const tag2 = o.express ? (blk ? `<span style="display:block"><span class="na-tag amber">${POD.t('admin.expressBy', { date: POD.day(o.express) })}</span></span>` : tag) : '';
    g.innerHTML = `<p class="q-pick-fh"><bdi class="na-sku">${o.no}</bdi> <span class="muted">· ${pcs}${blk ? '' : dayTxt}</span>${blk ? dayTxt : ''}${tag2}</p><div class="na-list"></div>`;
    const ol = g.querySelector('.na-list');
    o.rows.forEach((i) => { const r = typeof i === 'string' ? byNo[i] : byNo[i.clone].cloneNode(true); const s = r.querySelector('.na-sku'); if (s) s.remove(); ol.appendChild(r); });
    holder.appendChild(g);
  });
  wrap.replaceWith(holder);
  // 3. file groups: the order number first
  panel.querySelectorAll('.q-pick-files').forEach((f) => { const p = f.querySelector('p.q-pick-fh'); p.insertAdjacentHTML('afterbegin', `<bdi class="na-sku">${idNo[f.dataset.pickFiles]}</bdi> `); });
  // 4. ruling 6: everything below in ascending order number (file groups, slip rows)
  const sortIn = (els, keyOf) => { if (els.length < 2) return; const par = els[0].parentNode; const after = els[els.length - 1].nextSibling; els.slice().sort((a, b) => keyOf(a).localeCompare(keyOf(b))).forEach((e) => par.insertBefore(e, after)); };
  const key = (e) => ((e.textContent.match(/POD-\d+/) || [''])[0]);
  sortIn([...panel.querySelectorAll('.q-pick-files')], key);
  panel.querySelectorAll('table.whs-t tbody').forEach((tb) => sortIn([...tb.querySelectorAll('tr')].filter((r) => /POD-\d+/.test((r.cells[0] || {}).textContent || '')), key));
}
const run = (p, cfg, lang) => p.evaluate(`(${inject.toString()})(${JSON.stringify(Object.assign({}, cfg, { N: NEW[lang] }))})`);
const setDue = (p, d) => p.evaluate(`(function(){var e=document.getElementById('pick-due'); e.value=${JSON.stringify(d)}; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));})()`).then(() => p.waitForTimeout(700));
const panelTop = (p) => p.evaluate(() => { const b = document.querySelector('.na-panel-body'); if (b) b.scrollTop = 0; });
const O2 = (a, b2) => [Object.assign({ no: 'POD-1029', n: 1, rows: ['POD-1029'] }, a), Object.assign({ no: 'POD-1030', n: 1, rows: ['POD-1030'] }, b2)];

module.exports = { NEW, inject, run, setDue, panelTop, O2 };
