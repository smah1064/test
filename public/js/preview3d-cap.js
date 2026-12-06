/* 3D model of the baseball cap (product 'cap', model.shape 'cap').
 *
 * The cap used to be shown like the clothes: its realistic front photo on a thin, gently bent card. A cap is not
 * flat, so as the view turned it became a dark sliver standing on edge (owner's report, 30 Nov 2026). It is now
 * modelled: a six-panel crown (seams, eyelets, the button on top, the strap opening at the back), a curved visor
 * with its rows of stitching, and the customer's design laid on the front panels at its real print size.
 *
 * Units are inches, y up, the front of the cap towards +z, the crown's base at y = 0.
 *   crown: crownPoint(theta, v): theta round the head (0 at the front, ±π at the back), v from the base (0) to the
 *          top (1). UVs: u = (theta + π) / 2π (the front at 0.5), v.
 *   design: wrapped on like a pressed transfer: its height measured along the front's centre line, its width along
 *          each row round the crown (designPoint), centred at the front.
 *
 * No imports: three.js and the shared canvas helpers come in `helpers` ({ THREE, canvas, texture, designCrop, mat }),
 * so the pure maths below also loads in node for the unit tests.
 */

const TAU = Math.PI * 2;

/** The cap's sizes (inches): a one-size structured cap, 57 cm round the head. */
export const CAP = {
  rx: 3.35, // half the crown's width (side to side)
  rz: 3.75, // half the crown's length (front to back)
  height: 4.0, // crown height
  lean: 0.3, // the top sits this far forward: the front panels stand up, the back slopes
  round: 0.68, // fullness of the crown's sides (1 = a plain half ellipsoid, smaller = fuller)
  visorLength: 2.8, // how far the visor reaches beyond the crown
  visorSpan: 1.25, // the visor meets the crown from -visorSpan to +visorSpan (radians round the head)
  visorThick: 0.09,
  strapHeight: 0.22, // the strap across the back opening
  openingHeight: 1.3, // the back opening's arch, above the base
  openingHalf: 0.43, // half the back opening's width at the base (radians)
};

/** A point of the crown. */
export function crownPoint(theta, v, c = CAP) {
  const phi = (Math.min(1, Math.max(0, v)) * Math.PI) / 2;
  const rho = Math.cos(phi) ** c.round;
  const s = Math.sin(phi);
  return [c.rx * rho * Math.sin(theta), c.height * s, c.rz * rho * Math.cos(theta) + c.lean * s * s];
}

/** How far round a row of the crown, per radian (before scaling by the row's size rho). */
const rowSpeed = (theta, c) => Math.hypot(c.rx * Math.cos(theta), c.rz * Math.sin(theta));

/** Arc-length tables: along the front's centre line (base → top) and round a row (front → back, for rho = 1). */
export function capTables(c = CAP) {
  const N = 600;
  const mer = new Float64Array(N + 1);
  let prev = crownPoint(0, 0, c);
  for (let i = 1; i <= N; i++) {
    const p = crownPoint(0, i / N, c);
    mer[i] = mer[i - 1] + Math.hypot(p[1] - prev[1], p[2] - prev[2]);
    prev = p;
  }
  const row = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const a = (Math.PI * (i - 0.5)) / N;
    row[i] = row[i - 1] + rowSpeed(a, c) * (Math.PI / N);
  }
  return { N, mer, row };
}

/** Inverse of a cumulative table: the fraction (0..1) of the table's range where it reaches `len`. */
function invert(tab, len) {
  const N = tab.length - 1;
  if (len <= 0) return 0;
  if (len >= tab[N]) return 1;
  let lo = 0;
  let hi = N;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (tab[mid] < len) lo = mid;
    else hi = mid;
  }
  return (lo + (len - tab[lo]) / (tab[hi] - tab[lo])) / N;
}

/**
 * Where the design goes: its centre's height along the front's centre line (inches from the base), placed like the
 * flat mockup's print area (about 40% of the crown's height), above the visor seam and below the button.
 */
