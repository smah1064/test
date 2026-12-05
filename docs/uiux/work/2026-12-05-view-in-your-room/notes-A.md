# Notes, designer A: window and camera frames, «شوفه في مكانك» (#323)

5 Dec 2026. Every frame was drawn on a local copy of the site (`PREVIEW_LOCK=off PORT=4487`, data copied to scratch;
the copy's private-preview flag `db.preview.on` was switched off in the scratch copy only, or `/api/*` answers "invited
people only"). Scripts in `mock/` (prefix `a-`), pictures in `img/`, all PNG at deviceScaleFactor 2. Phones 360 × 800,
computers 1366 × 768.

## Frames made

| Id | File(s) | How |
|---|---|---|
| v1 before | `v1-ar-360` | Real editor (`/editor?library=ph-poster&product=poster&color=black`), window, 3D tab; nothing injected (spin stopped for a still) |
| v2 before | `v2-ar-1366` | Real `/design` poster page, untouched |
| v3 before | `v3-ar-360` | Real `/product?id=canvas`, untouched |
| v4 | `v4-ar-360` (editor, poster 45 × 60), `v4-en-360` (/design, canvaswide 60 × 40), `v4-ar-1366`, `v4-en-1366` | Real window + shared parts; size lines on the real 3D (see below) |
| v4 extra | `v4-tabs7-ar-360` | The editor's 7 tabs + «في أوضة» wrapped at 360 (ds-check 9). Hidden tabs were unhidden for the picture only |
| v5 | `v5-ar-360` | v4 + N4 loading at 40 % (AR button disabled, `aria-busy`) |
| v6–v10 | `v6-ar`, `v7-ar`, `v8-en`, `v9-ar`, `v9-en`, `v10a-ar` (lost), `v10b-ar` (15 s) — all 360 | Camera stand-in page (`a-camera.js`) |
| v11 | `v11-ar-360` | Real window, view replaced by the error (text + «جرّب تاني» primary + «شوفه في أوضة» plain) |
| v12 | `v12-ar-360`, `v12-en-360` | Real /design window, canvas 40 × 60 (continues v9), strip `ar.back` + «بصّ تاني» |
| v13 | `v13-ar-360` | Same, strip `ar.iosAfter`. Nothing of Apple's screen is drawn (ruling 5) |
| v19 | `v19-ar-360` | Real /design page with the two buttons, in-app sheet (iPhone wording: Safari) |
| v20 | `v20-en-360` | Real editor window behind, in-app sheet (Android wording: Chrome), «Copy a link to your design» |
| v22 | `v22a/b/c-ar-1366` | Real editor window, tab «في أوضة» active with B's room (`b-room.js`) and B's QR panel (`b-qr.js`, states make / making / error `tooFast`), room chips «الصالة» «أوضة النوم» |
| v23 | `v23-ar-360`, `v23-en-360` | Real /design page + the second button and the sub-line |
| v24 | `v24-ar-360`, `v24-en-360` | Real /product canvas page + button under the photo and the sub-line |
| v25 | `v25-ar-360`, `v25-en-360`, `v25-ar-1366`, `v25-en-1366` | See "v25" below |

## How the parts are made

- **Shared window parts** (`mock/win-shared.css`, `mock/win-shared.js`, used by B too): tab «في أوضة» after «ثلاثي الأبعاد»;
  footer (tick «خطوط المقاس» beside «دوران تلقائي», AR / room button `.btn.btn-primary` with the 16 px cube of `#dp-preview`);
  choices row built from the page's own catalogue exactly as `design.js:441-464` (labels `design.size` / `design.color` or the
  product's `colorLabel`, `POD.sizeNote`, `POD.tr` for the page's digits); colour note; N2 pill; N4 bar; size lines; strips; error.
