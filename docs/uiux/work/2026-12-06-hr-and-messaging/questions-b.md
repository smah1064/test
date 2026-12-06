# Questions B for Management: team messaging (#384 part B)

Numbered 86 to 89 (part A used 81 to 85; renumbered from 91 to 94 by the chief of staff). Each is a decision only Management can make that #383, the plan and `CLAUDE.md` have
not made. Checked first: `source-issue-383.md`, `source-issue-384.md`, `docs/hr/plan.md`, `CLAUDE.md`, `owner-answers.md`,
the answers of #386 (`../2026-12-06-report-button/owner-answers.md`) and `questions-a.md`.

## 86. How long are messages kept?
The plan says a team member can never delete a message; it does not say how long the shop keeps it, or the photos and PDFs in it.
- **A:** the words are kept for good; photos and PDFs are removed 90 days after the chat's last message (the same rule you chose
  for reports in #386, answer 77 A). The chat says so in one line.
- **B:** everything is kept for good.
- **Recommend A:** it matches your own answer on reports, keeps the history of what was decided, and keeps files (and ID or
  medical photos that slipped in) from piling up. Under A an old photo shows "الصورة اتشالت بعد ٩٠ يوم"; under B nothing is lost and the shop's disk grows with every file.

## 87. Who may start a chat with whom?
- **A:** any team member may start a one-to-one chat with any other, and join the team chats of their own role; you read all of them.
- **B:** a team member may only chat with their own role's team, with Management, and with people on the same order or job;
  Management may chat with anyone.
- **Recommend A:** the team is small, you read every chat anyway, and B needs rules nobody can explain on a phone. Under A the
  storekeeper can message Finance directly; under B they must go through a person in between, or through the order's thread.

## 88. Phone notices at night
Team members' phones will buzz when someone writes to them or mentions them (the plan's phone notice).
- **A:** quiet hours, for example 10 pm to 8 am Cairo time (you set the hours in one box): the count waits, the phone stays silent.
  Your approvals still reach your WhatsApp at any hour, as new orders do today.
- **B:** notices at any hour.
- **Recommend A:** a notice at night on a person's own phone is an after-hours demand on them, and nobody will answer anyway.
  Under A a night message is seen at 8 am with the count on the screen; under B the person is woken for it.

## 89. "Seen" marks
- **A:** none. The chat shows only a count of what is new for the reader. Your reading leaves no mark: the line on the chat
  screen ("الإدارة تقدر تقرا كل المحادثات") is the notice.
- **B:** a small "اتشافت" under a message in one-to-one chats between team members (your reading is still not marked).
- **Recommend A:** fewest saves, no pressure to answer at once, and you stay free to read without being seen. Under B people can
  tell who ignored them.

## Settled by #383, the plan or existing rules (not asked again)
- Option B: "notes on the work (a thread on each order, job and leave request, @mentions) plus one-to-one and team chats in the
  dashboard" ("#383, 9").
- "WhatsApp stays for printers, workshops and customers only" (#383, 9): so they are never in a chat; "a WhatsApp nudge only for
  Management's approvals" (plan).
- "Management can read every chat: yes, and every team member is told so on the chat screen" (#383, 10).
- "stored in the shop's data, never deleted by a team member (hidden only)"; "photos and PDFs with the warehouse photos' size limit";
  "a red count in the menu and a phone notice when the dashboard is on the home screen" (plan).
- Personal data: ID numbers and health papers "for Management only, never sent outside the dashboard" (plan).
- The two protected Management accounts and the shared emergency login keep today's rules (`CLAUDE.md`, 30 Nov).
- Printers and workshops are never suppliers (`CLAUDE.md`, 30 Nov); the leave-decision WhatsApp is part A's question 81.
- Pictures first, the code only after his yes; the cheaper model for this work (`owner-answers.md`, 6 Dec 17:31).

## For the chief of staff to rule (design choices, with my recommendation)
1. **Where chats live on a phone:** option 1 of the study: «الرسايل» first inside «المزيد», its count on «المزيد» (built with #386's
   count), a card on «اليوم», and the notes inside each order and job. Not on the bar, not a second top-bar icon.
2. **How a thread opens from an order or a job:** a short line near the top of the panel ("ملاحظات الفريق ٣، ١ جديدة") opening the
   thread as a layer on top of the panel (phone Back closes it first). Not text added at the panel's foot. The order's 500-character,
   50-note cap and the job's 80-line log must be lifted for the thread to keep its start.
3. **One shared bubble:** the answer bubble B1 of #386 (`na-msg`), plus a composer, a "new" divider, a mention chip and a file tile.
   A private team thread gets a fixed line "الفريق بس اللي بيشوف ده" and a different tint from the customer thread, which says «هيظهر للعميل».
4. **Hiding:** a person hides only their own message; others see "تم إخفاء رسالة"; Management sees the text, dimmed, with who hid
   it and when; the author sees their own marked. No editing in the first version.
5. **@mention:** only people who may open the thing (Catalogue, Marketing and the storekeeper cannot open orders, so they are not
   offered there); a mention in a one-to-one chat adds nothing.
6. **Leave-request thread:** visible only to the person and Management; no @mention; no files (the medical paper stays in part A's
   Management-only place). Matches #383 item 2.
7. **Customer data:** a chat carries an order as a link card «طلب POD-1001» (number only; opens only if the reader may); one hint line
   under the box: no ID numbers, passwords or bank details. Nothing is blocked.
8. **Files:** photos as the warehouse takes them (15 MB in, saved at 1600 px); **PDF capped at 5 MB** (a PDF cannot be shrunk; part
   A recommends 5 MB for documents too). The plan's "warehouse photos' size limit" taken as the 15 MB for photos only. Differs
   from the plan's wording slightly: I recommend it, the chief of staff to confirm.
9. **The emergency login:** reads and replies in threads («الإدارة (دخول الطوارئ)»), cannot start a one-to-one chat or be mentioned
   (it is a shared password, not a person). It has no phone notice.
10. **Management reader:** «كل المحادثات» for Management only, filter by person, hidden text shown dimmed; opening it leaves no mark
    (answer to 89 A).
11. **Notices:** one count, the same number in three places (the «المزيد» button, the «الرسايل» entry, the «اليوم» card); the phone notice
    is a separate step, "شغّل الإشعارات على التليفون ده", with its state shown (on, off, blocked, "iPhone: add to home screen first").
12. **A person who left:** shown «(سيب الشغل)», their chats read-only, still read by Management.
13. **WhatsApp:** the nudge for approvals goes to Management's own phone (the one CallMeBot line that exists); say so on the Approvals
    screen. Not drawn as a team feature.
14. **Quick refresh:** about 4 seconds while a chat is open, 15 seconds elsewhere (a note for the build, not a picture).
15. **Words:** «الرسايل» / "Messages", «ملاحظات الفريق» / "Team notes" (existing `ord.notes`), «كل المحادثات» / "All chats", never «شات»
    in the interface; keys `msg.*`, notes keep `ord.*` where they already exist.
