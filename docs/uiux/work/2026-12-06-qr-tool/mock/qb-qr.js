// qb-: the QR code, REAL: the site's own vendored library (public/vendor/qrcode-generator-1.4.4.js), UTF-8 mode on (R5 a),
// level M, version chosen by the library (typeNumber 0). Works in node (require) and in a page (window.QBQR after the library is loaded).
// matrix(text) -> { n, dark(r,c) }; path(text, mu, ox, oy) -> an SVG path of whole squares (one `M x y h v h z` per run of dark squares in a row);
// svg(text, {ink, px}) -> an <svg> of the code with its clear border of 4 modules (white tile), crisp edges.
(function (root) {
  function lib() { return typeof module === 'object' && module.exports ? require('../../../../../public/vendor/qrcode-generator-1.4.4.js') : root.qrcode; }
  function matrix(text, level) {
    const q = lib();
    q.stringToBytes = q.stringToBytesFuncs['UTF-8'];
    const c = q(0, level || 'M');
    c.addData(text, 'Byte'); c.make();
    const n = c.getModuleCount();
    return { n, dark: (r, cc) => c.isDark(r, cc) };
  }
  function path(text, mu, ox, oy, level) {
    const m = matrix(text, level); let d = '';
    for (let r = 0; r < m.n; r++) {
      let c = 0;
      while (c < m.n) {
        if (!m.dark(r, c)) { c++; continue; }
        let e = c; while (e < m.n && m.dark(r, e)) e++;
        d += `M${+(ox + c * mu).toFixed(4)} ${+(oy + r * mu).toFixed(4)}h${+((e - c) * mu).toFixed(4)}v${+mu.toFixed(4)}h${-+((e - c) * mu).toFixed(4)}z`;
        c = e;
      }
    }
    return { d, n: m.n };
  }
  function svg(text, o) {
    o = o || {}; const m = matrix(text, o.level); const t = m.n + 8; const px = o.px || t * 4;
    const p = path(text, 1, 4, 4, o.level);
    return `<svg class="qb-code" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="${o.label || ''}"><rect width="${t}" height="${t}" fill="${o.ground || '#fff'}"/><path d="${p.d}" fill="${o.ink || '#000'}"/></svg>`;
  }
  const api = { matrix, path, svg };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.QBQR = api;
})(typeof window !== 'undefined' ? window : globalThis);
