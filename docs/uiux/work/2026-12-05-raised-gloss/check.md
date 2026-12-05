## handoff.md (checked 5 Dec)

Verdict line: READY AFTER THE ROWS (15 rows; none changes a design decision. Quotes of Management, cards G1 to G6, the strings of ux-spec §5, the prices and the 'no extra days' rule all check out; the rows fix one drifted line number, two picture descriptions that do not match the pictures, an over-claim, a key still marked 'not built' that is drawn, and the black-card section wording).

### Row 1. handoff.md
Code fact drifted: the safe line of `bizcards` (0.12 in) is at `src/products.js:3608`, not 3594 (line 3594 is `greetingcard`, 0.15). Checked at a848553; `:3622` for `foldedcards` is right.
OLD:
```
0.12 in = 3.0 mm (`src/products.js:3594`)
```
NEW:
```
0.12 in = 3.0 mm (`src/products.js:3608`)
```

### Row 2. handoff.md
The closing line names commit `a62f3988`; the live code is a848553 merged (`public/` and `src/` are identical in both, so every cited line holds, apart from the one in row 1).
OLD:
```
(commit `a62f3988`)
```
NEW:
```
(code at `a848553`, merged; every line number rechecked on 5 Dec)
```

### Row 3. handoff.md
Claims more than Management said. owner-answers.md: the line for the research chat is only that the printer has to make gloss inside the product's normal time. Nothing names Operations.
OLD:
```
arranging that is the Research chat's and Operations' work, not the editor's.
```
NEW:
```
arranging that is the Research chat's work (his line for them is on #306), not the editor's.
```

### Row 4. handoff.md
Wrong about two pictures. g02b (AR, EN) and g10b (AR, EN) have the option row scrolled out of view; neither shows the old days line (opened all four). Only g02, g07, g08 and g10 do. A builder reading the list would look for a line that is not there.
OLD:
```
`g10-folded-desktop-*`, and `g02b-option-on-paper-*` and `g10b-folded-papers-*` where the option row is in view.
```
NEW:
```
`g10-folded-desktop-*` (checked: in these four the option row is in view, Arabic and English). `g02b-option-on-paper-*` and `g10b-folded-papers-*` do not show the line (the option row is scrolled out of view).
```

### Row 5. handoff.md
`gloss.layerName`: the parenthesis says the tab name «لمعة الأمام», but the pictures show something else. In Arabic the docked panel heading on g07, g08 and g10 reads «لمعة الوش الأمامي», «لمعة الوش الخلفي», «لمعة الغلاف» (the `gloss.side.*` words); in English g07 reads "Front gloss". The builder cannot tell which {side} to use. Rewritten to what the pictures show; the difference between the languages is listed under "Not fixable by a row".
OLD:
```
| `gloss.layerName` | لمعة {side} (tab name: لمعة الأمام) | {side} gloss (Front gloss) |
```
NEW:
```
| `gloss.layerName` | لمعة {side}, with {side} from `gloss.side.*`: «لمعة الوش الأمامي», «لمعة الوش الخلفي», «لمعة الغلاف» (the panel heading on g07, g08, g10) | {side} gloss, with {side} the side's tab name: "Front gloss" (g07 EN) |
```

