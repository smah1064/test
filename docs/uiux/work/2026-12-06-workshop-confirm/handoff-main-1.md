# Build file 1 of 2 for the main chat: the workshop's page and the message (#353)

**For:** the main chat (account 1). **Its pair:** `handoff-main-2.md` (the dashboard, the alert and the e-mail).
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-workshop-confirm/` (the long version is
`ux-spec.md`; the rulings are `rulings.md`; Management's answers are `owner-answers.md`).
**Pictures:** under `img/` in that folder, named below by their full path. Only the pictures this file names are current.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 1. What this is

A public page for a printer or workshop («المطبعة / الورشة»), opened from the link in the WhatsApp message or e-mail we
send with a job. No account, no app. It shows only what they need to make the job, and lets them tap «استلمت»,
«شغالين», «جاهزة للاستلام» or «مش هنلحق المعاد» themselves, so the job's story on our dashboard moves without a phone
call. The message we send gets three new lines with the link. It is for phones first (slow data, Arabic first,
English switch). **It is built switched off until it is tested on real phones**: one switch, off in production; with it
off, no link line in any message and no public page.

## 2. Management's approval

**Management approved this design on 6 Dec 2026 at 04:40 Cairo time.** Asked the sheet's four questions (47: is this the design; 48: a job just sent is grey, amber only after the time to confirm has passed; 49: report the arrows fault of today's «اليوم»; 50: send this build file to the main chat on #353), each with our recommendation "yes", his words: **"Yes for all"**. The sheet he saw: `sheet-part1.png` to `sheet-part7.png` in the task folder.

His earlier answers, from `owner-answers.md` (6 Dec 2026):

- **03:11 Cairo time, question 36** (shall I start #353 now?): "Yes". Study and questions first, the drawing after his answers.
- **03:23 Cairo time, questions 37 to 45.** His words: **"For ur questions, do all ur recommended excepf 37. For workshops only friday doesnt count."**
  - **37, changed by him:** for printers and workshops only Friday does not count; Saturday is a working day. The hour was not changed: the working day ends at 6 pm Cairo time (our reading of his answer; he can correct it).
  - **38, yes:** the page shows only what they need to make the job (product, size, colour, quantity, files, the agreed day, the order number); no customer name, phone, address or day, and no prices.
  - **39, yes:** «جاهزة للاستلام» changes nothing in our receiving and check; it tells Operations to collect.
  - **40, B:** «مش هنلحق» asks a short reason and, if they want, the earliest day they can make it, as information only; the agreed day does not move until the team changes it.
  - **41, A:** several jobs in one message: one page listing them, each with its own buttons.
  - **42, B:** red on the dashboard plus one e-mail to Management per job (file 2).
  - **43, yes:** the link works until the job is back with us, stops if the job moves to another printer or workshop, never moves the agreed day, and every tap is logged.
  - **44, yes:** where we asked for a sample, they may upload the first piece's photo; our team still judges it.
  - **45, yes:** amber turns red after one more working day with no answer, at 10 am (file 2).
- **47 to 50, yes** (04:40 Cairo time, "Yes for all"): this is the design; grey for a job just sent; the arrows fault is reported as #368; this file is sent with his OK. Each yes covers only its own thing.

## 3. The design, screen by screen

Pictures are Arabic at 360 px with an English twin for w01 to w06; w07 is Arabic only. Every picture was checked in
Chromium at 360 px (no sideways scroll, targets 44 px or more, text 12 px or more, contrast 4.5 : 1 or more except off
buttons, one main button at a time). **Frame ids are ours; the screens are what matters.**

**The page's shell (all screens).** The header has only the brand mark and the language switch (`wk.lang`), no shop
menu, cart or search, no footer. One `.card` for a job. The page opens in Arabic (the house's own language is not
known); the switch keeps the state. Text and buttons first; files are links; **no picture loads**. Phone Back leaves
the page, except while the «مش هنلحق» sheet is open: then it closes the sheet only.

### S1. One job, first open (w01)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w01-ar-360.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w01-en-360.png`

Shows: greeting `wk.hello` and `wk.intro`; the job card: order number, product, quantity (with one line per size or
colour under the total, `wk.sizeLine`), kind of work, the **agreed day on its own line** (16 px bold, not red or amber),
the files as link rows (name, format, size; nothing loads before a tap), the note from ebda3 if there is one; the state
line `wk.state.sent`; the three-step line (received, working, ready); then three full-width buttons, 52 px, in this
order: «استلمت» (the main one), «شغالين», «جاهزة للاستلام» (plain); under them «مش هنلحق المعاد» as a small underlined
text button, 44 px high, centred, **not red**. Here the job details sit **above** the buttons (what they check first).

