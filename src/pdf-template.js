'use strict';

/**
 * #342 (Management, 6 Dec 2026: "build an upload that reads ai/pdf print templates directly"): an Illustrator (.ai, saved
 * PDF compatible) or PDF print template in the ready-designs zip becomes a design of separate pieces, like a PSD
 * (src/psd-design.js), so the same review, field questions and publishing work for it:
 *  - the page drawn without its words is the background picture (Ghostscript -dFILTERTEXT);
 *  - every word set in a font is an editable text, at its place, in its size and colour, its font matched to a site font
 *    (Ghostscript's txtwrite gives each letter's place, the font's name and the size; the colour is read from the page
 *    drawn with its words only);
 *  - a photo window (the checkerboard template sellers leave where the photo goes, or a transparent hole) is cut out of
 *    the background and gets a photo piece behind it, which the customer replaces with their own (field kind 'photo');
 *  - "church" in the sample words is "location" (Management, 6 Dec 2026: "replace church with location").
 * Words the designer turned into shapes stay part of the background: they can't be edited (the designer retypes them).
 * Gives what readPsdItem gives: { sides, fonts, effects, warnings, asks } (asks: the texts whose field it couldn't tell).
 */
const sharp = require('sharp');
const artwork = require('./artwork');
const { matchFont, guessWeight, guessItalic } = require('./font-match');
const fields = require('./fields');

const round = (v, n = 2) => Math.round(Number(v || 0) * 10 ** n) / 10 ** n;
const err = (code, detail) => Object.assign(new Error(detail || code), { code });

/** True when the file has pictures in it (a print template has; a laser drawing hasn't). */
function hasPictures(buf) {
  const s = Buffer.isBuffer(buf) ? buf.toString('latin1') : String(buf || '');
  return /\/Subtype\s*\/Image\b/.test(s);
}

const XML_ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unxml = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') {
    const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
  }
  return XML_ENT[e.toLowerCase()] ?? m;
});
const attr = (tag, name) => {
  const m = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return m ? unxml(m[1]) : null;
};

/**
 * txtwrite's TextFormat=0 XML as pages of spans: [[{ font, size, chars: [{ c, x0, x1, y }] }]] in points from the page's
 * top-left corner (y the baseline).
 */
function parseWords(xml) {
  const pages = [];
  for (const pm of String(xml || '').matchAll(/<page\b[^>]*>([\s\S]*?)<\/page>/g)) {
    const spans = [];
    for (const sm of pm[1].matchAll(/<span\b([^>]*)>([\s\S]*?)<\/span>/g)) {
      const font = String(attr(sm[1], 'font') || '').replace(/^[A-Z]{6}\+/, '');
      const size = Number(attr(sm[1], 'size'));
      const chars = [];
      for (const cm of sm[2].matchAll(/<char\b([^>]*)\/>/g)) {
        const b = String(attr(cm[1], 'bbox') || '').trim().split(/\s+/).map(Number);
        const c = attr(cm[1], 'c');
        if (b.length !== 4 || b.some((v) => !Number.isFinite(v)) || c == null) continue;
        chars.push({ c, x0: Math.min(b[0], b[2]), x1: Math.max(b[0], b[2]), y: (b[1] + b[3]) / 2 });
      }
      if (chars.length && size > 0) spans.push({ font, size, chars });
    }
    pages.push(spans);
  }
  return pages;
}

const sameSize = (a, b) => Math.abs(a - b) <= Math.max(a, b) * 0.06;
const isCaps = (t) => /[A-Z]/.test(t) && !/[a-z]/.test(t);

/** Extra space between letters, in ems, guessed from how wide the letters are for their size (0 when ordinary). */
function letterSpacingOf(chars, size) {
  const letters = chars.filter((c) => c.c.trim());
  if (letters.length < 3) return 0;
  const avg = letters.reduce((s, c) => s + (c.x1 - c.x0), 0) / letters.length / size;
  const text = letters.map((c) => c.c).join('');
  if (/[؀-ۿ]/.test(text)) return 0;
  const excess = avg - (isCaps(text) ? 0.7 : 0.55);
  return excess > 0.2 ? Math.round(excess * 20) / 20 : 0;
}

