# Check of the second build file for #306 (handoff-2.md), 5 Dec 2026

## handoff-2.md (checked 5 Dec)

**Verdict line:** READY AFTER THE ROWS (29 rows). Management's four answers are quoted exactly, the cards he read match cards-2.md, the sums 380 and 455 and the fee 50 hold, `black.edge` and `black.help.print` are built nowhere, the code lines are right except the two corrected in rows 25 and 26. The rows move four sets of words he never saw out of the build (checkout line, fee column, dialog line, emails) and name what is built meanwhile; they also move five smaller undrawn texts out.

Length after all rows: 59901 characters (now 59887; limit 62,000).

### Row 1. handoff-2.md

Checkout: the line `delivery.byAfterProof` was never drawn or shown to Management. A new customer-facing sentence is not built from this file (picture first). Checkout keeps today's text; the server counts the date from approval.

OLD:
```
The delivery choices stay as today, but for a cart with a team item each option's line counts from her approval: `delivery.byAfterProof` in place of `delivery.by` (`cart.html:1488-1491`), as the sample's days already work (`withSampleDays`, `app.js:4716`). Not drawn: wording is ours (F8 below).
```

NEW:
```
The delivery choices and their date text stay exactly as today (`delivery.by`, `cart.html:1488-1491`). No new checkout words are built: the line saying the date counts from her approval was never drawn, so it comes as a picture first (`[DESIGN]`). The server counts the date from her approval (F8).
```

### Row 2. handoff-2.md

F8 repeats the new checkout line. Same fix: today's checkout text; emails stay as today until their picture.

OLD:
```
At checkout each delivery option says so (`delivery.byAfterProof`); the order page and the emails show no date before her approval; at approval
```

NEW:
```
Checkout keeps today's date text (a new line is not drawn: picture first); the order page shows no date before her approval; the emails stay as today until their picture comes; at approval
```

### Row 3. handoff-2.md

Wording table: `delivery.byAfterProof` has no source in ux-spec-2 and no picture; delete the row.

OLD:
```
| `gloss.team.proofLater` [m] | The gloss isn't here yet. We'll send you a second proof once our team has placed it. | اللمعة لسه مش موجودة هنا. هنبعتلك بروفة تانية لما فريقنا يحطها. |
| `delivery.byAfterProof` [m] (ours) | Within {days} of your approval of the proof | خلال {days} من موافقتك على البروفة |
```

NEW:
```
| `gloss.team.proofLater` [m] | The gloss isn't here yet. We'll send you a second proof once our team has placed it. | اللمعة لسه مش موجودة هنا. هنبعتلك بروفة تانية لما فريقنا يحطها. |
```

### Row 4. handoff-2.md

Readings 7 and 8 present undrawn words as built; restate them as not built.

OLD:
```
7. **The checkout words for F8** (`delivery.byAfterProof`) and the **dashboard column's words** (`acc.col.glossTeam`) and **`shopEdit.noteNeededGloss`** were not drawn; the words are ours.
8. **Emails**: the day is left out for team orders until her approval; no new words (M8).
```

NEW:
```
7. **Words not drawn** (the checkout line for F8, the dashboard column's name, the dialog's own empty-note line) are not built from this file (see the last list); the fee is a stored setting, checkout and the dialog keep today's words.
8. **Emails** stay as today; leaving the day out of them was never drawn (picture first).
```

### Row 5. handoff-2.md

Main chat questions 4 and 5 recommend building undrawn text. Say what is built meanwhile.

OLD:
```
4. **Checkout for F8:** we recommend `delivery.byAfterProof` in place of the date on each delivery option when the cart has a team item; a cart with team and other items: the whole order waits for her approval (one shipment, as today).
5. **Emails:** we recommend leaving the delivery day out of the order-placed and payment-confirmed emails for an order with a team item; the proof email is today's.
```

NEW:
```
4. **Checkout for F8:** build nothing new at checkout (today's date text). Count the date from her approval on the server (`app.js:5391` recomputes at payment; `notify.js:201` counts from confirmed payment today). A cart with team and other items: the whole order waits for her approval (one shipment, as today). The new checkout line comes as a `[DESIGN]`.
5. **Emails:** leave them as today; the order-placed and payment-confirmed emails keep their delivery day until a picture of the change is approved (`[DESIGN]`); the proof email is today's.
```

### Row 6. handoff-2.md

M8 changes what a customer reads in an email and was never shown; not built from this file.

