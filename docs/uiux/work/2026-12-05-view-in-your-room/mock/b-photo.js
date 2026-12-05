// «شوفه في مكانك» (#323), V3 option c for comparison only: the living room as the approved SAMPLE PHOTO
// (img/photo-room/living-sample-try1.jpg, the one picture Management approved; nothing generated or fetched here),
// with the framed poster laid on its wall at true scale by the wall's own scale, and the labels moved to where the
// things are in the photo. Designer B.
//   BASE=http://localhost:4488 node b-photo.js        -> img/v14-photo-ar-360.png, v14-photo-en-360.png (+ -whole),
//                                                         img/v14-compare-ar-360.png
//
// Measured on the 2048 × 2048 photo (photo px, as it is, not mirrored):
//   ceiling line y 140, wall meets floor y 1859  -> 270 cm = 1719 px, 6.367 px per cm on the wall plane
//   sofa: front corners x 604..1958 (≈ 212 cm, but the front is ~90 cm nearer the camera: ×1.10 by the feet's drop);
//         the arms' back corners, at the wall, x 640..1920 = 1280 px = 201 cm  -> the width line is drawn there
//   back cushions' top y 1384 (≈ 75–77 cm by the wall plane, not 85); seat top y 1638 (≈ 41 cm, not 45)
//   side table x 270..590, front top edge y 1626, front feet y 1958 (≈ 47–50 cm)
//   light switch centre x 134, y 1141 (≈ 113 cm, not 120)
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(__dirname, '../../../../../node_modules/sharp'));
const { chromium } = require('playwright');
const W = require('./win-shared');
const B = require('./b-win');
const R = require('./b-room');
const IMG = path.join(__dirname, '..', 'img');
const PHOTO = path.join(IMG, 'photo-room', 'living-sample-try1.jpg');
const ZOOM_TAP = ['Tap the picture to zoom, drag to move round, tap again to zoom out', 'اضغط على الصورة عشان تكبّر، واسحب عشان تتحرك، واضغط تاني عشان تصغّر'];
// proposed for ux-spec (the photo room's last sentence, same pattern as ar.roomNote)
const NOTE_PHOTO = ['A sample room photo with the piece at its real size, not a photo of your home.', 'صورة أوضة نموذج والقطعة بمقاسها الحقيقي، مش صورة لبيتك.'];

const P = { ceil: 140, floor: 1859, sofaL: 640, sofaR: 1920, backTop: 1384, tableL: 270, tableR: 590, tableTop: 1626, size: 2048 };
const PXCM = (P.floor - P.ceil) / 270; // 6.367 photo px per cm on the wall

