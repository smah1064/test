// Designer H (#337): the check card with the remake band, shared by r16, r17 and r18's background. Runs in the page.
// a: { T (words), pays: 'house'|'us', src: 'customer'|'check', nth: 0|n, reason, intro, qty: n }
const INTRO = { ar: 'افحص كل قطعة: السليمة تروح للتغليف، واللي فيها مشكلة تتعاد.', en: 'Check each piece: the good ones go to packing, and one with a problem is made again.' }; // q.help.back (ux-spec 10.10)
function applyBand(a) {
  const T = a.T; const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]); const num = POD.num;
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const row = document.querySelector('.queue-row.is-making');
  const pays = a.pays === 'house' ? fill(T.paysHouse, { house: '<bdi>Cairo Print House</bdi>' }) : T.paysUs; // a label, never an amount
  const pill = 'class="pill" style="background:var(--tone-info-bg);color:var(--tone-info-ink);white-space:normal;max-width:100%;overflow-wrap:anywhere;line-height:1.4"';
  const band = document.createElement('div'); band.className = 'na-note'; band.setAttribute('role', 'note'); band.style.cssText = 'display:grid;gap:6px;margin:8px 0 4px;max-width:560px';
  band.innerHTML = `<div style="font-weight:700;color:var(--ink);line-height:1.4">${esc(T.check)}</div><div style="color:var(--ink);line-height:1.5"><bdi>${esc(fill(T.line, { n: num(1) }))}</bdi></div>`
    + `<div style="color:var(--ink-2);line-height:1.5;overflow-wrap:anywhere">${fill(esc(T.why), { reason: '<bdi dir="auto">' + esc(a.reason) + '</bdi>' })}</div>`
    + `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px"><span ${pill}>${pays}</span><span ${pill}>${esc(a.src === 'customer' ? T.srcCustomer : T.srcCheck)}</span>${a.nth ? `<span ${pill}>${esc(fill(T.nth, { n: num(a.nth) }))}</span>` : ''}</div>`;
  row.querySelector('.job-lines').after(band);
  // the order line no longer says «٢٣ قطعة» (the muted «من أصل ٢٣ قطعة» says it once)
  const qp = row.querySelector('.jl-order .qty-pieces'); if (qp) { const sep = qp.previousElementSibling; if (sep && sep.classList.contains('jl-sep')) sep.remove(); qp.remove(); }
  const sum = row.querySelector('.qty-sum');
  sum.querySelectorAll('.qty-grp').forEach((g) => {
    const dot = g.querySelector('.qty-dot'); if (!/1f2023/i.test(dot.getAttribute('style'))) { g.remove(); return; }
    g.querySelectorAll('.qty-chip').forEach((c) => { if (!/^M×/.test(c.textContent.trim())) c.remove(); });
    g.querySelectorAll('.qty-chip > span b').forEach((x) => { x.textContent = num(1); });
  });
  const of = document.createElement('p'); of.className = 'muted small'; of.style.margin = '2px 0 0'; of.textContent = fill(T.ofTotal, { pieces: fill(T.pieces, { n: num(23) }) });
  sum.after(of);
  // the section's intro: q.help.back
  let h = row.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling;
  if (!h && row.parentElement) { h = row.parentElement.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; }
  const intro = h && h.nextElementSibling; if (intro && intro.tagName === 'P') intro.textContent = a.intro;
}
module.exports = { applyBand, INTRO };
