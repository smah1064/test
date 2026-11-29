# UI/UX review of the admin panel (the shop's dashboard)

Read `LAB/BRIEF.md` first: the shop, the owner's binding rules, the browser lock, how to write. (Its pictures of
the customer pages are not your subject; the redesign options mentioned there were parked by the owner, do not
propose a new look.) Then do this review.

    LAB = /tmp/claude-0/-home-user-test/d885a991-65b2-53b8-bea7-19eccacda6eb/scratchpad/uxlab
    Your folder: LAB/admin-audit/   (work only there; write your report to LAB/admin-audit/admin.md)

## What to review

`/admin` on a local copy of the shop: the page `public/admin.html`, its script `public/js/admin.js` and the
`public/js/i18n-admin-*.js` texts. Read-only: never edit anything under `/home/user/test`, never run git there.
Never use the live site. The owner runs this panel himself, with a small team (roles exist), mostly from a
computer but also from his phone; Arabic first, English second.

Tabs today (see `data-tab` in `admin.html`): queue, review, orders, film, library, houses (printing houses),
accounts, coupons, customers, products, preview (invitations), rights, staff, approvals, activity, backup.

## How to get in

- Start the shop with `require(LAB + '/tools/shop.js').startShop({ prepay: false })`: it returns `{ base, close() }`
  and its admin password is `pw-local-only` (local, throwaway data; `tools/shop.js` shows how it is created).
  Open `base + '/admin'`, sign in, and the panel opens. Language: `localStorage['pod-lang'] = 'ar' | 'en'` before
  the page loads.
- The panel is nearly empty without orders. Make realistic data first: several orders in different states (a ready
  design ordered as it is, a customer's own design that needs review, an express order, one with a coupon, one
  with a name list if cheap to make), a customer account, a coupon, a printing house. `LAB/tools/render.js` shows
  how a customer order is placed through the pages (`fillCart`, `fillDetails`, `#place-order`), and the repo's own
  tests (`/home/user/test/test/e2e/helpers.js`, `test/e2e/*.e2e.js`, `test/*.test.js`) show quicker ways through
  the API. Keep one shop process alive per script; close it when done.
- Every browser run goes through `flock LAB/browser.lock …`. One browser at a time on this machine. Keep runs
  short so the lead can take turns. No `pkill`. Write your own Playwright scripts in your folder
  (`require('playwright')` works; launch with `args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']`).
- Profiles: computer 1366 x 800 (the main one for this panel), phone 360 x 740, in Arabic and in English.
  Look at every picture you make (Read tool) before you draw conclusions.

## What I want to know

1. **The daily jobs, step by step, counted** (clicks, scrolling, decisions, dead ends), on a computer and on a
   phone: (a) a new order arrives: find it, check it, start printing, mark shipped with a tracking number;
   (b) a design waits for review: open it, approve or send back with a note; (c) find one order by number or by
   the customer's phone and see everything about it; (d) change a product's price or add a product photo;
   (e) make a coupon; (f) answer "how much came in this month?".
2. **Each tab on its first screen**: does it say what it is for and what needs doing now? What is the order of
   things, what is urgent and does it look urgent? Empty states.
3. **Phone use at 360 px**: sideways scroll, tables, 44 px controls, the tab row with 16 tabs, forms.
4. **Arabic / RTL and English**: mirrored properly, mixed-direction numbers and codes, texts left in the other
   language, wording that is not friendly Egyptian, anything that calls the site «محل».
5. **Consistency and readability**: text sizes, contrast, button styles, where "save" is, confirmations before
   destructive actions, feedback after an action, error messages.
6. **Risky spots**: one click that cannot be undone, unclear state after an action, two things that look the same
   and are not.

## Already reported: do not repeat

The QA chat ran the dashboard on 28 Nov and filed these with the main chat (several are already fixed): an
expected delivery date in the past is accepted; no way to cancel, refund or keep a note on an order; print PDF
labels cut off on small pieces; an empty "cut lines" file for Family Fanous; the embroidery review shows no stitch
preview; a product code with a space is silently changed; a non-picture file is refused with no message; a pack of
100 flyers goes out as "Quantity: 1"; no place to change delivery prices; skipped pictures in a zip upload are not
listed; a proof link opens in Arabic for an English customer; "Discount: FREESHIP · -EGP 0"; order search lists
phone matches above the order number; expenses: refused amount shows no message; the print queue cannot be sorted
or filtered and express orders wait at the bottom; name lists with symbols; calendar message gives the art area;
no warning when a bigger pack is priced below a smaller one; "sample first" orders are only a small label; all
orders are downloaded again every 15 seconds; customers tab and "My orders" count differently; accepted design
warnings go straight to print; six small display points; and, in prepayment mode, an unpaid order goes straight
to printing and the dashboard still says "Cash on delivery".
If you meet one of these, mention it in one line at most. Your subject is how the panel is to use, not its
business logic. A functional bug you trip over that is not in this list: note it briefly in a separate short
section.

## The report: LAB/admin-audit/admin.md

Plain English for the lead (who writes the owner's summary). Start with the five things that would help the owner
most. Then the journeys with their counts. Then findings, most important first, each with: id (A1, A2…), severity
(high / medium / low), the tab, what is wrong, what the owner or his team loses, the picture file that shows it,
a fix idea, effort (small / medium / large), and whether the fix touches `public/js/admin.js` (the main chat's
file). Then what works well and should stay. Say how sure you are when you are inferring. No padding with generic
advice the pictures do not support. Then hand back to me: the top five, the journey counts, how many findings by
severity, and anything you could not test and why.
