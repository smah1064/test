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
  function check({ itemCount, itemId, kind, note }) {
    if (itemCount > 0 && idOf(itemId) == null) return 'help.pickItem';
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
      if (pieces > 1 && !(A.showBreakdown(item) && A.countsSaid && A.countsSaid(item))) parts.push(A.piecesText(pieces));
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
    const res = remaking ? againText(ag) : solved && ag ? t('help.res.remadeDone') : solved && ['remade', 'refunded'].includes(p.resolution) ? t('help.res.' + p.resolution) : '';
    return `
      <section class="card help-report" id="help-report-${pid}" aria-labelledby="help-report-h-${pid}">
        <h2 id="help-report-h-${pid}" tabindex="-1">${esc(t('help.reportTitle'))}</h2>
        ${note ? `<p class="help-ok" role="status">${esc(t(note))}</p>` : ''}
        <div class="help-report-item">
          ${pic ? `<img src="${esc(pic)}" alt="">` : ''}
          <div><strong>${line ? line.name : esc(t('help.wholeOrder'))}</strong>${line && line.more ? `<span class="muted small">${line.more}</span>` : ''}</div>
        </div>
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
    if (a.state === 'delivered') return t('help.again.delivered', { date: date(a.deliveredAt) });
    if (a.state === 'shipped') return t('help.again.shipped', { date: date(a.shippedAt) });
    return t(a.state === 'ready' ? 'help.again.ready' : 'help.again.making');
  }
  /** Near the top of the order page while a piece made again is on its way: which one, where it is, its tracking. */
  function againHtml(o) {
    const { t, esc } = window.POD;
    const list = ((o && o.items) || []).filter((it) => it && it.again && it.again.state !== 'delivered');
    if (!list.length || (o && o.cancelled)) return '';
    return `<section class="card help-again" data-help-again aria-labelledby="help-again-h">
        <h2 id="help-again-h">${esc(t('help.again.title'))}</h2>
        ${list.map((it) => {
    const line = itemLine(it);
    const a = it.again;
    const more = [a.courier ? t('help.again.courier', { name: a.courier }) : '', a.trackingNumber ? t('help.again.tracking', { n: a.trackingNumber }) : ''].filter(Boolean);
    return `<p class="help-again-row"><strong>${line.name}</strong>: ${esc(againText(a))}${more.length ? `<br><span class="muted small">${more.map((m) => `<bdi>${esc(m)}</bdi>`).join(window.POD.sep())}</span>` : ''}</p>`;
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
        <span class="help-pick-text"><strong>${esc(window.POD.num(i + 1))}. ${line.name}${giftTag(item)}</strong>${line.more ? `<span>${line.more}</span>` : ''}</span></label>`;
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
