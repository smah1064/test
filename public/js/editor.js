/* Product design editor built on Fabric.js.
 *
 * The canvas works in the 500 x 600 mockup coordinate space and is zoomed to
 * fit the screen. Each product side keeps its own list of objects and its own
 * undo history. On "Add to cart" every designed side is exported twice:
 *   - a transparent, print-ready PNG of just the print area at ~150 DPI
 *   - a mockup preview PNG for the cart, order page and production queue
 */
(async function () {
  'use strict';

  const W = 500;
  const H = 600;
  const TARGET_DPI = 300;
  const MAX_PRINT_PIXELS = 16e6; // iPhone Safari's canvas limit is 16.7 million pixels
  const MAX_PRINT_SIDE = 8000;
  const MAX_UPLOAD_PX = 3000;
  const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
  const MAX_VECTOR_BYTES = 40 * 1024 * 1024;
  const HISTORY_LIMIT = 60;
  const SNAP_PX = 7;
  // (Finishes, #340 (the engine was built for #306's raised gloss): `finish` = the pass id ('spotuv', 'raisedfoil-gold'...) means this
  // text, shape or logo also gets that finish; `finishOnly` = true is a shape that only takes the finish and prints no ink; `finishKept`
  // and `blackHidden` are for the later stages (the black card) and listed now so drafts stay stable. All are flags ON THE SAME OBJECT, so
  // editing, moving, resizing, deleting and Undo carry the finish with it; never a copy. They are saved with the design only when set
  // (never false or empty): an old design stays byte for byte the same.)
  // (#352 / #355: a laser or CNC design kept as vectors: each piece's library design, its id in the stored drawing, its role
  // (cut, engrave, score), its centre in mm, and the design's words: the server rebuilds the workshop's file from them.)
  const EXTRA_PROPS = ['name', 'selectable', 'evented', 'curve', 'mask', 'maskBorder', 'maskBorderColor', 'lockRatio', 'bgShape', 'textFx', 'fxBase', 'boosted', 'importSource', 'mergeFit', 'pdfSrc', 'printSrc', 'printPx', 'wordsFill', 'artSrc', 'artDark', 'artLight', 'artRecoloured', 'artColour', 'artTrim', 'fieldSrc', 'fitFrom', 'fitAt', 'photoShare', 'tplPiece', 'logoFile', 'finish', 'finishOnly', 'finishKept', 'blackHidden', 'vecDesign', 'vecId', 'vecRole', 'vecBox', 'vecText'];
  const $ = (id) => document.getElementById(id);
  const { esc, money, toast, t, tr } = POD;
  const D = window.POD_DESIGN;
  /**
   * #352 / #355: a vector design's cut line is the piece's edge: it stays where the design has it (the server sends it
   * locked). It is never unlocked, moved or removed from the layers list; its engravings and words can be.
   */
  function fixedPiece(o) { return Boolean(o && o.vecId && o.vecRole === 'cut'); }
  const FIXED = { selectable: false, evented: false, hasControls: false, lockMovementX: true, lockMovementY: true, lockScalingX: true, lockScalingY: true, lockRotation: true };
  /** A side made from a vector design: its pieces aren't grouped (the server rebuilds the workshop's file from the
   *  side's own pieces and words; one inside a group would be left out of it). */
  function vecSide() { return canvas.getObjects().some((o) => o.vecId || o.vecText); }
  const isText = (o) => o && (o.type === 'i-text' || o.type === 'text' || o.type === 'textbox');
  // #355 / #352 (Management, 6 Dec 2026: "words only, and turn off curved text on laser designs"): on a side made from a vector
  // laser design the customer adds words only, in a straight line (the server refuses anything else: vectorWordsOnly). So
  // there: the picture, shape, art and sticker tools are hidden, a picture that still arrives is refused with the server's
  // sentence, and words are straightened (curve 0) wherever they land. Nothing changes on a design that isn't a vector one.
  /** What a vector side may hold: its own pieces and words. */
  const vecWordOk = (o) => Boolean(o && (isText(o) || o.vecId || o.vecText));
  /** The red toast for a picture, shape or curved words that can't go on a vector side; always false (nothing was added). */
  function vecRefuse() { toast(tEd('ed.vecWordsOnly'), 'error'); return false; }
  /** Words with a curve are straightened (the same as «اعدله»); true when one was changed. */
  function straightWord(o) {
    if (!isText(o) || !Number(o.curve)) return false;
    o.set({ curve: 0 });
    if (o.initDimensions) o.initDimensions();
    o.setCoords();
    o.dirty = true;
    return true;
  }
  /** Every curved word on the side shown, when it is a vector side (no history step of its own: the caller's step holds it). */
  function straightenVecWords() {
    if (!vecSide()) return false;
    let changed = false;
    canvas.getObjects().forEach((o) => { if (straightWord(o)) changed = true; });
    if (changed) canvas.requestRenderAll();
    return changed;
  }
  /** The tools that add pictures (photo box, shapes, the Library's art, stickers), the phone's «المزيد» rows for them and the
   *  AI picture tab are off while the side shown is a vector design; they come back on any other side. */
  function vecToolsSync() {
    const vec = vecSide();
    const up = document.querySelector('.tool[data-flyout="upload"]');
    if (up) up.hidden = tools().upload === false || vec;
    for (const k of ['upload', 'shapes', 'library', 'stickers']) {
      const b = document.querySelector(`.tools .tool[data-flyout="${k}"]`);
      if (b && k !== 'upload') b.hidden = vec;
      const fly = $('flyout-' + k);
      if (vec && fly && !fly.hidden) closeFlyouts();
    }
    for (const k of ['shapes', 'library']) {
      const row = $('flyout-more') && $('flyout-more').querySelector(`[data-more="${k}"]`);
      if (row) row.hidden = vec;
    }
    // (AI help: its words (slogans) land straight, so they stay; its picture (logo) tab goes.)
    const logoTab = document.querySelector('[data-ai-tab="logo"]');
    if (logoTab) {
      logoTab.hidden = vec;
      const slogan = document.querySelector('[data-ai-tab="slogan"]');
      if (vec && logoTab.classList.contains('active') && slogan) slogan.click();
    }
  }
  /** The words a text preset starts with, in both languages (the sample a customer is meant to replace). */
  let sampleTexts = null;
  let sampleDetails = null;
  const sampleNorm = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
  /** A phone number as its digits (the same sample written "0100 123 4567"), or '' for other text. */
  const sampleDigits = (x) => (/^[\d\s\-+().]{7,}$/.test(x) ? x.replace(/\D/g, '') : '');
  // The ready designs' own sample words (a company's name, its email…), as their texts are written.
  const SAMPLE_WORDS = ['اسم الشركة', 'company name', 'info@company.com', 'ahmed@company.com', '0100 123 4567'];
  const isSampleText = (text) => {
    if (!sampleTexts) {
      sampleTexts = new Set();
      const S = window.POD_STRINGS || {};
      // (And the sample details shown for a template's blanks: Sara Ahmed, 01001234567…)
      for (const x of D.FIELD_SAMPLE_TEXTS || []) sampleTexts.add(sampleNorm(x));
      for (const x of SAMPLE_WORDS) sampleTexts.add(sampleNorm(x));
      for (const p of D.TEXT_PRESETS || []) {
        if (p.sample) sampleTexts.add(sampleNorm(p.sample));
        if (p.text && Array.isArray(S[p.text])) S[p.text].forEach((w) => sampleTexts.add(sampleNorm(w)));
      }
      for (const x of [...sampleTexts]) if (sampleDigits(x)) sampleTexts.add(sampleDigits(x));
      // (Only the sample details count inside a line: a font's sample word, as "Elegant", may well be the customer's.)
      sampleDetails = new Set([...(D.FIELD_SAMPLE_TEXTS || []), ...SAMPLE_WORDS].map(sampleNorm));
      for (const x of [...sampleDetails]) if (sampleDigits(x)) sampleDetails.add(sampleDigits(x));
    }
    const isIn = (set, x) => set.has(x) || Boolean(sampleDigits(x) && set.has(sampleDigits(x)));
    if (isIn(sampleTexts, sampleNorm(text))) return true;
    // (A sample detail sharing a line with others, as "01001234567 | sara@example.com" or "Cairo · 0100 123 4567":
    // tester 1, 26 Nov.)
    const parts = String(text || '').split(/[|•·،,\n]|\s[-–—]\s/).map(sampleNorm).filter(Boolean);
    return parts.length > 1 && parts.some((x) => isIn(sampleDetails, x));
  };

  // ---------- Fabric defaults ----------
  fabric.Object.prototype.objectCaching = false;
  fabric.enableGLFiltering = false; // canvas filters work on images of any size
  Object.assign(fabric.Object.prototype, {
    transparentCorners: false,
    cornerColor: '#ffffff',
    cornerStrokeColor: '#ca3d1a',
    borderColor: '#ca3d1a',
    cornerSize: 12,
    touchCornerSize: 28,
    cornerStyle: 'circle',
    borderScaleFactor: 1.5,
    padding: 4,
    originX: 'center',
    originY: 'center',
  });
  // Bigger handles for fingers.
  const COARSE = window.matchMedia('(pointer: coarse)').matches;
  if (COARSE) Object.assign(fabric.Object.prototype, { cornerSize: 18, touchCornerSize: 48, padding: 8 });
  if (COARSE && fabric.Object.prototype.controls && fabric.Object.prototype.controls.mtr) fabric.Object.prototype.controls.mtr.offsetY = -46;
  const MOBILE = window.matchMedia('(max-width: 820px)');
  // The computer layout of the editor redesign (stage 7): wide enough for the tools, a docked panel, the product
  // and the right-hand column side by side.
  // (From 1200 px: below that the docked panel left too little room for the product; those windows keep the earlier
  // computer layout.)
  const DESK = window.matchMedia('(min-width: 1200px)');

  // ---------- Load catalog and (optionally) a saved design ----------
  // Fonts added by the team (#351, #355; Management 5 Dec 2026: "the font joins the editor's font list"): asked for
  // with the catalogue, and in the font lists before any design opens, so a ready design's words are measured in their
  // own font. A slow answer never holds the editor up: after 4 s it goes on, and the fonts join the lists when they come
  // (words already on the product in one of them are measured again: see the end of the boot).
  const teamFontsAsked = POD.api('/api/fonts/custom').then((r) => D.addTeamFonts((r && r.fonts) || [])).catch(() => []);
  let teamFontsLate = false;
  let catalog;
  try {
    const catalogAsked = POD.loadCatalog();
    catalogAsked.catch(() => {}); // (its failure is handled just below, once the fonts are in)
    await Promise.race([teamFontsAsked, new Promise((resolve) => setTimeout(() => { teamFontsLate = true; resolve(); }, 4000))]);
    catalog = await catalogAsked;
  } catch (e) {
    // (#256 fix 1: never a bare frame: what went wrong and a way to try again.)
    const box = document.createElement('div');
    box.className = 'ed-loadfail';
    box.setAttribute('role', 'alert');
    box.innerHTML = `<div class="card"><p>${POD.esc(e.message || t('msg.loadFailed'))}</p><button type="button" class="btn btn-primary" data-ed-retry>${POD.esc(t('net.retry'))}</button></div>`;
    box.querySelector('[data-ed-retry]').addEventListener('click', () => location.reload());
    document.body.appendChild(box);
    return;
  }
  // Books and photo prints have their own pages, not the editor.
  // A plain glass (sold without printing) has no editor: its own page (owner, 28 Nov).
  const plainAsked = catalog.products.find((x) => x.blank && x.id === new URLSearchParams(location.search).get('product'));
  if (plainAsked) {
    location.replace('/product?id=' + encodeURIComponent(plainAsked.id));
    return;
  }
  const products = catalog.products.filter((x) => !x.kind && !x.blank);
  {
    const asked = catalog.products.find((x) => x.id === new URLSearchParams(location.search).get('product'));
    if (asked && asked.kind === 'book') location.replace('/book?b=' + encodeURIComponent(asked.book));
    if (asked && asked.kind === 'photoset') location.replace('/photos');
  }
  const params = new URLSearchParams(location.search);
  // Colours and sizes the product manager marked sold out stay listed but can't be picked.
  const canPick = (x) => x && !x.soldOut;
  const ED_TEXT = {
    'ed.soldOut': ['Sold out', 'خلصان'],
    'ed.qtyColoursGone': ['This product doesn\'t come in some of the colours you had quantities for: they were taken out. Check the quantities below.', 'المنتج ده مش متاح في بعض الألوان اللي كنت كاتب لها كميات، فشلناها. راجع الكميات تحت.'],
    'ed.fieldThere': ['{field} is already on the design: it is selected. Add another one by typing it in a text.', '{field} موجود على التصميم بالفعل، واخترناهولك. لو عايزه تاني اكتبه جوه نص.'],
    'ed.listAgain': ['This design\'s name list isn\'t on this device. Upload your list again to fill in the names.', 'قايمة الأسامي بتاعة التصميم ده مش على الجهاز ده. ارفع القايمة تاني عشان الأسامي تتملا.'],
    'ed.sizeSwitched': ['That size is sold out in this colour, so we picked the next size.', 'المقاس ده خلصان في اللون ده، فاخترنالك المقاس اللي بعده.'],
    'ed.soldOutPick': ['This one is sold out right now. Please pick another.', 'ده خلصان دلوقتي. اختار غيره.'],
    'ed.designGone': ['This ready design isn\'t in the shop right now. Pick another one, or start your own.', 'التصميم الجاهز ده مش متاح دلوقتي. اختار تصميم تاني أو ابدأ تصميمك.'],
    'ed.productGone': ['This product isn\'t available right now, so we opened another one. You can pick a different product from the list.', 'المنتج ده مش متاح دلوقتي، ففتحنالك منتج تاني. تقدر تختار منتج غيره من القائمة.'],
    'ed.productPaused': ['{name} isn\'t available right now ({back}), so we opened another product. You can pick a different one from the list.', 'المنتج «{name}» مش متاح دلوقتي ({back})، ففتحنالك منتج تاني. تقدر تختار منتج غيره من القائمة.'],
    'ed.productRetired': ['{name} is no longer sold, so we opened a similar product: {other}.', 'المنتج «{name}» مبقاش بيتباع، ففتحنالك منتج شبهه: {other}.'],
    // #338: iPhone photos (.heic) in the photo box (owner: "yes mark it urgent for the editor chat", 5 Dec 2026). The same
    // words as the photo prints page (photos.heicConverting) and the server's heicBad.
    'ed.heicOpening': ['Opening the iPhone photo…', 'بنفتح صورة الآيفون…'],
    'ed.heicBad': ['This iPhone photo couldn\'t be opened. Try sharing it again as a JPEG.', 'صورة الآيفون دي مفتحتش. جرّب تبعتها تاني كـ JPEG.'],
    // #355: a laser or CNC design kept as vectors (#352): its pieces' names in the layers list (the roles' words of the
    // dashboard's «دور كل لون»), and the piece's cut line, which stays where it is.
    'ed.vecCut': ['Cut line', 'خط القص'],
    'ed.vecEngrave': ['Engraving', 'حفر'],
    'ed.vecScore': ['Score line', 'خط التحزيز'],
    // #355 / #352 (Management, 6 Dec 2026: "words only, and turn off curved text on laser designs"): the server's own sentence
    // (vectorWordsOnly), shown when a picture, shape or curved words would land on a vector design's side.
    'ed.vecWordsOnly': ['On this laser design you can add words only, in a straight line. Remove the pictures, shapes or curved words.', 'على تصميم الليزر ده تقدر تضيف كلام بس، في سطر مستقيم. شيل الصور أو الأشكال أو الكلام المقوّس.'],
    'ed.vecFixed': ['The piece\'s cut line: it stays where it is.', 'خط قص القطعة: ثابت مكانه.'],
    'ed.productRetiredOther': ['{name} is no longer sold, so we opened another product: {other}. You can pick a different one from the list.', 'المنتج «{name}» مبقاش بيتباع، ففتحنالك منتج تاني: {other}. تقدر تختار منتج غيره من القائمة.'],
  };
  const tEd = (k, vals) => (ED_TEXT[k] ? ED_TEXT[k][POD.lang === 'ar' ? 1 : 0].replace(/\{(\w+)\}/g, (m, v) => (vals && vals[v] != null ? vals[v] : m)) : t(k, vals));
  const firstPick = (list) => list.find(canPick) || list[0];
  /** A size's add-on price: "+50 ج.م." or "−100 ج.م." (a cheaper size). */
  const addOn = (v) => `${v < 0 ? '−' : '+'}${money(Math.abs(v))}`;
  // Stock per colour and size: a size can be sold out in one colour only.
  const comboOut = (p, colorId, sizeId) => Boolean(p && p.outCombos && p.outCombos.includes(`${colorId}|${sizeId}`));
  const sizeOk = (p, colorId, z) => canPick(z) && !comboOut(p, colorId, z.id);
  // A product the shop doesn't sell right now isn't in the list: say so, then show another one. Paused or
  // sold out: "not available right now (back soon)". Stopped selling: a similar one (the same kind of
  // product). Gives the product to open instead (null: the first one, as for an old link).
  const missing = async (id) => {
    if (!id || products.some((p) => p.id === id)) return null;
    const info = await POD.productState(id);
    const name = info.name ? tr(info.name) : '';
    const like = info.state === 'retired' ? POD.similarProducts({ products }, info, 1) : null;
    const instead = (like && like.list[0]) || null;
    const back = POD.backText(info);
    const msg = !name ? tEd('ed.productGone')
      : instead ? tEd(like.same ? 'ed.productRetired' : 'ed.productRetiredOther', { name, other: tr(instead.name) })
        : back ? tEd('ed.productPaused', { name, back }) : tEd('ed.productGone');
    setTimeout(() => toast(msg, 'error'), 400);
    return instead;
  };
  const insteadOf = await missing(params.get('product'));
  /** A saved or shared design's options ({ optionId: { id } }, the first choice left out) as the editor keeps them. */
  const optionsFrom = (kept) => Object.fromEntries((st.product.options || []).map((o) => {
    const id = kept && kept[o.id] && (kept[o.id].id || kept[o.id]);
    return [o.id, o.choices.some((c) => c.id === id) ? id : o.choices[0].id];
  }));
  /**
   * Booklets: the binding is chosen once, when the booklet is opened, from the shop's language then
   * (English reads left to right: bound on the left; Arabic on the right). It stays as chosen: switching
   * language later never changes what is ordered or how the cover is drawn.
   */
  function seedBinding(product = st.product) {
    const bind = (product.options || []).find((o) => o.id === 'binding');
    if (!bind || bind.choices.some((c) => c.id === (st.options || {}).binding)) return;
    const left = POD.lang === 'en' && bind.choices.find((c) => c.id === 'left');
    st.options = { ...(st.options || {}), binding: (left || bind.choices[0]).id };
  }
  /**
   * Folded cards and brochures (owner, 28 Nov): which way the piece opens is chosen the same way, once, from the
   * shop's language (Arabic opens from the right, English from the left), and stays as chosen.
   */
  function seedFold(product = st.product) {
    const fold = (product.options || []).find((o) => o.id === 'fold');
    if (!fold || fold.choices.some((c) => c.id === (st.options || {}).fold)) return;
    const left = POD.lang === 'en' && fold.choices.find((c) => c.id === 'left');
    st.options = { ...(st.options || {}), fold: (left || fold.choices[0]).id };
  }

  const st = {
    product: products.find((p) => p.id === params.get('product')) || insteadOf || products[0],
    options: {}, // product options such as business-card lamination: { optionId: choiceId }
    colorId: null,
    sizeId: null,
    side: null,
    designs: {}, // sideId -> serialized objects
    history: {}, // sideId -> { stack: [json], i }
    offsets: {}, // sideId -> { dx, dy }: where the customer moved the print area
    pattern: null, // fabric products: { repeat, tileCm } (how the tile repeats, and its size)
    method: 'print', // (older drafts) 'embroidery': the front was embroidered; now the embroidery is its own layer, st.designs.emb
    editingCartIndex: null,
    revise: null, // { orderId, itemId }: a new version of an ordered item the shop sent back for changes
    view: null, // { id, key }: this design's view-only link (it follows every save)
    shopEdit: null, // { orderId, itemId, baseDesignId, owner }: the shop's own edit of an ordered item (dashboard, Review)
    editingDesignId: null,
    preview: false,
    exporting: false,
    silent: false,
    dirty: false,
    zoom: 1, // relative to "fit to screen"
    glossLayer: false, // raised gloss (#306): the Gloss half of Print | Gloss is shown. View state only: never saved, never in a draft or a design
    glossPrintNote: false, // raised gloss (#306): the line under the pill is wanted (set when gloss is turned on, dropped when it is used)
    guides: null,
    mergeList: null, // name list: { columns, rows, total, truncated, fileName }
    mergeRow: 0, // the row shown in the preview
    mergePreview: false, // the canvas shows a row's real values (editing paused)
    qty: null, // pieces: { colorId: { sizeId: n } } (one artwork in several colours / sizes)
  };
  // Engraved, laser-cut and CNC pieces are made, not printed: the editor's words say so (QA #4, owner's wording).
  POD.setMade(madeNow()); // (#340 F7a: a folder on the black card is made, not printed)

  if (params.get('design')) {
    try {
      // The name list's key kept with the cart item, the order's key or edit link, or the team's sign-in: the names
      // are only sent to who may read them (owner's OK, 26 Nov).
      const own = [...POD.getCart(), ...(POD.getSaved ? POD.getSaved() : [])].find((it) => it && it.designId === params.get('design'));
      const rvOrder = /^([0-9a-f-]{36})\./i.exec(params.get('revise') || '');
      const listHeaders = {
        ...(own && typeof own.listKey === 'string' ? { 'x-list-key': own.listKey } : {}),
        ...(rvOrder ? POD.orderHeaders(POD.orderKey(rvOrder[1], params.get('k'))) : {}),
        ...(/^[A-Za-z0-9_-]{20,40}$/.test(params.get('rt') || '') ? { 'x-revise-token': params.get('rt') } : {}),
        ...(params.get('shopEdit') && adminToken() ? { Authorization: `Bearer ${adminToken()}` } : {}),
      };
      const saved = await POD.api('/api/designs/' + encodeURIComponent(params.get('design')), { headers: listHeaders });
      // (A cart item's view-only link: updating the item updates what the link shows.)
      if (own && own.view && /^[A-Za-z0-9_-]{12}$/.test(own.view.id || '') && /^[A-Za-z0-9_-]{32}$/.test(own.view.key || '')) st.view = { id: own.view.id, key: own.view.key };
      const instead = await missing(saved.productId);
      st.product = products.find((p) => p.id === saved.productId) || instead || st.product;
      POD.setMade(madeNow()); // (#340 F7a: a folder on the black card is made, not printed)
      st.colorId = saved.color.id;
      st.sizeId = saved.size.id;
      st.sizePicked = true; // a saved design or cart item: its size was chosen
      if (saved.method === 'embroidery') st.method = 'embroidery'; // see below: older designs embroidered the front itself
      st.options = optionsFrom(saved.options);
      if (saved.quantities) st.qty = Object.fromEntries([...new Set(saved.quantities.map((l) => l.color.id))].map((c) => [c, Object.fromEntries(saved.quantities.filter((l) => l.color.id === c).map((l) => [l.size.id, l.qty]))]));
      if (saved.mergeList) st.mergeList = { columns: saved.mergeList.columns, rows: saved.mergeList.rows, total: saved.mergeList.rows.length, truncated: false, fileName: '' };
      else if (saved.mergeLocked) setTimeout(() => toast(tEd('ed.listAgain'), 'error'), 600);
      // Designs from before embroidery was a layer: their stitched front is the embroidery layer now.
      const host = st.product.embroidery && st.product.embroidery.side;
      const editorSides = { ...saved.editor };
      if (saved.method === 'embroidery' && host && !editorSides.emb && editorSides[host] && saved.embSide !== 'emb') {
        editorSides.emb = editorSides[host];
        delete editorSides[host];
      }
      for (const [sideId, data] of Object.entries(editorSides)) {
        // (Finishes, #340: a saved design also keeps each finish layer as its own side, `fin-spotuv-front`, for the printer's mask. The editor does not
        // open it: the finished parts come back from the printed side's own objects, which carry `finish` / `finishOnly` (EXTRA_PROPS).)
        if (/^fin-/.test(sideId)) continue;
        st.designs[sideId] = await blobifyImages(data.objects || []);
        if (data.offset) st.offsets[sideId] = data.offset;
        if (data.pattern) st.pattern = data.pattern;
        carryPlaced(sideId, data.area);
      }
      // (#340: a letterhead or folder side is always printed or the black card, so there is no "finish layer without a print side" to open;
      // the old branch that rebuilt such a side from its gloss layer is gone.)
      const idx = Number(params.get('cart'));
      const cart = POD.getCart();
      // From the order page's "Edit the design and send it again": ?revise=<order id>.<item id>&k=<the order's key>.
      const rv = /^([0-9a-f-]{36})\.([0-9a-f-]{36})$/i.exec(params.get('revise') || '');
      // (Or the item's own edit link from the shop or the proof page: ?rt=…, no order key needed.)
      const rt = /^[A-Za-z0-9_-]{20,40}$/.test(params.get('rt') || '') ? params.get('rt') : '';
      if (rv) st.revise = { orderId: rv[1], itemId: rv[2], key: POD.orderKey(rv[1], params.get('k')), rt };
      // The shop's own edit, opened from the dashboard's Review tab: ?shopEdit=<order id>.<item id> (signed in there).
      const se = /^([0-9a-f-]{36})\.([0-9a-f-]{36})$/i.exec(params.get('shopEdit') || '');
      if (se && !rv) st.shopEdit = { orderId: se[1], itemId: se[2], baseDesignId: saved.id, owner: false };
      // (A product the shop doesn't sell now opens another one: that is a new design, not this cart item.)
      if (!rv && !se && st.product.id === saved.productId && params.get('cart') !== null && Number.isInteger(idx) && cart[idx] && cart[idx].designId === saved.id) {
        st.editingCartIndex = idx;
        st.editingDesignId = saved.id;
      }
    } catch (e) {
      toast(t('msg.openFailed', { msg: e.message }), 'error');
    }
  }
  // Drafts: designs started from the products page are kept in this browser
  // until they go into the cart (editing a cart item never touches them).
  // Opened from the ready-made designs shop: load that design (and colour) as a new draft.
  let libraryDesign = null;
  let libraryError = null;
  if (!params.get('design') && params.get('library')) {
    try {
      libraryDesign = await POD.api('/api/library/' + encodeURIComponent(params.get('library')));
      // Licensed artwork (src/licensed.js) is never changed in the editor: back to its own page (name and age only).
      if (libraryDesign && libraryDesign.licensed) {
        location.replace('/design?id=' + encodeURIComponent(libraryDesign.id));
        return;
      }
      // The customer's own name(s) typed on the ready-design page (/design: &name=…, one per sample name, in order).
      if (params.has('name') && D.withNames) libraryDesign = D.withNames(libraryDesign, params.getAll('name'));
      if (params.get('color')) st.colorId = params.get('color');
    } catch (e) {
      libraryError = e; // said after the drafts: the customer's own version may still be here
    }
  }
  let fromShare = false;
  if (!params.get('design') && /^[A-Za-z0-9_-]{12}$/.test(params.get('share') || '')) {
    try {
      const shared = await POD.api('/api/shares/' + encodeURIComponent(params.get('share')) + '/design');
      const instead = await missing(shared.productId);
      st.product = products.find((p) => p.id === shared.productId) || instead || st.product;
      POD.setMade(madeNow()); // (#340 F7a: a folder on the black card is made, not printed)
      if (st.product.id === shared.productId) st.options = optionsFrom(shared.options);
      st.colorId = shared.color;
      st.sizeId = shared.size; // (the size is still asked: the friend may not have chosen one)
      for (const [sideId, data] of Object.entries(shared.editor || {})) {
        if (st.product.sides.some((sd) => sd.id === sideId) || (sideId === 'emb' && st.product.embroidery)) {
          st.designs[sideId] = await blobifyImages(data.objects || []);
          if (data.offset) st.offsets[sideId] = data.offset;
          if (data.pattern) st.pattern = data.pattern;
          carryPlaced(sideId, data.area);
        }
      }
      fromShare = true;
    } catch (e) {
      toast(e.message, 'error');
    }
  }
  // Reading window.indexedDB throws when the browser blocks site data: drafts are then simply off.
  const idbOk = (() => { try { return Boolean(window.indexedDB); } catch (e) { return false; } })();
  const draftMode = !params.get('design') && !!(POD.drafts && idbOk);
  let restoredDraft = false;
  let bootDone = false; // autosave starts once the editor has loaded
  // The ready design opened here is on the product (it loads after the editor shows, and slowly on a weak signal):
  // «أضف إلى السلة» pressed before that waits for it instead of saying "add something first" (#132).
  let designReady = false;
  let markDesignReady = () => {};
  const designReadyNow = new Promise((resolve) => { markDesignReady = () => { designReady = true; resolve(); }; });
  // The ready-made design this draft started from (kept in the draft), so opening that design
  // again brings back the customer's own version instead of the original.
  st.libraryId = null;
  // Which saved design this is (#109, Management 30 Nov: a second mug design silently replaced the first): the
  // product's own slot (its id) as before, or the one asked for («?draft=<product>~<slot>», from «تصميماتي المحفوظة»).
  // A second design of the same product opened here gets a slot of its own once it is changed (newDraftSlot).
  const askedKey = params.get('draft');
  let draftKey = askedKey && new RegExp(`^${st.product.id.replace(/[^a-z0-9-]/g, '')}~[a-z0-9]{6,12}$`).test(askedKey) ? askedKey : st.product.id;
  function newDraftSlot() {
    const slot = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-3);
    draftKey = `${st.product.id}~${slot}`;
    // (A reload goes on with this design, not the one it would have replaced.)
    try { const u = new URL(location.href); u.searchParams.set('draft', draftKey); u.searchParams.delete('fresh'); history.replaceState(history.state, '', u); } catch (e) { /* not on a page */ }
  }
  let draft = draftMode ? await POD.drafts.get(draftKey) : null;
  // The customer's own saved design for this product, kept while something else opens here (a shared design,
  // another ready design): it is replaced only once that one is changed, never just by looking (QA 25 Nov).
  let heldDraft = null;
  // «ابدأ تصميم جديد» (#109, Management 1 Dec, option A): a fresh design next to the saved one, which is kept as it is.
  const fresh = params.get('fresh') === '1';
  if ((fromShare || fresh) && draft) {
    heldDraft = draft;
    draft = null;
  }
  // A quick copy written while leaving the page (the browser may close before the real save finishes):
  // used when it is newer than the saved draft and belongs to the same customer.
  if (draftMode && !fromShare && !fresh) {
    try {
      const raw = localStorage.getItem('pod-rescue:' + draftKey);
      const r = raw && JSON.parse(raw);
      let me = '';
      try { const v = localStorage.getItem('pod-acct'); me = v && v !== '1' ? v : ''; } catch (e) { /* private mode */ }
      if (r && r.designs && r.acct === me && (!draft || !(Date.parse(draft.savedAt) >= r.at))) draft = { ...r, savedAt: new Date(r.at).toISOString() };
      else if (r) localStorage.removeItem('pod-rescue:' + draftKey);
    } catch (e) { /* unreadable: ignored */ }
  }
  if (!(draft && draft.designs && Object.values(draft.designs).some((o) => o && o.length))) draft = null;
  // The name(s) typed on the ready-design page this time: another name than the draft's opens the design with it (the
  // draft is kept, as for another design); the same ones (a reload) bring the draft back. QA 25 Nov.
  const typedNames = params.has('name') ? params.getAll('name').join('\n') : null;
  if (draft && libraryDesign) {
    if (draft.library && draft.library === params.get('library') && (typedNames === null || (draft.libraryNames || null) === typedNames)) libraryDesign = null;
    else {
      // Another design (or one from scratch): the ready-made design opens as asked, the saved one is kept.
      heldDraft = draft;
      draft = null;
    }
  }
  if (libraryDesign) { st.libraryId = params.get('library'); st.libraryNames = typedNames; }
  // A ready design (or a shared one) opened with nothing of the customer's here: saved as theirs only once they change
  // it, add it to the cart or press «حفظ», never just by looking (#138: it was saved on opening, so «تصميمك المحفوظ»
  // and «كمّل تصميمي» showed up for a design they had only looked at).
  let untouched = Boolean((libraryDesign || fromShare) && !draft && !heldDraft);
  if (draft) {
    // (Its view-only link, so the next saves update it.)
    if (draft.view && /^[A-Za-z0-9_-]{12}$/.test(draft.view.id || '') && /^[A-Za-z0-9_-]{32}$/.test(draft.view.key || '')) st.view = { id: draft.view.id, key: draft.view.key };
    st.libraryId = typeof draft.library === 'string' ? draft.library : null;
    st.libraryNames = typeof draft.libraryNames === 'string' ? draft.libraryNames : null;
    st.colorId = draft.colorId;
    st.openedColor = typeof draft.openedColor === 'string' ? draft.openedColor : null;
    st.sizeId = draft.sizeId;
    // Drafts from before embroidery was a layer: their stitched front is the embroidery layer now.
    const host = st.product.embroidery && st.product.embroidery.side;
    const dDesigns = { ...draft.designs };
    const dOffsets = { ...(draft.offsets || {}) };
    if (draft.method === 'embroidery' && host && !dDesigns.emb && dDesigns[host]) {
      dDesigns.emb = dDesigns[host];
      delete dDesigns[host];
      if (dOffsets[host]) dOffsets.emb = dOffsets[host];
      delete dOffsets[host];
    }
    const known = (id) => st.product.sides.some((s) => s.id === id) || (id === 'emb' && Boolean(st.product.embroidery));
    for (const [sideId, objs] of Object.entries(dDesigns)) {
      if (known(sideId)) st.designs[sideId] = await blobifyImages(objs || []);
    }
    for (const [sideId, o] of Object.entries(dOffsets)) if (known(sideId)) st.offsets[sideId] = o;
    for (const sideId of Object.keys(dDesigns)) if (known(sideId)) carryPlaced(sideId, draft.areas && draft.areas[sideId]);
    if (draft.pattern) st.pattern = draft.pattern;
    if (draft.options && typeof draft.options === 'object') st.options = { ...draft.options };
    if (st.product.merge && draft.mergeList && draft.mergeList.columns && draft.mergeList.rows) st.mergeList = draft.mergeList; // (clothing no longer takes name lists)
    if (draft.qty && typeof draft.qty === 'object') st.qty = draft.qty;
    if (draft.sizePicked) st.sizePicked = true;
    restoredDraft = true;
  }
  // (The draft's colour and size, before the link's: its one piece follows them below.)
  const draftColor = st.colorId;
  const draftSize = st.sizeId;
  // A colour picked on the product page (?color=) wins over the draft's; a saved design keeps its own, and so does a
  // restored draft of a ready-made design whose colour the customer changed in the editor (the link carries the
  // design's first colour). One only opened has no colour of its own, and a colour chosen on the design's page just
  // now (&pick=1) wins too: the editor opened on white after Black was shown there. Tester 2, 26 Nov.
  const draftOwnColour = restoredDraft && st.libraryId && params.get('pick') !== '1' && !(st.openedColor && st.colorId === st.openedColor);
  if (!params.get('design') && !draftOwnColour && canPick(st.product.colors.find((c) => c.id === params.get('color')))) st.colorId = params.get('color');
  st.colorId = canPick(st.product.colors.find((c) => c.id === st.colorId)) ? st.colorId : firstPick(st.product.colors).id;
  if (libraryDesign) st.openedColor = st.colorId; // (the colour a ready design was opened in: see above)
  POD.setMade(madeNow()); // (#340 F7a: the paper is known now: a design opened on the black card says «التصميم», not «الطباعة»)
  // The colour the customer chose (the one it opened on, then each one picked): what a product switch keeps (colourOn).
  const noteColour = () => {
    if (st.product.laser) return; // (a laser product's "colours" are its materials)
    const c = st.product.colors.find((x) => x.id === st.colorId);
    if (c) st.wantColour = { id: c.id, hex: c.hex, name: c.name };
  };
  noteColour();
  seedBinding(); // a new booklet: bound on the side its language reads from
  seedFold(); // a new folded card or brochure: opens the way its language reads
  // A ready design no longer in the shop: said only when the customer's own version of it isn't here.
  if (libraryError && !restoredDraft) toast(libraryError.status === 404 ? tEd('ed.designGone') : libraryError.message, 'error');
  if (!params.get('design') && canPick(st.product.sizes.find((z) => z.id === params.get('size')))) {
    st.sizeId = params.get('size');
    st.sizePicked = true;
  }
  st.sizeId = sizeOk(st.product, st.colorId, st.product.sizes.find((s) => s.id === st.sizeId)) ? st.sizeId : (st.product.sizes.find((z) => sizeOk(st.product, st.colorId, z)) || firstPick(st.product.sizes)).id;
  // A restored draft's single piece follows the colour and size now on screen (the cart got the draft's L while
  // XL showed. QA 26 Nov); a bigger order stays as typed, as with the chips.
  if (restoredDraft && st.qty && (draftColor !== st.colorId || draftSize !== st.sizeId)) {
    const one = Object.entries(st.qty).flatMap(([c, row]) => Object.entries(row || {}).filter(([, n]) => Number(n) > 0).map(([z, n]) => ({ c, z, n: Number(n) })));
    if (one.length === 1 && one[0].c === draftColor && one[0].z === draftSize) st.qty = { [st.colorId]: { [st.sizeId]: one[0].n } };
  }
  // The link's colour and size are used once: a reload keeps what the customer picked after it.
  if (!params.get('design') && (params.has('color') || params.has('size'))) {
    const url = new URL(location.href);
    url.searchParams.delete('color');
    url.searchParams.delete('pick');
    url.searchParams.delete('size');
    history.replaceState(history.state, '', url);
  }
  st.side = st.product.sides.find((s) => (st.designs[s.id] || []).length)?.id || st.product.sides[0].id;
  /** Fabric products: a valid { repeat, tileCm } for this product (or null for other products). */
  const REPEATS = ['straight', 'halfdrop', 'halfbrick', 'mirror'];
  function normPattern(product, p) {
    if (!product.pattern) return null;
    const tileCm = Number(p && p.tileCm);
    return { repeat: REPEATS.includes(p && p.repeat) ? p.repeat : 'straight', tileCm: product.pattern.tiles.includes(tileCm) ? tileCm : product.pattern.tile };
  }
  st.pattern = normPattern(st.product, st.pattern);
  // ---------- Embroidery: a layer of its own on the side it is stitched on ----------
  // The front can carry a print and embroidery together: the embroidery is
  // edited as the side 'emb' (its own smaller area, thread checks and stitch
  // file); the print is the front itself. Each shows on the shirt while the
  // other is being edited (the "ghost", drawn under the artwork).
  const EMB = 'emb';
  st.method = 'print';
  /** The product's embroidery (null when it can't be embroidered). */
  const emb = () => st.product.embroidery || null;
  /** The product sides (tabs); the embroidery layer is reached from its side with Print / Embroidery. */
  const activeSides = () => {
    // Booklets: the pages this size prints (front cover, inside pages, back cover).
    if (!st.product.paged) return st.product.sides;
    const all = st.product.sides;
    const size = st.product.sizes.find((z) => z.id === st.sizeId) || st.product.sizes[0];
    const n = Math.min(all.length, size.pages || all.length);
    return [all[0], ...all.slice(1, n - 1), all[all.length - 1]];
  };
  /** Every layer that can carry artwork: the sides (pages), and the embroidery layer. */
  const allSides = () => (emb() ? [...activeSides(), baseSide(EMB)] : activeSides());
  /** What a draft keeps: every layer, and on booklets the pages a smaller page count hides too (they come back). */
  const keptSides = () => (st.product.paged ? [...st.product.sides, ...(emb() ? [baseSide(EMB)] : [])] : allSides());
  /** Booklets: pages a page count would leave out that have something on them. */
  const designedBeyond = (sizeId) => {
    if (!st.product.paged) return [];
    const z = st.product.sizes.find((x) => x.id === sizeId);
    const n = z && z.pages ? z.pages : st.product.sides.length;
    const keep = new Set([...st.product.sides.slice(0, Math.max(1, n - 1)), st.product.sides[st.product.sides.length - 1]].map((sd) => sd.id));
    return st.product.sides.filter((sd) => !keep.has(sd.id) && (sd.id === st.side ? canvas.getObjects().some((o) => !o.excludeFromExport) : (st.designs[sd.id] || []).length));
  };
  /** Is this the embroidery layer? */
  const embHere = (id = st.side) => Boolean(emb() && id === EMB);
  /** The product side a layer is on (the embroidery: its side). */
  const hostOf = (id = st.side) => (id === EMB && emb() ? emb().side : id);
  /** Does the design have embroidery? */
  /** Something that shows: an emptied (or spaces-only) text prints nothing, so it costs nothing and sends no side (QA 26 Nov). */
  // (A gloss-only shape (#306) prints nothing, so a side with only those has no print: no side sent, no side charge, "nothing to check".
  // #340 F7a, the black card: every part is a finish there and the side is still designed (it is sent as `{ ink: false }`), so only the hidden photos
  // (`blackHidden`) are left out; a design whose parts are ALL finish-only counts as designed on black, and nowhere else.)
  const shows = (o) => Boolean(o) && (finBlackCard() ? !o.blackHidden : !o.finishOnly) && !(/text/i.test(o.type || '') && !String(o.text == null ? '' : o.text).replace(/[\s\u200b-\u200f\u2060\ufeff]/g, ''));
  const shownOn = (id) => (id === st.side ? canvas.getObjects() : st.designs[id] || []).filter(shows).length;
  const usesEmb = () => Boolean(emb()) && shownOn(EMB) > 0;
  if (params.get('method') === 'embroidery' && emb()) st.side = EMB;
  else if (!st.product.sides.some((s) => (st.designs[s.id] || []).length) && (st.designs[EMB] || []).length && emb()) st.side = EMB;

  // On garments and bags the print area can be moved (st.offsets, in mockup units);
  // sideDef() gives the side with its print area where the customer put it.
  // Garment sizes: the print is the same size in cm on every size, so on a
  // bigger garment the print box is smaller (scaled from just below the collar).
  const embLayers = new Map();
  const baseSide = (id = st.side) => {
    if (id === EMB) {
      if (!emb()) return undefined;
      const host = st.product.sides.find((s) => s.id === emb().side);
      const key = st.product.id;
      if (!embLayers.has(key)) embLayers.set(key, { ...host, id: EMB, host: host.id, name: { en: `${host.name.en} embroidery`, ar: `تطريز ${host.name.ar}` } });
      return embLayers.get(key);
    }
    return st.product.sides.find((s) => s.id === id);
  };
  function areaFor(product, sideId, sizeId, offset) {
    const a = product.sides.find((s) => s.id === sideId).printArea;
    const size = product.sizes.find((z) => z.id === sizeId);
    const f = product.photoChestCm && size && size.chestCm ? product.photoChestCm / size.chestCm : 1;
    const w = f === 1 ? a.w : Math.round(a.w * f * 10) / 10;
    const h = f === 1 ? a.h : Math.round(a.h * f * 10) / 10;
    const x = f === 1 ? a.x : Math.round((a.x + a.w / 2 - w / 2) * 10) / 10;
    return { ...a, x: x + ((offset && offset.dx) || 0), y: a.y + ((offset && offset.dy) || 0), w, h, ...(a.rx && f !== 1 ? { rx: a.rx * f } : {}) };
  }
  /**
   * A side saved against another print area (POD.placedArea: hoodie fronts before 25 Nov 2026, whose area started
   * at the collar) is carried into today's, at its standard spot: the customer sees it there before saving again.
   */
  function carryPlaced(sideId, area) {
    const side = st.product.sides.find((s) => s.id === sideId);
    if (!side || !(st.designs[sideId] || []).length) return; // (the embroidery layer's spot never moved)
    const o = st.offsets[sideId] || null;
    const from = POD.placedArea(st.product, side, st.sizeId, { area, offset: o });
    const now = areaFor(st.product, sideId, st.sizeId, o);
    if (['x', 'y', 'w', 'h'].every((k) => Math.abs(from[k] - now[k]) < 0.05)) return;
    st.designs[sideId] = remap(st.designs[sideId], from, areaFor(st.product, sideId, st.sizeId, null));
    delete st.offsets[sideId];
  }
  /** The standard print area a side's objects were placed in, kept with every save (see carryPlaced). */
  const xywh = (a) => ({ x: a.x, y: a.y, w: a.w, h: a.h });
  const placedAreas = () => Object.fromEntries(st.product.sides.map((s) => [s.id, xywh(areaFor(st.product, s.id, st.sizeId, null))]));
  const sizedSides = new Map();
  const sideDef = (id = st.side) => {
    const s = baseSide(id);
    if (!s) return s;
    // Embroidery: its own smaller area (left chest, cap front...), movable like a print.
    const e = emb();
    if (e && s.id === EMB) {
      const eo = st.offsets[s.id];
      const key = `emb:${st.product.id}:${s.id}:${eo ? eo.dx : 0}:${eo ? eo.dy : 0}`;
      const printArea = { ...e.area, x: e.area.x + ((eo && eo.dx) || 0), y: e.area.y + ((eo && eo.dy) || 0) };
      if (!sizedSides.has(key)) sizedSides.set(key, { ...s, printArea, printWidthIn: e.widthIn, printHeightIn: e.heightIn, bleedIn: 0, safeIn: 0.06 });
      return sizedSides.get(key);
    }
    const o = st.offsets[s.id];
    const key = `${st.product.id}:${s.id}:${st.sizeId}:${o ? o.dx : 0}:${o ? o.dy : 0}:${st.pattern ? st.pattern.tileCm : ''}`;
    if (!sizedSides.has(key)) {
      const a = areaFor(st.product, s.id, st.sizeId, o);
      const same = a.x === s.printArea.x && a.y === s.printArea.y && a.w === s.printArea.w && a.h === s.printArea.h;
      // Sizes that print bigger or smaller (posters, cards, signs): same drawing area, different inches.
      const size = st.product.sizes.find((z) => z.id === st.sizeId);
      // Fabric patterns: the tile prints at the chosen size (cm).
      const k = ((size && size.printScale) || 1) * (st.pattern ? st.pattern.tileCm / 2.54 / s.printWidthIn : 1);
      const physical = k === 1 ? {} : { printWidthIn: s.printWidthIn * k, printHeightIn: (s.printHeightIn || 0) * k };
      sizedSides.set(key, same && k === 1 ? s : { ...s, ...physical, printArea: same ? s.printArea : a });
    }
    return sizedSides.get(key);
  };
  const area = (id) => sideDef(id).printArea;
  const color = () => st.product.colors.find((c) => c.id === st.colorId);
  // ---------- Laser: the design in the material's one tone ----------
  // A laser can't print colours: what it engraves (or cuts) shows as the
  // material's own engraved tone (`ink` of the chosen material). Every element
  // is drawn in that tone, photos as the laser would burn them; cut pieces get
  // a thick outline round the letters (`bridgeMm`) so they join into one piece.
  const laser = () => st.product.laser || null;
  // A product's own editor tools (`tools` in src/products.js; the Ramadan lanterns, owner 29 Nov): `upload: false` no
  // pictures, `upload: 'logo'` logo files only (SVG, PDF, AI, EPS; no photos), `ai: false` no AI help,
  // `stickers: 'engrave'` only the one-tone stickers, `basics: false` no general starting designs (the product's own
  // ready designs stay).
  const tools = () => st.product.tools || {};
  const noUpload = () => tools().upload === false;
  const logosOnly = () => tools().upload === 'logo';
  const engraveOnly = () => tools().stickers === 'engrave';
  const inkOf = () => (color() && color().ink) || '#000000';
  const lightEngrave = () => POD.luminance(inkOf()) > POD.luminance((color() && color().hex) || '#ffffff');
  function engraveFilters(o) {
    const keep = (o.filters || []).filter((f) => f && !['Engrave', 'Grayscale', 'Sepia'].includes(f.type));
    return [...keep, new fabric.Image.filters.Engrave({ ink: inkOf(), light: lightEngrave() })];
  }
  function laserTone(o, { images = true } = {}) {
    const L = laser();
    if (!L || !o || o.name === '__cropper') return;
    const bridge = L.kind === 'cut' ? ((L.bridgeMm || 0) / 25.4) * rects().u : 0;
    window.POD_FX.laserTone(o, { ink: inkOf(), light: lightEngrave(), bridge, images });
  }
  /** After the material changes: everything takes the new tone. */
  function retoneAll() {
    if (!laser()) return;
    canvas.getObjects().forEach(laserTone);
    canvas.requestRenderAll();
    commit();
  }
  /** Cut products: how many separate pieces the cut would make (counted on a small render). */
  let cutTimer = null;
  function measureCut() {
    const L = laser();
    if (!L || L.kind !== 'cut') return;
    // (#355: a vector design has its own cut lines; what it engraves inside them is not cut, so counting the drawing's
    // separate parts here would warn of pieces that aren't there. The server checks its cut (src/vector-cut.js).)
    if (vecSide()) {
      clearTimeout(cutTimer);
      if (st.cutPieces) { st.cutPieces = 0; scheduleCheck(); }
      return;
    }
    clearTimeout(cutTimer);
    cutTimer = setTimeout(() => {
      try {
        const r = rects().trim;
        const k = Math.min(1.5, 260 / r.w);
        const cv = withArtworkOnly(() => canvas.toCanvasElement(k, { left: r.x, top: r.y, width: r.w, height: r.h }), r);
        const w = cv.width;
        const h = cv.height;
        const a = cv.getContext('2d').getImageData(0, 0, w, h).data;
        const seen = new Uint8Array(w * h);
        let pieces = 0;
        const stack = [];
        for (let i = 0; i < w * h; i++) {
          if (seen[i] || a[i * 4 + 3] < 128) continue;
          let size = 0;
          stack.push(i);
          seen[i] = 1;
          while (stack.length) {
            const j = stack.pop();
            size++;
            const x = j % w;
            const y = (j - x) / w;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const n = ny * w + nx;
              if (!seen[n] && a[n * 4 + 3] >= 128) { seen[n] = 1; stack.push(n); }
            }
          }
          if (size > 3) pieces++;
        }
        if (pieces !== st.cutPieces) {
          st.cutPieces = pieces;
          scheduleCheck();
        }
      } catch (e) { /* only a warning */ }
    }, 350);
  }
  const surfaceHex = () => st.product.surface || color().hex;
  const inkFor = (hex) => (POD.luminance(hex) < 0.45 ? '#ffffff' : '#16181d');

  // ---------- Canvas ----------
  // Keep exact sizes when the design is saved (Fabric rounds to 2 decimals by default, which
  // shrinks or grows small-scaled photos by up to 15-30% between screen and print).
  fabric.Object.NUM_FRACTION_DIGITS = 8;
  const canvas = new fabric.Canvas('design-canvas', {
    width: W,
    height: H,
    preserveObjectStacking: true,
    controlsAboveOverlay: true,
    stopContextMenu: true,
    fireRightClick: false,
  });
  if (COARSE) canvas.selection = false; // one finger drags objects, two fingers zoom
  // The other layer of the side shown under the artwork (print under embroidery and back): see refreshGhost.
  const ghost = { el: null, key: '', token: 0, boxes: [] };

  /**
   * Where the product itself is in its picture, in canvas units (the empty space round a T-shirt photo is about a
   * third of it), with the print area and its movable zone: worked out once per picture from its pixels.
   */
  const productBoxes = new WeakMap();
  function productBox() {
    const bg = canvas.backgroundImage;
    const el = bg && bg.getElement && bg.getElement();
    if (!el || !(el.naturalWidth || el.width)) return null;
    let box = productBoxes.get(el);
    if (box === undefined) {
      box = null;
      try {
        const iw = el.naturalWidth || el.width;
        const ih = el.naturalHeight || el.height;
        const cw = 120;
        const ch = Math.max(1, Math.round((cw * ih) / iw));
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(el, 0, 0, cw, ch);
        const px = g.getImageData(0, 0, cw, ch).data;
        const at = (x, y) => (y * cw + x) * 4;
        // What the empty background looks like: the corners (clear, or a plain colour).
        const corners = [at(0, 0), at(cw - 1, 0), at(0, ch - 1), at(cw - 1, ch - 1)].map((i) => [px[i], px[i + 1], px[i + 2], px[i + 3]]);
        const clear = corners.every((q) => q[3] < 24);
        const ref = corners.reduce((m, q) => m.map((v, i) => v + q[i] / 4), [0, 0, 0, 0]);
        let x0 = cw;
        let y0 = ch;
        let x1 = -1;
        let y1 = -1;
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            const i = at(x, y);
            const on = clear ? px[i + 3] > 40 : px[i + 3] > 40 && Math.abs(px[i] - ref[0]) + Math.abs(px[i + 1] - ref[1]) + Math.abs(px[i + 2] - ref[2]) > 36;
            if (on) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
          }
        }
        if (x1 > x0 && y1 > y0) box = { x: x0 / cw, y: y0 / ch, w: (x1 - x0 + 1) / cw, h: (y1 - y0 + 1) / ch };
      } catch (e) { box = null; /* a picture from elsewhere that can't be read: the whole picture */ }
      productBoxes.set(el, box);
    }
    if (!box) return null;
    const r = bg.getBoundingRect(true, true);
    let x0 = r.left + box.x * r.width;
    let y0 = r.top + box.y * r.height;
    let x1 = x0 + box.w * r.width;
    let y1 = y0 + box.h * r.height;
    // A box that is nearly the whole picture (a flat card, a mug drawing): nothing to gain. (Judged on the picture
    // itself: the kids' T-shirt's photo, drawn bigger than the canvas, counted its off-canvas part and was fitted
    // whole, at half the size of every other product: QA #28.)
    if (box.w * box.h > 0.85) return null;
    for (const q of [area(), zoneOf()].filter(Boolean)) {
      x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x + q.w); y1 = Math.max(y1, q.y + q.h);
    }
    const m = 6;
    return { x: Math.max(0, x0 - m), y: Math.max(0, y0 - m), w: Math.min(W, x1 + m) - Math.max(0, x0 - m), h: Math.min(H, y1 + m) - Math.max(0, y0 - m) };
  }
  /** Room kept free above and below the product for the floating buttons (phones; stage 3 of the editor redesign). */
  // (Not while a settings sheet is open: the floating buttons step aside then, and the design keeps the room.)
  // (Phones: a second row, Print | Embroidery, under Front / Back on products with embroidery: owner's go 26 Nov.)
  // (Raised gloss, #306: the Print | Gloss pill takes the embroidery pill's room, and the line under it 64 px more: the design area
  // keeps the room above it that the approved pictures g02c-1 and g02c-2 leave.)
  // (Raised gloss, #306 B2: with the coverage meter at the foot of the stage (inset-inline 8, bottom 72, about 56 px high) the design area keeps
  // 72 + 56 + a gap of 16 = 144 px free below it, so the meter is never over the canvas; the room is kept above too, as fit() keeps it equal.)
  const GLOSS_METER_ROOM = 144;
  const pillRoom = () => (st.product.paged ? 0 : MOBILE.matches ? (st.sheet ? 0 : Math.max(glossMeterOnStage() ? GLOSS_METER_ROOM : 0, st.product.embroidery || glossPillOn() ? 108 + (glossNoteOn() ? Math.max(64, ($('gloss-note') ? $('gloss-note').offsetHeight : 0) + 8) : 0) : 56)) : DESK.matches ? 64 : 0);
  /**
   * The room above and below the page on a phone with the finishes pill (#340, review of F4), or null. Why: the pill sits under the check
   * chip (top 60, 44 px high) and its note under it (top 112), so the same room above and below (pillRoom) left the page's top and its
   * print-area label under the pill row, and on the Finishes layer under the note (found in the F4 review at 360 px; the pictures s1,
   * f03 and f16 show them clear). Above: down to the pill row's or the note's foot, plus FIN_LABEL_ROOM for the label over the page
   * and a gap. Below: the meter's room when it shows, else the floating buttons' row (52 px and a gap).
   * With the finish row open (#340 fact 1, F5): the buttons and the meter have stepped aside, so nothing is below (0), and the label keeps
   * only its own line (FIN_LABEL_ROOM_OPEN): the 158 px cards of F5 left a 360 × 640 phone a page 98 px tall, where the approved
   * picture f04-ar-360-640 has about 125.
   */
  const FIN_LABEL_ROOM = 30;
  const FIN_LABEL_ROOM_OPEN = 20;
  const finRoom = () => {
    if (!MOBILE.matches || st.sheet || st.product.paged || st.product.embroidery || !glossPillOn()) return null;
    const note = glossNoteOn() ? Math.max(56, $('gloss-note') ? $('gloss-note').offsetHeight : 0) : 0;
    if (st.finRowOpen) return { top: (note ? 112 + note : 104) + FIN_LABEL_ROOM_OPEN, bottom: 0, open: true };
    return { top: (note ? 112 + note : 104) + FIN_LABEL_ROOM, bottom: glossMeterOnStage() ? GLOSS_METER_ROOM : 64 };
  };
  function fit() {
    const stage = $('stage');
    // With the phone panel open there is little room: zoom in on the print area instead of the whole product.
    const focus = MOBILE.matches && st.sheet;
    const a = area();
    // Garment sizes: the biggest size fills the picture and smaller ones are
    // drawn smaller around the middle (k), so the garment grows or shrinks
    // with the size while the print keeps its size on screen.
    const k = POD.sizeView(st.product, st.sizeId);
    // The product, not its picture, fills the design area (it was drawn at about half the screen's width: editor
    // redesign stage 3). Every size fills it, so the print box shows its true share of the size chosen (bigger on S).
    // (Drawn k times its size round the middle of the picture: the product box is measured where it is drawn.)
    const raw = !focus ? productBox() : null;
    const prod = raw && { x: W / 2 + (raw.x - W / 2) * k, y: H / 2 + (raw.y - H / 2) * k, w: raw.w * k, h: raw.h * k };
    const fr = !focus ? finRoom() : null; // (#340: the finishes pill on a phone keeps its own room above and below, see finRoom)
    const room = fr ? fr.top : pillRoom();
    // (#340 fact 1: with the finish row open on a phone the foot of the design area has nothing floating over it (the buttons and the meter
    // step aside), so only the top keeps its room: the page box is as tall as the strip leaves it, never the 36 × 51 px of row 18.)
    const roomB = st.finRowOpen && MOBILE.matches && !focus ? 0 : fr ? fr.bottom : room;
    // (#340 fact 1, F5: with the finish row open nothing floats at the foot, so the page keeps only an 8 px gap there, not the 24 px margin.)
    const marginY = fr && fr.open ? 8 : 24;
    // (The room beside a docked panel only: the stage's padding makes way for it, stage 7.)
    const scs = getComputedStyle(stage);
    const padL = parseFloat(scs.paddingLeft) || 0;
    const padR = parseFloat(scs.paddingRight) || 0;
    const sw = stage.clientWidth - Math.max(0, padL + padR - 32);
    const base = focus
      ? Math.min((sw - 16) / (a.w + 48), (stage.clientHeight - 16 - room - roomB) / (a.h + 48 + (zoneOf() ? 40 : 0))) / k
      : prod
        ? Math.min((sw - 24) / prod.w, (stage.clientHeight - marginY - room - roomB) / prod.h, 2.6)
        : Math.min((sw - 32) / W, (stage.clientHeight - 32 - room - roomB) / H, 1.6);
    const z = Math.max(0.15, base) * st.zoom;
    canvas.setDimensions({ width: Math.round(W * z), height: Math.round(H * z) });
    canvas.setViewportTransform([z * k, 0, 0, z * k, (W * z * (1 - k)) / 2, (H * z * (1 - k)) / 2]);
    if (!focus && st.zoom > 1.01 && typeof centerOnPrint === 'function') requestAnimationFrame(() => { if (isLantern() || !finCloseOurs()) centerOnPrint(); }); // (QA 26 Nov; #340 part 8: not under a finish close-up of ours, which centres the chosen part itself; the lantern's plaque close-up is unchanged)
    // (#340 fact 1, F5: a canvas shorter than the stage is centred whole by the stage's flex (`.canvas-container { margin: auto }`), and the
    // page can move inside it only as far as its edge, so with the finish row open the page stayed high, its foot 45 px over an empty
    // stage. Here the canvas itself goes down: its top margin puts the page's middle in the middle of the room; the shift below does the
    // rest. Only on a phone with the finish row open, at the editor's own zoom; anywhere else the margin is the stylesheet's again. Fabric
    // reads the canvas's place on every pointer event (getPointer → calcOffset), so taps still land where they are drawn.)
    const wrap = canvas.wrapperEl;
    const chNow = Math.round(H * z);
    if (fr && fr.open && prod && !focus && st.zoom <= 1.01 && chNow < stage.clientHeight) {
      const padT = parseFloat(scs.paddingTop) || 0;
      const want = (stage.clientHeight + room - roomB) / 2 - padT - (prod.y + prod.h / 2) * z;
      const mt = Math.round(Math.max(0, Math.min(stage.clientHeight - padT - (parseFloat(scs.paddingBottom) || 0) - chNow, want)));
      wrap.style.marginTop = `${mt}px`;
      wrap.style.marginBottom = 'auto';
    } else if (wrap.style.marginTop) {
      wrap.style.marginTop = '';
      wrap.style.marginBottom = '';
    }
    if (prod && !focus && st.zoom <= 1.01) {
      // The product in the middle of the room left between the buttons above and below it.
      const pad = parseFloat(scs.paddingTop) || 0;
      stage.scrollLeft = (prod.x + prod.w / 2) * z - (stage.clientWidth - padL - padR) / 2;
      stage.scrollTop = (prod.y + prod.h / 2) * z + pad - (stage.clientHeight + room - roomB) / 2;
      if (fr) {
        // (#340, review of F4: the scroll alone cannot always put the page there: a canvas shorter than the stage is centred whole (not
        // its page), and a scroll cannot go under 0 to bring the page down. So where the page really is now is measured and the page
        // is moved inside the canvas by the rest, to the middle of the room between the pill row (and its note) and the meter or the
        // buttons, never off the canvas.)
        const ch = Math.round(H * z);
        const at = canvas.lowerCanvasEl.getBoundingClientRect().top - stage.getBoundingClientRect().top + (prod.y + prod.h / 2) * z;
        const dy = Math.max(-prod.y * z, Math.min(ch - (prod.y + prod.h) * z, (stage.clientHeight + room - roomB) / 2 - at));
        if (Math.abs(dy) >= 0.5) {
          const vt0 = canvas.viewportTransform.slice();
          vt0[5] += dy;
          canvas.setViewportTransform(vt0);
        }
      }
    }
    requestAnimationFrame(() => {
      if (typeof positionFloatBar === 'function') positionFloatBar();
      if (typeof positionStartHere === 'function') positionStartHere();
      // The sample-text note placed again for where the design is now (the phone panel opening moved it under the
      // note: QA 26 Nov).
      if (st.issues && typeof paintSampleNote === 'function') paintSampleNote(st.issues);
    });
    if (focus) {
      const vt = canvas.viewportTransform;
      stage.scrollLeft = (a.x + a.w / 2) * vt[0] + vt[4] - stage.clientWidth / 2;
      stage.scrollTop = (a.y + a.h / 2 + (zoneOf() ? 20 : 0)) * vt[3] + vt[5] - stage.clientHeight / 2;
    }
    $('zoom-label').textContent = POD.num(Math.round(st.zoom * 100)) + '%';
    // At 800% and 50% the button that can't go further is off (it stayed clickable and did nothing. Tester 2, 26 Nov).
    $('zoom-in').disabled = st.zoom >= 8 - 1e-6;
    $('zoom-out').disabled = st.zoom <= 0.5 + 1e-6;
    canvas.requestRenderAll();
  }
  new ResizeObserver(() => fit()).observe($('stage'));
  const setZoom = (z) => {
    st.zoom = Math.min(8, Math.max(0.5, z));
    fit();
  };
  /** Scroll so the middle of the print area is in the middle of the screen. */
  /**
   * The part of the design area the customer sees, on screen: on the computer the docked panel covers its start
   * (the stage's padding makes way for it), so zooming and centring use the room beside it (QA 26 Nov).
   */
  function viewRect() {
    const stage = $('stage');
    const s = stage.getBoundingClientRect();
    const cs = getComputedStyle(stage);
    // (Only a wide padding is the panel's room; the few pixels round the product on a phone are part of the view.)
    const padL = parseFloat(cs.paddingLeft) > 100 ? parseFloat(cs.paddingLeft) : 0;
    const padR = parseFloat(cs.paddingRight) > 100 ? parseFloat(cs.paddingRight) : 0;
    const left = s.left + stage.clientLeft + padL;
    const top = s.top + stage.clientTop;
    const w = Math.max(80, stage.clientWidth - padL - padR);
    const h = stage.clientHeight;
    return { left, top, w, h, right: left + w, bottom: top + h };
  }
  function centerOnPrint() {
    const stage = $('stage');
    const a = area();
    const vt = canvas.viewportTransform;
    const r = canvas.wrapperEl.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const v = viewRect();
    stage.scrollLeft += r.left + (a.x + a.w / 2) * vt[0] + vt[4] - (v.left + v.w / 2);
    stage.scrollTop += r.top + (a.y + a.h / 2) * vt[3] + vt[5] - (s.top + stage.clientHeight / 2);
  }
  /** Zoom so the print area fills most of the screen (small prints: chest embroidery, a polo's chest...). */
  function zoomToPrint() {
    const stage = $('stage');
    const a = area();
    const now = canvas.viewportTransform[0] || 1; // screen pixels per unit now
    // About half the screen: big enough to work on, with the product round it still in view.
    const want = Math.min(((viewRect().w - 48) * 0.5) / a.w, ((stage.clientHeight - 48) * 0.5) / a.h);
    setZoom((st.zoom * want) / now);
    centerOnPrint();
  }
  const isLantern = () => Boolean(st.product && st.product.model && st.product.model.type === 'lantern');
  /**
   * A lantern on a phone: the plaque close up while something on it is chosen (QA #99, L-3). The whole lantern shows
   * when it opens, so the name was about 12 px tall and its handles covered the plaque. Chosen, the view goes to the
   * plaque (the whole lantern stays in the corner picture); with nothing chosen it goes back to the whole lantern.
   * A zoom the customer set themselves is left alone, and so are the views that set their own (an open sheet, the
   * preview, the files being made).
   */
  let fingerDown = false;
  function syncPlaque() {
    if (!isLantern()) return; // (#340 F5b: a letterhead's or folder's close-up is finishCloseUp's, below; this one is the lantern's only)
    if (!MOBILE.matches) { st.closeUp = null; return; }
    if (st.sheet || st.preview || st.exporting || fingerDown) return;
    const ours = Boolean(st.closeUp) && Math.abs(st.zoom - st.closeUp) < 0.01;
    if (!ours) st.closeUp = null;
    const chosen = Boolean(canvas.getActiveObject());
    if (chosen && !ours && st.zoom <= 1.01) {
      zoomToPrint();
      st.closeUp = st.zoom > 1.01 ? st.zoom : null;
    } else if (!chosen && ours) {
      st.closeUp = null;
      setZoom(1);
    }
  }
  /**
   * #340 part 8 (F5b; Management, 6 Dec 2026, question 26 option B: "Yes and do recommended for all"): on a phone, with a SMALL part chosen on
   * the Finishes layer (or on the black card) and the finish row open, the view comes close until the part's shorter side is `px` px on
   * screen, so its look and its mark can be seen. The numbers are the build file's "settings you may tune":
   *   px     the shorter side of the part on screen after the zoom;
   *   floors it moves only if the zoom takes the part's shorter side OVER a floor it is under now: 12 px (its full look) or 28 px (its
   *          mark) (the UX spec's table for question 13, "Only when it helps": on the sample the band stays, 13.5 px and only 20 px at
   *          its width's limit, and the 1 mm line stays, 2 px and 3 px: a hairline shows no height on any screen);
   *   margin never so close that the longer side passes the stage's width less this;
   *   grow   it moves only if the new zoom is at least this many times the one now (a quarter more);
   *   max    never past the editor's ceiling (800%).
   * Same machinery as the lantern's plaque (syncPlaque, setZoom, st.closeUp), but the finish row is the element strip, not a sheet, so
   * "a sheet is open" does not stop it; a real sheet, the preview and the files being made do (and drop it). The zoom stays the
   * editor's only while st.closeUp matches it: a pinch, a zoom button or the wheel makes it hers (nothing moves again until she is back
   * at the whole sheet). st.closeDone is the part the rule has been worked out for (moved or not): it is not worked out again for the
   * same part, so «شوف القطعة كلها» (or ⤢) keeps the whole sheet with the part still chosen, until another part is chosen.
   * setZoom has no animation, so under "reduce motion" the zoom is at its value at once as well.
   */
  const CLOSE_UP = { px: 28, floors: [12, 28], margin: 48, grow: 1.25, max: 8 };
  const finCloseOurs = () => Boolean(st.closeUp) && Math.abs(st.zoom - st.closeUp) < 0.01;
  function finCloseCentre(o) {
    // The part in the middle of the room the page has (F4's finRoom: the pill row over it, nothing under it with the row open), not under the
    // pill or the strip. (#340 part 8, F5b review: the corner picture with «شوف القطعة كلها» shows while close, in the room's top corner
    // (styles.css "under the pill"), about 155 px high on a phone; a small part centred in the room landed half under it. In f07 (b) the part
    // is clear of it, under it. So the part goes to the middle of the room, or under the picture, or beside it: whichever hides the least of it,
    // under the picture or past the room, in that order when equal.)
    if (!o || canvas.getActiveObject() !== o || !finCloseOurs()) return;
    const stage = $('stage');
    const fr = finRoom();
    const v = viewRect();
    const top = v.top + (fr ? fr.top : 0);
    const bottom = v.bottom - (fr ? fr.bottom : 0);
    const b = o.getBoundingRect(true, true);
    const vt = canvas.viewportTransform;
    const w = b.width * vt[0];
    const h = b.height * vt[3];
    drawOverview(); // (drawn now, not 250 ms after the render, so its place is known)
    const ov = $('overview');
    const or = ov && !ov.hidden ? ov.getBoundingClientRect() : null;
    const gap = 8;
    const at = [{ x: v.left + v.w / 2, y: (top + bottom) / 2 }];
    if (or && or.width) {
      at.push({ x: v.left + v.w / 2, y: Math.max((or.bottom + gap + bottom) / 2, or.bottom + gap + h / 2) });
      const lFree = or.left - gap - v.left;
      const rFree = v.right - (or.right + gap);
      at.push({ x: lFree >= rFree ? v.left + lFree / 2 : or.right + gap + rFree / 2, y: (top + bottom) / 2 });
    }
    const span = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
    const hidden = (p) => {
      const x0 = p.x - w / 2; const y0 = p.y - h / 2;
      const under = or ? span(x0, x0 + w, or.left - gap, or.right + gap) * span(y0, y0 + h, or.top - gap, or.bottom + gap) : 0;
      return under + (w * h - span(x0, x0 + w, v.left, v.right) * span(y0, y0 + h, top, bottom));
    };
    // (Each place as far as the stage can scroll towards it: a part near the page's top cannot come lower than the canvas allows. Chrome
    // counts an RTL stage's scrollLeft from 0 at the right down to minus the overflow.)
    const r = canvas.wrapperEl.getBoundingClientRect();
    const px = r.left + (b.left + b.width / 2) * vt[0] + vt[4];
    const py = r.top + (b.top + b.height / 2) * vt[3] + vt[5];
    const maxL = Math.max(0, stage.scrollWidth - stage.clientWidth);
    const [lo, hi] = getComputedStyle(stage).direction === 'rtl' ? [-maxL, 0] : [0, maxL];
    const maxT = Math.max(0, stage.scrollHeight - stage.clientHeight);
    const clampTo = (x, a, z) => Math.max(a, Math.min(z, x));
    const reach = at.map((p) => {
      const dx = clampTo(px - p.x, lo - stage.scrollLeft, hi - stage.scrollLeft);
      const dy = clampTo(py - p.y, -stage.scrollTop, maxT - stage.scrollTop);
      return { x: px - dx, y: py - dy, dx, dy };
    });
    const best = reach.reduce((m, p) => (hidden(p) < hidden(m) - 0.5 ? p : m));
    stage.scrollLeft += best.dx;
    stage.scrollTop += best.dy;
  }
  function finishCloseUp() {
    if (isLantern() || !st.product) return;
    const ours = finCloseOurs();
    if (!ours) st.closeUp = null;
    const back = () => { if (ours) { st.closeUp = null; setZoom(1); } }; // (the way back, only while the zoom is still ours)
    const o = canvas.getActiveObject();
    const chosen = o && o.type !== 'activeSelection' ? o : null;
    if (!chosen) { st.closeDone = null; back(); return; }
    const G = glossCfg();
    const layerOk = Boolean(MOBILE.matches && G && G.on && glossHere() && (st.glossLayer || finPaper() === 'black') && st.finRowOpen);
    if (!layerOk || st.sheet || st.preview || st.exporting) { back(); return; }
    if (fingerDown || st.closeDone === chosen) return; // (a finger still down: it is worked out when it lifts)
    // (A zoom she set herself: nothing moves, and not again for this part.)
    if (!ours && st.zoom > 1.01) { st.closeDone = chosen; return; }
    if (!ours) fit(); // (the row has just opened: the page's room, and so its size, is worked out first)
    const b = chosen.getBoundingRect(true, true);
    const sFit = (canvas.viewportTransform[0] || 1) / st.zoom; // (screen px per canvas unit at the editor's own fit size)
    const shortFit = Math.min(b.width, b.height) * sFit;
    const longFit = Math.max(b.width, b.height) * sFit;
    st.closeDone = chosen;
    if (!(shortFit > 0)) { back(); return; }
    const cur = ours ? 1 : st.zoom; // (another part chosen: the rule is worked out from the fit size)
    const want = Math.min(CLOSE_UP.px / shortFit, (viewRect().w - CLOSE_UP.margin) / longFit, CLOSE_UP.max);
    // (over a floor: the shorter side now under 12 or 28 px and at least that after the zoom; the 0.01 is the rounding of an exact 28)
    const crosses = CLOSE_UP.floors.some((f) => shortFit * cur < f && shortFit * want >= f - 0.01);
    if (crosses && want >= CLOSE_UP.grow * cur) {
      st.closeUp = Math.min(8, Math.max(0.5, want)); // (set before the zoom, so fit() does not centre the print area over it)
      setZoom(want);
      if (!(st.zoom > 1.01)) st.closeUp = null;
      finCloseCentre(chosen);
      requestAnimationFrame(() => finCloseCentre(chosen)); // (and once more after the frame in which the open row's own fit() runs)
    } else back();
  }
  /**
   * A print area that is small on screen: start a little closer to it, but
   * not so close that the product round it is lost (at most 3x: the corner
   * picture and ⤢ show the whole item).
   */
  function autoFocusPrint() {
    // (A lantern opens showing the whole lantern: its plaque is small on purpose, and a 300% zoom onto it hid the
    // lantern it is on. CNC & Laser chat, 29 Nov: #85.)
    if (isLantern()) return;
    const stage = $('stage');
    const a = area();
    const vt = canvas.viewportTransform;
    const now = vt[0] || 1;
    const vw = viewRect().w;
    const short = Math.min(vw, stage.clientHeight);
    // (The product now fills the screen, so only really small print areas, a chest logo, are zoomed onto: stage 3.)
    if (Math.max(a.w * vt[0], a.h * vt[3]) >= short * (productBox() ? 0.15 : 0.22)) return;
    const want = Math.min(((vw - 48) * 0.3) / a.w, ((stage.clientHeight - 48) * 0.3) / a.h);
    setZoom(Math.min(3, (st.zoom * want) / now));
    centerOnPrint();
  }
  // +/-: zoom round the print area, which stays in the middle.
  $('zoom-in').addEventListener('click', () => { st.closeUp = null; setZoom(st.zoom * 1.25); centerOnPrint(); });
  $('zoom-out').addEventListener('click', () => { st.closeUp = null; setZoom(st.zoom / 1.25); centerOnPrint(); });
  // (#340 part 8: the whole sheet by her own button keeps the part chosen and does not come close again for it)
  const finCloseWhole = () => { st.closeUp = null; const o = canvas.getActiveObject(); if (o && o.type !== 'activeSelection') st.closeDone = o; setZoom(1); };
  $('zoom-fit').addEventListener('click', finCloseWhole);
  $('zoom-print').addEventListener('click', zoomToPrint);

  // ---------- The whole item in the corner while zoomed in ----------
  const overview = { busy: false, timer: null, scale: 1 };
  /** Is part of the product off screen (zoomed in)? */
  // (Zoomed in by the customer or onto a small print area: the product fitting the screen runs past the empty edges of
  // its picture, which is not "zoomed in".)
  const zoomedIn = () => st.zoom > 1.01;
  /** The part of the canvas on screen, in canvas pixels. */
  function visiblePart() {
    const stage = $('stage');
    const r = canvas.wrapperEl.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const v = viewRect(); // (beside the docked panel on the computer)
    const x = Math.max(0, v.left - r.left);
    const y = Math.max(0, s.top + stage.clientTop - r.top);
    return { x, y, w: Math.max(0, Math.min(canvas.getWidth(), v.right - r.left) - x), h: Math.min(canvas.getHeight() - y, stage.clientHeight) };
  }
  function overviewFrame() {
    const box = $('overview');
    if (box.hidden) return;
    const v = visiblePart();
    const k = overview.scale;
    Object.assign($('overview-view').style, { left: `${v.x * k}px`, top: `${v.y * k}px`, width: `${v.w * k}px`, height: `${v.h * k}px` });
  }
  function drawOverview() {
    const box = $('overview');
    // (Not on a phone while a panel is open: the canvas is small then and shows the print area close up.)
    // (Nor on a phone while the empty design's hint shows: it covered the hint's first words. QA 26 Nov.)
    const hint = $('stage-hint');
    const show = zoomedIn() && !st.preview && !(MOBILE.matches && st.sheet) && !(MOBILE.matches && hint && !hint.hidden);
    box.hidden = !show;
    box.classList.toggle('finish-close', Boolean(show && MOBILE.matches && st.glossLayer)); // (#340 part 8: on the Finishes layer the button under the picture is a 44 px target, text 12 px)
    if (!show) return;
    const max = MOBILE.matches ? 96 : 150;
    const k = Math.min(max / canvas.getWidth(), max / canvas.getHeight());
    overview.scale = k;
    overview.busy = true;
    let pic;
    const plainBack = finPlainAll(canvas.getObjects()); // (#340 part 7: a foil text is plain here too, as on the canvas)
    try {
      // The whole canvas (product, design, print-area guides), small.
      pic = canvas.toCanvasElement(k);
    } finally {
      plainBack();
      overview.busy = false;
    }
    const cv = $('overview-canvas');
    cv.width = pic.width;
    cv.height = pic.height;
    const c2 = cv.getContext('2d');
    c2.drawImage(pic, 0, 0);
    // (#340 "fault 10": the picture is drawn on another canvas, where the finishes' looks never go, so a finished part showed only as its
    // print. They are painted here too, the same pictures as the main canvas at the overview's scale, without marks.)
    if (glossCfg() && glossHere()) {
      c2.save();
      c2.scale(k, k);
      glossPaintList(c2, glossShown(canvas.getObjects()), canvas.viewportTransform, false);
      c2.restore();
    }
    // Where the design goes (the print area), so it can be found on the whole item.
    const a = area();
    const vt = canvas.viewportTransform;
    c2.strokeStyle = '#d6451f';
    c2.lineWidth = 1;
    c2.setLineDash([3, 2]);
    c2.strokeRect(Math.round((a.x * vt[0] + vt[4]) * k) + 0.5, Math.round((a.y * vt[3] + vt[5]) * k) + 0.5, Math.max(2, Math.round(a.w * vt[0] * k)), Math.max(2, Math.round(a.h * vt[3] * k)));
    overviewFrame();
  }
  const scheduleOverview = () => {
    clearTimeout(overview.timer);
    overview.timer = setTimeout(drawOverview, 250);
  };
  canvas.on('after:render', () => { if (!overview.busy) scheduleOverview(); });
  $('stage').addEventListener('scroll', overviewFrame, { passive: true });
  /** Click or drag on the small picture: that spot comes to the middle of the screen. */
  function overviewGo(e) {
    const r = $('overview-canvas').getBoundingClientRect();
    const stage = $('stage');
    const v = visiblePart();
    const cx = (e.clientX - r.left) / overview.scale;
    const cy = (e.clientY - r.top) / overview.scale;
    stage.scrollLeft += cx - (v.x + v.w / 2);
    stage.scrollTop += cy - (v.y + v.h / 2);
    overviewFrame();
  }
  $('overview-pic').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const pic = $('overview-pic');
    pic.setPointerCapture(e.pointerId);
    overviewGo(e);
    const move = (ev) => overviewGo(ev);
    const up = () => { pic.removeEventListener('pointermove', move); pic.removeEventListener('pointerup', up); pic.removeEventListener('pointercancel', up); };
    pic.addEventListener('pointermove', move);
    pic.addEventListener('pointerup', up);
    pic.addEventListener('pointercancel', up);
  });
  $('overview-all').addEventListener('click', finCloseWhole);

  function clipRect(a) {
    // An arch-topped board (welcome signs): straight sides, a half circle on top.
    const arch = sideDef().printArea.shape === 'arch';
    if (arch) {
      const r = a.w / 2;
      return new fabric.Path(`M ${a.x} ${a.y + a.h} L ${a.x} ${a.y + r} A ${r} ${r} 0 0 1 ${a.x + a.w} ${a.y + r} L ${a.x + a.w} ${a.y + a.h} Z`, { strokeWidth: 0, absolutePositioned: true });
    }
    return new fabric.Rect({
      left: a.x, top: a.y, width: a.w, height: a.h, rx: a.rx || 0, ry: a.rx || 0,
      originX: 'left', originY: 'top', strokeWidth: 0, absolutePositioned: true,
    });
  }

  /** Trim (the print edge), bleed (artwork that gets trimmed off) and safe zone, in mockup units. */
  function rects(sideId) {
    const sd = sideDef(sideId);
    const a = sd.printArea;
    const u = a.w / sd.printWidthIn; // units per inch
    const b = (sd.bleedIn || 0) * u;
    const sf = (sd.safeIn || 0) * u;
    return {
      u, b, sf,
      trim: a,
      bleed: { x: a.x - b, y: a.y - b, w: a.w + 2 * b, h: a.h + 2 * b, rx: a.rx ? a.rx + b : 0 },
      safe: { x: a.x + sf, y: a.y + sf, w: a.w - 2 * sf, h: a.h - 2 * sf, rx: a.rx ? Math.max(0, a.rx - sf) : 0 },
    };
  }
  // While editing, artwork shows into the bleed; the preview shows the trimmed result.
  const currentClip = () => (st.preview ? rects().trim : rects().bleed);
  function applyClips(r = currentClip()) {
    canvas.getObjects().forEach((o) => {
      if (o.name === '__cropper') return;
      o.clipPath = clipRect(r);
      o.dirty = true;
      if (o.type === 'group') o.getObjects().forEach((c) => { c.clipPath = null; c.dirty = true; });
    });
    canvas.requestRenderAll();
  }
  function pathRect(ctx, r) {
    ctx.beginPath();
    if (ctx.roundRect && r.rx) ctx.roundRect(r.x, r.y, r.w, r.h, r.rx);
    else ctx.rect(r.x, r.y, r.w, r.h);
  }

  // Print-area guide and snap lines, drawn on top while editing.
  /**
   * The size label written over the print area («منطقة الطباعة، ٢١ × ٢٩٫٧ سم»): its words, where it is drawn and the box it takes,
   * in canvas units. A function of its own so the DPI badge can keep off it (#361); drawn by the after:render handler below.
   * Takes the canvas context (its font is set here), the print area and one screen pixel in canvas units.
   */
  function areaLabel(ctx, a, px) {
    const s = sideDef();
    const font = `600 ${11 * px}px Cairo, system-ui, sans-serif`;
    ctx.font = font;
    const dims = { w: POD.num(s.printWidthIn * 2.54), h: POD.num(s.printHeightIn * 2.54) };
    const stitched = embHere() || st.method === 'embroidery';
    // A tapered cup: the design is made flat and printed narrower towards the narrow end (the 3D view shows it).
    const fan = s.fan && s.fan.r1 > 0 && s.fan.r2 > 0 ? Math.round((1 - s.fan.r2 / s.fan.r1) * 100) : 0;
    let text = fan && !stitched ? t('printAreaFan', { ...dims, pct: POD.num(fan) }) : t(stitched ? 'embArea' : 'printArea', dims);
    if (ctx.measureText(text).width > a.w + 30 * px) text = t('printAreaShort', dims);
    // (A lantern's plaque seen from far, on a phone: even the short label ran over the plaque's rim. It shows again
    // close up. QA #99.)
    if (isLantern() && ctx.measureText(text).width > a.w) text = '';
    const rtl = POD.lang === 'ar';
    const x = rtl ? a.x + a.w : a.x;
    const y = a.y - 6 * px;
    let box = null;
    if (text) {
      ctx.direction = rtl ? 'rtl' : 'ltr';
      const m = ctx.measureText(text);
      const up = m.actualBoundingBoxAscent || 11 * px; // (the drawn ink, where the browser gives it)
      const down = m.actualBoundingBoxDescent || 4 * px;
      box = { x: rtl ? x - m.width : x, y: y - up, w: m.width, h: up + down };
    }
    return { text, x, y, font, box, stitched };
  }
  canvas.on('after:render', (opt) => {
    if (st.preview || st.exporting || overview.busy) return;
    const ctx = (opt && opt.ctx) || canvas.contextContainer;
    const a = area();
    const vt = canvas.viewportTransform;
    const px = 1 / vt[0];
    ctx.save();
    ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
    if (crop) {
      const f = crop.full;
      const r = cropRect();
      ctx.fillStyle = 'rgba(15, 17, 22, .55)';
      ctx.beginPath();
      ctx.rect(f.L, f.T, f.W, f.H);
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.fill('evenodd');
    }
    const R = rects();
    // Bleed: solid blue line outside the print edge.
    if (R.b) {
      ctx.setLineDash([]);
      ctx.lineWidth = 1 * px;
      ctx.strokeStyle = 'rgba(28, 126, 214, .85)';
      pathRect(ctx, R.bleed);
      ctx.stroke();
    }
    // Safe zone: green dashed line inside the print edge. On garments and gifts it shows only while something is
    // moved or when the print check says something is too close to the edge; printed paper (with a bleed) keeps it
    // (owner's go 26 Nov, editor redesign stage 1: the red and green lines at rest made the editor look busy).
    if (R.b || st.dragging || st.movingArea || (st.issues || []).some((i) => i.key === 'check.safe')) {
      ctx.setLineDash([3 * px, 3 * px]);
      ctx.lineWidth = 1 * px;
      ctx.strokeStyle = 'rgba(47, 158, 68, .9)';
      // (Raised gloss, #306 B2: the green safe line is clipped out of the fold band, which has its own lines.)
      const foldBand = typeof glossFoldDrawn === 'function' ? glossFoldDrawn() : null;
      if (foldBand) { ctx.save(); ctx.beginPath(); ctx.rect(-1e6, -1e6, 2e6, 2e6); ctx.rect(foldBand.x, foldBand.y, foldBand.w, foldBand.h); ctx.clip('evenodd'); }
      pathRect(ctx, R.safe);
      ctx.stroke();
      if (foldBand) ctx.restore();
    }
    // Print edge: a quiet grey dashed line (the accent orange is kept for what the customer acts on).
    ctx.setLineDash([6 * px, 4 * px]);
    ctx.lineWidth = 1.25 * px;
    // (Light on a dark product: the grey line could not be seen on a black cap. UX review 26 Nov.)
    const darkSurface = POD.luminance(surfaceHex()) < 0.3;
    ctx.strokeStyle = darkSurface ? 'rgba(255, 255, 255, .8)' : 'rgba(70, 74, 82, .6)';
    pathRect(ctx, a);
    ctx.stroke();
    // Elements with print problems get a red outline.
    if (st.issueObjs && st.issueObjs.size) {
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.lineWidth = 2 * px;
      ctx.strokeStyle = 'rgba(224, 49, 49, .95)';
      for (const o of st.issueObjs) {
        if (!canvas.contains(o)) continue;
        const r = absRect(o);
        // (#340 F6b: a part waiting for its finish has the stop outline with a light red fill, as any problem part: no dashed look of its own)
        if (st.finWaiting && st.finWaiting.has(o)) { ctx.save(); ctx.fillStyle = 'rgba(214, 69, 31, .08)'; ctx.fillRect(r.left - 3 * px, r.top - 3 * px, r.width + 6 * px, r.height + 6 * px); ctx.restore(); }
        ctx.strokeRect(r.left - 3 * px, r.top - 3 * px, r.width + 6 * px, r.height + 6 * px);
      }
      // Print and embroidery on top of each other: the other layer's artwork is outlined too.
      if (st.issues && st.issues.some((i) => i.overlap) && ghost.boxes) {
        for (const b of ghost.boxes) ctx.strokeRect(b.left - 3 * px, b.top - 3 * px, b.width + 6 * px, b.height + 6 * px);
      }
    }
    // The size label over the print area (drawn further down, unchanged): worked out first, so the DPI badge can keep off it (#361).
    const lab = areaLabel(ctx, a, px);
    st.areaLabelBox = lab.box; // (for the tests)
    st.dpiBadgeBox = null;
    // DPI badge on the selected photo: above its top-left corner. Where that meets the size label (a photo at the top of the print
    // area, mostly on phones: #361, the UI/UX account's report of 6 Dec 2026, Management: "Yes and do recommended for all"), it
    // goes inside the photo under its top edge, clear of the corner handle; failing that, under the selection box.
    const sel = canvas.getActiveObject();
    if (sel && sel.type === 'image' && !crop) {
      const dpi = imageDpi(sel);
      const r = sel.getBoundingRect(true, true);
      const txt = `${POD.num(dpi)} DPI`; // (Arabic page: Arabic digits, as in its message)
      ctx.setLineDash([]);
      ctx.font = `700 ${10 * px}px system-ui, sans-serif`;
      const tw = ctx.measureText(txt).width + 10 * px;
      const bh = 16 * px;
      const pad = sel.padding || 0;
      // (The corner handle is a circle centred `padding` outside the box: past it by 4 px.)
      const inset = Math.max(4, (sel.cornerSize || 12) / 2 - pad + 4) * px;
      const meets = (x, y) => lab.box && x < lab.box.x + lab.box.w + 2 * px && x + tw > lab.box.x - 2 * px && y < lab.box.y + lab.box.h + 2 * px && y + bh > lab.box.y - 2 * px;
      const spots = [{ x: r.left, y: Math.max(r.top - 22 * px, 2 * px) }];
      const inside = r.width >= tw + 2 * inset && r.height >= bh + 2 * inset ? { x: r.left + inset, y: r.top + inset } : null;
      if (inside) spots.push(inside);
      const under = r.top + r.height + (pad + 6) * px;
      if (under + bh <= H - 2 * px) spots.push({ x: r.left + inset, y: under });
      const spot = spots.find((q) => !meets(q.x, q.y)) || inside || spots[0];
      const bx = spot.x;
      const by = spot.y;
      st.dpiBadgeBox = { x: bx, y: by, w: tw, h: bh };
      ctx.fillStyle = dpi >= 150 ? '#2f9e44' : dpi >= 100 ? '#e67700' : '#e03131';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw, 16 * px, 8 * px); else ctx.rect(bx, by, tw, 16 * px);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'left';
      ctx.direction = 'ltr';
      ctx.fillText(txt, bx + 5 * px, by + 11.5 * px);
    }
    // Movable print area: a handle under the box (and the allowed zone while dragging).
    st.handleRect = null;
    const zone = zoneOf();
    // (Not while something is chosen: its own bubble sits there then, editor redesign stage 6.)
    if (zone && !crop && (!canvas.getActiveObject() || st.movingArea)) {
      if (st.movingArea) {
        ctx.setLineDash([2 * px, 4 * px]);
        ctx.lineWidth = 1 * px;
        ctx.strokeStyle = 'rgba(255, 90, 54, .55)';
        ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
        // Centre guides: the middle of the garment (up and down) and of the
        // zone (across); solid pink when the print box is snapped to them.
        const g = areaGuides();
        const snap = st.areaSnap || {};
        const guide = (on, x1, y1, x2, y2) => {
          ctx.setLineDash(on ? [] : [5 * px, 4 * px]);
          ctx.lineWidth = (on ? 1.5 : 1) * px;
          ctx.strokeStyle = on ? '#e64980' : 'rgba(230, 73, 128, .45)';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        };
        guide(snap.x, g.x, zone.y, g.x, zone.y + zone.h);
        guide(snap.y, zone.x, g.y, zone.x + zone.w, g.y);
      }
      const label = '✥ ' + t('area.drag');
      ctx.setLineDash([]);
      ctx.font = `700 ${11 * px}px Cairo, system-ui, sans-serif`;
      const hw = ctx.measureText(label).width + 22 * px;
      const hh = 24 * px;
      const hx = a.x + a.w / 2 - hw / 2;
      const hy = Math.min(a.y + a.h + 8 * px, H - hh - 2 * px);
      st.handleRect = { x: hx, y: hy, w: hw, h: hh };
      // A white tag with a grey edge (it was a loud orange one: stage 1 of the editor redesign); dark while dragged.
      ctx.fillStyle = st.movingArea ? '#16181d' : 'rgba(255, 255, 255, .95)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(hx, hy, hw, hh, hh / 2); else ctx.rect(hx, hy, hw, hh);
      ctx.fill();
      if (!st.movingArea) { ctx.lineWidth = 1 * px; ctx.strokeStyle = 'rgba(70, 74, 82, .35)'; ctx.stroke(); }
      ctx.fillStyle = st.movingArea ? '#fff' : '#3b3f46';
      ctx.textAlign = 'center';
      ctx.direction = POD.lang === 'ar' ? 'rtl' : 'ltr';
      ctx.fillText(label, hx + hw / 2, hy + 16 * px);
    }
    const s = sideDef();
    ctx.font = lab.font;
    // (#340 F7a: the black card's label sits on the page, not on the card: dark grey, as on a light paper, whatever the card's own black.)
    ctx.fillStyle = POD.luminance(surfaceHex()) < 0.3 && !finBlackCard() ? '#f1f2f4' : '#5b6069';
    const stitched = lab.stitched;
    const rtl = POD.lang === 'ar';
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.fillText(lab.text, lab.x, lab.y);
    // A mug's unrolled print: its two ends sit by the handle, its middle faces you (the only cue was two grey
    // brackets: QA #27).
    if (s.wrap && !stitched) {
      ctx.font = `600 ${10 * px}px Cairo, system-ui, sans-serif`;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      const y = a.y + a.h + 14 * px;
      ctx.textAlign = 'left';
      ctx.fillText(t('wrap.handle'), a.x, y);
      ctx.textAlign = 'right';
      ctx.fillText(t('wrap.handle'), a.x + a.w, y);
      ctx.textAlign = 'center';
      if (a.w > 160 * px) ctx.fillText(t('wrap.front'), a.x + a.w / 2, y);
    }
    if (st.guides) {
      ctx.setLineDash([]);
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1 * px;
      ctx.beginPath();
      for (const x of st.guides.v) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (const y of st.guides.h) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
    }
    ctx.restore();
  });

  // ---------- Moving the print area (garments and bags) ----------
  function zoneOf(id = st.side) {
    const s = baseSide(id);
    // Embroidery moves anywhere on the side's printable zone (on caps and totes: the whole print area).
    if (embHere(id)) return s ? s.moveZone || s.printArea : null;
    return (s && s.moveZone) || null;
  }
  /** The print box at its standard spot (embroidery: the standard embroidery spot). */
  const baseArea = (id = st.side) => (embHere(id) ? emb().area : areaFor(st.product, id, st.sizeId, null));
  const areaUnitsPerCm = (id = st.side) => baseArea(id).w / (sideDef(id).printWidthIn * 2.54);
  /** Keep the print area inside the side's allowed zone. */
  function clampOffset(dx, dy, id = st.side) {
    const z = zoneOf(id);
    if (!z) return { dx: 0, dy: 0 };
    const a = baseArea(id);
    // (Rounded the same way left and right: -22.5 went to -22 and +22.5 to 23, so the far left said «٢ سم» and the far
    // right «٢٫٥ سم» for the same distance. #117.)
    const sym = (v) => Math.sign(v) * Math.round(Math.abs(v)) || 0;
    const clamp = (v, lo, hi) => sym(Math.min(Math.max(v, Math.min(lo, 0)), Math.max(hi, 0)));
    return { dx: clamp(dx, z.x - a.x, z.x + z.w - a.w - a.x), dy: clamp(dy, z.y - a.y, z.y + z.h - a.h - a.y) };
  }
  /** Where the centre guides are while dragging the print area. */
  function areaGuides(id = st.side) {
    const z = zoneOf(id);
    return { x: z.x + z.w / 2, y: z.y + z.h / 2 };
  }
  /** Snap a dragged offset so the print box's centre sits on a guide when it is close. */
  function snapOffset(dx, dy) {
    const a = baseArea();
    const g = areaGuides();
    const th = SNAP_PX / canvas.getZoom();
    const cx = a.x + a.w / 2 + dx;
    const cy = a.y + a.h / 2 + dy;
    const snap = { x: Math.abs(cx - g.x) < th, y: Math.abs(cy - g.y) < th };
    st.areaSnap = snap;
    return { dx: snap.x ? g.x - a.x - a.w / 2 : dx, dy: snap.y ? g.y - a.y - a.h / 2 : dy };
  }
  /** Put the print area at this offset; the design moves with it. */
  function moveArea(dx, dy) {
    const cur = st.offsets[st.side] || { dx: 0, dy: 0 };
    const next = clampOffset(dx, dy);
    const ddx = next.dx - cur.dx;
    const ddy = next.dy - cur.dy;
    if (!ddx && !ddy) return false;
    if (next.dx || next.dy) st.offsets[st.side] = next;
    else delete st.offsets[st.side];
    canvas.discardActiveObject();
    canvas.getObjects().forEach((o) => {
      if (o.name === '__cropper') return;
      o.set({ left: o.left + ddx, top: o.top + ddy });
      o.setCoords();
    });
    applyClips();
    renderPlacement();
    if (typeof hideFloatBar === 'function') hideFloatBar();
    return true;
  }
  /** The print position in half centimetres, as the customer is told it and as it is printed (#117). */
  const halfCm = (v) => (Math.sign(v) * Math.round(Math.abs(v) * 2)) / 2 || 0;
  const placedCm = (id) => { const o = st.offsets[id]; const u = areaUnitsPerCm(id); return o ? { x: halfCm(o.dx / u), y: halfCm(o.dy / u) } : null; };
  /** The offset sent with the design: the area's move, and the half centimetres said on screen. */
  const offsetOut = (id) => (st.offsets[id] ? { ...st.offsets[id], cm: placedCm(id) } : null);
  function renderPlacement() {
    const box = $('place-field');
    if (!box) return;
    const z = zoneOf();
    box.hidden = !z;
    if (!z) return;
    const o = st.offsets[st.side] || { dx: 0, dy: 0 };
    const u = areaUnitsPerCm();
    // (To the nearest half centimetre, left the same as right, and the same number is sent to be printed: #117.)
    const x = halfCm(o.dx / u);
    const y = halfCm(o.dy / u);
    const parts = [];
    if (y) parts.push(t(y > 0 ? 'area.lower' : 'area.higher', { n: POD.num(Math.abs(y)) }));
    if (x) parts.push(t(x > 0 ? 'area.right' : 'area.left', { n: POD.num(Math.abs(x)) }));
    $('place-title').textContent = t(embHere() || st.method === 'embroidery' ? 'area.titleEmb' : 'area.title');
    $('place-info').textContent = parts.length ? t('area.moved', { v: parts.join(POD.lang === 'ar' ? ' و' : ', ') }) : t('area.standard');
    $('place-reset').disabled = !parts.length;
    // (An arrow that can't move the area any further is off, as Reset is at the standard spot: ↓ stayed on at the
    // zone's edge and did nothing. Tester 1, 26 Nov.)
    for (const b of box.querySelectorAll('[data-nudge]')) {
      const [sx, sy] = b.dataset.nudge.split(',').map(Number);
      const next = clampOffset(o.dx + sx, o.dy + sy);
      b.disabled = next.dx === clampOffset(o.dx, o.dy).dx && next.dy === clampOffset(o.dx, o.dy).dy;
    }
  }
  {
    // Drag the handle under the print area (mouse and touch). Caught before Fabric sees it.
    let drag = null;
    const onHandle = (e) => {
      const r = st.handleRect;
      if (!r || st.preview || crop || !zoneOf()) return false;
      const p = canvas.getPointer(e);
      const pad = 6 / canvas.getZoom();
      return p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
    };
    const start = (e) => {
      if (drag || !e.isPrimary || !onHandle(e)) return;
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
      const p = canvas.getPointer(e);
      const o = st.offsets[st.side] || { dx: 0, dy: 0 };
      drag = { x: p.x, y: p.y, dx: o.dx, dy: o.dy };
      st.movingArea = true;
      canvas.requestRenderAll();
    };
    const move = (e) => {
      if (!drag) return;
      if (e.cancelable) e.preventDefault();
      const p = canvas.getPointer(e);
      const to = snapOffset(drag.dx + p.x - drag.x, drag.dy + p.y - drag.y);
      if (!moveArea(to.dx, to.dy)) canvas.requestRenderAll();
    };
    const end = () => {
      if (!drag) return;
      drag = null;
      st.movingArea = false;
      st.areaSnap = null;
      commit();
      canvas.requestRenderAll();
    };
    // Pointer events drive the drag; the mouse/touch events Fabric listens to are stopped while it runs.
    canvas.wrapperEl.addEventListener('pointerdown', start, { capture: true });
    for (const ev of ['mousedown', 'touchstart']) {
      canvas.wrapperEl.addEventListener(ev, (e) => { if (drag) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    canvas.on('mouse:move', (opt) => { if (!drag && onHandle(opt.e)) canvas.setCursor('grab'); });
  }
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-nudge]');
    if (n || e.target.closest('#place-reset')) cancelCrop();
    if (n) {
      const [sx, sy] = n.dataset.nudge.split(',').map(Number);
      const o = st.offsets[st.side] || { dx: 0, dy: 0 };
      const u = areaUnitsPerCm();
      // (Counted in whole cm from the standard spot: adding 1 cm to a position rounded to the canvas each time crept,
      // 4 taps said 4.5 cm and 16 said 17. QA 25 Nov.)
      // To the next whole cm in that direction: from "0.5 cm lower" (as far as the zone goes) ↑ is the standard spot,
      // not "1 cm higher" (QA 26 Nov).
      const to = (d, step) => {
        if (!step) return d;
        // (A position within the canvas's rounding of a whole cm counts as that cm: positions are whole canvas units,
        // so 1 cm on a T-shirt (5.6 units) is kept as 6 units, 1.07 cm, and ↑ asked for "1 cm" again. QA 26 Nov.)
        const raw = d / u;
        const cur = Math.abs(raw - Math.round(raw)) < Math.max(0.05, 0.55 / u) ? Math.round(raw) : raw;
        return (step > 0 ? Math.floor(cur) + step : Math.ceil(cur) + step) * u;
      };
      if (moveArea(to(o.dx, sx), to(o.dy, sy))) commit();
      return;
    }
    if (e.target.closest('#place-reset') && moveArea(0, 0)) commit();
  });

  // Snap to the centre and edges of the print area while dragging.
  canvas.on('object:moving', (e) => {
    const o = e.target;
    if (crop && o === crop.cropper) return clampCropper();
    const a = area();
    const th = SNAP_PX / canvas.getZoom();
    const guides = { v: [], h: [] };
    const c = o.getCenterPoint();
    const r = o.getBoundingRect(true, true);
    let dx = 0;
    let dy = 0;
    const tryX = (value, target) => { if (!dx && Math.abs(value - target) < th) { dx = target - value; guides.v.push(target); } };
    const tryY = (value, target) => { if (!dy && Math.abs(value - target) < th) { dy = target - value; guides.h.push(target); } };
    tryX(c.x, a.x + a.w / 2);
    tryX(r.left, a.x);
    tryX(r.left + r.width, a.x + a.w);
    tryY(c.y, a.y + a.h / 2);
    tryY(r.top, a.y);
    tryY(r.top + r.height, a.y + a.h);
    // ...and to the centres and edges of the other elements.
    const moving = new Set(o.type === 'activeSelection' ? o.getObjects() : [o]);
    for (const other of canvas.getObjects()) {
      if (moving.has(other) || other.name === '__cropper' || other.visible === false) continue;
      const q = other.getBoundingRect(true, true);
      const qc = { x: q.left + q.width / 2, y: q.top + q.height / 2 };
      tryX(c.x, qc.x);
      tryX(r.left, q.left);
      tryX(r.left + r.width, q.left + q.width);
      tryX(r.left, q.left + q.width);
      tryX(r.left + r.width, q.left);
      tryY(c.y, qc.y);
      tryY(r.top, q.top);
      tryY(r.top + r.height, q.top + q.height);
      tryY(r.top, q.top + q.height);
      tryY(r.top + r.height, q.top);
      if (dx && dy) break;
    }
    if (dx || dy) o.setPositionByOrigin(new fabric.Point(c.x + dx, c.y + dy), 'center', 'center');
    st.guides = guides.v.length || guides.h.length ? guides : null;
    // Never let an element go completely out of the print area (it would vanish and
    // couldn't be grabbed again): a part of it always stays inside.
    keepReachable(o);
  });
  function keepReachable(o) {
    const R = rects();
    const E = R.b ? R.bleed : R.trim;
    const b = o.getBoundingRect(true, true);
    const kx = Math.min(b.width, Math.max(b.width * 0.3, 16), E.w * 0.25);
    const ky = Math.min(b.height, Math.max(b.height * 0.3, 16), E.h * 0.25);
    let mx = 0;
    let my = 0;
    if (b.left > E.x + E.w - kx) mx = E.x + E.w - kx - b.left;
    else if (b.left + b.width < E.x + kx) mx = E.x + kx - (b.left + b.width);
    if (b.top > E.y + E.h - ky) my = E.y + E.h - ky - b.top;
    else if (b.top + b.height < E.y + ky) my = E.y + ky - (b.top + b.height);
    if (!mx && !my) return false;
    o.set({ left: o.left + mx, top: o.top + my });
    o.setCoords();
    return true;
  }
  /**
   * A saved design was opened: say so, and offer to start a new design next to it (#109, Management 1 Dec, option A:
   * nothing is deleted; the new one is saved as a design of its own once it is changed).
   */
  function draftChoice(fixed) {
    const bar = document.createElement('div');
    bar.className = 'draft-bar';
    bar.setAttribute('role', 'status');
    const fill = () => {
      bar.innerHTML = `<span>${esc(t('draft.restored'))}${fixed ? ' ' + esc(POD.plural('draft.fixedOutside', fixed)) : ''}</span>
      <button type="button" class="btn btn-sm" data-draft="new">${esc(t('draft.startNew'))}</button>
      <button type="button" class="fly-close" data-draft="keep" aria-label="${esc(t('draft.keep'))}">✕</button>`;
    };
    fill();
    document.body.appendChild(bar);
    document.addEventListener('pod:langchange', fill); // (in the page's new language)
    const hide = () => {
      document.removeEventListener('pod:langchange', fill);
      bar.remove();
    };
    const timer = setTimeout(hide, 12000);
    bar.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-draft]');
      if (!b) return;
      clearTimeout(timer);
      if (b.dataset.draft === 'keep') return hide();
      // (The saved design's last changes are written first; then it stays as it is.)
      clearTimeout(draftTimer);
      draftTimer = null;
      await draftSaving.catch(() => null);
      if (st.dirty) await Promise.resolve(saveDraft({ force: true })).catch(() => null);
      startingOver = true; // no autosave while leaving
      // A fresh copy of what it came from: the ready design (with its names) or the plain product, same colour and size.
      const u = new URL(location.href);
      for (const k of ['cart', 'library', 'share', 'design', 'revise', 'k', 'rt', 'name', 'draft']) u.searchParams.delete(k);
      u.searchParams.set('product', st.product.id);
      if (st.libraryId) u.searchParams.set('library', st.libraryId);
      u.searchParams.set('color', st.colorId);
      if (st.sizePicked) u.searchParams.set('size', st.sizeId);
      u.searchParams.set('fresh', '1');
      location.assign(u.toString());
    });
  }
  /**
   * The account's saved designs are full (#127, Management 1 Dec: 50, never one deleted silently): ask which one to
   * delete, in the page. Once one is deleted, this design is saved. Asked once (again after «حفظ»).
   */
  let fullAsked = false;
  window.addEventListener('pod:draftsfull', (e) => {
    if (fullAsked || !e.detail || e.detail.key !== draftKey) return;
    fullAsked = true;
    const d = document.createElement('dialog');
    d.className = 'pod-ask drafts-full';
    d.setAttribute('aria-labelledby', 'drafts-full-h');
    const row = (x) => `<li data-full-row="${esc(x.key)}">${x.previewUrl ? `<img src="${esc(x.previewUrl)}" alt="" width="44" height="44" loading="lazy">` : '<span class="df-noimg"></span>'}<span class="df-name"><b>${esc(tr(x.productName))}</b><small class="muted">${esc(POD.day(String(x.savedAt || '').slice(0, 10)))}</small></span><button type="button" class="btn btn-sm" data-full-del="${esc(x.key)}">${esc(t('draft.fullDelete'))}</button></li>`;
    d.innerHTML = `<h2 id="drafts-full-h">${esc(t('draft.fullTitle', { max: POD.num(e.detail.max || 50) }))}</h2>
      <p class="muted small">${esc(t('draft.fullText'))}</p>
      <ul class="df-list">${e.detail.drafts.map(row).join('')}</ul>
      <div class="pod-ask-btns"><button type="button" class="btn" data-full-later>${esc(t('draft.fullLater'))}</button></div>`;
    const end = () => { try { d.close(); } catch (err) { /* closed */ } d.remove(); };
    d.addEventListener('cancel', (ev) => { ev.preventDefault(); end(); });
    d.addEventListener('click', async (ev) => {
      if (ev.target.closest('[data-full-later]')) return end();
      const b = ev.target.closest('[data-full-del]');
      if (!b) return;
      b.disabled = true;
      await POD.drafts.remove(b.dataset.fullDel);
      end();
      fullAsked = false;
      // (Room now: this design goes up.)
      await Promise.resolve(saveDraft({ force: true })).catch(() => null);
      if (POD.drafts.flush) await POD.drafts.flush(draftKey);
      toast(t('draft.fullSaved'));
    });
    document.body.appendChild(d);
    d.showModal();
    d.querySelector('[data-full-later]').focus();
  });
  /**
   * A shared or ready design opened while the customer has their own saved design for this product: say it is
   * kept (until this one is changed), with a way back to it.
   */
  let hideHeldBar = () => {};
  function heldChoice() {
    const bar = document.createElement('div');
    bar.className = 'draft-bar';
    bar.setAttribute('role', 'status');
    const fill = () => {
      bar.innerHTML = `<span>${esc(t('draft.heldNote'))}</span>
      <button type="button" class="btn btn-sm" data-held="open">${esc(t('draft.heldOpen'))}</button>
      <button type="button" class="fly-close" data-held="close" aria-label="${esc(t('draft.keep'))}">✕</button>`;
    };
    fill();
    document.body.appendChild(bar);
    document.addEventListener('pod:langchange', fill);
    hideHeldBar = () => {
      document.removeEventListener('pod:langchange', fill);
      bar.remove();
      hideHeldBar = () => {};
    };
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-held]');
      if (!b) return;
      if (b.dataset.held === 'close') return hideHeldBar();
      // Their own design: the same product without the shared / ready design (nothing here was changed).
      st.dirty = false;
      const u = new URL(location.href);
      for (const k of ['cart', 'library', 'share', 'design', 'revise', 'k', 'rt', 'name', 'color', 'size']) u.searchParams.delete(k);
      u.searchParams.set('product', st.product.id);
      location.href = u.toString();
    });
  }
  /** Bring an element that is outside the print area back in (shrunk to fit if it is bigger). */
  function bringInside(o) {
    const R = rects();
    const T = R.safe && R.safe.w > 20 && R.safe.h > 20 ? R.safe : R.trim; // inside the safe margin, not on the edge
    let b = o.getBoundingRect(true, true);
    const k = Math.min(1, (T.w * 0.9) / b.width, (T.h * 0.9) / b.height);
    if (k < 1) {
      o.set({ scaleX: o.scaleX * k, scaleY: o.scaleY * k });
      o.setCoords();
      b = o.getBoundingRect(true, true);
    }
    const nx = Math.min(Math.max(b.left, T.x), T.x + T.w - b.width);
    const ny = Math.min(Math.max(b.top, T.y), T.y + T.h - b.height);
    o.set({ left: o.left + nx - b.left, top: o.top + ny - b.top });
    o.setCoords();
  }
  /** Elements lying completely outside the print area (invisible, can't be printed). */
  const outsideObjects = () => checkIssues().filter((i) => i.key === 'check.outside').map((i) => i.obj);
  canvas.on('mouse:up', () => {
    if (st.guides) {
      st.guides = null;
      canvas.requestRenderAll();
    }
  });

  // ---------- Mockup background / overlay ----------
  const imageCache = new Map();
  function fabricImage(url) {
    if (!imageCache.has(url)) {
      imageCache.set(url, new Promise((resolve, reject) => {
        fabric.Image.fromURL(url, (img, failed) => {
          if (failed || !img) return reject(new Error('Image failed to load'));
          img.set({ originX: 'left', originY: 'top', left: 0, top: 0 });
          resolve(img);
        });
      }));
    }
    return imageCache.get(url);
  }

  /**
   * The real product photo, recoloured, placed so its measured print area
   * sits exactly on the side's print area. Dark parts that are never printed
   * on (camera lenses) go on top as the overlay.
   */
  async function photoMockup(cfg, side, hex) {
    const P = window.POD_PHOTOS;
    const at = P.placement(cfg, baseSide(side.id).printArea);
    const [cv, dark] = await Promise.all([
      P.render(cfg, hex, { width: 1000, cutout: true }),
      cfg.keepDark ? P.darkOverlay(cfg, 1000) : null,
    ]);
    const image = (el) => new fabric.Image(el, {
      originX: 'left', originY: 'top', left: at.x, top: at.y, scaleX: at.kx / el.scale, scaleY: at.ky / el.scale,
    });
    return [image(cv), dark ? image(dark) : null];
  }

  let mockupToken = 0;
  /** Booklets bound on the right (Arabic): the covers drawn with the staples on the other edge. */
  const rightBound = () => {
    // (Also a card or brochure that opens from the right: its `fold` option. Owner, 28 Nov.)
    const bind = (st.product.options || []).find((o) => o.id === 'binding' || o.id === 'fold');
    return Boolean(bind && chosenOption(bind).id === 'right');
  };
  async function applyMockup(sideId = st.side) {
    const token = ++mockupToken;
    const plain = sideDef(sideId);
    const side = plain && plain.rtlArt && rightBound() ? { ...plain, ...plain.rtlArt } : plain;
    const hex = color().hex;
    let bg;
    let ov;
    // A print all the way round (mugs) is shown unrolled: the drawing, not the photo of one side.
    const photo = !side.wrap && window.POD_PHOTOS && window.POD_PHOTOS.forSide ? window.POD_PHOTOS.forSide(st.product.base || st.product.id, side.host || side.id) : null;
    if (photo) {
      try {
        [bg, ov] = await photoMockup(photo, side, hex);
      } catch (e) {
        bg = null;
      }
    }
    if (!bg) {
      [bg, ov] = await Promise.all([
        fabricImage(POD.mockupUrl(side, hex)),
        side.overlay ? fabricImage(POD.mockupUrl(side, hex, 'overlay')) : null,
      ]);
    }
    if (token !== mockupToken) return;
    canvas.backgroundImage = bg;
    canvas.overlayImage = ov;
    // Fitted again to where the product is in its new picture (editor redesign stage 3).
    if (!st.exporting) fit();
    canvas.requestRenderAll();
    refreshGhost();
  }

  // ---------- The other layer of this side, shown under the artwork ----------
  // Editing the print on the front shows the embroidery there (and the other
  // way round), so the customer sees both on the shirt. It is drawn with the
  // product picture: never in print files, always in the product previews.
  const GHOST_SCALE = 2;
  const ghostSideOf = (id = st.side) => (!emb() ? null : id === EMB ? emb().side : id === emb().side ? EMB : null);
  async function refreshGhost() {
    const other = ghostSideOf();
    // (A gloss-only shape (#306) prints nothing, so it is never part of the other layer's picture.)
    const objs = other ? (st.designs[other] || []).filter((o) => !o.finishOnly) : [];
    const my = ++ghost.token;
    if (!objs.length) {
      if (ghost.el) { ghost.el = null; ghost.key = ''; ghost.boxes = []; canvas.requestRenderAll(); }
      return;
    }
    const a = area(other);
    const key = JSON.stringify([other, st.product.id, a, objs]);
    if (key === ghost.key) return;
    await D.ensureFontsFor(objs);
    const enlivened = await new Promise((resolve) => fabric.util.enlivenObjects(objs, resolve));
    if (my !== ghost.token) return;
    const el = document.createElement('canvas');
    const sc = new fabric.StaticCanvas(el, { width: W * GHOST_SCALE, height: H * GHOST_SCALE, enableRetinaScaling: false, renderOnAddRemove: false });
    sc.setViewportTransform([GHOST_SCALE, 0, 0, GHOST_SCALE, 0, 0]);
    enlivened.forEach((o) => { o.clipPath = clipRect(a); sc.add(o); });
    sc.renderAll();
    // Where its artwork is (inside its area), so the two layers can be kept apart.
    ghost.boxes = enlivened.filter((o) => o.visible !== false).map((o) => o.getBoundingRect(true, true)).map((b) => {
      const x = Math.max(b.left, a.x);
      const y = Math.max(b.top, a.y);
      return { left: x, top: y, width: Math.min(b.left + b.width, a.x + a.w) - x, height: Math.min(b.top + b.height, a.y + a.h) - y };
    }).filter((b) => b.width > 0 && b.height > 0);
    ghost.el = sc.lowerCanvasEl;
    ghost.key = key;
    canvas.requestRenderAll();
  }
  /** Draws the other layer onto a picture of the whole mockup (`scale` pixels per unit). */
  const withGhost = (cv, scale) => {
    if (ghost.el) cv.getContext('2d').drawImage(ghost.el, 0, 0, W * scale, H * scale);
    return cv;
  };
  canvas._renderBackground = function (ctx) {
    fabric.StaticCanvas.prototype._renderBackground.call(this, ctx);
    // Only with the product picture: print files (drawn without it) never get the other layer.
    if (!ghost.el || !this.backgroundImage) return;
    const v = this.viewportTransform;
    ctx.save();
    ctx.transform(v[0], v[1], v[2], v[3], v[4], v[5]);
    ctx.drawImage(ghost.el, 0, 0, W, H);
    ctx.restore();
  };

  // ---------- Serialisation ----------
  function serialize() {
    // canvas.toObject resolves positions of objects inside a multi-selection.
    return canvas.toObject(EXTRA_PROPS).objects.map((o) => {
      delete o.clipPath;
      return o;
    });
  }

  /**
   * Words saved without `styles` get an empty list, as words made here have (#355: the server's PSD and vector designs,
   * src/psd-design.js and src/vector-design.js, give none; Fabric 5.3 then leaves `styles` undefined and its toObject()
   * fails on them, so the editor stopped while opening such a design).
   */
  function withStyles(list) {
    return (list || []).map((o) => {
      if (!o || typeof o !== 'object') return o;
      const x = Array.isArray(o.objects) ? { ...o, objects: withStyles(o.objects) } : o;
      return isText(x) && x.styles == null ? { ...x, styles: [] } : x;
    });
  }
  async function loadObjects(objects) {
    objects = withStyles(objects);
    if (!glossCfg()) objects = glossStrip(objects); // (#306/#340: a design saved with finishes, opened where the product has none, shows only its print)
    await D.ensureFontsFor(objects || []);
    return new Promise((resolve) => {
      fabric.util.enlivenObjects(objects || [], (enlivened) => {
        st.silent = true;
        canvas.discardActiveObject();
        canvas.remove(...canvas.getObjects());
        enlivened.forEach((o) => canvas.add(o));
        // (#355: a vector side's words are straight, whatever the pieces loaded say; the tools follow the side.)
        straightenVecWords();
        vecToolsSync();
        st.silent = false;
        canvas.requestRenderAll();
        resolve();
      });
    });
  }

  canvas.on('object:added', (e) => {
    if (st.glossLayer) glossLock(e.target); // (an element that arrives while the Gloss layer is shown, e.g. by Undo, is held still like the rest, #306)
    e.target.clipPath = clipRect(currentClip());
    if (fixedPiece(e.target)) e.target.set(FIXED); // (#355: whatever a saved copy says; the lock* aren't saved)
    // #355 / #352 (Management, 6 Dec 2026: "words only, and turn off curved text on laser designs"): anything else that lands
    // on a vector side by itself (a paste, a copy) is taken off again with the server's sentence; words are straightened.
    // (While a side is loading, st.silent: loadObjects straightens the words once everything is there.)
    if (!st.silent && vecSide()) {
      if (!vecWordOk(e.target)) {
        st.silent = true;
        canvas.remove(e.target);
        st.silent = false;
        vecRefuse();
        return;
      }
      straightWord(e.target);
    }
    laserTone(e.target);
    if (!st.silent) commit();
  });
  canvas.on('object:removed', () => !st.silent && commit());
  canvas.on('object:modified', (e) => {
    if (crop && e.target === crop.cropper) {
      clampCropper();
      canvas.requestRenderAll();
      return;
    }
    commit();
  });
  canvas.on('text:changed', (e) => {
    fixArabic(e.target);
    renderLayers();
    syncTextField();
    // Typed on the canvas: the "colour one word" buttons follow the words too (QA 25 Nov).
    if (canvas.getActiveObject() === e.target) refreshWordChips(e.target);
    scheduleCommit();
  });
  // Curved text is edited straight, then bends back when editing ends.
  canvas.on('text:editing:entered', (e) => { e.target.initDimensions(); e.target.setCoords(); canvas.requestRenderAll(); });
  canvas.on('text:editing:exited', (e) => { e.target.initDimensions(); e.target.setCoords(); canvas.requestRenderAll(); commit(); });
  ['selection:created', 'selection:updated'].forEach((ev) => canvas.on(ev, () => {
    canvas.getActiveObjects().forEach(applyRatioLock);
    if (st.glossLayer) { // (#306: several printed things picked together are held still too)
      const sel = canvas.getActiveObject();
      if (sel && sel.type === 'activeSelection' && sel.getObjects().some((x) => !finOnly(x))) { GLOSS_LOCKS.forEach((k) => { sel[k] = true; }); sel.hasControls = false; }
    }
    st.wordSel = null;
    renderProps();
    renderLayers();
    scheduleCheck();
    // Phones: a newly added element opens its settings; tapping an existing
    // one shows the floating bar, which has a button for the settings.
    if (MOBILE.matches && st.openSheetOnSelect && st.typeOnAdd) setSheet('props');
    st.openSheetOnSelect = false;
    st.typeOnAdd = false;
    renderFloatBar();
    syncPlaque();
    finishCloseUp();
  }));
  // (The view moves once the finger is up: moved under a finger still down, the element jumped with it.)
  canvas.on('mouse:down:before', () => { fingerDown = true; });
  canvas.on('mouse:up', () => { fingerDown = false; syncPlaque(); finishCloseUp(); });
  let lastCleared = null;
  canvas.on('selection:cleared', (e) => {
    if (st.reselecting) return;
    syncPlaque();
    finishCloseUp();
    lastCleared = { objs: e.deselected || [], at: Date.now(), sheet: st.sheet };
    if (crop) {
      canvas.setActiveObject(crop.cropper);
      return;
    }
    // A text emptied and left: taken away (it stayed as an invisible empty box that could still be chosen: tester 1,
    // 26 Nov). Undo brings it back.
    const empty = (e.deselected || []).filter((o) => isText(o) && !shows(o) && canvas.getObjects().includes(o) && !o.isEditing);
    if (empty.length && !st.exporting && !st.preview) {
      empty.forEach((o) => canvas.remove(o));
      if (empty.includes(st.freshText)) st.freshText = null;
      canvas.requestRenderAll();
      commit();
    }
    renderProps();
    renderLayers();
    scheduleCheck();
    if (st.sheet === 'props') setSheet(null);
    renderFloatBar();
  });
  // Hide the floating bar while dragging, bring it back afterwards.
  ['object:moving', 'object:scaling', 'object:rotating'].forEach((ev) => canvas.on(ev, () => { st.dragging = true; document.body.classList.add('dragging'); hideFloatBar(); }));
  // (#340 F6b review: the check that object:modified runs (commit -> refreshChrome) comes BEFORE this, still inside the drag, where the finish
  // checks reuse their last pixel counts; so the check is run once more now that the finger is up.)
  canvas.on('mouse:up', () => { document.body.classList.remove('dragging'); if (st.dragging) { st.dragging = false; renderFloatBar(); canvas.requestRenderAll(); scheduleCheck(); } });
  /** Nothing selected any more (Escape, or a click on the empty grey around the product). */
  function deselectAll() {
    if (!canvas.getActiveObject()) return;
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    renderProps();
    renderFloatBar();
  }
  // A click on the grey area around the canvas takes the selection off, as a click on an empty part of the canvas does.
  $('stage').addEventListener('pointerdown', (e) => { if (e.target === $('stage') && !crop) deselectAll(); });
  canvas.on('text:editing:entered', hideFloatBar);
  canvas.on('text:editing:exited', () => renderFloatBar());
  canvas.on('object:scaling', updateQuality);
  ['object:moving', 'object:scaling', 'object:rotating'].forEach((ev) => canvas.on(ev, () => scheduleCheck()));
  canvas.on('object:rotating', (e) => { const r = $('p-angle'); if (r) r.value = Math.round(e.target.angle); });

  // ---------- History (per side) ----------
  function hist() {
    return (st.history[st.side] ||= { stack: [], i: -1 });
  }
  function seedHistory() {
    const h = hist();
    if (!h.stack.length) {
      h.stack.push(snapshot());
      h.i = 0;
    }
  }
  let commitTimer = null;
  function scheduleCommit() {
    clearTimeout(commitTimer);
    commitTimer = setTimeout(commit, 350);
  }
  function commit() {
    clearTimeout(commitTimer);
    if (st.silent || crop || st.mergePreview) return;
    // Laser: nothing gets a colour of its own (photos keep their engraving filter from when they were added).
    if (laser()) {
      canvas.getObjects().forEach((o) => laserTone(o, { images: false }));
      canvas.requestRenderAll();
    }
    const snap = snapshot();
    const h = hist();
    // (#340 F7a review: on folders the step holds the paper (`c`) for the black card's one-step Undo; a change between two other papers is not a
    // step of its own (Undo never changed a paper, and an Undo that changed nothing would be a dead step): the top takes the new paper in place.)
    if (h.stack[h.i] !== snap && paperOnlyStep(h.stack[h.i], snap)) h.stack[h.i] = snap;
    if (h.stack[h.i] !== snap) {
      h.stack = h.stack.slice(0, h.i + 1);
      h.stack.push(snap);
      if (h.stack.length > HISTORY_LIMIT) h.stack.shift();
      h.i = h.stack.length - 1;
      st.dirty = true;
      // A change by the customer: the design as it is now is what the next product switch starts from (#73).
      if (!st.switching) st.origin = null;
    }
    st.designs[st.side] = JSON.parse(snap).o;
    // Everything taken off: a side kept from an earlier product goes too (a new start).
    if (!st.switching && st.parked && !Object.values(st.designs).some((d) => (d || []).length)) st.parked = null;
    measureCut();
    refreshChrome();
    schedulePatternPreview();
  }
  function snapshot() {
    // `k`: the default ink at the time (white on a dark garment), so undo after a colour change keeps text readable.
    // (#340 F7a: on a product with the black card the step also holds the paper (`c`), so one Undo gives back a move onto black or off it, paper and
    // parts together. Other products keep the snapshot they always had.)
    const withPaper = st.product && st.product.finishes && st.product.finishes.blackCard ? { c: st.colorId } : {};
    return JSON.stringify({ o: serialize(), a: st.offsets[st.side] || null, k: inkFor(surfaceHex()), ...withPaper });
  }
  /**
   * #340 F7a review: do two history steps differ in their paper only, between two papers that are not the black card? (commit() then keeps one
   * step.) Only a product with the black card has `c`; anything else answers false at once.
   */
  function paperOnlyStep(a, b) {
    const bid = st.product && st.product.finishes && st.product.finishes.blackCard;
    if (!bid || !a || !b) return false;
    const x = JSON.parse(a);
    const y = JSON.parse(b);
    if (x.c === y.c || x.c === bid || y.c === bid) return false;
    delete x.c;
    delete y.c;
    return JSON.stringify(x) === JSON.stringify(y);
  }
  async function stepHistory(delta) {
    if (st.mergePreview) endMergePreview();
    cancelCrop();
    hideFloatBar();
    commit();
    const h = hist();
    const next = h.i + delta;
    if (next < 0 || next >= h.stack.length) return;
    h.i = next;
    const snap = JSON.parse(h.stack[h.i]);
    if (snap.a) st.offsets[st.side] = snap.a;
    else delete st.offsets[st.side];
    // (#340 F7a: a step that crosses the black card (to it or from it) gives the paper back first, so the ink below is read on the right paper.
    // Any other step leaves the paper alone, as before: Undo never changed a paper.)
    const bid = st.product.finishes && st.product.finishes.blackCard;
    const paperBack = Boolean(bid && snap.c && snap.c !== st.colorId && (snap.c === bid || st.colorId === bid));
    if (paperBack) await setPaper(snap.c, { swap: false });
    // Undo doesn't change the garment's colour: text and shapes in the default ink of that moment take today's
    // (no black text left on a black shirt, QA 25 Nov).
    const ink = inkFor(surfaceHex());
    if (snap.k && snap.k !== ink && !laser()) {
      const same = (c) => typeof c === 'string' && c.toLowerCase() === snap.k;
      snap.o = snap.o.map((o) => ({ ...o, ...(same(o.fill) ? { fill: ink } : {}), ...(same(o.stroke) ? { stroke: ink } : {}) }));
      // A ready design's words keep their own rule for this colour (QA 26 Nov: after Undo they were near-black on black).
      if (D.wordFill) {
        snap.o = snap.o.map((o) => {
          if (typeof o.wordsFill !== 'string' || typeof o.fill !== 'string') return o;
          const was = String(D.wordFill(o.wordsFill, snap.k)).toLowerCase();
          return o.fill.toLowerCase() === was || o.fill.toLowerCase() === o.wordsFill.toLowerCase() ? { ...o, fill: D.wordFill(o.wordsFill, ink) } : o;
        });
      }
    }
    await loadObjects(snap.o);
    st.designs[st.side] = snap.o;
    // A drawing of that step in the copy for another colour: the one for this colour (QA 26 Nov).
    await swapArtCopies({ record: false });
    renderPlacement();
    // The step as it stands now (its ink swapped, or anything the canvas normalised) is the history's: otherwise the
    // next Undo's commit() saw a difference, cut the history there and pushed it again, so Undo got stuck (QA 25 Nov).
    h.stack[h.i] = snapshot();
    if (paperBack) blackRedraw();
    refreshChrome();
    renderProps();
  }

  // Serialise async UI actions so loads never interleave.
  let chain = Promise.resolve();
  // (A step that fails never leaves the "Saving…" / "Adding…" cover on the page: owner 26 Nov.)
  const serial = (fn) => (...args) => (chain = chain.then(() => fn(...args)).catch((e) => { busy(false); toast(e.message, 'error'); }));

  // ---------- Arabic text ----------
  /** Arabic needs right-to-left direction, joined letters (no letter spacing) and an Arabic font. */
  function fixArabic(o) {
    if (!isText(o)) return;
    const arabic = D.ARABIC_RE.test(o.text);
    // The direction follows the first letter (as the text box shows it): "I love مصر 2026" stays left to right.
    const first = /[A-Za-z\u00c0-\u024f\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.exec(o.text || '');
    const props = { direction: first && /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(first[0]) ? 'rtl' : 'ltr' };
    if (arabic && o.charSpacing) props.charSpacing = 0;
    if (arabic && D.FONTS.english.includes(o.fontFamily)) {
      // An Arabic font of the same feel (script → Aref Ruqaa, display → Lalezar…), as the design page's name box picks
      // (QA 26 Nov: always plain Cairo).
      const font = (D.ARABIC_FOR && D.ARABIC_FOR[o.fontFamily]) || 'Cairo';
      props.fontFamily = font;
      if (font === 'Lalezar') props.fontWeight = 'normal';
      else if (font === 'Aref Ruqaa') props.fontWeight = 'bold';
      D.ensureFont(font, props.fontWeight || o.fontWeight).then(() => { o.initDimensions(); o.setCoords(); canvas.requestRenderAll(); });
    }
    o.set(props);
  }

  // ---------- Adding things ----------
  /**
   * Text typed in the side box that grew wider (or taller) than the print area: made smaller round its middle, as a
   * new text is fitted (QA 26 Nov: "فريق Ebda3 2026" printed as "يق Ebda3 202"). Never made bigger.
   */
  function fitTextToArea(o) {
    if (!o || !isText(o)) return;
    // (A text sitting on the product's part for designs, e.g. a brochure's cover panel, is fitted to that part:
    // fitted to the whole sheet it ran over the fold and the edge. QA 28 Nov.)
    const zone = newThingArea();
    const mid = o.getCenterPoint();
    const a = mid.x >= zone.x && mid.x <= zone.x + zone.w && mid.y >= zone.y && mid.y <= zone.y + zone.h ? zone : area();
    const maxW = a.w * 0.92;
    const maxH = a.h * 0.92;
    if (o.initDimensions) o.initDimensions();
    // (As it stands on the product: text turned sideways measured along the area's height. QA 26 Nov.)
    const box = o.getBoundingRect(true, true);
    const w = box.width;
    const h = box.height;
    if (!w || !h) return;
    // Text made smaller to fit grows back towards the size it had before (a long line replaced by "Hi"), never past
    // it (QA 26 Nov); remembered with the design (drafts, Undo, the cart). A size changed by hand since (handles, size
    // box) is the one kept.
    const fitted = typeof o.fitFrom === 'number' && typeof o.fitAt === 'number' && Math.abs(o.scaleX - o.fitAt) < 1e-6;
    const from = fitted ? o.fitFrom : o.scaleX;
    const k = Math.min(maxW / w, maxH / h, from / o.scaleX);
    if (Math.abs(k - 1) < 1e-3 || (k > 1 && !fitted)) return;
    const c = o.getCenterPoint();
    o.set({ scaleX: o.scaleX * k, scaleY: o.scaleY * k });
    if (Math.abs(o.scaleX - from) < 1e-6) o.set({ fitFrom: undefined, fitAt: undefined });
    else o.set({ fitFrom: from, fitAt: o.scaleX });
    o.setPositionByOrigin(c, 'center', 'center');
    o.setCoords();
    canvas.requestRenderAll();
  }
  /** Where a new thing goes: the product's part for designs (a brochure's cover panel, a folder's front, a wall
   *  calendar's top half), or the whole print area. New text is sized for it too (QA 28 Nov). */
  /**
   * A product with a fold choice (brochures): the part designs go on, for the way it opens (its cover panel), or
   * null where the side has none. Undefined for every other product (they go by language, as before).
   */
  function foldZone(sideId = st.side) {
    if (!(st.product.options || []).some((o) => o.id === 'fold')) return undefined;
    const base = baseSide(sideId) || {};
    const full = base.printArea || {};
    if (!rightBound()) return full.readyZone || null;
    const v = base.rtlArt && base.rtlArt.printArea;
    return (v ? v.readyZone : full.readyZoneRtl) || null;
  }
  function newThingArea() {
    const full = area();
    // A product with a fold choice (brochures): the cover panel of the way it opens; others by the page's language.
    const byFold = foldZone();
    const z = byFold !== undefined ? byFold : full.readyZone ? (POD.lang === 'ar' && full.readyZoneRtl ? full.readyZoneRtl : full.readyZone) : null;
    if (!z) return full;
    // The part inside the safe line (QA 28 Nov: a brochure's cover is the sheet's outer panel, so a headline centred
    // on the whole panel reached past the green line on its outer side).
    const sf = rects().safe;
    const x1 = Math.max(full.x + full.w * z.x, sf.x);
    const y1 = Math.max(full.y + full.h * z.y, sf.y);
    const x2 = Math.min(full.x + full.w * (z.x + z.w), sf.x + sf.w);
    const y2 = Math.min(full.y + full.h * (z.y + z.h), sf.y + sf.h);
    return x2 > x1 && y2 > y1 ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : full;
  }
  function addObject(obj, { select = true, shrinkToFit = true, behindText = false } = {}) {
    // (#355 / #352, Management 6 Dec 2026: words only on a vector design: nothing but words is added there.)
    if (vecSide() && !vecWordOk(obj)) return vecRefuse();
    // (#340 F7b, Management's rule of 5 Dec 2026 and his yes of 6 Dec: on the black card a photo is refused before anything is added, so no history step
    // and no flash; a part that comes in takes the last hot foil in use (already priced), or none and waits for her tap: blackNewPart.)
    if (finBlackCard() && glossCfg() && blackPhotoRefused(obj)) return false;
    blackNewPart(obj);
    // Raised gloss (#306 build file point 5): on the Gloss layer a new text or picture goes back to Print first (gloss-only text is
    // not drawn yet, our reading); only a gloss-only shape (the Shapes tool, below) is added there.
    if (st.glossLayer && !obj.finishOnly) setGlossLayer(false);
    if (select) st.openSheetOnSelect = true;
    cancelCrop();
    // Where a new thing goes: the part of the print area meant for designs where the product has one
    // (a wall calendar's top half above the month pad, a folder's front, a brochure's cover panel).
    const a = newThingArea();
    obj.set({ originX: 'center', originY: 'center', left: a.x + a.w / 2, top: a.y + a.h / 2 });
    const maxW = a.w * 0.85;
    const maxH = a.h * 0.85;
    if (shrinkToFit && (obj.getScaledWidth() > maxW || obj.getScaledHeight() > maxH)) {
      const s = Math.min(maxW / obj.getScaledWidth(), maxH / obj.getScaledHeight());
      obj.scale((obj.scaleX || 1) * s);
    }
    // A new photo goes under the texts already there, so it never hides the customer's words.
    const firstText = behindText ? canvas.getObjects().findIndex((x) => isText(x) && x.visible !== false) : -1;
    if (firstText >= 0) canvas.insertAt(obj, firstText);
    else canvas.add(obj);
    if (select) canvas.setActiveObject(obj);
    obj.setCoords();
    canvas.requestRenderAll();
    closeFlyouts();
    if (st.preview) togglePreview();
    return obj;
  }
  /**
   * #340 F7b (UX spec 4.6, "Text or shape added" and "Image tool"): a picture that is a PHOTO (the editor's own test, glossKindOf: a picture whose outer ring
   * is not mostly transparent) never goes on the black card. Says `black.photo` and tells the caller nothing was added. A logo (transparent) is let in.
   */
  function blackPhotoRefused(obj) {
    if (!obj || obj.type !== 'image' || glossKindOf(obj) !== 'photo') return false;
    toast(t('black.photo'), 'error');
    return true;
  }
  /**
   * #340 F7b: the finish a part added on the black card starts with. Every part there is finish-only, so one without a finish is "waiting" (the stop
   * outline, finish.check.waiting). The last hot foil colour used, if some hot foil is in use (it is already in the price: no new cost); with no hot foil
   * in the design yet, null: nothing is chosen for her, so no cost is added silently (4.6). Called for what the tools add, never for a design that is
   * loaded, undone, redone or switched (those keep what they hold).
   */
  function blackNewPass() {
    const hot = [...finPassesRaw().keys()].filter((p) => POD_GLOSS.passKind(p) === 'hotfoil');
    if (!hot.length) return null;
    return st.lastHot && hot.includes(st.lastHot) ? st.lastHot : hot[hot.length - 1];
  }
  /** Gives a part the tools just made its starting finish on the black card (no-op on any other paper, or when the part has a finish: a copy keeps its own). */
  function blackNewPart(obj) {
    if (!obj || !finBlackCard() || !glossCfg() || obj.finish || obj.name === '__cropper') return;
    const pass = blackNewPass();
    if (pass) obj.finish = pass;
  }
  /**
   * #340 F7b (UX spec 4.6, "A ready design opened on black": "converted the same way, with the dialog"): a template, a library design, a shared
   * design or a ready-design link opened while the paper is the black card. `kinds` is one entry per incoming part: 'photo', 'kept' (it has a finish
   * already) or 'word'. Nothing to ask when the paper is another one or the design has no parts: `{ ok: true, pass: null }`. Else the move dialog
   * (askBlackMove, the same words and the same six colours); yes gives `{ ok: true, pass }`; «خلّيه {paper}», Escape, a tap outside and Back give
   * `{ ok: false }`: our reading of "keep" is that black stays and the design is NOT opened (nothing changes, no step), because the dialog's own button
   * says «keep it black» and the paper before black is not known here (the paper was set by a link or an earlier tap).
   */
  async function blackReadyAsk(kinds) {
    if (!finBlackCard() || !glossCfg() || !kinds.length) return { ok: true, pass: null };
    const n = (k) => kinds.filter((x) => x === k).length;
    const pass = await askBlackMove({ words: n('word'), kept: n('kept'), photos: n('photo') });
    if (!pass) return { ok: false, pass: null };
    st.lastHot = pass;
    return { ok: true, pass };
  }
  /** Gives the incoming part its place on the black card after a yes: a word, shape or logo without a finish takes `pass`, a photo is hidden, not deleted. */
  function blackReadyApply(o, kind, pass) {
    if (!pass) return;
    if (kind === 'photo') { o.blackHidden = true; o.visible = false; } else if (kind === 'word') o.finish = pass;
  }
  /** The ready design's pieces as data (a library design, a shared one, a link): asks as above, and gives the list back with the answer written in. */
  async function blackReadyJson(list) {
    if (!finBlackCard() || !glossCfg() || !Array.isArray(list) || !list.length) return { ok: true, list };
    const objs = await new Promise((res) => fabric.util.enlivenObjects(withStyles(list), res));
    const kinds = list.map((x, i) => {
      const o = objs.length === list.length ? objs[i] : null;
      if (o ? glossKindOf(o) === 'photo' : x && x.type === 'image') return 'photo';
      return x && x.finish ? 'kept' : 'word';
    });
    const a = await blackReadyAsk(kinds);
    if (!a.ok) return { ok: false, list };
    return { ok: true, list: list.map((x, i) => (kinds[i] === 'photo' && a.pass ? { ...x, blackHidden: true, visible: false } : kinds[i] === 'word' && a.pass ? { ...x, finish: a.pass } : x)) };
  }

  function renderPresets() {
    const groups = { basic: [], arabic: [], english: [] };
    D.TEXT_PRESETS.forEach((p, i) => groups[p.group].push([p, i]));
    const btn = ([p, i]) => {
      const font = typeof p.font === 'object' ? p.font[POD.lang] : p.font;
      const label = p.label ? t(p.label) : p.sample;
      const size = p.group === 'basic' ? [22, 17, 14][i] : 22;
      return `<button class="text-preset" data-i="${i}" style="font-family:'${font}';font-size:${size}px;font-weight:${p.weight === 'bold' ? 700 : 400};${p.italic ? 'font-style:italic' : ''}">${esc(label)}</button>`;
    };
    $('text-presets').innerHTML =
      groups.basic.map(btn).join('') +
      `<div class="preset-group">${esc(t('fly.text.arabic'))}</div>` + groups.arabic.map(btn).join('') +
      `<div class="preset-group">${esc(t('fly.text.english'))}</div>` + groups.english.map(btn).join('');
  }
  $('text-presets').addEventListener('click', serial(async (e) => {
    const btn = e.target.closest('[data-i]');
    if (!btn) return;
    await addPreset(Number(btn.dataset.i));
  }));
  /** The look of a text preset (font, size for this print area, weight), for a new text or to restyle one. */
  function presetLook(p, text) {
    const font = typeof p.font === 'object' ? p.font[POD.lang] : p.font;
    const arabic = D.ARABIC_RE.test(text);
    return {
      fontFamily: font,
      // (Sized to the area's width, but never taller than about half its height: on a pen's thin barrel a heading
      // started over the edges. QA 25 Nov.)
      fontSize: Math.round(Math.min(newThingArea().w * p.size, newThingArea().h * 0.5)), // (the part new things go on: a brochure's cover panel. QA 28 Nov)
      fontWeight: p.weight || 'normal',
      fontStyle: p.italic ? 'italic' : 'normal',
      charSpacing: arabic ? 0 : p.spacing || 0,
    };
  }
  async function addPreset(i) {
    const p = D.TEXT_PRESETS[i];
    const font = typeof p.font === 'object' ? p.font[POD.lang] : p.font;
    const text = p.text ? t(p.text) : p.sample;
    const arabic = D.ARABIC_RE.test(text);
    await D.ensureFont(font, p.weight || 'normal', p.italic ? 'italic' : 'normal');
    const ink = inkFor(surfaceHex());
    const tx = new fabric.IText(text, {
      name: 'Text',
      fontFamily: font,
      // (Sized to the area's width, but never taller than about half its height: on a pen's thin barrel a heading
      // started over the edges. QA 25 Nov.)
      fontSize: Math.round(Math.min(newThingArea().w * p.size, newThingArea().h * 0.5)), // (the part new things go on: a brochure's cover panel. QA 28 Nov)
      fontWeight: p.weight || 'normal',
      fontStyle: p.italic ? 'italic' : 'normal',
      charSpacing: arabic ? 0 : p.spacing || 0,
      direction: arabic ? 'rtl' : 'ltr',
      fill: p.outline ? D.ACCENT : ink,
      stroke: p.outline ? ink : null,
      strokeWidth: p.outline ? 2 : 0,
      paintFirst: 'stroke',
      textAlign: 'center',
    });
    tx.placeholder = text; // typing replaces it (not saved with the design)
    tx.kind = i;
    addObject(tx);
    return tx;
  }

  /**
   * Phones (editor redesign stage 5): Text puts a heading straight onto the product, chosen, with its words selected
   * in the box at the top of its settings and the keyboard open, so typing replaces the sample. Heading, subheading
   * and a line of text are one tap above it; the full list of ready styles is one more tap.
   * (The keyboard only opens from the tap itself: a hidden box takes the focus at once, and the text's box takes it
   * over once the text is there.)
   */
  const quickText = serial(async () => {
    const catcher = $('type-catch');
    if (catcher) { try { catcher.focus({ preventScroll: true }); } catch (e) { /* none */ } }
    st.typeOnAdd = true;
    const tx = await addPreset(0);
    st.freshText = tx;
    renderProps();
    requestAnimationFrame(() => {
      const f = $('p-text');
      if (f && active() === tx) { try { f.focus({ preventScroll: true }); f.select(); } catch (e) { /* none */ } } else if (catcher) catcher.blur();
    });
  });
  const KINDS = [0, 1, 2];
  async function setKind(o, i) {
    const p = D.TEXT_PRESETS[i];
    const sample = p.text ? t(p.text) : p.sample;
    const keep = !stillPlaceholder(o);
    const look = presetLook(p, keep ? o.text : sample);
    await D.ensureFont(look.fontFamily, look.fontWeight, look.fontStyle);
    if (!keep) { o.set({ text: sample }); o.placeholder = sample; }
    o.kind = i;
    o.set({ scaleX: 1, scaleY: 1 });
    setProp(look, { commitNow: true });
    renderProps();
    requestAnimationFrame(() => { const f = $('p-text'); if (f) { try { f.focus({ preventScroll: true }); if (!keep) f.select(); } catch (e) { /* none */ } } });
  }
  // The example words of a new text ("Your Text"): selected when the customer starts typing, so typing replaces them.
  const stillPlaceholder = (o) => Boolean(o && o.placeholder && o.text === o.placeholder);
  canvas.on('text:editing:entered', (e) => {
    if (!stillPlaceholder(e.target)) return;
    e.target.selectAll();
    // A double-click (or a phone's double tap) selects the word under it right after: for a moment the whole sample
    // stays selected, so the first letters typed replace all of it, not one word of it (QA 26 Nov: "Hello Text").
    e.target.wholeSampleUntil = Date.now() + 600;
    canvas.requestRenderAll();
  });
  canvas.on('text:selection:changed', (e) => {
    const o = e.target;
    if (!o || !o.isEditing || !(o.wholeSampleUntil > Date.now()) || !stillPlaceholder(o)) return;
    if (o.selectionStart === 0 && o.selectionEnd === o.text.length) return;
    o.selectAll();
    canvas.requestRenderAll();
  });
  document.addEventListener('focusin', (e) => {
    if (e.target && e.target.id === 'p-text' && stillPlaceholder(active())) setTimeout(() => { try { e.target.select(); } catch (err) { /* gone */ } }, 0);
  });

  function renderShapes() {
    $('shape-grid').innerHTML = Object.entries(D.SHAPES)
      .map(([k, s]) => `<button class="shape-btn" data-shape="${k}" title="${esc(tr(s.name))}" aria-label="${esc(tr(s.name))}"><svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor">${s.icon}</svg></button>`)
      .join('');
  }
  $('shape-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-shape]');
    if (!btn) return;
    const def = D.SHAPES[btn.dataset.shape];
    const obj = def.make(inkFor(surfaceHex()) === '#ffffff' ? '#ffffff' : D.ACCENT);
    obj.set({ name: def.name.en });
    // On the Gloss layer the Shapes tool adds gloss-only shapes: tinted, no ink (#306 build file point 5; "filled shapes").
    if (st.glossLayer && glossHere() && !finBlackCard()) { obj.finishOnly = true; obj.finish = 'spotuv'; } // (#340: a shape drawn on the layer is a finish-only part; spot UV until the cards choose a pass, a later stage)
    addObject(obj);
  });
  $('fill-area').addEventListener('click', () => {
    if (vecSide()) return vecRefuse(); // (#355 / #352: a background is a shape)
    const a = rects().bleed; // fill into the bleed so no white edge is left after trimming
    const r = new fabric.Rect({ name: 'Background', width: a.w, height: a.h, rx: a.rx || 0, ry: a.rx || 0, fill: '#ffd84d' });
    st.silent = true;
    addObject(r, { shrinkToFit: false });
    canvas.sendToBack(r);
    st.silent = false;
    commit();
  });

  // ---------- Templates ----------
  // Every template: the editor's own (D.TEMPLATES) and the ready designs of the shop's
  // library (hundreds, in categories), searchable in Arabic or English. Thumbnails are
  // drawn only when they scroll into view.
  const tplState = { list: null, cat: 'all', q: '', cats: [] };
  const normQ = (x) => String(x || '').toLowerCase().replace(/[\u064b-\u065f\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const colourHex = (pid, cid) => {
    const p = products.find((x) => x.id === pid);
    const c = p && p.colors.find((x) => x.id === cid);
    return c ? c.hex : '#ffffff';
  };
  /**
   * A ready design made on a dark colour this product doesn't come in (the navy Ramadan designs on the white
   * tablecloth): on a product printed edge to edge (product.fullPrint) that colour comes along as a printed background,
   * so the piece looks like the design's picture (owner's choice, 28 Nov). '' when there is none to add.
   */
  const groundFor = (design) => {
    if (!design || !st.product.fullPrint || st.product.colors.some((c) => c.id === design.color)) return '';
    const hex = colourHex(design.product, design.color);
    return POD.luminance(hex) < 0.45 ? hex : '';
  };
  /** The colour a ready design's picture is drawn on, here: its own (kept, or offered), else this product's. */
  const thumbBg = (x) => (!x.design ? x.bg : groundFor(x.design) || (st.product.colors.some((c) => c.id === x.design.color) ? x.bg : surfaceHex()));
  async function loadTemplateList() {
    if (tplState.list) return tplState.list;
    const lib = await POD.api('/api/library?for=editor').catch(() => ({ categories: [], designs: [] }));
    const ready = (lib.designs || []).map((d) => ({
      key: 'lib:' + d.id, name: d.name, cat: d.category, design: d,
      tpl: d.kind === 'template' ? { id: d.id, items: d.items, aspect: d.aspect } : null,
      bg: colourHex(d.product, d.color), preview: d.kind === 'template' ? null : d.preview,
    }));
    const own = D.TEMPLATES.map((x) => ({ key: 'tpl:' + x.id, name: x.name, cat: 'basics', tpl: x, bg: '#ffffff' }));
    tplState.cats = [{ id: 'all', name: { en: 'All', ar: 'الكل' } }, ...(lib.categories || []).filter((c) => ready.some((x) => x.cat === c.id)), { id: 'basics', name: { en: 'Basics', ar: 'أساسيات' } }];
    tplState.list = [...ready, ...own];
    return tplState.list;
  }
  /** Draw template thumbnails as they come into view (a few at a time). */
  const thumbQueue = [];
  let thumbBusy = 0;
  function pumpThumbs() {
    while (thumbBusy < 3 && thumbQueue.length) {
      const { img, x } = thumbQueue.shift();
      if (!img.isConnected || img.dataset.done) continue;
      img.dataset.done = '1';
      thumbBusy++;
      const job = x.preview ? Promise.resolve(x.preview) : D.templateThumb(x.tpl, x.bg);
      job.then((u) => { img.src = u; }).catch(() => {}).finally(() => { thumbBusy--; pumpThumbs(); });
    }
  }
  const thumbObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      thumbObserver.unobserve(en.target);
      const x = en.target._tpl;
      if (x) thumbQueue.push({ img: en.target, x });
    }
    pumpThumbs();
  }, { rootMargin: '200px' }) : null;
  function lazyThumb(img, x) {
    img._tpl = x;
    if (thumbObserver) thumbObserver.observe(img);
    else { thumbQueue.push({ img, x }); pumpThumbs(); }
  }
  async function renderTemplates() {
    const list = await loadTemplateList();
    // Only the subjects that have designs for this product (laser products have their own designs).
    const fitsNow = list.filter((x) => (x.design ? POD.designFor(x.design, st.product) : tools().basics !== false));
    const cats = tplState.cats.filter((c) => c.id === 'all' || fitsNow.some((x) => x.cat === c.id));
    if (!cats.some((c) => c.id === tplState.cat)) tplState.cat = 'all';
    $('tpl-cats').innerHTML = cats.map((c) => `<button type="button" class="tpl-cat ${c.id === tplState.cat ? 'active' : ''}" data-tplcat="${esc(c.id)}" role="tab" aria-selected="${c.id === tplState.cat}">${esc(tr(c.name))}</button>`).join('');
    const words = normQ(tplState.q).split(/\s+/).filter(Boolean);
    const catNames = Object.fromEntries(tplState.cats.map((c) => [c.id, [c.name.en, c.name.ar]]));
    // Templates with {fields} (team business cards…) only where a name list can fill them.
    const fieldy = (x) => /\{[^{}"\\\n]{1,40}\}/.test(JSON.stringify((x.tpl && x.tpl.items) || (x.design && (x.design.items || x.design.objects)) || ''));
    const shown = fitsNow.filter((x) => (st.product.merge || !fieldy(x)) && (tplState.cat === 'all' || x.cat === tplState.cat)
      && words.every((w) => [x.name.en, x.name.ar, ...(catNames[x.cat] || [])].some((n) => normQ(n).includes(w))));
    $('tpl-status').hidden = shown.length > 0;
    $('tpl-status').textContent = shown.length ? '' : t('lib.none');
    const grid = $('template-grid');
    grid.innerHTML = shown.map((x) => `<button class="template-btn" data-tplkey="${esc(x.key)}"><img alt=""><span>${esc(tr(x.name))}</span></button>`).join('');
    const byKey = new Map(shown.map((x) => [x.key, x]));
    grid.querySelectorAll('[data-tplkey]').forEach((b) => { const x = byKey.get(b.dataset.tplkey); lazyThumb(b.querySelector('img'), x && { ...x, bg: thumbBg(x) }); });
  }
  $('tpl-cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tplcat]');
    if (!b) return;
    tplState.cat = b.dataset.tplcat;
    renderTemplates();
  });
  let tplQTimer = null;
  $('tpl-q').addEventListener('input', () => {
    clearTimeout(tplQTimer);
    tplQTimer = setTimeout(() => {
      tplState.q = $('tpl-q').value;
      renderTemplates();
    }, 200);
  });
  /** Put a template or a ready design (from the Templates panel or the Library) on the product. */
  /**
   * #351 / #355 (Management's yes to the pictures, 6 Dec 2026, docs/designs/351-352/): a ready design of separate pieces
   * with a back (a PSD's two sides, or a front / back pair of files) gives `back: { area, objects }`. Its back's pieces
   * go on the product's back side (id 'back', as the server picks the products for it), placed from the design's own
   * back area into that side's print area, as the front's are. Null when there is no back, or the product has none.
   */
  const BACK = 'back';
  function readyBack(full) {
    const b = full && full.back;
    if (!b || !Array.isArray(b.objects) || !b.objects.length || !st.product.sides.some((s) => s.id === BACK)) return null;
    return remap(b.objects, b.area || area(BACK), area(BACK));
  }
  /** A ready design's own pieces: they replace an earlier template or ready design, as addTemplate does (QA #26). */
  async function addReadyObjects(full) {
    const back = readyBack(full);
    // (#355: a two-sided design: its front on the product's first side and its back on the back, each replacing the
    // earlier ready design's pieces there; the side shown stays, or the front shows when another side was open.)
    const front = st.product.sides[0].id;
    if (back && st.side !== front && st.side !== BACK) {
      cancelCrop();
      commit();
      await showSide(front);
      seedHistory(); // (as a tap on the side's tab does)
      renderProps();
      renderOptions();
    }
    let here = back && st.side === BACK ? back : remap(full.objects || [], full.area || area(), area());
    { // (#340 F7b: a ready design opened on the black card asks as the move does; «خلّيه» opens nothing)
      const conv = await blackReadyJson(here);
      if (!conv.ok) return;
      here = conv.list;
    }
    const other = back ? (st.side === BACK ? front : BACK) : null;
    const otherWas = other ? st.designs[other] || [] : null;
    // (#355 / #352, Management 6 Dec 2026, "words only": a vector design's pieces go like the earlier pick's; and a vector design
    // takes the customer's own pictures and shapes off with it, their words stay (straightened on loading).)
    const incomingVec = here.some((o) => o && o.vecDesign);
    const isWord = (o) => o && (o.type === 'i-text' || o.type === 'textbox' || o.type === 'text');
    const ownKept = (o) => !o.tplPiece && !o.vecDesign && (!incomingVec || isWord(o));
    const otherNow = other ? [...otherWas.filter((o) => !o.tplPiece && !o.vecDesign), ...(st.side === BACK ? remap(full.objects || [], full.area || area(front), area(front)) : back).map((o) => ({ ...o, tplPiece: true }))] : null;
    const kept = serialize();
    const own = kept.filter(ownKept);
    const h = hist();
    const stepWas = h.stack[h.i];
    if (other) st.designs[other] = otherNow;
    await loadObjects([...own, ...here.map((o) => ({ ...o, tplPiece: true }))]);
    commit();
    closeFlyouts();
    const words = (list) => (list || []).some((o) => o.type === 'i-text' || o.type === 'textbox' || o.type === 'text');
    const hint = MOBILE.matches && (words(full.objects) || words(full.back && full.back.objects)) ? t('tpl.tapToEdit') : '';
    // (#355: what really changed: the same pieces put back on a side add no step to its history, so a step back there
    // would take off the earlier pick too.)
    const stepped = hist().stack[hist().i] !== stepWas;
    const otherChanged = Boolean(other) && JSON.stringify(otherWas) !== JSON.stringify(otherNow);
    const replaced = (stepped && own.length < kept.length) || (otherChanged && otherWas.some((o) => o.tplPiece || o.vecDesign));
    // (One step back brings the earlier design back on both sides: the other side's list is put back if it was not
    // changed since.)
    const bringBack = async () => {
      if (stepped) await stepHistory(-1);
      if (otherChanged && st.designs[other] === otherNow) { st.designs[other] = otherWas; refreshChrome(); }
    };
    if (replaced) toast([t('tpl.replaced'), hint].filter(Boolean).join(' '), undefined, { label: t('tpl.bringBack'), run: serial(bringBack) });
    else if (hint) toast(hint);
  }
  async function useTemplateEntry(x) {
    if (x.tpl && !x.design) return addTemplate(x.tpl);
    const full = await POD.api('/api/library/' + encodeURIComponent(x.design.id));
    if (full.kind === 'template') return addTemplate({ id: full.id, items: full.items, aspect: full.aspect }, groundFor(x.design));
    await addReadyObjects(full);
  }
  $('template-grid').addEventListener('click', serial(async (e) => {
    const btn = e.target.closest('[data-tplkey]');
    if (!btn || !tplState.list) return;
    const x = tplState.list.find((y) => y.key === btn.dataset.tplkey);
    if (x) await useTemplateEntry(x);
  }));
  /** Put a template's (or an AI logo's) elements on the product, selected together. */
  async function addTemplate(tpl, ground = '', { add = false } = {}) {
    cancelCrop();
    if (add && vecSide()) return vecRefuse(); // (#355 / #352: an AI logo is a picture; a ready design below replaces the vector one instead)
    // Blanks ({Name}…) show sample details until a name list is loaded (owner's go 26 Nov): each such text keeps its
    // blanks (fieldSrc), so a name list loaded later still fills it.
    const sampled = !st.mergeList && D.sampledTemplate ? D.sampledTemplate(tpl) : null;
    const objs = await D.buildTemplate(sampled ? sampled.tpl : tpl, foldZone() !== undefined ? { ...area(), zone: foldZone() } : area(), inkFor(ground || surfaceHex()), { inset: rects().sf });
    if (!objs.length) return;
    // (#340 F7b: on the black card a design that comes in as a whole asks first, as the move does; an AI logo (`add`) comes in as any part added there.)
    if (finBlackCard() && glossCfg()) {
      if (add) objs.forEach((o) => { // (the AI tool's logos are text and shapes, drawn with no picture, so nothing opaque comes with them: they come in part by part, each as a part added there; a box behind a word is ink, so it is left off, as the properties offer no text background on black)
        if (isText(o) && o.backgroundColor) o.set({ backgroundColor: '' });
        blackNewPart(o);
      });
      else {
        const kinds = objs.map((o) => (glossKindOf(o) === 'photo' ? 'photo' : o.finish ? 'kept' : 'word'));
        const a = await blackReadyAsk(kinds);
        if (!a.ok) return;
        objs.forEach((o, i) => blackReadyApply(o, kinds[i], a.pass));
      }
    }
    // A second template replaces the first one's pieces (it landed on top of it: QA #26); what the customer added
    // themselves stays. One step back brings the earlier one back ("Undo" in the message).
    // (#355 / #352, Management 6 Dec 2026: a vector design's pieces go with it, as the earlier pick's do; one step back brings it.)
    const earlier = add ? [] : canvas.getObjects().filter((o) => o.tplPiece || o.vecDesign);
    if (earlier.length) {
      st.silent = true;
      canvas.discardActiveObject();
      earlier.forEach((o) => canvas.remove(o));
      st.silent = false;
    }
    // The design's own dark colour as a printed background (a product printed edge to edge: groundFor), into the bleed,
    // at the back; the customer can recolour or delete it like any shape.
    if (ground) {
      const a = rects().bleed;
      const bg = new fabric.Rect({ name: 'Background', originX: 'left', originY: 'top', left: a.x, top: a.y, width: a.w, height: a.h, rx: a.rx || 0, ry: a.rx || 0, fill: ground, tplPiece: true });
      st.silent = true;
      canvas.add(bg);
      canvas.sendToBack(bg);
      st.silent = false;
    }
    if (sampled) for (const o of objs) if (isText(o) && sampled.fieldSrc.has(o.text)) o.set({ fieldSrc: sampled.fieldSrc.get(o.text), placeholder: o.text });
    // A ready design's drawing: its box hugs its pieces, not the whole quote's frame (QA 28 Nov: the Santa's handles
    // went round the whole design and it turned round the design's middle). It stays exactly where it was.
    for (const o of objs) if (o.type === 'group' && typeof o.artSrc === 'string') trimArt(o);
    st.silent = true;
    canvas.discardActiveObject();
    objs.forEach((o) => { if (!add) o.tplPiece = true; canvas.add(o); });
    st.silent = false;
    // On a phone nothing stays selected (the tools row shrank to "Done" and "More", and nothing said how to change a
    // line: QA #26); one line says it instead. A computer keeps the pieces selected together, to move or resize.
    const phone = MOBILE.matches;
    if (!phone) canvas.setActiveObject(objs.length > 1 ? new fabric.ActiveSelection(objs, { canvas }) : objs[0]);
    canvas.requestRenderAll();
    commit();
    closeFlyouts();
    if (st.preview) togglePreview();
    const hint = phone && objs.some(isText) ? t('tpl.tapToEdit') : '';
    if (earlier.length) toast([t('tpl.replaced'), hint].filter(Boolean).join(' '), undefined, { label: t('tpl.bringBack'), run: serial(() => stepHistory(-1)) });
    else if (hint) toast(hint);
  }

  // ---------- Images ----------
  // Huge files are downscaled; while editing they are kept as blob: URLs.
  function loadHtmlImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(t('msg.badImage')));
      img.src = url;
    });
  }
  // Illustrator and EPS files: the server draws them to a transparent PNG first.
  const isVectorFile = (file) => /\.(ai|eps|epsf|ps|pdf)$/i.test(file.name || '') || /postscript|illustrator|application\/pdf/.test(file.type || '');
  const isSvgFile = (file) => file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '');
  async function convertVectorFile(file) {
    if (file.size > MAX_VECTOR_BYTES) throw new Error(t('msg.tooBigVector'));
    busy(true, t('busy.artwork'));
    try {
      const res = await netFetch('/api/artwork', {
        method: 'POST',
        headers: { 'x-lang': POD.lang, 'x-max-px': String(MAX_UPLOAD_PX), 'Content-Type': 'application/octet-stream' },
        body: file,
      });
      if (!res.ok) {
        const body = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
        throw new Error((body && body.error) || t('msg.badImage'));
      }
      const blob = await res.blob();
      // A file with several artboards: the first is used (said, so the customer isn't surprised).
      const boards = Number(res.headers.get('x-artwork-pages')) || 1;
      if (boards > 1) toast(plural('msg.firstArtboard', boards));
      const out = new File([blob], file.name.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' });
      // A photo inside the file with fewer pixels than the picture made from it: the print check counts its own.
      const real = /^(\d{1,5})x(\d{1,5})$/.exec(res.headers.get('x-artwork-photo-px') || '');
      if (real) out.photoPx = [Number(real[1]), Number(real[2])];
      return out;
    } finally {
      busy(false);
    }
  }
  /** A picture saved with an .ai / .eps / .pdf name (a PNG, JPEG, GIF, WebP or SVG inside): used as the picture it is. */
  async function pictureInside(file) {
    const b = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    const at = (i, ...v) => v.every((x, k) => b[i + k] === x);
    if (at(0, 0x89, 0x50, 0x4e, 0x47)) return { type: 'image/png', ext: '.png' };
    if (at(0, 0xff, 0xd8, 0xff)) return { type: 'image/jpeg', ext: '.jpg' };
    if (at(0, 0x47, 0x49, 0x46, 0x38)) return { type: 'image/gif', ext: '.gif' };
    if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { type: 'image/webp', ext: '.webp' };
    if (/^\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(new TextDecoder().decode(b))) return { type: 'image/svg+xml', ext: '.svg' };
    return null;
  }
  async function addImageFile(file, { source } = {}) {
    if (!file) return;
    if (vecSide()) return vecRefuse(); // (#355 / #352: words only on a vector design: no picture, from the box, a drop or an imported link)
    if (noUpload()) return toast(t('msg.noPhotos'));
    // Logo files only: a photo, or a picture saved with a logo file's name, is refused here; a logo file with a photo
    // inside is refused once drawn, by its colours (below).
    if (logosOnly() && !isVectorFile(file) && !isSvgFile(file)) return toast(t('msg.logosOnly'), 'error');
    if (logosOnly() && isVectorFile(file)) {
      const real = await pictureInside(file);
      if (real && real.type !== 'image/svg+xml') return toast(t('msg.logosOnly'), 'error');
    }
    // #338 (owner, 5 Dec 2026: "yes mark it urgent for the editor chat"): an iPhone photo picked from the Files app
    // arrives as .heic, which the browser can't draw. The server turns it into a JPEG (POD.heicToJpeg in common.js,
    // POST /api/images/heic-to-jpeg; nothing kept, about 3 s for a 12 MP photo) and it goes on below as any JPEG: the same
    // size, resolution and background checks. (A logo-only product refused it above: a photo isn't a logo file.)
    if (POD.isHeic(file)) {
      if (file.size > MAX_UPLOAD_BYTES) return toast(t('msg.tooBig'), 'error');
      busy(true, tEd('ed.heicOpening'));
      try {
        file = await POD.heicToJpeg(file);
      } catch (e) {
        // The server's own words (a photo it can't read, too many at once), ours when it sent none or the line dropped.
        return toast(e instanceof TypeError ? t('msg.network') : e && e.message && e.message !== 'heic' ? e.message : tEd('ed.heicBad'), 'error');
      } finally {
        busy(false);
      }
    }
    let photoPx = null;
    if (isVectorFile(file)) {
      const real = await pictureInside(file);
      if (real) file = new File([file], file.name.replace(/\.[^.]+$/, '') + real.ext, { type: real.type });
      else {
        try {
          file = await convertVectorFile(file);
          photoPx = file.photoPx || null;
        } catch (e) {
          return toast(e.message, 'error');
        }
      }
    }
    const svg = isSvgFile(file);
    if (!svg && !/^image\/(png|jpeg|webp|gif)$/.test(file.type) && !/\.(jpe?g)$/i.test(file.name || '')) return toast(t('msg.badType'), 'error');
    if (file.size > MAX_UPLOAD_BYTES) return toast(t('msg.tooBig'), 'error');
    // SVG: the browser draws it as a picture (no scripts, no outside files) at full upload size.
    if (svg && file.type !== 'image/svg+xml') file = new File([file], file.name, { type: 'image/svg+xml' });
    // An SVG with HTML inside (foreignObject: draw.io and some tools write text that way) can't be drawn into a print
    // file: said in the customer's words, not the browser's "Tainted canvases" (#108).
    if (svg && /<(?:[\w-]+:)?foreignObject[\s>/]/i.test(await file.text().catch(() => ''))) return toast(t('msg.svgHtml'), 'error');
    const srcUrl = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(srcUrl);
      if (!img.naturalWidth || !img.naturalHeight) throw new Error(t('msg.badImage'));
      const scale = svg ? MAX_UPLOAD_PX / Math.max(img.naturalWidth, img.naturalHeight) : Math.min(1, MAX_UPLOAD_PX / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      let logo = null;
      if (logosOnly()) {
        // Its colours, on a copy at most 1000 pixels long (public/js/logo-check.js, the server's rule too).
        const k = Math.min(1, 1000 / Math.max(c.width, c.height));
        const m = document.createElement('canvas');
        m.width = Math.max(1, Math.round(c.width * k));
        m.height = Math.max(1, Math.round(c.height * k));
        m.getContext('2d').drawImage(c, 0, 0, m.width, m.height);
        logo = window.POD_LOGO.logoColours(m.getContext('2d').getImageData(0, 0, m.width, m.height).data);
        if (logo.photo) return toast(t('msg.logoIsPhoto'), 'error');
      }
      // The photo's own pixels for each pixel of the picture (below 1: a small photo drawn bigger), kept when cropped.
      const photoShare = photoPx && photoPx[0] > 0 && photoPx[0] < c.width ? Math.round((photoPx[0] / c.width) * 1e4) / 1e4 : null;
      const jpeg = file.type === 'image/jpeg' || (!file.type && /\.jpe?g$/i.test(file.name || ''));
      let blob;
      try {
        blob = await new Promise((r) => c.toBlob(r, jpeg ? 'image/jpeg' : 'image/png', 0.92));
      } catch (err) {
        // (Anything else that "taints" the picture: the same plain words, #108.)
        if (err && err.name === 'SecurityError') throw new Error(t('msg.svgHtml'));
        throw err;
      }
      const fimg = await new Promise((resolve) => fabric.Image.fromURL(URL.createObjectURL(blob), resolve));
      fimg.set({ name: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Image', ...(source ? { importSource: source } : {}), ...(photoShare ? { photoShare } : {}), ...(logo ? { logoFile: true } : {}) });
      const a = area();
      fimg.scale(Math.min((a.w * 0.8) / fimg.width, (a.h * 0.8) / fimg.height));
      if (addObject(fimg, { behindText: true }) === false) return; // (#340 F7b: a photo on the black card: refused with black.photo, nothing added)
      const dpi = imageDpi(fimg);
      if (dpi < dpiLimits().fail) toast(t('msg.lowResToast', { dpi: POD.num(dpi) }), 'error');
      // A logo in several colours: engraved in one tone, its colours merge.
      else if (logo && logo.colours > 1) toast(t('msg.logoColours'));
      // "Remove the background of my photos" is ticked in the upload panel.
      if ($('auto-bg') && $('auto-bg').checked && !/\.png$/i.test(file.name || '')) await removeImageBackground(fimg);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      URL.revokeObjectURL(srcUrl);
    }
  }
  // ---------- Import a picture from a link (another site's product page or an image link) ----------
  $('imp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = $('imp-url').value.trim();
    if (!url) return;
    const box = $('imp-results');
    box.innerHTML = `<div class="muted small"><span class="spinner spinner-sm"></span> ${esc(t('imp.loading'))}</div>`;
    try {
      const r = await POD.api('/api/import/link', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lang': POD.lang }, body: JSON.stringify({ url }) });
      box.innerHTML = `<div class="muted small" style="margin-bottom:6px">${esc(t('imp.pick'))}</div><div class="imp-grid">${r.images.map((u) => `<button type="button" class="imp-pick" data-src="${esc(u)}"><img alt="" loading="lazy" src="/api/import/image?thumb=1&url=${encodeURIComponent(u)}"></button>`).join('')}</div>`;
      box.dataset.page = url;
      // Pictures that fail to load (blocked, not a picture) are hidden.
      box.querySelectorAll('.imp-pick img').forEach((img) => img.addEventListener('error', () => img.parentElement.remove()));
    } catch (err) {
      box.innerHTML = `<div class="small" style="color:var(--danger,#e03131);line-height:1.6">${esc(err.message)}</div>`;
    }
  });
  $('imp-results').addEventListener('click', async (e) => {
    const b = e.target.closest('.imp-pick');
    if (!b) return;
    busy(true, t('imp.adding'));
    try {
      const res = await netFetch(`/api/import/image?url=${encodeURIComponent(b.dataset.src)}`, { headers: { 'x-lang': POD.lang, 'x-max-px': String(MAX_UPLOAD_PX) } });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || t('msg.badImage'));
      const blob = await res.blob();
      const file = new File([blob], 'Imported.' + (blob.type === 'image/png' ? 'png' : 'jpg'), { type: blob.type });
      busy(false);
      await addImageFile(file, { source: $('imp-results').dataset.page || b.dataset.src });
      toast(t('imp.cleanTip'));
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      busy(false);
    }
  });
  /** True when any side uses a picture imported from another site. */
  const hasImports = () => allSides().some((sd) => (sd.id === st.side ? serialize() : st.designs[sd.id] || []).some((o) => o && o.importSource));
  /** Ask the customer to confirm the rights to imported pictures (resolves true/false). */
  function confirmRights() {
    return new Promise((resolve) => {
      const m = $('rights');
      $('rights-check').checked = false;
      $('rights-ok').disabled = true;
      m.hidden = false;
      const done = (ok) => {
        m.hidden = true;
        $('rights-ok').onclick = null;
        $('rights-cancel').onclick = null;
        resolve(ok);
      };
      $('rights-check').onchange = () => { $('rights-ok').disabled = !$('rights-check').checked; };
      $('rights-ok').onclick = () => done(true);
      $('rights-cancel').onclick = () => done(false);
    });
  }

  // Remembered in this browser.
  try { $('auto-bg').checked = localStorage.getItem('pod-auto-bg') === '1'; } catch (e) { /* private mode */ }
  $('auto-bg').addEventListener('change', (e) => { try { localStorage.setItem('pod-auto-bg', e.target.checked ? '1' : '0'); } catch (err) { /* private mode */ } });
  // ---------- Booklets: a whole PDF, or several photos, on the pages in order ----------
  const isPdf = (f) => f && (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''));
  // (.heic/.heif: iPhone photos, turned into JPEG in addImageFile, #338; by name too, for a browser that sends no type.)
  const isPicture = (f) => f && (/^image\//.test(f.type || '') || /\.(png|jpe?g|webp|gif|svg|ai|eps|heic|heif)$/i.test(f.name || ''));
  /** Pages from the current one on (several files), or every page from the cover (a PDF). */
  const addFiles = serial(async (list) => {
    const files = [...(list || [])].filter(Boolean);
    if (!files.length) return;
    if (vecSide()) return vecRefuse(); // (#355 / #352: one refusal for a whole drop, not one for each file)
    // (Several pictures chosen at once: each goes on the design, one after another; only the first was. QA 25 Nov.)
    if (!st.product.paged) {
      for (const f of files.slice(0, 10)) await addImageFile(f);
      return;
    }
    if (files.length === 1 && isPdf(files[0])) return addPdfPages(files[0]);
    if (files.length === 1) return addImageFile(files[0]);
    const pages = activeSides();
    const from = Math.max(0, pages.findIndex((s) => s.id === hostOf()));
    const room = pages.slice(from);
    // Pictures only (a PDF among photos, or a file that isn't a picture, is left out).
    const use = files.filter((f) => !isPdf(f) && isPicture(f)).slice(0, room.length);
    if (use.length < files.length) toast(tPg('ed.filesSkipped', { n: POD.num(files.length - use.length) }));
    for (let i = 0; i < use.length; i++) {
      if (room[i].id !== hostOf()) {
        commit();
        canvas.discardActiveObject();
        await showSide(room[i].id);
        seedHistory(); // the page as it was, so Undo takes the photo off again
      }
      await addImageFile(use[i]);
      commit();
    }
    renderSideTabs();
    refreshChrome();
    tabInView();
    toast(tPg('ed.filesPlaced', { n: POD.num(use.length) }));
  });
  /** Every page of a PDF on the booklet's pages: page 1 on the cover, the last on the back cover. */
  async function addPdfPages(file) {
    if (file.size > 60 * 1024 * 1024) return toast(tPg('ed.pdfTooBig'), 'error');
    const first = activeSides()[0];
    const r0 = rects(first.id).bleed;
    // About 200 DPI over the page with its bleed.
    const w = Math.round(Math.min(2000, sideDef(first.id).printWidthIn * 200 * (r0.w / rects(first.id).trim.w)));
    const h = Math.round((w * r0.h) / r0.w);
    busy(true, tPg('ed.pdfReading'));
    let got;
    try {
      const res = await netFetch('/api/artwork/pages', { method: 'POST', headers: { 'x-lang': POD.lang, 'x-page-w': String(w), 'x-page-h': String(h), 'x-max-pages': '32', 'Content-Type': 'application/pdf' }, body: file });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body) throw new Error((body && body.error) || t('msg.badImage'));
      got = body;
    } catch (e) {
      busy(false);
      return toast(e.message, 'error');
    }
    busy(false);
    // Pages in the PDF. A long one comes back as its first pages and its last one (pageNums: which
    // page of the PDF each picture is).
    const n = got.count || got.pages.length;
    const nums = Array.isArray(got.pageNums) && got.pageNums.length === got.pages.length ? got.pageNums : got.pages.map((_, i) => i);
    // A size with room for every page (same number of copies), when the chosen one is too small or too
    // big; for a PDF longer than every booklet, the biggest one.
    const copies = (id) => String(id).split('-')[1] || '';
    const cur = st.product.sizes.find((z) => z.id === st.sizeId);
    const sameCopies = st.product.sizes.filter((z) => copies(z.id) === copies(st.sizeId) && canPick(z)).sort((a, b) => a.pages - b.pages);
    const biggest = sameCopies[sameCopies.length - 1];
    if (n !== activeSides().length) {
      const fits = sameCopies.filter((z) => sizeOk(st.product, st.colorId, z)).find((z) => z.pages >= n) || (biggest && biggest.pages > cur.pages ? biggest : null);
      if (fits && fits.id !== st.sizeId && fits.pages !== cur.pages && window.confirm(tPg('ed.pdfSize', { n: POD.num(n), pages: POD.num(fits.pages), now: POD.num(cur.pages) }))) {
        st.sizePicked = true;
        await changeSize(fits.id);
        renderOptions();
      }
    }
    const pages = activeSides();
    const k = pages.length;
    // In order: PDF page 1 on the cover, page 2 on page 2… and the PDF's last page always on the back
    // cover: a longer PDF loses the pages before its last one, a shorter one leaves blank pages before it.
    const last = got.pages.length - 1;
    const pick = n >= k ? [...Array(k - 1).keys(), n > k ? last : k - 1] : got.pages.map((_, i) => i); // pictures used
    const at = n >= k || n < 2 ? pick.map((_, i) => i) : [...Array(n - 1).keys(), k - 1]; // booklet page of each
    const targets = at.map((i) => pages[i]);
    const used = pick.map((i) => got.pages[i]);
    // Which page of the PDF each one is: the print files use that page of the PDF itself, not the picture.
    const srcIdx = pick.map((i) => nums[i]);
    busy(true, tPg('ed.pdfPlacing'));
    let fitted = 0; // pages of another shape, fitted inside the page
    try {
      for (let i = 0; i < used.length && i < targets.length; i++) {
        const page = targets[i];
        if (page.id !== hostOf()) {
          commit();
          canvas.discardActiveObject();
          await showSide(page.id);
          seedHistory(); // the page as it was, so Undo takes the PDF page off again
        }
        const fimg = await new Promise((resolve) => fabric.Image.fromURL(used[i], resolve));
        const r = rects(page.id).bleed;
        // A page from an earlier PDF here is replaced (a corrected PDF takes its place, not hides under it).
        for (const old of canvas.getObjects().filter((o) => o.pdfSrc)) canvas.remove(old);
        fimg.set({ name: `${(file.name || 'PDF').replace(/\.[^.]+$/, '').slice(0, 30)}${POD.sep ? POD.sep() : ' · '}${POD.num(srcIdx[i] + 1)}`, ...(got.pdfId ? { pdfSrc: { id: got.pdfId, page: srcIdx[i] } } : {}) });
        // Same shape as the booklet page: it fills the page with its bleed. Another shape (landscape,
        // square...) fits inside the page whole, rather than losing what doesn't fit.
        const t = rects(page.id).trim;
        const off = Math.abs(Math.log((fimg.width / fimg.height) / (r.w / r.h))) > 0.08;
        if (off) fitted += 1;
        fimg.scale(off ? Math.min(t.w / fimg.width, t.h / fimg.height) : Math.max(r.w / fimg.width, r.h / fimg.height));
        addObject(fimg, { select: false, shrinkToFit: false });
        // The page fills the page with its bleed, under anything already designed there.
        fimg.set({ left: r.x + r.w / 2, top: r.y + r.h / 2 });
        canvas.sendToBack(fimg);
        fimg.setCoords();
        commit();
      }
      if (targets[0].id !== hostOf()) await showSide(targets[0].id);
    } finally {
      busy(false);
    }
    renderSideTabs();
    refreshChrome();
    tabInView();
    if (n > k) {
      // The biggest booklet, or the customer kept a smaller one.
      const atMost = !biggest || biggest.pages <= k;
      toast(tPg(atMost ? 'ed.pdfTooMany' : 'ed.pdfCut', { n: POD.num(n), k: POD.num(k), first: POD.num(k - 1) }), 'error');
    } else if (n < k && n >= 2) {
      toast(tPg('ed.pdfFewer', { n: POD.num(n), blank: POD.num(k - n) }));
    } else toast(tPg(Math.min(n, k) === 1 ? 'ed.pdfPlacedOne' : 'ed.pdfPlaced', { n: POD.num(Math.min(n, k)) }));
    if (fitted) setTimeout(() => toast(tPg('ed.pdfFitted', { n: POD.num(fitted) })), 2600);
  }
  const PG_TEXT = {
    'ed.pdfReading': ['Reading the PDF pages…', 'بنقرا صفحات الـ PDF…'],
    'ed.pdfPlacedOne': ['The page was placed on the cover. Flip through the booklet in the preview.', 'اتحطت الصفحة على الغلاف. قلّب في الكتيب من المعاينة.'],
    'ed.pdfFitted': ['{n} pages have another shape than the booklet (e.g. landscape): they were fitted inside the page whole. Resize them if you like.', 'صفحات شكلها مختلف عن الكتيب (عددها {n}، زي العرضي): اتحطت جوه الصفحة كاملة. تقدر تكبرها لو حابب.'],
    'ed.pdfTooBig': ['That PDF is bigger than 60 MB. Save a smaller one (for example with compressed pictures), then upload it again.', 'الـ PDF ده أكبر من ٦٠ ميجابايت. احفظه أصغر (مثلًا بضغط الصور) وارفعه تاني.'],
    'ed.pdfPlacing': ['Putting the pages in the booklet…', 'بنحط الصفحات في الكتيب…'],
    'ed.pdfPlaced': ['{n} pages placed in order, page 1 on the cover. Flip through them in the preview.', 'اتحطت الصفحات بالترتيب (عددها {n})، أول صفحة على الغلاف. قلّب فيهم من المعاينة.'],
    'ed.pdfTooMany': ['The PDF has {n} pages, more than the biggest booklet ({k} pages). Its first {first} pages and its last one (on the back cover) were used.', 'صفحات الـ PDF (عددها {n}) أكتر من أكبر كتيب (عدد صفحاته {k}). استخدمنا أول صفحاته (عددها {first}) وآخر صفحة على الغلاف الخلفي.'],
    'ed.pdfCut': ['The PDF has {n} pages and this booklet has {k}: its first {first} pages and its last one (on the back cover) were used. To use every page, pick a bigger booklet under Size.', 'صفحات الـ PDF عددها {n} وصفحات الكتيب ده {k}: استخدمنا أول صفحاته (عددها {first}) وآخر صفحة على الغلاف الخلفي. عشان تستخدم كل الصفحات، اختار كتيب أكبر من المقاس.'],
    'ed.pdfFewer': ['{n} pages placed: page 1 on the cover and the last one on the back cover, with {blank} blank pages before it.', 'اتحطت الصفحات (عددها {n}): أول صفحة على الغلاف وآخر صفحة على الغلاف الخلفي، وقبلها صفحات فاضية (عددها {blank}).'],
    'ed.pdfSize': ['The PDF has {n} pages and this booklet has {now}. Switch to the {pages}-page booklet?', 'صفحات الـ PDF: {n}، وصفحات الكتيب ده: {now}. تحب تغيّر لكتيب عدد صفحاته {pages}؟'],
    'ed.filesPlaced': ['{n} photos placed, one on each page from this one on.', 'اتحطت الصور (عددها {n})، صورة في كل صفحة من الصفحة دي ورايح.'],
    'ed.filesSkipped': ['{n} files were left out (not enough pages after this one, or files that aren\'t photos).', 'سبنا ملفات (عددها {n}): الصفحات اللي بعد دي مش كفاية، أو ملفات مش صور.'],
    'ed.pagesHidden': ['With this page count these pages won\'t be printed: {pages}. Their designs are kept, and come back if you pick more pages again. Continue?', 'بعدد الصفحات ده الصفحات دي مش هتتطبع: {pages}. تصميمها هيفضل محفوظ ويرجع لو اخترت صفحات أكتر تاني. نكمّل؟'],
  };
  const tPg = (k, params = {}) => (PG_TEXT[k] ? PG_TEXT[k][POD.lang === 'ar' ? 1 : 0].replace(/\{(\w+)\}/g, (m, x) => (params[x] != null ? params[x] : m)) : t(k, params));
  $('file-input').addEventListener('change', (e) => {
    addFiles([...e.target.files]); // copied first: clearing the field empties its list
    e.target.value = '';
  });
  const dz = $('dropzone');
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, () => dz.classList.remove('over')));
  dz.addEventListener('drop', (e) => { e.preventDefault(); addFiles([...e.dataTransfer.files]); });
  $('stage').addEventListener('dragover', (e) => e.preventDefault());
  $('stage').addEventListener('drop', (e) => { e.preventDefault(); addFiles([...e.dataTransfer.files]); });

  /** Resolution a print needs at its size: big prints are seen from further away (same tiers as the server's checks). */
  function dpiLimits(sideId = st.side) {
    const s = sideDef(sideId);
    const longIn = Math.max(s.printWidthIn, (s.printWidthIn * s.printArea.h) / s.printArea.w);
    if (longIn > 48) return { fail: 40, warn: 60 };
    if (longIn > 24) return { fail: 72, warn: 110 };
    return { fail: 100, warn: 150 };
  }
  function imageDpi(o, sideId = st.side) {
    const s = sideDef(sideId);
    const widthIn = ((o.width * Math.abs(o.scaleX || 1)) / s.printArea.w) * s.printWidthIn;
    // An uploaded design prints from its full-size original (printPx), not the screen copy.
    // (A cropped part of it: that part of the original. QA 26 Nov: a quarter of a picture showed the whole one's DPI.)
    const el = o.printSrc && !o.printSwapped && Array.isArray(o.printPx) && (o._originalElement || o.getElement());
    const copyW = el ? el.naturalWidth || el.width : 0;
    let px = copyW && o.printPx[0] > copyW ? (o.width * o.printPx[0]) / copyW : o.width;
    // A photo from a PDF / EPS has only its own pixels, however big the picture made from it (QA 26 Nov).
    if (typeof o.photoShare === 'number' && o.photoShare > 0 && o.photoShare < 1) px = Math.min(px, o.width * o.photoShare);
    return Math.round(px / widthIn);
  }

  /** The ready designs' full-size originals into the print (not their screen copies); stops with a message when one can't be loaded. */
  async function printSources() {
    if (!D.usePrintSources) return;
    try {
      await D.usePrintSources(canvas);
    } catch (e) {
      throw e && e.code === 'printSource' ? new Error(t('msg.printSource')) : e;
    }
  }
  async function toDataUrl(url) {
    const blob = await (await fetch(url)).blob();
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error(t('msg.badImage')));
      r.readAsDataURL(blob);
    });
  }
  async function blobifyImages(objects) {
    return Promise.all(objects.map(async (o) => {
      if (o.type === 'image' && typeof o.src === 'string' && o.src.startsWith('data:')) {
        const blob = await (await fetch(o.src)).blob();
        return { ...o, src: URL.createObjectURL(blob) };
      }
      return o;
    }));
  }
  const inlined = new Map();
  async function inlineImages(objects) {
    return Promise.all(objects.map(async (o) => {
      if (o.type === 'image' && typeof o.src === 'string' && o.src.startsWith('blob:')) {
        if (!inlined.has(o.src)) inlined.set(o.src, toDataUrl(o.src));
        return { ...o, src: await inlined.get(o.src) };
      }
      return o;
    }));
  }

  // ---------- Flyouts ----------
  function closeFlyouts() {
    document.querySelectorAll('.flyout').forEach((f) => { f.hidden = true; f.classList.remove('dock-default'); });
    document.querySelectorAll('.tool').forEach((x) => x.classList.remove('open'));
    syncDock();
  }
  /**
   * Computer (editor redesign stage 7): the chosen element's settings in a panel docked beside the tools (the right
   * column keeps the product and the order); a tool's list docks in the same place. The product moves over to make
   * room.
   */
  // (The panel's room is always kept on the computer, so choosing something never moves the product under the mouse:
  // with nothing chosen and no tool open it shows the Text list.)
  // (Booklets and other products with pages keep the earlier layout: their pages and page tabs need the room. QA 26 Nov.)
  const docked = () => DESK.matches && !(st.product && st.product.paged);
  /**
   * The phone's Back closes the open sheet (a tool's list, or the chosen element's settings) before it leaves the
   * editor (#141: Back on the Text sheet went to the product page). One step in the history while something is open.
   */
  // (The open step is kept on the function itself: syncDock can run before this part of the file has.)
  function syncBack() {
    if (!MOBILE.matches || !window.POD || !POD.backStep) return;
    const flyOpen = [...document.querySelectorAll('.flyout')].some((f) => !f.hidden && !f.classList.contains('dock-default'));
    // (The Product sheet, or the check sheet, open with nothing chosen counts too: #244.)
    let open = flyOpen || Boolean(st.sheet);
    try { open = open || Boolean(canvas.getActiveObject()); } catch (e) { return; } // (before the canvas is made)
    if (open && !syncBack.step) syncBack.step = POD.backStep(() => { syncBack.step = null; if (st.sheet) setSheet(null); closeFlyouts(); deselectAll(); });
    else if (!open && syncBack.step) { const done = syncBack.step; syncBack.step = null; done(); }
  }
  function syncDock() {
    syncBack();
    const dock = $('props-dock');
    if (!dock) return;
    const desk = docked();
    const chosen = Boolean(canvas.getActiveObject() || crop);
    const text = $('flyout-text');
    // (Another tool's list opened: the Text list shown by itself steps aside, it was drawn over Templates and Layers.)
    const other = [...document.querySelectorAll('.flyout')].some((f) => f !== text && !f.hidden);
    if (text && text.classList.contains('dock-default') && !text.hidden && ((desk && chosen) || other)) {
      text.hidden = true;
      text.classList.remove('dock-default');
      const b = document.querySelector('.tools .tool[data-flyout="text"]');
      if (b) b.classList.remove('open');
    }
    let flyOpen = [...document.querySelectorAll('.flyout')].some((f) => !f.hidden);
    // (Not before the product is drawn: the list shows every lettering style in its own font, 26 font files that held
    // up the product photo on the computer. Owner, 26 Nov.)
    if (desk && !chosen && !flyOpen && text && bootDone) {
      text.hidden = false;
      text.classList.add('dock-default');
      flyOpen = true;
    }
    if (!desk && text && text.classList.contains('dock-default')) { text.hidden = true; text.classList.remove('dock-default'); }
    dock.hidden = !(desk && chosen && !flyOpen);
    document.body.classList.toggle('dock-open', desk);
  }
  /** Computer or phone: the pieces that live in a different place on each are moved there. */
  // (Each piece goes back exactly where it was when the window gets narrower again: a mark is left in its place.)
  const deskSlots = {};
  function placeDesk() {
    const desk = DESK.matches;
    const dock = docked();
    const move = (id, to) => {
      const e = $(id);
      if (!e || !to || e.parentElement === to) return;
      if (!deskSlots[id]) { deskSlots[id] = document.createComment(id); e.before(deskSlots[id]); }
      to.appendChild(e);
    };
    const back = (id) => { const e = $(id); if (e && deskSlots[id] && deskSlots[id].nextSibling !== e) deskSlots[id].after(e); };
    // (Booklets: their layers stay in the right column, so the rail's Layers button is not shown.)
    document.body.classList.toggle('paged-ed', Boolean(st.product && st.product.paged));
    if (desk) {
      move('undo', $('ed-hist'));
      move('redo', $('ed-hist'));
      move('share-open', $('ed-acts'));
      move('preview-open', $('ed-acts'));
    } else ['undo', 'redo', 'share-open', 'preview-open'].forEach(back);
    if (dock) {
      move('preview-toggle', document.querySelector('.zoom-group'));
      move('sec-props', $('props-dock'));
      move('sec-layers', $('layers-dock'));
    } else {
      ['preview-toggle', 'sec-props', 'sec-layers'].forEach(back);
      placeProps(propsFor); // (the chosen element's settings above the product again)
    }
    syncDock();
  }
  let templatesRendered = false;
  function openFlyout(name) {
    const btn = document.querySelector(`.tools .tool[data-flyout="${name}"]`);
    const fly = $('flyout-' + name);
    if (!fly) return;
    closeFlyouts();
    fly.hidden = false;
    if (btn) btn.classList.add('open');
    syncDock();
  }
  document.querySelectorAll('.tool[data-flyout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.flyout === 'text' && MOBILE.matches && !crop && $('flyout-text').hidden) { closeFlyouts(); quickText(); return; }
      const fly = $('flyout-' + btn.dataset.flyout);
      // (The Text list shown by itself on the computer: a click on Text keeps it, now as the customer's choice.)
      if (fly.classList.contains('dock-default')) { fly.classList.remove('dock-default'); btn.classList.add('open'); return; }
      const open = fly.hidden;
      closeFlyouts();
      fly.hidden = !open;
      btn.classList.toggle('open', open);
      syncDock();
      if (open && btn.dataset.flyout === 'templates' && !templatesRendered) {
        templatesRendered = true;
        renderTemplates();
      }
    });
  });
  canvas.on('mouse:down', closeFlyouts);
  document.querySelectorAll('[data-proxy-clear]').forEach((b) => b.addEventListener('click', () => $('clear-side').click()));
  DESK.addEventListener('change', placeDesk);
  document.querySelectorAll('.flyout .fly-close').forEach((b) => b.addEventListener('click', closeFlyouts));
  // Phones (editor redesign stage 4): the rarer tools in one "More" list, each with a line saying what it does.
  if ($('flyout-more')) {
    const moreTool = document.querySelector('.tool[data-flyout="more"]');
    if (moreTool) moreTool.addEventListener('click', () => {
      const rows = (k) => $('flyout-more').querySelector(`[data-more="${k}"]`);
      const ai = document.querySelector('.tool[data-flyout="ai"]');
      rows('ai').hidden = !ai || ai.hidden;
      rows('names').hidden = !$('tool-names') || $('tool-names').hidden;
      rows('place').hidden = !$('place-field') || $('place-field').hidden;
    });
    $('flyout-more').addEventListener('click', (e) => {
      const row = e.target.closest('[data-more]');
      if (!row) return;
      const k = row.dataset.more;
      closeFlyouts();
      if (k === 'names') return $('tool-names').click();
      if (k === 'layers' || k === 'place') {
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        setSheet('product');
        requestAnimationFrame(() => revealInPanel($(k === 'layers' ? 'sec-layers' : 'place-field'), { smooth: false }));
        return;
      }
      const tool = document.querySelector(`.tools .tool[data-flyout="${k}"]`);
      if (tool) tool.click();
    });
  }

  // ---------- Stickers ----------
  const SK = window.POD_STICKERS;
  let stickerCat = 'all';
  function renderStickers() {
    const { categories, stickers } = SK.forProduct(st.product);
    if (stickerCat !== 'all' && !categories.some((c) => c.id === stickerCat)) stickerCat = 'all';
    $('sticker-cats').innerHTML = [{ id: 'all', name: null }, ...categories]
      .map((c) => `<button class="chip ${c.id === stickerCat ? 'active' : ''}" data-scat="${c.id}">${esc(c.name ? tr(c.name) : t('cat.all'))}</button>`).join('');
    $('sticker-grid').innerHTML = stickers.filter((s) => stickerCat === 'all' || s.cat === stickerCat)
      .map((s) => `<button class="sticker-btn" data-sticker="${s.id}" title="${esc(tr(s.name))}" aria-label="${esc(tr(s.name))}"><img alt="" loading="lazy" src="${SK.thumbUrl(s)}"></button>`).join('');
  }
  $('sticker-cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scat]');
    if (!b) return;
    stickerCat = b.dataset.scat;
    renderStickers();
  });
  $('sticker-grid').addEventListener('click', serial(async (e) => {
    const b = e.target.closest('[data-sticker]');
    if (!b) return;
    const obj = await SK.makeSticker(SK.STICKERS.find((x) => x.id === b.dataset.sticker));
    const a = area();
    obj.scale(Math.min((a.w * 0.42) / obj.width, (a.h * 0.42) / obj.height));
    addObject(obj);
  }));

  // ---------- Library: search icons, stickers and templates (Arabic or English) ----------
  const lib = { type: 'all', q: '', page: 0, items: [], token: 0, designs: null };
  const libSvg = (it, color) => {
    const body = color ? it.body.replace(/currentColor/g, color) : it.body;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${it.w} ${it.h}" width="${it.w * 8}" height="${it.h * 8}">${body}</svg>`;
  };
  const libThumb = (it) => `<button type="button" class="sticker-btn lib-item" data-lib="${esc(it.id)}" title="${esc(it.id.split(':')[1].replace(/-/g, ' '))}"><img alt="" loading="lazy" src="${POD.svgDataUrl(libSvg(it, it.kind === 'icon' ? '#16181d' : null))}"></button>`;
  const LIB_RECENT = 'pod-lib-recent';
  const libRecent = () => { try { return JSON.parse(localStorage.getItem(LIB_RECENT) || '[]'); } catch (e) { return []; } };
  function rememberLib(it) {
    try { localStorage.setItem(LIB_RECENT, JSON.stringify([it, ...libRecent().filter((x) => x.id !== it.id)].slice(0, 12))); } catch (e) { /* private mode */ }
  }
  /** Templates and ready designs whose names match (searched here, they are few). */
  async function libTemplates(q) {
    if (!lib.designs) lib.designs = await POD.api('/api/library?for=editor').then((r) => r.designs).catch(() => []);
    const norm = (x) => String(x || '').toLowerCase().replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const words = norm(q).split(/\s+/).filter(Boolean);
    const hit = (names) => !words.length || words.every((w) => names.some((n) => norm(n).includes(w)));
    const tpls = D.TEMPLATES.filter((x) => tools().basics !== false && hit([x.name.en, x.name.ar])).map((x) => ({ kind: 'tpl', id: 'tpl:' + x.id, tpl: x, name: x.name }));
    const ready = lib.designs.filter((d) => POD.designFor(d, st.product) && hit([d.name.en, d.name.ar, d.category])).map((d) => ({ kind: 'ready', id: 'lib:' + d.id, design: d, name: d.name }));
    return [...ready, ...tpls];
  }
  async function libSearch(more) {
    const my = ++lib.token;
    if (!more) {
      lib.page = 0;
      lib.items = [];
      $('lib-grid').innerHTML = '<div class="pv-loading" style="grid-column:1/-1"><div class="spinner"></div></div>';
    }
    const recent = libRecent().filter((x) => !engraveOnly() || x.kind !== 'sticker');
    $('lib-recent-box').hidden = Boolean(lib.q) || lib.type === 'template' || !recent.length;
    if (!$('lib-recent-box').hidden) $('lib-recent').innerHTML = recent.map(libThumb).join('');
    try {
      if (lib.type === 'template') {
        const list = await libTemplates(lib.q);
        if (my !== lib.token) return;
        $('lib-status').textContent = list.length ? '' : t('lib.none');
        $('lib-grid').innerHTML = list.map((x) => `<button type="button" class="sticker-btn lib-tpl" data-libtpl="${esc(x.id)}" title="${esc(tr(x.name))}"><img alt="" data-tplthumb="${esc(x.id)}"><span>${esc(tr(x.name))}</span></button>`).join('');
        lib.tplList = list;
        for (const x of list) {
          const img = $('lib-grid').querySelector(`[data-tplthumb="${CSS.escape(x.id)}"]`);
          if (!img) continue;
          if (x.kind === 'ready' && x.design.kind !== 'template') lazyThumb(img, { preview: x.design.preview });
          else lazyThumb(img, { tpl: x.kind === 'tpl' ? x.tpl : { id: x.design.id, items: x.design.items, aspect: x.design.aspect }, bg: x.kind === 'tpl' ? '#ffffff' : thumbBg({ design: x.design, bg: colourHex(x.design.product, x.design.color) }) });
        }
        $('lib-more').hidden = true;
        return;
      }
      const r = await POD.api(`/api/assets/search?q=${encodeURIComponent(lib.q)}&type=${engraveOnly() && lib.type === 'all' ? 'icon' : lib.type}&page=${lib.page}`);
      if (my !== lib.token) return;
      lib.items.push(...r.items);
      $('lib-status').textContent = !lib.items.length ? t('lib.none') : lib.q ? POD.plural('lib.count', r.total) : t('lib.popular');
      $('lib-grid').innerHTML = lib.items.map(libThumb).join('');
      $('lib-more').hidden = !r.more;
    } catch (e) {
      if (my === lib.token) $('lib-grid').innerHTML = `<p class="small muted" style="grid-column:1/-1">${esc(e.message)}</p>`;
    }
  }
  let libTimer = null;
  $('lib-q').addEventListener('input', () => {
    clearTimeout(libTimer);
    libTimer = setTimeout(() => {
      lib.q = $('lib-q').value.trim();
      libSearch(false);
    }, 250);
  });
  $('lib-types').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ltype]');
    if (!b || b.dataset.ltype === lib.type) return;
    lib.type = b.dataset.ltype;
    document.querySelectorAll('#lib-types [data-ltype]').forEach((x) => x.classList.toggle('active', x === b));
    libSearch(false);
  });
  $('lib-more').addEventListener('click', () => {
    lib.page++;
    libSearch(true);
  });
  /** Put an icon (in the product's ink colour) or a colourful sticker on the design. */
  async function addLibItem(it) {
    const svg = libSvg(it, it.kind === 'icon' ? inkFor(surfaceHex()) : null);
    const obj = await new Promise((resolve) => fabric.loadSVGFromString(svg, (objects, options) => resolve(fabric.util.groupSVGElements(objects, options))));
    obj.set({ name: (it.kind === 'icon' ? 'icon:' : 'sticker:') + it.id.split(':')[1] });
    const a = area();
    obj.scale(Math.min((a.w * 0.4) / obj.width, (a.h * 0.4) / obj.height));
    addObject(obj);
    rememberLib(it);
  }
  const libClick = serial(async (e) => {
    const b = e.target.closest('[data-lib]');
    if (b) {
      const it = lib.items.find((x) => x.id === b.dataset.lib) || libRecent().find((x) => x.id === b.dataset.lib);
      if (it) await addLibItem(it);
      return;
    }
    const tb = e.target.closest('[data-libtpl]');
    if (!tb || !lib.tplList) return;
    const x = lib.tplList.find((y) => y.id === tb.dataset.libtpl);
    if (!x) return;
    if (x.kind === 'tpl') return addTemplate(x.tpl);
    const full = await POD.api('/api/library/' + encodeURIComponent(x.design.id));
    if (full.kind === 'template') return addTemplate({ id: full.id, items: full.items, aspect: full.aspect }, groundFor(x.design));
    await addReadyObjects(full);
  });
  $('lib-grid').addEventListener('click', libClick);
  $('lib-recent').addEventListener('click', libClick);
  let libStarted = false;
  document.querySelector('.tool[data-flyout="library"]').addEventListener('click', () => {
    if (!libStarted) {
      libStarted = true;
      libSearch(false);
    }
    setTimeout(() => $('lib-q').focus(), 50);
  });

  // ---------- Phone layout: slide-up panel ----------
  function syncSheetTitle() {
    if (typeof renderElBar === 'function') renderElBar();
    if (typeof syncDock === 'function') syncDock();
    if (st.sheet) $('sheet-title').textContent = st.sheet === 'product' ? t('sheet.product') : st.sheet === 'check' ? t('check.title') : $('props-title').textContent;
  }
  function setSheet(mode) {
    // (#340 F4, part 1: right after the product sheet closes, with finishes on and none used yet, the line «دوس تشطيبات…» is shown once; it goes
    // when she opens the layer or picks something.)
    if (st.sheet === 'product' && !mode && typeof glossCfg === 'function') { const G = glossCfg(); st.glossPrintNote = Boolean(G && G.on && glossPillShown() && !st.glossLayer && !glossAny()); }
    st.sheet = mode;
    document.body.classList.toggle('sheet-props', mode === 'props');
    document.body.classList.toggle('sheet-product', mode === 'product');
    document.body.classList.toggle('sheet-check', mode === 'check');
    if (typeof renderElBar === 'function') renderElBar();
    document.querySelectorAll('[data-sheet]').forEach((b) => b.classList.toggle('open', b.dataset.sheet === mode));
    syncSheetTitle();
    syncBack();
    renderGlossNote(); // (#306: the line under the pill comes when the sheet closes, goes when one opens)
    renderGlossMeter(); // (#306 B2: the meter moves into the check sheet, or back to the stage's foot)
    // (A lantern's plaque close-up is for the whole screen: the sheet's own view of the design area takes over, QA #99.)
    if (mode && st.closeUp) { if (Math.abs(st.zoom - st.closeUp) < 0.01) st.zoom = 1; st.closeUp = null; }
    requestAnimationFrame(() => {
      fit();
      if (!mode) syncPlaque();
      // Switched to Embroidery (or back) with the Product sheet open: the zoom was worked out for the small design area
      // above the sheet; with the sheet closed, it is zoomed to the print area again (QA 26 Nov: a phone showed the
      // whole polo with a 1 cm embroidery box).
      if (!mode && st.refocusAfterSheet) {
        st.refocusAfterSheet = false;
        st.zoom = 1;
        fit();
        autoFocusPrint();
      }
      renderFloatBar();
    });
  }
  document.querySelectorAll('[data-sheet]').forEach((b) => b.addEventListener('click', () => {
    closeFlyouts();
    if (st.sheet === b.dataset.sheet) return setSheet(null);
    cancelCrop();
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    setSheet(b.dataset.sheet);
  }));
  // Closing the settings keeps the element selected, with its floating bar.
  $('sheet-close').addEventListener('click', () => {
    if (st.sheet === 'props') cancelCrop();
    setSheet(null);
  });
  MOBILE.addEventListener('change', () => setSheet(null));

  // Two-finger pinch zooms and pans the view.
  const stageEl = $('stage');
  let pinch = null;
  const tDist = (tt) => Math.hypot(tt[0].clientX - tt[1].clientX, tt[0].clientY - tt[1].clientY);
  const tMid = (tt) => ({ x: (tt[0].clientX + tt[1].clientX) / 2, y: (tt[0].clientY + tt[1].clientY) / 2 });
  stageEl.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2) return;
    // Remember which spot of the product is under the fingers, as a share of the
    // canvas, so zooming keeps that spot under them instead of drifting away.
    const m0 = tMid(e.touches);
    const r0 = canvas.wrapperEl.getBoundingClientRect();
    pinch = {
      d: Math.max(10, tDist(e.touches)), z: st.zoom,
      fx: Math.min(1, Math.max(0, (m0.x - r0.left) / (r0.width || 1))),
      fy: Math.min(1, Math.max(0, (m0.y - r0.top) / (r0.height || 1))),
    };
    e.preventDefault();
    e.stopPropagation();
    // The first finger reached the canvas a moment earlier: undo whatever it started.
    canvas._currentTransform = null;
    const recent = lastCleared && Date.now() - lastCleared.at < 400 ? lastCleared.objs.filter((o) => canvas.contains(o)) : [];
    if (recent.length && !canvas.getActiveObject()) {
      if (lastCleared.sheet === 'props') st.openSheetOnSelect = true;
      canvas.setActiveObject(recent.length === 1 ? recent[0] : new fabric.ActiveSelection(recent, { canvas }));
    }
    canvas.requestRenderAll();
  }, { passive: false, capture: true });
  stageEl.addEventListener('touchmove', (e) => {
    if (!pinch) return;
    // Keep the canvas out of it until every finger has lifted, so the selection survives.
    e.preventDefault();
    e.stopPropagation();
    if (e.touches.length !== 2) return;
    st.closeUp = null; // (#340 part 8: a pinch makes the zoom hers; the close-up does not move it again until she is back at the whole sheet)
    setZoom(pinch.z * (tDist(e.touches) / pinch.d));
    const m = tMid(e.touches);
    const r = canvas.wrapperEl.getBoundingClientRect();
    stageEl.scrollLeft += r.left + pinch.fx * r.width - m.x;
    stageEl.scrollTop += r.top + pinch.fy * r.height - m.y;
  }, { passive: false, capture: true });
  const endPinch = (e) => {
    if (!pinch) return;
    e.stopPropagation();
    if (e.touches.length === 0) { pinch = null; fingerDown = false; } // (the pinch swallows the finger's mouse-up, so the "finger down" of the close-up would stay on)
  };
  // Ctrl/⌘ + mouse wheel (and a trackpad pinch, which sends the same): zoom on the spot under the pointer.
  stageEl.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r0 = canvas.wrapperEl.getBoundingClientRect();
    const fx = (e.clientX - r0.left) / (r0.width || 1);
    const fy = (e.clientY - r0.top) / (r0.height || 1);
    st.closeUp = null;
    setZoom(st.zoom * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006));
    const r = canvas.wrapperEl.getBoundingClientRect();
    stageEl.scrollLeft += r.left + fx * r.width - e.clientX;
    stageEl.scrollTop += r.top + fy * r.height - e.clientY;
  }, { passive: false });
  stageEl.addEventListener('touchend', endPinch, { capture: true });
  stageEl.addEventListener('touchcancel', endPinch, { capture: true });

  // ---------- Object actions ----------
  const active = () => canvas.getActiveObject();
  function removeSelected() {
    const objs = canvas.getActiveObjects();
    if (!objs.length) return;
    st.silent = true;
    canvas.discardActiveObject();
    objs.forEach((o) => canvas.remove(o));
    st.silent = false;
    commit();
    renderProps();
  }
  function duplicateSelected() {
    const o = active();
    if (!o || o.type === 'activeSelection') return;
    o.clone((cl) => {
      cl.set({ left: o.left + 14, top: o.top + 14 });
      canvas.add(cl);
      canvas.setActiveObject(cl);
      canvas.requestRenderAll();
    }, EXTRA_PROPS);
  }
  function centerSelected(axis) {
    const o = active();
    if (!o) return;
    const a = area();
    const c = o.getCenterPoint();
    const target = new fabric.Point(axis === 'v' ? c.x : a.x + a.w / 2, axis === 'h' ? c.y : a.y + a.h / 2);
    o.setPositionByOrigin(target, 'center', 'center');
    o.setCoords();
    canvas.requestRenderAll();
    commit();
  }
  function fitToArea(o) {
    const a = area();
    o.set({ angle: 0 });
    o.scale(Math.min(a.w / o.width, a.h / o.height));
    o.setPositionByOrigin(new fabric.Point(a.x + a.w / 2, a.y + a.h / 2), 'center', 'center');
    o.setCoords();
    canvas.requestRenderAll();
    commit();
    updateQuality();
  }
  function layer(dir) {
    const o = active();
    if (!o) return;
    ({ up: () => canvas.bringForward(o), down: () => canvas.sendBackwards(o), top: () => canvas.bringToFront(o), bottom: () => canvas.sendToBack(o) })[dir]();
    canvas.requestRenderAll();
    commit();
  }
  function setLocked(o, locked) {
    if (fixedPiece(o)) return;
    o.set({ selectable: !locked, evented: !locked });
    if (locked && canvas.getActiveObjects().includes(o)) canvas.discardActiveObject();
    canvas.requestRenderAll();
    commit();
    renderLayers();
  }

  // ---------- Layout: exact size in cm, alignment, distribution, groups ----------
  const unitsPerCm = () => rects().u / 2.54;
  function boxOf(o) {
    o.setCoords();
    return o.getBoundingRect(true, true);
  }
  /** Keep proportions: by default for text, photos, stickers and groups; shapes can stretch. */
  const ratioLocked = (o) => (typeof o.lockRatio === 'boolean' ? o.lockRatio : isText(o) || o.type === 'image' || o.type === 'group' || isSticker(o));
  function applyRatioLock(o) {
    if (!o || o.type === 'activeSelection' || !o.setControlsVisibility) return;
    const free = !ratioLocked(o);
    o.setControlsVisibility({ ml: free, mr: free, mt: free, mb: free });
  }
  function sizeCm(o) {
    const u = unitsPerCm();
    const r = boxOf(o);
    const a = area();
    return { w: o.getScaledWidth() / u, h: o.getScaledHeight() / u, x: (r.left - a.x) / u, y: (r.top - a.y) / u };
  }
  function setSizeCm(o, dim, cm) {
    const u = unitsPerCm();
    const c = o.getCenterPoint();
    const target = Math.max(0.2, cm) * u;
    // The measured size includes outlines, so correct the scale until it matches.
    for (let i = 0; i < 3; i++) {
      const now = dim === 'w' ? o.getScaledWidth() : o.getScaledHeight();
      if (!now || Math.abs(now - target) < 0.01) break;
      const k = target / now;
      if (dim === 'w') o.set(ratioLocked(o) ? { scaleX: o.scaleX * k, scaleY: o.scaleY * k } : { scaleX: o.scaleX * k });
      else o.set(ratioLocked(o) ? { scaleX: o.scaleX * k, scaleY: o.scaleY * k } : { scaleY: o.scaleY * k });
    }
    o.setPositionByOrigin(c, 'center', 'center');
    o.setCoords();
  }
  function setPosCm(o, axis, cm) {
    const u = unitsPerCm();
    const r = boxOf(o);
    const a = area();
    if (axis === 'x') o.set({ left: o.left + (a.x + cm * u - r.left) });
    else o.set({ top: o.top + (a.y + cm * u - r.top) });
    o.setCoords();
  }
  /** Run fn on the loose objects of the selection, then select them again. */
  function onSelectedObjects(fn) {
    const sel = active();
    if (!sel) return;
    const objs = canvas.getActiveObjects();
    const multi = sel.type === 'activeSelection';
    st.reselecting = true;
    if (multi) canvas.discardActiveObject();
    fn(objs);
    objs.forEach((o) => o.setCoords());
    if (multi) canvas.setActiveObject(new fabric.ActiveSelection(objs, { canvas }));
    st.reselecting = false;
    canvas.requestRenderAll();
    commit();
    renderProps();
    renderFloatBar();
  }
  function unionBox(objs) {
    const rs = objs.map(boxOf);
    const left = Math.min(...rs.map((r) => r.left));
    const top = Math.min(...rs.map((r) => r.top));
    return { left, top, width: Math.max(...rs.map((r) => r.left + r.width)) - left, height: Math.max(...rs.map((r) => r.top + r.height)) - top };
  }
  /** Align to the selection's own box (several elements) or to the print area (one element). */
  function alignSelected(how) {
    onSelectedObjects((objs) => {
      const a = area();
      const box = objs.length > 1 ? unionBox(objs) : { left: a.x, top: a.y, width: a.w, height: a.h };
      for (const o of objs) {
        const r = boxOf(o);
        let dx = 0;
        let dy = 0;
        if (how === 'left') dx = box.left - r.left;
        if (how === 'right') dx = box.left + box.width - (r.left + r.width);
        if (how === 'hcenter') dx = box.left + box.width / 2 - (r.left + r.width / 2);
        if (how === 'top') dy = box.top - r.top;
        if (how === 'bottom') dy = box.top + box.height - (r.top + r.height);
        if (how === 'vcenter') dy = box.top + box.height / 2 - (r.top + r.height / 2);
        o.set({ left: o.left + dx, top: o.top + dy });
      }
    });
  }
  /** Equal gaps between three or more elements. */
  function distributeSelected(axis) {
    onSelectedObjects((objs) => {
      if (objs.length < 3) return;
      const k = axis === 'h' ? ['left', 'width'] : ['top', 'height'];
      const items = objs.map((o) => ({ o, r: boxOf(o) })).sort((p, q) => p.r[k[0]] - q.r[k[0]]);
      const first = items[0].r;
      const last = items[items.length - 1].r;
      const total = items.reduce((sum, it) => sum + it.r[k[1]], 0);
      const gap = (last[k[0]] + last[k[1]] - first[k[0]] - total) / (items.length - 1);
      let pos = first[k[0]] + first[k[1]] + gap;
      for (const it of items.slice(1, -1)) {
        const d = pos - it.r[k[0]];
        it.o.set(axis === 'h' ? { left: it.o.left + d } : { top: it.o.top + d });
        pos += it.r[k[1]] + gap;
      }
    });
  }
  // Group / Ungroup are one step in Undo: the pieces taken off and put back one by one each made a step of their own
  // (the first Undo did nothing, the next emptied the side), and some with positions taken inside the selection
  // before it was selected (Undo after Ungroup put the texts in the corner). QA 25 Nov.
  /**
   * Everything on this side that can be picked (the background and locked parts stay where they are), as one
   * selection: on a phone a box can't be dragged round several things, and a tap picks one (Management, 30 Nov: "I
   * need to resize the whole block"). On a computer, Ctrl/⌘ + A does the same.
   */
  const pickable = () => canvas.getObjects().filter((o) => o.selectable !== false && o.evented !== false && o.visible !== false && o.name !== 'Background' && o.name !== '__cropper' && !o.excludeFromExport);
  function selectEverything() {
    const objs = pickable();
    if (!objs.length) return;
    st.reselecting = true;
    canvas.discardActiveObject();
    st.reselecting = false;
    canvas.setActiveObject(objs.length === 1 ? objs[0] : new fabric.ActiveSelection(objs, { canvas }));
    canvas.requestRenderAll();
    renderProps();
    renderLayers();
    renderFloatBar();
  }
  function groupSelected() {
    const sel = active();
    if (!sel || sel.type !== 'activeSelection' || vecSide()) return;
    st.reselecting = true;
    st.silent = true;
    const g = sel.toGroup();
    st.reselecting = false;
    g.set({ lockRatio: true });
    applyClips();
    applyRatioLock(g);
    canvas.setActiveObject(g);
    st.silent = false;
    canvas.requestRenderAll();
    commit();
    renderProps();
    renderLayers();
    renderFloatBar();
  }
  function ungroupSelected() {
    const g = active();
    if (!g || g.type !== 'group' || isSticker(g)) return;
    st.reselecting = true;
    st.silent = true;
    const sel = g.toActiveSelection();
    st.reselecting = false;
    sel.getObjects().forEach(applyRatioLock);
    applyClips();
    canvas.setActiveObject(sel);
    st.silent = false;
    canvas.requestRenderAll();
    commit();
    renderProps();
    renderLayers();
    renderFloatBar();
  }
  const ALIGN_ICONS = {
    left: '<path d="M4 3v18M8 7h12M8 15h7" />',
    hcenter: '<path d="M12 3v18M6 7h12M8.5 15h7" />',
    right: '<path d="M20 3v18M4 7h12M9 15h7" />',
    top: '<path d="M3 4h18M7 8v12M15 8v7" />',
    vcenter: '<path d="M3 12h18M7 6v12M15 8.5v7" />',
    bottom: '<path d="M3 20h18M7 4v12M15 9v7" />',
    dh: '<path d="M4 4v16M20 4v16M10 8h4v8h-4z" />',
    dv: '<path d="M4 4h16M4 20h16M8 10h8v4H8z" />',
  };
  const alignIcon = (k) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${ALIGN_ICONS[k]}</svg>`;
  function alignButtons(multi) {
    const b = (k, title) => `<button class="btn btn-sm btn-icon" data-align-to="${k}" title="${esc(t(title))}" aria-label="${esc(t(title))}">${alignIcon(k)}</button>`;
    return `<div class="align-row" dir="ltr">
      ${b('left', 'align.left')}${b('hcenter', 'align.hcenter')}${b('right', 'align.right')}
      ${b('top', 'align.top')}${b('vcenter', 'align.vcenter')}${b('bottom', 'align.bottom')}
    </div>
    <p class="muted small" style="margin:4px 0 0">${esc(t(multi ? 'align.toSelection' : 'align.toArea'))}</p>`;
  }
  /** The size and place boxes after one of them changed (the one being typed in is left alone). */
  function refreshCmBoxes(o, changed) {
    const z = sizeCm(o);
    const f = (v) => (Math.round(v * 10) / 10).toString();
    for (const [id, v] of [['p-wcm', z.w], ['p-hcm', z.h], ['p-xcm', z.x], ['p-ycm', z.y]]) {
      const el = $(id);
      if (el && v != null && !(el === document.activeElement && el !== changed)) el.value = f(v);
    }
  }
  function sizeGroup(o) {
    const z = sizeCm(o);
    const f = (v) => (Math.round(v * 10) / 10).toString();
    return group('size', t('grp.size'), `
      <div class="field grid-2">
        <div><label for="p-wcm">${esc(t('size.width'))}</label><input type="text" class="num-in" data-step="0.1" data-min="0.2" id="p-wcm" value="${f(z.w)}" inputmode="decimal" autocomplete="off"></div>
        <div><label for="p-hcm">${esc(t('size.height'))}</label><input type="text" class="num-in" data-step="0.1" data-min="0.2" id="p-hcm" value="${f(z.h)}" inputmode="decimal" autocomplete="off"></div>
      </div>
      <div class="field"><label class="check"><input type="checkbox" id="p-ratio" ${ratioLocked(o) ? 'checked' : ''}> ${esc(t('size.lockRatio'))}</label></div>
      <div class="field grid-2">
        <div><label for="p-xcm">${esc(t('size.x'))}</label><input type="text" class="num-in" data-step="0.1" id="p-xcm" value="${f(z.x)}" inputmode="decimal" autocomplete="off"></div>
        <div><label for="p-ycm">${esc(t('size.y'))}</label><input type="text" class="num-in" data-step="0.1" id="p-ycm" value="${f(z.y)}" inputmode="decimal" autocomplete="off"></div>
      </div>
      <div class="field">${alignButtons(false)}</div>`);
  }

  // ---------- Floating bar next to the selection ----------
  const FB = {
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    style: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="10" r="1.3" fill="currentColor"/><path d="M12 21a3 3 0 0 1 0-6h2"/>',
    dup: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    all: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    group: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M11 7h6v6M7 11v6h6"/>',
    ungroup: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
  };
  const fbIcon = (k) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${FB[k]}</svg>`;
  // ---------- Phones: the selected element's own tools and one short strip (editor redesign stage 6) ----------
  const EL = { tool: null };
  const elSvg = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const EL_ICON = {
    font: elSvg('<path d="M4 20 10 4h1l6 16M6.5 14h8"/><path d="M17 20h4"/>'),
    size: elSvg('<path d="M3 7V5h11v2M8.5 5v14M6 19h5"/><path d="M15 13v-1h6v1M18 12v7M16.5 19h3"/>'),
    colour: elSvg('<circle cx="12" cy="12" r="8" fill="currentColor" stroke="none"/>'),
    fx: elSvg('<path d="m4 20 10-10M14 4v2M14 10v2M10 6H8M20 6h-2M17 3l-1 1M11 3l1 1M17 9l-1-1"/>'),
    format: elSvg('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'),
    crop: elSvg('<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>'),
    shape: elSvg('<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>'),
    removebg: elSvg('<path d="M4 4h4M16 4h4M4 20h4M16 20h4M4 4v4M20 4v4M4 16v4M20 16v4"/><circle cx="12" cy="11" r="3"/><path d="M7 18c1-2.5 3-3.5 5-3.5s4 1 5 3.5"/>'),
    swap: elSvg('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
    more: elSvg('<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'),
  };
  function elItems(o) {
    // (#340 F7a, Management's rule 5 Dec 2026: no ink on the black card: its colour and text-style buttons are not offered; font, size, bold,
    // italic, alignment, spacing and "more" stay.)
    const items = elItemsAll(o);
    return finBlackCard() ? items.filter((k) => k !== 'colour' && k !== 'fx') : items;
  }
  function elItemsAll(o) {
    if (isText(o)) return ['done', 'font', 'size', 'colour', 'fx', 'format', 'more'];
    if (o.type === 'image') return ['done', 'crop', 'shape', 'removebg', 'more'];
    // A ready design's drawing (one colour): recolour it all at once, or change it for another of its pack (owner, 28 Nov).
    if (o.type === 'group' && (canColourArt(o) || canSwapArt(o))) return ['done', ...(canColourArt(o) ? ['colour'] : []), ...(canSwapArt(o) ? ['swap'] : []), 'more'];
    if (o.type === 'activeSelection' || o.type === 'group' || isSticker(o) || laser()) return ['done', 'more'];
    return ['done', 'colour', 'more'];
  }
  const EL_WORD = { font: 'el.font', size: 'el.size', colour: 'el.colour', fx: 'el.fx', format: 'el.format', crop: 'props.crop', shape: 'props.photoShape', removebg: 'el.removeBg', swap: 'el.swapArt', more: 'more.tool' };
  function renderElBar() {
    const bar = $('el-bar');
    const strip = $('el-strip');
    if (!bar || !strip) return;
    const o = active();
    // Cropping a photo: Cancel, Free / Square and Apply in the same place (QA 26 Nov: the photo bar's Crop left no way
    // out on a phone).
    if (MOBILE.matches && crop && st.sheet !== 'props') {
      document.body.classList.add('el-on');
      bar.hidden = false;
      strip.hidden = true;
      strip.innerHTML = '';
      syncFinishRowOpen();
      bar.innerHTML = `<button type="button" class="el-done" data-el="crop-cancel">${esc(t('props.cropCancel'))}</button>`
        + ['free', 'square'].map((k) => `<button type="button" class="el-btn${(k === 'square') === Boolean(crop.square) ? ' active' : ''}" data-el="crop-${k}" aria-pressed="${(k === 'square') === Boolean(crop.square)}"><span>${esc(t(k === 'free' ? 'props.cropFree' : 'props.cropSquare'))}</span></button>`).join('')
        + `<button type="button" class="el-done el-apply" data-el="crop-apply">${esc(t('props.cropApply'))}</button>`;
      return;
    }
    const on = Boolean(MOBILE.matches && o && !crop && !st.preview && !st.exporting && st.sheet !== 'product' && st.sheet !== 'check');
    document.body.classList.toggle('el-on', on);
    bar.hidden = !on;
    if (!on) { strip.hidden = true; strip.innerHTML = ''; EL.tool = null; syncFinishRowOpen(); return; }
    const items = elItems(o);
    if (!items.includes(EL.tool)) EL.tool = null;
    bar.innerHTML = items.map((k) => (k === 'done'
      ? `<button type="button" class="el-done" data-el="done">${esc(t('el.done'))}</button>`
      : `<button type="button" class="el-btn${EL.tool === k || (k === 'more' && st.sheet === 'props') ? ' active' : ''}" data-el="${k}" aria-pressed="${EL.tool === k || (k === 'more' && st.sheet === 'props')}"${k === 'colour' ? ` style="--dot:${esc(typeof o.fill === 'string' && o.fill !== 'transparent' ? o.fill : '#16181d')}"` : ''}>${EL_ICON[k]}<span>${esc(t(EL_WORD[k]))}</span></button>`)).join('');
    renderStrip(o);
  }
  function renderStrip(o) {
    const strip = $('el-strip');
    if (!strip) return;
    // (#340 F5: on the Finishes layer the finish cards sit at the top of this strip, under the element bar, whatever tool is open (and
    // alone when none is); #306's tick row is gone.)
    let gl = st.sheet === 'props' ? '' : finishCardsHtml(o);
    // (#340 F7b, f35 and f36: on the black card the strip starts with `black.noInk`, above the title; on a computer the properties panel starts with it)
    if (gl && finBlackCard()) gl = `<p class="black-noink" role="note">${esc(t('black.noInk'))}</p>${gl}`;
    if (!EL.tool || st.sheet === 'props') {
      strip.hidden = !gl;
      strip.innerHTML = gl;
      syncFinishRowOpen();
      return;
    }
    let html = '';
    if (EL.tool === 'font') {
      const arabic = D.ARABIC_RE.test(o.text);
      const word = String(o.text || '').trim().split(/\s+/)[0].slice(0, 8) || (arabic ? 'أبجد' : 'Abc');
      const list = arabic ? [...D.FONTS.arabic, ...D.FONTS.english] : [...D.FONTS.english, ...D.FONTS.arabic];
      html = `<div class="strip-scroll">${list.map((f) => `<button type="button" class="font-card${f === o.fontFamily ? ' active' : ''}" data-font="${esc(f)}" aria-pressed="${f === o.fontFamily}" aria-label="${esc(f)}"><span style="font-family:'${esc(f)}'">${esc(word)}</span><small>${esc(f)}</small></button>`).join('')}</div>`;
    } else if (EL.tool === 'size') {
      const v = Math.round(o.fontSize);
      html = `<div class="strip-row strip-size"><input type="range" data-strip-size min="8" max="300" step="1" value="${v}" aria-label="${esc(t('props.size'))}"><div class="num-step" dir="ltr"><button type="button" class="btn btn-sm" data-strip-step="-2" aria-label="${esc(t('props.less'))}">${ICON.minus}</button><span class="strip-num" aria-live="polite">${esc(POD.num(v))}</span><button type="button" class="btn btn-sm" data-strip-step="2" aria-label="${esc(t('props.more'))}">${ICON.plus}</button></div></div>`;
    } else if (EL.tool === 'colour') {
      const now = o.type === 'group' ? artColourOf(o) : typeof o.fill === 'string' ? toHex(o.fill) : '';
      html = `<div class="strip-scroll strip-dots">${PALETTE.map((c) => `<button type="button" class="pal${now === c ? ' active' : ''}" data-pal="fill" data-c="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${now === c}"></button>`).join('')}<button type="button" class="strip-more" data-el="more-colours" aria-label="${esc(t('el.moreColours'))}">${ICON.plus}</button></div>`;
    } else if (EL.tool === 'fx') {
      const sample = D.ARABIC_RE.test(o.text) ? 'أبج' : 'Abc';
      const off = finTextFoil(o); // (#340 part 7: under a foil the styles do not show; the row is greyed and says why)
      html = `<div class="strip-scroll${off ? ' finish-fx-off' : ''}">${TEXT_FX.map((id) => `<button type="button" class="fx-chip${!off && (o.textFx || 'none') === id ? ' active' : ''}" data-fx="${id}" aria-pressed="${!off && (o.textFx || 'none') === id}"${off ? ' aria-disabled="true"' : ''}><span class="fx-sample fx-${id}" style="font-family:'${esc(o.fontFamily)}'">${sample}</span><small>${esc(fxName(id))}</small></button>`).join('')}</div>${off ? `<p class="gloss-why finish-fx-note">${esc(t('finish.fxOff'))}</p>` : ''}`;
    } else if (EL.tool === 'format') {
      const b = o.fontWeight === 'bold' || Number(o.fontWeight) >= 600;
      html = `<div class="strip-row strip-format"><div class="btn-group">${['bold', 'italic', 'underline'].map((k) => { const on = k === 'bold' ? b : k === 'italic' ? o.fontStyle === 'italic' : o.underline; return `<button type="button" class="btn btn-sm${on ? ' active' : ''}" data-toggle="${k}" aria-pressed="${Boolean(on)}" aria-label="${esc(t('props.' + k))}">${{ bold: '<b>B</b>', italic: '<i>I</i>', underline: '<u>U</u>' }[k]}</button>`; }).join('')}</div><div class="btn-group" dir="ltr">${['left', 'center', 'right'].map((al) => `<button type="button" class="btn btn-sm${o.textAlign === al ? ' active' : ''}" data-align="${al}" aria-pressed="${o.textAlign === al}" aria-label="${esc(t('props.align' + al[0].toUpperCase() + al.slice(1)))}">${ICON['al' + al]}</button>`).join('')}</div></div>`;
    } else if (EL.tool === 'swap') {
      html = `<div class="strip-scroll art-swap" data-swap-list><span class="muted small">${esc(t('props.swapArtLoading'))}</span></div>`;
    } else if (EL.tool === 'shape') {
      html = `<div class="strip-scroll">${MASKS.map((m) => `<button type="button" class="mask-btn${(o.mask || 'none') === m ? ' active' : ''}" data-mask="${m}" aria-pressed="${(o.mask || 'none') === m}"><span class="mask-icon mask-${m}"></span><small>${esc(t('mask.' + m))}</small></button>`).join('')}</div>`;
    }
    strip.innerHTML = gl + html;
    strip.hidden = !html && !gl;
    syncFinishRowOpen();
    fillSwapLists(strip, o);
    const cur = strip.querySelector('.active');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if ($('el-bar')) {
    $('el-bar').addEventListener('click', serial(async (e) => {
      const b = e.target.closest('[data-el]');
      if (b && crop && /^crop-/.test(b.dataset.el)) {
        const c = b.dataset.el;
        if (c === 'crop-apply') applyCrop();
        if (c === 'crop-cancel') cancelCrop();
        if (c === 'crop-free') setCropSquare(false);
        if (c === 'crop-square') setCropSquare(true);
        renderElBar();
        return;
      }
      const o = active();
      if (!b || !o) return;
      const k = b.dataset.el;
      if (k === 'done') { deselectAll(); return; }
      if (k === 'more') { EL.tool = null; setSheet(st.sheet === 'props' ? null : 'props'); return; }
      if (k === 'crop') { EL.tool = null; startCrop(o); renderElBar(); return; }
      if (k === 'removebg') { await removeImageBackground(o); return; }
      EL.tool = EL.tool === k ? null : k;
      if (st.sheet === 'props') setSheet(null);
      renderElBar();
    }));
    $('el-strip').addEventListener('click', (e) => {
      const o = active();
      if (!o) return;
      const sw = e.target.closest('[data-swapart]');
      if (sw) { swapArt(o, sw.dataset.swapart, sw.dataset.dark); return; }
      if (e.target.closest('[data-el="more-colours"]')) {
        EL.tool = null;
        openGroups.add('colours');
        setSheet('props');
        renderProps();
        return;
      }
      const step = e.target.closest('[data-strip-step]');
      if (step) {
        setProp({ fontSize: Math.max(8, Math.min(300, Math.round(o.fontSize) + Number(step.dataset.stripStep))) }, { commitNow: true });
        renderProps();
      }
    });
    $('el-strip').addEventListener('input', (e) => {
      const o = active();
      if (!o || !e.target.matches('[data-strip-size]')) return;
      setProp({ fontSize: Number(e.target.value) });
      const n = $('el-strip').querySelector('.strip-num');
      if (n) n.textContent = POD.num(Number(e.target.value));
      const f = $('p-size');
      if (f) f.value = e.target.value;
    });
    $('el-strip').addEventListener('change', (e) => { if (e.target.matches('[data-strip-size]')) { commit(); renderProps(); } });
    MOBILE.addEventListener('change', () => renderElBar());
  }
  function hideFloatBar() {
    const bar = $('float-bar');
    if (bar) bar.hidden = true;
  }
  function renderFloatBar() {
    const bar = $('float-bar');
    if (!bar) return;
    const o = active();
    // Phones: the settings sheet has the same actions and the design area is small.
    if (!o || crop || st.preview || st.exporting || st.dragging || o.isEditing || (MOBILE.matches && st.sheet)) return hideFloatBar();
    // (#340 F5: on a phone on the Finishes layer a PRINTED part has no bubble: it cannot be edited or moved there, its finish cards are the
    // strip, and the bubble covered the page on a 640 px phone. The approved phone pictures f04, f06 and f04-ar-360-640 show none; a
    // finish-only shape keeps its copy and delete (f30). The computer keeps it, as f11 shows.)
    if (MOBILE.matches && st.glossLayer && glossHere() && !finOnly(o) && o.type !== 'activeSelection') return hideFloatBar();
    const multi = o.type === 'activeSelection';
    const items = [];
    if (isText(o)) items.push(['edit-text', 'edit', 'fb.editText', true]);
    // (Several things on the design and not all of them picked: «اختار الكل», so a whole block can be resized or moved.)
    const all = pickable();
    if (all.length > 1 && !(multi && canvas.getActiveObjects().length >= all.length)) items.push(['select-all', 'all', 'fb.selectAll', true]);
    if (multi && !vecSide()) items.push(['group', 'group', 'group.make', true]); // (#355: not on a vector design)
    if (o.type === 'group' && !isSticker(o)) items.push(['ungroup', 'ungroup', 'group.ungroup', false]);
    // (Phones: forward / backward are in the element's More; the bubble keeps copy and delete.)
    if (!multi) items.push(['duplicate', 'dup', 'props.duplicate', false], ...(MOBILE.matches ? [] : [['up', 'up', 'props.forward', false], ['down', 'down', 'props.backward', false]]));
    items.push(['delete', 'del', multi ? 'props.deleteSelected' : 'props.delete', false]);
    bar.innerHTML = items.map(([act, icon, key, label]) =>
      `<button type="button" data-fb="${act}" class="${act === 'delete' ? 'danger' : ''}" title="${esc(t(key))}" aria-label="${esc(t(key))}">${fbIcon(icon)}${label ? `<span>${esc(t(key))}</span>` : ''}</button>`).join('');
    bar.hidden = false;
    positionFloatBar();
  }
  /** Below the element (the rotate handle is above it), or above when there is no room. */
  function positionFloatBar() {
    const bar = $('float-bar');
    const o = active();
    if (!bar || bar.hidden || !o) return;
    o.setCoords();
    const r = o.getBoundingRect();
    const cv = canvas.upperCanvasEl.getBoundingClientRect();
    const wrap = bar.parentElement.getBoundingClientRect();
    const sr = $('stage').getBoundingClientRect();
    const v = viewRect(); // (kept beside the docked panel, it slid under it: QA 26 Nov)
    const stage = { left: v.left, right: v.right, top: sr.top, bottom: sr.bottom };
    const bw = bar.offsetWidth;
    const bh = bar.offsetHeight;
    const gap = COARSE ? 30 : 18;
    let x = cv.left + r.left + r.width / 2 - bw / 2;
    let y = cv.top + r.top + r.height + gap;
    if (y + bh > stage.bottom - 6) y = cv.top + r.top - bh - (COARSE ? 64 : 48);
    x = Math.max(stage.left + 6, Math.min(x, stage.right - bw - 6));
    y = Math.max(stage.top + 6, Math.min(y, stage.bottom - bh - 6));
    bar.style.transform = `translate(${Math.round(x - wrap.left)}px, ${Math.round(y - wrap.top)}px)`;
  }
  /**
   * An empty design: "Start your design" with a + in the middle of the print area (it was a grey line of text at the
   * foot of the screen: editor redesign stage 3). A tap opens the Text tool.
   */
  function positionStartHere() {
    const btn = $('start-here');
    if (!btn) return;
    const show = !st.preview && !st.exporting && canvas.getObjects().length === 0 && !crop && !st.shopEdit && !(MOBILE.matches && st.sheet) && !st.product.paged;
    btn.hidden = !show;
    const hint = $('stage-hint');
    if (hint && show) hint.hidden = true;
    if (!show) return;
    const a = area();
    const vt = canvas.viewportTransform;
    const cv = canvas.upperCanvasEl.getBoundingClientRect();
    const wrap = btn.parentElement.getBoundingClientRect();
    const w = a.w * vt[0];
    const h = a.h * vt[3];
    btn.classList.toggle('on-dark', POD.luminance(surfaceHex()) < 0.3);
    btn.classList.toggle('short', h < 150);
    btn.classList.toggle('tiny', h < 96 || w < 110);
    btn.style.width = `${Math.max(56, Math.round(w - 12))}px`;
    btn.style.maxHeight = `${Math.max(48, Math.round(h - 12))}px`;
    const bw = btn.offsetWidth;
    const bh = btn.offsetHeight;
    const x = cv.left + a.x * vt[0] + vt[4] + w / 2 - bw / 2;
    const y = cv.top + a.y * vt[3] + vt[5] + h / 2 - bh / 2;
    btn.style.transform = `translate(${Math.round(x - wrap.left)}px, ${Math.round(y - wrap.top)}px)`;
  }
  // (A heading ready to type on every screen: on the computer it only clicked Text, whose list was already showing.
  // QA 26 Nov.)
  if ($('start-here')) $('start-here').addEventListener('click', () => { closeFlyouts(); quickText(); });
  $('stage').addEventListener('scroll', () => { positionFloatBar(); positionStartHere(); }, { passive: true });
  window.addEventListener('resize', () => requestAnimationFrame(positionFloatBar));
  $('float-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fb]');
    const o = active();
    if (!btn || !o) return;
    const act = btn.dataset.fb;
    if (act === 'edit-text' && isText(o)) {
      hideFloatBar();
      // A phone: the words are typed in the sheet's own text box, as the Text tool does (typed on the strip of a mug
      // they were about 10 px tall: QA #27); the view zooms in on the words above the sheet.
      if (MOBILE.matches) {
        setSheet('props');
        renderProps();
        const f = $('p-text');
        if (f) { try { f.focus({ preventScroll: true }); f.select(); } catch (e) { /* none */ } }
        return;
      }
      o.enterEditing();
      o.selectAll();
      if (o.hiddenTextarea) o.hiddenTextarea.focus();
      canvas.requestRenderAll();
      return;
    }
    if (act === 'open-props') return setSheet('props');
    if (act === 'select-all') return selectEverything();
    if (act === 'group') return groupSelected();
    if (act === 'ungroup') return ungroupSelected();
    if (act === 'duplicate') duplicateSelected();
    if (act === 'up' || act === 'down') layer(act);
    if (act === 'delete') return removeSelected();
    requestAnimationFrame(renderFloatBar);
  });

  // ---------- Properties panel ----------
  const props = $('props');
  /** The element's settings react the same in the sheet and in the phone's short strip (editor redesign stage 6). */
  const onProps = (type, fn, opts) => { props.addEventListener(type, fn, opts); if ($('el-strip')) $('el-strip').addEventListener(type, fn, opts); };
  const PALETTE = ['#16181d', '#ffffff', '#ff5a36', '#e03131', '#f783ac', '#fcc419', '#e0a526', '#2f9e44', '#1c7ed6', '#22304f', '#7048e8', '#8d6e63'];
  const MASKS = ['none', 'circle', 'rounded', 'heart', 'star', 'hexagon', 'arch'];
  // (Colours folded on phones, where the text's colour now sits under its size; the computer's side panel has room for
  // them open, with the one-word colours.)
  const openGroups = new Set(['text', 'fx', 'photo', ...(MOBILE.matches ? [] : ['colours'])]);
  const group = (id, title, body) =>
    `<details class="pgroup" data-group="${id}" ${openGroups.has(id) ? 'open' : ''}><summary>${esc(title)}</summary><div class="pgroup-body">${body}</div></details>`;
  const palette = (target) =>
    `<div class="palette">${PALETTE.map((c) => `<button type="button" class="pal" data-pal="${target}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`;
  const isSticker = (o) => typeof o.name === 'string' && o.name.startsWith('sticker:');
  const isGradient = (f) => f && typeof f === 'object' && Array.isArray(f.colorStops);
  const makeGradient = (c1, c2) => new fabric.Gradient({
    type: 'linear', gradientUnits: 'percentage', coords: { x1: 0, y1: 0, x2: 0, y2: 1 },
    colorStops: [{ offset: 0, color: c1 }, { offset: 1, color: c2 }],
  });
  onProps('toggle', (e) => {
    const d = e.target;
    if (d.dataset && d.dataset.group) d.open ? openGroups.add(d.dataset.group) : openGroups.delete(d.dataset.group);
  }, true);

  function fontPicker(o) {
    const opt = (f, sample) => `<button type="button" class="font-option ${f === o.fontFamily ? 'active' : ''}" data-font="${esc(f)}" style="font-family:'${esc(f)}'">${sample}<small>${esc(f)}</small></button>`;
    return `
      <details class="font-picker" id="p-font-picker">
        <summary style="font-family:'${esc(o.fontFamily)}'" aria-label="${esc(t('props.font'))}">${esc(o.fontFamily)}</summary>
        <div class="font-list">
          <div class="group">${esc(t('props.fontsArabic'))}</div>
          ${D.FONTS.arabic.map((f) => opt(f, 'أبجد هوز')).join('')}
          <div class="group">${esc(t('props.fontsEnglish'))}</div>
          ${D.FONTS.english.map((f) => opt(f, 'Aa Bb Cc')).join('')}
        </div>
      </details>`;
  }

  /**
   * The text's colour right under its size, so the four things people change most (words, font, size, colour) are the
   * first screen of the settings (owner's go 26 Nov, editor redesign stage 1). A gradient keeps its two pickers in the
   * Colours group; a dot here makes the text one colour again.
   */
  function basicColour(o) {
    const grad = isGradient(o.fill);
    const hollow = !grad && (!o.fill || o.fill === 'transparent');
    return `<div class="field basic-colour"><label>${esc(t('props.colour'))}</label><div class="color-row">${grad || hollow ? '' : `<input type="color" id="p-fill" value="${toHex(o.fill)}" aria-label="${esc(t('props.colourOwn'))}" title="${esc(t('props.colourOwn'))}">`}${palette('fill')}</div></div>`;
  }
  /** A number box with − and + beside it (44 px each on phones); the buttons step it as the arrow keys do. */
  const numStepper = (id, input) => `<div class="num-step" dir="ltr"><button type="button" class="btn btn-sm" data-numstep="-1" data-for="${id}" aria-label="${esc(t('props.less'))}">${ICON.minus}</button>${input}<button type="button" class="btn btn-sm" data-numstep="1" data-for="${id}" aria-label="${esc(t('props.more'))}">${ICON.plus}</button></div>`;

  function fillControls(o, { basics = false } = {}) {
    const grad = isGradient(o.fill);
    const hollow = !grad && (!o.fill || o.fill === 'transparent');
    const c1 = grad ? o.fill.colorStops[0].color : hollow ? '#ffffff' : o.fill;
    const c2 = grad ? o.fill.colorStops[o.fill.colorStops.length - 1].color : D.ACCENT;
    return `
      <div class="field">
        <label>${esc(t('props.fillStyle'))}</label>
        <div class="btn-group">
          <button class="btn btn-sm ${grad ? '' : 'active'}" data-fillmode="solid">${esc(t('props.solid'))}</button>
          <button class="btn btn-sm ${grad ? 'active' : ''}" data-fillmode="gradient">${esc(t('props.gradient'))}</button>
        </div>
      </div>
      ${grad
        ? `<div class="field row"><input class="shrink" type="color" id="p-grad1" value="${toHex(c1)}"><span class="grad-preview" style="background:linear-gradient(90deg, ${toHex(c1)}, ${toHex(c2)})"></span><input class="shrink" type="color" id="p-grad2" value="${toHex(c2)}"></div>`
        : basics ? '' : `<div class="field color-row"><input type="color" id="p-fill" value="${toHex(c1)}" aria-label="${esc(t('props.colour'))}">${palette('fill')}</div>`}
      <div class="field"><label class="check"><input type="checkbox" id="p-nofill" ${hollow ? 'checked' : ''}> ${esc(t(isText(o) ? 'props.hollow' : 'props.none'))}</label></div>`;
  }

  function outlineControls(o, max) {
    return `
      <div class="field">
        <label>${esc(t('props.outline'))}</label>
        <div class="color-row"><input type="color" id="p-stroke" value="${toHex(o.stroke || '#000000')}" aria-label="${esc(t('props.outline'))}">${palette('stroke')}</div>
        <input type="range" id="p-stroke-w" min="0" max="${max}" step="0.5" value="${numv(o.strokeWidth)}" aria-label="${esc(t('props.outlineWidth'))}">
      </div>`;
  }

  function arrangeGroup(o) {
    return group('arrange', t('grp.arrange'), `
      <div class="field grid-2">
        ${finBlackCard() ? '' : `<div><label for="p-opacity">${esc(t('props.opacity'))}</label><input type="range" id="p-opacity" min="0.05" max="1" step="0.05" value="${numv(o.opacity, 1)}"></div>`}
        <div><label for="p-angle">${esc(t('props.rotation'))}</label><input type="text" class="num-in" data-step="1" data-min="-360" data-max="360" id="p-angle" value="${Math.round(o.angle)}" autocomplete="off"></div>
      </div>
      ${finBlackCard() ? '' : `<div class="field"><label class="check"><input type="checkbox" id="p-shadow" ${o.shadow ? 'checked' : ''}> ${esc(t('props.shadow'))}</label></div>`}
      <div class="grid-4" dir="ltr">
        <button class="btn btn-sm" data-act="flip-x" title="${esc(t('props.flipH'))}" aria-label="${esc(t('props.flipH'))}">${ICON.flipX}</button>
        <button class="btn btn-sm" data-act="flip-y" title="${esc(t('props.flipV'))}" aria-label="${esc(t('props.flipV'))}">${ICON.flipY}</button>
        <button class="btn btn-sm" data-act="top" title="${esc(t('props.front'))}" aria-label="${esc(t('props.front'))}">${ICON.top}</button>
        <button class="btn btn-sm" data-act="bottom" title="${esc(t('props.back'))}" aria-label="${esc(t('props.back'))}">${ICON.bottom}</button>
      </div>`);
  }

  const svgI = (d, w = 18) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    minus: svgI('<path d="M5 12h14"/>'),
    plus: svgI('<path d="M12 5v14M5 12h14"/>'),
    alleft: svgI('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>'),
    alcenter: svgI('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>'),
    alright: svgI('<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>'),
    centerH: svgI('<path d="M12 3v18M5 8h4v8H5zM15 8h4v8h-4z"/>'),
    centerV: svgI('<path d="M3 12h18M8 5h8v4H8zM8 15h8v4H8z"/>'),
    up: svgI('<rect x="8" y="3" width="13" height="13" rx="2" fill="currentColor" stroke="none"/><path d="M3 8v11a2 2 0 0 0 2 2h11"/>'),
    down: svgI('<rect x="8" y="3" width="13" height="13" rx="2"/><path d="M3 8v11a2 2 0 0 0 2 2h11" stroke-dasharray="2 3"/>'),
    flipX: svgI('<path d="M12 3v18M8 7 3 12l5 5V7zM16 7l5 5-5 5V7z"/>'),
    flipY: svgI('<path d="M3 12h18M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z"/>'),
    top: svgI('<path d="M5 4h14M12 20V9M7 13l5-5 5 5"/>'),
    bottom: svgI('<path d="M5 20h14M12 4v11M7 11l5 5 5-5"/>'),
    dup: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>',
    del: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  };
  function quickActions() {
    return `<div class="quick-actions" dir="ltr">
      <button class="btn btn-sm" data-act="duplicate" title="${esc(t('props.duplicate'))}" aria-label="${esc(t('props.duplicate'))}">${ICON.dup}</button>
      <button class="btn btn-sm" data-act="center-h" title="${esc(t('props.centerH'))}" aria-label="${esc(t('props.centerH'))}">${ICON.centerH}</button>
      <button class="btn btn-sm" data-act="center-v" title="${esc(t('props.centerV'))}" aria-label="${esc(t('props.centerV'))}">${ICON.centerV}</button>
      <button class="btn btn-sm" data-act="up" title="${esc(t('props.forward'))}" aria-label="${esc(t('props.forward'))}">${ICON.up}</button>
      <button class="btn btn-sm" data-act="down" title="${esc(t('props.backward'))}" aria-label="${esc(t('props.backward'))}">${ICON.down}</button>
      <button class="btn btn-sm btn-danger" data-act="delete" title="${esc(t('props.delete'))}" aria-label="${esc(t('props.delete'))}">${ICON.del}</button>
    </div>`;
  }

  /**
   * What is selected comes first in the side panel, above the product settings (a ready design's long product,
   * size and print-place settings pushed the text's font and colour out of sight: owner, 25 Nov). A new selection
   * scrolls the panel back to its top, so its settings are in view. (Phones show one sheet at a time anyway.)
   */
  let propsFor = null;
  function placeProps(o) {
    if (docked()) { propsFor = o || null; return; } // (computer: in its own docked panel)
    const sec = $('sec-props');
    const prod = $('sec-product');
    const check = $('sec-check');
    if (!sec || !prod || !check) return;
    if (o && sec.nextElementSibling !== prod) prod.before(sec);
    if (!o && check.nextElementSibling !== sec) check.after(sec);
    if (o && o !== propsFor) {
      const scroller = sec.closest('.panel-scroll');
      if (scroller) scroller.scrollTop = 0;
    }
    propsFor = o || null;
  }
  function renderProps() {
    const o = active();
    const box = $('props');
    placeProps(o || (crop ? crop : null));
    $('props-title').textContent = t('panel.selected');
    if (crop) {
      $('props-title').textContent = t('props.crop');
      box.innerHTML = `
        <p class="muted small" style="margin-top:0">${esc(t('props.cropHint'))}</p>
        <div class="field"><div class="btn-group">
          <button class="btn btn-sm ${crop.square ? '' : 'active'}" data-act="crop-free">${esc(t('props.cropFree'))}</button>
          <button class="btn btn-sm ${crop.square ? 'active' : ''}" data-act="crop-square">${esc(t('props.cropSquare'))}</button>
        </div></div>
        <div class="grid-2">
          <button class="btn btn-primary btn-sm" data-act="crop-apply">${esc(t('props.cropApply'))}</button>
          <button class="btn btn-sm" data-act="crop-cancel">${esc(t('props.cropCancel'))}</button>
        </div>`;
      syncSheetTitle();
      return;
    }
    if (!o) {
      box.innerHTML = `<p class="empty-props">${esc(t('panel.empty'))}<br><br><span class="small">${esc(t('panel.tip'))}</span></p>`;
      syncSheetTitle();
      return;
    }
    if (o.type === 'activeSelection') {
      $('props-title').textContent = t('panel.nSelected', { n: o.size() });
      const n = o.size();
      box.innerHTML = `
        <div class="field"><label>${esc(t('align.title'))}</label>${alignButtons(true)}</div>
        <div class="field"><label>${esc(t('align.distribute'))}</label>
          <div class="grid-2">
            <button class="btn btn-sm" data-distribute="h" ${n < 3 ? 'disabled' : ''}>${alignIcon('dh')} ${esc(t('align.distH'))}</button>
            <button class="btn btn-sm" data-distribute="v" ${n < 3 ? 'disabled' : ''}>${alignIcon('dv')} ${esc(t('align.distV'))}</button>
          </div>
          ${n < 3 ? `<p class="muted small" style="margin:4px 0 0">${esc(t('align.distHint'))}</p>` : ''}
        </div>
        <div class="grid-2">
          <button class="btn btn-sm" data-act="center-h">${esc(t('props.centerH'))}</button>
          <button class="btn btn-sm" data-act="center-v">${esc(t('props.centerV'))}</button>
        </div>
        ${vecSide() ? '' : `<button class="btn btn-sm btn-block" data-act="group" style="margin-top:8px">${esc(t('group.make'))}</button>`}
        <button class="btn btn-sm btn-block btn-danger" data-act="delete" style="margin-top:8px">${esc(t('props.deleteSelected'))}</button>`;
      syncSheetTitle();
      return;
    }
    const text = isText(o);
    const image = o.type === 'image';
    const sticker = isSticker(o);
    $('props-title').textContent = text ? t('panel.text') : image ? t('panel.image') : layerName(o);
    const noInk = finBlackCard();
    let html = (noInk ? `<p class="black-noink" role="note">${esc(t('black.noInk'))}</p>` : '') + (MOBILE.matches ? '' : finishCardsHtml(o)) + quickActions(); // (#340 F5: on a computer the finish cards are the first thing in this panel; phones have them in the strip)

    if (text) {
      const arabic = D.ARABIC_RE.test(o.text);
      // A text just added on a phone: heading, subheading or a line of text, and the full list of ready styles.
      const kinds = o === st.freshText && MOBILE.matches ? `<div class="text-kinds" role="group" aria-label="${esc(t('kind.title'))}">${KINDS.map((i) => `<button type="button" class="chip ${o.kind === i ? 'active' : ''}" data-kind="${i}" aria-pressed="${o.kind === i}">${esc(t(['kind.heading', 'kind.sub', 'kind.line'][i]))}</button>`).join('')}<button type="button" class="chip kind-all" data-kind="all">${esc(t('kind.all'))}</button></div>` : '';
      html += group('text', t('grp.text'), `${kinds}
        <div class="field"><textarea id="p-text" rows="2" dir="auto">${esc(o.text)}</textarea></div>
        <div class="field">${fontPicker(o)}</div>
        <div class="field row size-row">
          ${numStepper('p-size', `<input type="text" class="num-in" data-step="1" data-min="4" data-max="400" inputmode="numeric" autocomplete="off" id="p-size" value="${Math.round(o.fontSize)}" aria-label="${esc(t('props.size'))}" title="${esc(t('props.size'))}">`)}
          <div class="btn-group">
            <button class="btn btn-sm ${o.fontWeight === 'bold' || Number(o.fontWeight) >= 600 ? 'active' : ''}" data-toggle="bold" title="${esc(t('props.bold'))}"><b>B</b></button>
            <button class="btn btn-sm ${o.fontStyle === 'italic' ? 'active' : ''}" data-toggle="italic" title="${esc(t('props.italic'))}"><i>I</i></button>
            <button class="btn btn-sm ${o.underline ? 'active' : ''}" data-toggle="underline" title="${esc(t('props.underline'))}"><u>U</u></button>
          </div>
        </div>
        ${laser() || noInk ? '' : basicColour(o)}
        <div class="field btn-group" dir="ltr">
          ${['left', 'center', 'right'].map((al) => `<button class="btn btn-sm ${o.textAlign === al ? 'active' : ''}" data-align="${al}" title="${esc(t('props.align' + al[0].toUpperCase() + al.slice(1)))}" aria-label="${esc(t('props.align' + al[0].toUpperCase() + al.slice(1)))}">${ICON['al' + al]}</button>`).join('')}
        </div>`);
      if (!laser() && !noInk) html += textFxGroup(o);
      if (!noInk) html += group('colours', t(laser() ? 'laser.toneTitle' : 'grp.colours'), laser() ? laserNote() : fillControls(o, { basics: true }) + `<div class="word-ctl">${wordControls(o)}</div>` + outlineControls(o, 12));
      // (#355 / #352, Management 6 Dec 2026: "turn off curved text on laser designs": no curve control for words on a vector side;
      // on a laser product that leaves the Effects group empty, so it goes too.)
      const noCurve = vecSide();
      if (!(noCurve && laser())) html += group('effects', t('grp.effects'), `
        ${noCurve ? '' : `<div class="field">
          <label for="p-curve">${esc(t('props.curve'))}</label>
          <div class="row"><input type="range" id="p-curve" min="-100" max="100" step="5" value="${numv(o.curve)}"><button class="btn btn-sm shrink" data-act="straighten">${esc(t('props.straighten'))}</button></div>
        </div>`}
        ${laser() || noInk ? '' : `        <div class="field">
          <label class="check"><input type="checkbox" id="p-textbg" ${o.backgroundColor ? 'checked' : ''}> ${esc(t('props.textBg'))}</label>
          ${o.backgroundColor ? `<div class="color-row" style="margin-top:6px"><input type="color" id="p-bgcolor" value="${toHex(o.backgroundColor)}">${palette('bg')}</div>
          <div class="btn-group bg-shapes" style="margin-top:6px">${['box', 'pill', 'banner', 'ticket'].map((k) => `<button type="button" class="btn btn-sm ${(o.bgShape || 'box') === k ? 'active' : ''}" data-bgshape="${k}" title="${esc(t('bgshape.' + k))}"><span class="bgs bgs-${k}"></span>${esc(t('bgshape.' + k))}</button>`).join('')}</div>` : ''}
        </div>`}
        <div class="field grid-2">
          <div><label for="p-spacing">${esc(t('props.spacing'))}</label>${arabic ? `<div class="muted small">${esc(t('props.spacingArabic'))}</div>` : `<input type="range" id="p-spacing" min="-100" max="800" step="10" value="${numv(o.charSpacing)}">`}</div>
          <div><label for="p-lh">${esc(t('props.lineHeight'))}</label><input type="range" id="p-lh" min="0.7" max="2.5" step="0.05" value="${numv(o.lineHeight, 1.16)}"></div>
        </div>`);
    } else if (image) {
      const fs = filterState(o);
      html += `<div class="field" id="quality-box"></div>`;
      html += group('photo', t('grp.photo'), `
        <div class="field grid-2">
          <button class="btn btn-sm" data-act="crop">✂ ${esc(t('props.crop'))}</button>
          <button class="btn btn-sm" data-act="fit">${esc(t('props.fit'))}</button>
        </div>
        <div class="field">
          <label>${esc(t('props.photoShape'))}</label>
          <div class="mask-grid">${MASKS.map((m) => `<button class="mask-btn ${(o.mask || 'none') === m ? 'active' : ''}" data-mask="${m}" title="${esc(t('mask.' + m))}"><span class="mask-icon mask-${m}"></span><small>${esc(t('mask.' + m))}</small></button>`).join('')}</div>
        </div>
        ${o.mask ? `<div class="field"><label>${esc(t('props.border'))}</label>${laser() ? '' : `<div class="color-row"><input type="color" id="p-bordercolor" value="${toHex(o.maskBorderColor)}">${palette('border')}</div>`}<input type="range" id="p-border" min="0" max="12" step="0.5" value="${numv(o.maskBorder)}" aria-label="${esc(t('props.border'))}"></div>` : ''}
        ${boostBox(o)}
        <div class="field">
          <button class="btn btn-sm btn-block" data-act="removebg">✦ ${esc(t('props.removeBg'))}</button>
          <p class="muted small" style="margin:6px 0 0">${esc(t('props.removeBgHint'))}</p>
        </div>`);
      html += group('adjust', t('grp.adjust'), `
        ${['brightness', 'contrast', 'saturation'].map((k) => `<div class="field"><label for="p-${k}">${esc(t('props.' + k))}</label><input type="range" id="p-${k}" data-adjust="${k}" min="-100" max="100" step="5" value="${Math.round(fs[k] * 100)}"></div>`).join('')}
        <div class="field toggles" ${laser() ? 'hidden' : ''}>
          <label class="check"><input type="checkbox" data-filter="gray" ${fs.gray ? 'checked' : ''}> ${esc(t('props.grayscale'))}</label>
          <label class="check"><input type="checkbox" data-filter="sepia" ${fs.sepia ? 'checked' : ''}> ${esc(t('props.sepia'))}</label>
        </div>
        <button class="btn btn-sm" data-act="reset-adjust">${esc(t('props.reset'))}</button>`);
    } else if (o.type === 'group' && (canColourArt(o) || canSwapArt(o))) {
      if (canColourArt(o)) html += group('colours', t('grp.colours'), `<div class="field color-row"><input type="color" id="p-artfill" value="${esc(artColourOf(o) || '#000000')}" aria-label="${esc(t('props.colour'))}">${palette('fill')}</div><p class="muted small" style="margin:0">${esc(t('props.artColourHint'))}</p>`);
      if (canSwapArt(o)) html += group('swapart', t('el.swapArt'), `<div class="art-swap art-swap-grid" data-swap-list><span class="muted small">${esc(t('props.swapArtLoading'))}</span></div>`);
    } else if (!sticker && o.type !== 'group' && !(noInk && o.type !== 'rect')) {
      html += group('colours', t(laser() ? 'laser.toneTitle' : 'grp.colours'), (laser() ? laserNote() : noInk ? '' : fillControls(o) + outlineControls(o, 30)) +
        (o.type === 'rect' ? `<div class="field"><label for="p-rx">${esc(t('props.radius'))}</label><input type="range" id="p-rx" min="0" max="${Math.round(Math.min(o.width, o.height) / 2)}" value="${numv(o.rx)}"></div>` : ''));
    }
    if (o.type === 'group' && !isSticker(o)) html += `<button class="btn btn-sm btn-block" data-act="ungroup" style="margin-bottom:10px">${esc(t('group.ungroup'))}</button>`;
    html += sizeGroup(o);
    html += arrangeGroup(o);
    box.innerHTML = html;
    fillSwapLists(box, o);
    if (image) updateQuality();
    syncSheetTitle();
    renderElBar();
  }

  /** Laser products: one tone, so instead of colour pickers a word on how it will look. */
  function laserNote() {
    const c = color();
    return `<div class="field laser-note"><span class="laser-swatch" style="background:${esc(c.hex)}"><i style="background:${esc(inkOf())}"></i></span>
      <p class="small" style="margin:0">${esc(t(`${st.product.process === 'cnc' ? 'cnc' : 'laser'}.${laser().kind === 'cut' ? 'noteCut' : 'noteEngrave'}`, { material: tr(c.name) }))}</p></div>`;
  }
  function toHex(c) {
    if (typeof c !== 'string') return '#000000';
    if (/^#[0-9a-f]{6}$/i.test(c)) return c;
    try {
      return '#' + new fabric.Color(c).toHex();
    } catch (e) {
      return '#000000';
    }
  }

  function updateQuality() {
    const o = active();
    const box = $('quality-box');
    if (!o || o.type !== 'image' || !box) return;
    const dpi = imageDpi(o);
    const [cls, word] = dpi >= 150 ? ['good', t('props.qualityGreat')] : dpi >= 100 ? ['ok', t('props.qualityOk')] : ['low', t('props.qualityLow')];
    box.innerHTML = `<div class="quality ${cls}">${esc(t('props.quality', { word, dpi }))}</div>`;
  }

  function syncTextField() {
    const o = active();
    const f = $('p-text');
    if (o && f && document.activeElement !== f) f.value = o.text;
  }

  function setProp(propsToSet, { commitNow = false } = {}) {
    const o = active();
    if (!o) return;
    // A one-colour drawing: every piece takes the colour (it counts as recoloured by hand from then on).
    if (o.type === 'group' && 'fill' in propsToSet && Object.keys(propsToSet).length === 1 && canColourArt(o) && typeof propsToSet.fill === 'string') {
      recolourArt(o, propsToSet.fill);
      canvas.requestRenderAll();
      commitNow ? commit() : scheduleCommit();
      return;
    }
    o.set(propsToSet);
    if ('text' in propsToSet) fixArabic(o);
    if (o.initDimensions) o.initDimensions();
    o.setCoords();
    o.dirty = true;
    canvas.requestRenderAll();
    commitNow ? commit() : scheduleCommit();
  }

  /** fetch, with the shop's own message (not the browser's "Failed to fetch") when the connection drops. */
  async function netFetch(url, opts) {
    try {
      return await fetch(url, opts);
    } catch (e) {
      const err = new Error(t('msg.network'));
      err.network = true;
      throw err;
    }
  }
  /** A number for a slider (values in a shared or saved design are never put into the page as they are). */
  function numv(v, fallback = 0) { const n = Number(v); return Number.isFinite(n) ? n : fallback; }

  // ---------- Text styles (one tap) ----------
  const TEXT_FX = ['none', 'shadow', 'neon', 'extrude', 'retro', 'outline', 'sticker', 'sunset', 'gold', 'ocean'];
  const hexToRgb = (h) => { const n = parseInt(toHex(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mixHex = (a, b, k) => '#' + hexToRgb(a).map((v, i) => Math.round(v + (hexToRgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  // Neon lightens the letters: the chosen colour is kept (fxBase) so "None" or another style brings it back.
  const neonGlow = (base) => { const lum = POD.luminance(base); return lum < 0.12 || lum > 0.92 ? '#ff2d95' : base; };
  const neonFill = (base) => mixHex(neonGlow(base), '#ffffff', 0.6);
  /** The text's main colour, whatever its current fill is. */
  function baseColour(o) {
    // Still the neon letters of the colour chosen before (not recoloured since): that colour.
    if (o.textFx === 'neon' && o.fxBase && typeof o.fill === 'string' && toHex(o.fill) === neonFill(o.fxBase)) return toHex(o.fxBase);
    if (isGradient(o.fill)) return toHex(o.fill.colorStops[0].color);
    if (o.fill && o.fill !== 'transparent') return toHex(o.fill);
    if (o.stroke) return toHex(o.stroke);
    return inkFor(surfaceHex());
  }
  function textFxProps(o, id) {
    const fs = o.fontSize;
    const sc = Math.abs(o.scaleX || 1);
    const base = baseColour(o);
    const lum = POD.luminance(base);
    const plain = { shadow: null, stroke: null, strokeWidth: 0, fill: base, textFx: id === 'none' ? null : id, fxBase: null };
    const shadow = (color, blur, off) => new fabric.Shadow({ color, blur: fs * blur, offsetX: fs * off, offsetY: fs * off });
    switch (id) {
      case 'shadow': return { ...plain, shadow: shadow('rgba(0,0,0,0.38)', 0.14, 0.06) };
      case 'neon': {
        const glow = neonGlow(base);
        return { ...plain, fill: neonFill(base), fxBase: base, shadow: new fabric.Shadow({ color: glow, blur: fs * 0.42, offsetX: 0, offsetY: 0 }) };
      }
      case 'extrude': return { ...plain, shadow: shadow(mixHex(base, lum < 0.2 ? '#ffffff' : '#000000', 0.45), 0, 0.07) };
      case 'retro': return { ...plain, stroke: '#16181d', strokeWidth: fs * sc * 0.045, strokeUniform: true, paintFirst: 'stroke', shadow: shadow(lum > 0.6 ? D.ACCENT : '#fcc419', 0, 0.09) };
      case 'outline': return { ...plain, fill: 'transparent', stroke: base, strokeWidth: Math.max(1.5, fs * sc * 0.04), strokeUniform: true, paintFirst: 'stroke' };
      case 'sticker': return { ...plain, stroke: '#ffffff', strokeWidth: fs * sc * 0.14, strokeUniform: true, paintFirst: 'stroke', strokeLineJoin: 'round', shadow: shadow('rgba(0,0,0,0.28)', 0.12, 0.03) };
      case 'sunset': return { ...plain, fill: makeGradient('#ff5a36', '#fcc419') };
      case 'gold': return { ...plain, fill: makeGradient('#f7d774', '#b8860b'), stroke: '#7a5a10', strokeWidth: Math.max(1, fs * sc * 0.015), strokeUniform: true, paintFirst: 'stroke' };
      case 'ocean': return { ...plain, fill: makeGradient('#22d3ee', '#1c3faa') };
      default: return plain;
    }
  }
  /**
   * The name of a text style (#340 part 7, Management 6 Dec 2026, question 25): on a product that has finishes (letterheads and folders,
   * the switch on) the style «ذهبي» reads «تدرّج ذهبي (طباعة)» / "Gold gradient (print)", so a printed gold is never taken for foil.
   * Everywhere else (the switch off, a mug...) it keeps `fx.gold`.
   */
  function fxName(id) { return t(id === 'gold' && glossCfg() ? 'fx.gold.print' : 'fx.' + id); }
  function textFxGroup(o) {
    const sample = D.ARABIC_RE.test(o.text) ? 'أبج' : 'Abc';
    const off = finTextFoil(o); // (#340 part 7: under a foil the styles do not show; the row is greyed and says why)
    return group('fx', t('grp.textFx'), `
      <div class="fx-grid${off ? ' finish-fx-off' : ''}">${TEXT_FX.map((id) => `<button type="button" class="fx-chip ${!off && (o.textFx || 'none') === id ? 'active' : ''}" data-fx="${id}" title="${esc(fxName(id))}"${off ? ' aria-disabled="true"' : ''}>
        <span class="fx-sample fx-${id}" style="font-family:'${esc(o.fontFamily)}'">${sample}</span><small>${esc(fxName(id))}</small></button>`).join('')}</div>${off ? `<p class="gloss-why finish-fx-note">${esc(t('finish.fxOff'))}</p>` : ''}`);
  }
  // ---------- Colour single words ----------
  function wordsOf(o) {
    const out = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(o.text))) out.push({ text: m[0], start: m.index, end: m.index + m[0].length });
    return out;
  }
  /**
   * The word chosen for colouring (st.wordSel, its place in the list) after the text changed:
   * followed by where it starts (st.wordSelAt), so typing words before it does not hand the
   * colour to another word; forgotten when its first letter was deleted or typed over.
   */
  function followWordSel(o, words) {
    const at = st.wordSelAt;
    if (st.wordSel == null || !at) {
      if (st.wordSel != null && !words[st.wordSel]) st.wordSel = null;
      return;
    }
    let pos = at.start;
    if (at.text !== o.text) {
      // The changed stretch: what the old and the new text do not share at their start and end.
      const was = at.text;
      const now = o.text;
      let a = 0;
      while (a < was.length && a < now.length && was[a] === now[a]) a++;
      let z = 0;
      while (z < was.length - a && z < now.length - a && was[was.length - 1 - z] === now[now.length - 1 - z]) z++;
      if (pos >= was.length - z) pos += now.length - was.length; // changed before the word: it moved
      else if (pos >= a) pos = -1; // its first letter changed: not the chosen word any more
    }
    const i = words.findIndex((w) => w.start <= pos && pos < w.end);
    st.wordSel = i < 0 ? null : i;
    st.wordSelAt = i < 0 ? null : { text: o.text, start: words[i].start };
  }
  /**
   * A place in the text as Fabric counts it (letters as drawn: an emoji is one, though it is two JavaScript
   * characters). wordsOf() counts JavaScript characters, as the rest of the word tools do (QA 25 Nov: an emoji
   * before the word coloured the wrong letters).
   */
  const fabricAt = (o, i) => {
    const split = fabric.util.string.graphemeSplit;
    return split ? split(String(o.text || '').slice(0, i)).length : i;
  };
  function wordColour(o, w) {
    const st0 = o.getSelectionStyles ? o.getSelectionStyles(fabricAt(o, w.start), fabricAt(o, w.start) + 1)[0] : null;
    return toHex((st0 && st0.fill) || (isGradient(o.fill) || o.fill === 'transparent' ? baseColour(o) : o.fill));
  }
  const wordChips = (o, words) => words.map((w, i) => `<button type="button" class="word-chip ${st.wordSel === i ? 'active' : ''}" data-word="${i}" style="color:${wordColour(o, w)}">${esc(w.text)}</button>`).join('');
  /** The words as typed so far (the text box keeps its focus; the rest of the panel stays). */
  function refreshWordChips(o) {
    const box = props.querySelector('.word-chips');
    // One word becoming two (or a text typed again from empty): the whole "colour one word" part appears,
    // and goes again when the text is down to one word (QA 25 Nov).
    const holder = props.querySelector('.word-ctl');
    if (!box || wordsOf(o).length < 2) {
      if (holder) holder.innerHTML = wordControls(o);
      return;
    }
    const words = wordsOf(o);
    const had = st.wordSel;
    followWordSel(o, words);
    // (The chosen word gone: the colour boxes go too.)
    if (had != null && st.wordSel == null && holder) {
      holder.innerHTML = wordControls(o);
      return;
    }
    box.innerHTML = wordChips(o, words);
  }
  function wordControls(o) {
    if (o.type !== 'i-text' || !o.setSelectionStyles) return '';
    const words = wordsOf(o);
    if (words.length < 2) return '';
    followWordSel(o, words);
    const styled = o.styles && Object.values(o.styles).some((l) => l && Object.keys(l).length);
    return `<div class="field">
      <label>${esc(t('words.title'))}</label>
      <div class="word-chips" dir="auto">${wordChips(o, words)}</div>
      ${st.wordSel != null
        ? `<div class="color-row" style="margin-top:6px"><button type="button" class="btn btn-sm ${wordBold(o, words[st.wordSel]) ? 'active' : ''}" data-act="word-bold" title="${esc(t('words.bold'))}" aria-label="${esc(t('words.bold'))}" aria-pressed="${wordBold(o, words[st.wordSel])}"><b>B</b></button><input type="color" id="p-wordcolor" value="${wordColour(o, words[st.wordSel])}" aria-label="${esc(t('words.colour'))}">${palette('word')}</div>`
        : `<p class="muted small" style="margin:4px 0 0">${esc(t('words.hint'))}</p>`}
      ${styled ? `<button type="button" class="btn btn-sm" data-act="reset-words" style="margin-top:6px">${esc(t('words.reset'))}</button>` : ''}
    </div>`;
  }
  /**
   * Bold (or not) letters start..end of a text (Fabric's character positions), as one word is coloured: B while
   * typing with letters selected, Ctrl+B, or B next to a chosen word (QA 26 Nov: B bolded the whole text).
   */
  async function boldRange(o, start, end) {
    if (!o || !o.setSelectionStyles || end <= start) return false;
    const now = o.getSelectionStyles(start, end).map((x) => x.fontWeight || o.fontWeight);
    const isBold = (w) => w === 'bold' || Number(w) >= 600;
    const weight = now.every(isBold) ? 'normal' : 'bold';
    await D.ensureFont(o.fontFamily, weight, o.fontStyle);
    o.setSelectionStyles({ fontWeight: weight }, start, end);
    o.initDimensions();
    o.setCoords();
    o.dirty = true;
    canvas.requestRenderAll();
    commit();
    return true;
  }
  // Ctrl+B (⌘B) while typing: the selected letters bold, or not.
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || String(e.key).toLowerCase() !== 'b') return;
    const o = canvas.getActiveObject();
    if (!o || !o.isEditing || !(o.selectionEnd > o.selectionStart)) return;
    e.preventDefault();
    const sel = [o.selectionStart, o.selectionEnd];
    boldRange(o, sel[0], sel[1]).then(() => { if (o.isEditing) { o.selectionStart = sel[0]; o.selectionEnd = sel[1]; canvas.requestRenderAll(); } });
  });
  function wordBold(o, w) {
    const one = o.getSelectionStyles ? o.getSelectionStyles(fabricAt(o, w.start), fabricAt(o, w.start) + 1)[0] : null;
    const wgt = (one && one.fontWeight) || o.fontWeight;
    return wgt === 'bold' || Number(wgt) >= 600;
  }
  /** Colour letters start..end of a text (the selection stays, so the customer can go on). */
  function colourRange(o, start, end, colour) {
    o.setSelectionStyles({ fill: colour }, start, end);
    o.dirty = true;
    canvas.requestRenderAll();
    commit();
    if (o.isEditing) { o.selectionStart = start; o.selectionEnd = end; }
  }
  function setWordColour(o, colour) {
    const words = wordsOf(o);
    followWordSel(o, words);
    const w = words[st.wordSel];
    if (!w) return;
    o.setSelectionStyles({ fill: colour }, fabricAt(o, w.start), fabricAt(o, w.end));
    o.dirty = true;
    canvas.requestRenderAll();
  }

  function shadowFor(o) {
    const s = Math.max(1.5, Math.min(o.width, o.height) * 0.035);
    return new fabric.Shadow({ color: 'rgba(0,0,0,0.35)', blur: s * 2, offsetX: s, offsetY: s });
  }

  // ----- Photo filters -----
  const ADJUST = { brightness: 'Brightness', contrast: 'Contrast', saturation: 'Saturation' };
  function filterState(o) {
    const get = (type) => (o.filters || []).find((f) => f && f.type === type);
    return {
      white: !!get('RemoveColor'),
      gray: !!get('Grayscale'),
      sepia: !!get('Sepia'),
      brightness: get('Brightness')?.brightness || 0,
      contrast: get('Contrast')?.contrast || 0,
      saturation: get('Saturation')?.saturation || 0,
    };
  }
  let filterTimer = null;
  function applyFilterState(o, s, { now = false } = {}) {
    const F = fabric.Image.filters;
    const list = [];
    if (s.white) list.push(new F.RemoveColor({ color: '#ffffff', distance: 0.12 }));
    if (s.brightness) list.push(new F.Brightness({ brightness: s.brightness }));
    if (s.contrast) list.push(new F.Contrast({ contrast: s.contrast }));
    if (s.saturation) list.push(new F.Saturation({ saturation: s.saturation }));
    if (s.gray) list.push(new F.Grayscale());
    if (s.sepia) list.push(new F.Sepia());
    o.filters = laser() ? engraveFilters({ filters: list }) : list;
    clearTimeout(filterTimer);
    const run = () => {
      o.applyFilters();
      o.dirty = true;
      canvas.requestRenderAll();
      commit();
    };
    now ? run() : (filterTimer = setTimeout(run, 120));
  }

  /** The AI on the server cuts out the subject (people, pets, products) from any background. */
  async function aiRemoveBackground(el) {
    const w = el.naturalWidth || el.width;
    const h = el.naturalHeight || el.height;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(el, 0, 0, w, h);
    const jpg = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.93));
    const res = await netFetch('/api/remove-bg', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'x-lang': POD.lang, 'x-max-px': String(Math.max(w, h)) }, body: jpg });
    if (!res.ok) {
      const body = res.headers.get('content-type')?.includes('json') ? await res.json().catch(() => null) : null;
      const err = new Error((body && body.error) || t('msg.removeBgNone'));
      err.status = res.status;
      throw err;
    }
    return res.blob();
  }
  async function removeImageBackground(o) {
    busy(true, t('busy.removingBgAi'));
    try {
      await new Promise((r) => setTimeout(r, 40)); // let the overlay paint first
      const el = o._originalElement || o.getElement();
      let blob = null;
      try {
        blob = await aiRemoveBackground(el);
      } catch (e) {
        // AI not available (or the server is busy): the quick plain-background method still helps logos on white.
        if (e.status && e.status !== 503) throw e;
        blob = await window.POD_FX.removeBackground(el);
        if (!blob) {
          toast(e.message || t('msg.removeBgNone'), 'error');
          return;
        }
      }
      if (!blob) {
        toast(t('msg.removeBgNone'), 'error');
        return;
      }
      const img = await loadHtmlImage(URL.createObjectURL(blob));
      o.setElement(img, { width: o.width, height: o.height, cropX: o.cropX, cropY: o.cropY });
      // New pixels: the print is this picture, not the ready design's original again (QA 26 Nov).
      o.set({ printSrc: undefined, printPx: undefined });
      if (o.filters && o.filters.length) o.applyFilters();
      o.dirty = true;
      canvas.requestRenderAll();
      commit();
      renderProps();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      busy(false);
    }
  }

  // ----- Crop -----
  let crop = null;
  function startCrop(img) {
    if (crop) return;
    const el = img.getElement();
    const fullW = el.naturalWidth || el.width;
    const fullH = el.naturalHeight || el.height;
    const sx = img.scaleX;
    const sy = img.scaleY;
    const prev = { cropX: img.cropX, cropY: img.cropY, width: img.width, height: img.height, angle: img.angle, center: img.getCenterPoint() };
    img.rotate(0);
    const c = img.getCenterPoint();
    const visL = c.x - (img.width * sx) / 2;
    const visT = c.y - (img.height * sy) / 2;
    const dispX = img.flipX ? fullW - img.cropX - img.width : img.cropX;
    const dispY = img.flipY ? fullH - img.cropY - img.height : img.cropY;
    const full = { L: visL - dispX * sx, T: visT - dispY * sy, W: fullW * sx, H: fullH * sy };
    img.set({ cropX: 0, cropY: 0, width: fullW, height: fullH });
    img.setPositionByOrigin(new fabric.Point(full.L + full.W / 2, full.T + full.H / 2), 'center', 'center');
    img.setCoords();
    const cropper = new fabric.Rect({
      name: '__cropper', left: c.x, top: c.y, width: prev.width * sx, height: prev.height * sy,
      fill: 'rgba(0,0,0,0)', stroke: '#ffffff', strokeWidth: 1.5, strokeDashArray: [6, 4], strokeUniform: true,
      cornerColor: '#ffffff', cornerStrokeColor: '#16181d', borderColor: '#ffffff', lockRotation: true,
      excludeFromExport: true, noScaleCache: false, padding: 0,
    });
    cropper.setControlsVisibility({ mtr: false });
    const others = canvas.getObjects().map((o) => [o, o.selectable, o.evented]);
    others.forEach(([o]) => o.set({ selectable: false, evented: false }));
    crop = { img, cropper, prev, full, sx, sy, fullW, fullH, others, square: false };
    st.silent = true;
    canvas.add(cropper);
    st.silent = false;
    cropper.clipPath = null;
    canvas.setActiveObject(cropper);
    canvas.requestRenderAll();
    renderProps();
  }
  function cropRect() {
    const c = crop.cropper;
    const p = c.getCenterPoint();
    const w = c.width * c.scaleX;
    const h = c.height * c.scaleY;
    return { x: p.x - w / 2, y: p.y - h / 2, w, h };
  }
  function clampCropper() {
    const f = crop.full;
    const c = crop.cropper;
    let { x, y, w, h } = cropRect();
    w = Math.min(w, f.W);
    h = Math.min(h, f.H);
    x = Math.min(Math.max(x, f.L), f.L + f.W - w);
    y = Math.min(Math.max(y, f.T), f.T + f.H - h);
    c.set({ scaleX: w / c.width, scaleY: h / c.height });
    c.setPositionByOrigin(new fabric.Point(x + w / 2, y + h / 2), 'center', 'center');
    c.setCoords();
  }
  function setCropSquare(on) {
    crop.square = on;
    const c = crop.cropper;
    c.setControlsVisibility({ ml: !on, mr: !on, mt: !on, mb: !on });
    if (on) {
      const { x, y, w, h } = cropRect();
      const s = Math.min(w, h);
      c.set({ scaleX: s / c.width, scaleY: s / c.height });
      c.setPositionByOrigin(new fabric.Point(x + w / 2, y + h / 2), 'center', 'center');
      clampCropper();
    }
    canvas.requestRenderAll();
    renderProps();
  }
  function finishCrop() {
    st.silent = true;
    canvas.remove(crop.cropper);
    st.silent = false;
    crop.others.forEach(([o, sel, ev]) => o.set({ selectable: sel, evented: ev }));
    const img = crop.img;
    crop = null;
    canvas.setActiveObject(img);
    canvas.requestRenderAll();
    renderProps();
  }
  function applyCrop() {
    const { img, full, sx, sy, fullW, fullH, prev } = crop;
    const r = cropRect();
    let x = Math.max(0, Math.round((r.x - full.L) / sx));
    let y = Math.max(0, Math.round((r.y - full.T) / sy));
    const w = Math.max(4, Math.min(fullW - x, Math.round(r.w / sx)));
    const h = Math.max(4, Math.min(fullH - y, Math.round(r.h / sy)));
    if (img.flipX) x = fullW - x - w;
    if (img.flipY) y = fullH - y - h;
    img.set({ cropX: x, cropY: y, width: w, height: h });
    img.setPositionByOrigin(new fabric.Point(r.x + r.w / 2, r.y + r.h / 2), 'center', 'center');
    img.rotate(prev.angle);
    img.setCoords();
    finishCrop();
    commit();
  }
  function cancelCrop() {
    if (!crop) return;
    const { img, prev } = crop;
    img.set({ cropX: prev.cropX, cropY: prev.cropY, width: prev.width, height: prev.height });
    img.rotate(prev.angle);
    img.setPositionByOrigin(prev.center, 'center', 'center');
    img.setCoords();
    finishCrop();
  }

  // Number boxes (size, width, position, angle) are text boxes, so Arabic and Persian digits typed on an
  // Arabic keyboard count ("٨٠" is 80; a number box would drop them, QA 25 Nov). Arrow keys still step.
  const latinNumber = (v) => String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٫,]/g, '.').replace(/[−–]/g, '-').replace(/[^\d.-]/g, '');
  onProps('keydown', (e) => {
    const box = e.target;
    if (!box.classList || !box.classList.contains('num-in') || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const step = Number(box.dataset.step) || 1;
    let n = (Number(latinNumber(box.value)) || 0) + (e.key === 'ArrowUp' ? step : -step) * (e.shiftKey ? 10 : 1);
    if (box.dataset.min !== undefined) n = Math.max(Number(box.dataset.min), n);
    if (box.dataset.max !== undefined) n = Math.min(Number(box.dataset.max), n);
    box.value = String(Math.round(n / step) * step).replace(/(\.\d*?)0{6,}\d*$/, '$1');
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.dispatchEvent(new Event('change', { bubbles: true }));
  });
  onProps('input', (e) => {
    const o = active();
    if (!o || crop) return;
    const v = e.target.classList && e.target.classList.contains('num-in') ? latinNumber(e.target.value) : e.target.value;
    if (e.target.dataset.adjust) {
      const s = filterState(o);
      s[e.target.dataset.adjust] = Number(v) / 100;
      applyFilterState(o, s);
      return;
    }
    switch (e.target.id) {
      case 'p-text': {
        const wasArabic = D.ARABIC_RE.test(o.text);
        // Words coloured one by one keep their colour when typing in this box: only the changed stretch is
        // replaced (as typing on the canvas does), so the colours move with their letters (QA 25 Nov).
        if (o.insertChars && o.styles && Object.keys(o.styles).length) {
          const split = fabric.util.string.graphemeSplit;
          const was = split(o.text || '');
          const now = split(v);
          let a = 0;
          while (a < was.length && a < now.length && was[a] === now[a]) a++;
          let z = 0;
          while (z < was.length - a && z < now.length - a && was[was.length - 1 - z] === now[now.length - 1 - z]) z++;
          const mid = now.slice(a, now.length - z).join('');
          if (mid) o.insertChars(mid, null, a, was.length - z);
          else if (was.length - z > a) o.removeChars(a, was.length - z);
          if (o.text !== v) o.set({ text: v }); // (lines and anything else: as typed)
          setProp({ text: o.text });
        } else setProp({ text: v });
        fitTextToArea(o);
        renderLayers();
        if (wasArabic !== D.ARABIC_RE.test(v)) renderPropsKeepFocus();
        else refreshWordChips(o); // (the "colour one word" buttons follow the new words)
        break;
      }
      case 'p-size': if (Number(v) >= 4) setProp({ fontSize: Number(v) }); break;
      case 'p-fill': if (!$('p-nofill').checked) setProp({ fill: v }); break;
      case 'p-artfill': setProp({ fill: v }); break;
      case 'p-grad1': case 'p-grad2': {
        setProp({ fill: makeGradient($('p-grad1').value, $('p-grad2').value) });
        const prev = props.querySelector('.grad-preview');
        if (prev) prev.style.background = `linear-gradient(90deg, ${$('p-grad1').value}, ${$('p-grad2').value})`;
        break;
      }
      case 'p-stroke': setProp({ stroke: v, strokeUniform: true, strokeWidth: o.strokeWidth || 2, paintFirst: 'stroke' }); break;
      case 'p-stroke-w': setProp({ strokeWidth: Number(v), stroke: o.stroke || $('p-stroke').value, strokeUniform: true, paintFirst: 'stroke' }); break;
      case 'p-spacing': setProp({ charSpacing: Number(v) }); break;
      case 'p-lh': setProp({ lineHeight: Number(v) }); break;
      case 'p-rx': setProp({ rx: Number(v), ry: Number(v) }); break;
      case 'p-opacity': setProp({ opacity: Number(v) }); break;
      case 'p-angle': o.rotate(Number(v) || 0); setProp({}); break;
      case 'p-curve': setProp({ curve: Number(v) }); break;
      case 'p-wcm': case 'p-hcm': {
        const cm = parseFloat(String(v).replace(',', '.'));
        if (cm > 0) {
          setSizeCm(o, e.target.id === 'p-wcm' ? 'w' : 'h', cm);
          canvas.requestRenderAll();
          const z = sizeCm(o);
          const other = $(e.target.id === 'p-wcm' ? 'p-hcm' : 'p-wcm');
          if (other) other.value = (Math.round((e.target.id === 'p-wcm' ? z.h : z.w) * 10) / 10).toString();
          updateQuality();
          scheduleCheck();
          renderFloatBar();
        }
        break;
      }
      case 'p-xcm': case 'p-ycm': {
        const cm = parseFloat(String(v).replace(',', '.'));
        if (!Number.isNaN(cm)) { setPosCm(o, e.target.id === 'p-xcm' ? 'x' : 'y', cm); canvas.requestRenderAll(); scheduleCheck(); renderFloatBar(); }
        break;
      }
      case 'p-bgcolor': setProp({ backgroundColor: v }); break;
      case 'p-wordcolor': setWordColour(o, v); scheduleCommit(); break;
      case 'p-border': setProp({ maskBorder: Number(v) }); break;
      case 'p-bordercolor': setProp({ maskBorderColor: v, maskBorder: o.maskBorder || 4 }); break;
      default:
    }
  });
  function renderPropsKeepFocus() {
    const f = $('p-text');
    const pos = f ? f.selectionStart : null;
    renderProps();
    const nf = $('p-text');
    if (nf && pos !== null) { nf.focus(); nf.setSelectionRange(pos, pos); }
  }
  onProps('change', (e) => {
    const o = active();
    if (!o || crop) return;
    const id = e.target.id;
    if (id === 'p-nofill') {
      const solid = $('p-fill') ? $('p-fill').value : inkFor(surfaceHex());
      const off = e.target.checked;
      setProp(off ? { fill: 'transparent', stroke: o.stroke || inkFor(surfaceHex()), strokeWidth: o.strokeWidth || 2, paintFirst: 'stroke' } : { fill: solid }, { commitNow: true });
      renderProps();
    }
    if (id === 'p-shadow') setProp({ shadow: e.target.checked ? shadowFor(o) : null }, { commitNow: true });
    if (id === 'p-ratio') { o.set({ lockRatio: e.target.checked }); applyRatioLock(o); canvas.requestRenderAll(); commit(); }
    if (id === 'p-textbg') {
      setProp({ backgroundColor: e.target.checked ? (inkFor(surfaceHex()) === '#ffffff' ? '#ff5a36' : '#fcc419') : '' }, { commitNow: true });
      renderProps();
    }
    if (e.target.dataset.filter) {
      const s = filterState(o);
      s[e.target.dataset.filter] = e.target.checked;
      if (e.target.checked) s[e.target.dataset.filter === 'gray' ? 'sepia' : 'gray'] = false;
      applyFilterState(o, s, { now: true });
      renderProps();
    }
    if (id === 'p-wordcolor') renderProps();
    if (['p-text', 'p-size', 'p-curve', 'p-spacing', 'p-lh', 'p-opacity', 'p-border', 'p-stroke-w', 'p-wcm', 'p-hcm', 'p-xcm', 'p-ycm'].includes(id) || e.target.dataset.adjust) commit();
    // (The four boxes show the new size and place; the panel isn't drawn again, so moving on to
    // the next box keeps its focus, QA 25 Nov.)
    if (['p-wcm', 'p-hcm', 'p-xcm', 'p-ycm'].includes(id)) refreshCmBoxes(o, e.target);
  });
  onProps('click', serial(async (e) => {
    if (crop) {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'crop-apply') applyCrop();
      if (act === 'crop-cancel') cancelCrop();
      if (act === 'crop-free') setCropSquare(false);
      if (act === 'crop-square') setCropSquare(true);
      return;
    }
    const o = active();
    if (!o) return;
    const kindBtn = e.target.closest('[data-kind]');
    if (kindBtn) {
      if (kindBtn.dataset.kind === 'all') {
        // The full list: the sample just added makes room for the style picked there.
        if (stillPlaceholder(o)) { st.freshText = null; canvas.remove(o); canvas.discardActiveObject(); canvas.requestRenderAll(); commit(); setSheet(null); }
        openFlyout('text');
        return;
      }
      await setKind(o, Number(kindBtn.dataset.kind));
      return;
    }
    const numStep = e.target.closest('[data-numstep]');
    if (numStep) {
      const box = $(numStep.dataset.for);
      if (!box) return;
      const step = Number(box.dataset.step) || 1;
      let n = (Number(latinNumber(box.value)) || 0) + Number(numStep.dataset.numstep) * step * (box.id === 'p-size' ? 2 : 1);
      if (box.dataset.min !== undefined) n = Math.max(Number(box.dataset.min), n);
      if (box.dataset.max !== undefined) n = Math.min(Number(box.dataset.max), n);
      box.value = String(Math.round(n / step) * step);
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const fontBtn = e.target.closest('[data-font]');
    if (fontBtn) {
      const family = fontBtn.dataset.font;
      await D.ensureFont(family, o.fontWeight, o.fontStyle);
      setProp({ fontFamily: family }, { commitNow: true });
      renderProps();
      return;
    }
    const sw = e.target.closest('[data-swapart]');
    if (sw) { await swapArt(o, sw.dataset.swapart, sw.dataset.dark); return; }
    const pal = e.target.closest('[data-pal]');
    if (pal) {
      const c = pal.dataset.c;
      ({
        // Letters selected while typing: only those (as B does; it coloured the whole line. QA 26 Nov).
        fill: () => (isText(o) && o.isEditing && o.setSelectionStyles && o.selectionEnd > o.selectionStart
          ? colourRange(o, o.selectionStart, o.selectionEnd, c) : setProp({ fill: c }, { commitNow: true })),
        stroke: () => setProp({ stroke: c, strokeWidth: o.strokeWidth || 2, strokeUniform: true, paintFirst: 'stroke' }, { commitNow: true }),
        bg: () => setProp({ backgroundColor: c }, { commitNow: true }),
        border: () => setProp({ maskBorderColor: c, maskBorder: o.maskBorder || 4 }, { commitNow: true }),
        word: () => { setWordColour(o, c); commit(); },
      })[pal.dataset.pal]();
      renderProps();
      return;
    }
    const fxBtn = e.target.closest('[data-fx]');
    if (fxBtn && isText(o)) {
      if (finTextFoil(o)) return; // (#340 part 7: the styles are switched off while the text has a foil; the row is greyed)
      const fx = textFxProps(o, fxBtn.dataset.fx);
      o.set({ shadow: null, stroke: null, strokeWidth: 0 });
      setProp(fx, { commitNow: true });
      renderProps();
      return;
    }
    const wordBtn = e.target.closest('[data-word]');
    if (wordBtn) {
      const i = Number(wordBtn.dataset.word);
      st.wordSel = st.wordSel === i ? null : i;
      st.wordSelAt = st.wordSel == null ? null : { text: o.text, start: wordsOf(o)[i].start };
      renderProps();
      return;
    }
    const bgShapeBtn = e.target.closest('[data-bgshape]');
    if (bgShapeBtn) {
      setProp({ bgShape: bgShapeBtn.dataset.bgshape }, { commitNow: true });
      renderProps();
      return;
    }
    const maskBtn = e.target.closest('[data-mask]');
    if (maskBtn) {
      const m = maskBtn.dataset.mask;
      setProp({ mask: m === 'none' ? null : m }, { commitNow: true });
      renderProps();
      return;
    }
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.fillmode) {
      const grad = isGradient(o.fill);
      if (btn.dataset.fillmode === 'gradient' && !grad) {
        const base = typeof o.fill === 'string' && o.fill !== 'transparent' ? toHex(o.fill) : D.ACCENT;
        setProp({ fill: makeGradient(base, base === D.ACCENT ? '#fcc419' : D.ACCENT) }, { commitNow: true });
      }
      if (btn.dataset.fillmode === 'solid' && grad) setProp({ fill: o.fill.colorStops[0].color }, { commitNow: true });
      renderProps();
      return;
    }
    if (btn.dataset.toggle) {
      const tg = btn.dataset.toggle;
      if (tg === 'bold' && o.isEditing && o.selectionEnd > o.selectionStart) {
        // Letters selected while typing: only those (as Ctrl+B).
        await boldRange(o, o.selectionStart, o.selectionEnd);
        renderProps();
        return;
      }
      if (tg === 'bold') {
        const weight = o.fontWeight === 'bold' || Number(o.fontWeight) >= 600 ? 'normal' : 'bold';
        await D.ensureFont(o.fontFamily, weight, o.fontStyle);
        setProp({ fontWeight: weight }, { commitNow: true });
      }
      if (tg === 'italic') setProp({ fontStyle: o.fontStyle === 'italic' ? 'normal' : 'italic' }, { commitNow: true });
      if (tg === 'underline') setProp({ underline: !o.underline }, { commitNow: true });
      renderProps();
      return;
    }
    if (btn.dataset.align) {
      setProp({ textAlign: btn.dataset.align }, { commitNow: true });
      renderProps();
      return;
    }
    if (btn.dataset.alignTo) { alignSelected(btn.dataset.alignTo); return; }
    if (btn.dataset.distribute) { distributeSelected(btn.dataset.distribute); return; }
    const act = btn.dataset.act;
    if (act === 'group') { groupSelected(); return; }
    if (act === 'ungroup') { ungroupSelected(); return; }
    if (act === 'center-h') centerSelected('h');
    if (act === 'center-v') centerSelected('v');
    if (act === 'flip-x') setProp({ flipX: !o.flipX }, { commitNow: true });
    if (act === 'flip-y') setProp({ flipY: !o.flipY }, { commitNow: true });
    if (['up', 'down', 'top', 'bottom'].includes(act)) layer(act);
    if (act === 'duplicate') duplicateSelected();
    if (act === 'delete') removeSelected();
    if (act === 'fit') fitToArea(o);
    if (act === 'straighten') { setProp({ curve: 0 }, { commitNow: true }); renderProps(); }
    if (act === 'word-bold') {
      const words = wordsOf(o);
      followWordSel(o, words);
      const w = words[st.wordSel];
      if (w) await boldRange(o, fabricAt(o, w.start), fabricAt(o, w.end));
      renderProps();
      return;
    }
    if (act === 'reset-words') { st.wordSel = null; o.set({ styles: {} }); o.dirty = true; canvas.requestRenderAll(); commit(); renderProps(); }
    if (act === 'crop') startCrop(o);
    if (act === 'removebg') await removeImageBackground(o);
    if (act === 'boost') await boostImage(o);
    if (act === 'reset-adjust') { applyFilterState(o, { ...filterState(o), brightness: 0, contrast: 0, saturation: 0, gray: false, sepia: false }, { now: true }); renderProps(); }
  }));

  // ---------- Layers ----------
  function shapeName(o) {
    if (o.name === 'Background') return t('layers.background');
    // (An icon from the library is named by its id, "icon:building-skyscraper": shown as "Icon". QA 26 Nov.)
    if (/^icon:/.test(o.name || '')) return t('layer.icon');
    if (o.type === 'group' && !isSticker(o)) return t('layers.group', { n: o.size() });
    if (isSticker(o)) {
      const sk = SK.STICKERS.find((x) => 'sticker:' + x.id === o.name);
      return sk ? tr(sk.name) : t('tool.stickers');
    }
    // (#355: a vector design's pieces by what the workshop does with them.)
    if (o.vecId) return tEd(o.vecRole === 'cut' ? 'ed.vecCut' : o.vecRole === 'score' ? 'ed.vecScore' : 'ed.vecEngrave');
    const def = Object.values(D.SHAPES).find((s) => s.name.en === o.name);
    return def ? tr(def.name) : o.name || t('panel.shape');
  }
  function layerName(o) {
    if (isText(o)) {
      // (Cut by whole characters, with "…" when it's longer: "100%" isn't shown as "1". QA 25 Nov.)
      const all = Array.from(o.text.replace(/\s+/g, ' '));
      // (In its own direction, between isolates: "Happy Birthday 2026!" kept its "!" at its end on the Arabic page, and
      // a cut Arabic line its "…" at its own end on the English one. QA 26 Nov.)
      // (Arabic quotes «…» on the Arabic page, “…” on the English one: #135.)
      const [qo, qc] = POD.lang === 'ar' ? ['«', '»'] : ['“', '”'];
      return `${qo}\u2068${all.length > 28 ? `${all.slice(0, 27).join('')}…` : all.join('')}\u2069${qc}`;
    }
    // (A ready design's picture: "Design picture", not its file name "art:trees-holly-plaid". Owner, 26 Nov.)
    if (/^art:/.test(o.name || '')) return t('layer.art');
    if (o.type === 'image') return o.name || t('panel.image');
    return shapeName(o);
  }
  const LOCK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const UNLOCK_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>';
  // Pressing a layer or side button right after typing in a field: leaving the field saves the change,
  // which would draw these lists again under the pointer, and the browser then drops the click. While a
  // press inside them lasts, they are drawn again only once it is over.
  // (var and function declarations: these lists can be drawn while the editor is still starting.)
  var pressIn = null; // eslint-disable-line no-var
  var deferred = new Map(); // eslint-disable-line no-var
  document.addEventListener('pointerdown', (e) => { pressIn = ['layers', 'side-tabs'].find((id) => $(id) && $(id).contains(e.target)) || null; }, true);
  // The hold lasts until the click has been handled: on phones the field loses focus after the finger
  // lifts (when the browser sends its mouse events), just before the click.
  var pressTimer = null; // eslint-disable-line no-var
  function endPress(ms) {
    if (!pressIn) return;
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      pressIn = null;
      for (const [id, fn] of [...deferred]) { deferred.delete(id); fn(); }
    }, ms);
  }
  document.addEventListener('click', () => endPress(0), true);
  document.addEventListener('pointerup', () => endPress(700), true);
  document.addEventListener('pointercancel', () => endPress(0), true);
  function heldOff(id, fn) {
    if (!pressIn || pressIn !== id) return false;
    (deferred || (deferred = new Map())).set(id, fn);
    return true;
  }
  function renderLayers() {
    if (heldOff('layers', renderLayers)) return;
    const objs = canvas.getObjects().slice().reverse();
    const sel = canvas.getActiveObjects();
    $('layers').innerHTML = objs.length
      ? objs.map((o, i) => {
          const locked = o.selectable === false;
          // (#355: a vector design's cut line: a lock that can't be opened, and no delete.)
          const fixed = fixedPiece(o);
          const ctl = fixed
            ? `<i class="l-fixed" role="img" title="${esc(tEd('ed.vecFixed'))}" aria-label="${esc(tEd('ed.vecFixed'))}">${LOCK_ICON}</i>`
            : `<button data-lock class="${locked ? 'on' : ''}" title="${esc(t(locked ? 'layers.unlock' : 'layers.lock'))}" aria-label="${esc(t(locked ? 'layers.unlock' : 'layers.lock'))}">${locked ? LOCK_ICON : UNLOCK_ICON}</button>
            <button data-del title="${esc(t('layers.delete'))}" aria-label="${esc(t('layers.delete'))}">✕</button>`;
          // (#340 F4: a finish-only part kept aside under 1,000 is hidden on the page, so its row is not offered either; its place is kept.)
          return `<li data-i="${objs.length - 1 - i}" class="${sel.includes(o) ? 'active' : ''} ${locked ? 'locked' : ''}"${o.finishOnly && o.finishKept ? ' hidden' : ''}>
            <span class="grip" data-grip title="${esc(t('layers.drag'))}" aria-label="${esc(t('layers.drag'))}">⋮⋮</span>
            ${glossLayerTag(o) ? `<span class="l-name"><span dir="auto" class="lname">${esc(layerName(o))}</span>${glossLayerTag(o)}</span>` : `<span dir="auto" class="lname">${esc(layerName(o))}</span>`}
            ${ctl}
          </li>`;
        }).join('')
      : `<li style="cursor:default" class="muted"><span>${esc(t('layers.empty'))}</span></li>`;
  }
  // Drag a layer by its handle to change the stacking order (mouse and touch).
  $('layers').addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip) return;
    const li = grip.closest('li');
    const list = $('layers');
    const items = [...list.querySelectorAll('li[data-i]')];
    if (items.length < 2) return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    const from = items.indexOf(li);
    let to = from;
    li.classList.add('dragging');
    const move = (ev) => {
      const y = ev.clientY;
      to = items.length - 1;
      for (let k = 0; k < items.length; k++) {
        const r = items[k].getBoundingClientRect();
        if (y < r.top + r.height / 2) { to = k; break; }
      }
      items.forEach((it, k) => it.classList.toggle('drop-before', k === to && to !== from && to < from));
      items.forEach((it, k) => it.classList.toggle('drop-after', k === to && to !== from && to > from));
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      items.forEach((it) => it.classList.remove('dragging', 'drop-before', 'drop-after'));
      if (to === from) return;
      // The list shows the top layer first; canvas order is the reverse.
      const o = canvas.getObjects()[Number(li.dataset.i)];
      const n = canvas.getObjects().length;
      canvas.moveTo(o, n - 1 - to);
      canvas.requestRenderAll();
      commit();
      renderLayers();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });
  $('layers').addEventListener('click', (e) => {
    if (e.target.closest('[data-grip]')) return;
    const li = e.target.closest('[data-i]');
    if (!li) return;
    const o = canvas.getObjects()[Number(li.dataset.i)];
    if (!o) return;
    const locked = o.selectable === false;
    if (fixedPiece(o)) return; // (#355: nothing to do with the piece's edge here)
    if (e.target.closest('[data-lock]')) return setLocked(o, !locked);
    if (e.target.closest('[data-del]')) {
      st.silent = true;
      if (canvas.getActiveObjects().includes(o)) canvas.discardActiveObject();
      canvas.remove(o);
      st.silent = false;
      commit();
      renderProps();
      return;
    }
    if (locked) return;
    canvas.setActiveObject(o);
    canvas.requestRenderAll();
    renderProps();
    renderLayers();
  });

  // ==========================================================================================================================
  // Finishes (#340; the engine was built for #306's raised gloss): the Print | Gloss switch, the Finishes layer, the tick row and the
  // tint. Management's decision (6 Dec 2026, "Yes and do recommended for all"): finishes are on letterheads and folders only, from
  // 1,000 copies, behind the server's one switch. Its numbers are in public/js/gloss-rules.js (window.POD_GLOSS, shared with the
  // server), its words in public/js/i18n-gloss.js (the gloss.* keys, for now), its look in the css block headed "Raised gloss (#306)".
  // The look and the controls stay #306's in this stage; later stages replace them (cards and colours, the row and the packs, the
  // looks, the black card, the preview, the proof).
  //
  // THE SWITCH IS THE CATALOGUE: if the product as served has no `finishes` (the server's switch is off, or the product has none),
  // glossCfg() is null and every function below returns at once: the editor then behaves exactly as before and saves the same
  // design byte for byte. Under the product's minimum copies (finishes.min, 1,000) the layer is not offered either (the greyed state
  // is a later stage).
  //
  // WHAT IS SAVED: `finish: '<pass>'` (and `finishOnly: true` for a part with no print under it) on the objects (EXTRA_PROPS), never
  // false or empty. NOT saved: the layer being shown (st.glossLayer), the lock flags, the picture of each tint.
  // ==========================================================================================================================

  /**
   * The copies of the item for the finishes (#340): every quantity line together ("500 + 500" is 1,000). Read without touching
   * st.qty while the page is still loading (no size picked yet).
   */
  function finCopies() {
    if (!st.product || !st.sizeId) return 0;
    if (!st.qty) return Math.max(0, Number((sizeById(st.sizeId) || {}).copies) || 0);
    return copiesIn(qtyLines());
  }
  /**
   * The finishes setup of the product on screen, or null when there is none (see "THE SWITCH IS THE CATALOGUE" above).
   * Returns { fin (product.finishes), rules (POD_GLOSS.config for the product), lamOpt (the lamination option this product has,
   * or null), sides (side ids that take a finish), on (the item's copies reach finishes.min) }. Called by almost everything below,
   * and by optionsPrice() and pillRoom(), so it is cheap. The name stays glossCfg for now (#340: renamed in a later stage).
   */
  function glossCfg() {
    if (!window.POD_GLOSS || !st.product || !st.product.finishes) return null;
    const rules = POD_GLOSS.config(st.product.id);
    if (!rules) return null;
    const fin = st.product.finishes;
    const lamOpt = fin.lamination ? (st.product.options || []).find((o) => o.id === fin.lamination.option) || null : null;
    return { fin, rules, lamOpt, sides: rules.sides, on: finCopies() >= fin.min };
  }
  /** The side ids that take a finish now ([] when the product has none or the copies are under the minimum). */
  const glossSidesNow = () => { const G = glossCfg(); return G && G.on ? G.sides : []; };
  /** Does the side shown (or the given side id) take a finish now? */
  const glossHere = (id = st.side) => glossSidesNow().includes(id);
  /** Is the pill with Print | Gloss on screen (phones: a side that takes a finish)? Used by pillRoom(). */
  // (#340 F4, Management's decision 6 Dec 2026, question 23: under 1,000 copies the pill still shows, with its «تشطيبات» half greyed and
  // tagged «من ١٬٠٠٠»; it has no layer, no looks and no price then. A paid order being revised keeps only the finishes it has: no pill.)
  const glossPillShown = () => { const G = glossCfg(); return Boolean(G && !st.product.embroidery && !st.revise && G.sides.includes(st.side)); };
  const glossPillOn = () => glossPillShown();
  /** The words for a side inside a sentence ("the front", «الوش الأمامي»). */
  const glossSideWord = (id = st.side) => t('gloss.side.' + id);

  /**
   * The passes used on one side (#340): the finish ids of the parts that count there (the live canvas for the side shown, the kept
   * design for another; a finish-only part counts, a photo never does), as a Map pass -> number of top-level parts (a group is one).
   */
  function finPassesOn(sideId) {
    const out = new Map();
    const list = sideId === st.side ? canvas.getObjects().filter(glossCounts) : (st.designs[sideId] || []).filter((o) => o && o.visible !== false && (o.finishOnly === true || o.finish));
    for (const o of list) if (o.finish) out.set(o.finish, (out.get(o.finish) || 0) + 1);
    return out;
  }
  /** The passes used anywhere on the item, in finishes.passes order (each pass counts once, however many parts and sides). */
  function finPassesUsed() {
    const G = glossCfg();
    if (!G || !G.on) return [];
    const seen = new Set();
    G.sides.forEach((sid) => finPassesOn(sid).forEach((n, pass) => seen.add(pass)));
    return G.fin.passes.filter((p) => seen.has(p));
  }
  /**
   * What the finishes add to the price of the item (#340): one line per pass used (once per item, whatever the number of parts and
   * sides), its price from POD_GLOSS.passPrice (the mirror of the server's rule), and the total (null when a price is unknown).
   */
  function finishTotal() {
    const G = glossCfg();
    if (!G || !G.on) return { lines: [], total: 0 };
    const copies = finCopies();
    const lines = finPassesUsed().map((pass) => ({ pass, price: POD_GLOSS.passPrice(G.fin.prices, st.product.sizes, pass, copies, G.fin.min) }));
    return { lines, total: lines.some((l) => l.price == null) ? null : Math.round(lines.reduce((n, l) => n + l.price, 0) * 100) / 100 };
  }

  /**
   * The text of the line under the pill on a phone, or ['', '']: on the Finishes layer with nothing finished, "nothing shines yet" +
   * "the finish follows" (g02c-2). Returns [bold line, normal line]. With something finished there is no line on a phone (g03): the
   * meter takes its place.
   */
  function glossNoteText() {
    const G = glossCfg();
    if (!G || !glossPillShown() || !G.on || st.finRowOpen) return ['', '']; // (#340 fact 1: with the finish row open the room goes to the design)
    // (#340 F7a: the black card says its note in the pill's place; F7b: a design that is only a photo there says why nothing can be tapped, the photo's own line)
    if (finBlackCard()) return finOnePicture() ? [t('black.photo'), ''] : ['', ''];
    if (st.glossLayer) return glossAny() ? ['', ''] : [finOnePicture() ? t('finish.onePicture') : t('finish.empty'), ''];
    return st.glossPrintNote && !glossAny() ? [t('finish.printNote'), ''] : ['', ''];
  }
  /**
   * #340 Part 1 (UX spec, "The whole design is one uploaded picture"): the design is ONE picture that is a photo (no other part, nothing finished):
   * there is nothing to tap but the picture, so the line `finish.onePicture` says so and what to do (draw shapes or type words). On the black card the
   * photo is hidden (blackHidden) and the line is the photo's own, `black.photo`. A logo is a part that takes a finish, so it is not this case.
   */
  function finOnePicture() {
    const parts = canvas.getObjects().filter((o) => o.name !== '__cropper' && (o.visible !== false || o.blackHidden));
    return parts.length === 1 && parts[0].type === 'image' && glossKindOf(parts[0]) === 'photo' && !glossAny();
  }
  /** Is the line under the pill shown? (phone, no sheet open.) Used by pillRoom(). */
  const glossNoteOn = () => Boolean(MOBILE.matches && !st.sheet && glossNoteText().some(Boolean));
  /** Is there anything finished on the side shown (a printed element with a finish, or a finish-only shape)? */
  const glossAny = () => canvas.getObjects().some((o) => o.finishOnly || (finOnly(o) && o.visible !== false) || (o.finish && glossKindOf(o) !== 'photo'));

  /**
   * Draws the line under the pill (phone), and moves the design area to make room for it (fit() reads pillRoom()). Called from
   * renderOptions(), setSheet() and when something is finished or selected. (#340: there is no Inside page any more, so the old
   * second line about it is always hidden.)
   */
  let glossRoomKey = '';
  let finLamWas = 'null'; // (#340 F5: the kind that locks the lamination chips at the last refresh, so they are drawn again when it changes)
  let glossOnWas = false; // (#340: whether the finishes were on at the last refresh, see glossRefresh)
  function renderGlossNote() {
    const note = $('gloss-note');
    const inside = $('gloss-inside-note');
    if (!note || !inside) return;
    const [bold, plain] = glossNoteText();
    const showNote = Boolean(MOBILE.matches && !st.sheet && (bold || plain));
    note.hidden = !showNote;
    note.innerHTML = showNote ? `${bold ? `<b>${esc(bold)}</b>` : ''}${bold && plain ? '<br>' : ''}${plain ? esc(plain) : ''}` : '';
    inside.hidden = true;
    inside.textContent = '';
    const key = `${showNote}|${glossPillOn()}|${showNote ? note.offsetHeight : 0}`; // (#340: the note's real height is part of the key: a tall product on a narrow phone wraps it to three lines, and its room must follow so it never covers the design)
    if (key !== glossRoomKey) { glossRoomKey = key; requestAnimationFrame(() => fit()); }
  }

  /**
   * Brings the finish notes up to date after a change to the design (called by refreshChrome, so after every commit): the line under
   * the pill on a phone, and on a computer the text under the switch ("Nothing shines yet" becomes "Tap any word…" once something
   * shines). Only the text is set: the chips are not redrawn, so a focused half keeps its focus. A no-op without finishes.
   */
  function glossRefresh() {
    const G = glossCfg();
    // (#340: the quantity decides whether the product takes finishes now (1,000 copies, all lines together): when that flips, the pill
    // and the layer come or go, so the options are drawn again once.)
    const onNow = Boolean(G && G.on);
    if (onNow !== glossOnWas) { glossOnWas = onNow; renderOptions(); renderLayers(); renderProps(); }
    const lamNow = String(finLamLock());
    if (lamNow !== finLamWas) { finLamWas = lamNow; renderOptions(); } // (the main Undo can put a finish back or take it away without a word from us)
    if (!G) { if ($('gloss-note') && !$('gloss-note').hidden) renderGlossNote(); renderFinishChip(); renderFinishRow(); renderFinishList(); return; }
    renderGlossNote();
    if (st.glossLayer && glossHere() && !$('method-field').hidden) $('method-note').textContent = finLayerNote();
    renderFinishChip();
    renderFinishRow();
    renderFinishList();
  }
  /** The computer's text under the switch on the Finishes layer: what to do (nothing used yet / something used) and that a finish follows its part. */
  const finLayerNote = () => (finBlackCard() ? (finOnePicture() ? `${t('black.layerNote')} ${t('black.photo')}` : t('black.layerNote')) : finOnePicture() ? t('finish.onePicture') : `${glossAny() ? t('finish.layerNote') : t('finish.empty')} ${t('finish.follows')}`);
  /** The tag on the greyed half: «من ١٬٠٠٠» (finish.from). */
  const finFromText = () => t('finish.from', { n: POD.num((glossCfg() || { fin: { min: 1000 } }).fin.min) });
  /**
   * The Print | Finishes halves (#340 F4, part 1): chips in #method-field (computer) and the pill (phone). Under the minimum the
   * «تشطيبات» half is greyed (aria-disabled, still focusable) with the tag «من ١٬٠٠٠»; a tap on it asks (askFinishMin). No price on a half.
   * Called from renderOptions() when the side takes a finish.
   */
  function renderGlossSwitch() {
    const G = glossCfg();
    if (finBlackCard() && G.on) { // (#340 F7a: no pill on the black card: nothing is printed on it. One line says so, in the pill's place beside the chip: black.layerNote)
      const lab0 = t('finish.layerName', { side: finSideWord() });
      $('method-field').querySelector('label').textContent = lab0.charAt(0).toUpperCase() + lab0.slice(1);
      $('method-chips').innerHTML = '';
      $('method-pill').innerHTML = `<span class="finish-black-note" role="status">${esc(t('black.layerNote'))}</span>`;
      $('method-note').textContent = t('black.layerNote');
      $('method-note').hidden = false;
      renderFinishChip();
      return;
    }
    const now = st.glossLayer && G.on ? 'gloss' : 'print';
    const names = ['print', 'gloss'];
    const grey = (m) => m === 'gloss' && !G.on;
    const half = (m) => `${esc(t(m === 'gloss' ? 'finish.layer' : 'emb.print'))}${grey(m) ? ` <span class="finish-from">${esc(finFromText())}</span>` : ''}`;
    const aria = (m) => (grey(m) ? ' aria-disabled="true"' : '');
    const lab = t('finish.layerName', { side: finSideWord() });
    $('method-field').querySelector('label').textContent = lab.charAt(0).toUpperCase() + lab.slice(1); // (English: «Sheet finishes»; Arabic has no capitals)
    $('method-chips').innerHTML = names.map((m) => `<button type="button" class="chip ${m === now ? 'active' : ''}${grey(m) ? ' finish-grey' : ''}" data-method="${m}" aria-pressed="${m === now}"${aria(m)}>${half(m)}</button>`).join('');
    $('method-pill').innerHTML = names.map((m) => `<button type="button" class="side-tab ${m === now ? 'active' : ''}${grey(m) ? ' finish-grey' : ''}" data-method="${m}" aria-pressed="${m === now}"${aria(m)}>${half(m)}</button>`).join('');
    $('method-note').textContent = st.glossLayer && G.on ? finLayerNote() : '';
    $('method-note').hidden = !(st.glossLayer && G.on);
    renderFinishChip();
  }
  /** «تشطيبات الورقة» / «تشطيبات وش الفولدر»: the layer's name for the panel's heading (the letterhead is a sheet, the folder has its front). */
  function finSideWord() {
    const id = st.product.id === 'letterhead' ? 'sheet' : st.side;
    const k = 'finish.side.' + id;
    const v = t(k);
    return v !== k ? v : tr(sideDef().name);
  }

  // ==========================================================================================================================
  // F4 (#340): the chip, the product sheet's «التشطيبات» row, the minimum (under 1,000), the lowering gate and the kept parts.
  // Management's approval (6 Dec 2026, "Yes and do recommended for all"; questions 23 and 24): under 1,000 the finishes show greyed with
  // their reason and a way to 1,000; lowering under 1,000 with finishes placed asks first; the parts are kept (never lost) while
  // the order has none, and come back only when she says so.
  // ==========================================================================================================================

  /** The finishes' minimum copies of the product on screen (1,000). */
  const finMin = () => ((glossCfg() || {}).fin || {}).min || 1000;
  /** The unit word's family for the product's texts: «ورقة» (letterheads) or «فولدر» (folders). */
  const finUnitKey = () => (st.product.id === 'folders' ? 'folders' : 'sheets');
  /** "500 sheets" / «٥٠٠ ورقة»: the product's own pack label with the number written in the page's digits (the packs' labels use Latin ones). */
  function finHave(n) {
    const z = (st.product.sizes || []).find((x) => counted(x) && x.copies === n);
    if (!z) return POD.plural(packWordHere(), n);
    // (#340 F6a review: `tr` gives an Arabic page the label in Arabic digits («١٠٠٠ ورقة»), which `\d` does not match, so the number
    // stayed ungrouped there while English read "1,000 sheets"; the approved list reads «١٬٠٠٠ ورقة» (f11, ux-spec 4.4).)
    return tr(z.label).replace(/[\d\u0660-\u0669,٬.]+/, POD.num(n));
  }
  /** The pack that is exactly the minimum, in the chosen colour (the pack she is sent to when she goes to 1,000), or null. */
  const finMinPack = () => (st.product.sizes || []).find((z) => counted(z) && z.copies === finMin() && sizeOk(st.product, st.colorId, z)) || null;
  /** The passes with a part on any side, whether the copies reach the minimum or not: Map pass -> parts. */
  function finPassesRaw() {
    const G = glossCfg();
    const out = new Map();
    if (!G) return out;
    G.sides.forEach((sid) => finPassesOn(sid).forEach((n, pass) => out.set(pass, (out.get(pass) || 0) + n)));
    return out;
  }
  /** Every top-level part of the item's sides (the canvas for the side shown, the kept designs of the others). */
  function finEach(fn) {
    canvas.getObjects().forEach((o) => { if (o.name !== '__cropper') fn(o); });
    for (const [sid, list] of Object.entries(st.designs)) if (sid !== st.side && Array.isArray(list)) list.forEach((o) => { if (o) fn(o); });
  }
  /** How many parts have a finish now (finish-only shapes included). */
  function finPlaced() {
    let n = 0;
    finEach((o) => { if ((o.finish || o.finishOnly) && o.visible !== false && !o.finishKept) n++; });
    return n;
  }
  /** The finishes kept from an earlier, bigger order: Map pass -> parts. */
  function finKeptMap() {
    const out = new Map();
    finEach((o) => { if (o.finishKept) out.set(o.finishKept, (out.get(o.finishKept) || 0) + 1); });
    return out;
  }
  /** What a set of passes adds at the given copies (the same rule as finishTotal; null when a price is missing). */
  function finPassesPrice(passes, copies) {
    const G = glossCfg();
    if (!G) return 0;
    const lines = [...passes].map((pass) => POD_GLOSS.passPrice(G.fin.prices, st.product.sizes, pass, copies, G.fin.min));
    return lines.some((v) => v == null) ? null : Math.round(lines.reduce((a, v) => a + v, 0) * 100) / 100;
  }
  /**
   * Every part's `finish` moves to `finishKept` (saved: EXTRA_PROPS lists it), finish-only parts are hidden (places kept, never in the
   * print file: withArtworkOnly hides them anyway and glossStrip drops them where there are no finishes). Takes an optional list of
   * parts (the undo of «رجّعها» keeps aside exactly the parts it brought back); returns the parts moved.
   */
  function finKeepAll(only) {
    const moved = [];
    finEach((o) => {
      if (!o.finish || (only && !only.includes(o))) return;
      o.finishKept = o.finish;
      delete o.finish;
      if (o.finishOnly) o.visible = false;
      o.dirty = true;
      moved.push(o);
    });
    return moved;
  }
  /**
   * The reverse: the kept finishes are placed again, finish-only parts shown again. Takes an optional list of parts (the undo of
   * "go on without finishes" brings back exactly the parts it kept aside, not ones kept from an earlier order); returns the parts moved.
   * (Review of F4: with no list, every kept part came back, so an undo could also bring back parts she had left aside before.)
   */
  function finBringBack(only) {
    const moved = [];
    finEach((o) => {
      if (!o.finishKept || (only && !only.includes(o))) return;
      o.finish = o.finishKept;
      delete o.finishKept;
      if (o.finishOnly) o.visible = true;
      o.dirty = true;
      moved.push(o);
    });
    return moved;
  }
  /**
   * The kept finishes are thrown away: the finish-only parts are deleted, the printed ones just lose the memory. Returns
   * { n, undo } where undo() puts back exactly what was thrown away (the deleted parts at their places in the stack, the memory on
   * the others). (Review of F4: the toast's undo was the history's step back, which undoes whatever was done last, and the history
   * starts again after a pack change; this undo does not depend on it.)
   */
  function finDropKept() {
    let n = 0;
    const gone = [];
    const cleared = [];
    st.silent = true;
    try {
      canvas.getObjects().slice().forEach((o, i) => {
        if (!o.finishKept) return;
        n++;
        if (o.finishOnly) { if (canvas.getActiveObjects().includes(o)) canvas.discardActiveObject(); gone.push({ o, i }); canvas.remove(o); } else { cleared.push({ o, pass: o.finishKept }); delete o.finishKept; o.dirty = true; }
      });
    } finally { st.silent = false; }
    const others = {};
    for (const sid of Object.keys(st.designs)) {
      if (sid === st.side || !Array.isArray(st.designs[sid])) continue;
      if (!st.designs[sid].some((o) => o && o.finishKept)) continue;
      others[sid] = st.designs[sid];
      st.designs[sid] = st.designs[sid].filter((o) => { if (o && o.finishKept) { n++; return !o.finishOnly; } return true; }).map((o) => { if (o && o.finishKept) { const { finishKept, ...rest } = o; return rest; } return o; });
    }
    const undo = () => {
      st.silent = true;
      try {
        gone.forEach(({ o, i }) => canvas.insertAt(o, Math.min(i, canvas.getObjects().length), false)); // (in the order they were in, so each lands at its old place)
      } finally { st.silent = false; }
      cleared.forEach(({ o, pass }) => { if (canvas.getObjects().includes(o)) { o.finishKept = pass; o.dirty = true; } });
      Object.assign(st.designs, others);
    };
    return { n, undo };
  }

  // ---- The quantity, saved and given back (the undo of the toasts below puts ALL her lines back as they were) ----
  const finQtySnap = () => ({ qty: JSON.parse(JSON.stringify(qtyGrid())), sizeId: st.sizeId, sizePicked: st.sizePicked });
  async function finRestoreQty(snap) {
    if (!snap) return;
    if (st.sizeId !== snap.sizeId) await changeSize(snap.sizeId);
    st.qty = JSON.parse(JSON.stringify(snap.qty));
    st.sizePicked = snap.sizePicked;
    renderOptions();
    refreshChrome();
    renderQty({ force: true });
  }
  /**
   * Undo for the toasts that moved the finishes: the inverse of the move (`inverse` runs it), the design saved as one more step, then (when
   * given) the quantity as it was. Not the history's step back: a size change in between can restart the history, and the undo must
   * always work.
   */
  const finUndoStep = (inverse, restoreQty) => serial(async () => {
    if (restoreQty) await finRestoreQty(restoreQty);
    inverse();
    commit();
    renderOptions();
    renderLayers();
    renderProps();
    refreshChrome();
    renderQty({ force: true });
  });

  /**
   * The gate for every change of the item's copies (#340 part 3, point 3; Management's question 24): resolves true when the change may go
   * on. Going from the minimum or more to under it with finishes placed asks first (finish.less.*): «Keep {n}» (no) changes nothing,
   * «Go on without finishes» (yes) keeps every part's finish aside (finishKept), hides the finish-only parts, and says so with an
   * undo that puts everything back, copies included. `from` is the copies before the change (a typed
   * box is already changed live, so the caller says what it was). Called from the size chips, the steppers and the line edits; the
   * pack switch (packSwitch / cheapestPacks) keeps the item's copies exactly, so it never lowers them and needs no ask.
   */
  /** Would going to `next` copies (from `from`) ask? A plain check so a change that needs no question stays as immediate as it always was. */
  const finNeedsAsk = (next, from = finCopies()) => Boolean(glossCfg()) && !st.revise && from >= finMin() && next < finMin() && (finPlaced() > 0 || finBlackCard());
  async function beforeCopiesChange(next, { from = finCopies(), snap = null } = {}) {
    const min = finMin();
    if (!finNeedsAsk(next, from)) return true;
    // (#340 F7a: the black card is made from 1,000 up: fewer is never asked, it is refused with the reason; she picks another paper first)
    if (finBlackCard()) { toast(t('black.packWhy', { n: POD.num(min) })); return false; }
    const only = [];
    finEach((o) => { if (o.finishOnly && o.finish && o.visible !== false) only.push(o); });
    const unit = finUnitKey();
    const n = POD.num(min);
    const body = [t('finish.less.body.' + unit, { n, have: finHave(next) }), only.length ? plural('finish.less.only', only.length) : ''].filter(Boolean).join(' ');
    const yes = await POD.ask({ title: t('finish.less.title', { n }), text: body, yes: t('finish.less.yes'), no: t('finish.less.no.' + unit, { n }) });
    if (!yes) return false;
    const kept = finKeepAll();
    if (st.glossLayer) setGlossLayer(false);
    commit();
    renderLayers();
    renderProps();
    toast(t('finish.less.done', { n }), undefined, { label: t('cp.undo'), run: finUndoStep(() => finBringBack(kept), snap) });
    return true;
  }

  /** The gate for a change made by a tap (the steppers, a size chip): `next` is the copies after it; its undo is the quantity as it is now. */
  function finGate(next) {
    return beforeCopiesChange(next, { from: finCopies(), snap: finQtySnap() });
  }
  /** What a tap on a size chip makes the copies: a single line follows the chip (qtyFollow), several lines stay as they are. */
  function finCopiesAfterPick(sizeId) {
    const z = sizeById(sizeId);
    const lines = qtyLines();
    if (z && counted(z) && lines.length === 1 && lines[0].color === st.colorId && lines[0].size === st.sizeId) return lines[0].qty * z.copies;
    return finCopies();
  }

  // ---- Going to the minimum (the row's full-width button and the pill's dialog) ----
  /** The item's total once it is ONE pack of the minimum: the pack's price and what the placed finishes add at that count. */
  function finMinTotal() {
    const pack = finMinPack();
    if (!pack) return 0;
    const base = cappedTotal([{ color: st.colorId, size: pack.id, qty: 1 }]);
    const add = finPassesPrice(finPassesRaw().keys(), pack.copies);
    return base + (add || 0);
  }
  /**
   * Makes the quantity ONE pack of the minimum (her other quantity lines are replaced) and says so, with an Undo that puts every
   * line back as it was. Acts at once (Management: the full-width button "acts at once").
   */
  async function finGoMin() {
    const pack = finMinPack();
    const G = glossCfg();
    if (!pack || !G || G.on) return false;
    const snap = finQtySnap();
    if (pack.id !== st.sizeId) await changeSize(pack.id);
    st.sizePicked = true;
    st.qty = { [st.colorId]: { [pack.id]: 1 } };
    renderOptions();
    refreshChrome();
    renderQty({ force: true });
    toast(t('finish.minDone.' + finUnitKey(), { n: POD.num(finMin()) }), undefined, { label: t('cp.undo'), run: serial(() => finRestoreQty(snap)) });
    return true;
  }
  /** The pill's greyed half: asks (POD.ask) and, on yes, goes to the minimum. Nothing changes by itself (Escape, Back, tap outside = «مش دلوقتي»). */
  async function askFinishMin() {
    const G = glossCfg();
    if (!G || G.on || !finMinPack()) return false;
    const unit = finUnitKey();
    const n = POD.num(finMin());
    const yes = await POD.ask({ title: t('finish.minAsk.title.' + unit, { n }), text: t('finish.minWhy.' + unit, { n }), yes: t('finish.minGo.' + unit, { n, price: money(finMinTotal()) }), no: t('finish.minAsk.no') });
    return yes ? finGoMin() : false;
  }

  // ---- The chip at the far end of the pill's row: «٤ تشطيبات، +٣٬٤٠٠ ج.م.» ----
  /** The chip shows on a phone while finishes are used (either layer): the count and what they add; the count only when the whole text does not fit one line. */
  function renderFinishChip() {
    const el = $('finish-chip');
    if (!el) return;
    const G = glossCfg();
    const fin = G && G.on ? finishTotal() : null;
    const n = fin ? fin.lines.length : 0;
    const show = Boolean(fin && n > 0 && fin.total != null && MOBILE.matches && glossPillShown() && !$('method-pill').hidden);
    el.hidden = !show;
    if (!show) { el.textContent = ''; return; }
    const count = plural('finish.count', n);
    el.textContent = t('finish.chip', { count, price: money(fin.total) });
    el.dataset.full = '1';
    // The room beside the pill: the whole text when it fits on one line, else the count alone (Part 1's biggest case).
    const bar = el.parentElement.getBoundingClientRect();
    const pill = $('method-pill').getBoundingClientRect();
    const rtl = document.documentElement.dir === 'rtl';
    const room = (rtl ? pill.left - bar.left : bar.right - pill.right) - 24;
    if (el.offsetWidth > room) { el.textContent = count; el.dataset.full = '0'; }
  }

  // ---- The product sheet's row ----
  const FIN_KINDS = ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'];
  const finIsFoil = (kind) => kind === 'raisedfoil' || kind === 'hotfoil';
  /** What each of the four kinds shows in the row: its price (one per kind; a foil's is per colour), and what is in the design. */
  function finRowKinds() {
    const G = glossCfg();
    const copies = finCopies();
    const used = finPassesRaw();
    const priceNow = (pass) => (G.on ? POD_GLOSS.passPrice(G.fin.prices, st.product.sizes, pass, copies, G.fin.min) : null);
    const out = [];
    for (const kind of FIN_KINDS) {
      const passes = G.fin.passes.filter((p) => POD_GLOSS.passKind(p) === kind);
      if (!passes.length) continue;
      const mine = passes.filter((p) => used.has(p));
      const parts = mine.reduce((a, p) => a + used.get(p), 0);
      const adds = G.on && mine.length ? finPassesPrice(mine, copies) : null;
      out.push({ kind, pass: mine[0] || passes[0], passes: mine, price: priceNow(passes[0]), parts, adds, foil: finIsFoil(kind) });
    }
    return out;
  }
  /** «في تصميمك: جزئين» (a foil: its colours too). */
  function finInDesign(k) {
    const colours = k.foil ? k.passes.map((p) => t('foil.' + POD_GLOSS.passColour(p))).join(POD.lang === 'ar' ? '، ' : ', ') : '';
    const what = `${plural('finish.parts', k.parts)}${colours ? ` (${colours})` : ''}`;
    return t('finish.inDesign', { what });
  }
  /** The row's HTML, or '' (no row: switch off, another product, a book, a name list). */
  function finRowHtml() {
    const G = glossCfg();
    if (!G || st.product.embroidery || !window.POD_FINISH_MARK || (st.product.merge && st.mergeList)) return '';
    const kinds = finRowKinds();
    const used = kinds.filter((k) => k.passes.length);
    const lang = POD.lang;
    const unit = finUnitKey();
    const n = POD.num(G.fin.min);
    // A paid order being revised: only the finishes the order has, no prices, and why they can't be added or removed.
    if (st.revise) {
      if (!used.length) return '';
      return `<div class="finish-row" data-finish-row="paid"><h3 class="finish-row-h">${esc(t('finish.words'))}</h3><ul class="finish-info">${used.map((k) => `<li class="finish-line used">${POD_FINISH_MARK.html(k.pass, lang)}<span class="finish-name"><b>${esc(t('finish.' + k.kind))}</b><small>${esc(finInDesign(k))}</small></span></li>`).join('')}</ul><p class="muted small finish-help">${esc(t('finish.paid'))}</p></div>`;
    }
    const kept = finKeptMap();
    const keptCount = kept.size;
    let keep = '';
    if (keptCount) {
      keep = `<p class="finish-kept" data-finish-kept>${esc(t('finish.kept', { count: plural('finish.count', keptCount) }))}</p>`;
      if (G.on) {
        const back = finPassesPrice(kept.keys(), finCopies());
        keep += `<div class="finish-kept-btns"><button type="button" class="btn btn-primary" data-finish-back>${esc(t('finish.kept.back', { price: money(back == null ? 0 : back) }))}</button><button type="button" class="btn" data-finish-drop>${esc(t('finish.kept.drop'))}</button></div>`;
      }
    }
    const rows = kinds.map((k) => {
      const mark = POD_FINISH_MARK.html(k.pass, lang);
      const sub = k.passes.length ? finInDesign(k) : t(`finish.${k.kind}.sub`);
      let end = '';
      if (!G.on) end = `<span class="finish-tag">${esc(finFromText())}</span>`; // (never struck through)
      else if (k.passes.length && k.adds != null) end = `<b class="finish-price">+${esc(money(k.adds))}</b>`;
      else if (k.price == null) end = `<span class="finish-noprice">${esc(t('finish.noPrice'))}</span>`;
      else end = `<b class="finish-price">${esc(k.foil ? t('finish.perColour', { price: money(k.price) }) : `+${money(k.price)}`)}</b>`;
      return `<li class="finish-line${k.passes.length ? ' used' : ''}" data-finish-kind="${k.kind}">${mark}<span class="finish-name"><b>${esc(t('finish.' + k.kind))}</b><small>${esc(sub)}</small></span>${end}</li>`;
    }).join('');
    const total = finishTotal();
    const sum = G.on && total.lines.length && total.total != null ? `<p class="finish-sum" data-finish-sum><b>${esc(t('finish.sum', { count: plural('finish.count', total.lines.length), price: money(total.total) }))}</b></p>` : '';
    const min = !G.on && finMinPack()
      ? `<p class="finish-why">${esc(t('finish.minWhy.' + unit, { n }))}</p><button type="button" class="btn btn-block finish-min" data-finish-min>${esc(t('finish.minGo.' + unit, { n, price: money(finMinTotal()) }))}</button>`
      : '';
    const go = G.on ? `<button type="button" class="btn finish-go" data-finish-go>${esc(t('finish.go'))}</button>` : '';
    return `<div class="finish-row" data-finish-row="${G.on ? 'on' : 'min'}"><h3 class="finish-row-h">${esc(t('finish.words'))}</h3>${keep}${min}${go}<ul class="finish-info">${rows}</ul>${sum}<p class="muted small finish-help">${esc(t('finish.rowHelp'))}</p><p class="muted small finish-help">${esc(t('gloss.days'))}</p></div>`;
  }
  /** Draws the row (a container of its own after the quantity box, so typing in a quantity box never loses it). */
  function renderFinishRow() {
    const box = $('finish-row-box');
    if (!box) return;
    const html = finRowHtml();
    box.hidden = !html;
    if (box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; }
  }
  if ($('finish-row-box')) {
    $('finish-row-box').addEventListener('click', serial(async (e) => {
      if (e.target.closest('[data-finish-go]')) {
        // Closes the sheet (a phone) and opens the Finishes layer.
        if (st.sheet) setSheet(null);
        setGlossLayer(true);
      } else if (e.target.closest('[data-finish-min]')) {
        await finGoMin();
      } else if (e.target.closest('[data-finish-back]')) {
        const back = finBringBack();
        if (!back.length) return;
        commit();
        renderLayers();
        renderProps();
        toast(t('finish.kept.backDone'), undefined, { label: t('cp.undo'), run: finUndoStep(() => finKeepAll(back), null) });
      } else if (e.target.closest('[data-finish-drop]')) {
        const drop = finDropKept();
        if (!drop.n) return;
        commit();
        renderLayers();
        renderProps();
        toast(t('finish.kept.dropDone'), undefined, { label: t('cp.undo'), run: finUndoStep(drop.undo, null) });
      }
    }));
  }
  MOBILE.addEventListener('change', () => { renderFinishChip(); });

  // ==========================================================================================================================
  // F6a (#340 part 5): the list «التشطيبات في تصميمك», the chip that opens it, the bin that takes a finish off every part.
  // Management's approval (6 Dec 2026, "Yes and do recommended for all"). The spec: the build file's Part 5 and Part 14 words, the UX spec's
  // 4.4 (its states table) and the pictures f07, f11 and f12. There is no current picture of the phone's sheet (f08 is out of date), so it
  // is built from Part 5's words in the style of the editor's other bottom sheets (a head with ✕, a body that scrolls, a foot that stays).
  // ==========================================================================================================================

  /**
   * What the item costs, in the parts the list adds up (the same sums refreshPrice() makes, so the list's total is the price on the page and,
   * with the server's own rule for the finishes, the cart's quote): `paper` (what the chosen paper adds on its own, the black card), `fin`
   * (the finishes), `pack` (everything else: the pack and its options) and `total`. null when a finish has no price for the copies.
   */
  function finListSums() {
    const fin = finishTotal();
    if (fin.total == null) return null;
    const lines = qtyLines();
    const paper = lines.reduce((n, l) => n + paperPriceOf(l.size, l.color) * l.qty, 0);
    const base = cappedTotal(lines);
    return { paper, fin: fin.total, pack: base - paper, total: base + fin.total };
  }
  /** The list's rows as data, in the fixed order (flat gloss, raised gloss, raised foil colours, hot foil colours: the order of `finishes.passes`), or null when there is no list now. */
  function finListModel() {
    const G = glossCfg();
    if (!G || !G.on || st.revise || !window.POD_FINISH_MARK) return null;
    const sums = finListSums();
    if (!sums) return null;
    const used = finPassesRaw();
    const passes = finPassesUsed();
    const c = color();
    return {
      pack: finHave(finCopies()),
      packPrice: sums.pack,
      paper: sums.paper > 0 ? { name: tr(c.name), price: sums.paper } : null,
      rows: passes.map((pass) => {
        const line = finishTotal().lines.find((l) => l.pass === pass);
        return { pass, parts: used.get(pass) || 0, price: line ? line.price : 0 };
      }),
      included: Boolean(G.fin.lamination && POD_GLOSS.lamIncluded(G.fin, passes)),
      total: sums.total,
    };
  }
  /** One static row of the list: its words at the start, its price at the end. */
  const finListStatic = (cls, text, price) => `<li class="finish-list-row finish-list-plain ${cls}"><span class="finish-list-name"><b>${esc(text)}</b></span>${price == null ? '' : `<span class="finish-list-price">${esc(money(price))}</span>`}</li>`;
  /**
   * The list's HTML in its parts: `rows` (the pack, a paper with its own price right under it, one row per finish or foil colour, the folder's
   * «سلوفان مط داخل في السعر»), `total` (the last row, bold) and `empty` (nothing used). A finish row is a button (the row: a tap pulses
   * its parts) and, at its end, one 44 px bin button named `finish.removeAll` and the finish. The mark of a foil is its colour: no second dot.
   */
  function finListParts() {
    const M = finListModel();
    if (!M) return null;
    if (!M.rows.length) return { rows: '', total: '', empty: `<p class="finish-list-empty">${esc(t('finish.empty'))}</p>` };
    const FM = POD_FINISH_MARK;
    const rows = [finListStatic('finish-list-pack', M.pack, M.packPrice)];
    if (M.paper) rows.push(finListStatic('finish-list-paper', M.paper.name, M.paper.price).replace('<span class="finish-list-price">', '<span class="finish-list-price">+'));
    for (const r of M.rows) {
      const name = FM.name(r.pass, POD.lang);
      const mark = FM.html(r.pass, POD.lang).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"'); // (the name beside it is read once)
      const marked = st.finListMark === r.pass;
      rows.push(`<li class="finish-list-row finish-list-fin${marked ? ' marked' : ''}" data-fl-pass="${esc(r.pass)}"><button type="button" class="finish-list-main" data-fl-row="${esc(r.pass)}"${marked ? ' aria-current="true"' : ''}>${mark}<span class="finish-list-name"><b>${esc(name)}</b><small>${esc(plural('finish.parts', r.parts))}</small></span><span class="finish-list-price">+${esc(money(r.price))}</span></button>`
        + `<button type="button" class="finish-list-del" data-fl-del="${esc(r.pass)}" aria-label="${esc(`${t('finish.removeAll')}: ${name}`)}" title="${esc(t('finish.removeAll'))}">${ICON.del}</button></li>`);
    }
    if (M.included) rows.push(finListStatic('finish-list-incl', t('gloss.included')));
    return { rows: rows.join(''), total: `<div class="finish-list-total"><b>${esc(t('finish.total'))}</b><b class="finish-list-price">${esc(money(M.total))}</b></div>`, empty: '' };
  }
  /** The list as a section of the computer's panel (heading, rows, total), or '' when there is none. Also what the phone's sheet shows, without the heading (it has its own head). */
  function finishListHtml() {
    const P = finListParts();
    if (!P || !P.rows) return '';
    return `<div class="finish-list finish-list--panel" data-finish-list><h4 class="finish-list-h">${esc(t('finish.list'))}</h4><ul class="finish-list-rows">${P.rows}</ul>${P.total}</div>`;
  }

  // ---- The two places it lives: the computer's section (under the Print | Finishes switch) and the phone's sheet (opened from the chip) ----
  let finListBox = null;
  let finListSheet = null;
  function finListEnsure() {
    const mf = $('method-field');
    if (mf && !finListBox) {
      finListBox = document.createElement('div');
      finListBox.className = 'finish-list-box';
      finListBox.id = 'finish-list-box';
      finListBox.hidden = true;
      mf.appendChild(finListBox);
    }
    if (!finListSheet) {
      finListSheet = document.createElement('div');
      finListSheet.className = 'finish-list-sheet';
      finListSheet.id = 'finish-list-sheet';
      finListSheet.hidden = true;
      finListSheet.innerHTML = `<div class="finish-list-scrim" data-fl-close></div><div class="finish-list-card" role="dialog" aria-modal="true" aria-labelledby="finish-list-title" data-finish-list><div class="finish-list-head"><strong id="finish-list-title"></strong><button type="button" class="fly-close finish-list-x" data-fl-close></button></div><div class="finish-list-body"></div><div class="finish-list-foot"></div></div>`;
      document.body.appendChild(finListSheet);
      finListSheet.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finCloseList(); return; }
        if (e.key !== 'Tab') return; // (the sheet holds the focus: Tab goes round its own buttons)
        const f = [...finListSheet.querySelectorAll('button')].filter((b) => b.offsetParent !== null);
        if (!f.length) return;
        const at = f.indexOf(document.activeElement);
        if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && at === f.length - 1) { e.preventDefault(); f[0].focus(); }
      });
    }
  }
  /** Draws the list where it lives. Called after every change of the design (glossRefresh), a language change and when it opens. */
  let finListHtmlWas = '';
  function renderFinishList() {
    if (!window.POD_FINISH_MARK) return;
    finListEnsure();
    const P = finListParts();
    // A computer: the section of the panel, only while finishes are used (the layer's own note says what to do when none is).
    if (finListBox) {
      const html = !MOBILE.matches && P && P.rows ? finishListHtml() : '';
      finListBox.hidden = !html;
      if (finListBox.dataset.html !== html) { finListBox.dataset.html = html; finListBox.innerHTML = html; }
    }
    // A phone: the sheet, while it is open (closed on its own when there is nothing to show it for).
    if (!st.finList) return;
    if (!MOBILE.matches || !P) { finCloseList({ quiet: true }); return; }
    const sig = `${POD.lang}|${P.rows}|${P.total}|${P.empty}`;
    if (sig === finListHtmlWas) return;
    finListHtmlWas = sig;
    finListSheet.querySelector('#finish-list-title').textContent = t('finish.list');
    const x = finListSheet.querySelector('.finish-list-x');
    x.textContent = '✕';
    x.setAttribute('aria-label', t('bar.close'));
    finListSheet.querySelector('.finish-list-body').innerHTML = P.rows ? `<ul class="finish-list-rows">${P.rows}</ul>` : P.empty;
    finListSheet.querySelector('.finish-list-foot').innerHTML = P.total;
    finListSheet.querySelector('.finish-list-foot').hidden = !P.total;
  }
  /** «٤ تشطيبات، +٣٬٤٠٠ ج.م.»: a tap opens the list. A phone: the sheet; a computer: the list's section comes into view (the chip is a phone's part, but the hook is the same). */
  function finOpenList() {
    const P = finListParts();
    if (!P) return false;
    if (!MOBILE.matches) {
      renderFinishList();
      if (finListBox && !finListBox.hidden) revealInPanel(finListBox);
      return true;
    }
    finListEnsure();
    if (st.finList) return true;
    cancelCrop();
    st.finList = true;
    st.finListFrom = document.activeElement;
    finListHtmlWas = '';
    renderFinishList();
    finListSheet.hidden = false;
    document.body.classList.add('finish-list-open');
    if (window.POD && POD.backStep && !finOpenList.step) finOpenList.step = POD.backStep(() => { finOpenList.step = null; finCloseList({ quiet: true, back: true }); });
    const first = finListSheet.querySelector('.finish-list-main') || finListSheet.querySelector('.finish-list-x');
    if (first) first.focus({ preventScroll: true });
    return true;
  }
  /** Closes the sheet; the focus goes back to the chip. `back`: the phone's Back already took the step; `quiet`: no focus move (the sheet is going because there is nothing to show). */
  function finCloseList({ quiet = false, back = false } = {}) {
    if (!st.finList) return;
    st.finList = false;
    if (finListSheet) finListSheet.hidden = true;
    document.body.classList.remove('finish-list-open');
    if (finOpenList.step && !back) { const done = finOpenList.step; finOpenList.step = null; done(); }
    if (back) finOpenList.step = null;
    finListHtmlWas = '';
    if (!quiet) { const chip = $('finish-chip'); const to = chip && !chip.hidden ? chip : st.finListFrom; if (to && to.isConnected && to.focus) to.focus({ preventScroll: true }); }
    st.finListFrom = null;
  }
  $('finish-chip').addEventListener('click', () => finOpenList());
  document.addEventListener('click', (e) => {
    const t0 = e.target;
    if (!t0 || !t0.closest) return;
    if (t0.closest('[data-fl-close]')) { finCloseList(); return; }
    const del = t0.closest('[data-fl-del]');
    if (del) { finRemoveEverywhere(del.dataset.flDel); return; }
    const row = t0.closest('[data-fl-row]');
    if (row) finPulseRow(row.dataset.flRow);
  });
  MOBILE.addEventListener('change', () => { finCloseList({ quiet: true }); renderFinishList(); });
  document.addEventListener('pod:langchange', () => { finListHtmlWas = ''; renderFinishList(); });

  // ---- A tap on a row: its parts pulse twice on the canvas (only an outline under «reduce motion») ----
  /**
   * The settings of the pulse (the build file's "settings you may tune"): two pulses of 600 ms, outlined in the finish violet over a white
   * halo so it shows on any colour; under prefers-reduced-motion the outline simply stays for 1.5 s, with no movement.
   */
  const FIN_PULSE = { pulses: 2, ms: 600, calmMs: 1500, colour: '107, 47, 179' };
  const finReduceMotion = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  /** The parts that use a pass on the side shown (a finish kept aside is not on the page). */
  const finPartsOf = (pass) => canvas.getObjects().filter((o) => o.visible !== false && o.name !== '__cropper' && o.finish === pass);
  function finPulseRow(pass) {
    st.finListMark = pass; // (the row stays marked)
    finListHtmlWas = '';
    renderFinishList();
    const keep = finListSheet && !finListSheet.hidden ? finListSheet.querySelector(`[data-fl-row="${pass}"]`) : null;
    if (keep) keep.focus({ preventScroll: true });
    const parts = finPartsOf(pass);
    if (!parts.length) return;
    const f = { pass, parts, t0: performance.now(), calm: finReduceMotion(), alpha: finReduceMotion() ? 1 : 0, beats: 0, peak: false, raf: 0 };
    if (st.finPulse && st.finPulse.raf) cancelAnimationFrame(st.finPulse.raf);
    st.finPulse = f;
    const step = (now) => {
      if (st.finPulse !== f) return;
      const e = now - f.t0;
      const total = f.calm ? FIN_PULSE.calmMs : FIN_PULSE.pulses * FIN_PULSE.ms;
      if (e >= total) { st.finPulseLast = { pass: f.pass, beats: f.beats, calm: f.calm }; st.finPulse = null; canvas.requestRenderAll(); return; }
      // (calm: a still outline. Otherwise `pulses` humps of a sine, each from nothing to full and back.)
      f.alpha = f.calm ? 1 : Math.sin(Math.PI * ((e / FIN_PULSE.ms) % 1));
      if (!f.calm && f.alpha > 0.95 && !f.peak) { f.peak = true; f.beats++; } else if (f.alpha < 0.5) f.peak = false;
      canvas.requestRenderAll();
      f.raf = requestAnimationFrame(step);
    };
    f.raf = requestAnimationFrame(step);
  }
  canvas.on('after:render', (opt) => {
    const f = st.finPulse;
    if (!f || f.alpha <= 0 || st.preview || st.exporting || overview.busy) return;
    const ctx = (opt && opt.ctx) || canvas.contextContainer;
    const vt = canvas.viewportTransform;
    const px = 1 / vt[0];
    ctx.save();
    ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
    for (const o of f.parts) {
      if (!canvas.contains(o)) continue;
      const r = o.getBoundingRect(true, true);
      const g = 3 * px; // (a little outside the part, so the outline never hides its edge)
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = `rgba(${FIN_PULSE.colour}, .14)`;
      ctx.fillRect(r.left - g, r.top - g, r.width + 2 * g, r.height + 2 * g);
      ctx.lineWidth = 5 * px;
      ctx.strokeStyle = '#fff';
      ctx.strokeRect(r.left - g, r.top - g, r.width + 2 * g, r.height + 2 * g);
      ctx.lineWidth = 2.5 * px;
      ctx.strokeStyle = `rgb(${FIN_PULSE.colour})`;
      ctx.strokeRect(r.left - g, r.top - g, r.width + 2 * g, r.height + 2 * g);
    }
    ctx.restore();
  });

  // ---- The bin: the finish off every part of the design, one step ----
  /**
   * Takes a pass off every part on every side (a printed part goes back to plain: its `finish` is removed; a finish-only part is removed
   * altogether) and returns { n (the parts), undo }, where undo() puts back exactly what was taken: the finish on the printed parts, the
   * removed parts at their places in the stack, the other sides' designs as they were. Does not commit: the caller does, once.
   */
  function finTakeOff(pass) {
    let n = 0;
    const gone = [];
    const plain = [];
    st.silent = true;
    try {
      canvas.getObjects().slice().forEach((o, i) => {
        if (o.finish !== pass) return;
        n++;
        if (o.finishOnly) { if (canvas.getActiveObjects().includes(o)) canvas.discardActiveObject(); gone.push({ o, i }); canvas.remove(o); } else { plain.push(o); delete o.finish; o.dirty = true; }
      });
    } finally { st.silent = false; }
    const others = {};
    for (const [sid, list] of Object.entries(st.designs)) {
      if (sid === st.side || !Array.isArray(list) || !list.some((o) => o && o.finish === pass)) continue;
      others[sid] = list;
      n += list.filter((o) => o && o.finish === pass).length;
      st.designs[sid] = list.filter((o) => !(o && o.finish === pass && o.finishOnly)).map((o) => { if (o && o.finish === pass) { const { finish, ...rest } = o; return rest; } return o; });
    }
    const undo = () => {
      st.silent = true;
      try {
        gone.forEach(({ o, i }) => canvas.insertAt(o, Math.min(i, canvas.getObjects().length), false));
      } finally { st.silent = false; }
      plain.forEach((o) => { o.finish = pass; o.dirty = true; });
      Object.assign(st.designs, others);
    };
    return { n, undo };
  }
  /** The toast of the list's actions: while the sheet is open it goes above the sheet, so it never covers the total at the sheet's foot. */
  function finListToast(message, action) {
    toast(message, undefined, action);
    const root = document.getElementById('toast-root');
    if (root && st.finList && finListSheet && !finListSheet.hidden) {
      const card = finListSheet.querySelector('.finish-list-card').getBoundingClientRect();
      root.style.bottom = `${Math.round((window.innerHeight || 0) - card.top + 10)}px`;
    }
  }
  /**
   * The bin at the end of a finish's row: that finish off every part of the design, ONE history step (one commit), the toast
   * `finish.removedAll` with «تراجع» (finUndoStep: the inverse, saved as one more step), and the price drops. Returns the number of parts.
   * The sheet stays open on a phone (the row goes; with the last one it says `finish.empty`); the focus moves to the next bin.
   */
  function finRemoveEverywhere(pass) {
    const G = glossCfg();
    if (!G || st.revise || !pass) return 0;
    const done = finTakeOff(pass);
    if (!done.n) return 0;
    if (st.finListMark === pass) st.finListMark = null;
    if (st.finPulse && st.finPulse.pass === pass) st.finPulse = null;
    commit();
    canvas.requestRenderAll();
    renderLayers();
    renderProps();
    renderElBar();
    renderOptions();
    finListHtmlWas = '';
    renderFinishList();
    if (st.finList && finListSheet) {
      const next = finListSheet.querySelector('.finish-list-del') || finListSheet.querySelector('.finish-list-x');
      if (next) next.focus({ preventScroll: true });
    }
    finListToast(t('finish.removedAll', { finish: POD_FINISH_MARK.name(pass, POD.lang), parts: plural('finish.parts', done.n) }), { label: t('cp.undo'), run: finUndoStep(done.undo, null) });
    return done.n;
  }


  // ---------- The Gloss layer ----------
  /**
   * What the lock flags are for. On the Gloss layer a printed element can only be tapped (to turn its gloss on or off): it cannot
   * be moved, resized, rotated or text-edited (#306 build file point 5), so the gloss and the print can never drift apart. Fabric
   * reads these flags (lockMovementX/Y, lockScalingX/Y, lockRotation, lockSkewingX/Y stop the drag handles; hasControls hides the
   * handles; `editable` stops a text from entering edit mode: fabric 5.3 IText.enterEditing checks it). None of them is in
   * Fabric's toObject (and `selectable` / `evented`, which are, are never touched), so none can reach a saved design; the
   * originals are kept on the object (non-saved `__gloss0`) and given back when the layer is left.
   */
  const GLOSS_LOCKS = ['lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY', 'lockRotation', 'lockSkewingX', 'lockSkewingY'];
  function glossLock(o) {
    if (!o || finOnly(o) || o.__gloss0 || o.name === '__cropper') return; // (a gloss-only shape is a normal editable shape there; so is every part on the black card, #340 F7a)
    const keys = [...GLOSS_LOCKS, 'hasControls', 'editable'];
    o.__gloss0 = Object.fromEntries(keys.map((k) => [k, Object.prototype.hasOwnProperty.call(o, k) ? { v: o[k] } : null]));
    GLOSS_LOCKS.forEach((k) => { o[k] = true; });
    o.hasControls = false;
    if (isText(o)) o.editable = false;
  }
  /** Gives an object back the flags glossLock() took. */
  function glossUnlock(o) {
    if (!o || !o.__gloss0) return;
    Object.entries(o.__gloss0).forEach(([k, was]) => { if (was) o[k] = was.v; else delete o[k]; });
    delete o.__gloss0;
  }
  /** Ends the Gloss layer without drawing anything (called at the top of renderOptions): the side no longer takes gloss. */
  function glossDropIfNeeded() {
    if (!st.glossLayer || (glossCfg() && glossHere())) return;
    st.glossLayer = false;
    canvas.selection = true;
    canvas.getObjects().forEach(glossUnlock);
  }
  /**
   * Shows the Gloss layer (on = true) or the Print layer. View state only (st.glossLayer is never saved): nothing is moved or
   * deleted; pressing a half just changes what the taps do and fades the print to 50%. The layer stays when the side tab changes
   * to another side that takes gloss, drops to Print otherwise, and ends when the option is turned off (renderOptions ->
   * glossDropIfNeeded). Hook for later stages and tests: window.__editor.setGlossLayer.
   */
  function setGlossLayer(on) {
    on = Boolean(on) && Boolean(glossCfg()) && glossHere();
    // (#340 F7a: the black card has no Print layer: while it is the paper the Finishes layer cannot be left, and nothing on it is held still)
    if (!on && finBlackCard() && glossCfg() && glossHere()) on = true;
    if (on === Boolean(st.glossLayer)) return;
    cancelCrop();
    canvas.discardActiveObject();
    st.glossLayer = on;
    if (on) { st.glossPrintNote = false; st.glossLabelAt = Date.now(); } // (the «حافة» label shows now and fades, B2)
    canvas.selection = !on || finBlackCard(); // (no drag-select of several printed things there: a group could be moved; on the black card every part moves)
    canvas.getObjects().forEach(on && !finBlackCard() ? glossLock : glossUnlock);
    renderOptions();
    renderLayers();
    renderProps();
    renderElBar();
    refreshChrome();
    canvas.requestRenderAll();
    syncFinishRowOpen();
  }
  /** The same function under its #340 name: the Finishes layer (the old name stays on window.__editor so older tests keep running). */
  const setFinishLayer = (on) => setGlossLayer(on);
  /**
   * #340 F7a: the black card is its own Finishes layer (no Print | Finishes pill: nothing is printed on it). This keeps `st.glossLayer` open
   * while the black card is the paper and has the copies for finishes, and closes the layer it opened when the paper is left. Called from
   * renderOptions(), which every change of paper, quantity, side or design passes through.
   */
  function blackLayerSync() {
    const G = glossCfg();
    const want = Boolean(G && G.on && finBlackCard() && glossHere());
    const opened = st.blackLayerOn;
    st.blackLayerOn = want;
    if (want && !st.glossLayer) setGlossLayer(true);
    else if (!want && opened && st.glossLayer) setGlossLayer(false);
  }
  canvas.on('selection:created', () => { if (st.glossPrintNote) { st.glossPrintNote = false; renderGlossNote(); } }); // (the line under the pill has been read once she picks something)
  /**
   * #340 fact 1 (qa-final row 18; Management's picture f04): on a phone while the finish row is open in the strip, the editor carries the class
   * `finish-row-open` (on <body>) and `st.finRowOpen`: the undo, redo, more-products and live-preview buttons and the meter step aside
   * (css) so the design area keeps its height (fit() gives it back the room of the bottom), and the line under the pill goes. They come
   * back when the row closes. The row is the finish cards (F5): any element with `data-finish-row` in the strip counts.
   */
  function syncFinishRowOpen() {
    const strip = $('el-strip');
    const open = Boolean(MOBILE.matches && st.glossLayer && strip && !strip.hidden && strip.querySelector('[data-finish-row]'));
    if (open === Boolean(st.finRowOpen)) { finishCloseUp(); return; } // (#340 part 8: the close-up follows the row)
    st.finRowOpen = open;
    document.body.classList.toggle('finish-row-open', open);
    renderGlossNote();
    renderGlossMeter();
    requestAnimationFrame(() => fit());
    finishCloseUp();
  }

  /**
   * What an element is for gloss: 'text' | 'shape' | 'logo' | 'photo'. Text, shapes and logos can shine; a photo cannot (build file
   * point 5; Management's G-sheet: a photo is never glossed). A picture counts as a LOGO when, on a copy at most 256 px on its long
   * side, at least 60% of the pixels of its outer 2-pixel ring have alpha <= 10 (the build file's question 2, our answer: the
   * edges are transparent); any other picture is a photo, so the help line stays true and "a picture without a transparent
   * background" never needs a second explanation. A group (a ready design's drawing, a sticker) is a shape when it has no
   * picture inside. Cached per picture on the object (non-saved), recomputed when its picture changes.
   */
  function glossKindOf(o) {
    if (!o) return 'photo';
    if (isText(o)) return 'text';
    if (o.type === 'image') return glossImageKind(o);
    const hasPicture = (x) => x.type === 'image' || (Array.isArray(x._objects) && x._objects.some(hasPicture));
    return hasPicture(o) ? 'photo' : 'shape';
  }
  const GLOSS_LOGO = { maxPx: 256, ring: 2, alphaMax: 10, share: 0.6 };
  function glossImageKind(o) {
    const el = o.getElement && o.getElement();
    if (!el) return 'photo';
    if (o.__glossKind && o.__glossKind.el === el) return o.__glossKind.kind;
    const w = el.naturalWidth || el.width;
    const h = el.naturalHeight || el.height;
    if (!w || !h || el.complete === false) return 'photo'; // (not drawn yet: not cached, asked again next time)
    let kind = 'photo';
    try {
      const k = Math.min(1, GLOSS_LOGO.maxPx / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * k));
      const ch = Math.max(1, Math.round(h * k));
      const cv = document.createElement('canvas');
      cv.width = cw;
      cv.height = ch;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      cx.drawImage(el, 0, 0, cw, ch);
      const d = cx.getImageData(0, 0, cw, ch).data;
      let ring = 0;
      let clear = 0;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          if (x >= GLOSS_LOGO.ring && y >= GLOSS_LOGO.ring && x < cw - GLOSS_LOGO.ring && y < ch - GLOSS_LOGO.ring) { x = cw - GLOSS_LOGO.ring - 1; continue; } // (inside: jump to the right ring)
          ring++;
          if (d[(y * cw + x) * 4 + 3] <= GLOSS_LOGO.alphaMax) clear++;
        }
      }
      kind = ring && clear / ring >= GLOSS_LOGO.share ? 'logo' : 'photo';
    } catch (e) { kind = 'photo'; } // (a picture the browser will not let us read counts as a photo: it cannot shine)
    o.__glossKind = { el, kind };
    return kind;
  }

  // ==========================================================================================================================
  // F5 (#340 part 4; Management's approval, 6 Dec 2026, "Yes and do recommended for all"): CHOOSING a finish and a foil colour. A tap on a
  // part on the Finishes layer only SELECTS it (Fabric already does; #306's tap that turned spot UV on or off, and its tick row, are
  // gone: the approved design replaces both). The finish CARDS open for the selected part: in #el-strip on a phone, at the top of the
  // properties panel on a computer (pictures f04 to f06, f11, f30, f40). One part has one finish (`o.finish`), chosen through ONE
  // function, chooseFinish(), which is one history step, shows the toast that says what it did to the price and carries every rule
  // that goes with a choice: the paper a kind does not go on, the lamination a kind needs, the limit of passes.
  // ==========================================================================================================================
  var finUi = { o: null, kind: null, grey: null }; // eslint-disable-line no-var
  // (the colours open for this part (`kind`), and the greyed kind she tapped last (`grey`): view state, never saved; var: the cards can be drawn while the editor starts)
  function finUiFor(o) {
    if (finUi.o !== o) finUi = { o, kind: null, grey: null };
    return finUi;
  }
  canvas.on('selection:cleared', () => { finUi = { o: null, kind: null, grey: null }; });

  /** The part's name for the title: as the layers list shows it, in «» quotes (a text's name already carries its own). */
  function finPartName(o) {
    const n = layerName(o);
    if (isText(o)) return n;
    const [qo, qc] = POD.lang === 'ar' ? ['«', '»'] : ['“', '”'];
    return `${qo}${n}${qc}`;
  }
  /** The passes used by the parts OTHER than `o` (every side), Map pass -> parts: what makes a card «مستخدم» and a colour ticked. */
  function finOthers(o) {
    const out = new Map();
    finEach((x) => { if (x !== o && x.finish && x.visible !== false && x.name !== '__cropper') out.set(x.finish, (out.get(x.finish) || 0) + 1); });
    return out;
  }
  /** «مش على كرافت»: the tag of a kind that does not go on the paper (its own word; the paper's name when a paper has none). */
  function finPaperTag(id = st.colorId) {
    const k = 'finish.tag.paper.' + id;
    const v = t(k);
    return v !== k ? v : tr((st.product.colors.find((c) => c.id === id) || { name: id }).name);
  }
  /** The text of the limit line; the data has only a «few» and a «many» form (finish.max.*), so 1 to 10 take the first. */
  const finMaxText = (n) => t(n <= 10 ? 'finish.max.few' : 'finish.max.many', { n: POD.num(n) });
  /**
   * What the cards show for the part `o`: one entry per kind the product allows, with its price for the copies now, whether another part
   * already uses it (`inUse`), whether the paper rules it out (`paper`) or the limit does (`limit`), and the part's own pass of that kind (`cur`).
   */
  function finModel(o) {
    const G = glossCfg();
    const copies = finCopies();
    const others = finOthers(o);
    const max = G.fin.maxPasses || null;
    const full = Boolean(max && others.size >= max); // (E: the design already uses that many passes; the part's own pass and the ones in use stay choosable)
    const kinds = FIN_KINDS.filter((kind) => G.fin.passes.some((p) => POD_GLOSS.passKind(p) === kind)).map((kind) => {
      const passes = G.fin.passes.filter((p) => POD_GLOSS.passKind(p) === kind);
      const cur = o.finish && POD_GLOSS.passKind(o.finish) === kind ? o.finish : null;
      const inUse = passes.some((p) => others.has(p));
      const paper = (G.fin.notOn[kind] || []).includes(st.colorId);
      const foil = finIsFoil(kind);
      const pass = cur || (foil ? passes.find((p) => POD_GLOSS.passColour(p) === 'gold') || passes[0] : passes[0]);
      return { kind, passes, pass, cur, inUse, paper, limit: !paper && full && !inUse && !cur, foil, price: POD_GLOSS.passPrice(G.fin.prices, st.product.sizes, passes[0], copies, G.fin.min) };
    });
    return { kinds, others, full, max };
  }
  const finJoin = (parts) => parts.filter(Boolean).join(POD.lang === 'ar' ? '، ' : ', ');
  /** The tabindex of a roving group: the checked one is the stop, else the first. */
  const finStop = (list) => { const i = list.findIndex(Boolean); return i < 0 ? 0 : i; };

  /** One finish card (a radio): the name on line 1; its mark and its price (or «مستخدم», or the reason it is greyed) on line 2. */
  function finCardHtml(m, tab, grey) {
    const name = t('finish.' + m.kind);
    const off = Boolean(grey || m.paper || m.limit);
    const why = m.paper || m.limit; // (a reason to show; a photo's grid is greyed with no tag, finish.photo says why)
    const tag = m.paper ? finPaperTag() : m.limit ? t('finish.tag.max') : '';
    const price = m.price == null ? '' : `+${money(m.price)}`;
    const state = why ? tag : m.inUse ? t('finish.inUse') : m.foil && m.price != null ? t('finish.perColour', { price: money(m.price) }) : price;
    const mark = `<span aria-hidden="true">${POD_FINISH_MARK.html(m.pass, POD.lang)}</span>`;
    const line2 = why ? `<span class="finish-card-tag">${esc(tag)}</span>` : `${mark}<span class="finish-card-p">${esc(m.inUse ? t('finish.inUse.short') : price)}</span>`;
    return `<button type="button" class="finish-card${m.cur ? ' on' : ''}${off ? ' off' : ''}" role="radio" aria-checked="${Boolean(m.cur)}"${off ? ' aria-disabled="true"' : ''} tabindex="${tab ? 0 : -1}" data-fcard="${m.kind}" aria-label="${esc(finJoin([name, state]))}"><b class="finish-card-n">${esc(name)}</b><span class="finish-card-s">${line2}</span></button>`;
  }
  /** The colours of one foil kind (the second radio group, named «لون الفويل»): a 28 px disc and its name; a tick on a colour already in the design. */
  function finColoursHtml(o, m, model) {
    const G = glossCfg();
    const lang = POD.lang;
    const has = Boolean(m.cur);
    const colour = (p) => POD_GLOSS.passColour(p);
    const stop = finStop(m.passes.map((p) => o.finish === p));
    const cards = m.passes.map((p, i) => {
      const used = model.others.has(p);
      const on = o.finish === p;
      const limit = model.full && !used && !on;
      const label = finJoin([t('foil.' + colour(p)), used ? t('finish.inUse') : '', limit ? t('finish.tag.max') : '']);
      return `<button type="button" class="foil-card foil-${colour(p)}${on ? ' on' : ''}${limit ? ' off' : ''}" role="radio" aria-checked="${on}"${limit ? ' aria-disabled="true"' : ''} tabindex="${i === stop ? 0 : -1}" data-fcol="${esc(p)}" aria-label="${esc(label)}"><span class="foil-disc">${used ? '<span class="foil-tick" aria-hidden="true"></span>' : ''}</span><span class="foil-name">${esc(t('foil.' + colour(p)))}</span></button>`;
    }).join('');
    const ticks = m.passes.some((p) => model.others.has(p));
    const lines = [!has ? t('foil.pick') : glossKindOf(o) === 'logo' ? t('finish.logoFoil') : ticks ? t('foil.tickNote') : t('finish.foilNote')];
    if (model.full && m.passes.some((p) => !model.others.has(p) && o.finish !== p)) lines.push(finMaxText(model.max));
    const back = MOBILE.matches
      ? `<button type="button" class="finish-back" data-fback aria-label="${esc(t('finish.back.aria'))}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>${esc(t('finish.back'))}</span></button>`
      : '';
    return `<div class="finish-colours" data-finish-row="colours"><div class="finish-head">${back}<p class="finish-title">${esc(t('foil.title', { finish: t('finish.' + m.kind), price: money(m.price == null ? 0 : m.price) }))}</p></div><div class="finish-grid finish-grid--colours" role="radiogroup" aria-label="${esc(t('foil.colour'))}">${cards}</div>${lines.map((l) => `<p class="finish-note">${esc(l)}</p>`).join('')}</div>`;
  }
  /**
   * The finish cards for the selected part, as HTML ('' when they do not apply): the title `finish.pick`, then ONE radio group: «عادي» and the
   * kinds the product allows. A foil card opens the colours (on a phone they take the cards' place at the same height, f05; on a computer they
   * open under the cards, f11). A photo: the whole grid greyed (dashed look, aria-disabled) and `finish.photo`. A finish-only part: no «عادي»,
   * a bin card in its place (an action, outside the group). A kind the paper rules out: greyed with the paper's tag, `finish.notWith` and
   * the link that changes the paper. The limit (`maxPasses`): the unused ones greyed with `finish.tag.max` and the line `finish.max.*`.
   */
  function finishCardsHtml(o) {
    if (!st.glossLayer || !o || o.type === 'activeSelection' || !glossCfg() || !glossHere() || st.preview || !window.POD_FINISH_MARK) return '';
    const ui = finUiFor(o);
    const photo = glossKindOf(o) === 'photo';
    const model = finModel(o);
    const open = !photo && ui.kind ? model.kinds.find((k) => k.kind === ui.kind && !k.paper && !k.limit) : null;
    if (!open) ui.kind = null;
    const colours = open ? finColoursHtml(o, open, model) : '';
    const title = t('finish.pick', { name: finPartName(o) });
    if (colours && MOBILE.matches) return `<div class="finish-pick finish-pick--colours" data-finish-row="pick">${colours}</div>`;
    const onBlack = finBlackCard(); // (#340 F7a/F7b: «عادي» is offered greyed on the black card, never taken, with `black.tag` on its second line: f35, f36)
    const plain = !o.finishOnly || onBlack; // (on the black card every part has the five cards of f35 and f36, a shape too: no bin card)
    const plainOn = !o.finish && !onBlack; // (greyed «عادي» is never the chosen card)
    // (#340 F7b: a part waiting for its finish on the black card: the hot foil card is the row's first focus stop, "hot foil preselected"; nothing is applied until she taps)
    const waitHot = onBlack && !o.finish ? model.kinds.findIndex((k) => k.kind === 'hotfoil') : -1;
    let stop = finStop([...(plain ? [plainOn] : []), ...model.kinds.map((k) => Boolean(k.cur))]);
    if (waitHot >= 0) stop = waitHot + (plain ? 1 : 0);
    const cards = [];
    const blackTag = esc(t('black.tag'));
    if (plain) cards.push(`<button type="button" class="finish-card${plainOn ? ' on' : ''}${photo || onBlack ? ' off' : ''}" role="radio" aria-checked="${plainOn}"${photo || onBlack ? ' aria-disabled="true"' : ''} tabindex="${stop === 0 ? 0 : -1}" data-fcard="plain" aria-label="${esc(onBlack ? finJoin([t('finish.plain'), t('black.tag')]) : t('finish.plain'))}"><b class="finish-card-n">${esc(t('finish.plain'))}</b>${onBlack ? `<span class="finish-card-s"><span class="finish-card-tag">${blackTag}</span></span>` : ''}</button>`);
    model.kinds.forEach((k, i) => cards.push(finCardHtml(k, stop === i + (plain ? 1 : 0), photo)));
    const bin = o.finishOnly && !onBlack ? `<button type="button" class="finish-card finish-card--del" data-fdel><span class="finish-del-i" aria-hidden="true">${ICON.del}</span><b class="finish-card-n">${esc(t('props.delete'))}</b></button>` : '';
    const greyPaper = photo ? null : model.kinds.find((k) => k.kind === ui.grey && k.paper) || model.kinds.find((k) => k.paper);
    const notes = [];
    // (#340 F6b: a finish-only part still waiting for its finish: `finish.pickOne` is the first line under the cards, and the part has the stop outline)
    if (finOnly(o) && !o.finish) notes.push(`<p class="finish-note finish-pickone" role="status">${esc(t('finish.pickOne'))}</p>`);
    // (#340 F7b, f36: a clear finish has no colour: on the black card the one line under the cards says when it shows)
    if (onBlack && o.finish && !finIsFoil(POD_GLOSS.passKind(o.finish))) notes.push(`<p class="finish-note finish-clearnote">${esc(t('black.clearNote'))}</p>`);
    if (photo) notes.push(`<p class="finish-note">${esc(t('finish.photo'))}</p>`);
    else {
      if (greyPaper) notes.push(`<div class="finish-paper"><p class="finish-note">${esc(t('finish.notWith', { finish: t('finish.' + greyPaper.kind), paper: tr(color().name) }))}</p><button type="button" class="finish-link" data-fpaper>${esc(t('finish.changePaper'))}</button></div>`);
      if (model.kinds.some((k) => k.limit)) notes.push(`<p class="finish-note">${esc(finMaxText(model.max))}</p>`);
    }
    return `<div class="finish-pick" data-finish-row="pick"><p class="finish-title">${esc(title)}</p><div class="finish-grid">${bin}<div class="finish-group" role="radiogroup" aria-label="${esc(title)}"${photo ? ' aria-disabled="true"' : ''}>${cards.join('')}</div></div>${notes.join('')}${colours}</div>`;
  }

  // ---- Choosing (B4): ONE function for every choice ----
  /**
   * Sets (or, with null, removes) the finish of one part: ONE history step (commit() once), redrawn as every change of the design is. It is
   * what a tap on a card does and what the test hook setFinish calls. Refused (false) for a photo, a kind the paper rules out, a new pass
   * past the limit (`maxPasses`), and «عادي» on a finish-only part. The toasts (each with «تراجع», which puts this one step back):
   *  - the first use of a pass on the design (no part on any side had it): `finish.added` with the price it adds;
   *  - the last part of a pass leaving it (to «عادي», or for another finish): `finish.gone` with the price it took away; a change from pass A
   *    to a NEW pass B shows `finish.added` (its undo restores A);
   *  - a folder's kind that needs matte lamination while the lamination is not matte: the lamination is set to matte, exactly as a tap on the
   *    option's chip does (st.options, then the same redraws), and the toast is `finish.lamChanged`. Its Undo puts BOTH back (the lamination
   *    and the finish) in one go. The canvas history (snapshot) does not hold the options, so the main Undo button restores the finish only:
   *    the toast's Undo is the one that restores both (#340 part 4, Management's approval, 6 Dec 2026).
   * Later uses of a pass already in the design: no toast. Returns the part's finish afterwards.
   */
  function chooseFinish(o, pass) {
    const G = glossCfg();
    pass = pass || null;
    if (!o || !G || !glossHere() || o.type === 'activeSelection' || glossKindOf(o) === 'photo') return false;
    if (pass && !G.fin.passes.includes(pass)) return false;
    const prev = o.finish || null;
    if (pass === prev) return prev;
    if (!pass && (o.finishOnly || finBlackCard())) return false; // (#340 F7a: no «عادي» on the black card: nothing is printed there)
    const kind = pass ? POD_GLOSS.passKind(pass) : null;
    if (pass && (G.fin.notOn[kind] || []).includes(st.colorId)) return false;
    if (pass && G.fin.maxPasses) {
      const others = finOthers(o);
      if (!others.has(pass) && others.size >= G.fin.maxPasses) return false;
    }
    const usedBefore = new Set(finPassesRaw().keys());
    const copies = finCopies();
    const lam = G.fin.lamination;
    const needLam = Boolean(pass && lam && G.lamOpt && lam.kinds.includes(kind) && chosenOption(G.lamOpt).id !== lam.value);
    const lamWas = needLam ? (st.options || {})[lam.option] : undefined;
    if (pass) o.finish = pass; else delete o.finish;
    if (pass && kind === 'hotfoil') st.lastHot = pass; // (#340 F7b: the last hot foil colour used: what a part added on the black card takes)
    o.dirty = true;
    if (needLam) st.options = { ...(st.options || {}), [lam.option]: lam.value };
    commit();
    canvas.requestRenderAll();
    renderLayers();
    renderProps();
    renderElBar();
    renderOptions();
    const usedAfter = new Set(finPassesRaw().keys());
    const inverse = () => {
      if (prev) o.finish = prev; else delete o.finish;
      o.dirty = true;
      if (needLam) {
        if (lamWas === undefined) { const { [lam.option]: gone, ...rest } = st.options || {}; st.options = rest; } else st.options = { ...(st.options || {}), [lam.option]: lamWas };
      }
    };
    const action = { label: t('cp.undo'), run: finUndoStep(inverse, null) };
    if (needLam) toast(t('finish.lamChanged', { finish: POD_FINISH_MARK.name(pass, POD.lang) }), undefined, action);
    else if (pass && !usedBefore.has(pass)) {
      const price = finPassesPrice([pass], copies);
      toast(t('finish.added', { finish: POD_FINISH_MARK.name(pass, POD.lang), price: money(price == null ? 0 : price), for: t('finish.for.' + finUnitKey(), { n: POD.num(copies) }) }), undefined, action);
    } else if (prev && !usedAfter.has(prev)) {
      const price = finPassesPrice([prev], copies);
      toast(t('finish.gone', { finish: POD_FINISH_MARK.name(prev, POD.lang), price: money(price == null ? 0 : price) }), undefined, action);
    }
    return o.finish || null;
  }

  // ---- Lamination (D): a kind that needs matte lamination greys the other lamination chips while a part uses it ----
  /** The first kind in use that needs the matte lamination (the product's `finishes.lamination.kinds`), or null. */
  function finLamLock() {
    const G = glossCfg();
    if (!G || !G.on || !G.fin.lamination || !G.lamOpt) return null;
    const used = finPassesRaw();
    const p = G.fin.passes.find((x) => used.has(x) && G.fin.lamination.kinds.includes(POD_GLOSS.passKind(x)));
    return p ? POD_GLOSS.passKind(p) : null;
  }

  // ---- Paper (C) ----
  /**
   * Before a paper is chosen: do some of the finishes IN USE (any side) not go on it? Then ask (finish.paperAsk.*); No changes nothing, Yes
   * takes those finishes off the design (printed parts back to «عادي», finish-only parts removed) on every side as ONE step of the side shown
   * (the other sides' kept designs change too), and the paper change goes on. Resolves true when the paper may change.
   */
  async function finPaperAsk(colorId) {
    const G = glossCfg();
    if (!G) return true;
    const used = finPassesRaw();
    const bad = G.fin.passes.filter((p) => used.has(p) && (G.fin.notOn[POD_GLOSS.passKind(p)] || []).includes(colorId));
    if (!bad.length) return true;
    const paper = tr((st.product.colors.find((c) => c.id === colorId) || { name: colorId }).name);
    const names = bad.map((p) => POD_FINISH_MARK.name(p, POD.lang));
    const yes = await POD.ask({
      title: t('finish.paperAsk.title', { paper }),
      text: bad.length === 1 ? t('finish.paperAsk.body.one', { finish: names[0], paper }) : t('finish.paperAsk.body.many', { list: finJoin(names), paper }),
      yes: t('finish.paperAsk.yes'),
      no: t('finish.paperAsk.no', { paper: tr(color().name) }),
    });
    if (!yes) return false;
    const set = new Set(bad);
    st.silent = true;
    try {
      canvas.getObjects().slice().forEach((x) => {
        if (!x.finish || !set.has(x.finish)) return;
        if (x.finishOnly) { if (canvas.getActiveObjects().includes(x)) canvas.discardActiveObject(); canvas.remove(x); } else { delete x.finish; x.dirty = true; }
      });
    } finally { st.silent = false; }
    for (const [sid, list] of Object.entries(st.designs)) {
      if (sid === st.side || !Array.isArray(list)) continue;
      st.designs[sid] = list.filter((x) => !(x && x.finish && set.has(x.finish) && x.finishOnly)).map((x) => { if (x && x.finish && set.has(x.finish)) { const { finish, ...rest } = x; return rest; } return x; });
    }
    commit();
    canvas.requestRenderAll();
    renderLayers();
    renderProps();
    renderElBar();
    return true;
  }
  /** «غيّر الورق»: opens where the paper is chosen (a phone: the product sheet; a computer: the colour swatches in the panel). */
  function finChangePaper() {
    if (MOBILE.matches) setSheet('product');
    requestAnimationFrame(() => {
      const sw = $('swatches');
      const target = sw && (sw.querySelector('.swatch.active') || sw.querySelector('.swatch'));
      if (target) { target.scrollIntoView({ block: 'center' }); target.focus(); }
    });
  }

  // ---- The taps and the keys on the cards ----
  /** The visible element of a selector inside the finish row (the strip on a phone, the panel on a computer). */
  const finFind = (sel) => [...document.querySelectorAll(`[data-finish-row] ${sel}`)].find((el) => el.offsetParent !== null) || null;
  const finFocus = (sel) => { const el = finFind(sel); if (el) el.focus(); };
  function finRerender() { renderElBar(); renderProps(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-fcard], [data-fcol], [data-fback], [data-fdel], [data-fpaper]');
    if (!b || !b.closest('[data-finish-row]')) return;
    const o = active();
    const G = glossCfg();
    if (!o || !G) return;
    if (b.matches('[data-fpaper]')) return finChangePaper();
    if (b.matches('[data-fdel]')) return removeSelected();
    if (b.closest('[role="radiogroup"][aria-disabled="true"]')) return; // (a photo: nothing happens)
    const ui = finUiFor(o);
    if (b.matches('[data-fback]')) {
      const kind = ui.kind;
      ui.kind = null;
      finRerender();
      finFocus(`[data-fcard="${kind}"]`);
      return;
    }
    if (b.matches('[data-fcol]')) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const pass = b.dataset.fcol;
      chooseFinish(o, pass);
      finFocus(`[data-fcol="${pass}"]`);
      return;
    }
    const key = b.dataset.fcard;
    if (b.getAttribute('aria-disabled') === 'true') {
      ui.grey = key; // (the line under the cards names the kind she tapped last)
      finRerender();
      finFocus(`[data-fcard="${key}"]`);
      return;
    }
    if (key === 'plain') { ui.kind = null; chooseFinish(o, null); finRerender(); finFocus('[data-fcard="plain"]'); return; }
    if (finIsFoil(key)) {
      ui.kind = key; // (a foil: the colours open; nothing is applied until a colour is tapped)
      finRerender();
      const first = finFind('[data-fcol][aria-checked="true"]') || finFind('[data-fcol]');
      if (first) first.focus(); // (focus goes to the first colour, or the checked one)
      return;
    }
    ui.kind = null;
    chooseFinish(o, G.fin.passes.find((p) => POD_GLOSS.passKind(p) === key));
    finFocus(`[data-fcard="${key}"]`);
  });
  // Arrows only MOVE the focus (every choice changes the price and shows a toast): Left and Right follow the page's direction, Up and Down go
  // by row, Home and End go to the ends; Space or Enter chooses (a button's own click). Not past the ends. One card of a group is a tab stop.
  document.addEventListener('keydown', (e) => {
    const b = e.target.closest && e.target.closest('[data-fcard], [data-fcol]');
    if (!b || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    const group = b.closest('[role="radiogroup"]');
    if (!group) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // (the editor's own arrow keys would move a finish-only part)
    const items = [...group.querySelectorAll('[role="radio"]')];
    const rtl = getComputedStyle(group).direction === 'rtl';
    const cols = Math.max(1, items.filter((x) => x.offsetTop === items[0].offsetTop).length);
    const at = items.indexOf(b);
    const to = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    let next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : at + to;
    next = Math.max(0, Math.min(items.length - 1, next));
    items.forEach((x) => { x.tabIndex = -1; });
    items[next].tabIndex = 0;
    items[next].focus();
  });

  /**
   * The glossed and gloss-only objects of a side, serialised (the same JSON as the saved design): the live canvas for the side
   * shown, the kept design for another. [] when gloss is not on for that side (flags of a gloss that is off stay on the objects
   * but are hidden and never made into a mask). Hook for stage B2 (zones and checks) and the printer's mask.
   */
  function glossObjects(sideId = st.side) {
    if (!glossCfg() || !glossHere(sideId)) return [];
    const list = sideId === st.side ? serialize() : st.designs[sideId] || [];
    return list.filter((o) => o && (o.finishOnly === true || o.finish) && o.visible !== false);
  }

  // ---------- How a finish shows ----------
  // The finish is drawn on screen only, on the main canvas, inside canvas._renderObjects (so the selection handles stay above it) and
  // never into an export: exports render on another canvas (toCanvasElement), and `ctx !== canvas.contextContainer` skips them.
  // #340, stage F3 (Management, 6 Dec 2026, "Yes and do recommended for all"): each part is drawn in ITS pass's look, by the one
  // entry point POD_GLOSS_DRAW.paintFinish (public/js/gloss-draw.js: flat spot UV is #306's approved violet hatch, unchanged; raised
  // gloss adds the lift edge; foils are solid metal in their colour; the numbers are the approved design's). The size floor goes by
  // the part's shorter side on screen (POD_GLOSS.SETTINGS lookFlatUnderPx / markHideUnderPx). The finish mark is POD_FINISH_MARK
  // (public/js/finish-mark.js), drawn only from the second floor up.
  const glossSil = new WeakMap(); // object -> its picture (kept until its shape, its finish, the paper or the zoom changes)
  let glossHoldUntil = 0; // while the zoom is changing (a pinch) the last picture is stretched instead of redrawn for every frame
  let glossHoldTimer = null;
  /** The paper the design sits on, as the looks know it: 'white' | 'cream' | 'kraft' | 'black' (the black card, a real black card). */
  function finPaper() {
    const id = st.colorId;
    const fin = st.product && st.product.finishes;
    if (fin && fin.blackCard && id === fin.blackCard) return 'black'; // (the black card's colour id is the data's, src/finishes.js BLACK_CARD)
    return id === 'cream' ? 'cream' : id === 'kraft' ? 'kraft' : 'white';
  }
  /** Is this part a text with a FOIL (raised or hot, any colour) on a side where the finishes are on? (#340 part 7) */
  function finTextFoil(o) {
    if (!o || !isText(o) || !o.finish || !glossCfg() || !glossCfg().on || !glossHere() || !window.POD_FINISH_MARK) return false;
    const p = POD_FINISH_MARK.parse(o.finish);
    return Boolean(p && !p.clear);
  }
  /**
   * Runs fn() with the text styles of a foil text switched off, then puts every property back (#340 part 7, question 25: "the style is
   * switched off while it has the foil, and comes back when the foil is removed"). A text style is a shadow, a stroke or a gradient
   * on the fabric object; the saved design keeps them untouched (and `textFx`), only what is DRAWN is plain, so removing the foil brings
   * the style back. Any other part: fn() as it is. Used by the canvas, the finish pictures and the masks, never by the print file.
   */
  /**
   * On the black card the effects are off (#340 F7a, Management's approval 6 Dec 2026: the move dialog says "Gradients, shadows and see-through
   * parts become one solid colour"): a shadow and a part's opacity are left out while its finish picture is made, so a soft edge never reaches the
   * foil. Nothing is changed on the part (the saved design keeps what it had: going back to a white paper gives it back, and no fill is touched).
   */
  function finBlackPlain(o, fn) {
    if (!finBlackCard() || !o) return fn();
    const was = { shadow: o.shadow, opacity: o.opacity };
    o.shadow = null;
    o.opacity = 1;
    try { return fn(); } finally { o.shadow = was.shadow; o.opacity = was.opacity; }
  }
  function finPlain(o, fn) {
    const back = finPlainSwap(o);
    if (!back) return fn();
    try { return fn(); } finally { back(); }
  }
  /** Switches the text style of a foil text off and returns the function that puts it back, or null when there is nothing to switch (finPlain's half, also used by the masks). */
  function finPlainSwap(o) {
    if (!o || !o.textFx || !finTextFoil(o)) return null;
    const plain = textFxProps(o, 'none');
    const keys = ['shadow', 'stroke', 'strokeWidth', 'fill'];
    const was = keys.map((k) => o[k]);
    o.set({ shadow: plain.shadow, stroke: plain.stroke, strokeWidth: plain.strokeWidth, fill: plain.fill });
    return () => keys.forEach((k, i) => o.set(k, was[i]));
  }
  /**
   * finPlainSwap for every foil text of `objs`; returns the function that puts them all back. Used where a picture is made of the
   * design: withArtworkOnly() (every print file, mask, merge picture, SVG and preview layer), exportPreview() (the cart picture) and
   * the corner overview. Why (#340 part 7): the style is off while the text has the foil, in what is PRINTED too: the ink under a foil
   * is printed (the agreed data, knockOut false), so a shadow or a glow left in the print file would show beside the foil while the
   * screen shows plain letters. The saved design keeps the style (it comes back when the foil is removed).
   */
  function finPlainAll(objs) {
    const backs = objs.map(finPlainSwap).filter(Boolean);
    return () => backs.forEach((back) => back());
  }
  /** What makes the silhouette of an object different: its content and the 2x2 part of its matrix (not its position). */
  function glossSig(o) {
    const m = o.calcTransformMatrix();
    return [o.type, o.text, o.fontFamily, o.fontSize, o.fontWeight, o.fontStyle, o.underline, o.textAlign, o.charSpacing, o.lineHeight, o.curve, o.textFx,
      typeof o.fill === 'string' ? o.fill : '', o.stroke, o.strokeWidth, o.width, o.height, o.flipX, o.flipY, o.cropX, o.cropY, o.mask, o.bgShape, o.artColour,
      m[0].toFixed(3), m[1].toFixed(3), m[2].toFixed(3), m[3].toFixed(3)].join('|');
  }
  /** A canvas of the given css size (drawn at `k` pixels per css pixel). */
  function glossCanvas(cssW, cssH, k) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(cssW * k));
    cv.height = Math.max(1, Math.ceil(cssH * k));
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.scale(k, k);
    return { cv, cx };
  }
  /**
   * The picture of one finished element: its look in its pass (halo, outline, wash and hatch for a clear gloss; solid metal, outline,
   * rim or pressed-in line and lift edge for a foil), clipped to what the element really draws (its alpha: glyphs, a logo's solid
   * pixels). Returns { cv, pad, cssW, cssH, zoom, key, pass, paper, tier } or null (too big). `tier` is the size floor
   * (POD_GLOSS_DRAW.paintFinish): 'mark' lets glossPaint add the finish mark. Cached per object by content, finish, paper and zoom, so
   * moving it or panning costs a drawImage; typing, resizing or changing its finish redraws it once. At most 2 pixels per css pixel (a
   * phone's 3x would cost 9x the memory for no visible gain). A part that is finish-only but has no finish yet shows flat spot UV.
   */
  function glossSilhouette(o) {
    const vt = canvas.viewportTransform;
    const k = Math.min(2, canvas.getRetinaScaling ? canvas.getRetinaScaling() : 1);
    const pass = window.POD_FINISH_MARK && POD_FINISH_MARK.parse(o.finish) ? o.finish : 'spotuv';
    const paper = finPaper();
    const sig = glossSig(o) + '|' + k + '|' + (o._element ? 1 : 0) + '|' + pass + '|' + paper + '|' + (finTextFoil(o) && o.textFx ? 1 : 0);
    const hit = glossSil.get(o);
    if (hit && hit.sig === sig && hit.el === o._element) {
      if (Math.abs(hit.zoom - vt[0]) < 0.002) return hit;
      // The zoom is moving: stretch the old picture while it moves (a pinch), redraw once it rests (the size floor goes by the size on
      // screen, so the picture must be drawn again at the new zoom: #340).
      if (!hit.held || Date.now() < glossHoldUntil) {
        hit.held = true;
        glossHoldUntil = Date.now() + 150;
        clearTimeout(glossHoldTimer);
        glossHoldTimer = setTimeout(() => canvas.requestRenderAll(), 170);
        return hit;
      }
    }
    const br = o.getBoundingRect(false, true);
    const pad = 6; // (the halo 2.5 px and the lift edge 2 px stay inside it)
    const cssW = Math.ceil(br.width + pad * 2);
    const cssH = Math.ceil(br.height + pad * 2);
    if (cssW < 2 || cssH < 2 || cssW * cssH * k * k > 16e6) return null;
    // 1. what the element draws (alpha only): rendered the way the main canvas renders it (same viewport), then made all-or-nothing.
    const ink = glossCanvas(cssW, cssH, k);
    ink.cx.translate(pad - br.left, pad - br.top);
    ink.cx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
    finBlackPlain(o, () => finPlain(o, () => o.render(ink.cx))); // (a foil text is its plain letters: its style is off while it has the foil; on the black card every effect is off)
    const img = ink.cx.getImageData(0, 0, ink.cv.width, ink.cv.height);
    for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 0; img.data[i + 3] = img.data[i + 3] > 24 ? 255 : 0; }
    ink.cx.setTransform(1, 0, 0, 1, 0, 0);
    ink.cx.putImageData(img, 0, 0);
    // 2. the look of the pass on that shape.
    const out = glossCanvas(cssW, cssH, k);
    const res = POD_GLOSS_DRAW.paintFinish(out.cx, ink.cv, pass, { w: cssW, h: cssH, k, paper });
    const made = { cv: out.cv, pad, cssW, cssH, zoom: vt[0], sig, el: o._element, pass, paper, tier: res ? res.tier : 'flat' };
    glossSil.set(o, made);
    return made;
  }
  /**
   * Where an element's finish mark is drawn, in canvas units: the box's top-left corner, as drawn in the approved pictures, EXCEPT on the
   * selected picture, whose "297 DPI" badge sits above that same corner: the mark then moves to the box's bottom-left corner so neither
   * covers the other (#306 B2, found in g06b: the badge hid the logo's 16 px mark; the badge is not moved). Takes the object and its
   * bounding box (getBoundingRect(false, true)); returns { x, y }. Called by glossPaint(); also a hook for the tests.
   */
  function glossMarkPoint(o, br = o.getBoundingRect(false, true)) {
    const badge = o === canvas.getActiveObject() && o.type === 'image' && !crop;
    return { x: br.left, y: badge ? br.top + br.height : br.top };
  }
  /**
   * Draws the finish pictures of `list` (each part in its pass's look) onto a context that is in css-pixel space (screen pixels of the
   * canvas), and, when `marks` is set, the finish mark of each part whose shorter side reaches POD_GLOSS.SETTINGS.markHideUnderPx
   * (the size floor: under it the part is drawn in full but without the mark, #340 part 1). Shared by glossPaint (the canvas) and
   * the corner overview (looks, no marks).
   */
  function glossPaintList(ctx, list, vt, marks) {
    for (const o of list) {
      const sil = glossSilhouette(o);
      if (!sil) continue;
      const br = o.getBoundingRect(false, true);
      const ratio = vt[0] / sil.zoom;
      ctx.drawImage(sil.cv, br.left - sil.pad * ratio, br.top - sil.pad * ratio, sil.cssW * ratio, sil.cssH * ratio);
      if (marks && sil.tier === 'mark' && window.POD_FINISH_MARK) {
        const at = glossMarkPoint(o, br);
        POD_FINISH_MARK.draw(ctx, at.x, at.y, sil.pass, 16, { dark: sil.paper === 'black' });
      }
    }
  }
  /** The parts that take a finish picture now: shown, a finish-only shape or a printed part with a finish that is not a photo. */
  function glossShown(objects) { return objects.filter((o) => o && o.visible !== false && o.name !== '__cropper' && (finOnly(o) || (o.finish && glossKindOf(o) !== 'photo'))); }
  /**
   * Paints every finished element in its look, and its mark, onto the canvas (css-pixel space; the caller is inside the viewport
   * transform, so it is undone here). Only on a side that takes a finish, on both layers (on the Print layer a finished part keeps its
   * look and mark), never in preview mode (the eye button hides guides: the looks are guides, "they mark the finish on screen only").
   * Called by the canvas's _renderObjects override below.
   */
  function glossPaint(ctx, objects) {
    if (!glossHere() || st.preview) return;
    const list = glossShown(objects);
    if (!list.length) return;
    const vt = canvas.viewportTransform;
    const inv = fabric.util.invertTransform(vt);
    ctx.save();
    ctx.transform(inv[0], inv[1], inv[2], inv[3], inv[4], inv[5]);
    glossPaintList(ctx, list, vt, true);
    ctx.restore();
  }
  /**
   * The canvas's own drawing of its objects, with the gloss parts added (#306), for the main canvas only (`ctx` is its context and
   * we are not exporting; every export draws on another canvas, so no print file ever sees any of this):
   *  - a gloss-only shape is not drawn (it prints nothing; its tint shows it);
   *  - on the Gloss layer the print is drawn at 50% (a render-time multiplier on the context: `o.opacity` is never touched, so
   *    saving there saves the real opacity; build file point 4: "the print fades to 50%");
   *  - then the tint (glossPaint), above the objects and below the selection handles.
   * Without gloss (glossCfg() null) it is Fabric's own _renderObjects, untouched.
   */
  const baseRenderObjects = canvas._renderObjects;
  canvas._renderObjects = function (ctx, objects) {
    const G = ctx === this.contextContainer && !st.exporting ? glossCfg() : null;
    if (!G) return baseRenderObjects.call(this, ctx, objects);
    glossPaintBands(ctx); // (the no-gloss bands go UNDER the artwork: a title in the fold band stays readable, B2)
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (!o || finOnly(o)) continue; // (#340 F7a: on the black card nothing is drawn but the finishes' pictures, glossPaint below)
      if (st.glossLayer && o.name !== '__cropper') {
        ctx.save();
        ctx.globalAlpha *= 0.5;
        finPlain(o, () => o.render(ctx)); // (#340 part 7: a foil text shows no text style)
        ctx.restore();
      } else finPlain(o, () => o.render(ctx));
    }
    glossPaint(ctx, objects);
  };

  /**
   * Hides the gloss-only shapes of `objs` (a shape that only shines prints nothing) and returns the function that gives them back.
   * Used by withArtworkOnly() (every print file, merge picture, SVG and preview layer) and exportPreview() (the cart picture).
   */
  function hideGlossOnly(objs) {
    const hidden = objs.filter((o) => finOnly(o) && o.visible !== false); // (#340 F7a: on the black card that is every part: nothing is printed there)
    hidden.forEach((o) => { o.visible = false; });
    return () => hidden.forEach((o) => { o.visible = true; });
  }

  /**
   * A design's objects without any gloss: the gloss-only shapes taken out (they print nothing) and the `finish` flag dropped (#340). For
   * a product that has no finishes (the switch is off, or another product): so nothing about gloss can reach its screen, its
   * saved design or its order. Returns the same array when there is nothing to take out. Used by loadObjects(), switchProduct()
   * and add to cart.
   */
  function glossStrip(objects) {
    if (!Array.isArray(objects) || !objects.some((o) => o && (o.finishOnly || o.finish))) return objects;
    return objects.filter((o) => !(o && o.finishOnly)).map((o) => { if (!o || !('finish' in o)) return o; const { finish, ...rest } = o; return rest; });
  }

  /** The layers panel's second line under the name of a glossed element («لمعة») or a gloss-only shape («شكل لمعة بس»), or ''. */
  function glossLayerTag(o) {
    if (!glossCfg() || !glossHere()) return '';
    if (o.blackHidden && finBlackCard()) return `<span class="gloss-ltag">${esc(t('black.hidden'))}</span>`; // (#340 F7a: a photo put aside by the move to the black card: hidden, not deleted)
    // (#340 F4: a finish-only part is tagged «تشطيب بس»; a printed part with a finish names it, in its short word.)
    if (o.finishOnly) return `<span class="gloss-ltag">${esc(t('finish.only.short'))}</span>`;
    if (!o.finish || glossKindOf(o) === 'photo') return '';
    // (#340, names.md: "never a bare «لمعة» or «فويل» for one of them where both can appear", and a short form only where a full name
    // cannot fit, such as a tag: a printed part with a finish shows that finish's mark and short name, «بصمة فويل ذهبي». Review of F4:
    // it still read «لمعة» on a foil.)
    const FM = window.POD_FINISH_MARK;
    if (!FM || !FM.parse(o.finish)) return `<span class="gloss-ltag">${esc(t('gloss.ltag'))}</span>`;
    return `<span class="gloss-ltag finish-ltag">${FM.html(o.finish, POD.lang).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')}${esc(FM.name(o.finish, POD.lang, { short: true }))}</span>`; // (the mark is a picture beside its own name here: hidden from screen readers so the name is read once)
  }

  // ==========================================================================================================================
  // Raised gloss (#306), stage B2: the coverage meter, the no-gloss zones, the gloss checks, the stop on "Add to cart" and the
  // printer's mask file. Build file points 7 (meter), 8 (zones), 9 (checks) and 10 (add to cart), and the brief's "the mask files
  // and the payload on save". Everything here returns at once when glossCfg() is null (the switch is the catalogue), so a product
  // without gloss draws, checks and saves exactly as before.
  // ==========================================================================================================================

  /**
   * Does this object count as gloss on the side shown (#306)? A gloss-only shape, or a printed element whose gloss is on and that
   * is not a photo (a photo never shines, build file point 5). Hidden objects and the crop box do not count. The one rule for the
   * tint, the meter, the checks and the mask, so the four can never disagree about what shines. Takes a Fabric object, returns a boolean.
   */
  const glossCounts = (o) => Boolean(o) && o.visible !== false && o.name !== '__cropper' && Boolean(finOnly(o) || (o.finish && glossKindOf(o) !== 'photo'));

  /** The objects that shine on the side shown (live canvas order, bottom first). Used by the meter, the checks and the mask. */
  const glossLive = () => canvas.getObjects().filter(glossCounts);

  /**
   * The share of the side's trim each KIND of finish covers (#340 F6a, Part 5 and ux-spec 6.1; Management 6 Dec 2026, "Yes and do
   * recommended for all"): `{ [kind]: { pct, raw, panel } }` for the kinds in use on the side (flat gloss `spotuv`, `raisedgloss`,
   * `raisedfoil`, `hotfoil`), or {} when none is. It replaces #306's one number for "gloss":
   *  - a kind's colours are counted TOGETHER (all gold and silver raised foil parts are one union: the printer's sheet between the
   *    pieces sees the foil, not each colour), and two parts over each other count once;
   *  - on a folder each panel is counted by itself (the outside is one 44 cm sheet, the front and the back are its halves, the front the
   *    right one and, on an Arabic page, the left one: the same rule as newThingArea), so a full front is not hidden by an empty back; the
   *    worse panel is the row's, named in `panel` ('front' | 'back'); a letterhead has one count over the sheet (`panel` null);
   *  - `raw` is the share, 0 to 100, not rounded; `pct` is the whole percent the meter shows: rounded, and NEVER 0 for a kind in use (a
   *    sliver reads 1%, ux-spec 6.1, confirmed in 16.1), so 0% means "not in use" and has no row;
   *  - the numbers are the shape each part really draws (glyphs, a logo's solid pixels, a shape's fill or line), never boxes: each part is
   *    drawn at 4 pixels per mm over the trim only (a fixed resolution in trim coordinates, so the number does not change with the zoom), at
   *    full opacity, and the pixels at least half solid count (the same 50% rule as the mask file).
   * `sideId` defaults to the side shown. Only the side shown has live parts to draw: for another side it returns {} (letterheads and folders
   * have one side; a second side would need its saved parts brought to life first, which the checks (F6b) can add if a product ever needs it).
   * The checks of F6b call this per side for the numbers. Cheap enough to run on every check: a 210 x 297 mm sheet is an 840 x 1188 picture.
   */
  function finishCoverage(sideId = st.side) {
    const G = glossCfg();
    if (!G || sideId !== st.side) return {};
    const byKind = new Map();
    for (const o of glossLive()) {
      const kind = POD_GLOSS.passKind(o.finish);
      if (!kind) continue;
      if (!byKind.has(kind)) byKind.set(kind, []);
      byKind.get(kind).push(o);
    }
    if (!byKind.size) return {};
    const R = rects();
    const k = GLOSS_METER_PPMM;
    const w = Math.max(1, Math.round((R.trim.w / R.u) * 25.4 * k));
    const h = Math.max(1, Math.round((R.trim.h / R.u) * 25.4 * k));
    const sx = w / R.trim.w;
    const sy = h / R.trim.h;
    const panels = G.rules.coverage === 'panel';
    const half = Math.floor(w / 2);
    const frontRight = POD.lang !== 'ar';
    const out = {};
    // (Fabric skips an object outside the screen's view (canvas.skipOffscreen): zoomed in on a phone, a shape out of view would count as
    // nothing and a stop could pass. Every finished shape is drawn here, wherever the view is.)
    const skip = canvas.skipOffscreen;
    canvas.skipOffscreen = false;
    const plainBack = finPlainAll(glossLive()); // (#340 F6b: a foil text is its plain letters here too, as in the mask: a style's shadow never counts as foil)
    try {
      for (const [kind, objs] of byKind) {
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        cx.setTransform(sx, 0, 0, sy, -R.trim.x * sx, -R.trim.y * sy); // canvas units -> trim pixels (nothing outside the trim is kept: the picture ends there)
        for (const o of objs) {
          const op = o.opacity;
          o.opacity = 1; // (a faded element still shines fully: the print's opacity is not the finish's)
          try { o.render(cx); } catch (e) { /* an element that cannot draw counts as nothing */ }
          o.opacity = op;
        }
        const d = cx.getImageData(0, 0, w, h).data;
        const count = (x0, x1) => { let on = 0; for (let y = 0; y < h; y++) for (let x = x0, i = (y * w + x0) * 4 + 3; x < x1; x++, i += 4) if (d[i] >= 128) on++; return (on / ((x1 - x0) * h)) * 100; };
        let raw;
        let panel = null;
        if (panels) {
          const left = count(0, half);
          const right = count(half, w);
          const front = frontRight ? right : left;
          const back = frontRight ? left : right;
          panel = back > front ? 'back' : 'front'; // (a tie names the front)
          raw = Math.max(front, back);
        } else raw = count(0, w);
        out[kind] = { raw, pct: Math.max(1, Math.round(raw)), panel };
      }
    } finally {
      plainBack();
      canvas.skipOffscreen = skip;
    }
    return out;
  }
  /**
   * The number the checks stop on, as #306 had it ("how much of the side shines"): the largest share any ONE kind covers (the kinds are
   * separate runs at the printer, each with its own sheet between the pieces). Kept under its old name for the hooks and the checks of
   * F6b, which will use finishCoverage() per kind. 0 when nothing is finished.
   */
  function glossCoverage() {
    return Object.values(finishCoverage()).reduce((m, c) => Math.max(m, c.raw), 0);
  }
  const GLOSS_METER_PPMM = 4; // counting resolution of the meter: 0.25 mm per pixel is far finer than the 1 % steps it reports

  /**
   * The no-finish zones of the side shown, in mm in its trim coordinates: [{ kind: 'edge', rects }, { kind: 'fold', rect, edge: 'spine' }]
   * (the folder's spine band, #340), or [] when finishes are not on for this side. The rules are POD_GLOSS.zones (shared with the server); the product is passed with each side
   * as THIS size's physical inches (sideDef), so a size that prints bigger or smaller gets its own band. (#306 point 8)
   */
  function glossZones() {
    const G = glossCfg();
    if (!G || !glossHere()) return [];
    const p = st.product;
    return POD_GLOSS.zones({ id: p.id, safeIn: p.safeIn, sides: p.sides.map((s) => sideDef(s.id)) }, st.side); // (#340: no options argument any more)
  }
  /** The zones in canvas units: { edge: [rect], fold: rect|null }, or null when there are none. Used to draw the bands and the labels. */
  function glossZonesCanvas() {
    const zs = glossZones();
    if (!zs.length) return null;
    const R = rects();
    const k = R.u / 25.4;
    const conv = (r) => ({ x: R.trim.x + r.x * k, y: R.trim.y + r.y * k, w: r.w * k, h: r.h * k });
    const edge = zs.find((z) => z.kind === 'edge');
    const fold = zs.find((z) => z.kind === 'fold');
    return { edge: edge ? edge.rects.map(conv) : [], fold: fold ? { ...conv(fold.rect), edge: fold.edge } : null };
  }
  /**
   * Are the bands drawn now? On the Gloss layer always (they say where gloss may not go); on the Print layer only while a gloss
   * check names a band (so the customer who is sent back to fix a stop sees which band it is). Never in the preview (the eye button).
   */
  const glossBandsOn = () => Boolean(glossCfg() && glossHere() && !st.preview && (st.glossLayer || (st.glossBandHits && st.glossBandHits.length)));

  /**
   * Draws the no-gloss bands UNDER the artwork (called by the canvas._renderObjects override, inside the viewport transform): the
   * edge band as a −45° hatch (1 px, rgba(70,74,82,.6), every 6 px), and on a folder the spine band as a flat #e3e6ec fill, a vertical
   * band in the middle (#340; it was one edge band on the folded card) with a dash-dot fold line (1.5 px --ink-2, 8 3 2 3) on each
   * of the two spine folds, no hatch. On a dark surface the hatch is white (build file, "Ready for a dark paper").
   * Takes the context; returns nothing.
   */
  function glossPaintBands(ctx) {
    if (!glossBandsOn()) return;
    const Z = glossZonesCanvas();
    if (!Z) return;
    const px = 1 / canvas.viewportTransform[0];
    const R = rects();
    ctx.save();
    if (Z.edge.length) {
      ctx.save();
      ctx.beginPath();
      Z.edge.forEach((r) => ctx.rect(r.x, r.y, r.w, r.h));
      ctx.clip();
      ctx.strokeStyle = POD.luminance(surfaceHex()) < 0.3 ? 'rgba(255,255,255,.8)' : 'rgba(70,74,82,.6)';
      ctx.lineWidth = px;
      ctx.setLineDash([]);
      ctx.beginPath();
      const step = 6 * Math.SQRT2 * px; // 6 px between lines, measured across them
      for (let c = R.trim.x - R.trim.h; c < R.trim.x + R.trim.w + R.trim.h; c += step) { ctx.moveTo(c, R.trim.y + R.trim.h); ctx.lineTo(c + R.trim.h, R.trim.y); } // ('/' lines, as the drawing's −45deg gradient)
      ctx.stroke();
      ctx.restore();
    }
    if (Z.fold) {
      const f = Z.fold;
      // (#340 F7a, Part 11: on the black card the band is a see-through light veil over the black, rgba(227,230,236,.40): the card's own black shows through)
      const veil = finBlackCard() ? 'rgba(227,230,236,.40)' : '#e3e6ec';
      ctx.fillStyle = veil; // 100 %, not the drawing's 85 % (QA 57)
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.strokeStyle = veil;
      ctx.lineWidth = px;
      ctx.strokeRect(f.x + px / 2, f.y + px / 2, f.w - px, f.h - px);
      // The two spine folds are the band's own edges less the band beyond each (the rules' bandMm), so lines sit that far inside it.
      const rules = glossCfg() && glossCfg().rules;
      const band = (rules && rules.spine ? rules.spine.bandMm : 0) * (R.u / 25.4);
      ctx.strokeStyle = '#4a5160';
      ctx.lineWidth = 1.5 * px;
      ctx.setLineDash([8 * px, 3 * px, 2 * px, 3 * px]);
      ctx.beginPath();
      [f.x + band, f.x + f.w - band].forEach((x) => { ctx.moveTo(x, f.y); ctx.lineTo(x, f.y + f.h); });
      ctx.stroke();
    }
    ctx.restore();
  }
  /** The fold band in canvas units, when it is drawn now (the safe line is clipped out of it), else null. Used by the guide drawing. */
  function glossFoldDrawn() {
    if (!glossBandsOn()) return null;
    const Z = glossZonesCanvas();
    return Z && Z.fold ? Z.fold : null;
  }

  // The zone labels «حافة» / «طيّة»: white pills on the canvas, drawn above everything (after:render). «طيّة» stays while the Gloss layer
  // is open; «حافة» shows when the layer opens and fades after 1.8 s over 0.2 s (none under reduced motion), and never while
  // something is selected (it covered the selection's turn handle in the drawings). Build file point 8.
  const GLOSS_LABEL = { showMs: 1800, fadeMs: 200 };
  let glossLabelTimer = null;
  /** The pill: text centred at (x, y) in canvas units, optionally turned −90°, at the given opacity. `px` = canvas units per screen pixel. */
  function glossLabel(ctx, text, x, y, px, rot, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(-Math.PI / 2);
    ctx.font = `700 ${12 * px}px Cairo, system-ui, sans-serif`;
    ctx.direction = POD.lang === 'ar' ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 20 * px; // padding 2 x 10
    const h = 20 * px; // 12 px text at 1.5 line height is 18 + 2 for the border
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); else ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.lineWidth = px;
    ctx.strokeStyle = '#e3e6ec';
    ctx.stroke();
    ctx.fillStyle = '#171a21';
    ctx.fillText(text, 0, px);
    ctx.restore();
  }
  canvas.on('after:render', (opt) => {
    if (st.preview || st.exporting || overview.busy || !glossCfg() || !glossHere()) return;
    const ctx = (opt && opt.ctx) || canvas.contextContainer;
    const vt = canvas.viewportTransform;
    const px = 1 / vt[0];
    const Z = glossZonesCanvas();
    if (!Z) return;
    const R = rects();
    ctx.save();
    ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
    // The bands a gloss check names: outlined red dashed, like an element that is out of bounds (build file point 9).
    const hits = st.glossBandHits || [];
    if (hits.length) {
      const k = R.u / 25.4;
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.lineWidth = 2 * px;
      ctx.strokeStyle = 'rgba(224, 49, 49, .95)';
      hits.forEach((r) => ctx.strokeRect(R.trim.x + r.x * k, R.trim.y + r.y * k, r.w * k, r.h * k));
      ctx.setLineDash([]);
    }
    st.edgeTagBox = null;
    if (st.glossLayer) {
      if (Z.fold) glossLabel(ctx, t('gloss.zone.fold'), Z.fold.x + Z.fold.w / 2, Z.fold.y + Z.fold.h / 2, px, true, 1);
      const age = Date.now() - (st.glossLabelAt || 0);
      const still = !canvas.getActiveObject();
      if (Z.edge.length && still && age < GLOSS_LABEL.showMs + GLOSS_LABEL.fadeMs) {
        const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const alpha = calm ? (age < GLOSS_LABEL.showMs ? 1 : 0) : age < GLOSS_LABEL.showMs ? 1 : 1 - (age - GLOSS_LABEL.showMs) / GLOSS_LABEL.fadeMs;
        if (alpha > 0) {
          const top = Z.edge[0];
          // (#340 fact 2, row 7 and question 35: the tag starts at the trim line (it was centred astride it, 10 px up into the size label above
          // the page); on a folder it keeps to the middle of the left panel, never on the spine band; and it steps down off the DPI badge and
          // the size label if they would meet it. Its box is kept for the tests: st.edgeTagBox.)
          const text = t('gloss.zone.edge');
          ctx.save();
          ctx.font = `700 ${12 * px}px Cairo, system-ui, sans-serif`;
          const tw = ctx.measureText(text).width + 20 * px;
          ctx.restore();
          const th = 20 * px;
          let cx = R.trim.x + R.trim.w / 2;
          if (Z.fold) cx = R.trim.x + (Z.fold.x - R.trim.x) / 2;
          let cy = top.y + th / 2 + px; // (its top edge on the trim line: over the band, never above the page where the size label is)
          const hit = (b) => b && cx - tw / 2 < b.x + b.w + 2 * px && cx + tw / 2 > b.x - 2 * px && cy - th / 2 < b.y + b.h + 2 * px && cy + th / 2 > b.y - 2 * px;
          for (let k = 0; k < 4 && (hit(st.areaLabelBox) || hit(st.dpiBadgeBox)); k++) cy += th + 4 * px;
          st.edgeTagBox = { x: cx - tw / 2, y: cy - th / 2, w: tw, h: th };
          glossLabel(ctx, text, cx, cy, px, false, alpha);
          clearTimeout(glossLabelTimer);
          glossLabelTimer = setTimeout(() => canvas.requestRenderAll(), alpha < 1 ? 40 : GLOSS_LABEL.showMs - age + 10); // (the next frame of the fade, or the moment it starts)
        }
      }
    }
    ctx.restore();
  });

  /**
   * A name for a gloss element in a message: a text is already named in its own quotes («…» / “…”) by layerName(); a shape or logo
   * gets the same quotes, so every message reads alike (build file point 14). Takes an object, returns a string.
   */
  function glossName(o) {
    if (isText(o)) return layerName(o);
    const [qo, qc] = POD.lang === 'ar' ? ['«', '»'] : ['“', '”'];
    return `${qo}⁨${layerName(o)}⁩${qc}`;
  }
  /** Does a shape have a real fill (a solid area, for the "big solid area" check)? A group (a drawing) counts as solid. */
  const glossSolid = (o) => o.type === 'group' || (typeof o.fill === 'string' && o.fill !== '' && o.fill !== 'transparent' && o.fill !== 'none' && !/^rgba?\([^)]*,\s*0(\.0+)?\s*\)$/.test(o.fill));

  // ==========================================================================================================================
  // F6b (#340 part 6): the checks before the cart, per finish. Management, 6 Dec 2026: "Yes and do recommended for all". The rules are
  // POD_GLOSS.checkElements (shared with the server); this builds its input from the live canvas and turns its answer into the list's
  // lines, the red toast and the warnings that travel with the design.
  // ==========================================================================================================================
  const FIN_OVERLAP = { minPx: 3, maxPairs: 60 }; // (two finishes on at least 3 pixels at 4 px/mm, 0.2 mm²; at most 60 pairs looked at per check, so a phone never stalls)
  /** The finish's full name in the page's language: «بصمة فويل ذهبي» / "Hot foil, gold" (one function for the mark's name everywhere). */
  const finName = (pass) => (window.POD_FINISH_MARK ? POD_FINISH_MARK.name(pass, POD.lang) : String(pass));
  /** Does a part's fill or stroke (or any part inside a group) hold a gradient? */
  const finGradient = (o) => isGradient(o.fill) || isGradient(o.stroke) || (Array.isArray(o._objects) && o._objects.some(finGradient));
  /** Does a part (or one inside a group) cast a shadow? */
  const finShadow = (o) => Boolean(o.shadow && (o.shadow.blur > 0 || o.shadow.offsetX || o.shadow.offsetY)) || (Array.isArray(o._objects) && o._objects.some(finShadow));
  /** A shape's thinnest side or its stroke, in mm (a line, a rule, a thin bar); undefined for a group (a drawing) and for anything that is not a plain shape. */
  function finLineMm(o, mm) {
    if (o.type === 'group' || o.type === 'image' || isText(o)) return undefined;
    const sx = Math.abs(o.scaleX || 1);
    const sy = Math.abs(o.scaleY || 1);
    const stroked = o.stroke && o.strokeWidth > 0;
    if (o.type === 'line' || (!glossSolid(o) && stroked)) return o.strokeWidth * (o.strokeUniform ? 1 : Math.min(sx, sy)) * mm;
    return Math.min((o.width || 0) * sx, (o.height || 0) * sy) * mm;
  }
  /**
   * The pairs of finished parts of two DIFFERENT finishes that sit on the same pixels (the `overlap` stop): from each part's real drawing
   * at 4 pixels per mm (as the meter draws), only where the two boxes meet, so a ring round a word of another finish is fine and a box over
   * a box is not enough. Only pairs of different passes whose boxes meet are drawn, and only the meeting area, so with one finish (or parts far
   * apart) nothing is drawn at all. Returns [[idA, idB]] using the ids of `els`.
   */
  function finOverlaps(els, byId, R) {
    const out = [];
    const skip = canvas.skipOffscreen;
    canvas.skipOffscreen = false;
    let looked = 0;
    const back = finPlainAll([...byId.values()]); // (a foil text is its plain letters, as on the mask)
    try {
      for (let i = 0; i < els.length && looked < FIN_OVERLAP.maxPairs; i++) {
        for (let j = i + 1; j < els.length && looked < FIN_OVERLAP.maxPairs; j++) {
          const a = els[i];
          const b = els[j];
          if (!a.pass || !b.pass || a.pass === b.pass) continue;
          const oa = byId.get(a.id);
          const ob = byId.get(b.id);
          const ra = absRect(oa);
          const rb = absRect(ob);
          const x0 = Math.max(ra.left, rb.left);
          const y0 = Math.max(ra.top, rb.top);
          const x1 = Math.min(ra.left + ra.width, rb.left + rb.width);
          const y1 = Math.min(ra.top + ra.height, rb.top + rb.height);
          if (!(x1 > x0 && y1 > y0)) continue;
          looked++;
          const k = (GLOSS_METER_PPMM * 25.4) / R.u; // pixels per canvas unit
          const w = Math.max(1, Math.ceil((x1 - x0) * k));
          const h = Math.max(1, Math.ceil((y1 - y0) * k));
          const alpha = (o) => {
            const cv = document.createElement('canvas');
            cv.width = w;
            cv.height = h;
            const cx = cv.getContext('2d', { willReadFrequently: true });
            cx.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
            const op = o.opacity;
            o.opacity = 1;
            try { o.render(cx); } catch (e) { /* a part that cannot draw counts as nothing */ }
            o.opacity = op;
            return cx.getImageData(0, 0, w, h).data;
          };
          const da = alpha(oa);
          const db = alpha(ob);
          let n = 0;
          for (let p = 3; p < da.length && n < FIN_OVERLAP.minPx; p += 4) if (da[p] >= 128 && db[p] >= 128) n++;
          if (n >= FIN_OVERLAP.minPx) out.push([a.id, b.id]);
        }
      }
    } finally {
      back();
      canvas.skipOffscreen = skip;
    }
    return out;
  }
  /** «تدرّج وظل»: the whats of a soft part in a sentence, joined by the page's own "and". */
  function finWhatText(list) {
    const words = list.map((w) => t('finish.what.' + w));
    try { return new Intl.ListFormat(POD.lang, { style: 'long', type: 'conjunction' }).format(words); } catch (e) { return words.join(POD.lang === 'ar' ? ' و' : ' and '); }
  }
  /**
   * The finish checks of the side shown (#340 F6b, Part 6; before: glossIssues, kept as an alias). Builds the elements POD_GLOSS.checkElements
   * needs from the live canvas (its finish, name, kind, whether Arabic, size in points, box in mm in trim coordinates, thinnest side, what
   * makes it not solid, whether a finish-only part is over a photo, whether it waits for its finish), the per-kind zones and numbers, the
   * coverage per kind (finishCoverage), the pairs on the same pixels, the paper and the product's finishes; runs the shared rules; groups them
   * (three of a kind, then "and n more"); and turns them into editor issues: { level 'error' | 'warn', key, text (the words, ready), obj / objs
   * (to outline and select), fin: true, gloss: true, stop: true for a stop, params }. A part of the black card's hidden photos (F7 sets
   * `blackHidden`) is one more warning. Also sets st.finCov, st.glossBandHits (the bands to outline red) and st.finWaiting (the parts waiting
   * for a finish: the stop outline with its light red fill). Returns { issues, stops (before grouping: the red toast counts them), warns
   * (ungrouped, for clientChecks), raw }. Only the side shown has live parts: another side gives nothing. Called by checkIssues().
   */
  function finishIssues(sideId = st.side) {
    st.glossBandHits = [];
    st.finCov = null;
    st.finWaiting = new Set();
    const G = glossCfg();
    if (!G || sideId !== st.side || !glossHere(sideId)) return { issues: [], stops: 0 }; // (switched off or another side: the old shape, so a design without finishes reads exactly as before)
    const R = rects();
    const mm = 25.4 / R.u;
    const trimMm = { w: R.trim.w * mm, h: R.trim.h * mm };
    const live = glossLive();
    const parts = canvas.getObjects().filter((o) => o.visible !== false && o.name !== '__cropper' && !finOnly(o) && glossKindOf(o) === 'photo' && o.type === 'image');
    const byId = new Map();
    const els = live.map((o, i) => {
      const r = absRect(o);
      const kind = glossKindOf(o);
      const text = kind === 'text';
      const id = String(i);
      byId.set(id, o);
      const pass = o.finish || null;
      const pk = POD_GLOSS.passKind(pass);
      const box = { x: (r.left - R.trim.x) * mm, y: (r.top - R.trim.y) * mm, w: r.width * mm, h: r.height * mm };
      // (#340, Management 6 Dec 2026, "Gloss OK, foil stopped": the rules stop it only under a foil; flat and raised gloss over a photo pass)
      const over = finOnly(o) && parts.some((p) => { const q = absRect(p); return r.left < q.left + q.width && q.left < r.left + r.width && r.top < q.top + q.height && q.top < r.top + r.height; });
      return {
        id, name: glossName(o), kind, pass, finishOnly: finOnly(o), waiting: finOnly(o) && !pass, arabic: text && D.ARABIC_RE.test(o.text || ''),
        pt: text ? POD_GLOSS.textPt(o.fontSize, o.scaleY, R.u) : undefined, rectMm: box, solid: kind === 'shape' && glossSolid(o),
        lineMm: kind === 'shape' && pass ? finLineMm(o, mm) : undefined,
        soft: pk && !finBlackCard() ? POD_GLOSS.softOf({ text, textFx: o.textFx || null, gradient: finGradient(o), shadow: finShadow(o), opacity: o.opacity == null ? 1 : o.opacity }, pk) : [],
        overPhoto: over,
      };
    });
    // (#340 F6a: the meter counts each kind of finish on its own; `st.finCov` is what the last check counted, and each kind has its own warn and
    // stop number, so a stop is a stop for whichever kind it is.)
    // (#340 F6b review: the pixel work (the coverage per kind and the pairs on the same pixels) draws the parts over the whole sheet at 4 px/mm,
    // and the check runs every frame while a part is dragged. While a finger is down it reuses the last numbers (the meter reads «—» then
    // anyway); when she lets go, mouse:up clears st.dragging and runs the check again, which counts afresh. So a phone does not stall in a drag.)
    const reuse = Boolean(st.dragging && st.finPixLast && st.finPixLast.side === st.side);
    st.finCov = reuse ? st.finPixLast.cov : finishCoverage();
    const worstKind = finMeterWorst(finMeterRows(st.finCov));
    const prod = { id: st.product.id, safeIn: st.product.safeIn, sides: st.product.sides.map((s) => sideDef(s.id)) };
    const kinds = [...new Set(els.map((e) => POD_GLOSS.passKind(e.pass)).filter(Boolean))];
    const zones = glossZones();
    const zonesByKind = {};
    kinds.forEach((k) => { zonesByKind[k] = POD_GLOSS.zones(prod, st.side, k); });
    const used = new Set(els.map((e) => e.pass).filter(Boolean));
    const pairsNow = () => (used.size > 1 ? finOverlaps(els, byId, R).map(([x, y]) => [byId.get(x), byId.get(y)]) : []);
    const pairObjs = reuse ? st.finPixLast.pairs : pairsNow();
    st.finPixLast = { side: st.side, cov: st.finCov, pairs: pairObjs }; // (the pairs kept as the parts themselves: the ids are this check's indexes)
    const idOf = new Map([...byId].map(([id, o]) => [o, id]));
    const overlaps = pairObjs.filter(([a, b]) => idOf.has(a) && idOf.has(b)).map(([a, b]) => [idOf.get(a), idOf.get(b)]);
    const paper = color();
    const raw = POD_GLOSS.checkElements(els, { trimMm, zones, zonesByKind, coverage: st.finCov, overlaps, paper: st.colorId, paperLight: POD_GLOSS.lightPaper(paper.hex), paperName: tr(paper.name), fin: G.fin, side: st.side });
    // The black card's photos that were hidden (F7 marks them `blackHidden`): one warning with the count (`black.check.photos.*`).
    const hidden = canvas.getObjects().filter((o) => o.blackHidden).length;
    if (hidden) raw.push({ key: 'black.check.photos', level: 'warn', ids: [], vars: { n: hidden } });
    // The bands an element is in: outlined red dashed with it (the same dashed red as an element out of bounds).
    const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const is of raw) {
      if (is.key !== 'finish.check.edge' && is.key !== 'finish.check.fold') continue;
      const el = els.find((e) => e.id === is.ids[0]);
      if (!el) continue;
      const zs = zonesByKind[is.kind] || zones;
      const z = zs.find((q) => q.kind === (is.key === 'finish.check.fold' ? 'fold' : 'edge'));
      if (!z) continue;
      (z.rects || [z.rect]).filter((q) => meets(el.rectMm, q)).forEach((q) => st.glossBandHits.push(q));
    }
    raw.filter((x) => x.key === 'finish.check.waiting').forEach((x) => x.ids.forEach((id) => byId.get(id) && st.finWaiting.add(byId.get(id))));
    const stops = raw.filter((x) => x.level === 'stop').length;
    const pt = (n) => plural('gloss.pt', n);
    const num = (v) => POD.num(v);
    const issues = POD_GLOSS.group(raw).map((is) => {
      const v = is.vars || {};
      const p = { ...v };
      const fin = is.pass ? finName(is.pass) : '';
      switch (is.key) {
        case 'finish.check.textStop': case 'finish.check.textWarn': Object.assign(p, { finish: fin, pt: pt(v.pt), min: pt(v.min) }); break;
        case 'finish.check.lineStop': case 'finish.check.lineWarn': Object.assign(p, { finish: fin, mm: num(v.mm), min: num(v.min) }); break;
        case 'finish.check.gap': case 'finish.check.mixGap': Object.assign(p, { mm: num(v.mm), min: num(v.min) }); break;
        case 'finish.check.edge': case 'finish.check.fold': p.mm = num(v.mm); break;
        case 'finish.check.big': Object.assign(p, { finish: fin, w: num(v.w), h: num(v.h) }); break;
        case 'finish.check.soft': p.what = finWhatText(v.what || []); break;
        case 'finish.check.off': Object.assign(p, { finish: fin, parts: (v.parts || []).join(POD.lang === 'ar' ? '، ' : ', ') }); break;
        case 'gloss.check.more': p.n = num(v.n); break;
        default: break;
      }
      let key = is.key;
      if (key === 'finish.check.tooMany') key = v.n <= 10 ? 'finish.check.tooMany.few' : 'finish.check.tooMany.many';
      if (key === 'finish.check.tooMany.few' || key === 'finish.check.tooMany.many') p.n = num(v.n);
      let text;
      if (is.key === 'finish.meter.warn' || is.key === 'finish.meter.stop') {
        const row = finMeterRows(st.finCov).find((r) => r.kind === is.kind) || worstKind;
        text = row ? finMeterMessage(row, is.key === 'finish.meter.stop' ? 'stop' : 'warn') : t(is.key, { finish: t('finish.' + is.kind), pct: num(v.pct), side: finSideWord() });
      } else if (is.key === 'black.check.photos') text = plural('black.check.photos', v.n);
      else text = t(key, p);
      const objs = (is.ids || []).map((id) => byId.get(id)).filter(Boolean);
      return { level: is.level === 'stop' ? 'error' : 'warn', key: is.key, fin: true, gloss: true, stop: is.level === 'stop', obj: objs[0] || null, objs, params: { ...v }, pass: is.pass, passes: is.passes, kind: is.kind, panel: is.panel, text };
    });
    return { issues, stops, warns: raw.filter((x) => x.level === 'warn'), raw };
  }
  const glossIssues = finishIssues; // (the old name: the hooks and the older tests still call it)

  // ---------- The coverage meter ----------
  /**
   * Where the meter lives (#306 build file point 7): on a computer at the top of the docked panel (a section of it, pinned there, so
   * it is visible without scrolling at 1366 x 768: QA 36; the gloss row itself starts below the fold there). It sits at the top of #sec-product, not
   * beside it, because the panel's first child must stay #sec-product (editor-props-first, editor-stage7); sticky works from there too); on a phone in the
   * check sheet when that is open (meter, list, legend: QA 21), else at the foot of the stage, never over the canvas. One node,
   * moved: it is never inside #prod-options, which is rebuilt with innerHTML. Called by renderGlossMeter().
   */
  function glossPlaceMeter() {
    const m = $('gloss-meter');
    if (!m) return;
    const where = !MOBILE.matches ? 'panel' : st.sheet === 'check' ? 'sheet' : 'stage';
    const host = where === 'panel' ? $('sec-product') : where === 'sheet' ? $('sec-check') : document.querySelector('.stage-wrap');
    if (!host) return;
    if (m.parentNode !== host) {
      if (where === 'panel') host.prepend(m);
      else if (where === 'sheet') host.querySelector('h3').after(m);
      else host.appendChild(m);
    }
    m.classList.toggle('on-stage', where === 'stage');
    m.classList.toggle('in-panel', where === 'panel');
    m.classList.toggle('in-sheet', where === 'sheet');
    $('sec-check').classList.toggle('gloss-order', where === 'sheet' && Boolean(glossCfg() && glossHere()));
  }
  /**
   * Should the meter show now? Only while gloss is on for the side shown, and (our reading of the pictures: g02c-1 has none) on the
   * Gloss layer or once something shines; never over the preview. A phone with a sheet other than the check sheet open has no room
   * for it on the stage, and the sheet covers it anyway.
   */
  const glossMeterOn = () => Boolean(glossCfg() && glossHere() && !st.preview && glossAny()); // (#340 F6a: one row per finish in USE, so with nothing used there is no row and no meter; on the empty layer the note says what to do)
  /** Does the meter sit on the stage of a phone now (so the design area keeps its room)? Used by pillRoom(). */
  const glossMeterOnStage = () => Boolean(MOBILE.matches && !st.sheet && !st.finRowOpen && glossMeterOn()); // (#340 fact 1: away while the finish row is open)
  /**
   * The meter's rows (#340 F6a, Part 5 and ux-spec 6.1): one per KIND of finish in use on the side shown, from what the last check counted
   * (`cov` = finishCoverage()); a kind with no number yet (just added, the check not run) has none and reads «—». Each row: { kind, pass
   * (the first pass of that kind in use: its mark), pct (whole, never 0), raw, panel, level ('ok' | 'warn' | 'stop'), warn, stop (the
   * kind's numbers: POD_GLOSS.coverageNumbers; a kind with none of its own reads the spot UV pair, the samples), busy }. The level is read
   * from the unrounded share, so nothing over the stop number can pass as «كتير»; and the whole percent shown never sits at or under the
   * number its tag says it is over (30.2% reads 31% with «كتير», not 30% with it): a rounded-down figure beside a warning confused her.
   */
  function finMeterRows(cov = st.finCov) {
    const passes = new Map(); // kind -> first pass in use (the live canvas: the side shown)
    for (const o of glossLive()) { const kind = POD_GLOSS.passKind(o.finish); if (kind && !passes.has(kind)) passes.set(kind, o.finish); }
    return FIN_KINDS.filter((kind) => passes.has(kind)).map((kind) => {
      const c = cov && cov[kind];
      const n = POD_GLOSS.coverageNumbers(kind);
      if (!c) return { kind, pass: passes.get(kind), pct: null, raw: null, panel: null, level: 'none', warn: n.warn, stop: n.stop, busy: true };
      const level = POD_GLOSS.coverageLevel(Math.max(c.raw, 1e-6), kind); // (a kind in use is never «none»: a sliver that counts no pixel is still «تمام», 1%)
      const pct = level === 'warn' ? Math.max(c.pct, n.warn + 1) : level === 'stop' ? Math.max(c.pct, n.stop + 1) : c.pct;
      return { kind, pass: passes.get(kind), pct, raw: c.raw, panel: c.panel, level, warn: n.warn, stop: n.stop, busy: false };
    });
  }
  const FIN_LEVEL_RANK = { none: 0, ok: 1, warn: 2, stop: 3 };
  /** The row with the worst level (a stop, then a warning, then the highest share), or null: the one row a phone's stage and a computer's panel show. */
  function finMeterWorst(rows) {
    return rows.slice().sort((a, b) => (FIN_LEVEL_RANK[b.level] - FIN_LEVEL_RANK[a.level]) || ((b.raw || 0) - (a.raw || 0)) || (FIN_KINDS.indexOf(a.kind) - FIN_KINDS.indexOf(b.kind)))[0] || null;
  }
  /** «الورقة» on a letterhead; on a folder the panel it counted: «وش الفولدر» / «ضهر الفولدر». */
  const finMeterSide = (row) => t('finish.side.' + (st.product.id === 'letterhead' ? 'sheet' : row.panel || 'front'));
  /** The sentence of a warning or a stop for a row (the two clear glosses keep the reason that the copies stick together; a foil's reason is the printer's to give). */
  function finMeterMessage(row, level) {
    const finish = t('finish.' + row.kind);
    if (level === 'stop') return t('finish.meter.stop', { finish, pct: POD.num(row.stop) });
    return row.kind === 'spotuv' || row.kind === 'raisedgloss' ? t('finish.meter.warn.gloss', { finish }) : t('finish.meter.warn', { finish, side: finMeterSide(row) });
  }
  /** One meter row's HTML: its mark, the sentence, the tag, the bar with the kind's two ticks, and (a computer) the line for amber and red. */
  function finMeterRowHtml(row, { busy, line }) {
    const FM = window.POD_FINISH_MARK;
    const dash = busy || row.busy;
    const finish = t('finish.' + row.kind);
    const text = dash ? t('finish.meter.busy', { finish, side: finMeterSide(row) }) : t('finish.meter', { finish, pct: POD.num(row.pct), side: finMeterSide(row) });
    const level = dash ? 'none' : row.level;
    const tag = level === 'ok' ? t('gloss.meter.ok') : level === 'warn' ? t('finish.meter.warnTag') : level === 'stop' ? t('finish.meter.stopTag') : '';
    const msg = line && (level === 'warn' || level === 'stop') ? finMeterMessage(row, level) : '';
    const mark = FM ? FM.html(row.pass, POD.lang).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"') : ''; // (the sentence names the finish: the mark is the picture beside it)
    return `<div class="gm-item ${level === 'none' || level === 'ok' ? '' : level}" data-gm-kind="${row.kind}"><div class="gm-row">${mark}<span class="gm-text">${esc(text)}</span>${tag ? `<span class="gm-tag ${level === 'ok' ? '' : level}">${esc(tag)}</span>` : ''}</div>
        <div class="gm-track" aria-hidden="true"><span class="gm-fill ${level === 'ok' || level === 'none' ? '' : level}" style="width:${dash ? 0 : Math.min(100, row.pct)}%"></span><i class="gm-tick" style="inset-inline-start:${row.warn}%"></i><i class="gm-tick" style="inset-inline-start:${row.stop}%"></i></div>${msg ? `<p class="gm-msg" role="status">${esc(msg)}</p>` : ''}</div>`;
  }
  /**
   * Draws the meter (#306 point 7, #340 F6a) from what the last check counted (st.finCov): a phone's stage and a computer's panel show the
   * WORST row only (a stop, then a warning, then the highest share: room for one; four sticky rows would take about 190 px of a 487 px
   * panel), the check sheet shows every row. A row: the finish's mark, "Hot foil covers 21% of the sheet", a tag (Good / A lot / Too much;
   * none at 0), a 10 px bar filled from the start edge with the kind's two ticks, and on a computer the line under it for amber and red.
   * `busy` (a drag or resize in progress, or a kind not counted yet) shows «—» and an empty bar: the number is not counted while a shape
   * moves. Hides itself when it should not show (nothing finished, the preview, the finish row open on a phone). Called by renderCheck(),
   * setSheet(), renderOptions() and the drag events; needs no arguments.
   */
  let glossMeterKey = '';
  function renderGlossMeter(busy = Boolean(st.dragging)) {
    const m = $('gloss-meter');
    if (!m) return;
    const on = glossMeterOn();
    glossPlaceMeter();
    m.hidden = !on || Boolean(MOBILE.matches && st.finRowOpen); // (#340 fact 1: away while the finish row is open)
    if (on) {
      const all = finMeterRows();
      const inSheet = MOBILE.matches && st.sheet === 'check';
      const worst = finMeterWorst(all);
      const rows = inSheet ? FIN_KINDS.map((k) => all.find((r) => r.kind === k)).filter(Boolean) : worst ? [worst] : [];
      const panel = !MOBILE.matches;
      const worstLevel = busy || !worst || worst.busy ? 'none' : worst.level;
      m.className = `gloss-meter ${worstLevel === 'none' || worstLevel === 'ok' ? '' : worstLevel} ${m.className.match(/\b(on-stage|in-panel|in-sheet)\b/g) || ''}`.replace(/\s+/g, ' ').trim();
      m.innerHTML = rows.map((r) => finMeterRowHtml(r, { busy, line: panel })).join('');
      m.setAttribute('aria-label', rows.map((r) => (busy || r.busy ? t('finish.meter.busy', { finish: t('finish.' + r.kind), side: finMeterSide(r) }) : t('finish.meter', { finish: t('finish.' + r.kind), pct: POD.num(r.pct), side: finMeterSide(r) }))).join('. '));
    }
    // (the design area keeps its room at the foot on a phone; fit() reads pillRoom())
    const key = `${on}|${glossMeterOnStage()}`;
    if (key !== glossMeterKey) { glossMeterKey = key; requestAnimationFrame(() => fit()); }
  }
  // While a shape is moved, resized or turned the number is not counted: «—» and an empty bar (point 7). It is counted again when the
  // gesture ends (the commit runs the check).
  ['object:moving', 'object:scaling', 'object:rotating'].forEach((ev) => canvas.on(ev, () => { if (glossCfg() && glossMeterOn() && !st.glossBusyShown) { st.glossBusyShown = true; renderGlossMeter(true); } }));
  canvas.on('mouse:up', () => { st.glossBusyShown = false; if (glossCfg()) renderGlossMeter(false); });

  // ---------- Where the Print | Gloss chips go on a computer ----------
  /**
   * Puts the chips field (#method-field) in its place in the panel: before the quantity box on a product with finishes (so the
   * layer switch is on screen without scrolling, QA 36), after it for every other product, as before #306. (#340: there is no
   * gloss option row any more to put it under.) Called at the top of renderOptions().
   */
  function glossParkChips() {
    const mf = $('method-field');
    const qf = $('qty-field');
    if (!mf || !qf || !qf.parentNode) return;
    if (glossCfg()) { if (mf.nextElementSibling !== qf) qf.parentNode.insertBefore(mf, qf); } else if (qf.nextElementSibling !== mf) qf.after(mf);
  }
  MOBILE.addEventListener('change', () => { if (glossCfg()) { renderOptions(); renderGlossMeter(); } });

  // ---------- The printer's mask ----------
  /**
   * Runs fn with the canvas showing ONLY the parts of one finish (`pass`; without it, the parts of every finish together, which the
   * preview uses), as one solid colour's worth of alpha: through the same export gate as the print (withArtworkOnly: no guides, no
   * tint, no product, st.exporting, clipped to `clip` = the trim, so nothing lands in the bleed), every other object hidden, the
   * finished ones at full opacity (a faded print is still full finish). A photo that is finished (it cannot be) is hidden like any
   * photo. Everything is put back in `finally`. Returns what fn returns. (#340: one mask per pass.)
   */
  function withPassOnly(pass, fn, clip) {
    const all = canvas.getObjects();
    const keep = new Set(all.filter((o) => glossCounts(o) && (!pass || o.finish === pass)));
    const vis = all.map((o) => o.visible);
    const opa = all.map((o) => o.opacity);
    return withArtworkOnly(() => {
      all.forEach((o) => { if (keep.has(o)) { o.visible = true; o.opacity = 1; } else o.visible = false; });
      // (#340 part 7: a foil text is its plain letters in the mask too, so a shadow or a glow can never widen the printer's mask:
      // withArtworkOnly has already switched its style off, finPlainAll)
      try { return fn(); } finally { all.forEach((o, i) => { o.visible = vis[i]; o.opacity = opa[i]; }); }
    }, clip);
  }
  /**
   * The printer's mask of ONE finish on a side (#340; #306's mask files): a PNG at 600 ppi (POD_GLOSS.SETTINGS.maskPpi) of the print page's
   * bleed box (trim + 2 x bleed, the very box exportPrint() uses, so the server finds the same shape), solid black (0,0,0,255)
   * where that finish goes and fully transparent elsewhere: every pixel at least 50% covered becomes black, the rest transparent
   * (no antialiasing grey is kept), clipped to the trim (nothing in the bleed). Only the parts with that pass give their real
   * shape; photos never; finish-only shapes their fill and line. It is drawn in horizontal strips of at most 8 million pixels (a folded A6 cover is about
   * 2,600 x 3,600 = 9.5 million, over what some phones allow for one draw), each thresholded as it is drawn, so no strip's
   * pixels are ever held twice. If the whole picture would pass 16 million pixels (iPhone Safari's canvas limit, MAX_PRINT_PIXELS)
   * the resolution is lowered to fit: the server only needs the page's shape. Takes the side definition and the pass id; returns a Promise of a PNG Blob.
   */
  async function exportFinishMask(side, pass) {
    const R = rects(side.id);
    const inW = R.bleed.w / R.u;
    const inH = R.bleed.h / R.u;
    const ppi = Math.min(POD_GLOSS.SETTINGS.maskPpi, Math.sqrt(MAX_PRINT_PIXELS / (inW * inH)));
    const mult = ppi / R.u;
    let W = Math.round(R.bleed.w * mult);
    let H = Math.round(R.bleed.h * mult);
    // (#340: an A4 letterhead or a folder is over the cap at 600 ppi, so its mask is lowered to it; rounding both sides up could then pass
    // the cap by a few thousand pixels, so a capped mask is rounded down instead: never over MAX_PRINT_PIXELS.)
    if (W * H > MAX_PRINT_PIXELS) { W = Math.floor(R.bleed.w * mult); H = Math.floor(R.bleed.h * mult); }
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const octx = out.getContext('2d', { willReadFrequently: true });
    const rows = Math.max(64, Math.floor(8e6 / W)); // strip height in pixels
    withPassOnly(pass, () => {
      for (let y = 0; y < H; y += rows) {
        const h = Math.min(rows, H - y);
        const tile = canvas.toCanvasElement(mult, { left: R.bleed.x, top: R.bleed.y + y / mult, width: R.bleed.w, height: (h + 0.001) / mult });
        octx.clearRect(0, y, W, h);
        octx.drawImage(tile, 0, y, W, h); // (the strip may be a hair off in size: the next lines make it all-or-nothing again)
        const img = octx.getImageData(0, y, W, h);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = d[i + 3] >= 128 ? 255 : 0; }
        octx.putImageData(img, 0, y);
      }
    }, R.trim);
    return canvasBlob(out);
  }
  /**
   * The finish data the preview needs for one side (#306 stage D2, build file point 11): `{ mask }`, a canvas in the SAME box and
   * scale as the preview's design layer (the whole mockup box at 3x, from exportDesignLayer), whose alpha is where ANY finish goes
   * (the UNION of all passes for now, #340: no visual change yet; finished text, shapes and logos, and finish-only shapes; never a
   * photo: the one rule glossCounts), clipped to the trim. It is built through withPassOnly (the print export gate: no guides, no
   * tint), so it is exactly what the printer's masks are made of. The side must be the one shown (the preview loop shows each side
   * before it calls this). Takes the side definition. Returns null for a side where finishes are not on (the caller then adds no
   * `gloss` key: a side without a finish, or a product without finishes, reaches the preview exactly as before). preview.js draws the «اللمعة» tab and the shine from it; preview3d.js the band.
   */
  function glossPreviewData(sd) {
    if (!glossCfg() || !glossHere(sd.id)) return null;
    const clip = rects(sd.id).trim;
    const mask = withPassOnly(null, () => canvas.toCanvasElement(3, { left: 0, top: 0, width: W, height: H }), clip);
    // #340 F8a (Management, 6 Dec 2026, "Yes and do recommended for all"): each finish its own look in the preview, so one mask per pass used on
    // this side, in the product's passes order, in the very box and scale of the union (what the printer's masks are made of); the paper's name
    // as the looks know it; whether it is the black card; and `closeUp(box, scale)` for a chip's close-up. A side with nothing finished keeps
    // `{ mask }` alone, as before.
    const used = finPassesOn(sd.id);
    // (Memory: a pass mask is only the trim box of the mockup at 3x, `x`, `y` its offset in the union's pixels, not another whole-mockup canvas: five
    // passes of the whole box were 54 MB on a letterhead. The box is the one preview.js glossBox() reads from the union: floor / ceil to whole pixels.)
    const bx = Math.max(0, Math.floor(clip.x * 3));
    const by = Math.max(0, Math.floor(clip.y * 3));
    const bw = Math.max(1, Math.min(W * 3 - bx, Math.ceil((clip.x + clip.w) * 3) - bx));
    const bh = Math.max(1, Math.min(H * 3 - by, Math.ceil((clip.y + clip.h) * 3) - by));
    const passes = glossCfg().fin.passes.filter((pass) => used.has(pass)).map((pass) => ({ pass, x: bx, y: by, mask: withPassOnly(pass, () => canvas.toCanvasElement(3, { left: bx / 3, top: by / 3, width: bw / 3, height: bh / 3 }), clip) }));
    if (!passes.length) return { mask };
    return { mask, passes, paper: finPaper(), black: finBlackCard(), closeUp: (box, scale) => finCloseUp(sd, box, scale) };
  }
  /**
   * The close-up's pictures for the preview's chips (#340 F8a, build file part 9: a chip comes close, drawn at its own size, not the 1,000 px
   * picture scaled): for ONE side and a box in that side's mockup units, `{ design, passes, scale }`: the design layer of that box alone and one mask
   * per pass, all drawn at `scale` pixels per unit (lowered when the picture would pass MAX_PRINT_PIXELS), through the same export gates as the
   * preview's own layers (withArtworkOnly / withPassOnly, clipped to the trim). The side is shown first and the one that was shown comes back,
   * as the preview loop does (async; the preview window is modal, so nothing else touches the editor meanwhile). Takes the side definition, the
   * box { x, y, w, h } and the scale; returns a Promise.
   */
  async function finCloseUp(sd, box, scale) {
    const original = st.side;
    if (sd.id !== original) await showSide(sd.id);
    try {
      const clip = rects(sd.id).trim;
      const sc = Math.min(scale, Math.sqrt(MAX_PRINT_PIXELS / (box.w * box.h)));
      const crop = { left: box.x, top: box.y, width: box.w, height: box.h };
      const design = withArtworkOnly(() => canvas.toCanvasElement(sc, crop), clip);
      const used = finPassesOn(sd.id);
      const passes = glossCfg().fin.passes.filter((pass) => used.has(pass)).map((pass) => ({ pass, mask: withPassOnly(pass, () => canvas.toCanvasElement(sc, crop), clip) }));
      return { design, passes, scale: sc };
    } finally {
      if (st.side !== original) await showSide(original);
      canvas.requestRenderAll();
    }
  }
  /**
   * Adds a side's finish layers to what "Add to cart" sends (#340): for each pass used on the side, in the product's passes order,
   * `sides['fin-<pass>-<side>'] = { parts }` (the number of top-level parts with that pass; a group counts once; no `editor` key: the
   * layers are rebuilt from the printed side's own objects) and its mask file `files['fin-<pass>-<side>-print.png']` (the K100 mask
   * of ONLY that pass's parts). Nothing for a side where finishes are off or where nothing is finished (the server accepts that;
   * the check list already shows the empty layer). The side must be the one shown. Takes the side definition and the two
   * collectors; returns nothing.
   */
  async function glossAddSide(s, sidesPayload, files) {
    const G = glossCfg();
    if (!G || !glossHere(s.id)) return;
    const used = finPassesOn(s.id);
    for (const pass of G.fin.passes) {
      if (!used.has(pass)) continue;
      sidesPayload[`fin-${pass}-${s.id}`] = { parts: used.get(pass) };
      files[`fin-${pass}-${s.id}-print.png`] = await exportFinishMask(s, pass);
    }
  }

  // ---------- Add to cart: the stops and the warnings of the gloss ----------
  /** The cart entry's finishes: [{ pass, name: { en, ar }, price }] in the fixed order of the passes, from finishTotal(); [] without finishes or a price. */
  function cartFinishes() {
    const f = finishTotal();
    if (!f.lines.length || f.total == null || !window.POD_FINISH_MARK) return [];
    return f.lines.map((l) => ({ pass: l.pass, name: { en: POD_FINISH_MARK.name(l.pass, 'en'), ar: POD_FINISH_MARK.name(l.pass, 'ar') }, price: l.price }));
  }
  /**
   * Collects what one side's finish checks mean for "Add to cart" (#340 F6b, Part 6; before: glossCollect, #306 point 10), after the print
   * checks of that side:
   *  - a STOP adds its red toast line (`finish.stop.*`, «في ٣ حاجات في تشطيبات الورقة…», counting the stops only) to acc.stops, which the caller
   *    puts into `stops`, so it blocks like every other stop, with no dialog; acc.first remembers the first side with a stop;
   *  - each WARNING (ungrouped, issues.glossWarns) goes to acc.checks, which ends up in `clientChecks` with the design, so the proof and the
   *    dashboard show what the customer was warned about. One id per kind of warning, the finish named, numbers as numbers (src/preflight.js
   *    CLIENT_IDS; words `pf.finish*` and `pf.blackPhotos` in i18n-gloss.js): finishText { finish, name, pt, min }, finishGap { finish, a, b, mm, min },
   *    finishMix { a, b, mm, min }, finishBig { finish, w, h } (mm), finishCover { finish, percent, panel } (the kind's share, and the sheet or panel
   *    named), finishWhite { name }, blackPhotos { n }; `finish` and `panel` are the words of the page's language, as `name` is. Names without
   *    their quotes (the sentence adds them), as reportChecks() sends them. A thin line (a warning in the list and the dialog) has no id of its
   *    own among the seven, so it is not sent. The caller keeps the cap of 50.
   * Takes the side definition, that side's issues (checkIssues() result) and the collector { stops, checks, first }; returns nothing.
   */
  function finishCollect(s, issues, acc) {
    if (!issues.some((i) => i.fin)) return;
    if (issues.glossStops) {
      acc.stops.push(plural('finish.stop', issues.glossStops, { side: finSideWord() }));
      if (!acc.first) acc.first = { side: s.id };
    }
    const name = (v) => String(v || '').replace(/[\u2066-\u2069]/g, '').replace(/^[“«]([\s\S]*)[”»]$/, '$1').slice(0, 60);
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
    const fin = (pass) => finName(pass).slice(0, 60);
    const push = (id, params) => acc.checks.push({ id, level: 'warn', side: s.id, params });
    for (const w of issues.glossWarns || []) {
      const v = w.vars || {};
      if (w.key === 'finish.check.textWarn') push('finishText', { finish: fin(w.pass), name: name(v.name), pt: num(v.pt), min: num(v.min) });
      else if (w.key === 'finish.check.gap') push('finishGap', { finish: fin(w.pass), a: name(v.a), b: name(v.b), mm: num(v.mm), min: num(v.min) });
      else if (w.key === 'finish.check.mixGap') push('finishMix', { a: name(v.a), b: name(v.b), mm: num(v.mm), min: num(v.min) });
      else if (w.key === 'finish.check.big') push('finishBig', { finish: fin(w.pass), w: num(v.w), h: num(v.h) });
      else if (w.key === 'finish.meter.warn') {
        const c = (st.finCov || {})[w.kind] || {};
        push('finishCover', { finish: t('finish.' + w.kind), percent: Math.round(num(c.raw)), panel: t('finish.side.' + (st.product.id === 'letterhead' ? 'sheet' : w.panel || 'front')) });
      } else if (w.key === 'finish.check.white') push('finishWhite', { name: name(v.name) });
      else if (w.key === 'black.check.photos') push('blackPhotos', { n: num(v.n) });
    }
  }
  /**
   * After a finish stop blocked "Add to cart" (#340 F6b, Part 6; before: glossJump): shows the first side with a stop, opens the Finishes layer
   * and selects its first red part (the list's first red line names the same one: both go by the issues' order), so she lands on the thing to
   * fix; its stop outline is drawn by the check. A stop with no part of its own (too much of a finish) selects nothing; the meter and the list say
   * it. Takes a side id; returns a Promise.
   */
  async function finishJump(sideId) {
    if (sideId !== st.side) {
      await showSide(sideId);
      renderOptions();
      refreshChrome();
      renderProps();
    }
    setFinishLayer(true);
    renderCheck();
    const hit = (st.issues || []).find((i) => i.fin && i.stop && i.obj && canvas.contains(i.obj));
    if (hit) {
      // (#340 F6b review, picture f29: the jump shows the WHOLE page with the red part chosen, so she sees where it is. F5's close-up
      // (finishCloseUp) came close onto a small part, and one in the edge band landed under the pill row, out of sight: the page looked
      // empty. st.closeDone marks the rule as worked out for this part, so the close-up leaves it; a zoom from before goes back to the page.)
      if (st.zoom > 1.01) { st.closeUp = null; setZoom(1); }
      st.closeDone = hit.obj;
      canvas.setActiveObject(hit.obj);
      canvas.requestRenderAll();
      renderProps();
      renderLayers();
    }
  }

  // ---------- Product options ----------
  function renderOptions() {
    const p = st.product;
    glossDropIfNeeded(); // (#306: the Finishes layer ends with the finish on this side, before anything below reads it)
    blackLayerSync(); // (#340 F7a: the black card keeps it open)
    const G = glossCfg(); // (null when the product, as served, has no finishes: then nothing below changes)
    document.body.classList.toggle('gloss-page', Boolean(G)); // (#306: the phone toast rules in the css block are only for a product with finishes)
    // (#306, build file point 3: the Print | Finishes chips sit before the quantity box on a product with finishes; every other product
    // keeps the field where it always was, after the quantity box. #340: no gloss option row to put them under any more.)
    glossParkChips();
    requestAnimationFrame(() => { if (typeof renderTopBar === 'function') renderTopBar(); }); // (the new colour at once, QA 26 Nov)
    $('product-select').innerHTML = products.map((x) => `<option value="${x.id}" ${x === p ? 'selected' : ''}>${esc(tr(x.name))}</option>`).join('');
    // (An order's item, changed by the shop or by the customer, stays the product ordered: the server refuses another
    // one, but only after the note was typed and the files uploaded. QA 25 Nov.)
    $('product-select').disabled = Boolean(st.shopEdit || st.revise);
    // (#340 F7a, Part 11: «كارت أسود» after kraft, only while the data offers it (the switch is on and the product is folders). Under the minimum it is greyed:
    // a dashed ring, aria-disabled, «من ١٬٠٠٠» in its name; a tap asks (pickColour). Sold out as any paper.)
    const blackId = G && G.fin.blackCard;
    const blackLocked = (c) => Boolean(blackId && c.id === blackId && !G.on);
    $('swatches').innerHTML = p.colors.map((c) => {
      const lock = blackLocked(c);
      const label = `${tr(c.name)}${c.soldOut ? ` · ${tEd('ed.soldOut')}` : lock ? ` · ${finFromText()}` : ''}`;
      return `<button class="swatch ${c.id === st.colorId ? 'active' : ''}${c.soldOut ? ' sold-out' : ''}${lock ? ' gloss-off finish-grey' : ''}" data-color="${c.id}"${c.soldOut || lock ? ' aria-disabled="true"' : ''} title="${esc(label)}" aria-label="${esc(label)}" style="background:${c.hex}"></button>`;
    }).join('');
    if ($('gloss-paper-why')) $('gloss-paper-why').hidden = true; // (#340: no paper is greyed by a gloss option any more; the papers a finish does not go on come in a later stage)
    // (#340 F7a: a paper that costs something shows it in the name line once chosen, «كارت أسود +٢٬٠٠٠ ج.م.»; while the black card is greyed its reason is here too, «من ١٬٠٠٠»)
    const paperAdd = paperPriceOf(st.sizeId);
    const lockedBlack = p.colors.find(blackLocked);
    $('color-name').textContent = tr(color().name) + (paperAdd ? ` +${money(paperAdd)}` : '') + (lockedBlack ? ` · ${tr(lockedBlack.name)} ${finFromText()}` : '');
    $('color-label').textContent = p.colorLabel ? `${tr(p.colorLabel)}:` : t('panel.colour');
    // Options such as lamination (business cards), with what each adds to the chosen size.
    const lamLock = finLamLock();
    $('prod-options').innerHTML = (p.options || []).map((opt) => {
      const cur = chosenOption(opt);
      return `<div class="field"><label>${esc(tr(opt.name))}</label>
        <div class="chips">${opt.choices.map((c) => {
          const pr = choicePrice(c, st.sizeId);
          // (#340 F5, D: while a part uses a kind that needs matte lamination, the other laminations are greyed with the tag finish.tag.not; a tap does nothing)
          const lock = G && lamLock && G.fin.lamination.option === opt.id && c.id !== G.fin.lamination.value;
          return `<button class="chip ${c === cur ? 'active' : ''}${lock ? ' finish-grey' : ''}" data-opt="${esc(opt.id)}" data-choice="${esc(c.id)}"${lock ? ' aria-disabled="true"' : ''}>${esc(tr(c.name))}${pr ? ` <span style="opacity:.7">+${esc(money(pr))}</span>` : ''}${lock ? ` <span class="finish-from">${esc(t('finish.tag.not', { finish: t('finish.' + lamLock) }))}</span>` : ''}</button>`;
        }).join('')}</div>
        ${opt.help ? `<p class="muted small" style="margin:6px 0 0;line-height:1.5">${esc(tr(opt.help))}</p>` : ''}</div>`;
    }).join('');
    // Clothes sizes that only cost more (2XL +50…): the extra on the label line, so the chips fit one row (they wrapped
    // onto two: editor redesign stage 1). Packs, mugs and the rest keep the price on each chip.
    const extras = p.category === 'apparel' && !p.sizes.some((x) => (x.surcharge || 0) < 0) ? p.sizes.filter((x) => x.surcharge > 0 && sizeOk(p, st.colorId, x)) : [];
    const sizeNoteBox = $('size-note');
    if (sizeNoteBox) sizeNoteBox.textContent = extras.map((x) => t('size.extra', { size: tr(x.label), price: money(x.surcharge) })).join(POD.lang === 'ar' ? '، ' : ', ');
    $('sizes').innerHTML = p.sizes.map((s) => {
      const out = !sizeOk(p, st.colorId, s);
      // (A garment whose size isn't chosen yet shows none as chosen: Add to cart asks for it, QA 25 Nov.)
      const askSize = p.category === 'apparel' && p.sizes.length > 1 && !st.sizePicked;
      // (#340 F7a: on the black card the packs under the minimum are greyed with «من ١٬٠٠٠», a tap says why (beforeCopiesChange); black.packWhy is the line under them)
      const lessBlack = Boolean(G && finBlackCard() && counted(s) && s.copies < G.fin.min);
      // (Review, as f34's third panel: a greyed pack shows «من ١٬٠٠٠» and no price: it cannot be bought on this paper.)
      return `<button class="chip ${s.id === st.sizeId && !askSize ? 'active' : ''}${out ? ' sold-out' : ''}${lessBlack ? ' finish-grey' : ''}" data-size="${s.id}"${out || lessBlack ? ' aria-disabled="true"' : ''}>${esc(tr(s.label))}${lessBlack ? ` <span class="finish-from">${esc(finFromText())}</span>` : ''}${out ? ` <span class="sold-tag">${esc(tEd('ed.soldOut'))}</span>` : !lessBlack && !extras.includes(s) && POD.sizeNote(st.product, s) ? ` <span style="opacity:.7">${esc(POD.sizeNote(st.product, s))}</span>` : ''}</button>`;
    }).join('');
    // (#340 F7a review, f34's third panel: on the black card one line UNDER the packs says why the smaller ones are greyed, `black.packWhy`;
    // it is made once, after #sizes, and hidden on every other paper.)
    const packWhy = G && finBlackCard() ? t('black.packWhy', { n: POD.num(G.fin.min) }) : '';
    let packWhyEl = $('black-pack-why');
    if (packWhy && !packWhyEl) { packWhyEl = document.createElement('p'); packWhyEl.id = 'black-pack-why'; packWhyEl.className = 'black-packwhy'; $('sizes').after(packWhyEl); }
    if (packWhyEl) { packWhyEl.textContent = packWhy; packWhyEl.hidden = !packWhy; }
    // The clothing's size guide (owner, 28 Nov: prepaid and printed to order, so the size must be right).
    if (window.PODSizeGuide && $('size-guide-link')) $('size-guide-link').innerHTML = PODSizeGuide.link(p);
    // Print or embroidery (garments, caps, totes, aprons).
    // (Raised gloss, #306: the same pill and chips carry Print | Gloss on a side that takes gloss. No product has both embroidery
    // and gloss, so the embroidery branch below is untouched.)
    const glossSwitch = Boolean(G && !p.embroidery && glossPillShown()); // (#340 F4: under the minimum the pill shows too, greyed)
    $('method-field').hidden = !p.embroidery && !glossSwitch;
    $('method-pill').hidden = (!p.embroidery && !glossSwitch) || !MOBILE.matches;
    if (glossSwitch) renderGlossSwitch();
    else if (G) { // not a gloss side: put the embroidery wording and place back (a no-op for every product without gloss)
      $('method-field').querySelector('label').textContent = t('emb.title');
    }
    if (p.embroidery) {
      // Which layer of the front is being edited: its print or its embroidery (both can be used together).
      const now = st.side === EMB ? 'embroidery' : 'print';
      const hostName = tr(baseSide(p.embroidery.side).name);
      $('method-chips').innerHTML = ['print', 'embroidery'].map((m) => `<button class="chip ${m === now ? 'active' : ''}" data-method="${m}" aria-pressed="${m === now}">${esc(t('emb.' + m))}${m === 'embroidery' ? ` <span style="opacity:.7">+${esc(money(p.embroidery.surcharge))}</span>` : ''}</button>`).join('');
      // Phones: the same choice as a pill on the design area (it was only in the product sheet, below colour, size and
      // quantity, so embroidery went unseen: owner's go 26 Nov, UX item 5).
      $('method-pill').innerHTML = ['print', 'embroidery'].map((m) => `<button type="button" class="side-tab ${m === now ? 'active' : ''}" data-method="${m}" aria-pressed="${m === now}">${esc(t('emb.' + m))}${m === 'embroidery' ? ` <span class="mp-price">+${esc(money(p.embroidery.surcharge))}</span>` : ''}</button>`).join('');
      $('method-note').textContent = st.side === EMB
        ? t('emb.noteN', { w: POD.num(Math.round(p.embroidery.widthIn * 25.4) / 10), h: POD.num(Math.round(p.embroidery.heightIn * 25.4) / 10), colours: POD.plural('emb.colours', p.embroidery.maxColors) }) + ' ' + t('emb.bothNote', { side: hostName })
        : t(usesEmb() ? 'emb.printNoteWith' : 'emb.printNote', { side: hostName });
    }
    // Fabric: how the tile repeats and how big it prints.
    $('pattern-field').hidden = !st.pattern;
    if (st.pattern) {
      $('pat-repeats').innerHTML = REPEATS.map((r) => `<button class="chip ${r === st.pattern.repeat ? 'active' : ''}" data-repeat="${r}">${esc(t('pat.' + r))}</button>`).join('');
      $('pat-tiles').innerHTML = p.pattern.tiles.map((cm) => `<button class="chip ${cm === st.pattern.tileCm ? 'active' : ''}" data-tile="${cm}">${esc(POD.num(cm))} ${esc(t('pat.cm'))}</button>`).join('');
    }
    renderGlossNote(); // (#306/#340: the line under the pill; hidden without finishes)
    // (#340 F4, the packs' fault: a product sold in packs has no «المقاس» / "Size" to pick: the label over the packs is the quantity word.)
    const sl = $('sizes-label');
    // («الكمية» / "Quantity", not the quantity box's own «العدد» / "How many?" right under it: two labels in a row read the same. Review of F4.)
    if (sl) { const key = packs() ? 'panel.packs' : 'panel.size'; sl.dataset.i18n = key; sl.textContent = t(key); }
    renderFinishChip();
    renderFinishRow();
  }
  $('prod-options').addEventListener('click', (e) => {
    const b = e.target.closest('[data-opt]');
    if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') { toast(t('finish.tag.not', { finish: t('finish.' + finLamLock()) })); return; } // (#340 F5, D: a lamination a finish in use does not go with)
    st.options = { ...(st.options || {}), [b.dataset.opt]: b.dataset.choice };
    renderOptions();
    refreshChrome();
    // The binding moves the staples on the cover drawing.
    if (b.dataset.opt === 'binding' || b.dataset.opt === 'fold') applyMockup();
  });
  $('method-pill').addEventListener('click', (e) => {
    const b = e.target.closest('[data-method]');
    const same = b && $('method-chips').querySelector(`[data-method="${b.dataset.method}"]`);
    if (same) same.click();
  });
  MOBILE.addEventListener('change', () => { if ($('method-pill')) $('method-pill').hidden = !(st.product.embroidery || glossPillShown()) || !MOBILE.matches; });
  $('method-chips').addEventListener('click', serial(async (e) => {
    const b = e.target.closest('[data-method]');
    // Raised gloss (#306 point 3): Print | Gloss is a view of the same side, nothing moves or is deleted; each half only changes
    // which layer the taps work on.
    if (b && !st.product.embroidery && glossCfg() && (b.dataset.method === 'print' || b.dataset.method === 'gloss')) {
      // (#340 F4, question 23: under the minimum the Finishes half is greyed but still answers: it asks, and changes nothing by itself.)
      if (b.dataset.method === 'gloss' && !glossCfg().on) return askFinishMin();
      return setGlossLayer(b.dataset.method === 'gloss');
    }
    if (!b || !st.product.embroidery) return;
    // Print / Embroidery: edit the front's print or its embroidery. Nothing is moved or deleted:
    // each layer keeps its own design, and the other one stays on the shirt.
    const to = b.dataset.method === 'embroidery' ? EMB : st.side === EMB ? st.product.embroidery.side : null;
    if (!to || to === st.side) return;
    cancelCrop();
    commit();
    canvas.discardActiveObject();
    await showSide(to);
    seedHistory();
    renderOptions();
    refreshChrome();
    renderProps();
    st.zoom = 1;
    fit();
    autoFocusPrint();
    if (st.sheet) st.refocusAfterSheet = true;
  }));
  $('pat-repeats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-repeat]');
    if (!b || !st.pattern || b.dataset.repeat === st.pattern.repeat) return;
    st.pattern.repeat = b.dataset.repeat;
    renderOptions();
    schedulePatternPreview(0);
    scheduleDraft();
  });
  $('pat-tiles').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tile]');
    if (!b || !st.pattern || Number(b.dataset.tile) === st.pattern.tileCm) return;
    st.pattern.tileCm = Number(b.dataset.tile);
    renderOptions();
    renderCheck();
    canvas.requestRenderAll();
    schedulePatternPreview(0);
    scheduleDraft();
  });
  $('swatches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b || b.dataset.color === st.colorId) return;
    if (b.classList.contains('sold-out')) return toast(tEd('ed.soldOutPick'));
    pickColour(b.dataset.color);
  });
  /**
   * Chooses a colour (paper): everything a tap on its swatch does. It is a function of its own (it was the swatch handler's body)
   * so another step can change the paper with exactly the same steps as a tap (#306 did it from the gloss option; #340 has no
   * such option, the function stays as it was). Serialised like every async editor step: never call it from another serial() step.
   */
  const pickColour = serial(async (colorId) => {
    if (!colorId || colorId === st.colorId) return;
    const G = glossCfg();
    const toBlack = Boolean(G && G.fin.blackCard === colorId);
    if (toBlack && !G.on) { await askBlackMin(); return; } // (#340 F7a: the black card is made from 1,000 up: the swatch is greyed, a tap asks)
    // (#340 F7b, part 8: the black card is made in packs of 1,000 and more: the chips under 1,000 are greyed, so a row of small packs (40 packs of 25) is not taken onto it
    // either, but refused with the reason, as a smaller quantity is; the server would cap that at the 1,000 pack's price, the editor keeps to what the chips show.
    // Only the rows that follow are looked at: the black card keeps one row, the paper shown's.)
    // (the rows that follow are the paper shown's: the other papers' rows go with the move, so only these are looked at)
    if (toBlack) {
      const follow = qtyLines().filter((l) => l.color === st.colorId);
      if (follow.some((l) => blackOff(colorId, sizeById(l.size))) || copiesIn(follow) < G.fin.min) { toast(t('black.packWhy', { n: POD.num(G.fin.min) })); return; }
    }
    if (!(await finPaperAsk(colorId))) return; // (#340 F5, C: finishes in use that this paper does not go with: asks first, before anything changes)
    if (toBlack) { await blackGo(colorId); return; }
    if (finBlackCard()) { await blackLeave(colorId); return; }
    await setPaper(colorId);
  });
  /**
   * The change of paper itself, with no question (pickColour asks first): the colour, the sizes sold out in it, the pieces, the options, the
   * product picture and, unless `swap` is false, the default ink swapped for a dark or light paper. `swap: false` is for the black card and back
   * (#340 F7a: nothing is printed on it, so no fill is touched on the way in or out: "no fill was ever changed"). Not serialised itself: callers
   * are (never call pickColour or a serial() step from another serial() step).
   */
  async function setPaper(colorId, { swap = true } = {}) {
    const oldInk = inkFor(surfaceHex());
    const fromColor = st.colorId;
    const fromSize = st.sizeId; // (before a sold-out size is switched below: the pieces follow from here)
    st.colorId = colorId;
    POD.setMade(madeNow()); // (#340 F7a: the black card is made, not printed: its words)
    noteColour();
    // The chosen size sold out in this colour: the first size there is.
    if (!sizeOk(st.product, st.colorId, st.product.sizes.find((z) => z.id === st.sizeId))) {
      const next = st.product.sizes.find((z) => sizeOk(st.product, st.colorId, z));
      if (next) {
        await changeSize(next.id);
        toast(tEd('ed.sizeSwitched'));
      }
    }
    qtyFollow(fromColor, fromSize);
    const newInk = inkFor(surfaceHex());
    renderOptions();
    await applyMockup();
    if (swap) {
      // A ready design's near-black words on a product that became dark (or back): its own rule, as when the design is
      // opened on that colour; a word the customer recoloured stays as they chose (QA 26 Nov). Before the default ink
      // swap, so they go back to their own colour, not the default ink.
      if (oldInk !== newInk && !laser() && D.wordFill) {
        canvas.getObjects().forEach((o) => {
          if (typeof o.wordsFill !== 'string' || !isText(o)) return;
          const was = D.wordFill(o.wordsFill, oldInk);
          const now = D.wordFill(o.wordsFill, newInk);
          if (now !== was && typeof o.fill === 'string' && o.fill.toLowerCase() === String(was).toLowerCase()) {
            o.set({ fill: now });
            o.dirty = true;
          }
        });
        canvas.requestRenderAll();
      }
      if (oldInk !== newInk && !laser()) swapInk(oldInk, newInk);
      if (oldInk !== newInk) await swapArtCopies();
    }
    retoneAll();
    schedulePatternPreview(0);
  }
  // ==========================================================================================================================
  // F7a (#340 part 11): the black folder card. Management's approval (6 Dec 2026, "Yes and do recommended for all"), his rules of 5 Dec
  // (CLAUDE.md): a real black card, folders only, from 1,000 copies, NO INK on it: words and text in hot foil only (the other finishes
  // allowed too). The spec: the build file's Part 11 and 14, the UX spec's 4.6 and 8.7, pictures f33 (the dialog), f34 (after the move, the
  // sheet's paper row, the packs), f35 and f36 (F7b). The server's side is F1's (`blackMin`, `blackInk`, the colour `blackcard`).
  //  - The paper is the switch: `finBlackCard()`. Nothing is saved on the parts for it except what the move does (`finish`, and `blackHidden`
  //    on a photo, which is hidden, not deleted). `finOnly(o)` makes every part finish-only while the paper is black, so a part prints again
  //    on a white paper and no fill, ever, is changed (a part set back to «عادي» prints its old colour).
  //  - The Finishes layer is open all the time (blackLayerSync): there is no pill, `black.layerNote` is said in its place.
  //  - The move onto black is ONE history step: the snapshot holds the paper (`c`), so the toast's «تراجع» and the main Undo both give back the
  //    paper and every part together (snapshot / stepHistory).
  // ==========================================================================================================================
  /** The six hot foil passes the move can start with, in the data's order. */
  const blackStarts = () => { const G = glossCfg(); return G ? G.fin.passes.filter((p) => POD_GLOSS.passKind(p) === 'hotfoil') : []; };
  /**
   * What the parts of the side shown become on the black card: `words` (words, shapes and logos with no finish yet: they get the starting hot foil), `kept`
   * (parts that already have a finish: they keep it), `photos` (visible photos: hidden, not deleted). A part kept aside under 1,000 (`finishKept`)
   * and the crop box are none of them.
   */
  function blackParts() {
    const out = { words: [], kept: [], photos: [] };
    canvas.getObjects().forEach((o) => {
      if (o.name === '__cropper' || o.visible === false || o.finishKept) return;
      if (glossKindOf(o) === 'photo') out.photos.push(o);
      else if (o.finish) out.kept.push(o);
      else out.words.push(o);
    });
    return out;
  }
  /** The hot foil the dialog starts with: gold, or the first hot foil colour the design already uses (it costs nothing more). */
  function blackStartPass() {
    const used = new Set(finPassesRaw().keys());
    return blackStarts().find((p) => used.has(p)) || 'hotfoil-gold';
  }
  /** The paper's id for the black card (the data's). */
  const blackId = () => (glossCfg() ? glossCfg().fin.blackCard : null);
  /**
   * The move dialog (f33; `dialog.move-ask`, not POD.ask: it holds a choice): title, no ink, what becomes of the parts, the starting foil colour
   * (six named radios, `pass` preselected), the two prices, and «انقله على الأسود» / «خلّيه {paper}». Focus goes to the title; Escape, a tap outside
   * and the phone's Back are «خلّيه {paper}» (nothing changes). Resolves the chosen pass or null.
   */
  function askBlackMove(info) {
    const back = document.activeElement;
    const starts = blackStarts();
    let pick = blackStartPass();
    const paperName = tr(color().name);
    const copies = finCopies();
    const used = new Set(finPassesRaw().keys());
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'move-ask';
      d.setAttribute('aria-labelledby', 'ma-t');
      const lines = () => [
        t('black.move.noInk'),
        info.words ? plural('black.move.parts', info.words, { finish: finName(pick) }) : '',
        info.kept ? plural('black.move.kept', info.kept) : '',
        info.photos ? plural('black.move.photos', info.photos) : '',
        t('black.move.fx'),
        t('black.move.change'),
      ].filter(Boolean);
      const price = () => {
        const add = used.has(pick) ? 0 : finPassesPrice([pick], copies);
        return t('black.move.price', { paper: money(paperPriceOf(st.sizeId, blackId())), finish: finName(pick), price: money(add == null ? 0 : add) });
      };
      const cards = () => starts.map((p) => {
        const c = POD_GLOSS.passColour(p);
        const on = p === pick;
        return `<button type="button" class="foil-card foil-${c}${on ? ' on' : ''}" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-bcol="${esc(p)}" aria-label="${esc(t('foil.' + c))}"><span class="foil-disc"></span><span class="foil-name">${esc(t('foil.' + c))}</span></button>`;
      }).join('');
      const draw = () => {
        d.querySelector('.ma-lines').innerHTML = lines().map((l) => `<li>${esc(l)}</li>`).join('');
        d.querySelector('.finish-grid').innerHTML = cards();
        d.querySelector('.ma-price').textContent = price();
      };
      d.innerHTML = `<h2 class="ma-title" id="ma-t" tabindex="-1">${esc(t('black.move.title'))}</h2><ul class="ma-lines"></ul>`
        + `<div class="ma-pick"><p class="gloss-sub" id="ma-start">${esc(t('black.move.start'))}</p><div class="finish-grid finish-grid--colours" role="radiogroup" aria-labelledby="ma-start"></div></div>`
        + `<p class="ma-price"></p>`
        + `<div class="ma-foot"><button type="button" class="btn btn-primary" data-ma-yes>${esc(t('black.move.yes'))}</button><button type="button" class="btn" data-ma-no>${esc(t('black.move.no', { paper: paperName }))}</button></div>`;
      let done = false;
      const end = (answer) => {
        if (done) return;
        done = true;
        try { d.close(); } catch (e) { /* already closed */ }
        d.remove();
        if (back && back.isConnected && typeof back.focus === 'function') back.focus({ preventScroll: true });
        resolve(answer);
      };
      d.addEventListener('click', (e) => {
        const c = e.target.closest('[data-bcol]');
        if (c) { pick = c.dataset.bcol; draw(); const on = d.querySelector('[data-bcol][aria-checked="true"]'); if (on) on.focus(); return; }
        if (e.target.closest('[data-ma-yes]')) { end(pick); return; }
        if (e.target.closest('[data-ma-no]')) { end(null); return; }
        if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(null); }
      });
      d.addEventListener('keydown', (e) => {
        const c = e.target.closest && e.target.closest('[data-bcol]');
        if (!c || !/^Arrow|^Home$|^End$/.test(e.key)) return;
        // (a radio group: arrows move the choice, as the finish cards' colours; Left and Right follow the page's direction, Up and Down go by row of three)
        const i = starts.indexOf(pick);
        const rtl = document.documentElement.dir === 'rtl';
        const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 3, ArrowUp: -3 }[e.key] || 0;
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? starts.length - 1 : Math.max(0, Math.min(starts.length - 1, i + step));
        e.preventDefault();
        pick = starts[next];
        draw();
        d.querySelector('[data-bcol][aria-checked="true"]').focus();
      });
      d.addEventListener('cancel', (e) => { e.preventDefault(); end(null); }); // (Escape)
      d.addEventListener('close', () => end(null)); // (the phone's Back: common.js closes every dialog)
      document.body.appendChild(d);
      draw();
      d.showModal();
      d.querySelector('#ma-t').focus();
    });
  }
  /** The tap on the greyed black swatch under 1,000 (f34's `POD.ask`): the reason and a way to 1,000. Changes the quantity only; the swatch is live after. */
  async function askBlackMin() {
    const G = glossCfg();
    const n = POD.num(finMin());
    if (!G || G.on) return false;
    if (!finMinPack()) { toast(t('black.minWhy', { n })); return false; }
    const unit = finUnitKey();
    const yes = await POD.ask({ title: t('finish.minAsk.title.' + unit, { n }), text: t('black.minWhy', { n }), yes: t('finish.minGo.' + unit, { n, price: money(finMinTotal()) }), no: t('finish.minAsk.no') });
    return yes ? finGoMin() : false;
  }
  /** After a change of paper or parts: everything on screen that reads them. */
  function blackRedraw() {
    renderOptions();
    renderLayers();
    renderProps();
    renderElBar();
    refreshChrome();
    renderQty({ force: true });
    canvas.requestRenderAll();
  }
  /**
   * Gives back a state saved before a move onto black or off it (the snapshot string and the paper): the paper first (no ink swap: nothing was
   * recoloured), then the parts, then one more history step. This is the toast's «تراجع»; the main Undo does the same through stepHistory.
   */
  const blackRestore = (snap, colorId, qtySnap = null) => serial(async () => {
    const was = JSON.parse(snap);
    cancelCrop();
    canvas.discardActiveObject();
    if (colorId !== st.colorId) await setPaper(colorId, { swap: false });
    await loadObjects(was.o);
    st.designs[st.side] = was.o;
    if (was.a) st.offsets[st.side] = was.a; else delete st.offsets[st.side];
    if (qtySnap) await finRestoreQty(qtySnap); // (#340 F7b: the other papers' rows the move took away come back)
    commit();
    blackRedraw();
  });
  /** The paper becomes the black card (the parts dealt with here). One history step; the toast carries the undo. */
  async function blackEnter(colorId, pass) {
    cancelCrop();
    canvas.discardActiveObject();
    commit(); // (what she has now is the step to come back to)
    const before = snapshot();
    const wasColor = st.colorId;
    const qtyBefore = finQtySnap();
    const shownRow = { ...(qtyGrid()[wasColor] || {}) }; // (#340 F7b: the black card keeps ONE row, the paper shown's copies; the other papers' rows go with the move)
    await setPaper(colorId, { swap: false }); // (no ink swap: nothing is recoloured, the fills stay as they are)
    if (Object.keys(shownRow).length && qtyLines().some((l) => l.color !== colorId)) { st.qty = { [colorId]: shownRow }; renderQty({ force: true }); }
    if (pass) {
      st.lastHot = pass;
      canvas.getObjects().forEach((o) => {
        if (o.name === '__cropper' || o.visible === false || o.finishKept) return;
        if (glossKindOf(o) === 'photo') { o.blackHidden = true; o.visible = false; } else if (!o.finish) o.finish = pass;
        o.dirty = true;
      });
    }
    canvas.getObjects().forEach(glossUnlock);
    commit();
    blackRedraw();
    toast(t(pass ? 'black.moved' : 'black.on'), undefined, { label: t('cp.undo'), run: blackRestore(before, wasColor, qtyBefore) });
  }
  /** The paper leaves the black card: no dialog; finishes stay, hidden photos come back, the pill and the ink tools return; no fill was ever changed. */
  async function blackLeave(colorId) {
    cancelCrop();
    canvas.discardActiveObject();
    commit();
    const before = snapshot();
    const wasColor = st.colorId;
    await setPaper(colorId, { swap: false });
    canvas.getObjects().forEach((o) => { if (o.blackHidden) { o.visible = true; delete o.blackHidden; o.dirty = true; } });
    commit();
    blackRedraw();
    toast(t('black.off', { paper: tr(color().name) }), undefined, { label: t('cp.undo'), run: blackRestore(before, wasColor) });
  }
  /** A tap on the black swatch: an empty design turns black at once; a design with parts asks what becomes of them first. */
  async function blackGo(colorId) {
    const info = blackParts();
    if (!info.words.length && !info.kept.length && !info.photos.length) return blackEnter(colorId, null);
    const pass = await askBlackMove({ words: info.words.length, kept: info.kept.length, photos: info.photos.length });
    if (!pass) return false;
    return blackEnter(colorId, pass);
  }
  /** Text and shapes in the default ink colour follow the product: dark on light, white on dark. */
  function swapInk(from, to) {
    const same = (c) => typeof c === 'string' && c.toLowerCase() === from;
    const fix = (o) => {
      const p = {};
      if (same(o.fill)) p.fill = to;
      if (same(o.stroke)) p.stroke = to;
      return p;
    };
    let changed = false;
    canvas.getObjects().forEach((o) => {
      const p = fix(o);
      if (Object.keys(p).length) { o.set(p); o.dirty = true; changed = true; }
    });
    for (const s of allSides()) {
      if (s.id === st.side || !st.designs[s.id]) continue;
      st.designs[s.id] = st.designs[s.id].map((o) => ({ ...o, ...fix(o) }));
    }
    canvas.requestRenderAll();
    if (changed) commit();
  }
  // ---------- A ready design's one-colour drawing: its white copy on dark colours, the normal one on light (QA 26 Nov) ----------
  function leafColours(o) {
    const kids = o && (o._objects || o.objects);
    if (Array.isArray(kids) && kids.length) return kids.flatMap(leafColours);
    return o ? [o.fill, o.strokeWidth ? o.stroke : null].filter((c) => typeof c === 'string' && c && c !== 'none' && c !== 'transparent') : [];
  }
  /** Licensed artwork stays exactly as supplied: never recoloured or changed for other art (CLAUDE.md). */
  const licensedArt = (o) => /licensed/i.test(`${o.artSrc || ''} ${o.artDark || ''} ${o.name || ''}`);
  /** The one colour of a drawing ('' when it has several). */
  function artColourOf(o) {
    const set = new Set(leafColours(o).map((c) => { try { return '#' + new fabric.Color(c).toHex().toLowerCase(); } catch (e) { return String(c); } }));
    return set.size === 1 ? [...set][0] : '';
  }
  /** A drawing (not a sticker, not on a laser product, not licensed) whose pieces share one colour. */
  const canColourArt = (o) => Boolean(o) && o.type === 'group' && !isSticker(o) && !laser() && !licensedArt(o) && Boolean(artColourOf(o));
  /** A ready design's drawing from the shop's own art, with its white copy: it can be changed for another of its pack. */
  const canSwapArt = (o) => Boolean(o) && o.type === 'group' && !isSticker(o) && !laser() && !licensedArt(o) && /^\/img\/art\/[a-z0-9-]{1,40}\/[\w.-]{1,100}\.svg$/.test(String(o.artSrc || '')) && typeof o.artDark === 'string';
  function recolourArt(o, c) {
    const walk = (x) => {
      const kids = x._objects || x.objects;
      if (Array.isArray(kids) && kids.length) { kids.forEach(walk); return; }
      const set = {};
      if (typeof x.fill === 'string' && x.fill && x.fill !== 'none' && x.fill !== 'transparent') set.fill = c;
      if (x.strokeWidth && typeof x.stroke === 'string' && x.stroke && x.stroke !== 'none' && x.stroke !== 'transparent') set.stroke = c;
      x.set(set);
      x.dirty = true;
    };
    walk(o);
    o.set({ artRecoloured: true, artColour: c });
    o.dirty = true;
  }
  const artLists = new Map();
  /** The pack's other drawings as small pictures in each "Change drawing" list inside `root`. */
  function fillSwapLists(root, o) {
    const boxes = root ? root.querySelectorAll('[data-swap-list]') : [];
    if (!boxes.length || !canSwapArt(o)) return;
    const src = o.artSrc;
    if (!artLists.has(src)) artLists.set(src, fetch('/api/art-similar?src=' + encodeURIComponent(src)).then((r) => (r.ok ? r.json() : { items: [] })).then((j) => j.items || []).catch(() => []));
    artLists.get(src).then((items) => {
      if (active() !== o) return;
      const html = items.length
        ? items.map((a) => `<button type="button" class="art-swap-btn" data-swapart="${esc(a.src)}" data-dark="${esc(a.dark)}" aria-label="${esc(t('el.swapArt'))}"><img src="/api/art-thumb?src=${encodeURIComponent(a.src)}" alt="" loading="lazy"></button>`).join('')
        : `<span class="muted small">${esc(t('props.swapArtNone'))}</span>`;
      for (const b of boxes) if (b.isConnected) b.innerHTML = html;
    });
  }
  /** The box round a drawing's visible pieces (canvas units, unturned), not its whole frame: a pack's drawing carries
   *  the quote's full frame, its pieces where that quote's words were (QA 28 Nov). */
  function inkBox(o) {
    const pts = [];
    const walk = (x) => {
      const kids = x._objects || x.objects;
      if (Array.isArray(kids) && kids.length) { kids.forEach(walk); return; }
      // (Only pieces that show: an invisible frame rectangle is not part of the drawing.)
      const paint = (c) => typeof c === 'string' && c && c !== 'none' && c !== 'transparent' && !/^rgba\([^)]*,\s*0(\.0+)?\)$/.test(c);
      if (x.visible === false || x.opacity === 0 || !(paint(x.fill) || (x.strokeWidth && paint(x.stroke)))) return;
      const d = x._getNonTransformedDimensions();
      const m = x.calcTransformMatrix();
      for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) pts.push(fabric.util.transformPoint(new fabric.Point(a * d.x, b * d.y), m));
    };
    walk(o);
    if (!pts.length) return null;
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    const l = Math.min(...xs);
    const t0 = Math.min(...ys);
    return { cx: (l + Math.max(...xs)) / 2, cy: (t0 + Math.max(...ys)) / 2, w: Math.max(...xs) - l, h: Math.max(...ys) - t0 };
  }
  /** Where a changed drawing can go without covering the other things on this side: the old drawing's box if nothing
   *  else is in it, else the clear rectangle of the print area where a drawing of this shape (w/h) shows biggest. */
  function clearSpot(o, box, aspect) {
    const area = rects().safe;
    const others = canvas.getObjects().filter((x) => x !== o && !x.excludeFromExport && x.visible !== false).map((x) => x.getBoundingRect(true, true));
    const hit = (r) => others.some((q) => q.left < r.x + r.w && q.left + q.width > r.x && q.top < r.y + r.h && q.top + q.height > r.y);
    const own = { x: box.cx - box.w / 2, y: box.cy - box.h / 2, w: box.w, h: box.h };
    if (!hit(own)) return { cx: box.cx, cy: box.cy, w: box.w, h: box.h };
    const N = 24;
    const cw = area.w / N;
    const ch = area.h / N;
    const free = [];
    for (let j = 0; j < N; j++) {
      free.push([]);
      for (let i = 0; i < N; i++) free[j].push(!hit({ x: area.x + i * cw - cw * 0.25, y: area.y + j * ch - ch * 0.25, w: cw * 1.5, h: ch * 1.5 }));
    }
    let best = null;
    for (let j0 = 0; j0 < N; j0++) {
      for (let i0 = 0; i0 < N; i0++) {
        if (!free[j0][i0]) continue;
        let maxI = N;
        for (let j1 = j0; j1 < N && free[j1][i0]; j1++) {
          let i1 = i0;
          while (i1 + 1 < maxI && free[j1][i1 + 1]) i1++;
          maxI = i1 + 1;
          const w = (i1 - i0 + 1) * cw;
          const h = (j1 - j0 + 1) * ch;
          const size = Math.min(w, h * aspect); // the drawing's width when fitted
          if (!best || size > best.size) best = { size, cx: area.x + i0 * cw + w / 2, cy: area.y + j0 * ch + h / 2, w, h };
        }
      }
    }
    return best && best.size > Math.min(box.w, box.h * aspect) * 0.2 ? best : null;
  }
  /** A drawing group cut to its visible pieces, in place (marked, so its white/dark copy is cut the same way). */
  function trimArt(g) {
    if (!g || g.type !== 'group' || !g.addWithUpdate || !Array.isArray(g._objects)) return g;
    for (const kid of g._objects.slice()) if (!inkBox(kid)) g.remove(kid);
    if (!g._objects.length) return g;
    g.addWithUpdate();
    g.set({ artTrim: true });
    g.setCoords();
    return g;
  }
  /** The drawing changed for another of its pack: its pieces fitted where the old one's pieces were (not over the
   *  words), at the same turn and colour. */
  async function swapArt(o, src, dark) {
    if (!canSwapArt(o) || !D.artImage) return;
    const n = await D.artImage({ src, dark }, inkFor(surfaceHex()));
    if (!n || !n.width || !n.height || canvas.getObjects().indexOf(o) < 0) return;
    // The old drawing's pieces, measured unturned about its centre.
    const pivot = o.getCenterPoint();
    const angle = o.angle || 0;
    o.set({ angle: 0 });
    o.setPositionByOrigin(pivot, 'center', 'center');
    const a = inkBox(o);
    o.set({ angle });
    o.setPositionByOrigin(pivot, 'center', 'center');
    // Its box cut to its visible pieces (an SVG drawing's group is the size of the whole quote's frame, which would
    // reach outside the print area wherever the pieces are put).
    trimArt(n);
    n.set({ originX: 'center', originY: 'center', left: 0, top: 0, angle: 0, scaleX: 1, scaleY: 1, flipX: Boolean(o.flipX), flipY: Boolean(o.flipY), opacity: o.opacity == null ? 1 : o.opacity });
    const b = inkBox(n);
    if (!a || !b || !(b.w > 0) || !(b.h > 0)) return;
    // Never bigger than the old drawing's pieces; placed in the old pieces' box when that is clear of the words, else in
    // the biggest clear space of the print area (a pack's drawing is spread round its own quote's words, so another
    // one put in the same box sat on the words: QA 28 Nov).
    const kMax = Math.min(a.w / b.w, a.h / b.h);
    const spot = angle ? null : clearSpot(o, a, b.w / b.h);
    const k = spot ? Math.min(kMax, spot.w / b.w, spot.h / b.h) : kMax;
    const target = spot ? { cx: spot.cx, cy: spot.cy } : a;
    // Its pieces' centre on the target's centre, then the whole thing turned round the old drawing's centre.
    const c = new fabric.Point(target.cx - b.cx * k, target.cy - b.cy * k);
    const at = angle ? fabric.util.rotatePoint(c, pivot, fabric.util.degreesToRadians(angle)) : c;
    n.set({ scaleX: k, scaleY: k, left: at.x, top: at.y, angle });
    if (o.artRecoloured && o.artColour) recolourArt(n, o.artColour);
    n.setCoords();
    const idx = canvas.getObjects().indexOf(o);
    // One step to undo (QA 28 Nov: the removal was its own step, so the first Undo showed no drawing at all).
    const was = st.silent;
    st.silent = true;
    try {
      canvas.remove(o);
      canvas.insertAt(n, idx, false);
    } finally {
      st.silent = was;
    }
    canvas.setActiveObject(n);
    canvas.requestRenderAll();
    commit();
    renderLayers();
    renderProps();
  }
  /** Still as made (not recoloured by hand): every colour in it dark (the normal copy) or light (the white copy). */
  function artAsMade(o) {
    if (o.type === 'image') return true;
    if (o.artRecoloured) return false;
    return leafColours(o).every((c) => {
      let l;
      try { l = POD.luminance('#' + new fabric.Color(c).toHex()); } catch (e) { return false; }
      return o.artLight ? l > 0.75 : l < 0.25;
    });
  }
  /** The colours single words or letters were given ("colour one word"): their fill, and their outline where it has one. */
  function styleColours(o) {
    const out = [];
    for (const line of Object.values((o && o.styles) || {})) {
      for (const ch of Object.values(line || {})) {
        if (ch && typeof ch.fill === 'string') out.push(ch.fill);
        if (ch && typeof ch.stroke === 'string' && (ch.strokeWidth || o.strokeWidth)) out.push(ch.stroke);
      }
    }
    return out;
  }
  const artToSwap = (o, light) => o && typeof o.artSrc === 'string' && typeof o.artDark === 'string' && Boolean(o.artLight) !== light && artAsMade(o);
  /** The other copy of a drawing (a fabric object or saved JSON), at the same place, size and turn. */
  async function artCopy(o, ink) {
    const n = D.artImage ? await D.artImage({ src: o.artSrc, dark: o.artDark }, ink) : null;
    if (!n || !n.width || !n.height) return null;
    // (A drawing cut to its pieces: its other copy is cut the same way, so the two have the same box.)
    if (o.artTrim) trimArt(n);
    const keep = {};
    for (const k of ['originX', 'originY', 'left', 'top', 'angle', 'flipX', 'flipY', 'skewX', 'skewY', 'opacity', 'visible', 'selectable', 'evented', 'lockRatio', 'name', 'lockMovementX', 'lockMovementY', 'lockRotation']) if (o[k] !== undefined) keep[k] = o[k];
    n.set({ ...keep, scaleX: ((o.scaleX || 1) * (o.width || n.width)) / n.width, scaleY: ((o.scaleY || 1) * (o.height || n.height)) / n.height });
    n.setCoords();
    return n;
  }
  /** Every such drawing (every side) as the copy for the product's ink now: after a colour change, or an older step back. */
  async function swapArtCopies({ record = true } = {}) {
    if (laser()) return;
    const ink = inkFor(surfaceHex());
    const light = D.lightInk ? D.lightInk(ink) : false;
    let changed = false;
    const was = st.silent;
    st.silent = true;
    try {
      for (const o of canvas.getObjects().slice()) {
        if (!artToSwap(o, light)) continue;
        const n = await artCopy(o, ink);
        const at = canvas.getObjects().indexOf(o);
        if (!n || at < 0) continue;
        const active = canvas.getActiveObject() === o;
        canvas.remove(o);
        canvas.insertAt(n, at, false);
        if (active) canvas.setActiveObject(n);
        changed = true;
      }
      for (const s of allSides()) {
        const list = st.designs[s.id];
        if (s.id === st.side || !Array.isArray(list) || !list.some((o) => artToSwap(o, light))) continue;
        st.designs[s.id] = await Promise.all(list.map(async (o) => {
          if (!artToSwap(o, light)) return o;
          const n = await artCopy(o, ink);
          return n ? n.toObject(EXTRA_PROPS) : o;
        }));
        changed = true;
      }
    } finally {
      st.silent = was;
    }
    if (!changed) return;
    canvas.requestRenderAll();
    if (record) commit();
    else st.designs[st.side] = JSON.parse(snapshot()).o;
  }
  $('sizes').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-size]');
    if (!b) return;
    if (b.classList.contains('sold-out')) return toast(tEd('ed.soldOutPick'));
    // Booklets: fewer pages than are designed: say which won't print (their designs are kept).
    const lost = b.dataset.size !== st.sizeId ? designedBeyond(b.dataset.size) : [];
    if (lost.length && !window.confirm(tPg('ed.pagesHidden', { pages: lost.map((sd) => tr(sd.name)).join(POD.lang === 'ar' ? '، ' : ', ') }))) return;
    // (#340 F4: a pack that lowers the copies under the minimum, with finishes placed, asks first.)
    if (b.dataset.size !== st.sizeId && finNeedsAsk(finCopiesAfterPick(b.dataset.size)) && !(await finGate(finCopiesAfterPick(b.dataset.size)))) return;
    pickSize(b.dataset.size);
  });
  /**
   * A size chosen: everything a tap on its chip does (a function of its own so the live preview window's size chips do exactly
   * the same: #323 E1 point 5). Takes the size id. Returns a promise that settles once the design is redrawn at that size.
   */
  function pickSize(sizeId) {
    st.sizePicked = true;
    let redrawn = Promise.resolve();
    if (sizeId !== st.sizeId) {
      const fromSize = st.sizeId;
      redrawn = changeSize(sizeId);
      qtyFollow(st.colorId, fromSize);
    }
    renderOptions();
    refreshChrome();
    return redrawn;
  }
  /** A different garment size: the print box changes size on the garment, and the design with it. */
  /** Returns a promise that settles once the design on screen has been redrawn for the new size. */
  function changeSize(sizeId) {
    let redrawn = Promise.resolve();
    let remapped = false; // the page on screen is redrawn (and its history seeded) once remapped
    const prev = st.sizeId;
    const before = (sid) => areaFor(st.product, sid, prev, st.offsets[sid]);
    cancelCrop();
    commit();
    canvas.discardActiveObject();
    st.sizeId = sizeId;
    for (const sd of st.product.sides) {
      const from = before(sd.id);
      const o = st.offsets[sd.id];
      if (o) {
        const c = clampOffset(o.dx, o.dy, sd.id);
        if (c.dx || c.dy) st.offsets[sd.id] = c;
        else delete st.offsets[sd.id];
      }
      const to = areaFor(st.product, sd.id, sizeId, st.offsets[sd.id]);
      if (from.w === to.w && from.x === to.x && from.y === to.y) continue;
      if (sd.id === st.side) {
        const objs = remap(serialize(), from, to);
        st.designs[sd.id] = objs;
        remapped = true;
        redrawn = loadObjects(objs).then(() => { applyClips(); seedHistory(); commit(); renderCheck(); });
      } else if ((st.designs[sd.id] || []).length) {
        st.designs[sd.id] = remap(st.designs[sd.id], from, to);
      }
    }
    // Undo works within one size: the history starts again at the new size (from what's on screen now).
    st.history = {};
    if (!remapped) seedHistory();
    applyClips();
    fit(); // the garment is drawn at this size's scale
    schedulePatternPreview(0);
    redrawn.then(() => refreshGhost()); // the print under the embroidery changed size too
    // Booklets: a smaller page count drops the last pages from the strip (their designs are kept).
    if (st.product.paged && !activeSides().some((sd) => sd.id === st.side)) {
      redrawn = redrawn.then(() => showSide(activeSides()[0].id)).then(() => { seedHistory(); renderSideTabs(); refreshChrome(); tabInView(); });
    }
    return redrawn;
  }
  $('product-select').addEventListener('change', serial(async (e) => changeProduct(e.target.value, { ask: true })));

  /**
   * Switch product, carrying the design across by scaling it into the new print areas.
   *
   * Always from the design as it was first placed (`st.origin`), never from the product before: fitting a design from
   * one product to the next shrank it at every switch (a phone case's tall area made it smaller, and it never grew
   * back: after 16 switches it was a dot. Owner, 29 Nov 2026: #73). The origin is the design, its product, size, print
   * areas and ink when the customer last changed something; a switch on its own keeps it.
   */
  async function changeProduct(id, opts = {}) {
    if (st.switching) return 'busy';
    st.switching = true;
    try { return await switchProduct(id, opts); } finally { st.switching = false; }
  }
  /** -> 'switched' | 'stayed' (the customer kept the product, or it is the one shown) | 'unknown' (no such product). */
  async function switchProduct(id, { ask = false } = {}) {
    const next = products.find((p) => p.id === id);
    if (!next) return 'unknown';
    if (next === st.product) return 'stayed';
    cancelCrop();
    commit(); // (what is on the canvas now, before reading it)
    const prev = st.product;
    const src = st.origin || originNow();
    // The design's sides, in order: the ones on the product it was (first) placed on, then any side kept from an earlier
    // switch that had no room for it («محفوظ لو رجعت لمنتج فيه مكان ليه», #97: it was lost at the first edit).
    const parked = st.parked || {};
    const mine = src.product.sides.filter((s) => (src.designs[s.id] || []).length).map((s) => ({ id: s.id, name: s.name, objects: src.designs[s.id], area: src.areas[s.id] }));
    const kept = Object.values(parked.sides || {}).filter((k) => !mine.some((m) => m.id === k.id && src.product.sides.length > 1));
    // Which side goes on which side of the new product, and what has no room there: known (and asked about) before
    // anything changes, so the page stays as it was while the question is open (the price lost its lamination behind it).
    //  - A product with one side takes the front (the first side with a design), whatever its own side is called: the
    //    phone case's only side is "back", and a T-shirt's back went on it, the front left out (#97).
    //  - Two-sided to two-sided: sides of the same name match (a T-shirt's back stays the hoodie's back).
    //  - A kept side goes back to the side of its name when that is free, else to any free side.
    const pairs = new Map(); // new product's side id -> { objects, area, name, id }
    const waiting = mine.slice();
    if (next.sides.length > 1 && src.product.sides.length > 1) {
      for (const s of next.sides) {
        const at = waiting.findIndex((m) => m.id === s.id);
        if (at >= 0) pairs.set(s.id, waiting.splice(at, 1)[0]);
      }
    }
    for (const s of next.sides) if (!pairs.has(s.id) && waiting.length) pairs.set(s.id, waiting.shift());
    const stillKept = [];
    for (const k of kept) {
      const free = next.sides.length > 1 ? (next.sides.find((s) => s.id === k.id && !pairs.has(s.id)) || next.sides.find((s) => !pairs.has(s.id))) : null;
      if (free) pairs.set(free.id, k);
      else stillKept.push(k);
    }
    // The embroidery layer: to the new product's embroidery spot, or (no embroidery there) kept the same way.
    const emb0 = src.product.embroidery && (src.designs[EMB] || []).length ? { objects: src.designs[EMB], area: src.areas[EMB] } : parked.emb || null;
    const embLost = Boolean(emb0) && !next.embroidery;
    // A side's design the new product has no room for: asked first, in the page (QA 26 Nov: dropped with only a message
    // after it). Sides already kept from before are not asked about again.
    const lostNow = waiting;
    const what = [
      ...(lostNow.length ? [t('msg.noRoomSides', { sides: lostNow.map((m) => tr(m.name)).join(' + ') })] : []),
      ...(embLost && !parked.emb ? [t('msg.noRoomEmb')] : []),
    ].join(POD.lang === 'ar' ? ' و' : ' and ');
    if (what && ask && !(await POD.ask({
      title: t('msg.noRoomTitle', { product: tr(next.name) }),
      text: t('msg.noRoomConfirm', { product: tr(next.name), what }),
      yes: t('msg.noRoomYes'),
      no: t('msg.noRoomNo'),
    }))) {
      $('product-select').value = prev.id;
      return 'stayed';
    }
    st.parked = { sides: Object.fromEntries([...stillKept, ...lostNow].map((k, i) => [`${k.id}:${i}`, { id: k.id, name: k.name, objects: k.objects, area: k.area }])), emb: embLost ? emb0 : null };
    st.options = {}; // options belong to a product
    seedBinding(next);
    seedFold(next);
    const oldInk = src.ink; // (the new product may not have this colour: dark text then follows it)
    const nextSize = canPick(next.sizes.find((z) => z.id === st.sizeId)) ? st.sizeId : firstPick(next.sizes).id;
    const to = (s) => areaFor(next, s.id, nextSize, null);
    // Sized by the design's own outline, not by the print area it was started on (js/fit-design.js, #97).
    const mapped = {};
    for (const s of next.sides) if (pairs.has(s.id)) mapped[s.id] = window.POD_FIT.fit(pairs.get(s.id).objects, pairs.get(s.id).area, to(s));
    // Finishes (#306/#340): a product without finishes gets the print only (no finish-only shapes, no finish flags); where the new
    // product has finishes they are kept (hidden while the copies are under the minimum, never deleted).
    if (!next.finishes) for (const k of Object.keys(mapped)) mapped[k] = glossStrip(mapped[k]);
    if (emb0 && next.embroidery) mapped[EMB] = window.POD_FIT.fit(emb0.objects, emb0.area, next.embroidery.area);
    if (what) toast(t('msg.noRoom', { product: tr(next.name), what }));
    const wasEmb = st.side === EMB;
    st.product = next;
    POD.setMade(madeNow()); // (#340 F7a: a folder on the black card is made, not printed)
    st.designs = mapped;
    st.offsets = {}; // the new product starts at its standard print position
    st.history = {};
    const wantedColour = colourOn(next, prev);
    if (wantedColour !== st.colorId) {
      // The quantities typed for the colour shown follow to the colour the new product starts on (they were dropped
      // to one piece without a word: QA 26 Nov). Other colours the new product doesn't have go, and that is said.
      const was = st.colorId;
      st.colorId = wantedColour;
      if (st.qty && st.qty[was] && !st.qty[st.colorId]) {
        st.qty = { ...st.qty, [st.colorId]: st.qty[was] };
        delete st.qty[was];
      }
      const gone = Object.entries(st.qty || {}).filter(([c, row]) => !next.colors.some((x) => x.id === c) && Object.values(row || {}).some((n) => n > 0));
      if (gone.length) toast(tEd('ed.qtyColoursGone'));
    }
    st.sizeId = nextSize;
    st.pattern = normPattern(next, st.pattern);
    // The side shown: the same one when the product before had sides of that name (not the phone case's only side,
    // called "back"), else the first with the design on it.
    const keepSide = prev.sides.length > 1;
    st.side = wasEmb && next.embroidery ? EMB : (keepSide && next.sides.find((s) => s.id === hostOf(st.side))?.id) || next.sides.find((s) => (mapped[s.id] || []).length)?.id || next.sides[0].id;
    // The design now saves as the new product's (#109): in its own slot when that product already has a saved design,
    // so switching never writes over it.
    draftKey = next.id;
    if (draftMode) {
      const there = await Promise.race([POD.drafts.get(next.id).catch(() => null), new Promise((r) => setTimeout(() => r(null), 3000))]);
      if (there && there.designs && Object.values(there.designs).some((o) => o && o.length)) newDraftSlot();
    }
    const url = new URL(location.href);
    url.searchParams.set('product', next.id);
    if (draftKey === next.id) url.searchParams.delete('draft');
    history.replaceState(null, '', url);
    renderOptions();
    await Promise.all([applyMockup(), loadObjects(st.designs[st.side])]);
    placeDesk(); // (a booklet keeps the earlier layout on the computer)
    st.zoom = 1;
    fit();
    autoFocusPrint();
    schedulePatternPreview();
    seedHistory();
    // Another colour (white → a black hoodie): text and shapes in the default ink follow it, as when the colour is picked.
    const newInk = inkFor(surfaceHex());
    if (oldInk !== newInk && !laser()) swapInk(oldInk, newInk);
    if (oldInk !== newInk) await swapArtCopies();
    st.origin = src; // the next switch starts from the same design
    refreshChrome();
    renderProps();
    return 'switched';
  }
  /**
   * The colour a product starts on after a switch (owner, 30 Nov 2026: #90 point 4, #97): the colour the customer chose
   * (`st.wantColour`: the one the design opened on or the last one picked, not one a switch fell back to) by its id;
   * failing that the same name or the same colour; failing that the lightest the product has. Never a dark colour
   * the customer didn't choose when a light one is there (white → the clear phone case → the poster came out black,
   * and black stayed). A laser product's "colours" are its materials: its own first one, unless it has that very one.
   */
  function colourOn(next, prev) {
    const list = next.colors.filter(canPick);
    if (!list.length) return firstPick(next.colors).id;
    const want = st.wantColour || prev.colors.find((c) => c.id === st.colorId) || null;
    if (next.laser) return ((prev.laser && list.find((c) => c.id === st.colorId)) || list[0]).id;
    if (!want) return list[0].id;
    const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
    const byId = list.find((c) => c.id === want.id);
    const byName = list.find((c) => (want.name && c.name && (same(c.name.en, want.name.en) || same(c.name.ar, want.name.ar))) || same(c.hex, want.hex));
    const lightest = list.slice().sort((a, b) => POD.luminance(b.hex) - POD.luminance(a.hex))[0];
    return (byId || byName || lightest).id;
  }

  /** The design as it is now, as a switch's starting point: its product, sides, print areas (where moved) and ink. */
  function originNow() {
    const p = st.product;
    return {
      product: p,
      designs: { ...st.designs },
      areas: Object.fromEntries([...p.sides.map((s) => [s.id, sideDef(s.id).printArea]), ...(p.embroidery ? [[EMB, sideDef(EMB).printArea]] : [])]),
      ink: inkFor(surfaceHex()),
      colorId: st.colorId, // the colour it was made on (the sheet starts each product on one the design shows on)
      colorHex: surfaceHex(),
    };
  }
  /**
   * For «نفس التصميم على منتجات تانية» (#73 stage B, js/more-products.js): the design as first placed, which the sheet
   * fits on each product the way a switch here does (from `sides[id].area` into the product's print area), and what
   * the editor shows now. `mode`: 'new' (a new design), 'cartEdit' (changing a cart item), 'revise' (a new version for
   * an order) or 'shopEdit' (the team's edit): the sheet is for the first two only.
   */
  function designForMore() {
    cancelCrop();
    commit();
    const o = st.origin || originNow();
    const copy = (x) => JSON.parse(JSON.stringify(x));
    const sides = {};
    for (const sd of o.product.sides) if ((o.designs[sd.id] || []).length) sides[sd.id] = { objects: copy(o.designs[sd.id]), area: { ...o.areas[sd.id] } };
    const embroidery = o.product.embroidery && (o.designs[EMB] || []).length ? { objects: copy(o.designs[EMB]), area: { ...o.areas[EMB] } } : null;
    return {
      productId: o.product.id,
      ink: o.ink,
      colorId: o.colorId || null,
      colorHex: o.colorHex || null,
      sides,
      embroidery,
      now: { productId: st.product.id, colorId: st.colorId, sizeId: st.sizeId },
      sizePicked: Boolean(st.sizePicked), // (the size shown was chosen by the customer, not just the first one)
      nameList: Boolean(st.mergeList), // (one design, many names: not for the sheet)
      mode: modeForMore(),
    };
  }
  const modeForMore = () => (st.shopEdit ? 'shopEdit' : st.revise ? 'revise' : st.editingCartIndex !== null ? 'cartEdit' : 'new');
  window.POD_EDITOR_MORE = {
    design: designForMore,
    /** The mode alone, for showing the button: reads nothing from the canvas (design() saves what is on it first). */
    mode: modeForMore,
    /** «ظبّطه في المحرر»: the editor switches to that product (from the design as first placed). */
    /** -> 'switched' | 'stayed' | 'unknown' | 'busy' (a switch is already running). */
    openOn: async (productId) => {
      const result = await changeProduct(productId, { ask: true });
      $('product-select').value = st.product.id;
      return result;
    },
  };

  function remap(objects, from, to) {
    const s = Math.min(to.w / from.w, to.h / from.h);
    const fcx = from.x + from.w / 2;
    const fcy = from.y + from.h / 2;
    const tcx = to.x + to.w / 2;
    const tcy = to.y + to.h / 2;
    return objects.map((o) => (o.name === 'Background' && o.type === 'rect'
      // A full-area background fill should keep filling the new print area.
      ? { ...o, left: tcx, top: tcy, width: to.w, height: to.h, scaleX: 1, scaleY: 1, angle: 0, rx: to.rx || 0, ry: to.rx || 0 }
      : { ...o, left: tcx + (o.left - fcx) * s, top: tcy + (o.top - fcy) * s, scaleX: (o.scaleX || 1) * s, scaleY: (o.scaleY || 1) * s }));
  }

  // ---------- Sides ----------
  function renderSideTabs() {
    if (heldOff('side-tabs', renderSideTabs)) return;
    const n = shownOn;
    // Booklets: a strip of numbered pages (Cover, 2, 3… Back) that scrolls sideways.
    $('side-tabs').classList.toggle('pages', Boolean(st.product.paged));
    // Booklets: previous / next page buttons either side of the strip.
    const list = activeSides();
    const at = list.findIndex((s) => s.id === hostOf());
    $('page-prev').hidden = $('page-next').hidden = !st.product.paged;
    $('page-prev').disabled = at <= 0;
    $('page-next').disabled = at < 0 || at >= list.length - 1;
    $('side-tabs').innerHTML = activeSides().map((s) => {
      const on = hostOf() === s.id;
      if (st.product.paged) {
        return `<button class="side-tab page-tab ${on ? 'active' : ''}" data-side="${s.id}" role="tab" aria-selected="${on}" title="${esc(tr(s.name))}" aria-label="${esc(tr(s.name))}">${esc(tr(s.short || s.name))}${n(s.id) ? '<span class="has"></span>' : ''}</button>`;
      }
      const stitched = emb() && emb().side === s.id && n(EMB) > 0;
      const count = n(s.id) + (stitched ? n(EMB) : 0);
      // The side with embroidery says so ("Front + embroidery").
      const how = stitched ? ` <span class="side-how">+ ${esc(t('emb.embroidery'))}</span>` : '';
      return `<button class="side-tab ${on ? 'active' : ''}" data-side="${s.id}" role="tab" aria-selected="${on}">${esc(tr(s.name))}${how}${count ? '<span class="has"></span>' : ''}</button>`;
    }).join('');
  }
  /** Booklets: go to the page before / after (dir -1 / 1), keeping it in view in the strip. */
  const goPage = serial(async (dir) => {
    if (!st.product.paged) return;
    const list = activeSides();
    const to = list[list.findIndex((s) => s.id === hostOf()) + dir];
    if (!to) return;
    commit();
    canvas.discardActiveObject();
    await showSide(to.id);
    seedHistory(); // as a click on the page's tab does: the first change on it can be undone
    renderSideTabs();
    refreshChrome();
    tabInView();
  });
  /** The page being shown kept in view in the strip of pages (a phone shows only a few). */
  function tabInView() {
    const tab = $('side-tabs').querySelector(`[data-side="${hostOf()}"]`);
    if (tab) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  $('page-prev').addEventListener('click', () => goPage(-1));
  $('page-next').addEventListener('click', () => goPage(1));
  // Page Up / Page Down turn the pages (not while typing).
  document.addEventListener('keydown', (e) => {
    if (!st.product.paged || (e.key !== 'PageUp' && e.key !== 'PageDown')) return;
    if (e.target.closest('input, textarea, select, [contenteditable="true"]') || (canvas.getActiveObject() && canvas.getActiveObject().isEditing)) return;
    if (!$('pv').hidden) return;
    e.preventDefault();
    goPage(e.key === 'PageDown' ? 1 : -1);
  });
  async function showSide(id) {
    if (st.mergePreview) endMergePreview();
    st.side = id;
    await Promise.all([applyMockup(id), loadObjects(st.designs[id])]);
    await refreshGhost(); // the other layer of this side, before anything is drawn from it
    if (MOBILE.matches && st.sheet) fit();
    renderCheck();
  }
  $('side-tabs').addEventListener('click', serial(async (e) => {
    const b = e.target.closest('[data-side]');
    if (!b || b.dataset.side === hostOf()) return;
    cancelCrop();
    commit();
    await showSide(b.dataset.side);
    seedHistory();
    refreshChrome();
    renderProps();
    renderOptions(); // Print / Embroidery follows the side
  }));

  // ---------- Toolbar ----------
  function togglePreview() {
    st.preview = !st.preview;
    $('preview-toggle').classList.toggle('active', st.preview);
    if ($('ed-guides')) {
      $('ed-guides').setAttribute('aria-pressed', String(st.preview));
      const word = $('ed-guides').querySelector('[data-i18n]');
      if (word) { word.dataset.i18n = st.preview ? 'bar.showGuides' : 'bar.preview'; word.textContent = t(word.dataset.i18n); }
    }
    positionStartHere();
    if (st.preview) canvas.discardActiveObject();
    applyClips();
  }
  $('preview-toggle').addEventListener('click', togglePreview);
  $('undo').addEventListener('click', serial(() => stepHistory(-1)));
  $('redo').addEventListener('click', serial(() => stepHistory(1)));
  $('clear-side').addEventListener('click', () => {
    if (!canvas.getObjects().length) return;
    if (!confirm(t('msg.clearConfirm', { side: tr(sideDef().name) }))) return;
    st.silent = true;
    canvas.discardActiveObject();
    canvas.remove(...canvas.getObjects());
    st.silent = false;
    commit();
    renderProps();
  });

  document.addEventListener('keydown', (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (crop) {
      if (e.key === 'Escape') cancelCrop();
      if (e.key === 'Enter') applyCrop();
      return;
    }
    const o = active();
    if (o && o.isEditing) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === 'z') { e.preventDefault(); serial(() => stepHistory(e.shiftKey ? 1 : -1))(); return; }
    if (mod && key === 'y') { e.preventDefault(); serial(() => stepHistory(1))(); return; }
    if (mod && key === 'a') { e.preventDefault(); selectEverything(); return; }
    if (!o) return;
    if (key === 'escape' && $('pv').hidden && $('size-ask').hidden && $('share-dialog').hidden) { e.preventDefault(); deselectAll(); return; }
    if (mod && key === 'd') { e.preventDefault(); duplicateSelected(); return; }
    if (key === 'delete' || key === 'backspace') { e.preventDefault(); removeSelected(); return; }
    const step = e.shiftKey ? 10 : 1;
    const moves = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] };
    if (moves[key]) {
      e.preventDefault();
      if (st.glossLayer && !finOnly(o) && o.type !== 'activeSelection') return; // (printed things stay where they are on the Gloss layer, #306: the arrow keys too)
      o.set({ left: o.left + moves[key][0], top: o.top + moves[key][1] });
      o.setCoords();
      canvas.requestRenderAll();
      scheduleCommit();
    }
  });

  // ---------- Print check ----------
  /** Bounding box on the canvas, also correct for objects inside a multi-selection. */
  function absRect(o) {
    const m = o.calcTransformMatrix();
    const d = o._getNonTransformedDimensions();
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => fabric.util.transformPoint({ x: (sx * d.x) / 2, y: (sy * d.y) / 2 }, m));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }
  /** Problems that would make the print blurry, cut off or hard to read. */
  /**
   * The editor's checks of one side in the server's words (see preflight.js): photos too small
   * for their printed size, tiny text, text close to the cut, and fonts that did not load
   * (the text would print in a fallback font).
   */
  async function reportChecks(sideId, issues) {
    // Text layers are named “like this” in the layers list; the warning texts add their own quotes.
    const short = (v) => String(v || '').replace(/^[“«]([\s\S]*)[”»]$/, '$1').slice(0, 60);
    const out = [];
    for (const i of issues) {
      if (i.key === 'check.lowres') out.push({ id: 'lowResImage', level: 'fail', side: sideId, params: { name: short(i.params.name), dpi: i.params.dpi } });
      else if (i.key === 'check.okres') out.push({ id: 'lowResImage', level: 'warn', side: sideId, params: { name: short(i.params.name), dpi: i.params.dpi } });
      else if (i.key === 'check.tiny') out.push({ id: 'tinyText', level: 'warn', side: sideId, params: { name: short(i.params.name), pt: i.params.pt } });
      else if (i.key === 'check.safe') out.push({ id: 'outsideSafe', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      // What the customer was warned about must show on the proof too (not "ready to print").
      else if (i.key === 'check.hidden') out.push({ id: 'hiddenText', level: 'fail', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.inkOnColour') out.push({ id: 'inkOnColour', level: 'warn', side: sideId, params: { name: short(i.params.name), colour: short(i.params.colour) } });
      else if (i.key === 'check.fieldText') out.push({ id: 'fieldText', level: 'fail', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.sampleText') out.push({ id: 'sampleText', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.cutPieces') out.push({ id: 'cutPieces', level: 'warn', side: sideId, params: { n: Number(st.cutPieces) || 0 } });
      else if (i.key === 'check.cutPhoto' || i.key === 'cnc.cutPhoto') out.push({ id: 'cutPhoto', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      // Past the edge, and the embroidery warnings: on the proof too, never "nothing to fix" (QA 25 Nov).
      else if (i.key === 'check.cut') out.push({ id: 'cutEdge', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.embSmallText') out.push({ id: 'embSmallText', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.embPhoto') out.push({ id: 'embPhoto', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.embGradient') out.push({ id: 'embGradient', level: 'warn', side: sideId, params: { name: short(i.params.name) } });
      else if (i.key === 'check.embColorsN') out.push({ id: 'embColors', level: 'warn', side: sideId, params: { n: Number(i.params.count) || 0, max: Number(i.params.limit) || 0 } });
    }
    const missing = new Set();
    for (const o of canvas.getObjects()) {
      if (!isText(o) || o.visible === false || !o.fontFamily) continue;
      const family = String(o.fontFamily).split(',')[0].replace(/["']/g, '').trim();
      if (!family || !document.fonts) continue;
      // The face this text really uses (a bold line needs the bold font, not the regular one).
      const spec = `${o.fontStyle || 'normal'} ${o.fontWeight || 'normal'} 16px "${family}"`;
      const sample = String(o.text || 'a').slice(0, 50) || 'a';
      try {
        if (!document.fonts.check(spec, sample)) {
          await Promise.race([document.fonts.load(spec, sample), new Promise((res) => setTimeout(res, 3000))]).catch(() => {});
          if (!document.fonts.check(spec, sample)) missing.add(short(family));
        }
      } catch (e) { /* an odd font name: nothing to report */ }
    }
    if (missing.size) out.push({ id: 'fontFallback', level: 'warn', side: sideId, params: { fonts: [...missing].slice(0, 10) } });
    return out;
  }

  /** Is this picture solid (not see-through) at a canvas point? Reads a small alpha map of the picture once. */
  const alphaMaps = new WeakMap();
  function solidAt(img, pt) {
    const el = img.getElement && img.getElement();
    if (!el || !(el.naturalWidth || el.width)) return false;
    let map = alphaMaps.get(el);
    if (!map) {
      const N = 48;
      const c = document.createElement('canvas');
      c.width = N;
      c.height = N;
      const ctx = c.getContext('2d');
      try {
        ctx.drawImage(el, 0, 0, N, N);
        map = { N, data: ctx.getImageData(0, 0, N, N).data };
      } catch (e) {
        map = { N, data: null }; // unreadable: treat as solid
      }
      alphaMaps.set(el, map);
    }
    const local = fabric.util.transformPoint(pt, fabric.util.invertTransform(img.calcTransformMatrix()));
    const w = img.width;
    const h = img.height;
    const cx = img.cropX || 0;
    const cy = img.cropY || 0;
    const px = local.x + w / 2 + cx;
    const py = local.y + h / 2 + cy;
    const ew = el.naturalWidth || el.width;
    const eh = el.naturalHeight || el.height;
    if (local.x < -w / 2 || local.x > w / 2 || local.y < -h / 2 || local.y > h / 2) return false;
    if (!map.data) return true;
    const ix = Math.min(map.N - 1, Math.max(0, Math.floor((px / ew) * map.N)));
    const iy = Math.min(map.N - 1, Math.max(0, Math.floor((py / eh) * map.N)));
    return map.data[(iy * map.N + ix) * 4 + 3] > 200 && (img.opacity == null || img.opacity > 0.6);
  }
  function checkIssues() {
    const R = rects();
    const sd = sideDef();
    const edge = R.b ? R.bleed : R.trim;
    const issues = [];
    for (const o of canvas.getObjects()) {
      if (o.name === '__cropper' || o.visible === false || finOnly(o)) continue; // (a gloss-only shape prints nothing, #306: no print check applies; its own gloss checks come with stage B2)
      const r = absRect(o);
      const name = layerName(o);
      const covers = r.left <= R.trim.x + 1 && r.top <= R.trim.y + 1 && r.left + r.width >= R.trim.x + R.trim.w - 1 && r.top + r.height >= R.trim.y + R.trim.h - 1;
      const outside = r.left > edge.x + edge.w || r.left + r.width < edge.x || r.top > edge.y + edge.h || r.top + r.height < edge.y;
      if (outside) {
        issues.push({ level: 'error', key: 'check.outside', obj: o, params: { name } });
        continue;
      }
      const cut = r.left < edge.x - 0.5 || r.top < edge.y - 0.5 || r.left + r.width > edge.x + edge.w + 0.5 || r.top + r.height > edge.y + edge.h + 0.5;
      // Fabric patterns: crossing the tile edge is how a pattern joins up (it continues on the other side).
      if (cut && !covers && !st.pattern) issues.push({ level: 'warn', key: 'check.cut', obj: o, params: { name } });
      const important = isText(o) || isSticker(o);
      const unsafe = r.left < R.safe.x || r.top < R.safe.y || r.left + r.width > R.safe.x + R.safe.w || r.top + r.height > R.safe.y + R.safe.h;
      if (!cut && important && unsafe) issues.push({ level: 'warn', key: 'check.safe', obj: o, params: { name } });
      // (A page of the customer's own PDF prints from the PDF itself, not from this picture.)
      if (o.type === 'image' && !o.pdfSrc) {
        const dpi = imageDpi(o);
        const lim = dpiLimits();
        if (dpi < lim.fail) issues.push({ level: 'error', key: 'check.lowres', obj: o, params: { name, dpi } });
        else if (dpi < lim.warn) issues.push({ level: 'warn', key: 'check.okres', obj: o, params: { name, dpi } });
      }
      if (isText(o)) {
        const pt = Math.round(((o.fontSize * Math.abs(o.scaleY)) / R.u) * 72 * 0.7); // cap height ≈ 70% of font size
        if (pt < 6) issues.push({ level: 'warn', key: 'check.tiny', obj: o, params: { name, pt } });
        // Arabic letters in an English-only font: the browser draws some other font (QA tester 1, 26 Nov).
        const family = String(o.fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
        if (D.ARABIC_FOR && D.ARABIC_FOR[family] && D.ARABIC_RE.test(o.text || '')) issues.push({ level: 'warn', key: 'check.fontNoArabic', obj: o, params: { name, font: family, suggest: D.ARABIC_FOR[family] } });
      }
    }
    // Text covered by a picture above it (the picture is solid there): it would not show in print.
    const objs = canvas.getObjects().filter((o) => o.name !== '__cropper' && o.visible !== false);
    objs.forEach((o, i) => {
      if (!isText(o)) return;
      // Pictures (solid where their pixels are) and shapes / stickers with a fill (solid inside their outline).
      const above = objs.slice(i + 1).filter((x) => !isText(x));
      if (!above.length) return;
      const r = absRect(o);
      const pts = [];
      for (let gx = 1; gx <= 5; gx++) for (let gy = 1; gy <= 3; gy++) pts.push(new fabric.Point(r.left + (r.width * gx) / 6, r.top + (r.height * gy) / 4));
      const solid = (x, pt) => {
        if (x.type === 'image') return solidAt(x, pt);
        if ((x.opacity != null && x.opacity < 0.6) || !x.containsPoint) return false;
        const fill = x.type === 'group' ? 'group' : x.fill;
        if (!fill || fill === 'transparent' || /^rgba?\([^)]*,\s*0(\.\d+)?\s*\)$/.test(String(fill))) return false;
        return x.containsPoint(pt, null, true);
      };
      const hidden = pts.filter((pt) => above.some((x) => solid(x, pt))).length;
      if (hidden >= pts.length * 0.6) issues.push({ level: 'error', key: 'check.hidden', obj: o, params: { name: layerName(o) } });
    });
    // Two name-list fields on top of each other print as one smudge («{CNapany}», QA #115).
    {
      const flds = objs.filter((o) => isText(o) && /\{[^{}\n]+\}/.test(String(o.text || '')));
      flds.forEach((o, i) => {
        const r = absRect(o);
        const hit = flds.slice(i + 1).find((x) => {
          const q = absRect(x);
          const w = Math.min(r.left + r.width, q.left + q.width) - Math.max(r.left, q.left);
          const h = Math.min(r.top + r.height, q.top + q.height) - Math.max(r.top, q.top);
          return w > Math.min(r.width, q.width) * 0.2 && h > Math.min(r.height, q.height) * 0.3;
        });
        if (hit) issues.push({ level: 'warn', key: 'check.fieldsOverlap', obj: hit, params: { a: layerName(o), b: layerName(hit) } });
      });
    }
    // A name-list field ({Name}) on a product without name lists would print as it is.
    if (!st.product.merge) {
      for (const o of objs) if (isText(o) && hasShopField(o.text)) issues.push({ level: 'error', key: 'check.fieldText', obj: o, params: { name: layerName(o) } });
    }
    // A text preset added and never changed («نصك هنا», "Your Text", "BOLD"…) would print as it is (owner's OK, 26 Nov).
    for (const o of objs) if (isText(o) && isSampleText(o.text)) issues.push({ level: 'warn', key: 'check.sampleText', obj: o, params: { name: layerName(o) } });
    // Several garment colours in one order (name list colours or the quantities): words that disappear on one of them.
    // (#340 F7a review: not on the black card: nothing is printed there, every part is a finish drawn in its own look, so a dark fill under a
    // hot foil is never "lost on Black card"; the probe found two such warnings after the move.)
    if (!st.product.surface && !embHere() && !laser() && !finBlackCard()) {
      const ids = new Set(Object.entries(qtyGrid()).filter(([, row]) => Object.values(row).some((n) => n > 0)).map(([c]) => c));
      if (st.mergeList) {
        const vc = mergeVariantCols();
        if (vc.color >= 0) st.mergeList.rows.forEach((r) => { const c = matchColorId(r[vc.color]); if (c) ids.add(c); });
      }
      const garments = st.product.colors.filter((c) => ids.has(c.id) && c.hex);
      if (garments.length >= 1) {
        // (The contrast of how bright colours look, from linear light: red on a black shirt shows well, navy doesn't. The
        // gamma-encoded brightness flagged red on black. QA 25 Nov.)
        const lin = (hex) => {
          const m = /^#?([0-9a-f]{6})/i.exec(String(hex || ''));
          if (!m) return POD.luminance(hex);
          const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
        };
        const ratio = (a, b) => { const x = lin(a); const y = lin(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const hexOf = (c) => { try { return '#' + new fabric.Color(c).toHex(); } catch (e) { return null; } };
        // What a text or drawing sits on instead of the garment: its own background colour (a pill, ticket or banner), or
        // a filled shape, panel or photo under most of it. Those are not compared with the garment: white words on their
        // own pink pill were "hard to see on White" (24 of the shop's own designs. Tester 2, 26 Nov).
        const solid = (c) => (typeof c === 'string' && c && c !== 'transparent' && c !== 'none' ? hexOf(c) : null);
        const leaves = (x) => { const k = x._objects || x.objects; return Array.isArray(k) && k.length ? k.flatMap(leaves) : [x]; };
        const sitsOnSomething = (o) => {
          if (isText(o) && solid(o.backgroundColor)) return true;
          const r = absRect(o);
          const under = (u) => {
            const q = absRect(u);
            const ix = Math.max(0, Math.min(r.left + r.width, q.left + q.width) - Math.max(r.left, q.left));
            const iy = Math.max(0, Math.min(r.top + r.height, q.top + q.height) - Math.max(r.top, q.top));
            return ix * iy >= 0.8 * r.width * r.height;
          };
          for (let i = objs.indexOf(o) - 1; i >= 0; i--) {
            const u = objs[i];
            if ((u.opacity == null ? 1 : u.opacity) < 0.9 || !under(u)) continue;
            if (u.type === 'image') return true;
            if (isText(u)) { if (solid(u.backgroundColor)) return true; continue; }
            // (A drawing counts where one of its filled parts is under the words, not a wreath drawn round them.)
            if (leaves(u).some((k) => solid(k.fill) && (k === u || under(k)))) return true;
          }
          return false;
        };
        for (const o of objs) {
          if (sitsOnSomething(o)) continue;
          if (isText(o)) {
            const ink = typeof o.fill === 'string' && o.fill !== 'transparent' ? o.fill : typeof o.stroke === 'string' ? o.stroke : null;
            if (!ink) continue;
            const outline = o.stroke && o.strokeWidth > 0 && typeof o.stroke === 'string' && o.fill !== 'transparent' ? hexOf(o.stroke) : null;
            // The text's own colour, and any word coloured on its own (one near-black word on a black shirt. QA 26 Nov).
            const inks = [ink, ...styleColours(o).filter((c) => c !== 'transparent')].map(hexOf).filter(Boolean);
            const lost = garments.find((g) => inks.some((h) => ratio(h, g.hex) < 1.6) && !(outline && ratio(outline, g.hex) >= 1.6));
            if (lost) issues.push({ level: 'warn', key: 'check.inkOnColour', obj: o, params: { name: layerName(o), colour: tr(lost.name) } });
          } else if (o.type === 'group') {
            // A drawing all of one colour (a ready design's): lost on the garment as a whole (QA 26 Nov: black on black).
            const cs = [...new Set(leafColours(o).map(hexOf).filter(Boolean))];
            const lost = cs.length > 0 && garments.find((g) => cs.every((h) => ratio(h, g.hex) < 1.6));
            if (lost) issues.push({ level: 'warn', key: 'check.inkOnColour', obj: o, params: { name: layerName(o), colour: tr(lost.name) } });
          }
        }
      }
    }
    // Print and embroidery on the same side go in different places: never on top of each other.
    if (ghostSideOf() && ghost.el && ghost.boxes && ghost.boxes.length) {
      const own = area();
      for (const o of canvas.getObjects()) {
        if (o.name === '__cropper' || o.visible === false) continue;
        const r = absRect(o);
        const x = Math.max(r.left, own.x);
        const y = Math.max(r.top, own.y);
        const w = Math.min(r.left + r.width, own.x + own.w) - x;
        const h = Math.min(r.top + r.height, own.y + own.h) - y;
        if (w <= 0 || h <= 0) continue;
        const hit = ghost.boxes.some((b) => Math.min(x + w, b.left + b.width) - Math.max(x, b.left) > 0.5 && Math.min(y + h, b.top + b.height) - Math.max(y, b.top) > 0.5);
        if (hit) issues.push({ level: 'error', key: st.side === EMB ? 'check.embOverPrint' : 'check.printOverEmb', obj: o, params: { name: layerName(o) }, overlap: true });
      }
    }
    // Embroidery (the stitched side only): no photos or gradients, at most 6 thread colours, text big enough to stitch.
    if (embHere()) {
      const colours = new Set();
      const ppmm = R.u / 25.4; // mockup units per mm
      for (const o of canvas.getObjects()) {
        if (o.name === '__cropper' || o.visible === false) continue;
        const name = layerName(o);
        if (o.type === 'image') issues.push({ level: 'warn', key: 'check.embPhoto', obj: o, params: { name } });
        const paint = (o.type === 'group' ? o.getObjects() : [o]);
        for (const x of paint) {
          // (Words coloured one by one are threads too. QA 26 Nov.)
          for (const c of [x.fill, x.strokeWidth ? x.stroke : null, ...styleColours(x)]) {
            if (c && typeof c === 'object' && c.colorStops) issues.push({ level: 'warn', key: 'check.embGradient', obj: o, params: { name } });
            else if (typeof c === 'string' && c && c !== 'transparent' && !/^rgba?\([^)]*,\s*0\s*\)$/.test(c)) colours.add(new fabric.Color(c).toHex());
          }
        }
        if (isText(o) && o.fontSize * Math.abs(o.scaleY || 1) * 0.7 < 5 * ppmm) issues.push({ level: 'warn', key: 'check.embSmallText', obj: o, params: { name } });
      }
      if (colours.size > emb().maxColors) issues.push({ level: 'warn', key: 'check.embColorsN', obj: null, params: { n: POD.plural('emb.colours', colours.size), max: POD.plural('emb.threads', emb().maxColors), count: colours.size, limit: emb().maxColors } });
    }
    // Laser: photos can't be cut round, letters too small to engrave or cut cleanly, cut pieces that fall apart.
    if (laser()) {
      const L = laser();
      const ppmm = R.u / 25.4;
      const minMm = L.kind === 'cut' ? 5 : 1.5; // letter height
      for (const o of canvas.getObjects()) {
        if (o.name === '__cropper' || o.visible === false) continue;
        const name = layerName(o);
        if (L.kind === 'cut' && o.type === 'image') issues.push({ level: 'warn', key: st.product.process === 'cnc' ? 'cnc.cutPhoto' : 'check.cutPhoto', obj: o, params: { name } });
        if (isText(o) && o.fontSize * Math.abs(o.scaleY || 1) * 0.7 < minMm * ppmm) issues.push({ level: 'warn', key: L.kind === 'cut' ? 'check.cutSmallText' : 'check.laserSmallText', obj: o, params: { name, mm: POD.num(minMm) } });
      }
      // Sold by the number of letters, at the size's height (Giant Event Letters: up to 3, 60 or 90 cm tall; QA 28 Nov).
      if (L.maxPieces || L.fillHeight) {
        const objs = canvas.getObjects().filter((o) => o.name !== '__cropper' && o.visible !== false && !o.excludeFromExport);
        const pieces = objs.reduce((n, o) => n + (isText(o) ? [...String(o.text || '').replace(/\s+/g, '')].length : 1), 0);
        if (L.maxPieces && pieces > L.maxPieces) issues.push({ level: 'error', key: 'check.tooManyPieces', obj: null, params: { n: POD.num(pieces), max: POD.num(L.maxPieces) } });
        const areaH = rects().trim.h;
        if (L.fillHeight) for (const o of objs) if (isText(o) && (o.height * Math.abs(o.scaleY || 1)) / areaH < 0.75) issues.push({ level: 'error', key: 'check.lettersSmall', obj: o, params: { name: layerName(o) } });
      }
      measureCut();
      if (L.kind === 'cut' && L.pieces === 'one' && st.cutPieces > 1) issues.push({ level: 'warn', key: 'check.cutPieces', obj: null, params: { n: POD.num(st.cutPieces) } });
    }
    // Raised gloss (#306 build file point 9): the gloss checks join the list in today's look (⛔ / ⚠, tap to select). A gloss stop has
    // level 'error' like any ⛔ and ALSO `stop: true`, which is what makes "Add to cart" refuse (point 10: only `stops` blocks).
    const gl = finishIssues();
    issues.push(...gl.issues);
    issues.sort((x, y) => (x.level === y.level ? 0 : x.level === 'error' ? -1 : 1));
    const out = issues.map((i) => ({ ...i, side: sd }));
    out.glossStops = gl.stops; // (the red toast counts the stops only, before grouping; the chip counts every line)
    out.glossWarns = gl.warns || []; // (each gloss warning, ungrouped, for clientChecks: glossCollect)
    out.glossPct = st.glossPct; // (the side's coverage, for the "a lot of gloss" line on the proof and in the dashboard)
    return out;
  }
  /**
   * A booklet's pages with nothing on them (the page on screen as it is now), as the file check counts them: "2–8"
   * with the total, or null when every page has something or none has yet. QA 26 Nov: "Ready to print" with only the
   * cover designed.
   */
  function blankPages() {
    if (!st.product.paged) return null;
    const pages = activeSides();
    const has = (sd) => (sd.id === st.side ? canvas.getObjects().some((o) => o.name !== '__cropper' && o.name !== 'Background') : (st.designs[sd.id] || []).length > 0);
    const empty = pages.map((sd, i) => (has(sd) ? 0 : i + 1)).filter(Boolean);
    if (!empty.length || empty.length === pages.length) return null;
    const runs = [];
    for (const n of empty) {
      const last = runs[runs.length - 1];
      if (last && n === last[1] + 1) last[1] = n;
      else runs.push([n, n]);
    }
    const text = runs.map(([a, b]) => (a === b ? POD.num(a) : `${POD.num(a)}–${POD.num(b)}`)).join(POD.lang === 'ar' ? '، ' : ', ');
    return t(empty.length === 1 ? 'pf.blankPages.one' : 'pf.blankPages', { pages: text, total: POD.num(pages.length) });
  }
  let checkFrame = 0;
  function scheduleCheck() {
    if (checkFrame) return;
    checkFrame = requestAnimationFrame(() => { checkFrame = 0; renderCheck(); });
  }
  /** Is the real black card the paper chosen (folders' finishes.blackCard)? Then nothing is printed: «جاهز للتنفيذ». */
  // (#340 F7a: a function declaration, so the early code (`shows`, the render override, setMade at load) can ask it before this line runs; it reads only
  // the product and the paper, never the copies, so it is safe at any time.)
  function finBlackCard() { const id = st.product && st.product.finishes && st.product.finishes.blackCard; return Boolean(id && window.POD_GLOSS && st.colorId === id); }
  /** Is this piece made rather than printed (laser, CNC, engraved) or on the real black card? Its words are the `.make` twins (common.js setMade). */
  function madeNow() { return POD.isMade(st.product) || finBlackCard(); }
  /**
   * Is this part finish-only here (#340 F7a, Q2): a shape that prints nothing (`finishOnly`), or ANY part on the black card, where nothing is
   * printed at all. Derived from the paper, never saved on the part, so the same parts print again on a white paper (Management, 5 Dec 2026:
   * "no ink on black paper"). The crop box and a multi-selection are never parts.
   */
  function finOnly(o) { return Boolean(o && (o.finishOnly || (finBlackCard() && o.name !== '__cropper' && o.type !== 'activeSelection'))); }
  /** The marks that start a finish's line in the check list (#340 F6b: "each finish line starts with its mark"): its finish's, both for a pair, the meter row's for a share. '' for any other line. */
  function finLineMarks(i) {
    if (!i.fin) return '';
    let passes = i.passes || (i.pass ? [i.pass] : []);
    if (!passes.length && i.kind && (i.key === 'finish.meter.warn' || i.key === 'finish.meter.stop')) { const row = finMeterRows(st.finCov).find((r) => r.kind === i.kind); if (row) passes = [row.pass]; }
    return passes.length ? `<span class="finish-line-marks">${[...new Set(passes)].map(finMarkHidden).join('')}</span>` : '';
  }
  function renderCheck() {
    if (crop) return;
    const issues = checkIssues();
    st.issues = issues;
    st.issueObjs = new Set(issues.flatMap((i) => (i.objs && i.objs.length ? i.objs : [i.obj]))); // (a gloss gap names two elements: both get the red outline, #306)
    // What the other sides had to check when they were last open: this side being fine isn't "ready to print" while
    // the back still has text outside its area (they are all checked again on "Add to cart"). QA 25 Nov.
    st.sideIssues = { ...(st.sideIssues || {}), [st.side]: issues.length };
    const elsewhere = Object.entries(st.sideIssues)
      .filter(([id, n]) => id !== st.side && n > 0 && st.product.sides.some((sd) => sd.id === hostOf(id)) && (st.designs[id] || []).length)
      .map(([id]) => tr(baseSide(hostOf(id)).name));
    const blank = blankPages();
    if (blank && !elsewhere.length && !issues.length) elsewhere.push(null);
    const chip = $('check-chip');
    // Nothing designed yet: no "Ready to print" (UX review 26 Nov): a neutral "Nothing to check yet".
    // (Raised gloss, #306 build file point 4: on the Gloss layer with nothing glossed yet it reads «لسه مفيش حاجة تتفحص» too, picture g02c-2.)
    const nothing = !issues.length && !elsewhere.length && (!designedSides().length || Boolean(glossCfg() && st.glossLayer && glossHere() && !glossAny()));
    chip.className = 'check-chip ' + (nothing ? 'idle' : issues.length ? (issues.some((i) => i.level === 'error') ? 'bad' : 'warn') : elsewhere.length ? 'warn' : 'ok');
    // (The blank pages' line counts as one to check, as the list shows it. QA 26 Nov.)
    const named = elsewhere.filter(Boolean);
    chip.innerHTML = issues.length ? `⚠ <span>${esc(t('check.issues', { n: POD.num(issues.length + (blank ? 1 : 0)) }))}</span>`
      : named.length && !blank ? `⚠ <span>${esc(t('check.otherSide', { sides: named.join(POD.lang === 'ar' ? '، ' : ', ') }))}</span>`
        : blank ? `⚠ <span>${esc(t('check.issues', { n: POD.num(1 + (named.length ? 1 : 0)) }))}</span>` : nothing ? `<span>${esc(t('check.nothing'))}</span>` : `✓ <span>${esc(t(finBlackCard() ? 'check.ok.make' : 'check.ok'))}</span>`;
    const R = rects();
    $('check-legend').innerHTML = `
      <li><i class="lg lg-trim"></i>${esc(t('check.legendTrim'))}</li>
      <li><i class="lg lg-safe"></i>${esc(t('check.legendSafe'))}</li>
      ${R.b ? `<li><i class="lg lg-bleed"></i>${esc(t('check.legendBleed'))}</li>` : ''}${glossLegendHtml()}`;
    paintSampleNote(issues);
    const blankLi = blank ? `<li class="warn"><span>⚠</span><span>${esc(blank)}</span></li>` : '';
    $('check-list').innerHTML = issues.length
      ? issues.map((i, k) => `<li class="${i.level}${i.key === 'gloss.check.more' ? ' gl-more' : ''}" data-issue="${k}"><span>${i.level === 'error' ? '⛔' : '⚠'}</span>${finLineMarks(i)}<span>${esc(i.text || t(i.key, { ...i.params, dpi: POD.num(i.params.dpi ?? 0), pt: POD.num(i.params.pt ?? 0) }))}</span></li>`).join('') + blankLi
      : elsewhere.filter(Boolean).length ? `<li class="warn"><span>⚠</span><span>${esc(t('check.otherSideLong', { sides: elsewhere.filter(Boolean).join(POD.lang === 'ar' ? '، ' : ', ') }))}</span></li>${blankLi}`
        : blankLi || (nothing
          // (Nothing designed: the list says so too, not "Everything will print sharp" under "Nothing to check yet". Tester 1, 26 Nov.)
          ? `<li class="idle"><span>·</span><span>${esc(t('check.nothing'))}</span></li>`
          : `<li class="ok"><span>✓</span><span>${esc(t('check.allGood'))}</span></li>`);
    renderGlossMeter(); // (#306 B2: the meter shows the number the check just counted)
    canvas.requestRenderAll();
  }
  /**
   * The finish legend of the check (#340 F6b, Part 6 and ux-spec 5 point 5): `finish.legend.none` («ممنوع التشطيبات هنا», the bands) with the
   * band's swatch, the folder's spine line, then ONE entry per finish IN USE on the side (its mark and its full name; never the thirteen
   * passes). Only while finishes are on for the side shown, else ''. Used by renderCheck().
   */
  function glossLegendHtml() {
    const zs = glossZones();
    if (!zs.length) return '';
    const FM = window.POD_FINISH_MARK;
    const inUse = G_PASSES_IN_USE();
    return `<li><i class="lg lg-nogloss"></i>${esc(t('finish.legend.none'))}</li>${zs.some((z) => z.kind === 'fold') ? `<li><i class="lg lg-fold"></i>${esc(t('gloss.legendFold'))}</li>` : ''}${inUse.map((pass) => `<li class="finish-legend-use" data-legend-pass="${esc(pass)}">${FM ? finMarkHidden(pass) : ''}<span>${esc(finName(pass))}</span></li>`).join('')}`;
  }
  /** The passes used on the side shown, in the product's order (the legend's entries). */
  function G_PASSES_IN_USE() {
    const G = glossCfg();
    if (!G) return [];
    const used = finPassesOn(st.side);
    return G.fin.passes.filter((p) => used.has(p));
  }
  /** The finish's mark as HTML, hidden from screen readers (the name beside it is read once). */
  const finMarkHidden = (pass) => (window.POD_FINISH_MARK ? POD_FINISH_MARK.html(pass, POD.lang).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"') : '');
  /**
   * The note on the design while a text preset still says its sample words, with a button that selects it to
   * type over.
   */
  function paintSampleNote(issues) {
    const note = $('sample-note');
    if (!note) return;
    // (Hidden only while the customer is typing in that text: in its box in the panel, or on the design itself.)
    const active = canvas.getActiveObject();
    const typing = (o) => o && (o.isEditing || (o === active && document.activeElement && document.activeElement.id === 'p-text'));
    const hit = (issues || []).find((i) => i.key === 'check.sampleText' && i.obj && !typing(i.obj));
    note.hidden = !hit;
    if (!hit) { note._obj = null; return; }
    note._obj = hit.obj;
    const words = String(hit.obj.text || '').replace(/\s+/g, ' ').trim();
    const shown = words.length > 30 ? words.slice(0, 29) + '…' : words;
    const bar = document.querySelector('.stage-bar');
    note.classList.remove('compact');
    note.innerHTML = `<span aria-hidden="true">⚠</span><span><strong>${esc(t('sample.noteTitle', { text: shown }))}</strong>${esc(t('sample.noteText'))} <button type="button" id="sample-note-edit">${esc(t('sample.noteEdit'))}</button></span>`;
    // Never over the text it warns about, nor over the panel's controls (QA 26 Nov: on phones it sat on the new text,
    // and on a phone held sideways over the bottom sheet's ×): under the toolbar, else at the foot of the design
    // area, else not shown (the design check still lists it).
    const stage = note.offsetParent;
    // (Phones: the bar is floating buttons over the design; the note goes under the top ones.)
    const pills = bar && getComputedStyle(bar).position === 'absolute' && !st.sheet;
    const tabs = $('side-tabs');
    const floating = bar && getComputedStyle(bar).position === 'absolute';
    const mp = $('method-pill');
    const mpBottom = mp && !mp.hidden && mp.offsetHeight ? mp.offsetTop + mp.offsetHeight : 0; // (Print | Embroidery pill)
    const top = (pills ? Math.max(tabs.offsetTop + tabs.offsetHeight, $('check-chip').offsetTop + $('check-chip').offsetHeight, mpBottom) : bar && !floating ? bar.offsetTop + bar.offsetHeight : 0) + 8;
    const bottomPills = pills ? $('undo').offsetHeight + 14 : 0;
    const noteH = note.offsetHeight;
    const stageH = stage ? stage.clientHeight : window.innerHeight;
    let objTop = -1;
    let objBottom = -1;
    try {
      const cr = canvas.upperCanvasEl.getBoundingClientRect();
      const sr = stage ? stage.getBoundingClientRect() : { top: 0 };
      const br = hit.obj.getBoundingRect();
      // With the handles round it when chosen: the corners, and the turn handle above it (QA 26 Nov: on a 360px phone
      // the note covered the top of the words, the turn handle and the top corners).
      const o = hit.obj;
      const corner = (o.cornerSize || 13) / 2 + (o.padding || 0) + 4;
      const turn = o.hasControls !== false && o.controls && o.controls.mtr && o.controls.mtr.visible !== false ? Math.abs(o.controls.mtr.offsetY || 40) + (o.cornerSize || 13) : 0;
      objTop = cr.top - sr.top + br.top - Math.max(corner, turn);
      objBottom = cr.top - sr.top + br.top + br.height + corner;
    } catch (e) { /* not on the canvas yet */ }
    const floatBar = $('float-bar');
    const fb = floatBar && !floatBar.hidden && stage ? floatBar.getBoundingClientRect() : null;
    const fbTop = fb ? fb.top - stage.getBoundingClientRect().top : Infinity;
    /** Under the toolbar, else at the foot of the design area: where the note covers neither the text nor its handles. */
    const spot = () => {
      const noteH = note.offsetHeight;
      const clear = (y) => !(y < objBottom && y + noteH > objTop) && y + noteH <= Math.min(stageH - bottomPills, fbTop) - 4 && y >= top;
      let y = top;
      if (!clear(y)) y = Math.min(stageH - bottomPills, fbTop) - noteH - 8;
      return noteH * 2 > stageH || !clear(y) ? null : y;
    };
    let y = spot();
    if (y == null) {
      // Little room (a phone with its panel open): one line, what it says and "Change it" (QA 26 Nov).
      note.classList.add('compact');
      note.innerHTML = `<span aria-hidden="true">⚠</span><span><strong>${esc(t('sample.noteTitle', { text: shown }))}</strong> <button type="button" id="sample-note-edit">${esc(t('sample.noteEdit'))}</button></span>`;
      y = spot();
    }
    if (y == null) {
      note.hidden = true;
      return;
    }
    note.style.top = y + 'px';
  }
  $('sample-note').addEventListener('click', (e) => {
    if (!e.target.closest('#sample-note-edit')) return;
    const o = $('sample-note')._obj;
    if (!o || !canvas.contains(o)) return;
    canvas.setActiveObject(o);
    canvas.requestRenderAll();
    $('sample-note').hidden = true;
    // The text box in the side panel, its words selected to type over (phones and desktop alike).
    setTimeout(() => { const box = $('p-text'); if (box) { box.focus(); box.select(); } }, 60);
  });
  document.addEventListener('focusin', (e) => { if (e.target.id === 'p-text') paintSampleNote(st.issues); });
  document.addEventListener('focusout', (e) => { if (e.target.id === 'p-text') setTimeout(() => paintSampleNote(st.issues), 0); });
  canvas.on('text:editing:entered', () => paintSampleNote(st.issues));
  canvas.on('text:editing:exited', () => paintSampleNote(st.issues));
  canvas.on('selection:cleared', () => { st.freshText = null; paintSampleNote(st.issues); syncBack(); });
  canvas.on('selection:created', () => syncBack());
  canvas.on('selection:updated', () => paintSampleNote(st.issues));
  canvas.on('selection:created', () => paintSampleNote(st.issues));
  $('check-list').addEventListener('click', (e) => {
    const li = e.target.closest('[data-issue]');
    const issue = li && st.issues[Number(li.dataset.issue)];
    if (!issue || !canvas.contains(issue.obj) || issue.obj.selectable === false) return;
    if (issue.fin) setFinishLayer(true); // (#340 F6b: a finish line's part is chosen on the Finishes layer, where its cards open)
    if (issue.key === 'check.outside') {
      bringInside(issue.obj);
      commit();
      renderCheck();
      toast(t('check.broughtBack'));
    }
    canvas.setActiveObject(issue.obj);
    canvas.requestRenderAll();
  });
  /**
   * Bring a part of the side panel into view by scrolling the panel only. scrollIntoView also scrolled the whole page
   * on 1024–1199 px screens (the page is taller there with a tool open, and can't be scrolled back by hand: QA 26 Nov).
   */
  function revealInPanel(el, { smooth = true } = {}) {
    if (!el) return;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) {
        const top = el.getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop - 8;
        p.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
        break;
      }
    }
    pageBack();
  }
  /** The editor page itself never stays scrolled where the customer can't scroll it back (its body doesn't scroll). */
  function pageBack() {
    if ((window.scrollY || window.scrollX) && getComputedStyle(document.body).overflowY === 'hidden') window.scrollTo(0, 0);
  }
  $('check-chip').addEventListener('click', () => {
    if (MOBILE.matches) {
      // Phones: the check in a short sheet of its own (it was at the foot of the long Product sheet: stage 2).
      canvas.discardActiveObject();
      setSheet(st.sheet === 'check' ? null : 'check');
    } else {
      revealInPanel($('sec-check'));
    }
  });

  // ---------- Price & chrome ----------
  function designedSides() {
    return allSides().filter((s) => shownOn(s.id) > 0);
  }
  /**
   * How many sides of the product are printed, as the shop prices it. Embroidery is its own price (the product's
   * embroidery surcharge), so a side that is only stitched is not a printed side (Management, 1 Dec 2026, QA #159).
   */
  const printedHosts = () => new Set(designedSides().filter((s) => s.id !== EMB).map((s) => hostOf(s.id)));
  const decoratedCount = () => printedHosts().size;
  /**
   * More copies never cost less than fewer (owner, 27 Nov: 900 envelopes as 500 + 4 × 100 were 2,450 while 1,000 were
   * 2,100): each colour's packs of one family cost at most the cheapest packs that make at least as many copies. The
   * same rule as the shop's (src/pack-price.js).
   */
  function packCover(packs, copies) {
    const usable = packs.filter((x) => x.copies > 0 && Number.isFinite(x.price));
    if (!usable.length || !(copies > 0)) return null;
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const g = usable.reduce((a, x) => gcd(a, x.copies), 0);
    const need = Math.ceil(copies / g);
    const top = need + Math.max(...usable.map((x) => x.copies / g));
    if (top > 2e6) return null;
    const cost = new Float64Array(top + 1).fill(Infinity);
    cost[0] = 0;
    for (let n = 1; n <= top; n++) for (const x of usable) { const k = x.copies / g; if (k <= n && cost[n - k] + x.price < cost[n]) cost[n] = cost[n - k] + x.price; }
    let best = Infinity;
    for (let n = need; n <= top; n++) if (cost[n] < best) best = cost[n];
    return Number.isFinite(best) ? Math.round(best * 100) / 100 : null;
  }
  function cappedTotal(lines) {
    const p = st.product;
    const isPack = (z) => Boolean(z && z.pack && typeof z.copies === 'number' && z.copies > 0);
    let total = 0;
    const groups = new Map();
    for (const l of lines) {
      const z = p.sizes.find((x) => x.id === l.size);
      const u = unitPrice(l.size, l.color) * l.qty; // (#340 F6a review: each line at its own paper's price, as the server's `unit(size, colour)`)
      if (!isPack(z)) { total += u; continue; }
      const k = `${l.color}|${z.family || ''}`;
      const gr = groups.get(k) || { family: z.family, color: l.color, copies: 0, sum: 0 };
      gr.copies += z.copies * l.qty;
      gr.sum += u;
      groups.set(k, gr);
    }
    for (const gr of groups.values()) {
      const cover = packCover(p.sizes.filter((x) => isPack(x) && x.family === gr.family && !x.off).map((x) => ({ copies: x.copies, price: unitPrice(x.id, gr.color) })), gr.copies);
      total += cover != null && cover < gr.sum ? cover : gr.sum;
    }
    return total;
  }
  /** The full price: every piece at its size's price (or every name of the list). */
  function refreshPrice(notes = null) {
    const p = st.product;
    let total;
    let pieces;
    if (p.merge && st.mergeList) {
      pieces = mergeCount();
      total = Array.from({ length: pieces }, (_, i) => unitPrice(mergeRowSize(i))).reduce((a, b) => a + b, 0);
    } else if (p.kind === 'book') {
      pieces = 1;
      total = unitPrice(st.sizeId);
    } else {
      const lines = qtyLines();
      pieces = lines.reduce((a, l) => a + l.qty, 0);
      total = cappedTotal(lines);
    }
    // The finishes of the item (#340): each pass used once, whatever the parts and sides; added to the item, not to every line.
    const fin = finishTotal();
    if (fin.total) total += fin.total;
    $('price').textContent = money(total);
    // Packs (100 cards, A5 × 500…): counted in copies ("for 300 copies"), not pieces.
    const copies = packs() && !(p.merge && st.mergeList) ? copiesIn(qtyLines()) : null;
    if (notes && pieces > 1) notes.push(copies != null ? POD.plural(`${packWordHere()}For`, copies) : plural('qty.priceNote', pieces));
    // Phones: the number of pieces under the price; tapping it opens the quantities.
    const chip = $('qty-chip');
    if (chip) {
      chip.hidden = p.kind === 'book';
      chip.textContent = copies != null ? POD.plural(`${packWordHere()}Chip`, copies) : plural(p.merge && st.mergeList ? 'qty.chipNames' : 'qty.chip', pieces);
    }
  }
  // Phones: the line under the price opens the product sheet (colour, size, how many).
  if ($('buy-sum')) $('buy-sum').addEventListener('click', () => { if (!$('qty-chip').hidden) $('qty-chip').click(); else { canvas.discardActiveObject(); setSheet('product'); } });
  if ($('qty-chip')) {
    $('qty-chip').addEventListener('click', () => {
      if (st.product.merge && st.mergeList) return openNames(); // a name list: one copy per name
      canvas.discardActiveObject();
      setSheet('product');
      requestAnimationFrame(() => revealInPanel($('qty-field')));
    });
  }
  /**
   * Phones (editor redesign, stage 2): the product button in the top bar (colour dot, name, colour and size) and the
   * line under the price ("White, M, 1 piece", or "Choose a size" in the accent colour while none is picked).
   */
  function renderTopBar() {
    const p = st.product;
    const c = color();
    const lines = p.kind === 'book' || (p.merge && st.mergeList) ? [] : qtyLines();
    const colours = [...new Set(lines.map((l) => l.color))];
    const sizes = [...new Set(lines.map((l) => l.size))];
    const askSize = needsSize();
    const colourWord = colours.length > 1 ? t('buy.colours') : tr(c.name);
    const sizeWord = askSize ? '' : sizes.length > 1 ? t('buy.sizes') : p.sizes.length > 1 ? tr((p.sizes.find((z) => z.id === (sizes[0] || st.sizeId)) || {}).label || '') : '';
    const sep = POD.lang === 'ar' ? '، ' : ', ';
    if ($('ed-dname')) { $('ed-dname').textContent = tr(p.name); $('ed-dname').title = tr(p.name); }
    if ($('ed-prod-name')) {
      $('ed-prod-name').textContent = tr(p.name);
      $('ed-prod-sub').textContent = [colourWord, sizeWord].filter(Boolean).join(sep);
      $('ed-prod-dot').style.background = c.hex || '#fff';
      $('ed-prod').disabled = false;
    }
    const sum = $('buy-sum');
    if (sum) {
      const copies = packs() && !(p.merge && st.mergeList) ? copiesIn(qtyLines()) : null;
      const pieces = p.merge && st.mergeList ? POD.plural('buy.names', mergeCount()) : copies != null ? POD.plural(packWordHere(), copies) : plural('qty.unitPieces', qtyTotal());
      sum.classList.toggle('ask', askSize);
      sum.hidden = p.kind === 'book';
      // (Packs: the pack is the size, "100 cards"; the count only when more than one pack is ordered.)
      const many = packs() && !(p.merge && st.mergeList) ? (qtyTotal() > 1 ? `× ${POD.num(qtyTotal())}` : '') : pieces;
      sum.textContent = askSize ? `${colourWord}${sep}${t('buy.pickSize')}` : [colourWord, sizeWord, many].filter(Boolean).join(sep);
    }
  }
  function refreshChrome() {
    if (bootDone) scheduleDraft();
    renderPlacement();
    glossRefresh(); // (#306: the notes under the switch follow "something is glossed"; a no-op without gloss)
    const hint = $('stage-hint');
    if (hint) hint.hidden = st.preview || canvas.getObjects().length > 0;
    positionStartHere();
    const p = st.product;
    const size = p.sizes.find((s) => s.id === st.sizeId);
    const n = decoratedCount();
    const perSide = sidePrice(p, size);
    const embFee = usesEmb() ? emb().surcharge : 0;
    const unit = p.basePrice + size.surcharge + Math.max(0, n - 1) * perSide + embFee;
    const notes = [];
    refreshPrice(notes);
    if (embFee) notes.push(t('emb.fee', { price: money(embFee) }));
    // (Embroidered on one side and printed on another: say what is really done, not "both sides printed". QA #159.)
    const embOnly = embFee && emb() && n > 0 && !printedHosts().has(emb().side);
    const sideName = (id) => tr((allSides().find((x) => x.id === id) || {}).name || '');
    if (embOnly) notes.push(t('price.embAndPrint', { emb: sideName(emb().side), print: [...printedHosts()].map(sideName).join(' + ') }));
    else if (activeSides().length > 1 && perSide > 0) notes.push(n > 1 ? t('price.bothSides') : t('price.addSide', { price: money(perSide) }));
    // (Products sold in packs show each pack's own price on its chip: no add-on note.)
    if (size.surcharge && !p.sizes.some((z) => z.surcharge < 0)) notes.push(`${tr(size.label)} ${addOn(size.surcharge)}`);
    $('price-note').textContent = notes.join(POD.sep ? POD.sep() : ' · ');
    const h = hist();
    $('undo').disabled = h.i <= 0;
    $('redo').disabled = h.i >= h.stack.length - 1;
    $('add-to-cart').textContent = t(st.shopEdit ? 'shopEdit.button' : st.revise ? 'revise.send' : st.editingCartIndex !== null ? 'cart.update' : 'cart.add');
    renderTopBar();
    renderSideTabs();
    renderLayers();
    renderCheck();
    renderMerge();
    renderTools();
    renderQty();
  }
  /** The product's own tools: the photo and AI buttons, the stickers, the Library's sticker chip. */
  let toolsFor = null;
  const LOGO_WORDS = [
    ['.tool[data-flyout="upload"] span', 'i18n', 'tool.logo'],
    ['.tool[data-flyout="upload"]', 'i18nTitle', 'tool.logo.title'],
    ['#flyout-upload .fly-head h4', 'i18n', 'fly.upload.logo'],
    ['#dropzone [data-i18n-html]', 'i18nHtml', 'fly.upload.logoDrop'],
    ['#dropzone .muted', 'i18n', 'fly.upload.logoTypes'],
  ];
  function renderTools() {
    const up = document.querySelector('.tool[data-flyout="upload"]');
    vecToolsSync(); // (#355: the photo box is also off on a vector design; below it is only the product's own rule)
    // Logo files only: the file picker offers them, the panel says so, no import from a link, no background removal.
    const fi = $('file-input');
    if (fi) {
      if (!fi.dataset.accept) fi.dataset.accept = fi.accept;
      fi.accept = logosOnly() ? '.svg,.pdf,.ai,.eps,image/svg+xml,application/pdf,application/postscript,application/illustrator' : fi.dataset.accept;
    }
    // (The button and the panel say "logo", not "photo": their wording keys swapped, so a language change keeps them.)
    for (const [sel, key, logoKey] of LOGO_WORDS) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const was = `was${key[0].toUpperCase()}${key.slice(1)}`;
      if (!el.dataset[was]) el.dataset[was] = el.dataset[key];
      el.dataset[key] = logosOnly() ? logoKey : el.dataset[was];
    }
    POD.applyI18n(document.querySelector('.tool[data-flyout="upload"]').parentElement);
    POD.applyI18n($('flyout-upload'));
    document.querySelectorAll('#flyout-upload .imp, #flyout-upload .auto-bg, #flyout-upload p[data-i18n="fly.upload.tip"]').forEach((x) => { x.hidden = logosOnly(); });
    const ai = document.querySelector('.tool[data-flyout="ai"]');
    if (ai) ai.hidden = !st.aiOn || tools().ai === false;
    const chip = document.querySelector('#lib-types [data-ltype="sticker"]');
    if (chip) chip.hidden = engraveOnly();
    if (toolsFor === st.product.id) return;
    toolsFor = st.product.id;
    if ((noUpload() && !$('flyout-upload').hidden) || (tools().ai === false && !$('flyout-ai').hidden)) closeFlyouts();
    if (engraveOnly() && lib.type === 'sticker') {
      lib.type = 'all';
      document.querySelectorAll('#lib-types [data-ltype]').forEach((x) => x.classList.toggle('active', x.dataset.ltype === 'all'));
    }
    renderStickers();
  }

  // ---------- Pieces: one artwork, several identical items, sizes or colours ----------
  const mix = () => st.product.mix || { colors: false, sizes: false };
  /** A pack of the chosen size's family (the same paper size or page count: one print file): mixes on every product
   *  (owner, 26 Nov: 11 menus are a 10-pack and a single, not 11 singles). */
  const samePrintPack = (id) => {
    const z = st.product.sizes.find((x) => x.id === id);
    const cur = st.product.sizes.find((x) => x.id === st.sizeId);
    return Boolean(z && cur && z.pack && cur.pack && z.copies > 0 && cur.copies > 0 && z.family === cur.family);
  };
  /** The grid { colorId: { sizeId: n } }, starting with one piece in the chosen colour and size. */
  function qtyGrid() {
    const p = st.product;
    let g = st.qty && typeof st.qty === 'object' ? st.qty : null;
    // Only colours / sizes this product has, and only mixed where the print allows it.
    const clean = {};
    for (const [c, row] of Object.entries(g || {})) {
      if (!p.colors.some((x) => x.id === c) || (!mix().colors && c !== st.colorId)) continue;
      if (mix().colors) clean[c] ||= {}; // a colour set to 0 for now keeps its row (not deleted under the customer's finger)
      for (const [z, n] of Object.entries(row || {})) {
        const v = Math.max(0, Math.min(1000, Math.floor(Number(n) || 0)));
        if (p.sizes.some((x) => x.id === z) && (mix().sizes || z === st.sizeId || samePrintPack(z)) && v > 0) (clean[c] ||= {})[z] = v;
      }
    }
    if (!Object.values(clean).some((row) => Object.keys(row).length)) (clean[st.colorId] ||= {})[st.sizeId] = 1;
    st.qty = clean;
    return clean;
  }
  const qtyLines = () => Object.entries(qtyGrid()).flatMap(([c, row]) => Object.entries(row).filter(([, n]) => n > 0).map(([z, n]) => ({ color: c, size: z, qty: n })));
  const qtyTotal = () => qtyLines().reduce((n, l) => n + l.qty, 0);
  /** A single piece follows the colour / size picked above; a bigger order stays as typed. */
  function qtyFollow(fromColor, fromSize) {
    const lines = qtyLines();
    if (lines.length === 1 && lines[0].color === fromColor && lines[0].size === fromSize) st.qty = { [st.colorId]: { [st.sizeId]: lines[0].qty } };
    // One colour with several sizes typed (White M 3, L 2): the whole row follows a new colour, as one piece does
    // (it stayed White while Black was shown and picked. QA 26 Nov).
    else if (st.colorId !== fromColor && lines.length > 1 && lines.every((l) => l.color === fromColor)
      && lines.every((l) => sizeOk(st.product, st.colorId, st.product.sizes.find((z) => z.id === l.size)))) {
      st.qty = { [st.colorId]: Object.fromEntries(lines.map((l) => [l.size, l.qty])) };
    }
    // The boxes drawn again at once: with nothing designed yet they kept the old colour's row, so a number typed there
    // ordered the old colour (QA 26 Nov: black picked, "White · M" in the cart).
    renderQty({ force: true });
  }
  /** What a second printed side adds to one piece of a size (small packs: their share of it, as the server's sidePriceFor). */
  function sidePrice(p, size) {
    const perSide = p.extraSidePrice != null ? p.extraSidePrice : catalog.pricing.extraSide;
    if (size && size.pack && size.surcharge < 0 && p.basePrice > 0 && perSide > 0) return Math.max(1, Math.round((perSide * Math.max(0, p.basePrice + size.surcharge)) / p.basePrice));
    return perSide;
  }
  function unitPrice(sizeId, colorId = st.colorId) {
    const p = st.product;
    const size = p.sizes.find((s) => s.id === sizeId) || p.sizes[0];
    const n = decoratedCount();
    const perSide = sidePrice(p, size);
    return p.basePrice + size.surcharge + Math.max(0, n - 1) * perSide + (usesEmb() ? emb().surcharge : 0) + optionsPrice(size.id) + paperPriceOf(size.id, colorId);
  }
  /**
   * What the paper itself adds to one piece (one pack) of a size: a paper's `price` is a number or { sizeId: n } (the black folder card: +2,000
   * per 1,000, src/products.js `paperPrice`, which the server adds beside the options). Most papers have none (0). (#340 F6a: the editor did not
   * add it, so the price on the page was short of the cart's by the black card's price; the list's total must equal both. Review: the paper
   * of each quantity line, as the server's `unit(size, colour)` prices it: unitPrice(size, colour) from cappedTotal. F7b: the pack-saving hints
   * (cheapestPacks, packSwitch, the tips) price the paper of each line too, and never pick a pack the black card does not take: blackOff.)
   */
  function paperPriceOf(sizeId, colorId = st.colorId) {
    const c = (st.product.colors || []).find((x) => x.id === colorId);
    if (!c || !c.price) return 0;
    return typeof c.price === 'number' ? c.price : c.price[sizeId] || 0;
  }
  /** Product options (business-card lamination…): what the chosen ones add to one piece of a size. */
  function chosenOption(opt) {
    const id = st.options && st.options[opt.id];
    return opt.choices.find((c) => c.id === id) || opt.choices[0];
  }
  const choicePrice = (choice, sizeId) => (typeof choice.price === 'number' ? choice.price : (choice.price && choice.price[sizeId]) || 0);
  // (#340, Management's question 28: the matte lamination a finish needs is inside the finish's price. The main chat does it in the DATA:
  // the lamination has no price on the packs of 1,000 and more (src/products.js), and the server adds every option as its data says. So
  // the editor adds them the same way, with no rule of its own: the total the customer sees is always the total the server charges.)
  function optionsPrice(sizeId) {
    return (st.product.options || []).reduce((sum, opt) => sum + choicePrice(chosenOption(opt), sizeId), 0);
  }
  /** "1 piece in total", "6 قطع", "12 قطعة" (Arabic: 3–10 take the plural). */
  /** A count with its Arabic form: key.one / key.two / key.few when the strings have them, else key. */
  // (And key.many for 11 and up when the strings have it: "11 pieces" read "qty.unitPieces". Tester 2, 26 Nov.)
  function plural(key, n, params = {}) {
    const k = n % 100;
    const form = n === 1 ? 'one' : n === 2 ? 'two' : k >= 3 && k <= 10 ? 'few' : 'many';
    const v = t(`${key}.${form}`, { ...params, n: POD.num(n) });
    return v !== `${key}.${form}` ? v : t(key, { ...params, n: POD.num(n) });
  }
  /** A place for the customer's details the shop's designs use ({Name}, {الاسم}…) still in a text. Only the shop's
   * own places count (the server's list): "{ return love; }" or "I ❤ {JS}" is just text (QA 25 Nov). */
  function hasShopField(text) {
    const key = (tok) => String(tok).slice(1, -1).trim().replace(/\s+/g, ' ').toLowerCase();
    const shop = new Set((catalog.fields || []).map(key));
    return [...String(text || '').matchAll(/\{\s*[\p{L}\p{N}_][^{}\n]{0,39}\}/gu)].some((m) => shop.has(key(m[0])));
  }
  /** Arabic: 3–10 (and 103–110…) take the plural form. */
  const few = (n) => n % 100 >= 3 && n % 100 <= 10;
  const qtyTotalText = (n) => (n === 1 ? t('qty.totalOne') : n === 2 ? t('qty.total.two') : t(n % 100 >= 3 && n % 100 <= 10 ? 'qty.totalFew' : 'qty.total', { n: POD.num(n) }));
  /** "12 pieces in total", or for packs "300 copies in total". */
  // (No size chosen yet: no box holds the piece, so the line asks for the size, not "1 piece in total". QA 25 Nov.)
  const qtySumText = () => (!st.sizePicked && mix().sizes && !packs() && qtyLines().length === 1 && qtyTotal() === 1 ? t('qty.chooseSize')
    : packs() ? POD.plural(`${packWordHere()}Total`, copiesIn(qtyLines())) : qtyTotalText(qtyTotal()));

  // ---------- Packs: "100 cards", "A5 × 500", "8 pages × 10 copies"… ----------
  /** Sold in packs whose sizes count copies (`copies` per pack, `family` = the same paper size / page count). */
  const packs = () => st.product.sizes.length > 0 && st.product.sizes.every((z) => z.pack);
  /** Copies of a print ("100 cards": qty.copies…) or pieces (pens, wallets: qty.unitPieces…). */
  const packWordHere = () => (st.product.sizes.some((z) => z.unit === 'piece') ? 'qty.unitPieces' : 'qty.copies');
  const sizeById = (id) => st.product.sizes.find((z) => z.id === id);
  /**
   * #340 F7b, part 8 (the pieces grid): the black card is made in packs of 1,000 and more (src/products.js prices it per pack of 1,000 and 2,000; the server
   * caps a smaller-packs order at the 1,000 pack's price), so on it a pack of fewer copies is not offered anywhere, as the greyed chips (F7a): the grid's
   * box for it is out and the pack-saving hints never pick it.
   */
  const blackOff = (colorId, z) => { const G = glossCfg(); return Boolean(G && colorId === G.fin.blackCard && window.POD_GLOSS && counted(z) && z.copies < G.fin.min); };
  /** A pack the paper takes: today's `sizeOk` and, on the black card, only the packs of 1,000 and more. */
  const packOk = (p, colorId, z) => sizeOk(p, colorId, z) && !blackOff(colorId, z);
  const copiesIn = (lines) => lines.reduce((n, l) => n + l.qty * ((sizeById(l.size) || {}).copies || 1), 0);
  const counted = (z) => z && typeof z.copies === 'number' && z.copies > 0;
  /** The cheapest packs of one family adding up to exactly `total` copies, as Map(sizeId → n), or null. */
  function cheapestPacks(total, sizes, colorId = st.colorId) { // (#340 F7b: the paper of the line is priced, not only the paper shown: the black card's price is per pack)
    if (!sizes.length || total < 1 || total > 20000) return null;
    const price = sizes.map((z) => unitPrice(z.id, colorId));
    const cost = new Float64Array(total + 1).fill(Infinity);
    const pick = new Int16Array(total + 1).fill(-1);
    cost[0] = 0;
    for (let n = 1; n <= total; n++) {
      for (let i = 0; i < sizes.length; i++) {
        const k = sizes[i].copies;
        if (k <= n && cost[n - k] + price[i] < cost[n] - 1e-9) {
          cost[n] = cost[n - k] + price[i];
          pick[n] = i;
        }
      }
    }
    if (!Number.isFinite(cost[total])) return null;
    const out = new Map();
    for (let n = total; n > 0; n -= sizes[pick[n]].copies) out.set(sizes[pick[n]].id, (out.get(sizes[pick[n]].id) || 0) + 1);
    return out;
  }
  /**
   * The typed number reached a bigger pack that costs less ("10 × 1 bookmark" against "1 × 10 bookmarks"): the
   * boxes move to the cheapest packs for the same number of copies (the owner's choice, 25 Nov), and say so.
   * Products ordered in one size for all colours (flyers, menus, booklets) move to one bigger size when every
   * colour's copies fit it exactly.
   */
  function packSwitch() {
    const p = st.product;
    if (!packs() || p.kind === 'book' || (p.merge && st.mergeList)) return;
    const lines = qtyLines();
    if (!lines.length || !lines.every((l) => counted(sizeById(l.size)))) return;
    const before = lines.reduce((a, l) => a + unitPrice(l.size, l.color) * l.qty, 0);
    const fits = (c, z) => packOk(p, c, z) && !(POD.comboFew(p, c, z.id) > 0);
    let next = null;
    let size = st.sizeId;
    // (Any mix of a family's packs, on every product: owner, 26 Nov. A product that doesn't mix sizes keeps its size
    // as the pack when one pack size is enough.)
    if (mix().sizes || counted(sizeById(st.sizeId))) {
      next = {};
      for (const c of [...new Set(lines.map((l) => l.color))]) {
        const mine = lines.filter((l) => l.color === c);
        for (const fam of [...new Set(mine.map((l) => sizeById(l.size).family))]) {
          const typed = mine.filter((l) => sizeById(l.size).family === fam);
          const best = cheapestPacks(copiesIn(typed), p.sizes.filter((z) => counted(z) && z.family === fam && fits(c, z)), c);
          for (const [z, n] of best || typed.map((l) => [l.size, l.qty])) (next[c] ||= {})[z] = (next[c][z] || 0) + n;
        }
      }
      // A product that doesn't mix sizes: its size is the pack when one pack size makes it (as before), else the
      // biggest of the packs taken.
      if (!mix().sizes) {
        const used = [...new Set(Object.values(next).flatMap((row) => Object.keys(row)))];
        if (used.length === 1) size = used[0];
        else if (used.length && !used.includes(st.sizeId)) size = used.sort((a, b) => sizeById(b).copies - sizeById(a).copies)[0];
      }
    } else return;
    if (!next) return hintBiggerPack(lines, before);
    const after = Object.entries(next).reduce((a, [c, row]) => a + Object.entries(row).reduce((b, [z, n]) => b + unitPrice(z, c) * n, 0), 0);
    if (!(after < before - 0.5)) return hintBiggerPack(lines, before);
    if (size !== st.sizeId) changeSize(size);
    st.qty = next;
    const list = Object.values(next).flatMap((row) => Object.entries(row).map(([z, n]) => `${POD.num(n)} × ${tr(sizeById(z).label)}`));
    toast(t('qty.packSwitched', { list: [...new Set(list)].join(POD.lang === 'ar' ? '، ' : ', '), save: money(before - after) }));
    renderOptions();
    // …and when a few more copies cost less still (900 envelopes → 1,000), that too.
    const gs = packGroups(qtyLines());
    if (gs) hintMoreCopies(gs, after);
  }
  /**
   * A few single copies that cost more than a bigger pack (9 menus for 1,170 when 10 are 250): said, with the pack to
   * pick (nothing is changed: the customer may want exactly these). QA 26 Nov.
   */
  /** The lines by colour and kind of pack: [{ color, family, lines }], or null for a size the product doesn't have. */
  function packGroups(lines) {
    const groups = [];
    for (const l of lines) {
      const z = sizeById(l.size);
      if (!z) return null;
      let g = groups.find((x) => x.color === l.color && x.family === z.family);
      if (!g) groups.push((g = { color: l.color, family: z.family, lines: [] }));
      g.lines.push(l);
    }
    return groups;
  }
  function hintBiggerPack(lines, before) {
    const p = st.product;
    // Each colour (or finish) is its own pack: 5 matte + 4 glossy bookmarks need two 10-packs, not one (QA 26 Nov).
    const groups = packGroups(lines);
    if (!groups) return;
    let after = 0;
    const picks = [];
    for (const g of groups) {
      const copies = copiesIn(g.lines);
      const now = g.lines.reduce((a, l) => a + unitPrice(l.size, l.color) * l.qty, 0);
      const best = p.sizes.filter((z) => counted(z) && z.family === g.family && z.copies >= copies && packOk(p, g.color, z))
        .map((z) => ({ z, cost: unitPrice(z.id, g.color) })).filter((x) => x.cost < now - 0.5).sort((a, b) => a.cost - b.cost)[0];
      after += best ? best.cost : now;
      if (best) picks.push({ color: g.color, z: best.z });
    }
    if (!picks.length || !(after < before - 0.5)) return hintMoreCopies(groups, before);
    const word = packWordHere();
    const typed = POD.plural(word, copiesIn(lines));
    if (groups.length === 1) {
      const n = POD.plural(word, picks[0].z.copies);
      toast(t('qty.packCheaper', { copies: n, price: money(after), typed, now: money(before) }));
      return;
    }
    const name = (cid) => tr((p.colors.find((c) => c.id === cid) || {}).name || '');
    const list = picks.map((x) => t('qty.packOf', { copies: POD.plural(word, x.z.copies), color: name(x.color) })).join(' + ');
    toast(t(picks.length > 1 ? 'qty.packCheaperEach' : 'qty.packCheaperMix', { list, price: money(after), typed, now: money(before) }));
  }
  /**
   * No single bigger pack is cheaper, but a few more copies are (900 envelopes as 500 + 4 × 100 for 2,450, while 1,000
   * are two 500s for 2,100): said, as the cart says it (owner, 26 Nov). One colour and kind of pack only.
   */
  function hintMoreCopies(groups, before) {
    if (groups.length !== 1) return;
    const p = st.product;
    const g = groups[0];
    const fam = p.sizes.filter((z) => counted(z) && z.family === g.family && packOk(p, g.color, z));
    if (!fam.length) return;
    const copies = copiesIn(g.lines);
    const step = Math.min(...fam.map((z) => z.copies));
    const biggest = Math.max(...fam.map((z) => z.copies));
    const costOf = (c) => {
      if (mix().sizes) {
        const m = cheapestPacks(c, fam, g.color);
        return m ? [...m].reduce((a, [id, n]) => a + unitPrice(id, g.color) * n, 0) : Infinity;
      }
      let best = Infinity;
      for (const z of fam) {
        const n = c / z.copies;
        if (Number.isInteger(n) && n >= 1 && n <= 1000) best = Math.min(best, unitPrice(z.id, g.color) * n);
      }
      return best;
    };
    for (let k = 1, c = copies + step; k <= 40 && c <= 10000 && c <= copies * 2 + biggest; k++, c += step) {
      const cost = costOf(c);
      if (cost < before - 0.5) {
        const word = packWordHere();
        toast(t('qty.packCheaper', { copies: POD.plural(word, c), price: money(cost), typed: POD.plural(word, copies), now: money(before) }));
        return;
      }
    }
  }
  /**
   * More copies for the same price (Management approved 2 Dec 2026, #157): 400 cards cost what 500 do (the shop never
   * charges more than the cheapest packs that make at least as many), so say so with a one-tap change. One colour and
   * kind of pack; the most copies, up to the biggest pack more, that cost no more than now. null: nothing to say.
   */
  function sameMore() {
    const p = st.product;
    if (!packs() || (p.merge && st.mergeList) || p.kind === 'book') return null;
    const lines = qtyLines();
    const groups = lines.length ? packGroups(lines) : null;
    if (!groups || groups.length !== 1) return null;
    const g = groups[0];
    const fam = p.sizes.filter((z) => counted(z) && z.family === g.family && packOk(p, g.color, z) && !z.off && !z.soldOut);
    if (!fam.length) return null;
    const copies = copiesIn(g.lines);
    const now = cappedTotal(lines);
    const step = Math.min(...fam.map((z) => z.copies));
    const biggest = Math.max(...fam.map((z) => z.copies));
    // The packs that make c copies, at their price (sizes mixed, or one size n times).
    const picksFor = (c) => {
      if (mix().sizes) {
        const m = cheapestPacks(c, fam, g.color);
        return m ? { picks: [...m], cost: [...m].reduce((a, [id, n]) => a + unitPrice(id, g.color) * n, 0) } : null;
      }
      let best = null;
      for (const z of fam) {
        const n = c / z.copies;
        if (Number.isInteger(n) && n >= 1 && n <= 1000 && (!best || unitPrice(z.id, g.color) * n < best.cost)) best = { picks: [[z.id, n]], cost: unitPrice(z.id, g.color) * n };
      }
      return best;
    };
    let found = null;
    for (let k = 1, c = copies + step; k <= 40 && c <= 10000 && c <= copies + biggest; k++, c += step) {
      const b = picksFor(c);
      if (!b) continue;
      if (b.cost < now - 0.5) return null; // cheaper: the shop's other tip says that
      if (b.cost <= now + 0.5) found = { color: g.color, copies: c, from: copies, picks: b.picks, pack: fam.find((z) => z.copies === c) || null };
    }
    return found;
  }
  /** The tip line under the quantity box (#157), or nothing. */
  function sameMoreHtml() {
    const m = sameMore();
    if (!m) return '';
    // (In the product's own word when one pack makes that many: «٥٠٠ كارت», not «٥٠٠ نسخة».)
    const plain = m.pack && /^[\d٠-٩][\d٠-٩,٬]*\s+[^\d٠-٩×·(),]+$/u.test(String(tr(m.pack.label)).trim());
    const more = plain ? tr(m.pack.label) : POD.plural(packWordHere(), m.copies);
    return `<p class="small qty-same" role="status">${esc(t('qty.sameMore', { more, now: POD.num(m.from) }))} <button type="button" class="link-btn" data-qsame="${m.copies}">${esc(t('cart.qtyTake', { copies: more }))}</button></p>`;
  }
  /** Drawn again while a box is typed in (the table itself is not redrawn then). */
  function paintSame() {
    const box = $('qty-field');
    if (!box) return;
    const old = box.querySelector('.qty-same');
    const html = sameMoreHtml();
    if (old) old.outerHTML = html || '';
    else if (html) { const sum = box.querySelector('.qty-sum'); if (sum) sum.insertAdjacentHTML('afterend', html); }
  }
  /** «خليها ٥٠٠ كارت»: the packs that make that many, at the same price. */
  function takeSame(copies) {
    const m = sameMore();
    if (!m || m.copies !== copies) return;
    if (!mix().sizes && m.picks.length === 1 && m.picks[0][0] !== st.sizeId) changeSize(m.picks[0][0]);
    st.qty = { [m.color]: Object.fromEntries(m.picks) };
    refreshChrome();
    renderQty({ force: true });
  }
  let qtyRedraw = false;
  let qtyPressAt = 0;
  if ($('qty-field')) $('qty-field').addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('.qty-in')) qtyPressAt = performance.now(); }, true);
  function renderQty({ force = false } = {}) {
    const box = $('qty-field');
    if (!box) return;
    // (While a quantity box is being typed in, drawing the boxes again would lose it and the next box
    // just tapped: they're drawn once the focus leaves them, QA 25 Nov. The price is kept up to date.
    // A new colour row asked for is drawn at once: force.)
    const typing = document.activeElement;
    // (Also just as a quantity box is pressed, before it has the focus: the words box losing the focus redrew the
    // table under the click and the number typed next was lost. QA 26 Nov.)
    const pressing = performance.now() - qtyPressAt < 600;
    if (!force && (pressing || (typing && typing.classList && typing.classList.contains('qty-in') && box.contains(typing)))) {
      qtyRedraw = true;
      if (pressing) setTimeout(redrawQtyIfLeft, 700);
      return;
    }
    qtyRedraw = false;
    const p = st.product;
    if (p.kind === 'book') {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    // A name list: every row is one piece (its size from a Size column if there is one).
    if (p.merge && st.mergeList) {
      const vc = mergeVariantCols();
      box.innerHTML = `<label>${esc(t('qty.title'))}</label><p class="muted small" style="margin:0;line-height:1.5">${esc(vc.size >= 0 ? t('qty.fromListSizes', { n: POD.num(mergeCount()) }) : plural('qty.fromList', mergeCount()))}</p>`;
      return;
    }
    const g = qtyGrid();
    // (No size picked yet: the one piece kept for the first size isn't shown under it, so no size looks chosen and a
    // number typed under another size is that size only. QA 25 Nov. Not for packs: there the first pack is shown as
    // chosen, so its box says 1, as the total does.)
    const unpickedOne = !st.sizePicked && mix().sizes && !packs() && qtyLines().length === 1 && qtyTotal() === 1;
    // (Packs of one family taken together on a product that doesn't mix sizes (a 10-pack and a single menu, from the
    // cart or the cheaper mix): the table shows that family's packs. Owner, 26 Nov.)
    const famMixed = !mix().sizes && new Set(qtyLines().map((l) => l.size)).size > 1;
    const sizes = mix().sizes ? p.sizes.filter((z) => canPick(z) || z.id === st.sizeId)
      : p.sizes.filter((z) => z.id === st.sizeId || (famMixed && samePrintPack(z.id) && (canPick(z) || Object.values(g).some((row) => row[z.id]))));
    const colors = p.colors.filter((c) => g[c.id]);
    // (#340 F7b, part 8; the coordinator's review: the black card is one row on its own, never beside another paper, so the select offers it on no paper and
    // offers no other paper while the paper is the black card: nothing to offer, no select.)
    const blackId0 = p.finishes && p.finishes.blackCard;
    const addPapers = finBlackCard() ? [] : p.colors.filter((c) => !g[c.id] && !c.soldOut && c.id !== blackId0);
    const total = qtyTotal();
    const cell = (c, z) => (blackOff(c.id, z) // (#340 F7b: on the black card a pack of fewer than 1,000 copies has no box: it says why, as the greyed chips do)
      ? `<span class="qty-out finish-grey" title="${esc(t('black.packWhy', { n: POD.num(glossCfg().fin.min) }))}" aria-label="${esc(t('black.packWhy', { n: POD.num(glossCfg().fin.min) }))}">—</span>`
      : comboOut(p, c.id, z.id) && !(g[c.id] && g[c.id][z.id])
      ? `<span class="qty-out" title="${esc(tEd('ed.soldOut'))}">—</span>`
      : `<input type="text" inputmode="numeric" maxlength="4" autocomplete="off" class="qty-in${POD.comboFew(p, c.id, z.id) ? ' is-few' : ''}" data-qc="${c.id}" data-qz="${z.id}" value="${unpickedOne ? '' : (g[c.id] && g[c.id][z.id]) || ''}" placeholder="0" aria-label="${esc(`${tr(c.name)} ${tr(z.label)}`)}"${POD.comboFew(p, c.id, z.id) ? ` title="${esc(t('fewLeftCombo', { colour: tr(c.name), size: tr(z.label), n: POD.num(POD.comboFew(p, c.id, z.id)) }))}"` : ''}>`);
    const simple = !mix().sizes && !mix().colors && !famMixed;
    // (Its line says how many: "type how many under it" pointed at boxes the counter doesn't have. Tester 1, 26 Nov.)
    // One colour in one size (the usual single piece): a − / + counter, with the size-and-colour table one tap away
    // (the table of zeros under the sizes read as a second size question: owner's go 26 Nov, editor redesign stage 1;
    // on computers too since the owner's go of 26 Nov, UX item 7). A bigger order and packs keep the table.
    const lines = qtyLines();
    if ((mix().sizes || mix().colors) && !packs() && !st.qtyGridOpen && lines.length === 1) {
      const n = lines[0].qty;
      box.innerHTML = `
        <div class="qty-row">
          <label id="qty-label">${esc(t('qty.title'))}</label>
          <div class="qty-step" dir="ltr" role="group" aria-labelledby="qty-label">
            <button type="button" class="btn btn-sm" data-qstep="-1" aria-label="${esc(t('props.less'))}" ${n <= 1 ? 'disabled' : ''}>${ICON.minus}</button>
            <span class="qty-n" aria-live="polite">${esc(POD.num(n))}</span>
            <button type="button" class="btn btn-sm" data-qstep="1" aria-label="${esc(t('props.more'))}" ${n >= 1000 ? 'disabled' : ''}>${ICON.plus}</button>
          </div>
        </div>
        ${MOBILE.matches ? '' : `<p class="small qty-sum">${esc(qtyTotalText(n))}</p>`}
        <button type="button" class="qty-more" data-qgrid="open">${ICON.plus}<span>${esc(t(!mix().sizes ? 'qty.moreColours' : mix().colors ? 'qty.moreSizesColours' : 'qty.moreSizes'))}</span></button>`;
      return;
    }
    box.innerHTML = `
      <label>${esc(t('qty.title'))}</label>
      ${simple ? `
        <div class="qty-step">
          <button type="button" class="btn btn-sm" data-qstep="-1" aria-label="−">−</button>
          ${cell(p.colors.find((c) => c.id === st.colorId), p.sizes.find((z) => z.id === st.sizeId))}
          <button type="button" class="btn btn-sm" data-qstep="1" aria-label="+">+</button>
        </div>` : `
        <div class="qty-grid-wrap"><table class="qty-grid${packs() && sizes.length > 4 ? ' qty-many' : ''}">
          <thead><tr><th></th>${sizes.map((z) => `<th>${esc(tr(z.label))}</th>`).join('')}${colors.length > 1 ? '<th></th>' : ''}</tr></thead>
          <tbody>${colors.map((c) => `<tr>
            <th${colors.length === 1 ? ` title="${esc(tr(c.name))}"` : ''}><span class="qty-sw" style="background:${esc(c.hex)}"></span>${colors.length === 1 ? `<span class="visually-hidden">${esc(tr(c.name))}</span>` : esc(tr(c.name))}</th>
            ${sizes.map((z) => `<td>${cell(c, z)}</td>`).join('')}
            ${colors.length > 1 ? `<td><button type="button" class="qty-x" data-qdel="${c.id}" aria-label="${esc(t('qty.removeColour', { c: tr(c.name) }))}">×</button></td>` : ''}
          </tr>`).join('')}</tbody>
        </table></div>
        ${mix().colors && addPapers.length ? `<select class="qty-add" id="qty-add"><option value="">${esc(t('qty.addColour'))}</option>${addPapers.map((c) => `<option value="${c.id}">${esc(tr(c.name))}</option>`).join('')}</select>` : ''}`}
      <p class="small qty-sum">${esc(qtySumText())}</p>
      ${sameMoreHtml()}
      ${total > 1 ? `<p class="muted small" style="margin:2px 0 0;line-height:1.5">${esc(t(packs() ? 'qty.helpPacks' : mix().sizes || mix().colors ? 'qty.help' : 'qty.helpSame'))}</p>` : ''}`;
  }
  function redrawQtyIfLeft() {
    const box = $('qty-field');
    if (!qtyRedraw || !box || box.contains(document.activeElement)) return;
    qtyRedraw = false;
    renderQty();
  }
  /** Packs: no more than MAX_COPIES copies of the design online; the box just typed is lowered to fit, and that is said. */
  const MAX_COPIES = 10000; // (owner, 26 Nov; more on WhatsApp. The server says the same.)
  function capCopies(g, c, z) {
    if (!packs() || !g[c]) return false;
    const k = (id) => { const sz = st.product.sizes.find((x) => x.id === id); return sz && sz.copies > 0 ? sz.copies : 1; };
    let total = 0;
    for (const row of Object.values(g)) for (const [zz, n] of Object.entries(row || {})) total += (Number(n) || 0) * k(zz);
    if (total <= MAX_COPIES) return false;
    const others = total - (g[c][z] || 0) * k(z);
    g[c][z] = Math.max(0, Math.floor((MAX_COPIES - others) / k(z)));
    toast(t('qty.maxCopies', { n: POD.num(MAX_COPIES) }), 'error');
    const box = $('qty-field') && $('qty-field').querySelector(`.qty-in[data-qc="${CSS.escape(c)}"][data-qz="${CSS.escape(z)}"]`);
    if (box) box.value = g[c][z] ? String(g[c][z]) : '';
    return true;
  }
  if ($('qty-field')) {
    const setCell = (c, z, v) => {
      // No size picked yet: the one piece kept for the first size isn't the customer's. A number typed under another
      // size is that size only, and that size is the one picked (an S nobody chose was ordered too: QA 25 Nov).
      // (Packs show their 1 under the first pack, so it stays as shown.)
      const unpicked = !st.sizePicked && mix().sizes && !packs() && qtyLines().length === 1 && qtyTotal() === 1;
      if (blackOff(c, sizeById(z))) return; // (#340 F7b: never a pack the black card does not take, however it got to the box)
      const g = qtyGrid();
      if (unpicked && !(c === st.colorId && z === st.sizeId) && g[st.colorId]) delete g[st.colorId][st.sizeId];
      g[c] ||= {};
      // (Typed in Arabic or Persian digits too: a number box would drop those.)
      // (A decimal mark is read as one: "2.5" is 2, not 25 with the mark dropped. QA 26 Nov.)
      const n = latinNumber(v || '').replace(/-/g, '');
      const asked = Math.floor(Number(n) || 0);
      g[c][z] = Math.max(0, Math.min(1000, asked));
      if (/[.٫,]/.test(String(v || ''))) {
        const box = $('qty-field') && $('qty-field').querySelector(`.qty-in[data-qc="${CSS.escape(c)}"][data-qz="${CSS.escape(z)}"]`);
        if (box) box.value = g[c][z] ? String(Math.min(1000, asked)) : '';
      }
      // (More than 1,000 in one box: said, with the number put back to 1,000, not changed silently. QA 26 Nov.)
      if (asked > 1000) {
        toast(t('qty.max', { n: POD.num(1000) }), 'error');
        const box = $('qty-field') && $('qty-field').querySelector(`.qty-in[data-qc="${CSS.escape(c)}"][data-qz="${CSS.escape(z)}"]`);
        if (box) box.value = '1000';
      }
      capCopies(g, c, z);
      // Only a few left of this colour and size: no more than there are (the cart would refuse it).
      const few = POD.comboFew(st.product, c, z);
      if (few && g[c][z] > few) {
        g[c][z] = few;
        const colour = st.product.colors.find((x) => x.id === c);
        const size = st.product.sizes.find((x) => x.id === z);
        toast(t('fewLeftCombo', { colour: colour ? tr(colour.name) : c, size: size ? tr(size.label) : z, n: POD.num(few) }), 'error');
        const box = $('qty-field') && $('qty-field').querySelector(`.qty-in[data-qc="${CSS.escape(c)}"][data-qz="${CSS.escape(z)}"]`);
        if (box) box.value = String(few);
      }
      // At least one piece: clearing the last box puts 1 back.
      if (!Object.values(g).some((row) => Object.values(row).some((n) => n > 0))) g[c][z] = 1;
      st.qty = g;
      st.sizePicked = true; // typed per size
      if (unpicked && z !== st.sizeId && g[c][z] > 0 && !(g[st.colorId] && g[st.colorId][st.sizeId])) {
        changeSize(z);
        renderOptions();
      }
      // Packs: the one pack left in the boxes is the pack shown as chosen above (its chip lights up, and a tap on
      // another chip moves it). The 25-card chip lit over a 10-card order saved the 25 pack with 10 cards. QA 25 Nov.
      const only = qtyLines();
      if (packs() && only.length === 1 && only[0].color === st.colorId && only[0].size !== st.sizeId) {
        changeSize(only[0].size);
        renderOptions();
      }
    };
    // (#340 F4: a box is changed live while it is typed in, so the quantity as it was when the box was entered is kept for the gate that
    // asks, once, when the number is finished (lowering under the finishes' minimum with finishes placed).)
    let qtyEdit = null;
    // (Taken again at every box entered: a box left without a change fires no 'change', and a kept older value would let a later
    // lowering through without the question if the copies had changed by a tap in between. Review of F4.)
    $('qty-field').addEventListener('focusin', (e) => { if (glossCfg() && e.target.closest && e.target.closest('.qty-in')) qtyEdit = { copies: finCopies(), snap: finQtySnap() }; });
    $('qty-field').addEventListener('change', async (e) => {
      const i = e.target.closest('.qty-in');
      if (i) {
        setCell(i.dataset.qc, i.dataset.qz, i.value);
        // The 1 put back in the last box is shown there once the customer has finished with it (0, "abc" or nothing
        // stayed showing while the order was 1 piece. Tester 2, 26 Nov).
        const kept = Number((st.qty[i.dataset.qc] || {})[i.dataset.qz]) || 0;
        if (kept > 0 && !(Math.floor(Number(latinNumber(i.value || '').replace(/-/g, '')) || 0) > 0)) i.value = String(kept);
        const edit = qtyEdit;
        qtyEdit = null;
        if (edit && finNeedsAsk(finCopies(), edit.copies) && !(await beforeCopiesChange(finCopies(), { from: edit.copies, snap: edit.snap }))) {
          await finRestoreQty(edit.snap); // («Keep {n}»: nothing changes)
          return;
        }
        // (After the tap that moved the focus has landed: a box being typed in is then never drawn
        // again under the finger; the boxes are drawn once the focus leaves them.)
        setTimeout(() => {
          const was = JSON.stringify(st.qty);
          packSwitch();
          refreshChrome();
          if (JSON.stringify(st.qty) !== was) {
            // Moved to bigger packs: the boxes show it now, the keyboard on the box that holds them.
            qtyRedraw = false;
            const box = $('qty-field');
            if (box && box.contains(document.activeElement)) document.activeElement.blur();
            renderQty();
          } else redrawQtyIfLeft();
        }, 0);
      }
      if (e.target.id === 'qty-add' && e.target.value) {
        const g = qtyGrid();
        // (No size picked yet: the new colour's row starts empty, no piece under a size nobody chose. QA 25 Nov.)
        g[e.target.value] = !st.sizePicked && mix().sizes ? {} : { [st.sizeId]: 1 };
        st.qty = g;
        refreshChrome();
        // (Drawn now, with the new colour's row: it was waiting for a quantity box to lose its focus, QA 25 Nov.)
        renderQty({ force: true });
      }
    });
    $('qty-field').addEventListener('focusout', () => setTimeout(redrawQtyIfLeft, 0));
    // Turned between phone and computer width: counter or table.
    MOBILE.addEventListener('change', () => renderQty({ force: true }));
    $('qty-field').addEventListener('input', (e) => {
      const i = e.target.closest('.qty-in');
      if (!i) return;
      setCell(i.dataset.qc, i.dataset.qz, i.value);
      refreshPrice();
      const sum = $('qty-field').querySelector('.qty-sum');
      if (sum) sum.textContent = qtySumText();
      paintSame();
    });
    $('qty-field').addEventListener('click', async (e) => {
      const same = e.target.closest('[data-qsame]');
      if (same) { takeSame(Number(same.dataset.qsame)); return; }
      if (e.target.closest('[data-qgrid]')) {
        st.qtyGridOpen = true;
        renderQty({ force: true });
        const first = $('qty-field').querySelector('.qty-in');
        if (first) first.scrollIntoView({ block: 'nearest' });
        return;
      }
      const step = e.target.closest('[data-qstep]');
      if (step) {
        const g = qtyGrid();
        const now = (g[st.colorId] && g[st.colorId][st.sizeId]) || 0;
        {
          const zz = sizeById(st.sizeId);
          const nextQ = Math.max(1, Math.min(1000, now + Number(step.dataset.qstep)));
          const nextCopies = counted(zz) ? nextQ * zz.copies : finCopies();
          if (finNeedsAsk(nextCopies) && !(await finGate(nextCopies))) return; // (#340 F4)
        }
        st.qty = { [st.colorId]: { [st.sizeId]: Math.max(1, Math.min(1000, now + Number(step.dataset.qstep))) } };
        capCopies(st.qty, st.colorId, st.sizeId);
        if (!st.qty[st.colorId][st.sizeId]) st.qty[st.colorId][st.sizeId] = 1;
        packSwitch();
        refreshChrome();
        renderQty();
      }
      const del = e.target.closest('[data-qdel]');
      if (del) {
        {
          const lost = copiesIn(qtyLines().filter((l) => l.color === del.dataset.qdel));
          if (finNeedsAsk(finCopies() - lost) && !(await finGate(finCopies() - lost))) return; // (#340 F4)
        }
        const g = qtyGrid();
        delete g[del.dataset.qdel];
        st.qty = g;
        refreshChrome();
        renderQty();
        // The colour shown was the one taken out: the product shows a colour still ordered (QA 26 Nov).
        const left = Object.keys(g).find((c) => Object.values(g[c] || {}).some((n) => n > 0));
        if (del.dataset.qdel === st.colorId && left) {
          const sw = $('swatches').querySelector(`[data-color="${CSS.escape(left)}"]`);
          if (sw) sw.click();
        }
      }
    });
  }

  // ---------- Name lists (variable data) ----------
  // The customer uploads a spreadsheet (first row: column titles) and puts
  // fields such as {Name} into texts. Every row prints one copy with its own
  // values. Long values shrink to fit the width set for that text.
  const FIELD_RE = /\{([^{}\n]{1,60})\}/g;
  const fieldsOf = (s) => [...String(s || '').matchAll(FIELD_RE)].map((m) => m[1].trim());
  const srcText = (o) => (o.__mergeSrc != null ? o.__mergeSrc : o.text);
  const isFieldText = (o) => isText(o) && fieldsOf(srcText(o)).length > 0;
  const mergeObjects = () => canvas.getObjects().filter(isFieldText);
  /** Sides with at least one field (the side on screen is read from the canvas). */
  function fieldSides() {
    return designedSides().filter((s) => (s.id === st.side ? mergeObjects().length > 0 : (st.designs[s.id] || []).some((o) => o && /text/i.test(o.type) && fieldsOf(o.text).length)));
  }
  const mergeCount = () => (st.mergeList ? st.mergeList.rows.length : 0);
  // A Size / Colour column gives each row its own size and colour (team kits), as on the server.
  const looseTxt = (v) => String(v == null ? '' : v).toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s\-–—_.()]+/g, '');
  function mergeVariantCols() {
    const cols = (st.mergeList && st.mergeList.columns) || [];
    const find = (titles) => cols.findIndex((c) => titles.includes(looseTxt(c)));
    const size = find(['size', 'sizes', 'مقاس', 'المقاس', 'المقاسات', 'مقاسات']);
    const color = find(['color', 'colour', 'لون', 'اللون']);
    return { size: mix().sizes ? size : -1, color: mix().colors ? color : -1 };
  }
  function matchSizeId(v) {
    const x = looseTxt(v);
    if (!x) return null;
    const p = st.product;
    const z = p.sizes.find((sz) => [sz.id, sz.label.en, sz.label.ar].some((y) => looseTxt(y) === x))
      || p.sizes.find((sz) => [sz.label.en, sz.label.ar].some((y) => looseTxt(y).startsWith(x) && x.length >= 2));
    return z ? z.id : null;
  }
  function matchColorId(v) {
    const x = looseTxt(v);
    const c = x && st.product.colors.find((co) => [co.id, co.name.en, co.name.ar].some((y) => looseTxt(y) === x));
    return c ? c.id : null;
  }
  /** The size of row i (its Size column, else the size chosen above). */
  const mergeRowSize = (i) => {
    const vc = mergeVariantCols();
    return (vc.size >= 0 && st.mergeList && matchSizeId(st.mergeList.rows[i][vc.size])) || st.sizeId;
  };
  /** Rows whose size or colour isn't one of the product's. */
  function mergeBadVariants() {
    const vc = mergeVariantCols();
    const bad = [];
    if (!st.mergeList) return bad;
    st.mergeList.rows.forEach((r, i) => {
      // A blank cell takes the size / colour chosen above (as the server does).
      const filled = (k) => String(r[k] || '').trim() !== '';
      if ((vc.size >= 0 && filled(vc.size) && !matchSizeId(r[vc.size])) || (vc.color >= 0 && filled(vc.color) && !matchColorId(r[vc.color]))) bad.push(i);
    });
    return bad;
  }
  const rowValues = (i) => {
    const L = st.mergeList;
    const r = (L && L.rows[i]) || [];
    return Object.fromEntries(L ? L.columns.map((c, k) => [c.trim(), r[k] || '']) : []);
  };
  const fillFields = (src, vals) => String(src).replace(FIELD_RE, (m, k) => (Object.hasOwn(vals, k.trim()) ? vals[k.trim()] : m));
  /** How wide the longest value may get: a share of the safe area (set per text). */
  const fitWidth = (o) => (o.mergeFit || 0.9) * rects().safe.w;
  const anchorX = (o) => (o.textAlign === 'left' ? 'left' : o.textAlign === 'right' ? 'right' : 'center');

  /** Show one row's values in a field text; returns how much the text had to shrink (1 = not at all). */
  function applyRow(o, vals) {
    if (o.__mergeSrc == null) {
      o.__mergeSrc = o.text;
      o.__mergeSize = o.fontSize;
      o.__mergeStyles = o.styles;
      o.__mergeLeft = o.left;
      o.__mergeTop = o.top;
      o.__mergeAnchor = o.translateToOriginPoint(o.getCenterPoint(), anchorX(o), 'center');
    }
    o.set({ text: fillFields(o.__mergeSrc, vals), fontSize: o.__mergeSize, styles: {} });
    const maxW = fitWidth(o);
    const w = o.width * Math.abs(o.scaleX || 1);
    let k = 1;
    if (w > maxW && w > 0) {
      k = maxW / w;
      o.set('fontSize', o.__mergeSize * k);
    }
    o.setPositionByOrigin(o.__mergeAnchor, anchorX(o), 'center');
    o.setCoords();
    return k;
  }
  function restoreFields(objs = canvas.getObjects()) {
    for (const o of objs) {
      if (o.__mergeSrc == null) continue;
      o.set({ text: o.__mergeSrc, fontSize: o.__mergeSize, styles: o.__mergeStyles || {}, left: o.__mergeLeft, top: o.__mergeTop });
      o.setCoords();
      ['__mergeSrc', '__mergeSize', '__mergeStyles', '__mergeLeft', '__mergeTop', '__mergeAnchor'].forEach((k) => delete o[k]);
    }
  }
  /** Download every letter used in the list, in the fonts of the field texts (Arabic too). */
  const mergeFontsDone = new Set();
  async function mergeFonts(objs) {
    if (!document.fonts || !st.mergeList) return;
    const sample = [...new Set(st.mergeList.rows.flat().join(''))].join('').slice(0, 4000) || 'Aa';
    let loaded = false;
    await Promise.all(objs.map(async (o) => {
      const key = `${o.fontFamily}|${o.fontWeight}|${o.fontStyle}|${st.mergeList.rows.length}|${sample.length}`;
      if (mergeFontsDone.has(key)) return;
      mergeFontsDone.add(key);
      await D.ensureFont(o.fontFamily, o.fontWeight, o.fontStyle);
      await document.fonts.load(`${o.fontStyle || 'normal'} ${o.fontWeight || 'normal'} 40px "${o.fontFamily}"`, sample).catch(() => {});
      loaded = true;
    }));
    if (loaded) objs.forEach((o) => { fabric.util.clearFabricFontCache(o.fontFamily); o.initDimensions && o.initDimensions(); });
  }

  // Preview: the canvas shows a row's real values (editing is paused meanwhile).
  async function showMergeRow(i) {
    if (!st.mergeList) return;
    const n = mergeCount();
    st.mergeRow = ((i % n) + n) % n;
    const objs = mergeObjects();
    await mergeFonts(objs);
    if (!st.mergePreview) {
      canvas.discardActiveObject();
      st.mergePreview = true;
      for (const o of canvas.getObjects()) {
        o.__mergeLock = { selectable: o.selectable, evented: o.evented };
        o.set({ selectable: false, evented: false });
      }
    }
    const vals = rowValues(st.mergeRow);
    objs.forEach((o) => applyRow(o, vals));
    canvas.requestRenderAll();
    renderMerge();
  }
  function endMergePreview() {
    if (!st.mergePreview) return;
    restoreFields();
    for (const o of canvas.getObjects()) {
      if (o.__mergeLock) o.set(o.__mergeLock);
      delete o.__mergeLock;
    }
    st.mergePreview = false;
    canvas.requestRenderAll();
    commit();
    renderMerge();
  }

  /** Rows whose values had to shrink a lot to fit (worth checking) and rows with empty fields. */
  function mergeReport() {
    const out = { small: [], empty: [] };
    const L = st.mergeList;
    if (!L) return out;
    const objs = mergeObjects();
    if (!objs.length) return out;
    const used = [...new Set(objs.flatMap((o) => fieldsOf(srcText(o))))];
    const wasPreview = st.mergePreview;
    const keep = wasPreview ? rowValues(st.mergeRow) : null;
    for (let i = 0; i < L.rows.length; i++) {
      const vals = rowValues(i);
      if (used.some((f) => Object.hasOwn(vals, f) && !String(vals[f]).trim())) out.empty.push(i);
      const k = Math.min(...objs.map((o) => applyRow(o, vals)));
      if (k < 0.7) out.small.push(i);
    }
    if (wasPreview) objs.forEach((o) => applyRow(o, keep));
    else restoreFields(objs);
    return out;
  }

  const rowList = (rows) => rows.slice(0, 12).map((i) => `<button class="link-btn" data-merge-row="${i}">${esc(POD.num(i + 1))}</button>`).join(', ') + (rows.length > 12 ? ` …` : '');
  function renderMerge() {
    const sec = $('sec-merge');
    if (!sec) return;
    sec.hidden = !st.product.merge;
    if ($('tool-names')) $('tool-names').hidden = !st.product.merge;
    if (!st.product.merge) return;
    const L = st.mergeList;
    const body = $('merge-body');
    if (!L) {
      body.innerHTML = `
        <div class="grid-2">
          <button class="btn btn-primary btn-sm" data-merge="upload">${esc(t('merge.upload'))}</button>
          <button class="btn btn-sm" data-merge="example">${esc(t('merge.example'))}</button>
        </div>
        ${mergeObjects().length ? `<p class="small merge-warn">${esc(t('merge.needList'))}</p>` : ''}`;
      return;
    }
    const objs = mergeObjects();
    const sel = active();
    const fieldSel = sel && isFieldText(sel) ? sel : null;
    const rep = st.mergePreview || !objs.length ? null : mergeReport();
    const row = st.mergeRow || 0;
    const first = L.columns[0];
    const label = (i) => String(L.rows[i][0] || '').slice(0, 40) || t('merge.emptyValue');
    body.innerHTML = `
      <div class="merge-sum">
        <span><strong>${esc(POD.plural('merge.count', L.rows.length))}</strong>${esc(POD.sep ? POD.sep() : ' · ')}${esc(L.fileName || '')}</span>
        <button class="btn btn-sm" data-merge="remove">${esc(t('merge.remove'))}</button>
      </div>
      ${L.truncated ? `<p class="small merge-warn">${esc(t('merge.truncated', { n: POD.num(L.total), max: POD.num(L.rows.length) }))}</p>` : ''}
      <div class="field">
        <label>${esc(t('merge.insert'))}</label>
        <div class="chips">${L.columns.map((c, i) => `<button class="chip" data-merge-field="${i}">{${esc(c)}}</button>`).join('')}</div>
        <p class="muted small" style="margin:6px 0 0;line-height:1.5">${esc(t('merge.insertHelp', { field: `{${first}}` }))}</p>
      </div>
      ${objs.length ? `
      <div class="field">
        <label>${esc(t('merge.preview'))}</label>
        <div class="merge-nav">
          <button class="btn btn-sm" data-merge="prev" aria-label="${esc(t('merge.prev'))}">‹</button>
          <button class="btn btn-sm ${st.mergePreview ? 'active' : ''}" data-merge="toggle">${esc(st.mergePreview ? t('merge.row', { i: POD.num(row + 1), n: POD.num(L.rows.length), v: label(row) }) : t('merge.showNames'))}</button>
          <button class="btn btn-sm" data-merge="next" aria-label="${esc(t('merge.next'))}">›</button>
        </div>
        ${st.mergePreview ? `<button class="btn btn-sm btn-block" style="margin-top:6px" data-merge="end">${esc(t('merge.backToEdit'))}</button>` : ''}
      </div>` : `<p class="small merge-warn">${esc(t('merge.addField', { field: `{${first}}` }))}</p>`}
      ${fieldSel && !st.mergePreview ? `
      <div class="field">
        <label for="merge-fit">${esc(t('merge.fit'))} <span class="muted" id="merge-fit-val">${esc(POD.num(Math.round((fieldSel.mergeFit || 0.9) * 100)))}%</span></label>
        <input type="range" id="merge-fit" min="20" max="100" step="5" value="${Math.round((fieldSel.mergeFit || 0.9) * 100)}">
        <p class="muted small" style="margin:4px 0 0;line-height:1.5">${esc(t('merge.fitHelp'))}</p>
      </div>` : ''}
      ${mergeBadVariants().length ? `<p class="small merge-warn">${esc(plural('merge.badVariant', mergeBadVariants().length, { sizes: st.product.sizes.map((z) => tr(z.label)).join(POD.lang === 'ar' ? '، ' : ', ') }))} ${rowList(mergeBadVariants())}</p>` : ''}
      ${rep && rep.small.length ? `<p class="small merge-warn">${esc(plural('merge.small', rep.small.length))} ${rowList(rep.small)}</p>` : ''}
      ${rep && rep.empty.length ? `<p class="small merge-warn">${esc(plural('merge.empty', rep.empty.length))} ${rowList(rep.empty)}</p>` : ''}
      <p class="muted small" style="margin:8px 0 0">${esc(t(few(L.rows.length) ? 'merge.priceNoteFew' : 'merge.priceNote', { n: POD.num(L.rows.length) }))}</p>`;
  }

  async function uploadMergeFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) throw new Error(t('merge.tooBig'));
    busy(true, t('merge.reading'));
    try {
      const res = await netFetch('/api/merge/parse', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'x-lang': POD.lang }, body: file });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('merge.readFailed'));
      endMergePreview();
      st.mergeList = { columns: data.columns, rows: data.rows, total: data.total, truncated: data.truncated, fileName: file.name.slice(0, 80) };
      st.mergeRow = 0;
      restoreBlanks();
      mergeFontsDone.clear();
      // A design without fields yet: start one with the first column, ready to style.
      if (!mergeObjects().length && !designedSides().some((s) => s.id !== st.side && fieldSides().some((x) => x.id === s.id))) await addFieldText(0);
      refreshChrome();
      toast(plural('merge.loaded', data.rows.length), 'success');
    } finally {
      busy(false);
    }
  }
  /** A template's sample details not changed by the customer go back to their blanks ({Name}…) for the name list. */
  function restoreBlanks() {
    const back = (o) => o && typeof o.fieldSrc === 'string' && D.withSamples && o.text === D.withSamples(o.fieldSrc);
    let changed = false;
    for (const o of canvas.getObjects()) {
      if (!isText(o) || !back(o)) continue;
      o.set({ text: o.fieldSrc, fieldSrc: undefined, placeholder: undefined });
      o.setCoords();
      changed = true;
    }
    for (const s of allSides()) {
      if (s.id === st.side || !Array.isArray(st.designs[s.id])) continue;
      st.designs[s.id] = st.designs[s.id].map((o) => (back(o) ? { ...o, text: o.fieldSrc, fieldSrc: undefined } : o));
    }
    if (changed) { canvas.requestRenderAll(); commit(); }
  }
  async function addFieldText(col) {
    const L = st.mergeList;
    const token = `{${L ? L.columns[col] : 'Name'}}`;
    const o = active();
    // Typing in a text: put the field where the cursor is.
    if (o && isText(o) && o.isEditing) {
      o.insertChars(token, null, o.selectionStart, o.selectionEnd);
      o.selectionStart = o.selectionEnd = o.selectionStart + token.length;
      canvas.requestRenderAll();
      commit();
      return;
    }
    // That field is already a text of its own on this side (added with the list): it is chosen, not stacked again on
    // the same spot, which printed the name twice on top of itself (QA 26 Nov).
    const there = canvas.getObjects().find((x) => isText(x) && String(srcText(x)).trim() === token);
    if (there) {
      canvas.setActiveObject(there);
      canvas.requestRenderAll();
      toast(tEd('ed.fieldThere', { field: token }));
      return;
    }
    const sample = L ? L.rows.map((r) => r[col]).find(Boolean) || '' : '';
    const arabic = D.ARABIC_RE.test(sample);
    const font = arabic ? 'Cairo' : 'Montserrat';
    await D.ensureFont(font, 'bold', 'normal');
    // The fields already on this side, in the order they were added (before this one).
    const fields = canvas.getObjects().filter((x) => isText(x) && /\{[^{}\n]+\}/.test(String(srcText(x))));
    const obj = new fabric.IText(token, {
      name: token,
      fontFamily: font,
      fontWeight: 'bold',
      fontSize: Math.round(area().w * 0.09),
      direction: arabic ? 'rtl' : 'ltr',
      fill: inkFor(surfaceHex()),
      textAlign: 'center',
      mergeFit: 0.9,
    });
    // (The size of the last field, so a column of fields stays even: the sixth came out bigger than the five before
    // it, which had been made smaller to fit. QA on #115.)
    if (fields.length) {
      const last = fields[fields.length - 1];
      obj.set({ fontSize: Math.min(obj.fontSize, last.fontSize * Math.abs(last.scaleY || 1)) });
    }
    addObject(obj);
    // A second field goes a line under the last one (name, then title, then phone), not on top of it, which printed the
    // two over each other on every card (#115). When the next line would leave the print area (a fifth and sixth field
    // on a business card: company, city), the fields are made smaller and spaced again to fit, instead of starting
    // again over the first ones (QA, 1 Dec); when the customer has moved them about, the new one takes a free spot,
    // smaller if it has to.
    if (fields.length) {
      // (Inside the safe zone, the green line: text past it is flagged «قريب أوي من الحافة».)
      const a = rects().safe.w > 0 ? rects().safe : area();
      const gap = Math.round(a.h * 0.03);
      const box = (x) => { x.setCoords(); return x.getBoundingRect(true, true); };
      const mid = (b) => b.left + b.width / 2;
      const moveTo = (x, top, cx) => { const b = box(x); x.set({ top: x.top + (top - b.top), left: x.left + (cx - mid(b)) }); x.setCoords(); };
      const last = box(fields[fields.length - 1]);
      const nb = box(obj);
      const under = last.top + last.height + gap;
      const column = fields.every((f) => Math.abs(mid(box(f)) - mid(last)) < 2);
      if (under + nb.height <= a.y + a.h) moveTo(obj, under, mid(last));
      else if (column) {
        // The column, top to bottom, then the new one, made smaller together so all fit, spaced a line apart.
        const all = [...fields].sort((p, q) => box(p).top - box(q).top).concat(obj);
        const tall = () => all.reduce((m, x) => m + box(x).height, 0) + gap * (all.length - 1);
        // (A text's height doesn't shrink exactly with its size: measured again until the column is inside.)
        for (let n = 0; n < 4 && tall() > a.h; n++) {
          const k = (a.h - gap * (all.length - 1)) / (tall() - gap * (all.length - 1)) - 0.01;
          all.forEach((x) => x.set({ fontSize: Math.max(4, x.fontSize * k) }));
        }
        let y = Math.max(a.y, Math.min(box(all[0]).top, a.y + a.h - tall()));
        for (const x of all) { moveTo(x, y, mid(last)); y += box(x).height + gap; }
      } else {
        // A free spot down the print area, at its size, else smaller; else above the first, as before.
        const taken = fields.map(box);
        const clear = (t, h) => taken.every((b) => t + h + gap / 2 <= b.top || t >= b.top + b.height + gap / 2);
        const size0 = obj.fontSize;
        let done = false;
        for (const k of [1, 0.8, 0.65, 0.5]) {
          obj.set({ fontSize: size0 * k });
          const h = box(obj).height;
          for (let t = a.y; t + h <= a.y + a.h && !done; t += Math.max(2, gap / 2)) if (clear(t, h)) { moveTo(obj, t, mid(last)); done = true; }
          if (done) break;
        }
        if (!done) {
          obj.set({ fontSize: size0 });
          const first = taken.reduce((m, b) => (b.top < m.top ? b : m), taken[0]);
          moveTo(obj, Math.max(a.y, first.top - gap - box(obj).height), mid(last));
        }
      }
      canvas.requestRenderAll();
    }
    commit();
  }
  function downloadExample() {
    const ar = POD.lang === 'ar';
    const pid = st.product.id;
    // An example that fits the product: cards with contact details, team kits with numbers and sizes.
    const rows = pid === 'bizcards' || pid === 'idcards'
      ? (ar
        ? [['الاسم', 'الوظيفة', 'الموبايل', 'الإيميل'], ['أحمد علي', 'مدير المبيعات', '01012345678', 'ahmed@example.com'], ['منى حسن', 'مهندسة', '01198765432', 'mona@example.com'], ['Omar Khaled', 'Designer', '01255511122', 'omar@example.com']]
        : [['Name', 'Position', 'Phone', 'Email'], ['Ahmed Ali', 'Sales Manager', '01012345678', 'ahmed@example.com'], ['Mona Hassan', 'Engineer', '01198765432', 'mona@example.com'], ['عمر خالد', 'مصمم', '01255511122', 'omar@example.com']])
      : st.product.category === 'apparel'
        ? (ar ? [['الاسم', 'الرقم', 'المقاس'], ['أحمد', '10', 'L'], ['منى', '7', 'M'], ['Omar', '9', 'XL']] : [['Name', 'Number', 'Size'], ['Ahmed', '10', 'L'], ['Mona', '7', 'M'], ['عمر', '9', 'XL']])
        : ar
          ? [['الاسم', 'الوظيفة'], ['أحمد علي', 'مدير'], ['منى حسن', 'مهندسة'], ['Omar Khaled', 'Designer']]
          : [['Name', 'Title'], ['Ahmed Ali', 'Manager'], ['Mona Hassan', 'Engineer'], ['عمر خالد', 'مصمم']];
    // The design's own fields ({الاسم}, {Name}…): the example has exactly those columns, so it works as it is
    // (a bilingual card uses both Arabic and English fields).
    const used = [...new Set([...mergeObjects().flatMap((o) => fieldsOf(srcText(o))), ...Object.entries(st.designs || {}).filter(([id]) => id !== st.side).flatMap(([, list]) => (list || []).filter((o) => o && /text/i.test(o.type)).flatMap((o) => fieldsOf(o.text)))])];
    if (used.length) {
      const samples = new Map();
      rows[0].forEach((h, i) => samples.set(h, rows.slice(1).map((r) => r[i])));
      const EN = { Name: ['Ahmed Ali', 'Mona Hassan', 'Omar Khaled'], Position: ['Sales Manager', 'Engineer', 'Designer'], Title: ['Manager', 'Engineer', 'Designer'], Phone: ['01012345678', '01198765432', '01255511122'], Email: ['ahmed@example.com', 'mona@example.com', 'omar@example.com'], Number: ['10', '7', '9'], Size: ['L', 'M', 'XL'] };
      const AR = { 'الاسم': ['أحمد علي', 'منى حسن', 'عمر خالد'], 'الوظيفة': ['مدير المبيعات', 'مهندسة', 'مصمم'], 'الموبايل': EN.Phone, 'الإيميل': EN.Email, 'الرقم': EN.Number, 'المقاس': EN.Size };
      // A bilingual design (Arabic and English fields): each field gets names in its own language on every row.
      const bilingual = used.some((f) => D.ARABIC_RE.test(f)) && used.some((f) => /[A-Za-z]/.test(f) && !D.ARABIC_RE.test(f));
      const sample = (f) => (bilingual && (AR[f] || EN[f])) || samples.get(f) || EN[f] || AR[f] || [`${f} 1`, `${f} 2`, `${f} 3`];
      rows.length = 0;
      rows.push(used, ...[0, 1, 2].map((i) => used.map((f) => sample(f)[i] || '')));
      // A size column for team kits even when the design doesn't show the size.
      if (st.product.category === 'apparel' && !used.some((f) => ['Size', 'المقاس'].includes(f))) {
        rows[0].push(ar ? 'المقاس' : 'Size');
        // Sizes this product really has (kids garments have their own).
        const zs = st.product.sizes.map((z) => tr(z.label));
        [0, 1, 2].forEach((i) => rows[i + 1].push(zs[Math.min(i + Math.floor(zs.length / 3), zs.length - 1)] || zs[0] || ''));
      }
    }
    const csv = '﻿' + rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: ar ? 'قائمة-الأسماء.csv' : 'names.csv' });
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  /** Open the name-list section (toolbar button, or ?names=1 from the product page). */
  function openNames() {
    if (!$('sec-merge') || $('sec-merge').hidden) return;
    closeFlyouts();
    if (MOBILE.matches) {
      canvas.discardActiveObject();
      setSheet('product');
    }
    requestAnimationFrame(() => {
      const sec = $('sec-merge');
      revealInPanel(sec);
      sec.classList.remove('flash');
      void sec.offsetWidth;
      sec.classList.add('flash');
    });
  }
  if ($('tool-names')) $('tool-names').addEventListener('click', openNames);
  if ($('sec-merge')) {
    $('merge-body').addEventListener('click', serial(async (e) => {
      const rowBtn = e.target.closest('[data-merge-row]');
      if (rowBtn) return showMergeRow(Number(rowBtn.dataset.mergeRow));
      const f = e.target.closest('[data-merge-field]');
      if (f) {
        if (st.mergePreview) endMergePreview();
        return addFieldText(Number(f.dataset.mergeField));
      }
      const b = e.target.closest('[data-merge]');
      if (!b) return;
      const act = b.dataset.merge;
      if (act === 'upload') $('merge-file').click();
      else if (act === 'example') downloadExample();
      else if (act === 'remove') {
        endMergePreview();
        st.mergeList = null;
        refreshChrome();
      } else if (act === 'toggle') {
        if (st.mergePreview) endMergePreview();
        else await showMergeRow(st.mergeRow || 0);
      } else if (act === 'prev') await showMergeRow((st.mergeRow || 0) - 1);
      else if (act === 'next') await showMergeRow((st.mergeRow || 0) + 1);
      else if (act === 'end') endMergePreview();
    }));
    $('merge-file').addEventListener('change', serial(async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      await uploadMergeFile(file);
    }));
    $('merge-body').addEventListener('input', (e) => {
      if (e.target.id !== 'merge-fit') return;
      const o = active();
      if (!o || !isFieldText(o)) return;
      o.set('mergeFit', Number(e.target.value) / 100);
      $('merge-fit-val').textContent = `${POD.num(Number(e.target.value))}%`;
      scheduleCommit();
    });
    $('merge-body').addEventListener('change', (e) => { if (e.target.id === 'merge-fit') renderMerge(); });
  }

  /**
   * Print files for a side with fields (on screen): the background without the
   * field texts (and anything lying over them), and one transparent picture
   * per row of just that part, all the same size, cropped to `box` (print pixels).
   */
  async function exportMergeSide(side, onProgress) {
    const { bleed, u } = rects(side.id);
    const mult = Math.min(TARGET_DPI / u, Math.sqrt(MAX_PRINT_PIXELS / (bleed.w * bleed.h)), MAX_PRINT_SIDE / Math.max(bleed.w, bleed.h));
    // The same size as the side's print file (exportPrint rounds): the server checks they match exactly.
    const W = Math.round(bleed.w * mult);
    const H = Math.round(bleed.h * mult);
    const objs = canvas.getObjects().filter((o) => o.name !== '__cropper' && o.visible !== false);
    const fields = objs.filter(isFieldText);
    await mergeFonts(fields);
    const n = mergeCount();
    // 1. Where the field texts can reach over every row.
    const union = (a, r) => (a ? { l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.left + r.width), b: Math.max(a.b, r.top + r.height) } : { l: r.left, t: r.top, r: r.left + r.width, b: r.top + r.height });
    let R = null;
    for (let i = 0; i < n; i++) {
      const vals = rowValues(i);
      for (const o of fields) {
        applyRow(o, vals);
        R = union(R, o.getBoundingRect(true, true));
      }
    }
    // 2. Objects above the lowest field text that overlap that area go with the texts (so layers stay in order).
    const low = Math.min(...fields.map((o) => objs.indexOf(o)));
    const front = new Set(fields);
    for (let again = true; again;) {
      again = false;
      for (const o of objs.slice(low)) {
        if (front.has(o)) continue;
        const r = o.getBoundingRect(true, true);
        if (r.left < R.r && r.left + r.width > R.l && r.top < R.b && r.top + r.height > R.t) {
          front.add(o);
          R = union(R, r);
          again = true;
        }
      }
    }
    // 3. The box in print pixels (inside the print file).
    const pad = 2;
    const x = Math.max(0, Math.floor((R.l - bleed.x) * mult) - pad);
    const y = Math.max(0, Math.floor((R.t - bleed.y) * mult) - pad);
    const box = { x, y, w: Math.max(1, Math.min(W, Math.ceil((R.r - bleed.x) * mult) + pad) - x), h: Math.max(1, Math.min(H, Math.ceil((R.b - bleed.y) * mult) + pad) - y) };
    const exact = (el, w, h) => {
      if (el.width === w && el.height === h) return el;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(el, 0, 0);
      return c;
    };
    // 4. The background: everything except the front set.
    restoreFields(fields);
    front.forEach((o) => { o.__mergeVis = o.visible; o.visible = false; });
    let base;
    try {
      base = await canvasBlob(exact(withArtworkOnly(() => canvas.toCanvasElement(mult, { left: bleed.x, top: bleed.y, width: (W + 0.5) / mult, height: (H + 0.5) / mult })), W, H));
    } finally {
      front.forEach((o) => { o.visible = o.__mergeVis !== false; delete o.__mergeVis; });
    }
    // 5. One picture per row: only the front set, cropped to the box.
    const others = objs.filter((o) => !front.has(o));
    others.forEach((o) => { o.__mergeVis = o.visible; o.visible = false; });
    const pics = [];
    try {
      const region = { left: bleed.x + box.x / mult, top: bleed.y + box.y / mult, width: (box.w + 0.5) / mult, height: (box.h + 0.5) / mult };
      for (let i = 0; i < n; i++) {
        const vals = rowValues(i);
        fields.forEach((o) => applyRow(o, vals));
        const el = withArtworkOnly(() => canvas.toCanvasElement(mult, region));
        pics.push(await canvasBlob(exact(el, box.w, box.h)));
        if (onProgress && (i % 10 === 9 || i === n - 1)) onProgress(i + 1, n);
      }
    } finally {
      others.forEach((o) => { o.visible = o.__mergeVis !== false; delete o.__mergeVis; });
      restoreFields(fields);
      canvas.requestRenderAll();
    }
    return { base, bin: new Blob(pics, { type: 'application/octet-stream' }), box };
  }

  // ---------- Export & add to cart ----------
  /** Run fn with the canvas showing only the artwork (no product, guides or on-screen clipping). */
  function withArtworkOnly(fn, clip = null) {
    const objs = canvas.getObjects();
    const clips = objs.map((o) => o.clipPath);
    const bg = canvas.backgroundImage;
    const ov = canvas.overlayImage;
    const vt = canvas.viewportTransform.slice();
    const limits = [fabric.perfLimitSizeTotal, fabric.maxCacheSideLimit];
    fabric.perfLimitSizeTotal = 64e6; // full resolution for any object that still caches
    fabric.maxCacheSideLimit = 8192;
    st.exporting = true;
    canvas.backgroundImage = null;
    canvas.overlayImage = null;
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    objs.forEach((o) => { o.clipPath = clip ? clipRect(clip) : null; o.dirty = true; });
    // Raised gloss (#306): a gloss-only shape prints nothing. Every print file, merge picture, SVG and preview goes through here, so
    // it is hidden here, once, and given back in `finally` (never saved invisible).
    const unhide = hideGlossOnly(objs);
    const plainBack = finPlainAll(objs); // (#340 part 7: a foil text prints plain, as the screen shows it; its saved style is kept)
    try {
      return fn();
    } finally {
      plainBack();
      unhide();
      objs.forEach((o, i) => { o.clipPath = clips[i]; o.dirty = true; });
      canvas.backgroundImage = bg;
      canvas.overlayImage = ov;
      canvas.setViewportTransform(vt);
      [fabric.perfLimitSizeTotal, fabric.maxCacheSideLimit] = limits;
      st.exporting = false;
    }
  }
  const canvasBlob = (el, type = 'image/png') => new Promise((resolve, reject) => el.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), type));

  /** Transparent print file: artwork + bleed at up to 300 DPI. */
  function exactSize(el, w, h) {
    if (!w || !h || (el.width === w && el.height === h)) return el;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(el, 0, 0, w, h);
    return out;
  }
  function exportPrint(side) {
    const { bleed, u, b } = rects(side.id);
    const mult = Math.min(TARGET_DPI / u, Math.sqrt(MAX_PRINT_PIXELS / (bleed.w * bleed.h)), MAX_PRINT_SIDE / Math.max(bleed.w, bleed.h));
    // The browser drops the fraction of width × scale, which can leave the file a pixel short of its
    // physical size × DPI: draw it again at the exact size (a change of well under 0.1%).
    const box = st.pattern ? rects(side.id).trim : bleed;
    const el = exactSize(st.pattern ? exportTile(mult) : withArtworkOnly(() => canvas.toCanvasElement(mult, { left: bleed.x, top: bleed.y, width: bleed.w, height: bleed.h })), Math.round(box.w * mult), Math.round(box.h * mult));
    // Canvas prints: the band round the front becomes the chosen edge (mirror, white, black).
    if (st.product.model && st.product.model.type === 'canvas') POD.canvasEdges(el, b * mult, st.colorId);
    return canvasBlob(el);
  }
  // ---------- Fabric patterns ----------
  /**
   * The seamless tile: the artwork in the tile, plus what crosses its edges
   * drawn again where the neighbouring tiles put it (for this repeat).
   */
  function exportTile(mult) {
    const r = rects().trim;
    const offs = POD.wrapOffsets(st.pattern ? st.pattern.repeat : 'mirror', r.w, r.h);
    return withArtworkOnly(() => {
      const base = canvas.toCanvasElement(mult, { left: r.x, top: r.y, width: r.w, height: r.h });
      const boxes = canvas.getObjects().map((o) => o.getBoundingRect(true, true));
      const ctx = base.getContext('2d');
      for (const [ox, oy] of offs) {
        const g = { x: r.x - ox, y: r.y - oy };
        if (!boxes.some((b) => b.left < g.x + r.w && b.left + b.width > g.x && b.top < g.y + r.h && b.top + b.height > g.y)) continue;
        ctx.drawImage(canvas.toCanvasElement(mult, { left: g.x, top: g.y, width: r.w, height: r.h }), 0, 0, base.width, base.height);
      }
      return base;
    }, null);
  }
  /** The product picture (bed, curtains, fabric roll) covered with the repeated tile, `width` pixels wide. */
  async function patternScene(tile, width) {
    const sc = st.product.pattern.scene;
    const k = width / W;
    const out = document.createElement('canvas');
    out.width = Math.round(W * k);
    out.height = Math.round(H * k);
    const ctx = out.getContext('2d');
    const [bg, ov] = await Promise.all([loadHtmlImage(POD.mockupUrl(sc, color().hex)), sc.overlay ? loadHtmlImage(POD.mockupUrl(sc, color().hex, 'overlay')) : null]);
    ctx.drawImage(bg, 0, 0, out.width, out.height);
    const f = sc.fill;
    const cm = POD.fabricCm(st.product, st.sizeId);
    const tw = (f.w * k * st.pattern.tileCm) / cm[0];
    POD.drawPattern(ctx, tile, { repeat: st.pattern.repeat, tw, th: tw, x: f.x * k, y: f.y * k, w: f.w * k, h: f.h * k });
    if (ov) ctx.drawImage(ov, 0, 0, out.width, out.height);
    return out;
  }
  const patternTile = (px) => exportTile(px / rects().trim.w);
  /** The small "how it repeats" picture in the options panel. */
  let patTimer = null;
  let patToken = 0;
  function schedulePatternPreview(delay = 400) {
    if (!st.pattern) return;
    clearTimeout(patTimer);
    patTimer = setTimeout(async () => {
      const my = ++patToken;
      try {
        const scene = await patternScene(patternTile(240), 600);
        if (my !== patToken || !st.pattern) return;
        const cv = $('pat-preview');
        cv.width = scene.width;
        cv.height = scene.height;
        cv.getContext('2d').drawImage(scene, 0, 0);
      } catch (e) { /* the picture is only a help */ }
    }, delay);
  }

  /** Product mockup with the trimmed design, for the cart, order page and print queue. */
  function exportPreview() {
    // Fabric: the product covered with the pattern (not the single tile).
    if (st.pattern) return patternScene(patternTile(360), 600).then((cv) => canvasBlob(cv));
    // The whole mockup at 1.2x, without the on-screen garment-size view.
    const z = canvas.width / W;
    const vt = canvas.viewportTransform.slice();
    st.exporting = true;
    const r = rects().trim;
    const objs = canvas.getObjects();
    const clips = objs.map((o) => o.clipPath);
    objs.forEach((o) => { o.clipPath = clipRect(r); o.dirty = true; });
    canvas.setViewportTransform([z, 0, 0, z, 0, 0]);
    // (#340 F7a: the black card has no print, so its cart picture is the card with its finishes drawn in their looks, as the screen shows them;
    // every other picture keeps the print only.)
    const looks = finBlackCard() && glossHere() ? glossShown(objs) : [];
    const unhide = hideGlossOnly(objs); // (#306: this picture does not go through withArtworkOnly; a gloss-only shape prints nothing)
    const plainBack = finPlainAll(objs); // (#340 part 7: a foil text is plain here too, as on screen and in the print file)
    try {
      const pic = canvas.toCanvasElement(1.2 / z);
      if (looks.length) {
        const c = pic.getContext('2d');
        c.save();
        c.scale(1.2 / z, 1.2 / z);
        glossPaintList(c, looks, canvas.viewportTransform, false);
        c.restore();
      }
      return canvasBlob(pic);
    } finally {
      plainBack();
      unhide();
      canvas.setViewportTransform(vt);
      objs.forEach((o, i) => { o.clipPath = clips[i]; o.dirty = true; });
      st.exporting = false;
    }
  }
  /** Vector SVG of the artwork at its physical size, with the fonts embedded. */
  async function exportSvg(baseSideDef) {
    const side = sideDef(baseSideDef.id); // this size's physical inches
    const { bleed, b, u } = rects(side.id);
    const wIn = +(bleed.w / u).toFixed(4);
    const hIn = +(bleed.h / u).toFixed(4);
    fabric.Text.prototype.svgUnitsPerInch = u;
    let svg = withArtworkOnly(() => canvas.toSVG({ viewBox: { x: bleed.x, y: bleed.y, width: bleed.w, height: bleed.h }, width: `${wIn}in`, height: `${hIn}in` }));
    // Photos are blob: URLs while editing; embed them so the file works anywhere.
    const blobs = [...new Set(svg.match(/blob:[^"']+/g) || [])];
    for (const url of blobs) {
      if (!inlined.has(url)) inlined.set(url, toDataUrl(url));
      svg = svg.split(url).join(await inlined.get(url).catch(() => ''));
    }
    // (And the site's own design pictures: uploaded ready designs.)
    if (D.inlineSvgImages) svg = await D.inlineSvgImages(svg);
    const fonts = await window.POD_FX.fontFaceCss(canvas.getObjects());
    const note = `<!-- ebda3 artwork: ${side.printWidthIn} x ${side.printHeightIn} in${b ? ` + ${side.bleedIn} in bleed each side` : ''}. sRGB. -->`;
    return svg.replace(/<defs>/, `${note}<defs><style>${fonts}</style>`);
  }
  /** Design layer only, in mockup coordinates, for the live previews. */
  function exportDesignLayer(scale, clip = rects().trim) {
    return withArtworkOnly(() => canvas.toCanvasElement(scale, { left: 0, top: 0, width: W, height: H }), clip);
  }

  // ---------- Photo quality boost ----------
  function boostScale(o) {
    const el = o._originalElement || o.getElement();
    const long = Math.max(el.naturalWidth || el.width, el.naturalHeight || el.height) || 1;
    const dpi = imageDpi(o);
    return Math.max(1, Math.min(4, 4000 / long, Math.max(1.5, 300 / Math.max(1, dpi))));
  }
  function boostBox(o) {
    const dpi = imageDpi(o);
    const k = boostScale(o);
    const text = o.boosted ? t('boost.already') : dpi < 300 && k > 1.05 ? t('boost.textLow', { dpi, to: Math.round(dpi * k) }) : t('boost.textOk');
    return `<div class="field boost-box"><p>${esc(text)}</p>
      <button class="btn btn-sm btn-block ${o.boosted ? '' : 'btn-primary'}" data-act="boost" ${o.boosted ? 'disabled' : ''}>${esc(t('boost.button'))}</button></div>`;
  }
  /** Enlarge and sharpen the photo on the server, keeping its size, crop, shape and filters. */
  async function boostImage(o) {
    if (!o || o.type !== 'image' || o.boosted) return;
    const k0 = boostScale(o);
    busy(true, t('boost.working'));
    try {
      const blob = await (await fetch(o.getSrc())).blob();
      const type = /^image\/(png|jpeg|webp)$/.test(blob.type) ? blob.type : 'image/png';
      const res = await netFetch('/api/enhance', { method: 'POST', headers: { 'Content-Type': type, 'x-scale': k0.toFixed(3), 'x-lang': POD.lang }, body: blob });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))).error) || t('msg.badImage'));
      const k = Number(res.headers.get('X-Scale')) || k0;
      const url = URL.createObjectURL(await res.blob());
      const keep = { cropX: (o.cropX || 0) * k, cropY: (o.cropY || 0) * k, width: o.width * k, height: o.height * k, scaleX: o.scaleX / k, scaleY: o.scaleY / k };
      await new Promise((resolve) => o.setSrc(url, resolve));
      o.set({ ...keep, boosted: true });
      if (o.filters && o.filters.length) o.applyFilters();
      o.setCoords();
      o.dirty = true;
      canvas.requestRenderAll();
      commit();
      renderProps();
      scheduleCheck();
      toast(t('boost.done', { dpi: imageDpi(o) }));
    } finally {
      busy(false);
    }
  }

  // ---------- AI help ----------
  const aiState = { tab: 'slogan', tone: 'funny', lang: POD.lang === 'en' ? 'en' : 'ar', style: 'modern', slogans: [], logos: [], busy: false };
  document.querySelectorAll('[data-ai-pick="lang"] .chip').forEach((c) => c.classList.toggle('active', c.dataset.v === aiState.lang));
  // The AI tool only shows once the shop has switched AI help on.
  const aiTool = document.querySelector('.tool[data-flyout="ai"]');
  aiTool.hidden = true;
  POD.api('/api/ai/status').then((r) => {
    st.aiOn = Boolean(r.enabled);
    aiTool.hidden = !r.enabled || tools().ai === false;
    $('ai-off').hidden = r.enabled;
    $('ai-on').hidden = !r.enabled;
  }).catch(() => { $('ai-off').hidden = false; $('ai-on').hidden = true; });
  $('flyout-ai').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-ai-tab]');
    if (tab) {
      aiState.tab = tab.dataset.aiTab;
      document.querySelectorAll('[data-ai-tab]').forEach((b) => b.classList.toggle('active', b === tab));
      $('ai-slogan-form').hidden = aiState.tab !== 'slogan';
      $('ai-logo-form').hidden = aiState.tab !== 'logo';
      renderAiResults();
      return;
    }
    const chip = e.target.closest('[data-ai-pick] .chip');
    if (chip) {
      const box = chip.parentElement;
      aiState[box.dataset.aiPick] = chip.dataset.v;
      box.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    }
  });
  function aiSpinner() {
    $('ai-results').innerHTML = `<div class="ai-spinner"><div class="spinner"></div>${esc(t('ai.working'))}</div>`;
  }
  async function renderAiResults() {
    const box = $('ai-results');
    if (aiState.tab === 'slogan') {
      box.innerHTML = aiState.slogans.length
        ? `<p class="ai-note">${esc(t('ai.tapToAdd'))}</p><div class="ai-results">${aiState.slogans.map((sl, i) => `<button type="button" class="ai-slogan" data-slogan="${i}" dir="auto" style="font-family:'${esc(sl.font)}'">${esc(sl.text)}</button>`).join('')}</div><p class="ai-note">${esc(t('ai.notice'))}</p>`
        : '';
      aiState.slogans.forEach((sl) => D.ensureFont(sl.font));
      return;
    }
    if (!aiState.logos.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<p class="ai-note">${esc(t('ai.tapLogo'))}</p><div class="ai-logos">${aiState.logos.map((l, i) => `<button type="button" class="ai-logo" data-logo="${i}"><img alt="" data-logo-thumb="${i}"><small dir="auto">${esc(l.name.ar)}</small></button>`).join('')}</div><p class="ai-note">${esc(t('ai.notice'))}</p>`;
    const bg = surfaceHex();
    for (let i = 0; i < aiState.logos.length; i++) {
      const img = box.querySelector(`[data-logo-thumb="${i}"]`);
      if (img) img.src = await D.templateThumb(aiState.logos[i], bg);
    }
  }
  function showAiLeft(n) {
    $('ai-left').textContent = Number.isFinite(n) ? (POD.plural ? POD.plural('ai.left', n) : t('ai.left', { n })) : '';
  }
  async function aiRequest(url, body) {
    if (aiState.busy) return null;
    aiState.busy = true;
    aiSpinner();
    try {
      const r = await POD.api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      showAiLeft(r.left);
      return r;
    } catch (err) {
      $('ai-results').innerHTML = '';
      toast(err.message, 'error');
      return null;
    } finally {
      aiState.busy = false;
    }
  }
  $('ai-slogan-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await aiRequest('/api/ai/slogans', { about: $('ai-about').value, tone: aiState.tone, lang: aiState.lang });
    if (!r) return;
    aiState.slogans = r.slogans || [];
    $('ai-slogan-go').textContent = t('ai.again');
    renderAiResults();
  });
  $('ai-logo-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('ai-name').value.trim();
    if (!name) { $('ai-name').focus(); return toast(t('ai.namePh'), 'error'); }
    const r = await aiRequest('/api/ai/logos', { name, tagline: $('ai-tagline').value, style: aiState.style, garment: surfaceHex() });
    if (!r) return;
    const stamp = Date.now();
    aiState.logos = (r.logos || []).map((l, i) => ({ id: `ai-${stamp}-${i}`, name: { en: l.title, ar: l.title }, items: l.items }));
    $('ai-logo-go').textContent = t('ai.again');
    renderAiResults();
  });
  $('ai-results').addEventListener('click', serial(async (e) => {
    const sb = e.target.closest('[data-slogan]');
    if (sb) {
      const sl = aiState.slogans[Number(sb.dataset.slogan)];
      if (!sl) return;
      await D.ensureFont(sl.font, 'normal');
      const arabic = D.ARABIC_RE.test(sl.text);
      addObject(new fabric.IText(sl.text, {
        name: 'Text', fontFamily: sl.font, fontSize: Math.round(area().w * 0.12), fill: inkFor(surfaceHex()),
        direction: arabic ? 'rtl' : 'ltr', textAlign: 'center', paintFirst: 'stroke',
      }));
      closeFlyouts();
      return;
    }
    const lb = e.target.closest('[data-logo]');
    if (lb) {
      const tpl = aiState.logos[Number(lb.dataset.logo)];
      if (tpl) await addTemplate(tpl, '', { add: true }); // (a logo is added to the design, never replaces it)
    }
  }));

  // ---------- Share a design (friends approve or suggest changes) ----------
  const hashStr = (str) => {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };
  const shareKey = () => 'pod-share:' + st.product.id;
  function designSignature() {
    const designs = {};
    for (const sd of allSides()) designs[sd.id] = sd.id === st.side ? serialize() : (st.designs[sd.id] || []);
    return hashStr(JSON.stringify([designs, st.colorId, st.sizeId, st.offsets, st.options || {}]));
  }
  function readLastShare() {
    try { return JSON.parse(localStorage.getItem(shareKey()) || 'null'); } catch (e) { return null; }
  }
  const shareUrl = (id) => `${location.origin}/s/${id}`;
  function renderShareReplies(share) {
    const fb = (share && share.feedback) || [];
    $('share-dialog-replies').innerHTML = fb.length
      ? fb.slice().reverse().map((f) => `<li class="${f.vote === 'up' ? 'up' : 'change'}"><strong>${f.vote === 'up' ? '👍 ' + esc(t('share.approved')) : '✏️ ' + esc(t('share.wantsChange'))}</strong>${f.comment ? `<p dir="auto">${esc(f.comment)}</p>` : ''}${f.name ? `<span class="muted small"><bdi>${esc(f.name)}</bdi></span>` : ''}</li>`).join('')
      : `<li class="muted small">${esc(t('share.noReplies'))}</li>`;
  }
  function openShareDialog(share) {
    st.share = share;
    const url = shareUrl(share.id);
    $('share-url').value = url;
    $('share-wa').href = 'https://wa.me/?text=' + encodeURIComponent(t('share.message', { url }));
    $('share-native').hidden = !navigator.share;
    renderShareReplies(share);
    $('view-share').hidden = true;
    $('opinion-share').hidden = false;
    showShareBox();
  }
  // ---------- View-only link: flip through the pages / see the sides, no replies (owner's decision, 26 Nov) ----------
  // The link's own key is kept with the design (its draft, its cart item, the account's cart): every save sends the
  // latest pages to the same link.
  const VIEW_ID_RE = /^[A-Za-z0-9_-]{12}$/;
  const VIEW_KEY_RE = /^[A-Za-z0-9_-]{32}$/;
  const viewable = () => st.product.kind !== 'book' && (Boolean(st.product.paged) || st.product.sides.length >= 2);
  const viewOk = (v) => Boolean(v) && VIEW_ID_RE.test(v.id || '') && VIEW_KEY_RE.test(v.key || '');
  const viewUrl = (v) => `${location.origin}/view?id=${v.id}`;
  /** A picture (a canvas, or a Blob) as a JPEG on white, at most `max` px on its longer side. */
  async function jpegOf(source, max = 1400) {
    const pic = source instanceof Blob ? await createImageBitmap(source) : source;
    const k = Math.min(1, max / Math.max(pic.width, pic.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(pic.width * k));
    c.height = Math.max(1, Math.round(pic.height * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(pic, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  }
  /** The pages as the person with the link sees them: a booklet's every page as printed (blank ones plain paper), or each designed side on the product. */
  async function viewPages() {
    const original = st.side;
    const out = [];
    canvas.discardActiveObject();
    const prevZoom = st.zoom;
    if (st.zoom !== 1) setZoom(1);
    const wasPreview = st.preview;
    if (wasPreview) togglePreview();
    try {
      if (st.product.paged) {
        for (const sd of activeSides()) {
          const has = shownOn(sd.id) > 0;
          if (has && sd.id !== st.side) await showSide(sd.id);
          const r = rects(sd.id).trim;
          const k = 2;
          const pg = document.createElement('canvas');
          pg.width = Math.round(r.w * k);
          pg.height = Math.round(r.h * k);
          const ctx = pg.getContext('2d');
          ctx.fillStyle = color().hex;
          ctx.fillRect(0, 0, pg.width, pg.height);
          if (has) ctx.drawImage(exportDesignLayer(k), r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, pg.width, pg.height);
          out.push({ side: sd.id, image: await jpegOf(pg) });
        }
      } else {
        for (const sd of st.product.sides) {
          if (!(shownOn(sd.id) > 0)) continue;
          if (sd.id !== st.side) await showSide(sd.id);
          out.push({ side: sd.id, image: await jpegOf(await exportPreview()) });
        }
      }
    } finally {
      if (st.side !== original) await showSide(original).catch(() => {});
      if (st.zoom !== prevZoom) setZoom(prevZoom);
      if (wasPreview && !st.preview) togglePreview();
      canvas.requestRenderAll();
    }
    return out;
  }
  /** Makes the link, or sends the latest pages to the one this design has. Returns st.view, or null when there is nothing to show. */
  // The robot check for a new link (owner, 26 Nov): invisible to people; its box (in the "Making the link…" cover) shows
  // only when Cloudflare wants a tick. Signed-in customers aren't asked by the shop.
  const linkCap = POD.captcha && $('link-cap') ? POD.captcha($('link-cap')) : null;
  async function linkToken() {
    if (!linkCap) return {};
    try {
      const tok = await linkCap.token();
      return tok ? { captchaToken: tok } : {};
    } catch (e) {
      if (e && e.code === 'captchaLoad') throw e; // said as that (tester 1, 26 Nov)
      return {};
    }
  }
  async function sendView() {
    if (!viewable() || !designedSides().length) return null;
    const pages = await viewPages();
    if (!pages.length) return null;
    const data = { productId: st.product.id, options: st.options || {}, pages };
    const body = JSON.stringify(data);
    if (viewOk(st.view)) {
      try {
        await POD.api('/api/views/' + encodeURIComponent(st.view.id), { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-view-key': st.view.key }, body });
        return st.view;
      } catch (e) {
        if (![403, 404, 410].includes(e.status)) throw e; // (gone, or made on another device: a new one below)
      }
    }
    const made = await POD.api('/api/views', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, ...(await linkToken()) }) }).finally(() => { if (linkCap) linkCap.reset(); });
    st.view = { id: made.id, key: made.key };
    return st.view;
  }
  /** After a save: the link (if this design has one) shows the latest version. Never stops the save. */
  async function refreshView() {
    if (!viewOk(st.view) || !viewable()) return;
    try {
      busy(true, t('viewShare.updating'));
      await sendView();
    } catch (e) { /* the link keeps the version before; the next save tries again */ } finally {
      busy(false);
    }
  }
  function openViewDialog(v) {
    const url = viewUrl(v);
    $('view-url').value = url;
    $('view-wa').href = 'https://wa.me/?text=' + encodeURIComponent(t('viewShare.message', { url }));
    $('view-mail').href = `mailto:?subject=${encodeURIComponent(t('viewShare.subject'))}&body=${encodeURIComponent(t('viewShare.message', { url }))}`;
    $('view-open').href = url;
    $('view-share').hidden = false;
    $('opinion-share').hidden = true;
    showShareBox();
  }
  /**
   * The share box (#244): Back on a phone and Escape close it and keep the customer in the editor; the keyboard starts
   * inside it (its copy button) and goes back to what opened it («Share») when it closes.
   */
  let shareStep = null;
  let shareOpener = null;
  function showShareBox() {
    const box = $('share-dialog');
    const was = !box.hidden;
    if (!was) {
      const active = document.activeElement;
      shareOpener = active && active !== document.body && !box.contains(active) ? active : null;
    }
    box.hidden = false;
    const copy = $('view-share').hidden ? $('share-copy') : $('view-copy');
    try { copy.focus({ preventScroll: true }); } catch (e) { /* not shown */ }
    if (was) return; // (one view to the other inside the open box: still one step)
    if (window.POD && POD.backStep) shareStep = POD.backStep(() => { shareStep = null; hideShareBox(); });
  }
  function hideShareBox() {
    const box = $('share-dialog');
    if (box.hidden) return;
    box.hidden = true;
    if (shareStep) { const done = shareStep; shareStep = null; done(); }
    // Back to «Share» (or the «⋯» button on a phone, whose sheet closed meanwhile).
    const to = [shareOpener, $('share-open'), $('ed-more')].find((b) => b && b.isConnected && b.offsetParent);
    shareOpener = null;
    if (to) try { to.focus({ preventScroll: true }); } catch (e) { /* gone */ }
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('share-dialog').hidden) { e.preventDefault(); hideShareBox(); } });
  $('view-copy').addEventListener('click', async () => {
    const input = $('view-url');
    try {
      await navigator.clipboard.writeText(input.value);
    } catch (e) {
      input.select();
      document.execCommand('copy');
    }
    toast(t('share.copied'));
  });
  $('view-ask').addEventListener('click', () => makeOpinionShare());

  $('share-open').addEventListener('click', serial(async () => {
    cancelCrop();
    commit();
    if (!designedSides().length) return toast(t('msg.addFirst'), 'error');
    if (!viewable()) return opinionShareNow();
    busy(true, t('viewShare.making'));
    try {
      const v = await sendView();
      if (!v) return toast(t('msg.addFirst'), 'error');
      // (Kept with the draft right away: the link follows this design's later saves.)
      if (draftMode) saveDraft({ quick: true });
      openViewDialog(v);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      busy(false);
    }
  }));
  /** The link where friends approve or suggest a change (a copy as it is now). */
  async function opinionShareNow() {
    const sides = designedSides();
    if (!sides.length) return toast(t('msg.addFirst'), 'error');
    $('view-share').hidden = true;
    $('opinion-share').hidden = false;
    const sig = designSignature();
    const last = readLastShare();
    if (last && last.sig === sig) {
      try {
        return openShareDialog(await POD.api('/api/shares/' + encodeURIComponent(last.id)));
      } catch (e) { /* expired or removed: make a new link */ }
    }
    canvas.discardActiveObject();
    const prevZoom = st.zoom;
    if (st.zoom !== 1) setZoom(1);
    const wasPreview = st.preview;
    if (wasPreview) togglePreview();
    const original = st.side;
    busy(true, t('share.creating'));
    try {
      const sidesPayload = {};
      const previews = {};
      for (const sd of sides) {
        await showSide(sd.id);
        // (Fabrics: the repeat style and tile size go with it, as with a design for the cart: QA 25 Nov.)
        sidesPayload[sd.id] = { objects: await inlineImages(st.designs[sd.id]), ...(st.offsets[sd.id] ? { offset: offsetOut(sd.id) } : {}), ...(st.pattern ? { pattern: { repeat: st.pattern.repeat, tileCm: st.pattern.tileCm } } : {}), area: xywh(baseArea(sd.id)) };
        previews[sd.id] = await toDataUrl(URL.createObjectURL(await exportPreview()));
      }
      await showSide(original);
      const share = await POD.api('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: st.product.id, color: st.colorId, size: st.sizeId, sizePicked: Boolean(st.sizePicked), options: st.options || {}, sides: sidesPayload, previews, ...(await linkToken()) }),
      });
      try { localStorage.setItem(shareKey(), JSON.stringify({ id: share.id, sig })); } catch (e) { /* private mode */ }
      openShareDialog(share);
    } catch (err) {
      await showSide(original).catch(() => {});
      toast(err.message, 'error');
    } finally {
      if (linkCap) linkCap.reset(); // (a token works once)
      busy(false);
      if (st.zoom !== prevZoom) setZoom(prevZoom);
      canvas.requestRenderAll();
    }
  }
  // (From the view-only window's button: one action at a time, as the others. Inside "Share" itself, called directly:
  // the queue would wait for itself.)
  const makeOpinionShare = serial(opinionShareNow);

  // ---------- «شوفه في مكانك» (#323 E11, V4): the live preview's private link («اعمل الكود», «انسخ رابط تصميمك») ----------
  // Management's yes (5 Dec 2026): on a computer the code card makes a private link to her design, and inside Instagram,
  // Facebook or TikTok «انسخ رابط تصميمك» makes the same link and copies it. It is the link «مشاركة» makes (POST /api/shares:
  // the same route, robot check for a guest, limits and messages); the phone opens /editor?share=<id>, gets a copy of the design,
  // and the window opens by itself (see=room). The size and the colour go in the address (E-Q3: fewer saves, fewer robot checks),
  // so only a change to the design itself needs a new link: the card goes back to «اعمل الكود» then (point 6).
  const roomLinkKey = () => 'pod-room-link:' + st.product.id;
  const ROOM_LINK_DAYS = 100; // (links are removed after 120 days: src/security.js; an older one is made again)
  /** The design without its colour and size (those travel in the address). */
  function roomSignature() {
    const designs = {};
    for (const sd of allSides()) designs[sd.id] = sd.id === st.side ? serialize() : (st.designs[sd.id] || []);
    return hashStr(JSON.stringify([st.product.id, designs, st.offsets, st.options || {}]));
  }
  /** The address the code or the copied link opens: the copy of her design, its size and colour, the window (see=room). */
  function roomLinkUrl(id, choice) {
    const q = new URLSearchParams({ share: id, size: choice.sizeId || st.sizeId, color: choice.colorId || st.colorId, see: 'room' });
    if (POD.lang === 'en') q.set('lang', 'en');
    return `${location.origin}/editor?${q}`;
  }
  // The robot check of these links shows in the code card or the sheet (the window covers the busy cover's own box).
  const roomCapBox = Object.assign(document.createElement('div'), { className: 'captcha-box' });
  const roomCap = POD.captcha && $('link-cap') ? POD.captcha(roomCapBox) : null;
  /** Runs fn after the editor's other steps (as serial() does) but hands its error back instead of a toast: the card shows it. */
  const queued = (fn) => new Promise((ok, no) => { chain = chain.then(() => fn().then(ok, no)); });
  const roomLink = {
    capBox: roomCapBox,
    /** The address of the link made for this very design, or null (none yet, the design changed, or it is too old). */
    made(choice) {
      let last = null;
      try { last = JSON.parse(localStorage.getItem(roomLinkKey()) || 'null'); } catch (e) { /* private mode */ }
      if (!last || !last.id || last.sig !== roomSignature() || !(Date.now() - (last.at || 0) < ROOM_LINK_DAYS * 864e5)) return null;
      return roomLinkUrl(last.id, choice);
    },
    /** Makes the link (or reuses the one made for this design). Returns its address. Throws with the words to show. */
    async make(choice) {
      const ready = roomLink.made(choice);
      if (ready) return ready;
      return queued(async () => {
        cancelCrop();
        commit();
        const sides = designedSides();
        if (!sides.length) throw new Error(t('msg.addFirst')); // (before any call to the server)
        const sig = roomSignature();
        const share = await saveShareCopy(sides, roomCap);
        try { localStorage.setItem(roomLinkKey(), JSON.stringify({ id: share.id, sig, at: Date.now() })); } catch (e) { /* private mode */ }
        return roomLinkUrl(share.id, choice);
      });
    },
  };
  /**
   * Saves a copy of the design as a private link, as «مشاركة» does (opinionShareNow above, the same steps and payload), for the
   * live preview's link. Takes the sides with a design and the robot check. Returns the share. Throws with the server's words.
   */
  async function saveShareCopy(sides, cap) {
    canvas.discardActiveObject();
    const prevZoom = st.zoom;
    if (st.zoom !== 1) setZoom(1);
    const wasPreview = st.preview;
    if (wasPreview) togglePreview();
    const original = st.side;
    try {
      const sidesPayload = {};
      const previews = {};
      for (const sd of sides) {
        await showSide(sd.id);
        sidesPayload[sd.id] = { objects: await inlineImages(st.designs[sd.id]), ...(st.offsets[sd.id] ? { offset: offsetOut(sd.id) } : {}), ...(st.pattern ? { pattern: { repeat: st.pattern.repeat, tileCm: st.pattern.tileCm } } : {}), area: xywh(baseArea(sd.id)) };
        previews[sd.id] = await toDataUrl(URL.createObjectURL(await exportPreview()));
      }
      await showSide(original);
      let token = {};
      if (cap) {
        const tok = await cap.token(); // (throws captcha.noLoad when Cloudflare's check cannot load)
        if (tok) token = { captchaToken: tok };
      }
      return await POD.api('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: st.product.id, color: st.colorId, size: st.sizeId, sizePicked: Boolean(st.sizePicked), options: st.options || {}, sides: sidesPayload, previews, ...token }),
      });
    } catch (err) {
      await showSide(original).catch(() => {});
      throw err;
    } finally {
      if (cap) cap.reset(); // (a token works once)
      if (wasPreview && !st.preview) togglePreview();
      if (st.zoom !== prevZoom) setZoom(prevZoom);
      canvas.requestRenderAll();
    }
  }
  /**
   * A size or colour chosen in the live preview window's choices row (#323 E1 point 5): it is the editor's own choice, with
   * everything a tap on the editor's chip or swatch does (price, quantities, the design redrawn). Returns the window's new data.
   */
  async function roomChoice(ask) {
    if (ask.colorId) await pickColour(ask.colorId); // (serial itself)
    if (ask.sizeId) await queued(() => pickSize(ask.sizeId));
    return queued(previewData);
  }
  /** Opened from the window's code or link (see=room): the size and colour she had, then the window by itself (E11 point 5). */
  async function roomArrive() {
    const colour = params.get('color');
    const size = params.get('size');
    const c = st.product.colors.find((x) => x.id === colour);
    if (c && c.id !== st.colorId && POD.colorOk(st.product, c)) await pickColour(c.id);
    const z = st.product.sizes.find((x) => x.id === size);
    if (z && sizeOk(st.product, st.colorId, z)) await queued(() => pickSize(z.id));
    if (!window.POD_PREVIEW || !window.POD_PREVIEW.roomButton || !(await window.POD_PREVIEW.roomButton(st.product, st.sizeId))) return; // (the switch is off, or not one of the six)
    // On «في أوضة», or on «ثلاثي الأبعاد» where the phone can show the camera view: she taps; it never opens by itself.
    const data = await queued(previewData);
    window.POD_PREVIEW.open({ ...data, ...roomData(), startTab: 'auto' });
  }
  $('share-close').addEventListener('click', hideShareBox);
  $('share-dialog').addEventListener('click', (e) => { if (e.target === $('share-dialog')) hideShareBox(); });
  $('share-copy').addEventListener('click', async () => {
    const input = $('share-url');
    try {
      await navigator.clipboard.writeText(input.value);
    } catch (e) {
      input.select();
      document.execCommand('copy');
    }
    toast(t('share.copied'));
  });
  $('share-native').addEventListener('click', () => {
    const url = $('share-url').value;
    navigator.share({ title: 'ebda3', text: t('share.message', { url: '' }).trim(), url }).catch(() => {});
  });
  $('share-refresh').addEventListener('click', async () => {
    if (!st.share) return;
    try { renderShareReplies(st.share = await POD.api('/api/shares/' + encodeURIComponent(st.share.id))); } catch (err) { toast(err.message, 'error'); }
  });

  // ---------- Saved design (draft) ----------
  let draftTimer = null;
  let draftSaving = Promise.resolve(true);
  let startingOver = false; // "Start a new design": nothing is saved while the page reloads
  /** Save the current design for this product in the browser (or forget it when empty). */
  let lastPreview = null; // the thumbnail of the last full save (reused by quick saves when leaving)
  const DRAFT_MS = 15000;
  /** The promise, or a refusal once `ms` have passed without an answer. */
  const inTime = (p, ms) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error('no answer in time')), ms))]);
  /** Why a save didn't finish, in the shop's log (browser errors go there too), to find what stops it on a customer's browser. */
  function reportSave(why) {
    try {
      const body = JSON.stringify({ page: location.pathname, msg: `draft not saved (${st.product ? st.product.id : '?'}): ${String(why).slice(0, 200)}` });
      if (!navigator.sendBeacon || !navigator.sendBeacon('/api/client-error', body)) fetch('/api/client-error', { method: 'POST', body, keepalive: true }).catch(() => {});
    } catch (e) { /* never in the way */ }
  }
  function saveDraft({ quick = false, force = false } = {}) {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!draftMode || st.exporting || startingOver) return draftSaving;
    // The customer's own saved design stays until this one is changed (then this one is saved instead).
    // Changed, it is saved as a design of its own: the saved one stays as it is (#109: it was written over).
    if (heldDraft) {
      if (!st.dirty && !force) return Promise.resolve('waiting');
      heldDraft = null;
      hideHeldBar();
      newDraftSlot();
    }
    if (untouched) {
      // (A colour, size or way of printing chosen is a change too: the customer's choice, kept.)
      const same = typeof untouched !== 'object' || (st.colorId === untouched.colorId && st.sizeId === untouched.sizeId && st.method === untouched.method);
      if (!st.dirty && !force && same) return Promise.resolve('waiting');
      untouched = false;
    }
    const designs = {};
    for (const s of keptSides()) designs[s.id] = s.id === st.side ? serialize() : (st.designs[s.id] || []);
    const empty = !Object.values(designs).some((o) => o.length);
    const productId = st.product.id;
    const key = draftKey;
    const meta = { productId, colorId: st.colorId, sizeId: st.sizeId, side: st.side, offsets: { ...st.offsets }, areas: placedAreas(), ...(st.pattern ? { pattern: { ...st.pattern } } : {}), method: st.method, options: st.options || {}, mergeList: st.mergeList || null, qty: st.qty || null, library: st.libraryId || null, libraryNames: st.libraryNames || null, openedColor: st.openedColor || null, sizePicked: Boolean(st.sizePicked), view: viewOk(st.view) ? st.view : null };
    let preview = null;
    if (!empty && !quick) {
      try {
        preview = exportPreview(); // a Blob promise for the products page thumbnail
      } catch (e) {
        preview = null;
      }
    }
    // Each save waits for the one before (a failed one doesn't stop it), and none waits for ever: a step that doesn't
    // finish in time counts as not saved (the customer is told), the step's name goes to the shop's log.
    draftSaving = draftSaving.catch(() => false).then(async () => {
      let step = 'start';
      try {
        if (empty) {
          step = 'remove';
          await inTime(POD.drafts.remove(key), DRAFT_MS);
          return true;
        }
        const inl = {};
        step = 'photos';
        for (const [id, objs] of Object.entries(designs)) inl[id] = await inTime(inlineImages(objs), DRAFT_MS);
        step = 'picture';
        const blob = preview ? await inTime(preview, DRAFT_MS).catch(() => null) : lastPreview;
        if (blob) lastPreview = blob;
        step = 'store';
        const ok = await inTime(POD.drafts.set(key, { ...meta, designs: inl, preview: blob, savedAt: new Date().toISOString() }), DRAFT_MS * 2);
        if (ok && !rescueWritten) try { localStorage.removeItem('pod-rescue:' + key); } catch (e) { /* private mode */ }
        if (!ok) reportSave('store refused');
        return ok;
      } catch (e) {
        reportSave(`${step}: ${(e && e.message) || e}`);
        return false;
      }
    });
    return draftSaving;
  }
  function scheduleDraft() {
    if (!draftMode) return;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { saveDraft().then((ok) => setSavedMark(ok === 'waiting' ? 'waiting' : ok ? 'saved' : 'failed')); }, 600);
  }
  /**
   * The mark beside the logo on phones: "Saved" once the design is kept on this device (it saves itself a moment
   * after each change). Not shown where nothing is kept as a draft (a cart item being changed, a shared design, the
   * shop's own edit) or before anything is designed.
   */
  function setSavedMark(state) {
    const mark = $('ed-saved');
    if (!mark) return;
    // (Not while an opened design waits for a first change: nothing of it is saved yet, #138.)
    const show = draftMode && !st.shopEdit && !st.revise && st.editingCartIndex === null && designedSides().length > 0 && state !== 'failed' && state !== 'waiting';
    mark.hidden = !show;
    if (show) $('ed-saved-text').textContent = t('ed.saved');
  }
  // Leaving right after a change: save it now (quickly, without a new thumbnail), not after the short wait,
  // and keep a small copy in localStorage at once (written before the page goes; the real save may not finish).
  let rescueWritten = false;
  function rescueCopy() {
    // Only unsaved changes (not after adding to the cart, saving or sending: st.dirty is cleared then).
    if (!draftMode || st.exporting || startingOver || !st.product || !st.dirty) return;
    try {
      const designs = {};
      for (const sd of keptSides()) designs[sd.id] = sd.id === st.side ? serialize() : (st.designs[sd.id] || []);
      if (!Object.values(designs).some((o) => o.length)) return;
      let acct = '';
      try { const v = localStorage.getItem('pod-acct'); acct = v && v !== '1' ? v : ''; } catch (e) { /* private mode */ }
      const json = JSON.stringify({ at: Date.now(), acct, productId: st.product.id, colorId: st.colorId, sizeId: st.sizeId, side: st.side, offsets: st.offsets, areas: placedAreas(), pattern: st.pattern || null, method: st.method, options: st.options || {}, qty: st.qty || null, library: st.libraryId || null, libraryNames: st.libraryNames || null, openedColor: st.openedColor || null, sizePicked: Boolean(st.sizePicked), designs });
      // Pictures live in the browser's memory only while the page is open: those designs rely on the real save.
      if (json.includes('"blob:') || json.length > 1500000) return;
      localStorage.setItem('pod-rescue:' + draftKey, json);
      rescueWritten = true;
    } catch (e) { console.warn('[draft] quick copy:', e.message); }
  }
  const leaving = () => {
    if (commitTimer) commit(); // typing that hasn't been taken in yet
    rescueCopy();
    if (draftTimer) saveDraft({ quick: true });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leaving(); else rescueWritten = false; });
  window.addEventListener('pagehide', leaving);
  // A link in the shop tapped right after a change: finish saving first, then go.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || !draftMode || !draftTimer || a.target === '_blank' || a.hasAttribute('download') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const to = new URL(a.href, location.href);
    if (to.origin !== location.origin) return;
    e.preventDefault();
    Promise.race([saveDraft({ quick: true }).then(() => POD.drafts.flush && POD.drafts.flush(draftKey)), new Promise((r) => setTimeout(r, 3000))])
      .finally(() => { location.href = to.href; });
  }, true);

  function busy(on, text) {
    $('busy').hidden = !on;
    if (text) $('busy-text').textContent = text;
  }

  /** Clothes with sizes, and the customer hasn't picked one yet (a name list carries its own sizes). */
  function needsSize() {
    const p = st.product;
    if (p.category !== 'apparel' || p.sizes.length < 2 || st.sizePicked || st.editingCartIndex !== null) return false;
    if (p.merge && st.mergeList) return false;
    return new Set(qtyLines().map((l) => l.size)).size < 2;
  }
  /** The dashboard's sign-in in this tab (the Review tab opens the editor with it). */
  function adminToken() {
    try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; }
  }
  /** The shop's edit: the note, then "to the customer" or "print without asking". Resolves { print, note } or null. */
  /**
   * What the print check found, asked in the shop's own sheet before the design goes on (QA #25): each point listed,
   * "Go back and fix" first, "Add to cart anyway" second. True to go on.
   */
  function askChecks(problems) {
    const box = $('check-ask');
    const kind = st.shopEdit ? '.shopEdit' : st.revise ? '.revise' : '';
    $('check-ask-title').textContent = t('checkAsk.title' + kind);
    $('check-ask-add').textContent = t('checkAsk.add' + kind);
    $('check-ask-list').innerHTML = problems.map((p) => `<li>${esc(String(p).replace(/^•\s*/, ''))}</li>`).join('');
    box.hidden = false;
    $('check-ask-fix').focus();
    return new Promise((resolve) => {
      const done = (v) => {
        box.hidden = true;
        box.removeEventListener('click', onClick);
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      const onClick = (e) => {
        if (e.target === box || e.target.closest('#check-ask-fix')) return done(false);
        if (e.target.closest('#check-ask-add')) done(true);
      };
      box.addEventListener('click', onClick);
      document.addEventListener('keydown', onKey);
    });
  }
  function askShopEdit() {
    const box = $('shop-edit-ask');
    if (!box) return Promise.resolve(null);
    const owner = Boolean(st.shopEdit && st.shopEdit.owner);
    $('shop-edit-help').textContent = t(owner ? 'shopEdit.help' : 'shopEdit.helpTeam');
    $('shop-edit-print').textContent = t(owner ? 'shopEdit.print' : 'shopEdit.printTeam');
    $('shop-edit-msg').hidden = true;
    box.hidden = false;
    // (The editing bar sat over the dialog's buttons on a phone with the keyboard open. QA 25 Nov.)
    const bar = $('shop-edit-bar');
    if (bar) bar.hidden = true;
    $('shop-edit-note').focus();
    return new Promise((resolve) => {
      const done = (v) => {
        box.hidden = true;
        if (bar) bar.hidden = false;
        box.removeEventListener('click', onClick);
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(null); };
      const onClick = (e) => {
        if (e.target === box || e.target.closest('#shop-edit-cancel')) return done(null);
        const send = e.target.closest('#shop-edit-send');
        const print = e.target.closest('#shop-edit-print');
        if (!send && !print) return;
        const note = $('shop-edit-note').value.trim();
        // (Invisible marks only are no note: the server says so too.)
        if (!/[\p{L}\p{N}\p{S}\p{P}]/u.test(note.replace(/[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2069\u3164\ufeff\uffa0]/g, ''))) {
          $('shop-edit-msg').textContent = t('shopEdit.noteNeeded');
          $('shop-edit-msg').hidden = false;
          $('shop-edit-note').focus();
          return;
        }
        if (print && owner && !confirm(t('shopEdit.printConfirm'))) return;
        done({ print: Boolean(print), note });
      };
      box.addEventListener('click', onClick);
      document.addEventListener('keydown', onKey);
    });
  }
  function askSize() {
    const box = $('size-ask');
    const lines = qtyLines();
    const n = lines.reduce((m, l) => m + l.qty, 0);
    $('size-ask-title').textContent = t('sizeAsk.title');
    $('size-ask-note').textContent = n > 1 ? t('sizeAsk.many', { n: POD.num(n) }) : t('sizeAsk.one');
    const p = st.product;
    const extras = p.category === 'apparel' && !p.sizes.some((x) => (x.surcharge || 0) < 0) ? p.sizes.filter((x) => x.surcharge > 0 && sizeOk(p, st.colorId, x)) : [];
    $('size-ask-chips').innerHTML = p.sizes.filter((z) => sizeOk(p, st.colorId, z)).map((z) => `<button type="button" class="chip" data-ask-size="${esc(z.id)}" aria-pressed="false">${esc(tr(z.label))}${!extras.includes(z) && POD.sizeNote(p, z) ? ` <span style="opacity:.7">${esc(POD.sizeNote(p, z))}</span>` : ''}</button>`).join('');
    $('size-ask-extra').textContent = extras.map((x) => t('size.extra', { size: tr(x.label), price: money(x.surcharge) })).join(POD.lang === 'ar' ? '، ' : ', ');
    $('size-ask-extra').hidden = !extras.length;
    if (window.PODSizeGuide && $('size-ask-guide')) $('size-ask-guide').innerHTML = PODSizeGuide.link(p);
    $('size-ask-ok').textContent = t(st.editingCartIndex !== null ? 'cart.update' : 'cart.add');
    $('size-ask-ok').disabled = true;
    box.hidden = false;
    const first = box.querySelector('[data-ask-size]');
    if (first) first.focus();
  }
  // "Size guide": the measurements and the size finder; "Choose M" picks that size here (in the size question when it
  // is open, else in the product panel).
  if (window.PODSizeGuide) {
    PODSizeGuide.wire(document.body, (id) => (st.product && st.product.id === id ? st.product : null), () => ({
      current: st.sizePicked || !(st.product.category === 'apparel' && st.product.sizes.length > 1) ? st.sizeId : null,
      onPick: (id) => {
        const ask = $('size-ask') && !$('size-ask').hidden ? $('size-ask-chips').querySelector(`[data-ask-size="${CSS.escape(id)}"]`) : null;
        const chip = ask || $('sizes').querySelector(`[data-size="${CSS.escape(id)}"]`);
        if (chip) chip.click();
      },
    }));
  }
  if ($('size-ask')) {
    $('size-ask').addEventListener('click', async (e) => {
      if (e.target.id === 'size-ask' || e.target.closest('#size-ask-cancel')) { $('size-ask').hidden = true; return; }
      // A size is picked first, then confirmed (a tap on a size added to the cart at once, so a slip ordered the
      // wrong size: editor redesign stage 2).
      const pick = e.target.closest('[data-ask-size]');
      if (pick) {
        $('size-ask-chips').querySelectorAll('[data-ask-size]').forEach((x) => { x.classList.toggle('active', x === pick); x.setAttribute('aria-pressed', String(x === pick)); });
        $('size-ask-ok').disabled = false;
        return;
      }
      if (!e.target.closest('#size-ask-ok')) return;
      const b = $('size-ask-chips').querySelector('[data-ask-size].active');
      if (!b) return;
      // Every colour keeps its number of pieces, all in the size picked.
      const perColour = {};
      for (const l of qtyLines()) perColour[l.color] = (perColour[l.color] || 0) + l.qty;
      if (!Object.keys(perColour).length) perColour[st.colorId] = 1;
      $('size-ask').hidden = true;
      // The design is redrawn for the new size before it is saved.
      if (b.dataset.askSize !== st.sizeId) await changeSize(b.dataset.askSize);
      st.qty = Object.fromEntries(Object.entries(perColour).map(([c, n]) => [c, { [st.sizeId]: n }]));
      st.sizePicked = true;
      renderOptions();
      refreshChrome();
      scheduleDraft();
      $('add-to-cart').click();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('size-ask').hidden) $('size-ask').hidden = true; });
  }
  $('add-to-cart').addEventListener('click', serial(async () => {
    if (!designReady) {
      // (Said, and the press kept: it goes on once the design is there.)
      const btn = $('add-to-cart');
      btn.setAttribute('aria-busy', 'true');
      toast(t('ed.designLoading'));
      await Promise.race([designReadyNow, new Promise((r) => setTimeout(r, 90000))]);
      btn.removeAttribute('aria-busy');
    }
    cancelCrop();
    commit();
    canvas.discardActiveObject();
    const sides = designedSides();
    if (!sides.length) {
      toast(t('msg.addFirst'), 'error');
      return;
    }
    // Clothes: the size is asked once (never ordered silently in the first size).
    if (needsSize()) return askSize();
    // Only other colours ordered than the one on screen (e.g. white set to 0, black 3): show an ordered
    // colour, so the preview, the proof and the checks are of what will really be printed.
    const orderedColours = [...new Set(qtyLines().map((l) => l.color))];
    if (orderedColours.length && !orderedColours.includes(st.colorId) && st.product.colors.some((c) => c.id === orderedColours[0])) {
      st.colorId = orderedColours[0];
      renderOptions();
      await applyMockup();
      renderCheck();
    }
    // Name list: the fields must match the list's columns (and a list needs a field).
    if (st.mergePreview) endMergePreview();
    const mergeSides = st.product.merge ? fieldSides() : [];
    const useMerge = Boolean(st.product.merge && st.mergeList);
    if (st.product.merge) {
      if (mergeSides.length && !st.mergeList) {
        toast(t('merge.needList'), 'error');
        return;
      }
      if (useMerge && !mergeSides.length) {
        toast(t('merge.addField', { field: `{${st.mergeList.columns[0]}}` }), 'error');
        return;
      }
      if (useMerge && mergeBadVariants().length) {
        toast(plural('merge.badVariant', mergeBadVariants().length, { sizes: st.product.sizes.map((z) => tr(z.label)).join(POD.lang === 'ar' ? '، ' : ', ') }), 'error');
        return;
      }
      if (useMerge) {
        const cols = new Set(st.mergeList.columns.map((c) => c.trim()));
        const all = mergeSides.flatMap((s) => (s.id === st.side ? mergeObjects().map((o) => o.text) : (st.designs[s.id] || []).filter((o) => o && /text/i.test(o.type)).map((o) => o.text)));
        const unknown = [...new Set(all.flatMap(fieldsOf))].filter((f) => !cols.has(f));
        if (unknown.length) {
          toast(t('merge.unknownField', { field: `{${unknown[0]}}`, list: st.mergeList.columns.map((c) => `{${c}}`).join(' ') }), 'error');
          return;
        }
      }
    }
    // Pictures imported from other sites: the customer confirms the rights first.
    const imported = hasImports();
    if (imported && !(await confirmRights())) return;
    if (st.revise && st.revise.team) return toast(t('revise.team'), 'error');
    // The shop's own edit: what changed, and where it goes (asked before anything is saved).
    let shopChoice = null;
    if (st.shopEdit) {
      if (!adminToken()) return toast(t('shopEdit.signIn'), 'error');
      shopChoice = await askShopEdit();
      if (!shopChoice) return;
    }

    const prevZoom = st.zoom;
    if (st.zoom !== 1) setZoom(1);
    const wasPreview = st.preview;
    if (wasPreview) togglePreview();
    busy(true, t('busy.preparing'));
    const original = st.side;
    try {
      // 1. Render every designed side and collect print problems.
      const sidesPayload = {};
      const mergeSidesPayload = {};
      const files = {};
      const problems = [];
      // (Booklet pages left blank: said before ordering, as the cart's file check says it.)
      const blankBefore = blankPages();
      if (blankBefore) problems.push(`• ${blankBefore}`);
      const clientChecks = []; // the same checks, kept with the design for the proof and the shop
      const glossAcc = { stops: [], checks: [], first: null }; // (#340 F6b: what the finish checks mean for this order, see finishCollect)
      const stops = []; // what can't be ordered as it is (more letters than the size is sold for, letters too small)
      let overlapAt = null; // print and embroidery on top of each other: not sent
      let blankSides = 0; // sides where everything is outside the area (nothing would print)
      for (const s of sides) {
        await showSide(s.id);
        const issues = checkIssues();
        if (!overlapAt && issues.some((i) => i.overlap)) overlapAt = s.id;
        // (Raised gloss, #306: a gloss STOP never reaches this dialog, it blocks below with its own toast; a gloss warning is listed with the
        // side's tab name in front, like every line here: «الأمام: …» / "Front: …".)
        issues.forEach((i) => { if (!(i.fin && i.stop)) problems.push(`• ${tr(s.name)}: ${i.text || t(i.key === 'check.outside' ? 'check.outsideList' : i.key, { ...i.params, dpi: i.params.dpi, pt: i.params.pt })}`); });
        finishCollect(s, issues, glossAcc);
        issues.filter((i) => i.key === 'check.tooManyPieces' || i.key === 'check.lettersSmall').forEach((i) => stops.push(t(i.key, i.params)));
        // Nothing of this side would print (everything on it is outside its area): counted, and a piece with nothing to
        // print at all is not added, not asked (QA #25: one OK put a blank T-shirt in the cart).
        const outside = new Set(issues.filter((i) => i.key === 'check.outside' && i.obj).map((i) => i.obj));
        const shown = canvas.getObjects().filter((o) => o.visible !== false && !o.excludeFromExport);
        if (shown.length && shown.every((o) => outside.has(o))) blankSides++;
        // A name plaque (Ramadan lanterns): the name must fit inside it, in no more lines than it holds (owner, via the
        // CNC & Laser chat, 28 Nov).
        const plate = st.product.nameplate;
        if (plate && plate.fitText) {
          if (issues.some((i) => (i.key === 'check.cut' || i.key === 'check.outside') && i.obj && isText(i.obj))) stops.push(t('check.nameplateFit'));
          const lines = canvas.getObjects().filter((o) => isText(o) && o.visible !== false && String(o.text || '').trim()).reduce((n, o) => n + String(o.text).split('\n').filter((l) => l.trim()).length, 0);
          if (plate.lines && lines > plate.lines) stops.push(t('check.nameplateLines'));
        }
        clientChecks.push(...(await reportChecks(s.id, issues)));
        // (#340 F7a: the black card's side has no ink: it is sent `{ ink: false, editor }` and its files are the preview picture and the finish masks;
        // the server refuses a print file there (blackInk), and `{ ink: false }` anywhere else.)
        sidesPayload[s.id] = { ...(finBlackCard() ? { ink: false } : {}), editor: { version: fabric.version, objects: await inlineImages(glossCfg() ? st.designs[s.id] : glossStrip(st.designs[s.id])), ...(st.offsets[s.id] ? { offset: offsetOut(s.id) } : {}), ...(st.pattern ? { pattern: { ...st.pattern } } : {}), area: xywh(baseArea(s.id)) } };
        const withFields = useMerge && mergeSides.some((x) => x.id === s.id);
        if (withFields) {
          await printSources(); // (full-size artwork in the name-list prints too)
          // The background and one picture of the names per row...
          const m = await exportMergeSide(s, (i, n) => busy(true, t('merge.preparing', { i: POD.num(i), n: POD.num(n) })));
          files[`${s.id}-merge-base.png`] = m.base;
          files[`${s.id}-merge.bin`] = m.bin;
          mergeSidesPayload[s.id] = { box: m.box };
          // ...and the usual files showing the first row (cart picture, single print).
          await mergeFonts(mergeObjects());
          const first = rowValues(0);
          mergeObjects().forEach((o) => applyRow(o, first));
        }
        try {
          // (Uploaded designs: the full-size original goes into the print, not the screen copy.)
          await printSources();
          if (!finBlackCard()) files[`${s.id}-print.png`] = await exportPrint(s);
          // A booklet page from the customer's PDF with things added on top: those things on their own
          // (the print files put them over the PDF page itself).
          const bottom = canvas.getObjects()[0];
          if (st.product.paged && bottom && bottom.pdfSrc && canvas.getObjects().length > 1) {
            bottom.visible = false;
            try {
              files[`${s.id}-overlay.png`] = await exportPrint(s);
            } finally {
              bottom.visible = true;
            }
          }
          files[`${s.id}-preview.png`] = await exportPreview();
          if (!finBlackCard()) files[`${s.id}-design.svg`] = new Blob([await exportSvg(s)], { type: 'image/svg+xml' });
          await glossAddSide(s, sidesPayload, files); // (#340: this side's finish layers and their masks; nothing without finishes)
        } finally {
          if (withFields) {
            restoreFields();
            canvas.requestRenderAll();
          }
        }
      }
      // (#340: no "side with finishes only" any more: a letterhead or folder side is always printed (or the black card, a later stage), so
      // its finish layers are always made with its print above.)
      clientChecks.push(...glossAcc.checks);
      await showSide(original);
      if (overlapAt) {
        busy(false);
        if (overlapAt !== st.side) { await showSide(overlapAt); renderOptions(); refreshChrome(); }
        toast(t('check.overlapStop', { side: tr(baseSide(hostOf(overlapAt)).name) }), 'error');
        return;
      }
      if (sides.length && blankSides === sides.length) stops.push(t('check.blankStop'));
      // (Sold by the letter at the size's height: not ordered with more letters or smaller ones. QA 28 Nov.)
      stops.push(...glossAcc.stops); // (#306 point 10: every gloss stop is a stop)
      if (stops.length) {
        busy(false);
        if (glossAcc.first) await finishJump(glossAcc.first.side); // (the first side with a stop, its first red element selected)
        toast([...new Set(stops)].join(' '), 'error');
        return;
      }
      // (Gone on past the warnings: kept with the design, so the shop reviews it before it is made. QA #39.)
      let checksAccepted = false;
      if (problems.length) {
        busy(false);
        if (!(await askChecks(problems))) return;
        checksAccepted = !st.shopEdit;
        busy(true, t('busy.saving'));
      }

      // 2. Save the layout, 3. upload the files, 4. let the server check and finish them.
      busy(true, t('busy.saving'));
      const created = await POD.api('/api/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: st.product.id, color: st.colorId, size: st.sizeId, sides: sidesPayload, clientChecks: clientChecks.slice(0, 50), ...(checksAccepted ? { checksAccepted: true } : {}), ...(imported ? { rightsConfirmed: true } : {}), ...(sides.some((s) => s.id === EMB) ? { method: 'embroidery' } : {}), ...(st.product.options ? { options: st.options || {} } : {}), ...(useMerge ? { merge: { columns: st.mergeList.columns, rows: st.mergeList.rows, sides: mergeSidesPayload } } : { quantities: qtyLines() }) }),
      });
      let done = 0;
      busy(true, t('busy.uploading', { n: 0, total: created.files.length }));
      // (Every upload is let finish before an error is said: with the first failure thrown at once, the others still
      // finishing put "Uploading 2/3" back over the page after it closed, and the editor stayed locked. QA 25 Nov.)
      const sent = await Promise.allSettled(created.files.map(async (name) => {
        const res = await POD.putFile(`/api/designs/${created.id}/files/${encodeURIComponent(name)}`, created.uploadToken, files[name]);
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || t('msg.requestFailed', { status: res.status }));
        busy(true, t('busy.uploading', { n: ++done, total: created.files.length }));
      }));
      const failedUpload = sent.find((r) => r.status === 'rejected');
      if (failedUpload) throw failedUpload.reason;
      busy(true, t('busy.finishing'));
      const design = await POD.api(`/api/designs/${created.id}/complete`, { method: 'POST', headers: { 'x-upload-token': created.uploadToken } });

      // The shop's own edit: to the customer to approve, or to print without asking (an owner's decision).
      if (st.shopEdit) {
        const se = st.shopEdit;
        const res = await fetch(`/api/admin/items/${encodeURIComponent(se.itemId)}/shop-edit${shopChoice.print ? '/print' : ''}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken()}`, 'x-lang': POD.lang },
          body: JSON.stringify({ designId: design.id, baseDesignId: se.baseDesignId, note: shopChoice.note }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error || t('msg.requestFailed', { status: res.status }));
        st.dirty = false;
        alert(t(res.status === 202 ? 'shopEdit.held' : shopChoice.print ? 'shopEdit.printed' : 'shopEdit.sent'));
        // Back to the dashboard (the tab it was opened from, if it's still there).
        if (window.opener && !window.opener.closed) window.close();
        location.href = '/admin';
        return;
      }
      // A new version of an ordered item the shop sent back for changes: it replaces the item's design.
      if (st.revise) {
        await POD.api(`/api/orders/${encodeURIComponent(st.revise.orderId)}/items/${encodeURIComponent(st.revise.itemId)}/revise`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...reviseHeaders() },
          body: JSON.stringify({ designId: design.id }),
        });
        st.dirty = false;
        // Back to the order page when this browser can open it (its key, the account, or the browser it was
        // ordered from); else (an edit link from the shop) a thank-you and the shop's home page.
        const back = st.revise.key ? true : await POD.api('/api/orders/' + encodeURIComponent(st.revise.orderId)).then(() => true, () => false);
        if (back) location.href = `${POD.orderPath('order', st.revise.orderId, st.revise.key)}&revised=1`;
        else revisedHere(); // (another phone or browser: a clear "sent" that stays until it's closed. QA #51)
        return;
      }

      // Its view-only link shows this version now.
      await refreshView();
      const entry = {
        designId: design.id,
        productId: design.productId,
        productName: design.productName,
        colorName: design.color.name,
        // (#340 F6b, promised to the main chat on #340: the design's colour id, which the cart reads to know the black card, and, for a design with
        // finishes only (together with the colour id: nothing else changes on an item without finishes), one line per pass in the passes' fixed order as the editor priced them (finishTotal: the same rule as the server's, tested
        // against the cart quote; /api/designs does not answer with priced lines): the shape the cart's finishesOf(item) reads. An item with no
        // finishes has the entry it always had, byte for byte.)
        ...(cartFinishes().length || finBlackCard() ? { color: { id: design.color && design.color.id ? design.color.id : st.colorId }, finishes: cartFinishes() } : {}),
        sizeLabel: design.size.label,
        sides: design.sides.map((s) => s.name),
        price: design.price,
        ...(design.copies > 1 ? { copies: design.copies } : {}),
        ...(design.quantities ? { quantities: design.quantities } : {}),
        ...(design.merge ? { merge: { count: design.merge.count } } : {}),
        ...(design.merge && created.listKey ? { listKey: created.listKey } : {}),
        // (The cart's key for this design: with it the cart changes how many without copying it.)
        ...(!design.merge && !design.kind && /^[a-f0-9]{48}$/.test(created.uploadToken || '') ? { designKey: created.uploadToken } : {}),
        ...(viewOk(st.view) ? { view: { id: st.view.id, key: st.view.key } } : {}),
        previewUrl: design.previewUrl,
        addedAt: new Date().toISOString(),
      };
      const cart = POD.getCart();
      // The cart may have changed in another tab since this item was opened: replace it where it is now.
      const at = st.editingCartIndex !== null ? cart.findIndex((it) => it.designId === st.editingDesignId) : -1;
      if (at >= 0) cart[at] = entry;
      else cart.unshift(entry); // (the newest on top of the cart: owner, 27 Nov)
      // The browser refused to keep the cart (storage blocked): stay here, the message says so.
      if (POD.setCart(cart) === false) return;
      st.dirty = false;
      if (draftMode) {
        clearTimeout(draftTimer);
        // Tidying the draft away never holds the customer up: the item is in the cart already. On an iPad whose storage
        // was refusing (or stuck), waiting for it kept "Checking print files…" on screen for 2 minutes (owner, 27 Nov).
        const soon = (p) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(r, 3000))]);
        startingOver = true; // (no more draft saves while leaving)
        await soon(draftSaving);
        await soon(POD.drafts.remove(draftKey));
        try { localStorage.removeItem('pod-rescue:' + draftKey); } catch (err) { /* private mode */ }
      }
      // (An item changed from the cart says "updated", not "added", QA 25 Nov. And Back from the cart doesn't
      // return to this editor address, which names the version before the change: the old text, no longer the cart's.)
      if (at >= 0) location.replace('/cart?updated=1');
      else location.href = '/cart?added=1';
    } catch (e) {
      await showSide(original).catch(() => {});
      setZoom(prevZoom);
      toast(e.message, 'error');
    } finally {
      busy(false);
      canvas.requestRenderAll();
    }
  }));

  // ---------- Live preview (realistic, 3D, print colours) ----------
  /**
   * The live preview window's data (POD_PREVIEW.open): the product, the colour, each side's pictures, the size. A function of its
   * own (it was the «معاينة حية» handler's body) so the window can ask again after a size or colour chosen inside it (#323).
   * Returns the data. Serial steps only (it switches sides).
   */
  async function previewData() {
    cancelCrop();
    commit();
    canvas.discardActiveObject();
    const original = st.side;
    const sides = [];
    const previewSides = st.product.paged
      ? activeSides().filter((sd, k, all) => k === 0 || k === all.length - 1 || sd.id === original)
      : st.product.sides;
    // Booklets: every page as the printed page (blank ones stay paper), to flip through.
    let flip = null;
    if (st.product.paged) {
      busy(true, t('pv.loading'));
      try {
        const pages = [];
        for (const sd of activeSides()) {
          const has = sd.id === st.side ? canvas.getObjects().length : (st.designs[sd.id] || []).length;
          let img = null;
          if (has) {
            if (sd.id !== st.side) await showSide(sd.id);
            const r = rects(sd.id).trim;
            const k = 2;
            const layer = exportDesignLayer(k);
            const pg = document.createElement('canvas');
            pg.width = Math.round(r.w * k);
            pg.height = Math.round(r.h * k);
            const ctx = pg.getContext('2d');
            ctx.fillStyle = color().hex;
            ctx.fillRect(0, 0, pg.width, pg.height);
            ctx.drawImage(layer, r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, pg.width, pg.height);
            img = pg.toDataURL('image/jpeg', 0.9);
          }
          pages.push({ id: sd.id, name: sd.name, img });
        }
        const a = activeSides()[0].printArea;
        // Which way it opens: its binding (Arabic on the right, English on the left).
        const bind = (st.product.options || []).find((o) => o.id === 'binding');
        flip = { pages, rtl: bind ? chosenOption(bind).id !== 'left' : POD.lang === 'ar', aspect: a.w / a.h, paper: color().hex };
      } finally {
        busy(false);
      }
    }
    for (const sd of previewSides) {
      if (sd.id !== st.side) await showSide(sd.id);
      if (st.pattern) {
        // Fabric: the product picture with the pattern repeated at its real size.
        const sc = st.product.pattern.scene;
        const f = sc.fill;
        const cm = POD.fabricCm(st.product, st.sizeId);
        const tile = patternTile(600);
        const layer = document.createElement('canvas');
        layer.width = W * 3;
        layer.height = H * 3;
        const tw = (f.w * 3 * st.pattern.tileCm) / cm[0];
        POD.drawPattern(layer.getContext('2d'), tile, { repeat: st.pattern.repeat, tw, th: tw, x: f.x * 3, y: f.y * 3, w: f.w * 3, h: f.h * 3 });
        sides.push({
          side: sd,
          rects: { trim: f, bleed: f, safe: f, u: f.w / (cm[0] / 2.54), b: 0, sf: 0 },
          design: layer,
          designScale: 3,
          hasDesign: canvas.getObjects().length > 0,
          base: POD.mockupUrl(sc, color().hex),
          overlay: sc.overlay ? POD.mockupUrl(sc, color().hex, 'overlay') : null,
          pattern: { tile, repeat: st.pattern.repeat, tileCm: st.pattern.tileCm, cm },
        });
        continue;
      }
      const glossData = glossPreviewData(sd); // (raised gloss, #306 D2: null unless gloss is on for this side)
      sides.push({
        side: sd,
        rects: rects(sd.id),
        ...(glossData ? { gloss: glossData } : {}),
        // With the embroidery on this side drawn over the print.
        design: withGhost(exportDesignLayer(3), 3),
        // Canvas prints: the artwork that wraps round the frame, for the 3D sides.
        wrap: st.product.model && st.product.model.type === 'canvas' ? exportDesignLayer(3, rects(sd.id).bleed) : null,
        designScale: 3,
        hasDesign: canvas.getObjects().length > 0 || Boolean(ghost.el),
        base: POD.mockupUrl(sd.rtlArt && rightBound() ? { ...sd, ...sd.rtlArt } : sd, color().hex),
        hex: color().hex,
        overlay: sd.overlay ? POD.mockupUrl(sd.rtlArt && rightBound() ? { ...sd, ...sd.rtlArt } : sd, color().hex, 'overlay') : null,
      });
    }
    if (st.side !== original) await showSide(original);
    canvas.requestRenderAll();
    // #243: the empty back drawn for the preview showed «ابدأ تصميمك»; with the front (an uploaded picture loads after the
    // side is back) the hint is worked out again, now and once the picture is drawn, so it never covers the design.
    positionStartHere();
    requestAnimationFrame(() => positionStartHere());
    // (A card that opens from the right stands hinged on its right edge in 3D.)
    const shown = rightBound() && st.product.model && st.product.model.type === 'foldcard' ? { ...st.product, model: { ...st.product.model, hinge: 'right' } } : st.product;
    // (#323 E2: the chosen size goes with it: the six pilot products are shown at that size, with its size lines.)
    return { product: shown, color: color(), sides, startSide: hostOf(original), viewScale: POD.sizeView(st.product, st.sizeId), sizeId: st.sizeId, ...(flip ? { flip } : {}) };
  }
  // #323: what the window needs for «شوفه في مكانك» (used only for the six pilot products while the switch is on): the choices
  // row is the editor's own size and colour, and the code / the in-app sheet use the private link (E11).
  const roomData = () => ({ onChoice: roomChoice, privateLink: roomLink });
  $('preview-open').addEventListener('click', serial(async () => {
    window.POD_PREVIEW.open({ ...(await previewData()), ...roomData() });
  }));

  $('preview-open-m').addEventListener('click', () => $('preview-open').click());

  // Phones scroll the page to show the on-screen keyboard while typing on the
  // product and leave it scrolled afterwards, hiding the top toolbar. The
  // editor page never scrolls, so put it back whenever nothing is being typed.
  const typing = () => {
    const a = document.activeElement;
    return a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' || a.isContentEditable);
  };
  const phoneLayout = window.matchMedia('(max-width: 820px)');
  const unscroll = () => {
    // (Bigger screens: only where the page can't be scrolled back by hand, see pageBack.)
    if (!phoneLayout.matches) return pageBack();
    if (typing()) return;
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
    for (const el of [document.querySelector('main'), document.querySelector('.editor'), document.querySelector('.stage-wrap')]) {
      if (el && el.scrollTop) el.scrollTop = 0;
    }
  };
  window.addEventListener('scroll', () => setTimeout(unscroll, 150), { passive: true });
  document.addEventListener('focusout', () => setTimeout(unscroll, 300));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => setTimeout(unscroll, 300));

  $('save-draft').addEventListener('click', serial(async () => {
    fullAsked = false; // (a full account is asked about again)
    commit();
    // Editing a cart item (or an ordered item to send again): saving means that, there is no separate draft.
    if (st.editingCartIndex !== null || st.revise) return $('add-to-cart').click();
    // Drafts are off here (the browser blocks site data, or a shared design): say so, keep the customer here.
    if (!draftMode) return toast(t('draft.saveOff'), 'error');
    // Nothing on it yet: nothing to keep (it said "saved in My saved designs", and nothing was there. QA 26 Nov).
    if (!designedSides().length) return toast(t('msg.addFirst'), 'error');
    busy(true, t('busy.saving'));
    let ok = false;
    try {
      // (Never more than about a minute under "Saving…", whatever the browser does: owner 26 Nov.)
      ok = await inTime(saveDraft({ force: true }), DRAFT_MS * 4).catch(() => false); // (asked for: saved even when nothing was changed)
      // Signed in: wait for the copy on the account too (a few seconds at most), so it opens on the other device.
      if (ok && POD.drafts.flush) ok = (await Promise.race([POD.drafts.flush(draftKey).then(() => true, () => true), new Promise((r) => setTimeout(() => r(true), 8000))])) && ok;
    } finally {
      busy(false);
    }
    if (!ok) return toast(t('draft.saveFailed'), 'error');
    st.dirty = false;
    // Its view-only link (if it has one) shows this version now.
    await refreshView();
    // The customer stays in the editor (it sent them to the home page without a word: editor redesign stage 2).
    setSavedMark('saved');
    toast(t('draft.savedHere'));
  }));
  if ($('ed-save')) $('ed-save').addEventListener('click', () => { closeEdMenu(); $('save-draft').click(); });
  // The ⋯ menu of the phone top bar: cart, account, products, language, save.
  function closeEdMenu() {
    if (!$('ed-menu') || $('ed-menu').hidden) return;
    $('ed-menu').hidden = true;
    $('ed-more').setAttribute('aria-expanded', 'false');
  }
  if ($('ed-more')) {
    $('ed-more').addEventListener('click', (e) => {
      e.stopPropagation();
      const open = $('ed-menu').hidden;
      closeFlyouts();
      $('ed-menu').hidden = !open;
      $('ed-more').setAttribute('aria-expanded', String(open));
      if (open) { const first = $('ed-menu').querySelector('a, button'); if (first) first.focus(); }
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#ed-menu')) closeEdMenu(); });
    $('ed-menu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-proxy]');
      if (!b) return;
      closeEdMenu();
      const real = $(b.dataset.proxy);
      if (real && !real.disabled) real.click();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('ed-menu').hidden) { closeEdMenu(); $('ed-more').focus(); } });
  }

  window.addEventListener('beforeunload', (e) => {
    if (draftMode && draftTimer) saveDraft();
    if (st.dirty && !draftMode) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Re-render everything the shopper reads when the language changes.
  document.addEventListener('pod:langchange', () => {
    closeEdMenu(); // (the phone's ⋯ menu stayed open after its language button: tester 1, 26 Nov)
    renderOptions();
    renderPresets();
    renderShapes();
    renderStickers();
    if (templatesRendered) renderTemplates();
    refreshChrome();
    renderProps();
    renderFloatBar(); // the floating bar's labels in the new language
    // (The zoom's number in the new language's digits: "١٣٩%" stayed after English. Tester 1, 26 Nov.)
    $('zoom-label').textContent = POD.num(Math.round(st.zoom * 100)) + '%';
    canvas.requestRenderAll();
  });

  // ---------- Boot ----------
  renderOptions();
  renderPresets();
  renderShapes();
  renderStickers();
  placeDesk();
  fit();
  // The product photo is fetched while the print-area label's font loads, not after it (it waited for the font,
  // owner 26 Nov: slow photos on the computer); the label is drawn again once its font is there.
  const labelFont = D.ensureFont('Cairo', 600);
  await showSide(st.side);
  labelFont.then(() => canvas.requestRenderAll()).catch(() => {});
  seedHistory();
  refreshChrome();
  renderProps();
  renderCheck();
  autoFocusPrint();
  bootDone = true;
  syncDock(); // the computer's Text list, now the product is on screen
  // Report the phone's real screen measurements once (sizes only) so the
  // layout can be fitted to phones that draw pages behind system bars.
  if (MOBILE.matches) {
    setTimeout(() => {
      try {
        const probe = (css) => {
          const el = document.createElement('div');
          el.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;' + css;
          document.body.appendChild(el);
          const v = Math.round(el.getBoundingClientRect().height);
          el.remove();
          return v;
        };
        const bottom = (sel) => { const e = document.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().bottom) : null; };
        const vv = window.visualViewport;
        const m = {
          ih: innerHeight, iw: innerWidth, oh: outerHeight, sh: screen.height, sah: screen.availHeight, dpr: devicePixelRatio,
          vvh: vv ? Math.round(vv.height) : null, vvt: vv ? Math.round(vv.offsetTop) : null,
          dvh: probe('height:100dvh'), svh: probe('height:100svh'), lvh: probe('height:100lvh'), vh: probe('height:100vh'),
          envB: probe('height:env(safe-area-inset-bottom)'), appH: getComputedStyle(document.documentElement).getPropertyValue('--app-h'),
          body: Math.round(document.body.getBoundingClientRect().height), tools: bottom('.tools'), foot: bottom('.panel-foot'),
          docH: document.documentElement.clientHeight,
        };
        const body = JSON.stringify(m);
        if (!navigator.sendBeacon || !navigator.sendBeacon('/api/client-layout', body)) fetch('/api/client-layout', { method: 'POST', body }).catch(() => {});
      } catch (e) { /* diagnostics only */ }
    }, 1500);
  }
  // From the product page's "Print a list of names": open the name-list section.
  if (params.get('names') === '1') setTimeout(openNames, 400);
  if (restoredDraft) {
    const lost = outsideObjects();
    if (lost.length) {
      lost.forEach(bringInside);
      commit();
      renderCheck();
    }
    draftChoice(lost.length);
    setSavedMark('saved'); // (it is the saved draft: the phone's "Saved" mark showed only after a change, tester 1, 26 Nov)
  }
  if (fromShare) { toast(t('share.loaded')); scheduleDraft(); }
  if (fromShare && params.get('see') === 'room') roomArrive().catch((e) => toast(e.message, 'error')); // (#323 E11 point 5)
  /** What opens "send a new version": the order's key and/or the item's own edit link. */
  /**
   * The new version was sent from a browser that can't open the order (the link came by WhatsApp or email): a card that
   * says so with the order's number, until the customer leaves it, in place of a quick alert and the home page. QA #51.
   */
  function revisedHere() {
    const dlg = document.createElement('dialog');
    dlg.className = 'revise-sent';
    dlg.setAttribute('aria-labelledby', 'revise-sent-h');
    const no = st.revise.number ? POD.orderNo(st.revise.number) : '';
    dlg.innerHTML = `<h2 id="revise-sent-h">${esc(t('revise.sentTitle'))}</h2>${no ? `<p class="revise-sent-no">${esc(t('revise.sentOrder', { n: no }))}</p>` : ''}<p>${esc(t('revise.sentNoPage'))}</p><a class="btn btn-primary" href="/">${esc(t('revise.sentHome'))}</a>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('cancel', (e) => e.preventDefault());
    dlg.showModal();
    dlg.querySelector('a').focus();
  }
  function reviseHeaders() {
    return { ...POD.orderHeaders(st.revise.key), ...(st.revise.rt ? { 'x-revise-token': st.revise.rt } : {}) };
  }
  if (st.shopEdit) {
    if ($('save-draft')) $('save-draft').hidden = true; // one way out: save the shop's edit
    const bar = document.createElement('div');
    bar.className = 'draft-bar revise-bar';
    bar.id = 'shop-edit-bar';
    bar.setAttribute('role', 'status');
    // (Closable, and drawn again in the page's language: it stayed in Arabic after switching. QA 25 Nov.)
    const fillBar = () => {
      bar.innerHTML = `<span>${esc(t(adminToken() ? 'shopEdit.bar' : 'shopEdit.signIn'))}</span><button type="button" class="fly-close" aria-label="${esc(t('draft.keep'))}">✕</button>`;
      bar.querySelector('button').addEventListener('click', () => bar.remove());
    };
    fillBar();
    document.addEventListener('pod:langchange', () => { if (bar.isConnected) fillBar(); });
    document.body.appendChild(bar);
    // (An owner prints without asking at once; anyone else asks an owner: the dialog says which.)
    if (adminToken()) {
      fetch('/api/admin/session', { headers: { Authorization: `Bearer ${adminToken()}` } }).then((r) => (r.ok ? r.json() : null)).then((me) => {
        if (me && st.shopEdit) st.shopEdit.owner = Boolean(me.emergency || (Array.isArray(me.roles) && me.roles.includes('owner')));
      }).catch(() => {});
    }
  }
  if (st.revise) {
    if ($('save-draft')) $('save-draft').hidden = true; // one way out: send the new version
    // Still waiting for a new version? (Back after sending, or the shop has moved on): if not, back to the order.
    const reviseOver = () => {
      toast(t(st.revise.key ? 'revise.done' : 'revise.doneNoPage'));
      st.dirty = false;
      setTimeout(() => { location.href = st.revise.key ? POD.orderPath('order', st.revise.orderId, st.revise.key) : '/'; }, 2500);
    };
    POD.api(`/api/orders/${encodeURIComponent(st.revise.orderId)}/items/${encodeURIComponent(st.revise.itemId)}/revise`, { headers: reviseHeaders() }).then((state) => {
      if (!state || state.status !== 'changes_requested') {
        reviseOver();
        return;
      }
      if (state.number) st.revise.number = state.number;
      // (A team member's browser with the customer's own edit link: said now, not after the whole upload.)
      if (state.team) {
        st.revise.team = true;
        toast(t('revise.team'), 'error');
      }
      // The shop's note, kept in view while the customer makes the change.
      const last = { by: state.by };
      const note = state.note || '';
      const bar = document.createElement('div');
      bar.className = 'draft-bar revise-bar';
      bar.setAttribute('role', 'status');
      const fillBar = () => {
        bar.innerHTML = `<span>${esc(note ? t(last.by === 'customer' ? 'revise.yourNote' : 'revise.shopNote', { note }) : t('revise.hint'))}</span><button type="button" class="fly-close" aria-label="${esc(t('draft.keep'))}">✕</button>`;
        bar.querySelector('button').addEventListener('click', () => bar.remove());
      };
      fillBar();
      document.addEventListener('pod:langchange', () => { if (bar.isConnected) fillBar(); });
      document.body.appendChild(bar);
    }).catch((e) => {
      // An edit link already used (the new version was sent) or replaced by a newer one, or the order is gone: the
      // same "already sent" as above, not a change to make again that then can't be sent. QA 25 Nov.
      if (e && (e.status === 404 || (e.status === 403 && st.revise.rt))) reviseOver();
      else toast(t('revise.hint'));
    });
  }
  let libraryDeclined = false;
  if (libraryDesign) {
    try {
      if (libraryDesign.kind === 'template') {
        await addTemplate({ id: libraryDesign.id, items: libraryDesign.items, aspect: libraryDesign.aspect });
        canvas.discardActiveObject();
      } else {
        const conv = await blackReadyJson(remap(libraryDesign.objects || [], libraryDesign.area || area(), area())); // (#340 F7b: a ready-design link on the black card asks first)
        if (conv.ok) await loadObjects(conv.list); else libraryDeclined = true;
        commit();
        // (#355: a two-sided design's back on the product's back side; it opens on the front, «الوش ⇄ الضهر».)
        const back = readyBack(libraryDesign);
        if (back && st.side !== BACK) {
          st.designs[BACK] = back;
          refreshChrome();
        }
      }
    } finally {
      markDesignReady();
    }
    canvas.requestRenderAll();
    // Opening it is the starting point: Undo can't take the design off again (QA 26 Nov: one tap emptied the
    // product), as with shared designs, cart designs and saved drafts.
    for (const sd of Object.keys(st.history)) if (sd !== st.side) delete st.history[sd];
    const h = hist();
    h.stack = [snapshot()];
    h.i = 0;
    refreshChrome();
    if (!libraryDeclined) toast(t('design.loaded'));
    scheduleDraft();
  }
  markDesignReady(); // (nothing to load, or loaded above)
  // Opening is not changing: the customer's own saved design is kept until this one is changed; a ready (or shared)
  // design opened with nothing saved here waits for a change too (#138).
  if (heldDraft || untouched) st.dirty = false;
  if (untouched) untouched = { colorId: st.colorId, sizeId: st.sizeId, method: st.method }; // (as opened)
  if (heldDraft) heldChoice();
  schedulePatternPreview(0);
  // (#355: the team's fonts came after the editor opened: they are in the lists now; words on the product in one of
  // them are measured again in it, as ensureFont does for any font.)
  if (teamFontsLate) {
    teamFontsAsked.then((added) => {
      if (!added.length) return;
      renderProps();
      const used = canvas.getObjects().filter((o) => isText(o) && added.includes(o.fontFamily));
      if (!used.length) return;
      D.ensureFontsFor(used).then(() => {
        used.forEach((o) => { o.initDimensions(); o.setCoords(); });
        canvas.requestRenderAll();
      });
    });
  }
  /**
   * Hook for the tests (#340): what the finishes of the item come to now: the item's copies, each pass used with its parts (on every
   * side that takes a finish) and its price, and the total (null when a price is unknown).
   */
  function finState() {
    const G = glossCfg();
    const t0 = finishTotal();
    const parts = new Map();
    if (G && G.on) G.sides.forEach((sid) => finPassesOn(sid).forEach((n, pass) => parts.set(pass, (parts.get(pass) || 0) + n)));
    return { copies: finCopies(), passes: t0.lines.map((l) => ({ pass: l.pass, parts: parts.get(l.pass) || 0, price: l.price })), total: t0.total };
  }
  /**
   * Hook for the tests (#340): sets (or, with null, removes) the finish of one part of the side shown, given by its index in the canvas
   * or the object itself, as one history step (chooseFinish). Returns the part's finish afterwards, or false when it was refused.
   */
  function setFinish(which, pass) {
    const o = typeof which === 'number' ? canvas.getObjects()[which] : which;
    return chooseFinish(o, pass); // (#340 F5: the same function a tap on a card runs, with its toasts and rules)
  }
  window.__editor = { canvas, st, rects, checkIssues, exportSvg, exportPrint, exportTile, exportPreview, rescueCopy, useTemplateEntry, glossCfg, glossSidesNow, glossKindOf, glossObjects, setGlossLayer, setFinishLayer, beforeCopiesChange, renderQty, finRowKinds, finKeptMap, finPlaced, glossCoverage, glossZones, glossIssues, finishIssues, finishCollect, finishJump, exportFinishMask, renderGlossMeter, glossMarkPoint, sideDef, area, finState, setFinish, chooseFinish, finishCardsHtml, finLamLock, finishCoverage, finMeterRows, finMeterWorst, finishListHtml, finListSums, openFinishList: finOpenList, closeFinishList: finCloseList, removeFinishEverywhere: finRemoveEverywhere, pulseFinishRow: finPulseRow, finPulseState: () => (st.finPulse ? { on: true, pass: st.finPulse.pass, alpha: st.finPulse.alpha, calm: st.finPulse.calm, beats: st.finPulse.beats } : { on: false, ...(st.finPulseLast || {}) }) }; // (#340 F6a: finishCoverage(sideId) is what the checks of F6b call per side for the numbers) // (finishes, #306/#340: the hooks for the tests; exportFinishMask(side, pass) is the printer's mask of one finish; area: #361's) // handy for debugging in the console
})();
