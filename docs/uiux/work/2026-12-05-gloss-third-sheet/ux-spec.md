# UX spec: raised gloss, third sheet (#306)

UX designer, 5 Dec 2026. Reading and writing only. Read first: `brief.md`, `../2026-12-05-raised-gloss/` (`ux-spec-2.md`, `rulings.md` 1 to 31, `handoff-2.md` "Not in this file", `owner-answers.md`, `recheck/live-0147036-B.md` finding 1), and today's code (lines below were read on this branch, which has the live merge).

Standing: the name «لمعة بارزة 3D»; ruling 26's team cart line; fee EGP 50; no extra days; a team item's date counts from her approval of the gloss proof; black printed on white, no help line, no word about a white edge; «بينتج مخصوص ليك»; «المطبعة / الورشة»; prepayment only. Where I say "editor chat" I mean the «editor» chat; "main chat" as in `docs/handoff/editor.md`. Prices and counts are placeholders.

---

## 1. Part A: the gloss choice in the cart, proof, order page, dashboard and emails

**Today.** One string builds it for every place. `withOptions` (`src/app.js:4267-4272`) joins the size label and the **choice name** of every option kept on the design with « · ». For gloss the choice name is a bare «الأمام» / "Front" (`src/products.js:1098-1100`; "No gloss" is not kept). That string is stored as `size.label` and shown by: the cart (`cart.html:507`, `:514`, `:690`), the proof's size row (`proof-ui.js:139`), the order page (`order.html:511`), the dashboard's colour and size row (`admin.js:4507`), and the emails (`notify.js:189`). Result (re-check B, finding 1): «أبيض مطفي، ١٠٠ كارت · الأمام · سلوفان مط»; English "Matte white · 100 cards · Front · Matte lamination · Front" (the last one is the print side).

**Proposal (one place, every screen).** In `withOptions`, the gloss option contributes **its name, then the side**, and for a team item a third part. Same shape as ruling 26.

| Item | English | Arabic |
|---|---|---|
| Front, she places it | Matte white, 100 cards · 3D raised gloss · Front · Matte lamination | أبيض مطفي، ١٠٠ كارت · لمعة بارزة 3D · الأمام · سلوفان مط |
| Both sides | …· 3D raised gloss · Both sides · … | …· لمعة بارزة 3D · الوجهين · … |
| Front, our team places it (ruling 26, unchanged) | …· 3D raised gloss · Front · our team places it · … | …· لمعة بارزة 3D · الأمام · فريقنا هيحطها · … |
| One side placed by the team, the other by her (see 5) | …· 3D raised gloss · Both sides · our team places the front · … | …· لمعة بارزة 3D · الوجهين · فريقنا هيحط الوش الأمامي · … |

| Key | English | Arabic |
|---|---|---|
| `gloss.name` (existing) | 3D raised gloss | لمعة بارزة 3D |
| `gloss.line.team` | our team places it | فريقنا هيحطها |
| `gloss.line.teamSide` | our team places the {side} | فريقنا هيحط {side} |

`{side}` uses the sentence words `gloss.side.*` («الوش الأمامي» / "front"). The proof's own row «لمعة بارزة 3D» = «الأمام» (`gloss.proofSummary`) stays; the size row then repeats it, which is acceptable (same words, no conflict).
*Alternative (two lines):* a colon, «لمعة بارزة 3D: الأمام» / "3D raised gloss: Front", binds the side to the name even better, but it breaks ruling 26's line.

