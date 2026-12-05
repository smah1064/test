/*
 * Admin → Ready designs → Upload designs (zip): PSDs and two-sided designs in the review (#351, Management 5 Dec 2026;
 * the approved pictures: docs/designs/351-352/b2 and b3).
 *  - A PSD: its front and back (when it has two), "as the PSD" / "as in the editor" (drawn here from its layers with the
 *    site's fonts), its layers (every picture its own piece, every text editable), the fonts that were replaced (with a
 *    choice of site font each, and «ضيف ملف الخط»), the effects that couldn't be carried over.
 *  - Front / back pairs found by name: shown in the front's card (the back's own card is hidden), swap, unpair.
 *  - A file named …-front with no back: link it to another file by hand, or keep it one-sided.
 * admin-uploads.js calls: hidden(batch, E) (the items shown inside another card), html(item, batch, E), click / change
 * (true when handled: the review is drawn again), body(item, E) (what publishing sends), draw(root) after drawing.
 */
window.UpTwo = (() => {
  const { t, esc } = POD;
  let fonts = [];
  const SIDE_WORD = /(^|[\s._-])(front|face|f|back|b|rear|وش|الوش|ضهر|الضهر|ظهر|الظهر)$/i;
  const isBackWord = (p) => /(^|[\s._-])(back|b|rear|ضهر|الضهر|ظهر|الظهر)$/i.test(String(p || '').replace(/\.[a-z0-9]+$/i, ''));

  const two = (item) => item.psd && item.psd.sides.length > 1;
  /** The back item this item takes now (the pair by name unless the admin changed it), or null. */
  function backOf(item, batch, E) {
    const e = E(item);
    if (two(item)) return null;
    const id = e.backSet ? e.back : item.pair || null;
    return id ? batch.items.find((x) => x.id === id && !two(x)) || null : null;
  }
  /** Items shown inside another's card (the backs): their own cards are not drawn, nor published alone. */
  function hidden(batch, E) {
    const out = new Set();
    for (const it of batch.items) {
      if (E(it).skip) continue;
      const k = backOf(it, batch, E);
      if (k) out.add(k.id);
    }
    return out;
  }
  /** One side of the card: { web, layers?, w, h, from (the item), side (a PSD side's index or null) }. */
  function sidesOf(item, batch, E) {
    const e = E(item);
    let list;
    if (item.psd) {
      list = item.psd.sides.map((sd, i) => ({ ...sd, from: item, side: i }));
      if (!two(item)) list = list.slice(0, 1);
    } else list = [{ web: item.web, from: item, side: null, w: item.w, h: item.h }];
    const k = backOf(item, batch, E);
    if (k) list.push(k.psd ? { ...k.psd.sides[0], from: k, side: 0 } : { web: k.web, from: k, side: null, w: k.w, h: k.h });
    return e.swap && list.length === 2 ? [list[1], list[0]] : list;
  }
  const fontKey = (sd, i) => `${sd.from.id}:${sd.side}:${i}`;
  function fontOptions(chosen, l) {
    const arabic = l.rtl || /[؀-ۿ]/.test(l.text || '');
    const ok = fonts.filter((f) => (arabic ? f.arabic : f.latin || !f.arabic));
    return ok.map((f) => `<option value="${esc(f.family)}"${f.family === chosen ? ' selected' : ''}>${esc(f.family)}</option>`).join('');
  }
  function layersHtml(item, sides, E) {
    const e = E(item);
    const n = sides.reduce((s, sd) => s + (sd.layers ? sd.layers.length : 1), 0);
    const rows = sides.map((sd, si) => `<div class="up2-lsub">${esc(t(si === 0 ? 'up2.front' : 'up2.back'))}</div>${(sd.layers || [{ kind: 'image', name: t('up2.wholePicture'), width: sd.w, height: sd.h }]).map((l, i) => {
      if (l.kind === 'image') {
        return `<div class="up2-lrow"><span class="up2-ic" aria-hidden="true">▣</span><div class="up2-nm"><b>${esc(l.name || t('up2.picture'))}</b><small>${esc(t('up2.pictureSize', { w: POD.num(Math.round(l.width || 0)), h: POD.num(Math.round(l.height || 0)) }))}</small></div><div class="up2-rt"><span class="muted small">${esc(t('up2.ownPiece'))}</span></div></div>`;
      }
      const chosen = (e.fonts[fontKey(sd, i)] || {}).family || l.match.family;
      const fontCell = l.match.replaced
        ? `<span class="up2-repl"><s dir="ltr">${esc(l.font.name)}</s> ←</span><select data-up2-font="${esc(fontKey(sd, i))}" data-weight="${Number(l.match.weight) || 400}" aria-label="${esc(t('up2.fontFor', { text: l.text.slice(0, 30) }))}">${fontOptions(chosen, l)}</select>`
        : `<span class="na-tag green">${esc(t('up2.fontHere', { font: chosen }))}</span>`;
      return `<div class="up2-lrow"><span class="up2-ic is-text" aria-hidden="true">T</span><div class="up2-nm"><b dir="auto">${esc(l.text.slice(0, 80))}</b><small>${esc(t('up2.textSize', { n: POD.num(Math.round(l.size)) }))}</small></div><div class="up2-rt">${fontCell}</div></div>`;
    }).join('')}`).join('');
    return `<details class="up2-layers"${e.layersOpen ? ' open' : ''} data-up2-layers><summary><b>${esc(t('up2.layers', { n: POD.num(n) }))}</b> <span class="muted small">${esc(t('up2.topDown'))}</span></summary>${rows}</details>`;
  }
  function warningsHtml(items) {
    const fontsGone = items.flatMap((x) => (x.psd ? x.psd.fonts : []));
    const fx = items.flatMap((x) => (x.psd ? x.psd.effects : []));
    let out = '';
    if (fontsGone.length) {
      out += `<div class="na-note warn up2-note"><b>${esc(POD.plural('up2.fontsGone', fontsGone.length))}</b><ul>${fontsGone.map((f) => `<li><bdi dir="ltr">${esc(f.from)}</bdi> ← ${esc(f.to)}</li>`).join('')}</ul>
        <div class="up2-row"><button type="button" class="btn btn-sm" data-up2-addfont>＋ ${esc(t('up2.addFont'))}</button><span class="small">${esc(t('up2.addFontWhy'))}</span></div></div>`;
    }
    if (fx.length) {
      const words = (list) => list.map((k) => t(`up2.fx.${k}`) === `up2.fx.${k}` ? k : t(`up2.fx.${k}`)).join('، ');
      out += `<div class="na-note warn up2-note"><b>${esc(t('up2.fxTitle'))}</b> ${fx.map((f) => esc(t('up2.fxLine', { layer: f.layer, dropped: words(f.dropped), approx: words(f.approx) }))).join(' ')} ${esc(t('up2.fxStill'))}</div>`;
    }
    return out;
  }
  // ---------- #352: a laser / CNC design from vector files (board 4) ----------
  const ROLES = ['cut', 'engrave', 'score', 'skip'];
  const mm = (v) => POD.num(Math.round(v * 10) / 10);
  function vecHtml(item, E) {
    const e = E(item);
    const v = item.vector;
    const firstPid = e.products[0];
    const fit = firstPid && v.fitFor ? v.fitFor[firstPid] : null;
    const files = v.files.map((f) => `<li><span class="up2-ext">${esc(f.ext.toUpperCase())}</span><span>${esc(t(f.ext === v.primary ? 'up2.v.read' : f.ext === 'cdr' ? 'up2.v.keptCdr' : 'up2.v.kept'))}</span>${f.ext === v.primary ? `<span class="na-tag green">${esc(t('up2.v.main'))}</span>` : '<span></span>'}</li>`).join('');
    const roles = v.roles.map((r) => {
      const now = e.roles[r.key] || (r.role === 'unknown' ? '' : r.role);
      return `<div class="up2-role"><span class="up2-sw" style="background:${esc(r.colour)}"></span><span>${esc(t(r.kind === 'fill' ? 'up2.v.filled' : 'up2.v.lines', { n: POD.num(r.count) }))}${r.role === 'unknown' && !e.roles[r.key] ? ` <span class="na-tag amber">${esc(t('up2.v.unknown'))}</span>` : ''}</span>
        <select data-up2-role="${esc(r.key)}" aria-label="${esc(t('up2.v.roleFor', { colour: r.colour }))}">${r.role === 'unknown' && !e.roles[r.key] ? `<option value="">${esc(t('up2.v.pick'))}</option>` : ''}${ROLES.map((x) => `<option value="${x}"${x === now ? ' selected' : ''}>${esc(t(`up2.v.role.${x}`))}</option>`).join('')}</select></div>`;
    }).join('');
    const sizeBox = fit && fit.changed ? `<div class="na-note ${e.sizeOk ? 'ok' : 'warn'} up2-note"><b>${esc(t('up2.v.size'))}</b>
        <div>${esc(t('up2.v.sizeLine', { w: mm(v.size.w), h: mm(v.size.h), pw: mm(fit.w), ph: mm(fit.h) }))}</div>
        <div class="small">${esc(t('up2.v.sizeNew', { w: mm(v.size.w * fit.scale), h: mm(v.size.h * fit.scale) }))}</div>
        ${e.sizeOk ? `<div class="small"><b>${esc(t('up2.v.sizeAgreed'))}</b></div>` : `<div class="up2-row"><button type="button" class="btn btn-sm btn-dark" data-up2-size="ok">${esc(t('up2.v.sizeYes'))}</button><button type="button" class="btn btn-sm" data-up2-size="no">${esc(t('up2.v.sizeNo'))}</button></div>`}</div>` : '';
    const c = v.checks;
    const checks = [];
    if (c && c.islands) checks.push(['ok', t('up2.v.bridges', { n: POD.num(c.islands) })]);
    if (c && c.pieces > 1 && fit && fit.onePiece) checks.push(['warn', t('up2.v.apart', { n: POD.num(c.pieces) })]);
    if (c && c.thin) checks.push(['warn', t('up2.v.thin', { w: c.thinMin != null ? POD.num(Math.round(c.thinMin * 100) / 100) : '' })]);
    checks.push(['ok', t('up2.v.kerf')]);
    if (!v.unitsKnown) checks.push(['warn', t('up2.v.units')]);
    const can = [...v.texts.map((x) => `<div class="up2-lrow"><span class="up2-ic is-text" aria-hidden="true">T</span><div class="up2-nm"><b dir="auto">${esc(x.text)}</b><small>${esc(t('up2.v.textCan'))}</small></div><div class="up2-rt"></div></div>`),
      `<div class="up2-lrow"><span class="up2-ic" aria-hidden="true">✦</span><div class="up2-nm"><b>${esc(t('up2.v.shapes', { n: POD.num(v.shapes) }))}</b><small>${esc(t('up2.v.shapesCan'))}</small></div><div class="up2-rt"></div></div>`].join('');
    return `<div class="up2 up2-vec" data-up2>
        <div class="up2-row"><span class="na-tag blue">${esc(t('up2.v.tag'))}</span><span class="na-tag">${esc(POD.plural('up2.v.nFiles', v.files.length))}</span></div>
        <ul class="up2-files">${files}</ul>
        <div><h4 class="up2-h">${esc(t('up2.v.roles'))}</h4><div class="up2-roles">${roles}</div></div>
        ${sizeBox}
        <div><h4 class="up2-h">${esc(t('up2.v.checks'))}</h4><ul class="up2-checks">${checks.map(([k, x]) => `<li class="is-${k}"><span aria-hidden="true">${k === 'ok' ? '✓' : '⚠'}</span><span>${esc(x)}</span></li>`).join('')}</ul></div>
        <div><h4 class="up2-h">${esc(t('up2.v.canChange'))}</h4><div class="up2-layers">${can}</div></div>
      </div>`;
  }
  /** The two-sided / layered block of a card ('' for a plain one-sided picture with no side word). */
  function html(item, batch, E) {
    const e = E(item);
    if (item.vector) return vecHtml(item, E);
    const k = backOf(item, batch, E);
    const sides = sidesOf(item, batch, E);
    const lonely = !item.psd && !k && SIDE_WORD.test(String(item.path || '').replace(/\.[a-z0-9]+$/i, '')) && !e.oneSided && !isBackWord(item.path);
    if (!item.psd && !k && !lonely) {
      // (One-sided again after unpairing: a way back to pairing.)
      return e.backSet ? `<div class="up2"><div class="up2-row">${pairPicker(item, batch, E)}</div></div>` : '';
    }
    const tags = [];
    if (two(item)) tags.push(`<span class="na-tag green">${esc(t('up2.tagArtboards'))}</span>`);
    else if (k) tags.push(`<span class="na-tag green">${esc(t(e.backSet ? 'up2.tagByHand' : 'up2.tagByName'))}</span>`);
    if (item.psd) tags.push(`<span class="na-tag">${esc(POD.plural('up2.nLayers', item.psd.sides.reduce((s, sd) => s + sd.layers.length, 0)))}</span>`);
    if (lonely) tags.push(`<span class="na-tag amber">${esc(t('up2.noBack'))}</span>`);
    const acts = sides.length === 2 ? `<button type="button" class="btn btn-sm" data-up2-swap>⇄ ${esc(t('up2.swap'))}</button>${k ? ` <button type="button" class="btn btn-sm" data-up2-unpair>${esc(t('up2.unpair'))}</button>` : ''}` : '';
    const look = e.look === 'editor';
    const pics = sides.map((sd, i) => `<figure class="up2-side"><div class="up2-pic">${look && sd.layers ? `<canvas data-up2-draw="${esc(item.id)}" data-side="${i}" width="${Math.round(sd.w)}" height="${Math.round(sd.h)}"></canvas>` : `<img src="${esc(sd.web)}" alt="" loading="lazy" decoding="async">`}</div><figcaption>${esc(t(i === 0 ? 'up2.front' : 'up2.back'))}</figcaption></figure>`).join('');
    const hasLayers = sides.some((sd) => sd.layers);
    return `<div class="up2" data-up2>
        <div class="up2-row">${tags.join(' ')}${acts ? `<span class="up2-acts">${acts}</span>` : ''}</div>
        ${lonely ? `<div class="up2-row">${pairPicker(item, batch, E)} <button type="button" class="btn btn-sm" data-up2-one>${esc(t('up2.keepOne'))}</button></div>` : ''}
        <div class="up2-sides${sides.length === 1 ? ' is-one' : ''}">${pics}</div>
        ${hasLayers ? `<div class="up2-seg" role="group" aria-label="${esc(t('up2.lookLabel'))}"><button type="button" data-up2-look="psd" aria-pressed="${!look}">${esc(t('up2.asPsd'))}</button><button type="button" data-up2-look="editor" aria-pressed="${look}">${esc(t('up2.asEditor'))}</button></div>` : ''}
        ${warningsHtml([item, ...(k ? [k] : [])])}
        ${hasLayers ? layersHtml(item, sides, E) : ''}
        ${sides.length === 2 ? `<p class="muted small up2-only">${esc(t('up2.twoSidedOnly'))}</p>` : ''}
      </div>`;
  }
  function pairPicker(item, batch, E) {
    const hide = hidden(batch, E);
    const others = batch.items.filter((x) => x.id !== item.id && !two(x) && !E(x).skip && !hide.has(x.id) && !backOf(x, batch, E));
    if (!others.length) return '';
    return `<label class="up2-pick"><span>${esc(t('up2.linkTo'))}</span> <select data-up2-pair><option value="">${esc(t('up2.pickFile'))}</option>${others.map((x) => `<option value="${esc(x.id)}">${esc(x.path)}</option>`).join('')}</select></label>`;
  }
  function click(el, item, batch, E) {
    const e = E(item);
    if (el.matches('[data-up2-swap]')) { e.swap = !e.swap; return true; }
    if (el.matches('[data-up2-unpair]')) { e.backSet = true; e.back = null; e.swap = false; return true; }
    if (el.matches('[data-up2-one]')) { e.oneSided = true; return true; }
    if (el.matches('[data-up2-look]')) { e.look = el.dataset.up2Look; return true; }
    if (el.matches('[data-up2-size]')) { if (el.dataset.up2Size === 'ok') e.sizeOk = true; else e.skip = true; return true; }
    if (el.matches('[data-up2-addfont]')) {
      const f = document.getElementById('lib-fonts');
      if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); const b = f.querySelector('[data-font-add]'); if (b) b.click(); }
      return false;
    }
    return false;
  }
  function change(el, item, batch, E) {
    const e = E(item);
    if (el.matches('[data-up2-pair]') && el.value) { e.backSet = true; e.back = el.value; e.oneSided = false; return true; }
    if (el.matches('[data-up2-role]')) { if (el.value) e.roles[el.dataset.up2Role] = el.value; return true; }
    if (el.matches('[data-up2-font]')) { e.fonts[el.dataset.up2Font] = { family: el.value, weight: Number(el.dataset.weight) || 400 }; e.layersOpen = true; return true; }
    return false;
  }
  /** What publishing sends for this item, beside its names and products. */
  function body(item, E) {
    const e = E(item);
    if (item.vector) return { ...(Object.keys(e.roles).length ? { roles: e.roles } : {}), ...(e.sizeOk ? { sizeOk: true } : {}) };
    return { ...(e.backSet ? { back: e.back || null } : {}), ...(e.swap ? { swap: true } : {}), ...(Object.keys(e.fonts).length ? { fonts: e.fonts } : {}) };
  }
  /** "As in the editor": each side drawn from its layers, the words in their (chosen) site font. */
  async function draw(root, batch, E) {
    for (const c of root.querySelectorAll('canvas[data-up2-draw]')) {
      const item = batch.items.find((x) => x.id === c.dataset.up2Draw);
      if (!item) continue;
      const sd = sidesOf(item, batch, E)[Number(c.dataset.side)];
      if (!sd || !sd.layers) continue;
      const e = E(item);
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      for (const [i, l] of sd.layers.entries()) {
        ctx.globalAlpha = l.opacity ?? 1;
        if (l.kind === 'image') {
          const im = new Image();
          im.src = l.web;
          await im.decode().catch(() => {});
          ctx.drawImage(im, l.left, l.top, l.width, l.height);
          continue;
        }
        const f = e.fonts[fontKey(sd, i)] || l.match;
        const weight = Number(f.weight) >= 600 ? 'bold' : 'normal';
        await document.fonts.load(`${weight} ${Math.round(l.size)}px "${f.family}"`, l.text).catch(() => {});
        ctx.font = `${weight} ${l.size}px "${f.family}"`;
        ctx.fillStyle = l.color;
        ctx.direction = l.rtl ? 'rtl' : 'ltr';
        ctx.textBaseline = 'middle';
        const lines = String(l.text).split('\n');
        const lh = l.size * (l.lineHeight || 1.16);
        const align = l.align === 'center' ? 'center' : l.align === 'right' ? 'right' : l.align === 'justify' ? 'left' : 'left';
        ctx.textAlign = align;
        const x = align === 'center' ? l.left + l.width / 2 : align === 'right' ? l.left + l.width : l.left;
        const top = l.top + l.height / 2 - ((lines.length - 1) * lh) / 2;
        lines.forEach((line, k) => {
          if (l.stroke) { ctx.lineWidth = l.stroke.width * 2; ctx.strokeStyle = l.stroke.color; ctx.lineJoin = 'round'; ctx.strokeText(line, x, top + k * lh); }
          ctx.fillText(line, x, top + k * lh);
        });
      }
      ctx.globalAlpha = 1;
    }
  }
  return {
    hidden, html, click, change, body, draw,
    setFonts(list) { if (Array.isArray(list) && list.length) fonts = list; },
    hasFonts: () => fonts.length > 0,
    twoSided: (item, batch, E) => sidesOf(item, batch, E).length === 2,
  };
})();
