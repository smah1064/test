/*
 * Photo to stencil (owner, 29 Nov 2026, via the CNC & Laser chat): a product engraved in one tone on a small plaque
 * (the Ramadan lanterns, `tools.upload: 'logo'`) takes no photos, as a photo engraves as an unclear grey patch. The
 * editor offers to turn the photo into a stencil instead: one tone, the background removed (the shop's own background
 * remover, /api/remove-bg, free; or the plain-background method when it is off), every tiny speck cleaned away so it
 * engraves cleanly, with a slider for lighter or darker. The customer sees it on the plaque's colours first and keeps
 * it or not. Works best on a logo or drawing photographed, a signature, a silhouette or a pet in profile; a face comes
 * out as a bold black-and-white portrait.
 *
 * stencilData({ data, width, height }, { shift }) → { data, width, height, threshold, ink }: the engine, pure, also run
 *   in the tests. data is RGBA; pixels under half alpha are left out (a removed background). The threshold is Otsu's
 *   (the split that best separates the picture's dark and light) moved by `shift` (-100 lighter … +100 darker). The
 *   result is black where engraved, transparent elsewhere; `ink` is the engraved share of the picture.
 * trim(stencil): cut to its engraved part (what the window hands the editor).
 * edgeInk(stencil): how much of its edge is engraved; over EDGE_BUSY the window removes the background by itself.
 * POD_STENCIL.ask(file, { bg, ink }) → Promise<Blob | null> (browser): the window; a PNG, or null when cancelled.
 */
