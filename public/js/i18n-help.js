/* Strings for "Get help" after the order has shipped (owner's option B, 29 Nov): the help box on the order page,
 * the problem report form (a sheet on a phone, a dialog on a computer), the report's card and its steps, and the
 * account's «مساعدة» button. [English, Arabic]. Loaded right after /js/i18n-aftercare.js.
 * Also holds the small helpers the order page and the account page share (PODHelp: they only use POD when called).
 * The server's side: POST /api/orders/:id/problems (+ /photos, /notes); the order's `help` and `problems`. */
(function () {
  'use strict';
  const S = window.POD_STRINGS || (window.POD_STRINGS = {});
  Object.assign(S, {
    // My orders (account): next to Track / Invoice / Order again, once shipped or delivered.
    'help.button': ['Get help', 'مساعدة'],
    // The order page's help box.
    'help.title': ['Need help with your order?', 'محتاج مساعدة في طلبك؟'],
    'help.itemRow': ['I have a problem with an item', 'عندي مشكلة في قطعة'],
    'help.itemRowSub': ['Made again or your money back', 'تتعمل تاني أو ترجعلك فلوسك'], // (Management, 5 Dec: passive, never «we make»)
    'help.otherRow': ['I have another problem with the order', 'عندي مشكلة تانية في الطلب'],
    'help.otherRowSub': ['Talk to us', 'كلّمنا'],
    'help.opensWa': ['(opens WhatsApp)', '(بيفتح واتساب)'],
    'help.within': ['Tell us within 7 days of delivery. No need to send the piece back.', 'قولنا خلال ٧ أيام من الاستلام. مش محتاج ترجّع القطعة.'],
    'help.itemLink': ['Problem with this item?', 'فيه مشكلة في القطعة دي؟'],
    'help.waMessage': ['Hello! I need help with my order {n}.', 'أهلًا! محتاج مساعدة في طلبي رقم {n}.'],
    // The report form.
    'help.formTitle': ['A problem with an item', 'مشكلة في قطعة'],
    'help.which': ['Which item?', 'أنهي قطعة؟'],
    'help.what': ['What happened?', 'حصل إيه؟'],
    'help.kind.print': ["The print doesn't match the design", 'الطباعة مش زي التصميم'],
    // (An engraved, laser-cut or CNC piece is made, not printed: QA #4.)
    'help.kind.print.make': ["It doesn't match the design", 'مش زي التصميم'],
    'help.kind.damaged': ['Arrived broken or damaged', 'وصلت مكسورة أو فيها عيب'],
    'help.kind.wrong': ['Wrong size or colour', 'مقاس أو لون غلط'],
    'help.kind.missing': ['A piece is missing', 'قطعة ناقصة'],
    'help.kind.other': ['Something else', 'حاجة تانية'],
    'help.photos': ['Photos (up to 4)', 'صور (لحد ٤)'],
    'help.photosAdd': ['Photos', 'صور'],
    'help.photosHint': ['A clear photo helps us fix it faster.', 'صورة واضحة بتساعدنا نحلها أسرع.'],
    'help.addPhoto': ['Add a photo', 'زوّد صورة'],
    'help.photoAlt': ['Photo {n}', 'صورة {n}'],
    'help.removePhoto': ['Remove photo {n}', 'شيل صورة {n}'],
    'help.photosFull': ['4 photos is the most for one report.', 'أقصى حاجة ٤ صور للبلاغ الواحد.'],
    'help.photoNotImage': ["{name} isn't a photo.", '{name} مش صورة.'],
    'help.photoTooBig': ['{name} is bigger than 12 MB.', '{name} أكبر من ١٢ ميجا.'],
    'help.photosLeft.one': ['You can add 1 more photo.', 'تقدر تزوّد صورة كمان.'],
    'help.photosLeft.two': ['You can add 2 more photos.', 'تقدر تزوّد صورتين كمان.'],
    'help.photosLeft.few': ['You can add {n} more photos.', 'تقدر تزوّد {n} صور كمان.'],
    'help.photosLeft.many': ['You can add {n} more photos.', 'تقدر تزوّد {n} صورة كمان.'],
    'help.noPhotosLeft': ['This report already has 4 photos.', 'البلاغ ده عليه ٤ صور خلاص.'],
    'help.note': ['Note (optional)', 'ملاحظة (اختياري)'],
    'help.noteOther': ['Tell us what happened', 'قولنا حصل إيه'],
    'help.noteAdd': ['Note', 'ملاحظة'],
    'help.pickItem': ['Choose the item.', 'اختار القطعة.'],
    'help.pickKind': ['Choose what happened.', 'اختار حصل إيه.'],
    'help.noteNeeded': ['Write a few words about what happened.', 'اكتب كلمتين عن اللي حصل.'],
    'help.send': ['Send to ebda3', 'ابعت لإبداع'],
    'help.sending': ['Sending…', 'بنبعت…'],
    'help.sendingPhoto': ['Sending photo {i} of {n}…', 'بنبعت صورة {i} من {n}…'],
    'help.replyLine': ["We'll reply on WhatsApp to your phone number within one working day.", 'هنرد عليك على واتساب على رقم موبايلك خلال يوم عمل.'],
    'help.close': ['Close', 'اقفل'],
    // An item that already has a report not solved yet: more goes into that one.
    'help.openReport': ["You already told us about this item and we're on it. Add a photo or a note to that report instead.", 'إنت قلتلنا على القطعة دي وبنتابعها. زوّد صورة أو ملاحظة على نفس البلاغ.'],
    'help.addToIt': ['Add to that report', 'زوّد على البلاغ ده'],
    'help.addTitle': ['Add a photo or a note', 'زوّد صورة أو ملاحظة'],
    'help.addSend': ['Send', 'ابعت'],
    'help.addNeeded': ['Add a photo or write a note.', 'زوّد صورة أو اكتب ملاحظة.'],
    // After sending.
    'help.sent': ["We got it. We'll reply on WhatsApp within one working day.", 'وصلتنا. هنرد عليك على واتساب خلال يوم عمل.'],
    'help.added': ['Added to your report.', 'اتضافت على البلاغ.'],
    'help.photoFailed': ["Photo {n} wasn't added: {msg}", 'صورة {n} ما اتضافتش: {msg}'],
    'help.retryOne': ['Add the photo again', 'ابعت الصورة تاني'],
    'help.retryMany': ['Add the photos again', 'ابعت الصور تاني'],
    'help.done': ['Done', 'تمام'],
    // The report's card on the order page.
    'help.reportTitle': ['Your problem report', 'المشكلة اللي بلّغتنا عنها'],
    'help.whatLabel': ['What happened:', 'حصل إيه:'],
    'help.yourNote': ['Your note', 'ملاحظتك'],
    'help.fromYou': ['You', 'إنت'],
    'help.fromShop': ['ebda3', 'إبداع'],
    'help.wholeOrder': ['The whole order', 'الطلب كله'],
    'help.openPhoto': ['Open photo {n}', 'افتح صورة {n}'],
    'help.progress': ['Progress', 'المتابعة'],
    'help.step.sent': ['Sent', 'اتبعتت'],
    'help.step.looking': ["We're looking at it", 'بنراجعها'],
    'help.step.solved': ['Solved', 'اتحلت'],
    'help.res.remade': ['It will be made again and sent to you', 'هتتعمل تاني ونبعتهالك'],
    'help.res.refunded': ['We gave your money back', 'رجّعنالك فلوسك'],
    'help.res.none': ['Solved', 'اتحلت'],
    // A piece made again (QA #80): followed until it reaches the customer, not "solved" before that.
    'help.step.remaking': ['Being made again', 'بتتعمل تاني'],
    'help.res.remadeDone': ['Made again and delivered to you', 'اتعملت تاني ووصلتلك'], // (QA #333: passive, the owner's "make them passive")
    'help.again.title': ['Your new piece', 'القطعة الجديدة'],
    // (The tracking box's "Now:" line while a new piece is on its way.)
    'track.now.againMaking': ['Your new piece is being made', 'القطعة الجديدة بتتعمل'],
    'track.now.againReady': ['Your new piece is made: it ships soon', 'القطعة الجديدة اتعملت وهتتشحن قريب'],
    'track.now.againShipped': ['Your new piece has shipped', 'القطعة الجديدة اتشحنت'],
    'help.again.making': ['It is being made again', 'بتتعمل تاني دلوقتي'],
    'help.again.ready': ['Made again: it ships soon', 'اتعملت تاني وهتتشحن قريب'],
    'help.again.shipped': ['The new piece shipped on {date}', 'القطعة الجديدة اتشحنت يوم {date}'],
    'help.again.delivered': ['The new piece arrived on {date}', 'القطعة الجديدة وصلت يوم {date}'],
    'help.again.courier': ['Courier: {name}', 'شركة الشحن: {name}'],
    'help.again.tracking': ['Tracking number: {n}', 'رقم التتبع: {n}'],
    'help.addMore': ['Add a photo or a note', 'زوّد صورة أو ملاحظة'],
    'help.chatWa': ['Chat on WhatsApp', 'كلّمنا على واتساب'],
    'help.waReport': ['Hello! About the problem I reported with my order {n} ({item}: {what}).', 'أهلًا! بخصوص المشكلة اللي بلّغت عنها في طلبي رقم {n} ({item}: {what}).'],
    // #337 (Management, 5 Dec 2026): «اعملها تاني» by piece. Her form says how many pieces have the problem; her page names
    // the pieces being made again (Management's pick). Customer texts are passive (Management, 5 Dec: never «we make»).
    'help.howManyBad': ['How many have the problem?', 'كام واحدة فيها المشكلة؟'],
    'help.howManyPacksBad': ['How many packs have the problem?', 'كام باكو فيه المشكلة؟'],
    'help.howManyHint': ['Choose from each colour and size.', 'اختار من كل لون ومقاس.'],
    'help.piecesNeeded': ['Choose at least one piece.', 'اختار قطعة واحدة على الأقل.'],
    'help.piecesLabel': ['Pieces: {list}', 'القطع: {list}'],
    'help.again.titleMany': ['Your new pieces', 'القطع الجديدة'],
    'help.again.lineMaking': ['Being made again: {list}', 'بتتعمل تاني: {list}'],
    'help.again.lineReady.one': ['Your new piece is ready and ships soon: {list}', 'القطعة الجديدة جاهزة وهتتشحن قريب: {list}'],
    'help.again.lineReady.two': ['Your new pieces are ready and ship soon: {list}', 'القطع الجديدة جاهزة وهتتشحن قريب: {list}'],
    'help.again.lineReady.few': ['Your new pieces are ready and ship soon: {list}', 'القطع الجديدة جاهزة وهتتشحن قريب: {list}'],
    'help.again.lineReady.many': ['Your new pieces are ready and ship soon: {list}', 'القطع الجديدة جاهزة وهتتشحن قريب: {list}'],
    'help.again.lineShipped.one': ['Your new piece shipped on {date}: {list}', 'القطعة الجديدة اتشحنت يوم {date}: {list}'],
    'help.again.lineShipped.two': ['Your new pieces shipped on {date}: {list}', 'القطع الجديدة اتشحنت يوم {date}: {list}'],
    'help.again.lineShipped.few': ['Your new pieces shipped on {date}: {list}', 'القطع الجديدة اتشحنت يوم {date}: {list}'],
    'help.again.lineShipped.many': ['Your new pieces shipped on {date}: {list}', 'القطع الجديدة اتشحنت يوم {date}: {list}'],
    // (Arabic: an Arabic letter mark after the brackets keeps the colon on the right of a list that ends in «XL ×٢».)
    'help.again.row': ['{name} ({list}): {state}', '{name} ({list})\u061c: {state}'],
    'help.again.makingMany': ['They are being made again', 'بيتعملوا تاني دلوقتي'],
    'help.again.readyMany': ['Made again: they ship soon', 'اتعملوا تاني وهيتشحنوا قريب'],
    'help.again.shippedMany': ['The new pieces shipped on {date}', 'القطع الجديدة اتشحنت يوم {date}'],
    'help.again.deliveredMany': ['The new pieces arrived on {date}', 'القطع الجديدة وصلت يوم {date}'],
    'help.res.remadeMany': ['They will be made again and sent to you', 'هيتعملوا تاني ونبعتهملك'],
    'help.res.remadeDoneMany': ['Made again and delivered to you', 'اتعملوا تاني ووصلولك'],
    'track.now.againMakingMany': ['Your new pieces are being made ({pieces})', 'القطع الجديدة بتتعمل ({pieces})'],
    'track.now.againReadyMany': ['Your new pieces are made: they ship soon', 'القطع الجديدة اتعملت وهتتشحن قريب'],
    'track.now.againShippedMany': ['Your new pieces have shipped', 'القطع الجديدة اتشحنت'],
    // #337 card R2 (Management, 5 Dec 2026): a names list or a photo set: she ticks which names or photos have the problem.
    // The tick list's own words are `ticks.*` in js/i18n.js (Management's step reads them too); this one is her sheet's.
    'help.namesGone': ["We couldn't open the names list. Try again.", 'معرفناش نفتح قائمة الأسماء. حاول تاني.'],
  });

  const KINDS = ['print', 'damaged', 'wrong', 'missing', 'other'];
  const STEPS = ['sent', 'looking', 'solved'];
  const MAX_PHOTOS = 4;
  const MAX_BYTES = 12 * 1024 * 1024;
  const NOTE_MAX = 1000;
  const MAX_REPORTS = 5;
  const ICONS = {
    item: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5.1A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  };
  const svg = (name, size = 22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  const problems = (o) => (o && Array.isArray(o.problems) ? o.problems.filter((p) => p && p.id) : []);
  const idOf = (v) => (v == null || v === '' ? null : String(v));
  /** Shipped or delivered and not cancelled: the order has a help box, and the account its «مساعدة» button. */
  function offered(o) {
    if (!o || o.cancelled || o.status === 'cancelled') return false;
    return o.status === 'shipped' || o.status === 'delivered' || Boolean(o.help && o.help.open);
  }
  /** A new problem can still be reported (within 7 days of delivery; 5 reports per order at most). */
  const canReport = (o) => offered(o) && Boolean(o.help && o.help.open) && problems(o).length < MAX_REPORTS;
  /** The report not solved yet for an item (or for the whole order: null), if there is one. */
  const openProblem = (o, itemId) => problems(o).find((p) => p.status !== 'solved' && idOf(p.itemId) === idOf(itemId)) || null;
  const photosLeft = (p) => Math.max(0, MAX_PHOTOS - (p && Array.isArray(p.photos) ? p.photos.length : 0));
  const itemOf = (o, itemId) => (o && Array.isArray(o.items) && itemId != null ? o.items.find((i) => String(i.id) === String(itemId)) || null : null);

  /** A report's three steps (Sent, We're looking at it, Solved), each with its time when it has one. */
  function steps(p) {
    const hist = p && Array.isArray(p.history) ? p.history : [];
    const last = (s) => hist.reduce((at, h) => (h && h.status === s && h.at ? h.at : at), null);
    const status = p && ['looking', 'solved'].includes(p.status) ? p.status : 'new';
    const reached = { new: 0, looking: 1, solved: 2 }[status];
    const at = [(p && p.at) || last('new'), last('looking'), last('solved')];
    return STEPS.map((step, i) => ({ step, at: i <= reached ? at[i] || null : null, done: i <= reached, current: i === reached }));
  }
  /** What the new report's form still needs: a string key for the message, or null when it can be sent. */
  function check({ itemCount, itemId, kind, note, item = null, pieces = null, ticked = null }) {
    if (itemCount > 0 && idOf(itemId) == null) return 'help.pickItem';
    // (#337: an item of several pieces says how many have the problem: at least one.)
    if (item && takesPieces(item) && !(piecesCount(pieces) > 0)) return 'help.piecesNeeded';
    // (#337 R2: a names list or a photo set says which names or photos: at least one.)
    const tk = item ? ticksKind(item) : null;
    if (tk && !(Number(ticked) > 0)) return tk === 'photos' ? 'ticks.pickPhotos' : 'ticks.pickNames';
    if (!KINDS.includes(kind)) return 'help.pickKind';
    if (kind === 'other' && !String(note || '').trim()) return 'help.noteNeeded';
    return null;
  }
  /** Adding to a report: a photo or a note, at least. */
  const checkAdd = ({ note, photos }) => (String(note || '').trim() || photos > 0 ? null : 'help.addNeeded');
  /** A file picked as a photo: not a photo, or too big (a string key), or null. */
  function photoProblem(file) {
    if (!file) return 'help.photoNotImage';
    if (file.type && !/^image\//i.test(file.type)) return 'help.photoNotImage';
    if (file.size > MAX_BYTES) return 'help.photoTooBig';
    return null;
  }
  /**
   * A big photo made smaller before it is sent (weak signal; the server keeps 1600 px anyway): at most 2400 px, as
   * JPEG. Small ones, and any the browser can't read, go as they are. Never throws.
   */
  async function shrink(file, over = 3 * 1024 * 1024) {
    if (!file || file.size <= over || typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * scale));
      c.height = Math.max(1, Math.round(bmp.height * scale));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      if (bmp.close) bmp.close();
      const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.85));
      return blob && blob.size < file.size ? blob : file;
    } catch (e) {
      return file;
    }
  }

  // ---------- #337: pieces («اعملها تاني» by piece, Management 5 Dec 2026) ----------
  const formOf = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  const qLines = (item) => (item && Array.isArray(item.quantities) && item.quantities.length ? item.quantities : null);
  const packLine = (l) => Boolean(l && l.size && l.size.pack);
  /** The item's lines as the server counts them (src/remake-pieces.js `lines`): key = the line's place in `quantities`, 0 without. */
  function itemLines(item) {
    const q = qLines(item);
    if (q) return q.map((l, key) => ({ key, qty: Number(l && l.qty) || 0, color: (l && l.color) || null, size: (l && l.size) || null, pack: packLine(l) ? Number(l.size.copies) || 1 : null }));
    return [{ key: 0, qty: Math.max(1, Number(item && item.copies) || 1), color: (item && item.color) || null, size: (item && item.size) || null, pack: packLine(item) ? Number(item.size.copies) || 1 : null }];
  }
  /** Does her form ask how many pieces have the problem? More than one piece or pack; never a names list, a photo set, a book or a gang sheet (as the server). */
  function takesPieces(item) {
    if (!item || item.merge || ['photoset', 'book', 'gangsheet'].includes(item.kind)) return false;
    return itemLines(item).reduce((n, l) => n + l.qty, 0) > 1;
  }
  /** A line's words in the page's language, ready for js/ask-pieces.js (its own words are not put in Arabic digits). */
  const worded = (l) => ({ ...l, color: l.color ? { ...l.color, name: window.POD.tr(l.color.name) } : null, size: l.size ? { ...l.size, label: window.POD.tr(l.size.label) } : null });
  /**
   * The stepper's lines on her sheet (null: no field). One line: its colour and size as the row's words («أبيض، ٣٢٥ مل»), no
   * colour line above it; packs of one colour: no colour line either (the item's own line above says it).
   */
  function pieceLines(item) {
    if (!takesPieces(item)) return null;
    const lines = itemLines(item).filter((l) => l.qty > 0).map(worded);
    const packs = lines.every((l) => l.pack);
    const colors = new Set(lines.map((l) => (l.color ? l.color.name : '')));
    if (lines.length === 1 && !packs) {
      const l = lines[0];
      const label = [l.color && l.color.name, l.size && l.size.label].filter(Boolean).join(window.POD.sep());
      return [{ ...l, color: null, size: label ? { label } : null }];
    }
    return packs && colors.size <= 1 ? lines.map((l) => ({ ...l, color: null })) : lines;
  }
  /** The field's legend and hint keys for these lines. */
  const piecesLegend = (lines) => (lines.every((l) => l.pack) ? 'help.howManyPacksBad' : 'help.howManyBad');
  const piecesHints = (lines) => (lines.length > 1 && !lines.every((l) => l.pack) ? ['help.howManyHint'] : []);
  /** Units in a pick (pieces, or packs). */
  const piecesCount = (pieces) => (Array.isArray(pieces) ? pieces.reduce((n, p) => n + (Number(p && p.qty) || 0), 0) : 0);
  /**
   * A pick as the server sends it ([{ key, qty, of, color, size, pack }]) in words, the build note's `{list}`: «أسود M ×١، XL ×٢؛
   * كحلي M ×١»; one line of several «٢ من ٥»; packs «باكو واحد (١٠٠ كارت)». '' for none.
   */
  function piecesList(item, pieces) {
    if (!Array.isArray(pieces) || !pieces.length || !window.AskPieces) return '';
    const q = qLines(item);
    const single = !q || q.filter((l) => l && Number(l.qty) > 0).length === 1;
    const lines = pieces.map(worded);
    if (single && !lines.every((l) => l.pack)) return window.AskPieces.listText(lines.map((l) => ({ ...l, color: null, size: null })), { of: lines[0].of });
    return window.AskPieces.listText(lines);
  }
  // ---------- #337 card R2: names lists and photo sets (Management, 5 Dec 2026; approved build note, card R2 parts 2 and 3) ----------
  const hasArabic = (s) => /[؀-ۿ]/.test(String(s == null ? '' : s));
  /** Which ticks her form asks for (as src/remake-ticks.js `kindOf`): 'names' (a names list of more than one row), 'photos' (a photo set of more than one print), or null. */
  function ticksKind(item) {
    if (!item) return null;
    if (item.merge) return (Number(item.merge.count) || 0) > 1 ? 'names' : null;
    if (item.kind === 'photoset' && Array.isArray(item.photos)) return item.photos.reduce((n, p) => n + (Number(p && p.copies) || 1), 0) > 1 ? 'photos' : null;
    return null;
  }
  const sizeWords = (z) => (z && z.label != null ? (typeof z.label === 'object' ? [z.label.en, z.label.ar] : [z.label]) : []).concat(z && z.id != null ? [z.id] : []).map((v) => String(v == null ? '' : v).trim().toLowerCase()).filter(Boolean);
  /** A names row's pack in words («١٠٠ كارت»: a ticked name is its whole pack), or '' when the list has no pack size. */
  function packWordsOf(item, sizeCell) {
    const { tr } = window.POD;
    const q = qLines(item);
    const cell = String(sizeCell == null ? '' : sizeCell).trim().toLowerCase();
    if (cell && q) {
      const l = q.find((x) => x && x.size && sizeWords(x.size).includes(cell));
      if (l) return packLine(l) ? tr(l.size.label) : '';
    }
    if (q && q.length === 1 && packLine(q[0])) return tr(q[0].size.label);
    return packLine(item) ? tr(item.size.label) : '';
  }
  /**
   * The rows of her tick list (js/ask-pieces.js `buildTicks`): a names list from GET /api/orders/:id/items/:itemId/names
   * (`list`: { count, rows: [{ i, name, cells, size?, color? }] }); a photo set from the item's own `photos`, each with its
   * 52 px thumbnail. Her number is the row's from 1; a row's size and colour «M، أسود»; a pack size its pack.
   */
  function tickRows(item, list) {
    const { t, tr, num } = window.POD;
    const sep = window.POD.lang === 'ar' ? '، ' : ', ';
    if (ticksKind(item) === 'photos') {
      return item.photos.filter((p) => p && Number.isInteger(Number(p.n))).map((p) => ({
        key: Number(p.n), n: Number(p.n), size: p.size ? tr(p.size.label) : '', copies: Math.max(1, Number(p.copies) || 1),
        thumb: item.designId ? `/files/designs/${encodeURIComponent(item.designId)}/photos/${encodeURIComponent(p.n)}.jpg` : null,
      }));
    }
    const rows = list && Array.isArray(list.rows) ? list.rows : [];
    return rows.filter((r) => r && Number.isInteger(Number(r.i))).map((r) => {
      const i = Number(r.i);
      const pack = packWordsOf(item, r.size);
      return { key: i, name: String(r.name || '').trim() || t('ticks.rowNo', { n: num(i + 1) }), no: i + 1, details: [pack ? '' : r.size, r.color].filter(Boolean).join(sep), cells: Array.isArray(r.cells) ? r.cells : [], pack: pack || null };
    });
  }
  /** The names or photos of a report (hers) or of a remake (`again`, Management's), or null (pieces, or none). */
  function ticksOf(x) {
    if (x && Array.isArray(x.rows) && x.rows.length) return { kind: 'names', rows: x.rows, n: x.rows.length, one: x.rows.length === 1 };
    if (x && Array.isArray(x.prints) && x.prints.length) {
      const copies = x.prints.reduce((n, p) => n + (Number(p && p.copies) || 1), 0);
      return { kind: 'photos', prints: x.prints, n: x.prints.length, copies, one: x.prints.length === 1 && copies === 1 };
    }
    return null;
  }
  const counted = (n, kind) => window.POD.t(`ticks.${kind}.${formOf(n)}`, { n: window.POD.num(n) });
  /** `{pieces}` counted in names or photos: «اسمين», «٣ صور»; one photo of several copies «صورة واحدة (نسختين)». */
  function ticksWords(k) {
    if (k.kind === 'names') return counted(k.n, 'names');
    return k.n === 1 && k.copies > 1 ? `${counted(1, 'photos')} (${counted(k.copies, 'copies')})` : counted(k.n, 'photos');
  }
  /**
   * The names or photos as her pages say them (build note "Wording"), the first `max` then «و{n} كمان»: names «منى سامي، يوسف
   * عادل» (a name ticked twice carries its number: «أحمد علي #١٢»; «، » between Arabic names, also in an English line); photos
   * named «الصور ٧، ١٢ (نسختين)» (one: «الصورة ١٢ (نسختين)»), or `bare` after a «الصور:» label or a counted «صورتين»: «٧، ١٢».
   * A bracket after a photo is that photo's copies, above 1 only. `html`: each in its own <bdi>, escaped.
   */
  function ticksList(k, { bare = false, html = false, max = 3 } = {}) {
    const { t, num, esc } = window.POD;
    const ar = window.POD.lang === 'ar';
    let items;
    if (k.kind === 'names') {
      const seen = {};
      k.rows.forEach((r) => { const s = String((r && r.name) || '').trim(); seen[s] = (seen[s] || 0) + 1; });
      items = k.rows.map((r) => {
        const name = String((r && r.name) || '').trim();
        const no = t('ticks.rowNo', { n: num(Number(r && r.i) + 1) });
        return !name ? no : seen[name] > 1 ? `${name} ⁦${no}⁩` : name;
      });
    } else {
      items = k.prints.map((p) => num(Number(p.n)) + (Number(p.copies) > 1 ?` (${counted(Number(p.copies), 'copies')})` : ''));
    }
    const head = items.slice(0, max);
    const more = items.length - head.length;
    const sep = ar || (k.kind === 'names' && head.some(hasArabic)) ? '، ' : ', ';
    // (Text: each name isolated, so a Latin name in an Arabic line, or an Arabic one in English, keeps its place.)
    const one = (s) => (html ? `<bdi>${esc(s)}</bdi>` : k.kind === 'names' ? `⁨${s}⁩` : s);
    const tail = more > 0 ? `${ar ? ' ' : ', '}${html ? `<bdi>${esc(t('ticks.andMore', { n: num(more) }))}</bdi>` : t('ticks.andMore', { n: num(more) })}` : '';
    const list = head.map(one).join(sep) + tail;
    if (k.kind === 'names' || bare) return list;
    // (Photos named: «الصور ٧، ١٢»; one photo «الصورة ١٢».)
    const words = k.n === 1 ? t('ticks.photoNo', { n: '\u0000' }) : t('ticks.photosList', { list: '\u0000' });
    return (html ? esc(words) : words).split('\u0000').join(list);
  }

  /** A remake of several pieces named by Management (`again.pieces`); a report from before #337 has none: today's words. R2: several names, or photos other than one photo with one copy. */
  const manyOf = (a) => { const k = ticksOf(a); return k ? !k.one : Boolean(a && Array.isArray(a.pieces) && a.pieces.length && Number(a.count) > 1); };
  const picked = (a) => Boolean(ticksOf(a) || (a && Array.isArray(a.pieces) && a.pieces.length));
  /** «قطعتين» / «٣ قطع» (the dual: QA of the note), or packs «باكوين»; R2: «اسمين», «صورتين», «صورة واحدة (نسختين)». */
  function againCount(a) {
    const k = ticksOf(a);
    if (k) return ticksWords(k);
    const n = Number(a && a.count) || 0;
    if (a && Array.isArray(a.pieces) && a.pieces.length && a.pieces.every((p) => p && p.pack)) return window.POD.t(`remake.packs.${formOf(n)}`, { n: window.POD.num(n) });
    return window.PODAftercare.piecesText(n, true);
  }
  /** t() with some values as HTML: `html` { name: '<strong>…</strong>' } goes in as it is, everything else escaped. */
  function tHtml(key, params, html) {
    const { t, esc } = window.POD;
    const marks = {};
    Object.keys(html).forEach((k, i) => { marks[k] = `\u0001${i}\u0001`; });
    let out = esc(t(key, { ...params, ...marks }));
    Object.keys(html).forEach((k) => { out = out.split(marks[k]).join(html[k]); });
    return out;
  }

  // ---------- HTML (every customer or server text escaped) ----------
  /** An item's name, then its colour and size (or its sizes), then its pieces: "Mug · White · 11 oz" / «مج، أبيض، ١١ أونصة». */
  function itemLine(item) {
    const { tr, esc } = window.POD;
    const A = window.PODAftercare;
    const parts = [];
    // (A gift from Management reads as on its gift card: «أبيض ساتان، A5 × ١٠٠، ٢ قطعة», its pieces said once. QA #91.)
    if (A.isGift(item)) parts.push(...A.giftParts(item));
    else {
      if (A.showBreakdown(item)) parts.push(A.qtyText(item));
      else {
        if (item.color && item.color.name) parts.push(tr(item.color.name));
        if (item.size && item.size.label) parts.push(tr(item.size.label));
      }
      // (Its pieces once: not again after packs whose lines already say «نسختين». QA #276.)
      const pieces = A.pieces(item);
      // (#382: a names list is counted in names, «٦٠ اسم», as the order page says it, never «٦٠ قطعة».)
      if (A.isNameList && A.isNameList(item)) parts.push(window.POD.plural('ticks.names', pieces));
      else if (pieces > 1 && !(A.showBreakdown(item) && A.countsSaid && A.countsSaid(item))) parts.push(A.piecesText(pieces));
    }
    return { name: esc(tr(item.productName)), more: esc(parts.filter(Boolean).join(window.POD.sep())) };
  }
  /** «هدية» next to a gift item's name in «أنهي قطعة؟» (the order page's own tag: js/i18n-gifts.js), else ''. */
  const giftTag = (item) => (window.PODAftercare.isGift(item) && window.PODGifts ? ` ${window.PODGifts.tagHtml()}` : '');
  const picOf = (item) => (item && item.sides && item.sides[0] && item.sides[0].previewUrl) || '';
  const kindText = (kind, item) => (KINDS.includes(kind) ? window.POD.tMade('help.kind.' + kind, null, item || false) : '');

  /** The help box: "Need help with your order?", its rows, and the 7-day line while a problem can be reported. */
  function boxHtml(o, { wa = '' } = {}) {
    const { t, esc } = window.POD;
    const open = canReport(o);
    const row = (tag, attrs, icon, title, sub, sr = '') => `
      <li><${tag} class="help-row" ${attrs}>
        <span class="help-ico">${svg(icon)}</span>
        <span class="help-row-text"><span class="help-row-title">${esc(title)}</span><span class="help-row-sub">${esc(sub)}</span>${sr ? `<span class="help-sr">${esc(sr)}</span>` : ''}</span>
        <span class="help-chev" aria-hidden="true"></span>
      </${tag}></li>`;
    return `
      <section class="card help-card" aria-labelledby="help-h">
        <h2 id="help-h" tabindex="-1">${esc(t('help.title'))}</h2>
        <ul class="help-rows">
          ${open ? row('button', 'type="button" data-help-new', 'item', t('help.itemRow'), t('help.itemRowSub')) : ''}
          ${row('a', `href="${esc(wa)}" target="_blank" rel="noopener" data-help-wa`, 'chat', t('help.otherRow'), t('help.otherRowSub'), t('help.opensWa'))}
        </ul>
        ${open ? `<p class="help-within">${esc(t('help.within'))}</p>` : ''}
      </section>`;
  }
  /** "Problem with this item?" under an item (while a problem can be reported). */
  const itemLinkHtml = (item) => `<button type="button" class="help-item-link" data-help-new data-item="${window.POD.esc(item.id)}">${window.POD.esc(window.POD.t('help.itemLink'))}</button>`;

  /** "Your problem report": the item, what happened, photos, the notes both ways, the steps and what can be done. */
  function reportHtml(o, p, { note = null, team = false, wa = '' } = {}) {
    const { t, esc, date } = window.POD;
    const item = itemOf(o, p.itemId);
    const pid = esc(p.id);
    const line = item ? itemLine(item) : null;
    const pic = picOf(item);
    const photos = team ? [] : (Array.isArray(p.photos) ? p.photos : []).filter((ph) => ph && typeof ph.url === 'string' && /^\/api\//.test(ph.url));
    const notes = (Array.isArray(p.notes) ? p.notes : []).filter((x) => x && x.text);
    const solved = p.status === 'solved';
    // (Made again: where the new piece is until it arrives, then "made again and it reached you". QA #80.)
    const ag = p.resolution === 'remade' && p.again && typeof p.again === 'object' ? p.again : null;
    const remaking = Boolean(solved && ag && ag.state !== 'delivered');
    // (#337: several pieces made again: their own words; one piece, or a report from before: today's.)
    // (#337 R2: the names or photos she ticked.)
    const herTicks = ticksOf(p);
    const many = ag ? manyOf(ag) : herTicks ? !herTicks.one : piecesCount(p.pieces) > 1;
    const res = remaking ? againText(ag) : solved && ag ? t(many ? 'help.res.remadeDoneMany' : 'help.res.remadeDone') : solved && p.resolution === 'remade' ? t(many ? 'help.res.remadeMany' : 'help.res.remade') : solved && p.resolution === 'refunded' ? t('help.res.refunded') : '';
    // (#337: the pieces SHE said have the problem, always hers, also after Management changed them.)
    const herList = item && !herTicks ? piecesList(item, p.pieces) : '';
    // («الأسماء: منى سامي، يوسف عادل» / «الصور: ٧، ١٢»: the label muted, the list in bold, the first 3 then «و٤ كمان».)
    const mutedLabel = (h) => h.replace(/^([^<]*)/, (m) => (m.trim() ? `<span class="muted">${m.trimEnd()}</span> ` : m));
    const herLine = herTicks ? mutedLabel(tHtml(herTicks.kind === 'photos' ? 'ticks.photosLabel' : 'ticks.namesLabel', {}, { list: `<strong>${ticksList(herTicks, { bare: true, html: true })}</strong>` }))
      : herList ? mutedLabel(tHtml('help.piecesLabel', {}, { list: `<strong>${esc(herList)}</strong>` })) : '';
    return `
      <section class="card help-report" id="help-report-${pid}" aria-labelledby="help-report-h-${pid}">
        <h2 id="help-report-h-${pid}" tabindex="-1">${esc(t('help.reportTitle'))}</h2>
        ${note ? `<p class="help-ok" role="status">${esc(t(note))}</p>` : ''}
        <div class="help-report-item">
          ${pic ? `<img src="${esc(pic)}" alt="">` : ''}
          <div><strong>${line ? line.name : esc(t('help.wholeOrder'))}</strong>${line && line.more ? `<span class="muted small">${line.more}</span>` : ''}</div>
        </div>
        ${herLine ? `<p class="help-report-kind help-report-pieces" data-help-pieces${herTicks ? ` data-help-ticks="${herTicks.kind}"` : ''}>${herLine}</p>` : ''}
        <p class="help-report-kind"><span class="muted">${esc(t('help.whatLabel'))}</span> <strong>${esc(kindText(p.kind, item))}</strong></p>
        ${p.note ? `<div class="help-msg by-customer"><span class="help-msg-who">${esc(t('help.yourNote'))}</span><p class="help-text" dir="auto">${esc(p.note)}</p></div>` : ''}
        ${photos.length ? `<ul class="help-thumbs">${photos.map((ph, i) => `<li><a href="${esc(ph.url)}" target="_blank" rel="noopener" aria-label="${esc(t('help.openPhoto', { n: i + 1 }))}"><img src="${esc(ph.url)}" alt="${esc(t('help.photoAlt', { n: i + 1 }))}" loading="lazy"></a></li>`).join('')}</ul>` : ''}
        ${notes.map((x) => `<div class="help-msg ${x.by === 'shop' ? 'by-shop' : 'by-customer'}"><span class="help-msg-who">${esc(t(x.by === 'shop' ? 'help.fromShop' : 'help.fromYou'))}${x.at ? ` <span class="muted">${esc(date(x.at))}</span>` : ''}</span><p class="help-text" dir="auto">${esc(x.text)}</p></div>`).join('')}
        <ol class="help-steps" aria-label="${esc(t('help.progress'))}">
          ${steps(p).map((s) => `<li class="${s.done ? 'done' : ''}${s.current ? ' current' : ''}"${s.current ? ' aria-current="step"' : ''}><span class="help-step-dot" aria-hidden="true"></span><span class="help-step-text"><span class="help-step-lbl">${esc(t(s.step === 'solved' && remaking ? 'help.step.remaking' : 'help.step.' + s.step))}</span>${s.step === 'solved' && res ? `<span class="help-step-res">${esc(res)}</span>` : ''}${s.at ? `<span class="help-step-when">${esc(date(s.at))}</span>` : ''}</span></li>`).join('')}
        </ol>
        ${team ? '' : `<div class="help-report-actions">
          ${solved ? '' : `<button type="button" class="btn" data-help-add="${pid}">${svg('camera', 18)}<span>${esc(t('help.addMore'))}</span></button>`}
          ${wa ? `<a class="btn btn-whatsapp" href="${esc(wa)}" target="_blank" rel="noopener">${esc(t('help.chatWa'))}</a>` : ''}
        </div>`}
      </section>`;
  }

  /** Where a piece made again is (QA #80): being made, ready, shipped on a day, arrived on a day. */
  function againText(a) {
    const { t, date } = window.POD;
    if (!a) return '';
    // (#337: several pieces: «بيتعملوا تاني دلوقتي»…; one piece: today's words.)
    const m = manyOf(a) ? 'Many' : '';
    if (a.state === 'delivered') return t('help.again.delivered' + m, { date: date(a.deliveredAt) });
    if (a.state === 'shipped') return t('help.again.shipped' + m, { date: date(a.shippedAt) });
    return t((a.state === 'ready' ? 'help.again.ready' : 'help.again.making') + m);
  }
  /**
   * The line under the item while it is made again (#337): the pieces Management chose, never "the whole item": «بتتعمل تاني:
   * أسود M ×١، XL ×٢», then ready, then shipped on a day. Without a pick (one piece, a names list, a report from before): today's.
   */
  function againLine(a, item) {
    const { t, date } = window.POD;
    // (#337 R2: Management's names or photos: «بتتعمل تاني: سلمى فؤاد، منى سامي، كريم حسن و٤ كمان» / «… الصور ٧، ١٢».)
    const k = ticksOf(a);
    const list = k ? ticksList(k) : picked(a) ? piecesList(item, a.pieces) : '';
    if (!list || a.state === 'delivered') return againText(a);
    const f = k ? (k.one ? 'one' : formOf(Math.max(2, k.n))) : formOf(Number(a.count) || 1);
    if (a.state === 'shipped') return t(`help.again.lineShipped.${f}`, { date: date(a.shippedAt), list });
    if (a.state === 'ready') return t(`help.again.lineReady.${f}`, { list });
    return t('help.again.lineMaking', { list });
  }
  /** The order page's "Now:" line while pieces are made again (the caller keeps the order's own line until it is delivered). */
  function againNow(a) {
    const { t } = window.POD;
    const k = a.state === 'shipped' ? 'track.now.againShipped' : a.state === 'ready' ? 'track.now.againReady' : 'track.now.againMaking';
    return manyOf(a) ? t(k + 'Many', { pieces: againCount(a) }) : t(k);
  }
  /** Near the top of the order page while a piece made again is on its way: which one, where it is, its tracking. */
  function againHtml(o) {
    const { t, esc } = window.POD;
    const list = ((o && o.items) || []).filter((it) => it && it.again && it.again.state !== 'delivered');
    if (!list.length || (o && o.cancelled)) return '';
    return `<section class="card help-again" data-help-again aria-labelledby="help-again-h">
        <h2 id="help-again-h">${esc(t(list.some((it) => manyOf(it.again)) ? 'help.again.titleMany' : 'help.again.title'))}</h2>
        ${list.map((it) => {
    const line = itemLine(it);
    const a = it.again;
    const more = [a.courier ? t('help.again.courier', { name: a.courier }) : '', a.trackingNumber ? t('help.again.tracking', { n: a.trackingNumber }) : ''].filter(Boolean);
    // (#337: the pieces being made again in brackets after the name: «تيشيرت كلاسيك (أسود M ×١، XL ×٢): بيتعملوا تاني دلوقتي».)
    // (R2: the names or photos in its brackets: «كروت دعوة (منى سامي، يوسف عادل): بيتعملوا تاني دلوقتي», «(الصور ٧، ١٢)».)
    const k = ticksOf(a);
    const pieces = k ? ticksList(k, { html: true }) : picked(a) ? esc(piecesList(it, a.pieces)) : '';
    const row = pieces ? tHtml('help.again.row', { state: againText(a) }, { name: `<strong>${line.name}</strong>`, list: pieces }) : `<strong>${line.name}</strong>: ${esc(againText(a))}`;
    return `<p class="help-again-row">${row}${more.length ? `<br><span class="muted small">${more.map((m) => `<bdi>${esc(m)}</bdi>`).join(window.POD.sep())}</span>` : ''}</p>`;
  }).join('')}
      </section>`;
  }

  /** The photos picked so far, each with its remove button, and "Add a photo" while there is room. */
  function photosHtml(st, room) {
    const { t, esc, plural } = window.POD;
    const left = room - st.photos.length;
    return `
      <ul class="help-previews">${st.photos.map((ph, i) => `<li class="help-prev"><img src="${esc(ph.url)}" alt="${esc(t('help.photoAlt', { n: i + 1 }))}"><button type="button" class="help-prev-x" id="help-rm-${i}" data-help-remove="${i}" aria-label="${esc(t('help.removePhoto', { n: i + 1 }))}"${st.busy ? ' disabled' : ''}>${svg('close', 16)}</button></li>`).join('')}</ul>
      ${left > 0 ? `<button type="button" class="btn help-add-photo" id="help-pick" data-help-pick aria-describedby="help-photos-hint"${st.busy ? ' disabled' : ''}>${svg('camera', 18)}<span>${esc(t('help.addPhoto'))}</span></button>` : ''}
      <p class="help-hint" id="help-photos-hint">${esc(room <= 0 && !st.photos.length ? t('help.noPhotosLeft') : left <= 0 ? t('help.photosFull') : st.mode === 'add' ? `${plural('help.photosLeft', left)} ${t('help.photosHint')}` : t('help.photosHint'))}</p>`;
  }
  /** The notice under the items when the chosen one already has a report not solved yet. */
  function openNoteHtml(o, st) {
    const { t, esc } = window.POD;
    if (st.mode !== 'new' || !openProblem(o, st.itemId)) return '';
    return `<div class="help-open-note" role="status"><p>${esc(t('help.openReport'))}</p><button type="button" class="btn btn-sm" id="help-switch" data-help-switch>${esc(t('help.addToIt'))}</button></div>`;
  }
  /** The note's label: needed for "Something else", optional otherwise; "Note" when adding to a report. */
  const noteLabel = (st) => window.POD.t(st.mode === 'add' ? 'help.noteAdd' : st.kind === 'other' ? 'help.noteOther' : 'help.note');
  /** The send button's words: sending (and which photo), sending again what didn't go, or send. */
  function sendLabel(st) {
    const { t } = window.POD;
    if (st.busy) return st.progress ? t('help.sendingPhoto', { i: st.progress.i, n: st.progress.n }) : t('help.sending');
    if (st.failed && st.failed.length && st.photos.length) return t(st.photos.length > 1 ? 'help.retryMany' : 'help.retryOne');
    return t(st.mode === 'add' ? 'help.addSend' : 'help.send');
  }

  /**
   * The form inside the sheet. `st`: { mode: 'new' | 'add', pid, itemId, kind, note, photos: [{ url, name }], busy,
   * progress: { i, n }, err, sent ('help.sent' | 'help.added'), failed: ['Photo 2 wasn't added: …'] }.
   */
  function formHtml(o, st) {
    const { t, esc } = window.POD;
    const p = st.mode === 'add' ? problems(o).find((x) => x.id === st.pid) || null : null;
    const chosen = st.mode === 'add' ? itemOf(o, p && p.itemId) : itemOf(o, st.itemId);
    const room = st.mode === 'add' ? photosLeft(p) : MAX_PHOTOS;
    const items = (o.items || []).map((item, i) => {
      const line = itemLine(item);
      const pic = picOf(item);
      return `<label class="help-pick-item"><input type="radio" name="help-item" id="help-item-${i}" value="${esc(item.id)}"${String(st.itemId) === String(item.id) ? ' checked' : ''}${st.busy ? ' disabled' : ''}>
        ${pic ? `<img src="${esc(pic)}" alt="">` : '<span class="help-pic-none"></span>'}
        <span class="help-pick-text"><strong>${esc(window.POD.num(i + 1))}. ${line.name}${giftTag(item)}</strong>${line.more ? `<span>${line.more}</span>` : ''}</span></label>${st.mode === 'new' && String(st.itemId) === String(item.id) && (takesPieces(item) || ticksKind(item)) ?'<div class="help-pieces" id="help-pieces-slot"></div>' : ''}`;
    }).join('');
    const kinds = KINDS.map((k) => `<label class="help-chip"><input type="radio" name="help-kind" id="help-kind-${k}" value="${k}"${st.kind === k ? ' checked' : ''}${st.busy ? ' disabled' : ''}><span data-help-kind="${k}">${esc(kindText(k, chosen))}</span></label>`).join('');
    const about = p ? `<div class="help-report-item help-about">${picOf(chosen) ? `<img src="${esc(picOf(chosen))}" alt="">` : ''}<div><strong>${chosen ? itemLine(chosen).name : esc(t('help.wholeOrder'))}</strong><span class="muted small">${esc(kindText(p.kind, chosen))}</span></div></div>` : '';
    return `
      <form class="help-sheet-in" id="help-form" novalidate>
        <div class="help-sheet-head">
          <h2 id="help-sheet-h">${esc(t(st.mode === 'add' ? 'help.addTitle' : 'help.formTitle'))}</h2>
          <button type="button" class="help-x" id="help-x" data-help-close aria-label="${esc(t('help.close'))}"${st.busy ? ' disabled' : ''}>${svg('close')}</button>
        </div>
        <div class="help-sheet-body">
          ${st.sent ? `<p class="help-ok" role="status">${esc(t(st.sent))}</p>` : ''}
          ${st.failed && st.failed.length ? `<div class="help-failed" role="alert">${st.failed.map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}
          ${st.mode === 'add' ? about : `
          <fieldset class="help-items"><legend>${esc(t('help.which'))}</legend>${items}</fieldset>
          <div id="help-open-slot">${openNoteHtml(o, st)}</div>
          <fieldset class="help-kinds"><legend>${esc(t('help.what'))}</legend><div class="help-chips">${kinds}</div></fieldset>`}
          <fieldset class="help-photos"><legend>${esc(t(st.mode === 'add' ? 'help.photosAdd' : 'help.photos'))}</legend><div id="help-photos-slot">${photosHtml(st, room)}</div></fieldset>
          <input type="file" id="help-file" accept="image/*" multiple hidden>
          <label class="help-note-lbl" for="help-note" id="help-note-lbl">${esc(noteLabel(st))}</label>
          <textarea id="help-note" rows="3" maxlength="${NOTE_MAX}" dir="auto"${st.busy ? ' disabled' : ''}>${esc(st.note || '')}</textarea>
          <p class="help-err" id="help-err" role="alert">${st.err ? esc(st.err) : ''}</p>
        </div>
        <div class="help-sheet-foot">
          <button type="submit" class="btn btn-primary btn-block help-send" id="help-send" aria-disabled="${st.busy ? 'true" aria-busy="true' : 'false'}">${esc(sendLabel(st))}</button>
          ${st.sent ? `<button type="button" class="btn btn-block" id="help-done" data-help-close${st.busy ? ' disabled' : ''}>${esc(t('help.done'))}</button>` : `<p class="help-reply">${esc(t('help.replyLine'))}</p>`}
        </div>
      </form>`;
  }

  window.PODHelp = {
    KINDS, STEPS, MAX_PHOTOS, MAX_BYTES, NOTE_MAX, MAX_REPORTS,
    problems, offered, canReport, openProblem, photosLeft, itemOf, steps, check, checkAdd, photoProblem, shrink, kindText,
    boxHtml, itemLinkHtml, reportHtml, formHtml, photosHtml, openNoteHtml, noteLabel, sendLabel, againText, againHtml,
    // (#337: pieces.)
    takesPieces, itemLines, pieceLines, piecesLegend, piecesHints, piecesCount, piecesList, againLine, againNow, againCount, manyOf,
    // (#337 R2: names lists and photo sets.)
    ticksKind, tickRows, ticksOf, ticksWords, ticksList,
    /** The order page at its help box (the account's «مساعدة»). */
    link: (o) => `${window.POD.orderPath('order', o.id, o.key)}#help`,
    /** WhatsApp's words for "I have another problem with the order". */
    waText: (o) => window.POD.t('help.waMessage', { n: window.POD.orderNo(o.number) }),
    /** WhatsApp's words about a report: the order, the item and what happened. */
    waReportText(o, p) {
      const item = itemOf(o, p.itemId);
      return window.POD.t('help.waReport', { n: window.POD.orderNo(o.number), item: item ? window.POD.tr(item.productName) : window.POD.t('help.wholeOrder'), what: kindText(p.kind, item) });
    },
  };
})();
