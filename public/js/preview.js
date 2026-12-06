/* Live preview: realistic mockups, 3D view and print-colour (CMYK) proof.
 *
 * Realistic mode bends the design over the product: fabric folds for
 * clothing, a cylinder wrap for mugs and bottles, a puffed surface for
 * cushions, and lighting/texture for flat items. Each output pixel looks up
 * where it comes from in the flat design (displacement) and is then lit
 * (shading), so the artwork follows the product's surface.
 */
(function () {
  'use strict';

  const { t, tr, esc, toast } = POD;
  const S = 2; // render at 2x the 500 x 600 mockup space
  const W = 500;
  const H = 600;

  const loadImg = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

  // ---------- Procedural noise ----------
  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /** Height map of soft fabric folds over the 500 x 600 garment space. */
  function foldField(amount) {
    const h = new Float32Array(W * H);
    const g = (x, y, cx, cy, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * r * r));
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        // Long vertical drape folds that bend gently and grow towards the hem.
        const drape = Math.sin((x - 250) * 0.034 + 1.6 * Math.sin(y * 0.007) + 3 * vnoise(x * 0.004, y * 0.003)) * (0.3 + 0.7 * Math.min(1, Math.max(0, (y - 150) / 360)));
        // Diagonal pull lines from the armpits.
        const armL = Math.sin((x * 0.55 + y * 0.83) * 0.06) * g(x, y, 170, 245, 45);
        const armR = Math.sin((-x * 0.55 + y * 0.83) * 0.06 + 1) * g(x, y, 330, 245, 45);
        const hem = Math.sin(x * 0.07 + 1.3) * g(x, y, 250, 525, 55) * 0.5;
        h[y * W + x] = (drape + armL * 0.8 + armR * 0.8 + hem) * amount;
      }
    }
    return h;
  }
  const fieldCache = new Map();
  function folds(amount) {
    if (!fieldCache.has(amount)) fieldCache.set(amount, foldField(amount));
    return fieldCache.get(amount);
  }

  // ---------- Surface models ----------
  // Each returns, for a point in mockup units: where to sample the flat design
  // (sx, sy), a lighting multiplier and a specular highlight.
  const LIGHT = (() => {
    const l = [-0.45, -0.65, 1];
    const n = Math.hypot(...l);
    return l.map((v) => v / n);
  })();

  function surfaceFor(product, rects) {
    const type = product.model.type;
    const a = rects.trim;
    const cxPrint = a.x + a.w / 2;

    if (type === 'mug' || type === 'bottle') {
      const mug = type === 'mug';
      const cx = mug ? 230 : 250;
      const R = mug ? 110 : 100;
      const top = mug ? 150 : 142;
      const bottom = mug ? 470 : 552;
      const e = R * 0.12;
      return {
        // Below the rim: outside the mug's top opening (an ellipse) and above the base.
        body: (x, y) => Math.abs(x - cx) < R && y > top && y < bottom && (!mug || ((x - cx) / (R + 2)) ** 2 + ((y - 150) / 20) ** 2 > 1),
        at(x, y) {
          const tt = (x - cx) / R;
          if (Math.abs(tt) >= 1) return null;
          const phi = Math.asin(tt);
          const shade = Math.min(1.06, Math.max(0.45, 0.66 + 0.42 * Math.cos(phi + 0.35)));
          const spec = (mug ? 0.42 : 0.55) * Math.exp(-(((phi + 0.6) / (mug ? 0.08 : 0.12)) ** 2)) + (mug ? 0 : 0.15 * Math.exp(-(((phi - 0.9) / 0.1) ** 2)));
          return { sx: cxPrint + phi * R, sy: y + e * (1 - Math.cos(phi)), shade, spec };
        },
      };
    }

    if (type === 'pillow') {
      const cx = 250;
      const cy = 300;
      const hx = 185;
      const hy = 200;
      return {
        body: () => true,
        at(x, y) {
          const rx = (x - cx) / hx;
          const ry = (y - cy) / hy;
          const puff = Math.max(0, (1 - rx * rx) * (1 - ry * ry));
          const k = 1 - 0.07 * puff;
          return { sx: cx + (x - cx) * k, sy: cy + (y - cy) * k, shade: 0.8 + 0.24 * puff - 0.07 * rx - 0.09 * ry, spec: 0.06 * puff * Math.max(0, -rx - ry) };
        },
      };
    }

    if (type === 'card' || type === 'cloth') {
      if (POD.assetId(product) === 'cap') {
        const cx = 250;
        const R = 150;
        return {
          body: () => true,
          at(x, y) {
            const tt = (x - cx) / R;
            if (Math.abs(tt) >= 1) return null;
            const phi = Math.asin(tt);
            return { sx: cx + phi * R, sy: y - 10 * (1 - Math.cos(phi)) + 4 * Math.sin(((y - 210) / 90) * Math.PI), shade: 0.72 + 0.32 * Math.cos(phi + 0.3), spec: 0 };
          },
        };
      }
      const amount = POD.assetId(product) === 'tote' ? 0.9 : 1.6;
      const field = folds(amount);
      const D = 22; // how far the artwork is pushed by the folds
      const K = 7; // how strongly folds catch the light
      return {
        body: () => true,
        at(x, y) {
          const xi = Math.min(W - 2, Math.max(1, Math.round(x)));
          const yi = Math.min(H - 2, Math.max(1, Math.round(y)));
          const hgt = field[yi * W + xi];
          const gx = (field[yi * W + xi + 1] - field[yi * W + xi - 1]) / 2;
          const gy = (field[(yi + 1) * W + xi] - field[(yi - 1) * W + xi]) / 2;
          const nl = Math.hypot(gx * K, gy * K, 1);
          const dot = (-gx * K * LIGHT[0] - gy * K * LIGHT[1] + LIGHT[2]) / nl;
          // Valleys of the folds are a little darker (ambient occlusion).
          const torso = 0.95 + 0.05 * Math.cos(Math.min(Math.PI, Math.abs(x - 250) / 110)); // the body is rounder than a flat sheet
          // Ridges facing the light get a soft sheen, which is what makes folds visible on dark fabric.
          const sheen = Math.max(0, dot - LIGHT[2]) * 0.22;
          return { sx: x - gx * D, sy: y - gy * D, shade: (0.68 + 0.38 * dot + 0.03 * (hgt / amount)) * torso, spec: sheen };
        },
      };
    }

    // Flat products: soft light falloff, plus a gloss stripe on hard plastic.
    const glossy = type === 'case';
    return {
      body: () => true,
      at(x, y) {
        const shade = 1.02 - 0.06 * ((x - 250) / 250) - 0.08 * ((y - 300) / 300);
        const spec = glossy ? 0.16 * Math.exp(-((((x - 160) - (y - 85) * 0.35 - 120) / 22) ** 2)) : 0;
        return { sx: x, sy: y, shade, spec };
      },
    };
  }

  /** Render the design on the product with folds/curvature, lighting and texture. */
  /**
   * A mug printed all the way round: the editor's print is the unrolled wrap. The flat
   * previews show the mug from the side opposite the handle, so the half of the wrap
   * facing you is cut out and laid on the mug's front view, at the same scale.
   */
  function wrapFront(product, entry) {
    const a = entry.rects.trim;
    const halfIn = (Math.PI * ((product.model && product.model.diameterIn) || 3.25)) / 2;
    const half = halfIn * entry.rects.u; // half the way round, in the editor's units
    const R = 110; // the front view's mug (see surfaceFor): 230 ± 110
    const wView = Math.PI * R; // what surfaceFor spreads over the visible half
    const k = wView / half;
    const trim = { x: 230 - wView / 2, y: 310 - (a.h * k) / 2, w: wView, h: a.h * k };
    const ds = entry.designScale || 3;
    const c = document.createElement('canvas');
    c.width = entry.design.width;
    c.height = entry.design.height;
    c.getContext('2d').drawImage(entry.design, (a.x + a.w / 2 - half / 2) * ds, a.y * ds, half * ds, a.h * ds, trim.x * ds, trim.y * ds, trim.w * ds, trim.h * ds);
    const view = { ...entry.side, svg: entry.side.wrap.view, overlay: null };
    return { ...entry, side: view, base: POD.mockupUrl(view, entry.hex || '#ffffff'), overlay: null, design: c, designScale: ds, rects: { ...entry.rects, trim, bleed: trim, u: entry.rects.u * k } };
  }
  /**
   * A design that stands up from the board (model.raised, e.g. the calligraphy panel): a shadow
   * beside it and a lit / shaded rim, `lift` pixels high. Light from the top left, as in the mockups.
   */
  function raise(ctx, design, lift) {
    const w = design.width;
    const h = design.height;
    const layer = (draw) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'));
      return c;
    };
    const d = Math.max(1, lift);
    // The shadow alone (the design cut out of it), falling down and to the right.
    const shadow = layer((x) => {
      x.shadowColor = 'rgba(30, 18, 6, 0.55)';
      x.shadowBlur = d * 0.7;
      x.shadowOffsetX = d * 0.6;
      x.shadowOffsetY = d * 0.8;
      x.drawImage(design, 0, 0);
      x.shadowColor = 'transparent';
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(design, 0, 0);
    });
    // The rim: the design less itself moved by (dx, dy), filled with one colour.
    const rim = (dx, dy, colour) => layer((x) => {
      x.drawImage(design, 0, 0);
      x.globalCompositeOperation = 'destination-out';
      x.drawImage(design, dx, dy);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = colour;
      x.fillRect(0, 0, w, h);
    });
    const e = Math.max(1, d * 0.3);
    ctx.drawImage(shadow, 0, 0);
    ctx.drawImage(rim(e, e, 'rgba(255, 246, 214, 0.75)'), 0, 0);
    ctx.drawImage(rim(-e, -e, 'rgba(60, 38, 8, 0.5)'), 0, 0);
  }

  /** The layer rules (public/js/layers.js), loaded once when a layered design is first drawn. */
  let layersLib = null;
  function loadLayersLib() {
    if (window.POD_LAYERS) return Promise.resolve(window.POD_LAYERS);
    if (!layersLib) {
      layersLib = new Promise((resolve) => {
        const el = document.createElement('script');
        el.src = '/js/layers.js';
        el.onload = () => resolve(window.POD_LAYERS || null);
        el.onerror = () => resolve(null);
        document.head.appendChild(el);
      });
    }
    return layersLib;
  }
  /** A board's outline in the box (x, y, w, h): rect, rounded, round or arch (as `boardPath` in preview3d.js). */
  function layerBoard(ctx, x, y, w, h, cut, r) {
    if (w <= 0 || h <= 0) return;
    if (cut === 'arch') {
      const R = w / 2;
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y + R);
      ctx.arc(x + w / 2, y + R, R, 0, Math.PI, true);
      ctx.closePath();
    } else if (ctx.roundRect && r > 0) ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    else ctx.rect(x, y, w, h);
  }
  /** Does a layer's canvas have anything on it? (An empty layer is not made, so it gets no rim either.) */
  function layerInk(cv) {
    const c = document.createElement('canvas');
    c.width = Math.min(cv.width, 96);
    c.height = Math.max(1, Math.round((cv.height * c.width) / cv.width));
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(cv, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 16) return true;
    return false;
  }
  /**
   * A layered design (model.type 'layered'): the layers bottom to top in their colours, each with a small
   * `raise()` shadow as high as the sheet is thick. `entry.layers` holds one canvas per layer over the trim area.
   */
  async function drawLayers(ctx, product, entry, sel, Wd, Hd) {
    const P = await loadLayersLib();
    const stack = P && P.stack(product, sel || {});
    if (!stack) return false;
    const found = {};
    if (Array.isArray(entry.layers)) for (const l of entry.layers) found[l.id] = l.crop || l.canvas;
    else Object.assign(found, entry.layers);
    const r = entry.rects.trim;
    const u = (entry.rects.u || 1) * S; // pixels per inch
    const backing = stack.find((l) => l.kind === 'backing');
    const cut = backing ? backing.cut : 'rect';
    for (const layer of stack) {
      const cv = found[layer.id];
      if (layer.kind === 'backing' || !cv || !cv.width || !layerInk(cv)) continue;
      const c = document.createElement('canvas');
      c.width = Wd;
      c.height = Hd;
      const x = c.getContext('2d');
      x.drawImage(cv, r.x * S, r.y * S, r.w * S, r.h * S);
      // The layer's rim (a border along each panel's edge, which makes the layer one piece), as the 3D view adds it.
      const rim = layer.kind === 'cut' ? (u * (layer.rimMm || 0)) / 25.4 : 0;
      if (rim > 0) {
        x.beginPath();
        for (const p of P.panelsOf(product)) {
          const bx = (r.x + p.x * r.w) * S;
          const by = (r.y + p.y * r.h) * S;
          const bw = p.w * r.w * S;
          const bh = p.h * r.h * S;
          const rad = cut === 'round' ? Math.min(bw, bh) / 2 : cut === 'rounded' ? (u * (backing.radiusMm || 0)) / 25.4 : 0;
          layerBoard(x, bx, by, bw, bh, cut, rad);
          layerBoard(x, bx + rim, by + rim, bw - 2 * rim, bh - 2 * rim, cut, Math.max(0, rad - rim));
        }
        x.fillStyle = '#000';
        x.fill('evenodd');
      }
      if (layer.kind === 'cut') {
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = layer.material.hex;
        x.fillRect(0, 0, Wd, Hd);
      }
      ctx.drawImage(c, 0, 0);
      if (layer.kind === 'cut') raise(ctx, c, (u * layer.thicknessMm) / 25.4);
    }
    return true;
  }

  async function renderRealistic(product, entry, sel) {
    if (entry.side && entry.side.wrap) entry = wrapFront(product, entry);
    const [baseImg, overImg] = await Promise.all([loadImg(entry.base), entry.overlay ? loadImg(entry.overlay) : null]);
    const Wd = W * S;
    const Hd = H * S;
    const out = document.createElement('canvas');
    out.width = Wd;
    out.height = Hd;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(baseImg, 0, 0, Wd, Hd);
    const base = ctx.getImageData(0, 0, Wd, Hd);
    const bd = base.data;
    let designCv = entry.design;
    if (designCv.width !== Wd) {
      designCv = document.createElement('canvas');
      designCv.width = Wd;
      designCv.height = Hd;
      designCv.getContext('2d').drawImage(entry.design, 0, 0, Wd, Hd);
    }
    const dd = designCv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, Wd, Hd).data;

    const surf = surfaceFor(product, entry.rects);
    const fabric = product.model.material === 'fabric';
    const paper = product.model.material === 'paper';
    const r = entry.rects.bleed;
    const m = 20; // design can be displaced a little beyond the print edge
    const x0 = Math.max(0, Math.floor((r.x - m) * S));
    const x1 = Math.min(Wd, Math.ceil((r.x + r.w + m) * S));
    const y0 = Math.max(0, Math.floor((r.y - m) * S));
    const y1 = Math.min(Hd, Math.ceil((r.y + r.h + m) * S));

    const sample = (fx, fy, outArr) => {
      const xa = Math.floor(fx);
      const ya = Math.floor(fy);
      if (xa < 0 || ya < 0 || xa >= Wd - 1 || ya >= Hd - 1) return false;
      const ax = fx - xa;
      const ay = fy - ya;
      const i00 = (ya * Wd + xa) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + Wd * 4;
      const i11 = i01 + 4;
      // Interpolate premultiplied colour so soft edges don't pick up dark fringes.
      const a00 = dd[i00 + 3];
      const a10 = dd[i10 + 3];
      const a01 = dd[i01 + 3];
      const a11 = dd[i11 + 3];
      const w00 = (1 - ax) * (1 - ay);
      const w10 = ax * (1 - ay);
      const w01 = (1 - ax) * ay;
      const w11 = ax * ay;
      for (let c = 0; c < 3; c++) {
        outArr[c] = (dd[i00 + c] * a00 * w00 + dd[i10 + c] * a10 * w10 + dd[i01 + c] * a01 * w01 + dd[i11 + c] * a11 * w11) / 255;
      }
      outArr[3] = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
      return true;
    };
    const px = [0, 0, 0, 0];

    for (let y = 0; y < Hd; y++) {
      const my = y / S;
      for (let x = 0; x < Wd; x++) {
        const i = (y * Wd + x) * 4;
        if (bd[i + 3] === 0) continue;
        const mx = x / S;
        const g = surf.body(mx, my) ? surf.at(mx, my) : null;
        if (!g) continue;
        const grain = fabric ? (hash(x, y) - 0.5) * 0.07 + 0.025 * Math.sin(x * 1.7) * Math.sin(y * 1.7) : paper ? (hash(x, y) - 0.5) * 0.03 : 0;
        const k = g.shade + grain;
        const sp = g.spec * 255;
        const br = bd[i];
        const bg = bd[i + 1];
        const bb = bd[i + 2];
        const baseLum = (0.299 * br + 0.587 * bg + 0.114 * bb) / 255;
        let r0 = br * k + sp;
        let g0 = bg * k + sp;
        let b0 = bb * k + sp;
        if (x >= x0 && x < x1 && y >= y0 && y < y1 && sample(g.sx * S, g.sy * S, px) && px[3] > 0) {
          const al = px[3] / 255;
          // A little of the fabric shows through the ink on light garments.
          const absorb = fabric ? 0.1 : 0;
          const ink = (c) => (c * (1 - absorb) + (c * baseLum) * absorb) * k + sp * 0.8;
          r0 = r0 * (1 - al) + ink(px[0] / al) * al;
          g0 = g0 * (1 - al) + ink(px[1] / al) * al;
          b0 = b0 * (1 - al) + ink(px[2] / al) * al;
        }
        bd[i] = r0;
        bd[i + 1] = g0;
        bd[i + 2] = b0;
      }
    }
    ctx.putImageData(base, 0, 0);
    // Laser-cut pieces (cake toppers, hanging decorations) are the product themselves, not printed on it:
    // shown whole, also where the drawing has nothing behind them.
    if (product.laser && product.laser.kind === 'cut' && !(entry.layers && product.model.type === 'layered' && await drawLayers(ctx, product, entry, sel, Wd, Hd))) ctx.drawImage(designCv, 0, 0, Wd, Hd);
    if (product.model.raised) raise(ctx, designCv, (entry.rects.u || 1) * S * product.model.raised);
    if (overImg) ctx.drawImage(overImg, 0, 0, Wd, Hd);
    out.pxPerIn = (entry.rects.u || 1) * S;
    const fa = entry.rects.trim; // where the print is (for "Zoom to the design")
    out.focus = { x: (fa.x + fa.w / 2) / W, y: (fa.y + fa.h / 2) / H, w: fa.w / W };
    return out;
  }

  // ---------- Photo mockups ----------
  const photoCache = new Map();
  const PHOTO_W = 1000; // photo-mockups.js coordinates are pixels of a 1000-px-wide photo
  /** Pixels of an image drawn at an exact size (CDNs may serve photos and masks resized). */
  function pixels(img, w = img.naturalWidth, h = img.naturalHeight) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  }
  function boxBlur(src, W, H, r) {
    const tmp = new Float32Array(W * H);
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += src[y * W + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = acc / (2 * r + 1);
        acc += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) {
        out[y * W + x] = acc / (2 * r + 1);
        acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x];
      }
    }
    return out;
  }
  /** Decode a photo + mask once: pixels, brightness, smoothed brightness (for folds) and the white point. */
  function loadPhoto(cfg) {
    if (!photoCache.has(cfg.src)) {
      photoCache.set(cfg.src, Promise.all([loadImg(cfg.src), loadImg(cfg.mask)]).then(([ph, mk]) => {
        // Work in the photo coordinate space (1000 px wide) whatever size was served.
        const W = PHOTO_W;
        const H = Math.round((PHOTO_W * ph.naturalHeight) / ph.naturalWidth);
        const pd = pixels(ph, W, H);
        const md = pixels(mk, W, H);
        const lum = new Float32Array(W * H);
        for (let i = 0; i < W * H; i++) lum[i] = (0.299 * pd[i * 4] + 0.587 * pd[i * 4 + 1] + 0.114 * pd[i * 4 + 2]) / 255;
        const blur = boxBlur(boxBlur(lum, W, H, 5), W, H, 5);
        const samples = [];
        for (let i = 0; i < W * H; i += 7) if (md[i * 4] > 200) samples.push(lum[i]);
        samples.sort((a, b) => a - b);
        const white = samples.length ? samples[Math.floor(samples.length * 0.95)] : 1;
        // Bounding box of the product, so the 3D cut-out has no empty margins.
        let bx0 = W;
        let by0 = H;
        let bx1 = 0;
        let by1 = 0;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (md[(y * W + x) * 4] > 20) {
              if (x < bx0) bx0 = x;
              if (x > bx1) bx1 = x;
              if (y < by0) by0 = y;
              if (y > by1) by1 = y;
            }
          }
        }
        const bbox = { x: bx0, y: by0, w: Math.max(1, bx1 - bx0 + 1), h: Math.max(1, by1 - by0 + 1) };
        return { W, H, pd, md, lum, blur, white, bbox };
      }));
    }
    return photoCache.get(cfg.src);
  }
  const hexRgb = (hex) => {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  /**
   * Put the design on a real product photo. The product is recoloured from
   * the photo's own brightness (so folds, stitching and shadows stay), the
   * design is warped into the measured print area and lit by the photo.
   */
  async function renderPhoto(product, entry, cfg, colorHex, withDesign = true) {
    if (window.POD_PHOTOS && window.POD_PHOTOS.shotFor) cfg = window.POD_PHOTOS.shotFor(cfg, colorHex); // a photo taken in this colour
    const ph = await loadPhoto(cfg);
    const { W, H, pd, md, lum, blur, white, bbox } = ph;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    const img = ctx.createImageData(W, H);
    const od = img.data;
    od.set(pd);

    // 1. Recolour the product (unless it is the colour that was photographed).
    const base = hexRgb(cfg.base || '#ffffff');
    const target = hexRgb(colorHex);
    const recolour = target.some((v, i) => Math.abs(v - base[i]) > 6);
    const dark = (0.299 * target[0] + 0.587 * target[1] + 0.114 * target[2]) / 255 < 0.35;
    const paper = cfg.paper;
    if (recolour) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const m = md[i * 4] / 255;
          if (m === 0) continue;
          if (paper && x >= paper.x && x < paper.x + paper.w && y >= paper.y && y < paper.y + paper.h) continue;
          const sh = lum[i] / white;
          for (let c = 0; c < 3; c++) {
            const base0 = base[c] / 255;
            let v = target[c] * Math.min(sh, 1) / Math.max(0.2, base0) * base0;
            if (sh > 1) v += (255 - v) * (sh - 1) * 2;
            if (dark) v += (sh - 1) * 70; // keep folds visible on dark colours
            od[i * 4 + c] = pd[i * 4 + c] * (1 - m) + v * m;
          }
        }
      }
    }

    // 2. Warp the design into the print area.
    if (withDesign && entry.hasDesign) {
      const side = entry.side;
      const trim = entry.rects.trim;
      const aspect = trim.w / trim.h;
      const r = window.POD_PHOTOS.rectFor(cfg, aspect);
      // The photo's print rect matches the side's standard print area; a garment
      // size or a moved print area puts the print somewhere else on the photo.
      const std = side.printArea;
      if (std && (trim.x !== std.x || trim.y !== std.y || trim.w !== std.w || trim.h !== std.h)) {
        const kx = r.w / std.w;
        const ky = r.h / std.h;
        const nr = { x: r.x + (trim.x - std.x) * kx, y: r.y + (trim.y - std.y) * ky, w: trim.w * kx, h: trim.h * ky };
        Object.assign(r, nr);
      }
      const ds = entry.designScale || S;
      const DW = entry.design.width;
      const dd = entry.design.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, DW, entry.design.height).data;
      const tx = trim.x * ds;
      const ty = trim.y * ds;
      const tw = trim.w * ds;
      const th = trim.h * ds;
      // Map a point in the print box to 0..1 of the design (cover-fit crops the overflow).
      let mapU;
      let mapV;
      if (cfg.fit === 'cover' && r.w / r.h > aspect) {
        const sh = r.w / aspect;
        mapU = (x) => (x - r.x) / r.w;
        mapV = (y) => (y - r.y + (sh - r.h) / 2) / sh;
      } else if (cfg.fit === 'cover') {
        const sw = r.h * aspect;
        mapU = (x) => (x - r.x + (sw - r.w) / 2) / sw;
        mapV = (y) => (y - r.y) / r.h;
      } else {
        mapU = (x) => (x - r.x) / r.w;
        mapV = (y) => (y - r.y) / r.h;
      }
      const cyl = cfg.warp === 'cylinder' ? cfg.cyl : null;
      out.focus = { x: (r.x + r.w / 2) / W, y: (r.y + r.h / 2) / H, w: Math.min(r.w, cyl ? 2 * cyl.R : r.w) / W };
      // A turned model: the print wraps round the torso (an upright elliptical cylinder).
      // Screen x = cx + R·sin(t + φ), where t is the angle round the body that the
      // straight-on photo shows at ref.cx + ref.a·sin(t). Scaled to this photo by
      // its collar-to-hem height, and to its measured torso width.
      let turn = null;
      if (cfg.turn) {
        const T = cfg.turn;
        const sy = (T.bot - T.top) / (T.ref.bot - T.ref.top);
        const th = (T.theta * Math.PI) / 180;
        let A = T.ref.a * sy;
        let B = T.depth * sy;
        const k = T.half / Math.hypot(A * Math.cos(th), B * Math.sin(th));
        A *= k;
        B *= k;
        const R = Math.hypot(A * Math.cos(th), B * Math.sin(th));
        turn = { T, sy, R, phi: Math.atan2(B * Math.sin(th), A * Math.cos(th)) };
      }
      const fabric = cfg.warp === 'fabric';
      const pillow = cfg.warp === 'pillow';
      const keepDark = cfg.keepDark || 0;
      const pad = 12;
      const kk = W / 1000; // photo coordinates are for a 1000-px-wide photo
      const x0 = Math.max(1, Math.floor((turn ? (turn.T.cx - turn.R) * kk : cyl ? cyl.cx - cyl.R : r.x) - pad));
      const x1 = Math.min(W - 2, Math.ceil((turn ? (turn.T.cx + turn.R) * kk : cyl ? cyl.cx + cyl.R : r.x + r.w) + pad));
      const y0 = Math.max(1, Math.floor((turn ? (turn.T.top + (r.y / kk - turn.T.ref.top) * turn.sy) * kk : r.y) - pad));
      const y1 = Math.min(H - 2, Math.ceil((turn ? (turn.T.top + (r.y / kk + r.h / kk - turn.T.ref.top) * turn.sy) * kk : r.y + r.h) + pad));
      const px = [0, 0, 0, 0];
      const sample = (fx, fy) => {
        const xa = Math.floor(fx);
        const ya = Math.floor(fy);
        if (xa < 0 || ya < 0 || xa >= DW - 1 || ya >= entry.design.height - 1) return false;
        const ax = fx - xa;
        const ay = fy - ya;
        const i00 = (ya * DW + xa) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + DW * 4;
        const i11 = i01 + 4;
        const w00 = (1 - ax) * (1 - ay);
        const w10 = ax * (1 - ay);
        const w01 = (1 - ax) * ay;
        const w11 = ax * ay;
        const a00 = dd[i00 + 3];
        const a10 = dd[i10 + 3];
        const a01 = dd[i01 + 3];
        const a11 = dd[i11 + 3];
        for (let c = 0; c < 3; c++) px[c] = (dd[i00 + c] * a00 * w00 + dd[i10 + c] * a10 * w10 + dd[i01 + c] * a01 * w01 + dd[i11 + c] * a11 * w11) / 255;
        px[3] = a00 * w00 + a10 * w10 + a01 * w01 + a11 * w11;
        return true;
      };
      const D = 260; // fold displacement strength (pixels per unit of brightness slope)
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * W + x;
          const m = md[i * 4] / 255;
          if (m === 0 || lum[i] < keepDark) continue;
          let fx = x;
          let fy = y;
          if (turn) {
            const q = (x / kk - turn.T.cx) / turn.R;
            if (Math.abs(q) >= 0.995) continue;
            const t = Math.asin(q) - turn.phi;
            if (Math.abs(t) >= Math.PI / 2) continue; // round the side: hidden
            fx = (turn.T.ref.cx + turn.T.ref.a * Math.sin(t)) * kk;
            fy = (turn.T.ref.top + (y / kk - turn.T.top) / turn.sy) * kk;
            const gx = (blur[i + 2] - blur[i - 2]) / 4;
            const gy = (blur[i + 2 * W] - blur[i - 2 * W]) / 4;
            fx += Math.max(-5, Math.min(5, gx * D));
            fy += Math.max(-5, Math.min(5, gy * D));
          } else if (cyl) {
            const t = (x - cyl.cx) / cyl.R;
            if (Math.abs(t) >= 0.999) continue;
            fx = cyl.cx + Math.asin(t) * cyl.R;
          } else if (fabric) {
            const gx = (blur[i + 2] - blur[i - 2]) / 4;
            const gy = (blur[i + 2 * W] - blur[i - 2 * W]) / 4;
            fx = x + Math.max(-7, Math.min(7, gx * D));
            fy = y + Math.max(-7, Math.min(7, gy * D));
          } else if (pillow) {
            const nx = (x - (r.x + r.w / 2)) / (r.w / 2);
            const ny = (y - (r.y + r.h / 2)) / (r.h / 2);
            const puff = Math.max(0, (1 - nx * nx) * (1 - ny * ny));
            const k = 1 - 0.05 * puff;
            fx = r.x + r.w / 2 + (x - (r.x + r.w / 2)) * k;
            fy = r.y + r.h / 2 + (y - (r.y + r.h / 2)) * k;
          }
          const u = mapU(fx);
          const v = mapV(fy);
          if (u < 0 || u > 1 || v < 0 || v > 1) continue;
          if (!sample(tx + u * tw, ty + v * th) || px[3] < 1) continue;
          const al = (px[3] / 255) * m;
          // Light the ink with the photo; let the fabric texture show through.
          const shade = Math.max(0.35, Math.min(1.06, lum[i] / white));
          const tex = fabric ? 1 + (lum[i] - blur[i]) * 1.6 : 1;
          for (let c = 0; c < 3; c++) {
            const ink = (px[c] / (px[3] / 255)) * shade * tex;
            od[i * 4 + c] = od[i * 4 + c] * (1 - al) + ink * al;
          }
        }
      }
      out.pxPerIn = r.w / entry.side.printWidthIn;
    }
    ctx.putImageData(img, 0, 0);

    // A cut-out copy (transparent background, cropped to the product) for the 3D view.
    const cut = document.createElement('canvas');
    cut.width = bbox.w;
    cut.height = bbox.h;
    const cctx = cut.getContext('2d');
    const cimg = cctx.createImageData(bbox.w, bbox.h);
    for (let y = 0; y < bbox.h; y++) {
      for (let x = 0; x < bbox.w; x++) {
        const si = ((y + bbox.y) * W + (x + bbox.x)) * 4;
        const di = (y * bbox.w + x) * 4;
        cimg.data[di] = od[si];
        cimg.data[di + 1] = od[si + 1];
        cimg.data[di + 2] = od[si + 2];
        cimg.data[di + 3] = md[si];
      }
    }
    cctx.putImageData(cimg, 0, 0);
    out.cutout = cut;
    out.productMask = md; // for sizedPicture (garment sizes)
    if (!out.pxPerIn) {
      const aspect = entry.rects.trim.w / entry.rects.trim.h;
      out.pxPerIn = window.POD_PHOTOS.rectFor(cfg, aspect).w / entry.side.printWidthIn;
    }
    return out;
  }
  // A print all the way round has its own photo (the mug seen from opposite the handle).
  const photoFor = (product, sideId) => {
    if (!window.POD_PHOTOS) return null;
    const wrap = (product.sides.find((s) => s.id === sideId) || {}).wrap;
    return window.POD_PHOTOS[`${POD.assetId(product)}:${sideId}${wrap ? ':wrap' : ''}`] || null;
  };
  /** Model photos for a product side ("On a model" view); [] if none. (Products made from another one: that one's.) */
  const modelsFor = (product, sideId) => (window.POD_MODELS && window.POD_MODELS[`${POD.assetId(product)}:${sideId}`]) || [];

  // ---------- Modal ----------
  const $ = (id) => document.getElementById(id);
  let state = null;
  let three = null;

  // ---------- «شوفه في مكانك» / View in your room (#323, Management's yes of 5 Dec 2026) ----------
  // For the six pilot products the window gets the tab «في أوضة», the real size with size lines in 3D, the choices row and, on
  // computers, the code (public/js/view-room.js, with the drawing public/js/room-draw.js and the words public/js/i18n-room.js).
  // Those files load only while the switch is on (the catalogue's `viewRoom`, M7: off for customers until Management says) and
  // only when they are needed: with the switch off nothing new loads and the window is exactly as before. One copy for the
  // three pages: the window adds its parts itself, so no page carries markup for them.
  let vrLoading = null;
  const loadScript = (src) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => no(new Error(t('msg.network')));
    document.head.appendChild(s);
  });
  const loadCss = (href) => new Promise((ok) => {
    if (document.querySelector(`link[href="${href}"]`)) return ok();
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
    l.onload = ok;
    l.onerror = ok; // (unstyled is still usable; the drawing has its own colours)
    document.head.appendChild(l);
  });
  /** window.POD_VR once loaded, or null (the switch is off, or this page has no catalogue). */
  function vrModule() {
    if (window.POD_VR) return Promise.resolve(window.POD_VR);
    if (!POD.loadCatalog) return Promise.resolve(null);
    if (!vrLoading) {
      vrLoading = (async () => {
        let catalog;
        try { catalog = await POD.loadCatalog(); } catch (e) { vrLoading = null; return null; } // (asked again next time)
        if (!catalog || catalog.viewRoom !== true) return null;
        await Promise.all([loadCss('/css/room-draw.css'), loadCss('/css/view-room.css')]);
        if (!(window.POD_STRINGS || {})['ar.btn']) await loadScript('/js/i18n-room.js');
        if (!window.POD_ROOM) await loadScript('/js/room-draw.js');
        if (!window.POD_VR) await loadScript('/js/view-room.js');
        return window.POD_VR || null;
      })().catch(() => { vrLoading = null; return null; });
    }
    return vrLoading;
  }
  /** What view-room.js may do with the window. */
  const vrHost = {
    state: () => state,
    show: () => state && show(),
    goTab: (tab) => {
      if (!state) return;
      state.tab = tab;
      show();
    },
    update: (next) => update(next),
    three: () => three,
    zoomable: (el) => zoomable(el),
  };
  let openSeq = 0;

  // Back on a phone closes the preview and keeps the customer on the page (#244): one step in the history while it's open.
  let backDone = null;
  function close() {
    if (state && state.vr) state.vr.onClose(); // (#323: the sheet and the room's watcher go with the window)
    $('pv').hidden = true;
    if (backDone) { const done = backDone; backDone = null; done(); }
    if (three) {
      three.dispose();
      three = null;
    }
    state = null;
  }

  /**
   * The realistic picture of a side, cached. Takes the side id and `mode`: false (the picture as the customer sees it: on a side with finishes
   * every finish in its look in the light, #340 F8a), true (`plain`: the print only, without any finish), or 'old' (the #306 union shine,
   * which the 3D scene still bakes until F8b). Returns a promise of the canvas. Why: the «ألوان الطباعة» proof and the finishes tab's «التصميم»
   * view want the plain picture; a side without finish data is drawn exactly as before (same entry, same cache).
   */
  async function realisticFor(sideId, mode = false) {
    const entry = state.sides.find((s) => s.side.id === sideId);
    const plain = mode === true;
    if ((plain || mode === 'old') && !glossHas(entry)) return realisticFor(sideId);
    const cache = plain ? (state.realPlain = state.realPlain || {}) : mode === 'old' ? (state.realOld = state.realOld || {}) : state.real;
    if (!cache[sideId]) {
      const cfg = photoFor(state.product, sideId);
      let layer = entry.design;
      if (plain) layer = entry.design;
      else if (mode === 'old') layer = glossDesign(entry, 'shine', shownK(entry));
      else if (finishy(entry)) layer = stillLayer(entry, shownK(entry));
      else if (glossHas(entry)) layer = glossDesign(entry, 'shine', shownK(entry));
      const shown = layer === entry.design ? entry : withDesign(entry, layer);
      // Real photo when there is one; the drawn mockup otherwise (or if the photo fails to load).
      cache[sideId] = cfg
        ? renderPhoto(state.product, shown, cfg, state.color.hex).catch(() => renderRealistic(state.product, shown))
        : renderRealistic(state.product, shown, { colorId: state.color.id, sizeId: state.sizeId, options: state.options });
    }
    return cache[sideId];
  }

  // ---------- Raised gloss (#306 stage D2): the «اللمعة» tab and the shine (build file points 6 and 11) ----------
  // A side entry with `gloss: { mask }` (public/js/editor.js glossPreviewData) is "glossy". Everything below does nothing for an
  // entry without it, so admin.html, design.html, coming-soon.html and every product without a gloss option behave as before.
  const GLOSS_VIEWS = ['art', 'only', 'over']; // «التصميم» · «اللمعة بس» · «اللمعة فوق التصميم»

  /** A copy of a side entry with another design layer. Takes the entry and the layer. Returns the entry. Why: a view is the same card drawn from a different layer. */
  const withDesign = (entry, design) => ({ ...entry, design });

  /** Does this side carry gloss data the drawing module can use? Takes an entry. Returns true or false. Why: the one test every gloss path starts with (#306). */
  const glossy = (entry) => Boolean(entry && entry.gloss && entry.gloss.mask && window.POD_GLOSS_DRAW);

  /**
   * The card's box in the layer's pixels (the trim). Takes a glossy entry. Returns { x, y, w, h } whole pixels.
   * Why: the mask is empty outside the trim and the band is a share of the card's width, so every drawing works inside it.
   */
  function glossBox(entry) {
    const r = entry.rects.trim;
    const sc = entry.designScale || 3;
    return window.POD_GLOSS_DRAW.boxOf({ x: r.x * sc, y: r.y * sc, w: r.w * sc, h: r.h * sc }, entry.gloss.mask);
  }

  /**
   * Is anything glossed on this side? Takes an entry. Returns true when the entry is glossy AND some shape exists (worked out
   * once, kept on the entry). Why: "gloss on, nothing glossed" shows the views without gloss and `gloss.pv.none` (build file
   * "States and edge cases"), and Realistic / 3D then add nothing.
   */
  function glossHas(entry) {
    if (!glossy(entry)) return false;
    if (entry.gloss.has === undefined) entry.gloss.has = window.POD_GLOSS_DRAW.inked(entry.gloss.mask, glossBox(entry));
    return entry.gloss.has;
  }

  /**
   * Layer pixels per pixel on screen for the Realistic / gloss pictures. Takes an entry. Returns a number (3 or more on a phone).
   * Why: LOOK's numbers (1.5 px lines, 1 px rim) are pixels at the size the card is SHOWN (ds-check addendum section 3);
   * the picture fills the preview's body (object-fit: contain, 500 x 600 units), so a unit is min(width/500, height/600) screen px.
   */
  function shownK(entry) {
    const body = $('pv-body');
    const bw = body ? body.clientWidth : 0;
    const bh = body ? body.clientHeight : 0;
    const perUnit = bw > 50 && bh > 50 ? Math.min(bw / W, bh / H) : 1;
    return (entry.designScale || 3) / perUnit;
  }

  /**
   * The design layer for one look of a glossed side. Takes the entry, the look ('shine' | 'art' | 'only' | 'over') and k.
   * Returns a canvas (the entry's own layer for 'art', and for everything when nothing is glossed; a blank layer for 'only'
   * then). Why: build file point 11. 'shine' is the Realistic look (rim, shadow and the band at 58% of the card's width, no
   * violet); 'only' and 'over' are the «اللمعة» tab's violet views.
   */
  function glossDesign(entry, look, k) {
    const D = window.POD_GLOSS_DRAW;
    if (!glossHas(entry)) {
      if (look !== 'only') return entry.design;
      const blank = document.createElement('canvas');
      blank.width = entry.design.width;
      blank.height = entry.design.height;
      return blank;
    }
    const box = glossBox(entry);
    if (finishy(entry) && (look === 'only' || look === 'over')) return legendLayer(entry, look, k, null); // (#340 F8a: each pass in its own legend look)
    if (look === 'only') return D.onlyView(entry.gloss.mask, box, k);
    if (look === 'over') return D.overView(entry.design, entry.gloss.mask, box, k);
    if (look === 'shine') return D.shine(entry.design, entry.gloss.mask, box, k, D.SHINE.bandAt);
    return entry.design;
  }

  // ---------- Finishes (#340 stage F8a): every finish's look in Realistic, the chips, the close-up, the «التشطيبات» tab ----------
  // Management (6 Dec 2026, "Yes and do recommended for all"; his test of 5 Dec: "must show well in editor and in preview"). The side's data
  // (public/js/editor.js glossPreviewData) carries one mask per pass; public/js/gloss-draw.js `still` draws a pass's look in the light and
  // `paintFinish` its legend look. A side WITHOUT `gloss.passes` (an older caller, a page that passes only `mask`) keeps the #306 code above, and
  // a page without any gloss data never gets here: nothing below runs for it.

  /** Does this side carry per-pass finish data the drawing modules can use? Takes an entry. Returns true or false. Why: the one test every F8a path starts with. */
  const finishy = (entry) => Boolean(glossy(entry) && entry.gloss.passes && entry.gloss.passes.length && window.POD_FINISH_MARK && glossHas(entry));
  const FIN_TABS = ['real', '3d', 'gloss']; // the tabs the chips show under (not the print colours tab, not a model, not a booklet)

  /** One pass's layer, drawn into a scratch canvas of the card's box. Takes the entry, k, and a function (scratch, box, w, h, ink-maker) that draws. Returns the full-size canvas (the design's size) with that layer at the box. */
  function layerOver(base, entry, k, draw) {
    const D = window.POD_GLOSS_DRAW;
    const box = glossBox(entry);
    const w = box.w / k;
    const h = box.h / k;
    const layer = D.scratch(w, h, k);
    draw(layer.cx, w, h, (p) => D.shape(partOf(entry, p), D.ZERO, w, h, k));
    base.getContext('2d').drawImage(layer.cv, box.x, box.y);
    return base;
  }

  /**
   * The Realistic layer of a side with finishes: the design with the sheet's soft shade over it (light papers) and every pass in its look in the
   * light at rest (never none), in the product's passes order. Takes the entry and k (layer pixels per screen pixel). Returns a new canvas the size
   * of the design layer. Why: ds-check-customer 8.1 and 9; build file part 9 ("Realistic and 3D show every finish in its look").
   */
  function stillLayer(entry, k) {
    const D = window.POD_GLOSS_DRAW;
    const paper = entry.gloss.paper || 'white';
    return layerOver(D.copy(entry.design), entry, k, (cx, w, h, ink) => {
      if (paper !== 'black') D.shade(cx, { light: D.SHINE.bandAt, card: { x: 0, y: 0, w, h } });
      entry.gloss.passes.forEach((p) => D.still(cx, ink(p), p.pass, { w, h, k, paper, light: D.SHINE.bandAt, card: { x: 0, y: 0, w, h } }));
    });
  }

  /**
   * The finishes tab's «فوق التصميم» / «بس» layer: each pass (or only `only`) in its legend look, the editor's (`paintFinish`: the violet hatch of a
   * clear gloss, solid metal for a foil, the lift edge for a raised one), over the design or alone. Takes the entry, the look, k and a pass id or null.
   * Returns a new canvas the size of the design layer.
   */
  function legendLayer(entry, look, k, only) {
    const D = window.POD_GLOSS_DRAW;
    const paper = entry.gloss.paper || 'white';
    let base;
    if (look === 'only') {
      base = document.createElement('canvas');
      base.width = entry.design.width;
      base.height = entry.design.height;
    } else base = D.copy(entry.design);
    return layerOver(base, entry, k, (cx, w, h, ink) => {
      entry.gloss.passes.filter((p) => !only || p.pass === only).forEach((p) => D.paintFinish(cx, ink(p), p.pass, { w, h, k, paper }));
    });
  }

  /**
   * A pass's mask over the card's box, as a canvas of the box's size. Takes the entry and the pass { mask, x, y }. Returns the canvas. Why: the editor sends a
   * pass mask as the trim box only, with its offset in the union's pixels (memory); an older shape (a whole-mockup mask, no x) is cut to the box here.
   */
  function partOf(entry, p) {
    const D = window.POD_GLOSS_DRAW;
    const box = glossBox(entry);
    if (p.x === undefined) return D.part(p.mask, box);
    if (p.x === box.x && p.y === box.y && p.mask.width === box.w && p.mask.height === box.h) return p.mask;
    const out = document.createElement('canvas');
    out.width = box.w;
    out.height = box.h;
    out.getContext('2d').drawImage(p.mask, p.x - box.x, p.y - box.y);
    return out;
  }

  /** The box (mockup units) of one pass's parts on the card, or null. Takes the entry and the pass id. Why: the close-up frames it. Worked out once. */
  function passBox(entry, pass) {
    const p = entry.gloss.passes.find((q) => q.pass === pass);
    if (!p) return null;
    if (p.box === undefined) {
      const box = glossBox(entry);
      const d = partOf(entry, p).getContext('2d', { willReadFrequently: true }).getImageData(0, 0, box.w, box.h).data;
      let x0 = box.w; let y0 = box.h; let x1 = -1; let y1 = -1;
      for (let y = 0, i = 3; y < box.h; y++) for (let x = 0; x < box.w; x++, i += 4) if (d[i] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const sc = entry.designScale || 3;
      p.box = x1 < 0 ? null : { x: (box.x + x0) / sc, y: (box.y + y0) / sc, w: (x1 - x0 + 1) / sc, h: (y1 - y0 + 1) / sc };
    }
    return p.box;
  }

  /**
   * The frame of a chip's close-up, in the side's mockup units. Takes the parts' box, the card's trim rectangle and the picture box's aspect (w / h).
   * Returns { x, y, w, h }: the picture comes close until the parts fill about two thirds of its width (as close as holds them all when they are far
   * apart), never nearer than 15% of the card's width and never past the card's edge. Why: build file part 9 ("until they fill about two thirds of the width").
   */
  function cropFor(pbox, trim, aspect) {
    const need = Math.max(pbox.w / FIN_FILL, (pbox.h / FIN_FILL) * aspect);
    const w = Math.min(Math.max(need, trim.w * 0.15), trim.w, trim.h * aspect);
    const h = w / aspect;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    return { x: clamp(pbox.x + pbox.w / 2 - w / 2, trim.x, trim.x + trim.w - w), y: clamp(pbox.y + pbox.h / 2 - h / 2, trim.y, trim.y + trim.h - h), w, h };
  }
  const FIN_FILL = 2 / 3;

  /**
   * A chip's close-up picture: the FLAT piece (the paper, the design and the finishes; not the product's mockup or photo, which cannot be redrawn
   * at a size of its own) cropped to one pass's parts, DRAWN at its own size through the editor's close-up export (up to 2400 px wide; 1800 on a
   * touch screen), not the 1,000 px picture scaled. Takes the entry, the look ('still' = every finish in its look in the light; 'over' / 'only' = the
   * finishes tab's, that pass alone; 'art' = the print alone) and the pass id. Returns a promise of the canvas. Cached by the caller.
   */
  async function closeFor(entry, look, pass) {
    const D = window.POD_GLOSS_DRAW;
    const pbox = passBox(entry, pass);
    if (!pbox || !entry.gloss.closeUp) return null;
    const body = $('pv-body');
    const bw = (body && body.clientWidth) || 330;
    const bh = (body && body.clientHeight) || 400;
    const trim = entry.rects.trim;
    const crop = cropFor(pbox, trim, Math.max(0.5, Math.min(2.5, bw / Math.max(60, bh))));
    const LW = window.matchMedia('(pointer: coarse)').matches ? 1800 : 2400;
    const data = await entry.gloss.closeUp(crop, Math.min(LW / crop.w, Math.sqrt(5.5e6 / (crop.w * crop.h))));
    const W0 = data.design.width;
    const H0 = data.design.height;
    const cssW = Math.max(60, bw); // the size it is SHOWN at: LOOK's numbers are screen pixels (a part drawn bigger than that is a close-up)
    const k = W0 / cssW;
    const cssH = H0 / k;
    const pu = data.scale / k; // screen px per mockup unit in this picture
    const card = { x: (trim.x - crop.x) * pu, y: (trim.y - crop.y) * pu, w: trim.w * pu, h: trim.h * pu };
    const paper = entry.gloss.paper || 'white';
    const out = document.createElement('canvas');
    out.width = W0;
    out.height = H0;
    const ox = out.getContext('2d');
    ox.fillStyle = state.color.hex;
    ox.fillRect(0, 0, W0, H0);
    if (look !== 'only') ox.drawImage(data.design, 0, 0);
    const layer = D.scratch(cssW, cssH, k);
    const inkOf = (mask) => D.shape(mask, D.ZERO, cssW, cssH, k);
    const has = (mask) => D.inked(mask, { x: 0, y: 0, w: mask.width, h: mask.height });
    if (look === 'still') {
      if (paper !== 'black') D.shade(layer.cx, { light: D.SHINE.bandAt, card });
      data.passes.filter((p) => has(p.mask)).forEach((p) => D.still(layer.cx, inkOf(p.mask), p.pass, { w: cssW, h: cssH, k, paper, light: D.SHINE.bandAt, card }));
    } else if (look === 'over' || look === 'only') {
      data.passes.filter((p) => p.pass === pass && has(p.mask)).forEach((p) => D.paintFinish(layer.cx, inkOf(p.mask), p.pass, { w: cssW, h: cssH, k, paper }));
    }
    ox.drawImage(layer.cv, 0, 0);
    return out;
  }

  /** The picture of a chip's close-up for the tab now shown, cached per look, side, pass and picture size. Returns a promise of a canvas or null. */
  function closePicture(sideId, look, pass) {
    const entry = state.sides.find((s) => s.side.id === sideId);
    const body = $('pv-body');
    const key = `${sideId}:${look}:${pass}:${(body && body.clientWidth) || 0}x${(body && body.clientHeight) || 0}`;
    const cache = (state.closePics = state.closePics || {});
    if (!cache[key]) cache[key] = closeFor(entry, look, pass).catch((e) => { delete cache[key]; throw e; });
    return cache[key];
  }

  /** The side whose chips show under a tab, or null. Takes the tab and the side shown. Returns the entry: the side shown if it has finishes; in 3D (no side is shown) the first side that does. */
  function chipEntry(tab, sideId) {
    if (!FIN_TABS.includes(tab)) return null;
    const own = state.sides.find((s) => s.side.id === sideId);
    if (finishy(own)) return own;
    return tab === '3d' ? state.sides.find(finishy) || null : null;
  }

  /**
   * Name and mark of a pass for a chip. On a phone the two clear glosses take their short names («لمعة بارزة», not «لمعة بارزة 3D»): names.md
   * keeps short forms "only where a full name cannot fit (… a 360 px chip)", and the approved pictures f18 and f42 draw them so (the mock's
   * chipName does the same); a foil keeps its full name, its colour being the point. On a computer every chip has the pass's full name.
   * (#340 F8a review: with the full name the black folder's gold chip fell to the second line, unlike f42.)
   */
  const chipHtml = (pass) => {
    const FM = window.POD_FINISH_MARK;
    const short = !pass.includes('-') && window.matchMedia('(max-width: 820px)').matches; // (the editor's phone width, as the tabs' rule in styles.css)
    return `${FM.html(pass, POD.lang).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')}<span class="finish-pvchip-n">${esc(FM.name(pass, POD.lang, { short }))}</span>`;
  };

  /**
   * The chips under the picture (`#pv-fchips`, f18): «الكل» and one per pass used on the side, toggle buttons in a group named «التشطيبات», at most
   * two lines (then a `finish.more.*` chip that opens the rest), 44 px high, never a sideways scroll. Made once, put between the picture and the foot,
   * drawn at once by show() (before the picture loads, so the foot does not jump). Takes the tab and the side shown. Returns nothing.
   */
  function paintChips(tab, sideId) {
    const entry = chipEntry(tab, sideId);
    let wrap = $('pv-fwrap');
    if (!wrap && !entry) return;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'pv-fwrap';
      wrap.className = 'finish-pv';
      wrap.hidden = true;
      wrap.innerHTML = `<div class="finish-pv-chips" id="pv-fchips" role="group"></div><button type="button" class="finish-to3d" id="pv-to3d" hidden></button>`;
      $('pv-body').after(wrap);
    }
    $('pv-body').classList.toggle('finish-chips-on', Boolean(entry)); // (the «كبّر على التصميم» button is not shown while the chips are)
    wrap.hidden = !entry;
    const box = $('pv-fchips');
    const to3d = $('pv-to3d');
    if (!entry) { box.innerHTML = ''; to3d.hidden = true; return; }
    box.setAttribute('aria-label', t('finish.words'));
    const list = entry.gloss.passes.map((p) => p.pass);
    const chip = (v, inner, extra = '') => `<button type="button" class="finish-pvchip" ${extra} data-fpv="${v}" aria-pressed="${(v === 'all' ? !state.fin : state.fin === v) ? 'true' : 'false'}">${inner}</button>`;
    box.classList.toggle('is-open', Boolean(state.finOpen));
    box.innerHTML = chip('all', `<span class="finish-pvchip-n">${esc(t('finish.view.all'))}</span>`) + list.map((pass) => chip(pass, chipHtml(pass))).join('');
    // The rest goes behind a «و٣ كمان» chip when the chips would take more than two lines.
    const rows = () => new Set([...box.querySelectorAll('.finish-pvchip:not([hidden])')].map((c) => c.offsetTop)).size;
    if (!state.finOpen && box.offsetWidth > 0 && rows() > 2) {
      const chips = [...box.querySelectorAll('[data-fpv]')];
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'finish-pvchip finish-pvchip-more';
      more.dataset.fpvMore = '1';
      more.setAttribute('aria-expanded', 'false');
      box.appendChild(more);
      let keep = chips.length;
      for (; keep > 1; keep--) {
        chips.forEach((c, i) => { c.hidden = i >= keep && c.dataset.fpv !== state.fin; });
        more.textContent = POD.plural('finish.more', chips.filter((c) => c.hidden).length);
        if (rows() <= 2) break;
      }
    }
    // Realistic: the way to 3D (not on a product or a device without it).
    to3d.hidden = !(tab === 'real' && !state.no3d && !document.querySelector('[data-pv-tab="3d"]').hidden);
    to3d.textContent = t('finish.pv.to3d');
  }

  /** The hint line for a tab (build file part 9, "Hints"); null when this page and side have no finishes, so show() keeps today's lines. Takes tab, side, the zoom hint. */
  function finishHint(tab, sideId, zoomHint) {
    const own = state.sides.find((s) => s.side.id === sideId);
    const entry = chipEntry(tab, sideId) || (tab === 'proof' && finishy(own) ? own : null);
    if (!entry) return null;
    const black = entry.gloss.black ? ` ${t('black.pv.note')}` : '';
    const closer = t('finish.pv.closer');
    if (tab === 'proof') return `${t('pv.proofNote')} ${t('finish.pv.inkOnly')}`;
    if (tab === 'gloss') return t('finish.pv.note');
    if (tab === 'real') return `${state.fin ? zoomHint : closer}${black}`;
    const turn = t(state.product.id === 'letterhead' ? 'finish.pv.turn.sheet' : 'finish.pv.turn.folder');
    return `${state.fin ? turn : closer}${black} ${t('pv.drag')}`;
  }

  /** Redraws the chips and the hint without redrawing the picture (a chip in 3D, a language change). */
  function refreshFinishUi() {
    if (!state || !state.sides) return;
    paintChips(state.tab, state.sideId);
    const zoomHint = t(window.matchMedia('(hover: hover)').matches ? 'pv.zoomHover' : 'pv.zoomTap');
    const h = finishHint(state.tab, state.sideId, zoomHint);
    if (h != null) $('pv-hint').textContent = h;
  }

  /**
   * The picture the gloss tab shows. Takes the side id and the view ('art' | 'only' | 'over'). Returns a promise of the
   * realistic canvas made from that view's layer, cached per side, view and size like state.real. Why: point 11 («التصميم» is
   * the design as it is, so it is the plain Realistic picture). #340 F8a: with a chip chosen the picture is that finish's close-up.
   */
  async function glossViewFor(sideId, view) {
    const entry = state.sides.find((s) => s.side.id === sideId);
    if (state.fin && finishy(entry)) {
      const cv = await closePicture(sideId, view === 'art' ? 'art' : view, state.fin);
      if (cv) return cv;
    }
    if (view === 'art') return realisticFor(sideId, true);
    const k = shownK(entry);
    const key = `${sideId}:${view}:${Math.round(k * 10)}`;
    const cache = (state.glossPics = state.glossPics || {});
    if (!cache[key]) {
      const shown = withDesign(entry, glossDesign(entry, view, k));
      const cfg = photoFor(state.product, sideId);
      cache[key] = cfg
        ? renderPhoto(state.product, shown, cfg, state.color.hex).catch(() => renderRealistic(state.product, shown))
        : renderRealistic(state.product, shown, { colorId: state.color.id, sizeId: state.sizeId, options: state.options });
    }
    return cache[key];
  }

  /**
   * Roughly how wide the card is on screen in the 3D view, in pixels. Takes nothing. Returns a number.
   * Why: the 3D face bakes a 1 px rim and shadow, which means 1 px at the size the card is shown (ds-check addendum section 3);
   * the camera fits the product to about three quarters of the view's width (or of its height times the card's shape).
   */
  function cardShown3d() {
    const body = $('pv-body');
    const w = (body && body.clientWidth) || 400;
    const h = (body && body.clientHeight) || 400;
    return Math.max(60, Math.min(w, h * 1.1) * 0.75);
  }

  async function plainFor(sideId) {
    const entry = state.sides.find((s) => s.side.id === sideId);
    const cfg = photoFor(state.product, sideId);
    return cfg ? renderPhoto(state.product, entry, cfg, state.color.hex, false) : null;
  }

  /** The 360° turn photos of a model (POD_TURNS), or null when this model doesn't turn. */
  const turnsFor = (product, m) => {
    const make = m && window.POD_TURNS && window.POD_TURNS[`${POD.assetId(product)}:${m.who}`];
    if (!make) return null;
    try {
      return make();
    } catch (e) {
      return null;
    }
  };
  /** One turn photo with the design: the front design on front angles, the back design on back angles. */
  function turnPicture(i) {
    const f = state.turnFrames[i];
    const key = `turn:${state.turnKey}:${i}`;
    if (!state.models[key]) {
      const own = f.side && state.sides.find((s) => s.side.id === f.side);
      state.models[key] = renderPhoto(state.product, own || state.sides[0], f, state.color.hex, Boolean(own));
    }
    return state.models[key];
  }
  /** Draw the current angle into the preview, and get the other angles ready in the background. */
  async function drawTurn() {
    const n = state.turnFrames.length;
    const i = ((state.turnIdx % n) + n) % n;
    state.turnIdx = i;
    const bar = $('pv-turn');
    bar.querySelector('input').value = String(i);
    bar.querySelector('.pv-turn-deg').textContent = `${POD.num(state.turnFrames[i].deg)}°`;
    const token = (state.turnToken = (state.turnToken || 0) + 1);
    const cv = await turnPicture(i);
    if (!state || token !== state.turnToken || state.tab !== 'model') return;
    let img = $('pv-body').querySelector('canvas.pv-canvas');
    if (!img) {
      setBody('');
      img = document.createElement('canvas');
      img.className = 'pv-canvas pv-turning';
      $('pv-body').appendChild(img);
    }
    img.width = cv.width;
    img.height = cv.height;
    img.getContext('2d').drawImage(cv, 0, 0);
    if (!state.turnWarm) {
      state.turnWarm = true;
      for (let k = 1; k < n; k++) {
        await new Promise((res) => setTimeout(res, 30));
        if (!state || !state.turnFrames) return;
        await turnPicture((i + k) % n).catch(() => null);
      }
    }
  }
  /** The turn controls (◀ slider ▶), made once under the picture. */
  function turnBar() {
    let bar = $('pv-turn');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'pv-turn';
    bar.className = 'pv-turn';
    bar.hidden = true;
    bar.innerHTML = `<button type="button" class="btn btn-sm" data-turn="-1" aria-label="${esc(t('pv.turnLeft'))}">◀</button>
      <input type="range" min="0" max="7" step="1" value="0" aria-label="${esc(t('pv.turn'))}">
      <button type="button" class="btn btn-sm" data-turn="1" aria-label="${esc(t('pv.turnRight'))}">▶</button>
      <span class="pv-turn-deg muted small"></span>`;
    $('pv-body').after(bar);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-turn]');
      if (!b || !state || !state.turnFrames) return;
      state.turnIdx += +b.dataset.turn;
      drawTurn();
    });
    bar.querySelector('input').addEventListener('input', (e) => {
      if (!state || !state.turnFrames) return;
      state.turnIdx = +e.target.value;
      drawTurn();
    });
    // Drag the picture sideways to turn the model (one angle every 40 px).
    let drag = null;
    $('pv-body').addEventListener('pointerdown', (e) => {
      if (!state || state.tab !== 'model' || !state.turnFrames) return;
      drag = { x: e.clientX, idx: state.turnIdx };
      $('pv-body').setPointerCapture(e.pointerId);
    });
    $('pv-body').addEventListener('pointermove', (e) => {
      if (!drag || !state || !state.turnFrames) return;
      const step = Math.round((e.clientX - drag.x) / 40);
      const next = drag.idx + step;
      if (next !== state.turnIdx) {
        state.turnIdx = next;
        drawTurn();
      }
    });
    const end = () => { drag = null; };
    $('pv-body').addEventListener('pointerup', end);
    $('pv-body').addEventListener('pointercancel', end);
    return bar;
  }

  /** The design on model photo number `n` of a side (cached per side and model). */
  function modelPicture(sideId, n) {
    const key = `${sideId}:${n}`;
    if (!state.models[key]) {
      const entry = state.sides.find((s) => s.side.id === sideId);
      state.models[key] = renderPhoto(state.product, entry, modelsFor(state.product, sideId)[n], state.color.hex);
    }
    return state.models[key];
  }


  // ---------- Flip the pages (booklets) ----------
  // An open booklet: the cover alone, then two pages side by side, then the back cover alone.
  // Arabic (right) binding opens the other way: the cover on the left, page 2 on the right.
  function flipSpreads(pages, rtl) {
    const n = pages.length;
    const out = [{ a: null, b: pages[0], first: 0, last: 0 }];
    for (let i = 1; i < n - 1; i += 2) out.push({ a: pages[i], b: pages[i + 1] || null, first: i, last: Math.min(i + 1, n - 2) });
    out.push({ a: pages[n - 1], b: null, first: n - 1, last: n - 1 });
    // a = the page before the spine in reading order, b = after it: left/right depend on the binding.
    return out.map((s) => (rtl ? { left: s.b, right: s.a, ...s } : { left: s.a, right: s.b, ...s }));
  }
  function pageHtml(pg) {
    if (!pg) return '';
    return `<div class="fb-paper" style="background:${esc(state.flip.paper || '#ffffff')}">${pg.img ? `<img src="${pg.img}" alt="${esc(tr(pg.name))}" draggable="false">` : ''}</div>`;
  }
  function flipLabel(s) {
    const pages = state.flip.pages;
    if (s.first === 0) return t('pv.flipCover');
    if (s.first === pages.length - 1) return t('pv.flipBack');
    return s.first === s.last ? t('pv.flipPage', { a: POD.num(s.first + 1) }) : t('pv.flipPages', { a: POD.num(s.first + 1), b: POD.num(s.last + 1) });
  }
  function drawFlip() {
    const f = state.flip;
    const spreads = flipSpreads(f.pages, f.rtl);
    f.at = Math.max(0, Math.min(spreads.length - 1, f.at || 0));
    const s = spreads[f.at];
    setBody(`<div class="fb" dir="ltr">
      <div class="fb-book" style="aspect-ratio:${2 * f.aspect};width:min(100%, 820px, calc(62vh * ${2 * f.aspect}))">
        <div class="fb-page fb-left">${pageHtml(s.left)}</div>
        <div class="fb-page fb-right">${pageHtml(s.right)}</div>
        <div class="fb-spine"></div>
      </div>
    </div>
    <div class="fb-bar" dir="${document.documentElement.dir || 'rtl'}">
      <button type="button" class="btn btn-sm" data-flip="-1" ${f.at === 0 ? 'disabled' : ''} aria-label="${esc(t('pv.flipPrev'))}">${esc(t('pv.flipPrev'))}</button>
      <span class="fb-label">${esc(flipLabel(s))}<span class="muted">${esc(POD.sep())}${esc(t('pv.flipOf', { n: POD.num(f.pages.length) }))}</span></span>
      <button type="button" class="btn btn-sm btn-primary" data-flip="1" ${f.at === spreads.length - 1 ? 'disabled' : ''} aria-label="${esc(t('pv.flipNext'))}">${esc(t('pv.flipNext'))}</button>
    </div>`);
  }
  /** Turn one leaf (dir 1 = forward in reading order), with the page turning round the spine. */
  function turnPage(dir) {
    const f = state && state.flip;
    if (!f || f.turning || state.tab !== 'flip') return;
    const spreads = flipSpreads(f.pages, f.rtl);
    const next = f.at + dir;
    if (next < 0 || next >= spreads.length) return;
    const cur = spreads[f.at];
    const nx = spreads[next];
    const book = document.querySelector('.fb-book');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!book || reduce) {
      f.at = next;
      drawFlip();
      return;
    }
    // Forward in a left-bound booklet (or back in a right-bound one) turns the right-hand leaf to the left.
    const fromRight = (dir > 0) !== f.rtl;
    f.turning = true;
    book.querySelector('.fb-left').innerHTML = pageHtml(fromRight ? cur.left : nx.left);
    book.querySelector('.fb-right').innerHTML = pageHtml(fromRight ? nx.right : cur.right);
    const leaf = document.createElement('div');
    leaf.className = `fb-leaf ${fromRight ? 'from-right' : 'from-left'}`;
    leaf.innerHTML = `<div class="fb-face fb-front">${pageHtml(fromRight ? cur.right : cur.left)}</div><div class="fb-face fb-back">${pageHtml(fromRight ? nx.left : nx.right)}</div>`;
    book.appendChild(leaf);
    requestAnimationFrame(() => requestAnimationFrame(() => { leaf.style.transform = `rotateY(${fromRight ? -180 : 180}deg)`; }));
    const done = () => {
      if (!f.turning) return;
      f.turning = false;
      f.at = next;
      if (state && state.tab === 'flip') drawFlip();
    };
    leaf.addEventListener('transitionend', done, { once: true });
    setTimeout(done, 900);
  }

  function setBody(html) {
    $('pv-body').innerHTML = html;
  }

  async function show() {
    const { tab } = state;
    document.querySelectorAll('[data-pv-tab]').forEach((b) => b.classList.toggle('active', b.dataset.pvTab === tab));
    // On a model: only the sides that have model photos.
    const sides = tab === 'model' ? state.sides.filter((s) => modelsFor(state.product, s.side.id).length) : tab === 'gloss' ? state.sides.filter(glossy) : state.sides; // (#306: the gloss tab lists the glossed sides only)
    if (!sides.find((s) => s.side.id === state.sideId)) state.sideId = (sides.find((s) => s.hasDesign) || sides[0]).side.id;
    const { sideId } = state;
    // #340 F8a: «الكل» is chosen when the preview opens and on every change of tab or side; a chip's own tap redraws on the same tab and side.
    const finKey = `${tab}:${sideId}`;
    if (state.finKey !== finKey) { state.finKey = finKey; state.fin = null; state.finOpen = false; }
    const multi = (sides.length > 1 || (tab === 'gloss' && state.sides.length > 1)) && tab !== '3d' && tab !== 'flip'; // (#306: the gloss tab names its one side when the product has more, so a glossed front alone is not mistaken for the whole card)
    $('pv-sides').hidden = !multi;
    $('pv-sides').innerHTML = sides.map((s) => `<button class="side-tab ${s.side.id === sideId ? 'active' : ''}" data-pv-side="${s.side.id}">${esc(tr(s.side.name))}</button>`).join('');
    const models = tab === 'model' ? modelsFor(state.product, sideId) : [];
    if (state.model >= models.length) state.model = 0;
    if ($('pv-models')) {
      $('pv-models').hidden = models.length < 2;
      $('pv-models').innerHTML = models.map((m, i) => `<button class="side-tab ${i === state.model ? 'active' : ''}" data-pv-model="${i}">${esc(t('pv.who.' + m.who))}</button>`).join('');
    }
    // Raised gloss (#306 D2): under the side tabs, the three views; only in the «اللمعة» tab.
    if ($('pv-gviews')) {
      $('pv-gviews').hidden = tab !== 'gloss';
      $('pv-gviews').innerHTML = tab === 'gloss' ? GLOSS_VIEWS.map((v) => `<button class="side-tab ${v === state.glossView ? 'active' : ''}" data-pv-gview="${v}">${esc(t((v !== 'art' && state.sides.some(finishy) ? 'finish.view.' : 'gloss.view.') + v))}</button>`).join('') : '';
    }
    $('pv-spin-wrap').hidden = tab !== '3d';
    // A model that turns: the turn controls replace the front/back tabs.
    const turning = tab === 'model' ? turnsFor(state.product, models[state.model]) : null;
    turnBar().hidden = !turning;
    if (turning) {
      const key = `${state.product.id}:${models[state.model].who}`;
      if (state.turnKey !== key) {
        state.turnKey = key;
        state.turnIdx = sideId === 'back' ? turning.findIndex((f) => f.deg === 180) : 0;
        state.turnWarm = false;
      }
      state.turnFrames = turning;
      $('pv-sides').hidden = true;
    } else {
      state.turnFrames = null;
    }
    const zoomHint = t(window.matchMedia('(hover: hover)').matches ? 'pv.zoomHover' : 'pv.zoomTap');
    const finLine = finishHint(tab, sideId, zoomHint);
    $('pv-hint').textContent = finLine != null ? finLine : tab === 'flip' ? t('pv.flipNote') : tab === '3d' ? (state.sides.some(glossHas) ? t('gloss.pv.turn') : t('pv.drag')) : tab === 'gloss' ? t(glossHas(state.sides.find((s) => s.side.id === sideId)) ? 'gloss.pv.note' : 'gloss.pv.none') : tab === 'proof' ? t('pv.proofNote') : tab === 'model' ? (turning ? t('pv.turnNote') : `${t('pv.modelNote')} · ${zoomHint}`) : zoomHint;
    paintChips(tab, sideId); // (before the picture loads: the foot does not jump)
    if (three && tab !== '3d') {
      three.dispose();
      three = null;
    }
    const vr = state.vr || null; // (#323: the six pilot products while the switch is on; null: the window as before)
    if (vr) vr.beforeShow(tab);
    // #323 (E1 States): a size or colour changed from the window's choices row keeps the old 3D on screen until the new one is
    // ready, so there is no blank flash. Everything else shows «بنجهّز المعاينة…» as before.
    const keep = Boolean(state.keepView && tab === '3d' && three);
    state.keepView = false;
    if (!keep) setBody(`<div class="pv-loading"><div class="spinner"></div>${esc(t('pv.loading'))}</div>`);
    const token = (state.token = (state.token || 0) + 1);
    if (tab === 'room' && vr) {
      vr.renderRoom(token); // «في أوضة»: the room is drawn in the page, so it shows at once (E9)
      return;
    }
    if (tab === 'flip' && state.flip) {
      drawFlip();
      return;
    }
    try {
      if (tab === 'real') {
        const close = state.fin && chipEntry(tab, sideId) ? await closePicture(sideId, 'still', state.fin) : null; // (#340 F8a: a chip's close-up, drawn at its own size)
        const cv = close || await realisticFor(sideId);
        if (token !== state.token) return;
        setBody('');
        // Garment sizes: smaller sizes are shown smaller, like in the editor.
        const shown = close || sizedPicture(cv, state.viewScale, { whole: !state.product.photoChestCm });
        shown.className = 'pv-canvas';
        $('pv-body').appendChild(shown);
        zoomable(shown);
      } else if (tab === 'gloss') {
        // Raised gloss (#306 D2): the side's realistic picture made from the chosen view's layer.
        const cv = await glossViewFor(sideId, state.glossView);
        if (token !== state.token) return;
        setBody('');
        const shown = sizedPicture(cv, state.viewScale, { whole: !state.product.photoChestCm });
        shown.className = 'pv-canvas';
        $('pv-body').appendChild(shown);
        zoomable(shown);
      } else if (tab === 'model' && turning) {
        setBody('');
        await drawTurn();
      } else if (tab === 'model') {
        const cv = await modelPicture(sideId, state.model);
        if (token !== state.token) return;
        setBody('');
        cv.className = 'pv-canvas';
        $('pv-body').appendChild(cv);
        zoomable(cv);
      } else if (tab === 'proof') {
        const cv = await realisticFor(sideId, true); // (the print-colours proof is the picture without the shine: #306)
        const small = document.createElement('canvas');
        const sc = Math.min(1, 700 / cv.width);
        small.width = Math.round(cv.width * sc);
        small.height = Math.round(cv.height * sc);
        small.getContext('2d').drawImage(cv, 0, 0, small.width, small.height);
        const blob = await new Promise((r) => small.toBlob(r, 'image/png'));
        const res = await fetch('/api/proof', { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: blob });
        if (!res.ok) throw new Error(t('pv.proofFailed'));
        const url = URL.createObjectURL(await res.blob());
        if (token !== state.token) return;
        setBody(`<div class="pv-proof">
          <figure><img src="${small.toDataURL('image/png')}" alt=""><figcaption>${esc(t('pv.screen'))}</figcaption></figure>
          <figure><img src="${url}" alt=""><figcaption>${esc(t('pv.print'))}</figcaption></figure>
        </div>`);
      } else {
        const textures = {};
        for (const s of state.sides) {
          textures[s.side.id] = {
            design: s.design, wrap: s.wrap || null, pattern: s.pattern || null, designScale: s.designScale, rects: s.rects, hasDesign: s.hasDesign,
            real: await realisticFor(s.side.id, 'old'), plain: await plainFor(s.side.id), baseImg: await loadImg(s.base), layers: s.layers || null,
            gloss: glossHas(s) ? { mask: s.gloss.mask, shown: cardShown3d(), has: true, ...(finishy(s) ? { passes: s.gloss.passes, paper: s.gloss.paper, black: s.gloss.black } : {}) } : null, // (#340 F8a: the per-pass masks ride along for F8b; the band still reads `mask`) // (#306 D2: the 3D shine; null = nothing to add)
          };
        }
        if (token !== state.token) return;
        let mod;
        try {
          mod = await import('/js/preview3d.js');
        } catch (e) {
          throw new Error(t('pv.no3d'));
        }
        if (three) { // (#323: a new size or colour on this tab: the old model goes once the new one is about to show)
          three.dispose();
          three = null;
        }
        setBody('<div class="pv-3d" id="pv-3d"></div>');
        // #323 E3: for the six pilot products the model is the chosen size, with size lines (realSize; null: as before).
        three = mod.mount($('pv-3d'), { product: state.product, color: state.color, textures, spin: $('pv-spin').checked, viewScale: state.viewScale, options: state.options, sizeId: state.sizeId, realSize: vr ? vr.realSize() : null });
        if (!three) throw new Error(t('pv.no3d'));
        if (state.fin && three.focusFinish) three.focusFinish(state.fin);
        if (vr) {
          const ready = $('pv-3d').__pod3d && $('pv-3d').__pod3d.ready;
          Promise.resolve(ready).then(() => { if (token === state.token) vr.shown(tab); });
        }
        return;
      }
      if (vr) vr.shown(tab);
    } catch (e) {
      // #323 (E1 States): for the pilot products the same words with «جرّب تاني», as the pages do; others as before.
      if (token === state.token && tab === '3d' && chipEntry(tab, sideId)) { state.no3d = true; $('pv-hint').textContent = t('finish.pv.no3d'); } // (#340 F8a: no 3D here: the Realistic view shows the finishes, and its chips work)
      if (token === state.token) setBody(vr ? vr.failedHtml(e.message) : `<p class="muted" style="padding:40px;text-align:center">${esc(e.message)}</p>`);
    }
  }

  /**
   * #323: the page made a size or colour from the window's choices row its own and answers with the window's new data (same
   * shape as open's). The window keeps its tab and side and redraws with the new pictures (the old caches go).
   */
  function update(next) {
    if (!state || !next) return;
    const keep = { tab: state.tab, sideId: state.sideId, glossView: state.glossView, model: state.model, token: state.token, vr: state.vr };
    state = { ...state, ...next, options: next.options || null, sizeId: next.sizeId || null, real: {}, realPlain: undefined, realOld: undefined, glossPics: undefined, closePics: undefined, models: {}, turnKey: undefined, vrPiece: undefined, ...keep, keepView: true };
    if (state.vr) state.vr.updated(next);
    show();
  }

  function download() {
    const name = `${state.product.id}-${state.tab}${state.tab === 'gloss' ? '-' + state.glossView : ''}.png`;
    const save = (blob) => {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    if (state.tab === 'room' && state.vr) state.vr.download(save); // (#323: the room as a picture, its labels as canvas text)
    else if (state.tab === '3d' && three) three.snapshot().then(save);
    else if (state.tab === 'model' && state.turnFrames) turnPicture(state.turnIdx).then((cv) => cv.toBlob(save, 'image/png'));
    else if (state.tab === 'model') modelPicture(state.sideId, state.model).then((cv) => cv.toBlob(save, 'image/png'));
    else if (state.tab === 'gloss') glossViewFor(state.sideId, state.glossView).then((cv) => cv.toBlob(save, 'image/png')); // (#306: the picture shown)
    else if (state.fin && chipEntry(state.tab, state.sideId)) closePicture(state.sideId, 'still', state.fin).then((cv) => cv.toBlob(save, 'image/png')); // (#340 F8a: the close-up shown)
    else realisticFor(state.sideId).then((cv) => cv.toBlob(save, 'image/png'));
  }

  /**
   * Garment sizes: the product picture with the garment drawn smaller (k < 1)
   * in a frame of the same size, so a smaller size shows a smaller garment
   * rather than a smaller photo. The garment is cut out with the photo's mask,
   * the hole (and its old shadow) is filled from the backdrop around it, and
   * the garment goes back at its size with a soft shadow.
   */
  /**
   * Zoom on a preview picture. Mouse: the picture is magnified where the pointer is
   * (click holds the zoom, click again lets go). Touch: tap zooms in there, drag moves
   * round, tap again zooms out. "Zoom to the design" jumps to the print (pic.focus).
   */
  function zoomable(pic) {
    const body = pic.parentNode;
    const HOVER = 2.5;
    let scale = 1;
    let held = false;
    let ox = 0.5;
    let oy = 0.5;
    const apply = () => {
      pic.style.transformOrigin = `${(ox * 100).toFixed(2)}% ${(oy * 100).toFixed(2)}%`;
      pic.style.transform = scale > 1 ? `scale(${scale})` : '';
      pic.classList.toggle('pv-zoomed', scale > 1);
      btn.textContent = t(scale > 1 ? 'pv.zoomOut' : 'pv.zoomDesign');
    };
    const at = (e) => {
      const b = body.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))];
    };
    pic.classList.add('pv-zoomable');
    pic.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || held) return;
      [ox, oy] = at(e);
      scale = HOVER;
      apply();
    });
    pic.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || held) return;
      scale = 1;
      apply();
    });
    // Touch: a tap zooms in or out; a drag while zoomed moves the zoom round.
    let down = null;
    pic.addEventListener('pointerdown', (e) => {
      down = { x: e.clientX, y: e.clientY, ox, oy, moved: false, type: e.pointerType };
      if (e.pointerType !== 'mouse' && scale > 1) pic.setPointerCapture(e.pointerId);
    });
    pic.addEventListener('pointermove', (e) => {
      if (!down || down.type === 'mouse' || scale <= 1) return;
      const b = body.getBoundingClientRect();
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      ox = Math.min(1, Math.max(0, down.ox - dx / (b.width * (scale - 1))));
      oy = Math.min(1, Math.max(0, down.oy - dy / (b.height * (scale - 1))));
      apply();
    });
    pic.addEventListener('pointerup', (e) => {
      const d = down;
      down = null;
      if (!d || d.moved) return;
      if (e.pointerType === 'mouse') {
        held = !held;
        if (!held) { [ox, oy] = at(e); scale = HOVER; }
      } else if (scale > 1) {
        scale = 1;
      } else {
        [ox, oy] = at(e);
        scale = HOVER;
      }
      apply();
    });
    // The picture fits its box (object-fit: contain): the print's place in the box.
    const focusPoint = () => {
      // (A canvas carries .focus; a picture element its .zoomFocus, as .focus is its own method.)
      const f = pic.zoomFocus || (typeof pic.focus === 'object' && pic.focus) || { x: 0.5, y: 0.5, w: 0.4 };
      const pw = pic.naturalWidth || pic.width || pic.offsetWidth; // (#323: the room's drawing is a box, not a picture)
      const ph = pic.naturalHeight || pic.height || pic.offsetHeight;
      const b = body.getBoundingClientRect();
      const k = Math.min(b.width / pw, b.height / ph);
      const fx = ((b.width - pw * k) / 2 + f.x * pw * k) / b.width;
      const fy = ((b.height - ph * k) / 2 + f.y * ph * k) / b.height;
      const fw = (f.w * pw * k) / b.width;
      return { fx, fy, s: Math.min(5, Math.max(2, 0.6 / Math.max(0.01, fw))) };
    };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm pv-zoom-btn';
    btn.addEventListener('click', () => {
      if (scale > 1) {
        scale = 1;
        held = false;
      } else {
        const p = focusPoint();
        [ox, oy, scale, held] = [p.fx, p.fy, p.s, true];
      }
      apply();
    });
    body.appendChild(btn);
    apply();
    // The button's words follow the language switch (until the picture is replaced).
    const relabel = () => {
      if (!btn.isConnected) document.removeEventListener('pod:langchange', relabel);
      else btn.textContent = t(scale > 1 ? 'pv.zoomOut' : 'pv.zoomDesign');
    };
    document.addEventListener('pod:langchange', relabel);
  }
  function sizedPicture(cv, k, opts) {
    const out = sizedPictureOf(cv, k, opts);
    if (out !== cv && cv.focus) out.focus = { x: 0.5 + (cv.focus.x - 0.5) * k, y: 0.5 + (cv.focus.y - 0.5) * k, w: cv.focus.w * k };
    return out;
  }
  function sizedPictureOf(cv, k, { whole = false } = {}) {
    if (!k || k >= 1) return cv;
    const W0 = cv.width;
    const H0 = cv.height;
    const N = W0 * H0;
    const src = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W0, H0);
    const sd = src.data;
    // whole: the photo shrinks as it is, its edges fading into the backdrop (products that stand on
    // something, like a sign on its easel, where filling the gap round a garment would leave smudges).
    const md = !whole && cv.productMask && cv.productMask.length === N * 4 ? cv.productMask : null;
    const canvasOf = (data) => {
      const c = document.createElement('canvas');
      c.width = W0;
      c.height = H0;
      if (data) c.getContext('2d').putImageData(data, 0, 0);
      return c;
    };
    // Backdrop colour: the average along the picture's edges (transparent pixels don't count:
    // drawn mockups usually have no backdrop at all, and theirs stays transparent).
    const sum = [0, 0, 0];
    let n = 0;
    const edge = (i) => { if (sd[i + 3] < 128) return; sum[0] += sd[i]; sum[1] += sd[i + 1]; sum[2] += sd[i + 2]; n++; };
    for (let x = 0; x < W0; x += 3) for (const y of [0, H0 - 1]) edge((y * W0 + x) * 4);
    for (let y = 0; y < H0; y += 3) for (const x of [0, W0 - 1]) edge((y * W0 + x) * 4);
    const fill = sum.map((v) => (n ? Math.round(v / n) : 255));
    const out = canvasOf(null);
    const ctx = out.getContext('2d');
    if (!md) {
      // No mask (drawn mockups): the picture smaller, on its backdrop colour.
      const x = (W0 - W0 * k) / 2;
      const y = (H0 - H0 * k) / 2;
      if (!n) {
        ctx.drawImage(cv, x, y, W0 * k, H0 * k);
        return out;
      }
      ctx.fillStyle = `rgb(${fill.join(',')})`;
      ctx.fillRect(0, 0, W0, H0);
      ctx.drawImage(cv, x, y, W0 * k, H0 * k);
      const f = Math.round(Math.min(W0, H0) * k * 0.22);
      const col = (a) => `rgba(${fill.join(',')},${a})`;
      for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[x, 0, x + f, 0, x, y, f, H0 * k], [x + W0 * k, 0, x + W0 * k - f, 0, x + W0 * k - f, y, f, H0 * k], [0, y, 0, y + f, x, y, W0 * k, f], [0, y + H0 * k, 0, y + H0 * k - f, x, y + H0 * k - f, W0 * k, f]]) {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, col(1));
        g.addColorStop(1, col(0));
        ctx.fillStyle = g;
        ctx.fillRect(rx, ry, rw, rh);
      }
      return out;
    }
    // 1. The hole: the garment plus a margin for its shadow.
    const holeImg = new ImageData(W0, H0);
    for (let i = 0; i < N; i++) holeImg.data[i * 4 + 3] = md[i * 4];
    const grow = canvasOf(null);
    const gctx = grow.getContext('2d', { willReadFrequently: true });
    gctx.filter = `blur(${Math.round(W0 * 0.035)}px)`;
    gctx.drawImage(canvasOf(holeImg), 0, 0);
    const ga = gctx.getImageData(0, 0, W0, H0).data;
    const hole = new Float32Array(N);
    for (let i = 0; i < N; i++) hole[i] = Math.max(md[i * 4] / 255, Math.min(1, (ga[i * 4 + 3] / 255) * 6));
    // 2. The backdrop with the hole filled, from what is left around it: a
    //    normalised blur on a coarse grid (in floating point, so no banding),
    //    stretched back up smoothly.
    const G = 8;
    const gw = Math.ceil(W0 / G);
    const gh = Math.ceil(H0 / G);
    const acc = [new Float32Array(gw * gh), new Float32Array(gw * gh), new Float32Array(gw * gh)];
    let wsum = new Float32Array(gw * gh);
    for (let y = 0; y < H0; y++) {
      for (let x = 0; x < W0; x++) {
        const i = y * W0 + x;
        const g = ((y / G) | 0) * gw + ((x / G) | 0);
        const wgt = 1 - hole[i];
        wsum[g] += wgt;
        for (let c = 0; c < 3; c++) acc[c][g] += sd[i * 4 + c] * wgt;
      }
    }
    let ch = acc;
    for (let pass = 0; pass < 3; pass++) {
      const r = Math.max(2, Math.round(gw * 0.08));
      ch = ch.map((a) => boxBlur(a, gw, gh, r));
      wsum = boxBlur(wsum, gw, gh, r);
    }
    const cell = (c, gx, gy) => {
      const g = Math.min(gh - 1, Math.max(0, gy)) * gw + Math.min(gw - 1, Math.max(0, gx));
      return wsum[g] > 1e-3 ? ch[c][g] / wsum[g] : fill[c];
    };
    const plate = new ImageData(W0, H0);
    const pd2 = plate.data;
    for (let y = 0; y < H0; y++) {
      const fy = y / G - 0.5;
      const gy = Math.floor(fy);
      const ty = fy - gy;
      for (let x = 0; x < W0; x++) {
        const i = y * W0 + x;
        const t = hole[i];
        if (t > 0) {
          const fx = x / G - 0.5;
          const gx = Math.floor(fx);
          const tx = fx - gx;
          for (let c = 0; c < 3; c++) {
            const v = (cell(c, gx, gy) * (1 - tx) + cell(c, gx + 1, gy) * tx) * (1 - ty) + (cell(c, gx, gy + 1) * (1 - tx) + cell(c, gx + 1, gy + 1) * tx) * ty;
            pd2[i * 4 + c] = sd[i * 4 + c] * (1 - t) + v * t;
          }
        } else {
          pd2[i * 4] = sd[i * 4];
          pd2[i * 4 + 1] = sd[i * 4 + 1];
          pd2[i * 4 + 2] = sd[i * 4 + 2];
        }
        pd2[i * 4 + 3] = 255;
      }
    }
    ctx.putImageData(plate, 0, 0);
    // 3. The garment, smaller, around the middle, with a soft shadow.
    const cutImg = new ImageData(W0, H0);
    for (let i = 0; i < N; i++) {
      cutImg.data[i * 4] = sd[i * 4];
      cutImg.data[i * 4 + 1] = sd[i * 4 + 1];
      cutImg.data[i * 4 + 2] = sd[i * 4 + 2];
      cutImg.data[i * 4 + 3] = md[i * 4];
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, .22)';
    ctx.shadowBlur = W0 * 0.025 * k;
    ctx.shadowOffsetY = W0 * 0.01 * k;
    ctx.drawImage(canvasOf(cutImg), (W0 - W0 * k) / 2, (H0 - H0 * k) / 2, W0 * k, H0 * k);
    ctx.restore();
    return out;
  }

  function open(data) {
    // Booklets open on their pages, to flip through.
    state = { ...data, options: data.options || null, sizeId: data.sizeId || null, tab: data.flip ? 'flip' : 'real', sideId: data.startSide, real: {}, models: {}, model: 0, glossView: 'over', fin: null, finOpen: false, finKey: null, no3d: Boolean(data.product.model && data.product.model.no3d) };
    document.querySelectorAll('[data-pv-tab="flip"]').forEach((b) => { b.hidden = !data.flip; });
    // The "On a model" tab only for clothing that has model photos.
    const withModels = data.sides.some((s) => modelsFor(data.product, s.side.id).length);
    document.querySelectorAll('[data-pv-tab="model"]').forEach((b) => { b.hidden = !withModels; });
    // Raised gloss (#306 D2): the «اللمعة» tab only when some side has gloss data.
    document.querySelectorAll('[data-pv-tab="gloss"]').forEach((b) => { b.hidden = !data.sides.some(glossy); });
    // No 3D for a product whose 3D would mislead (a lantern shown as its name plaque only: QA 28 Nov).
    document.querySelectorAll('[data-pv-tab="3d"]').forEach((b) => { b.hidden = Boolean(data.product.model && data.product.model.no3d); });
    if (!data.sides.find((s) => s.side.id === state.sideId && s.hasDesign)) {
      const withDesign = data.sides.find((s) => s.hasDesign);
      if (withDesign) state.sideId = withDesign.side.id;
    }
    $('pv').hidden = false;
    if (!backDone && window.POD && POD.backStep) backDone = POD.backStep(() => { backDone = null; close(); });
    // #323: the six pilot products, while the switch is on: the window's new parts first (a window opened before for one of
    // them loses its parts). Otherwise exactly as before.
    if (window.POD_VR) window.POD_VR.teardown();
    const seq = ++openSeq;
    setBody(`<div class="pv-loading"><div class="spinner"></div>${esc(t('pv.loading'))}</div>`);
    vrModule().then(async (vr) => {
      if (seq !== openSeq || !state) return;
      if (vr && vr.wants(data)) {
        state.vr = vr;
        const first = await vr.setup(vrHost, data);
        if (seq !== openSeq || !state) return;
        if (first) state.tab = first;
      }
      show();
    });
  }

  /**
   * #323 E12: the name of a page's button for a product and size, before it shows: { key, label, mode, line } or null (the
   * switch is off, or the product is not one of the six). Answers within a second.
   */
  async function roomButton(product, sizeId) {
    const vr = await vrModule();
    return vr ? vr.button(product, sizeId) : null;
  }
  /** #323 E12: a page's button was tapped: the in-app sheet, or the window on its tab. `data` as open's. */
  async function roomTap(data, opener) {
    const vr = await vrModule();
    if (vr) return vr.pageTap(data, opener);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('pv')) return; // pages without the preview window only use the renderers
    $('pv-close').addEventListener('click', close);
    $('pv').addEventListener('click', (e) => { if (e.target.id === 'pv') close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state) close();
      // Arrow keys turn the pages the way they point (whatever the binding).
      if (state && state.tab === 'flip' && state.flip && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        const towardsLeft = e.key === 'ArrowLeft';
        turnPage(towardsLeft === state.flip.rtl ? 1 : -1);
      }
    });
    $('pv-body').addEventListener('click', (e) => {
      if (!state || state.tab !== 'flip') return;
      const b = e.target.closest('[data-flip]');
      if (b) return turnPage(Number(b.dataset.flip));
      // A tap on a page turns it: the right-hand page goes forward in a left-bound booklet.
      const pg = e.target.closest('.fb-page');
      if (pg) turnPage((pg.classList.contains('fb-right') !== state.flip.rtl) ? 1 : -1);
    });
    // Swipe sideways to turn.
    let swipe = null;
    $('pv-body').addEventListener('pointerdown', (e) => { if (state && state.tab === 'flip') swipe = { x: e.clientX, y: e.clientY }; });
    $('pv-body').addEventListener('pointerup', (e) => {
      if (!swipe || !state || state.tab !== 'flip') return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      // Dragging the page to the left shows what's on the right.
      turnPage((dx < 0) !== state.flip.rtl ? 1 : -1);
    });
    document.querySelectorAll('[data-pv-tab]').forEach((b) => b.addEventListener('click', () => {
      if (!state || state.tab === b.dataset.pvTab) return;
      state.tab = b.dataset.pvTab;
      show();
    }));
    $('pv-sides').addEventListener('click', (e) => {
      const b = e.target.closest('[data-pv-side]');
      if (!b || !state) return;
      state.sideId = b.dataset.pvSide;
      show();
    });
    if ($('pv-gviews')) {
      $('pv-gviews').addEventListener('click', (e) => {
        const b = e.target.closest('[data-pv-gview]');
        if (!b || !state) return;
        state.glossView = b.dataset.pvGview;
        show();
      });
    }
    if ($('pv-models')) {
      $('pv-models').addEventListener('click', (e) => {
        const b = e.target.closest('[data-pv-model]');
        if (!b || !state) return;
        state.model = +b.dataset.pvModel;
        show();
      });
    }
    // #340 F8a: the finish chips (made by paintChips) and the way to 3D, one delegated listener on the window.
    $('pv').addEventListener('click', (e) => {
      if (!state) return;
      if (e.target.closest('#pv-to3d')) { state.tab = '3d'; show(); return; }
      const b = e.target.closest('#pv-fchips [data-fpv], #pv-fchips [data-fpv-more]');
      if (!b) return;
      if (b.dataset.fpvMore) { state.finOpen = true; refreshFinishUi(); return; }
      state.fin = b.dataset.fpv === 'all' || state.fin === b.dataset.fpv ? null : b.dataset.fpv; // (a second tap on the chosen finish gives the whole piece back)
      if (state.tab === '3d') { // F8b moves the camera; the picture itself is not redrawn
        if (three && three.focusFinish) three.focusFinish(state.fin);
        refreshFinishUi();
      } else show();
    });
    document.addEventListener('pod:langchange', () => { if (state) refreshFinishUi(); });
    $('pv-spin').addEventListener('change', (e) => three && three.setSpin(e.target.checked));
    $('pv-download').addEventListener('click', () => {
      try {
        if (state) download();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  window.POD_PREVIEW = { _three: () => three, _state: () => state, open, renderRealistic, renderPhoto, photoFor, modelsFor, sizedPicture, zoomable, roomButton, roomTap }; // (#323: roomButton, roomTap)
})();
