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
