/* «شوفه في مكانك» / "View in your room" (issue #323, Management's yes of 5 Dec 2026: "A. Yes for all…", V1 the button's two
 * names, V3 b the drawn room with the cream wall, V4 the editor's private link; "1 to 7 do all the recommended"):
 * the live preview window's new parts, for the six pilot products only (public/js/room-draw.js PILOT).
 *
 * What it adds to the window (#pv, public/js/preview.js), stage 1 (no camera view yet: E4–E7 come in stage 2):
 *  - E1: the tab «في أوضة» right after «ثلاثي الأبعاد»; under the view the colour note and the choices row (size chips and
 *    colour swatches, as /design builds them: a tap is the PAGE's choice, the page answers with new pictures); on «ثلاثي
 *    الأبعاد» the tick «خطوط المقاس» beside «دوران تلقائي» and the button (E2) in the footer.
 *  - E2: the button's two names: «شوفه في مكانك» (the camera view; stage 2) or «شوفه في أوضة» (this tab). The name is decided
 *    once per page view, before the button shows, and never changes under her finger (after 1 second with no answer: the room).
 *  - E3: the real size and the size lines in 3D are public/js/preview3d.js's (mount(…, { realSize })); this file gives the size.
 *  - E8: inside Instagram, Facebook or TikTok (or the Google app on iPhone) the sheet: open in Safari / Chrome, copy the link,
 *    or «شوفه في أوضة». (Reached only once the camera view exists: until then the button reads «شوفه في أوضة» everywhere.)
 *  - E9: the room tab (the drawing is room-draw.js's): room chips, the piece's own front picture (an outline first), the
 *    caption, ar.noAr on a phone that cannot open the camera view.
 *  - E10/E11: on a computer, the code card beside the room: the page's link at once (/design, /product), or the editor's
 *    private link made by «اعمل الكود» (the same link «مشاركة» makes; back to «اعمل الكود» when the design changes).
 * Everything is inside the window (`.pv-modal`) and shows only while the switch is on (the catalogue's `viewRoom`, M7: off for
 * customers until Management says): preview.js loads this file only then, and only for the six products. With it off, or for
 * any other product, the window is exactly as before.
 *
 * What the window and the pages give (POD_PREVIEW.open(data), on top of today's fields; E12, posted on #323):
 *   sizeId                      the chosen size (always)
 *   onChoice({ sizeId }|{ colorId }) -> Promise<data|null>   the page makes the choice its own (price, picture, address) and
 *                               answers with the window's new data (same shape as open's); null: nothing changed
 *   link({ sizeId, colorId }) -> string        /design and /product: the page's own address for the code and the sheet
 *   privateLink: { made(choice) -> string|null, make(choice) -> Promise<string>, capBox }   the editor (E11)
 *   order({ sizeId, colorId }) -> string       /product: «اطلبه بالمقاس ده»'s address (the window's one primary there)
 *   tabs: ['3d', 'room']        /product: only these tabs
 *   startTab: '3d' | 'room' | 'auto'          'auto' (arriving with the marker see=room, or a tap on a page's button): the
 *                               camera tab where the phone can show the camera view, else the room */