Not drawn:
- Loading: the brand mark and `wk.loading`, nothing else.
- An empty `aria-live="polite"` line, filled by the first saved, error or "already saved" line.
- A work-plan job (a job in step 2 of 3): the card names `wk.stage` and says `wk.stagePrev`. A job in a later step has no link until the step before it is checked (it is not sent until then).
- English: same page, English words (twin pictures exist).

### S2. After «استلمت» (w02)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w02-ar-360-1.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w02-ar-360-2.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w02-ar-360-3.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w02-en-360-1.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w02-en-360-2.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w02-en-360-3.png`

Shows: picture 1: the saved line `wk.saved.received` (green note); the «استلمت» button stays full size, ticked, green,
`aria-pressed="true"` (not `disabled`); «شغالين» is now the main button; the undo link `wk.undo` with the minutes left
(`wk.undoLeft.*`); under the saved line the optional ready-day field (`wk.date.label`, `wk.date.optional`, the phone's own
date field, button `wk.date.save`). Picture 2: the day saved (`wk.date.saved`). Picture 3: a day after the agreed day is
refused with `wk.date.late` in a red note. From here on the job's details sit **under** the buttons, on purpose (the next
step and the undo stay in the thumb's reach).

Not drawn:
- «شغالين» tapped: saved line `wk.saved.working`; «جاهزة للاستلام» becomes the main button.
- «جاهزة للاستلام» tapped: state `wk.state.ready`, `wk.saved.ready`; no more buttons (also «مش هنلحق» goes); undo for 10 minutes.
- Undo: one step back, line `wk.undone`; after 10 minutes the undo is gone and the page says `wk.undoLate`.
- Tapped twice, or on two phones: the second tap answers `wk.already` and shows the real state; an old open page is refreshed to the true state with `wk.refreshed`.
- A tap out of order (for example «شغالين» before «استلمت»): allowed, saved as the step tapped; the earlier step shows as not tapped.
- No connection when tapping: the button goes back to unpressed, a red line `wk.offline` with `wk.retry`; a tap is never shown as saved when it was not.
- The date field: min = today, max = the agreed day; if the agreed day has already passed the field is not offered at all. A typed or old later value gets `wk.date.late`; the server refuses it too. It shows the phone's own date format.

### S3. Several jobs in one message (w03)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w03-ar-360.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w03-en-360.png`

Shows: the heading with the count (`wk.jobs.*`); **one** main button at the top, `wk.btn.allN` («استلمنا كله ({n} مستنيين)»),
which taps «استلمت» on every job still waiting and leaves jobs already further on as they are; below it one card per
job. One card is open at a time on a phone: its three buttons are **plain** (the top button is the only main one while
any job waits); the other jobs are closed one-line rows that show «رقم الطلب» (`wk.order`) and the order number, the
product, the quantity and the state, with a chevron (`aria-expanded`), so two jobs of one product can be told apart.

Not drawn:
- Nobody waiting: `wk.btn.all` is off and each job's buttons are the normal ones again.
- A job that moved or was cancelled in the message: a greyed row with its one line (`wk.moved`, `wk.cancelled`) and no buttons; the other jobs stay live.
- More jobs than fit: `wk.moreJobs`.
- Each job has its own state, undo and ready day.

### S4. A job that needs a sample (w04)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w04-ar-360-1.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w04-ar-360-2.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w04-ar-360-3.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w04-en-360-1.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w04-en-360-2.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w04-en-360-3.png`

Shows: picture 1: a warning block first (`wk.sample.ask`), then the main button `wk.sample.btn` (one photo; phone camera
or gallery; the photo is made small before it is sent), then the three buttons **off** with the reason under them
(`wk.sample.off`, real text, not a tooltip). Picture 2: `wk.sample.sent`, the file name and a 96 px thumbnail made from
the phone's own file; a second photo may be added. Picture 3: our team found it fine: the block lifts with
`wk.sample.fine` and the buttons work.

Not drawn:
- Our team found it not fine: `wk.sample.no` and our note; the button `wk.sample.btn` is offered again.
- A file that is not a photo: `wk.photo.bad`. The photo could not be sent (too big after shrinking, no connection): `wk.photo.fail` with `wk.retry`.
- The server refuses a sample photo that is not an image or is too large, and rate-limits the route.

### S5. «مش هنلحق المعاد» (w05)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w05-ar-360-1.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w05-ar-360-2.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w05-en-360-1.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w05-en-360-2.png`

