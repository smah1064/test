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

- **A part payment that is never completed stays as credit** (not sent back).
- **Credit is kept against the customer's mobile number and shown as a wallet in their account**; it comes off the
  next order by itself (`wallet.js` draws the account mock-up; state `credit` draws the checkout line).
- The English WhatsApp button keeps "my" ("Send the order link to my WhatsApp"); only the Arabic loses «ـي».
- His rule's exception, confirmed: routine checks keep reporting faults without asking; everything else waits.
- **Sending this to the main chat: "not yet"** (28 Nov, evening).

Points to raise when it is built (the UI/UX chat's, not decided by the owner): credit should be spendable only when
signed in, or anyone typing another person's mobile number at checkout could use their credit; credit larger than
the next order leaves the rest in the wallet; no expiry was mentioned.

## Still open with the owner

Which payment company.
