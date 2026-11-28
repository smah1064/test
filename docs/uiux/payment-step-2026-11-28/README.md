# The pay step at launch: mock-up and the owner's decisions (UI/UX chat, 28 Nov 2026)

Mock-up only, in today's look; nothing is wired into the shop. `common.js` (with a first line `var STATE = '…';`)
and `revamp.css` are laid over the real cart and order pages with the review's `render.js --prepay --mod`.
States: `online`, `transfer`, `partial`, `notfound`, `expired`, `overpaid`, `failed`. The pictures are with the
owner in the UI/UX chat.

**Not sent to the main chat yet.** The owner's rule (28 Nov): ask him before sending anything to the main chat.
Issue 30 holds only his first decision ("both").

## Decided by the owner (28 Nov)

- At launch: prepayment only, by **both** an online payment company and a manual transfer (Vodafone Cash / InstaPay).
- A transfer is proved by **uploading a screenshot**.
- An unpaid order is held **24 hours, for now** (he may change it after studying it).
- **Less than the total arrives:** the order waits for the rest; a fresh 24 hours start from the first payment.
- **More than the total arrives:** the extra is kept as **credit for the customer's next order**.
- **The delivery date counts from confirmed payment**, not from the order.
- **No cancelling after payment**, even before printing starts (the guarantee still covers a faulty print).
- Transfers are checked **"within a few hours"** (no hours promised).
- Wording: «واتساب», never «واتسابي», with the WhatsApp logo beside the word, site-wide (issue 37).
- The free-delivery line ("950 left for free delivery") should sit at the top of the cart.

## Still open with the owner

Which payment company; whether a part payment that is never completed goes back or becomes credit; where a
customer's credit is kept (mobile number or account); the English wording of the WhatsApp button; whether this may
be sent to the main chat.