- **Size lines on the 3D** are not guessed: `frontFace()` takes the real model from the window's debug handle
  (`#pv-3d.__pod3d`, `preview3d.js:3134`), measures the piece's own box, and projects its front face's four corners through
  the real camera into `.pv-body` pixels. The lines follow those edges (width under the bottom edge, height beside the
  inline-end edge: left in Arabic, right in English), 18 px off the piece, 1.5 px `--ink-2` over a 3 px white stroke, 6 px end
  ticks, N2 pills with `<bdi>`. The view is the window's own first view with the spin stopped.
- **Camera view (v6–v10)**: `a-camera.js`. A drawn stand-in (ruling 6), not a photo: a plain painted wall with the back of a
  3-seat sofa (top at 85 cm) and a light switch at 120 cm, a tiled floor in gentle perspective (mat), a plain table top
  (mug); slightly blurred (more while the phone is "moving" in the hint states), light grain and vignette. One scale:
  105 cm of wall across 360 px (a phone about 1.2 m away). The piece in v9/v10a is the site's own 3D canvas model
  (`a-cut/canvas.png`, cut out with a transparent background from `preview3d.js`, `a-cutouts.js`), hung at 150 cm centre,
  40 cm wide at that scale, soft wall shadow. Over it only N1: size pill (top, pill), «✕» 44 round (top, inline-end), hint
  pill with the moving-phone icon drawn still, «اسحبها…» pill, scrim chip bar (white chips, active = ink + 2 px white ring),
  the "wall lost" pill with a 4 px `#ffd27a` inline-start border and «⚠». Scrim `rgba(22,24,29,.82)`, white 14 px 700.
  Fonts: the site's Cairo (the page is served from the site's origin).
- **v25 (/product window)**: `/product` has no window today. The window was built with the real markup on `/design` (same
  viewport, tabs limited to «ثلاثي الأبعاد» and «في أوضة», AR button plain, «اطلبه بالمقاس ده» primary) and its picture laid
  as the window over the real `/product?id=canvas` page (with the new button under the photo). At 360 the window is full
  screen as on every page.

## Decisions I took (please check)

1. **Phone header of the window**: with 4 or more tabs the «✕» wrapped onto its own line. On phones the title and «✕» now
   share the first line and the tabs take their own full line, wrapping (the editor already looks like this today at 360:
   see v1). CSS in `win-shared.css`, logical properties only.
2. **Phone footer**: hint on its own line; the two ticks (44 px lines); last row = AR button (fills) + «حفظ الصورة» (44 px).
   On `/product` a fourth row: «اطلبه بالمقاس ده» full width.
3. **On computers (1366) the 3D-tab button is «شوفه في أوضة»** (a computer has no AR; it opens the room with the QR).
4. **`/product` window: «اطلبه بالمقاس ده» is the one primary; the AR / room button is plain** there (ds-check 1 and 12: one
   primary per decision). Everywhere else in the window the AR button is the primary.
5. **Error (v11)**: the second button says «شوفه في أوضة» (`ar.btnRoom`, the spec's words); ds-check item 6 wrote
   «شوفها في أوضة». The footer's AR button is hidden while the error shows (the error's «جرّب تاني» is the primary), the
   colour note too.
6. **Order under the view**: view → strip → colour note → choices → footer.
7. **Hint states (v6, v7, v8, v10b) show no piece**: the piece appears once a surface is found (spec journey step 3). The size
   pill is shown from the start so the customer knows the size that will be placed.
8. **v10a (lost)**: the piece is drawn faded and blurred, the size bar stays (the piece was placed). **v10b (15 s)** uses the
   plain hint pill (it is guidance, not a warning) with the phone icon.
9. **The in-app sheet**: v19 iPhone wording (Safari), v20 Android wording (Chrome). In Arabic the words “Open in browser”
   are isolated in `<bdi>` so the sentence keeps its order.
10. **/design (v23)**: the two buttons share one absolute row at the picture's corner; at 360 they wrap to two lines over the
    picture's bottom. The sub-line is in the card's flow under the picture, `--ink-2` (ds-check 2). The row's bottom is
    lifted above the sub-line.

