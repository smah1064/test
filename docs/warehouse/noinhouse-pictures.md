# «مفيش طباعة عندنا»: صور «المخزن» (المرحلة ٠) / No printing in house: the warehouse pictures (stage 0)

قرار الإدارة «مفيش طباعة عندنا» (⁦docs/no-inhouse/plan.md⁩، ⁦§3.2⁩ و⁦§3.5⁩) بيغيّر حاجات في «المخزن». دي صور مقترحة للموافقة قبل أي كود: كل صورة مرسومة جوه لوحة التحكم الحقيقية وبشكلها الحقيقي، وعليها «صورة مقترحة للموافقة». كل الأرقام والأسماء أمثلة. كل شاشة بالعربي والإنجليزي، على الكمبيوتر (١٣٦٦) والموبايل (٣٦٠). كل اقتراح جديد عليه علامة زرقا «اقتراح ن» بنفس رقمه في القايمة تحت، والكلام الجديد عليه «جديد».

Management's decision "No printing in house" (`docs/no-inhouse/plan.md`, §3.2 and §3.5) changes parts of «المخزن». These are proposed pictures for approval before any code: each one is drawn inside the real dashboard with its real styles, and carries "A proposed picture for approval". Every number and name is an example. Each screen is drawn in Arabic and English, on a computer (1366) and a phone (360). Each new proposal carries a blue "Proposal n" mark with its number in the list below, and new words carry "New".

**القصة / The story.** الخميس ١٧ ديسمبر ٢٠٢٦، زي صور الأماكن: المخزن الرئيسي ⭐ (أمين المخزن محمود حسن، وأحمد فوزي من التشغيل بيغطي)، ومخزن مدينة نصر (كريم عادل). المطابع والورش: مطبعة النور، مطبعة الشروق، ورشة الفن للتطريز. Thursday 17 Dec 2026, as in the places pictures: Main warehouse ⭐ (storekeeper Mahmoud Hassan; Ahmed Fawzy from Operations covers) and Nasr City store (Karim Adel). Printers & workshops: Al Nour print shop, Al Shorouk print shop, Al Fan embroidery.

**Redraw:** `node docs/warehouse/mockup-noinhouse/render.js [screen id…]` → `docs/warehouse/pictures/ni-w<n>-<id>-<lang>-<width>.png`. HTML drawn in the pre-installed Playwright Chromium on the real dashboard (`test/e2e/helpers.js`); no paid service. It warns about anything sideways or cut at the screen's edge, and draws a job card as tall as the card.

## الصور / The pictures

### ١أ. لوحة الإرسال: الخامة بتروح مع الإرسال على إيصال واحد / 1a. The send panel: the blanks go with the send, on one slip

Files (in `pictures/`): `ni-w1a-send-ar-1366.png` · `ni-w1a-send-ar-360.png` · `ni-w1a-send-en-1366.png` · `ni-w1a-send-en-360.png`  
Today (under `docs/warehouse/`): `pictures/ni-w1-before-send-ar-1366.png` (the send panel today, drawn the same way); `screens/ws-1366-ar.jpg` (today the slip is a second step in «المخزن»)

على كارت الشغلانة ⁦POD-1409⁩ في «الإنتاج»، تحت «لمين؟» فيه جزء جديد «الخامة اللي رايحة معاها». علامة «سلّم الخامة مع الإرسال، على إيصال واحد» متعلّمة لوحدها، وجنبها المكان اللي الخامة بتطلع منه (الرئيسي ⭐، مكان التسليم) ومين بيسلّم (أحمد فوزي النهارده، لأنه بيغطي). وفوقها «ابعت معاها لنفس المطبعة/الورشة»: أي شغلانة تانية مستنية لنفس المطبعة (هنا ⁦POD-1412⁩) تتعلّم وتروح في نفس الرسالة ونفس الإيصال. لو الخامة ناقصة في مكان التسليم (الأبيض L: ٢ بس والمطلوب ٨)، الإرسال مبيقفش أبدًا: الاختيار الأول إن مدينة نصر تسلّم الـ٦ بنفسها على إيصالها ⁦WS-0025⁩، والتاني تحويل للرئيسي الأول. وفي الآخر زرار واحد: «ابعت لمطبعة النور وسلّم الخامة (٧ قطع)». النهارده ده خطوتين: الإرسال، وبعدين إيصال لوحده من «المخزن».

On the job card of POD-1409 in «الإنتاج», under "To whom?", there is a new part, "The blanks going with it". "Hand the blanks over with the send, on one slip" is ticked by itself, next to the place the blanks leave from (Main ⭐, the sending place) and who hands them over (Ahmed Fawzy today, as he covers). Above it, "Send with it to the same printer or workshop": any other job waiting for the same printer (here POD-1412) can be ticked and go in the same message and on the same slip. When the sending place is short (white L: only 2 of the 8 needed), the send never stops: the first choice is that Nasr City hands its 6 over itself on its own slip, WS-0025; the second is a transfer to Main first. Then one button: "Send to Al Nour print shop and hand over the blanks (7 pieces)". Today these are two steps: the send, then a separate slip in «المخزن».