/**
 * The spans of one page as lines: spans on one baseline in one font and size, next to each other, are one line; a gap
 * wider than a space between them adds one.
 */
function linesOf(spans) {
  // (A word drawn twice in one place, as Illustrator does for a text with two fills, is read once.)
  const once = [];
  for (const sp of spans) {
    const key = (x) => x.chars.map((c) => `${c.c}${Math.round(c.x0)},${Math.round(c.y)}`).join('|');
    const k = key(sp);
    if (!once.some((o) => o.font === sp.font && key(o) === k)) once.push(sp);
  }
  const sorted = once.slice().sort((a, b) => a.chars[0].y - b.chars[0].y || a.chars[0].x0 - b.chars[0].x0);
  const lines = [];
  for (const sp of sorted) {
    const y = sp.chars[0].y;
    const x0 = sp.chars[0].x0;
    const ls = letterSpacingOf(sp.chars, sp.size);
    // (Never across other words between them: "MARIA" and "DAVID" with a script "&" between stay three texts.)
    const between = (l) => sorted.some((o) => o !== sp && !l.spans.includes(o) && !(o.font === sp.font && sameSize(o.size, sp.size)) && o.chars.some((c) => c.c.trim()) && Math.abs(o.chars[0].y - y) <= sp.size * 0.6 &&
      o.chars[o.chars.length - 1].x1 > l.x1 + 0.5 && o.chars[0].x0 < x0 - 0.5);
    const prev = lines.find((l) => l.font === sp.font && sameSize(l.size, sp.size) && Math.abs(l.y - y) <= sp.size * 0.15 &&
      x0 - l.x1 >= -sp.size * 0.3 && x0 - l.x1 <= sp.size * (1.2 + l.ls) && !between(l));
    if (prev) {
      const gap = x0 - prev.x1;
      const spaced = /\s$/.test(prev.text) || !sp.chars[0].c.trim();
      if (!spaced && gap > sp.size * (0.3 + Math.max(prev.ls, ls))) prev.text += ' ';
      prev.text += sp.chars.map((c) => c.c).join('');
      prev.chars.push(...sp.chars);
      prev.spans.push(sp);
      prev.x1 = Math.max(prev.x1, sp.chars[sp.chars.length - 1].x1);
      prev.ls = letterSpacingOf(prev.chars, prev.size);
      continue;
    }
    lines.push({ font: sp.font, size: sp.size, y, x0, x1: sp.chars[sp.chars.length - 1].x1, text: sp.chars.map((c) => c.c).join(''), chars: [...sp.chars], spans: [sp], ls });
  }
  for (const l of lines) {
    l.text = l.text.replace(/\s+/g, ' ').trim();
    l.x0 = Math.min(...l.chars.map((c) => c.x0));
    l.x1 = Math.max(...l.chars.map((c) => c.x1));
  }
  return lines.filter((l) => l.text);
}

/**
 * Lines as blocks: a line right under another in the same font and size, lined up with it (centred, left or right),
 * continues it ("STREET NAME 123" / "CITY COUNTRY" is one address).
 */
