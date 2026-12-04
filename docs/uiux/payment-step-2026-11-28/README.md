# The pay step at launch: mock-up and the owner's decisions (UI/UX chat, 28 Nov 2026)

Mock-up only, in today's look; nothing is wired into the shop. `common.js` (with a first line `var STATE = '…';`)
and `revamp.css` are laid over the real cart and order pages with the review's `render.js --prepay --mod`.
States: `online`, `transfer`, `partial`, `notfound`, `expired`, `overpaid`, `failed`. The pictures are with the
owner in the UI/UX chat.

**Sent to the main chat on 28 Nov with the owner's OK** ("send the payment decisions to the main chat"): the full
list is a comment on issue 30. The pictures stay with the owner.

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

- **A part payment that is never completed stays as credit** (not sent back).
- **Credit is kept against the customer's mobile number and shown as a wallet in their account**; it comes off the
  next order by itself (`wallet.js` draws the account mock-up; state `credit` draws the checkout line).
- The English WhatsApp button keeps "my" ("Send the order link to my WhatsApp"); only the Arabic loses «ـي».
- His rule's exception, confirmed: routine checks keep reporting faults without asking; everything else waits.

- **Wallet rules, confirmed by the owner (28 Nov):** credit is spent only when the customer is signed in (so nobody
  can use another person's credit by typing their mobile number at checkout); credit larger than the next order
  leaves the rest in the wallet; credit does not expire.

## The owner's side in the dashboard (mock-up, 28 Nov; approved by the owner and sent to the main chat with his OK, second comment on issue 30)

`dashboard/draw.js` draws it inside today's dashboard ("All orders" → "Shipping & payment", and "Customers"):
a line at the top when payments need him; in the order's panel a payment box with the screenshot, the amount due,
the time left, an "amount received" field, "Received" / "Not received", and a line that says what will happen for
the amount typed (full: paid and into the print queue; less: recorded, the rest is asked for, fresh 24 hours; more:
paid and the extra to the wallet); the states "no screenshot yet", "paid" (who recorded it, "wrong amount? correct
it"), "cancelled by itself" ("reopen and record the transfer" / "save it as credit"); the customer's wallet in the
Customers tab; a settings card for the wallet number, the InstaPay address and the hold hours.

Decided by the owner for the dashboard side (28 Nov): the screens are OK; **team members the owners choose** may
confirm payments, and **who confirmed is logged next to it**; **no correcting an amount afterwards**: instead the
person **confirms the amount** before it is recorded, and an amount **more than 5% over the amount due (he first said 10%, then changed it to 5%) needs an
owner's approval**; **only owners** may add or correct a customer's credit by hand. (States `confirm` and
`approval` in `dashboard/draw.js`.) He also wants an **alert when a transfer is waiting**, like the one for a new order, on top of the line in the
dashboard. While an over-5% amount waits for approval, **nothing counts yet** (the order stays unpaid): he answered
"yes" to an either/or question, and this is the version he was shown; told him so, to be corrected if wrong.
Typing mistakes, confirmed by him: too little is fixed by a second entry (entries add up); too much by an owner
correcting the credit.

**Wording rule from the owner (28 Nov, whole site and dashboard; sent to the main chat as issue 41):** say «الإدارة»
/ "Management", never «صاحب الموقع» / "the owner". The mock-up files here follow it.

## Still open with the owner

Which payment company.

- **Who confirms payments (owner, 29 Nov):** "Finance role is enough". Management and whoever has the Finance role; no separate per-person permission. Sent to the main chat on issue 68.
