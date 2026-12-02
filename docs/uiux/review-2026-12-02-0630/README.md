# UX review, 2 Dec 2026 06:30 UTC (live `1235f29`, local copy)

New brief rule (3197455): re-check every screen the releases since the last review touched, at 1366 and 360 px, Arabic
and English, phones in light and dark mode; squeezed counts as broken.

Releases since 00:30 UTC re-checked: #171 copy buttons, #165 booklet line, #173, #151/#163 and 7d8c54b (order panel on a
phone), 397e674 («التفاصيل والملفات» from an order), #147, #158 («مين يطبع كل منتج» folded), marketing stages 4–5
(«الرسائل», «المواسم», the offers box at checkout), #166, #168. Biggest order: a 32-page booklet × 100 + a T-shirt with
10 colour/size lines, a long name, address and email, paid by transfer (waiting). No page errors, nothing sideways, no
squeezed button. The shop and the dashboard have no dark theme: in dark mode they show as in light mode (consistent).

#150 and #170 not built yet.

Top fixes (all approved by the owner 2 Dec ~09:45 Cairo: 1–3 sent as https://github.com/smah1064/test/issues/183, the order panel codes added to #150):
1. LOW–MEDIUM, small: Marketing on a phone: the inner tab strip (7 tabs) doesn't scroll the open tab into view; opening
   «المواسم» still shows «نظرة عامة، الزوار والمصادر، السلات…», with no sign there are more.
2. MEDIUM, small: «المواسم»'s five defaults (plan §10) leave out Egypt's biggest printing seasons: عيد الفطر, عيد الأضحى,
   الرجوع للمدارس (the shop has «المدرسة»), موسم التخرج, شم النسيم.
3. LOW, small: English hold time without am/pm ("until 4 Dec 2026, 8:33"; Arabic says «ص»), order page and dashboard.

Also noticed: the order panel lists a 10-line item's codes as a block too (like the job card in #150 point 3).

Picture: `review-2dec-morning.webp`.
