// db-: the checks of every picture, run in the page on the parts marked [data-d] (copied from wb-lib.js's, which copied da-lib.js's, plus the
// amber/red ink rule): no sideways scroll, direction, targets of 44 px, text at least 12 px, cut text, contrast 4.5, no opacity greying,
// no word or code broken across lines, no « · » beside Arabic digits, amber and red text only in the two ink tokens.
async function check(page, o = {}) {
  const res = await page.evaluate((o) => {
    const fails = []; const stats = {};
    const de = document.documentElement;
    stats.scrollWidth = de.scrollWidth; stats.vw = window.innerWidth;
    if (de.scrollWidth > window.innerWidth + 0.5) fails.push('sideways scroll: ' + de.scrollWidth + ' > ' + window.innerWidth);
    if (de.dir !== 'rtl') fails.push('direction ' + de.dir);
    const roots = [...document.querySelectorAll('[data-d]')].filter((r) => getComputedStyle(r).display !== 'none');
    const seen = new Set();
    const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
    const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const bgOf = (el) => { let col = null; for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) { if (!col) col = c; else col = [col[0] * col[3] + c[0] * (1 - col[3]), col[1] * col[3] + c[1] * (1 - col[3]), col[2] * col[3] + c[2] * (1 - col[3]), Math.min(1, col[3] + c[3] * (1 - col[3]))]; if (col[3] >= 0.999) break; } } return col || [255, 255, 255, 1]; };
    let targets = 0, minTarget = 999, texts = 0, minFont = 99, minRatio = 99;
    const pairs = new Set();
    for (const root of roots) {
      for (const el of [root, ...root.querySelectorAll('*')]) {
        if (seen.has(el)) continue; seen.add(el);
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (!(r.width > 0 && r.height > 0)) continue;
        const what = (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : el.tagName.toLowerCase()) + ' “' + (el.textContent || '').trim().slice(0, 30) + '”';
        if (el.matches('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=checkbox]') && !el.closest('.visually-hidden')) {
          let box = r;
          if (el.matches('input[type=checkbox], input[type=radio]') && el.closest('label')) box = el.closest('label').getBoundingClientRect();
          if (el.matches('input[type=radio]') && el.closest('.pm-seg-opt')) box = el.closest('.pm-seg-opt').getBoundingClientRect();
          if (!el.matches('.link-btn.is-inline')) { targets++; minTarget = Math.min(minTarget, box.height); if (box.height < 43.5 || box.width < 43.5 && !(el.matches('.pm-seg-opt input'))) fails.push('target under 44 px: ' + what + ' ' + Math.round(box.width) + 'x' + Math.round(box.height)); }
        }
        const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
        if (!own.length) continue;
        texts++;
        const size = parseFloat(cs.fontSize); minFont = Math.min(minFont, size);
        if (size < 12 - 0.01) fails.push('text under 12 px (' + size + '): ' + what);
        if (!el.classList.contains('visually-hidden') && cs.overflow !== 'visible' && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis') fails.push('text cut: ' + what);
        if (r.left < -0.5 || r.right > window.innerWidth + 0.5) { if (!el.closest('.na-chips')) fails.push('outside the screen: ' + what); }
        const fg = rgba(cs.color), bg = bgOf(el);
        if (fg) {
          const f = [fg[0] * fg[3] + bg[0] * (1 - fg[3]), fg[1] * fg[3] + bg[1] * (1 - fg[3]), fg[2] * fg[3] + bg[2] * (1 - fg[3])];
          const l1 = lum(f), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          minRatio = Math.min(minRatio, ratio);
          pairs.add(`rgb(${fg[0]},${fg[1]},${fg[2]}) on rgb(${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])}) ${ratio.toFixed(2)}`);
          let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
          const big = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
          if (op < 0.999 && !el.closest('.na-chip')) fails.push('dimmed by opacity (' + op.toFixed(2) + '): ' + what);
          else if (ratio < (big ? 3 : 4.5) - 0.01 && !el.disabled) fails.push('contrast ' + ratio.toFixed(2) + ': ' + what);
          const [rr, gg, bb] = [fg[0], fg[1], fg[2]];
          const amber = rr > 120 && gg > 70 && bb < 70 && rr - bb > 80 && gg > bb + 40; const red = rr > 120 && gg < 80 && bb < 80;
          const ok = (rr === 107 && gg === 74 && bb === 0) || (rr === 155 && gg === 28 && bb === 18) || (rr === 179 && gg === 38 && bb === 30) || (rr === 202 && gg === 61 && bb === 26);
          if ((amber || red) && !ok && !el.closest('.cart-unavail, .saved-state, .dp-gone, .approve-status, .btn-danger')) fails.push('amber/red text not in its ink token rgb(' + rr + ',' + gg + ',' + bb + '): ' + what);
        }
        for (const n of own) if (/[٠-٩٪]\s·\s|\s·\s[٠-٩]/.test(n.nodeValue)) fails.push('« · » beside Arabic-Indic digits: ' + what);
      }
    }
    for (const root of roots) {
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const par = n.parentElement; if (!par || getComputedStyle(par).display === 'none') continue;
        const fsz = parseFloat(getComputedStyle(par).fontSize);
        const re = /\S+/g; let m;
        while ((m = re.exec(n.nodeValue))) {
          if (m[0].length < 3) continue;
          const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const rs = [...rg.getClientRects()].filter((q) => q.width > 0);
          if (rs.length > 1 && Math.max(...rs.map((q) => q.top)) - Math.min(...rs.map((q) => q.top)) > fsz * 0.6) fails.push('a word breaks across lines: “' + m[0].slice(0, 24) + '”');
        }
      }
      for (const b of root.querySelectorAll('bdi, .rd-id')) { const rs = [...b.getClientRects()]; if (rs.length > 1 && Math.max(...rs.map((q) => q.top)) - Math.min(...rs.map((q) => q.top)) > 6 && b.getAttribute('dir') === 'ltr') fails.push('a code breaks: “' + b.textContent.slice(0, 24) + '”'); }
      for (const tg of root.querySelectorAll('.na-tag')) { const rs = [...tg.getClientRects()]; if (rs.length > 1) fails.push('a tag breaks: “' + tg.textContent.slice(0, 24) + '”'); }
    }
    for (const g of document.querySelectorAll('.da-group[data-group]')) { const m = /(\d+|[٠-٩]+)\s*من\s*(\d+|[٠-٩]+)/.exec(g.querySelector('.na-tag').textContent); const dg = (x) => +String(x).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632); const a = dg(m[1]), b = dg(m[2]); const want = a === 0 ? 'false' : a === b ? 'true' : 'mixed'; if (g.querySelector('.da-tick').getAttribute('aria-checked') !== want) fails.push('group tick wrong: ' + g.dataset.group + ' ' + a + '/' + b); stats.groups = (stats.groups || 0) + 1; }
    if (o.need) for (const sel of o.need) if (!document.querySelector(sel)) fails.push('missing: ' + sel);
    stats.roots = roots.length; stats.targets = targets; stats.minTarget = Math.round(minTarget * 10) / 10; stats.minFont = minFont; stats.minRatio = Math.round(minRatio * 100) / 100; stats.pairs = [...pairs];
    return { fails: [...new Set(fails)], stats };
  }, o);
  if (!res.stats.roots) res.fails.push('no mock part on the page ([data-d])');
  const errs = (page.errors || []).filter((e) => !(o.allowErrors || []).some((a) => e.indexOf(a) >= 0));
  if (errs.length) res.fails.push('console: ' + errs.join(' | ') + ((page.bad || []).length ? ' [' + page.bad.join(' | ') + ']' : ''));
  return res;
}
module.exports = { check };
