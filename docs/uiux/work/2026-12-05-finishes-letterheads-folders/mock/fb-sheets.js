// Lot B (prefix fb-), #340: the lot's SHEETS: several states of a frame (or a strip of frames) side by side, each with a caption.
// Read by fb-shoot.js (Node) and by fb-sheet.html (the browser). The captions are the sheet's own text (mine, both languages),
// never a word of the screens: those come from finish-words.js. Each sheet ends with the sample note of finish-data.js.
(function (root) {
  'use strict';
  const SHEETS = [
    {
      id: 'f01', out: 'fb-f01-ar-360', lang: 'ar', frames: ['f01'], width: 1200,
      title: ['f01: Letterhead, product sheet, 1,000 sheets: nothing used yet', 'f01: ليترهيد، شيت المنتج، ١٬٠٠٠ ورقة: لسه مفيش تشطيبات'],
      shots: [
        { img: 'f01-ar-360', cap: ['1. The row “Finishes” under the packs: four information rows (mark, name, trade name, what it adds). They are not buttons.', '١. صف «التشطيبات» تحت الكميات: أربع سطور معلومات (العلامة، الاسم، الاسم التجاري، السعر اللي بيزيد). مش زراير.'] },
        { img: 'f01-ar-360-2-end', cap: ['2. One scroll down: the help line, the button, “Produced for you.”', '٢. بعد سحبة واحدة: سطر الشرح، الزرار، و«بينتج مخصوص ليك.»'] },
        { img: 'f01-ar-360-3-whole', cap: ['3. The same part of the sheet in one piece (a picture, not a screen: a phone shows it in two scrolls).', '٣. نفس الجزء من الشيت حتة واحدة (صورة للتوضيح، مش شاشة: الموبايل بيعرضه على سحبتين).'] }
      ]
    },
    {
      id: 's3', out: 'fb-s3-ar-360', lang: 'ar', frames: ['f22', 'f23', 'f24'], width: 1960,
      title: ['Strip S3 (f22, f23, f24): under 1,000 sheets', 'الشريط S3: أقل من ١٬٠٠٠ ورقة'],
      shots: [
        { img: 'f22-ar-360', cap: ['f22: 500 sheets: the same four rows, the tag “From 1,000” in the price\'s place.', 'f22: ٥٠٠ ورقة: نفس الأربع سطور، و«من ١٬٠٠٠» مكان السعر.'] },
        { img: 'f22-ar-360-3-whole', cap: ['f22, in one piece: the reason, then the full-width button with the new total.', 'f22 حتة واحدة: السبب، وبعده الزرار بعرض الشيت وفيه الإجمالي الجديد.'] },
        { img: 'f23-ar-360', cap: ['f23: On the design: the pill\'s greyed half tapped. A dialog, because it changes the quantity and the price.', 'f23: على التصميم: الضغط على نص «تشطيبات» الباهت. بيفتح سؤال، عشان العدد والسعر هيتغيّروا.'] },
        { img: 'f24-ar-360', cap: ['f24: After the first button: 1,000 sheets, the toast with Undo, the pill\'s half live.', 'f24: بعد الزرار الأول: بقت ١٬٠٠٠ ورقة، رسالة فيها «تراجع»، ونص «تشطيبات» اشتغل.'] },
        { img: 'f24-ar-360-2-rows', cap: ['f24: The same when she pressed the button in the sheet: the rows live, the toast just above the sheet.', 'f24: نفس الحالة لو داست الزرار من الشيت: السطور بأسعارها، والرسالة فوق الشيت على طول.'] }
      ]
    },
    {
      id: 's4', out: 'fb-s4-ar-360', lang: 'ar', frames: ['f26', 'f27'], width: 1960,
      title: ['Strip S4 (f26, f27): going back under 1,000 with four finishes placed', 'الشريط S4: الرجوع لأقل من ١٬٠٠٠ والتصميم فيه أربع تشطيبات'],
      shots: [
        { img: 'f26-ar-360', cap: ['f26: She picks 500: the dialog asks first. Nothing has changed yet.', 'f26: اختارت ٥٠٠: السؤال بييجي الأول، ولسه مفيش حاجة اتغيّرت.'] },
        { img: 'f27-ar-360', cap: ['f27: After “Go on without finishes”: the toast with Undo; the rows say the finishes are kept.', 'f27: بعد «كمّل من غير تشطيبات»: رسالة فيها «تراجع»، والسطور بتقول إن التشطيبات محفوظة.'] },
        { img: 'f27-ar-360-3-design', cap: ['f27: The design as it will be made: no finishes, the foil parts back in their print colour, the finish-only line hidden.', 'f27: التصميم زي ما هيتنفّذ: من غير تشطيبات، أجزاء الفويل رجعت للون طباعتها، والخط اللي كان تشطيب بس اختفى.'] },
        { img: 'f27-ar-360-4-kept', cap: ['f27: Back at 1,000: nothing is added by itself. The notice with its two buttons, stacked.', 'f27: رجعت لـ ١٬٠٠٠: مفيش حاجة بتتضاف لوحدها. التنبيه وتحته الزرارين فوق بعض.'] },
        { img: 'f27-ar-360-5-whole', cap: ['f27, in one piece: the notice, then the live rows.', 'f27 حتة واحدة: التنبيه، وبعده السطور بأسعارها.'] }
      ]
    },
    {
      id: 'f28', out: 'fb-f28-ar-360', lang: 'ar', frames: ['f28'], width: 1580,
      title: ['f28: The check sheet with finishes in use', 'f28: شيت الفحص والتصميم فيه تشطيبات'],
      shots: [
        { img: 'f28-ar-360', cap: ['1. One meter row per finish in use, each starting with its mark.', '١. سطر عدّاد لكل تشطيب مستخدم، وكل سطر بيبدأ بعلامته.'] },
        { img: 'f28-ar-360-2-list', cap: ['2. The list: a stop (edge), a warning (9 pt in hot foil), two finishes too close.', '٢. القايمة: حاجة لازم تتصلّح (الحافة)، تنبيه (٩ نقط ببصمة فويل)، وتشطيبين قريبين من بعض.'] },
        { img: 'f28-ar-360-3-legend', cap: ['3. The legend: the no-finish band, then one entry per finish in use.', '٣. مفتاح الرموز: الشريط الممنوع، وبعده سطر لكل تشطيب مستخدم.'] },
        { img: 'f28-ar-360-4-whole', cap: ['4. The whole sheet in one piece (a picture, not a screen).', '٤. الشيت كله حتة واحدة (صورة للتوضيح، مش شاشة).'] }
      ],
      note: ['The percentages and the gap are counted from the drawing. The limits (30% and 50%, 10 pt, 5 mm between two finishes) are samples: the printer or workshop gives the real ones.', 'النسب والمسافة محسوبة من الرسم نفسه. الحدود (٣٠٪ و٥٠٪، ١٠ نقط، ٥ مم بين تشطيبين) أمثلة: الأرقام الحقيقية من المطبعة / الورشة.']
    },
    {
      id: 'f29', out: 'f29-ar-360', lang: 'ar', frames: ['f29'], width: 1580,
      title: ['f29: A stop at add to cart; a part waiting for its finish; warnings only', 'f29: حاجة لازم تتصلّح قبل السلة، جزء مستنّي تشطيبه، وتنبيهات بس'],
      shots: [
        { img: 'f29-ar-360-1-stop', cap: ['1. A stop: no dialog. The Finishes layer opens, the part is selected in the red dashed outline, the red toast, the chip red.', '١. حاجة لازم تتصلّح: من غير سؤال. طبقة التشطيبات بتفتح، والجزء متحدّد بالخط الأحمر المتقطّع، رسالة حمرا، والشارة حمرا.'] },
        { img: 'f29-ar-360-2-waiting', cap: ['2a. As the spec has it: a new finish-only shape waits in the same outline, the row open, the line in the note slot (it lies over the head of the design).', '٢أ. زي المواصفة: شكل جديد تشطيب بس مستنّي بنفس الخط، الصف مفتوح، والسطر في مكان الملاحظة (بيغطّي راس التصميم).'] },
        { img: 'f29-ar-360-2b-waiting-line', cap: ['2b. Not in the spec, for the UX designer to choose: the same line as the one line under the cards.', '٢ب. مش في المواصفة، اقتراح لمصمّم التجربة: نفس السطر تحت الكروت.'] },
        { img: 'f29-ar-360-3-ask', cap: ['3. Warnings only: today\'s “please check” dialog with the finish lines.', '٣. تنبيهات بس: سؤال «من فضلك راجع قبل الطلب» بتاع النهارده وفيه سطور التشطيبات.'] }
      ]
    },
    {
      id: 'f30', out: 'f30-ar-360', lang: 'ar', frames: ['f30'], width: 810,
      title: ['f30: Greyed in the finish row', 'f30: الباهت في صف التشطيب'],
      shots: [
        { img: 'f30-ar-360-1-kraft', cap: ['1. Folder on kraft: two cards greyed (dashed, with the tag). The greyed “Raised foil” tapped: the reason and “Change the paper”.', '١. فولدر كرافت: كارتين باهتين (خط متقطّع ومعاهم السبب). الضغط على «فويل بارز» الباهت: السبب و«غيّر الورق».'] },
        { img: 'f30-ar-360-2-limit', cap: ['2. The limit reached (a sample limit of five): the colours not in use are greyed; gold and silver, already in the design, stay free.', '٢. الحد اتوصل له (حد مثال: خمسة): الألوان اللي مش مستخدمة باهتة، والذهبي والفضي المستخدمين فاضلين متاحين.'] }
      ]
    },
    {
      id: 'f43', out: 'f43-en-1366', lang: 'en', frames: ['f43'], width: 1414, stack: true,
      title: ['f43: Folder on Matte white, 1,000 folders (Journey E)', 'f43: فولدر أبيض مطفي، ١٬٠٠٠ فولدر (الرحلة E)'],
      shots: [
        { img: 'f43-en-1366-1-fold', cap: ['1. A flat-gloss border dragged across the spine: the red dashed outline, the check line starting with the finish\'s mark, the legend with the fold band.', '١. إطار لمعة مسطّحة اتسحب فوق الطيّة: الخط الأحمر المتقطّع، سطر الفحص بيبدأ بعلامة التشطيب، ومفتاح الرموز فيه الطيّة.'] },
        { img: 'f43-en-1366-2-paper', cap: ['2. He chooses Glossy white: the paper is not changed; the dialog names what would leave the design.', '٢. اختار أبيض لامع: الورق ما اتغيّرش، والسؤال بيقول إيه اللي هيتشال من التصميم.'] }
      ]
    },
    {
      id: 'f54', out: 'f54-ar-360', lang: 'ar', frames: ['f54'], width: 1970,
      title: ['f54: Refusals: the server\'s sentence in today\'s red toast', 'f54: الرفض: جملة السيرفر في الرسالة الحمرا بتاعة النهارده'],
      shots: [
        { img: 'f54-ar-360-1-min', cap: ['1. Finishes on fewer copies than the minimum.', '١. تشطيبات على عدد أقل من الحد الأدنى.'] },
        { img: 'f54-ar-360-2-ink', cap: ['2. Colour printing sent for the black card.', '٢. طباعة ألوان مبعوتة على الكارت الأسود.'] },
        { img: 'f54-ar-360-3-off', cap: ['3. Finishes turned off after she chose them.', '٣. التشطيبات اتقفلت بعد ما اختارتها.'] },
        { img: 'f54-ar-360-4-offline', cap: ['4. No connection on save: today\'s own message for it.', '٤. من غير نت وقت الحفظ: رسالة النهارده زي ما هي.'] },
        { img: 'f54-ar-360-5-failed', cap: ['5. The server failed on save: today\'s own message (the one the spec names for “offline”).', '٥. السيرفر وقع وقت الحفظ: رسالة النهارده (هي اللي المواصفة سمّتها لحالة «من غير نت»).'] }
      ]
    }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = SHEETS;
  else root.FB_SHEETS = SHEETS;
})(typeof window !== 'undefined' ? window : globalThis);
