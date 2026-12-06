# Study: fill-in form for ready designs (#342). No design, no screens, no wording.

Task 2026-12-06-fill-in-form. Facts come from the code at `7803d07a` and a local copy run at 360 px in Arabic.
"Starter list" = `SEED` in `src/library.js` (read through `node`); "listed" = what `/api/library` returned on a fresh copy.
Pictures of today: `img/today-*.png` (birthday-name, birthday-age-unmarked, wedding-invite, business-card, mug-names,
birthday-name-long, birthday-name-verylong).

## a. Today, in facts

| What | Number | Where it comes from |
|---|---|---|
| Ready designs in the starter list | **731** (661 listed; the 13 licensed Spider-Man ones are team-only drafts) | `SEED`, `/api/library` |
| Designs with at least one marked name (`sampleName`) | **193** in the code, **179** listed | `src/library-packs/*.js`, `templates.js:889` |
| ...with exactly one name box / two or more | 152 / 27 (listed) | same |
| ...of these, with other text lines too (date, hall, message...) | **119 of 179** (245 unmarked lines) | same |
| Designs where an unmarked line has digits (year, date, time, number) | **58** (64 lines) | same |
| Designs marked with an **age** box | **15**, of which **13 are licensed**: only 2 ordinary designs | `sampleName === 'age'` |
| Designs with a lone number that is clearly an age or year but is NOT marked | **20** (for example `ce-kid-5-years`, «أنا كملت ٥ سنين», 30th, 40th, 50th birthday cards) | my count of one to three digit lines |
| Designs with `{Name}`-style places (a label inside braces) | **7** (5 business-card designs `cd-*`, `ph-bizcards`, `ph-idcards`) | `src/app.js:321`, `design.js:159` |
| Designs with a **photo spot** | **0**. The design language has only text, shape, sticker, art and image items (`src/library-dsl.js`); no frame or "photo here" item exists anywhere | `SEED` |
| Designs using the `lock` mark | **0** in the starter list. The code supports it (`templates.js:690`: not selectable, `lockLayer`) | `SEED` |
| Designs written with a picture whose words are live text | 58 (`words.texts`), 57 of them with a name part | `SEED` |

**How the editable lines are known today.** Only by a mark on a text item: `sampleName` (the kind of name, one of 16 in
`NAME_ROLES`: name, his, her, names, family, initial(s), kid, baby, cat, dog, teacher, honoree, age...) and optionally
`samplePart` (a word inside a longer text, as «محمود» in «عائلة محمود»). There is **no mark for date, time, place, phone,
message**, no per-line label, no limit per line (only the kind's letter cap in `NAME_MAX`: initial 3, initials 9, names 60,
age 3, all others 45), no required flag, no font or colour choice. Labels come from the kind (`design.name.<role>`, `i18n.js:748`).
The one exception is the 7 `{...}` designs: their label is the text in the braces and the server refuses to print them unfilled
(`app.js:2618`, error `fieldsUnfilled`). On `/design` those hide «Add to cart» and send the customer to the editor.

**What the pictures show (360 px, Arabic).**
- Wedding wood invitation (`cnc2-invite-vine-ar`): boxes for «اسمه» and «اسمها» only. Date «الخميس ١٥ أبريل ٢٠٢٧», time «الساعة ٨ مساءً» and hall «قاعة الماسة – القاهرة» have no box; the only way is «غيّر الكلام في المحرر».
- `ce-kid-5-years`: **no box at all** (the «5» is not marked), only «غيّر الكلام في المحرر».
- `ce-bday-ya-sara`: one box. Mug `ce-save-the-date`: one box for the names; the date «12.12 2026» has none.
- Business card `cd-team-ar`: no box, no «Add to cart»; one big button «اكتب بياناتك في المحرر».

**A long name today** (tested on `ce-bday-ya-sara`, 360 px):
- `cleanName` keeps at most 45 letters (`templates.js:887`, `:907`), whole words only. A 71-letter name came out as the first five words; the cut note «design.name.cut» showed. The cut name is what the cart gets **and what the editor link carries** (`editHref`, `design.js:506`).
- Shrinking (`fitName`, `templates.js:590`) sets the name no wider than the sample, or the free room on its line. A four-part, 35-letter name shrank to **0.89**; the note «design.name.long» shows only below **0.7** (`design.js:413`), so it did not show.
- There is **no smallest readable size** today: the limit is the 45 letters, not the look. The decided rule (shrink to a smallest size, then warn, never cut) is new work and needs that smallest size per kind of line (see questions).

