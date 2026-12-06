# UX spec B: team messaging («الرسايل», notes on the work, «كل المحادثات»), issue #384 part B, decision #383 items 9 and 10

Inputs: `source-issue-383.md`, `source-issue-384.md`, `docs/hr/plan.md`, `study-b.md`, `questions-b.md`, `owner-answers.md` (his answers 86 to 89, 6 Dec, 18:23 Cairo), `rulings.md` (ruling 2 on the fifteen points, ruling 3 points 5 to 9), `CLAUDE.md`.
Where the study differs from his answers or the rulings, they win. The questions are numbered 86 to 89 here (the study called them 91 to 94).
Arabic at 360 wide first; two screens on a computer at 1366. Role names only; the two protected Management accounts are written «الإدارة» (the dashboard has no other word for an owner: `sh.role.owner`, `i18n-admin-shell.js:89`). «…» Arabic, “…” English. All sample people, orders and messages are invented. Nothing is drawn yet.

## 1. Who and what for

- Any team member with a dashboard login (Management, Finance, Operations, Catalogue, Marketing, Warehouse), daily workers included, mostly on a phone. Printers, workshops and customers are never in a chat (#383, 9: "WhatsApp stays for printers, workshops and customers only").
- The shared emergency login is not a person: it may read and write in notes on the work, but has no «الرسايل», cannot start a chat or be mentioned, and gets no phone notice (ruling 2, point 9).
- They want to ask a colleague something, tell a team something, and leave a note on an order, a job or a leave request that the next person will see, without leaving the dashboard and without WhatsApp.
- Management reads every chat except a chat with one of the two owners in it, which is private to its two people (answer 87).
- Sample story: an Operations member asks the storekeeper in a one-to-one chat whether the white mugs arrived (B5); a Finance member writes privately to the owner (B6); the Operations team chat agrees the afternoon pickup (B7); on order POD-1007 Operations mentions Finance about a transfer and adds a photo (B8); on a job at a printer a note and a photo are added (B9); a Catalogue member and Management talk about a leave request (B10).

## 2. Rules (what happens, with the source of each)

**Where it lives**
1. **A phone:** «الرسايل» is the first entry inside «المزيد», above all the groups, with its count; the bottom bar and the top bar do not change (ruling 2, point 1; #293 card 26 "the bars do not change"). **A computer:** one row «الرسايل» with its count at the top of the side menu, above the first group (open point 1).
2. **Notes on the work** live inside the thing: a short line near the top of an order panel, a job panel and a leave request, «٣ ملاحظات للفريق، واحدة جديدة» (built from `msg.notes.line.*` and `msg.notes.newOne`), opens the thread as a layer on top (the phone's Back closes it first, `POD.backStep`). Not text added at the panel's foot (ruling 2, point 2; study 2.1).
3. **«كل المحادثات»** is one entry in «التقارير والإعداد», Management only (rule 24).
4. **A card on «اليوم»**: «رسايل مستنياك» with the count and, when someone mentioned me, a second line «اتذكرت في {n} مكان» (ruling 2, point 1). It is hidden at zero (a card nobody needs adds noise). It is in the quiet numbers; it moves to «محتاج منك دلوقتي» only when a mention waits.

**The count (one number, three places)**
5. One count means "chats and threads that have news for me". A chat has news when a message from someone else came after the last time I opened it. A notes thread has news for me only when I was mentioned in it or I wrote in it. Hidden messages never count. More than 99 shows «٩٩+».
6. The same number shows on the «الرسايل» entry, on the «المزيد» button (phone) and on the «اليوم» card. On the «المزيد» button it is added to the number of #386 (reports with news) so the button carries one number; each entry inside the sheet carries its own (open point 2). It rides on the dashboard's 15 second refresh (`admin.js:6055`); about 4 seconds while a chat is open is a build note (ruling 2, point 14).
7. Opening a chat clears its part of the count; opening the list alone clears nothing. Opening a notes thread clears its part.

**Who talks to whom** (answer 87 A, ruling 2)
8. Any team member may start a one-to-one chat with any other member who has a login (Management members included). Team chats are fixed: one for each role («فريق التشغيل»…) and one for everyone («كل الفريق»); a person is in the team chats of their own roles and in «كل الفريق». Starting a team chat means opening one of those; making new groups is not offered (open point 3).
9. **The reading line is fixed on every chat screen**, never hidden, never closeable, one of three:
   - a one-to-one chat with no owner in it, and every team chat: «الإدارة تقدر تقرا المحادثة دي.» (#383, 10).
   - a one-to-one chat with an owner in it: «المحادثة دي خاصة بينك وبين {who}. محدش تاني بيقراها.» (answer 87 and ruling 3, point 5). {who} is «الإدارة» for the member, and the member's name for the owner. Nobody else reads it: not the other owner, not any other Management member, and it is not in «كل المحادثات».
   - the notes threads (order, job, leave) are not chats: their line says who sees them (rule 19).
10. A team chat that an owner is in stays readable by Management (ruling 3, point 5).

**Messages**
11. A message is text, up to 1000 characters (proposal; the limit is the main chat's), with up to 3 files: photos or PDFs. The sizes and counts are the main chat's to set (ruling 2, point 8); the design shows the file tile, a "too big" refusal and a "not allowed" refusal. The text keeps its own direction (`dir="auto"`); names in `<bdi>`.
12. **Send:** the message appears at once in grey with «بنبعت…», then normal. Failed: it stays in the list in red with «الرسالة ماتبعتتش.» and «جرّب تاني» / «سيبها»; the text and files are kept. Enter does not send on a phone (it adds a line); on a computer Enter sends and Shift+Enter adds a line.
13. **A person is shown** by name with the role tag (`sh.role.*`); a person with several roles shows their main role. The emergency login shows «الإدارة (دخول الطوارئ)» (`me.emergencyName`, `i18n-admin-roles.js:17`).
14. **Hiding** (plan: "hidden only"): a person may hide only their own message, from its menu: «اخفي الرسالة». It asks once («الرسالة هتتخفي من عند الكل ومش هتتشال. تمام؟»). After that: the other people see «تم إخفاء رسالة» (no text, no file); the author sees their own text dimmed with «مخفية»; Management reading a chat it may read sees the text dimmed with «اتخفت بواسطة {who}، {when}». In a private owner chat the owner reads the dimmed text as the author or reader, and the other person sees the placeholder. Nothing can be deleted and nothing edited (first version). A hidden message's files stay for the 90 days.
15. **«اتشافت»** (answer 89 B, ruling 3, point 6): in a one-to-one chat between two team members, under my last message once the other person opened the chat after it: «اتشافت» and the time. Only under the last message that was seen. No marks in team chats or in notes. Reading through «كل المحادثات» leaves no mark; an owner's reading leaves no mark in any chat, so a member never sees «اتشافت» from an owner (decided for him; open point 4).
16. **Keeping** (answer 86 A, ruling 3, point 8): the words stay. A photo or PDF is removed 90 days after the chat's last message; its place shows «الصورة اتشالت بعد ٩٠ يوم» or «الملف اتشال بعد ٩٠ يوم» in grey with no button. One line in the chat's details says so (`msg.keep`). The same 90 days run on notes threads (the thread's last message).
17. **A day divider** («النهارده»، «إمبارح»، the date) between days; **the «جديد» divider** sits before the first message I have not seen and the chat opens scrolled to it; with no news it opens at the last message. «اعرض الأقدم» (`msg.older`, as `al.older`) at the top loads 30 more.
18. **A link card for an order:** typing or pasting an order number in the form «POD-1007», or the button «طلب» in the composer, adds a small card with the number only («طلب POD-1007»). It opens the order only if the reader may open orders (the Catalogue, Marketing and Warehouse roles cannot, so for them it is plain text). No phone, address or amount is copied into a chat by the site; one hint line under the box says not to write ID numbers, passwords or bank details (ruling 2, point 7). Nothing is blocked.

**Notes on the work** (#383, 9; ruling 3, point 5)
19. The thread's own fixed line, as the chat's but different: order or job: «اللي يقدر يفتح الطلب ده يشوف الملاحظات دي. العميل مبيشوفهاش.» (job: «…الشغلانة دي…»). It has a different tint from the customer's thread in «مشاكل العملاء» (which says «هيظهر للعميل», `prb.replyHint`).
20. **Order and job:** anyone who may open it may read and write. **@mention:** typing «@» opens only the people who may open that order or job (Catalogue, Marketing and Warehouse are not offered on an order; on a job, only Operations and Management); picking one inserts a chip; a mention notifies that person (a count and a phone notice). **Management** is offered as one row «الإدارة» (by role, never an owner's name); mentioning it notifies every Management member (ruling 10, point 3). A mention in a chat adds nothing.
21. **Leave request:** visible to the person who asked and to Management only (#383, 2; ruling 2, point 6); no @mention; no files (the medical paper is not stored at all, answer 83 B). The thread line says so: «ملاحظات الإجازة دي بين صاحبها والإدارة بس.» A request by a person without a login has no thread (Management records it).
22. **What exists today becomes the first messages:** the order's team notes (`app.js:7749`, `admin.js:3778`) and a job's notes (`admin-house-jobs.js:921`) show as the thread's first messages with the name they were saved under (text only; the old data has no person id), no «اتشافت» and no hiding on them. The old 500-character, 50-note and 80-line caps go (a thread must keep its start).

**People and Management**
23. **A person who left** (plan: the login goes off on the leaving day): their name stays with «(مش في الفريق)», their messages stay, one-to-one chats with them are read-only with the line «{name} مش في الفريق دلوقتي. المحادثة للقراية بس.»; they are not offered in «محادثة جديدة» or in @mention; their team chats continue without them.
24. **«كل المحادثات»** (Management only, any Management member): every chat except a one-to-one with an owner; filter by person and by kind (one to one, team); the chat opens read-only (no box, no send); hidden text is shown dimmed; opening leaves no mark and writes nothing the people in the chat can see; a fixed line on the screen says so («القراية من هنا مبتسيبش علامة.»). Its search is by person only (no search inside all messages).
25. **Notices on a phone** (plan: "a phone notice when the dashboard is on the home screen"; answer 88 B: no quiet hours, so no hours box): a notice goes for a new message in my chats, a mention, and a note on a thread I wrote in. Its text is "{person}: {first words}"; for a message in a chat that Management may read this is the same as the screen. The step «شغّل الإشعارات على التليفون ده» offers: turn on, turn off (each person turns their own phone's notices off there), and the state: not asked yet, on, off by me, blocked by the phone, iPhone not on the home screen, not supported (rule 26). Never promise a notice the phone did not agree to.
26. **The state words are exact:** «الإشعارات شغّالة على التليفون ده.», «الإشعارات مقفولة.», «التليفون مانع الإشعارات. افتحها من إعدادات المتصفح.», «على الأيفون: ضيف الموقع للشاشة الرئيسية الأول (iOS 16.4 أو أحدث).», «المتصفح ده مبيدعمش الإشعارات.»
27. **WhatsApp:** no chat or note goes to WhatsApp. The nudge for Management's approvals is new work for the main chat (it does not exist today: approvals show only a count), goes to Management's own phone, and is a build note (ruling 2, point 13), not a picture.
28. **Management's own phone notice** for messages is the same as everyone's.

**States and refusals**
29. Every list has: loading «بنجيب…», empty with the next step, error with «جرّب تاني», and the nothing-allowed state: a person without a login right cannot reach any of this (a screen reached by address shows «مفيش عندك صلاحية تفتح الشاشة دي.», the dashboard's existing no-right line, to be reused; open point 5).
30. The refusals the server will answer (names are proposals for the build): message too long, too many files, file too big, file not allowed, too many messages in a short time, the chat no longer allowed (the person left, or lost the right to the order), the message was already hidden. Each says what happened and what to do; the text is kept (`msg.no.*`).
31. **Offline:** the box stays; sending shows «مفيش نت دلوقتي. الرسالة محفوظة عندك، ابعتها لما يرجع.»; the list shows what it had.
32. **The biggest case:** 12 chats with long names, a chat with 200 messages, a message of 1000 characters with a long unbroken word, 3 files in one message, 9 members in a team chat, a Management list of 40 chats: names cut with an ellipsis in rows and wrap in bubbles; long words break (`overflow-wrap: anywhere`); pages of 30.
33. **Tap targets** at least 44 px: rows, the box's buttons, chips, the menu on a message, the divider's jump button. Fields at 16 px so an iPhone does not zoom. The composer sits above the keyboard and the safe area (`env(safe-area-inset-bottom)`). The phone's Back closes the open layer first, then the chat, then the list.
34. **Direction and digits:** counts and times in the page's digits (`POD.num`, `POD.date`, Cairo time); mixed Arabic and Latin text per message by `dir="auto"`.

## 3. Screens

Phone first (360). Key screens drawn; every other state is in words in the last column.

| # | Screen | State shown | Width | What is on it, top to bottom |
|---|---|---|---|---|
| B1 | «المزيد» and «اليوم» | with news (Operations member) | 360 | Left picture: the sheet's first entry «الرسايل» with the number «٣» (before «الموافقات»/«طلباتي للموافقة» and the groups), the bottom bar behind it with «٣» on «المزيد». Right picture: «اليوم» with the quiet card «رسايل مستنياك ٣» and the line «اتذكرت في مكان واحد». Variant in words: Management adds «كل المحادثات» under «التقارير والإعداد»; at zero no number and no card. |
| B2 | Chats list | full, with news | 360 | Title «الرسايل», one help line, the find box, chips «الكل ٧ · واحد لواحد ٥ · فرق ٢» (counts as the other lists), the button «محادثة جديدة» (44 px), the card «شغّل الإشعارات على التليفون ده» (until chosen), then rows: avatar circle with initials (`.na-avatar`), name and role tag, last line («إنت: تمام» / «صورة»), time, a number badge for news, the name bold when new. Rows: «فريق التشغيل» (3 new), «كل الفريق», one-to-one «أمينة المخزن» with «اتشافت» not shown here, a row «الإدارة» (private tag «خاصة»), a row «(مش في الفريق) عضو التسويق» greyed. Loading, error, no match: in words. |
| B3 | Chats list | empty | 360 | Title, help line, no chips, an empty block «لسه مفيش محادثات. ابدأ مع حد من الفريق أو مع فريقك.» and «محادثة جديدة». For a person alone with nobody else on the team: same block with «لسه مفيش حد تاني على الفريق.» Loading «بنجيب المحادثات…», error «المحادثات ماتحملتش. جرّب تاني.» with «جرّب تاني» are described. |
| B4 | New chat | normal, with a search | 360 | A sheet (the dashboard's `.na-sheet`/`fin-sheet` look) with grab line and ✕: title «محادثة جديدة», two segments «واحد لواحد» / «فرق», the find box, people grouped by role heading (`sh.role.*`), each row name, role, a «المحادثة موجودة» tag if a chat already exists (tapping opens it). The «فرق» segment lists the member's teams and «كل الفريق» with the member count. The person who left and the emergency login are not listed. No match, error: in words. |
| B5 | One-to-one chat | with the reading line | 360 | Head: ✕ or back, avatar, name, role tag, the «تفاصيل» button. Fixed line «الإدارة تقدر تقرا المحادثة دي.». Day divider «إمبارح»; two bubbles from the other person; the «جديد» divider; my bubble with an order card «طلب POD-1007»; a photo bubble; a bubble «تم إخفاء رسالة»; under my last message «اتشافت ٢:١٥ م». The box: «ضيف صورة أو ملف», «طلب», text box, «ابعت» (44 px), the hint «من غير أرقام بطاقة ولا كلمات سر ولا بيانات بنك.». States in words: sending (grey), failed (red, «جرّب تاني»), offline, file too big, the person left. |
| B6 | One-to-one with an owner | private line | 360 | As B5 but the fixed line is «المحادثة دي خاصة بينك وبين الإدارة. محدش تاني بيقراها.» in the private tint with a lock icon; the other person is «الإدارة» (role tag). No «اتشافت» ever appears under my messages from the owner's reading (rule 15). |
| B7 | Team chat | with a mention and a file | 360 | Head: «فريق التشغيل», «٥ أعضاء», «تفاصيل». Line «الإدارة تقدر تقرا المحادثة دي.». Bubbles carry the sender's name and role (as `prb-msg-who`), a mention chip «@الحسابات» highlighted when it is me, a PDF tile with name and size, no «اتشافت». The «تفاصيل» sheet (in words): the members with role tags, the line «الإدارة تقدر تقرا المحادثة دي.», `msg.keep`, no leave button (team chats are fixed). |
| B8 | Notes on an order | panel line and thread | 360 | Left: the top of the order panel POD-1007 with the short line «٣ ملاحظات للفريق، واحدة جديدة» (built from `msg.notes.line.*` and `msg.notes.newOne`) (a 44 px row with a chevron) under the status tags. Right: the thread layer: head «ملاحظات الفريق» with ✕, the fixed line «اللي يقدر يفتح الطلب ده يشوف الملاحظات دي. العميل مبيشوفهاش.» in the team tint, the first messages (an old note with a name only), the «جديد» divider, a message with a mention chip and a photo, the box with «@» opening a list of Finance and Operations only, «ضيف صورة»، «ضيف ملاحظة» (`ord.noteAdd`). |
| B9 | Notes on a job | thread | 360 | The job panel at a printer: the short line sits above «اللي حصل»; the layer as B8 with its line «…الشغلانة دي…»; the old note «اتبعتت العينة» as the first message, a photo of the sample, no order card needed. The button «اكتب ملاحظة» of today (`admin-house-jobs.js:981`) opens this layer instead of the small form. |
| B10 | Leave request thread | person and Management only | 360 | A request in «الموافقات» (part A's block «إجازات») with the short line «ملاحظات الإجازة ٢»; the layer with the line «ملاحظات الإجازة دي بين صاحبها والإدارة بس.», two messages (a Catalogue member, Management), no photo button, no «@», a box and «ضيف ملاحظة». The member sees the same thread beside «إجازاتي». |
| B11 | Hiding one's own message | what each side sees | 360 | Five small views of one bubble: the author's menu («اخفي الرسالة»); the one-time confirm; the author's own view (dimmed with «مخفية»); the other member's view («تم إخفاء رسالة»); Management reading (dimmed text with «اتخفت بواسطة {who} (the person's name), النهارده ٢:١٥ م»). |
| B12 | Turn on notices | six states | 360 | A sheet from the «المزيد» row «الإشعارات على التليفون ده» (also the card on B2): the state line and one button. Six small variants: not asked («شغّل الإشعارات»), on («اقفل الإشعارات»), off by me, blocked by the phone, iPhone not on the home screen (with the three steps), not supported. Success toast «الإشعارات اشتغلت ✓». |
| B13 | «كل المحادثات» | Management, with one chat open | 1366 | Side menu with the entry, the list at the start side (filter by person, chips «الكل · واحد لواحد · فرق», rows with both names), the reading pane: the fixed line «القراية من هنا مبتسيبش علامة.», bubbles, the dimmed hidden message with who hid it, no box; no owner chat among the rows. Empty «مفيش محادثات لسه.»; no match «مفيش محادثة للشخص ده.». |
| B14 | The chats screen | member, a chat open | 1366 | Side menu with «الرسايل ٣»; two columns: the list (as B2) and the open chat (as B5); the order card; Enter sends. Phone Back and the layers do not apply; Escape leaves the chat. |

Not drawn, in words only: the chats list loading and error (B2, B3); the person who left (B5 variant: «{name} مش في الفريق دلوقتي. المحادثة للقراية بس.» replaces the box); a team chat's details sheet; the old notes as first messages; a message of 1000 characters; the refusals (rule 30); the offline state; the nothing-allowed screen.

## 4. Words

Keys: `msg.*` for the new screens; `sh.*` for the menu (`i18n-admin-shell.js`); `ord.*` stay where they exist. Placeholders: `{n}` a count, `{who}` a person or role, `{when}` from `POD.date`, `{no}` an order number, `{role}` a role name from `sh.role.*`.
Every counted text has four forms (`.one`, `.two`, `.few`, `.many`; `house.nJobs` in `public/js/i18n.js:1444-1447` is the model).

**Menu, card and count**
| Key | English | Arabic |
|---|---|---|
| `sh.messages` | Messages | الرسايل |
| `sh.chatsAll` | All chats | كل المحادثات |
| `msg.card.title` | Messages waiting for you | رسايل مستنياك |
| `msg.news.one` | 1 chat has news | محادثة واحدة فيها جديد |
| `msg.news.two` | 2 chats have news | محادثتين فيهم جديد |
| `msg.news.few` | {n} chats have news | {n} محادثات فيها جديد |
| `msg.news.many` | {n} chats have news | {n} محادثة فيها جديد |
| `msg.mentioned.one` | You were mentioned in 1 place | اتذكرت في مكان واحد |
| `msg.mentioned.two` | You were mentioned in 2 places | اتذكرت في مكانين |
| `msg.mentioned.few` | You were mentioned in {n} places | اتذكرت في {n} أماكن |
| `msg.mentioned.many` | You were mentioned in {n} places | اتذكرت في {n} مكان |
| `msg.count.max` | 99+ | ٩٩+ |

**The list**
| Key | English | Arabic |
|---|---|---|
| `msg.list.help` | Your chats with the team. Notes on orders and jobs are inside the order or the job. | محادثاتك مع الفريق. ملاحظات الطلبات والشغلانات جوه الطلب أو الشغلانة نفسها. |
| `msg.find` | Find a person or a team | دوّر باسم شخص أو فريق |
| `msg.chip.all` | All | الكل |
| `msg.chip.direct` | One to one | واحد لواحد |
| `msg.chip.teams` | Teams | فرق |
| `msg.new` | New chat | محادثة جديدة |
| `msg.list.empty` | No chats yet. Start with someone from the team or with a team. | لسه مفيش محادثات. ابدأ مع حد من الفريق أو مع فريقك. |
| `msg.list.alone` | There is nobody else on the team yet. | لسه مفيش حد تاني على الفريق. |
| `msg.list.loading` | Getting your chats… | بنجيب المحادثات… |
| `msg.list.error` | The chats didn't load. Try again. | المحادثات ماتحملتش. جرّب تاني. |
| `msg.list.noMatch` | No chat with that name. | مفيش محادثة بالاسم ده. |
| `msg.retry` | Try again | جرّب تاني |
| `msg.row.you` | You: | إنت: |
| `msg.row.photo` | Photo | صورة |
| `msg.row.pdf` | PDF file | ملف PDF |
| `msg.row.hidden` | Hidden message | رسالة مخفية |
| `msg.row.none` | No messages yet | لسه مفيش رسايل |
| `msg.private.tag` | Private | خاصة |
| `msg.left` | (Left the team) | (مش في الفريق) |
| `msg.team.all` | Everyone | كل الفريق |
| `msg.team.of` | {role} team | فريق {role} |
| `msg.members.one` | 1 member | عضو واحد |
| `msg.members.two` | 2 members | عضوين |
| `msg.members.few` | {n} members | {n} أعضاء |
| `msg.members.many` | {n} members | {n} عضو |

**New chat**
| Key | English | Arabic |
|---|---|---|
| `msg.new.title` | New chat | محادثة جديدة |
| `msg.new.direct` | One to one | واحد لواحد |
| `msg.new.team` | Team | فريق |
| `msg.new.helpDirect` | Pick someone from the team. | اختار حد من الفريق. |
| `msg.new.helpTeam` | Pick a team to open its chat. | اختار فريق تفتح محادثته. |
| `msg.new.find` | Find a name | دوّر باسم |
| `msg.new.noOne` | Nobody has that name. | مفيش حد بالاسم ده. |
| `msg.new.exists` | Chat open | المحادثة موجودة |
| `msg.new.err` | The chat didn't open. Try again. | المحادثة ماتفتحتش. جرّب تاني. |

**The chat screen**
| Key | English | Arabic |
|---|---|---|
| `msg.line.mgmt` | Management can read this chat. | الإدارة تقدر تقرا المحادثة دي. |
| `msg.line.private` | This chat is private between you and {who}. Nobody else reads it. | المحادثة دي خاصة بينك وبين {who}. محدش تاني بيقراها. |
| `msg.line.left` | {who} left the team. This chat is read only. | {who} مش في الفريق دلوقتي. المحادثة للقراية بس. |
| `msg.details` | Details | تفاصيل |
| `msg.keep` | Messages are kept. Photos and PDF files are removed 90 days after the chat's last message. | الرسايل بتفضل محفوظة. الصور وملفات PDF بتتشال بعد ٩٠ يوم من آخر رسالة في المحادثة. |
| `msg.ph` | Write a message… | اكتب رسالة… |
| `msg.send` | Send | ابعت |
| `msg.attach` | Add a photo or a file | ضيف صورة أو ملف |
| `msg.attach.order` | Order | طلب |
| `msg.hint` | No ID numbers, passwords or bank details. | من غير أرقام بطاقة ولا كلمات سر ولا بيانات بنك. |
| `msg.sending` | Sending… | بنبعت… |
| `msg.failed` | The message wasn't sent. | الرسالة ماتبعتتش. |
| `msg.drop` | Leave it | سيبها |
| `msg.offline` | No connection now. Your message is saved here. Send it when it is back. | مفيش نت دلوقتي. الرسالة محفوظة عندك، ابعتها لما يرجع. |
| `msg.seen` | Seen {when} | اتشافت {when} |
| `msg.divider.one` | 1 new message | رسالة واحدة جديدة |
| `msg.divider.two` | 2 new messages | رسالتين جداد |
| `msg.divider.few` | {n} new messages | {n} رسايل جديدة |
| `msg.divider.many` | {n} new messages | {n} رسالة جديدة |
| `msg.day.today` | Today | النهارده |
| `msg.day.yesterday` | Yesterday | إمبارح |
| `msg.older` | Show older | اعرض الأقدم (reuse `al.older`, `i18n-admin-activity.js:44`) |
| `msg.order.card` | Order {no} | طلب {no} |
| `msg.order.noRight` | You can't open this order. | مفيش عندك صلاحية تفتح الطلب ده. |

**Hiding and removed files**
| Key | English | Arabic |
|---|---|---|
| `msg.hide` | Hide the message | اخفي الرسالة |
| `msg.hide.ask` | The message will be hidden from everyone and won't be removed. OK? | الرسالة هتتخفي من عند الكل ومش هتتشال. تمام؟ |
| `msg.hide.ok` | Hide | اخفي |
| `msg.hide.cancel` | Keep it | سيبها |
| `msg.hidden` | A message was hidden | تم إخفاء رسالة |
| `msg.hidden.mine` | Hidden | مخفية |
| `msg.hidden.by` | Hidden by {who}, {when} | اتخفت بواسطة {who}، {when} |
| `msg.file.goneImg` | The photo was removed after 90 days | الصورة اتشالت بعد ٩٠ يوم |
| `msg.file.gonePdf` | The file was removed after 90 days | الملف اتشال بعد ٩٠ يوم |

**Notes on the work** (existing keys named with their file line)
| Key | English | Arabic |
|---|---|---|
| `ord.notePh` (existing, `i18n.js:1472`) | e.g. customer called: deliver after 6 pm | مثلًا: العميل كلمنا، التوصيل بعد ٦ المسا |
| `ord.noteAdd` (existing, `i18n.js:1473`) | Add note | ضيف ملاحظة |
| `ord.notes` (existing, `i18n.js:1471`) | Team notes (only the team sees them) | ملاحظات الفريق (الفريق بس اللي بيشوفها): retired when the thread is built; replaced by the two keys below |
| `msg.notes.head` | Team notes | ملاحظات الفريق |
| `msg.notes.line.one` | 1 team note | ملاحظة واحدة للفريق |
| `msg.notes.line.two` | 2 team notes | ملاحظتين للفريق |
| `msg.notes.line.few` | {n} team notes | {n} ملاحظات للفريق |
| `msg.notes.line.many` | {n} team notes | {n} ملاحظة للفريق |
| `msg.notes.none` | No notes yet. Write the first one. | لسه مفيش ملاحظات. اكتب أول واحدة. |
| `msg.notes.newOne` | 1 new | واحدة جديدة |
| `msg.notes.newMany` | {n} new | {n} جديدة |
| `msg.notes.onlyOrder` | Anyone who can open this order sees these notes. The customer doesn't. | اللي يقدر يفتح الطلب ده يشوف الملاحظات دي. العميل مبيشوفهاش. |
| `msg.notes.onlyJob` | Anyone who can open this job sees these notes. The printer or workshop doesn't. | اللي يقدر يفتح الشغلانة دي يشوف الملاحظات دي. المطبعة أو الورشة مبتشوفهاش. |
| `msg.notes.onlyLeave` | These notes are between the person who asked and Management only. | ملاحظات الإجازة دي بين صاحبها والإدارة بس. |
| `msg.notes.leaveHead` | Leave notes | ملاحظات الإجازة |
| `msg.mention.hint` | Type @ to mention someone who can open this. | اكتب @ عشان تذكر حد يقدر يفتح ده. |
| `msg.mention.none` | Nobody else can open this. | مفيش حد تاني يقدر يفتح ده. |
| `hj.log.note` (existing, `admin-house-jobs.js:468`) | stays for old lines until they are moved into the thread | |
| `hj.note.title` (existing, `i18n-admin-house-jobs.js:198`) | stays only if the small form is kept (open point 6) | |

**«كل المحادثات»**
| Key | English | Arabic |
|---|---|---|
| `msg.all.help` | Every chat that Management may read. A chat with an owner in it is private and isn't here. | كل المحادثات اللي الإدارة تقدر تقراها. أي محادثة فيها حد من أصحاب الموقع خاصة ومش هنا. |
| `msg.all.line` | Reading from here leaves no mark. | القراية من هنا مبتسيبش علامة. |
| `msg.all.person` | Person | الشخص |
| `msg.all.anyone` | Everyone | الكل |
| `msg.all.empty` | No chats yet. | لسه مفيش محادثات. |
| `msg.all.noMatch` | No chat for this person. | مفيش محادثة للشخص ده. |
| `msg.all.between` | {a} and {b} | {a} و{b} |

**Notices on this phone**
| Key | English | Arabic |
|---|---|---|
| `msg.push.row` | Notices on this phone | الإشعارات على التليفون ده |
| `msg.push.card` | Turn on notices on this phone | شغّل الإشعارات على التليفون ده |
| `msg.push.help` | You get a notice when someone writes to you or mentions you. | هييجيلك إشعار لما حد يكتبلك أو يذكرك. |
| `msg.push.on` | Notices are on for this phone. | الإشعارات شغّالة على التليفون ده. |
| `msg.push.off` | Notices are off. | الإشعارات مقفولة. |
| `msg.push.blocked` | This phone blocks notices. Open them in the browser's settings. | التليفون مانع الإشعارات. افتحها من إعدادات المتصفح. |
| `msg.push.ios` | On an iPhone: add the site to the home screen first (iOS 16.4 or later). | على الأيفون: ضيف الموقع للشاشة الرئيسية الأول (iOS 16.4 أو أحدث). |
| `msg.push.ios.1` | On an iPhone: 1. Open the dashboard in Safari. | على الأيفون: ١. افتح لوحة التحكم من Safari. |
| `msg.push.ios.2` | 2. Tap the Share button. | ٢. دوس على زرار المشاركة. |
| `msg.push.ios.3` | 3. Choose "Add to Home Screen", then open the dashboard from the new icon. | ٣. اختار "إضافة إلى الشاشة الرئيسية"، وبعدين افتح لوحة التحكم من الأيقونة الجديدة. |
| `msg.push.none` | This browser can't show notices. | المتصفح ده مبيدعمش الإشعارات. |
| `msg.push.turnOn` | Turn on notices | شغّل الإشعارات |
| `msg.push.turnOff` | Turn off notices | اقفل الإشعارات |
| `msg.push.done` | Notices are on ✓ | الإشعارات اشتغلت ✓ |
| `msg.push.err` | Notices didn't turn on. Try again. | الإشعارات ماشتغلتش. جرّب تاني. |

**Refusals (proposals for the build)**
| Key | English | Arabic |
|---|---|---|
| `msg.no.long` | The message is too long. Shorten it. What you wrote is kept. | الرسالة طويلة. قصّرها. اللي كتبته محفوظ. |
| `msg.no.files` | You can add up to 3 files to one message. | تقدر تضيف لحد ٣ ملفات في الرسالة الواحدة. |
| `msg.no.big` | The file is too big. | الملف كبير أوي. |
| `msg.no.type` | Only photos and PDF files can be added. | الصور وملفات PDF بس هي اللي تتضاف. |
| `msg.no.many` | You sent many messages in a short time. Wait a few minutes. What you wrote is kept. | بعتّ رسايل كتير في وقت قصير. استنى كام دقيقة. اللي كتبته محفوظ. |
| `msg.no.gone` | You can't write in this chat any more. | مبقاش تقدر تكتب في المحادثة دي. |
| `msg.no.allowed` | You don't have the right to open this. | مفيش عندك صلاحية تفتح ده. (reuse the dashboard's existing no-right line) |

## 5. What stays exactly as today

- The bottom bar's buttons and order, the top bar (logo, search, the #386 icon), the «المزيد» sheet's order (#293) with «الرسايل» added first, language and sign-out.
- «مشاكل العملاء» is the customers' thread and stays apart: it is shown to the customer and keeps its own words (`prb.*`). Its bubble is the part #386 lifts out (`na-msg`); this spec uses it.
- Toasts (`POD.toast`), `POD.ask`, the activity log, the 15 second refresh, Escape and the phone's Back.
- Printers and workshops are never in a chat and keep WhatsApp or e-mail from the job's own screen; customers keep e-mail and the prepared WhatsApp. No cash on delivery and no «مورد» for a printer or workshop appear anywhere here.

## 6. Open points for the chief of staff (with my recommendation)

1. **Where «الرسايل» sits on a computer.** Recommend: one row at the top of the side menu above the first group, with its count (the sheet's "first" on a phone). The alternative, inside a group, hides the count on a long menu.
2. **One number on «المزيد».** Recommend: the number of #386 plus this count, so the button carries one number; each entry shows its own inside. If #386 is not built first, only this count shows.
3. **Making new groups.** Recommend: not now. Team chats are the six role teams and «كل الفريق»; if Management wants a «طلبات الأسبوع» group later it is a new picture.
4. **An owner's reading leaves no «اتشافت» (rule 15).** Taken literally from ruling 3, point 6, a member writing to an owner never sees that it was read. Recommend: keep it (it is what was decided); say so on B6's help line only if the member asks.
5. **The "no right" line.** Recommend reusing the dashboard's existing text; the build names it. No new key if one exists.
6. **A job's old small note form.** Recommend: remove it once the thread is built, so there is one way to write on a job.
7. **A mention of a person who cannot open the thing.** Recommend: not offered (rule 20); a person who must know is told in a chat with an order card.
8. **The 1000 character limit and 3 files per message** are proposals; the main chat sets the numbers (ruling 2, point 8).

## 7. Build notes (short, not pictures)

- A message model with a chat id, a person id, a time, text, files, a hidden mark with who and when; a read cursor per person and chat; the owner chats flagged private (src/owners.js) and excluded from every list but the two people's.
- The chats and threads in their own files with pages of 30, not in the shop's one JSON file (`src/store.js`).
- A quick refresh (about 4 seconds) while a chat is open; the count on the 15 second refresh.
- The 90 day clean-up job removes files only, leaves the words and a «اتشالت» mark.
- A dashboard home-screen entry that opens `/admin` (today a home-screen copy opens the shop), a push handler in the worker, a subscription per person and device, keys and a sender; the WhatsApp nudge for approvals goes to Management's own phone (CallMeBot reaches only it).
- Old order notes and job notes move into threads as first messages; their authors are names only.
