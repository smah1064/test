# Tonight's sheet: the text of every card (C1 to C20)

UX designer, 4 Dec 2026, evening (step 5b). Written against `notes-1.md`, `notes-2.md`, `notes-3.md` and the chief of
staff's rulings; where they differ from `ux.md`, they won. Everything between the two lines below is what the owner
reads.

---

**Making the dashboard easier, cleaner and more organized: 20 cards for your answer.**
**Reply with the numbers, for example: "yes for 1, 2, 5; no for 4; 11: option A". Cards 16 to 20: say which of your two decisions stands.**
**A yes approves the design only. It goes to the main chat for building only after you also say "send it".**

## Part 1: changes (1 to 13)

### 1. Should a card on «اليوم» press the right filter for you and show its first item?

- **Today:** the card «رجعت ومستنية الفحص» opens the top of «الإنتاج» with «الكل» pressed. No item that came back is
  in view; the first «سليمة ✓» is about 7 phone screens down.
- **After:** the same card opens «الإنتاج» with the filter «رجعت ومستنية الفحص ٢» already pressed and scrolled into
  view, under it the line «بتشوف: … · اعرض الكل». Only the 2 items that came back are listed; the first «سليمة ✓» is
  on the first screen. The filter and the «بتشوف» line exist today; what is new is that the card presses the filter
  for you.
- **Your yes also covers:** every card, badge and shortcut opens its own filter with the first item in view, and a
  list opened from the menu starts on «الكل». Also: «مستني يتبعت», the late cards, «عينات وصلت», «مرتجعات مستنية
  قرارك», Finance's two payment cards, the running-low cards (to «المخزن»); filters that are missing today are added
  (transfers to check, late, sample arrived, money to give back).
