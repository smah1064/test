# Lot `da-` (#350): the design's own screen, S1 to S7 and S14 (Arabic, 360 first)

## Re-shoot everything (one command)
```
cd /home/user/test/docs/uiux/work/2026-12-06-design-applies-to/mock && node da-words-build.js && node da-build.js && NODE_PATH=/opt/node-tools/node_modules node da-shoot.js
```
`da-words-build.js` reads the spec's tables (and, for reused keys such as `rd.*`, `ap.waitingHere`, `pm.proc.cnc`, the site's own i18n files, read only) into `da-words.js`.
`da-build.js` writes `da-*.html` (real stylesheets from `public/css`, Cairo, real product and group names from `src/products.js`; `da-data.js` re-computes the sample story: 26 of 69, 8/13, 9/14, 4/5, 2/3, 0/11, 3/4, 0/18, 0/1 and the 6 shape-greyed products, all equal to the spec).
`da-shoot.js` starts its own read-only server (`da-serve.js`, port 4850), shoots at 2x, cuts a picture taller than 2,400 px at a row or card edge, runs the checks and writes `da-checks.json`. To click through a page in a browser: `node da-serve.js` then open `http://127.0.0.1:4850/mock/da-s1.html`. `da-used-words.json` lists every word key the pictures use (96).

## Pictures (all in `img/`, 2x; a "full" picture is the whole panel at its own height, so its footer is at the end of the last part)
| file | shows |
|---|---|
| `da-s1-ar-360-1`, `-2` | S1, `sq-not-lazy`, Management, 3 unsaved changes, 8 groups folded except «المنزل» (open: ticks, colour lines, «مج سحري» with «اتشال يدوي»), amber dots on «المنزل» and «هدايا ومناسبات», «معروض على ٢٧ منتج من ٦٩», «٣ تغييرات» |
| `da-s2-ar-360-1`, `-2` | S2: same screen with «للأعمال» open (0 of 18; 3 greyed rows with ⚠ شكلها مش مناسب للمنتج ده) |
| `da-s2-ar-360-warn` | S2: the one-time question (centred dialog) for «بانر فليكس بحلقات», bar still ٣ تغييرات |
| `da-s2-ar-360-after` (extra) | after «شغّله برضه»: ticked row, tag «شغّال رغم التحذير», reason stays, ٤ تغييرات, ٢٨ |
| `da-s3-ar-360` | S3 exact-shape `cnc2-panel-alhamdulillah`: notice, flat list of 3, «منتجه الأساسي», «الألوان: كلها (٤)», `da.d.lockHidden`, «معروض على منتج واحد من ٣» |
| `da-s4-ar-360-1`, `-2`, `-3` | S4 licensed `lic-sm-invitation`: draft note, licence card, «إكسسوارات» (desk mat with two ⚠ lines) and «هدايا ومناسبات» open (invitations ticked and blue-tagged, in-list products plain, others with the licence line, «كروت أسامي المعازيم» with two lines) |
| `da-s5-ar-360` | S5 colours sheet over S1: 4 of 7 ticked, hint, `da.col.allFine`, «كل الألوان» switch, «تمام» |
| `da-s6-ar-360-a` | S6a categories sheet: «جمل مضحكة» (الأساسي) + «تحفيز», effect line 26 to 32 with the six names |
| `da-s6-ar-360-b` | S6b summary sheet, Catalogue variant: الأقسام, اتضاف (٦) names, «من ٢٦ لـ٣٢ منتج», `rd.askTeam`, «ابعت للموافقة» / «ارجع» |
| `da-s7-ar-360-mgmt` | S7 Management: toast «اتحفظ ✓ اتضاف ٢ واتشال ١» + «تراجع» above the footer, saved tags, no change bar (Save off) |
| `da-s7-ar-360-cat` | S7 Catalogue (ruling 2): top amber note + «شوف طلباتي», blue tag in the head, blue footer line «اتبعت للموافقة: مستني الإدارة», Save off, toast «اتبعت للموافقة ✓» |
| `da-s14-ar-1366-1`, `-2`, `-3` | S14: wide panel over the list (side menu at the right, 8 groups open in two columns, identity left column, footer one row) |
S7 and the warn/sheet pictures are phone screens (360 x 780), not full pages; the rest are full pages.

