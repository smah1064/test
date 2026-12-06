'use strict';

/**
 * #351 (Management, 5 Dec 2026): a PSD in the ready-designs zip becomes a design of separate pieces.
 *  - readPsdItem: reads the PSD (src/psd-layers.js), matches each text layer's font to a site font (src/font-match.js:
 *    the site's own and the team's added ones), and gives what the batch keeps: per side its picture (as the PSD looks),
 *    its picture layers' files and each layer's details, plus the fonts that were replaced and the effects dropped.
 *  - sideObjects: one side's pieces as the editor's objects (fabric 5 JSON), in the PSD's pixels: every picture layer an
 *    image the customer can move, swap or remove; every text layer editable words in its (chosen) site font.
 *  - pictureSide: the same for a plain picture used as one side of a front / back pair (one image filling the side).
 * Nothing here writes files: buffers in, buffers and plain data out (the routes in src/app.js keep them).
 */
const { readPsdLayers } = require('./psd-layers');
const { matchFont } = require('./font-match');
const fields = require('./fields'); // (#342: each text layer's field, recognised or asked)

const round = (v, n = 2) => Math.round(Number(v || 0) * 10 ** n) / 10 ** n;

/**
 * Reads a PSD for the batch: { sides: [{ key, name, w, h, composite, files: [Buffer…], layers: [...] }], fonts, effects,
 * warnings }. `fonts` is the site's font list (siteFonts + the team's approved ones).
 */
async function readPsdItem(buffer, { fonts = [], maxLayers = 300, maxPixels = 120e6 } = {}) {
  const doc = await readPsdLayers(buffer, { maxLayers, maxPixels });
  const replaced = new Map(); // "from|to" -> { from, to, weight, layers: [names] }
  const effects = [];
  const sides = doc.sides.map((s, si) => {
    const files = [];
    const layers = s.layers.map((l) => {
      if (l.kind === 'image') {
        files.push(l.png);
        return { kind: 'image', name: String(l.name || '').slice(0, 80), left: round(l.left), top: round(l.top), width: l.width, height: l.height, opacity: round(l.opacity ?? 1, 3), file: files.length - 1 };
      }
      const m = matchFont(l.font || {}, l.text || '', fonts);
      if (m.replaced) {
        const k = `${(l.font && l.font.name) || '?'}|${m.family}`;
        if (!replaced.has(k)) replaced.set(k, { from: (l.font && l.font.name) || '', to: m.family, weight: m.weight, layers: [] });
        replaced.get(k).layers.push(String(l.text || l.name || '').slice(0, 40));
      }
      const fx = l.effects || { dropped: [], approx: [] };
      if ((fx.dropped || []).length || (fx.approx || []).length) effects.push({ side: si, layer: String(l.text || l.name || '').slice(0, 40), dropped: fx.dropped || [], approx: fx.approx || [] });
      return {
        kind: 'text', name: String(l.name || '').slice(0, 80), text: String(l.text || '').slice(0, 2000),
        left: round(l.left), top: round(l.top), width: round(l.width), height: round(l.height), opacity: round(l.opacity ?? 1, 3),
        size: round(l.size), color: l.color || '#000000', align: l.align || 'left', lineHeight: l.lineHeight || null, letterSpacing: round(l.letterSpacing || 0, 4),
        rtl: Boolean(l.rtl), stroke: l.stroke || null, font: { name: (l.font && l.font.name) || '', weight: (l.font && l.font.weight) || 400, italic: Boolean(l.font && l.font.italic) },
        match: { family: m.family, weight: m.weight, replaced: Boolean(m.replaced) },
      };
    });
    return { key: s.key, name: s.name || null, w: s.width, h: s.height, composite: s.composite, files, layers };
  });
  // #342 (Management, 6 Dec 2026): each text layer's field, guessed from its layer name and its words; a text it can't
  // tell is listed in `asks` (side, layer index, its words), and the upload asks the team before the design is published.
  const all = [];
  sides.forEach((s, si) => s.layers.forEach((l, li) => { if (l.kind === 'text') all.push({ si, li, l }); }));
  const guessed = fields.uniqueKeys(all.map(({ l }) => fields.recognise(l.name, l.text)));
  const asks = [];
  all.forEach(({ si, li, l }, k) => {
    l.field = guessed[k];
    if (!l.field) asks.push({ side: si, layer: li, text: String(l.text || '').slice(0, 80) });
  });
  return { sides, fonts: [...replaced.values()], effects, warnings: doc.warnings || [], asks };
}

/**
 * One side's pieces as editor objects. `srcFor(fileIndex)` gives each picture layer's address; `fontFor(layerIndex)`
 * an admin's choice of site font ({ family, weight }) or null for the matched one.
 */
function sideObjects(side, { srcFor, fontFor = () => null, fieldFor = () => undefined } = {}) {
  return side.layers.map((l, i) => {
    if (l.kind === 'image') {
      return {
        type: 'image', version: '5.3.0', originX: 'left', originY: 'top', left: l.left, top: l.top, width: l.width, height: l.height,
        scaleX: 1, scaleY: 1, angle: 0, opacity: l.opacity, src: srcFor(l.file), crossOrigin: 'anonymous', name: l.name || 'Picture',
        // (#342: a photo window's piece, for the customer's own photo: an AI / PDF template's, src/pdf-template.js.)
        ...(l.field && l.field.kind === 'photo' ? { field: l.field } : {}),
      };
    }
    const f = fontFor(i) || l.match;
    const bold = Number(f.weight) >= 600;
    // (Placed by the middle of the PSD's text box, so centred, right-aligned and Arabic words stay where they were.)
    return {
      type: 'i-text', version: '5.3.0', styles: [], originX: 'center', originY: 'center', left: round(l.left + l.width / 2), top: round(l.top + l.height / 2),
      text: l.text, fontFamily: f.family, fontWeight: bold ? 'bold' : 'normal', fontStyle: 'normal', fontSize: Math.max(4, round(l.size)), fill: l.color,
      textAlign: ['left', 'center', 'right', 'justify'].includes(l.align) ? l.align : 'left', lineHeight: l.lineHeight || 1.16,
      charSpacing: l.rtl ? 0 : round((l.letterSpacing || 0) * 1000, 0), direction: l.rtl ? 'rtl' : 'ltr',
      stroke: l.stroke ? l.stroke.color : null, strokeWidth: l.stroke ? round(l.stroke.width) : 0, paintFirst: 'stroke', strokeUniform: true,
      opacity: l.opacity, scaleX: 1, scaleY: 1, angle: 0, name: 'Text',
      // (#342: the text's field for the fill-in form; none for a fixed text. `fieldFor(i)`: the team's answer or the guess.)
      ...((f2) => (f2 ? { field: f2 } : {}))(fieldFor(i)),
    };
  });
}

/** A plain picture as one side of a pair: one image filling the side ({ w, h } its pixels). */
function pictureSide({ w, h }, src) {
  return [{ type: 'image', version: '5.3.0', originX: 'left', originY: 'top', left: 0, top: 0, width: w, height: h, scaleX: 1, scaleY: 1, angle: 0, opacity: 1, src, crossOrigin: 'anonymous', name: 'Picture' }];
}

module.exports = { readPsdItem, sideObjects, pictureSide };