### Row 6. handoff.md
`gloss.layerNote` is drawn (g07, g08, g10: the line under the panel's switch) and `gloss.meter.none` is the 0% text drawn on g02c-2, yet both are listed as "not built now" and the first has no text in the wording table. Added the text from ux-spec §5.2 and said that the 0% meter is `gloss.meter` with 0.
OLD:
```
| `gloss.follows` | اللمعة بتمشي مع الكلمة لو غيّرتها أو حرّكتها. | The gloss follows a word if you change or move it. |
```
NEW:
```
| `gloss.follows` | اللمعة بتمشي مع الكلمة لو غيّرتها أو حرّكتها. | The gloss follows a word if you change or move it. |
| `gloss.layerNote` (computer panel, under the switch: g07, g08, g10) | دوس على أي كلمة أو شكل أو لوجو عشان يلمع. الطباعة بتفضل ظاهرة تحتها. | Tap any word, shape or logo to make it shine. Your print stays visible underneath. |
| `gloss.meter.none` | not a separate key: the 0% meter is `gloss.meter` with 0 (g02c-2: «اللمعة على ٠٪ من الوش الأمامي», no tag) | same |
```

### Row 7. handoff.md
Same two keys still sit in the "not built now" list, which contradicts row 6 and the drawn pictures.
OLD:
```
`gloss.badPaper`; `gloss.layerNote`; `gloss.meter.none`; `gloss.twinGone`;
```
NEW:
```
`gloss.badPaper`; `gloss.twinGone`;
```

### Row 8. handoff.md
Point 4 does not say where `gloss.layerNote` shows. g07, g08 and g10 (computer) show it with `gloss.follows` under the panel's switch; on the phone it is not drawn.
OLD:
```
`gloss.empty` and `gloss.follows`; the check chip «لسه مفيش حاجة تتفحص» (`check.nothing`).
```
NEW:
```
`gloss.empty` and `gloss.follows`; the check chip «لسه مفيش حاجة تتفحص» (`check.nothing`). On a computer, with something glossed (g07, g08, g10), the panel shows `gloss.layerNote` then `gloss.follows` under its switch.
```

### Row 9. handoff.md
The fold-band fill is described as fixing QA 57, but `#e3e6ec` at 100% on the paper `#fbf9f5` measures 1.19:1 (computed), still far from 3:1. It is fine as a build value because the band is also told by the dash-dot line, the label and the red outline, but the text must not suggest the fill alone reaches 3:1.
OLD:
```
(QA 57: the drawn 85% is 1.16:1 on the paper and weak in the calm state; we took QA's option that uses existing values)
```
NEW:
```
(QA 57: the drawn 85% is 1.16:1 on the paper; at 100% it is 1.19:1, still under 3:1 on its own, so the band is told apart by the dash-dot fold line, the label and, when stopped, the red outline, never by the fill alone)
```

### Row 10. handoff.md
"Ready for a dark paper" names «أسود مط»; the second sheet's ruling 12 names the chip «أسود مطفي». It also tells the builder to "build the canvas marks" for a dark paper, which reads as building part of the black card, whose picture Management has not seen. Reworded: build nothing for black; only keep the dark-surface test the print edge already uses (`editor.js:1043`).
OLD:
```
Do not add «أسود مط». Build the canvas marks so a dark paper can be added as data: on a dark surface
```
NEW:
```
Do not add a black paper chip (the first sheet's G3 called it «أسود مط», the second sheet's ruling 12 «أسود مطفي») and build nothing else for a black card. Only keep the canvas marks ready so a dark paper can be added later as data: on a dark surface
```

### Row 11. handoff.md
Computed contrast of `--ink-2` `#4a5160` on `#f3f4f6` is 7.24:1, not 7.3:1 (tags 11.5:1 and meter tags 6.8 to 7.2:1 hold).
OLD:
```
greyed chip text 7.3:1
```
NEW:
```
greyed chip text 7.2:1
```

### Row 12. handoff.md
g03 English twin (and g07 EN) show 19%, the Arabic ones 21% (the English name is shaped differently). The table says 21% without saying so; a builder comparing the twins would think one is wrong.
OLD:
```
| Name, logo and border shine, meter ٢١٪ «تمام», tick row on the name |
```
NEW:
```
| Name, logo and border shine, meter ٢١٪ «تمام» (the English twin reads 19%: the name is shaped differently), tick row on the name |
```

### Row 13. handoff.md
g04b: the legend is not in the picture (it ends under the list, behind the buy bar). The row also does not say the list holds three ⛔ lines.
OLD:
```
| Check sheet: meter, list (⛔ and the ⚠ big area), legend |
```
NEW:
```
| Check sheet: meter, list (three ⛔ lines and the ⚠ big area); the legend is below the part shown |
```

### Row 14. handoff.md
g07b shows the legend and the green "all fine" line («كل حاجة هتتطبع واضحة وكاملة.»), not a list of problems.
OLD:
```
| Computer: the legend and the check list |
```
NEW:
```
| Computer: the legend and the green «كل حاجة هتتطبع واضحة وكاملة.» line (no problems listed; the list is on g04b and g09b) |
```

### Row 15. handoff.md
A state the builder is told to build with no picture and no mark that it is ours. It is outside the "Not drawn yet" list but also not drawn; marked as our reading, as the other undrawn rows are.
OLD:
```
Views without gloss + `gloss.pv.none` (spec text; not drawn) |
```
NEW:
```
Views without gloss + `gloss.pv.none` (spec text; not drawn: our reading until its picture) |
```

## Not fixable by a row

- **Panel heading in two languages (row 5).** In Arabic the computer panel heading uses the sentence words («لمعة الوش الأمامي»); in English g07 uses the tab name ("Front gloss", capital F). ux-spec §1 row 3 and §5.2 say «لمعة الأمام» / "Front gloss". Only the chief of staff can choose one form; the row records what the pictures show.
- **Not fixed in the pictures:** QA 62 (g05b English: the gloss rectangle touches the logo disc) is already in the file as a picture fault; nothing to add.
- **Legend on g04b and the 19% of the English twins** are picture limits, not file errors; rows 11 to 13 only describe them correctly.


Size after all rows: 58919 characters (limit 62,000; now 57696).
