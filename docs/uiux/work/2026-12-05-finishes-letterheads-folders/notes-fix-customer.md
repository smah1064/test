# Fix round, customer's side (6 Dec 2026): notes

Applies ds-check-customer 8.1 and 8.3 and ux-spec-customer 16 to the key screens. Nothing in `src/` or `public/` touched, nothing committed. The local shop (port 4711, a scratch copy of the repo with its own `npm install`, because the repo has no `node_modules`) is stopped.

## What changed

Shared files (all done first; `mock/STILL-V2-READY` exists):
- `finish-draw.js`: `still()` is `ds-still-proposed.js` whole (its `ST` table beside it, exported as `FINISH_DRAW.ST`; comment shortened, "NOT APPROVED YET" removed). Old `SHINE` numbers left in place (still read by `paint()`; not pruned).
- `finish.css`: `--foil-holo-shine`; `fa-shoot.js` checks it against `ST.holoShine`.
- `finish-words.js` regenerated with `fa-words-build.js` (261 keys: new `finish.pv.closer`, `finish.tag.max`, `black.proof.method`, `finish.paperAsk.body.one/.many`; changed `foil.tickNote`, `black.layerNote`).
- `finish-art.js`: the spine band on the black card at 40% (`rgba(227,230,236,.40)`); `finish-parts.js`: `list()` takes `paper` (its line right after the pack's); `finish-data.js`: the phone number in both Arabic addresses kept left to right (LRI/PDI).

Lots:
- A: captions under the phones on the strips; f07 caption says "close up / 28 px" in place of 300%; on a phone the note shows `finish.empty` alone (f03).
- B: shared `sum` and `meterRow` in place of its own; the finish row's order is the button first (reason + `finish.minGo` under 1,000), then rows, sum, help, days; the waiting part's fill `rgba(214,69,31,.08)`; f29 sheet shows 2b only (2a dropped).
- C: price in the black card's name line 12 px, weight 400, `--ink-2` (no opacity); the shared list now carries the paper line; the AI tool stays live on black.
- D: chips under Realistic and 3D (they take the legend's place; «الكل» pressed at open, hint `finish.pv.closer`; a chosen finish shows `finish.pv.turn.*`); close-up pictures from the chips (f18-4, -5, -6; f42-5, -6); sheet labels use ":" not " · " after Arabic-Indic digits.

## Checks (each script's result)
- `fa-shoot.js` (f03, f04, f05, f06, f07, f11, f16, s1, s2, f07 pair): all checks passed (incl. the new `--foil-holo-shine` token).
- `fb-shoot.js f01 f22 f23 f24 f28 f29`: 21 pictures, no fault.
- `fc-shoot.js f34 f35 f36 f38`: all clean.
- `fd-shoot.js f18`, `f42`, `f47`, `f50`: all checks passed (chips on 2 lines at most, the picture keeps 465 px, nothing sideways, targets 44 px).
- No re-shot picture is taller than 7,900 px (largest sheet f42: 4528 x 2680).

## Re-shot (existing names in `img/`)
f01 (+ fb-f01), S3 (fb-s3, f22, f23, f24), S1 (s1, f03, f16, f16 crops), S2 (s2, f04, f04-640, f05, f06), f07 (pair, q13, -a, -b, -300), f11, f28 (+ fb-f28), f29, f34, f35, f36, f38, f18 (three angles + three close-ups), f42 (four + two close-ups), f47, f50. Not changed by any fix and re-shot only as a by-product of a script: f01-end, f04-640.

## What reads (looked at f18 and f42 myself, 360)
- f18 white letterhead: the gold logo reads clearly (it did before). The raised gloss on the name now reads as a raised, shadowed word (soft dark shadow and a light edge): better than before, but it reads as a shadow, not as shine. The flat gloss band at the foot shows a clear bright streak across it where the light is, and its flat look differs from the raised name. The silver hot-foil line is a metal grey gradient: told from a printed rule only slightly. The three angles now differ (the light is on a different part each time). Honest verdict: foil and the gloss band read without the key; the raised gloss on the name reads weakly (a shadow, no streak at the angles shot); silver on white is the weakest. It is not a perfect pass of "show well on white".
- f42 black folder: both foils clear, the raised gloss band reads as a silver bar with a streak at every angle. Reads well.
- Close-ups: drawn by scaling the 3D scene about the finish's place (the build must move the camera's target and use a sharper picture; the close-ups are soft, as the notes of 16.5 say). The close-up name shows the shadow look more plainly.

## Out of date (do not put on the sheet)
Everything with the old `still()`: f17, f19, f20, f21, f48, f49, f51, f52, f53, fd sheets of them, `ds-still-*.png` (proof of the proposal only). Spine on black at 40% and the paper line: f31, f32, f33, f37 (its AI row still greyed), f39, f40, f41, fc strips s5, s6, s7. Words: f10, f12 (`foil.tickNote`), f43 (`paperAsk.body.one`), f08, f25, f26, f27, f30, f54, fa-00-parts and f14/f15 (new tag `finish.tag.max`, row order), f09, f13. Lot B's other sheets (f26, f27, f43) use the old row order. f44 to f46 and f52 unchanged.

## Not applied, and why
1. f50 on the black folder's "made" words (`track.placed.hint.make`, «التنفيذ»): the sample order 1042 holds the letterhead too, so its order-level sentences are the printed ones; a mixed order has no rule in section 16. Left as the page draws it. Needs an answer (below).
2. 8.3 B2 (greyed black swatch reason) and f25: not key, already in the name line; not re-shot. C's proof words for f48 (`black.proof.method`): f48 not key, not re-shot.
3. 8.3 A4 (a third sample order): superseded by 16.4 (f53 is #1047); not done.
4. The AI tool's greyed tab inside the tool is not drawn (no key screen shows it); f37's AI row is still the old greyed one.
5. Not checked: Context7 (proxy 403, so no library docs read), cream and kraft with the new `still()`, a real 3D scene with the new look (stills only), Chromium only.
