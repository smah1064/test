# UX review, 1 Dec 2026 06:30 UTC (live `2e13d8b`, local copy)

Checked: Today (Operations, Management, Finance, Catalogue; 360 px, Pixel 7, 1366; Arabic and English), «عند المطابع والورش»
(computer and phone, both languages), Products and Ready designs on phones, Statistics (Operations phone, Management computer,
English phone), the customer's second design on the same ready design and the product page (Pixel 7, both languages).
No page errors, nothing sideways, no «ليس رقمًا».

Confirmed live: #129 (Today folded on phones, remembered after reload), #109 option A (no delete box; the product page offers
«صمّم واحد جديد»), #122 (stopwatch icon), #123 (customer's day on the printers' board, sample check, phone tiles), #124, #110.

Top fixes (approved by the owner 1 Dec ~10:05 Cairo; sent as https://github.com/smah1064/test/issues/134):
1. Today on phones: Catalogue's own «الأرقام» card (7cab218) is not folded (first task at 616 px on 360); and in English the
   folded line wraps into 4 lines (109 px) with «·» starting a line.
2. Product page with a saved design: «كمّل تصميمي» keeps the blank-product line («افتح المصمم على منتج فاضي…»,
   product.js ~270 changes only the title); «صمّم واحد جديد» doesn't say it's blank.
3. Statistics tiles: 'st.same' «زي اللي قبلها» sits right after the label («طلب زي اللي قبلها»); name the period like the other
   notes («زي الشهر اللي فات») and give it its own line.

Picture: `review-1dec-morning.webp`.
