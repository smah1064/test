# Dashboard redesign, first part: the layout (UI/UX chat, 29 Nov 2026)

The owner asked for a redesign of the admin panel for all its users: easier, faster, more professional. This is the
first part, shown to him as mock-ups. **Not approved yet and not sent to the main chat.**

Kept: today's colours, fonts and buttons (he prefers today's look on the customer site). Changed: the structure.

- **Side menu in groups** on a computer instead of 16 tabs: Today · Orders (Production, Review, All orders,
  Customers) · Production tools (DTF film, Printing houses) · Catalogue (Products, Ready designs) · Money (Accounts,
  Coupons) · Management and settings (Approvals, Team and roles, Activity log, Rights requests, Private preview,
  Backups). Each role sees only what its permissions allow (`src/roles.js`: Management, Operations, Finance,
  Catalogue).
- **On a phone:** a bottom bar with the role's four daily screens and "More" for the rest.
- **A "Today" screen for each role:** "needs you now" cards that open the filtered list, a few numbers, the latest
  orders, shortcuts. Operations sees no money; Finance sees only money; Catalogue only products and designs.
- **One place for an order:** a panel with the customer, phone, full address and note, the items with their state and
  shelf, the steps, the money, team notes, and one ship button.
- **One search box on every screen:** orders, customers, products.
- The existing screens keep working inside the new layout; they get their own pass next.

`shell.css` and `shell.js` are an overlay laid over the real dashboard by `draw.js` (it uses the admin review's seeded
copy, `admin-audit/lab.js`). Pretend in the pictures: the role screens are simulated by the overlay (not real team
sign-ins); the order panel's address and note, the search results, "orders in the last 24 hours", "shelves in use",
and the Catalogue and Finance counts are examples; the other numbers are read from the seeded pages.

New names used: «اليوم», «الإنتاج» (for «القائمة»), the group names, «افتح الطلب».

## Part two: every screen (29 Nov, shown to the owner; not approved yet, not sent to the main chat)

Rebuilt on the live dashboard at `4517664` after the main chat's overnight work (payments, wallet, shelves, review
fixes). Modules: `orders/`, `production/`, `catalogue/`, `money/` (each `mod.css`, `mod.js`, `draw.js`, and the
helper's `README.md` with changes, counted jobs, wording, what the build needs). `together.js` loads all of them
at once: 0 page errors, no sideways scroll, nothing under 44 px on phones. `page/` builds the owner's page (24
screens, 207 pictures; he has the link). His standing instruction: check the live dashboard again before sending.

## Approved and sent (29 Nov)

The owner liked the redesign and said "Yes for all": send it to the main chat, accept the UI/UX chat's suggestions on
the open questions, and send the differences found. Checked the live dashboard again first (`2a3e2ed`; All orders
redrawn). Sent as issue 67 (the redesign, his decisions, stages) and issue 68 (differences between what is built and
what he approved). All 207 pictures are in `pictures-all/`, indexed in `PICTURES.md`.
