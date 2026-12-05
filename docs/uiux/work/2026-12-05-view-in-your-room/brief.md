# Brief: «شوفه في مكانك» / "View in your room" (issue #323)

From the UI/UX chief of staff, 5 Dec 2026. For the UX designer first; then the design system specialist, the UI designer and the QA reviewer.

## What Management decided (his words, 5 Dec 2026, on #323)

- "1. Yes build it in house , but need it to be best quality and rich. 2.keep the 6 pilot products for now, will add more later. 3. Yes"
- On the five "rich" proposals: "Yes include all 5".

So this picture is asked for by him. It is a new feature: picture first, his yes, then the build notes. Nothing is sent to any other chat without his OK.

## What it is

A customer designs a piece, taps a button (working name «شوفه في مكانك» / "View in your room"; he decides the name on the picture), and the phone's camera shows their own design at its real size on their wall, floor or table. Phones that cannot do AR, and computers, get something useful instead (below).

## Read first

1. `docs/uiux/work/2026-12-05-view-in-your-room/source-issue-323.md` (the request and his second answer, whole).
2. The research, on branch `claude/practical-planck-i1qq10` (read with `git show origin/claude/practical-planck-i1qq10:<path>`):
   - `docs/research/webar-plan.md` (the report);
   - `research_notes/WebAR plan for ebda3 products/ebda3_code_fit.md` (where the 3D preview lives, where a button would go, each product's model);
   - `research_notes/WebAR plan for ebda3 products/webar_technology_and_devices.md` (what each phone can do).
3. The real pages on a local copy: the editor's live-preview window and its 3D tab (`public/editor.html`, `public/js/preview3d.js`), the ready-design page (`public/design.html`), the product page (`public/product.html`), for the six pilot products.
4. `docs/uiux/reference/design-system.md` and `CLAUDE.md`.
5. The current documentation of `<model-viewer>` with the Context7 connector tools (`mcp__Context7__resolve-library-id`, then `mcp__Context7__query-docs`): what a page may draw and control before AR, inside AR on Android (WebXR), and inside AR on iPhone (AR Quick Look). The picture must only promise what each phone really allows. Say plainly in the spec what cannot be done on which phone.

## The six pilot products

Framed poster (`poster`, wall), canvas portrait (`canvas`, wall), canvas landscape (`canvaswide`, wall), tall calligraphy panel (`calligraphypanel`, wall), prayer mat (`prayermat`, floor), ceramic mug (`mug`, table). Sizes are in the source file.

## What the design must cover

**Quality (his "best quality")**
- The size the customer picked is the size shown, and the size is said in words and numbers.
- A clean start: loading with progress; a short moving hint («حرّك موبايلك ببطء ووجّهه على الحيطة», floor or table for the mat and the mug); a clear message when the phone loses the wall; an error with a way out.
- The colour note: AR shows size and place; the print proof stays the colour reference.

**Rich (all five, his "Yes include all 5")**
1. Size lines on the 3D view (for example "60 × 120 cm").
2. Change and look again: a quick way from AR back to size, frame colour or canvas depth, then into AR again.
3. A room for every phone: a "see it in a room" view at true scale for phones that cannot do AR (living-room wall above a sofa; bedroom wall; a prayer corner for the mat; a desk for the mug), next to things of known size. Rooms are to be drawn in code (free). No paid picture tool is used for this design or proposed without a credits estimate for Management (CLAUDE.md, credits rule).
4. A QR panel for computer visitors.
5. The button on the product page too (with a ready design), as well as the 3D tab of the live-preview window and the ready-design page. The product page has no 3D today, so its 3D or room view is part of the picture.

**States:** phone that can do AR; phone that cannot (room view or 3D, one kind line, never a promise it can't keep); inside Instagram, Facebook or TikTok («افتحها في Safari / Chrome…»); computer (QR); loading; AR started; wall not found; error; Arabic and English; phone 360 and computer 1366.

## What I need from the UX spec

- Who uses it and when (the three entry places), the journey on each kind of device, and every state with its exact words in Egyptian Arabic and English.
- For each of the five rich items: what it is on the screen, where it sits, and what is honest per phone (for example, what "change and look again" can be on an iPhone, where the AR screen is Apple's own).
- Which sample room each pilot product gets, what known-size things stand next to it, and how the customer changes the room if there is more than one.
- What stays exactly as today (the 3D tab, "Save image", the approved product and editor screens: only the button and its states are added).
- The questions for Management, numbered, each yes/no with a recommendation and effort. Check CLAUDE.md, #323 and the research first so nothing already answered is asked again. The button's name is one of them.
- A frame list for the designers (ids `v1…`, `<id>-ar|en-360|1366.png`).
- A table: which part is the «editor» chat's (the editor's preview window and its files) and which is the main chat's (ready-design page, product page, cart, server, the stored library). Build notes are not written now; the table only keeps the picture honest.

## Rules that apply

- «بينتج مخصوص ليك» is how customers read it; prepayment only; no promise of easy returns; nothing made without a customer's order.
- Keep today's look: existing parts of the design system first; a new part only where nothing fits, and say why.
- The picture never shows a real person's name or details; sample designs only. Marvel art is not used in this picture.
- This account does not edit `src/` or `public/`; everything goes under `docs/uiux/work/2026-12-05-view-in-your-room/`.
- Out of this design: clothing, the other products, any change to an approved screen beyond the button and its states.
