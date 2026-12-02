# UX lab brief: ebda3.me («إبداع») whole-site review and redesign options

You are one of several specialists working on a professional UI/UX review of ebda3.me for its owner. The lead
(the UI/UX chat) coordinates, checks your work and writes the owner's report. Work only inside this lab folder:

    LAB = /tmp/claude-0/-home-user-test/d885a991-65b2-53b8-bea7-19eccacda6eb/scratchpad/uxlab

## The shop

- A bilingual print-on-demand shop in Egypt. Customers design a product themselves in an editor (T-shirts, mugs,
  cards, stickers, wooden and laser pieces, photo prints, kids' books, business print) or take a ready design as
  it is or edit it; every piece is printed one at a time and delivered across Egypt.
- **Arabic is the default (RTL), English is the second language (LTR). Most customers are on phones.**
- It is in a private preview now and has not opened to the public yet. So this is the moment to choose a look.
- Code: `/home/user/test` (Node + Express, plain HTML/CSS/JS, no framework). Pages in `public/*.html`, styles in
  `public/css/styles.css` (one big file, design tokens in `:root` at the top), scripts in `public/js/`, texts in
  `public/js/i18n.js` and `public/js/i18n-*.js` as `'key': ['English', 'Arabic']`.
  **Read-only for you: never edit, create or delete anything under `/home/user/test`. Never run git there.**

## Rules that come from the owner (they bind every finding and every proposal)

1. Layouts must work at 360 px wide, be properly mirrored in RTL, have no sideways scroll, and have thumb-size
   buttons (44 px) on phones.
2. Wording: friendly Egyptian Arabic. Never call the site «محل». English stays plain and short.
3. **Prepayment only at launch, no cash on delivery.** Today's pages still say cash on delivery (a switch,
   off for now). Never propose new UI that depends on cash on delivery. Payment methods at launch: card,
   Vodafone Cash, InstaPay. The pictures in `before-prepay/` show the pages with the switch on.
4. Money-back guarantee (at launch, with the switch): print not matching the preview, or a damaged or wrong item;
   free reprint or refund, the customer chooses; within 7 days of delivery; no change-of-mind returns.
5. Licensed Marvel art, when it appears, is never altered (no recolouring, cropping, stretching; © lines stay).
6. **The owner already said no to these. Do not propose them, in any form:**
   - WhatsApp help on the order page;
   - one button per product card (cards keep their two buttons);
   - starter designs;
   - a fuller footer, or a WhatsApp button in the footer;
   - changing the bare "Opening soon" page;
   - rewording paper sizes.
7. No customer data, passwords, keys or invitation links anywhere. The shop copy you use is local and empty.
8. Do not invent facts about the business (prices, delivery times, reviews, numbers of customers, awards). Use
   only what the pages already say. No fake testimonials or ratings in mock-ups.
9. No image generation and no outside services. Use the shop's own photos (`public/img/...`) and fonts
   (`public/fonts/`, all self-hosted: Cairo, Tajawal, Changa, El Messiri, Reem Kufi, Kufam, Lemonada, Marhey,
   Amiri, Aref Ruqaa, Rakkas, Lalezar, Montserrat, Playfair Display, Oswald, Roboto Slab and more; see
   `public/fonts/fonts.css`).
10. Already done recently (do not report as missing): editor redesign (7 stages), thumb-size buttons in several
    places, light image copies, checkout items (delivery cards, coupon fold, thank-you box), home page rows,
    search, and, today, ready designs two per row on product pages on phones.

## Pictures of the site as it is today

- `LAB/before/` the shop as it shows today. `LAB/before-prepay/` the same with launch payment wording.
- File names: `<scene>.<profile>.<lang>.<kind>.png`
  - profile: `m360` = phone 360 x 740 (the main one), `desk` = computer 1366 x 800
  - lang: `ar`, `en`
  - kind: phones `sheet1` = the page cut in two-screen slices laid side by side, read left to right, top of the
    page first (the first 740 px of the first slice is what the customer sees on opening); computers `p1`, `p2`…
    = the page in slices from the top; `full` = one screen (or the uncut page).
  - In whole-page pictures a bar that is fixed to the bottom of the screen appears once, about 700 px down the
    first slice, over the content. That is the capture, not a bug.
- `report.json` in each folder: per picture, page height in px and in screens, sideways scroll, a count of
  controls whose visible box is under 44 px (`smallTargetsByBox`: some of these have a larger invisible tap
  area, so treat it as a hint, not a verdict), and page errors.
- Scenes: run `node LAB/tools/render.js --list` for the list and what each shows.

## Drawing pages yourself

    flock LAB/browser.lock node LAB/tools/render.js --out <your folder> --scenes <a,b> --profiles m360,desk --langs ar,en [--prepay] [--mod <folder>]

- **Always through `flock LAB/browser.lock`: only one browser may be open at a time on this machine.** Never start
  a browser any other way without the same lock. Keep each run small (a few scenes), so others can take turns.
- For anything the tool does not cover, write your own Playwright script in your own folder (Playwright and
  Chromium are preinstalled: `require('playwright')`; start the shop with `require('LAB/tools/shop.js').startShop()`
  which gives `{ base, close() }`), and run it through the same lock. Close the shop and the browser when done.
- Never use the live site. Never use `pkill`/`killall`. Do not start long-running servers.
- Look at the pictures you make (Read tool) before you draw conclusions from them.

## How to write for the lead

Plain, specific, short. Every finding names the page, the picture file that shows it, and what the customer
loses. Rank by impact on a phone customer in Arabic first. Say how sure you are when you are inferring. Do not
pad with generic best practice that the pictures do not support.
