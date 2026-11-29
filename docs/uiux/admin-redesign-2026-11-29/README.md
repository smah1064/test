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