/** The photo room as one svg, W css px square. lang 'ar' mirrors it (photo flopped, ruler on the inline-start side). */
function photoRoom({ lang, Wc, photoUrl, flat, product = 'poster', sizeId = '30x40', colour = 'black' }) {
  const ar = lang === 'ar';
  const q = Wc / P.size;
  const k = PXCM * q; // css px per cm
  const r1 = (v) => Math.round(v * 100) / 100;
  const X = (xp) => (ar ? Wc - xp * q : xp * q); // photo px (as shot) -> css x
  const xi = (dx) => (ar ? -dx : dx); // an offset towards the inline-end
  const floorY = P.floor * q;
  const Y = (cm) => floorY - cm * k; // height above the wall's floor line -> css y
  const S = [];
  const F = [];
  const lbl = (cx, cy, html, est) => F.push(`<foreignObject x="${r1(cx - (est + 40) / 2)}" y="${r1(cy - 14)}" width="${r1(est + 40)}" height="28"><div xmlns="http://www.w3.org/1999/xhtml" class="b-room-lbl" dir="${ar ? 'rtl' : 'ltr'}"><span class="ar-pill">${html}</span></div></foreignObject>`);
  const lbl2 = (cx, cy, html, maxW) => F.push(`<foreignObject x="${r1(cx - maxW / 2)}" y="${r1(cy - 24)}" width="${maxW}" height="48"><div xmlns="http://www.w3.org/1999/xhtml" class="b-room-lbl is-two" dir="${ar ? 'rtl' : 'ltr'}"><span class="ar-pill">${html.replace(': ', ':<br/>')}</span></div></foreignObject>`);
  const est = (html) => html.replace(/<[^>]+>/g, '').length * 6.9 + 22;
  const dim = (x0, y0, x1, y1) => {
    const t = 3, hz = Math.abs(y0 - y1) < 0.01;
    let d = `M${r1(x0)},${r1(y0)} L${r1(x1)},${r1(y1)}`;
    d += hz ? ` M${r1(x0)},${r1(y0 - t)} v${2 * t} M${r1(x1)},${r1(y1 - t)} v${2 * t}` : ` M${r1(x0 - t)},${r1(y0)} h${2 * t} M${r1(x1 - t)},${r1(y1)} h${2 * t}`;
    return `<path d="${d}" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="${d}" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
  };
  const cm = (n) => R.label(lang, 'cm', { n });

  S.push(`<image href="${photoUrl}" x="0" y="0" width="${Wc}" height="${Wc}" preserveAspectRatio="none"/>`);

  // the 270 cm ruler on the wall, inline-start edge (white halo so it reads on the photo)
  const rx = ar ? Wc - 6 : 6;
  const tk = [];
  for (let y = 0; y <= 270; y += 10) { const long = y % 50 === 0 || y === 270; tk.push(`M${r1(rx)},${r1(Y(y))} h${xi(long ? 8 : 4)}`); }
  const rd = `M${r1(rx)},${r1(Y(0))} V${r1(Y(270))} ${tk.join(' ')}`;
  S.push(`<path d="${rd}" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".9"/><path data-ruler="270" d="${rd}" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" fill="none"/>`);
  const rnum = (y, txt, dy = 0) => `<text x="${r1(rx + xi(12))}" y="${r1(Y(y) + dy)}" dy="0.35em" direction="${ar ? 'rtl' : 'ltr'}" text-anchor="start" font-size="12" font-weight="700" fill="var(--ink-2)" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${txt}</text>`;
  for (let y = 50; y <= 250; y += 50) S.push(rnum(y, R.num(lang, y)));
  S.push(rnum(270, R.num(lang, 270) + (ar ? ' سم' : ' cm'), 1)); // beside the top tick, 22 px clear of «250»

  // the piece: centred over the sofa (its wall-plane middle), its middle at 150 cm, never under 25 cm above the back
  const [pw, ph] = R.SIZES[product][sizeId];
  const fx = product === 'poster' ? 2 : 0;
  const backCm = (P.floor - P.backTop) / PXCM; // the back's top as the photo shows it, on the wall plane
  const bottom = Math.max(150 - ph / 2, backCm + 25);
  const cx = X((P.sofaL + P.sofaR) / 2);
  const left = cx - (pw / 2) * k, top = Y(bottom + ph);
  const FRAME = { black: '#1d1d1f', white: '#f6f6f4', oak: '#b9895a', walnut: '#5b3b26' };
  // a soft natural shadow: the photo's light comes from the front left (front right once mirrored), so it falls
  // down and to the other side
  S.push(`<defs><filter id="b-ph-sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="${xi(1.5)}" dy="2.5" stdDeviation="1.6" flood-color="#3a2c1c" flood-opacity=".28"/><feDropShadow dx="${xi(4)}" dy="7" stdDeviation="6" flood-color="#3a2c1c" flood-opacity=".18"/></filter></defs>`);
  if (fx) S.push(`<rect x="${r1(left - fx * k)}" y="${r1(top - fx * k)}" width="${r1((pw + 2 * fx) * k)}" height="${r1((ph + 2 * fx) * k)}" rx="1" fill="${FRAME[colour]}" filter="url(#b-ph-sh)"/>`);
  S.push(`<image id="b-piece" data-cm="${pw}×${ph}" href="${flat}" x="${r1(left)}" y="${r1(top)}" width="${r1(pw * k)}" height="${r1(ph * k)}" preserveAspectRatio="none" ${fx ? '' : 'filter="url(#b-ph-sh)"'}/>`);
  S.push(`<rect x="${r1(left + 0.5)}" y="${r1(top + 0.5)}" width="${r1(pw * k - 1)}" height="${r1(ph * k - 1)}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1"/>`);
  // size lines, as in the drawn rooms: height line 8 px beyond the frame on the inline-start side, pill outside;
  // the width line 13 px under, its pill beside it when the line is shorter than the pill + 16 px
  const startEdge = ar ? left + pw * k + fx * k : left - fx * k; // the frame's inline-start edge
  const hx = startEdge - xi(8);
  S.push(dim(hx, Y(bottom), hx, Y(bottom + ph)));
  const ht = cm(ph), he = est(ht);
  lbl(hx - xi(4 + he / 2), Y(bottom + ph / 2), ht, he);
  const wy = Y(bottom - fx) + 13;
  S.push(dim(left, wy, left + pw * k, wy));
  const wt = cm(pw), we = est(wt);
  if (pw * k >= we + 16) lbl(cx, wy, wt, we);
  else lbl(hx - xi(6 + we / 2), wy, wt, we);

  // the sofa's width on the wall plane (arms' back corners): 201 cm by the wall's scale, so «200 cm» holds there.
  // The line runs just above the back cushions; its pill sits on the line's inline-end part, clear of the piece's pills.
  const sy = P.backTop * q - 3 - 14;
  const sx0 = X(P.sofaL), sx1 = X(P.sofaR);
  S.push(dim(sx0, sy, sx1, sy));
  const st = R.label(lang, 'sofa', { n: 200 }), se = est(st);
  const sEnd = ar ? Math.min(sx0, sx1) : Math.max(sx0, sx1); // the line's inline-end tip
  lbl(sEnd - xi(8 + se / 2), sy, st, se);

  // the side table (≈ 47–50 cm here): at 360 there is no free wall or floor between the ruler and the sofa's arm
  // for its pill, so it sits in a 40 px band under the photo (as the drawn rooms' floor band), under the table
  const BAND = 40;
  S.push(`<rect x="0" y="${Wc}" width="${Wc}" height="${BAND}" fill="var(--line)"/>`);
  const tt = R.label(lang, 'sideTable', { n: 50 }), te = est(tt);
  const tc = X((P.tableL + P.tableR) / 2);
  const tcx = Math.min(Math.max(tc, 4 + te / 2), Wc - 4 - te / 2);
  lbl(tcx, Wc + BAND / 2, tt, te);
  const Hc = Wc + BAND;

  return `<svg class="b-room" xmlns="http://www.w3.org/2000/svg" width="${Wc}" height="${Hc}" viewBox="0 0 ${Wc} ${Hc}" data-k="${r1(k * 1000) / 1000}" data-room="living-photo" role="img">${S.join('')}${F.join('')}</svg>`;
}

async function photoUrl(lang, px) {
  let s = sharp(PHOTO).resize(px, px);
  if (lang === 'ar') s = s.flop();
  return 'data:image/jpeg;base64,' + (await s.jpeg({ quality: 88 }).toBuffer()).toString('base64');
}

(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const lang of ['ar', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, bypassCSP: true });
    await W.setLang(ctx, lang);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await B.openDesign(page, '/design?id=ph-poster&product=poster&color=black&size=30x40');
    const cap = R.caption({ product: 'poster', sizeId: '30x40', room: 'living', lang }) + ' ' + NOTE_PHOTO[lang === 'ar' ? 1 : 0];
    await B.roomTab(page, { lang, product: 'poster', size: '30x40', colour: 'black', room: 'living', phone: true, noAr: true, hint: ZOOM_TAP[lang === 'ar' ? 1 : 0], capHtml: cap, roomH: 400 });
    const box = await page.evaluate(() => { const e = document.querySelector('#b-room-view .b-room-box'); return { w: e.clientWidth, h: e.clientHeight }; });
    const svg = photoRoom({ lang, Wc: box.w, photoUrl: await photoUrl(lang, box.w * 2), flat: B.flatUrl('poster') });
    await page.evaluate((svg) => { document.querySelector('#b-room-view .b-room-box').innerHTML = svg; }, svg);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const file = `v14-photo-${lang}-360.png`;
    await page.screenshot({ path: path.join(IMG, file) });
    const full = await page.evaluate(() => document.querySelector('#pv .pv-box').scrollHeight);
    await page.setViewportSize({ width: 360, height: Math.max(full, 800) });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(IMG, file.replace('.png', '-whole.png')) });
    const m = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, k: document.querySelector('svg.b-room').dataset.k, piece: (() => { const r = document.getElementById('b-piece').getBoundingClientRect(); return [+r.width.toFixed(2), +r.height.toFixed(2)]; })() }));
    out.push({ file, box, errs, ...m });
    await ctx.close();
  }
  // the comparison for Management's phone: b (drawn, warm wall) above c (sample photo), the window's top part each
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, bypassCSP: true });
  const page = await ctx.newPage();
  const crop = async (f, h) => 'data:image/png;base64,' + (await sharp(path.join(IMG, f)).extract({ left: 0, top: 0, width: 720, height: h * 2 }).png().toBuffer()).toString('base64');
  const bH = 682, cH = 682; // tabs + room + the words under it, same window part for both
  const [bi, ci] = [await crop('v14-warm-ar-360-whole.png', bH), await crop('v14-photo-ar-360-whole.png', cH)];
  const css = fs.readFileSync(path.join(__dirname, '../../../../../public/css/styles.css'), 'utf8');
  await page.setContent(`<!doctype html><html lang="ar" dir="rtl"><head><style>${css}
    body{margin:0;background:var(--line);font-family:Cairo,system-ui,sans-serif}
    .cmp{display:flex;flex-direction:column;gap:12px;padding:12px 0}
    .cmp figure{margin:0;position:relative;background:#fff}
    .cmp img{display:block;width:360px}
    .tag{display:inline-block;margin:0 12px 8px;background:var(--ink);color:#fff;font:700 15px/1 Cairo,system-ui,sans-serif;border-radius:999px;padding:8px 14px;z-index:2}
  </style></head><body><div class="cmp"><figure style="background:none"><span class="tag">b</span><img src="${bi}" alt=""></figure><figure style="background:none"><span class="tag">c</span><img src="${ci}" alt=""></figure></div></body></html>`);
  await page.waitForTimeout(300);
  const h = await page.evaluate(() => document.body.scrollHeight);
  await page.setViewportSize({ width: 360, height: h });
  await page.screenshot({ path: path.join(IMG, 'v14-compare-ar-360.png') });
  await b.close();
  console.log(JSON.stringify(out, null, 1));
})();
