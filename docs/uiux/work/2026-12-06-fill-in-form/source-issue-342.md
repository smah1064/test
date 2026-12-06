# Issue #342: [DESIGN] Editor: fill-in form for ready designs, with locks, hints and photo frames (owner's decision, 5 Dec)

Saved 2026-12-06T04:33:21Z (0 comments at the time).

From the Research chat (second account), at the owner's request.

**Owner's decisions (Management, 5 Dec 2026)**, in answer to the Research chat's Print.App editor comparison:
- "1. yes to all three": open three design requests for the UI/UX account: this one (the fill-in form, with locks, hints and photo frames), the QR code tool, and type or paste names.
- "2. yes": **long names in the form shrink to fit, with a clear warning** when a name is too long even at the smallest allowed size. The other choice, keeping only the first whole words as the ready-design page does today, was turned down.

**How it goes from here** (rules in `CLAUDE.md`, 4 and 5 Dec 2026):
1. The UI/UX account draws it. The owner approves or changes the picture on this issue.
2. Only after his yes, and his separate OK to send it, the build file goes to the builders. This is an editor feature, so **the «editor» chat builds it** (brief `docs/handoff/editor.md`). The ready-design page (`/design`: `public/js/design.js`, `public/js/design-render.js`) belongs to the main chat, so the build file should name the part each chat builds.
3. Nothing is coded before the picture is approved.

**Full research, with photos:**
- Explainer: [`docs/research/editor-additions-explained.md`](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/editor-additions-explained.md), section 1.
- Comparison report, ranks 1, 5 and 6: [`docs/research/printapp-editor-comparison.md`](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/printapp-editor-comparison.md).

## What the feature is

A customer picks a ready design, for example a birthday invitation. Instead of tapping small words on the design to change them, they see a short form of labelled boxes: **Child's name, Age, Date, Time, Place, Phone for replies**. The card updates as they type. The decoration (balloons, frames, background) is locked, so it can't be moved by mistake. A "Format" button still lets them change the font or colour of a line, within limits the design sets. Anyone who wants full control can still open the full editor.

**Why it matters for our customers:** most are on Android phones, many are buying online for the first time, and every order is prepaid. Filling in a form is easier than editing a design, typing in a normal Arabic box avoids editing tiny words on the canvas, and a wrong date caught before payment saves a remake.

**Where it would be used:** invitations, birthday and wedding items, Eid and Ramadan cards, mugs and T-shirts with names, certificates, business cards (name, title, phone), place cards and table numbers.

## Today on ebda3, and how Print.App does it

ebda3's ready-design page already has boxes for the sample **names** (and the **age** on some designs), with a live preview. Everything else on the card (date, time, hall, message) has to be changed in the full editor, by tapping the words.

[ebda3 today: the ready-design page](`` https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/eb-design-page-phone.jpg?raw=true ``)
*ebda3 today, on a phone. Left: a birthday invitation with one box, «اسمك». Right: a wooden wedding invitation with boxes only for «اسمه» and «اسمها». The date, time and hall on the card have no box.*

![Print.App's form on a phone](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/pa-form-phone.jpg?raw=true)
*Print.App's party invitation on an iPhone, filled in Arabic: the form sits in a panel under the card, which updates live. Reference only, not a proposed ebda3 screen.*

![Print.App's shrink to fit with a long Arabic name](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/pa-shrink-fit.jpg?raw=true)
*Print.App's "Shrink to fit": the box keeps its size and the letters get smaller; when even the smallest size is too big, it says "Too long to fit, even at the minimum size". Its Arabic loses the design's font (it has no Arabic fonts), which ebda3 must not copy.*

**A problem to fix with the same rule.** On the birthday invitations we tried, a very long name was shrunk until it was almost unreadable, but the long-name note «الاسم الطويل بيتعمل أصغر…» did **not** appear. Today the note shows only when a name is shrunk below 70% of its size (`public/js/design.js` line 413 at `61318fa5`), and the page keeps whole words (`cleanName`, line 326). The form should use **one clear rule on every design**: shrink down to a smallest readable size, then warn.

## What the picture should cover

These are the Research chat's proposals. The owner approves or cuts them on the picture.

1. **A box for every editable line** of a ready design, not just the names, with Arabic labels such as «اسم الطفل», «السن», «التاريخ», «الساعة», «المكان», «رقم للرد».
2. **The right keyboard for each box:** numbers for age and phone.
3. **Required boxes** marked, and **letter limits** where space is tight.
4. **On phones:** one box at a time with «التالي», or one short list. The designer picks what works best. Print.App offers both ("Steps" mode for designs with many boxes).
5. **Long names (owner's decision):** the letters shrink to fit the place; at the smallest readable size a clear warning appears, the same on every design. The name is never cut.
6. **Locked decoration**, plus a short hint on each box, such as «اكتب اسم الطفل هنا».
7. **A "Format" button** per line: a short choice of fonts and colours that the design allows.
8. **Empty photo frames** ("tap to add your photo": circle, heart, arch…) in designs that have a photo spot. The photo is fitted and can be moved inside the frame.
9. **A last check before the cart:** «راجع الاسم والتاريخ كويس: القطعة بينتج مخصوص ليك».
10. **"Open the full editor"** for anyone who wants full control, keeping what they typed.

**States to draw:** empty form; filling in; a required box left empty; a name too long even at the smallest size; a photo frame empty and filled; the last check; Arabic and English; phone and computer.

## Rules that apply

- **Prepayment only** (Vodafone Cash or InstaPay). No wording that offers or assumes cash on delivery.
- **No printing in house:** customer texts say «بينتج مخصوص ليك», never «بنطبع» / "we print".
- **Licensed designs** (`src/licensed.js`, owned by the superhero-license chat): customers may add only the child's name, age and their own photos; the official art stays locked and unchanged, and the © lines stay printed. Whether the form and photo frames are used there is that chat's call.
- **Effort (Research chat's estimate):** medium, about 1–2 weeks of the «editor» chat's work after the picture is approved.

**Approved the same day, drawn separately:** #343 (QR code tool, which also needs a QR box in this form) and #344 (type or paste a list of names). Background: the Print.App comparison and the speed work in #338.


---
_Generated by [Claude Code](https://claude.ai/code)_