(function () {
  'use strict';
  const POD = window.POD;
  const { t, tr, esc, toast } = POD;
  const $ = (id) => document.getElementById(id);
  const ROOM = () => window.POD_ROOM;

  // Stage 1: the camera view (E4–E7) is not built yet, so every button reads «شوفه في أوضة» and opens the room. Stage 2 turns
  // this on. Tests may set window.__vrTest = { cameraBuilt, ability, phone, inApp } before the window opens (nothing else does).
  const CAMERA_BUILT = false;
  const TEST = () => window.__vrTest || {};
  const cameraBuilt = () => ('cameraBuilt' in TEST() ? Boolean(TEST().cameraBuilt) : CAMERA_BUILT);

  // ---------- Which phone gets what (part 1 of the build notes; library facts checked against model-viewer's documentation) ----------
  const UA = () => navigator.userAgent || '';
  const isIOS = () => /iPad|iPhone|iPod/.test(UA()) || (/Macintosh/.test(UA()) && navigator.maxTouchPoints > 1);
  const isAndroid = () => /Android/i.test(UA());
  /** A phone (or a tablet): the code card is for computers only. */
  const isPhone = () => ('phone' in TEST() ? Boolean(TEST().phone) : isIOS() || isAndroid());
  // Instagram, Facebook, TikTok's own browsers, and the Google app on iPhone. Checked FIRST: Instagram and Facebook on iPhone
  // break the camera view while the phone says it works (WebKit bug 240117).
  const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|FB4A|TikTok|musical_ly|Bytedance|trill_/i;
  const inApp = () => ('inApp' in TEST() ? Boolean(TEST().inApp) : IN_APP.test(UA()) || (isIOS() && /\bGSA\//.test(UA())));
  // Android: only Chrome itself opens the camera view in our page (WebXR). Never Google's own viewer (it loses her design).
  const androidChrome = () => /Chrome\/\d/.test(UA()) && !/SamsungBrowser|Firefox|OPR\/|EdgA|HuaweiBrowser|UCBrowser|YaBrowser|MiuiBrowser|HeyTapBrowser|; wv\)/.test(UA());
  let gl = null;
  const webgl = () => {
    if (gl === null) {
      try { const c = document.createElement('canvas'); gl = Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { gl = false; }
    }
    return gl;
  };
  let abilityP = null;
  /**
   * What this phone or computer can do, asked once per page view: 'inapp' | 'computer' | 'android' | 'ios' | 'none' (cannot) |
   * 'slow' (no answer within 1 second: the room, and no ar.noAr, since we do not know that it cannot).
   */
  function ability() {
    if ('ability' in TEST()) return Promise.resolve(TEST().ability);
    if (!abilityP) {
      abilityP = (async () => {
        if (inApp()) return 'inapp';
        if (!isPhone()) return 'computer';
        if (!webgl()) return 'none';
        if (isIOS()) {
          const a = document.createElement('a'); // Apple's camera screen (AR Quick Look) is offered when <a rel="ar"> is
          return a.relList && a.relList.supports && a.relList.supports('ar') ? 'ios' : 'none';
        }
        if (isAndroid() && androidChrome() && navigator.xr && navigator.xr.isSessionSupported) {
          const ok = await Promise.race([
            navigator.xr.isSessionSupported('immersive-ar').catch(() => false),
            new Promise((r) => setTimeout(() => r('slow'), 1000)),
          ]);
          return ok === 'slow' ? 'slow' : ok === true ? 'android' : 'none';
        }
        return 'none';
      })().catch(() => 'none');
    }
    return abilityP;
  }

  /** The 440 ml mug (not measured yet): the room draws the 325 ml one; no camera, no size lines. */
  const unmeasured = (productId, sizeId) => ROOM().isPilot(productId) && !ROOM().realSize(productId, sizeId);

  /**
   * The button for a product and size, from the phone's ability: { key, label, mode, line, noAr }.
   * mode: 'room' (opens «في أوضة») | 'sheet' (the in-app sheet) | 'android' | 'ios' (the camera view, stage 2).
   * line: ar.mug440cam under the buttons for the 440 ml mug. noAr: the room tab says the phone cannot open the camera view.
   */
  function buttonInfo(productId, sizeId, ab) {
    const mug440 = unmeasured(productId, sizeId);
    let mode = 'room';
    if (!mug440 && cameraBuilt()) {
      if (ab === 'inapp') mode = 'sheet';
      else if (ab === 'android' || ab === 'ios') mode = ab;
    }
    const key = mode === 'room' ? 'ar.btnRoom' : 'ar.btn';
    return { key, label: t(key), mode, line: mug440 ? t('ar.mug440cam') : '', noAr: mode === 'room' && !mug440 && ab === 'none' && isPhone() };
  }
  /** E12 (a): which name a page's button gets, for a product and size: null when the product is not one of the six. */
  async function button(product, sizeId) {
    if (!product || !ROOM().isPilot(product.id)) return null;
    return buttonInfo(product.id, sizeId, await ability());
  }

  // ---------- The window's parts ----------
  const CUBE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></svg>';
  const SPIN = '<span class="spinner spinner-sm" aria-hidden="true"></span>';
  let host = null; // what preview.js gives: { state(), show(), goTab(tab), update(data), three(), zoomable(el) }
  let data = null; // the window's data (open's), kept up to date by update()
  let ab = 'slow';
  let linesOn = true; // the tick «خطوط المقاس» (on by default: E1 point 2)
  let room = null; // the chosen room chip
  let observer = null;
  let lastDraw = null;
  let roomLink = { state: 'make', error: '' }; // the editor's code card: 'make' | 'making' | 'error'

  const S = () => host && host.state();
  const productOf = () => S().product;
  const choice = () => ({ sizeId: S().sizeId, colorId: S().color && S().color.id });
  const info = () => buttonInfo(productOf().id, S().sizeId, ab);
  const computerCard = () => !isPhone() && window.matchMedia('(min-width: 641px)').matches && Boolean(data.link || data.privateLink);

  /** True for a window this file adds its parts to: one of the six products, not a booklet. */
  const wants = (d) => Boolean(d && d.product && !d.flip && window.POD_ROOM && ROOM().isPilot(d.product.id) && d.sizeId);

  /** Removes every part added before (a window opened for another product shows exactly as before). */
  function teardown() {
    closeSheet();
    if (observer) { observer.disconnect(); observer = null; }
    document.querySelectorAll('.vr-part').forEach((n) => n.remove());
    document.querySelectorAll('#pv [data-vr-hid]').forEach((b) => { b.hidden = false; b.removeAttribute('data-vr-hid'); });
    const pv = $('pv');
    if (pv) pv.classList.remove('vr-on', 'vr-room', 'vr-3d', 'vr-one-tick');
    host = null;
    data = null;
  }

  /**
   * Adds the parts to the window for one opening. `h` is preview.js's handle, `d` the window's data.
   * Returns the tab to open first, or null to keep the window's own first tab.
   */
  async function setup(h, d) {
    teardown();
    host = h;
    data = d;
    ab = await ability();
    if (!host) return null; // closed meanwhile
    linesOn = true;
    room = ROOM().rooms(d.product.id)[0];
    roomLink = { state: 'make', error: '' };
    const pv = $('pv');
    pv.classList.add('vr-on');
    // E1 point 1: «في أوضة» right after «ثلاثي الأبعاد» (the editor can show seven tabs: they wrap at 360).
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'side-tab vr-part';
    tab.dataset.pvTab = 'room';
    tab.textContent = t('ar.roomTab');
    tab.addEventListener('click', () => { if (S() && S().tab !== 'room') host.goTab('room'); });
    pv.querySelector('[data-pv-tab="3d"]').after(tab);
    // /product: only «ثلاثي الأبعاد» and «في أوضة» (M4 point 2).
    if (Array.isArray(d.tabs)) {
      pv.querySelectorAll('[data-pv-tab]').forEach((b) => {
        if (!d.tabs.includes(b.dataset.pvTab) && !b.hidden) { b.hidden = true; b.dataset.vrHid = '1'; }
      });
    }
    // Under the view (E1 point 3): the strip (stage 2), the room's words, the colour note, the choices row.
    const under = document.createElement('div');
    under.className = 'vr-under vr-part';
    under.id = 'pv-vr';
    under.innerHTML = '<div id="vr-room-text" class="vr-room-text" hidden></div><p id="pv-colour-note" class="pv-colour-note" hidden></p><div id="pv-choices" class="pv-choices" hidden></div>';
    $('pv-body').after(under);
    under.addEventListener('click', onChoiceClick);
    // The footer (E1 point 2): the tick, the button and its line, /product's «اطلبه بالمقاس ده».
    const tick = document.createElement('label');
    tick.className = 'check vr-part';
    tick.id = 'pv-lines-wrap';
    tick.innerHTML = `<input type="checkbox" id="pv-lines" checked> <span>${esc(t('ar.lines'))}</span>`;
    tick.querySelector('input').addEventListener('change', (e) => {
      linesOn = e.target.checked;
      const three = host && host.three();
      if (three && three.setLines) three.setLines(linesOn);
    });
    $('pv-spin-wrap').after(tick);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${d.order ? '' : 'btn-primary '}ar-btn vr-part`; // (one primary per window: «اطلبه بالمقاس ده» on /product)
    btn.id = 'pv-ar';
    btn.addEventListener('click', () => tap(btn));
    $('pv-download').after(btn);
    const line = document.createElement('p');
    line.className = 'muted small vr-part';
    line.id = 'pv-arline';
    line.hidden = true;
    btn.after(line);
    if (d.order) {
      const a = document.createElement('a');
      a.className = 'btn btn-primary ar-order vr-part';
      a.id = 'pv-order';
      a.textContent = t('ar.orderThis');
      line.after(a);
    }
    // Room chips live in the side-tab row above the view (the look of the window's side tabs, E9 point 5).
    const sides = $('pv-sides');
    if (!sides.dataset.vrBound) {
      sides.dataset.vrBound = '1';
      sides.addEventListener('click', (e) => {
        const b = e.target.closest('[data-vr-room]');
        if (!b || !host || !S() || S().tab !== 'room') return;
        room = b.dataset.vrRoom;
        host.show();
      });
    }
    if (d.startTab === 'room' || d.startTab === '3d') return d.startTab;
    if (d.startTab === 'auto') return info().mode === 'android' || info().mode === 'ios' ? '3d' : 'room';
    return null;
  }

  /** The window's data changed (a size or colour from the choices row): kept here too. */
  function updated(d) {
    data = { ...data, ...d };
    if (roomLink.state === 'error') roomLink = { state: 'make', error: '' };
  }

  /** Called by preview.js's show() for every tab, before the view is drawn: which parts show on this tab. */
  function beforeShow(tab) {
    const pv = $('pv');
    const b = info();
    const on3d = tab === '3d';
    const real = ROOM().realSize(productOf().id, S().sizeId);
    pv.classList.toggle('vr-room', tab === 'room');
    pv.classList.toggle('vr-3d', on3d);
    // The tick: the 3D tab only, and not for the 440 ml mug (no size lines there: E2).
    $('pv-lines-wrap').hidden = !on3d || !real;
    // With «دوران تلقائي» alone (the 440 ml mug), the phone keeps it on its own row, then the button and «حفظ الصورة» (v4-mug440).
    pv.classList.toggle('vr-one-tick', on3d && !real);
    $('pv-lines').checked = linesOn;
    const btn = $('pv-ar');
    btn.hidden = !on3d;
    btn.dataset.mode = b.mode;
    btn.innerHTML = `${CUBE}<span>${esc(b.label)}</span>`;
    $('pv-arline').hidden = !on3d || !b.line;
    $('pv-arline').textContent = b.line;
    if ($('pv-order')) {
      $('pv-order').hidden = !(on3d || tab === 'room');
      $('pv-order').href = data.order(choice());
    }
    // The colour note and the choices row: on «ثلاثي الأبعاد» and «في أوضة» (the other tabs are as before). The note hides
    // while the view loads and on an error (shown() brings it back).
    $('pv-colour-note').hidden = true;
    renderChoices(on3d || tab === 'room');
    $('vr-room-text').hidden = tab !== 'room';
    if (tab === 'room') {
      const rooms = ROOM().rooms(productOf().id);
      if (!rooms.includes(room)) room = rooms[0];
      const sides = $('pv-sides');
      sides.hidden = rooms.length < 2;
      sides.innerHTML = rooms.length < 2 ? '' : rooms.map((r) => `<button type="button" class="side-tab ${r === room ? 'active' : ''}" data-vr-room="${esc(r)}" aria-pressed="${r === room}">${esc(t('ar.room.' + r))}</button>`).join('');
    } else if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  /** The view of a tab is shown (3D: once the model is in place): the colour note comes back. */
  function shown(tab) {
    if (!host || (tab !== '3d' && tab !== 'room')) return;
    const note = $('pv-colour-note');
    const proofShown = [...document.querySelectorAll('#pv [data-pv-tab="proof"]')].some((b) => !b.hidden);
    if (proofShown) {
      // «… «ألوان الطباعة».» with the tab's real name on this page in bold (pv.proof, or pv.proof.make for a made product).
      const [before, after] = t('ar.colourNote', { tab: '\u0000' }).split('\u0000');
      note.innerHTML = `${esc(before)}<b>${esc(t('pv.proof'))}</b>${esc(after || '')}`;
    } else {
      note.textContent = t('ar.colourNote.short'); // (/product has no proof tab: "Our readings" 1)
    }
    note.hidden = false;
  }

  /** The size for preview3d.js's mount (E3): { w, h, lines, labels } or null for the 440 ml mug (no lines, no tick). */
  function realSize() {
    const s = ROOM().realSize(productOf().id, S().sizeId);
    if (!s) return null;
    return { w: s.w, h: s.h, lines: linesOn, labels: { w: t('ar.cm', { n: POD.num(s.w) }), h: t('ar.cm', { n: POD.num(s.h) }) } };
  }

  /** The view failed (pilot products): the same words and «جرّب تاني» the pages use (E1 States). */
  function failedHtml(message) {
    return `<div class="ar-error" role="alert"><p>${esc(message)}</p><div class="ar-error-btns"><button type="button" class="btn btn-primary" data-vr-retry>${esc(t('net.retry'))}</button></div></div>`;
  }

  // ---------- The choices row (E1 point 5), built as /design builds its own (public/js/design.js) ----------
  function renderChoices(show) {
    const row = $('pv-choices');
    const p = productOf();
    const sizes = (p.sizes || []).length > 1 && data.onChoice;
    const colors = (p.colors || []).length > 1 && data.onChoice;
    row.hidden = !show || !(sizes || colors);
    if (row.hidden) { row.innerHTML = ''; return; }
    const color = S().color;
    const parts = [];
    if (sizes) {
      parts.push(`<div class="field"><label id="pv-size-label">${esc(t('design.size'))}</label><div class="chips" id="pv-sizes" role="group" aria-labelledby="pv-size-label">${p.sizes.map((s) => {
        if (POD.sizeOk(p, color.id, s)) {
          const on = s.id === S().sizeId;
          const note = POD.sizeNote(p, s);
          return `<button type="button" class="chip ${on ? 'active' : ''}" data-vr-size="${esc(s.id)}" aria-pressed="${on}">${esc(tr(s.label))}${note ? ` <span style="opacity:.7">${esc(note)}</span>` : ''}</button>`;
        }
        const why = s.soldOut ? t('soldOut') : t('soldOutCombo', { colour: tr(color.name), size: tr(s.label) });
        return `<button type="button" class="chip sold-out" aria-disabled="true" data-vr-sold="${esc(why)}" title="${esc(why)}" aria-label="${esc(why)}"><span class="sold-label">${esc(tr(s.label))}</span> <span class="sold-tag">${esc(t('soldOut'))}</span></button>`;
      }).join('')}</div></div>`);
    }
    if (colors) {
      const label = p.colorLabel ? tr(p.colorLabel) : t('design.color');
      parts.push(`<div class="field"><label id="pv-color-label">${esc(label)}: <span class="muted">${esc(tr(color.name))}</span></label><div class="swatches" id="pv-colors" role="group" aria-labelledby="pv-color-label">${p.colors.map((c) => (!POD.colorOk(p, c)
        ? `<button type="button" class="swatch sold-out" aria-disabled="true" data-vr-sold="${esc(t('soldOutColor', { name: tr(c.name) }))}" title="${esc(t('soldOutColor', { name: tr(c.name) }))}" aria-label="${esc(t('soldOutColor', { name: tr(c.name) }))}" style="background:${esc(c.hex)}"></button>`
        : `<button type="button" class="swatch ${c.id === color.id ? 'active' : ''}" data-vr-color="${esc(c.id)}" aria-pressed="${c.id === color.id}" title="${esc(tr(c.name))}" aria-label="${esc(tr(c.name))}" style="background:${esc(c.hex)}"></button>`)).join('')}</div></div>`);
    }
    row.innerHTML = parts.join('');
  }

  let choosing = Promise.resolve();
  /** A tap on a size chip or a colour swatch: the page's own choice (its price, picture and address), then the new pictures. */
  function onChoiceClick(e) {
    const retry = e.target.closest('[data-vr-retry]');
    if (retry) return host && host.show();
    const sold = e.target.closest('[data-vr-sold]');
    if (sold) return toast(sold.dataset.vrSold);
    const b = e.target.closest('[data-vr-size],[data-vr-color]');
    if (!b || !host || !data.onChoice) return;
    const ask = b.dataset.vrSize ? { sizeId: b.dataset.vrSize } : { colorId: b.dataset.vrColor };
    if ((ask.sizeId && ask.sizeId === S().sizeId) || (ask.colorId && ask.colorId === S().color.id)) return;
    // Shown as chosen at once; the view keeps the old picture until the new one is drawn (no blank flash).
    b.parentNode.querySelectorAll('.active').forEach((x) => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
    b.classList.add('active');
    b.setAttribute('aria-pressed', 'true');
    choosing = choosing.then(async () => {
      if (!host) return;
      try {
        const next = await data.onChoice(ask);
        if (next && host) host.update(next);
        else if (host) host.show();
      } catch (err) {
        toast(err.message, 'error');
        if (host) host.show();
      }
    });
  }

  // ---------- The button (E2) ----------
  /** The button in the window's footer: the room, the sheet, or (stage 2) the camera view. */
  function tap(btn) {
    const b = info();
    if (b.mode === 'sheet') return openSheet(btn);
    // Stage 2 starts the camera view here (E4–E7). Until it exists the button reads «شوفه في أوضة» and this is the room.
    host.goTab('room');
  }

  // ---------- The tab «في أوضة» (E9) ----------
  /** The piece's own front picture, flat and exactly the print area (the side's design layer cropped to the trim). */
  function pieceOf(entry, product) {
    try {
      const k = entry.designScale || 1;
      const r = entry.rects.trim;
      const fit = Math.min(1, 1600 / Math.max(r.w * k, r.h * k)); // (a big print is not copied whole: the drawing is small)
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(r.w * k * fit));
      cv.height = Math.max(1, Math.round(r.h * k * fit));
      const g = cv.getContext('2d');
      // A printed piece is its paper, canvas or fabric with the print on it; a made one (the panel) is the letters only,
      // laid by the drawing on the board in the chosen colour.
      if (!POD.isMade(product)) {
        g.fillStyle = product.surface || '#ffffff';
        g.fillRect(0, 0, cv.width, cv.height);
      }
      if (entry.design) g.drawImage(entry.design, r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, cv.width, cv.height);
      return cv;
    } catch (e) {
      return null; // the outline stays and the labels still tell the size: no error message (E9 States)
    }
  }

  /** Draws the room tab (preview.js's show() calls it with its token). */
  function renderRoom(token) {
    const st = S();
    const p = st.product;
    const body = $('pv-body');
    const card = computerCard();
    // Under the drawing (E9 point 11): ar.noAr (a phone that cannot), then the caption and ar.roomNote (the 440 ml mug: ar.mug440
    // alone). On a computer with the code card the words sit under the drawing in its own column, beside the card (v22a, v21).
    const b = info();
    const words = `${b.noAr ? `<p class="vr-noar">${esc(t('ar.noAr'))}</p>` : ''}<p class="vr-cap">${ROOM().captionHtml({ productId: p.id, productName: tr(p.name), sizeId: st.sizeId, room })}</p>`;
    body.innerHTML = card
      ? `<div class="vr-room-view has-qr" id="vr-room-view"><div class="vr-room-col" id="vr-room-col"><div class="vr-room-box" id="vr-room-box"></div><div class="vr-room-text" id="vr-room-words">${words}</div></div><aside class="card ar-qr" id="vr-qr"></aside></div>`
      : `<div class="vr-room-view" id="vr-room-view"><div class="vr-room-box" id="vr-room-box"></div></div>`;
    $('vr-room-text').innerHTML = card ? '' : words;
    $('vr-room-text').hidden = card;
    if (card) renderCard();
    const entry = st.sides.find((s) => s.side.id === st.sideId) || st.sides[0];
    if (!st.vrPiece) st.vrPiece = { canvas: null, done: false };
    const piece = st.vrPiece;
    const draw = () => {
      const box = $('vr-room-box');
      const view = $('vr-room-view');
      if (!box || !view || token !== S().token) return;
      const col = $('vr-room-col');
      let w;
      let h;
      if (col) { // (beside the code card: the column's width, its height less the words under the drawing)
        const words = $('vr-room-words');
        w = Math.floor(col.clientWidth);
        h = Math.floor(col.clientHeight - (words ? words.offsetHeight + 8 : 0));
      } else {
        w = Math.floor(view.clientWidth);
        h = Math.floor(view.clientHeight);
      }
      if (w < 40 || h < 40) return;
      box.style.width = w + 'px';
      box.style.height = h + 'px';
      lastDraw = { productId: p.id, productName: tr(p.name), sizeId: st.sizeId, room, colourHex: st.color.hex, piece: piece.canvas, width: w, height: h };
      ROOM().draw(box, lastDraw);
      box.zoomFocus = focusOf(box, w, h);
    };
    draw(); // the room at once, the piece's outline at its size
    const box = $('vr-room-box');
    if (box && host.zoomable) host.zoomable(box);
    if (observer) observer.disconnect();
    observer = new ResizeObserver(() => requestAnimationFrame(draw));
    observer.observe($('vr-room-view'));
    if (!piece.done) {
      // then the piece's own picture (no blank screen while it is made)
      setTimeout(() => {
        if (token !== S().token) return;
        piece.canvas = pieceOf(entry, p);
        piece.done = true;
        draw();
      }, 0);
    }
    shown('room');
  }
  /** Where «كبّر على التصميم» zooms: the piece in the drawing. */
  function focusOf(box, w, h) {
    const el = box.querySelector('[data-rd="piece"]');
    if (!el) return { x: 0.5, y: 0.5, w: 0.3 };
    const b = el.getBoundingClientRect();
    const o = box.getBoundingClientRect();
    return { x: (b.left - o.left + b.width / 2) / w, y: (b.top - o.top + b.height / 2) / h, w: Math.max(0.05, b.width / w) };
  }

  /** «حفظ الصورة» on the room tab: the room as a picture, labels drawn as canvas text (E9 point 13). */
  function download(save) {
    if (!lastDraw) return;
    ROOM().toCanvas({ ...lastDraw, scale: 2 }).then((cv) => cv.toBlob(save, 'image/png')).catch((e) => toast(e.message, 'error'));
  }

  // ---------- The code for computers (E10) and the editor's private link (E11) ----------
  let qrLib = null;
  const loadQr = () => (qrLib ||= window.qrcode ? Promise.resolve(window.qrcode) : new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = '/vendor/qrcode-generator-1.4.4.js'; // the site's stored code library
    s.onload = () => ok(window.qrcode);
    s.onerror = () => { qrLib = null; no(new Error(t('msg.network'))); };
    document.head.appendChild(s);
  }));
  /**
   * The code as SVG: error level M, ink #171a21 on white (never the accent), no logo, a quiet border of 4 modules, every module a
   * whole number of pixels, the code itself at least 192 px (224 aimed). Returns { html, size }.
   */
  function codeSvg(Q, text, aim = 224) {
    const q = Q(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const cell = Math.max(Math.floor(aim / n), Math.ceil(192 / n));
    const size = (n + 8) * cell;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return { size, html: `<svg width="${size}" height="${size}" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect width="100%" height="100%" fill="#fff"/><path fill="#171a21" d="${d}"/></svg>` };
  }
  const QR_TITLE = { floor: 'ar.qr.titleFloor', table: 'ar.qr.titleTable' };
  const cardTitle = () => t(QR_TITLE[ROOM().PILOT[productOf().id].stands] || 'ar.qr.title');
  /** The card's address for the editor before it is made: the same length, so the empty square is the code's size (no jump). */
  const placeholderLink = () => `${location.origin}/editor?share=xxxxxxxxxxxx&size=${encodeURIComponent(S().sizeId)}&color=${encodeURIComponent(S().color.id)}&see=room${POD.lang === 'en' ? '&lang=en' : ''}`;

  async function renderCard() {
    const el = $('vr-qr');
    if (!el) return;
    const title = `<h4 id="vr-qr-title">${esc(cardTitle())}</h4>`;
    const url = data.link ? data.link(choice()) : data.privateLink.made(choice());
    let Q;
    try { Q = await loadQr(); } catch (e) { Q = null; }
    if (!$('vr-qr') || $('vr-qr') !== el) return;
    // 224 px aimed; a short window (a 768 px laptop) gets a smaller code, never under 192 px, so the card is not cut.
    const view = $('vr-room-view');
    const aim = Math.max(192, Math.min(224, (view ? view.clientHeight : 600) - 250));
    if (url && Q) {
      const code = codeSvg(Q, url, aim);
      el.innerHTML = `${title}<div class="ar-qr-code" role="img" aria-labelledby="vr-qr-title" data-link="${esc(url)}" style="width:${code.size}px;height:${code.size}px">${code.html}</div><p>${esc(t('ar.qr.line'))}</p>`;
      return;
    }
    if (!data.privateLink) { el.innerHTML = title; return; }
    // The editor (E11): an empty dashed square the code's size, «اعمل الكود», its note; busy; or the pink notice.
    const size = Q ? codeSvg(Q, placeholderLink(), aim).size : 268;
    const busy = roomLink.state === 'making';
    el.innerHTML = `${title}<div class="ar-qr-empty" style="width:${size}px;height:${size}px" aria-hidden="true"></div>`
      + `<button type="button" class="btn btn-primary" id="vr-qr-make"${busy ? ' aria-busy="true" aria-disabled="true"' : ''}>${busy ? SPIN + esc(t('ar.qr.making')) : esc(t('ar.qr.make'))}</button>`
      + `<p>${esc(t('ar.qr.makeNote'))}</p>${roomLink.state === 'error' ? `<p class="notice" role="alert">${esc(roomLink.error)}</p>` : ''}`;
    if (data.privateLink.capBox) el.appendChild(data.privateLink.capBox); // the robot check shows here when Cloudflare wants a tick
    $('vr-qr-make').addEventListener('click', makeCode);
  }
  async function makeCode() {
    if (roomLink.state === 'making') return;
    roomLink = { state: 'making', error: '' };
    renderCard();
    try {
      await data.privateLink.make(choice());
      roomLink = { state: 'make', error: '' };
    } catch (e) {
      roomLink = { state: 'error', error: e.message };
    }
    if (host && S() && S().tab === 'room') renderCard();
  }

  // ---------- The in-app sheet (E8) ----------
  let sheet = null; // { el, opener, back }
  /** «دوس على ⋯ فوق واختار «Open in browser»…»: the marks and the English words one unbreakable unit, the words left to right. */
  const howHtml = (text) => esc(text).replace(/([«“])([A-Za-z][^»”]*)([»”])/g, '<span class="vr-nowrap">$1<bdi dir="ltr">$2</bdi>$3</span>');
  /**
   * Opens the sheet over the page or the window. On /design and /product: the page's link in a field with «نسخ الرابط»; in the
   * editor: «انسخ رابط تصميمك» (saves the private link, then copies it). Under it «شوفه في أوضة».
   */
  function openSheet(opener, d = data) {
    closeSheet();
    const ios = isIOS();
    const url = d.link ? d.link({ sizeId: d.sizeId, colorId: d.color && d.color.id }) : '';
    const el = document.createElement('div');
    el.className = 'share-dialog vr-sheet';
    el.id = 'vr-sheet';
    el.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="vr-sheet-title">
      <div class="head"><h3 id="vr-sheet-title" tabindex="-1">${esc(t(ios ? 'ar.inapp.title' : 'ar.inapp.titleAndroid'))}</h3><button type="button" class="fly-close" id="vr-sheet-close" aria-label="${esc(t('bar.close'))}">✕</button></div>
      <p class="muted small vr-sheet-how">${howHtml(t(ios ? 'ar.inapp.how' : 'ar.inapp.howAndroid'))}</p>
      <div class="share-link-row" id="vr-sheet-row"${d.link ? '' : ' hidden'}><input type="text" id="vr-sheet-url" readonly dir="ltr" value="${esc(url)}"><button type="button" class="btn btn-sm${d.link ? ' btn-primary' : ''}" id="vr-sheet-copy">${esc(t('share.copy'))}</button></div>
      ${d.link ? '' : `<button type="button" class="btn btn-primary btn-block" id="vr-sheet-design">${esc(t('ar.inapp.copyDesign'))}</button>`}
      <p class="notice" role="alert" id="vr-sheet-err" hidden></p>
      <button type="button" class="btn btn-block" id="vr-sheet-room">${CUBE}<span>${esc(t('ar.btnRoom'))}</span></button>
    </div>`;
    document.body.appendChild(el);
    const back = POD.backStep ? POD.backStep(() => { if (sheet) { sheet.back = null; closeSheet(); } }) : null;
    sheet = { el, opener, back };
    el.addEventListener('click', (e) => { if (e.target === el) closeSheet(); });
    $('vr-sheet-close').addEventListener('click', closeSheet);
    $('vr-sheet-copy').addEventListener('click', () => copyLink($('vr-sheet-url').value));
    $('vr-sheet-room').addEventListener('click', () => {
      closeSheet();
      if (host && S()) host.goTab('room');
      else if (window.POD_PREVIEW) window.POD_PREVIEW.open({ ...d, startTab: 'room' });
    });
    if ($('vr-sheet-design')) {
      if (d.privateLink && d.privateLink.capBox) $('vr-sheet-design').after(d.privateLink.capBox);
      $('vr-sheet-design').addEventListener('click', () => copyDesign(d));
    }
    try { $('vr-sheet-title').focus({ preventScroll: true }); } catch (e) { /* gone */ }
  }
  function closeSheet() {
    if (!sheet) return;
    const { el, opener, back } = sheet;
    sheet = null;
    el.remove();
    if (back) back();
    if (opener && document.contains(opener)) try { opener.focus({ preventScroll: true }); } catch (e) { /* gone */ }
  }
  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast(t('share.copied'));
    } catch (e) {
      // The app blocks copying: the link is shown in the field, selected, as the share box does.
      const input = $('vr-sheet-url');
      $('vr-sheet-row').hidden = false;
      input.value = url;
      input.select();
      try { if (document.execCommand('copy')) toast(t('share.copied')); } catch (e2) { /* she copies it herself */ }
    }
  }
  async function copyDesign(d) {
    const btn = $('vr-sheet-design');
    const err = $('vr-sheet-err');
    if (!btn || btn.getAttribute('aria-busy') === 'true') return;
    err.hidden = true;
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = SPIN + esc(t('share.creating'));
    try {
      const url = await d.privateLink.make({ sizeId: (S() || d).sizeId, colorId: ((S() || d).color || {}).id });
      if (!sheet) return;
      await copyLink(url);
    } catch (e) {
      if (!sheet) return;
      err.textContent = e.message;
      err.hidden = false;
    } finally {
      if ($('vr-sheet-design')) {
        btn.removeAttribute('aria-busy');
        btn.textContent = t('ar.inapp.copyDesign');
      }
    }
  }
  // Escape closes the sheet first (and only the sheet); a second Escape closes the window (preview.js).
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeSheet();
    }
  }, true);

  /** E12 (b): a page's button was tapped: the sheet, or the window on the right tab. */
  async function pageTap(d, opener) {
    const b = await button(d.product, d.sizeId);
    if (!b) return;
    if (b.mode === 'sheet') return openSheet(opener || document.activeElement, d);
    window.POD_PREVIEW.open({ ...d, startTab: 'auto' });
  }

  /** The window closes: the sheet and the room's watcher go. */
  function onClose() {
    closeSheet();
    if (observer) { observer.disconnect(); observer = null; }
    host = null;
  }

  window.POD_VR = { wants, setup, teardown, updated, beforeShow, shown, realSize, failedHtml, renderRoom, download, onClose, button, pageTap, ability };
})();
