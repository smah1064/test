# Outside the design of «اعملها تاني» by piece (#337): found on the way

For the chief of staff. These three were taken out of the build note (`handoff.md`) under ruling 22 c. Management said yes to sending them (5 Dec 2026, 19:56 Cairo time), and they are with the main chat as issues #347 (items 1 and 2) and #348 (item 3); the build note does not ask for them. The text is unchanged from the note.

1. **The brackets around a maker's name split at 360 px** in today's «على حساب مين؟» radio and in the check dialog's title «إيه المشكلة فيه؟ (Cairo Print House)»: `paysField` isolates the name but leaves the brackets outside it (`admin.js:3196`; `house.redoAsk`, `public/js/i18n.js:1994`; `house.paysHouse`, `:1998`). Seen in r1, r3 to r9 and r18. Putting the brackets inside the isolate fixes it.
2. **The amber «يتعاد» words on the queue row are 4.2:1,** under the 4.5:1 rule: `.jl-redo { color: var(--warn, #b26b00) }` (`public/css/admin-orders.css:498`). QA suggests `--tone-warn-ink`.
3. **Read in the code, not run:** after a remake from «مشاكل العملاء» where the printer or workshop pays, the spoiled blank is booked as plain waste (`itemBack` does not look at who pays; we found nothing that charges it to the maker), while `house.paysHouse` says «والخامة السادة اللي باظت على حسابهم». Only the storekeeper's return note charges a maker for a gap today. Worth a look by whoever owns the books.

---

**Sent to the main chat on 5 Dec 2026, about 20:00 Cairo time, with Management's OK** (his words, to "Send the three
small faults to the main chat?": "1 to 7 do all the recommended"): points 1 and 2 as issue #347, point 3 as issue
#348 (a question for whoever keeps the books; read in the code, not run).

**Since then (read in the tree merged on 5 Dec 2026, 23:45 Cairo time):** points 1 and 2 are fixed live (QA #347):
`inBrackets` keeps «(name)» together (`public/js/admin.js:3224-3225`; `house.redoAsk` and `house.paysHouse`,
`public/js/i18n.js:1989`, `:1993`), and «يتعاد» is in `--tone-warn-ink` (`public/css/admin-orders.css:498`). Point 3
(#348): `src/stock.js` is unchanged by the merge.
