# Design-system pass: type or paste a list of names (#344)

Task 2026-12-06-names-list. Light only, Arabic 400 / 700, phone 360 first. Nothing here is a screen. Tokens as in `styles.css:1-47` (`--ink`, `--ink-2`, `--ink-3` `#646b7a`,
`--line`, `--bg`, `--accent`, `--accent-soft`, `--bad`, `--tone-*`, `--radius-sm` 8, `--radius` 12). Read: the spec, rulings 1-5, owner answers, `today-sheet.png`,
`img/today-5-warnings-price.png`, `renderMerge` (`editor.js:8321-8376`), `mergeReport` (8300), `rowList` (8320), `openNames` (8550), `editor.html:369-373`, `styles.css`.
Numbers measured earlier on the same code (360 x 780): the sheet's scroll is 281 px (36dvh) between a 62 px head and the 87 px buy bar; fields 48 px, 16 px text.
**Fact the spec missed:** today's names panel is the last section of the **Product sheet** («المنتج والطبقات», `#sec-merge`, shown by `body.sheet-product`, `styles.css:489-490`), under the pack grid (picture 1 of `today-sheet.png`). It has no sheet of its own.

## 1. Screen by screen (existing parts first)

| # | Built from | Notes |
|---|---|---|
| N1 empty panel | Section `#sec-merge` with `h3` + `p.muted.small` help (`editor.html:369-372`). The two ways in: `.side-tabs` > `.side-tab.active` (`styles.css:206-209`; used for Front / Back in the editor and the preview window), `role="tablist"`. Box: global `textarea` (`:115`, `:131`, r10, 1 px `--line`, focus 2 px `--accent` `:123`), `dir="auto"` (`:135` keeps its hint on the page's side), 16 px on phones (`body.editor-page textarea` `:1708`). Button: `.btn.btn-primary.btn-sm`. File tab: today's `.grid-2` with `data-merge="upload"` / `"example"` (`editor.js:8330-8334`), untouched | `.side-tab` is about 32 px high: set `min-height: 44px`. Greyed button = `.btn:disabled` (opacity .5, `:102`) + a visible `p.muted.small` reason line (no hover-only text); use `aria-disabled` + `aria-describedby` so the reason is read |
| N2 typing, keyboard open | Same box, `rows="4"` (about 111 px at 16 px / 1.45). Live count under it: `p.muted.small` with `aria-live="polite"`. Buy bar hides while the box has focus: the editor already hides its bar this way for the shop-edit dialog (`editor.js:9574`) | see 4.1 for the height problem |
| N3 tidy list | Summary row `.merge-sum` (`styles.css:1077`, count in `<strong>`, «شيل القائمة» as `.btn.btn-sm`); small notes («اتشالت ٣ سطور فاضية»): `p.muted.small` (13 px, `--ink-3`), not warnings; repeats and long names: `p.small.merge-warn` (`:1080`, same raw amber as today) + `rowList` row numbers (`.link-btn`, `editor.js:8320`) + one `.btn.btn-sm`; the list: **M1**; price line: today's `p.muted.small` line (`editor.js:8375`) | repeat and long marks in a row: `.pill` 12 / 700 (`styles.css:288`) with `--tone-warn-bg` / `--tone-warn-ink` (no new colour) |
| N4 name tapped | Today's preview: `.merge-nav` (`:1078`: `‹` `data-merge="toggle"` `›`) and `data-merge="end"` «ارجع للتعديل» as `.btn.btn-sm.btn-block`; selected row: `.layers li.active` look (`:252`, accent border + `--accent-soft`). Remove toast: `toast(msg, 'success', {label, run})` (`common.js:~770`, `.toast-action` `styles.css:153`) | toast action is a bare underlined link: add `min-height:44px; min-width:44px` as `body.editor-page.gloss-page .toast-action` already does (`:2590`) |
| N5 WhatsApp offer | `p.small.merge-warn` card + before / after lines (two `<bdi>`, `dir="auto"`) + `.grid-2` with two `.btn.btn-sm`: «شيلها» `.btn-primary`, «سيبها» plain (the same pair as today's «ارفع» / «ملف مثال») | one primary |
| N6 over 1,000 | `p.small.merge-warn` exactly like `merge.truncated` (`editor.js:8350`); «اعرض الباقي» = `.btn.btn-sm.btn-block` | |
| N7 last check | The `#rights` dialog pattern without the tick: `.pv-modal > .card.rights-box[role=dialog][aria-modal][aria-labelledby]`, `h3`, `p.small` (line 1.7), `.row` with `.btn` + `.btn.btn-primary` (`editor.html:474-485`, `styles.css:1054`; called like `confirmRights()` `editor.js:2691`). Here «أضف إلى السلة» is the primary (nothing is wrong), «ارجع للأسامي» plain, focus on the plain one | one `h3` is the label; Escape and tap outside = back |
| N8 pack product | Price note: the same `p.muted.small` line, new words. Count chip: `buy.names*` as today. Greyed numbering row: see N1's greyed rule | |
| N9 numbering (step 2) | Start and how many: `.num-step` (− field +, `styles.css:1646`) with `type="text" inputmode="numeric"` (not `type=number`: it drops Arabic digits, `editor.js:4579` comment), `.field` + `label`, two in `.grid-2`; digits «١٢٣ / 123»: `.btn-group` with `.btn.btn-sm.active` and `aria-pressed` (the editor's bold / italic group, `:239-241`); padding: a third `.num-step`; result line `p.muted.small` | |
| N10 columns (step 2) | Chips: `.chips > .chip[data-merge-field]` `{عمود ١}` (`editor.js:8353`, `styles.css:236-238`) with «مش مستخدم» as a `small` inside the chip; «أول سطر عناوين»: `label.check` (`:378`) with 44 px line (`.pack-items .check` `:2453`); list with two cells: M1 variant | `.chip` is about 33 px: set `min-height: 44px` (as `.text-kinds .chip` `:1871`) |
| N11 computer | Same panel inside the 320 px left `.panel` (picture `docs/uiux/work/2026-12-06-qr-tool/img/ds-desk-text.png`); N7 stays a centred `.rights-box` (max 460) | list scrolls in `.panel-scroll` |
| N12 states | Replace confirm: `POD.ask({title, text, yes, no})` → `dialog.pod-ask` (`common.js:713`; focus on «سيب اللي عندي»). Undo toast: as N4. `ed.listAgain`: today's error toast. Product without lists: `p.muted.small` in place of the panel | |

## 2. New parts

**M1. Names list row.** Nothing in the shop's editor is a list of rows with a real delete target: `.layers li` (`styles.css:250-254`) is the nearest (r8, 1 px `--line`, 13 px, `.active` accent) but its buttons are 2 px padded, and `.na-row` is dashboard only.
Built from the `.layers li` look: flex row, gap 8, `--radius-sm`, 1 px `--line`; **min-height 44**, text 14 px `--ink`, number at the start in `--ink-3` (page digits); name `<bdi dir="auto">` cut with an ellipsis; the marks (`.pill` tone-warn: «هيتصغر», «مكرر»); at the end a **44 x 44** remove button (`.btn-icon`-like, trash from `FB.del`, `editor.js:3585`, 18 px, colour `--bad`, `aria-label` = «شيل الاسم ده: {name}»), shown on the tapped row only (spec rule 11) or always on desk. Gap between rows 4 (as `.layers`).
States: normal, selected (`--accent-soft` + accent border), repeat or long (the pill, row unchanged), focus 2 px `--accent` offset 2 (the button has no ring of its own). Step 2: a second cell (grid `minmax(0,1fr) minmax(0,1fr) 44px`); column titles one `small muted` row above. 20 rows = about 960 px at 360: see 4.3.
Right to left: the number sits at the right in Arabic, the remove button at the far left (logical `margin-inline-start:auto`); names are `dir="auto"` per row, so an English name stays left to right inside its own `<bdi>`.
No other new part: the offer row, small notes, the warnings, the last-check card, the greyed row, the toast and the confirm are all today's.

## 3. Direction rules

- The names box and each name: `dir="auto"` (rule at `styles.css:135` makes the empty box follow the page); a line starting with Latin letters reads left to right on its own.
- Numbering boxes: `dir="ltr"`, `inputmode="numeric"`, Arabic or Latin digits accepted as typed. The result «٠٠١ … ٠٥٠» / «001 … 050»: each number in its own `<bdi>` so Latin digits do not reorder around the dots. Chosen digits apply to the card's number only; the panel's own counts stay in the page's digits (`POD.num`).
- The list, tabs, buttons, count and notes read right to left in Arabic and mirror in English (logical properties only). The card on the canvas is never mirrored.
- Chips `{الاسم}` stay as typed; the braces are Latin and stay in order (wrap the chip text in `<bdi>`).

## 4. Where the spec breaks the design system or today's layout (with the fix)

1. **Rule 25 (box at the top of the sheet, 4 lines, count + button above the keyboard, buy bar hidden) does not fit today's panel.** The panel is the last block of the Product sheet, behind the pack grid, inside a 281 px scroll. Tabs 44 + gap 8 + label 25 + box 111 + count 22 + button 48 + gaps = about 275: it fits only with nothing else above it. Fix: opening names from «المزيد» or the rail shows the sheet in a **names mode** (a body class like `sheet-product`): only `#sec-merge` inside the sheet, title «اطبع قائمة أسماء» instead of «المنتج والطبقات», the same 62 px head and ✕ (44). Box 3 lines on phones (about 88 px) growing to 6, which gives 22 px back. The editor freezes its height while a field has focus (`editor.html:40-43`), so the keyboard covers the lower part; keep the order: tabs, box, count, button, then help. Needs a real phone before the picture is final.
2. **The undo toast lasts 8 s in the spec; today's toast with an action is 6 s** (`common.js:783`, up to 10 s only for long text). Fix: say 6 s, or the builder adds a duration. Recommend 6 s: no change to the shared toast.
3. **20 names first = about 960 px of list** in a 281 px scroll (3 to 4 screens). Fix: 10 names first on phones, «اعرض الباقي» adds 10; 20 on desk. Count, price and buy bar stay in view as they are outside the scroll.
4. **Count words mix.** Today's summary says «٥ نسخ» (`merge.count`); the spec's live count says «٥ أسماء». Both would show on N3. Fix: names in the box and the list header («٥ أسماء»); the price line keeps copies or packs; `merge.count` changes with #382's words (a count says what it counts).
5. **Tap targets.** Today's `.link-btn` row numbers (`editor.js:8320`) and `.btn-sm` (32 px) are under 44 in the editor (the 44 rule excludes `.editor-page`, `styles.css:128`). Fix: `min-height: 44px` on every new `.btn-sm`, chip, tab and row number (rows 12 listed, then «…»).
6. **Raw colours.** `.merge-warn` is raw (`#fff6e5`, `#f3d9a4`, `styles.css:1080`); the new warnings reuse the class so all notes match. Do not switch only the new ones to `--tone-warn-*`. A known gap, not part of this task.

## 5. Open points for the chief of staff

1. **Names mode of the sheet (4.1).** It changes today's layout (a new way to show `#sec-merge`). Recommend yes; it is the only way the box and the button stay above the keyboard. The editor chat builds it; the picture shows it.
2. **First 10 names, not 20, on phones (4.3).** Recommend yes; a spec edit of rule 13.
3. **Undo 6 seconds (4.2).** Recommend yes; edit rules 9 and 18.

## 6. To add to `docs/uiux/reference/design-system.md` later (not done)

M1 as "proposed (task 2026-12-06-names-list)"; the editor's names panel parts (`.merge-sum`, `.merge-nav`, `.merge-warn`, `rowList`); the toast action's 44 px size; the rule that `.side-tabs`, `.btn-group` and `.chip` are 32-37 px in the editor and need `min-height: 44px` on phones.
