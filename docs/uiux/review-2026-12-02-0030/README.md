# UX review, 2 Dec 2026 00:30 UTC (live `9ede41e`, local copy)

New since the evening: cash on delivery removed (paying in advance only), the Marketing tab (stages 1–3), the «كلّمنا واتساب»
button, a booklet's pages counted («٣٢ صفحة»). #150 (product codes) not built yet.

Checked: leftover cash-on-delivery wording (none for customers; the dashboard's 'admin.paidNothing' only), the customer's
checkout with paying in advance (a ready-design mug, Pixel 7 Arabic and 1366 English: cart, checkout, order page), the
Marketing tab's overview (Management, 1366 and 360, Arabic). No page errors, nothing sideways. QA has already reported the
WhatsApp button over the footer (#168), the campaigns tab sideways on phones (#166) and the booklet order page (#165).

Top fixes (2 approved by the owner 2 Dec ~03:00 Cairo and sent as https://github.com/smah1064/test/issues/170; 1 approved and sent as https://github.com/smah1064/test/issues/171; 3 not sent):
1. HIGH, small: the order page's payment box has no copy buttons for the amount, the Vodafone Cash number and the InstaPay
   address; every customer now types them into the wallet app by hand. Proposed: «انسخ» beside each, «اتنسخ ✓» after.
2. MEDIUM: Marketing «طريق الشراء»: steps aren't nested (2 orders from 1 visitor; «فتحوا منتج» 0 with «١٠٠٪ وقفوا هنا»
   while later steps have people). Count each step as "got this far or further"; say when orders include people the
   visitor counter didn't count.
3. LOW, small: the cart says paying in advance twice: the «الدفع مقدّمًا وقت الطلب» box and «اختار طريقة الدفع» with a
   single choice. One box, no choice while there's one way.

Picture: `review-2dec-night.webp`.
