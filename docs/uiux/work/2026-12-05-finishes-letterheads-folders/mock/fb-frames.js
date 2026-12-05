// Lot B (prefix fb-), #340: the 13 frames of the lot, each as the steps that put its state on TODAY'S REAL EDITOR (fb-editor.js,
// fb-stage.js). Run by fb-shoot.js. Every word comes from finish-words.js (FB.t) or the page's own dictionary (FB.site); every
// number from finish-data.js (samples) or counted from the drawing. Nothing here types a sentence.
//
// A frame: { id, product, lang, width, height, run(h) }. h.ev(fn, arg) runs in the page; h.shot(name, opt) checks the page by
// script and writes img/<name>.png (opt.clip: [top selector, bottom selector, pad] or a rect; opt.skip: checks left out, each
// with its reason in the notes); h.whole(name, from, to) writes the sheet's content unrolled (a picture, not a screen).
'use strict';

const PHONE = { width: 360, height: 780 };
const DESK = { width: 1366, height: 768 };

// the four finishes of the main case as the product sheet's rows say them when in use (ux-spec 15.3)
const USED_MAIN = { spotuv: { price: 600, parts: 1 }, raisedgloss: { price: 900, parts: 1 }, raisedfoil: { price: 1100, colours: ['gold'] }, hotfoil: { price: 800, colours: ['silver'] } };

