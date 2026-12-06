# [DESIGN] Editor: type or paste a list of names, with numbering (owner's decision, 5 Dec)

Issue #344, state: open, updated 2026-12-05T17:15:21Z

From the Research chat (second account), at the owner's request.

**Owner's decision (Management, 5 Dec 2026)**, in answer to the Research chat's Print.App editor comparison: "1. yes to all three": open three design requests for the UI/UX account: the fill-in form, the QR code tool, and this one (type or paste names).

**How it goes from here** (rules in `CLAUDE.md`, 4 and 5 Dec 2026):
1. The UI/UX account draws it. The owner approves or changes the picture on this issue.
2. Only after his yes, and his separate OK to send it, the build file goes to **the «editor» chat**, which builds it (brief `docs/handoff/editor.md`; the name-list files `src/merge.js` and `src/merge-data.js` are its own). A price change in the cart touches shared files, which go as "wiring" for the main chat to review.
3. Nothing is coded before the picture is approved.

**Full research, with photos:**
- Explainer: [`docs/research/editor-additions-explained.md`](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/editor-additions-explained.md), section 3.
- Comparison report, rank 4: [`docs/research/printapp-editor-comparison.md`](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/printapp-editor-comparison.md).

## What the feature is

Ten ebda3 products can print a different name on each copy: invitations, greeting cards, place cards, table numbers, certificates, name labels, business cards, ID cards, sticker sheets and flyers. Today the list must be uploaded as an **Excel or CSV file**. Few people have one on their phone; the names are usually in a WhatsApp chat or the phone's notes.

The addition: a box where the customer **types or pastes** the names, one per line, plus **numbering** for tickets and table numbers.

**Why it matters for our customers:** party and wedding lists live in WhatsApp groups. Copy and paste is something every phone user can do; making a CSV file is not.

## Today on ebda3, and how Print.App does it

![ebda3 today: the name list needs an Excel file](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/eb-namelist-phone.jpg?raw=true)
*ebda3's name-list panel on a phone (Invitation Cards → «المزيد» → «قائمة أسماء»). The only choices are «ارفع إكسل / CSV» and «ملف مثال» (`merge.upload`, `merge.example` in `public/js/i18n.js`). There is no box to type or paste names, and no numbering.*

ebda3's name lists are otherwise strong: up to 1,000 names (Print.App allows 250), a size and colour per row, and proper print files. Only the way in is hard on a phone.

![Print.App's pasted name list](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/pa-mailmerge.jpg?raw=true)
*Print.App's team business cards: four rows copied from a spreadsheet and pasted into the first box became four rows. Each row can be edited, added or removed, and the card flips between people with "1 / 4". Reference only, not a proposed ebda3 screen.*

![Print.App's numbering mode](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/pa-mailmerge-range.jpg?raw=true)
*Print.App's documentation: "List" mode (typed, pasted or a file) and "Range" mode (a starting number and how many), for example tickets numbered 001 to 100.*

## What the picture should cover

These are the Research chat's proposals. The owner approves or cuts them on the picture.

1. **A paste box** next to «ارفع إكسل / CSV»: «اكتب أو الصق الأسامي، اسم في كل سطر».
2. **A tidy list after pasting:** the count («٢٥ اسم»), empty lines and extra spaces removed, repeated names pointed out, and each name editable or removable.
3. **Flip through the names** on the preview, as Print.App's "1 / 4" does.
4. **Numbering:** «رقّم من ١ لحد ٥٠», with a format such as «٠٠١», in Arabic or English digits.
5. **More than one column:** pasting name plus table number from a spreadsheet also works.
6. **A price that updates** with the number of names.
7. **A last check:** «راجع الأسامي كويس: الطلب بينتج مخصوص ليك».

**States to draw:** empty box; a pasted list being tidied; a list over the limit; repeated or empty names; numbering; two columns; Arabic and English; phone and computer.

## Rules that apply

- **Prepayment only** (Vodafone Cash or InstaPay). No wording that offers or assumes cash on delivery.
- **No printing in house:** customer texts say «بينتج مخصوص ليك», never «بنطبع» / "we print".
- **No paid credits** are needed for this feature.
- **Effort (Research chat's estimate):** small, a few days of the «editor» chat's work after the picture is approved.

**Approved the same day, drawn separately:** #342 (fill-in form for ready designs) and #343 (QR code tool, e.g. a numbered ticket with a QR code).


---
_Generated by [Claude Code](https://claude.ai/code)_
