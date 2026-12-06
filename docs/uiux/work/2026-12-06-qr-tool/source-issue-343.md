# Issue #343: [DESIGN] Editor: QR code tool (location, WhatsApp, contact card, link, Wi-Fi) (owner's decision, 5 Dec)

Saved 2026-12-06T11:34:52Z (0 comments at the time).

From the Research chat (second account), at the owner's request.

**Owner's decision (Management, 5 Dec 2026)**, in answer to the Research chat's Print.App editor comparison: "1. yes to all three": open three design requests for the UI/UX account: the fill-in form, this one (the QR code tool), and type or paste names.

**How it goes from here** (rules in `CLAUDE.md`, 4 and 5 Dec 2026):
1. The UI/UX account draws it. The owner approves or changes the picture on this issue.
2. Only after his yes, and his separate OK to send it, the build file goes to **the «editor» chat**, which builds it (brief `docs/handoff/editor.md`). Showing the QR code's content on the order in the dashboard (`public/js/admin.js`) is the main chat's part.
3. Nothing is coded before the picture is approved.

**Full research, with photos:**
- Explainer: [`docs/research/editor-additions-explained.md`](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/editor-additions-explained.md), section 2.
- Comparison report, rank 3: [`docs/research/printapp-editor-comparison.md`](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/printapp-editor-comparison.md).

## What the feature is

A new tool in the editor. The customer chooses what the QR code should open, fills in one or two boxes, and the QR code appears on the design:

- **Location:** a Google Maps link to the party hall.
- **WhatsApp:** a phone number, so guests can reply in one scan.
- **Contact card:** name, phone and email. Scanning offers to save the person to the phone's contacts.
- **Link:** a menu, an Instagram page, a website.
- **Wi-Fi:** network name and password, for cafés and restaurants.

**Why it matters for our customers:** guests find the hall or reply on WhatsApp in one scan, a business card saves itself to the phone, and a café menu gives the Wi-Fi in one scan.

**Where it would be used:** invitations, business cards, menus, table numbers, place cards, flyers, stickers and labels, and thank-you cards.

## Today on ebda3, and how Print.App does it

ebda3 has no QR or barcode tool for customers. The site already makes QR codes for the dashboard (marketing links and the warehouse: `src/qr.js`, `public/js/admin-warehouse-qr.js`), so the hard part exists.

![ebda3 today: no QR tool](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/eb-tools-no-qr.jpg?raw=true)
*ebda3's editor on a phone with a business card open. The tools are «نص، صورة، قوالب، ملصقات، المزيد», and «المزيد» holds «أشكال، مكتبة، قائمة أسماء، الطبقات». There is no QR code.*

![Print.App's QR tool](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/pa-qr-tool.jpg?raw=true)
*Print.App's documentation: an "Add a QRCode" button. A QR code can be built from other boxes on the design (name, phone) or have its own box. Reference only, not a proposed ebda3 screen.*

![Print.App's QR contact and Wi-Fi codes](https://github.com/smah1064/test/blob/9170bd42b1e2eee06c5ca0deabf3a09fa61413d2/docs/research/photos/editor-additions/pa-qr-contact-wifi.jpg?raw=true)
*Print.App's blog (26 Nov 2026): QR codes that carry a contact card or a Wi-Fi login. Its twelve barcode types are left out here: they are for business customers.*

## What the picture should cover

These are the Research chat's proposals. The owner approves or cuts them on the picture.

1. **Where it lives:** a «كود QR» tool in the tools row or inside «المزيد», and a QR box inside the fill-in form on ready designs that have a QR code (see the fill-in form request).
2. **A choice of type**, each with its own small form: Location, WhatsApp, Contact card, Link, Wi-Fi. An Egyptian mobile number typed as 01… becomes the right WhatsApp link by itself.
3. **Safe printing:** a minimum printed size (about 2 cm), a white border around the code, and a warning when the colours are too light or too close to scan.
4. **A "try scanning it" note** in the preview, with what the code opens written in plain words under it («الكود ده بيفتح: واتساب 010…»).
5. **Changing it later:** tapping the code on the design opens its form again.
6. **Order checking:** what the code opens is shown with the order, so the team can check it before the files go to the printer or workshop.

**States to draw:** choosing a type; each type's form; a wrong or empty entry; the code too small; colours too light; the code on the design with its plain-words line; Arabic and English; phone and computer.

## Rules that apply

- **Prepayment only** (Vodafone Cash or InstaPay). No wording that offers or assumes cash on delivery.
- **No printing in house:** customer texts say «بينتج مخصوص ليك», never «بنطبع» / "we print".
- **No paid credits** are needed for this feature.
- **Effort (Research chat's estimate):** small to medium, a few days to a week of the «editor» chat's work after the picture is approved.

**Approved the same day, drawn separately:** #342 (fill-in form for ready designs; its QR box uses this tool) and #344 (type or paste a list of names).


---
_Generated by [Claude Code](https://claude.ai/code)_
