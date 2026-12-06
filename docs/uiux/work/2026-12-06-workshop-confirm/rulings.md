# Rulings of the chief of staff: #353 (printers and workshops confirm a job themselves)

Where a ruling and the spec differ, the ruling stands; where the design-system check (`ds.md`) and the spec
differ, the check stands.

## 1. After the design-system check (6 Dec 2026, 03:32 Cairo time)

a. **C1, the colours of waiting.** «مستني تأكيدهم» is amber on today's board already. So: grey while the job is
   inside its time to confirm, amber only once that time has passed («مستنيين تأكيد»), red as Management decided.
   This changes today's colour for a job just sent; it is shown plainly on Management's sheet.
b. **C2.** One primary button at a time on the workshop's page: on the several-jobs page «استلمنا كله» is the
   primary one and each job's own buttons are secondary.
c. **C3.** The workshop's page gets its own lean stylesheet (the proof page's shell is about 700 KB); "a few KB"
   in the spec becomes "as light as the site allows; no pictures to load".
d. **C4.** «اليوم» has count tiles only today: the amber jobs and the no-news list are new short lists under the
   tiles, built from today's list rows as `ds.md` says.
e. **C5.** One photo: the sample button and its keys say «صورة أول قطعة» (singular), as today's send panel does
   («محتاج عينة: صورة أول قطعة»).
f. **C6.** The reminder's WhatsApp button is drawn with readable words (as `ds.md` proposes), not today's white
   on green at 1.98 : 1. Today's button itself is a fault of the live site: reported only with Management's OK.
g. The six new parts `ds.md` proposes are accepted (no new tokens): the lean stylesheet, the three-step line,
   the by-marker on the timeline, the message-preview block, the red-edged alert card, the maker cards outside
   the send panel.
h. Two drawing lots: `wa-` the workshop's page (w01 to w06, with English twins) and `wb-` the dashboard (w07 to
   w14). Arabic at 360 first; a computer twin only for w08, w09, w13.

## 2. After the workshop's page was drawn (6 Dec 2026, 03:38 Cairo time)

I looked at w01 and w03 myself: clean, one primary button, nothing personal, no prices.
a. The words table stands where the prose of the spec differs (`wk.sample.sent`).
b. The ready-day picker shows after «استلمت», as frame w02 draws it; the spec's 4.1 follows the frame.
c. The date field is drawn as a box; in the build it is the phone's own date field, limited to the agreed day,
   and shows the phone's own format (a fact for the build file).
d. The «مش هنلحق» sheet gets a cancel button with today's own word («إلغاء» / "Cancel", today's key), beside the ×.
e. w01 shows a job that is truly at first open in the sample data (the sample data and the frame must agree).
f. These two fixes (d, e) go to the UI designer together with the final review's, in one round.

## Ruling 3 (chief of staff, 6 Dec 2026, 03:55 Cairo time): after my look at the dashboard's pictures (lot `wb-`)

I looked at all 12 pictures. The lot stands, with one fix round before the final review.

**The UI designer's three questions**
1. Management's «اليوم» (w10) does not repeat the full list. Management's page keeps today's pattern: the alerts at the top,
   and the late-to-confirm and no-news jobs as two counted rows in «شغل الفريق», like its other rows.
2. Yes: «محتاجين الإدارة» heads the red rows on Operations' «اليوم».
3. No: at 1366 the new buttons in a table row follow today's size and width (their neighbours'); 44 px stays at phone widths.
   Two sizes of «افتح» in one table read as a fault.

**For the UX designer (spec)**
- a) **Late must be said in words.** Grey «مستني تأكيدهم» and amber «مستنيين تأكيد» differ by one letter, and at 1366 the
  chips «مستني تأكيد (٥)» and «مستنيين تأكيد (٣)» sit side by side. The amber word (pill, chip, the «اليوم» heading, the
  reminder sheet's title, both languages) must say that the time to confirm has passed. Today's grey words stay.
- b) **The «اليوم» list holds late jobs only.** A job inside its time to confirm (grey) needs nothing from anyone: it is
  not in the list and not in its count. (w09 counts 3 with one grey row.)
