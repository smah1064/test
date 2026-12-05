/*
 * Lot C (prefix fc-), #340: the lot's sheet pages. A page lays the shots of its frames side by side, each under its caption,
 * so a frame with several states is one picture. The shots themselves are made on the local copy's real editor by
 * fc-shoot.js (see fc-stage.js for what is today's and what is the mock's). ?lang=en shows the English shots where a frame
 * has them. Captions are the designer's notes, not the site's words.
 */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  // [frame]: { lang(s) it exists in, title, sub, shots: [[file suffix, caption title, caption note]] }; every text is [English, Arabic]
  const FRAMES = {
    f31: { langs: ['ar'], width: 360, title: ['f31 · Under 1,000: the black card is greyed', 'f31 · أقل من ١٬٠٠٠: الكارت الأسود باهت'],
      sub: ['Folder, 250 on Matte white. Sample prices.', 'فولدر، ٢٥٠ على أبيض مطفي. الأسعار عيّنات.'],
      shots: [
        ['1-swatch', ['1. The product sheet', '١. شيت المنتج'], ['The fourth paper is greyed: a dashed ring, and its name with the tag at the end of the paper line. No line under the papers.', 'الورق الرابع باهت: حلقة متقطعة، واسمه وعلامته في آخر سطر الورق. مفيش سطر تحت الورق.']],
        ['2-dialog', ['2. She taps it: the dialog', '٢. داست عليه: الحوار'], ['Today\'s dialog: the reason, then one button that makes it 1,000 with the price, and "Not now". Nothing changes until she chooses.', 'حوار النهارده: السبب، وزرار يخلّيها ١٬٠٠٠ بالسعر، و«مش دلوقتي». مفيش حاجة بتتغير قبل ما تختار.']]
      ] },
    f32: { langs: ['ar'], width: 360, title: ['f32 · 1,000 on Matte white: before the move', 'f32 · ١٬٠٠٠ على أبيض مطفي: قبل النقل'],
      sub: ['The sample design printed in colour: logo, name, tagline, a photo, a band; the address on the back.', 'التصميم العيّنة مطبوع ألوان: لوجو، اسم، جملة، صورة، شريط؛ والعنوان على الضهر.'],
      shots: [
        ['1-canvas', ['1. The design', '١. التصميم'], ['Print layer. The pill is on "Print".', 'طبقة الطباعة. الزرار على «طباعة».']],
        ['2-sheet', ['2. The product sheet', '٢. شيت المنتج'], ['At 1,000 the black card is a paper like the others: she can tap it.', 'عند ١٬٠٠٠ الكارت الأسود ورق زي الباقي: تقدر تدوس عليه.']]
      ] },
    f33: { langs: ['ar'], width: 360, title: ['f33 · The move onto the black card', 'f33 · النقل على الكارت الأسود'],
      sub: ['Opens before anything changes. Gold is preselected; the two prices are samples.', 'بيفتح قبل ما أي حاجة تتغير. الذهبي مختار من الأول؛ السعرين عيّنات.'],
      shots: [
        ['1-dialog', ['1. The dialog', '١. الحوار'], ['What becomes of her 6 parts and her 1 photo, the starting foil colour (six named colours), what it adds, two buttons.', 'إيه اللي هيحصل للـ ٦ أجزاء وللصورة، لون الفويل اللي تبدأ بيه (ست ألوان بأساميها)، الزيادة، وزرارين.']],
        ['2-640', ['2. On a short phone (360 × 640)', '٢. على موبايل قصير (٣٦٠ × ٦٤٠)'], ['The buttons stay in view; the lines scroll inside.', 'الزراير فاضلة باينة؛ والسطور بتتحرك جوه.']]
      ] },
    f34: { langs: ['ar'], width: 360, title: ['f34 · After the move', 'f34 · بعد النقل'],
      sub: ['A real black card: nothing is printed in colour. Every part is hot foil gold; the photo is hidden, not deleted.', 'كارت أسود حقيقي: مفيش طباعة ألوان. كل جزء بصمة فويل ذهبي؛ والصورة متخبّية مش ممسوحة.'],
      shots: [
        ['1-canvas', ['1. The design on black', '١. التصميم على الأسود'], ['No pill: one line in its place. The chip counts one finish. The toast has "Undo" (one step back to white).', 'مفيش زرار الطبقات: سطر واحد مكانه. الشيب بيعدّ تشطيب واحد. والتوست فيه «تراجع» (خطوة واحدة ترجّع للأبيض).']],
        ['2-sheet', ['2. The product sheet: the paper', '٢. شيت المنتج: الورق'], ['The paper line names the black card and its price. No line under the papers.', 'سطر الورق فيه اسم الكارت الأسود وسعره. مفيش سطر تحت الورق.']],
        ['3-packs', ['3. The product sheet: the packs', '٣. شيت المنتج: الباكتات'], ['Packs under 1,000 are greyed with the tag; one line under them says why.', 'الباكتات الأقل من ١٬٠٠٠ باهتة بعلامتها؛ وسطر واحد تحتها بيقول السبب.']]
      ] },
    f35: { langs: ['ar'], width: 360, title: ['f35 · The finish row on black', 'f35 · صف التشطيب على الأسود'],
      sub: ['The tagline is selected. At fit size (ruling 23): at this size a 14 pt line is about 2 px high.', 'الجملة متحددة. بمقاس الملاءمة (حكم ٢٣): بالمقاس ده سطر ١٤ بنط حوالي ٢ بكسل.'],
      shots: [
        ['1-cards', ['1. The five cards', '١. الخمس كروت'], ['"Plain" is greyed with its tag on one line; the row stays 56 px. Hot foil is chosen and already in the design. The line above says why there is no colour button.', '«عادي» باهت وعلامته في سطر واحد؛ والصف فاضل ٥٦ بكسل. بصمة الفويل مختارة ومستخدمة. السطر اللي فوق بيقول ليه مفيش زرار لون.']],
        ['2-colours', ['2. Hot foil\'s six colours', '٢. الست ألوان بتاعة بصمة الفويل'], ['White is chosen (it is there on black). Gold carries a tick: already in the design. Total and chip move.', 'الأبيض مختار (موجود على الأسود). الذهبي عليه علامة صح: مستخدم في التصميم. الإجمالي والشيب اتغيروا.']]
      ] },
    f36: { langs: ['ar'], width: 360, title: ['f36 · Clear gloss on black, and no colour tools', 'f36 · اللمعة الشفافة على الأسود، ومن غير أدوات لون'],
      sub: ['Clear gloss on the black card is drawn in lilac (the look approved on #306).', 'اللمعة الشفافة على الكارت الأسود مرسومة باللون الليلكي (الشكل المعتمد في #306).'],
      shots: [
        ['1-band', ['1. The band in raised gloss', '١. الشريط بلمعة بارزة'], ['The one line under the cards says clear gloss has no colour. A shape\'s bar has no colour button.', 'السطر اللي تحت الكروت بيقول إن اللمعة الشفافة ملهاش لون. شريط الشكل من غير زرار لون.']],
        ['2-word', ['2. A word selected', '٢. كلمة متحددة'], ['The bar keeps font, size and layout; the colour button and the text styles are not shown. The reason is at the top.', 'الشريط فيه الخط والحجم والتنسيق؛ زرار اللون وستايلات الكلام مش ظاهرين. والسبب فوق.']]
      ] },
    f37: { langs: ['ar'], width: 360, title: ['f37 · Photos on the black card', 'f37 · الصور على الكارت الأسود'],
      sub: ['Four places that say the same thing: photos are not made on black.', 'أربع أماكن بتقول نفس الحاجة: الصور مش بتتعمل على الأسود.'],
      shots: [
        ['1-photo', ['1. A photo picked with the Image tool', '١. صورة اتختارت من أداة الصورة'], ['Refused with today\'s red toast; a logo with a transparent background is taken.', 'اترفضت بتوست النهارده الأحمر؛ واللوجو بخلفية شفافة بيتاخد.']],
        ['2-more', ['2. The "more" list', '٢. قايمة «المزيد»'], ['The AI row is greyed, with the tag at its end.', 'صف الذكاء الاصطناعي باهت، وعلامته في آخره.']],
        ['3-layers', ['3. The layers list', '٣. قايمة الطبقات'], ['The hidden photo is still there, with its tag.', 'الصورة المتخبّية لسه موجودة، بعلامتها.']],
        ['4-check', ['4. The check sheet', '٤. شيت المراجعة'], ['One warning for the hidden photo. Above it one row per finish, naming the fuller panel.', 'تحذير واحد للصورة المتخبّية. وفوقه صف لكل تشطيب، باسم الوش الأكتر.']]
      ] },
    f38: { langs: ['ar'], width: 1366, single: 'f38-ar-1366', title: ['f38 · The black folder, the whole outside (computer)', 'f38 · الفولدر الأسود من بره كله (كمبيوتر)'],
      sub: ['Both panels, the edge band and the spine band with their labels; in the panel the fullest row of the meter and the list; the AI tool greyed.', 'الوشين، شريط الحافة وشريط الطيّة بعلاماتهم؛ وفي اللوحة أعلى صف في العدّاد والقايمة؛ وأداة الذكاء الاصطناعي باهتة.'] },
    f39: { langs: ['en'], width: 1366, single: 'f39-en-1366', title: ['f39 · The black folder, the whole outside (computer, English)', 'f39 · الفولدر الأسود من بره كله (كمبيوتر، إنجليزي)'],
      sub: ['The English twin of f38. An English folder opens the other way: its front is the right half.', 'توأم f38 بالإنجليزي. الفولدر الإنجليزي بيفتح الناحية التانية: وشه النص اليمين.'] },
    f40: { langs: ['en'], width: 360, title: ['f40 · English twins of f33 and f35', 'f40 · توائم f33 و f35 بالإنجليزي'],
      sub: ['Same states, English words, left to right.', 'نفس الحالات، بالإنجليزي، من الشمال لليمين.'],
      shots: [
        ['1-dialog', ['1. The move dialog', '١. حوار النقل'], ['Twin of f33.', 'توأم f33.']],
        ['2-cards', ['2. The five cards on black', '٢. الخمس كروت على الأسود'], ['Twin of f35 (1). "Not on black" fits one line.', 'توأم f35 (١). العلامة في سطر واحد.']],
        ['3-colours', ['3. Hot foil\'s six colours', '٣. الست ألوان بتاعة بصمة الفويل'], ['Twin of f35 (2).', 'توأم f35 (٢).']]
      ] },
    f41: { langs: ['ar'], width: 360, single: 'f41-ar-360', title: ['f41 · Back to Matte white', 'f41 · الرجوع لأبيض مطفي'],
      sub: ['No dialog: nothing is lost. The finishes stay and stay priced, the photo is back, the pill is back on "Print".', 'من غير حوار: مفيش حاجة بتضيع. التشطيبات زي ما هي وبسعرها، الصورة رجعت، والزرار رجع على «طباعة».'],
      shots: [[null, ['The design on white again', 'التصميم على الأبيض تاني'], ['Toast with "Undo". White foil on white will hardly show, so the check has one thing to look at.', 'توست فيه «تراجع». الفويل الأبيض على الأبيض مش هيبان تقريبًا، فالمراجعة فيها حاجة واحدة.']]] }
  };

  /** Draws a page for some frames. o: { frames: [ids], title: [en, ar] for a strip of several frames }. */
  function page(o) {
    const lang = q.get('lang') === 'en' ? 'en' : 'ar';
    const L = lang === 'en' ? 0 : 1;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const root = document.getElementById('page');
    let html = '';
    if (o.title) html += '<h1 class="fc-title">' + esc(o.title[L]) + '</h1>';
    const figs = [];
    o.frames.forEach((id) => {
      const f = FRAMES[id];
      const shotLang = f.langs.indexOf(lang) >= 0 ? lang : f.langs[0];
      if (!o.title) html += '<h1 class="fc-title">' + esc(f.title[L]) + '</h1><p class="fc-sub">' + esc(f.sub[L]) + '</p>';
      if (f.single && !f.shots) { figs.push('<figure class="' + (f.width > 500 ? 'fc-wide' : '') + '"><img src="../img/' + f.single + '.png" alt="' + esc(f.title[L]) + '"></figure>'); return; }
      f.shots.forEach((s) => {
        const file = s[0] ? id + '-' + shotLang + '-' + f.width + '-' + s[0] : f.single;
        figs.push('<figure><img src="../img/' + file + '.png" alt="' + esc(s[1][L]) + '" width="360"><figcaption><b>' + (o.title ? esc(id) + ' · ' : '') + esc(s[1][L]) + '</b><small>' + esc(s[2][L]) + '</small></figcaption></figure>');
      });
    });
    html += '<div class="fc-phones">' + figs.join('') + '</div>';
    root.innerHTML = html;
    if (o.live) o.live(root, lang);
    const imgs = Array.from(root.querySelectorAll('img'));
    Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))).concat(document.fonts ? [document.fonts.ready] : [])).then(() => document.body.setAttribute('data-drawn', '1'));
  }
  window.FCS = { page, FRAMES };
})();
