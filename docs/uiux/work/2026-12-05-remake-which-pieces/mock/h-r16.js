// r16 (first remake, house pays) and r17 (second remake, «علينا إحنا»): the check card with the remake band.
const L = require('./h-lib.js'); const { W } = require('./h-inj.js'); const fs = require('fs');
const CSS = '';
const which = process.argv[2]; // r16 | r17
const R17 = { ar: 'الطباعة باهتة على الصدر', en: 'Print is faint on the chest' };
const cases = which === 'r16' ? [['ar', 360], ['en', 360], ['ar', 1366], ['en', 1366]] : [['en', 1366], ['ar', 360]];
(async () => {
  const b = await L.chromium.launch();
  for (const [lang, w] of cases) {
    const p = await L.open(b, { lang, w, h: w === 360 ? 1500 : 1000 });
    await p.evaluate(() => document.querySelector('[data-tab="queue"]').click()); await p.waitForTimeout(2500);
    
    await p.evaluate(({ T, which, r17 }) => {
      const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]); const num = POD.num; const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      const row = document.querySelector('.queue-row.is-making');
      const reason = which === 'r16' ? 'وصلت مكسورة أو فيها عيب: تيشيرت واحد أسود مقاس M وصل فيه خرم، والباقي سليم.' : r17;
      const pays = which === 'r16' ? fill(T.paysHouse, { house: '<bdi>Cairo Print House</bdi>' }) : T.paysUs;
      const src = which === 'r16' ? T.srcCustomer : T.srcCheck;
      const band = document.createElement('div'); band.className = 'na-note'; band.setAttribute('role', 'note'); band.style.cssText = 'display:grid;gap:6px;margin:8px 0 4px;max-width:560px';
      band.innerHTML = `<div style="font-weight:700;color:var(--ink);line-height:1.4">${esc(T.check)}</div><div style="color:var(--ink);line-height:1.5"><bdi>${esc(fill(T.line, { n: num(1) }))}</bdi></div>`
        + `<div style="color:var(--ink-2);line-height:1.5;overflow-wrap:anywhere">${fill(esc(T.why), { reason: '<bdi dir="auto">' + esc(reason) + '</bdi>' })}</div>`
        + `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px"><span class="pill" style="background:var(--tone-info-bg);color:var(--tone-info-ink);white-space:normal;max-width:100%;overflow-wrap:anywhere;line-height:1.4">${pays}</span><span class="pill" style="background:var(--tone-info-bg);color:var(--tone-info-ink);white-space:normal;max-width:100%;overflow-wrap:anywhere;line-height:1.4">${esc(src)}</span>${which === 'r17' ? `<span class="pill" style="background:var(--tone-info-bg);color:var(--tone-info-ink);white-space:normal;max-width:100%;overflow-wrap:anywhere;line-height:1.4">${esc(fill(T.nth, { n: num(2) }))}</span>` : ''}</div>`;
      row.querySelector('.job-lines').after(band);
      const sum = row.querySelector('.qty-sum');
      sum.querySelectorAll('.qty-grp').forEach((g) => {
        const dot = g.querySelector('.qty-dot'); if (!/1f2023/i.test(dot.getAttribute('style'))) { g.remove(); return; }
        g.querySelectorAll('.qty-chip').forEach((c) => { if (!/^M×/.test(c.textContent.trim())) c.remove(); });
        g.querySelectorAll('.qty-chip > span b').forEach((x) => { x.textContent = num(1); });
      });
      const of = document.createElement('p'); of.className = 'muted small'; of.style.margin = '2px 0 0'; of.textContent = fill(T.ofTotal, { pieces: fill(T.pieces, { n: num(23) }) });
      sum.after(of);
    }, { T: W[lang], which, r17: R17[lang] });
    const clip = await p.evaluate(() => { const row = document.querySelector('.queue-row.is-making'); row.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150);
      let h = row.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; if (!h && row.parentElement) { h = row.parentElement.previousElementSibling; while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling; }
      const r = row.getBoundingClientRect(); const top = Math.max(0, (h ? h.getBoundingClientRect().top : r.top - 40) - 10); return { x: 0, y: top, width: innerWidth, height: Math.min(innerHeight - top, r.bottom + 12 - top) }; });
    await p.waitForTimeout(300);
    await L.save(p, `${which}-${which === 'r16' ? 'check' : 'second'}-${lang}-${w}`, { clip }); await p.context().close();
  }
  await b.close();
})();