- c) **Management's «اليوم»:** «مفيش حاجة مستنية قرارك» must not show while an alert «محتاجاك» is on the page; the alerts
  belong to «محتاج منك دلوقتي». Plus the two counted rows of question 1.
- d) **The grouped row** («شغلانتين») has only the reminder button at 360: say how its jobs are opened.

**For the UI designer (lot `wb-`)**
- e) w10's title breaks the order number ("POD-" / "1039"): an order number never breaks.
- f) The by-marker «من الفريق» uses the ebda3 mark at 14 px and it is blotchy: a plain line glyph from today's set instead.
- g) w13 at 1366: the red row is grey, at 360 it has the red tint: the same tint at both.
- h) w08 at 1366: the list behind the card still shows today's amber and ungrouped rows: it must match w13.
- i) Apply a) to d) once the spec has them.

**Differences accepted as drawn:** «شغلانتين» (the spec's own counted word); الأمل with 4 jobs out (the spec's sample table
wins over its sentence; the UX designer corrects the sentence); no «كلّمهم» for an e-mail-only maker; today's «شغالين عليها»
as the last news; the by-marker as ds.md's tag; the tile «لسه ما أكدوش» without amber (ruling 1a); the reminder's WhatsApp
button as today's `.hj-wa`.

**Lot `wa-`:** ruling 2 d and e go in the same round.

## Ruling 4 (chief of staff, 6 Dec 2026, after the dashboard's fix round)

- The new chip's key was `hj.chip.late`, which is today's key for «متأخر» / "Late" (past the agreed day). Renamed to
  `hj.chip.pastConfirm` in the spec and the mock; the words are unchanged. Today's «متأخر» chip stays as it is.

## Ruling 5 (chief of staff, 6 Dec 2026, 04:11 Cairo time): after the final review (`qa-final.md`, pass with fixes)

One round: the UX designer first, then the two UI designers. No second final review (lean rule); I check the result myself.

- **Issue 7 (e-mail):** follow Management's answer 42 B as he gave it: **one e-mail per job**. It names every cause known
  when it is sent; a cause that comes later shows red on the dashboard only. Not asked again.
- **Issue 3 (suggestions):** a printer or workshop with a red job of its own is never hidden (Management decides), but it
  comes last, carries its red pill with the reason, and its button is plain, never the primary one.
- **Issue 5 (no news):** days are working days, counted as in answer 37 (Friday skipped), full days since the last news.
- **Issue 6:** every row has «افتح», on every list.
- **Issue 10:** «معاد العميل في خطر» also shows when the day they gave is after the customer's day. Say it in the spec.
- **Issue 11:** one way to mark a step. Today's step buttons stay and a tap by the team is logged «من الفريق»; the new
  button «علّمها بدالهم بعد مكالمة» and the «بعد مكالمة» tag are dropped. Less to build, nothing lost.
- **Issue 18 (moving a job):** no new rule and no question: «ابعتها هناك» is today's cancel at the first printer or
  workshop followed by today's send to the other, each as it works today (the cancelled page already tells them our
  things are still with them). What they hold and who pays follow today's rules. The sheet says so in one line.
- **Issue 21:** the colours live where jobs at printers and workshops are listed today: «اليوم» and «عند المطابع والورش».
  The UX designer checks whether the «الإنتاج» queue lists such jobs at all and says so; the sheet tells Management.
- **Issue 19:** the new chips come right after «متأخر»; the UX designer settles the legend's words and what each chip counts.
- **Issue 22:** one story in both lots: the dashboard's product names and day spelling («أكواب», «نوت بوك», «الاثنين»).
- **Issue 23 (chevrons on today's «اليوم»):** a fault of the live site; goes to Management as a question on the sheet.
- Everything else in `qa-final.md` is accepted as the reviewer routed it.

## Ruling 6 (chief of staff, 6 Dec 2026, 04:14 Cairo time): the UX designer's three points after the review round

1. The «الإنتاج» queue's group «عند المطابع والورش» gets the same pills on its cards. No new picture; the build note says it.
2. A printer or workshop has no "kind" on its record today, so the by-marker is «من {house}» (its name), not a word for its kind.
3. No news is counted in full working days; J11 joins the sample so the list has two rows. Stands.
Moving a job: sending it to another printer or workshop is today's own move (the first trip is kept as moved and its
link stops); the site tells the first one nothing. The design adds only the one-line note on the card. Told on the sheet.