OLD:
```
For an order with a team item, leave out the day until her approval (no date promised before it). No new words (our reading; main chat question 5).
```

NEW:
```
Not built from this file: the change comes as a picture first (main chat question 5). The emails stay as today.
```

### Row 7. handoff-2.md

Table row for M8 must say it is not built.

OLD:
```
| M8 Emails that state a delivery date | [main] |
```

NEW:
```
| M8 Emails that state a delivery date (not built: picture first) | [main] |
```

### Row 8. handoff-2.md

M2's table label promises a changed date text; checkout is unchanged.

OLD:
```
| M2 Checkout: one tick and its line; delivery date for a team item (F8) |
```

NEW:
```
| M2 Checkout: one tick and its line; delivery text as today, date counted from her approval on the server (F8) |
```

### Row 9. handoff-2.md

The fee column in Accounts and its words (`acc.col.glossTeam`) were never drawn; a new Management screen element needs a picture first. Built meanwhile: a stored setting with default 50 that the server reads.

OLD:
```
So: **yes, a dashboard screen already edits such numbers.** The team's fee is one more field there and needs no picture: **a column «+ فريقنا يحط اللمعة» / "+ Our team places the gloss" in «الأسعار والتكاليف»**, built like «+ كل وجه إضافي» (`admin-accounts.js:477`: a box where the product offers it, «—» elsewhere; `prices.edit`; a staff change waits for Management). Default **50**, on `bizcards` and `foldedcards` (the gloss products); hidden while gloss is switched off. This is our reading of "can be changed from admin panel"; if the main chat finds that the column cannot fit the table's phone rows without a new layout, that layout comes to Management as a picture first (`[DESIGN]`), and until then the fee is a stored setting with default 50 that the server reads (main chat question 2).
```

NEW:
```
So: a dashboard screen already edits such numbers, but the team's fee is **not** added to it from this file: the column was never drawn, so it comes to Management as a picture first (`[DESIGN]`). Built meanwhile: the fee is a stored setting with default **50** on `bizcards` and `foldedcards` (the gloss products) that the server reads for every total; it changes in the stored setting only until the screen is approved (main chat question 2).
```

### Row 10. handoff-2.md

M7: the fee sentence points to the column; and the paper price in the editor's total is in the editor chat's file (`editor.js:6260-6275`; `design.js:182-199` has its own `optionsPrice`).

