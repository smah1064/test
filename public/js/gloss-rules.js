/*
 * Finishes on letterheads and folders (#340; the engine was built for 3D raised gloss, #306): the rules, shared by the
 * browser (window.POD_GLOSS) and Node.
 *
 * WHAT IT IS FOR: the numbers, the per-product data (where on the paper a finish may NOT go) and the pure checks for the
 * finish layers: flat spot UV, 3D raised gloss, raised foil and hot foil. No DOM, no network: the editor and the server run
 * the same code, so the editor's warning and the server's refusal can never disagree.
 *
 * WHICH PASSES EXIST is NOT listed here (Management, 5-6 Dec 2026: finishes only on letterheads and folders, none on business
 * cards, from 1,000 copies). The list of the 13 passes, their names, the papers and the prices live ONLY in src/finishes.js and
 * reach the editor as `product.finishes` (src/finishes.js productInfo). This file only reads a pass id (passKind, passColour)
 * and mirrors the price rule (passPrice) so the editor can show a price the server then confirms.
 *
 * WHO USES IT: the editor (public/js/editor.js: zones, the checks list, the meter) and the server (src/gloss.js,
 * src/finishes.js is the other way: it never reads this file). Adding a product is data here (PRODUCTS) plus its entry in
 * src/finishes.js, never a new code path per product.
 *
 *   SETTINGS                          every number in one place
 *   SOFT_FX / LETTER_FX               text styles a clear gloss stops (F6) / lets through (#340 part 7)
 *   PRODUCTS                          per-product data (letterhead, folders)
 *   config(id)                        the product's entry, or null
 *   edgeMm(product, sideId?)          the no-finish edge band
 *   zones(product, sideId)            no-finish zones, mm, in the side's trim coordinates (edge band, folders' spine band)
 *   passKind(pass) / passColour(pass) 'raisedfoil-gold' -> 'raisedfoil' / 'gold' (the id only, no list of passes)
 *   passPrice(prices, sizes, pass, copies, min)   the editor's mirror of the server's price rule
 *   lamIncluded(finishInfo, passesUsed)           whether the matte lamination is inside the price of what is used
 *   textPt(fontSize, scaleY, ppi)     a text's size in points
 *   coverageLevel(pct, kind)          'none' | 'ok' | 'warn' | 'stop' (the numbers are the kind's own: coverageNumbers)
 *   checkElements(elements, ctx)      the issues list
 *   group(issues)                     "first 3 of a kind, then 'and n more'"
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.POD_GLOSS = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  /*
   * Every number the gloss rules use. These are the PLACEHOLDER values of the approved build file ("Every number in one
   * place", #306). The chosen printer's test may change any of them without changing the design. Source in brackets:
   * request = the owner's request on #306; research = the Research chat's rule set; ruling = our own ruling in the build file.
   */
  const SETTINGS = {
    textStopPt: 10, // gloss text under this size stops the order (request #306)
    textWarnPt: 12, // ...and under this one warns (request #306 and research)
    // OPEN POINT: the request says 10 pt for Arabic too, the research says 12. Kept at 10 as requested; it is a setting.
    textStopPtArabic: 10, // (request #306; open: research says 12)
    lineStopMm: 0.5, // a gloss line thinner than this stops (request and research; the check is not built yet)
    lineWarnMm: 1, // ...and thinner than this warns (request and research; not built yet)
    gapWarnMm: 2, // two gloss areas closer than this warn: they would join (request and research)
    // OPEN POINT: edge band 3 mm (request) or the product's own safe line when that is larger (research); we use the larger.
    edgeMm: 3, // the no-gloss band along the trim (request; see edgeMm())
    // The size floor of a finish's look, by the part's SHORTER side on screen in CSS px (#340 part 1; ds-check-customer 2.1):
    // lookFlatUnderPx and more: the full look; markHideUnderPx and more: the full look and the finish mark; under lookFlatUnderPx: the
    // outline and a flat fill only (holographic and glitter become flat silver). Management's approval, 6 Dec 2026.
    lookFlatUnderPx: 12, // under this size on screen a part shows only its outline and flat fill, no shine
    foldBandMm: 6, // no gloss within this of a card's fold (build file, ruling 1: ours)
    coverageWarnPct: 30, // gloss over this share of a side warns: the cards can stick together (request and research)
    coverageStopPct: 50, // ...over this it stops (request and research)
    bigSolidMm: [25, 25], // a solid gloss area bigger than this in both directions warns (request and research)
    sameKindListed: 3, // checks of one kind listed before "and {n} more" (UX spec 4.4)
    markHideUnderPx: 28, // the finish mark is hidden on a part whose shorter side is under this on screen, on every device (#340 part 1; was phone-only in #306)
    maskPpi: 600, // resolution of the printer's mask file (research; the printer's test may change it)
    maskFormat: 'k100', // the mask is one colour, black only (research; the printer's test may change it)
  };

  /*
   * Per-product data (#340, Management 5-6 Dec 2026: finishes only on letterheads and folders). sides: the sides that can take
   * a finish. spine: where a fold line crosses the side, as shares of the trim's width plus the no-finish band on each side of
   * it (null: no fold). coverage: what the 30%/50% meter counts ('side' each side, 'panel' the panel the finish is on).
   * The folder's outside is 44 cm wide: FOLDER is x 30..470 in src/products.js, and its spine fold lines are at 246 and 254, so
   * 216 and 224 mm from the trim's left edge (216 / 440 and 224 / 440 of the width). The band is 6 mm beyond each fold line.
   */
  const PRODUCTS = {
    letterhead: { sides: ['front'], spine: null, coverage: 'side' },
    folders: { sides: ['front'], spine: { x0: 216 / 440, x1: 224 / 440, bandMm: 6 }, coverage: 'panel' },
  };

  /*
   * The text styles of the editor (editor.js TEXT_FX) by what they do to a finish (#340 part 7, Management 6 Dec 2026). Under a FOIL every
   * style is switched off at render time (F3, editor.js). Under a CLEAR gloss (flat spot UV, raised gloss) the build file says: styles
   * that are letters only (LETTER_FX) stay; the others (SOFT_FX: a gradient, a shadow, a glow) are a stop, `finish.check.soft`. That stop
   * is the checks stage (F6): F3 only keeps the two lists here so the editor and the server read the same one.
   */
  const SOFT_FX = ['shadow', 'neon', 'extrude', 'retro', 'sunset', 'gold', 'ocean'];
  const LETTER_FX = ['outline', 'sticker'];

  // Small helpers: own-property test (so 'constructor' is not a product), rounding to 1 decimal, and a tolerance for
  // comparing millimetres.
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const r1 = (v) => Math.round(v * 10) / 10;
  const EPS = 1e-6;

  /** The product's finish data, or null for a product without any (adding a product later is data only). */
  function config(productId) {
    return has(PRODUCTS, productId) ? PRODUCTS[productId] : null;
  }

  /**
   * The width of the no-gloss edge band, in mm: the larger of SETTINGS.edgeMm and the product's own safe line. `product` is
   * the product as /api/products serves it; its safe line (inches) is on each side (side.safeIn), or product.safeIn if given;
   * `sideId` (optional) picks one side, else the largest. (#306 request: 3 mm; research: the safe line;
   * both are open, so we take the larger; folders' safe line is 0.25 in = 6.35 mm.)
   */
  function edgeMm(product, sideId) {
    if (!product) return SETTINGS.edgeMm;
    // The safe line is kept per SIDE in src/products.js (side.safeIn); a product-level safeIn is honoured too.
    const sides = (product.sides || []).filter((s) => !sideId || s.id === sideId);
    const safeIn = Math.max(product.safeIn || 0, ...sides.map((s) => s.safeIn || 0));
    return Math.max(SETTINGS.edgeMm, safeIn * 25.4);
  }

  // Not exported: The side's trim size in mm: its print width and the print area's aspect.
  function trimOf(product, side) {
    const w = side.printWidthIn * 25.4;
    const a = side.printArea;
    return { w, h: a && a.w ? (w * a.h) / a.w : w };
  }

  /**
   * The no-finish zones of a side, in mm, in the side's TRIM coordinates (0,0 = top-left of the trim):
   * [{ kind: 'edge', rects }] and, for a product with a spine (folders), { kind: 'fold', rect, edge: 'spine' }: the band from
   * x0 * width - bandMm to x1 * width + bandMm, the full height (#340: "or 6 mm of the spine folds"). The edge band is on all
   * four sides (no fold replaces an edge any more). [] for a side that takes no finish or a product without data. Trim size =
   * printWidthIn and the print area's aspect.
   */
  function zones(product, sideId) {
    const c = product && config(product.id);
    if (!c || !c.sides.includes(sideId)) return [];
    const side = (product.sides || []).find((s) => s.id === sideId);
    if (!side || !(side.printWidthIn > 0)) return [];
    const { w, h } = trimOf(product, side);
    const e = edgeMm(product, sideId);
    const out = [{ kind: 'edge', rects: [{ x: 0, y: 0, w, h: e }, { x: 0, y: h - e, w, h: e }, { x: 0, y: 0, w: e, h }, { x: w - e, y: 0, w: e, h }] }];
    if (c.spine) {
      const x0 = c.spine.x0 * w - c.spine.bandMm;
      const x1 = c.spine.x1 * w + c.spine.bandMm;
      out.push({ kind: 'fold', rect: { x: x0, y: 0, w: x1 - x0, h }, edge: 'spine' });
    }
    return out;
  }

  /**
   * A pass id read as { kind, colour } (#340): 'raisedfoil-gold' -> 'raisedfoil' / 'gold', 'spotuv' -> 'spotuv' / null.
   * It reads the id only; the list of valid passes lives in src/finishes.js. Anything that is not text of the shape
   * <kind> or <kind>-<colour> gives null.
   */
  function parseId(pass) {
    const m = typeof pass === 'string' ? /^([a-z]+)(?:-([a-z]+))?$/.exec(pass) : null;
    return m ? { kind: m[1], colour: m[2] || null } : null;
  }
  function passKind(pass) {
    const p = parseId(pass);
    return p ? p.kind : null;
  }
  function passColour(pass) {
    const p = parseId(pass);
    return p ? p.colour : null;
  }

  const round2 = (v) => Math.round(v * 100) / 100;

  /**
   * One pass's price for `copies` copies, the editor's mirror of src/finishes.js passPrice (#340). `prices` is
   * product.finishes.prices ({ <pass>: { <sizeId>: price } }), `sizes` the product's sizes (each with .copies), `min` the
   * product's finishes.min. null when copies is below min or no pack up to `copies` has a price; an exact pack gives its price;
   * otherwise the largest pack not above `copies` at its rate per copy.
   */
  function passPrice(prices, sizes, pass, copies, min) {
    if (!(copies >= min)) return null;
    const row = (prices && prices[pass]) || {};
    let best = null;
    for (const z of sizes || []) {
      const n = Number(z && z.copies);
      if (!(n > 0) || n > copies || row[z.id] == null) continue;
      if (!best || n > best.copies) best = { copies: n, price: row[z.id] };
    }
    if (!best) return null;
    return round2(best.copies === copies ? best.price : (best.price / best.copies) * copies);
  }

  /**
   * Is the matte lamination inside the price of what is used (#340, Management's question 28)? True when the product's
   * finishes carry a lamination and a used pass's kind is one of its `kinds`.
   */
  function lamIncluded(finishInfo, passesUsed) {
    const lam = finishInfo && finishInfo.lamination;
    if (!lam || !Array.isArray(lam.kinds)) return false;
    return (passesUsed || []).some((p) => lam.kinds.includes(passKind(p)));
  }

  /**
   * A text's size in points = font size x |vertical scale| / pixels per inch x 72. The font size, not the letters' height
   * (research, "Four details"): that is the number printers and customers mean by "10 pt".
   */
  function textPt(fontSize, scaleY, pxPerIn) {
    return ((Number(fontSize) || 0) * Math.abs(Number(scaleY) || 0) / pxPerIn) * 72;
  }

  /**
   * How much of the side the gloss covers: 'none' (0), 'ok' (up to the warn share, 30), 'warn' (up to 50), 'stop' (over 50).
   * Edges are inclusive of the lower level: exactly 30 is ok, exactly 50 is warn. (#306 request and research.)
   */
  function coverageLevel(pct, kind) {
    if (!(pct > 0)) return 'none';
    const n = coverageNumbers(kind);
    if (pct <= n.warn) return 'ok';
    if (pct <= n.stop) return 'warn';
    return 'stop';
  }

  /*
   * The warn and stop shares of the side per KIND of finish (#340 F6a, Part 5 and 6.1: "the warning and stop numbers are the printer's
   * numbers, per finish"). F1 gave one pair for every finish (SETTINGS.coverageWarnPct / coverageStopPct: the spot UV ones, Management's
   * samples 30 and 50, "the same for the foils, said to be samples"), so this map is empty until a printer quotes a different pair for a
   * kind: { spotuv: { warn, stop }, raisedgloss: …, raisedfoil: …, hotfoil: … }. A kind with no entry reads the spot UV pair.
   */
  const COVERAGE_BY_KIND = {};
  /** { warn, stop } for a kind ('spotuv' | 'raisedgloss' | 'raisedfoil' | 'hotfoil'); a kind with no pair of its own gets the spot UV one. */
  function coverageNumbers(kind) {
    const k = has(COVERAGE_BY_KIND, kind) ? COVERAGE_BY_KIND[kind] : null;
    return { warn: k && k.warn != null ? k.warn : SETTINGS.coverageWarnPct, stop: k && k.stop != null ? k.stop : SETTINGS.coverageStopPct };
  }

  // Not exported: Two rects overlap by an area (touching does not count).
  function overlaps(a, b) {
    return a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
  }
  /** The distance between two rects that do not overlap (0 when they touch), or null when they overlap. */
  function distance(a, b) {
    const gx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w);
    const gy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
    if (gx < -EPS && gy < -EPS) return null;
    return Math.hypot(Math.max(gx, 0), Math.max(gy, 0));
  }

  /**
   * What is wrong with the glossed elements of ONE side. elements: [{ id, name, kind: 'text'|'shape'|'logo', arabic, pt (texts),
   * rectMm {x,y,w,h} in trim coordinates, solid (a filled area, not text) }]. ctx: { trimMm {w,h}, zones, coveragePct, side }.
   * Returns [{ key, level: 'stop'|'warn', ids, vars }]; the keys are the editor's wording keys (build file "Wording"). A stop
   * blocks "Add to cart" (build file point 10). Text under the stop size stops, up to the warn size warns; Arabic has its own
   * floor (open point). Gloss in the edge or the fold band, or outside the trim, stops. Two separate areas closer than the gap
   * (touching counts, overlapping does not) warn, one issue per pair. A big solid area warns. Coverage warns or stops.
   * Millimetres are rounded to one decimal.
   */
  function checkElements(elements, ctx) {
    const issues = [];
    const list = Array.isArray(elements) ? elements : [];
    const zs = (ctx && ctx.zones) || [];
    const trim = ctx && ctx.trimMm;
    const edgeZone = zs.find((z) => z.kind === 'edge');
    const foldZone = zs.find((z) => z.kind === 'fold');
    const edgeBand = edgeZone && edgeZone.rects.length ? Math.min(edgeZone.rects[0].w, edgeZone.rects[0].h) : 0;

    for (const el of list) {
      if (!el) continue;
      const name = el.name;
      if (el.kind === 'text' && typeof el.pt === 'number') {
        const stop = el.arabic ? SETTINGS.textStopPtArabic : SETTINGS.textStopPt;
        if (el.pt < stop) issues.push({ key: 'gloss.check.textStop', level: 'stop', ids: [el.id], vars: { name, pt: r1(el.pt), min: stop } });
        else if (el.pt < SETTINGS.textWarnPt) issues.push({ key: 'gloss.check.textWarn', level: 'warn', ids: [el.id], vars: { name, pt: r1(el.pt), min: SETTINGS.textWarnPt } });
      }
      const r = el.rectMm;
      if (r && zs.length) {
        const outside = trim && (r.x < -EPS || r.y < -EPS || r.x + r.w > trim.w + EPS || r.y + r.h > trim.h + EPS);
        if (outside || (edgeZone && edgeZone.rects.some((q) => overlaps(r, q)))) {
          issues.push({ key: 'gloss.check.edge', level: 'stop', ids: [el.id], vars: { name, mm: r1(edgeBand) } });
        }
        if (foldZone && overlaps(r, foldZone.rect)) {
          issues.push({ key: 'gloss.check.fold', level: 'stop', ids: [el.id], vars: { name, mm: r1(Math.min(foldZone.rect.w, foldZone.rect.h)) } });
        }
      }
      if (el.solid && r && r.w > SETTINGS.bigSolidMm[0] && r.h > SETTINGS.bigSolidMm[1]) {
        issues.push({ key: 'gloss.check.big', level: 'warn', ids: [el.id], vars: { w: r1(r.w), h: r1(r.h) } });
      }
    }

    // One issue per pair, in the order the elements are given.
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (!a || !b || !a.rectMm || !b.rectMm) continue;
        const d = distance(a.rectMm, b.rectMm);
        if (d !== null && d < SETTINGS.gapWarnMm) {
          issues.push({ key: 'gloss.check.gap', level: 'warn', ids: [a.id, b.id], vars: { a: a.name, b: b.name, mm: r1(d), min: SETTINGS.gapWarnMm } });
        }
      }
    }

    const level = coverageLevel(ctx && ctx.coveragePct);
    if (level === 'warn') issues.push({ key: 'gloss.meter.warn', level: 'warn', ids: [], vars: { pct: SETTINGS.coverageWarnPct } });
    if (level === 'stop') issues.push({ key: 'gloss.meter.stop', level: 'stop', ids: [], vars: { pct: SETTINGS.coverageStopPct } });
    return issues;
  }

  /**
   * Keeps the first SETTINGS.sameKindListed (3) issues of each kind and adds one 'gloss.check.more' { n } for the rest, so a
   * long list stays readable (UX spec 4.4, build file point 9). `more` has the worst level of what it hides and the hidden
   * issues' ids, so a tap can still select them.
   */
  function group(issues) {
    const order = [];
    const byKey = new Map();
    for (const is of issues || []) {
      if (!byKey.has(is.key)) { byKey.set(is.key, []); order.push(is.key); }
      byKey.get(is.key).push(is);
    }
    const out = [];
    for (const key of order) {
      const all = byKey.get(key);
      out.push(...all.slice(0, SETTINGS.sameKindListed));
      const rest = all.slice(SETTINGS.sameKindListed);
      if (rest.length) {
        out.push({ key: 'gloss.check.more', level: rest.some((x) => x.level === 'stop') ? 'stop' : 'warn', ids: rest.flatMap((x) => x.ids || []), vars: { n: rest.length } });
      }
    }
    return out;
  }

  return { SETTINGS, SOFT_FX, LETTER_FX, PRODUCTS, config, edgeMm, zones, passKind, passColour, passPrice, lamIncluded, textPt, coverageLevel, coverageNumbers, COVERAGE_BY_KIND, checkElements, group };
}));
