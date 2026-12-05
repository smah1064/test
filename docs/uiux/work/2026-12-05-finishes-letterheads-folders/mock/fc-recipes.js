/*
 * Lot C (prefix fc-), #340: the steps of each shot, run inside the local copy's editor page (window.FC_RECIPES), after
 * fc-stage.js. A recipe is the state a customer would have reached, said in the editor's own terms; fc-frames.js lists
 * which recipe makes which picture, in which language and at which size. The sample numbers are finish-data.js's
 * (folder.cases): 12,000 the pack of 1,000; +2,000 the black card; hot foil +2,400 a colour; raised gloss +2,600.
 */
(function () {
  'use strict';
  const F = window.FC, P = window.FINISH_PARTS, D = window.FINISH_DATA, C = F.CASES;
  const fo = D.folder, prices = fo.finishPrices[1000];
  const L = () => F.S.lang;
  // the totals of each state, added up from the data (never typed)
  const sum = { white: 12000, moved: fo.cases.moved.total, two: fo.cases.moved.total + prices.hotfoil, black: fo.cases.black.total, back: fo.cases.black.total - fo.blackCard.per1000 };
  const add = { moved: prices.hotfoil, two: 2 * prices.hotfoil, black: fo.cases.black.finishes };
  const cards = (part, o) => P.opts(Object.assign({ lang: L(), partName: F.label(part), prices, off: { plain: { paper: 'black' } } }, o));
  /** The black card's chrome with nothing selected. state: 'moved' | 'two' | 'black'. */
  const blackDress = (state, o) => () => {
    o = o || {};
    F.pill(null);
    F.note(o.note !== false);
    F.chip({ count: state === 'moved' ? 1 : state === 'two' ? 2 : 3, price: add[state] });
    F.checkChip(o.check || 'warn', 1);
    F.total(sum[state], 1000, 'black');
    F.meter(o.meter !== false);
  };

  const R = {
    // f31: 250 folders on «أبيض مطفي»: the black swatch greyed with «من ١٬٠٠٠» in the name line
    async under(o) {
      await F.scene(C.under);
      await F.openSheet();
      const dress = () => { F.pill({ layer: 'print', greyed: true }); F.checkChip('ok'); F.sheetDress({ blackOff: true }); };
      await F.settle(dress);
      if (o && o.ask) F.askMin();
    },
    // f32: 1,000 on «أبيض مطفي», the design before the move (Print layer); sheet: the black swatch live
    async white(o) {
      await F.scene(C.white);
      if (o && o.sheet) await F.openSheet();
      const dress = () => { F.pill({ layer: 'print' }); F.checkChip('ok'); };
      await F.settle(dress);
      if (o && o.move) F.askMove();
    },
    // f34: right after the move: every part hot foil gold, the photo hidden, the toast with «تراجع», the line in the pill's slot
    async moved(o) {
      await F.scene(C.moved);
      if (o && o.sheet) {
        await F.openSheet();
        const dress = () => { blackDress('moved', { meter: false })(); F.sheetDress({ blackOn: true }); };
        await F.settle(dress);
        if (o.packs) await F.scrollTo('#sizes', 6); else await F.scrollTo('#color-label', 10);
        return;
      }
      await F.settle(blackDress('moved'));
      F.toast(F.t('black.moved'), undefined, true);
    },
    // f35 (1): the tagline selected on black: the five cards, «عادي» greyed with its tag, hot foil chosen and in use
    async tagCards() {
      await F.scene(C.moved);
      await F.select('tagline');
      const dress = () => {
        blackDress('moved', { note: false, meter: false })(); F.noInkBar();
        F.strip(F.noInk() + cards('tagline', { chosen: 'hotfoil', inUse: ['hotfoil'] }));
      };
      await F.settle(dress);
    },
    // f35 (2): hot foil's six colours in the cards' place, white chosen; gold carries the tick (it is in the design)
    async tagColours() {
      await F.scene(C.two);
      await F.select('tagline');
      const dress = () => {
        blackDress('two', { note: false, meter: false })(); F.noInkBar();
        F.strip(F.noInk() + P.colours({ lang: L(), finish: 'hotfoil', price: prices.hotfoil, chosen: 'white', inUse: ['gold'] }) + F.line('foil.tickNote'));
      };
      await F.settle(dress);
    },
    // f36 (1): the band in raised gloss on black (lilac), black.clearNote in the one line
    async bandGloss() {
      await F.scene(C.black);
      await F.select('band');
      const dress = () => {
        blackDress('black', { note: false, meter: false })(); F.noInkBar();
        F.strip(F.noInk() + cards('band', { chosen: 'raisedgloss', inUse: ['raisedgloss', 'hotfoil'] }) + F.line('black.clearNote'));
      };
      await F.settle(dress);
    },
    // f36 (2): a word selected: the bar without the colour button and the text styles, black.noInk at the top
    async nameBar() {
      await F.scene(C.black);
      await F.select('name');
      const dress = () => {
        blackDress('black', { note: false, meter: false })(); F.noInkBar();
        F.strip(F.noInk() + cards('name', { chosen: 'hotfoil', inUse: ['raisedgloss', 'hotfoil'] }));
      };
      await F.settle(dress);
    },
    // f37 (1): a photo picked with the Image tool: refused with today's red toast
    async photo() {
      await F.scene(C.black);
      await F.settle(blackDress('black'));
      F.toast(F.t('black.photo'), 'error', false);
    },
    // f37 (2): the "more" list: the AI row greyed with its tag
    async more() {
      await F.scene(C.black);
      await F.settle(blackDress('black'));
      await F.moreList();
    },
    // f37 (3): the layers list: the photo is there, tagged «متخبّي على الكارت الأسود»
    async layers() {
      await F.scene(C.black);
      await F.settle(blackDress('black'));
      await F.layersSheet();
    },
    // f37 (4): the check sheet: the meter's rows, the one warning, the legend
    async check() {
      await F.scene(C.black);
      await F.settle(blackDress('black'));
      await F.checkSheet([{ level: 'warn', text: F.t('black.check.photos.one') }]);
      blackDress('black', { meter: false })(); F.base();
    },
    // f38 / f39 (1366): the black folder, the whole outside, both bands labelled; the panel with the worst meter row and the
    // list; the AI tool greyed. The hidden photo is deleted here, so nothing is left to check: the chip reads «جاهز للتنفيذ».
    async outside() {
      await F.scene(Object.assign({}, C.black, { labels: { fold: true, edge: true } }));
      const cs = fo.cases.black;
      const dress = () => {
        F.checkChip('make');
        F.total(cs.total, 1000, 'black');
        F.sheetDress({ blackOn: true });
        F.panelList({ qty: cs.qty, pack: cs.pack, paper: { name: F.t('paper.blackcard'), price: cs.paperPrice }, rows: D.passes.filter((p) => cs.partsOf[p]).map((p) => ({ pass: p, parts: cs.partsOf[p].length, price: prices[p.split('-')[0]] })), lamination: true, total: cs.total });
        F.meter(true);
        F.aiToolOff();
      };
      await F.settle(dress);
      const m = document.getElementById('fc-meter'), sc = document.querySelector('.panel-scroll');
      await F.scrollTo('.fc-list-field', Math.round(m.getBoundingClientRect().bottom - sc.getBoundingClientRect().top) + 2);
    },
    // f41: back on «أبيض مطفي»: the finishes stay, the photo is back, the pill is back on «طباعة», the toast with «تراجع»
    async back() {
      await F.scene(C.back);
      const dress = () => { F.pill({ layer: 'print' }); F.note(false); F.chip({ count: 3, price: add.black }); F.checkChip('warn', 1); F.total(sum.back, 1000, 'matte'); F.meter(true); };
      await F.settle(dress);
      F.toast(F.t('black.off', { paper: F.paperName('matte') }), undefined, true);
    }
  };
  window.FC_RECIPES = R;
})();
