# Project brief for design work (ebda3.me «إبداع»)

Read with `CLAUDE.md`, which wins wherever they differ. Kept up to date by the UI/UX chief of staff.

## The product
- A print-on-demand shop in Egypt: customers design (or pick a ready design for) T-shirts, mugs, cards, stickers,
  signs, gifts, kids' books, calendars, CNC and laser pieces; we have each piece made at a printer or workshop,
  check it, pack it and ship it. **Nothing is printed in house; nothing is made without a customer's order.**
- Arabic first (right to left, Egyptian Arabic), English second (left to right). Most customers are on phones.
- **Paying in advance is the only way**: Vodafone Cash or InstaPay transfer (a card later). Never offer or promise
  cash on delivery.
- Money-back guarantee: print not matching the preview, or a damaged or wrong item; free reprint or refund within
  7 days of delivery; photo + order number by WhatsApp or email; change of mind not covered (`/guarantee`).
- Licensed Marvel collections: official files only, art unchanged, © lines kept (`CLAUDE.md`).

## The users
| Who | Where | What they need most |
|---|---|---|
| Customer | the shop, editor, cart, checkout, order page, emails (phone first) | find a product, design it without help, see exactly what they'll get, pay by transfer, follow the order |
| Operations («التشغيل») | dashboard: «اليوم», «الإنتاج», «المراجعة», orders, problems, printers & workshops | send each job to a printer or workshop, take it back, check it, pack and ship; answer customers |
| Finance («الحسابات») | money screens, the books, suppliers, bills, cash | record bills and payments, see what is owed, the profit |
| Warehouse («المخزن») | stock, receiving, issuing, counts, returns | blanks, production supplies and packaging in and out, counts |
| Management («الإدارة») | everything, approvals, decisions | decide quickly what waits for them (approvals, returned pieces, waste) |
| Printers & workshops | links and files they receive by WhatsApp or email | the files, the agreed day, what to make |

## How an order flows (the screens it crosses)
Shop → product page → editor (or a ready design) → cart → checkout (transfer + proof) → order page →
Review («المراجعة»: proof approved) → «الإنتاج»: send to a printer or workshop (with a hand-over slip of blanks
when ours) → back, checked («سليمة ✓») → gather and pack («جمّع واشحن») → shipped → delivered → help or return.

## Words that are rules (the full list is in `writing-guide.md`)
- «خامات سادة» (blanks) vs «مستلزمات إنتاج» (production supplies) vs «تغليف» (packaging): never one word for two.
- «مورد» only for sellers of blanks, supplies and packaging; «المطابع والورش» for everyone who makes the work.
- «بينتج مخصوص ليك» in the five texts the owner chose (#246); «بيتعمل مخصوص ليك» elsewhere.
- Never «محل».

## Where things are
- Pages `public/*.html`; scripts `public/js/`; styles `public/css/` (`styles.css` for the shop, `admin-*.css` for the
  dashboard); words `public/js/i18n*.js` (`'key': ['English', 'Arabic']`) and server words `src/i18n.js`.
- Decisions: `CLAUDE.md`, `docs/*/decisions.md`, GitHub issues titled `[DECISION]`.
- Earlier design work: `docs/uiux/`, `docs/no-inhouse/`, `docs/blanks-supplies/`, `docs/warehouse/`, `docs/accounting/`.
