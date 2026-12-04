# The life of an order: notes on the picture

Source: only `study/verify/process-order.md` sections B (flow), C (exceptions), D (hand-offs) and E (questions).
Look: the core tokens and the tone pairs of `docs/uiux/reference/design-system.md` §1.1 and §1.2, and the Cairo font
loaded from `public/fonts/files/` (local files). Nothing new was added to the design system.

Built by `/tmp/claude-0/s/648517087483/scratchpad/admin/process-draw/build.js` (writes `index.html`) and
`render.js` (Playwright, 390 px wide, deviceScaleFactor 2, one PNG per sheet). Checked by the script: no console
or loading errors, no sideways scroll (scroll width 390), smallest text 14 px, every sheet under 2,300 px.

## The pictures

Four pages, seven pictures: pages 1, 2 and 3 are each too long for one picture and are split in two. Each picture
says "Page N of 4 · part n of 2" at the top, so the page numbers the owner reads stay 1 to 4 (and "pages 5 and 6"
for stock and money still fits).

| Picture | Page | What it shows | Height (CSS px) |
|---|---|---|---|
| process-01.png | 1, part 1 | The role legend; steps 1–9 in three stages: Paid (1–3), Reviewed (4–5), Sent to a printer or workshop (6–9). Notes: money and design run side by side, a job is sent only when both are done; the printer or workshop never opens the dashboard. | 2196 |
| process-02.png | 1, part 2 | Steps 10–16: Back and checked (10–11), Gathered (12), Shipped (13–14), After delivery (15–16). Ends with "reply with the step number". | 1822 |
| process-03.png | 2, part 1 | Exception cards A–J | 2201 |
| process-04.png | 2, part 2 | Exception cards K–T | 2130 |
| process-05.png | 3, part 1 | The five messages the system sends, the storekeeper's list; hand-offs 1–8 | 2217 |
| process-06.png | 3, part 2 | Hand-offs 9–16 | 2024 |
| process-07.png | 4 | The four questions of section E, each with "We recommend: YES" and "Reply N yes / N no"; the closing line; the foot "Stock and money come next, as pages 5 and 6." | 1516 |

Each step: its number, role chips (Customer, Finance, Operations, Printer or workshop, Storekeeper, Management;
"Whoever takes returns" in a plain chip for step 16, as the record says), one line of what happens, and the screen
with its Arabic names in «». The coloured line on the left groups the steps into stages.

Exception cards are lettered A–T (not numbered) so they are never confused with step numbers; each says where
("At step N"), what happens, and where the order goes next (green), or which question on page 4 it leads to
(amber). Hand-offs are numbered 1–16 as in section D, each with "They learn" and "On memory / outside".

## Design choices

- Role chips use the dashboard's tone pairs: Customer neutral, Finance green, Operations blue, Printer or workshop
  amber, Storekeeper violet, Management accent tint with the red text.
- Stage lines use the tone inks; the line is on the left because the page is English (left to right).
- Every Arabic fragment is an isolated right-to-left piece (`<bdi dir="rtl" lang="ar">`), kept on one line, so the
  words never jump around a line break. The one long fragment (the old tick on the cancel form, question 2) is a
  right-aligned quoted block of its own, without «», because split guillemets read wrongly.
- Not drawn inside the real dashboard page: this is a reading sheet, not a screen.

## Left out, and why

- The "What the customer sees or gets" column of section B (the order page texts, emails, «بنجهّزه» etc.): it would
  double page 1's length and the owner asked about the process; only the customer facts that steer the work are
  kept (pays in advance only, the «طلبك في الطريق» email, 7 days to report a problem).
- Hold length details ("24 hours unless Management changed it") and «الطلب محجوز {h} ساعة»: same reason.
- The record's "(Not walked)" marks on C8, C13, C19, C20: method notes for us, not for him.
- Sections A (the check of the map) and F (corrections for the map's author): internal.
- Section E's two dropped questions (the remake after a customer's report, a gift sent to someone else): already
  answered or not needed, as the record says. The remake gap («اعملها تاني» not asking who pays) is to be drawn
  later in the proposal, not asked here.
- Some exception outcomes the record does not state were not invented: B ends "It waits for Management's
  decision", L "The job goes on; its row does not change" (from hand-off 9), M "Step 6 goes on" ("never a stop").
- Hand-off 16's "The rest is the money map" became "The rest is on the money page".

## For the chief of staff

- Before page 4 goes to him: the record asks the chief of staff to check that no other chat has asked these four
  questions since.
- Pictures are 7, not 4: send them in order 01 to 07.
