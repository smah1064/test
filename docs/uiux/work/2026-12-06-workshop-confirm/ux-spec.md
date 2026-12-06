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
- **Amber** («فات معاد التأكيد», "Past time to confirm": it says the time has passed, and differs clearly from grey «مستني تأكيدهم») only once the deadline has passed, from the start of the next working day after the deadline, if no tap yet.
- **Red** at 10 am of the working day after the amber day, if still no tap (Management's answer 45).
- Any tap, or the team tapping for them, clears amber and red at once (red stays if «مش هنلحق» or the customer's
  day is at risk).

| Sent | Deadline to confirm | Amber from | Red at |
|---|---|---|---|
| Thursday 10 Dec, 5 pm | Thursday 6 pm | Saturday morning (Friday doesn't count) | Sunday 10 am |
| Thursday 10 Dec, 7 pm | Saturday 6 pm (Friday skipped) | Sunday morning | Monday 10 am |
| Saturday 12 Dec, 9 am | Saturday 6 pm | Sunday morning | Monday 10 am |

The same rule counts the **no-news days** (a Friday is never a "day without news").

## 3. Journeys

### 3.1 The workshop, one job
1. Gets the WhatsApp message (or e-mail): the job lines as today plus one new line with the link «تأكيد الاستلام
   والمتابعة من هنا (من غير حساب)».
2. Taps the link. The page opens in Arabic (English switch at the top). It shows the job, its agreed day, its files
   as links, and three buttons in order. The page logs "opened" (shown to Operations, does not count as news).
3. Taps «استلمت». A saved line appears; the button becomes ticked; «شغالين» is now the main button. A small
   «غلطة في الزرار؟ رجّع» is there for 10 minutes.
4. Later taps «شغالين». Optional on this tap: «هتبقى جاهزة يوم» with a date picker that offers only days up to the
   agreed day (a later day is not offered; if typed by other means the page says why, and the server refuses).
5. Taps «جاهزة للاستلام». Page says: "Ready to collect ✓, we'll come for it" and nothing else is asked.
6. If they can't make it: «مش هنلحق المعاد» (always at the bottom, small, not red) → sheet with reasons, an optional
   "earliest day you could have it ready", and «بلّغوا إبداع». The agreed day does not move.
7. The way back: closing the page loses nothing; the link opens the same state. Phone Back leaves the page.

### 3.2 Several jobs in one message (answer 41, A)
1. One link for the whole message. The page lists the jobs as cards (order number, product, quantity, agreed day),
   each with its own three buttons and its own state.
2. One extra button at the top: «استلمنا كله», the only primary button on the page while any job waits; each job's own three buttons are secondary (plain) until none waits. It taps «استلمت» on every job still waiting. Jobs already further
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
Sheet: "Why can't you make it?" with five reasons (one tap) and, if «سبب تاني», a short line (200 letters).
Then "Earliest day you could have it ready (optional)" (any future day, it may be after the agreed day because it is
only information). «بلّغوا إبداع». Result on the page: «وصّلنا الكلام وهنرجعلكم.» The job turns red for Management
at once (alert, e-mail) and shows the reason and day on the card.

### 3.5 Operations' day
1. Opens «اليوم»: today it has count tiles only; the jobs past their time to confirm (amber, late ones only) and the no-news list are two new short lists under the tiles. A red job shows as a row under «محتاجين الإدارة» with "Management has been told".
2. On an amber job: «ابعت تذكير على واتساب» (a readable-words button, not today's white on green) opens WhatsApp with the reminder text and the link ready (wa.me); for an
   e-mail-only printer or workshop the same text goes as an e-mail from the site. Operations presses Send in WhatsApp
   themselves, as with a job.
3. After a phone call, «علّمها بدالهم» lets the team tap the step for them; the timeline says it was the team,
   after a call.
4. On a no-news job: «اسأل عن الشغلانة» does the same with the follow-up text.
5. Nothing to do: the card says every job has fresh news.

### 3.6 Management's alert
1. Red appears when: amber had no answer at 10 am of the next working day; «مش هنلحق» was tapped; or the agreed
   day is after the customer's day (today's #123 rule). One e-mail per job, per cause, ever.
2. «اليوم» (Management only) shows a red card at the top, under the heading «محتاج منك دلوقتي»: what happened, the customer's day, the job. «مفيش حاجة مستنية قرارك» does not show while an alert is on the page.
3. The card suggests up to three other printers or workshops that make this product's kind of work (#143), each
   with price, jobs out now, on-time %. «ابعتها هناك» opens today's send panel with that maker chosen; the agreed day
   is typed, never filled in. «سيبها عند {house}» keeps it and records that Management chose to wait.
4. When the job is sent elsewhere the first maker's link stops: their page says it moved.

## 4. States, in words

### 4.1 The workshop's page
| State | What the page shows |
|---|---|
| Loading | "Opening the job…" one line and the ebda3 mark; nothing else. |
| First open, waiting | Job, agreed day, files, state line «مستنيينك تأكدوا», button «استلمت» main; the other two present but quiet. |
| Received tapped | Saved line, state «استلمتوها», «شغالين» main, undo for 10 minutes with the minutes left. |
| Working tapped | Saved line; optional «هتبقى جاهزة يوم» picker (days up to the agreed day only); «جاهزة للاستلام» main. |
| Ready tapped | State «جاهزة للاستلام»; saved line; no more buttons (also «مش هنلحق» goes); undo for 10 minutes. |
| Undo within 10 minutes | Goes one step back, line «رجّعنا الخطوة»; after 10 minutes the undo is gone and the page says "to change it, call us". |
| Sample waiting, photo not sent | Sample block first; «شغالين» and «جاهزة» off with the reason. |
| Sample sent, waiting our check | «الصورة اتبعتت. مستنيين نشوفها.» A second photo may be added. |
| Sample fine / not fine | Block lifts with «الصورة تمام» / our note and «اعملوا أول قطعة تاني». |
| Photo errors | Not a photo, too big after shrinking, no connection: one plain line and «جرّب تاني». |
| «مش هنلحق» sent | «وصّلنا الكلام وهنرجعلكم.» plus the reason and day they gave; the buttons stay (they may still tap «شغالين»). |
| Back with us | «تمام، شكرًا. الشغلانة وصلتنا.» No buttons. |
| Moved to another maker | «الشغلانة اتنقلت لمكان تاني. مفيش حاجة تعملوها هنا.» Nothing else about the job. |
| Order cancelled | «الطلب اتلغى. وقفوا الشغل…» no buttons. |
| Link wrong, expired or revoked | «اللينك ده مبقاش شغال. كلمونا.» with the shop's WhatsApp number from the site's settings; nothing about any job. |
| No connection when tapping | The button goes back to unpressed, a red line «مفيش إنترنت. الضغطة ماتسجلتش. جرّب تاني.»; the tap is never shown as saved when it wasn't. |
| Tapped twice, or two phones | Second tap is answered "already saved" and shows the real state; an old open page is refreshed to the true state with a short line. |
| Date later than allowed | Not offered in the picker; a typed or old value gets «اليوم ده بعد المعاد المتفق عليه ({day})». |
| Several jobs | Cards as in 3.2; «استلمنا كله» is the one primary button, each job's buttons are secondary; the top button shows how many are still waiting; «استلمنا كله» is off when none waits. |
| English | Same page, English words; the switch keeps the state; Arabic is the default (the house's own language is not known). |
| Slow data | Text and buttons first; files are links, no pictures load; the page is as light as the site allows, with no pictures to load and its own lean stylesheet. |

### 4.2 The job card's timeline (side panel in «عند المطابع والورش»)
| State | Shows |
|---|---|
| Every step | The five steps bar as today. Under each step: when and **by whom**: «من الورشة» (a small house mark), «من الفريق» (a small ebda3 mark), or «من الفريق، بعد مكالمة» when the team tapped for them. Both a word and a mark (never colour alone). |
| Opened, no tap | A grey line «{house} فتحوا اللينك {time}» (so Operations knows it reached them). |
| Their date | «هتبقى جاهزة يوم {day}» next to the agreed day; the agreed day keeps its own line. |
| «مش هنلحق» | Red line with the reason and the day they gave; «الإدارة اتبلّغت». |
| Undo | «{house} رجّعوا الخطوة». |
| Sample photo from them | «{house} بعتوا صورة أول قطعة» with the photo and today's «سليمة / لأ» check. |
| Link ended | Line when the job came back or moved: «اللينك اتقفل». |
| Team can tap | A quiet «علّمها بدالهم بعد مكالمة» under the steps, asking one confirm. |

### 4.3 «اليوم» and «الإنتاج» («عند المطابع والورش»)
| State | Shows |
|---|---|
| Grey (inside the time to confirm) | Grey pill «مستني تأكيدهم» (today's words), the maker and the sent time; no reminder button yet. Today's board shows it amber; this changes that. |
| Late to confirm, amber (only Operations and Management; only once the time to confirm has passed) | Amber pill «فات معاد التأكيد» (clock mark and word), the maker, the sent time, the reminder button. Jobs of the same message are one row, "{n} jobs", with the reminder button (one reminder for the message) and «افتح»: «افتح» opens «عند المطابع والورش» filtered to that message, each job its own row (today's side panel holds one job, so the grouped row cannot open one card). |
| Red | Red pill and the reason: «مردّوش لحد دلوقتي» / «قالوا مش هيلحقوا» / «معاد العميل في خطر». Operations see «الإدارة اتبلّغت»; Management see the alert card (4.5). |
| «اليوم» lists, Operations | «اليوم» has count tiles only today. Under the tiles come two new short lists: late-to-confirm jobs (heading `hj.today.amber.*`) and «من غير أخبار». **The late list holds late (amber) jobs only; a grey job is not in it and not in its count.** The heading counts **jobs**, not rows: J2 and the J8/J9 message are 3 jobs (shown as 2 rows). A grey job shows only on «عند المطابع والورش» and «الإنتاج». Red jobs sit as rows under their own heading «محتاجين الإدارة» (`hj.needsMgmt`). |
| «اليوم», Management | Not the full list. The alerts «محتاجاك» sit under «محتاج منك دلوقتي» (nothing under «مفيش حاجة مستنية قرارك» while one is there). Late-to-confirm and no-news are two counted rows in «شغل الفريق» (today's pattern there), each opening its list: `hj.mgr.late`, `hj.mgr.nonews`. |
| Empty amber | The line is not shown (no "0" noise). |
| «الإنتاج» tab | Same pills on the rows (grey inside the time, amber after, red as decided); filter chips «فات معاد التأكيد ({n})» (`hj.chip.pastConfirm`) and «محتاجين الإدارة» (`hj.needsMgmt`); the grey state keeps today's chip «مستني تأكيد». |
| Loading / error | «بنجيب الشغلانات…» / «الشغلانات ماجتش. جرّب تاني.» |
| Nothing allowed | A role without production sees none of it (as today). |
| Biggest case | 60 jobs out at once, 15 amber: the card shows the 5 oldest, then «شوف الباقي ({n})»; amber of one message is one row. |

### 4.4 The no-news list («اليوم»)
- **Full:** each row: maker, order and product, «آخر خبر من {n} يوم» (working days; Friday not counted), what the last
  news was (sent, received, working, a note, a photo), the agreed day, one button «اسأل عن الشغلانة». Sorted: agreed
  day nearest first; a job already «شغالين» with its agreed day far off lower down. Jobs already amber or red are
  not repeated here (they have their own card). Shows 5, then «شوف الباقي».
- **Empty:** «كل الشغلانات ليها أخبار جديدة ✓».
- **What counts as news:** the send, a tap by them or by the team, a note, a photo. Opening the page does not.
- **Loading/error:** as 4.3.

### 4.5 Management's alert
- **Card (top of «اليوم», Management only):** red edge and word "needs you"; title by cause; the job (maker, order
  number, product, quantity); the agreed day and the customer's day; for «مش هنلحق»: the reason and their earliest
  day; then «انقلها لمطبعة أو ورشة تانية»: up to three suggestions (name, price per piece if their list has one,
  jobs out, on-time %, how many days on average). Buttons: «ابعتها هناك» per suggestion, «سيبها عند {house}»,
  «كلّمهم» (WhatsApp).
- **No other maker for the product:** «مفيش مطبعة أو ورشة تانية للمنتج ده. ضيف واحدة من «المطابع والورش».»
- **After «سيبها»:** the card goes quiet (a record of who and when), and comes back only if a new cause appears.
- **After sending elsewhere:** the card closes, the old link stops, the timeline says "moved".
- **E-mail to Management:** subject and body in section 5.5. Sent once per job per cause, to the Management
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
| wk.cant.send | Tell ebda3 | بلّغوا إبداع |
| wk.cant.note | This doesn't change the agreed day. Management will get back to you. | ده مش بيغيّر المعاد المتفق عليه. الإدارة هترجعلكم. |
| wk.cant.done | We've got it and will get back to you. | وصّلنا الكلام وهنرجعلكم. |
| wk.jobs.one | 1 job | شغلانة واحدة |
| wk.jobs.two | 2 jobs | شغلانتين |
| wk.jobs.few | {n} jobs | {n} شغلانات |
| wk.jobs.many | {n} jobs | {n} شغلانة |
| wk.moreJobs | Show the other jobs | شوفوا باقي الشغلانات |
| wk.done | Done, thank you. This job is back with us. | تمام، شكرًا. الشغلانة وصلتنا. |
| wk.moved | This job was moved. Nothing to do here. | الشغلانة اتنقلت لمكان تاني. مفيش حاجة تعملوها هنا. |
| wk.cancelled | The order was cancelled. Please stop the work and keep our things until we collect them. | الطلب اتلغى. وقفوا الشغل وسيبوا حاجتنا لحد ما نستلمها. |
| wk.expired | This link doesn't work any more. Please call us. | اللينك ده مبقاش شغال. كلمونا. |
| wk.callUs | Call or WhatsApp us | كلمونا أو ابعتوا واتساب |
| wk.offline | No connection. Your tap wasn't saved. Try again. | مفيش إنترنت. الضغطة ماتسجلتش. جرّبوا تاني. |
| wk.retry | Try again | جرّبوا تاني |

### 5.2 Texts sent to the printer or workshop (wa.me, or e-mail)
| Key | English | Arabic |
|---|---|---|
| msg.link | Confirm and follow this job here (no account needed): {url} | تأكيد الاستلام والمتابعة من هنا (من غير حساب): {url} |
| msg.linkAsk | Please tap “Received” as soon as it reaches you. | من فضلكم دوسوا «استلمت» أول ما توصلكم. |
| msg.remind | Hello {house}, we are still waiting for you to confirm job {order}: {product}. Please tap “Received” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على شغلانة {order}: {product}. دوسوا «استلمت» من هنا: {url} شكرًا. |
| msg.remindMany | Hello {house}, we are still waiting for you to confirm {n} jobs. Please tap “We received all” here: {url} Thank you. | أهلًا {house}، لسه مستنيين تأكيدكم على {n} شغلانات. دوسوا «استلمنا كله» من هنا: {url} شكرًا. |
| msg.followup | Hello {house}, our last news about job {order}: {product} was on {day}. Could you update us here: {url} Thank you. | أهلًا {house}، آخر خبر عندنا عن شغلانة {order}: {product} كان يوم {day}. ممكن تحدّثونا من هنا: {url} شكرًا. |
| msg.remindSubject | Waiting for your confirmation: job {order} | مستنيين تأكيدكم: شغلانة {order} |

(The Arabic remind for several jobs uses the plural form of «شغلانة»: two = «شغلانتين», 3 to 10 = «{n} شغلانات»,
11 and more = «{n} شغلانة»; keys `msg.remindMany.one/two/few/many`.)

### 5.3 The dashboard (reuse today's, then new)
**Reused as they are:** `hj.st.sent` «مستني تأكيدهم», `hj.st.received`, `hj.st.working`, `hj.st.ready`, `hj.step.*`,
`hj.log.step.*` (their lines already read right for both the workshop and the team), `hj.late.*`, `hj.cust.after`,
`hj.cust.past`, `hj.custDay`, `hj.due`/`hj.d.due`, `hj.wa`, `hj.out.*`, `hj.onTime`, `hj.avg.*`, `admin.now.late`.

| Key | English | Arabic |
|---|---|---|
| hj.amber | Past time to confirm | فات معاد التأكيد |
| hj.chip.pastConfirm | Past time to confirm ({n}) | فات معاد التأكيد ({n}) |
| hj.remind.title | The time to confirm has passed: send a reminder | معاد التأكيد فات: ابعت تذكير |
| hj.needsMgmt | Needs Management | محتاجين الإدارة |
| hj.mgr.late | Past time to confirm | فات معاد التأكيد |
| hj.mgr.nonews | No news | من غير أخبار |
| hj.grouped.open | Open | افتح |
| hj.red.noAnswer | No answer from them yet | مردّوش لحد دلوقتي |
| hj.red.cant | They can't make it in time | قالوا مش هيلحقوا |
| hj.red.customer | The customer's day is at risk | معاد العميل في خطر |
| hj.mgmtTold | Management has been told | الإدارة اتبلّغت |
| hj.remind.wa | Remind on WhatsApp | ابعت تذكير على واتساب |
| hj.remind.email | Remind by e-mail | ابعت تذكير بالإيميل |
| hj.remind.sent | Reminder opened ✓ | التذكير اتفتح ✓ |
| hj.remind.fail | The reminder wasn't sent. Try again. | التذكير ماتبعتش. جرّب تاني. |
| hj.followup | Ask about the job | اسأل عن الشغلانة |
| hj.tapFor | Mark it for them after a call | علّمها بدالهم بعد مكالمة |
| hj.tapFor.ask | Mark “{step}” for {house}? | تعلّم «{step}» لـ{house}؟ |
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
| hj.alert.suggest | Move it to another printer or workshop that makes this | انقلها لمطبعة أو ورشة تانية بتعمل المنتج ده |
| hj.alert.sendThere | Send it there | ابعتها هناك |
| hj.alert.keep | Keep it with {house} | سيبها عند {house} |
| hj.alert.kept | Kept with {house} (by {who}) | اتسابت عند {house} (بواسطة {who}) |
| hj.alert.none | No other printer or workshop makes this. Add one in “Printers & workshops”. | مفيش مطبعة أو ورشة تانية للمنتج ده. ضيف واحدة من «المطابع والورش». |
| hj.alert.emailOff | E-mail is off, so this card is the only alert. | الإيميل مقفول، فالكارت ده هو التنبيه الوحيد. |
| hj.log.byHouse | {text} (by {house}) | {text} (من {house}) |
| hj.log.byTeam | {text} (by the team) | {text} (من الفريق) |
| hj.log.byTeamCall | {text} (by {who}, after a call) | {text} ({who}، بعد مكالمة) |
| hj.log.opened | {house} opened the link | {house} فتحوا اللينك |
| hj.log.theirDay | {house} expect it ready {day} | {house} متوقعين تبقى جاهزة يوم {day} |
| hj.log.cant | {house} said they won't make it in time: {reason} | {house} قالوا مش هيلحقوا المعاد: {reason} |
| hj.log.undo | {house} went back one step | {house} رجّعوا الخطوة |
| hj.log.samplePhoto | {house} sent a photo of the first piece | {house} بعتوا صورة أول قطعة |
| hj.log.reminded | Reminder sent to {house} by {channel} | التذكير اتبعت لـ{house} على {channel} |
| hj.log.linkEnded | The link was closed | اللينك اتقفل |

### 5.4 The reasons list for «مش هنلحق» (stored as codes `more-days`, `missing`, `file`, `machine`, `busy`, `other`)
Same six texts as `wk.cant.r1` to `wk.cant.r6`; the dashboard shows the text in the language of the viewer.

### 5.5 The e-mail to Management
No customer name or phone in it. One language per e-mail, in the language the site already uses for Management's e-mails (not checked).

| Key | English | Arabic |
|---|---|---|
| mail.alert.subject.noAnswer | Job {order} needs you: no answer from {house} | شغلانة {order} محتاجاك: {house} مردّوش |
| mail.alert.subject.cant | Job {order} needs you: {house} can't make it in time | شغلانة {order} محتاجاك: {house} مش هيلحقوا |
| mail.alert.subject.customer | Job {order} needs you: the customer's day is at risk | شغلانة {order} محتاجاك: معاد العميل في خطر |
| mail.alert.hello | Hello, | أهلًا، |
| mail.alert.what.noAnswer | {product}, {qty} pieces, was sent to {house} on {day} and nobody has confirmed it, even after the extra day. | {product}، {qty} قطعة، اتبعتت لـ{house} يوم {day} ومحدش أكّد، حتى بعد اليوم الزيادة. |
| mail.alert.what.cant | {house} tapped “We won't make it in time” for {product}. Reason: {reason}. Their earliest day: {theirDay}. | {house} داسوا «مش هنلحق المعاد» على {product}. السبب: {reason}. أقرب يوم عندهم: {theirDay}. |
| mail.alert.what.customer | The agreed day with {house} ({day}) is after the customer's day ({custDay}). | المعاد مع {house} ({day}) بعد معاد العميل ({custDay}). |
| mail.alert.suggest | Another printer or workshop that makes this: {names}. | مطبعة أو ورشة تانية بتعمل ده: {names}. |
| mail.alert.button | Open the job | افتح الشغلانة |
| mail.alert.once | You get this once for this job. | الرسالة دي بتوصلك مرة واحدة للشغلانة دي. |

## 6. Rights

| Who | Sees / does |
|---|---|
| Printer or workshop (link only) | One message's jobs: product, size, colour, quantity, files, agreed day, order number, the note. Three taps, undo 10 minutes, their ready day (never after the agreed day), the sample photo, «مش هنلحق» with reason and day. Never: customer name, phone, address, customer's day, prices, other jobs, other orders, other makers. |
| Operations | Amber, no-news, reminders and follow-ups, «علّمها بدالهم»; the red job as a pill with «الإدارة اتبلّغت». Sends as today. They do not get the red alert card. |
| Management | Everything above, plus the alert card, the suggestions and «سيبها»; the e-mail. Only Management is alerted. |
| Finance | Nothing new (on-time % in «المطابع والورش» is as today). |
| Warehouse | Nothing new. The workshop's «جاهزة للاستلام» does not change the count or the check; it only shows to Operations as "collect". |

(Design call, not asked: Operations see red as a state so nobody thinks the job is fine; only the alert is Management's.)

## 7. Sample data for the pictures (all made up)
**Today in the pictures: Tuesday 8 Dec 2026, 10:30 am Cairo.** Makers (made up): «مطبعة الأمل» (printer,
WhatsApp), «ورشة الندى» (laser workshop, WhatsApp), «مطبعة الشروق السريع» (e-mail only), «ورشة البدر»
(WhatsApp). Customers never named; orders by number only.

| Job | Maker | Order, product, quantity | Sent | Last news | Agreed day, customer's day | True today |
|---|---|---|---|---|---|---|
| J1 | الشروق السريع (e-mail) | POD-1042, mugs, 24 | Sun 6 Dec, 2 pm | none | Wed 9 Dec, Fri 11 Dec | **Red, no answer** (red since 10 am) |
| J10 | الأمل | POD-1047, mugs, 6 | Tue 8 Dec, 9:30 am | none | Thu 10 Dec | **Grey** (inside its time until 6 pm) |
| J2 | الندى | POD-1044, wooden coasters, 12 | Mon 7 Dec, 4 pm | none | Thu 10 Dec, Sun 13 Dec | **Late to confirm (amber)** (red Wed 10 am) |
| J8, J9 | الأمل, one message with J4 | POD-1045 stickers 200; POD-1046 keyrings 50 | Mon 7 Dec, 11 am | none | Mon 14 Dec | **Late to confirm (amber), one row «٢ شغلانة»** |
| J4 | الأمل (same message) | POD-1043, notebooks, 30 | Mon 7 Dec, 11 am | «شغالين» Mon 3 pm | Mon 14 Dec | Fine; **no news 1 day** (lower in the list) |
| J3 | الندى | POD-1040, business cards, 500 | Wed 2 Dec | «شغالين» Thu 3 Dec | Thu 10 Dec, Sun 13 Dec | **No news 3 days** (Friday not counted) |
| J5 | البدر | POD-1039, posters, 10 | Sun 6 Dec | «مش هنلحق» Tue 8 Dec 8:40 am; reason: machine problem; their day Sat 12 Dec | Thu 10 Dec, Fri 11 Dec | **Red, can't make it** and customer's day at risk |
| J6 | الأمل | POD-1038, mugs with a sample, 40 | Mon 7 Dec | photo sent Mon 5 pm, not judged | Wed 9 Dec | Sample waiting our check (for the sample frames) |

Suggestions for J1 (mugs): الأمل (EGP 18 per piece, 5 jobs out: J4, J6, J8, J9, J10, on time 92%, 2.1 days) and البدر (EGP 21, 1 job out,
on time 85%, 2.8 days). For J5 (posters): الأمل and الشروق السريع. The timeline frame uses J5 with a team tap
"after a call" on an earlier step.

## 8. Frames for the UI designer (key screens only; Arabic at 360 first)
| Id | What it shows | Twins |
|---|---|---|
| w01 | The workshop's page, one job, first open (J4 alone): job, agreed day, files, three buttons, small «مش هنلحق». | English twin (w01e) |
| w02 | The same page after «استلمت»: saved line, undo with minutes left, «شغالين» main, the ready-day picker open showing days only up to the agreed day. | English twin |
| w03 | Several jobs (message of J4, J8, J9): top «استلمنا كله» as the one primary button, one card expanded with secondary buttons, others one line. | English twin |
| w04 | A job that needs a sample (J6): block, buttons off with reason, «ضيفوا صورة أول قطعة», sent and waiting for our look. | English twin |
| w05 | «مش هنلحق» sheet: six reasons, optional day, note that the agreed day doesn't change. | English twin |
| w06 | Closed pages in one frame: back with us, moved, cancelled, wrong link, no connection (the tap not saved). | English twin |
| w07 | The send panel's WhatsApp message preview with the new link lines (and the e-mail version's top). | none |
| w08 | The job card's side panel (J5, and J10 for the grey state): timeline, each step marked from the workshop / the team / the team after a call, their date, the red line, «علّمها بدالهم». | computer twin (side panel beside the list) |
| w09 | «اليوم», Operations' view: today's count tiles, then two new short lists under them: late to confirm, 3 jobs in 2 rows (J2 and the J8/J9 row, heading counts jobs) with the reminder and «افتح», and no-news (J3, J4) with «اسأل عن الشغلانة»; J10 is grey and not here (only on «عند المطابع والورش»); red rows under «محتاجين الإدارة». | computer twin |
| w10 | «اليوم», Management's view: the red alert cards (J5, J1) under «محتاج منك دلوقتي» (no «مفيش حاجة مستنية قرارك»), and in «شغل الفريق» the two counted rows «فات معاد التأكيد» (3) and «من غير أخبار» (2). | none |
| w11 | The reminder sheet: the ready text and its two ways (WhatsApp, drawn with readable words; e-mail), the "opened the link at …" line. | none |
| w12 | The alert's "another printer or workshop" suggestions (J1: two makers with price, jobs out, on-time %, «ابعتها هناك», «سيبها عند…»). | none |
| w13 | «الإنتاج» («عند المطابع والورش») rows with grey (J10, inside its time), amber and red pills and the two new chips. | computer twin |
| w14 | The e-mail to Management (J1, no answer). | none |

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
- `by` kinds on the log: house, team, team after a call.
- A clock for amber (deadline, amber, red at 10 am) with Friday-only and 6 pm; computed from the log, not stored.
- The no-news list (last log line that counts), the reminder and follow-up texts, the alert, its one e-mail per job
  per cause, the «سيبها» record.
- The page's own words are not in `i18n-admin-*`: public words with the two languages.

**Fault of the live site, outside this design:** today's WhatsApp button is white on green (1.98 : 1); reported only with Management's OK.

**Not checked:** Context7 (proxy 403); how the page's own CSP and the site's rate limiter would treat a new public
route; how a "sample not fine" is stored today (the wording `wk.sample.no` assumes a note exists); the per-role
permission of each step route; how `notify.js` addresses Management (language, list of addresses); whether
Arabic digits in the English-language e-mail are wanted; any live walk of the pages with Playwright (nothing is
built yet); that the house's own language preference doesn't exist (so the page defaults to Arabic).
