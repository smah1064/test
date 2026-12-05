/*
 * 3D raised gloss («لمعة بارزة 3D», issue #306): the rules, shared by the browser (window.POD_GLOSS) and Node.
 *
 * WHAT IT IS FOR: a clear raised shine (spot UV) on the parts of a card the customer chooses (a name, a logo, a border).
 * This file holds the numbers, the per-product data and the pure functions that decide where gloss may go and what is
 * wrong with it. No DOM, no network: both sides run the same code, so the editor's warning and the server's refusal
 * can never disagree.
 *
 * WHO USES IT: the editor (public/js/editor.js: zones, the checks list, the meter) and the server (src/gloss.js: which
 * sides a choice covers, which papers and laminations are refused). Later stages (the printer's mask file, the
 * preview, the proof) read the same SETTINGS.
 *
 * PER-PRODUCT SETTINGS ARE DATA (build file, "First products"): to add a product, add an entry to PRODUCTS here, the
 * gloss option to the product in src/products.js, and its approved picture. Never a new code path per product.
 * (Management 5 Dec 2026: switched off for customers until a printer is confirmed; the switch is in src/gloss.js.)
 * Since the owner's rule of 5 Dec 2026 (#339) PRODUCTS is empty: business and folded cards are TEST_PRODUCTS, never offered,
 * kept so the engine stays tested until letterheads and folders get finishes (#340).
 *
 *   SETTINGS                         every number in one place
 *   PRODUCTS                         per-product data (the products that offer gloss)
 *   TEST_PRODUCTS                    business and folded cards: for the tests only (#339)
 *   useTestProducts(on)              lets config() see TEST_PRODUCTS (tests only)
 *   isTestProduct(id)                whether a product is a test-only one
 *   config(id)                       the product's entry, or null
 *   sidesFor(id, choiceId)           the side ids a gloss choice covers
 *   edgeMm(product, sideId?)         the no-gloss edge band
 *   foldEdge(id, options)            'right' | 'left' | null
 *   zones(product, sideId, options)  no-gloss zones, mm, in the side's trim coordinates
 *   textPt(fontSize, scaleY, ppi)    a text's size in points
 *   coverageLevel(pct)               'none' | 'ok' | 'warn' | 'stop'
 *   checkElements(elements, ctx)     the issues list
 *   group(issues)                    "first 3 of a kind, then 'and n more'"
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
    foldBandMm: 6, // no gloss within this of a card's fold (build file, ruling 1: ours)
    coverageWarnPct: 30, // gloss over this share of a side warns: the cards can stick together (request and research)
    coverageStopPct: 50, // ...over this it stops (request and research)
    bigSolidMm: [25, 25], // a solid gloss area bigger than this in both directions warns (request and research)
    sameKindListed: 3, // checks of one kind listed before "and {n} more" (UX spec 4.4)
    markHideUnderPx: 28, // the editor's gloss mark is hidden on elements narrower than this on a phone (design-system check C)
    maskPpi: 600, // resolution of the printer's mask file (research; the printer's test may change it)
    maskFormat: 'k100', // the mask is one colour, black only (research; the printer's test may change it)
  };

  /*
   * Per-product gloss data (build file, "First products"). choices: choice id -> the side ids it covers (the chip's price is
   * the TOTAL for those sides). sides: the sides that can take gloss. greyPapers: `colors` ids that do not work with gloss.
   * setPaper: the paper chosen when gloss is turned on from a greyed paper. lamination: the lamination option, what gloss
   * sets, and the only choices allowed with gloss (null: nothing to choose). fold: where the fold option lives and its band.
   * coverage: what the 30%/50% meter counts ('side' each side, 'cover' the cover only).
   */
  // The products that offer gloss: NONE since 5 Dec 2026. The owner's general rule (#339, docs/finishes/plan.md) takes raised
  // gloss off business cards ("None of the three") and folded cards ("Remove"); only letterheads and folders will take
  // finishes, from 1,000 copies, once the UI/UX account's pictures (#340) are approved. Their entries come here then.
  const PRODUCTS = {};

  /*
   * TEST-ONLY PRODUCTS: business cards and folded cards, where raised gloss was first built (#306) and tested. NEVER offered:
   * the owner took gloss off them on 5 Dec 2026 (#339). They stay here only so the gloss engine (the layer, the checks, the
   * print masks, the proof, the preview) keeps being tested until finishes reach letterheads and folders, and then the tests
   * move to those products (the owner's answer the same day, in the «editor» chat: "Keep, test-only product").
   * config() sees them only after useTestProducts(true). The server calls it only for an app created with `raisedGloss: true`,
   * which only tests do: the shop's server.js never passes it, and RAISED_GLOSS=on does not turn it on (src/gloss.js
   * enabled()). The editor calls it only for a product the server served with `glossTest: true` (src/gloss.js forShop()).
   */
  const TEST_PRODUCTS = {
    // Business cards: Front or Both sides from day one (Management 5 Dec: both sides drawn and approved). Matte lamination only
    // (G5: soft-touch may be added later as data).
    bizcards: {
      choices: { none: [], front: ['front'], both: ['front', 'back'] },
      sides: ['front', 'back'],
      greyPapers: ['gloss', 'kraft'], // papers (`colors` ids) that do not work with gloss
      setPaper: 'matte', // the paper chosen when gloss is turned on from a greyed paper
      lamination: { option: 'lamination', set: 'matte', allowed: ['matte'] },
      fold: null,
      coverage: 'side',
    },
    // Folded cards: the Cover only; the Inside never takes gloss because it is the inside page (ruling 2 for the papers: ours).
    foldedcards: {
      choices: { none: [], cover: ['front'] },
      sides: ['front'],
      noSide: { back: 'fold' }, // the Inside never takes gloss (reason key gloss.sideWhy.fold)
      greyPapers: ['pearl', 'kraft'],
      setPaper: 'matte',
      lamination: null, // none to choose: the line gloss.included shows
      fold: { option: 'fold', bandMm: 6 },
      coverage: 'cover',
    },
  };

  // Small helpers: own-property test (so 'constructor' is not a product), rounding to 1 decimal, and a tolerance for
  // comparing millimetres.
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const r1 = (v) => Math.round(v * 10) / 10;
  const EPS = 1e-6;

  // Whether config() also sees TEST_PRODUCTS (off unless a test turns it on: see TEST_PRODUCTS).
  let testProducts = false;
  /** Lets config() see the test-only products (true) or not (false). Only for tests: see TEST_PRODUCTS for who calls it. */
  function useTestProducts(on) {
    testProducts = on === true;
  }
  /** Whether the product is one of the test-only ones (business and folded cards since 5 Dec 2026, #339). */
  function isTestProduct(productId) {
    return has(TEST_PRODUCTS, productId);
  }

  /**
   * The product's gloss data, or null for a product without any (adding a product later is data only). (#306 build file)
   * A test-only product's data only while useTestProducts(true) is on (#339: never offered to customers).
   */
  function config(productId) {
    if (has(PRODUCTS, productId)) return PRODUCTS[productId];
    return testProducts && has(TEST_PRODUCTS, productId) ? TEST_PRODUCTS[productId] : null;
  }

  /**
   * The side ids a gloss choice covers: sidesFor('bizcards', 'both') -> ['front','back']. [] for 'none', an unknown choice or a
   * product without gloss data. (#306: "both" is the TOTAL for both sides, priced as one chip.)
   */
  function sidesFor(productId, choiceId) {
    const c = config(productId);
    return c && c.choices && has(c.choices, choiceId) ? c.choices[choiceId].slice() : [];
  }

  /**
   * The width of the no-gloss edge band, in mm: the larger of SETTINGS.edgeMm and the product's own safe line. `product` is
   * the product as /api/products serves it; its safe line (inches) is on each side (side.safeIn), or product.safeIn if given;
   * `sideId` (optional) picks one side, else the largest. (#306 request: 3 mm; research: the safe line;
   * both are open, so we take the larger: bizcards 0.12 in = 3.05 mm, folded cards 0.15 in = 3.81 mm.)
   */
  function edgeMm(product, sideId) {
    if (!product) return SETTINGS.edgeMm;
    // The safe line is kept per SIDE in src/products.js (side.safeIn); a product-level safeIn is honoured too.
    const sides = (product.sides || []).filter((s) => !sideId || s.id === sideId);
    const safeIn = Math.max(product.safeIn || 0, ...sides.map((s) => s.safeIn || 0));
    return Math.max(SETTINGS.edgeMm, safeIn * 25.4);
  }

  function foldEdge(productId, options) {
    const c = config(productId);
    if (!c || !c.fold) return null;
    const v = options && options[c.fold.option];
    const id = v && typeof v === 'object' ? v.id : v;
    return id === 'left' ? 'left' : 'right'; // missing: the option's first choice
  }

  // Not exported: The side's trim size in mm: its print width and the print area's aspect.
  function trimOf(product, side) {
    const w = side.printWidthIn * 25.4;
    const a = side.printArea;
    return { w, h: a && a.w ? (w * a.h) / a.w : w };
  }

  /**
   * The no-gloss zones of a side, in mm, in the side's TRIM coordinates (0,0 = top-left of the trim):
   * [{ kind: 'edge', rects }, { kind: 'fold', rect, edge }]. The edge band is the trim's four edges, EXCEPT that on a folded
   * cover the fold band (6 mm from the fold edge) REPLACES the edge band on that one edge. [] for a side that takes no gloss
   * (the folded Inside). Trim size = printWidthIn and the print area's aspect. (#306 build file point 8, ruling 1.)
   */
  function zones(product, sideId, options) {
    const c = product && config(product.id);
    if (!c || !c.sides.includes(sideId)) return [];
    const side = (product.sides || []).find((s) => s.id === sideId);
    if (!side || !(side.printWidthIn > 0)) return [];
    const { w, h } = trimOf(product, side);
    const e = edgeMm(product, sideId);
    const fold = c.fold ? foldEdge(product.id, options) : null;
    const rects = [];
    rects.push({ x: 0, y: 0, w, h: e }); // top
    rects.push({ x: 0, y: h - e, w, h: e }); // bottom
    if (fold !== 'left') rects.push({ x: 0, y: 0, w: e, h }); // left
    if (fold !== 'right') rects.push({ x: w - e, y: 0, w: e, h }); // right
    const out = [{ kind: 'edge', rects }];
    if (fold) {
      const b = c.fold.bandMm == null ? SETTINGS.foldBandMm : c.fold.bandMm;
      out.push({ kind: 'fold', rect: fold === 'right' ? { x: w - b, y: 0, w: b, h } : { x: 0, y: 0, w: b, h }, edge: fold });
    }
    return out;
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
  function coverageLevel(pct) {
    if (!(pct > 0)) return 'none';
    if (pct <= SETTINGS.coverageWarnPct) return 'ok';
    if (pct <= SETTINGS.coverageStopPct) return 'warn';
    return 'stop';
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

  return { SETTINGS, PRODUCTS, TEST_PRODUCTS, useTestProducts, isTestProduct, config, sidesFor, edgeMm, foldEdge, zones, textPt, coverageLevel, checkElements, group };
}));