function blocksOf(lines) {
  const blocks = [];
  const all = lines.slice().sort((a, b) => a.y - b.y || a.x0 - b.x0);
  for (const l of all) {
    const tol = l.size * 0.6;
    const cx = (l.x0 + l.x1) / 2;
    const b = blocks.find((k) => {
      const last = k.lines[k.lines.length - 1];
      const gap = l.y - last.y;
      if (k.font !== l.font || !sameSize(k.size, l.size) || gap < l.size * 0.85 || gap > l.size * 1.9) return false;
      if (k.lines.length > 1 && Math.abs(gap - k.step) > l.size * 0.2) return false;
      // (Never across other words between them: "Save" / "THE" / "Date" stay three texts.)
      const lo = Math.min(last.x0, l.x0);
      const hi = Math.max(last.x1, l.x1);
      if (all.some((o) => o !== l && o !== last && o.y > last.y + 0.5 && o.y < l.y - 0.5 && o.x1 > lo && o.x0 < hi)) return false;
      const lc = (last.x0 + last.x1) / 2;
      return Math.abs(lc - cx) <= tol || Math.abs(last.x0 - l.x0) <= tol || Math.abs(last.x1 - l.x1) <= tol;
    });
    if (b) {
      b.step = l.y - b.lines[b.lines.length - 1].y;
      b.lines.push(l);
    } else blocks.push({ font: l.font, size: l.size, lines: [l], step: 0 });
  }
  for (const b of blocks) {
    const ls = b.lines;
    const tol = b.size * 0.6;
    const centred = ls.every((l) => Math.abs((l.x0 + l.x1) / 2 - (ls[0].x0 + ls[0].x1) / 2) <= tol);
    const left = ls.every((l) => Math.abs(l.x0 - ls[0].x0) <= tol);
    const right = ls.every((l) => Math.abs(l.x1 - ls[0].x1) <= tol);
    b.align = ls.length === 1 || centred ? 'center' : left ? 'left' : right ? 'right' : 'center';
    b.text = ls.map((l) => l.text).join('\n');
    b.x0 = Math.min(...ls.map((l) => l.x0));
    b.x1 = Math.max(...ls.map((l) => l.x1));
    b.top = ls[0].y - b.size * 0.8;
    b.bottom = ls[ls.length - 1].y + b.size * 0.25;
    b.ls = Math.max(...ls.map((l) => l.ls));
  }
  return blocks;
}

/** "church" is "location", in the same letter case (Management, 6 Dec 2026). */
function localWords(text) {
  return String(text).replace(/\bchurch\b/gi, (w) => (w === w.toUpperCase() ? 'LOCATION' : w[0] === w[0].toUpperCase() ? 'Location' : 'location'));
}

/**
 * The colour the words of a box are drawn in: the middle colour of the pixels the words change (the page drawn with
 * and without its words compared) that stand out from the box's surroundings, so words filled with a picture or a
 * shade get their main colour.
 */