**States to draw (extend):** `t02b-cart` (team) and a new plain-gloss cart line, 360 AR and EN; the order page `t03c` item line; the dashboard row of `t04a-review` (1366); the English order page line (1366) that showed "Front" twice. Existing papers: «أسود مطفي» shows as the colour, unchanged.
**Builds:** main chat only (`withOptions`, one change; the team part waits for the editor chat's team option, E6). Old orders keep their stored text (no gloss order exists: the switch is off).

---

## 2. Part B1 and B5 to B6: small messages in the editor

**B1. After "both sides" becomes "front".** Today none: the dialog (`c02c`) confirms, then nothing (handoff-2 E10: "no toast"). Proposal: the toast from `ux-spec-2` changes §1, in the stage's one toast container (ruling 22), with «تراجع».
| Key | English | Arabic |
|---|---|---|
| `gloss.front.done` | The back's gloss is removed. We keep it if you choose “Both sides” again. | لمعة الوش الخلفي اتشالت. هنفتكرها لو اخترت «الوجهين» تاني. |
| `gloss.undo` (existing) | Undo | تراجع |
States: after `c02c`, price bar 380 → shown; 360 and 1366.

**B5a. The save dialog's own empty-note line.** Today `shopEdit.noteNeeded` (`i18n.js:1134`) says «…ليه ينفع يتطبع من غير ما نسأل», which talks about printing without asking, a button a team item does not have. Proposal:
| Key | English | Arabic |
|---|---|---|
| `shopEdit.noteNeededGloss` | Write what you changed in the gloss. The customer sees it with the proof. | اكتب غيّرت إيه في اللمعة. العميل هيشوفه مع البروفة. |
States: `t04c` with the empty box and the message, 1366. Builds: editor chat.

**B5b. The note counter and the mixed-sides help.**
| Key | English | Arabic |
|---|---|---|
| `gloss.team.count` | {n} of {max} | {n} من {max} |
| `gloss.team.countFull` | That's the limit. | وصلت للحد الأقصى. |
| `gloss.team.helpSides` | Only for the sides that are one picture: {sides}. | بس للأوجه اللي صورة واحدة: {sides}. |
The counter shows from the first character (muted, under the box; at 500 the text `countFull` in the error colour, with the words, never colour alone). Typing stops at 500 (`maxlength`). `helpSides` sits under `gloss.team.help` (`t01a`), only when one glossed side is not one picture. States: `t01a` (typed note with counter), `t01b` (the limit), 360 and 1366 AR and EN. Builds: editor chat.

**B6. One side placed by the team, the other by her.**
- Sheet: the group shows (help line + `helpSides` with «الوش الأمامي»); chips as `t01a`.
- Canvas: the one-picture side has no «لمعة» half; the line `gloss.team.printNote` takes the pill's slot (as `t02a`). The other side keeps its pill, tint and meter.
- Cart line: `gloss.line.teamSide` (§1).
- She adds words to the one-picture side: the choice goes back to her **for that side**, with the toast below and «تراجع»; the note is kept hidden (as parts are in 4.6).
| Key | English | Arabic |
|---|---|---|
| `gloss.team.resetSide` | The {side} is no longer one picture, so we gave its gloss back to you. | {side} مابقاش صورة واحدة، فرجّعنا لمعته عليك. |
| `gloss.team.reset` (existing, when it was the only side) | Your design is no longer one picture, so we gave the gloss back to you. | تصميمك مابقاش صورة واحدة، فرجّعنا اللمعة عليك. |
*Alternative (two lines):* ask first with a dialog. Not recommended: she only typed a word, and undo is one tap.
States (extend `t01a`, `t01c`, `t02a`, `t02b-cart`; new frames): mixed sheet, mixed canvas (both tabs), the reset toast, the mixed cart line; 360 AR and EN, one at 1366. Builds: editor chat (sheet, canvas, toast); main chat (cart line, §1).

---

## 3. Part B2 and B3: words that must not say "ready" for a team item

**Today (three places say it).**
- The design's check chip: «✓ جاهز للطباعة» / "Ready to print" (`check.ok`, `i18n.js:1100`; `editor.js:7103`), untrue while the gloss is still with the team.
- The cart's proof line: a team item has `review.needed`, so it reads «⚠ فريقنا هيراجعه قبل الطباعة» (`cart.proofLine.check`, `i18n.js:1271`; `cart.html:712`). Not wrong, but it is not what happens: the team places the gloss first.
- The proof's status head «جاهز للطباعة» (`proof.st.pass`, `i18n-proof.js:57`, with `proof.st.passText` under it).
- The first proof's hint «عملنالك بروفة جديدة…» (`item.awaitingHint`, `i18n-proof.js:175`; `.make` at `:178`) says "a new proof", but for the first proof there was no old one.

**Proposal: team-item variants, used only when the item has a team side and no problem of its own (problems still win, as today).**
| Place | Key | English | Arabic |
|---|---|---|---|
| Design chip | `check.okTeam` | ✓ Fine. Our team places the gloss | ✓ تمام. فريقنا هيحط اللمعة |
| Cart line | `cart.proofLine.team` | ✓ Our team places the gloss and sends you a proof | ✓ فريقنا هيحط اللمعة ويبعتلك بروفة |
| Proof status head | `proof.st.passTeam` | Checks passed | الفحص تمام |
| First proof (order page, email) | `item.awaitingHint.team` | Our team placed the gloss on your design. Check the proof and approve it. Your order then goes to the printer or workshop. | فريقنا حط اللمعة على تصميمك. راجع البروفة ووافق عليها. بعدها الطلب بيروح للمطبعة أو الورشة. |
| Proof after a change | `item.awaitingHint.teamAgain` | We changed the gloss as you asked. Check the new proof and approve it. | عدّلنا اللمعة زي ما طلبت. راجع البروفة الجديدة ووافق عليها. |
No days, no "printing starts" claim. The chip text is longer than «جاهز للطباعة»; at 360 it may take two lines inside the chip (the chip grows, as «{n} للمراجعة» does).
*Alternative (two lines):* keep «جاهز للطباعة» and add a second line under the chip. Not recommended: the chip is the one word people read.

**States to draw:** `t02a-canvas` with the new chip (360 AR/EN); `t02b-cart` with the new proof line; `t02c-checkout-proof` head; `t03c-proof-waiting` first proof, and a frame after a change (`t03d`); 360. **Builds:** editor chat (chip: `editor.js:7103`, `i18n-gloss.js`); main chat (`cart.html:712`, `proof-ui.js:105-110`, `i18n-proof.js`, order page hint).

---

## 4. Part B4: the black card's messages

**Locked background.** Today nothing (`black.locked` is only in the build file). Where she can meet it: the layers list row «خلفية سودا» (the canvas's Background object is not selectable: `editor.js` `pickable` skips it), and the delete attempt. Proposal: one stage message, with an action.
| Key | English | Arabic |
|---|---|---|
| `black.locked` | The black background is part of the black card. Change the paper to remove it. | الخلفية السودا جزء من الكارت الأسود. غيّر الورق لو عايز تشيلها. |
| `black.locked.go` (button, 44 px) | Change the paper | غيّر الورق |
The button opens the sheet at the paper row. *Alternative (two lines):* text only, no button.

**A dark logo or photo on black.** Today the dark-ink check covers text and drawings only (`editor.js` `check.inkOnColour`; handoff-2 E3 leaves images out). Proposal: warn for a **logo with a transparent background** whose solid pixels are mostly dark (about `{pct}`% darker than `{lum}`, the same colour read as `POD_LOGO.logoColours`, `logo-check.js:48`); **no warning for photos** (they carry their own background, so they stay visible). Level: warn, red dashed outline on the logo, in the list; not a stop.
| Key | English | Arabic |
|---|---|---|
| `black.check.logo` | {name} is dark and will hardly show on the black card. Use a light version of the logo. | {name} غامق ومش هيبان تقريبًا على الكارت الأسود. استخدم نسخة فاتحة من اللوجو. |
**States:** `b02b-print-black-layers` + the locked message and button; `b02c-ink-warning` with a dark logo and the new line; 360 AR and EN. **Builds:** editor chat.

---

## 5. Part B7: the order email's opening. No change

`thanksBody` «استلمنا طلبك وهنبدأ نعمل كل قطعة مخصوص ليك» / "We have received it and will make each item just for you" (`notify.js:78`, `:106`) and the payment email's «هنبدأ نعمل كل قطعة» (`:859`) say nothing about where or when, so they do not claim printing in house, and for a team order they stay true: the making starts after her proof, and the proof request follows by message. The owner's #264 words stay. Not in the pictures.

---

## 6. Part C: the team's side

**C1. Review as Operations sees it. No change.** The Review card shows no amounts at all (`rvRow`, `admin.js:4483-4497`: reason chips, payment state, her note; the server also strips money for roles without `orders.amounts`, `app.js:7478`). Operations and Management see the same card and the same buttons for a team item; the fee is on no screen of Review. A member who may only look sees the existing read-only line (`role.reviewReadOnly`, `admin.js:4665`). Nothing to draw.

**C2. The team's card: not paid yet, and after she asks for a change.**
- *Not paid:* the reason chip, the pill «مستنية الدفع» (`dpay.pill.waiting`), and under it `rv.glossTeam.waitPay` (existing, handoff-2 M5). **The edit button «عدّل التصميم في المحرر» is disabled** with that line beside it (pattern `admin.js:1711`, as «وافق على الطباعة»): staff time starts after the transfer is confirmed (F5, Management: yes). It turns on when the pill says «مدفوع».
- *After a change request:* the item is back in the team's list. Her words in the card's note block under a new heading; the edit button on; «وافق على الطباعة» disabled with `rv.glossTeam.noApproveAgain` (not `noApprove`: she has seen the gloss, only the changed one is unseen); and from the **second** change on, one line about the fee (F4: one change is included).
| Key | English | Arabic |
|---|---|---|
| `rv.glossTeam.changeNote` | What the customer asks to change | اللي العميل عايز يتغيّر |
| `rv.glossTeam.round2` | This is the second change to the gloss. The fee covers one change: talk to the customer before you go on. | ده التعديل التاني على اللمعة. الأجر بيشمل تعديل واحد: كلّم العميل قبل ما تكمّل. |
| `rv.glossTeam.waitPay` (existing) | Not paid yet: start when the transfer is confirmed. | لسه ما اتدفعش: ابدأ لما التحويل يتأكد. |
| `rv.glossTeam.noApprove` (existing; only before the team's first proof) | The customer hasn't seen the gloss yet. Place it and send the proof first. | العميل لسه ما شافش اللمعة. حطها وابعتله البروفة الأول. |
| `rv.glossTeam.noApproveAgain` | The customer hasn't seen the changed gloss yet. Change it and send the new proof first. | العميل لسه ما شافش اللمعة بعد التعديل. عدّلها وابعتله البروفة الجديدة الأول. |
**States (extend `t04a-review`, 1366, AR and EN, one frame at 360):** unpaid; change asked (first); change asked (second, with the fee line). **Builds:** main chat (`admin.js`, `i18n-review.js`, server state).

---

## 7. The sheet's notes: not in this sheet
Black on other products; the card black all through (later, his decision); gloss on the other 17 products (holes, spines, folders, the biggest case); the payment-confirmed email (approved with the fee note). Said on the sheet.

## 8. Questions for Management (yes or no)

| # | Question | Recommend | Effort | Builds |
|---|---|---|---|---|
| 1 | The gloss choice reads «لمعة بارزة 3D · الأمام» everywhere (cart, proof, order page, dashboard, emails), and the team item «… · فريقنا هيحطها»? | Yes | Small (one place) | Main chat |
| 2 | A team item never says «جاهز للطباعة» before her proof: the chip, the cart line, the proof's head and the first proof's hint get their own words (§3)? | Yes | Small | Editor chat (chip); main chat (the rest) |
| 3 | The black card's two messages: tapping the locked background (with «غيّر الورق»), and a warning for a dark logo on black (photos not warned)? | Yes | Small | Editor chat |
| 4 | Small editor messages: the toast after "both sides" becomes "front", the dialog's own empty-note line, the note counter (1 to 500), and the mixed-sides help line? | Yes | Small | Editor chat |
| 5 | One side placed by the team, the other by her: cart line «فريقنا هيحط الوش الأمامي», and the choice going back to her (with undo) when she adds words to a one-picture side? | Yes | Medium | Editor chat; main chat (cart line) |
| 6 | The team's card: unpaid shows the edit button off with the reason; after a change request her words show, and from the second change a line reminds the team the fee covers one? | Yes | Small | Main chat |

Dropped, with no change: the email's opening (§5) and the Operations view of Review (C1).

## 9. Frames to draw (Arabic first, English twin; 360 unless said)
`a1` plain-gloss cart line and English order page line (1366); `a2` `t02b` extended with the team line; `b1` toast after both→front (+1366); `b2` `t04c` empty-note line (1366); `b3` `t01a`/`t01b` counter and limit; `b4` mixed sheet, mixed canvas (both tabs), reset toast; `b5` team chip, cart line, proof head, first proof and "after change" proof (`t02a`, `t02b`, `t02c`, `t03c`, `t03d`); `b6` locked-background message with button, dark-logo warning (`b02b`, `b02c`); `c1` `t04a` unpaid, change asked, second change (1366, one at 360). About 11 frames; fewer if grouped.

## 10. What I read in the code
`src/app.js:4267-4272`, `:7478`; `src/products.js:1090-1103`, `:4119`; `public/cart.html:507`, `:514`, `:690`, `:706-714`; `public/order.html:316`, `:511`; `public/js/proof-ui.js:105-110`, `:139`; `public/js/i18n.js:1100`, `:1134`, `:1271`; `public/js/i18n-proof.js:57-59`, `:174-178`; `public/js/editor.js:7095-7104`; `public/js/logo-check.js:48`; `public/js/admin.js:1711`, `:4474-4497`, `:4507`, `:4665-4690`; `src/notify.js:78`, `:106`, `:189`, `:859`; `public/js/i18n-gloss.js` (no team, black or front keys yet: the editor chat's E-items are not built).
Not verified: how the editor chat will store the team choice (so `withOptions` needs its field name from E6); the exact dark-logo threshold.

## 11. Open points for the chief of staff
1. Ruling 26's « · » joins the name and the side; I kept it (the colon is the alternative in §1). If you prefer the colon, ruling 26's team line changes with it.
2. `withOptions` builds the label in the main chat, but the team part depends on the editor chat's team option: name the field in the build file.

## Change after the sheet was assembled

The reason line beside the disabled «وافق على الطباعة» has two versions, because "the customer hasn't seen the gloss yet" is false once she has answered a proof:
- `rv.glossTeam.noApprove` is shown **only before the team's first proof is sent** (status review, no proof sent yet; `t04a`, h6a).
- `rv.glossTeam.noApproveAgain` is shown **after she asked for a change**, until the team sends the new proof (h6b, h6c). When the new proof is sent the existing text for a proof waiting for her applies (`rv.awaitingNote`).
- English: "The customer hasn't seen the changed gloss yet. Change it and send the new proof first."
- Arabic: «العميل لسه ما شافش اللمعة بعد التعديل. عدّلها وابعتله البروفة الجديدة الأول.»
Same place, same pattern (`admin.js:1711`); the server's `glossTeamNotYet` is unchanged. Nothing else is changed.
