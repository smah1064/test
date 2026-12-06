# Questions for Management: #344 type or paste a list of names (numbered from 71)

Study in `study.md` (facts and file lines). Each question is only for what Management must decide. The other points are at the end.

## 71. Numbering on products that sell packs

**Deciding:** whether a numbered list («رقّم من ١ لحد ٥٠») may be used on business cards, flyers and ID cards, where today **one row of a list is one whole pack** (five names on business cards = 5 packs of 100 = 750 ج.م., checked on the local copy), so numbers 1 to 50 would be 50 packs, 5,000 cards.

- **A. Numbering only on products that sell single pieces** (invitations, greeting cards, certificates, name labels, sticker sheets, table numbers, place cards). On business cards, flyers and ID cards the paste box works, one pack per name as today, and the numbering button is greyed with the reason.
- **B. Numbering on every one of the ten products,** one pack per number, with the pack count and the price said plainly before the cart («٥٠ باكو × ١٠٠ كارت = ٥٠٠٠ كارت»).
- **C. Numbering on every product, but on pack products one number = one card** and the price is for the packs needed to hold them (50 numbers on flyers = one pack of 100, 50 left blank or used for spare). Changes how a list is priced on packs.

**Recommend A:** it covers tickets and table numbers, the real uses, and never surprises a customer with 5,000 cards. B hides a big charge behind a small button; C changes the price rules for packs, which is a larger decision of its own.

**Under each:** A, nothing changes for pack products; later he can say B or C. B, simple to build, high risk of surprise orders and refunds. C, a price rule change in the shared cart and order files, more work and more to test.

## 72. What goes live first

**Deciding:** whether the seven proposals ship together or in two steps.

- **A. All together:** paste box, tidy list with edit and remove for each name, repeats pointed out, numbering, columns, last check.
- **B. Two steps.** First: paste box, tidy list (count, empty lines and spaces gone, repeats pointed out, long names marked, change a name by editing the text box, remove a name), the preview flipping, the price line, the last check. Second, after question 71: numbering, separate editing of each name in a list, and several columns from a spreadsheet paste.

**Recommend B:** step one is what phone customers lack today (a list from WhatsApp in under a minute) and touches only the editor's own files; numbering needs his answer to 71 and changes words in the cart, order page, e-mails and team panel (the main chat's files), so it should not hold step one back.

**Under each:** A, one bigger build and one review, slower to reach customers, and numbering waits on 71 anyway. B, customers can paste names within the first step; numbering follows, with its own picture or a small addition to this one.

## Settled by existing rules (not questions)

- **Pay first, nothing on delivery.** The price line stays as the editor shows it today and never says a payment on delivery. (CLAUDE.md: "Payment: prepayment only, no cash on delivery".)
- **Words for making.** Customer text says «بينتج مخصوص ليك», never "we print" / «بنطبع»; a printer or workshop is never a supplier. (CLAUDE.md, owner's wording rules; #344 itself.)
- **Nothing is made ahead.** A pasted or numbered list is only data for a customer's order; no stock jobs. (CLAUDE.md: "Nothing is made without a customer's order".)
- **No paid credits** needed for this feature. (Issue #344.)
- **Picture first, then his yes, then code; the «editor» chat builds it.** The name-list files are the editor's own; a cart or order change goes as "wiring" for the main chat to review. (CLAUDE.md: "Show a picture first…" and "The editor has its own chat".)
- **The same QR code on every copy of a names list; a code per name is not part of this task.** This is the chief of staff's ruling 2 on #343 and is on that sheet under "Decided for you" (sent 6 Dec 2026, 14:39 Cairo time; his answer to question 68 is awaited). A code per person is not designed here unless he asks.
- **Spelling is the customer's check at the proof.** The proof's tick already says «راجعت البروفة دي: … الإملاء …» (`proof.ok`); the last check here is a summary, not a new promise or tick.
- **Limits stay.** 1,000 names, 5 MB, 20 columns, the same ten products: unchanged, nothing in the request asks to change them.
- **Names are the customer's private data.** Same protection as the file route (`listOpenFor`, his security OK of 26 Nov); the paste box adds no new place where names are stored.
- **One answer per decision.** Questions 71 and 72 are asked once, here; the QR "per name" idea is not asked again.

## For the chief of staff to rule (my recommendation for each)

1. **The paste box's column title.** One name per line gets a hidden title «الاسم» / "Name", so the first name is not lost (today's reader takes line 1 as the title). Recommend: no title row by default; a small switch «أول سطر عناوين» for spreadsheet pastes; tabs mean several columns.
2. **Commas inside one-column pastes.** Do not split on «,» or «;» unless there are tabs. Recommend as written; the builder fixes the parser entry.
3. **Repeated names.** Point them out with a count and the row numbers, a «شيل المكرر» button, and **never block**: two guests can share a name and each copy is paid. Recommend: note plus button.
4. **Digits and format of numbering.** Two choices shown side by side: «١٢٣» and «123», with the start number, the count, and zero padding («٠٠١») as a number of digits. Default follows the card's own text language, not the page. Padded numbers stay text.
5. **Words for a numbered list.** «اسم» is wrong for 1 to 50. If numbering ships, cart, order, e-mail and team lines say «نسخة» for numbered lists. Recommend: decide together with #382's words (`ticks.names.*`), one change in the main chat.
6. **WhatsApp leftovers.** Never clean silently. When most lines start with a number or bullet, offer «شيل الأرقام من أول السطور» and show the effect before applying.
7. **Where the box lives.** In the same «قائمة أسماء» panel as two choices «اكتب أو الصق» / «ملف إكسل»; the box large enough for the keyboard open on a 360 px phone, with the count always visible. Recommend as written (layout is the UI designer's).
8. **Changing one name.** The text box stays the source: edit there, or tap a name in the tidy list to fix it or remove it (44 px target). Tapping a name also shows it on the card.
9. **Last check.** A short card before «أضف إلى السلة»: count, first and last name, packs and price; wording keeps «بينتج مخصوص ليك». No tick (the proof has one).
10. **Long names.** Mark them in the list itself («هيتصغر»), using today's 70% rule, not only as a row-number link.
11. **Biggest case.** 1,000 pasted lines on a phone: the list scrolls in pieces, the count and price stay visible, the 1,001st line is cut with `merge.truncated`'s sentence.

## Out of scope (not asked, not designed)

A different QR code per name; several copies of each name; sorting or searching the list; importing from Google Sheets or contacts; more than 1,000 names; names lists on clothing or other products; changing a list after the order is placed; the fill-in form (#342, parked by Management).

## Added by the chief of staff (6 Dec 2026)

**72, as put to Management:** one picture and one approval for the whole feature either way. A: everything goes live together. B (recommended): the «editor» chat builds it in two steps, the paste box and the tidy list first, numbering and spreadsheet columns second.

**73.** The study found that the editor's price note on a names list says «نسخة لكل صف» ("one copy per row") on business cards, flyers and ID cards, where each row is a whole pack (5 names = 5 packs of 100 = 750 ج.م.). It is the same family as #382. May I add it to #382 as a comment? (yes / no)
