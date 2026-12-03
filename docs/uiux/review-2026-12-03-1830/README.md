# UX review, 3 Dec 2026 18:30 UTC (live `eb2532d`, local copy)

Releases since 12:30 UTC: the Warehouse fix batch #234 (incl. #229 points 1–2: tabs with arrows, the lead behind «ⓘ»), #232
(job card two sizes a line on a computer), Code check batches #236 (Express 5, sharp, SDK upgrades), shop QA #235–#239, the
profit view's printer charges, and the owner's decision «No printing in house» (#240, `docs/no-inhouse/plan.md`, CLAUDE.md).

Re-checked: Warehouse tabs and «ⓘ» at 360 px Arabic and English (the open tab in view on «جرد», «ملصقات QR», «التقارير»);
the job card at 1366 Arabic and English (two chips a line); the shop's home, editor, cart and order page on a Pixel 7
(Arabic and English): no errors, nothing sideways.

No printing in house, customer texts: the plan's §3.4 covers home.step2, home.lead, the tracking hint and the item steps.
Five more places still say "one at a time / individually" (N-6 drops those):
- `footer` (every page): «طباعة حسب الطلب، قطعة واحدة في كل مرة» / "print on demand, one item at a time";
- `order.meta.*` (5 forms, the order page header): «منتج واحد بيتطبع لوحده» / "1 item, printed individually";
- `hm.a5` (home questions): «كل قطعة بتتطبع لوحدها» / "Every piece is printed on its own";
- `panel.oneOff` and `.make` (editor price note, computer): «قطعة قطعة» / "one at a time";
- `design.note` and `.make`: «كل قطعة بتتطبع لوحدها بعد ما تطلب» / "printed one at a time after you order".
Approved by the owner 3 Dec ~21:10 Cairo with his word «بتتنتج» / "produced" (not "made for you"); sent as https://github.com/smah1064/test/issues/246.

Picture: `review-3dec-evening.webp`.
