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