### ١ب. إيصال التسليم / 1b. The hand-over slip

Files (in `pictures/`): `ni-w1b-slip-ar-1366.png` · `ni-w1b-slip-ar-360.png` · `ni-w1b-slip-en-1366.png` · `ni-w1b-slip-en-360.png`  
Today (under `docs/warehouse/`): `screens/ws-1366-ar.jpg` and `pictures/wh-5-workshop-ar-1366.png` (today's slip, made by hand in «الورش»)

ده الإيصال ⁦WS-0024⁩ اللي اتعمل مع الإرسال: ٧ قطع لطلبين، بـQR ومن غير أسعار، والصورة بتاعته بتروح مع رسالة الواتساب للمطبعة. جنبه «رايحة للمطابع والورش»: ⁦WS-0024⁩ اتسلّم الساعة ١١:٣٠، و⁦WS-0025⁩ مستني كريم عادل في مدينة نصر يسلّمه. و«بعد الإرسال» بيقول اللي بيحصل: القطع بتخرج من رف الرئيسي وبتفضل بتوعنا ومتسجلة عند المطبعة لحد ما الشغل يرجع، والبايظ والناقص بيتحسب عليها. وتحت: لو المنتج متظبط إن «المطبعة/الورشة بتجيب الخامة» (قرار الإدارة ⁦N-2⁩)، زي الكاب ⁦POD-1414⁩ عند ورشة الفن للتطريز، مفيش إيصال خالص ومفيش حاجة بتخرج من مخزننا.

This is slip WS-0024, made with the send: 7 pieces for two orders, with a QR and no prices; its picture goes with the WhatsApp message to the printer. Next to it, "Going to printers & workshops": WS-0024 was handed over at 11:30, and WS-0025 waits for Karim Adel at Nasr City to hand it over. "Once sent" says what happens: the pieces leave Main's shelf and stay ours, shown at the printer, until the work comes back; spoiled and missing pieces are charged to the printer. Below: when a product is set "the printer or workshop brings the blank" (Management's answer N-2), like the cap POD-1414 at Al Fan embroidery, there is no slip at all and nothing leaves our stock.

### ٢. «خلصت» من غير إيصال / 2. Done with no slip

Files (in `pictures/`): `ni-w2-noslip-ar-1366.png` · `ni-w2-noslip-ar-360.png` · `ni-w2-noslip-en-1366.png` · `ni-w2-noslip-en-360.png`  
Today (under `docs/warehouse/`): `screens/card-1366-ar.jpg` (today the blanks leave when a piece is marked done)

لو قطعة اتعلّم عليها «استلمناها ← سليمة ✓» ومكانش ليها إيصال تسليم (زي ⁦POD-1401⁩ و⁦POD-1404⁩ عند مطبعة النور)، الطلب مبيقفش: الخامة بتتاخد من رف مكان التسليم زي النهارده بالظبط. الفرق إنها بتظهر بعلامة «اتسلّم للمطبعة/الورشة من غير إيصال» في «مطلوب النهارده» وفي حركات الصنف وعلى الطلب نفسه. وأمين المخزن عنده زرارين: «أكّد: اعمل الإيصال بعد كده» (إيصال عليه «بعد التسليم» باسمه، من غير ما حاجة تتحرك تاني)، أو «مش من رفنا» لو المطبعة استعملت خامتها هي أو القطع راحت من مكان تاني، فالقطع ترجع للرف.

When a piece is marked "It came back → Good ✓" and it had no hand-over slip (like POD-1401 and POD-1404 at Al Nour print shop), the order does not stop: its blanks are taken from the sending place's shelf, exactly as today. The difference is the flag "Handed to the printer or workshop with no slip", shown in "To do today", in the item's moves and on the order itself. The storekeeper has two buttons: "Confirm: make the slip after the fact" (a slip marked "after the hand-over", in his name; nothing moves again), or "Not from our shelf" when the printer used its own blanks or the pieces went from another place, which puts the pieces back on the shelf.

### ٣. «صرف» للتغليف بس / 3. «صرف» ("Issue") is for packing only

