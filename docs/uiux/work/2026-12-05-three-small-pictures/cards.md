# Three small dashboard pictures: the text of cards R1, R2, R3a and R3b

UX designer, 5 Dec 2026. Written against `brief.md`, `rulings.md` (1 to 10; later ones win), `ux-spec.md` (its last
section "Changes after the first drawing" wins) and `qa-verdict.md`. The frames are being redrawn, so every sentence
below comes from the spec, not from the pictures. Everything between the two lines below is what the owner reads.

---

**Three small fixes on «الإنتاج», drawn now because you said "Dont wait for the reset".**
**Reply with "yes for all", or a no for any of them by its number (R1, R2, R3a, R3b).**
**A yes approves the design only. It goes to the main chat for building only after you also say "send it".**
**The pictures are in Arabic on a phone; each has an English twin, and all but two have a computer twin.**

## R1. Should «الإنتاج» show the orders nobody paid and the transfers to check as two tiles and two lists?

- **Today:** one tile «مستني الدفع» / "Waiting for payment" counts two different things together: orders nobody has
  paid, and orders whose customer sent a transfer that has not been checked yet. In the test copy it says 5, while
  «كل الطلبات» says «٣ طلبات مستنية الدفع، تحويلين للمراجعة». The list under it mixes both.
- **After:** two tiles and two lists, each number matching its own list:
  1. «مستني الدفع» / "Waiting for payment" (3): orders nobody has paid. It waits for the customer. Its list stays first,
     with today's line «طلبات بالدفع المقدّم لسه ماتدفعتش: مش هتتبعت لمطبعة أو ورشة غير لما تعلّم إن الفلوس وصلت.»
  2. «تحويلات للمراجعة» / "Transfers to check" (2): the customer sent a transfer. Finance checks it (Management can
     too). Its list comes right after, with «العميل بعت التحويل والحسابات لسه ماأكّدتوش: مش هيتبعت لمطبعة أو ورشة غير
     لما يتأكّد.» / "The customer sent a transfer and Finance has not confirmed it yet: it is not sent to a printer or
     workshop until it is confirmed."
  Pressing a tile shows only its list, with «بتعرض: التحويلات اللي للمراجعة بس (طلبين)» / "Showing: transfers to
  check only (2 orders)" and «اعرض الكل ✕» / "Show all". A tile and list with nothing in them are not shown.
- **Your yes also covers:** only Operations and Management see «الإنتاج»: Operations sees both lists without amounts
  and without «راجع الدفع» / "Check the payment"; Management sees both. Finance checks transfers from its own pages, as
  today. The tag «تحويل للمراجعة» is no longer repeated on every row of the second list (its heading says it); it stays
  in «الطلبات». On a phone the new tile sits in the sliding row and is not on the first screen, like «مستني الدفع»
  today. Same rule as «كل الطلبات», so the two screens agree.
- **The other way (not drawn):** keep one tile and rename it «مستني فلوسها» / "Waiting for money". One tile fewer, but
  its number still joins two different jobs.
- **Changes something you approved?** It touches card 16's group: «مستني الدفع» is still first, each order with its
  customer's name, now with a second group beside it.
- **We recommend:** yes. Each number then matches its list, and everyone sees whose move it is: the customer's or
  Finance's.
- **Effort:** small.
- **Pictures:** `q1a-before-ar-360.webp` BEFORE: one tile, one mixed list · `q1b-after-ar-360.webp` AFTER: two tiles,
  two lists · `q1b2-after-first-screen-ar-360.webp` AFTER: the first screen on a phone · `q1d-filter-check-ar-360.webp`
  AFTER: «تحويلات للمراجعة» pressed · `q1c-zero-transfers-ar-360.webp` AFTER: no transfers to check ·
  `q1c-zero-unpaid-ar-360.webp` AFTER: no unpaid orders.

## R2. When the send panel opens for one piece only, should it say why and what to do next?

- **Today:** with several pieces ticked, «ابعتهم مع بعض» / "Send them together" sometimes opens the send panel for
  the first piece only, because their blanks cannot go in one send. Nothing says why.
- **After:** one line at the top of the panel: «فتحنا «…» لوحدها: الخامة السادة بتاعة القطع دي مش بتتبعت مع بعض
  دلوقتي. الباقي لسه متعلّم: بعد دي اضغط «ابعتهم مع بعض» تاني.» / "Opened “…” on its own: the blanks of these pieces
  can't go in one send yet. The rest stay ticked: after this one, press “Send them together” again."
- **Your yes also covers:** the other pieces stay ticked, as you approved in card 23. After this piece is sent, the bar
  shows the rest («قطعتين متعلّمين» / "2 ticked", or «قطعة واحدة متعلّمة» / "1 ticked" as in the picture) and the button opens the next one, with the same line while two or
  more remain. With one piece ticked, no line. (Closing the panel without sending keeps every tick: not drawn.)
