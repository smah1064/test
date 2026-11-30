# Reviewer E (30 Nov 2026, 20:30–21:00 UTC): «عند المطابع والورش», send form, split jobs, Production filters, Statistics

Live10 = 94d7f34, local copy. 9 jobs sent (2 through the real form), steps moved, sample photos (drawn mug), one sample
fine and one a problem, a 2-part × 2-step plan (POD-1012 given 9 pieces in the copy), price lists. Pictures in out/.
Checked by the UI/UX chat: s1-zoom-overlap, s5-stats-ops-nan («رجّعنا فلوس: ليس رقمًا»), s1-panel-customer-late.

## 1. «عند المطابع والورش»
Works: tiles, chips, grouped by printer with record, RTL step bar, late rows pink with the day, one action per row,
Cairo-time story, in-page questions, sample photo + fine/problem, ready WhatsApp text on a problem, clear refusal of a
step before the sample, menu badge + Today card, Finance read-only, Operations sees no money (server drops cost/owed).
1. HIGH: an agreed day later than the customer's delivery day is never flagged (POD-1014: customer Thu 3 Dec, printer
   Sat 5 Dec, row says «مستني العينة»; POD-1013 express sent with a later day shows «شغالين عليها، باقي يومين»). The
   customer's day is only grey text in the panel. Warn in the send form, mark on the board «بعد معاد العميل», sort it to
   the top. admin-house-jobs.js stateOf/rowHtml use house.due only (server sends deliverBy); admin.js sendPanel never shows
   the customer's day. s1-panel-customer-late.desk.ar.png.
2. MEDIUM: a sample photo waiting for our check reads as waiting on the printer («مستني تأكيدهم» + «فكّرهم», «مستني
   العينة»); no chip/tile "sample arrived, look at it". Should say «العينة وصلت: شوفها» opening it. stateOf/rowAction.
   s1-board-full.desk.ar.sherif.png, s1-panel-sample-wait.desk.ar.png.
3. MEDIUM: on the computer the step pill runs over the «اتبعتت» time (ar: POD-1013; en: 6 of 8 rows). s1-zoom-overlap,
   s1-board.desk.en.png.
4. MEDIUM: the panel's main button is a step the server refuses while the sample isn't fine («شغالين عليها» → «ضيف صورة
   أول قطعة وعلّم إن العينة تمام الأول», which asks for a photo already there); Production's «استلمته منهم» likewise.
   Disable them with the reason; make the sample check the main action (needsSampleFirst unused). s1-panel-bottom.m360.ar,
   s1-panel-step-refused.desk.ar.
5. LOW: 360 px: lead text, 5 tiles and chips fill the first screen, no job visible (list above the fold).
6. LOW: the job-name button in rows is 22 px tall on phones.
7. LOW: names differ across screens: «استلمناها» vs «استلمته منهم»; «سليم ✓»/«سليمة ✓»/«سليم: خلص»; «جاهز/جاهزة للاستلام».
8. LOW: read-only Finance still sees the big green «قولّهم على واتساب» on a sample problem. s1-panel-role.desk.ar.sara.
## 2. Send form
Works: disabled «إرسال» with the hint until a day is set; channel follows the printer; «محتاج عينة»; green «اتفتح واتساب…».
1. MEDIUM: email-only printer is a dead end: «الإرسال بالإيميل لسه متظبطش… Hostinger (BREVO_API_KEY و MAIL_FROM)», WhatsApp
   greyed «(مفيش رقم)», nothing says add the printer's number in «المطابع والورش». s2-send-delta-emailoff.desk.ar.
2. MEDIUM: a past agreed day is accepted (typed; server houseDueOf takes up to a year back) → «متأخر ٣ أيام» at once.
3. MEDIUM: after sending, the form stays open with «إرسال» enabled; a second press sends again (200, a second send, WhatsApp
   again); same for plan jobs. s2-send-after.desk.ar, s3-plan-after-send.desk.ar.
4. LOW: phone channel chips 40 px, file chips 42 px. 5. LOW: the API accepts a send with no day («من غير معاد»).
## 3. Split jobs («خطة الشغل»)
Works: computer grid (parts × steps), place/state/one action per box, a send form per box with that step's files, board rows
per part tagged «المرحلة ٢ من ٢: تطريز» / «دفعة أ: ٥ قطع», cost per part, in-page plan editor.
1. MEDIUM: on phones the grid stacks and boxes lose their part (no «دفعة أ/ب»). planCell. s3-plan.m360.ar.
2. MEDIUM: methods not matched to the item (13 for a mug); an «تطريز» step on a DTG T-shirt went out with only the preview
   PDF, no warning. s3-plan-editor-mug.desk.ar, s3-plan-after-send.desk.ar.
3. LOW: «قسّم الكمية» offered on a 1-piece item. 4. LOW: a part's row shows its quantity twice.
## 4. Production filters
Works: «الكل» first and marked, aria-pressed, «بتعرض: … اعرض الكل ✕», only late work framed red, zero filters disabled,
press again → «الكل», the 94d7f34 fix holds, 44 px.
1. MEDIUM: "late" means two things: the filter counts only the customer's day; POD-1015 «متأخرة: معادها كان…» (late at the
   printer) is left out while the board's badge counts it. s4-card-late-at-printer, s4-queue-late.
## 5. Statistics
Works: Operations gets no money from /api/admin/stats, /stats/products/:id or stats.csv; screens per role correct; comparisons,
lists, 6-month trend, product details.
1. MEDIUM: Operations sees «رجّعنا فلوس: ليس رقمًا»: roles.js treats `refunded` as money and drops `problems.refunded` (a
   count); admin-stats.js ~224 prints num(undefined). s5-stats-ops-nan.m360.ar.
2. MEDIUM: on phones the product table stays a table and scrolls inside its card (679 px in 326 px); cost, profit, margin,
   problems and trend off-screen with no hint. s5-stats-table.m360.ar.sherif / .ahmed.
3. MEDIUM: profit shown as fact when costs are missing (mug margin 95.4%, «المكسب (بعد التكاليف)» ٥٬١٦٠ of ٦٬١١٠) with no
   «تقريبي» / missing-cost note (Accounts has one). s5-stats.desk.ar.sherif.
Not tested: Catalogue (karim has no password in the seed, and no orders.view), email sending, WhatsApp delivery, camera
upload, the plan's problem path, refresh with a dialog open, the English send form.
