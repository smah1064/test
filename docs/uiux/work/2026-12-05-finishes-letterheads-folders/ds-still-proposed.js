/*
 * #340, the preview look: the PROPOSED body of FINISH_DRAW.still() (ds-check-customer.md section 8.1, 6 Dec 2026).
 * Written by the design-system specialist as the reference for Lot A, who owns mock/finish-draw.js. Not loaded by any page.
 * It goes inside finish-draw.js's own function scope in place of today's still() (it uses that file's LOOK, SHINE, PAPERS,
 * FOILS, passOf, hard, scratch, filled, grown, shifted, minus, gradLine, foilFill). ST holds every number of section 8.1;
 * SHINE.bandDeg and SHINE.bandAt are still used; SHINE's other numbers and sheenDark are no longer read by still().
 * Proof pictures: img/ds-still-*.png.
 */
  const ST = Object.assign({
    sweepWidth: 0.34, sweepMin: 48,          // the wide soft light: part of the card's width (and at least this many px)
    bandWidth: 0.08, bandMin: 12,            // the narrow bright streak inside it (today's band)
    glaze: '31,42,68',                       // clear gloss on light papers: the print's ink tone, as a wet film
    glazeFlat: [0.05, 0.13], glazeRaised: [0.08, 0.18],
    glazeDarkFlat: [0.16, 0.05], glazeDarkRaised: [0.24, 0.07],   // on the black card: white, brighter toward the light
    sweepFlat: 0.30, sweepRaised: 0.42, sweepDarkFlat: 0.14, sweepDarkRaised: 0.20,
    bandFlat: 0.6, bandRaised: 0.65, bandDarkFlat: 0.45, bandDarkRaised: 0.75,
    foilSweep: 0.55, foilBand: 0.9, foilDark: 'rgba(16,24,40,.16)',   // a metal's reflection: light core, dark flanks
    shadow: 'rgba(16,24,40,.38)', shadowBy: 1.2, shadowBlur: 0.6,
    rim: 'rgba(255,255,255,.9)', rimBlack: 'rgba(255,255,255,.5)',
    bevelFrom: 20, bevelLitGloss: 'rgba(255,255,255,.75)', bevelLitFoil: 'rgba(255,255,255,.9)',
    bevelShade: 'rgba(16,24,40,.28)', bevelShadeBlack: 'rgba(0,0,0,.4)',
    lamps: [[-0.42, 0.6], [0, 1], [0.42, 0.6]],   // the light is a row of lamps: the streak comes back every .42 of the card's width, weaker
    sheenFlat: 0.14, sheenRaised: 0.10, sheenReach: 0.6,   // clear gloss on light papers: a white sheen from the lit end (shows on the ink)
        holoShine: ['#f4a39a', '#f2cf5b', '#7fd3a0', '#8fa6f5', '#c39af0'], holoPeriod: 30
  });
  function still(ctx, mask, passId, o) {
    o = o || {};
    const p = passOf(passId);
    if (!p || !mask) return null;
    const k = o.k || 1;
    const paper = PAPERS[o.paper] || PAPERS.white;
    const dark = paper.dark;
    const light = o.light == null ? SHINE.bandAt : o.light;
    const pad = 8;
    const w = mask.width / k + pad * 2, h = mask.height / k + pad * 2;
    const src = hard(mask, w, h, k, pad);
    const ink = src.cv;
    if (!src.box) return null;
    const ox = o.x || 0, oy = o.y || 0;
    const card = o.card ? { x: o.card.x - ox + pad, y: o.card.y - oy + pad, w: o.card.w, h: o.card.h } : { x: pad, y: pad, w: mask.width / k, h: mask.height / k };
    const out = scratch(w, h, k);
    const x = out.cx;
    const put = (cv) => x.drawImage(cv, 0, 0, w, h);
    const inInk = (s) => { s.cx.globalCompositeOperation = 'destination-in'; s.cx.drawImage(ink, 0, 0, w, h); s.cx.globalCompositeOperation = 'source-over'; return s.cv; };
    const big = Math.min(src.box.w, src.box.h) >= ST.bevelFrom;
    // where the light is: the shadow falls away from it, the lit edge faces it
    const side = light < 0.34 ? 1 : light > 0.66 ? -1 : 0;              // +1: light at the left, shadow to the right
    const sh = { x: side * ST.shadowBy, y: side ? 1 : ST.shadowBy };
    const lit = { x: -side, y: -1 };
    const f = p.clear ? null : FOILS[p.colour];

    // 1. the body
    if (p.clear) {
      const a = dark ? (p.raised ? ST.glazeDarkRaised : ST.glazeDarkFlat) : p.raised ? ST.glazeRaised : ST.glazeFlat;
      const tone = dark ? '255,255,255' : ST.glaze;
      const l = gradLine(src.box, side < 0 ? 225 : 135);   // from the corner that faces the light to the far one
      const s = scratch(w, h, k);
      const g = s.cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
      g.addColorStop(0, 'rgba(' + tone + ',' + a[0] + ')');
      g.addColorStop(1, 'rgba(' + tone + ',' + a[1] + ')');
      s.cx.fillStyle = g;
      s.cx.fillRect(0, 0, w, h);
      if (!dark) {
        const g2 = s.cx.createLinearGradient(l.x0, l.y0, l.x1, l.y1);
        g2.addColorStop(0, 'rgba(255,255,255,' + (p.raised ? ST.sheenRaised : ST.sheenFlat) + ')');
        g2.addColorStop(ST.sheenReach, 'rgba(255,255,255,0)');
        s.cx.fillStyle = g2;
        s.cx.fillRect(0, 0, w, h);
      }
      put(inInk(s));
    } else {
      if (paper.previewLine) put(grown(filled(ink, w, h, k, LOOK.foilLine), w, h, k, LOOK.foilOutline));
      const s = scratch(w, h, k);
      if (f.kind === 'holo') {
        // the hologram's colours, smooth, sliding with the light
        const l = gradLine(src.box, f.deg);
        const n = ST.holoShine.length, P = ST.holoPeriod;
        const reach = Math.hypot(src.box.w, src.box.h) + P * 2;
        const shift = (light * P * 1.5) % P;
        s.cx.save();
        s.cx.translate(l.x0, l.y0);
        s.cx.rotate(Math.atan2(l.dy, l.dx));
        const g = s.cx.createLinearGradient(-P - shift, 0, -P - shift + reach + P, 0);
        const total = reach + P;
        for (let d = 0, i = 0; d <= total; d += P / n, i++) g.addColorStop(Math.min(1, d / total), ST.holoShine[i % n]);
        s.cx.fillStyle = g;
        s.cx.fillRect(-P * 2, -reach, reach + P * 4, reach * 2);
        s.cx.restore();
      } else foilFill(s.cx, p.colour, src.box, { deep: true });
      put(inInk(s));
      // hot foil: pressed in: one 1 px shade inside the edge that faces the light (light papers only)
      if (!p.raised && !dark) put(filled(minus(ink, shifted(ink, w, h, k, -lit.x, -lit.y), w, h, k), w, h, k, LOOK.press));
    }

    // 2. raised: an edge that faces the light, a shadow on the far side
    if (p.raised) {
      const s = scratch(w, h, k);
      if (!dark) {
        s.cx.save();
        s.cx.shadowColor = ST.shadow;
        s.cx.shadowBlur = ST.shadowBlur * k;
        s.cx.shadowOffsetX = (w + 2000 + sh.x) * k;
        s.cx.shadowOffsetY = sh.y * k;
        s.cx.drawImage(ink, -(w + 2000), 0, w, h);
        s.cx.restore();
      }
      s.cx.drawImage(filled(shifted(ink, w, h, k, lit.x, lit.y), w, h, k, dark ? ST.rimBlack : ST.rim), 0, 0, w, h);
      s.cx.globalCompositeOperation = 'destination-out';
      s.cx.drawImage(ink, 0, 0, w, h);
      put(s.cv);
      if (big) {
        put(filled(minus(ink, shifted(ink, w, h, k, lit.x, lit.y), w, h, k), w, h, k, dark ? ST.bevelShadeBlack : ST.bevelShade));
        put(filled(minus(ink, shifted(ink, w, h, k, -lit.x, -lit.y), w, h, k), w, h, k, p.clear ? ST.bevelLitGloss : ST.bevelLitFoil));
      }
    }

    // 3. the light: a wide soft sweep, and the narrow streak in its middle
    {
      const a = (SHINE.bandDeg * Math.PI) / 180;
      const nx = Math.cos(a), ny = Math.sin(a);
      const cy0 = card.y + card.h / 2;
      ST.lamps.forEach((lamp) => {
      const cx0 = card.x + (light + lamp[0]) * card.w, P = lamp[1];
      const along = (hw, stops) => {
        const s = scratch(w, h, k);
        const g = s.cx.createLinearGradient(cx0 - nx * hw, cy0 - ny * hw, cx0 + nx * hw, cy0 + ny * hw);
        stops.forEach((q) => g.addColorStop(q[0], q[1]));
        s.cx.fillStyle = g;
        s.cx.globalAlpha = P;
        s.cx.fillRect(0, 0, w, h);
        s.cx.globalAlpha = 1;
        return s;
      };
      const hwS = Math.max(ST.sweepMin, ST.sweepWidth * card.w) / 2;
      const hwB = Math.max(ST.bandMin, ST.bandWidth * card.w) / 2 * (p.clear ? 1 : 1.6);
      const metal = f && f.kind === 'metal';
      const tone = metal ? f.stops[0] : '#ffffff';
      const rgb = [1, 3, 5].map((i) => parseInt(tone.slice(i, i + 2), 16)).join(',');
      const c = (al) => 'rgba(' + rgb + ',' + al + ')';
      if (p.clear) {
        const sw = dark ? (p.raised ? ST.sweepDarkRaised : ST.sweepDarkFlat) : p.raised ? ST.sweepRaised : ST.sweepFlat;
        const bd = dark ? (p.raised ? ST.bandDarkRaised : ST.bandDarkFlat) : p.raised ? ST.bandRaised : ST.bandFlat;
        put(inInk(along(hwS, [[0, c(0)], [0.5, c(sw)], [1, c(0)]])));
        put(inInk(along(hwB, [[0, c(0)], [0.5, c(bd)], [1, c(0)]])));
      } else {
        const dk = ST.foilDark.replace(/[\d.]+\)$/, '0)');
        if (f.kind !== 'flat') put(inInk(along(hwS * 1.5, [[0, dk], [0.2, ST.foilDark], [0.36, dk], [0.64, dk], [0.8, ST.foilDark], [1, dk]])));
        put(inInk(along(hwS, [[0, c(0)], [0.5, c(f.kind === 'flat' ? 0 : ST.foilSweep)], [1, c(0)]])));
        const s = along(hwB, [[0, c(0)], [0.5, c(f.kind === 'flat' ? 0 : metal ? ST.foilBand : 0.6)], [1, c(0)]]);
        if (f.kind === 'glitter') {
          s.cx.fillStyle = '#ffffff';
          for (let ty = src.box.y; ty < src.box.y + src.box.h; ty += f.tile) {
            for (let tx = src.box.x; tx < src.box.x + src.box.w; tx += f.tile) {
              f.light.forEach((q, i) => {
                const d = Math.abs((tx + q[0] - cx0) * nx + (ty + q[1] - cy0) * ny);
                if (d < hwS * (0.5 + 0.25 * (i % 3))) s.cx.fillRect(tx + q[0] - 0.5, ty + q[1] - 0.5, 2, 2);
              });
            }
          }
        }
        put(inInk(s));
      }
      });
    }
    ctx.drawImage(out.cv, ox - pad, oy - pad, w, h);
    return { box: { x: ox + src.box.x - pad, y: oy + src.box.y - pad, w: src.box.w, h: src.box.h } };
  }
