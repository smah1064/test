# Chief of staff's rulings (5 Dec 2026)

1. **The fee's form sits in Accounts → «إعدادات التوصيل والدفع»**, where the delivery-prices form really is (the brief and the spec named «الأسعار والتكاليف» by mistake; the designer found it in the code). The sheet says the real tab's name.
2. **The form is drawn stacked under the delivery-prices card, in the same column** (`p1b-stacked`), not as the grid's third child (`p1b-after`), which leaves a blank space of about 319 px under the delivery card for Management and puts the form beside it for Finance. The sheet shows the stacked one as "after"; `p1b-after` is kept in the folder as the alternative, not shown.
3. **The "too big" state is not drawn**, so no upper limit is built from this sheet; the build note says so.
4. **Words the designer had to write** (English "Leave it" for «سيبه» on the zero dialog; the activity line «أجر اللمعة: ٥٠ ← ٦٠») go to the UX author to confirm before the build note, and are named to QA.
