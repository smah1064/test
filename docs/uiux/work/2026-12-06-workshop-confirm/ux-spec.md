# UX spec: printers and workshops confirm a job themselves (#353)

Task 2026-12-06-workshop-confirm. Management's answers to 37 to 45 are in `owner-answers.md`; the study is in
`study.md`. Wording rules: «المطبعة / الورشة» for whoever makes the work, never «مورد»; nothing says we print or make
anything in house; nothing is made without an order; no prices or customer data on the workshop's page.

## 1. Users and goal

- **The printer or workshop** (the owner or one worker, Arabic first, some read English). On a phone, often slow
  or little data, opened from a WhatsApp or e-mail link, no account, no app. Goal: tell ebda3 "I have it", "we are
  on it", "it is ready" with one tap, in under 20 seconds, without a phone call. They already know the job: they
  just received the message.
- **Operations:** every morning needs to know which jobs nobody confirmed, which went quiet, and to chase each
  with one tap. They never want to type a message.
- **Management:** only wants to hear when something is really wrong (no answer after the extra day, «مش هنلحق»,
  the customer's day at risk), with the next move ready: another printer or workshop.
- **Finance, Warehouse:** no new screens.

## 2. The working-day rule (Management, 37 changed)

For printers and workshops **only Friday does not count; Saturday is a working day. The day ends at 6 pm, Cairo
time.** (Customer delivery days keep their own rule; not touched.)

- The **deadline to confirm** = 6 pm of the first working day that has not ended when the job is sent (sent on a
  working day before 6 pm: that day; sent after 6 pm or on a Friday: the next working day).
- **Grey** («مستني تأكيدهم», today's `hj.st.sent` words) from the send until the deadline: the job is inside its time to confirm, nothing is wrong. Today's board shows a just-sent job amber; this changes it.
- **Amber** («فات معاد التأكيد», "Past time to confirm": it says the time has passed, and differs clearly from grey «مستني تأكيدهم») only once the deadline has passed, from the start of the next working day after the deadline, if not confirmed yet.
- **Red** at 10 am of the working day after the amber day, if still no tap (Management's answer 45).
- **Confirmed** (ruling 8 a): they tapped «استلمت» (or «استلمنا كله»), or any later step was marked, by them or by the team. Any such step tap clears amber and red at once (red stays if «مش هنلحق» or the customer's day is at risk). **«مش هنلحق» alone and a sample photo alone do not confirm**: they are news (no-news list) but do not clear amber, and «مش هنلحق» makes the job red at once.

| Sent | Deadline to confirm | Amber from | Red at |
|---|---|---|---|
| Thursday 10 Dec, 5 pm | Thursday 6 pm | Saturday morning (Friday doesn't count) | Sunday 10 am |
| Thursday 10 Dec, 7 pm | Saturday 6 pm (Friday skipped) | Sunday morning | Monday 10 am |
| Saturday 12 Dec, 9 am | Saturday 6 pm | Sunday morning | Monday 10 am |

The same rule counts the **no-news days**: working days (Friday skipped), **full days since the last news**. A day counts only once it has fully passed after the day of the last news. Example on Tuesday 8 Dec, 10:30: last news Thursday 3 Dec = Saturday, Sunday, Monday = 3 days; last news Sunday 6 Dec = Monday = 1 day; last news Monday 7 Dec = 0 days (not listed yet). A job is listed from 1 day. A job at «جاهزة للاستلام» (by anyone) leaves the late-to-confirm and no-news lists: it is a collect task (today's «جاهزة، مستنية حد يستلمها»), and today's rule already stops counting it as late. «اليوم» is computed when it opens, and amber starts at the start of the working day, so at 8 am it is already there.

## 3. Journeys

### 3.1 The workshop, one job
1. Gets the WhatsApp message (or e-mail): the job lines as today plus one new line with the link «تأكيد الاستلام
   والمتابعة من هنا (من غير حساب)».
2. Taps the link. The page opens in Arabic (English switch at the top). It shows the job, its agreed day, its files
   as links, and three buttons in order. The page logs "opened" (shown to Operations, does not count as news).
3. Taps «استلمت». A saved line appears; the button becomes ticked; «شغالين» is now the main button. A small
   «غلطة في الزرار؟ رجّع» is there for 10 minutes. Under the saved line the optional «هتبقى جاهزة يوم» picker appears (ruling 2 b): it offers only days **on or before the agreed day** (a later day is not offered; if sent by other means the page says why, and the server refuses). If the agreed day has already passed, the field is not offered at all (a late job is the team's to handle). This is the workshop's own ready day; the day given with «مش هنلحق» is a different thing (3.4).
4. Later taps «شغالين».
5. Taps «جاهزة للاستلام». Page says: "Ready to collect ✓, we'll come for it" and nothing else is asked.
6. If they can't make it: «مش هنلحق المعاد» (always at the bottom, small, not red) → sheet with reasons, an optional
   "earliest day you could have it ready", and «بلّغوا إبداع». The agreed day does not move.
7. The way back: closing the page loses nothing; the link opens the same state. Phone Back leaves the page, except while the «مش هنلحق» sheet is open: then Back closes the sheet only.
8. A job in several sizes or colours lists each size or colour with its own quantity under the total (`wk.sizeLine`).
9. A tap out of order (for example «شغالين» before «استلمت») is allowed and saved as that step, as today's routes allow; the timeline shows the skipped step as not tapped.

### 3.2 Several jobs in one message (answer 41, A)
1. One link for the whole message. The page lists the jobs as cards (order number, product, quantity, agreed day),
   each with its own three buttons and its own state. A closed (collapsed) row shows the order number, the product, the quantity and the state, so two jobs of the same product can be told apart.
2. One extra button at the top: «استلمنا كله», the only primary button on the page while any job waits; each job's own three buttons are secondary (plain) until none waits. It shows how many wait («استلمنا كله ({n})», `wk.btn.allN`) and taps «استلمت» on every job still waiting. Jobs already further
   on are left as they are.
3. A job that moved or was cancelled is shown greyed with its one line, no buttons; the others stay live.
4. One card is expanded at a time on a phone; the rest are one line with their state, so 10 jobs don't scroll
   forever.

### 3.3 A job that needs a sample
1. The page shows a clear block first: «طلبنا صورة أول قطعة قبل ما تكملوا الباقي».
2. «شغالين» and «جاهزة» are off, with the reason under them (today's block: they are only possible after our team
   judges the photo as fine).
3. «ضيفوا صورة أول قطعة» (one photo; the button and its keys are singular) opens the phone camera or gallery; the photo is made small before it is sent (slow data).
   After sending: "Photo sent, we'll look at it".
4. Our team judges it as today. Fine: the block lifts and the page says «الصورة تمام. كملوا الباقي.» Not fine: the
   page shows our note and «اعملوا أول قطعة تاني»; they may send another photo.

### 3.4 «مش هنلحق»
Sheet: "Why can't you make it?" with six reasons (one tap) and, if «سبب تاني», a short line (200 letters).
Then "Earliest day you could have it ready (optional)" (any future day, it may be after the agreed day because it is
only information). «بلّغوا إبداع» stays off until a reason is picked (`wk.cant.needReason`); with «سبب تاني» it also needs a few words (`wk.cant.needOther`). Result on the page: «وصّلنا الكلام وهنرجعلكم.» The job turns red for Management
at once (alert, e-mail) and shows the reason and the day they gave on its own line (`hj.alert.theirDay`, «ممكن تبقى جاهزة عندهم …»), never as «هتبقى جاهزة يوم», which is only for a day on or before the agreed day.

### 3.5 Operations' day
1. Opens «اليوم»: today it has count tiles only; the jobs past their time to confirm (amber, late ones only) and the no-news list are two new short lists under the tiles. A red job shows as a row under «محتاجين الإدارة» with "Management has been told".
2. On an amber job: «ابعت تذكير على واتساب» (a readable-words button, not today's white on green) opens WhatsApp with the reminder text and the link ready (wa.me); for an
   e-mail-only printer or workshop the same text goes as an e-mail from the site. Operations presses Send in WhatsApp
   themselves, as with a job.
3. After a phone call the team uses today's step buttons on the job card (ruling 5, issue 11); the timeline marks that tap «من الفريق». There is no new button and no «بعد مكالمة» tag.
4. On a no-news job: «اسأل عن الشغلانة» does the same with the follow-up text.
5. Every row on every list has «افتح» (ruling 5, issue 6): it opens that job's side panel (today's card, one job). A grouped row's «افتح» opens «عند المطابع والورش» filtered to that message.
6. Nothing to do: the card says every job has fresh news.

### 3.6 Management's alert
1. Red appears when: amber had no answer at 10 am of the next working day; «مش هنلحق» was tapped; or the customer's day is at risk: the agreed day is after the customer's day (today's #123 rule), **or the day they gave with «مش هنلحق» is after the customer's day** (ruling 5, issue 10). **One e-mail per job** (Management's answer 42 B): it names every cause known when it is sent; a cause that comes later shows red on the dashboard only.
2. «اليوم» (Management only) shows a red card at the top, under the heading «محتاج منك دلوقتي»: what happened, the customer's day, the job. «مفيش حاجة مستنية قرارك» does not show while an alert is on the page.
3. The card suggests up to three other printers or workshops that make this product's kind of work (#143), each
   with price, jobs out now, on-time %. «ابعتها هناك» opens today's send panel with that maker chosen; the agreed day
   is typed, never filled in. «سيبها عند {house}» keeps it and records that Management chose to wait. **Suggestion rule (ruling 5, issue 3):** a maker that has a red job of its own is never hidden (Management decides), but it comes last, carries a warning pill that says what is wrong in plain words (`hj.alert.theirOwn.noAnswer`, `.cant`, `.customer`), and its button is plain, never the primary one. The primary button is on the first maker without a red job.
4. **What «ابعتها هناك» does (ruling 5, issue 18).** Read in the code: today there is no separate call-off of a job that is at a maker; sending it to another maker is the move: the first trip is kept as «moved», the new one starts, the first maker's link stops. Nothing is sent to the first maker by the site, and I did not read what happens to blanks or production supplies they hold. The sheet says it in two short sentences (`hj.alert.moveNote`): call the first printer or workshop before sending (the site doesn't tell them), their link stops, and ask them to send back our blank and production supplies. Nothing about who pays (an existing rule, not this screen's).

## 4. States, in words

### 4.1 The workshop's page
| State | What the page shows |
|---|---|
| Loading | "Opening the job…" one line and the ebda3 mark; nothing else. |
| First open, waiting | Job, agreed day, files, state line «مستنيينكم تأكدوا», button «استلمت» main; the other two present but quiet. |
| Received tapped | Saved line, state «استلمتوها», the optional «هتبقى جاهزة يوم» picker (days on or before the agreed day only), «شغالين» main, undo for 10 minutes with the minutes left. |
| Working tapped | Saved line; «جاهزة للاستلام» main. |
| Ready tapped | State «جاهزة للاستلام»; saved line; no more buttons (also «مش هنلحق» goes); undo for 10 minutes. |
| Undo within 10 minutes | Goes one step back, line «رجّعنا الخطوة»; after 10 minutes the undo is gone and the page says "to change it, call us". |
| Sample waiting, photo not sent | Sample block first; «شغالين» and «جاهزة» off with the reason. |
| Sample sent, waiting our check | «الصورة اتبعتت. هنشوفها.» A second photo may be added. |
| Sample fine / not fine | Block lifts with «الصورة تمام» / our note and «اعملوا أول قطعة تاني». |
| Photo errors | Not a photo, too big after shrinking, no connection: one plain line and «جرّبوا تاني». |
| «مش هنلحق» sent | «وصّلنا الكلام وهنرجعلكم.» plus the reason and day they gave; the buttons stay (they may still tap «شغالين»). |
| Back with us | «تمام، شكرًا. الشغلانة وصلتنا.» No buttons. |
| Moved to another maker | «الشغلانة اتنقلت لمكان تاني. مفيش حاجة تعملوها هنا.» plus «لو لسه عندكم حاجة بتاعتنا كلمونا.» (`wk.moved.hold`) and the call-us link; nothing else about the job. |
| Order cancelled | «الطلب اتلغى. وقفوا الشغل…» no buttons, the call-us link. |
| Link wrong, expired or revoked | «اللينك ده مبقاش شغال. كلمونا.» with the shop's WhatsApp number from the site's settings; nothing about any job. |
| No connection when tapping | The button goes back to unpressed, a red line «مفيش إنترنت. الضغطة ماتسجلتش. جرّب تاني.»; the tap is never shown as saved when it wasn't. |
| Tapped twice, or two phones | Second tap is answered "already saved" and shows the real state; an old open page is refreshed to the true state with a short line. |
| «مش هنلحق» without a reason / without words | «بلّغوا إبداع» stays off; the line «اختاروا السبب الأول.» or «اكتبوا كلمتين الأول.» under it. |
| Phone Back with the sheet open | Closes the sheet only; the page stays. |
| Several sizes or colours | The quantity is the total, then one line per size or colour (`wk.sizeLine`). |
| Tap out of order | Saved as the step tapped; the earlier step shows as not tapped. |
| Agreed day already passed | The ready-day field is not offered. |
| Date later than allowed | Not offered in the picker; a typed or old value gets «اليوم ده بعد المعاد المتفق عليه ({day})». |
| Several jobs | Cards as in 3.2; «استلمنا كله» is the one primary button, each job's buttons are secondary; the top button shows how many are still waiting; «استلمنا كله» is off when none waits. |
| English | Same page, English words; the switch keeps the state; Arabic is the default (the house's own language is not known). |
| Slow data | Text and buttons first; files are links, no pictures load; the page is as light as the site allows, with no pictures to load and its own lean stylesheet. |

### 4.2 The job card's timeline (side panel in «عند المطابع والورش»)
| State | Shows |
|---|---|
| Every step | The five steps bar as today. Under each step: when and **by whom**, as a tag with a word and a mark (never colour alone): «من {house}» (the maker's own name, `hj.by.house`: a printer or workshop has no kind field today, so the name is used) or «من الفريق» (`hj.by.team`). A tap by the team on today's step buttons, also after a phone call, is «من الفريق». |
| Opened, no tap | A grey line «{house} فتحوا اللينك {time}» (grey, not the amber "now" step; so Operations knows it reached them). |
| Their ready day | «هتبقى جاهزة يوم {day}» (`hj.log.theirDay`), only a day on or before the agreed day, on its own line beside the agreed day. |
| «مش هنلحق» | Red lines: the reason, and **a separate line** for the day they gave with the words of `hj.alert.theirDay` («ممكن تبقى جاهزة عندهم {day}»), never «هتبقى جاهزة يوم»; «الإدارة اتبلّغت». |
| «مش هنلحق» as one event | One mark on the timeline, with its lines under it (the reason, the day they gave, «الإدارة اتبلّغت»), not three marks (ruling 7 e). |
| Undo | «{house} رجّعوا الخطوة». |
| Sample photo from them | «{house} بعتوا صورة أول قطعة» (`hj.log.houseSamplePhoto`) with the photo and today's «سليمة / لأ» check. Today's team button «ضيف صورة العينة» (`hj.sample.add`) names the same photo: the dashboard keeps today's «العينة», the workshop's page says «صورة أول قطعة». |
| Link ended | Line when the job came back or moved: «اللينك اتقفل». |
| Team taps for them | Today's step buttons and today's «استلمناها», as they are; logged «من الفريق». One way to mark a step. |

### 4.3 «اليوم» and «الإنتاج» («عند المطابع والورش»)
| State | Shows |
|---|---|
| Grey (inside the time to confirm) | Grey pill «مستني تأكيدهم» (today's words), the maker and the sent time; no reminder button yet. Today's board shows it amber; this changes that. |
| Late to confirm, amber (only Operations and Management; only once the time to confirm has passed) | Amber pill «فات معاد التأكيد» (clock mark and word), the maker, the sent time, the reminder button. Jobs of the same message are one row, "{n} jobs" (`hj.jobs.*`; no total of pieces, unlike pieces are never added), with the reminder button (one reminder for the message) and «افتح»: «افتح» opens «عند المطابع والورش» filtered to that message, each job its own row (today's side panel holds one job, so the grouped row cannot open one card). A single late job's row has «افتح» too, which opens its panel. |
| Red | Red pill and the reason: «مردّوش لحد دلوقتي» / «قالوا مش هيلحقوا» / «معاد العميل في خطر» (the agreed day, or the day they gave, is after the customer's day). Operations see «الإدارة اتبلّغت»; Management see the alert card (4.5). |
| «اليوم» lists, Operations | «اليوم» has count tiles only today. Under the tiles come two new short lists: late-to-confirm jobs (heading `hj.today.amber.*`) and «من غير أخبار». **The late list holds late (amber) jobs only; a grey job is not in it and not in its count.** The heading counts **jobs**, not rows: J2 and the J8/J9 message are 3 jobs (shown as 2 rows). A grey job shows only on «عند المطابع والورش» and «الإنتاج». Red jobs sit as rows under their own heading «محتاجين الإدارة» (`hj.needsMgmt`). |
| «اليوم», Management | Not the full list. The alerts «محتاجاك» sit under «محتاج منك دلوقتي» (nothing under «مفيش حاجة مستنية قرارك» while one is there). Late-to-confirm and no-news are two counted rows in «شغل الفريق» (today's pattern there), each opening its list in «عند المطابع والورش» through the chips «فات معاد التأكيد» and «من غير أخبار»: `hj.mgr.late`, `hj.mgr.nonews`. The list headings on Operations' «اليوم» lead the same way. |
| Empty amber | The line is not shown (no "0" noise). |
| «عند المطابع والورش» | Same pills on the rows (grey inside the time, amber after, red as decided). **Chips, right after today's «متأخر» and in this order:** «فات معاد التأكيد ({n})» (`hj.chip.pastConfirm`: amber jobs), «محتاجين الإدارة ({n})» (`hj.chip.needsMgmt`: red jobs, all three causes), «من غير أخبار ({n})» (`hj.chip.noNews`: the no-news list), then today's «مستني تأكيد» (`hj.chip.sent`: **grey jobs only**, inside the time, no tap yet) and the rest as today. A job is in exactly one of grey, amber, red; «متأخر» keeps today's meaning (past the agreed day). At 360 the new chips come first in the scrolling row so they are on the screen. **Legend (ruling 8 g):** today's `hj.legend` keeps its explanation of the five steps and loses only its last sentence («الأحمر = عدّى المعاد.»); `hj.legend.colours` takes that place (section 5.3). **The new red «معاد العميل في خطر» replaces today's tag «بعد معاد العميل» (`hj.cust.after`) on a row it covers**, so a row never carries two words for one thing. |
| The «الإنتاج» queue | Read in the code: yes, the «الإنتاج» queue's group «عند المطابع والورش» lists jobs at a printer or workshop as item cards, with today's late tag only. Decided (ruling 6): those cards get the same grey, amber and red pill (same words); no new picture, the build note says it. |
| Tile «لسه ما أكدوش الاستلام» | Keeps today's meaning (ruling 7 a): every job with no confirmation yet, whatever its colour (5 in the sample: J10, J2, J8, J9, J1). The chips split them; the tile does not shrink to the grey ones. |
| Loading / error | Today's own lines, as the board has them today: `hj.loading` and `hj.loadFailed` (ruling 8 f). |
| Nothing allowed | A role without production sees none of it (as today). |
| Biggest case | 60 jobs out at once, 15 amber: the card shows the 5 oldest, then «شوف الباقي ({n})»; amber of one message is one row. |

### 4.4 The no-news list («اليوم»)
- **Full:** each row: maker, order and product, «آخر خبر من {n} يوم» (full working days, Friday skipped: section 2), what the last
  news was (sent, received, working, a note, a photo), the agreed day, «اسأل عن الشغلانة» and «افتح» (opens the job's panel). Sorted: agreed
  day nearest first; a job already «شغالين» with its agreed day far off lower down. Jobs already amber or red are
  not repeated here (they have their own card). Shows 5, then «شوف الباقي».
- **Empty:** «كل الشغلانات ليها أخبار جديدة ✓».
- **What counts as news:** the send, a tap by them or by the team, a note, a photo. Opening the page does not.
- **Loading/error:** as 4.3.

### 4.5 Management's alert
- **Card (top of «اليوم», Management only):** red edge and word "needs you"; title by cause («محتاجاك»: `hj.alert.needsYou`); the job (maker, order
  number, product, quantity); the agreed day and the customer's day on their own lines; for «مش هنلحق»: the reason and, on **its own line** with `hj.alert.theirDay`, the day they gave (never «هتبقى جاهزة يوم»); then «انقلها لمطبعة أو ورشة تانية»: up to three suggestions (name, price per piece if their list has one,
  jobs out, on-time %, how many days on average). Buttons: «ابعتها هناك» per suggestion, «سيبها عند {house}»,
  «كلّمهم» (`hj.alert.callThem`, WhatsApp). Suggestions follow the rule of 3.6 step 3 (a maker in trouble comes last with its warning pill, plain button); the sheet carries the one line `hj.alert.moveNote` of 3.6 step 4.
- **Several alerts at once:** ordered by cause («مش هنلحق» first, then no answer, then the customer's day), oldest first inside a cause. The first is a full card; the others are one-line rows with «افتح» that open in place; at most 3 rows, then «شوف الباقي ({n})».
- **No other maker for the product:** «مفيش مطبعة أو ورشة تانية للمنتج ده. ضيف واحدة من «المطابع والورش».»
- **After «سيبها»:** the card goes quiet (a record of who and when), and comes back only if a new cause appears.
- **After sending elsewhere:** the card closes, the old link stops, the timeline says "moved".
- **E-mail to Management:** subject and body in section 5.5. **When it is sent (ruling 8 b):** the colours are computed when a screen opens, but the e-mail needs the server: a check on the server (how often: an open point of the build file) sends the job's one e-mail the first time the job is red, naming every cause known then, and stores an "alert e-mail sent" mark per job; «مش هنلحق» sends at once when it is tapped. Jobs already red on the day the feature is switched on get **no** e-mail: they show on the dashboard. Subject order: they can't make it, then no answer, then the customer's day. One e-mail per job (Management's answer 42 B), naming every cause known when it is sent, to the Management
  address(es) the site already e-mails; if e-mail is off, the card is the only alert and the card says so for
  Management once.

### 4.6 A work plan with several makers
Every job of every step has its own trip, so each maker's message carries its own link and its own page. A job in
step 2 gets no link until step 1 is checked (it isn't sent until then). The page names the step and part ("Step 2
of 3: embroidery, part: back") and says the pieces come already made from the step before. Amber, red and no-news are
per job; the card of a plan says which maker is the one waiting.

## 5. Wording

Counted words come in four forms (`.one`, `.two`, `.few`, `.many`). Arabic numbers through `POD.num`.

### 5.1 The workshop's page (new keys `wk.*`)
| Key | English | Arabic |
|---|---|---|
| wk.title | Job from ebda3 | شغلانة من إبداع |
| wk.hello | Hello {house} | أهلًا {house} |
| wk.intro | Tap each step when you reach it. That tells us without a phone call. | دوسوا على كل خطوة أول ما توصلوها. كده نعرف من غير مكالمة. |
| wk.loading | Opening the job… | بنفتح الشغلانة… |
| wk.lang | العربية / English | العربية / English |
| wk.order | Order | رقم الطلب |
| wk.product | Product | المنتج |
| wk.qty | Quantity | الكمية |
| wk.size | Size / colour | المقاس / اللون |
| wk.method | Kind of work | نوع الشغل |
| wk.stage | Step {n} of {of}: {method} | المرحلة {n} من {of}: {method} |
| wk.sizeLine | {size}: {qty} | {size}: {qty} |
| wk.stagePrev | The pieces come to you already made in the step before. | القطع جاية لكم متعملة من المرحلة اللي قبلها. |
| wk.due | Agreed day | المعاد المتفق عليه |
| wk.files | Files | الملفات |
| wk.note | Note from ebda3 | ملاحظة من إبداع |
| wk.state.sent | Waiting for you to confirm | مستنيينكم تأكدوا |
| wk.state.received | You have it | استلمتوها |
| wk.state.working | Being made | شغالين عليها |
| wk.state.ready | Ready to collect | جاهزة للاستلام |
| wk.btn.received | Received | استلمت |
| wk.btn.working | We're working on it | شغالين |
| wk.btn.ready | Ready to collect | جاهزة للاستلام |
| wk.btn.cant | We won't make it in time | مش هنلحق المعاد |
| wk.btn.all | We received all | استلمنا كله |
| wk.btn.allN | We received all ({n} waiting) | استلمنا كله ({n} مستنيين) |
| wk.saved.received | Saved: you have it ✓ | اتسجل: استلمتوها ✓ |
| wk.saved.working | Saved: you're working on it ✓ | اتسجل: شغالين عليها ✓ |
| wk.saved.ready | Saved: ready to collect ✓ We'll come for it. | اتسجل: جاهزة للاستلام ✓ هنيجي نستلمها. |
| wk.already | Already saved ✓ | اتسجل قبل كده ✓ |
| wk.refreshed | This page was out of date. It now shows how things are. | الصفحة كانت قديمة. دلوقتي بتبيّن الحال زي ما هو. |
| wk.undo | Wrong button? Undo | غلطة في الزرار؟ رجّع |
| wk.undoLeft.one | You can undo for 1 more minute | تقدروا ترجّعوا لسه دقيقة |
| wk.undoLeft.two | You can undo for 2 more minutes | تقدروا ترجّعوا لسه دقيقتين |
| wk.undoLeft.few | You can undo for {n} more minutes | تقدروا ترجّعوا لسه {n} دقايق |
| wk.undoLeft.many | You can undo for {n} more minutes | تقدروا ترجّعوا لسه {n} دقيقة |
| wk.undone | Went back one step | رجّعنا الخطوة |
| wk.undoLate | To change it now, please call us. | عشان تغيّروها دلوقتي كلمونا. |
| wk.date.label | Ready by (not after {day}) | هتبقى جاهزة يوم (مش بعد {day}) |
| wk.date.optional | Optional | لو تحبوا |
| wk.date.save | Save the day | احفظوا اليوم |
| wk.date.late | That day is after the agreed day ({day}). | اليوم ده بعد المعاد المتفق عليه ({day}). |
| wk.date.saved | Saved: ready by {day} ✓ | اتسجل: هتبقى جاهزة يوم {day} ✓ |
| wk.sample.ask | We asked for a photo of the first piece before you make the rest. | طلبنا صورة أول قطعة قبل ما تكملوا الباقي. |
| wk.sample.btn | Add a photo of the first piece | ضيفوا صورة أول قطعة |
| wk.sample.off | Available after we look at the photo. | هتتفتح بعد ما نشوف الصورة. |
| wk.sample.sent | Photo sent. We'll look at it. | الصورة اتبعتت. هنشوفها. |
| wk.sample.fine | The photo is fine. Go on with the rest. | الصورة تمام. كملوا الباقي. |
| wk.sample.no | Please make the first piece again. See our note. | اعملوا أول قطعة تاني. شوفوا ملاحظتنا. |
| wk.photo.bad | That file isn't a photo. Try another. | الملف ده مش صورة. جرّبوا غيره. |
| wk.photo.fail | The photo wasn't sent. Try again. | الصورة ماتبعتتش. جرّبوا تاني. |
| wk.cant.title | Why can't you make it in time? | ليه مش هتلحقوا المعاد؟ |
| wk.cant.r1 | We need more days | محتاجين أيام زيادة |
| wk.cant.r2 | Something is missing (file, blank or production supplies) | ناقصنا حاجة (ملف أو خامة سادة أو مستلزمات إنتاج) |
| wk.cant.r3 | A problem with the file | في مشكلة في الملف |
| wk.cant.r4 | A machine problem | عطل في الماكينة |
| wk.cant.r5 | Too much work at the moment | شغل كتير عندنا دلوقتي |
| wk.cant.r6 | Another reason | سبب تاني |
| wk.cant.other | Tell us in a few words | قولوا لنا في كلمتين |
| wk.cant.day | Earliest day you could have it ready (optional) | أقرب يوم تقدروا تسلّموها فيه (لو تحبوا) |
| wk.cant.needReason | Pick a reason first. | اختاروا السبب الأول. |
| wk.cant.needOther | Write a few words first. | اكتبوا كلمتين الأول. |
| wk.cant.send | Tell ebda3 | بلّغوا إبداع |
| wk.cancel | Cancel | إلغاء |
| wk.cant.note | This doesn't change the agreed day. Management will get back to you. | ده مش بيغيّر المعاد المتفق عليه. الإدارة هترجعلكم. |
| wk.cant.done | We've got it and will get back to you. | وصّلنا الكلام وهنرجعلكم. |
| wk.jobs.one | 1 job | شغلانة واحدة |
| wk.jobs.two | 2 jobs | شغلانتين |
| wk.jobs.few | {n} jobs | {n} شغلانات |
| wk.jobs.many | {n} jobs | {n} شغلانة |
| wk.moreJobs | Show the other jobs | شوفوا باقي الشغلانات |
| wk.done | Done, thank you. This job is back with us. | تمام، شكرًا. الشغلانة وصلتنا. |
| wk.moved | This job was moved. Nothing to do here. | الشغلانة اتنقلت لمكان تاني. مفيش حاجة تعملوها هنا. |
| wk.moved.hold | If you still have anything of ours, please call us. | لو لسه عندكم حاجة بتاعتنا كلمونا. |
| wk.cancelled | The order was cancelled. Please stop the work and keep our things until we collect them. | الطلب اتلغى. وقفوا الشغل وسيبوا حاجتنا لحد ما نستلمها. |
| wk.expired | This link doesn't work any more. Please call us. | اللينك ده مبقاش شغال. كلمونا. |
| wk.callUs | Call or WhatsApp us | كلمونا أو ابعتوا واتساب |
| wk.offline | No connection. Your tap wasn't saved. Try again. | مفيش إنترنت. الضغطة ماتسجلتش. جرّبوا تاني. |
| wk.retry | Try again | جرّبوا تاني |

### 5.2 Texts sent to the printer or workshop (wa.me, or e-mail)
Place in the message: after today's line about the download links (the expiry line stays under the files), a blank line, then `msg.link`, `msg.linkAsk`, `msg.linkEnds`, then today's thanks. So the expiry date cannot be read as the new link's end; «من فضلك» matches today's message.
| Key | English | Arabic |
|---|---|---|
| msg.link | Confirm and follow this job here (no account needed): {url} | تأكيد الاستلام والمتابعة من هنا (من غير حساب): {url} |
| msg.linkAsk | Please tap “Received” as soon as it reaches you. | من فضلك دوس «استلمت» أول ما توصلكم. |
| msg.linkEnds | This link works until the job is back with us. | اللينك ده شغال لحد ما الشغلانة ترجعلنا. |
| msg.remind | Hello {house}, we are still waiting for you to confirm job {order}: {product}. Please tap “Received” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على شغلانة {order}: {product}. دوسوا «استلمت» من هنا: {url} شكرًا. |
| msg.remindMany.two | Hello {house}, we are still waiting for you to confirm 2 jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على شغلانتين. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.remindMany.few | Hello {house}, we are still waiting for you to confirm {n} jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على {n} شغلانات. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.remindMany.many | Hello {house}, we are still waiting for you to confirm {n} jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على {n} شغلانة. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.followup | Hello {house}, our last news about job {order}: {product} was on {day}. Could you update us here: {url} Thank you. | أهلًا {house}، آخر خبر عندنا عن شغلانة {order}: {product} كان يوم {day}. ممكن تحدّثونا من هنا: {url} شكرًا. |
| msg.remindSubject | Waiting for your confirmation: job {order} | مستنيين تأكيدكم: شغلانة {order} |

(`msg.remind` is for one job. `msg.remindMany` is only for two or more, so it has no `.one` form: two = «شغلانتين», 3 to 10 = «{n} شغلانات», 11 and more = «{n} شغلانة».)

### 5.3 The dashboard (reuse today's, then new)
**Reused as they are:** `hj.st.sent` «مستني تأكيدهم», `hj.st.received`, `hj.st.working`, `hj.st.ready`, `hj.step.*`,
`hj.log.step.*` (their lines already read right for both the workshop and the team), `hj.late.*`, `hj.cust.after`,
`hj.cust.past`, `hj.custDay`, `hj.d.due`, `hj.col.due`, `hj.col.sent`, `hj.wa`, `hj.sample.add`, `hj.a.open` («افتح»), `hj.loading`, `hj.loadFailed`, `hj.chip.late` («متأخر»), `hj.chip.sent` («مستني تأكيد»), `sh.needs` («محتاج منك دلوقتي») and `sh.needsNone` («مفيش حاجة مستنية قرارك. ✓»; today's «اليوم» words), `hj.out.*`, `hj.onTime`, `hj.avg.*`, `admin.now.late`.

**Changed today's key (ruling 8 g):** `hj.legend` keeps today's sentence about the five steps and drops today's last sentence about red; `hj.legend.colours` follows it on the same line. Words of `hj.legend` from now on: English: The five steps (the small bar): sent → they have it → being made → ready to collect → back with us. Arabic: الخطوات الخمس (الشرط الصغير): اتبعتت ← استلموها ← شغالين ← جاهزة للاستلام ← رجعت عندنا. (The builder checks that nothing else uses `hj.legend`.)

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

### 5.4 The reasons list for «مش هنلحق» (stored as codes; the dashboard and the e-mail show the text in the language of the viewer)
| Code | Key | English | Arabic |
|---|---|---|---|
| more-days | wk.cant.r1 | We need more days | محتاجين أيام زيادة |
| missing | wk.cant.r2 | Something is missing (file, blank or production supplies) | ناقصنا حاجة (ملف أو خامة سادة أو مستلزمات إنتاج) |
| file | wk.cant.r3 | A problem with the file | في مشكلة في الملف |
| machine | wk.cant.r4 | A machine problem | عطل في الماكينة |
| busy | wk.cant.r5 | Too much work at the moment | شغل كتير عندنا دلوقتي |
| other | wk.cant.r6 | Another reason | سبب تاني |

### 5.5 The e-mail to Management
No customer name or phone in it. One e-mail per job: the subject names the most serious cause known (the maker can't make it, then no answer, then the customer's day), the body has one «what» line for each cause known (`mail.alert.what.cantNoDay` when they gave no day), then `mail.alert.days`. One language per e-mail, in the language the site already uses for Management's e-mails (not checked).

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

## 6. Rights

| Who | Sees / does |
|---|---|
| Printer or workshop (link only) | One message's jobs: product, size, colour, quantity, files, agreed day, order number, the note. Three taps, undo 10 minutes, their ready day (never after the agreed day), the sample photo, «مش هنلحق» with reason and day. Never: customer name, phone, address, customer's day, prices, other jobs, other orders, other makers. |
| Operations | Amber, no-news, reminders and follow-ups, today's step buttons for them after a call (logged «من الفريق»); the red job as a pill with «الإدارة اتبلّغت». Sends as today. They do not get the red alert card. |
| Management | Everything above, plus the alert card, the suggestions and «سيبها»; the e-mail. Only Management is alerted. |
| Finance | Nothing new (on-time % in «المطابع والورش» is as today). |
| Warehouse | Nothing new. The workshop's «جاهزة للاستلام» does not change the count or the check; it only shows to Operations as "collect". |

(Design call, not asked: Operations see red as a state so nobody thinks the job is fine; only the alert is Management's.)

## 7. Sample data for the pictures (all made up; one story for both lots)
**Today in the pictures: Tuesday 8 Dec 2026, 10:30 am Cairo.** Names as the dashboard spells them: «أكواب», «نوت بوك»,
«الاثنين». Makers (made up): «مطبعة الأمل» (printer, WhatsApp), «ورشة الندى» (laser workshop, WhatsApp), «مطبعة الشروق
السريع» (e-mail only), «ورشة البدر» (WhatsApp). Customers never named; orders by number only. Customer's days are working
days (never a Friday). No job is past its agreed day today.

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

**Confirmed** = a step past «sent» (ruling 8 a). A sample photo and «مش هنلحق» are news but not steps.

Counts on Tuesday 8 Dec (confirmed = step past «sent»; the tile «لسه ما أكدوش الاستلام» counts jobs whose step is still «sent»: 5, J10, J2, J8, J9, J1): jobs out 10 (J1 to J6, J8 to J11); grey 1 (J10); late to confirm 3 jobs in 2 rows (J2, J8, J9);
red 2 (J1, J5); no news 2 (J11, J3). The workshop-page frames: w01 and w02 are the one-job page of J10 (first open;
then after «استلمت»); w03 is the message of J4, J8, J9; w05 is on «ورشة البدر»'s page (J5): machine problem, Sat 12 Dec.

Suggestions (rule 3.6 step 3: a maker with a job in trouble comes last, with its warning pill and a plain button):
- J1 (أكواب): 1 الأمل (EGP 18 per piece, 5 jobs out: J4, J6, J8, J9, J10; on time 92%; 2.1 days), primary button.
  2 البدر (EGP 21, 2 jobs out; on time 85%; 2.8 days), last, warning «مش هيلحقوا شغلانة تانية (عطل في الماكينة)», plain button.
- J5 (posters): 1 الأمل, primary button. 2 الشروق السريع (1 job out; on time 80%), last, warning «مردّوش على شغلانة تانية»,
  plain button.

## 8. Frames for the UI designer (key screens only; Arabic at 360 first)
| Id | What it shows | Twins |
|---|---|---|
| w01 | The workshop's page, one job, first open (J10 alone): job, agreed day, files, three buttons, small «مش هنلحق». | English twin (w01e) |
| w02 | The same page (J10) after «استلمت»: saved line, undo with minutes left, «شغالين» main, the ready-day picker open under the saved line showing days only on or before the agreed day. | English twin |
| w03 | Several jobs (message of J4, J8, J9): top «استلمنا كله ({n} مستنيين)» as the one primary button, one card expanded with secondary buttons, other rows one line each with order number, product, quantity and state. | English twin |
| w04 | A job that needs a sample (J6): block, buttons off with reason, «ضيفوا صورة أول قطعة», sent and waiting for our look. | English twin |
| w05 | «مش هنلحق» sheet: six reasons, optional day, note that the agreed day doesn't change. | English twin |
| w06 | Closed pages in one frame: back with us, moved (with «لو لسه عندكم حاجة بتاعتنا كلمونا» and the call-us link), cancelled (call-us link), wrong link, no connection (the tap not saved). | English twin |
| w07 | The send panel's WhatsApp message preview with the new link lines (and the e-mail version's top). | none |
| w08 | The job card's side panel (J5, and J10 for the grey state): timeline, each step tagged «من {house}» or «من الفريق», their ready day only if on or before the agreed day, the red lines with the day they gave on its own line, today's step buttons (no new button). | computer twin (side panel beside the list) |
| w09 | «اليوم», Operations' view: today's count tiles, then two new short lists under them: late to confirm, 3 jobs in 2 rows (J2 and the J8/J9 row, heading counts jobs; every row has «افتح»), with the reminder, and no-news (J11, J3) with «اسأل عن الشغلانة» and «افتح»; J10 is grey and not here (only on «عند المطابع والورش»); red rows under «محتاجين الإدارة». | computer twin |
| w10 | «اليوم», Management's view: the red alert cards (J5 as the open card, J1 as a row with «افتح») under «محتاج منك دلوقتي» (no «مفيش حاجة مستنية قرارك»), «محتاجاك», and in «شغل الفريق» the two counted rows «فات معاد التأكيد» (3) and «من غير أخبار» (2), each opening its list. | none |
| w11 | The reminder sheet: the ready text and its two ways (WhatsApp, drawn with readable words; e-mail), the "opened the link at …" line. | none |
| w12 | The alert's "another printer or workshop" suggestions (J1: الأمل first with the primary button, البدر last with its warning pill and plain button; price, jobs out, on-time %, «ابعتها هناك», «سيبها عند…», «كلّمهم», the line `hj.alert.moveNote`). | none |
| w13 | «الإنتاج» («عند المطابع والورش») rows with grey (J10, inside its time), amber and red pills, the three new chips right after «متأخر» and the new legend (`hj.legend.colours`); the grouped row shows «شغلانتين», no total of pieces. | computer twin |
| w14 | The e-mail to Management (J5: the causes «مش هنلحق» and the customer's day in one e-mail, with the agreed day and the customer's day). | none |

Everything else (empty, loading, errors, undo timing, plans, biggest case, English dashboard) stays in words
(section 4). Fourteen frames; the computer twins only for w08, w09 and w13, where a side panel or wider list really
changes the layout.

## 9. Notes for the build file
**Reuse (read in code):** the three steps and their routes (`house-step`, with the sample block `sampleWaits` and
the 409 `jobMoved`), the story `log` with `by`, `HOUSE_STEPS`, `houseDueOf`, the `houseLate`/`houseAfterCustomer`
counts, the wa.me builder and `whatsappDigits`, the `/dl/` link pattern (rate limit, `noindex`, no-store), `/items/:id/printers`
for the suggestions, `businessDaysAfter` (to be adapted: it treats Friday and Saturday as weekend; for makers it must
be Friday only, so a separate helper), `notify.emailTo` and `emailReady` (the site already e-mails Management per
the coordinator), the house record in `house-jobs`.

**New (the build file will say):**
- A **stored random token per send record** (not stateless), so a link can be closed when the job returns, moves,
  or is sent again; the same pattern as the proof token but with an end. One token per message, listing its jobs.
- A public page and its few routes, outside the admin gate: open (logs "opened"), tap, undo (10 minutes), ready
  day, sample photo (small, type and size checked, rate-limited), «مش هنلحق».
- `by` kinds on the log: house, team (a team tap is logged «من الفريق»; no «بعد مكالمة»).
- A clock for amber (deadline, amber, red at 10 am) with Friday-only and 6 pm; computed from the log, not stored.
- The no-news list (last log line that counts), the reminder and follow-up texts, the alert, its one e-mail per job
  (every cause known when sent), the «سيبها» record, the three new chips and the legend on «عند المطابع والورش», and the same pills on the «الإنتاج» queue's cards (pending ruling).
- The page's own words are not in `i18n-admin-*`: public words with the two languages.

**Fault of the live site, outside this design:** today's WhatsApp button is white on green (1.98 : 1); reported only with Management's OK.

**Not checked:** what happens to blanks and production supplies a maker holds when a job is sent to another maker (the slip and stock rules); whether a printer or workshop will get a «kind» field later; Context7 (proxy 403); how the page's own CSP and the site's rate limiter would treat a new public
route; how a "sample not fine" is stored today (the wording `wk.sample.no` assumes a note exists); the per-role
permission of each step route; how `notify.js` addresses Management (language, list of addresses); whether
Arabic digits in the English-language e-mail are wanted; any live walk of the pages with Playwright (nothing is
built yet); that the house's own language preference doesn't exist (so the page defaults to Arabic).
