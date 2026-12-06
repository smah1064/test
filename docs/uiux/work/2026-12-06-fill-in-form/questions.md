# Questions for Management (#342), numbered from 57

Four things only you can decide. A letter or "yes" is enough. My pick is marked "Recommended".
(The chief of staff re-ordered the helper's list on 6 Dec: "where the form lives" became question 57, and the Marvel
question was ruled instead of asked: see `rulings.md`, ruling 11.)

**57. Where does the customer meet the form?**
A) On the ready-design page, where the name boxes are today: same page, more boxes, then the cart. The full editor stays one tap away. The main chat builds the page; the «editor» chat builds the editor's side (locks, receiving what was typed).
B) Inside the editor, as a new "simple mode".
Recommended: A. Customers are already on that page, and a first-time buyer never has to meet the editor.

**58. Which ready designs get the form first?**
Today 179 designs have a name box, and 119 of them also have lines nobody can type in without the full editor (date, hall, message). Someone has to mark each line on each design (what it is called, how long it may be).
A) Invitations, birthday and wedding items, name gifts and business cards first (about 125 designs). The rest keep today's page.
B) Every design that has words a customer might change (about 180), in one go.
Recommended: A. The form pays off where there are date, time and place lines; B is a bigger marking job with little gain on designs that are one fixed phrase.

**59. Empty photo frames ("tap to add your photo"): in the first release, or a second step?**
No ready design has a photo spot today. New designs with frames would have to be made first (mug, T-shirt, birthday items), and the photo needs the same blur and size checks as any photo.
A) With the first release. B) A second step, after the form is live and working.
Recommended: B. The form helps every customer at once; frames need new designs and can follow without delaying it.

**60. A name is too long even at the smallest allowed size. Can the customer still add it to the cart?**
You decided it shrinks and a clear warning shows, and the name is never cut. What is left open is whether the order can go on.
A) Yes, after they tick that they have seen the card as it will be made (the picture shows exactly that).
B) No: they must shorten the name or open the full editor.
Recommended: A. They can see the result, and a long family name stays orderable; B would stop a real order.

## Already answered, not asked
- Long names shrink to fit with a clear warning, a name is never cut: Management, 5 Dec 2026 ("2. yes"), issue #342.
- The form, locks, hints, Format button, last check and "open the full editor": approved 5 Dec 2026 ("1. yes to all three"), issue #342. The owner changes or cuts details on the picture.
- Prepayment only; no printing in house («بينتج مخصوص ليك»); licensed designs allow only the child's name, age and own photos, art unchanged, © lines kept; editor features go to the «editor» chat, picture first: `CLAUDE.md`.
- No finishes on business cards, finishes only on letterheads and folders from 1,000: `CLAUDE.md`, `docs/uiux/work/2026-12-05-finishes-letterheads-folders/owner-answers.md`. Nothing for the form to ask.
- Customer's own spelling mistakes: the guarantee covers a print that differs from the preview, not the customer's typing; the proof already has a tick «راجعت ... الإملاء» (`proof.ok`, `i18n-proof.js:114`). Not asked again.

## For the chief of staff to rule (my recommendation)
1. **Where it lives:** the form on `/design` (main chat), the line list, lock, frames and the hand-over to the editor in the «editor» chat; see study c and d. Recommended: yes.
2. **Boxes: one list or one at a time.** One list up to 5 boxes; one step at a time above that, with «التالي». (The UI designer draws both.)
3. **The smallest readable size and what "too long" means.** Tie it to the editor's own "tiny text" check so the form and the file check never disagree. Same rule for every kind of line, not names only.
4. **The last check:** a plain recap of the typed lines before the cart, not a second tick: the proof tick at checkout already exists.
5. **Date and time boxes:** free text with a hint, not a date picker, because the card's wording (day name, Arabic digits) is the design's. Keep numbers keyboard for age and phone.
6. **Digits:** the card shows what the customer typed; do not convert digits behind their back.
7. **Format button:** each line lists its own fonts and colours (only fonts that have the letters typed). A design may switch Format off.
8. **«Open the full editor»:** carries every typed line, unlocks the decoration, and says once that the form is left. Not offered on licensed designs.
9. **Who marks the lines:** automatic for the marked names and the 7 `{Field}` designs; a person confirms the guessed ones (lone numbers, dates, phones) and writes the rest. Licensed packs by the superhero-license chat.
10. **A box can hold more than one field** (QR from #343, the name list from #344): draw the form so a line can open a small sub-form.