## Ruling 7 (chief of staff, 6 Dec 2026, 04:24 Cairo time): after my look at the review round's pictures

The workshop's page (lot `wa-`) is final. The dashboard (lot `wb-`) gets a last small pass, no new review:
- a) The tile «لسه ما أكدوش الاستلام» keeps today's meaning: every job with no confirmation yet, whatever its colour
  (5 in the sample: J10, J2, J8, J9, J1). The chips split them; the tile does not shrink to the grey ones.
- b) The warning on a suggestion says what is wrong, not a colour («شغلانة حمرا» is our word, not the reader's): the UX
  designer rewords `hj.alert.theirOwn`.
- c) w10: the pill «معاد العميل في خطر» is never squeezed onto two lines: it takes its own line.
- d) w13 at 360: the reminder button's label stays on one line, as in w09 («افتح» narrow beside it).
- e) w08: «مش هنلحق» is one event on the timeline: one mark, with its lines under it (the reason, the day they gave,
  «الإدارة اتبلّغت»), not three marks.
- f) Accepted as drawn: no «كلّمهم» for an e-mail-only printer or workshop; no price where its list has none; the third
  new chip partly off the screen at 360 (the row scrolls, as today); a fraction takes the singular («متوسط ٢٫١ يوم»).

## Ruling 8 (chief of staff, 6 Dec 2026, 04:38 Cairo time): after the one check of the build files (`qa-handoff.md`)

All seven must-fix items and the nice-to-fix list go to the UX designer; the pictures do not change.
- a) **What counts as confirmed** (issues 1, 2): a job is confirmed once the printer or workshop tapped «استلمنا», or
  any later step was marked (by them or by the team). «مش هنلحق» alone and a sample photo alone do not confirm.
  In the sample J5 and J6 confirmed earlier (their step now is past "sent"), as the pictures draw them; the sample
  table gets a "step now" column. The tile «لسه ما أكدوش الاستلام» stays 5 (J10, J2, J8, J9, J1).
- b) **The e-mail** (issue 3): the colours are computed when a screen opens, as the spec says; the e-mail needs a check
  on the server and a stored "alert e-mail sent" mark per job (how often it checks is the builder's choice, asked as
  an open point with our recommendation). Jobs already red on the day the feature is switched on get no e-mail:
  they show on the dashboard.
- c) **The public page has its own keys** (issue 4): no reuse of an admin file's key; `wk.cancel` with today's words.
- d) **Each file stands alone** (issue 5): the «مش هنلحق» reasons are repeated in file 2.
- e) **Words** (issues 6, 7): a variant of `mail.alert.what.cant` without the day; the grammar of
  `mail.alert.what.customerTheirs` fixed. The spec's tables are corrected first, then the files copy them.
- f) **Reuse today's keys** where the words are the same: `hj.loading`, `hj.loadFailed`, `hj.a.open`, `hj.nn.more`
  (no `hj.new.*`, no `hj.grouped.open`).
- g) **The legend**: nothing of today's explanation is lost; the colours line replaces only today's sentence about red.
- h) **Open points**: what is already ruled or told to Management is listed as "decided", not asked again.
- i) **The sheet's sentence on the clock** was loose ("6 pm the next working day"). It is corrected to the rule of the
  spec and answer 37 (the same day when sent on a working day before 6 pm) and Management is told plainly.

## Ruling 9 (chief of staff, 6 Dec 2026, 04:42 Cairo time): the build files' fix round, accepted

- The new red «معاد العميل في خطر» replaces today's tag «بعد معاد العميل» (`hj.cust.after`) on the rows it covers: one
  message, not two tags saying the same thing. Confirmed.
- `hj.nn.more` is a new key (it does not exist today; my ruling 8 f was wrong on that one). Today's `hj.loading` and
  `hj.loadFailed` are reused with today's words.
- The e-mail's customer's-day sentence was corrected for Arabic grammar after Management saw the picture (same
  meaning). The picture `w14` keeps the earlier wording; the build file says the words table wins. Management is told.
- Management's "Yes for all" (04:40) is written into both files; they go to #353 as two comments.
