# Final-review fixes, customer's side (rows of qa-final.md): notes

Local shop: a scratch copy on port 4744 (the earlier helper's `finishes/cust/shop`, same files as the repository), data in `finishes/cust2/`. Stopped by its own process number. Nothing in `src/` or `public/` touched; nothing committed.

| Row | What changed | Re-shot |
|---|---|---|
| 1 | `fb-stage.js` `words.raw`: a cut inside the phone number's isolate now drops the number; the sentence reads in order, the full stop ends the last line. | f28 (2-list, 4-whole, sheet), f29 (3-ask, sheet), fb-f28 |
| 2 | f42: the Realistic tab now draws the folder with the black card chosen in the page's memory (`fd-preview.js`), so the pocket is dark as in the editor. f50: `fd-setup.js` makes the folder's cart picture with the black card, saved design keeps the product's own colour. | f42-1-real (+ sheet), f50 (all) |
| 3 | `fd-sheet.js`: the code-name line replaced by ruling 30 c's sentence (a drawing; the built preview moves the light as the page turns; tested on real phones first). Caption 1 claims only what the frame shows. Caption 4: no "scaling" sentence. Plain words, no pixels. | f18 strip |
| 5 | Close-up of the band centred (`at` in `fd-preview.js` closes); new `f18-ar-360-7-close-line.png` (chip «بصمة فويل فضي»), caption 7 added. | f18-6, f18-7, f18 strip |
| 6 | `fc-stage.js`: the print-area label (today's words) drawn dark grey and slid or shrunk inside the canvas when cut. | f34, f35, f36 |
| 7 | NOT changed. Both are today's real code, not the mock's: «حافة» is `gloss.zone.edge` (public/js/i18n-gloss.js, #306 edge band label), the DPI badge is the editor's own (editor.js ~1086), both drawn over the size label the editor draws above the page. Report separately as a fault of today's editor. | - |
| 8 | `finish-data.js` `meter.band.spotuv = 4`; `fb-stage.js` uses it for the letterhead (f28 said 3 because its band is drawn near the edge). f28 now 4%; f16 and f11 already 4%. Folder and dashboard figures not touched. | f28 |
| 16 | `fa-strips.html`: «تعبئة سادة» is «تعبئة عادية»; «٢٨ بكسل» and the pixel build note removed (f07 pair, S2). | f07 pair, S2 |
| 17 | Source: `ux-spec-customer.md` section 8: new rows `finish.for.sheets` / `finish.for.folders`, and the `{for}` sentence; `fa-words-build.js` run (263 keys); `fa-editor-page.js` uses `finish.for.sheets`. Toast: «لـ ١٬٠٠٠ ورقة». | f06, S2 |

## Checks
fa-shoot (all): all checks passed. fb-shoot f28 f29: 10 pictures, no fault. fc-shoot f34, f35, f36: all clean. fd-shoot f18, f42, f50: all checks passed. Sums unchanged (4,900; 21,400). No picture I re-shot is over 7,900 px (fa-00-parts and f14/f15 en were already taller, not part of this task; fa-shoot re-shot fa-00-parts by the way).

## Looked at myself
f28-4-whole, f18 strip, f18-7, f42-1, f50-2, f36-1 (crop), f35-1, f06: row faults gone. Honest: f18-7 shows the silver line as a dark grey rule, off-centre to the left; it is the weakest finish, as the review said. f35-1: today's rotate handle sits over the end of the label (editor's own).

## Not done / not checked
Row 7 (above). Words «28 px» in q13 (b) and the key sheets (fa-key, f15) not touched (not named). The f42 sheet's key title still says "still()" (code name, not named). By-products re-shot by fa-shoot: f02, f09, f10, f13, f15, fa-00-parts. Context7 not reachable (proxy 403): no library docs read. Chromium only.
