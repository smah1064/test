(() => {
  const { scene, IMG } = window.__MOCK;
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; };
  const h1 = [...document.querySelectorAll('h1, h2')].find((x) => /فاتورة شراء جديدة/.test(x.textContent));
  const card = h1 && h1.nextElementSibling;
  const CAM = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  if (scene === 'entry') {
    card.insertAdjacentElement('beforebegin', el(`<div class="bs-entry"><button class="btn btn-primary" type="button">${CAM}<span>صوّر الفاتورة</span></button><div class="bs-row"><button class="btn" type="button">ارفع صورة أو PDF</button></div><small>هنقرا المورد والأصناف والأسعار من الصورة، وإنت تراجع قبل ما تحفظ.</small></div>`));
  }
  if (scene === 'sheet') {
    document.body.appendChild(el(`<div class="bs-sheet" role="dialog" aria-label="صورة الفاتورة"><div class="in"><h3>صورة الفاتورة <button type="button" aria-label="إغلاق">✕</button></h3><img alt="" src="${IMG}"><div class="bs-row"><button class="btn" type="button">↻ لفّ</button><button class="btn" type="button">صوّرها تاني</button><button class="btn" type="button">+ صفحة تانية</button></div><button class="btn btn-primary" type="button">اقرا الفاتورة</button><small>الصورة بتتحفظ مع الفاتورة، وتقدر ترجعلها من كشف الحساب.</small></div></div>`));
  }
  if (scene === 'filled' || scene === 'filled-phone') {
    card.insertAdjacentElement('beforebegin', el(`<div class="bs-banner" role="status"><span>✓</span><span class="bs-sp"><b>اتملت من صورة الفاتورة.</b> راجع كل خانة قبل ما تحفظ: الخانات الصفرا محتاجة تتأكد منها.</span><button type="button">صوّرها تاني</button></div>`));
    for (const n of ['partyId', 'date', 'line-0-mat', 'line-0-text', 'line-0-qty', 'line-0-price', 'line-1-text', 'line-1-mat']) { const e = document.querySelector(`[name="${n}"]`); if (e) e.classList.add('bs-ai'); }
    const no = document.querySelector('[data-b="no"]'); if (no) no.classList.add('bs-ai');
    for (const n of ['line-1-qty', 'line-1-price']) { const e = document.querySelector(`[name="${n}"]`); if (e) e.classList.add('bs-check'); }
    const q = document.querySelector('[name="line-1-qty"]'); if (q) q.insertAdjacentElement('afterend', el('<span class="bs-note">بخط اليد: اتأكد</span>'));
    const u = document.querySelectorAll('[data-l="unit"]'); u.forEach((x) => x.classList.add('bs-ai'));
    const totLabel = [...document.querySelectorAll('*')].find((x) => x.children.length === 0 && /إجمالي الفاتورة/.test(x.textContent));
    if (totLabel) { const row = totLabel.parentElement; row.insertAdjacentElement('afterend', el('<p class="bs-total">✓ مطابق لإجمالي الصورة: ٤٬٦٢٠ ج.م.</p>')); }
    const big = scene === 'filled';
    card.insertAdjacentElement('beforebegin', el(`<div class="bs-thumb" style="display:flex;gap:14px;align-items:center;margin:0 0 12px;padding:10px;background:#fff;border:1px solid #e3e6ec;border-radius:12px"><img alt="" src="${IMG}" style="width:${big ? 190 : 84}px;height:${big ? 150 : 66}px;object-fit:cover;border-radius:8px;border:1px solid #e3e6ec;flex:none"><div style="display:grid;gap:4px;font-size:${big ? 14 : 13.5}px;color:#4a5160;line-height:1.5"><b style="color:#171a21">صورة الفاتورة</b><span>اضغط عليها تكبّر وتقارنها بالخانات جنبها.</span>${big ? '<span>اتقرا منها: المورد، رقم ١٢٨٧، التاريخ، سطرين، الإجمالي، و«آجل ٣٠ يوم».</span>' : ''}</div></div>`));
  }
})();