**What "open in the editor" carries over today.** Only: design id, product, colour, `pick` flag, size (if picked) and the **names** (`&name=` in the order of the marked samples, after `cleanName`, `design.js:506`; applied by `withNames` at `editor.js:326`). Nothing else a customer could type here would survive, because nothing else can be typed here. Licensed designs never reach the editor: it sends them back to `/design` (`editor.js:276`).

## b. What the form needs that does not exist yet

1. **A line list per design**: for each editable line a label, a kind (name, age, date, time, place, phone, message, QR later), hint, required, letter limit, smallest size, and the allowed fonts and colours. Today only the 193 name-marked designs have any of it, and only as a name kind.
2. **Who writes it for the existing designs?** Can be derived only in part:
   - Automatic and safe: the 193 marked names (label from kind) and the 7 `{Field}` designs (label is in the braces; kind from `FIELD_SAMPLES`: name, job, phone, email).
   - Automatic but a guess: lone numbers (20 designs) as age or year; digit lines as date or time (58 designs); phone-shaped lines (`01...`). A wrong guess gives a wrong label, so a person must confirm.
   - Needs a person: the other **245** unmarked text lines in the 119 designs (hall names, messages, titles): which are editable, and what to call them. Suggest: a pass over the **designs a form fits** (invitations, birthday, wedding, name items: roughly the 119 + the 7), not all 731. Designs with a fixed phrase («متقلقش») get no form: they keep today's page.