export function designCentre(printH, c = CAP, tables = capTables(c)) {
  const total = tables.mer[tables.N];
  // The arc length where the front reaches 40% of the crown's height.
  const v = (2 / Math.PI) * Math.asin(0.4);
  let centre = tables.mer[Math.round(v * tables.N)];
  centre = Math.max(centre, printH / 2 + 0.35);
  centre = Math.min(centre, total - 0.6 - printH / 2);
  return centre;
}

/**
 * A point of the design on the crown: `a` inches across from its centre line (+ to the cap's left side, +x), `b`
 * inches up the front's centre line from the base. Returns [theta, v].
 */
export function designPoint(a, b, c = CAP, tables = capTables(c)) {
  const v = invert(tables.mer, b);
  const rho = Math.cos((v * Math.PI) / 2) ** c.round;
  if (rho < 1e-6) return [0, v];
  const theta = Math.sign(a) * invert(tables.row, Math.abs(a) / rho) * Math.PI;
  return [theta, v];
}

/** Is (theta, v) in the back opening (above the strap, under the arch)? */
export function inOpening(theta, v, c = CAP) {
  const y = crownPoint(0, v, c)[1];
  if (y < c.strapHeight || y > c.openingHeight) return false;
  const back = Math.PI - Math.abs(theta); // 0 at the back's centre
  const k = (y - c.strapHeight) / (c.openingHeight - c.strapHeight);
  return back < c.openingHalf * Math.sqrt(Math.max(0, 1 - k * k));
}

/** The visor's corners: where its inner edge (on the crown's base) and outer edge are, for s in -1..1, t in 0..1. */
export function visorPoint(s, t, c = CAP) {
  const th = s * c.visorSpan;
  const ix = c.rx * Math.sin(th) * 0.985;
  const iz = c.rz * Math.cos(th) * 0.985;
  // The outer edge: a rounded "D" from one end of the inner edge to the other, visorLength beyond the front.
  const ex = c.rx * Math.sin(c.visorSpan) * 0.985;
  const ez = c.rz * Math.cos(c.visorSpan) * 0.985;
  const al = (s * Math.PI) / 2;
  const n = 2.4;
  const ox = ex * Math.sign(al) * Math.abs(Math.sin(al)) ** (2 / n);
  const oz = ez + (c.rz + c.visorLength - ez) * Math.abs(Math.cos(al)) ** (2 / n);
  const x = ix + (ox - ix) * t;
  const z = iz + (oz - iz) * t;
  // Curved: the visor tips down towards its edge, its sides more than its middle (nothing where it meets the crown).
  const reach = Math.hypot(x - ix, z - iz);
  const y = -reach * (0.17 + 0.12 * Math.abs(x));
  return [x, y, z];
}

