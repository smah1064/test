# Writing guide (interface words, Arabic and English)

Owned by the UX designer; `CLAUDE.md` wins wherever they differ.

## Tone
- **Arabic: friendly Egyptian Arabic**, short and plain, as a helpful person in the shop would say it
  («ابعتها لمطبعة أو ورشة»، «لسه ما خلصش»). Not formal Modern Standard Arabic («سيتم»، «يمكنك»، «الآن» are wrong).
- **English: plain, short, active.** British spelling where it matters (colour, metres).
- Say what happens and what to do next; never blame the user. One idea per sentence.

## Rules (from the owner; never break them)
- Never call the site «محل».
- «خامة سادة / خامات سادة» = blanks; «مستلزمات إنتاج» = production supplies; «تغليف» = packaging;
  «منتج جاهز (مرتجع)» = a returned ready-made piece; «صنف / أصناف» = any stock item. Never a plain «خامات» / "materials" meaning more than one.
- «مورد / الموردين» only for sellers of blanks, supplies and packaging; «المطبعة / الورشة» («المطابع والورش») for
  printers and workshops; never only «مطبعة» where workshops are meant too.
- Customers: «بينتج / بتنتج / بينتجوا مخصوص ليك» / “produced for you” in the five texts of #246 (footer, order line,
  home question, editor price note, design note); «بيتعمل مخصوص ليك» / “made for you” elsewhere. Never “one at a time”,
  «قطعة قطعة», «بيتطبع لوحده», never that we print or check it ourselves.
- Payment: only in advance (transfer); never cash on delivery.

## Mechanics
- **Quotes:** Arabic uses «…»; English uses “…” (never «» in English, #135).
- **Numbers:** Arabic shows Arabic digits (٠-٩) through `POD.num`; money «١٬٢٥٠ ج.م.» / “EGP 1,250”; dates in Cairo time.
- **Counts:** every counted text comes in all four forms (`.one`, `.two`, `.few`, `.many`); never “(s)”.
- **Separators:** Arabic «،» next to numbers, never «·» after a digit in Arabic.
- **Keys:** `'area.thing': ['English', 'Arabic']`; the same `{placeholders}` in both; reuse existing keys and the
  owner's own words (search `public/js/i18n*.js` first).

## Every message type
| Type | Pattern (Arabic / English) |
|---|---|
| Empty | what's missing + the next step: «لسه مفيش طلبات. أول طلب هيظهر هنا.» / “No orders yet. The first one shows here.” |
| Loading | what is happening: «بنجيب الطلبات…» / “Getting the orders…” |
| Error | what went wrong + what to do: «الصورة ماتحفظتش. جرّب تاني.» / “The photo wasn't saved. Try again.” |
| Success | what is now true: «اتبعت لمطبعة النور ✓» / “Sent to Al Nour ✓” |
| Confirm | the action as the button: «احذف التصميم؟» → «احذف» / «سيبه» |