Shows: a centred sheet (`dialog`), scrolls inside: the title `wk.cant.title`; six reasons, one tap each, 44 px rows
(`wk.cant.r1` to `wk.cant.r6`); for «سبب تاني» a text line (`wk.cant.other`, 200 letters); the optional earliest day
(`wk.cant.day`: any future day, even after the agreed day, because it is information only); the note `wk.cant.note`;
«بلّغوا إبداع» (main) and «إلغاء» (`wk.cancel`, the page's own key) plain, plus the ×. **Nothing red**: the page must not blame.
Picture 1: a reason and a day chosen, send on. Picture 2: «سبب تاني» chosen with no words yet: send off, `wk.cant.needOther` under it.

Not drawn: no reason chosen yet (send off, `wk.cant.needReason`); the sheet closing with phone Back (closes the sheet only).
After sending: the page shows `wk.cant.done` plus the reason and the day they gave; the buttons stay (they may still tap
«شغالين»). On our side the job turns red for Management at once (file 2).

### S6. Closed pages (w06)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w06-ar-360.png`, `docs/uiux/work/2026-12-06-workshop-confirm/img/w06-en-360.png`

Shows five small pages in one picture, one line each, no buttons except where said: back with us (`wk.done`); moved
(`wk.moved` and `wk.moved.hold`, with the call-us link `wk.callUs`); cancelled (`wk.cancelled` and the call-us link);
a wrong, expired or revoked link (`wk.expired` with the shop's WhatsApp number from the site's settings, a `wa.me`
button, **nothing about any job**); no connection (`wk.offline`, the tap not saved).

### S7. The message and the send panel's preview (w07)
Pictures: `docs/uiux/work/2026-12-06-workshop-confirm/img/w07-ar-360.png`

Shows today's WhatsApp text (made by `src/dispatch.js`) with the three new lines in place: **after today's line about
the download links (the expiry line stays under the files), a blank line, then `msg.link`, `msg.linkAsk`,
`msg.linkEnds`, then today's thanks.** So the expiry date cannot be read as the new link's end. The send panel has no
text preview today: the preview is a new block (neutral note, `white-space: pre-line`, `dir="auto"`, the link in an
LTR isolate, underlined) and the top of the e-mail version beneath it. **The red edge beside the two link lines in the
picture is a mark for the picture, not part of the screen.** The same lines go in the e-mail. A message for several
jobs carries one link. The reminder and follow-up texts (`msg.remind`, `msg.remindMany`, `msg.followup`) are in file 2.

## 4. The rules (each can be tested)

1. **One link per message**, a stored random token per send record (not stateless) so it can be closed. The page lists the message's jobs. The link's text is short (see open point 1).
2. **The link's life.** It works until the job is back with us. It stops when the job moves to another printer or workshop (the first trip is kept as moved), when the job is sent again, and when it comes back or the order is cancelled. **A reminder or a follow-up (`msg.remind*`, `msg.followup`) carries the same live link and does not stop it; only a new send does.** a stopped link still opens and says why (`wk.done`, `wk.moved`, `wk.cancelled`) and takes no tap. An unknown or revoked token shows `wk.expired` and nothing else.
3. **Every tap is logged** on the job's story: who (the house), which step, when. **Opening the page is logged too** («{house} فتحوا اللينك») and shown to Operations, but it is **not news** and moves nothing.
4. **Undo for 10 minutes.** A tap can be taken one step back for 10 minutes; the server enforces the time, and the story logs «رجّعوا الخطوة». After that the page says to call us. An undone «استلمت» puts the job back to «مستنيينكم تأكدوا» and its time to confirm runs as before (no new time); the job counts as not confirmed again.
5. **The ready day is never after the agreed day.** The field offers only days from today to the agreed day; the server refuses a later one (`wk.date.late`). It is the maker's own ready day and shows on the story as their day (file 2). The day given with «مش هنلحق» is a different thing: information only, may be after the agreed day, shown on its own line, **never moves the agreed day**.
6. **«جاهزة للاستلام» changes nothing in our receiving and checking.** No count, no check, no stock changes; Operations see it as a job to collect (today's «جاهزة، مستنية حد يستلمها»). A job at ready leaves the late and no-news lists.
7. **Taps are the steps of today's `house-step`** (the three steps and their routes): out of order is allowed and saved as the step tapped; a tap on a moved job is refused (today's `jobMoved`); a tap that is already saved is answered `wk.already`.
8. **A sample.** Only where we asked. «شغالين» and «جاهزة للاستلام» stay off until our team judges the photo fine (today's `sampleWaits`). One photo, made small on the phone, type and size checked on the server, rate-limited. Our team still judges it; the dashboard keeps today's «العينة» word, the page says «صورة أول قطعة».
9. **«مش هنلحق».** A reason is required (stored as a code: `more-days`, `missing`, `file`, `machine`, `busy`, `other`); «سبب تاني» also needs words (200 letters); the day is optional (any future day). It turns the job red for Management at once and logs one event (file 2). The buttons stay.
10. **«استلمنا كله»** taps «استلمت» on every job in the message still waiting; others untouched. It is the only main button while any job waits.
11. **A tap by our team** (today's step buttons on the job card) shows on the page as that step, logged «من الفريق» on our side; the page's own state follows the real state when it is opened again.
12. **Moving a job** is today's own send: the first printer or workshop's trip is kept as moved and its link stops; the site tells them nothing.
13. **Message lines** as in S7. For a printer or workshop only; the e-mail version has the same lines. The link is closed with the job.
14. **Safe page:** `noindex`, `no-referrer`, no-store, rate limit, as today's `/dl/` links; the page and its taps are outside the staff gate.
15. **The page's words** are public words in the page's own two-language file, not in the `i18n-admin-*` files.

## 5. Rights

| Who | Sees / does |
|---|---|
| Printer or workshop (link only, no account) | One message's jobs: product, size, colour, quantity, files, agreed day, order number, the note. The three taps, undo 10 minutes, their ready day (never after the agreed day), the sample photo, «مش هنلحق» with reason and day. **Never:** customer name, phone, address, customer's day, prices, other jobs, other orders, other makers. |
| Operations | Send as today; see the preview (S7); see that the link was opened and each tap «من {house}» on the job card (file 2). |
| Management | As Operations. The alert card and the e-mail are Management's only (file 2). |
| Finance, Warehouse | Nothing new. The workshop's «جاهزة للاستلام» does not change their counts or the check. |

## 6. The words

Counted words come in four forms (`.one`, `.two`, `.few`, `.many`); Arabic numbers through `POD.num`, days through `POD.day`.
Copied from `ux-spec.md` 5.1, 5.2 and 5.4, not retyped. 88 keys in 5.1 and 5.2 together; none clashes with a key of today (grepped in `public/js/i18n*.js` and `src/i18n.js`).

### 6.1 The workshop's page (`wk.*`)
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

### 6.2 Texts sent to the printer or workshop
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

### 6.3 The reasons for «مش هنلحق» (5.4: codes stored; the dashboard and the e-mail show the text in the viewer's language)
| Code | Key | English | Arabic |
|---|---|---|---|
| more-days | wk.cant.r1 | We need more days | محتاجين أيام زيادة |
| missing | wk.cant.r2 | Something is missing (file, blank or production supplies) | ناقصنا حاجة (ملف أو خامة سادة أو مستلزمات إنتاج) |
| file | wk.cant.r3 | A problem with the file | في مشكلة في الملف |
| machine | wk.cant.r4 | A machine problem | عطل في الماكينة |
| busy | wk.cant.r5 | Too much work at the moment | شغل كتير عندنا دلوقتي |
| other | wk.cant.r6 | Another reason | سبب تاني |

### 6.4 The story lines for the events this page creates (from 5.3; they belong to the dashboard, file 2 uses the same rows)
| Key | English | Arabic |
|---|---|---|
| hj.by.house | From {house} | من {house} |
| hj.by.team | From the team | من الفريق |
| hj.log.opened | {house} opened the link | {house} فتحوا اللينك |
| hj.log.theirDay | {house} expect it ready {day} | {house} متوقعين تبقى جاهزة يوم {day} |
| hj.log.cant | {house} said they won't make it in time: {reason} | {house} قالوا مش هيلحقوا المعاد: {reason} |
| hj.log.undo | {house} went back one step | {house} رجّعوا الخطوة |
| hj.log.houseSamplePhoto | {house} sent a photo of the first piece | {house} بعتوا صورة أول قطعة |
| hj.log.linkEnded | The link was closed | اللينك اتقفل |

### 6.5 Today's keys reused
- None from an admin file: the page loads no dashboard words (ruling 8 c). Even the sheet's cancel button has its own key, `wk.cancel`, with today's words of `bk.cancel` («إلغاء» / "Cancel").
- Today's message lines (the download-links line, its expiry line, the thanks): unchanged, as in S7.
- `hj.sample.add` and today's «العينة» words stay on the dashboard.

## 7. Parts and tokens (from `ds.md`)

**No new tokens.** Light only (no dark scheme), Arabic weights 400 and 700, type never under 12 px.

New parts (accepted in ruling 1 g):
1. **The workshop page's own lean stylesheet.** The proof page's shell is about 700 KB (`styles.css` 207 KB, `common.js` 85 KB, `i18n.js` 301 KB, fonts); a page for slow data cannot copy it. A small stylesheet (about 6 KB, as light as the site allows, no pictures to load) that repeats today's values: tokens, `.btn`, `.card`, `.na-tag`, `.na-note`, `.ask-form`; its own two-language words; Cairo 400 and 700 only with `font-display: swap`; English in the system stack.
2. **The three-step line:** three 28 px circles with the word under each (done = ✓ on the green tint, current = number on `--ink` fill, next = number on white with `--line` border); state is the glyph and the word, never colour alone; it mirrors in right-to-left, the ✓ does not.
3. **The message-preview block** (S7): neutral `.na-note` with `pre-line`.

Values to use: main text `--ink` `#171a21`, second `--ink-2` `#4a5160`, hint `--ink-3` `#646b7a`; saved green `--tone-ok-*`; red note `--tone-bad-*`; amber note `--tone-warn-*`; main action and focus ring `--accent` `#ca3d1a` (2 px ring). Buttons: `.btn.btn-lg.btn-block` with `min-height: 52px`, gap 10; a finished step stays full size (tone-ok fill, ✓, `aria-pressed`). Files and links 44 px rows, file names in an LTR isolate. Camera: a `<label>` around a hidden `<input type="file" accept="image/*" capture="environment">`; shrink with a canvas to JPEG (quality about 0.82). Never as text: `--warn #b26b00`, white on `#25d366` (1.98 : 1).

## 8. For the build

- **`aria-live="polite"`** on the saved, error and "already saved" lines: an empty line on the first-open page, filled by the first tap (the pictures do not show it).
- **Job details above the buttons before the first tap, under them after it: on purpose** (S1, S2).
- **Off buttons** are 3.90 : 1 (allowed for an off button); the reason under them is 7.59 : 1 and is real text.
- **The phone's own date field** for the ready day and the earliest day: `min` = today, `max` = the agreed day (ready day; not offered if that day has passed), no max (earliest day). The pictures draw a box; the real field shows the phone's own format. The server still refuses a later ready day.
- **Direction:** order numbers, file names and phone numbers in LTR isolates; no word or order number may break across lines.
- **Not checked:** a real phone; a screen reader; slow-data timing; how the site's page policy and rate limiter treat a new public route; how a sample "not fine" is stored today (`wk.sample.no` assumes our note exists); the per-role permission of each step route; Context7 (unreachable: the phone date pickers' `min`/`max` behaviour is from memory, so the server rule stays). Chromium only.

## 9. Open points and questions for the main chat

1. **The link shape `ebda3.me/j/…` is made up.** Recommendation: a short route with an unguessable token (long enough to be unguessable, short enough for a WhatsApp line); your choice.
2. **"Sample not fine" needs our note.** `wk.sample.no` says "see our note": check that today's judging stores one; if not, show the sentence without its second part.
3. **Risk, not a question:** the new public route (page, taps, undo, ready day, photo, «مش هنلحق») is the main risk; test on real phones, slow data, both languages, 360 px, before the switch goes on.

### Decided, for information (not asked again)
- Nothing tells the first printer or workshop when a job is moved: the card only reminds the person (file 2); if they open their link it says `wk.moved` (ruling 6).
- The page opens in Arabic with an English switch; a house has no language field (decided in the spec).
- Public holidays count as working days and 6 pm is unchanged (answer 37, told to Management on the sheet).
- Undo and the clock: rule 4 above.

## 10. One acceptance check per screen

- **S1:** a first-open page for one job shows the job, the agreed day, files, three buttons with only «استلمت» main, and nothing personal and no price.
- **S2:** after «استلمت» the line is saved, the button is ticked at full size, «شغالين» is main, undo shows the minutes left, and a day after the agreed day is refused.
- **S3:** the message of three jobs shows one main button with the count, one open card with plain buttons, closed rows with the order number.
- **S4:** with a sample asked, «شغالين» and «جاهزة للاستلام» are off with the reason until our team says fine; one photo goes through and is judged by us.
- **S5:** «بلّغوا إبداع» is off until a reason (and words for «سبب تاني»); sending logs the reason and the day, turns the job red, and the agreed day does not move.
- **S6:** each closed state (done, moved, cancelled, wrong link, no connection) shows its one line, takes no tap, and shows nothing about any job when the link is wrong.
- **S7:** the message has the three link lines after the expiry line, and the e-mail version has the same; the preview shows exactly what will be sent.