function colourIn(whole, back, box) {
  const { data, width: W, height: H } = whole;
  const b = back.data;
  const x0 = Math.max(0, Math.floor(box.x0));
  const x1 = Math.min(W, Math.ceil(box.x1));
  const y0 = Math.max(0, Math.floor(box.top));
  const y1 = Math.min(H, Math.ceil(box.bottom));
  if (!(x1 > x0 && y1 > y0)) return '#000000';
  const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1];
  // The surroundings: the pixels just round the box.
  const ring = [[], [], []];
  const edge = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; ring[0].push(data[i]); ring[1].push(data[i + 1]); ring[2].push(data[i + 2]); };
  for (let x = x0 - 3; x < x1 + 3; x += 2) { edge(x, y0 - 3); edge(x, y1 + 2); }
  for (let y = y0 - 3; y < y1 + 3; y += 2) { edge(x0 - 3, y); edge(x1 + 2, y); }
  const bg = ring[0].length ? ring.map(mid) : [255, 255, 255];
  const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 40000)));
  const changed = [[], [], []];
  const apart = [[], [], []];
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * W + x) * 4;
      const far = Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) > 80;
      if (!far) continue;
      const diff = Math.abs(data[i] - b[i]) + Math.abs(data[i + 1] - b[i + 1]) + Math.abs(data[i + 2] - b[i + 2]) + Math.abs(data[i + 3] - b[i + 3]) > 90;
      for (let k = 0; k < 3; k++) { apart[k].push(data[i + k]); if (diff) changed[k].push(data[i + k]); }
    }
  }
  // (Words that clip a shade or a picture: drawn without them, the shade fills the whole box, so few pixels change;
  // their colour is then what stands out from the surroundings.)
  const use = changed[0].length >= 20 && changed[0].length >= apart[0].length * 0.3 ? changed : apart[0].length >= 20 ? apart : changed[0].length ? changed : null;
  if (!use) return '#000000';
  return `#${use.map((a) => mid(a).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The photo windows of a background: the checkerboard a designer leaves where the customer's photo goes (the usual
 * "your photo here" sign of template sellers), or a transparent hole. Returns the windows' boxes (in its pixels, the
 * big ones only: at least 2% of the side) and the background with each window's checkerboard cut out (transparent),
 * so the photo piece under it shows through and the frame lines drawn over the checkerboard stay.
 */
async function photoWindows(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const lum = (i) => (data[i] * 3 + data[i + 1] * 6 + data[i + 2]) / 10;
  const sat = (i) => Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
  // 1. Cells of a small grid that look like a checkerboard: two light, grey colours alternating with one period both
  //    ways (or nothing drawn at all).
  const cell = Math.max(8, Math.round(Math.max(W, H) / 70));
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  const hit = new Uint8Array(cols * rows);
  const periods = [];
  const at = (x, y) => (y * W + x) * 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cell;
      const y0 = r * cell;
      let clear = 0;
      let n = 0;
      for (let y = y0; y < Math.min(H, y0 + cell); y += 2) for (let x = x0; x < Math.min(W, x0 + cell); x += 2) { n++; if (data[at(x, y) + 3] < 24) clear++; }
      if (n && clear / n > 0.8) { hit[r * cols + c] = 2; continue; }
      let best = 0;
      let bestP = 0;
      for (let p = 2; p <= cell; p++) {
        let ok = 0;
        let m = 0;
        for (let y = y0; y < Math.min(H - 2 * p, y0 + cell); y += 2) {
          for (let x = x0; x < Math.min(W - 2 * p, x0 + cell); x += 2) {
            const i = at(x, y);
            if (sat(i) > 40) { m++; continue; }
            const l = lum(i);
            m++;
            const same = Math.abs(l - lum(at(x + 2 * p, y))) < 10 && Math.abs(l - lum(at(x, y + 2 * p))) < 10 && Math.abs(l - lum(at(x + p, y + p))) < 10;
            const other = Math.abs(l - lum(at(x + p, y))) > 18 && Math.abs(l - lum(at(x, y + p))) > 18;
            if (same && other) ok++;
          }
        }
        const sc = m ? ok / m : 0;
        if (sc > best) { best = sc; bestP = p; }
      }
      if (best > 0.3) { hit[r * cols + c] = 1; periods.push(bestP); }
    }
  }
  // 2. Groups of such cells, big enough to be a photo window.
  const seen = new Uint8Array(cols * rows);
  const groups = [];
  for (let s = 0; s < cols * rows; s++) {
    if (!hit[s] || seen[s]) continue;
    const list = [];
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const q = stack.pop();
      list.push(q);
      const c = q % cols;
      for (const t of [q - 1, q + 1, q - cols, q + cols, q - cols - 1, q - cols + 1, q + cols - 1, q + cols + 1]) {
        if (t < 0 || t >= cols * rows || seen[t] || !hit[t]) continue;
        const tc = t % cols;
        if (Math.abs(tc - c) > 1) continue;
        seen[t] = 1;
        stack.push(t);
      }
    }
    if (list.length * cell * cell >= W * H * 0.02) groups.push(list);
  }
  if (!groups.length) return { windows: [], png };
  // 3. Each group's checkerboard cut out: a pixel of its two colours (or between them) where both colours are near.
  const period = periods.length ? periods.sort((a, b) => a - b)[periods.length >> 1] : 6;
  const win = Math.max(3, period);
  const windows = [];
  for (const g of groups) {
    let bx0 = cols;
    let by0 = rows;
    let bx1 = 0;
    let by1 = 0;
    for (const q of g) { const c = q % cols; const r = (q - c) / cols; bx0 = Math.min(bx0, c); by0 = Math.min(by0, r); bx1 = Math.max(bx1, c); by1 = Math.max(by1, r); }
    const X0 = Math.max(0, (bx0 - 1) * cell);
    const Y0 = Math.max(0, (by0 - 1) * cell);
    const X1 = Math.min(W, (bx1 + 2) * cell);
    const Y1 = Math.min(H, (by1 + 2) * cell);
    // The two colours: the lightest and the darkest greys of the group's cells.
    const ls = [];
    for (const q of g) {
      if (hit[q] !== 1) continue;
      const c = q % cols;
      const r = (q - c) / cols;
      for (let y = r * cell; y < Math.min(H, (r + 1) * cell); y += 3) for (let x = c * cell; x < Math.min(W, (c + 1) * cell); x += 3) { const i = at(x, y); if (sat(i) <= 40) ls.push(lum(i)); }
    }
    ls.sort((a, b) => a - b);
    const lo = ls.length ? ls[Math.floor(ls.length * 0.15)] : 0;
    const hi = ls.length ? ls[Math.floor(ls.length * 0.85)] : 255;
    const dark = (i) => sat(i) <= 40 && Math.abs(lum(i) - lo) <= Math.max(14, (hi - lo) * 0.3);
    const grey = (i) => sat(i) <= 40 && lum(i) >= lo - 14 && lum(i) <= hi + 14;
    // Dark-square pixels counted over a window (a summed table), so a light pixel is cut only inside the board.
    const bw = X1 - X0;
    const bh = Y1 - Y0;
    const sum = new Uint32Array((bw + 1) * (bh + 1));
    for (let y = 0; y < bh; y++) {
      let row = 0;
      for (let x = 0; x < bw; x++) {
        const i = at(X0 + x, Y0 + y);
        row += hi - lo >= 12 && dark(i) ? 1 : 0;
        sum[(y + 1) * (bw + 1) + x + 1] = sum[y * (bw + 1) + x + 1] + row;
      }
    }
    const share = (x, y) => {
      const ax = Math.max(0, x - win);
      const ay = Math.max(0, y - win);
      const bx = Math.min(bw, x + win + 1);
      const by = Math.min(bh, y + win + 1);
      const s = sum[by * (bw + 1) + bx] - sum[ay * (bw + 1) + bx] - sum[by * (bw + 1) + ax] + sum[ay * (bw + 1) + ax];
      return s / ((bx - ax) * (by - ay));
    };
    let cx0 = W;
    let cy0 = H;
    let cx1 = 0;
    let cy1 = 0;
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const i = at(X0 + x, Y0 + y);
        const clear = data[i + 3] < 24;
        let cut = clear;
        if (!cut && grey(i) && hi - lo >= 12) {
          const sh = share(x, y);
          cut = dark(i) ? sh >= 0.15 : sh >= 0.25 && sh <= 0.85;
        }
        if (!cut) continue;
        data[i + 3] = 0;
        if (X0 + x < cx0) cx0 = X0 + x;
        if (Y0 + y < cy0) cy0 = Y0 + y;
        if (X0 + x > cx1) cx1 = X0 + x;
        if (Y0 + y > cy1) cy1 = Y0 + y;
      }
    }
    // (Where a shadow is drawn over the board its squares are darker than the rest: inside each cell found to be
    // board, its own two greys are cut too.)
    for (const q of g) {
      if (hit[q] !== 1) continue;
      const c = q % cols;
      const r = (q - c) / cols;
      const xs = c * cell;
      const ys = r * cell;
      const xe = Math.min(W, xs + cell);
      const ye = Math.min(H, ys + cell);
      const own = [];
      for (let y = ys; y < ye; y++) for (let x = xs; x < xe; x++) { const i = at(x, y); if (data[i + 3] && sat(i) <= 40 && lum(i) >= lo - 90) own.push(lum(i)); }
      if (own.length < cell * cell * 0.6) continue;
      own.sort((p, q2) => p - q2);
      const a = own[Math.floor(own.length * 0.05)] - 8;
      const z = own[Math.floor(own.length * 0.95)] + 8;
      if (z - a < 20) continue;
      for (let y = ys; y < ye; y++) {
        for (let x = xs; x < xe; x++) {
          const i = at(x, y);
          if (data[i + 3] && sat(i) <= 40 && lum(i) >= a && lum(i) <= z) {
            data[i + 3] = 0;
            if (x < cx0) cx0 = x;
            if (y < cy0) cy0 = y;
            if (x > cx1) cx1 = x;
            if (y > cy1) cy1 = y;
          }
        }
      }
    }
    // (The board's squares under a darker shade at its edge: the grey pixels next to the cut part that still change
    // one square over, both across and down, go too; a plain frame or a striped paper round the window stays.)
    {
      const P = Math.max(2, period);
      const lumAt = (x, y) => lum(at(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y))));
      const chequer = (gx, gy) => {
        const l = lumAt(gx, gy);
        const across = Math.max(Math.abs(l - lumAt(gx + P, gy)), Math.abs(l - lumAt(gx - P, gy)));
        const down = Math.max(Math.abs(l - lumAt(gx, gy + P)), Math.abs(l - lumAt(gx, gy - P)));
        const same = Math.min(Math.abs(l - lumAt(gx + P, gy + P)), Math.abs(l - lumAt(gx - P, gy - P)));
        return across > 12 && down > 12 && same < Math.min(across, down) / 2;
      };
      const ok = (x, y) => { const i = at(X0 + x, Y0 + y); return data[i + 3] !== 0 && sat(i) <= 40 && lum(i) >= lo - 90 && lum(i) <= hi + 14 && chequer(X0 + x, Y0 + y); };
      const stack = [];
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (data[at(X0 + x, Y0 + y) + 3] === 0) stack.push(y * bw + x);
      while (stack.length) {
        const p = stack.pop();
        const x = p % bw;
        const y = (p - x) / bw;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= bw || ny >= bh || !ok(nx, ny)) continue;
          data[at(X0 + nx, Y0 + ny) + 3] = 0;
          stack.push(ny * bw + nx);
        }
      }
    }
    // (Grey pixels shut in between the cut part and the window's frame, not reaching past the window, are the rest
    // of the board too: a board half in a shadow by its frame.)
    {
      const cand = (x, y) => { const i = at(X0 + x, Y0 + y); return data[i + 3] !== 0 && sat(i) <= 40 && lum(i) >= lo - 90 && lum(i) <= hi + 14; };
      const out = new Uint8Array(bw * bh);
      const stack = [];
      const seed = (x, y) => { const k = y * bw + x; if (!out[k] && cand(x, y)) { out[k] = 1; stack.push(k); } };
      for (let x = 0; x < bw; x++) { seed(x, 0); seed(x, bh - 1); }
      for (let y = 0; y < bh; y++) { seed(0, y); seed(bw - 1, y); }
      const step = (push) => {
        while (stack.length) {
          const p = stack.pop();
          const x = p % bw;
          const y = (p - x) / bw;
          if (x > 0) push(x - 1, y);
          if (x < bw - 1) push(x + 1, y);
          if (y > 0) push(x, y - 1);
          if (y < bh - 1) push(x, y + 1);
        }
      };
      step(seed);
      const inner = (x, y) => {
        const k = y * bw + x;
        if (out[k] || !cand(x, y)) return;
        out[k] = 2;
        data[at(X0 + x, Y0 + y) + 3] = 0;
        stack.push(k);
      };
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (data[at(X0 + x, Y0 + y) + 3] === 0) stack.push(y * bw + x);
      step(inner);
    }
    // (A second look at the board's edge: a grey pixel mostly surrounded by cut ones is the rest of an edge square.)
    if (cx1 > cx0 && cy1 > cy0) {
      const cut = new Uint8Array(bw * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) cut[y * bw + x] = data[at(X0 + x, Y0 + y) + 3] === 0 ? 1 : 0;
      const cs = new Uint32Array((bw + 1) * (bh + 1));
      for (let y = 0; y < bh; y++) { let row = 0; for (let x = 0; x < bw; x++) { row += cut[y * bw + x]; cs[(y + 1) * (bw + 1) + x + 1] = cs[y * (bw + 1) + x + 1] + row; } }
      for (let y = 0; y < bh; y++) {
        for (let x = 0; x < bw; x++) {
          const i = at(X0 + x, Y0 + y);
          if (cut[y * bw + x] || !grey(i)) continue;
          const ax = Math.max(0, x - win); const ay = Math.max(0, y - win); const bx = Math.min(bw, x + win + 1); const by = Math.min(bh, y + win + 1);
          const k = (cs[by * (bw + 1) + bx] - cs[ay * (bw + 1) + bx] - cs[by * (bw + 1) + ax] + cs[ay * (bw + 1) + ax]) / ((bx - ax) * (by - ay));
          if (k >= (dark(i) ? 0.3 : 0.5)) data[i + 3] = 0;
        }
      }
    }
    if (cx1 > cx0 && cy1 > cy0) windows.push({ left: cx0, top: cy0, width: cx1 - cx0 + 1, height: cy1 - cy0 + 1 });
  }
  const out = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 6 }).toBuffer();
  return { windows, png: out };
}

/** The photo piece shown in a window until the customer puts their own: soft grey with a picture sign. */
function photoPlaceholder(w, h) {
  const s = Math.min(w, h) * 0.22;
  const cx = w / 2;
  const cy = h / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#e4e1dc"/>`
    + `<g fill="none" stroke="#b5aea4" stroke-width="${Math.max(2, s * 0.06)}" stroke-linejoin="round"><rect x="${cx - s}" y="${cy - s * 0.75}" width="${2 * s}" height="${1.5 * s}" rx="${s * 0.12}"/>`
    + `<path d="M${cx - s * 0.8} ${cy + s * 0.55} L${cx - s * 0.25} ${cy - s * 0.05} L${cx + s * 0.1} ${cy + s * 0.3} L${cx + s * 0.4} ${cy + s * 0.05} L${cx + s * 0.8} ${cy + s * 0.55}"/></g>`
    + `<circle cx="${cx + s * 0.45}" cy="${cy - s * 0.35}" r="${s * 0.14}" fill="#b5aea4"/></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

const pngsOf = (out) => (out.pngs || []).map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength));

/**
 * Reads an AI / PDF print template for the batch (see the top). `fonts`: the site's font list. The first two pages are
 * the front and the back. Throws { code: 'pdfEncrypted' | 'vectorUnreadable' } when it can't.
 */
async function readPdfTemplate(buffer, { fonts = [], maxSide = 3000, timeoutMs = 120000 } = {}) {
  const found = artwork.sniff(buffer);
  if (!found || found.kind !== 'pdf') throw err('vectorUnreadable', 'not a PDF or a PDF-compatible Illustrator file');
  if (/\/Encrypt\b/.test(found.data.toString('latin1', 0, Math.min(found.data.length, 4e6)))) throw err('pdfEncrypted');
  let info;
  try {
    info = await artwork.pdfInfo(found.data, { max: 2 });
  } catch (e) {
    throw err('vectorUnreadable', e.detail || e.message);
  }
  const boxes = info.boxes.slice(0, 2).filter(Boolean);
  if (!boxes.length) throw err('vectorUnreadable', 'no page');
  const n = boxes.length;
  const biggest = Math.max(...boxes.map((b) => Math.max(b.w, b.h))) / 72;
  let dpi = Math.max(100, Math.min(300, Math.floor(maxSide / biggest)));
  const draw = (extra) => artwork.gsJob({
    inputs: { 'in.pdf': found.data }, device: 'pngalpha', dpi,
    args: ['-dUseCropBox', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4', '-dMaxBitmap=200000000', '-dFirstPage=1', `-dLastPage=${n}`, ...extra, 'in.pdf'],
  }, timeoutMs);
  const full = (list) => list.length >= n && list.every((b) => b.length > 0);
  let whole = [];
  let backs = [];
  // (A big, busy page can run the converter out of memory: it is drawn again a little smaller, down to 150 DPI.)
  for (;;) {
    whole = pngsOf(await draw([]));
    if (full(whole)) backs = pngsOf(await draw(['-dFILTERTEXT']));
    if (full(whole) && full(backs)) break;
    if (dpi <= 150) throw err('vectorUnreadable', 'the page could not be drawn');
    dpi = Math.max(150, Math.floor(dpi * 0.8));
  }
  const px = dpi / 72;
  const words = await artwork.gsJob({ inputs: { 'in.pdf': found.data }, device: 'txtwrite', args: ['-dTextFormat=0', '-dUseCropBox', '-dFirstPage=1', `-dLastPage=${n}`, 'in.pdf'] }, timeoutMs);
  const pages = parseWords(words.out ? Buffer.from(words.out).toString('utf8') : '');

  const replaced = new Map();
  const warnings = [];
  const sides = [];
  for (let si = 0; si < n; si++) {
    const meta = await sharp(whole[si]).metadata();
    const W = meta.width;
    const H = meta.height;
    const files = [];
    const layers = [];
    // Photo windows first (under the background), then the background, then the words.
    const raw = async (p) => sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true }).then((r) => ({ data: r.data, width: r.info.width, height: r.info.height }));
    const shown = await raw(whole[si]);
    const bare = await raw(backs[si]);
    const { windows: wins, png: back } = await photoWindows(backs[si]);
    for (const [k, w] of wins.entries()) {
      const pw = Math.max(1, Math.round(w.width));
      const ph = Math.max(1, Math.round(w.height));
      files.push(await photoPlaceholder(pw, ph));
      layers.push({ kind: 'image', name: wins.length > 1 ? `Photo ${k + 1}` : 'Photo', left: round(w.left), top: round(w.top), width: pw, height: ph, opacity: 1, file: files.length - 1, field: { key: wins.length > 1 ? `photo${k + 1}` : 'photo', kind: 'photo', label: fields.LABELS.photo, required: false, minScale: 0.6 } });
    }
    files.push(back);
    layers.push({ kind: 'image', name: 'Background', left: 0, top: 0, width: W, height: H, opacity: 1, file: files.length - 1 });
    for (const b of blocksOf(linesOf(pages[si] || []))) {
      const box = { x0: b.x0 * px, x1: b.x1 * px, top: b.top * px, bottom: b.bottom * px };
      const text = localWords(b.text);
      const font = { name: b.font, weight: guessWeight(b.font), italic: guessItalic(b.font) };
      const m = matchFont(font, text, fonts);
      if (m.replaced) {
        const k = `${b.font}|${m.family}`;
        if (!replaced.has(k)) replaced.set(k, { from: b.font, to: m.family, weight: m.weight, layers: [] });
        replaced.get(k).layers.push(text.slice(0, 40));
      }
      layers.push({
        kind: 'text', name: '', text: text.slice(0, 2000),
        left: round(box.x0), top: round(box.top), width: round(box.x1 - box.x0), height: round(box.bottom - box.top), opacity: 1,
        size: round(b.size * px), color: colourIn(shown, bare, box), align: b.align,
        lineHeight: b.lines.length > 1 ? round(b.step / b.size / 1.13, 3) : null, letterSpacing: round(b.ls, 4),
        rtl: /[؀-ۿ]/.test(text), stroke: null, font,
        match: { family: m.family, weight: m.weight, replaced: Boolean(m.replaced) },
      });
    }
    // The side as it looks: a photo window shows its photo piece (the page's own drawing on top).
    // (The page with its words where the background is kept; the photo piece where the checkerboard was cut out.)
    const cutRaw = await sharp(back).ensureAlpha().raw().toBuffer();
    const over = Buffer.from(shown.data);
    for (let i = 3; i < over.length; i += 4) if (cutRaw[i] === 0) over[i] = 0;
    const wordsOver = await sharp(over, { raw: { width: shown.width, height: shown.height, channels: 4 } }).png().toBuffer();
    const parts = layers.filter((l) => l.kind === 'image' && l.field).map((l) => ({ input: files[l.file], left: Math.round(l.left), top: Math.round(l.top) }));
    const composite = await sharp({ create: { width: W, height: H, channels: 4, background: '#ffffff' } })
      .composite([...parts, { input: wordsOver, left: 0, top: 0 }]).png().toBuffer();
    sides.push({ key: si === 0 ? 'front' : 'back', name: null, w: W, h: H, composite, files, layers, dpi });
  }
  if (!sides.some((s) => s.layers.some((l) => l.kind === 'text'))) warnings.push({ code: 'pdfNoWords' });
  // Each text's field, as for a PSD: guessed from the words, the rest asked.
  const all = [];
  sides.forEach((s, si) => s.layers.forEach((l, li) => { if (l.kind === 'text') all.push({ si, li, l }); }));
  const guessed = fields.uniqueKeys(all.map(({ l }) => fields.recognise('', l.text)));
  const asks = [];
  all.forEach(({ si, li, l }, k) => {
    l.field = guessed[k];
    if (!l.field) asks.push({ side: si, layer: li, text: String(l.text || '').slice(0, 80) });
  });
  return { sides, fonts: [...replaced.values()], effects: [], warnings, asks };
}

module.exports = { _photoWindows: photoWindows, readPdfTemplate, hasPictures, parseWords, linesOf, blocksOf, localWords, letterSpacingOf };
