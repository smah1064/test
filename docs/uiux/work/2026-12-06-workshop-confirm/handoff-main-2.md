# Build file 2 of 2 for the main chat: the dashboard, the alert and the e-mail (#353)

**For:** the main chat (account 1). **Its pair:** `handoff-main-1.md` (the workshop's page and the message).
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-workshop-confirm/` (the long version is
`ux-spec.md`; the rulings are `rulings.md`; Management's answers are `owner-answers.md`).
**Pictures:** under `img/` in that folder, named below by their full path. Only the pictures this file names are current.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 1. What this is

The staff side of "printers and workshops confirm a job themselves": the job card's story marked by who did each step;
the colours of waiting (grey, amber, red) on «اليوم», on «عند المطابع والورش» and on the «الإنتاج» queue's cards; a
ready reminder to send with one tap; a daily no-news list; and, for Management only, a red alert card with another
printer or workshop to move the job to, and one e-mail per job. It is for Operations and Management, phone first and
a computer. **It is built switched off until it is tested on real phones**: one switch, off in production; with it off,
no grey, no new amber, no red alert, no new list, no e-mail, no new chip, and today's board is as it is now.

## 2. Management's approval

**Management approved this design on 6 Dec 2026 at 04:40 Cairo time.** Asked the sheet's four questions (47: is this the design; 48: a job just sent is grey, amber only after the time to confirm has passed; 49: report the arrows fault of today's «اليوم»; 50: send this build file to the main chat on #353), each with our recommendation "yes", his words: **"Yes for all"**. The sheet he saw: `sheet-part1.png` to `sheet-part7.png` in the task folder.

His earlier answers, from `owner-answers.md` (6 Dec 2026, 03:23 Cairo time, questions 37 to 45). His words: **"For ur
questions, do all ur recommended excepf 37. For workshops only friday doesnt count."** (Question 36, 03:11: "Yes".)

- **37, changed by him:** for printers and workshops only Friday does not count; Saturday is a working day. The hour was not changed: the working day ends at 6 pm Cairo time (our reading; he can correct it).
- **38, yes:** the workshop's page shows only what they need to make the job; no customer data, no prices (file 1).
- **39, yes:** «جاهزة للاستلام» changes nothing in our receiving and check; it tells Operations to collect.
- **40, B:** «مش هنلحق» asks a short reason and, if they want, the earliest day, as information only; the agreed day does not move until the team changes it.
- **41, A:** several jobs in one message: one page, each job its own buttons (file 1).
- **42, B:** red on the dashboard plus **one e-mail to Management per job**.
- **43, yes:** the link works until the job is back, stops if the job moves, never moves the agreed day, every tap is logged.
- **44, yes:** a sample's first photo may be uploaded by them; our team still judges it.
- **45, yes:** amber turns red after one more working day with no answer, at 10 am.
- **47 to 50, yes** (04:40 Cairo time, "Yes for all"): this is the design; grey for a job just sent; the arrows fault is reported as #368; this file is sent with his OK. Each yes covers only its own thing.

## 3. The design, screen by screen

All dashboard pictures are Arabic only (English is words, by the lean rule). They are today's real dashboard with the
spec's made-up data drawn over it (one story: **Tuesday 8 Dec 2026, 10:30 Cairo**, section 5). New parts use today's
classes and tokens. Computer twins exist only for w08, w09 and w13.

### D1. The job card's story (w08)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w08-ar-360.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w08-ar-360-grey.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w08-ar-1366.png`

Shows (`.na-panel`, today's job card in «عند المطابع والورش»): the five steps as today; **under each step the time and who
did it**, as a grey tag with a word and a small glyph, never colour alone: «من {house}» (the maker's own name: a printer
or workshop has no kind field) or «من الفريق» (`hj.by.house`, `hj.by.team`; a plain line glyph from today's set, not the
ebda3 mark). **A tap by the team on today's step buttons is «من الفريق»; there is no new button and no «بعد مكالمة» tag.**
J5 (red): the agreed day and **their ready day on separate lines**; «مش هنلحق» is **one mark on the story with its lines
under it** (the reason, `hj.alert.theirDay` with the day they gave, then `hj.mgmtTold`), not three marks. Their ready day
`hj.log.theirDay` shows only when it is on or before the agreed day (J5 gave none). The grey picture (J10): the line
`hj.log.opened` («{house} فتحوا اللينك») is a plain grey line, not the amber "now" step, so Operations know it reached them.

Not drawn: undo («{house} رجّعوا الخطوة», `hj.log.undo`); the sample photo from them (`hj.log.houseSamplePhoto` with the
photo and today's «سليمة / لأ» check); the link ended (`hj.log.linkEnded`); a reminder sent (`hj.log.reminded`);
a plan with several makers (each job has its own trip; the card says which maker is the one waiting).

### D2. «اليوم» for Operations (w09)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w09-ar-360.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w09-ar-1366.png`

Shows: today's count tiles, then **two new short lists under the tiles**, built from today's list rows (`.na-card`,
`.na-h2`, `.na-row`). (1) Late to confirm: **amber jobs only** (a grey job is not in it and not in its count); the heading
counts **jobs**, not rows (`hj.today.amber.*`: J2 and the J8/J9 message are 3 jobs in 2 rows); a message's jobs are one row
«شغلانتين» (`hj.jobs.*`, **no total of pieces**) with one reminder button and «افتح»; a single late job's row has its reminder
and «افتح». (2) No news: `hj.nn.title`, each row: maker, order and product, `hj.nn.last.*`, what the last news was, the
agreed day, «اسأل عن الشغلانة» (`hj.followup`) and «افتح» (today's `hj.a.open`); the last news is said in the words of the story's own line for that event (today's `hj.step.*` and `hj.log.*`, no new words); sorted agreed day nearest first. **Every row on every list has «افتح»**;
it opens that job's side panel; a grouped row's «افتح» opens «عند المطابع والورش» filtered to that message. Red jobs sit
as rows under their own heading `hj.needsMgmt` with `hj.mgmtTold` (Operations see red as a state; the card is Management's).
The amber pill is a clock glyph and `hj.amber`; the reminder button is `.hj-wa` (readable words, see 7).

Not drawn:
- Empty amber: the list is not shown (no "0"). Empty no-news: `hj.nn.empty` (dashed, ✓).
- Biggest case, 60 jobs out and 15 amber: the 5 oldest, then `hj.nn.more`; an amber message is one row. No-news shows 5, then `hj.nn.more`.
- Loading and error: today's own `hj.loading` and `hj.loadFailed`, as the board has them (ruling 8 f).
- A role without production sees none of it, as today.

### D3. «اليوم» for Management (w10)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w10-ar-360.png`

Shows: **not the full list.** The alert cards «محتاجاك» under today's heading «محتاج منك دلوقتي» (`sh.needs`; and «مفيش حاجة مستنية قرارك»
**never shows while an alert is on the page**); J5 as the open card and J1 as a one-line row with «افتح» (several alerts: ordered
by cause, «مش هنلحق» first, then no answer, then the customer's day, oldest first inside a cause; the first is a full card, the
others rows that open in place; at most 3 rows, then `hj.nn.more`). Then, in «شغل الفريق», **two counted rows** in today's
pattern: `hj.mgr.late` (3) and `hj.mgr.nonews` (2), each opening its list in «عند المطابع والورش» through the chips. The card:
red edge on the start side (4 px) and the word with a "!" glyph («محتاجاك», `hj.alert.needsYou`), title by cause
(`hj.alert.title.*`), the job (maker, order, product, quantity), the agreed day and the customer's day each on its own line,
for «مش هنلحق» the reason (`hj.alert.reason`) and on **its own line** the day they gave (`hj.alert.theirDay`, never «هتبقى جاهزة يوم»),
and the pill «معاد العميل في خطر» on its own full line when it applies. Management only.

### D4. The alert's suggestions (w12)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w12-ar-360.png`

Shows the card of J1 with «انقلها لمطبعة أو ورشة تانية» (`hj.alert.suggest`): up to three other printers or workshops
that make this product's kind of work (today's `/items/:id/printers`), each with the price per piece **only if its list has
one**, jobs out now (`hj.out.*`), on-time % (`hj.onTime`), average days (`hj.avg.*`). Buttons: «ابعتها هناك» (`hj.alert.sendThere`) per
suggestion, `hj.alert.keep`, and `hj.alert.callThem` only where the maker has WhatsApp; the line `hj.alert.moveNote` on the card.
**The order rule:** a maker that has a red job of its own is never hidden (Management decides) but comes **last**, carries a
warning pill that says what is wrong in plain words (`hj.alert.theirOwn.noAnswer`, `.cant`, `.customer`) and its button is
**plain**; the main button is on the first maker without a red job (J1: الأمل first, main; البدر last with «مش هيلحقوا شغلانة تانية
(عطل في الماكينة)»).

Not drawn:
- No other maker for the product: `hj.alert.none`.
- After «سيبها»: the card goes quiet (it records who and when, `hj.alert.kept`) and comes back only if a new cause appears.
- After sending elsewhere: the card closes, the first link stops, the story says moved.
- E-mail off: `hj.alert.emailOff`, said once to Management; the card is then the only alert.

### D5. The reminder sheet (w11)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w11-ar-360.png`

Shows (`dialog.ask-form`, today's `#hj-ask` pattern): title `hj.remind.title`; the ready text in the preview block; the maker's own
ways only: «ابعت تذكير على واتساب» (`hj.remind.wa`, opens `wa.me` with the text and the link ready) and `hj.remind.email` (the site
sends it) where the maker has an e-mail; the line «فتحوا اللينك» if they did; `hj.remind.close`. Operations press Send in WhatsApp themselves.
Not drawn: sent (`hj.remind.sent`), failed (`hj.remind.fail`); an e-mail-only maker (only the e-mail way); the follow-up
(«اسأل عن الشغلانة») uses the same sheet with `msg.followup`.

### D6. «عند المطابع والورش» and the «الإنتاج» queue (w13)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w13-ar-360.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w13-ar-1366.png`

Shows the rows with the three pills: grey `hj.st.sent` («مستني تأكيدهم», today's words; no reminder yet), amber (clock + `hj.amber`,
the reminder, «افتح»), red («!» and `hj.red.*`). **Chips, right after today's «متأخر», in this order:** `hj.chip.pastConfirm` (amber jobs),
`hj.chip.needsMgmt` (red jobs, all causes), `hj.chip.noNews` (the no-news list), then today's `hj.chip.sent` (**grey only**) and the
rest as today. At 360 the new chips come first in the scrolling row. **Legend:** today's `hj.legend` keeps its sentence about the five steps and loses only its last sentence about red («الأحمر = عدّى المعاد.»); `hj.legend.colours` takes its place (7.2). **The new red «معاد العميل في خطر» replaces today's tag «بعد معاد العميل» (`hj.cust.after`) on the rows it covers.** The tile
«لسه ما أكدوش الاستلام» **keeps today's meaning** (every job whose step is still «اتبعتت», whatever its colour: 5 in the sample) and loses its amber. A grouped
row says «شغلانتين» and shows no total of pieces. **At 1366 the new buttons and chips follow today's size and width** (36 px), not 44; 44 px stays at phone widths.
**The «الإنتاج» queue** (its group «عند المطابع والورش» lists jobs at makers as item cards, with only today's late tag): those cards
get the same grey, amber and red pills and words. No picture; the pills are the same.

Not drawn: loading and error as D2; nothing allowed (as today).

### D7. The e-mail to Management (w14)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w14-ar-360.png`

Shows: one e-mail for J5 in a phone mail view: the subject names the most serious cause (they can't make it, then no answer, then the customer's day), the body one «what» line per cause known
(here two: can't make it, and the customer's day; `mail.alert.what.cantNoDay` when they gave no day), then the agreed day and the customer's day (`mail.alert.days`), the suggestions line,
the button `mail.alert.button` and `mail.alert.once`. **No customer name or phone.** The red cause is a bold line in `#9b1c12`, never red fill alone.
Inline styles only (e-mail), the shell of `src/notify.js` (cream background, white card, accent button). Drawn in Cairo because the real e-mail is Tahoma. **One sentence differs from the picture:** the picture shows the earlier wording of the customer's-day line; `mail.alert.what.customerTheirs` in the words table is the corrected Arabic (same meaning) and wins. One language per e-mail, the one the site already uses for Management's e-mails (not checked).

## 4. The rules (each can be tested)

1. **The clock (printers and workshops only; customers' days keep their own rule).** Only Friday does not count; Saturday is a working day; the day ends at 6 pm Cairo time. The **time to confirm ends at 6 pm of the first working day that has not ended when the job is sent** (sent on a working day before 6 pm: that day; after 6 pm or on a Friday: the next working day). **Amber** from the start of the next working day after that, if not confirmed yet; **red** at 10 am of the working day after the amber day, if still not confirmed. **Confirmed** = they tapped «استلمت» (or «استلمنا كله»), or any later step was marked, by them or by the team; «مش هنلحق» alone and a sample photo alone do not confirm. Computed from the story when «اليوم» opens, not stored; amber is there at 8 am. A separate helper is needed: today's `businessDaysAfter` treats Friday and Saturday as the weekend.

| Sent | Time to confirm ends | Amber from | Red at |
|---|---|---|---|
| Thursday 10 Dec, 5 pm | Thursday 6 pm | Saturday morning | Sunday 10 am |
| Thursday 10 Dec, 7 pm | Saturday 6 pm | Sunday morning | Monday 10 am |
| Saturday 12 Dec, 9 am | Saturday 6 pm | Sunday morning | Monday 10 am |

2. **Grey, amber, red.** Grey (`hj.st.sent`) while inside the time; amber once it has passed; red at the 10 am above, or when «مش هنلحق» is tapped, or when the customer's day is at risk. **A job is in exactly one of grey, amber, red**; today's «متأخر» keeps its meaning (past the agreed day). Any step tap, or the team tapping a step for them, clears amber and red at once (red stays for «مش هنلحق» and the customer's day). A sample photo is news (no-news list) but does not clear amber. A job at «جاهزة للاستلام» leaves the late-to-confirm and no-news lists.
3. **Red reasons:** no answer (`hj.red.noAnswer`); «مش هنلحق» (`hj.red.cant`); the customer's day at risk (`hj.red.customer`; it replaces today's tag «بعد معاد العميل», `hj.cust.after`, on the rows it covers): the agreed day is after the customer's day (today's #123 rule) **or the day they gave with «مش هنلحق» is after the customer's day**.
4. **What counts as no news:** the send, a tap by them or by the team, a note, a photo. **Opening the page does not.** Days are **full working days** (Friday skipped) since the last news; a day counts only once it has fully passed after the day of the last news; a job is listed from 1 day. Example on Tuesday 8 Dec, 10:30: last news Thursday 3 Dec = 3 days (Sat, Sun, Mon); Sunday 6 Dec = 1 day; Monday 7 Dec = 0 (not listed). Jobs already amber or red are not repeated in it.
5. **One e-mail per job** (answer 42 B), to the Management address(es) the site already e-mails. It names **every cause known when it is sent**; a cause that comes later shows red on the dashboard only (the e-mail says so: `mail.alert.once`). **It needs the server:** the colours are computed when a screen opens, but a check on the server sends the job's one e-mail the first time the job is red, and stores an "alert e-mail sent" mark per job; «مش هنلحق» sends at once when it is tapped. **Jobs already red on the day the feature is switched on get no e-mail** (they show on the dashboard). How often the server checks: open point 3. If e-mail is off the card says so once.
6. **The alert is Management's only** (card and e-mail). Operations see red as a pill with `hj.mgmtTold`.
7. **Suggestions' order** as in D4: one with a problem of its own last, plain button.
8. **Moving a job is today's send.** «ابعتها هناك» opens today's send panel with that maker chosen; the agreed day is typed, never filled in. It is today's cancel at the first printer or workshop followed by today's send to the other, each as it works today: the first trip is kept as moved, its link stops, **the site tells the first one nothing**. No new rule: what they hold and who pays follow today's rules; the card's line `hj.alert.moveNote` only reminds the person to call them.
9. **«جاهزة للاستلام» changes nothing in our receiving and checking**; it shows to Operations as "collect".
10. **The tile «لسه ما أكدوش الاستلام» keeps today's meaning** (D6).
11. **The same pills on the «الإنتاج» queue's cards** as on «عند المطابع والورش» (D6).
12. **One way to mark a step:** today's step buttons stay, and a tap by the team is logged «من الفريق». There is no «علّمها بدالهم» and no «بعد مكالمة».
13. **«اليوم» list rules:** late list = amber jobs only; heading counts jobs; empty amber not shown; every row has «افتح»; biggest case 5 then see the rest.
14. **Reminders:** `msg.remind` for one job, `msg.remindMany` for a message; to a WhatsApp maker a `wa.me` link with the text ready (Operations press Send); to an e-mail-only maker, an e-mail from the site (`msg.remindSubject`). The tap is logged `hj.log.reminded`. A reminder carries the same live link and does not stop it; only a new send does.
15. **The story's `by`:** house, team. «مش هنلحق» is one event with its lines.
16. **A work plan with several makers:** each job has its own trip, link, and its own amber, red and no-news; the card says which maker is waiting.

## 5. The sample data (made up; one story for the pictures and for your tests)

Today is Tuesday 8 Dec 2026, 10:30 Cairo. Customers are never named. Makers: الأمل (printer, WhatsApp), الندى (laser workshop, WhatsApp), الشروق السريع (e-mail only), البدر (WhatsApp).

| Job | Maker | Order, product, quantity | Sent | Step now | Last news | Agreed day, customer's day | True today |
|---|---|---|---|---|---|---|---|
| J1 | الشروق السريع (e-mail) | POD-1042, أكواب, 24 | Sun 6 Dec, 2 pm | sent | none | Wed 9 Dec, Thu 10 Dec | **Red, no answer** (red since 10 am) |
| J10 | الأمل | POD-1047, أكواب, 6 | Tue 8 Dec, 9:30 am | sent | none | Thu 10 Dec, Sun 13 Dec | **Grey** (inside its time until 6 pm) |
| J2 | الندى | POD-1044, wooden coasters, 12 | Mon 7 Dec, 4 pm | sent | none | Thu 10 Dec, Sun 13 Dec | **Late to confirm (amber)** (red Wed 10 am) |
| J8, J9 | الأمل, one message with J4 | POD-1045 stickers 200; POD-1046 keyrings 50 | Mon 7 Dec, 11 am | sent | none | Mon 14 Dec, Tue 15 Dec | **Late to confirm (amber), one row «شغلانتين»** |
| J4 | الأمل (same message) | POD-1043, نوت بوك, 30 | Mon 7 Dec, 11 am | working | «شغالين» Mon 3 pm | Mon 14 Dec, Tue 15 Dec | Fine; **not in no-news** (0 full days) |
| J11 | البدر | POD-1048, tote bags, 20 | Sun 6 Dec, 10 am | received | received Sun 12 pm | Sun 13 Dec, Tue 15 Dec | **No news 1 day** (Monday) |
| J3 | الندى | POD-1040, business cards, 500 | Wed 2 Dec | working | «شغالين» Thu 3 Dec | Thu 10 Dec, Sun 13 Dec | **No news 3 days** (Sat, Sun, Mon; Friday skipped) |
| J5 | البدر | POD-1039, posters, 10 | Sun 6 Dec, 11:15 am (opened Mon 9:05 am; received Mon 12:20 pm by the team) | working (Mon 3 pm) | «مش هنلحق» Tue 8 Dec 8:40 am; reason: machine problem; their day Sat 12 Dec | Wed 9 Dec, Thu 10 Dec | **Red, can't make it**, and the customer's day is at risk (their day is after Thu 10) |
| J6 | الأمل | POD-1038, أكواب with a sample, 40 | Mon 7 Dec, 11 am | received (Mon 2 pm) | photo sent Mon 5 pm, not judged | Wed 9 Dec, Thu 10 Dec | Confirmed, so **not amber**; sample waiting our check (for the sample frames) |

**Confirmed** = a step past «sent» (a sample photo and «مش هنلحق» are news, not steps).

Counts: jobs out 10; grey 1 (J10); amber 3 jobs in 2 rows (J2, J8, J9); red 2 (J1, J5); no news 2 (J11, J3); the tile «لسه ما أكدوش الاستلام» 5 (the jobs whose step is still «sent»: J10, J2, J8, J9, J1).

## 6. Rights

| Who | Sees / does |
|---|---|
| Operations | Grey, amber and red pills; the late and no-news lists; reminders and follow-ups; today's step buttons for them after a call (logged «من الفريق»); a red job as a pill with `hj.mgmtTold`. They do **not** get the red alert card or the e-mail. |
| Management | All of Operations', plus the alert card, the suggestions, «سيبها» and the e-mail. **Only Management is alerted.** |
| Finance | Nothing new (on-time % in «المطابع والورش» is as today). |
| Warehouse | Nothing new; the workshop's «جاهزة للاستلام» does not change the count or the check. |
| A role without production | Sees none of it, as today. |
| The printer or workshop | Never sees the dashboard: its page is in file 1, with no customer data and no prices. |

## 7. The words

Copied from `ux-spec.md` 5.2 (the reminder lines), 5.3 and 5.5, not retyped. Counted words come in four forms
(`.one`, `.two`, `.few`, `.many`); Arabic numbers through `POD.num`. The page's own words are in file 1; the reasons list is repeated here (7.5). Today's keys live in `public/js/i18n-admin-house-jobs.js`.

### 7.1 Reminder and follow-up texts (from 5.2)
| Key | English | Arabic |
|---|---|---|
| msg.remind | Hello {house}, we are still waiting for you to confirm job {order}: {product}. Please tap “Received” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على شغلانة {order}: {product}. دوسوا «استلمت» من هنا: {url} شكرًا. |
| msg.remindMany.two | Hello {house}, we are still waiting for you to confirm 2 jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على شغلانتين. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.remindMany.few | Hello {house}, we are still waiting for you to confirm {n} jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على {n} شغلانات. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.remindMany.many | Hello {house}, we are still waiting for you to confirm {n} jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على {n} شغلانة. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.followup | Hello {house}, our last news about job {order}: {product} was on {day}. Could you update us here: {url} Thank you. | أهلًا {house}، آخر خبر عندنا عن شغلانة {order}: {product} كان يوم {day}. ممكن تحدّثونا من هنا: {url} شكرًا. |
| msg.remindSubject | Waiting for your confirmation: job {order} | مستنيين تأكيدكم: شغلانة {order} |

(`msg.remind` is for one job. `msg.remindMany` is only for two or more, so it has no `.one` form: two = «شغلانتين», 3 to 10 = «{n} شغلانات», 11 and more = «{n} شغلانة».)

### 7.2 The dashboard (5.3)
**Reused as they are:** `hj.st.sent` «مستني تأكيدهم», `hj.st.received`, `hj.st.working`, `hj.st.ready`, `hj.step.*`,
`hj.log.step.*` (their lines already read right for both the workshop and the team), `hj.late.*`, `hj.cust.after`,
`hj.cust.past`, `hj.custDay`, `hj.d.due`, `hj.col.due`, `hj.col.sent`, `hj.wa`, `hj.sample.add`, `hj.a.open` («افتح»), `hj.loading`, `hj.loadFailed`, `hj.chip.late` («متأخر»), `hj.chip.sent` («مستني تأكيد»), `sh.needs` («محتاج منك دلوقتي») and `sh.needsNone` («مفيش حاجة مستنية قرارك. ✓»; today's «اليوم» words), `hj.out.*`, `hj.onTime`, `hj.avg.*`, `admin.now.late`.
**Changed today's key (ruling 8 g):** `hj.legend` keeps today's sentence about the five steps and drops today's last sentence about red; `hj.legend.colours` follows it on the same line. Words of `hj.legend` from now on: English: The five steps (the small bar): sent → they have it → being made → ready to collect → back with us. Arabic: الخطوات الخمس (الشرط الصغير): اتبعتت ← استلموها ← شغالين ← جاهزة للاستلام ← رجعت عندنا. (The builder checks that nothing else uses `hj.legend`.)

(Writer's note: the spec lists `hj.legend` as reused but also replaces it by `hj.legend.colours` on «عند المطابع والورش»; build the replacement. `hj.chip.sent` and `hj.chip.late` keep today's words.)

| Key | English | Arabic |
|---|---|---|
| hj.amber | Past time to confirm | فات معاد التأكيد |
| hj.chip.pastConfirm | Past time to confirm ({n}) | فات معاد التأكيد ({n}) |
| hj.chip.needsMgmt | Needs Management ({n}) | محتاجين الإدارة ({n}) |
| hj.chip.noNews | No news ({n}) | من غير أخبار ({n}) |
| hj.legend.colours | Grey: inside the time to confirm. Amber: the time to confirm has passed. Red: needs Management (no answer, they can't make it, or the customer's day is at risk), or past the agreed day. | رمادي: لسه في وقت التأكيد. برتقالي: معاد التأكيد فات. أحمر: محتاج الإدارة (مردّوش، أو مش هيلحقوا، أو معاد العميل في خطر)، أو فات المعاد المتفق عليه. |
| hj.jobs.one | 1 job | شغلانة واحدة |
| hj.jobs.two | 2 jobs | شغلانتين |
| hj.jobs.few | {n} jobs | {n} شغلانات |
| hj.jobs.many | {n} jobs | {n} شغلانة |
| hj.remind.title | The time to confirm has passed: send a reminder | معاد التأكيد فات: ابعت تذكير |
| hj.needsMgmt | Needs Management | محتاجين الإدارة |
| hj.mgr.late | Past time to confirm | فات معاد التأكيد |
| hj.mgr.nonews | No news | من غير أخبار |
| hj.red.noAnswer | No answer from them yet | مردّوش لحد دلوقتي |
| hj.red.cant | They can't make it in time | قالوا مش هيلحقوا |
| hj.red.customer | The customer's day is at risk | معاد العميل في خطر |
| hj.mgmtTold | Management has been told | الإدارة اتبلّغت |
| hj.remind.wa | Remind on WhatsApp | ابعت تذكير على واتساب |
| hj.remind.email | Remind by e-mail | ابعت تذكير بالإيميل |
| hj.remind.sent | Reminder opened ✓ | التذكير اتفتح ✓ |
| hj.remind.close | Close | اقفل |
| hj.remind.fail | The reminder wasn't sent. Try again. | التذكير ماتبعتش. جرّب تاني. |
| hj.followup | Ask about the job | اسأل عن الشغلانة |
| hj.today.amber.one | 1 job past its time to confirm | شغلانة واحدة فات معاد تأكيدها |
| hj.today.amber.two | 2 jobs past their time to confirm | شغلانتين فات معاد تأكيدهم |
| hj.today.amber.few | {n} jobs past their time to confirm | {n} شغلانات فات معاد تأكيدهم |
| hj.today.amber.many | {n} jobs past their time to confirm | {n} شغلانة فات معاد تأكيدهم |
| hj.nn.title | No news | من غير أخبار |
| hj.nn.sub | Jobs with no update for a day or more | شغلانات ملهاش أخبار من يوم أو أكتر |
| hj.nn.last.one | Last news 1 day ago | آخر خبر من يوم |
| hj.nn.last.two | Last news 2 days ago | آخر خبر من يومين |
| hj.nn.last.few | Last news {n} days ago | آخر خبر من {n} أيام |
| hj.nn.last.many | Last news {n} days ago | آخر خبر من {n} يوم |
| hj.nn.empty | Every job has fresh news ✓ | كل الشغلانات ليها أخبار جديدة ✓ |
| hj.nn.more | See the other {n} | شوف الباقي ({n}) |
| hj.alert.title.noAnswer | {house} didn't answer: job {order} | {house} مردّوش: شغلانة {order} |
| hj.alert.title.cant | {house} can't make job {order} in time | {house} مش هيلحقوا شغلانة {order} |
| hj.alert.title.customer | The customer's day is at risk: job {order} | معاد العميل في خطر: شغلانة {order} |
| hj.alert.reason | Reason: {reason} | السبب: {reason} |
| hj.alert.theirDay | They could have it ready {day} | ممكن تبقى جاهزة عندهم {day} |
| hj.alert.needsYou | Needs you | محتاجاك |
| hj.alert.callThem | Call them | كلّمهم |
| hj.alert.theirOwn.noAnswer | No answer on another job | مردّوش على شغلانة تانية |
| hj.alert.theirOwn.cant | Can't make another job in time ({reason}) | مش هيلحقوا شغلانة تانية ({reason}) |
| hj.alert.theirOwn.customer | Another job puts a customer's day at risk | شغلانة تانية معاد العميل فيها في خطر |
| hj.alert.moveNote | Call the first printer or workshop before you send: the site doesn't tell them, and their link stops. Ask them to send back our blank and production supplies. | كلّم المطبعة أو الورشة الأولى قبل ما تبعت: الموقع مش بيبلّغهم، واللينك بتاعهم هيقف. اطلب منهم يرجّعوا الخامة السادة ومستلزمات الإنتاج بتاعتنا. |
| hj.alert.suggest | Move it to another printer or workshop that makes this | انقلها لمطبعة أو ورشة تانية بتعمل المنتج ده |
| hj.alert.sendThere | Send it there | ابعتها هناك |
| hj.alert.keep | Keep it with {house} | سيبها عند {house} |
| hj.alert.kept | Kept with {house} (by {who}) | اتسابت عند {house} (بواسطة {who}) |
| hj.alert.none | No other printer or workshop makes this. Add one in “Printers & workshops”. | مفيش مطبعة أو ورشة تانية للمنتج ده. ضيف واحدة من «المطابع والورش». |
| hj.alert.emailOff | E-mail is off, so this card is the only alert. | الإيميل مقفول، فالكارت ده هو التنبيه الوحيد. |
| hj.by.house | From {house} | من {house} |
| hj.by.team | From the team | من الفريق |
| hj.log.opened | {house} opened the link | {house} فتحوا اللينك |
| hj.log.theirDay | {house} expect it ready {day} | {house} متوقعين تبقى جاهزة يوم {day} |
| hj.log.cant | {house} said they won't make it in time: {reason} | {house} قالوا مش هيلحقوا المعاد: {reason} |
| hj.log.undo | {house} went back one step | {house} رجّعوا الخطوة |
| hj.log.houseSamplePhoto | {house} sent a photo of the first piece | {house} بعتوا صورة أول قطعة |
| hj.log.reminded | Reminder sent to {house} by {channel} | التذكير اتبعت لـ{house} على {channel} |
| hj.log.linkEnded | The link was closed | اللينك اتقفل |

### 7.3 Today's keys reused as they are (no new key)
`hj.loading`, `hj.loadFailed` (loading and error of the new lists), `hj.a.open` («افتح», also for the grouped row), `sh.needs` («محتاج منك دلوقتي»), `sh.needsNone` («مفيش حاجة مستنية قرارك. ✓»), `hj.cust.after` (replaced by the new red on the rows it covers), `bk.cancel` is **not** used here. `hj.legend` is **changed**, not reused as it is: see the paragraph above the table in 7.2.

### 7.4 The e-mail to Management (5.5)
| Key | English | Arabic |
|---|---|---|
| mail.alert.subject.noAnswer | Job {order} needs you: no answer from {house} | شغلانة {order} محتاجاك: {house} مردّوش |
| mail.alert.subject.cant | Job {order} needs you: {house} can't make it in time | شغلانة {order} محتاجاك: {house} مش هيلحقوا |
| mail.alert.subject.customer | Job {order} needs you: the customer's day is at risk | شغلانة {order} محتاجاك: معاد العميل في خطر |
| mail.alert.hello | Hello, | أهلًا، |
| mail.alert.what.noAnswer | {product}, {qty} pieces, was sent to {house} on {day} and nobody has confirmed it, even after the extra day. | {product}، {qty} قطعة، اتبعتت لـ{house} يوم {day} ومحدش أكّد، حتى بعد اليوم الزيادة. |
| mail.alert.what.cantNoDay | {house} tapped “We won't make it in time” for {product}. Reason: {reason}. | {house} داسوا «مش هنلحق المعاد» على {product}. السبب: {reason}. |
| mail.alert.what.cant | {house} tapped “We won't make it in time” for {product}. Reason: {reason}. Their earliest day: {theirDay}. | {house} داسوا «مش هنلحق المعاد» على {product}. السبب: {reason}. أقرب يوم عندهم: {theirDay}. |
| mail.alert.what.customer | The agreed day with {house} ({day}) is after the customer's day ({custDay}). | المعاد مع {house} ({day}) بعد معاد العميل ({custDay}). |
| mail.alert.what.customerTheirs | {house} said they could have it ready on {theirDay}. That is after the customer's day ({custDay}). | {house} قالوا إنها ممكن تبقى جاهزة عندهم يوم {theirDay}، وده بعد معاد العميل ({custDay}). |
| mail.alert.days | Agreed day: {day}. The customer's day: {custDay}. | المعاد المتفق عليه: {day}. معاد العميل: {custDay}. |
| mail.alert.suggest | Another printer or workshop that makes this: {names}. | مطبعة أو ورشة تانية بتعمل ده: {names}. |
| mail.alert.button | Open the job | افتح الشغلانة |
| mail.alert.once | You get one e-mail for this job. If something else happens, you will see it on the dashboard. | بتوصلك رسالة واحدة بس للشغلانة دي. أي حاجة تانية هتشوفها في «اليوم». |

### 7.5 The reasons for «مش هنلحق» (5.4: codes stored; shown in the language of the viewer in the card, the story and the e-mail)
| Code | Key | English | Arabic |
|---|---|---|---|
| more-days | wk.cant.r1 | We need more days | محتاجين أيام زيادة |
| missing | wk.cant.r2 | Something is missing (file, blank or production supplies) | ناقصنا حاجة (ملف أو خامة سادة أو مستلزمات إنتاج) |
| file | wk.cant.r3 | A problem with the file | في مشكلة في الملف |
| machine | wk.cant.r4 | A machine problem | عطل في الماكينة |
| busy | wk.cant.r5 | Too much work at the moment | شغل كتير عندنا دلوقتي |
| other | wk.cant.r6 | Another reason | سبب تاني |

## 8. Parts and tokens (from `ds.md`)

**No new tokens.** Light only; Arabic weights 400 and 700; type never under 12 px.

The six new parts (accepted, ruling 1 g): (1) the lean stylesheet and (2) the three-step line, both of the workshop's page (file 1); (3) **the by-marker** under each step of the story: a grey tag `.na-tag.grey` with a word and a plain line glyph (14 px, stroke 2); (4) **the message-preview block** (neutral note, `pre-line`) of the send panel and the reminder sheet; (5) **the red-edged alert card**: `.na-card` with `border-color: var(--tone-bad-line)` and a 4 px start edge in `--bad`, with `.na-tag.red`, a "!" glyph and the word; (6) **the maker cards outside the send panel**: today's `.sc-list` / `.sc` styles are scoped to `.send-panel` (`admin-orders.css`); lift that scope for the suggestions; do not copy `.sc-g i` (`#9aa0ab`, 11.5 px fails).

Tones: amber pill `.na-tag.amber` with a clock glyph (bg `--tone-warn-bg`, text `--tone-warn-ink` `#6b4a00`); red pill `.na-tag.red` with a "!" (bg `--tone-bad-bg`, text `--tone-bad-ink` `#9b1c12`); grey `.na-tag.grey`. Amber row: `--tone-warn-note` fill; red row: today's late look (`#fff7f7`), the same tint at 360 and 1366; counts: `.na-need.warn` (amber) and `.na-need.urgent` (red), hidden at zero. **Text is only ever `--tone-warn-ink` or `--tone-bad-ink`**; never `--warn #b26b00`. Today draws red five ways; new states use `--tone-bad-*`, and today's late pill moves to it later (not now).

**The readable WhatsApp button `.hj-wa`** (green tint, 6.06 : 1) for the reminder, the follow-up and `hj.alert.callThem`; it is today's class and gets the `wa.me` glyph by itself. **Today's `.btn-whatsapp` is white on green (1.98 : 1): a fault of the live site, reported as #366 (Management said yes, 46); do not copy it.** An e-mail-only maker's reminder is a plain `.btn`. The reminder sheet has no accent main button: the maker's own channel decides the order only.

Buttons in a table row: at 360 each is 44 px; at 1366 they follow today's size and width (their neighbours').

## 9. For the build

- **At 1366 the new row buttons and chips follow today's size** (ruling 3, question 3): two sizes of «افتح» in one table read as a fault. The pictures show them at today's 36 px.
- **Off buttons** are 3.90 : 1 (allowed for an off button).
- **The e-mail** uses inline styles and the shell of `src/notify.js` (Tahoma); the picture is in Cairo.
- **Arrows:** the small arrows on today's «اليوم» rows point the wrong way in Arabic: a fault of the live site, not of this design, reported with Management's OK as #368. The new headings and rows use today's row, so they are right once #368 is fixed.
- **No word or order number may break across lines**; order numbers in LTR isolates; the pill «معاد العميل في خطر» takes its own line.
- **Not checked:** a real phone; a screen reader; the English dashboard and every undrawn state (words only, by the lean rule); the language and the list of Management's e-mails (`src/notify.js`); what happens to the blank and the production supplies a first maker holds when a job is sent to another maker (today's slip and stock rules; this design adds none); Context7 (unreachable). Chromium only; the dashboard pictures were measured from their pixels.

## 10. Open points and questions for the main chat

1. **The link shape `ebda3.me/j/…` is made up** in w07, w11 and w14. Recommendation: a short route with an unguessable token; your choice.
2. **The grouped row's «افتح»** opens «عند المطابع والورش» filtered to that message: that list has no such filter today. Recommendation: a filter by the message's id, cleared by the chips.
3. **How often the server checks for the alert e-mail.** Recommendation: every 10 minutes (red at 10 am is mailed by 10:10), plus at once on «مش هنلحق»; the stored "alert e-mail sent" mark per job keeps it to one. At switch-on, jobs already red get no e-mail.
4. **Build the colours in one place** (grey, amber, red). Recommendation: one helper that every list, pill and chip asks, so a later change of a colour's rule touches one place.

### Decided, for information (not asked again)
- Nothing tells the first printer or workshop when a job is moved; the card only reminds the person (`hj.alert.moveNote`), the site sends nothing and their link stops (ruling 6).
- What the first maker holds when a job is moved, and who pays: today's rules, no new rule (ruling 5, issue 18).
- One e-mail per job, naming every cause known when it is sent; a later cause shows on the dashboard only (answer 42 B, ruling 5).
- Public holidays count as working days and 6 pm is unchanged (answer 37, told to Management on the sheet).
- The e-mail picture is in Cairo; the real e-mail is Tahoma: build it in the site's own e-mail shell.
- Build order: the chips first (Management's two counted rows open their lists through them).

## 11. One acceptance check per screen

- **D1:** each step shows the time and «من {house}» or «من الفريق»; «مش هنلحق» is one mark with its lines under it; the day they gave is never labelled as their ready day.
- **D2:** the late list holds amber jobs only and counts jobs; a message is one row with «افتح»; the no-news list uses full working days; grey jobs are not listed.
- **D3:** the alert card, the red row and the two counted rows show for Management only; «مفيش حاجة مستنية قرارك» is absent while an alert shows.
- **D4:** suggestions put a maker with a red job last with its pill and a plain button; the main button is on the first one without; `hj.alert.moveNote` is on the card.
- **D5:** the sheet offers only the maker's own ways; WhatsApp opens `wa.me` with the text and the link ready; the button is readable.
- **D6:** grey, amber and red pills on both lists and on the «الإنتاج» cards; the new chips come right after «متأخر»; the tile still counts every job with no confirmation; at 1366 the buttons are today's size.
- **D7:** one e-mail per job, every known cause in it, no customer name or phone, the agreed day and the customer's day in it.
