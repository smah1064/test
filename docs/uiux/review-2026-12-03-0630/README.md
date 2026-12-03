# UX review, 3 Dec 2026 06:30 UTC (live `af5dfc4`, local copy)

Releases since 00:30 UTC: #150 (product codes: left to right in Arabic messages and files, the orders list finds codes, each
size carries its code on the job card and the order panel, the search says what matched), the Warehouse «المخزن» (#209,
stages 1–6), #203, #204.

Checked: all 9 Warehouse screens as Management (360 px Arabic and English, 1366 Arabic): nothing broken or sideways, no
squeezed button; #150 on the job card (360 Arabic and English, 1366), the order panel and the top search: as approved.
The Arabic printer message puts U+200E before each code (dispatch.js), which reads left to right.

Top fixes (approved by the owner 3 Dec ~10:00 Cairo, with the 2 Dec «المزيد» idea; sent as https://github.com/smah1064/test/issues/229):
1. MEDIUM, small: Warehouse on a phone: 9 inner tabs, 4 fit; opening «الورش», «جرد», «قائمة الشراء», «ملصقات QR» or
   «التقارير» leaves the strip on the first four with none marked (Arabic and English). Same fix as Marketing's (#183 1, #201).
2. LOW–MEDIUM, small: the Warehouse's 3–4-line lead on every tab, on phones behind «ⓘ» as for the books (#186).
3. LOW, small: English job card at 360 px: the sizes stack one per line (10 lines for 10 sizes); Arabic fits two a line.

Still waiting from 2 Dec evening: the books row «المزيد» idea.

Picture: `review-3dec-morning.webp`.
