// «شوفه في مكانك» (#323): the QR panel (ds-check item 11), designer B, 5 Dec 2026. Node module (for the Playwright mocks).
// The code is drawn by the site's own vendored library (public/vendor/qrcode-generator-1.4.4.js), as the build would:
//   qrcode(0, 'M') (type 0 = the smallest version that fits), addData(url), make(), createSvgTag({ cellSize: 1, margin: 4, scalable: true })
// then sized so the CODE itself (without the quiet zone) is `codePx` CSS px (224 by default; 192 is the floor), with the
// 4-module white quiet zone around it, modules in var(--ink) (#171a21) on #fff (17.41:1). No logo, no tint.
//
//   const Q = require('./b-qr');
//   Q.panel({ lang: 'ar', titleKey: 'ar.qr.title', url, state: 'ready' })   // states: 'ready' | 'make' | 'making' | 'error'
const path = require('path');
const fs = require('fs');
const qrcode = require(path.join(__dirname, '../../../../../public/vendor/qrcode-generator-1.4.4.js'));
const W = require('./win-shared');

/** { svg, modules, size } — size = the whole square with its quiet zone, in CSS px. */
function qrSvg(text, codePx = 224) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  // whole CSS pixels per module (sharp edges): at most codePx, never under 192 px for the code itself
  const cell = Math.max(Math.floor(codePx / n), Math.ceil(192 / n));
  const size = (n + 8) * cell;
  let svg = qr.createSvgTag({ cellSize: 1, margin: 4, scalable: true });
  svg = svg.replace('<svg ', `<svg width="${size}" height="${size}" `).replace('fill="black"', 'fill="#171a21"').replace('stroke="transparent" ', '');
  return { svg, modules: n, size, cell };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SPIN = '<span class="spinner spinner-sm" aria-hidden="true"></span>';

/** The panel's HTML. titleKey: ar.qr.title | ar.qr.titleFloor | ar.qr.titleTable. error: the server's message text. */
function panel({ lang, titleKey = 'ar.qr.title', url, state = 'ready', error, codePx = 224 }) {
  const t = (k) => W.t(lang, k);
  const parts = [`<h4>${esc(t(titleKey))}</h4>`];
  if (state === 'ready') {
    const q = qrSvg(url, codePx);
    parts.push(`<div class="ar-qr-code" role="img" aria-label="${esc(t(titleKey))}" data-modules="${q.modules}" style="width:${q.size}px;height:${q.size}px">${q.svg}</div>`);
    parts.push(`<p>${esc(t('ar.qr.line'))}</p>`);
  } else {
    const size = Math.round(codePx * (1 + 8 / 41));
    parts.push(`<div class="ar-qr-empty" style="width:${size}px;height:${size}px" aria-hidden="true"></div>`);
    const busy = state === 'making';
    parts.push(`<button type="button" class="btn btn-primary" ${busy ? 'aria-busy="true" aria-disabled="true"' : ''}>${busy ? SPIN + esc(t('ar.qr.making')) : esc(t('ar.qr.make'))}</button>`);
    parts.push(`<p>${esc(t('ar.qr.makeNote'))}</p>`);
    if (state === 'error') parts.push(`<p class="notice" role="alert">${esc(error || t('tooFast'))}</p>`);
  }
  return `<aside class="card ar-qr" id="ar-qr">${parts.join('')}</aside>`;
}
const CSS = fs.readFileSync(path.join(__dirname, 'b-qr.css'), 'utf8');
module.exports = { qrSvg, panel, CSS };
