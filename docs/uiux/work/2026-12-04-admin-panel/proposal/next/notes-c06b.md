# Card 25 (c06b): how the three pictures were made

UI designer, 4 Dec 2026, night. Spec: `c06b-ux.md`. Method as card 6 (`../notes-3.md`): a scratch copy of the golden data
(`scratchpad/admin/ui5-data`), `PREVIEW_LOCK=off PORT=4475 ... node server.js` from the repository root, Playwright
Chromium, Arabic, 360 px, deviceScaleFactor 2, signed in through the sign-in form as the role named per picture. AFTER =
the same page changed at run time only (`page.evaluate`, `addStyleTag`); nothing in `src/` or `public/` touched; nothing sent.
Blue ring `#1d4ed8` drawn on the picture afterwards, only on what is new. WebP quality 85. Scripts: `scratchpad/admin/ui5/`
(`pic1.js`, `pic2.js`, `pic3.js`, `pic3b.js`; `lib.js` is a copy of designer 3's pointing at port 4475).
Each file is two or three crops stacked with a white strip between them (kept under 1,800 CSS px).

## Picture 1: `img/c06b-1-count.webp` (storekeeper), 1,396 + 12 + 48 CSS px
- Record: the slip for POD-1014 (mug 440 ml x1, out at the mug/UV printer, job at «مستني تأكيدهم»). No write; the form is opened
  with the page's own «استلم منهم».
- Crop 1: from the page top to the end of the form. Card 5's folded slip line, «كله رجع سليم» and its hint are drawn as in
  `c5-after-2` (approved, not built), the «سليم» box filled with 1 through the page's own input. New (ringed): the line
  «بعد ما تسجّل، شغل POD-1014 بيروح للإنتاج يتفحص.», put after today's «اللي مش مكتوب بيفضل…» and above «سجّل الاستلام»,
  in the same muted small style.
- Crop 2: the page's own toast (`POD.toast`) with «اتسجّل WR-0003. شغل POD-1014 راح للإنتاج يتفحص.» (ringed). No save was pressed.

## Picture 2: `img/c06b-2-check.webp` (Operations), 1,371 + 12 + 332 CSS px
- Records: the jobs of POD-1014 and POD-1019 (both at the same printer/workshop, both still «مستني تأكيدهم» in the data) redrawn
  at run time as counted and back; POD-1008 (already back, no blanks of ours) left exactly as it is.
- Crop 1: «عند المطابع والورش», from the tiles down. Chip «رجعت ومستنية الفحص» on, tile and chip counts set to ٤ and the
  «ما أكدوش» tile and chip to ٣. POD-1014 and POD-1019 show the green pill and «سليمة ✓ / فيها مشكلة». POD-1019 has the new line
  (ringed) «في العدّ: ٠ بايظ و١ ناقص، على مطبعة السلام» (the gap of WR-0002).
- Crop 2: the job's own «اللي حصل» card (the drawer) for POD-1014 with the new history line (ringed)
  «حسن عدّ الخامات السادة (WR-0003): ١ سليم، ٠ بايظ، ٠ ناقص», then «رجعت عندنا، مستنية الفحص».

## Picture 3: `img/c06b-3-waiting.webp` (Operations, then the storekeeper), 1,400 CSS px in all
- **The one write, on the scratch copy only:** the dashboard's own «استلمناها» button for POD-1014 was pressed as Operations on
  the «الإنتاج» page. No data file was edited by hand. The golden data is untouched.
- Crop 1: the board, only the two jobs of that printer/workshop (the rest removed from the page at run time). New (ringed):
  the line «مستنية حسن يعِدّ خاماتنا السادة» and the pill «رجعت، مستنية عدّ الخامات السادة»; the row has no check buttons.
  POD-1019 is untouched (waiting for confirmation, «فكّرهم»). The «رجعت» tile is set back to ٢ (it would show ٣ as built today).
- Crop 2: the toast «اتسجل: رجعت عندنا. سلّم الطرد لـحسن يعِدّ خاماتنا السادة، وبعدها يجي للفحص.» (ringed), drawn with `POD.toast`.
- Crop 3: the storekeeper's «اليوم» as in card 6 (drawn again at run time as card 6 did, same DOM), no ring: not new.
  Card 6's own picture `c6-after.webp` was not reused because it carries card 6's ring.

## Differences from the spec
1. The history line (picture 2) is shown in the job's drawer, not on the row: the page keeps «اللي حصل» there. The row
   itself has only the gap line, as the rulings say.
2. Picture 2's «رجعت» counts are changed by hand to ٤ and the order of rows follows the page's (not "waiting last").
   POD-1018's row is left out of the picture for height; the count still includes it.
3. Picture 3 shows the row's pill in the amber style (as «مستني تأكيدهم»), not the green of «رجعت»: so it does not look
   ready to check. A choice for the design-system specialist to confirm.
4. Picture 3 has no «استلم منهم» button on the row: the role drawn (Operations) cannot count (spec §5). The cover's view is not drawn.
5. Picture 1 shows the toast on its own crop, not over the page, since after the save the form is gone.

## Forced choices
- Times in the history lines (picture 2) are invented: «الجمعة ٤ ديسمبر ١٠:٣٠ ص، حسن» (the page shows a time and a name; the count was not really saved).
- In the drawer, the three steps «يأكدوا الاستلام / شغالين عليها / جاهزة للاستلام» are removed from the list, since the job jumps from sent to back.
- The storekeeper's name «حسن» is the name the test data gives the storekeeper (as the spec's words use it); not a sign-in name.
- Picture 3 «اليوم» card: the other cards (٢ بضاعة مستنية استلام, تحويلات) are copied from card 6's picture, not taken from data.

## What reads badly (report only)
- Today's real toast after «استلمناها» says «رجعت من المطبعة أو الورشة: افحصها، وبعدين دوس «سليمة ✓».» which is false for a job waiting for the count; the new toast replaces it (not drawn from the page).
- The board's tiles do not say which job moved; the tile counts change by hand in picture 2.
- The waiting line sits above the bar and the pill; on a narrow row it pushes the pill down by one line.
- Test-data names carry «(تجريبي)» in house names; left as is.
- No word in the pages broke the rules (no «مورد» for a printer/workshop, no plain «خامات»): checked in all three pictures.
