// Designer A: the Android camera view (WebXR, in the page), frames v6-v10. Full screen 360 x 800, no browser bars.
// The camera picture is a DRAWN STAND-IN (ruling 6): a plain wall / floor / table drawn in CSS and SVG, softly blurred like
// a camera feed; never a photo. Over it only the N1 camera layer (ds-check item 4): scrim pills (hint, placed, size chip,
// wall lost), the scrim chip bar with .chip size chips (active: ink fill + 2 px white ring), the 44 px round ✕.
// The piece is the site's own 3D model (mock/a-cut/<product>.png, from preview3d.js), drawn at its real size for the
// stand-in's scale (px per cm given per backdrop).
// Run: node a-camera.js   (needs designer A's server on BASE for the site's CSS and fonts)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const W = require('./win-shared');
const NOTES = require('./a-sizenotes.json');
const OUT = path.join(__dirname, '..', 'img');
const t = W.t;

const cut = (p) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'a-cut', p + '.png')).toString('base64');

// The moving-phone icon, drawn still (the loop is off under prefers-reduced-motion; this is that static icon).
const PHONE = `<svg class="cam-phone" width="40" height="28" viewBox="0 0 40 28" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="14" y="2" width="12" height="22" rx="2.5"/><path d="M18.5 20.5h3"/>
  <path d="M9 8c-2.4 2.9-2.4 7.1 0 10" /><path d="M5 5c-4 4.6-4 11.4 0 16"/>
  <path d="M31 8c2.4 2.9 2.4 7.1 0 10"/><path d="M35 5c4 4.6 4 11.4 0 16"/></svg>`;

const CSS = `
html, body { margin: 0; height: 100%; overflow: hidden; background: #000; }
.cam { position: fixed; inset: 0; overflow: hidden; }
.feed { position: absolute; inset: -12px; }
.feed svg { width: 100%; height: 100%; display: block; }
.feed.moving { filter: blur(2.2px) saturate(.95); }
.feed.still { filter: blur(.7px) saturate(.95); }
.grain { position: absolute; inset: 0; opacity: .07; mix-blend-mode: multiply; pointer-events: none; }
.vignette { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.18) 100%); pointer-events: none; }
.piece { position: absolute; transform-origin: 50% 50%; }
.piece img { display: block; width: 100%; height: auto; }
.piece.on-wall img { filter: drop-shadow(0 10px 12px rgba(30,24,18,.28)) drop-shadow(0 2px 3px rgba(30,24,18,.25)); }
.piece.lost { opacity: .55; filter: blur(1px); }

/* ---------- N1 camera layer (ds-check 4) ---------- */
.n1-pill { position: absolute; inset-inline: 0; margin-inline: auto; width: max-content; max-width: calc(100% - 32px); box-sizing: border-box;
  background: rgba(22, 24, 29, .82); color: #fff; font-size: 14px; font-weight: 700; line-height: 1.5; padding: 8px 14px; border-radius: 12px; text-align: center; }
.n1-pill .cam-phone { display: block; margin: 2px auto 4px; }
.n1-pill.size { border-radius: 999px; top: max(12px, env(safe-area-inset-top)); max-width: calc(100% - 128px); margin-top: 2px; }
.n1-pill.lost { border-inline-start: 4px solid #ffd27a; text-align: start; display: flex; gap: 8px; align-items: flex-start; }
.n1-pill.lost .warn { flex: none; color: #ffd27a; }
.n1-close { position: absolute; top: max(12px, env(safe-area-inset-top)); inset-inline-end: 12px; width: 44px; height: 44px; border-radius: 50%; border: 0;
  background: rgba(22, 24, 29, .82); color: #fff; font-size: 18px; line-height: 1; display: grid; place-items: center; padding: 0; font-family: inherit; }
.n1-bar { position: absolute; inset-inline: 12px; bottom: max(16px, env(safe-area-inset-bottom)); margin-inline: auto; width: max-content; max-width: calc(100% - 24px); box-sizing: border-box;
  background: rgba(22, 24, 29, .82); border-radius: 12px; padding: 6px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.n1-bar .chip { min-height: 44px; min-width: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 4px; padding-inline: 12px; color: var(--ink); }
.n1-bar .chip.active { color: #fff; box-shadow: 0 0 0 2px #fff; }
`;

// px per cm of the wall seen (a phone held about 1.2 m from the wall sees about 105 cm across)
const WALL_PX_CM = 360 / 105;
// the floor line, just below the picture, so the piece hung at 150 cm sits a little above the middle
const FLOOR_Y = 330 + 12 + 150 * WALL_PX_CM;