## Changes to the shared files after WIN-SHARED-READY

- `win-shared.js` `addChoices`: the chip labels now go through `POD.tr` (the page's digits: «٤٥ × ٦٠ سم», as /design shows
  them). Before, Arabic chips showed Latin digits. No API change.
- `samples.json`: canvaswide and mug changed (see its `_changed`, and `mock/A-TO-B.txt`): `ramadan-fanous` and
  `pp-sch-best-teacher-f` (the `designed/index.json` designs of those two) are not offered on canvaswide / mug, `/design`
  falls back to a tablecloth and a greeting card. Now canvaswide = `st-vintage-70s-sunset`, mug = `st-up-bokra` (both in that
  product's own ready list). B's v-frames made before 14:05 with `b-flat/canvaswide.png` or `b-flat/mug-design.png` show the
  wrong product's art; the chief of staff should check B's v14–v18 mug / canvaswide frames.

## What the build must add (for the build notes; not decided here)

- In `#pv`: the tab, the footer additions, `#pv-choices` (with the window's own ids added to the phone rules of
  `#dp-sizes` / `#dp-colors`: same values), the colour note, N2 / N4, the strip, the error with `data-net-retry`,
  the phone header rule (decision 1), and `min-height: 44px` for the window's buttons in the editor too (the editor page is
  excluded from the site-wide 44 px rule, `styles.css:128`).
- Size lines: drawn from the model's real edges (as `frontFace()` does) and following the turn while it spins, hidden by
  the tick; they must use the chosen size (the poster model is always built at 45 × 60, `preview3d.js:278-298`).
- The N1 layer is a DOM overlay of `<model-viewer>`'s WebXR session (Android Chrome only).
- `/design`: the button row wrapper at the corner and the sub-line in `.dp-stage`. `/product`: the button and sub-line under
  `.pp-photo`, the window markup, the 3D (import map, `preview.js`).

## What I could not draw honestly / limits

- The camera view is a stand-in drawing; the real camera picture, its light and its tracking cannot be shown before the
  build. Its colours are picture colours, not UI tokens (they are not N3 rooms).
- The mug in the camera view is not drawn placed (only the table hint, v8, as the frame list asks). The 15 oz mug has no
  outside size (ruling 8).
- The 3D at 360 gets small when the strip, colour note and choices are all open (v12, v13, v25: about 160–230 px of view).
  It fits without sideways scroll and every control is 44 px, but if Management finds the view too small, an option is to
  fold the colour note into the strip line while a strip shows. Not changed (the spec places both).
- The calligraphy panel's sample design carries the sample words «عائلة محمود» and the mug B drew carries «ميس منى»: these
  are the shipped designs' own placeholder names, not real customers; neither appears in my frames.
- Context7 was not reachable in this session (proxy refused), so no library documentation was checked; nothing in these
  frames depends on a library API beyond what the site's own code already uses.

## Checks done

