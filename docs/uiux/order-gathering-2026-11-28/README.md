# Keeping an order's items together in production (UI/UX chat, 28 Nov 2026)

The owner's question: an order with several items ships only when all are finished, so production needs an easy way
to keep one customer's items together. Finished items wait in-house, and some come back from outside printing
houses at different times (his answer: both).

Mock-up only (`draw.js` lays it over today's print queue; nothing is wired in). **Approved by the owner and sent to the main chat with his OK on 28 Nov (issue 42).**

- Printing stays item by item. Every queue row shows its order's progress and shelf: "Order POD-1007 · 2 of 3
  finished · Shelf 7"; a single-item order says "One item: ships as soon as it is finished".
- An item sent out shows "At the printing house · out for 2 days" and a button "It came back".
- Pressing "printed" answers with a line: "Classic T-Shirt is finished. Put it in Shelf 7. Order POD-1007 is
  complete: 3 of 3, pack it." with "Undo".
- "Printed, ready to ship" becomes "Gather and ship orders": a list of orders. Complete orders (green) list their
  items with ticks, then "Record shipping (courier and tracking)" once per order and "Packing list" (customer,
  address, items to tick, print). Incomplete orders (amber) show what they wait for and for how long, with no ship
  button: "The order ships when every item is finished."
- A shelf number is given to an order with more than one item when its first item finishes, and freed on shipping.
- The four counts at the top become: waiting, printing, orders ready to ship, orders waiting for an item.

This also answers finding A1 of the admin review (one click marks an order shipped) and A6 (queue buttons answer
with silence).

## Decided by the owner (28 Nov)

The screens are OK. The place is called **«رف»** (shelf), not a box. An item that comes back from an outside
printing house **is checked** before it counts as finished: the row reads "Back from the printing house: to check"
with "Checked: finished" and "Problem: redo it". A finished item found damaged goes back to "waiting" and the
order keeps its shelf. Sent to the main chat with his OK once the design was finished (issue 42).

### The shelves system (approved by the owner, 28 Nov)

- The real shelves are numbered once with a sticker; **20 shelves** to start (a setting, so it can change).
- A single-item order never gets a shelf. An order with several items gets the lowest free number when its first
  item is finished; every later item of that order shows the same number; the shelf is freed when the order ships.
  Nobody types shelf numbers.
- The number shows **on screen only** (queue rows, the "finished" line, the gather-and-ship list, the packing
  list); it is not printed on job labels.
- Cases: all shelves taken → say so and list the orders that have waited longest; an express order gets a shelf
  like the others and sits first; a damaged finished item goes back to waiting and the order keeps its shelf; a
  cancelled order with items on a shelf shows "cancelled: clear shelf N" until someone confirms it is empty; a
  wrong shelf is caught by the packing list's ticks.
- Large pieces use **the same 20 shelves**: no separate spots (his answer).