function wallSvg() {
  // plain painted wall seen at about 1.2 m; the floor is just below the picture. A 3-seat sofa's back (top at 85 cm)
  // across the bottom and a light switch (plate 8 x 8 cm at 120 cm) give the eye a known size.
  const floorY = FLOOR_Y; const pc = WALL_PX_CM;
  const sw = 8 * pc; const swY = floorY - 120 * pc - sw / 2; const swX = 318;
  const sofaY = floorY - 85 * pc; const seat = floorY - 45 * pc;
  return `<svg viewBox="0 0 384 824" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efebe5"/><stop offset=".55" stop-color="#e6e1d9"/><stop offset="1" stop-color="#d9d3ca"/></linearGradient>
      <radialGradient id="light" cx=".3" cy=".25" r=".7"><stop offset="0" stop-color="#fffaf2" stop-opacity=".55"/><stop offset="1" stop-color="#fffaf2" stop-opacity="0"/></radialGradient>
      <linearGradient id="sofa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e978f"/><stop offset="1" stop-color="#7a837b"/></linearGradient>
      <linearGradient id="cush" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3aca4"/><stop offset="1" stop-color="#8f988f"/></linearGradient>
      <radialGradient id="sh" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#5c544a" stop-opacity=".22"/><stop offset="1" stop-color="#5c544a" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="384" height="824" fill="url(#wall)"/>
    <rect width="384" height="824" fill="url(#light)"/>
    <rect x="${swX}" y="${swY}" width="${sw}" height="${sw}" rx="3" fill="#f7f5f1" stroke="#d8d1c6"/>
    <rect x="${swX + sw * .36}" y="${swY + sw * .24}" width="${sw * .28}" height="${sw * .52}" rx="2" fill="#ebe7e0" stroke="#d3ccc1"/>
    <ellipse cx="192" cy="${sofaY}" rx="260" ry="40" fill="url(#sh)"/>
    <rect x="-40" y="${sofaY}" width="464" height="${824 - sofaY}" rx="26" fill="url(#sofa)"/>
    <rect x="-30" y="${sofaY + 10}" width="214" height="${seat - sofaY - 6}" rx="22" fill="url(#cush)"/>
    <rect x="200" y="${sofaY + 10}" width="214" height="${seat - sofaY - 6}" rx="22" fill="url(#cush)"/>
  </svg>`;
}
function floorSvg() {
  // floor tiles 60 x 60 cm in gentle perspective, a wall line at the top
  const lines = [];
  const vx = 192; const vy = -520; const top = 150; const bottom = 824;
  for (let i = -8; i <= 8; i++) { const xb = 192 + i * 150; const xt = vx + (xb - vx) * ((top - vy) / (bottom - vy)); lines.push(`<line x1="${xt}" y1="${top}" x2="${xb}" y2="${bottom}"/>`); }
  let y = top; let h = 70; while (y < bottom) { lines.push(`<line x1="0" y1="${y}" x2="384" y2="${y}"/>`); y += h; h *= 1.28; }
  return `<svg viewBox="0 0 384 824" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8d2c8"/><stop offset="1" stop-color="#e9e4dc"/></linearGradient>
    <linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7e2da"/><stop offset="1" stop-color="#ddd7ce"/></linearGradient></defs>
    <rect width="384" height="824" fill="url(#fl)"/>
    <rect width="384" height="${top}" fill="url(#wl)"/><rect y="${top - 14}" width="384" height="14" fill="#f2efe9"/>
    <g stroke="#c8c0b4" stroke-width="2">${lines.join('')}</g>
  </svg>`;
}
function tableSvg() {
  // a plain table top (front edge and top) against a wall
  return `<svg viewBox="0 0 384 824" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e5df"/><stop offset="1" stop-color="#dcd6ce"/></linearGradient>
    <linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc6ba"/><stop offset="1" stop-color="#e0d9cf"/></linearGradient></defs>
    <rect width="384" height="824" fill="url(#w)"/>
    <path d="M0 420 L384 420 L384 700 L0 700 Z" fill="url(#t)"/>
    <rect y="700" width="384" height="26" fill="#b9afa2"/><rect y="726" width="384" height="98" fill="#8f877c"/>
    <rect x="40" y="440" width="120" height="6" rx="3" fill="#bdb3a6" opacity=".6"/>
  </svg>`;
}
const GRAIN = `<svg class="grain" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;

function frame({ lang, scene, moving, piece, sizeWords, hint, hintIcon, lostText, bar }) {
  const feed = scene === 'wall' ? wallSvg() : scene === 'floor' ? floorSvg() : tableSvg();
  return `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="${W.BASE}/"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/css/styles.css"><style>${CSS}</style></head>
  <body><div class="cam">
    <div class="feed ${moving ? 'moving' : 'still'}">${feed}</div>${GRAIN}<div class="vignette"></div>
    ${piece ? `<div class="piece on-wall ${piece.lost ? 'lost' : ''}" style="left:${piece.x}px;top:${piece.y}px;width:${piece.w}px;transform:rotate(${piece.rot || 0}deg)"><img src="${piece.src}" alt=""></div>` : ''}
    ${sizeWords ? `<div class="n1-pill size"><bdi>${sizeWords}</bdi></div>` : ''}
    <button class="n1-close" aria-label="${t(lang, 'bar.close')}">✕</button>
    ${hint ? `<div class="n1-pill hint" style="bottom:${hint.bottom}px">${hintIcon ? PHONE : ''}${hint.text}</div>` : ''}
    ${lostText ? `<div class="n1-pill lost" role="status" style="bottom:${lostText.bottom}px"><span class="warn" aria-hidden="true">⚠</span><span>${lostText.text}</span></div>` : ''}
    ${bar ? `<div class="n1-bar" role="group">${bar.map((c) => `<button class="chip ${c.active ? 'active' : ''}" aria-pressed="${!!c.active}">${c.label}${c.note ? ` <span style="opacity:.7">${c.note}</span>` : ''}</button>`).join('')}</div>` : ''}
  </div></body></html>`;
}

// The canvas cut-out: crop to the piece, keep its real size (40 x 60 cm + the 4 cm side seen).
function piecePlace(product, wcm, centreX, centreYcm, floorY = 690) {
  return { src: cut(product), wcm, centreX, centreYcm, floorY };
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  // crop each cut-out to its piece (alpha bounding box) once, in the browser
  async function cropped(product) {
    await page.setContent('<canvas id=c></canvas>');
    return page.evaluate(async (src) => {
      const img = new Image(); img.src = src; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0);
      return { src: o.toDataURL('image/png'), w: o.width, h: o.height };
    }, cut(product));
  }
  const canvasCut = await cropped('canvas');
  // the canvas front is 40 cm; the cut-out also shows ~4 cm of its side, so its image width is ~ (40 + 4 * sin) cm: take 42
  const canvasW = 42 * WALL_PX_CM; const canvasH = canvasW * canvasCut.h / canvasCut.w;
  // centre 150 cm above the floor line (y 690 in the 824 feed, offset -12 by the feed's inset)
  const canvasPiece = (lost) => ({ src: canvasCut.src, w: canvasW, x: 180 - canvasW / 2, y: (FLOOR_Y - 12) - 150 * WALL_PX_CM - canvasH / 2, lost });

  const chips = (lang, product, active) => NOTES[lang][product].map((s) => ({ label: s.label, note: s.note, active: s.id === active }));
  const shots = [
    ['v6', 'ar', { scene: 'wall', moving: true, sizeWords: '٤٥ × ٦٠ سم', hint: { text: t('ar', 'ar.hint.wall'), bottom: 40 }, hintIcon: true }],
    ['v7', 'ar', { scene: 'floor', moving: true, sizeWords: '٦٥ × ١١٥ سم', hint: { text: t('ar', 'ar.hint.floor'), bottom: 40 }, hintIcon: true }],
    ['v8', 'en', { scene: 'table', moving: true, sizeWords: '325 ml, 8.3 cm wide, 9.7 cm tall without the handle', hint: { text: t('en', 'ar.hint.table'), bottom: 40 }, hintIcon: true }],
    ['v9', 'ar', { scene: 'wall', piece: canvasPiece(), sizeWords: '٤٠ × ٦٠ سم، عمق ٤ سم', hint: { text: t('ar', 'ar.placed'), bottom: 140 }, bar: chips('ar', 'canvas', '40x60') }],
    ['v9', 'en', { scene: 'wall', piece: canvasPiece(), sizeWords: '40 × 60 cm, 4 cm deep', hint: { text: t('en', 'ar.placed'), bottom: 140 }, bar: chips('en', 'canvas', '40x60') }],
    ['v10a', 'ar', { scene: 'wall', moving: true, piece: canvasPiece(true), sizeWords: '٤٠ × ٦٠ سم، عمق ٤ سم', lostText: { text: t('ar', 'ar.lost.wall'), bottom: 140 }, bar: chips('ar', 'canvas', '40x60') }],
    ['v10b', 'ar', { scene: 'wall', moving: true, sizeWords: '٤٠ × ٦٠ سم، عمق ٤ سم', hint: { text: t('ar', 'ar.hard'), bottom: 40 }, hintIcon: true }],
  ];
  for (const [id, lang, o] of shots) {
    // served from the site's own origin (a routed address), so the site's fonts load (setContent is origin null: CORS)
    const html = frame({ lang, ...o });
    await page.route(W.BASE + '/__a-camera', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
    await page.goto(W.BASE + '/__a-camera', { waitUntil: 'networkidle' });
    await page.unroute(W.BASE + '/__a-camera');
    await page.evaluate(() => document.fonts.ready);
    // a size pill that wraps to two lines takes the text pills' radius 12 (fix round 5), not the 999 of a one-line chip
    await page.evaluate(() => { const p = document.querySelector('.n1-pill.size'); if (p && p.getBoundingClientRect().height > 40) p.style.borderRadius = '12px'; });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((x) => x.textContent.trim()));
    const file = `${id}-${lang}-360.png`;
    await page.screenshot({ path: path.join(OUT, file) });
    console.log(file, 'scrollWidth', sw, small.length ? 'SMALL ' + small.join('|') : '');
  }
  await b.close();
})();