Every frame: `scrollWidth` = 360 / 1366 (no sideways scroll); on phones every visible button, chip, tab and tick in the
window or sheet is at least 44 px high (swatches 40 with the 44 hit area, as the site's rule); no console errors from the
pages (the camera page's font error was fixed by serving it from the site's origin); Arabic frames carry no English except
Safari / Chrome / “Open in browser” (the spec's words) and the brand; no sign-in, no real names. All frames looked at in
montages.

## Fixes after the consistency check (5 Dec, ds-consistency.md + coordinator's fix round)

**Re-shot frames:** v4 (ar/en 360, ar/en 1366), v4-tabs7-ar-360, v5-ar-360, v6, v7, v8-en, v9 (ar, en), v10a, v10b (camera,
all 360), v11-ar-360, v12 (ar, en 360), v13-ar-360, v23 (ar, en 360), v24 (ar, en 360), v25 (ar, en at 360 and 1366).
**New frames:** `v23-ar-1366`, `v23-en-1366` (the two buttons in one row at the photo's corner), `v12-scrolled-ar-360`
(a shorter phone, 360 × 640, the window scrolled: the view keeps 240 px, the footer stays at the bottom).
Not touched (B's now): v19–v22 and every b-* file. Note: v19 still shows the old corner buttons on the /design page behind
its sheet (the page is dimmed under the sheet); re-shoot it with `designButtons(page, lang, 360)` if wanted.

1. **Strip (v12, v13)**: `.notice.is-neutral` (proposed): `--tone-neutral-bg`, `--tone-neutral-ink`, 1 px `--line` border;
   «بصّ تاني» the white `.btn.btn-sm`, 44 px. Pink `.notice` stays for errors only.
2. **View at least 240 px on phones (v12, v13, v25)**: `#pv.ar-scroll` (every window of mine has it): the view is
   `flex: 1 0 240px; min-height: 240px`, `.pv-box` scrolls, `.pv-foot` sticky (as `b-win.css`). The colour note is hidden while
   a strip shows. At 360 × 800 v12/v13 now fit without scrolling (view ≈ 255 px); v25 scrolls (its last swatch row sits
   under the sticky footer, which is the scroll state, not a cut); v12-scrolled shows the scroll on a 640 px phone.
3. **v23**: up to 640 px the two buttons are `.btn.btn-block` stacked under the photo inside the stage card (8 px gap,
   44 px, both plain white), then the sub-line, like /product (v24). On computers one row in the photo's corner, no sub-line.
4. **v5 loading**: line 1 «بنجهّز قطعتك بمقاسها الحقيقي…» (600, `--ink-2`); line 2 the bar and «٤٠٪» in its own `<bdi>` at
   the bar's inline-end (700, tabular). Size lines and labels hidden while loading. The AR button stays full accent with
   `aria-busy`, a white `.spinner-sm` in place of the cube, no pointer; not dimmed.
5. **v8-en size pill**: I kept the spec's words and gave the pill **radius 12** whenever it wraps to two lines (one-line
   size pills keep 999). Max-width stays `calc(100% - 128px)` so it clears the 44 px ✕ plus its 12 px margin on both sides
   (the 96 px of ds-consistency would let it touch the ✕).
6. **Camera layer**: in the wall-lost pill the «⚠» is the first item (inline-start, beside the amber border; checked on the
   zoomed v10a). **No pilot product has four sizes: three is the most** (canvas, canvaswide), so the bar never goes past
   2 + 1 chips. Proposed tokens (no visual change): `--scrim-cam: rgba(22,24,29,.82)` (the `.stage-hint` value, not the
   light `--scrim` .38) and `--amber-on-dark: #ffd27a` (the toast's action colour, `styles.css:153`).
7. **v11**: «حفظ الصورة» hidden (nothing to save).
- **44 px**: inside `#pv`, every footer button and tick, strip button, choice chip, tab and the «✕» are at least 44 px high
  up to 820 px wide (the site-wide rule's width, which leaves the editor out). The script checked every phone frame: none
  under 44. At 1366 the window keeps today's computer sizes (the site has no 44 px rule there).

**What changed in the shared files (B: keep in step)**
- `win-shared.css`:
  - new `.notice.is-neutral`;
  - new `#pv.ar-scroll` phone rules (opt-in class: nothing changes unless `#pv` has it);
  - the 44 px rules now go up to 820 px and also cover `#pv .side-tab` and `#pv #pv-close` (44 × 44);
  - `.ar-error .btn` 44 px up to 820 px;
  - the loading styles changed: `.ar-progress` now sits in a new `.ar-progress-row`, `.ar-pct` is new, `.ar-loading` is weight 600, and `.ar-is-loading` hides `.ar-lines`;
  - busy buttons: `#pv .btn[aria-busy="true"]` (not dimmed) and a white `.spinner-sm` on the primary button.
- `win-shared.js`: `addProgress` now writes the sentence without `{p}` and the percentage in a `<bdi class="ar-pct">` after the bar, and adds `ar-is-loading` to `.pv-body`. Same call signature.

## Fixes after the QA verdict (5 Dec, qa-verdict.md + ux-spec section 12)

**Re-shot:** v4 (ar/en 360, ar/en 1366), v4-tabs7-ar-360, v5-ar-360, v11-ar-360, v12 (ar, en 360), v12-scrolled-ar-360,
v13-ar-360, v19-ar-360, v20-en-360, v23 (ar/en 360, ar/en 1366), v24 (ar/en 360), v25 (ar/en 360, ar/en 1366).
**New:** `v20-ar-360` (the Android sheet in Arabic), `v4-mug440-ar-360`, `v4-mug440-en-360`.
The camera frames (v6–v10) were not touched in this round: nothing in them changed.

- **M1, v23 at 1366:** the second button reads «شوفه في أوضة» / "See it in a room" on a computer. At 360 it stays «شوفه في مكانك».
- **M2, words:**
  - v11 ends «…أو شوفه في أوضة.»
  - v19's title is «افتحها في Safari عشان تشوفه في مكانك»; Chrome is the same in v20-ar.
- **M3, v19:** re-shot over the new /design layout (two stacked block buttons under the photo, as v23 at 360).
- **S9, v20 (Android):** the how-to line uses ⋮ (new key `ar.inapp.howAndroid`).
  - Arabic, both phones: «دوس على ⋮ (⋯ on iPhone) فوق واختار «Open in browser»، …». The guillemets stay in the Arabic sentence and only the English words sit in `<bdi>`, so «» show the right way round in RTL.
  - English keeps the spec's “Open in browser”.
  - Reading of spec 12.7's "(iPhone keeps ⋯; Arabic quotes «…»)": Arabic quotes on both phones.
- **M6, v25:** opens with the first size chosen (30 × 45), on 360 and 1366. v12 and v12-scrolled are a different state (back from the camera with 40 × 60, continuing v9), so they keep 40 × 60.
- **S10, v24:** the button and its sub-line are under the thumbnails.
- **Spec 12.3, v4-mug440 (ar, en):** /design mug window, 3D tab, 440 ml chosen.
  - The button reads «شوفه في أوضة» / "See it in a room".
  - `ar.mug440cam` is a `.muted.small` line under the buttons, full width, in the footer.
  - No size lines and no «خطوط المقاس» tick: the 440 ml mug is not measured (ruling 8).
- **v5 (fix 7 and spec 12.5):**
  - `ar.loading` has no number.
  - The percentage is its own `<bdi>` (`ar.pct`) after the bar.
  - The empty part of the track now shows on the loading veil: `var(--line)` with a 1 px inner edge `#c9ced8` (the `.btn:hover` border value, not a new colour).
- **S3, size-line pills (A's 3D lines):**
  - If a line is shorter than its pill + 16 px, the pill moves off the line, outward (6 px clear), so it never hides its own line.
  - In `addSizeLines`, so it applies wherever it is used.
  - None of today's 3D frames triggers it; the lines there are long.
- **S6, the computer sizes (1366) inside the window, measured on the real /design window (`mock/a-measure.js`).** These are today's site sizes. The 44 px rules apply only up to 820 px wide, as the site's own rule does. B should match these at 1366:

  | Part | Size |
  |---|---|
  | header | 66 px high, padding 14/16; title 17 px 700 |
  | tab (`.side-tab`) | 31 px high, 13 px 600, padding 6 × 14, radius 8; tab row 37 px, padding 3, radius 10 |
  | «✕» (`.fly-close`) | 30 × 30 round, 14 px |
  | size chip (`.chip`) | 33 px high, 13 px 600, padding 6 × 10, radius 8; price note after a space: «٤٥ × ٦٠ سم +٢٥٠ ج.م.» (a space before the +) |
  | swatch | 30 × 30 |
  | field label | 13 px 700 |
  | «حفظ الصورة» (`.btn.btn-sm`) | 33 px high |
  | AR / room button (`.btn.btn-primary`) | 40 px high, 14 px 600, padding 9 × 14, radius 10 |
  | ticks (`.check`) | 22 px line, 14 px 500 |
  | footer | 65 px high, padding 12/16 |

- **R2, «…» around “Open in browser” (v19, v20-ar):** the marks rendered the wrong way. `«` sat alone at a line end, apart from its words, and did not match the site's «…». The marks and the words are now one unbreakable unit (`white-space: nowrap`, isolated, in the page's direction), with only the English words isolated LTR inside. Measured against the site's «ألوان الطباعة» on the same page: the opening « is now at the right, the closing » at the left, with the same glyph shapes. Re-shot `v19-ar-360`, `v20-ar-360` and `v20-en-360`. The English twin was fine; it was re-shot in the same run and is unchanged. Change in `a-window.js` (`sheet()`) only; the shared files are untouched.

**What changed in the shared files this round (B: keep in step)**
- `win-shared.js` WORDS:
  - `ar.loading` loses `{p}` (both languages);
  - new `ar.pct` `{p}%` / `{p}٪`;
  - `ar.failed`, `ar.inapp.title` and `ar.inapp.titleAndroid` use «شوفه / تشوفه»;
  - `ar.inapp.how` Arabic now uses «Open in browser»;
  - new `ar.inapp.howAndroid` (⋮);
  - new `ar.mug440cam`.
- `win-shared.js` functions:
  - `addProgress` now reads `ar.loading` and `ar.pct` (same call);
  - `addSizeLines` has the S3 pill rule (same call).
- `win-shared.css`: one new rule, `#ar-loading .ar-progress { background: var(--line); box-shadow: inset 0 0 0 1px #c9ced8; }`.

## The button on /product on a computer (ruling 30a, 5 Dec 2026)

- **Frames:** `img/v1-ar-1366.png`, `img/v1-en-1366.png` (script: `mock/a-window.js v1pp`). Today's `/product?id=poster`
  (the framed poster, the same product as v1-ar-360), nothing else changed. The button is the approved one from card
  V1 / v24: `.btn.btn-block` (plain, white), the cube icon, 44 px high, the full width of the photo column, placed
  right after `#pp-gallery` (the small photos), 20 px under them (the column's 10 px gap + 10 px, as v24). **No sub-line**
  (phones only). The words are `ar.btnRoom`: «شوفه في أوضة» / "See it in a room", because a computer has no camera
  view (V1 step 8, QA M1); the phone name «شوفه في مكانك» never shows on a computer.
- **Measured at 1366 × 768:** photo 79–753, small photos 763–851, button 871–915 (44 px). The page is 1366 wide
  (no sideways scroll), no console errors. Text #171a21 on white: about 17 : 1.
- **What I saw:** nothing collides, but on the first view of a 1366 × 768 screen the small photos already sit at the
  fold (763) and the button is below it (871); in a real browser, with its own bars, the view is shorter still.
  So both frames are shown scrolled by 171 px to the button (the header stays on top, the title under it).
- **The one alternative (not approved, for the coordinator):** `img/v1-alt-ar-1366.png` (`v1alt`): the same button
  in the text column, 12 px under the two choices («صمّم من الصفر», «اختار تصميم جاهز»), 551–595, so it is seen on the
  first view; the gallery stays whole with its photo. Phones keep v24 (under the small photos) either way.
- **English twin of the alternative:** `img/v1-alt-en-1366.png` (`v1alt` now shoots ar and en): "See it in a room" in
  the text column, 12 px under the two choices, 526–570 (44 px), first view, not scrolled, page 1366 wide.