Files (in `pictures/`): `ni-w3-out-ar-1366.png` · `ni-w3-out-ar-360.png` · `ni-w3-out-en-1366.png` · `ni-w3-out-en-360.png`  
Today (under `docs/warehouse/`): `screens/out-1366-ar.jpg` (today's issue note, with production takers); `screens/card-1366-ar.jpg` («اصرف» on the production queue)

إذن الصرف ⁦OUT-0232⁩ بقى للتغليف بس: الأصناف السادة (⁦POD-1410⁩، تيشيرت أبيض M × ٣ من غير طباعة) والقطع الجاهزة من المخزون (⁦POD-1413⁩، مج «أحسن أب في الدنيا») رايحين لترابيزة التغليف. مفيش «استلم» من ناس الإنتاج ولا «غرفة الطباعة». والشغل اللي بيتعمل عند المطابع والورش مش هنا أصلًا: خامته بتخرج على إيصال التسليم مع الإرسال (صورة ١)، وكارته مفيهوش زرار «اصرف». والصرف بالجملة بقى «صرف تغليف» ⁦BLK-0012⁩ (كراتين × ١٠)، وفيلم الـDTF ظاهر بس مش بيتصرف من هنا لأنه بيتسلّم على الإيصال.

Issue note OUT-0232 is now for packing only: plain items (POD-1410, white T-shirt M × 3 with no print) and ready-made pieces from stock (POD-1413, the "Best dad ever" mug) going to the packing table. No "Taken by" from production people and no "printing room". Work made at printers & workshops is not here at all: its blanks leave on the hand-over slip with the send (picture 1), and its card has no «اصرف» button. The bulk issue becomes "Packaging issue" BLK-0012 (cartons × 10); the DTF film shows but cannot be issued from here, because it goes on the slip.

### ٤أ. الطباعة الغلط نقص عند المطبعة/الورشة، والمطبعة/الورشة بتدفع / 4a. A misprint is a gap at the printer or workshop, and the printer or workshop pays

Files (in `pictures/`): `ni-w4a-misprint-ar-1366.png` · `ni-w4a-misprint-ar-360.png` · `ni-w4a-misprint-en-1366.png` · `ni-w4a-misprint-en-360.png`  
Today (under `docs/warehouse/`): `screens/ws-1366-ar.jpg` (today the gap waits for Management to decide)

الرجوع ⁦WR-0019⁩ من مطبعة النور: ٢٠ اتبعتوا، ١٧ رجعوا سليمين، ٢ بايظين (طباعة مايلة، بالصور)، و١ ناقص. النقص (٣ × ٩٥ = ٢٨٥ ج.م.) بيتحسب على المطبعة على طول وبيتخصم من اللي علينا ليها أول ما تحفظ: المطبعة/الورشة بتدفع افتراضيًا (قرار الإدارة ⁦N-3⁩)، ومش مستني قرار حد. بيظهر في «الموافقات» للإدارة بس، وهي اللي تقدر تقول «علينا» لو الغلط كان مننا (زي ملف غلط). ده نفس الاختيار اللي على كارت الشغلانة في «فيه مشكلة: يتعاد» (صورة ⁦ni-2b⁩ بتاعة الشات الرئيسي): اللي يتسجل الأول بيملا التاني. والـ٣ بيتعملوا تاني ببلاش: الشغلانة ترجع «مستني يتبعت»، وخامتها الجديدة بتروح مع الإرسال.

Return WR-0019 from Al Nour print shop: 20 sent, 17 back good, 2 spoiled (crooked print, with photos), 1 missing. The gap (3 × EGP 95 = EGP 285) is charged to the printer at once and comes off what we owe it as soon as the return is saved: the printer or workshop pays by default (Management's answer N-3), with no decision to wait for. It shows in "Approvals" for Management only, who can make it "ours" when the mistake was ours (e.g. a wrong file). It is the same choice as "Problem: redo it" on the job card (the main chat's picture ni-2b): whichever is saved first fills the other. The 3 are made again free: the job goes back to "Waiting to be sent", and its new blanks go with the send.

### ٤ب. الهالك: التلف عندنا بس / 4b. Waste: damage with us only

Files (in `pictures/`): `ni-w4b-waste-ar-1366.png` · `ni-w4b-waste-ar-360.png` · `ni-w4b-waste-en-1366.png` · `ni-w4b-waste-en-360.png`  
Today (under `docs/warehouse/`): `screens/waste-1366-ar.jpg` (today's waste form, with «طباعة غلط» among the reasons)

الهالك بتاعنا بقى التلف في التخزين أو النقل بس: مقطوع، متبقّع، اتبلّ، اتكسر في الطريق. «طباعة غلط» اتشالت من أمثلة السبب، لأن القطعة اللي بتبوظ عند المطبعة/الورشة بتتسجل في رجوعها منهم وبتتحسب عليهم (صورة ٤أ). وفي «التقارير»، «اللي باظ أو نقص عند المطابع والورش» بيورّي كل مطبعة وورشة: كام قطعة، واتحسبت على مين.

Our waste is now only damage in storage or on the way: torn, stained, got wet, broken on the way. "A misprint" is gone from the reason's examples, because a piece spoiled at a printer or workshop is recorded on its return from them and charged to them (picture 4a). In "Reports", "Spoiled or lost at printers & workshops" shows each printer and workshop: how many pieces, and who paid.

### ٥. القطع الجاهزة: شغلانة للمخزون / 5. Ready-made pieces: a stock job

**اتسحبت (٣ ديسمبر، ⁦W-94⁩): مفيش حاجة بتتعمل من غير طلب عميل؛ القطع الجاهزة من المرتجعات بس. / Withdrawn (3 Dec, W-94): nothing is made without a customer's order; ready-made pieces only from returns.**

Files (in `pictures/`): `ni-w5-ready-ar-1366.png` · `ni-w5-ready-ar-360.png` · `ni-w5-ready-en-1366.png` · `ni-w5-ready-en-360.png`  
Today (under `docs/warehouse/`): none: there is no such screen today (ready-made pieces are only received or counted)

المج الجاهز «أحسن أب في الدنيا» (⁦R-MUG-DAD⁩) قرب يخلص: ٣ على رف الرئيسي وحد التنبيه ١٠. من صفحته فيه زرار «🏭 اعمل منه للمخزون»: شغلانة مش مربوطة بطلب، ٢٤ مج، تختار المطبعة/الورشة (مطبعة النور ٢٢ ج.م. للطبعة، أرخص من الشروق)، والخامة (٢٤ مج أبيض سادة) بتطلع من الرئيسي على إيصال ⁦WS-0026⁩ مكتوب عليه «شغلانة للمخزون». لما يرجع، «استلمناها ← سليمة ✓ ٢٤» بيحطهم على رف الرئيسي كقطع جاهزة (٣ ← ٢٧)، وتكلفة القطعة = الخامة + سعر المطبعة/الورشة (٣٦ + ٢٢ = ٥٨ ج.م.). البايظ والناقص بيتحسب على المطبعة زي أي شغلانة، والـ٥٢٨ ج.م. بتتسجل للمطبعة لما الشغل يرجع. وبعد كده بيتصرفوا للتغليف مع الطلبات من «صرف» (صورة ٣) زي أي قطعة جاهزة.

The ready-made mug "Best dad ever" (R-MUG-DAD) is running low: 3 on Main's shelf, warning level 10. Its page has a button, "🏭 Make more for stock": a job not tied to an order, 24 mugs, a choice of printer or workshop (Al Nour print shop at EGP 22 a print, cheaper than Al Shorouk), and the blanks (24 plain white mugs) leave Main on slip WS-0026, marked "Stock job". When the work comes back, "It came back → Good ✓ 24" puts them on Main's shelf as ready-made pieces (3 → 27), and each piece costs the blank + the printer's price (EGP 36 + EGP 22 = EGP 58). Spoiled and missing pieces are charged to the printer as with any job, and the EGP 528 is recorded for the printer when the work comes back. After that they are issued to packing with the orders from "Issue" (picture 3), as any ready-made piece.

### ٦أ. «مكان التسليم» بدل «مكان الإنتاج» / 6a. "The sending place" instead of "the production place"

Files (in `pictures/`): `ni-w6a-places-ar-1366.png` · `ni-w6a-places-ar-360.png` · `ni-w6a-places-en-1366.png` · `ni-w6a-places-en-360.png`  
Today (under `docs/warehouse/`): `pictures/pl-2-places-ar-1366.png` (the places picture this one changes)

دي صورة الأماكن (⁦pl-2-places⁩) بنفس أرقامها، والكلام اللي القرار ده بيغيّره بس: «مكان الإنتاج» بقى اسمه «مكان التسليم»، لأن مفيش إنتاج عندنا. الطلبات بتتحجز منه، وخاماتنا بتروح منه للمطابع والورش على إيصال التسليم مع الإرسال. نفس المكان ونفس الأرقام: الاسم ومعناه بس اللي اتغيّروا. اللي بيغطي في الرئيسي (أحمد فوزي) بقى «بيصرف للتغليف ويسلّم للمطابع والورش»، ولو غيّرت مكان التسليم، الحجز القديم بيفضل في مكانه ويتسلّم منه للمطبعة/الورشة.

The places picture (pl-2-places) with its own numbers, and only the words this decision changes: "the production place" is now "the sending place", because nothing is made in house. Orders are reserved from it, and our blanks go from it to printers & workshops on the hand-over slip made with the send. The same place and the same numbers: only the name and what it means changed. Main's cover (Ahmed Fawzy) now "issues for packing and hands over to printers & workshops", and if you change the sending place, earlier reservations stay where they are and are handed over from there.

### ٦ب. اللي بتوعنا عند المطابع والورش بيتحسب / 6b. Ours at printers & workshops counts

Files (in `pictures/`): `ni-w6b-at-house-ar-1366.png` · `ni-w6b-at-house-ar-360.png` · `ni-w6b-at-house-en-1366.png` · `ni-w6b-at-house-en-360.png`  
Today (under `docs/warehouse/`): `pictures/pl-3a-item-ar-1366.png` (the item page in the places pictures)

⁦POD-1417⁩ (تيشيرت أبيض L × ٤ تطريز) رايح لورشة الفن. الرئيسي معندوش أبيض L دلوقتي (الـ٢ اللي كانوا فيه راحوا على ⁦WS-0024⁩)، بس ورشة الفن عندها ٦ بتوعنا فاضيين، من ⁦POD-1398⁩ اللي اتلغى ١٥ ديسمبر (على ⁦WS-0021⁩). لو بنعدّ الرئيسي بس، كان هيقول «مستني الخامة» ويقترح تحويل من مدينة نصر. إحنا بنعدّ اللي بتوعنا عند الورشة الأول: الـ٤ بيتخصصوا هناك، ومفيش حاجة بتخرج من الرئيسي ولا تحويل، ولوحة الإرسال بتقول «من: ورشة الفن · عندهم ٦ فاضيين» ومن غير إيصال. وفي «قرب يخلص» والتعبئة، الطلب ده مبيزوّدش اللي الرئيسي محتاجه: لو بنعدّ الرئيسي بس كان هيبقى ناقص ٤ وعايز تعبئة ١٤، وبعدّ اللي عند الورشة صفر و١٠ زي ما كان قبل الطلب. والـ٢ اللي فاضلين فاضيين بيتحسبوا لأول شغلانة رايحة لورشة الفن بس، مش لحد التنبيه بتاع أي مكان. وجدول «عند المطابع والورش» بيورّي كل قطعة بتاعتنا هناك: ١٣، منهم ٢ فاضيين في ورشة الفن وجنبهم «اطلب رجوعهم».

POD-1417 (white T-shirt L × 4, embroidered) is going to Al Fan embroidery. Main has no white L right now (its 2 went on WS-0024), but Al Fan holds 6 of ours, free, from POD-1398, cancelled on 15 Dec (on WS-0021). Counting Main only, it would say "Waiting for the blank" and suggest a transfer from Nasr City. We count ours at the workshop first: the 4 are set aside there, nothing leaves Main, there is no transfer, and the send panel says "From: Al Fan embroidery · holds 6 free", with no slip. In "Running low" and refills, the order adds nothing to what Main needs: counting Main only, it would be 4 short with a refill of 14; counting ours at the workshop, 0 and 10, as before the order. The 2 left free count only for the next job going to Al Fan, not toward any place's warning level. The "At printers & workshops" table shows every piece of ours there: 13, of which 2 are free at Al Fan, with "Ask for them back".

### ٧أ. أنواع الأصناف وطريقة التوفير / 7a. The kinds of items and the supply modes

**اتغيّر (٣ ديسمبر، ⁦W-94⁩): الأنواع بتاعة الشات الرئيسي (خامة سادة / مستلزمات إنتاج / تغليف / منتج جاهز (مرتجع) بس)، والمستلزمات اللي بتتسلّم للمطبعة/الورشة بتتحسب مستعملة يوم التسليم. / Changed (3 Dec, W-94): the main chat's kinds (blank / production supplies / packaging / ready-made, returned only), and supplies handed to a printer or workshop count as used the day they are handed over.**

Files (in `pictures/`): `ni-w7a-kinds-ar-1366.png` · `ni-w7a-kinds-ar-360.png` · `ni-w7a-kinds-en-1366.png` · `ni-w7a-kinds-en-360.png`  
Today (under `docs/warehouse/`): `screens/items-new-filled-1366-ar.jpg` (today's item form, with «مستلزمات طباعة»)

نوع «مستلزمات طباعة» بقى «خامات بنبعتها للمطابع والورش» (زي فيلم الـDTF)، وبيفضل موجود بس طول ما فيه صنف بالنوع ده. طريقة التوفير «الورشة بتوفّره» بقت «المطبعة/الورشة بتجيبه». ومثال الملاحظة بقى «بيتسلّم بالرول للمطبعة/الورشة مع الشغل» بدل «بيتصرف بالرول لغرفة الطباعة». الصنف الجديد اللي مش مربوط بمنتج (زي خيط تطريز دهبي) بيبدأ «خامة سادة»، وعليه سؤال للإدارة: الخطة بتقول «خامة»، فهل يبقى «خامة سادة» اللي عندنا، ولا نوع جديد اسمه «خامة»؟ واسم الجزء «الورش» في «المخزن» بقى «المطابع والورش».

The kind "Printing supply" becomes "Materials we send to printers & workshops" (like the DTF film), kept only while an item has it. The supply mode "The workshop brings it" becomes "The printer or workshop brings it". The note's example becomes "Handed to the printer or workshop by the roll, with the work" instead of "Issued by the roll to the printing room". A new item not linked to a product (e.g. gold embroidery thread) starts at "Blank", with a question for Management: the plan says "Material", so is it the "Blank" kind we have, or a new kind named "Material"? The part "Workshops" in «المخزن» is renamed "Printers & workshops".

### ٧ب. علامات دور «المخزن» / 7b. The "Warehouse" role's ticks

Files (in `pictures/`): `ni-w7b-ticks-ar-1366.png` · `ni-w7b-ticks-ar-360.png` · `ni-w7b-ticks-en-1366.png` · `ni-w7b-ticks-en-360.png`  
Today (under `docs/warehouse/`): `pictures/pl-7-ticks-ar-1366.png` (the ticks in the places pictures)

في «الفريق والصلاحيات»، دور «المخزن»: «يصرف للإنتاج» و«يسلّم للورش ويستلم منهم» بقوا علامة واحدة، «يسلّم للمطابع والورش ويستلم منهم» (اللي كان عنده أي واحدة منهم بيفضل عنده). و«صرف بالجملة» بقى «يصرف للتغليف». نقص المطبعة/الورشة بيتحسب عليها على طول، و«علينا» قرار الإدارة بس، فالعلامة دي مقفولة. لو اللي بيبعت الشغلانة معندوش علامة التسليم في مكان التسليم، الإرسال مبيقفش، والإيصال بيروح «مطلوب النهارده» لأمين المكان ده يسلّمه. واللي بيغطي (أحمد فوزي في الرئيسي) بقى يقدر يسلّم للمطابع والورش ويصرف للتغليف، باسمه.

In "Team & permissions", the "Warehouse" role: "Issue to production" and "Hand over to and take back from workshops" become one tick, "Hand over to and take back from printers & workshops" (whoever had either keeps it). "Bulk issue" becomes "Issue to packing". A printer's or workshop's gap is charged to it at once, and "on us" is Management's decision only, so that row is locked. If whoever sends a job lacks the hand-over tick at the sending place, the send does not stop, and the slip goes under "To do today" for that place's storekeeper to hand over. The cover (Ahmed Fawzy at Main) may now hand over to printers & workshops and issue to packing, in his name.

### ٧ج. «خامة» نوع لوحده (إجابة سؤال ١) / 7c. «خامة» as a kind of its own (answer to question 1)

**اتسحبت (٣ ديسمبر، ⁦W-94⁩): الأنواع بتاعة الشات الرئيسي هي اللي ماشية. / Withdrawn (3 Dec, W-94): the main chat's kinds stand.**

Files (in `pictures/`): `ni-w7c-material-ar-1366.png` · `ni-w7c-material-ar-360.png` · `ni-w7c-material-en-1366.png` · `ni-w7c-material-en-360.png`

الإدارة جاوبت سؤال ١ (٣ ديسمبر): «B»، نوع لوحده اسمه «خامة». الصنف الجديد اللي مش مربوط بمنتج بيبدأ بـ«خامة». ومفيش طباعة عندنا، فكل خامة بنشتريها بتروح للمطابع والورش، و«خامات بنبعتها للمطابع والورش» (صورة ٧أ) بتقول نفس المعنى. **اقتراح جديد:** نوع واحد «خامة» للاتنين (فيلم DTF كمان)، فالأنواع تفضل ٤: خامة سادة، خامة، تغليف، جاهز. ولو الإدارة عايزة الاتنين، يبقوا ٥.

Management answered question 1 (3 Dec): "B", a kind of its own named "Material". A new item not linked to a product starts at "Material". With no printing in house every material we buy goes to printers & workshops, so "Materials we send to printers & workshops" (picture 7a) says the same thing. **New proposal:** one kind, "Material", for both (the DTF film too), so the list keeps 4 kinds: Blank, Material, Packaging, Ready-made. If Management wants both, there are 5.

### ٨. الشغلانة للمخزون بتتابع فين؟ (سؤال ٢) / 8. Where a stock job is followed (question 2)

**اتسحبت (٣ ديسمبر، ⁦W-94⁩): مفيش شغلانة للمخزون خالص؛ القطع الجاهزة من المرتجعات بس. / Withdrawn (3 Dec, W-94): no stock job at all; ready-made pieces only from returns.**

Files (in `pictures/`): `ni-w8a-stockjob-a-ar-1366.png` · `ni-w8a-stockjob-a-ar-360.png` · `ni-w8a-stockjob-a-en-1366.png` · `ni-w8a-stockjob-a-en-360.png` · `ni-w8b-stockjob-b-ar-1366.png` · `ni-w8b-stockjob-b-ar-360.png` · `ni-w8b-stockjob-b-en-1366.png` · `ni-w8b-stockjob-b-en-360.png`

الإدارة طلبت (٣ ديسمبر) «Explain more with photos». نفس الشغلانة بتاعة صورة ٥ (٢٤ مج عند مطبعة النور، WS-0026، راجعة الإثنين ٢١ ديسمبر) مرسومة بالطريقتين. **٨أ، في «المخزن» بس (اقتراحنا):** في «المطابع والورش» بإيصالها وعليها «للمخزون»، وفي صفحة الصنف الجاهز («٢٤ بيتعملوا عند مطبعة النور»)، وفي «مطلوب النهارده» يوم ما ترجع. «الإنتاج» وأرقامه لطلبات العملاء بس. «المخزن» بيبنيه لوحده. **٨ب، كمان في «الإنتاج»:** سطر لوحده في «عند المطابع والورش» (صورة الشات الرئيسي ni-1) عليه «للمخزون، مش لطلب»، وزرار «للمخزون» جنب الأرقام. يوم ما ترجع بتبان في «رجعت ومستنية الفحص»، و«سليمة ✓» بتوديها على الرف مش التغليف. الشات الرئيسي بيضيفها في «الإنتاج».

Management asked (3 Dec) "Explain more with photos". The same stock job as picture 5 (24 mugs at Al Nour, WS-0026, due back Mon 21 Dec) is drawn both ways. **8a, in «المخزن» only (our proposal):** in "Printers & workshops" with its slip, marked "For stock"; on the ready item's page ("24 being made at Al Nour"); and under "To do today" on the day it is due. «الإنتاج» and its numbers stay for customer orders only, and «المخزن» builds it alone. **8b, also in «الإنتاج»:** a row of its own under "At printers & workshops" (the main chat's picture ni-1), marked "For stock, not an order", with a "For stock" button next to the counts. On the day it comes back it shows under "Back, to check", and "Good ✓" puts it on the shelf, not to packing. The main chat adds it to «الإنتاج».

## الاقتراحات / The proposals

Each number matches the blue "Proposal n" mark in the pictures.

1. الخامة بتروح مع الإرسال على إيصال واحد (خطوة واحدة بدل اتنين، ⁦W-69⁩).
2. مكان التسليم والمسلّم ظاهرين على لوحة الإرسال.
3. «ابعت معاها لنفس المطبعة/الورشة»: كذا شغلانة في رسالة واحدة وإيصال واحد.
4. لو مكان التسليم ناقص: اقتراح مش منع؛ افتراضيًا المكان التاني يسلّم بنفسه على إيصاله.
5. إيصال WS واحد بـQR ومن غير أسعار، والصورة بتاعته مع رسالة الواتساب.
6. لو المنتج متظبط «المطبعة/الورشة بتجيب الخامة» (⁦N-2⁩): مفيش إيصال.
7. «خلصت» من غير إيصال: الخامة من الرف كاحتياطي، بعلامة، و«أكّد» أو «مش من رفنا».
8. «صرف» للتغليف بس: «صرف تغليف»، من غير ناس الإنتاج ولا «غرفة الطباعة».
9. النقص عند المطبعة/الورشة عليها افتراضيًا وعلى طول؛ الإدارة بس تقول «علينا»؛ قرار واحد مع كارت الشغلانة.
10. الهالك بتاعنا تلف في التخزين أو النقل بس («طباعة غلط» اتشالت).
11. ~~شغلانة للمخزون: إيصال مش مربوط بطلب، والقطع ترجع بتكلفة الخامة + سعر المطبعة/الورشة.~~ اتسحب (⁦W-94⁩).
12. «مكان التسليم» بدل «مكان الإنتاج».
13. القطع الفاضية بتاعتنا عند مطبعة/ورشة بتتحسب الأول لأول شغلانة رايحة لها.
14. الأنواع: «خامات بنبعتها للمطابع والورش»، و«المطبعة/الورشة بتجيبه»، ومثال الملاحظة.
15. العلامات: «يسلّم للمطابع والورش ويستلم منهم» علامة واحدة، و«يصرف للتغليف»؛ والإيصال لأمين المكان لو اللي بيبعت معندوش العلامة.
16. اسم الجزء «الورش» بقى «المطابع والورش».

1. The blanks go with the send, on one slip (one step instead of two, W-69).
2. The sending place and who hands over show on the send panel.
3. "Send with it to the same printer or workshop": several jobs in one message and on one slip.
4. When the sending place is short: a suggestion, never a block; by default the other place hands over itself, on its own slip.
5. One WS slip, with a QR and no prices, its picture sent with the WhatsApp message.
6. When the product is set "the printer or workshop brings the blank" (N-2): no slip.
7. Done with no slip: the blanks come off the shelf as a fallback, flagged, with "Confirm" or "Not from our shelf".
8. "Issue" is for packing only: "Packaging issue", with no production takers and no "printing room".
9. A gap at a printer or workshop is charged to it by default, at once; only Management can make it "ours"; one decision with the job card.
10. Our waste is storage and transport damage only ("a misprint" is gone).
11. ~~A stock job: a slip not tied to an order; the pieces come back at the blank + the printer's or workshop's price.~~ Withdrawn (W-94).
12. "The sending place" instead of "the production place".
13. Free pieces of ours at a printer or workshop count first for the next job going there.
14. The kinds: "Materials we send to printers & workshops", "The printer or workshop brings it", and the note's example.
15. The ticks: one "Hand over to and take back from printers & workshops", and "Issue to packing"; the slip goes to the place's storekeeper when the sender lacks the tick.
16. The part "Workshops" is renamed "Printers & workshops".

## اللي متعمدين نسيبه / Left out on purpose

- شاشات «الإنتاج» وكارت الشغلانة غير جزء الخامة في لوحة الإرسال: بتوع الشات الرئيسي (صوره ⁦ni-1⁩ … في ⁦docs/no-inhouse/pictures⁩).
- مطابقة فاتورة المطبعة/الورشة مع الشغلانات المفتوحة.
- الحسابات نفسها (1300، 5400، 5150، 6800): متكتوبة بالاسم بس، والدفاتر بتاعة الشات الرئيسي.
- تبويب «فيلم DTF» (⁦N-4⁩) غير نوع الصنف بتاعه: صورة ⁦ni-4⁩ بتاعة الشات الرئيسي.
- الموردين يسلّموا على المطبعة/الورشة على طول: بعدين لو الإدارة طلبت.
- حساب المعدّات (⁦N-8⁩).
- كلام العملاء والرسايل (⁦N-6⁩).

- «الإنتاج»'s screens and the job card beyond the send panel's blanks part: the main chat's (its pictures ni-1 … in `docs/no-inhouse/pictures`).
- Matching a printer's or workshop's invoice against the open job charges.
- The books themselves (1300, 5400, 5150, 6800): named only; the books are the main chat's.
- The «فيلم DTF» tab (N-4) beyond its item kind: the main chat's picture ni-4.
- Suppliers delivering straight to a printer or workshop: later, if Management asks.
- The equipment account (N-8).
- What customers read (N-6).

## مش متأكدين / Not sure (for Management or the main chat)

1. الصنف الجديد اللي مش مربوط بمنتج: «خامة سادة» اللي عندنا، ولا نوع جديد اسمه «خامة»؟ (مرسوم كسؤال في ٧أ.)
2. القطع الفاضية عند مطبعة/ورشة بتتحسب لأول شغلانة رايحة لنفس المكان بس، ومش بتدخل في حد التنبيه بتاع أي مكان ولا «قائمة الشراء». ده فهمي للخطة (⁦§3.2.7⁩): «مستني الخامة» و«قرب يخلص» بيعدّوا اللي بتوعنا عند المطبعة/الورشة اللي الشغلانة رايحة لها.
3. «ابعت معاها» محتاج إن الإرسال (بتاع الشات الرئيسي) يقبل كذا شغلانة مرة واحدة.
4. لو اللي بيبعت معندوش علامة التسليم: مقترح إن الإيصال يروح لأمين مكان التسليم؛ ممكن الإدارة تفضّل حاجة تانية.
5. «فيه مشكلة: يتعاد» على الكارت ونقص الرجوع في «المخزن» قرار واحد: لازم نتفق مع الشات الرئيسي على مكان واحد بيتسجل فيه.
6. شغلانة المخزون: سعر الطبعة بيدخل في قيمة القطع الجاهزة (1300)، والـ528 بتروح لحساب المطبعة؛ الدفاتر بتاعة الشات الرئيسي.
7. شغلانة المخزون تظهر كمان في «الإنتاج» ولا لأ؟ (مرسومة في «المخزن» بس.)
8. النقص بيتسجل على المطبعة/الورشة على طول بدل ما يستنى الإدارة (⁦W-10⁩ النهارده بيستنى).
9. علامة اللي بيغطي بقت فيها التسليم للمطابع والورش كمان.
10. صورة ٦أ فيها أرقام صورة الأماكن (أول اليوم)، مش أرقام القصة دي بعد إرسال ١١:٣٠.

1. A new item not linked to a product: the "Blank" kind we have, or a new kind named "Material"? (Drawn as a question in 7a.)
2. Free pieces at a printer or workshop count only for the next job going to that same place, not toward any place's warning level or "To buy". This is my reading of the plan (§3.2.7): "«مستني الخامة» and «قرب يخلص» also count our pieces already at the house the job goes to".
3. "Send with it" needs the send (the main chat's) to accept several jobs at once.
4. When the sender lacks the hand-over tick: proposed as a to-do for the sending place's storekeeper; Management may prefer otherwise.
5. "Problem: redo it" on the card and the return's gap in «المخزن» are one decision: the main chat and this chat must agree where it is stored.
6. A stock job: the print charge goes into the ready pieces' value (1300), and the 528 to the printer's account; the books are the main chat's.
7. Does a stock job also show in «الإنتاج»? (Drawn in «المخزن» only.)
8. The gap is booked to the printer or workshop at once instead of waiting for Management (today, W-10, it waits).
9. The cover's tick now includes handing over to printers & workshops.
10. Picture 6a keeps the places pictures' numbers (the start of the day), not this story's after the 11:30 send.
