// qa- lot (#343): shared snippets (the other lot, qb-, may require this file).
//   qr(text, { level })            -> { n, text, dark(r,c), path(), svg({ k, color, ground, label }) }   REAL code from public/vendor/qrcode-generator-1.4.4.js,
//                                    UTF-8 mode switched on (the spec's build point R5a), 4-module clear border inside the svg.
//   fitK(total, maxPx)             -> square size in css px: the largest multiple of 0.5 that keeps total * k <= maxPx (whole device pixels at 2x).
//   ICON.<name>                    -> the 24-grid line icons of this tool (stroke 2, round caps and joins, as the editor's), inline svg strings.
const qrcode = require('/home/user/test/public/vendor/qrcode-generator-1.4.4.js');
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

function qr(text, opts = {}) {
  const q = qrcode(0, opts.level || 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount();
  const dark = (r, c) => q.isDark(r, c);
  const path = () => { // one path of runs, in module units, with the 4-module border added
    let d = '';
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        if (!dark(r, c)) { c++; continue; }
        let e = c; while (e < n && dark(r, e)) e++;
        d += `M${c + 4} ${r + 4}h${e - c}v1h${c - e}z`; c = e;
      }
    }
    return d;
  };
  const svg = ({ k, color = '#000', ground = '#fff', label = '', cls = 'qr-svg' }) => {
    const T = n + 8;
    return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${T} ${T}" width="${T * k}" height="${T * k}" shape-rendering="crispEdges" role="img" aria-label="${label.replace(/"/g, '&quot;')}" data-modules="${n}" data-k="${k}"><rect width="${T}" height="${T}" fill="${ground}"/><path d="${path()}" fill="${color}"/></svg>`;
  };
  return { n, text, dark, path, svg };
}
const fitK = (total, maxPx) => Math.max(1, Math.floor((maxPx / total) * 2) / 2);

const A = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ico = (inner, s = 22) => `<svg width="${s}" height="${s}" ${A}>${inner}</svg>`;
const INNER = {
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4"/>',
  place: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  whatsapp: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3.5 21l1.5-4.7A8.5 8.5 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4"/>',
  contact: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.6c.5-1.6 1.8-2.4 3.2-2.4s2.7.8 3.2 2.4M15 9.5h3.5M15 13h3.5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.8 12.6a9.5 9.5 0 0 1 12.4 0M9 16.2a5 5 0 0 1 6 0"/><circle cx="12" cy="19.6" r="1.4" fill="currentColor" stroke="none"/>',
  chev: '<path d="m9 6 6 6-6 6"/>'
};
const ICON = Object.fromEntries(Object.entries(INNER).map(([k, v]) => [k, ico(v)]));
ICON.rail = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${INNER[k]}</svg>`;
ICON.chev = '<svg class="more-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
ICON.check = '<svg class="more-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
module.exports = { qr, fitK, ICON, INNER };
