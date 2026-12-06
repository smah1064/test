/*
 * Lot D (fd-), #340: the lot's sheets: several shots of one frame side by side, with captions. The shots themselves are made
 * on the local copy of today's real pages by fd-shoot.js (the one command at the top of notes-fd.md); this file only lays
 * them out. The captions are the designer's words about the picture, not the product's words: none of them is in a screen.
 * Every text is [English, Arabic]; a sheet takes its frame's language (?lang=en or ?lang=ar to change it).
 * Needs fd.css (the sheet's layout), and for f42's key the shared files (finish-draw.js, finish-data.js).
 */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  const SAMPLE = ['Sample numbers, not a quote: every price and every pack of 1,000 and more is a sample until a printer or workshop quotes.',
    'أرقام للتوضيح، مش عرض سعر: كل سعر وكل كمية من ١٬٠٠٠ وطالع مثال لحد ما المطبعة / الورشة تسعّر.'];
  const DRAWN = ['The frame, tabs, buttons and scene are today\'s real preview. The finishes are a drawing: in the built preview the light moves as the page turns, and it is tested on real phones before it goes live.',
    'الإطار والتبويبات والأزرار والمشهد هي المعاينة الحقيقية بتاعة النهارده. التشطيبات رسمة: في المعاينة اللي هتتبني النور بيتحرك مع لفّ الورقة، وبتتجرّب على موبايلات حقيقية قبل ما تنزل.'];

  const SHEETS = {
    f18: {
      lang: 'ar', title: ['f18 · Preview, 3D: the letterhead at three angles, and the close-ups from the chips', 'f18 · المعاينة، ثلاثي الأبعاد: الليترهيد من ٣ زوايا، والتقريب من الشرايح'], note: [DRAWN],
      strip: [
        { img: 'f18-ar-360-1.png', w: 360, b: ['1 · The band of light crosses', '١: شريط النور بيعدّي'], cap: ['The whole sheet with its four finishes in place, the light near the foot. This is all a whole A4 can show on a phone: the close-ups beside it show each finish.', 'الورقة كلها بالتشطيبات الأربعة في مكانها والنور قريب من آخرها. ده أكتر حاجة تقدر ورقة A4 كاملة تورّيها على موبايل: والتقريب في الصور اللي جنبها بيورّي كل تشطيب.'] },
        { img: 'f18-ar-360-2.png', w: 360, b: ['2 · The foil catches the light', '٢: الفويل بيلمع في النور'], cap: ['Turned a little: the light is on the logo, and the gold foil is brighter where it falls.', 'الورقة لفّت شوية: النور على اللوجو، والفويل الذهبي أفتح في مكان النور.'] },
        { img: 'f18-ar-360-3.png', w: 360, b: ['3 · Raised parts keep their edge', '٣: الأجزاء البارزة ليها حرف وضل'], cap: ['The light has moved off the head: the raised foil and the raised gloss keep a light edge and a small shadow; the flat gloss band at the foot now has the light.', 'النور بعد عن رأس الورقة: الفويل البارز واللمعة البارزة ليهم حرف فاتح وضل صغير؛ والنور دلوقتي على شريط اللمعة المسطّحة تحت.'] },
        { img: 'f18-ar-360-4-close-name.png', w: 360, b: ['4 · Chip: raised gloss', '٤: الشريحة: لمعة بارزة'], cap: ['The view comes close on the company name and the piece rocks slowly, so the light crosses it again and again. ', 'العرض بيقرّب على اسم الشركة والورقة بتتهز ببطء، فالنور بيعدّي عليها مرة بعد مرة.'] },
        { img: 'f18-ar-360-5-close-logo.png', w: 360, b: ['5 · Chip: raised gold foil', '٥: الشريحة: فويل بارز ذهبي'], cap: ['The same, close on the logo.', 'نفس الحاجة، قريب على اللوجو.'] },
        { img: 'f18-ar-360-6-close-band.png', w: 360, b: ['6 · Chip: flat gloss', '٦: الشريحة: لمعة مسطّحة'], cap: ['Close on the band at the foot.', 'قريب على الشريط اللي في آخر الصفحة.'] },
        { img: 'f18-ar-360-7-close-line.png', w: 360, b: ['7 · Chip: silver hot foil', '٧: الشريحة: بصمة فويل فضي'], cap: ['Close on the line under the name.', 'قريب على الخط اللي تحت الاسم.'] },
      ]
    },
    f19: {
      lang: 'en', stack: true, title: ['f19 · Preview, 3D, the biggest case: five finishes, with holographic', 'f19 · المعاينة، ثلاثي الأبعاد، أكبر حالة: خمس تشطيبات ومنهم الهولوجرام'], note: [DRAWN],
      strip: [
        { img: 'f19-en-1366-1.png', w: 1366, b: ['1 · The band of light crosses', '١: شريط النور بيعدّي'], cap: ['The light is on the company name (3D raised gloss) and the silver raised-foil line.', 'النور على اسم الشركة (لمعة بارزة 3D) وعلى خط الفويل البارز الفضي.'] },
        { img: 'f19-en-1366-2.png', w: 1366, b: ['2 · The foil catches the light', '٢: الفويل بيلمع في النور'], cap: ['Turned a little: the light is near the logo; the gold foil is brighter where it falls.', 'الورقة لفّت شوية: النور قريب من اللوجو والفويل الذهبي أفتح في مكانه.'] },
        { img: 'f19-en-1366-3.png', w: 1366, b: ['3 · Raised parts keep their edge', '٣: الأجزاء البارزة ليها حرف وضل'], cap: ['The light has moved off the head: raised foil and raised gloss keep a light edge and a small shadow; the light is now at the end of the flat gloss band at the foot.', 'النور بعد عن رأس الورقة: الفويل البارز واللمعة البارزة ليهم حرف فاتح وضل صغير؛ والنور دلوقتي على آخر شريط اللمعة المسطّحة تحت.'] }
      ]
    },
    f21: {
      lang: 'ar', title: ['f21 · Preview: three states', 'f21 · المعاينة: ٣ حالات'], note: [['Each crop is the real preview in that state, with the legend already in its place.', 'كل قصاصة هي المعاينة الحقيقية في الحالة دي، والمفتاح في مكانه.']],
      strip: [
        { img: 'f21-ar-360-1-loading.png', w: 360, b: ['1 · Loading', '١: بتحمّل'], cap: ['Today\'s loading state; the finishes in use are named under it from the start.', 'حالة التحميل بتاعة النهارده؛ والتشطيبات المستخدمة مكتوبة تحتها من الأول.'] },
        { img: 'f21-ar-360-2-no3d.png', w: 360, b: ['2 · 3D not supported', '٢: ثلاثي الأبعاد مش شغال'], cap: ['Today\'s sentence, then the new one: the Realistic view shows the finishes. Nothing turns, so the auto-rotate tick is not shown.', 'جملة النهارده، وتحتها الجملة الجديدة: المعاينة الواقعية بتورّي التشطيبات. مفيش حاجة بتلف، فعلامة الدوران التلقائي مش ظاهرة.'] },
        { img: 'f21-ar-360-3-still.png', w: 360, b: ['3 · "Reduce motion" is on', '٣: «تقليل الحركة» شغال'], cap: ['The sheet does not turn by itself (the tick is off); the hint asks her to drag.', 'الورقة مش بتلف لوحدها (العلامة مش متعلّمة)؛ والسطر بيقولها تسحب.'] }
      ]
    },
    f42: {
      lang: 'ar', title: ['f42 · The black folder\'s preview: Realistic, and 3D at three angles', 'f42 · معاينة الفولدر الأسود: الواقعية، وثلاثي الأبعاد من ٣ زوايا'],
      note: [DRAWN, ['This is the first picture of the preview look on the black card: the design-system specialist decides on it (ruling 20). The key under the phones shows that look alone, at three places of the light.', 'دي أول صورة لشكل المعاينة على الكارت الأسود: متخصص نظام التصميم هو اللي يقرر عليها (قرار ٢٠). والمفتاح تحت الموبايلات بيورّي الشكل ده لوحده، والنور في ٣ أماكن.']],
      strip: [
        { img: 'f42-ar-360-1-real.png', w: 360, b: ['1 · Realistic', '١: الواقعية'], cap: ['The folder laid open, the light at rest. Gold and white are hot foil; the band at the foot is 3D raised gloss, clear on black.', 'الفولدر مفتوح والنور ثابت. الذهبي والأبيض بصمة فويل؛ والشريط تحت لمعة بارزة 3D شفافة على الأسود.'] },
        { img: 'f42-ar-360-2-3d.png', w: 360, b: ['2 · 3D, turned one way', '٢: ثلاثي الأبعاد، لفّة ناحية'], cap: ['The light is on one end of the gloss band.', 'النور على طرف من شريط اللمعة.'] },
        { img: 'f42-ar-360-3-3d.png', w: 360, b: ['3 · 3D, facing', '٣: ثلاثي الأبعاد، من قدّام'], cap: ['The light crosses the middle of the band; the foils keep their colour.', 'النور بيعدّي في نص الشريط؛ والفويل محتفظ بلونه.'] },
        { img: 'f42-ar-360-4-3d.png', w: 360, b: ['4 · 3D, turned the other way', '٤: ثلاثي الأبعاد، لفّة الناحية التانية'], cap: ['The light is on the other panel\'s band.', 'النور على شريط الوش التاني.'] },
        { img: 'f42-ar-360-5-close-logo.png', w: 360, b: ['5 · Chip: gold hot foil', '٥: الشريحة: بصمة فويل ذهبي'], cap: ['Close on the gold foil.', 'قريب على الفويل الذهبي.'] },
        { img: 'f42-ar-360-6-close-band.png', w: 360, b: ['6 · Chip: raised gloss', '٦: الشريحة: لمعة بارزة'], cap: ['Close on the clear gloss band.', 'قريب على شريط اللمعة الشفاف.'] },
      ],
      key: true
    },
    f44: {
      lang: 'ar', title: ['f44 · Cart: the letterhead with four finishes', 'f44 · السلة: الليترهيد بأربع تشطيبات'], note: [SAMPLE],
      strip: [
        { img: 'f44-ar-360-1-closed.png', w: 360, b: ['1 · Folded', '١: مطوي'], cap: ['The first three finishes with their prices, then the button for the fourth. The item\'s total is always in view.', 'أول ٣ تشطيبات بأسعارهم، وبعدهم زرار الرابع. وإجمالي المنتج ظاهر دايمًا.'] },
        { img: 'f44-ar-360-2-open.png', w: 360, b: ['2 · Open', '٢: مفتوح'], cap: ['All four, each with its mark and price; the button now reads «اعرض أقل». Nothing above it moved.', 'الأربعة، كل واحد بعلامته وسعره؛ والزرار بقى «اعرض أقل». ومفيش حاجة فوقه اتحركت.'] }
      ]
    },
    f50: {
      lang: 'ar', title: ['f50 · Order page: both items with their finishes', 'f50 · صفحة الطلب: المنتجين بتشطيباتهم'], note: [SAMPLE],
      strip: [
        { img: 'f50-ar-360-1-closed.png', w: 360, b: ['1 · The whole page', '١: الصفحة كلها'], cap: ['Names only, no prices. The letterhead folds past three; the black folder has three, so nothing folds. Its line says the paper and the pack only: nothing is printed on black.', 'أسماء بس من غير أسعار. الليترهيد بيتطوي بعد ٣؛ والفولدر الأسود عنده ٣ فمفيش طي. وسطره فيه الورق والكمية بس: مفيش طباعة على الأسود.'] },
        { img: 'f50-ar-360-3-items-open.png', w: 360, b: ['2 · The letterhead\'s block open', '٢: تشطيبات الليترهيد مفتوحة'], cap: ['All four names; the button reads «اعرض أقل».', 'الأسماء الأربعة؛ والزرار بقى «اعرض أقل».'] }
      ]
    }
  };

  function page(id) {
    const s = SHEETS[id];
    const lang = q.get('lang') || s.lang;
    const p = (pair) => pair[lang === 'en' ? 0 : 1];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title = 'fd · ' + p(s.title) + ' (#340)';
    const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
    const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const gap = 16, pad = 12;
    const width = s.stack ? Math.max.apply(null, s.strip.map((f) => f.w)) : s.strip.reduce((n, f) => n + f.w, 0) + gap * (s.strip.length - 1);
    const main = document.getElementById('page');
    main.style.width = (width + pad * 2) + 'px';
    document.body.style.width = (width + pad * 2) + 'px';
    main.appendChild(el('<h1 class="fd-title">' + esc(p(s.title)) + '</h1>'));
    (s.note || []).forEach((n) => main.appendChild(el('<p class="fd-note">' + esc(p(n)) + '</p>')));
    const strip = el('<div class="fd-strip' + (s.stack ? ' fd-stack' : '') + '"></div>');
    s.strip.forEach((f) => strip.appendChild(el('<figure class="fd-fig" style="width:' + f.w + 'px"><img src="../img/' + f.img + '" width="' + f.w + '" alt="' + esc(p(f.b)) + '"><figcaption><b>' + esc(p(f.b)) + '</b>' + esc(p(f.cap)) + '</figcaption></figure>')));
    main.appendChild(strip);
    if (s.key) key(main, lang, p, el, esc);
    window.FD_SHEET.width = width + pad * 2;
  }

  /** f42's key: the preview look alone on the black card, every clear gloss and the folder's foils, the light at three places. */
  function key(main, lang, p, el, esc) {
    const FD = window.FINISH_DRAW, D = window.FINISH_DATA;
    main.appendChild(el('<h2 class="fd-title" style="margin-top:20px">' + esc(p(['The preview look on the black card, alone (drawn here by the shared still(), nothing added)', 'شكل المعاينة على الكارت الأسود لوحده (مرسوم هنا بـ still() المشتركة، من غير أي إضافة)'])) + '</h2>'));
    main.appendChild(el('<p class="fd-note">' + esc(p(['Each tile is 150 × 56 px of black card. Flat gloss is not in this folder; it is here because the check asked how it shows on black.', 'كل مربع ١٥٠ × ٥٦ بكسل من الكارت الأسود. اللمعة المسطّحة مش في الفولدر ده؛ موجودة هنا عشان المراجعة سألت شكلها إيه على الأسود.'])) + '</p>'));
    const lights = [{ v: -0.3, n: ['Light away', 'النور بعيد'] }, { v: FD.SHINE.bandAt, n: ['Light at rest (Realistic)', 'النور ثابت (الواقعية)'] }, { v: 0.5, n: ['Light on the part', 'النور على الجزء'] }];
    const rows = [
      { pass: 'spotuv', shape: 'bar' }, { pass: 'raisedgloss', shape: 'bar' },
      { pass: 'hotfoil-gold', word: true }, { pass: 'hotfoil-white', word: true }
    ];
    const grid = el('<div class="fd-key" style="grid-template-columns: auto repeat(3, 150px)"></div>');
    grid.appendChild(el('<span></span>'));
    lights.forEach((l) => grid.appendChild(el('<span class="fd-key-h">' + esc(p(l.n)) + '</span>')));
    rows.forEach((r) => {
      grid.appendChild(el('<span class="fd-key-n">' + FD.markHtml(r.pass) + '<span>' + esc(D.passName(r.pass, lang)) + '</span></span>'));
      lights.forEach((l) => {
        const o = { paper: 'black', mode: 'still', light: l.v, w: 150, h: 56, k: 2 };
        if (r.word) { o.text = D.t(D.folder.companyShort, lang); o.font = '700 17px Cairo, sans-serif'; o.rtl = lang !== 'en'; } else { o.shape = 'bar'; o.sw = 110; o.sh = 14; }
        grid.appendChild(FD.sample(r.pass, o));
      });
    });
    main.appendChild(grid);
  }

  window.FD_SHEET = { page, SHEETS };
})();