- **Changes something you approved?** No: cards 4, 21 and 23 stay as approved. The line only explains it.
- **We recommend:** yes.
- **Effort:** small.
- **Pictures:** `q2a-before-ar-360.webp` BEFORE: the panel with no word why · `q2b-after-ar-360.webp` AFTER: the line at
  the top · `q2c-after-closed-ar-360.webp` AFTER: the first piece sent (a simulation), the other piece still ticked, the bar «قطعة واحدة متعلّمة» · `q2d-after-three-ar-360.webp`
  AFTER: three ticked, the first opened alone (the three ticks are seen in the computer picture; on the phone the panel covers them).

## R3. Should the team be told before «إرسال» / "Send", not after?

Today the team picks the files and a day, presses «إرسال», and only then is refused. Sending pieces of several
orders together is still not possible; this only says so earlier.

### R3a. Pieces of two orders ticked: should the bar say so at once, with the button off?

- **Today:** pieces of two orders can be ticked; the panel opens; after «إرسال» a red line says «دلوقتي بس قطع طلب
  واحد تتبعت مع بعض.»
- **After:** as soon as pieces of a second order are ticked, the bar says «دلوقتي بس قطع طلب واحد تتبعت مع بعض. شيل
  علامات قطع الطلبات التانية عشان تكمّل.» / "Pieces of one order only can be sent together for now. Untick the pieces
  of the other orders to go on." and «ابعتهم مع بعض» is greyed. Untick them, and the button turns on (not drawn).
- **Your yes also covers:** nothing is unticked for the team. «شيل العلامات» / "Untick all" works as today. The greyed
  button can still be reached from the keyboard and read aloud with the reason. The server's refusal stays as a
  backstop. If you later approve card 4's rule for pieces of several orders, this greyed state goes.
- **Not covered:** card 4's rule for pieces of several orders (still owed as its own picture).
- **Changes something you approved?** No: cards 4, 21 and 23 stay as approved.
- **We recommend:** yes.
- **Effort:** small.
- **Pictures:** `q3a-before-ar-360.webp` BEFORE: refused only after «إرسال» · `q3a-after-ar-360.webp` AFTER: two
  orders ticked, the line and the greyed button · `q3a-after-focus-ar-360.webp` AFTER: the greyed button reached from
  the keyboard.

### R3b. Several pieces to a place that prefers e-mail: should e-mail be greyed and WhatsApp chosen?

- **Today:** e-mail is chosen; after «إرسال» a red line says «القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على الإيميل
  ابعتهم واحدة واحدة.»
- **After:** the e-mail choice is greyed with «(واحدة واحدة بس)» / "(one at a time only)" beside it, WhatsApp is
  chosen, and the same sentence shows in small grey under the choices: «القطع مع بعض بتتبعت على الواتساب دلوقتي؛ على
  الإيميل ابعتهم واحدة واحدة.» / "Several pieces go by WhatsApp for now; by e-mail, send them one at a time."
  «إرسال» then works.
- **Your yes also covers:** one piece alone still goes by e-mail as today. The server's refusal stays as a backstop.
- **Changes something you approved?** No: cards 4, 21 and 23 stay as approved.
- **We recommend:** yes.
- **Effort:** small.
- **Pictures:** `q3b-before-ar-360.webp` BEFORE: e-mail chosen, refused after «إرسال» · `q3b-after-ar-360.webp` AFTER:
  e-mail greyed with its reason, WhatsApp chosen.

## Not drawn

- Management's own view of R1: it differs only by the amounts and «راجع الدفع» on each row.
- Card 4's rule for pieces of several orders: still owed as its own picture.

---

## Notes for the chief of staff

1. **R3 is split into R3a and R3b** (as cards 24a and 24b were): he may want one and not the other. The reply line
   names R1, R2, R3a, R3b.
2. **No picture was opened:** the frames are being redrawn; every sentence is from ux-spec.md (last section first).
   Please have the captions checked against the final frames, especially q2c-after-closed (I described it as "panel
   closed, the pieces still ticked", from QA finding 1 and the spec's "panel closed without sending" state) and
   whether R1's after frame shows Operations' view (I wrote "Not drawn: Management's own view", as you asked).
3. **The pictures are cited at 360;** each also has a -1366 twin (q1b2 and q2c are 360 only). Add the computer files
   if the script needs them.
4. **«(واحدة واحدة بس)»'s English** "(one at a time only)" is the spec's key text. The e-mail and WhatsApp chips' own
   English labels are not quoted (not in the spec).
5. **"In the test copy it says 5"** comes from the spec ("Result today: 5 on the tile, 3 + 2"); no time of day, no
   people's names used.
6. **QA notes taken in:** finding 9 (the new tile off the first screen on a phone) is said in R1; finding 11 (the
   greyed state goes if card 4's rule is later approved) is said in R3a.