## Measurements (script, every picture: all 12 pass)
- Sideways scroll: `scrollWidth` = 360 on all 11 phone pages (1366 on S14); no inner scroller wider than its box; nothing cut at the sides.
- Text: smallest 12 px (codes in `.rd-id`); no word broken across lines (checked word by word with Range rects); codes in `<bdi dir=ltr>` / `.rd-id`; English letters in names in `<bdi dir=ltr>`; no Latin digits outside codes (digits standing alone in product names, e.g. «طقم كوستر (4)», are shown Arabic-Indic: «(٤)»; `A5` and `A3` stay).
- Targets: smallest ticked, tappable thing is 44 x 44 on every page (rows, row ticks, group ticks and fold buttons as two separate targets, colours link, «غيّر الأقسام», «شيل», switches, buttons, toast action). The 1366 background side menu (today's own, behind the scrim) is not counted.
- No `opacity` on any text; the only dimmed things are disabled buttons (today's `.btn:disabled`) and the scrim.
- Numbers add up on every page (script compares the summary line, each group's «a من b», the ticks): S1 27 = 8+8+4+2+2+3+0+0; S2 27; S2-after 28; S3 1 of 3; S4 1 of 69; S5/S6 26; S7 27; S14 27.
- Colour pairs found (all >= 4.5): `--ink` on white 17.41, `--ink-2` on white 7.96 / on `--bg` 7.43, `--ink-3` on white 5.35, neutral tag 11.48, blue tag 8.79, amber tag 7.15, `--tone-warn-ink` on `--bg` 7.52 and on `#fff8e6` 7.61, green tag 6.94, white on accent 5.01, white on ink 17.41, blue footer line on `--bg` 9.65. Pairs NOT in ds.md §0: accent link text (`.link-btn`) on `--bg` 4.67, on `#fff8e6` 4.73 (forced row), and on `#fff0eb` 4.51, and `--ink-2` on the grey `.na-note` `#eceef3` 6.86 (today's note). They pass 4.5 but are tight: see item 14.
- Console errors: none; no failed request.

## What I could not draw as written (closest thing drawn)
1. **Header back arrow (spec S1).** `ds.md` §1 says a `.na-x` close (✕) at the inline-end; drawn as ✕.
2. **Group names.** The spec's tables write «مناسبات» and «صور»; the spec's rule says headers are the existing category names, so I drew the shop's own: «هدايا ومناسبات», «طباعة صور». The chief should say if the short ones are wanted (db- lot must use the same).
3. **Tag «من القسم»** is defined but not drawn on plain ticked rows (it would sit on 26 of 27 rows, ds.md allows two tags at most). Tags show only where a row differs from the category: added, removed, forced, own, hidden.
4. **S1 open group.** The task asks for one open group: only «المنزل» is open (it shows the removal and colour lines); «هدايا ومناسبات» (the two additions) is folded with its amber dot. The additions' blue tags are visible in S7 (mgmt), S14 and the S2 pictures' count only.
5. **«رجّعه لقائمة القسم»** is drawn on S1 although the design's saved state has no hand differences (the spec says "only when the design has differences"); it has them once saved. Drawn in S1, S2, S7, S14; not in S3, S4, S5, S6.
6. **S4 pill (resolved, ruling 3c).** The pill is today's `rd.st.none` («مش ظاهر على الموقع», red tag), since the collection is a draft.
7. **S4 rows.** Rule 11 puts the licence warning on every product outside the 12, so almost every row is greyed with a licence line. Only «إكسسوارات» and «هدايا ومناسبات» are open (desk mat with two lines, a ticked invitation, in-list plain rows: tablenumbers, postcards, sign). «تيشيرت كلاسيك» (one line) and «مج سيراميك» (plain) sit in folded groups and are not drawn; «مج سيراميك» and «بوستر بإطار» are the in-list ones there. The identity picture is the shop's generic invitation photo: the official art files in `public/img/art/licensed-spiderman` are placeholders ("MOVIE TITLE PLACEHOLDER").
8. **Words not in the spec's tables.** The closing button of S6a is «تمام» (`da.col.done`, borrowed from the colours sheet). `da.d.lockHidden` uses the table's sentence («٦ منتجات تانية (حفر وقص CNC) شكلها مختلف: مش معروضة.»), a little different from the example in S3's prose. The visually hidden «تحذير:» of ds.md N2 is not added (not a spec word; the ⚠ glyph carries it visually, and screen readers get the row's `aria-describedby`).
9. **S6b is the Catalogue variant** (shows `rd.askTeam` and «ابعت للموافقة»); the Management variant differs only in the button. A Catalogue footer with unsent changes (`pm.sendHint` line) is not drawn.
10. **S7 Management "no bar".** Drawn as the panel's footer with «احفظ» off and no change line (ds.md N3 count 0), plus the toast above it.
11. **Toast action** keeps today's own look (outlined, 44 high, `admin-orders.css:208`); no change from me.
12. **S2-warn.** «بانر فليكس بحلقات» is the 18th row, so it sits under the dialog's lower edge; its ⚠ line shows below the dialog. The result after yes is the extra picture `da-s2-ar-360-after`.
13. **S14.** The columns are about 310 px wide, so the colours line and the tags do not fit on the name's line and wrap under it (the same line as at 360, indented); the groups are opened all together as the spec says, which makes the panel about 3,000 px tall, cut in three. The colours sheet at 1366 (centred 480) is not drawn: it is the same `da-sheet` and S5's content.
14. **Accent link text on tinted grounds** (4.51 to 4.73) is outside ds.md §0's pairs (accent is listed on white only). Suggest the design-system specialist rules on `.link-btn` on `--bg` and on the forced row's `--tone-warn-note`.
15. **Row weight.** Names are 700 for every row (ds.md N2); with 69 rows the list is heavy. A 400 for unticked rows would help scanning: a ds question, not changed.
16. **Pictures of the design on its product.** S1 shows the design's own art (`not-lazy.svg`) in the 96 px box, not a render on the T-shirt (no such render without the server); S3 uses the real `lifestyle/calligraphypanel.webp` photo.

## Ruling 3 fix round (all four done, re-shot, every PNG opened)
a. **Group tick.** A dash whenever some but not all of the group's products are on (count under the total), also when the rest are greyed; a full tick only when count = total. «إكسسوارات ٤ من ٥» and «أدوات مكتبية ٢ من ٣» now show a dash. Fixed on every picture (S1, S2 and its warn/after, S3/S6 backgrounds, S4, S7, S14). **Tap rule:** a tap on a dash turns on every product that can be turned on; when none is left, it turns the group off.
b. **S5 is the suggestion case.** Design `ce-18-kebert` («١٨ كبرت خلاص», made on black) on «هودي», 6 colours, drawn before the button is pressed: all six on, the «كل الألوان» switch on, the hint `da.col.hint`, the line `da.col.sugg` (أسود، كحلي، نبيتي، زيتي), and the button `da.col.use`. No spec word was missing («تمام» is `da.col.done`, as before). The background is that design's screen: its name from the site's data (digits shown in Arabic-Indic), art drawn from the design's own text items (Righteous "18", Lalezar «كبرت خلاص» on black) because the site has no image file for it.
c. **S4 pill** is `rd.st.none`.
d. **Amber dot** on a group head has `role="img"` and an `aria-label` with the footer's change line (`da.chg` plural). No visual change.
Measurements after the re-shoot: all 12 pages ok; scrollWidth 360/360 (1366 on S14); min font 12 px; min target 44x44; no console errors; counts add up (S1 27, S2-after 28, S3 1 of 3, S4 1 of 69, S7 27, S14 27).

## Ruling 5 (issue 3): `da-s6-ar-360-c`, the summary sheet, Management variant
- Picture `img/da-s6-ar-360-c.png` (page `mock/da-s6c.html`; the re-shoot command above already builds and shoots it). Same `da-sheet`, header, rows and footer as `-b`; footer is «احفظ» + «ارجع», no `rd.askTeam` line.
- Sections, in this order, each once, for `sq-not-lazy`: `da.sum.added` (٢: كارت تهنئة، كروت بوستال وكروت شكر), `da.sum.removed` (١: مج سحري), `da.sum.colours` (تيشيرت كلاسيك: ٤ من ٧), `da.sum.cats` (+ تحفيز), `da.sum.warn` (بانر فليكس بحلقات, with ⚠ and `da.why.shape`), result `da.sum.result`.
- **The sum:** 26 + 2 added + 1 turned on in spite of its warning - 1 removed = **28**, so the line reads «من ٢٦ لـ٢٨ منتج». The colour limit and the category change no count. (The warned product is counted as an addition although it is listed under تحذيرات, not اتضاف.)
- Word notes: the colours row is the name plus the number part of `da.d.colours` («٤ من ٧»), since the spec's row example is «تيشيرت كلاسيك: ٤ من ٧»; the section order is mine (the spec lists added, removed, colours, categories, warnings; `-b` put categories first, left as it was). `da.sum.result` is written in the spec with «من {a}» only on the first form; the words script now puts «من {a}» on every form (so `-b` also reads «من ٢٦ لـ٣٢ منتج» as before).
- Build notes done: a product row's tags are now part of its accessible description (`aria-describedby` on the row's meta block, which holds the tags and reason lines, also when there is no reason); the amber dot's name is the full `da.g.dot` sentence («اتغيّر في المجموعة دي: …» + the `da.chg` form). No visual change.
- Measurements: all 13 pages ok; scrollWidth 360/360 (1366 on S14), min font 12, min target 44x44, no console errors.

### Ruling 5 corrections to `-c`
- «بانر فليكس بحلقات» (turned on in spite of its warning) is listed under «اتضاف (٣)» (three names) and also under «تحذيرات» with its ⚠ reason. The «الأقسام» section is removed from `-c` (in `-b` adding «تحفيز» brings six products, which would contradict the result). Four sections: اتضاف (٣), اتشال (١), الألوان, تحذيرات, then «من ٢٦ لـ٢٨ منتج»: 26 + 3 − 1 = 28.
- **Build note, section order:** «الأقسام», «اتضاف», «اتشال», «الألوان», «تحذيرات», then the result; a section with nothing in it is left out.
