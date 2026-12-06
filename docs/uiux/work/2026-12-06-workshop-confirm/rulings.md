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