(function (root) {
  'use strict';

  const WORK_PX = 900; // the stencil's longest side (0.08 mm a pixel on a 70 mm plaque)

  /** Otsu's threshold over a 256-bin histogram. */
  function otsu(hist) {
    let total = 0;
    let sum = 0;
    for (let i = 0; i < 256; i++) {
      total += hist[i];
      sum += i * hist[i];
    }
    if (!total) return 128;
    let wB = 0;
    let sumB = 0;
    let best = -1;
    let at = 128;
    for (let i = 0; i < 256; i++) {
      wB += hist[i];
      if (!wB) continue;
      const wF = total - wB;
      if (!wF) break;
      sumB += i * hist[i];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) {
        best = between;
        at = i;
      }
    }
    return at + 0.5;
  }

  /** A box blur of a one-channel image (two passes), to calm a photo's grain before the split. */
  function blur(src, w, h, r) {
    if (r < 1) return src;
    const tmp = new Float32Array(w * h);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let acc = 0;
      let n = 0;
      for (let x = -r; x <= r; x++) if (x >= 0 && x < w) { acc += src[y * w + x]; n++; }
      for (let x = 0; x < w; x++) {
        tmp[y * w + x] = acc / n;
        const a = x - r;
        const b = x + r + 1;
        if (a >= 0) { acc -= src[y * w + a]; n--; }
        if (b < w) { acc += src[y * w + b]; n++; }
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      let n = 0;
      for (let y = -r; y <= r; y++) if (y >= 0 && y < h) { acc += tmp[y * w + x]; n++; }
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / n;
        const a = y - r;
        const b = y + r + 1;
        if (a >= 0) { acc -= tmp[a * w + x]; n--; }
        if (b < h) { acc += tmp[b * w + x]; n++; }
      }
    }
    return out;
  }

  /** Flip the pieces of `value` in `mask` smaller than `minArea` (4-connected): specks of ink, or pin holes in it. */
  function dropSmall(mask, w, h, value, minArea) {
    const seen = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    const piece = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || mask[i] !== value) continue;
      let top = 0;
      stack[top++] = i;
      seen[i] = 1;
      piece.length = 0;
      let edge = false;
      while (top) {
        const p = stack[--top];
        piece.push(p);
        const x = p % w;
        const y = (p - x) / w;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
        if (x > 0 && !seen[p - 1] && mask[p - 1] === value) { seen[p - 1] = 1; stack[top++] = p - 1; }
        if (x < w - 1 && !seen[p + 1] && mask[p + 1] === value) { seen[p + 1] = 1; stack[top++] = p + 1; }
        if (y > 0 && !seen[p - w] && mask[p - w] === value) { seen[p - w] = 1; stack[top++] = p - w; }
        if (y < h - 1 && !seen[p + w] && mask[p + w] === value) { seen[p + w] = 1; stack[top++] = p + w; }
      }
      // (A gap in the ink that reaches the picture's edge is the background, never a pin hole.)
      if (piece.length < minArea && !(value === 0 && edge)) for (const p of piece) mask[p] = 1 - value;
    }
  }

  function stencilData(img, { shift = 0 } = {}) {
    const { data, width: w, height: h } = img;
    const n = w * h;
    const lum = new Float32Array(n);
    const drawn = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const k = i * 4;
      drawn[i] = data[k + 3] >= 128 ? 1 : 0;
      // (Left-out pixels count as white, so the blur doesn't darken the subject's edge.)
      lum[i] = drawn[i] ? 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2] : 255;
    }
    const soft = blur(lum, w, h, Math.max(1, Math.round(Math.min(w, h) / 400)));
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) if (drawn[i]) hist[Math.max(0, Math.min(255, Math.round(soft[i])))]++;
    const s = Math.max(-100, Math.min(100, Number(shift) || 0));
    const threshold = Math.max(1, Math.min(254, otsu(hist) + s * 1.2));
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) mask[i] = drawn[i] && soft[i] < threshold ? 1 : 0;
    const minArea = Math.max(6, Math.round(n * 0.00012));
    dropSmall(mask, w, h, 1, minArea);
    dropSmall(mask, w, h, 0, minArea);
    const out = new Uint8ClampedArray(n * 4);
    let ink = 0;
    for (let i = 0; i < n; i++) {
      if (!mask[i]) continue;
      ink++;
      out[i * 4 + 3] = 255;
    }
    return { data: out, width: w, height: h, threshold, ink: n ? ink / n : 0 };
  }

  /**
   * How much of the picture's edge is engraved (0–1). A lot: a busy background was engraved with the subject (a photo
   * of a mug on a table), so the window removes the background; little: the background was light (a logo photographed
   * on paper) and is best left, as the background remover can take small details with it.
   */
  function edgeInk(st) {
    const { data, width: w, height: h } = st;
    let n = 0;
    let ink = 0;
    const at = (x, y) => { n++; if (data[(y * w + x) * 4 + 3]) ink++; };
    for (let x = 0; x < w; x++) { at(x, 0); if (h > 1) at(x, h - 1); }
    for (let y = 1; y < h - 1; y++) { at(0, y); if (w > 1) at(w - 1, y); }
    return n ? ink / n : 0;
  }
  const EDGE_BUSY = 0.15;

  /** The stencil cut to its engraved part, with a small margin (the paper round a photographed logo is not kept). */
  function trim(st, pad = 0.02) {
    const { data, width: w, height: h } = st;
    let x0 = w;
    let y0 = h;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!data[(y * w + x) * 4 + 3]) continue;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 < 0) return st;
    const m = Math.round(Math.max(x1 - x0 + 1, y1 - y0 + 1) * pad);
    x0 = Math.max(0, x0 - m);
    y0 = Math.max(0, y0 - m);
    x1 = Math.min(w - 1, x1 + m);
    y1 = Math.min(h - 1, y1 + m);
    const tw = x1 - x0 + 1;
    const th = y1 - y0 + 1;
    const out = new Uint8ClampedArray(tw * th * 4);
    for (let y = 0; y < th; y++) out.set(data.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x1 + 1) * 4), y * tw * 4);
    return { ...st, data: out, width: tw, height: th };
  }

  const api = { stencilData, otsu, edgeInk, trim, EDGE_BUSY, WORK_PX };
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
    return;
  }

  // ---------- The window (browser) ----------
  const say = (en, ar) => (root.POD && root.POD.lang === 'ar' ? ar : en);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function loadImage(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('bad image')); img.src = url; });
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }
  function canvasOf(img, px = WORK_PX) {
    const w0 = img.naturalWidth || img.width;
    const h0 = img.naturalHeight || img.height;
    const k = Math.min(1, px / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k));
    c.height = Math.max(1, Math.round(h0 * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  /** The photo with its background removed: the shop's remover, else the plain-background method, else null. */
  async function withoutBackground(c) {
    try {
      const flat = document.createElement('canvas');
      flat.width = c.width;
      flat.height = c.height;
      const x = flat.getContext('2d');
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(c, 0, 0);
      const jpg = await new Promise((r) => flat.toBlob(r, 'image/jpeg', 0.93));
      const res = await fetch('/api/remove-bg', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'x-lang': (root.POD && root.POD.lang) || 'en', 'x-max-px': String(Math.max(c.width, c.height)) }, body: jpg });
      if (res.ok) return canvasOf(await loadImage(await res.blob()));
    } catch (e) {
      // (Off or busy: the plain-background method below.)
    }
    try {
      const blob = root.POD_FX && root.POD_FX.removeBackground ? await root.POD_FX.removeBackground(c) : null;
      if (blob) return canvasOf(await loadImage(blob));
    } catch (e) {
      // (Nothing removed: the photo as it is.)
    }
    return null;
  }
  function paint(target, st, bg, ink) {
    target.width = st.width;
    target.height = st.height;
    const x = target.getContext('2d');
    const id = x.createImageData(st.width, st.height);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
    for (let i = 0; i < st.data.length; i += 4) {
      if (!st.data[i + 3]) continue;
      id.data[i] = r;
      id.data[i + 1] = g;
      id.data[i + 2] = b;
      id.data[i + 3] = 255;
    }
    x.fillStyle = bg;
    x.fillRect(0, 0, st.width, st.height);
    const tmp = document.createElement('canvas');
    tmp.width = st.width;
    tmp.height = st.height;
    tmp.getContext('2d').putImageData(id, 0, 0);
    x.drawImage(tmp, 0, 0);
  }
  function toPng(st) {
    const c = document.createElement('canvas');
    c.width = st.width;
    c.height = st.height;
    const id = c.getContext('2d').createImageData(st.width, st.height);
    id.data.set(st.data);
    c.getContext('2d').putImageData(id, 0, 0);
    return new Promise((r) => c.toBlob(r, 'image/png'));
  }

  /** The window: the photo, its stencil on the plaque's colours, lighter / darker, background removed or not. */
  async function ask(file, { bg = '#e7c48e', ink = '#4a2a12' } = {}) {
    const photo = canvasOf(await loadImage(file));
    const dlg = document.createElement('dialog');
    dlg.className = 'stencil-dlg';
    dlg.setAttribute('aria-labelledby', 'stencil-h');
    dlg.innerHTML = `
      <h2 id="stencil-h">${esc(say('Turn the photo into a stencil?', 'نحوّل الصورة لستنسل؟'))}</h2>
      <p class="muted small">${esc(say('A photo doesn’t engrave clearly on this small plaque. As a stencil, in one tone, it does. It works best on a logo, a drawing, a signature or a clear outline; a face comes out as a bold black-and-white portrait.', 'الصورة مش بتطلع واضحة في الحفر على اللوحة الصغيرة دي، لكن كستنسل بلون واحد بتطلع. بيطلع أحلى مع لوجو أو رسمة أو إمضاء أو شكل واضح؛ الوش بيطلع بورتريه أبيض وأسود.'))}</p>
      <div class="stencil-pair">
        <figure><canvas class="stencil-photo"></canvas><figcaption>${esc(say('Your photo', 'صورتك'))}</figcaption></figure>
        <figure><canvas class="stencil-out"></canvas><figcaption>${esc(say('Engraved', 'بعد الحفر'))}</figcaption></figure>
      </div>
      <label class="stencil-row"><span>${esc(say('Lighter', 'أفتح'))}</span><input type="range" class="stencil-shift" min="-100" max="100" step="5" value="0" aria-label="${esc(say('Lighter or darker', 'أفتح أو أغمق'))}"><span>${esc(say('Darker', 'أغمق'))}</span></label>
      <label class="check stencil-row"><input type="checkbox" class="stencil-bg"> <span>${esc(say('Remove the background', 'شيل الخلفية'))}</span></label>
      <p class="stencil-busy muted small" hidden>${esc(say('Removing the background…', 'بنشيل الخلفية…'))}</p>
      <div class="stencil-actions">
        <button type="button" class="btn btn-primary stencil-use">${esc(say('Use the stencil', 'استخدم الستنسل'))}</button>
        <button type="button" class="btn stencil-cancel">${esc(say('Cancel', 'إلغاء'))}</button>
      </div>`;
    document.body.appendChild(dlg);
    const q = (s) => dlg.querySelector(s);
    const shown = q('.stencil-photo');
    shown.width = photo.width;
    shown.height = photo.height;
    shown.getContext('2d').drawImage(photo, 0, 0);
    let cut = null; // the photo without its background, once made
    let current = null;
    let token = 0;
    const redraw = async () => {
      const my = ++token;
      let src = photo;
      if (q('.stencil-bg').checked) {
        if (!cut) {
          q('.stencil-busy').hidden = false;
          q('.stencil-use').disabled = true;
          cut = (await withoutBackground(photo)) || photo;
          q('.stencil-busy').hidden = true;
          q('.stencil-use').disabled = false;
        }
        src = cut;
      }
      if (my !== token) return;
      const data = src.getContext('2d').getImageData(0, 0, src.width, src.height);
      current = stencilData(data, { shift: Number(q('.stencil-shift').value) });
      paint(q('.stencil-out'), current, bg, ink);
    };
    /** First without removing the background; removed when the stencil's edge shows a busy background. */
    const start = async () => {
      await redraw();
      if (current && edgeInk(current) > EDGE_BUSY) {
        q('.stencil-bg').checked = true;
        await redraw();
      }
      dlg.dataset.ready = '1'; // (drawn: for the tests)
    };
    let timer = null;
    q('.stencil-shift').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(redraw, 120); });
    q('.stencil-bg').addEventListener('change', redraw);
    return new Promise((resolve) => {
      const done = async (use) => {
        const blob = use && current && current.ink > 0 ? await toPng(trim(current)) : null;
        dlg.close();
        dlg.remove();
        resolve(blob);
      };
      q('.stencil-use').addEventListener('click', () => done(true));
      q('.stencil-cancel').addEventListener('click', () => done(false));
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
      dlg.showModal();
      start();
    });
  }

  root.POD_STENCIL = { ...api, ask };
})(typeof window !== 'undefined' ? window : this);
