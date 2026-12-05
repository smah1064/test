# Source: issue #323 as read on 5 Dec 2026, 15:30 Cairo (body, then the one comment)

From the Research chat (second account), at the owner's request.

**Owner's decisions (Management, 5 Dec 2026)**, in answer to the WebAR research. His words: "1. Yes build it in house , but need it to be best quality and rich. 2.keep the 6 pilot products for now, will add more later. 3. Yes"

1. **Build in house** with free tools: Google's `<model-viewer>` on the editor's existing 3D preview. Not Zakeke. He wants it **best quality and rich**.
2. **Pilot products:** the six below for now. More come later.
3. **Yes** to opening this issue, so the UI/UX account draws the picture.

Under `CLAUDE.md` (4 Dec 2026), the picture comes from the UI/UX account, and the main chat writes code only after the owner approves it. Sending the approved design to the main chat needs his separate OK. He has not given it yet.

**Full research:**
- Report with sources: [`docs/research/webar-plan.md`](https://github.com/smah1064/test/blob/claude/practical-planck-i1qq10/docs/research/webar-plan.md) on branch `claude/practical-planck-i1qq10`.
- Code study: [`research_notes/WebAR plan for ebda3 products/ebda3_code_fit.md`](https://github.com/smah1064/test/blob/claude/practical-planck-i1qq10/research_notes/WebAR%20plan%20for%20ebda3%20products/ebda3_code_fit.md). It gives file paths and line numbers for the 3D preview, where the button would go, and each product's model.

## What the feature is

A customer designs a piece, then taps **«شوفه في مكانك» / "View in your room"** (working name; the owner decides on the picture). The phone's camera then shows **their own design, at its real size**, on their wall, floor or table.

- The editor's 3D preview (`public/js/preview3d.js`, three.js r160) already builds each product in true size with the customer's design on it. AR hands that model to the phone.
- **Android:** AR opens in Chrome, in the page (WebXR).
- **iPhone:** AR opens in Apple's AR Quick Look.
- **Phones that cannot do AR** keep the 3D view. That is an estimated 42–63% of Egyptian phone visitors, including cheap 4G Android phones such as the Galaxy A06/A07 and Redmi A5.

## Pilot products (owner's decision: these six for now)

| Product (id) | Sizes | Placed on |
|---|---|---|
| Framed poster (`poster`) | 30×40, 45×60 cm | Wall |
| Canvas print, portrait (`canvas`) | 30×45, 40×60, 60×90 cm, 4 cm deep | Wall |
| Canvas print, landscape (`canvaswide`) | 45×30, 60×40, 90×60 cm, 4 cm deep | Wall |
| Tall calligraphy wall panel (`calligraphypanel`) | 40×80, 60×120 cm, 1.8 cm deep | Wall |
| Personalised prayer mat (`prayermat`) | 65×115 cm, 0.8 cm thick | Floor |
| Ceramic mug (`mug`) | 11 oz (8.3 cm wide, 9.7 cm tall), 15 oz | Table |

## "Best quality and rich": what the picture should cover

The Research chat's reading of the owner's words, as proposals for the picture. He approves or cuts them there.

**Quality (must have)**
- **True size, exactly:** the size the customer picked, not the standard one. Today the poster model is 45×60 cm even when 30×40 is chosen. The main chat fixes this; the design only shows the chosen size clearly.
- **Real-looking materials:** canvas weave and wrapped edges, the frame's moulding and depth, wood grain on the panel, the mat's fabric, the mug's glaze, and a soft contact shadow.
- **Sharp print:** the design is shown at the highest detail each phone allows.
- **A clean start:** a loading state with progress, and a short animated hint, «حرّك موبايلك ببطء ووجّهه على الحيطة» / "Move your phone slowly and point it at the wall" (floor or table for the mat and mug). Clear messages when the phone loses the wall.

**Rich (proposals)**
1. **Size lines:** before AR, the 3D view shows "60 × 120 cm" lines on the piece, so the size is clear even without AR.
2. **Change and look again:** from the AR screen, a quick way back to change the size, frame colour or canvas depth, then into AR again.
3. **A room for every phone:** a "see it in a room" view for phones that cannot do AR. The customer's piece is shown at true scale in a sample room (a living-room wall above a sofa, a bedroom wall, a prayer corner for the mat, a desk for the mug), next to objects of known size.
   - This reaches the 42–63% of visitors without AR, so it matters most for reach.
   - If it is built in code it is free. If room photos are generated, the credits need the owner's approval of an estimate first.
4. **Phone hand-off from a computer:** a QR panel, «امسح الكود بموبايلك وشوف قطعتك على حيطتك» / "Scan with your phone to see your piece on your wall". The research put this in Phase 4; "rich" suggests the pilot.
5. **Share:** "Save image" already exists in the preview. The AR screen can say how to take a photo to send to family.
6. **Where the button lives:**
   - The 3D tab of the live-preview window (`#pv-foot`, `public/editor.html` around line 456).
   - The ready-design page (`#dp-preview`, `public/design.html` line 76).
   - Optionally the **product page**, with a ready design, where buying decisions are made. It has no 3D today (`public/product.html`).

**States to draw**
- Phone that can do AR: button shown.
- Phone that cannot: no AR button, and the room view or 3D view instead, with one kind line.
- Inside Instagram, Facebook or TikTok: «افتحها في Safari / Chrome عشان تشوفها في مكانك» / "Open in Safari or Chrome to see it in your room". Their in-app browsers break AR on iPhone.
- Computer: the QR panel.
- Loading, AR started, wall not found, and an error.
- Arabic and English, phone and computer.

## Wording

- «بينتج مخصوص ليك», for example «شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها — بينتج مخصوص ليك».
- Prepayment only. No promise of cash on delivery or easy returns.
- A colour note: AR shows the size and the place. The print proof stays the colour reference, because phones light AR their own way.

## Not in this design

- Clothing: live try-on in the browser isn't good enough yet.
- Other products: waves 2 and 3, later, by the owner's decision.
- Changing any approved screen beyond adding the button and its states.

## For the main chat later (not this picture)

These are build notes only, kept here so the picture fits them:

- **Library:** the site's security rules allow only scripts from ebda3.me, so `<model-viewer>` 4.4.0 must be stored on the site.
- **Camera setting:** shop pages set `Permissions-Policy: camera=()`. A phone test must show whether this blocks in-page AR.
- **Android outside Chrome:** Google's Scene Viewer app loses the customer's design unless the server keeps a short-lived copy of the file.
- **Docs:** check Context7 before writing library code. Because Context7 serves current three.js docs, also check the r160 source.


---
_Generated by [Claude Code](https://claude.ai/code)_

## Comment, 5 Dec 2026 14:47 Cairo

**Owner's decision (Management, 5 Dec 2026).** Asked about the five "rich" proposals above, his words: "Yes include all 5".

All five are now **part of the design**, not proposals:

1. **Size lines** on the 3D view, for example "60 × 120 cm".
2. **Change and look again.** From AR, a quick way back to change the size, frame colour or canvas depth, then into AR again.
3. **A room for every phone.** A "see it in a room" view at true scale for phones that cannot do AR. The rooms are:
   - a living-room wall above a sofa
   - a bedroom wall
   - a prayer corner for the mat
   - a desk for the mug

   Each shows objects of known size next to the piece. Build the rooms in code if possible, which is free. If room photos would be generated (Creative Claw or any paid tool), the credits need the owner's approval of an estimate first (`CLAUDE.md`, credits rule).
4. **QR panel for computer visitors** in the pilot: «امسح الكود بموبايلك وشوف قطعتك على حيطتك» / "Scan with your phone to see your piece on your wall".
5. **The button on the product page too**, with a ready design, as well as in the live-preview window's 3D tab and on the ready-design page. The product page has no 3D today, so the picture needs its 3D/room view as well.

The other parts of this issue stand as written: the six pilot products, the quality points, the states and the wording. The Research chat's estimate is that the pilot build grows to about 2–3 weeks. Sending the approved design to the main chat still needs his OK.


---
_Generated by [Claude Code](https://claude.ai/code)_
