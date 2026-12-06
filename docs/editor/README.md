# The editor's feature notes

One short note per editor feature, written by the «editor» chat (second Claude account) when the feature is built.
Owner's rule (Management, 5 Dec 2026): "document everything really well". Whoever opens the editor next must
understand what was done and why without asking.

Each note says: what the customer sees; the rules and limits; the data saved in the design; the print files it
changes; the approved `[DESIGN]` issue; the owner's decisions with their dates; what is switched off and who turns it
on; what is still waiting for a picture; and how it is tested (the test files).

The map of the whole editor (where each part lives in `public/js/editor.js`, what calls what, and the design format
other parts rely on) is the «editor» chat's brief: `docs/handoff/editor.md`.

| Feature | Note | Issue | State |
|---|---|---|---|
| 3D raised gloss («لمعة بارزة 3D») | [raised-gloss.md](raised-gloss.md) | #306 (design), #307 (build request) | Replaced by the finishes (#340); its engine is theirs |
| Names files made from the ticked rows only (the editor's part of #337 R2: `src/merge.js`) | [names-ticked-rows.md](names-ticked-rows.md) | #371 (#337) | Built (no screen; the main chat calls it) |
| Finishes on letterheads and folders (spot UV, raised gloss, raised foil, hot foil) and the black folder | [finishes.md](finishes.md) | #340 (design), #339 (decision) | Being built (F1–F4 and F5's cards of F1–F9 done; stage 1 live at `cb8639da`), switched off (the main chat's `FINISHES`) |
| iPhone photos (.heic) in the photo box | [iphone-photos.md](iphone-photos.md) | #338 | Built (fix, no picture needed); to be checked on a real iPhone once live |
| The photo's DPI badge kept off the size label (fix) | [dpi-badge.md](dpi-badge.md) | #361 | Built (fix, no picture needed) |
| Ready designs in pieces (two sides), the team's fonts, laser designs kept as vectors (the editor's part of #351 and #352) | [layered-designs.md](layered-designs.md) | #355 (#351, #352) | Built; the live cut warning waits for the main chat's endpoint (with Management's OK) |
| «شوفه في مكانك» / "View in your room", stage 1 (the window, the drawn rooms, the size lines, the code; no camera yet) | [view-in-room.md](view-in-room.md) | #323 | Built switched off (the main chat's switch `viewRoom`, M7); the camera view is stage 2 |
