# Tonight's sheet: sameness of parts across the AFTER pictures (design-system specialist)

Task 2026-12-04-admin-panel, step 5d. 4 Dec 2026. Read: rulings.md, ds.md §0, §1, §3, all 23 pictures listed, and the
notes only where a picture left me unsure. Nothing edited except this file. Designers: 1 = C1, C4, C8, C9, C16;
2 = C2, C7, C10, C11, C13; 3 = C3, C5, C6, C12.

Checked and found the same (so no row): N1 queue line in C6 and C7 (about 44 to 45 px high, title bold on the start
side, neutral `.na-tag` count, red for late or a problem, chevron «‹» on the end side pointing left, grey, same size;
the count is a pill for two digits and a circle for one, same class); fold-line arrow of C2 and C10 (▾ / ▴ right after
the title, count in brackets); «⋯» in C13 (44 x 44 at the left end, 46 px items, red «وقف البيع»); late = red `.na-tag`
in C7, C10, C16 and red text for a late date in C10 (K7); amber tag in C2, C12, C13, C16 (same pair); pink ring
only on «الإنتاج» filters in C1 and C16 (K1); `.q-showing` in C1 (K2); one accent button per screen in C3, C5, C8, C13, C16-b
rows aside (see below); quiet white buttons in C5 and C12 look identical (white, `--line`, 44 px, bold ink).

## Must fix before the owner sees it

| Card | Element | What differs | From which other card or rule | Must fix | Who |
|---|---|---|---|---|---|
| C5 (c5-after-1, c5-after-2) | the folded receipt line «إيصال WS-0003 · ١ صنف · اتسلّم ٣٠ نوفمبر ◂» | Arrow is «◂» at the far end of the row, not next to the title; the other folds on the sheet use «▾» (closed) / «▴» (open) right after the title | C2 «للعلم بس (١) ▾» (c2-after-3) and C10 «الأسعار (٣) ▾», «بيعملوا إيه (٥) ▴» (c10-after-1); ds.md §1 rule 9 (`admin-orders.css:61-62`); notes-3 says the designer chose «◂» on purpose | yes: the same `details.na-fold` is drawn two ways. Draw it like C2/C10: «▾» glued to the end of the title, summary 44 px | designer 3 |

## Other rows (not for tonight; for the [DESIGN] issue or the main chat)

| Card | Element | What differs | From which other card or rule | Must fix | Who |
|---|---|---|---|---|---|
| C2 (c2-after-2, c2-after-3) | approve / reject pairs | One card shows three pairs: accent «وافق» + quiet «ارفض»; solid green «احتفظ بيها» + solid red «هالك»; tinted green «اعتمد الهالك» + tinted red «ارفض»; plus the warehouse's dark «اعتمد: هالك علينا». These are today's parts, unchanged, but the owner will see four button looks on the one card he approved as "cleaner" | rule 1 (one filled per screen), K5 (warehouse keeps its own dark) | no: for the [DESIGN] issue (a decision about the warehouse buttons, not a fix of the picture) | designer 2 |
| C1, C16, C2, C13, C9 | a count next to a chip | Four looks: C1/C16 coloured numeral on «الإنتاج» `.stat` (K1/K3 allow); C2/C13 plain `small` after the label (rule 3, same in both); C9 a filled pill (dark in the pressed chip, amber in «محتاجة مراجعة») on the shop's `.chip` (rule 8 allows) | K3 | no: all are the page's own parts; for the [DESIGN] issue ("one count look") | designer 1 (C9), 2 (C2, C13) |
| C7 | the «الأرقام» line at the top | Folds with a round grey chevron button «⌄» at the start side, not `.na-fold` «▾». It is today's line, untouched; the sheet now shows three fold looks (C2/C10 `.na-fold`, C5 until fixed, C7 round button) | rule 9 | no: for the [DESIGN] issue | designer 2 |
| C2 (c2-after-3), C10 (c10-after-1) | count in a fold or section heading | Drawn «(١)», «(٣)», «(٢)» in bold ink; ds.md §1 rule 3 says regular 400 `--ink-2`. Both cards agree with each other, so it is one look on the sheet | ds.md rule 3 | no: correct ds.md or the pictures later | designer 2 |
| C10 (c10-after-1) | tag «عندهم / هادي» and the kind tag «مطبعة/ورشة» | Blue `.na-tag.blue`; T says blue is not needed tonight and other cards use neutral. It is today's `.fin-open-card`, only one picture shows it | table T | no: for the [DESIGN] issue | designer 2 |
| C5 vs C10 | back link at the top of the page | C5 «كل المطابع والورش →» (arrow at the end of the text, pointing right); C10 «ارجع للموردين… ‹» with a chevron at the start. Both are today's pages and point the right way for a back link in Arabic; only the place differs | rule 12 | no: for the [DESIGN] issue | designer 3 / 2 |
| C3 | accent button «التحويل اللي بعده» | Auto width at the start side; the other panel and dialog buttons (C2, C5, C12) are full width. It is not in `.na-actions` | rule 1 (`.na-actions` grows) | no: say so on the card if the owner asks | designer 3 |
| C4, C16 | accent button repeated on rows | C4 keeps «إرسال» on every row plus the bar's «ابعتهم مع بعض»; C16 keeps «راجع الدفع» on five rows | K4 (approved) | no: both approved, today's | designer 1 |
| C6 vs C7 | N1 tag size | Single-digit count is a circle about 25 px in C7, two-digit a pill about 22 px high in C6; same class, only the digits differ. C6's line has its own full border (one-item list), C7's lines sit in one bordered list | K11 | no | designer 3 / 2 |

Count of other rows: 9.

## Consistent (no issue)

- C1: consistent (`.q-showing`, pressed filter with today's ring, link «اعرض الكل ✕» in accent underline like C10's links).
- C3: consistent (see the width row above; tags neutral + green only in a result, per T).
- C4: consistent (tick column N3 accent in both pictures, bar sits above the phone bar, one quiet «شيل العلامات»).
- C6: consistent with C7 (see the N1 rows).
- C8: consistent (one grey note, nothing filled).
- C9: consistent (neutral tags «ملغي: ما اتدفعش», «مستنية الدفع»; filters are the shop's own).
- C11: consistent (a and c use the same menu items, badges and active row; they differ only by design).
- C12: consistent (dialog is `POD.ask` with accent «الغيه» and a plain «لا، سيبه»; disabled button with its reason line; «اطلب تصحيح» and «الغي الإذن» are the same quiet button as C5's «كله رجع سليم»; amber tag).
- C13: consistent (count `small` after the label like C2, amber tags only, «⋯» per K10).
- C16-b: consistent (ring only where K1 allows, rows are today's `.pay-row`, amber tag same pair).