/** An indexed grid geometry from a point function over (i / nu, j / nv), with its own UVs. */
function grid(THREE, nu, nv, point, uv, flip) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3);
  const uvs = new Float32Array((nu + 1) * (nv + 1) * 2);
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i;
      const p = point(i / nu, j / nv);
      pos.set(p, k * 3);
      uvs.set(uv(i / nu, j / nv), k * 2);
    }
  }
  const idx = [];
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const cc = a + nu + 1;
      const d = cc + 1;
      if (flip) idx.push(a, cc, b, b, cc, d);
      else idx.push(a, b, cc, b, d, cc);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function rgbOf(hex) {
  const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const shade = (rgb, k) => `rgb(${rgb.map((x) => Math.round(Math.min(255, x * k))).join(',')})`;

/** The crown's cloth: the colour, the six panels' seams with their stitching, the eyelets, the back opening. */
function crownCanvas(helpers, hex, c, tables, lining) {
  const W = 2048;
  const H = 1024;
  const cv = helpers.canvas(W, H);
  const ctx = cv.getContext('2d');
  const rgb = rgbOf(hex);
  const dark = (rgb[0] + rgb[1] + rgb[2]) / 3 < 90;
  ctx.fillStyle = shade(rgb, lining ? 0.82 : 1);
  ctx.fillRect(0, 0, W, H);
  const ux = (theta) => ((theta + Math.PI) / TAU) * W;
  const vy = (v) => (1 - v) * H;
  if (!lining) {
    // A light twill: fine diagonal lines.
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
    ctx.lineWidth = 1;
    for (let x = -H; x < W; x += 5) {
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + H, 0);
      ctx.stroke();
    }
    // Six panels: the seams at the front's centre, ±60°, ±120° and the back, each with a row of stitches beside it.
    for (let k = -3; k <= 3; k++) {
      const x = ux((k * Math.PI) / 3);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x - 2, 0, 4, H);
      ctx.fillStyle = dark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(x - 1, 0, 2, H);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      for (const dx of [-9, 9]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, H);
        ctx.lineTo(x + dx, H * 0.08);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    // Rows of stitching round the base (the sweatband inside).
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 14);
    ctx.lineTo(W, H - 14);
    ctx.stroke();
    ctx.setLineDash([]);
    // An eyelet in each panel: round on the cloth, so drawn as an ellipse in the texture.
    const vE = 0.66;
    const rho = Math.cos((vE * Math.PI) / 2) ** c.round;
    const iMer = Math.round(vE * tables.N);
    const perInV = H / tables.mer[tables.N];
    for (let k = 0; k < 6; k++) {
      const th = -Math.PI + Math.PI / 6 + (k * Math.PI) / 3;
      const perInU = W / TAU / (rho * rowSpeed(th, c));
      const r = 0.1;
      const cx = ux(th);
      const cy = vy(iMer / tables.N);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * perInU, r * perInV, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = shade(rgb, 0.35);
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.55 * perInU, r * 0.55 * perInV, 0, 0, TAU);
      ctx.fill();
    }
  }
  // The back opening: cut out of the cloth (the material's alphaTest drops it).
  const img = ctx.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y++) {
    const v = 1 - (y + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const theta = ((x + 0.5) / W) * TAU - Math.PI;
      if (Math.abs(theta) < 2.4) continue;
      if (inOpening(theta, v, c)) img.data[(y * W + x) * 4 + 3] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/** The visor's top: the colour and its rows of stitching, parallel to the edge. */
function visorCanvas(helpers, hex) {
  const W = 1024;
  const H = 512;
  const cv = helpers.canvas(W, H);
  const ctx = cv.getContext('2d');
  const rgb = rgbOf(hex);
  const dark = (rgb[0] + rgb[1] + rgb[2]) / 3 < 90;
  ctx.fillStyle = shade(rgb, 1);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  // Canvas rows are rows of constant t: the top of the canvas is the visor's edge (t = 1).
  for (let k = 1; k <= 7; k++) {
    const y = k * 18;
    ctx.beginPath();
    ctx.moveTo(W * 0.04, y);
    ctx.lineTo(W * 0.96, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  return cv;
}

/** Build the cap. */
export function buildCap(m, hex, tex, renderer, product, side, helpers) {
  const { THREE, texture, designCrop, mat } = helpers;
  const c = { ...CAP, ...((m && m.cap) || {}) };
  const tables = capTables(c);
  const g = new THREE.Group();
  const rgb = rgbOf(hex);
  // The cloth a touch under full brightness and with less of the room's reflection, so a white cap keeps its
  // shading and a black one reads as black. (The design keeps the usual material: its colours as printed.)
  const cloth = (opts) => mat('fabric', { envMapIntensity: 0.4, ...opts });
  const tone = (k) => shade(rgb, 0.9 * k);
  const MAPPED = 0xe6e6e6;

  // The crown, and its lining (seen through the back opening and from below).
  const NU = 160;
  const NV = 64;
  const crownGeo = () => grid(THREE, NU, NV, (u, v) => crownPoint(u * TAU - Math.PI, v, c), (u, v) => [u, v], false);
  const outer = new THREE.Mesh(crownGeo(), cloth({ map: texture(crownCanvas(helpers, hex, c, tables, false), renderer), color: MAPPED, alphaTest: 0.5 }));
  const lining = new THREE.Mesh(crownGeo(), cloth({ map: texture(crownCanvas(helpers, hex, c, tables, true), renderer), color: MAPPED, alphaTest: 0.5, side: THREE.BackSide }));
  outer.name = 'cap-crown';
  g.add(outer, lining);

  // The button on top.
  const top = crownPoint(0, 1, c);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16), cloth({ color: tone(1) }));
  button.scale.set(1, 0.42, 1);
  button.position.set(top[0], top[1] - 0.02, top[2]);
  g.add(button);

  // The strap across the back opening (a band a little outside the crown, as the strap sits over the opening).
  const strapGeo = grid(THREE, 24, 1, (u, v) => {
    const th = Math.PI + (u - 0.5) * 2 * (c.openingHalf + 0.12);
    const p = crownPoint(th, invert(tables.mer, 0.03 + v * (c.strapHeight - 0.06)), c);
    return [p[0] * 1.012, p[1], p[2] * 1.012];
  }, (u, v) => [u, v], false);
  const strap = new THREE.Mesh(strapGeo, cloth({ color: tone(0.9), side: THREE.DoubleSide }));
  g.add(strap);

  // The visor: a curved top and underside, and the rounded edge between them.
  const NS = 96;
  const NT = 24;
  const visorTop = grid(THREE, NS, NT, (s, t) => visorPoint(s * 2 - 1, t, c), (s, t) => [s, t], true);
  const visorUnder = grid(THREE, NS, NT, (s, t) => {
    const p = visorPoint(s * 2 - 1, t, c);
    return [p[0], p[1] - c.visorThick, p[2]];
  }, (s, t) => [s, t], false);
  const edge = grid(THREE, NS, 4, (s, k) => {
    const p = visorPoint(s * 2 - 1, 1, c);
    const a = k * Math.PI; // round the edge, from the top to the underside
    const out = 0.5 * c.visorThick * Math.sin(a);
    const sl = (s * 2 - 1) * (Math.PI / 2);
    const nx = Math.sin(sl);
    const nz = Math.cos(sl);
    return [p[0] + nx * out, p[1] - c.visorThick * (1 - Math.cos(a)) / 2, p[2] + nz * out];
  }, (s, k) => [s, k], true);
  const visorMat = cloth({ map: texture(visorCanvas(helpers, hex), renderer), color: MAPPED });
  const underMat = cloth({ color: tone(0.8) });
  g.add(new THREE.Mesh(visorTop, visorMat), new THREE.Mesh(visorUnder, underMat), new THREE.Mesh(edge, cloth({ color: tone(1), side: THREE.DoubleSide })));

  // The customer's design on the front panels, at its real print size.
  const crop = designCrop(tex && side && tex[side.id]);
  if (crop) {
    const pw = side.printWidthIn || 4.5;
    const ph = (pw * crop.height) / crop.width;
    const mid = designCentre(ph, c, tables);
    const lift = 0.015;
    const decalGeo = grid(THREE, 64, 48, (u, v) => {
      const [th, vv] = designPoint((u - 0.5) * pw, mid + (v - 0.5) * ph, c, tables);
      const p = crownPoint(th, vv, c);
      // Lift it off the cloth along the surface's normal (from the neighbouring points).
      const e = 1e-3;
      const pu = crownPoint(th + e, vv, c);
      const pv = crownPoint(th, Math.min(1, vv + e), c);
      const du = [pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]];
      const dv = [pv[0] - p[0], pv[1] - p[1], pv[2] - p[2]];
      const n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
      const l = Math.hypot(...n) || 1;
      return [p[0] + (n[0] / l) * lift, p[1] + (n[1] / l) * lift, p[2] + (n[2] / l) * lift];
    }, (u, v) => [u, v], false);
    const decal = new THREE.Mesh(decalGeo, mat('fabric', { map: texture(crop, renderer), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    decal.name = 'cap-design';
    decal.renderOrder = 1;
    g.add(decal);
  }

  // A three-quarter view to start with, so the crown and the visor both show.
  g.rotation.y = -0.45;
  return g;
}
