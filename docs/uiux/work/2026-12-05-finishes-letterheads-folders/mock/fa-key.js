// Lot A (prefix fa-), #340: the sections of the key, written once for f14 (the key) and f15 (the key at phone scale, colour
// beside grey scale). Needs finish-draw.js, finish-data.js, finish-words.js, finish-parts.js, fa-lib.js.
// Every sample is a canvas drawn by FINISH_DRAW.sample() at its true size on screen (never scaled by CSS), and each one is
// checked against the size floor it stands for: a wrong tier is a console error, which the shoot script reports.
// The captions here are the sheet's own (a designer's key for Management), not words of the product.
(function () {
  const D = window.FINISH_DATA, FD = window.FINISH_DRAW, P = window.FINISH_PARTS, FA = window.FA;
  const L = FA.lang, p = FA.p;
  const PAPERS = ['white', 'cream', 'kraft', 'black'];
  const FOUR = ['spotuv', 'raisedgloss', 'hotfoil-gold', 'raisedfoil-gold'];
  const word = p(D.letterhead.companyShort);
  const face = () => getComputedStyle(document.body).fontFamily;
  // the sizes: «روافد» in Cairo; "Rawafed" in the page's English face (measured: the shorter side is the word's height)
  const fonts = () => (FA.ar ? { big: '700 44px Cairo', mid: '700 22px Cairo', small: '700 9px Cairo' } : { big: '700 36px ' + face(), mid: '700 17px ' + face(), small: '700 11px ' + face() });
  const TIER = { big: 'mark', mid: 'full', small: 'flat' };
  const paperName = (id) => p(D.papers[id].name);
  const words = {
    twoCues: ['The fill says the material: violet lines are clear gloss, metal is foil. The edge says the height: a shadow line at the lower right means raised.',
      'التعبئة بتقول الخامة: خطوط بنفسجي يعني لمعة شفافة، ومعدن يعني فويل. والحافة بتقول الارتفاع: خط ضل تحت على اليمين يعني بارز.'],
    four: ['The four finishes on each paper', 'الأربع تشطيبات على كل ورق'],
    fourCap: ['28 px and more on screen: the full look, with the mark at the top corner.', 'من 28 px على الشاشة: الشكل كامل، والعلامة في الركن اللي فوق.'],
    colours: ['The foil colours', 'ألوان الفويل'],
    coloursCap: ['A logo in each colour: hot foil and raised foil, on white and on the black card.', 'لوجو بكل لون: بصمة فويل وفويل بارز، على الأبيض وعلى الكارت الأسود.'],
    sizes: ['Every finish on the four papers, smaller', 'كل تشطيب على الأربع ورقات، بمقاس أصغر'],
    sizesCap: ['Top row: 12 to 27 px (the full look, no mark). Bottom row: under 12 px (an outline and a flat fill; holographic and glitter turn plain silver, and the name in the list tells them apart).',
      'الصف اللي فوق: من 12 لـ 27 px (الشكل كامل من غير علامة). الصف اللي تحت: أقل من 12 px (خط وتعبئة سادة؛ الهولوجرام والجليتر بيبقوا فضي سادة، والاسم في القايمة هو اللي بيفرّق).'],
    legend: ['The marks and the legend', 'العلامات والمفتاح'],
    marksCap: ['The mark: the glyph says the material (sparkle: clear gloss; dot: foil in its colour), the disc says the height (a crescent at the lower right: raised).',
      'العلامة: الرسمة بتقول الخامة (نجمة: لمعة شفافة؛ نقطة: فويل بلونه)، والدايرة بتقول الارتفاع (هلال تحت على اليمين: بارز).'],
    bandCap: ['The no-finish band on each paper, and its entry in the legend (stronger lines on cream and kraft, white lines on the black card).',
      'منطقة «ممنوع التشطيبات» على كل ورق، وشكلها في المفتاح (خطوط أقوى على الكريمي والكرافت، وخطوط بيضا على الكارت الأسود).'],
    whiteCap: ['White foil on white and on cream hardly shows: the picture says so honestly, and the check warns.', 'الفويل الأبيض على الأبيض والكريمي مش بيبان تقريبًا: الصورة بتقول كده بصراحة، والفحص بينبّه.'],
    hot: p(D.finishes.hotfoil.name), raised: p(D.finishes.raisedfoil.name)
  };

  /** One sample tile. what: a pass id or 'plain'; size: 'big' | 'mid' | 'small'; o: sample options (shape…). */
  function tile(what, paper, size, w, h, o) {
    const cv = FD.sample(what, Object.assign({ paper, text: word, font: fonts()[size], rtl: FA.ar, w, h, k: 2 }, o || {}));
    cv.className = 'fa-tile';
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', (what === 'plain' ? p(D.finishes.plain.name) : D.passName(what, L)) + ', ' + paperName(paper));
    if (what !== 'plain' && (!cv.finish || cv.finish.tier !== TIER[size])) console.error('fa-key: ' + what + ' on ' + paper + ' at ' + size + ' is drawn as "' + (cv.finish && cv.finish.tier) + '" (' + (cv.finish && cv.finish.short) + ' px), not "' + TIER[size] + '"');
    return cv;
  }
  const grid = (cls, nodes) => { const d = FA.el('<div class="' + cls + '"></div>'); nodes.forEach((n) => d.appendChild(n)); return d; };
  const fig = (cv, cap) => { const f = FA.el('<figure class="fa-fig"></figure>'); f.appendChild(cv); f.appendChild(FA.el('<figcaption>' + cap + '</figcaption>')); return f; };
  const paperHead = () => grid('fa-key4 fa-key-head', PAPERS.map((id) => FA.el('<span>' + paperName(id) + '</span>')));
  const sec = (parent, id, title, cap) => { const s = FA.el('<section class="fa-sec" id="' + id + '"><h2>' + p(title) + '</h2>' + (cap ? '<p class="fa-cap">' + p(cap) + '</p>' : '') + '</section>'); parent.appendChild(s); return s; };

  /** 1. The four finishes on each paper, at 28 px and more: two by two (clear above, foil below; flat first, raised second). */
  function four(parent, o) {
    const s = sec(parent, 'key-four', words.four, words.fourCap);
    ((o && o.papers) || PAPERS).forEach((paper) => {
      s.appendChild(FA.el('<h3 class="fa-key-paper">' + paperName(paper) + '</h3>'));
      // (English: "Rawafed" at the size the mark needs is 152 px wide, so the tiles take the whole column; nothing touches an edge)
      s.appendChild(grid(FA.ar ? 'fa-key2' : 'fa-key1', FOUR.map((x) => fig(tile(x, paper, 'big', FA.ar ? 168 : 344, 72), P.named(x, L, { short: true })))));
    });
    return s;
  }
  /** 2. The foil colours: the logo in each, hot foil and raised foil, on white and on the black card. */
  function colours(parent) {
    const s = sec(parent, 'key-colours', words.colours, words.coloursCap);
    s.appendChild(grid('fa-key4 fa-key-head', [words.hot + '<br>' + paperName('white'), words.raised + '<br>' + paperName('white'), words.hot + '<br>' + paperName('black'), words.raised + '<br>' + paperName('black')].map((h) => FA.el('<span>' + h + '</span>'))));
    Object.keys(D.colours).forEach((c) => {
      s.appendChild(FA.el('<p class="fa-key-name"><span class="foil-disc fa-disc" data-foil="' + c + '"></span>' + p(D.colours[c]) + '</p>'));
      const cell = (f, paper) => (D.foilColours[f].indexOf(c) >= 0 ? tile(f + '-' + c, paper, 'big', 80, 58, { shape: 'ring', sw: 36 }) : FA.el('<span class="fa-tile fa-none" style="width:80px;height:58px"></span>'));
      s.appendChild(grid('fa-key4', [cell('hotfoil', 'white'), cell('raisedfoil', 'white'), cell('hotfoil', 'black'), cell('raisedfoil', 'black')]));
    });
    s.appendChild(FA.el('<p class="gloss-why">' + p(words.whiteCap) + '</p>'));
    return s;
  }
  /** 3. Plain and the thirteen passes on the four papers, at 12 to 27 px and under 12 px. o.passes: a shorter list. */
  function sizes(parent, o) {
    const s = sec(parent, 'key-sizes', words.sizes, words.sizesCap);
    s.appendChild(paperHead());
    ((o && o.passes) || ['plain'].concat(D.passes)).forEach((x) => {
      s.appendChild(FA.el('<p class="fa-key-name">' + (x === 'plain' ? p(D.finishes.plain.name) : P.named(x, L)) + '</p>'));
      s.appendChild(grid('fa-key4', PAPERS.map((paper) => (x === 'plain' && paper === 'black' ? FA.el('<span class="fa-tile fa-ink-tile" style="width:80px;height:38px"><span class="gloss-tag">' + FA.t('black.tag') + '</span></span>') : tile(x, paper, 'mid', 80, 38)))));
      if (x !== 'plain') s.appendChild(grid('fa-key4', PAPERS.map((paper) => tile(x, paper, 'small', 80, 22))));
    });
    return s;
  }
  /** 4. The marks, the legend, and the no-finish band on each paper with its legend entry. */
  function legend(parent) {
    const s = sec(parent, 'key-legend', words.legend, words.marksCap);
    s.appendChild(grid('fa-grid2', FOUR.map((x) => FA.el('<span class="fa-named">' + P.mark(x) + p(D.finishes[x.split('-')[0]].name) + '</span>'))));
    s.appendChild(FA.el('<p class="fa-cap">' + p(['The legend with every finish', 'المفتاح بكل التشطيبات']) + '</p>'));
    s.appendChild(FA.el(P.legend(D.passes, L)));
    s.appendChild(FA.el('<p class="fa-cap">' + p(words.bandCap) + '</p>'));
    s.appendChild(paperHead());
    s.appendChild(grid('fa-key4', PAPERS.map((paper) => {
      // a corner of the sheet: the edge band along the top and the canvas's left side
      const c = FD.scratch(80, 46, 2);
      c.cx.fillStyle = FD.PAPERS[paper].hex; c.cx.fillRect(0, 0, 80, 46);
      FD.band(c.cx, 0, 0, 80, 12, { paper }); FD.band(c.cx, 0, 12, 12, 34, { paper });
      c.cv.style.width = '80px'; c.cv.style.height = '46px'; c.cv.className = 'fa-tile';
      c.cv.setAttribute('role', 'img'); c.cv.setAttribute('aria-label', FA.t('finish.legend.none') + ', ' + paperName(paper));
      return c.cv;
    })));
    PAPERS.forEach((paper) => { s.appendChild(FA.el('<p class="fa-key-name fa-key-leg"><span>' + paperName(paper) + '</span></p>')).appendChild(FA.el(P.legend([], L, { paper }))); });
    return s;
  }

  window.FA_KEY = { four, colours, sizes, legend, tile, words, PAPERS, FOUR };
})();
