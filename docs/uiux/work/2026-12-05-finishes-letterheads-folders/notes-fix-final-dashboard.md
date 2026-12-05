# Notes: final review fixes, dashboard key screens (rows 4, 8, 9, 10, 11, 15)

6 Dec 2026. Mock only, not committed. Scratch `/tmp/claude-0/s/813987471960/scratchpad/finishes/dash2/` (copy of `dash/`, port 4755, site packages from its `deps/` on NODE_PATH; server stopped by its own process number). Re-shoot: as in notes-fix-dashboard.md, with `DA_BASE=http://127.0.0.1:4755`: `da-shoot.js d02 d07 d09 d14 d49 d55`, `db-shoot.js d25`, `dc-shoot.js d40 d57`.

- Row 4: `dc-data.js` sentA 6 Dec, redoA 7 Dec; `dc-shoot.js` due days moved after them. d57 now «اتبعتت ٦ ديسمبر ٢٠٢٦». Foot: `dc.css` `.dc-jfoot` bottom -20px, padding 34px: nothing shows under the buttons. Re-shot d57, d40 (sums 4,500 + 11,700 = 16,200).
- Row 8: spec table row 2 (`5% · 5%`) and 16.1 point 10 changed to 5%; `d-shared.js` item() draws 5/5 for order 1042's raised gloss (finish-data.js is the customer's file, untouched: a dashboard-side override, to drop when finish-data.js says 5). 1047's 34% kept. d07 shows «وش الفولدر ٥٪، ضهر الفولدر ٥٪».
- Row 9: `db-shoot.js`: 9 pt word, "best 10 pt". d25 reads «(٩ نقطة) … الأفضل ١٠ نقطة أو أكتر».
- Row 10: spec words table: `send.count.split*` now take `{p}`/`{f}` as phrases; new rows `send.unit.print.*` and `send.unit.fin.*` (one/two/few/many). `da-words-build.js` run (169 keys); `da-frames.js` uses `counted()`. d09 «٧ ملفات هتتبعت: ملفين طباعة + ٥ ملفات تشطيب», d14 «٥ ملفات هتتبعت: ٣ ملفات تشطيب + الدليل والمعاينة»; d55 re-shot.
- Row 11: d49 re-shot with current words (help line without the PDF sentence); the plan card's future line «هتتبعت كاملة…» is removed on a returned job (`da-frames.js` check()); the «خطة الشغل» card remains as a bare heading.
- Row 15: `da-lib.js` ownCodes(): the product code takes the order's own number. d02, d49 «1047-01-03»; d07 «1042-01-06».

Script checks: all frames ok, no console errors; tallest d49 at 3,236 CSS px. Sum 14,100 with the missing price named on d09/d55. Not checked: Context7 (proxy 403); English twins.