- **Not covered:** cards that count wrong or open the wrong list. Those are faults, on the separate list.
- **Changes something you approved?** No. It does what you asked on 29 Nov (#67): cards that open the filtered list.
- **We recommend:** yes. It saves about 7 screens of scrolling each time someone checks work that came back.
- **Effort:** medium.
- **Small print:** in the AFTER the «بتشوف» line is a little shorter than today's (without «(٢ شغل)» and «✕»). The
  empty list and the "opened from the menu" state are not drawn.
- **Pictures:** `c1-before.webp` BEFORE: lands on «الكل», nothing in view · `c1-after.webp` AFTER: filter pressed, first item shown.

### 2. Should «الموافقات» open on the team's requests, with one row of chips for the whole page?

- **Today:** the first screen is all warehouse cards. The team's first request is about 3 phone screens down, and
  the chips «مستنية / الكل» sit under the warehouse block and filter only the part below them.
- **After:** one chip row at the top: «الكل ٧ · طلبات الفريق ٤ · مرتجعات ١ · المخزن ٢» (on a phone the row scrolls
  sideways; the fourth chip is cut at the edge). Then the 4 team requests, oldest first, the first one on the first
  screen; then the returned piece; then the warehouse cards; the one card that needs no decision folds at the
  bottom as «للعلم بس (١)». The «مستني» tag leaves every card. Nothing is removed: the same 8 cards. Decided
  requests go behind one more folded line at the bottom, «اللي اتقرر» (not drawn).
- **Your yes also covers:** each screen opens on what waits for you now, in the order of the work; finished records,
  settings and history fold behind one line. Also: «كل الطلبات» opens on orders still in work; «سجل النشاط» opens on
  today; «الخزنة والبنوك», «إعداد الدفاتر» and «الفريق والصلاحيات» fold their set-up parts.
- **Not covered:** the order of the groups in «الإنتاج» (card 16) and the order inside «المخزن», which stay.
- **Changes something you approved?** No. The warehouse cards were placed in «الموافقات» on 3 Dec; their order on
  the page was never decided.
- **We recommend:** yes. What a person is waiting on comes first, not 3 screens down.
- **Effort:** medium.
- **Pictures:** `c2-before-1.webp` BEFORE: first screen, warehouse cards only · `c2-before-2.webp` BEFORE: first team request, far down · `c2-after-1.webp` AFTER: chips on top, requests first · `c2-after-2.webp` AFTER: then the returned piece · `c2-after-3.webp` AFTER: warehouse, then «للعلم بس».

### 3. After Finance confirms a transfer, should the panel offer the next transfer?

- **Today:** confirming one transfer takes 5 taps, 2 screens and a dialog. After the save the panel shows «✓ اتدفع
  ٣٧٥ ج.م. بالتحويل» and nothing about the next transfer; she goes back to the list to find it.
- **After:** the same panel after the same save, with one button under the payment result: «التحويل اللي بعده
  (فاضل ١)». It opens, in the same panel, the next order the list counts as a transfer to check, oldest first. When
  none is left: «مفيش تحويلات تانية مستنية. ✓» and no button.
- **Your yes also covers:** a save shows its result where the eye is, with the next item; a choice never jumps the
  page; a look-up opens on top and closing it returns to the half-done job with what was typed kept. Also: after
  «✓ وافق على الطباعة» in «المراجعة», a shortcut «ابعتها دلوقتي»; «صرف» and «استلام» show «اتسجّل» in view; a phone
  call in the middle of a send no longer loses the chosen printer or workshop and day.
- **Changes something you approved?** No. The order stays one side panel (29 Nov, #67).
- **We recommend:** yes. On a busy day (about 30 transfers) she never goes back to the list between them.
- **Effort:** small here; medium for the rule everywhere.
- **Small print:** the AFTER picture shows one line more than this card promises («اتسجّل: وصل ٣٧٥ ج.م.», which only
  repeats the result above it) and writes the count «(١ فاضلين)»; the button will read «(فاضل ١)». In the test data
  the next transfer would be POD-1026, which also waits for Management's approval of an overpayment.
- **Pictures:** `c3-before.webp` BEFORE: paid, nothing about the next · `c3-after.webp` AFTER: the "next transfer" button.

### 4. Should Operations tick several pieces of one order and send them together?

- **Today:** POD-1010 has 3 pieces waiting, all for the same printer, and each row has its own send button. Tapping
  one opens a panel about that one piece; the choice of printer or workshop starts far down it.
- **After:** each row has a tick box. With the 3 pieces ticked, a bar at the foot: «٣ متعلّمين» · «شيل العلامات» ·
  «ابعتهم مع بعض». «ابعتهم مع بعض» opens today's send panel titled «ابعت ٣ قطع لمطبعة أو ورشة واحدة», listing the 3
  pieces at its top, with the choice of printer or workshop right under them and one agreed day.
- **Your yes also covers:** working on several jobs of one order, or of one printer or workshop, at once. Also:
  one «استلمناها» for what one trip brought (each piece is still checked on its own), as «فيلم DTF» already does.
- **Not covered:** how the files, the WhatsApp message and the blanks slip carry several pieces. They are not drawn
  yet and come back to you as a picture before building.
- **Changes something you approved?** No. It adds to the send panel you approved today (#261, 4 Dec); "nothing ticked
  before you pick a printer or workshop" (#143, 1 Dec) is kept.
- **We recommend:** yes. Three sends of the same order to the same printer become one.
- **Effort:** large.
- **Small print:** the printer in the test data has no e-mail or WhatsApp number, so the sending choices are greyed
  in both pictures. The study's count of taps is not shown by these pictures and is not quoted.
- **Pictures:** `c4-before-1.webp` BEFORE: three rows, three send buttons · `c4-after-1.webp` AFTER: three ticked, one bar · `c4-before-2.webp` BEFORE: panel names one piece · `c4-after-2.webp` AFTER: panel lists all three.

### 5. When work comes back from a printer or workshop, should one tap «كله رجع سليم» fill the count?

- **Today:** the slip fills the first screen; the form starts on the second. Each line has four empty boxes «سليم /
  بايظ / ناقص / ما اتستخدمش», and he types every one.
- **After:** the slip folds to one line at the top («إيصال … · ١ صنف · اتسلّم ٣٠ نوفمبر»), so the form is on the first
  screen. Under it, a plain button «كله رجع سليم». One tap fills «سليم» on every line with what was handed over, with
  the hint «اتملت باللي اتسلّم. غيّر بس السطر اللي فيه مشكلة.» He changes only a line with a problem, then presses
  «سجّل الاستلام» as today. Nothing is filled until he taps.
- **Your yes also covers:** where the answer is almost always the same, one tap gives it, or the box starts with it
  when nothing is being counted (the amount due in a payment, this month in a period); pick lists show the right
  people first (a cheque received offers customers first, not all 57 accounts). Blind counts stay blind.
- **Not covered:** choosing the only printer or workshop in advance in the send panel.
- **Changes something you approved?** It adds one button to the hand-back form you approved on 3 Dec (#202, no
  printing in house) and folds its slip to one line. Nothing is removed.
- **We recommend:** yes. Most work comes back fine; the count becomes one tap and a check.
- **Effort:** small.
- **Small print:** the test data had no job back that left with our blanks, so one job was marked back on a copy.
  This slip has one line, so a line with a problem is not drawn.
- **Pictures:** `c5-before-1.webp` BEFORE: the slip fills the screen · `c5-before-2.webp` BEFORE: four empty boxes per line · `c5-after-1.webp` AFTER: slip folded, the new button · `c5-after-2.webp` AFTER: after the tap, filled.

### 6. Should the storekeeper's «اليوم» list the work waiting for him?

- **Today:** his «اليوم» shows only «صندوقي», «مرتبي» and «آخر تعديلاتك». Nothing tells him that work came back with
  our blanks to count, or that goods wait to be received.
- **After:** above those three, «محتاج منك دلوقتي» with three cards: «رجعت من المطابع والورش: عِدّ خاماتنا ١»,
  «بضاعة مستنية استلام ٢», «تحويلات في الطريق ١», and one quiet line «ناقصين: الحسابات هي اللي بتطلبهم ٢٦». All on
  the first screen; each opens the item in «المخزن». A card shows only when something waits (so «إيصالات مستنية
  تسليم» and «جرد الأسبوع مستنيك», at 0 today, are not drawn).
- **Your yes also covers:** how we read your Q6 yes of today: a parcel back from a printer or workshop with our
  blanks comes to the storekeeper first, to count them, and his save sends the pieces on to Operations' check; jobs
  that left with none of our blanks stay with Operations, as today. And the rule: every hand-off raises a card for
  whoever receives it. Also: Finance's «فلوس لازم ترجع» when a paid order is cancelled; Operations' shipped but not
  yet delivered; the answer to a team member's request.
- **Changes something you approved?** No. You have not seen the storekeeper's «اليوم» before; no new menu entries
  (1 Dec). It builds on your Q6 yes of today.
- **We recommend:** yes. His work finds him, instead of him finding it deep in «المخزن».
- **Effort:** medium.
- **Small print:** one job was marked back on a copy so that card 1 has a count; in the test data it is at 0.
- **Pictures:** `c6-before.webp` BEFORE: three cards, no work · `c6-after.webp` AFTER: his work on top.

### 7. Should your «اليوم» show only your decisions first, and the team's queues as short lines?

- **Today:** 18 cards over about 3.6 phone screens; transfers to check are the 13th card.
- **After:** «محتاج منك دلوقتي» keeps two cards: «موافقات مستنياك ٦» and «مرتجعات مستنية قرارك ١». Below, «شغل
  الفريق» has the 11 team queues as one line each with its count, in the order of the work (transfers 2nd, on the
  first screen); «المخزن والفلوس» has 5 lines: the three running-low kinds (blanks, production supplies,
  packaging), overdue bills of suppliers, printers and workshops, and work with no price. Every title and count is
  today's; the card area is 460 px shorter.
- **Your yes also covers:** one «اليوم» per role, in that role's order of work: cards only for what waits for that
  person, other roles' work as quiet lines. Also: Operations' cards put in the order of the work.
- **Not covered:** Finance's «الأرقام» line (card 19).
- **Changes something you approved?** Yes: the «اليوم» cards (29 Nov, #67; after no printing in house, 3 Dec, #240)
  and the running-low cards (3 Dec, #202) become lines instead of cards. Their words stay.
- **We recommend:** yes. Your two decisions are the first thing you see; the rest is one glance.
- **Effort:** medium.
- **Small print:** this picture also shows a fault (two different counts for «مستني يتبعت»); it is on the separate
  list.
- **Pictures:** `c7-before-1.webp` BEFORE: 18 cards, first part · `c7-before-2.webp` BEFORE: the last five cards · `c7-after.webp` AFTER: two decisions, then lines.

### 8. Should the shipping part stay folded until every piece is checked?

- **Today:** on POD-1008 (2 of 8 pieces done) the shipping part shows four fields, «حفظ», a red «سجّل إنه اتشحن» and
  «سجّل إنه اتسلّم», though the order cannot ship yet and the server refuses the press.
- **After:** the fields and their three buttons fold to one grey line until every piece is checked: «الشحن بيفتح لما
  كل القطع تتفحص (٢ من ٨ خلصوا)». Everything else in the panel stays.
- **Your yes also covers:** one main button per state and role, only where it can work; others hidden, or greyed
  with the reason. Also: the send panel's foot button really sends; the yes/no buttons in «الموافقات» become one pair;
  the pause dialogs.
- **Changes something you approved?** Yes, in how buttons show: "one side panel with all its real buttons"
  (29 Nov, #67). Every button stays; each appears only in the state where it works.
- **We recommend:** yes. Nobody presses a button that can only fail.
- **Effort:** medium.
- **Small print:** only this state is drawn; not paid, shipped and delivered follow the same rule. The study found the
  same red button on all 12 orders not yet shipped; the pictures show one.
- **Pictures:** `c8-before.webp` BEFORE: fields and red button · `c8-after.webp` AFTER: one grey line.

### 9. Should the customer's day have one name everywhere in the dashboard: «معاد العميل»?

- **Today:** in «كل الطلبات» the sort says «ميعاد التسليم، الأقرب الأول» and each order says «الاستلام المتوقع: …».
  These are two of its four names; the board and the late cards say «معاد العميل», and the payment box says «ميعاد
  التوصيل».
- **After:** the same screen: the sort says «معاد العميل، الأقرب الأول» and each order «معاد العميل: …». The board and
  the late cards already say it. The payment box keeps «ميعاد التوصيل», inside the sentence you approved this morning.
- **Your yes also covers:** one list of names for the team's screens, used by every chip, card, tab and menu entry,
  in both languages; «تسليم» kept for the hand-over to a printer or workshop only; the order number written one way.
  The customer's pages keep their own words.
- **Not covered:** words you approved: «قيد التنفيذ», «الطلب مستني يتبعت», «إيصال», «مين يطبع كل منتج», the group
  names of «الإنتاج».
- **Changes something you approved?** Not as far as our records show. We have not checked whether «الاستلام المتوقع»
  was in your 29 Nov pictures.
- **We recommend:** yes. One day, one name.
- **Effort:** small.
- **Small print:** on a phone the sort box cuts the words in both pictures. This picture also shows two faults; they
  are on the separate list.
- **Pictures:** `c9-before.webp` BEFORE: two names for one day · `c9-after.webp` AFTER: «معاد العميل» in both.

### 10. Should each printer's or workshop's page show its jobs with their days, what it makes, and its days to pay?

- **Today:** the page of a workshop («ورشة المعادي لليزر والـCNC») opens on money (buttons and totals), then its
  prices and the jobs sent, without their agreed day. What it makes is on another screen; its days to pay are only
  inside «عدّل البيانات», at 0, so every bill shows red «ميعادها عدّى». In the test copy 5 of the 6 printers and
  workshops show «متأخر».
- **After:** the same page, reordered: its kind of work and a green «واتساب» button at the top; «شغل عندهم دلوقتي (٢)»
  with each job's agreed day, one red «متأخر ٤ أيام», and a link to «عند المطابع والورش»; «بيعملوا إيه (٥)»; the
  prices folded; then «الحساب» with the line «أيام الآجل: ٣٠ يوم», and bills late only after those days.
- **Your yes also covers:** you said yes to this today (Q7): each supplier, printer and workshop has its own days to
  pay, set on its page, and «متأخر» counts from them. This is how it would look. And the rule: one home for each
  thing; every other mention is a one-line summary that links there (for example one place for balances).
- **Not covered:** what «متأخر» shows on an account whose days are not set yet (today 0 means cash, so late from day
  one); we will ask with the next picture. Setting the approval limit in one place.
- **Changes something you approved?** Yes: this page (29 Nov) grows from money first to the whole workshop. Kept: the
  board as its own entry (30 Nov), the list «مين يطبع كل منتج», the warehouse tab «المطابع والورش» (4 Dec).
- **We recommend:** yes. Who has which job, how late, and what we owe, on one page.
- **Effort:** large.
- **Small print:** for the AFTER, 30 days to pay were set on this workshop in a copy. The kind-of-work line uses the
  workshop's own note; a real field for it would be new.
- **Pictures:** `c10-before-1.webp` BEFORE: money first, jobs undated · `c10-before-2.webp` BEFORE: every bill late · `c10-after-1.webp` AFTER: jobs, days, what it makes · `c10-after-2.webp` AFTER: bills with 30 days.

### 11. Which menu: option A (in the order of the work) or option C (today's, with a few moves)? Or keep today's?

- **Today:** on the computer, «الموافقات ٦» is the first entry of the last group «الإدارة والإعدادات», below the
  screen at 1366 × 768. 24 entries in 6 groups.
- **After, option A:** «الموافقات» right under «اليوم», then «الطلبات», «العملاء» (new), «المخزن», «الفلوس», «الكتالوج»,
  «التسويق», and «التقارير والإعداد» (new) last; «أدوات الإنتاج» goes.
- **After, option C:** «الموافقات» right under «اليوم», then «الطلبات» (now with customers and statistics), «أدوات
  الإنتاج», «المخزن» on its own, «الكتالوج», «التسويق», «الفلوس», «الإدارة والإعدادات».
- **Your yes also covers:** daily things first, set-up and reports last, in the menu and in «المزيد» on phones; every
  name and badge stays; each role still sees only its entries.
- **Not covered:** the phone bars, and the order of the tabs in «الحسابات» and «المخزن».
- **Changes something you approved?** Yes, either way. A: the menu groups and their order (29 Nov, #67; «التسويق»,
  1 Dec; the board second, 30 Nov); «أدوات الإنتاج» goes and «المخزن» leaves it (3 Dec). C: «المخزن» on its own
  (3 Dec), «طلبات الحقوق» moves, the order inside «الطلبات» (30 Nov), «الموافقات» pinned.
- **We recommend:** option A. Same cost as C, and the only one that reads in the order of the work.
- **Effort:** small (either option).
- **Small print:** the pictures show the menu column only, so the bottom of the screen is not visible; «الموافقات» is
  the second entry in A and C.
- **Pictures:** `c11-before.webp` BEFORE: «الموافقات» in the last group · `c11-after-a.webp` AFTER A: order of the work · `c11-after-c.webp` AFTER C: a few moves.

### 12. Should the storekeeper be able to cancel his own note the same day, and ask for a correction after that?

- **Today:** a receipt he recorded today has only «اطبع» and «اطبع ملصقات»: no cancel, no edit. A receipt, an issue,
  a supplies or packaging note and a return can never be cancelled.
- **After:** on today's receipt, a plain «الغي الإذن». It asks once: «تلغي …؟ الكميات هترجع زي ما كانت.» with «الغيه»
  and «لا، سيبه». On a receipt from an earlier day, «الغي الإذن» is greyed with «ده من يوم تاني», and «اطلب تصحيح»
  sends a correction to «الموافقات».
- **Your yes also covers:** one question before anything final or unusual; a same-day cancel of one's own note, then
  a correction that waits for Management. Also: locking a month in the books; «اعتمد الكل» on a count with a large
  difference; a money move that would take a place below zero; «هالك» on a returned piece.
- **Changes something you approved?** No. "Stock notes cannot be cancelled" was the Warehouse chat's choice, not
  yours. The approval limit (EGP 5,000) stays.
- **We recommend:** yes. A mistake typed today is fixed today, by the person who made it.
- **Effort:** medium.
- **Small print:** today's receipt was recorded on a copy for the picture. Not drawn: a note Finance already
  matched to the bill (also greyed, with «الحسابات طابقته مع الفاتورة»), the confirmation after cancelling, and the
  line «التصحيح مستني الإدارة». These pictures also show a fault (the plus sign in «١٢+»); it is on the separate list.
- **Pictures:** `c12-before.webp` BEFORE: today's receipt, no cancel · `c12-after-1.webp` AFTER: «الغي الإذن» on today's · `c12-after-2.webp` AFTER: the one question · `c12-after-3.webp` AFTER: older receipt, ask a correction.

### 13. In «المنتجات», should the row open the product, with the rare buttons behind «⋯»?

- **Today:** 50 products per page; each row has a dark «تعديل», an outlined «إيقاف مؤقت» and «⋯» (147 buttons), and
  a green «على الموقع» on 48 rows. The page is about 9.8 phone screens. «وقف البيع» is already behind «⋯».
- **After:** a tap on the row opens the product. «تعديل», «إيقاف مؤقت» and the green «على الموقع» leave the row;
  «إيقاف مؤقت» goes behind «⋯», above «وقف البيع»; items in that list are a finger high. 49 buttons; the page is about
  7.1 screens. Tags show only what is not normal, so «من غير تكاليف» stays on 40 of the 50 rows.
- **Your yes also covers:** no button repeated on every row; the row opens the item, rare actions behind «⋯»; a tag
  only for what is not normal; every target a finger high. Also: «تصميمات جاهزة» («على الموقع» on 51), «الفريق
  والصلاحيات», «الموافقات», «الكوبونات».
- **Not covered:** the rows of «كل الطلبات» («افتح الطلب», «مدفوع»), the dark «اصرف» in «المخزن», and the rows of
  «الإنتاج».
- **Changes something you approved?** Possibly. «وقف البيع» behind «⋯» (29 Nov, #67) is kept. If your 29 Nov
  picture of this row had «تعديل» and «إيقاف مؤقت» on it, this changes that; we have not checked the picture yet.
- **We recommend:** yes. A third of the buttons, and the page is shorter by almost 3 screens.
- **Effort:** medium.
- **Pictures:** `c13-before.webp` BEFORE: two buttons and a tag a row · `c13-after.webp` AFTER: row opens, «⋯» open.

## Part 2: two new questions (14, 15)

### 14. May Operations send a DTF film to the printer themselves?

- **Today:** Operations can prepare a film in «فيلم DTF» but is refused at the last button «ابعت الفيلم للمطبعة»;
  only Management can send it. This was never decided.
- **After:** if yes, Operations' button works as it does for you. If no, their last button becomes «ابعت للإدارة
  توافق» and the film waits in «الموافقات».
- **Your yes also covers:** Operations sends a film the same way as every other job.
- **Changes something you approved?** No, either way.
- **We recommend:** yes. They already send every other job.
- **Effort:** small.
- **Pictures:** none (text card).

### 15. Who handles a rights request (someone says a design uses their work): Operations, or Catalogue?

- **Today:** Operations handles it, and asks Management to pause the design. This was never decided.
- **After:** if Catalogue: the request goes to Catalogue, who look after the designs; pausing a design still waits
  for Management, and Management sees every request. If Operations: as today.
- **Changes something you approved?** No.
- **We recommend:** Catalogue, with every request visible to Management.
- **Effort:** small.
- **Pictures:** none (text card).

## Part 3: two of your own decisions that pull against each other (16 to 20)

### 16. «مستني الدفع» in «الإنتاج»: last (29 Nov) or first with the customer's name (4 Dec)?

- **Today:** «مستني الدفع» is the last of five groups, about 10 phone screens down, its count a filter at the top
  (off the screen on a phone). This is your decision of 29 Nov (#67): "at the end, with its count at the top jumping
  to it".
- **After:** picture a is today, as built. Picture b is your yes of 4 Dec (card 13 b): «مستني الدفع» first, each order
  with the customer's name; the other groups move down one screen. Picture b changes your decision of 29 Nov.
- **We recommend:** we do not pick: both are your decisions.
- **Effort:** small either way.
- **Small print:** «الإنتاج» counts 5 «مستني الدفع» where «كل الطلبات» counts 3 (and 2 transfers): a fault, on the
  separate list. The customers' names are made-up test names.
- **Pictures:** `c16-a.webp` A: as built, last · `c16-b.webp` B: first, with names.

### 17. A guest's orders joining an account: only with the SMS check (28–29 Nov), or same browser and same mobile (4 Dec)?

- **Today:** a guest's orders join the account on the same browser with the same mobile (your yes of 4 Dec, live
  since this morning).
- **First decision (28 and 29 Nov):** join by phone only together with the SMS check, "neither interim change". If
  it stands, joining waits until the SMS check exists.
- **Second decision (4 Dec):** as live today. Nothing may widen it (for example by mobile alone) without asking you.
- **We recommend:** we do not pick: both are your decisions.
- **Effort:** small either way.
- **Small print:** our records do not show that you were reminded of the first answer on 4 Dec.
- **Pictures:** none (text card; the change is on the customer's side).

### 18. Long rows of tabs on a phone: slide with arrows, or three tabs and «المزيد»?

- **Today:** both exist. Marketing (2 Dec) and the warehouse (3 Dec) slide the open tab into view with arrows; the
  books (2 and 3 Dec) show three tabs and «المزيد», with a first row that folds.
- **First:** every long row slides with arrows («الحسابات» would change).
- **Second:** every long row shows three tabs and «المزيد» («المخزن» and «التسويق» would change).
- **We recommend:** we do not pick: both are your decisions.
- **Effort:** medium either way.
- **Pictures:** none (text card).

### 19. Finance's «اليوم»: only money (29 Nov), or with the production counts (30 Nov)?

- **Today:** Finance's home opens with the «الأرقام» line of production counts (no amounts).
- **First decision (29 Nov, #67):** Finance's «اليوم» shows only money. Her «الأرقام» would show money only.
- **Second decision (30 Nov; one line on phones, 1 Dec):** the «الأرقام» line with production counts for everyone
  who sees orders. As today.
- **We recommend:** we do not pick: both are your decisions.
- **Effort:** small either way.
- **Pictures:** none (text card).

### 20. May «صرف» still take a made job's blank, or only the hand-over slip?

- **Today:** «صرف» shows «٦ قطعة مدفوعة مستنية صرف للإنتاج», so a made job's blank can leave by «صرف» or on the
  hand-over slip.
- **First decision (3 Dec, no printing in house):** «صرف» is for packing only; a made job's blank leaves only on the
  hand-over slip. «صرف» would list production supplies, packaging and plain or returned pieces, and the «٦» goes.
- **Second (3 Dec):** «صرف» approved as drawn, and a later warehouse note still lets production take a blank by
  «صرف». As today, both ways out.
- **We recommend:** we do not pick: both are your decisions.
- **Effort:** medium either way.
- **Small print:** today a blank taken by «صرف» leaves with no slip and is never counted back. That is a fault, on the
  separate list whichever way you answer.
- **Pictures:** none (text card).

## Drawn next (your yeses of today that no card shows tonight)

- Q1: an order with an uploaded screenshot waits for Finance instead of cancelling itself (touches the 24-hour hold
  of 28 Nov).
- Q2: a made piece of a cancelled order waits for your decision like a returned piece; the old tick leaves the cancel
  form (touches 3 Dec).
- Q3: a failed delivery is sent again once at our cost after reaching the customer; a second failure comes to you.
- Q4, your way: the customer sees a newer delivery date with the reason that the order is running late; nobody types
  a message.
- Q5, Finance's side: Finance orders from the supplier (the storekeeper's side is in card 6).
- Q8: money a partner puts in or takes out waits for you when Finance records it.

---

## For the faults list (not on any card)

1. Two counts for «مستني يتبعت» on Management's «اليوم»: the «الأرقام» line says ١٤, the card says ٩ (mona, 360;
   `c7-before-1`, also `c7-after`).
2. «كل الطلبات» sorted «الأقرب الأول» puts the cancelled POD-1003 first, with a past day (27 Nov); a cancelled order
   still shows a customer's day (mona, 360; `c9-before`).
3. POD-1004 shows both «اتلغى» and the tag «مستنية الدفع» (mona, 360; «كل الطلبات», `c9` pictures).
4. «الإنتاج» counts ٥ «مستني الدفع» while «كل الطلبات» says «٣ طلبات مستنية الدفع، تحويلين للمراجعة» (mona, 360;
   `c16-a` and the top of «كل الطلبات»).
5. The quantity shows as «١٢+», the plus sign on the wrong side in Arabic, on every receipt row of «آخر أذونات
   الاستلام» (hassan, 360; «المخزن» → «استلام»; the `c12` pictures).
6. Operations sees a broken picture for the payment screenshot in an order's payment box (the server refuses it):
   ahmed, 360, POD-1008's panel, above the part `c8` shows.
7. Possibly already listed: POD-1026 is counted in «تحويلين للمراجعة» but its row reads «مستني موافقة الإدارة», and the
   banner's «اعرضهم» lists 7 orders (unpaid and cancelled too), not the 2 transfers (sara, 1366; «كل الطلبات»).

## Notes for the chief of staff

1. **C12: pictures not there yet.** When I wrote, the folder held `c12-before.webp` (still IN-0004 of 27 Nov, the old
   picture, with no cancel) and `c12-after-3.webp` (IN-0004 greyed, «ده من يوم تاني», «اطلب تصحيح»); `c12-after-1`
   and `-2` did not exist and the old `c12-after` is gone. The card is written for your four-picture redraw; the QA
   reviewer must check «Today» against the new `c12-before` (a receipt made today). I left the note's number out of
   the question («تلغي …؟») so it holds whatever number the copy gives.
2. **C3: redraw recommended (small).** The picture shows «(١ فاضلين)», which the owner would read as wrong Arabic,
   and the repeated «اتسجّل» line. The small print covers both, but a redraw with only the button «التحويل اللي بعده
   (فاضل ١)» is cleaner. New wording: `dpay.next` · "Next transfer ({n} left)" · «التحويل اللي بعده (فاضل {n})» (one
   form for every n). `dpay.saved` is dropped. My settlement of "next in line": the same set the list's banner counts
   as transfers to check, oldest first; in this data that is POD-1026, which also waits for Management's approval.
   If you prefer "only transfers Finance can confirm herself", the button would read "none left" in this data and
   the picture must change.
3. **C1: small redraw or accept the small print.** The AFTER changed the words of today's «بتشوف» line (dropped «(٢
   شغل)» and «✕»). Since the ruling says the line already exists, the cleanest picture keeps today's words exactly.
4. **C7: design reviews.** «تصميمات مستنية مراجعتك» says "your review"; I think it belongs in the decision block with
   the approvals and returns. Not on the card; if you agree, redraw with three cards there.
5. **C2: decided requests.** My call: a second folded line at the bottom, «اللي اتقرر» / "Decided" (new key
   `ap.decided`), opening the decided requests newest first. Not drawn; the card says so.
6. **C10: open point.** What «متأخر» shows while an account's days are unset (hidden, or late from day one as today)
   is not settled; the card says it is not covered and will be asked with the next picture. The workshop drawn is
   «ورشة المعادي», not the spec's «النخبة».
7. **C4:** the files, the WhatsApp message and the blanks slip for several pieces are not designed; the card keeps
   them out of the yes. Someone must design them before building.
8. **C6:** today's «المخزن» lists «١ جرد لسه مخلصش» (an open spot count), not in the spec; could become a card in the
   warehouse's own words. The study's "1,149 px down" was dropped (no slip waits for «سلّم» in this data).
9. **C9 and C13:** each "changes something you approved?" depends on a 29 Nov picture nobody has opened (the old
   date word on order rows; the products row). One look at those pictures would settle both lines.
10. **C16:** the sheet must carry "changes your decision of 29 Nov" beside picture b (it is not drawn on the picture);
    the card's After says it.
11. **C8:** the 12-orders figure is cross-checked but not shown by the pictures; it is in small print only. Drop it if
    the QA reviewer prefers.
12. Issue numbers and dates are kept on the cards as the sources the brief asks for; no finding ids or file names
    appear in the owner's text except the picture names in the "Pictures" lines.