module.exports = [
  // ------------------------------------------------------------------------------------------------------------------
  // f01  Letterhead, product sheet, 1,000 sheets: the four information rows, the help line, the button; nothing used
  {
    id: 'f01', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'print' });
        FB.checkChip('ok');
        await FB.sheet('product');
        FB.field({ state: 'live' });
        await FB.scrollTo('#fb-finish-label', 6);
      });
      await h.shot('f01-ar-360');
      await h.ev(() => FB.scrollEnd('.fb-finish-field', 10));
      await h.shot('f01-ar-360-2-end');
      await h.whole('f01-ar-360-3-whole', '#fb-sizes-label', '.fb-finish-field');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f08  The list «التشطيبات في تصميمك»: pack, four rows, total; one row tapped (its parts marked)
  {
    id: 'f08', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'finishes', case: 'main', bands: true, marked: ['logo'] });
        FB.pill({ layer: 'finishes' });
        FB.chip({ count: 4, price: 3400 });
        FB.checkChip('ok');
        FB.total(4900);
        await FB.room(144);
        FB.meter('stage');
        FB.list({ case: 'main', tapped: 'raisedfoil-gold' });
      });
      await h.shot('f08-ar-360');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f22  Under 1,000: the product sheet at 500 sheets: the same rows with the tag, the reason, the full-width button
  {
    id: 'f22', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('500');
        await FB.scene({ design: 'letterhead', view: 'print' });
        FB.checkChip('ok');
        await FB.sheet('product');
        FB.field({ state: 'min' });
        await FB.scrollTo('#fb-finish-label', 6);
      });
      await h.shot('f22-ar-360');
      await h.ev(() => FB.scrollEnd('.fb-finish-field', 10));
      await h.shot('f22-ar-360-2-end');
      await h.whole('f22-ar-360-3-whole', '#fb-sizes-label', '.fb-finish-field');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f23  Under 1,000: the pill's greyed half tapped: the dialog
  {
    id: 'f23', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('500');
        await FB.scene({ design: 'letterhead', view: 'print' });
        FB.checkChip('ok');
        FB.pill({ layer: 'print', greyed: true });
        await FB.room(108);
        const w = FB.words, D = FINISH_DATA, u = D.letterhead.cases.under;
        FB.ask({ title: ['finish.minAsk.title.sheets', { n: w.n(u.goTo) }], text: [['finish.minWhy.sheets', { n: w.n(D.min) }]], yes: ['finish.minGo.sheets', { n: w.n(u.goTo), price: w.money(u.goPrice) }], no: ['finish.minAsk.no'] });
        await new Promise((r) => setTimeout(r, 350));
      });
      await h.shot('f23-ar-360');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f24  After «خلّيها ١٬٠٠٠ ورقة»: the toast with «تراجع»; the pill's half and the rows live
  {
    id: 'f24', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('500');
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'print' });
        FB.checkChip('ok');
        FB.pill({ layer: 'print' });
        await FB.room(108);
        FB.toast('finish.minDone.sheets', { n: FB.words.n(1000) }, '', true);
      });
      await h.shot('f24-ar-360');
      // the same moment when she pressed the button in the product sheet (f22): the rows live, the toast just above the sheet
      await h.ev(async () => {
        await FB.sheet('product');
        FB.field({ state: 'live' });
        await FB.scrollTo('#fb-finish-label', 6);
        FB.toast('finish.minDone.sheets', { n: FB.words.n(1000) }, '', true, 'sheet');
      });
      await h.shot('f24-ar-360-2-rows');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f25  Under 1,000 in the docked panel (folder, 250): twin of f22 by script
  {
    id: 'f25', product: 'folders', lang: 'en', ...DESK,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('250');
        await FB.scene({ design: 'folder', view: 'print' });
        FB.checkChip('ok');
        FB.blackOff();
        FB.field({ state: 'min' });
        FB.methodChips({ layer: 'print', greyed: true });
        await FB.scrollTo('#fb-colour-label', 8);
      });
      await h.shot('f25-en-1366');
      await h.ev(() => FB.scrollEnd('#method-field', 12));
      await h.shot('f25-en-1366-2-row');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f26  Lowering to 500 with four finishes: the dialog
  {
    id: 'f26', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async (used) => {
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'print', case: 'main' });
        FB.checkChip('ok');
        FB.total(4900);
        await FB.sheet('product');
        FB.field({ state: 'live', used, sum: { count: 4, price: 3400 } });
        await FB.scrollTo('#fb-sizes-label', 6);
        const w = FB.words, D = FINISH_DATA;
        FB.ask({ title: ['finish.less.title', { n: w.n(D.min) }], text: [['finish.less.body.sheets', { n: w.n(D.min), have: w.copies(500) }], ['finish.less.only.one']], yes: ['finish.less.yes'], no: ['finish.less.no.sheets', { n: w.n(D.min) }] });
        await new Promise((r) => setTimeout(r, 350));
      }, USED_MAIN);
      await h.shot('f26-ar-360');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f27  After it: the canvas without finishes, the toast; and back at 1,000: finish.kept with its two buttons, stacked
  {
    id: 'f27', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      // (a) right after «كمّل من غير تشطيبات»: 500 sheets, the sheet still open, the toast just above it
      await h.ev(async () => {
        await FB.pack('500');
        await FB.scene({ design: 'letterhead', view: 'print', hide: ['line'] }); // (the line is a finish only: hidden; the foil parts are back in their print colour)
        FB.checkChip('ok');
        await FB.sheet('product');
        FB.field({ state: 'min', kept: { count: 4 } });
        await FB.scrollTo('#fb-finish-label', 6);
        FB.toast('finish.less.done', { n: FB.words.n(1000) }, '', true, 'sheet');
      });
      await h.shot('f27-ar-360');
      await h.ev(() => FB.scrollEnd('.fb-finish-field', 10));
      await h.shot('f27-ar-360-2-end');
      // (b) the sheet closed: the design as it will be made, the pill's half greyed again
      await h.ev(async () => {
        document.querySelectorAll('#toast-root .toast').forEach((e) => e.remove());
        await FB.sheet(null);
        FB.pill({ layer: 'print', greyed: true });
        await FB.room(108);
      });
      await h.shot('f27-ar-360-3-design');
      // (c) back at 1,000: nothing is added by itself; the notice with its two buttons, then the live rows
      await h.ev(async () => {
        FB.pill(null);
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'print', hide: ['line'] });
        await FB.sheet('product');
        FB.field({ state: 'live', kept: { count: 4, price: 3400 } });
        await FB.scrollTo('#fb-finish-label', 6);
      });
      await h.shot('f27-ar-360-4-kept');
      await h.whole('f27-ar-360-5-whole', '#fb-sizes-label', '.fb-finish-field');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f28  Checks: the sheet with all the meter rows, a warning (9 pt in hot foil), a stop (edge), two finishes too close, the legend
  {
    id: 'f28', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      const facts = await h.ev(async () => {
        const D = FINISH_DATA, w = FB.words;
        await FB.pack('1000');
        const passes = { band: 'spotuv', name: 'raisedgloss', logo: 'raisedfoil-gold', line: 'hotfoil-silver', address: D.letterhead.parts.find((p) => p.id === 'address').passInCheckFrame };
        await FB.scene({ design: 'letterhead', view: 'finishes', bands: true, edge: true, passes, stop: ['band'] });
        FB.pill({ layer: 'finishes' });
        FB.chip({ count: 4, price: 3400 });
        FB.total(4900);
        await FB.room(144);
        const gap = FB.gapMm('address', 'band');
        FB.checkChip('bad', 3);
        await FB.sheet('check');
        const rows = FB.meter('sheet');
        const art = { edge: 6.4, mixMin: 5, warnPt: 10 }; // edge: the product's safe line today; mixMin, warnPt: SAMPLES of mine (the printer's numbers)
        const inUse = FB.checks([
          { level: 'error', marks: ['spotuv'], key: 'finish.check.edge', vars: { name: w.name('band'), mm: w.n(art.edge) } },
          { level: 'warn', marks: ['hotfoil-silver'], key: 'finish.check.textWarn', vars: { name: w.name('address'), pt: w.pt(9), finish: w.pass('hotfoil-silver'), min: w.pt(art.warnPt) } },
          { level: 'warn', marks: ['hotfoil-silver', 'spotuv'], key: 'finish.check.mixGap', vars: { a: w.name('address'), b: w.name('band'), mm: w.n(gap), min: w.n(art.mixMin) } }
        ]);
        await FB.scrollTo('#sec-check', 0);
        return { gap, rows, inUse, info: FB.info() };
      });
      h.say('f28 counted from the drawing: ' + JSON.stringify(facts));
      await h.shot('f28-ar-360');
      await h.ev(() => FB.scrollTo('#check-list', 8));
      await h.shot('f28-ar-360-2-list');
      await h.ev(() => FB.scrollEnd('#check-legend', 14));
      await h.shot('f28-ar-360-3-legend');
      await h.whole('f28-ar-360-4-whole', '#fb-meter', '#check-legend');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f29  A stop at add to cart; a part waiting for its finish; the "please check" dialog for warnings only (crops)
  {
    id: 'f29', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      // (1) a stop: no dialog; the Finishes layer opens, the red part is selected, the red toast, the check chip red
      await h.ev(async () => {
        const D = FINISH_DATA;
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'finishes', case: 'main', bands: true, edge: true, stop: ['band'] });
        FB.pill({ layer: 'finishes' });
        FB.chip({ count: 4, price: 3400 });
        await FB.select('band');
        FB.floatBar(false); // (today's copy / delete bar sits right under a selected part and would cover this low band and its outline)
        FB.strip({ part: FB.words.raw('band'), cards: { chosen: 'spotuv', prices: D.letterhead.finishPrices[1000], inUse: ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'] } });
        await FB.room(108);
        FB.total(4900);
        FB.checkChip('bad', 1);
        FB.toast('finish.stop.one', { side: FB.words.side() }, 'error');
      });
      await h.shot('f29-ar-360-1-stop');
      // (2) a finish-only shape just added on the Finishes layer, no finish in use to take: it waits in the stop outline.
      //     (a) as the spec has it: the finish row open at once, finish.pickOne in the note slot
      await h.ev(async () => {
        const D = FINISH_DATA;
        document.querySelectorAll('#toast-root .toast').forEach((e) => e.remove());
        await FB.select(null);
        FB.strip(null);
        await FB.scene({ design: 'letterhead', view: 'finishes', bands: true, more: [{ id: 'new', x: 70, y: 130, w: 70, h: 70 }], stop: ['new'], waiting: ['new'] });
        FB.chip(null);
        await FB.select('new');
        FB.floatBar(false);
        FB.strip({ part: POD.tr(POD_DESIGN.SHAPES.square.name), cards: { chosen: null, deleteCard: true, prices: D.letterhead.finishPrices[1000] } });
        await FB.room(108);
        FB.note('finish.pickOne');
        FB.total(1500);
        FB.checkChip('bad', 1);
      });
      await h.shot('f29-ar-360-2-waiting');
      //     (b) NOT in the spec, drawn for the UX designer to choose: the same line as the one line under the cards, the note slot empty
      await h.ev(async () => {
        const D = FINISH_DATA;
        FB.note(null);
        FB.strip({ part: POD.tr(POD_DESIGN.SHAPES.square.name), cards: { chosen: null, deleteCard: true, prices: D.letterhead.finishPrices[1000] },
          why: '<p class="gloss-why" role="status">' + FINISH_PARTS.esc(FB.t('finish.pickOne')) + '</p>' });
        await FB.room(108);
      });
      await h.shot('f29-ar-360-2b-waiting-line');
      // (3) warnings only: today's "please check" dialog with the finish lines
      await h.ev(async () => {
        const w = FB.words;
        await FB.select(null);
        FB.floatBar(true);
        FB.strip(null);
        const passes = { band: 'spotuv', name: 'raisedgloss', logo: 'raisedfoil-gold', line: 'hotfoil-silver', address: 'hotfoil-silver' };
        await FB.scene({ design: 'letterhead', view: 'print', passes });
        FB.pill({ layer: 'print' });
        FB.chip({ count: 4, price: 3400 });
        await FB.room(108);
        FB.total(4900);
        FB.checkChip('warn', 2);
        const gap = FB.gapMm('address', 'band');
        FB.checkAsk([
          { key: 'finish.check.textWarn', vars: { name: w.name('address'), pt: w.pt(9), finish: w.pass('hotfoil-silver'), min: w.pt(10) } },
          { key: 'finish.check.mixGap', vars: { a: w.name('address'), b: w.name('band'), mm: w.n(gap), min: w.n(5) } }
        ]);
        await new Promise((r) => setTimeout(r, 300));
      });
      await h.shot('f29-ar-360-3-ask');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f30  Greyed in the row: a finish that does not go with kraft; the limit reached (crops)
  {
    id: 'f30', product: 'folders', lang: 'ar', ...PHONE,
    async run(h) {
      // (1) folder on kraft, the small logo selected, the greyed «فويل بارز» tapped
      await h.ev(async () => {
        const D = FINISH_DATA, w = FB.words;
        await FB.pack('1000');
        await FB.paper('kraft');
        await FB.scene({ design: 'folder', view: 'finishes', paper: 'kraft', bands: true });
        FB.pill({ layer: 'finishes' });
        await FB.select('logoSmall');
        const off = {};
        Object.keys(D.folder.notWith).forEach((f) => { if (D.folder.notWith[f].indexOf('kraft') >= 0) off[f] = { paper: 'kraft' }; });
        FB.strip({ part: w.raw('logoSmall'), cards: { chosen: 'plain', prices: D.folder.finishPrices[1000], off },
          why: '<p class="gloss-why" role="status"><span>' + FINISH_PARTS.esc(FB.t('finish.notWith', { finish: w.finish('raisedfoil'), paper: w.paper('kraft') })) + '</span><button type="button" class="link-btn fb-link">' + FINISH_PARTS.esc(FB.t('finish.changePaper')) + '</button></p>' });
        await FB.room(108);
        FB.checkChip('ok');
      });
      await h.shot('f30-ar-360-1-kraft');
    }
  },
  {
    id: 'f30b', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      // (2) the limit reached (a SAMPLE limit of five): the colours not in use are greyed, those in use stay free
      await h.ev(async () => {
        const D = FINISH_DATA, w = FB.words, limit = 5;
        await FB.pack('5000');
        await FB.scene({ design: 'letterhead', view: 'finishes', case: 'biggest', bands: true });
        FB.pill({ layer: 'finishes' });
        FB.chip({ count: 5, price: 17000 });
        await FB.select('tagline');
        FB.floatBar(false); // (today's copy / delete bar would lie over this small part)
        const used = ['gold', 'silver'];
        FB.strip({ part: w.raw('tagline'), colours: { finish: 'raisedfoil', price: D.letterhead.finishPrices[5000].raisedfoil, inUse: used, off: D.foilColours.raisedfoil.filter((c) => used.indexOf(c) < 0), back: true },
          why: '<p class="gloss-why" role="status">' + FINISH_PARTS.esc(FB.t('finish.max.few', { n: w.n(limit) })) + '</p>' });
        await FB.room(108);
        FB.total(23000);
        FB.checkChip('ok');
      });
      await h.shot('f30-ar-360-2-limit');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f43  Folder on Matte white (Journey E): a border across the spine in red with its check; the paper question (crops)
  {
    id: 'f43', product: 'folders', lang: 'en', ...DESK,
    async run(h) {
      await h.ev(async () => {
        const D = FINISH_DATA, w = FB.words, cs = D.folder.cases.white;
        await FB.pack('1000');
        await FB.scene({ design: 'folder', view: 'finishes', bands: true, passes: { logo: 'raisedfoil-gold' }, more: [{ id: 'border', shape: 'frame', x: 198, y: 96, w: 232, h: 48, t: 1.6, pass: 'spotuv' }], stop: ['border'] });
        FB.field({ state: 'live', used: { spotuv: { price: 1800, parts: 1 }, raisedfoil: { price: 3200, colours: ['gold'] } }, sum: { count: 2, price: 5000 } });
        FB.methodChips({ layer: 'finishes' });
        FB.total(cs.total);
        FB.checkChip('bad', 1);
        FB.meter('panel');
        FB.checks([{ level: 'error', marks: ['spotuv'], key: 'finish.check.fold', vars: { name: w.quote(FB.site('panel.shape')), mm: w.n(6) } }], { fold: true });
        await FB.scrollEnd('#sec-check', 4);
      });
      await h.shot('f43-en-1366-1-fold');
      // (2) the border moved off the fold; he chooses Glossy white: the paper is not changed; the dialog names what would be lost
      await h.ev(async () => {
        const w = FB.words;
        await FB.scene({ design: 'folder', view: 'finishes', bands: true, passes: { logo: 'raisedfoil-gold' }, more: [{ id: 'border', shape: 'frame', x: 232, y: 96, w: 196, h: 48, t: 1.6, pass: 'spotuv' }] });
        FB.checkChip('ok');
        FB.checks([], { fold: true });
        document.querySelector('.panel-scroll').scrollTop = 0;
        FB.ask({ title: ['finish.paperAsk.title', { paper: w.paper('gloss') }], text: [['finish.paperAsk.body', { list: w.pass('raisedfoil-gold'), paper: w.paper('gloss') }]], yes: ['finish.paperAsk.yes'], no: ['finish.paperAsk.no', { paper: w.paper('matte') }] });
        await new Promise((r) => setTimeout(r, 350));
      });
      await h.shot('f43-en-1366-2-paper');
    }
  },
  // ------------------------------------------------------------------------------------------------------------------
  // f54  Refusals: the server's sentences in today's red toast; offline on save (crops)
  {
    id: 'f54', product: 'letterhead', lang: 'ar', ...PHONE,
    async run(h) {
      await h.ev(async () => {
        await FB.pack('500');
        await FB.scene({ design: 'letterhead', view: 'print', case: 'main' });
        FB.pill({ layer: 'print', greyed: true });
        await FB.room(108);
        FB.checkChip('ok');
        FB.toast('finishMin', { n: FB.words.n(1000) }, 'error');
      });
      await h.shot('f54-ar-360-1-min', { clip: 'foot', lift: 330 });
      await h.ev(async () => {
        await FB.pack('1000');
        await FB.scene({ design: 'letterhead', view: 'print', case: 'main' });
        FB.pill({ layer: 'print' });
        FB.chip({ count: 4, price: 3400 });
        await FB.room(108);
        FB.total(4900);
        FB.toast('finishOff', null, 'error');
      });
      await h.shot('f54-ar-360-3-off', { clip: 'foot', lift: 330 });
      // no connection on save: what today's page says (msg.network, editor.js 3953); the spec names msg.requestFailed, which is
      // today's sentence when the server fails (drawn beside it with a status of 500): said in notes-fb.md
      await h.ev(() => FB.toast('msg.network', null, 'error', false, null, true));
      await h.shot('f54-ar-360-4-offline', { clip: 'foot', lift: 330 });
      await h.ev(() => FB.toast('msg.requestFailed', { status: POD.num(500) }, 'error', false, null, true));
      await h.shot('f54-ar-360-5-failed', { clip: 'foot', lift: 330 });
    }
  },
  {
    id: 'f54b', product: 'folders', lang: 'ar', ...PHONE,
    async run(h) {
      // blackInk: a design with ink sent for the black card (an old draft, or a call that skipped the editor)
      await h.ev(async () => {
        await FB.pack('1000');
        await FB.paper('black');
        await FB.scene({ design: 'folder', view: 'print', paper: 'black', passes: { logo: 'hotfoil-gold', name: 'hotfoil-gold', tagline: 'hotfoil-gold', band: 'hotfoil-gold', address: 'hotfoil-gold', logoSmall: 'hotfoil-gold' }, hide: ['photo'] });
        await FB.room(108);
        FB.checkChip('ok', 0, true);
        FB.toast('blackInk', null, 'error');
      });
      await h.shot('f54-ar-360-2-ink', { clip: 'foot', lift: 420 });
    }
  }
];
