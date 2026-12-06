# Lot `nl-` (#344, names list): N1 to N11, Arabic, phone 360 x 780 (N11 at 1366 x 1000), 2x

## Re-shoot
```
cd /home/user/test/docs/uiux/work/2026-12-06-names-list/mock && NODE_PATH=/opt/node-tools/node_modules node nl-build.js && NODE_PATH=/opt/node-tools/node_modules node nl-shoot.js
```
`nl-build.js` opens the REAL `public/editor.html` through `nl-serve.js` (read only, port 4870). The real name-list flow is used for the list, the field on the card, the row preview and the price bar (the parse answer is faked with the sample story). Only the names panel markup (`nl-parts.js`, `nl.css`, words in `nl-words.js` by spec key) is the design's own. Checks: `mock/nl-checks.json` (all 17 pass: no sideways scroll, targets >= 44, boxes >= 48 / 16 px, text >= 13 px except the 12 px pill, nothing clipped, rtl, no console error).

## Pictures (`img/`)
N1 empty, greyed button + `merge.paste.none` | N2 keyboard (page = the 490 px above a 290 px keyboard) | N3 result view (count, tidy notes, repeat, long name), `-scrolled` end of list (rows 7-10 with «هيتصغر», «اعرض الباقي», price note), `-top` the top of the same panel (tabs, box) | N4 name 3 tapped, `-removed` toast «رجّعه» (24 names, price 288) | N5 offer | N6 1000 of 1200 | N7 last check | N8 bizcards, 5 names, 750 | N9 table numbers (card shows ٠٧), `-list` its list, `-greyed` bizcards | N10 two columns, `-list` its rows | N11 computer. Extras (`-top`, `-list`) exist because the 281 px sheet cannot hold one view. N12 not drawn: everything is understood in words.
Prices come from the real price bar: 25 place cards 300, 24 = 288, 1000 = 12,000, 5 bizcard packs 750.

## Deviations
1. Sheet height kept at today's 36dvh (281 px). It shows about 5 rows; N3, N9, N10 need two views. **Ruling asked:** give names mode a taller sheet (about 48dvh)?
2. N2: the editor freezes its height while a field has focus (`editor.html:40-43`); drawn as the sheet filling the space above the keyboard, canvas and price bar hidden. The builder must lift the freeze in names mode. Needs a real phone.
3. List rows wrap a long name (no ellipsis, ds said ellipsis) so the whole spelling is visible.
4. Chips «ضيف حقل» and the preview strip sit after the notes (strip above the list); numbering block sits under the box area. Positions are my choice.
5. N10 uses a shorter name for row 8 (the long one would add a «هيتصغر» card that hides the two-cell list); «مش مستخدم» is not visible because both columns are used on the card.
6. N5 shows the offer between box and count/button; button stays enabled.
7. Numbers over 999 use the site's `٬` separator (`POD.num`), not the spec's «١٠٠٠».
8. Real today's text still on the page: price bar says «٢٥ اسم», desktop price text unchanged.

## Missing words (not invented; listed)
- A row tag for a repeated name (ds mentions «مكرر»): not drawn; repeats shown only in the warning's row numbers.
- Label of the numbering button (used `merge.num.title` «رقّم النسخ»).
- N7: the price amount is the bar's number; the line uses `merge.priceNote`.
- List header for a numbered list: used «٢٥ نسخة مرقّمة» from spec section 4's main-chat words (N9).
- Today's `merge.help` (talks about Excel header row) contradicts the paste box; hidden on N11 and in names mode, replaced by `merge.paste.help`. Needs a decision.

## The picture's own doing (not to be built)
Grey keyboard (N2), faked parse answers, the 6 s toast being static, scroll positions, the dimmed page behind N7, the sample card text «مكتب النيل», the place-card tent look (real editor).

## Ruling 7 fix
Numbered list (N9, N9-list): the price bar count now reads «٢٥ نسخة مرقّمة» instead of «٢٥ اسم» (set in nl-build.js, flag numberedBar). No other picture shows a numbered list.

## Ruling 8 changes (re-shot)
- `nl-n3-ar-360-top`: box on top with the names, button «حدّث الأسامي» greyed, line «مفيش تغيير في الأسامي»; the count stays. Every picture with a list now shows this update state in its box area (scrolled out of view in most).
- `nl-n10-ar-360`: «لقينا عمودين من جدول». N10 and `-list`: tables 1,1,2,2,3... (card row 1 still «أحمد علي - طاولة ١»).
- `nl-n9-ar-360-greyed`: «رقّم النسخ» is the disabled primary button (`.btn:disabled`), reason line under it.
- Row-number links: 44 px target (min-width and min-height 44, padding only), `aria-label` from `merge.rowLink`; remove buttons `aria-label` from `merge.name.removeRow`. N9 header uses `merge.num.list`.
- `mock/nl-checks.json` now holds all 17 pictures (`nl-shoot.js` merges results when re-shooting one picture).
- Opening the mock pages: they link the site's own CSS and fonts by absolute path (`/css/...`, `/fonts/...`), so file:// does not style them (tried, fonts break). Run `node mock/nl-serve.js` and open `http://127.0.0.1:4870/mock/nl-n3.html` (pages: nl-n1 ... nl-n11, nl-n4-removed, nl-n9-greyed).