3. **Lock**: no design uses the mark. "Decoration locked" means every non-form item gets `lock` (the code exists) when the form is on; in the full editor, **«open the full editor» must unlock it**, or the customer meets a canvas they cannot touch.
4. **Photo frames**: nothing exists: a frame item, a place to hold the photo, fit and move inside, a print check (the editor's resolution check `imageDpi` would apply), and licensed rules. Zero designs use it, so a first design must be authored.
5. **Last check before the cart**: the page has «Put your own name?» (`askName`) only for unchanged names. A check of name, date, time, place would be new.
6. **Format button**: needs the per-line font and colour list (item 1).
7. **Smallest size and the warning** (decided): new, on every line kind, not names only.
8. **Admin side**: custom designs added from the dashboard (`kind: 'objects'`) have no marks. Whoever adds designs needs a way to say which lines are boxes (the main chat's dashboard; ask later).

## c. Where the form would live

- **On `/design` (main chat's files).** Natural today: the page already has the boxes, the live picture, a phone-size peek image under the boxes (`dp-names-peek`), the size and colour choices, price, «Add to cart» and the name check, all on one page and one path: design → boxes → cart. The page already carries the `{Field}` check and refuses those designs. A form here is "more boxes in the same place". The cart route (`design-render.js addToCart`) already prints from a modified design copy, so typing needs no editor.
- **Inside the editor (the «editor» chat's files).** Natural for locks, Format and photo frames: the editor owns text editing, fonts, colours, locking (`FIXED`, `lockLayer`), photo upload and the checks. But it opens as a blank canvas; the phone panel is a tool strip, not a form. A form here is a new mode of a 10,395-line file.
- **Both.** The issue says the «editor» chat builds it; `/design` is the main chat's. They share one design format (`design-render.js` "makes the same files as the editor", `docs/handoff/editor.md`).

**Recommendation.** One form, **on `/design`**, built from the design's own line list; the editor only keeps the same list so that **«Open the full editor» hands over every typed line** (today it hands over names only) and unlocks the design. Reasons: that is where customers already are, no new page to learn, the cart path already works without the editor, and the first-time buyer never meets the canvas. The part that must be inside the editor: the line list format, the lock/unlock rule, photo frames (they need the editor's image handling), and the editor's receiving end. This asks the owner nothing: it is a split of work for the chief of staff (see questions.md).

## d. Which chat would build which part (proposal)

| Part | Chat |
|---|---|
| Form boxes, live picture, steps or list, last check, shrink-and-warn on `/design`, hand-over link | main chat (`design.js`, `design-render.js`, `design.html`, words in `i18n.js`) |
| Line list format (`src/library-dsl.js`, `templates.js`: marks, `withNames` generalised, shrink to smallest size), lock/unlock, photo-frame item, Format limits, the editor reading the typed lines | «editor» chat (editor-only modules; `templates.js` is listed as its client module; wiring in shared files as `// ed:` commits) |
| Writing the line lists for the 126 designs (a pass over the library packs) | whoever owns the packs: the main chat for ordinary ones; the superhero-license chat for `licensed-*` |
| The picture (design) | UI/UX account, after the questions are answered |

## e. Touch points

- **#343 (QR tool):** its issue says a **QR box** sits in this form on designs that have a QR code. So the line kinds must include "QR (what it opens)" with its own small sub-form (type: location, WhatsApp, contact, link, Wi-Fi). Today no ready design has a QR item (the QR stand designs leave a plain square). Draw the form so a line can hold more than one box.
- **#344 (type or paste names):** a list of names is **many copies of the same card**, the form is **one card**. They meet on products that take name lists (invitations, place cards, table numbers, business cards, certificates): the form's name box would become "the first name of the list" or the list's field. Decide the hand-off: one box, with a "many names" link into #344. (Name lists are in the editor only today: `merge`.)
- **#350 (design applies to):** its §7 is the **mark in the ready-design picker** and the editor saving a `library` id. Same files and same «editor» wiring; no clash if the line list is stored in the design record and the picker mark is separate. One clash: the 13 licensed designs and the "exact shape" mark; the line list would be another per-design field next to them.
- **Licensed designs (`src/licensed.js`):** allowed: child's name, age, **own photos**; art locked; © lines stay; no editor. Today the licensed invitation prints dotted blanks «اليوم: ........ الساعة: ........ / المكان: .....» as plain text, so date, time, place are **not editable and look unfinished**. Whether the licensed invitation may carry date, time and place boxes, and photo frames, is the superhero-license chat's call (the issue says so). The form on a licensed design must show only name, age (+ photo if they allow it) and no Format, no full editor.
- **Finishes (`docs/finishes/plan.md`):** only letterheads and folders take finishes (from 1,000 copies; hot foil words on black folders). Business cards, the form's own product group, take none, so the form never needs a finish box. A foil name on a letterhead/folder is a finish, not a font colour: the form's Format choices must not offer finishes. No clash.

## f. Risks at 360 px

1. **Keyboard covers the picture.** Today a small copy of the design sits under the boxes for that reason (`dp-names-peek`). With 6 to 8 boxes the focused box and the picture will not both fit; the copy must stay near the focused box, and a box must never be hidden by the keyboard.
2. **Many boxes.** Designs with 6 to 9 text lines (a wedding invite has 7): one long list or steps (the issue leaves it to design). The longer, the more customers leave; required boxes first.
3. **Arabic digits and dates.** Customers type ١٢ or 12; the card may show Arabic-Indic or Western digits per design. The editor already reads both in number boxes. A date typed free (15/4, الخميس ١٥ أبريل) cannot be validated as a date; a date picker gives its own language on each phone (Android picks the phone's setting). Needs a rule per design: free text vs picker.
4. **Phone number.** `01xxxxxxxxx` (11 digits), spaces and `+20`, and the Arabic digits; bidi: a number inside Arabic text reads the wrong way round without a direction mark (the code keeps numbers unspaced for this: `FIELD_SAMPLES` comment).
5. **Mixed Arabic and English in one box** («Omar & عمر»): `textDirection` handles the direction of the card text, the box needs `dir=auto` (it has).
6. **A required box left empty** vs. the existing «Put your own name?» question. Two kinds of "check" need one rule.
7. **Typing slowly makes the picture lag**: today it redraws 350 ms after the last key; the shrink and warning must follow without flicker.
8. **A name above 45 letters is cut today**; the new rule says never cut, so the 45-letter cap (`NAME_LEN`) and the server's own limits for item text must be checked together.
9. **Photo from a phone**: HEIC is handled (#338); a big photo from a modern Android is slow to read on a 360 px phone; the frame must say it is working.
10. **Fonts**: an English-only font typed with Arabic is swapped by `ARABIC_FOR`; Format must offer only fonts that have the letters typed.