OLD:
```
and in the editor's total (`// ed:` if shared). Scaling: as option prices (`products.js:4150`). Fee: the «الأسعار والتكاليف» column, default 50 (above).
```

NEW:
```
and in the editor's total (`editor.js:6260-6275`, `unitPrice` and `optionsPrice(sizeId)`: the «editor» chat's file, so tell it the field names; `design.js:182-199` has its own `optionsPrice` for layered products). Scaling: as option prices (`products.js:4150`). Fee: a stored setting, default 50 (above), no dashboard field until its picture.
```

### Row 11. handoff-2.md

Reading 2 states the column as the plan.

OLD:
```
2. **The fee's place in the dashboard** is a column in «الأسعار والتكاليف» (above), read from "can be changed from admin panel". One fee per product, both 50.
```

NEW:
```
2. **The fee** is a stored setting with default 50 for both products, read from "can be changed from admin panel"; its admin screen comes as a picture first (above).
```

### Row 12. handoff-2.md

Question 2 recommends building the column.

OLD:
```
2. **The fee column in «الأسعار والتكاليف»:** we recommend it (one more field, like «+ كل وجه إضافي», no picture). If it does not fit the phone rows without a new layout, keep the stored setting with default 50 and ask for a `[DESIGN]`.
```

NEW:
```
2. **The fee:** build it as a stored setting with default 50 that the server reads; no dashboard column until a `[DESIGN]` is approved.
```

### Row 13. handoff-2.md

Wording table: `acc.col.glossTeam` was never drawn; delete the row.

OLD:
```
| `rv.shopEditHelpGloss` [m] | Opens the customer's design in a new tab. When you save, send it to the customer to approve. | بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه. |
| `acc.col.glossTeam` [m] (ours) | + Our team places the gloss | + فريقنا يحط اللمعة |
```

NEW:
```
| `rv.shopEditHelpGloss` [m] | Opens the customer's design in a new tab. When you save, send it to the customer to approve. | بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه. |
```

### Row 14. handoff-2.md

E8: `shopEdit.noteNeededGloss` was never shown; the dialog keeps today's `shopEdit.noteNeeded` (`i18n.js:1134`).

OLD:
```
the empty-note message `shopEdit.noteNeededGloss`, and only
```

NEW:
```
the empty-note message as today (`shopEdit.noteNeeded`, `i18n.js:1134`), and only
```

### Row 15. handoff-2.md

Wording table: delete the `shopEdit.noteNeededGloss` row.

OLD:
```
| `shopEdit.noteLabelGloss` [e] | What you changed (for the customer) | غيّرت إيه (للعميل) |
| `shopEdit.noteNeededGloss` [e] (ours) | Write what you changed. | اكتب غيّرت إيه. |
```

NEW:
```
| `shopEdit.noteLabelGloss` [e] | What you changed (for the customer) | غيّرت إيه (للعميل) |
```

### Row 16. handoff-2.md

E6: `gloss.team.helpSides` and the counter `gloss.team.count` are not in any approved picture (the file itself lists the help line as not drawn). Not built.

OLD:
```
Help line `gloss.team.help`; with mixed sides add `gloss.team.helpSides`. Team chosen: the note box opens (`gloss.team.note`, placeholder `gloss.team.ph`, counter `gloss.team.count`).
```

NEW:
```
Help line `gloss.team.help` (mixed sides: the same line, no extra words). Team chosen: the note box opens (`gloss.team.note`, placeholder `gloss.team.ph`; no counter: `maxlength` stops typing).
```

### Row 17. handoff-2.md

Wording table: delete `gloss.team.helpSides`.

OLD:
```
| `gloss.team.help` [e] | We place the gloss and send you a proof to approve. Nothing is made before you approve. | هنحط اللمعة ونبعتلك بروفة توافق عليها. مفيش حاجة بتتنفّذ قبل ما توافق. |
| `gloss.team.helpSides` [e] | Only for the sides that are one picture: {sides}. | بس للأوجه اللي صورة واحدة: {sides}. |
```

NEW:
```
| `gloss.team.help` [e] | We place the gloss and send you a proof to approve. Nothing is made before you approve. | هنحط اللمعة ونبعتلك بروفة توافق عليها. مفيش حاجة بتتنفّذ قبل ما توافق. |
```

### Row 18. handoff-2.md

Wording table: delete `gloss.team.count`.

OLD:
```
| `gloss.team.ph` [e] | For example: the name and the logo only, not the border. | مثلًا: الاسم واللوجو بس، من غير الإطار. |
| `gloss.team.count` [e] | {n} of {max} | {n} من {max} |
```

NEW:
```
| `gloss.team.ph` [e] | For example: the name and the logo only, not the border. | مثلًا: الاسم واللوجو بس، من غير الإطار. |
```

### Row 19. handoff-2.md

`black.both` is a new paper line under the choices, in no picture and next to Management's "dont need this sentence"; the wording table row is not built.

OLD:
```
| `black.back` [e] | The back is black too, even if you leave it empty. | ظهر الكارت أسود برضه، حتى لو سبته فاضي. |
| `black.both` [e] | The paper is the same for both faces. | الورق واحد للوشّين. |
```

NEW:
```
| `black.back` [e] | The back is black too, even if you leave it empty. | ظهر الكارت أسود برضه، حتى لو سبته فاضي. |
```

### Row 20. handoff-2.md

E10: the toast `gloss.front.done` was never drawn (c02b is the turn-off toast). Not built; the editor's own undo still works.

OLD:
```
«سيبها»; toast `gloss.front.done` with «تراجع». The buttons stack
```

NEW:
```
«سيبها»; no toast after it (not drawn). The buttons stack
```

### Row 21. handoff-2.md

Wording table: delete `gloss.front.done`.

OLD:
```
| `gloss.front.confirm` [e] | Remove the back's gloss | شيل لمعة الوش الخلفي |
| `gloss.front.done` [e] | The back's gloss is removed. We keep it if you choose “Both sides” again. | لمعة الوش الخلفي اتشالت. هنفتكرها لو اخترت «الوجهين» تاني. |
```

NEW:
```
| `gloss.front.confirm` [e] | Remove the back's gloss | شيل لمعة الوش الخلفي |
```

### Row 22. handoff-2.md

Not-in-file list: it says two undrawn texts are written here; they are not built.

OLD:
```
(its toast is written here, `gloss.front.done`, as the same frame as c02b)
```

NEW:
```
(no toast: not built)
```

### Row 23. handoff-2.md

Same list: the mixed-sides help line is not built.

OLD:
```
(the help line is written, not drawn)
```

NEW:
```
(not built)
```

### Row 24. handoff-2.md

Not-in-file list: the fee control, plus every undrawn text moved out of this file, with what is built meanwhile.

OLD:
```
- A new admin control for the fee, if the column in «الأسعار والتكاليف» needs a new layout.
```

NEW:
```
- The admin field for the fee (a column in «الأسعار والتكاليف» or another); the checkout line for F8 (`delivery.byAfterProof`); emails without the delivery day; the dialog's own empty-note line (`shopEdit.noteNeededGloss`); the note counter; the mixed-sides help line (`gloss.team.helpSides`); the paper line `black.both`; the toast `gloss.front.done`. Each comes as a picture first. Built meanwhile: the fee as a stored setting (default 50), today's checkout text and emails, today's `shopEdit.noteNeeded`; for the rest nothing (the dialog's confirm and the editor's own undo still work).
```

### Row 25. handoff-2.md

E5: `preview.js` is loaded by two pages only (`design.html:171`, `editor.html:531`), and imports `preview3d.js` at `preview.js:1026`.

OLD:
```
`preview.js` is loaded by six pages (`admin.html`, `design.html`, `designs.html`, `editor.html`, `product.html`, `coming-soon.html`) and loads `preview3d.js`: shared
```

NEW:
```
`preview.js` is loaded by two pages (`design.html:171`, `editor.html:531`) and loads `preview3d.js` (`preview.js:1026`): shared
```

### Row 26. handoff-2.md

M5: `admin.js:4409` chooses `rv.shopEditHelp` for Management and `rv.shopEditHelpTeam` for staff; both must be replaced.

OLD:
```
Help line `rv.shopEditHelpGloss` replaces `rv.shopEditHelp` (`admin.js:4409`).
```

NEW:
```
Help line `rv.shopEditHelpGloss` replaces both `rv.shopEditHelp` and `rv.shopEditHelpTeam` for a team item (`admin.js:4409` picks one by role).
```

### Row 27. handoff-2.md

E-question 5 says `artToSwap` is unverified; it was read in code.

OLD:
```
5. **Library art with a light copy** (`artToSwap`, `editor.js:5069`): not verified that it swaps when the paper changes to black. We recommend it does; if not, a dark ready design on black gets `black.check.ink` like any dark word.
```

NEW:
```
5. **Library art with a light copy** (`artToSwap`, `editor.js:5069`): read in code, not run: the swap runs when the paper's ink changes (`editor.js:4862`, `:5307`; `swapArtCopies` `:5083`; ink from `surfaceHex`, `:644-645`), so the black swatch needs a dark `hex`. A dark ready design on black still gets `black.check.ink` like any dark word.
```

### Row 28. handoff-2.md

Footer: branch head is now `8fcc6de0` (src and public unchanged), and the unverified list should say what was read.

OLD:
```
Code on `uiux/design-work` at `c30ada8c`;
```

NEW:
```
Code on `uiux/design-work` at `8fcc6de0`;
```

### Row 29. handoff-2.md

Footer: `artToSwap` read in code; stock noted.

OLD:
```
whether `artToSwap` runs on a paper change; whether the per-colour stock count would count black on its own.
```

NEW:
```
whether the per-colour stock count would count black on its own (`variantKey`, `stock.js:420`, keys stock by colour and size; whether the business cards' blank is kept per colour was not read). `artToSwap` was read in code, not run (E question 5).
```

## Not fixable by a row

- The pictures t01a to t04b still show +100, 430 and 505; the file marks them, so nothing to change, but they must not be shown to Management again without the 50 / 380 / 455 version.
- Without the new checkout line and without emails changed, a customer sees a date at checkout and in two emails that counts from payment, while the server counts from her approval. That is the main chat's to decide; it should go to Management as a picture first. The file says plainly that this is meanwhile.
- Not checked: every English twin picture and a few Arabic ones (t03b, t05a-2 to 4, t05b, t05c, c02b); the contents of ds-check-2.md, ds-consistency-2.md, notes-C.md and notes-D.md beyond searching their keys and numbers; the 3D preview on black and the per-colour stock (both stay unverified in the file); nothing was run in a browser.
- The «editor» chat's brief (`docs/handoff/editor.md`) is not on the branch, so the routing of shared files could be checked only against the file's own table.
