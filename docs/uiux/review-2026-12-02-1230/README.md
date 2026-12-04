# UX review, 2 Dec 2026 12:30 UTC (live `db4a4df`, local copy)

Releases since 06:30 UTC: the accounting system, stages 1–5 (#142, #181: «الدفاتر» row in «الحسابات» with «خلاصة الفلوس»,
«الصناديق الفرعية», «الإيصالات», «الشيكات», «المرتبات», «الشركاء والأصول», «التقارير», «إعداد الدفاتر»), #177/#169 (job
card table words whole), #178, #179, #180, #156, #149.

Checked: every books screen as Management (1366 Arabic; 360 Arabic and English) and Finance (360 Arabic: «المرتبات» not
offered, as planned); the job card's colour × size table with a 10-line T-shirt (360 Arabic and English, 1366 English): words
whole now. No page errors, nothing sideways. Not looked at this time: #179 (stop link page), #180 (editor quantity boxes).
The books haven't been started in the test data: every screen but «الصناديق الفرعية», «الشيكات» and «المرتبات» shows
«حدد تاريخ بداية الدفاتر».

For the owner: choose the books' start day and the opening balances in «إعداد الدفاتر».

Top fixes (both approved by the owner 2 Dec ~15:15 Cairo and sent as https://github.com/smah1064/test/issues/186):
1. LOW–MEDIUM, small: «الحسابات» on a phone: two rows of tabs (4 + 4 + «المزيد») and a 3-line lead take about half the
   first screen before anything usable. Proposed: while a books tab is open on a phone, row 1 «البيع والمصاريف» folds to one
   line; the lead goes under an «ⓘ».
2. LOW, small: English, 360 px, «Salaries»: «+ Employee» breaks into «+» / «Employee» (three buttons squeezed in one row).
   Wrap the buttons to two rows instead.

Picture: `review-2dec-afternoon.webp`.
