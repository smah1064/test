# UX spec: «بلّغ الفريق التقني», the report button, form, «بلاغاتي» and Management's list (#386, decision #385)

Task 2026-12-06-report-button. Inputs: `source-issue-385.md`, `source-issue-386.md`, `study.md`, `questions.md`, `rulings.md` (1 and 2),
`owner-answers.md`. Questions 77 and 78 are with Management: where a line depends on them it is written for the recommended option
(A for both) and marked (how long pictures and saved details are kept) or (Management only reads).
Rulings 3 and 4 are applied (`rulings.md`, `ds.md`). Arabic at 360 wide first; computer screens only where they differ (R13, R14). Role names only. «…» Arabic, “…” English. Nothing is drawn yet.

## 1. Who and why

- Any team member with a dashboard login (Management, Finance, Operations, Catalogue, Marketing, Warehouse), daily workers included, most on a phone.
- The shared emergency login too (it reports as «الإدارة (دخول الطوارئ)»). Printers and workshops have no login: not in it.
- They want to say "this doesn't work", ask a question, point at a wrong text or number, or give an idea, in under a minute, from the screen they are on.
- The tech team reads and answers every report (#385: "A report goes straight to the tech team"); Management reads every report in one list and does not pass them on.
- Sample story: an Operations member's button does nothing on a job (report 12, stopping work); a storekeeper asks a question (13);
  a Catalogue member sees a wrong price text (14); Finance has an idea (15).

## 2. Rules (what happens)

**Where the button is**
1. **Computer (1000 px and wider):** a labelled button «بلّغ الفريق التقني» with a small icon in the top bar, before «English». It is there on every screen once signed in; never on the sign-in or password set-up screens.
2. **Phone:** a 44 by 44 icon button in the top bar beside the search (spoken name «بلّغ الفريق التقني»). On phones the search box uses its short placeholder («دوّر») so the button fits at 360 and 320. The words are in «المزيد», under the person's name, with «بلاغاتي» beside it. No floating button.
2a. **Inside a job or order panel:** the same icon sits in the head of the panel, next to its ✕, because the panel covers the top bar and that is where a button often "does nothing"; the report names the screen and the open job. **Inside a dialog there is no icon:** the person closes the dialog and reports; the report still names the screen.
3. **The count:** when a report of mine has news, one small number shows in three places, always the same number: on the top-bar button, on «المزيد» (phone), and on the «بلاغاتي» entry. Nothing else in the dashboard changes when it shows.
4. **Menu entries (decided for you, ruling 1.3; both add to the #293 order):** «بلاغاتي» for every role at the account end: on a computer a row of its own under the menu and above the person's name, outside the work groups; on a phone in the sheet under the name line; «بلاغات الفريق» for Management only, in «التقارير والإعداد», with its count; plus a card on «اليوم» for Management.

**The form (the dashboard's sheet on both widths: full screen on a phone, a side sheet on a computer)**
5. Opening it never leaves the screen: it covers it. Under the title one line says where the report comes from: the screen's name and, when one is open, the order or job number only, written as the dashboard shows it today («POD-1007»), never the customer.
6. **Kind, required, none chosen at first:** «حاجة مش شغالة»، «سؤال»، «كلام أو رقم غلط»، «فكرة» as four radio rows (44 px, words wrap).
7. **«ده موقّف شغلك؟», required, none chosen at first:** «أيوه، الشغل واقف» / «لا، الشغل ماشي». Choosing yes shows one line: «الإدارة هتوصلها رسالة واتساب على طول.» (`rep.stop.yesNote`). **The WhatsApp nudge goes only when this is yes**, never for a kind alone.
8. **«حصل إيه؟», required:** one box that grows; its hint changes with the kind (rep.what.hint*); counter «٣٢ / ٢٠٠٠»; the text keeps its own direction (`dir="auto"`).
9. **Screenshots (optional, up to 3):** phone: «ضيف صورة» opens the photos or the camera; computer: choose, drop or paste with Ctrl+V (a hint line only on computers). Each picture is a small tile with two 44 px buttons: open large and remove. There is no crop in the form. A pasted or added picture shows at once.
10. **The line about pictures**, always in view under them: a picture shows everything on the screen, so it can show customers' names or numbers; crop it in your photos before adding it, or leave it out.
11. **«شوف إيه اللي بيتبعت معاه»:** a folded line under the box. Opened, it lists in words, never as data: the screen and the open order or job (number only); language, phone or computer, browser, site version; the names of the last 30 actions (like «فتحت طلب»، «اترفض: مفيش صلاحية»); the errors that showed on the page. Then the line "never sent": passwords, customers' names, phones and addresses, amounts you can't see, set-up links. No tick to leave something out (#385 decided it goes). a last line: pictures and these details are deleted 90 days after the report's last answer or its fix, whichever is later; a new answer starts the 90 days again (there is no status called closed).
12. **«ابعت للفريق التقني»** is greyed until kind, stopping-or-not and text are filled; right above it, in the form's footer, one line says which is missing, the first of «اختار نوع البلاغ.» / «قول لو ده موقّف شغلك.» / «اكتب حصل إيه.» (`rep.need.*`). It stays in view above the keyboard (a build check, section 7).
13. **Closing with something typed keeps it** (no question asked). Opening again shows it with the line «رجّعنالك اللي كنت كتبته.» and «ابدأ من الأول». The draft is also kept if sending fails or the session ends, and comes back after the next sign-in (ruling 1.6). Sent reports clear it.

**Sending, sent, failed, refused**
14. **Sending:** the button says «بنبعت…» and is busy (one tap sends once); with pictures: «بنبعت الصورة ٢ من ٣…». The form can't be closed by a tap outside meanwhile; Back and ✕ still can: the draft stays and the report finishes sending or fails as below.
15. **Sent:** the form is replaced by a card: «بلاغ ١٢ وصل ✓», what happens next (the tech team reads it; the answer comes in «بلاغاتي» and a small number shows when something is new), and, only if "stopping" was yes, «بلّغنا الإدارة على واتساب إن ده موقّف شغلك.» Buttons: «افتح بلاغاتي» and «تمام». No promise of a time.
16. **Failed to send (no connection, server error):** the form stays; a `.na-note.bad` in the form's footer, so it stays in view, says what happened and that the text is saved on this device; «جرّب تاني» retries and sends only what did not go (a picture that failed says its number).
17. **Refused** (the server says no; each says why and what to do in a note in the footer, the text is kept): text too long; more than 3 pictures; a picture too big or not a picture; **too many reports in a short time** (`rep.no.many`: «بعتّ بلاغات كتير في وقت قصير. استنى كام دقيقة وبعدين ابعت تاني. اللي كتبته محفوظ.»; the numbers are proposals the main chat sets: 2,000 letters, 3 pictures, a size in MB, 5 reports in 10 minutes); signed out (the draft comes back after sign-in); the login has no right (should not happen: «قول للإدارة»).
18. Offline: opening the form works; sending says there is no connection and keeps the draft (rule 16).

**«بلاغاتي»**
19. A list page for every role (the dashboard's list parts): one help line, chips «الكل · مفتوحة · فيه رد · اتصلح» (counts on each), then a card row per report: its number, kind tag, status tag, the first line of what was written, when sent, a small «جديد» mark when it has news I haven't opened.
20. **Statuses, in the order a report moves:** «وصل» (arrived) → «بنبص عليه» (the tech team has opened it) → «فيه رد» (answered: the end for a question or an idea, and also a fault answered but not yet fixed) → «اتصلح» (fixed; the card says «اتصلح وبقى شغّال على الموقع» only when it is live). **Tag tones:** «وصل» neutral, «بنبص عليه» amber, «فيه رد» blue, «اتصلح» green; a report marked "stopping work" carries a red tag «موقّف الشغل» until it is «اتصلح» for a fault («حاجة مش شغالة»), and until it is «فيه رد» for the other kinds. **"Open"** means «وصل» or «بنبص عليه»: it is what the «مفتوحة» chip, Management's count and the «اليوم» card count. Every tag keeps its word.
21. **Order:** news I haven't opened first, then open ones (arrived, being looked at) newest first, then answered, then fixed. The person cannot delete or edit a report (ruling 1.8).
22. **"Seen":** a report has news when its status changed or an answer was added after I last opened it. Opening its card clears its «جديد» mark and takes one off the count. Opening the list alone clears nothing.
23. **A report opened** (a panel: full screen on a phone, beside the list on a computer): what I wrote, my pictures (open large), the status, then the answers under it, each «الفريق التقني» with its time; before any answer «لسه مفيش رد». On an answered or fixed report one quiet button: «ابعت بلاغ جديد عن ده» (opens the form with «متابعة لبلاغ {no}» in the text). There is no reply box until team messaging (#384); the person uses this button.
24. Empty: «لسه ما بعتّش أي بلاغ» with «بلّغ دلوقتي». Loading and error lines as the other lists; a refresh every 15 seconds like the dashboard's counts.

**Management's list «بلاغات الفريق»**
25. The same list parts: help line, chips by status with counts («الكل · وصل · بنبص عليه · فيه رد · اتصلح») and a chip «موقّفة الشغل», then two selects: kind and person (names with their roles; the emergency login as «الإدارة (دخول الطوارئ)»). Newest first, stopping-work first within a status. The menu entry carries the count of open reports.
26. **The card:** number, kind, status, person and role, when; what the report says (under the heading `rpl.wrote`, «اللي اتكتب في البلاغ»); **what was sent by itself, in words**: the screen, the order or job number as the dashboard shows it («POD-1007»), language, device, browser, site version, the last actions as a numbered list of names (refusals with their reason), the errors (each one line) or «مفيش»; the screenshots (open large); the answers. Management only reads: no reply box; a line says the tech team answers here and team messaging (#384) comes later. **The deletion line:** on a report that is «وصل» or «بنبص عليه» the card shows the rule's sentence, `rep.fold.keep` («الصور والتفاصيل دي بتتمسح بعد ٩٠ يوم من آخر رد أو إصلاح للبلاغ. ولو جه رد جديد، الأيام بتبدأ من الأول.»); once the report is «فيه رد» or «اتصلح» it shows the dated line, `rpl.deleteOn` («هتتمسح يوم …، إلا لو جه رد جديد»).
27. **On «اليوم» (Management):** a card «بلاغات الفريق» with the count of open reports and «{n} موقّف الشغل». It sits in «محتاج منك دلوقتي» (tinted) only when a report stops someone's work, and among the quiet numbers otherwise; nothing open shows the quiet dashed card «مفيش بلاغات مفتوحة».

**Privacy: what the person is told, and what is never sent**
28. Told, in the form itself: what goes by itself (rule 11); that a picture shows the whole screen (rule 10). The person is never asked to agree to something unseen.
29. Never sent, never shown, in any list or card: passwords and tokens; customers' names, phones, addresses and emails; typed values in the actions (only their names); amounts for someone without the money right; payment details; the person's IP; the page address's token (set-up and reset links); the Wi-Fi password of the QR tool. The only exception is what the person's own screenshot shows, which the form warns about.

## 3. Screens

| # | Screen | State | Width | What it shows |
|---|---|---|---|---|
| R1 | Top bar with the icon button | normal, and with news (number «٢») | 360 | Logo, search with the short placeholder «دوّر», the 44 px icon button; the bottom bar of the Operations role (4 + «المزيد», the last carrying «٢» in the news variant). Beside it, the head of a job panel with the same icon next to its ✕ (rule 2a); a dialog shows none. |
| R2 | «المزيد» with the two entries | normal | 360 | The groups as today, then the name line («التشغيل»), «بلّغ الفريق التقني», «بلاغاتي» with «٢», change password, language, sign out. Management's variant adds «بلاغات الفريق» under «التقارير والإعداد». |
| R3 | The form, empty | empty | 360 | Sheet: title, «بتبلّغ من: كل الطلبات، طلب POD-1007», four kind rows, the stopping question, the box with the kind's hint, «ضيف صورة», the folded line, «ابعت…» greyed with «اختار نوع البلاغ.». |
| R4 | The form, filled | filled, fold open, one picture | 360 | Kind «حاجة مش شغالة», stopping «أيوه» with the WhatsApp line, text of report 12, one picture tile with open large / remove, the picture warning, the open fold list and the "never sent" line, the send button active. |
| R5 | Sending | sending, partly sent | 360 | The same form dimmed, «بنبعت الصورة ١ من ١…», the button busy. |
| R6 | Sent | success | 360 | «بلاغ ١٢ وصل ✓», what next, «بلّغنا الإدارة على واتساب…», «افتح بلاغاتي» and «تمام». |
| R7 | Failed and refused | failed (no connection); refused (too many reports) | 360 | Two states on one sheet: the red note in the footer with «اللي كتبته محفوظ» and «جرّب تاني»; and the refusal note, also in the footer, with its reason, the button greyed for a refusal that needs waiting. |
| R8 | «بلاغاتي», empty | empty, loading, error | 360 | Help line, chips (all zero), the dashed empty card «لسه ما بعتّش أي بلاغ» and «بلّغ دلوقتي»; loading and error lines as variants. |
| R9 | «بلاغاتي», three reports | normal, with news | 360 | The Operations member's: بلاغ ١٢ «بنبص عليه» «موقّف الشغل» «جديد»; بلاغ ٩ «فيه رد» (a question); بلاغ ٤ «اتصلح». Chips with counts. |
| R10 | One report opened | answered | 360 | بلاغ ٩ (kind سؤال, status فيه رد): what was written, the answer from «الفريق التقني», «ابعت بلاغ جديد عن ده». A fixed one shows «اتصلح وبقى شغّال على الموقع». |
| R11 | Management's list | filters, with and without matches | 360 | Chips with counts and «موقّفة الشغل», kind and person selects, cards 12 to 15 with the person's role, tags; the no-match state with «شيل الفلاتر»; the «اليوم» card inset. |
| R12 | Management's report card | read only, retention | 360 | بلاغ ١٢: person (التشغيل), tags, text, what was sent by itself in words (screen، طلب، الجهاز، النسخة، ٣٠ حاجة، خطأ واحد)، the picture, the read-only line and the deletion date. |
| R13 | Computer top bar and the side sheet | normal, form open | 1366 | The labelled button before «English»; the form as the dashboard's side sheet (the same head, scrolling body and footer as on a phone) with the same fields, the Ctrl+V hint and the fold. |
| R14 | Management's list on a computer | list beside the card | 1366 | The list on one side, the open card (R12's content) on the other; chips and selects in one toolbar row. |

Not drawn, described: loading, sign-in at the end of a session (draft returns), offline, the emergency login's name on a card, a report with no pictures, a report whose pictures are deleted («الصور اتمسحت بعد ٩٠ يوم»), long names in the other script (cut with «…»).

## 4. Words

Keys: `sh.*` for the menu (the dashboard's shell keys), `rep.*` for the team member's side (form, «بلاغاتي»), `rpl.*` for Management's list, as `apv.*` and `prb.*` name their screens. Placeholders `{no}` the report's number, `{n}` a count, `{when}` a date from `POD.date`.
**Data, not interface words:** the language, device and browser values and the names of the last actions are data from the site's own labels (the activity log's), shown as they are; they are not new keys. Two examples kept: «فتحت طلب» and «اترفض: مفيش صلاحية». Dropped by ruling 4: `rep.shots.crop`. Existing words reused: `sh.close` «إغلاق», `me.emergencyName`, `sh.role.*`, `sh.today`. Two plural rows are shown whole as a model; every count key below needs the same four forms.

**Menu and button**
| Key | English | Arabic |
|---|---|---|
| `sh.report` | Report to the tech team | بلّغ الفريق التقني |
| `sh.myReports` | My reports | بلاغاتي |
| `sh.reportsAll` | Team reports | بلاغات الفريق |
| `rep.changed.one` | 1 report of yours has news | بلاغ واحد ليك فيه جديد |
| `rep.changed.two` | 2 reports of yours have news | بلاغين ليك فيهم جديد |
| `rep.changed.few` | {n} reports of yours have news | {n} بلاغات ليك فيها جديد |
| `rep.changed.many` | {n} reports of yours have news | {n} بلاغ ليك فيه جديد |

**The form**
| Key | English | Arabic |
|---|---|---|
| `rep.title` | Report to the tech team | بلّغ الفريق التقني |
| `rep.from` | Reporting from: {what} | بتبلّغ من: {what} |
| `rep.kind` | What kind of report is it? | نوع البلاغ إيه؟ |
| `rep.kind.broken` | Something doesn't work | حاجة مش شغالة |
| `rep.kind.question` | A question | سؤال |
| `rep.kind.wrong` | Wrong text or number | كلام أو رقم غلط |
| `rep.kind.idea` | An idea | فكرة |
| `rep.stop` | Is it stopping your work? | ده موقّف شغلك؟ |
| `rep.stop.yes` | Yes, work is stopped | أيوه، الشغل واقف |
| `rep.stop.no` | No, work goes on | لا، الشغل ماشي |
| `rep.stop.yesNote` | Management gets a WhatsApp message right away. | الإدارة هتوصلها رسالة واتساب على طول. |
| `rep.stop.tag` | Stopping work | موقّف الشغل |
| `rep.what` | What happened? | حصل إيه؟ |
| `rep.what.hintBroken` | Say where you were, what you tapped and what should have happened. | كنت فين، ودوست على إيه، وإيه اللي كان المفروض يحصل. |
| `rep.what.hintQuestion` | What is your question? | إيه سؤالك؟ |
| `rep.what.hintWrong` | Where is the wrong text or number, and what should it say? | فين الكلام أو الرقم الغلط، وكان المفروض يبقى إيه؟ |
| `rep.what.hintIdea` | What would make the work easier? | إيه اللي هيسهّل الشغل؟ |
| `rep.shots` | Pictures of the screen (optional) | صور من الشاشة (اختياري) |
| `rep.shots.add` | Add a picture | ضيف صورة |
| `rep.shots.addHint` | Choose from your photos or take one. | اختار من الصور أو صوّر. |
| `rep.shots.paste` | On a computer you can also paste with Ctrl+V. | وعلى الكمبيوتر تقدر تلصق بـ Ctrl+V. |
| `rep.shots.max` | 3 pictures at most. | أقصى حد ٣ صور. |
| `rep.shots.open` | Open picture {n} large | افتح الصورة {n} كبيرة |
| `rep.shots.remove` | Remove picture {n} | شيل الصورة {n} |
| `rep.shots.warn` | A picture shows everything that was on the screen, so it can show customers' names or numbers. Crop it in your photos before you add it, or leave it out if you don't need it. | الصورة بتظهر كل اللي كان على الشاشة، يعني ممكن تظهر فيها أسماء عملاء أو أرقامهم. اقصّها من الصور عندك قبل ما تضيفها، أو سيبها لو مش محتاجها. |
| `rep.fold` | See what is sent with it | شوف إيه اللي بيتبعت معاه |
| `rep.fold.lead` | These go with your report by themselves: | الحاجات دي بتتبعت مع بلاغك لوحدها: |
| `rep.fold.screen` | The screen you were on, and the order or job open on it (its number only) | الشاشة اللي كنت فيها، والطلب أو الشغلانة المفتوحة عليها (رقمها بس) |
| `rep.fold.device` | Language, phone or computer, browser, and the site's version | اللغة، وموبايل ولا كمبيوتر، والمتصفح، ونسخة الموقع |
| `rep.fold.actions` | The names of your last 30 actions, like “opened an order” or “refused: no right” | أسامي آخر ٣٠ حاجة عملتها، زي «فتحت طلب» أو «اترفض: مفيش صلاحية» |
| `rep.fold.errors` | Errors that showed on this page | الأخطاء اللي ظهرت في الصفحة دي |
| `rep.fold.never` | Never sent: passwords, customers' names, phones or addresses, amounts you can't see, set-up links. | عمرها ما بتتبعت: كلمات السر، أسماء العملاء وأرقامهم وعناوينهم، المبالغ اللي مش بتشوفها، لينكات التفعيل. |
| `rep.fold.keep` | Pictures and these details are deleted {days} days after the report's last answer or fix. A new answer starts the {days} days again. | الصور والتفاصيل دي بتتمسح بعد {days} يوم من آخر رد أو إصلاح للبلاغ. ولو جه رد جديد، الأيام بتبدأ من الأول. |
| `rep.send` | Send to the tech team | ابعت للفريق التقني |
| `rep.need.kind` | Choose the kind of report. | اختار نوع البلاغ. |
| `rep.need.stop` | Say if it is stopping your work. | قول لو ده موقّف شغلك. |
| `rep.need.what` | Write what happened. | اكتب حصل إيه. |
| `rep.draft` | We put back what you wrote. | رجّعنالك اللي كنت كتبته. |
| `rep.draft.clear` | Start again | ابدأ من الأول |
| `rep.follow` | Following report {no}: | متابعة لبلاغ {no}: |

**Sending, sent, failed, refused**
| Key | English | Arabic |
|---|---|---|
| `rep.sending` | Sending… | بنبعت… |
| `rep.sending.pic` | Sending picture {n} of {total}… | بنبعت الصورة {n} من {total}… |
| `rep.sent.title` | Report {no} received ✓ | بلاغ {no} وصل ✓ |
| `rep.sent.next` | The tech team will read it. You'll find the answer in “My reports”, and a small number shows when something is new. | الفريق التقني هيقراه. هتلاقي الرد في «بلاغاتي»، وهيظهر رقم صغير لما يبقى فيه جديد. |
| `rep.sent.stop` | We told Management on WhatsApp that this is stopping your work. | بلّغنا الإدارة على واتساب إن ده موقّف شغلك. |
| `rep.sent.open` | Open my reports | افتح بلاغاتي |
| `rep.sent.done` | Done | تمام |
| `rep.fail.title` | The report wasn't sent | البلاغ ماتبعتش |
| `rep.fail.net` | There is no connection. What you wrote is saved on this device. | مفيش اتصال. اللي كتبته محفوظ على الجهاز ده. |
| `rep.fail.server` | Something went wrong on our side. What you wrote is saved on this device. | حصلت مشكلة عندنا. اللي كتبته محفوظ على الجهاز ده. |
| `rep.fail.pic` | Picture {n} didn't upload. | الصورة {n} ماترفعتش. |
| `rep.fail.retry` | Try again | جرّب تاني |
| `rep.no.long` | The text is too long: {max} letters at most. | الكلام طويل أوي. أقصى حد {max} حرف. |
| `rep.no.pics` | 3 pictures at most. | أقصى حد ٣ صور. |
| `rep.no.big` | Picture {n} is too big: {mb} MB at most. | الصورة {n} كبيرة أوي. أقصى حجم {mb} ميجا. |
| `rep.no.type` | We can't open picture {n}. Try another picture. | مش قادرين نفتح الصورة {n}. جرّب صورة تانية. |
| `rep.no.many` | You sent many reports in a short time. Wait a few minutes, then send again. What you wrote is saved. | بعتّ بلاغات كتير في وقت قصير. استنى كام دقيقة وبعدين ابعت تاني. اللي كتبته محفوظ. |
| `rep.no.session` | You were signed out. Sign in again and your report comes back. | خرجت من الحساب. ادخل تاني والبلاغ هيرجع. |
| `rep.no.right` | This login can't send reports. Tell Management. | الحساب ده مش مسموح له يبعت بلاغات. قول للإدارة. |

**«بلاغاتي»**
| Key | English | Arabic |
|---|---|---|
| `rep.mine.help` | Everything you sent to the tech team, and what came back. | كل اللي بعتّه للفريق التقني، والردود اللي جتلك. |
| `rep.chip.all` / `.open` / `.answered` / `.fixed` | All / Open / Answered / Fixed | الكل / مفتوحة / فيه رد / اتصلح |
| `rep.st.received` | Received | وصل |
| `rep.st.looking` | Being looked at | بنبص عليه |
| `rep.st.answered` | Answered | فيه رد |
| `rep.st.fixed` | Fixed | اتصلح |
| `rep.st.fixedLive` | Fixed and live on the site | اتصلح وبقى شغّال على الموقع |
| `rep.no` | Report {no} | بلاغ {no} |
| `rep.new` | New | جديد |
| `rep.n.one` | 1 report | بلاغ واحد |
| `rep.n.two` | 2 reports | بلاغين |
| `rep.n.few` | {n} reports | {n} بلاغات |
| `rep.n.many` | {n} reports | {n} بلاغ |
| `rep.sentOn` | Sent {when} | اتبعت {when} |
| `rep.mine.yours` | What you wrote | اللي كتبته |
| `rep.answers` | Answers | الردود |
| `rep.team` | The tech team | الفريق التقني |
| `rep.noAnswer` | No answer yet. A number shows when there is one. | لسه مفيش رد. هيظهر رقم لما يبقى فيه. |
| `rep.again` | Send a new report about this | ابعت بلاغ جديد عن ده |
| `rep.mine.empty` | You haven't sent any report yet. | لسه ما بعتّش أي بلاغ. |
| `rep.mine.emptyText` | If something doesn't work or looks wrong, tell the tech team here. | لو حاجة مش شغالة أو شكلها غلط، بلّغ الفريق التقني من هنا. |
| `rep.mine.start` | Report now | بلّغ دلوقتي |
| `rep.loading` | Getting your reports… | بنجيب بلاغاتك… |
| `rep.error` | Couldn't get your reports. Try again. | معرفناش نجيب بلاغاتك. جرّب تاني. |
| `rep.gone` | The pictures were deleted after {days} days. | الصور اتمسحت بعد {days} يوم. |

**Management's list**
| Key | English | Arabic |
|---|---|---|
| `rpl.help` | Every report from the team. The tech team answers, and everything is shown here. | كل بلاغات الفريق. الفريق التقني هو اللي بيرد، وكل حاجة ظاهرة هنا. |
| `rpl.chip.stop` | Stopping work | موقّفة الشغل |
| `rpl.kind` / `rpl.kind.all` | Kind / All kinds | النوع / كل الأنواع |
| `rpl.person` / `rpl.person.all` | Person / Everyone | الشخص / الكل |
| `rpl.none` | No report matches these filters. | مفيش بلاغ بالفلاتر دي. |
| `rpl.clear` | Clear the filters | شيل الفلاتر |
| `rpl.empty` | No reports yet. | لسه مفيش بلاغات. |
| `rpl.auto` | Sent with it by itself | اللي اتبعت معاه لوحده |
| `rpl.screen` / `rpl.order` | Screen / Order or job | الشاشة / الطلب أو الشغلانة |
| `rpl.device` / `rpl.site` | Device and browser / Site version | الجهاز والمتصفح / نسخة الموقع |
| `rpl.actions` | Last actions (newest first) | آخر الحاجات اللي اتعملت (الأحدث الأول) |
| `rpl.errors` / `rpl.errors.none` | Errors on the page / None | الأخطاء في الصفحة / مفيش |
| `rpl.pics` | Pictures | الصور |
| `rpl.readOnly` | You can read it here. The tech team answers; team messaging comes later. | تقدر تقراه هنا. الفريق التقني هو اللي بيرد، والمحادثات بين الفريق جاية بعدين. |
| `rpl.wrote` | What the report says | اللي اتكتب في البلاغ |
| `rpl.deleteOn` (shown once the report is «فيه رد» or «اتصلح»; before that the card shows `rep.fold.keep`) | Pictures and details are deleted on {when}, unless a new answer comes. | الصور والتفاصيل هتتمسح يوم {when}، إلا لو جه رد جديد. |
| `rpl.today.title` | Team reports | بلاغات الفريق |
| `rpl.today.open.one` / `.two` / `.few` / `.many` | 1 open report / 2 open reports / {n} open reports / {n} open reports | بلاغ واحد مفتوح / بلاغين مفتوحين / {n} بلاغات مفتوحة / {n} بلاغ مفتوح |
| `rpl.today.stop.one` / `.two` / `.few` / `.many` | 1 stops work / 2 stop work / {n} stop work / {n} stop work | واحد موقّف الشغل / اتنين موقّفين الشغل / {n} موقّفين الشغل / {n} موقّف الشغل |
| `rpl.today.zero` | No open reports | مفيش بلاغات مفتوحة |

## 5. What stays exactly as today

- The search box, the bottom bar's buttons and order per role, the sheet's order (#293) with the two entries added, language and sign-out.
- Toasts (`POD.toast`), `POD.ask`, the 15 second refresh, the phone's Back closing the open layer first (`POD.backStep`), Escape.
- «مشاكل العملاء» is the customers' problems and stays apart: its word is «مشكلة»; a team member's word is «بلاغ».
- The silent error beacon to the server log (`/api/client-error`) and the activity log are unchanged; the report only reads them.
- No cash on delivery, no «مورد» for printers or workshops: nothing here touches payment or suppliers.

## 6. Open points for the chief of staff

None now. The five earlier points are settled by rulings 3 and 4 and are in the rules: the limits as proposals (rule 17), no crop (rules 9 and 10), «فيه رد» for a fault answered and not yet fixed (rule 20), no reply box (rule 23), the «اليوم» card (rule 27).

## 7. Build points for later (short)

- The report routes need a right every login holds (today an unlisted route is Management-only, `src/roles.js:555`), including the emergency login.
- Last actions go as labels only: never `body`, typed values, names, amounts or `ip`; amounts only with the money right; the page address is stripped of any query or hash before saving.
- Failed requests are saved as method, path pattern and status only. The tab needs a small error and request buffer; none exists (`common.js:951-966` only beacons).
- A count on «المزيد» needs the bottom bar to count entries inside the sheet (today `badgeOf` counts only the bar's own screens); no bell exists, the new count rides on the 15 second refresh.
- Build checks: form fields are 16 px so an iPhone does not zoom; the sheet's footer stays above the keyboard (test on a real Android phone and an iPhone). The form uses the dashboard's sheet (`dialog.fin-dlg.fin-sheet`) on both widths. On a computer «بلاغاتي» is a row between the menu and the name, not inside the menu list the phone sheet reads from.
- The dashboard has no paste-an-image handler: new for computers. The draft is kept in the browser and returned after sign-in.
- The WhatsApp nudge only when "stopping" is yes. a clean-up that deletes pictures and details after the chosen days.
- The tech team's private read key lives in the chats' cloud settings: never in the code, the design or an issue.
