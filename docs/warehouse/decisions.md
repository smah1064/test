# «المخزن» The warehouse: decisions and their reasons

Every decision about how the warehouse is built, numbered W-1, W-2… Each one says when, who decided, the question,
the options, the choice (with Management's words where he gave them), and the test that proves it. Management's
decisions are on issue #202 (`[DECISION] Warehouse`, read all its comments); questions asked along the way are
`[Q] Warehouse: …` issues; the plan is `README.md`; the code is explained in `how-it-works.md`.

A decision that changes gets a **new** entry that names the one it replaces ("Replaces W-n"); the old entry stays,
marked "Replaced by W-m". Nothing here is ever erased.

The "Test" lines are filled in as each stage is built (stage numbers are the plan's §6).

---

## Management's decisions (interview of 2 Dec 2026, main chat, issue #202)

### W-1. What the warehouse keeps
- **Date / who:** 2 Dec 2026, Management (#202, answer 1).
- **Choice:** blank products, printing supplies, packaging, ready-made products. A stock item has a `kind`:
  `blank` | `supply` | `packaging` | `ready`.
- **Test:** stage 1.

### W-2. Where
- **Date / who:** 2 Dec 2026, Management (#202, answer 2).
- **Choice:** one warehouse of ours for now (`main`), plus our own blanks and materials handed to printers &
  workshops, shown per place and still ours (1300). A second place with transfers may come later.
- **Test:** stage 1 (places), stage 3 (hand-over and return).

### W-3. Who: a storekeeper role «المخزن»
- **Date / who:** 2 Dec 2026, Management (#202, answer 3).
- **Choice:** a new role `warehouse` («المخزن» / Warehouse, the person: أمين المخزن).
- **Test:** stage 1.

### W-4. Goals
- **Date / who:** 2 Dec 2026, Management (#202, answer 4).
- **Choice:** count everything in (from purchase bills) and out (to orders); never run out; know what we have; stop
  loss and theft; track our blanks at workshops. Not everything is stocked (W-5).

### W-5. Supply mode per stock item, may differ per size × colour
- **Date / who:** 2 Dec 2026, Management (#202, answers 4 and 5).
- **Choice:** each stock item has a supply mode, **we stock it** / **bought per order** / **the workshop brings
  it** (`stock` | `perOrder` | `house`), set on the item, and it may differ per size × colour. Every product using
  the item follows it.
- **Test:** stage 1 (the mode), stage 2 (per order → «to buy»; house → no move).

### W-6. Blanks are counted per size × colour
- **Date / who:** 2 Dec 2026, Management (#202, answer 6).
- **Choice:** a blank linked to a product has one variant per colour × size, each with the product code
  (`src/sku.js`).
- **Test:** stage 1.

### W-7. Receiving: the storekeeper counts, Finance's bill is matched
- **Date / who:** 2 Dec 2026, Management (#202, answer 7).
- **Choice:** a receipt note «إذن استلام» with what was counted; Finance's bill is matched to it line by line;
  differences are flagged to Finance and Management.
- **Test:** stage 2.

### W-8. Out for an order: the storekeeper issues it
- **Date / who:** 2 Dec 2026, Management (#202, answer 8).
- **Choice:** an issue note «إذن صرف»; every piece out has a name on it.
- **Test:** stage 2.

### W-9. Bought per order: a «to buy» list
- **Date / who:** 2 Dec 2026, Management (#202, answer 9).
- **Test:** stage 2.

### W-10. Our blanks at a workshop: counted back; Management decides each gap
- **Date / who:** 2 Dec 2026, Management (#202, answer 10).
- **Choice:** good / spoiled / missing on return; each gap goes to Management: the workshop pays (taken off what
  we owe it) or it is our waste. Always Management's decision (no tick changes this).
- **Test:** stage 3.

### W-11. Printing supplies and packaging: issued in bulk
- **Date / who:** 2 Dec 2026, Management (#202, answer 11).
- **Choice:** a roll, a box or a bundle handed to the printing room or the packing table is used.
- **Test:** stage 2.

### W-12. Ready-made products: internal only
- **Date / who:** 2 Dec 2026, Management (#202, answer 12).
- **Choice:** customers see nothing different; a ready piece fills a matching paid item.
- **Test:** stage 4.

### W-13. Reordering: a warning only
- **Date / who:** 2 Dec 2026, Management (#202, answer 13).
- **Choice:** ordering happens outside the system; the «to buy» list is to send or print.

### W-14. The storekeeper's permissions are ticked by Management
- **Date / who:** 2 Dec 2026, Management (#202, answer 14).
- **Choice:** Management ticks and unticks each permission. Starting ticks: quantities only (no prices); count
  differences need approval; waste needs approval; may receive before the bill is entered (full list: plan §3.6).
- **Test:** stage 1 (each tick on and off).

### W-15. Cover when the storekeeper is away
- **Date / who:** 2 Dec 2026, Management (#202, answer 15).
- **Choice:** the Operations people Management ticks may issue, signed in their own name.
- **Test:** stage 1 / 2.

### W-16. Counting: a full count at month end + weekly spot checks picked by the system
- **Date / who:** 2 Dec 2026, Management (#202, answer 16).
- **Test:** stage 4.

### W-17. The first count is the opening
- **Date / who:** 2 Dec 2026, Management (#202, answer 17).
- **Choice:** a full count on the day stage 1 goes live; every size × colour starts from real numbers.
- **Test:** stage 1.

### W-18. QR labels, scanned with a phone
- **Date / who:** 2 Dec 2026, Management (#202, answer 18).
- **Test:** stage 5.

### W-19. Finance's «الخامات والمخزون» moves into «المخزن»
- **Date / who:** 2 Dec 2026, Management (#202, answer 19).
- **Choice:** Finance keeps bills, prices and the stock value.
- **Test:** stage 1.

### W-20. Customer returns
- **Date / who:** 2 Dec 2026, Management (#202, answer 20).
- **Choice:** back to stock (plain or unused) or waste (printed).
- **Test:** stage 4.

### W-21. Zero stock never blocks
- **Date / who:** 2 Dec 2026, Management (#202, answer 21; also his decision of 29 Nov).
- **Choice:** a warning, and the item goes on the «to buy» list.
- **Test:** every stage.

## Open questions

### W-22. Packaging used in bulk: its own cost account, or under 5100?
- **Date / who:** asked 2 Dec 2026 by the Warehouse chat, issue #205 (waiting for Management).
- **Options:** (1, recommended) a new cost account 5150 «التغليف المستخدم» / "Packaging used"; (2) under 5100
  «الخامات المستخدمة»; (3) the existing expense item «تغليف» (6910).
- **Meanwhile:** the bulk issue's account is one setting, defaulting to the recommendation.
