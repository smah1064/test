// All orders inside the new layout (mock-up): "open the order" opens the one-place panel; the payments line at launch.
(function () {
  const ar = (document.documentElement.lang || 'ar') !== 'en'; const T = (a, e) => (ar ? a : e);
  const rowData = (r) => ({ number: r.querySelector('td strong').textContent.trim(), name: r.children[1].querySelector('bdi').textContent.trim(), phone: (r.children[1].querySelectorAll('bdi')[1] || {}).textContent || '', total: r.children[3].textContent.trim(), imgs: [...r.querySelectorAll('.mini-items img')].map((i) => i.getAttribute('src')), eta: T('الاثنين، ٣٠ نوفمبر', 'Monday 30 November') });
  const relabel = () => document.querySelectorAll('#tab-orders .ship-toggle').forEach((b) => { if (!b.dataset.na) { b.dataset.na = '1'; b.textContent = T('افتح الطلب', 'Open the order'); } });
  relabel(); const tb = document.getElementById('orders'); if (tb) new MutationObserver(relabel).observe(tb, { childList: true, subtree: true });
  // "Open the order": the page's own order box (everything the real dashboard knows), shown as a side panel.
  let home = null;
  const close = () => { const p = document.querySelector('.na-order'); if (!p) return; const box = p.querySelector('.ship-box'); if (box && home && home.isConnected) home.appendChild(box); document.querySelectorAll('.na-order, .na-scrim').forEach((x) => x.remove()); const open = document.querySelector('#tab-orders .ship-toggle[aria-expanded="true"]'); if (open) open.click(); home = null; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#tab-orders .ship-toggle'); if (!b || b.dataset.naBusy) return;
    if (document.querySelector('.na-order')) return;
    let tries = 0; const iv = setInterval(() => {
      const box = document.querySelector('#tab-orders .ship-box'); if (!box) { if (++tries > 40) clearInterval(iv); return; } clearInterval(iv);
      home = box.parentElement; const row = document.querySelector('#tab-orders tr.order-row.open') || b.closest('tr');
      const sc = document.createElement('div'); sc.className = 'na-scrim'; const p = document.createElement('aside'); p.className = 'na-order na-real';
      const head = document.createElement('header'); head.innerHTML = '<h2>' + row.querySelector('td strong').textContent.trim() + '</h2>' + ((row.children[4].querySelector('.order-state') || {}).innerHTML || '') + '<button type="button" class="btn btn-sm x" aria-label="' + T('إغلاق', 'Close') + '">✕</button>';
      p.appendChild(head); p.appendChild(box); document.body.append(sc, p);
      sc.addEventListener('click', close); head.querySelector('.x').addEventListener('click', close);
    }, 100);
  }, true);
  window.__naPayline = function () {
    const f = document.getElementById('order-filters'); if (!f || document.querySelector('.na-payline')) return;
    const d = document.createElement('div'); d.className = 'na-payline';
    d.innerHTML = '<span><b>' + T('الدفع:', 'Payments:') + '</b> ' + T('تحويل واحد مستني مراجعتك · طلبين مستنيين الدفع', '1 transfer to check · 2 orders waiting for payment') + '</span><button type="button" class="btn btn-sm">' + T('ورّيني التحويلات', 'Show the transfers') + '</button>';
    f.parentNode.insertBefore(d, f);
  };
})();
